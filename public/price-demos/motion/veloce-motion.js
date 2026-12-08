/** Veloce: instruments, split bodywork and route geometry. Native scroll remains
 * the timeline; no hidden entrance state, autoplay, field movement or idle loop. */
import {clamp, segment, smooth} from './scroll-director.js?v=8cc99919ddb6576f';
import {mountSignatureChoreography} from './signature-choreography.js?v=8cc99919ddb6576f';

const release = new URL(import.meta.url).searchParams.get('v');
const asset = name => `./assets/${name}${release ? `?v=${release}` : ''}`;
const append = (after, source) => { if (after) after.insertAdjacentHTML('afterend', source); };
const number = n => Number(n).toFixed(4);
const query = (root, selector) => [...root.querySelectorAll(selector)];
const route = () => document.body.dataset.page || (location.pathname.split('/').pop() || 'index').replace(/\.html$/, '');
// A full instrument composition needs its copy, target strip and the bounded
// 110px navigation to fit together. Shorter windows use the same native scroll
// score in normal document flow, rather than clipping lower links in a pin.
const compactScene = () => innerWidth < 760 || innerHeight <= 800;

function shutters() {
  return `<section class="vx-shutter-story" data-vx-shutters aria-label="Two sides of the Veloce design"><div class="vx-shutter-stage" data-pin-stage><div class="vx-section-code"><span>01 / THE BODY OF AN IDEA</span><span>OPEN THE PERSPECTIVE ↓</span></div><div class="vx-shutter-title"><small>FORM + RESPONSE</small><h2>ONE INSTINCT.<br><em>TWO EXPRESSIONS.</em></h2><p>Proportion sets the tone. Precision carries it through.</p></div><div class="vx-body-panels"><a class="vx-body-panel vx-body-left" href="./design.html"><img src="${asset('launch-studio.webp')}" alt="Veloce concept proportions in a light studio" loading="lazy"><div><small>01 / PROPORTION</small><h3>THE COMPLETE<br>GESTURE.</h3><span>Discover the design ↗</span></div></a><a class="vx-body-panel vx-body-right" href="./engineering.html"><img src="${asset('precision-macro.webp')}" alt="Veloce concept wheel and light detailing" loading="lazy"><div><small>02 / PRECISION</small><h3>EVERY<br>DECISION.</h3><span>Inside the engineering ↗</span></div></a></div><div class="vx-body-centre"><a href="./interior.html">A world within <span>↗</span></a><span>THREE PARTS OF ONE CONCEPT</span></div><div class="vx-shutter-scale" aria-hidden="true"><i></i><span>FORM / RESPONSE / ATMOSPHERE</span><i></i></div></div></section>`;
}

function telemetry() {
  return `<section class="vx-telemetry-story" data-vx-telemetry aria-label="Veloce concept performance targets"><div class="vx-telemetry-stage" data-pin-stage><div class="vx-section-code"><span>02 / THE SIGNAL BENEATH THE SURFACE</span><span>ILLUSTRATIVE DESIGN TARGETS</span></div><div class="vx-instrument-copy"><small>VX–01 / GRAND TOURING</small><h2>THE RESPONSE.<br><em>RESOLVED.</em></h2><p>Follow the signal from architecture to intention. An electric concept built around balance.</p><a href="./engineering.html">Read the engineering study <span>↗</span></a></div><div class="vx-instrument" aria-hidden="true"><svg viewBox="0 0 600 420"><defs><linearGradient id="vx-instrument-gradient" x1="0" y1="1" x2="1" y2="0"><stop stop-color="#6383ff"/><stop offset="1" stop-color="#c9f3ff"/></linearGradient></defs><path class="vx-dial-track" d="M94 332A238 238 0 1 1 506 332" pathLength="1"/><path class="vx-dial-live" d="M94 332A238 238 0 1 1 506 332" pathLength="1"/><g class="vx-dial-ticks">${Array.from({length:41}, (_,i) => `<path d="M300 3v${i%5===0?20:10}" transform="rotate(${-120+i*6} 300 240)"/>`).join('')}</g><g class="vx-needle"><path d="m300 240-6-166 12 0z"/><circle cx="300" cy="240" r="13"/></g><path class="vx-trace-base" d="M54 375h52l20-23 21 23h50l19-79 28 95 24-58 15 42h85l20-33 27 33h130"/><path class="vx-signal-trace" d="M54 375h52l20-23 21 23h50l19-79 28 95 24-58 15 42h85l20-33 27 33h130" pathLength="1"/></svg><div class="vx-signal-readout"><b data-vx-signal>00</b><span>SCROLL SIGNAL / 100</span></div><span class="vx-dial-min">0</span><span class="vx-dial-max">100</span></div><div class="vx-target-grid"><div data-vx-target><small>CONCEPT RANGE</small><strong>640<span>km</span></strong><i></i></div><div data-vx-target><small>IMAGINED 0–100 KM/H</small><strong>3.4<span>sec</span></strong><i></i></div><div data-vx-target><small>DRIVE ARCHITECTURE</small><strong>DUAL<span>motor</span></strong><i></i></div></div><p class="vx-target-note">Fictional concept targets. No production vehicle or certified performance is offered.</p></div></section>`;
}

function circuit() {
  return `<section class="vx-circuit-story" data-vx-circuit aria-label="Explore your Veloce journey"><div class="vx-circuit-stage" data-pin-stage><div class="vx-section-code"><span>05 / YOUR OWN TRAJECTORY</span><span>NO TWO JOURNEYS ALIKE</span></div><svg class="vx-circuit-map" viewBox="0 0 1200 600" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><path class="vx-road-base" d="M-20 500C170 500 140 280 340 280S470 80 650 80 800 400 960 400 1080 220 1230 220"/><path class="vx-road-live" pathLength="1" d="M-20 500C170 500 140 280 340 280S470 80 650 80 800 400 960 400 1080 220 1230 220"/><path class="vx-road-dashes" d="M-20 500C170 500 140 280 340 280S470 80 650 80 800 400 960 400 1080 220 1230 220"/><circle class="vx-road-dot vx-road-dot-1" cx="340" cy="280" r="11"/><circle class="vx-road-dot vx-road-dot-2" cx="650" cy="80" r="11"/><circle class="vx-road-dot vx-road-dot-3" cx="960" cy="400" r="11"/></svg><div class="vx-circuit-head"><small>A DIFFERENT KIND OF DRIVE</small><h2>FIND YOUR<br><em>OWN LINE.</em></h2></div><nav class="vx-circuit-stops" aria-label="Your next Veloce chapter"><a href="./models.html"><b>01</b><span>CHOOSE YOUR<br>CHARACTER.</span><i>Explore the concepts ↗</i></a><a href="./configure.html"><b>02</b><span>MAKE YOUR<br>EXPRESSION.</span><i>Enter the 3D studio ↗</i></a><a href="./drive.html"><b>03</b><span>CHANGE YOUR<br>PERSPECTIVE.</span><i>Plan a demo visit ↗</i></a></nav></div></section>`;
}

/** Called after shared composition, before the shared engine discovers effects. */
export function composeHome(root) {
  root.dataset.vxMotion = 'true';
  root.dataset.pointerMode = 'instrument';
  query(root,'.motion-word-track,.motion-stack-section,.motion-horizontal,.motion-kinetic').forEach(el => el.remove());
  if (root.querySelector('[data-vx-telemetry]')) return;
  // The opening film hands off to the collection, then bodywork, instruments
  // and the road. The live car stays in the dedicated design studio.
  const collection = root.querySelector('.collection-section');
  append(collection, shutters() + telemetry());
  const editorial = root.querySelector('.editorial-grid')?.closest('section');
  append(editorial || root.lastElementChild, circuit());
}

function bindProperty(engine, element, name, {pin=false,start=.9,end=.16,range=[0,1]}={}) {
  engine.add(element, (p,reduced) => element.style.setProperty(name,number(reduced ? 1 : smooth(segment(p,...range)))), {pin,start,end});
}

function bindHomeScene(engine,element,paint) {
  // CSS normal-flow modes need a viewport-entry timeline, not the one-pixel
  // difference between a normal-flow section and its equally tall stage.
  const flow=matchMedia('(max-width:759px), (max-height:800px), (prefers-reduced-motion:reduce)');
  const effect=engine.add(element,paint,{pin:!flow.matches,start:.9,end:.12});
  const sync=()=>{if(effect)effect.pin=!flow.matches;engine.refresh();};
  flow.addEventListener('change',sync,{signal:engine.signal});
}

function addTechnicalFrame(element) {
  if (!element) return;
  element.classList.add('vx-technical-frame');
  if (!element.querySelector(':scope > .vx-frame-corners')) {
    const frame=document.createElement('span'); frame.className='vx-frame-corners'; frame.setAttribute('aria-hidden','true');
    frame.innerHTML='<i></i><i></i><i></i><i></i><b></b>'; element.append(frame);
  }
}

function bindInspection(root,engine) {
  const fine=matchMedia('(hover:hover) and (pointer:fine)'), reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const targets=query(root,'.design-feature,.detail-band,.story-image,.login-media,.product-hero,.vx-body-panel,.interior-arrival,.model-tile');
  let frame=0,active=null,point=null;
  const hide=()=>{if(active)active.classList.remove('vx-inspecting');active=null;point=null;cancelAnimationFrame(frame);frame=0;};
  const paint=()=>{frame=0;if(!active||!point||!fine.matches||reduced.matches||document.hidden)return;const r=active.getBoundingClientRect(),x=clamp((point.x-r.left)/r.width),y=clamp((point.y-r.top)/r.height);active.style.setProperty('--vx-inspect-x',`${number(x*100)}%`);active.style.setProperty('--vx-inspect-y',`${number(y*100)}%`);const label=active.querySelector(':scope > .vx-inspection-reticle > span');if(label)label.textContent=`X ${String(Math.round(x*100)).padStart(2,'0')} / Y ${String(Math.round(y*100)).padStart(2,'0')}`;};
  targets.forEach(el=>{
    el.classList.add('vx-inspection-surface');
    if(!el.querySelector(':scope > .vx-inspection-reticle')){const reticle=document.createElement('span');reticle.className='vx-inspection-reticle';reticle.setAttribute('aria-hidden','true');reticle.innerHTML='<i></i><b>+</b><span>DESIGN STUDY</span>';el.append(reticle);}
    el.addEventListener('pointermove',event=>{if(!fine.matches||reduced.matches||event.pointerType==='touch')return;if(active!==el){hide();active=el;el.classList.add('vx-inspecting');}point={x:event.clientX,y:event.clientY};if(!frame)frame=requestAnimationFrame(paint);},{passive:true,signal:engine.signal});
    el.addEventListener('pointerleave',hide,{signal:engine.signal});
  });
  document.addEventListener('visibilitychange',hide,{signal:engine.signal});
  addEventListener('scroll',hide,{passive:true,signal:engine.signal});
  reduced.addEventListener('change',hide,{signal:engine.signal});
  fine.addEventListener('change',hide,{signal:engine.signal});
  engine.onDispose(hide);
}

function mountHome(root,engine) {
  const opening=root.querySelector('.motion-opening');
  if(opening){opening.classList.add('vx-ignition');engine.add(opening,(p,reduced)=>opening.style.setProperty('--vx-ignition',number(reduced?0:p)),{pin:true});}
  const shutters=root.querySelector('[data-vx-shutters]');
  if(shutters){
    bindHomeScene(engine,shutters,(p,reduced)=>{const q=reduced||compactScene()?0:smooth(segment(p,.08,.84));shutters.style.setProperty('--vx-shutter',number(q));});
    // Native focus is always visible: focus on a departing panel returns to its
    // first timeline position, and the middle link takes the open position.
    shutters.addEventListener('focusin',event=>{if(compactScene()||matchMedia('(prefers-reduced-motion:reduce)').matches)return;const stage=shutters.querySelector('[data-pin-stage]'),panel=event.target.closest('.vx-body-panel');const q=panel?0:.92;scrollTo({top:scrollY+shutters.getBoundingClientRect().top-(parseFloat(getComputedStyle(stage).top)||0)+q*(shutters.offsetHeight-stage.offsetHeight),behavior:'auto'});},{signal:engine.signal});
  }
  const instrument=root.querySelector('[data-vx-telemetry]');
  if(instrument){const readout=instrument.querySelector('[data-vx-signal]'),targets=query(instrument,'[data-vx-target]');let last=-1;
    bindHomeScene(engine,instrument,(p,reduced)=>{const q=reduced?1:smooth(segment(p,.04,.91));instrument.style.setProperty('--vx-signal',number(q));const n=Math.round(q*100);if(n!==last){readout.textContent=String(n).padStart(2,'0');last=n;}targets.forEach((el,i)=>el.style.setProperty('--vx-target',number(reduced?1:segment(q,i*.23,.35+i*.23))));});
  }
  const cabin=root.querySelector('.cabin-scene');
  if(cabin){cabin.classList.add('vx-cabin-aperture');bindProperty(engine,cabin,'--vx-aperture',{start:.96,end:.12});}
  const circuit=root.querySelector('[data-vx-circuit]');
  if(circuit){const stops=query(circuit,'.vx-circuit-stops>a');bindHomeScene(engine,circuit,(p,reduced)=>{const q=reduced?1:smooth(segment(p,.03,.92));circuit.style.setProperty('--vx-route',number(q));stops.forEach((el,i)=>el.style.setProperty('--vx-stop',number(reduced?1:segment(q,i*.27,.18+i*.27))));});}
}

function mountSpecs(root,engine) {
  query(root,'.specs').forEach(specs=>{
    specs.classList.add('vx-spec-channel');
    const children=[...specs.children];
    engine.add(specs,(p,reduced)=>children.forEach((el,i)=>el.style.setProperty('--vx-data',number(reduced?1:segment(p,i*.09,.45+i*.09)))),{start:.92,end:.12});
  });
}

function mountFeatures(root,engine,mode) {
  query(root,'.feature-list').forEach(list=>{
    list.classList.add('vx-signal-list');
    const rows=query(list,'.feature-row');
    rows.forEach((row,i)=>{
      row.classList.add('vx-signal-row'); row.style.setProperty('--vx-row',i);
      row.dataset.pending='false';
      engine.add(row,(p,reduced)=>row.style.setProperty('--vx-row-light',number(reduced?1:smooth(segment(p,.05,.68)))),{start:.9,end:.13});
    });
    if(mode==='ownership')list.dataset.vxService='true';
  });
}

function mountModels(root,engine) {
  query(root,'.model-grid').forEach(grid=>{
    grid.classList.add('vx-model-channel');
    query(grid,'.model-tile').forEach((tile,i)=>{
      tile.style.setProperty('--vx-side',i%2?1:-1);
      bindProperty(engine,tile,'--vx-model-arrival',{start:.94,end:.1});
    });
  });
}

function mountEngineering(root,engine) {
  const stage=root.querySelector('.technology-stage');
  if(!stage)return;
  stage.classList.add('vx-energy-platform');
  const cells=query(stage,'.battery-pack i');
  engine.add(stage,(p,reduced)=>{
    const q=reduced?1:smooth(segment(p,.02,.95));
    stage.style.setProperty('--vx-charge',number(q));
    cells.forEach((cell,i)=>cell.style.setProperty('--vx-cell',number(reduced?1:segment(q,(i%8)*.065,.34+(i%8)*.065))));
  },{start:.95,end:.03});
  const pack=stage.querySelector('.battery-diagram'); addTechnicalFrame(pack);
}

function mountDesign(root,engine) {
  const figure=root.querySelector('.design-feature');
  if(figure){addTechnicalFrame(figure);figure.classList.add('vx-contour-inspection');bindProperty(engine,figure,'--vx-contour',{start:.95,end:.04});}
  const sequence=root.querySelector('.design-sequence');
  if(sequence){sequence.classList.add('vx-proportion-study');bindProperty(engine,sequence,'--vx-proportion',{start:.94,end:.06});}
}

function mountMaterials(root,engine) {
  const library=root.querySelector('.material-library');
  if(!library)return;
  library.classList.add('vx-material-channel');
  query(library,'article').forEach((card,i)=>{card.style.setProperty('--vx-material-index',i);bindProperty(engine,card,'--vx-material',{start:.93,end:.1});});
  const arrival=root.querySelector('.interior-arrival');
  if(arrival){arrival.classList.add('vx-cabin-aperture');bindProperty(engine,arrival,'--vx-aperture',{start:1,end:-.4});}
}

function mountEditorial(root,engine) {
  query(root,'.editorial-grid').forEach(grid=>{
    grid.classList.add('vx-editorial-channel');
    query(grid,'.story-card').forEach((card,i)=>{card.style.setProperty('--vx-column',i%2);bindProperty(engine,card,'--vx-editorial',{start:.95,end:.04});});
  });
  const article=root.querySelector('.article');
  if(!article)return;
  article.classList.add('vx-reading-channel');
  const line=document.createElement('span');line.className='vx-reading-line';line.setAttribute('aria-hidden','true');article.prepend(line);
  bindProperty(engine,article,'--vx-reading',{start:.36,end:.12});
  query(article,'h2,blockquote').forEach((el,i)=>{el.classList.add('vx-reading-milestone');el.style.setProperty('--vx-milestone-index',i);bindProperty(engine,el,'--vx-milestone',{start:.87,end:.22});});
  const image=root.querySelector('.wide-image');
  if(image){image.classList.add('vx-editorial-landscape');bindProperty(engine,image,'--vx-landscape',{start:1,end:0});}
}

function mountCompare(root,engine) {
  const table=root.querySelector('.compare-wrap');
  if(!table)return;
  table.classList.add('vx-comparison-channel');
  query(table,'tbody tr').forEach((row,i)=>{row.style.setProperty('--vx-compare-index',i);bindProperty(engine,row,'--vx-compare',{start:.9,end:.24});});
}

function mountElectric(root,engine) {
  const calculator=root.querySelector('.calculator');
  if(!calculator)return;
  calculator.classList.add('vx-range-channel');
  const result=calculator.querySelector('output')?.parentElement;
  if(result){result.classList.add('vx-range-result');bindProperty(engine,result,'--vx-range-view',{start:.95,end:.16});}
  const update=()=>{const input=root.querySelector('#daily-distance');calculator.style.setProperty('--vx-distance',number(input?(Number(input.value)-Number(input.min))/(Number(input.max)-Number(input.min)):0));};
  root.querySelector('#range-form')?.addEventListener('input',update,{signal:engine.signal});update();
}

function mountStudios(root,engine) {
  const map=root.querySelector('.studio-map');
  if(!map)return;
  map.classList.add('vx-studio-radar');
  const scan=document.createElement('span');scan.className='vx-map-scan';scan.setAttribute('aria-hidden','true');map.append(scan);
  bindProperty(engine,map,'--vx-radar',{start:.94,end:.05});
  query(map,'.map-pin').forEach(button=>button.addEventListener('click',()=>{map.style.setProperty('--vx-studio-x',button.style.left);map.style.setProperty('--vx-studio-y',button.style.top);},{signal:engine.signal}));
}

function mountWorkflows(root,engine,page) {
  // The useful controls stay exactly where the existing workflow placed them.
  // Only their framing rails and stationary status lights respond to reading.
  const section=root.querySelector('.config-controls,.appointment,.account-layout,.login-copy');
  if(!section)return;
  section.classList.add('vx-workflow-channel');
  bindProperty(engine,section,'--vx-workflow',{start:.9,end:.2});
  if(page==='configure'){
    query(section,'.step').forEach((step,i)=>{step.style.setProperty('--vx-step-index',i);bindProperty(engine,step,'--vx-step',{start:.88,end:.28});});
    const visual=root.querySelector('.config-floating');if(visual)visual.classList.add('vx-config-instrument-label');
  }
  if(page==='drive'){
    const aside=root.querySelector('.booking-panel aside');if(aside){aside.classList.add('vx-appointment-signal');bindProperty(engine,aside,'--vx-appointment',{start:.94,end:.1});}
    const progress=root.querySelector('.progress-steps');if(progress)progress.classList.add('vx-booking-instrument');
  }
  if(page==='login'){
    const media=root.querySelector('.login-media');if(media){addTechnicalFrame(media);bindProperty(engine,media,'--vx-login-scan',{start:1,end:-.1});}
  }
  if(page==='garage'){
    const holder=root.querySelector('#garage-content');
    if(holder){
      // Garage actions replace their own subtree. One permanent effect owns the
      // current cards; discarded cards no longer accumulate in the scheduler.
      let cards=[];
      const bind=()=>{cards=query(holder,'.saved-card,.empty-state,.studio-card');cards.forEach((card,i)=>{card.classList.add('vx-garage-channel');card.style.setProperty('--vx-garage-index',i);});engine.refresh();};
      bind();engine.add(holder,(p,reduced)=>cards.forEach((card,i)=>card.style.setProperty('--vx-garage',number(reduced?1:segment(p,i/Math.max(1,cards.length)*.5,.4+i/Math.max(1,cards.length)*.5)))),{start:.94,end:.16});
      const observer=new MutationObserver(bind);observer.observe(holder,{childList:true,subtree:true});engine.onDispose(()=>{observer.disconnect();cards=[];});
    }
  }
}

function studyNode(source){const template=document.createElement('template');template.innerHTML=source;return template.content.firstElementChild;}
function insertStudy(parent,source,inserted){if(!parent)return null;const el=studyNode(source);parent.append(el);inserted.push(el);return el;}
const sideProfile=('<path class="vx-profile-ground" d="M30 300H780"/><path class="vx-profile-body" d="M80 285 104 219Q127 190 205 183L307 115Q333 103 398 105L492 110 603 173Q678 178 735 209L756 254 728 282H691Q687 223 645 223T595 284H256Q254 223 210 223T163 284Z"/><path class="vx-profile-glass" d="M240 181 323 126 405 127 474 132 546 175ZM406 127V178M334 126 314 179"/><path class="vx-profile-trim" d="M111 213H705M279 244H572M103 237H154M700 230H739"/><circle class="vx-profile-wheel" cx="210" cy="279" r="40"/><circle class="vx-profile-wheel" cx="645" cy="279" r="40"/><circle class="vx-profile-hub" cx="210" cy="279" r="18"/><circle class="vx-profile-hub" cx="645" cy="279" r="18"/>').replace(/<path /g,'<path pathLength="1" ');

function mountSurfaceStudy(root,engine,inserted){
  const feature=root.querySelector('.design-feature');
  if(feature){
    feature.classList.add('vx-aero-inspection');
    insertStudy(feature,`<div class="vx-airflow-study" aria-hidden="true"><svg viewBox="0 0 820 360"><g class="vx-airflow-lines">${[0,1,2,3].map(i=>`<path pathLength="1" d="M-20 ${70+i*34}C140 ${80+i*28} 186 ${20+i*18} 346 ${37+i*21}S572 ${110+i*25} 844 ${80+i*30}"/>`).join('')}</g><g class="vx-airflow-profile">${sideProfile}</g><path class="vx-profile-dimension" d="M112 325H736M112 318V332M736 318V332M50 103V286M43 103H57M43 286H57"/></svg><b>ILLUSTRATIVE AIRFLOW / PROPORTION STUDY</b></div>`,inserted);
    bindProperty(engine,feature,'--vx-aero',{start:.96,end:.03});
  }
  const sequence=root.querySelector('.design-sequence');
  if(sequence){
    sequence.classList.add('vx-surface-bench');
    const image=sequence.querySelector(':scope>img');
    if(image){const ruler=studyNode('<span class="vx-wheelbase-ruler" aria-hidden="true"><i></i><b>STANCE / WHEELBASE / HORIZON</b><i></i></span>');image.after(ruler);inserted.push(ruler);}
  }
}

function mountEnergyStudy(root,engine,inserted){
  const platform=root.querySelector('.battery-diagram');
  if(!platform)return;
  platform.classList.add('vx-energy-cutaway');
  insertStudy(platform,'<div class="vx-platform-decks" aria-hidden="true"><i></i><i></i><i></i></div>',inserted);
  insertStudy(platform,'<svg class="vx-energy-circuits" viewBox="0 0 800 520" aria-hidden="true"><g><path pathLength="1" d="M70 160H180L245 214H540L615 162H744"/><path pathLength="1" d="M77 345H182L250 288H542L615 346H744"/><path pathLength="1" d="M400 70V178M400 330V450"/></g><g class="vx-motor-nodes"><circle cx="85" cy="252" r="47"/><circle cx="85" cy="252" r="30"/><path d="M85 213V291M46 252H124"/><circle cx="715" cy="252" r="47"/><circle cx="715" cy="252" r="30"/><path d="M715 213V291M676 252H754"/></g></svg>',inserted);
  bindProperty(engine,platform,'--vx-energy-cutaway',{start:.96,end:.02});
}

function mountCharacterStudy(root,engine,page,inserted){
  const destination=page==='models'?root.querySelector('.section.split.tech-panel'):root.querySelector('.compare-wrap');
  if(!destination)return;
  if(page==='models')destination.classList.add('vx-character-host');
  const study=studyNode(`<figure class="vx-character-study" aria-labelledby="vx-character-title"><figcaption><span id="vx-character-title">TWO CONCEPTS / TWO RESPONSE SIGNATURES</span><small>ILLUSTRATIVE DESIGN TARGETS</small></figcaption><div class="vx-character-grid"><div><span>GRAND TOURING / VX–01</span><svg viewBox="0 0 580 180" aria-hidden="true"><path class="vx-character-gridline" d="M15 150H565M15 90H565M15 30H565"/><path class="vx-character-trace" pathLength="1" d="M15 145C80 145 130 112 180 94S270 54 330 46 445 28 565 28"/></svg><div><b>640 <small>km</small></b><b>3.4 <small>sec / 0–100</small></b></div></div><div><span>AERO SPORT / VX–01 R</span><svg viewBox="0 0 580 180" aria-hidden="true"><path class="vx-character-gridline" d="M15 150H565M15 90H565M15 30H565"/><path class="vx-character-trace" pathLength="1" d="M15 145C65 145 90 105 130 78S215 35 300 26 430 18 565 18"/></svg><div><b>520 <small>km</small></b><b>2.9 <small>sec / 0–100</small></b></div></div></div><p>Concept range and acceleration targets. Curves illustrate design character; they are not measured test results.</p></figure>`);
  if(page==='models')destination.append(study);else destination.before(study);
  inserted.push(study);bindProperty(engine,study,'--vx-character',{start:.95,end:.04});
}

function mountProductStudy(root,engine,page,inserted){
  const specs=root.querySelector('.product-specs');if(!specs)return;
  const variant=page==='vx-01-r';
  const response=insertStudy(specs,`<div class="vx-response-rig ${variant?'is-performance':''}" aria-label="Illustrative ${variant?'performance':'grand touring'} architecture"><div><small>${variant?'VX–01 R / AERO SPORT':'VX–01 / GRAND TOURING'}</small><h3>${variant?'Every input.\nAn instinct.':'Distance.\nWith intention.'}</h3><span>ORIGINAL DESIGN DIAGRAM / NOT A PRODUCTION SPECIFICATION</span></div><svg viewBox="0 0 820 360" aria-hidden="true">${sideProfile}<path class="vx-response-current" pathLength="1" d="M165 295H595M250 295V258H550V295M270 264H530"/><path class="vx-response-air" pathLength="1" d="M32 150C160 150 192 40 370 54S596 166 800 143"/></svg></div>`,inserted);
  bindProperty(engine,response,'--vx-response',{start:.95,end:.04});
}

function mountCabinStudy(root,engine,inserted){
  const title=root.querySelector('.material-title');if(!title)return;
  title.classList.add('vx-atmosphere-title');
  const field=insertStudy(title,'<svg class="vx-atmosphere-field" viewBox="0 0 600 130" aria-hidden="true"><path class="vx-atmosphere-axis" d="M8 65H592"/><g><path d="M18 65V63M32 79V51M46 94V36M60 104V26M74 98V32M88 82V48M102 70V60M116 84V46M130 108V22M144 117V13M158 110V20M172 93V37M186 74V56M200 72V58M214 89V41M228 109V21M242 101V29M256 81V49M270 69V61M284 74V56M298 93V37M312 111V19M326 103V27M340 86V44M354 71V59M368 76V54M382 97V33M396 112V18M410 102V28M424 80V50M438 69V61M452 80V50M466 96V34M480 106V24M494 94V36M508 78V52M522 68V62M536 79V51M550 92V38M564 80V50M578 65V63"/></g></svg>',inserted);
  bindProperty(engine,title,'--vx-atmosphere',{start:.94,end:.06});
  root.querySelectorAll('.material-library article').forEach((article,i)=>article.dataset.vxSample=String(i+1).padStart(2,'0'));
}

function mountRangeInstrument(root,engine,inserted){
  const calculator=root.querySelector('.calculator'),result=calculator?.querySelector('.vx-range-result');if(!result)return;
  const instrument=insertStudy(result,'<div class="vx-range-instrument" aria-hidden="true"><svg viewBox="0 -45 360 300"><path class="vx-charge-track" d="M56 200A150 150 0 1 1 304 200"/><path class="vx-charge-available" pathLength="1" d="M56 200A150 150 0 1 1 304 200"/><path class="vx-charge-journey" pathLength="1" d="M77 190A125 125 0 1 1 283 190"/><g><path d="M55 218H305M55 213V223M305 213V223"/></g></svg><span>YOUR DISTANCE / AVAILABLE RANGE</span><b>DAILY JOURNEY<br><i></i></b></div>',inserted);
  const update=()=>{
    const distance=Number(root.querySelector('#daily-distance')?.value)||50;
    const range=Number(root.querySelector('#range-output')?.textContent.match(/[\d,]+/)?.[0].replace(/,/g,''))||640;
    instrument.style.setProperty('--vx-available-range',number(Math.min(1,range/640)));
    instrument.style.setProperty('--vx-day-range',number(Math.min(1,distance/range)));
  };
  root.querySelector('#range-form')?.addEventListener('input',update,{signal:engine.signal});update();
  const output=root.querySelector('#range-output');
  if(output){const observer=new MutationObserver(update);observer.observe(output,{childList:true,subtree:true});engine.onDispose(()=>observer.disconnect());}
  bindProperty(engine,instrument,'--vx-range-light',{start:.94,end:.05});
}

function mountStudioNetwork(root,engine,inserted){
  const map=root.querySelector('.studio-map');if(!map)return;
  const network=insertStudy(map,'<svg class="vx-studio-network" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true"><circle cx="500" cy="850" r="11"/><path data-vx-route="Kochi" pathLength="1" d="M500 850Q300 850 250 650"/><path data-vx-route="Bengaluru" pathLength="1" d="M500 850Q350 570 550 400"/><path data-vx-route="Mumbai" pathLength="1" d="M500 850Q920 740 700 200"/></svg>',inserted);
  const choose=name=>network.querySelectorAll('[data-vx-route]').forEach(path=>path.classList.toggle('vx-route-selected',path.dataset.vxRoute===name));
  choose('Kochi');query(map,'[data-studio]').forEach(button=>button.addEventListener('click',()=>choose(button.dataset.studio),{signal:engine.signal}));
  const measure=()=>{const bounds=map.getBoundingClientRect();if(!bounds.width||!bounds.height)return;query(map,'[data-studio]').forEach(button=>{const r=button.getBoundingClientRect(),x=(r.left+r.width/2-bounds.left)/bounds.width*1000,y=(r.top+r.height/2-bounds.top)/bounds.height*1000,path=network.querySelector(`[data-vx-route="${button.dataset.studio}"]`);path?.setAttribute('d',`M500 850Q${((500+x)/2-90).toFixed(2)} ${((850+y)/2+25).toFixed(2)} ${x.toFixed(2)} ${y.toFixed(2)}`);});};
  const sizing=new ResizeObserver(measure);sizing.observe(map);engine.onDispose(()=>sizing.disconnect());measure();
  bindProperty(engine,map,'--vx-network-route',{start:.95,end:.04});
}

function mountJournalIndex(root,engine,inserted){
  query(root,'.editorial-grid .story-image').forEach((image,i)=>{
    image.classList.add('vx-editorial-plot');
    insertStudy(image,i===0?'<svg class="vx-editorial-diagram" viewBox="0 0 600 400" aria-hidden="true"><path class="vx-index-shore" d="M-10 340C100 340 100 160 270 160S420 80 610 80"/><path class="vx-index-route" pathLength="1" d="M-10 300C100 300 100 120 270 120S420 40 610 40"/><circle cx="270" cy="120" r="8"/><path class="vx-index-crosshair" d="M250 120H290M270 100V140"/></svg>':'<svg class="vx-editorial-diagram vx-index-materials" viewBox="0 0 600 400" aria-hidden="true"><g><path pathLength="1" d="m90 180 230-80 200 90-230 80Z"/><path pathLength="1" d="m90 215 230-80 200 90-230 80Z"/><path pathLength="1" d="m90 250 230-80 200 90-230 80Z"/></g></svg>',inserted);
    bindProperty(engine,image,'--vx-editorial-plot',{start:.95,end:.05});
  });
}

function mountJournalStudy(root,engine,page,inserted){
  const image=root.querySelector('.wide-image');if(!image)return;
  const coast=page==='journal-coastal';
  const diagram=studyNode(coast?'<figure class="vx-journal-study vx-coastal-route" aria-label="Original fictional coastal route illustration"><svg viewBox="0 0 1000 230" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><path class="vx-coastal-shore" d="M-10 170C120 220 165 40 300 70S480 215 610 142 795 0 1020 87"/><path class="vx-coastal-road" pathLength="1" d="M-10 128C120 178 165-2 300 28S480 173 610 100 795-42 1020 45"/><circle cx="300" cy="28" r="7"/><circle cx="610" cy="100" r="7"/><path class="vx-coastal-water" d="M60 216H260M390 209H670M765 190H970"/></svg><figcaption><span>THE LONG WAY / A FICTIONAL ROUTE STUDY</span><span>01 / FIRST LIGHT &nbsp; 02 / OPEN HORIZON &nbsp; 03 / YOUR OWN PACE</span></figcaption></figure>':'<figure class="vx-journal-study vx-material-section" aria-label="Original illustrative cabin material section"><div class="vx-material-sheets" aria-hidden="true"><i></i><i></i><i></i></div><figcaption><span>A MATERIAL CONVERSATION / ILLUSTRATIVE SECTION</span><span>TEXTURE / WARMTH / LIGHT</span></figcaption></figure>');
  image.after(diagram);inserted.push(diagram);bindProperty(engine,diagram,'--vx-journal-study',{start:.95,end:.04});
}

function mountServiceStudy(root,engine,page,inserted){
  if(page==='configure'){
    const summary=root.querySelector('.config-summary');
    if(summary){const layer=insertStudy(summary,'<div class="vx-config-materials" aria-hidden="true"><i></i><i></i><i></i><span>FINISH / WHEEL / ATMOSPHERE</span></div>',inserted);
      root.addEventListener('click',event=>{const button=event.target.closest('[data-paint][data-hex]');if(button)layer.style.setProperty('--vx-selected-finish',button.dataset.hex);},{signal:engine.signal});
      bindProperty(engine,layer,'--vx-config-layers',{start:.92,end:.1});
    }
  }else if(page==='drive'){
    const aside=root.querySelector('.booking-panel aside');
    if(aside){const diagram=insertStudy(aside,'<svg class="vx-visit-cadence" viewBox="0 0 300 160" aria-hidden="true"><path class="vx-visit-baseline" d="M30 100H270"/><path class="vx-visit-line" pathLength="1" d="M30 100H270"/><g><circle cx="30" cy="100" r="15"/><circle cx="150" cy="100" r="15"/><circle cx="270" cy="100" r="15"/></g><text x="30" y="147">SETTING</text><text x="150" y="147">INTEREST</text><text x="270" y="147">PREVIEW</text></svg>',inserted);bindProperty(engine,diagram,'--vx-visit',{start:.94,end:.1});}
  }else if(page==='ownership'){
    const statement=root.querySelector('.statement');if(statement){const diagram=insertStudy(statement,'<svg class="vx-ownership-loop" viewBox="0 0 520 270" aria-hidden="true"><path class="vx-service-track" d="M90 215C5 130 85 40 220 40S510 100 435 195 178 295 90 215Z"/><path class="vx-service-route" pathLength="1" d="M90 215C5 130 85 40 220 40S510 100 435 195 178 295 90 215Z"/><circle cx="90" cy="215" r="10"/><circle cx="220" cy="40" r="10"/><circle cx="435" cy="195" r="10"/></svg>',inserted);statement.classList.add('vx-ownership-journey');bindProperty(engine,statement,'--vx-service-loop',{start:.94,end:.05});}
  }else if(page==='login'){
    const media=root.querySelector('.login-media');if(media){insertStudy(media,`<svg class="vx-access-profile" viewBox="0 0 820 360" aria-hidden="true">${sideProfile}</svg>`,inserted);bindProperty(engine,media,'--vx-access',{start:.97,end:.02});}
  }
}

function mountInnerStudies(root,engine,page){
  const inserted=[];
  if(page==='design')mountSurfaceStudy(root,engine,inserted);
  else if(page==='engineering')mountEnergyStudy(root,engine,inserted);
  else if(page==='models'||page==='compare')mountCharacterStudy(root,engine,page,inserted);
  else if(/^vx-01/.test(page))mountProductStudy(root,engine,page,inserted);
  else if(page==='interior')mountCabinStudy(root,engine,inserted);
  else if(page==='electric')mountRangeInstrument(root,engine,inserted);
  else if(page==='studios')mountStudioNetwork(root,engine,inserted);
  else if(page==='journal')mountJournalIndex(root,engine,inserted);
  else if(page==='journal-coastal'||page==='journal-materials')mountJournalStudy(root,engine,page,inserted);
  else if(['configure','drive','ownership','login'].includes(page))mountServiceStudy(root,engine,page,inserted);
  engine.onDispose(()=>inserted.forEach(element=>element.remove()));
}

/** Every actual Veloce view receives a subject-specific recipe. */
export function mountBrandMotion(root,engine,{home=false}={}) {
  const page=home?'index':route();
  root.dataset.vxMotion='true';root.dataset.pointerMode='instrument';root.dataset.vxRecipe=page;
  const recipes={
    index:'ignition → collection → bodywork → telemetry → cabin → editorial → racing line',
    models:'calibration → opposing model channels → two concept response curves',
    'vx-01':'product coordinates → specification sweep → architecture/current diagram → design caliper → live studio → cabin aperture',
    'vx-01-r':'performance coordinates → specification sweep → sport response diagram → design caliper → live studio → cabin aperture',
    design:'calibration → aerodynamic contour study → proportion/wheelbase alignment → feature signals → cabin caliper',
    engineering:'calibration → battery/layer cutaway → dual-motor circuits → balance → technical signals → specifications',
    interior:'cabin aperture → atmosphere frequency field → material light rake → feature signals',
    electric:'calibration → available/daily range dials → daily-distance rail → charging signals',
    compare:'calibration → opposing model channels → specification scan → comparative response curves',
    studios:'calibration → location radar → measured studio network → selected location rings → conversation',
    journal:'calibration → offset editorial channels → coastal/material plotting',
    'journal-coastal':'calibration → coastal image traverse → original coastline route → reading line → paragraph milestones',
    'journal-materials':'calibration → material image traverse → three-layer material section → reading line → paragraph milestones',
    ownership:'calibration → service signals → ownership loop → service intervals',
    configure:'live studio → fixed instrument label → four stationary step rails → selected material layers → save',
    drive:'calibration → stationary appointment rail → setting/interest/preview diagram → booking status',
    login:'access copy → technical image scan → concept-profile trace → local demonstration access',
    garage:'calibration → account rail → saved-design channels → appointment channels'
  };
  root.dataset.brandMotionRecipe=`veloce / ${recipes[page]||page}`;
  let effectCount=0;
  const sharedEngine=engine;
  engine={...sharedEngine,add(...args){effectCount++;root.dataset.brandMotionEffects=String(effectCount);return sharedEngine.add(...args);}};
  const heading=root.querySelector('.page-top');
  if(heading){heading.classList.add('vx-page-calibration');bindProperty(engine,heading,'--vx-heading',{start:1,end:-.4});}
  mountModels(root,engine);mountSpecs(root,engine);mountFeatures(root,engine,page);mountEditorial(root,engine);
  query(root,'.detail-band').forEach(el=>{el.classList.add('vx-detail-caliper');bindProperty(engine,el,'--vx-caliper',{start:.94,end:.04});});
  if(home)mountHome(root,engine);
  else{
    if(page==='engineering')mountEngineering(root,engine);
    if(page==='design')mountDesign(root,engine);
    if(page==='interior')mountMaterials(root,engine);
    if(page==='compare')mountCompare(root,engine);
    if(page==='electric')mountElectric(root,engine);
    if(page==='studios')mountStudios(root,engine);
    if(['configure','drive','garage','login'].includes(page))mountWorkflows(root,engine,page);
    if(/^vx-01/.test(page)){
      const hero=root.querySelector('.product-hero');if(hero){hero.classList.add('vx-product-coordinate');bindProperty(engine,hero,'--vx-product',{start:1,end:-.4});}
      const cabin=root.querySelector('.cabin-scene');if(cabin){cabin.classList.add('vx-cabin-aperture');bindProperty(engine,cabin,'--vx-aperture',{start:.94,end:.08});}
    }
    if(page==='ownership')query(root,'.faq details').forEach(el=>{el.classList.add('vx-service-interval');bindProperty(engine,el,'--vx-service',{start:.9,end:.22});});
    mountInnerStudies(root,engine,page);
  }
  mountSignatureChoreography(root,engine,{id:7,home});
  bindInspection(root,engine);engine.refresh();
}
