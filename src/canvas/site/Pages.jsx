import React,{useEffect,useRef,useState} from 'react';
import {motion,useReducedMotion,useScroll,useTransform} from 'framer-motion';
import {connect,route} from '../client';
import {creditPlans,creditPacks,humanPlans} from '../../shared/catalog';
import {money} from '../plans';
import {Cta,Arrow} from './Chrome';
import {PlanCards,demos,steps} from './Home';

const ease=[.2,.7,.2,1];
function Reveal({children,delay=0,className='',as='div'}){
 const Tag=motion[as];const reduce=useReducedMotion();
 return <Tag className={className} initial={reduce?false:{opacity:0,y:36}} whileInView={{opacity:1,y:0}} viewport={{once:true,amount:.25}} transition={{duration:.8,delay,ease}}>{children}</Tag>;
}
function PageHead({eyebrow,title,children}){
 return <header className="cv-pagehead"><motion.p className="cv-eyebrow is-dark" initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} transition={{duration:.6}}><span className="cv-dot"/>{eyebrow}</motion.p>
  <h1>{title.split(' ').map((w,i)=><span className="cv-word-mask" key={i}><motion.span initial={{y:'110%'}} animate={{y:0}} transition={{duration:.9,delay:.08+i*.06,ease:[.16,.84,.24,1]}}>{w}</motion.span></span>)}</h1>
  {children&&<motion.div className="cv-pagehead-sub" initial={{opacity:0,y:18}} animate={{opacity:1,y:0}} transition={{duration:.8,delay:.4,ease}}>{children}</motion.div>}
 </header>;
}

/* ---------------------------------------------------------------- work */
export function Work(){
 return <div className="cv-page">
  <PageHead eyebrow="Our work" title="Sites that feel like their owners."><p>One live project, and nine original example websites that show what each budget can do.</p></PageHead>
  <Reveal className="cv-case"><a className="cv-case-art" href="https://lumiix.tervixa.in/" target="_blank" rel="noreferrer"><div className="cv-browser-bar"><i/><i/><i/><span>lumiix.tervixa.in</span></div><img src="/lumiix-preview.png" alt="LUMIIX website, a gift catalogue with a personal, expressive identity" loading="lazy"/></a>
   <div className="cv-case-copy"><span className="cv-chip is-dark">Human-made · Gifting catalogue</span><h2>LUMIIX</h2><p>Bouquets, chocolate arrangements and photo keepsakes in one mobile-friendly catalogue with a personal, expressive identity.</p><ul className="cv-tags is-dark"><li>Product discovery</li><li>Photo galleries</li><li>Mobile experience</li></ul><Cta href="https://lumiix.tervixa.in/" external tone="ink">Visit the live website</Cta></div></Reveal>
  <div className="cv-section-head is-left"><h2>The collection</h2><p>Nine fictional brands. Real, working sites — open one and explore every page.</p></div>
  <div className="cv-demo-grid">{demos.map((d,i)=><Reveal key={d[0]} delay={(i%3)*.07}><a className="cv-demo is-flat" href={`/demo/${d[0]}`}><div className="cv-demo-shot"><img src={`/price-demos/previews/${d[0]}.jpg`} alt="" loading="lazy"/><span className="cv-demo-price">{money(d[3])}</span></div><div className="cv-demo-meta"><span>0{d[0]}</span><div><b>{d[1]}</b><small>{d[2]}</small></div><Arrow size={18}/></div></a></Reveal>)}</div>
 </div>;
}

/* ----------------------------------------------------------------- how */
export function How(){
 const ref=useRef(null);
 const {scrollYProgress}=useScroll({target:ref,offset:['start 70%','end 70%']});
 const h=useTransform(scrollYProgress,[0,1],['0%','100%']);
 return <div className="cv-page">
  <PageHead eyebrow="How it works" title="From first message to launch."><p>No agency theatre. A private conversation, a written scope, demos you can react to, and care once you are live.</p></PageHead>
  <div className="cv-timeline" ref={ref}><div className="cv-timeline-rail"><motion.i style={{height:h}}/></div>
   {steps.map(([no,title,text],i)=><Reveal key={no} className="cv-timeline-item"><span className="cv-timeline-no">{no}</span><div><h3>{title}</h3><p>{text}</p></div></Reveal>)}
  </div>
  <Reveal className="cv-page-cta"><h2>Ready to begin?</h2><Cta to="/signup" size="lg">Start your Canvas</Cta></Reveal>
 </div>;
}

/* --------------------------------------------------------------- plans */
export function Plans(){
 const [annual,setAnnual]=useState(false);
 return <div className="cv-page">
  <PageHead eyebrow="Plans & pricing" title="Choose a plan for each project."><p>Human-made websites include care. Canvas AI is there when you want to start fast.</p></PageHead>
  <PlanCards/>
  <Reveal className="cv-scope"><h3>What each plan does not cover</h3><div className="cv-scope-grid">{humanPlans.map(p=><details key={p.id}><summary>{p.name}</summary><ul>{p.restrict.map(r=><li key={r}>{r}</li>)}</ul></details>)}</div></Reveal>
  <div className="cv-section-head is-left"><h2>Canvas AI</h2><p>Draft, edit and publish with credits. First-project trial is free; paid AI plans are planned and purchases are paused during the free pilot.</p>
   <div className="cv-switch" role="group" aria-label="Billing period"><button type="button" aria-pressed={!annual} onClick={()=>setAnnual(false)}>Monthly</button><button type="button" aria-pressed={annual} onClick={()=>setAnnual(true)}>Yearly</button></div></div>
  <div className="cv-ai-plans">{creditPlans.map(p=><Reveal key={p.id} className="cv-ai-plan"><span className="cv-chip is-dark">{p.label}</span><h3>{p.name}</h3><div className="cv-price">{money(annual?p.yearly:p.monthly)}<small>{p.id==='trial'?'first 30 days':annual?'per year':'per month'}</small></div><ul>{p.features.map(f=><li key={f}>{f}</li>)}</ul>{p.id==='trial'?<Cta to={`/new?plan=trial&mode=try&period=once`} tone="ink" size="sm">Start my first trial</Cta>:<span className="cv-paused">Purchases paused during the free pilot</span>}</Reveal>)}</div>
  <Reveal className="cv-packs"><h3>Credit packs</h3><div>{creditPacks.map(p=><span key={p.id}><b>{p.credits}</b> credits<i>{money(p.price)}</i></span>)}</div></Reveal>
 </div>;
}

/* ---------------------------------------------------------------- auth */
function Field({label,name,type='text',...props}){
 return <label className="cv-field"><input name={name} type={type} placeholder=" " {...props}/><span>{label}</span></label>;
}
function friendly(message=''){
 if(/invalid login credentials/i.test(message))return 'That email and password do not match. Check them and try again.';
 if(/email not confirmed/i.test(message))return 'Please confirm your email address first — the link is in your inbox.';
 if(/already registered|already been registered/i.test(message))return 'An account with this email already exists. Try signing in.';
 if(/password should be|weak/i.test(message))return 'Choose a stronger password of at least 12 characters.';
 if(/rate limit|too many/i.test(message))return 'Too many attempts. Please wait a minute and try again.';
 return message;
}
function AuthArt({admin}){
 return <div className="cv-auth-art" aria-hidden="true"><div className="cv-auth-stack"><i/><i/><i/><i/><img src="/canvas-mark.png" alt=""/></div></div>;
}
export function Auth({kind,onReady,next}){
 const signup=kind==='signup',admin=kind==='admin-login';
 const target=next?.startsWith('/')&&!next.startsWith('//')?next:admin?'/admin':'/workspace';
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[note,setNote]=useState(''),[providers,setProviders]=useState(null),[ready,setReady]=useState(false);
 useEffect(()=>{
  let alive=true;
  connect().then(async s=>{
   if(!alive)return;setReady(true);
   try{const r=await fetch(s.supabaseUrl+'/auth/v1/settings',{headers:{apikey:s.supabaseKey}});const d=await r.json();if(alive)setProviders(d.external||{});}
   catch{if(alive)setProviders({});}
  }).catch(e=>{if(alive){setProviders({});setError(e.message);}});
  return()=>{alive=false;};
 },[]);
 async function submit(e){
  e.preventDefault();const form=e.currentTarget;setBusy(true);setError('');setNote('');
  try{
   const data=new FormData(form);const s=await connect();
   const credentials={email:String(data.get('email')||'').trim(),password:String(data.get('password')||'')};
   if(signup){
    const {data:out,error}=await s.auth.signUp({...credentials,options:{data:{full_name:String(data.get('name')||'').trim()},emailRedirectTo:location.origin+'/#'+target}});
    if(error)throw error;
    // An existing address returns a user with no identities instead of an error.
    if(out.user&&Array.isArray(out.user.identities)&&out.user.identities.length===0)throw new Error('An account with this email already exists. Try signing in.');
    if(!out.session){setNote('Check your email to confirm your account, then sign in here.');return;}
   }else{const {error}=await s.auth.signInWithPassword(credentials);if(error)throw error;}
   const workspace=await onReady();
   route(workspace?.profile?.role==='admin'&&(target==='/workspace'||/^\/(new|start|buy)(\?|\/|$)/.test(target))?'/admin':target);
  }catch(err){setError(friendly(err.message));}
  finally{setBusy(false);}
 }
 async function oauth(provider){
  setBusy(true);setError('');
  try{const s=await connect();const {error}=await s.auth.signInWithOAuth({provider,options:{redirectTo:location.origin+'/#'+target}});if(error)throw error;}
  catch(err){setError(friendly(err.message));setBusy(false);}
 }
 async function reset(e){
  const email=String(new FormData(e.currentTarget.form).get('email')||'').trim();
  if(!email){setError('Enter your email address first.');return;}
  try{const s=await connect();const {error}=await s.auth.resetPasswordForEmail(email,{redirectTo:location.origin+'/#/reset-password'});if(error)throw error;setError('');setNote('If this account exists, a reset link has been sent.');}
  catch(err){setError(friendly(err.message));}
 }
 return <section className="cv-auth">
  <div className="cv-auth-side"><AuthArt admin={admin}/><div className="cv-auth-story"><p className="cv-eyebrow"><span className="cv-dot"/>{admin?'Studio':'Workspace'}</p><h1>{admin?'Studio access.':'Your Canvas workspace.'}</h1><p>{admin?'Manage customers, projects and delivery.':'Talk with Hritvik, review demos and launch your website.'}</p></div></div>
  <div className="cv-auth-main"><motion.form className="cv-auth-card" onSubmit={submit} initial={{opacity:0,y:30}} animate={{opacity:1,y:0}} transition={{duration:.8,ease}}>
   <h2>{signup?'Create your Canvas':admin?'Admin sign in':'Welcome back'}</h2>
   <p className="cv-auth-sub">{signup?'Go straight to your dashboard. Your first project can use a 30-day trial or “Try and pay”.':admin?'Only the designated admin can enter the studio.':'Your projects and conversation are waiting.'}</p>
   {error&&<div className="cv-note is-error" role="alert">{error}</div>}{note&&<div className="cv-note" role="status">{note}</div>}
   {!admin&&<><div className="cv-oauth">{[['google','Google'],['github','GitHub']].map(([id,label])=><button type="button" key={id} disabled={busy||!providers?.[id]} onClick={()=>oauth(id)}>Continue with {label}{!providers?.[id]&&<small>{providers?'Not connected yet':'Checking…'}</small>}</button>)}</div><div className="cv-or"><span>or use your email</span></div></>}
   {signup&&<Field label="Your name" name="name" autoComplete="name" required maxLength={80}/>}
   <Field label="Email address" name="email" type="email" autoComplete="email" required/>
   <Field label="Password" name="password" type="password" autoComplete={signup?'new-password':'current-password'} required minLength={signup?12:8}/>
   {signup&&<p className="cv-hint">Use at least 12 characters.</p>}
   <button className="cv-submit" disabled={busy||!ready}><span>{busy?'One moment…':signup?'Create account':admin?'Open the studio':'Sign in'}</span><Arrow/></button>
   {!signup&&<button type="button" className="cv-text-link" onClick={reset}>Forgot your password?</button>}
   {!admin&&<p className="cv-auth-switch">{signup?'Already have an account? ':'New to Canvas? '}<a href={(signup?'#/login':'#/signup')+(next?'?next='+encodeURIComponent(target):'')}>{signup?'Sign in':'Create an account'}</a></p>}
   <p className="cv-fine">Read our <a href="#/privacy">privacy and service information</a>. {admin?'Studio tools and customer records are restricted to the designated owner.':'Your private workspace is shared only with you and Hritvik.'}</p>
  </motion.form></div>
 </section>;
}

export function ResetPassword(){
 const [error,setError]=useState(''),[note,setNote]=useState(''),[session,setSession]=useState(null),[busy,setBusy]=useState(false);
 useEffect(()=>{
  let alive=true,sub,timer;
  connect().then(async s=>{
   const {data:{session:current}}=await s.auth.getSession();if(!alive)return;
   if(current){setSession(true);return;}
   // The recovery code is exchanged asynchronously; wait briefly before calling the link expired.
   sub=s.auth.onAuthStateChange((_event,next)=>{if(next&&alive)setSession(true);}).data.subscription;
   timer=setTimeout(()=>{if(alive)setSession(v=>v||false);},4000);
  }).catch(e=>{if(alive){setError(e.message);setSession(false);}});
  return()=>{alive=false;sub?.unsubscribe();clearTimeout(timer);};
 },[]);
 async function submit(e){
  e.preventDefault();const data=new FormData(e.currentTarget);const password=String(data.get('password')||''),again=String(data.get('again')||'');
  if(password!==again){setError('The two passwords do not match.');return;}
  setBusy(true);setError('');
  try{const s=await connect();const {error}=await s.auth.updateUser({password});if(error)throw error;setNote('Password updated. You can open your workspace.');}
  catch(err){setError(friendly(err.message));}finally{setBusy(false);}
 }
 return <section className="cv-auth is-single"><div className="cv-auth-main"><form className="cv-auth-card" onSubmit={submit}>
  <h2>A fresh password.</h2>
  {session===false&&!error&&<div className="cv-note is-error" role="alert">This reset link has expired or was already used. Request a new one from the sign-in page.</div>}
  {error&&<div className="cv-note is-error" role="alert">{error}</div>}{note&&<div className="cv-note" role="status">{note}</div>}
  <Field label="New password" name="password" type="password" minLength={12} required autoComplete="new-password" disabled={session!==true}/>
  <Field label="Repeat new password" name="again" type="password" minLength={12} required autoComplete="new-password" disabled={session!==true}/>
  <button className="cv-submit" disabled={busy||session!==true}><span>{busy?'Saving…':'Save password'}</span><Arrow/></button>
  <p className="cv-auth-switch"><a href="#/workspace">Open workspace</a> · <a href="#/login">Back to sign in</a></p>
 </form></div></section>;
}

export function DocPage({children}){return <div className="cv-page cv-doc"><div className="cv-doc-paper cv-legacy">{children}</div></div>;}
export function NotFound(){return <div className="cv-page cv-notfound"><PageHead eyebrow="404" title="A little off the canvas."><p>That page does not exist — but the home page does.</p></PageHead><Cta to="/" size="lg">Back home</Cta></div>;}
