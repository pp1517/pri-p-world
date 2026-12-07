import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import {
  world, PAL, box, cyl, sphere, cone, plane, group, lambert, basic, glow,
  colliderFrom, addCollider, rand, pick, onUpdate, signTex, canvasTex,
} from './core.js';
import { TEX, photoPlaceholder, screenTex } from './textures.js';
import { PHOTOS } from './content.js';

const EGG = PAL.egg;
const leg = (g, x, z, h, r = 0.035, color = PAL.eggShade) => cyl(g, r, r * 0.8, h, color, { x, z, bottom: 0, seg: 10 });

// Furniture is modelled facing +z (towards the camera). `ry` turns it.
export function bed(parent, { x, z, ry = 0, w = 1.7, L = 2.6, blanket }) {
  const g = group(parent, { x, z, ry });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) leg(g, sx * (w / 2 - 0.12), sz * (L / 2 - 0.12), 0.16, 0.05);
  box(g, w, 0.3, L, EGG, { bottom: 0.14, r: 0.06 });
  box(g, w - 0.1, 0.24, L - 0.16, '#FFFDF7', { bottom: 0.42, r: 0.1 });
  const bmat = blanket ? lambert('#ffffff', { map: blanket }) : lambert(PAL.ochre);
  box(g, w + 0.04, 0.1, L * 0.62, null, { mat: bmat, bottom: 0.6, z: L * 0.19, r: 0.04 });
  box(g, w * 0.62, 0.16, 0.42, '#FFFFFF', { bottom: 0.64, z: -L / 2 + 0.38, r: 0.08 });
  box(g, w + 0.06, 1.15, 0.14, EGG, { bottom: 0.1, z: -L / 2 + 0.02, r: 0.06 });
  colliderFrom(g, 0.02);
  return g;
}

export function floorLamp(parent, { x, z, color = '#FFC98A', intensity = 14, distance = 8.5 }) {
  const g = group(parent, { x, z });
  cyl(g, 0.24, 0.26, 0.05, EGG, { bottom: 0 });
  cyl(g, 0.03, 0.03, 1.5, PAL.eggShade, { bottom: 0.05, seg: 10 });
  const shadeMat = lambert(EGG, { side: THREE.DoubleSide, emissive: '#5a4020', emissiveIntensity: 0.0 });
  const shade = cyl(g, 0.2, 0.33, 0.38, null, { mat: shadeMat, bottom: 1.42, open: true, seg: 24 });
  shade.userData.dynamic = true;
  const bulbMat = lambert('#000000', { emissive: color, emissiveIntensity: 1.4 });
  const bulb = sphere(g, 0.09, null, { mat: bulbMat, y: 1.5, cast: false, seg: 12 });
  bulb.userData.dynamic = true;
  const light = new THREE.PointLight(color, intensity, distance, 1.6);
  light.position.set(0, 1.45, 0);
  g.add(light);
  const lamp = {
    on: true, light, bulbMat, base: intensity, group: g,
    toggle() {
      this.on = !this.on;
      light.intensity = this.on ? intensity : 0;
      bulbMat.emissiveIntensity = this.on ? 1.4 : 0.05;
    },
  };
  world.lamps.push(lamp);
  colliderFrom(g, 0.02);
  return lamp;
}

export function desk(parent, { x, z, ry = 0, w = 1.6, screen = 'cv' }) {
  const g = group(parent, { x, z, ry });
  box(g, w, 0.08, 0.8, EGG, { bottom: 0.74, r: 0.03 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, 0.07, 0.74, 0.07, PAL.eggShade, { x: sx * (w / 2 - 0.08), z: sz * 0.32, bottom: 0 });
  box(g, w * 0.36, 0.22, 0.7, EGG, { x: w * 0.28, bottom: 0.5, r: 0.03 });
  sphere(g, 0.03, PAL.ochre, { x: w * 0.28, y: 0.61, z: 0.36, seg: 8 });
  // laptop
  const lap = group(g, { x: -0.1, y: 0.82, z: 0.02 });
  box(lap, 0.56, 0.03, 0.38, PAL.metal, { bottom: 0, r: 0.012 });
  const hinge = group(lap, { z: -0.18, y: 0.03, rx: -0.22 });
  box(hinge, 0.56, 0.36, 0.025, PAL.metal, { bottom: 0, r: 0.01 });
  const scr = plane(hinge, 0.5, 0.31, basic('#ffffff', { map: screenTex(screen) }), { stand: true, y: 0.185, z: 0.014, receive: false });
  scr.userData.dynamic = true;
  // chair
  const ch = group(g, { z: 0.62, ry: Math.PI });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) leg(ch, sx * 0.2, sz * 0.2, 0.44, 0.025);
  box(ch, 0.52, 0.07, 0.5, EGG, { bottom: 0.44, r: 0.03 });
  box(ch, 0.52, 0.56, 0.07, EGG, { bottom: 0.48, z: -0.24, r: 0.03 });
  box(ch, 0.42, 0.06, 0.42, PAL.ochre, { bottom: 0.51, r: 0.03 });
  colliderFrom(g, 0.0);
  return g;
}

// Wall mirror with a real reflection (only the one in your current room is live).
export function mirror(parent, { x, z, ry = 0, room, w = 1.0, h = 1.9, bottom = 0.25 }) {
  const g = group(parent, { x, z, ry });
  box(g, w + 0.2, h + 0.2, 0.1, EGG, { bottom: bottom - 0.1, r: 0.05 });
  const fallbackMat = new THREE.MeshLambertMaterial({ color: '#C9D6E6', emissive: '#7F93B5', emissiveIntensity: 0.25 });
  const fb = plane(g, w, h, fallbackMat, { stand: true, y: bottom + h / 2, z: 0.056 });
  fb.userData.dynamic = true;
  const isMobile = matchMedia('(pointer: coarse)').matches;
  const pr = Math.min(window.devicePixelRatio || 1, 1.5);
  const ref = new Reflector(new THREE.PlaneGeometry(w, h), {
    clipBias: 0.003,
    textureWidth: Math.round((isMobile ? 256 : 420) * pr),
    textureHeight: Math.round((isMobile ? 256 : 420) * pr * (h / w)),
    color: 0xAFC3E6,
    multisample: isMobile ? 0 : 4,
  });
  ref.position.set(0, bottom + h / 2, 0.06);
  ref.visible = false;
  g.add(ref);
  // diagonal glints so it reads as glass
  const shine = canvasTex(128, 256, (ctx, cw, ch) => {
    ctx.fillStyle = 'rgba(255,255,255,0.0)'; ctx.fillRect(0, 0, cw, ch);
    ctx.fillStyle = 'rgba(255,255,255,0.32)';
    ctx.beginPath(); ctx.moveTo(18, ch); ctx.lineTo(48, ch); ctx.lineTo(128, ch * 0.42); ctx.lineTo(128, ch * 0.28); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath(); ctx.moveTo(62, ch); ctx.lineTo(74, ch); ctx.lineTo(128, ch * 0.66); ctx.lineTo(128, ch * 0.6); ctx.fill();
  });
  const gl = plane(g, w, h, new THREE.MeshBasicMaterial({ map: shine, transparent: true, depthWrite: false }), { stand: true, y: bottom + h / 2, z: 0.07, cast: false, receive: false });
  gl.userData.dynamic = true;
  gl.renderOrder = 2;
  world.mirrors.push({ room, ref, fb });
  return g;
}

// Photo frame on a wall; loads photos/<room>.jpg and falls back to a placeholder.
export function photoFrame(parent, { x, y = 1.75, z, ry = 0, key, label, w = 1.25, h = 0.95 }) {
  const g = group(parent, { x, y, z, ry });
  box(g, w, h, 0.07, EGG, { r: 0.03 });
  box(g, w - 0.12, h - 0.12, 0.02, '#D8CBB0', { z: 0.03 });
  const mat = new THREE.MeshLambertMaterial({ color: '#ffffff', map: photoPlaceholder(label) });
  const p = plane(g, w - 0.2, h - 0.2, mat, { stand: true, z: 0.045 });
  p.userData.dynamic = true;
  const src = PHOTOS[key]?.src;
  if (src) {
    new THREE.TextureLoader().load(src, (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      // cover-fit into the frame's aspect
      const aspect = (w - 0.2) / (h - 0.2), ia = t.image.width / t.image.height;
      if (ia > aspect) { t.repeat.set(aspect / ia, 1); t.offset.set((1 - aspect / ia) / 2, 0); }
      else { t.repeat.set(1, ia / aspect); t.offset.set(0, (1 - ia / aspect) / 2); }
      mat.map = t; mat.needsUpdate = true;
      world.events.dispatchEvent(new CustomEvent('photo', { detail: { key, url: src } }));
    }, undefined, () => {});
  }
  return g;
}

const BOOK_COLORS = ['#C0392B', '#2E86C1', '#F2C14E', '#7D5BA6', '#4CAF7A', '#E67E22', '#1F3A60', '#D45D79', '#8E6E53', '#3FA7A1', '#F4A6B7', '#5B4B8A'];
function books(g, x0, x1, y, depth, z = 0) {
  let x = x0 + 0.02;
  while (x < x1 - 0.05) {
    const bw = 0.05 + rand() * 0.06, bh = 0.26 + rand() * 0.14;
    if (x + bw > x1 - 0.02) break;
    const lean = rand() < 0.1 ? 0.18 : 0;
    box(g, bw, bh, depth * (0.75 + rand() * 0.2), pick(BOOK_COLORS), { x: x + bw / 2, y: y + bh / 2, z, rz: lean, r: 0.008 });
    x += bw + 0.005 + (lean ? 0.04 : 0);
  }
}
export function bookshelf(parent, { x, z, ry = 0, w = 1.4, h = 2.0, d = 0.42, label, labelColor = PAL.ochre }) {
  const g = group(parent, { x, z, ry });
  box(g, w, h, 0.04, PAL.eggShade, { bottom: 0, z: -d / 2 + 0.02 });
  for (const sx of [-1, 1]) box(g, 0.06, h, d, EGG, { x: sx * (w / 2 - 0.03), bottom: 0 });
  const shelves = 4;
  for (let i = 0; i <= shelves; i++) {
    const y = i === shelves ? h - 0.06 : 0.06 + (i * (h - 0.12)) / shelves;
    box(g, w, 0.05, d, EGG, { y: i === shelves ? h - 0.025 : y, x: 0 });
    if (i < shelves) books(g, -w / 2 + 0.06, w / 2 - 0.06, y + 0.03, d * 0.9, 0.01);
  }
  if (label) {
    const t = signTex(512, 128, { bg: labelColor, radius: 30, lines: [{ text: label, size: 64, color: '#FFF8EC' }] });
    plane(g, w * 0.82, w * 0.82 / 4, basic('#ffffff', { map: t, transparent: true }), { stand: true, y: h + 0.22, z: 0.02 });
  }
  colliderFrom(g, 0.02);
  return g;
}

export function bookPile(parent, { x, z, n = 3 }) {
  const g = group(parent, { x, z });
  for (let s = 0; s < n; s++) {
    const sx = (s - (n - 1) / 2) * 0.5, count = 3 + Math.floor(rand() * 5);
    let y = 0;
    for (let i = 0; i < count; i++) {
      const th = 0.06 + rand() * 0.05;
      box(g, 0.34 + rand() * 0.12, th, 0.26 + rand() * 0.08, pick(BOOK_COLORS),
        { x: sx + (rand() - 0.5) * 0.05, y: y + th / 2, ry: (rand() - 0.5) * 0.5, r: 0.01 });
      y += th;
    }
  }
  colliderFrom(g, 0.04);
  return g;
}

export function sofa(parent, { x, z, ry = 0, w = 2.6 }) {
  const g = group(parent, { x, z, ry });
  box(g, w, 0.38, 0.95, EGG, { bottom: 0.08, r: 0.08 });
  box(g, w, 0.78, 0.28, EGG, { bottom: 0.08, z: -0.36, r: 0.1 });
  for (const sx of [-1, 1]) box(g, 0.26, 0.62, 0.95, EGG, { x: sx * (w / 2 - 0.13), bottom: 0.08, r: 0.1 });
  for (let i = 0; i < 2; i++) box(g, (w - 0.6) / 2 - 0.04, 0.14, 0.7, '#FFFDF7', { x: (i ? 1 : -1) * ((w - 0.6) / 4 + 0.01), bottom: 0.46, z: 0.06, r: 0.06 });
  box(g, 0.48, 0.42, 0.14, PAL.ochre, { x: -w / 2 + 0.6, bottom: 0.56, z: -0.18, rz: 0.15, rx: -0.2, r: 0.07 });
  box(g, 0.48, 0.42, 0.14, '#B79CE6', { x: w / 2 - 0.6, bottom: 0.56, z: -0.18, rz: -0.15, rx: -0.2, r: 0.07 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) leg(g, sx * (w / 2 - 0.15), sz * 0.36, 0.08, 0.04);
  colliderFrom(g, 0.02);
  return g;
}

export function coffeeTable(parent, { x, z, w = 1.4, d = 0.75 }) {
  const g = group(parent, { x, z });
  box(g, w, 0.07, d, EGG, { bottom: 0.4, r: 0.03 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) leg(g, sx * (w / 2 - 0.1), sz * (d / 2 - 0.1), 0.4, 0.03);
  cyl(g, 0.06, 0.05, 0.12, '#7D5BA6', { x: 0.35, bottom: 0.47, seg: 12 });
  box(g, 0.4, 0.05, 0.3, '#2E86C1', { x: -0.25, bottom: 0.47, ry: 0.3 });
  box(g, 0.36, 0.05, 0.28, '#F2C14E', { x: -0.25, bottom: 0.52, ry: 0.1 });
  colliderFrom(g, 0.02);
  return g;
}

export function tv(parent, { x, z, ry = 0 }) {
  const g = group(parent, { x, z, ry });
  box(g, 1.7, 0.5, 0.5, EGG, { bottom: 0, r: 0.05 });
  for (const sx of [-0.42, 0.42]) box(g, 0.78, 0.36, 0.02, PAL.eggShade, { x: sx, bottom: 0.07, z: 0.25 });
  box(g, 1.6, 0.92, 0.07, '#24213A', { bottom: 0.62, z: -0.08, r: 0.03 });
  box(g, 0.3, 0.12, 0.2, '#24213A', { bottom: 0.5, z: -0.08 });
  const s = plane(g, 1.48, 0.8, basic('#ffffff', { map: screenTex('tv') }), { stand: true, y: 1.08, z: -0.04 });
  s.userData.dynamic = true;
  colliderFrom(g, 0.02);
  return g;
}

export function plant(parent, { x, z, s = 1, leaf = '#7DBE66' }) {
  const g = group(parent, { x, z, s });
  cyl(g, 0.24, 0.18, 0.42, EGG, { bottom: 0 });
  cyl(g, 0.21, 0.21, 0.03, '#6B4A2E', { bottom: 0.4 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    sphere(g, 0.2 + rand() * 0.08, i % 2 ? leaf : '#8CCB73', { x: Math.cos(a) * 0.16, y: 0.62 + rand() * 0.35, z: Math.sin(a) * 0.16, seg: 10 });
  }
  sphere(g, 0.24, leaf, { y: 1.0, seg: 10 });
  colliderFrom(g, 0.0);
  return g;
}

// A wall board (texture on an eggshell frame). Faces +z.
export function board(parent, { x, y = 1.55, z, ry = 0, w = 2.2, h = 1.5, tex, frame = PAL.purpleDark }) {
  const g = group(parent, { x, y, z, ry });
  box(g, w + 0.12, h + 0.12, 0.06, frame, { r: 0.03 });
  plane(g, w, h, lambert('#ffffff', { map: tex }), { stand: true, z: 0.035 });
  return g;
}

export function wallClock(parent, { x, y = 2.05, z }) {
  const g = group(parent, { x, y, z });
  const face = signTex(256, 256, { bg: '#FFFDF7', radius: 128, border: { color: PAL.purpleDark, width: 14 }, lines: [] });
  const ctx = face.userData.canvas.getContext('2d');
  ctx.fillStyle = PAL.ink;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath(); ctx.arc(128 + Math.sin(a) * 92, 128 - Math.cos(a) * 92, i % 3 ? 5 : 9, 0, Math.PI * 2); ctx.fill();
  }
  face.needsUpdate = true;
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.36, 40), basic('#ffffff', { map: face }));
  g.add(disc);
  const hh = group(g, { z: 0.02 }), mm = group(g, { z: 0.03 });
  box(hh, 0.04, 0.2, 0.015, PAL.ink, { y: 0.09, cast: false });
  box(mm, 0.03, 0.29, 0.015, PAL.ochre, { y: 0.13, cast: false });
  hh.userData.dynamic = mm.userData.dynamic = true;
  onUpdate(() => {
    const d = new Date();
    const m = d.getMinutes() + d.getSeconds() / 60, h = (d.getHours() % 12) + m / 60;
    mm.rotation.z = -(m / 60) * Math.PI * 2;
    hh.rotation.z = -(h / 12) * Math.PI * 2;
  });
  return g;
}

// Marks interactive spots: a hairline floor ring and a small floating crystal.
export function marker(parent, { x, z, r = 0.6 }) {
  const mat = new THREE.MeshBasicMaterial({ color: '#9FEBFF', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const ring = new THREE.Mesh(new THREE.RingGeometry(r * 0.93, r, 56), mat);
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03;
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), mat);
  gem.position.y = 0.3;
  g.add(ring, gem);
  g.renderOrder = 2;
  g.userData = { dynamic: true, mat, gem };
  parent.add(g);
  return g;
}

export { addCollider, glow };
