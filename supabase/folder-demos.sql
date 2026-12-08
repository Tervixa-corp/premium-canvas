-- Temporary folder demos: only metadata is stored in the database.
create table canvas_private.demo_uploads (
 id uuid primary key default gen_random_uuid(),
 request_id uuid not null unique,
 project_id uuid not null references public.canvas_projects(id) on delete cascade,
 user_id uuid not null references public.canvas_profiles(id) on delete cascade,
 created_by uuid not null references auth.users(id),
 state text not null default 'uploading' check(state in ('uploading','deploying','ready','failed','cancelled','expired')),
 expected_files jsonb not null,
 uploaded_files jsonb not null default '{}',
 upload_token jsonb,
 upload_until timestamptz not null default now()+interval '2 hours',
 expires_at timestamptz,
 deployment_id text,
 preview_url text,
 version_id uuid references public.canvas_versions(id) on delete set null,
 error text,
 created_at timestamptz not null default now()
);
create index demo_upload_cleanup on canvas_private.demo_uploads(expires_at) where state in ('ready','deploying');
create index demo_upload_project on canvas_private.demo_uploads(project_id,created_at desc);
create table canvas_private.demo_routes (
 project_id uuid primary key references public.canvas_projects(id) on delete cascade,
 path text not null unique,
 upload_id uuid references canvas_private.demo_uploads(id) on delete set null
);
create table canvas_private.demo_cleanup_requests(id uuid primary key,expires_at timestamptz not null);
alter table canvas_private.demo_uploads enable row level security;
alter table canvas_private.demo_routes enable row level security;
alter table canvas_private.demo_cleanup_requests enable row level security;
revoke all on canvas_private.demo_uploads,canvas_private.demo_routes,canvas_private.demo_cleanup_requests from public,anon,authenticated;
alter table public.canvas_versions add column demo_upload_id uuid references canvas_private.demo_uploads(id) on delete set null;

create function public.canvas_demo_data(p_actor uuid,p_action text,p_data jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare d canvas_private.demo_uploads; p public.canvas_projects; v public.canvas_versions;
 r canvas_private.demo_routes; file_entry jsonb; path_value text; total_bytes bigint; count_files int;
begin
 if p_action in ('begin','get','file','token','claim','deployed','ready','fail','cancel') and
    not exists(select 1 from canvas_private.admins where user_id=p_actor) then raise exception 'Admin access required'; end if;
 if p_action='begin' then
  select * into p from public.canvas_projects where id=(p_data->>'project_id')::uuid for update;
  if not found then raise exception 'Project not found';end if;
  select * into d from canvas_private.demo_uploads where request_id=(p_data->>'request_id')::uuid;
  if found then
   if d.project_id<>p.id or d.created_by<>p_actor then raise exception 'Upload does not belong to this project';end if;
   return to_jsonb(d);
  end if;
  if exists(select 1 from canvas_private.demo_uploads where project_id=p.id and state='deploying' and upload_until>now()) then
   raise exception 'The previous demo is still being prepared. Check its progress before creating another.';
  end if;
  if (select count(*) from canvas_private.demo_uploads where created_at>now()-interval '1 day')>=10 then
   raise exception 'The free pilot allows 10 folder demos across the studio per day. Please try again tomorrow.';
  end if;
  if jsonb_typeof(p_data->'files')<>'object' or not(p_data->'files' ? 'index.html') then raise exception 'Select a built website folder containing index.html';end if;
  select count(*),coalesce(sum((value->>'size')::bigint),0) into count_files,total_bytes from jsonb_each(p_data->'files');
  if count_files<1 or count_files>5000 or total_bytes>104857600 then raise exception 'Keep the demo within 5,000 files and 100 MB';end if;
  if exists(select 1 from jsonb_each(p_data->'files') where (value->>'size')::bigint<0 or (value->>'size')::bigint>10485760) then
   raise exception 'Each demo file must be 10 MB or smaller';end if;
  select * into r from canvas_private.demo_routes where project_id=p.id;
  if not found then
   path_value:=p_data->>'path';
   if path_value!~'^/demo/[a-z0-9][a-z0-9-]{0,79}/[a-z0-9][a-z0-9-]{0,79}$' then raise exception 'Invalid demo address';end if;
   if exists(select 1 from canvas_private.demo_routes where path=path_value) then path_value:=path_value||'-'||left(replace(p.id::text,'-',''),12);end if;
   insert into canvas_private.demo_routes(project_id,path) values(p.id,path_value) returning * into r;
  end if;
  update canvas_private.demo_uploads set state='cancelled',upload_token=null,expected_files='{}',uploaded_files='{}'
   where project_id=p.id and state='uploading';
  insert into canvas_private.demo_uploads(request_id,project_id,user_id,created_by,expected_files)
   values((p_data->>'request_id')::uuid,p.id,p.user_id,p_actor,p_data->'files') returning * into d;
  return to_jsonb(d)||jsonb_build_object('path',r.path);
 end if;
 if p_action='metadata' then
  return coalesce((select jsonb_agg(jsonb_build_object('id',id,'expires_at',expires_at,'state',state))
    from canvas_private.demo_uploads where id in (select value::uuid from jsonb_array_elements_text(p_data->'ids'))),'[]'::jsonb);
 end if;
 if p_action='lookup' then
  select * into r from canvas_private.demo_routes where path=p_data->>'path';
  if not found or r.upload_id is null then return jsonb_build_object('status','missing');end if;
  select * into d from canvas_private.demo_uploads where id=r.upload_id;
  select * into p from public.canvas_projects where id=r.project_id;
  if d.state<>'ready' or d.expires_at<=now() then return jsonb_build_object('status','expired','title',p.title);end if;
  return jsonb_build_object('status','ready','title',p.title,'url',d.preview_url,'expires_at',d.expires_at);
 end if;
 if p_action='cleanup_consume' then
  delete from canvas_private.demo_cleanup_requests where id=(p_data->>'id')::uuid and expires_at>now();
  if not found then raise exception 'Cleanup permission expired';end if;return '{}';
 end if;
 if p_action='cleanup_list' then
  update canvas_private.demo_uploads set state='expired',upload_token=null,expected_files='{}',uploaded_files='{}'
    where state='uploading' and upload_until<=now();
  return coalesce((select jsonb_agg(to_jsonb(x)) from (
    select id,deployment_id,state from canvas_private.demo_uploads
     where (state in ('ready','deploying') and expires_at<=now()) or (state='failed' and (deployment_id is not null or expires_at<=now()))
     order by expires_at nulls first limit 8) x),'[]'::jsonb);
 end if;
 if p_action='cleaned' then
  update canvas_private.demo_uploads set state='expired',deployment_id=null,upload_token=null,expected_files='{}',uploaded_files='{}'
   where id=(p_data->>'id')::uuid and (expires_at<=now() or state='failed');return '{}';
 end if;
 if p_action='restore' then
  select * into d from canvas_private.demo_uploads where id=(p_data->>'id')::uuid;
  if not found or d.state<>'ready' or d.expires_at<=now() then raise exception 'This 24-hour demo has expired. Create a fresh demo from the website folder.';end if;
  if d.user_id<>p_actor and not exists(select 1 from canvas_private.admins where user_id=p_actor) then raise exception 'This project is private';end if;
  perform 1 from public.canvas_projects where id=d.project_id for update;
  update canvas_private.demo_routes set upload_id=d.id where project_id=d.project_id;
  update public.canvas_projects set latest_version_id=d.version_id,approved_version_id=null,status='demo_shared',demo_url='https://canvas.tervixa.in'||(select path from canvas_private.demo_routes where project_id=d.project_id) where id=d.project_id;
  return '{}';
 end if;
 select * into d from canvas_private.demo_uploads where id=(p_data->>'id')::uuid for update;
 if not found then raise exception 'Demo upload not found';end if;
 if d.created_by<>p_actor then raise exception 'This upload belongs to another administrator';end if;
 if p_action='get' then return to_jsonb(d)||(select jsonb_build_object('path',path) from canvas_private.demo_routes where project_id=d.project_id);end if;
 if p_action in ('file','token') then
  if d.state<>'uploading' or d.upload_until<=now() then raise exception 'The folder upload has expired. Select the folder again.';end if;
  if p_action='token' then update canvas_private.demo_uploads set upload_token=p_data->'token' where id=d.id;return '{}';end if;
  path_value:=p_data->>'path';file_entry:=d.expected_files->path_value;
  if file_entry is null or (file_entry->>'size')::bigint<>(p_data->>'size')::bigint or (p_data->>'hash')!~'^[a-f0-9]{32}$' then raise exception 'File does not match the selected folder';end if;
  update canvas_private.demo_uploads set uploaded_files=jsonb_set(uploaded_files,array[path_value],to_jsonb(p_data->>'hash')) where id=d.id;
  return '{}';
 end if;
 if p_action='claim' then
  if d.state in ('deploying','ready') then return to_jsonb(d);end if;
  if d.state<>'uploading' or d.upload_until<=now() then raise exception 'Select the folder again to create a fresh demo';end if;
  if exists(select 1 from jsonb_object_keys(d.expected_files) as keys(path) where not(d.uploaded_files ? keys.path)) then raise exception 'Some website files have not uploaded yet';end if;
  update canvas_private.demo_uploads set state='deploying',expires_at=now()+interval '24 hours' where id=d.id returning * into d;
  return to_jsonb(d)||jsonb_build_object('claimed',true);
 end if;
 if p_action='deployed' then
  if d.state<>'deploying' then return '{}';end if;
  update canvas_private.demo_uploads set deployment_id=p_data->>'deployment_id',preview_url=p_data->>'url',upload_token=null where id=d.id;return '{}';
 end if;
 if p_action='ready' then
  if d.state='ready' then return jsonb_build_object('shared',true,'expires_at',d.expires_at,'version_id',d.version_id,'url','https://canvas.tervixa.in'||(select path from canvas_private.demo_routes where project_id=d.project_id));end if;
  if d.state<>'deploying' or d.deployment_id is null or d.expires_at<=now() then raise exception 'The demo could not finish before it expired';end if;
  select * into p from public.canvas_projects where id=d.project_id for update;
  select * into r from canvas_private.demo_routes where project_id=d.project_id;
  insert into public.canvas_versions(project_id,user_id,url,label,demo_upload_id)
   values(p.id,p.user_id,'https://canvas.tervixa.in'||r.path,'Folder demo · '||to_char(now() at time zone 'Asia/Kolkata','DD Mon HH24:MI'),d.id) returning * into v;
  update public.canvas_projects set latest_version_id=v.id,approved_version_id=null,demo_url=v.url,status='demo_shared' where id=p.id;
  update canvas_private.demo_routes set upload_id=d.id where project_id=p.id;
  update canvas_private.demo_uploads set state='ready',version_id=v.id,expected_files='{}',uploaded_files='{}' where id=d.id;
  insert into public.canvas_messages(project_id,user_id,sender_id,body)
   values(p.id,p.user_id,p_actor,'Your website demo is ready: '||v.url||E'\nOpen your project to review it. This link expires on '||to_char(d.expires_at at time zone 'Asia/Kolkata','DD Mon YYYY, HH24:MI')||' IST. Send your feedback in this project conversation.');
  return jsonb_build_object('shared',true,'version_id',v.id,'url',v.url,'expires_at',d.expires_at);
 end if;
 if p_action='fail' then
  update canvas_private.demo_uploads set state='failed',upload_token=null,error=left(p_data->>'error',500) where id=d.id and state<>'ready';return '{}';
 end if;
 if p_action='cancel' then
  update canvas_private.demo_uploads set state='cancelled',upload_token=null,expected_files='{}',uploaded_files='{}' where id=d.id and state='uploading';return '{}';
 end if;
 raise exception 'Unknown demo operation';
end $$;
revoke all on function public.canvas_demo_data(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.canvas_demo_data(uuid,text,jsonb) to service_role;

create function canvas_private.schedule_demo_cleanup() returns bigint language plpgsql security definer set search_path='' as $$
declare secret_value text;request_id bigint;cleanup_id uuid;expires_ms bigint;signature text;
begin
 select value->>'secret' into secret_value from canvas_private.settings where key='worker_secret';
 if secret_value is null or not exists(select 1 from canvas_private.settings where key='cloudflare_token') then return null;end if;
 delete from canvas_private.demo_cleanup_requests where expires_at<now();
 cleanup_id:=gen_random_uuid();expires_ms:=floor(extract(epoch from now())*1000)::bigint+120000;
 insert into canvas_private.demo_cleanup_requests(id,expires_at) values(cleanup_id,now()+interval '2 minutes');
 signature:=encode(extensions.hmac('demo_cleanup|'||cleanup_id::text||'|'||expires_ms::text,secret_value,'sha256'),'hex');
 select net.http_post(url:='https://sulaibnjkdipikqvgixe.supabase.co/functions/v1/canvas-api',
  headers:=jsonb_build_object('Content-Type','application/json','apikey','sb_publishable_8_oYJRVQLXhV1eUm6zl83A_F7K9nDkR','x-canvas-cleanup',signature),
  body:=jsonb_build_object('action','demo_cleanup','cleanup_id',cleanup_id,'cleanup_expires_ms',expires_ms),timeout_milliseconds:=60000) into request_id;
 return request_id;
end $$;
revoke all on function canvas_private.schedule_demo_cleanup() from public,anon,authenticated;
select cron.schedule('canvas-temporary-demo-cleanup','*/30 * * * *','select canvas_private.schedule_demo_cleanup();');
