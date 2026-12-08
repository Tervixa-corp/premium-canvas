CREATE OR REPLACE FUNCTION public.canvas_ai_workspace(p_actor uuid, p_action text, p_data jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare p public.canvas_projects; profile public.canvas_profiles; j public.canvas_jobs; result jsonb;
 prompt_value text; plan_value text; mode_value text; model_value text;
begin
 -- The Edge Function validates the session. Only service_role can execute this RPC.
 select * into profile from public.canvas_profiles where id=p_actor for update;
 if not found then raise exception 'Account not found';end if;
 if p_action='progress' then
  select * into j from public.canvas_jobs where id=(p_data->>'job_id')::uuid and user_id=p_actor for update;
  if not found then raise exception 'AI request not found';end if;
  if jsonb_typeof(p_data->'activity') is distinct from 'array' then raise exception 'Invalid activity';end if;
  if jsonb_array_length(p_data->'activity')>20 or octet_length((p_data->'activity')::text)>16000 then raise exception 'Activity is too large';end if;
  if j.state='pending' then update public.canvas_jobs set ai_activity=p_data->'activity' where id=j.id;end if;
  return jsonb_build_object('saved',true);
 end if;
 if p_action='finish' then
  select * into j from public.canvas_jobs where id=(p_data->>'job_id')::uuid and user_id=p_actor for update;
  if not found then raise exception 'AI request not found';end if;
  result:=public.canvas_transaction(p_actor,'finish_job',p_data);
  if j.state='pending' then
   update public.canvas_jobs set
    ai_reply=left(coalesce(p_data->>'reply',''),4000),
    ai_changes=case when jsonb_typeof(p_data->'changes')='array' and jsonb_array_length(p_data->'changes')<=6 and octet_length((p_data->'changes')::text)<=8000 then p_data->'changes' else '[]'::jsonb end,
    ai_activity=case when jsonb_typeof(p_data->'activity')='array' and jsonb_array_length(p_data->'activity')<=20 and octet_length((p_data->'activity')::text)<=16000 then p_data->'activity' else ai_activity end
   where id=j.id;
  end if;
  if j.state='pending' and p_data->>'outcome'='completed' and result->>'version_id' is not null then
   update public.canvas_jobs set ai_version_id=(result->>'version_id')::uuid,ai_used_model=case when p_data->>'model' in ('groq-gpt-120b','groq-gpt-20b','gpt-oss-120b','qwen38','glm-flash','qwen-coder','llama-70b','mistral-small','qwen3','gpt-oss-20b','llama-fp8','or-nemotron-ultra','or-inkling','or-laguna-s','or-north-code','or-nemotron-super','or-gemma31','or-inkling-small','or-laguna-xs','or-nemotron-lightning','or-gemma26','or-apodex-mini','or-dots-note','or-nemotron-omni','or-lfm','gemini-flash38','gemini-lite35','gemini-lite31','gemini-lite25','cf-nemotron-super','cf-gemma26','google-gemma26') then p_data->>'model' else ai_used_model end where id=j.id;
  end if;
  return result;
 end if;
 select * into p from public.canvas_projects where id=(p_data->>'project_id')::uuid and user_id=p_actor for update;
 if not found then raise exception 'Project not found';end if;
 if p_action='start' then
  if p.kind<>'ai' then raise exception 'Open an AI project to use the assistant';end if;
  prompt_value:=coalesce(p_data->>'prompt','');
  model_value:=coalesce(p_data->>'model','auto');
  if model_value not in ('auto','groq-gpt-120b','groq-gpt-20b','gpt-oss-120b','qwen38','glm-flash','qwen-coder','llama-70b','mistral-small','qwen3','gpt-oss-20b','llama-fp8','or-nemotron-ultra','or-inkling','or-laguna-s','or-north-code','or-nemotron-super','or-gemma31','or-inkling-small','or-laguna-xs','or-nemotron-lightning','or-gemma26','or-apodex-mini','or-dots-note','or-nemotron-omni','or-lfm','gemini-flash38','gemini-lite35','gemini-lite31','gemini-lite25','cf-nemotron-super','cf-gemma26','google-gemma26') then raise exception 'Choose an available AI model';end if;
  if char_length(prompt_value)>3000 then raise exception 'Keep the instructions within 3,000 characters';end if;
  result:=public.canvas_transaction(p_actor,'start_job',p_data);
  select * into j from public.canvas_jobs where id=(result->>'id')::uuid;
  if j.project_id is distinct from p.id then raise exception 'This request belongs to another project';end if;
  if j.ai_prompt<>'' and (j.ai_prompt<>prompt_value or j.ai_requested_model<>model_value) then raise exception 'Start a fresh request for changed instructions';end if;
  if j.state='pending' and j.ai_prompt='' then
   update public.canvas_jobs set ai_prompt=prompt_value,ai_requested_model=model_value where id=j.id;
  end if;
  return result||jsonb_build_object('ai_requested_model',model_value);
 end if;
 if p_action<>'handoff' then raise exception 'Unknown AI workspace action';end if;
 if profile.role<>'client' then raise exception 'This action belongs to the customer workspace';end if;
 plan_value:=p_data->>'plan';mode_value:=p_data->>'mode';
 if plan_value is null or plan_value not in ('launch','signature','studio') or
    mode_value is null or mode_value not in ('buy','try','quote') then raise exception 'Choose a human website plan';end if;
 if p.kind='human' and p.ai_handoff<>'{}'::jsonb and p.requested_plan=plan_value then
  return to_jsonb(p)||jsonb_build_object('already_changed',true);
 end if;
 if p.kind<>'ai' then raise exception 'Only an AI project can switch to a human website';end if;
 if p_data->'scope'->>'id' is distinct from plan_value or p_data->'scope'->>'kind' is distinct from 'build' then
  raise exception 'The website scope does not match the chosen plan';end if;
 if plan_value='studio' and mode_value<>'quote' then raise exception 'Advanced needs a written quote from Hritvik';end if;
 if mode_value='try' and (profile.first_project_id is distinct from p.id or plan_value='studio') then
  raise exception 'Try and pay is available only for the first project';end if;
 if exists(select 1 from public.canvas_jobs where project_id=p.id and state='pending') then
  raise exception 'Wait for the AI request to finish before switching this project';end if;
 if exists(select 1 from public.canvas_orders where project_id=p.id and status='created' and
   product in ('pro','ultra','pack_50','pack_150','pack_350')) then
  raise exception 'An AI checkout is still open. Complete it or ask Hritvik to close it before switching';end if;
 update public.canvas_projects set
  ai_handoff=jsonb_build_object('changed_at',now(),'previous_plan',requested_plan,'previous_scope',plan_scope,
   'previous_ai_plan',ai_plan,'ai_credits_at_handoff',ai_credits,'previous_published_at',published_at,
   'reference_version_id',latest_version_id),
  kind='human',requested_plan=plan_value,purchase_mode=mode_value,selected_period='once',billing_model='project',
  plan_scope=p_data->'scope',status='brief_received',approved_version_id=null,published_at=null
  where id=p.id returning * into p;
 -- Drafts, published version, files, messages, wallet and project/folder IDs are retained.
 insert into public.canvas_messages(project_id,user_id,sender_id,body)
  values(p.id,p_actor,p_actor,'I would like Hritvik to continue this AI project as a human-made website. Selected plan: '||
   (p_data->'scope'->>'name')||'. '||case when plan_value='studio' then 'Please review the requirements and provide a written scope and price.'
   else 'The listed website price is INR '||to_char((p_data->'scope'->>'price')::numeric,'FM9999999990.00')||'. Please discuss the agreed scope with me.' end||
   ' My existing draft and project history are kept as references. This switch does not collect payment.');
 return to_jsonb(p);
end $function$;
REVOKE ALL ON FUNCTION public.canvas_ai_workspace(uuid,text,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.canvas_ai_workspace(uuid,text,jsonb) TO service_role;
