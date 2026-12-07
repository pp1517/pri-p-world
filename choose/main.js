// The chooser at the site root: three ways into the same portfolio.
import '@fontsource/inter/400.css';
import '@fontsource/inter/600.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/space-grotesk/500.css';
import '@fontsource/cormorant-garamond/500-italic.css';
import '@fontsource/syne/700.css';
import './choose.css';

const root = document.documentElement;
root.classList.add('js');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// film grain
const grain = document.querySelector('.grain');
if (grain) {
  const c = document.createElement('canvas'); c.width = c.height = 180;
  const ctx = c.getContext('2d'), img = ctx.createImageData(180, 180);
  for (let i = 0; i < img.data.length; i += 4) { const v = Math.random() * 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
  ctx.putImageData(img, 0, 0);
  grain.style.backgroundImage = `url(${c.toDataURL('image/png')})`;
}

// entrance once the images are in
const imgs = [...document.querySelectorAll('.card img')];
Promise.race([
  Promise.all(imgs.map((im) => (im.complete ? Promise.resolve() : new Promise((r) => { im.onload = im.onerror = r; })))),
  new Promise((r) => setTimeout(r, 1200)),
]).then(() => requestAnimationFrame(() => root.classList.add('in')));

// a short fade before leaving for the chosen world
function go(href) {
  if (reduced) { location.href = href; return; }
  document.body.classList.add('leaving');
  setTimeout(() => { location.href = href; }, 420);
}
document.querySelectorAll('.card').forEach((a) => {
  a.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    go(a.getAttribute('href'));
  });
});
// coming back with the back button restores this page from the cache: show it again
addEventListener('pageshow', () => document.body.classList.remove('leaving'));

// keyboard: 1, 2, 3
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const card = document.querySelector(`.card[data-key="${e.key}"]`);
  if (card) go(card.getAttribute('href'));
});

// cursor ring (mouse only)
const cursor = document.querySelector('.cursor');
let x = innerWidth / 2, y = innerHeight / 2, cx = x, cy = y, has = false;
addEventListener('pointermove', (e) => {
  x = e.clientX; y = e.clientY;
  if (e.pointerType === 'mouse' && !has) { has = true; cx = x; cy = y; document.body.classList.add('has-cursor'); }
}, { passive: true });
document.addEventListener('pointerover', (e) => document.body.classList.toggle('cursor-hover', !!e.target.closest('a, button')));
document.addEventListener('mouseleave', () => document.body.classList.remove('has-cursor'));
document.addEventListener('mouseenter', () => has && document.body.classList.add('has-cursor'));
(function loop() {
  if (has && cursor) { cx += (x - cx) * 0.22; cy += (y - cy) * 0.22; cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0)`; }
  requestAnimationFrame(loop);
})();
