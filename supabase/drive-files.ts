// OAuth tokens stay in private encrypted settings. Upload URLs grant access to
// one file only; download tokens are checked by the Worker before streaming.
export const DRIVE_CALLBACK='https://canvas.tervixa.in/api/drive/callback';
const SCOPE='https://www.googleapis.com/auth/drive.file';
const MAX_FILE=1073741824,SHARED_LIMIT=107374182400,RETENTION=7;
const fail=(message:string,status=400):never=>{throw Object.assign(new Error(message),{status});};
function check(r:any){if(r.error)fail(r.error.message);return r.data;}
async function hash(value:string){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)))).map(v=>v.toString(16).padStart(2,'0')).join('');}
function safeName(value:any,max=110){let n=String(value||'Untitled').replace(/[<>:"/\\|?*\x00-\x1f\x7f]/g,'_').trim().slice(0,max).replace(/[. ]+$/,'')||'Untitled';if(/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(n))n='_'+n;return n;}
function cleanId(value:any){if(!/^[a-zA-Z0-9_-]{10,200}$/.test(value||''))fail('The Drive file reference is invalid.');return String(value);}
const cachedTokens=new Map<string,{token:string;until:number}>();
async function access(ctx:any){
 const {config,open}=ctx;if(!config.drive_client_id||!config.drive_client_secret||!config.drive_refresh_token)fail('Google Drive is awaiting the owner’s authorization. Messages remain available.',503);
 const key=config.drive_refresh_token.cipher,old=cachedTokens.get(key);if(old&&old.until>Date.now())return old.token;
 const r=await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'refresh_token',client_id:await open(config.drive_client_id),client_secret:await open(config.drive_client_secret),refresh_token:await open(config.drive_refresh_token)}),signal:AbortSignal.timeout(12000)});
 const d=await r.json();if(!r.ok||!d.access_token)fail('The studio Google Drive connection needs reconnecting in Studio settings. No file has been downloaded to the laptop.',503);
 if(cachedTokens.size>10)cachedTokens.clear();cachedTokens.set(key,{token:d.access_token,until:Date.now()+Math.max(60,Number(d.expires_in)-120)*1000});return d.access_token;
}
async function google(ctx:any,path:string,method='GET',body?:any){const r=await fetch('https://www.googleapis.com/drive/v3/'+path,{method,headers:{Authorization:'Bearer '+await access(ctx),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(12000)});if(r.status===204)return {};let d;try{d=await r.json();}catch{fail('Google Drive did not return a usable response.',503);}if(!r.ok)fail(r.status===404?'This Drive file is unavailable.':'Google Drive could not complete this request. Retry later or check the studio connection.',r.status===404?404:503);return d;}
async function rpc(ctx:any,action:string,data:any={},actor?:string){return check(await ctx.db.rpc('canvas_drive_data',{p_action:action,p_data:data,p_actor:actor||null}));}
async function set(ctx:any,key:string,value:any){await ctx.tx(null,'runtime_set',{key,value});}
async function about(ctx:any){return google(ctx,'about?fields=user(emailAddress,displayName),storageQuota');}
export function driveStatus(config:any){const s=config.drive_status||{};return {mode:'drive',connected:!!config.drive_refresh_token&&!!config.drive_folder_id,credentials_saved:!!config.drive_client_id&&!!config.drive_client_secret,account_email:s.account_email||null,used_bytes:Number(s.used_bytes)||0,total_bytes:Number(s.total_bytes)||0,checked_at:s.checked_at||null,folder_url:config.drive_folder_id?'https://drive.google.com/drive/folders/'+config.drive_folder_id:null,max_file_bytes:MAX_FILE,shared_limit_bytes:SHARED_LIMIT,retention_days:RETENTION,auto_download:false};}
function publicStatus(config:any){const {connected,mode,max_file_bytes,shared_limit_bytes,retention_days,auto_download}=driveStatus(config);return {connected,online:connected,mode,max_file_bytes,shared_limit_bytes,retention_days,auto_download};}
async function updateAbout(ctx:any){const info=await about(ctx),status={account_email:info.user?.emailAddress||'',used_bytes:Number(info.storageQuota?.usage)||0,total_bytes:Number(info.storageQuota?.limit)||0,checked_at:new Date().toISOString()};await set(ctx,'drive_status',status);ctx.config.drive_status=status;return status;}
export async function ensureBrowserWorkspace(ctx:any,projectId:string){
 const project=check(await ctx.db.from('canvas_projects').select('*').eq('id',projectId).single());
 const client=check(await ctx.db.from('canvas_profiles').select('full_name,email,role').eq('id',project.user_id).single());if(client.role!=='client')fail('Choose a customer project.');
  const workspace=await rpc(ctx,'workspace',{project_id:project.id,client_folder:safeName(client.full_name||client.email,55),project_folder:safeName(project.title,65)},ctx.user.id);
 return {workspace,client_name:client.full_name||client.email,project_title:project.title};
}
export async function handleDriveInternal(ctx:any){
 const {action,data,config,db,respond}=ctx;
 if(action==='drive_oauth_callback'){
  const state=String(data.state||'');if(!/^[a-f0-9-]{72}$/.test(state))fail('The Google connection request is invalid.');
  const flow=await rpc(ctx,'oauth_consume',{state_hash:await hash(state)}),payload=JSON.parse(await ctx.open(flow.payload));
  if(data.error)fail('Google authorization was cancelled. Start again from Studio settings.');
  const clientId=await ctx.open(config.drive_client_id);if(clientId!==payload.client_id||!data.code)fail('Connection details changed. Start again from Studio settings.');
  const r=await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'authorization_code',code:String(data.code),client_id:clientId,client_secret:await ctx.open(config.drive_client_secret),redirect_uri:DRIVE_CALLBACK,code_verifier:payload.verifier}),signal:AbortSignal.timeout(12000)});
  const token=await r.json();if(!r.ok||!token.refresh_token)fail('Google did not grant continued Drive access. Click Connect again and approve the requested file permission.');
  if(!String(token.scope||'').split(' ').includes(SCOPE))fail('Approve the limited Drive file permission to use Canvas storage.');
  const next={...ctx,config:{...config,drive_refresh_token:await ctx.seal(token.refresh_token)}};
  cachedTokens.set(next.config.drive_refresh_token.cipher,{token:token.access_token,until:Date.now()+Math.max(60,Number(token.expires_in)-120)*1000});
  const info=await about(next),email=info.user?.emailAddress||'';
  if(config.drive_status?.account_email&&email!==config.drive_status.account_email){const active=await db.from('canvas_transfers').select('id',{count:'exact',head:true}).eq('file_store','drive').not('state','in','(removed,expired)');if(active.error)fail(active.error.message);if(active.count)fail('Reconnect the original Drive account while customer files are still stored there.');}
  let folder=config.drive_folder_id;
  if(folder){try{const f=await google(next,'files/'+cleanId(folder)+'?fields=id,mimeType,trashed,appProperties');if(f.trashed||f.mimeType!=='application/vnd.google-apps.folder'||f.appProperties?.canvasRoot!=='temporary')folder=null;}catch{folder=null;}}
  if(!folder)folder=(await google(next,'files?fields=id','POST',{name:'Tervixa Canvas - Temporary Files',mimeType:'application/vnd.google-apps.folder',appProperties:{canvasRoot:'temporary'}})).id;
  await set(ctx,'drive_refresh_token',next.config.drive_refresh_token);await set(ctx,'drive_folder_id',folder);await updateAbout(next);return respond({connected:true});
 }
 if(action==='drive_delivery'){
  const purpose=data.preview?'preview':data.owner_save?'admin_save':'download';
  const file=check(await db.rpc('canvas_transfer_ticket',{p_action:'check',p_data:{id:data.id,purpose,token_hash:await hash(String(data.ticket||''))}}));
  if(file.file_store!=='drive'||file.state!=='ready'||Date.parse(file.expires_at)<=Date.now())fail('This temporary file has expired or is unavailable.',410);
  const mime=/^(image\/(jpeg|png|gif|webp|avif|bmp)|video\/(mp4|webm))$/.test(file.mime_type)?file.mime_type:'application/octet-stream';
  if(data.preview&&(mime==='application/octet-stream'||Number(file.size_bytes)>20*1048576))fail('Download this file to view it.',415);
  return respond({url:'https://www.googleapis.com/drive/v3/files/'+cleanId(file.drive_file_id)+'?alt=media',authorization:'Bearer '+await access(ctx),name:file.name,mime_type:data.preview?mime:'application/octet-stream',size_bytes:file.size_bytes});
 }
 if(action==='drive_cleanup'){
  if(!driveStatus(config).connected)return respond({configured:false,removed:0});
  const files=check(await db.from('canvas_transfers').select('*').eq('file_store','drive').not('state','in','(removed,expired)').or('state.eq.delete_requested,expires_at.lt.'+new Date().toISOString()).order('expires_at').limit(30));let removed=0;
  for(const file of files){if(file.drive_file_id){try{await google(ctx,'files/'+cleanId(file.drive_file_id),'DELETE');}catch(e){if((e as any).status!==404)throw e;}}
   check(await db.from('canvas_transfers').update({state:file.state==='delete_requested'?'removed':'expired',backup_state:'removed'}).eq('id',file.id));await rpc(ctx,'session_remove',{id:file.id});removed++;}
  await set(ctx,'drive_cleanup_status',{checked_at:new Date().toISOString(),removed,state:'ready'});return respond({removed});
 }
 return null;
}
export async function handleDrive(ctx:any){
 const {action,data,config,db,user,admin,requireAdmin,respond}=ctx;
 if(action==='admin_drive_status'){requireAdmin();if(driveStatus(config).connected)await updateAbout(ctx);const cleanup=config.drive_cleanup_status||{};return respond({...driveStatus(config),cleanup});}
 if(action==='admin_drive_credentials'){
  requireAdmin();const id=String(data.client_id||'').trim(),secret=String(data.client_secret||'').trim();if(!/^[a-zA-Z0-9_-]{10,200}\.apps\.googleusercontent\.com$/.test(id)||secret.length<12||secret.length>500)fail('Enter a Google Web application Client ID and secret.');
  const old=config.drive_client_id?await ctx.open(config.drive_client_id):'';if(old&&old!==id&&config.drive_refresh_token)fail('Disconnect the current Drive connection before changing its OAuth client. Existing files are preserved.');
  await set(ctx,'drive_client_id',await ctx.seal(id));await set(ctx,'drive_client_secret',await ctx.seal(secret));return respond({saved:true});
 }
 if(action==='admin_drive_connect'){
  requireAdmin();if(!config.drive_client_id||!config.drive_client_secret)fail('Save the OAuth Client ID and secret first.');
  const state=crypto.randomUUID()+crypto.randomUUID(),verifier=crypto.randomUUID()+crypto.randomUUID();
  const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier)));const challenge=btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  const clientId=await ctx.open(config.drive_client_id);await rpc(ctx,'oauth_begin',{state_hash:await hash(state),payload:await ctx.seal(JSON.stringify({verifier,client_id:clientId}))},user.id);
  const params=new URLSearchParams({client_id:clientId,redirect_uri:DRIVE_CALLBACK,response_type:'code',scope:SCOPE,access_type:'offline',prompt:'consent select_account',state,code_challenge:challenge,code_challenge_method:'S256'});
  return respond({url:'https://accounts.google.com/o/oauth2/v2/auth?'+params});
 }
 if(action==='admin_drive_disconnect'){requireAdmin();await ctx.tx(null,'runtime_delete',{key:'drive_refresh_token'});cachedTokens.clear();return respond({disconnected:true});}
  if(action==='admin_workspace'){requireAdmin();const d=await ensureBrowserWorkspace(ctx,data.project_id);return respond({...d,online:driveStatus(config).connected,laptop_online:config.laptop_status?.reading===true&&Date.now()-Date.parse(config.laptop_status?.last_seen||'')<90000});}
  if(action==='transfer_status')return respond(publicStatus(config));
 if(action==='file_prepare'){
  if(!driveStatus(config).connected)fail('File sharing is waiting for Hritvik’s Google Drive authorization. You can continue sending messages.',503);
  if(!/^[a-f0-9-]{36}$/i.test(data.id||''))fail('A file reference is required.');
  const name=String(data.name||'').replace(/[\x00-\x1f\x7f]/g,'').slice(0,240),length=Number(data.size_bytes);if(!name||!Number.isSafeInteger(length)||length<1||length>MAX_FILE)fail('Choose a non-empty file up to 1 GB.');
  const status=await updateAbout(ctx);if(status.total_bytes&&status.used_bytes+length+536870912>status.total_bytes)fail('The studio Drive is nearly full. Ask Hritvik to free some space.',413);
  const file=await rpc(ctx,'reserve',{id:data.id,project_id:data.project_id,name,size_bytes:length,mime_type:String(data.mime_type||'application/octet-stream').slice(0,150)},user.id);
  if(file.state==='ready')return respond({received:true,id:file.id});
  let session=await rpc(ctx,'session_get',{id:file.id});if(session?.cipher)return respond({session_url:await ctx.open(session),id:file.id,chunk_size:4194304,mode:'drive'});
  if(file.drive_file_id)fail('This upload is still being prepared or needs a fresh file selection. Retry shortly.',503);
  const id=(await google(ctx,'files/generateIds?count=1&space=drive&type=files')).ids?.[0];cleanId(id);
  const claimed=check(await db.from('canvas_transfers').update({drive_file_id:id}).eq('id',file.id).is('drive_file_id',null).eq('state','pending').select('id'));if(!claimed.length)fail('This file is already being prepared. Retry shortly.',503);
  const r=await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,size,md5Checksum,sha256Checksum',{method:'POST',headers:{Authorization:'Bearer '+await access(ctx),'Content-Type':'application/json','X-Upload-Content-Type':'application/octet-stream','X-Upload-Content-Length':String(length)},body:JSON.stringify({id,name:file.id+'-'+safeName(name),mimeType:'application/octet-stream',parents:[cleanId(config.drive_folder_id)],appProperties:{canvasTransfer:file.id,canvasProject:file.project_id,canvasClient:file.user_id}}),signal:AbortSignal.timeout(12000)});
  const location=r.headers.get('Location');if(!r.ok||!location||!location.startsWith('https://www.googleapis.com/upload/drive/v3/files?')){check(await db.from('canvas_transfers').update({state:'failed',expires_at:new Date().toISOString()}).eq('id',file.id));fail('Drive could not start this upload. Select the file again and retry.',503);}
  await rpc(ctx,'session_set',{id:file.id,drive_file_id:id,payload:await ctx.seal(location)});return respond({session_url:location,id:file.id,chunk_size:4194304,mode:'drive'});
 }
 if(action==='files'){
  let q=db.from('canvas_projects').select('id').eq('id',data.project_id);if(!admin)q=q.eq('user_id',user.id);check(await q.single());const page=Math.max(0,Math.min(Number(data.page)||0,100000));
  const r=await db.from('canvas_transfers').select('*',{count:'exact'}).eq('project_id',data.project_id).neq('state','removed').order('created_at',{ascending:false}).order('id').range(page*100,page*100+99);
   return respond({files:check(r),total:r.count||0,page,page_size:100,...publicStatus(config)});
 }
 if(!['file_resume','file_finish','file_link','file_preview','file_admin_save','delete_file'].includes(action))return null;
 let q=db.from('canvas_transfers').select('*').eq('id',data.id);if(!admin)q=q.eq('user_id',user.id);const file=check(await q.single());
 if(file.file_store!=='drive'){
  if(action==='file_admin_save'){requireAdmin();const permit=await ctx.localTicket(file,user.id,'download');const workspace=await ensureBrowserWorkspace(ctx,file.project_id);return respond({url:permit.endpoint+'/download/'+file.id+'?ticket='+encodeURIComponent(permit.ticket),...workspace});}return null;
 }
 if(action==='delete_file'){check(await db.from('canvas_transfers').update({state:'delete_requested'}).eq('id',file.id).in('state',['pending','ready','failed']));return respond({queued:true,temporary:true});}
 if(file.expires_at&&Date.parse(file.expires_at)<=Date.now())fail('This temporary file has expired. Ask the sender to send it again.',410);
 if(action==='file_resume'){if(file.uploader_id!==user.id||file.state!=='pending')fail('This upload is unavailable.',403);const session=await rpc(ctx,'session_get',{id:file.id});if(!session?.cipher)fail('Select the file again to start a fresh upload.');return respond({session_url:await ctx.open(session),id:file.id,chunk_size:4194304,mode:'drive'});}
 if(action==='file_finish'){
  if(file.uploader_id!==user.id)fail('This upload belongs to another sender.',403);if(file.state==='ready')return respond({received:true});if(file.state!=='pending')fail('This upload is unavailable.');
  const result=await google(ctx,'files/'+cleanId(file.drive_file_id)+'?fields=id,size,sha256Checksum,trashed,parents,appProperties');
  if(result.trashed||Number(result.size)!==Number(file.size_bytes)||result.appProperties?.canvasTransfer!==file.id||!result.parents?.includes(config.drive_folder_id))fail('Drive has not confirmed the complete file. Retry the upload.');
  check(await db.from('canvas_transfers').update({state:'ready',received_at:new Date().toISOString(),sha256:/^[a-f0-9]{64}$/.test(result.sha256Checksum||'')?result.sha256Checksum:null,expires_at:new Date(Date.now()+RETENTION*86400000).toISOString()}).eq('id',file.id).eq('state','pending'));
  await rpc(ctx,'session_remove',{id:file.id});return respond({received:true});
 }
 if(file.state!=='ready'||!driveStatus(config).connected)fail('This file is unavailable until the studio Drive connection is ready.',503);
 const purpose=action==='file_preview'?'preview':action==='file_admin_save'?'admin_save':'download';if(purpose==='admin_save')requireAdmin();
 if(purpose==='preview'&&(!/^(image\/(jpeg|png|gif|webp|avif|bmp)|video\/(mp4|webm))$/.test(file.mime_type)||file.size_bytes>20*1048576))fail('Download this file to view it.',415);
 const permit=await ctx.localTicket(file,user.id,purpose);const url='https://canvas.tervixa.in/api/drive/file/'+file.id+'?ticket='+encodeURIComponent(permit.ticket)+(purpose==='preview'?'&preview=1':purpose==='admin_save'?'&owner_save=1':'');
 if(purpose==='admin_save')return respond({url,...await ensureBrowserWorkspace(ctx,file.project_id)});
 return respond({url,expires_at:new Date(Date.now()+9*60000).toISOString()});
}
