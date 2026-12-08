// Shared page behaviour: word-split headings, scroll reveals, the chapter rail,
// the menu, the custom cursor, film grain and the loader.

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

function splitWords(el) {
  let wi = 0;
  const walk = (node) => {
    for (const child of [...node.childNodes]) {
      if (child.nodeType === 3) {
        const frag = document.createDocumentFragment();
        child.textContent.split(/([ \t\n\r]+)/).forEach((part) => {
          if (!part) return;
          if (/^[ \t\n\r]+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
          const w = document.createElement('span');
          w.className = 'w';
          const i = document.createElement('i');
          i.textContent = part;
          i.style.setProperty('--wi', wi++);
          w.appendChild(i);
          frag.appendChild(w);
        });
        child.replaceWith(frag);
      } else if (child.nodeType === 1 && child.tagName !== 'BR') walk(child);
    }
  };
  walk(el);
}

function grainTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 180;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(180, 180);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.random() * 255;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c.toDataURL('image/png');
}

// ── scroll model ────────────────────────────────────────────────────────────
// s runs from 0 (hero) to N-1 (contact): s = i exactly when chapter i is centred.
export function createStory() {
  const sections = $$('.ch');
  let centers = [], maxScroll = 1;
  const measure = () => {
    const vh = innerHeight;
    maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
    centers = sections.map((s) => s.offsetTop + s.offsetHeight / 2);
    const lo = vh / 2, hi = maxScroll + vh / 2;
    for (let i = 0; i < centers.length; i++) centers[i] = Math.min(Math.max(centers[i], lo), hi);
    for (let i = 1; i < centers.length; i++) centers[i] = Math.max(centers[i], centers[i - 1] + 1);
  };
  measure();
  addEventListener('resize', measure);
  addEventListener('load', measure);
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(document.body);
  document.fonts?.ready.then(measure);

  return {
    count: sections.length,
    sections,
    measure,
    read() {
      const y = scrollY, v = y + innerHeight / 2;
      let s = 0;
      if (v <= centers[0]) s = 0;
      else if (v >= centers[centers.length - 1]) s = centers.length - 1;
      else {
        let i = 0;
        while (i < centers.length - 2 && v >= centers[i + 1]) i++;
        s = i + (v - centers[i]) / (centers[i + 1] - centers[i]);
      }
      return { s, p: Math.min(1, Math.max(0, y / maxScroll)) };
    },
  };
}

// Full screen needs a click, so it is requested from the Enter button and the toggle.
const FS = document.documentElement;
const fsSupported = !!(FS.requestFullscreen || FS.webkitRequestFullscreen) && (document.fullscreenEnabled ?? document.webkitFullscreenEnabled ?? true);
const isFullscreen = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
function enterFullscreen() {
  if (!fsSupported || isFullscreen()) return;
  try {
    const req = FS.requestFullscreen ? FS.requestFullscreen({ navigationUI: 'hide' }) : FS.webkitRequestFullscreen();
    req?.catch?.(() => {});
  } catch (e) { /* not allowed here: carry on in the window */ }
}
function exitFullscreen() { (document.exitFullscreen || document.webkitExitFullscreen)?.call(document)?.catch?.(() => {}); }

export function boot() {
  document.documentElement.classList.add('js');
  const grain = $('.grain');
  if (grain) grain.style.backgroundImage = `url(${grainTexture()})`;

  // split headings into words for the rise-in animation
  $$('.split').forEach(splitWords);

  // stagger siblings that reveal together
  $$('.reveal').forEach((el) => {
    const sib = [...el.parentElement.children].filter((c) => c.classList.contains('reveal'));
    const k = sib.indexOf(el);
    if (k > 0) el.style.setProperty('--d', `${Math.min(k, 6) * 0.07}s`);
  });

  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  const observeAll = () => $$('.reveal, .split').forEach((el) => {
    if (el.closest('.hero')) return;           // the hero animates when the loader lifts
    io.observe(el);
  });

  // menu
  const btn = $('#menu-btn'), menu = $('#menu');
  const setMenu = (open) => {
    menu.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) menu.querySelector('a')?.focus();
  };
  btn?.addEventListener('click', () => setMenu(menu.hidden));
  menu?.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); btn.focus(); } });

  // cursor
  const cursor = $('.cursor');
  const pointer = { x: 0, y: 0, nx: 0, ny: 0, has: false };
  let cx = innerWidth / 2, cy = innerHeight / 2;
  addEventListener('pointermove', (e) => {
    pointer.x = e.clientX; pointer.y = e.clientY;
    pointer.nx = (e.clientX / innerWidth) * 2 - 1;
    pointer.ny = (e.clientY / innerHeight) * 2 - 1;
    if (e.pointerType === 'mouse' && !pointer.has) { pointer.has = true; document.body.classList.add('has-cursor'); cx = e.clientX; cy = e.clientY; }
  }, { passive: true });
  document.addEventListener('mouseleave', () => document.body.classList.remove('has-cursor'));
  document.addEventListener('mouseenter', () => pointer.has && document.body.classList.add('has-cursor'));
  document.addEventListener('pointerover', (e) => {
    document.body.classList.toggle('cursor-hover', !!e.target.closest('a, button'));
  });

  // rail, progress and active nav link
  const railN = $('#rail-n'), railName = $('#rail-name'), railFill = $('#rail-fill'), topFill = $('#progress-top');
  const names = $$('.menu ol a').map((a) => a.textContent.replace(/^\d+/, '').trim());
  const navMap = { 2: '#belle', 3: '#thesis', 4: '#thesis', 5: '#work', 6: '#work', 7: '#work', 8: '#contact' };
  const navLinks = $$('.nav-links a');
  let lastCh = -1;

  // sound + full screen toggles
  const soundBtn = $('#sound-btn'), fsBtn = $('#fs-btn');
  const enterSubs = [], soundSubs = [];
  if (fsBtn && fsSupported) {
    fsBtn.hidden = false;
    fsBtn.addEventListener('click', () => (isFullscreen() ? exitFullscreen() : enterFullscreen()));
    const sync = () => {
      const on = isFullscreen();
      fsBtn.setAttribute('aria-pressed', String(on));
      fsBtn.setAttribute('aria-label', on ? 'Exit full screen' : 'Full screen');
    };
    document.addEventListener('fullscreenchange', sync);
    document.addEventListener('webkitfullscreenchange', sync);
  }
  soundBtn?.addEventListener('click', () => soundSubs.forEach((f) => f()));
  let entered = false;

  const api = {
    pointer,
    story: createStory(),
    onEnter(f) { enterSubs.push(f); },
    onSoundToggle(f) { soundSubs.push(f); },
    setSound(on) {
      if (!soundBtn) return;
      soundBtn.setAttribute('aria-pressed', String(on));
      soundBtn.setAttribute('aria-label', on ? 'Turn sound off' : 'Turn sound on');
    },
    frame(state) {
      // called every frame by the engine with the smoothed story state
      if (cursor && pointer.has) {
        cx += (pointer.x - cx) * 0.22; cy += (pointer.y - cy) * 0.22;
        cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      }
      const ch = Math.min(names.length - 1, Math.round(state.s));
      if (ch !== lastCh) {
        lastCh = ch;
        if (railN) railN.textContent = String(ch).padStart(2, '0');
        if (railName) railName.textContent = names[ch] || '';
        navLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === navMap[ch]));
      }
      const scrolled = scrollY > 60;
      if (scrolled !== api._scrolled) { api._scrolled = scrolled; document.body.classList.toggle('scrolled', scrolled); }
      railFill?.style.setProperty('--p', state.p.toFixed(4));
      topFill?.style.setProperty('--p', state.p.toFixed(4));
    },
    progress(p) { $('#loader-fill')?.parentElement.style.setProperty('--p', p); $('#loader-fill')?.style.setProperty('--p', p); },
    // The scene is ready: show the Enter gate (sound + full screen need a click).
    ready() {
      api.progress(1);
      if (/[?&#]nogate\b/.test(location.search + location.hash)) { api.enter({ sound: false, fullscreen: false }); return; }
      const gate = $('#gate');
      if (!gate) { api.enter({ sound: false, fullscreen: false }); return; }
      gate.hidden = false;
      if (!fsSupported) { const note = $('.gate-note'); if (note) note.textContent = 'Best with sound'; }
      requestAnimationFrame(() => document.body.classList.add('can-enter'));
      const go = (sound) => api.enter({ sound, fullscreen: true });
      $('#gate-enter')?.addEventListener('click', () => go(true), { once: true });
      $('#gate-quiet')?.addEventListener('click', () => go(false), { once: true });
      setTimeout(() => $('#gate-enter')?.focus({ preventScroll: true }), 400);
    },
    enter({ sound, fullscreen }) {
      if (entered) return;
      entered = true;
      if (fullscreen) enterFullscreen();               // still inside the click
      enterSubs.forEach((f) => f({ sound }));
      setTimeout(() => {
        document.body.classList.add('is-ready');
        $$('.hero .reveal, .hero .split').forEach((el, i) => {
          el.style.setProperty('--d', `${0.45 + i * 0.12}s`);
          el.classList.add('is-in');
        });
        observeAll();
      }, reducedMotion ? 0 : 150);
    },
  };
  return api;
}
