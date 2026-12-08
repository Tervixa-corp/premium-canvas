create schema if not exists canvas_private;
revoke all on schema canvas_private from public,anon,authenticated;
create table canvas_private.settings(key text primary key,value jsonb not null);
create table canvas_private.admins(user_id uuid primary key references auth.users(id) on delete cascade);
alter table canvas_private.settings enable row level security;
alter table canvas_private.admins enable row level security;
create table public.canvas_profiles(id uuid primary key references auth.users(id) on delete cascade,email text not null,full_name text not null default '',role text not null default 'client' check(role in ('client','admin')),credits integer not null default 100 check(credits>=0),plan text check(plan in ('trial','pro','ultra','credits')),plan_until timestamptz,next_allowance timestamptz,created_at timestamptz not null default now());
create table public.canvas_projects(id uuid primary key default gen_random_uuid(),user_id uuid not null references public.canvas_profiles(id),title text not null check(char_length(title) between 1 and 100),brief text not null check(char_length(brief)<=4000),kind text not null check(kind in ('human','ai')),status text not null default 'brief_received',latest_version_id uuid,approved_version_id uuid,published_version_id uuid,demo_url text,public_url text,published_at timestamptz,maintenance_until timestamptz,created_at timestamptz not null default now());
create table public.canvas_versions(id uuid primary key default gen_random_uuid(),project_id uuid not null references public.canvas_projects(id) on delete cascade,user_id uuid not null references public.canvas_profiles(id),html text check(octet_length(html)<=512000),url text,label text not null,created_at timestamptz not null default now());
create table public.canvas_messages(id uuid primary key default gen_random_uuid(),project_id uuid not null references public.canvas_projects(id) on delete cascade,user_id uuid not null references public.canvas_profiles(id),sender_id uuid not null references public.canvas_profiles(id),body text not null check(char_length(body) between 1 and 4000),created_at timestamptz not null default now());
create table public.canvas_ledger(id uuid primary key default gen_random_uuid(),user_id uuid not null references public.canvas_profiles(id),amount integer not null,description text not null,reference text not null,created_at timestamptz not null default now(),unique(user_id,reference));
create table public.canvas_jobs(id uuid primary key,user_id uuid not null references public.canvas_profiles(id),project_id uuid not null references public.canvas_projects(id),cost integer not null,first_generation boolean not null,state text not null default 'pending' check(state in ('pending','completed','failed')),created_at timestamptz not null default now(),completed_at timestamptz);
create table public.canvas_domains(id uuid primary key default gen_random_uuid(),request_id uuid not null,user_id uuid not null references public.canvas_profiles(id),project_id uuid not null references public.canvas_projects(id),mode text not null check(mode in ('subdomain','existing','purchase')),slug text,hostname text unique,requested_domain text,status text not null default 'pending',url text,message text,credit_cost integer not null default 0,refunded boolean not null default false,created_at timestamptz not null default now(),unique(user_id,request_id));
create table public.canvas_invoices(id uuid primary key default gen_random_uuid(),user_id uuid not null references public.canvas_profiles(id),project_id uuid not null references public.canvas_projects(id),title text not null,amount integer not null check(amount>0),domain_amount integer not null default 0 check(domain_amount>=0),notes text not null,maintenance_days integer not null default 0,status text not null default 'quoted' check(status in ('quoted','accepted','paid','cancelled')),created_at timestamptz not null default now());
create table public.canvas_orders(id text primary key,user_id uuid not null references public.canvas_profiles(id),product text not null,period text not null,amount integer not null check(amount>0),invoice_id uuid references public.canvas_invoices(id),status text not null default 'created',payment_id text unique,created_at timestamptz not null default now(),paid_at timestamptz);
create index on public.canvas_projects(user_id);
create index on public.canvas_versions(project_id,created_at desc);
create index on public.canvas_messages(project_id,created_at);
create index on public.canvas_messages(user_id);
create index on public.canvas_ledger(user_id,created_at desc);
create index on public.canvas_jobs(user_id,created_at);
create index on public.canvas_jobs(project_id,state);
create index on public.canvas_domains(project_id);
create index on public.canvas_domains(user_id);
create index on public.canvas_invoices(user_id);
create index on public.canvas_invoices(project_id);
create index on public.canvas_orders(user_id);
create unique index canvas_one_invoice_checkout on public.canvas_orders(invoice_id) where invoice_id is not null and status='created';

create function canvas_private.is_admin() returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from canvas_private.admins where user_id=(select auth.uid())); $$;
revoke all on function canvas_private.is_admin() from public;
grant usage on schema canvas_private to authenticated;
grant execute on function canvas_private.is_admin() to authenticated;
do $$ declare t text;begin foreach t in array array['canvas_profiles','canvas_projects','canvas_versions','canvas_messages','canvas_ledger','canvas_jobs','canvas_domains','canvas_invoices','canvas_orders'] loop execute format('alter table public.%I enable row level security',t);execute format('revoke all on public.%I from anon,authenticated',t);execute format('grant select on public.%I to authenticated',t);execute format('grant all on public.%I to service_role',t);if t='canvas_profiles' then execute format('create policy owner_read on public.%I for select to authenticated using(id=(select auth.uid()) or (select canvas_private.is_admin()))',t);else execute format('create policy owner_read on public.%I for select to authenticated using(user_id=(select auth.uid()) or (select canvas_private.is_admin()))',t);end if;end loop;end $$;

create function canvas_private.new_account() returns trigger language plpgsql security definer set search_path='' as $$ begin insert into public.canvas_profiles(id,email,full_name) values(new.id,coalesce(new.email,''),left(coalesce(new.raw_user_meta_data->>'full_name',''),80));insert into public.canvas_ledger(user_id,amount,description,reference) values(new.id,100,'Welcome to Canvas','welcome');return new;end $$;
revoke all on function canvas_private.new_account() from public;
create trigger canvas_welcome after insert on auth.users for each row execute function canvas_private.new_account();

-- Service-only transactional entry point. Clients cannot change balances, roles or plans.
create function public.canvas_transaction(p_actor uuid,p_action text,p_data jsonb default '{}') returns jsonb language plpgsql security definer set search_path='' as $$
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
 if p_action='settle_order' then select * into ord from public.canvas_orders where id=p_data->>'order_id' for update;if not found then raise exception 'Order not found';end if;if ord.status='paid' then return jsonb_build_object('already_paid',true);end if;
 if p_actor is distinct from ord.user_id then raise exception 'Order does not belong to this account';end if;
 update public.canvas_orders set status='paid',payment_id=p_data->>'payment_id',paid_at=now() where id=ord.id;
 if ord.product in ('pro','ultra') then allowance=case when ord.product='pro' then 200 else 500 end;update public.canvas_profiles set plan=ord.product,plan_until=now()+case when ord.period='yearly' then interval '1 year' else interval '1 month' end,next_allowance=now()+interval '1 month',credits=credits+allowance where id=ord.user_id;insert into public.canvas_ledger(user_id,amount,description,reference) values(ord.user_id,allowance,'Paid plan allowance','order:'||ord.id);
 elsif ord.product like 'pack_%' then allowance=case when ord.product='pack_50' then 50 when ord.product='pack_150' then 150 when ord.product='pack_350' then 350 else 0 end;if allowance=0 then raise exception 'Unknown credit pack';end if;update public.canvas_profiles set credits=credits+allowance,plan=case when plan_until is null or plan_until<=now() then 'credits' else plan end,plan_until=greatest(coalesce(plan_until,now()),now()+interval '30 days') where id=ord.user_id;insert into public.canvas_ledger(user_id,amount,description,reference) values(ord.user_id,allowance,'Purchased credit pack','order:'||ord.id);
 elsif ord.product='invoice' then select * into inv from public.canvas_invoices where id=ord.invoice_id for update;if inv.status<>'accepted' then raise exception 'Invoice is not accepted';end if;update public.canvas_invoices set status='paid' where id=inv.id;if inv.maintenance_days>0 then update public.canvas_projects set maintenance_until=greatest(coalesce(maintenance_until,now()),now())+make_interval(days=>inv.maintenance_days) where id=inv.project_id;end if;
 else raise exception 'Unknown order';end if;return jsonb_build_object('paid',true);
 end if;
 raise exception 'Unknown transaction';
end $$;
revoke all on function public.canvas_transaction(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.canvas_transaction(uuid,text,jsonb) to service_role;
-- Only the authenticated Edge Function can invoke transactions. Browser reads are protected by RLS.
revoke execute on function public.rls_auto_enable() from public,anon,authenticated;
create index canvas_versions_user_idx on public.canvas_versions(user_id);
create index canvas_messages_sender_time_idx on public.canvas_messages(sender_id,created_at desc);
