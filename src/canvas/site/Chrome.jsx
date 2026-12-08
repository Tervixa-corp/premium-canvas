import React,{useEffect,useRef,useState} from 'react';
import {AnimatePresence,motion,useMotionValue,useScroll,useSpring,useTransform,useMotionValueEvent,useReducedMotion} from 'framer-motion';

export const Arrow=({size=16})=> <svg className="cv-arrow" width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3.5 12.5 12.5 3.5M5 3.5h7.5V11" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>;

export function Brand({inverse=false}){
 return <a className={'cv-brand'+(inverse?' is-inverse':'')} href="#/" aria-label="Tervixa Canvas home"><span className="cv-brand-mark"><img src="/canvas-mark.png" alt="" width="34" height="34"/></span><span className="cv-brand-word">canvas<i>.</i><small>by tervixa</small></span></a>;
}

// A button that leans towards the pointer. Disabled for touch and reduced motion.
export function Magnetic({children,strength=.28,className=''}){
 const ref=useRef(null),reduce=useReducedMotion();
 const x=useMotionValue(0),y=useMotionValue(0);
 const sx=useSpring(x,{stiffness:260,damping:20,mass:.4}),sy=useSpring(y,{stiffness:260,damping:20,mass:.4});
 function move(e){if(reduce||e.pointerType==='touch')return;const r=ref.current.getBoundingClientRect();x.set((e.clientX-(r.left+r.width/2))*strength);y.set((e.clientY-(r.top+r.height/2))*strength);}
 function leave(){x.set(0);y.set(0);}
 return <motion.span ref={ref} className={'cv-magnetic '+className} style={{x:sx,y:sy}} onPointerMove={move} onPointerLeave={leave}>{children}</motion.span>;
}

export function Cta({to,href,children,tone='citron',size='md',external=false,...props}){
 const cls=`cv-cta cv-cta-${tone} cv-cta-${size}`;
 const inner=<><span className="cv-cta-label">{children}</span><span className="cv-cta-icon"><Arrow/></span></>;
 const link=to?<a className={cls} href={'#'+to} {...props}>{inner}</a>:href?<a className={cls} href={href} {...(external?{target:'_blank',rel:'noreferrer'}:{})} {...props}>{inner}</a>:<button className={cls} {...props}>{inner}</button>;
 return <Magnetic>{link}</Magnetic>;
}

const links=[['/work','Work'],['/plans','Plans'],['/how','How it works']];

export function Header({user,admin=false,path='/'}){
 const [open,setOpen]=useState(false),[hidden,setHidden]=useState(false),[solid,setSolid]=useState(false);
 const {scrollY}=useScroll();
 useMotionValueEvent(scrollY,'change',value=>{
  const last=scrollY.getPrevious()??0;
  setSolid(value>40);
  setHidden(value>520&&value>last&&!open);
 });
 useEffect(()=>{setOpen(false);},[path]);
 useEffect(()=>{
  document.documentElement.classList.toggle('cv-lock',open);
  const esc=e=>{if(e.key==='Escape')setOpen(false);};
  window.addEventListener('keydown',esc);
  return()=>{window.removeEventListener('keydown',esc);document.documentElement.classList.remove('cv-lock');};
 },[open]);
 const account=user?(admin?'#/admin':'#/workspace'):'#/login';
 return <>
  <motion.header className={'cv-header'+(solid?' is-solid':'')} animate={{y:hidden?'-130%':0}} transition={{type:'spring',stiffness:300,damping:34}}>
   <div className="cv-dock">
    <Brand/>
    <nav className="cv-nav" aria-label="Main navigation">
     {links.map(([to,label])=><a key={to} href={'#'+to} aria-current={path===to?'page':undefined}><span>{label}</span></a>)}
     <a href="/demo"><span>Examples</span></a>
    </nav>
    <div className="cv-dock-actions">
     <a className="cv-login" href={account}>{user?(admin?'Studio':'Workspace'):'Sign in'}</a>
     <Cta to={user?(admin?'/projects':'/workspace'):'/signup'} size="sm">{user?(admin?'Manage':'Open'):'Try free'}</Cta>
    </div>
    <button type="button" className={'cv-burger'+(open?' is-open':'')} aria-expanded={open} aria-controls="cv-menu" aria-label={open?'Close menu':'Open menu'} onClick={()=>setOpen(v=>!v)}><span/><span/></button>
   </div>
  </motion.header>
  <AnimatePresence>{open&&<motion.div id="cv-menu" className="cv-menu" initial={{clipPath:'circle(0% at calc(100% - 44px) 42px)'}} animate={{clipPath:'circle(150% at calc(100% - 44px) 42px)'}} exit={{clipPath:'circle(0% at calc(100% - 44px) 42px)'}} transition={{duration:.6,ease:[.76,0,.24,1]}}>
   <nav aria-label="Mobile navigation">
    {[...links,['/signup','Try for free']].map(([to,label],i)=><motion.a key={to} href={'#'+to} initial={{y:48,opacity:0}} animate={{y:0,opacity:1}} transition={{delay:.18+i*.07,duration:.55,ease:[.2,.7,.2,1]}}><small>0{i+1}</small>{label}</motion.a>)}
    <motion.a href="/demo" initial={{y:48,opacity:0}} animate={{y:0,opacity:1}} transition={{delay:.5,duration:.55}}><small>05</small>Examples</motion.a>
    <motion.a href={account} initial={{y:48,opacity:0}} animate={{y:0,opacity:1}} transition={{delay:.57,duration:.55}}><small>06</small>{user?'My workspace':'Sign in'}</motion.a>
   </nav>
  </motion.div>}</AnimatePresence>
 </>;
}

function Wordmark(){
 const ref=useRef(null);
 const {scrollYProgress}=useScroll({target:ref,offset:['start end','end end']});
 const letters='canvas.'.split('');
 return <div className="cv-wordmark" ref={ref} aria-hidden="true">{letters.map((ch,i)=><Letter key={i} ch={ch} i={i} progress={scrollYProgress}/>)}</div>;
}
function Letter({ch,i,progress}){
 const y=useTransform(progress,[0,1],[`${110+i*14}%`,'0%']);
 const rotate=useTransform(progress,[0,1],[(i%2?1:-1)*14,0]);
 return <span className="cv-wordmark-slot"><motion.span style={{y,rotate,display:'inline-block'}}>{ch}</motion.span></span>;
}

export function Footer(){
 return <footer className="cv-footer">
  <div className="cv-footer-top">
   <div className="cv-footer-lead"><Brand inverse/><p>Website design &amp; development<br/>by Hritvik — a personal studio, part of Tervixa.</p></div>
   <div className="cv-footer-cols">
    <div><h4>Studio</h4><a href="#/work">Work</a><a href="#/plans">Plans &amp; pricing</a><a href="#/how">How it works</a><a href="/demo">Website examples</a></div>
    <div><h4>Account</h4><a href="#/login">Sign in</a><a href="#/signup">Create account</a><a href="#/workspace">My workspace</a><a href="#/admin-login">Studio access</a></div>
    <div><h4>Elsewhere</h4><a href="mailto:hritvikkrishnansajeev@gmail.com">Say hello <Arrow size={13}/></a><a href="https://tervixa.in/" target="_blank" rel="noreferrer">Tervixa <Arrow size={13}/></a><a href="#/status">Service status</a><a href="#/privacy">Privacy &amp; terms</a></div>
   </div>
  </div>
  <Wordmark/>
  <div className="cv-footer-base"><span>© {new Date().getFullYear()} Tervixa Canvas</span><span>Made by hand in India</span></div>
 </footer>;
}
