import React,{Suspense,useEffect,useLayoutEffect,useRef,useState} from 'react';
import {AnimatePresence,motion,useInView,useMotionTemplate,useMotionValue,useMotionValueEvent,useReducedMotion,useScroll,useSpring,useTransform} from 'framer-motion';
import {humanPlans,creditPlans} from '../../shared/catalog';
import {money} from '../plans';
import {Cta,Arrow} from './Chrome';

const Scene=React.lazy(()=>import('./Scene'));
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const ease=[.2,.7,.2,1];

/* ------------------------------------------------------------------ story */
function hasWebGL(){try{const c=document.createElement('canvas');return !!(c.getContext('webgl2')||c.getContext('webgl'));}catch{return false;}}

class SceneBoundary extends React.Component{
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true};}
 render(){return this.state.failed?this.props.fallback:this.props.children;}
}
const SceneFallback=()=> <div className="cv-scene-fallback" aria-hidden="true"><img src="/story-media/canvas-desktop.webp" alt=""/></div>;

const chapters=[
 {no:'01',from:.15,to:.33,side:'left',title:'Tell me what matters.',text:'Open a private conversation and share ideas, examples, questions. We agree the pages, the style, the price and the timeline — in writing, before any paid work begins.',tag:'Listen'},
 {no:'02',from:.36,to:.52,side:'right',title:'Every page, drawn by hand.',text:'Type, rhythm and motion are designed around your business, then built mobile-first. Nothing is pulled from a template shelf.',tag:'Shape'},
 {no:'03',from:.57,to:.72,side:'left',title:'See it before you pay for it.',text:'Private demos land in your workspace. Leave notes, ask for revisions, approve it when it feels right — then launch.',tag:'Preview'},
 {no:'04',from:.77,to:.92,side:'right',title:'Give it an address.',text:'Go live on a free Canvas link or the domain you own. Care starts at launch — 30, 90 or 180 days, depending on your plan.',tag:'Launch'},
];

function Panel({progress,from,to,side,final=false,children,className=''}){
 // Scroll-timeline offsets must stay inside [0,1].
 const input=[from-.035,from+.02,to-.02,to+.02].map(v=>clamp(v,0,1));
 const opacity=useTransform(progress,input,[0,1,1,final?1:0]);
 const y=useTransform(progress,input,[56,0,0,final?0:-56]);
 const blur=useTransform(progress,input,[14,0,0,final?0:14]);
 const filter=useMotionTemplate`blur(${blur}px)`;
 const pointerEvents=useTransform(opacity,o=>o>.6?'auto':'none');
 return <motion.div className={`cv-panel is-${side} ${className}`} style={{opacity,y,filter,pointerEvents}}>{children}</motion.div>;
}

const heroWords=[['Blank','page.'],['Real','business.']];

function StoryHero(){
 const ref=useRef(null),reduce=useReducedMotion();
 const {scrollYProgress}=useScroll({target:ref,offset:['start start','end end']});
 const [active,setActive]=useState(true),[mounted,setMounted]=useState(false),[webgl,setWebgl]=useState(true),[chapter,setChapter]=useState(0);
 useEffect(()=>{
  setWebgl(hasWebGL());
  const t=setTimeout(()=>setMounted(true),80);
  const io=new IntersectionObserver(([e])=>setActive(e.isIntersecting),{rootMargin:'120px'});io.observe(ref.current);
  return()=>{clearTimeout(t);io.disconnect();};
 },[]);
 useMotionValueEvent(scrollYProgress,'change',p=>setChapter(p<.14?0:p<.34?1:p<.54?2:p<.74?3:p<.92?4:5));
 const still=useMotionValue(.6);
 const hint=useTransform(scrollYProgress,[0,.05],[1,0]);
 const heroOpacity=useTransform(scrollYProgress,[0,.07,.13],[1,1,0]);
 const heroY=useTransform(scrollYProgress,[0,.13],[0,-90]);
 const heroBlur=useTransform(scrollYProgress,[.06,.13],[0,16]);
 const heroFilter=useMotionTemplate`blur(${heroBlur}px)`;
 const hero=<div className="cv-hero-copy">
  <motion.p className="cv-eyebrow" initial={{opacity:0,y:14}} animate={{opacity:1,y:0}} transition={{duration:.8,delay:.1,ease}}><span className="cv-dot"/>A personal web studio · Tervixa Canvas</motion.p>
  <h1 className="cv-hero-title" aria-label="Blank page. Real business.">{heroWords.map((line,li)=><span className="cv-line" key={li} aria-hidden="true">{line.map((w,wi)=><span className="cv-word-mask" key={w}><motion.span className={li===1&&wi===1?'cv-hl':''} initial={{y:'112%',rotate:5}} animate={{y:0,rotate:0}} transition={{duration:1.05,delay:.2+li*.22+wi*.1,ease:[.16,.84,.24,1]}}>{w}</motion.span></span>)}</span>)}</h1>
  <motion.p className="cv-lede" initial={{opacity:0,y:20}} animate={{opacity:1,y:0}} transition={{duration:.9,delay:.75,ease}}>Hritvik designs and builds websites by hand — from <b>₹4,999</b>, with private demos, honest scope and care after launch. Prefer to start yourself? The Canvas AI builder drafts a first version in minutes.</motion.p>
  <motion.div className="cv-hero-actions" initial={{opacity:0,y:20}} animate={{opacity:1,y:0}} transition={{duration:.9,delay:.9,ease}}>
   <Cta to="/signup" size="lg">Start free</Cta><Cta to="/plans" tone="ghost" size="lg">See pricing</Cta>
  </motion.div>
 </div>;

 if(reduce)return <section className="cv-story is-static" ref={ref}>
  <div className="cv-stage is-static"><div className="cv-scene">{webgl&&mounted?<SceneBoundary fallback={<SceneFallback/>}><Suspense fallback={null}><Scene progress={still} active={active} reduced/></Suspense></SceneBoundary>:<SceneFallback/>}</div><div className="cv-stage-inner">{hero}</div></div>
  <div className="cv-static-chapters">{chapters.map(c=><article key={c.no}><small>{c.no} — {c.tag}</small><h2>{c.title}</h2><p>{c.text}</p></article>)}</div>
 </section>;

 return <section className="cv-story" ref={ref} aria-label="How a Canvas website is made">
  <div className="cv-stage">
   <div className="cv-grain" aria-hidden="true"/>
   <div className="cv-scene" aria-hidden="true">{webgl&&mounted?<SceneBoundary fallback={<SceneFallback/>}><Suspense fallback={null}><Scene progress={scrollYProgress} active={active} reduced={false}/></Suspense></SceneBoundary>:<SceneFallback/>}</div>
   <div className="cv-stage-inner">
    <motion.div className="cv-hero-wrap" style={{opacity:heroOpacity,y:heroY,filter:heroFilter,pointerEvents:chapter===0?'auto':'none'}}>{hero}</motion.div>
    {chapters.map(c=><Panel key={c.no} progress={scrollYProgress} from={c.from} to={c.to} side={c.side}>
     <span className="cv-chapter-no">{c.no}<i/>{c.tag}</span><h2>{c.title}</h2><p>{c.text}</p>
    </Panel>)}
    <Panel progress={scrollYProgress} from={.945} to={1} side="center" final className="cv-final">
     <span className="cv-chapter-no">05<i/>Your turn</span><h2>One blank page is waiting.</h2><p>Create an account, open your workspace and start your first project. The first AI trial is on the house.</p>
     <div className="cv-hero-actions"><Cta to="/signup" size="lg">Create free account</Cta><Cta href="/demo" tone="ghost" size="lg">Browse nine examples</Cta></div>
    </Panel>
    <motion.div className="cv-scroll-hint" style={{opacity:hint}} aria-hidden="true"><span/>Scroll — watch one site get made</motion.div>
    <ol className="cv-progress" aria-hidden="true">{['Blank','Listen','Shape','Preview','Launch','You'].map((l,i)=><li key={l} className={chapter===i?'is-on':chapter>i?'is-past':''}><i/><span>{l}</span></li>)}</ol>
   </div>
  </div>
 </section>;
}

/* ----------------------------------------------------------------- ticker */
function Ticker(){
 const items=['Websites made by hand','Private demos','Fixed, written scope','Revision rounds included','Care after launch','Canvas AI builder','Your own domain'];
 const row=<div className="cv-ticker-row" aria-hidden="true">{items.map(t=><span key={t}>{t}<i/></span>)}</div>;
 return <div className="cv-ticker" role="presentation"><div className="cv-ticker-track">{row}{row}{row}</div></div>;
}

/* ------------------------------------------------------------- collection */
export const demos=[
 [1,'Tervixa Solar','Local solar business',5000],[2,'Morrow Coffee','Independent café',10000],[3,'Stillwater House','Boutique hotel',20000],
 [4,'Atelier Form','Architecture & interiors',30000],[5,'Aero Atlas','Travel & flight planning',45000],[6,'Auralis Retreats','Luxury wellness retreats',60000],
 [7,'Veloce Motors','Electric grand touring',80000],[8,'ORA Atelier','Luxury commerce & design',100000],[9,'AETHER Residences','Luxury property platform',150000],
];

function DemoCard({d,i,x,m}){
 const rel=useTransform(x,v=>(m.pad+i*(m.cw+m.gap)+m.cw/2+v-m.vw/2)/m.vw);
 const rotateY=useTransform(rel,r=>clamp(-r*46,-46,46));
 const z=useTransform(rel,r=>-Math.min(Math.abs(r),1.2)*220);
 const scale=useTransform(rel,r=>1-Math.min(Math.abs(r),1)*.1);
 const [id,name,type,price]=d;
 return <motion.a className="cv-demo" href={`/demo/${id}`} style={{rotateY,z,scale,width:m.cw}} aria-label={`${name}, ${type}, ${money(price)} website example`}>
  <div className="cv-demo-shot"><img src={`/price-demos/previews/${id}.jpg`} alt="" loading="lazy" draggable="false"/><span className="cv-demo-price">{money(price)}</span></div>
  <div className="cv-demo-meta"><span>0{id}</span><div><b>{name}</b><small>{type}</small></div><Arrow size={18}/></div>
 </motion.a>;
}

function Collection(){
 const ref=useRef(null),track=useRef(null),reduce=useReducedMotion();
 const [m,setM]=useState({vw:1280,cw:520,gap:40,pad:80,dist:2000});
 useLayoutEffect(()=>{
  const calc=()=>{const vw=window.innerWidth,cw=clamp(vw*.62,270,560),gap=vw<700?20:44,pad=vw<700?20:Math.max(40,vw*.07);const total=pad*2+cw*demos.length+gap*(demos.length-1);setM({vw,cw,gap,pad,dist:Math.max(0,total-vw)});};
  calc();window.addEventListener('resize',calc);return()=>window.removeEventListener('resize',calc);
 },[]);
 const {scrollYProgress}=useScroll({target:ref,offset:['start start','end end']});
 const sx=useTransform(scrollYProgress,[.04,.96],[0,-m.dist]);
 const x=useSpring(sx,{stiffness:120,damping:26,mass:.4});
 const bar=useTransform(scrollYProgress,[0,1],['0%','100%']);
 if(reduce)return <section className="cv-collection is-static" id="collection"><div className="cv-collection-head"><p className="cv-eyebrow"><span className="cv-dot"/>The collection</p><h2>Nine websites. Nine budgets.</h2></div><div className="cv-demo-grid">{demos.map(d=><a key={d[0]} className="cv-demo" href={`/demo/${d[0]}`}><div className="cv-demo-shot"><img src={`/price-demos/previews/${d[0]}.jpg`} alt="" loading="lazy"/><span className="cv-demo-price">{money(d[3])}</span></div><div className="cv-demo-meta"><span>0{d[0]}</span><div><b>{d[1]}</b><small>{d[2]}</small></div></div></a>)}</div></section>;
 return <section className="cv-collection" ref={ref} id="collection" style={{height:`${Math.max(380,m.dist/m.vw*100+190)}vh`}}>
  <div className="cv-collection-stage">
   <div className="cv-collection-head">
    <p className="cv-eyebrow"><span className="cv-dot"/>The collection</p>
    <h2>Nine websites.<br/><span className="cv-hl">Nine budgets.</span></h2>
    <p>Original fictional brands, each built to show what a budget can do. Open any of them — they are real, working sites.</p>
   </div>
   <div className="cv-demo-perspective"><motion.div className="cv-demo-track" ref={track} style={{x,paddingLeft:m.pad,paddingRight:m.pad,gap:m.gap}}>{demos.map((d,i)=><DemoCard key={d[0]} d={d} i={i} x={x} m={m}/>)}</motion.div></div>
   <div className="cv-collection-foot"><div className="cv-bar"><motion.i style={{width:bar}}/></div><a className="cv-link" href="/demo">Open the full collection <Arrow/></a></div>
  </div>
 </section>;
}

/* ---------------------------------------------------------------- process */
export const steps=[
 ['01','Tell me what matters','Create an account, open your dashboard, then choose a plan when you click New project. Send your ideas, examples and questions in your private conversation.','ink'],
 ['02','Shape the brief','We agree on the pages, style, backend, payment needs, price and timeline. A complex requirement receives its own written quote.','blue'],
 ['03','See it take shape','I share project demos in your workspace. Review each version, leave your notes and approve the result when you’re happy.','citron'],
 ['04','Give it an address','Use a free Canvas link, connect a domain you own, or ask for a domain quote. A domain purchase is always an extra, approved cost.','bone'],
 ['05','Keep it cared for','Launch includes 30 days of care, Signature 90 and Advanced 180. Care starts at first launch; later care and extra work can be agreed with Hritvik.','ink'],
];
function StackArt({tone}){return <div className={`cv-stackart is-${tone}`} aria-hidden="true"><i/><i/><i/><i/></div>;}
function StepCard({s,i,total,progress}){
 const ref=useRef(null);
 const {scrollYProgress}=useScroll({target:ref,offset:['start start','end start']});
 const scale=useTransform(scrollYProgress,[0,1],[1,i===total-1?1:.9]);
 const dim=useTransform(scrollYProgress,[0,1],[0,i===total-1?0:.55]);
 return <div className="cv-step-wrap" ref={ref} style={{'--i':i}}>
  <motion.article className={`cv-step is-${s[3]}`} style={{scale,top:`calc(11vh + ${i*26}px)`}}>
   <div className="cv-step-copy"><span className="cv-step-no">{s[0]}</span><h3>{s[1]}</h3><p>{s[2]}</p></div>
   <StackArt tone={s[3]}/>
   <motion.span className="cv-step-dim" style={{opacity:dim}}/>
  </motion.article>
 </div>;
}
function Process(){
 const ref=useRef(null);
 const {scrollYProgress}=useScroll({target:ref,offset:['start 80%','end 60%']});
 const line=useTransform(scrollYProgress,[0,1],['0%','100%']);
 return <section className="cv-process" ref={ref}>
  <div className="cv-process-head"><p className="cv-eyebrow is-dark"><span className="cv-dot"/>How it works</p><h2>Five steps, no theatre.</h2><div className="cv-process-line"><motion.i style={{width:line}}/></div></div>
  <div className="cv-steps">{steps.map((s,i)=><StepCard key={s[0]} s={s} i={i} total={steps.length} progress={scrollYProgress}/>)}</div>
 </section>;
}

/* --------------------------------------------------------------------- ai */
const prompt='A calm, confident website for my physiotherapy clinic in Pune';
function DraftMock(){
 const ref=useRef(null),inView=useInView(ref,{amount:.4}),reduce=useReducedMotion();
 const [n,setN]=useState(0),[phase,setPhase]=useState(0);
 useEffect(()=>{
  if(!inView)return;if(reduce){setN(prompt.length);setPhase(4);return;}
  let timers=[],type;
  const run=()=>{
   setN(0);setPhase(0);
   let k=0;type=setInterval(()=>{k++;setN(k);if(k>=prompt.length){clearInterval(type);setPhase(1);timers.push(setTimeout(()=>setPhase(2),700),setTimeout(()=>setPhase(3),1400),setTimeout(()=>setPhase(4),2100),setTimeout(run,8200));}},38);
  };
  run();return()=>{clearInterval(type);timers.forEach(clearTimeout);};
 },[inView,reduce]);
 const show=(k)=>phase>=k;
 return <div className="cv-draft" ref={ref}>
  <div className="cv-draft-chat"><small>You</small><p>{prompt.slice(0,n)}<span className="cv-caret"/></p></div>
  <div className="cv-draft-browser">
   <div className="cv-draft-bar"><i/><i/><i/><span>draft-v1 · private preview</span></div>
   <div className="cv-draft-page">
    <AnimatePresence>{show(1)&&<motion.div key="nav" className="cv-d-nav" initial={{opacity:0,y:-14}} animate={{opacity:1,y:0}} transition={{duration:.5,ease}}><b/><span/><span/><span/></motion.div>}</AnimatePresence>
    <AnimatePresence>{show(2)&&<motion.div key="hero" className="cv-d-hero" initial={{opacity:0,scale:.96}} animate={{opacity:1,scale:1}} transition={{duration:.6,ease}}><div><b/><b/><em/></div><span/></motion.div>}</AnimatePresence>
    <AnimatePresence>{show(3)&&<motion.div key="cards" className="cv-d-cards" initial="h" animate="s" variants={{s:{transition:{staggerChildren:.12}}}}>{[0,1,2].map(i=><motion.i key={i} variants={{h:{opacity:0,y:20},s:{opacity:1,y:0}}}/>)}</motion.div>}</AnimatePresence>
   </div>
   <AnimatePresence>{show(4)&&<motion.div key="saved" className="cv-draft-saved" initial={{opacity:0,y:10,scale:.9}} animate={{opacity:1,y:0,scale:1}}>✓ Draft saved · version 1</motion.div>}</AnimatePresence>
  </div>
 </div>;
}
function AiSection(){
 return <section className="cv-ai">
  <div className="cv-ai-copy">
   <p className="cv-eyebrow"><span className="cv-dot"/>Canvas AI</p>
   <h2>Prefer to start yourself? <span className="cv-hl">Describe it.</span></h2>
   <p>The AI builder turns a sentence into a working first draft — with saved versions, free publishing, and a private line to Hritvik whenever you want a human touch.</p>
   <ul className="cv-ticks"><li>100 welcome credits on your first project</li><li>Version history you can restore</li><li>Custom domain without publishing credits</li></ul>
   <Cta to="/signup" tone="citron">Try the AI builder</Cta>
  </div>
  <DraftMock/>
 </section>;
}

/* ---------------------------------------------------------------- pricing */
function TiltCard({children,className='',featured=false}){
 const ref=useRef(null),reduce=useReducedMotion();
 const rx=useSpring(0,{stiffness:200,damping:20}),ry=useSpring(0,{stiffness:200,damping:20});
 const mx=useMotionValue(50),my=useMotionValue(50);
 const glare=useMotionTemplate`radial-gradient(420px circle at ${mx}% ${my}%, rgba(228,255,61,.20), transparent 60%)`;
 function move(e){if(reduce||e.pointerType==='touch')return;const r=ref.current.getBoundingClientRect();const px=(e.clientX-r.left)/r.width,py=(e.clientY-r.top)/r.height;ry.set((px-.5)*12);rx.set((.5-py)*10);mx.set(px*100);my.set(py*100);}
 function leave(){rx.set(0);ry.set(0);}
 return <div className="cv-tilt-perspective"><motion.article ref={ref} className={'cv-plan '+className+(featured?' is-featured':'')} style={{rotateX:rx,rotateY:ry}} onPointerMove={move} onPointerLeave={leave}><motion.span className="cv-plan-glare" style={{background:glare}} aria-hidden="true"/>{children}</motion.article></div>;
}
export function PlanCards({compact=false}){
 return <div className="cv-plans">{humanPlans.map((p,i)=><TiltCard key={p.id} featured={i===1}>
  <div className="cv-plan-top"><h3>{p.name}</h3>{i===1&&<span className="cv-chip">Most chosen</span>}</div>
  <p className="cv-plan-line">{p.description}</p>
  <div className="cv-price">{p.quote_required?<span className="cv-quote">Quoted</span>:<>{money(p.price)}</>}<small>{p.quote_required?'price agreed before work':'one-time build'}</small></div>
  <div className="cv-plan-care"><b>{p.care_days} days of care</b><span>{p.care_updates} small {p.care_updates===1?'update':'updates'} / month</span></div>
  <ul>{p.features.slice(0,compact?4:6).map(f=><li key={f}>{f}</li>)}</ul>
  <div className="cv-plan-actions">
   <Cta to={`/new?plan=${p.id}&mode=${p.quote_required?'quote':'try'}&period=once`} tone={i===1?'citron':'bone'} size="md">{p.quote_required?'Request a quote':'Try and pay'}</Cta>
   {!p.quote_required&&<a className="cv-text-link" href={`#/new?plan=${p.id}&mode=buy&period=once`}>or buy now</a>}
  </div>
 </TiltCard>)}</div>;
}
function Pricing(){
 return <section className="cv-pricing" id="pricing">
  <div className="cv-section-head"><p className="cv-eyebrow is-dark"><span className="cv-dot"/>Plans</p><h2>Honest prices,<br/>written down.</h2><p>A one-time build with care included. The scope is agreed in writing; anything bigger gets its own quote — never a surprise invoice.</p></div>
  <PlanCards compact/>
  <p className="cv-pricing-note">Or start with Canvas AI — <b>{creditPlans[1].name} {money(creditPlans[1].monthly)}/mo</b> · <b>{creditPlans[2].name} {money(creditPlans[2].monthly)}/mo</b> · the first project trial is free. <a href="#/plans">Compare everything <Arrow size={13}/></a></p>
 </section>;
}

/* ------------------------------------------------------------------ proof */
function Proof(){
 const ref=useRef(null);
 const {scrollYProgress}=useScroll({target:ref,offset:['start end','center center']});
 const rotateX=useTransform(scrollYProgress,[0,1],[34,0]);
 const scale=useTransform(scrollYProgress,[0,1],[.82,1]);
 const y=useTransform(scrollYProgress,[0,1],[120,0]);
 const shine=useTransform(scrollYProgress,[0,1],['-40%','140%']);
 return <section className="cv-proof" ref={ref}>
  <div className="cv-proof-copy"><p className="cv-eyebrow"><span className="cv-dot"/>Live work</p><h2>LUMIIX</h2><p className="cv-proof-sub">A personal gift catalogue — bouquets, chocolate arrangements and photo keepsakes in one mobile-friendly storefront with an expressive identity.</p>
   <ul className="cv-tags"><li>Product discovery</li><li>Photo galleries</li><li>Mobile experience</li></ul>
   <Cta href="https://lumiix.tervixa.in/" external tone="ghost">Visit the live website</Cta></div>
  <div className="cv-proof-device"><motion.a className="cv-browser" href="https://lumiix.tervixa.in/" target="_blank" rel="noreferrer" style={{rotateX,scale,y}} aria-label="Open the LUMIIX website">
   <div className="cv-browser-bar"><i/><i/><i/><span>lumiix.tervixa.in</span></div>
   <img src="/lumiix-preview.png" alt="LUMIIX website — a gift catalogue with a personal, expressive identity" loading="lazy"/>
   <motion.span className="cv-browser-shine" style={{left:shine}} aria-hidden="true"/>
  </motion.a></div>
 </section>;
}

/* ---------------------------------------------------------------- closing */
function Closing(){
 const ref=useRef(null);
 const {scrollYProgress}=useScroll({target:ref,offset:['start end','end start']});
 const x1=useTransform(scrollYProgress,[0,1],['8%','-18%']),x2=useTransform(scrollYProgress,[0,1],['-24%','6%']);
 return <section className="cv-closing" ref={ref}>
  <motion.div className="cv-closing-row" style={{x:x1}} aria-hidden="true">Put your name on the canvas — Put your name on the canvas —</motion.div>
  <div className="cv-closing-core"><h2>Ready when you are.</h2><p>Create an account, open your workspace and tell Hritvik what you need. First conversation is free.</p><div className="cv-hero-actions"><Cta to="/signup" tone="ink" size="lg">Create free account</Cta><Cta to="/how" tone="outline" size="lg">How it works</Cta></div></div>
  <motion.div className="cv-closing-row is-outline" style={{x:x2}} aria-hidden="true">Websites by hand — Websites by hand — Websites by hand —</motion.div>
 </section>;
}

export function Home(){
 return <><StoryHero/><Ticker/><Collection/><Process/><AiSection/><Pricing/><Proof/><Closing/></>;
}
