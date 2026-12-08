import {providerFailure} from './ai-errors.ts';
import {aiModels} from '../shared/ai-models.js';
import {normaliseAiUsage} from '../shared/ai-usage.js';
import {modelTimeoutMs,googleNativeBody,googleFinalText} from '../shared/ai-request.js';

// These exact text models have documented Free-tier input/output pricing at the routing review.
// The model API does not expose billing tier. The owner must confirm Free tier and billing off.
const models=aiModels.filter(model=>model.provider==='gemini');
const actions=['admin_gemini_save','admin_gemini_check','admin_gemini_disconnect','gemini_generate'];
async function readJson(response:Response){
 const reader=response.body?.getReader();if(!reader)throw new Error('Missing response');
 let size=0;const chunks:Uint8Array[]=[];
 while(true){const {value,done}=await reader.read();if(done)break;size+=value.length;if(size>500000){await reader.cancel();throw new Error('Response too large');}chunks.push(value);}
 const bytes=new Uint8Array(size);let at=0;for(const chunk of chunks){bytes.set(chunk,at);at+=chunk.length;}
 return JSON.parse(new TextDecoder().decode(bytes));
}
async function inspectKey(key:string){
 try{
  const response=await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000',{headers:{'x-goog-api-key':key},signal:AbortSignal.timeout(12000),redirect:'error'});
  if(!response.ok){await response.body?.cancel();return {ready:false,models:[],model_details:[],message:[400,401,403].includes(response.status)?'Google could not accept this API key. Check its project, API restrictions and Gemini API access.':'Google could not confirm model access. Try Check access again.'};}
  const result=await readJson(response);if(!Array.isArray(result.models))throw new Error('Invalid model catalogue');
  const available=models.flatMap(model=>{
   const item=result.models.find((entry:any)=>entry.name==='models/'+model.id&&entry.supportedGenerationMethods?.includes('generateContent'));
   return item&&Number.isInteger(item.inputTokenLimit)&&Number.isInteger(item.outputTokenLimit)?[{id:model.id,input_limit:item.inputTokenLimit,output_limit:item.outputTokenLimit}]:[];
  });
  return {ready:available.length>0,models:available.map(model=>model.id),model_details:available,message:available.length?'Read access confirmed for '+available.length+' supported models. Free tier and disabled billing are your confirmation; Google’s model API does not report them.':'The key was accepted, but no supported Free-tier text model was listed.'};
 }catch{return {ready:false,models:[],model_details:[],message:'Google could not be reached or its supported models could not be verified. Try Check access again.'};}
}
export function availableGeminiKeys(config:any){
 const connection=config.gemini_connection;
 if(!config.gemini_api_key||connection?.key_revision!==config.gemini_api_key.iv||connection?.ready!==true||connection?.free_tier_confirmed!==true||connection?.billing_disabled_confirmed!==true)return [];
 return models.filter(model=>connection.models?.includes(model.id)).map(model=>model.key);
}
export function publicGeminiStatus(config:any){
 const connection=config.gemini_connection;
 return {gemini_saved:!!config.gemini_api_key,gemini:connection?{ready:availableGeminiKeys(config).length>0,checked_at:connection.checked_at,model_count:availableGeminiKeys(config).length,
  message:connection.key_revision===config.gemini_api_key?.iv?(availableGeminiKeys(config).length+' supported models currently connected. Free tier and disabled billing remain your confirmation.'):'The saved key changed. Check its access again.',billing_source:'owner_confirmation'}:{}};
}
export async function handleGemini(c:any){
 const {action,data,config,db,user,respond,requireAdmin,requireWorker,seal,secret,tx}=c;
 if(!actions.includes(action))return null;
 if(action.startsWith('admin_')){
  requireAdmin();
  if(action==='admin_gemini_disconnect'){
   await tx(null,'runtime_delete',{key:'gemini_connection'});await tx(null,'runtime_delete',{key:'gemini_api_key'});
   return respond({saved:true,message:'Gemini disconnected. Other connected AI providers remain available.'});
  }
  let key,revision;
  if(action==='admin_gemini_save'){
   key=typeof data.key==='string'?data.key.trim():'';
   // Google issues both standard and service-account-bound authorization keys.
   // Treat the credential as opaque; Google authenticates it during the read-only check.
   if(!/^[\x21-\x7e]{20,2048}$/.test(key))return respond({error:'Paste the complete Gemini API key from Google AI Studio without spaces or line breaks. Both AQ. and AIza key formats are supported.'},400);
   if(data.free_tier_confirmed!==true||data.billing_disabled_confirmed!==true)return respond({error:'Confirm that this API project shows Free tier and has no billing account linked.'},400);
   await tx(null,'runtime_delete',{key:'gemini_connection'});
   const encrypted=await seal(key);revision=encrypted.iv;
   await tx(null,'runtime_set',{key:'gemini_api_key',value:encrypted});
  }else{
   key=await secret(config,'gemini_api_key');revision=config.gemini_api_key?.iv;
   if(!key||config.gemini_connection?.free_tier_confirmed!==true||config.gemini_connection?.billing_disabled_confirmed!==true)return respond({error:'Save the key with the Free-tier and billing-off confirmation first.'},400);
  }
  const result=await inspectKey(key),connection={...result,key_revision:revision,free_tier_confirmed:true,billing_disabled_confirmed:true,checked_at:new Date().toISOString()};
  await tx(null,'runtime_set',{key:'gemini_connection',value:connection});
  return respond({saved:true,gemini:{ready:result.ready,message:result.message,model_count:result.models.length,checked_at:connection.checked_at,billing_source:'owner_confirmation'}});
 }
 requireWorker();
 const model=models.find(model=>model.key===data.model);
 if(!model||!availableGeminiKeys(config).includes(model.key))return respond({error:'Gemini is not connected for this model.',ai_reason:'connection',ai_block_provider:true},503);
 const job=await db.from('canvas_jobs').select('id,state').eq('id',data.job_id).eq('user_id',user.id).maybeSingle();
 if(job.error||!job.data||job.data.state!=='pending')return respond({error:'This AI request is not pending.',ai_reason:'provider_error'},409);
 const messages=data.messages,max=Number(data.max_completion_tokens),timeout=Number(data.timeout_ms);
 if(!Array.isArray(messages)||messages.length!==2||messages[0]?.role!=='system'||messages[1]?.role!=='user'||messages.some((item:any)=>typeof item.content!=='string'||item.content.length>60000))return respond({error:'Invalid website request.',ai_reason:'provider_error'},400);
 if(!Number.isInteger(max)||max<2800||max>model.maxOutputTokens||!Number.isInteger(timeout)||timeout<1000||timeout>modelTimeoutMs(model))return respond({error:'Invalid request budget.',ai_reason:'provider_error'},400);
 const details=config.gemini_connection.model_details?.find((item:any)=>item.id===model.id);
 const inputBudget=Math.ceil(new TextEncoder().encode(messages.map((item:any)=>item.content).join('\n')).length/3)+100;
 if(!details||inputBudget>details.input_limit||details.output_limit<2800)return respond({error:'This draft exceeds the model request budget.',ai_reason:'context_limit'},400);
 const key=await secret(config,'gemini_api_key');
 try{
  // Fixed text-only endpoint: no search grounding, tools, caching, uploads or paid model fallback.
  const native=model.api==='native',budget=Math.min(max,details.output_limit);
  const body=native?googleNativeBody(model,messages,budget):{model:model.id,messages,max_tokens:budget,reasoning_effort:model.reasoningEffort,stream:false};
  const url=native?'https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(model.id)+':generateContent':'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions';
  const headers:Record<string,string>=native?{'x-goog-api-key':key,'Content-Type':'application/json'}:{Authorization:'Bearer '+key,'Content-Type':'application/json'};
  const response=await fetch(url,{method:'POST',headers,signal:AbortSignal.timeout(timeout),redirect:'error',body:JSON.stringify(body)});
  if(!response.ok)return respond(await providerFailure(response,'gemini'),response.status===429?429:503);
  const result=await readJson(response);
  // Final public text only. Thought summaries and all provider reasoning fields are ignored.
  const content=native?googleFinalText(result):result.choices?.[0]?.message?.content;
  if(typeof content!=='string'||!content)return respond({error:'Google did not return website text.',ai_reason:'incomplete_page'},503);
  return respond({choices:[{message:{content}}],canvas_usage:normaliseAiUsage(result,'gemini')});
 }catch(error){return respond({error:'Google could not finish this Free-tier request.',ai_reason:['TimeoutError','AbortError'].includes((error as Error).name)?'timeout':'capacity'},503);}
}
