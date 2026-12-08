/** Aero Atlas's application pages: routes, travel folios and editorial prints.
 * Each dynamic widget binds to its stable owner rather than discarded rows. */
import {clamp,segment,smooth} from './scroll-director.js?v=8cc99919ddb6576f';
const mounted=new WeakMap();
const compass=`<svg viewBox="-60 -60 120 120" aria-hidden="true"><circle r="51"/><circle r="44"/><path d="M0-58V58M-58 0H58"/><g class="atl-compass-needle"><path d="M0-39 9 0 0 39-9 0Z"/><path d="M0-39V39"/></g></svg>`;
const flightArc=`<svg class="atl-flight-instrument" viewBox="0 0 300 72" aria-hidden="true"><path class="atl-flight-ghost" d="M10 53Q150-21 290 53"/><path class="atl-flight-path" pathLength="1" d="M10 53Q150-21 290 53"/><circle cx="10" cy="53" r="3"/><circle cx="290" cy="53" r="3"/><path class="atl-flight-aircraft" d="M-8-4 11 0-8 4-4 0Z"/></svg>`;
const paper=(parent,className,source,inserted)=>{if(!parent)return null;const node=document.createElement('span');node.className=className;node.setAttribute('aria-hidden','true');node.innerHTML=source;parent.append(node);inserted.push(node);return node;};
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const textOf=node=>{
  if(!node)return '';
  const copy=node.cloneNode(true);copy.querySelectorAll('br').forEach(br=>br.replaceWith(' '));
  return copy.textContent.replace(/\s+/g,' ').trim();
};
const readText=(owner,selector)=>textOf(owner?.querySelector(selector));
const aircraft='<path d="m0-11 4 8 12 3-12 3-4 8-2-8-7-3 7-3Z"/>';

// Sample each authored route once. Cursor paints and native scrolling then use
// interpolation, with no SVG geometry queries in the frame callback.
function samplePath(path,steps=180){
  const length=path.getTotalLength(),points=Array.from({length:steps+1},(_,i)=>path.getPointAtLength(length*i/steps));
  return {
    at(progress){
      const position=clamp(progress)*steps,index=Math.min(steps-1,Math.floor(position)),mix=position-index;
      const a=points[index],b=points[index+1];
      return{x:a.x+(b.x-a.x)*mix,y:a.y+(b.y-a.y)*mix,angle:Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI};
    },
    nearest([x,y]){
      let closest=0,distance=Infinity;
      points.forEach((point,i)=>{const d=(point.x-x)**2+(point.y-y)**2;if(d<distance){distance=d;closest=i;}});
      return closest/steps;
    }
  };
}
function insertScene(before,className,markup,inserted){
  if(!before)return null;
  const scene=document.createElement('section');scene.className=`atl-crafted-scene ${className}`;
  // The live, accessible itinerary and fare controls remain the source of truth.
  scene.setAttribute('aria-hidden','true');scene.innerHTML=markup;before.before(scene);inserted.push(scene);return scene;
}

/** Pointer changes only invalidate this scene in the existing demand scheduler.
 * Read geometry on entry, never on every frame, and leave all hit targets alone. */
function bindDesk(scene,engine,wide,paint){
  const fine=matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
  let x=0,y=0,bounds=null,over=false,paintedP=-1,paintedMode='',paintedX=NaN,paintedY=NaN,paintedCursor='';
  const effect=engine.add(scene,(p,reduced)=>{
    const spatial=wide.matches&&!reduced,dx=spatial?x:0,dy=spatial?y:0,cursor=spatial&&fine.matches&&over?'1':'0';
    if(dx!==paintedX||dy!==paintedY){
      paintedX=dx;paintedY=dy;
      scene.style.setProperty('--desk-x',dx.toFixed(4));scene.style.setProperty('--desk-y',dy.toFixed(4));
      scene.style.setProperty('--desk-px',`${(50+dx*43).toFixed(2)}%`);scene.style.setProperty('--desk-py',`${(50+dy*40).toFixed(2)}%`);
    }
    if(cursor!==paintedCursor){paintedCursor=cursor;scene.style.setProperty('--desk-cursor',cursor);}
    const mode=`${reduced}/${spatial}`;
    if(p!==paintedP||mode!==paintedMode){paintedP=p;paintedMode=mode;paint(p,reduced,spatial);}
  },{start:.96,end:.08});
  const invalidate=()=>{if(effect){effect.last=-2;engine.schedule();}};
  const reset=()=>{if(!over&&!bounds&&!x&&!y)return;x=0;y=0;bounds=null;over=false;invalidate();};
  const changeMode=()=>{x=0;y=0;bounds=null;over=false;invalidate();};
  scene.addEventListener('pointerenter',event=>{if(!wide.matches||!fine.matches||event.pointerType==='touch')return;bounds=scene.getBoundingClientRect();over=true;invalidate();},{passive:true,signal:engine.signal});
  scene.addEventListener('pointermove',event=>{
    if(!wide.matches||!fine.matches||event.pointerType==='touch')return;
    if(!bounds)bounds=scene.getBoundingClientRect();
    x=clamp((event.clientX-bounds.left)/Math.max(1,bounds.width))*2-1;
    y=clamp((event.clientY-bounds.top)/Math.max(1,bounds.height))*2-1;
    over=true;invalidate();
  },{passive:true,signal:engine.signal});
  scene.addEventListener('pointerleave',reset,{signal:engine.signal});
  addEventListener('scroll',reset,{passive:true,signal:engine.signal});
  addEventListener('resize',reset,{passive:true,signal:engine.signal});
  document.addEventListener('visibilitychange',reset,{signal:engine.signal});
  fine.addEventListener('change',changeMode,{signal:engine.signal});wide.addEventListener('change',changeMode,{signal:engine.signal});
}

function mountFareDesk(root,engine,inserted,wide){
  const header=root.querySelector('.fare-flight'),options=root.querySelector('.fare-options');
  if(!header||!options)return;
  const codes=readText(header,'h2').match(/\b[A-Z]{3}\b/g)||['—','—'];
  const scene=insertScene(options,'atl-fare-desk',`
    <div class="atl-desk-caption"><span>THE FARE FILE / A CLOSER LOOK</span><h2>Your way<br> of <em>going.</em></h2><p>One route. A little room to choose how you travel.</p></div>
    <div class="atl-ticket-workspace">
      <div class="atl-envelope"><i></i><span>AERO ATLAS / TRAVEL PAPERS</span></div>
      <div class="atl-fare-pass">
        <div class="atl-pass-main">
          <div class="atl-pass-head"><span>AERO ATLAS / SAMPLE FARE</span><b data-fare-name></b></div>
          <div class="atl-pass-airports"><b>${escape(codes[0])}</b><svg viewBox="0 0 130 45"><path d="M3 35Q65-22 127 35" pathLength="1"/><g transform="translate(65 7) rotate(90)">${aircraft}</g></svg><b>${escape(codes[1])}</b></div>
          <p class="atl-pass-schedule">${escape(textOf(header.querySelector('h2')?.parentElement.querySelector('p')))}</p>
          <div class="atl-pass-inclusions" data-fare-inclusions></div>
          <div class="atl-pass-bottom"><span>ILLUSTRATIVE / PER TRAVELLER<strong data-fare-price></strong></span><small>${escape(readText(header,':scope>span'))}<br>NOT VALID FOR TRAVEL</small></div>
        </div>
        <div class="atl-pass-stub"><span>THE ATLAS FILE</span><b data-fare-stub></b><i></i><small>SAMPLE ONLY<br>NO RESERVATION</small></div>
      </div>
      <span class="atl-fare-desk-stamp">CHOOSE<br>YOUR<br>PACE ↗</span>
      <svg class="atl-ticket-pencil" viewBox="0 0 500 220"><path d="M15 155c60 88 145-47 232-21s112 49 171-27" pathLength="1"/><circle cx="418" cy="107" r="7"/><path d="m403 101 15 6-5 15"/></svg>
    </div>
    <div class="atl-desk-colophon"><span>01 / THE ROUTE</span><span>02 / THE LITTLE EXTRAS</span><span>03 / YOUR CHOICE BELOW ↓</span></div>`,inserted);
  const label=scene.querySelector('[data-fare-name]'),stub=scene.querySelector('[data-fare-stub]'),amount=scene.querySelector('[data-fare-price]'),inclusions=scene.querySelector('[data-fare-inclusions]');
  let previous='';
  const sync=()=>{
    const chosen=options.querySelector('.fare-option.selected')||options.querySelector('.fare-option');if(!chosen)return;
    const name=readText(chosen,'h3'),price=chosen.querySelector(':scope>strong')?.firstChild?.textContent.trim()||'';
    const items=[...chosen.querySelectorAll('li')].map(item=>textOf(item).replace(/^\s*✓\s*/,'')),signature=JSON.stringify([name,price,items]);
    if(signature===previous)return;previous=signature;
    label.textContent=name;stub.textContent=name;amount.textContent=price;
    inclusions.innerHTML=items.map((item,i)=>`<span><i>0${i+1}</i>${escape(item)}</span>`).join('');
    scene.dataset.fareBundle=chosen.dataset.fareBundle||'';
  };
  sync();
  const observer=new MutationObserver(sync);observer.observe(options,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class','aria-pressed']});engine.onDispose(()=>observer.disconnect());
  bindDesk(scene,engine,wide,(p,reduced,spatial)=>{
    const q=spatial?smooth(segment(p,.02,.85)):.55;
    scene.style.setProperty('--fare-lift',spatial?((q-.5)*-72).toFixed(3):'0');
    scene.style.setProperty('--fare-turn',spatial?((q-.5)*-10).toFixed(3):'0');
    scene.style.setProperty('--fare-unfold',reduced||!spatial?'1':smooth(segment(p,.08,.67)).toFixed(4));
    scene.style.setProperty('--fare-pencil',reduced||!spatial?'1':smooth(segment(p,.14,.88)).toFixed(4));
  });
}

function mountDraftingDesk(root,engine,inserted,wide){
  const planner=root.querySelector('.planner-layout'),timeline=planner?.querySelector('.day-timeline'),summary=planner?.querySelector('.journey-summary');
  if(!planner||!timeline||!summary)return;
  const entries=[...timeline.querySelectorAll('details')].map(day=>({number:readText(day,'summary>b'),title:readText(day,'summary>span')}));
  const days=entries.filter(day=>day.number!=='+').slice(0,14),openDays=entries.find(day=>day.number==='+');
  // The live timeline groups extra days into one disclosure. Give each applied
  // day its own sketch stop without inventing an activity or changing that UI.
  const stayLength=Math.min(14,Math.max(days.length,Number(planner.querySelector('select[name="days"]')?.value)||days.length));
  if(openDays){
    const first=days.length+1,title=openDays.title.replace(/^\d+\s+extra days?\b\s*/i,'A day ');
    days.push(...Array.from({length:stayLength-days.length},(_,i)=>({number:String(first+i).padStart(2,'0'),title})));
  }
  if(!days.length)return;
  // Retain the original short-journey composition; the continuation occupies
  // separate clearings above the title and away from the compass and stops.
  const positions=[[103,331],[222,171],[370,252],[477,108],[626,183],[750,104],[876,287],[733,398],[509,412],
    [365,345],[194,280],[104,145],[310,76],[540,300]];
  const points=positions.slice(0,days.length);
  const course=points.map(([x,y],i)=>{if(!i)return `M${x} ${y}`;const [px,py]=points[i-1],middle=(px+x)/2;return `C${middle} ${py} ${middle} ${y} ${x} ${y}`;}).join('');
  const map=`<svg viewBox="0 0 1000 500" preserveAspectRatio="xMidYMid meet">
    <g class="atl-map-contours"><path d="M-20 150c140-180 166 66 306-48S498 1 638 52s170-80 386-23M-20 175c140-180 166 66 306-48S498 26 638 77s170-80 386-23M-20 200c140-180 166 66 306-48S498 51 638 102s170-80 386-23M-20 225c140-180 166 66 306-48S498 76 638 127s170-80 386-23M-20 400c166-85 224 129 386 31s257 91 422-18 155-88 236-55M-20 425c166-85 224 129 386 31s257 91 422-18 155-88 236-55M-20 450c166-85 224 129 386 31s257 91 422-18 155-88 236-55"/></g>
    <path class="atl-map-route-ghost" d="${course}"/><path class="atl-map-route" d="${course}" pathLength="1"/>
    ${days.map((day,i)=>`<g class="atl-map-stop" style="--stop-order:${i};--stop-ink:var(--draft-stop-${i},0)"><circle cx="${points[i][0]}" cy="${points[i][1]}" r="18"/><text x="${points[i][0]}" y="${points[i][1]+4}">${escape(day.number)}</text></g>`).join('')}
    <g class="atl-map-traveller"><circle r="12"/><path d="m-3-4 9 4-9 4 2-4Z"/></g>
    <g class="atl-map-north" transform="translate(910 72)"><path d="M0 24V-22M-6-12 0-22 6-12"/><text y="-32">N</text><circle cy="24" r="2"/></g>
  </svg>`;
  const scene=insertScene(planner,'atl-draft-desk',`
    <header><div><span>YOUR JOURNEY / A WORKING SKETCH</span><h2>Give your days<br> a little <em>shape.</em></h2></div><p data-draft-meta></p></header>
    <div class="atl-draft-layout"><div class="atl-folded-map"><div class="atl-map-shadow"></div><div class="atl-map-paper">${[0,1,2].map(i=>`<div class="atl-map-panel atl-map-panel-${i}" style="--panel-index:${i}">${map}</div>`).join('')}<span class="atl-map-place" data-draft-place></span><span class="atl-map-disclaimer">A SKETCH OF YOUR DAYS / NOT A GEOGRAPHIC MAP</span></div><div class="atl-map-clip"></div><span class="atl-map-pencil"></span></div>
      <div class="atl-draft-manifest"><span>THE DAYS AHEAD</span><ol>${days.map((day,i)=>`<li style="--day-order:${i}"><b>${escape(day.number)}</b><span>${escape(day.title)}</span><i></i></li>`).join('')}</ol><div class="atl-draft-current"><small>FOLLOW THE THREAD</small><b data-draft-day></b></div></div></div>
    <div class="atl-draft-footer"><span>YOUR PLACE. YOUR PACE.</span><span>SHAPE THE DETAILS BELOW ↓</span></div>`,inserted);
  const place=scene.querySelector('[data-draft-place]'),meta=scene.querySelector('[data-draft-meta]'),dayLabel=scene.querySelector('[data-draft-day]');
  const sync=()=>{
    const name=readText(summary,'h2').replace(/,\s*your way\./i,''),details=readText(summary,'.summary-meta');
    if(place.textContent!==name)place.textContent=name;if(meta.textContent!==details)meta.textContent=details;
  };
  sync();const observer=new MutationObserver(sync);observer.observe(summary,{childList:true,subtree:true,characterData:true});engine.onDispose(()=>observer.disconnect());
  const coursePoints=samplePath(scene.querySelector('.atl-map-route')),stops=points.map(point=>coursePoints.nearest(point));
  const travellers=[...scene.querySelectorAll('.atl-map-traveller')],rows=[...scene.querySelectorAll('.atl-draft-manifest li')];let last=-1;
  bindDesk(scene,engine,wide,(p,reduced,spatial)=>{
    const q=spatial?smooth(segment(p,.04,.88)):1;
    scene.style.setProperty('--draft-course',q.toFixed(4));
    scene.style.setProperty('--draft-fold',spatial?((1-smooth(segment(p,0,.74)))*20).toFixed(3):'0');
    scene.style.setProperty('--draft-turn',spatial?((p-.5)*7).toFixed(3):'0');
    const point=coursePoints.at(q);
    travellers.forEach(marker=>marker.setAttribute('transform',`translate(${point.x.toFixed(2)} ${point.y.toFixed(2)}) rotate(${point.angle.toFixed(2)})`));
    let current=0;
    days.forEach((_,i)=>{if(q>=stops[i]-.018)current=i;scene.style.setProperty(`--draft-stop-${i}`,i?smooth(segment(q,Math.max(0,stops[i]-.1),stops[i])).toFixed(4):'1');});
    if(current!==last){last=current;rows.forEach((row,i)=>row.classList.toggle('is-current',current===i));dayLabel.textContent=`${days[current].number} / ${days[current].title}`;}
  });
}

function mountReadingMap(root,engine,inserted,wide,route){
  const essay=route==='story',chapters=[...root.querySelectorAll(essay?'.essay-body>h2':'.journal-notes h3')].map(textOf);
  const before=essay?root.querySelector('.essay-body'):root.querySelector('.journal-notes');
  if(!before||!chapters.length)return;
  const scene=insertScene(before,`atl-reading-map ${essay?'atl-reading-map-essay':'atl-reading-map-index'}`,`
    <div class="atl-reading-binding"><span>THE ATLAS EDIT</span><i></i><span>FIELD NOTES / THE LONG WAY</span></div>
    <div class="atl-reading-page"><div class="atl-reading-top"><span>AN ATLAS OF PAYING ATTENTION</span><b>↗</b></div><div class="atl-reading-type"><small>TAKE THE</small><b>LONG</b><em>WAY.</em></div>
      <svg class="atl-reading-thread" viewBox="0 0 1000 520"><path class="atl-reading-ghost" d="M-25 344c176 115 320-42 267-121s-171 45-55 102 226-113 349-105 127 122 58 130-46-111 51-153 208 32 298-98"/><path class="atl-reading-line" pathLength="1" d="M-25 344c176 115 320-42 267-121s-171 45-55 102 226-113 349-105 127 122 58 130-46-111 51-153 208 32 298-98"/><g class="atl-reading-walker"><circle r="9"/><circle r="19"/></g></svg>
      <div class="atl-reading-index"><span>STOPS ALONG THE WAY</span>${chapters.map((chapter,i)=>`<p><b>0${i+1}</b><span>${escape(chapter)}</span></p>`).join('')}</div>
      <span class="atl-reading-stamp">LEAVE<br>A LITTLE<br>ROOM.</span><span class="atl-reading-lens"><i>THE<br>LONG<br>WAY ↗</i></span>
      <div class="atl-reading-bottom"><span>NOT EVERY HOUR NEEDS A DESTINATION.</span><span>${essay?'CONTINUE THE ESSAY':'NOTES FOR YOUR NEXT CHAPTER'} ↓</span></div>
    </div>`,inserted);
  const routePoints=samplePath(scene.querySelector('.atl-reading-line')),walker=scene.querySelector('.atl-reading-walker');
  const entries=[...scene.querySelectorAll('.atl-reading-index p')];
  bindDesk(scene,engine,wide,(p,reduced,spatial)=>{
    const q=spatial?smooth(segment(p,.02,.88)):1;
    scene.style.setProperty('--reading-thread',q.toFixed(4));
    scene.style.setProperty('--reading-drift',spatial?((p-.5)*-55).toFixed(3):'0');
    scene.style.setProperty('--reading-page-turn',spatial?((p-.5)*-4).toFixed(3):'0');
    const point=routePoints.at(q);walker.setAttribute('transform',`translate(${point.x.toFixed(2)} ${point.y.toFixed(2)})`);
    entries.forEach((entry,i)=>entry.style.setProperty('--reading-stop',smooth(segment(q,i/entries.length,(i+.8)/entries.length)).toFixed(4)));
  });
}

export function mountAtlasApplication(root,engine){
  if(!root||mounted.get(root)===engine)return;
  mounted.set(root,engine);
  const route=location.hash.replace(/^#\/?/,'').split('/')[0],inserted=[];
  const wide=matchMedia('(min-width:761px) and (prefers-reduced-motion:no-preference)');
  const retained=new Map();
  const retain=(element,className='',styles=[])=>{
    if(!element)return;
    if(!retained.has(element))retained.set(element,{classes:new Set(),styles:new Map()});
    const state=retained.get(element);
    if(className&&!element.classList.contains(className)){state.classes.add(className);element.classList.add(className);}
    styles.forEach(property=>{if(!state.styles.has(property))state.styles.set(property,[element.style.getPropertyValue(property),element.style.getPropertyPriority(property)]);});
  };
  const bind=(el,fn,options)=>el&&engine.add(el,fn,options);
  const results=root.querySelector('#flight-rows');
  if(results){
    let rows=[];
    const rebuild=()=>{rows=[...results.querySelectorAll('.flight-row')].map((row,i)=>{const line=row.querySelector('.flight-line');if(!line)return null;if(!line.querySelector('.atl-flight-instrument')){line.insertAdjacentHTML('beforeend',flightArc);inserted.push(line.querySelector('.atl-flight-instrument'));}retain(line,'atl-route-instrument',['--flight-course']);return{line,index:i,plane:line.querySelector('.atl-flight-aircraft')};}).filter(Boolean);engine.refresh();};
    rebuild();const observer=new MutationObserver(rebuild);observer.observe(results,{childList:true});engine.onDispose(()=>observer.disconnect());
    bind(results,(p,reduced)=>rows.forEach(({line,plane,index})=>{const q=reduced?1:segment(p,index*.07,.68+index*.07),t=smooth(q);line.style.setProperty('--flight-course',t);plane.setAttribute('transform',`translate(${10+280*t} ${53-148*t*(1-t)}) rotate(${Math.atan2(-148+296*t,280)*180/Math.PI})`);}));
  }
  if(route==='fare'){
    const header=root.querySelector('.fare-flight');retain(header,'atl-boarding-header');paper(header,'atl-ticket-compass',compass,inserted);
    root.querySelectorAll('.fare-option').forEach((fare,i)=>{retain(fare,'atl-fare-ticket',['--ticket-ink']);const tokens=paper(fare,'atl-fare-tokens',`<svg viewBox="0 0 120 100"><rect x="18" y="28" width="56" height="57" rx="10"/><path d="M34 28V16H58V28M13 48H79M34 40V75M60 40V75"/>${i?'<path d="M83 33V66H109M83 66V84M109 66V84"/>':''}${i===2?'<circle cx="98" cy="20" r="12"/><path d="M98 12V20L104 24"/>':''}</svg>`,inserted);bind(fare,(p,reduced)=>{const q=reduced?.5:smooth(p);tokens.style.rotate=`${(q-.5)*[8,-9,6][i]}deg`;tokens.style.translate=`0 ${(q-.5)*-16}px`;fare.style.setProperty('--ticket-ink',.15+q*.6);});});
    mountFareDesk(root,engine,inserted,wide);
  }
  if(route==='itinerary')mountDraftingDesk(root,engine,inserted,wide);
  const summary=root.querySelector('.journey-summary');
  if(summary){
    retain(summary,'atl-journey-folio',['--folio-turn']);const decorate=()=>{if(!summary.querySelector('.atl-folio-seal'))paper(summary,'atl-folio-seal',`<b>YOUR ATLAS</b><i>↗</i><small>ROOM TO WANDER</small>`,inserted);engine.refresh();};decorate();
    const observer=new MutationObserver(decorate);observer.observe(summary,{childList:true});engine.onDispose(()=>observer.disconnect());
    bind(summary,(p,reduced)=>{const q=reduced?.5:p;summary.style.setProperty('--folio-turn',`${(q-.5)*14}deg`);const photo=summary.querySelector('.summary-photo img');if(photo){retain(photo,'',['translate']);photo.style.translate=`${wide.matches?(q-.5)*12:0}px 0`;}});
  }
  root.querySelectorAll('.day-timeline').forEach(timeline=>{
    retain(timeline,'atl-day-folio',['--day-course']);const plot=paper(timeline,'atl-day-course','<svg viewBox="0 0 32 500" preserveAspectRatio="none"><path d="M16 0C-2 120 34 190 16 280S2 410 16 500" pathLength="1"/><circle cx="16" cy="0" r="3"/></svg>',inserted),marker=plot.querySelector('circle');
    bind(timeline,(p,reduced)=>{const q=reduced?1:p;timeline.style.setProperty('--day-course',q);marker.setAttribute('cy',String(q*500));marker.setAttribute('cx',String(16+Math.sin(q*Math.PI*3)*5));});
  });
  if(route==='account'){
    const welcome=root.querySelector('.account-visual');if(welcome){retain(welcome,'atl-passport-window',['--passport-open']);paper(welcome,'atl-passport-compass',compass,inserted);bind(welcome,(p,reduced)=>{welcome.style.setProperty('--passport-open',reduced?1:smooth(p));});}
    root.querySelectorAll('.saved-trip>div:first-child').forEach((photo,i)=>{retain(photo,'atl-archive-print',['rotate']);bind(photo,(p,reduced)=>{const q=reduced?.5:p;photo.style.rotate=`${wide.matches?(q-.5)*(i%2?-5:5):0}deg`;});});
    const empty=root.querySelector('.empty-account');if(empty){const mark=paper(empty,'atl-empty-compass',compass,inserted);bind(empty,(p,reduced)=>mark.style.rotate=`${reduced?0:p*60}deg`);}
  }
  if(route==='stays')root.querySelectorAll('.stay-photo').forEach((frame,i)=>{
    retain(frame,'atl-stay-window',['--stay-window']);const photo=frame.querySelector('img');retain(photo,'',['translate']);paper(frame,'atl-stay-coordinate',`<b>0${i+1}</b><span>A DIFFERENT KIND OF STAY</span>`,inserted);
    bind(frame,(p,reduced)=>{const q=reduced?.5:p;frame.style.setProperty('--stay-window',q);if(photo)photo.style.translate=`${wide.matches?(q-.5)*(i%2?-16:16):0}px ${wide.matches?(q-.5)*(i%2?25:-25):0}px`;});
  });
  if(route==='journal'||route==='story'){
    mountReadingMap(root,engine,inserted,wide,route);
    root.querySelectorAll('.journal-cover>div,.essay-hero').forEach(frame=>{retain(frame,'atl-editorial-print',['--print-cut']);bind(frame,(p,reduced)=>frame.style.setProperty('--print-cut',reduced?0:Math.sin(p*Math.PI)*2));});
    root.querySelectorAll('.essay-pair>img').forEach((photo,i)=>{retain(photo,'',['translate','rotate']);bind(photo,(p,reduced)=>{const q=reduced?.5:p;photo.style.translate=`${wide.matches?(q-.5)*(i?25:-25):0}px ${wide.matches?(q-.5)*(i?-70:55):0}px`;photo.style.rotate=`${wide.matches?(q-.5)*(i?-5:5):0}deg`;});});
    root.querySelectorAll('.journal-notes>article,.essay-body>blockquote').forEach((note,i)=>{retain(note,'atl-travel-leaf',['--travel-leaf']);const stamp=paper(note,'atl-field-compass',compass,inserted);bind(note,(p,reduced)=>{const q=reduced?.5:p;stamp.style.rotate=`${(q-.5)*(i%2?-65:65)}deg`;note.style.setProperty('--travel-leaf',smooth(p));});});
  }
  engine.onDispose(()=>{
    inserted.forEach(el=>el.remove());
    retained.forEach((state,element)=>{state.classes.forEach(name=>element.classList.remove(name));state.styles.forEach(([value,priority],property)=>{if(value)element.style.setProperty(property,value,priority);else element.style.removeProperty(property);});});
    if(mounted.get(root)===engine)mounted.delete(root);
  });
}
