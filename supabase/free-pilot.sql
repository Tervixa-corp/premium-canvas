-- Additive protections for the zero-budget pilot. Existing purchases are retained.
create table if not exists public.canvas_assets (
 id uuid primary key default gen_random_uuid(), project_id uuid not null references public.canvas_projects(id),
 user_id uuid not null references public.canvas_profiles(id), name text not null, object_path text not null unique,
 size_bytes integer not null check(size_bytes between 1 and 5242880), mime_type text not null,
 state text not null default 'pending' check(state in ('pending','ready','failed')),
 created_at timestamptz not null default now()
);
create index if not exists canvas_assets_project on public.canvas_assets(project_id,created_at desc);
create table if not exists public.canvas_privacy_requests (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references public.canvas_profiles(id),
 kind text not null check(kind in ('export','delete')), status text not null default 'requested',
 note text not null default '', created_at timestamptz not null default now()
);
create unique index if not exists canvas_privacy_one_open on public.canvas_privacy_requests(user_id,kind) where status='requested';
create table if not exists canvas_private.request_windows (
 actor uuid not null, kind text not null, window_at timestamptz not null, hits integer not null,
 primary key(actor,kind,window_at)
);
create table if not exists canvas_private.audit (
 id uuid primary key default gen_random_uuid(), actor uuid, action text not null,
 project_id uuid, created_at timestamptz not null default now()
);
alter table public.canvas_assets enable row level security;
alter table public.canvas_privacy_requests enable row level security;
alter table canvas_private.request_windows enable row level security;
alter table canvas_private.audit enable row level security;
revoke all on canvas_private.request_windows,canvas_private.audit from public,anon,authenticated;
revoke all on public.canvas_assets,public.canvas_privacy_requests from public,anon,authenticated;
grant select on public.canvas_assets,public.canvas_privacy_requests to authenticated;

create or replace function canvas_private.session_mfa_ok() returns boolean
language sql stable security definer set search_path='' as $$
 select coalesce(auth.jwt()->>'aal','aal1')='aal2' or not exists(
   select 1 from auth.mfa_factors where user_id=(select auth.uid()) and status='verified'
 );
$$;
revoke all on function canvas_private.session_mfa_ok() from public;
grant execute on function canvas_private.session_mfa_ok() to authenticated;
create or replace function canvas_private.is_admin() returns boolean
language sql stable security definer set search_path='' as $$
 select canvas_private.session_mfa_ok() and exists(select 1 from canvas_private.admins where user_id=(select auth.uid()));
$$;
do $$ declare t text; begin
 for t in select tablename from pg_tables where schemaname='public' and tablename like 'canvas_%' loop
   execute format('drop policy if exists canvas_mfa_gate on public.%I',t);
   execute format('create policy canvas_mfa_gate on public.%I as restrictive for all to authenticated using ((select canvas_private.session_mfa_ok())) with check ((select canvas_private.session_mfa_ok()))',t);
 end loop;
end $$;
drop policy if exists canvas_assets_read on public.canvas_assets;
create policy canvas_assets_read on public.canvas_assets for select to authenticated using(user_id=(select auth.uid()) or (select canvas_private.is_admin()));
drop policy if exists canvas_privacy_read on public.canvas_privacy_requests;
create policy canvas_privacy_read on public.canvas_privacy_requests for select to authenticated using(user_id=(select auth.uid()) or (select canvas_private.is_admin()));

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('canvas-files','canvas-files',false,5242880,array['image/jpeg','image/png','image/webp','application/pdf'])
 on conflict(id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists canvas_files_read on storage.objects;
create policy canvas_files_read on storage.objects for select to authenticated using(
 bucket_id='canvas-files' and (select canvas_private.session_mfa_ok()) and exists(
   select 1 from public.canvas_assets a where a.object_path=storage.objects.name and a.state='ready' and
   (a.user_id=(select auth.uid()) or (select canvas_private.is_admin()))
 )
);
-- Browser upload/delete privileges are deliberately absent. The API measures files
-- before a service-only reservation and enforces project/global quotas atomically.
insert into canvas_private.settings(key,value) values('pilot_paid_ai_enabled','false'::jsonb),('merchant_approved','false'::jsonb)
 on conflict(key) do nothing;

create or replace function public.canvas_pilot(p_actor uuid,p_action text,p_data jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare is_ad boolean; row_asset public.canvas_assets; project public.canvas_projects;
 v_window_at timestamptz; v_hits integer; lim integer; used bigint; reserved bigint; rows jsonb; records jsonb:='{}'; t text;
begin
 is_ad:=exists(select 1 from canvas_private.admins where user_id=p_actor);
 if p_action='health' then return jsonb_build_object('database',true,'checked_at',now());end if;
 if p_actor is null or not exists(select 1 from public.canvas_profiles where id=p_actor) then raise exception 'Account not found';end if;
 if p_action='limit' then
    if p_data->>'kind' in ('send_message','create_planned_project','create_project','upload_asset') and pg_database_size(current_database())>471859200 then raise exception 'New content is paused near the shared free database allowance. Contact Hritvik';end if;
   lim:=case p_data->>'kind' when 'send_message' then 12 when 'create_planned_project' then 10
     when 'create_project' then 10 when 'upload_asset' then 20 when 'checkout' then 10
     when 'domain_search' then 20 when 'domain_request' then 5 when 'admin_backup' then 4 else 30 end;
   v_window_at:=case when p_data->>'kind'='send_message' then date_trunc('minute',now()) else date_trunc('hour',now()) end;
   insert into canvas_private.request_windows(actor,kind,window_at,hits) values(p_actor,p_data->>'kind',v_window_at,1)
     on conflict(actor,kind,window_at) do update set hits=canvas_private.request_windows.hits+1 returning request_windows.hits into v_hits;
   if v_hits>lim then raise exception 'Please give this action a moment before trying again';end if;
   delete from canvas_private.request_windows where request_windows.window_at<now()-interval '2 days';
   return '{}';
 end if;
 if p_action='event' then
   insert into canvas_private.audit(actor,action,project_id) values(p_actor,left(p_data->>'action',60),nullif(p_data->>'project_id','')::uuid);
   delete from canvas_private.audit where created_at<now()-interval '90 days';return '{}';
 end if;
 if p_action='reserve_asset' then
   select * into project from public.canvas_projects where id=(p_data->>'project_id')::uuid and (user_id=p_actor or is_ad);
   if not found then raise exception 'Project not found';end if;
   perform pg_catalog.pg_advisory_xact_lock(17349202);
   select coalesce(sum(size_bytes),0) into used from public.canvas_assets where project_id=project.id and state in ('pending','ready');
   if used+(p_data->>'size_bytes')::integer>26214400 then raise exception 'This project has reached its 25 MB free-pilot upload allowance. Talk to Hritvik about larger files';end if;
   select coalesce(sum(size_bytes),0) into used from public.canvas_assets where state in ('pending','ready');
   select coalesce(sum(coalesce((metadata->>'size')::bigint,0)),0) into reserved from storage.objects where bucket_id<>'canvas-files';
   if used+reserved+(p_data->>'size_bytes')::integer>838860800 then raise exception 'Uploads are paused to protect the shared free storage allowance. Your existing files are safe';end if;
   insert into public.canvas_assets(id,project_id,user_id,name,object_path,size_bytes,mime_type)
     values((p_data->>'id')::uuid,project.id,project.user_id,left(p_data->>'name',150),p_data->>'object_path',(p_data->>'size_bytes')::integer,p_data->>'mime_type') returning * into row_asset;
   return to_jsonb(row_asset);
 end if;
 if p_action='finish_asset' then
   select * into row_asset from public.canvas_assets where id=(p_data->>'id')::uuid and (user_id=p_actor or is_ad) for update;
   if not found then raise exception 'File not found';end if;
   update public.canvas_assets set state=case when p_data->>'state'='ready' then 'ready' else 'failed' end where id=row_asset.id;
   return '{}';
 end if;
 if p_action='privacy_request' then
   if p_data->>'kind' not in ('export','delete') then raise exception 'Choose a valid request';end if;
   insert into public.canvas_privacy_requests(user_id,kind,note) values(p_actor,p_data->>'kind',left(coalesce(p_data->>'note',''),1000)) on conflict do nothing;
   return jsonb_build_object('requested',true);
 end if;
 if p_action in ('backup','user_export') then
   if p_action='backup' and not is_ad then raise exception 'Admin access required';end if;
   for t in select tablename from pg_tables where schemaname='public' and tablename like 'canvas_%' order by tablename loop
     if p_action='backup' then execute format('select coalesce(jsonb_agg(to_jsonb(r)),''[]''::jsonb) from public.%I r',t) into rows;
     elsif t='canvas_profiles' then select coalesce(jsonb_agg(to_jsonb(r)),'[]'::jsonb) into rows from public.canvas_profiles r where id=p_actor;
     else execute format('select coalesce(jsonb_agg(to_jsonb(r)),''[]''::jsonb) from public.%I r where user_id=$1',t) into rows using p_actor;end if;
     records:=records||jsonb_build_object(t,rows);
   end loop;
   return jsonb_build_object('format','canvas-records-v1','project_ref','sulaibnjkdipikqvgixe','created_at',now(),'records',records,
     'excluded',jsonb_build_array('Authentication passwords and OAuth credentials','Private runtime secrets','Uploaded file bytes'));
 end if;
 if p_action='operations' then
   if not is_ad then raise exception 'Admin access required';end if;
   return jsonb_build_object(
     'database_bytes',pg_database_size(current_database()),'database_allowance',524288000,
     'file_bytes',(select coalesce(sum(size_bytes),0) from public.canvas_assets where state in ('pending','ready')),'file_allowance',838860800,
     'jobs_today',(select count(*) from public.canvas_jobs where created_at>=date_trunc('day',now() at time zone 'UTC') at time zone 'UTC'),'jobs_limit',8,
     'failed_jobs',(select count(*) from public.canvas_jobs where state='failed' and created_at>now()-interval '7 days'),
     'stuck_jobs',(select count(*) from public.canvas_jobs where state='pending' and created_at<now()-interval '5 minutes'),
     'unpaid_orders',(select count(*) from public.canvas_orders where status='created'),
     'launches',(select coalesce(jsonb_agg(jsonb_build_object('id',id,'project_id',project_id,'hostname',hostname,'status',status,'message',message)),'[]'::jsonb) from public.canvas_domains where status<>'active'),
     'care_ending',(select coalesce(jsonb_agg(jsonb_build_object('project_id',project_id,'title',title,'ends_at',ends_at)),'[]'::jsonb) from public.canvas_services where kind='care' and ends_at between now() and now()+interval '14 days'),
     'privacy_requests',(select coalesce(jsonb_agg(to_jsonb(r)),'[]'::jsonb) from public.canvas_privacy_requests r where status='requested'),
     'last_export',(select max(created_at) from canvas_private.audit where action='backup_download_prepared'),
     'audit',(select coalesce(jsonb_agg(to_jsonb(r)),'[]'::jsonb) from (select action,created_at,project_id from canvas_private.audit order by created_at desc limit 20) r),
     'rls_protected',not exists(select 1 from pg_tables where schemaname='public' and tablename like 'canvas_%' and not rowsecurity)
   );
 end if;
 if p_action='publish_preview' then
   select * into project from public.canvas_projects where id=(p_data->>'project_id')::uuid and (user_id=p_actor or is_ad) for update;
   if not found or project.kind='domain' then raise exception 'Choose a website project';end if;
   if project.latest_version_id is null then raise exception 'Create or review a demo before publishing';end if;
   if not is_ad and project.approved_version_id is distinct from project.latest_version_id then raise exception 'Approve the current demo before publishing';end if;
   if project.kind='human' and not is_ad and not exists(select 1 from public.canvas_invoices where project_id=project.id and status='paid' and coalesce(scope->>'kind','build')<>'domain') then raise exception 'Human website publishing requires the agreed build payment';end if;
   perform pg_catalog.pg_advisory_xact_lock(17349203);
   if exists(select 1 from public.canvas_domains where slug=p_data->>'slug' and project_id<>project.id) then raise exception 'This Canvas link belongs to another project';end if;
   insert into public.canvas_domains(request_id,user_id,project_id,mode,slug,hostname,status,url,message)
     values((p_data->>'request_id')::uuid,project.user_id,project.id,'preview',p_data->>'slug',null,'active','https://canvas.tervixa.in/s/'||(p_data->>'slug'),'Your free Canvas link is live. No publishing credits were used.')
     on conflict(slug) where mode='preview' do update set status='active',url=excluded.url,message=excluded.message,request_id=excluded.request_id;
   update public.canvas_projects set published_version_id=latest_version_id,public_url='https://canvas.tervixa.in/s/'||(p_data->>'slug'),published_at=coalesce(published_at,now()),status='published' where id=project.id;
   update public.canvas_services set starts_at=now(),ends_at=now()+make_interval(days=>(scope->>'care_days')::integer),scope=scope||'{"awaiting_launch":false}'::jsonb where project_id=project.id and component='included_care' and scope->>'awaiting_launch'='true';
   update public.canvas_projects set maintenance_until=greatest(maintenance_until,(select max(ends_at) from public.canvas_services where project_id=project.id and kind='care')) where id=project.id;
   return jsonb_build_object('url','https://canvas.tervixa.in/s/'||(p_data->>'slug'),'credits_used',0);
 end if;
 raise exception 'This pilot action is not available';
end $$;
revoke all on function public.canvas_pilot(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.canvas_pilot(uuid,text,jsonb) to service_role;
-- A preview link is distinct from a custom domain: it needs no DNS purchase.
alter table public.canvas_domains drop constraint if exists canvas_domains_mode_check;
alter table public.canvas_domains add constraint canvas_domains_mode_check check(mode in ('subdomain','existing','purchase','preview'));
create unique index if not exists canvas_preview_slug on public.canvas_domains(slug) where mode='preview';
