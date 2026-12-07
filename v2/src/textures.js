import * as THREE from 'three';
import { canvasTex, roundRect, PAL, FONT_HEAD, rand } from './core.js';

const noise = (ctx, w, h, alpha = 0.05, n = 1800, light = '#ffffff', dark = '#000000') => {
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = rand() < 0.5 ? light : dark;
    ctx.globalAlpha = alpha * rand();
    ctx.fillRect(rand() * w, rand() * h, 2 + rand() * 3, 2 + rand() * 3);
  }
  ctx.globalAlpha = 1;
};

export function woodTex(base = '#E6C69C', line = '#C9A272', repeat = [4, 4]) {
  return canvasTex(512, 512, (ctx, w, h) => {
    const rows = 8;
    const rh = h / rows;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * 128 + rand() * 60;
      for (let x = -off; x < w; x += 256) {
        const shade = 0.94 + rand() * 0.1;
        ctx.fillStyle = base;
        ctx.globalAlpha = 1;
        ctx.fillRect(x, r * rh, 256, rh);
        ctx.fillStyle = shade > 1 ? '#ffffff' : '#000000';
        ctx.globalAlpha = Math.abs(1 - shade) * 0.9;
        ctx.fillRect(x, r * rh, 256, rh);
        ctx.globalAlpha = 1;
        ctx.fillStyle = line;
        ctx.fillRect(x, r * rh, 3, rh);
      }
      ctx.fillStyle = line;
      ctx.fillRect(0, r * rh, w, 3);
    }
    noise(ctx, w, h, 0.06, 1400);
  }, { repeat });
}

export function grassTex(repeat = [1, 1]) {
  return canvasTex(512, 512, (ctx, w, h) => {
    const bands = 8;
    for (let i = 0; i < bands; i++) {
      ctx.fillStyle = i % 2 ? '#356A3B' : '#2E5F35';
      ctx.fillRect((i * w) / bands, 0, w / bands, h);
    }
    noise(ctx, w, h, 0.12, 4000, '#5C9A62', '#1C3A20');
  }, { repeat });
}

export function concreteTex(repeat = [4, 4]) {
  return canvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#3B4052';
    ctx.fillRect(0, 0, w, h);
    noise(ctx, w, h, 0.08, 3000, '#8C93AD', '#1E2130');
    ctx.strokeStyle = 'rgba(150,160,200,0.3)';
    ctx.lineWidth = 3;
    for (let i = 0; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(i * w / 2, 0); ctx.lineTo(i * w / 2, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i * h / 2); ctx.lineTo(w, i * h / 2); ctx.stroke();
    }
  }, { repeat });
}

// Big ochre rug: dark brown binding, muted ochre field, a fine double border
// and a quiet woven lattice.
export const RUG = { bind: '#3B2415', field: '#8E5628', line: 'rgba(226,176,112,0.5)', weave: 'rgba(52,30,14,0.26)' };
export function carpetTex(seedColor = RUG.field) {
  return canvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = RUG.bind;
    roundRect(ctx, 0, 0, w, h, 16); ctx.fill();
    ctx.fillStyle = seedColor;
    roundRect(ctx, 16, 16, w - 32, h - 32, 8); ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.rect(74, 74, w - 148, h - 148); ctx.clip();
    ctx.strokeStyle = RUG.weave; ctx.lineWidth = 2;
    for (let k = -h; k < w; k += 40) {
      ctx.beginPath(); ctx.moveTo(k, 0); ctx.lineTo(k + h, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(k + h, 0); ctx.lineTo(k, h); ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = RUG.line; ctx.lineWidth = 3;
    ctx.strokeRect(42, 42, w - 84, h - 84);
    ctx.strokeStyle = 'rgba(52,30,14,0.55)'; ctx.lineWidth = 8;
    ctx.strokeRect(58, 58, w - 116, h - 116);
    noise(ctx, w, h, 0.06, 2600);
  });
}

export function pitchTex() {
  return canvasTex(512, 128, (ctx, w, h) => {
    ctx.fillStyle = '#D9C08A';
    ctx.fillRect(0, 0, w, h);
    noise(ctx, w, h, 0.14, 2500, '#F0DEB4', '#9E8352');
    ctx.fillStyle = '#FBF8EF';
    for (const x of [44, w - 50]) ctx.fillRect(x, 6, 6, h - 12);           // bowling creases
    for (const x of [80, w - 86]) ctx.fillRect(x, 0, 5, h);                 // popping creases
    ctx.fillRect(44, 18, 42, 4); ctx.fillRect(44, h - 22, 42, 4);
    ctx.fillRect(w - 86, 18, 42, 4); ctx.fillRect(w - 86, h - 22, 42, 4);
  });
}

export function blanketTex(base, accent, motif = 'stars') {
  return canvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = accent;
    if (motif === 'stars') {
      for (let i = 0; i < 18; i++) {
        const x = rand() * w, y = rand() * h, r = 6 + rand() * 6;
        ctx.beginPath();
        for (let k = 0; k < 10; k++) {
          const a = (k * Math.PI) / 5 - Math.PI / 2, rr = k % 2 ? r * 0.45 : r;
          ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
        }
        ctx.fill();
      }
    } else if (motif === 'stripes') {
      for (let y = 20; y < h; y += 64) ctx.fillRect(0, y, w, 14);
    } else if (motif === 'atoms') {
      ctx.strokeStyle = accent; ctx.lineWidth = 3;
      for (let i = 0; i < 6; i++) {
        const x = 40 + (i % 3) * 88, y = 60 + Math.floor(i / 3) * 120;
        for (let k = 0; k < 3; k++) {
          ctx.beginPath(); ctx.ellipse(x, y, 30, 11, (k * Math.PI) / 3, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill();
      }
    }
  });
}

export function radiationTex() {
  return canvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#FFD23F';
    ctx.beginPath(); ctx.arc(w / 2, h / 2, w / 2 - 6, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 10; ctx.strokeStyle = '#1C1A24'; ctx.stroke();
    ctx.fillStyle = '#1C1A24';
    ctx.beginPath(); ctx.arc(w / 2, h / 2, 18, 0, Math.PI * 2); ctx.fill();
    for (let k = 0; k < 3; k++) {
      const a0 = -Math.PI / 2 + (k * 2 * Math.PI) / 3 - Math.PI / 6;
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 100, a0, a0 + Math.PI / 3);
      ctx.arc(w / 2, h / 2, 30, a0 + Math.PI / 3, a0, true);
      ctx.closePath(); ctx.fill();
    }
  });
}

export function softDot(color = '#ffffff') {
  return canvasTex(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, color); g.addColorStop(0.35, color + 'aa'); g.addColorStop(1, color + '00');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });
}

// Photo placeholder (until a real photo is dropped in public/photos/).
export function photoPlaceholder(label) {
  return canvasTex(512, 384, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#3A2B55'); g.addColorStop(1, '#1E1830');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(180,150,255,0.14)';
    ctx.beginPath(); ctx.moveTo(0, h); ctx.lineTo(w * 0.35, h * 0.45); ctx.lineTo(w * 0.6, h * 0.75);
    ctx.lineTo(w * 0.75, h * 0.55); ctx.lineTo(w, h); ctx.fill();
    ctx.beginPath(); ctx.arc(w * 0.76, h * 0.26, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#E6DEFF';
    ctx.textAlign = 'center';
    ctx.font = `600 40px ${FONT_HEAD}`;
    ctx.fillText(label, w / 2, h * 0.47);
    ctx.font = `500 24px ${FONT_HEAD}`;
    ctx.fillText('photo coming soon', w / 2, h * 0.47 + 40);
  });
}

export function screenTex(kind) {
  return canvasTex(256, 160, (ctx, w, h) => {
    const bg = { anime: '#2A1F45', yt: '#1F1B2E', cv: '#F8F4E8', tv: '#14122A' }[kind] || '#222';
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (kind === 'anime') {
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = ['#F49AC2', '#9AD0F4', '#F4D19A', '#B59BE8', '#9AF4C9', '#F4A39A'][i];
        roundRect(ctx, 18 + (i % 3) * 76, 22 + Math.floor(i / 3) * 64, 66, 52, 8); ctx.fill();
      }
    } else if (kind === 'yt') {
      for (let i = 0; i < 6; i++) {
        const x = 20 + (i % 3) * 76, y = 22 + Math.floor(i / 3) * 64;
        ctx.fillStyle = '#3B3456'; roundRect(ctx, x, y, 66, 52, 8); ctx.fill();
        ctx.fillStyle = '#F4C2C2';
        ctx.beginPath(); ctx.moveTo(x + 27, y + 16); ctx.lineTo(x + 43, y + 26); ctx.lineTo(x + 27, y + 36); ctx.fill();
      }
    } else if (kind === 'cv') {
      ctx.fillStyle = PAL.ink; ctx.font = `700 34px ${FONT_HEAD}`;
      ctx.fillText('CV', w / 2, 46);
      ctx.fillStyle = '#C9B8EA';
      for (let i = 0; i < 5; i++) ctx.fillRect(40, 78 + i * 14, w - 80 - (i % 2) * 40, 6);
    } else if (kind === 'tv') {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#3D2A7A'); g.addColorStop(1, '#C24D8C');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#FFF4E0'; ctx.font = `700 40px ${FONT_HEAD}`;
      ctx.fillText('SERIES', w / 2, h / 2 - 8);
      ctx.font = `500 18px ${FONT_HEAD}`;
      ctx.fillText('my favourites', w / 2, h / 2 + 26);
    }
  });
}

export function noteTex(title, lines, { bg = '#FFF6D6', accent = PAL.ochre, w = 512, h = 384 } = {}) {
  return canvasTex(w, h, (ctx) => {
    ctx.fillStyle = bg; roundRect(ctx, 0, 0, w, h, 18); ctx.fill();
    ctx.fillStyle = accent; ctx.fillRect(0, 0, w, 10);
    ctx.fillStyle = PAL.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.font = `600 ${Math.round(h * 0.12)}px ${FONT_HEAD}`;
    ctx.fillText(title, 28, 30);
    ctx.font = `500 ${Math.round(h * 0.07)}px ${FONT_HEAD}`;
    lines.forEach((l, i) => ctx.fillText(l, 30, 30 + h * 0.2 + i * h * 0.1));
  });
}

// Dark floor with a glowing neon grid (used as an emissive map).
export function neonGridTex(repeat) {
  return canvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#000000'; ctx.fillRect(0, 0, w, h);
    ctx.shadowBlur = 10;
    for (let i = 0; i <= 4; i++) {
      const c = i % 2 ? '#29E7FF' : '#FF3FD0';
      ctx.strokeStyle = c; ctx.shadowColor = c; ctx.globalAlpha = 0.55; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(i * 64, 0); ctx.lineTo(i * 64, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i * 64); ctx.lineTo(w, i * 64); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }, { repeat });
}

export function labTilesTex(repeat) {
  return canvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#1D2132'; ctx.fillRect(0, 0, w, h);
    noise(ctx, w, h, 0.05, 900, '#5A6390', '#0E1020');
    ctx.strokeStyle = 'rgba(120,140,210,0.28)'; ctx.lineWidth = 2;
    for (let i = 0; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(i * w / 2, 0); ctx.lineTo(i * w / 2, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i * h / 2); ctx.lineTo(w, i * h / 2); ctx.stroke();
    }
  }, { repeat });
}

// Night ground: dark plum-rose with a faint tech grid (also used as a weak emissive map).
export function groundTex() {
  return canvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#2A1D2C'; ctx.fillRect(0, 0, w, h);
    noise(ctx, w, h, 0.08, 2200, '#5A3E55', '#140C16');
    ctx.strokeStyle = 'rgba(170,120,230,0.22)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 1); ctx.lineTo(w, 1); ctx.moveTo(1, 0); ctx.lineTo(1, h); ctx.stroke();
  }, { repeat: [55, 55] });
}

export const TEX = {}; // filled in main once fonts are ready

export function makeSharedTextures() {
  TEX.woodHall = woodTex('#5C4130', '#3A281D', [6, 1.2]);
  TEX.woodChild = woodTex('#66493A', '#432F24', [3, 3]);
  TEX.grass = grassTex([2, 1]);
  TEX.concrete = concreteTex([4, 3.5]);
  TEX.carpet = carpetTex();
  TEX.pitch = pitchTex();
  TEX.radiation = radiationTex();
  TEX.dot = softDot('#ffffff');
  TEX.dotCyan = softDot('#7FE9FF');
  TEX.dotWarm = softDot('#FFD59A');
  TEX.neonGrid = neonGridTex([18 / 4, 14 / 4]);
  TEX.labTiles = labTilesTex([18 / 2, 14 / 2]);
  TEX.ground = groundTex();
  TEX.dotPink = softDot('#FF5FD8');
  TEX.ring = canvasTex(128, 128, (ctx, w, h) => {
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.arc(w / 2, h / 2, w / 2 - 10, 0, Math.PI * 2); ctx.stroke();
  });
  return TEX;
}

export { THREE };
