// Physics night journey: down the SuperKEKB tunnel into the Belle II hall,
// a collision and its CP mirror, then up to the ring seen from the night sky.
import * as THREE from 'three';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { clamp, lerp, ramp, rng, canvasTexture, glowTexture, keyframes } from '../pro/engine.js';

const R = 150;              // tunnel bend radius (m)
const L = 96;               // tunnel length before the hall
const IP_U = L + 18;        // interaction point, in path coordinates
const IP_X = -1.7, IP_Y = 1.15;
const BEAM_Y = 1.15;
const LINES = [-2.2, -1.25]; // the two rings (LER, HER), lateral offsets
const AMBER = new THREE.Color('#FF9F43');
const CYAN = new THREE.Color('#6FD3FF');
const UP = new THREE.Vector3(0, 1, 0);

// ── path frame: an arc for the tunnel, then straight on into the hall ───────
const F = { p: new THREE.Vector3(), t: new THREE.Vector3(), r: new THREE.Vector3() };
function frame(u, out = F) {
  const th = Math.min(u, L) / R;
  out.p.set(R * (1 - Math.cos(th)), 0, -R * Math.sin(th));
  out.t.set(Math.sin(th), 0, -Math.cos(th));
  out.r.set(Math.cos(th), 0, Math.sin(th));
  if (u > L) out.p.addScaledVector(out.t, u - L);
  return out;
}
function toWorld(u, x, y, out = new THREE.Vector3()) {
  const f = frame(u);
  return out.set(f.p.x + f.r.x * x, y, f.p.z + f.r.z * x);
}
const _back = new THREE.Vector3(), _s = new THREE.Vector3(), _w = new THREE.Vector3();
function placeMatrix(u, x, y, sx = 1, sy = 1, sz = 1, out = new THREE.Matrix4()) {
  const f = frame(u);
  _back.copy(f.t).negate();
  out.makeBasis(f.r, UP, _back);
  out.scale(_s.set(sx, sy, sz));
  out.setPosition(toWorld(u, x, y, _w));
  return out;
}

// Sweep a 2D profile (x, y) along the path: walls, floor, trays.
function sweep(profile, u0, u1, step = 0.5, uvRepeat = 3) {
  const rows = Math.ceil((u1 - u0) / step) + 1, cols = profile.length;
  const pos = new Float32Array(rows * cols * 3), uv = new Float32Array(rows * cols * 2);
  const plen = [0];
  for (let i = 1; i < cols; i++) plen[i] = plen[i - 1] + Math.hypot(profile[i][0] - profile[i - 1][0], profile[i][1] - profile[i - 1][1]);
  for (let j = 0; j < rows; j++) {
    const u = Math.min(u1, u0 + j * step);
    const f = frame(u);
    for (let i = 0; i < cols; i++) {
      const [x, y] = profile[i], k = j * cols + i;
      pos[k * 3] = f.p.x + f.r.x * x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = f.p.z + f.r.z * x;
      uv[k * 2] = plen[i] / uvRepeat; uv[k * 2 + 1] = u / uvRepeat;
    }
  }
  const idx = [];
  for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) {
    const a = j * cols + i, b = a + 1, c = a + cols, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// ── textures ────────────────────────────────────────────────────────────────
function noise(ctx, w, h, n, a, light = 255) {
  for (let i = 0; i < n; i++) {
    const v = Math.random() < 0.5 ? 0 : light;
    ctx.fillStyle = `rgba(${v},${v},${v},${Math.random() * a})`;
    ctx.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2);
  }
}
function concreteTex() {
  return canvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#7C8189'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) {         // mottling
      const x = Math.random() * w, y = Math.random() * h, r = 30 + Math.random() * 90;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      const d = Math.random() < 0.5 ? '0,0,0' : '255,255,255';
      g.addColorStop(0, `rgba(${d},${0.05 + Math.random() * 0.05})`); g.addColorStop(1, `rgba(${d},0)`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    }
    noise(ctx, w, h, 16000, 0.12);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';     // panel seams
    ctx.fillRect(0, 0, w, 3); ctx.fillRect(0, h / 2, w, 2);
    ctx.fillRect(0, 0, 3, h);
    for (let i = 0; i < 14; i++) {          // water streaks
      const x = Math.random() * w, len = 40 + Math.random() * 160;
      const g = ctx.createLinearGradient(0, 0, 0, len);
      g.addColorStop(0, 'rgba(20,18,16,0.25)'); g.addColorStop(1, 'rgba(20,18,16,0)');
      ctx.fillStyle = g; ctx.fillRect(x, Math.random() * h * 0.5, 2 + Math.random() * 3, len);
    }
  }, { repeat: [1, 1] });
}
function floorTex() {
  return canvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#4A5156'; ctx.fillRect(0, 0, w, h);
    noise(ctx, w, h, 12000, 0.08);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(0, 0, w, 2); ctx.fillRect(0, 0, 2, h);
    for (let i = 0; i < 30; i++) {
      ctx.fillStyle = `rgba(0,0,0,${Math.random() * 0.06})`;
      ctx.beginPath(); ctx.ellipse(Math.random() * w, Math.random() * h, 20 + Math.random() * 60, 8 + Math.random() * 20, Math.random() * 3, 0, Math.PI * 2); ctx.fill();
    }
  }, { repeat: [1, 1] });
}
function gradientAlpha() {
  return canvasTexture(4, 128, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#000000');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  }, { srgb: false });
}

// ── materials ───────────────────────────────────────────────────────────────
const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0.1, ...o });
const glow = (color, intensity = 3) => new THREE.MeshStandardMaterial({ color: '#000000', emissive: color, emissiveIntensity: intensity });

export function buildScene(stage) {
  const { scene, camera, renderer, state } = stage;
  const R_ = rng(42);
  const mobile = state.mobile;
  scene.fog = new THREE.FogExp2('#070A10', 0.034);

  const tunnel = new THREE.Group(); scene.add(tunnel);
  const hall = new THREE.Group(); scene.add(hall);
  const ring = new THREE.Group(); scene.add(ring); ring.visible = false;

  const hemi = new THREE.HemisphereLight('#7088B0', '#0B0A0C', 0.35);
  scene.add(hemi);

  // ── tunnel shell ─────────────────────────────────────────────────────────
  const prof = [[-3.2, 0], [-3.2, 2.9]];
  for (let i = 1; i < 18; i++) { const a = Math.PI - (i / 18) * Math.PI; prof.push([3.2 * Math.cos(a), 2.9 + 1.45 * Math.sin(a)]); }
  prof.push([3.2, 2.9], [3.2, 0]);
  const cTex = concreteTex();
  const shell = new THREE.Mesh(sweep(prof, -2, L, 0.6, 3), std({ map: cTex, color: '#7E8591', roughness: 0.92 }));
  tunnel.add(shell);
  const fTex = floorTex();
  const floor = new THREE.Mesh(sweep([[3.2, 0], [-3.2, 0]], -2, L, 0.6, 6.4), std({ map: fTex, color: '#8E989E', roughness: 0.5, metalness: 0.15 }));
  tunnel.add(floor);
  // start wall
  const startWall = new THREE.Mesh(new THREE.PlaneGeometry(7, 5), std({ color: '#2A2E35' }));
  startWall.position.copy(toWorld(-2, 0, 2.2)); startWall.lookAt(toWorld(0, 0, 2.2)); tunnel.add(startWall);

  // walkway safety line + kerb
  const lineMat = new THREE.MeshStandardMaterial({ color: '#8A6A2A', emissive: '#FFB347', emissiveIntensity: 0.55, roughness: 0.6 });
  tunnel.add(new THREE.Mesh(sweep([[-0.5, 0.012], [-0.62, 0.012]], -2, L + 13, 0.8, 1), lineMat));

  // ── beamline: magnets, stands, beam pipes ────────────────────────────────
  const dipoleMat = std({ color: '#2D4661', roughness: 0.38, metalness: 0.45 });
  const quadMat = std({ color: '#7A2B23', roughness: 0.4, metalness: 0.4 });
  const sextMat = std({ color: '#8E6C2E', roughness: 0.4, metalness: 0.4 });
  const coilMat = std({ color: '#B06A34', roughness: 0.35, metalness: 0.75 });
  const standMat = std({ color: '#2B2F36', roughness: 0.7, metalness: 0.3 });
  const pipeMat = std({ color: '#C6CCD6', roughness: 0.25, metalness: 0.9 });
  const boxG = new THREE.BoxGeometry(1, 1, 1);
  const cellLen = 7.2;
  const mags = { dip: [], quad: [], sext: [], coil: [], stand: [], stripe: [] };
  LINES.forEach((x, li) => {
    for (let u0 = 0.6 + li * 2.1; u0 < L - 3; u0 += cellLen) {
      const q = u0, s1 = u0 + 0.85, d = u0 + 3.35, s2 = u0 + 5.85;
      mags.quad.push(placeMatrix(q, x, BEAM_Y));
      mags.coil.push(placeMatrix(q, x, BEAM_Y, 0.84, 0.5, 0.2));
      mags.sext.push(placeMatrix(s1, x, BEAM_Y));
      mags.sext.push(placeMatrix(s2, x, BEAM_Y));
      mags.dip.push(placeMatrix(d, x, BEAM_Y));
      mags.stripe.push(placeMatrix(d, x + 0.2, BEAM_Y + 0.283, 0.05, 0.01, 3.5));
      mags.coil.push(placeMatrix(d - 1.98, x, BEAM_Y, 0.76, 0.42, 0.18));
      mags.coil.push(placeMatrix(d + 1.98, x, BEAM_Y, 0.76, 0.42, 0.18));
      for (const su of [q, d - 1.2, d + 1.2, s1, s2]) mags.stand.push(placeMatrix(su, x, BEAM_Y / 2 - 0.16, 0.34, BEAM_Y - 0.32, 0.34));
    }
  });
  const inst = (mats, mat, parent = tunnel, geo = boxG) => {
    const m = new THREE.InstancedMesh(geo, mat, mats.length);
    mats.forEach((mm, i) => m.setMatrixAt(i, mm));
    m.instanceMatrix.needsUpdate = true;
    parent.add(m);
    return m;
  };
  inst(mags.dip, dipoleMat, tunnel, new RoundedBoxGeometry(0.7, 0.56, 3.8, 2, 0.045));
  inst(mags.quad, quadMat, tunnel, new RoundedBoxGeometry(0.78, 0.78, 0.62, 2, 0.05));
  inst(mags.sext, sextMat, tunnel, new RoundedBoxGeometry(0.56, 0.56, 0.32, 2, 0.04));
  inst(mags.coil, coilMat); inst(mags.stand, standMat);
  inst(mags.stripe, new THREE.MeshStandardMaterial({ color: '#000', emissive: '#FFA040', emissiveIntensity: 1.2 }));

  // beam pipes: follow the lines, then converge to the IP inside the hall
  for (const x of LINES) {
    const pts = [];
    for (let u = -2; u <= L + 13; u += 1) {
      const k = clamp((u - L - 3) / 10);
      pts.push(toWorld(u, lerp(x, IP_X, k * k), BEAM_Y));
    }
    pts.push(toWorld(IP_U, IP_X, BEAM_Y));
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 260, 0.05, 8), pipeMat);
    tunnel.add(tube);
  }
  // wall services: cooling pipes (left) and cable trays (right)
  for (const [x, y, r, c] of [[-3.0, 0.32, 0.075, '#3F6B58'], [-3.02, 0.58, 0.06, '#8E949C'], [-3.03, 2.55, 0.05, '#8E949C']]) {
    const pts = []; for (let u = -2; u <= L; u += 2) pts.push(toWorld(u, x, y));
    tunnel.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, r, 8), std({ color: c, roughness: 0.35, metalness: 0.7 })));
  }
  const trayMat = std({ color: '#5E646D', roughness: 0.5, metalness: 0.6 });
  const cableMat = std({ color: '#1C1E22', roughness: 0.7 });
  tunnel.add(new THREE.Mesh(sweep([[2.75, 2.2], [3.18, 2.2], [3.18, 2.13], [2.75, 2.13]], -2, L, 1.0, 1), trayMat));
  tunnel.add(new THREE.Mesh(sweep([[2.75, 2.62], [3.18, 2.62], [3.18, 2.55], [2.75, 2.55]], -2, L, 1.0, 1), trayMat));
  tunnel.add(new THREE.Mesh(sweep([[2.8, 2.2], [2.86, 2.31], [3.12, 2.3], [3.15, 2.2]], -2, L, 1.0, 1), cableMat));
  tunnel.add(new THREE.Mesh(sweep([[2.8, 2.62], [2.9, 2.7], [3.1, 2.71], [3.15, 2.62]], -2, L, 1.0, 1), cableMat));

  // ceiling fixtures + soft light cones
  const fixtureU = [];
  for (let u = 2; u < L; u += 4) fixtureU.push(u);
  const fixMat = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#FFE4BE', emissiveIntensity: 5 });
  const fixMats = fixtureU.map((u) => placeMatrix(u, 0.35, 4.22, 0.22, 0.05, 1.5));
  inst(fixMats, fixMat);
  const coneG = new THREE.ConeGeometry(1.5, 4.1, 24, 1, true);
  coneG.translate(0, -2.05, 0);
  const coneMat = new THREE.MeshBasicMaterial({
    color: '#FFD9A6', transparent: true, opacity: mobile ? 0.016 : 0.024, depthWrite: false,
    blending: THREE.AdditiveBlending, side: THREE.DoubleSide, alphaMap: gradientAlpha(), fog: true,
  });
  const cones = new THREE.InstancedMesh(coneG, coneMat, fixtureU.length);
  fixtureU.forEach((u, i) => cones.setMatrixAt(i, placeMatrix(u, 0.35, 4.2, 1, 1, 0.45)));
  tunnel.add(cones);

  // wall marker plates (sector numbers), small details that sell the scale
  const plateTex = canvasTexture(512, 128, (ctx, w, h) => {
    ctx.fillStyle = '#E9E4D8'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#16181C'; ctx.font = 'bold 64px "JetBrains Mono", monospace'; ctx.textBaseline = 'middle';
    ctx.fillText('D7 · LER', 28, h / 2 + 4);
    ctx.fillStyle = '#E0A030'; ctx.fillRect(w - 90, 20, 62, h - 40);
  });
  const plateMat = std({ map: plateTex, roughness: 0.6 });
  for (let u = 10; u < L; u += 18) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.22), plateMat);
    m.position.copy(toWorld(u, 3.17, 1.6));
    const f = frame(u); m.lookAt(_w.copy(m.position).addScaledVector(f.r, -1));
    tunnel.add(m);
  }

  // ── moving light rig (pooled point lights snapped to the nearest fixtures) ─
  const rigN = mobile ? 4 : 6;
  const rig = [];
  for (let i = 0; i < rigN; i++) {
    const l = new THREE.PointLight('#FFE3C0', 0, 11, 1.7);
    scene.add(l); rig.push(l);
  }
  function updateRig(camU) {
    const span = rigN * 4;
    const base = Math.floor((camU - 4) / 4) * 4 + 2;
    for (let i = 0; i < rigN; i++) {
      const u = base + i * 4;
      const l = rig[i];
      if (u < 0 || u > L - 2) { l.intensity = 0; continue; }
      l.position.copy(toWorld(u, 0.35, 4.0));
      const rel = (u - (camU - 4)) / span;                  // 0 behind … 1 far ahead
      l.intensity = 7.5 * ramp(rel, 0, 0.12) * (1 - ramp(rel, 0.8, 1));
    }
  }

  // ── detector hall ───────────────────────────────────────────────────────
  frame(L);
  hall.position.copy(F.p);
  hall.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(F.r, UP, _back.copy(F.t).negate()));
  const HW = 16, HD = 38, HY0 = -3, HY1 = 13;
  const hallWallMat = std({ map: cTex.clone(), color: '#5E636C', roughness: 0.95 });
  hallWallMat.map.repeat.set(5, 3); hallWallMat.map.wrapS = hallWallMat.map.wrapT = THREE.RepeatWrapping; hallWallMat.map.needsUpdate = true;
  const hallFloorMat = std({ map: fTex.clone(), color: '#6E767C', roughness: 0.4, metalness: 0.2 });
  hallFloorMat.map.repeat.set(6, 7); hallFloorMat.map.wrapS = hallFloorMat.map.wrapT = THREE.RepeatWrapping; hallFloorMat.map.needsUpdate = true;
  const addPlane = (w, h, mat, pos, rot) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(...pos); m.rotation.set(...rot); hall.add(m); return m; };
  addPlane(2 * HW, HD, hallFloorMat, [0, HY0, -HD / 2], [-Math.PI / 2, 0, 0]);
  addPlane(2 * HW, HD, std({ color: '#15181D', roughness: 0.9 }), [0, HY1, -HD / 2], [Math.PI / 2, 0, 0]);
  addPlane(HD, HY1 - HY0, hallWallMat, [-HW, (HY0 + HY1) / 2, -HD / 2], [0, Math.PI / 2, 0]);
  addPlane(HD, HY1 - HY0, hallWallMat, [HW, (HY0 + HY1) / 2, -HD / 2], [0, -Math.PI / 2, 0]);
  addPlane(2 * HW, HY1 - HY0, hallWallMat, [0, (HY0 + HY1) / 2, -HD], [0, 0, 0]);
  // back wall with the tunnel mouth cut out
  const wallShape = new THREE.Shape();
  wallShape.moveTo(-HW, HY0); wallShape.lineTo(HW, HY0); wallShape.lineTo(HW, HY1); wallShape.lineTo(-HW, HY1); wallShape.lineTo(-HW, HY0);
  const hole = new THREE.Path();
  hole.moveTo(prof[0][0], prof[0][1]);
  for (const [x, y] of prof) hole.lineTo(x, y);
  hole.lineTo(prof[0][0], prof[0][1]);
  wallShape.holes.push(hole);
  const backWall = new THREE.Mesh(new THREE.ShapeGeometry(wallShape), hallWallMat);
  backWall.position.z = -0.01; hall.add(backWall);
  // the bridge deck the beamline runs along, with rails
  const deckMat = std({ color: '#3A4047', roughness: 0.55, metalness: 0.5 });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.25, 12.8), deckMat);
  deck.position.set(-1.0, -0.125, -6.4); hall.add(deck);
  const railMat = std({ color: '#C8CDD4', roughness: 0.3, metalness: 0.85 });
  for (const x of [-2.95, 0.95]) {
    for (const y of [0.55, 1.05]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 12.8), railMat); r.position.set(x, y, -6.4); hall.add(r); }
    for (let z = -0.4; z > -12.8; z -= 1.6) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.05, 0.04), railMat); p.position.set(x, 0.52, z); hall.add(p); }
  }
  for (const z of [-3, -8, -12.4]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3, 0.3), standMat); leg.position.set(-1.0, -1.5, z); hall.add(leg); }
  // overhead crane
  const craneMat = std({ color: '#D99A2B', roughness: 0.5, metalness: 0.4 });
  for (const x of [-13.5, 13.5]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.7, HD - 2), std({ color: '#30343B', metalness: 0.5, roughness: 0.5 })); r.position.set(x, 10.6, -HD / 2); hall.add(r); }
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(27.5, 0.9, 1.1), craneMat); bridge.position.set(0, 10.2, -27); hall.add(bridge);
  const hoist = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.0, 1.6), craneMat); hoist.position.set(3, 9.4, -27); hall.add(hoist);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), glow('#FF8A2A', 6)); beacon.position.set(-13.2, 10.75, -27); hall.add(beacon);
  // high-bay lights
  const bayMat = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#FFF1DC', emissiveIntensity: 6 });
  const spotTargets = [];
  for (const [x, z] of [[-8, -11], [7, -11], [-8, -25], [7, -25]]) {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.12, 24), bayMat); disc.position.set(x, HY1 - 0.15, z); hall.add(disc);
    const s = new THREE.SpotLight('#FFE9CC', 260, 42, 0.62, 0.85, 1.8);
    s.position.set(x, HY1 - 0.4, z);
    s.target.position.set(IP_X, 0, -18);
    hall.add(s); hall.add(s.target); spotTargets.push(s);
  }
  const rimA = new THREE.PointLight('#FF9F43', 60, 26, 1.6); rimA.position.set(9, 2, -27); hall.add(rimA);
  const rimC = new THREE.PointLight('#6FD3FF', 50, 24, 1.6); rimC.position.set(-12, 4, -9); hall.add(rimC);

  // ── Belle II ────────────────────────────────────────────────────────────
  const det = new THREE.Group();
  det.position.set(IP_X, IP_Y, -18);
  hall.add(det);
  const CUT0 = -0.15, CUT1 = Math.PI / 2 + 0.12;          // cut-away sector (upper right)
  const octR = (a, rFlat) => { const k = Math.round(a / (Math.PI / 4)) * (Math.PI / 4); return rFlat / Math.cos(a - k); };
  // Boundary points along an arc: exact octagon corners (no collinear samples,
  // which would triangulate into zero-area slivers) or a sampled circle.
  function arcPts(a0, a1, r, oct, n = 72) {
    const pt = (a) => { const rr = oct ? octR(a, r) : r; return new THREE.Vector2(rr * Math.cos(a), rr * Math.sin(a)); };
    const pts = [];
    if (!oct) { for (let i = 0; i <= n; i++) pts.push(pt(a0 + (a1 - a0) * i / n)); return pts; }
    pts.push(pt(a0));
    const step = Math.PI / 4, off = Math.PI / 8;
    for (let v = off + Math.ceil((a0 - off) / step) * step; v < a1 - 1e-4; v += step) if (v > a0 + 1e-4) pts.push(pt(v));
    pts.push(pt(a1));
    return pts;
  }
  function sectorShape(rOut, rIn, octOut, octIn) {
    const a0 = CUT1, a1 = CUT0 + Math.PI * 2;
    return new THREE.Shape([...arcPts(a0, a1, rOut, octOut), ...arcPts(a0, a1, rIn, octIn).reverse()]);
  }
  const edgeMat = new THREE.LineBasicMaterial({ color: '#FFB066', transparent: true, opacity: 0.38, blending: THREE.AdditiveBlending, depthWrite: false });
  function shell3(rOut, rIn, len, mat, octOut = false, octIn = false, edges = true) {
    const g = new THREE.ExtrudeGeometry(sectorShape(rOut, rIn, octOut, octIn), { depth: len, bevelEnabled: false, curveSegments: 1 });
    g.translate(0, 0, -len / 2);
    const m = new THREE.Mesh(g, mat); det.add(m);
    if (edges) det.add(new THREE.LineSegments(new THREE.EdgesGeometry(g, 25), edgeMat));
    return m;
  }
  const klmMat = std({ color: '#2B3038', roughness: 0.45, metalness: 0.6 });
  const rpcMat = std({ color: '#5A6472', roughness: 0.6, metalness: 0.3, emissive: '#3A2410', emissiveIntensity: 0.25 });
  for (let k = 0; k < 7; k++) {
    const r0 = 2.12 + k * 0.233, r1 = r0 + 0.19;
    shell3(r1, r0, 4.4, klmMat, true, true, k === 0 || k === 6);
    if (k < 6) shell3(r1 + 0.04, r1, 4.36, rpcMat, true, true, false);
  }
  shell3(2.05, 1.72, 4.0, std({ color: '#9AA3B2', roughness: 0.3, metalness: 0.85 }));          // solenoid
  // ECL crystals
  const crystalMat = std({ color: '#CFDAE8', roughness: 0.22, metalness: 0.05, emissive: '#18212E', emissiveIntensity: 1 });
  const crysG = new THREE.BoxGeometry(0.052, 0.052, 0.34);
  const crystals = [];
  const nPhi = mobile ? 96 : 144, nZ = mobile ? 30 : 44;
  for (let i = 0; i < nPhi; i++) {
    const a = (i + 0.5) / nPhi * Math.PI * 2;
    const am = ((a - CUT0) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    if (am < CUT1 - CUT0) continue;
    for (let j = 0; j < nZ; j++) {
      const z = -1.55 + (j + 0.5) * (3.1 / nZ);
      const m = new THREE.Matrix4().makeRotationZ(a).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2));
      m.setPosition(1.44 * Math.cos(a), 1.44 * Math.sin(a), z);
      crystals.push(m);
    }
  }
  const ecl = new THREE.InstancedMesh(crysG, crystalMat, crystals.length);
  crystals.forEach((m, i) => ecl.setMatrixAt(i, m)); det.add(ecl);
  // TOP quartz bars
  const quartz = new THREE.MeshStandardMaterial({ color: '#7FD6EA', emissive: '#2BA6C4', emissiveIntensity: 0.35, transparent: true, opacity: 0.4, roughness: 0.05 });
  for (let i = 0; i < 16; i++) {
    const a = (i + 0.5) / 16 * Math.PI * 2;
    const am = ((a - CUT0) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    if (am < CUT1 - CUT0) continue;
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.02, 2.6), quartz);
    b.position.set(1.2 * Math.cos(a), 1.2 * Math.sin(a), 0.1); b.rotation.z = a + Math.PI / 2; det.add(b);
  }
  // CDC wires: faint axial lines in six superlayers
  const wpos = [];
  for (let s = 0; s < 6; s++) {
    const r = 0.22 + s * 0.16, n = 30 + s * 10;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, tw = s % 2 ? 0.06 : 0;
      wpos.push(r * Math.cos(a), r * Math.sin(a), -1.1, r * Math.cos(a + tw), r * Math.sin(a + tw), 1.1);
    }
  }
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wpos, 3));
  det.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: '#8FB8FF', transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false })));
  // vertex detector + beam pipe
  const gold = std({ color: '#D8B45A', roughness: 0.3, metalness: 0.9 });
  const silver = std({ color: '#C9CED8', roughness: 0.3, metalness: 0.9 });
  [[0.022, 0.18, gold], [0.045, 0.3, gold], [0.08, 0.44, silver], [0.115, 0.56, silver], [0.145, 0.66, silver]].forEach(([r, l, m]) => {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 16, 1, true), m); c.rotation.x = Math.PI / 2; det.add(c);
  });
  const bp = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 9, 12), pipeMat); bp.rotation.x = Math.PI / 2; det.add(bp);
  // endcaps: the front one splits and slides apart
  function endcapHalf(side, z) {
    const a0 = side > 0 ? -Math.PI / 2 : Math.PI / 2, a1 = a0 + Math.PI;
    const sh = new THREE.Shape([...arcPts(a0, a1, 3.75, true), ...arcPts(a0, a1, 0.36, false, 24).reverse()]);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 1.3, bevelEnabled: false, curveSegments: 1 });
    g.translate(0, 0, z - 0.65);
    const grp = new THREE.Group();
    grp.add(new THREE.Mesh(g, klmMat));
    grp.add(new THREE.LineSegments(new THREE.EdgesGeometry(g, 25), edgeMat));
    det.add(grp);
    return grp;
  }
  const capL = endcapHalf(-1, 2.95), capR = endcapHalf(1, 2.95);
  endcapHalf(-1, -2.95); endcapHalf(1, -2.95);
  // cradle
  for (const z of [-1.8, 1.8]) { const c = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.42, 0.9), standMat); c.position.set(0, -3.95, z); det.add(c); }

  // mirror sheet (CP) through the beam axis
  const mirrorMat = new THREE.MeshBasicMaterial({ color: '#9FDFFF', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const mirror = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 7.6), mirrorMat);
  mirror.rotation.y = Math.PI / 2; det.add(mirror);

  // ── event display ───────────────────────────────────────────────────────
  const res = new THREE.Vector2(innerWidth, innerHeight);
  const lineMats = [];
  const glowTex = glowTexture(128, 2.4);
  const tracks = [], photons = [], hits = [];
  const mkLine = (dashed) => {
    const mat = new LineMaterial({ color: 0xffffff, linewidth: dashed ? 1.6 : 2.4, transparent: true, opacity: 0, depthWrite: false, dashed, dashSize: 0.06, gapSize: 0.05, worldUnits: false });
    mat.resolution.copy(res); lineMats.push(mat);
    const l = new Line2(new LineGeometry(), mat);
    l.frustumCulled = false; l.renderOrder = 3; l.visible = false;
    det.add(l);
    return l;
  };
  for (let i = 0; i < 14; i++) tracks.push(mkLine(false));
  for (let i = 0; i < 6; i++) photons.push(mkLine(true));
  for (let i = 0; i < 24; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#FFB066', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    s.visible = false; det.add(s); hits.push(s);
  }
  const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#FFFFFF', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  flash.scale.setScalar(0.6); det.add(flash);

  let evt = null, evtT = 0, evtAnti = false, evtSeed = 1;
  function helix(q, pt, phi0, tanl, rStop, maxTurn = 1.15) {
    const Rc = pt / 0.45;
    const w = q > 0 ? 1 : -1;
    const a0 = phi0 - w * Math.PI / 2;
    const cx = -Rc * Math.cos(a0), cy = -Rc * Math.sin(a0);
    const pts = [];
    const ds = Math.min(0.03, Rc * 0.08);
    for (let s = 0, n = 0; n < 260; s += ds, n++) {
      const a = a0 + w * s / Rc;
      const x = cx + Rc * Math.cos(a), y = cy + Rc * Math.sin(a);
      pts.push(x, y, s * tanl);
      if (Math.hypot(x, y) > rStop || s / Rc > maxTurn * Math.PI * 2) break;
    }
    return pts;
  }
  function makeEvent(seed) {
    const r = rng(seed);
    const ch = [];
    const nTr = 6 + Math.floor(r() * 5);
    for (let i = 0; i < nTr; i++) {
      const sig = i < 2;                                   // the D⁰ daughters (K⁺K⁻ or π⁺π⁻)
      const pt = sig ? 0.7 + r() * 0.9 : 0.12 + r() * 1.0;
      const muon = !sig && r() < 0.12;
      const pts = helix(i % 2 ? 1 : -1, muon ? 1.6 : pt, r() * Math.PI * 2, (r() - 0.5) * 0.9, muon ? 3.3 : 1.27);
      ch.push({ pts, sig, muon, delay: r() * 0.25 });
    }
    const ph = [];
    const vtx = [(r() - 0.5) * 0.04, (r() - 0.5) * 0.04, 0];
    const base = r() * Math.PI * 2;
    for (let i = 0; i < 2 + Math.floor(r() * 2); i++) {
      const a = base + (i ? 0.5 + r() * 1.2 : 0) * (i % 2 ? 1 : -1) + i * 0.3;
      const tl = (r() - 0.5) * 0.6;
      ph.push({ pts: [vtx[0], vtx[1], 0, 1.4 * Math.cos(a), 1.4 * Math.sin(a), 1.4 * tl], sig: i < 2, delay: 0.1 + r() * 0.2 });
    }
    return { ch, ph };
  }
  function showEvent(e, anti) {
    const col = anti ? CYAN : AMBER;
    const mirrorX = (pts) => (anti ? pts.map((v, i) => (i % 3 === 0 ? -v : v)) : pts);
    let h = 0;
    tracks.forEach((l, i) => {
      const t = e.ch[i];
      l.visible = !!t;
      if (!t) return;
      const pts = mirrorX(t.pts);
      l.geometry.dispose(); l.geometry = new LineGeometry(); l.geometry.setPositions(pts);
      l.userData = { n: pts.length / 3 - 1, delay: t.delay, sig: t.sig };
      l.material.color.copy(t.sig ? col : (t.muon ? new THREE.Color('#E6F0FF') : new THREE.Color('#A9BCD9')));
      l.material.linewidth = t.sig ? 2.8 : 1.6;
      const hs = hits[h++];
      if (hs) { const k = pts.length - 3; hs.position.set(pts[k], pts[k + 1], pts[k + 2]); hs.userData = { at: t.delay + 0.45, size: t.sig ? 0.5 : 0.28 }; hs.material.color.copy(t.sig ? col : new THREE.Color('#9FB6E0')); hs.visible = true; }
    });
    photons.forEach((l, i) => {
      const p = e.ph[i];
      l.visible = !!p;
      if (!p) return;
      const pts = mirrorX(p.pts);
      l.geometry.dispose(); l.geometry = new LineGeometry(); l.geometry.setPositions(pts); l.computeLineDistances();
      l.userData = { n: 1, delay: p.delay, sig: true };
      l.material.color.copy(col);
      const hs = hits[h++];
      if (hs) { hs.position.set(pts[3], pts[4], pts[5]); hs.userData = { at: p.delay + 0.3, size: 0.75 }; hs.material.color.copy(col); hs.visible = true; }
    });
    for (; h < hits.length; h++) hits[h].visible = false;
  }
  function updateEvent(dt, active, mirrorMode) {
    const vis = active > 0.01;
    if (!vis) {
      if (evt) { tracks.concat(photons).forEach((l) => (l.visible = false)); hits.forEach((s) => (s.visible = false)); evt = null; }
      flash.material.opacity = 0;
      return;
    }
    evtT += dt;
    const period = 3.8;
    if (!evt || evtT > period) {
      evtT = 0;
      if (mirrorMode) { evtAnti = !evtAnti; if (!evtAnti || !evt) evt = makeEvent(evtSeed++); }
      else { evtAnti = false; evt = makeEvent(evtSeed++); }
      showEvent(evt, evtAnti);
    }
    const fade = (1 - ramp(evtT, period - 0.9, period - 0.1)) * active;
    for (const l of tracks.concat(photons)) {
      if (!l.visible) continue;
      const k = clamp((evtT - l.userData.delay) / 0.55);
      l.geometry.instanceCount = Math.max(1, Math.ceil(k * l.userData.n));
      l.material.opacity = (k > 0 ? 1 : 0) * fade * (l.userData.sig ? 1 : 0.7);
    }
    for (const s of hits) {
      if (!s.visible) continue;
      const k = clamp((evtT - s.userData.at) / 0.25);
      s.material.opacity = k * fade * 0.9;
      s.scale.setScalar(s.userData.size * (0.6 + 0.4 * k));
    }
    flash.material.opacity = Math.max(0, 1 - evtT / 0.3) * active * 0.6;
    flash.scale.setScalar(0.25 + evtT * 1.4);
  }

  // ── cloud-chamber tracks drifting in the air ────────────────────────────
  const wisps = [];
  for (let i = 0; i < (mobile ? 8 : 14); i++) {
    const mat = new LineMaterial({ color: 0xffffff, linewidth: 1.4, transparent: true, opacity: 0, depthWrite: false, worldUnits: false });
    mat.resolution.copy(res); lineMats.push(mat);
    const l = new Line2(new LineGeometry(), mat);
    l.frustumCulled = false; l.visible = false; scene.add(l);
    wisps.push({ l, life: 0, dur: 0, n: 1, drift: new THREE.Vector3(), wait: R_() * 2 });
  }
  function spawnWisp(w, camU, inHall) {
    const r = R_;
    const kind = r();
    let pts = [];
    const u = camU + 3 + r() * 11, x = inHall ? (r() - 0.5) * 12 : -0.4 + r() * 3.2, y = inHall ? 0.5 + r() * 7 : 0.8 + r() * 2.8;
    const o = toWorld(u, x, y);
    const dir = new THREE.Vector3(r() - 0.5, (r() - 0.5) * 0.8, r() - 0.5).normalize();
    if (kind < 0.45) {                               // muon: long, straight, faint
      const len = 2 + r() * 4;
      for (let i = 0; i <= 12; i++) { const p = o.clone().addScaledVector(dir, (i / 12 - 0.5) * len); pts.push(p.x, p.y, p.z); }
      w.l.material.color.set('#D7E8FF'); w.l.material.linewidth = 1.1;
    } else if (kind < 0.85) {                        // electron: a tight curl
      const side = new THREE.Vector3().crossVectors(dir, UP).normalize();
      const Rc = 0.08 + r() * 0.22, turns = 0.8 + r() * 1.6;
      for (let i = 0; i <= 60; i++) {
        const a = (i / 60) * turns * Math.PI * 2, sh = 1 - i / 90;
        const p = o.clone().addScaledVector(dir, Rc * Math.sin(a) * sh + i * 0.006).addScaledVector(side, Rc * (1 - Math.cos(a)) * sh);
        pts.push(p.x, p.y, p.z);
      }
      w.l.material.color.set('#7CD9FF'); w.l.material.linewidth = 1.3;
    } else {                                         // alpha: short and bright
      const len = 0.25 + r() * 0.25;
      for (let i = 0; i <= 4; i++) { const p = o.clone().addScaledVector(dir, i / 4 * len); pts.push(p.x, p.y, p.z); }
      w.l.material.color.set('#FFB872'); w.l.material.linewidth = 2.6;
    }
    w.l.geometry.dispose(); w.l.geometry = new LineGeometry(); w.l.geometry.setPositions(pts);
    w.n = pts.length / 3 - 1; w.life = 0; w.dur = 1.6 + r() * 1.6; w.l.visible = true;
    w.l.position.set(0, 0, 0);
    w.drift.set((r() - 0.5) * 0.05, 0.03 + r() * 0.04, (r() - 0.5) * 0.05);
  }
  function updateWisps(dt, camU, inHall, on) {
    for (const w of wisps) {
      if (!w.l.visible) {
        w.wait -= dt;
        if (w.wait <= 0 && on) spawnWisp(w, camU, inHall);
        continue;
      }
      w.life += dt;
      const k = w.life / w.dur;
      w.l.geometry.instanceCount = Math.max(1, Math.ceil(clamp(w.life / 0.18) * w.n));
      w.l.material.opacity = (1 - ramp(k, 0.15, 1)) * 0.75;
      w.l.position.addScaledVector(w.drift, dt);
      if (k >= 1) { w.l.visible = false; w.wait = 0.3 + R_() * 1.4; }
    }
  }

  // ── dust motes ──────────────────────────────────────────────────────────
  const DN = mobile ? 700 : 1600;
  const dPos = new Float32Array(DN * 3), dSeed = new Float32Array(DN);
  const dGeo = new THREE.BufferGeometry();
  dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
  dGeo.setAttribute('seed', new THREE.BufferAttribute(dSeed, 1));
  const dMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uMap: { value: glowTex }, uScale: { value: innerHeight * Math.min(devicePixelRatio, 2) * 0.5 }, uOpacity: { value: 1 } },
    vertexShader: `attribute float seed; uniform float uTime, uScale; varying float vA;
      void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float tw = 0.55 + 0.45 * sin(uTime * (0.6 + seed) + seed * 40.0);
        vA = tw * smoothstep(22.0, 3.0, -mv.z) * smoothstep(0.2, 1.2, -mv.z);
        gl_PointSize = (0.016 + seed * 0.02) * uScale / -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D uMap; uniform float uOpacity; varying float vA;
      void main() { float a = texture2D(uMap, gl_PointCoord).a; gl_FragColor = vec4(vec3(1.0, 0.92, 0.8) * a * vA * 0.9 * uOpacity, a * vA * uOpacity); }`,
  });
  const dust = new THREE.Points(dGeo, dMat); dust.frustumCulled = false; scene.add(dust);
  const dVel = new Float32Array(DN * 3);
  const dustBox = (i, camPos, fwd, inHall) => {
    const d = 1 + R_() * 18, lat = (R_() - 0.5) * (inHall ? 14 : 6), y = (inHall ? -1 : 0.2) + R_() * (inHall ? 9 : 3.8);
    const side = _s.set(-fwd.z, 0, fwd.x);
    dPos[i * 3] = camPos.x + fwd.x * d + side.x * lat; dPos[i * 3 + 1] = y; dPos[i * 3 + 2] = camPos.z + fwd.z * d + side.z * lat;
    dVel[i * 3] = (R_() - 0.5) * 0.06; dVel[i * 3 + 1] = (R_() - 0.3) * 0.04; dVel[i * 3 + 2] = (R_() - 0.5) * 0.06;
  };
  for (let i = 0; i < DN; i++) dSeed[i] = R_();
  let dustInit = false;
  const _fwd = new THREE.Vector3(), _rel = new THREE.Vector3();
  function updateDust(dt, inHall) {
    camera.getWorldDirection(_fwd); _fwd.y = 0; _fwd.normalize();
    for (let i = 0; i < DN; i++) {
      if (!dustInit) { dustBox(i, camera.position, _fwd, inHall); continue; }
      dPos[i * 3] += dVel[i * 3] * dt; dPos[i * 3 + 1] += dVel[i * 3 + 1] * dt; dPos[i * 3 + 2] += dVel[i * 3 + 2] * dt;
      _rel.set(dPos[i * 3] - camera.position.x, 0, dPos[i * 3 + 2] - camera.position.z);
      const along = _rel.dot(_fwd);
      if (along < -1.5 || along > 20 || _rel.length() > 22) dustBox(i, camera.position, _fwd, inHall);
    }
    dustInit = true;
    dGeo.attributes.position.needsUpdate = true;
  }

  // ── the ring seen from above (final chapters) ───────────────────────────
  ring.position.set(0, -3000, 0);
  const RR = 480;
  const groundTex = canvasTexture(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#0E1116'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = `rgba(${30 + Math.random() * 30},${34 + Math.random() * 30},${30 + Math.random() * 24},${0.25 + Math.random() * 0.3})`;
      const x = Math.random() * w, y = Math.random() * h;
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.random() * 0.4 - 0.2);
      ctx.fillRect(0, 0, 20 + Math.random() * 60, 14 + Math.random() * 40); ctx.restore();
    }
  }, { repeat: [5, 5] });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), std({ map: groundTex, color: '#6D7480', roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ring.add(ground);
  const ringLine = new THREE.Mesh(new THREE.TorusGeometry(RR, 1.6, 8, 360), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#FFB066', emissiveIntensity: 1.3 }));
  ringLine.rotation.x = Math.PI / 2; ringLine.position.y = 1; ring.add(ringLine);
  const haloTex = canvasTexture(256, 8, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#000000'); g.addColorStop(0.5, '#ffffff'); g.addColorStop(1, '#000000');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  }, { srgb: false });
  const haloGeo = new THREE.RingGeometry(RR - 28, RR + 28, 256, 1);
  { // radial UVs for the soft band
    const p = haloGeo.attributes.position, uv = haloGeo.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, (Math.hypot(p.getX(i), p.getY(i)) - (RR - 28)) / 56, 0.5);
  }
  const halo = new THREE.Mesh(haloGeo, new THREE.MeshBasicMaterial({ color: '#FF9F43', alphaMap: haloTex, transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.rotation.x = -Math.PI / 2; halo.position.y = 2; ring.add(halo);
  // experimental halls (Tsukuba hall = Belle II, nearest the camera)
  const hallBox = std({ color: '#4B525C', roughness: 0.8 });
  for (let k = 0; k < 4; k++) {
    const a = Math.PI / 2 + k * Math.PI / 2;
    const b = new THREE.Mesh(new THREE.BoxGeometry(60, 26, 40), hallBox);
    b.position.set(RR * Math.cos(a), 13, RR * Math.sin(a)); b.rotation.y = -a; ring.add(b);
    const lamp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: k === 0 ? '#FFB066' : '#BFD4FF', transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }));
    lamp.position.set(RR * Math.cos(a), 40, RR * Math.sin(a)); lamp.scale.setScalar(k === 0 ? 70 : 34); ring.add(lamp);
  }
  // town lights
  const TN = mobile ? 2500 : 6000;
  const tPos = new Float32Array(TN * 3), tCol = new Float32Array(TN * 3);
  const clusters = [[-900, -700, 500], [1100, -300, 420], [-200, 1300, 600], [600, 900, 300], [-1500, 600, 380]];
  for (let i = 0; i < TN; i++) {
    const c = clusters[Math.floor(R_() * clusters.length)];
    const a = R_() * Math.PI * 2, d = Math.pow(R_(), 0.6) * c[2];
    let x = c[0] + Math.cos(a) * d, z = c[1] + Math.sin(a) * d;
    if (Math.hypot(x, z) < RR + 60 && Math.hypot(x, z) > RR - 60) x += 140;
    tPos[i * 3] = x; tPos[i * 3 + 1] = 2; tPos[i * 3 + 2] = z;
    const warm = R_() < 0.7;
    tCol[i * 3] = warm ? 1 : 0.75; tCol[i * 3 + 1] = warm ? 0.78 : 0.85; tCol[i * 3 + 2] = warm ? 0.5 : 1;
  }
  const tGeo = new THREE.BufferGeometry();
  tGeo.setAttribute('position', new THREE.BufferAttribute(tPos, 3));
  tGeo.setAttribute('color', new THREE.BufferAttribute(tCol, 3));
  ring.add(new THREE.Points(tGeo, new THREE.PointsMaterial({ size: 3.2, map: glowTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true })));
  // twin-peaked mountain on the horizon (Mt Tsukuba)
  const mtnG = new THREE.PlaneGeometry(5200, 900, 160, 1);
  { const p = mtnG.attributes.position; for (let i = 0; i < p.count; i++) { if (p.getY(i) > 0) { const x = p.getX(i) / 2600; const h = 330 * Math.exp(-Math.pow((x + 0.05) / 0.16, 2)) + 300 * Math.exp(-Math.pow((x - 0.12) / 0.12, 2)) + 80 * Math.sin(x * 9) + 120; p.setY(i, h); } else p.setY(i, 0); } }
  const mtn = new THREE.Mesh(mtnG, new THREE.MeshBasicMaterial({ color: '#0A0D14', fog: false }));
  mtn.position.set(0, 0, -3300); ring.add(mtn);
  // the two beams: comet-like bunch trains running in opposite directions
  const trains = [];
  for (const [col, dir] of [['#6FD3FF', 1], ['#FF9F43', -1]]) {
    const parts = [];
    for (let i = 0; i < 14; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: col, transparent: true, opacity: 1 - i / 14, depthWrite: false, blending: THREE.AdditiveBlending }));
      s.scale.setScalar(i ? 22 - i : 34); ring.add(s); parts.push(s);
    }
    trains.push({ parts, dir, phase: dir > 0 ? 0 : Math.PI });
  }
  // lives outside the ring group: toggling a group that holds a light would
  // change the light count and recompile every material mid-scroll
  const ringLight = new THREE.HemisphereLight('#425A86', '#06070A', 0);
  scene.add(ringLight);
  const stars = (() => {
    const n = 1400, p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const a = R_() * Math.PI * 2, e = 0.05 + R_() * 1.2, d = 3800; p[i * 3] = Math.cos(a) * Math.cos(e) * d; p[i * 3 + 1] = Math.sin(e) * d; p[i * 3 + 2] = Math.sin(a) * Math.cos(e) * d; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    return new THREE.Points(g, new THREE.PointsMaterial({ size: 2.2, color: '#C9D6FF', sizeAttenuation: false, transparent: true, opacity: 0.7, fog: false }));
  })();
  ring.add(stars);

  // ── camera choreography (path coordinates until the ring) ───────────────
  const P = (u, x, y) => ({ u, x, y });
  const camKeys = keyframes([
    { at: 0, cu: 3, cx: 1.05, cy: 1.62, lu: 16, lx: -0.2, ly: 1.85, fov: 52, framing: 0.35 },
    { at: 1, cu: 25, cx: 1.35, cy: 1.72, lu: 34, lx: -1.5, ly: 1.15, fov: 50, framing: 1 },
    { at: 2, cu: 55, cx: 0.55, cy: 2.15, lu: 60.5, lx: -2.1, ly: 1.0, fov: 46, framing: 1 },
    { at: 3, cu: L + 9.0, cx: 0.7, cy: 2.55, lu: IP_U, lx: IP_X, ly: IP_Y, fov: 40, framing: 1 },
    { at: 4, cu: L + 11.2, cx: -5.6, cy: 3.1, lu: IP_U, lx: IP_X, ly: IP_Y, fov: 40, framing: 1 },
    { at: 5, cu: L + 25.5, cx: 9.5, cy: 4.6, lu: IP_U, lx: IP_X, ly: 0.9, fov: 42, framing: 1 },
    { at: 6, cu: L + 13, cx: 4.5, cy: 10.6, lu: IP_U, lx: IP_X, ly: 0.4, fov: 44, framing: 1 },
    { at: 6.85, cu: L + 16, cx: 1, cy: 12.6, lu: IP_U - 1, lx: IP_X, ly: 0, fov: 46, framing: 1 },
  ]);
  const ringKeys = keyframes([
    { at: 6.85, pos: new THREE.Vector3(0, 900, 1300), look: new THREE.Vector3(0, 0, 60), fov: 38, framing: 0.8 },
    { at: 7, pos: new THREE.Vector3(0, 720, 1150), look: new THREE.Vector3(0, 0, 60), fov: 38, framing: 0.8 },
    { at: 8, pos: new THREE.Vector3(-560, 330, 760), look: new THREE.Vector3(0, 0, -40), fov: 40, framing: 0.65 },
  ]);
  const _cam = new THREE.Vector3(), _look = new THREE.Vector3(), _lw = new THREE.Vector3();
  const resize = () => {
    res.set(innerWidth, innerHeight);
    lineMats.forEach((m) => m.resolution.copy(res));
    dMat.uniforms.uScale.value = innerHeight * renderer.getPixelRatio() * 0.5;
  };
  addEventListener('resize', resize);

  return {
    update(st) {
      const s = st.s, t = st.time, dt = st.dt;
      const ringMode = s > 6.85;
      tunnel.visible = !ringMode;       // the hall holds lights, so it is never hidden
      ring.visible = ringMode;
      ringLight.intensity = ringMode ? 0.6 : 0;
      hemi.intensity = ringMode ? 0 : 0.35;
      dust.visible = !ringMode;
      let fov;
      if (!ringMode) {
        const k = camKeys(s);
        toWorld(k.cu, k.cx, k.cy, _cam); toWorld(k.lu, k.lx, k.ly, _look);
        // gentle handheld drift + pointer parallax
        const f = frame(k.cu);
        const px = st.pointer.x * 0.25 + Math.sin(t * 0.31) * 0.05, py = -st.pointer.y * 0.14 + Math.sin(t * 0.43) * 0.035;
        _cam.addScaledVector(f.r, px); _cam.y += py;
        camera.position.copy(_cam); camera.lookAt(_look);
        fov = k.fov; st.framing = k.framing;
        scene.fog.density = lerp(0.034, 0.016, ramp(s, 2.2, 3.1));
        scene.fog.color.set('#070A10');
        updateRig(k.cu);
        stage.bloom.strength = lerp(0.75, 0.95, ramp(s, 2.4, 3.2));
      } else {
        const k = ringKeys(s);
        const orbit = t * 0.012;
        _cam.copy(k.pos).applyAxisAngle(UP, orbit + st.pointer.x * 0.04);
        _cam.y += -st.pointer.y * 20;
        camera.position.copy(_cam).add(ring.position);
        camera.lookAt(_lw.copy(k.look).add(ring.position));
        fov = k.fov; st.framing = k.framing;
        scene.fog.density = 0.00028; scene.fog.color.set('#0A0E18');
        rig.forEach((l) => (l.intensity = 0));
        stage.bloom.strength = 1.05;
        // beams
        for (const tr of trains) {
          tr.parts.forEach((p, i) => {
            const a = tr.phase + tr.dir * (t * 0.9 - i * 0.012);
            p.position.set(RR * Math.cos(a), 4, RR * Math.sin(a));
          });
        }
      }
      if (st.width < st.height) fov *= 1 + 0.55 * (1 - st.width / st.height);
      if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }

      // the detector opens for the collision chapters
      const open = ramp(s, 2.45, 3.0) * (1 - ramp(s, 4.6, 5.2));
      capL.position.x = -4.4 * open; capR.position.x = 4.4 * open;
      capL.position.z = capR.position.z = 0.6 * open;
      const active = ramp(s, 2.7, 3.05) * (1 - ramp(s, 4.75, 5.15));
      const mirrorMode = s > 3.55;
      updateEvent(dt, active, mirrorMode);
      mirrorMat.opacity = 0.05 * ramp(s, 3.5, 3.9) * (1 - ramp(s, 4.5, 4.9));
      beacon.material.emissiveIntensity = 3 + 3 * (Math.sin(t * 4) > 0 ? 1 : 0);

      updateWisps(dt, ringMode ? 0 : (s > 2.6 ? IP_U - 12 : camKeys(s).cu), s > 2.6, !ringMode);
      if (!ringMode) updateDust(dt, s > 2.6);
      dMat.uniforms.uTime.value = t;

      // film: fade through black into the sky view, dim behind dense text
      stage.film.uFade.value = clamp(1 - Math.abs(s - 6.85) / 0.32);
      stage.film.uDim.value = 0.3 * ramp(s, 4.6, 5.0) * (1 - ramp(s, 7.4, 7.8));
    },
  };
}
