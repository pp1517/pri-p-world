import * as THREE from 'three';
import { world, box, cyl, sphere, group, lambert } from './core.js';

export const PLAYER_R = 0.32;

function avatar() {
  const root = new THREE.Group();
  const body = group(root);
  const skin = '#E0AA82', hair = '#33241C', shirt = '#3E63DD', pants = '#2B2F4A', shoe = '#FBF8EF';
  const legs = [], arms = [];
  for (const s of [-1, 1]) {
    const leg = group(body, { x: s * 0.11, y: 0.5 });
    box(leg, 0.15, 0.44, 0.17, pants, { y: -0.22, r: 0.06 });
    box(leg, 0.17, 0.1, 0.26, shoe, { y: -0.45, z: 0.04, r: 0.04 });
    legs.push(leg);
  }
  box(body, 0.46, 0.48, 0.3, shirt, { y: 0.74, r: 0.13 });
  box(body, 0.2, 0.05, 0.02, '#FFFFFF', { y: 0.84, z: 0.152, cast: false });   // little collar stripe
  for (const s of [-1, 1]) {
    const arm = group(body, { x: s * 0.29, y: 0.93, rz: s * 0.08 });
    box(arm, 0.12, 0.38, 0.13, shirt, { y: -0.17, r: 0.055 });
    sphere(arm, 0.07, skin, { y: -0.4, seg: 10 });
    arms.push(arm);
  }
  const head = group(body, { y: 1.25 });
  sphere(head, 0.33, skin, { seg: 24 });
  sphere(head, 0.345, hair, { y: 0.06, z: -0.03, half: true, seg: 24 });
  box(head, 0.5, 0.12, 0.16, hair, { y: 0.2, z: 0.22, rx: 0.35, r: 0.05 });
  for (const s of [-1, 1]) {
    sphere(head, 0.045, '#2A1A3A', { x: s * 0.11, y: 0.0, z: 0.3, seg: 10, cast: false });
    sphere(head, 0.05, '#F3A6A6', { x: s * 0.2, y: -0.08, z: 0.25, sz: 0.4, seg: 8, cast: false });
    sphere(head, 0.06, skin, { x: s * 0.32, y: -0.02, seg: 8 });
  }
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
      walkPhase += dt * (4 + sp * 1.6);
      const amp = Math.min(sp / 5.2, 1.2);
      a.legs[0].rotation.x = Math.sin(walkPhase) * 0.7 * amp;
      a.legs[1].rotation.x = -Math.sin(walkPhase) * 0.7 * amp;
      a.arms[0].rotation.x = -Math.sin(walkPhase) * 0.6 * amp;
      a.arms[1].rotation.x = Math.sin(walkPhase) * 0.6 * amp;
      a.body.position.y = Math.abs(Math.sin(walkPhase)) * 0.06 * amp + (sp < 0.2 ? Math.sin(performance.now() / 600) * 0.008 : 0);
      a.body.rotation.x = 0.08 * amp;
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
