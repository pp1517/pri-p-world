// Shared renderer: HDR scene → bloom → tone mapping → a film pass (vignette,
// grain, fade, dim), driven every frame by the smoothed scroll story.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { reducedMotion } from './ui.js';

// Replaces any NaN/Inf pixel before the bloom, which would otherwise smear a
// single bad pixel across the whole frame.
const SanitizeShader = {
  uniforms: { tDiffuse: { value: null } },
  vertexShader: /* glsl */`
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    varying vec2 vUv;
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      if (any(isnan(c)) || any(isinf(c))) c = vec4(0.0, 0.0, 0.0, 1.0);
      gl_FragColor = vec4(min(c.rgb, vec3(40.0)), c.a);
    }`,
};

const FilmShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uVignette: { value: 0.9 },
    uGrain: { value: 0.035 },
    uFade: { value: 0 },
    uDim: { value: 0 },
    uAberration: { value: 0.0012 },
    uTint: { value: new THREE.Color(1, 1, 1) },
  },
  vertexShader: /* glsl */`
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform float uTime, uVignette, uGrain, uFade, uDim, uAberration;
    uniform vec3 uTint;
    varying vec2 vUv;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec2 d = vUv - 0.5;
      float r2 = dot(d, d);
      vec2 off = d * r2 * uAberration * 6.0;
      vec3 col = vec3(
        texture2D(tDiffuse, vUv + off).r,
        texture2D(tDiffuse, vUv).g,
        texture2D(tDiffuse, vUv - off).b);
      col *= uTint;
      float vig = smoothstep(0.95, 0.2, sqrt(r2) * uVignette * 1.35);
      col *= mix(0.42, 1.0, vig);
      col *= 1.0 - uDim;
      float g = hash(vUv * vec2(1920.0, 1080.0) + fract(uTime * 7.13)) - 0.5;
      col += g * uGrain;
      col *= 1.0 - uFade;
      gl_FragColor = vec4(col, 1.0);
    }`,
};

export function createStage({
  canvas, ui, background = '#000000', exposure = 1, bloom = {}, fov = 40, near = 0.1, far = 600,
}) {
  const mobile = matchMedia('(max-width: 800px)').matches || matchMedia('(pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = exposure;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const maxDpr = mobile ? 1.5 : 2;
  let dpr = Math.min(devicePixelRatio || 1, maxDpr);
  renderer.setPixelRatio(dpr);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(background);
  const camera = new THREE.PerspectiveCamera(fov, innerWidth / innerHeight, near, far);

  const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: mobile ? 2 : 4 });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new ShaderPass(SanitizeShader));
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(256, 256), bloom.strength ?? 0.8, bloom.radius ?? 0.6, bloom.threshold ?? 0.9);
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());
  const film = new ShaderPass(FilmShader);
  composer.addPass(film);

  const state = {
    s: 0, sRaw: 0, p: 0, time: 0, dt: 0, mobile,
    pointer: { x: 0, y: 0 },
    framing: 0,                 // 0 = centred, 1 = subject pushed right of the text column
    width: innerWidth, height: innerHeight,
  };

  function applyFraming() {
    const w = state.width, h = state.height;
    const shift = state.width > 900 ? state.framing * w * 0.17 : 0;
    if (Math.abs(shift) < 0.5) { if (camera.view) camera.clearViewOffset(); }
    else camera.setViewOffset(w, h, -shift, 0, w, h);
  }
  function resize() {
    state.width = innerWidth; state.height = innerHeight;
    camera.aspect = state.width / state.height;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(dpr);
    renderer.setSize(state.width, state.height, false);
    composer.setPixelRatio(dpr);
    composer.setSize(state.width, state.height);
    applyFraming();
  }
  addEventListener('resize', resize);
  resize();

  // adaptive quality: drop resolution, then bloom, if the device is struggling
  // (uses real frame times; stalls over 250 ms are hitches or a throttled tab, not load)
  let acc = 0, frames = 0, strikes = 0;
  function adapt(rawDt) {
    if (rawDt > 0.25) return;
    acc += rawDt; frames++;
    if (acc < 2) return;
    const fps = frames / acc; acc = 0; frames = 0;
    if (fps < 42 && dpr > 1) { dpr = Math.max(1, dpr - 0.25); resize(); }
    else if (fps < 30 && bloomPass.enabled && ++strikes >= 2 && !window.__keepBloom) bloomPass.enabled = false;
  }

  let update = () => {};
  let last = performance.now();
  let running = false;
  function frame(now) {
    const rawDt = (now - last) / 1000;
    const dt = Math.min(0.05, rawDt); last = now;
    state.dt = dt; state.time += dt;
    const r = ui.story.read();
    state.sRaw = r.s;
    const k = reducedMotion ? 1 : 1 - Math.exp(-dt * 3.2);
    state.s += (r.s - state.s) * k;
    state.p += (r.p - state.p) * k;
    if (Math.abs(r.s - state.s) < 1e-4) state.s = r.s;
    const pk = 1 - Math.exp(-dt * 2.2);
    state.pointer.x += (ui.pointer.nx - state.pointer.x) * pk;
    state.pointer.y += (ui.pointer.ny - state.pointer.y) * pk;
    const framing = state.framing;
    update(state);
    if (state.framing !== framing) applyFraming();
    film.uniforms.uTime.value = state.time;
    ui.frame(state);
    composer.render(dt);
    adapt(rawDt);
  }
  function start() { if (!running) { running = true; last = performance.now(); renderer.setAnimationLoop(frame); } }
  function stop() { running = false; renderer.setAnimationLoop(null); }
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));

  return {
    THREE, renderer, scene, camera, composer, bloom: bloomPass, film: film.uniforms, state,
    run(fn) { update = fn; start(); },
    // Compile every material up front (including hidden parts of the story) so
    // scrolling into a new scene never stalls on shader compilation.
    async precompile() {
      const hidden = [];
      scene.traverse((o) => { if (!o.visible) { hidden.push(o); o.visible = true; } });
      try {
        if (renderer.compileAsync) await renderer.compileAsync(scene, camera);
        else renderer.compile(scene, camera);
      } catch (e) { /* compile lazily instead */ }
      hidden.forEach((o) => { o.visible = false; });
    },
    renderOnce() { update(state); composer.render(0); },
  };
}

// ── small helpers shared by the scenes ──────────────────────────────────────
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => t * t * (3 - 2 * t);
export const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
// 0 → 1 as x moves from a to b, smoothed
export const ramp = (x, a, b) => smooth(clamp((x - a) / (b - a)));
// 1 inside [a, b], easing in/out over `w`
export const window_ = (x, a, b, w = 0.4) => ramp(x, a - w, a) * (1 - ramp(x, b, b + w));

// Seeded random so every visit looks the same.
export function rng(seed = 7) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Canvas → texture.
export function canvasTexture(w, h, draw, { srgb = true, repeat = null, mipmaps = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(repeat[0], repeat[1]); }
  tex.generateMipmaps = mipmaps;
  tex.anisotropy = 8;
  return tex;
}

// Soft round sprite for particles and glows.
export function glowTexture(size = 128, falloff = 2.2) {
  return canvasTexture(size, size, (ctx, w) => {
    const g = ctx.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      g.addColorStop(t, `rgba(255,255,255,${Math.pow(1 - t, falloff).toFixed(3)})`);
    }
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, w);
  });
}

// Keyframe track: array of { at, ...values } sorted by `at`; returns eased values at s.
export function keyframes(keys) {
  return (s) => {
    if (s <= keys[0].at) return keys[0];
    const last = keys[keys.length - 1];
    if (s >= last.at) return last;
    let i = 0;
    while (i < keys.length - 2 && s >= keys[i + 1].at) i++;
    const a = keys[i], b = keys[i + 1];
    const t = ease(clamp((s - a.at) / (b.at - a.at)));
    const out = {};
    for (const k in a) {
      if (k === 'at') continue;
      const va = a[k], vb = b[k] ?? va;
      if (va && va.isVector3) out[k] = va.clone().lerp(vb, t);
      else if (typeof va === 'number') out[k] = lerp(va, vb, t);
      else out[k] = t < 0.5 ? va : vb;
    }
    return out;
  };
}
