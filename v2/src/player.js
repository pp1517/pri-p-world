import * as THREE from 'three';
import { world, box, cyl, sphere, torus, group, lambert, glow } from './core.js';
import { TEX } from './textures.js';

export const PLAYER_R = 0.3;

function capsule(parent, r, len, color, o = {}) {
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 14), lambert(color, o.mat || {}));
  m.position.set(o.x || 0, o.y || 0, o.z || 0);
  if (o.sx || o.sz) m.scale.set(o.sx || 1, 1, o.sz || 1);
  m.castShadow = true; m.receiveShadow = true;
  parent.add(m);
  return m;
}

// A normally proportioned, faceless figure (architectural-render style).
function avatar() {
  const root = new THREE.Group();
  const body = group(root);
  const skin = '#C48D67', hair = '#17110E', top = '#6B6A82', pants = '#2C3246', shoe = '#ECE8E0';
  const legs = [], arms = [];
  for (const s of [-1, 1]) {
    const leg = group(body, { x: s * 0.1, y: 0.92 });
    capsule(leg, 0.072, 0.74, pants, { y: -0.44 });
    box(leg, 0.12, 0.08, 0.26, shoe, { y: -0.88, z: 0.05, r: 0.035 });
    legs.push(leg);
  }
  capsule(body, 0.17, 0.34, top, { y: 1.24, sx: 1.15, sz: 0.78 });
  capsule(body, 0.15, 0.1, pants, { y: 0.98, sx: 1.1, sz: 0.8 });
  box(body, 0.05, 0.16, 0.012, null, { mat: glow('#7FE3FF', 0.9), x: -0.08, y: 1.33, z: 0.135, cast: false });
  torus(body, 0.085, 0.03, top, { y: 1.5, rx: Math.PI / 2, tseg: 20 });
  cyl(body, 0.045, 0.05, 0.1, skin, { y: 1.54, seg: 10 });
  for (const s of [-1, 1]) {
    const arm = group(body, { x: s * 0.235, y: 1.44, rz: s * 0.06 });
    capsule(arm, 0.055, 0.46, top, { y: -0.28 });
    sphere(arm, 0.05, skin, { y: -0.58, seg: 10 });
    arms.push(arm);
  }
  const head = group(body, { y: 1.67 });
  sphere(head, 0.115, skin, { sx: 0.92, sy: 1.08, seg: 22 });
  sphere(head, 0.122, hair, { y: 0.03, z: -0.012, sx: 0.95, sz: 1.04, half: true, seg: 22 });
  box(head, 0.19, 0.04, 0.07, hair, { y: 0.085, z: 0.085, rx: 0.4, r: 0.015 });
  // soft halo on the floor so you never lose yourself in the dark
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6),
    new THREE.MeshBasicMaterial({ map: TEX.dot, color: '#8FB8FF', transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.rotation.x = -Math.PI / 2; halo.position.y = 0.03;
  root.add(halo);
  return { root, body, legs, arms, head };
}

export function createPlayer(scene, nav) {
  const a = avatar();
  scene.add(a.root);
  const pos = new THREE.Vector3(-2, 0, 18);
  const vel = new THREE.Vector2();
  let facing = Math.PI;      // facing north (towards the house)
  let walkPhase = 0;
  let path = null;
  let onArrive = null;
  const p = {
    pos, vel, avatar: a, running: false, frozen: false,
    get moving() { return vel.lengthSq() > 0.04; },
    setPath(pts, cb) { path = pts && pts.length ? pts : null; onArrive = cb || null; },
    clearPath() { path = null; onArrive = null; },
    hasPath: () => !!path,
    teleport(x, z, face = Math.PI) {
      pos.set(x, 0, z); vel.set(0, 0); facing = face; path = null; onArrive = null;
      a.root.position.copy(pos); a.root.rotation.y = facing;
    },
    update(dt, input, camYaw) {
      // desired direction: keyboard (camera-relative) or path following
      let dx = 0, dz = 0;
      const k = input.axis;
      if (!p.frozen && (k.x || k.y)) {
        path = null; onArrive = null;
        const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw);
        const rx = Math.cos(camYaw), rz = -Math.sin(camYaw);
        dx = fx * k.y + rx * k.x; dz = fz * k.y + rz * k.x;
        const l = Math.hypot(dx, dz); dx /= l; dz /= l;
      } else if (!p.frozen && path) {
        let target = path[0];
        let tx = target.x - pos.x, tz = target.z - pos.z;
        let d = Math.hypot(tx, tz);
        while (d < (path.length > 1 ? 0.35 : 0.12) && path.length) {
          path.shift();
          if (!path.length) break;
          target = path[0]; tx = target.x - pos.x; tz = target.z - pos.z; d = Math.hypot(tx, tz);
        }
        if (!path.length) {
          path = null;
          const cb = onArrive; onArrive = null;
          if (cb) cb();
        } else {
          dx = tx / d; dz = tz / d;
          if (path.length === 1 && d < 0.6) { dx *= d / 0.6; dz *= d / 0.6; }
        }
      }
      const speed = (input.run || p.running) ? 8.5 : 5.2;
      const ax = dx * speed, az = dz * speed;
      const blend = 1 - Math.exp(-dt * ((dx || dz) ? 12 : 16));
      vel.x += (ax - vel.x) * blend;
      vel.y += (az - vel.y) * blend;
      const prevX = pos.x, prevZ = pos.z;
      pos.x += vel.x * dt; pos.z += vel.y * dt;
      const hit = resolveCollisions(pos, PLAYER_R);
      if (hit) world.events.dispatchEvent(new CustomEvent('bump', { detail: hit }));
      // stuck on a path? (e.g. path blocked by an NPC) → give up gracefully
      if (path && Math.hypot(pos.x - prevX, pos.z - prevZ) < speed * dt * 0.15 && (dx || dz)) {
        p._stuck = (p._stuck || 0) + dt;
        if (p._stuck > 0.6) { const cb = onArrive; path = null; onArrive = null; p._stuck = 0; if (cb) cb(); }
      } else p._stuck = 0;

      // animation
      const sp = Math.hypot(vel.x, vel.y);
      if (sp > 0.2) {
        const want = Math.atan2(vel.x, vel.y);
        let d = want - facing; d = Math.atan2(Math.sin(d), Math.cos(d));
        facing += d * (1 - Math.exp(-dt * 14));
      }
      walkPhase += dt * (3 + sp * 1.45);
      const amp = Math.min(sp / 5.2, 1.2);
      a.legs[0].rotation.x = Math.sin(walkPhase) * 0.55 * amp;
      a.legs[1].rotation.x = -Math.sin(walkPhase) * 0.55 * amp;
      a.arms[0].rotation.x = -Math.sin(walkPhase) * 0.45 * amp;
      a.arms[1].rotation.x = Math.sin(walkPhase) * 0.45 * amp;
      a.body.position.y = Math.abs(Math.sin(walkPhase)) * 0.035 * amp + (sp < 0.2 ? Math.sin(performance.now() / 700) * 0.004 : 0);
      a.body.rotation.x = 0.04 * amp;
      a.root.position.copy(pos);
      a.root.rotation.y = facing;
    },
  };
  return p;
}

// Push a circle out of every collider it overlaps. Returns the tag of something bumped.
export function resolveCollisions(pos, r) {
  let bumped = null;
  for (let iter = 0; iter < 3; iter++) {
    let any = false;
    for (const c of world.colliders) {
      if (!c.enabled) continue;
      if (pos.x < c.minX - r || pos.x > c.maxX + r || pos.z < c.minZ - r || pos.z > c.maxZ + r) continue;
      const cx = Math.max(c.minX, Math.min(pos.x, c.maxX));
      const cz = Math.max(c.minZ, Math.min(pos.z, c.maxZ));
      let dx = pos.x - cx, dz = pos.z - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue;
      if (d2 > 1e-8) {
        const d = Math.sqrt(d2);
        pos.x += (dx / d) * (r - d); pos.z += (dz / d) * (r - d);
      } else {
        // centre inside the box: push out along the shallowest axis
        const l = pos.x - c.minX, rr = c.maxX - pos.x, t = pos.z - c.minZ, b = c.maxZ - pos.z;
        const m = Math.min(l, rr, t, b);
        if (m === l) pos.x = c.minX - r; else if (m === rr) pos.x = c.maxX + r;
        else if (m === t) pos.z = c.minZ - r; else pos.z = c.maxZ + r;
      }
      any = true;
      if (c.tag && c.tag !== 'wall') bumped = c;
    }
    for (const c of world.circles || []) {
      const dx = pos.x - c.x, dz = pos.z - c.z, rr = r + c.r;
      const d2 = dx * dx + dz * dz;
      if (d2 >= rr * rr || d2 < 1e-8) continue;
      const d = Math.sqrt(d2);
      pos.x += (dx / d) * (rr - d); pos.z += (dz / d) * (rr - d);
      any = true;
    }
    if (!any) break;
  }
  // world bounds (soft fence around the yard)
  pos.x = Math.max(-52, Math.min(52, pos.x));
  pos.z = Math.max(-22, Math.min(32, pos.z));
  return bumped;
}
