import * as THREE from 'three';
import { PAL, box, cyl, sphere, cone, torus, group, lambert, basic, glow } from './core.js';
import { TEX } from './textures.js';

// Four original little companions (one per room). Each returns
// { group, update(dt, t, playerPos) }.

function eyes(g, { y, z, dx = 0.13, r = 0.085, pupil = '#2A1A3A' }) {
  const parts = [];
  for (const s of [-1, 1]) {
    const e = group(g, { x: s * dx, y, z });
    sphere(e, r, '#FFFFFF', { seg: 14, cast: false });
    sphere(e, r * 0.58, pupil, { z: r * 0.6, seg: 12, cast: false });
    sphere(e, r * 0.18, '#FFFFFF', { x: r * 0.22, y: r * 0.25, z: r * 0.95, seg: 8, cast: false });
    parts.push(e);
  }
  return parts;
}
function smile(g, { y, z, w = 0.07, color = '#2A1A3A' }) {
  torus(g, w, 0.012, color, { y, z, rx: 0, rz: Math.PI, arc: Math.PI * 0.8, tseg: 16, cast: false })
    .rotation.set(0, 0, Math.PI + Math.PI * 0.1);
}
function glowSprite(parent, tex, size, y, opacity = 0.8) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
  s.scale.setScalar(size); s.position.y = y;
  parent.add(s);
  return s;
}

function makeCompanion(build) {
  const root = new THREE.Group();
  const body = group(root);
  const parts = build(body);
  let blinkT = 2 + Math.random() * 3;
  const phase = Math.random() * 6;
  return {
    group: root,
    body,
    update(dt, t, player) {
      body.position.y = Math.sin(t * 2.2 + phase) * 0.035;
      blinkT -= dt;
      const closed = blinkT < 0.12;
      if (blinkT < 0) blinkT = 2.5 + Math.random() * 3;
      for (const e of parts.eyes) e.scale.y = closed ? 0.12 : 1;
      if (player) {
        const dx = player.x - root.position.x, dz = player.z - root.position.z;
        const want = dx * dx + dz * dz < 36 ? Math.atan2(dx, dz) : root.userData.restRy || 0;
        let d = want - root.rotation.y;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        root.rotation.y += d * (1 - Math.exp(-dt * 5));
      }
      parts.update?.(dt, t);
    },
  };
}

export function ember() {
  return makeCompanion((g) => {
    sphere(g, 0.42, '#FF8A65', { y: 0.45, sy: 0.92, seg: 24 });
    sphere(g, 0.29, '#FFD9BE', { y: 0.38, z: 0.25, sz: 0.5, seg: 18, cast: false });
    for (const s of [-1, 1]) {
      sphere(g, 0.12, '#E8684A', { x: s * 0.19, y: 0.07, z: 0.08, seg: 12 });
      sphere(g, 0.1, '#FF8A65', { x: s * 0.42, y: 0.42, z: 0.05, seg: 12 });
    }
    const e = eyes(g, { y: 0.56, z: 0.33 });
    smile(g, { y: 0.44, z: 0.385 });
    const flame = group(g, { y: 0.8 });
    cone(flame, 0.17, 0.46, null, { mat: glow('#FF7A1A', 1.6), y: 0.2, seg: 14, cast: false });
    cone(flame, 0.09, 0.3, null, { mat: glow('#FFE36E', 1.8), y: 0.14, z: 0.03, seg: 12, cast: false });
    const halo = glowSprite(flame, TEX.dotWarm, 0.9, 0.18, 0.55);
    return {
      eyes: e,
      update(dt, t) {
        flame.scale.set(1 + Math.sin(t * 13) * 0.05, 1 + Math.sin(t * 9) * 0.12 + Math.sin(t * 23) * 0.04, 1);
        flame.rotation.z = Math.sin(t * 5) * 0.08;
        halo.material.opacity = 0.45 + Math.sin(t * 11) * 0.1;
      },
    };
  });
}

export function sparky() {
  return makeCompanion((g) => {
    cyl(g, 0.22, 0.24, 0.16, '#8E87B8', { y: 0.1 });
    box(g, 0.62, 0.56, 0.5, '#D3CCF2', { y: 0.5, r: 0.14 });
    box(g, 0.46, 0.3, 0.05, '#2B2840', { y: 0.56, z: 0.24, r: 0.04, cast: false });
    const e = [];
    for (const s of [-1, 1]) e.push(box(g, 0.08, 0.11, 0.02, null, { mat: glow('#7FF3FF', 1.5), x: s * 0.1, y: 0.58, z: 0.27, cast: false }));
    box(g, 0.12, 0.02, 0.02, null, { mat: glow('#7FF3FF', 1.2), y: 0.48, z: 0.27, cast: false });
    for (const s of [-1, 1]) {
      const arm = group(g, { x: s * 0.33, y: 0.5, rz: s * 0.5 });
      cyl(arm, 0.04, 0.04, 0.3, '#B4ACDD', { y: -0.12, seg: 8 });
      sphere(arm, 0.07, '#8E87B8', { y: -0.28, seg: 10 });
    }
    // tiny tesla coil
    cyl(g, 0.025, 0.03, 0.34, '#8E87B8', { y: 0.93, seg: 8 });
    for (let i = 0; i < 3; i++) torus(g, 0.07 - i * 0.012, 0.016, '#C98A3A', { y: 0.84 + i * 0.07, rx: Math.PI / 2, tseg: 20 });
    const ball = sphere(g, 0.085, null, { mat: glow('#AFF8FF', 1.8), y: 1.13, seg: 14, cast: false });
    const halo = glowSprite(g, TEX.dotCyan, 0.7, 1.13, 0.7);
    const sparkGeo = new THREE.BufferGeometry();
    const pos = new Float32Array(6 * 3 * 2);
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const sparks = new THREE.LineSegments(sparkGeo, new THREE.LineBasicMaterial({ color: '#BFFBFF', transparent: true, opacity: 0.9 }));
    sparks.frustumCulled = false;
    g.add(sparks);
    let st = 0;
    return {
      eyes: e,
      update(dt, t) {
        st -= dt;
        if (st < 0) {
          st = 0.06 + Math.random() * 0.1;
          for (let i = 0; i < 6; i++) {
            const a = Math.random() * Math.PI * 2, b = (Math.random() - 0.3) * 1.2;
            const r1 = 0.09, r2 = 0.16 + Math.random() * 0.12;
            const o = i * 6;
            pos[o] = Math.cos(a) * r1; pos[o + 1] = 1.13 + Math.sin(b) * r1; pos[o + 2] = Math.sin(a) * r1;
            pos[o + 3] = Math.cos(a + 0.4) * r2; pos[o + 4] = 1.13 + Math.sin(b) * r2; pos[o + 5] = Math.sin(a + 0.4) * r2;
          }
          sparkGeo.attributes.position.needsUpdate = true;
          sparks.visible = Math.random() > 0.25;
        }
        halo.material.opacity = 0.55 + Math.sin(t * 17) * 0.15;
        ball.scale.setScalar(1 + Math.sin(t * 20) * 0.06);
      },
    };
  });
}

export function pitch() {
  return makeCompanion((g) => {
    sphere(g, 0.38, '#B8282E', { y: 0.42, seg: 26 });
    for (const s of [-1, 1]) torus(g, 0.383, 0.012, '#FBF3E4', { y: 0.42, x: s * 0.03, ry: Math.PI / 2, tseg: 40, cast: false });
    // cap
    const cap = group(g, { y: 0.66, z: 0.02, rx: -0.15 });
    sphere(cap, 0.27, '#2050D0', { sy: 0.55, half: true, seg: 20 });
    cyl(cap, 0.21, 0.21, 0.03, '#2050D0', { z: 0.2, y: 0.01, sz: 0.75, seg: 20 });
    box(cap, 0.08, 0.05, 0.02, '#F2C14E', { y: 0.08, z: 0.24, cast: false });
    const e = eyes(g, { y: 0.5, z: 0.3, dx: 0.12, r: 0.08 });
    smile(g, { y: 0.38, z: 0.36 });
    for (const s of [-1, 1]) sphere(g, 0.1, '#FBF8EF', { x: s * 0.16, y: 0.06, z: 0.08, seg: 10 });
    // tiny bat
    const bat = group(g, { x: 0.4, y: 0.35, z: 0.05, rz: -0.4 });
    box(bat, 0.09, 0.32, 0.04, '#E8C98E', { y: -0.1, r: 0.015 });
    cyl(bat, 0.018, 0.018, 0.16, '#2E3A8C', { y: 0.12, seg: 8 });
    return {
      eyes: e,
      update(dt, t) { bat.rotation.z = -0.4 + Math.sin(t * 2.5) * 0.15; },
    };
  });
}

export function ripple() {
  return makeCompanion((g) => {
    const pts = [[0, 0], [0.22, 0.04], [0.36, 0.16], [0.42, 0.34], [0.39, 0.52], [0.3, 0.7], [0.17, 0.87], [0.05, 1.0], [0, 1.06]]
      .map(([x, y]) => new THREE.Vector2(x, y));
    const curve = new THREE.SplineCurve(pts);
    const geo = new THREE.LatheGeometry(curve.getPoints(24), 28);
    const mat = new THREE.MeshLambertMaterial({ color: '#73C9FF', emissive: '#1F6FA8', emissiveIntensity: 0.35, transparent: true, opacity: 0.9 });
    const drop = new THREE.Mesh(geo, mat);
    drop.castShadow = true;
    g.add(drop);
    sphere(g, 0.09, '#FFFFFF', { x: -0.17, y: 0.66, z: 0.22, sz: 0.5, cast: false });
    const e = eyes(g, { y: 0.42, z: 0.35, dx: 0.12, r: 0.075 });
    smile(g, { y: 0.31, z: 0.39 });
    const bubbles = [];
    for (let i = 0; i < 4; i++) {
      const b = sphere(g, 0.04 + Math.random() * 0.03, null, { mat: new THREE.MeshLambertMaterial({ color: '#BFE9FF', transparent: true, opacity: 0.7 }), cast: false, seg: 10 });
      b.userData.o = { a: Math.random() * 6, r: 0.5 + Math.random() * 0.15, s: 0.3 + Math.random() * 0.3, h: Math.random() };
      bubbles.push(b);
    }
    return {
      eyes: e,
      update(dt, t) {
        for (const b of bubbles) {
          const o = b.userData.o;
          o.h += dt * o.s;
          if (o.h > 1.4) o.h = 0;
          b.position.set(Math.cos(o.a + t * 0.6) * o.r, 0.1 + o.h, Math.sin(o.a + t * 0.6) * o.r);
          b.material.opacity = 0.7 * (1 - o.h / 1.4);
        }
        drop.scale.set(1 + Math.sin(t * 3) * 0.03, 1 - Math.sin(t * 3) * 0.03, 1 + Math.sin(t * 3) * 0.03);
      },
    };
  });
}

// ── Guide drones (version 2): original quadcopter-style companions ─────────
function drone(accent) {
  return makeCompanion((g) => {
    // Two-tone body: pale ceramic top, graphite underside, so it reads from the
    // overhead camera against dark floors.
    const shell = new THREE.MeshStandardMaterial({ color: '#D6D4E0', roughness: 0.3, metalness: 0.32 });
    const under = new THREE.MeshStandardMaterial({ color: '#25232F', roughness: 0.38, metalness: 0.65 });
    const trim = new THREE.MeshStandardMaterial({ color: '#34324A', roughness: 0.42, metalness: 0.6 });
    const glass = new THREE.MeshStandardMaterial({ color: '#0A0910', roughness: 0.06, metalness: 0.3 });
    const lit = new THREE.MeshStandardMaterial({ color: '#000000', emissive: accent, emissiveIntensity: 2.6 });
    const dim = new THREE.MeshStandardMaterial({ color: '#000000', emissive: accent, emissiveIntensity: 1.3 });
    const hover = group(g, { y: 1.05 });
    const half = (mat, top) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.3, 32, 12, 0, Math.PI * 2, top ? 0 : Math.PI / 2, Math.PI / 2), mat);
      m.scale.set(1, 0.42, 1.14); m.castShadow = true;
      hover.add(m);
      return m;
    };
    half(shell, true); half(under, false);
    const can = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), glass);
    can.position.set(0, 0.07, -0.02); can.scale.set(1, 0.75, 1.2);
    hover.add(can);
    // glowing seam where the canopy meets the shell (the bit you see from above)
    const seam = torus(hover, 0.168, 0.011, null, { mat: lit, rx: Math.PI / 2, y: 0.104, z: -0.02, tseg: 48, cast: false });
    seam.scale.set(1, 1.18, 1);
    const visor = box(hover, 0.24, 0.034, 0.02, null, { mat: lit, y: 0.0, z: 0.338, cast: false });
    const ring = torus(hover, 0.312, 0.011, null, { mat: dim, rx: Math.PI / 2, tseg: 48, cast: false });
    ring.scale.set(1, 1.14, 1);
    const rotors = [];
    for (let k = 0; k < 4; k++) {
      const a = Math.PI / 4 + (k * Math.PI) / 2;
      const ax = Math.cos(a), az = Math.sin(a);
      box(hover, 0.3, 0.03, 0.05, null, { mat: trim, x: ax * 0.3, z: az * 0.3, ry: -a });
      cyl(hover, 0.06, 0.075, 0.06, null, { mat: shell, x: ax * 0.47, y: 0.01, z: az * 0.47, seg: 16 });
      // rotor guard ring at blade height, lit in the accent colour
      torus(hover, 0.14, 0.008, null, { mat: dim, x: ax * 0.47, y: 0.05, z: az * 0.47, rx: Math.PI / 2, tseg: 32, cast: false });
      const r = group(hover, { x: ax * 0.47, y: 0.055, z: az * 0.47 });
      box(r, 0.24, 0.006, 0.03, '#4A4760', { cast: false });
      box(r, 0.03, 0.006, 0.24, '#4A4760', { cast: false });
      rotors.push(r);
    }
    const beam = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.0, 24, 1, true),
      new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    beam.position.y = -0.52;
    hover.add(beam);
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4),
      new THREE.MeshBasicMaterial({ map: TEX.dot, color: accent, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }));
    pool.rotation.x = -Math.PI / 2; pool.position.y = 0.025;
    g.add(pool);
    return {
      eyes: [visor],
      update(dt, t) {
        for (const r of rotors) r.rotation.y += dt * 38;
        hover.rotation.z = Math.sin(t * 1.3) * 0.05;
        hover.rotation.x = Math.sin(t * 1.1) * 0.04;
        pool.material.opacity = 0.28 + Math.sin(t * 2.2) * 0.06;
        beam.material.opacity = 0.06 + Math.sin(t * 2.2) * 0.015;
      },
    };
  });
}

// Keys stay the same so the dialogue in content.js still lines up.
export const NPC_BUILDERS = {
  ember: () => drone('#FFB347'),
  sparky: () => drone('#5FB8FF'),
  pitch: () => drone('#6CFF9E'),
  ripple: () => drone('#4FE3FF'),
};
