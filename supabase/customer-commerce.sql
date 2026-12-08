-- Additive upgrade: customer directory, service purchases, invoices and account chat.
alter table public.canvas_profiles add column studio_started_at timestamptz;
alter table public.canvas_projects add column requested_plan text check(requested_plan in ('launch','signature','studio'));
alter table public.canvas_projects add column purchase_mode text check(purchase_mode in ('try','buy'));
alter table public.canvas_invoices add column scope jsonb not null default '{}';
alter table public.canvas_orders add column project_id uuid references public.canvas_projects(id);
alter table public.canvas_orders add column scope jsonb not null default '{}';
alter table public.canvas_messages alter column project_id drop not null;
alter table public.canvas_messages alter column sender_id drop not null;
alter table public.canvas_messages add column kind text not null default 'message' check(kind in ('message','payment'));
alter table public.canvas_messages add column order_id text references public.canvas_orders(id);
alter table public.canvas_messages add constraint canvas_message_sender check((kind='message' and sender_id is not null and order_id is null) or (kind='payment' and sender_id is null and order_id is not null));
create unique index canvas_payment_notice_once on public.canvas_messages(order_id);
create index canvas_account_messages on public.canvas_messages(user_id,created_at desc,id desc) where project_id is null;
create index canvas_orders_project on public.canvas_orders(project_id);
create table public.canvas_receipts (
  order_id text primary key references public.canvas_orders(id),
  user_id uuid not null references public.canvas_profiles(id),
  project_id uuid references public.canvas_projects(id),
  invoice_number text not null unique,
  customer_name text not null,customer_email text not null,
  amount integer not null check(amount>0),currency text not null default 'INR' check(currency='INR'),
  payment_id text not null unique,
  title text not null,period text not null,scope jsonb not null,
  line_items jsonb not null,issued_at timestamptz not null default now()
);
create table public.canvas_services (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.canvas_profiles(id),
  project_id uuid references public.canvas_projects(id),
  order_id text not null references public.canvas_orders(id),
  component text not null default 'main',
  kind text not null check(kind in ('build','workspace','credits','care','custom')),
  product text not null,title text not null,period text not null,scope jsonb not null,
  starts_at timestamptz not null,ends_at timestamptz,
  unique(order_id,component)
);
create index canvas_receipts_owner on public.canvas_receipts(user_id,issued_at desc);
create index canvas_receipts_project on public.canvas_receipts(project_id);
create index canvas_services_owner on public.canvas_services(user_id,starts_at desc);
create index canvas_services_project on public.canvas_services(project_id);
do $$ declare t text;begin
  foreach t in array array['canvas_receipts','canvas_services'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public,anon,authenticated',t);
    execute format('grant select on public.%I to authenticated',t);
    execute format('grant all on public.%I to service_role',t);
    execute format('create policy owner_read on public.%I for select to authenticated using(user_id=(select auth.uid()) or (select canvas_private.is_admin()))',t);
  end loop;
end $$;

-- Caller identity is verified in the Edge Function; this function is service-only.
create function canvas_private.begin_build(p_actor uuid,p_data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare p public.canvas_projects;inv public.canvas_invoices;profile public.canvas_profiles;
begin
  select * into profile from public.canvas_profiles where id=p_actor for update;
  if not found then raise exception 'Account not found';end if;
  if p_data->>'plan' not in ('launch','signature','studio') or p_data->>'mode' not in ('try','buy') then raise exception 'Choose a valid website plan';end if;
  if p_data->>'project_id' is not null then
    select * into p from public.canvas_projects where id=(p_data->>'project_id')::uuid and user_id=p_actor and kind='human' for update;
    if not found then raise exception 'Human project not found';end if;
    if p.requested_plan is distinct from p_data->>'plan' then raise exception 'This project uses another plan';end if;
  else
    select * into p from public.canvas_projects where user_id=p_actor and kind='human' and requested_plan=p_data->>'plan'
      and status not in ('published','completed') and not exists(select 1 from public.canvas_invoices i where i.project_id=canvas_projects.id and i.status='paid')
      order by created_at desc limit 1 for update;
    if not found then
      if (select count(*) from public.canvas_projects where user_id=p_actor)>=100 then raise exception 'Please discuss your existing projects before opening more';end if;
      insert into public.canvas_projects(user_id,title,brief,kind,requested_plan,purchase_mode)
      values(p_actor,(p_data->'scope'->>'name')||' website','We will agree your pages, style and timeline in your project conversation.','human',p_data->>'plan',p_data->>'mode') returning * into p;
    end if;
  end if;
  update public.canvas_profiles set studio_started_at=coalesce(studio_started_at,now()) where id=p_actor;
  update public.canvas_projects set purchase_mode=case when purchase_mode='buy' then 'buy' else p_data->>'mode' end where id=p.id;
  if coalesce((p_data->>'prepare_invoice')::boolean,false) then
    if exists(select 1 from public.canvas_invoices where project_id=p.id and status='paid' and scope->>'id'=p_data->>'plan') then raise exception 'This website plan is already paid. Its invoice is in Payments.';end if;
    select * into inv from public.canvas_invoices where project_id=p.id and status='accepted' and scope->>'id'=p_data->>'plan' order by created_at desc limit 1;
    if not found then
      insert into public.canvas_invoices(user_id,project_id,title,amount,notes,status,scope)
      values(p_actor,p.id,(p_data->'scope'->>'name')||' website build',((p_data->'scope'->>'amount')::integer/100),
        'Standard plan scope. Additional requirements, domain purchase and ongoing care need a separate agreed quote.','accepted',p_data->'scope') returning * into inv;
    end if;
  end if;
  return jsonb_build_object('project',to_jsonb(p),'invoice',case when inv.id is null then null else to_jsonb(inv) end);
end $$;
revoke all on function canvas_private.begin_build(uuid,jsonb) from public,anon,authenticated;
grant execute on function canvas_private.begin_build(uuid,jsonb) to service_role;

-- Payment activation, a durable invoice and its chat notification are one transaction.
-- Both the verified checkout handler and the signed webhook call this same function.
create function canvas_private.complete_payment(p_actor uuid,p_data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare ord public.canvas_orders;inv public.canvas_invoices;profile public.canvas_profiles;
  allowance integer;scope jsonb;items jsonb;service_kind text;title text;invoice_no text;end_time timestamptz;start_time timestamptz;care_end timestamptz;
begin
  select * into profile from public.canvas_profiles where id=p_actor for update;
  if not found then raise exception 'Account not found';end if;
  select * into ord from public.canvas_orders where id=p_data->>'order_id' for update;
  if not found or ord.user_id is distinct from p_actor then raise exception 'Order not found';end if;
  if ord.status='paid' then return jsonb_build_object('already_paid',true,'order_id',ord.id,'invoice_number',(select invoice_number from public.canvas_receipts where order_id=ord.id));end if;
  if nullif(p_data->>'payment_id','') is null then raise exception 'Payment reference is required';end if;
  scope=ord.scope;
  service_kind=coalesce(nullif(scope->>'kind',''),'custom');
  title=coalesce(nullif(scope->>'name',''),'Agreed website service');
  start_time=now();
  if ord.invoice_id is not null then
    select * into inv from public.canvas_invoices where id=ord.invoice_id for update;
    if inv.user_id is distinct from p_actor or inv.status<>'accepted' then raise exception 'The quote is not accepted';end if;
    if ord.amount<>(inv.amount+inv.domain_amount)*100 then raise exception 'The order does not match the quote';end if;
    update public.canvas_invoices set status='paid' where id=inv.id;
    if service_kind='custom' then title=inv.title;scope=scope||jsonb_build_object('name',inv.title,'notes',inv.notes);end if;
    items=jsonb_build_array(jsonb_build_object('description',title,'amount',inv.amount*100));
    if inv.domain_amount>0 then items=items||jsonb_build_array(jsonb_build_object('description','Agreed domain purchase','amount',inv.domain_amount*100));end if;
  else items=jsonb_build_array(jsonb_build_object('description',title,'amount',ord.amount));end if;
  if ord.product in ('pro','ultra') then
    allowance=case when ord.product='pro' then 200 else 500 end;
    end_time=now()+case when ord.period='yearly' then interval '1 year' else interval '1 month' end;
    update public.canvas_profiles set plan=ord.product,plan_until=end_time,next_allowance=now()+interval '1 month',credits=credits+allowance,studio_started_at=coalesce(studio_started_at,now()) where id=p_actor;
    insert into public.canvas_ledger(user_id,amount,description,reference) values(p_actor,allowance,'Paid plan allowance','order:'||ord.id);
  elsif ord.product in ('pack_50','pack_150','pack_350') then
    allowance=case when ord.product='pack_50' then 50 when ord.product='pack_150' then 150 else 350 end;
    update public.canvas_profiles set credits=credits+allowance,plan=case when plan_until is null or plan_until<=now() then 'credits' else plan end,
      plan_until=greatest(coalesce(plan_until,now()),now()+interval '30 days'),studio_started_at=coalesce(studio_started_at,now()) where id=p_actor;
    insert into public.canvas_ledger(user_id,amount,description,reference) values(p_actor,allowance,'Purchased credit pack','order:'||ord.id);
  elsif ord.product not in ('launch','signature','studio','care','care_plus','invoice') then raise exception 'Unknown order type';end if;
  if service_kind='care' then
    select greatest(coalesce(maintenance_until,now()),now()) into start_time from public.canvas_projects where id=ord.project_id for update;
    if not found then raise exception 'Care needs a project';end if;
    end_time=start_time+case when scope->>'period'='yearly' then interval '1 year' else interval '1 month' end;
    update public.canvas_projects set maintenance_until=end_time where id=ord.project_id;
  elsif inv.maintenance_days>0 then
    select greatest(coalesce(maintenance_until,now()),now()) into start_time from public.canvas_projects where id=inv.project_id for update;
    care_end=start_time+make_interval(days=>inv.maintenance_days);
    update public.canvas_projects set maintenance_until=care_end where id=inv.project_id;
    insert into public.canvas_services(user_id,project_id,order_id,component,kind,product,title,period,scope,starts_at,ends_at)
      values(p_actor,inv.project_id,ord.id,'maintenance','care','agreed_care','Agreed maintenance','agreed',jsonb_build_object('name','Agreed maintenance','notes',inv.notes,'features',jsonb_build_array('Maintain the website for the period stated in the paid quote.'),'restrict',jsonb_build_array('Only the written maintenance scope is included. New features need a separate quote.')),start_time,care_end);
    start_time=now();
  end if;
  update public.canvas_orders set status='paid',payment_id=p_data->>'payment_id',paid_at=now() where id=ord.id;
  insert into public.canvas_services(user_id,project_id,order_id,kind,product,title,period,scope,starts_at,ends_at)
    values(p_actor,ord.project_id,ord.id,service_kind,ord.product,title,ord.period,scope,start_time,end_time);
  invoice_no='CAN-'||to_char(now() at time zone 'Asia/Kolkata','YYYYMMDD')||'-'||upper(replace(ord.id,'order_',''));
  insert into public.canvas_receipts(order_id,user_id,project_id,invoice_number,customer_name,customer_email,amount,payment_id,title,period,scope,line_items)
    values(ord.id,p_actor,ord.project_id,invoice_no,profile.full_name,profile.email,ord.amount,p_data->>'payment_id',title,ord.period,scope,items);
  insert into public.canvas_messages(user_id,project_id,sender_id,kind,order_id,body)
    values(p_actor,null,null,'payment',ord.id,'Payment received from '||coalesce(nullif(profile.full_name,''),profile.email)||'. '||title||' · INR '||to_char(ord.amount/100.0,'FM9999999990.00')||'. Invoice '||invoice_no||' is ready.');
  return jsonb_build_object('paid',true,'order_id',ord.id,'invoice_number',invoice_no);
end $$;
revoke all on function canvas_private.complete_payment(uuid,jsonb) from public,anon,authenticated;
grant execute on function canvas_private.complete_payment(uuid,jsonb) to service_role;

create function public.canvas_customer_directory(p_actor uuid,p_query text default '',p_page integer default 0) returns jsonb
language plpgsql security definer set search_path='' as $$
declare result jsonb;total integer;
begin
  if not exists(select 1 from canvas_private.admins where user_id=p_actor) then raise exception 'Admin access required';end if;
  select count(*) into total from public.canvas_profiles where role='client' and (full_name ilike '%'||p_query||'%' or email ilike '%'||p_query||'%');
  select coalesce(jsonb_agg(to_jsonb(c)||jsonb_build_object(
    'paid_total',coalesce((select sum(amount) from public.canvas_orders where user_id=c.id and status='paid'),0),
    'paid_orders',(select count(*) from public.canvas_orders where user_id=c.id and status='paid'),
    'pending_quotes',(select count(*) from public.canvas_invoices where user_id=c.id and status in ('quoted','accepted')),
    'project_count',(select count(*) from public.canvas_projects where user_id=c.id),
    'care_until',(select max(ends_at) from public.canvas_services where user_id=c.id and kind='care'),
    'build_plans',coalesce((select jsonb_agg(distinct title) from public.canvas_services where user_id=c.id and kind='build'),'[]'),
    'requested_plans',coalesce((select jsonb_agg(distinct requested_plan) from public.canvas_projects where user_id=c.id and requested_plan is not null),'[]')
  )),'[]') into result from (select * from public.canvas_profiles where role='client' and (full_name ilike '%'||p_query||'%' or email ilike '%'||p_query||'%') order by created_at desc,id limit 30 offset greatest(p_page,0)*30)c;
  return jsonb_build_object('users',result,'total',total,'page',greatest(p_page,0),'page_size',30);
end $$;
revoke all on function public.canvas_customer_directory(uuid,text,integer) from public,anon,authenticated;
grant execute on function public.canvas_customer_directory(uuid,text,integer) to service_role;

create function public.canvas_customer_totals(p_user uuid) returns jsonb language sql stable security definer set search_path='' as $$
  select jsonb_build_object('paid_total',coalesce((select sum(amount) from public.canvas_orders where user_id=p_user and status='paid'),0),
    'paid_orders',(select count(*) from public.canvas_orders where user_id=p_user and status='paid'),
    'active_care',(select count(*) from public.canvas_services where user_id=p_user and kind='care' and starts_at<=now() and ends_at>now()));
$$;
revoke all on function public.canvas_customer_totals(uuid) from public,anon,authenticated;
grant execute on function public.canvas_customer_totals(uuid) to service_role;

-- The existing transaction body is replaced below, retaining AI and publishing logic.

create or replace function public.canvas_transaction(p_actor uuid,p_action text,p_data jsonb default '{}') returns jsonb language plpgsql security definer set search_path='' as $$
declare profile public.canvas_profiles;project public.canvas_projects;job public.canvas_jobs;domain public.canvas_domains;ord public.canvas_orders;inv public.canvas_invoices;v_id uuid;cnt integer;fee integer;lim integer;allowance integer;start_time timestamptz;is_ad boolean;result jsonb;request_uuid uuid;
begin
 select exists(select 1 from canvas_private.admins where user_id=p_actor) into is_ad;
 if p_action='runtime_get' then return coalesce((select jsonb_object_agg(key,value) from canvas_private.settings),'{}');end if;
 if p_action='runtime_set' then insert into canvas_private.settings(key,value) values(p_data->>'key',p_data->'value') on conflict(key) do update set value=excluded.value;return '{}';end if;
 if p_action='runtime_delete' then delete from canvas_private.settings where key=p_data->>'key';return '{}';end if;
 if p_action='bootstrap_admin' then insert into canvas_private.admins(user_id) values(p_actor) on conflict do nothing;update public.canvas_profiles set role='admin',plan='ultra',plan_until=now()+interval '100 years' where id=p_actor;return '{}';end if;
 select * into profile from public.canvas_profiles where id=p_actor for update;if not found then raise exception 'Account not found';end if;
 if profile.plan in ('pro','ultra') and profile.plan_until>now() and profile.next_allowance<=now() then allowance=case when profile.plan='pro' then 200 else 500 end;while profile.next_allowance<=now() and profile.next_allowance<profile.plan_until loop insert into public.canvas_ledger(user_id,amount,description,reference) values(p_actor,allowance,'Monthly plan allowance','allowance:'||profile.next_allowance::text) on conflict do nothing;if found then update public.canvas_profiles set credits=credits+allowance where id=p_actor;end if;profile.next_allowance=profile.next_allowance+interval '1 month';end loop;update public.canvas_profiles set next_allowance=profile.next_allowance where id=p_actor;select * into profile from public.canvas_profiles where id=p_actor;end if;
 if p_action='refresh' then return to_jsonb(profile);end if;
 if p_action='select_trial' then if profile.plan is not null then raise exception 'A plan is already selected';end if;if profile.created_at+interval '30 days'<now() then raise exception 'Your welcome trial has ended. Choose a paid plan or credit pack.';end if;update public.canvas_profiles set plan='trial',plan_until=created_at+interval '30 days' where id=p_actor returning * into profile;return to_jsonb(profile);end if;
 if p_action='begin_build' then return canvas_private.begin_build(p_actor,p_data);end if;
 if p_action='create_project' then if (select count(*) from public.canvas_projects where user_id=p_actor)>=100 then raise exception 'Please archive or discuss your existing projects before opening more.';end if;insert into public.canvas_projects(user_id,title,brief,kind) values(p_actor,p_data->>'title',p_data->>'brief',p_data->>'kind') returning * into project;insert into public.canvas_messages(project_id,user_id,sender_id,body) values(project.id,p_actor,p_actor,'Project brief: '||left(project.brief,3900));return to_jsonb(project);end if;
 if p_action='start_job' then
 request_uuid=(p_data->>'request_id')::uuid;select * into job from public.canvas_jobs where id=request_uuid;if found then if job.user_id<>p_actor then raise exception 'Job not found';end if;return to_jsonb(job)||jsonb_build_object('already_exists',true);end if;
 perform pg_catalog.pg_advisory_xact_lock(17349101);
 if (select count(*) from public.canvas_jobs where created_at>=date_trunc('day',now() at time zone 'UTC') at time zone 'UTC')>=8 then raise exception 'The shared free AI allowance is resting for today. Please try again tomorrow. No credits have been used.';end if;
 if (select count(*) from public.canvas_jobs where user_id=p_actor and created_at>=date_trunc('day',now() at time zone 'UTC') at time zone 'UTC')>=6 then raise exception 'Please come back tomorrow for more AI work. Your saved drafts are still here.';end if;
 select * into project from public.canvas_projects where id=(p_data->>'project_id')::uuid and user_id=p_actor for update;if not found or project.kind<>'ai' then raise exception 'AI project not found';end if;
 if profile.plan_until is null or profile.plan_until<=now() then raise exception 'Your trial or plan has ended. Choose Pro, Ultra or a credit pack to continue.';end if;
 if exists(select 1 from public.canvas_jobs where project_id=project.id and state='pending') then raise exception 'A generation is already running for this project';end if;
 fee=case when project.latest_version_id is null then 20 else 10 end;
 if fee=20 then lim=case when profile.plan='ultra' then 10 when profile.plan='pro' then 3 else 1 end;start_time=case when profile.plan='trial' then profile.created_at else date_trunc('month',now()) end;select count(*) into cnt from public.canvas_jobs where user_id=p_actor and first_generation and state in ('pending','completed') and created_at>=start_time;if cnt>=lim then raise exception 'Your website allowance for this period is used. Upgrade your workspace for more websites.';end if;end if;
 if profile.credits<fee then raise exception 'Not enough credits. Add credits or choose a paid plan.';end if;
 update public.canvas_profiles set credits=credits-fee where id=p_actor;insert into public.canvas_ledger(user_id,amount,description,reference) values(p_actor,-fee,case when fee=20 then 'First AI website' else 'AI website edit' end,'job:'||request_uuid::text);insert into public.canvas_jobs(id,user_id,project_id,cost,first_generation) values(request_uuid,p_actor,project.id,fee,fee=20) returning * into job;return to_jsonb(job);
 end if;
 if p_action='finish_job' then
 select * into job from public.canvas_jobs where id=(p_data->>'job_id')::uuid and user_id=p_actor for update;if not found then raise exception 'Job not found';end if;if job.state<>'pending' then return to_jsonb(job);end if;
 if p_data->>'outcome'='failed' then update public.canvas_jobs set state='failed',completed_at=now() where id=job.id;update public.canvas_profiles set credits=credits+job.cost where id=p_actor;insert into public.canvas_ledger(user_id,amount,description,reference) values(p_actor,job.cost,'Unsuccessful generation refunded','refund:'||job.id::text) on conflict do nothing;return jsonb_build_object('refunded',job.cost);end if;
 if octet_length(p_data->>'html')>512000 or char_length(p_data->>'html')<100 then raise exception 'The generated page is incomplete';end if;
 insert into public.canvas_versions(project_id,user_id,html,label) values(job.project_id,p_actor,p_data->>'html',case when job.first_generation then 'First AI draft' else 'AI refinement' end) returning id into v_id;
 update public.canvas_projects set latest_version_id=v_id,approved_version_id=null,status='draft_ready' where id=job.project_id;update public.canvas_jobs set state='completed',completed_at=now() where id=job.id;
 delete from public.canvas_versions where project_id=job.project_id and id not in(select id from public.canvas_versions where project_id=job.project_id order by created_at desc limit 10) and id not in(select coalesce(published_version_id,latest_version_id) from public.canvas_projects where id=job.project_id);return jsonb_build_object('version_id',v_id);
 end if;
 if p_action='prepare_publish' then
 request_uuid=(p_data->>'request_id')::uuid;select * into domain from public.canvas_domains where user_id=p_actor and request_id=request_uuid;if found then return to_jsonb(domain);end if;
 select * into project from public.canvas_projects where id=(p_data->>'project_id')::uuid and (user_id=p_actor or is_ad) for update;if not found then raise exception 'Project not found';end if;
 if p_data->>'mode'<>'purchase' then if project.latest_version_id is null then raise exception 'Create or review a demo before launching';end if;if project.approved_version_id is distinct from project.latest_version_id and not is_ad then raise exception 'Approve the current demo before launching';end if;if project.kind='human' and not is_ad and not exists(select 1 from public.canvas_invoices where project_id=project.id and status='paid') then raise exception 'The agreed human build must be paid before launch';end if;end if;
 select * into domain from public.canvas_domains where hostname=nullif(p_data->>'hostname','') for update;
 if found and domain.project_id<>project.id then raise exception 'This address belongs to another project. Choose a different address.';end if;
 if domain.status in ('pending','dns_pending') and domain.request_id<>request_uuid then raise exception 'This address already has a launch in progress. Its status appears in Domains.';end if;
 fee=case when project.kind='human' or p_data->>'mode'<>'subdomain' or is_ad then 0 when project.published_at is null then 20 else 5 end;
 if fee>0 then if profile.credits<fee then raise exception 'Not enough publishing credits. Buy credits or choose Pro or Ultra.';end if;update public.canvas_profiles set credits=credits-fee where id=p_actor;insert into public.canvas_ledger(user_id,amount,description,reference) values(p_actor,-fee,'Subdomain publishing reservation','publish:'||request_uuid::text);end if;
 insert into public.canvas_domains(request_id,user_id,project_id,mode,slug,hostname,requested_domain,credit_cost,message) values(request_uuid,project.user_id,project.id,p_data->>'mode',nullif(p_data->>'slug',''),nullif(p_data->>'hostname',''),nullif(p_data->>'domain',''),fee,'Launch requested. DNS and HTTPS verification are pending.') on conflict(hostname) do update set request_id=excluded.request_id,status='pending',credit_cost=excluded.credit_cost,refunded=false,message=excluded.message,mode=excluded.mode returning * into domain;return to_jsonb(domain);
 end if;
 if p_action='launch_result' then select * into domain from public.canvas_domains where id=(p_data->>'domain_id')::uuid for update;if not found then raise exception 'Launch request not found';end if;
 if p_data->>'status'='failed' and not domain.refunded and domain.credit_cost>0 then update public.canvas_profiles set credits=credits+domain.credit_cost where id=domain.user_id;insert into public.canvas_ledger(user_id,amount,description,reference) values(domain.user_id,domain.credit_cost,'Unsuccessful publishing refunded','publish-refund:'||domain.request_id::text) on conflict do nothing;update public.canvas_domains set refunded=true where id=domain.id;end if;
 update public.canvas_domains set status=p_data->>'status',url=nullif(p_data->>'url',''),message=p_data->>'message' where id=domain.id returning * into domain;
 if domain.status='active' then update public.canvas_projects set published_version_id=latest_version_id,public_url=domain.url,published_at=now(),status='published' where id=domain.project_id;end if;return to_jsonb(domain);end if;
 if p_action='settle_order' then return canvas_private.complete_payment(p_actor,p_data);end if;
 raise exception 'Unknown transaction';
end $$;
revoke all on function public.canvas_transaction(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.canvas_transaction(uuid,text,jsonb) to service_role;
