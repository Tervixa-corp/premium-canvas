import {blake3} from 'npm:@noble/hashes@2.0.1/blake3.js';

const HOST='https://canvas.tervixa.in', DEMOS='tervixa-canvas-demos';
const FILE_LIMIT=10*1024*1024, TOTAL_LIMIT=100*1024*1024;
const encoder=new TextEncoder();
async function reviewAddress(secret:string,actor:string,d:any){
 if(!secret||!d?.id||!d?.url)return null;
 const expiry=Math.min(new Date(d.expires_at).getTime(),Date.now()+30*60000);
 if(!Number.isFinite(expiry)||expiry<=Date.now())return null;
 const path=new URL(d.url).pathname;
 const body=[d.id,actor,expiry].join('.');
 const key=await crypto.subtle.importKey('raw',encoder.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const signature=Array.from(new Uint8Array(await crypto.subtle.sign('HMAC',key,encoder.encode('demo_review|'+path+'|'+body)))).map(x=>x.toString(16).padStart(2,'0')).join('');
 return d.url+'?review='+body+'.'+signature;
}
function fail(message:string,status=400):never{throw Object.assign(new Error(message),{status});}
export async function demoData(db:any,actor:string|null,action:string,data:any={}){
 const r=await db.rpc('canvas_demo_data',{p_actor:actor,p_action:action,p_data:data});
 if(r.error)fail(r.error.message);return r.data;
}
function slug(name:string,fallback:string){return String(name||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,60).replace(/-$/,'')||fallback;}
function filePath(value:any){
 const p=String(value||'');
 if(!p||p.length>300||p.startsWith('/')||/[\\\x00-\x1f\x7f?#]/.test(p)||p.split('/').some(x=>!x||x==='.'||x==='..'||x.startsWith('.')))
  fail('The folder contains an invalid website path.');
 if(p.split('/').some(x=>/^(?:node_modules|src|functions|api|output|coverage|__macosx)$/i.test(x))||
  /(?:^|\/)(?:package(?:-lock)?\.json|yarn\.lock|pnpm-lock\.yaml|bun\.lockb?|wrangler\.[^/]+|_worker\.js|_headers|_redirects|_routes\.json|readme(?:\.[^/]+)?|license(?:\.[^/]+)?|server\.[^/]+|vite\.config\.[^/]+|tsconfig[^/]*\.json)$/i.test(p)||
  /\.(?:env|pem|key|p12|pfx|sql|sqlite3?|db|bak|log|map|ts|tsx|jsx|py|php|sh|ps1|bat|cmd|exe|dll)$/i.test(p))
  fail('Only ready-to-view website files can be included in a demo.');
 return p;
}
function mime(path:string){
 const ext=path.split('.').pop()!.toLowerCase();
 const types:any={html:'text/html; charset=utf-8',htm:'text/html; charset=utf-8',css:'text/css; charset=utf-8',js:'application/javascript',mjs:'application/javascript',json:'application/json',svg:'image/svg+xml',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',avif:'image/avif',gif:'image/gif',ico:'image/x-icon',woff:'font/woff',woff2:'font/woff2',ttf:'font/ttf',otf:'font/otf',mp4:'video/mp4',webm:'video/webm',mp3:'audio/mpeg',ogg:'audio/ogg',wav:'audio/wav',pdf:'application/pdf',txt:'text/plain; charset=utf-8',csv:'text/csv; charset=utf-8',xml:'application/xml',webmanifest:'application/manifest+json',wasm:'application/wasm'};
 return types[ext]||'application/octet-stream';
}
function branch(id:string){return 'demo-'+id.replace(/-/g,'');}
function previewURL(input:any){
 const u=new URL(String(input||''));
 if(u.protocol!=='https:'||!u.hostname.endsWith('.'+DEMOS+'.pages.dev')||u.username||u.password||u.pathname!=='/')fail('Cloudflare returned an unexpected demo address.',502);
 return u.href;
}
async function uploadToken(c:any,d:any){
 if(d.upload_token){const token=await c.open(d.upload_token);try{const claims=JSON.parse(atob(token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));if(claims.exp*1000>Date.now()+60000)return token;}catch{}}
 const accountToken=await c.secret(c.config,'cloudflare_token');
 if(!accountToken)fail('Save the Cloudflare publishing connection in Studio settings first.');
 const result=await c.cf(accountToken,`/accounts/${c.account}/pages/projects/${DEMOS}/upload-token`);
 if(!result?.jwt)fail('Cloudflare could not open the folder upload.',502);
 await demoData(c.db,c.user.id,'token',{id:d.id,token:await c.seal(result.jwt)});return result.jwt;
}
async function assetRequest(token:string,path:string,body:any){
 const response=await fetch('https://api.cloudflare.com/client/v4'+path,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(45000)});
 const result=await response.json();
 if(!response.ok||result.success!==true)fail(result.errors?.[0]?.message||'Cloudflare could not upload this website file. Please try again.',502);
 return result.result;
}
// Runs before ASSETS on every path, including images and scripts. No Canvas secrets are bound here.
function expiryWorker(expires:number){
 const bridge=`(()=>{
  if(window.parent===window)return;
  const allowed=value=>{try{const u=new URL(value);return (u.protocol==='https:'&&(u.hostname==='canvas.tervixa.in'||u.hostname==='tervixa-canvas.pages.dev'||u.hostname.endsWith('.tervixa-canvas.pages.dev')))||(['localhost','127.0.0.1'].includes(u.hostname)&&u.port==='4196'&&u.protocol==='http:');}catch{return false;}};
  let target='https://canvas.tervixa.in';
  const report=()=>window.parent.postMessage({type:'canvas-demo-navigation',url:location.href,title:document.title,home:location.origin+'/'},target);
  window.addEventListener('message',event=>{if(event.source!==window.parent||!allowed(event.origin)||event.data?.type!=='canvas-demo-command')return;target=event.origin;const action=event.data.action;
   if(action==='connect')report();
   else if(action==='reload')location.reload();
   else if(action==='navigate'){try{const u=new URL(event.data.url);if(u.origin===location.origin&&u.protocol==='https:')location.assign(u.href);}catch{}}
  });
  for(const method of ['pushState','replaceState']){const original=history[method];history[method]=function(...args){const result=original.apply(this,args);report();return result;};}
  window.addEventListener('popstate',report);window.addEventListener('hashchange',report);window.addEventListener('DOMContentLoaded',report);report();
 })();`;
 return `const deadline=${expires};const bridge=${JSON.stringify('<script>'+bridge+'</script>')};
export default {async fetch(request,env){
 const headers={'Cache-Control':'no-store, max-age=0','CDN-Cache-Control':'no-store','Cloudflare-CDN-Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow, noarchive','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"frame-ancestors 'self' https://canvas.tervixa.in https://tervixa-canvas.pages.dev https://*.tervixa-canvas.pages.dev http://127.0.0.1:4196 http://localhost:4196; object-src 'none'; base-uri 'self'; worker-src 'none'",'Permissions-Policy':'camera=(), microphone=(), geolocation=(), payment=()'};
 if(Date.now()>=deadline)return new Response('This 24-hour demo has expired. Ask Hritvik for a fresh preview.',{status:410,headers:{...headers,'Content-Type':'text/plain; charset=utf-8'}});
 if(!['GET','HEAD'].includes(request.method))return new Response('This preview only serves website files.',{status:405,headers});
 const source=await env.ASSETS.fetch(new Request(request,{redirect:'manual'}));
 const response=new Response(source.body,{status:source.status,headers:source.headers});
 response.headers.delete('X-Frame-Options');response.headers.delete('ETag');response.headers.delete('Last-Modified');
 for(const [name,value] of Object.entries(headers))response.headers.set(name,value);
  if(request.method==='GET'&&response.ok&&response.headers.get('Content-Type')?.includes('text/html')){
   response.headers.delete('Content-Length');
   return new HTMLRewriter().on('head',{element(element){element.prepend(bridge,{html:true});}}).transform(response);
  }
  return response;
}};`;}
async function createDeployment(c:any,d:any){
 const token=await c.secret(c.config,'cloudflare_token');if(!token)fail('Save the Cloudflare publishing connection first.');
 const form=new FormData();form.set('manifest',JSON.stringify(Object.fromEntries(Object.entries(d.uploaded_files).map(([p,h])=>['/'+p,h]))));
 form.set('branch',branch(d.id));form.set('commit_hash',d.id.replace(/-/g,''));form.set('commit_message','Canvas 24-hour demo '+d.id);form.set('commit_dirty','false');
 form.set('_worker.js',new Blob([expiryWorker(new Date(d.expires_at).getTime())],{type:'application/javascript+module'}),'_worker.js');
 form.set('_routes.json',new Blob([JSON.stringify({version:1,include:['/*'],exclude:[]})],{type:'application/json'}),'_routes.json');
 const response=await fetch(`https://api.cloudflare.com/client/v4/accounts/${c.account}/pages/projects/${DEMOS}/deployments`,{method:'POST',headers:{Authorization:'Bearer '+token},body:form,signal:AbortSignal.timeout(45000)});
 const result=await response.json();
 if(!response.ok||result.success!==true){await demoData(c.db,c.user.id,'fail',{id:d.id,error:result.errors?.[0]?.message||'Deployment refused'});fail(result.errors?.[0]?.message||'Cloudflare could not create this demo.',502);}
 const deployment=result.result;
 if(deployment.environment!=='preview')fail('Cloudflare returned a production deployment for a temporary demo.',502);
 const address=previewURL(deployment.url);
 await demoData(c.db,c.user.id,'deployed',{id:d.id,deployment_id:deployment.id,url:address});
 return deployment;
}
async function status(c:any,d:any){
 if(d.expires_at&&new Date(d.expires_at).getTime()<=Date.now())return {state:'expired',error:'This 24-hour demo has expired. Select the website folder to create a fresh preview.'};
 if(['review','ready'].includes(d.state))return {id:d.id,state:d.state,shared:d.state==='ready',url:HOST+d.path,review_url:d.state==='review'?await reviewAddress(c.config.worker_secret?.secret,c.user.id,{...d,url:HOST+d.path}):null,preview_url:d.preview_url,expires_at:d.expires_at,version_id:d.version_id};
 if(d.state!=='deploying')return {state:d.state,error:d.error||'Select the website folder again to create a new demo.'};
 const token=await c.secret(c.config,'cloudflare_token');if(!token)fail('The publishing connection is unavailable.');
 let deployment;
 if(d.deployment_id)deployment=await c.cf(token,`/accounts/${c.account}/pages/projects/${DEMOS}/deployments/${d.deployment_id}`);
 else{
  // A timeout after POST may still have created the deployment. Recover it; never blindly submit a second POST.
  const list=await c.cf(token,`/accounts/${c.account}/pages/projects/${DEMOS}/deployments?env=preview&per_page=50`);
  deployment=list.find((item:any)=>item.deployment_trigger?.metadata?.branch===branch(d.id));
  if(deployment){const address=previewURL(deployment.url);await demoData(c.db,c.user.id,'deployed',{id:d.id,deployment_id:deployment.id,url:address});}
 }
 if(!deployment){if(Date.now()>new Date(d.expires_at).getTime()-24*3600000+10*60000){await demoData(c.db,c.user.id,'fail',{id:d.id,error:'Cloudflare did not return a deployment. Select the folder again.'});return {state:'failed',error:'Cloudflare did not return a deployment. Select the folder again.'};}return {state:'deploying'};}
 if(deployment.environment!=='preview'||deployment.deployment_trigger?.metadata?.branch!==branch(d.id))fail('The deployment does not belong to this demo.',502);
 if(deployment.latest_stage?.name==='deploy'&&deployment.latest_stage?.status==='success'){
  const prepared=await demoData(c.db,c.user.id,'ready',{id:d.id});
  return {...prepared,review_url:prepared.state==='review'?await reviewAddress(c.config.worker_secret?.secret,c.user.id,prepared):null};
 }
 if(['failure','canceled'].includes(deployment.latest_stage?.status)){const message='Cloudflare could not prepare this demo. Your previous demo has been kept. Select the folder and try again.';await demoData(c.db,c.user.id,'fail',{id:d.id,error:message});return {state:'failed',error:message};}
 return {state:'deploying'};
}
export async function decorateDemos(db:any,projects:any[],versions:any[],adminActor:string|null=null,reviewSecret:string=''){
 const ids=[...new Set(versions.map(v=>v.demo_upload_id).filter(Boolean))];
 const metadata=ids.length?await demoData(db,null,'metadata',{ids}):[];
 for(const version of versions){const d=metadata.find((x:any)=>x.id===version.demo_upload_id);if(d){version.demo_expires_at=d.expires_at;version.demo_expired=d.state!=='ready'||new Date(d.expires_at).getTime()<=Date.now();}}
 for(const project of projects){const v=versions.find(v=>v.id===project.latest_version_id);if(v?.demo_upload_id){project.demo_upload_id=v.demo_upload_id;project.demo_expires_at=v.demo_expires_at;project.demo_expired=v.demo_expired;}}
 if(adminActor&&projects.length){const reviews=await demoData(db,adminActor,'reviews',{project_ids:projects.map(p=>p.id)});for(const project of projects){const pending=reviews.find((x:any)=>x.project_id===project.id);project.demo_review=pending?.review?{...pending.review,review_url:await reviewAddress(reviewSecret,adminActor,pending.review)}:null;project.demo_preparing=pending?.preparing||null;}}
}
export async function currentDemo(db:any,id:string){
 const r=await db.from('canvas_versions').select('demo_upload_id').eq('id',id).single();if(r.error)fail('The demo version is unavailable.');
 if(!r.data.demo_upload_id)return null;
 const [d]=await demoData(db,null,'metadata',{ids:[r.data.demo_upload_id]});
 if(!d||d.state!=='ready'||new Date(d.expires_at).getTime()<=Date.now())fail('This 24-hour demo has expired. Ask Hritvik for a fresh preview.');
 return r.data.demo_upload_id;
}
export async function handleFolderDemos(c:any){
 const {action,data,db,user,respond}=c;
 if(!['demo_begin','demo_file','demo_finish','demo_status','demo_cancel','demo_share'].includes(action))return null;
 c.requireAdmin();
 if(action==='demo_begin'){
  const p=await c.projectFor(data.project_id,user.id,true);
  const customer=await db.from('canvas_profiles').select('full_name').eq('id',p.user_id).single();if(customer.error)fail('The customer could not be loaded.');
  const source=data.files;if(!source||typeof source!=='object'||Array.isArray(source))fail('Select a website folder.');
  const files:any={};let bytes=0;
  const entries=Object.entries(source);if(entries.length>5000)fail('A demo can include up to 5,000 website files.');
  for(const [path,value] of entries){filePath(path);const size=Number((value as any)?.size);if(!Number.isSafeInteger(size)||size<0||size>FILE_LIMIT)fail('Each demo file must be 10 MB or smaller.');bytes+=size;files[path]={size};}
  if(bytes>TOTAL_LIMIT)fail('Keep the ready-to-view website folder within 100 MB.');
  if(!Object.hasOwn(files,'index.html')||files['index.html'].size===0)fail('The website folder needs a non-empty index.html.');
  const path='/demo/'+slug(customer.data.full_name,'customer-'+p.user_id.slice(0,8))+'/'+slug(p.title,'project-'+p.id.slice(0,8));
  const d=await demoData(db,user.id,'begin',{project_id:p.id,request_id:data.request_id,path,files});
  return respond({id:d.id,state:d.state,files:entries.length,bytes});
 }
 const d=await demoData(db,user.id,'get',{id:data.id});
 if(action==='demo_share')return respond(await demoData(db,user.id,'share',{id:d.id}));
 if(action==='demo_cancel'){await demoData(db,user.id,'cancel',{id:d.id});return respond({cancelled:true});}
 if(action==='demo_status')return respond(await status(c,d));
 if(action==='demo_file'){
  const path=filePath(data.path),expected=d.expected_files?.[path];
  if(d.state!=='uploading'||new Date(d.upload_until).getTime()<=Date.now())fail('Select the website folder again to start a fresh upload.');
  const value=String(data.content||'');if(!expected||value.length>Math.ceil(FILE_LIMIT/3)*4||value.length%4||/[^A-Za-z0-9+/=]/.test(value))fail('This file is too large or is not in the selected folder.');
  let size;try{size=atob(value).length;}catch{fail('This website file could not be read. Select the folder again.');}
  if(size!==expected.size)fail('A selected file changed while uploading. Select the folder again.');
  const basename=path.split('/').pop()!,extension=basename.includes('.')?basename.slice(basename.lastIndexOf('.')+1):'';
  // Same hash format as Cloudflare's official Pages uploader.
  const hash=Array.from(blake3(encoder.encode(value+extension))).map(x=>x.toString(16).padStart(2,'0')).join('').slice(0,32);
  if(d.uploaded_files[path]===hash)return respond({uploaded:true});
  let jwt=await uploadToken(c,d);let missing;
  try{missing=await assetRequest(jwt,'/pages/assets/check-missing',{hashes:[hash]});}
  catch(e){if(d.upload_token){d.upload_token=null;jwt=await uploadToken(c,d);missing=await assetRequest(jwt,'/pages/assets/check-missing',{hashes:[hash]});}else throw e;}
 if(!Array.isArray(missing))fail('Cloudflare did not confirm the website file upload.',502);
 if(missing.includes(hash))await assetRequest(jwt,'/pages/assets/upload',[{key:hash,value,metadata:{contentType:mime(path)},base64:true}]);
  await demoData(db,user.id,'file',{id:d.id,path,hash,size});return respond({uploaded:true});
 }
 if(action==='demo_finish'){
  if(d.state==='uploading'){
   // Refresh cached asset references before publishing, as the official uploader does.
   try{await assetRequest(await uploadToken(c,d),'/pages/assets/upsert-hashes',{hashes:[...new Set(Object.values(d.uploaded_files))]});}catch{/* The deployment manifest also references each uploaded asset. */}
  }
  const claimed=await demoData(db,user.id,'claim',{id:d.id});
  if(claimed.claimed){
   // Keep uncertain POST outcomes recoverable through demo_status.
   try{await createDeployment(c,claimed);}catch(e){const after=await demoData(db,user.id,'get',{id:d.id});if(after.state==='failed')throw e;return respond({state:'deploying',checking:true});}
  }
  return respond(await status(c,await demoData(db,user.id,'get',{id:d.id})));
 }
 return null;
}
export async function handleDemoInternal(c:any){
 if(c.action==='demo_lookup'){
  if(!c.config.worker_secret?.secret||!c.same(c.req.headers.get('x-canvas-worker')||'',c.config.worker_secret.secret))fail('Worker authentication required',403);
  if(c.data.review){
   const ticket=String(c.data.review),path=String(c.data.path||'');
   const parts=/^([a-f0-9-]{36})\.([a-f0-9-]{36})\.(\d{13})\.([a-f0-9]{64})$/.exec(ticket);
   if(!parts)fail('Open the owner review from your project workspace.',403);
   const [,id,actor,expiry,signature]=parts;
   if(Number(expiry)<=Date.now()||Number(expiry)>Date.now()+31*60000||!c.same(signature,await c.mac(c.config.worker_secret.secret,'demo_review|'+path+'|'+[id,actor,expiry].join('.'))))fail('This owner review link has expired. Open a fresh link from your project workspace.',403);
   const d=await demoData(c.db,actor,'get',{id});
   if(d.path!==path||!['review','ready'].includes(d.state)||new Date(d.expires_at).getTime()<=Date.now())return c.respond({status:'expired'});
   const p=await c.projectFor(d.project_id,actor,true);
   return c.respond({status:'ready',title:p.title,url:previewURL(d.preview_url),expires_at:d.expires_at});
  }
  return c.respond(await demoData(c.db,null,'lookup',{path:String(c.data.path||'').slice(0,180)}));
 }
 if(c.action!=='demo_cleanup')return null;
 const secret=c.config.worker_secret?.secret,id=String(c.data.cleanup_id||''),expiry=Number(c.data.cleanup_expires_ms);
 if(!secret||!/^[a-f0-9-]{36}$/.test(id)||!Number.isSafeInteger(expiry)||expiry<=Date.now()||expiry>Date.now()+180000||!c.same(c.req.headers.get('x-canvas-cleanup')||'',await c.mac(secret,'demo_cleanup|'+id+'|'+expiry)))fail('Cleanup authentication required',403);
 await demoData(c.db,null,'cleanup_consume',{id});
 const token=await c.secret(c.config,'cloudflare_token');if(!token)fail('The publishing connection is unavailable.',503);
 const jobs=await demoData(c.db,null,'cleanup_list');let removed=0,pending=0;
 await Promise.all(jobs.map(async(d:any)=>{try{
  let deployment;
  if(d.deployment_id){try{deployment=await c.cf(token,`/accounts/${c.account}/pages/projects/${DEMOS}/deployments/${d.deployment_id}`);}catch(e){if((e as any).status!==404)throw e;}}
  else{const list=await c.cf(token,`/accounts/${c.account}/pages/projects/${DEMOS}/deployments?env=preview&per_page=100`);deployment=list.find((item:any)=>item.deployment_trigger?.metadata?.branch===branch(d.id));}
  if(deployment){if(deployment.environment!=='preview'||deployment.deployment_trigger?.metadata?.branch!==branch(d.id))throw new Error('Unrelated deployment');await c.cf(token,`/accounts/${c.account}/pages/projects/${DEMOS}/deployments/${deployment.id}?force=true`,'DELETE');}
  await demoData(c.db,null,'cleaned',{id:d.id});removed++;
 }catch{pending++;}}));
 await c.tx(null,'runtime_set',{key:'demo_cleanup_status',value:{checked_at:new Date().toISOString(),removed,pending}});
 return c.respond({removed,pending});
}
