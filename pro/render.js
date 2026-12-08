// Renders the page markup at build time (see vite.config.js), so the text is
// real HTML: readable without JavaScript and by search engines.
import {
  PERSON, ABOUT, STATS, BELLE, THESIS, WHY, EXPERIENCE, PROJECTS, PAPERS,
  SKILLS, EDUCATION, HONOURS, BEYOND,
} from './content.js';
import { THEMES, VERSIONS } from './themes.js';

// Keep reactions together on one line: "D⁰ → K⁺K⁻π⁰" never breaks at the arrow.
const esc = (s) => String(s)
  .replace(/ → /g, '\u00A0→\u00A0')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const nn = (i) => String(i).padStart(2, '0');
const lines = (s) => s.split('|').map(esc).join('<br>');
const ext = 'target="_blank" rel="noopener"';

const MARKS = {
  physics: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"><circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="5.2" opacity=".45"/><path d="M12 12c2.6-3 6.4-3.4 9.2-.8"/><path d="M12 12c-1.2 3.4-.4 6.8 1.8 9.3"/><path d="M12 12c-3.4-.6-6.4.6-8.6 3"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/></svg>`,
  temple: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M2.5 6.2c6.2-1.8 12.8-1.8 19 0"/><path d="M5 9.6h14"/><path d="M7.4 6.4V21M16.6 6.4V21"/><path d="M12 6v3.6" stroke-width="1.2"/></svg>`,
  space: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"><circle cx="12" cy="12" r="5"/><ellipse cx="12" cy="12" rx="10.4" ry="3.4" transform="rotate(-22 12 12)"/><circle cx="19.2" cy="5.2" r=".9" fill="currentColor" stroke="none"/></svg>`,
};

const kicker = (t, i, extra = '') =>
  `<p class="kicker reveal"><i class="dot" aria-hidden="true"></i><span class="k-num">${esc(t.prefix)} ${nn(i)}</span><span class="k-sep" aria-hidden="true">—</span><span class="k-name">${esc(t.chapters[i])}</span>${extra}</p>`;

const tags = (list) => `<ul class="tags">${list.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;

function entry(e) {
  return `<article class="entry reveal">
    <header class="entry-head">
      <h3>${esc(e.org)}</h3>
      <p class="entry-meta"><span>${esc(e.role)}</span><span>${esc(e.when)}</span><span>${esc(e.place)}</span></p>
      ${e.lead ? `<p class="entry-lead">${esc(e.lead)}</p>` : ''}
    </header>
    <ul class="points">${e.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
    ${e.note ? `<p class="note">${esc(e.note)}</p>` : ''}
  </article>`;
}

export function renderStory(key, live = ['physics', 'temple', 'space']) {
  const versions = VERSIONS.filter((v) => v.key === 'choose' || live.includes(v.key));
  const t = THEMES[key];
  const ch = t.chapters;
  const total = nn(ch.length - 1);
  const mark = MARKS[key];
  const sections = [];

  // 00 · hero
  const letters = PERSON.short.toUpperCase().split('')
    .map((c, i) => (c === ' ' ? '<span class="sp"> </span>' : `<span style="--i:${i}">${esc(c)}</span>`)).join('');
  sections.push(`<section class="ch hero" id="top" data-ch="0">
    <div class="wrap">
      ${kicker(t, 0)}
      <h1 class="headline split">${lines(t.headline)}</h1>
      <p class="lede reveal">${esc(t.lede)}</p>
    </div>
    <p class="wordmark" aria-hidden="true">${letters}</p>
    <ol class="hero-index">
      <li class="reveal"><a href="#belle"><span class="n">01</span><span><b>Belle II</b><small>Charm decays at SuperKEKB</small></span></a></li>
      <li class="reveal"><a href="#thesis"><span class="n">02</span><span><b>Thesis</b><small>CP violation with a π⁰</small></span></a></li>
      <li class="reveal"><a href="#work"><span class="n">03</span><span><b>Experience</b><small>Detectors &amp; ML at BARC</small></span></a></li>
      <li class="reveal"><a href="#contact"><span class="n">04</span><span><b>Contact</b><small>Email, CV, GitHub</small></span></a></li>
    </ol>
    <a class="scroll-cue" href="#about"><span>${esc(t.cue)}</span><i aria-hidden="true"></i></a>
  </section>`);

  // 01 · about
  sections.push(`<section class="ch about" id="about" data-ch="1">
    <div class="wrap">
      ${kicker(t, 1)}
      <h2 class="statement split">${esc(ABOUT.statement)}</h2>
      <div class="prose">${ABOUT.body.map((p) => `<p class="reveal">${esc(p)}</p>`).join('')}</div>
      <a class="cta reveal" href="${esc(PERSON.cv)}" ${ext}><span>Read my CV</span><i aria-hidden="true">↗</i></a>
      <dl class="stats">${STATS.map((s) => `<div class="stat reveal"><dt>${esc(s.label)}</dt><dd>${esc(s.n)}</dd></div>`).join('')}</dl>
      <ul class="chips reveal" aria-label="Research interests">${PERSON.interests.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
    </div>
  </section>`);

  // 02 · Belle II
  sections.push(`<section class="ch belle" id="belle" data-ch="2">
    <div class="wrap">
      ${kicker(t, 2)}
      <h2 class="split">${esc(t.h2.belle)}</h2>
      <p class="entry-meta reveal"><span>${esc(BELLE.org)}</span><span>${esc(BELLE.role)}</span><span>${esc(BELLE.when)}</span></p>
      <p class="lead reveal">${esc(BELLE.summary)}</p>
      <ul class="points">${BELLE.points.map((p) => `<li class="reveal">${esc(p)}</li>`).join('')}</ul>
      <p class="entry-lead reveal">${esc(BELLE.lead)} · ${esc(BELLE.place)}</p>
      <div class="reveal">${tags(BELLE.tags)}</div>
    </div>
  </section>`);

  // 03 · thesis
  sections.push(`<section class="ch thesis" id="thesis" data-ch="3">
    <div class="wrap">
      ${kicker(t, 3)}
      <p class="eyebrow reveal">${esc(THESIS.kicker)}</p>
      <h2 class="split decay">${esc(THESIS.title)}</h2>
      <div class="prose">${THESIS.body.map((p) => `<p class="reveal">${esc(p)}</p>`).join('')}</div>
      <ol class="status">${THESIS.status.map((s) => {
        const [k, ...rest] = s.split(':');
        return `<li class="reveal"><b>${esc(k)}</b><span>${esc(rest.join(':').trim())}</span></li>`;
      }).join('')}</ol>
    </div>
  </section>`);

  // 04 · why
  sections.push(`<section class="ch why" id="why" data-ch="4">
    <div class="wrap">
      ${kicker(t, 4)}
      <h2 class="split">${esc(t.h2.why)}</h2>
      <div class="prose">${WHY.body.map((p) => `<p class="reveal">${esc(p)}</p>`).join('')}</div>
      <p class="formula reveal"><span class="formula-label">How it is measured</span><code>${esc(WHY.formula)}</code></p>
      <ol class="timeline">${WHY.timeline.map((x) => `<li class="reveal"><b>${esc(x.y)}</b><span>${esc(x.t)}</span></li>`).join('')}</ol>
    </div>
  </section>`);

  // 05 · work
  sections.push(`<section class="ch work" id="work" data-ch="5">
    <div class="wrap wide">
      ${kicker(t, 5)}
      <h2 class="split">${esc(t.h2.work)}</h2>
      <div class="entries">${EXPERIENCE.map(entry).join('')}</div>
      <h3 class="sub reveal">Projects</h3>
      <div class="cards">${PROJECTS.map((p, i) => `<article class="card reveal" style="--i:${i}">
        <p class="card-n">${nn(i + 1)} <span>${esc(p.where)}</span></p>
        <h4>${esc(p.title)}</h4>
        <p>${esc(p.text)}</p>
        ${tags(p.tags)}
      </article>`).join('')}</div>
      <h3 class="sub reveal">Term papers</h3>
      <ol class="papers">${PAPERS.map((p) => `<li class="reveal"><span>${esc(p.t)}</span><em>${esc(p.w)}</em></li>`).join('')}</ol>
    </div>
  </section>`);

  // 06 · toolkit
  sections.push(`<section class="ch toolkit" id="toolkit" data-ch="6">
    <div class="wrap wide">
      ${kicker(t, 6)}
      <h2 class="split">${esc(t.h2.toolkit)}</h2>
      <div class="skills">${SKILLS.map((s) => `<div class="skill reveal"><h3>${esc(s.h)}</h3><ul>${s.items.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>`).join('')}</div>
      <div class="two">
        <div>
          <h3 class="sub reveal">Education</h3>
          <ol class="edu">${EDUCATION.map((e) => `<li class="reveal"><p class="edu-when">${esc(e.when)}</p><h4>${esc(e.where)}</h4><p class="edu-what">${esc(e.what)}</p>${e.detail ? `<p class="edu-detail">${esc(e.detail)}</p>` : ''}</li>`).join('')}</ol>
        </div>
        <div>
          <h3 class="sub reveal">Honours &amp; leadership</h3>
          <ul class="honours">${HONOURS.map((h) => `<li class="reveal"><h4>${esc(h.t)}</h4><p>${esc(h.d)}</p></li>`).join('')}</ul>
        </div>
      </div>
    </div>
  </section>`);

  // 07 · beyond
  sections.push(`<section class="ch beyond" id="beyond" data-ch="7">
    <div class="wrap wide">
      ${kicker(t, 7)}
      <h2 class="split">${esc(t.h2.beyond)}</h2>
      <p class="lead reveal">When I'm not in the lab I'm usually on a cricket pitch, deep in a story-heavy game, or halfway through a thriller.</p>
      <div class="beyond-grid">${BEYOND.map((b) => `<div class="beyond-col reveal"><h3>${esc(b.h)}</h3><ul>${b.items.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>`).join('')}</div>
    </div>
  </section>`);

  // 08 · contact
  sections.push(`<section class="ch contact" id="contact" data-ch="8">
    <div class="wrap">
      ${kicker(t, 8)}
      <h2 class="contact-title split">${esc(t.h2.contact)}</h2>
      <p class="lead reveal">Open to research collaborations, internships and conversations about detectors, data or the matter–antimatter puzzle.</p>
      <a class="email reveal" href="mailto:${esc(PERSON.email)}">${esc(PERSON.email)}</a>
      <div class="actions reveal">
        <a class="btn primary" href="${esc(PERSON.cv)}" ${ext}>Download CV <i aria-hidden="true">↗</i></a>
        <a class="btn" href="${esc(PERSON.github)}" ${ext}>GitHub <i aria-hidden="true">↗</i></a>
        <a class="btn" href="mailto:${esc(PERSON.email)}">Email <i aria-hidden="true">→</i></a>
      </div>
      <p class="closing reveal">${esc(t.closing)}</p>
    </div>
    <footer class="foot">
      <p>© 2026 ${esc(PERSON.name)} · ${esc(PERSON.location)}</p>
      <p class="versions"><span>Other versions</span>${versions.filter((v) => v.key !== key).map((v) => `<a href="${v.href}">${esc(v.label)}</a>`).join('')}</p>
    </footer>
  </section>`);

  const menuItems = ch.map((name, i) => {
    const id = ['top', 'about', 'belle', 'thesis', 'why', 'work', 'toolkit', 'beyond', 'contact'][i];
    return `<li><a href="#${id}"><span class="n">${nn(i)}</span>${esc(name)}</a></li>`;
  }).join('');

  return `
<div class="loader" id="loader" role="status" aria-label="Loading">
  <div class="loader-inner">
    <span class="loader-mark">${mark}</span>
    <span class="loader-name">${esc(PERSON.name)}</span>
    <span class="loader-bar"><i id="loader-fill"></i></span>
    <div class="gate" id="gate" hidden>
      <button class="gate-enter" id="gate-enter" type="button"><span>Enter</span><i aria-hidden="true">→</i></button>
      <p class="gate-note">${esc(t.gateNote)}</p>
      <button class="gate-quiet" id="gate-quiet" type="button">Enter without sound</button>
    </div>
  </div>
</div>
<canvas id="gl" aria-hidden="true"></canvas>
<div class="scrim" aria-hidden="true"></div>
<div class="grain" aria-hidden="true"></div>
<div class="cursor" aria-hidden="true"><i></i></div>
<header class="nav">
  <a class="brand" href="#top" aria-label="${esc(PERSON.name)}, back to top">
    <span class="brand-mark">${mark}</span>
    <span class="brand-text"><b>${esc(PERSON.name)}</b><small>${esc(t.brandSub)}</small></span>
  </a>
  <nav class="nav-links" aria-label="Sections">
    <a href="#belle">Research</a><a href="#thesis">Thesis</a><a href="#work">Experience</a><a href="#contact">Contact</a>
  </nav>
  <a class="nav-cv" href="${esc(PERSON.cv)}" ${ext}>CV <i aria-hidden="true">↗</i></a>
  <button class="icon-btn" id="sound-btn" type="button" aria-pressed="false" aria-label="Turn sound on" title="Sound"><span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span></button>
  <button class="icon-btn" id="fs-btn" type="button" aria-pressed="false" aria-label="Full screen" title="Full screen" hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path class="fs-open" d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/><path class="fs-close" d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg></button>
  <button class="menu-btn" id="menu-btn" type="button" aria-expanded="false" aria-controls="menu" aria-label="Open menu"><span></span><span></span></button>
</header>
<div class="menu" id="menu" hidden>
  <nav aria-label="Chapters"><ol>${menuItems}</ol></nav>
  <div class="menu-foot">
    <a href="mailto:${esc(PERSON.email)}">${esc(PERSON.email)}</a>
    <a href="${esc(PERSON.cv)}" ${ext}>CV ↗</a>
    <a href="${esc(PERSON.github)}" ${ext}>GitHub ↗</a>
  </div>
  <div class="menu-versions"><span>Versions</span>${versions.map((v) => `<a href="${v.href}"${v.key === key ? ' aria-current="page"' : ''}>${esc(v.label)}</a>`).join('')}</div>
</div>
<aside class="rail" aria-hidden="true">
  <span class="rail-n" id="rail-n">00</span>
  <span class="rail-line"><i id="rail-fill"></i></span>
  <span class="rail-total">${total}</span>
  <span class="rail-name" id="rail-name">${esc(ch[0])}</span>
</aside>
<div class="progress-top" aria-hidden="true"><i id="progress-top"></i></div>
<p class="deco" aria-hidden="true"><span>${esc(t.deco)}</span>${t.decoSmall ? `<small>${esc(t.decoSmall)}</small>` : ''}</p>
<main id="story">
${sections.join('\n')}
</main>`;
}

export function renderHead(key) {
  const t = THEMES[key];
  return { title: t.docTitle, description: t.description, themeColor: t.themeColor };
}
