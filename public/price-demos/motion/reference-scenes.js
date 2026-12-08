/**
 * Four different entry scores. The same native scroll director owns their
 * lifecycle; every scene keeps a useful first frame before its motion loads.
 *
 * The studies use the existing concept assets and native controls. The
 * Auralis threshold uses the golden-angle Z-axis composition from Daiwiik
 * Harihar's Perspective Tunnel Hero on 21st.
 */
import {clamp, segment, smooth} from './scroll-director.js?v=8cc99919ddb6576f';

const version = new URL(import.meta.url).search;
const image = name => './assets/' + name + version;
const fragment = value => { const t=document.createElement('template');t.innerHTML=value;return t.content; };
const replace = (node,value) => node?.replaceWith(fragment(value));
const useStillFrame=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||navigator.connection?.saveData;
const numeral = index => String(index + 1).padStart(2, '0');
const chapters = (label, names) => `<nav class="reference-chapters" aria-label="${label}">${names.map((name,i)=>`<button type="button" data-reference-chapter="${i}" aria-label="${name}" aria-pressed="${i===0}"><b>${numeral(i)}</b><span>${name}</span></button>`).join('')}</nav>`;

function veloce() {
  const notes = [
    ['Proportion','An electric instinct.','A planted stance and a long, quiet profile. An electric grand tourer shaped around the road.'],
    ['Light signature','A precise response.','Follow the light as the camera traces the sculpted bodywork of the VX–01.'],
    ['Your expression','Make your move.','Take the complete concept into the design studio and make its finish your own.']
  ];
  return `<section class="reference-scrub motion-opening" data-reference-scrub data-pin aria-labelledby="reference-veloce-title">
    <div class="reference-scrub-stage" data-pin-stage>
      <div class="reference-overline"><span>VELOCE MOTORS / DESIGN STUDY 01</span><span>ELECTRIC GRAND TOURING</span></div>
      <div class="reference-scrub-layout">
        <div class="reference-scrub-copy">
          <p class="reference-scrub-kicker">THE ELECTRIC GRAND TOURER</p>
          <h1 class="reference-scrub-title" id="reference-veloce-title">VX–01</h1>
          <div class="reference-scrub-captions">
            ${notes.map(([label,title,copy],i)=>`<article data-car-caption="${i}" ${i?'inert aria-hidden="true"':''}><small>${numeral(i)} / ${label}</small><h2>${title}</h2><p>${copy}</p></article>`).join('')}
          </div>
        </div>
        <figure class="reference-car-frame" data-reference-gesture>
          <div class="reference-car-host" data-reference-car data-car="scrub" data-paint="#1b324c">
            <div class="reference-car-posters">
              <img src="${image('launch-studio.webp')}" alt="Veloce VX–01 electric grand touring concept" fetchpriority="high" class="reference-car-poster">
              <img src="${image('precision-macro.webp')}" alt="" loading="lazy" fetchpriority="low" class="reference-car-poster">
              <img src="${image('cabin.webp')}" alt="" loading="lazy" fetchpriority="low" class="reference-car-poster">
            </div>
            <span class="model-status" role="status">Preparing the live vehicle study…</span>
          </div>
          <span class="reference-frame-cross reference-frame-cross-a" aria-hidden="true">+</span><span class="reference-frame-cross reference-frame-cross-b" aria-hidden="true">+</span>
          <figcaption><span>DESIGN / VX–01</span><span data-reference-count>01 / 03</span></figcaption>
        </figure>
      </div>
      <div class="reference-scrub-bottom">${chapters('Vehicle study chapters',notes.map(([label])=>label))}<a href="./configure.html">Enter the design studio <span aria-hidden="true">↗</span></a></div>
      <div class="reference-scrub-progress" aria-hidden="true"><i></i></div>
    </div>
  </section>`;
}

function auralis() {
  const photos=[
    ['auralis-forest-arrival-v3.webp','Forest arrival'],
    ['photo-1600607687920-4e2a09cf159d.webp','Open sky'],
    ['photo-1571896349842-33c89424de2d.webp','Still water'],
    ['photo-1611892440504-42a792e24d32.webp','A quiet room'],
    ['photo-1600210492493-0946911123ea.webp','Warm light']
  ];
  return `<section class="reference-tunnel auralis-arrival" data-reference-tunnel data-pin aria-labelledby="reference-auralis-title">
    <div class="reference-tunnel-stage" data-pin-stage>
      <div class="reference-tunnel-backdrop" aria-hidden="true"><img src="${image(photos[0][0])}" alt="" fetchpriority="high"></div>
      <div class="reference-overline"><span>AURALIS RETREATS / FIELD NOTES</span><span>ANOTHER PACE OF LIFE</span></div>
      <div class="reference-tunnel-layout">
        <div class="reference-tunnel-copy"><span>LEAVE THE EVERYDAY AT THE EDGE</span><h1 id="reference-auralis-title">A quieter<br><em>dimension.</em></h1><p>Somewhere between the forest and the water. A little closer to yourself.</p><a class="reference-tunnel-link" href="#/stays">Find your hideaway <span aria-hidden="true">↗</span></a></div>
        <div class="reference-tunnel-viewport" data-reference-gesture>
          <div class="reference-tunnel-world" aria-hidden="true">${photos.map(([src,label],i)=>`<figure class="reference-tunnel-frame" data-tunnel-frame="${i}"><img src="${image(src)}" alt="" decoding="async" ${i===0?'fetchpriority="high"':'loading="lazy" fetchpriority="low"'}><figcaption>${numeral(i)} / ${label}</figcaption></figure>`).join('')}</div>
          <span class="reference-tunnel-target" aria-hidden="true"></span>
        </div>
      </div>
      <div class="reference-tunnel-footer"><p>THROUGH THE LANDSCAPE <span data-reference-count>01 / 05</span></p></div>
    </div>
  </section>`;
}

function ora() {
  return `<section class="reference-liquid" data-reference-liquid data-pin aria-labelledby="reference-ora-title">
    <div class="reference-liquid-stage" data-pin-stage>
      <div class="reference-overline"><span>ORA ATELIER / A STUDY IN FORM</span><span>COLLECTION 01</span></div>
      <div class="reference-liquid-number" aria-hidden="true">01—60</div>
      <figure class="reference-meridian-photo"><img src="${image('campaign-hero-v3.webp')}" alt="The ORA Meridian in brushed steel" decoding="async" fetchpriority="high"></figure><div class="reference-liquid-sculpture" data-liquid-sculpture aria-hidden="true"><span class="model-status"></span></div>
      <div class="reference-liquid-copy"><span>INDEPENDENT TIMEPIECES</span><h1 id="reference-ora-title">Time takes<br><em>shape.</em></h1><p>Light in motion. Form in balance. A measure of your own character.</p><div class="reference-liquid-actions"><a href="#/timepieces">Discover the timepieces <span aria-hidden="true">↗</span></a><a href="#ora-watch-study" data-watch-jump>Inside the Meridian <span aria-hidden="true">↓</span></a></div></div>
      <div class="reference-liquid-caption"><span>01 / FORM IN BALANCE</span><strong>From fluid to precise.</strong></div>
      <div class="reference-liquid-footer"><span>FORM / SURFACE / PURPOSE</span></div>
    </div>
  </section>`;
}

function aether() {
  const views=[
    ['aether-dawn.webp','The waterfront','./residences.html','AETHER residences beside the water at dawn'],
    ['aether-facade.webp','The architecture','./architecture.html','Curved stone edges of the AETHER architecture'],
    ['aether-interior.webp','Life within','./horizon.html','An open AETHER interior facing the horizon']
  ];
  return `<section class="reference-panorama" data-reference-panorama data-pin aria-labelledby="reference-aether-title">
    <div class="reference-panorama-stage" data-pin-stage>
      <div class="reference-overline"><span>AETHER / WATERFRONT RESIDENCES</span><span>PLACE. FORM. LIFE.</span></div>
      <div class="reference-panorama-head"><small>KOCHI / A CONCEPTUAL ADDRESS</small><h1 id="reference-aether-title">A different<br><em>current.</em></h1><p>Two sculptural towers, a shared waterfront and room for what matters.</p><a href="./explore.html">Explore the masterplan <span aria-hidden="true">↗</span></a></div>
      <div class="reference-panorama-planes">${views.map(([src,title,href,alt],i)=>`<a class="reference-panorama-plane" href="${href}" data-panorama-plane="${i}"><figure><img src="${image(src)}" alt="${alt}" decoding="async" ${i===0?'fetchpriority="high"':'fetchpriority="low"'}></figure><span>${numeral(i)} / ${title}<b aria-hidden="true">↗</b></span></a>`).join('')}</div>
      <div class="reference-panorama-footer"><span>09°58′ N &nbsp; / &nbsp; 76°16′ E</span><span>SCROLL TO OPEN THE OUTLOOK <i aria-hidden="true">↓</i></span></div>
    </div>
  </section>`;
}

export function composeReferenceScenes(root,id) {
  if(id===6)replace(root.querySelector('.auralis-arrival'),auralis());
  if(id===7)replace(root.querySelector('.motion-opening'),veloce());
  if(id===8){
    replace(root.querySelector('.ora-arrival'),ora());
    const watch=root.querySelector('.motion-opening');
    if(watch){
      watch.id='ora-watch-study';
      watch.querySelector('.motion-hero-title')?.setAttribute('tabindex','-1');
    }
  }
  if(id===9)replace(root.querySelector('.ae-arrival'),aether());
  root.dataset.referenceEdition='coherent-studies-2026-11';
}

// Once a reference opening belongs to a film, consume the first beat of
// that film's native timeline instead of adding a second independent pin.
const openingTrack=(section,engine,paint,{pin,live=1}={})=>{
  const story=section.closest('[data-story-integrated]');
  if(!story)return engine.add(section,paint,{pin});
  const draw=(progress,still)=>paint(still?0:smooth(segment(progress,0,.39))*live,still);
  story.addEventListener('tx:story-frame',({detail})=>draw(detail.progress,detail.still),{signal:engine.signal});
  draw(Number(story.style.getPropertyValue('--tx-scroll')),story.hasAttribute('data-story-static'));
  return null;
};
const pinnedReference = () => matchMedia('(min-height:641px) and (prefers-reduced-motion:no-preference)');

export function bindSceneChapters(section,engine,stops,paint,pinned=pinnedReference()) {
  const stage=section.querySelector('[data-pin-stage]'),controls=[...section.querySelectorAll('[data-reference-chapter]')];
  const count=section.querySelector('[data-reference-count]'),surface=section.querySelector('[data-reference-gesture]');
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  let current=-1,chosen=0,start=null,progress=0;
  const draw=(q,still)=>{
    progress=q;
    const index=stops.reduce((result,stop,i)=>Math.abs(stop-q)<Math.abs(stops[result]-q)?i:result,0);
    if(index!==current){
      current=index;
      controls.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));
      if(count)count.textContent=`${numeral(index)} / ${String(stops.length).padStart(2,'0')}`;
      section.dataset.referenceChapter=String(index);
    }
    section.style.setProperty('--reference-progress',q.toFixed(4));
    paint(q,still,index);
  };
  const integrated=!!section.closest('[data-story-integrated]');
  const effect=openingTrack(section,engine,(p,still)=>{
    if(pinned.matches||!controls.length)draw(still||reduced.matches?0:p,still||reduced.matches);
  },{pin:pinned.matches});
  const updateMode=()=>{
    if(!integrated)effect.pin=pinned.matches;
    if(!pinned.matches&&(!integrated||controls.length))draw(stops[chosen],reduced.matches);
    engine.refresh();
  };
  const select=index=>{
    chosen=index;
    if(!pinned.matches){draw(stops[index],reduced.matches);return;}
    const top=scrollY+section.getBoundingClientRect().top-(parseFloat(getComputedStyle(stage).top)||0);
    const travel=Math.max(0,section.offsetHeight-stage.offsetHeight+Math.min(0,top));
    scrollTo({top:Math.max(0,top)+travel*stops[index],behavior:'smooth'});
  };
  controls.forEach((button,i)=>button.addEventListener('click',()=>select(i),{signal:engine.signal}));
  // A horizontal swipe changes the view; vertical touch scrolling stays native.
  if(controls.length)surface?.addEventListener('pointerdown',event=>{
    if(event.pointerType==='touch'&&event.isPrimary)start={x:event.clientX,y:event.clientY,id:event.pointerId};
  },{passive:true,signal:engine.signal});
  surface?.addEventListener('pointercancel',()=>{start=null;},{signal:engine.signal});
  if(controls.length)surface?.addEventListener('pointerup',event=>{
    if(!start||start.id!==event.pointerId)return;
    const dx=event.clientX-start.x,dy=event.clientY-start.y;start=null;
    if(Math.abs(dx)<36||Math.abs(dx)<Math.abs(dy)*1.35)return;
    select(Math.max(0,Math.min(stops.length-1,current+(dx<0?1:-1))));
  },{passive:true,signal:engine.signal});
  pinned.addEventListener('change',updateMode,{signal:engine.signal});
  draw(0,reduced.matches);updateMode();
  return {progress:()=>progress};
}

function mountCar(section,engine){
  const host=section.querySelector('[data-reference-car]'),frame=section.querySelector('.reference-car-frame');
  const notes=[...section.querySelectorAll('[data-car-caption]')];
  let api,dead=false,previous=-1;
  engine.onDispose(()=>{dead=true;api?.dispose?.();});
  const controls=bindSceneChapters(section,engine,[0,.46,.86],(q,still,index)=>{
    const open=still?1:smooth(segment(q,0,.61));
    frame.style.setProperty('--reference-frame-open',open.toFixed(4));
    if(index!==previous){
      previous=index;
      notes.forEach((note,i)=>{
        const visible=i===index;
        note.inert=!visible;
        note.setAttribute('aria-hidden',String(!visible));
      });
      host.dataset.poster=String(index);
    }
    api?.progress?.(q);
  });
  const begin=async()=>{
    try{
      const mod=await import('../7/car-scene.js?v=8cc99919ddb6576f');
      if(dead)return;
      api=await mod.mountCar(host,{scrollDriven:true,fitToViewport:true,signal:engine.signal});
      if(dead)api?.dispose?.();
      else api?.progress?.(controls.progress());
    }catch{
      if(dead)return;
      host.classList.add('reference-fallback');
      host.querySelector('.model-status').textContent='The illustrated design views are available.';
    }
  };
  if(!useStillFrame())begin();
  else host.querySelector('.model-status')?.remove();
}

function mountTunnel(section,engine){
  const frames=[...section.querySelectorAll('[data-tunnel-frame]')],goldenAngle=Math.PI*(3-Math.sqrt(5));
  const stops=frames.map((_,i)=>i/(frames.length-1));
  bindSceneChapters(section,engine,stops,(q,still,index)=>{
    const compact=innerWidth<700,journey=q*(frames.length-1),depthStep=compact?190:330;
    frames.forEach((frame,i)=>{
      const d=i-journey,angle=i*goldenAngle+.32;
      const approach=Math.tanh(Math.abs(d)*1.3),side=d<0?1.65:1;
      const x=Math.cos(angle)*approach*side*(compact?21:18);
      const y=Math.sin(angle)*approach*side*(compact?22:24);
      const z=Math.min(compact?180:280,-d*depthStep);
      const turn=Math.cos(angle)*approach*14;
      frame.style.transform=still?'none':`translate3d(${x.toFixed(2)}vw,${y.toFixed(2)}vh,${z.toFixed(1)}px) rotateY(${turn.toFixed(1)}deg) rotateZ(${(turn*.21).toFixed(1)}deg)`;
      frame.style.opacity=String(still?Number(i===index):d<0?1-smooth(segment(-d,.06,.6)):1-smooth(segment(d,.3,4.7))*.75);
      frame.style.zIndex=String(frames.length-i);
    });
  });
}

function mountLiquid(section,engine){
  let api,dead=false,progress=0;
  const host=section.querySelector('[data-liquid-sculpture]'),pinned=pinnedReference();
  const effect=openingTrack(section,engine,(p,reduced)=>{
    progress=smooth(segment(reduced?.35:p,.02,.92));
    section.style.setProperty('--reference-progress',progress);
    api?.progress?.(progress);
  },{pin:pinned.matches});
  pinned.addEventListener('change',()=>{if(!section.closest('[data-story-integrated]'))effect.pin=pinned.matches;engine.refresh();},{signal:engine.signal});
  section.querySelector('[data-watch-jump]').addEventListener('click',event=>{
    const watch=document.querySelector('#ora-watch-study');
    if(!watch)return;
    event.preventDefault();
    watch.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
    watch.querySelector('h2')?.focus({preventScroll:true});
  },{signal:engine.signal});
  const start=async()=>{try{const mod=await import('./liquid-timepiece.js?v=8cc99919ddb6576f');if(dead)return;api=mod.mountLiquidTimepiece(host,{signal:engine.signal});api?.progress?.(progress);}catch{host.classList.add('reference-fallback');}};
  const warm=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){warm.disconnect();start();}},{rootMargin:'350px'});
  if(!useStillFrame())warm.observe(section);
  engine.onDispose(()=>{dead=true;warm.disconnect();api?.dispose?.();});
}

function mountPanorama(section,engine){
  const planes=[...section.querySelectorAll('[data-panorama-plane]')],pinned=pinnedReference();
  const effect=openingTrack(section,engine,(p,reduced)=>{
    const q=reduced?1:p,spread=smooth(segment(q,0,.88));
    section.style.setProperty('--reference-progress',q);
    planes.forEach((plane,i)=>{
      const local=i===0?spread:smooth(segment(q,.09*i,.72+.07*i));
      plane.style.setProperty('--panorama-open',local);
    });
  },{pin:pinned.matches});
  pinned.addEventListener('change',()=>{if(!section.closest('[data-story-integrated]'))effect.pin=pinned.matches;engine.refresh();},{signal:engine.signal});
}

function mountInnerPage(root,engine,id){
  // Each house keeps its own visual language. These add depth to actual content
  // rather than inserting another repeated promotional hero before every form.
  const selectors=id===7?'.editorial-intro,.feature-split,.page-hero,.design-feature':id===8?'.page-head,.product-focus,.material-lab,.atelier-hero':'.v3-collection-hero,.feature-image,.residence-hero,.gallery-item';
  [...root.querySelectorAll(selectors)].slice(0,10).forEach((node,i)=>{
    node.classList.add('reference-inner-depth');
    const subject=node.querySelector('figure,img')||node.querySelector('h1,h2');
    if(!subject)return;
    engine.add(node,(p,reduced)=>{
      const q=reduced?.5:smooth(segment(p,0,.86));
      const angle=reduced?0:(q-.5)*(id===7?6:id===8?2.6:4)*(i%2?1:-1);
      subject.style.setProperty('--reference-depth-turn',`${angle}deg`);
      subject.style.setProperty('--reference-depth-lift',`${reduced?0:(q-.5)*(id===8?10:24)}px`);
      subject.classList.add('reference-depth-subject');
    },{start:1,end:.1});
  });
}

export function mountReferenceScenes(root,engine,{home,id}){
  if(!home){if(id>=7)mountInnerPage(root,engine,id);return;}
  const section=root.querySelector('[data-reference-scrub],[data-reference-tunnel],[data-reference-liquid],[data-reference-panorama]');
  if(!section)return;
  if(id===6)mountTunnel(section,engine);
  if(id===7)mountCar(section,engine);
  if(id===8)mountLiquid(section,engine);
  if(id===9)mountPanorama(section,engine);
  const fine=matchMedia('(pointer:fine) and (prefers-reduced-motion:no-preference)');
  let frame=0,last;
  const stage=section.querySelector('[data-pin-stage]');
  const paint=()=>{frame=0;if(!last)return;const r=stage.getBoundingClientRect();section.style.setProperty('--reference-pointer-x',(clamp((last.x-r.left)/r.width)-.5).toFixed(3));section.style.setProperty('--reference-pointer-y',(clamp((last.y-r.top)/r.height)-.5).toFixed(3));};
  section.addEventListener('pointermove',e=>{if(!fine.matches)return;last={x:e.clientX,y:e.clientY};if(!frame)frame=requestAnimationFrame(paint);},{passive:true,signal:engine.signal});
  section.addEventListener('pointerleave',()=>{last=null;section.style.setProperty('--reference-pointer-x',0);section.style.setProperty('--reference-pointer-y',0);},{signal:engine.signal});
  engine.onDispose(()=>cancelAnimationFrame(frame));
}
