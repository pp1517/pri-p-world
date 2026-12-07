import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Shared registry for everything the world builders create.
export const world = {
  scene: null,
  statics: null,        // group whose meshes get merged after building
  colliders: [],        // axis-aligned boxes on the floor plane
  circles: [],          // round colliders (companions)
  interactables: [],
  rooms: [],
  walls: [],            // cutaway walls
  updaters: [],         // (dt, t, ctx) => void
  hitProxies: [],       // invisible meshes for click / tap picking
  lamps: [],
  mirrors: [],
  events: new EventTarget(),
};

// Night palette: plum ground, deep violet walls, warm eggshell furniture, neon accents.
export const PAL = {
  pink: '#140F1E',       // night sky / fog
  pinkDeep: '#3A2436',
  purple: '#2E2650',     // walls
  purpleTop: '#9B6BFF',
  purpleDark: '#221B3E',
  egg: '#E6DFCD',        // eggshell furniture
  eggLight: '#F5F0E4',
  eggShade: '#C4BBA5',
  ochre: '#C9772B',
  brown: '#5E3A1E',
  ink: '#3A2266',
  wood: '#5A3E2B',
  metal: '#8E95A8',
  neon: '#9B6BFF',
  cyan: '#4FE3FF',
};

export const onUpdate = (fn) => world.updaters.push(fn);

// ── materials ────────────────────────────────────────────────────────────────
const matCache = new Map();
// Materials with only primitive options are shared; ones with textures are unique.
function cacheKey(prefix, color, opts) {
  for (const v of Object.values(opts)) if (v && typeof v === 'object') return null;
  return prefix + '|' + color + '|' + JSON.stringify(opts);
}
function cachedMat(prefix, Ctor, color, opts) {
  const key = cacheKey(prefix, color, opts);
  if (key && matCache.has(key)) return matCache.get(key);
  const m = new Ctor({ color, ...opts });
  if (key) matCache.set(key, m);
  return m;
}
// Physically based by default (the name stays for brevity across the codebase).
class SoftStandard extends THREE.MeshStandardMaterial {
  constructor(p) { super({ roughness: 0.74, metalness: 0.04, ...p }); }
}
export const lambert = (color, opts = {}) => cachedMat('l', SoftStandard, color, opts);
export const basic = (color, opts = {}) => cachedMat('b', THREE.MeshBasicMaterial, color, opts);
// Emissive parts are pushed above 1.0 so the bloom pass picks them up.
export const glow = (color, intensity = 1) => lambert('#000000', { emissive: color, emissiveIntensity: intensity * 1.9 });

// ── geometry helpers ─────────────────────────────────────────────────────────
const geoCache = new Map();
function cached(key, make) {
  if (!geoCache.has(key)) geoCache.set(key, make());
  return geoCache.get(key);
}
const f = (n) => Math.round(n * 1000) / 1000;

function place(mesh, parent, o) {
  mesh.position.set(o.x || 0, o.y || 0, o.z || 0);
  mesh.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
  if (o.s) mesh.scale.setScalar(o.s);
  if (o.sx || o.sy || o.sz) mesh.scale.set(o.sx || 1, o.sy || 1, o.sz || 1);
  mesh.castShadow = o.cast !== false;
  mesh.receiveShadow = o.receive !== false;
  if (o.dynamic) mesh.userData.dynamic = true;
  parent.add(mesh);
  return mesh;
}
const matOf = (c, o) => o.mat || (typeof c === 'string' || typeof c === 'number' ? lambert(c) : c);

// Box. (x, y, z) is the centre unless `bottom` is set (then y is the bottom).
export function box(parent, w, h, d, color, o = {}) {
  const r = Math.min(o.r || 0, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001);
  // tiny radii aren't visible from the camera: use cheaper geometry for them
  const seg = r >= 0.06 ? 2 : 1;
  const g = r > 0.015
    ? cached(`rb${f(w)}_${f(h)}_${f(d)}_${f(r)}_${seg}`, () => new RoundedBoxGeometry(w, h, d, seg, r))
    : cached(`b${f(w)}_${f(h)}_${f(d)}`, () => new THREE.BoxGeometry(w, h, d));
  const m = new THREE.Mesh(g, matOf(color, o));
  if (o.bottom !== undefined) o = { ...o, y: o.bottom + h / 2 };
  return place(m, parent, o);
}
export function cyl(parent, rt, rb, h, color, o = {}) {
  const seg = o.seg || 20;
  const g = cached(`c${f(rt)}_${f(rb)}_${f(h)}_${seg}_${o.open ? 1 : 0}`,
    () => new THREE.CylinderGeometry(rt, rb, h, seg, 1, !!o.open));
  const m = new THREE.Mesh(g, matOf(color, o));
  if (o.bottom !== undefined) o = { ...o, y: o.bottom + h / 2 };
  return place(m, parent, o);
}
export function sphere(parent, r, color, o = {}) {
  const ws = o.seg || 20, hs = Math.max(8, Math.round((o.seg || 20) * 0.7));
  const g = cached(`s${f(r)}_${ws}_${o.half ? 1 : 0}`,
    () => new THREE.SphereGeometry(r, ws, hs, 0, Math.PI * 2, 0, o.half ? Math.PI / 2 : Math.PI));
  return place(new THREE.Mesh(g, matOf(color, o)), parent, o);
}
export function cone(parent, r, h, color, o = {}) {
  const seg = o.seg || 18;
  const g = cached(`k${f(r)}_${f(h)}_${seg}`, () => new THREE.ConeGeometry(r, h, seg));
  const m = new THREE.Mesh(g, matOf(color, o));
  if (o.bottom !== undefined) o = { ...o, y: o.bottom + h / 2 };
  return place(m, parent, o);
}
export function torus(parent, R, r, color, o = {}) {
  const g = cached(`t${f(R)}_${f(r)}_${o.arc || 'full'}`,
    () => new THREE.TorusGeometry(R, r, 8, o.tseg || 32, o.arc || Math.PI * 2));
  return place(new THREE.Mesh(g, matOf(color, o)), parent, o);
}
// Flat plane lying on the floor (or standing if `stand`), textured or coloured.
export function plane(parent, w, h, material, o = {}) {
  const g = cached(`p${f(w)}_${f(h)}`, () => new THREE.PlaneGeometry(w, h));
  const m = new THREE.Mesh(g, material);
  if (!o.stand) o = { rx: -Math.PI / 2, ...o };
  o = { cast: false, ...o };
  return place(m, parent, o);
}

export function group(parent, o = {}) {
  const g = new THREE.Group();
  g.position.set(o.x || 0, o.y || 0, o.z || 0);
  g.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
  if (o.s) g.scale.setScalar(o.s);
  parent.add(g);
  return g;
}

// ── colliders ────────────────────────────────────────────────────────────────
export function addCollider(minX, maxX, minZ, maxZ, tag = '') {
  const c = { minX, maxX, minZ, maxZ, tag, enabled: true };
  world.colliders.push(c);
  return c;
}
const _box = new THREE.Box3();
export function colliderFrom(obj, pad = 0, tag = '') {
  obj.updateWorldMatrix(true, true);
  _box.setFromObject(obj);
  return addCollider(_box.min.x - pad, _box.max.x + pad, _box.min.z - pad, _box.max.z + pad, tag);
}

// ── rooms ────────────────────────────────────────────────────────────────────
export function addRoom(id, name, minX, maxX, minZ, maxZ) {
  world.rooms.push({ id, name, minX, maxX, minZ, maxZ });
}
export function roomAt(x, z) {
  for (const r of world.rooms) if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) return r;
  return null;
}

// ── interactables ────────────────────────────────────────────────────────────
const proxyMat = new THREE.MeshBasicMaterial({ visible: false });
// opts: id, label, verb, x, z, y (prompt height), radius, panel (id in PANELS), npc, onInteract,
//       hit: {w,h,d,x,y,z} (picking box, world coords), discover (default true)
export function addInteractable(opts) {
  const it = { radius: 1.8, y: 1.6, discover: true, enabled: true, ...opts };
  if (opts.hit) {
    const h = opts.hit;
    const m = new THREE.Mesh(cached(`hp${f(h.w)}_${f(h.h)}_${f(h.d)}`, () => new THREE.BoxGeometry(h.w, h.h, h.d)), proxyMat);
    m.position.set(h.x ?? it.x, h.y ?? h.h / 2, h.z ?? it.z);
    m.userData.interactable = it;
    world.scene.add(m);
    world.hitProxies.push(m);
    it.proxy = m;
  }
  world.interactables.push(it);
  return it;
}

// ── canvas textures ──────────────────────────────────────────────────────────
export function canvasTex(w, h, draw, o = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (o.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(o.repeat[0], o.repeat[1]); }
  t.userData.canvas = c;
  return t;
}
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export const FONT_HEAD = '"Outfit", "Segoe UI", system-ui, sans-serif';
export const FONT_BODY = '"Inter", "Segoe UI", system-ui, sans-serif';
export const FONT_NEON = '"Orbitron", "Outfit", system-ui, sans-serif';

// Text sign texture. lines: [{text, size, weight, color, font}]
export function signTex(w, h, { bg = PAL.eggLight, border = null, radius = 24, lines = [], pad = 0 } = {}) {
  return canvasTex(w, h, (ctx) => {
    if (bg) {
      ctx.fillStyle = bg;
      roundRect(ctx, pad, pad, w - pad * 2, h - pad * 2, radius);
      ctx.fill();
    }
    if (border) {
      ctx.lineWidth = border.width || 8;
      ctx.strokeStyle = border.color || PAL.ink;
      roundRect(ctx, pad + ctx.lineWidth / 2, pad + ctx.lineWidth / 2, w - pad * 2 - ctx.lineWidth, h - pad * 2 - ctx.lineWidth, radius);
      ctx.stroke();
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const total = lines.reduce((s, l) => s + (l.size || 48) * (l.lh || 1.25), 0);
    let y = h / 2 - total / 2;
    for (const l of lines) {
      const size = l.size || 48;
      const lh = size * (l.lh || 1.25);
      ctx.font = `${l.weight || 600} ${size}px ${l.font || FONT_HEAD}`;
      ctx.fillStyle = l.color || PAL.ink;
      if (l.glow) { ctx.shadowColor = l.glow; ctx.shadowBlur = size * 0.5; } else ctx.shadowBlur = 0;
      if (l.spacing) ctx.letterSpacing = l.spacing + 'px';
      ctx.fillText(l.text, w / 2, y + lh / 2);
      ctx.letterSpacing = '0px';
      y += lh;
    }
  });
}

// Simple seeded random so the world looks the same every visit.
let _seed = 1337;
export const rand = () => ((_seed = (_seed * 16807) % 2147483647) - 1) / 2147483646;
export const pick = (arr) => arr[Math.floor(rand() * arr.length)];
