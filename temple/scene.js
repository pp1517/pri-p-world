// Temple walk: a moonlit mountain stairway through tunnels of vermilion gates,
// stone lanterns, cedars, mist and falling maple leaves, up to a shrine.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, lerp, ramp, rng, canvasTexture, glowTexture, ease } from '../pro/engine.js';

const UP = new THREE.Vector3(0, 1, 0);
const VERMILION = '#B8361F';

// ── the path up the mountain ────────────────────────────────────────────────
const CTRL = [
  [0, 0, 12], [0, 0, 4], [0.4, 0.6, -6], [2.0, 2.6, -20], [3.4, 4.4, -32], [3.6, 4.6, -38], [3.4, 4.7, -44],
  [1.6, 6.8, -56], [-1.6, 9.0, -68], [-3.4, 10.2, -76], [-3.8, 10.3, -82], [-3.2, 10.5, -88],
  [-1.2, 13.0, -100], [1.4, 15.8, -114], [2.4, 17.9, -126], [2.6, 18.4, -132], [2.6, 18.5, -140], [2.6, 18.5, -150],
];
const curve = new THREE.CatmullRomCurve3(CTRL.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
const LEN = curve.getLength();
const _pt = new THREE.Vector3(), _tg = new THREE.Vector3();
function pathAt(d, out = new THREE.Vector3()) { return curve.getPointAt(clamp(d / LEN), out); }
function frameAt(d) {
  const t = clamp(d / LEN);
  curve.getPointAt(t, _pt);
  curve.getTangentAt(t, _tg);
  const fwd = new THREE.Vector3(_tg.x, 0, _tg.z).normalize();
  const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
  return { p: _pt.clone(), fwd, right };
}
// path x and height as functions of z (z decreases monotonically along the path)
const ZS = [];
for (let i = 0; i <= 400; i++) { const p = curve.getPointAt(i / 400); ZS.push([p.z, p.x, p.y]); }
function pathByZ(z) {
  if (z >= ZS[0][0]) return { x: ZS[0][1], y: ZS[0][2] };
  if (z <= ZS[ZS.length - 1][0]) return { x: ZS[ZS.length - 1][1], y: ZS[ZS.length - 1][2] };
  let i = 0; while (ZS[i + 1][0] > z) i++;
  const a = ZS[i], b = ZS[i + 1], k = (z - a[0]) / (b[0] - a[0]);
  return { x: lerp(a[1], b[1], k), y: lerp(a[2], b[2], k) };
}
function hash2(x, z) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash2(xi, zi), b = hash2(xi + 1, zi), c = hash2(xi, zi + 1), d = hash2(xi + 1, zi + 1);
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}
const fbm = (x, z) => vnoise(x, z) * 0.55 + vnoise(x * 2.1, z * 2.1) * 0.28 + vnoise(x * 4.3, z * 4.3) * 0.17;
function terrain(x, z) {
  const p = pathByZ(z);
  const dx = x - p.x, adx = Math.abs(dx);
  let base = p.y;
  if (z < -150) base -= (z + 150) * -0.25 + 0;          // falls away behind the shrine
  if (z > 12) base -= (z - 12) * 0.05;
  const ridge = base - 0.16 * Math.max(0, adx - 3.5) - 0.0016 * adx * adx;
  const n = (fbm(x * 0.05, z * 0.05) - 0.5) * 7 * ramp(adx, 4, 18);
  const corridor = 1 - ramp(adx, 2.2, 4.5);
  return lerp(ridge + n, p.y - 0.06, corridor);
}

// ── textures ────────────────────────────────────────────────────────────────
function speckle(ctx, w, h, n, a, c = 255) {
  for (let i = 0; i < n; i++) { const v = Math.random() < 0.5 ? 0 : c; ctx.fillStyle = `rgba(${v},${v},${v},${Math.random() * a})`; ctx.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); }
}
function stoneTex() {
  return canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#8A8E96'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) {
      const x = Math.random() * w, y = Math.random() * h, r = 10 + Math.random() * 50;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, Math.random() < 0.5 ? 'rgba(40,60,40,0.25)' : 'rgba(255,255,255,0.08)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    }
    speckle(ctx, w, h, 5000, 0.18);
  }, { repeat: [1, 1] });
}
function groundTex() {
  return canvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#2B3A2E'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      const x = Math.random() * w, y = Math.random() * h, r = 8 + Math.random() * 40;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      const c = Math.random() < 0.6 ? '60,80,50' : (Math.random() < 0.5 ? '90,60,40' : '20,24,20');
      g.addColorStop(0, `rgba(${c},0.35)`); g.addColorStop(1, `rgba(${c},0)`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    }
    speckle(ctx, w, h, 9000, 0.2);
  }, { repeat: [40, 40] });
}
function leafTex() {
  return canvasTexture(128, 128, (ctx, w) => {
    ctx.translate(w / 2, w / 2 + 6);
    ctx.fillStyle = '#ffffff';
    // walk round the leaf: notch, tip, notch, ... (angles from straight up, clockwise)
    const pts = [[180, 10], [144, 40], [108, 17], [72, 50], [36, 19], [0, 56], [-36, 19], [-72, 50], [-108, 17], [-144, 40]];
    ctx.beginPath();
    pts.forEach(([deg, r], i) => { const a = deg * Math.PI / 180; const x = Math.sin(a) * r, y = -Math.cos(a) * r; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
    ctx.closePath(); ctx.fill();
    ctx.fillRect(-1.5, 4, 3, 46);
  });
}
function moonTex() {
  return canvasTexture(512, 512, (ctx, w) => {
    const c = w / 2, r = w * 0.46;
    const g = ctx.createRadialGradient(c - r * 0.25, c - r * 0.25, r * 0.1, c, c, r);
    g.addColorStop(0, '#FBF6E6'); g.addColorStop(1, '#D9CFB4');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c, c, r, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(c, c, r, 0, Math.PI * 2); ctx.clip();
    for (const [x, y, rr, a] of [[0.38, 0.36, 0.16, 0.16], [0.6, 0.42, 0.12, 0.14], [0.5, 0.62, 0.18, 0.12], [0.33, 0.6, 0.08, 0.12], [0.66, 0.66, 0.07, 0.1], [0.45, 0.47, 0.06, 0.1]]) {
      const gg = ctx.createRadialGradient(x * w, y * w, 0, x * w, y * w, rr * w);
      gg.addColorStop(0, `rgba(120,112,96,${a})`); gg.addColorStop(1, 'rgba(120,112,96,0)');
      ctx.fillStyle = gg; ctx.fillRect(0, 0, w, w);
    }
    speckle(ctx, w, w, 3000, 0.06, 60);
    ctx.restore();
  });
}
function mistTex() {
  return canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) {
      const x = Math.random() * w, y = Math.random() * h, r = 20 + Math.random() * 70;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(255,255,255,${0.08 + Math.random() * 0.12})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    }
    // fade the edges so the sheet has no visible border
    const e = ctx.createRadialGradient(w / 2, h / 2, w * 0.2, w / 2, h / 2, w * 0.5);
    e.addColorStop(0, 'rgba(0,0,0,0)'); e.addColorStop(1, 'rgba(0,0,0,1)');
    ctx.fillStyle = e; ctx.fillRect(0, 0, w, h);
  }, { srgb: false });
}

// ── geometry builders ───────────────────────────────────────────────────────
function curvedBeam(len, h, d, lift, y) {
  const g = new THREE.BoxGeometry(len, h, d, 32, 1, 1);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), k = Math.pow(Math.abs(x) / (len / 2), 2.4);
    p.setY(i, p.getY(i) + lift * k + y);
  }
  g.computeVertexNormals();
  return g;
}
function toriiGeometry() {
  const red = [], black = [];
  for (const s of [-1, 1]) {
    const pil = new THREE.CylinderGeometry(0.1, 0.122, 3.05, 18); pil.translate(s * 1.32, 1.525, 0); red.push(pil);
    const kam = new THREE.CylinderGeometry(0.138, 0.142, 0.34, 18); kam.translate(s * 1.32, 0.17, 0); black.push(kam);
  }
  const nuki = new THREE.BoxGeometry(3.36, 0.16, 0.13); nuki.translate(0, 2.42, 0); red.push(nuki);
  const gaku = new THREE.BoxGeometry(0.15, 0.44, 0.11); gaku.translate(0, 2.72, 0); red.push(gaku);
  red.push(curvedBeam(3.6, 0.16, 0.2, 0.05, 2.99));
  red.push(curvedBeam(3.96, 0.17, 0.25, 0.17, 3.16));
  black.push(curvedBeam(4.06, 0.075, 0.29, 0.19, 3.285));
  return { red: mergeGeometries(red), black: mergeGeometries(black) };
}
function lanternGeometry() {
  const stone = [], glow = [];
  const add = (g, y, arr = stone) => { g.translate(0, y, 0); arr.push(g); };
  add(new THREE.CylinderGeometry(0.3, 0.34, 0.16, 6), 0.08);
  add(new THREE.CylinderGeometry(0.09, 0.11, 0.78, 10), 0.55);
  add(new THREE.CylinderGeometry(0.28, 0.2, 0.13, 6), 1.0);
  add(new THREE.BoxGeometry(0.34, 0.3, 0.34), 1.22);
  add(new THREE.ConeGeometry(0.46, 0.3, 6), 1.52);
  add(new THREE.SphereGeometry(0.06, 8, 6), 1.72);
  add(new THREE.BoxGeometry(0.36, 0.2, 0.2), 1.22, glow);
  add(new THREE.BoxGeometry(0.2, 0.2, 0.36), 1.22, glow);
  return { stone: mergeGeometries(stone), glow: mergeGeometries(glow) };
}
function cedarGeometry() {
  const fol = [];
  const a = new THREE.ConeGeometry(1.5, 3.6, 7); a.translate(0, 4.0, 0); fol.push(a);
  const b = new THREE.ConeGeometry(1.15, 3.0, 7); b.translate(0, 5.9, 0); fol.push(b);
  const c = new THREE.ConeGeometry(0.75, 2.4, 7); c.translate(0, 7.5, 0); fol.push(c);
  const trunk = new THREE.CylinderGeometry(0.12, 0.22, 3.2, 6); trunk.translate(0, 1.6, 0);
  return { fol: mergeGeometries(fol), trunk };
}
function roofGeometry(w, d, h, flare) {
  const g = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 4, true);
  g.rotateY(Math.PI / 4);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) + 0.5;                       // 0 at eaves, 1 at ridge
    const x = p.getX(i), z = p.getZ(i);
    const corner = Math.abs(x) * Math.abs(z) * 4;    // 1 at the corners
    p.setXYZ(i, x * w, (y + (1 - y) * (1 - y) * 0.0) * h - Math.sin(y * Math.PI) * h * 0.12 + (1 - y) * corner * flare, z * d);
  }
  g.computeVertexNormals();
  return g;
}

export function buildScene(stage) {
  const { scene, camera, renderer, state } = stage;
  const R = rng(11);
  const mobile = state.mobile;
  scene.fog = new THREE.FogExp2('#141A2B', 0.0175);
  const glowTex = glowTexture(128, 2.2);

  const moonDir = new THREE.Vector3(0.42, 0.5, -1).normalize();
  // sky dome
  const sky = new THREE.Mesh(new THREE.SphereGeometry(950, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uMoon: { value: moonDir } },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec3 vDir; uniform vec3 uMoon;
      void main(){ float h = max(vDir.y, 0.0);
        vec3 col = mix(vec3(0.115, 0.13, 0.2), vec3(0.025, 0.03, 0.06), pow(h, 0.55));
        col = mix(col, vec3(0.06, 0.07, 0.11), smoothstep(0.0, -0.2, vDir.y));
        float m = max(dot(vDir, uMoon), 0.0);
        col += vec3(0.9, 0.85, 0.7) * (pow(m, 30.0) * 0.18 + pow(m, 6.0) * 0.05);
        gl_FragColor = vec4(col, 1.0); }`,
  }));
  scene.add(sky);
  // stars
  {
    const n = mobile ? 900 : 1800, p = new Float32Array(n * 3), c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = R() * Math.PI * 2, e = Math.asin(0.08 + R() * 0.92), d = 900;
      p[i * 3] = Math.cos(a) * Math.cos(e) * d; p[i * 3 + 1] = Math.sin(e) * d; p[i * 3 + 2] = Math.sin(a) * Math.cos(e) * d;
      const b = 0.3 + R() * 0.7; c[i * 3] = b; c[i * 3 + 1] = b; c[i * 3 + 2] = b * 1.05;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    scene.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true, fog: false, transparent: true, depthWrite: false })));
  }
  // moon
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTex(), fog: false, depthWrite: false, color: new THREE.Color(1.12, 1.08, 1.0) }));
  moon.position.copy(moonDir).multiplyScalar(760); moon.scale.setScalar(96); scene.add(moon);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#BFC6E0', fog: false, transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.position.copy(moon.position).multiplyScalar(1.01); halo.scale.setScalar(330); scene.add(halo);

  // lights
  scene.add(new THREE.HemisphereLight('#3D4C7A', '#0B0A0D', 0.55));
  const moonLight = new THREE.DirectionalLight('#AEBEFF', 0.8);
  moonLight.position.copy(moonDir).multiplyScalar(100); scene.add(moonLight);

  // distant ridges: three bands all round, lighter with distance
  const centre = new THREE.Vector3(0, 0, -70);
  [[460, '#0E1320', '#2A3350', 50, 110, 3], [640, '#151B2C', '#36405E', 80, 170, 7], [860, '#1D2438', '#42496A', 120, 240, 13]].forEach(([r, top, base, hMin, hMax, seed]) => {
    const g = new THREE.CylinderGeometry(r, r, 1, 256, 1, true);
    const p = g.attributes.position, cols = [];
    const ct = new THREE.Color(top), cb = new THREE.Color(base);
    const ph = [seed * 1.3, seed * 2.1, seed * 0.7];
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getZ(i), p.getX(i));
      if (p.getY(i) > 0) {
        const h = hMin + (hMax - hMin) * (0.5 + 0.25 * Math.sin(a * 3 + ph[0]) + 0.15 * Math.sin(a * 7 + ph[1]) + 0.1 * Math.sin(a * 17 + ph[2]));
        p.setY(i, h - 30); cols.push(ct.r, ct.g, ct.b);
      } else { p.setY(i, -40); cols.push(cb.r, cb.g, cb.b); }
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false }));
    m.position.copy(centre); scene.add(m);
  });

  // terrain on a stretched grid: ~1 m cells near the path, reaching the horizon
  const NX = mobile ? 120 : 170, NZ = mobile ? 170 : 240;
  const tg = new THREE.PlaneGeometry(1, 1, NX, NZ); tg.rotateX(-Math.PI / 2);
  {
    const p = tg.attributes.position, uv = tg.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) * 2, v = p.getZ(i) * 2;
      let z;
      if (v < -0.7) z = -180 - Math.pow((-0.7 - v) / 0.3, 2) * 450;
      else if (v > 0.7) z = 30 + Math.pow((v - 0.7) / 0.3, 2) * 450;
      else z = -180 + (v + 0.7) / 1.4 * 210;
      const x = pathByZ(z).x + Math.sign(u) * 520 * Math.pow(Math.abs(u), 2.2);
      p.setXYZ(i, x, terrain(x, z), z);
      uv.setXY(i, x * 0.08, z * 0.08);
    }
    tg.computeVertexNormals();
  }
  const gTex = groundTex(); gTex.repeat.set(1, 1);
  const ground = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ map: gTex, color: '#5D6E5F', roughness: 1 }));
  scene.add(ground);

  // stairs
  const sTex = stoneTex();
  const stoneMat = new THREE.MeshStandardMaterial({ map: sTex, color: '#8D929B', roughness: 0.92 });
  const stepG = new THREE.BoxGeometry(3.3, 0.5, 0.62);
  const stepMs = [];
  for (let d = 0.5; d < LEN - 9; d += 0.5) {
    const f = frameAt(d);
    const m = new THREE.Matrix4().makeBasis(f.right, UP, f.fwd.clone().negate());
    m.setPosition(f.p.x, f.p.y - 0.23, f.p.z);
    stepMs.push(m);
  }
  const steps = new THREE.InstancedMesh(stepG, stoneMat, stepMs.length);
  stepMs.forEach((m, i) => steps.setMatrixAt(i, m)); scene.add(steps);
  // plaza paving
  const plazaP = pathAt(LEN - 10);
  const plaza = new THREE.Mesh(new THREE.BoxGeometry(18, 0.4, 22), stoneMat);
  plaza.position.set(plazaP.x, plazaP.y - 0.2, plazaP.z - 6); scene.add(plaza);

  // gates
  const tor = toriiGeometry();
  const redMat = new THREE.MeshStandardMaterial({ color: VERMILION, roughness: 0.5, metalness: 0.05, emissive: '#3A0A04', emissiveIntensity: 0.35 });
  const blackMat = new THREE.MeshStandardMaterial({ color: '#141414', roughness: 0.5 });
  const gateMs = [];
  const sections = [[5, 31], [46, 72], [91, LEN - 26]];
  const gateAt = (d, s = 1) => {
    const f = frameAt(d);
    const m = new THREE.Matrix4().makeBasis(f.right, UP, f.fwd.clone().negate());
    m.scale(new THREE.Vector3(s, s * (0.97 + R() * 0.06), s));
    m.setPosition(f.p.x, f.p.y - 0.02, f.p.z);
    gateMs.push(m);
  };
  for (const [a, b] of sections) for (let d = a; d < b; d += 1.5) gateAt(d);
  gateAt(2.6, 1.7);                     // the great gate at the foot
  gateAt(LEN - 15, 1.45);               // and at the summit
  const gR = new THREE.InstancedMesh(tor.red, redMat, gateMs.length);
  const gB = new THREE.InstancedMesh(tor.black, blackMat, gateMs.length);
  gateMs.forEach((m, i) => { gR.setMatrixAt(i, m); gB.setMatrixAt(i, m); });
  scene.add(gR, gB);

  // stone lanterns
  const lan = lanternGeometry();
  const lanternMat = new THREE.MeshStandardMaterial({ map: sTex, color: '#7C828C', roughness: 0.95 });
  const paperMat = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#FFB45C', emissiveIntensity: 4.2 });
  const lanternPos = [];
  const lanternAt = (d, side, lat = 2.35) => {
    const f = frameAt(d);
    const p = f.p.clone().addScaledVector(f.right, side * lat);
    p.y = terrain(p.x, p.z);
    lanternPos.push(p);
  };
  for (let d = 2; d < LEN - 12; d += 5) lanternAt(d, (Math.floor(d / 5) % 2) ? 1 : -1);
  for (const d of [36, 41, 77, 82, LEN - 12, LEN - 8]) { lanternAt(d, 1, 2.6); lanternAt(d, -1, 2.6); }
  const lS = new THREE.InstancedMesh(lan.stone, lanternMat, lanternPos.length);
  const lG = new THREE.InstancedMesh(lan.glow, paperMat, lanternPos.length);
  lanternPos.forEach((p, i) => { const m = new THREE.Matrix4().makeRotationY(R() * 0.4).setPosition(p); lS.setMatrixAt(i, m); lG.setMatrixAt(i, m); });
  scene.add(lS, lG);
  // soft glows at every lantern: they turn the path into a string of lights from the air
  const glowMat = new THREE.SpriteMaterial({ map: glowTex, color: '#FFB25C', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const lanternGlows = lanternPos.map((p) => { const g = new THREE.Sprite(glowMat); g.position.set(p.x, p.y + 1.25, p.z); g.scale.setScalar(4.5); scene.add(g); return g; });
  void lanternGlows;
  // pooled point lights at the lanterns nearest the camera
  const rigN = mobile ? 4 : 7;
  const rig = [];
  for (let i = 0; i < rigN; i++) { const l = new THREE.PointLight('#FFAE58', 0, 11, 1.6); scene.add(l); rig.push(l); }
  const _cp = new THREE.Vector3();
  function updateRig(on) {
    _cp.copy(camera.position);
    const sorted = lanternPos.map((p) => [p, p.distanceToSquared(_cp)]).sort((a, b) => a[1] - b[1]);
    rig.forEach((l, i) => {
      const it = sorted[i];
      if (!it) { l.intensity = 0; return; }
      l.position.set(it[0].x, it[0].y + 1.25, it[0].z);
      l.intensity = on * 7 * (1 - ramp(Math.sqrt(it[1]), 18, 30));
    });
  }

  // cedars
  const ced = cedarGeometry();
  const folMat = new THREE.MeshStandardMaterial({ color: '#1E3328', roughness: 0.95, flatShading: true });
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#3A2B22', roughness: 1 });
  const treeMs = [];
  const N = mobile ? 520 : 1100;
  for (let i = 0, tries = 0; i < N && tries < N * 8; tries++) {
    const z = 30 - R() * 260;
    const p = pathByZ(z);
    const side = R() < 0.5 ? -1 : 1;
    const dist = 4.2 + Math.pow(R(), 1.6) * 110;
    const x = p.x + side * dist;
    if (z < -118 && Math.abs(x - 2.6) < 16) continue;                  // shrine plaza
    if (z < -52 && z > -100 && side < 0 && dist < 90) continue;         // the lookout's view
    if (z > -8 && Math.abs(x) < 10) continue;                          // the foot of the stairs
    const s = 0.8 + R() * 0.9;
    const m = new THREE.Matrix4().makeRotationY(R() * 6.3);
    m.scale(new THREE.Vector3(s, s * (0.9 + R() * 0.5), s));
    m.setPosition(x, terrain(x, z) - 0.2, z);
    treeMs.push(m); i++;
  }
  const tF = new THREE.InstancedMesh(ced.fol, folMat, treeMs.length);
  const tT = new THREE.InstancedMesh(ced.trunk, trunkMat, treeMs.length);
  treeMs.forEach((m, i) => { tF.setMatrixAt(i, m); tT.setMatrixAt(i, m); });
  const tint = new THREE.Color();
  for (let i = 0; i < treeMs.length; i++) { tint.setHSL(0.38 + R() * 0.06, 0.22 + R() * 0.12, 0.12 + R() * 0.08); tF.setColorAt(i, tint); }
  scene.add(tF, tT);

  // maples, the source of the leaves
  const mapleMat = new THREE.MeshStandardMaterial({ color: '#B0351A', roughness: 0.85, emissive: '#5A1406', emissiveIntensity: 0.5, flatShading: true });
  const maples = [];
  const blob = new THREE.IcosahedronGeometry(1, 1);
  const mapleAt = (d, side, lat, s = 1) => {
    const f = frameAt(d);
    const p = f.p.clone().addScaledVector(f.right, side * lat); p.y = terrain(p.x, p.z);
    const g = new THREE.Group(); g.position.copy(p); g.scale.setScalar(s);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.2, 2.8, 6), trunkMat); tr.position.y = 1.4; g.add(tr);
    for (let k = 0; k < 7; k++) {
      const b = new THREE.Mesh(blob, mapleMat);
      b.position.set((R() - 0.5) * 2.6, 2.8 + R() * 1.6, (R() - 0.5) * 2.6);
      b.scale.set(1 + R() * 0.6, 0.7 + R() * 0.4, 1 + R() * 0.6);
      g.add(b);
    }
    scene.add(g); maples.push(g.position.clone().add(new THREE.Vector3(0, 3.4 * s, 0)));
  };
  mapleAt(38, 1, 5.5, 1.1); mapleAt(43, -1, 6, 0.9); mapleAt(80, 1, 5.5, 1.2); mapleAt(LEN - 6, -1, 7.5, 1.4); mapleAt(LEN - 10, 1, 8, 1.2); mapleAt(1, 1, 6.5, 1.0);

  // shrine at the summit
  const top = pathAt(LEN);
  const shrine = new THREE.Group();
  const fTop = frameAt(LEN - 0.5);
  shrine.position.set(top.x, top.y, top.z - 2);
  shrine.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(fTop.right, UP, fTop.fwd.clone().negate()));
  scene.add(shrine);
  const woodMat = new THREE.MeshStandardMaterial({ color: '#3B2418', roughness: 0.8 });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#1F2328', roughness: 0.6, metalness: 0.3, flatShading: true, side: THREE.DoubleSide });
  const shojiMat = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#FFC67A', emissiveIntensity: 1.25 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(11, 0.9, 8), stoneMat); base.position.set(0, 0.45, -3); shrine.add(base);
  for (let k = 0; k < 3; k++) { const st = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.3, 0.45), stoneMat); st.position.set(0, 0.15 + k * 0.3 - 0.3, 1.2 - k * 0.42); shrine.add(st); }
  const body = new THREE.Mesh(new THREE.BoxGeometry(8.4, 3.4, 5.6), woodMat); body.position.set(0, 2.6, -3.4); shrine.add(body);
  for (let k = -3; k <= 3; k++) {
    if (k === 0) continue;
    const pnl = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 2.2), shojiMat); pnl.position.set(k * 1.12, 2.4, -0.58); shrine.add(pnl);
  }
  const door = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.5), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#FFB04A', emissiveIntensity: 1.8 })); door.position.set(0, 2.15, -0.57); shrine.add(door);
  for (const x of [-4.3, -1.6, 1.6, 4.3]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 3.5, 14), redMat); c.position.set(x, 2.6, -0.2); shrine.add(c); }
  const roof = new THREE.Mesh(roofGeometry(11.2, 8.8, 3.7, 0.95), roofMat); roof.position.set(0, 4.25, -3.4); shrine.add(roof);
  const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.2, 0.7, 8), roofMat); finial.position.set(0, 8.1, -3.4); shrine.add(finial);
  // shimenawa rope with paper streamers
  const ropeCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(-3.4, 4.05, -0.05), new THREE.Vector3(0, 3.55, 0.1), new THREE.Vector3(3.4, 4.05, -0.05)]);
  shrine.add(new THREE.Mesh(new THREE.TubeGeometry(ropeCurve, 40, 0.16, 10), new THREE.MeshStandardMaterial({ color: '#C9B27A', roughness: 1 })));
  const shideMat = new THREE.MeshStandardMaterial({ color: '#F3EFE6', emissive: '#7A7468', emissiveIntensity: 0.4, side: THREE.DoubleSide });
  for (const x of [-2.2, -0.8, 0.8, 2.2]) { const sd = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.6), shideMat); const y = ropeCurve.getPoint((x + 3.4) / 6.8).y; sd.position.set(x, y - 0.42, 0.12); shrine.add(sd); }
  // big paper lantern
  const chochinG = new THREE.LatheGeometry([0, 0.42, 0.56, 0.6, 0.56, 0.42, 0].map((r, i) => new THREE.Vector2(Math.max(r, 0.001), i * 0.22 - 0.66)), 24);
  const chochin = new THREE.Mesh(chochinG, new THREE.MeshStandardMaterial({ color: '#000', emissive: '#E8452A', emissiveIntensity: 2.4 }));
  chochin.position.set(0, 2.9, 0.4); shrine.add(chochin);
  const sl = new THREE.PointLight('#FFB063', 12, 16, 1.6); sl.position.set(0, 2.6, 2.4); shrine.add(sl);
  const sl2 = new THREE.PointLight('#FF6A3D', 8, 8, 1.6); sl2.position.set(0, 2.9, 1.2); shrine.add(sl2);

  // mist sheets in the valleys + soft wisps along the path
  const mTex = mistTex();
  const mists = [];
  const mistMat = (o) => new THREE.MeshBasicMaterial({ color: '#8C9AC2', alphaMap: mTex, transparent: true, opacity: o, depthWrite: false, fog: true, side: THREE.DoubleSide });
  for (let i = 0; i < (mobile ? 10 : 18); i++) {
    const z = 10 - R() * 220, p = pathByZ(z);
    const side = R() < 0.5 ? -1 : 1;
    const x = p.x + side * (12 + R() * 60);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), mistMat(0.16 + R() * 0.12));
    m.rotation.x = -Math.PI / 2; m.rotation.z = R() * 6;
    m.position.set(x, terrain(x, z) + 2 + R() * 5, z);
    scene.add(m); mists.push(m);
  }

  // falling maple leaves
  const LN = mobile ? 90 : 170;
  const leafMat = new THREE.MeshStandardMaterial({ map: leafTex(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8, emissive: '#4A1205', emissiveIntensity: 0.6 });
  const leaves = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.16, 0.16), leafMat, LN);
  leaves.frustumCulled = false;
  const L_ = [];
  const leafCol = ['#C8381C', '#E0662A', '#B32818', '#E8892E', '#9E2414'].map((c) => new THREE.Color(c));
  for (let i = 0; i < LN; i++) { L_.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), ax: new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).normalize(), a: R() * 6, w: 1 + R() * 3, ph: R() * 6, init: false }); leaves.setColorAt(i, leafCol[i % leafCol.length]); }
  scene.add(leaves);
  const _q = new THREE.Quaternion(), _m4 = new THREE.Matrix4(), _sc = new THREE.Vector3(1, 1, 1), _fw = new THREE.Vector3();
  function respawnLeaf(o, cam, fwd, anywhere) {
    const d = 1.5 + R() * 16, lat = (R() - 0.5) * 12;
    o.p.set(cam.x + fwd.x * d - fwd.z * lat, cam.y + (anywhere ? -1 + R() * 6 : 3 + R() * 4), cam.z + fwd.z * d + fwd.x * lat);
    o.v.set(0.25 + R() * 0.3, -(0.35 + R() * 0.35), (R() - 0.5) * 0.3);
    o.init = true;
  }
  // fireflies
  const FN = mobile ? 120 : 260;
  const fPos = new Float32Array(FN * 3), fSeed = new Float32Array(FN);
  const fBase = [];
  for (let i = 0; i < FN; i++) {
    const d = R() * LEN, f = frameAt(d);
    const p = f.p.clone().addScaledVector(f.right, (R() < 0.5 ? -1 : 1) * (2.6 + R() * 8)); p.y = terrain(p.x, p.z) + 0.4 + R() * 2.2;
    fBase.push(p); fSeed[i] = R();
  }
  const fGeo = new THREE.BufferGeometry();
  fGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
  fGeo.setAttribute('seed', new THREE.BufferAttribute(fSeed, 1));
  const fMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uMap: { value: glowTex }, uScale: { value: innerHeight * 0.5 * Math.min(devicePixelRatio, 2) } },
    vertexShader: `attribute float seed; uniform float uTime, uScale; varying float vA;
      void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vA = pow(max(sin(uTime * (0.8 + seed * 1.5) + seed * 50.0), 0.0), 3.0);
        gl_PointSize = (0.09 + seed * 0.05) * uScale / -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D uMap; varying float vA;
      void main(){ float a = texture2D(uMap, gl_PointCoord).a * vA; gl_FragColor = vec4(vec3(1.0, 0.86, 0.42) * a * 2.2, a); }`,
  });
  const fireflies = new THREE.Points(fGeo, fMat); fireflies.frustumCulled = false; scene.add(fireflies);

  // ── camera choreography ─────────────────────────────────────────────────
  // walk keys follow the path (d, lateral, height, look distance, look lateral, look height)
  const W = (at, d, lat, h, ld, llat, lh, fov, framing) => ({ at, kind: 'walk', d, lat, h, ld, llat, lh, fov, framing });
  const keys = [
    W(0, 0.6, 0.15, 1.5, 14, -0.3, 4.6, 52, 0.35),
    W(1, 17, 0.1, 1.62, 9, -0.2, 2.6, 54, 1),
    W(2, 37.5, -0.4, 1.65, 6, 4.5, 2.3, 50, 1),
    W(3, 57, 0.0, 1.62, 9, 0.2, 2.4, 54, 1),
    W(4, 79.5, 1.2, 2.1, -26, -34, -1.5, 52, 1),
    W(5, 98, 0.0, 1.62, 9, 0.0, 2.6, 54, 1),
    W(6, LEN - 31, 0.0, 1.6, 9, 0.0, 3.2, 52, 1),
    W(7, LEN - 18.5, 0.0, 1.75, 16, 0.0, 3.6, 46, 0.9),
  ];
  const aerial = { pos: new THREE.Vector3(-78, 96, 46), look: new THREE.Vector3(2, 6, -66) };
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _la = new THREE.Vector3(), _lb = new THREE.Vector3();
  function walkPose(k, pos, look) {
    const f = frameAt(k.d);
    pos.copy(f.p).addScaledVector(f.right, k.lat); pos.y += k.h;
    const g = frameAt(k.d + k.ld);
    look.copy(g.p).addScaledVector(g.right, k.llat); look.y += k.lh;
  }
  function pose(s, pos, look) {
    let fov, framing;
    if (s <= 7) {
      const i = Math.min(keys.length - 2, Math.floor(s)), a = keys[i], b = keys[i + 1];
      const t = ease(clamp(s - i));
      // interpolate along the path so the camera never cuts through a gate
      const k = {};
      for (const key of ['d', 'lat', 'h', 'llat', 'lh']) k[key] = lerp(a[key], b[key], t);
      // look-back chapter: blend the look target rather than the look distance
      walkPose({ ...k, ld: a.ld }, _a, _la);
      walkPose({ ...k, ld: b.ld }, _b, _lb);
      pos.copy(_a);
      look.copy(_la).lerp(_lb, t);
      fov = lerp(a.fov, b.fov, t); framing = lerp(a.framing, b.framing, t);
    } else {
      walkPose(keys[7], _a, _la);
      const t = ease(clamp(s - 7));
      pos.copy(_a).lerp(aerial.pos, t);
      pos.y += Math.sin(t * Math.PI) * 12;
      look.copy(_la).lerp(aerial.look, t);
      fov = lerp(48, 42, t); framing = lerp(0.9, 0.6, t);
    }
    return { fov, framing };
  }

  const _pos = new THREE.Vector3(), _look = new THREE.Vector3();
  const resize = () => { fMat.uniforms.uScale.value = innerHeight * 0.5 * renderer.getPixelRatio(); };
  addEventListener('resize', resize);
  let leafInit = false;

  return {
    update(st) {
      const s = st.s, t = st.time, dt = st.dt;
      const pz = pose(s, _pos, _look);
      const swayX = Math.sin(t * 0.37) * 0.06 + st.pointer.x * 0.22, swayY = Math.sin(t * 0.51) * 0.04 - st.pointer.y * 0.12;
      camera.position.copy(_pos);
      camera.position.x += swayX; camera.position.y += swayY;
      camera.lookAt(_look);
      let fov = pz.fov;
      if (st.width < st.height) fov *= 1 + 0.5 * (1 - st.width / st.height);
      if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
      st.framing = pz.framing;

      updateRig(1 - ramp(s, 7.3, 7.9) * 0.6);
      scene.fog.density = lerp(0.0175, 0.0042, ramp(s, 7.1, 7.9));
      halo.material.opacity = 0.19 + Math.sin(t * 0.3) * 0.015;

      // leaves
      camera.getWorldDirection(_fw); _fw.y = 0; _fw.normalize();
      for (let i = 0; i < LN; i++) {
        const o = L_[i];
        if (!leafInit || !o.init) respawnLeaf(o, camera.position, _fw, true);
        o.p.addScaledVector(o.v, dt);
        o.p.x += Math.sin(t * o.w + o.ph) * 0.25 * dt;
        o.a += dt * o.w * 1.2;
        const rel = _a.copy(o.p).sub(camera.position);
        if (o.p.y < camera.position.y - 2.5 || rel.length() > 22 || rel.dot(_fw) < -2) respawnLeaf(o, camera.position, _fw, false);
        _q.setFromAxisAngle(o.ax, o.a);
        _m4.compose(o.p, _q, _sc);
        leaves.setMatrixAt(i, _m4);
      }
      leafInit = true;
      leaves.instanceMatrix.needsUpdate = true;
      leaves.visible = s < 7.6;

      // fireflies wander around their homes
      for (let i = 0; i < FN; i++) {
        const b = fBase[i], k = fSeed[i] * 10;
        fPos[i * 3] = b.x + Math.sin(t * 0.3 + k) * 0.8; fPos[i * 3 + 1] = b.y + Math.sin(t * 0.5 + k * 1.3) * 0.4; fPos[i * 3 + 2] = b.z + Math.cos(t * 0.27 + k) * 0.8;
      }
      fGeo.attributes.position.needsUpdate = true;
      fMat.uniforms.uTime.value = t;
      mists.forEach((m, i) => { m.rotation.z += dt * 0.004 * (i % 2 ? 1 : -1); });

      glowMat.opacity = 0.85 * ramp(s, 7.2, 7.8);
      redMat.emissiveIntensity = 0.35 + 1.1 * ramp(s, 7.2, 7.9);
      stage.film.uDim.value = 0.28 * ramp(s, 4.6, 5.0) * (1 - ramp(s, 7.4, 7.8));
      stage.bloom.strength = 0.85;
    },
  };
}
