-- Preserve previous balances and jobs; new successful AI work uses measured tokens.
alter table public.canvas_profiles alter column credits type numeric(18,2) using credits::numeric;
alter table public.canvas_projects alter column ai_credits type numeric(18,2) using ai_credits::numeric;
alter table public.canvas_ledger alter column amount type numeric(18,2) using amount::numeric;
alter table public.canvas_jobs alter column cost type numeric(18,2) using cost::numeric;
alter table public.canvas_jobs
 add column ai_billing_version text not null default 'legacy' check(ai_billing_version in ('legacy','tokens-v1')),
 add column ai_reserved_credits numeric(18,2) not null default 0 check(ai_reserved_credits>=0),
 add column ai_usage jsonb not null default 'null'::jsonb;
CREATE OR REPLACE FUNCTION public.canvas_transaction(p_actor uuid, p_action text, p_data jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare profile public.canvas_profiles;project public.canvas_projects;job public.canvas_jobs;domain public.canvas_domains;ord public.canvas_orders;inv public.canvas_invoices;v_id uuid;cnt integer;fee numeric(18,2); actual_fee numeric(18,2); unused_fee numeric(18,2); input_count integer; output_count integer; usage_value jsonb; lim integer;allowance integer;start_time timestamptz;is_ad boolean;result jsonb;request_uuid uuid;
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
 select * into project from public.canvas_projects where id=(p_data->>'project_id')::uuid and user_id=p_actor for update;if not found or project.kind<>'ai' then raise exception 'AI project not found';end if;
 if (case when project.billing_model='project' then project.ai_plan_until is null or project.ai_plan_until<=now() else profile.plan_until is null or profile.plan_until<=now() end) then raise exception 'This project needs an active AI plan or credit pack before generation';end if;
 if exists(select 1 from public.canvas_jobs where project_id=project.id and state='pending') then raise exception 'A generation is already running for this project';end if;
 if p_data->>'billing_version' is distinct from 'tokens-v1' then raise exception 'Refresh Canvas to use token-based credits';end if;
 if nullif(p_data->>'quote_version_id','')::uuid is distinct from project.latest_version_id then raise exception 'The draft changed. Refresh it before sending this request';end if;
 fee=(p_data->>'max_cost')::numeric;
 if fee is null or fee<0.01 or fee>200 or fee<>round(fee,2) then raise exception 'Invalid AI credit reservation';end if;
 if project.latest_version_id is null and project.billing_model='legacy' then lim=case when profile.plan='ultra' then 10 when profile.plan='pro' then 3 else 1 end;start_time=case when profile.plan='trial' then profile.created_at else date_trunc('month',now()) end;select count(*) into cnt from public.canvas_jobs where user_id=p_actor and first_generation and state in ('pending','completed') and created_at>=start_time;if cnt>=lim then raise exception 'Your website allowance for this period is used. Upgrade your workspace for more websites.';end if;end if;
 if (case when project.billing_model='project' then project.ai_credits else profile.credits end)<fee then raise exception 'Not enough credits for this project. Add credits or renew its AI plan';end if;
 if project.billing_model='project' then update public.canvas_projects set ai_credits=ai_credits-fee where id=project.id;else update public.canvas_profiles set credits=credits-fee where id=p_actor;end if;
 insert into public.canvas_ledger(user_id,project_id,amount,description,reference) values(p_actor,project.id,-fee,'AI token-budget reservation','job:'||request_uuid::text);insert into public.canvas_jobs(id,user_id,project_id,cost,first_generation,project_wallet,ai_billing_version,ai_reserved_credits) values(request_uuid,p_actor,project.id,fee,project.latest_version_id is null,project.billing_model='project','tokens-v1',fee) returning * into job;return to_jsonb(job);
 end if;
 if p_action='finish_job' then
 select * into job from public.canvas_jobs where id=(p_data->>'job_id')::uuid and user_id=p_actor for update;if not found then raise exception 'Job not found';end if;if job.state<>'pending' then return to_jsonb(job);end if;
 if p_data->>'outcome'='failed' then update public.canvas_jobs set state='failed',cost=case when job.ai_billing_version='tokens-v1' then 0 else cost end,completed_at=now() where id=job.id;if job.project_wallet then update public.canvas_projects set ai_credits=ai_credits+job.cost where id=job.project_id;else update public.canvas_profiles set credits=credits+job.cost where id=p_actor;end if;insert into public.canvas_ledger(user_id,project_id,amount,description,reference) values(p_actor,job.project_id,job.cost,'Unsuccessful generation refunded','refund:'||job.id::text) on conflict do nothing;return jsonb_build_object('refunded',job.cost);end if;
 if p_data->>'outcome' is distinct from 'completed' then raise exception 'Invalid AI outcome';end if;
 if job.ai_billing_version='tokens-v1' then
  usage_value:=p_data->'usage';actual_fee:=0;
  -- Missing provider counters waive the charge; never invent a request fee.
  if usage_value is not null and usage_value<>'null'::jsonb then
   if jsonb_typeof(usage_value) is distinct from 'object' or usage_value->>'source' is distinct from 'provider' or
      usage_value->>'input_tokens' is null or usage_value->>'output_tokens' is null or
      (usage_value->>'input_tokens') !~ '^[0-9]{1,6}$' or
      (usage_value->>'output_tokens') !~ '^[0-9]{1,6}$' then raise exception 'Invalid AI usage';end if;
   input_count:=(usage_value->>'input_tokens')::integer;output_count:=(usage_value->>'output_tokens')::integer;
   if input_count>200000 or output_count>200000 then raise exception 'Invalid AI usage';end if;
   actual_fee:=least(job.ai_reserved_credits,ceil((input_count::numeric/5000+output_count::numeric/2000)*100)/100);
  end if;
  unused_fee:=job.cost-actual_fee;
  if unused_fee>0 then
   if job.project_wallet then update public.canvas_projects set ai_credits=ai_credits+unused_fee where id=job.project_id;
   else update public.canvas_profiles set credits=credits+unused_fee where id=p_actor;end if;
   insert into public.canvas_ledger(user_id,project_id,amount,description,reference)
    values(p_actor,job.project_id,unused_fee,'Unused AI token budget returned','usage-return:'||job.id::text);
  end if;
  update public.canvas_jobs set cost=actual_fee,ai_usage=coalesce(usage_value,'null'::jsonb) where id=job.id;
 end if;
 if octet_length(p_data->>'html')>512000 or char_length(p_data->>'html')<100 then raise exception 'The generated page is incomplete';end if;
 insert into public.canvas_versions(project_id,user_id,html,label) values(job.project_id,p_actor,p_data->>'html',case when job.first_generation then 'First AI draft' else 'AI refinement' end) returning id into v_id;
 update public.canvas_projects set latest_version_id=v_id,approved_version_id=null,status='draft_ready' where id=job.project_id;update public.canvas_jobs set state='completed',completed_at=now() where id=job.id;
 delete from public.canvas_versions where project_id=job.project_id and id not in(select id from public.canvas_versions where project_id=job.project_id order by created_at desc limit 10) and id not in(select coalesce(published_version_id,latest_version_id) from public.canvas_projects where id=job.project_id);return jsonb_build_object('version_id',v_id,'cost',(select cost from public.canvas_jobs where id=job.id),'usage',(select ai_usage from public.canvas_jobs where id=job.id),'reserved_credits',job.ai_reserved_credits);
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
end $function$
;
CREATE OR REPLACE FUNCTION public.canvas_pilot(p_actor uuid, p_action text, p_data jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
     'jobs_today',(select count(*) from public.canvas_jobs where created_at>=date_trunc('day',now() at time zone 'UTC') at time zone 'UTC'),'jobs_limit',null,
     'ai_tokens_today',(select coalesce(sum((ai_usage->>'total_tokens')::bigint),0) from public.canvas_jobs where state='completed' and created_at>=date_trunc('day',now() at time zone 'UTC') at time zone 'UTC'),
     'ai_credits_today',(select coalesce(sum(cost),0) from public.canvas_jobs where state='completed' and created_at>=date_trunc('day',now() at time zone 'UTC') at time zone 'UTC'),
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
end $function$
;
