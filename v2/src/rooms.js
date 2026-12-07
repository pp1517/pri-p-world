import * as THREE from 'three';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { Font } from 'three/addons/loaders/FontLoader.js';
import {
  world, PAL, box, cyl, sphere, cone, torus, plane, group, lambert, basic, glow,
  addCollider, colliderFrom, addInteractable, onUpdate, canvasTex, roundRect, signTex, rand,
  FONT_HEAD, FONT_BODY,
} from './core.js';
import { TEX, RUG, carpetTex, blanketTex, noteTex } from './textures.js';
import {
  bed, floorLamp, desk, mirror, photoFrame, bookshelf, bookPile, sofa, coffeeTable, tv, plant, board, wallClock, marker,
} from './furniture.js';
import { NPC_BUILDERS } from './npc.js';
import { LAYOUT, H } from './house.js';
import { NPCS } from './content.js';
import typeface from './assets/outfit-bold.typeface.json';

const S = () => world.statics;
const WALL_N = -14 + 0.15;          // inner face of the north wall

// Register an interactive spot + its floor marker.
export function spot(id, o) {
  const it = addInteractable({ id, panel: o.panel ?? id, ...o });
  if (o.marker !== false) it.marker = marker(world.scene, { x: o.mx ?? o.x, z: o.mz ?? o.z, r: o.mr ?? 0.55 });
  return it;
}
function carpet(x, z, w, d, tex = TEX.carpet) {
  return plane(S(), w, d, lambert('#ffffff', { map: tex, alphaTest: 0.5 }), { x, y: 0.012, z, receive: true });
}
function lampSpot(lamp, x, z, room) {
  spot(`lamp-${room}`, {
    label: 'Lamp', verbFn: () => (lamp.on ? 'Switch off' : 'Switch on'),
    x, z: z + 0.6, y: 1.9, radius: 1.5, room, discover: false, marker: false,
    hit: { w: 0.8, h: 2, d: 0.8, x, z, y: 1 },
    onInteract: () => { lamp.toggle(); world.events.dispatchEvent(new Event('lamp')); return true; },
  });
}
function addNpc(key, x, z, ry, room) {
  const npc = NPC_BUILDERS[key]();
  npc.group.position.set(x, 0, z);
  npc.group.scale.setScalar(1.0);
  npc.group.rotation.y = ry;
  npc.group.userData.restRy = ry;
  world.scene.add(npc.group);
  world.circles.push({ x, z, r: 0.5 });
  world.npcs = world.npcs || {};
  world.npcs[key] = npc;
  onUpdate((dt, t, ctx) => npc.update(dt, t, ctx.playerPos));
  spot(`npc-${key}`, {
    label: NPCS[key].name, verb: 'Talk', npc: key, x, z, y: 2.0, radius: 2.1, room,
    hit: { w: 1.3, h: 1.9, d: 1.3, x, z, y: 0.95 }, mz: z, mr: 0.95,
  });
  return npc;
}
function photoSpot(key, x, label, room, attach) {
  const f = photoFrame(attach || S(), { x, z: WALL_N + 0.04, key, label });
  if (attach) f.position.set(x, 1.75, WALL_N + 0.04);
  spot(`${room === 'hall' ? 'hall' : room === 'childhood' ? 'child' : room}-photo`, {
    label: 'Photo frame', verb: 'Look', x, z: WALL_N + 1.1, y: 2.4, radius: 1.7, room,
    hit: { w: 1.3, h: 1.0, d: 0.3, x, y: 1.75, z: WALL_N + 0.1 }, mz: WALL_N + 0.9,
  });
  return f;
}

// ── FRONT YARD ──────────────────────────────────────────────────────────────
const flat = (c) => lambert(c, { flatShading: true });
function ico(parent, r, color, o = {}, detail = 1) {
  const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, detail), flat(color));
  m.position.set(o.x || 0, o.y || 0, o.z || 0);
  m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
  if (o.sx || o.sy || o.sz) m.scale.set(o.sx || 1, o.sy || 1, o.sz || 1);
  m.castShadow = true; m.receiveShadow = true;
  parent.add(m);
  return m;
}
function tree(x, z, kind = 'round', s = 1) {
  const g = group(S(), { x, z, s, ry: rand() * 6 });
  if (kind === 'cypress') {
    cyl(g, 0.08, 0.11, 0.5, '#4E3B2E', { bottom: 0, seg: 6 });
    ico(g, 0.62, pickFrom(['#3E5E4C', '#44664F', '#3A5747']), { y: 2.0, sy: 2.7 }, 1);
  } else {
    const leaf = kind === 'blossom' ? ['#D9A0B2', '#E6B6C3', '#CF8FA4'] : ['#6C8E5C', '#5E7F52', '#7A9A68'];
    cyl(g, 0.1, 0.16, 1.5, '#5B4636', { bottom: 0, seg: 6 });
    cyl(g, 0.05, 0.07, 0.7, '#5B4636', { x: 0.25, y: 1.5, rz: -0.6, seg: 5 });
    ico(g, 1.0, leaf[0], { y: 2.25 });
    ico(g, 0.72, leaf[1], { x: 0.62, y: 1.95, z: 0.2 });
    ico(g, 0.66, leaf[2], { x: -0.5, y: 2.0, z: -0.3 });
  }
  addCollider(x - 0.3, x + 0.3, z - 0.3, z + 0.3, 'tree');
  return g;
}
const pickFrom = (a) => a[Math.floor(rand() * a.length)];
function hedge(x0, x1, z, h = 0.7, d = 0.62) {
  box(S(), x1 - x0, h, d, '#4C7150', { x: (x0 + x1) / 2, bottom: 0, z, r: 0.12 });
  addCollider(x0, x1, z - d / 2, z + d / 2, 'bush');
}
function lampPost(x, z) {
  const g = group(S(), { x, z });
  cyl(g, 0.14, 0.16, 0.12, '#2E2A3D', { bottom: 0, seg: 10 });
  cyl(g, 0.045, 0.05, 2.5, '#2E2A3D', { bottom: 0.1, seg: 8 });
  box(g, 0.26, 0.04, 0.26, '#2E2A3D', { y: 2.62 });
  const lantern = box(g, 0.2, 0.3, 0.2, null, { mat: glow('#FFD9A0', 1.1), y: 2.45, cast: false });
  lantern.userData.dynamic = true;
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.dotWarm, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.scale.setScalar(1.3); halo.position.set(x, 2.45, z);
  world.scene.add(halo);
  addCollider(x - 0.16, x + 0.16, z - 0.16, z + 0.16, 'post');
}

export function buildYard() {
  const ground = new THREE.Mesh(new THREE.CircleGeometry(110, 64), lambert('#ffffff', { map: TEX.ground, emissive: '#ffffff', emissiveMap: TEX.ground, emissiveIntensity: 0.22, roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.012; ground.receiveShadow = true;
  world.scene.add(ground);

  // stone pavers to the front door (running bond)
  let row = 0;
  for (let z = 25.5; z > 11.0; z -= 0.64, row++) {
    const tone = () => (rand() < 0.5 ? '#4B4253' : '#403849');
    if (row % 2) {
      box(S(), 0.92, 0.06, 0.56, tone(), { x: -2.48, z, bottom: -0.02, ry: (rand() - 0.5) * 0.04, cast: false, r: 0.02 });
      box(S(), 0.92, 0.06, 0.56, tone(), { x: -1.52, z, bottom: -0.02, ry: (rand() - 0.5) * 0.04, cast: false, r: 0.02 });
    } else {
      box(S(), 0.5, 0.06, 0.56, tone(), { x: -2.7, z, bottom: -0.02, cast: false, r: 0.02 });
      box(S(), 0.86, 0.06, 0.56, tone(), { x: -2.0, z, bottom: -0.02, cast: false, r: 0.02 });
      box(S(), 0.5, 0.06, 0.56, tone(), { x: -1.3, z, bottom: -0.02, cast: false, r: 0.02 });
    }
  }
  // welcome mat
  const mat = canvasTex(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#3A3550'; roundRect(ctx, 0, 0, w, h, 24); ctx.fill();
    ctx.strokeStyle = '#C9A15A'; ctx.lineWidth = 6; roundRect(ctx, 18, 18, w - 36, h - 36, 14); ctx.stroke();
    ctx.fillStyle = '#F3E9D9'; ctx.font = `600 64px ${FONT_HEAD}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.letterSpacing = '10px'; ctx.fillText('WELCOME', w / 2, h / 2 + 4); ctx.letterSpacing = '0px';
  });
  plane(S(), 2.4, 1.2, lambert('#ffffff', { map: mat, alphaTest: 0.5 }), { x: -2, y: 0.03, z: 10.05 });
  for (const lx of [-4.1, 0.1]) lampPost(lx, 12.9);
  // recessed path lights
  for (let z = 24.6; z > 11.2; z -= 1.9) for (const px of [-3.25, -0.75]) box(S(), 0.14, 0.04, 0.14, null, { mat: glow('#FFD9A0', 1.0), x: px, y: 0.02, z, cast: false });

  // big name letters (they wobble when you bump into them)
  const font = new Font(typeface);
  const word = 'Pri P.';
  const size = 2.3, depth = 0.6;
  const capMat = lambert('#1A1626', { roughness: 0.25, metalness: 0.7 }), sideMat = glow('#8F5CFF', 0.7);   // halo-lit letters
  const adv = (ch) => (typeface.glyphs[ch].ha / typeface.resolution) * size;
  let total = 0; for (const ch of word) total += adv(ch) + 0.1;
  let x = -14 - total / 2;
  const letters = [];
  [...word].forEach((ch, i) => {
    const w = adv(ch);
    if (ch === ' ') { x += w + 0.1; return; }
    const geo = new TextGeometry(ch, { font, size, depth, curveSegments: 5, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.03, bevelSegments: 2 });
    geo.computeBoundingBox();
    const bb = geo.boundingBox;
    geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -depth / 2);
    const m = new THREE.Mesh(geo, [capMat, sideMat]);
    m.position.set(x + w / 2, 0, 18.4);
    m.castShadow = true; m.receiveShadow = true;
    world.scene.add(m);
    const half = (bb.max.x - bb.min.x) / 2;
    const c = addCollider(m.position.x - half, m.position.x + half, 18.4 - depth / 2 - 0.08, 18.4 + depth / 2 + 0.08, `letter-${letters.length}`);
    letters.push({ m, c, wob: 0, vel: 0 });
    x += w + 0.1;
  });
  world.events.addEventListener('bump', (e) => {
    const tag = e.detail.tag || '';
    if (!tag.startsWith('letter-')) return;
    const L = letters[+tag.slice(7)];
    if (L && Math.abs(L.wob) < 0.05) { L.vel = 2.6; world.events.dispatchEvent(new Event('boing')); }
  });
  onUpdate((dt) => {
    for (const L of letters) {
      L.vel += (-60 * L.wob - 3 * L.vel) * dt;
      L.wob += L.vel * dt;
      L.m.rotation.x = -L.wob * 0.3;
    }
  });
  const sub = signTex(1024, 112, { bg: null, lines: [{ text: 'Priyanshu Paswan  ·  Physics, IISc Bangalore', size: 52, color: '#CDBBF7', weight: 500 }] });
  plane(S(), 10, 1.09, basic('#ffffff', { map: sub, transparent: true, depthWrite: false }), { x: -14, y: 0.02, z: 20.3 });

  // lectern with the controls
  const sp = group(S(), { x: 2.9, z: 20.4, ry: -0.2 });
  box(sp, 0.1, 1.0, 0.1, '#2E2A3D', { bottom: 0 });
  const top = group(sp, { y: 1.05, rx: -0.55 });
  box(top, 1.2, 0.05, 0.8, '#2E2A3D', { r: 0.02 });
  const st = signTex(512, 340, { bg: '#151225', radius: 14, lines: [
    { text: 'How to explore', size: 50, color: '#EDE6FF' },
    { text: 'WASD / arrows, or tap', size: 34, color: '#A79DC4', weight: 500 },
    { text: 'E or tap to interact', size: 34, color: '#A79DC4', weight: 500 },
    { text: 'M for the map', size: 34, color: '#A79DC4', weight: 500 },
  ] });
  plane(top, 1.1, 0.73, basic('#ffffff', { map: st }), { y: 0.03 });
  colliderFrom(sp, 0.05);
  spot('yard-sign', { label: 'Signpost', verb: 'Read', x: 2.9, z: 21.3, y: 1.9, radius: 1.8, room: 'yard',
    hit: { w: 1.4, h: 1.4, d: 1.0, x: 2.9, z: 20.4, y: 0.8 }, mz: 21.5 });

  // mailbox (contact)
  const mb = group(S(), { x: 2.9, z: 12.4, ry: -0.3 });
  box(mb, 0.09, 1.05, 0.09, '#2E2A3D', { bottom: 0 });
  box(mb, 0.4, 0.44, 0.6, '#3A3550', { y: 1.22, r: 0.06 });
  box(mb, 0.24, 0.04, 0.02, '#C9A15A', { y: 1.3, z: 0.305, cast: false });
  const flag = group(mb, { x: 0.22, y: 1.15, z: -0.1 });
  box(flag, 0.03, 0.36, 0.04, PAL.ochre, { y: 0.18 });
  box(flag, 0.03, 0.14, 0.18, PAL.ochre, { y: 0.3, z: 0.09 });
  flag.userData.dynamic = true;
  onUpdate((dt, t) => { flag.rotation.x = Math.sin(t * 1.3) * 0.08; });
  colliderFrom(mb, 0.05);
  spot('yard-mailbox', { label: 'Mailbox', verb: 'Open', x: 2.9, z: 13.2, y: 1.9, radius: 1.6, room: 'yard',
    hit: { w: 0.8, h: 1.6, d: 0.9, x: 2.9, z: 12.4, y: 0.8 }, mz: 13.3 });

  // planting: clipped hedges, a cypress screen behind the house, low-poly trees
  hedge(-25.6, -4.6, 9.75);
  hedge(0.6, 23.6, 9.75);
  hedge(-43.4, -26.6, 14.65);
  hedge(24.6, 41.4, 14.65);
  for (let cx = -46; cx <= 46; cx += 5.75) tree(cx + (rand() - 0.5), -17.6 + (rand() - 0.5), 'cypress', 0.95 + rand() * 0.3);
  for (const [tx, tz] of [[-49, -6], [-49, 4], [-49, 13], [48, -6], [48, 4], [48, 13]]) tree(tx, tz, 'cypress', 1 + rand() * 0.2);
  for (const [tx, tz, k] of [[-34, 20], [-29, 25.5], [-23.5, 21.5, 'blossom'], [10.5, 19.6, 'blossom'], [19, 24.5], [30, 20.5],
    [37, 25], [-41, 25], [26, 27, 'blossom'], [-12, 27]]) tree(tx, tz, k || 'round', 0.95 + rand() * 0.35);
  for (const [bx, bz] of [[-31.5, 19.2], [-22.2, 22.6], [12, 20.6], [31.6, 21.4], [-27.6, 26.2]]) {
    ico(S(), 0.55 + rand() * 0.2, '#557B57', { x: bx, y: 0.35, z: bz, sy: 0.75 }, 0);
    addCollider(bx - 0.5, bx + 0.5, bz - 0.5, bz + 0.5, 'bush');
  }
  return { letters };
}

// ── HALL ────────────────────────────────────────────────────────────────────
export function buildHall(house) {
  const L = LAYOUT.hall;
  const back = house.back;
  // runner rug from the front door to the school door
  const runner = canvasTex(128, 512, (ctx, w, h) => {
    ctx.fillStyle = RUG.bind; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = RUG.field; ctx.fillRect(8, 8, w - 16, h - 16);
    ctx.strokeStyle = RUG.line; ctx.lineWidth = 2; ctx.strokeRect(17, 17, w - 34, h - 34);
    ctx.strokeStyle = RUG.weave; ctx.lineWidth = 2;
    for (let y = 36; y < h - 40; y += 20) {
      ctx.beginPath(); ctx.moveTo(26, y); ctx.lineTo(w / 2, y + 12); ctx.lineTo(w - 26, y); ctx.stroke();
    }
  });
  plane(S(), 2.2, 7.6, lambert('#ffffff', { map: runner }), { x: -2, y: 0.012, z: 4.6 });
  carpet(-12, 6.6, 5.2, 3.6);

  sofa(S(), { x: -12, z: 7.9, ry: Math.PI });
  coffeeTable(S(), { x: -12, z: 6.2 });
  spot('hall-sofa', { label: 'Sofa', verb: 'Sit', x: -12, z: 5.2, y: 1.5, radius: 1.9, room: 'hall',
    hit: { w: 2.8, h: 1.2, d: 2.4, x: -12, z: 7.2, y: 0.5 }, mz: 5.1 });
  const hallLamp = floorLamp(S(), { x: -14.6, z: 8.3, intensity: 7 });
  lampSpot(hallLamp, -14.6, 8.3 - 1.0, 'hall');

  for (const [px, pz] of [[-25.2, 0.9], [-25.2, 8.2], [23.2, 0.9], [23.2, 8.2], [-4.3, 8.3], [0.3, 8.3], [-6.2, 0.9], [13.3, 0.9]]) plant(S(), { x: px, z: pz });

  // Welcome / about board
  const wt = noteTex("Hi, I'm Priyanshu!", ['Physics @ IISc Bangalore', 'Belle II · BARC · geochemistry', 'detectors, particles & ML', '→ explore every room!'], { bg: '#FFF8EC', w: 640, h: 440 });
  const b1 = board(world.scene, { x: -10.6, z: 0.15 + 0.04, w: 2.4, h: 1.65, tex: wt });
  back[1].attachments.push(b1);
  spot('hall-welcome', { label: 'About me', verb: 'Read', x: -10.6, z: 1.3, y: 2.6, radius: 1.8, room: 'hall',
    hit: { w: 2.5, h: 1.8, d: 0.3, x: -10.6, y: 1.55, z: 0.25 }, mz: 1.2 });
  back[1].attachments.push(wallClock(world.scene, { x: -6.0, z: 0.2 }));

  // Research board with a little ΔM histogram
  const rt = canvasTex(640, 440, (ctx, w, h) => {
    ctx.fillStyle = '#F6F1FF'; roundRect(ctx, 0, 0, w, h, 18); ctx.fill();
    ctx.fillStyle = PAL.purple; ctx.fillRect(0, 0, w, 10);
    ctx.fillStyle = PAL.ink; ctx.font = `600 50px ${FONT_HEAD}`; ctx.textBaseline = 'top';
    ctx.fillText('Research', 30, 28);
    ctx.font = `500 26px ${FONT_HEAD}`; ctx.fillStyle = '#6A5A8E';
    ctx.fillText('BARC · Belle II · Geochemistry @ IISc', 32, 92);
    const x0 = 50, y0 = 400, bw = 14;
    ctx.strokeStyle = PAL.ink; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x0, 150); ctx.lineTo(x0, y0); ctx.lineTo(w - 40, y0); ctx.stroke();
    for (let i = 0; i < 38; i++) {
      const xx = i - 19, sig = 210 * Math.exp(-(xx * xx) / 6), bkg = 30 + i * 1.6;
      const hgt = sig + bkg + (rand() - 0.5) * 14;
      ctx.fillStyle = i % 2 ? '#B79CE6' : '#9F80DA';
      ctx.fillRect(x0 + 8 + i * bw, y0 - hgt, bw - 2, hgt);
    }
    ctx.fillStyle = PAL.ochre; ctx.font = `600 24px ${FONT_HEAD}`;
    ctx.fillText('ΔM = M(D*) − M(D⁰)', 380, 170);
  });
  const b2 = board(world.scene, { x: 6.4, z: 0.19, w: 2.4, h: 1.65, tex: rt });
  back[2].attachments.push(b2);
  spot('hall-research', { label: 'Research board', verb: 'Read', x: 6.4, z: 1.3, y: 2.6, radius: 1.8, room: 'hall',
    hit: { w: 2.5, h: 1.8, d: 0.3, x: 6.4, y: 1.55, z: 0.25 }, mz: 1.2 });

  // Degree certificate
  const dt = canvasTex(400, 300, (ctx, w, h) => {
    ctx.fillStyle = '#FFFDF5'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#C9A15A'; ctx.lineWidth = 8; ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.fillStyle = PAL.ink; ctx.textAlign = 'center';
    ctx.font = `600 32px ${FONT_HEAD}`; ctx.fillText('B.Sc. (Research)', w / 2, 84);
    ctx.font = `500 24px ${FONT_HEAD}`; ctx.fillText('Physics · minor in EES', w / 2, 126);
    ctx.fillText('IISc Bangalore · 2027', w / 2, 160);
    ctx.fillStyle = '#C9772B'; ctx.beginPath(); ctx.arc(w / 2, 222, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFF3DF'; ctx.font = `700 22px ${FONT_HEAD}`; ctx.fillText('★', w / 2, 230);
  });
  const b3 = board(world.scene, { x: 10.6, y: 1.65, z: 0.19, w: 1.3, h: 0.98, tex: dt, frame: PAL.egg });
  back[2].attachments.push(b3);
  spot('hall-degree', { label: 'Certificate', verb: 'Read', x: 10.6, z: 1.3, y: 2.5, radius: 1.5, room: 'hall',
    hit: { w: 1.4, h: 1.1, d: 0.3, x: 10.6, y: 1.65, z: 0.25 }, mz: 1.2 });

  // Hall photo
  const pf = photoFrame(world.scene, { x: -23, y: 1.7, z: 0.2, key: 'hall', label: 'The hall' });
  back[0].attachments.push(pf);
  spot('hall-photo', { label: 'Photo frame', verb: 'Look', x: -23, z: 1.3, y: 2.5, radius: 1.6, room: 'hall',
    hit: { w: 1.3, h: 1.0, d: 0.3, x: -23, y: 1.7, z: 0.25 }, mz: 1.2 });

  // front door (open, swung outwards) + its thank-you note
  const fd = group(world.scene, { x: -3.5, z: 9.15 });
  const leaf = group(fd, { ry: -Math.PI / 2 - 0.2 });
  box(leaf, 1.3, 2.25, 0.1, PAL.egg, { x: 0.65, bottom: 0, r: 0.03 });
  sphere(leaf, 0.06, PAL.ochre, { x: 1.15, y: 1.05, z: 0.08, seg: 10 });
  const jambs = group(world.scene);
  for (const s of [-1, 1]) box(jambs, 0.14, H, 0.42, PAL.egg, { x: -2 + s * 1.57, z: 9, bottom: 0, r: 0.03 });
  box(jambs, 3.3, 0.36, 0.42, PAL.egg, { x: -2, y: H - 0.18, z: 9, r: 0.03 });
  house.front[0].attachments.push(fd, jambs);
  addCollider(-3.9, -3.35, 9.2, 10.5, 'door');
  spot('hall-exit', { label: 'Front door', verb: 'Read the note', x: -2, z: 7.9, y: 2.3, radius: 1.4, room: 'hall', mz: 7.9, mr: 0.5 });

  addNpc('ember', 4.6, 4.6, 0.2, 'hall');
  const hallLight = new THREE.PointLight('#FFD2A1', 16, 15, 1.5);
  hallLight.position.set(3.5, 2.7, 4.0);
  world.scene.add(hallLight);
  for (const [sx, seg] of [[-22.6, 0], [-8.2, 1], [3.0, 2], [12.6, 2], [20.5, 3]]) {
    const sc = group(world.scene, { x: sx, y: 2.18, z: 0.2 });
    box(sc, 0.36, 0.1, 0.08, '#1B1729');
    box(sc, 0.3, 0.035, 0.05, null, { mat: glow('#FFD9A0', 1.2), y: -0.06, z: 0.02, cast: false });
    back[seg].attachments.push(sc);
  }
}

// ── CHILDHOOD ROOM ──────────────────────────────────────────────────────────
export function buildChildhood() {
  carpet(-19, -7.2, 7.4, 5.8);
  bed(S(), { x: -23.2, z: WALL_N + 1.33, blanket: blanketTex('#8EC5F0', '#FFF3B0', 'stars') });
  spot('child-bed', { label: 'Bed', verb: 'Look', x: -23.2, z: -10.6, y: 1.5, radius: 1.8, room: 'childhood',
    hit: { w: 1.9, h: 1.2, d: 2.8, x: -23.2, z: -12.5, y: 0.6 }, mz: -10.4 });
  const lamp = floorLamp(S(), { x: -21.3, z: -13.3 });
  lampSpot(lamp, -21.3, -13.3, 'childhood');
  photoSpot('childhood', -19.0, 'Childhood', 'childhood');
  mirror(world.scene, { x: -16.7, z: WALL_N + 0.06, room: 'childhood' });
  desk(S(), { x: -13.9, z: WALL_N + 0.42, screen: 'anime' });
  spot('child-laptop', { label: 'Laptop', verb: 'Open', x: -14.0, z: -11.6, y: 1.6, radius: 1.6, room: 'childhood',
    hit: { w: 1.7, h: 1.3, d: 1.6, x: -13.9, z: -13.1, y: 0.6 }, mz: -11.5 });
  addNpc('sparky', -17.4, -5.6, 0, 'childhood');

  // toys: ABC blocks, a rocket and a ball
  const letters = [['A', '#F49AC2'], ['B', '#9AD0F4'], ['C', '#F4D19A'], ['1', '#9AF4C9']];
  const blocks = group(S(), { x: -24.5, z: -3.6 });
  letters.forEach(([ch, col], i) => {
    const t = signTex(128, 128, { bg: col, radius: 14, lines: [{ text: ch, size: 92, color: '#FFFFFF', weight: 700 }] });
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), lambert('#ffffff', { map: t }));
    const pos = [[0, 0.21, 0], [0.46, 0.21, 0.05], [0.22, 0.63, 0.02], [0.05, 0.21, 0.5]][i];
    m.position.set(...pos); m.rotation.y = (i - 1.5) * 0.25; m.castShadow = m.receiveShadow = true;
    blocks.add(m);
  });
  colliderFrom(blocks, 0.02);
  const rocket = group(S(), { x: -22.6, z: -2.3, ry: 0.5 });
  cyl(rocket, 0.2, 0.22, 0.8, '#FBF8EF', { bottom: 0.12 });
  cone(rocket, 0.2, 0.4, PAL.ochre, { bottom: 0.92 });
  sphere(rocket, 0.08, '#8EC5F0', { y: 0.7, z: 0.18, sz: 0.5, seg: 10 });
  for (let k = 0; k < 3; k++) {
    const fin = group(rocket, { ry: (k * Math.PI * 2) / 3 });
    box(fin, 0.04, 0.32, 0.22, PAL.purple, { y: 0.28, z: 0.24 });
  }
  colliderFrom(rocket, 0.0);
  const ball = sphere(S(), 0.26, '#F49AC2', { x: -14.4, y: 0.26, z: -2.9, seg: 18 });
  torus(S(), 0.262, 0.03, '#FFFFFF', { x: -14.4, y: 0.26, z: -2.9, ry: 0.6, tseg: 28 });
  addCollider(-14.7, -14.1, -3.2, -2.6, 'toy');
  void ball;
  // glow-in-the-dark stars on the walls
  const starTex = canvasTex(64, 64, (ctx) => {
    ctx.fillStyle = '#FFF1A8'; ctx.beginPath();
    for (let k = 0; k < 10; k++) { const a = (k * Math.PI) / 5 - Math.PI / 2, r = k % 2 ? 12 : 28; ctx.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); }
    ctx.fill();
  });
  const starMat = basic('#ffffff', { map: starTex, transparent: true });
  for (let i = 0; i < 14; i++) {
    const s = 0.18 + rand() * 0.2;
    if (i < 8) plane(S(), s, s, starMat, { stand: true, x: -25.84, y: 1.0 + rand() * 1.4, z: -12 + rand() * 10, ry: Math.PI / 2, rz: rand() });
    else plane(S(), s, s, starMat, { stand: true, x: -25 + rand() * 4, y: 1.9 + rand() * 0.6, z: WALL_N + 0.02, rz: rand() });
  }
}

// ── SCHOOL ROOM (cricket ground) ────────────────────────────────────────────
export function buildSchool() {
  const cx = -1, cz = -6.8;
  plane(S(), 8.6, 1.9, lambert('#ffffff', { map: TEX.pitch }), { x: cx, y: 0.014, z: cz });
  // boundary rope
  const curve = new THREE.EllipseCurve(cx, cz, 5.8, 4.1, 0, Math.PI * 2);
  const pts = curve.getPoints(90).map((p) => new THREE.Vector3(p.x, 0.04, p.y));
  pts.pop();
  const rope = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 160, 0.045, 6, true), lambert('#FFFFFF'));
  rope.receiveShadow = true;
  S().add(rope);
  // stumps + bails at both ends
  const stumpSets = [];
  for (const sx of [cx - 3.65, cx + 3.65]) {
    const g = group(world.scene, { x: sx, z: cz });
    for (const dz of [-0.11, 0, 0.11]) cyl(g, 0.025, 0.025, 0.72, '#F3E3C2', { z: dz, bottom: 0, seg: 8 });
    const bails = [];
    for (const dz of [-0.055, 0.055]) {
      const b = cyl(g, 0.018, 0.018, 0.12, '#E7C98F', { y: 0.735, z: dz, rx: Math.PI / 2, seg: 6 });
      b.userData.home = b.position.clone();
      bails.push(b);
    }
    const c = addCollider(sx - 0.06, sx + 0.06, cz - 0.16, cz + 0.16, 'stumps');
    stumpSets.push({ g, bails, c, x: sx, out: 0 });
  }
  carpet(-8.6, -9.6, 5.0, 5.2);
  bed(S(), { x: -10.3, z: WALL_N + 1.33, blanket: blanketTex('#2F5BEA', '#FFFFFF', 'stripes') });
  const lamp = floorLamp(S(), { x: -8.3, z: -13.3 });
  lampSpot(lamp, -8.3, -13.3, 'school');
  photoSpot('school', -6.4, 'School days', 'school');

  // the big bat on the wall
  const bat = group(S(), { x: -2.7, y: 1.45, z: WALL_N + 0.1, rz: -0.62 });
  box(bat, 0.62, 2.1, 0.12, '#E9CC92', { y: -0.35, r: 0.05 });
  box(bat, 0.62, 0.18, 0.13, '#D9B678', { y: -1.33, r: 0.05 });
  const sticker = signTex(256, 512, { bg: PAL.purple, radius: 30, lines: [{ text: 'CAPTAIN', size: 50, color: '#FFF3DF' }] });
  plane(bat, 0.36, 0.72, lambert('#ffffff', { map: sticker }), { stand: true, y: 0.1, z: 0.065 });
  cyl(bat, 0.075, 0.07, 1.0, '#2E3A8C', { y: 1.2, seg: 12 });
  for (let i = 0; i < 4; i++) torus(bat, 0.075, 0.012, '#FFFFFF', { y: 0.82 + i * 0.22, rx: Math.PI / 2, tseg: 16 });
  sphere(bat, 0.09, '#2E3A8C', { y: 1.72, seg: 10 });
  for (const py of [0.95, -0.95]) box(S(), 0.16, 0.12, 0.16, PAL.egg, { x: -2.7 + Math.sin(0.62) * py, y: 1.45 + Math.cos(0.62) * py, z: WALL_N + 0.08 });

  // the cricket ball hanging on the wall (in a little swing)
  const hook = group(world.scene, { x: 0.6, y: 2.35, z: WALL_N + 0.2 });
  box(S(), 0.22, 0.08, 0.22, PAL.egg, { x: 0.6, y: 2.38, z: WALL_N + 0.1 });
  cyl(hook, 0.008, 0.008, 0.7, '#5A4A3A', { y: -0.35, seg: 4, cast: false });
  const hb = sphere(hook, 0.16, '#B8282E', { y: -0.84, seg: 20 });
  torus(hook, 0.162, 0.01, '#FBF3E4', { y: -0.84, ry: Math.PI / 2, tseg: 30, cast: false });
  void hb;
  onUpdate((dt, t) => { hook.rotation.z = Math.sin(t * 1.6) * 0.12; hook.rotation.x = Math.sin(t * 1.1) * 0.05; });

  // honours board
  const ht = canvasTex(600, 420, (ctx, w, h) => {
    ctx.fillStyle = '#7A4A22'; roundRect(ctx, 0, 0, w, h, 16); ctx.fill();
    ctx.strokeStyle = '#E9C46A'; ctx.lineWidth = 6; roundRect(ctx, 14, 14, w - 28, h - 28, 12); ctx.stroke();
    ctx.fillStyle = '#F6D58A'; ctx.textAlign = 'center'; ctx.font = `600 52px ${FONT_HEAD}`;
    ctx.fillText('HONOURS', w / 2, 82);
    ctx.font = `500 28px ${FONT_HEAD}`; ctx.fillStyle = '#FFF0CF';
    ['Ryan Prince Award', 'Prime Minister · 2021', 'Sports Minister · 2019', 'Captain · IISc UG Cricket'].forEach((s, i) => ctx.fillText(s, w / 2, 150 + i * 62));
  });
  board(S(), { x: 3.4, y: 1.6, z: WALL_N + 0.05, w: 2.0, h: 1.4, tex: ht, frame: '#5A3518' });
  spot('school-honours', { label: 'Honours board', verb: 'Read', x: 3.4, z: WALL_N + 1.2, y: 2.6, radius: 1.7, room: 'school',
    hit: { w: 2.1, h: 1.5, d: 0.3, x: 3.4, y: 1.6, z: WALL_N + 0.1 }, mz: WALL_N + 1.0 });
  // trophy on the honours board's shelf
  const tr = group(S(), { x: 3.4, y: 0.0, z: WALL_N + 0.35 });
  box(tr, 0.9, 0.06, 0.4, PAL.egg, { y: 0.78 });
  box(tr, 0.08, 0.78, 0.08, PAL.eggShade, { x: -0.38, bottom: 0 });
  box(tr, 0.08, 0.78, 0.08, PAL.eggShade, { x: 0.38, bottom: 0 });
  cyl(tr, 0.09, 0.12, 0.08, '#C9A15A', { bottom: 0.81, seg: 12 });
  cyl(tr, 0.03, 0.03, 0.14, '#E9C46A', { bottom: 0.89, seg: 8 });
  cyl(tr, 0.16, 0.07, 0.22, '#E9C46A', { bottom: 1.03, seg: 16 });
  colliderFrom(tr, 0.02);

  mirror(world.scene, { x: 6.4, z: WALL_N + 0.06, room: 'school' });
  desk(S(), { x: 7.43, z: -5.4, ry: -Math.PI / 2, screen: 'yt' });
  spot('school-laptop', { label: 'Laptop', verb: 'Open', x: 5.9, z: -5.5, y: 1.6, radius: 1.6, room: 'school',
    hit: { w: 1.6, h: 1.3, d: 1.7, x: 7.1, z: -5.4, y: 0.6 }, mx: 5.8 });
  bookshelf(S(), { x: -11.63, z: -4.4, ry: Math.PI / 2, label: 'MOVIES', labelColor: '#2F5BEA' });
  spot('school-shelf', { label: 'Movie shelf', verb: 'Browse', x: -10.4, z: -4.4, y: 2.4, radius: 1.7, room: 'school',
    hit: { w: 0.6, h: 2.2, d: 1.5, x: -11.6, z: -4.4, y: 1.1 }, mx: -10.3 });
  addNpc('pitch', 2.4, -2.5, 0, 'school');
  const flood = new THREE.PointLight('#EAF1FF', 22, 15, 1.4);
  flood.position.set(cx, 4.6, cz);
  world.scene.add(flood);
  for (const fx of [-11.35, 7.35]) {
    const t = group(S(), { x: fx, z: -13.4 });
    box(t, 0.12, 3.3, 0.12, '#2A2638', { bottom: 0 });
    const head = group(t, { y: 3.35, rx: 0.5, ry: fx < 0 ? -0.6 : 0.6 });
    box(head, 0.7, 0.42, 0.12, '#2A2638');
    box(head, 0.62, 0.34, 0.02, null, { mat: glow('#F2F6FF', 1.4), z: 0.07, cast: false });
  }

  // a ball you can nudge into the stumps
  const ballR = 0.17;
  const kb = group(world.scene, { x: cx - 1.8, y: ballR, z: cz + 0.05 });
  sphere(kb, ballR, '#B8282E', { seg: 18 });
  torus(kb, ballR + 0.003, 0.012, '#FBF3E4', { ry: Math.PI / 2, tseg: 28, cast: false });
  const ball = { x: kb.position.x, z: kb.position.z, vx: 0, vz: 0, home: kb.position.clone() };
  world.kickBall = ball;
  let resetT = 0, idleOut = 0;
  const axis = new THREE.Vector3();
  onUpdate((dt, t, ctx) => {
    const p = ctx.playerPos;
    if (p) {
      const dx = ball.x - p.x, dz = ball.z - p.z, d = Math.hypot(dx, dz), rr = 0.32 + ballR;
      if (d < rr && d > 1e-4) {
        const nx = dx / d, nz = dz / d;
        ball.x = p.x + nx * rr; ball.z = p.z + nz * rr;
        const push = Math.max(3.2, Math.hypot(ctx.playerVel.x, ctx.playerVel.y) * 1.5);
        ball.vx = nx * push; ball.vz = nz * push;
        world.events.dispatchEvent(new Event('kick'));
      }
    }
    const steps = 3;
    for (let s = 0; s < steps; s++) {
      const h = dt / steps;
      ball.x += ball.vx * h; ball.z += ball.vz * h;
      for (const c of world.colliders) {
        if (!c.enabled || c.tag === 'tree') continue;
        if (ball.x < c.minX - ballR || ball.x > c.maxX + ballR || ball.z < c.minZ - ballR || ball.z > c.maxZ + ballR) continue;
        const qx = Math.max(c.minX, Math.min(ball.x, c.maxX)), qz = Math.max(c.minZ, Math.min(ball.z, c.maxZ));
        let nx = ball.x - qx, nz = ball.z - qz; const d = Math.hypot(nx, nz);
        if (d >= ballR) continue;
        if (d < 1e-5) { nx = 0; nz = 1; } else { nx /= d; nz /= d; }
        ball.x = qx + nx * ballR; ball.z = qz + nz * ballR;
        const vn = ball.vx * nx + ball.vz * nz;
        if (vn < 0) { ball.vx -= 1.6 * vn * nx; ball.vz -= 1.6 * vn * nz; }
        if (c.tag === 'stumps') {
          const set = stumpSets.find((ss) => ss.c === c);
          if (set && !set.out) {
            set.out = 3.5;
            set.bails.forEach((b, i) => { b.userData.v = new THREE.Vector3((rand() - 0.5) * 1.5, 2.6 + rand(), (i ? 1 : -1) * (0.8 + rand())); });
            world.events.dispatchEvent(new Event('howzat'));
          }
        }
      }
    }
    const damp = Math.exp(-1.1 * dt);
    ball.vx *= damp; ball.vz *= damp;
    const sp = Math.hypot(ball.vx, ball.vz);
    if (sp > 0.01) {
      axis.set(ball.vz, 0, -ball.vx).normalize();
      kb.rotateOnWorldAxis(axis, (sp * dt) / ballR);
    }
    kb.position.set(ball.x, ballR, ball.z);
    // bring the ball home if it wanders off
    const inSchool = ball.x > -12 && ball.x < 8 && ball.z > -14 && ball.z < 0;
    idleOut = inSchool ? 0 : idleOut + dt;
    if (idleOut > 8) { ball.x = ball.home.x; ball.z = ball.home.z; ball.vx = ball.vz = 0; idleOut = 0; }
    for (const set of stumpSets) {
      if (!set.out) continue;
      set.out -= dt;
      for (const b of set.bails) {
        const v = b.userData.v;
        if (set.out > 0.6) {
          b.position.addScaledVector(v, dt); v.y -= 9 * dt;
          if (b.position.y < 0.02) { b.position.y = 0.02; v.set(v.x * 0.4, Math.abs(v.y) * 0.25, v.z * 0.4); }
          b.rotation.x += dt * 9; b.rotation.z += dt * 6;
        } else { b.position.lerp(b.userData.home, 1 - Math.exp(-dt * 10)); b.rotation.set(Math.PI / 2, 0, 0); }
      }
      if (set.out <= 0) { set.out = 0; for (const b of set.bails) { b.position.copy(b.userData.home); b.rotation.set(Math.PI / 2, 0, 0); } }
    }
    void resetT; void t;
  });
}

// ── COLLEGE ROOM (nuclear reactor) ──────────────────────────────────────────
export function buildCollege(house) {
  const rx = 16, rz = -7.6;
  // hazard ring
  const seg = 32;
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * Math.PI * 2;
    box(S(), 0.62, 0.02, 0.3, i % 2 ? '#1C1A24' : '#FFD23F', { x: rx + Math.cos(a) * 3.05, y: 0.012, z: rz + Math.sin(a) * 3.05, ry: -a + Math.PI / 2, cast: false });
  }
  // pool wall (lathe ring)
  const prof = [[2.25, 0], [2.65, 0], [2.65, 0.95], [2.55, 1.02], [2.35, 1.02], [2.25, 0.95]].map(([x, y]) => new THREE.Vector2(x, y));
  const pool = new THREE.Mesh(new THREE.LatheGeometry(prof, 48), lambert('#E9E3D3'));
  pool.position.set(rx, 0, rz); pool.castShadow = pool.receiveShadow = true;
  S().add(pool);
  torus(S(), 2.45, 0.05, PAL.ochre, { x: rx, y: 1.03, z: rz, rx: Math.PI / 2, tseg: 64 });
  cyl(S(), 2.26, 2.26, 0.03, '#0C2F57', { x: rx, z: rz, bottom: 0.01, seg: 40, cast: false });
  // fuel assemblies (glowing core)
  const coreMat = glow('#5FF2FF', 1.25);
  for (let i = -2; i <= 1; i++) for (let j = -2; j <= 1; j++) {
    if ((i === -2 || i === 1) && (j === -2 || j === 1)) continue;
    box(world.scene, 0.3, 0.55, 0.3, null, { mat: coreMat, x: rx + (i + 0.5) * 0.38, z: rz + (j + 0.5) * 0.38, bottom: 0.04, cast: false });
  }
  const water = new THREE.Mesh(new THREE.CylinderGeometry(2.26, 2.26, 0.82, 40, 1, true),
    new THREE.MeshLambertMaterial({ color: '#3AA8FF', emissive: '#0E4F99', emissiveIntensity: 0.6, transparent: true, opacity: 0.35, side: THREE.BackSide, depthWrite: false }));
  water.position.set(rx, 0.42, rz); water.renderOrder = 3;
  world.scene.add(water);
  const surfTex = canvasTex(256, 256, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(160,250,255,0.95)'); g.addColorStop(0.5, 'rgba(70,190,255,0.75)'); g.addColorStop(1, 'rgba(40,120,230,0.8)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3;
    for (let r = 20; r < w / 2; r += 22) { ctx.beginPath(); ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2); ctx.stroke(); }
  });
  const surface = new THREE.Mesh(new THREE.CircleGeometry(2.26, 48),
    new THREE.MeshBasicMaterial({ map: surfTex, transparent: true, opacity: 0.55, depthWrite: false }));
  surface.rotation.x = -Math.PI / 2; surface.position.set(rx, 0.83, rz); surface.renderOrder = 4;
  world.scene.add(surface);
  const cher = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.dotCyan, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending }));
  cher.scale.set(5.5, 5.5, 1); cher.position.set(rx, 0.9, rz);
  world.scene.add(cher);
  const coreLight = new THREE.PointLight('#5FE6FF', 14, 9, 1.6);
  coreLight.position.set(rx, 1.4, rz);
  world.scene.add(coreLight);
  world.circles.push({ x: rx, z: rz, r: 2.7 });
  // bubbles in the pool
  const bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshBasicMaterial({ color: '#D8FBFF', transparent: true, opacity: 0.8 }), 40);
  const bd = []; const m4 = new THREE.Matrix4();
  for (let i = 0; i < 40; i++) bd.push({ a: rand() * 6.28, r: rand() * 1.2, y: rand() * 0.8, s: 0.15 + rand() * 0.3 });
  world.scene.add(bubbles);

  // gantry with control rods
  for (const s of [-1, 1]) box(S(), 0.24, 2.95, 0.3, PAL.egg, { x: rx + s * 2.95, z: rz, bottom: 0, r: 0.04 });
  for (const s of [-1, 1]) addCollider(rx + s * 2.95 - 0.14, rx + s * 2.95 + 0.14, rz - 0.17, rz + 0.17, 'gantry');
  box(S(), 6.2, 0.26, 0.4, '#FFD23F', { x: rx, y: 2.95, z: rz, r: 0.05 });
  const rods = [];
  for (const dx of [-0.6, 0, 0.6]) {
    const r = group(world.scene, { x: rx + dx, z: rz });
    cyl(r, 0.07, 0.07, 1.9, '#4A4E63', { y: 0, seg: 12 });
    cyl(r, 0.1, 0.1, 0.18, '#2F3242', { y: 0.95, seg: 12 });
    r.userData.base = 1.85; r.position.y = 1.85;
    rods.push(r);
  }
  world.reactor = { scram: 0 };
  onUpdate((dt, t) => {
    const R = world.reactor;
    if (R.scram > 0) R.scram = Math.max(0, R.scram - dt);
    const insert = R.scram > 0 ? 1 : 0;
    rods.forEach((r, i) => {
      const target = insert ? 1.05 : r.userData.base + Math.sin(t * 0.7 + i) * 0.08;
      r.position.y += (target - r.position.y) * (1 - Math.exp(-dt * (insert ? 14 : 3)));
    });
    const power = R.scram > 0 ? 0.08 : 1;
    R.power = (R.power ?? 1) + (power - (R.power ?? 1)) * (1 - Math.exp(-dt * (R.scram > 0 ? 6 : 0.8)));
    const flick = 1 + Math.sin(t * 7.3) * 0.05 + Math.sin(t * 13.1) * 0.03;
    coreLight.intensity = 14 * R.power * flick;
    coreMat.emissiveIntensity = 0.15 + 1.1 * R.power * flick;
    cher.material.opacity = 0.7 * R.power * flick;
    for (let i = 0; i < bd.length; i++) {
      const b = bd[i];
      b.y += dt * b.s * (0.3 + R.power); if (b.y > 0.8) { b.y = 0; b.a = rand() * 6.28; b.r = rand() * 1.4; }
      m4.makeTranslation(rx + Math.cos(b.a) * b.r, 0.05 + b.y, rz + Math.sin(b.a) * b.r);
      bubbles.setMatrixAt(i, m4);
    }
    bubbles.instanceMatrix.needsUpdate = true;
    surface.rotation.z += dt * 0.15;
  });
  const plaque = signTex(512, 96, { bg: '#2B2840', radius: 16, lines: [{ text: 'Pool-type research reactor · toy model', size: 30, color: '#BFFBFF', weight: 500 }] });
  plane(S(), 1.7, 0.32, basic('#ffffff', { map: plaque }), { stand: true, x: rx, y: 0.6, z: rz + 2.66, rx: -0.05 });

  // console
  const con = group(S(), { x: rx, z: -3.55 });
  box(con, 2.2, 0.85, 0.75, PAL.egg, { bottom: 0, r: 0.06 });
  const pnl = group(con, { y: 0.88, z: 0.0, rx: -0.55 });
  box(pnl, 2.1, 0.06, 0.62, '#2B2840', { r: 0.02 });
  const scr = canvasTex(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#0E1F1A'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#6CFF9E'; ctx.lineWidth = 3; ctx.beginPath();
    for (let x = 0; x < w; x += 4) { const y = h * 0.62 - Math.exp(-((x - 130) ** 2) / 400) * 60 - Math.sin(x / 9) * 4; x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.stroke();
    ctx.fillStyle = '#6CFF9E'; ctx.font = `600 18px ${FONT_HEAD}`; ctx.fillText('NEUTRON FLUX', 10, 22);
  });
  plane(pnl, 0.9, 0.45, basic('#ffffff', { map: scr }), { y: 0.035, x: -0.45 });
  const bcols = ['#6CFF9E', '#FFD23F', '#7FF3FF', '#F49AC2'];
  for (let i = 0; i < 8; i++) cyl(pnl, 0.04, 0.04, 0.04, null, { mat: glow(bcols[i % 4], 0.9), x: 0.25 + (i % 4) * 0.14, y: 0.05, z: (i < 4 ? -0.1 : 0.08), seg: 10, cast: false });
  const scramBtn = cyl(pnl, 0.1, 0.11, 0.08, null, { mat: glow('#FF3B3B', 0.8), x: 0.85, y: 0.07, z: 0, seg: 16 });
  scramBtn.userData.dynamic = true;
  colliderFrom(con, 0.02);
  spot('college-console', { label: 'Reactor console', verb: 'Use', x: rx, z: -2.5, y: 1.8, radius: 1.7, room: 'college',
    hit: { w: 2.3, h: 1.4, d: 1.0, x: rx, z: -3.55, y: 0.7 }, mz: -2.4 });

  carpet(11.2, -3.4, 4.8, 3.8);
  bed(S(), { x: 10.25, z: WALL_N + 1.33, blanket: blanketTex('#3FA7A1', '#E8FFF9', 'atoms') });
  const lamp = floorLamp(S(), { x: 12.25, z: -13.3 });
  lampSpot(lamp, 12.25, -13.3, 'college');
  photoSpot('college', 13.95, 'College', 'college');
  mirror(world.scene, { x: 15.7, z: WALL_N + 0.06, room: 'college' });
  bookshelf(S(), { x: 17.8, z: WALL_N + 0.21, label: 'READ', labelColor: '#3FA7A1' });
  spot('college-shelf-read', { label: "Books I've read", verb: 'Browse', x: 17.8, z: -12.2, y: 2.6, radius: 1.3, room: 'college',
    hit: { w: 1.4, h: 2.2, d: 0.5, x: 17.8, z: WALL_N + 0.21, y: 1.1 }, mz: -12.3 });
  bookshelf(S(), { x: 19.6, z: WALL_N + 0.21, label: 'TO READ', labelColor: PAL.ochre });
  spot('college-shelf-toread', { label: 'Books to read', verb: 'Browse', x: 19.6, z: -12.2, y: 2.6, radius: 1.3, room: 'college',
    hit: { w: 1.4, h: 2.2, d: 0.5, x: 19.6, z: WALL_N + 0.21, y: 1.1 }, mz: -12.3 });
  bookPile(S(), { x: 9.35, z: -8.6, n: 3 });
  bookPile(S(), { x: 21.8, z: -0.9, n: 2 });
  const card = signTex(256, 96, { bg: '#FFF6E6', radius: 12, lines: [{ text: 'fiction · non-fiction', size: 26, color: PAL.ink }] });
  plane(S(), 0.62, 0.23, lambert('#ffffff', { map: card }), { stand: true, x: 9.4, y: 0.55, z: -7.95, rx: -0.3 });

  // cooling tower with steam
  const tprof = [[0.95, 0], [0.82, 0.5], [0.62, 1.3], [0.6, 1.6], [0.66, 2.25], [0.6, 2.25], [0.54, 1.6], [0.56, 1.3], [0.76, 0.5], [0.89, 0.02]]
    .map(([x, y]) => new THREE.Vector2(x, y));
  const tower = new THREE.Mesh(new THREE.LatheGeometry(tprof, 32), lambert('#DCD8E6'));
  tower.position.set(22.6, 0, -12.4); tower.castShadow = tower.receiveShadow = true;
  S().add(tower);
  torus(S(), 0.635, 0.05, '#E06464', { x: 22.6, y: 2.05, z: -12.4, rx: Math.PI / 2, tseg: 28 });
  world.circles.push({ x: 22.6, z: -12.4, r: 0.95 });
  const steam = [];
  for (let i = 0; i < 9; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.dot, transparent: true, opacity: 0, depthWrite: false }));
    s.userData.t = i / 9;
    world.scene.add(s); steam.push(s);
  }
  onUpdate((dt) => {
    for (const s of steam) {
      s.userData.t += dt * 0.22; if (s.userData.t > 1) s.userData.t -= 1;
      const k = s.userData.t;
      s.position.set(22.6 + Math.sin(k * 5) * 0.15 + k * 0.4, 2.3 + k * 2.4, -12.4 - k * 0.3);
      s.scale.setScalar(0.7 + k * 1.6);
      s.material.opacity = Math.sin(k * Math.PI) * 0.6;
    }
  });

  tv(S(), { x: 23.5, z: -2.4, ry: -Math.PI / 2 });
  spot('college-tv', { label: 'TV', verb: 'Watch', x: 22.0, z: -2.4, y: 2.0, radius: 1.6, room: 'college',
    hit: { w: 0.7, h: 1.6, d: 1.8, x: 23.4, z: -2.4, y: 0.8 }, mx: 21.9 });
  desk(S(), { x: 8.57, z: -4.3, ry: Math.PI / 2, screen: 'cv' });
  spot('college-laptop', { label: 'Laptop', verb: 'Open', x: 10.0, z: -4.4, y: 1.6, radius: 1.6, room: 'college',
    hit: { w: 1.6, h: 1.3, d: 1.7, x: 8.9, z: -4.3, y: 0.6 }, mx: 10.2 });
  addNpc('ripple', 20.0, -4.3, -0.4, 'college');

  // radiation signs
  const radMat = lambert('#ffffff', { map: TEX.radiation, transparent: true });
  plane(S(), 0.7, 0.7, radMat, { stand: true, x: 8.16, y: 1.8, z: -8.8, ry: Math.PI / 2 });
  plane(S(), 0.6, 0.6, radMat, { stand: true, x: 23.84, y: 1.95, z: -9.8, ry: -Math.PI / 2 });
  const auth = signTex(512, 160, { bg: '#FFD23F', radius: 14, lines: [{ text: 'AUTHORISED', size: 44, color: '#1C1A24', weight: 700 }, { text: 'PERSONNEL ONLY', size: 40, color: '#1C1A24', weight: 700 }] });
  plane(S(), 1.0, 0.31, lambert('#ffffff', { map: auth }), { stand: true, x: 23.84, y: 1.3, z: -9.8, ry: -Math.PI / 2 });

  // the secret door: a faint glowing seam on the wall
  const seamMat = glow('#B79CE6', 0.9);
  const seam = group(world.scene, { x: 23.83, z: LAYOUT.doors.secretZ });
  for (const [w, h, y, z] of [[0.02, 2.1, 1.05, -1.05], [0.02, 2.1, 1.05, 1.05], [0.02, 0.02, 2.1, 0]]) {
    box(seam, 0.02, h, z === 0 ? 2.12 : 0.025, null, { mat: seamMat, y, z, cast: false });
    void w;
  }
  const door = house.secretDoor;
  spot('college-secret', {
    label: 'A strange wall', verb: 'Push', x: 22.9, z: LAYOUT.doors.secretZ, y: 2.4, radius: 1.5, room: 'college',
    hit: { w: 0.5, h: 2.4, d: 2.4, x: 23.9, z: LAYOUT.doors.secretZ, y: 1.2 }, mx: 22.95, mr: 0.6,
    onInteract: (it) => {
      if (world.secretOpen) return true;
      world.secretOpen = true;
      it.verb = 'Look'; it.label = 'Secret passage';
      world.events.dispatchEvent(new Event('secret-open'));
      const start = door.mesh.position.z;
      let k = 0;
      const stop = onUpdate((dt) => {
        if (k >= 1) return;
        k = Math.min(1, k + dt / 1.4);
        const e = 1 - Math.pow(1 - k, 3);
        door.mesh.position.z = start + e * 2.45;
        seam.position.z = LAYOUT.doors.secretZ + e * 2.45;
        seamMat.emissiveIntensity = 0.9 * (1 - e);
        if (k >= 1) { door.collider.enabled = false; world.events.dispatchEvent(new Event('nav-dirty')); }
      });
      void stop;
      return false;   // also show the panel
    },
  });
}

// ── THE SECRET ROOM ─────────────────────────────────────────────────────────
export function buildSecret(house) {
  const tex = canvasTex(1024, 360, () => {});
  const ctx = tex.userData.canvas.getContext('2d');
  const draw = (t) => {
    const w = 1024, h = 360;
    ctx.clearRect(0, 0, w, h);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.shadowColor = '#B79CE6'; ctx.shadowBlur = 30;
    ctx.fillStyle = '#F7F2FF'; ctx.font = `600 170px ${FONT_HEAD}`;
    ctx.fillText('FUTURE', w / 2, 140);
    ctx.shadowBlur = 12; ctx.font = `500 54px ${FONT_HEAD}`; ctx.fillStyle = '#CDBAF2';
    ctx.fillText('still in progress' + (Math.floor(t * 2) % 2 ? '_' : ' '), w / 2, 270);
    tex.needsUpdate = true;
  };
  draw(0);
  plane(world.scene, 6.4, 2.25, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }),
    { stand: true, x: 28, y: 1.45, z: -10.83, cast: false });
  // floating loading bar
  const lb = group(world.scene, { x: 28, y: 0.9, z: -7.2 });
  const frameMat = basic('#E9E1FF');
  for (const [w, h, x, y] of [[3.0, 0.04, 0, 0.16], [3.0, 0.04, 0, -0.16], [0.04, 0.36, -1.5, 0], [0.04, 0.36, 1.5, 0]]) box(lb, w, h, 0.04, null, { mat: frameMat, x, y, cast: false, receive: false });
  const fill = box(lb, 2.9, 0.24, 0.03, null, { mat: basic('#9F7AE8'), cast: false, receive: false });
  fill.geometry = fill.geometry.clone(); fill.geometry.translate(1.45, 0, 0); fill.position.x = -1.45;
  // dust
  const N = 160, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { pos[i * 3] = 24.4 + rand() * 7.2; pos[i * 3 + 1] = rand() * 2.5; pos[i * 3 + 2] = -10.6 + rand() * 7.2; }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: '#D9CCFF', size: 0.05, transparent: true, opacity: 0.8, depthWrite: false }));
  world.scene.add(dust);
  const halo = plane(world.scene, 5, 5, new THREE.MeshBasicMaterial({ map: TEX.dot, color: '#6B4FB8', transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }), { x: 28, y: 0.01, z: -7 });
  halo.renderOrder = 1;
  let acc = 0;
  onUpdate((dt, t, c) => {
    const inside = c.roomId === 'secret';
    const lid = house.lid;
    lid.material.opacity += ((inside ? 0 : 1) - lid.material.opacity) * (1 - Math.exp(-dt * 6));
    lid.visible = lid.material.opacity > 0.02;
    if (!inside && !world.secretOpen) return;
    acc += dt; if (acc > 0.25) { acc = 0; draw(t); }
    const k = (t * 0.08) % 1;
    fill.scale.x = Math.max(0.02, Math.min(0.72, k * 1.1));
    lb.position.y = 0.9 + Math.sin(t * 1.2) * 0.06;
    for (let i = 0; i < N; i++) { pos[i * 3 + 1] += dt * 0.05; if (pos[i * 3 + 1] > 2.5) pos[i * 3 + 1] = 0; }
    dg.attributes.position.needsUpdate = true;
  });
  const fut = spot('secret-future', { label: 'The future', verb: 'Look', x: 28, z: -6.4, y: 1.9, radius: 2.4, room: 'secret',
    hit: { w: 6.5, h: 2.6, d: 0.6, x: 28, z: -10.7, y: 1.3 }, mz: -6.0, mr: 0.7, enabled: false, ax: 28, az: -7.2, y: 1.5 });
  world.events.addEventListener('secret-open', () => { fut.enabled = true; });
}
