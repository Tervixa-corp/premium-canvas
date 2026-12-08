/** Private lifecycle for the Atlas / Auralis spatial studies. It deliberately
 * owns no app controls and performs no perpetual animation or layout polling. */
const clamp=value=>Math.max(0,Math.min(1,value));
const motionOff=()=>matchMedia('(prefers-reduced-motion:reduce)').matches||
  document.documentElement.dataset.motion==='off'||document.documentElement.dataset.canvasMotion==='off'||
  document.body.dataset.motion==='off'||Boolean(navigator.connection?.saveData);

export function mountSpatialStudy(section,{chapters,loadScene,pinned=false,onFrame=()=>{}}){
  const host=section.querySelector('[data-spatial-host]'),stage=section.querySelector('[data-spatial-stage]');
  if(!host||!stage)return()=>{};
  const abort=new AbortController(),signal=abort.signal;
  const reduced=matchMedia('(prefers-reduced-motion:reduce)'),fine=matchMedia('(hover:hover) and (pointer:fine)');
  const pinMedia=matchMedia('(min-width:761px) and (min-height:741px)');
  const buttons=[...section.querySelectorAll('[data-spatial-chapter]')];
  const title=section.querySelector('[data-spatial-title]'),copy=section.querySelector('[data-spatial-copy]'),counter=section.querySelector('[data-spatial-counter]');
  let api=null,disposed=false,nearby=false,visible=false,loading=0,failed=false,generation=0;
  let frame=0,delay=0,lastRender=-Infinity,dirty=true,warmDirty=true,needsMeasure=true,chapter=-1,manual=null;
  let top=0,height=1,stageHeight=1,offset=0,viewport=innerHeight,progress=0,hostBounds=null;
  let pointerX=0,pointerY=0;
  const scrollPosition=()=>pinned&&pinMedia.matches&&!motionOff()
    ?clamp((scrollY-top+offset)/Math.max(1,height-stageHeight))
    :clamp((scrollY-top+viewport*.78)/Math.max(1,height+viewport*.5));
  function cancel(){cancelAnimationFrame(frame);clearTimeout(delay);frame=0;delay=0;}
  function release(){generation++;loading=0;const previous=api;api=null;previous?.dispose();warmDirty=true;lastRender=-Infinity;host.dataset.spatialReady='false';}
  function measure(){
    const bounds=section.getBoundingClientRect(),art=host.getBoundingClientRect(),style=getComputedStyle(stage);
    top=scrollY+bounds.top;height=bounds.height;stageHeight=stage.offsetHeight;
    offset=style.position==='sticky'?(parseFloat(style.top)||0):0;viewport=innerHeight;
    hostBounds={left:art.left,top:art.top,width:art.width,height:art.height};
    api?.resize(Math.max(1,art.width),Math.max(1,art.height));needsMeasure=false;
  }
  function label(p){
    const current=Math.min(chapters.length-1,Math.floor(p*chapters.length));
    if(current===chapter)return;
    chapter=current;section.dataset.spatialChapter=String(current);
    if(title)title.textContent=chapters[current].title;
    if(copy)copy.textContent=chapters[current].copy;
    if(counter)counter.textContent=String(current+1).padStart(2,'0')+' / '+String(chapters.length).padStart(2,'0');
    buttons.forEach((button,index)=>button.setAttribute('aria-pressed',String(index===current)));
  }
  const mayPrepare=()=>!disposed&&(nearby||visible)&&!motionOff()&&!document.hidden;
  async function prepare(){
    if(api||loading||failed||!mayPrepare())return;
    const token=++generation;loading=token;
    try{
      // Import, construct, and draw once before arrival; offscreen scroll stays idle.
      const factory=await loadScene();
      if(token!==generation||!mayPrepare())return;
      const candidate=await factory(host);
      if(token!==generation||!mayPrepare()){candidate?.dispose();return;}
      api=candidate;needsMeasure=true;dirty=true;warmDirty=true;schedule();
    }catch(error){
      if(!disposed&&token===generation){failed=true;host.dataset.spatialState='fallback';section.dataset.spatialError=String(error?.message||'Spatial view unavailable').slice(0,160);release();}
    }finally{if(loading===token)loading=0;}
  }
  function paint(time){
    frame=0;if(disposed||document.hidden)return;
    if(needsMeasure)measure();
    const still=motionOff();section.dataset.spatialStatic=String(still||failed);progress=still?0:(manual??scrollPosition());
    label(progress);section.style.setProperty('--spatial-progress',progress.toFixed(4));
    onFrame(progress,{still,section});
    if(still){if(api)release();host.dataset.spatialState='still';dirty=false;return;}
    if(!visible&&(!nearby||!warmDirty))return;
    if(!api){prepare();return;}
    if(!dirty)return;
    const interval=(innerWidth<761?1000/30:1000/60)-.7;
    if(time-lastRender<interval){delay=setTimeout(()=>{delay=0;schedule();},Math.ceil(interval-(time-lastRender)));return;}
    try{
      api.render(progress,{x:fine.matches?pointerX:0,y:fine.matches?pointerY:0},time);
      host.dataset.spatialReady='true';host.dataset.spatialState='ready';lastRender=time;dirty=false;warmDirty=false;
    }catch(error){failed=true;host.dataset.spatialState='fallback';section.dataset.spatialError=String(error?.message||'Spatial view unavailable').slice(0,160);release();}
  }
  function schedule(){if(!disposed&&!frame&&!delay&&!document.hidden)frame=requestAnimationFrame(paint);}
  function scroll(){manual=null;dirty=true;pointerX=0;pointerY=0;hostBounds=null;if(visible||(nearby&&warmDirty))schedule();}
  function resize(){needsMeasure=true;hostBounds=null;dirty=true;warmDirty=true;if(visible||nearby||motionOff())schedule();}
  function invalidate(){dirty=true;warmDirty=true;if(visible||nearby)schedule();}
  function pointer(event){
    if(!fine.matches||motionOff()||event.pointerType==='touch')return;
    if(!hostBounds){const bounds=host.getBoundingClientRect();hostBounds={left:bounds.left,top:bounds.top,width:bounds.width,height:bounds.height};}
    pointerX=Math.max(-1,Math.min(1,(event.clientX-hostBounds.left)/Math.max(1,hostBounds.width)*2-1));
    pointerY=Math.max(-1,Math.min(1,(event.clientY-hostBounds.top)/Math.max(1,hostBounds.height)*2-1));dirty=true;schedule();
  }
  function resetPointer(){if(!pointerX&&!pointerY)return;pointerX=0;pointerY=0;hostBounds=null;dirty=true;if(visible)schedule();}
  function preferences(){
    if(motionOff()){cancel();release();host.dataset.spatialState='still';}
    else{failed=false;host.dataset.spatialState='poster';prepare();}
    manual=null;chapter=-1;needsMeasure=true;dirty=true;warmDirty=true;schedule();
  }
  function visibility(){if(document.hidden){cancel();resetPointer();}else{needsMeasure=true;dirty=true;warmDirty=true;prepare();if(visible||nearby)schedule();}}
  buttons.forEach((button,index)=>button.addEventListener('click',()=>{
    if(motionOff())return;
    const p=(index+.35)/chapters.length;
    if(pinned&&pinMedia.matches){if(needsMeasure)measure();scrollTo({top:top-offset+Math.max(1,height-stageHeight)*p,behavior:'smooth'});}
    else{manual=p;dirty=true;schedule();}
  },{signal}));
  host.addEventListener('pointermove',pointer,{passive:true,signal});host.addEventListener('pointerleave',resetPointer,{signal});
  section.addEventListener('spatial-study:update',invalidate,{signal});
  host.addEventListener('webglcontextlost',event=>{if(disposed||!api||motionOff())return;event.preventDefault();failed=true;host.dataset.spatialState='fallback';release();},{capture:true,signal});
  addEventListener('scroll',scroll,{passive:true,signal});addEventListener('resize',resize,{passive:true,signal});
  document.addEventListener('visibilitychange',visibility,{signal});reduced.addEventListener('change',preferences,{signal});
  navigator.connection?.addEventListener('change',preferences,{signal});
  fine.addEventListener('change',resetPointer,{signal});pinMedia.addEventListener('change',resize,{signal});
  const sizing=new ResizeObserver(resize);sizing.observe(section);sizing.observe(host);
  const warmup=new IntersectionObserver(entries=>{
    if(disposed)return;nearby=entries[0].isIntersecting;
    if(nearby){needsMeasure=true;prepare();if(warmDirty)schedule();}else if(!visible)cancel();
  },{rootMargin:'900px 0px'});warmup.observe(host);
  const observer=new IntersectionObserver(entries=>{
    if(disposed)return;visible=entries[0].isIntersecting;
    if(visible){needsMeasure=true;dirty=true;prepare();schedule();}else if(nearby&&warmDirty)schedule();else cancel();
  },{rootMargin:'70px 0px'});observer.observe(host);
  const settings=new MutationObserver(preferences);settings.observe(document.documentElement,{attributes:true,attributeFilter:['data-motion','data-canvas-motion']});settings.observe(document.body,{attributes:true,attributeFilter:['data-motion']});
  document.fonts?.ready.then(()=>{if(!disposed)resize();});
  host.dataset.spatialState=motionOff()?'still':'poster';measure();label(0);schedule();
  return()=>{if(disposed)return;disposed=true;cancel();abort.abort();warmup.disconnect();observer.disconnect();sizing.disconnect();settings.disconnect();release();section.style.removeProperty('--spatial-progress');};
}

/** Main route replacement, including same-route app re-renders, is the boundary.
 * Content edits inside forms never remount a scene or discard user input. */
export function watchSpatialRoutes({id,mount}){
  if(Number(location.pathname.match(/\/(?:price-demos|demo)\/(\d+)(?:\/|$)/)?.[1])!==id)return;
  const main=document.querySelector('main');if(!main)return;
  let first=null,cleanup=null,frame=0,suspended=false,stopped=false;
  function schedule(){if(!frame&&!stopped&&!suspended)frame=requestAnimationFrame(sync);}
  function sync(){
    frame=0;if(stopped||suspended||!main.firstElementChild)return;
    // Let the existing brand composition finish before choosing an insertion site.
    if(document.body.dataset.motionLoader==='loading'||!document.body.dataset.motionLoader)return;
    if(first===main.firstElementChild)return;
    cleanup?.();cleanup=null;first=main.firstElementChild;
    cleanup=mount(main,(location.hash.slice(1)||'/').split('?')[0])||null;
    main.dataset.spatialEdition=String(id);
  }
  const changes=new MutationObserver(()=>{if(first!==main.firstElementChild)schedule();});changes.observe(main,{childList:true});
  const ready=new MutationObserver(schedule);ready.observe(document.body,{attributes:true,attributeFilter:['data-motion-loader']});
  function hide(){suspended=true;cancelAnimationFrame(frame);frame=0;cleanup?.();cleanup=null;first=null;}
  function show(){suspended=false;schedule();}
  addEventListener('pagehide',hide);addEventListener('pageshow',show);schedule();
  return()=>{stopped=true;hide();changes.disconnect();ready.disconnect();removeEventListener('pagehide',hide);removeEventListener('pageshow',show);delete main.dataset.spatialEdition;};
}
