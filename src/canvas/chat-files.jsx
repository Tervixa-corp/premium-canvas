import React,{useEffect,useRef,useState} from 'react';
import {api} from './client';
import {downloadProjectFile,fileSize} from './file-transfer';
import './chat-files.css';
export function DownloadIcon(){return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M5 17v4h14v-4"/></svg>;}
export function PlusIcon(){return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 4v16M4 12h16"/></svg>;}
function mediaKind(file){return /^image\/(jpeg|png|gif|webp|avif|bmp)$/i.test(file.mime_type)?'image':/^video\//i.test(file.mime_type)?'video':'document';}
function Attachment({file,admin}){
 const kind=mediaKind(file),container=useRef(null),[visible,setVisible]=useState(false),[url,setUrl]=useState(''),[expired,setExpired]=useState(false),[loading,setLoading]=useState(false),[busy,setBusy]=useState(false),[note,setNote]=useState(''),[error,setError]=useState('');
 const ready=file.state==='ready'&&(!file.expires_at||Date.parse(file.expires_at)>Date.now());
 useEffect(()=>{const node=container.current;if(!node)return;const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){setVisible(true);observer.disconnect();}},{rootMargin:'80px'});observer.observe(node);return()=>observer.disconnect();},[file.id]);
 useEffect(()=>{if(!visible||kind!=='image'||!ready)return;let active=true;setLoading(true);api('file_preview',{id:file.id}).then(d=>{if(active){setUrl(d.url);setExpired(false);}}).catch(()=>{if(active)setExpired(true);}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[file.id,ready,visible,kind]);
 async function preview(){setLoading(true);try{const d=await api('file_preview',{id:file.id});setUrl(d.url);setExpired(false);}catch(e){setError(e.message);}finally{setLoading(false);}}
 async function download(){setBusy(true);setError('');try{const d=await downloadProjectFile(file,{admin});setNote(d.relative?'Saved: Websites / '+d.relative.replaceAll('\\',' / '):'Download started — check your browser downloads.');}catch(e){setError(e.message);}finally{setBusy(false);}}
 return <div ref={container} className={'chat-attachment '+kind}>
  {kind!=='document'?<div className="attachment-square">
   {url&&!expired&&(kind==='image'?<img src={url} alt={file.name} loading="lazy" referrerPolicy="no-referrer" onError={()=>setExpired(true)}/>:<video src={url} preload="metadata" muted playsInline aria-label={file.name} onError={()=>setExpired(true)}/>)}
   {(!url||expired)&&<div className="attachment-placeholder"><span aria-hidden="true">{kind==='video'?'▷':'▧'}</span><small>{loading?'Loading preview…':kind==='video'?'Video':'Image'}</small></div>}
   {kind==='video'&&url&&!expired&&<span className="attachment-video-label">VIDEO</span>}
   <button type="button" className="attachment-download" aria-label={(admin?'Save to project assets: ':'Download ')+file.name} disabled={busy||!ready} onClick={download}>{busy?<span className="attachment-spinner">…</span>:<DownloadIcon/>}</button>
  </div>:<button type="button" className="attachment-document" disabled={busy||!ready} onClick={download}><span className="attachment-document-icon" aria-hidden="true">▤</span><div><b>{file.name}</b><small>{fileSize(file.size_bytes)} · {ready?(admin?'Save to project assets':'Download file'):'File unavailable'}</small></div><DownloadIcon/></button>}
   {kind!=='document'&&<div className="attachment-caption"><b title={file.name}>{file.name}</b><small>{fileSize(file.size_bytes)}{!ready?' · File expired or unavailable':file.expires_at?' · Available until '+new Date(file.expires_at).toLocaleDateString('en-IN'):''}</small>{ready&&(expired||(kind==='video'&&!url))&&<button type="button" className="text-link" disabled={loading} onClick={preview}>{loading?'Loading…':kind==='video'?'Preview video':'Refresh preview'}</button>}</div>}
  {note&&<p className="attachment-result" role="status">{note}</p>}{error&&<p className="attachment-result error" role="alert">{error}</p>}
 </div>;
}
export function ChatAttachments({message,admin=false}){
 const [shown,setShown]=useState(4),files=message.attachments||[],media=files.filter(f=>mediaKind(f)!=='document'),docs=files.filter(f=>mediaKind(f)==='document');
 if(!files.length)return null;
 return <div className="chat-attachments">{message.attachment_project_title&&<p className="attachment-project">{message.attachment_project_title}</p>}{media.length>0&&<><div className={'attachment-media-grid '+(media.length===1?'single':'')}>{media.slice(0,shown).map(f=><Attachment key={f.id} file={f} admin={admin}/>)}</div>{media.length>shown&&<button type="button" className="attachment-show-more" onClick={()=>setShown(n=>n+12)}>Show {Math.min(12,media.length-shown)} more · {media.length-shown} remaining</button>}</>}{docs.length>0&&<div className="attachment-documents">{docs.map(f=><Attachment key={f.id} file={f} admin={admin}/>)}</div>}</div>;
}
export function SelectionPreview({entry,onRemove,disabled}){
 const [url,setUrl]=useState(''),image=/^image\/(jpeg|png|gif|webp|avif|bmp)$/i.test(entry.file.type);
 useEffect(()=>{if(!image)return;const value=URL.createObjectURL(entry.file);setUrl(value);return()=>URL.revokeObjectURL(value);},[entry.file,image]);
 return <div className="chat-selection"><div className="chat-selection-picture">{url?<img src={url} alt=""/>:<span aria-hidden="true">{entry.file.type.startsWith('video/')?'▷':'▤'}</span>}</div><div><b>{entry.file.name}</b><small>{fileSize(entry.file.size)} · {entry.posted?'Sent':entry.state==='done'?'Uploaded · adding to chat':entry.state==='sending'?Math.round(entry.sent/Math.max(1,entry.file.size)*100)+'%':entry.message||'Ready to send'}</small></div><button type="button" className="text-link" aria-label={'Remove '+entry.file.name+' from selection'} disabled={disabled} onClick={()=>onRemove(entry.id)}>×</button></div>;
}
