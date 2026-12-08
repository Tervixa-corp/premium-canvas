import {providerFailure} from './ai-errors.ts';
import {aiModels,cloudflareModelKeys} from '../shared/ai-models.js';
import {normaliseAiUsage} from '../shared/ai-usage.js';
import {availableOpenRouterKeys,publicOpenRouterStatus,handleOpenRouter} from './openrouter-provider.ts';
import {availableGeminiKeys,publicGeminiStatus,handleGemini} from './gemini-provider.ts';

const groq=aiModels.filter(model=>model.provider==='groq');
export function availableAiModelKeys(config:any){
 const connection=config.groq_connection;
 const enabled=!!config.groq_api_key&&connection?.key_revision===config.groq_api_key.iv&&connection?.ready===true&&connection?.free_plan_confirmed===true;
 return [...cloudflareModelKeys,...(enabled?groq.filter(model=>connection.models?.includes(model.id)).map(model=>model.key):[]),...availableOpenRouterKeys(config),...availableGeminiKeys(config)];
}
async function readJson(response:Response){
 const reader=response.body?.getReader();if(!reader)throw new Error('Missing response');
 let size=0;const chunks:Uint8Array[]=[];
 while(true){const {value,done}=await reader.read();if(done)break;size+=value.length;if(size>300000){await reader.cancel();throw new Error('Response too large');}chunks.push(value);}
 const all=new Uint8Array(size);let offset=0;for(const chunk of chunks){all.set(chunk,offset);offset+=chunk.length;}
 return JSON.parse(new TextDecoder().decode(all));
}
async function inspectKey(key:string){
 try{
  const response=await fetch('https://api.groq.com/openai/v1/models',{headers:{Authorization:'Bearer '+key},signal:AbortSignal.timeout(12000),redirect:'error'});
  if(!response.ok)return {ready:false,models:[],message:response.status===401?'Groq rejected this key. Check it in the Groq console.':response.status===403?'This Groq key does not have model access.':'Groq could not confirm access. Try Check access again.'};
  const data=await readJson(response),models=groq.filter(model=>data.data?.some((item:any)=>item.id===model.id)).map(model=>model.id);
  return {ready:models.length>0,models,message:models.length?'Read access confirmed for '+models.length+' supported models. Website generation is checked when a customer sends a request.':'The key is valid, but no supported free production model was listed.'};
 }catch{return {ready:false,models:[],message:'Groq could not be reached. Try Check access again.'};}
}
export async function handleAiProviders(c:any){
 const openrouter=await handleOpenRouter(c);if(openrouter)return openrouter;
 const gemini=await handleGemini(c);if(gemini)return gemini;
 const {action,data,config,db,user,respond,requireAdmin,requireWorker,seal,secret,tx}=c;
 if(!['ai_provider_options','admin_ai_status','admin_groq_save','admin_groq_check','admin_groq_disconnect','groq_generate'].includes(action))return null;
 if(action==='ai_provider_options')return respond({models:availableAiModelKeys(config)});
 if(action.startsWith('admin_')){
  requireAdmin();
  if(action==='admin_ai_status'){const connection=config.groq_connection,keys=availableAiModelKeys(config);return respond({...publicOpenRouterStatus(config),...publicGeminiStatus(config),groq_saved:!!config.groq_api_key,groq:connection?{ready:keys.some((key:string)=>key.startsWith('groq-')),checked_at:connection.checked_at,message:connection.key_revision===config.groq_api_key?.iv?connection.message:'The saved key changed. Check its access again.'}:{},models:keys});}
  if(action==='admin_groq_disconnect'){
   await tx(null,'runtime_delete',{key:'groq_connection'});await tx(null,'runtime_delete',{key:'groq_api_key'});
   return respond({saved:true,message:'Groq disconnected. Cloudflare remains available.'});
  }
  let key,revision;
  if(action==='admin_groq_save'){
   key=typeof data.key==='string'?data.key.trim():'';
   if(!/^gsk_[A-Za-z0-9_-]{20,236}$/.test(key))return respond({error:'Enter the complete Groq API key, beginning gsk_.'},400);
   if(data.free_plan_confirmed!==true)return respond({error:'Confirm that this Groq account is on its Free plan.'},400);
   // Invalidate availability before replacing the key; never keep checks for a different key.
   await tx(null,'runtime_delete',{key:'groq_connection'});
   const encrypted=await seal(key);revision=encrypted.iv;
   await tx(null,'runtime_set',{key:'groq_api_key',value:encrypted});
  }else{
   key=await secret(config,'groq_api_key');
   revision=config.groq_api_key?.iv;
   if(!key)return respond({error:'Save a Groq key first.'},400);
   if(config.groq_connection?.free_plan_confirmed!==true)return respond({error:'Save the key with the Free-plan confirmation first.'},400);
  }
  const result=await inspectKey(key),connection={...result,key_revision:revision,free_plan_confirmed:true,checked_at:new Date().toISOString()};
  await tx(null,'runtime_set',{key:'groq_connection',value:connection});
  return respond({saved:true,groq:{...result,checked_at:connection.checked_at}});
 }
 requireWorker();
 const model=groq.find(model=>model.key===data.model);
 if(!model||!availableAiModelKeys(config).includes(model.key))return respond({error:'Groq is not connected for this model.',ai_reason:'connection'},503);
 const job=await db.from('canvas_jobs').select('id,state').eq('id',data.job_id).eq('user_id',user.id).maybeSingle();
 if(job.error||!job.data||job.data.state!=='pending')return respond({error:'This AI request is not pending.',ai_reason:'provider_error'},409);
 const messages=data.messages;
 if(!Array.isArray(messages)||messages.length!==2||messages[0]?.role!=='system'||messages[1]?.role!=='user'||messages.some((message:any)=>typeof message.content!=='string'||message.content.length>60000))return respond({error:'Invalid website request.',ai_reason:'provider_error'},400);
 const inputBudget=Math.ceil(new TextEncoder().encode(messages.map((message:any)=>message.content).join('\n')).length/3)+100;
 const max=Number(data.max_completion_tokens);
 if(!Number.isInteger(max)||max<2800||max>model.maxOutputTokens||inputBudget+max>model.freeTokenBudget)return respond({error:'This draft exceeds the Groq free request budget.',ai_reason:'context_limit'},400);
 const timeout=Number(data.timeout_ms);if(!Number.isInteger(timeout)||timeout<1000||timeout>80000)return respond({error:'Invalid request deadline.',ai_reason:'provider_error'},400);
 const key=await secret(config,'groq_api_key');
 try{
  const response=await fetch('https://api.groq.com/openai/v1/chat/completions',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},redirect:'error',signal:AbortSignal.timeout(timeout),body:JSON.stringify({model:model.id,messages,max_completion_tokens:max,temperature:.45,reasoning_effort:'low',include_reasoning:false,tool_choice:'none',stream:false})});
  if(!response.ok)return respond(await providerFailure(response,'groq'),response.status===429?429:503);
  const result=await readJson(response);
  // Only final answer text crosses back to the worker. No key or private reasoning fields.
  const content=result.choices?.[0]?.message?.content;
  if(typeof content!=='string')return respond({error:'Groq did not return website text.',ai_reason:'incomplete_page'},503);
  return respond({choices:[{message:{content}}],canvas_usage:normaliseAiUsage(result,'groq')});
 }catch(error){return respond({error:'Groq could not finish this request.',ai_reason:(error as Error).name==='TimeoutError'||(error as Error).name==='AbortError'?'timeout':'capacity'},503);}
}
