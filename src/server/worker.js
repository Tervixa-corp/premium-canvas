import {validAiModel,aiModelRoute} from '../shared/ai-models.js';
import {generationDeadlineMs,modelTimeoutMs,modelMessages} from '../shared/ai-request.js';
import {generationMessages,normaliseAiUsage,creditText} from '../shared/ai-usage.js';
import {priceDemoResponse} from '../shared/price-demos.js';
const json=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
async function backend(env,action,body={},token,timeout=15000){
  const r=await fetch(env.SUPABASE_URL+'/functions/v1/canvas-api',{method:'POST',headers:{'Content-Type':'application/json',apikey:env.SUPABASE_PUBLISHABLE_KEY,...(token?{Authorization:token}:{}),'x-canvas-worker':env.CANVAS_WORKER_SECRET||''},body:JSON.stringify({action,...body}),signal:AbortSignal.timeout(timeout)});
 const data=await r.json();if(!r.ok)throw Object.assign(new Error(data.error||'Canvas is unavailable'),{status:r.status,...(data.ai_reason?{aiReason:data.ai_reason,aiBlockProvider:data.ai_block_provider===true}:{})});return data;
}
async function limitedText(request,max){
 if(Number(request.headers.get('Content-Length'))>max)throw Object.assign(new Error('Please shorten this request.'),{status:413});
 const reader=request.body?.getReader();if(!reader)return '';const chunks=[];let size=0;
 while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>max){await reader.cancel();throw Object.assign(new Error('Please shorten this request.'),{status:413});}chunks.push(value);}
 const bytes=new Uint8Array(size);let at=0;for(const value of chunks){bytes.set(value,at);at+=value.length;}return new TextDecoder().decode(bytes);
}
async function cached(request,context,seconds,make){
 // Only public responses use this cache. Account, payment and project requests bypass it.
 const u=new URL(request.url);u.search='';const key=new Request(u.toString(),{method:'GET'});
 if(request.method==='GET'){const hit=await caches.default.match(key);if(hit)return hit;}
 const result=await make();
 if(request.method==='GET'&&result.ok){const copy=new Response(result.body,{status:result.status,headers:result.headers});copy.headers.set('Cache-Control','public,max-age='+seconds);context.waitUntil(caches.default.put(key,copy.clone()).catch(()=>{}));return copy;}
 return result;
}
function securePage(response,path){
 const result=new Response(response.body,{status:response.status,headers:response.headers});
 result.headers.set('X-Content-Type-Options','nosniff');result.headers.set('Referrer-Policy','strict-origin-when-cross-origin');
 result.headers.set('Permissions-Policy','camera=(), microphone=(), geolocation=()');result.headers.set('Strict-Transport-Security','max-age=31536000');
 const offline=path==='/backup-reader.html'||path==='/backup-reader';
 const spatialShowcase=/^\/(?:demo\/[5-9]\/site(?:\/|$)|price-demos\/[5-9](?:\/|$))/.test(path);
   result.headers.set('Content-Security-Policy',offline?"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'":"default-src 'self'; script-src 'self' https://checkout.razorpay.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' https: data: blob:; media-src 'self' blob: https://canvas-files.tervixa.in; connect-src 'self' https://*.supabase.co wss://*.supabase.co https://*.razorpay.com https://canvas-files.tervixa.in https://www.googleapis.com; frame-src https: about:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'");
 // ImageBitmapLoader fetches blob URLs created from the trusted local GLB.
 // Keep that capability on the spatial showcase documents, not account pages.
 if(spatialShowcase&&!offline)result.headers.set('Content-Security-Policy',result.headers.get('Content-Security-Policy').replace("connect-src 'self' ","connect-src 'self' blob: "));
 return result;
}
function demoPage(data){
 const escape=value=>String(value||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const ready=data.status==='ready',expired=data.status==='expired',nonce=crypto.randomUUID().replace(/-/g,'');
 let source='';if(ready){const address=new URL(data.url);if(address.protocol!=='https:'||!address.hostname.endsWith('.tervixa-canvas-demos.pages.dev'))throw new Error('The demo address is unavailable.');source=address.href;}
 const deadline=ready?new Date(data.expires_at).getTime():0;if(ready&&!Number.isFinite(deadline))throw new Error('The demo expiry is unavailable.');
 const message=expired?'This 24-hour demo has expired. Ask Hritvik for a fresh preview.':'This demo is not available yet. Ask Hritvik to share the latest preview.';
 // Only this trusted wrapper runs on Canvas. All uploaded scripts run on the separate preview origin.
  const bridge=ready?`(()=>{
   const frame=document.getElementById('preview'),previewOrigin=${JSON.stringify(new URL(source).origin)};
   let parentOrigin='https://canvas.tervixa.in';
   const allowed=value=>{try{const u=new URL(value);return (u.protocol==='https:'&&(u.hostname==='canvas.tervixa.in'||u.hostname==='tervixa-canvas.pages.dev'||u.hostname.endsWith('.tervixa-canvas.pages.dev')))||(u.protocol==='http:'&&['localhost','127.0.0.1'].includes(u.hostname)&&u.port==='4196');}catch{return false;}};
   const connect=()=>frame?.contentWindow?.postMessage({type:'canvas-demo-command',action:'connect'},previewOrigin);
   frame.addEventListener('load',connect);
   window.addEventListener('message',event=>{
    if(event.source===frame.contentWindow&&event.origin===previewOrigin&&event.data?.type==='canvas-demo-navigation'){
     try{const u=new URL(event.data.url);if(u.origin!==previewOrigin)return;if(window.parent!==window)window.parent.postMessage({type:'canvas-demo-navigation',url:u.href,title:String(event.data.title||'').slice(0,200),home:previewOrigin+'/'},parentOrigin);}catch{}return;
    }
    if(window.parent===window||event.source!==window.parent||!allowed(event.origin)||event.data?.type!=='canvas-demo-command')return;
    parentOrigin=event.origin;const action=event.data.action;
    if(['connect','reload'].includes(action))frame.contentWindow.postMessage({type:'canvas-demo-command',action},previewOrigin);
    else if(action==='navigate'){try{const u=new URL(event.data.url);if(u.origin===previewOrigin)frame.contentWindow.postMessage({type:'canvas-demo-command',action,url:u.href},previewOrigin);}catch{}}
   });
   connect();
   setTimeout(()=>{frame.remove();const box=document.createElement('div');box.className='expired';box.textContent='This 24-hour demo has expired. Ask Hritvik for a fresh preview.';document.body.append(box);},Math.max(0,${deadline}-Date.now()));
  })();`:'';
  const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow,noarchive"><title>'+escape(data.title||'Website demo')+' · Canvas demo</title><style>html,body{margin:0;width:100%;height:100%;font-family:system-ui,sans-serif;background:#f2f6f3;color:#254d40}iframe{display:block;border:0;width:100%;height:100%}.expired{box-sizing:border-box;display:flex;align-items:center;justify-content:center;min-height:100%;padding:32px;text-align:center}.expired div{max-width:440px}h1{font-size:30px}p{line-height:1.7}a{color:#215b4a}</style></head><body>'+(ready?'<iframe id="preview" title="'+escape(data.title)+' website preview" src="'+escape(source)+'" sandbox="allow-scripts allow-forms allow-same-origin" referrerpolicy="no-referrer"></iframe><script nonce="'+nonce+'">'+bridge+'</script>':'<main class="expired"><div><h1>'+(expired?'Demo expired':'Demo unavailable')+'</h1><p>'+message+'</p><a href="https://canvas.tervixa.in/#/workspace">Return to your Canvas workspace ↗</a></div></main>')+'</body></html>';
 const headers={'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store, max-age=0','CDN-Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow, noarchive','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Permissions-Policy':'camera=(), microphone=(), geolocation=(), payment=()','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-"+nonce+"'; frame-src "+(source?new URL(source).origin:"'none'")+"; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors https://canvas.tervixa.in https://tervixa-canvas.pages.dev https://*.tervixa-canvas.pages.dev http://localhost:4196 http://127.0.0.1:4196"};
 return new Response(html,{status:ready?200:expired?410:404,headers});
}

function aiFailure(error){
 if(['TimeoutError','AbortError'].includes(error?.name))return {code:'timeout',terminal:false};
 if(error?.code==='provider_timeout')return {code:'timeout',terminal:false};
 if(error?.aiReason)return {code:error.aiReason,terminal:false,blockProvider:error.aiReason==='connection'||error.aiBlockProvider===true};
 const message=String(error?.message||'').toLowerCase();
 if(/3036|daily free allocation|daily.*neuron|quota.*exceed/.test(message))return {code:'daily_allowance',terminal:false,blockProvider:true};
 if(error?.code==='generation_timeout')return {code:'timeout',terminal:true};
 if(/5035|paid plan/.test(message))return {code:'model_requires_payment',terminal:false};
 if(/5007|3042|no such model|invalid model|not found/.test(message))return {code:'model_unavailable',terminal:false};
 if(/3040|capacity|busy/.test(message))return {code:'capacity',terminal:false};
 if(/3023|account blocked|unauthorized|authentication/.test(message))return {code:'connection',terminal:false,blockProvider:true};
 if(error?.code==='incomplete_html')return {code:'incomplete_page',terminal:false};
 return {code:'provider_error',terminal:false};
}
function generatedPage(result){
 // Read only final message text. Provider reasoning fields are never delivered or stored.
 const output=result?.output?.filter(item=>item.type==='message').flatMap(item=>item.content||[]).filter(item=>item.type==='output_text').map(item=>item.text).join('');
 const content=result?.response??result?.choices?.[0]?.message?.content??result?.output_text??output;
 let html=(Array.isArray(content)?content.filter(x=>x.type==='text').map(x=>x.text).join(''):String(content||''))
  .replace(/<think\b[^>]*>[\s\S]*?<\/think>/gi,'').replace(/^\`\`\`(?:html)?\s*/i,'').replace(/\`\`\`\s*$/,'').trim();
 let reply='',changes=[];const handoff=/<!--CANVAS_REPLY\s+([\s\S]*?)\s*-->/.exec(html);
 if(handoff&&handoff[1].length<=7000){try{const message=JSON.parse(handoff[1]);reply=typeof message.reply==='string'?message.reply.slice(0,4000):'';changes=Array.isArray(message.changes)?message.changes.filter(x=>typeof x==='string').slice(0,6).map(x=>x.slice(0,240)):[];}catch{}}
 const first=html.search(/<!doctype\s+html|<html[\s>]/i);if(first>=0)html=html.slice(first);
 // Accept surrounding commentary, never manufacture missing closing markup.
 const end=html.toLowerCase().lastIndexOf('</html>');if(end>=0)html=html.slice(0,end+7).trim();
 if(!/<html[\s>]/i.test(html)||!/<body[\s>]/i.test(html)||!/<\/body>/i.test(html)||!/<\/html>$/i.test(html)||html.length<300||html.length>50000)
  throw Object.assign(new Error('Incomplete generated page'),{code:'incomplete_html'});
 return {html:html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi,'').replace(/<base\b[^>]*>/gi,''),reply,changes};
}
async function createAiDraft(env,start,prompt,preference='auto',progress=async()=>{},token){
 const messages=generationMessages({brief:start.brief,html:start.html},prompt);
 const deadline=Date.now()+generationDeadlineMs;let last,attempts=0;
 const route=aiModelRoute(preference,start.ai_models),blocked=new Set();
 for(const model of route){
  const provider=model.provider||'cloudflare';if(blocked.has(provider)||attempts>=3)continue;
  if(provider==='cloudflare'&&!env.AI){blocked.add(provider);last=Object.assign(new Error('AI generation unavailable'),{aiReason:'connection'});await progress({phase:'fallback',model:model.key,message:'The Cloudflare AI connection is unavailable. Trying another connected provider.'});continue;}
  let prepared=modelMessages(model,messages),maxTokens;
  if(provider==='groq'){
   prepared=[{...messages[0],content:messages[0].content+'\nFor this bounded free request, keep the complete HTML concise and under 12000 characters. Prioritise the requested design and close every element.'},messages[1]];
   const inputBudget=Math.ceil(new TextEncoder().encode(prepared.map(message=>message.content).join('\n')).length/3)+100;
   maxTokens=Math.min(model.maxOutputTokens,model.freeTokenBudget-inputBudget);
   if(maxTokens<2800){await progress({phase:'fallback',model:model.key,message:'This draft exceeds '+model.name+'’s free request budget. Keeping the full website and using the next connected model.'});continue;}
  }
  if(Date.now()>deadline-5000)throw Object.assign(new Error('Generation deadline'),{code:'generation_timeout'});
  let timer;
  try{
   await progress({phase:'model',model:model.key,message:(attempts?'Trying fallback: ':'Using ')+model.name+'.',attempt:attempts+1});
   await progress({phase:'generating',model:model.key,message:'Generating the website and a summary of its changes. Larger drafts can take longer.'});
   const remaining=deadline-Date.now();if(remaining<5000)throw Object.assign(new Error('Generation deadline'),{code:'generation_timeout'});
   attempts++;
   const modelBudget=Math.min(modelTimeoutMs(model),remaining-3000);
   const request=['groq','openrouter','gemini'].includes(provider)?backend(env,provider+'_generate',{job_id:start.job.id,model:model.key,messages:prepared,max_completion_tokens:provider==='groq'?maxTokens:model.maxOutputTokens,timeout_ms:modelBudget},token,Math.min(modelBudget+4000,remaining)):env.AI.run(model.id,{messages,...model.parameters,stream:false});
   const result=await Promise.race([request,
    new Promise((_,reject)=>{timer=setTimeout(()=>reject(Object.assign(new Error('Generation deadline'),{code:modelBudget<remaining-3000?'provider_timeout':'generation_timeout'})),modelBudget);})]);
   await progress({phase:'validating',model:model.key,message:'Checking the returned document and removing executable code.'});
   return {...generatedPage(result),model:model.name,modelKey:model.key,usage:normaliseAiUsage(result.canvas_usage||result,provider)};
  }catch(error){
   const failure=aiFailure(error);
   // Diagnostics contain no prompts, generated code, account identifiers or credentials.
   console.warn(JSON.stringify({event:'canvas_ai_model_failure',provider,model:model.id,reason:failure.code}));
   last=Object.assign(new Error('AI generation unavailable'),{aiReason:failure.code});
   if(failure.terminal)throw last;
   if(failure.blockProvider)blocked.add(provider);
   if(attempts<3)await progress({phase:'fallback',model:model.key,message:failure.code==='incomplete_page'?model.name+' returned an incomplete page. Trying the next available model.':failure.code==='rate_limit'?model.name+' reached its current free limit. Trying the next available model.':model.name+' could not finish this request. Trying the next available model.'});
  }finally{clearTimeout(timer);}
 }
 throw last||Object.assign(new Error('AI generation unavailable'),{aiReason:'provider_error'});
}
function generationMessage(reason){
 if(reason==='daily_allowance')return 'The available free AI allowance is used for today. Cloudflare resets at 5:30 AM IST; other providers have their own limits.';
 if(reason==='rate_limit')return 'The available AI models are at their current free limits. Please try again later.';
 if(reason==='context_limit')return 'This draft exceeds the available free request budget. Contact Hritvik to continue the website.';
 if(reason==='timeout')return 'The AI took too long to finish this draft. Please try again later.';
 if(reason==='connection')return 'The AI connection needs attention. Please contact Hritvik.';
 if(reason==='incomplete_page')return 'The AI could not finish a complete page. Try a simpler brief or contact Hritvik.';
 return 'The free AI models are temporarily unavailable. Please try again later or contact Hritvik.';
}

async function runGeneration(env,start,body,preference,token,send=()=>{}){
 const activity=[];
 const progress=async event=>{
  const update={...event,at:new Date().toISOString()};activity.push(update);send({type:'progress',...update});
  // Keep a recoverable activity trail even if the browser is closed. This is best effort.
  try{await backend(env,'generation_progress',{job_id:start.job.id,activity:activity.slice(-20)},token,5000);}catch{}
 };
 await progress({phase:'preparing',message:'Up to '+creditText(start.job.ai_reserved_credits||start.job.cost)+' credits reserved. Preparing your website; unused credits return after completion.'});
 try{
  const draft=await createAiDraft(env,start,body.prompt,start.job.ai_requested_model||preference,progress,token);
  await progress({phase:'saving',model:draft.modelKey,message:'Saving your website, reply and version history.'});
  const complete={phase:'completed',model:draft.modelKey,message:'Draft saved. Review it in Preview or Code.',at:new Date().toISOString()};
  const saved=await backend(env,'complete_generation',{job_id:start.job.id,html:draft.html,model:draft.modelKey,reply:draft.reply,changes:draft.changes,usage:draft.usage,activity:[...activity,complete].slice(-20)},token,25000);
  if(saved.state==='failed')throw new Error('This request has already been refunded.');
  send({type:'progress',...complete,message:'Draft saved · '+creditText(saved.cost??start.job.cost)+' credits used. Unused reserved credits returned.'});
  return {status:200,data:{saved:true,model:draft.model,reply:draft.reply,changes:draft.changes,cost:saved.cost,usage:saved.usage}};
 }catch(error){
  let resolution;const reason=error.aiReason||aiFailure(error).code;
  const failed={phase:'failed',message:generationMessage(reason),at:new Date().toISOString()};
  // An interrupted completion may have committed already. Reconcile before claiming a refund.
  for(let attempt=0;attempt<2&&!resolution;attempt++){
   try{resolution=await backend(env,'failed_generation',{job_id:start.job.id,activity:[...activity,failed].slice(-20)},token,20000);}catch{}
  }
  if(resolution?.state==='completed')return {status:200,data:{saved:true}};
  if(!resolution)return {status:202,data:{pending:true,message:'The request status is being reconciled. Refresh history before starting another generation.'}};
  send({type:'progress',...failed});
  return {status:503,data:{error:generationMessage(reason)+' Your credits have been returned.',reason}};
 }
}
function generationStream(context,run){
 const encoder=new TextEncoder();let closed=false,heartbeat;
 const stream=new ReadableStream({
  start(controller){
   const send=data=>{if(!closed){try{controller.enqueue(encoder.encode('data: '+JSON.stringify(data)+'\n\n'));}catch{closed=true;}}};
   heartbeat=setInterval(()=>{if(!closed){try{controller.enqueue(encoder.encode(': keep-alive\n\n'));}catch{closed=true;}}},15000);
   const task=(async()=>{try{const result=await run(send);send({type:'result',status:result.status,...result.data});}catch{send({type:'result',status:202,pending:true,message:'The connection was interrupted. Check request history before sending another request.'});}finally{clearInterval(heartbeat);if(!closed){closed=true;try{controller.close();}catch{}}}})();
   context.waitUntil(task);
  },
  cancel(){closed=true;clearInterval(heartbeat);}
 });
 return new Response(stream,{headers:{'Content-Type':'text/event-stream; charset=utf-8','Cache-Control':'no-store, no-transform','X-Content-Type-Options':'nosniff'}});
}

export default {async fetch(request,env,context){
 const u=new URL(request.url);const platform=env.CANVAS_PLATFORM==='1'||['canvas.tervixa.in','tervixa-canvas.pages.dev','127.0.0.1','localhost'].includes(u.hostname)||u.hostname.endsWith('.tervixa-canvas.pages.dev');
 const configured=env.SUPABASE_URL&&env.SUPABASE_PUBLISHABLE_KEY;
 try{
  // Owner-authored permanent price examples are separate from expiring client uploads.
  if(platform&&(/^\/demo\/?$/.test(u.pathname)||/^\/demo\/[1-9](?:\/?$|\/site(?:\/|$))/.test(u.pathname))){
   const showcase=await priceDemoResponse(request,env);
   if(showcase){const response=securePage(showcase,u.pathname);return request.method==='HEAD'?new Response(null,{status:response.status,headers:response.headers}):response;}
  }
  if(platform&&u.pathname.startsWith('/demo/')){
   if(!['GET','HEAD'].includes(request.method))return json({error:'Use GET'},405);
   if(!configured)return demoPage({status:'missing'});
   const path=u.pathname.replace(/\/$/,'');
   if(!/^\/demo\/[a-z0-9][a-z0-9-]{0,79}\/[a-z0-9][a-z0-9-]{0,79}$/.test(path))return demoPage({status:'missing'});
   const data=await backend(env,'demo_lookup',{path,review:u.searchParams.get('review')||''});
   if(data.status==='ready'&&u.searchParams.has('page')){
    const source=new URL(data.url),relative=u.searchParams.get('page');
    const selected=new URL(relative,source);
    if(selected.origin===source.origin&&!selected.username&&!selected.password)data.url=selected.href;
   }
   const page=demoPage(data);
   return request.method==='HEAD'?new Response(null,{status:page.status,headers:page.headers}):page;
  }
  if(!platform||u.pathname.startsWith('/s/')){
   if(!configured)return new Response('This website is not published yet.',{status:503});
   return await cached(request,context,60,async()=>{const data=await backend(env,'public_site',platform?{slug:u.pathname.slice(3).split('/')[0]}:{hostname:u.hostname});
    if(data.url&&!data.html)return Response.redirect(data.url,302);
    return new Response(data.html,{headers:{'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"sandbox allow-popups allow-top-navigation-by-user-activation; default-src 'none'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src https: data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}});
   });
  }
  if(u.pathname==='/api/health'){
   if(request.method!=='GET')return json({error:'Use GET'},405);
   return await cached(request,context,300,async()=>{try{if(!configured||!env.CANVAS_WORKER_SECRET)throw new Error('Not configured');const data=await backend(env,'health');return json({status:'operational',database:data.database===true,checked_at:data.checked_at});}catch{return json({status:'unavailable',database:false,checked_at:new Date().toISOString()},503);}});
  }
  if(u.pathname==='/api/status'){
   if(request.method!=='GET')return json({error:'Use GET'},405);
   return await cached(request,context,300,async()=>{const data=env.CANVAS_STATUS?await env.CANVAS_STATUS.get('report',{type:'json',cacheTtl:300}):null;return json(data||{checked_at:null,services:[],incidents:[],state:'pending'});});
  }
  if(u.pathname==='/api/config')return json({url:env.SUPABASE_URL||'',key:env.SUPABASE_PUBLISHABLE_KEY||''});
   if(u.pathname==='/api/drive/callback'){
    if(request.method!=='GET')return json({error:'Use GET'},405);
    const result=new URL('https://canvas.tervixa.in/');let fragment='/settings?';
    try{await backend(env,'drive_oauth_callback',{code:u.searchParams.get('code'),state:u.searchParams.get('state'),error:u.searchParams.get('error')},undefined,60000);fragment+='drive=connected';}
    catch(e){fragment+='drive_error='+encodeURIComponent(String(e.message||'Connection could not finish.').slice(0,250));}
    result.hash=fragment;return new Response(null,{status:303,headers:{Location:result.href,'Cache-Control':'no-store','Referrer-Policy':'no-referrer'}});
   }
   const driveFile=/^\/api\/drive\/file\/([a-f0-9-]{36})$/.exec(u.pathname);
   if(driveFile){
    if(request.method!=='GET')return json({error:'Use GET'},405);
    const ticket=u.searchParams.get('ticket')||'';if(!/^[a-f0-9-]{72}$/.test(ticket))return json({error:'Sign in and click Download to access this file.'},403);
    const preview=u.searchParams.get('preview')==='1',owner_save=u.searchParams.get('owner_save')==='1';
    const permit=await backend(env,'drive_delivery',{id:driveFile[1],ticket,preview,owner_save});
    const range=request.headers.get('Range');if(range&&!/^bytes=(?:\d+-\d*|-\d+)$/.test(range))return json({error:'Invalid download range.'},416);
    // Never buffer a customer's file or expose the owner's Drive access token.
    const upstream=await fetch(permit.url,{headers:{Authorization:permit.authorization,...(range?{Range:range}:{})},redirect:'error'});
    if(!upstream.ok){await upstream.body?.cancel();return json({error:'The file is unavailable in Drive. Ask the sender to send it again.'},upstream.status===404?410:503);}
    const headers=new Headers({'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; sandbox; frame-ancestors 'none'",'Content-Type':permit.mime_type,'Content-Disposition':(preview?'inline':'attachment')+"; filename*=UTF-8''"+encodeURIComponent(permit.name),'Accept-Ranges':'bytes'});
    for(const name of ['Content-Length','Content-Range'])if(upstream.headers.has(name))headers.set(name,upstream.headers.get(name));
    return new Response(upstream.body,{status:upstream.status,headers});
   }
 if(u.pathname==='/api/generate'){
 if(request.method!=='POST')return json({error:'Use POST'},405);if(!configured||!env.CANVAS_WORKER_SECRET)return json({error:'The AI workspace is being connected. No credits have been used.'},503);const origin=request.headers.get('Origin');if(origin&&origin!==u.origin)return json({error:'Origin not permitted'},403);const raw=await limitedText(request,14000);let body;try{body=JSON.parse(raw);}catch{return json({error:'This request could not be read. No credits have been used.'},400);}if(!body||typeof body!=='object'||Array.isArray(body))return json({error:'This request could not be read. No credits have been used.'},400);if(typeof body.prompt!=='string'||!body.prompt.trim()||body.prompt.length>3000)return json({error:'Describe the website or edit in 3,000 characters or fewer.'},400);const token=request.headers.get('Authorization');if(!token)return json({error:'Please sign in.'},401);

 const preference=body.model??'auto';
 if(!validAiModel(preference))return json({error:'Choose a model from the Canvas model selector.'},400);
 if(!env.AI){const options=await backend(env,'ai_provider_options',{},token);if(!options.models?.some(key=>['groq-','or-','gemini-'].some(prefix=>key.startsWith(prefix))))return json({error:'The AI connection needs attention. No credits have been used.'},503);}
 const start=await backend(env,'start_generation',{project_id:body.project_id,request_id:body.request_id,prompt:body.prompt,model:preference,max_credits:body.max_credits},token);
 if(start.job.state==='completed')return json({saved:true});
 if(start.job.already_exists&&start.job.state==='pending')return json({pending:true},202);
 if(start.job.state==='failed')return json({error:'This attempt has been refunded. Please start a fresh request.'},400);
 if(request.headers.get('Accept')?.includes('text/event-stream'))return generationStream(context,send=>runGeneration(env,start,body,preference,token,send));
 const result=await runGeneration(env,start,body,preference,token);return json(result.data,result.status);

 }

  return securePage(await env.ASSETS.fetch(request),u.pathname);
 }catch(e){return u.pathname.startsWith('/api/')?json({error:e.message},e.status||500):new Response(e.message||'Website not found',{status:e.status||404,headers:{'Content-Type':'text/plain','Cache-Control':'no-store'}});}
}};
