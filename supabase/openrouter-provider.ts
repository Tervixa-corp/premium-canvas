import {providerFailure} from './ai-errors.ts';
import {aiModels} from '../shared/ai-models.js';
import {normaliseAiUsage} from '../shared/ai-usage.js';

const models=aiModels.filter(model=>model.provider==='openrouter');
const actions=['admin_openrouter_save','admin_openrouter_check','admin_openrouter_disconnect','openrouter_generate'];
let catalogueCache:{expires:number,models:any[]}|null=null;
function zero(value:any){return (typeof value==='string'&&value.trim()!==''||typeof value==='number')&&Number(value)===0;}
function freeModel(item:any){
 return typeof item?.id==='string'&&item.id.endsWith(':free')&&models.some(model=>model.id===item.id)&&zero(item.pricing?.prompt)&&zero(item.pricing?.completion)
  &&Object.entries(item.pricing).every(([key,value])=>key==='discount'||zero(value))
  &&Number.isInteger(item.context_length)&&item.context_length>0
  &&(!item.expiration_date||/^\d{4}-\d{2}-\d{2}$/.test(item.expiration_date)&&Date.parse(item.expiration_date+'T00:00:00Z')>Date.now());
}
async function readJson(response:Response,max=300000){
 const reader=response.body?.getReader();if(!reader)throw new Error('Missing response');
 let size=0;const chunks:Uint8Array[]=[];
 while(true){const {value,done}=await reader.read();if(done)break;size+=value.length;if(size>max){await reader.cancel();throw new Error('Response too large');}chunks.push(value);}
 const all=new Uint8Array(size);let offset=0;for(const chunk of chunks){all.set(chunk,offset);offset+=chunk.length;}
 return JSON.parse(new TextDecoder().decode(all));
}
async function catalogue(refresh=false){
 if(!refresh&&catalogueCache&&catalogueCache.expires>Date.now())return catalogueCache.models;
 const response=await fetch('https://openrouter.ai/api/v1/models',{signal:AbortSignal.timeout(10000),redirect:'error'});
 if(!response.ok){await response.body?.cancel();throw new Error('Catalogue unavailable');}
 const result=await readJson(response,3000000);
 if(!Array.isArray(result.data))throw new Error('Invalid catalogue');
 const available=result.data.filter(freeModel).map((item:any)=>({id:item.id,context_length:item.context_length,
  max_output:Number.isInteger(item.top_provider?.max_completion_tokens)?item.top_provider.max_completion_tokens:null,
  parameters:Array.isArray(item.supported_parameters)?item.supported_parameters.filter((x:any)=>typeof x==='string'):[],
  expires_at:item.expiration_date||null}));
 catalogueCache={expires:Date.now()+300000,models:available};return available;
}
function quota(data:any){
 const counts=data?.free_model_daily_requests;
 if(!counts)return null;
 const numbers=['used','limit','remaining'];if(numbers.some(key=>!Number.isFinite(counts[key])||counts[key]<0))return null;
 return {used:counts.used,limit:counts.limit,remaining:counts.remaining};
}
async function inspectKey(key:string){
 try{
  // The catalogue is public. Only /key authenticates the saved key; neither request runs inference.
  const response=await fetch('https://openrouter.ai/api/v1/key',{headers:{Authorization:'Bearer '+key},signal:AbortSignal.timeout(10000),redirect:'error'});
  if(!response.ok){await response.body?.cancel();return {ready:false,models:[],model_details:[],quota:null,message:response.status===401?'OpenRouter rejected this key. Check the key in your OpenRouter account.':'OpenRouter could not confirm this key. Try Check access again.'};}
  const result=await readJson(response);if(!result.data||typeof result.data!=='object')throw new Error('Invalid key response');
  const available=await catalogue(true);
  return {ready:available.length>0,models:available.map(item=>item.id),model_details:available,quota:quota(result.data),message:available.length?'Read access confirmed for '+available.length+' supported free models. Generation availability is checked when a request is sent.':'The key is valid, but none of the supported models currently has a verified free route.'};
 }catch{return {ready:false,models:[],model_details:[],quota:null,message:'OpenRouter could not be reached or its free routes could not be verified. Try Check access again.'};}
}
export function availableOpenRouterKeys(config:any){
 const connection=config.openrouter_connection;
 if(!config.openrouter_api_key||connection?.key_revision!==config.openrouter_api_key.iv||connection?.ready!==true||connection?.free_only!==true)return [];
 return models.filter(model=>connection.models?.includes(model.id)&&connection.model_details?.some((item:any)=>item.id===model.id&&(!item.expires_at||Date.parse(item.expires_at+'T00:00:00Z')>Date.now()))).map(model=>model.key);
}
export function publicOpenRouterStatus(config:any){
 const connection=config.openrouter_connection;
 return {openrouter_saved:!!config.openrouter_api_key,openrouter:connection?{ready:availableOpenRouterKeys(config).length>0,checked_at:connection.checked_at,
  message:connection.key_revision===config.openrouter_api_key?.iv?(availableOpenRouterKeys(config).length+' supported free models currently connected. Generation limits can vary by model.'):'The saved key changed. Check its access again.',
  quota:connection.quota||null,model_count:availableOpenRouterKeys(config).length,free_only:true}:{}};
}
export async function handleOpenRouter(c:any){
 const {action,data,config,db,user,respond,requireAdmin,requireWorker,seal,secret,tx}=c;
 if(!actions.includes(action))return null;
 if(action.startsWith('admin_')){
  requireAdmin();
  if(action==='admin_openrouter_disconnect'){
   await tx(null,'runtime_delete',{key:'openrouter_connection'});await tx(null,'runtime_delete',{key:'openrouter_api_key'});
   return respond({saved:true,message:'OpenRouter disconnected. Other connected providers remain available.'});
  }
  let key,revision;
  if(action==='admin_openrouter_save'){
   key=typeof data.key==='string'?data.key.trim():'';
   if(!/^sk-or-v1-[A-Za-z0-9_-]{20,240}$/.test(key))return respond({error:'Enter the complete OpenRouter API key, beginning sk-or-v1-.'},400);
   await tx(null,'runtime_delete',{key:'openrouter_connection'});
   const encrypted=await seal(key);revision=encrypted.iv;
   await tx(null,'runtime_set',{key:'openrouter_api_key',value:encrypted});
  }else{key=await secret(config,'openrouter_api_key');revision=config.openrouter_api_key?.iv;if(!key)return respond({error:'Save an OpenRouter key first.'},400);}
  const result=await inspectKey(key),connection={...result,key_revision:revision,free_only:true,checked_at:new Date().toISOString()};
  await tx(null,'runtime_set',{key:'openrouter_connection',value:connection});
  // Only safe connection metadata is returned. Never return key, cipher, revision or account labels.
  return respond({saved:true,openrouter:{ready:result.ready,message:result.message,quota:result.quota,model_count:result.models.length,free_only:true,checked_at:connection.checked_at}});
 }
 requireWorker();
 const model=models.find(model=>model.key===data.model);
 if(!model||!availableOpenRouterKeys(config).includes(model.key))return respond({error:'OpenRouter is not connected for this model.',ai_reason:'connection',ai_block_provider:true},503);
 const job=await db.from('canvas_jobs').select('id,state').eq('id',data.job_id).eq('user_id',user.id).maybeSingle();
 if(job.error||!job.data||job.data.state!=='pending')return respond({error:'This AI request is not pending.',ai_reason:'provider_error'},409);
 const messages=data.messages;
 if(!Array.isArray(messages)||messages.length!==2||messages[0]?.role!=='system'||messages[1]?.role!=='user'||messages.some((message:any)=>typeof message.content!=='string'||message.content.length>60000))return respond({error:'Invalid website request.',ai_reason:'provider_error'},400);
 const max=Number(data.max_completion_tokens),timeout=Number(data.timeout_ms);
 if(!Number.isInteger(max)||max<2800||max>model.maxOutputTokens||!Number.isInteger(timeout)||timeout<1000||timeout>80000)return respond({error:'Invalid request budget.',ai_reason:'provider_error'},400);
 const deadline=Date.now()+timeout;
 try{
  const available=await catalogue(),details=available.find(item=>item.id===model.id);
  if(!details)return respond({error:'This model no longer has a verified free route.',ai_reason:'model_unavailable'},503);
  const inputBudget=Math.ceil(new TextEncoder().encode(messages.map((message:any)=>message.content).join('\n')).length/3)+100;
  if(inputBudget+max>details.context_length)return respond({error:'This draft exceeds the model context.',ai_reason:'context_limit'},400);
  const remaining=deadline-Date.now();if(remaining<1000)return respond({error:'OpenRouter access took too long.',ai_reason:'timeout'},503);
  const key=await secret(config,'openrouter_api_key');
  const body:any={model:model.id,messages,max_tokens:Math.min(max,details.max_output||max),temperature:.45,stream:false,plugins:[],
   // A hard zero-price cap remains in effect even if catalogue prices change after this check.
   provider:{allow_fallbacks:true,require_parameters:true,data_collection:'deny',max_price:{prompt:0,completion:0,request:0,image:0}}};
  if(details.parameters.includes('reasoning'))body.reasoning=model.disableReasoning?{enabled:false,exclude:true}:{effort:'low',exclude:true};
  if(details.parameters.includes('include_reasoning'))body.include_reasoning=false;
  if(details.parameters.includes('tool_choice'))body.tool_choice='none';
  const response=await fetch('https://openrouter.ai/api/v1/chat/completions',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json','HTTP-Referer':'https://canvas.tervixa.in','X-OpenRouter-Title':'Tervixa Canvas'},redirect:'error',signal:AbortSignal.timeout(remaining),body:JSON.stringify(body)});
  if(!response.ok)return respond(await providerFailure(response,'openrouter'),response.status===429?429:503);
  const result=await readJson(response),content=result.choices?.[0]?.message?.content;
  if(typeof content!=='string')return respond({error:'OpenRouter did not return website text.',ai_reason:'incomplete_page'},503);
  return respond({choices:[{message:{content}}],canvas_usage:normaliseAiUsage(result,'openrouter')});
 }catch(error){return respond({error:'OpenRouter could not finish this free request.',ai_reason:['TimeoutError','AbortError'].includes((error as Error).name)?'timeout':'capacity'},503);}
}
