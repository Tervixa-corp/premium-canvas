/** One scroll scheduler. Cached geometry; no perpetual DOM animation loop. */
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const hero = document.querySelector('[data-hero]');
const film = document.querySelector('.motion-film');
const pin = film?.querySelector('.motion-pin');
const manifesto = document.querySelector('[data-word-reveal]');
const clamp = n => Math.max(0, Math.min(1, n));
let heroTop = 0, heroHeight = 1, filmTop = 0, filmHeight = 1, filmTravel = 1, wordTop = 0, wordHeight = 1, frame = 0, chapter = -1;
// The original accessible text stays in the DOM. Only its existing text nodes
// are wrapped; headings are never replaced with a hidden entrance state.
const words = [];
if (manifesto) {
  const walker = document.createTreeWalker(manifesto, NodeFilter.SHOW_TEXT);
  const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
  nodes.forEach(node => {
    const fragment = document.createDocumentFragment();
    node.textContent.split(/(\s+)/).forEach(text => {
      if (!text.trim()) fragment.append(document.createTextNode(text));
      else { const word = document.createElement('span'); word.className = 'word'; word.textContent = text; fragment.append(word); words.push(word); }
    }); node.replaceWith(fragment);
  });
}
const chapters = [
  ['01 / PURE FORM','SCULPTED<br>BY FEELING.','A low horizon. Planted shoulders. A silhouette that makes its own kind of statement.'],
  ['02 / ABSOLUTE PRECISION','NOTHING<br>BY CHANCE.','A blade of light. A forged wheel. Technical surfaces that reward a closer look.']
];
function setChapter(n) {
  if (n === chapter || !pin) return;
  chapter = n;
  document.querySelector('#film-label').textContent = chapters[n][0];
  document.querySelector('#film-heading').innerHTML = chapters[n][1];
  document.querySelector('#film-description').textContent = chapters[n][2];
  document.querySelector('#film-count').textContent = `0${n + 1} / 02`;
  pin.querySelectorAll('[data-film]').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.film) === n)));
}
function update() {
  frame = 0; if (reduced.matches || document.hidden) return;
  const y = scrollY, vh = innerHeight;
  if (hero && y < heroTop + heroHeight + vh) {
    const p = clamp((y - heroTop) / heroHeight);
    hero.style.setProperty('--hero-scale', (1 + p * .08).toFixed(4));
    hero.style.setProperty('--hero-y', `${(-p * 42).toFixed(2)}px`);
  }
  if (film && y > filmTop - vh && y < filmTop + filmHeight) {
    const p = clamp((y - filmTop + 76) / filmTravel);
    pin.style.setProperty('--film', p.toFixed(4));
    pin.style.setProperty('--detail', clamp((p - .32) / .36).toFixed(4));
    setChapter(p < .5 ? 0 : 1);
  }
  if (manifesto && y + vh > wordTop && y < wordTop + wordHeight) {
    const p = clamp((y + vh * .82 - wordTop) / (wordHeight + vh * .25));
    words.forEach((word, i) => word.style.setProperty('--word-opacity', String(.3 + .7 * clamp((p - i / words.length * .65) * 4))));
  }
}
function schedule() { if (!frame && !reduced.matches && !document.hidden) frame = requestAnimationFrame(update); }
function measure() {
  if (hero) { heroTop = scrollY + hero.getBoundingClientRect().top; heroHeight = hero.offsetHeight; }
  if (film) { filmTop = scrollY + film.getBoundingClientRect().top; filmHeight = film.offsetHeight; filmTravel = Math.max(1, filmHeight - innerHeight + (innerWidth < 600 ? 66 : 76)); }
  if (manifesto) { wordTop = scrollY + manifesto.getBoundingClientRect().top; wordHeight = manifesto.offsetHeight; }
  schedule();
}
addEventListener('scroll', schedule, {passive:true});
addEventListener('resize', measure, {passive:true});
addEventListener('pageshow', measure);
document.fonts.ready.then(measure);
document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(frame); frame = 0; } else measure(); });
reduced.addEventListener('change', () => { words.forEach(w => w.style.removeProperty('--word-opacity')); measure(); });
pin?.querySelectorAll('[data-film]').forEach(button => button.addEventListener('click', () => {
  const n = Number(button.dataset.film);
  if (reduced.matches) { pin.style.setProperty('--detail', String(n)); pin.style.setProperty('--film', String(n)); setChapter(n); }
  else scrollTo({top:filmTop + filmTravel * (n ? .8 : .12), behavior:'smooth'});
}));
// Warm the next cinematic image near the section, without blocking the cover.
if (film) { const warm = new IntersectionObserver(entries => { if (entries[0].isIntersecting) { film.querySelectorAll('img').forEach(img => { img.loading = 'eager'; img.decode?.().catch(() => {}); }); warm.disconnect(); } }, {rootMargin:'1000px'}); warm.observe(film); setChapter(0); }
measure();
