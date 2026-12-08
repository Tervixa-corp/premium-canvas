-- File contents are received by the owner's laptop. The database keeps metadata only.
create table if not exists public.canvas_transfers (
 id uuid primary key default gen_random_uuid(),
 project_id uuid not null references public.canvas_projects(id) on delete cascade,
 user_id uuid not null references public.canvas_profiles(id) on delete cascade,
 uploader_id uuid not null references public.canvas_profiles(id),
 name text not null check(length(name) between 1 and 240),
 size_bytes bigint not null check(size_bytes>=0 and size_bytes<=9007199254740991),
 mime_type text not null default 'application/octet-stream',
 direction text not null check(direction in ('to_studio','to_customer')),
 state text not null default 'pending' check(state in ('pending','ready','delete_requested','removed','failed')),
 sha256 text check(sha256 is null or sha256 ~ '^[a-f0-9]{64}$'),
 created_at timestamptz not null default now(),
 received_at timestamptz,
 source_asset_id uuid unique,
 backup_state text not null default 'pending' check(backup_state in ('pending','github','local_only','removed'))
);
create index if not exists canvas_transfers_project_created on public.canvas_transfers(project_id,created_at desc,id);
alter table public.canvas_transfers enable row level security;
revoke all on public.canvas_transfers from anon,authenticated;
grant select on public.canvas_transfers to authenticated;
grant all on public.canvas_transfers to service_role;
create policy transfers_read on public.canvas_transfers for select to authenticated
 using((user_id=auth.uid() or canvas_private.is_admin()) and canvas_private.session_mfa_ok());

create table if not exists canvas_private.transfer_tickets (
 id uuid primary key default gen_random_uuid(),
 transfer_id uuid not null references public.canvas_transfers(id) on delete cascade,
 token_hash text not null unique,
 purpose text not null check(purpose in ('upload','download')),
 actor uuid not null references public.canvas_profiles(id) on delete cascade,
 expires_at timestamptz not null
);
alter table canvas_private.transfer_tickets enable row level security;
revoke all on canvas_private.transfer_tickets from public,anon,authenticated;

create or replace function public.canvas_transfer_ticket(p_action text,p_data jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare f public.canvas_transfers; ticket canvas_private.transfer_tickets;
begin
 delete from canvas_private.transfer_tickets where expires_at<now();
 if p_action='issue' then
  select * into f from public.canvas_transfers where id=(p_data->>'id')::uuid;
  if not found then raise exception 'File not found';end if;
  if not exists(select 1 from public.canvas_profiles where id=(p_data->>'actor')::uuid and (id=f.user_id or role='admin')) then raise exception 'File is private';end if;
  if p_data->>'purpose'='upload' and (f.uploader_id<>(p_data->>'actor')::uuid or f.state<>'pending') then raise exception 'Upload is not available';end if;
  if p_data->>'purpose'='download' and f.state<>'ready' then raise exception 'File is not received yet';end if;
  insert into canvas_private.transfer_tickets(transfer_id,token_hash,purpose,actor,expires_at)
   values(f.id,p_data->>'token_hash',p_data->>'purpose',(p_data->>'actor')::uuid,
    now()+case when p_data->>'purpose'='download' then interval '10 minutes' else interval '1 hour' end);
  return to_jsonb(f);
 elsif p_action='check' then
  select * into ticket from canvas_private.transfer_tickets where token_hash=p_data->>'token_hash' and expires_at>now() and purpose=p_data->>'purpose';
  if not found then raise exception 'Transfer permission expired. Sign in and retry';end if;
  select * into f from public.canvas_transfers where id=ticket.transfer_id;
  if not found or f.id::text<>p_data->>'id' or (ticket.purpose='upload' and f.state not in ('pending','ready')) or (ticket.purpose='download' and f.state<>'ready') then raise exception 'Transfer unavailable';end if;
  return to_jsonb(f);
 end if;
 raise exception 'Unknown transfer action';
end $$;
revoke all on function public.canvas_transfer_ticket(text,jsonb) from public,anon,authenticated;
grant execute on function public.canvas_transfer_ticket(text,jsonb) to service_role;

-- Disallow future permanent file uploads, including old clients using signed-in Storage APIs.
update storage.buckets set allowed_mime_types=array['application/x-canvas-uploads-disabled'],file_size_limit=1
 where id='canvas-files';
insert into canvas_private.settings(key,value) values('file_storage_mode','"laptop"')
 on conflict(key) do update set value=excluded.value;
