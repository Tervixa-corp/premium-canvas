import React,{useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {prepareDraftPreview} from './draft-preview.js';
import {api,uploadDemoFile} from './client';
import './folder-demos.css';

const FILE_LIMIT=10*1024*1024,TOTAL_LIMIT=100*1024*1024;
const displayDate=value=>new Date(value).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'});
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function included(path){
 return !path.split('/').some(x=>x.startsWith('.')||/^(?:node_modules|src|functions|api|output|coverage|__macosx)$/i.test(x))&&
  !/(?:^|\/)(?:package(?:-lock)?\.json|yarn\.lock|pnpm-lock\.yaml|bun\.lockb?|wrangler\.[^/]+|_worker\.js|_headers|_redirects|_routes\.json|readme(?:\.[^/]+)?|license(?:\.[^/]+)?|server\.[^/]+|vite\.config\.[^/]+|tsconfig[^/]*\.json)$/i.test(path)&&
  !/\.(?:env|pem|key|p12|pfx|sql|sqlite3?|db|bak|log|map|ts|tsx|jsx|py|php|sh|ps1|bat|cmd|exe|dll)$/i.test(path);
}
function selectedWebsite(list){
 const all=Array.from(list).map(file=>({file,path:(file.webkitRelativePath||file.name).split('/').slice(1).join('/')}));
 let prefix='';
 for(const dir of ['dist','build','out'])if(all.some(f=>f.path===dir+'/index.html')){prefix=dir+'/';break;}
 if(!prefix&&all.some(f=>f.path==='package.json')&&all.some(f=>f.path.startsWith('src/')))
  throw new Error('This is a source folder. Select its built dist, build or out folder, or include the built folder before trying again.');
 const files=all.filter(f=>!prefix||f.path.startsWith(prefix)).map(f=>({...f,path:f.path.slice(prefix.length)})).filter(f=>included(f.path));
 if(!files.some(f=>f.path==='index.html'&&f.file.size>0))throw new Error('Select the finished website folder containing index.html, its images, styles and scripts.');
 if(files.length>5000)throw new Error('A demo can include up to 5,000 website files.');
 const large=files.find(f=>f.file.size>FILE_LIMIT);if(large)throw new Error(large.path+' is larger than 10 MB. Compress it before creating the demo.');
 if(files.reduce((n,f)=>n+f.file.size,0)>TOTAL_LIMIT)throw new Error('Keep the finished demo within 100 MB. Compress large images or videos first.');
 return {files:files.sort((a,b)=>a.path==='index.html'?-1:b.path==='index.html'?1:a.path.localeCompare(b.path)),skipped:all.length-files.length};
}
function encodedFile(file){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]||'');reader.onerror=()=>reject(new Error('Could not read '+file.name+'. Select the folder again.'));reader.readAsDataURL(file);});}
export function useDemoExpiry(project){
 const [now,setNow]=useState(Date.now());
 useEffect(()=>{setNow(Date.now());const expiry=new Date(project?.demo_expires_at||0).getTime();if(!expiry)return;const timer=setTimeout(()=>setNow(Date.now()),Math.max(0,expiry-Date.now()+50));return()=>clearTimeout(timer);},[project?.demo_upload_id,project?.demo_expires_at]);
 return !!project?.demo_upload_id&&(project.demo_expired||!project.demo_expires_at||new Date(project.demo_expires_at).getTime()<=now);
}
function BrowserIcon({name}){
 const paths={back:<path d="m14 6-6 6 6 6M8 12h12"/>,forward:<path d="m10 6 6 6-6 6M16 12H4"/>,reload:<><path d="M20 7v5h-5M20 12a8 8 0 1 0-2.4 5.7"/></>,home:<><path d="m3 10 9-7 9 7M5 9v12h14V9M9 21v-8h6v8"/></>,fullscreen:<path d="M9 3H3v6M15 3h6v6M21 15v6h-6M3 15v6h6"/>,desktop:<><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></>,mobile:<><rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/></>,open:<><path d="M14 3h7v7M21 3 10 14M10 3H3v18h18v-7"/></>};
 return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}
function DemoBrowser({source,address='',openAddress=address,title,html,interactive=false,fitViewport=false}){
 const frame=useRef(null),container=useRef(null),history=useRef({entries:[],at:-1,pending:null}),bridge=useRef(null);
 const [navigation,setNavigation]=useState({url:'',back:false,forward:false}),[device,setDevice]=useState('desktop'),[revision,setRevision]=useState(0),[loading,setLoading]=useState(true),[notice,setNotice]=useState('');
 const frameOrigin=source?new URL(source).origin:null;
 const inlinePreview=useMemo(()=>prepareDraftPreview(html),[html]);
 const viewport=useRef(null),[scale,setScale]=useState(.4);
 const dimensions=device==='desktop'?{width:1440,height:900}:{width:390,height:844};
 useLayoutEffect(()=>{
  if(!fitViewport||!viewport.current)return;
  const element=viewport.current;
  const measure=()=>{const width=element.clientWidth-24,height=element.clientHeight-24;if(width>0&&height>0)setScale(Math.min(1,width/dimensions.width,height/dimensions.height));};
  measure();const observer=new ResizeObserver(measure);observer.observe(element);return()=>observer.disconnect();
 },[fitViewport,dimensions.width,dimensions.height]);
 const frameStyle=fitViewport?{position:'absolute',left:'50%',top:'50%',width:dimensions.width,height:dimensions.height,maxWidth:'none',flex:'none',transform:'translate(-50%, -50%) scale('+scale+')',transformOrigin:'center',borderRadius:device==='mobile'?18:6}:undefined;
 function command(action,url){if(!bridge.current||!frame.current?.contentWindow)return false;frame.current.contentWindow.postMessage({type:'canvas-demo-command',action,...(url?{url}:{})},frameOrigin);return true;}
 useEffect(()=>{
  if(!interactive||!frameOrigin)return;
  const listen=event=>{
   if(event.source!==frame.current?.contentWindow||event.origin!==frameOrigin||event.data?.type!=='canvas-demo-navigation')return;
   let current,home;try{current=new URL(event.data.url);home=new URL(event.data.home);}catch{return;}
   if(current.protocol!=='https:'||!current.hostname.endsWith('.tervixa-canvas-demos.pages.dev')||home.origin!==current.origin||current.username||current.password||(frameOrigin.endsWith('.tervixa-canvas-demos.pages.dev')&&current.origin!==frameOrigin))return;
   bridge.current={home:home.href};const h=history.current;
   if(h.pending!==null&&h.entries[h.pending]===current.href){h.at=h.pending;h.pending=null;}
   else if(h.entries[h.at]!==current.href){h.entries=h.entries.slice(0,h.at+1);h.entries.push(current.href);h.at=h.entries.length-1;h.pending=null;}
   setNavigation({url:current.href,back:h.at>0,forward:h.at<h.entries.length-1});setLoading(false);
  };
  window.addEventListener('message',listen);return()=>window.removeEventListener('message',listen);
 },[interactive,frameOrigin]);
 function navigate(direction){const h=history.current,target=h.at+direction;if(target<0||target>=h.entries.length)return;h.pending=target;setLoading(true);command('navigate',h.entries[target]);}
 function restart(home=false){setNotice('');setLoading(true);if(home&&bridge.current){history.current.pending=null;command('navigate',bridge.current.home);}else if(!command('reload'))setRevision(n=>n+1);}
 async function fullscreen(){try{if(document.fullscreenElement===container.current)await document.exitFullscreen();else if(container.current?.requestFullscreen)await container.current.requestFullscreen();else setNotice('Fullscreen is unavailable in this browser. Use Open in a new tab.');}catch{setNotice('Use Open in a new tab for a larger preview.');}}
 let openLink=openAddress||'';
 const selected=navigation.url?new URL(navigation.url):null;
 const page=selected?selected.pathname+selected.search+selected.hash:'/';
 if(openLink&&page!=='/'&&new URL(openLink).pathname.startsWith('/demo/')){const link=new URL(openLink);link.searchParams.set('page',page);openLink=link.href;}
 const currentAddress=address+(page==='/'?'':' · '+page);
 return <div ref={container} className={'demo-browser demo-browser-'+device}>
  <div className="demo-browser-toolbar" aria-label="Website preview browser controls">
   <div className="demo-browser-navigation"><button type="button" aria-label="Go back in the demo" title="Back" disabled={!navigation.back} onClick={()=>navigate(-1)}><BrowserIcon name="back"/></button><button type="button" aria-label="Go forward in the demo" title="Forward" disabled={!navigation.forward} onClick={()=>navigate(1)}><BrowserIcon name="forward"/></button><button type="button" aria-label="Reload the demo" title="Reload" onClick={()=>restart()}><BrowserIcon name="reload"/></button><button type="button" aria-label="Go to the demo home page" title="Home" onClick={()=>{if(bridge.current)restart(true);else {setLoading(true);setRevision(n=>n+1);}}}><BrowserIcon name="home"/></button></div>
   <div className="demo-browser-address" title={currentAddress||'Website draft'}><span aria-hidden="true">◈</span><span>{currentAddress||'Website draft'}</span></div>
   <div className="demo-browser-display"><button type="button" aria-label="Desktop preview" title="Desktop" aria-pressed={device==='desktop'} onClick={()=>setDevice('desktop')}><BrowserIcon name="desktop"/></button><button type="button" aria-label="Mobile preview" title="Mobile" aria-pressed={device==='mobile'} onClick={()=>setDevice('mobile')}><BrowserIcon name="mobile"/></button><button type="button" aria-label="Toggle fullscreen preview" title="Fullscreen" onClick={fullscreen}><BrowserIcon name="fullscreen"/></button>{openLink&&<a href={openLink} target="_blank" rel="noreferrer" aria-label="Open preview in a new tab" title="Open in a new tab"><BrowserIcon name="open"/></a>}</div>
  </div>
  {notice&&<p className="demo-browser-notice" role="status">{notice}</p>}
  {inlinePreview.missing.length>0&&<p className="demo-browser-notice" role="status">Missing draft content: {inlinePreview.missing.join(', ')}. Ask Canvas AI to add these sections or correct their links.</p>}
  <div ref={viewport} className={'demo-browser-viewport'+(fitViewport?' demo-browser-fitted':'')}>{loading&&<div className="demo-browser-loading" role="status"><span className="demo-loading-dot"/>Opening preview…</div>}<iframe ref={frame} style={frameStyle} key={revision} title={title} {...(html?{srcDoc:inlinePreview.html}:{src:source})} sandbox={html?'':interactive?'allow-scripts allow-forms allow-same-origin':'allow-scripts allow-forms'} referrerPolicy="no-referrer" onLoad={()=>{setLoading(false);if(interactive)frame.current?.contentWindow?.postMessage({type:'canvas-demo-command',action:'connect'},frameOrigin);}}/></div>
  <div className="demo-browser-footer"><span>Browse the website’s links and pages here.</span><span>{fitViewport?(device==='mobile'?'Mobile':'Desktop')+' · '+dimensions.width+' × '+dimensions.height+' · '+Math.round(scale*100)+'% fit':device==='mobile'?'Mobile · 390 px':'Desktop preview'}</span></div>
 </div>;
}
export function DemoPreview({project,safeHtml,admin=false,fitViewport=false}){
 const review=admin?project.demo_review:null;
 const active=review?{demo_upload_id:review.id,demo_expires_at:review.expires_at,demo_url:review.preview_url}:project;
 const expired=useDemoExpiry(active);
 if(active.demo_upload_id){
  if(expired)return <div className="preview-empty demo-expired"><span className="demo-clock" aria-hidden="true">◷</span><h3>This demo has expired.</h3><p>{admin?'Create a fresh 24-hour demo from the website folder.':'Ask Hritvik for a fresh demo to continue your review.'}</p>{!admin&&<a className="button secondary" href={'#/chat?user='+project.user_id+'&project='+project.id}>Ask for a fresh demo ↗</a>}</div>;
  return <><div className={'demo-expiry-note'+(review?' demo-owner-review':'')}><span className="demo-clock" aria-hidden="true">◷</span><span>{review?<><b>Ready for your review · not sent yet.</b><br/></>:null}Preview expires <b>{displayDate(active.demo_expires_at)}</b></span></div><DemoBrowser key={review?.id||project.latest_version_id} title={project.title+' website demo'} source={active.demo_url} address={review?.url||project.demo_url} openAddress={review?review.review_url:project.demo_url} interactive fitViewport={fitViewport}/></>;
 }
 if(project.latest_html)return <DemoBrowser key={project.latest_version_id} title={project.title+' preview'} html={safeHtml} fitViewport={fitViewport}/>;
 if(project.demo_url)return <DemoBrowser key={project.latest_version_id||project.demo_url} title={project.title+' demo'} source={project.demo_url} address={project.demo_url} fitViewport={fitViewport}/>;
 return <div className="preview-empty"><img src="/canvas-mark.png" alt=""/><h3>{admin?'No demo shared yet.':project.kind==='ai'?'Describe your first draft.':'Your first demo will appear here.'}</h3><p>{admin?'Select a finished website folder, review the preview, then approve sending it to the customer.':project.kind==='ai'?'A clear description gives the assistant a good place to begin.':'Hritvik will share your demo here after reviewing it.'}</p></div>;
}
const bytesText=value=>value<1024?value+' B':value<1024*1024?(value/1024).toFixed(1)+' KB':(value/1024/1024).toFixed(1)+' MB';
export function FolderDemoUpload({project,task,busy}){
 const input=useRef(null),running=useRef(false),settledUploads=useRef(new Set()),key='canvas-demo-pending-'+project.id;
 const [progress,setProgress]=useState(''),[percent,setPercent]=useState(0),[phase,setPhase]=useState(''),[error,setError]=useState(''),[pending,setPending]=useState(()=>sessionStorage.getItem(key)||''),[result,setResult]=useState(null),[copied,setCopied]=useState(false),[metrics,setMetrics]=useState(null),[uploading,setUploading]=useState(false);
 const review=result?.state==='ready'&&result.id===project.demo_review?.id?null:result?.state==='review'?result:project.demo_review;
 const expired=useDemoExpiry(review?{demo_upload_id:review.id,demo_expires_at:review.expires_at}:null);
 const sharedExpired=useDemoExpiry(project),hasSharedDemo=!!(project.demo_url||project.latest_html);
 const replacing=hasSharedDemo||!!review||!!result;
 const preparingId=project.demo_preparing?.id;
 const pendingId=(settledUploads.current.has(preparingId)?'':preparingId)||pending,link=review||result;
 useEffect(()=>{if(project.demo_review?.id&&project.demo_review.id===pending){sessionStorage.removeItem(key);setPending('');}},[project.demo_review?.id,pending,key]);
 useEffect(()=>{if(project.demo_review?.id&&project.demo_review.id!==result?.id)setResult(project.demo_review);},[project.demo_review?.id]);
 useEffect(()=>{if(result?.state==='review'&&project.demo_upload_id===result.id)setResult({...result,state:'ready',shared:true});},[project.demo_upload_id,result?.id,result?.state]);
 async function waitForDemo(id,initial){
  let response=initial;setPhase('preparing');
  for(let attempt=0;attempt<45;attempt++){
   if(!response||response.state==='deploying')response=await api('demo_status',{id});
   if(['review','ready'].includes(response.state)){settledUploads.current.add(id);sessionStorage.removeItem(key);setPending('');setResult(response);setPhase('complete');setProgress(response.state==='review'?'Upload complete. Review the demo, then approve sending it.':'Demo sent to the customer.');setPercent(100);return;}
   if(response.state!=='deploying'){settledUploads.current.add(id);sessionStorage.removeItem(key);setPending('');throw new Error(response.error||'The demo could not be prepared. Select the folder again.');}
   setProgress('Files uploaded. Preparing the website preview…');setPercent(95);await pause(2500);response=null;
  }
  setProgress('The preview is still being prepared. Click Check demo progress in a moment.');
 }
 async function run(fn){await task(async()=>{try{await fn();}catch(e){setError(e.message);setPhase('failed');throw e;}});}
 async function checkProgress(){if(running.current||busy||!pendingId)return;running.current=true;setError('');try{await run(()=>waitForDemo(pendingId));}finally{running.current=false;}}
 async function upload(event){
  const list=event.target.files;if(!list?.length)return;let selected;
  try{selected=selectedWebsite(list);}catch(e){setError(e.message);return;}
  if(running.current)return;running.current=true;setUploading(true);setError('');setCopied(false);setResult(null);setPercent(0);setPhase('uploading');
  const total=selected.files.reduce((sum,item)=>sum+item.file.size,0);setMetrics({sent:0,total,done:0,count:selected.files.length,skipped:selected.skipped});
  try{await run(async()=>{
   setProgress('Opening the folder upload…');const manifest=Object.fromEntries(selected.files.map(({file,path})=>[path,{size:file.size}]));
   const start=await api('demo_begin',{project_id:project.id,request_id:crypto.randomUUID(),files:manifest});
   let next=0,done=0,stopped=false;const transferred=Array(selected.files.length).fill(0);
   function update(){const sent=transferred.reduce((sum,value)=>sum+value,0);setPercent(Math.round(sent/Math.max(1,total)*85));setMetrics({sent,total,done,count:selected.files.length,skipped:selected.skipped});}
   try{
    const worker=async()=>{try{while(!stopped){const index=next++;if(index>=selected.files.length)return;const item=selected.files[index];setProgress('Uploading website files…');const content=await encodedFile(item.file);let sent=false;
     for(let attempt=0;attempt<3&&!sent&&!stopped;attempt++){try{await uploadDemoFile({id:start.id,path:item.path,content},fraction=>{transferred[index]=Math.max(transferred[index],item.file.size*fraction);update();});sent=true;}catch(e){if(attempt===2){stopped=true;throw e;}setProgress('Reconnecting and retrying a website file…');await pause(500*(attempt+1));}}
     if(sent){done++;transferred[index]=item.file.size;update();}
    }}catch(e){stopped=true;throw e;}};
    const uploads=await Promise.allSettled([worker(),worker()]);const failed=uploads.find(r=>r.status==='rejected');if(failed)throw failed.reason;
   }catch(e){await api('demo_cancel',{id:start.id}).catch(()=>{});setProgress('Upload stopped. Select the folder to try again.');throw e;}
   setPercent(90);setPhase('preparing');setProgress('Files uploaded. Creating the preview…');sessionStorage.setItem(key,start.id);setPending(start.id);
   let response;try{response=await api('demo_finish',{id:start.id});}catch{response={state:'deploying'};}
   await waitForDemo(start.id,response);
  });}finally{running.current=false;setUploading(false);}
 }
 function choose(){if(running.current||busy||uploading||pendingId||!input.current)return;input.current.value='';input.current.click();}
 async function share(){if(!review||running.current||busy||uploading||pendingId||expired)return;running.current=true;setError('');try{await run(async()=>{const response=await api('demo_share',{id:review.id});setResult(response);setProgress(hasSharedDemo?'Replacement approved and sent. '+(project.demo_upload_id?'The same demo link now opens the updated website':'The updated website is now available')+' in the customer’s workspace.':'Approved and sent. The customer can now browse this demo in their workspace.');setPhase('complete');setPercent(100);});}finally{running.current=false;}}
 return <section className="panel folder-demo-panel"><span className="eyebrow">REVIEW, THEN SHARE</span><h3>{replacing?'Update the project demo':'Create a customer demo'}</h3><p>{replacing?'Select the updated website folder to replace the demo. Review the new preview here, then approve sending it to the customer.':'Select the finished website folder. Review the preview and its link here, then approve sending it to the customer.'}</p>
  {hasSharedDemo&&<div className="demo-current-status"><b>{sharedExpired?'Previous shared demo expired':'Current customer demo'}</b>{project.demo_url&&<a href={project.demo_url} target="_blank" rel="noreferrer">{project.demo_url}</a>}<p>{sharedExpired?'Upload a replacement to create a fresh 24-hour preview.':project.demo_expires_at?'Available until '+displayDate(project.demo_expires_at)+'.':'A website draft is already attached to this project.'}</p><p>{project.demo_upload_id?'The demo address stays the same after you approve the replacement. The customer will need to approve the new version.':'The customer will need to approve the new version after you send it.'}</p></div>}
  <input ref={input} className="sr-only" type="file" webkitdirectory="" directory="" multiple disabled={busy||uploading||!!pendingId} tabIndex={-1} aria-label={replacing?'Select the updated website folder to replace the demo':'Select the website folder'} onChange={upload}/>
  <button className="button demo-replace-button" type="button" disabled={busy||uploading||!!pendingId} onClick={choose}>{uploading?(phase==='preparing'?'Preparing preview…':'Uploading folder…'):replacing?'↻ Replace demo':'＋ Create demo link'}</button>
  {pendingId&&!uploading&&<div className="demo-pending-actions"><p className="small">A new preview is being prepared. Check its progress before selecting another folder.</p><button className="button secondary" type="button" disabled={busy} onClick={checkProgress}>Check demo progress ↗</button></div>}
  {progress&&<div className={'demo-progress demo-progress-'+phase} role="status" aria-live="polite"><div className="demo-progress-heading"><b>{phase==='uploading'?'Uploading folder':phase==='preparing'?'Preparing preview':phase==='failed'?'Needs attention':'Ready'}</b><strong>{percent}%</strong></div><progress value={percent} max="100" aria-label="Demo upload and preparation progress"/><p>{progress}</p>{metrics&&<p className="demo-upload-metrics">{bytesText(metrics.sent)} / {bytesText(metrics.total)} sent · {metrics.done} / {metrics.count} files confirmed{metrics.skipped?' · '+metrics.skipped+' development files skipped':''}</p>}<ol className="demo-upload-stages"><li className={phase==='uploading'?'active':'done'}>1. Upload</li><li className={phase==='preparing'?'active':phase==='complete'?'done':''}>2. Prepare</li><li className={phase==='complete'?'active':''}>3. Review & send</li></ol></div>}
  {error&&<p className="demo-error" role="alert">{error}</p>}
  {link&&<div className="demo-link-result"><span className={'demo-share-status'+(review?' pending':'')}>{review?hasSharedDemo?'Replacement awaiting your approval':'Awaiting your approval':'Sent to customer ✓'}</span><b>Generated demo link</b>{review?<code>{link.url}</code>:<a href={link.url} target="_blank" rel="noreferrer">{link.url}</a>}<p className="small">Expires {displayDate(link.expires_at)}. The 24 hours start when the preview is created.</p>{review&&<><p className="small">Review the website in the preview beside this panel. Sending activates this link, adds it to the project conversation and opens this version in the customer’s demo space.</p><button className="button demo-send-button" type="button" disabled={busy||uploading||!!pendingId||expired} onClick={share}>{expired?'Demo expired · replace demo above':hasSharedDemo?'Approve replacement and send ↗':'Approve and send to customer ↗'}</button></>}<button className="button secondary" type="button" onClick={async()=>{try{await navigator.clipboard.writeText(link.url);setCopied(true);}catch{setError('Copy the demo address shown above.');}}}>{copied?'Link copied ✓':'Copy demo link'}</button>{review&&<p className="small">The generated address switches to this version after you approve sending it.</p>}</div>}
  {hasSharedDemo&&!sharedExpired&&(review||uploading||pendingId)&&<p className="small">The customer can view the current shared demo until its expiry while you prepare and review the replacement.</p>}
  <details className="demo-folder-help"><summary>Folder requirements & limits</summary><p className="small">Use a folder containing index.html, or a built dist folder. Select only customer website files: preview addresses are unlisted, shareable links.</p><p className="small">Up to 100 MB per demo, 10 MB per file and 5,000 files. The free pilot allows 10 demos per day across the studio. Demos use no customer credits.</p></details>
 </section>;
}
