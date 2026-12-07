import * as THREE from 'three';
import { world, PAL, box, plane, basic, lambert, glow, addCollider, addRoom, signTex, group } from './core.js';
import { TEX } from './textures.js';
import { ROOMS } from './content.js';

export const H = 2.6;          // wall height
export const T = 0.3;          // wall thickness
export const LOW = 0.36;       // cut-away wall height

// Layout (x → east, z → south/camera). All rooms are bigger than the old site's.
export const LAYOUT = {
  childhood: { x0: -26, x1: -12, z0: -14, z1: 0 },
  school: { x0: -12, x1: 8, z0: -14, z1: 0 },
  college: { x0: 8, x1: 24, z0: -14, z1: 0 },
  secret: { x0: 24, x1: 32, z0: -11, z1: -3 },
  hall: { x0: -26, x1: 24, z0: 0, z1: 9 },
  game: { x0: -44, x1: -26, z0: 0, z1: 14 },
  lab: { x0: 24, x1: 42, z0: 0, z1: 14 },
  doors: { childhood: -19, school: -2, college: 16, front: -2, secretZ: -7, wingZ: 4.5 },
};
export const GAME_WALL = '#151027';

const wallSide = lambert(PAL.purple, { roughness: 0.9 });
const wallTop = lambert('#000000', { emissive: PAL.neon, emissiveIntensity: 1.25 });   // glowing top edge
const wallMats = [wallSide, wallSide, wallTop, wallSide, wallSide, wallSide];
const black = basic('#050507');

// Axis-aligned wall from (x0,z0) to (x1,z1). Returns the cut-away record.
export function wall(x0, z0, x1, z1, o = {}) {
  const alongX = z0 === z1;
  // walls overlap at corners (extend by T/2) but not at door openings
  const a = alongX ? x0 - (o.extStart === false ? 0 : T / 2) : z0 - (o.extStart === false ? 0 : T / 2);
  const b = alongX ? x1 + (o.extEnd === false ? 0 : T / 2) : z1 + (o.extEnd === false ? 0 : T / 2);
  const len = b - a;
  const geo = alongX ? new THREE.BoxGeometry(len, H, T) : new THREE.BoxGeometry(T, H, len);
  geo.translate(0, H / 2, 0);
  const mats = o.mats || wallMats;
  const mesh = new THREE.Mesh(geo, mats);
  mesh.position.set(alongX ? (a + b) / 2 : x0, 0, alongX ? z0 : (a + b) / 2);
  mesh.castShadow = true; mesh.receiveShadow = true;
  world.scene.add(mesh);
  const c = alongX
    ? addCollider(a, b, z0 - T / 2, z0 + T / 2, o.tag || 'wall')
    : addCollider(x0 - T / 2, x0 + T / 2, a, b, o.tag || 'wall');
  const w = {
    mesh, collider: c, axis: alongX ? 'x' : 'z', coord: alongX ? z0 : x0,
    full: H, cur: H, attachments: [], cutaway: alongX && o.cutaway !== false, onlyRoom: o.onlyRoom || null,
  };
  world.walls.push(w);
  return w;
}

// Walls along X with door gaps: gaps = [[centre, width], ...]
function wallXWithGaps(z, x0, x1, gaps, o) {
  const segs = [];
  let cur = x0;
  gaps = [...gaps].sort((a, b) => a[0] - b[0]);
  gaps.forEach(([c, wdt], i) => {
    segs.push(wall(cur, z, c - wdt / 2, z, { ...o, extStart: i === 0, extEnd: false }));
    cur = c + wdt / 2;
  });
  segs.push(wall(cur, z, x1, z, { ...o, extStart: false, extEnd: true }));
  return segs;
}

function floor(r, mat, y = 0) {
  const w = r.x1 - r.x0, d = r.z1 - r.z0;
  const m = box(world.statics, w, 0.1, d, null, { mat, x: (r.x0 + r.x1) / 2, y: y - 0.05, z: (r.z0 + r.z1) / 2, cast: false });
  return m;
}

// Door in a north–south wall with a blade sign that sticks out into the hall (readable from the camera).
function wingSign(x, z, dir, label, bg, ink) {
  const g = group(world.scene, { x, z });
  const frame = lambert('#1B1729', { roughness: 0.35, metalness: 0.6 });
  for (const s of [-1, 1]) {
    box(g, T + 0.12, H, 0.14, null, { mat: frame, z: s * 1.27, bottom: 0, r: 0.03 });
    box(g, T + 0.14, H - 0.4, 0.025, null, { mat: glow('#B79CFF', 1.0), z: s * 1.205, bottom: 0.05, cast: false });
  }
  box(g, T + 0.12, 0.36, 2.7, null, { mat: frame, y: H - 0.18, r: 0.03 });
  const t = signTex(512, 160, { bg, radius: 26, lines: [{ text: label, size: 64, color: ink }] });
  const blade = group(g, { x: dir * 0.9, y: 2.15, z: 1.45 });
  box(blade, 0.06, 0.06, 0.06, '#3A3550', { x: -dir * 0.75 });
  box(blade, 1.5, 0.04, 0.04, '#3A3550', { y: 0.32 });
  const m = new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide });
  plane(blade, 1.4, 0.44, m, { stand: true, cast: false });
  return g;
}

// A doorway: eggshell jambs + a sign on a lintel, attached to the wall so they hide with it.
function doorway(attachTo, x, z, width, label, faceZ = 1) {
  const g = group(world.scene, { x, z });
  const frame = lambert('#1B1729', { roughness: 0.35, metalness: 0.6 });
  for (const s of [-1, 1]) {
    box(g, 0.14, H, T + 0.12, null, { mat: frame, x: s * (width / 2 + 0.07), bottom: 0, r: 0.03 });
    box(g, 0.025, H - 0.4, T + 0.14, null, { mat: glow('#B79CFF', 1.0), x: s * (width / 2 + 0.005), bottom: 0.05, cast: false });
  }
  box(g, width + 0.32, 0.36, T + 0.12, null, { mat: frame, y: H - 0.18, r: 0.03 });
  if (label) {
    const t = signTex(512, 96, { bg: null, lines: [{ text: label, size: 54, color: '#EDE6FF' }] });
    plane(g, width + 0.2, (width + 0.2) * 96 / 512, basic('#ffffff', { map: t, transparent: true }),
      { stand: true, y: H - 0.18, z: faceZ * (T / 2 + 0.065), ry: faceZ > 0 ? 0 : Math.PI });
  }
  attachTo.attachments.push(g);
  return g;
}

export function buildHouse() {
  const L = LAYOUT;
  // ── rooms (for labels, map, cut-away) ──
  addRoom('childhood', ROOMS.childhood, L.childhood.x0, L.childhood.x1, L.childhood.z0, L.childhood.z1);
  addRoom('school', ROOMS.school, L.school.x0, L.school.x1, L.school.z0, L.school.z1);
  addRoom('college', ROOMS.college, L.college.x0, L.college.x1, L.college.z0, L.college.z1);
  addRoom('secret', ROOMS.secret, L.secret.x0, L.secret.x1, L.secret.z0, L.secret.z1);
  addRoom('hall', ROOMS.hall, L.hall.x0, L.hall.x1, L.hall.z0, L.hall.z1);
  addRoom('game', ROOMS.game, L.game.x0, L.game.x1, L.game.z0, L.game.z1);
  addRoom('lab', ROOMS.lab, L.lab.x0, L.lab.x1, L.lab.z0, L.lab.z1);

  // ── floors ──
  floor(L.hall, lambert('#ffffff', { map: TEX.woodHall }));
  floor(L.childhood, lambert('#ffffff', { map: TEX.woodChild }));
  floor(L.school, lambert('#ffffff', { map: TEX.grass }));
  floor(L.college, lambert('#ffffff', { map: TEX.concrete }));
  floor(L.secret, black, 0.002);
  floor(L.game, lambert('#100C1E', { emissive: '#ffffff', emissiveMap: TEX.neonGrid, emissiveIntensity: 0.7 }));
  floor(L.lab, lambert('#ffffff', { map: TEX.labTiles }));

  // ── outer + inner walls ──
  wall(-26, -14, 24, -14);                                   // north (back) wall
  wall(-26, -14, -26, 0);                                    // childhood west (outside)
  wall(-12, -14, -12, 0);                                    // childhood | school
  wall(8, -14, 8, 0);                                        // school | college
  // college east wall, split where the secret room touches it
  const secretSide = [black, wallSide, wallTop, wallSide, wallSide, wallSide];
  wall(24, -14, 24, -11);
  wall(24, -11, 24, L.doors.secretZ - 1.2, { mats: secretSide, extEnd: false });
  const secretDoor = wall(24, L.doors.secretZ - 1.2, 24, L.doors.secretZ + 1.2,
    { mats: secretSide, tag: 'secret-door', extStart: false, extEnd: false });
  wall(24, L.doors.secretZ + 1.2, 24, -3, { mats: secretSide, extStart: false });
  wall(24, -3, 24, 0);                                       // college east (outside)

  // ── west wing: the game room (dark inside, neon edges) ──
  const dark = lambert(GAME_WALL);
  const neonTop = lambert('#000000', { emissive: '#FF3FD0', emissiveIntensity: 1.2 });
  const wz = L.doors.wingZ;
  // shared with the hall: +x face (hall / yard side) purple, −x face (game side) dark
  const hallSideGame = [wallSide, dark, neonTop, wallSide, wallSide, wallSide];
  const gw1 = wall(-26, 0, -26, wz - 1.2, { mats: hallSideGame, extEnd: false });
  wall(-26, wz + 1.2, -26, 14, { mats: hallSideGame, extStart: false });
  const gameNorth = wall(-44, 0, -26, 0, { mats: [wallSide, wallSide, neonTop, wallSide, dark, wallSide] });     // north: +z face inside
  wall(-44, 14, -26, 14, { mats: [wallSide, wallSide, neonTop, wallSide, wallSide, dark] });   // south: −z face inside
  wall(-44, 0, -44, 14, { mats: [dark, wallSide, neonTop, wallSide, wallSide, wallSide] });    // west: +x face inside
  wingSign(-26, wz, 1, 'Game room', '#2B1D4A', '#FF8BE6');

  // ── east wing: the particle physics lab ──
  wall(24, 0, 24, wz - 1.2, { extEnd: false });
  wall(24, wz + 1.2, 24, 14, { extStart: false });
  const labNorth = wall(24, 0, 42, 0);
  wall(24, 14, 42, 14);
  wall(42, 0, 42, 14);
  wingSign(24, wz, -1, 'Particle lab', '#14182B', '#8FE3FF');
  void gw1;
  // hall back wall (bedroom fronts) with three doors
  const back = wallXWithGaps(0, -26, 24, [[L.doors.childhood, 2.4], [L.doors.school, 2.6], [L.doors.college, 2.4]]);
  // hall front (facade) with the front door
  const front = wallXWithGaps(9, -26, 24, [[L.doors.front, 3]]);

  // doorways (attach to the wall segment to their left)
  doorway(back[0], L.doors.childhood, 0, 2.4, 'Childhood');
  doorway(back[1], L.doors.school, 0, 2.6, 'School days');
  doorway(back[2], L.doors.college, 0, 2.4, 'College');

  // ── the secret room: a black box with a lid that lifts when you're inside ──
  const blackMats = [black, black, black, black, black, black];
  wall(24, -11, 32, -11, { mats: blackMats, cutaway: false });
  wall(32, -11, 32, -3, { mats: blackMats });
  wall(24, -3, 32, -3, { mats: blackMats, onlyRoom: 'secret' });
  const lidMat = new THREE.MeshBasicMaterial({ color: '#050507', transparent: true, opacity: 1 });
  const lid = new THREE.Mesh(new THREE.BoxGeometry(8 + T, 0.12, 8 + T), lidMat);
  lid.position.set(28, H + 0.06, -7);
  world.scene.add(lid);
  // a faint violet seam around the monolith's top
  const seam = lambert('#000000', { emissive: '#7A55D8', emissiveIntensity: 0.9 });
  for (const [w, d, x, z] of [[8.3, 0.03, 28, -11.15], [8.3, 0.03, 28, -2.85], [0.03, 8.3, 23.85, -7], [0.03, 8.3, 32.15, -7]]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.03, d), seam);
    m.position.set(x, H + 0.13, z);
    world.scene.add(m);
  }

  return { back, front, secretDoor, lid, gameNorth, labNorth };
}

// Per-frame: lower walls that stand between the camera and the player.
export function updateWalls(dt, px, pz, roomId) {
  for (const w of world.walls) {
    let low = false;
    if (w.cutaway) {
      const inFront = w.coord > pz - 0.2;
      low = w.onlyRoom ? (roomId === w.onlyRoom && inFront) : inFront;
    }
    const target = low ? LOW : w.full;
    if (Math.abs(target - w.cur) < 0.001) continue;
    w.cur += (target - w.cur) * (1 - Math.exp(-dt * 9));
    if (Math.abs(target - w.cur) < 0.002) w.cur = target;
    w.mesh.scale.y = w.cur / w.full;
    const up = w.cur > w.full * 0.8;
    for (const a of w.attachments) a.visible = up;
  }
}
