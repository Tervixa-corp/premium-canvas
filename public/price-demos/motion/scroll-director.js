/** Scroll is the timeline. Native scrolling, cached geometry and demand rendering.
 * There is no smooth-scroll replacement, perpetual DOM loop, or late hidden state. */
export const clamp = n => Math.max(0, Math.min(1, n));
export const segment = (p, a, b) => clamp((p - a) / (b - a));
export const smooth = n => { const p = clamp(n); return p * p * (3 - 2 * p); };

export function directScroll(root) {
  const abort = new AbortController(), effects = [], disposers = [], active = new Set(), groups = new Map();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0, stopped = false, measurePending = true, viewport = innerHeight;
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      // A section may coordinate several independent subjects (a contour,
      // caption and material surface). Pause every effect sharing its anchor.
      for (const effect of groups.get(entry.target) || []) {
        effect.near = entry.isIntersecting;
        if (entry.isIntersecting) active.add(effect); else active.delete(effect);
      }
      entry.target.classList.toggle('motion-near', entry.isIntersecting);
    }
    schedule();
  }, {rootMargin: '300px 0px'});

  function add(element, paint, {pin = false, start = .88, end = .28, anchor = null} = {}) {
    if (!element) return;
    const effect = {element, paint, pin, start, end, anchor, origin:0, top: 0, height: 1, travel: 1, last: -2, near: true};
    effects.push(effect); active.add(effect);
    if (!groups.has(element)) { groups.set(element, new Set()); observer.observe(element); }
    groups.get(element).add(effect); measurePending = true;
    return effect;
  }
  function measure() {
    viewport = innerHeight;
    // Finish all layout reads before writing any transform, opacity or progress.
    // Several channels can share a subject: read its geometry only once per batch.
    const positions = new Map(), heights = new Map(), stages = new Map();
    for (const e of effects) {
      const owner = e.anchor || e.element;
      if (!positions.has(owner)) positions.set(owner, owner.getBoundingClientRect().top + scrollY);
      if (!heights.has(e.element)) heights.set(e.element, e.element.offsetHeight);
      e.top = positions.get(owner); e.height = heights.get(e.element);
      let stage;
      if (e.pin) {
        if (!stages.has(e.element)) {
          const node = e.element.querySelector('[data-pin-stage]');
          stages.set(e.element, node ? { top: parseFloat(getComputedStyle(node).top) || 0, height: node.offsetHeight } : null);
        }
        stage = stages.get(e.element);
      }
      // A fixed header can make the first sticky stage's nominal start
      // negative. Start at the first reachable scroll position and still
      // finish as the stage reaches the end of its section.
      const pinStart=e.top-(stage?.top||0);
      e.origin=e.pin?Math.max(0,pinStart):e.top-viewport*e.start;
      e.travel=e.pin?Math.max(1,e.height-(stage?.height||viewport)+Math.min(0,pinStart)):Math.max(1,e.height+viewport*(e.start-e.end));
      e.last = -2;
    }
    measurePending = false;
  }
  function update() {
    frame = 0; if (stopped || document.hidden) return;
    if (measurePending) measure();
    const y = scrollY;
    for (const e of active) {
      const p = reduced.matches ? 1 : clamp((y - e.origin) / e.travel);
      if (Math.abs(p - e.last) < .00005) continue;
      e.last = p; e.paint(p, reduced.matches);
    }
  }
  function schedule() { if (!frame && !stopped && !document.hidden) frame = requestAnimationFrame(update); }
  function resize() { measurePending = true; schedule(); }
  addEventListener('scroll', schedule, {passive: true, signal: abort.signal});
  addEventListener('resize', resize, {passive: true, signal: abort.signal});
  addEventListener('pageshow', resize, {signal: abort.signal});
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(frame); frame = 0; } else resize(); }, {signal: abort.signal});
  reduced.addEventListener('change', resize, {signal: abort.signal});
  const sizing = new ResizeObserver(resize); sizing.observe(root);
  document.fonts.ready.then(() => { if (!stopped) resize(); });
  // Decode the next section before it arrives; the first screen never waits for it.
  const warming = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      entry.target.querySelectorAll('img').forEach(img => { img.decoding = 'async'; img.loading = 'eager'; img.decode?.().catch(() => {}); });
      warming.unobserve(entry.target);
    }
  }, {rootMargin: '1100px 0px'});
  root.querySelectorAll('[data-pin],[data-stack],[data-horizontal],[data-ln-scene],[data-ln-flow]').forEach(el => {
    // The film and its opening manage their own first-frame priority. Don't
    // compete by promoting every tunnel plane or editorial poster at boot.
    if(!el.closest('[data-story-integrated]'))warming.observe(el);
  });

  function words(element, {pin = false} = {}) {
    if (!element || element.dataset.wordsReady) return;
    element.dataset.wordsReady = 'true';
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT), nodes = [], words = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const node of nodes) {
      const fragment = document.createDocumentFragment();
      for (const text of node.textContent.split(/(\s+)/)) {
        if (!text.trim()) fragment.append(document.createTextNode(text));
        else { const span = document.createElement('span'); span.className = 'lit-word'; span.textContent = text; fragment.append(span); words.push(span); }
      }
      node.replaceWith(fragment);
    }
    // First-paint text remains visible; only its emphasis changes with progress.
    add(pin ? element.closest('[data-word-track]') : element, p => {
      words.forEach((word, i) => { const local = segment(p, i / words.length * .76, i / words.length * .76 + .2); word.style.setProperty('--lit', local.toFixed(4)); });
    }, {pin, start: .92, end: .14});
  }
  root.querySelectorAll('[data-illuminate]').forEach(el => words(el, {pin: !!el.closest('[data-word-track]')}));
  root.querySelectorAll('[data-line-draw]').forEach(el => add(el, p => el.style.setProperty('--draw', p.toFixed(4))));
  root.querySelectorAll('[data-kinetic]').forEach(el => {
    const lines = [...el.children];
    add(el, p => lines.forEach((line, i) => line.style.transform = `translate3d(${((p - .5) * (i % 2 ? -1 : 1) * 12).toFixed(3)}%,0,0)`));
  });
  root.querySelectorAll('[data-stack]').forEach(stack => {
    const cards = [...stack.querySelectorAll('[data-stack-card]')];
    cards.forEach((card, i) => {
      card.style.setProperty('--stack-index', i);
      let anchor=card.previousElementSibling;
      if(!anchor?.classList.contains('motion-stack-marker')){anchor=document.createElement('div');anchor.className='motion-stack-marker';anchor.setAttribute('aria-hidden','true');card.before(anchor);}
      const shell = card.querySelector('.stack-surface') || card;
      add(card, (p, reduced) => {
        const t = reduced ? 0 : segment(p, .55, .98);
        shell.style.transform = `translate3d(0,${(-t * 18).toFixed(2)}px,0) scale(${(1 - t * .045).toFixed(4)}) rotateX(${(-t * 3).toFixed(3)}deg)`;
        shell.style.setProperty('--covered', t.toFixed(4));
      }, {start: .82, end: .02, anchor});
    });
  });
  root.querySelectorAll('[data-horizontal]').forEach(section => {
    const rail = section.querySelector('[data-horizontal-rail]'), progress = section.querySelector('[data-horizontal-progress]');
    let distance = 0;
    const sizeRail = () => { distance = Math.max(0, rail.scrollWidth - section.clientWidth); };
    sizeRail(); const railSizing = new ResizeObserver(() => { sizeRail(); resize(); }); railSizing.observe(rail); disposers.push(() => railSizing.disconnect());
    add(section, (p, reduce) => {
      rail.style.transform = reduce || innerWidth < 700 ? 'none' : `translate3d(${(-p * distance).toFixed(2)}px,0,0) skewX(var(--rail-skew,0deg))`;
      if (progress) progress.style.transform = `scaleX(${p})`;
      const cards = [...rail.children];
      for (let i = 0; i < cards.length; i++) {
        const local = clamp(p * (cards.length - 1) - i + 1);
        cards[i].style.setProperty('--rail-turn', `${reduce || innerWidth < 700 ? 0 : (1 - local) * 5}deg`);
      }
    }, {pin: true});
  });
  root.querySelectorAll('[data-counter]').forEach(el => {
    const value = Number(el.dataset.counter), suffix = el.dataset.suffix || '';
    add(el, p => { const text = Math.round(value * smooth(segment(p, 0, .7))).toLocaleString('en-IN') + suffix; if (el.textContent !== text) el.textContent = text; });
  });
  schedule();
  return {add, refresh: resize, schedule, signal: abort.signal, onDispose: fn => disposers.push(fn), dispose() { if (stopped) return; stopped = true; cancelAnimationFrame(frame); abort.abort(); observer.disconnect(); warming.disconnect(); sizing.disconnect(); disposers.forEach(fn => fn()); }};
}
