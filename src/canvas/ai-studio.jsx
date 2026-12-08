import React,{useCallback,useEffect,useRef,useState} from 'react';
import DOMPurify from 'dompurify';
import {api,generate,route,visiblePoll} from './client';
import {creditPlans,humanPlans,money} from './plans';
import {checkout,date} from './commerce';
import {DemoPreview} from './folder-demos';
import './ai-studio.css';
import {AiWorkbench} from './ai-workbench';
import {PromptComposer} from './workspace-ui';
import {uploadFile} from './file-transfer';
import {cloudflareModelKeys} from '../shared/ai-models';
import {creditQuote,creditText,aiCreditRate} from '../shared/ai-usage.js';


const Link=({to,children,secondary=false})=><a className={'button '+(secondary?'secondary':'')} href={'#'+to}>{children}</a>;
const Note=({children,error=false})=>children?<div className={'notice '+(error?'error':'')} role={error?'alert':'status'}>{children}</div>:null;
function Spark(){return <svg width="26" height="26" viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="m16 3 3.6 7.4L28 12l-5.8 6.4.8 8.6-7-4.1-7 4.1.8-8.6L4 12l8.4-1.6L16 3Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"/><circle cx="16" cy="16" r="3.5" fill="currentColor"/></svg>;}
const ideas=[
 ['Small business','Create a warm, modern website for my small business. Include an introduction, services, customer reviews and a contact link. Use a clear layout that works on phones.'],
 ['Portfolio','Create a minimal portfolio for my creative work. Include an introduction, selected projects, an about section and a contact link, with elegant spacing and a mobile-friendly gallery.'],
 ['Café','Create a welcoming café website with a menu, opening hours, a location section and a WhatsApp enquiry link. Use warm colours and a clean mobile layout.'],
 ['A fresh look','Improve the existing page with clearer headings, better spacing, a modern light colour palette and a mobile-friendly layout. Preserve its content and working links.']
];
function startPrompt(){try{const saved=sessionStorage.getItem('canvas-start-prompt')||'';if(saved.startsWith('{')){try{const data=JSON.parse(saved);if(typeof data.prompt==='string')return data.prompt.slice(0,3000);}catch{}}return saved.slice(0,3000);}catch{return '';}}
const wallet=(p,data)=>Number(p?.billing_model==='project'?p.ai_credits:data.profile.credits)||0;

function AiPlanOptions({project,data,annual,setAnnual,selected,onSelect,operate,busy}){
 const first=!data.profile.first_project_id&&!data.projects?.length;
 const activePaid=project&&['pro','ultra'].includes(project.ai_plan)&&new Date(project.ai_plan_until)>new Date();
 const current=project?.ai_plan||project?.requested_plan||selected;
 async function buy(p){await operate(async()=>{const outcome=await checkout(p.id,annual?'yearly':'monthly',()=>Promise.resolve(),undefined,project.id);return outcome?.cancelled?'Checkout closed. Your current plan is unchanged.':'Your verified plan is now recorded for this project.';});}
 return <section className="ai-plan-options" aria-labelledby="ai-plans-heading"><div className="ai-section-heading"><div><h3 id="ai-plans-heading">AI plans & credits</h3></div><div className="billing-toggle" role="group" aria-label="AI billing period"><button type="button" className={!annual?'active':''} aria-pressed={!annual} disabled={busy} onClick={()=>setAnnual(false)}>Monthly</button><button type="button" className={annual?'active':''} aria-pressed={annual} disabled={busy} onClick={()=>setAnnual(true)}>Yearly</button></div></div>
  {!data.paid_ai_ready&&<Note>Paid AI plans and credit packs are paused during the free pilot. Your eligible first-project trial can still use its welcome credits.</Note>}
  {activePaid&&<p className="small">Your paid AI period is active until {date(project.ai_plan_until)}. Renew or change plans after that period ends; your current monthly allowance continues.</p>}
  <div className="ai-plan-grid">{creditPlans.map(p=>{
   const trial=p.id==='trial',chosen=current===p.id;
   const available=trial?!project&&first:data.paid_ai_ready&&(project?data.payment_ready&&!activePaid:true);
   return <article className={'ai-plan-card'+(chosen?' selected':'')} key={p.id}><div><span>{trial?'First project only':p.label}</span>{chosen&&<b>{project?'Current plan':'Selected'}</b>}</div><h4>{p.name}</h4><strong>{money(trial?0:p[annual?'yearly':'monthly'])}<small>{trial?'first 30 days':annual?'/ year':'/ month'}</small></strong><p>{p.credits} {trial?'welcome credits, once':'credits each month'} · one website project</p><ul>{p.features.slice(0,3).map(f=><li key={f}>{f}</li>)}</ul><button className="button secondary" type="button" disabled={busy||!available} onClick={()=>project?buy(p):onSelect(p.id)}>{trial?project&&chosen?'Current trial':first?'Use my first trial':'First-project offer used':!data.paid_ai_ready?'Coming after the free pilot':activePaid?'Available after current period':project?'Choose '+p.name:chosen?'Selected':'Choose '+p.name}</button></article>;
  })}</div><p className="small">One project per plan. Credits renew monthly on paid plans, including yearly plans. This uses the studio’s shared free AI capacity. AI drafts are basic websites; backend, payments and custom application work need a human website scope.</p>
 </section>;
}

function HumanHandoff({project,data,operate,busy}){
 const [open,setOpen]=useState(false),[selected,setSelected]=useState('launch'),[agreed,setAgreed]=useState(false);
 const p=humanPlans.find(p=>p.id===selected),first=!!project&&data.profile.first_project_id===project.id;
 async function convert(mode){await operate(async()=>{const result=await api('ai_handoff',{project_id:project.id,plan:selected,mode});route('/workspace?project='+result.project.id);return '';});}
 return <section className="ai-human-handoff"><div className="ai-human-heading"><span className="ai-human-avatar" aria-hidden="true">H</span><div><h3>Want Hritvik to finish your website?</h3><p>Switch this project to a human plan with included care.</p></div></div><div className="ai-human-actions"><button className="button" type="button" aria-expanded={open} disabled={busy} onClick={()=>setOpen(v=>!v)}>{open?'Close human plan choices':'Switch to a human website'} <span aria-hidden="true">↗</span></button>{project&&<Link to={'/chat?user='+project.user_id+'&project='+project.id} secondary>Start conversation ↗</Link>}{!project&&<p className="small">Create and name your AI project first, or <a href="#/new">choose a human website plan now</a>.</p>}</div>
  {open&&<div className="ai-handoff-choices"><div className="ai-human-plan-grid">{humanPlans.map(plan=><button className={'ai-human-plan'+(selected===plan.id?' selected':'')} type="button" key={plan.id} disabled={busy} aria-pressed={selected===plan.id} onClick={()=>{setSelected(plan.id);setAgreed(false);}}><span>{plan.name}</span><strong>{plan.quote_required?'Quoted by Hritvik':money(plan.price)}</strong><small>{plan.care_days} days of included care</small><p>{plan.description}</p></button>)}</div><ul className="ai-handoff-scope">{p.features.map(f=><li key={f}>{f}</li>)}</ul><p className="small">Your project name, AI draft, version history, conversations, domains and files stay together. Human work has its own price; AI credits are not payment for a human website. AI editing stops for this project after you switch. Domain and provider charges are extra.</p>{project?.public_url&&<p className="small">Your earlier published AI version stays online while the human website is prepared. Included care starts when the human website launches.</p>}<label className="agreement"><input type="checkbox" checked={agreed} disabled={busy||!project} onChange={e=>setAgreed(e.target.checked)}/>I understand the selected scope and want Hritvik to continue this project as a human website.</label><div className="ai-human-actions">{first&&!p.quote_required&&<button className="button secondary" disabled={busy||!project||!agreed} onClick={()=>convert('try')}>Switch with Try and pay ↗</button>}<button className="button" disabled={busy||!project||!agreed} onClick={()=>convert(p.quote_required?'quote':'buy')}>{p.quote_required?'Switch & request an Advanced quote':'Switch to '+p.name+' · '+money(p.price)} ↗</button></div><p className="small">Switching does not charge you. Agree the scope and complete payment through your human project. Advanced receives a written price from Hritvik.</p></div>}
 </section>;
}

export function AiStudio({project,data,refresh,planId}){
 const first=!data.profile.first_project_id&&!data.projects?.length;
 const [created,setCreated]=useState(null),[title,setTitle]=useState(''),[prompt,setPrompt]=useState(()=>project?'':startPrompt());
 const [attachments,setAttachments]=useState([]),attachmentUrls=useRef(new Set()),uploadController=useRef(null);
 useEffect(()=>()=>{uploadController.current?.abort();for(const url of attachmentUrls.current)URL.revokeObjectURL(url);},[]);
 const [selected,setSelected]=useState(creditPlans.some(p=>p.id===planId)?planId:first?'trial':'pro'),[annual,setAnnual]=useState(project?.selected_period==='yearly'),[showPlans,setShowPlans]=useState(false);
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[note,setNote]=useState(''),[requests,setRequests]=useState([]),[historyError,setHistoryError]=useState(''),[optimistic,setOptimistic]=useState(null);
 const model='auto';
 const running=useRef(false),creationRequest=useRef(crypto.randomUUID()),createdRef=useRef(null),composer=useRef(null),historySignature=useRef('');
 const availableKeys=data.ai_models||cloudflareModelKeys;
 const p=project||created,projectId=p?.id,credits=p?wallet(p,data):Math.min(Number(data.profile.credits)||0,100);
 useEffect(()=>{if(!p){try{if(prompt)sessionStorage.setItem('canvas-start-prompt',prompt);else sessionStorage.removeItem('canvas-start-prompt');}catch{}}},[prompt,p?.id]);
 const cost=creditQuote({brief:p?.brief||prompt.trim(),html:p?.latest_html||''},prompt.trim(),model,availableKeys).maxCredits;
 const aiUntil=p?(p.billing_model==='project'?p.ai_plan_until:data.profile.plan_until):null;
 const activePlan=!p||!!aiUntil&&new Date(aiUntil)>new Date();
 const pending=requests.some(request=>request.state==='pending');
 const creationAvailable=first&&selected==='trial'||selected!=='trial'&&data.paid_ai_ready;
 const canGenerate=!pending&&(p?activePlan&&credits>=cost:creationAvailable&&title.trim().length>0&&(selected!=='trial'||credits>=cost));
 const safeHtml=DOMPurify.sanitize(p?.latest_html||'',{WHOLE_DOCUMENT:true,ADD_TAGS:['style'],FORBID_TAGS:['script','iframe','object','embed','base'],FORBID_ATTR:['srcdoc']});
 const loadHistory=useCallback(async()=>{if(!projectId)return;try{const d=await api('ai_history',{project_id:projectId});const signature=d.requests.map(request=>request.id+':'+request.state).join('|');const changed=historySignature.current&&signature!==historySignature.current;historySignature.current=signature;setRequests(d.requests);setHistoryError('');if(changed)await refresh();}catch(e){setHistoryError(e.message);}},[projectId,refresh]);
 useEffect(()=>{setRequests([]);setHistoryError('');historySignature.current='';loadHistory();},[loadHistory]);
 useEffect(()=>visiblePoll(loadHistory,busy||pending?5000:30000),[loadHistory,busy,pending]);
 useEffect(()=>{if(p?.latest_version_id)loadHistory();},[p?.latest_version_id,loadHistory]);
 async function sync(id=projectId){const next=await refresh();if(id&&!project){const saved=next?.projects?.find(x=>x.id===id);if(saved){setCreated(saved);createdRef.current=saved;}}return next;}
 async function operate(fn){if(running.current)return false;running.current=true;setBusy(true);setError('');setNote('');try{const message=await fn();await sync(createdRef.current?.id||projectId);await loadHistory();if(message)setNote(message);return true;}catch(e){setError(e.message);await sync(createdRef.current?.id||projectId).catch(()=>{});await loadHistory();return false;}finally{running.current=false;setBusy(false);}}
 async function submit(event){event.preventDefault();if(!canGenerate||!prompt.trim()||running.current)return;const instructions=prompt.trim(),name=title.trim();
  await operate(async()=>{let target=p||createdRef.current;
   if(!target){const d=await api('create_planned_project',{title:name,brief:instructions,plan:selected,mode:selected==='trial'?'try':'buy',period:selected==='trial'?'once':annual?'yearly':'monthly',request_id:creationRequest.current});target=d.project;createdRef.current=target;
    if(selected!=='trial'){if(!data.payment_ready){await sync(target.id);route('/ai?project='+target.id);return 'Your AI project is saved. Payment must be connected before this plan can generate.';}const paid=await checkout(selected,annual?'yearly':'monthly',()=>Promise.resolve(),undefined,target.id);if(paid?.cancelled){await sync(target.id);route('/ai?project='+target.id);return 'Your project is saved; payment is pending.';}}
   }
   try{sessionStorage.removeItem('canvas-start-prompt');}catch{}
   if(attachments.length){
    if(!project)setCreated(target);
    uploadController.current=new AbortController();
    for(const entry of attachments){
     try{await uploadFile(entry,target.id,{signal:uploadController.current.signal});}
     catch(e){throw new Error('Your project is saved, but '+entry.file.name+' could not finish uploading. Retry your prompt or use this project’s Files panel. '+e.message);}
    }
    for(const entry of attachments){if(entry.url){URL.revokeObjectURL(entry.url);attachmentUrls.current.delete(entry.url);}}
    setAttachments([]);
   }
   const requestId=crypto.randomUUID();setOptimistic({id:requestId,ai_prompt:instructions,state:'pending',cost,ai_billing_version:aiCreditRate.version,ai_reserved_credits:cost,first_generation:!target.latest_version_id,created_at:new Date().toISOString(),ai_requested_model:model});
   if(!project)setCreated(target);
   try{const result=await generate({project_id:target.id,prompt:instructions,model,request_id:requestId,max_credits:cost},update=>setOptimistic(current=>current?.id===requestId?{...current,ai_activity:[...(current.ai_activity||[]),update].slice(-20)}:current));await sync(target.id);setPrompt('');return result.pending?(result.message||'Your request is still being prepared. Its status will update in the conversation.'):'Draft saved'+(result.model?' · '+result.model:'')+'. Review the result in Preview.';}
   finally{setOptimistic(null);if(!project){await sync(target.id).catch(()=>{});route('/ai?project='+target.id);}}
  });
 }
 function addReferenceFiles(files){
  setError('');
  if(attachments.length+files.length>6){setError('Choose up to six reference files for this prompt.');return;}
  if(files.some(file=>file.size>1073741824)){setError('Each reference file must be 1 GB or smaller.');return;}
  setAttachments(current=>[...current,...files.map(file=>{const url=file.type.startsWith('image/')?URL.createObjectURL(file):null;if(url)attachmentUrls.current.add(url);return {id:crypto.randomUUID(),file,url};})]);
 }
 function removeReferenceFile(id){setAttachments(current=>current.filter(entry=>{if(entry.id!==id)return true;if(entry.url){URL.revokeObjectURL(entry.url);attachmentUrls.current.delete(entry.url);}return false;}));}
 function chooseIdea(text){setPrompt(text);composer.current?.focus();}
 if(p&&p.kind!=='ai')return <section className="panel"><h2>This project is now a human website.</h2><p>Continue your conversation and demo review in the project workspace.</p><Link to={'/workspace?project='+p.id}>Open the human project ↗</Link></section>;
 const options=<AiPlanOptions project={p} data={data} annual={annual} setAnnual={setAnnual} selected={selected} onSelect={setSelected} operate={operate} busy={busy||pending}/>;
 const handoff=<HumanHandoff project={p} data={data} operate={operate} busy={busy||pending}/>;
 if(p)return <AiWorkbench project={p} credits={credits} cost={cost} activePlan={activePlan} busy={busy} canGenerate={canGenerate} prompt={prompt} setPrompt={setPrompt} submit={submit} requests={requests} historyError={historyError} loadHistory={loadHistory} optimistic={optimistic} error={error} note={note} safeHtml={safeHtml} operate={operate} chooseIdea={chooseIdea} attachments={attachments} onAttachments={addReferenceFiles} onRemove={removeReferenceFile} settings={<><div className="ai-workbench-project-summary"><h2>Project plan</h2><b>{creditText(credits)} credits</b><p>{aiUntil?'AI access until '+date(aiUntil):'Payment activates this project'}</p><a href={'#/domains?project='+p.id}>Choose a website address ↗</a></div>{options}{handoff}</>}/>;
 return <div className="ai-studio ai-studio-new">
  <div className="ai-studio-top"><Link to="/workspace" secondary>← All projects</Link></div>
  <section className="ai-idea-space"><h2>Build with Canvas AI</h2><p className="ai-studio-intro">Name your project and describe the website you want.</p><Note error>{error}</Note><Note>{note}</Note>
   {!first&&<Note>Your first-project offer has been used. Continue an existing project below. Paid AI projects are {data.paid_ai_ready?'available with their own plan':'paused during the free pilot'}.</Note>}
   {data.projects?.some(item=>item.kind==='ai')&&<div className="ai-existing-projects">{data.projects.filter(item=>item.kind==='ai').map(item=><Link key={item.id} to={'/ai?project='+item.id} secondary>Continue {item.title} ↗</Link>)}</div>}
   <form className="ai-idea-form" onSubmit={submit} aria-busy={busy}><label className="ai-project-name">Project name<input value={title} onChange={event=>setTitle(event.target.value)} maxLength="100" required disabled={busy} placeholder="My bakery, Asha’s portfolio…" autoComplete="off"/></label>
    <PromptComposer ref={composer} value={prompt} onChange={setPrompt} disabled={busy} workingText={busy?'Preparing project':''} canSubmit={canGenerate} attachments={attachments} onAttachments={addReferenceFiles} onRemove={removeReferenceFile}/>
    <div className="ai-composer-help"><span>Up to {creditText(cost)} credits reserved</span><span>Ctrl / ⌘ + Enter to send</span></div>
   </form>{busy&&<div className="ai-working" role="status"><i/><span>Preparing your first website draft…</span></div>}
   <div className="ai-idea-chips" aria-label="Prompt ideas">{ideas.slice(0,3).map(([label,text])=><button type="button" key={label} disabled={busy} onClick={()=>chooseIdea(text)}>✧ {label}</button>)}</div>
  </section>
  <section className="ai-tools-section"><div className="ai-tools-summary"><article><span>✦</span><div><b>{selected==='trial'?'100 welcome credits':creditPlans.find(plan=>plan.id===selected)?.name}</b><p>{selected==='trial'?'First-project trial · 30 days':'One project · '+(annual?'yearly':'monthly')+' billing'}</p></div></article><button className="button secondary" disabled={busy} aria-expanded={showPlans} onClick={()=>setShowPlans(value=>!value)}>{showPlans?'Hide AI plans':'Change AI plan'} ↗</button></div>{showPlans&&options}</section>{handoff}
 </div>;
}
