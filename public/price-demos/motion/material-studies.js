const release=new URL(import.meta.url).search;
const copy={
  7:{kind:'wheel',kicker:'VELOCE / ANATOMY OF RESPONSE',title:'Precision.<br>In every layer.',body:'Rubber. Alloy. Rotor. A series of considered relationships, revealed in three dimensions.',link:'./engineering.html',action:'Explore the engineering',labels:['THE WHOLE','SEPARATE THE LAYERS','FOLLOW THE RELATIONSHIP']},
  8:{kind:'mechanism',kicker:'ORA / THE RELATIONSHIP INSIDE',title:'A world.<br>Within a moment.',body:'Follow an original mechanical study from the plate to the bridge. Every part finds its place in the whole.',link:'#/atelier',action:'Inside the atelier',labels:['THE COMPLETE IDEA','PARTS IN CONVERSATION','THE WHOLE AGAIN']},
  9:{kind:'room',kicker:'AETHER / SPACE IN THREE DIMENSIONS',title:'More than<br>a floor plan.',body:'A room, its boundaries and the life within. Scroll to lift the architecture and follow a new perspective.',link:'./residences.html',action:'Explore the residences',labels:['A PLACE TO BELONG','OPEN THE ARCHITECTURE','A DIFFERENT PERSPECTIVE']}
};
const markup=(c,id)=>`<section class="material-study mm-brand-${id}" data-material-study="${c.kind}" aria-label="${c.kicker}"><div class="mm-stage" data-pin-stage><div class="mm-top"><span>${c.kicker}</span><span>SCROLL / EXPLORE THE RELATIONSHIPS</span></div><div class="mm-copy"><small>AN ORIGINAL SPATIAL STUDY</small><h2>${c.title}</h2><p>${c.body}</p><a href="${c.link}">${c.action} <span>↗</span></a></div><div class="mm-art" data-material-art aria-hidden="true"><div class="mm-fallback"><span>${id===7?'VX':id===8?'ORA':'AE'}</span><i></i><i></i><i></i></div></div><div class="mm-bottom"><span>ILLUSTRATIVE DESIGN STUDY / NOT A TECHNICAL SPECIFICATION</span><div>${c.labels.map((s,i)=>`<span data-mm-label="${i}"><b>0${i+1}</b>${s}</span>`).join('')}</div></div><div class="mm-meter" aria-hidden="true"><i></i></div></div></section>`;

/** Route-owned lifecycles share the existing native scroll scheduler. */
export function mountMaterialStudies(root,engine,{id,home}){
  const c=copy[id];if(!c)return;
  if(!document.querySelector('[data-material-study-css]')){const css=document.createElement('link');css.rel='stylesheet';css.href='/price-demos/motion/material-studies.css?v=8cc99919ddb6576f'+release;css.dataset.materialStudyCss='';document.head.append(css);}
  let section=root.querySelector('[data-material-study]');
  if(!section){
    const t=document.createElement('template');t.innerHTML=markup(c,id);section=t.content.firstElementChild;
    if(home){const anchor=root.querySelector(id===7?'[data-vx-telemetry]':id===8?'.ln-ora-mechanics':'.ln-ae-section');if(anchor)anchor.after(section);else root.append(section);}
    else{
      // Existing live studios already have their principal 3D model. Other
      // routes receive an object chapter after their original content, so inputs,
      // saved selections and calculations keep their original coordinates.
      if(root.querySelector('.config-layout,.residence-explorer'))return;
      const closing=root.querySelector('.consultation,.closing,.cta-band,.service-closer');if(closing)closing.before(section);else root.append(section);
    }
  }
  const host=section.querySelector('[data-material-art]');let api,dead=false,started=false,pose=0;
  const media=matchMedia('(min-width:901px) and (min-height:701px) and (prefers-reduced-motion:no-preference)');
  const effect=engine.add(section,(p,reduced)=>{
    pose=reduced?.18:p;section.style.setProperty('--mm-progress',String(p));api?.progress(pose);
    const index=Math.min(2,Math.floor(p*3));section.querySelectorAll('[data-mm-label]').forEach((el,i)=>el.classList.toggle('is-active',i===index));
  },{pin:media.matches,start:.85,end:.05});
  const sync=()=>{effect.pin=media.matches;engine.refresh();};media.addEventListener('change',sync);
  const warm=new IntersectionObserver(async entries=>{
    if(!entries.some(e=>e.isIntersecting)||started)return;started=true;warm.disconnect();
    try{const url=new URL('./material-objects.js?v=8cc99919ddb6576f',import.meta.url);url.search=release;const mod=await import(url.href);if(dead)return;api=mod.createMaterialStudy(host,{kind:c.kind});api.progress(pose);}catch{section.dataset.spatialFallback='true';}
  },{rootMargin:'700px'});warm.observe(section);
  engine.onDispose(()=>{dead=true;warm.disconnect();media.removeEventListener('change',sync);api?.dispose();});
  root.dataset.materialStudy=c.kind;engine.refresh();
}
