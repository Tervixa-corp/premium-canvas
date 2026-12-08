// Free-pilot helpers. Drive holds temporary files; disk saves require Download.
import {transferStatus} from './laptop-transfers.ts';
import {driveStatus} from './drive-files.ts';
export function needsSecondStep(user:any,token:string) {
  const verified=user.factors?.some((factor:any)=>factor.status==='verified');
  if(!verified)return false;
  try {const part=token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');
    const claims=JSON.parse(atob(part));return claims.sub!==user.id||claims.aal!=='aal2';
  } catch {return true;}
}

export async function pilotRpc(db:any,actor:string|null,action:string,data:any={}) {
  const r=await db.rpc('canvas_pilot',{p_actor:actor,p_action:action,p_data:data});
  if(r.error)throw Object.assign(new Error(r.error.message),{status:action==='limit'?429:400});
  return r.data;
}

export async function boundedText(req:Request,limit:number) {
  if(Number(req.headers.get('Content-Length'))>limit)throw Object.assign(new Error('This request is too large.'),{status:413});
  const reader=req.body?.getReader();if(!reader)return '';
  const chunks:Uint8Array[]=[];let size=0;
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;
    if(size>limit){await reader.cancel();throw Object.assign(new Error('This request is too large.'),{status:413});}chunks.push(value);}
  const all=new Uint8Array(size);let offset=0;for(const chunk of chunks){all.set(chunk,offset);offset+=chunk.length;}
  return new TextDecoder().decode(all);
}

export async function uploadAsset(_req:Request,_db:any,respond:any) {
   return respond({error:'Supabase file uploads are closed. Refresh Canvas and use temporary Drive sharing.'},410);
}

export async function handlePilot({db,action,data,user,admin,config,respond,requireAdmin}:any) {
  if(action==='privacy_request')return respond(await pilotRpc(db,user.id,'privacy_request',{kind:data.kind,note:String(data.note||'').slice(0,1000)}));
  if(action==='my_data')return respond(await pilotRpc(db,user.id,'user_export'));
  if(action==='admin_operations') {
     requireAdmin();const stats=await pilotRpc(db,user.id,'operations');
     const usage=await db.rpc('canvas_drive_data',{p_action:'usage',p_actor:user.id,p_data:{}});if(usage.error)throw new Error(usage.error.message);
     return respond({...stats,drive:{...driveStatus(config),...usage.data,cleanup:config.drive_cleanup_status||{}},laptop:transferStatus(config),merchant_approved:config.merchant_approved===true,paid_ai_enabled:config.pilot_paid_ai_enabled===true,email_sender_verified_at:config.email_sender_verified_at||null,spending_mode:'free-pilot'});
  }
  if(action==='admin_backup') {
    requireAdmin();await pilotRpc(db,user.id,'limit',{kind:'admin_backup'});
    const snapshot=await pilotRpc(db,user.id,'backup');
    if(JSON.stringify(snapshot).length>24000000)return respond({error:'This records export is too large for the browser. Use the documented database export process.'},413);
    return respond(snapshot);
  }
  if(action==='backup_prepared') {
    requireAdmin();await pilotRpc(db,user.id,'event',{action:'backup_download_prepared'});return respond({recorded:true});
  }
  if(action==='publish_preview')return respond({error:'Choose a free Canvas subdomain to launch this website. New Canvas links are no longer offered.'},410);
  return null;
}
