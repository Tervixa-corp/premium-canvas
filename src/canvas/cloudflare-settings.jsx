import React,{useEffect,useState} from 'react';
import {api} from './client';
import './cloudflare-settings.css';

const account='728f6443a0caa5ac73dddf1ad703859d';
const tokens='https://dash.cloudflare.com/'+account+'/api-tokens';
const userTokens='https://dash.cloudflare.com/profile/api-tokens';
export function CloudflareSettings({refresh}){
 const [data,setData]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[note,setNote]=useState('');
 async function load(){setData(await api('admin_cloudflare_status'));}
 useEffect(()=>{load().catch(e=>setError(e.message));},[]);
 async function run(work){setBusy(true);setError('');setNote('');try{await work();await load();await refresh?.();}catch(e){setError(e.message);}finally{setBusy(false);}}
 function save(e,key){e.preventDefault();const form=e.currentTarget,token=new FormData(form).get('token');run(async()=>{await api('admin_settings',{[key]:token});form.reset();setNote('Token saved privately. Use Check access to confirm this account connection.');});}
 const checks=data?.checks||{};
 return <>
  <section className="panel cloudflare-connection">
   <p className="eyebrow">CUSTOMER WEBSITE LAUNCHES</p><h3>Automatic publishing</h3>
   <p>Connect Canvas to the existing Cloudflare Pages project and the tervixa.in DNS zone.</p>
   <div className="connection-row"><span>Publishing token</span><b className={'connection-status '+(data?.publishing_saved?'ready':'pending')}>{data?.publishing_saved?'Saved privately':'Needs token'}</b></div>
   <form onSubmit={e=>save(e,'cloudflare_token')}><label>Cloudflare publishing API token<input name="token" type="password" required autoComplete="new-password"/></label><button className="button" disabled={busy}>Save publishing connection ↗</button></form>
   <details><summary>Create the publishing token</summary><ol><li>Open <a href={tokens} target="_blank" rel="noreferrer">Cloudflare account API tokens ↗</a> and choose <b>Create Token</b>. Name it <b>Canvas Publishing</b>.</li><li>Under <b>Permission policies</b>, add an account policy. Choose <b>Entire Account</b> for the Tervixa account. Search for <b>Pages</b> and select <b>Pages Write</b>. It belongs to <b>Developer Platform</b>; Pages Read may also be selected.</li><li>Add a separate DNS policy. Set its resource scope to the specific zone <b>tervixa.in</b>. Search for <b>DNS</b> and select <b>DNS Write</b> under <b>DNS &amp; Zones</b>.</li><li>Review the summary: Pages access for this account, and DNS Write for <b>tervixa.in</b>. Remove permissions for DNS View, Registrar, Registrar Sandbox and Account DNS Settings from this publishing token.</li><li>Create the token, copy it into the private field above, then save.</li></ol><div className="cloudflare-permissions"><table><thead><tr><th>Policy resource</th><th>Permission</th><th>Group</th></tr></thead><tbody><tr><td>Tervixa account</td><td>Pages Write</td><td>Developer Platform</td></tr><tr><td>tervixa.in zone</td><td>DNS Write</td><td>DNS &amp; Zones</td></tr></tbody></table></div><p className="small">If Cloudflare shows the older three-dropdown form, use Account → Cloudflare Pages → Edit and Zone → DNS → Edit, with the same account and zone restrictions.</p></details>
   <p className="small">Approved demos and required customer payments are checked before launch. Domains outside tervixa.in still need the appropriate DNS access or customer DNS changes.</p>
  </section>
  <section className="panel cloudflare-connection">
   <p className="eyebrow">DOMAIN SEARCH / OWNER APPROVAL</p><h3>Cloudflare Registrar</h3>
   <p>Search domain names and current registrar prices. Purchases require a verified customer payment and your approval for that specific domain.</p>
   <div className="connection-row"><span>Registrar token</span><b className={'connection-status '+(data?.registrar_saved?'ready':'pending')}>{data?.registrar_saved?'Saved privately':'Needs token'}</b></div>
   <form onSubmit={e=>save(e,'cloudflare_registrar_token')}><label>Cloudflare Registrar API token<input name="token" type="password" required autoComplete="new-password"/></label><button className="button" disabled={busy}>Save domain connection ↗</button></form>
   <details><summary>Create the Registrar token</summary><ol><li>On the <a href={tokens} target="_blank" rel="noreferrer">API tokens page ↗</a>, create a separate token named <b>Canvas Registrar</b>.</li><li>Add a policy for the Tervixa account. Search <b>Registrar</b> and select <b>Registrar Domains Read</b> and <b>Registrar Domains Admin</b>. These are the current grouped-menu names; older forms may call the access Edit / Write.</li><li>Review the permissions, create the token, save it privately above, then choose <b>Check access</b>.</li></ol><p className="small">Cloudflare’s current account-token compatibility table still lists Registrar as unsupported, while its new permission menu exposes Registrar permissions. If this token is rejected by the Registrar API, create a scoped <a href={userTokens} target="_blank" rel="noreferrer">user API token ↗</a> with the same Registrar access for this account, then replace it here. A saved token becomes a working connection only after access is confirmed.</p></details>
   <p className="notice">Buying a domain is a separate paid action. Saving this token, searching and checking access do not submit a domain purchase. Automatic renewal is disabled for Canvas API purchases.</p>
   <p className="small">Before buying, Cloudflare needs an accepted registration agreement and a valid payment method on its account. Live purchases also stay paused until Canvas’s eligible merchant connection is ready.</p>
   <a className="text-link" href={'https://dash.cloudflare.com/'+account+'/domains/registrations'} target="_blank" rel="noreferrer">Open Cloudflare Registrar ↗</a>
  </section>
  <section className="panel cloudflare-connection cloudflare-checks">
   <h3>Connection access</h3><p>These checks read the existing account. They do not create a website, change DNS or buy a domain.</p>
   <button className="button secondary" disabled={busy||!data} onClick={()=>run(async()=>{await api('admin_cloudflare_check');setNote('Account access checked. Edit permissions are used when you deliberately publish or approve a purchase.');})}>{busy?'Working…':'Check access ↗'}</button>
   <div className="cloudflare-check-list">{[['pages','Canvas Pages project'],['dns','tervixa.in DNS'],['registrar','Registrar account']].map(([key,label])=><div key={key}><b>{label}</b><span className={'connection-status '+(checks[key]?.ready?'ready':'pending')}>{checks[key]?checks[key].ready?'Read access confirmed':'Needs attention':'Not checked'}</span>{checks[key]&&<small>{checks[key].message}</small>}</div>)}</div>
   {checks.checked_at&&<p className="small">Last checked {new Date(checks.checked_at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})} IST</p>}
   {note&&<p className="notice" role="status">{note}</p>}{error&&<p className="notice error" role="alert">{error}</p>}
   <p className="small">Provider tokens are encrypted in the private backend. Keep the token out of chat and website source.</p>
  </section>
 </>;
}

function usd(minor){return new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(Number(minor||0)/100);}
export function DomainPurchase({request,onVerified}){
 const [review,setReview]=useState(null),[attempt,setAttempt]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState(''),[typed,setTyped]=useState('');
 useEffect(()=>{let active=true;api('admin_domain_purchase_status',{request_id:request.id}).then(r=>{if(active){setAttempt(r.attempt);if(r.message)setMessage(r.message);}}).catch(e=>{if(active)setError(e.message);});return()=>{active=false;};},[request.id]);
 async function work(fn){setBusy(true);setError('');setMessage('');try{await fn();}catch(e){setError(e.message);}finally{setBusy(false);}}
 async function prepare(){const r=await api('admin_domain_purchase_review',{request_id:request.id});setAttempt(r.attempt);setReview(r.submitted?null:r);setTyped('');}
 async function status(){const r=await api('admin_domain_purchase_status',{request_id:request.id});setAttempt(r.attempt);setMessage(r.message||r.attempt?.message||'');if(r.registered)await onVerified?.();}
 const submitted=attempt&&attempt.state!=='review';
 return <section className="domain-purchase-approval">
  <p className="eyebrow">YOUR APPROVAL / THIS DOMAIN ONLY</p><h4>Review before buying</h4>
  {!submitted&&!review&&<><p>A paid customer request waits here until you approve its exact domain and current registrar cost.</p><button className="button secondary" disabled={busy} onClick={()=>work(prepare)}>Review live purchase price ↗</button></>}
  {review&&!submitted&&<form onSubmit={e=>{e.preventDefault();const confirmed=new FormData(e.currentTarget).get('approve')==='on';work(async()=>{const r=await api('admin_domain_purchase',{request_id:request.id,approval_id:review.attempt.approval_id,confirm_domain:typed,approve_charge:confirmed});setAttempt(r.attempt||{state:r.state||'unknown'});setMessage(r.message||r.attempt?.message||'');setReview(null);});}}>
   <dl className="detail-facts"><div><dt>Exact domain</dt><dd>{review.domain}</dd></div><div><dt>Registration period</dt><dd>{review.years} {review.years===1?'year':'years'}</dd></div><div><dt>Registrant</dt><dd>{review.registrant}<br/>{review.registrant_email}</dd></div><div><dt>Customer paid</dt><dd>₹{Number(review.customer_paid_inr).toLocaleString('en-IN')}</dd></div><div><dt>Registrar registration cost</dt><dd>{usd(review.pricing.total_minor)} for this period</dd></div><div><dt>Renewal cost estimate</dt><dd>{usd(review.pricing.renewal_minor)} / year</dd></div><div><dt>Automatic renewal</dt><dd>Disabled</dd></div></dl>
   <p className="small">Cloudflare charges its saved payment method in the registrar’s currency. Applicable taxes and payment conversion costs are separate. A completed domain registration is non-refundable. This review expires after ten minutes; the registrar price is checked again when you approve.</p>
   <label>Type {review.domain} to confirm<input required value={typed} onChange={e=>setTyped(e.target.value.trim().toLowerCase())} autoComplete="off" spellCheck={false}/></label>
   <label className="agreement"><input name="approve" type="checkbox" required/>I reviewed the domain, term, customer’s registrant details and cost, and approve this one purchase.</label>
   <div className="client-workspace-actions"><button className="button" disabled={busy||typed!==review.domain}>{busy?'Submitting…':'Approve & buy this domain · '+usd(review.pricing.total_minor)}</button><button type="button" className="text-link" disabled={busy} onClick={()=>{setReview(null);setTyped('');}}>Close review</button></div>
  </form>}
  {submitted&&<><p className="notice">Registration status: <b>{attempt.state.replaceAll('_',' ')}</b>. {attempt.message}</p>{attempt.state!=='active'&&<button className="button secondary" disabled={busy} onClick={()=>work(status)}>Check registration status ↻</button>}<p className="small">Canvas will not submit this purchase again. If the outcome is uncertain, check Cloudflare before making a manual purchase.</p></>}
  {message&&<p className="notice" role="status">{message}</p>}{error&&<p className="notice error" role="alert">{error}</p>}
 </section>;
}
