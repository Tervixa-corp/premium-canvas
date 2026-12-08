/** ORA's timeline is a watchmaker's bench: radial, measured, tactile.
 * No independent scroll loop, hidden text state, or additional GPU scene. */
import {mountSignatureChoreography} from './signature-choreography.js?v=8cc99919ddb6576f';
const clamp = n => Math.max(0, Math.min(1, n));
const ease = n => { const x = clamp(n); return x * x * (3 - 2 * x); };
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const release = new URL(import.meta.url).search;
const image = name => esc(`./assets/${name}${release}`);
const dial = (className = '') => `<svg class="ora-instrument ${className}" viewBox="0 0 600 600" aria-hidden="true"><g class="ora-index-ticks">${Array.from({length:60}, (_,i) => {
  const a = i * Math.PI / 30, r = i % 5 ? 267 : 252;
  return `<line x1="${300 + Math.sin(a)*r}" y1="${300 - Math.cos(a)*r}" x2="${300 + Math.sin(a)*280}" y2="${300 - Math.cos(a)*280}" class="${i%5?'':'ora-major-tick'}"/>`;
}).join('')}</g><g class="ora-calibration-rings"><circle cx="300" cy="300" r="234"/><circle cx="300" cy="300" r="216"/><circle cx="300" cy="300" r="194" stroke-dasharray="2 15"/></g><path class="ora-calibration-arc" d="M300 66A234 234 0 1 1 66 300" pathLength="1"/><g class="ora-dial-hand"><path d="M300 106V322M286 300H314"/><circle cx="300" cy="300" r="7"/></g><g class="ora-dial-cross"><path d="M283 300H317M300 283V317"/></g></svg>`;
const fragment = source => { const t = document.createElement('template'); t.innerHTML = source; return t.content; };

export function composeHome(root, config = {}) {
  if (!root || root.querySelector('[data-ora-home]')) return;
  root.dataset.pointerMode = 'horology';
  const opening = root.querySelector('.motion-opening');
  const watchTitle = opening?.querySelector('h1.motion-hero-title');
  if (watchTitle) {
    const chapterTitle = document.createElement('h2');
    [...watchTitle.attributes].forEach(attribute => chapterTitle.setAttribute(attribute.name, attribute.value));
    chapterTitle.append(...watchTitle.childNodes);
    watchTitle.replaceWith(chapterTitle);
  }
  // Replace the common sequence completely. Original collection, material,
  // object, journal, consultation and the live exploded watch remain intact.
  root.querySelectorAll('.motion-word-track,.motion-stack-section,.motion-horizontal,.motion-kinetic').forEach(el => el.remove());
  root.prepend(fragment(`<section class="ora-arrival" data-ora-home><div class="ora-arrival-copy"><span class="ora-kicker">ORA ATELIER / COLLECTION 01</span><h1 class="ora-arrival-title">A measure<br>of character<span>.</span></h1><p class="ora-arrival-note">Independent timepieces. Considered objects.<br>A closer relationship with the everyday.</p><a class="ora-link" href="#/collection">Find your perspective <span>↗</span></a></div><figure class="ora-arrival-image"><img src="${image(config.poster || 'campaign-hero-v3.webp')}" alt="An ORA timepiece in sculpted studio light" fetchpriority="high"><div class="ora-arrival-reticle" aria-hidden="true">${dial()}</div><figcaption>ORA / M–38 <span>PROPORTION BEFORE EXCESS.</span></figcaption></figure><span class="ora-arrival-measure" aria-hidden="true">01 — 60 / EVERY DETAIL CONSIDERED</span></section><section class="ora-chapter-index" aria-label="Three perspectives on ORA design"><div class="ora-index-stage" data-pin-stage><div class="ora-index-copy"><span class="ora-kicker">THE ATELIER INDEX</span><h2>Begin with<br>a closer look.</h2><p>Surface. Proportion. Purpose.<br>Three measures of a considered object.</p><div class="ora-index-notes"><a href="#/materials" data-ora-chapter="0"><span>01 / SURFACE</span><strong>Light, held in matter.</strong></a><a href="#/atelier" data-ora-chapter="1"><span>02 / PROPORTION</span><strong>Every line in relation.</strong></a><a href="#/timepieces" data-ora-chapter="2"><span>03 / PURPOSE</span><strong>A place in your day.</strong></a></div></div><div class="ora-index-art">${dial()}<figure><img src="${image('campaign-macro-v3.webp')}" alt="A circular close study of ORA's brushed and polished surfaces" loading="lazy"></figure><span class="ora-dial-coordinate ora-coordinate-top">12 / OBSERVE</span><span class="ora-dial-coordinate ora-coordinate-bottom">06 / CONSIDER</span><span class="ora-index-readout" aria-hidden="true">01 <small>/ 03</small></span></div></div></section>`));
  const material = root.querySelector('.material-editorial');
  const index = root.querySelector('.ora-chapter-index');
  if (material) index.after(material);
  if (opening) (material || index).after(opening);
  const collection = root.querySelector('.collection-section');
  if (collection && opening) opening.after(collection);
  const objects = root.querySelector('.objects-editorial');
  const calibration = fragment(`<section class="ora-calibration" aria-label="A study in balance"><div class="ora-calibration-stage" data-pin-stage><div class="ora-calibration-art">${dial()}<span class="ora-calibration-centre">38<small>MILLIMETRES / MERIDIAN</small></span><span class="ora-spec-tag ora-spec-one">01 / APPLIED INDICES</span><span class="ora-spec-tag ora-spec-two">02 / ARTICULATED FORM</span><span class="ora-spec-tag ora-spec-three">03 / A CONSIDERED PROFILE</span></div><div class="ora-calibration-copy"><span class="ora-kicker">CALIBRATED BY FEELING</span><h2>The whole.<br>In every detail.</h2><p>A circle, reconsidered. Each surface, line and layer finds its balance in relation to the next.</p><a class="ora-link" href="#/atelier">Inside the atelier <span>↗</span></a><span class="ora-calibration-caption">PROPORTION STUDY / NOT A TECHNICAL DRAWING</span></div></div></section>`);
  if (objects) objects.before(calibration); else root.append(calibration);
  root.dataset.oraHomeOrder = 'atelier-arrival,radial-index,material-study,exploded-watch,collection,calibration,objects,journal';
}

export function mountBrandMotion(root, engine, {home = false} = {}) {
  if (!root || !engine) return;
  root.dataset.pointerMode = 'horology';
  root.dataset.oraMotion = 'mounted';
  const effects = new Map();
  const originalStyles = new Map();
  const effect = (el, paint, options = {}) => {
    if (!el) return;
    if (!effects.has(el)) effects.set(el, {paints:[], options});
    effects.get(el).paints.push(paint);
  };
  const set = (el, name, value) => {
    if (!el) return;
    if (!originalStyles.has(el)) originalStyles.set(el, new Map());
    const old = originalStyles.get(el);
    if (!old.has(name)) old.set(name, el.style.getPropertyValue(name));
    el.style.setProperty(name, String(value));
  };
  const each = (selector, fn) => [...root.querySelectorAll(selector)].forEach(fn);
  const decor = (el, type = 'rule') => {
    if (!el) return null;
    el.classList.add('ora-measured-surface');
    let node = [...el.children].find(child => child.classList.contains(`ora-${type}-decoration`));
    if (!node) {
      node = document.createElement('span');
      node.className = `ora-${type}-decoration`;
      node.setAttribute('aria-hidden','true');
      node.innerHTML = type === 'dial' ? dial() : type === 'stamp' ? '<i></i><b>ORA</b><small>CONSIDERED / KEPT</small>' : '<i></i><b>+</b>';
      el.append(node);
    }
    return node;
  };
  const measured = (el, {dial: circular = false, amount = 1} = {}) => {
    if (!el) return;
    const mark = decor(el, circular ? 'dial' : 'rule');
    effect(el, (p, reduced) => {
      const q = reduced ? .62 : ease(p);
      set(mark,'--ora-rule',.18 + .82*q);
      set(mark,'--ora-turn',`${(q-.5)*90*amount}deg`);
    });
  };
  const aperture = (el, selector = 'img', amount = 1) => {
    const img = el?.querySelector(selector); if (!img) return;
    el.classList.add('ora-aperture');
    effect(el, (p, reduced) => {
      const q = reduced ? .5 : ease(p);
      set(img,'--ora-aperture-x',`${((q-.5)*7*amount).toFixed(3)}%`);
      set(img,'--ora-aperture-scale',(1.04 + Math.sin(q*Math.PI)*.035*amount).toFixed(4));
      set(el,'--ora-slit',`${(reduced ? 0 : Math.sin(q*Math.PI)*5*amount).toFixed(3)}%`);
      set(el,'--ora-line-position',`${(15 + q*70).toFixed(3)}%`);
    }, {start:.95,end:.1});
  };
  const cards = (selector, objects = false) => each(selector, (card, i) => {
    const visual = card.querySelector('.card-media,.cart-photo,.order-pieces,.journal-image') || card;
    visual.classList.add(objects ? 'ora-plinth-study' : 'ora-reference-study');
    const ruler = decor(visual, objects ? 'rule' : 'dial');
    effect(card, (p, reduced) => {
      const q = reduced ? .5 : ease(p);
      set(visual,'--ora-object-offset',`${(reduced ? 0 : (q-.5)*(objects ? -12 : 6)).toFixed(3)}px`);
      set(visual,'--ora-object-angle',`${(reduced ? 0 : (q-.5)*(i%2 ? -3 : 3)).toFixed(3)}deg`);
      set(ruler,'--ora-rule',.25 + q*.75);
      set(ruler,'--ora-turn',`${(q-.5)*(objects ? 12 : 45)}deg`);
    });
  });
  const heading = () => each('.page-head,.article-header,.account-entry>div:first-child', el => {
    measured(el, {dial:true,amount:.55});
    const title = el.querySelector('h1');
    if (title) effect(el, (p, reduced) => set(title,'--ora-title-spacing',`${reduced ? -.04 : -.04 + ease(p)*.012}em`));
  });
  const instrument = (section, calibration = false) => {
    if (!section) return;
    let active = -1;
    effect(section,(p,reduced) => {
      const q = reduced ? .48 : ease(p), angle = q * (calibration ? 135 : 240);
      set(section,'--ora-turn',`${angle.toFixed(3)}deg`);
      set(section,'--ora-counter-turn',`${(-angle*.45).toFixed(3)}deg`);
      set(section,'--ora-draw',(.12+.88*q).toFixed(4));
      set(section,'--ora-ring-spread',`${(reduced ? 0 : Math.sin(q*Math.PI)*12).toFixed(3)}px`);
      const next = Math.min(2, Math.floor(q*3));
      if (active !== next) {
        active = next;
        section.querySelectorAll('[data-ora-chapter]').forEach((el,i) => el.classList.toggle('ora-index-current',i===next));
        const readout = section.querySelector('.ora-index-readout');
        if (readout) readout.innerHTML = `0${next+1} <small>/ 03</small>`;
      }
    },{pin:true});
  };
  let recipe;
  if (home) {
    recipe='atelier-radial-material-construction-calibration';
    const arrival=root.querySelector('.ora-arrival');
    if (arrival) effect(arrival,(p,reduced) => {
      const q=reduced ? .35 : ease(p);
      set(arrival,'--ora-arrival-pan',`${(q-.35)*-5}%`);
      set(arrival,'--ora-turn',`${-22+q*46}deg`);
      set(arrival,'--ora-draw',.3+.7*q);
    });
    instrument(root.querySelector('.ora-chapter-index'));
    aperture(root.querySelector('.material-editorial figure'),'img',.85);
    measured(root.querySelector('.material-heading'));
    cards('.collection-section .product-card');
    instrument(root.querySelector('.ora-calibration'),true);
    cards('.objects-editorial .product-card',true);
    each('.journal-section .journal-image',el=>aperture(el,'img',.45));
    measured(root.querySelector('.consultation'));
  } else if (root.querySelector('.confirmation')) {
    recipe='order-keepsake-stamp';
    const receipt=root.querySelector('.confirmation-receipt');
    const stamp=decor(receipt,'stamp');
    effect(receipt,(p,reduced)=>{set(stamp,'--ora-turn',`${reduced ? -12 : -20+ease(p)*16}deg`);set(stamp,'--ora-rule',.4+ease(p)*.6);});
    measured(root.querySelector('.confirmation-icon'),{dial:true});
    measured(root.querySelector('.receipt-top'));
  } else if (root.querySelector('.product-page')) {
    const objects=!!root.querySelector('.breadcrumb a[href="#/objects"]');
    recipe=objects?'object-plinth-and-material-specification':'timepiece-calibre-and-specification';
    const gallery=root.querySelector('.product-main-image');
    measured(gallery,{dial:!objects,amount:.65});
    each('.product-purchase details',el=>measured(el));
    measured(root.querySelector('.finish-selector'));
    aperture(root.querySelector('.product-focus'),'img',.65);
    cards('.related-section .product-card',objects);
  } else if (root.querySelector('.catalogue')) {
    const objects=/^#\/objects(?:$|\?)/.test(location.hash);
    recipe=objects?'object-still-lifes-and-plinths':'collection-reference-dials-and-measures';
    heading(); measured(root.querySelector('.catalogue-bar'));
    cards('.catalogue .product-card',objects);
    aperture(root.querySelector('.object-banner'),'img',.6);
    measured(root.querySelector('.collection-end'));
  } else if (root.querySelector('.materials-page')) {
    recipe='material-slit-and-surface-index';
    heading(); aperture(root.querySelector('.material-lab-image'),'img',1);
    measured(root.querySelector('.material-tabs'));
    each('.material-steps article',(el,i)=>measured(el,{dial:true,amount:(i+1)*.3}));
    root.addEventListener('click',event=>{if(event.target.closest('[data-material]'))engine.refresh();},{signal:engine.signal});
  } else if (root.querySelector('.atelier-hero,.studio-panel')) {
    recipe='atelier-surface-proportion-calibration';
    aperture(root.querySelector('.atelier-hero'),'img',.7);
    measured(root.querySelector('.atelier-statement'),{dial:true,amount:.4});
    measured(root.querySelector('.studio-panel'));
    each('.atelier-principles article',(el,i)=>measured(el,{dial:true,amount:(i+1)*.4}));
    measured(root.querySelector('.consultation'));
  } else if (root.querySelector('.article-page')) {
    recipe='editorial-reading-rule-and-aperture';
    heading(); aperture(root.querySelector('.article-image'),'img',.35);
    measured(root.querySelector('.article-body'));
    each('.article-body>section',el=>measured(el));
    measured(root.querySelector('.article-body blockquote'),{dial:true,amount:.25});
  } else if (root.querySelector('.journal-page')) {
    recipe='journal-contact-sheet-and-editorial-rule';
    heading(); each('.journal-image',(el,i)=>{aperture(el,'img',i%2?.7:.35);measured(el);});
    measured(root.querySelector('.journal-end'),{dial:true,amount:.25});
  } else if (root.querySelector('.services-page')) {
    recipe='care-chronology-and-inspection';
    heading(); each('.service-steps article',(el,i)=>measured(el,{dial:i===0,amount:.4}));
    aperture(root.querySelector('.service-closer'),'img',.6);
    each('.faq details',el=>measured(el));
  } else if (root.querySelector('.appointments-page')) {
    recipe='appointment-time-window-and-stationary-form';
    heading(); aperture(root.querySelector('.appointment-image'),'img',.5);
    measured(root.querySelector('.appointment-form'));
    each('.appointment-form label',el=>measured(el));
  } else if (root.querySelector('.bag-page')) {
    recipe='selection-inventory-and-total-rule';
    heading(); each('.cart-photo',el=>measured(el,{dial:true,amount:.4}));
    measured(root.querySelector('.order-summary'));
    measured(root.querySelector('.empty'),{dial:true,amount:.35});
  } else if (root.querySelector('.checkout-page')) {
    recipe='checkout-stationary-steps-and-precision-rules';
    heading(); measured(root.querySelector('.checkout-progress'));
    each('.checkout-block',el=>measured(el));
    measured(root.querySelector('.order-summary'));
  } else if (root.querySelector('.account-entry')) {
    recipe='collector-entry-and-private-aperture';
    heading(); aperture(root.querySelector('.account-entry-photo'),'img',.65);
    measured(root.querySelector('.account-entry .small-note'));
  } else if (root.querySelector('.account-page')) {
    recipe='collector-register-and-keepsake-rules';
    heading(); measured(root.querySelector('.account-sidebar'));
    each('.account-order,.appointment-card',el=>measured(el));
    cards('.account-content .product-card');
    measured(root.querySelector('.empty'),{dial:true,amount:.3});
  } else {
    // Empty checkout and safe not-found states retain a visible instrument.
    recipe='quiet-empty-state-instrument'; heading();
    measured(root.querySelector('.empty') || root.firstElementChild,{dial:true,amount:.3});
  }
  if (!home) mountInnerCraft(root,engine,{effect,set});
  const pinned=[];
  // The tallest instrument stage needs 620px plus the bounded 110px header.
  const wide=matchMedia('(min-width:761px) and (min-height:741px)');
  const motion=matchMedia('(prefers-reduced-motion:reduce)');
  for (const [el, item] of effects) {
    const registration=engine.add(el,(p,reduced)=>item.paints.forEach(paint=>paint(p,reduced)),
      {...item.options,pin:!!item.options.pin&&wide.matches&&!motion.matches});
    if(item.options.pin&&registration)pinned.push(registration);
  }
  const syncPinning=()=>{
    pinned.forEach(registration=>{registration.pin=wide.matches&&!motion.matches;});
    engine.refresh();
  };
  wide.addEventListener('change',syncPinning,{signal:engine.signal});
  motion.addEventListener('change',syncPinning,{signal:engine.signal});
  root.dataset.brandMotionRecipe=recipe;
  root.dataset.brandMotionEffects=String(effects.size);
  mountHorologyPointer(root,engine);
  mountSignatureChoreography(root,engine,{id:8,home});
  engine.onDispose(()=>{
    for (const [el, props] of originalStyles) for (const [name,value] of props) value ? el.style.setProperty(name,value) : el.style.removeProperty(name);
    root.removeAttribute('data-ora-motion');
  });
  engine.refresh();
}

/** Inner routes get their own photographic/object studies. These never target
 * an input, price, purchase button, live renderer, or a whole clickable card. */
function mountInnerCraft(root,engine,{effect,set}) {
  const owned=[],classed=[];
  const media=matchMedia('(min-width:761px) and (prefers-reduced-motion:no-preference)');
  const mark=(el,name)=>{if(el&&!el.classList.contains(name)){el.classList.add(name);classed.push([el,name]);}return el;};
  const make=source=>{const node=fragment(source).firstElementChild;owned.push(node);return node;};
  const addAfter=(anchor,node)=>{if(anchor)anchor.after(node);return node;};
  const products=window.ORA_DATA?.products||[];
  const product=products.find(p=>p.id===location.hash.split('/')[2]);
  const phase=(p,reduced)=>reduced ? .5 : ease(p);
  const surface=(el,amplitude=1)=>{
    if(!el)return;mark(el,'ora-craft-photo');el.dataset.oraTouch='photo';
    effect(el,(p,reduced)=>{const q=phase(p,reduced),wide=media.matches&&!reduced;
      set(el,'--craft-photo-y',`${wide?(q-.5)*-34*amplitude:0}px`);
      set(el,'--craft-photo-turn',`${wide?(q-.5)*2.8*amplitude:0}deg`);
      set(el,'--craft-light-position',`${q*140-20}%`);
    },{start:.96,end:.06});
  };
  const geometry=(id='meridian',p={})=>{
    if(id==='arc')return `<div class="ora-model-arc"><i class="ora-model-stone"></i><b class="ora-model-clock"><i></i><em></em><span>ORA</span></b><span class="ora-model-plinth"></span></div>`;
    if(id==='form')return `<div class="ora-model-form"><i class="ora-model-bowl"></i><b class="ora-model-lip"></b><em class="ora-model-basin"></em><span class="ora-model-shadow"></span></div>`;
    const tone=/^#[\da-f]{3,8}$/i.test(p.dial||'')?p.dial:'#26352f';
    return `<div class="ora-model-watch ora-model-${esc(id)} ${p.strap==='leather'?'ora-model-leather':''}" style="--model-dial:${esc(tone)}"><i class="ora-model-strap"></i><div class="ora-model-case"><i></i></div><div class="ora-model-dial">${Array.from({length:12},(_,i)=>`<i style="--hour:${i}"></i>`).join('')}<span>ORA<small>${esc(p.name||'MERIDIAN')}</small></span><b class="ora-model-hour"></b><b class="ora-model-minute"></b><em></em></div><div class="ora-model-glass"></div><span class="ora-model-ground"></span></div>`;
  };
  const mountGeometry=(scene)=>{
    const view=scene.querySelector('.ora-study-view');if(!view)return;
    view.dataset.oraTouch='object';
    effect(scene,(p,reduced)=>{const q=phase(p,reduced),wide=media.matches&&!reduced;
      set(view,'--craft-rx',`${wide?43-q*25:12}deg`);
      set(view,'--craft-ry',`${wide?-20+q*31:-7}deg`);
      set(view,'--craft-rz',`${wide?-17+q*25:-7}deg`);
      set(view,'--craft-gap',`${wide?14+Math.sin(q*Math.PI)*45:7}px`);
      set(view,'--craft-orbit',`${wide?q*84:25}deg`);
      set(view,'--craft-photo-y',`${wide?(q-.5)*-28:0}px`);
      set(view,'--craft-light-position',`${q*140-20}%`);
    },{start:.94,end:.04});
  };
  const presentation=(host,compact=false)=>{
    if(!host)return;
    const art=make(`<figure class="ora-presentation-study ${compact?'ora-presentation-compact':''}"><div class="ora-presentation-space" aria-hidden="true"><div class="ora-presentation-box"><i class="ora-box-base"></i><i class="ora-box-liner"></i><i class="ora-box-lid"><b>ORA</b></i><i class="ora-box-ribbon"></i></div></div><figcaption>A considered presentation.<span>ORIGINAL DIGITAL CONCEPT / NO PHYSICAL ORDER</span></figcaption></figure>`);
    host.prepend(art);
    effect(art,(p,reduced)=>{const q=phase(p,reduced),wide=media.matches&&!reduced;
      set(art,'--box-open',wide ? .18+Math.sin(q*Math.PI)*.82 : .25);
      set(art,'--box-turn',`${wide?-20+q*28:-12}deg`);
    });
    return art;
  };
  let recipe='';
  if(root.querySelector('.product-page')&&product){
    recipe=`${product.id}-photographic-specimen-and-dimensional-study`;
    const source=root.querySelector('.product-photo-stage .product-photo');
    const study=make(`<section class="ora-specimen-study"><header><span class="ora-kicker">THE ${esc(product.name.toUpperCase())} STUDY / ${esc(product.ref)}</span><h2>${esc(product.name)}.<br>A closer study.</h2><p>${product.id==='arc'?'A circle, a stone surround and a stable base.':product.id==='form'?'A shallow volume, a softened rim and a patinated surface.':'Follow the relationship between case, dial and crystal.'}</p></header><div class="ora-specimen-layout"><figure class="ora-specimen-portrait"><div class="ora-specimen-mount"></div><figcaption>${esc(product.line)}<span>ORIGINAL PHOTOGRAPHIC CONCEPT</span></figcaption></figure><figure class="ora-study-view"><div class="ora-study-assembly" aria-hidden="true">${geometry(product.id,product)}</div><figcaption>Proportion, layer by layer.<span>ORIGINAL FORM STUDY / NOT A MANUFACTURING DRAWING</span></figcaption></figure></div><dl class="ora-specimen-facts">${product.specs.slice(0,3).map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></section>`);
    if(source)study.querySelector('.ora-specimen-mount').append(source.cloneNode(true));
    root.querySelector('.product-page').append(study);surface(study.querySelector('.ora-specimen-portrait'),.6);mountGeometry(study);
    root.querySelectorAll('.related-section .card-media').forEach(el=>surface(el,.45));
  }else if(root.querySelector('.catalogue')){
    const objects=/^#\/objects/.test(location.hash);recipe=objects?'objects-photographic-plinths':'collection-individual-reference-light';
    root.querySelectorAll('.catalogue .product-card').forEach((card,i)=>{
      const photo=card.querySelector('.card-media');if(!photo)return;mark(photo,'ora-collection-specimen');
      surface(photo,i%2?-.6:.6);
      // Only the photograph/matte moves. The card anchor, heart, price and
      // comparison checkbox keep their original layout and hit targets.
      effect(card,(p,reduced)=>{const q=phase(p,reduced);set(photo,'--craft-shelf',media.matches&&!reduced?(q-.5)*(i%2?-1:1):0);});
    });
    const note=root.querySelector('.collection-end');
    const panel=make(`<section class="ora-collection-context"><figure><img src="${image(objects?'objects-photography-v3.webp':'campaign-macro-v3.webp')}" alt="${objects?'Stone and patinated metal concepts in the ORA collection':'Sculpted steel surfaces and the crown of an ORA watch'}" loading="lazy" decoding="async"></figure><div><span class="ora-kicker">${objects?'BEYOND THE WRIST':'BEYOND THE FIRST IMPRESSION'}</span><h2>${objects?'A place.<br>A purpose.':'Character.<br>In the details.'}</h2><p>${objects?'A clock for a quiet corner. A vessel for a daily gesture. Considered objects give the ordinary a little more presence.':'A reference is a starting point. Consider the relationship between dial, finish and fit, then open a design for its full photographic and interactive study.'}</p><a class="ora-link" href="${objects?'#/journal/objects-that-stay':'#/materials'}">${objects?'Objects that stay':'Explore the material language'} <span>↗</span></a></div></section>`);
    if(note)note.before(panel);surface(panel.querySelector('figure'),.6);
  }else if(root.querySelector('.materials-page')){
    recipe='material-physical-swatch-bench';
    const swatches=[['Steel','Brushed planes. Polished edges.'],['Ceramic','Depth through light and shadow.'],['Stone','A quiet architectural presence.'],['Patina','Character across a softened surface.']];
    const bench=make(`<section class="ora-material-bench"><header><span class="ora-kicker">A CLOSER MATERIAL CONVERSATION</span><h2>Four surfaces.<br>Different expressions.</h2><p>Choose a study to change the material library above.</p></header><div class="ora-swatch-grid">${swatches.map(([name,copy],i)=>`<button type="button" class="ora-swatch-study ora-swatch-${name.toLowerCase()}" data-ora-swatch="${name}" aria-pressed="${i===0}"><span class="ora-swatch-space" aria-hidden="true"><i class="ora-swatch-back"></i><i class="ora-swatch-top"></i><i class="ora-swatch-beam"></i></span><span class="ora-swatch-copy"><strong>${name}</strong><small>${copy}</small></span></button>`).join('')}</div></section>`);
    addAfter(root.querySelector('.material-lab'),bench);
    effect(bench,(p,reduced)=>{const q=phase(p,reduced);bench.querySelectorAll('.ora-swatch-space').forEach((tile,i)=>{
      set(tile,'--swatch-rx',`${media.matches&&!reduced?34-q*18:18}deg`);set(tile,'--swatch-ry',`${media.matches&&!reduced?(q-.5)*(i%2?-22:22):0}deg`);
      set(tile,'--swatch-lift',`${media.matches&&!reduced?Math.sin(q*Math.PI)*[12,22,8,17][i]:0}px`);set(tile,'--craft-light-position',`${q*150-25}%`);
    });});
    const sync=()=>{if(engine.signal.aborted)return;const selected=root.querySelector('[data-material][aria-pressed="true"]')?.dataset.material;bench.querySelectorAll('[data-ora-swatch]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.oraSwatch===selected)));engine.refresh();};
    root.addEventListener('click',event=>{
      const choice=event.target.closest('[data-ora-swatch]');
      if(choice)root.querySelector(`[data-material="${choice.dataset.oraSwatch}"]`)?.click();
      if(choice||event.target.closest('[data-material]'))queueMicrotask(sync);
    },{signal:engine.signal});
    sync();
  }else if(root.querySelector('.atelier-hero')){
    recipe='atelier-whole-and-detail-print-studies';
    const prints=make(`<section class="ora-atelier-prints"><header><span class="ora-kicker">THE WHOLE / THE DETAIL</span><h2>A different distance.<br>The same intention.</h2><p>Move from a complete silhouette to the point where two surfaces meet. The live atelier below lets you explore the object from another angle.</p></header><div class="ora-print-collage"><figure data-ora-touch="print"><img src="${image('campaign-hero-v3.webp')}" alt="The complete ORA timepiece in sculpted studio light" loading="lazy"><figcaption>01 / THE SILHOUETTE</figcaption></figure><figure data-ora-touch="print"><img src="${image('campaign-macro-v3.webp')}" alt="The crown, case and brushed surfaces of the ORA timepiece" loading="lazy"><figcaption>02 / THE MEETING OF SURFACES</figcaption></figure></div></section>`);
    addAfter(root.querySelector('.atelier-statement'),prints);
    effect(prints,(p,reduced)=>{const q=phase(p,reduced);prints.querySelectorAll('figure').forEach((print,i)=>{
      set(print,'--craft-print-y',`${media.matches&&!reduced?(q-.5)*(i?-58:44):0}px`);set(print,'--craft-print-angle',`${media.matches&&!reduced?(q-.5)*(i?5:-4):0}deg`);
    });});
  }else if(root.querySelector('.journal-page')){
    recipe='journal-large-photographic-print-pair';
    root.querySelectorAll('.journal-card').forEach((card,i)=>{
      const photo=card.querySelector('.journal-image');surface(photo,i%2?-.6:.6);mark(photo,'ora-journal-print');
      effect(card,(p,reduced)=>set(photo,'--craft-print-angle',`${media.matches&&!reduced?(phase(p,reduced)-.5)*(i?-3:3):0}deg`));
    });
  }else if(root.querySelector('.article-page')){
    const objects=location.hash.includes('objects-that-stay');recipe=objects?'objects-editorial-still-life':'time-editorial-architectural-study';
    const plate=make(`<figure class="ora-editorial-plate" data-ora-touch="print"><img src="${image(objects?'objects-photography-v3.webp':'campaign-macro-v3.webp')}" alt="${objects?'Arc and Form: original ORA objects for everyday rituals':'The close relationship between ORA case surfaces and the timepiece crown'}" loading="lazy"><figcaption><strong>${objects?'The ordinary. Considered.':'The detail changes the whole.'}</strong><span>${objects?'ARC / FORM / OBJECTS FOR LIVING':'A CLOSE STUDY / SURFACE AND PROPORTION'}</span></figcaption></figure>`);
    const quote=root.querySelector('.article-body blockquote');if(quote)quote.before(plate);
    surface(plate,.6);mark(root.querySelector('.article-image'),'ora-article-spread');
  }else if(root.querySelector('.services-page')){
    recipe='care-fit-and-surface-study';
    const care=make(`<section class="ora-care-study"><figure class="ora-study-view"><div class="ora-study-assembly" aria-hidden="true">${geometry('meridian',products[0])}</div><figcaption>Fit is a relationship.<span>ILLUSTRATIVE PROPORTION STUDY</span></figcaption></figure><div><span class="ora-kicker">MORE THAN A DIAMETER</span><h2>The curve.<br>The balance.<br>The everyday.</h2><p>A lower profile, the fall of a lug and the way a bracelet meets the wrist all influence how a watch feels. Explore the fit guidance below, or make time for a conversation.</p><a class="ora-link" href="#/appointments">Plan a sample appointment <span>↗</span></a></div></section>`);
    addAfter(root.querySelector('.services-page .page-head'),care);mountGeometry(care);
  }else if(root.querySelector('.appointments-page')){
    recipe='private-studio-light-and-stationary-planner';
    const photo=root.querySelector('.appointment-image');surface(photo,.5);mark(photo,'ora-private-studio');
  }else if(root.querySelector('.confirmation')){
    recipe='presentation-and-keepsake-receipt';presentation(root.querySelector('.confirmation-receipt'),true);
  }else if(root.querySelector('.checkout-page')){
    recipe='presentation-review-and-fixed-checkout';presentation(root.querySelector('.order-summary'),true);
  }else if(root.querySelector('.bag-page')){
    recipe='considered-selection-and-presentation';
    const summary=root.querySelector('.order-summary');if(summary)presentation(summary,true);else presentation(root.querySelector('.empty'),true);
    root.querySelectorAll('.cart-photo').forEach(el=>surface(el,.3));
  }else if(root.querySelector('.account-entry')){
    recipe='collector-private-photographic-window';surface(root.querySelector('.account-entry-photo'),.7);mark(root.querySelector('.account-entry-photo'),'ora-collector-window');
  }else if(root.querySelector('.account-page')){
    recipe='collector-object-archive';
    root.querySelectorAll('.order-pieces>a').forEach(el=>surface(el,.35));
    root.querySelectorAll('.account-content .card-media').forEach(el=>surface(el,.4));
    presentation(root.querySelector('.account-content .empty'),true);
  }else if(root.querySelector('.empty')){recipe='open-collection-presentation';presentation(root.querySelector('.empty'),true);}
  if(recipe)root.dataset.oraInnerCraft=recipe;
  media.addEventListener('change',()=>engine.refresh(),{signal:engine.signal});
  engine.onDispose(()=>{owned.forEach(el=>el.remove());classed.forEach(([el,name])=>el.classList.remove(name));root.querySelectorAll('[data-ora-touch]').forEach(el=>delete el.dataset.oraTouch);delete root.dataset.oraInnerCraft;});
  mountCraftPointer(root,engine,set);
}

function mountCraftPointer(root,engine,set){
  const fine=matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
  let frame=0,active=null,point=null;
  const clear=()=>{cancelAnimationFrame(frame);frame=0;point=null;if(active){set(active,'--craft-pointer-rx','0deg');set(active,'--craft-pointer-ry','0deg');}active=null;};
  root.addEventListener('pointermove',event=>{
    if(!fine.matches||event.pointerType!=='mouse'||event.target.closest('button,form,input,select,textarea,[data-watch],[data-story-object]')){clear();return;}
    const next=event.target.closest('[data-ora-touch]');if(!next){clear();return;}if(next!==active)clear();active=next;point={x:event.clientX,y:event.clientY};
    if(!frame)frame=requestAnimationFrame(()=>{frame=0;if(!active?.isConnected||!point||document.hidden||!fine.matches)return;const rect=active.getBoundingClientRect();const x=clamp((point.x-rect.left)/Math.max(1,rect.width))-.5,y=clamp((point.y-rect.top)/Math.max(1,rect.height))-.5;set(active,'--craft-pointer-rx',`${-y*5}deg`);set(active,'--craft-pointer-ry',`${x*7}deg`);});
  },{passive:true,signal:engine.signal});
  root.addEventListener('pointerleave',clear,{signal:engine.signal});addEventListener('scroll',clear,{passive:true,signal:engine.signal});document.addEventListener('visibilitychange',clear,{signal:engine.signal});fine.addEventListener('change',clear,{signal:engine.signal});engine.onDispose(clear);
}

function mountHorologyPointer(root,engine) {
  const fine=matchMedia('(hover:hover) and (pointer:fine)');
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const lens=document.createElement('div');
  lens.className='ora-pointer-lens';
  lens.setAttribute('aria-hidden','true');
  lens.innerHTML='<span class="ora-pointer-ticks"></span><i></i><b>+</b>';
  document.body.append(lens);
  let frame=0, point=null;
  const hide=()=>{point=null;cancelAnimationFrame(frame);frame=0;lens.classList.remove('ora-pointer-visible');};
  const paint=()=>{
    frame=0;if(!point||document.hidden||!root.isConnected||!fine.matches||reduced.matches)return;
    lens.style.transform=`translate3d(${point.x}px,${point.y}px,0)`;
    lens.style.setProperty('--ora-cursor-turn',`${(point.x*.16+point.y*.08).toFixed(2)}deg`);
    lens.classList.add('ora-pointer-visible');
  };
  root.addEventListener('pointermove',event=>{
    if(!fine.matches||reduced.matches||event.pointerType!=='mouse'||event.target.closest('a,button,input,select,textarea,summary,form,[data-watch],[data-story-object]')){hide();return;}
    point={x:event.clientX,y:event.clientY};if(!frame)frame=requestAnimationFrame(paint);
  },{passive:true,signal:engine.signal});
  root.addEventListener('pointerleave',hide,{signal:engine.signal});
  addEventListener('scroll',hide,{passive:true,signal:engine.signal});
  fine.addEventListener('change',hide,{signal:engine.signal});
  reduced.addEventListener('change',hide,{signal:engine.signal});
  document.addEventListener('visibilitychange',hide,{signal:engine.signal});
  engine.onDispose(()=>{cancelAnimationFrame(frame);lens.remove();});
}
