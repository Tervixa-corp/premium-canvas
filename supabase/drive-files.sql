-- Google Drive holds temporary bytes; Supabase keeps private project metadata.
alter table public.canvas_transfers add column if not exists file_store text not null default 'laptop' check(file_store in ('laptop','drive'));
alter table public.canvas_transfers add column if not exists drive_file_id text;
alter table public.canvas_transfers add column if not exists expires_at timestamptz;
alter table public.canvas_transfers drop constraint canvas_transfers_state_check;
alter table public.canvas_transfers add constraint canvas_transfers_state_check check(state in ('pending','ready','delete_requested','removed','failed','expired'));
alter table public.canvas_transfers drop constraint canvas_transfers_backup_state_check;
alter table public.canvas_transfers add constraint canvas_transfers_backup_state_check check(backup_state in ('pending','github','local_only','removed','cloud_temporary'));
create index if not exists canvas_transfers_drive_expiry on public.canvas_transfers(expires_at) where file_store='drive';
create table if not exists canvas_private.drive_oauth_states (
 state_hash text primary key, actor uuid not null references public.canvas_profiles(id) on delete cascade,
 payload jsonb not null, expires_at timestamptz not null default now()+interval '10 minutes'
);
create table if not exists canvas_private.drive_upload_sessions (
 transfer_id uuid primary key references public.canvas_transfers(id) on delete cascade,
 payload jsonb not null, created_at timestamptz not null default now()
);
create table if not exists canvas_private.drive_cleanup_requests(id uuid primary key,expires_at timestamptz not null);
alter table canvas_private.drive_oauth_states enable row level security;
alter table canvas_private.drive_upload_sessions enable row level security;
alter table canvas_private.drive_cleanup_requests enable row level security;
revoke all on canvas_private.drive_oauth_states,canvas_private.drive_upload_sessions from public,anon,authenticated;
revoke all on canvas_private.drive_cleanup_requests from public,anon,authenticated;

create or replace function public.canvas_drive_data(p_action text,p_data jsonb default '{}'::jsonb,p_actor uuid default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare f public.canvas_transfers; p public.canvas_projects; w public.canvas_project_workspaces; state_row canvas_private.drive_oauth_states;
 owner_admin boolean; total bigint; v_client_folder text; v_project_folder text; v_payload jsonb;
begin
 owner_admin:=exists(select 1 from public.canvas_profiles where id=p_actor and role='admin');
 if p_action='oauth_begin' then
  if not owner_admin then raise exception 'Owner authorization required';end if;
  delete from canvas_private.drive_oauth_states where expires_at<now();
  insert into canvas_private.drive_oauth_states(state_hash,actor,payload) values(p_data->>'state_hash',p_actor,p_data->'payload');return '{}'::jsonb;
 elsif p_action='oauth_consume' then
  delete from canvas_private.drive_oauth_states where state_hash=p_data->>'state_hash' and expires_at>now() returning * into state_row;
  if not found or not exists(select 1 from public.canvas_profiles where id=state_row.actor and role='admin') then raise exception 'The connection request expired. Start again from Studio settings';end if;
  return jsonb_build_object('actor',state_row.actor,'payload',state_row.payload);
  elsif p_action='cleanup_consume' then
   delete from canvas_private.drive_cleanup_requests where id=(p_data->>'id')::uuid and expires_at>now() returning jsonb_build_object('consumed',true) into v_payload;
   if not found then raise exception 'Cleanup permission expired';end if;
   return v_payload;
  elsif p_action='workspace' then
  if not owner_admin then raise exception 'Owner access required';end if;
  select * into p from public.canvas_projects where id=(p_data->>'project_id')::uuid;
  if not found or not exists(select 1 from public.canvas_profiles where id=p.user_id and role='client') then raise exception 'Choose a customer project';end if;
  perform pg_advisory_xact_lock(hashtextextended('canvas_workspace_names',0));
  select * into w from public.canvas_project_workspaces where project_id=p.id;
  if found then return to_jsonb(w);end if;
  select split_part(project_folder,'/',2) into v_client_folder from public.canvas_project_workspaces where user_id=p.user_id order by updated_at limit 1;
  if v_client_folder is null then
   v_client_folder:=p_data->>'client_folder';
    if exists(select 1 from public.canvas_project_workspaces where lower(split_part(project_folder,'/',2))=lower(v_client_folder) and user_id<>p.user_id) then v_client_folder:=v_client_folder||'-'||left(p.user_id::text,8);end if;
  end if;
  v_project_folder:='clients/'||v_client_folder||'/'||(p_data->>'project_folder');
   if exists(select 1 from public.canvas_project_workspaces where lower(project_folder)=lower(v_project_folder)) then v_project_folder:=v_project_folder||'-'||left(p.id::text,8);end if;
  insert into public.canvas_project_workspaces(project_id,user_id,project_folder,source_folder,assets_folder,state)
   values(p.id,p.user_id,v_project_folder,v_project_folder||'/website',v_project_folder||'/assets','folder_ready') returning * into w;
  return to_jsonb(w);
  elsif p_action='usage' then
   if not owner_admin then raise exception 'Owner access required';end if;
   return (select jsonb_build_object('temporary_bytes',coalesce(sum(size_bytes),0),'temporary_files',count(*)) from public.canvas_transfers where file_store='drive' and state not in ('removed','expired'));
  elsif p_action='reserve' then
  select * into p from public.canvas_projects where id=(p_data->>'project_id')::uuid;
  if not found or (p.user_id<>p_actor and not owner_admin) then raise exception 'Project is private';end if;
  if (p_data->>'size_bytes')::bigint not between 1 and 1073741824 then raise exception 'Use a non-empty file up to 1 GB';end if;
  perform pg_advisory_xact_lock(hashtextextended('canvas_drive_capacity',0));
  select * into f from public.canvas_transfers where id=(p_data->>'id')::uuid;
  if found then
   if f.uploader_id<>p_actor or f.project_id<>p.id or f.name<>p_data->>'name' or f.size_bytes<>(p_data->>'size_bytes')::bigint or f.file_store<>'drive' then raise exception 'The upload reference belongs to another file';end if;
   if f.state not in ('pending','ready') or f.expires_at<=now() then raise exception 'Choose this file again to start a fresh upload';end if;
   return to_jsonb(f);
  end if;
  select coalesce(sum(size_bytes),0) into total from public.canvas_transfers where file_store='drive' and state not in ('removed','expired');
  if total+(p_data->>'size_bytes')::bigint>107374182400 then raise exception 'Temporary shared storage is full. Ask Hritvik to review expired files';end if;
  if (select count(*) from public.canvas_transfers where uploader_id=p_actor and state='pending' and file_store='drive')>=64 then raise exception 'Finish or remove earlier incomplete uploads first';end if;
  if (select coalesce(sum(size_bytes),0) from public.canvas_transfers where file_store='drive' and created_at>now()-interval '1 day')+(p_data->>'size_bytes')::bigint>128849018880 then raise exception 'The studio daily upload allowance has been reached. Try again tomorrow';end if;
  insert into public.canvas_transfers(id,project_id,user_id,uploader_id,name,size_bytes,mime_type,direction,file_store,expires_at,backup_state)
   values((p_data->>'id')::uuid,p.id,p.user_id,p_actor,left(p_data->>'name',240),(p_data->>'size_bytes')::bigint,left(p_data->>'mime_type',150),case when owner_admin then 'to_customer' else 'to_studio' end,'drive',now()+interval '7 days','cloud_temporary') returning * into f;
  return to_jsonb(f);
 elsif p_action='session_get' then
  select payload into v_payload from canvas_private.drive_upload_sessions where transfer_id=(p_data->>'id')::uuid;return coalesce(v_payload,'{}'::jsonb);
 elsif p_action='session_set' then
  -- Only the internal service can write a sealed resumable URL.
  update public.canvas_transfers set drive_file_id=p_data->>'drive_file_id' where id=(p_data->>'id')::uuid and state='pending' and file_store='drive';
  if not found then raise exception 'Upload is no longer pending';end if;
  insert into canvas_private.drive_upload_sessions(transfer_id,payload) values((p_data->>'id')::uuid,p_data->'payload') on conflict(transfer_id) do update set payload=excluded.payload;return '{}'::jsonb;
 elsif p_action='session_remove' then
  delete from canvas_private.drive_upload_sessions where transfer_id=(p_data->>'id')::uuid;return '{}'::jsonb;
 end if;
 raise exception 'Unknown Drive metadata action';
end $$;
revoke all on function public.canvas_drive_data(text,jsonb,uuid) from public,anon,authenticated;
grant execute on function public.canvas_drive_data(text,jsonb,uuid) to service_role;

-- Stop the old automatic receiving path without deleting previously saved files.
insert into canvas_private.settings(key,value) values('file_storage_mode','"drive"'::jsonb) on conflict(key) do update set value=excluded.value;
update canvas_private.settings set value=jsonb_set(value,'{accepting}','false'::jsonb) where key='laptop_status';

-- Cleanup invokes only the authenticated internal function; it never downloads files.
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;
create or replace function canvas_private.schedule_drive_cleanup() returns bigint language plpgsql security definer set search_path='' as $$
declare secret_value text;request_id bigint;cleanup_id uuid;expires_ms bigint;signature text;
begin
 select value->>'secret' into secret_value from canvas_private.settings where key='worker_secret';
 if secret_value is null or not exists(select 1 from canvas_private.settings where key='drive_refresh_token') then return null;end if;
 delete from canvas_private.drive_cleanup_requests where expires_at<now();
 cleanup_id:=gen_random_uuid();expires_ms:=floor(extract(epoch from now())*1000)::bigint+120000;
 insert into canvas_private.drive_cleanup_requests(id,expires_at) values(cleanup_id,now()+interval '2 minutes');
 signature:=encode(extensions.hmac('drive_cleanup|'||cleanup_id::text||'|'||expires_ms::text,secret_value,'sha256'),'hex');
 select net.http_post(url:='https://sulaibnjkdipikqvgixe.supabase.co/functions/v1/canvas-api',
  headers:=jsonb_build_object('Content-Type','application/json','apikey','sb_publishable_8_oYJRVQLXhV1eUm6zl83A_F7K9nDkR','x-canvas-cleanup',signature),
  body:=jsonb_build_object('action','drive_cleanup','cleanup_id',cleanup_id,'cleanup_expires_ms',expires_ms),timeout_milliseconds:=60000) into request_id;return request_id;
end $$;
revoke all on function canvas_private.schedule_drive_cleanup() from public,anon,authenticated;
select cron.schedule('canvas-temporary-drive-cleanup','*/30 * * * *','select canvas_private.schedule_drive_cleanup();');
