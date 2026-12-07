import * as THREE from 'three';
import {
  world, PAL, box, cyl, sphere, torus, plane, group, lambert, basic, glow,
  addCollider, colliderFrom, onUpdate, canvasTex, roundRect, signTex, rand, FONT_HEAD, FONT_BODY,
} from './core.js';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { TEX } from './textures.js';
import { spot } from './rooms.js';

const S = () => world.statics;
const NORTH = 0.15, EAST = 41.85;

// Open the top-south quarter of a cylinder whose axis runs along x.
function shell(parent, r, len, mat, seg = 48) {
  const g = new THREE.CylinderGeometry(r, r, len, seg, 1, true, Math.PI / 2, Math.PI * 1.5);
  g.rotateZ(Math.PI / 2);
  const m = new THREE.Mesh(g, mat);
  m.castShadow = true; m.receiveShadow = true;
  parent.add(m);
  return m;
}
function endRing(parent, r0, r1, x, mat, seg = 6) {
  // ring lies in XY; turned to face x it maps (cosθ, sinθ) → (y, z) = (sinθ, −cosθ),
  // so θ ∈ (π, 2.5π) leaves the same top-south quarter open as the shells
  const g = new THREE.RingGeometry(r0, r1, seg, 1, Math.PI, Math.PI * 1.5);
  const m = new THREE.Mesh(g, mat);
  m.rotation.y = Math.PI / 2;
  m.position.x = x;
  parent.add(m);
  return m;
}

// Shared event: tracks drawn both in 3D and on the wall-mounted event display.
function makeEvent() {
  const tracks = [];
  const n = 5 + Math.floor(rand() * 5);
  for (let i = 0; i < n; i++) {
    const phi = rand() * Math.PI * 2, q = rand() < 0.5 ? -1 : 1;
    const Rc = 0.45 + rand() * 2.6, tanL = (rand() - 0.5) * 1.1;
    const pts = [];
    let reached = false;
    for (let k = 0; k <= 60; k++) {
      const a = (k / 60) * Math.PI * 1.2;
      const u = Rc * (Math.cos(phi) * Math.sin(a) - q * Math.sin(phi) * (1 - Math.cos(a)));
      const v = Rc * (Math.sin(phi) * Math.sin(a) + q * Math.cos(phi) * (1 - Math.cos(a)));
      const x = Rc * a * tanL;
      if (Math.hypot(u, v) > 1.2 || Math.abs(x) > 1.4) { reached = Math.hypot(u, v) > 1.2; break; }
      pts.push(new THREE.Vector3(x, u, v));
    }
    if (pts.length > 3) tracks.push({ pts, q, reached });
  }
  const photons = [];
  for (let i = 0; i < 2; i++) {
    const phi = rand() * Math.PI * 2, tanL = (rand() - 0.5) * 0.8;
    photons.push(new THREE.Vector3(1.24 * tanL, 1.24 * Math.cos(phi), 1.24 * Math.sin(phi)));
  }
  return { tracks, photons };
}

export function buildLab(house) {
  const cx = 33, cz = 7.3, cy = 1.72, SC = 0.82;
  const half = 1.8 * SC;
  // ── the Belle II detector model ──
  const det = group(world.scene, { x: cx, y: cy, z: cz, s: SC });
  const metal = new THREE.MeshStandardMaterial({ color: '#8E94A6', roughness: 0.45, metalness: 0.6, side: THREE.DoubleSide });
  const klmA = new THREE.MeshLambertMaterial({ color: '#4E5363', side: THREE.DoubleSide, flatShading: true });
  const klmB = new THREE.MeshLambertMaterial({ color: '#626879', side: THREE.DoubleSide, flatShading: true });
  shell(det, 2.05, 3.6, klmA, 6);             // octagonal iron yoke (6 of 8 sides; one quarter cut away)
  shell(det, 1.66, 3.6, klmB, 6);
  for (const sx of [-1, 1]) endRing(det, 1.66, 2.05, sx * 1.8, klmA, 6);
  const rFace = 2.05 * Math.cos(Math.PI / 8) + 0.02;
  for (let i = 0; i < 6; i++) {               // green stripes on the KLM faces
    const a = Math.PI / 2 + (i + 0.5) * (Math.PI * 1.5 / 6);
    box(det, 3.6, 0.04, 0.5, null, { mat: lambert('#56B489'), y: Math.sin(a) * rFace, z: Math.cos(a) * rFace, rx: Math.PI / 2 - a, cast: false });
  }
  shell(det, 1.45, 3.2, metal, 48);
  for (const sx of [-1, 1]) endRing(det, 1.2, 1.45, sx * 1.6, metal, 36);
  // ECL crystals
  const eclMat = lambert('#F2A65A', { emissive: '#7A3A10', emissiveIntensity: 0.35 });
  for (let i = 0; i < 28; i++) {
    const a = Math.PI / 2 + (i + 0.5) * (Math.PI * 1.5 / 28);
    box(det, 2.9, 0.17, 0.2, null, { mat: eclMat, y: Math.sin(a) * 1.29, z: Math.cos(a) * 1.29, rx: Math.PI / 2 - a, cast: false });
  }
  shell(det, 1.13, 2.7, new THREE.MeshLambertMaterial({ color: '#7FCBE0', emissive: '#2A8FA8', emissiveIntensity: 0.25, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false }), 40);
  shell(det, 1.04, 2.5, new THREE.MeshLambertMaterial({ color: '#9CC9F2', transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false }), 40);
  shell(det, 0.5, 2.3, new THREE.MeshLambertMaterial({ color: '#9CC9F2', transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }), 32);
  shell(det, 0.38, 1.1, new THREE.MeshLambertMaterial({ color: '#4FB3A9', side: THREE.DoubleSide }), 28);
  shell(det, 0.25, 0.9, new THREE.MeshLambertMaterial({ color: '#56C2B6', side: THREE.DoubleSide }), 24);
  shell(det, 0.12, 0.5, new THREE.MeshLambertMaterial({ color: '#D9B45A', side: THREE.DoubleSide }), 20);
  const ip = sphere(det, 0.07, null, { mat: glow('#FFFFFF', 2), seg: 10, cast: false });
  const ipGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.dot, transparent: true, opacity: 0.0, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }));
  ipGlow.renderOrder = 10;
  det.add(ipGlow);
  void ip;
  // cradles
  for (const sx of [-0.95, 0.95]) box(S(), 0.42, 0.42, 2.4, '#8A8FA0', { x: cx + sx, z: cz, bottom: 0, r: 0.04 });
  addCollider(cx - half - 0.05, cx + half + 0.05, cz - 2.05 * SC, cz + 2.05 * SC, 'detector');
  // beam pipe with travelling bunches (e− from the west at 7 GeV, e+ from the east at 4 GeV)
  const pipeL = 5.4;
  for (const sx of [-1, 1]) {
    cyl(S(), 0.06, 0.06, pipeL, PAL.metal, { x: cx + sx * (half + pipeL / 2), y: cy, z: cz, rz: Math.PI / 2, seg: 10 });
    cyl(S(), 0.025, 0.025, pipeL, null, { mat: glow(sx < 0 ? '#4FA8FF' : '#FF5FB8', 1.3), x: cx + sx * (half + pipeL / 2), y: cy, z: cz, rz: Math.PI / 2, seg: 6, cast: false });
    const end = cx + sx * (half + pipeL);
    box(S(), 0.3, cy - 0.06, 0.3, '#8A8FA0', { x: end - sx * 0.4, z: cz, bottom: 0 });
    addCollider(Math.min(cx + sx * half, end), Math.max(cx + sx * half, end), cz - 0.2, cz + 0.2, 'pipe');
    const lbl = signTex(512, 128, { bg: '#1E1A33', radius: 20, lines: [{ text: sx < 0 ? 'e⁻ beam · 7 GeV' : 'e⁺ beam · 4 GeV', size: 54, color: sx < 0 ? '#8CC8FF' : '#FF9BD2' }] });
    plane(S(), 1.25, 0.31, basic('#ffffff', { map: lbl }), { stand: true, x: end - sx * 0.4, y: cy + 0.42, z: cz + 0.16 });
  }
  const bunches = [-1, 1].map((sx) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: sx < 0 ? TEX.dotCyan : TEX.dotPink, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }));
    sp.scale.setScalar(0.42); sp.renderOrder = 9;
    world.scene.add(sp);
    return { sp, sx };
  });

  // 3D tracks (thick lines drawn on top, like an x-ray event display)
  const lines = [];
  for (let i = 0; i < 10; i++) {
    const mat = new LineMaterial({ color: 0x4FE3FF, linewidth: 3.5, transparent: true, opacity: 0, depthTest: false, worldUnits: false });
    const l = new Line2(new LineGeometry(), mat);
    l.renderOrder = 11; l.frustumCulled = false; l.visible = false;
    det.add(l); lines.push(l);
  }
  const hitMat = new THREE.MeshBasicMaterial({ color: '#FFD27A', transparent: true, opacity: 0, depthTest: false });
  const hits = [];
  for (let i = 0; i < 12; i++) {
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), hitMat);
    h.renderOrder = 11; h.visible = false; det.add(h); hits.push(h);
  }

  // ── wall-mounted event display (same event, transverse view) ──
  const evTex = canvasTex(640, 400, () => {});
  const ectx = evTex.userData.canvas.getContext('2d');
  function drawDisplay(ev, k = 1) {
    const w = 640, h = 400, ox = 230, oy = 210, R = 150;
    ectx.fillStyle = '#0B0F1E'; ectx.fillRect(0, 0, w, h);
    ectx.strokeStyle = 'rgba(160,190,255,0.25)'; ectx.lineWidth = 1.5;
    for (const r of [0.12, 0.25, 0.38, 0.5, 1.04]) { ectx.beginPath(); ectx.arc(ox, oy, r * R, 0, Math.PI * 2); ectx.stroke(); }
    ectx.strokeStyle = 'rgba(242,166,90,0.35)'; ectx.lineWidth = 12;
    ectx.beginPath(); ectx.arc(ox, oy, 1.29 * R, 0, Math.PI * 2); ectx.stroke();
    ectx.strokeStyle = 'rgba(160,170,190,0.35)'; ectx.lineWidth = 2;
    ectx.beginPath();
    for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI * 2 + Math.PI / 8; const x = ox + Math.cos(a) * 1.85 * R / Math.cos(Math.PI / 8) * 0.92, y = oy + Math.sin(a) * 1.85 * R / Math.cos(Math.PI / 8) * 0.92; i ? ectx.lineTo(x, y) : ectx.moveTo(x, y); }
    ectx.stroke();
    if (ev) {
      ectx.lineWidth = 2.5;
      for (const t of ev.tracks) {
        ectx.strokeStyle = t.q > 0 ? '#FF6FD8' : '#4FE3FF';
        ectx.beginPath();
        const n = Math.max(2, Math.floor(t.pts.length * k));
        for (let i = 0; i < n; i++) { const p = t.pts[i]; const x = ox + p.y * R, y = oy - p.z * R; i ? ectx.lineTo(x, y) : ectx.moveTo(x, y); }
        ectx.stroke();
        if (t.reached && k >= 1) { const p = t.pts[t.pts.length - 1]; ectx.fillStyle = '#FFD27A'; ectx.fillRect(ox + p.y * R * 1.08 - 6, oy - p.z * R * 1.08 - 6, 12, 12); }
      }
      if (k >= 1) {
        ectx.setLineDash([6, 6]); ectx.strokeStyle = '#FFE680'; ectx.lineWidth = 2;
        for (const g of ev.photons) {
          const a = Math.atan2(g.z, g.y);
          ectx.beginPath(); ectx.moveTo(ox, oy); ectx.lineTo(ox + Math.cos(a) * 1.29 * R, oy - Math.sin(a) * 1.29 * R); ectx.stroke();
          ectx.fillStyle = '#FFE680'; ectx.fillRect(ox + Math.cos(a) * 1.29 * R - 7, oy - Math.sin(a) * 1.29 * R - 7, 14, 14);
        }
        ectx.setLineDash([]);
      }
    }
    ectx.fillStyle = '#E9EEFF'; ectx.font = `600 22px ${FONT_HEAD}`; ectx.textAlign = 'left';
    ectx.fillText('Belle II', 430, 52);
    ectx.font = `500 16px ${FONT_HEAD}`; ectx.fillStyle = '#9FB0D8';
    ectx.fillText('event display', 430, 76);
    ectx.fillText('(simulated)', 430, 98);
    ectx.fillStyle = '#4FE3FF'; ectx.fillRect(430, 300, 14, 4); ectx.fillStyle = '#9FB0D8'; ectx.fillText('negative', 452, 307);
    ectx.fillStyle = '#FF6FD8'; ectx.fillRect(430, 326, 14, 4); ectx.fillStyle = '#9FB0D8'; ectx.fillText('positive', 452, 333);
    ectx.fillStyle = '#FFE680'; ectx.fillRect(430, 352, 14, 4); ectx.fillStyle = '#9FB0D8'; ectx.fillText('photons (π⁰ → γγ)', 452, 359);
    evTex.needsUpdate = true;
  }
  drawDisplay(null);
  const scr = group(world.scene, { x: 33.3, y: 1.55, z: NORTH + 0.05 });
  box(scr, 2.72, 1.74, 0.08, '#1E1A2E', { r: 0.03 });
  plane(scr, 2.56, 1.6, basic('#ffffff', { map: evTex }), { stand: true, z: 0.045, cast: false });
  house.labNorth.attachments.push(scr);

  // collision cycle: bunches fly in, collide, an event appears
  let cyc = 0, ev = null, evAge = 99;
  const tmpV = new THREE.Vector3();
  onUpdate((dt, t, ctx) => {
    const near = ctx.playerPos && Math.abs(ctx.playerPos.x - cx) < 22 && Math.abs(ctx.playerPos.z - cz) < 16;
    cyc += dt;
    const period = 3.4, fly = 1.1;
    const ph = cyc % period;
    for (const b of bunches) {
      if (ph < fly) {
        const k = ph / fly;
        b.sp.visible = true;
        b.sp.position.set(cx + b.sx * (half + pipeL) * (1 - k), cy, cz);
        b.sp.material.opacity = 0.9;
      } else b.sp.visible = false;
    }
    if (ph >= fly && ph - dt < fly && near) {
      ev = makeEvent(); evAge = 0;
      world.events.dispatchEvent(new Event('collision'));
    }
    evAge += dt;
    ipGlow.material.opacity = Math.max(0, 1 - evAge * 3);
    ipGlow.scale.setScalar(0.4 + evAge * 2);
    if (!ev) return;
    const grow = Math.min(1, evAge / 0.45);
    const fade = evAge < 1.6 ? 1 : Math.max(0, 1 - (evAge - 1.6) / 0.6);
    let hi = 0;
    lines.forEach((l, i) => {
      const tr = ev.tracks[i];
      if (!tr) { l.visible = false; return; }
      if (l.userData.ev !== ev) {
        const geo = new LineGeometry();
        geo.setPositions(tr.pts.flatMap((p) => [p.x, p.y, p.z]));
        l.geometry.dispose();
        l.geometry = geo;
        l.userData.segs = geo.instanceCount;
        l.material.color.set(tr.q > 0 ? '#FF6FD8' : '#4FE3FF');
        l.userData.ev = ev;
      }
      l.visible = true;
      l.geometry.instanceCount = Math.max(1, Math.floor(l.userData.segs * grow));
      l.material.opacity = fade;
      if (tr.reached && grow >= 1 && hi < hits.length) {
        tmpV.copy(tr.pts[tr.pts.length - 1]).multiplyScalar(1.08);
        hits[hi].position.copy(tmpV); hits[hi].visible = true; hi++;
      }
    });
    if (grow >= 1) for (const g of ev.photons) if (hi < hits.length) { hits[hi].position.copy(g); hits[hi].visible = true; hi++; }
    for (let i = hi; i < hits.length; i++) hits[i].visible = false;
    hitMat.opacity = fade * 0.9;
    if (evAge < 0.5 || (evAge > 0.5 && evAge - dt <= 0.5)) drawDisplay(ev, grow);
  });
  spot('lab-belle2', { label: 'Belle II detector', verb: 'Read', x: cx, z: cz + 2.45, y: 3.2, radius: 2.3, room: 'lab',
    hit: { w: 3, h: 3, d: 3, x: cx, z: cz, y: 1.5 }, mz: cz + 2.4, mr: 0.7 });

  const labLight = new THREE.PointLight('#DDE6FF', 12, 15, 1.5);
  labLight.position.set(30.5, 3.4, 3.0);
  world.scene.add(labLight);

  // caution sign
  const cs = group(S(), { x: 29.6, z: 10.0, ry: 0.25 });
  box(cs, 0.06, 1.0, 0.06, '#2E2A3D', { bottom: 0 });
  const ct = signTex(256, 256, { bg: '#FFD23F', radius: 18, border: { color: '#1C1A24', width: 10 }, lines: [
    { text: 'CAUTION', size: 44, color: '#1C1A24', weight: 700 }, { text: '1.5 T', size: 64, color: '#1C1A24', weight: 700 }, { text: 'magnetic field', size: 28, color: '#1C1A24', weight: 600 }] });
  plane(cs, 0.55, 0.55, lambert('#ffffff', { map: ct }), { stand: true, y: 1.15, z: 0.04 });

  // ── blackboard: what is CP violation ──
  const bb = canvasTex(1024, 512, (ctx, w, h) => {
    ctx.fillStyle = '#22382E'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    for (let i = 0; i < 40; i++) ctx.fillRect(rand() * w, rand() * h, 60 + rand() * 120, 4);
    ctx.fillStyle = 'rgba(245,245,235,0.92)'; ctx.textBaseline = 'top';
    ctx.font = `600 44px ${FONT_HEAD}`; ctx.fillText('CP violation', 40, 30);
    ctx.font = `500 32px ${FONT_HEAD}`;
    ctx.fillText('C: particle ↔ antiparticle      P: mirror', 40, 100);
    ctx.fillText('A_CP = (Γ − Γ̄) / (Γ + Γ̄)', 40, 160);
    ctx.fillText('ΔA_CP = A_CP(K⁺K⁻) − A_CP(π⁺π⁻)', 40, 220);
    ctx.fillText('= (−15.4 ± 2.9) × 10⁻⁴    LHCb, 2019', 70, 270);
    ctx.fillStyle = 'rgba(255,214,140,0.92)';
    ctx.fillText('next: D⁰ → K⁺K⁻π⁰,  D⁰ → π⁺π⁻π⁰', 40, 340);
    ctx.fillText('π⁰ → γγ', 600, 395);
    ctx.strokeStyle = 'rgba(245,245,235,0.8)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(560, 418); ctx.lineTo(590, 410); ctx.stroke();
    ctx.beginPath(); ctx.arc(860, 140, 60, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(860, 60); ctx.lineTo(860, 220); ctx.setLineDash([8, 8]); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(245,245,235,0.9)'; ctx.font = `500 24px ${FONT_HEAD}`;
    ctx.fillText('matter | antimatter', 762, 236);
  });
  const bbg = group(world.scene, { x: 27.7, y: 1.5, z: NORTH + 0.04 });
  box(bbg, 3.2, 1.7, 0.07, '#8A6A45', { r: 0.03 });
  plane(bbg, 3.04, 1.52, lambert('#ffffff', { map: bb }), { stand: true, z: 0.04 });
  box(bbg, 3.0, 0.05, 0.12, '#8A6A45', { y: -0.82, z: 0.06 });
  house.labNorth.attachments.push(bbg);
  spot('lab-cpv', { label: 'Blackboard', verb: 'Read', x: 27.7, z: 1.4, y: 2.6, radius: 1.9, room: 'lab',
    hit: { w: 3.2, h: 1.8, d: 0.3, x: 27.7, y: 1.5, z: NORTH + 0.1 }, mz: 1.3 });

  // ── poster: why it matters ──
  const pt = canvasTex(400, 520, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#141B3A'); g.addColorStop(1, '#2B1D4A');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 120; i++) { ctx.fillStyle = `rgba(255,255,255,${rand() * 0.8})`; ctx.fillRect(rand() * w, rand() * h * 0.55, 2, 2); }
    ctx.fillStyle = '#F4C2C2'; ctx.beginPath(); ctx.arc(w / 2, 190, 90, Math.PI / 2, Math.PI * 1.5); ctx.fill();
    ctx.strokeStyle = 'rgba(244,194,194,0.5)'; ctx.lineWidth = 3; ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.arc(w / 2, 190, 90, -Math.PI / 2, Math.PI / 2); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center';
    ctx.font = `600 36px ${FONT_HEAD}`; ctx.fillText('Where did all the', w / 2, 340); ctx.fillText('antimatter go?', w / 2, 382);
    ctx.font = `500 20px ${FONT_HEAD}`; ctx.fillStyle = '#C9BEEA';
    ctx.fillText('Sakharov, 1967: you need', w / 2, 438); ctx.fillText('CP violation to make a universe', w / 2, 464); ctx.fillText('out of matter', w / 2, 490);
  });
  const pg = group(world.scene, { x: 39.3, y: 1.55, z: NORTH + 0.04 });
  box(pg, 1.6, 2.06, 0.05, '#1E1A2E', { r: 0.02 });
  plane(pg, 1.5, 1.95, lambert('#ffffff', { map: pt }), { stand: true, z: 0.03 });
  house.labNorth.attachments.push(pg);
  spot('lab-why', { label: 'Poster', verb: 'Read', x: 39.3, z: 1.4, y: 2.8, radius: 1.7, room: 'lab',
    hit: { w: 1.6, h: 2.1, d: 0.3, x: 39.3, y: 1.55, z: NORTH + 0.1 }, mz: 1.3 });

  // ── thesis desk with a Dalitz plot on the monitor ──
  const dz = 9.7;
  const dk = group(S(), { x: EAST - 0.45, z: dz, ry: -Math.PI / 2 });
  box(dk, 1.9, 0.07, 0.85, PAL.egg, { bottom: 0.74, r: 0.03 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(dk, 0.06, 0.74, 0.06, PAL.eggShade, { x: sx * 0.88, z: sz * 0.36, bottom: 0 });
  box(dk, 0.08, 0.36, 0.08, '#2E2A3D', { y: 0.98, z: -0.18 });
  box(dk, 1.16, 0.72, 0.05, '#1E1A2E', { y: 1.42, z: -0.2, r: 0.02 });
  const dal = canvasTex(400, 260, (ctx, w, h) => {
    ctx.fillStyle = '#FAFAF7'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#3A3550'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(50, 20); ctx.lineTo(50, 220); ctx.lineTo(300, 220); ctx.stroke();
    ctx.fillStyle = 'rgba(90,70,170,0.55)';
    for (let i = 0; i < 1400; i++) {
      let x = rand(), y = rand();
      if (rand() < 0.35) x = 0.28 + (rand() - 0.5) * 0.06;
      else if (rand() < 0.35) y = 0.28 + (rand() - 0.5) * 0.06;
      if (x + y > 1.05 || (x - 0.5) ** 2 + (y - 0.5) ** 2 > 0.3) continue;
      ctx.fillRect(55 + x * 235, 215 - y * 190, 2, 2);
    }
    ctx.fillStyle = '#3A3550'; ctx.font = `500 13px ${FONT_HEAD}`;
    ctx.fillText('m²(K⁺π⁰)', 230, 240); ctx.save(); ctx.translate(18, 120); ctx.rotate(-Math.PI / 2); ctx.fillText('m²(K⁻π⁰)', -30, 0); ctx.restore();
    ctx.font = `600 14px ${FONT_HEAD}`; ctx.fillText('D⁰ → K⁺K⁻π⁰', 300, 36);
    ctx.font = `500 12px ${FONT_HEAD}`; ctx.fillStyle = '#6A6080'; ctx.fillText('toy MC', 300, 56);
  });
  plane(dk, 1.08, 0.66, basic('#ffffff', { map: dal }), { stand: true, y: 1.42, z: -0.172, cast: false });
  box(dk, 0.42, 0.04, 0.3, '#F7F4EC', { bottom: 0.81, x: 0.6, z: 0.12, ry: 0.2 });
  box(dk, 0.4, 0.03, 0.29, '#EDE6D6', { bottom: 0.85, x: 0.62, z: 0.12, ry: 0.32 });
  cyl(dk, 0.05, 0.045, 0.11, '#C9772B', { x: -0.7, bottom: 0.81, z: 0.15, seg: 12 });
  const ch = group(dk, { z: 0.65, ry: Math.PI });
  box(ch, 0.5, 0.08, 0.5, '#3A3550', { bottom: 0.44, r: 0.03 });
  box(ch, 0.5, 0.6, 0.07, '#3A3550', { bottom: 0.5, z: -0.23, r: 0.03 });
  cyl(ch, 0.04, 0.04, 0.42, '#2E2A3D', { bottom: 0.02, seg: 8 });
  colliderFrom(dk, 0.02);
  spot('lab-thesis', { label: 'Thesis desk', verb: 'Read', x: EAST - 1.9, z: dz, y: 2.3, radius: 1.8, room: 'lab',
    hit: { w: 1.4, h: 1.6, d: 2.0, x: EAST - 0.5, z: dz, y: 0.9 }, mx: EAST - 2.0 });

  // ── computing rack (KEKCC) with blinking LEDs ──
  const rz = 3.3;
  const rk = group(S(), { x: EAST - 0.42, z: rz, ry: -Math.PI / 2 });
  box(rk, 0.9, 2.1, 0.8, '#23212F', { bottom: 0, r: 0.03 });
  const ledTex = canvasTex(128, 256, () => {});
  const lctx = ledTex.userData.canvas.getContext('2d');
  const drawLeds = () => {
    lctx.fillStyle = '#0D0C14'; lctx.fillRect(0, 0, 128, 256);
    for (let r = 0; r < 12; r++) {
      lctx.fillStyle = '#1A1826'; lctx.fillRect(8, 8 + r * 20, 112, 16);
      for (let c = 0; c < 6; c++) if (rand() < 0.55) { lctx.fillStyle = rand() < 0.8 ? '#5CFF9D' : '#FFB347'; lctx.fillRect(14 + c * 8, 13 + r * 20, 4, 5); }
    }
    ledTex.needsUpdate = true;
  };
  drawLeds();
  const ledMat = new THREE.MeshLambertMaterial({ color: '#111111', emissive: '#ffffff', emissiveMap: ledTex });
  const lp = plane(rk, 0.78, 1.95, ledMat, { stand: true, y: 1.05, z: 0.405, cast: false });
  lp.userData.dynamic = true;
  let ledT = 0;
  onUpdate((dt) => { ledT += dt; if (ledT > 0.35) { ledT = 0; drawLeds(); } });
  const kt = signTex(256, 64, { bg: '#2E2A3D', radius: 10, lines: [{ text: 'KEKCC', size: 40, color: '#CFC8EA' }] });
  plane(rk, 0.6, 0.15, basic('#ffffff', { map: kt }), { stand: true, y: 2.2, z: 0.3, cast: false });
  colliderFrom(rk, 0.02);
  spot('lab-ehep', { label: 'Computing rack', verb: 'Read', x: EAST - 1.7, z: rz, y: 2.5, radius: 1.7, room: 'lab',
    hit: { w: 0.9, h: 2.2, d: 1.0, x: EAST - 0.45, z: rz, y: 1.1 }, mx: EAST - 1.8 });

  // ── detector bench (BARC): oscilloscope with scintillator pulses + an annular avalanche counter ──
  const bx = 28.4, bz = 12.95;
  const bench = group(S(), { x: bx, z: bz });
  box(bench, 2.5, 0.07, 0.8, PAL.egg, { bottom: 0.78, r: 0.03 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(bench, 0.06, 0.78, 0.06, PAL.eggShade, { x: sx * 1.18, z: sz * 0.33, bottom: 0 });
  box(bench, 0.62, 0.4, 0.42, '#5C6170', { x: -0.55, bottom: 0.85, r: 0.03 });
  const osc = canvasTex(256, 160, (ctx, w, h) => {
    ctx.fillStyle = '#061410'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(80,200,140,0.2)'; ctx.lineWidth = 1;
    for (let i = 1; i < 8; i++) { ctx.beginPath(); ctx.moveTo(i * 32, 0); ctx.lineTo(i * 32, h); ctx.stroke(); }
    for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(0, i * 32); ctx.lineTo(w, i * 32); ctx.stroke(); }
    for (const [col, tail] of [['#6CFF9E', 18], ['#FFD27A', 55]]) {
      ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.beginPath();
      for (let x = 0; x < w; x++) { const t = x - 40; const y = t < 0 ? 0 : (1 - Math.exp(-t / 3)) * Math.exp(-t / tail); const py = 120 - y * 95; x ? ctx.lineTo(x, py) : ctx.moveTo(x, py); }
      ctx.stroke();
    }
  });
  plane(bench, 0.5, 0.3, basic('#ffffff', { map: osc }), { stand: true, x: -0.6, y: 1.06, z: 0.215, cast: false });
  const ring = torus(bench, 0.26, 0.055, '#D9B45A', { x: 0.45, y: 1.2, rx: 0.2, tseg: 40 });
  ring.scale.z = 0.5;
  box(bench, 0.05, 0.3, 0.05, '#2E2A3D', { x: 0.45, bottom: 0.85 });
  const bl = signTex(512, 96, { bg: '#F6F1E7', radius: 12, lines: [{ text: 'BARC 2026 · APPAC + pulse-shape discrimination', size: 28, color: PAL.ink, weight: 500 }] });
  plane(bench, 1.5, 0.28, lambert('#ffffff', { map: bl }), { x: 0.3, y: 0.85, z: 0.25, rx: -0.9, cast: false });
  colliderFrom(bench, 0.02);

  // ── SuperKEKB ring model ──
  const rm = group(S(), { x: 37.2, z: 12.7 });
  box(rm, 1.0, 0.9, 1.0, PAL.egg, { bottom: 0, r: 0.04 });
  torus(rm, 0.36, 0.022, '#4FA8FF', { y: 0.96, rx: Math.PI / 2, tseg: 48 });
  torus(rm, 0.39, 0.022, '#FF5FB8', { y: 0.98, rx: Math.PI / 2, tseg: 48 });
  cyl(rm, 0.07, 0.07, 0.12, '#626879', { x: 0, z: 0.375, y: 1.0, rz: Math.PI / 2, seg: 10 });
  const rt = signTex(512, 96, { bg: '#F6F1E7', radius: 12, lines: [{ text: 'SuperKEKB · 3 km ring (model)', size: 32, color: PAL.ink, weight: 500 }] });
  plane(rm, 0.95, 0.18, lambert('#ffffff', { map: rt }), { stand: true, y: 0.62, z: 0.505, cast: false });
  colliderFrom(rm, 0.02);
}
