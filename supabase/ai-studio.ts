import {productScope} from '../shared/catalog.js';

export async function handleAiStudio(c:any){
 const {action,data,db,user,admin,respond,projectFor}=c;
 if(!['ai_history','ai_handoff'].includes(action))return null;
 const p=await projectFor(data.project_id,user.id,action==='ai_history'&&admin);
 if(action==='ai_history'){
  const r=await db.from('canvas_jobs').select('id,ai_prompt,ai_version_id,ai_requested_model,ai_used_model,ai_reply,ai_changes,ai_activity,cost,ai_billing_version,ai_reserved_credits,ai_usage,first_generation,state,created_at,completed_at')
   .eq('project_id',p.id).eq('user_id',p.user_id).order('created_at',{ascending:false}).limit(100);
  if(r.error)throw new Error(r.error.message);
  return respond({requests:r.data.reverse()});
 }
 if(admin||p.user_id!==user.id)throw new Error('Switching to a human plan belongs to the customer workspace.');
 const scope=productScope(data.plan,'once');
 if(!scope||scope.kind!=='build')throw new Error('Choose Launch, Signature or an Advanced quote.');
 const mode=scope.quote_required?'quote':data.mode==='try'?'try':'buy';
 const r=await db.rpc('canvas_ai_workspace',{p_actor:user.id,p_action:'handoff',p_data:{project_id:p.id,plan:data.plan,mode,scope}});
 if(r.error)throw new Error(r.error.message);
 return respond({project:r.data});
}
