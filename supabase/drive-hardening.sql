-- Put the extension metadata outside public. This new installation has no request data.
-- Stop instead of removing anything if that condition has changed.
do $$
begin
 if exists(select 1 from pg_extension e join pg_namespace n on n.oid=e.extnamespace where e.extname='pg_net' and n.nspname='public') then
  if exists(select 1 from net.http_request_queue) or exists(select 1 from net._http_response) then
   raise exception 'Preserve existing network request records before changing the extension installation';
  end if;
  drop extension pg_net;
  create extension pg_net with schema extensions;
 end if;
end $$;
revoke all on schema net from public,anon,authenticated;
revoke all on all tables in schema net from public,anon,authenticated;
revoke all on all sequences in schema net from public,anon,authenticated;
revoke all on all functions in schema net from public,anon,authenticated;
-- Supabase owns the transport tables and may retain provider grants. The scheduled
-- request therefore uses a two-minute, single-use cleanup-only signature. General
-- Worker keys and Google tokens are never placed in transport headers or results.
