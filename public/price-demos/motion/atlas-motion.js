import {clamp,segment,smooth} from './scroll-director.js?v=8cc99919ddb6576f';
import {mountAtlasApplication} from './atlas-application-motion.js?v=8cc99919ddb6576f';
import {mountSignatureChoreography} from './signature-choreography.js?v=8cc99919ddb6576f';

const release=new URL(import.meta.url).searchParams.get('v');
const asset=name=>'./assets/'+name+(release?'?v='+encodeURIComponent(release):'');
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const places=[
 ['BALI','DPS','08.4095° S / 115.1889° E','ISLAND DAYS','photo-1537996194471-e657df975ab4.webp','bali'],
 ['KYOTO','KIX','35.0116° N / 135.7681° E','CULTURE, AT YOUR PACE','photo-1493976040374-85c8e12f0c0e.webp','kyoto'],
 ['LISBON','LIS','38.7223° N / 9.1393° W','THE LONG WAY AROUND','photo-1555881400-74d7acaacd8b.webp','lisbon'],
 ['THE ALPS','ZRH','46.8182° N / 8.2275° E','A HIGHER PERSPECTIVE','photo-1464822759023-fed622ff2c3b.webp','alps']
];
function postcards(){return `<section class="atl-postcards"><header><small>THE ATLAS COLLECTION / FOUR WAYS OUT</small><h2>Wish you<br>were <em>here.</em></h2><p>Find a place that stays with you.</p></header><div class="atl-postcard-grid">${places.map((p,i)=>`<a class="atl-postcard" href="#/destination/${p[5]}" style="--postcard-angle:${[-4,3,-2,4][i]}deg"><figure><img src="${asset(p[4])}" alt="${p[0]} destination landscape" loading="lazy" decoding="async"><span>${p[1]} ↗</span></figure><div><h3>${p[0]}</h3><small>${p[2]}</small></div><i aria-hidden="true">0${i+1}</i></a>`).join('')}</div></section>`;}
function departures(){return `<section class="atl-departures" data-pin><div class="atl-departure-stage" data-pin-stage><div class="atl-departure-copy"><small>A DIFFERENT KIND OF DEPARTURE BOARD</small><h2>Where will<br>it take <em>you?</em></h2><div class="atl-airport" aria-hidden="true"><b data-atl-code>D</b><b data-atl-code>P</b><b data-atl-code>S</b></div><a href="#/itinerary">Make room for your own route <span>↗</span></a></div><div class="atl-departure-board">${places.map((p,i)=>`<a href="#/destination/${p[5]}" class="atl-departure-row"><span>0${i+1}</span><div><strong>${p[0]}</strong><small>${p[3]}</small></div><b>${p[1]} ↗</b><i aria-hidden="true"></i></a>`).join('')}<div class="atl-departure-preview">${places.map(p=>`<img src="${asset(p[4])}" alt="" loading="lazy" decoding="async">`).join('')}</div></div><div class="atl-board-meter" aria-hidden="true"><i></i></div></div></section>`;}

export function composeHome(root){
  root.querySelector('.motion-word-track')?.remove();
  root.querySelector('.motion-kinetic')?.remove();
  const rail=root.querySelector('.motion-horizontal');if(rail)rail.outerHTML=postcards();
  const stack=root.querySelector('.motion-stack-section');if(stack)stack.outerHTML=departures();
  const tickets=root.querySelector('.travel-object'),japan=root.querySelector('.atlas-japan');
  if(tickets&&japan)japan.after(tickets);
  const banner=root.querySelector('.atlas-editorial-banner');if(banner)banner.classList.add('atl-editorial-end');
}

export function mountBrandMotion(root,engine,{home=false}={}){
  root.dataset.pointerMode='postmark';root.dataset.atlasMotion='true';
  const route=location.hash.replace(/^#\/?/,'').split('/')[0]||'home';
  const recipe=home?'postcards / route globe / tickets / departure board':route==='destination'?'geographic field notes':['flights','results','fare'].includes(route)?'departure control':route==='itinerary'?'journey drafting':route==='account'?'passport archive':['story','journal'].includes(route)?'travel notebook':'destination atlas';
  root.dataset.brandMotionRecipe=recipe;
  let effects=0;const add=(el,paint,options)=>{if(!el)return;effects++;return engine.add(el,paint,options);};
  const inserted=[];
  const progress=document.createElement('div');progress.className='atl-page-route';progress.setAttribute('aria-hidden','true');progress.innerHTML='<i></i><span>✈</span>';document.body.append(progress);inserted.push(progress);
  add(root,(p,reduced)=>{progress.style.setProperty('--route-progress',reduced?1:p);},{start:0,end:1});

  const board=root.querySelector('.atl-departures');
  if(board){
    const pinned=matchMedia('(min-width:701px) and (min-height:741px) and (prefers-reduced-motion:no-preference)');
    const rows=[...board.querySelectorAll('.atl-departure-row')],photos=[...board.querySelectorAll('.atl-departure-preview img')],letters=[...board.querySelectorAll('[data-atl-code]')];let current=-1;
    const effect=add(board,(p,reduced)=>{
      const q=reduced||!pinned.matches?0:p,position=q*3,index=Math.min(3,Math.floor(position+.15));
      board.style.setProperty('--board-p',q);
      rows.forEach((row,i)=>{const local=clamp(position-i+1);row.style.setProperty('--row-trace',local);row.classList.toggle('is-current',i===index);});
      photos.forEach((image,i)=>{const reveal=reduced?1:i===index?1:0;image.style.clipPath=`inset(0 ${100-reveal*100}% 0 0)`;image.style.translate=`${reduced?0:(i-index)*16}px 0`;});
      if(index!==current){current=index;letters.forEach((letter,i)=>letter.textContent=places[index][1][i]);}
      letters.forEach((letter,i)=>letter.style.transform=`perspective(400px) rotateX(${reduced?0:Math.sin((position%1)*Math.PI)*[-6,8,-5][i]}deg)`);
    },{pin:pinned.matches});
    pinned.addEventListener('change',()=>{effect.pin=pinned.matches;engine.refresh();},{signal:engine.signal});
  }
  const postcardGrid=root.querySelector('.atl-postcard-grid');
  if(postcardGrid){const cards=[...postcardGrid.children];add(postcardGrid,(p,reduced)=>cards.forEach((card,i)=>{const t=reduced?1:smooth(segment(p,i*.07,.48+i*.07));card.style.setProperty('--postcard-open',t);card.style.translate=`${(1-t)*(i%2?26:-26)}px ${(1-t)*18}px`;card.style.rotate=`${(1-t)*[-4,3,-2,4][i]}deg`;}));}

  if(!home){
    const heading=root.querySelector('h1');
    if(heading){
      const rule=document.createElement('span');rule.className='atl-heading-flight';rule.setAttribute('aria-hidden','true');rule.innerHTML='<svg viewBox="0 0 440 48"><path d="M2 39C100 39 138 4 218 4S338 39 438 39" fill="none" pathLength="1"/><path class="atl-rule-plane" d="m0-8 3 6 9 2-9 2-3 6-1-6-5-2 5-2Z"/></svg>';heading.after(rule);inserted.push(rule);
      const path=rule.querySelector('path'),plane=rule.querySelector('.atl-rule-plane'),length=path.getTotalLength();
      add(heading.parentElement,(p,reduced)=>{const q=reduced?1:smooth(p),a=path.getPointAtLength(q*length),b=path.getPointAtLength(Math.min(length,q*length+2));rule.style.setProperty('--flight-line',q);plane.setAttribute('transform',`translate(${a.x} ${a.y}) rotate(${Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI})`);});
    }
    // The picture stays visible. Only its map frame and postmark are drawn.
    const imageSet=new Set();
    root.querySelectorAll('.destination-background,.flight-control-photo,.experience-photo,.stay-photo,.journal-cover>div,.essay-hero,.essay-pair,.account-visual,.atlas-guide-image').forEach(frame=>{
      if(imageSet.has(frame)||frame.closest('form'))return;imageSet.add(frame);frame.classList.add('atl-window');
      add(frame,(p,reduced)=>frame.style.setProperty('--atlas-frame',reduced?1:smooth(p)));
    });
    root.querySelectorAll('.day-timeline,.journey-steps,.flight-guide,.account-stats,.journal-notes,.neighbourhoods>div').forEach(group=>{
      group.classList.add('atl-sequence');const entries=[...group.children];
      add(group,(p,reduced)=>entries.forEach((el,i)=>{el.classList.add('atl-sequence-entry');const q=reduced?1:segment(p,i/Math.max(1,entries.length)*.55,.38+i/Math.max(1,entries.length)*.55);el.style.setProperty('--atlas-entry',q);}));
    });
    root.querySelectorAll('.planner-step,.flight-form-wrap,.account-toolbar,.saved-trip,.fare-option,.fare-bundle,.results-top,.journey-summary,.account-local-note').forEach(panel=>{
      panel.classList.add('atl-planning-panel');add(panel,(p,reduced)=>panel.style.setProperty('--atlas-panel',reduced?1:p));
    });
    root.querySelectorAll('.atlas-guide').forEach((card,i)=>{
      card.classList.add('atl-guide-route');const image=card.querySelector('.atlas-guide-image');
      add(card,(p,reduced)=>{const q=reduced?1:smooth(segment(p,.08,.78));card.style.setProperty('--guide-route',q);if(image)image.style.translate=`${reduced?0:(1-q)*(i%2?20:-20)}px 0`;});
    });
    root.querySelectorAll('.flight-row').forEach(row=>{
      row.classList.add('atl-flight-trace');add(row,(p,reduced)=>row.style.setProperty('--flight-trace',reduced?1:smooth(p)));
    });
    root.querySelectorAll('.essay-body>h2,.essay-body>blockquote,.stay-copy>h2,.section-head h2,.account-welcome-copy h1,.planner-hero h1').forEach((title,i)=>{
      title.classList.add('atl-notebook-title');title.style.setProperty('--title-direction',i%2?'right':'left');add(title,(p,reduced)=>title.style.setProperty('--atlas-underline',reduced?1:smooth(p)));
    });
    // Every application route receives a stable progress edge. Fields never move.
    root.querySelectorAll('form').forEach(form=>{form.classList.add('atl-form-edge');add(form,(p,reduced)=>form.style.setProperty('--atlas-panel',reduced?1:p));});
  }
  root.querySelectorAll('.atl-editorial-end,.atlas-intro,.destination-intro,.stay-index,.planner-layout,.account-welcome,.modern-flight-search,.explore-index,.journal-cover').forEach(section=>{
    section.classList.add('atl-coordinate-band');add(section,(p,reduced)=>section.style.setProperty('--atlas-band',reduced?1:p));
  });
  mountPostmark(root,engine,inserted);
  if(!home)mountAtlasApplication(root,engine);
  mountSignatureChoreography(root,engine,{id:5,home});
  root.dataset.brandMotionEffects=String(effects);
  engine.onDispose(()=>{inserted.forEach(el=>el.remove());delete root.dataset.atlasMotion;delete root.dataset.pointerMode;});
}

function mountPostmark(root,engine,inserted){
  const fine=matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
  const seal=document.createElement('div');seal.className='atl-postmark-cursor';seal.setAttribute('aria-hidden','true');seal.innerHTML='<span>TAKE THE DETOUR</span><b>↗</b><i>ATLAS / GO</i>';document.body.append(seal);inserted.push(seal);
  let frame=0,point;const hide=()=>{cancelAnimationFrame(frame);frame=0;point=null;seal.classList.remove('is-active');};
  root.addEventListener('pointermove',e=>{if(!fine.matches||e.pointerType==='touch')return;const target=e.target.closest('.atl-postcard,.atl-window,.atl-departure-row,.atlas-editorial-banner,.atlas-guide');if(!target){hide();return;}point={x:e.clientX,y:e.clientY};seal.classList.add('is-active');if(!frame)frame=requestAnimationFrame(()=>{frame=0;if(!point||document.hidden||!fine.matches)return;seal.style.transform=`translate3d(${point.x+15}px,${point.y-35}px,0) rotate(-12deg)`;});},{passive:true,signal:engine.signal});
  root.addEventListener('pointerleave',hide,{signal:engine.signal});addEventListener('scroll',hide,{passive:true,signal:engine.signal});fine.addEventListener('change',hide,{signal:engine.signal});document.addEventListener('visibilitychange',hide,{signal:engine.signal});
  engine.onDispose(()=>cancelAnimationFrame(frame));
}
