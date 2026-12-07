// Deep space: a nebula, a plasma where matter and antimatter annihilate and
// a small excess of matter survives, a galaxy forming, and finally a planet.
import * as THREE from 'three';
import { clamp, lerp, ramp, rng, glowTexture, keyframes, canvasTexture } from '../pro/engine.js';

const GLSL_NOISE = /* glsl */`
  float hash1(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float noise3(vec3 x) {
    vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash1(i), hash1(i + vec3(1,0,0)), f.x), mix(hash1(i + vec3(0,1,0)), hash1(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash1(i + vec3(0,0,1)), hash1(i + vec3(1,0,1)), f.x), mix(hash1(i + vec3(0,1,1)), hash1(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  float fbm3(vec3 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 6; i++) { v += a * noise3(p); p = p * 2.02 + vec3(11.3, 7.1, 3.7); a *= 0.5; } return v; }
`;

// Bake a texture on the GPU with a fragment shader (fast, no CPU noise).
function bake(renderer, w, h, fragment, uniforms = {}) {
  const rt = new THREE.WebGLRenderTarget(w, h, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping });
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `varying vec2 vUv;\n${GLSL_NOISE}\n${fragment}`,
    depthTest: false, depthWrite: false,
  });
  const sc = new THREE.Scene(); sc.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));
  const prev = renderer.getRenderTarget();
  renderer.setRenderTarget(rt); renderer.render(sc, new THREE.Camera()); renderer.setRenderTarget(prev);
  mat.dispose();
  return rt.texture;
}

const CLOUD = /* glsl */`
  uniform float uSeed;
  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    vec3 q = vec3(vUv * 2.6, uSeed);
    vec3 w = vec3(fbm3(q), fbm3(q + vec3(5.2, 1.3, 2.1)), 0.0);
    float d = fbm3(q + 2.2 * w);
    d = smoothstep(0.32, 0.92, d);
    float fall = smoothstep(1.0, 0.18, length(p) + (fbm3(q * 1.7) - 0.5) * 0.35);
    float a = d * fall;
    gl_FragColor = vec4(vec3(a), a);
  }`;

const PLANET_DAY = /* glsl */`
  void main() {
    float lon = vUv.x * 6.2831853, lat = (vUv.y - 0.5) * 3.1415926;
    vec3 dir = vec3(cos(lat) * cos(lon), sin(lat), cos(lat) * sin(lon));
    float h = fbm3(dir * 2.2 + 4.0) + 0.18 * fbm3(dir * 9.0);
    float land = smoothstep(0.585, 0.605, h);
    float ice = smoothstep(0.72, 0.8, abs(dir.y) + (fbm3(dir * 6.0) - 0.5) * 0.2);
    vec3 deep = vec3(0.02, 0.07, 0.17), shallow = vec3(0.05, 0.19, 0.33);
    vec3 ocean = mix(deep, shallow, smoothstep(0.45, 0.6, h));
    float dry = smoothstep(0.45, 0.62, fbm3(dir * 3.5 + 9.0)) * (1.0 - smoothstep(0.35, 0.7, abs(dir.y)));
    vec3 green = vec3(0.12, 0.22, 0.09), desert = vec3(0.45, 0.36, 0.22), rock = vec3(0.32, 0.29, 0.26);
    vec3 ground = mix(mix(green, desert, dry), rock, smoothstep(0.68, 0.8, h));
    vec3 col = mix(ocean, ground, land);
    col = mix(col, vec3(0.88, 0.92, 0.96), ice);
    gl_FragColor = vec4(col, 1.0 - land * (1.0 - ice));
  }`;
const PLANET_CLOUDS = /* glsl */`
  void main() {
    float lon = vUv.x * 6.2831853, lat = (vUv.y - 0.5) * 3.1415926;
    vec3 dir = vec3(cos(lat) * cos(lon), sin(lat), cos(lat) * sin(lon));
    vec3 w = vec3(fbm3(dir * 3.0), fbm3(dir * 3.0 + 7.7), fbm3(dir * 3.0 + 3.3));
    float c = fbm3(dir * 4.0 + w * 1.8);
    c = smoothstep(0.5, 0.75, c);
    gl_FragColor = vec4(vec3(c), c);
  }`;

export function buildScene(stage) {
  const { scene, camera, renderer, state } = stage;
  const R = rng(5);
  const mobile = state.mobile;
  const dotTex = glowTexture(128, 2.6);

  // ── starfield that travels with the camera (infinitely far) ─────────────
  const sky = new THREE.Group(); scene.add(sky);
  {
    const n = mobile ? 3000 : 6500, p = new Float32Array(n * 3), c = new Float32Array(n * 3), sz = new Float32Array(n);
    const tints = [[1, 0.86, 0.7], [0.75, 0.84, 1], [1, 1, 1], [1, 0.95, 0.85]];
    for (let i = 0; i < n; i++) {
      const u = R() * 2 - 1, a = R() * Math.PI * 2, r = Math.sqrt(1 - u * u), d = 3000;
      // a faint band (our own galaxy) carries more stars
      const band = R() < 0.45;
      const y = band ? (R() - 0.5) * 0.22 : u;
      const rr = Math.sqrt(1 - y * y);
      p[i * 3] = Math.cos(a) * rr * d; p[i * 3 + 1] = y * d; p[i * 3 + 2] = Math.sin(a) * rr * d;
      const t = tints[Math.floor(R() * tints.length)], b = 0.35 + Math.pow(R(), 3) * 0.9;
      c[i * 3] = t[0] * b; c[i * 3 + 1] = t[1] * b; c[i * 3 + 2] = t[2] * b;
      sz[i] = 1 + Math.pow(R(), 6) * 3.2;
      void r;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    g.setAttribute('size', new THREE.BufferAttribute(sz, 1));
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uDpr: { value: renderer.getPixelRatio() } },
      vertexShader: `attribute float size; attribute vec3 color; varying vec3 vC; uniform float uTime, uDpr;
        void main(){ vC = color * (0.75 + 0.25 * sin(uTime * (0.5 + fract(position.x) * 2.0) + position.y));
          gl_PointSize = size * uDpr; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `varying vec3 vC; void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d); gl_FragColor = vec4(vC * a, a); }`,
    });
    sky.add(new THREE.Points(g, m));
    sky.userData.mat = m;
    // a soft milky band
    const bandTex = bake(renderer, 512, 256, `uniform float uSeed; void main(){ float y = abs(vUv.y - 0.5) * 2.0; float d = fbm3(vec3(vUv * vec2(10.0, 3.0), uSeed)); float a = smoothstep(1.0, 0.0, y) * smoothstep(0.35, 0.8, d) * 0.9; gl_FragColor = vec4(vec3(a), a); }`, { uSeed: { value: 3.3 } });
    const bandMesh = new THREE.Mesh(new THREE.CylinderGeometry(2900, 2900, 900, 64, 1, true), new THREE.MeshBasicMaterial({ map: bandTex, color: '#8C7BC8', transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide }));
    bandMesh.rotation.z = 0.5; bandMesh.rotation.x = 0.2; sky.add(bandMesh);
  }

  // ── act 1: the nebula ───────────────────────────────────────────────────
  const clouds = [0.7, 2.1, 3.9, 5.3, 8.6].map((seed) => bake(renderer, mobile ? 256 : 512, mobile ? 256 : 512, CLOUD, { uSeed: { value: seed } }));
  const nebula = new THREE.Group(); scene.add(nebula);
  const palette = ['#6A3FD4', '#C2348E', '#2A4BD8', '#1E9FB0', '#8A2BB8', '#F2B35E', '#D9466B'];
  const nebMats = [];
  const NN = mobile ? 46 : 78;
  for (let i = 0; i < NN; i++) {
    const dark = R() < 0.16;
    const mat = new THREE.SpriteMaterial({
      map: clouds[Math.floor(R() * clouds.length)],
      color: dark ? '#000000' : palette[Math.floor(Math.pow(R(), 1.15) * palette.length)],
      transparent: true, opacity: dark ? 0.55 : 0.07 + R() * 0.11,
      depthWrite: false, blending: dark ? THREE.NormalBlending : THREE.AdditiveBlending, rotation: R() * 6.28,
    });
    if (!dark) mat.opacity = 0.11 + R() * 0.17;
    mat.userData.base = mat.opacity;
    const s = new THREE.Sprite(mat);
    if (i < NN * 0.6) {                       // the main cloud, framed by the opening shot
      const a = R() * Math.PI * 2, r = Math.sqrt(R()) * 120;
      s.position.set(60 + Math.cos(a) * r, (R() - 0.5) * 90, -170 + Math.sin(a) * r * 0.9);
    } else {
      const z = 60 - R() * 460;
      s.position.set((R() - 0.5) * 320, (R() - 0.5) * 160 + Math.sin(z * 0.01) * 20, z);
    }
    s.scale.setScalar(90 + R() * 210);
    nebula.add(s); nebMats.push(mat);
  }
  // bright stars embedded in the nebula, with diffraction spikes
  const spikeTex = canvasTexture(256, 256, (ctx, w) => {
    const c = w / 2;
    const g = ctx.createRadialGradient(c, c, 0, c, c, c);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.08, 'rgba(255,255,255,0.6)'); g.addColorStop(0.3, 'rgba(255,255,255,0.08)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, w);
    for (const [dx, dy] of [[1, 0], [0, 1]]) {
      const lg = ctx.createLinearGradient(c - dx * c, c - dy * c, c + dx * c, c + dy * c);
      lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(0.5, 'rgba(255,255,255,0.9)'); lg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = lg;
      if (dx) ctx.fillRect(0, c - 1.2, w, 2.4); else ctx.fillRect(c - 1.2, 0, 2.4, w);
    }
  });
  const heroStars = [];
  for (let i = 0; i < 9; i++) {
    const m = new THREE.SpriteMaterial({ map: spikeTex, color: ['#FFF4E0', '#CFE2FF', '#FFE2B8'][i % 3], transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const s = new THREE.Sprite(m);
    s.position.set((R() - 0.5) * 220, (R() - 0.5) * 110, 20 - R() * 380);
    s.scale.setScalar(10 + R() * 18);
    nebula.add(s); heroStars.push(s);
  }
  {
    const n = mobile ? 500 : 1100, p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { p[i * 3] = (R() - 0.5) * 320; p[i * 3 + 1] = (R() - 0.5) * 170; p[i * 3 + 2] = 60 - R() * 460; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const m = new THREE.PointsMaterial({ map: dotTex, size: 1.6, color: '#F4ECFF', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    nebula.add(new THREE.Points(g, m)); nebMats.push(Object.assign(m, { userData: { base: 1 } }));
  }

  // ── act 2: matter and antimatter ────────────────────────────────────────
  const PC = new THREE.Vector3(0, 0, -520);
  const PN = mobile ? 2200 : 4800;
  const pPos = new Float32Array(PN * 3), pType = new Float32Array(PN), pTau = new Float32Array(PN), pSeed = new Float32Array(PN), pTarget = new Float32Array(PN * 3);
  const centers = [];
  for (let k = 0; k < 6; k++) centers.push(new THREE.Vector3((R() - 0.5) * 60, (R() - 0.5) * 30, (R() - 0.5) * 50));
  for (let i = 0; i < PN; i++) {
    const u = R() * 2 - 1, a = R() * Math.PI * 2, r = 46 * Math.cbrt(R());
    const s = Math.sqrt(1 - u * u);
    pPos[i * 3] = Math.cos(a) * s * r; pPos[i * 3 + 1] = u * r * 0.7; pPos[i * 3 + 2] = Math.sin(a) * s * r;
    const anti = i % 2 === 1;
    pType[i] = anti ? 1 : 0;
    pTau[i] = (!anti && R() < 0.06) ? 2.0 : 0.02 + R() * 0.96;      // ~6% of matter survives (art; nature: 1 in 10⁹)
    pSeed[i] = R();
    const c = centers[Math.floor(R() * centers.length)];
    const rr = Math.pow(R(), 2) * 7;
    pTarget[i * 3] = c.x + (R() - 0.5) * rr; pTarget[i * 3 + 1] = c.y + (R() - 0.5) * rr * 0.6; pTarget[i * 3 + 2] = c.z + (R() - 0.5) * rr;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  pGeo.setAttribute('kind', new THREE.BufferAttribute(pType, 1));
  pGeo.setAttribute('tau', new THREE.BufferAttribute(pTau, 1));
  pGeo.setAttribute('seed', new THREE.BufferAttribute(pSeed, 1));
  pGeo.setAttribute('target', new THREE.BufferAttribute(pTarget, 3));
  const pMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uA: { value: 0 }, uGather: { value: 0 }, uFade: { value: 0 }, uScale: { value: innerHeight * 0.5 }, uMap: { value: dotTex } },
    vertexShader: /* glsl */`
      attribute float kind, tau, seed; attribute vec3 target;
      uniform float uTime, uA, uGather, uFade, uScale;
      varying vec3 vCol; varying float vAlpha;
      void main() {
        vec3 p = position;
        float t = uTime * (0.25 + seed * 0.35) + seed * 30.0;
        p += vec3(sin(t), sin(t * 1.3 + 1.7), cos(t * 0.9)) * (1.2 + seed * 1.8);
        float survivor = step(1.5, tau);
        p = mix(p, target + vec3(sin(t * 0.7), cos(t * 0.6), sin(t * 0.5)) * 0.6, uGather * survivor);
        float alive = smoothstep(uA - 0.015, uA + 0.015, tau);
        float dying = smoothstep(0.0, 0.025, uA - tau) * (1.0 - smoothstep(0.025, 0.09, uA - tau)) * (1.0 - survivor);
        dying *= 0.55 + 0.45 * sin(uTime * 18.0 + seed * 120.0);
        vec3 matter = vec3(1.0, 0.74, 0.32), anti = vec3(0.42, 0.82, 1.0);
        vCol = mix(mix(matter, anti, kind) * 1.6, vec3(2.6, 2.5, 2.4), dying);
        vAlpha = (alive * (0.75 + 0.25 * sin(t * 3.0)) + dying * 1.6) * uFade * (1.0 + survivor * uGather * 1.4);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = (0.7 + seed * 0.7 + dying * 2.2 + survivor * uGather * 0.9) * uScale / -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      uniform sampler2D uMap; varying vec3 vCol; varying float vAlpha;
      void main() { float a = texture2D(uMap, gl_PointCoord).a * vAlpha; if (a < 0.003) discard; gl_FragColor = vec4(vCol * a, a); }`,
  });
  const plasma = new THREE.Points(pGeo, pMat);
  plasma.position.copy(PC); plasma.frustumCulled = false; scene.add(plasma);
  const glowCore = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, color: '#FFB86A', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  glowCore.position.copy(PC); glowCore.scale.setScalar(160); scene.add(glowCore);

  // ── act 3: a galaxy ─────────────────────────────────────────────────────
  const GC = new THREE.Vector3(0, -40, -1500);
  const GN = mobile ? 26000 : 70000;
  const gPos = new Float32Array(GN * 3), gCol = new Float32Array(GN * 3), gSize = new Float32Array(GN);
  const inner = new THREE.Color('#FFD9A0'), outer = new THREE.Color('#5E7BFF'), pink = new THREE.Color('#FF5FA8'), tmp = new THREE.Color();
  const GR = 300, arms = 4, spin = 1.15;
  for (let i = 0; i < GN; i++) {
    const r = Math.pow(R(), 1.6) * GR;
    const arm = (i % arms) / arms * Math.PI * 2;
    const ang = arm + r / GR * spin * Math.PI * 2;
    const spread = (0.08 + 0.5 * (1 - r / GR)) * 40;
    const rx = Math.pow(R(), 3) * (R() < 0.5 ? 1 : -1) * spread;
    const ry = Math.pow(R(), 3) * (R() < 0.5 ? 1 : -1) * spread * 0.32;
    const rz = Math.pow(R(), 3) * (R() < 0.5 ? 1 : -1) * spread;
    gPos[i * 3] = Math.cos(ang) * r + rx; gPos[i * 3 + 1] = ry * (1.4 - r / GR); gPos[i * 3 + 2] = Math.sin(ang) * r + rz;
    tmp.copy(inner).lerp(outer, Math.pow(r / GR, 0.8));
    if (R() < 0.035 && r > 60) tmp.copy(pink);
    gCol[i * 3] = tmp.r; gCol[i * 3 + 1] = tmp.g; gCol[i * 3 + 2] = tmp.b;
    gSize[i] = 0.6 + Math.pow(R(), 5) * 2.4;
  }
  const galGeo = new THREE.BufferGeometry();
  galGeo.setAttribute('position', new THREE.BufferAttribute(gPos, 3));
  galGeo.setAttribute('color', new THREE.BufferAttribute(gCol, 3));
  galGeo.setAttribute('size', new THREE.BufferAttribute(gSize, 1));
  const galMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uOpacity: { value: 0 }, uScale: { value: innerHeight * 0.5 }, uTime: { value: 0 } },
    vertexShader: `attribute float size; attribute vec3 color; varying vec3 vC; uniform float uScale, uOpacity;
      void main(){ vC = color * uOpacity; vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = max(1.2, size * 1.7 * uScale / -mv.z); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec3 vC; void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.05, d); gl_FragColor = vec4(vC * a * 1.9, a); }`,
  });
  const galaxy = new THREE.Points(galGeo, galMat);
  galaxy.position.copy(GC); galaxy.rotation.set(-0.42, 0, 0.22); galaxy.frustumCulled = false; scene.add(galaxy);
  const bulge = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, color: '#FFD49A', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  bulge.position.copy(GC); bulge.scale.setScalar(240); scene.add(bulge);
  const galDust = [];
  for (let i = 0; i < 26; i++) {
    const m = new THREE.SpriteMaterial({ map: clouds[i % clouds.length], color: ['#5E7BFF', '#B54BD6', '#FF6FA8'][i % 3], transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, rotation: R() * 6 });
    const s = new THREE.Sprite(m);
    const r = 40 + R() * 220, a = R() * 6.28;
    s.position.set(Math.cos(a) * r, (R() - 0.5) * 12, Math.sin(a) * r).applyEuler(galaxy.rotation).add(GC);
    s.scale.setScalar(90 + R() * 110); scene.add(s); galDust.push(m);
  }

  // ── act 4: a sun and a planet ───────────────────────────────────────────
  const PL = new THREE.Vector3(0, 0, -2600);
  const sunDir = new THREE.Vector3(-0.6, 0.3, 0.74).normalize();
  const sunPos = PL.clone().addScaledVector(sunDir, 900);
  const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, color: new THREE.Color(3, 2.6, 2.0), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  sun.position.copy(sunPos); sun.scale.setScalar(90); scene.add(sun);
  const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, color: '#FFB46A', transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }));
  sunGlow.position.copy(sunPos); sunGlow.scale.setScalar(900); scene.add(sunGlow);
  const dayTex = bake(renderer, mobile ? 1024 : 2048, mobile ? 512 : 1024, PLANET_DAY);
  const cloudTex = bake(renderer, mobile ? 1024 : 2048, mobile ? 512 : 1024, PLANET_CLOUDS);
  dayTex.anisotropy = cloudTex.anisotropy = 8;
  const planetGroup = new THREE.Group(); planetGroup.position.copy(PL); scene.add(planetGroup);
  const PR = 34;
  const planetMat = new THREE.ShaderMaterial({
    uniforms: { uDay: { value: dayTex }, uSun: { value: sunDir }, uOpacity: { value: 0 } },
    vertexShader: `varying vec3 vN, vW, vL; varying vec2 vUv;
      void main(){ vUv = uv; vN = normalize(mat3(modelMatrix) * normal); vL = position; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `${GLSL_NOISE}
      uniform sampler2D uDay; uniform vec3 uSun; uniform float uOpacity; varying vec3 vN, vW, vL; varying vec2 vUv;
      void main(){
        vec3 n = normalize(vN); vec4 tex = texture2D(uDay, vUv);
        float l = dot(n, uSun);
        vec3 V = normalize(cameraPosition - vW);
        vec3 H = normalize(uSun + V);
        float spec = pow(max(dot(n, H), 0.0), 60.0) * tex.a * 0.9 * step(0.0, l);
        vec3 col = tex.rgb * (max(l, 0.0) * 1.35 + 0.012) + vec3(1.0, 0.85, 0.6) * spec;
        float night = smoothstep(0.08, -0.18, l);
        float city = smoothstep(0.74, 0.86, noise3(normalize(vL) * 420.0)) * smoothstep(0.5, 0.72, noise3(normalize(vL) * 9.0)) * (1.0 - tex.a);
        col += vec3(1.0, 0.74, 0.42) * city * night * 0.75;
        float rim = pow(1.0 - max(dot(n, V), 0.0), 3.0);
        col += vec3(0.3, 0.55, 1.0) * rim * smoothstep(-0.3, 0.4, l) * 0.6;
        gl_FragColor = vec4(col * uOpacity, 1.0);
      }`,
  });
  const planet = new THREE.Mesh(new THREE.SphereGeometry(PR, mobile ? 72 : 128, mobile ? 48 : 96), planetMat);
  planet.rotation.z = 0.41; planetGroup.add(planet);
  const cloudMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uClouds: { value: cloudTex }, uSun: { value: sunDir }, uOpacity: { value: 0 } },
    vertexShader: `varying vec3 vN; varying vec2 vUv; void main(){ vUv = uv; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform sampler2D uClouds; uniform vec3 uSun; uniform float uOpacity; varying vec3 vN; varying vec2 vUv;
      void main(){ float c = texture2D(uClouds, vUv).a; float l = dot(normalize(vN), uSun);
        vec3 col = vec3(0.95, 0.97, 1.0) * (max(l, 0.0) * 1.2 + 0.01);
        gl_FragColor = vec4(col, c * 0.85 * uOpacity); }`,
  });
  const cloudsMesh = new THREE.Mesh(new THREE.SphereGeometry(PR * 1.012, mobile ? 72 : 128, mobile ? 48 : 96), cloudMat);
  cloudsMesh.rotation.z = 0.41; planetGroup.add(cloudsMesh);
  const atmoMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide,
    uniforms: { uSun: { value: sunDir }, uOpacity: { value: 0 } },
    vertexShader: `varying vec3 vN, vW; void main(){ vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 uSun; uniform float uOpacity; varying vec3 vN, vW;
      void main(){ vec3 n = normalize(vN); vec3 V = normalize(cameraPosition - vW);
        float f = pow(1.0 - abs(dot(n, V)), 2.2); float l = smoothstep(-0.45, 0.6, dot(-n, uSun) * -1.0);
        gl_FragColor = vec4(vec3(0.32, 0.6, 1.0) * f * (0.15 + l) * 1.4 * uOpacity, 1.0); }`,
  });
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(PR * 1.09, 96, 64), atmoMat);
  planetGroup.add(atmo);
  // a small moon
  const moonM = new THREE.Mesh(new THREE.SphereGeometry(4.2, 48, 32), new THREE.MeshStandardMaterial({ color: '#9C9A96', roughness: 1 }));
  planetGroup.add(moonM);
  const sunLight = new THREE.DirectionalLight('#FFF0DD', 0);
  sunLight.position.copy(sunDir).multiplyScalar(100); scene.add(sunLight);

  // ── space dust near the camera (gives a sense of speed) ─────────────────
  const DN = mobile ? 600 : 1400;
  const dPos = new Float32Array(DN * 3);
  for (let i = 0; i < DN; i++) { dPos[i * 3] = (R() - 0.5) * 120; dPos[i * 3 + 1] = (R() - 0.5) * 80; dPos[i * 3 + 2] = (R() - 0.5) * 120; }
  const dGeo = new THREE.BufferGeometry(); dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
  const dMat = new THREE.PointsMaterial({ map: dotTex, size: 0.5, color: '#CFC8FF', transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending });
  const dust = new THREE.Points(dGeo, dMat); dust.frustumCulled = false; scene.add(dust);
  const dBase = new THREE.Vector3();

  // ── camera choreography ─────────────────────────────────────────────────
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const camKeys = keyframes([
    { at: 0, pos: V(0, 6, 70), look: V(14, -4, -60), fov: 55, framing: 0.35 },
    { at: 1, pos: V(-24, 12, -120), look: V(26, 0, -250), fov: 55, framing: 1 },
    { at: 2, pos: V(-30, 20, -420), look: V(0, 0, -520), fov: 50, framing: 1 },
    { at: 3, pos: V(-12, 9, -458), look: V(0, 0, -520), fov: 50, framing: 1 },
    { at: 4, pos: V(46, 28, -468), look: V(0, 2, -522), fov: 50, framing: 1 },
    { at: 5, pos: V(-470, 400, -1060), look: V(0, -40, -1500), fov: 48, framing: 1 },
    { at: 6, pos: V(210, 70, -1290), look: V(0, -45, -1500), fov: 50, framing: 1 },
    { at: 7, pos: V(96, 34, -2470), look: V(0, 0, -2600), fov: 44, framing: 0.9 },
    { at: 8, pos: V(52, 12, -2532), look: V(-12, 2, -2600), fov: 44, framing: 0.6 },
  ]);
  const _look = new THREE.Vector3(), _prev = new THREE.Vector3(), _vel = new THREE.Vector3();
  const resize = () => {
    const sc = innerHeight * 0.5 * renderer.getPixelRatio();
    pMat.uniforms.uScale.value = sc; galMat.uniforms.uScale.value = sc;
    sky.userData.mat.uniforms.uDpr.value = renderer.getPixelRatio();
  };
  addEventListener('resize', resize); resize();

  return {
    update(st) {
      const s = st.s, t = st.time, dt = st.dt;
      const k = camKeys(s);
      _prev.copy(camera.position);
      camera.position.copy(k.pos);
      camera.position.x += Math.sin(t * 0.21) * 1.2 + st.pointer.x * 3;
      camera.position.y += Math.sin(t * 0.17) * 0.8 - st.pointer.y * 2;
      _look.copy(k.look);
      camera.lookAt(_look);
      camera.rotateZ(Math.sin(t * 0.13) * 0.012);
      let fov = k.fov;
      if (st.width < st.height) fov *= 1 + 0.5 * (1 - st.width / st.height);
      if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
      st.framing = k.framing;
      sky.position.copy(camera.position);
      sky.userData.mat.uniforms.uTime.value = t;
      sky.rotation.y = t * 0.002;

      // act visibility
      const neb = 1 - ramp(s, 1.4, 2.0);
      nebula.visible = neb > 0.01;
      for (const m of nebMats) m.opacity = m.userData.base * neb;
      heroStars.forEach((h, i) => { h.material.opacity = neb * (0.75 + 0.25 * Math.sin(t * (0.7 + i * 0.13) + i)); });
      const plas = ramp(s, 1.5, 2.0) * (1 - ramp(s, 4.5, 4.95));
      plasma.visible = plas > 0.01;
      pMat.uniforms.uFade.value = plas;
      pMat.uniforms.uA.value = ramp(s, 2.15, 3.55) * 1.02;
      pMat.uniforms.uGather.value = ramp(s, 3.6, 4.4);
      pMat.uniforms.uTime.value = t;
      glowCore.material.opacity = plas * (0.05 + 0.32 * ramp(s, 2.2, 3.0) * (1 - ramp(s, 3.2, 3.8)));
      const gal = ramp(s, 4.3, 4.95) * (1 - ramp(s, 6.4, 6.9));
      galaxy.visible = gal > 0.01;
      galMat.uniforms.uOpacity.value = gal;
      galaxy.rotation.y = t * 0.012;
      bulge.material.opacity = gal * 0.55;
      galDust.forEach((m) => { m.opacity = gal * 0.09; });
      const pl = ramp(s, 6.3, 6.9);
      planetGroup.visible = sun.visible = sunGlow.visible = pl > 0.01;
      planetMat.uniforms.uOpacity.value = pl; cloudMat.uniforms.uOpacity.value = pl; atmoMat.uniforms.uOpacity.value = pl;
      sun.material.opacity = pl; sunGlow.material.opacity = pl * 0.5;
      sunLight.intensity = pl * 2.2;
      planet.rotation.y = t * 0.02; cloudsMesh.rotation.y = t * 0.026;
      moonM.position.set(Math.cos(t * 0.05 + 2) * 70, Math.sin(t * 0.05 + 2) * 12, Math.sin(t * 0.05 + 2) * 70);

      // dust follows the camera in a wrapped box
      dust.position.copy(dBase);
      _vel.copy(camera.position).sub(_prev);
      for (let i = 0; i < DN; i++) {
        for (let a = 0; a < 3; a++) {
          const half = a === 1 ? 40 : 60;
          let v = dPos[i * 3 + a] - (camera.position.getComponent(a) - dBase.getComponent(a));
          v = ((v + half) % (2 * half) + 2 * half) % (2 * half) - half;
          dPos[i * 3 + a] = v + camera.position.getComponent(a) - dBase.getComponent(a);
        }
      }
      dGeo.attributes.position.needsUpdate = true;
      dMat.opacity = 0.35 + Math.min(0.5, _vel.length() * 0.08);

      stage.film.uDim.value = 0.25 * ramp(s, 4.6, 5.0) * (1 - ramp(s, 7.4, 7.8));
      stage.bloom.strength = 0.9;
      void dt;
    },
  };
}
