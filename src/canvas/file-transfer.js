import {api} from './client';
import {folderSupported,saveDownloadedAsset} from './local-workspace';
export const fileSize=n=>{n=Number(n)||0;return n>=1073741824?(n/1073741824).toFixed(1)+' GB':n>=1048576?(n/1048576).toFixed(1)+' MB':n>=1024?(n/1024).toFixed(1)+' KB':n+' bytes';};
export async function uploadFile(entry,projectId,{signal,onProgress=()=>{}}={}){
 let permit=await api('file_prepare',{id:entry.id,project_id:projectId,name:entry.file.name,size_bytes:entry.file.size,mime_type:entry.file.type});
 if(permit.received){onProgress(entry.file.size);return;}
 if(permit.mode==='drive'){
  let offset=0;
  async function status(){const r=await fetch(permit.session_url,{method:'PUT',headers:{'Content-Range':'bytes */'+entry.file.size},signal});if(r.ok)return {received:true,offset:entry.file.size};if(r.status!==308)throw Object.assign(new Error('The Drive upload session ended. Select the file again and retry.'),{status:r.status});const match=/bytes=0-(\d+)/.exec(r.headers.get('Range')||'');return {received:false,offset:match?Number(match[1])+1:0};}
  const state=await status();offset=state.offset;onProgress(offset);
  while(!state.received&&offset<entry.file.size){
   signal?.throwIfAborted();const end=Math.min(offset+permit.chunk_size,entry.file.size);let response;
   try{response=await fetch(permit.session_url,{method:'PUT',headers:{'Content-Type':'application/octet-stream','Content-Range':'bytes '+offset+'-'+(end-1)+'/'+entry.file.size},body:entry.file.slice(offset,end),signal:signal?AbortSignal.any([signal,AbortSignal.timeout(180000)]):AbortSignal.timeout(180000)});}
   catch(e){if(signal?.aborted)throw e;throw new Error('The upload paused. Keep this page open and retry to resume.');}
   if(response.ok){offset=entry.file.size;await response.body?.cancel();}
   else if(response.status===308){const match=/bytes=0-(\d+)/.exec(response.headers.get('Range')||'');const next=match?Number(match[1])+1:0;if(next<=offset||next>end)throw new Error('Drive could not confirm this part of the file. Retry to resume.');offset=next;}
   else throw Object.assign(new Error('Drive could not finish this upload. Retry the remaining file.'),{status:response.status});onProgress(offset);
  }
  const finished=await api('file_finish',{id:entry.id});if(!finished.received)throw new Error('Drive has not confirmed the file yet.');return;
 }
 throw new Error('Refresh Canvas to use the private Drive transfer. Automatic laptop receiving is disabled.');
}
export async function downloadProjectFile(file,{admin=false}={}){
 if(admin&&folderSupported())return saveDownloadedAsset(file);
 const d=await api('file_link',{id:file.id});
 // Content-Disposition on the receiver makes cross-origin attachments downloadable.
 const a=document.createElement('a');a.href=d.url;a.rel='noreferrer';a.download=file.name;document.body.appendChild(a);a.click();a.remove();
 return {download_started:true,fallback:admin};
}
