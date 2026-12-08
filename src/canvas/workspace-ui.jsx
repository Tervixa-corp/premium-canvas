import React,{createContext,forwardRef,useContext,useEffect,useId,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {AnimatePresence,LayoutGroup,motion,useReducedMotion} from 'framer-motion';
import './workspace-ui.css';
import './console-theme.css';

const paths={
 grid:'M3 3h6v6H3zM15 3h6v6h-6zM3 15h6v6H3zM15 15h6v6h-6z',
 folder:'M3 7a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v9H3z',
 spark:'m12 3 2.6 6.4L21 12l-6.4 2.6L12 21l-2.6-6.4L3 12l6.4-2.6z',
 chat:'M4 4h16v12H9l-5 4zM8 8h8M8 12h5',
 receipt:'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 7h6M9 11h6M9 15h3',
 globe:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM3 12h18M12 3c5 5 5 13 0 18-5-5-5-13 0-18Z',
 shield:'m12 3 8 3v5c0 5-4 8-8 10-4-2-8-5-8-10V6zM8 11l3 3 5-5',
 users:'M8 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM1 21v-3a7 7 0 0 1 14 0v3M16 4a4 4 0 0 1 0 7M19 15a6 6 0 0 1 4 6',
 settings:'M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8ZM9 3l-1 3-3 1-2 3 2 3v4l3 1 2 3 3-1 3 1 2-3 3-1v-4l2-3-2-3-3-1-1-3z',
 activity:'M3 13h4l3-8 4 15 3-7h4',
 search:'m20 20-5-5M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z',
 plus:'M12 5v14M5 12h14',
 arrow:'M5 12h14m-6-6 6 6-6 6',
 logout:'M9 4H4v16h5M10 12h11m-4-4 4 4-4 4',
 list:'M8 5h13M8 12h13M8 19h13M3 5h.1M3 12h.1M3 19h.1',
 link:'m9 15 6-6M8 8l2-2a5 5 0 0 1 7 7l-2 2M16 16l-2 2a5 5 0 0 1-7-7l2-2',
 close:'m6 6 12 12M18 6 6 18',
 file:'M6 3h8l4 4v14H6zM14 3v5h4',
 attach:'m8 13 6-6a3 3 0 0 1 4 4l-8 8a5 5 0 0 1-7-7l9-9',
 check:'m5 12 4 4L19 6',
 sun:'M12 3v2m0 14v2M3 12h2m14 0h2M5.6 5.6 7 7m10 10 1.4 1.4m0-12.8L17 7M7 17l-1.4 1.4M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
 moon:'M20.9 13.2A9 9 0 1 1 10.8 3.1a7 7 0 0 0 10.1 10.1Z',
 system:'M3 4h18v13H3zM8 21h8m-4-4v4',
 image:'M3 4h18v16H3zM3 16l5-5 4 4 2-2 7 6M16 9h.1',
 up:'M12 19V5m-6 6 6-6 6 6'
};
export function ConsoleIcon({name='grid',size=20,...props}){
 return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}><path d={paths[name]||paths.grid}/></svg>;
}

const themeKey='canvas-dashboard-theme';
const themes=[['light','sun','Light'],['dark','moon','Dark'],['auto','system','System']];
const ConsoleTheme=createContext(null);

function storedTheme(){
 try{const value=localStorage.getItem(themeKey);return themes.some(([mode])=>mode===value)?value:'light';}catch{return 'light';}
}

export function ConsoleShell({className='',activeView,children}){
 const [theme,setTheme]=useState(storedTheme);
 const [systemDark,setSystemDark]=useState(()=>matchMedia('(prefers-color-scheme: dark)').matches);
 const shell=useRef(null),previousView=useRef(activeView),reduce=useReducedMotion();
 useLayoutEffect(()=>{
  const changed=previousView.current!==activeView;
  previousView.current=activeView;
  if(!changed||reduce||className.includes('cc-is-editor'))return;
  const panel=shell.current?.querySelector('.workspace-main');
  if(!panel)return;
  const sections=[...panel.children].filter(node=>!node.matches('.workspace-top,.workspace-foot,.busy-line,.notice'));
  const animations=sections.slice(0,7).map((node,i)=>node.animate(
    [{opacity:.86,translate:'0 7px'},{opacity:1,translate:'0 0'}],
    {delay:65+Math.min(i,4)*16,duration:255,easing:'cubic-bezier(.21,.68,.3,1)'}
  ));
  return()=>animations.forEach(animation=>animation.cancel());
 },[activeView,reduce,className]);
 useEffect(()=>{
  const media=matchMedia('(prefers-color-scheme: dark)'),update=()=>setSystemDark(media.matches);
  media.addEventListener('change',update);update();
  return()=>media.removeEventListener('change',update);
 },[]);
 function changeTheme(mode){
  setTheme(mode);
  try{localStorage.setItem(themeKey,mode);}catch{}
 }
 return <ConsoleTheme.Provider value={{theme,changeTheme}}><div ref={shell} className={`workspace canvas-console ${className}`} data-console-theme={theme} data-console-tone={theme==='auto'?(systemDark?'dark':'light'):theme}>{children}</div></ConsoleTheme.Provider>;
}

function Appearance(){
 const context=useContext(ConsoleTheme),name=useId(),reduce=useReducedMotion();
 if(!context)return null;
 return <LayoutGroup id={name}><div className="cc-appearance cc-segment" role="radiogroup" aria-label="Dashboard appearance">
  {themes.map(([mode,icon,label])=><label key={mode} title={`${label} appearance`} className={context.theme===mode?'is-active':''}>
   <input className="sr-only" type="radio" name={name} value={mode} checked={context.theme===mode} onChange={()=>context.changeTheme(mode)}/>
   {context.theme===mode&&<ConsoleIndicator id="appearance" reduce={reduce}/>}
   <span><ConsoleIcon name={icon} size={17}/><span className="sr-only">{label}</span></span>
  </label>)}
 </div></LayoutGroup>;
}

export function ConsoleIndicator({id,reduce}){
 return <motion.span aria-hidden="true" className="cc-indicator" layoutId={reduce?undefined:id} initial={false} transition={reduce?{duration:0}:{type:'spring',stiffness:430,damping:35,mass:.75}}/>;
}

export function ConsoleHeader({admin=false,name='Your Canvas',current,onSearch}){
 const [query,setQuery]=useState('');
 const reduce=useReducedMotion(),group=useId();
 const tabs=admin?[['admin','Overview'],['projects','Projects'],['chat','Conversations']]:[['workspace','Projects'],['ai','Canvas AI'],['chat','Conversations']];
 return <header className="cc-topbar">
  <a className="cc-top-brand" href={admin?'#/admin':'#/workspace'}><span className="cc-brand-mark"><img src="/canvas-mark.png" alt=""/></span><span>Canvas<small>{admin?'Studio administration':'Your creative workspace'}</small></span></a>
  <LayoutGroup id={group}><nav className="cc-top-switch cc-segment" aria-label="Quick navigation">{tabs.map(([id,label])=><a key={id} className={current===id?'is-active':''} href={'#/'+id} aria-current={current===id?'page':undefined}>{current===id&&<ConsoleIndicator id="top-tab" reduce={reduce}/>}<span>{label}</span></a>)}</nav></LayoutGroup>
  <div className="cc-top-actions">
   <form className="cc-top-search" role="search" onSubmit={e=>{e.preventDefault();onSearch?.(query);}}><ConsoleIcon name="search" size={17}/><input aria-label="Find a project" placeholder="Find a project" maxLength={100} value={query} onChange={e=>setQuery(e.target.value)}/><button type="submit" aria-label="Search projects"><ConsoleIcon name="arrow" size={16}/></button></form>
   <a className="cc-top-security" href="#/security" aria-label="Account security"><ConsoleIcon name="shield"/></a>
   <a className="cc-new-button" href="#/new"><ConsoleIcon name="plus" size={17}/><span>New project</span></a>
   <a className="cc-profile" href="#/security" aria-label={`${name} · account security`}><span>{name.trim().slice(0,1).toUpperCase()||'C'}</span><div><small>{admin?'Owner access':'Welcome back'}</small><b>{name}</b></div></a>
  </div>
 </header>;
}
const navIcons={admin:'grid',workspace:'grid',projects:'folder',ai:'spark',users:'users',chat:'chat',billing:'receipt',domains:'globe',operations:'activity',security:'shield',settings:'settings'};
export function ConsoleRail({items,current,admin=false,onSignOut}){
 const [open,setOpen]=useState(false),id=useId(),reduce=useReducedMotion(),toggle=useRef(null);
 const moreActive=items.findIndex(([page])=>page===current)>=5;
 useEffect(()=>{const close=()=>setOpen(false),escape=e=>{if(e.key==='Escape'&&open){close();toggle.current?.focus();}};window.addEventListener('hashchange',close);window.addEventListener('keydown',escape);return()=>{window.removeEventListener('hashchange',close);window.removeEventListener('keydown',escape);};},[open]);
 return <aside className={'cc-rail'+(open?' is-open':'')}>
  <Appearance/>
  <LayoutGroup id={id}><nav id={id} className="cc-rail-links cc-segment" aria-label={admin?'Studio administration':'Customer workspace'}>
   {items.map(([page,label])=><a key={page} href={'#/'+page} className={current===page?'is-active':''} aria-current={current===page?'page':undefined}>
    {current===page&&<ConsoleIndicator id="rail-tab" reduce={reduce}/>}<ConsoleIcon name={navIcons[page]}/><span className="cc-rail-label">{label}</span>
   </a>)}
  </nav></LayoutGroup>
  <div className="cc-rail-bottom"><a href="#/status"><ConsoleIcon name="activity"/><span className="cc-rail-label">Service status</span></a><button type="button" onClick={onSignOut}><ConsoleIcon name="logout"/><span className="cc-rail-label">Sign out</span></button></div>
  <button ref={toggle} className={'cc-rail-expand'+(!open&&moreActive?' is-current':'')} type="button" aria-expanded={open} aria-controls={id} onClick={()=>setOpen(v=>!v)}><ConsoleIcon name={open?'close':'list'}/><span>{open?'Close':'More'}</span></button>
 </aside>;
}

const dateKey=at=>`${at.getFullYear()}/${at.getMonth()}/${at.getDate()}`;
const intFormat=new Intl.NumberFormat('en-IN');
const chartDate=new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short'});
const chartDay=new Intl.DateTimeFormat('en-IN',{weekday:'short'});

function activityDays(projects,length){
 const now=new Date(),year=now.getFullYear(),month=now.getMonth(),date=now.getDate();
 const days=Array.from({length},(_,i)=>({at:new Date(year,month,date-length+1+i),versions:0,projects:0}));
 const dates=new Map(days.map(day=>[dateKey(day.at),day]));
 const add=(value,type)=>{if(!value)return;const day=dates.get(dateKey(new Date(value)));if(day)day[type]++;};
 for(const project of projects){
  add(project.created_at,'projects');
  for(const version of project.versions||[])add(version.created_at,'versions');
 }
 return days;
}

function CountUp({value}){
 const reduce=useReducedMotion(),text=useRef(null),last=useRef(0);
 useLayoutEffect(()=>{
  const from=last.current;
  if(!text.current)return;
  if(reduce||from===value){text.current.textContent=intFormat.format(value);last.current=value;return;}
  const factor=Number.isInteger(value)?1:100;
  text.current.textContent=intFormat.format(Math.round(from*factor)/factor);
  const start=performance.now();let raf;
  function tick(now){
   const t=Math.min(1,(now-start)/620);
   const next=t===1?value:from+(value-from)*(1-(1-t)**3);
   last.current=next;text.current.textContent=intFormat.format(t===1?value:Math.round(next*factor)/factor);
   if(t<1)raf=requestAnimationFrame(tick);
  }
  raf=requestAnimationFrame(tick);
  return()=>cancelAnimationFrame(raf);
 },[value,reduce]);
 return <><span className="sr-only">{intFormat.format(value)}</span><span ref={text} aria-hidden="true">{intFormat.format(value)}</span></>;
}

function ActivityChart({projects}){
 const [period,setPeriod]=useState(7),[selected,setSelected]=useState(null);
 const rail=useRef(null);
 useLayoutEffect(()=>{
  if(rail.current)rail.current.scrollLeft=rail.current.scrollWidth-rail.current.clientWidth;
 },[period]);
 const days=useMemo(()=>activityDays(projects,period),[projects,period]);
 const total=days.reduce((sum,day)=>sum+day.versions+day.projects,0);
 const max=Math.max(1,...days.flatMap(day=>[day.versions,day.projects]));
 const step=Math.max(1,Math.ceil(max/3)),scale=3*step;
 const activeIndex=selected??days.length-1,active=days[activeIndex];
 function moveDay(e,i){
  const next=e.key==='Home'?0:e.key==='End'?days.length-1:e.key==='ArrowLeft'?i-1:e.key==='ArrowRight'?i+1:null;
  if(next===null)return;
  e.preventDefault();
  const day=Math.max(0,Math.min(days.length-1,next));
  setSelected(day);rail.current?.children[day]?.focus();
 }
 return <section className="cc-activity">
  <div className="cc-chart-title">
   <div><span className="cc-kicker">STUDIO ACTIVITY</span><h3>Project activity</h3></div>
   <label className="cc-period"><span className="sr-only">Activity period</span><select value={period} onChange={e=>{setPeriod(Number(e.target.value));setSelected(null);}}><option value={7}>Last 7 days</option><option value={14}>Last 14 days</option></select></label>
  </div>
  <div className="cc-chart-meta"><div className="cc-chart-legend"><span><i/>Projects started</span><span><i/>Versions saved</span></div><p>{chartDate.format(active.at)} · {active.projects} started · {active.versions} saved</p></div>
  <div className="cc-bars-chart">
   <div className="cc-chart-axis" aria-hidden="true">{[3,2,1,0].map(n=><span key={n}>{n*step}</span>)}</div>
   <div ref={rail} className="cc-chart-columns" data-period={period} role="group" aria-label="Project activity by day">
    {days.map((day,i)=><button key={dateKey(day.at)} type="button" aria-label={`${chartDate.format(day.at)}: ${day.projects} projects started, ${day.versions} versions saved`} aria-pressed={activeIndex===i} tabIndex={activeIndex===i?0:-1} onKeyDown={e=>moveDay(e,i)} onClick={()=>setSelected(i)} onFocus={()=>setSelected(i)} onPointerEnter={e=>{if(e.pointerType==='mouse')setSelected(i);}}>
     <span className="cc-day-bars" aria-hidden="true" key={period}>{['projects','versions'].map(series=><i key={series} style={{'--cc-height':`${day[series]/scale*100}%`,'--cc-bar-delay':`${Math.min(i,8)*19}ms`}}/>)}</span>
     <span className="cc-day-label" aria-hidden="true">{period===7?chartDay.format(day.at):(i%2===0||i===days.length-1)?day.at.getDate():''}</span>
    </button>)}
   </div>
  </div>
  <p className="cc-chart-empty">{total>0?<><CountUp value={total}/> project and version events in this period.</>:'No projects or versions were saved in this period.'}</p>
 </section>;
}

function ProjectMix({projects}){
 const reduce=useReducedMotion();
 const types=[['Human websites','human','var(--cc-accent-line)'],['Canvas AI','ai','var(--cc-teal-line)'],['Domain requests','domain','var(--cc-gold-line)']];
 const slices=types.map(([label,kind,color])=>({label,color,count:projects.filter(p=>p.kind===kind).length}));
 const total=slices.reduce((sum,item)=>sum+item.count,0),signature=slices.map(s=>s.count).join(':');
 let seen=0;
 const boundaries=slices.map(item=>(seen+=item.count));
 return <section className="cc-distribution">
  <span className="cc-kicker">WORKSPACE BREAKDOWN</span><h3>Project mix</h3>
  <div className="cc-distribution-body">
   <div className="cc-mix-gauge" aria-hidden="true"><svg viewBox="0 0 250 133" focusable="false" key={signature}>
    {Array.from({length:48},(_,i)=>{
      const a=(i/47*Math.PI)-Math.PI, inner=82,outer=110;
      const type=total?boundaries.findIndex(stop=>stop>((i+.5)/48)*total):-1;
      return <motion.line key={i} x1={125+inner*Math.cos(a)} y1={120+inner*Math.sin(a)} x2={125+outer*Math.cos(a)} y2={120+outer*Math.sin(a)} stroke={slices[type]?.color||'var(--cc-line)'} strokeWidth="3.2" initial={reduce?false:{opacity:.24,pathLength:.38}} animate={{opacity:1,pathLength:1}} transition={{duration:reduce?0:.26,delay:reduce?0:i*.007}}/>;
    })}
   </svg><div><strong><CountUp value={total}/></strong><span>{total===1?'project':'projects'}</span></div></div>
   <dl>{slices.map(({label,color,count})=><div className="cc-type-row" key={label}><dt><i style={{background:color}}/>{label}</dt><dd><CountUp value={count}/></dd></div>)}</dl>
  </div>
  <small>{total?'Projects by type.':'Your project mix appears when you start a project.'}</small>
 </section>;
}

function MetricTrace({values,reduce}){
 const max=Math.max(1,...values),path=values.map((value,i)=>`${i?'L':'M'}${(i/(values.length-1)*114+3).toFixed(2)},${(33-value/max*24).toFixed(2)}`).join(' ');
 return <svg className="cc-metric-trace" viewBox="0 0 120 36" aria-hidden="true" focusable="false" preserveAspectRatio="none"><path d="M2 34H118" className="cc-metric-baseline"/><motion.path key={path} d={path} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" initial={reduce?false:{pathLength:0,opacity:.22}} animate={{pathLength:1,opacity:1}} transition={{duration:reduce?0:.62,delay:reduce?0:.15}}/></svg>;
}

export function ConsoleOverview({data,admin=false}){
 const projects=data.projects||[],waiting=projects.filter(p=>p.latest_version_id&&p.approved_version_id!==p.latest_version_id),live=projects.filter(p=>p.public_url),reduce=useReducedMotion();
 const firstName=data.profile?.full_name?.trim().split(/\s+/)[0];
 const trend=useMemo(()=>activityDays(projects,10),[projects]);
 const values=[
  [projects.length,admin?'Recent projects':'Your projects','folder','In this workspace'],
  [waiting.length,'Ready for review','check','New drafts or demos'],
  [live.length,'Live websites','globe','Published online'],
  admin?[(data.clients||[]).length,'Loaded customers','users','In recent records']:[Number(data.profile?.credits)||0,'Account credits','spark','Available balance']
 ];
 return <div className="cc-overview">
  <div className="cc-overview-top"><section className="cc-welcome"><div><span className="cc-kicker cc-welcome-badge"><i/>{admin?'STUDIO OVERVIEW':'WORKSPACE OVERVIEW'}</span><h2>Welcome back{firstName?', '+firstName:''}.</h2><p>{admin?'Review your projects, customer requests and launches.':'Review your websites, saved drafts and launch progress.'}</p></div><a className="cc-new-button" href={admin?'#/projects':'#/new'}><ConsoleIcon name={admin?'folder':'plus'} size={17}/>{admin?'Browse projects':'New project'}</a></section>
  <div className="cc-metrics">{values.map(([value,label,icon,caption],i)=><motion.article key={label} initial={reduce?false:{opacity:0,y:6}} animate={{opacity:1,y:0}} transition={{delay:reduce?0:i*.04,duration:reduce?0:.28}}>
   <span>{label}</span><span className={'cc-metric-icon cc-tone-'+i}><ConsoleIcon name={icon} size={17}/></span><strong><CountUp value={value}/></strong><small>{caption}</small>{i===0&&<MetricTrace values={trend.map(day=>day.projects)} reduce={reduce}/>}{i===1&&<MetricTrace values={trend.map(day=>day.versions)} reduce={reduce}/>}
  </motion.article>)}</div></div>
  <div className="cc-overview-charts"><ActivityChart projects={projects}/><ProjectMix projects={projects}/></div>
 </div>;
}

export function ProjectBrowser({projects,active,onSelect,admin=false,customerName=()=>'',initialQuery='',showFilters=true}){
 const [query,setQuery]=useState(initialQuery),[filter,setFilter]=useState('all'),[layout,setLayout]=useState('grid'),reduce=useReducedMotion();
 const filterGroup=useId(),layoutGroup=useId();
 useEffect(()=>setQuery(initialQuery),[initialQuery]);
 const shown=projects.filter(p=>(filter==='all'||p.kind===filter)&&[p.title,p.brief,customerName(p)].join(' ').toLowerCase().includes(query.toLowerCase()));
 return <section className="cc-browser" aria-label="Project browser">
  <div className="cc-browser-toolbar">
   {showFilters?<><LayoutGroup id={filterGroup}><div className="cc-filter-pills cc-segment" role="group" aria-label="Project type">
    {[['all','All projects'],['human','Human builds'],['ai','Canvas AI'],['domain','Domains']].map(([id,label])=><button key={id} type="button" className={filter===id?'is-active':''} aria-pressed={filter===id} onClick={()=>setFilter(id)}>
     {filter===id&&<ConsoleIndicator id="project-filter" reduce={reduce}/>}<span>{label} <small>{id==='all'?projects.length:projects.filter(p=>p.kind===id).length}</small></span>
    </button>)}
   </div></LayoutGroup><label className="cc-project-search"><ConsoleIcon name="search" size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Project name or brief…" aria-label="Filter projects"/></label></>:<span className="cc-browser-count">{shown.length} {shown.length===1?'project':'projects'}</span>}
   <LayoutGroup id={layoutGroup}><div className="cc-view-toggle cc-segment" role="group" aria-label="Project layout">
    {[['grid','Card grid'],['list','Compact list']].map(([id,label])=><button key={id} className={layout===id?'is-active':''} type="button" aria-label={label} aria-pressed={layout===id} onClick={()=>setLayout(id)}>
     {layout===id&&<ConsoleIndicator id="project-layout" reduce={reduce}/>}<ConsoleIcon name={id} size={17}/>
    </button>)}
   </div></LayoutGroup>
  </div>
  <motion.div layout={!reduce} className={'cc-project-grid is-'+layout}>{shown.map((p,i)=>{
   const versions=p.versions?.length||0,selected=active===p.id;
   return <motion.button layout={!reduce} type="button" className={'cc-project-card'+(selected?' is-selected':'')} key={p.id} onClick={()=>onSelect(p)} aria-pressed={selected} whileHover={reduce?undefined:{y:-2}} transition={{duration:.2}}>
    <div className="cc-project-card-top"><span className={'cc-project-avatar cc-avatar-'+i%4}>{(p.title||'C').split(/\s+/).map(w=>w[0]).join('').slice(0,2).toUpperCase()}</span><div><h3>{p.title}</h3><small>{admin?customerName(p):p.kind==='ai'?'Canvas AI project':p.kind==='domain'?'Website address':'Human website project'}</small></div><ConsoleIcon name="arrow" size={16}/></div>
    <span className={'cc-status cc-status-'+p.status}>{String(p.status||'new').replaceAll('_',' ')}</span>
    <p>{p.brief||'No project brief has been added.'}</p>
    <div className="cc-card-facts"><span><small>{p.public_url?'Website':'Current stage'}</small><b>{p.public_url?'Published':p.latest_version_id?'Demo available':'Brief & planning'}</b></span><span><small>Saved versions</small><b>{versions}</b></span></div>
    <div className="cc-card-foot"><span>{p.kind==='ai'?'Open AI workspace':admin?'Manage project':'Review project'}</span><ConsoleIcon name={p.kind==='ai'?'spark':'folder'} size={16}/></div>
   </motion.button>;
  })}</motion.div>
  {!shown.length&&<div className="cc-browser-empty"><ConsoleIcon name="folder" size={26}/><h3>{projects.length?'No projects match this view.':'No projects yet.'}</h3><p>{projects.length?'Try another search or filter.':'Create your first project when you’re ready.'}</p></div>}
 </section>;
}

export const AnimatedField=forwardRef(function AnimatedField({label,value,defaultValue='',onChange,onFocus,onBlur,className='',id:providedId,...props},ref){
 const generatedId=useId(),id=providedId||generatedId,[focused,setFocused]=useState(false),[localValue,setLocalValue]=useState(defaultValue),reduce=useReducedMotion(),controlled=value!==undefined;
 const filled=String(controlled?value:localValue).length>0,raised=focused||filled;
 return <div className={'cc-field '+className+(raised?' is-raised':'')}><label htmlFor={id} className="cc-field-label"><span className="sr-only">{label}</span><span aria-hidden="true">{label.split('').map((letter,index)=><motion.span key={index} animate={{y:raised?-22:0,scale:raised?.84:1}} transition={reduce?{duration:0}:{type:'spring',stiffness:400,damping:30,delay:index*.009}}>{letter===' '?'\u00a0':letter}</motion.span>)}</span></label><input {...props} ref={ref} id={id} {...(controlled?{value}:{defaultValue})} placeholder=" " onFocus={e=>{setFocused(true);onFocus?.(e);}} onBlur={e=>{setFocused(false);setLocalValue(e.target.value);onBlur?.(e);}} onChange={e=>{setLocalValue(e.target.value);onChange?.(e);}} onAnimationStart={e=>{if(e.animationName==='cc-autofill')setLocalValue(e.currentTarget.value);}}/></div>;
});

export const PromptComposer=forwardRef(function PromptComposer({value,onChange,disabled,canSubmit,workingText,attachments=[],onAttachments,onRemove,compact=false,label='Describe your website',submitLabel='Create my website',placeholder='Describe your business, the pages you need and the style you have in mind…'},ref){
 const [dragging,setDragging]=useState(false),[preview,setPreview]=useState(null);
 const field=useRef(null),fileRef=useRef(null),imageRef=useRef(null),dialogRef=useRef(null);
 const origin=useRef(null),flight=useRef(null),leaving=useRef(false);
 const id=useId(),reduce=useReducedMotion(),fileDisabled=disabled||attachments.length>=6;
 useLayoutEffect(()=>{
  if(!field.current)return;
  field.current.style.height='auto';
  field.current.style.height=Math.min(compact?154:220,Math.max(compact?60:96,field.current.scrollHeight))+'px';
 },[value,compact]);
 useLayoutEffect(()=>{
  const dialog=dialogRef.current;
  if(!preview||!dialog)return;
  if(!dialog.open)dialog.showModal();
  const from=origin.current?.getBoundingClientRect(),to=dialog.getBoundingClientRect();
  if(!reduce&&from?.width&&to.width&&dialog.animate){
   const transform=`translate(${from.left+from.width/2-to.left-to.width/2}px,${from.top+from.height/2-to.top-to.height/2}px) scale(${Math.max(.24,from.width/to.width)},${Math.max(.24,from.height/to.height)})`;
   flight.current=dialog.animate([{transform,opacity:.34},{transform:'none',opacity:1}],{duration:330,easing:'cubic-bezier(.16,.82,.26,1)'});
  }
  return()=>{flight.current?.cancel();flight.current=null;leaving.current=false;};
 },[preview,reduce]);
 function receive(event){
  const files=Array.from(event.target.files||[]);event.target.value='';
  if(files.length)onAttachments(files);
 }
 function dragOver(event){
  if(!Array.from(event.dataTransfer.types).includes('Files'))return;
  event.preventDefault();
  event.dataTransfer.dropEffect=fileDisabled?'none':'copy';
  if(!fileDisabled)setDragging(true);
 }
 function drop(event){
  if(!event.dataTransfer.files.length)return;
  event.preventDefault();setDragging(false);
  if(!fileDisabled)onAttachments(Array.from(event.dataTransfer.files));
 }
 function closePreview(){
  const dialog=dialogRef.current;if(!dialog||leaving.current)return;
  const done=()=>{if(dialog.open)dialog.close();setPreview(null);origin.current?.focus({preventScroll:true});origin.current=null;leaving.current=false;};
  const to=origin.current?.getBoundingClientRect(),from=dialog.getBoundingClientRect();
  if(reduce||!to?.width||!from.width||!dialog.animate){done();return;}
  leaving.current=true;flight.current?.cancel();
  const transform=`translate(${to.left+to.width/2-from.left-from.width/2}px,${to.top+to.height/2-from.top-from.height/2}px) scale(${Math.max(.28,to.width/from.width)},${Math.max(.28,to.height/from.height)})`;
  flight.current=dialog.animate([{transform:'none',opacity:1},{transform,opacity:.18}],{duration:200,easing:'cubic-bezier(.3,0,.45,1)',fill:'both'});
  flight.current.onfinish=done;
 }
 return <motion.div layout={reduce?false:'size'} transition={{layout:reduce?{duration:0}:{type:'spring',stiffness:470,damping:41}}} className={'cc-prompt'+(compact?' is-compact':'')+(dragging?' is-dropping':'')+(value?' has-draft':'')} onDragOver={onAttachments?dragOver:undefined} onDragLeave={e=>{if(!(e.relatedTarget instanceof Node)||!e.currentTarget.contains(e.relatedTarget))setDragging(false);}} onDrop={onAttachments?drop:undefined}>
  {attachments.length>0&&<div className="cc-prompt-files" aria-label="Selected references">{attachments.map(item=><motion.div key={item.id} initial={reduce?false:{opacity:0,y:4}} animate={{opacity:1,y:0}} transition={{duration:reduce?0:.16}} className="cc-prompt-file">
   <button type="button" onClick={e=>{origin.current=e.currentTarget;setPreview(item);}} aria-label={'Preview '+item.file.name}>{item.url?<img src={item.url} alt=""/>:<ConsoleIcon name="file"/>}<span>{item.file.name}</span></button><button type="button" disabled={disabled} aria-label={'Remove '+item.file.name} onClick={()=>onRemove(item.id)}><ConsoleIcon name="close" size={14}/></button>
  </motion.div>)}</div>}
  <textarea ref={node=>{field.current=node;if(typeof ref==='function')ref(node);else if(ref)ref.current=node;}} id={id} aria-label={label} aria-describedby={onAttachments?id+'-references':undefined} value={value} onChange={e=>onChange(e.target.value)} required maxLength={3000} rows={compact?2:3} disabled={disabled} placeholder={placeholder} onKeyDown={e=>{if(!e.nativeEvent.isComposing&&(e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();e.currentTarget.form?.requestSubmit();}}}/>
  <div className="cc-prompt-bottom">
   <div className="cc-prompt-controls">
    {onAttachments&&<>
     <input ref={fileRef} type="file" multiple hidden disabled={fileDisabled} onChange={receive}/>
     <input ref={imageRef} type="file" accept="image/*" multiple hidden disabled={fileDisabled} onChange={receive}/>
     <button className="cc-add-files" type="button" disabled={fileDisabled} onClick={()=>fileRef.current?.click()} aria-label="Attach private reference files" title="Attach files"><ConsoleIcon name="attach" size={17}/></button>
     <button className="cc-add-files" type="button" disabled={fileDisabled} onClick={()=>imageRef.current?.click()} aria-label="Attach private reference images" title="Attach images"><ConsoleIcon name="image" size={17}/></button>
    </>}
    <span className="cc-prompt-status-slot"><AnimatePresence initial={false} mode="wait">
     <motion.span key={workingText||'auto'} initial={reduce?false:{opacity:.25,y:4}} animate={{opacity:1,y:0}} exit={reduce?undefined:{opacity:.25,y:-3}} transition={{duration:reduce?0:.14}} className={'cc-prompt-state'+(workingText?' is-working':'')} role={workingText?'status':undefined} title={workingText?undefined:'Canvas selects an available model automatically'}>{workingText?<i aria-hidden="true"/>:<ConsoleIcon name="spark" size={14}/>}<span>{workingText||'Auto model'}</span></motion.span>
    </AnimatePresence></span>
   </div>
   <div className="cc-prompt-actions"><span className="cc-prompt-count">{value.length}/3000</span><motion.button whileTap={reduce?undefined:{scale:.94}} className="cc-prompt-submit" type="submit" aria-label={submitLabel} title={submitLabel} disabled={disabled||!canSubmit||!value.trim()}>{!compact&&<span>{submitLabel}</span>}<ConsoleIcon name="up" size={17}/></motion.button></div>
  </div>
  {onAttachments&&<p className="cc-reference-note" id={id+'-references'}>{dragging?'Drop your reference files here.':attachments.length?'References are shared privately with Hritvik. Canvas AI uses your written prompt.':'Files and images are private project references.'}</p>}
  {preview&&<dialog ref={dialogRef} className="cc-file-dialog" aria-label={'File preview: '+preview.file.name} onCancel={e=>{e.preventDefault();closePreview();}} onClick={e=>{if(e.target===e.currentTarget)closePreview();}}>
   <button type="button" aria-label="Close file preview" onClick={closePreview}><ConsoleIcon name="close"/></button>
   {preview.url?<img src={preview.url} alt={preview.file.name}/>:<div><ConsoleIcon name="file" size={48}/><h3>{preview.file.name}</h3><p>{Math.ceil(preview.file.size/1024).toLocaleString()} KB · Private project reference</p></div>}
  </dialog>}
 </motion.div>;
});
