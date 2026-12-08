import {clamp,segment,smooth} from './scroll-director.js?v=8cc99919ddb6576f';
import {mountSignatureChoreography} from './signature-choreography.js?v=8cc99919ddb6576f';
const release=new URL(import.meta.url).searchParams.get('v');
const asset=name=>'./assets/'+name+(release?'?v='+encodeURIComponent(release):'');
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const markup=source=>{const t=document.createElement('template');t.innerHTML=source;return t.content;};
const elevation='<svg viewBox="0 0 520 360" fill="none" aria-hidden="true"><path d="M20 325H500M88 325V92L237 25V325M237 325V135L385 80V325M104 100L220 49M104 125L220 74M104 150L220 99M104 175L220 124M104 200L220 149M104 225L220 174M104 250L220 199M104 275L220 224M104 300L220 249M256 153L367 112M256 178L367 137M256 203L367 162M256 228L367 187M256 253L367 212M256 278L367 237M256 303L367 262" pathLength="1"/><circle cx="237" cy="25" r="9" pathLength="1"/><path d="M19 350H499M19 343V357M499 343V357M45 22V324M38 22H52M38 324H52" pathLength="1"/></svg>';
function arrival(){return `<section class="ae-arrival" data-pin aria-label="AETHER waterfront perspectives"><div class="ae-arrival-stage" data-pin-stage><div class="ae-arrival-legend"><span>AETHER / A DIFFERENT CURRENT</span><span>PLACE. FORM. A NEW POINT OF VIEW.</span></div><h1>A different<br><em>current.</em></h1><div class="ae-arrival-caption"><p>Architecture. Water.<br>Room for what matters.</p><a href="./residences.html">Find your perspective <span>↗</span></a></div><div class="ae-arrival-views" aria-hidden="true"><figure class="ae-view ae-view-dawn"><img src="${asset('aether-dawn.webp')}" alt="" fetchpriority="high"></figure><figure class="ae-view ae-view-detail"><img src="${asset('aether-facade.webp')}" alt="" loading="eager" decoding="async"></figure><div class="ae-arrival-elevation">${elevation}</div></div><div class="ae-arrival-foot"><span>THE WATERFRONT / THE ARCHITECTURE / YOUR EVERYDAY</span><span>SCROLL TO OPEN THE VIEW ↓</span></div><div class="ae-arrival-rule" aria-hidden="true"><i></i></div></div></section>`;}
function collections(c){return `<section class="ae-collections" data-pin><div class="ae-collection-stage" data-pin-stage><header><small>THREE COLLECTIONS / YOUR OWN OUTLOOK</small><h2>A place.<br>At your <em>level.</em></h2><p>Individual spaces. A shared relationship with the water.</p></header><div class="ae-collection-columns">${c.cards.map((card,i)=>`<a href="${esc(card[4])}" class="ae-collection-plane"><span>0${i+1} / ${['HORIZON','GARDEN','SKY'][i]}</span><figure><img src="${asset(i===1?'aether-dawn.webp':card[3])}" alt="${esc(card[1])} — illustrative residence" loading="lazy" decoding="async"><i aria-hidden="true"></i></figure><h3>${esc(card[1])}</h3><p>${esc(card[2])}</p><b>${esc(card[5])} ↗</b></a>`).join('')}</div></div></section>`;}
function note(){return `<section class="ae-elevation-note"><div><small>AETHER / THE RELATIONSHIP BETWEEN THINGS</small><h2>Form.<br>Light.<br><em>Life.</em></h2><p>A place is more than a plan. It is the way the light changes, a familiar view and the space to make it your own.</p></div><div class="ae-elevation-art">${elevation}<span>AN ORIGINAL ARCHITECTURAL STUDY</span></div></section>`;}

export function composeHome(root,c){
  root.querySelector('.motion-word-track')?.remove();root.querySelector('.motion-kinetic')?.remove();
  if(root.querySelector('.ae-arrival'))return;
  root.prepend(markup(arrival()));
  const gallery=root.querySelector('[data-orbital-gallery]');if(gallery)root.querySelector('.ae-arrival').after(gallery);
  gallery?.querySelectorAll('img').forEach(img=>{if(/\/garden\.webp(?:\?|$)/.test(img.getAttribute('src')))img.src=asset('aether-dawn.webp');});
  root.querySelector('.motion-stack-section')?.replaceWith(markup(collections(c)));
  // The actual twin tower study now follows the collections; there is a single
  // architecture viewer on the home page.
  root.querySelector('.motion-opening')?.remove();
  const journal=root.querySelector('.v3-journal-teaser,.v3-journal,.v3-journal-section,.journal-section');
  const closing=root.querySelector('.closing');(journal||closing)?.before(markup(note()));
}

export function mountBrandMotion(root,engine,{home=false}={}){
  root.dataset.pointerMode='survey';root.dataset.aetherMotion='true';
  const page=location.pathname.split('/').pop()?.replace('.html','')||'index';
  const recipe=home?'waterfront aperture / spatial gallery / collections / plan / maquette':page==='architecture'?'elevation / construction / materials':page==='vision'?'belief / urban lines':page==='residences'?'collection perspectives':/^(horizon|garden|sky)$/.test(page)?'collection elevation / floor study':/^residence-/.test(page)?'residence survey / floor plan':page==='explore'?'interactive masterplan / survey':/^(availability|shortlist)$/.test(page)?'residence data / selection':/^(visit|concierge)$/.test(page)?'private introduction / service':/^journal-/.test(page)?'architectural field notes':page==='journal'?'editorial contact sheet':/^(landscape|wellbeing|club)$/.test(page)?'landscape / life chapters':page==='neighbourhood'?'local cartography':'photographic contact sheet';
  root.dataset.brandMotionRecipe=recipe;let effects=0;const inserted=[];
  const add=(el,paint,options)=>{if(!el)return;effects++;return engine.add(el,paint,options);};
  const sceneMedia=matchMedia('(min-width:701px) and (min-height:701px) and (prefers-reduced-motion:no-preference)');
  const survey=document.createElement('div');survey.className='ae-page-survey';survey.setAttribute('aria-hidden','true');survey.innerHTML='<i></i><span>+</span>';document.body.append(survey);inserted.push(survey);
  add(root,(p,reduced)=>survey.style.setProperty('--survey-page',reduced?1:p),{start:0,end:1});

  const heroMedia=matchMedia('(min-height:701px) and (prefers-reduced-motion:no-preference), (max-width:700px) and (min-height:601px) and (prefers-reduced-motion:no-preference)');
  const hero=root.querySelector('.ae-arrival');if(hero){
    const dawn=hero.querySelector('.ae-view-dawn'),detail=hero.querySelector('.ae-view-detail'),drawing=hero.querySelector('.ae-arrival-elevation'),title=hero.querySelector('h1');
    const scene=add(hero,(p,reduced)=>{
      const q=reduced||!heroMedia.matches?0:p,open=smooth(segment(q,.05,.8));hero.style.setProperty('--ae-arrival',q);
      dawn.style.clipPath=`inset(${(1-open)*7}% ${(1-open)*22}% ${(1-open)*4}% ${(1-open)*12}%)`;
      dawn.style.transform=`translate3d(${(1-open)*-6}%,${open*-4}%,0) rotateY(${(1-open)*-8}deg)`;
      detail.style.transform=`translate3d(${(1-open)*36}%,${(1-open)*10}%,${-80+open*80}px) rotateY(${(1-open)*18}deg)`;
      drawing.style.setProperty('--ae-draw',segment(q,.18,.95));drawing.style.transform=`translate3d(${open*-12}%,${open*14}%,0)`;
      title.style.translate=`${open*-5}vw 0`;hero.style.setProperty('--ae-hero-line',open);
    },{pin:heroMedia.matches});
    heroMedia.addEventListener('change',()=>{scene.pin=heroMedia.matches;engine.refresh();},{signal:engine.signal});
  }
  const collection=root.querySelector('.ae-collections');if(collection){const columns=[...collection.querySelectorAll('.ae-collection-plane')];const scene=add(collection,(p,reduced)=>columns.forEach((column,i)=>{const q=reduced||!sceneMedia.matches?1:smooth(segment(p,i*.13,.50+i*.13));column.style.setProperty('--ae-level',q);column.style.transform=`perspective(1300px) translate3d(0,${(1-q)*[52,130,84][i]}px,0) rotateY(${(1-q)*[-7,0,7][i]}deg)`;}),{pin:sceneMedia.matches});sceneMedia.addEventListener('change',()=>{scene.pin=sceneMedia.matches;engine.refresh();},{signal:engine.signal});}
  root.querySelectorAll('.ae-elevation-note').forEach(section=>add(section,(p,reduced)=>{section.style.setProperty('--ae-draw',reduced?1:segment(p,.08,.88));section.style.setProperty('--ae-section',p);}));

  if(!home){
    const h1=root.querySelector('h1');if(h1){
      h1.classList.add('ae-heading-survey');const dimension=document.createElement('span');dimension.className='ae-heading-dimension';dimension.setAttribute('aria-hidden','true');dimension.innerHTML='<i></i><b>+</b>';h1.after(dimension);inserted.push(dimension);
      add(h1.parentElement,(p,reduced)=>dimension.style.setProperty('--dimension',reduced?1:smooth(p)));
    }
    root.querySelectorAll('.v3-cover,.v3-lifestyle-hero,.v3-collection-hero,.feature-image,.image-wrap,.concierge-visual,.journal-article>figure,.article-cover,.residence-hero,.article-hero,.v3-journal-list .journal-row>div,.gallery-item').forEach((frame,i)=>{
      if(!frame.querySelector('img')||frame.closest('form'))return;frame.classList.add('ae-photo-survey');
      const corners=document.createElement('div');corners.className='ae-survey-corners';corners.setAttribute('aria-hidden','true');corners.innerHTML='<i></i><i></i><i></i><i></i>';frame.append(corners);inserted.push(corners);
      add(frame,(p,reduced)=>{frame.style.setProperty('--ae-scan',reduced?1:p);corners.style.setProperty('--corner-draw',reduced?1:smooth(p));});
    });
    root.querySelectorAll('.v3-timeline,.life-chapters,.v3-design-principles,.v3-residence-rows,.unit-facts,.residence-information,.v3-collection-spec').forEach((group,groupIndex)=>{
      group.classList.add('ae-measured-sequence');const items=[...group.children].filter(x=>x.tagName!=='H2');
      add(group,(p,reduced)=>{group.style.setProperty('--ae-section',reduced?1:p);items.forEach((item,i)=>{item.classList.add('ae-measured-item');const q=reduced?1:segment(p,i/Math.max(1,items.length)*.55,.4+i/Math.max(1,items.length)*.55);item.style.setProperty('--measure-line',q);if(!item.querySelector('input,select,textarea,form')&&!item.matches('h1,h2'))item.style.translate=`${reduced?0:(1-q)*(groupIndex%2?-12:12)}px 0`;});});
    });
    root.querySelectorAll('.plan-preview,.floorplan-section,.local-map,.v3-plan-intro,.availability-section,.shortlist-section,.gallery-section,.article-body,.concierge-content,.explorer-intro,.explorer-step,.visit-form').forEach((panel,i)=>{
      panel.classList.add('ae-survey-panel');panel.style.setProperty('--panel-index',i);add(panel,(p,reduced)=>panel.style.setProperty('--ae-panel',reduced?1:p));
    });
    root.querySelectorAll('.v3-materials,.article-body>section>h2,.article-pullquote,.closing,.residence-description,.v3-belief').forEach(panel=>{
      panel.classList.add('ae-material-rule');add(panel,(p,reduced)=>panel.style.setProperty('--ae-rule',reduced?1:smooth(p)));
    });
    // Native room, tower and form controls remain stationary. A moving survey
    // line belongs to their frame; it does not intercept their input.
    root.querySelectorAll('form,.unit-table-wrap,.plan-controls,.model-controls,.place-tabs').forEach(panel=>{
      panel.classList.add('ae-stable-workflow');add(panel,(p,reduced)=>panel.style.setProperty('--ae-workflow',reduced?1:p));
    });
    mountInnerChoreography(root,engine,add,page,inserted);
  }
  const closing=root.querySelector('.closing');if(closing){closing.classList.add('ae-closing-survey');add(closing,(p,reduced)=>closing.style.setProperty('--ae-close',reduced?1:p));}
  mountSurveyPointer(root,engine,inserted);
  mountSignatureChoreography(root,engine,{id:9,home});
  root.dataset.brandMotionEffects=String(effects);
  engine.onDispose(()=>{inserted.forEach(el=>el.remove());delete root.dataset.aetherMotion;delete root.dataset.pointerMode;});
}

// Inner routes have their own subjects and compositions. These are deliberately
// distinct from the home gallery/collections/maquette and from each other.
function node(source){const template=document.createElement('template');template.innerHTML=source;return template.content.firstElementChild;}
function decorate(parent,source,inserted){if(!parent)return null;const el=node(source);parent.append(el);inserted.push(el);return el;}
function track(add,element,property,options={}){if(element)add(element,(p,reduced)=>element.style.setProperty(property,(reduced?1:smooth(p)).toFixed(4)),options);}
function list(root,selector){return [...root.querySelectorAll(selector)];}

function measuredWords(element,add){
  if(!element)return;
  const spans=[];
  const walker=document.createTreeWalker(element,NodeFilter.SHOW_TEXT),text=[];
  while(walker.nextNode())if(!walker.currentNode.parentElement.closest('.ae-reading-word'))text.push(walker.currentNode);
  text.forEach(original=>{const fragment=document.createDocumentFragment();original.textContent.split(/(\s+)/).forEach(value=>{if(!value.trim())fragment.append(document.createTextNode(value));else{const span=document.createElement('span');span.className='ae-reading-word';span.textContent=value;spans.push(span);fragment.append(span);}});original.replaceWith(fragment);});
  add(element,(p,reduced)=>spans.forEach((span,i)=>span.style.setProperty('--ae-word-light',reduced?1:segment(p,i/Math.max(1,spans.length)*.68,.24+i/Math.max(1,spans.length)*.68))),{start:.93,end:.13});
}

function makeLouvres(frame,inserted,count=4){
  const image=frame?.querySelector('img');if(!image)return null;
  frame.classList.add('ae-louvre-frame','ae-photo-survey');
  const layer=decorate(frame,`<div class="ae-louvre-layer" aria-hidden="true">${Array.from({length:count},(_,i)=>`<i style="--ae-vane:${i};--ae-vane-count:${count}"></i>`).join('')}</div>`,inserted);
  // Reuse the existing, versioned local photograph; there are no new assets or
  // remote image requests. Its original remains visible behind the planes.
  layer.querySelectorAll('i').forEach(vane=>{const panelImage=document.createElement('img');panelImage.src=image.getAttribute('src');panelImage.alt='';panelImage.decoding='async';panelImage.loading='lazy';vane.append(panelImage);});
  return layer;
}

function mountArchitecture(root,engine,add,inserted){
  const facade=root.querySelector('.facade-cover>figure');
  if(facade){makeLouvres(facade,inserted,5);facade.classList.add('ae-facade-anatomy');
    decorate(facade,`<div class="ae-facade-lines" aria-hidden="true">${elevation}<span>CURVE / VERTICAL / GROUND</span></div>`,inserted);
    add(facade,(p,reduced)=>{const q=reduced?1:smooth(segment(p,.04,.95));facade.style.setProperty('--ae-louvre',q);facade.style.setProperty('--ae-elevation',q);},{start:.94,end:.03});
  }
  const materials=root.querySelector('.v3-materials');
  if(materials){materials.classList.add('ae-material-laboratory');const frame=materials.querySelector('figure');
    decorate(frame,'<div class="ae-material-light" aria-hidden="true"><i></i><i></i><i></i><b>LIGHT / TEXTURE / SHADOW</b></div>',inserted);
    add(materials,(p,reduced)=>materials.style.setProperty('--ae-material-light',reduced?1:smooth(p)),{start:.94,end:.03});
    materials.addEventListener('click',event=>{const button=event.target.closest('[data-material]');if(button)materials.dataset.aeMaterial=button.dataset.material;},{signal:engine.signal});
    materials.dataset.aeMaterial='stone';
  }
  list(root,'.v3-design-principles .v3-timeline>article').forEach((article,i)=>{
    article.classList.add('ae-building-principle');article.style.setProperty('--ae-principle-index',i);
    decorate(article,`<svg class="ae-principle-diagram" viewBox="0 0 120 90" aria-hidden="true">${i===0?'<path d="M12 69Q60 8 108 69M12 79Q60 18 108 79M12 59Q60-2 108 59"/>':i===1?'<path d="M21 13V78M40 13V78M59 13V78M78 13V78M97 13V78M12 78H108"/>':'<path d="M8 67H112M20 66V42H50V66M65 66V29H98V66M12 78Q60 39 108 78"/>'}</svg>`,inserted);
    track(add,article,'--ae-principle',{start:.92,end:.17});
  });
}

function mountVision(root,engine,add,inserted){
  const belief=root.querySelector('.v3-belief');
  if(belief){belief.classList.add('ae-belief-reading');measuredWords(belief.querySelector('h2'),add);measuredWords(belief.querySelector('p'),add);
    decorate(belief,'<div class="ae-belief-compass" aria-hidden="true"><i></i><i></i><b>+</b></div>',inserted);track(add,belief,'--ae-belief',{start:.94,end:.04});
  }
  const timeline=root.querySelector('.v3-timeline');
  if(timeline){timeline.classList.add('ae-vision-map');
    decorate(timeline,'<svg class="ae-vision-connection" viewBox="0 0 1200 160" preserveAspectRatio="none" aria-hidden="true"><path class="ae-vision-base" d="M0 110C200 110 200 35 400 35S600 125 800 125 1000 48 1200 48"/><path class="ae-vision-live" pathLength="1" d="M0 110C200 110 200 35 400 35S600 125 800 125 1000 48 1200 48"/></svg>',inserted);
    track(add,timeline,'--ae-vision-line',{start:.94,end:.07});
    list(timeline,'article').forEach((article,i)=>{article.classList.add('ae-vision-stop');article.style.setProperty('--ae-stop-index',i);track(add,article,'--ae-vision-stop',{start:.9,end:.16});});
  }
}

function mountResidenceCollections(root,engine,add,inserted){
  list(root,'.v3-residence-rows>a').forEach((row,i)=>{
    row.classList.add('ae-residence-plane-row');row.style.setProperty('--ae-plane-direction',i%2?-1:1);
    const figure=row.querySelector('figure');makeLouvres(figure,inserted,3);
    decorate(figure,`<span class="ae-perspective-index" aria-hidden="true">0${i+1}<i></i></span>`,inserted);
    add(row,(p,reduced)=>{const q=reduced?1:smooth(segment(p,.02,.91));row.style.setProperty('--ae-residence-plane',q);figure?.style.setProperty('--ae-louvre',q);},{start:.95,end:.06});
  });
  const whole=root.querySelector('.v3-find-path');if(whole){whole.classList.add('ae-whole-picture');decorate(whole,`<div class="ae-whole-drawing" aria-hidden="true">${elevation}</div>`,inserted);track(add,whole,'--ae-elevation',{start:.93,end:.08});}
}

function drawPlan(box,engine,add,inserted,{furniture=false}={}){
  if(!box)return;
  box.classList.add('ae-plan-survey');
  let paths=[],furnishings=null;
  const seen=new WeakSet();
  const collect=()=>{
    const svg=box.querySelector('svg');if(!svg||seen.has(svg))return;
    seen.add(svg);const group=document.createElementNS('http://www.w3.org/2000/svg','g');group.classList.add('ae-traced-walls');group.setAttribute('aria-hidden','true');
    const shapes=[...svg.querySelectorAll(furniture?'.wall,.room':'path')].filter(el=>!el.closest('.ae-traced-walls'));
    paths=shapes.map((original,i)=>{const copy=original.cloneNode(false);copy.removeAttribute('id');copy.removeAttribute('tabindex');copy.removeAttribute('role');copy.removeAttribute('data-room');copy.removeAttribute('aria-label');copy.setAttribute('class','ae-traced-wall');copy.setAttribute('pathLength','1');copy.style.setProperty('--ae-wall-index',i);group.append(copy);return copy;});
    svg.append(group);inserted.push(group);furnishings=svg.querySelector('.furniture');
    if(furniture){
      const labels=document.createElementNS('http://www.w3.org/2000/svg','g');labels.classList.add('ae-plan-labels');
      svg.querySelectorAll('text').forEach(label=>labels.append(label));svg.append(labels);
      engine.onDispose(()=>{while(labels.firstChild)svg.append(labels.firstChild);labels.remove();});
    }
    engine.refresh();
  };
  collect();
  const observer=new MutationObserver(collect);observer.observe(box,{childList:true,subtree:true});engine.onDispose(()=>observer.disconnect());
  add(box,(p,reduced)=>{const q=reduced?1:smooth(segment(p,.02,.92));box.style.setProperty('--ae-floor-survey',q);paths.forEach((path,i)=>path.style.setProperty('--ae-wall',reduced?1:segment(q,i/Math.max(1,paths.length)*.45,.5+i/Math.max(1,paths.length)*.45)));if(furnishings)furnishings.style.setProperty('--ae-furniture',reduced?1:smooth(segment(q,.2,.9)));},{start:.96,end:.02});
}

function mountCollectionDetail(root,engine,add,page,inserted){
  const hero=root.querySelector('.v3-collection-hero');
  if(hero){hero.classList.add('ae-collection-outlook');hero.dataset.aeCollection=page;
    decorate(hero,'<div class="ae-outlook-window" aria-hidden="true"><i></i><i></i><i></i><i></i><span>YOUR OWN OUTLOOK</span></div>',inserted);
    track(add,hero,'--ae-outlook',{start:1,end:-.28});
  }
  const statistics=root.querySelector('.v3-collection-spec');
  if(statistics){statistics.classList.add('ae-collection-ruler');list(statistics,'strong').forEach((value,i)=>{value.style.setProperty('--ae-stat-index',i);track(add,value,'--ae-stat',{start:.9,end:.15});});}
  drawPlan(root.querySelector('.plan-preview'),engine,add,inserted);
}

function mountResidenceSurvey(root,engine,add,inserted){
  const hero=root.querySelector('.residence-hero');
  if(hero){hero.classList.add('ae-private-threshold');decorate(hero,'<div class="ae-threshold-planes" aria-hidden="true"><i></i><i></i><span>ARRIVAL / OUTLOOK / EVERYDAY</span></div>',inserted);track(add,hero,'--ae-threshold',{start:1,end:-.3});}
  drawPlan(root.querySelector('[data-floorplan]'),engine,add,inserted,{furniture:true});
  mountResidenceCutaway(root,engine,add,inserted);
  const finish=root.querySelector('.finish-preview');
  if(finish){finish.classList.add('ae-finish-inspection','ae-photo-survey');decorate(finish,'<span class="ae-finish-rake" aria-hidden="true"><i></i><b>THE MATERIAL DIRECTION</b></span>',inserted);track(add,finish,'--ae-finish-rake',{start:.95,end:.04});}
  const facts=root.querySelector('.unit-facts');
  if(facts){facts.classList.add('ae-fact-instrument');track(add,facts,'--ae-facts',{start:.92,end:.09});}
}

function mountResidenceCutaway(root,engine,add,inserted){
  const plan=root.querySelector('[data-floorplan] svg'),before=root.querySelector('.floorplan-section');
  if(!plan||!before)return;
  // Build the spatial specimen from the same room rectangles as the working
  // plan. The artwork stays illustrative; the measured plan is always below.
  const rooms=list(plan,'.room').map((room,i)=>({
    name:room.getAttribute('aria-label')||`Room ${i+1}`,
    x:Number(room.getAttribute('x')),y:Number(room.getAttribute('y')),
    w:Number(room.getAttribute('width')),h:Number(room.getAttribute('height')),
    zone:room.classList.contains('terrace-room')?'outdoor':/suite|bedroom|study|library/i.test(room.getAttribute('aria-label'))?'private':'shared'
  }));
  if(!rooms.length)return;
  const section=node(`<section class="ae-spatial-study" id="space-in-layers" aria-labelledby="ae-space-title"><div class="ae-spatial-stage" data-pin-stage><div class="ae-spatial-copy"><p class="eyebrow">THE PLAN / IN THREE DIMENSIONS</p><h2 id="ae-space-title">Space for together.<br><em>Room for yourself.</em></h2><p>Shared spaces connect to the waterfront. Private rooms form a quieter wing. Follow how the home fits together, then explore each room in the plan below.</p><div class="ae-zone-tabs" role="group" aria-label="Explore the spatial study"><button type="button" data-ae-zone="all" aria-pressed="true">The whole home</button><button type="button" data-ae-zone="shared" aria-pressed="false">Together</button><button type="button" data-ae-zone="private" aria-pressed="false">Private</button><button type="button" data-ae-zone="outdoor" aria-pressed="false">Outdoors</button></div><p class="ae-zone-caption" aria-live="polite">A connected arrangement of shared, private and outdoor spaces.</p><a class="text-link" href="#the-plan">Explore the room plan <span aria-hidden="true">↘</span></a></div><figure class="ae-spatial-art"><div class="ae-spatial-shadow" aria-hidden="true"></div><div class="ae-spatial-model" aria-hidden="true"><div class="ae-spatial-base"><i></i><b>WATERFRONT</b></div>${rooms.map((room,i)=>`<div class="ae-space-volume" data-space-zone="${room.zone}" style="--space-x:${room.x/630*100}%;--space-y:${room.y/485*100}%;--space-w:${room.w/630*100}%;--space-h:${room.h/485*100}%;--space-index:${i}"><div class="ae-space-floor"><i></i><span>${String(i+1).padStart(2,'0')}</span></div><i class="ae-space-wall ae-space-wall-front"></i><i class="ae-space-wall ae-space-wall-side"></i></div>`).join('')}</div><figcaption><span>CONCEPTUAL SPATIAL STUDY / NOT TO SCALE</span><span>SCROLL TO ASSEMBLE ↓</span></figcaption></figure></div></section>`);
  before.before(section);inserted.push(section);
  const jump=root.querySelector('.residence-jump a[href="#the-plan"]');
  if(jump){const link=document.createElement('a');link.href='#space-in-layers';link.textContent='A spatial perspective';jump.before(link);inserted.push(link);}
  const media=matchMedia('(min-width:901px) and (min-height:701px) and (prefers-reduced-motion:no-preference)'),volumes=list(section,'.ae-space-volume');
  const effect=add(section,(p,reduced)=>{
    const q=reduced||!media.matches?1:smooth(segment(p,.03,.9));
    section.style.setProperty('--ae-space-progress',q.toFixed(4));
    volumes.forEach((volume,i)=>volume.style.setProperty('--space-arrival',reduced||!media.matches?1:smooth(segment(q,i*.035,.58+i*.035))));
  },{pin:media.matches,start:.94,end:.08});
  media.addEventListener('change',()=>{effect.pin=media.matches;engine.refresh();},{signal:engine.signal});
  const captions={all:'A connected arrangement of shared, private and outdoor spaces.',shared:'Living, dining and circulation form the connected heart of the home.',private:'The bedroom wing creates space for a quieter, more personal rhythm.',outdoor:'The terrace brings the waterfront into everyday life.'};
  section.dataset.spaceZone='all';
  section.addEventListener('click',event=>{const button=event.target.closest('[data-ae-zone]');if(!button)return;section.dataset.spaceZone=button.dataset.aeZone;list(section,'[data-ae-zone]').forEach(tab=>tab.setAttribute('aria-pressed',String(tab===button)));section.querySelector('.ae-zone-caption').textContent=captions[button.dataset.aeZone];},{signal:engine.signal});
  const fine=matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');let frame=0,point;
  const art=section.querySelector('.ae-spatial-art');
  const clear=()=>{cancelAnimationFrame(frame);frame=0;point=null;section.style.setProperty('--space-pointer-x','0deg');section.style.setProperty('--space-pointer-y','0deg');};
  art.addEventListener('pointermove',event=>{if(!fine.matches||event.pointerType!=='mouse')return;point={x:event.clientX,y:event.clientY};if(frame)return;frame=requestAnimationFrame(()=>{frame=0;if(!point||document.hidden)return;const r=art.getBoundingClientRect(),x=(point.x-r.left)/Math.max(1,r.width)-.5,y=(point.y-r.top)/Math.max(1,r.height)-.5;section.style.setProperty('--space-pointer-x',`${-y*7}deg`);section.style.setProperty('--space-pointer-y',`${x*8}deg`);section.style.setProperty('--space-light',`${50+x*80}%`);});},{passive:true,signal:engine.signal});
  art.addEventListener('pointerleave',clear,{signal:engine.signal});addEventListener('scroll',clear,{passive:true,signal:engine.signal});document.addEventListener('visibilitychange',clear,{signal:engine.signal});fine.addEventListener('change',clear,{signal:engine.signal});engine.onDispose(clear);
}

function mountLifestyle(root,engine,add,page,inserted){
  const chapters=root.querySelector('.life-chapters');if(!chapters)return;
  chapters.classList.add('ae-life-sequence');chapters.dataset.aeLife=page;
  list(chapters,':scope>article').forEach((chapter,i)=>{
    const photo=chapter.querySelector('figure');chapter.classList.add('ae-life-chapter');chapter.style.setProperty('--ae-life-index',i);photo?.classList.add('ae-life-picture','ae-photo-survey');
    if(page==='landscape')decorate(photo,'<svg class="ae-landscape-route" viewBox="0 0 600 500" preserveAspectRatio="none" aria-hidden="true"><path class="ae-ground-ghost" d="M-20 400C120 400 140 160 310 160S460 350 620 70"/><path class="ae-ground-live" pathLength="1" d="M-20 400C120 400 140 160 310 160S460 350 620 70"/><circle cx="310" cy="160" r="9"/></svg>',inserted);
    else if(page==='wellbeing')decorate(photo,'<div class="ae-breath-field" aria-hidden="true"><i></i><i></i><b>SPACE TO RESET</b></div>',inserted);
    else decorate(photo,'<div class="ae-club-room" aria-hidden="true"><i></i><i></i><i></i><b>ROOM FOR YOUR PEOPLE</b></div>',inserted);
    add(chapter,(p,reduced)=>{const q=reduced?1:smooth(segment(p,.02,.95));chapter.style.setProperty('--ae-life',q);},{start:.95,end:.05});
  });
}

function mountLocalRoutes(root,engine,add,inserted){
  const cover=root.querySelector('.neighbourhood-cover');
  if(cover){cover.classList.add('ae-waterfront-strip','ae-photo-survey');decorate(cover,'<span class="ae-waterline" aria-hidden="true"><i></i><i></i><i></i></span>',inserted);track(add,cover,'--ae-waterline',{start:.97,end:.05});}
  const map=root.querySelector('.local-map');if(!map)return;
  map.classList.add('ae-route-cartography');
  const graphic=decorate(map,'<svg class="ae-local-routes" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true"></svg>',inserted);
  let active='culture',progress=0;
  const lines=new Map();
  const updateSelection=()=>{lines.forEach((path,key)=>path.classList.toggle('is-local-current',key===active));};
  const measure=()=>{
    const rect=map.getBoundingClientRect(),home=map.querySelector('.map-home')?.getBoundingClientRect();if(!rect.width||!rect.height||!home)return;
    const hx=(home.left+home.width/2-rect.left)/rect.width*1000,hy=(home.top+home.height/2-rect.top)/rect.height*1000;
    list(map,'.map-pin[data-place]').forEach(button=>{const r=button.getBoundingClientRect(),x=(r.left+r.width/2-rect.left)/rect.width*1000,y=(r.top+r.height/2-rect.top)/rect.height*1000,key=button.dataset.place;let path=lines.get(key);if(!path){path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('pathLength','1');graphic.append(path);lines.set(key,path);}path.setAttribute('d',`M${hx.toFixed(2)} ${hy.toFixed(2)}Q${((hx+x)/2-70).toFixed(2)} ${((hy+y)/2-80).toFixed(2)} ${x.toFixed(2)} ${y.toFixed(2)}`);path.style.setProperty('--ae-map-draw',progress);});updateSelection();
  };
  const sizing=new ResizeObserver(measure);sizing.observe(map);engine.onDispose(()=>sizing.disconnect());measure();
  root.addEventListener('click',event=>{const button=event.target.closest('[data-place]');if(button){active=button.dataset.place;updateSelection();}},{signal:engine.signal});
  add(map,(p,reduced)=>{progress=reduced?1:smooth(p);lines.forEach(path=>path.style.setProperty('--ae-map-draw',progress));map.style.setProperty('--ae-local-route',progress);},{start:.95,end:.04});
}

function mountContactSheet(root,engine,add,inserted){
  const grid=root.querySelector('.gallery-grid');if(!grid)return;
  grid.classList.add('ae-contact-sheet');
  list(grid,'.gallery-item').forEach((card,i)=>{
    card.classList.add('ae-contact-item');card.style.setProperty('--ae-contact-direction',i%2?-1:1);card.style.setProperty('--ae-contact-index',i%3);
    decorate(card,`<b class="ae-contact-number" aria-hidden="true">${String(i+1).padStart(2,'0')}<i></i></b>`,inserted);
    add(card,(p,reduced)=>{const q=reduced?1:smooth(segment(p,.02,.95));card.style.setProperty('--ae-contact',q);},{start:.97,end:.05});
  });
  root.addEventListener('click',event=>{if(event.target.closest('[data-gallery-filter]'))engine.refresh();},{signal:engine.signal});
}

function mountJournalReading(root,engine,add,inserted){
  const journal=root.querySelector('.v3-journal-list');
  if(journal){journal.classList.add('ae-editorial-sheet');list(journal,'.journal-row').forEach((row,i)=>{row.classList.add('ae-editorial-row');row.style.setProperty('--ae-editorial-direction',i%2?-1:1);track(add,row,'--ae-editorial',{start:.96,end:.04});});}
  const reading=root.querySelector('.article-reading');
  if(!reading)return;
  reading.classList.add('ae-field-reading');const aside=reading.querySelector('aside');
  const dial=decorate(aside,'<span class="ae-reading-compass" aria-hidden="true"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="43"/><circle class="ae-reading-arc" cx="50" cy="50" r="43" pathLength="1"/><path d="M50 20V80M20 50H80"/></svg><b data-ae-read>00</b></span>',inserted);
  let last=-1;
  add(reading,(p,reduced)=>{const q=reduced?1:p;reading.style.setProperty('--ae-reading',q);const n=Math.round(q*100);if(n!==last&&dial){dial.querySelector('b').textContent=String(n).padStart(2,'0');last=n;}},{start:.3,end:.12});
  list(reading,'.article-body>section').forEach((section,i)=>{section.classList.add('ae-reading-chapter');section.style.setProperty('--ae-reading-index',i);track(add,section,'--ae-reading-chapter',{start:.91,end:.2});measuredWords(section.querySelector('h2'),add);});
  const quote=root.querySelector('.article-pullquote');if(quote){quote.classList.add('ae-quote-illuminate');measuredWords(quote,add);}
}

function mountExplorerSurvey(root,engine,add,inserted){
  const stage=root.querySelector('.explorer-stage');
  if(stage){stage.classList.add('ae-masterplan-instrument');decorate(stage,'<div class="ae-model-dimensions" aria-hidden="true"><i></i><i></i><i></i><span>GROUND / FORM / YOUR LEVEL</span></div>',inserted);track(add,stage,'--ae-model-frame',{start:.97,end:.03});}
  const explainer=root.querySelector('.model-explainer');
  if(explainer){explainer.classList.add('ae-explorer-diagram');decorate(explainer,`<div class="ae-model-explainer-art" aria-hidden="true">${elevation}<i></i></div>`,inserted);track(add,explainer,'--ae-elevation',{start:.94,end:.06});measuredWords(explainer.querySelector('h2'),add);}
}

function mountServiceRoutes(root,engine,add,page,inserted){
  if(page==='concierge'){
    const visual=root.querySelector('.concierge-visual');
    if(visual){visual.classList.add('ae-concierge-threshold');makeLouvres(visual,inserted,2);track(add,visual,'--ae-louvre',{start:.95,end:.05});}
    return;
  }
  if(page==='visit'){
    const intro=root.querySelector('.visit-intro');if(intro){intro.classList.add('ae-visit-perspective');track(add,intro,'--ae-visit-perspective',{start:.95,end:.05});}
    return;
  }
  if(page==='availability'){
    const body=root.querySelector('#inventory-body');if(!body)return;
    body.classList.add('ae-inventory-channels');let rows=[];
    const read=()=>{rows=[...body.children];rows.forEach(row=>{const td=row.children[2];if(td&&!td.querySelector('.ae-area-channel')){const bar=document.createElement('i');bar.className='ae-area-channel';bar.setAttribute('aria-hidden','true');const value=Number(td.textContent.split('sq')[0].replace(/[^\d.]/g,''));bar.style.setProperty('--ae-area',Math.min(1,Math.max(.1,value/5000)));td.append(bar);}});engine.refresh();};
    read();const observer=new MutationObserver(read);observer.observe(body,{childList:true});engine.onDispose(()=>observer.disconnect());
    add(body,(p,reduced)=>rows.forEach((row,i)=>row.style.setProperty('--ae-inventory-row',reduced?1:segment(p,i/Math.max(1,rows.length)*.7,.22+i/Math.max(1,rows.length)*.7))),{start:.93,end:.08});
    return;
  }
  if(page==='shortlist'){
    const holder=root.querySelector('#shortlist-content');if(!holder)return;
    let cards=[];const read=()=>{cards=list(holder,'.shortlist-row');cards.forEach((card,i)=>{card.classList.add('ae-shortlist-perspective');card.style.setProperty('--ae-shortlist-index',i);});engine.refresh();};read();
    const observer=new MutationObserver(read);observer.observe(holder,{childList:true});engine.onDispose(()=>observer.disconnect());
    add(holder,(p,reduced)=>cards.forEach((card,i)=>card.style.setProperty('--ae-shortlist',reduced?1:segment(p,i/Math.max(1,cards.length)*.55,.45+i/Math.max(1,cards.length)*.55))),{start:.94,end:.08});
  }
}

function mountInnerChoreography(root,engine,add,page,inserted){
  root.dataset.aetherInnerRecipe=page;
  if(page==='architecture')mountArchitecture(root,engine,add,inserted);
  else if(page==='vision')mountVision(root,engine,add,inserted);
  else if(page==='residences')mountResidenceCollections(root,engine,add,inserted);
  else if(['horizon','garden','sky'].includes(page))mountCollectionDetail(root,engine,add,page,inserted);
  else if(page.startsWith('residence-'))mountResidenceSurvey(root,engine,add,inserted);
  else if(['landscape','wellbeing','club'].includes(page))mountLifestyle(root,engine,add,page,inserted);
  else if(page==='neighbourhood')mountLocalRoutes(root,engine,add,inserted);
  else if(page==='gallery')mountContactSheet(root,engine,add,inserted);
  else if(page==='journal'||page.startsWith('journal-'))mountJournalReading(root,engine,add,inserted);
  else if(page==='explore')mountExplorerSurvey(root,engine,add,inserted);
  else if(['visit','availability','shortlist','concierge'].includes(page))mountServiceRoutes(root,engine,add,page,inserted);
}

function mountSurveyPointer(root,engine,inserted){
  const enabled=matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
  const cursor=document.createElement('div');cursor.className='ae-survey-cursor';cursor.setAttribute('aria-hidden','true');cursor.innerHTML='<i></i><b>+</b><span>DETAIL</span>';document.body.append(cursor);inserted.push(cursor);
  let frame=0,event,lastSurface;
  const clear=()=>{cancelAnimationFrame(frame);frame=0;event=null;cursor.classList.remove('is-active');lastSurface?.classList.remove('ae-inspecting');lastSurface=null;};
  root.addEventListener('pointermove',e=>{if(!enabled.matches||e.pointerType==='touch')return;const surface=e.target.closest('.ae-photo-survey,.ae-collection-plane,.orbital-plane,.ae-view,.feature-image,.ae-elevation-art');if(!surface){clear();return;}event={x:e.clientX,y:e.clientY,surface};if(frame)return;frame=requestAnimationFrame(()=>{frame=0;if(document.hidden||!event||!enabled.matches)return;const rect=event.surface.getBoundingClientRect();if(lastSurface!==event.surface){lastSurface?.classList.remove('ae-inspecting');lastSurface=event.surface;lastSurface.classList.add('ae-inspecting');}lastSurface.style.setProperty('--ae-lux-x',`${(event.x-rect.left)/Math.max(1,rect.width)*100}%`);lastSurface.style.setProperty('--ae-lux-y',`${(event.y-rect.top)/Math.max(1,rect.height)*100}%`);cursor.classList.add('is-active');cursor.style.transform=`translate3d(${event.x-22}px,${event.y-22}px,0)`;});},{passive:true,signal:engine.signal});
  root.addEventListener('pointerleave',clear,{signal:engine.signal});addEventListener('scroll',clear,{passive:true,signal:engine.signal});enabled.addEventListener('change',clear,{signal:engine.signal});document.addEventListener('visibilitychange',clear,{signal:engine.signal});engine.onDispose(()=>{cancelAnimationFrame(frame);clear();});
}
