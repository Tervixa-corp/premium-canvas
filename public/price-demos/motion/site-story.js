/* Native scroll story, kinetic navigation and typography. Shared by the public
   sites and Canvas premium demos. Each Pages project has its own copy. */
import {createStoryField} from './story-field.js?v=8cc99919ddb6576f';

const clamp = value => Math.max(0, Math.min(1, value));
const reduced = () => document.documentElement.dataset.motion==='off' || matchMedia('(prefers-reduced-motion: reduce)').matches;
const chapterAt = progress => progress < .32 ? 0 : progress < .68 ? 1 : 2;
const captureWords = text => text.split(/(\s+)/u).filter(Boolean);
const startupDeadline = 12_000, seekDeadline = 6_000;

const chapterTimes = [0,.5,.9,1];

function measureTimeline(section, stage, beats) {
  const top = parseFloat(getComputedStyle(stage).top) || 0;
  const box=section.getBoundingClientRect();
  const start=Math.max(0,scrollY+box.top-top);
  const end=Math.max(start+1,scrollY+box.bottom-top-stage.offsetHeight);
  const travel=end-start;
  const safeBottom=innerHeight-Math.max(34,Math.min(76,innerHeight*.07));
  // Synchronize the film's key shots with readable copy, even when the opening
  // wraps to several extra lines. Measure the beat, not its translated caption.
  const captionAt=(beat,fallback)=>beat
    ? scrollY+beat.getBoundingClientRect().bottom-parseFloat(getComputedStyle(beat).paddingBlockEnd)-safeBottom
    : start+travel*fallback;
  const middle=Math.min(start+travel*.84,Math.max(start+travel*.22,captionAt(beats[1],.5)));
  const closing=Math.min(end-travel*.012,Math.max(middle+travel*.06,captionAt(beats[2],.9)));
  return [start,middle,closing,end];
}

function storyProgress(timeline) {
  const i=scrollY<timeline[1]?0:scrollY<timeline[2]?1:2;
  const local=clamp((scrollY-timeline[i])/(timeline[i+1]-timeline[i]));
  return chapterTimes[i]+(chapterTimes[i+1]-chapterTimes[i])*local;
}

const descriptions = {
  canvas: ['From first thought to first visit', 'Follow a brief from an idea to a working site.', 'Brief|What should someone know, feel or do when they arrive?', 'Structure|Pages, hierarchy and the moments that bring them together.', 'Live preview|A real design, ready to explore.'],
  corp: ['One idea. Three disciplines.', 'Follow the route from an initial question to the right people.', 'Idea|Begin with what you want to make possible.', 'Disciplines|Canvas, Forge and Creative give the idea different ways to take shape.', 'Connections|Explore the people and work behind each route.'],
  forge: ['From brief to release', 'See how the parts of a project fit together.', 'Design|Turn the brief into a plan someone can use.', 'Build & review|Connect the working pieces and check them together.', 'Release|Ship a useful product and know what comes next.'],
  wave: ['The shape of listening', 'Follow the pulse into the real Wave Muzix interface.', 'Pulse|Every listening session starts with a discovery.', 'Player|Give the track and its controls room to breathe.', 'Library|Keep the music you come back to in one place.'],
  atlas: ['Before you board', 'Follow a trip from the first route to a ready itinerary.', 'Route|Choose a direction and see the journey take shape.', 'Departure|The journey moves from the map to the window.', 'Itinerary|Bring the flight and stay together in one plan.'],
  auralis: ['The approach', 'Follow a slower path through the landscape.', 'Forest|Leave the road and enter the trees.', 'Water|Find the quieter rhythm of the shore.', 'Retreat|Continue into the meadow and plan a stay.'],
  veloce: ['Anatomy of the VX–01', 'Trace the silhouette, scan the form, and see the finish.', 'Silhouette|Read the roofline and stance as the shape emerges.', 'Design scan|A stylized X-ray traces the exterior surfaces.', 'VX–01|Return to the finished form before configuring your own.'],
  ora: ['Inside the Meridian', 'Follow a timepiece from finished form to construction and back.', 'Meridian|Start with the finished timepiece.', 'Construction|Separate the case, dial, hands and bracelet in an illustrated study.', 'Reassembled|See the live mechanism and select its details below.'],
  aether: ['From the water to your door', 'Trace the site from its shoreline to the residences.', 'Waterfront|Arrive on the edge of the water.', 'Tide & Grove|See the two residences as distinct addresses.', 'Terrace|Continue to the terraces and choose a floor on the masterplan.'],
};
const esc = text => String(text).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);

// The motion study ends at a real, useful destination, not another intro.
const handoffs = {
  canvas: ['Explore the project gallery', '/demo/', 'ch-theatre-title'],
  corp: ['Meet the Tervixa studios', '#our-world','our-world'],
  forge: ['See the build paths', '#build-paths','build-paths'],
  wave: ['Open the Android player gallery', '#inside','inside'],
  atlas: ['Build an itinerary', '#/itinerary'],
  auralis: ['Plan a stay', '#/plan'],
  veloce: ['Enter the design studio', './configure.html'],
  ora: ['Explore the live watch', '#/product/meridian', 'ora-watch-study'],
  aether: ['Explore the masterplan', './explore.html'],
};

const lines = {
  canvas:['Every site starts with a question.','Give the idea a shape.','Then give it to the world.'],
  corp:['Everything begins with an idea.','Three ways to make it real.','Follow the work.'],
  forge:['Start with what needs to work.','Build. Test. Refine.','Ready for the real world.'],
  wave:['It starts with a pulse.','Get closer to the music.','Make it yours.'],
  atlas:['A world worth going for.','The view changes.','A journey of your own.'],
  auralis:['Leave the road behind.','Follow the water.','A quieter place to be.'],
  veloce:['VX–01','A study in motion.','The shape, resolved.'],
  ora:['A measure of your own.','Every part has a purpose.','Time, put together.'],
  aether:['The waterfront opens up.','Two distinct addresses.','A different outlook.'],
};

function still(id,base,scene,loading='lazy') {
  const suffix=scene===0?'':`-scene-${scene+1}`;
  return `<picture class="tx-story-poster" aria-hidden="true"><source media="(max-width:640px)" srcset="${base}/${id}-phone${suffix}.webp"><img src="${base}/${id}-desktop${suffix}.webp" alt="" ${loading==='eager'?'fetchpriority="high"':'loading="lazy"'} decoding="async" width="1152" height="648"></picture>`;
}

export function storyVisual(id,base='/story-media',{eager=false}={}) {
  return `<div class="tx-story-art">${still(id,base,0,eager?'eager':'lazy')}<video class="tx-story-video" muted playsinline preload="none" disablepictureinpicture aria-hidden="true" tabindex="-1"></video></div><canvas class="tx-story-field" aria-hidden="true"></canvas>`;
}

export function storyBeats(id,base='/story-media',{primary=false,start=0}={}) {
  const [,description,...parts]=descriptions[id];
  const [nextLabel,nextHref,nextTarget]=handoffs[id];
  return parts.map((part,i)=>{
    if(i<start) return '';
    const [label,copy]=part.split('|');
    const heading=primary&&i===0?'h1':'h2';
    const titleId=i===start?` id="tx-story-title-${id}"`:'';
    const intro=primary&&i===0?description:copy;
    return `<article class="tx-flow-beat" data-flow-beat="${i}">
      <div class="tx-flow-still" aria-hidden="true">${still(id,base,i)}</div>
      <div class="tx-flow-copy"><p class="tx-flow-kicker">${primary&&i===0?'THE ELECTRIC GRAND TOURER':esc(label)}</p><${heading}${titleId}>${esc(lines[id][i])}</${heading}><p>${esc(intro)}</p>${i===2?`<a class="tx-story-next" href="${esc(nextHref)}"${nextTarget?` data-story-target="${nextTarget}"`:''}>${esc(nextLabel)} <span aria-hidden="true">↗</span></a>`:''}</div>
    </article>`;
  }).join('');
}

export function storyMarkup(id,base='/story-media',{primary=false,opening='',labelId}={}) {
  return `<section class="tx-story" id="film-${id}" data-story-film="${id}" data-story-base="${base}"${primary||opening?' data-story-primary':''}${opening?' data-story-integrated':''} aria-labelledby="${esc(labelId||`tx-story-title-${id}`)}">
    <div class="tx-story-stage" data-pin-stage aria-hidden="true">${storyVisual(id,base,{eager:primary&&!opening})}<div class="tx-scene-index"><i></i><span>01 — 03</span></div></div>
    <div class="tx-flow-track">${opening?`<div class="tx-flow-beat tx-opening-beat" data-flow-beat="0">${opening}</div>`:''}${storyBeats(id,base,{primary,start:opening?1:0})}</div>
  </section>`;
}

// Keep the authored homepage (and its real calls to action) as the first
// frame of the same story, not an intro followed by a second hero.
export function attachStoryOpening(hero,id,base='/story-media') {
  if(!hero)return null;
  const title=hero.querySelector('h1');
  const labelId=title?.id||`tx-opening-${id}`;
  if(title&&!title.id)title.id=labelId;
  const slot=document.createElement('template');
  slot.innerHTML=storyMarkup(id,base,{opening:' ',labelId});
  const section=slot.content.firstElementChild;
  hero.before(section);
  section.querySelector('.tx-opening-beat').replaceChildren(hero);
  return section;
}

export function mountPublicStory(root, {director} = {}) {
  if (!root) return () => {};
  const lifetime = new AbortController();
  const {signal} = lifetime;
  const listen = (node, type, fn, opts = {}) => node?.addEventListener?.(type, fn, {...opts,signal});
  const section = root.querySelector('[data-story-film]');
  const wordScenes = [...root.querySelectorAll('[data-story-words]')].map(el => ({el,words:[...el.querySelectorAll('[data-story-word],.ch-word')]})).filter(({words})=>words.length);
  const subjects=[...root.querySelectorAll('[data-flow-subject]')];
  const sections=[...root.querySelectorAll('[data-tx-scene]')].map(el=>({el,values:{}}));
  const scope=section&&root.closest('.cinematic-home')||root;
  const footer=section&&document.querySelector('body>footer[data-tx-scene]');
  if(footer&&!root.contains(footer))sections.push({el:footer,values:{}});
  const stage = section?.querySelector('.tx-story-stage');
  const video = stage?.querySelector('.tx-story-video');
  const fieldCanvas=stage?.querySelector('.tx-story-field');
  const sceneNumber=stage?.querySelector('.tx-scene-index span');
  let field=null,fieldSignature='',lastPoint=0,lastPaint=0,lastSceneScroll=-1,sceneResize;
  const target={x:0,y:0,pulse:0},view={x:0,y:0,pulse:0};
  const beats=[...section?.querySelectorAll('[data-flow-beat]') || []];
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  const mobilePreference = matchMedia('(max-width: 640px)');
  const connection = navigator.connection;
  const step = 1/24;
  let frame=0, timer=0, videoFrame=0, wanted=0, requested=null, presented=-1, near=false, failed=false, rendition='';
  let oldChapter=-1, warmth, headerWatch, motionWatch, timeline, fieldProgress=0, mediaProgress=0;
  const permitted = () => !!video && !reduced() && !connection?.saveData && !failed;
  const mediaBase = () => `${section.dataset.storyBase}/${section.dataset.storyFilm}`;
  const lastFrame = () => Math.max(0,video.duration-step);

  function show(progress) {
    const chapter=chapterAt(progress);
    mediaProgress=progress;
    section.style.setProperty('--tx-p',progress.toFixed(4));
    if (chapter!==oldChapter) {
      oldChapter=chapter;
      section.dataset.storyActive=String(chapter);
      if(sceneNumber)sceneNumber.textContent=`0${chapter+1} — 03`;
    }
  }
  function clearPending() {
    clearTimeout(timer); timer=0;
    if (videoFrame) video.cancelVideoFrameCallback?.(videoFrame);
    videoFrame=0;
  }
  function releaseMedia() {
    clearPending(); rendition=''; requested=null; presented=-1;
    if (video?.hasAttribute('src')) { video.removeAttribute('src'); video.load(); }
  }
  function fallback() {
    if (failed || signal.aborted) return;
    failed=true;
    section.setAttribute('data-story-failed','');
    mediaPreference();
  }
  function watchdog() {
    // The poster, responsive text and live depth field already work while the
    // first byte arrives. Allow a cold connection longer than a stalled seek.
    if (!timer && near && !document.hidden) timer=setTimeout(fallback,presented<0?startupDeadline:seekDeadline);
  }
  function settle(time) {
    if (!rendition || !permitted() || !Number.isFinite(video.duration)) return;
    clearPending(); requested=null; presented=time;
    show(clamp(time/Math.max(step,lastFrame())));
    section.dataset.storyState='ready';
    requestTick();
  }
  function pump() {
    if (!rendition || !permitted() || !near || document.hidden || signal.aborted) return;
    if (!Number.isFinite(video.duration) || video.readyState < 2 || video.seeking || requested !== null) { watchdog(); return; }
    const time=Math.min(lastFrame(),Math.round(wanted*lastFrame()/step)*step);
    if (Math.abs(time-video.currentTime)<step/3) {
      if (presented<0 || Math.abs(presented-time)>step/3) settle(video.currentTime);
      return;
    }
    requested=time;
    if (video.requestVideoFrameCallback) videoFrame=video.requestVideoFrameCallback((_,metadata)=>{
      videoFrame=0;
      // A stale compositor frame from before this seek must not switch the caption.
      if (requested!==null && Math.abs(metadata.mediaTime-requested)<step*.75) settle(metadata.mediaTime);
    });
    watchdog();
    try {video.currentTime=time;} catch {fallback();}
  }
  function syncVideo() {
    if (!permitted() || !near || document.hidden) return;
    const next=mobilePreference.matches?'phone':'desktop';
    if (next!==rendition) {
      releaseMedia();
      rendition=next;
      video.muted=true;
      section.dataset.storyState='loading';
      video.preload='auto';
      video.src=`${mediaBase()}-${next}.mp4`;
      video.load();
    }
    pump();
  }
  function aim(progress) {
    if (!permitted()) return;
    wanted=fieldProgress=progress;
    const viewport=innerHeight;
    const phases=beats.map(beat=>{
      const box=beat.getBoundingClientRect();
      return clamp((viewport*.9-box.top)/(box.height+viewport*.43));
    });
    section.style.setProperty('--tx-scroll',progress.toFixed(4));
    section.style.setProperty('--tx-expand',Math.sin(Math.PI*progress).toFixed(4));
    beats.forEach((beat,i)=>beat.style.setProperty('--tx-beat',phases[i].toFixed(4)));
    sendFrame(progress,false);
  }
  function sendFrame(progress,still) {
    section.dispatchEvent(new CustomEvent('tx:story-frame',{detail:{progress,still}}));
  }
  function paintWords({words},progress) {
    const value=progress*(words.length+.8);
    words.forEach((word,index)=>{
      const lit=reduced()?1:clamp((value-index)/1.6);
      const ink=Math.round(152+93*lit);
      if (word.dataset.storyTone!==String(ink)) {
        word.dataset.storyTone=String(ink);
        word.style.color=`rgb(${ink} ${ink} ${ink})`;
      }
    });
  }
  function paintSubject(subject, progress) {
    subject.style.setProperty('--tx-flow-subject',(reduced()?1:progress).toFixed(4));
  }
  function point(e) {
    if(!near||!permitted()||!stage||e.pointerType==='touch'&&e.type==='pointermove')return;
    const box=stage.getBoundingClientRect();
    if(e.clientY<box.top||e.clientY>box.bottom){resetPoint();return;}
    target.x=clamp((e.clientX-box.left)/Math.max(1,box.width))*2-1;
    target.y=clamp((e.clientY-box.top)/Math.max(1,box.height))*2-1;
    if(e.type==='pointerdown'){target.pulse=1;lastPoint=performance.now();}
    requestTick();
  }
  function resetPoint(e){target.x=target.y=0;if(!e||e.pointerType!=='touch'){target.pulse=0;lastPoint=0;}requestTick();}
  function paintField(time){
    if(!near||!fieldCanvas||!permitted()||!fieldCanvas.clientWidth)return;
    field ||= createStoryField(fieldCanvas,section.dataset.storyFilm);
    if(!field)return;
    if(lastPoint&&time-lastPoint>280){target.pulse=0;lastPoint=0;}
    const gain=1-Math.exp(-Math.min(40,Math.max(8,time-(lastPaint||time-16)))/75);
    lastPaint=time;
    let settling=false;
    for(const k of ['x','y','pulse']){
      const delta=target[k]-view[k];
      if(Math.abs(delta)>.002){view[k]+=delta*gain;settling=true;}
      else view[k]=target[k];
    }
    const sig=[fieldProgress,mediaProgress,view.x,view.y,view.pulse,innerWidth,innerHeight].map(v=>v.toFixed(3)).join(':');
    if(sig!==fieldSignature){
      fieldSignature=sig;
      section.style.setProperty('--tx-x',view.x.toFixed(3));
      section.style.setProperty('--tx-y',view.y.toFixed(3));
      section.style.setProperty('--tx-touch',view.pulse.toFixed(3));
      field.render(fieldProgress,section.dataset.storyState==='ready'?mediaProgress:fieldProgress,view.x,view.y,view.pulse);
    }
    if(settling||lastPoint)requestTick();
  }
  function sceneValues(){
    const vh=Math.max(1,innerHeight),quiet=reduced()||connection?.saveData;
    const samples=sections.map(({el})=>el.getBoundingClientRect());
    const span=Math.max(1,scope.offsetHeight-vh);
    const whole=clamp(-scope.getBoundingClientRect().top/span);
    if(section)scope.style.setProperty('--tx-page',(quiet?1:whole).toFixed(4));
    sections.forEach(({el,values},i)=>{
      const {top,bottom,height}=samples[i];
      const inView=top<vh*1.15&&bottom>-vh*.16;
      if(values.visible!==inView){el.toggleAttribute('data-tx-in-view',inView);values.visible=inView;}
      const next={enter:quiet?1:clamp((vh*.94-top)/(vh*.54)),phase:quiet?.5:clamp((vh-top)/(height+vh)),exit:quiet?0:clamp((vh*.31-bottom)/(vh*.5))};
      for(const [key,value] of Object.entries(next)){
        const text=value.toFixed(4);if(values[key]===text)continue;
        values[key]=text;el.style.setProperty(`--tx-${key}`,text);
      }
    });
  }
  function tick(time) {
    frame=0;
    if (document.hidden || signal.aborted) return;
    if (stage && near && permitted()) {
      const resized=!timeline;
      timeline ||= measureTimeline(section,stage,beats);
      const p=storyProgress(timeline);
      if(resized||p!==fieldProgress||!section.style.getPropertyValue('--tx-scroll')) aim(p);
    }
    if(lastSceneScroll!==scrollY){lastSceneScroll=scrollY;sceneValues();}
    pump();
    paintField(time);
    if (!director) for (const subject of subjects) {
      const box=subject.getBoundingClientRect();
      if(box.top<innerHeight*1.15 && box.bottom>-innerHeight*.1)
        paintSubject(subject,clamp((innerHeight*.92-box.top)/(box.height+innerHeight*.44)));
    }
    if (!director) for (const scene of wordScenes) {
      const bounds=scene.el.getBoundingClientRect();
      if (bounds.top<innerHeight*1.05 && bounds.bottom>-innerHeight*.1)
        paintWords(scene,clamp((innerHeight*.87-bounds.top)/(innerHeight*.55+bounds.height*.35)));
    }
  }
  function requestTick() {
    if (!frame && !document.hidden && !signal.aborted) frame=requestAnimationFrame(tick);
  }
  function invalidateLayout() {
    timeline=null;
    lastSceneScroll=-1;
    requestTick();
  }
  function mediaPreference() {
    if (!section) {requestTick();return;}
    const still=!permitted();
    section.toggleAttribute('data-story-static',still);
    if (still) {
      field?.clear();fieldSignature='';
      releaseMedia();
      section.dataset.storyState='poster';
      for(const name of ['scroll','expand','x','y','touch'])section.style.removeProperty(`--tx-${name}`);
      show(0);
      sendFrame(0,true);
    } else {
      syncVideo();
    }
    director?.refresh?.();
    invalidateLayout();
  }
  if (section) {
    section.dataset.storyEnhanced='';
    show(0);
    const header=document.querySelector('.public-header-shell,body>header,.site-header');
    if (header && 'ResizeObserver' in window) {
      headerWatch=new ResizeObserver(()=>{
        const obstruction=Math.min(125,Math.ceil(Math.max(header.getBoundingClientRect().height,header.getBoundingClientRect().bottom)));
        section.style.setProperty('--tx-header',`${obstruction}px`);
        director?.refresh?.(); invalidateLayout();
      });
      headerWatch.observe(header);
    }
    if ('IntersectionObserver' in window) {
      warmth=new IntersectionObserver(([entry])=>{
        near=entry.isIntersecting;
        if (near) {syncVideo();requestTick();}
        else {clearPending();resetPoint();}
      },{rootMargin:'240px 0px'});
      warmth.observe(section);
    } else near=true;
    listen(video,'loadeddata',()=>{
      if (!rendition || !permitted() || video.seeking) return;
      if (Math.abs(wanted*lastFrame()-video.currentTime)<step) settle(video.currentTime);
      else pump();
    });
    listen(video,'seeked',()=>{
      if (!rendition || !permitted()) return;
      // Older engines may not present a paused seek via requestVideoFrameCallback.
      if (requested!==null || presented<0) settle(video.currentTime);
      else requestTick();
    });
    listen(video,'error',()=>{if(rendition)fallback();});
    root.querySelectorAll('[data-story-target]').forEach(next=>listen(next,'click',e=>{
      if (e.button!==0 || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      const target=document.getElementById(next.dataset.storyTarget);
      if (!target) return;
      e.preventDefault();
      const heading=target.matches('h1,h2,h3')?target:target.querySelector('h1,h2,h3')||target;
      heading.setAttribute('tabindex','-1'); heading.focus({preventScroll:true});
      const inset=parseFloat(getComputedStyle(stage).top)||header?.getBoundingClientRect().height||0;
      const offset=target===section?0:16;
      scrollTo({top:scrollY+target.getBoundingClientRect().top-inset-offset,behavior:reduced()?'auto':'smooth'});
    }));
    listen(section,'pointermove',point,{passive:true});
    listen(section,'pointerdown',point,{passive:true});
    listen(section,'pointerleave',resetPoint,{passive:true});
    listen(section,'pointercancel',resetPoint,{passive:true});
    listen(mobilePreference,'change',syncVideo);
    listen(connection,'change',mediaPreference);
    mediaPreference();
  }
  if (director) {
    wordScenes.forEach(scene=>director.add(scene.el,p=>paintWords(scene,p)));
    subjects.forEach(subject=>director.add(subject,p=>paintSubject(subject,p)));
  }
  listen(window,'scroll',requestTick,{passive:true});
  listen(window,'resize',()=>{fieldSignature='';invalidateLayout();},{passive:true});
  if('ResizeObserver' in window){
    sceneResize=new ResizeObserver(invalidateLayout);
    sceneResize.observe(scope);
    beats.forEach(beat=>sceneResize.observe(beat));
  }
  document.fonts?.ready.then(invalidateLayout);
  listen(document,'visibilitychange',()=>{
    if (document.hidden) {clearPending();cancelAnimationFrame(frame);frame=0;}
    else {syncVideo();requestTick();}
  });
  listen(window,'pageshow',invalidateLayout);
  listen(motionPreference,'change',mediaPreference);
  if ('MutationObserver' in window) {
    motionWatch=new MutationObserver(mediaPreference);
    motionWatch.observe(document.documentElement,{attributes:true,attributeFilter:['data-motion']});
  }
  requestTick();
  const dispose=()=>{
    lifetime.abort();warmth?.disconnect();headerWatch?.disconnect();motionWatch?.disconnect();sceneResize?.disconnect();cancelAnimationFrame(frame);releaseMedia();field?.clear();
    scope.style.removeProperty('--tx-page');
    sections.forEach(({el})=>{el.removeAttribute('data-tx-in-view');for(const prop of ['enter','phase','exit'])el.style.removeProperty(`--tx-${prop}`);});
  };
  director?.onDispose(dispose);
  return dispose;
}

const typeSelector = 'h1,h2,.tx-glow';
const graphemes = typeof Intl.Segmenter==='function' ? new Intl.Segmenter(undefined,{granularity:'grapheme'}) : null;
export function mountStoryTypography(root,{split=true}={}) {
  if (!root || !('IntersectionObserver' in window) || !Element.prototype.animate) return () => {};
  const done = new WeakSet();
  const observer = new IntersectionObserver(entries => {
    for (const {target,isIntersecting} of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      if (done.has(target) || reduced()) continue;
      done.add(target);
      const glow=target.classList.contains('tx-glow');
      const layers=[...target.querySelectorAll('.cx-title-line>span,.tx-type-line')];
      const words = split && !target.querySelector('a,button,canvas,svg,input,[data-story-word],.ch-word') ? splitWords(target) : layers.length>1?layers:[target];
      const interval = words.length>30?9:14;
      words.forEach((word,index)=>{
        const first=glow?{opacity:.61,filter:'brightness(2)',textShadow:'0 0 16px currentColor',translate:'0 3px'}:{opacity:.67,filter:'blur(4px)',translate:'0 .24em'};
        word.animate([first,{opacity:1,filter:'none',textShadow:'none',translate:'0 0'}],
          {duration:glow?460:365,delay:Math.min(index,28)*interval,easing:'cubic-bezier(.21,.68,.28,1)'});
      });
    }
  },{threshold:.18});
  const refresh = () => root.querySelectorAll(typeSelector).forEach(node=>{
    if (split&&node.closest('#forge-creative-root')) return;
    if (!node.closest('dialog,.tx-story-chapters,[hidden],[aria-hidden="true"],[data-story-words],[data-tx-reveal]') && !done.has(node)) observer.observe(node);
  });
  refresh();
  return () => observer.disconnect();
}

function splitWords(node) {
  if (node.querySelector('.tx-letter')) return [...node.querySelectorAll('.tx-letter')];
  if (!node.hasAttribute('aria-label')) node.setAttribute('aria-label',(node.innerText||node.textContent).trim().replace(/\s+/g,' '));
  const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);
  const nodes=[]; const spans=[];
  while(walker.nextNode()) nodes.push(walker.currentNode);
  for (const text of nodes) {
    const fragment=document.createDocumentFragment();
    captureWords(text.data).forEach(word=>{
      if (/^\s+$/u.test(word)) { fragment.append(word); return; }
      const hold=document.createElement('span');
      hold.className='tx-type-word';
      hold.setAttribute('aria-hidden','true');
      for (const letter of graphemes ? [...graphemes.segment(word)].map(item=>item.segment) : [...word]) {
        const span=document.createElement('span');
        span.className='tx-letter'; span.textContent=letter; hold.append(span); spans.push(span);
      }
      fragment.append(hold);
    });
    text.replaceWith(fragment);
  }
  return spans;
}

export function markStoryWords(element) {
  if (!element) return;
  element.dataset.storyWords='';
  if (element.querySelector('[data-story-word],.ch-word')) return;
  const walker=document.createTreeWalker(element,NodeFilter.SHOW_TEXT);
  const nodes=[];
  while(walker.nextNode()) nodes.push(walker.currentNode);
  for (const node of nodes) {
    const fragment=document.createDocumentFragment();
    for (const part of captureWords(node.data)) {
      if (/^\s+$/u.test(part)) fragment.append(part);
      else {
        const word=document.createElement('span');
        word.dataset.storyWord=''; word.textContent=part; fragment.append(word);
      }
    }
    node.replaceWith(fragment);
  }
}

const icon = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M4 8h16M4 16h16"/></svg>';
let menuId=0;
export function mountKineticNavigation(header, {mode='gate',nav,trigger,label='Site navigation'}={}) {
  if (!header || header.querySelector('[data-tx-menu-trigger]') || !('showModal' in HTMLDialogElement.prototype)) return () => {};
  const menus=nav ? (Array.isArray(nav)?nav:[nav]) : [...header.querySelectorAll('nav')];
  const links=[];
  for (const menu of menus) for (const a of menu.querySelectorAll('a[href]')) {
    const text=(a.getAttribute('aria-label')||a.textContent).trim().replace(/\s+/g,' ').replace(/\s*[↗↘↓→]$/u,'');
    if (!text || !a.getAttribute('href') || links.some(item=>item.href===a.href)) continue;
    links.push({href:a.href,text,current:a.getAttribute('aria-current'),target:a.target});
  }
  if (!links.length) return () => {};
  const life=new AbortController();
  const {signal}=life;
  const button=document.createElement('button');
  button.type='button'; button.className='tx-menu-trigger';
  button.dataset.txMenuTrigger='';
  button.innerHTML=icon+'<span>Menu</span>';
  button.setAttribute('aria-haspopup','dialog');
  button.setAttribute('aria-expanded','false');
  const dialog=document.createElement('dialog');
  dialog.id=`tx-menu-${++menuId}`;
  dialog.className=`tx-menu-dialog tx-menu-${mode}`;
  dialog.toggleAttribute('data-dense',links.length>8);
  dialog.setAttribute('aria-label',label);
  button.setAttribute('aria-controls',dialog.id);
  const list=links.map(({href,text,current,target},i)=>{
    const angle=(i/links.length*2*Math.PI)-Math.PI/2;
    return `<li style="--tx-i:${i};--tx-x:${(Math.cos(angle)*175).toFixed(1)}px;--tx-y:${(Math.sin(angle)*157).toFixed(1)}px"><a href="${esc(href)}"${current?` aria-current="${esc(current)}"`:''}${target==='_blank'?' target="_blank" rel="noopener noreferrer"':''}><small aria-hidden="true">${String(i+1).padStart(2,'0')}</small><span>${esc(text)}</span><b aria-hidden="true">↗</b></a></li>`;
  }).join('');
  dialog.innerHTML=`<div class="tx-menu-sheet"><div class="tx-menu-top"><p class="tx-menu-label">${esc(label)}</p><button type="button" class="tx-menu-close" aria-label="Close navigation"><span aria-hidden="true">×</span></button></div><nav aria-label="${esc(label)}"><ul>${list}</ul></nav></div>`;
  const close=dialog.querySelector('.tx-menu-close');
  const existing = trigger || header.querySelector('[data-menu-toggle],[data-menu],.menu-toggle,.menu-button,.nav-toggle,.mobile-nav-toggle,.mobile-menu-toggle');
  if (existing) {
    existing.dataset.txMenuReplaced='';
    existing.insertAdjacentElement('afterend',button);
  } else (menus[0]?.parentElement || header).append(button);
  document.body.append(dialog);
  header.dataset.txNav='';
  let pending=0,disposed=false;
  const revert=()=>{
    clearTimeout(pending); pending=0;
    if (dialog.open) dialog.close();
    dialog.removeAttribute('data-leaving');
    document.documentElement.classList.remove('tx-menu-open');
    button.setAttribute('aria-expanded','false');
    if (!disposed && button.isConnected) button.focus({preventScroll:true});
  };
  const dismiss = (animate=true) => {
    if (!dialog.open) return;
    if (!animate || reduced()) {revert();return;}
    dialog.dataset.leaving='';
    clearTimeout(pending);
    pending=setTimeout(revert,180);
  };
  button.addEventListener('click',()=>{
    dialog.showModal();
    document.documentElement.classList.add('tx-menu-open');
    button.setAttribute('aria-expanded','true');
    close.focus({preventScroll:true});
  },{signal});
  close.addEventListener('click',()=>dismiss(),{signal});
  dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss();},{signal});
  dialog.addEventListener('click',e=>{
    if (e.target===dialog) dismiss();
    if (e.target.closest('a')) dismiss(false);
  },{signal});
  window.addEventListener('hashchange',()=>dismiss(false),{signal});
  return ()=>{
    disposed=true; revert(); life.abort();
    button.remove(); dialog.remove();
    delete header.dataset.txNav;
    if (existing) delete existing.dataset.txMenuReplaced;
  };
}
