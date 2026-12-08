/** An original architectural contact sheet that becomes a scroll-driven orbit.
 * Seven photographs, native links and CSS perspective; no WebGL or autoplay. */
const release=new URL(import.meta.url).searchParams.get('v');
const asset=name=>'./assets/'+name+(release?'?v='+encodeURIComponent(release):'');
const escape=value=>String(value??'').replace(/[&<>"']/g,character=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
const clamp=(value,min=0,max=1)=>Math.max(min,Math.min(max,value));
const smooth=value=>{const p=clamp(value);return p*p*(3-2*p);};
const numbered=value=>String(value).padStart(2,'0');

export function orbitalGallery(config) {
  const records=[
    ...(config.rail||[]).map(([eyebrow,title,image,href])=>({eyebrow,title,image,href})),
    ...(config.cards||[]).map(([eyebrow,title,description,image,href,cta])=>({eyebrow,title:cta?.replace(/^Explore\s+/i,'')||title,image,href}))
  ].slice(0,8);
  if(!records.length)return '';
  const count=numbered(records.length),name=escape(config.name||'AETHER');
  return `<section class="orbital-gallery" data-orbital-gallery data-pin aria-labelledby="orbital-gallery-title">
    <div class="orbital-stage" data-pin-stage>
      <div class="orbital-top"><small>${name} / THE RESIDENCE STUDY</small><span>SCROLL TO CHANGE YOUR POINT OF VIEW ↘</span></div>
      <h2 id="orbital-gallery-title" class="orbital-title">A life.<br>In perspective.</h2>
      <div class="orbital-word" aria-hidden="true">PERSPECTIVE</div>
      <div class="orbital-axis" aria-hidden="true"><i></i><span>25° / A NEW OUTLOOK</span></div>
      <div class="orbital-scene" aria-label="Architecture, spaces and residence collections">
        ${records.map((record,index)=>`<a class="orbital-plane" data-orbital-plane data-orbital-index="${index}" data-orbital-label="${escape(record.eyebrow)}" data-orbital-title="${escape(record.title)}" href="${escape(record.href)}" aria-label="${escape(record.title)} — ${escape(record.eyebrow)}">
          <figure><img src="${escape(asset(record.image))}" alt="${escape(record.title)} — ${name} illustrative architecture" loading="lazy" decoding="async"><span class="orbital-image-index" aria-hidden="true">${numbered(index+1)}</span></figure>
          <div class="orbital-plane-caption"><div><small>${escape(record.eyebrow)}</small><h3>${escape(record.title)}</h3></div><span class="orbital-plane-arrow" aria-hidden="true">↗</span></div>
        </a>`).join('')}
      </div>
      <div class="orbital-bottom">
        <div class="orbital-current" aria-hidden="true"><small data-orbital-caption-label>${escape(records[0].eyebrow)}</small><p data-orbital-caption-title>${escape(records[0].title)}</p></div>
        <nav class="orbital-controls" aria-label="Gallery perspectives"><span class="orbital-count"><b data-orbital-count>01</b><i>/</i>${count}</span><button type="button" data-orbital-previous aria-label="Previous perspective">←</button><button type="button" data-orbital-next aria-label="Next perspective">→</button><a href="./residences.html">All residences <span aria-hidden="true">↗</span></a></nav>
      </div>
      <div class="orbital-progress" aria-hidden="true"><i></i></div>
    </div>
  </section>`;
}

export function mountOrbitalGallery(section,engine) {
  if(!section||section.dataset.orbitalMounted)return;
  const stage=section.querySelector('.orbital-stage');
  const cards=[...section.querySelectorAll('[data-orbital-plane]')];
  if(!stage||!cards.length)return;
  section.dataset.orbitalMounted='true';
  const enhanced=matchMedia('(min-width:700px) and (min-height:461px) and (prefers-reduced-motion:no-preference)');
  const label=section.querySelector('[data-orbital-caption-label]'),title=section.querySelector('[data-orbital-caption-title]');
  const count=section.querySelector('[data-orbital-count]'),previous=section.querySelector('[data-orbital-previous]'),next=section.querySelector('[data-orbital-next]');
  let active=-1,enabled=enhanced.matches;
  section.classList.toggle('is-orbital-ready',enabled);
  let width=stage.clientWidth,height=stage.clientHeight;

  function resetPlanes() {
    cards.forEach(card=>{card.style.removeProperty('transform');card.style.removeProperty('opacity');card.style.removeProperty('pointer-events');card.classList.remove('is-in-orbit');});
  }

  function select(index) {
    if(index===active)return;
    active=index;const card=cards[index];
    label.textContent=card.dataset.orbitalLabel;title.textContent=card.dataset.orbitalTitle;count.textContent=numbered(index+1);
    previous.disabled=index===0;next.disabled=index===cards.length-1;
    cards.forEach((item,i)=>item.classList.toggle('is-orbital-current',i===index));
  }
  function paint(progress,reduced) {
    const animate=enabled&&!reduced;
    const position=clamp(progress)*(cards.length-1);
    stage.style.setProperty('--orbital-p',animate?progress:0);
    stage.style.setProperty('--orbital-turn',animate?`${-21+progress*42}deg`:'0deg');
    cards.forEach((card,index)=>{
      if(!animate){card.style.removeProperty('transform');card.style.removeProperty('opacity');card.style.removeProperty('pointer-events');card.classList.remove('is-in-orbit');return;}
      const phase=index-position;
      const near=phase>-1.6&&phase<3.2;
      const x=phase*width*(phase<0?.56:.40);
      const y=Math.sin(phase*.94)*height*.14+(phase<0?phase*height*.08:0);
      const z=clamp(-phase*340,-1500,540);
      const rx=Math.sin(phase*.8)*-6,ry=clamp(-phase*24,-68,68),rz=Math.sin(phase*.9)*5;
      const opacity=phase<0?1-smooth((-phase-.16)/1.36):clamp(1-phase*.16);
      card.style.transform=`translate3d(calc(-50% + ${x.toFixed(2)}px),calc(-50% + ${y.toFixed(2)}px),${z.toFixed(2)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg)`;
      card.style.opacity=near?opacity.toFixed(3):'0';
      // Opacity never removes a destination from keyboard navigation. Focus
      // advances the page timeline to that destination before it is followed.
      card.style.pointerEvents=near&&Math.abs(phase)<1.25?'auto':'none';
      card.classList.toggle('is-in-orbit',near);
    });
    select(animate?Math.round(position):0);
  }
  engine.add(section,paint,{pin:true});

  function goTo(index,behavior) {
    if(!enabled)return;
    const p=clamp(index,0,cards.length-1)/Math.max(1,cards.length-1);
    const top=scrollY+section.getBoundingClientRect().top;
    const offset=parseFloat(getComputedStyle(stage).top)||0;
    const travel=Math.max(1,section.offsetHeight-stage.offsetHeight);
    scrollTo({top:Math.max(0,top-offset+travel*p),behavior});
  }
  previous.addEventListener('click',()=>goTo(active-1,'smooth'),{signal:engine.signal});
  next.addEventListener('click',()=>goTo(active+1,'smooth'),{signal:engine.signal});
  section.addEventListener('focusin',event=>{
    const card=event.target.closest('[data-orbital-plane]');
    if(card&&enabled&&card.matches(':focus-visible'))goTo(Number(card.dataset.orbitalIndex),'instant');
  },{signal:engine.signal});
  const measure=new ResizeObserver(entries=>{
    const rect=entries[0].contentRect;
    if(rect.width===width&&rect.height===height)return;
    width=rect.width;height=rect.height;engine.refresh();
  });
  measure.observe(stage);
  enhanced.addEventListener('change',()=>{
    enabled=enhanced.matches;section.classList.toggle('is-orbital-ready',enabled);
    width=stage.clientWidth;height=stage.clientHeight;
    if(!enabled){resetPlanes();select(0);}
    engine.refresh();
  },{signal:engine.signal});
  select(0);engine.refresh();
  engine.onDispose(()=>{
    measure.disconnect();section.classList.remove('is-orbital-ready');delete section.dataset.orbitalMounted;
    resetPlanes();cards.forEach(card=>card.classList.remove('is-orbital-current'));
  });
}
