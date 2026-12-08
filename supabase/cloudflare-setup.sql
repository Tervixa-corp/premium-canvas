-- Domain purchases require a fresh owner review and a verified customer payment.
-- No job, trigger or webhook calls the billable Registrar registration endpoint.
create table if not exists canvas_private.domain_registration_attempts (
 request_id uuid primary key references public.canvas_domain_requests(id),
 domain_name text not null unique,
 approved_by uuid not null references public.canvas_profiles(id),
 approval_id uuid not null default gen_random_uuid(),
 approval_expires_at timestamptz not null,
 snapshot jsonb not null,
 state text not null default 'review' check(state in ('review','submitting','pending','action_required','blocked','failed','unknown','active')),
 message text not null default '',
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
alter table canvas_private.domain_registration_attempts enable row level security;
revoke all on canvas_private.domain_registration_attempts from public, anon, authenticated;

create or replace function public.canvas_domain_purchase(p_actor uuid,p_action text,p_data jsonb default '{}')
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 r public.canvas_domain_requests;
 a canvas_private.domain_registration_attempts;
 next_state text;
begin
 if not exists(select 1 from canvas_private.admins where user_id=p_actor) then
  raise exception 'Owner access required';
 end if;
 select * into r from public.canvas_domain_requests where id=(p_data->>'request_id')::uuid for update;
 if r.id is null then raise exception 'Domain request not found';end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('canvas-domain:'||r.domain,0));
 if p_action='status' then
  select * into a from canvas_private.domain_registration_attempts where request_id=r.id;
  return case when a.request_id is null then null else to_jsonb(a) end;
 end if;
 if p_action in ('review','claim') then
  if r.status<>'paid' or r.invoice_id is null or not exists(
   select 1 from public.canvas_orders o
   join public.canvas_receipts receipt on receipt.order_id=o.id and receipt.payment_id=o.payment_id
   join public.canvas_invoices invoice on invoice.id=o.invoice_id
   join public.canvas_profiles customer on customer.id=r.user_id
   where o.invoice_id=r.invoice_id and o.user_id=r.user_id and receipt.user_id=r.user_id
   and o.status='paid' and o.payment_id is not null and invoice.status='paid'
   and invoice.user_id=r.user_id and customer.role<>'admin'
   and o.amount=invoice.amount*100 and receipt.amount=o.amount and receipt.currency='INR'
   and receipt.scope->>'domain_request_id'=r.id::text
  ) then raise exception 'A verified customer domain payment and invoice are required';end if;
 end if;
 if p_action='review' then
  if jsonb_typeof(p_data->'snapshot') is distinct from 'object' then raise exception 'A purchase review is required';end if;
  insert into canvas_private.domain_registration_attempts(request_id,domain_name,approved_by,approval_expires_at,snapshot)
   values(r.id,r.domain,p_actor,now()+interval '10 minutes',p_data->'snapshot')
  on conflict(request_id) do update set approval_id=gen_random_uuid(),approved_by=p_actor,
   approval_expires_at=now()+interval '10 minutes',snapshot=excluded.snapshot,updated_at=now(),message=''
   where canvas_private.domain_registration_attempts.state='review'
  returning * into a;
  if a.request_id is null then raise exception 'A registration was already submitted. Check its status; do not buy again';end if;
  return to_jsonb(a);
 end if;
 if p_action='claim' then
  update canvas_private.domain_registration_attempts set state='submitting',updated_at=now(),message='Owner approved this purchase.'
   where request_id=r.id and state='review' and approved_by=p_actor
   and approval_id=(p_data->>'approval_id')::uuid and approval_expires_at>now()
   and snapshot=p_data->'snapshot'
  returning * into a;
  if a.request_id is null then raise exception 'This review expired, changed or was already submitted. Refresh the purchase review';end if;
  return to_jsonb(a);
 end if;
 if p_action='result' then
  next_state=p_data->>'state';
  if next_state is null or next_state not in ('pending','action_required','blocked','failed','unknown','active') then raise exception 'Invalid registration state';end if;
  update canvas_private.domain_registration_attempts set state=next_state,
   message=left(coalesce(p_data->>'message',''),600),updated_at=now()
   where request_id=r.id and state in ('submitting','pending','action_required','blocked','failed','unknown','active')
   and (state<>'active' or next_state='active')
   returning * into a;
  if a.request_id is null then raise exception 'No registration submission is recorded';end if;
  if next_state='active' then
   update public.canvas_domain_requests set status='registered',registered_at=coalesce(registered_at,now()),
    registration_reference=r.domain,admin_notes=left(coalesce(p_data->>'message','Cloudflare verified registration.'),600)
    where id=r.id and status in ('paid','registered');
  end if;
  return to_jsonb(a);
 end if;
 raise exception 'Unsupported purchase operation';
end;
$$;
revoke all on function public.canvas_domain_purchase(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.canvas_domain_purchase(uuid,text,jsonb) to service_role;
