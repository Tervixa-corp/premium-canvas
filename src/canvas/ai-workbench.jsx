import {creditText} from '../shared/ai-usage.js';
import React,{useEffect,useId,useRef,useState} from 'react';
import {LayoutGroup,useReducedMotion} from 'framer-motion';
import {api} from './client';
import {DemoPreview} from './folder-demos';
import {ConsoleIcon,ConsoleIndicator,PromptComposer} from './workspace-ui';
import './ai-workbench.css';

function Icon({name}) {
 const paths={preview:<><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9h18M7 6.5h.01M10 6.5h.01"/></>,code:<><path d="m8 6-6 6 6 6m8-12 6 6-6 6m-3-15-2 18"/></>,web:<><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></>,history:<><path d="M4 7a9 9 0 1 1-1 8M3 3v5h5m4-1v5l3 2"/></>,settings:<><path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="10" cy="18" r="2"/></>,arrow:<path d="m8 4 8 8-8 8"/>,spark:<path d="m12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z"/>};
 return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]||paths.spark}</svg>;
}
const stageNames={
 preparing:'Preparing request',model:'Selecting a model',generating:'Generating draft',validating:'Checking output',
 fallback:'Trying another model',saving:'Saving draft',completed:'Draft saved',failed:'Request ended'
};
const stageIcons={preparing:'activity',model:'spark',generating:'spark',validating:'shield',fallback:'activity',saving:'folder',completed:'check',failed:'close'};
const requestActivity=request=>Array.isArray(request?.ai_activity)?request.ai_activity.filter(item=>item&&Object.prototype.hasOwnProperty.call(stageNames,item.phase)&&typeof item.message==='string'):[];

function mergeActivity(persisted,live){
 const items=[...requestActivity(persisted),...requestActivity(live)];
 return [...new Map(items.map(item=>[`${item.phase}:${item.at}:${item.message}`,item])).values()]
  .sort((a,b)=>String(a.at||'').localeCompare(String(b.at||'')));
}

function AiReply({request}){
 const activity=requestActivity(request);
 const last=activity.at(-1);
 const pending=request.state==='pending';
 const text=request.state==='completed'?(request.ai_reply||'Your draft is saved. Review it in Preview or inspect its source in Code.'):pending?(last?.message||'Sending your request. Progress will appear here when Canvas receives an update.'):(last?.phase==='failed'&&last.message||'This request did not finish. Its credits were returned.');
 return <>
  <p className="ai-reply-text" aria-live={pending?'polite':'off'}>{text}</p>
  {request.state==='completed'&&Array.isArray(request.ai_changes)&&request.ai_changes.length>0&&<ul className="ai-reply-changes">{request.ai_changes.map((change,index)=><li key={index}>{change}</li>)}</ul>}
  {activity.length>0&&<details className="ai-request-activity" open={pending}>
   <summary><ConsoleIcon name="activity" size={15}/><b>{pending?'Generation in progress':'Generation activity'}</b><span>{activity.length} {activity.length===1?'update':'updates'}</span></summary>
   <ol>{activity.map((item,index)=><li key={`${item.phase}:${item.at}:${index}`} data-phase={item.phase} data-current={pending&&item===last}>
    <span className="ai-activity-icon"><ConsoleIcon name={stageIcons[item.phase]} size={13}/></span>
    <div><header><b>{stageNames[item.phase]}</b>{item.at&&<time dateTime={item.at}>{new Date(item.at).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',second:'2-digit'})}</time>}</header><p>{item.message}</p></div>
   </li>)}</ol>
  </details>}
 </>;
}
function CodeViewer({project,onNotice}) {
 const [file,setFile]=useState('html');
 const html=project.latest_html||'';
 const css=[...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(match=>match[1].trim()).join('\n\n');
 const source=file==='html'?html:css;
 async function copy(){try{await navigator.clipboard.writeText(source);onNotice('Source copied.');}catch{onNotice('Copy is unavailable. Select the code or download the file.');}}
 function download(){const blob=new Blob([source],{type:file==='html'?'text/html;charset=utf-8':'text/css;charset=utf-8'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=file==='html'?'index.html':'styles.css';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 return <section className="ai-code-view" aria-label="Website source"><div className="ai-code-toolbar"><div role="group" aria-label="Source file"><button aria-pressed={file==='html'} onClick={()=>setFile('html')}>index.html</button><button aria-pressed={file==='css'} onClick={()=>setFile('css')}>Styles</button></div><div><button disabled={!source} onClick={copy}>Copy</button><button disabled={!source} onClick={download}>Download ↓</button></div></div>{source?<div className="ai-code-scroll"><pre><code>{source.split('\n').map((line,index)=><span className="ai-code-line" key={index}><span className="ai-line-number" aria-hidden="true">{index+1}</span><span>{line||' '}</span></span>)}</code></pre></div>:<div className="ai-pane-empty"><Icon name="code"/><h3>{html?'No inline styles in this draft':'Source appears after your first draft'}</h3><p>Saved website code is available here for viewing and download.</p></div>}<div className="ai-pane-footer">Read-only source · ask Canvas AI to make changes.</div></section>;
}
function WebBrowser() {
 const [input,setInput]=useState(''),[entries,setEntries]=useState([]),[position,setPosition]=useState(-1),[error,setError]=useState(''),[revision,setRevision]=useState(0),[loading,setLoading]=useState(false);
 const url=entries[position]||'';
 function visit(event){event.preventDefault();setError('');try{const value=new URL(/^https:\/\//i.test(input.trim())?input.trim():'https://'+input.trim());if(value.protocol!=='https:'||value.username||value.password||value.origin===location.origin||!value.hostname.includes('.'))throw new Error('Enter an external HTTPS website address.');setEntries([...entries.slice(0,position+1),value.href]);setPosition(position+1);setInput(value.href);setLoading(true);}catch(e){setError(e.message||'Enter a valid HTTPS address.');}}
 function move(next){setPosition(next);setInput(entries[next]);setLoading(true);}
 return <section className="ai-web-view" aria-label="Web browser"><form className="ai-web-address" onSubmit={visit}><div><button type="button" aria-label="Previous address" disabled={position<=0} onClick={()=>move(position-1)}>←</button><button type="button" aria-label="Next address" disabled={position>=entries.length-1} onClick={()=>move(position+1)}>→</button><button type="button" aria-label="Reload website" disabled={!url} onClick={()=>{setRevision(n=>n+1);setLoading(true);}}>↻</button></div><label className="sr-only" htmlFor="ai-web-url">Website address</label><input id="ai-web-url" type="text" inputMode="url" value={input} maxLength={2000} onChange={e=>setInput(e.target.value)} placeholder="https://example.com"/><button type="submit" disabled={!input.trim()}>Go</button></form><div className="ai-web-help"><span>Some websites block embedded viewing.</span>{url?<a href={url} target="_blank" rel="noopener noreferrer">Open in a new tab ↗</a>:<a href="https://www.google.com/" target="_blank" rel="noopener noreferrer">Search the web ↗</a>}</div>{error&&<p className="ai-inline-notice error" role="alert">{error}</p>}{url?<div className="ai-web-frame">{loading&&<span className="ai-web-loading" role="status">Opening website…</span>}<iframe key={url+revision} src={url} title="External website" sandbox="allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox" referrerPolicy="no-referrer" onLoad={()=>setLoading(false)}/></div>:<div className="ai-pane-empty"><Icon name="web"/><h3>Explore your references</h3><p>Enter a website address above, or search in a new browser tab.</p></div>}<div className="ai-pane-footer">Browsing is manual. Web content is not automatically sent to the AI.</div></section>;
}

export function AiWorkbench({project,credits,cost,activePlan,busy,canGenerate,prompt,setPrompt,submit,requests,historyError,loadHistory,optimistic,error,note,safeHtml,operate,settings,chooseIdea,attachments,onAttachments,onRemove}) {
 const [tool,setTool]=useState('preview'),[mobilePane,setMobilePane]=useState('chat'),[copiedNote,setCopiedNote]=useState('');
 const toolsGroup=useId(),panesGroup=useId(),reduce=useReducedMotion();
 const conversation=useRef(null),textarea=useRef(null),atBottom=useRef(true);
 const history=optimistic?(requests.some(request=>request.id===optimistic.id)?requests.map(request=>request.id===optimistic.id&&request.state==='pending'?{...request,ai_activity:mergeActivity(request,optimistic)}:request):[...requests,optimistic]):requests;
 const pendingRequest=history.filter(request=>request.state==='pending').at(-1),pending=Boolean(pendingRequest);
 const currentStage=requestActivity(pendingRequest).at(-1);
 const workingText=pending?(stageNames[currentStage?.phase]||'Sending request'):busy?'Preparing request':'';
 useEffect(()=>{if(atBottom.current&&conversation.current)conversation.current.scrollTop=conversation.current.scrollHeight;},[history.length,history.at(-1)?.state,history.at(-1)?.ai_activity?.length,busy]);
 useEffect(()=>{if(!copiedNote)return;const timer=setTimeout(()=>setCopiedNote(''),4000);return()=>clearTimeout(timer);},[copiedNote]);
 function focusPrompt(text){chooseIdea(text);setMobilePane('chat');setTimeout(()=>textarea.current?.focus(),0);}
 const tools=[['preview','preview','Preview'],['code','code','Code'],['web','web','Web'],['versions','history','Versions'],['project','settings','Project']];
 async function restore(id){await operate(async()=>{await api('restore_version',{project_id:project.id,version_id:id});setTool('preview');return 'Draft restored. You can launch it when ready.';});}
 return <div className="ai-workbench" data-mobile-pane={mobilePane}>
  <LayoutGroup id={panesGroup}><div className="ai-mobile-pane-toggle cc-segment" role="group" aria-label="Workspace panel">
   {[['chat','AI conversation'],['tools','Preview & tools']].map(([id,label])=><button key={id} className={mobilePane===id?'is-active':''} aria-pressed={mobilePane===id} onClick={()=>setMobilePane(id)}>{mobilePane===id&&<ConsoleIndicator id="ai-pane" reduce={reduce}/>}<span>{label}</span></button>)}
  </div></LayoutGroup>
  <div className="ai-workbench-layout">
   <section className="ai-chat-pane" aria-label="AI conversation"><div className="ai-chat-heading"><span><Icon name="spark"/>{project.title}</span><button onClick={loadHistory} disabled={busy} title="Refresh saved requests" aria-label="Refresh saved requests">↻</button></div>
    <div className="ai-chat-messages" ref={conversation} onScroll={()=>{const element=conversation.current;atBottom.current=element.scrollHeight-element.scrollTop-element.clientHeight<100;}}>
     {historyError&&<div className="ai-inline-notice error" role="alert">{historyError}</div>}
     {!history.length&&<div className="ai-chat-welcome"><span className="ai-welcome-symbol"><Icon name="spark"/></span><h2>{project.latest_html?'Keep shaping your website':'Let’s build your first draft'}</h2><p>{project.latest_html?'Ask for a change and review the result alongside this conversation.':'Describe your website. The preview and source will appear on the right.'}</p><button onClick={()=>focusPrompt(project.latest_html?'Make the website easier to use on mobile. Preserve the content and working links.':'Create a modern, mobile-friendly website from my project brief.')}>{project.latest_html?'Improve the mobile layout':'Use my project brief'} <Icon name="arrow"/></button></div>}
     {history.map(request=><article className="ai-chat-exchange" key={request.id}><div className="ai-chat-user"><div>You <time dateTime={request.created_at}>{new Date(request.created_at).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</time></div><p>{request.ai_prompt||'An earlier website request.'}</p></div><div className={'ai-chat-assistant '+request.state}><span className="ai-assistant-symbol"><Icon name="spark"/></span><div><b>Canvas AI</b><AiReply request={request}/><span className="ai-chat-metadata">{request.state==='completed'?creditText(request.cost)+' credits used':request.state==='failed'?'Credits returned':'Working…'}{request.ai_version_id&&request.ai_version_id===project.latest_version_id?' · current draft':''}</span>{request.state==='completed'&&request.ai_version_id&&<div className="ai-chat-reply-actions">{request.ai_version_id===project.latest_version_id?<button onClick={()=>{setTool('preview');setMobilePane('tools');}}>View draft ↗</button>:project.versions?.some(version=>version.id===request.ai_version_id)&&<button disabled={busy||pending} onClick={()=>restore(request.ai_version_id)}>Restore this version</button>}</div>}</div></div></article>)}
     {busy&&!pending&&<div className="ai-chat-working" role="status"><Icon name="spark"/>Preparing your request…</div>}
     {error&&<div className="ai-inline-notice error" role="alert">{error}</div>}{note&&<div className="ai-inline-notice" role="status">{note}</div>}
    </div>
    <div className="ai-chat-compose-area">{!activePlan&&<div className="ai-inline-notice">AI access is awaiting payment or has expired. <button onClick={()=>{setTool('project');setMobilePane('tools');}}>View project plan</button></div>}
     <form onSubmit={submit} aria-busy={busy||pending}>
      <PromptComposer compact ref={textarea} value={prompt} onChange={setPrompt} disabled={busy||pending} workingText={workingText} canSubmit={canGenerate} attachments={attachments} onAttachments={onAttachments} onRemove={onRemove} label="Describe your website or next edit" placeholder={project.latest_html?'What would you like to change?':'Describe the website you want to build…'} submitLabel={project.latest_html?'Make this edit':'Create website'}/>
     </form>
     <div className="ai-chat-compose-caption"><span>Up to {creditText(cost)} credits reserved</span><span>Ctrl / ⌘ + Enter to send</span></div>
    </div>
   </section>
   <section className="ai-tools-pane" aria-label="Website preview and tools"><div className="ai-tool-bar"><LayoutGroup id={toolsGroup}><nav className="ai-tool-tabs cc-segment" aria-label="Workspace tools">{tools.map(([id,icon,label])=><button key={id} type="button" className={tool===id?'is-active':''} aria-pressed={tool===id} onClick={()=>setTool(id)}>{tool===id&&<ConsoleIndicator id="ai-tool" reduce={reduce}/>}<Icon name={icon}/><span>{label}</span></button>)}</nav></LayoutGroup><div className="ai-tool-bar-actions"><span className="ai-wallet">✦ {creditText(credits)} credits</span><a className="ai-launch" href={'#/domains?project='+project.id}>Launch ↗</a></div></div>{copiedNote&&<div className="ai-inline-notice" role="status">{copiedNote}</div>}
    <div className={'ai-tool-content ai-tool-'+tool}>
     {tool==='preview'&&<div className="ai-preview-fill"><DemoPreview project={project} safeHtml={safeHtml} fitViewport/></div>}
     {tool==='code'&&<CodeViewer project={project} onNotice={setCopiedNote}/>}
     {tool==='web'&&<WebBrowser/>}
     {tool==='versions'&&<div className="ai-versions-view"><h2>Saved drafts</h2><p>Restore any saved draft to continue editing or launch it.</p>{project.versions?.length?<ol>{project.versions.map(version=><li key={version.id}><Icon name="history"/><div><b>{version.label}</b><span>{new Date(version.created_at).toLocaleString()}</span></div><button disabled={busy||pending||version.demo_expired||version.id===project.latest_version_id} onClick={()=>restore(version.id)}>{version.id===project.latest_version_id?'Current':version.demo_expired?'Expired':'Restore'}</button></li>)}</ol>:<div className="ai-pane-empty"><Icon name="history"/><h3>No saved draft yet</h3><p>Your successful drafts will be kept here.</p></div>}</div>}
     {tool==='project'&&<div className="ai-workbench-settings">{settings}</div>}
    </div>
   </section>
  </div>
 </div>;
}
