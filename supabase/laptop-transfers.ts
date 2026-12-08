// No file bytes pass through this function for new uploads. Tickets and metadata only.
const ENDPOINT='https://canvas-files.tervixa.in';
const CHUNK=4194304;
function fail(message:string,status=400):never {throw Object.assign(new Error(message),{status});}
function checked(r:any){if(r.error)fail(r.error.message);return r.data;}
async function digest(value:string){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)))).map(x=>x.toString(16).padStart(2,'0')).join('');}
function equal(a:string,b:string){if(a.length!==b.length)return false;let n=0;for(let i=0;i<a.length;i++)n|=a.charCodeAt(i)^b.charCodeAt(i);return n===0;}
export function transferStatus(config:any){const s=config.laptop_status||{};return {configured:!!config.laptop_bridge?.key_hash,online:s.reading===true&&Date.now()-Date.parse(s.last_seen||'')<90000,last_seen:s.last_seen||null,chunk_size:CHUNK,free_bytes:s.free_bytes||0,stored_bytes:s.stored_bytes||0,backup:s.backup||{},endpoint:ENDPOINT,accepting:false};}
export async function ticket(db:any,file:any,actor:string,purpose:string){const key=crypto.randomUUID()+crypto.randomUUID();checked(await db.rpc('canvas_transfer_ticket',{p_action:'issue',p_data:{id:file.id,actor,purpose,token_hash:await digest(key)}}));return {id:file.id,ticket:key,endpoint:ENDPOINT,chunk_size:CHUNK};}
async function workspaceContext(db:any,id:string){
 const project=checked(await db.from('canvas_projects').select('*').eq('id',id).single());
 const client=checked(await db.from('canvas_profiles').select('full_name,email,role').eq('id',project.user_id).single());
 if(client.role!=='client')fail('Choose a customer project.');
  const workspace=checked(await db.from('canvas_project_workspaces').select('*').eq('project_id',id).maybeSingle());
  return {...project,client_name:client.full_name||client.email,workspace};
}
export async function withChatFiles(db:any,messages:any[]){
 if(!messages.length)return messages;
 const links:any[]=[];
 for(let offset=0;offset<messages.length*100;offset+=1000){const page=checked(await db.from('canvas_message_files').select('message_id,position,project_id,canvas_transfers(*)').in('message_id',messages.map(m=>m.id)).order('message_id').order('position').range(offset,offset+999));links.push(...page);if(page.length<1000)break;}
 const projectIds=[...new Set(links.map((a:any)=>a.project_id))];
 const projects=projectIds.length?checked(await db.from('canvas_projects').select('id,title').in('id',projectIds)):[];
 return messages.map(m=>{const refs=links.filter((a:any)=>a.message_id===m.id);return {...m,attachments:refs.map((a:any)=>a.canvas_transfers),attachment_project_title:projects.find((p:any)=>p.id===refs[0]?.project_id)?.title||null};});
}
export async function handleBridge({db,req,action,data,config,respond,tx,pilotRpc}:any){
 if(!action.startsWith('bridge_'))return null;
 const hash=config.laptop_bridge?.key_hash;const key=req.headers.get('x-canvas-transfer')||'';
 if(!hash||!key||!equal(await digest(key),hash))fail('Laptop authentication required.',403);
 if(action==='bridge_heartbeat'){
   const status={last_seen:new Date().toISOString(),accepting:false,reading:data.reading===true,free_bytes:Math.max(0,Number(data.free_bytes)||0),stored_bytes:Math.max(0,Number(data.stored_bytes)||0),backup:{last_success:data.backup?.last_success||null,last_attempt:data.backup?.last_attempt||null,state:['ready','pending','failed','local_only'].includes(data.backup?.state)?data.backup.state:'pending',files:Number(data.backup?.files)||0,local_only:Number(data.backup?.local_only)||0,repo:'https://github.com/Tervixa-corp/canvas.customer-backups',message:String(data.backup?.message||'').slice(0,500)}};
  await tx(null,'runtime_set',{key:'laptop_status',value:status});
   return respond({deletions:checked(await db.from('canvas_transfers').select('id,user_id,project_id').eq('file_store','laptop').eq('state','delete_requested').limit(200)),backup_requested:!!config.laptop_backup_requested});
 }
 if(action==='bridge_ticket'){
   if(data.purpose==='upload')fail('Automatic laptop receiving is disabled.',410);
  const file=checked(await db.rpc('canvas_transfer_ticket',{p_action:'check',p_data:{id:data.id,purpose:data.purpose,token_hash:await digest(String(data.ticket||''))}}));
  return respond(data.purpose==='admin_save'?{...file,studio_context:await workspaceContext(db,file.project_id)}:file);
 }
 if(action==='bridge_workspace_ticket')return respond(checked(await db.rpc('canvas_workspace_ticket',{p_action:'check',p_data:{project_id:data.project_id,token_hash:await digest(String(data.ticket||''))}})));
 if(action==='bridge_workspace_context')return respond(await workspaceContext(db,data.project_id));
 if(action==='bridge_workspace_record'){
  const project=await workspaceContext(db,data.project_id);
  const f=(s:any)=>{const p=String(s||'');if(!p.startsWith('clients/')||p.includes('..')||p.length>500)fail('Invalid workspace folder.');return p;};
  const repo=data.repo_url?String(data.repo_url):null;if(repo&&!/^https:\/\/github\.com\/Tervixa-corp\/client-[a-z0-9-]{1,93}$/.test(repo))fail('Invalid private source repository.');
  if(!['folder_ready','private_repo_ready','repo_failed'].includes(data.state))fail('Invalid workspace state.');
   if(project.workspace&&['project_folder','source_folder','assets_folder'].some(k=>project.workspace[k]!==data[k]))fail('The registered project folders differ. Preserve the existing mapping and review it in the studio.');
  const saved=checked(await db.from('canvas_project_workspaces').upsert({project_id:project.id,user_id:project.user_id,project_folder:f(data.project_folder),source_folder:f(data.source_folder),assets_folder:f(data.assets_folder),repo_url:repo,state:data.state,source_commit:/^[a-f0-9]{40}$/.test(data.source_commit||'')?data.source_commit:null,updated_at:new Date().toISOString()},{onConflict:'project_id'}).select('*').single());
  return respond(saved);
 }
  if(action==='bridge_received')fail('Automatic laptop receiving is disabled.',410);
 if(action==='bridge_removed'){
   checked(await db.from('canvas_transfers').update({state:'removed',backup_state:'removed'}).eq('file_store','laptop').eq('id',data.id).eq('state','delete_requested'));return respond({removed:true});
 }
 if(action==='bridge_backup'){
  const owner=checked(await db.from('canvas_profiles').select('id').eq('role','admin').eq('email','hritvikkrishnansajeev@gmail.com').single());
  const snapshot=await pilotRpc(db,owner.id,'backup');
  if(JSON.stringify(snapshot).length>24000000)fail('Records exceed the automatic export limit. Use a database export.',413);
  return respond(snapshot);
 }
 if(action==='bridge_backed_up'){
  const github=(Array.isArray(data.github)?data.github:[]).slice(0,1000),local=(Array.isArray(data.local_only)?data.local_only:[]).slice(0,1000);
   if(github.length)checked(await db.from('canvas_transfers').update({backup_state:'github'}).eq('file_store','laptop').in('id',github).eq('state','ready'));
   if(local.length)checked(await db.from('canvas_transfers').update({backup_state:'local_only'}).eq('file_store','laptop').in('id',local).eq('state','ready'));
  await tx(null,'runtime_delete',{key:'laptop_backup_requested'});return respond({recorded:true});
 }
  if(action==='bridge_legacy_files')return respond({files:[]});
 if(action==='bridge_legacy_removed'){
  const asset=checked(await db.from('canvas_assets').select('*').eq('id',data.id).single());
  const file=checked(await db.from('canvas_transfers').select('*').eq('source_asset_id',asset.id).eq('state','ready').single());
  if(!file.sha256)fail('Receive and acknowledge this file on the laptop first.');
  checked(await db.storage.from('canvas-files').remove([asset.object_path]));
  checked(await db.from('canvas_assets').delete().eq('id',asset.id));return respond({removed:true});
 }
 fail('This laptop action is unavailable.',404);
}

export async function handleTransfers({db,action,data,user,admin,config,respond,requireAdmin,tx}:any){
 if(action==='transfer_status')return respond(transferStatus(config));
 if(action==='admin_backup_now'){requireAdmin();await tx(null,'runtime_set',{key:'laptop_backup_requested',value:true});return respond({queued:true,...transferStatus(config)});}
 if(action==='send_file_message'){
  if(!Array.isArray(data.files)||!data.files.length||data.files.length>100)fail('Select received attachments.');
   const expired=checked(await db.from('canvas_transfers').select('id').in('id',data.files).eq('file_store','drive').lte('expires_at',new Date().toISOString()).limit(1));if(expired.length)fail('A temporary attachment expired. Select and upload it again.',410);
  return respond(checked(await db.rpc('canvas_chat_files',{p_actor:user.id,p_data:{id:data.id,user_id:data.user_id||user.id,project_id:data.project_id||null,file_project_id:data.file_project_id,body:String(data.body||'').slice(0,4000),files:data.files}})));
 }
 if(action==='admin_workspace'||action==='admin_prepare_workspace'){
  requireAdmin();await workspaceContext(db,data.project_id);
  const saved=checked(await db.from('canvas_project_workspaces').select('*').eq('project_id',data.project_id).maybeSingle());
  if(action==='admin_workspace')return respond({workspace:saved,...transferStatus(config)});
  if(!transferStatus(config).online)fail('Your laptop is offline. Reconnect it to prepare this workspace.',503);
  const key=crypto.randomUUID()+crypto.randomUUID();checked(await db.rpc('canvas_workspace_ticket',{p_action:'issue',p_data:{project_id:data.project_id,actor:user.id,token_hash:await digest(key)}}));
  return respond({endpoint:ENDPOINT,ticket:key,project_id:data.project_id});
 }
 if(!['files','file_prepare','file_resume','file_link','file_preview','file_admin_save','delete_file'].includes(action))return null;
 if(action==='files'){
  let p=db.from('canvas_projects').select('id').eq('id',data.project_id);if(!admin)p=p.eq('user_id',user.id);checked(await p.single());
  const page=Math.max(0,Math.min(Number(data.page)||0,100000));const r=await db.from('canvas_transfers').select('*',{count:'exact'}).eq('project_id',data.project_id).neq('state','removed').order('created_at',{ascending:false}).order('id').range(page*100,page*100+99);
  return respond({files:checked(r),total:r.count||0,page,page_size:100,...transferStatus(config)});
 }
  if(action==='file_prepare')fail('Automatic laptop receiving is disabled. Use temporary Drive sharing.',410);
 let q=db.from('canvas_transfers').select('*').eq('id',data.id);if(!admin)q=q.eq('user_id',user.id);const file=checked(await q.single());
  if(action==='file_resume')fail('Automatic laptop receiving is disabled. Select the file again for Drive sharing.',410);
 if(action==='file_link'){if(!transferStatus(config).online)fail('The laptop is offline. Downloads resume when it is available.',503);const t=await ticket(db,file,user.id,'download');return respond({url:ENDPOINT+'/download/'+file.id+'?ticket='+encodeURIComponent(t.ticket)});}
 if(action==='file_preview'){
  if(!transferStatus(config).online)fail('Previews return when the studio laptop is online.',503);
  const t=await ticket(db,file,user.id,'preview');return respond({url:ENDPOINT+'/preview/'+file.id+'?ticket='+encodeURIComponent(t.ticket),expires_at:new Date(Date.now()+9*60000).toISOString()});
 }
 if(action==='file_admin_save'){
  requireAdmin();if(!transferStatus(config).online)fail('Your laptop is offline. Reconnect it to save this file.',503);
  return respond(await ticket(db,file,user.id,'admin_save'));
 }
 if(action==='delete_file'){
  checked(await db.from('canvas_transfers').update({state:'delete_requested'}).eq('id',file.id).in('state',['pending','ready','failed']));return respond({queued:true});
 }
 return null;
}
