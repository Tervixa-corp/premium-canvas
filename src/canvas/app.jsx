import React,{useState,useEffect,useRef,useCallback} from 'react';
import {connect,api} from './client';
import {Workspace} from './workspace-page';
import {SecondStep,StatusPage,ServiceTerms} from './pilot';
import {Header,Footer} from './site/Chrome';
import {Home} from './site/Home';
import {Work,How,Plans,Auth,ResetPassword,DocPage,NotFound} from './site/Pages';
import {Button,Notice,Loading} from './ui';

const AdminWorkspace=React.lazy(()=>import('./admin').then(module=>({default:module.AdminWorkspace})));

const titles={'/':'Tervixa Canvas | Professional Website Design & AI Builder','/work':'Our work | Tervixa Canvas','/plans':'Plans & pricing | Tervixa Canvas','/how':'How it works | Tervixa Canvas','/login':'Sign in | Tervixa Canvas','/signup':'Create your Canvas | Tervixa Canvas','/admin-login':'Studio access | Tervixa Canvas','/privacy':'Privacy & terms | Tervixa Canvas','/status':'Service status | Tervixa Canvas','/reset-password':'Reset password | Tervixa Canvas'};
const privateRoutes=['workspace','admin','projects','chat','billing','domains','settings','users','new','ai','security','operations'];
const adminRoutes=['/admin','/projects','/users','/settings','/operations'];

function Shell({path,user,admin,children}){
 return <div className="cv"><Header user={user} admin={admin} path={path}/><main className="cv-main" key={path}>{children}</main><Footer/></div>;
}

export default function App(){
 const [hash,setHash]=useState(()=>location.hash.slice(1)||'/'),[user,setUser]=useState(null),[data,setData]=useState(null),[loading,setLoading]=useState(false),[connecting,setConnecting]=useState(true),[authError,setAuthError]=useState('');
 const [path,query='']=hash.split('?');const params=new URLSearchParams(query);const requestedProject=params.get('project');
 const flow=/^\/(start|buy)\/(launch|signature|studio)$/.exec(path);
 const invoice=/^\/invoice\/(order_[a-zA-Z0-9]+)$/.exec(path);
 const privatePage=!!flow||!!invoice||privateRoutes.includes(path.slice(1));
 const adminPage=adminRoutes.includes(path);
 const role=data?.profile?.role;

 // Always read the latest requested project without re-creating `refresh`
 // (it used to change identity on every project switch, resubscribing auth listeners and polling).
 const requested=useRef(requestedProject);requested.current=requestedProject;
 const sequence=useRef(0),latest=useRef(null),pathRef=useRef(path);

 useEffect(()=>{
  const change=()=>{
   const next=location.hash.slice(1)||'/';setHash(next);
   const nextPath=next.split('?')[0];
   if(nextPath!==pathRef.current){pathRef.current=nextPath;window.scrollTo(0,0);}
  };
  window.addEventListener('hashchange',change);return()=>window.removeEventListener('hashchange',change);
 },[]);

 useEffect(()=>{document.documentElement.dataset.view=privatePage&&user?'app':'site';},[privatePage,user]);
 useEffect(()=>{document.title=privatePage?'Workspace | Tervixa Canvas':titles[path]||'Tervixa Canvas';},[path,privatePage]);

 const refresh=useCallback(async()=>{
  // A slow older response must never overwrite a newer one.
  const id=++sequence.current;
  const s=await connect();const {data:{user:current},error}=await s.auth.getUser();
  if(error&&error.name!=='AuthSessionMissingError')throw error;
  setUser(current);
  if(current){
   const next=await api('workspace',{project_id:requested.current||undefined});
   if(id!==sequence.current)return latest.current;
   latest.current=next;setData(next);return next;
  }
  if(id===sequence.current){latest.current=null;setData(null);}
  return null;
 },[]);

 useEffect(()=>{
  let sub,timer,active=true;
  connect().then(async s=>{
   const {data:{session}}=await s.auth.getSession();if(!active)return;
   setUser(session?.user||null);if(session)await refresh();
   // Token refreshes and the initial session event do not change who is signed in; reacting to them caused refresh storms.
   sub=s.auth.onAuthStateChange(event=>{
    if(!['SIGNED_IN','SIGNED_OUT','USER_UPDATED','PASSWORD_RECOVERY'].includes(event))return;
    clearTimeout(timer);timer=setTimeout(()=>{if(active)refresh().catch(e=>setAuthError(e.message));},250);
   }).data.subscription;
  }).catch(e=>{if(active)setAuthError(e.message);}).finally(()=>{if(active)setConnecting(false);});
  return()=>{active=false;clearTimeout(timer);sub?.unsubscribe();};
 },[refresh]);

 useEffect(()=>{
  if(!privatePage)return;let alive=true;setLoading(true);
  refresh().catch(e=>{if(alive)setAuthError(e.message);}).finally(()=>{if(alive)setLoading(false);});
  return()=>{alive=false;};
 },[privatePage,requestedProject,refresh]);

 if(privatePage){
  if(connecting||(loading&&!data))return <Loading/>;
  if(!user)return <Shell path={path}><Auth kind={adminPage?'admin-login':'login'} onReady={refresh} next={hash}/></Shell>;
  if(!data)return <div className="cv-fatal"><Notice error>{authError||'Your workspace could not be loaded.'}</Notice><Button onClick={()=>{setAuthError('');refresh().catch(e=>setAuthError(e.message));}}>Try again</Button></div>;
  if(data.security_required)return <Shell path={path} user={user} admin={role==='admin'}><DocPage><SecondStep onReady={refresh} admin={role==='admin'}/></DocPage></Shell>;
  if(adminPage&&role!=='admin')return <div className="cv-fatal"><h2>This studio is for the admin.</h2><Button to="/workspace">Open my workspace</Button></div>;
  const page=flow?'purchase':invoice?'invoice':path.slice(1);
  return role==='admin'?<React.Suspense fallback={<Loading admin/>}><AdminWorkspace user={user} data={data} refresh={refresh} page={page} params={params} invoice={invoice}/></React.Suspense>:<Workspace user={user} data={data} refresh={refresh} page={page} params={params} flow={flow} invoice={invoice}/>;
 }

 const admin=role==='admin';
 let view;
 if(path==='/')view=<Home/>;
 else if(path==='/plans')view=<Plans/>;
 else if(path==='/work')view=<Work/>;
 else if(path==='/how')view=<How/>;
 else if(['/login','/signup','/admin-login'].includes(path))view=<Auth key={path} kind={path.slice(1)} onReady={refresh} next={params.get('next')}/>;
 else if(path==='/reset-password')view=<ResetPassword/>;
 else if(path==='/privacy')view=<DocPage><ServiceTerms/></DocPage>;
 else if(path==='/status')view=<DocPage><StatusPage/></DocPage>;
 else view=<NotFound/>;
 return <Shell path={path} user={user} admin={admin}>{view}</Shell>;
}
