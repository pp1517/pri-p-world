import * as THREE from 'three';
import {
  world, box, cyl, sphere, torus, plane, group, lambert, basic, glow,
  addCollider, colliderFrom, onUpdate, canvasTex, roundRect, rand, FONT_HEAD, FONT_NEON,
} from './core.js';
import { TEX } from './textures.js';
import { spot } from './rooms.js';

const S = () => world.statics;
const W = -43.85, E = -26.15, N = 0.15, SO = 13.85;
const PINK = '#FF3FD0', CYAN = '#29E7FF', VIOLET = '#9B6BFF';
const DARK = '#1A1530', DARK2 = '#241C3E';

function neonSign(text, { w = 3.2, h = 0.8, color = PINK, size = 120, font = FONT_NEON } = {}) {
  const t = canvasTex(1024, Math.round(1024 * h / w), (ctx, cw, ch) => {
    ctx.clearRect(0, 0, cw, ch);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `700 ${size}px ${font}`;
    ctx.shadowColor = color; ctx.shadowBlur = 40; ctx.fillStyle = color;
    ctx.fillText(text, cw / 2, ch / 2 + 6);
    ctx.shadowBlur = 12; ctx.fillStyle = '#FFFFFF'; ctx.globalAlpha = 0.85;
    ctx.fillText(text, cw / 2, ch / 2 + 6);
    ctx.globalAlpha = 1;
  });
  const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  mesh.renderOrder = 3;
  return mesh;
}
function glowPlane(w, h, tex, opacity = 0.5) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
  m.renderOrder = 2;
  return m;
}
function neonBar(parent, len, color, o = {}) {
  return box(parent, o.alongZ ? 0.05 : len, o.h || 0.05, o.alongZ ? len : 0.05, null, { mat: glow(color, 1.6), cast: false, receive: false, ...o });
}

export function buildGameRoom(house) {
  const cx = -35;
  // purple-magenta mood light
  const light = new THREE.PointLight('#B455FF', 14, 10.5, 1.4);
  light.position.set(cx, 2.4, 6.5);
  world.scene.add(light);

  // LED strips along the base of the walls
  neonBar(S(), 17.6, CYAN, { x: cx, y: 0.04, z: N + 0.04 });
  neonBar(S(), 13.6, CYAN, { x: W + 0.04, y: 0.04, z: 7, alongZ: true });
  neonBar(S(), 17.6, PINK, { x: cx, y: 0.04, z: SO - 0.04 });
  // corner neon tubes
  for (const [x, z, c] of [[W + 0.12, N + 0.12, PINK], [W + 0.12, SO - 0.12, CYAN], [E - 0.12, SO - 0.12, PINK]]) {
    cyl(S(), 0.035, 0.035, 2.3, null, { mat: glow(c, 1.8), x, z, bottom: 0.1, seg: 8, cast: false });
    const gp = glowPlane(1.0, 2.6, c === PINK ? TEX.dotPink : TEX.dotCyan, 0.35);
    gp.position.set(x, 1.25, z); gp.lookAt(x + 1, 1.25, z + 1);
    world.scene.add(gp);
  }

  // ── big neon sign on the north wall ──
  const sign = group(world.scene, { x: cx, y: 2.05, z: N + 0.05 });
  const s1 = neonSign('PRESS START', { w: 3.6, h: 0.72, color: PINK, size: 118 });
  sign.add(s1);
  const halo = glowPlane(4.6, 1.6, TEX.dotPink, 0.35); halo.position.z = -0.01; sign.add(halo);
  house.gameNorth.attachments.push(sign);
  let flick = 0;
  onUpdate((dt, t) => {
    flick -= dt;
    if (flick < 0) flick = 2 + rand() * 5;
    const off = flick < 0.12 && Math.sin(t * 90) > 0;
    s1.material.opacity = off ? 0.25 : 1;
    halo.material.opacity = off ? 0.08 : 0.3 + Math.sin(t * 2) * 0.05;
  });

  // ── gaming desk with three monitors ──
  const dz = N + 0.55;
  const desk = group(S(), { x: cx, z: dz });
  box(desk, 2.7, 0.06, 0.9, DARK, { bottom: 0.74, r: 0.02 });
  for (const sx of [-1, 1]) box(desk, 0.08, 0.74, 0.8, '#2B2345', { x: sx * 1.25, bottom: 0 });
  neonBar(desk, 2.6, CYAN, { y: 0.72, z: 0.44 });
  // screens
  const synth = canvasTex(320, 180, () => {});
  const sctx = synth.userData.canvas.getContext('2d');
  const drawSynth = (t) => {
    const w = 320, h = 180, hz = 92;
    const g = sctx.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, '#1A0B33'); g.addColorStop(1, '#5B1C6B');
    sctx.fillStyle = g; sctx.fillRect(0, 0, w, hz);
    const sun = sctx.createLinearGradient(0, 30, 0, hz); sun.addColorStop(0, '#FFD45E'); sun.addColorStop(1, '#FF3FD0');
    sctx.fillStyle = sun; sctx.beginPath(); sctx.arc(w / 2, hz, 44, Math.PI, 0); sctx.fill();
    sctx.fillStyle = '#1A0B33';
    for (let i = 0; i < 5; i++) sctx.fillRect(w / 2 - 50, hz - 8 - i * 9, 100, 2 + i * 0.6);
    sctx.fillStyle = '#0B0618'; sctx.fillRect(0, hz, w, h - hz);
    sctx.strokeStyle = '#FF3FD0'; sctx.lineWidth = 1.5;
    for (let i = -10; i <= 10; i++) { sctx.beginPath(); sctx.moveTo(w / 2 + i * 8, hz); sctx.lineTo(w / 2 + i * 60, h); sctx.stroke(); }
    const off = (t * 0.6) % 1;
    for (let k = 0; k < 8; k++) { const y = hz + Math.pow((k + off) / 8, 2) * (h - hz); sctx.beginPath(); sctx.moveTo(0, y); sctx.lineTo(w, y); sctx.stroke(); }
    synth.needsUpdate = true;
  };
  drawSynth(0);
  const codeTex = canvasTex(320, 180, (ctx, w, h) => {
    ctx.fillStyle = '#0C0A16'; ctx.fillRect(0, 0, w, h);
    const cols = ['#29E7FF', '#FF3FD0', '#B9A7FF', '#7CFFB2', '#E6E1FF'];
    for (let i = 0; i < 13; i++) {
      let x = 10 + (i % 4 === 0 ? 0 : 16);
      for (let k = 0; k < 4; k++) { const ww = 14 + rand() * 46; ctx.fillStyle = cols[Math.floor(rand() * cols.length)]; ctx.fillRect(x, 10 + i * 13, ww, 6); x += ww + 8; if (x > w - 30) break; }
    }
  });
  const hudTex = canvasTex(320, 180, (ctx, w, h) => {
    ctx.fillStyle = '#0C0A16'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#29E7FF'; ctx.lineWidth = 2;
    roundRect(ctx, 12, 12, 140, 90, 8); ctx.stroke();
    ctx.beginPath();
    for (let x = 0; x < 120; x++) { const y = 80 - Math.abs(Math.sin(x / 9) * 30) - x * 0.15; x ? ctx.lineTo(22 + x, y) : ctx.moveTo(22, y); }
    ctx.stroke();
    for (let i = 0; i < 4; i++) { ctx.fillStyle = '#2B2345'; ctx.fillRect(170, 18 + i * 22, 130, 10); ctx.fillStyle = i % 2 ? '#FF3FD0' : '#29E7FF'; ctx.fillRect(170, 18 + i * 22, 30 + rand() * 100, 10); }
    ctx.fillStyle = '#E6E1FF'; ctx.font = `700 22px ${FONT_NEON}`; ctx.fillText('144 FPS', 16, 150);
    ctx.fillStyle = '#7CFFB2'; ctx.font = `600 16px ${FONT_HEAD}`; ctx.fillText('ping 12 ms', 190, 150);
  });
  const mons = [[0, 0, synth], [-1.0, 0.38, codeTex], [1.0, -0.38, hudTex]];
  for (const [mx, ry, tex] of mons) {
    const m = group(desk, { x: mx, z: -0.12 + Math.abs(mx) * 0.12, ry });
    box(m, 0.1, 0.3, 0.1, '#2B2345', { bottom: 0.8 });
    box(m, 0.96, 0.56, 0.05, '#100C1E', { y: 1.38, r: 0.02 });
    const scr = plane(m, 0.9, 0.5, basic('#ffffff', { map: tex }), { stand: true, y: 1.38, z: 0.03, cast: false });
    scr.userData.dynamic = true;
  }
  const kb = canvasTex(256, 64, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    ['#FF3FD0', '#9B6BFF', '#29E7FF', '#7CFFB2', '#FFD45E', '#FF3FD0'].forEach((c, i, a) => g.addColorStop(i / (a.length - 1), c));
    ctx.fillStyle = '#0C0A16'; ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 0.85; ctx.fillStyle = g;
    for (let r = 0; r < 4; r++) for (let c = 0; c < 15; c++) ctx.fillRect(4 + c * 16.8, 4 + r * 15, 13, 11);
  });
  box(desk, 0.66, 0.03, 0.22, '#100C1E', { y: 0.79, z: 0.18 });
  const kbm = plane(desk, 0.62, 0.18, new THREE.MeshLambertMaterial({ color: '#000000', emissive: '#ffffff', emissiveMap: kb }), { y: 0.806, z: 0.18 });
  kbm.userData.dynamic = true;
  box(desk, 0.07, 0.03, 0.12, '#100C1E', { x: 0.5, y: 0.79, z: 0.2 });
  // PC tower with spinning RGB fans
  const pc = group(S(), { x: cx + 1.75, z: dz - 0.05 });
  box(pc, 0.36, 0.7, 0.62, '#0F0C1A', { bottom: 0, r: 0.02 });
  const fans = [];
  for (let i = 0; i < 3; i++) {
    const fm = new THREE.MeshLambertMaterial({ color: '#000000', emissive: i % 2 ? CYAN : PINK, emissiveIntensity: 1.6 });
    const f = torus(world.scene, 0.09, 0.016, null, { mat: fm, x: cx + 1.75, y: 0.16 + i * 0.2, z: dz + 0.26, tseg: 24, cast: false });
    fans.push(f);
  }
  onUpdate((dt, t) => { fans.forEach((f, i) => { f.rotation.z += dt * (4 + i); f.material.emissiveIntensity = 1.2 + Math.sin(t * 3 + i) * 0.5; }); drawSynthT += dt; if (drawSynthT > 0.06) { drawSynthT = 0; drawSynth(t); } });
  let drawSynthT = 0;
  // gaming chair
  const ch = group(S(), { x: cx, z: dz + 1.05, ry: Math.PI });
  cyl(ch, 0.3, 0.32, 0.05, '#100C1E', { bottom: 0.02, seg: 5 });
  cyl(ch, 0.04, 0.04, 0.38, '#2B2345', { bottom: 0.05, seg: 8 });
  box(ch, 0.56, 0.12, 0.54, '#1A1530', { bottom: 0.44, r: 0.05 });
  box(ch, 0.56, 0.86, 0.12, '#1A1530', { bottom: 0.54, z: -0.26, r: 0.05, rx: -0.12 });
  box(ch, 0.5, 0.86, 0.02, null, { mat: glow(PINK, 0.6), bottom: 0.55, z: -0.19, rx: -0.12, cast: false });
  box(ch, 0.36, 0.84, 0.13, '#2A1E48', { bottom: 0.56, z: -0.25, rx: -0.12, r: 0.05 });
  colliderFrom(desk, 0.02);
  addCollider(cx - 0.35, cx + 0.35, dz + 0.75, dz + 1.35, 'chair');
  colliderFrom(pc, 0.02);
  spot('game-pc', { label: 'Gaming PC', verb: 'Open', x: cx, z: dz + 2.0, y: 2.6, radius: 1.8, room: 'game',
    hit: { w: 2.9, h: 1.8, d: 1.2, x: cx, z: dz, y: 0.9 }, mz: dz + 2.1, mr: 0.6 });

  // ── arcade cabinet (original pixel game on screen) ──
  const ac = group(S(), { x: W + 0.48, z: 2.3, ry: Math.PI / 2 });
  box(ac, 0.86, 1.9, 0.8, DARK2, { bottom: 0, r: 0.03 });
  for (const sx of [-1, 1]) box(ac, 0.04, 1.9, 0.04, null, { mat: glow(CYAN, 1.6), x: sx * 0.44, y: 0.95, z: 0.41, cast: false });
  const arcade = canvasTex(160, 128, () => {});
  const actx = arcade.userData.canvas.getContext('2d');
  const drawArcade = (t) => {
    actx.fillStyle = '#05040A'; actx.fillRect(0, 0, 160, 128);
    for (let i = 0; i < 26; i++) { actx.fillStyle = i % 3 ? '#6B5FA8' : '#FFFFFF'; actx.fillRect((i * 37 + Math.floor(t * 40)) % 160, (i * 53) % 110, 2, 2); }
    const sx = 70 + Math.sin(t * 2) * 40;
    actx.fillStyle = '#29E7FF'; actx.fillRect(sx, 104, 18, 6); actx.fillRect(sx + 6, 98, 6, 6);
    actx.fillStyle = '#FF3FD0';
    for (let i = 0; i < 6; i++) { const x = 18 + i * 22 + Math.sin(t * 3) * 6, y = 22 + (i % 2) * 14; actx.fillRect(x, y, 12, 8); actx.fillRect(x + 2, y + 8, 3, 3); actx.fillRect(x + 7, y + 8, 3, 3); }
    if (Math.floor(t * 2) % 2) { actx.fillStyle = '#FFD45E'; actx.font = `700 11px ${FONT_NEON}`; actx.textAlign = 'center'; actx.fillText('INSERT COIN', 80, 76); }
    arcade.needsUpdate = true;
  };
  drawArcade(0);
  const apanel = group(ac, { y: 1.42, z: 0.36, rx: -0.25 });
  box(apanel, 0.7, 0.56, 0.04, '#05040A');
  const asc = plane(apanel, 0.64, 0.5, basic('#ffffff', { map: arcade }), { stand: true, z: 0.025, cast: false });
  asc.userData.dynamic = true;
  const deck = group(ac, { y: 1.0, z: 0.48, rx: 0.35 });
  box(deck, 0.84, 0.06, 0.3, '#2B2345');
  cyl(deck, 0.015, 0.015, 0.12, '#888', { x: -0.2, y: 0.08, seg: 6 });
  sphere(deck, 0.04, PINK, { x: -0.2, y: 0.15, seg: 10 });
  for (let i = 0; i < 3; i++) cyl(deck, 0.035, 0.035, 0.03, null, { mat: glow([PINK, CYAN, '#FFD45E'][i], 1.2), x: 0.05 + i * 0.11, y: 0.04, seg: 10, cast: false });
  const marquee = neonSign('ARCADE', { w: 0.8, h: 0.2, color: CYAN, size: 150 });
  marquee.position.set(0, 1.8, 0.405);
  ac.add(marquee);
  let arcT = 0;
  onUpdate((dt, t) => { arcT += dt; if (arcT > 0.08) { arcT = 0; drawArcade(t); } });
  colliderFrom(ac, 0.02);
  spot('game-arcade', { label: 'Arcade cabinet', verb: 'Play', x: W + 1.9, z: 2.3, y: 2.3, radius: 1.6, room: 'game',
    hit: { w: 0.9, h: 2, d: 0.9, x: W + 0.48, z: 2.3, y: 1 }, mx: W + 2.0,
    onInteract: () => { world.events.dispatchEvent(new CustomEvent('toast', { detail: 'Out of coins. The gaming PC has the good stuff.' })); return true; } });

  // ── game shelf ──
  const sh = group(S(), { x: W + 0.22, z: 8.6, ry: Math.PI / 2 });
  box(sh, 1.8, 1.9, 0.04, '#0F0C1A', { bottom: 0, z: -0.18 });
  for (const sx of [-1, 1]) box(sh, 0.05, 1.9, 0.4, DARK2, { x: sx * 0.88, bottom: 0 });
  const spineCols = [PINK, CYAN, VIOLET, '#7CFFB2', '#FFD45E', '#FF7A59'];
  for (let r = 0; r < 4; r++) {
    const y = 0.06 + r * 0.46;
    box(sh, 1.8, 0.04, 0.4, DARK2, { y });
    neonBar(sh, 1.7, r % 2 ? CYAN : PINK, { y: y + 0.03, z: 0.19, h: 0.015 });
    let x = -0.8;
    while (x < 0.78) {
      const bw = 0.045 + rand() * 0.02;
      box(sh, bw, 0.32, 0.26, '#141022', { x: x + bw / 2, y: y + 0.18, z: 0 });
      box(sh, bw * 0.7, 0.24, 0.005, null, { mat: glow(spineCols[Math.floor(rand() * spineCols.length)], 0.9), x: x + bw / 2, y: y + 0.19, z: 0.132, cast: false });
      x += bw + 0.012;
    }
  }
  box(sh, 1.8, 0.04, 0.4, DARK2, { y: 1.9 });
  colliderFrom(sh, 0.02);
  spot('game-shelf', { label: 'Game shelf', verb: 'Browse', panel: 'game-pc', discover: false, x: W + 1.6, z: 8.6, y: 2.4, radius: 1.6, room: 'game',
    hit: { w: 0.5, h: 2, d: 1.9, x: W + 0.22, z: 8.6, y: 1 }, mx: W + 1.7 });
  const gg = neonSign('GG', { w: 1.0, h: 0.6, color: CYAN, size: 300 });
  gg.position.set(W + 0.03, 2.05, 5.6); gg.rotation.y = Math.PI / 2;
  world.scene.add(gg);

  // ── hologram ──
  const hx = cx + 1.2, hz = 7.4;
  cyl(S(), 0.6, 0.66, 0.14, '#100C1E', { x: hx, z: hz, bottom: 0, seg: 32 });
  torus(S(), 0.5, 0.025, null, { mat: glow(CYAN, 1.8), x: hx, y: 0.15, z: hz, rx: Math.PI / 2, tseg: 48 });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.42, 1.7, 32, 1, true),
    new THREE.MeshBasicMaterial({ color: CYAN, transparent: true, opacity: 0.08, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  beam.position.set(hx, 1.0, hz); world.scene.add(beam);
  const ico = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(0.42, 1)), new THREE.LineBasicMaterial({ color: CYAN, transparent: true, opacity: 0.9 }));
  ico.position.set(hx, 1.45, hz); world.scene.add(ico);
  const ico2 = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.OctahedronGeometry(0.22, 0)), new THREE.LineBasicMaterial({ color: PINK }));
  ico2.position.copy(ico.position); world.scene.add(ico2);
  onUpdate((dt, t) => {
    ico.rotation.y += dt * 0.6; ico.rotation.x += dt * 0.25;
    ico2.rotation.y -= dt * 1.2; ico2.rotation.z += dt * 0.5;
    ico.position.y = ico2.position.y = 1.45 + Math.sin(t * 1.5) * 0.06;
    beam.material.opacity = 0.07 + Math.sin(t * 4) * 0.015;
  });
  world.circles.push({ x: hx, z: hz, r: 0.68 });

  // ── low couch with underglow ──
  const co = group(S(), { x: cx - 0.5, z: SO - 1.3, ry: Math.PI });
  box(co, 2.6, 0.32, 0.95, '#2A2140', { bottom: 0.08, r: 0.08 });
  box(co, 2.6, 0.6, 0.25, '#2A2140', { bottom: 0.08, z: -0.36, r: 0.08 });
  for (const sx of [-1, 1]) box(co, 0.24, 0.5, 0.95, '#2A2140', { x: sx * 1.2, bottom: 0.08, r: 0.08 });
  for (const sx of [-0.55, 0.55]) box(co, 1.0, 0.13, 0.66, '#3B2D5E', { x: sx, bottom: 0.4, z: 0.08, r: 0.05 });
  box(co, 0.42, 0.38, 0.12, null, { mat: glow(PINK, 0.5), x: -0.7, bottom: 0.5, z: -0.2, rx: -0.2, cast: false });
  neonBar(co, 2.5, PINK, { y: 0.05, z: 0.46 });
  colliderFrom(co, 0.02);
}
