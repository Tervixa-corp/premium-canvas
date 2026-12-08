/** Long-form product stories for the two top tiers.
 * Every scene shares the native scroll scheduler. No timers, extra WebGL
 * contexts, synthetic scrolling, or hidden first-paint editorial content.
 */
import {clamp,segment,smooth} from './scroll-director.js?v=8cc99919ddb6576f';
const release=new URL(import.meta.url).search;
const img=name=>'./assets/'+name+release;
const fragment=source=>{const t=document.createElement('template');t.innerHTML=source;return t.content;};
const html=source=>fragment(source).firstElementChild;
const tau=Math.PI*2;
const ticks=(count=60,r=190)=>Array.from({length:count},(_,i)=>{const a=i/count*tau,outer=r+(i%5?8:15);return `<path d="M${Math.cos(a)*r} ${Math.sin(a)*r}L${Math.cos(a)*outer} ${Math.sin(a)*outer}"/>`;}).join('');
function gear(x,y,r,teeth,spokes=6){
  const points=Array.from({length:teeth*4},(_,i)=>{const a=i/(teeth*4)*tau,rr=r*(i%4===0||i%4===3?.91:1);return `${(Math.cos(a)*rr).toFixed(2)},${(Math.sin(a)*rr).toFixed(2)}`;}).join(' ');
  return `<g class="ln-gear" transform="translate(${x} ${y})"><g class="ln-gear-wheel"><polygon points="${points}"/><circle r="${r*.73}"/><circle r="${r*.21}"/>${Array.from({length:spokes},(_,i)=>{const a=i/spokes*tau;return `<path d="M${Math.cos(a)*r*.24} ${Math.sin(a)*r*.24}L${Math.cos(a)*r*.69} ${Math.sin(a)*r*.69}"/>`;}).join('')}<circle r="${r*.08}"/></g></g>`;
}
const movement=`<svg viewBox="0 0 800 700" class="ln-movement" aria-hidden="true"><defs><linearGradient id="ln-brass" x2=".85" y2="1"><stop stop-color="#f0dfb4"/><stop offset=".38" stop-color="#9f8050"/><stop offset=".56" stop-color="#e8d5a1"/><stop offset="1" stop-color="#735b37"/></linearGradient></defs><g class="ln-movement-plate"><path d="M160 125Q400-15 650 135L706 480Q420 728 98 494Z"/><circle cx="425" cy="350" r="260"/><path d="M160 125L98 494M650 135L706 480"/></g>${gear(285,287,143,50)}${gear(512,270,97,38)}${gear(448,471,119,44)}${gear(640,418,66,28)}<g class="ln-balance" transform="translate(198 498)"><circle r="69"/><circle r="55"/><path d="M-69 0H69M0-69V69"/><circle r="8"/></g><path class="ln-spring" pathLength="1" d="M297 274C292 235 230 222 220 269S295 345 330 294 293 174 222 200 163 323 228 359 379 336 386 263 330 125 238 149"/><g class="ln-bridge"><path d="M252 220Q410 125 559 236L527 300Q398 220 278 284Z"/><circle cx="278" cy="250" r="13"/><circle cx="530" cy="258" r="13"/><path d="M281 244V256M275 250H287M524 258H536"/></g><g class="ln-movement-labels"><path d="M210 270H45M515 240L690 72H764M452 470L640 610H760"/><text x="44" y="257">01 / ENERGY</text><text x="685" y="56">02 / TRANSMISSION</text><text x="640" y="635">03 / REGULATION</text></g></svg>`;
const dialFace=`<div class="ln-dial-face"><svg viewBox="-225 -225 450 450" aria-hidden="true"><circle r="209"/><g>${ticks()}</g><circle r="156"/><path class="ln-hour-hand" d="M0 17V-111"/><path class="ln-minute-hand" d="M0 28V-164"/><circle r="9"/></svg><span>ORA<small>MERIDIAN / 38</small></span></div>`;

function oraTime(){return `<section class="ln-scene ln-ora-time" data-ln-scene="time"><div class="ln-stage" data-pin-stage><div class="ln-scene-top"><span>ORA / THE WAY WE SEE TIME</span><span>01 — A PERSONAL MEASURE</span></div><div class="ln-time-words" aria-label="Time is personal."><span>TIME</span><span>IS</span><span>PERSONAL<span class="ln-type-point">.</span></span></div><div class="ln-time-object" aria-hidden="true">${dialFace}</div><div class="ln-time-foot"><p>Not simply a way to count the hours.<br>A way to make them your own.</p><a class="ora-link" href="#/atelier">Our point of view <span>↗</span></a></div></div></section>`;}
function oraMechanics(){return `<section class="ln-scene ln-ora-mechanics" data-ln-scene="mechanics"><div class="ln-stage" data-pin-stage><div class="ln-scene-top"><span>INSIDE THE IDEA</span><span>A STUDY IN RELATIONSHIPS</span></div><div class="ln-mechanics-copy"><small>EVERY PART. A PURPOSE.</small><h2>A quiet<br>kind of<br><em>complexity.</em></h2><p>Energy becomes movement. Movement becomes a moment. An original visual study of the relationships inside a mechanical timepiece.</p><a class="ora-link" href="#/atelier">Meet the atelier <span>↗</span></a></div><div class="ln-mechanics-object" data-ln-pointer="mechanism">${movement}<span class="ln-mechanics-caption">ORIGINAL KINETIC STUDY / NOT A MOVEMENT SPECIFICATION</span></div><div class="ln-scene-meter" aria-hidden="true"><i></i></div></div></section>`;}
function oraLight(){return `<section class="ln-scene ln-ora-light" data-ln-scene="light"><div class="ln-stage" data-pin-stage><figure class="ln-light-photo"><img src="${img('campaign-macro-v3.webp')}" alt="Sculpted steel and the changing light on an ORA watch" loading="lazy" decoding="async"></figure><div class="ln-metal-shutters" aria-hidden="true">${Array.from({length:5},(_,i)=>`<i style="--slat:${i}"></i>`).join('')}</div><div class="ln-light-copy"><small>SURFACE / SHADOW / EXPRESSION</small><h2>The same object.<br><em>A different light.</em></h2><p>A brushed plane. A polished edge.<br>Character lives in the contrast.</p><a class="ora-link" href="#/materials">Feel the material language <span>↗</span></a></div><span class="ln-light-beam" aria-hidden="true"></span><div class="ln-light-index" aria-hidden="true"><span>BRUSHED</span><span>POLISHED</span><span>PERSONAL</span></div></div></section>`;}
function oraEdit(){return `<section class="ln-scene ln-ora-edit" data-ln-scene="edit"><div class="ln-stage" data-pin-stage><header><small>THE PERSONAL EDIT / A FEW GOOD CHOICES</small><h2>Find your<br><em>own rhythm.</em></h2><p>Timepieces. Material. Objects.<br>A considered way to make it yours.</p></header><div class="ln-edit-fan">${[['TIMEPIECES','Meridian','collection-photography-v3.webp','#/product/meridian','38 MM / INDEPENDENT PERSPECTIVE'],['MATERIALS','A closer look','campaign-macro-v3.webp','#/materials','STEEL / LIGHT / TEXTURE'],['OBJECTS','Beyond the wrist','objects-photography-v3.webp','#/objects','CONSIDERED OBJECTS FOR LIVING']].map((c,i)=>`<a class="ln-edit-card" href="${c[3]}" style="--card:${i}"><figure><img src="${img(c[2])}" alt="${c[1]} — ORA original collection photography" loading="lazy" decoding="async"></figure><div><small>0${i+1} / ${c[0]}</small><h3>${c[1]} <span>↗</span></h3><p>${c[4]}</p></div></a>`).join('')}</div></div></section>`;}
function oraCraft(){return `<section class="ln-ora-craft" data-ln-flow="craft"><div class="ln-craft-type"><small>THE THINGS YOU NOTICE</small><h2>A line.<br>A surface.<br><em>A feeling.</em></h2></div><div class="ln-craft-prints"><figure><img src="${img('campaign-hero-v3.webp')}" alt="The complete ORA timepiece in directional light" loading="lazy" decoding="async"><figcaption>01 / THE WHOLE</figcaption></figure><figure><img src="${img('campaign-macro-v3.webp')}" alt="Close study of an ORA timepiece's sculpted steel case" loading="lazy" decoding="async"><figcaption>02 / THE DETAIL</figcaption></figure></div><div class="ln-craft-note"><p>Some details announce themselves.<br>Others reward another look.</p><a class="ora-link" href="#/journal">A considered perspective <span>↗</span></a></div></section>`;}
function oraCare(){return `<section class="ln-ora-care" data-ln-flow="care"><header><small>THE RELATIONSHIP CONTINUES</small><h2>Good things.<br><em>Kept close.</em></h2><p>Discover the object, make it yours, and find a considered way to care for it.</p></header><div class="ln-care-ledger">${[['01','DISCOVER','Look a little closer.','Explore the details and find an object that fits the way you live.','#/collection','The collection'],['02','MAKE IT YOURS','Your own expression.','Compare the material directions and save your favourite pieces.','#/account','Your collection'],['03','CARE','A longer conversation.','Explore the care guide and talk through the details at an appointment.','#/services','Care & attention']].map(c=>`<article><span>${c[0]}</span><div><small>${c[1]}</small><h3>${c[2]}</h3><p>${c[3]}</p><a class="ora-link" href="${c[4]}">${c[5]} <span>↗</span></a></div><i aria-hidden="true"></i></article>`).join('')}</div></section>`;}

function aetherWord(){return `<section class="ln-scene ln-ae-word" data-ln-scene="ae-word"><div class="ln-stage" data-pin-stage><div class="ln-scene-top"><span>AETHER / A WAY OF LIVING</span><span>SPACE, WITHOUT THE DISTANCE</span></div><h2><span>ABOVE</span><span>THE EVERYDAY.</span><em>Connected to it all.</em></h2><div class="ln-ae-word-orbit" aria-hidden="true"><i></i><i></i><i></i><b>+</b></div><p>A different perspective.<br>The same feeling of belonging.</p><a class="text-link" href="./vision.html">The vision <span>↗</span></a></div></section>`;}
function aetherDay(){return `<section class="ln-scene ln-ae-day" data-ln-scene="ae-day"><div class="ln-stage" data-pin-stage><div class="ln-day-photo"><img src="${img('aether-dawn.webp')}" alt="AETHER's original waterfront architecture and the light over the water" loading="lazy" decoding="async"><i aria-hidden="true"></i></div><div class="ln-day-clock" aria-hidden="true"><svg viewBox="0 0 600 600"><circle cx="300" cy="300" r="270"/><path d="M300 30V570M30 300H570"/></svg><i></i></div><div class="ln-day-copy"><small>THE DAY FINDS ITS OWN RHYTHM</small><h2>Light moves.<br><em>Life follows.</em></h2><p>Morning across the terrace. An afternoon by the water. The city finding its evening glow.</p><a class="text-link" href="./landscape.html">The world around you <span>↗</span></a></div><div class="ln-day-hours"><span>06:30 / FIRST LIGHT</span><span>12:00 / OPEN HORIZON</span><span>19:30 / HOME AGAIN</span></div></div></section>`;}
function aetherLife(){return `<section class="ln-ae-life" data-ln-flow="ae-life"><header><small>MORE ROOM FOR THE WAY YOU LIVE</small><h2>Step out.<br><em>Stay connected.</em></h2><p>A shared landscape.<br>A life with its own rhythm.</p></header><div class="ln-life-rail">${[['THE LANDSCAPE','Room to breathe.','landscape.webp','landscape.html'],['WELLBEING','A little more balance.','wellbeing.webp','wellbeing.html'],['THE WATERFRONT CLUB','A shared rhythm.','pool.webp','club.html']].map((c,i)=>`<a href="./${c[3]}" class="ln-life-card"><figure><img src="${img(c[2])}" alt="${c[1]} — illustrative AETHER lifestyle" loading="lazy" decoding="async"><span>0${i+1}</span></figure><div><small>${c[0]}</small><h3>${c[1]} <span>↗</span></h3></div></a>`).join('')}</div></section>`;}
function aetherMaterial(){return `<section class="ln-ae-material" data-ln-flow="ae-material"><div class="ln-material-title"><small>A TACTILE LANGUAGE</small><h2>Quiet materials.<br><em>A lasting feeling.</em></h2></div><div class="ln-material-panels">${[['01 / MINERAL','Light, held in stone.','aether-facade.webp'],['02 / CRAFT','Warmth in every detail.','craft.webp'],['03 / HOME','Room to settle in.','aether-interior.webp']].map((c,i)=>`<figure style="--material:${i}"><img src="${img(c[2])}" alt="${c[1]}" loading="lazy" decoding="async"><figcaption><small>${c[0]}</small><h3>${c[1]}</h3></figcaption></figure>`).join('')}</div><a class="text-link" href="./architecture.html">Explore the material palette <span>↗</span></a></section>`;}

/** Compose only the two top-tier homes. This changes real reading/tab order. */
export function composeLuxury(root,id){
  if(root.querySelector('[data-ln-scene]'))return;
  root.dataset.luxuryNarrative=String(id);
  if(id===8){
    const arrival=root.querySelector('.ora-arrival'),watch=root.querySelector('.motion-opening');
    if(arrival&&watch)arrival.after(watch);
    watch?.after(fragment(oraTime()));
    const material=root.querySelector('.material-editorial');material?.after(fragment(oraLight()+oraMechanics()));
    root.querySelector('.ora-calibration')?.before(fragment(oraEdit()));
    root.querySelector('.journal-section')?.before(fragment(oraCraft()));
    root.querySelector('.consultation')?.before(fragment(oraCare()));
  }else if(id===9){
    root.querySelector('[data-flow-gallery]')?.after(fragment(aetherWord()));
    root.querySelector('.ae-elevation-note')?.before(fragment(aetherDay()+aetherLife()));
    root.querySelector('.v3-journal-teaser')?.before(fragment(aetherMaterial()));
  }
}

/** Each scene has its own visual score. Shared code only owns lifecycle/geometry. */
export function mountLuxury(root,engine,{home,id}){
  if(!home){delete root.dataset.luxuryChapters;delete root.dataset.luxuryMotionChannels;delete root.dataset.luxuryNarrative;return mountLuxuryInner(root,engine,id);}
  const media=matchMedia('(min-width:901px) and (min-height:601px) and (prefers-reduced-motion:no-preference)');
  root.dataset.luxuryNarrative=String(id);
  const registrations=[];let channels=0;
  const bind=(element,paint,{pin=true,start=.9,end=.05}={})=>{
    if(!element)return;const r=engine.add(element,(p,reduced)=>paint(p,reduced,media.matches),{pin:pin&&media.matches,start,end});registrations.push({r,pin});
  };
  const set=(e,k,v)=>e.style.setProperty(k,String(v));
  root.querySelectorAll('[data-ln-scene]').forEach(scene=>{
    const kind=scene.dataset.lnScene;
    if(kind==='time'){
      const words=[...scene.querySelectorAll('.ln-time-words>span')],object=scene.querySelector('.ln-time-object');channels+=8;
      bind(scene,(p,reduced,wide)=>{const q=reduced ? .48 :smooth(p);words.forEach((word,i)=>{word.style.translate=`${wide?(q-.5)*[-12,15,-6][i]:0}vw 0`;set(word,'--type-fill',segment(q,i*.12,.48+i*.12));});object.style.transform=wide?`translate3d(${(q-.5)*22}vw,${Math.sin(q*Math.PI)*-35}px,0) rotate(${-25+q*65}deg)`:'none';set(scene,'--time-hand',`${q*240}deg`);set(scene,'--scene-p',q);});
    }else if(kind==='mechanics'){
      const gears=[...scene.querySelectorAll('.ln-gear-wheel')],object=scene.querySelector('.ln-mechanics-object'),bridge=scene.querySelector('.ln-bridge'),plate=scene.querySelector('.ln-movement-plate'),balance=scene.querySelector('.ln-balance');channels+=13;
      bind(scene,(p,reduced,wide)=>{const q=reduced ? .55 :p;set(scene,'--scene-p',q);gears.forEach((g,i)=>g.style.rotate=`${q*[420,-620,510,-760][i]}deg`);balance.style.rotate=`${Math.sin(q*Math.PI*8)*18}deg`;set(scene,'--spring',segment(q,.08,.9));object.style.transform=wide?`perspective(1400px) rotateX(${18-q*21}deg) rotateY(${-20+q*32}deg) rotateZ(${-12+q*21}deg)`:'none';bridge.style.translate=`0 ${wide?(1-smooth(segment(q,.22,.72)))*-72:0}px`;plate.style.translate=`0 ${wide?(1-q)*30:0}px`;});
    }else if(kind==='light'){
      const slats=[...scene.querySelectorAll('.ln-metal-shutters>i')],beam=scene.querySelector('.ln-light-beam');channels+=9;
      bind(scene,(p,reduced,wide)=>{const q=reduced?1:p;slats.forEach((slat,i)=>{const t=wide?smooth(segment(q,i*.065,.50+i*.065)):1;slat.style.transform=`perspective(1000px) translate3d(${(i-2)*t*24}%,0,0) rotateY(${t*(i%2?-86:86)}deg)`;slat.style.opacity=String(1-t*.9);});beam.style.translate=`${-120+q*240}vw 0`;set(scene,'--scene-p',q);});
    }else if(kind==='edit'){
      const cards=[...scene.querySelectorAll('.ln-edit-card')];channels+=9;
      bind(scene,(p,reduced,wide)=>{const q=reduced?1:smooth(segment(p,.02,.78));cards.forEach((card,i)=>{const side=i-1;card.style.transform=wide?`translate3d(${side*(1-q)*-17}vw,${(1-q)*(i===1?-18:40)}px,${(1-q)*(i===1?80:-70)}px) rotateY(${side*(1-q)*-22}deg) rotateZ(${side*(1-q)*14}deg)`:'none';});set(scene,'--scene-p',q);});
      scene.addEventListener('focusin',()=>{cards.forEach(card=>card.style.transform='none');},{signal:engine.signal});
    }else if(kind==='ae-word'){
      const words=[...scene.querySelectorAll('h2>span')],orbit=scene.querySelector('.ln-ae-word-orbit');channels+=7;
      bind(scene,(p,reduced,wide)=>{const q=reduced ? .5 :smooth(p);words.forEach((word,i)=>{word.style.translate=`${wide?(q-.5)*(i?-20:18):0}vw 0`;set(word,'--word-fill',segment(q,i*.18,.5+i*.18));});orbit.style.transform=`rotateX(55deg) rotateZ(${q*150}deg)`;set(scene,'--scene-p',q);});
    }else if(kind==='ae-day'){
      const sky=scene.querySelector('.ln-day-photo i'),sun=scene.querySelector('.ln-day-clock>i'),hours=[...scene.querySelectorAll('.ln-day-hours>span')];channels+=8;
      bind(scene,(p,reduced)=>{const q=reduced ? .25 :p;sky.style.background=`linear-gradient(${110+q*100}deg,rgba(19,48,61,${q*.58}),rgba(247,168,95,${Math.sin(q*Math.PI)*.12}))`;sun.style.rotate=`${-135+q*270}deg`;set(scene,'--day-progress',q);hours.forEach((h,i)=>h.classList.toggle('is-day-hour',Math.min(2,Math.floor(q*3))===i));});
    }
  });
  root.querySelectorAll('[data-ln-flow]').forEach(section=>{
    const kind=section.dataset.lnFlow;
    if(kind==='craft'){
      const prints=[...section.querySelectorAll('figure')],title=section.querySelector('.ln-craft-type');channels+=6;
      bind(section,(p,reduced,wide)=>{const q=reduced ? .5 :p;prints.forEach((print,i)=>{print.style.translate=`${wide?(q-.5)*(i?20:-20):0}px ${wide?(q-.5)*(i?-90:75):0}px`;print.style.rotate=`${wide?(q-.5)*(i?-8:6):0}deg`;});title.style.translate=`0 ${wide?(q-.5)*-38:0}px`;},{pin:false});
    }else if(kind==='care'){
      const entries=[...section.querySelectorAll('.ln-care-ledger article')];channels+=6;
      entries.forEach((entry,i)=>bind(entry,(p,reduced,wide)=>{const q=reduced?1:smooth(p);set(entry,'--care-p',q);entry.querySelector('i').style.rotate=`${q*90}deg`;entry.querySelector('span').style.translate=`${wide?(1-q)*-18:0}px 0`;},{pin:false}));
    }else if(kind==='ae-life'){
      const cards=[...section.querySelectorAll('.ln-life-card')];channels+=9;
      bind(section,(p,reduced,wide)=>{const q=reduced ? .5 :p;cards.forEach((card,i)=>{card.style.translate=`0 ${wide?(q-.5)*[110,-145,65][i]:0}px`;card.style.rotate=`${wide?(q-.5)*[-3,2,4][i]:0}deg`;set(card,'--life-cut',wide?Math.sin(q*Math.PI)*[5,2,4][i]:0);});},{pin:false,start:.95,end:-.2});
    }else if(kind==='ae-material'){
      const panels=[...section.querySelectorAll('figure')];channels+=6;
      bind(section,(p,reduced,wide)=>{const q=reduced ? .5 :p;panels.forEach((panel,i)=>{panel.style.translate=`0 ${wide?(q-.5)*[-70,45,-35][i]:0}px`;set(panel,'--material-light',`${q*130-15}%`);});},{pin:false});
    }
  });
  const sync=()=>{registrations.forEach(({r,pin})=>r.pin=pin&&media.matches);engine.refresh();};media.addEventListener('change',sync,{signal:engine.signal});
  root.dataset.luxuryChapters=String(root.querySelectorAll('[data-ln-scene],[data-ln-flow]').length);root.dataset.luxuryMotionChannels=String(channels);
  engine.onDispose(()=>{delete root.dataset.luxuryChapters;delete root.dataset.luxuryMotionChannels;delete root.dataset.luxuryNarrative;});
  mountTactileSurfaces(root,engine);
}


function mountTactileSurfaces(root,engine){
  const fine=matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');let frame=0,point,active;
  const clear=()=>{cancelAnimationFrame(frame);frame=0;point=null;if(active){active.style.setProperty('--tactile-x','0deg');active.style.setProperty('--tactile-y','0deg');}active=null;};
  root.addEventListener('pointermove',event=>{if(!fine.matches||event.pointerType!=='mouse')return;const target=event.target.closest('[data-ln-pointer]');if(!target){clear();return;}if(active!==target)clear();active=target;point={x:event.clientX,y:event.clientY};if(frame)return;frame=requestAnimationFrame(()=>{frame=0;if(!active||!point||document.hidden||!fine.matches)return;const r=active.getBoundingClientRect(),x=(point.x-r.left)/Math.max(1,r.width)-.5,y=(point.y-r.top)/Math.max(1,r.height)-.5;active.style.setProperty('--tactile-x',`${-y*8}deg`);active.style.setProperty('--tactile-y',`${x*10}deg`);active.style.setProperty('--tactile-light',`${50+x*70}%`);});},{passive:true,signal:engine.signal});
  root.addEventListener('pointerleave',clear,{signal:engine.signal});addEventListener('scroll',clear,{passive:true,signal:engine.signal});document.addEventListener('visibilitychange',clear,{signal:engine.signal});fine.addEventListener('change',clear,{signal:engine.signal});engine.onDispose(clear);
}

function mountLuxuryInner(root,engine,id){
  // Inner pages retain their route-specific brand scores. Additional large
  // editorial typography and object perspective never move inputs or prices.
  const media=matchMedia('(min-width:901px) and (min-height:650px) and (prefers-reduced-motion:no-preference)');
  const selectors=id===8?'.atelier-statement h2,.material-heading h2,.article-body blockquote,.collection-end h2,.service-closer h2':'.v3-belief h2,.v3-feature article h2,.article-pullquote,.residence-description h2,.v3-plan-intro h2';
  root.querySelectorAll(selectors).forEach(title=>{
    if(title.closest('form')||title.dataset.luxuryWords||title.querySelector('.ae-reading-word,.lit-word,.ln-editorial-word'))return;title.dataset.luxuryWords='true';
    const walker=document.createTreeWalker(title,NodeFilter.SHOW_TEXT),nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
    const words=[];nodes.forEach(node=>{const f=document.createDocumentFragment();node.textContent.split(/(\s+)/).forEach(text=>{if(!text.trim())f.append(text);else{const span=document.createElement('span');span.className='ln-editorial-word';span.textContent=text;words.push(span);f.append(span);}});node.replaceWith(f);});
    engine.add(title,(p,reduced)=>words.forEach((word,i)=>word.style.setProperty('--editorial-ink',reduced?1:segment(p,i/words.length*.65,i/words.length*.65+.32))),{start:.94,end:.12});
  });
  root.querySelectorAll(id===8?'.product-main-image,.atelier-hero,.material-lab-image':'.v3-collection-hero figure,.life-chapters>article>figure').forEach((surface,i)=>{
    surface.classList.add('ln-inner-object');engine.add(surface,(p,reduced)=>{surface.style.setProperty('--inner-object-y',`${reduced||!media.matches?0:(p-.5)*(i%2?-22:22)}px`);surface.style.setProperty('--inner-object-angle',`${reduced||!media.matches?0:(p-.5)*(i%2?-2:2)}deg`);});
  });
}
