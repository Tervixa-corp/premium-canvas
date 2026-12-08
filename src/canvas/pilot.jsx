import React,{useEffect,useId,useRef,useState} from 'react';
import {aiCreditRate,creditText} from '../shared/ai-usage.js';
import {api,connect,visiblePoll} from './client';
import './pilot.css';
import {LaptopOperations,DriveOperations} from './transfers';
import {LocalFolders} from './local-folders';
import {normalizeAuthenticatorEnrollment,normalizeVerificationCode} from './authenticator';
import './authenticator.css';
export {ProjectFiles} from './transfers';

const Note=({error,children})=>children?<p role={error?'alert':'status'} className={'notice '+(error?'error':'')}>{children}</p>:null;
const when=value=>value?new Date(value).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'}):'Not recorded yet';
const size=bytes=>(Number(bytes||0)/1048576).toFixed(1)+' MB';
function saveBlob(blob,name){const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),60000);}
function base64(bytes){let result='';for(let i=0;i<bytes.length;i+=32768)result+=String.fromCharCode(...bytes.subarray(i,i+32768));return btoa(result);}
async function protectedBackup(records,phrase){
  const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
  const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(phrase),'PBKDF2',false,['deriveKey']);
  const derived=await crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:250000,hash:'SHA-256'},key,{name:'AES-GCM',length:256},false,['encrypt']);
  const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},derived,new TextEncoder().encode(JSON.stringify(records)));
  return new Blob([JSON.stringify({format:'canvas-encrypted-v1',algorithm:'AES-GCM',iterations:250000,salt:base64(salt),iv:base64(iv),cipher:base64(new Uint8Array(cipher))})],{type:'application/json'});
}

function VerificationCode({label='Verification code',value,onChange,disabled=false}){
  const id=useId(),[focused,setFocused]=useState(false),[selection,setSelection]=useState({start:0,end:0});
  const cells=useRef(null);
  function updateSelection(input,length=value.length){
    setSelection({start:Math.min(length,input.selectionStart??length),end:Math.min(length,input.selectionEnd??length)});
  }
  function placeCaret(event){
    const field=event.currentTarget;
    if(event.pointerType!=='mouse'||field.selectionStart!==field.selectionEnd)return;
    const closest=Array.from(cells.current.children).findIndex(cell=>event.clientX<cell.getBoundingClientRect().right);
    const index=closest<0?value.length:Math.min(closest,value.length);
    field.setSelectionRange(index,index);updateSelection(field);
  }
  return <div className="canvas-code-field">
    <label htmlFor={id}>{label}</label>
    <div className={'canvas-code-control'+(focused?' is-focused':'')} data-disabled={disabled}>
      <div className="canvas-code-slots" ref={cells} aria-hidden="true">{Array.from({length:6},(_,index)=><span key={index} data-filled={Boolean(value[index])} data-selected={focused&&index>=selection.start&&index<selection.end} data-caret={focused&&selection.start===selection.end&&index===Math.min(5,selection.start)}>{value[index]||''}</span>)}</div>
      <input id={id} name="code" value={value} onChange={event=>{const next=normalizeVerificationCode(event.target.value);onChange(next);updateSelection(event.currentTarget,next.length);}} disabled={disabled} inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength="12" required onFocus={event=>{setFocused(true);updateSelection(event.currentTarget);}} onBlur={()=>setFocused(false)} onSelect={event=>updateSelection(event.currentTarget)} onPointerUp={placeCaret}/>
    </div>
  </div>;
}

export function SecondStep({onReady,admin=false}){
  const [factors,setFactors]=useState([]),[selected,setSelected]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  const [code,setCode]=useState('');
  const verifying=useRef(false);
  useEffect(()=>{connect().then(async s=>{const r=await s.auth.mfa.listFactors();if(r.error)throw r.error;setFactors(r.data.totp);setSelected(r.data.totp[0]?.id||'');}).catch(e=>setError(e.message));},[]);
  async function confirm(e){
    e.preventDefault();
    if(verifying.current||!selected||code.length!==6)return;
    // Snapshot the input before awaiting; React's event.currentTarget is cleared afterward.
    const verificationCode=code,factorId=selected;
    verifying.current=true;setBusy(true);setError('');
    try{
      const s=await connect();
      const r=await s.auth.mfa.challengeAndVerify({factorId,code:verificationCode});
      if(r.error){
        if(r.error.code==='mfa_verification_failed')throw new Error('That code did not match. Use the newest six-digit code from your Canvas authenticator, and set your phone’s date and time to automatic.');
        throw r.error;
      }
      setCode('');await onReady();
    }catch(e){setError(e.message);}finally{verifying.current=false;setBusy(false);}
  }
  return <section className="section wrap canvas-verification-screen"><div className="auth-card"><p className="eyebrow">A SECOND SIGN-IN STEP</p><h2>Confirm it’s you.</h2><p>Enter the six-digit code from your authenticator app to open your private workspace.</p><Note error>{error}</Note><form onSubmit={confirm} aria-busy={busy}>{factors.length>1&&<label>Authenticator<select value={selected} disabled={busy} onChange={e=>{setSelected(e.target.value);setCode('');setError('');}}>{factors.map(f=><option key={f.id} value={f.id}>{f.friendly_name||'Authenticator'}</option>)}</select></label>}<VerificationCode value={code} onChange={setCode} disabled={busy}/><button className="button" disabled={busy||!selected||code.length!==6}>{busy?'Confirming…':admin?'Open the studio ↗':'Open my workspace ↗'}</button></form><p className="small">{admin?'Lost the owner authenticator? Recover access through the protected Supabase project account.':'Lost your authenticator? Contact Hritvik to discuss account recovery.'}</p><button className="text-link" disabled={busy} onClick={async()=>{const s=await connect();await s.auth.signOut();location.hash='/login';}}>Sign out</button></div></section>;
}

export function Security({refresh,admin=false}){
  const [factors,setFactors]=useState([]),[setup,setSetup]=useState(null),[error,setError]=useState(''),[note,setNote]=useState(''),[busy,setBusy]=useState(false);
  const [loadingFactors,setLoadingFactors]=useState(true),[code,setCode]=useState(''),[qrFailed,setQrFailed]=useState(false),[keyNote,setKeyNote]=useState('');
  async function reload(){const s=await connect();const r=await s.auth.mfa.listFactors();if(r.error)throw r.error;setFactors(r.data.totp);}
  useEffect(()=>{reload().catch(e=>setError(e.message)).finally(()=>setLoadingFactors(false));},[]);
  async function run(fn){setBusy(true);setError('');setNote('');try{await fn();}catch(e){setError(e.message);}finally{setBusy(false);}}
  function begin(){return run(async()=>{
    const s=await connect();
    const old=await s.auth.mfa.listFactors();
    if(old.error)throw old.error;
    if(old.data.totp.length){setFactors(old.data.totp);setSetup(null);setNote('Your authenticator is already enabled.');return;}
    setSetup(null);setCode('');setQrFailed(false);setKeyNote('');
    // Replace only unfinished Canvas TOTP setup, preserving verified factors.
    for(const factor of old.data.all.filter(f=>f.status==='unverified'&&f.factor_type==='totp'&&f.friendly_name==='Canvas authenticator')){
      const removed=await s.auth.mfa.unenroll({factorId:factor.id});
      if(removed.error)throw removed.error;
    }
    const r=await s.auth.mfa.enroll({factorType:'totp',friendlyName:'Canvas authenticator',issuer:'Tervixa Canvas'});
    if(r.error)throw r.error;
    setSetup(normalizeAuthenticatorEnrollment(r.data));
  });}
  async function copyKey(){
    try{await navigator.clipboard.writeText(setup.secret);setKeyNote('Setup key copied. Paste it into your authenticator’s key field.');}
    catch{setKeyNote('Clipboard access is unavailable. Select the setup key and copy it manually.');}
  }
  function cancelSetup(){return run(async()=>{
    const s=await connect(),current=await s.auth.mfa.listFactors();
    if(current.error)throw current.error;
    const pending=current.data.all.find(f=>f.id===setup.id&&f.status==='unverified');
    if(pending){const r=await s.auth.mfa.unenroll({factorId:pending.id});if(r.error)throw r.error;}
    setSetup(null);setCode('');setKeyNote('');await reload();
  });}
  function verify(e){
    e.preventDefault();
    return run(async()=>{
      const s=await connect(),r=await s.auth.mfa.challengeAndVerify({factorId:setup.id,code});
      if(r.error){
        if(r.error.code==='mfa_verification_failed')throw new Error('That code did not match. Use the newest six-digit code from this Canvas entry, and set your phone’s date and time to automatic.');
        throw r.error;
      }
      setSetup(null);setCode('');setKeyNote('');await reload();await refresh();
      setNote('Two-step sign in is enabled. Keep your authenticator’s recovery information safe.');
    });
  }
  return <div className="pilot-grid">
    <Note error>{error}</Note><Note>{note}</Note>
    <section className="panel">
      <p className="eyebrow">ACCOUNT SECURITY</p><h2>Two-step sign in.</h2>
      <p>{factors.length?'Your authenticator protects future sign-ins and private data access.':admin?'Protect the owner account before accepting regular customer work. Setup stays private to your browser.':'Protect your private account and project information. Setup stays private to your browser.'}</p>
      {loadingFactors?<p role="status">Checking your authenticator…</p>:!factors.length&&!setup&&<button className="button" disabled={busy} onClick={begin}>Set up my authenticator ↗</button>}
      {setup&&<form className="authenticator-setup" onSubmit={verify}>
        <ol className="authenticator-steps"><li>Open your authenticator app and choose <b>Add account → Scan QR code</b>.</li><li>Scan the square below, or use the manual setup key.</li><li>Enter the app’s current six-digit code here to finish.</li></ol>
        {setup.qrSource&&!qrFailed?<img className="mfa-code" alt="Scan this private QR code in your authenticator app" src={setup.qrSource} onError={()=>setQrFailed(true)}/>:<p className="notice warning">The QR image could not be displayed. Use the manual setup key below.</p>}
        <details open={qrFailed||!setup.qrSource?true:undefined}>
          <summary>Use a setup key instead of scanning</summary>
          <p>In your authenticator choose <b>Enter a setup key</b>. Add these details:</p>
          <dl className="authenticator-settings"><div><dt>Account name</dt><dd>Tervixa Canvas</dd></div><div><dt>Key type</dt><dd>Time based (TOTP)</dd></div></dl>
          <label>Setup key<input className="authenticator-key" value={setup.secret} readOnly autoComplete="off" spellCheck={false} aria-label="Private authenticator setup key" onFocus={e=>e.currentTarget.select()}/></label>
          <button type="button" className="button secondary" onClick={copyKey} disabled={busy}>Copy setup key</button>
          <p className="small">Paste only this key into the key field. It contains letters A–Z and digits 2–7. The six-digit verification code is entered on Canvas after the authenticator account is added.</p>
          {keyNote&&<p className="small" role="status">{keyNote}</p>}
        </details>
        <VerificationCode label="Six-digit verification code" value={code} onChange={setCode}/>
        <div className="authenticator-setup-actions"><button className="button" disabled={busy||code.length!==6}>{busy?'Confirming…':'Enable two-step sign in ↗'}</button><button className="text-link" type="button" disabled={busy} onClick={cancelSetup}>Cancel setup</button><button className="text-link" type="button" disabled={busy} onClick={begin}>Start a new setup</button></div>
        <p className="small">A new setup creates a different key. If you restart, use the newest QR code or key and remove the unfinished older Canvas entry from your authenticator.</p>
      </form>}
      {factors.length>0&&<span className="connection-status ready">Authenticator enabled</span>}
      <p className="small">Save your authenticator app’s recovery information separately. This does not enable two-step login for your Cloudflare, GitHub or Supabase dashboard accounts; enable it in each account’s own security settings.</p>
    </section>
    <section className="panel"><h3>A stronger password.</h3><p>Use a unique password of at least 12 characters. Replace any password previously shared in a message.</p><form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget),form=e.currentTarget;run(async()=>{if(f.get('password')!==f.get('confirm'))throw new Error('The two passwords do not match.');const s=await connect();const r=await s.auth.updateUser({password:f.get('password')});if(r.error)throw r.error;form.reset();setNote('Your password has been updated.');});}}><label>New password<input name="password" type="password" required minLength="12" autoComplete="new-password"/></label><label>Confirm password<input name="confirm" type="password" required minLength="12" autoComplete="new-password"/></label><button className="button secondary" disabled={busy}>Update password</button></form></section>
    {admin?<section className="panel"><h3>Owner recovery & provider security</h3><p>Protect Cloudflare, GitHub, Supabase and your email account using each provider’s own security settings. Keep recovery information separately.</p><p>Studio records and downloaded customer files belong in Operations & recovery. Owner access is recovered through the protected Supabase project account.</p><a className="button secondary" href="#/operations">Open studio recovery tools ↗</a></section>:<section className="panel"><h3>Your data, your choice.</h3><p>Download your own account and project records, or ask Hritvik to close your account. File bytes and sign-in secrets are not included in a records export.</p><button className="button secondary" disabled={busy} onClick={()=>run(async()=>{const d=await api('my_data');saveBlob(new Blob([JSON.stringify(d,null,2)],{type:'application/json'}),'my-canvas-records.json');setNote('Your private records download is ready. Store it somewhere safe.');})}>Download my records ↗</button><button className="text-link" disabled={busy} onClick={()=>{if(window.confirm('Request account closure? Hritvik will discuss active projects and any records that need retaining before closing it.'))run(async()=>{await api('privacy_request',{kind:'delete'});setNote('Your account closure request is saved for Hritvik. Your account has not been deleted.');});}}>Request account closure</button></section>}
  </div>;
}

export function Operations({data}){
  const [stats,setStats]=useState(null),[status,setStatus]=useState(null),[error,setError]=useState(''),[note,setNote]=useState(''),[busy,setBusy]=useState(false);
  async function reload(){const d=await api('admin_operations');setStats(d);const r=await fetch('/api/status');if(r.ok)setStatus(await r.json());}
  useEffect(()=>{reload().catch(e=>setError(e.message));return visiblePoll(()=>reload().catch(e=>setError(e.message)),300000);},[]);
  async function download(e){e.preventDefault();const f=new FormData(e.currentTarget);setBusy(true);setError('');setNote('');try{if(f.get('phrase')!==f.get('confirm'))throw new Error('The two recovery phrases do not match.');const d=await api('admin_backup');const encrypted=await protectedBackup(d,f.get('phrase'));saveBlob(encrypted,'canvas-records-'+new Date().toISOString().slice(0,10)+'.canvasbackup');await api('backup_prepared');await reload();setNote('Encrypted download prepared. Confirm it is saved, and keep the recovery phrase separately. Uploaded files need their own project export.');}catch(e){setError(e.message);}finally{setBusy(false);}}
  return <div className="operations-screen"><section className="panel pilot-intro"><div><b>Free pilot</b><p>Usage, recovery and service status.</p></div><button className="text-link" onClick={()=>reload().catch(e=>setError(e.message))}>Refresh status ↻</button></section><Note error>{error}</Note><Note>{note}</Note>{stats&&<><div className="operations-metrics"><article><span>Temporary Drive files</span><strong>{size(stats.drive?.temporary_bytes)}</strong><small>{stats.drive?.temporary_files||0} files · removed after 7 days</small></article><article><span>Database footprint</span><strong>{size(stats.database_bytes)}</strong><small>Estimate; provider billing meter is authoritative</small><progress value={stats.database_bytes} max={stats.database_allowance}/></article><article><span>AI work today</span><strong>{stats.jobs_today} requests</strong><small>{stats.ai_tokens_today?.toLocaleString('en-IN')||0} tokens · {stats.ai_credits_today??0} credits used · no Canvas daily cap</small></article><article><span>Customer data</span><strong>{stats.rls_protected?'Protected':'Review needed'}</strong><small>Account access restrictions in place</small></article></div>{(stats.database_bytes>stats.database_allowance*0.8)&&<p className="notice warning">The shared database allowance is nearing its limit. Review records before accepting more projects.</p>}<DriveOperations status={stats.drive}/><LocalFolders ownerId={data.profile.id} projects={data.projects.filter(p=>p.user_id!==data.profile.id)}/><LaptopOperations status={stats.laptop} onRefresh={reload}/><div className="pilot-grid"><section className="panel"><h3>Your next steps, in order.</h3><ol className="priority-list"><li><b>Protect the owner account.</b><span>{data.mfa_enabled?'Canvas authenticator is enabled.':'Enable your Canvas authenticator and replace the shared password.'} Protect your provider accounts too.</span><a href="#/security">Open security ↗</a></li><li><b>Keep recovery copies.</b><span>Save required Drive attachments before their expiry using Download. Keep downloaded assets safe on each computer. The studio helper backs up records and existing supported local files; private source repositories keep website code. Keep a separate recovery-key copy. Last manual download prepared: {when(stats.last_export)}.</span></li><li><b>Keep payments honest.</b><span>{data.payment_ready?'Merchant connection is configured; payment verification still needs an approved checkout review.':'Checkout remains unavailable until the eligible adult merchant account and live keys are ready.'}</span><a href="#/settings">Open connections ↗</a></li><li><b>Confirm account email delivery.</b><span>{stats.email_sender_verified_at?'Sending domain verified on '+when(stats.email_sender_verified_at)+'. ':' '}Confirm Supabase SMTP and password-reset delivery privately.</span></li><li><b>Keep AI within capacity.</b><span>{stats.paid_ai_enabled?'Paid AI purchases are enabled; review delivery capacity.':'Paid AI plans and credit packs are paused. Eligible first-project trials remain available.'}</span></li></ol></section><form className="panel" onSubmit={download}><p className="eyebrow">RECOVERY / PRIVATE DOWNLOAD</p><h3>Keep a protected records copy.</h3><p>Includes projects, conversations, credits, plans, quotes and invoices. It excludes sign-in secrets, provider keys and uploaded file bytes.</p><label>Recovery phrase<input name="phrase" type="password" minLength="12" required autoComplete="new-password"/></label><label>Confirm recovery phrase<input name="confirm" type="password" minLength="12" required autoComplete="new-password"/></label><button className="button" disabled={busy}>{busy?'Preparing recovery copy…':'Download encrypted records ↗'}</button><a className="text-link" href="/backup-reader.html" target="_blank" rel="noreferrer">Open recovery reader ↗</a><p className="small">The phrase stays in your browser. Keep it separately: Canvas cannot recover it. A prepared download does not confirm that it is safely stored or that a restore has been checked.</p></form></div><section className="panel"><h3>Service availability.</h3><p>Automatic checks run every 30 minutes. History and incident notices appear here; email alerts are not connected.</p>{status?.checked_at?<><p className="small">Last check: {when(status.checked_at)}{Date.now()-new Date(status.checked_at).getTime()>5400000?' · report is older than expected':''}</p><div className="service-checks">{status.services?.map(s=><div key={s.name}><b>{s.name}</b><span className={'connection-status '+(s.ok?'ready':'pending')}>{Date.now()-new Date(status.checked_at).getTime()>5400000?'Check pending':s.ok?'Available':'Needs attention'}</span></div>)}</div>{status.incidents?.length>0&&<ul>{status.incidents.map((item,i)=><li key={i}>{when(item.at)} · {item.name} {item.recovered?'recovered':'became unavailable'}</li>)}</ul>}</>:<p>Monitoring is waiting for its first scheduled check.</p>}<a className="text-link" href="#/status">Public service status ↗</a></section><section className="panel"><h3>Work that needs attention.</h3><p>{stats.failed_jobs} unsuccessful AI jobs in the last week · {stats.stuck_jobs} delayed jobs · {stats.unpaid_orders} unpaid checkout orders.</p>{stats.launches.map(d=><p key={d.id}><a href={'#/domains?project='+d.project_id}>{d.hostname||'Website launch'} ↗</a> · {d.status.replaceAll('_',' ')}<small>{d.message}</small></p>)}{stats.care_ending.map((s,i)=><p key={i}>{s.title} · care ends {when(s.ends_at)}</p>)}{stats.privacy_requests.map(r=><p key={r.id}><a href={'#/users?user='+r.user_id}>Open account request ↗</a> · {r.kind} · {when(r.created_at)}</p>)}{!stats.launches.length&&!stats.care_ending.length&&!stats.privacy_requests.length&&<p>No launch, care expiry or account closure requests are waiting.</p>}</section><section className="panel"><h3>Recent studio actions.</h3>{stats.audit.length?stats.audit.map((r,i)=><p key={i}>{r.action.replaceAll('_',' ')}<small>{when(r.created_at)}</small></p>):<p>Important studio actions will appear here. Messages and secrets are not copied into this log.</p>}</section></>}</div>;
}

export function StatusPage(){
  const [status,setStatus]=useState(null),[error,setError]=useState('');
  useEffect(()=>{async function load(){try{const r=await fetch('/api/status');if(!r.ok)throw new Error('The status report is temporarily unavailable.');setStatus(await r.json());}catch(e){setError(e.message);}}load();return visiblePoll(load,300000);},[]);
  const stale=status?.checked_at&&Date.now()-new Date(status.checked_at).getTime()>5400000;
  return <section className="section wrap prose"><h1>Service status</h1><p>Recent automated availability checks for the studio. This is a periodic report, not a guarantee of continuous availability.</p><Note error>{error}</Note>{status?.checked_at?<><p>Checked {when(status.checked_at)}{stale?' · this report is older than expected':''}</p>{status.services?.map(s=><div className="connection-row" key={s.name}><b>{s.name}</b><span className={'connection-status '+(s.ok&&!stale?'ready':'pending')}>{stale?'Check pending':s.ok?'Available':'Needs attention'}</span></div>)}</>:<p>The first service check is pending.</p>}<p>For help, <a href="mailto:hritvikkrishnansajeev@gmail.com">email Hritvik</a>.</p></section>;
}

export function ServiceTerms(){return <article className="section wrap prose"><p className="eyebrow">PRIVACY & SERVICE INFORMATION</p><h1>Privacy & service terms</h1><p>Canvas is a personal website studio by Hritvik. We are currently running a limited free pilot. Published prices describe their agreed scope; checkout is unavailable until the merchant setup is approved.</p><h2>Your project and its scope</h2><p>Launch is ₹4,999 for up to six pages and two revision rounds. Signature is ₹9,999 for up to twelve pages and three rounds. Accounts, databases, payment integrations and admin tools require an Advanced quote. Advanced has no fixed price. We agree its pages, features, revision rounds and delivery schedule in writing before paid work begins.</p><p>A revision round is one collected list of changes to the agreed design or content. New pages, new features and a change of direction need a separately accepted quote. Delivery dates are agreed after the brief, required content and your responses are available.</p><h2>Try and pay</h2><p>The human Try and pay offer and 30-day AI trial are first-project offers. Try and pay opens your brief, private conversation and project dashboard. It does not promise a completed human website before payment. Production work and the launch of a human website follow the accepted scope and verified payment.</p><h2>Care and ongoing costs</h2><p>Launch includes 30 days of care, Signature 90 and Advanced 180, beginning at the first launch. Care covers fixes within the agreed work and small content changes: one update per month for Launch and Signature, three for Advanced. Redesigns and new features need another quote. After care ends, continued updates and support need a new agreement.</p><p>Domain registration, renewal and external backend or service charges are separate. We agree those costs before committing to them. Where practical, customer domains and substantial backend accounts are owned by the customer. Canvas hosting is subject to provider availability and the published pilot limits; permanent or unlimited hosting is not promised.</p><h2>AI credits and free capacity</h2><p>Welcome credits are granted once. One eligible first-project trial receives 100 credits for 30 days and one website. AI work uses {aiCreditRate.creditsPerUnit} credits per {creditText(aiCreditRate.inputTokensPerUnit)} input tokens and {aiCreditRate.creditsPerUnit} credits per {creditText(aiCreditRate.outputTokensPerUnit)} output tokens, rounded up to 0.01 credit. Input includes your instructions, brief and current website; output includes provider-reported reasoning, counted once. The displayed maximum is reserved while a request runs; actual usage is charged up to that maximum and unused credits are returned. Failed generations and unsuccessful fallbacks are free. If usage counters are missing, the AI charge is waived. Publishing and republishing to a Canvas subdomain use no credits. AI drafts can launch directly from the latest saved version. Connecting a domain you already own also uses no publishing credits, once that connection is ready. New Canvas links are no longer offered; existing published links remain available.</p><p>Canvas has no daily request-count cap. One generation can run per project at a time. Connected AI providers have their own free allowances and rate limits; when those run out, try again later. Credits do not guarantee immediate processing. Paid AI plans and credit packs are paused during the free pilot. AI drafts are simple pages; check their content and links before publishing. They do not include an application backend.</p><h2>Files and private information</h2><p>Choose any number of project files together. Files upload in small parts to the studio’s private Google Drive folder, preserving their original quality. Temporary chat attachments expire after 7 days and cleanup is scheduled every 30 minutes while Drive remains connected. Each file can be up to 1 GB; the studio has a 100 GB shared temporary allowance, subject to actual available Drive space. Keep the page open while sending. An incomplete upload does not mean the file was delivered. Downloads require a working Drive connection. Files are not published automatically or automatically saved to Hritvik’s disk. Hritvik saves assets only by clicking Download.</p><p>Supabase holds account, project, conversation, transfer metadata, credit and payment records. It does not hold newly uploaded file contents. Google Drive holds temporary file contents. Supabase holds their metadata. Private GitHub repositories keep website source and encrypted records with existing supported local files. Newly shared Drive attachments are not automatically copied into GitHub; Hritvik must download files needed for the project and arrange their recovery copies. The existing local-file backup supports up to 50 MB per file and 200 MB total current content. Older private backup revisions can retain removed files. Cloudflare delivers the website. AI requests send your project brief, request and current website draft to the selected AI provider: Cloudflare, Groq, OpenRouter or Google Gemini when connected by the studio. OpenRouter forwards the request to the selected model’s upstream provider, using verified free routes with paid routing blocked. Google’s Free-tier API may use submitted content to improve its products; do not include confidential material in an AI request. Fallback can use another connected provider. Project chat attachments and conversations are not automatically sent to these AI providers. Resend is the configured email provider. Google and GitHub handle their chosen sign-in methods; Razorpay processes payments when enabled. Canvas does not store card numbers. Only authorised accounts can access private records. Do not send passwords, banking credentials or identity documents in project chat.</p><h2>Ownership and leaving Canvas</h2><p>Use content you own or have permission to share. The written project quote explains source delivery and any third-party licences. You can download your own records in Account security, request account closure, and ask Hritvik for agreed website files and domain handover. Some transaction records may need retaining for accounting or legal obligations; we explain what is retained when handling a closure request.</p><h2>Payments, cancellation and refunds</h2><p>Payments are activated only after server confirmation. Purchases do not automatically renew. Before paying, review the written scope, care period, third-party costs, delivery stages and cancellation terms. Request cancellation in the private conversation. Work already delivered, unused future work and registrar costs are reviewed separately. If a service cannot be delivered, we discuss an appropriate remedy or refund. This information does not remove any rights available under applicable law.</p><h2>Talking with Hritvik</h2><p>You can leave messages at any time. This is a one-person studio and does not promise round-the-clock responses. Response and delivery expectations are agreed in your project conversation. Email <a href="mailto:hritvikkrishnansajeev@gmail.com">hritvikkrishnansajeev@gmail.com</a> if you cannot access your workspace.</p></article>;}
