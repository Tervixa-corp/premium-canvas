// Directory permission belongs to this browser and this computer. No file is
// fetched or written by folder preparation. Only saveDownloadedAsset writes bytes.
import {api} from './client';
let root=null,owner=null;
const listeners=new Set();
export const folderSupported=()=>typeof window.showDirectoryPicker==='function';
export const folderSubscription=listener=>{listeners.add(listener);return()=>listeners.delete(listener);};
const notify=()=>listeners.forEach(f=>f());
async function database(){return new Promise((resolve,reject)=>{const r=indexedDB.open('canvas-local-workspace',1);r.onupgradeneeded=()=>r.result.createObjectStore('permissions');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(new Error('This browser could not remember the folder permission.'));});}
async function storedHandle(id,value){const db=await database();try{return await new Promise((resolve,reject)=>{const tx=db.transaction('permissions',value===undefined?'readonly':'readwrite'),store=tx.objectStore('permissions');const r=value===undefined?store.get(id):value===null?store.delete(id):store.put(value,id);r.onsuccess=()=>{if(value===undefined)resolve(r.result);};r.onerror=()=>reject(r.error);tx.oncomplete=()=>{if(value!==undefined)resolve(value);};tx.onerror=()=>reject(tx.error);});}finally{db.close();}}
export async function restoreLocalFolder(id){if(owner!==id){owner=id;root=null;}if(!root&&folderSupported())root=await storedHandle(id).catch(()=>null);notify();return localFolderStatus();}
export async function localFolderStatus(){return {supported:folderSupported(),name:root?.name||'',connected:!!root&&await root.queryPermission({mode:'readwrite'})==='granted'};}
export async function connectLocalFolder(id){
 if(!folderSupported())throw new Error('Use Chrome or Edge on a computer to save into client folders. This browser can still download files normally.');
 const chosen=await window.showDirectoryPicker({id:'canvas-websites',startIn:'documents',mode:'readwrite'});
 root=chosen.name.toLowerCase()==='websites'?chosen:await chosen.getDirectoryHandle('Websites',{create:true});owner=id;
 await root.getDirectoryHandle('clients',{create:true});await root.getDirectoryHandle('tervixa',{create:true});
 await storedHandle(id,root);notify();return localFolderStatus();
}
export async function disconnectLocalFolder(){if(owner)await storedHandle(owner,null);root=null;notify();}
async function writableRoot(){
 if(!root)throw new Error('Connect this computer’s Websites folder first, then click Download again.');
 let permission=await root.queryPermission({mode:'readwrite'});
 if(permission!=='granted')permission=await root.requestPermission({mode:'readwrite'});
 if(permission!=='granted')throw new Error('Allow access to the Websites folder before saving this file.');return root;
}
function parts(relative){const values=String(relative||'').split('/');if(values[0]!=='clients'||values.length!==4||values.some(v=>!v||v==='.'||v==='..'||/[<>:"\\|?*\x00-\x1f]/.test(v)))throw new Error('The project folder reference is invalid.');return values;}
async function directory(base,relative){let handle=base;for(const part of parts(relative))handle=await handle.getDirectoryHandle(part,{create:true});return handle;}
export async function prepareLocalFolders(workspace){if(!root||await root.queryPermission({mode:'readwrite'})!=='granted')return false;await directory(root,workspace.assets_folder);await directory(root,workspace.source_folder);return true;}
export async function prepareProjectFolders(projectId){const d=await api('admin_workspace',{project_id:projectId});return {workspace:d.workspace,prepared:await prepareLocalFolders(d.workspace)};}
function filename(value){let s=String(value||'file').replace(/[<>:"/\\|?*\x00-\x1f\x7f]/g,'_').replace(/[. ]+$/,'').slice(0,150)||'file';if(/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(s))s='_'+s;return s;}
async function uniqueHandle(dir,name,id){for(let n=0;n<1000;n++){const dot=name.lastIndexOf('.'),stem=dot>0?name.slice(0,dot):name,ext=dot>0?name.slice(dot):'',candidate=n?stem+'-'+id.slice(0,8)+(n>1?'-'+n:'')+ext:name;try{await dir.getFileHandle(candidate);}catch(e){if(e.name!=='NotFoundError')throw e;return {handle:await dir.getFileHandle(candidate,{create:true}),name:candidate};}}throw new Error('Choose another name for this file.');}
export async function saveDownloadedAsset(file){
 // Obtain permission under the user's Download gesture, before any network read.
  const base=await writableRoot();
  if(navigator.locks)return navigator.locks.request('canvas-client-asset-save',()=>streamAsset(file,base));
  return streamAsset(file,base);
}
async function streamAsset(file,base){
  const permit=await api('file_admin_save',{id:file.id});
 const dir=await directory(base,permit.workspace.assets_folder),target=await uniqueHandle(dir,filename(file.name),file.id);
 let writer,reader,written=0;
 try{const response=await fetch(permit.url,{cache:'no-store'});if(!response.ok){let message='The file could not be downloaded.';try{message=(await response.json()).error||message;}catch{}throw new Error(message);}if(!response.body)throw new Error('This browser cannot stream the download.');
  writer=await target.handle.createWritable();reader=response.body.getReader();
  while(true){const {done,value}=await reader.read();if(done)break;written+=value.byteLength;if(written>Number(file.size_bytes))throw new Error('The download length changed.');await writer.write(value);}
  if(written!==Number(file.size_bytes))throw new Error('The download was incomplete. Click Download again.');await writer.close();writer=null;
  return {saved:true,relative:permit.workspace.assets_folder+'/'+target.name};
 }catch(e){await reader?.cancel().catch(()=>{});await writer?.abort().catch(()=>{});await dir.removeEntry(target.name).catch(()=>{});throw e;}
}
