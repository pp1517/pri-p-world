import './style.css';
import '@fontsource/outfit/latin-500.css';
import '@fontsource/outfit/latin-600.css';
import '@fontsource/outfit/latin-700.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/orbitron/latin-700.css';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { world, PAL, roomAt } from './core.js';
import { makeSharedTextures } from './textures.js';
import { buildHouse, updateWalls, LAYOUT } from './house.js';
import { buildYard, buildHall, buildChildhood, buildSchool, buildCollege, buildSecret } from './rooms.js';
import { buildLab } from './lab.js';
import { buildGameRoom } from './game.js';
import { createPlayer } from './player.js';
import { createNav } from './nav.js';
import { createUI, notePhoto } from './ui.js';
import { sfx, unlockAudio } from './audio.js';
import { NPC_BUILDERS } from './npc.js';
import { PANELS } from './content.js';

const $ = (id) => document.getElementById(id);
const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } },
};
const setLoad = (p) => { $('load-bar').style.width = Math.round(p * 100) + '%'; };
const frame = () => new Promise((r) => requestAnimationFrame(() => r()));

async function boot() {
  // ── WebGL check ──
  const canvas = $('c');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (e) {
    $('enter').textContent = 'Open the text version';
    $('enter').disabled = false;
    $('load-bar').parentElement.hidden = true;
    $('loader').querySelector('.load-sub').textContent = "Your browser can't show the 3D house, but everything is in the text version.";
    const ui = createUI({});
    $('enter').onclick = $('enter-text').onclick = () => ui.openText();
    return;
  }
  setLoad(0.08);
  let pixelRatio = Math.min(window.devicePixelRatio || 1, isTouch ? 1.6 : 2);
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setClearColor(PAL.pink);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;

  // fonts must be ready before we paint text onto canvases
  await Promise.race([
    Promise.all(['500 40px Outfit', '600 40px Outfit', '700 40px Outfit', '400 16px Inter', '600 16px Inter', '700 40px Orbitron'].map((f) => document.fonts.load(f))),
    new Promise((r) => setTimeout(r, 2500)),
  ]).catch(() => {});
  setLoad(0.2);
  await frame();

  // ── scene ──
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PAL.pink);
  scene.fog = new THREE.Fog(PAL.pink, 34, 88);
  // soft studio reflections on metal and glass
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.16;
  world.scene = scene;
  world.statics = new THREE.Group();
  scene.add(world.statics);
  makeSharedTextures();

  const hemi = new THREE.HemisphereLight('#5C63B8', '#1A1022', 0.85);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#B9C8FF', 1.15);   // moonlight
  sun.castShadow = true;
  const sm = isTouch ? 1024 : 2048;
  sun.shadow.mapSize.set(sm, sm);
  const S = 19;
  Object.assign(sun.shadow.camera, { left: -S, right: S, top: S, bottom: -S, near: 1, far: 70 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);

  // ── build the world ──
  const house = buildHouse(); setLoad(0.3); await frame();
  buildYard(); buildHall(house); setLoad(0.45); await frame();
  buildChildhood(); buildSchool(); setLoad(0.6); await frame();
  buildCollege(house); buildSecret(house); setLoad(0.68); await frame();
  buildLab(house); buildGameRoom(house); setLoad(0.74); await frame();
  mergeStatics(world.statics);
  setLoad(0.8);

  const nav = createNav({ x0: -52, x1: 52, z0: -22, z1: 32 });
  nav.rebuild();
  const player = createPlayer(scene, nav);
  player.teleport(-2, 21, Math.PI);
  world.events.addEventListener('nav-dirty', () => nav.rebuild());

  // ── camera ──
  const camera = new THREE.PerspectiveCamera(36, 1, 0.5, 220);
  const cam = { yaw: 0.26, pitch: 0.93, dist: 19, zoom: 1, target: new THREE.Vector3(), intro: 0 };
  cam.target.set(player.pos.x, 0, player.pos.z);
  let resize = function () {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = camera.aspect < 1 ? 36 + Math.min(1 - camera.aspect, 0.55) * 34 : 36;
    camera.updateProjectionMatrix();
  };
  // bloom: only things brighter than white (neon, screens, lamps, the reactor) glow
  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(pixelRatio);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.7, 0.5, 1.0);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const resizeBase = resize;
  resize = () => { resizeBase(); composer.setPixelRatio(pixelRatio); composer.setSize(window.innerWidth, window.innerHeight); };
  window.addEventListener('resize', () => resize());
  resize();

  // ── portraits for the companion dialogs ──
  const portraits = renderPortraits(renderer);
  setLoad(0.9);

  // ── UI ──
  let found = new Set(store.get('pw-found', []));
  const total = world.interactables.filter((i) => i.discover !== false).length;
  const ui = createUI({
    onClose: () => {},
    onPromptClick: (it) => interact(it),
    onScram: () => {
      world.reactor.scram = 7;
      sfx.alarm();
      ui.toast('SCRAM! Control rods are in. (Relax, it’s a toy reactor.)', 3500);
    },
    onMap: () => openMap(),
    onTravel: (id) => travel(id),
  });
  ui.setCount(found.size, total);

  world.events.addEventListener('photo', (e) => notePhoto(e.detail.key, e.detail.url));
  world.events.addEventListener('boing', () => sfx.boing());
  let kickCool = 0;
  world.events.addEventListener('kick', () => { if (kickCool <= 0) { sfx.kick(); kickCool = 0.25; } });
  world.events.addEventListener('howzat', () => { sfx.howzat(); ui.toast('HOWZAT! Clean bowled!'); });
  world.events.addEventListener('lamp', () => sfx.click());
  world.events.addEventListener('toast', (e) => { sfx.click(); ui.toast(e.detail, 3000); });
  world.events.addEventListener('collision', () => { if (lastRoom === 'lab') sfx.blip(0.6); });
  world.events.addEventListener('secret-open', () => { sfx.rumble(); setTimeout(() => ui.toast('A secret passage opens…', 3000), 400); });

  function markFound(it) {
    if (it.discover === false || found.has(it.id)) return;
    found.add(it.id);
    store.set('pw-found', [...found]);
    ui.setCount(found.size, total);
    sfx.discover();
    if (found.size === total) setTimeout(() => ui.toast('You found everything. Thank you for exploring!', 4000), 900);
  }
  function interact(it) {
    if (!it || !it.enabled || ui.mode) return;
    player.clearPath();
    markFound(it);
    ui.hidePrompt();
    hintDone();
    if (it.onInteract && it.onInteract(it) === true) return;
    if (it.npc) ui.openDialog(it.npc, portraits[it.npc]);
    else if (it.panel && PANELS[it.panel]) ui.openPanel(it.panel);
  }

  function findNearest() {
    let best = null, bd = Infinity;
    for (const it of world.interactables) {
      if (!it.enabled) continue;
      const d = Math.hypot(player.pos.x - it.x, player.pos.z - it.z);
      if (d < it.radius && d < bd) { bd = d; best = it; }
    }
    return best;
  }

  // ── travel / map ──
  const ENTRY = { yard: [-2, 19.5, Math.PI], hall: [-2, 5.5, Math.PI], childhood: [-19, -2.5, Math.PI], school: [-2, -2.2, Math.PI], college: [16, -1.4, Math.PI],
    lab: [27.2, 4.5, Math.PI / 2], game: [-29.2, 4.5, -Math.PI / 2], secret: [26, -5, -Math.PI / 2] };
  function travel(id) {
    const e = ENTRY[id]; if (!e) return;
    const f = $('fade');
    f.classList.add('on');
    setTimeout(() => {
      player.teleport(e[0], e[1], e[2]);
      cam.target.set(e[0], 0, e[1]);
      f.classList.remove('on');
    }, 360);
  }
  function openMap() {
    ui.openMap({ layout: LAYOUT, player: player.pos, secretFound: !!world.secretOpen, discovered: { n: found.size, total } });
  }

  // ── input ──
  const keys = new Set();
  const input = { axis: { x: 0, y: 0 }, run: false };
  const KEYMAP = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };
  let nearest = null;
  window.addEventListener('keydown', (e) => {
    if (e.target.closest && e.target.closest('a, input, textarea')) return;
    if (ui.mode) {
      if (e.code === 'Escape') { ui.close(); e.preventDefault(); }
      else if (ui.mode === 'dialog' && ['KeyE', 'Enter', 'Space'].includes(e.code)) { ui.dialogNext(); e.preventDefault(); }
      else if (ui.mode !== 'dialog' && e.code === 'KeyE') { ui.close(); e.preventDefault(); }
      else if (ui.mode === 'map' && e.code === 'KeyM') { ui.close(); e.preventDefault(); }
      return;
    }
    if (!started) return;
    if (KEYMAP[e.code]) { keys.add(KEYMAP[e.code]); e.preventDefault(); hintMoved(); }
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') input.run = true;
    if (['KeyE', 'Enter', 'Space'].includes(e.code)) { e.preventDefault(); if (!e.repeat) interact(findNearest()); }
    if (e.code === 'KeyM') openMap();
  });
  window.addEventListener('keyup', (e) => {
    if (KEYMAP[e.code]) keys.delete(KEYMAP[e.code]);
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') input.run = false;
  });
  window.addEventListener('blur', () => { keys.clear(); input.run = false; });

  // pointer: tap / click to walk or interact, wheel + pinch to zoom
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const hitPt = new THREE.Vector3();
  const pointers = new Map();
  let pinch0 = 0, zoom0 = 1, down = null;
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture?.(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinch0 = Math.hypot(a.x - b.x, a.y - b.y); zoom0 = cam.zoom; down = null;
    } else down = { x: e.clientX, y: e.clientY, t: performance.now() };
    unlockAudio();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2 && pinch0) {
      const [a, b] = [...pointers.values()];
      cam.zoom = THREE.MathUtils.clamp(zoom0 * pinch0 / Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), 0.6, 1.6);
    }
  });
  const endPointer = (e) => {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinch0 = 0;
    if (!down || !started || ui.mode) { down = null; return; }
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    if (moved < 10 && performance.now() - down.t < 600) onTap(e.clientX, e.clientY);
    down = null;
  };
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', (e) => { pointers.delete(e.pointerId); down = null; pinch0 = 0; });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    cam.zoom = THREE.MathUtils.clamp(cam.zoom * (1 + Math.sign(e.deltaY) * 0.08), 0.6, 1.6);
  }, { passive: false });
  canvas.addEventListener('pointermove', (e) => {
    if (isTouch || ui.mode) return;
    setNdc(e.clientX, e.clientY);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(world.hitProxies.filter((m) => m.userData.interactable.enabled), false)[0];
    canvas.style.cursor = hit ? 'pointer' : 'default';
  });

  function setNdc(x, y) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
  }
  function onTap(x, y) {
    setNdc(x, y);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(world.hitProxies.filter((m) => m.userData.interactable.enabled), false);
    hintMoved();
    if (hits.length) {
      const it = hits[0].object.userData.interactable;
      const d = Math.hypot(player.pos.x - it.x, player.pos.z - it.z);
      if (d < it.radius) { interact(it); return; }
      const goal = nav.nearestFreePoint(it.x, it.z) || it;
      const pts = nav.findPath(player.pos.x, player.pos.z, goal.x, goal.z);
      if (pts) {
        showTarget(goal.x, goal.z);
        player.setPath(pts, () => {
          if (Math.hypot(player.pos.x - it.x, player.pos.z - it.z) < it.radius + 0.4) interact(it);
        });
      }
      return;
    }
    if (ray.ray.intersectPlane(floorPlane, hitPt)) {
      const pts = nav.findPath(player.pos.x, player.pos.z, hitPt.x, hitPt.z);
      if (pts) { player.setPath(pts); showTarget(pts[pts.length - 1].x, pts[pts.length - 1].z); }
    }
  }
  // little ring where you clicked
  const tgt = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.32, 32), new THREE.MeshBasicMaterial({ color: PAL.ink, transparent: true, opacity: 0, depthWrite: false }));
  tgt.rotation.x = -Math.PI / 2; tgt.renderOrder = 5;
  scene.add(tgt);
  let tgtT = 0;
  function showTarget(x, z) { tgt.position.set(x, 0.04, z); tgtT = 1; }

  // ── hint ──
  let movedFor = 0, hintGone = false;
  function hintMoved() { if (!hintGone) movedFor += 0.6; }
  function hintDone() { if (!hintGone) { hintGone = true; setTimeout(() => ui.hideHint(), 1800); } }
  ui.setHint(isTouch
    ? '<span>Tap the floor to walk</span><span>tap things to interact</span><span>pinch to zoom</span>'
    : '<span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or click to walk</span><span><kbd>E</kbd> interact</span><span><kbd>Shift</kbd> run</span><span><kbd>M</kbd> map</span>');

  // ── start ──
  let started = false;
  setLoad(1);
  $('enter').disabled = false;
  $('enter').textContent = 'Enter';
  $('enter').focus({ preventScroll: true });
  const start = () => {
    if (started) return;
    started = true;
    unlockAudio();
    sfx.open();
    $('loader').classList.add('gone');
    $('hud').hidden = false;
    cam.intro = 1;
    canvas.focus({ preventScroll: true });
  };
  $('enter').addEventListener('click', start);
  $('enter-text').addEventListener('click', () => { start(); ui.openText(); });

  // ── loop ──
  const timer = new THREE.Timer();
  timer.connect?.(document);
  const tmp = new THREE.Vector3();
  const ctx = { playerPos: player.pos, playerVel: player.vel, roomId: 'yard' };
  let t = 0, slowFrames = 0, perfT = 0, lastRoom = '', secretSeen = !!store.get('pw-secret', false);
  const promptPos = new THREE.Vector3();

  let lastNow = 0;
  const clockGap = (now) => { const g = lastNow ? (now - lastNow) / 1000 : 0.016; lastNow = now; return g; };
  function loop(now) {
    timer.update(now);
    const dt = Math.min(timer.getDelta(), 0.05);
    t += dt;
    kickCool -= dt;

    // input → player
    input.axis.x = (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0);
    input.axis.y = (keys.has('u') ? 1 : 0) - (keys.has('d') ? 1 : 0);
    player.frozen = !!ui.mode || !started;
    if (player.frozen) { input.axis.x = input.axis.y = 0; }
    player.update(dt, input, cam.yaw);
    if (player.moving && !hintGone) { movedFor += dt; if (movedFor > 4) hintDone(); }

    const room = roomAt(player.pos.x, player.pos.z);
    const roomId = room ? room.id : 'yard';
    ctx.roomId = roomId;
    if (roomId !== lastRoom) {
      lastRoom = roomId;
      ui.setRoom(roomId);
      if (roomId === 'secret' && !secretSeen) {
        secretSeen = true; store.set('pw-secret', true);
        sfx.discover();
        ui.toast('You found the secret room!', 3200);
      }
    }

    for (const fn of world.updaters) fn(dt, t, ctx);
    updateWalls(dt, player.pos.x, player.pos.z, roomId);
    for (const m of world.mirrors) { const on = m.room === roomId; m.ref.visible = on; m.fb.visible = !on; }

    // camera follow (with a little look-ahead and an intro swoop)
    tmp.set(player.pos.x + player.vel.x * 0.25, 0, player.pos.z + player.vel.y * 0.25);
    cam.target.lerp(tmp, 1 - Math.exp(-dt * 4));
    if (cam.intro > 0) cam.intro = Math.max(0, cam.intro - dt / 2.6);
    const e = cam.intro * cam.intro * (3 - 2 * cam.intro);
    const dist = cam.dist * cam.zoom * (camera.aspect < 1 ? 1.05 : 1) + e * 22;
    const pitch = cam.pitch + e * 0.32;
    const yaw = cam.yaw + e * 0.5;
    camera.position.set(
      cam.target.x + Math.sin(yaw) * Math.cos(pitch) * dist,
      Math.sin(pitch) * dist,
      cam.target.z + Math.cos(yaw) * Math.cos(pitch) * dist,
    );
    camera.lookAt(cam.target.x, 0.7, cam.target.z);

    // sun + shadow camera follow the player (snapped to texels to avoid shimmer)
    const texel = (2 * S) / sm;
    const sx = Math.round(cam.target.x / texel) * texel, sz = Math.round(cam.target.z / texel) * texel;
    sun.position.set(sx - 9, 22, sz + 12);
    sun.target.position.set(sx, 0, sz);

    // nearest interactable → prompt + markers
    nearest = findNearest();
    for (const it of world.interactables) {
      if (!it.enabled) continue;
      if (it.marker) {
        const isNear = nearest === it;
        const base = found.has(it.id) ? 0.12 : 0.38 + Math.sin(t * 2.4 + it.x) * 0.14;
        const want = isNear ? 0.9 : base;
        const mm = it.marker.userData.mat;
        mm.opacity += (want - mm.opacity) * (1 - Math.exp(-dt * 8));
        const gem = it.marker.userData.gem;
        gem.rotation.y += dt * 1.2;
        gem.position.y = 0.3 + Math.sin(t * 2 + it.z) * 0.04;
        it.marker.visible = it.room !== 'secret' || !!world.secretOpen;
      }
    }
    if (nearest && !ui.mode && started) {
      promptPos.set(nearest.x, nearest.y, nearest.z);
      if (nearest.hit) promptPos.set(nearest.proxy.position.x, nearest.y, nearest.proxy.position.z);
      if (nearest.ax !== undefined) promptPos.set(nearest.ax, nearest.y, nearest.az);
      promptPos.project(camera);
      const x = (promptPos.x * 0.5 + 0.5) * window.innerWidth, y = (-promptPos.y * 0.5 + 0.5) * window.innerHeight;
      ui.showPrompt(nearest, Math.max(90, Math.min(window.innerWidth - 90, x)), Math.max(70, y), isTouch);
    } else ui.hidePrompt();

    if (tgtT > 0) { tgtT = Math.max(0, tgtT - dt * 1.4); tgt.material.opacity = tgtT * 0.8; tgt.scale.setScalar(1 + (1 - tgtT) * 0.6); }

    composer.render();

    // adaptive resolution for slower devices
    // adaptive quality: below ~36 fps, first lower the resolution, then drop the glow pass
    const realDt = timer.getDelta ? Math.min(clockGap(now), 0.5) : dt;
    perfT += realDt; slowFrames++;
    if (perfT > 3) {
      const fps = slowFrames / perfT;
      if (fps < 36 && pixelRatio > 1) { pixelRatio = Math.max(1, pixelRatio - 0.25); renderer.setPixelRatio(pixelRatio); resize(); }
      else if (fps < 30 && bloom.enabled && !window.__pwKeepBloom) { bloom.enabled = false; }
      perfT = 0; slowFrames = 0;
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  window.__pw = { world, player, camera, cam, ui, travel, interact, nav, renderer };
}

// Merge static meshes by material to keep draw calls low.
function mergeStatics(root) {
  root.updateMatrixWorld(true);
  const buckets = new Map();
  const remove = [];
  const isDynamic = (o) => { for (let p = o; p && p !== root; p = p.parent) if (p.userData.dynamic) return true; return false; };
  root.traverse((o) => {
    if (!o.isMesh || Array.isArray(o.material) || isDynamic(o)) return;
    const g = o.geometry;
    if (Object.keys(g.attributes).sort().join(',') !== 'normal,position,uv') return;
    if (o.matrixWorld.determinant() < 0) return;
    const key = `${o.material.uuid}|${o.castShadow}|${o.receiveShadow}|${g.index ? 'i' : 'n'}`;
    if (!buckets.has(key)) buckets.set(key, { mat: o.material, cast: o.castShadow, receive: o.receiveShadow, geos: [] });
    buckets.get(key).geos.push(g.clone().applyMatrix4(o.matrixWorld));
    remove.push(o);
  });
  for (const o of remove) o.parent.remove(o);
  for (const b of buckets.values()) {
    const merged = mergeGeometries(b.geos, false);
    if (!merged) continue;
    const m = new THREE.Mesh(merged, b.mat);
    m.castShadow = b.cast; m.receiveShadow = b.receive;
    root.add(m);
    b.geos.forEach((g) => g.dispose());
  }
}

function renderPortraits(renderer) {
  const size = 256;
  const rt = new THREE.WebGLRenderTarget(size, size);
  rt.texture.colorSpace = THREE.SRGBColorSpace;
  const sc = new THREE.Scene();
  sc.add(new THREE.HemisphereLight('#FFFFFF', '#D9C8F2', 2.4));
  const dl = new THREE.DirectionalLight('#FFFFFF', 2.2); dl.position.set(1.5, 2.5, 3); sc.add(dl);
  const cam = new THREE.PerspectiveCamera(28, 1, 0.1, 30);
  const out = {};
  const px = new Uint8Array(size * size * 4);
  const cnv = document.createElement('canvas'); cnv.width = cnv.height = size;
  const c2 = cnv.getContext('2d');
  const prevClear = renderer.getClearColor(new THREE.Color()), prevAlpha = renderer.getClearAlpha();
  for (const key of Object.keys(NPC_BUILDERS)) {
    try {
      const npc = NPC_BUILDERS[key]();
      sc.add(npc.group);
      npc.update(0.016, 1.3, null);
      const box = new THREE.Box3().setFromObject(npc.group);
      const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
      const d = Math.max(s.x, s.y) * 2.3;
      cam.position.set(c.x + d * 0.18, c.y + s.y * 0.08, c.z + d);
      cam.lookAt(c.x, c.y, c.z);
      renderer.setRenderTarget(rt);
      renderer.setClearColor(0x000000, 0);
      renderer.clear();
      renderer.render(sc, cam);
      renderer.readRenderTargetPixels(rt, 0, 0, size, size, px);
      const img = c2.createImageData(size, size);
      for (let y = 0; y < size; y++) img.data.set(px.subarray((size - 1 - y) * size * 4, (size - y) * size * 4), y * size * 4);
      c2.clearRect(0, 0, size, size);
      c2.putImageData(img, 0, 0);
      out[key] = cnv.toDataURL('image/png');
      sc.remove(npc.group);
    } catch { /* portrait is optional */ }
  }
  renderer.setRenderTarget(null);
  renderer.setClearColor(prevClear, prevAlpha);
  rt.dispose();
  return out;
}

boot().catch((e) => {
  console.error(e);
  const b = document.getElementById('enter');
  if (b) {
    const ui = createUI({});
    b.textContent = 'Open the text version'; b.disabled = false;
    b.onclick = () => ui.openText();
  }
});
