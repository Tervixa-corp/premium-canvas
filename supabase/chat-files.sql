-- Chat stores attachment references only. File contents remain on the studio laptop.
alter table public.canvas_messages add column if not exists attachment_count integer not null default 0 check(attachment_count>=0);
create table if not exists public.canvas_message_files (
 id uuid primary key default gen_random_uuid(),
 message_id uuid not null references public.canvas_messages(id) on delete cascade,
 transfer_id uuid not null references public.canvas_transfers(id) on delete cascade,
 user_id uuid not null references public.canvas_profiles(id) on delete cascade,
 project_id uuid not null references public.canvas_projects(id) on delete cascade,
 position integer not null check(position>=0),
 unique(message_id,transfer_id), unique(message_id,position)
);
create index if not exists canvas_message_files_message on public.canvas_message_files(message_id,position);
alter table public.canvas_message_files enable row level security;
revoke all on public.canvas_message_files from anon,authenticated;
grant select on public.canvas_message_files to authenticated;
grant all on public.canvas_message_files to service_role;
create policy message_files_read on public.canvas_message_files for select to authenticated
 using((user_id=auth.uid() or canvas_private.is_admin()) and canvas_private.session_mfa_ok());

create or replace function public.canvas_chat_files(p_actor uuid,p_data jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare owner uuid; pid uuid; mpid uuid; mid uuid; ids uuid[]; existing public.canvas_messages; m public.canvas_messages;
begin
 select array_agg(value::uuid order by ordinal) into ids from jsonb_array_elements_text(p_data->'files') with ordinality as x(value,ordinal);
 if coalesce(cardinality(ids),0) not between 1 and 100 then raise exception 'Send received files in groups of up to 100';end if;
 if cardinality(ids)<>(select count(distinct x) from unnest(ids) x) then raise exception 'A file is repeated';end if;
 pid:=(p_data->>'file_project_id')::uuid; mpid:=nullif(p_data->>'project_id','')::uuid;
 select user_id into owner from public.canvas_projects where id=pid;
 if owner is null or not exists(select 1 from public.canvas_profiles where id=p_actor and (id=owner or role='admin')) then raise exception 'Project is private';end if;
 if mpid is not null and mpid<>pid then raise exception 'Choose the current project for attachments';end if;
 if (p_data->>'user_id')::uuid<>owner then raise exception 'Select this project customer';end if;
 mid:=(p_data->>'id')::uuid;
 -- A repeated request after a lost connection returns the same confirmed message.
 perform pg_advisory_xact_lock(hashtextextended(mid::text,0));
 select * into existing from public.canvas_messages where id=mid;
 if found then
  if existing.sender_id<>p_actor or existing.user_id<>owner or existing.project_id is distinct from mpid or existing.attachment_count<>cardinality(ids)
    or ids is distinct from (select array_agg(transfer_id order by position) from public.canvas_message_files where message_id=mid)
    then raise exception 'Message reference is already in use';end if;
  m:=existing;
 else
  -- Lock references so removal and receipt cannot race an attachment message.
  perform 1 from public.canvas_transfers where id=any(ids) for share;
  if (select count(*) from public.canvas_transfers where id=any(ids) and state='ready' and user_id=owner and project_id=pid and uploader_id=p_actor)<>cardinality(ids)
    then raise exception 'Finish receiving every attachment before sending it';end if;
  if (select count(*) from public.canvas_messages where sender_id=p_actor and created_at>now()-interval '1 minute' and attachment_count=0)>=12
    then raise exception 'Please give the conversation a moment';end if;
  insert into public.canvas_messages(id,user_id,project_id,sender_id,body,kind,attachment_count)
   values(mid,owner,mpid,p_actor,left(coalesce(nullif(trim(p_data->>'body'),''),cardinality(ids)::text||case when cardinality(ids)=1 then ' file' else ' files' end),4000),'message',cardinality(ids)) returning * into m;
  insert into public.canvas_message_files(message_id,transfer_id,user_id,project_id,position)
   select mid,x,owner,pid,n-1 from unnest(ids) with ordinality as a(x,n);
 end if;
 return to_jsonb(m)||jsonb_build_object('attachments',(select coalesce(jsonb_agg(to_jsonb(f) order by a.position),'[]') from public.canvas_message_files a join public.canvas_transfers f on f.id=a.transfer_id where a.message_id=mid),'attachment_project_title',(select title from public.canvas_projects where id=pid));
end $$;
revoke all on function public.canvas_chat_files(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.canvas_chat_files(uuid,jsonb) to service_role;

alter table canvas_private.transfer_tickets drop constraint transfer_tickets_purpose_check;
alter table canvas_private.transfer_tickets add constraint transfer_tickets_purpose_check check(purpose in ('upload','download','preview','admin_save'));
create or replace function public.canvas_transfer_ticket(p_action text,p_data jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare f public.canvas_transfers; ticket canvas_private.transfer_tickets; purpose text:=p_data->>'purpose';
begin
 delete from canvas_private.transfer_tickets where expires_at<now();
 if purpose not in ('upload','download','preview','admin_save') then raise exception 'Invalid file action';end if;
 if p_action='issue' then
  select * into f from public.canvas_transfers where id=(p_data->>'id')::uuid;
  if not found then raise exception 'File not found';end if;
  if not exists(select 1 from public.canvas_profiles where id=(p_data->>'actor')::uuid and (id=f.user_id or role='admin')) then raise exception 'File is private';end if;
  if purpose='admin_save' and not exists(select 1 from public.canvas_profiles where id=(p_data->>'actor')::uuid and role='admin') then raise exception 'Owner access required';end if;
  if purpose='upload' and (f.uploader_id<>(p_data->>'actor')::uuid or f.state<>'pending') then raise exception 'Upload is unavailable';end if;
  if purpose<>'upload' and f.state<>'ready' then raise exception 'File is not received yet';end if;
  insert into canvas_private.transfer_tickets(transfer_id,token_hash,purpose,actor,expires_at)
   values(f.id,p_data->>'token_hash',purpose,(p_data->>'actor')::uuid,now()+case when purpose='upload' then interval '1 hour' else interval '10 minutes' end);
  return to_jsonb(f);
 elsif p_action='check' then
  select * into ticket from canvas_private.transfer_tickets where token_hash=p_data->>'token_hash' and expires_at>now() and transfer_tickets.purpose=p_data->>'purpose';
  if not found then raise exception 'File permission expired. Sign in and retry';end if;
  select * into f from public.canvas_transfers where id=ticket.transfer_id;
  if not found or f.id::text<>p_data->>'id' or (ticket.purpose='upload' and f.state not in ('pending','ready')) or (ticket.purpose<>'upload' and f.state<>'ready') then raise exception 'File is unavailable';end if;
  if ticket.purpose='admin_save' and not exists(select 1 from public.canvas_profiles where id=ticket.actor and role='admin') then raise exception 'Owner access required';end if;
  return to_jsonb(f);
 end if;
 raise exception 'Unknown file action';
end $$;
revoke all on function public.canvas_transfer_ticket(text,jsonb) from public,anon,authenticated;
grant execute on function public.canvas_transfer_ticket(text,jsonb) to service_role;

create table public.canvas_project_workspaces (
 id uuid primary key default gen_random_uuid(),
 project_id uuid not null unique references public.canvas_projects(id) on delete cascade,
 user_id uuid not null references public.canvas_profiles(id) on delete cascade,
 project_folder text not null,
 source_folder text not null,
 assets_folder text not null,
 repo_url text,
 state text not null check(state in ('folder_ready','private_repo_ready','repo_failed')),
 source_commit text,
 updated_at timestamptz not null default now()
);
alter table public.canvas_project_workspaces enable row level security;
revoke all on public.canvas_project_workspaces from anon,authenticated;
grant select on public.canvas_project_workspaces to authenticated;
grant all on public.canvas_project_workspaces to service_role;
create policy project_workspaces_owner on public.canvas_project_workspaces for select to authenticated
 using(canvas_private.is_admin() and canvas_private.session_mfa_ok());
create table canvas_private.workspace_tickets (
 token_hash text primary key,
 project_id uuid not null references public.canvas_projects(id) on delete cascade,
 actor uuid not null references public.canvas_profiles(id) on delete cascade,
 expires_at timestamptz not null
);
alter table canvas_private.workspace_tickets enable row level security;
revoke all on canvas_private.workspace_tickets from public,anon,authenticated;
create or replace function public.canvas_workspace_ticket(p_action text,p_data jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare p public.canvas_projects; t canvas_private.workspace_tickets;
begin
 delete from canvas_private.workspace_tickets where expires_at<now();
 if p_action='issue' then
  if not exists(select 1 from public.canvas_profiles where id=(p_data->>'actor')::uuid and role='admin') then raise exception 'Owner access required';end if;
  insert into canvas_private.workspace_tickets(token_hash,project_id,actor,expires_at) values(p_data->>'token_hash',(p_data->>'project_id')::uuid,(p_data->>'actor')::uuid,now()+interval '10 minutes');
 elsif p_action='check' then
  select * into t from canvas_private.workspace_tickets where token_hash=p_data->>'token_hash' and project_id=(p_data->>'project_id')::uuid and expires_at>now();
  if not found or not exists(select 1 from public.canvas_profiles where id=t.actor and role='admin') then raise exception 'Workspace permission expired';end if;
 else raise exception 'Unknown workspace action';end if;
 select * into p from public.canvas_projects where id=(p_data->>'project_id')::uuid;
 if not found or not exists(select 1 from public.canvas_profiles where id=p.user_id and role='client') then raise exception 'Choose a customer project';end if;
 return to_jsonb(p)||jsonb_build_object('client_name',(select coalesce(nullif(full_name,''),email) from public.canvas_profiles where id=p.user_id));
end $$;
revoke all on function public.canvas_workspace_ticket(text,jsonb) from public,anon,authenticated;
grant execute on function public.canvas_workspace_ticket(text,jsonb) to service_role;
