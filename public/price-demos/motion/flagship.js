import {directScroll, clamp, segment, smooth} from './scroll-director.js?v=8cc99919ddb6576f';
import {directions, opening, wordStory, stacks, horizontal, kinetic} from './stories.js?v=8cc99919ddb6576f';
import {directPointer} from './pointer-director.js?v=8cc99919ddb6576f';
import {mountMaterialStudies} from './material-studies.js?v=8cc99919ddb6576f';
import {composeReferenceScenes,mountReferenceScenes} from './reference-scenes.js?v=8cc99919ddb6576f';
import {mountKineticNavigation,mountPublicStory,mountStoryTypography,attachStoryOpening} from './site-story.js?v=8cc99919ddb6576f';

const id = Number(location.pathname.match(/\/(?:demo|price-demos)\/([5-9])(?:\/|$)/)?.[1]);
const brandFiles={5:'atlas',6:'auralis',7:'veloce',8:'ora',9:'aether'};
const menuLabels={5:'Explore Aero Atlas',6:'Explore Auralis',7:'Explore Veloce',8:'Explore ORA',9:'Explore AETHER'};
const brandUrl=new URL(`./${brandFiles[id]}-motion.js`,import.meta.url);
brandUrl.search=new URL(import.meta.url).search;
const identity=directions[id]?await import(brandUrl.href):null;
const luxuryUrl=new URL('./luxury-narratives.js?v=8cc99919ddb6576f',import.meta.url);luxuryUrl.search=new URL(import.meta.url).search;
const luxury=id>=8?await import(luxuryUrl.href):null;
const root = document.querySelector('main');
let director, first, menuMounted=false, generation = 0;
const html = source => { const t = document.createElement('template'); t.innerHTML = source; return t.content; };
const replace = (element, source) => { if (element) element.replaceWith(html(source)); };
const isHome = () => id === 5 ? !!root?.querySelector('.atlas-launch') : id === 6 ? !!root?.querySelector('.auralis-arrival') : id === 7 ? !!root?.querySelector('.launch-hero,[data-story-primary]') : id === 9 ? document.body.classList.contains('front') : !location.hash || /^#\/?(?:home)?$/.test(location.hash);
const observe = () => observer.observe(root, {childList: true});
const observer = new MutationObserver(() => { if (root.firstElementChild !== first) boot(); });

function boot() {
  if (!root || !directions[id]) return;
  observer.disconnect(); director?.dispose(); generation++;
  const c = directions[id], home = isHome(); document.body.dataset.motionBrand = id;
  document.body.dataset.motionEdition = 'individual-compositions';
  const header=document.querySelector('body>header');
  if(!menuMounted&&header){
    const nav=[...header.querySelectorAll('nav')];
    const index=document.querySelector('#all-pages');
    if(index)nav.push(index);
    mountKineticNavigation(header,{mode:id<=6?'circle':'gate',nav,label:menuLabels[id]});
    menuMounted=true;
  }
  root.style.setProperty('--motion-nav',`${Math.min(110,Math.round(header?.getBoundingClientRect().height||76))}px`);
  if (home && !root.firstElementChild?.hasAttribute('data-brand-composed')) {
    if (id >= 7) {
      const hero = root.querySelector(id === 7 ? '.launch-hero' : id === 8 ? '.hero' : '.v3-arrival');
      if(id!==7)replace(hero,opening(c,id));
      const intro = root.querySelector(id === 7 ? '.manifesto' : id === 8 ? '.intro-line' : '.v3-manifesto');
      replace(intro, wordStory(c));
      const film = root.querySelector(id === 7 ? '.motion-film' : id === 8 ? '#craft-film' : '.v3-film');
      if (id === 9) {
        film?.remove(); root.querySelector('.v3-collection-intro')?.remove();
        replace(root.querySelector('.v3-collection-stacks'), stacks(c));
      } else replace(film, stacks(c));
      // The complete studio remains on its dedicated page. One GPU context is
      // enough for the home story; do not initialise a second idle car viewer.
      if (id === 7) root.querySelector('.live-section')?.remove();
      const after = root.querySelector(id === 7 ? '.collection-section' : id === 8 ? '.material-editorial' : '.v3-feature');
      if (after) after.insertAdjacentHTML('afterend', horizontal(c));
    } else {
      const hero = root.querySelector(id === 5 ? '.atlas-launch' : '.auralis-arrival');
      hero?.insertAdjacentHTML('afterend', wordStory(c));
      const section = root.querySelector(id === 5 ? '.atlas-edits' : '.auralis-collection');
      replace(section, horizontal(c));
      const last = root.querySelector(id === 5 ? '.atlas-system' : '.auralis-rituals');
      if (last) last.insertAdjacentHTML('beforebegin', stacks(c));
    }
    const outro = root.querySelector(id === 9 ? '.closing' : id === 7 ? '.cabin-scene' : id === 8 ? '.objects-editorial' : id === 6 ? '.auralis-field-notes' : '.atlas-editorial-banner');
    if (outro) outro.insertAdjacentHTML('beforebegin', kinetic(c));
    identity?.composeHome(root,c);
    luxury?.composeLuxury(root,id);
    if(id!==7)composeReferenceScenes(root,id);
    root.querySelectorAll('.motion-horizontal-rail>a').forEach(card=>card.dataset.flowSubject='');
    const intro=root.querySelector({5:'.atlas-launch',6:'.reference-tunnel',7:'.launch-hero',8:'.reference-liquid',9:'.reference-panorama'}[id])||root.firstElementChild;
    if(intro&&!root.querySelector('[data-story-film]')){intro.dataset.txOpening='';attachStoryOpening(intro,brandFiles[id]);}
    root.querySelectorAll('.motion-horizontal-rail>a,.motion-stack,[data-ln-flow],.atlas-system,.auralis-rituals,.collection-section,.material-editorial,.ae-elevation-note').forEach(el=>{el.dataset.txScene='';el.classList.add('tx-continuity');});
    root.firstElementChild?.setAttribute('data-brand-composed',String(id));
  }
  // Inner pages get useful typography emphasis and staggered composition.
  // Existing forms, galleries, account actions and links are left functional.
  if (!home && !identity) {
    root.querySelectorAll('.editorial-intro h2,.split-copy h2,.v3-feature h2,.property-story h2,.article-body blockquote,.essay-body blockquote,.material-heading h2,.design-principles h2').forEach(el => el.dataset.illuminate = '');
    root.querySelectorAll('.journal-grid,.editorial-grid,.experience-grid,.collection-list').forEach(el => el.dataset.cascade = '');
  }
  director = directScroll(root); const current = generation;
  mountPublicStory(root,{director});
  director.onDispose(mountStoryTypography(root));
  const syncHeader=()=>{const height=Math.min(110,Math.round(document.querySelector('header')?.getBoundingClientRect().height||76));if(root.style.getPropertyValue('--motion-nav')!==height+'px')root.style.setProperty('--motion-nav',height+'px');};
  addEventListener('resize',syncHeader,{passive:true,signal:director.signal});
  const blueprint=root.querySelector('.image-plan-story');
  if(blueprint){blueprint.querySelectorAll('svg path,svg circle').forEach(path=>{path.setAttribute('pathLength','1');path.classList.add('draw-line');});director.add(blueprint,p=>blueprint.style.setProperty('--draw',segment(p,.12,.92).toFixed(4)),{pin:true});}
  if (home) {
    const cover = root.querySelector('.motion-opening');
    if (cover && !cover.hasAttribute('data-reference-scrub')) setupOpening(cover, director, current);
  }
  identity?.mountBrandMotion(root,director,{home});
  luxury?.mountLuxury(root,director,{home,id});
  if(id>=7)mountMaterialStudies(root,director,{home,id});
  mountReferenceScenes(root,director,{home,id});
  root.querySelectorAll('[data-cascade]').forEach(grid => [...grid.children].forEach((card, i) => director.add(card, (p, reduced) => {
    const t = reduced ? 1 : smooth(segment(p, 0, .5));
    // No opacity toggling. A visible card never disappears on initialisation.
    card.style.transform = `translate3d(0,${((1-t)*(22+i%3*18)).toFixed(2)}px,0)`;
  })));
  root.querySelectorAll('[data-horizontal-rail]').forEach(rail => rail.addEventListener('focusin', event => {
    if (innerWidth < 700 || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    const card = event.target.closest('.motion-rail-card'); if (!card) return;
    const section = rail.closest('[data-horizontal]'), cards = [...rail.children];
    const bounds = card.getBoundingClientRect(); if (bounds.left >= 0 && bounds.right <= innerWidth) return;
    const p = cards.indexOf(card) / Math.max(1,cards.length-1);
    const stage=section.querySelector('[data-pin-stage]'),offset=parseFloat(getComputedStyle(stage).top)||0;
    scrollTo({top: scrollY + section.getBoundingClientRect().top-offset + p*(section.offsetHeight-stage.offsetHeight), behavior:'auto'});
  }, {signal:director.signal}));
  if(!root.dataset.pointerMode)directPointer(root,director);
  first = root.firstElementChild; observe(); director.refresh();
}

function setupOpening(section, engine, current) {
  const stage = section.querySelector('.motion-stage'), host = section.querySelector('[data-story-object]');
  const title = section.querySelector('.motion-hero-title'), lead = section.querySelector('.motion-hero-lead');
  const steps = [...section.querySelectorAll('[data-motion-step]')];
  let api, progress = 0, chapter = -1, dead = false;
  engine.onDispose(() => { dead = true; api?.dispose?.(); if (typeof api === 'function') api(); });
  engine.add(section, (p, reduced) => {
    progress = reduced ? 0 : p;
    const q = progress, intro = 1 - smooth(segment(q,.08,.18));
    stage.style.setProperty('--motion-p',q.toFixed(4)); stage.style.setProperty('--orbit-turn',`${q*210}deg`);
    stage.style.setProperty('--title-shift', `${q*innerWidth*-.35}px`);
    title.style.opacity = intro.toFixed(4); lead.style.opacity = intro.toFixed(4); lead.inert = intro < .5;
    const index = q < .18 ? 0 : q < .46 ? 1 : q < .73 ? 2 : 3;
    if (index !== chapter) {
      chapter = index;
      steps.forEach((el,i) => { const show = i+1===index && !reduced; el.classList.toggle('is-current',show); el.setAttribute('aria-hidden',String(!show)); el.inert=!show; });
      section.dataset.chapter = String(index);
    }
    steps.forEach((el,i) => {
      if (i+1 !== index) return;
      const start = [.18,.46,.73][i], end=[.46,.73,1][i];
      const entry = 1-smooth(segment(q,start,start+.06)), exit=smooth(segment(q,end-.05,end));
      el.style.transform=`translate3d(0,${(entry*35-exit*20).toFixed(2)}px,0)`;
    });
    api?.progress?.(q);
  }, {pin:true});
  const start = async () => {
    try {
      if (id === 7) { const mod = await import('../7/car-scene.js?v=8cc99919ddb6576f'); if (dead) return; api = await mod.mountCar(host,{scrollDriven:true,signal:engine.signal}); }
      if (id === 8) { const mod = await import('../8/watch3d.js?v=8cc99919ddb6576f'); if (dead) return; api = mod.startWatch(host,{dial:'#25333b',label:'MERIDIAN',story:true}); }
      if (id === 9) { const mod = await import('./spatial-story.js?v=8cc99919ddb6576f'); if (dead) return; api = mod.createSpatialStory(host,{type:'towers'}); }
      if (dead || current !== generation) { api?.dispose?.(); if (typeof api==='function') api(); return; }
      api?.progress?.(progress); engine.refresh();
    } catch {
      if (dead) return;
      host.querySelector('.model-status').textContent='Explore the complete design below.';
      host.classList.add('motion-object-fallback');
    }
  };
  // Car-first Veloce starts immediately. ORA and AETHER deliberately place
  // construction later in their narratives: prepare it as the reader approaches.
  if(section.getBoundingClientRect().top<innerHeight+900)start();
  else {
    const warming=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting)){warming.disconnect();start();}},{rootMargin:'900px'});
    warming.observe(section);engine.onDispose(()=>warming.disconnect());
  }
}

if (root && directions[id]) boot();
addEventListener('pagehide',event=>{if(!event.persisted){director?.dispose();observer.disconnect();}});
