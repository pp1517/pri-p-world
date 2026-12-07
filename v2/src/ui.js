import { PANELS, NPCS, PHOTOS, ROOMS, SITE } from './content.js';
import { sfx, isMuted, setMuted } from './audio.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const ROOM_COLORS = {
  yard: '#E08FB8', hall: '#E8B57A', childhood: '#6FB2FF', school: '#5FE08A', college: '#4FE3FF', secret: '#7A55D8',
  lab: '#A9B8FF', game: '#FF3FD0',
};

const photoUrls = {};
export const notePhoto = (key, url) => { photoUrls[key] = url; };

function renderBlocks(blocks = []) {
  return blocks.map((b) => {
    if (b.p) return `<p>${esc(b.p)}</p>`;
    if (b.h) return `<h3>${esc(b.h)}</h3>`;
    if (b.list) {
      const tag = b.ordered ? 'ol' : 'ul';
      return `<${tag}>${b.list.map((x) => `<li>${esc(x)}</li>`).join('')}</${tag}>`;
    }
    if (b.links) {
      return `<div class="links${b.big ? ' big' : ''}">${b.links.map((l) =>
        `<a class="btn${l.href.startsWith('mailto:') ? ' alt' : ''}" href="${esc(l.href)}" target="_blank" rel="noopener">${esc(l.label)}</a>`).join('')}</div>`;
    }
    if (b.entries) {
      return b.entries.map((e) => `<div class="entry"><h4>${esc(e.title)}</h4>${e.meta ? `<p class="meta">${esc(e.meta)}</p>` : ''}${
        e.points?.length ? `<ul>${e.points.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</div>`).join('');
    }
    if (b.photo) {
      const url = photoUrls[b.photo];
      const cap = PHOTOS[b.photo]?.caption;
      return `<div class="photo-box">${url ? `<img src="${esc(url)}" alt="${esc(cap || 'Photo')}">`
        : '<div class="empty">Photo coming soon.</div>'}</div>${cap ? `<p style="margin-top:10px">${esc(cap)}</p>` : ''}`;
    }
    if (b.scram) return `<button class="btn scram" data-scram>Press SCRAM (emergency shutdown)</button>`;
    return '';
  }).join('');
}

export function createUI(handlers) {
  const ui = { mode: null };
  const wrap = $('panel-wrap'), panel = $('panel');
  let lastFocus = null;

  // ── panels ──
  ui.openPanel = (id) => {
    const def = PANELS[id];
    if (!def) return;
    lastFocus = document.activeElement;
    panel.className = 'panel ' + (def.style || 'card');
    $('panel-title').textContent = def.title;
    $('panel-url').textContent = def.url || '';
    $('panel-body').innerHTML = renderBlocks(def.blocks);
    $('panel-body').scrollTop = 0;
    $('panel-body').querySelector('[data-scram]')?.addEventListener('click', () => { handlers.onScram?.(); ui.close(); });
    wrap.hidden = false;
    ui.mode = 'panel';
    sfx.open();
    requestAnimationFrame(() => $('panel-close').focus({ preventScroll: true }));
  };
  ui.openHtml = (title, html, style = 'card') => {
    lastFocus = document.activeElement;
    panel.className = 'panel ' + style;
    $('panel-title').textContent = title;
    $('panel-url').textContent = '';
    $('panel-body').innerHTML = html;
    $('panel-body').scrollTop = 0;
    wrap.hidden = false;
    ui.mode = 'panel';
    sfx.open();
    requestAnimationFrame(() => $('panel-close').focus({ preventScroll: true }));
  };
  ui.close = () => {
    if (!ui.mode) return;
    if (ui.mode === 'dialog') stopTyping();
    wrap.hidden = true; $('dialog').hidden = true; $('map-wrap').hidden = true;
    ui.mode = null;
    sfx.close();
    handlers.onClose?.();
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    $('c').focus({ preventScroll: true });
  };
  $('panel-close').addEventListener('click', ui.close);
  wrap.addEventListener('pointerdown', (e) => { if (e.target === wrap) ui.close(); });
  $('map-close').addEventListener('click', ui.close);
  $('map-wrap').addEventListener('pointerdown', (e) => { if (e.target === $('map-wrap')) ui.close(); });

  // ── companion dialog with typewriter ──
  let lines = [], page = 0, typing = null, full = '';
  const textEl = $('dlg-text');
  function stopTyping() { if (typing) { clearInterval(typing); typing = null; } }
  function showLine() {
    stopTyping();
    full = lines[page];
    const t0 = performance.now();
    let shown = 0;
    textEl.textContent = '';
    $('dlg-page').textContent = lines.length > 1 ? `${page + 1} / ${lines.length}` : '';
    $('dlg-next').textContent = page < lines.length - 1 ? 'Next' : 'Close';
    // time-based so a slow frame never stalls the text (~60 characters a second)
    typing = setInterval(() => {
      const n = Math.min(full.length, Math.floor((performance.now() - t0) * 0.06));
      if (n !== shown) {
        if (Math.floor(n / 5) !== Math.floor(shown / 5)) sfx.blip(handlers.npcPitch || 1);
        shown = n;
        textEl.textContent = full.slice(0, n);
      }
      if (n >= full.length) stopTyping();
    }, 30);
  }
  ui.openDialog = (key, portrait) => {
    const n = NPCS[key];
    lines = n.lines; page = 0;
    $('dlg-name').textContent = n.name;
    $('dlg-img').src = portrait || '';
    $('dlg-img').alt = n.name;
    $('dialog').hidden = false;
    ui.mode = 'dialog';
    sfx.open();
    showLine();
    requestAnimationFrame(() => $('dlg-next').focus({ preventScroll: true }));
  };
  ui.dialogNext = () => {
    if (typing) { stopTyping(); textEl.textContent = full; return; }
    if (page < lines.length - 1) { page++; showLine(); } else ui.close();
  };
  $('dlg-next').addEventListener('click', (e) => { e.stopPropagation(); ui.dialogNext(); });
  $('dialog').addEventListener('pointerdown', (e) => { if (e.target.id !== 'dlg-next') ui.dialogNext(); });

  // ── floating prompt ──
  const prompt = $('prompt');
  let promptFor = null;
  ui.showPrompt = (it, x, y, touch) => {
    const verb = it.verbFn ? it.verbFn() : it.verb;
    const key = `${it.id}|${verb}|${it.label}|${touch}`;
    if (promptFor !== key) {
      promptFor = key;
      prompt.innerHTML = `<span class="key">${touch ? 'Tap' : 'E'}</span><span>${esc(verb)}</span><span class="what">${esc(it.label)}</span>`;
      prompt.hidden = false;
      prompt.style.animation = 'none'; void prompt.offsetWidth; prompt.style.animation = '';
    }
    prompt.style.left = x + 'px';
    prompt.style.top = y + 'px';
    prompt.onclick = () => handlers.onPromptClick?.(it);
  };
  ui.hidePrompt = () => { if (!prompt.hidden) { prompt.hidden = true; promptFor = null; } };

  // ── toast ──
  let toastT = 0;
  ui.toast = (msg, ms = 2600) => {
    const t = $('toast');
    t.textContent = msg; t.hidden = false;
    t.style.animation = 'none'; void t.offsetWidth; t.style.animation = '';
    clearTimeout(toastT);
    toastT = setTimeout(() => { t.hidden = true; }, ms);
  };

  // ── HUD ──
  let lastRoom = '';
  ui.setRoom = (id) => {
    if (id === lastRoom) return;
    lastRoom = id;
    $('room-name').textContent = ROOMS[id] || '';
    document.querySelector('#room-pill .dot').style.background = ROOM_COLORS[id] || '#8A62C9';
    const p = $('room-pill'); p.classList.add('bump'); setTimeout(() => p.classList.remove('bump'), 250);
  };
  ui.setCount = (n, total) => { $('count').textContent = n; $('total').textContent = total; };
  ui.setHint = (html) => { const h = $('hint'); h.innerHTML = html; h.classList.remove('gone'); };
  ui.hideHint = () => $('hint').classList.add('gone');

  const sb = $('btn-sound');
  sb.classList.toggle('muted', isMuted());
  sb.addEventListener('click', () => { setMuted(!isMuted()); sb.classList.toggle('muted', isMuted()); sfx.click(); });
  $('btn-help').addEventListener('click', () => ui.openPanel('yard-sign'));
  $('btn-text').addEventListener('click', () => ui.openText());
  $('btn-map').addEventListener('click', () => handlers.onMap?.());

  // ── map ──
  ui.openMap = ({ layout, player, secretFound, discovered }) => {
    const svg = $('map-svg');
    const X0 = -47, X1 = 45, Z0 = -16, Z1 = 28, s = 9;
    const W = (X1 - X0) * s, H = (Z1 - Z0) * s;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const R = (r, id, label, extra = '') => {
      const x = (r.x0 - X0) * s, y = (r.z0 - Z0) * s, w = (r.x1 - r.x0) * s, h = (r.z1 - r.z0) * s;
      const dark = false;
      const shown = id !== 'secret' || secretFound;
      return `<g class="room" data-room="${id}" role="button" tabindex="0" aria-label="${esc(label)}">
        <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${ROOM_COLORS[id]}" fill-opacity="${id === 'yard' ? 0.1 : 0.22}" stroke="${ROOM_COLORS[id]}" stroke-opacity="0.9" stroke-width="2.5"/>
        <text x="${x + w / 2}" y="${y + h / 2}" text-anchor="middle" dominant-baseline="middle">${esc(shown ? label : '?')}</text>${extra}</g>`;
    };
    const yard = { x0: -47, x1: 45, z0: 9.4, z1: 28 };
    const short = { yard: 'Front yard', hall: 'Hall', childhood: 'Childhood', school: 'School', college: 'College', secret: 'Future', lab: 'Physics lab', game: 'Game room' };
    let html = `<rect x="0" y="0" width="${W}" height="${H}" rx="18" fill="#110D1C"/>`;
    html += R(yard, 'yard', short.yard);
    html += R(layout.hall, 'hall', short.hall);
    html += R(layout.childhood, 'childhood', short.childhood);
    html += R(layout.school, 'school', short.school);
    html += R(layout.college, 'college', short.college);
    html += R(layout.secret, 'secret', short.secret);
    html += R(layout.lab, 'lab', short.lab);
    html += R(layout.game, 'game', short.game);
    const px = (player.x - X0) * s, pz = (player.z - Z0) * s;
    html += `<circle cx="${px}" cy="${pz}" r="9" fill="#4FE3FF" stroke="#0D0A15" stroke-width="3"/>`;
    html += `<text x="${px}" y="${pz - 20}" text-anchor="middle" style="font-size:14px">you</text>`;
    html += `<text x="${W - 14}" y="${H - 14}" text-anchor="end" style="font-size:14px;opacity:.7">${discovered.n} of ${discovered.total} found</text>`;
    svg.innerHTML = html;
    svg.querySelectorAll('.room').forEach((g) => {
      const go = () => { const id = g.dataset.room; if (id === 'secret' && !secretFound) { ui.toast('Hmm… how do you get in there?'); return; } ui.close(); handlers.onTravel?.(id); };
      g.addEventListener('click', go);
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    });
    $('map-wrap').hidden = false;
    ui.mode = 'map';
    sfx.open();
    requestAnimationFrame(() => $('map-close').focus({ preventScroll: true }));
  };

  // ── text version: everything in one scrollable panel ──
  ui.openText = () => {
    const sec = (title, ids) => `<h3>${esc(title)}</h3>` + ids.map((id) => {
      const d = PANELS[id]; if (!d) return '';
      if (d.style === 'photo') return '';
      const blocks = d.blocks.filter((b) => !b.scram);
      return `<div class="entry"><h4>${esc(d.title)}</h4>${renderBlocks(blocks)}</div>`;
    }).join('');
    const npc = (k) => `<div class="entry"><h4>${esc(NPCS[k].name)} says</h4>${NPCS[k].lines.map((l) => `<p>“${esc(l)}”</p>`).join('')}</div>`;
    const html = `<p>${esc(SITE.name)} · ${esc(SITE.tagline)}</p>
      <div class="links"><a class="btn" href="${esc(SITE.cvUrl)}" target="_blank" rel="noopener">Open my CV</a><a class="btn alt" href="mailto:${esc(SITE.email)}" target="_blank" rel="noopener">Email me</a></div>
      <p>Email: ${esc(SITE.email)}</p>
      ${sec('The hall', ['hall-welcome', 'hall-research', 'hall-degree', 'hall-sofa'])}${npc('ember')}
      ${sec('Childhood room', ['child-laptop', 'child-bed'])}${npc('sparky')}
      ${sec('School days', ['school-laptop', 'school-shelf', 'school-honours'])}${npc('pitch')}
      ${sec('College · reactor room', ['college-laptop', 'college-console', 'college-shelf-read', 'college-shelf-toread', 'college-tv'])}${npc('ripple')}
      ${sec('Particle physics lab', ['lab-thesis', 'lab-belle2', 'lab-cpv', 'lab-why', 'lab-ehep'])}
      ${sec('Game room', ['game-pc'])}
      ${sec('The future', ['secret-future', 'hall-exit'])}`;
    ui.openHtml('The text version', html, 'card');
  };

  return ui;
}
