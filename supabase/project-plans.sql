-- Per-project plans, included care and private domain purchase requests.
alter table public.canvas_profiles add column first_project_id uuid references public.canvas_projects(id);
update public.canvas_profiles p set first_project_id=(select id from public.canvas_projects where user_id=p.id order by created_at,id limit 1);
alter table public.canvas_projects drop constraint canvas_projects_kind_check;
alter table public.canvas_projects add constraint canvas_projects_kind_check check(kind in ('human','ai','domain'));
alter table public.canvas_projects drop constraint canvas_projects_requested_plan_check;
alter table public.canvas_projects add constraint canvas_projects_requested_plan_check check(requested_plan in ('launch','signature','studio','trial','pro','ultra','domain'));
alter table public.canvas_projects drop constraint canvas_projects_purchase_mode_check;
alter table public.canvas_projects add constraint canvas_projects_purchase_mode_check check(purchase_mode in ('try','buy','quote'));
alter table public.canvas_projects add column billing_model text not null default 'legacy' check(billing_model in ('legacy','project')),
 add column creation_request_id uuid, add column selected_period text not null default 'once' check(selected_period in ('once','monthly','yearly')),
 add column plan_scope jsonb not null default '{}', add column ai_plan text check(ai_plan in ('trial','pro','ultra','credits')),
 add column ai_plan_until timestamptz, add column ai_credits integer not null default 0 check(ai_credits>=0), add column next_ai_allowance timestamptz;
create unique index canvas_project_creation_once on public.canvas_projects(user_id,creation_request_id) where creation_request_id is not null;
alter table public.canvas_jobs add column project_wallet boolean not null default false;
alter table public.canvas_domains add column project_wallet boolean not null default false;
alter table public.canvas_ledger add column project_id uuid references public.canvas_projects(id);
create index canvas_ledger_project on public.canvas_ledger(project_id);
alter table public.canvas_services drop constraint canvas_services_kind_check;
alter table public.canvas_services add constraint canvas_services_kind_check check(kind in ('build','workspace','credits','care','custom','domain'));
create table public.canvas_domain_requests(
 id uuid primary key default gen_random_uuid(),user_id uuid not null references public.canvas_profiles(id),project_id uuid not null references public.canvas_projects(id),
 domain text not null,years integer not null check(years between 1 and 10),contact jsonb not null,
 notes text not null default '',status text not null default 'requested' check(status in ('requested','quoted','paid','registered','unavailable','cancelled')),
 invoice_id uuid references public.canvas_invoices(id),quote_expires_at timestamptz,checked_at timestamptz,registry_pricing jsonb,renewal_inr integer check(renewal_inr>0),
 admin_notes text,registration_reference text,paid_at timestamptz,registered_at timestamptz,created_at timestamptz not null default now());
create index canvas_domain_requests_owner on public.canvas_domain_requests(user_id,created_at desc);
create index canvas_domain_requests_project on public.canvas_domain_requests(project_id);
create index canvas_domain_requests_invoice on public.canvas_domain_requests(invoice_id);
alter table public.canvas_domain_requests enable row level security;
revoke all on public.canvas_domain_requests from public,anon,authenticated;
grant select on public.canvas_domain_requests to authenticated;
grant all on public.canvas_domain_requests to service_role;
create policy owner_read on public.canvas_domain_requests for select to authenticated using(user_id=(select auth.uid()) or (select canvas_private.is_admin()));

create or replace function canvas_private.begin_build(p_actor uuid,p_data jsonb) returns jsonb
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
    raise exception 'Create a project and choose its plan first';
  end if;
  if p_data->>'mode'='try' and profile.first_project_id is distinct from p.id then raise exception 'Try and pay is available only on your first project';end if;
  if p.requested_plan='studio' and coalesce((p_data->>'prepare_invoice')::boolean,false) then raise exception 'Advanced needs an accepted quote from Hritvik';end if;
  update public.canvas_profiles set studio_started_at=coalesce(studio_started_at,now()) where id=p_actor;
  update public.canvas_projects set purchase_mode=case when purchase_mode='buy' then 'buy' else p_data->>'mode' end where id=p.id;
  if coalesce((p_data->>'prepare_invoice')::boolean,false) then
    if exists(select 1 from public.canvas_invoices where project_id=p.id and status='paid' and scope->>'id'=p_data->>'plan') then raise exception 'This website plan is already paid. Its invoice is in Payments.';end if;
    select * into inv from public.canvas_invoices where project_id=p.id and status='accepted' and scope->>'id'=p_data->>'plan' order by created_at desc limit 1;
    if not found then
      insert into public.canvas_invoices(user_id,project_id,title,amount,notes,status,scope)
      values(p_actor,p.id,(p_data->'scope'->>'name')||' website build',((p_data->'scope'->>'amount')::integer/100),
        'Agreed standard plan scope, including care from first launch. Domain registration and extras are quoted separately.','accepted',p_data->'scope') returning * into inv;
    end if;
  end if;
  return jsonb_build_object('project',to_jsonb(p),'invoice',case when inv.id is null then null else to_jsonb(inv) end);
end $$;
revoke all on function canvas_private.begin_build(uuid,jsonb) from public,anon,authenticated;
grant execute on function canvas_private.begin_build(uuid,jsonb) to service_role;


create or replace function canvas_private.complete_payment(p_actor uuid,p_data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare ord public.canvas_orders;inv public.canvas_invoices;profile public.canvas_profiles;
  allowance integer;scope jsonb;items jsonb;service_kind text;title text;invoice_no text;end_time timestamptz;start_time timestamptz;care_end timestamptz;project public.canvas_projects;days integer;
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
  if ord.product in ('pro','ultra','pack_50','pack_150','pack_350') and scope->>'billing_model'='project' then
    select * into project from public.canvas_projects where id=ord.project_id and user_id=p_actor and kind='ai' for update;
    if not found then raise exception 'AI purchase needs its project';end if;
    allowance=case ord.product when 'pro' then 200 when 'ultra' then 500 when 'pack_50' then 50 when 'pack_150' then 150 else 350 end;
    if ord.product in ('pro','ultra') then
      start_time=now();
      end_time=start_time+case when ord.period='yearly' then interval '1 year' else interval '1 month' end;
      update public.canvas_projects set billing_model='project',ai_plan=ord.product,ai_plan_until=end_time,
        next_ai_allowance=start_time+interval '1 month',ai_credits=ai_credits+allowance where id=project.id;
    else
      update public.canvas_projects set billing_model='project',ai_credits=ai_credits+allowance,
        ai_plan=case when ai_plan_until is null or ai_plan_until<=now() then 'credits' else ai_plan end,
        ai_plan_until=greatest(coalesce(ai_plan_until,now()),now()+interval '30 days') where id=project.id;
    end if;
    insert into public.canvas_ledger(user_id,project_id,amount,description,reference) values(p_actor,project.id,allowance,'Project credits: '||title,'order:'||ord.id);
  elsif ord.product in ('pro','ultra') then
    allowance=case when ord.product='pro' then 200 else 500 end;
    end_time=now()+case when ord.period='yearly' then interval '1 year' else interval '1 month' end;
    update public.canvas_profiles set plan=ord.product,plan_until=end_time,next_allowance=now()+interval '1 month',credits=credits+allowance where id=p_actor;
    insert into public.canvas_ledger(user_id,amount,description,reference) values(p_actor,allowance,'Previous account plan allowance','order:'||ord.id);
  elsif ord.product in ('pack_50','pack_150','pack_350') then
    allowance=case when ord.product='pack_50' then 50 when ord.product='pack_150' then 150 else 350 end;
    update public.canvas_profiles set credits=credits+allowance,plan=case when plan_until is null or plan_until<=now() then 'credits' else plan end,plan_until=greatest(coalesce(plan_until,now()),now()+interval '30 days') where id=p_actor;
    insert into public.canvas_ledger(user_id,amount,description,reference) values(p_actor,allowance,'Previous account credit pack','order:'||ord.id);
  elsif ord.product not in ('launch','signature','studio','care','care_plus','invoice') then raise exception 'Unknown order type';end if;
  if service_kind='domain' then
    update public.canvas_domain_requests set status='paid',paid_at=now() where id=(scope->>'domain_request_id')::uuid and user_id=p_actor and invoice_id=ord.invoice_id;
    if not found then raise exception 'Domain order does not match its request';end if;
  end if;
  if service_kind='care' then
    select greatest(coalesce(maintenance_until,now()),now()) into start_time from public.canvas_projects where id=ord.project_id for update;
    if not found then raise exception 'Care needs a project';end if;
    end_time=start_time+case when scope->>'period'='yearly' then interval '1 year' else interval '1 month' end;
    update public.canvas_projects set maintenance_until=end_time where id=ord.project_id;
  elsif service_kind='build' and scope->>'billing_model'='project' and coalesce((scope->>'care_days')::integer,0)>0 then
    days=(scope->>'care_days')::integer;
    select * into project from public.canvas_projects where id=ord.project_id for update;
    care_end=case when project.published_at is not null then now()+make_interval(days=>days) else null end;
    insert into public.canvas_services(user_id,project_id,order_id,component,kind,product,title,period,scope,starts_at,ends_at)
      values(p_actor,project.id,ord.id,'included_care','care','included_care',title||' · included care','included',
        jsonb_build_object('name','Included care','care_days',days,'updates',scope->'care_updates','awaiting_launch',project.published_at is null,
          'features',jsonb_build_array(days||' days from first launch',coalesce(scope->>'care_updates','1')||' small content updates per month','Routine fixes for the agreed website'),
          'restrict',jsonb_build_array('New features, large changes, a redesign and provider charges require a quote.')),now(),care_end);
    if care_end is not null then update public.canvas_projects set maintenance_until=care_end where id=project.id;end if;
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
 for project in select * from public.canvas_projects where user_id=p_actor and billing_model='project' and ai_plan in ('pro','ultra') and ai_plan_until>now() and next_ai_allowance<=now() for update loop
   allowance=case when project.ai_plan='pro' then 200 else 500 end;
   while project.next_ai_allowance<=now() and project.next_ai_allowance<project.ai_plan_until loop
     insert into public.canvas_ledger(user_id,project_id,amount,description,reference) values(p_actor,project.id,allowance,'Monthly project allowance','project-allowance:'||project.id::text||':'||project.next_ai_allowance::text) on conflict do nothing;
     if found then update public.canvas_projects set ai_credits=ai_credits+allowance where id=project.id;end if;
     project.next_ai_allowance=project.next_ai_allowance+interval '1 month';
   end loop;
   update public.canvas_projects set next_ai_allowance=project.next_ai_allowance where id=project.id;
 end loop;
 if p_action='refresh' then return to_jsonb(profile);end if;
 if p_action='select_trial' then raise exception 'Choose the first-project trial from New project';end if;
 if p_action='begin_build' then return canvas_private.begin_build(p_actor,p_data);end if;
 if p_action in ('create_project','create_planned_project') then
   request_uuid=(p_data->>'request_id')::uuid;
   if request_uuid is null then raise exception 'A project request reference is required';end if;
   select * into project from public.canvas_projects where user_id=p_actor and creation_request_id=request_uuid;
   if found then return to_jsonb(project);end if;
   if (select count(*) from public.canvas_projects where user_id=p_actor)>=100 then raise exception 'Please discuss your existing projects before opening more';end if;
   if p_data->>'plan' not in ('launch','signature','studio','trial','pro','ultra','domain') then raise exception 'Choose a project plan';end if;
   if p_data->>'mode' not in ('try','buy','quote') then raise exception 'Choose a valid project option';end if;
   if (p_data->>'mode'='try' or p_data->>'plan'='trial') and
     (profile.first_project_id is not null or exists(select 1 from public.canvas_projects where user_id=p_actor)) then raise exception 'The free trial and Try and pay are only for your first project';end if;
   if p_data->>'mode'='try' and p_data->>'plan' not in ('launch','signature','studio','trial') then raise exception 'This plan needs payment';end if;
   if p_data->>'plan'='studio' and p_data->>'mode'='buy' then raise exception 'Advanced needs a quote from Hritvik';end if;
   insert into public.canvas_projects(user_id,title,brief,kind,requested_plan,purchase_mode,billing_model,creation_request_id,selected_period,plan_scope,ai_plan,ai_plan_until,ai_credits)
     values(p_actor,p_data->>'title',p_data->>'brief',
       case when p_data->>'plan' in ('trial','pro','ultra') then 'ai' when p_data->>'plan'='domain' then 'domain' else 'human' end,
       p_data->>'plan',p_data->>'mode','project',request_uuid,coalesce(p_data->>'period','once'),p_data->'scope',
       case when p_data->>'plan'='trial' then 'trial' else null end,
       case when p_data->>'plan'='trial' then now()+interval '30 days' else null end,
       case when p_data->>'plan'='trial' then least(profile.credits,100) else 0 end) returning * into project;
   update public.canvas_profiles set first_project_id=coalesce(first_project_id,project.id),studio_started_at=coalesce(studio_started_at,now()) where id=p_actor;
   if project.requested_plan='trial' then
     update public.canvas_profiles set credits=credits-project.ai_credits where id=p_actor;
     insert into public.canvas_ledger(user_id,amount,description,reference) values(p_actor,-project.ai_credits,'Welcome credits moved to first project','welcome-transfer:'||project.id::text);
     insert into public.canvas_ledger(user_id,project_id,amount,description,reference) values(p_actor,project.id,project.ai_credits,'First-project welcome credits','project-welcome:'||project.id::text);
   end if;
   insert into public.canvas_messages(project_id,user_id,sender_id,body) values(project.id,p_actor,p_actor,'Project brief: '||left(project.brief,3900));
   return to_jsonb(project);
 end if;
 if p_action='domain_request' then
   select * into project from public.canvas_projects where id=(p_data->>'project_id')::uuid and user_id=p_actor for update;
   if not found then raise exception 'Project not found';end if;
   select d.id into v_id from public.canvas_domain_requests d where d.project_id=project.id and d.domain=p_data->>'domain' and d.status not in ('cancelled','unavailable','registered') order by d.created_at desc limit 1;
   if v_id is not null then return (select to_jsonb(d) from public.canvas_domain_requests d where id=v_id);end if;
   insert into public.canvas_domain_requests(user_id,project_id,domain,years,contact,notes) values(p_actor,project.id,p_data->>'domain',(p_data->>'years')::integer,p_data->'contact',p_data->>'notes') returning id into v_id;
   return (select to_jsonb(d) from public.canvas_domain_requests d where id=v_id);
 end if;
 if p_action='domain_quote' then
   perform 1 from public.canvas_domain_requests where id=(p_data->>'request_id')::uuid and user_id=p_actor and status in ('requested','quoted') for update;
   if not found then raise exception 'This request is no longer awaiting a quote';end if;
   if exists(select 1 from public.canvas_orders where invoice_id=(select invoice_id from public.canvas_domain_requests where id=(p_data->>'request_id')::uuid) and status='created') then raise exception 'A checkout is already open for this quote';end if;
   update public.canvas_invoices set status='cancelled' where id=(select invoice_id from public.canvas_domain_requests where id=(p_data->>'request_id')::uuid) and status in ('quoted','accepted');
   insert into public.canvas_invoices(user_id,project_id,title,amount,notes,scope)
     select p_actor,d.project_id,'Domain registration · '||d.domain,(p_data->>'amount')::integer,p_data->>'notes',p_data->'scope' from public.canvas_domain_requests d where d.id=(p_data->>'request_id')::uuid returning * into inv;
   update public.canvas_domain_requests set status='quoted',invoice_id=inv.id,quote_expires_at=now()+interval '24 hours',checked_at=now(),registry_pricing=p_data->'pricing',renewal_inr=nullif(p_data->>'renewal_inr','')::integer,admin_notes=p_data->>'notes' where id=(p_data->>'request_id')::uuid;
   return to_jsonb(inv);
 end if;
 if p_action='start_job' then
 request_uuid=(p_data->>'request_id')::uuid;select * into job from public.canvas_jobs where id=request_uuid;if found then if job.user_id<>p_actor then raise exception 'Job not found';end if;return to_jsonb(job)||jsonb_build_object('already_exists',true);end if;
 perform pg_catalog.pg_advisory_xact_lock(17349101);
 if (select count(*) from public.canvas_jobs where created_at>=date_trunc('day',now() at time zone 'UTC') at time zone 'UTC')>=8 then raise exception 'The shared free AI allowance is resting for today. Please try again tomorrow. No credits have been used.';end if;
 if (select count(*) from public.canvas_jobs where user_id=p_actor and created_at>=date_trunc('day',now() at time zone 'UTC') at time zone 'UTC')>=6 then raise exception 'Please come back tomorrow for more AI work. Your saved drafts are still here.';end if;
 select * into project from public.canvas_projects where id=(p_data->>'project_id')::uuid and user_id=p_actor for update;if not found or project.kind<>'ai' then raise exception 'AI project not found';end if;
 if (case when project.billing_model='project' then project.ai_plan_until is null or project.ai_plan_until<=now() else profile.plan_until is null or profile.plan_until<=now() end) then raise exception 'This project needs an active AI plan or credit pack before generation';end if;
 if exists(select 1 from public.canvas_jobs where project_id=project.id and state='pending') then raise exception 'A generation is already running for this project';end if;
 fee=case when project.latest_version_id is null then 20 else 10 end;
 if fee=20 and project.billing_model='legacy' then lim=case when profile.plan='ultra' then 10 when profile.plan='pro' then 3 else 1 end;start_time=case when profile.plan='trial' then profile.created_at else date_trunc('month',now()) end;select count(*) into cnt from public.canvas_jobs where user_id=p_actor and first_generation and state in ('pending','completed') and created_at>=start_time;if cnt>=lim then raise exception 'Your website allowance for this period is used. Upgrade your workspace for more websites.';end if;end if;
 if (case when project.billing_model='project' then project.ai_credits else profile.credits end)<fee then raise exception 'Not enough credits for this project. Add credits or renew its AI plan';end if;
 if project.billing_model='project' then update public.canvas_projects set ai_credits=ai_credits-fee where id=project.id;else update public.canvas_profiles set credits=credits-fee where id=p_actor;end if;
 insert into public.canvas_ledger(user_id,project_id,amount,description,reference) values(p_actor,project.id,-fee,case when fee=20 then 'First AI website' else 'AI website edit' end,'job:'||request_uuid::text);insert into public.canvas_jobs(id,user_id,project_id,cost,first_generation,project_wallet) values(request_uuid,p_actor,project.id,fee,fee=20,project.billing_model='project') returning * into job;return to_jsonb(job);
 end if;
 if p_action='finish_job' then
 select * into job from public.canvas_jobs where id=(p_data->>'job_id')::uuid and user_id=p_actor for update;if not found then raise exception 'Job not found';end if;if job.state<>'pending' then return to_jsonb(job);end if;
 if p_data->>'outcome'='failed' then update public.canvas_jobs set state='failed',completed_at=now() where id=job.id;if job.project_wallet then update public.canvas_projects set ai_credits=ai_credits+job.cost where id=job.project_id;else update public.canvas_profiles set credits=credits+job.cost where id=p_actor;end if;insert into public.canvas_ledger(user_id,amount,description,reference) values(p_actor,job.cost,'Unsuccessful generation refunded','refund:'||job.id::text) on conflict do nothing;return jsonb_build_object('refunded',job.cost);end if;
 if octet_length(p_data->>'html')>512000 or char_length(p_data->>'html')<100 then raise exception 'The generated page is incomplete';end if;
 insert into public.canvas_versions(project_id,user_id,html,label) values(job.project_id,p_actor,p_data->>'html',case when job.first_generation then 'First AI draft' else 'AI refinement' end) returning id into v_id;
 update public.canvas_projects set latest_version_id=v_id,approved_version_id=null,status='draft_ready' where id=job.project_id;update public.canvas_jobs set state='completed',completed_at=now() where id=job.id;
 delete from public.canvas_versions where project_id=job.project_id and id not in(select id from public.canvas_versions where project_id=job.project_id order by created_at desc limit 10) and id not in(select coalesce(published_version_id,latest_version_id) from public.canvas_projects where id=job.project_id);return jsonb_build_object('version_id',v_id);
 end if;
 if p_action='prepare_publish' then
 request_uuid=(p_data->>'request_id')::uuid;select * into domain from public.canvas_domains where user_id=p_actor and request_id=request_uuid;if found then return to_jsonb(domain);end if;
 select * into project from public.canvas_projects where id=(p_data->>'project_id')::uuid and (user_id=p_actor or is_ad) for update;if not found then raise exception 'Project not found';end if;
 if p_data->>'mode'<>'purchase' then if project.latest_version_id is null then raise exception 'Create or review a demo before launching';end if;if project.approved_version_id is distinct from project.latest_version_id and not is_ad then raise exception 'Approve the current demo before launching';end if;if project.kind='human' and not is_ad and not exists(select 1 from public.canvas_invoices where project_id=project.id and status='paid' and coalesce(scope->>'kind','custom') in ('build','custom')) then raise exception 'The agreed human build must be paid before launch';end if;end if;
 select * into domain from public.canvas_domains where hostname=nullif(p_data->>'hostname','') for update;
 if found and domain.project_id<>project.id then raise exception 'This address belongs to another project. Choose a different address.';end if;
 if domain.status in ('pending','dns_pending') and domain.request_id<>request_uuid then raise exception 'This address already has a launch in progress. Its status appears in Domains.';end if;
 fee=case when project.kind='human' or p_data->>'mode'<>'subdomain' or is_ad then 0 when project.published_at is null then 20 else 5 end;
 if project.kind='domain' then raise exception 'Choose a website project to publish';end if;
 if fee>0 then
   if (case when project.billing_model='project' then project.ai_credits else profile.credits end)<fee then raise exception 'Not enough publishing credits for this project. Add credits or connect a domain you own';end if;
   if project.billing_model='project' then update public.canvas_projects set ai_credits=ai_credits-fee where id=project.id;else update public.canvas_profiles set credits=credits-fee where id=p_actor;end if;
   insert into public.canvas_ledger(user_id,project_id,amount,description,reference) values(p_actor,project.id,-fee,'Subdomain publishing reservation','publish:'||request_uuid::text);
 end if;
 insert into public.canvas_domains(request_id,user_id,project_id,mode,slug,hostname,requested_domain,credit_cost,project_wallet,message) values(request_uuid,project.user_id,project.id,p_data->>'mode',nullif(p_data->>'slug',''),nullif(p_data->>'hostname',''),nullif(p_data->>'domain',''),fee,project.billing_model='project','Launch requested. DNS and HTTPS verification are pending.') on conflict(hostname) do update set request_id=excluded.request_id,status='pending',credit_cost=excluded.credit_cost,project_wallet=excluded.project_wallet,refunded=false,message=excluded.message,mode=excluded.mode returning * into domain;return to_jsonb(domain);
 end if;
 if p_action='launch_result' then select * into domain from public.canvas_domains where id=(p_data->>'domain_id')::uuid for update;if not found then raise exception 'Launch request not found';end if;
 if p_data->>'status'='failed' and not domain.refunded and domain.credit_cost>0 then if domain.project_wallet then update public.canvas_projects set ai_credits=ai_credits+domain.credit_cost where id=domain.project_id;else update public.canvas_profiles set credits=credits+domain.credit_cost where id=domain.user_id;end if;insert into public.canvas_ledger(user_id,amount,description,reference) values(domain.user_id,domain.credit_cost,'Unsuccessful publishing refunded','publish-refund:'||domain.request_id::text) on conflict do nothing;update public.canvas_domains set refunded=true where id=domain.id;end if;
 update public.canvas_domains set status=p_data->>'status',url=nullif(p_data->>'url',''),message=p_data->>'message' where id=domain.id returning * into domain;
 if domain.status='active' then
  update public.canvas_projects set published_version_id=latest_version_id,public_url=domain.url,published_at=coalesce(published_at,now()),status='published' where id=domain.project_id;
  update public.canvas_services set starts_at=now(),ends_at=now()+make_interval(days=>(scope->>'care_days')::integer),scope=scope||'{"awaiting_launch":false}'::jsonb
    where project_id=domain.project_id and component='included_care' and scope->>'awaiting_launch'='true';
  update public.canvas_projects set maintenance_until=greatest(maintenance_until,(select max(ends_at) from public.canvas_services where project_id=domain.project_id and kind='care')) where id=domain.project_id;
 end if;return to_jsonb(domain);end if;
 if p_action='settle_order' then return canvas_private.complete_payment(p_actor,p_data);end if;
 raise exception 'Unknown transaction';
end $$;
revoke all on function public.canvas_transaction(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.canvas_transaction(uuid,text,jsonb) to service_role;
create or replace function public.canvas_customer_directory(p_actor uuid,p_query text default '',p_page integer default 0) returns jsonb
language plpgsql security definer set search_path='' as $$
declare result jsonb;total integer;
begin
  if not exists(select 1 from canvas_private.admins where user_id=p_actor) then raise exception 'Admin access required';end if;
  select count(*) into total from public.canvas_profiles where role='client' and (full_name ilike '%'||p_query||'%' or email ilike '%'||p_query||'%');
  select coalesce(jsonb_agg(to_jsonb(c)||jsonb_build_object(
    'credit_total',c.credits+coalesce((select sum(ai_credits) from public.canvas_projects where user_id=c.id and billing_model='project'),0),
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

create or replace function public.canvas_customer_totals(p_user uuid) returns jsonb language sql stable security definer set search_path='' as $$
  select jsonb_build_object('paid_total',coalesce((select sum(amount) from public.canvas_orders where user_id=p_user and status='paid'),0),
    'paid_orders',(select count(*) from public.canvas_orders where user_id=p_user and status='paid'),
    'active_care',(select count(*) from public.canvas_services where user_id=p_user and kind='care' and starts_at<=now() and ends_at>now()));
$$;
revoke all on function public.canvas_customer_totals(uuid) from public,anon,authenticated;
grant execute on function public.canvas_customer_totals(uuid) to service_role;



