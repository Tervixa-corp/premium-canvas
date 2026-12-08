/** Five authored typographic scores. The page's existing scroll director owns
 * their clock; existing live objects, forms and native navigation keep ownership.
 * All illustration in this file is original SVG/CSS, with no external assets. */
import {clamp,segment,smooth} from './scroll-director.js?v=8cc99919ddb6576f';

let serial=0;
const node=source=>{const t=document.createElement('template');t.innerHTML=source;return t.content.firstElementChild;};
const all=(root,selector)=>[...root.querySelectorAll(selector)];
const fmt=n=>Number(n).toFixed(4);

function stylesheet(engine){
  let link=document.querySelector('link[data-signature-choreography]');
  if(!link){
    link=document.createElement('link');link.rel='stylesheet';
    const url=new URL('./signature-choreography.css?v=8cc99919ddb6576f',import.meta.url);url.search=new URL(import.meta.url).search;
    link.href=url.href;link.dataset.signatureChoreography='';document.head.append(link);
  }
  link.addEventListener('load',()=>engine.refresh(),{once:true,signal:engine.signal});
}

/** Cache layout on pointer entry. Scroll/resize invalidate the sample, so a
 * pointer paint never asks layout for geometry and never starts an idle loop. */
function pointerPlane(ctx,surface,target=surface,{x=7,y=10}={}){
  if(!surface||!target)return;
  let rect=null,point=null,frame=0;
  const reset=()=>{
    cancelAnimationFrame(frame);frame=0;rect=null;point=null;
    ctx.set(target,'--cx-pointer-x','0deg');ctx.set(target,'--cx-pointer-y','0deg');
    ctx.set(target,'--cx-pointer-light','50%');
  };
  const measure=event=>{
    if(!ctx.live()||!ctx.fine.matches||event.pointerType!=='mouse')return;
    rect=surface.getBoundingClientRect();
  };
  const paint=()=>{
    frame=0;if(!rect||!point||!ctx.live()||document.hidden)return;
    const px=clamp((point.x-rect.left)/Math.max(1,rect.width))-.5;
    const py=clamp((point.y-rect.top)/Math.max(1,rect.height))-.5;
    ctx.set(target,'--cx-pointer-x',fmt(-py*x)+'deg');
    ctx.set(target,'--cx-pointer-y',fmt(px*y)+'deg');
    ctx.set(target,'--cx-pointer-light',fmt(50+px*70)+'%');
  };
  surface.addEventListener('pointerenter',measure,{passive:true,signal:ctx.signal});
  surface.addEventListener('pointermove',event=>{
    if(!ctx.live()||!ctx.fine.matches||event.pointerType!=='mouse')return;
    // The first move after a scroll takes one fresh sample, then reuses it.
    if(!rect)measure(event);
    if(!rect)return;
    point={x:event.clientX,y:event.clientY};
    if(!frame)frame=requestAnimationFrame(paint);
  },{passive:true,signal:ctx.signal});
  surface.addEventListener('pointerleave',reset,{signal:ctx.signal});
  addEventListener('scroll',reset,{passive:true,signal:ctx.signal});
  addEventListener('resize',reset,{passive:true,signal:ctx.signal});
  document.addEventListener('visibilitychange',reset,{signal:ctx.signal});
  ctx.fine.addEventListener('change',reset,{signal:ctx.signal});
  const sizing=new ResizeObserver(()=>{rect=null;});sizing.observe(surface);
  ctx.onReset(reset);ctx.dispose(reset);ctx.dispose(()=>sizing.disconnect());
}

function context(root,engine,id){
  const owned=[],classed=[],properties=new Map(),resets=[],registrations=[],scores=[];
  const motion=matchMedia('(prefers-reduced-motion:reduce)');
  const fine=matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
  const wide=matchMedia('(min-width:901px) and (min-height:721px)');
  const connection=navigator.connection;
  const query=new URLSearchParams(location.search);
  const disabled=()=>query.get('motion')==='off'||query.get('motion')==='0'||
    [document.documentElement,document.body,root].some(el=>el?.dataset.motion==='off'||el?.dataset.canvasMotion==='off'||el?.dataset.motionEnabled==='false');
  const live=()=>!motion.matches&&!connection?.saveData&&!disabled();
  const set=(el,name,value)=>{
    if(!el)return;
    if(!properties.has(el))properties.set(el,new Map());
    const saved=properties.get(el);if(!saved.has(name))saved.set(name,el.style.getPropertyValue(name));
    el.style.setProperty(name,String(value));
  };
  const mark=(el,name)=>{if(el&&!el.classList.contains(name)){el.classList.add(name);classed.push([el,name]);}return el;};
  const make=source=>{const el=node(source);owned.push(el);return el;};
  const decorate=(host,source)=>{
    if(!host)return null;
    if(getComputedStyle(host).position==='static')set(host,'position','relative');
    const el=make(source);host.append(el);return el;
  };
  const add=(el,paint,{pin=false,media=wide,start=.92,end=.05}={})=>{
    if(!el)return;
    const score={paint,p:0,el};scores.push(score);
    const registration=engine.add(el,(p,reduced)=>{
      score.p=p;paint(p,reduced||!live(),wide.matches&&live());
    },{pin:pin&&media.matches&&live(),start,end});
    if(pin)registrations.push({registration,media});
    return registration;
  };
  const onDispose=[];
  const ctx={root,engine,id,signal:engine.signal,fine,wide,live,set,mark,make,decorate,add,
    dispose:fn=>onDispose.push(fn),onReset:fn=>resets.push(fn),
    media:query=>{const result=matchMedia(query);result.addEventListener('change',sync,{signal:engine.signal});return result;}};
  function sync(){
    root.dataset.signatureMode=live()?'full':'still';
    registrations.forEach(({registration,media})=>{if(registration)registration.pin=media.matches&&live();});
    resets.forEach(fn=>fn());scores.forEach(score=>score.paint(score.p,!live(),wide.matches&&live()));
    engine.refresh();
  }
  motion.addEventListener('change',sync,{signal:engine.signal});
  wide.addEventListener('change',sync,{signal:engine.signal});
  connection?.addEventListener?.('change',sync,{signal:engine.signal});
  const flags=new MutationObserver(sync);
  [root,document.body,document.documentElement].forEach(el=>flags.observe(el,{attributes:true,attributeFilter:['data-motion','data-canvas-motion','data-motion-enabled']}));
  root.dataset.signatureBrand=String(id);root.dataset.signatureMode=live()?'full':'still';
  engine.onDispose(()=>{
    flags.disconnect();onDispose.forEach(fn=>fn());owned.forEach(el=>el.remove());
    classed.forEach(([el,name])=>el.classList.remove(name));
    properties.forEach((props,el)=>props.forEach((value,name)=>value?el.style.setProperty(name,value):el.style.removeProperty(name)));
    delete root.dataset.signatureBrand;delete root.dataset.signatureMode;delete root.dataset.signatureScenes;
  });
  return ctx;
}

/** The curve is sampled once, not queried from SVG geometry during scroll. */
function curveSample(path,count=160){
  const length=path.getTotalLength();
  const samples=Array.from({length:count+1},(_,i)=>{const p=path.getPointAtLength(length*i/count);return {x:p.x,y:p.y};});
  return progress=>{
    const n=clamp(progress)*count,i=Math.min(count-1,Math.floor(n)),t=n-i;
    const a=samples[i],b=samples[i+1];
    return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,angle:Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI};
  };
}

function atlas(ctx,home){
  const {root,make,add,set,decorate}=ctx;
  if(home){
    const id='cx-atlas-curve-'+(++serial);
    const story=make([
      '<section class="cx-atlas-story" aria-label="A route of your own"><div class="cx-atlas-stage" data-pin-stage>',
      '<div class="cx-atlas-meta"><span>AERO ATLAS / FOLLOW A FEELING</span><span>A COLLECTION OF POSSIBILITIES</span></div>',
      '<div class="cx-atlas-heading"><h2>A route.<br><em>Of your own.</em></h2><p>A flight is the beginning.<br>The places between become part of the story.</p></div>',
      '<div class="cx-atlas-desk"><div class="cx-atlas-folio" aria-hidden="true">',
      '<div class="cx-atlas-fold cx-atlas-fold-a"><small>01 / THE FIRST IMPULSE</small><b>GO</b><span>A LITTLE FURTHER.</span></div>',
      '<div class="cx-atlas-fold cx-atlas-fold-b"><small>02 / THE OPEN INVITATION</small><b>GET</b><span>A NEW PERSPECTIVE.</span></div>',
      '<div class="cx-atlas-fold cx-atlas-fold-c"><small>03 / THE GOOD KIND OF</small><b>LOST.</b><span>COME BACK DIFFERENT.</span></div>',
      '<svg class="cx-atlas-thread" viewBox="0 0 1200 480" fill="none"><defs><path id="'+id+'" pathLength="1" d="M36 338C147 56 387 60 490 250S795 462 883 197 1115 111 1170 269"/></defs>',
      '<use class="cx-atlas-thread-ghost" href="#'+id+'"/><use class="cx-atlas-thread-live" href="#'+id+'" pathLength="1"/>',
      '<path class="cx-atlas-bearing" d="m-12 0 25-6-10 11-3-5Z"/><circle class="cx-atlas-traveller" r="8"/>',
      '<text><textPath href="#'+id+'" startOffset="9%">LEAVE ROOM FOR THE UNEXPECTED.</textPath></text>',
      '<path class="cx-atlas-crosses" d="M14 240H42M28 226V254M585 28H613M599 14V42M1140 410H1168M1154 396V424"/></svg>',
      '</div></div>',
      '<nav class="cx-atlas-directions" aria-label="Find a different direction"><a href="#/destination/bali"><span>01 / ISLAND DAYS</span>Bali <i>↗</i></a><a href="#/destination/kyoto"><span>02 / SLOWER STREETS</span>Kyoto <i>↗</i></a><a href="#/destination/lisbon"><span>03 / THE LONG WAY HOME</span>Lisbon <i>↗</i></a></nav>',
      '</div></section>'
    ].join(''));
    const anchor=root.querySelector('.atl-postcards')||root.querySelector('.atlas-intro');
    if(anchor)anchor.after(story);else root.append(story);
    const folio=story.querySelector('.cx-atlas-folio'),folds=all(story,'.cx-atlas-fold');
    const sample=curveSample(story.querySelector('defs path'));
    const traveller=story.querySelector('.cx-atlas-traveller'),bearing=story.querySelector('.cx-atlas-bearing');
    add(story,(p,still,wide)=>{
      const q=still?1:smooth(segment(p,.04,.94));
      const open=still||!wide?1:smooth(segment(p,.02,.64));
      set(story,'--cx-route',q);set(story,'--cx-map-pitch',fmt(wide?22-open*20:0)+'deg');
      set(story,'--cx-map-turn',fmt(wide?-8+open*9:0)+'deg');
      folds.forEach((fold,i)=>{
        const t=still||!wide?1:smooth(segment(open,i*.11,.58+i*.11));
        set(fold,'--cx-fold',fmt((1-t)*[61,-66,58][i])+'deg');
        set(fold,'--cx-fold-rise',fmt((1-t)*[10,40,70][i])+'px');
        set(fold,'--cx-fold-light',fmt(.06+(1-t)*.16));
      });
      const point=sample(q);traveller.setAttribute('cx',fmt(point.x));traveller.setAttribute('cy',fmt(point.y));
      bearing.setAttribute('transform','translate('+fmt(point.x)+' '+fmt(point.y)+') rotate('+fmt(point.angle)+')');
      set(folio,'--cx-type-travel',fmt(still||!wide?0:(q-.5)*-5)+'%');
    },{pin:true});
    pointerPlane(ctx,story.querySelector('.cx-atlas-desk'),folio,{x:7,y:11});
  }else{
    const route=location.hash.replace(/^#\/?/,'').split('/')[0];
    if(!['destination','explore','story','journal','stays'].includes(route))return;
    const frames=all(root,route==='destination'?'.destination-background':route==='story'?'.essay-hero':route==='journal'?'.journal-cover>div':'.stay-photo,.atlas-guide-image').slice(0,2);
    frames.forEach((frame,index)=>{
      const id='cx-atlas-ribbon-'+(++serial);ctx.mark(frame,'cx-atlas-context');
      const ribbon=decorate(frame,'<div class="cx-atlas-ribbon" aria-hidden="true"><svg viewBox="0 0 900 520" fill="none"><defs><path id="'+id+'" pathLength="1" d="M-40 390C110 66 365 91 430 270S735 470 950 80"/></defs><use href="#'+id+'" class="cx-atlas-thread-ghost"/><use href="#'+id+'" class="cx-atlas-thread-live" pathLength="1"/><text><textPath href="#'+id+'" startOffset="17%">'+(route==='story'||route==='journal'?'A DIFFERENT WAY TO SEE.':'LEAVE ROOM FOR ELSEWHERE.')+'</textPath></text><circle r="7"/></svg><span>ATLAS / A NEW PERSPECTIVE</span></div>');
      const sample=curveSample(ribbon.querySelector('defs path')),dot=ribbon.querySelector('circle');
      add(frame,(p,still,wide)=>{
        const q=still?1:smooth(p),point=sample(q);set(ribbon,'--cx-route',q);
        dot.setAttribute('cx',fmt(point.x));dot.setAttribute('cy',fmt(point.y));
        set(ribbon,'--cx-ribbon-turn',fmt(wide?(q-.5)*(index?7:-7):0)+'deg');
      },{start:1,end:-.12});
      pointerPlane(ctx,frame,ribbon,{x:3,y:5});
    });
  }
}

function lightInstrument(ctx,frame,anchor,{pin=false,media=ctx.wide,compact=false}={}){
  if(!frame)return;
  ctx.mark(frame,'cx-au-light-surface');
  const instrument=ctx.decorate(frame,[
    '<div class="cx-au-light-instrument '+(compact?'cx-au-light-compact':'')+'" aria-hidden="true">',
    '<div class="cx-au-shadow-field"></div><div class="cx-au-louvres">',
    Array.from({length:11},(_,i)=>'<i style="--cx-blade-index:'+i+'"></i>').join(''),
    '</div><div class="cx-au-sunplot"><svg viewBox="0 0 480 160" fill="none"><path class="cx-au-suntrack" d="M24 132Q240-105 456 132" pathLength="1"/><path d="M24 132H456M24 125V140M240 6V20M456 125V140"/><circle r="7"/></svg><span>FIRST LIGHT</span><span>OPEN AIR</span><b>THE DAY, THROUGH THE TREES.</b></div>',
    '<div class="cx-au-light-words"><span>LIGHT</span><span>FINDS</span><span>A WAY.</span></div></div>'
  ].join(''));
  const blades=all(instrument,'.cx-au-louvres i'),words=all(instrument,'.cx-au-light-words span');
  const sample=curveSample(instrument.querySelector('.cx-au-suntrack')),sun=instrument.querySelector('circle');
  ctx.add(anchor||frame,(p,still,wide)=>{
    const q=still ? .53 : smooth(p),open=still||!wide ? .76 : smooth(segment(q,.04,.86));
    ctx.set(instrument,'--cx-day',fmt(q));ctx.set(instrument,'--cx-shadow-angle',fmt(-27+q*43)+'deg');
    ctx.set(instrument,'--cx-shadow-x',fmt(-20+q*43)+'%');
    ctx.set(instrument,'--cx-shadow-strength',fmt(still ? .14 : .1+Math.sin(q*Math.PI)*.22));
    blades.forEach((blade,i)=>{
      const local=still||!wide ? .8 : smooth(segment(open,i*.019,.68+i*.019));
      ctx.set(blade,'--cx-blade-turn',fmt(18+local*65)+'deg');
      ctx.set(blade,'--cx-blade-lean',fmt(wide?(q-.5)*(i-5)*.7:0)+'deg');
    });
    words.forEach((word,i)=>{
      ctx.set(word,'--cx-word-distance',fmt(wide?(q-.5)*[18,-12,8][i]:0)+'px');
      ctx.set(word,'--cx-word-ink',fmt(.25+.75*(still?1:segment(q,i*.17,.45+i*.17))));
    });
    const point=sample(q);sun.setAttribute('cx',fmt(point.x));sun.setAttribute('cy',fmt(point.y));
  },{pin,media,start:.95,end:.06});
  pointerPlane(ctx,frame,instrument,{x:4,y:7});
}

function auralis(ctx,home){
  if(home){
    const portal=ctx.root.querySelector('.auralis-light-portal');
    const media=ctx.media('(min-width:701px) and (min-height:601px) and (prefers-reduced-motion:no-preference)');
    lightInstrument(ctx,portal?.querySelector('.auralis-portal-landscape'),portal,{pin:true,media});
    const spotlight=ctx.root.querySelector('.spotlight-picture');
    if(spotlight)lightInstrument(ctx,spotlight,spotlight,{compact:true});
  }else{
    const route=location.hash.slice(1);
    let selector='';
    if(route.startsWith('/retreat/'))selector='.property-arrival-visual';
    else if(route.startsWith('/room/'))selector='.room-main-visual';
    else if(route==='/philosophy')selector='.philosophy-panorama';
    else if(route==='/experience/forest')selector='.modern-forest-cover';
    else if(route==='/stays')selector='.modern-stay-picture';
    else if(route==='/dining')selector='.dining-hero-visual';
    if(selector)all(ctx.root,selector).slice(0,3).forEach(frame=>lightInstrument(ctx,frame,frame,{compact:true}));
  }
}

const vxCopy={
  index:['THE GESTURE BEFORE THE MACHINE','FORM.','FEELING.','FORWARD.','A line becomes an instinct. An instinct becomes a response.','./design.html','Explore the design'],
  design:['DESIGN / THE LINE OF INTENTION','LOW.','WIDE.','RESOLVED.','A single gesture. Considered from every perspective.','./vx-01.html','Discover VX–01'],
  engineering:['ENGINEERING / AN ORDERED RESPONSE','ENERGY.','ORDER.','RESPONSE.','The architecture beneath the feeling.','./electric.html','Explore electric response'],
  interior:['INTERIOR / ATTENTION, REFOCUSED','LESS.','NOISE.','MORE YOU.','A quieter environment. A closer connection.','./configure.html','Enter the studio'],
  'vx-01':['VX–01 / GRAND TOURING','FORM.','FEELING.','FORWARD.','One continuous idea, from the light to the horizon.','./configure.html','Make it your expression'],
  'vx-01-r':['VX–01 R / PERFORMANCE STUDY','LOWER.','SHARPER.','CLOSER.','A more focused expression of the same instinct.','./configure.html','Explore your combination']
};
function veloce(ctx,home){
  const {root,make,add,set}=ctx,page=home?'index':document.body.dataset.page||(location.pathname.split('/').pop()||'').replace('.html','');
  const copy=vxCopy[page];
  if(copy){
    const section=make([
      '<section class="cx-vx-velocity '+(!home?'cx-vx-velocity-inner':'')+'" aria-label="'+copy[0]+'">',
      '<div class="cx-vx-velocity-meta"><span>VELOCE / '+copy[0]+'</span><span>INPUT → INSTINCT → RESPONSE</span></div>',
      '<div class="cx-vx-type-space"><div class="cx-vx-type-ghost" aria-hidden="true">'+copy[2]+'</div>',
      '<h2>'+[1,2,3].map((i)=>'<span><b>'+copy[i]+'</b><i aria-hidden="true">'+copy[i]+'</i></span>').join('')+'</h2>',
      '<div class="cx-vx-cutlines" aria-hidden="true"><i></i><i></i><i></i></div></div>',
      '<div class="cx-vx-velocity-foot"><p>'+copy[4]+'</p><a href="'+copy[5]+'">'+copy[6]+' <span>↗</span></a></div></section>'
    ].join(''));
    const anchor=home?root.querySelector('.motion-opening'):root.querySelector('.product-hero,.page-top,.interior-arrival');
    if(anchor)anchor.after(section);else root.append(section);
    const lines=all(section,'h2>span'),space=section.querySelector('.cx-vx-type-space');
    add(section,(p,still,wide)=>{
      const q=still ? .5 : p,drive=smooth(segment(q,.08,.89));
      set(section,'--cx-velocity',fmt(drive));set(section,'--cx-ghost-x',fmt((drive-.5)*-32)+'%');
      lines.forEach((line,i)=>{
        const t=smooth(segment(drive,i*.055,.80+i*.055)),direction=i%2?-1:1;
        set(line,'--cx-velocity-x',fmt(still?0:(t-.5)*direction*(wide?30:7))+'%');
        set(line,'--cx-velocity-skew',fmt(still?0:(1-t)*direction*-10)+'deg');
        set(line,'--cx-velocity-depth',fmt(wide?(1-t)*[15,-25,45][i]:0)+'px');
        set(line,'--cx-stroke-shift',fmt(still?0:(1-t)*direction*17)+'px');
      });
    },{start:1,end:-.15});
    pointerPlane(ctx,section,space,{x:3,y:5});
  }
  const shutters=root.querySelector('[data-vx-shutters]');
  if(shutters){
    ctx.mark(shutters,'cx-vx-diagonal');
    const media=ctx.media('(min-width:760px) and (min-height:801px) and (prefers-reduced-motion:no-preference)');
    const blade=ctx.decorate(shutters.querySelector('.vx-shutter-stage'),'<div class="cx-vx-precision-blade" aria-hidden="true"><span>PRECISION IS A FEELING.</span><i></i><b>VX / 01</b></div>');
    add(shutters,(p,still)=>{
      const q=still||!media.matches?0:smooth(segment(p,.08,.84));
      set(shutters,'--cx-diagonal',fmt(q));set(blade,'--cx-cut-drive',fmt(still ? .5 : p));
    },{pin:true,media});
    pointerPlane(ctx,shutters.querySelector('.vx-shutter-stage'),blade,{x:1,y:3});
  }
}

function orbitMarkup(id,phrase){
  return [
    '<svg viewBox="-320 -320 640 640" fill="none"><defs><path id="'+id+'" d="M0-278A278 278 0 1 1-.01-278"/></defs>',
    '<circle class="cx-ora-orbit-track" r="278"/><circle class="cx-ora-orbit-dotted" r="244"/>',
    '<text><textPath href="#'+id+'" startOffset="0%">'+phrase+' · '+phrase+' · </textPath></text>',
    '<text><textPath href="#'+id+'" startOffset="50%">'+phrase+' · '+phrase+' · </textPath></text>',
    '<g class="cx-ora-orbit-indices">'+Array.from({length:24},(_,i)=>'<path d="M0-300V-'+(i%6?294:286)+'" transform="rotate('+i*15+')"/>').join('')+'</g>',
    '<path class="cx-ora-orbit-cross" d="M-12-308H12M0-320V-296M-12 308H12M0 296V320"/></svg>'
  ].join('');
}

function oraOrbit(ctx,host,anchor,{watch=false,phrase='ORA ATELIER / A PERSONAL MEASURE',pin=false,media=ctx.wide}={}){
  if(!host)return;
  const id='cx-ora-orbit-'+(++serial);
  ctx.mark(host,watch?'cx-ora-watch-stage':'cx-ora-context');
  const shell=ctx.decorate(host,'<div class="cx-ora-orbit-shell" aria-hidden="true">'+orbitMarkup(id,phrase)+'</div>');
  const notes=watch?ctx.decorate(host,[
    '<div class="cx-ora-calibre-notes" aria-hidden="true">',
    '<div><small>01 / CASE</small><b>A form, held in balance.</b><i></i></div>',
    '<div><small>02 / DIAL</small><b>A deliberate centre.</b><i></i></div>',
    '<div><small>03 / CRYSTAL</small><b>Light across the surface.</b><i></i></div></div>'
  ].join('')):null;
  const items=notes?all(notes,':scope>div'):[];
  ctx.add(anchor||host,(p,still,wide)=>{
    const q=still ? .45 : p;
    ctx.set(shell,'--cx-orbit-turn',fmt(-28+q*130)+'deg');
    ctx.set(shell,'--cx-orbit-pitch',fmt(wide?33-q*48:0)+'deg');
    ctx.set(shell,'--cx-orbit-yaw',fmt(wide?-16+q*25:0)+'deg');
    ctx.set(shell,'--cx-orbit-size',fmt(wide?1+Math.sin(q*Math.PI)*.07:1));
    ctx.set(shell,'--cx-orbit-ink',fmt(watch ? .18+Math.sin(q*Math.PI)*.24 : .42));
    items.forEach((item,i)=>{
      const focus=still ? .65 : Math.max(0,1-Math.abs(q-[.28,.53,.79][i])/.21);
      ctx.set(item,'--cx-note-focus',fmt(focus));
      ctx.set(item,'--cx-note-offset',fmt(wide?(1-focus)*(i%2?-12:12):0)+'px');
    });
  },{pin,media,start:.95,end:.06});
  pointerPlane(ctx,host,shell,{x:4,y:7});
}
function ora(ctx,home){
  if(home){
    const watch=ctx.root.querySelector('.motion-opening');
    oraOrbit(ctx,watch?.querySelector('.motion-stage'),watch,{watch:true,pin:true});
    const art=ctx.root.querySelector('.ln-mechanics-object');
    oraOrbit(ctx,art,art,{phrase:'ENERGY / TRANSMISSION / REGULATION'});
  }else{
    const isObject=/^#\/(?:objects|product\/(?:arc|form))/.test(location.hash);
    const selector=ctx.root.querySelector('.product-page')?'.ora-study-view':ctx.root.querySelector('.materials-page')?'.material-lab-image':ctx.root.querySelector('.atelier-hero')?'.atelier-hero':ctx.root.querySelector('.services-page')?'.service-closer':'.account-entry-photo';
    all(ctx.root,selector).slice(0,1).forEach(host=>oraOrbit(ctx,host,host,{phrase:isObject?'ORA / FORM / MATERIAL / EVERYDAY':'ORA / SURFACE / PROPORTION / PURPOSE'}));
  }
}

function architectureType(ctx,host,anchor,{home=false}={}){
  if(!host)return;
  ctx.mark(host,'cx-ae-type-host');
  const space=ctx.decorate(host,'<div class="cx-ae-type-space" aria-hidden="true"><div class="cx-ae-letter-planes">'+
    [...'AETHER'].map((letter,i)=>'<span style="--cx-letter:'+i+'"><b>'+letter+'</b><i>0'+(i+1)+' / A DIFFERENT CURRENT</i></span>').join('')+'</div><div class="cx-ae-type-horizon"></div></div>');
  const letters=all(space,'.cx-ae-letter-planes>span');
  const media=ctx.media('(min-width:901px) and (min-height:601px) and (prefers-reduced-motion:no-preference)');
  ctx.add(anchor||host,(p,still,wide)=>{
    const q=still ? .56 : smooth(p);
    ctx.set(space,'--cx-ae-type-turn',fmt(wide?21-q*28:0)+'deg');
    letters.forEach((letter,i)=>{
      const t=still||!wide?1:smooth(segment(q,i*.05,.57+i*.05));
      ctx.set(letter,'--cx-letter-turn',fmt(wide?(1-t)*-53:0)+'deg');
      ctx.set(letter,'--cx-letter-z',fmt(wide?(1-t)*(i-2.5)*110:0)+'px');
      ctx.set(letter,'--cx-letter-rise',fmt(wide?(1-t)*[15,50,85,40,70,100][i]:0)+'px');
      ctx.set(letter,'--cx-letter-light',fmt(.05+t*.14));
    });
  },{pin:home,media,start:1,end:-.1});
  pointerPlane(ctx,host,space,{x:4,y:6});
}

function cameraFrames(ctx,host,anchor,{home=false}={}){
  if(!host)return;
  ctx.mark(host,'cx-ae-camera-host');
  const assembly=ctx.decorate(host,'<div class="cx-ae-camera-space" aria-hidden="true">'+
    ['THRESHOLD','OUTLOOK','WITHIN'].map((word,i)=>'<div class="cx-ae-camera-frame" style="--cx-frame:'+i+'"><i></i><i></i><i></i><i></i><span>0'+(i+1)+' / '+word+'</span><b>'+word+'</b></div>').join('')+'</div>');
  const frames=all(assembly,'.cx-ae-camera-frame');
  const media=ctx.media('(min-width:901px) and (min-height:601px) and (prefers-reduced-motion:no-preference)');
  ctx.add(anchor||host,(p,still,wide)=>{
    const q=still ? .58 : smooth(p);
    ctx.set(assembly,'--cx-frame-pitch',fmt(wide?24-q*26:0)+'deg');
    ctx.set(assembly,'--cx-frame-yaw',fmt(wide?-15+q*19:0)+'deg');
    frames.forEach((frame,i)=>{
      const t=still||!wide ? .6 : smooth(segment(q,i*.13,.55+i*.13));
      ctx.set(frame,'--cx-frame-z',fmt(wide?-270+i*100+t*155:0)+'px');
      ctx.set(frame,'--cx-frame-scale',fmt(wide ? .82+i*.11+t*.12 : .88+i*.05));
      ctx.set(frame,'--cx-frame-ink',fmt(.12+(1-Math.abs(.5-t)*2)*.35));
      ctx.set(frame,'--cx-frame-label',fmt(still ? .3 : Math.max(.12,1-Math.abs(q-[.19,.49,.79][i])/.35)));
    });
  },{pin:home,media,start:.96,end:.04});
  pointerPlane(ctx,host,assembly,{x:4,y:6});
}
function aether(ctx,home){
  if(home){
    const word=ctx.root.querySelector('.ln-ae-word');
    architectureType(ctx,word?.querySelector('.ln-stage'),word,{home:true});
    const plan=ctx.root.querySelector('.ln-ae-plan');
    cameraFrames(ctx,plan?.querySelector('.ln-plan-assembly'),plan,{home:true});
  }else{
    const page=document.body.dataset.page||(location.pathname.split('/').pop()||'').replace('.html','');
    if(['architecture','vision','residences'].includes(page)){
      const host=ctx.root.querySelector('.v3-belief,.v3-cover,.v3-collection-intro,.page-heading');
      if(host)architectureType(ctx,host,host);
    }
    if(/^(horizon|garden|sky)$/.test(page)){
      cameraFrames(ctx,ctx.root.querySelector('.plan-preview'),ctx.root.querySelector('.v3-plan-intro'));
    }else if(/^residence-/.test(page)){
      // The real interactive floorplan stays flat and stationary. These frames
      // surround the existing illustrative cutaway, above the native room plan.
      cameraFrames(ctx,ctx.root.querySelector('.ae-spatial-art'),ctx.root.querySelector('.ae-spatial-study'));
    }else if(page==='architecture'){
      cameraFrames(ctx,ctx.root.querySelector('.feature-image'),ctx.root.querySelector('.v3-feature'));
    }
  }
}

export function mountSignatureChoreography(root,engine,{id,home=false}={}){
  if(!root||!engine||!{5:atlas,6:auralis,7:veloce,8:ora,9:aether}[id])return;
  stylesheet(engine);
  const ctx=context(root,engine,id);
  ({5:atlas,6:auralis,7:veloce,8:ora,9:aether}[id])(ctx,home);
  root.dataset.signatureScenes=String(root.querySelectorAll('[class*="cx-atlas-story"],.cx-atlas-ribbon,.cx-au-light-instrument,.cx-vx-velocity,.cx-vx-precision-blade,.cx-ora-orbit-shell,.cx-ae-type-space,.cx-ae-camera-space').length);
  engine.refresh();
}
