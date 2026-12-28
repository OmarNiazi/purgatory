/** Blocks A and B: cream walls, teal tile bands, bay windows along the top floor, brick entrances and tiled domes. */
import * as THREE from 'three';
import { SPIRALS } from '../shared/placement.ts';
import { BLOCK_A, BLOCK_B, BRIDGE, PORTAL_A, PORTAL_B } from '../shared/world.ts';
import type { B, Mat } from './materials.ts';
import { sign } from './signs.ts';

/** Builds against a wall that can face any way: u runs along it, v stands out from it. Turn is measured from +z towards +x. */
function facade(b: B, x: number, z: number, turn: number) {
  const add = (mat: Mat, g: THREE.BufferGeometry, u = 0, y = 0, v = 0) => b.add(mat, g.translate(u, y, v).rotateY(turn), x, 0, z);
  const box = (mat: Mat, u0: number, u1: number, y0: number, y1: number, v0: number, v1: number) => {
    const g = new THREE.BoxGeometry(Math.abs(u1 - u0), y1 - y0, v1 - v0).translate((u0 + u1) / 2, (y0 + y1) / 2, (v0 + v1) / 2);
    const p = g.getAttribute('position'), n = g.getAttribute('normal'), uv = g.getAttribute('uv');
    // Texture coordinates in metres, like the Builder's own boxes.
    for (let i = 0; i < p.count; i++) {
      if (Math.abs(n.getX(i)) > 0.5) uv.setXY(i, p.getZ(i), p.getY(i));
      else if (Math.abs(n.getY(i)) > 0.5) uv.setXY(i, p.getX(i), p.getZ(i));
      else uv.setXY(i, p.getX(i), p.getY(i));
    }
    add(mat, g);
  };
  return { add, box };
}
type Facade = ReturnType<typeof facade>;

const HEIGHT = 13.2, TOP_FLOOR = 8.6, FLOOR = 4.2, DEEP = 2.3;

/** The top floor: it stands out a little, on brackets, with dark framed bay windows. */
function topFloor(f: Facade, w: number, y: number, top: number, bay: number, skip: number): void {
  f.box('tan', -w / 2, w / 2, y - 0.35, top, 0, 0.35);
  f.box('tan', -w / 2 - 0.3, w / 2 + 0.3, top - 0.35, top + 0.1, 0, 0.95);
  const n = Math.round(w / bay);
  for (let i = 0; i < n; i++) {
    const c = -w / 2 + ((i + 0.5) * w) / n;
    f.box('tan', c - bay / 2 - 0.12, c - bay / 2 + 0.12, y - 0.8, y - 0.35, 0, 0.3);
    if (Math.abs(c) < skip) continue;
    f.box('glass', c - 0.95, c + 0.95, y + 0.7, y + 2.6, 0.3, 0.72);
    for (const u of [-0.95, -0.32, 0.32, 0.95]) f.box('iron', c + u - 0.04, c + u + 0.04, y + 0.7, y + 2.6, 0.7, 0.77);
    for (const h of [0.7, 1.95, 2.6]) f.box('iron', c - 0.99, c + 0.99, y + h - 0.04, y + h + 0.04, 0.7, 0.77);
    f.box('tan', c - 1.15, c + 1.15, y + 0.5, y + 0.66, 0.3, 0.9);
    f.box('tan', c - 1.15, c + 1.15, y + 2.64, y + 2.78, 0.3, 0.9);
  }
}

/** Tall round columns with teal rings. */
function columns(f: Facade, at: number[], height: number, v: number): void {
  for (const u of at) {
    f.add('tan', new THREE.CylinderGeometry(0.4, 0.46, height, 14), u, height / 2, v);
    f.box('tan', u - 0.6, u + 0.6, 0, 0.9, v - 0.6, v + 0.6);
    for (const h of [1.05, height - 0.5]) f.add('teal', new THREE.CylinderGeometry(0.48, 0.48, 0.28, 14), u, h, v);
  }
}

/** Two floors of open corridor behind shallow arches, with a lattice along the upper one. */
function arcade(f: Facade, w: number, skip: (u: number) => boolean): void {
  const n = Math.round(w / 4.2), bay = w / n, half = bay / 2 - 0.5;
  const arch = new THREE.Shape([[-bay / 2, 0], [bay / 2, 0], [bay / 2, FLOOR], [-bay / 2, FLOOR]].map(([x, y]) => new THREE.Vector2(x, y)));
  const hole = new THREE.Path();
  hole.moveTo(-half, 0.02).lineTo(half, 0.02).lineTo(half, 2.55).quadraticCurveTo(0, 3.45, -half, 2.55).lineTo(-half, 0.02);
  arch.holes.push(hole);
  const wall = new THREE.ExtrudeGeometry(arch, { depth: 0.45, bevelEnabled: false, curveSegments: 7 });
  for (let i = 0; i < n; i++) {
    const c = -w / 2 + (i + 0.5) * bay;
    if (skip(c)) continue;
    for (const y of [0, FLOOR]) {
      f.add('tan', wall.clone(), c, y, -0.45);
      f.box('dark', c - 0.55, c + 0.55, y, y + 2.3, -DEEP - 0.02, -DEEP + 0.03);
    }
    f.box('butter', c - half, c + half, FLOOR + 0.02, FLOOR + 0.95, -0.3, -0.2);
    f.box('tan', c - half, c + half, FLOOR + 0.95, FLOOR + 1.05, -0.36, -0.1);
    f.box('stone', c - bay / 2, c - half, 0, 0.9, 0, 0.05);
    f.box('stone', c + half, c + bay / 2, 0, 0.9, 0, 0.05);
    for (const y of [1.8, FLOOR + 1.8]) for (const s of [-1, 1]) f.box('teal', c + s * (bay / 2 - 0.25) - 0.25, c + s * (bay / 2 - 0.25) + 0.25, y, y + 0.16, 0, 0.03);
  }
  f.box('tan', -w / 2, w / 2, FLOOR - 0.25, FLOOR, -DEEP, 0.06);
  f.box('tan', -w / 2, w / 2, TOP_FLOOR - 0.45, TOP_FLOOR - 0.2, -DEEP, 0.12);
}

/** Rows of plain windows between teal lines, over a row of shallow arched ones. */
function plainFloors(f: Facade, w: number, floors: number[], bay: number, skip: number): void {
  const n = Math.round(w / bay);
  for (const [k, y] of floors.entries()) {
    f.box('teal', -w / 2, w / 2, y + 1.9, y + 2.02, 0, 0.03);
    for (let i = 0; i < n; i++) {
      const c = -w / 2 + ((i + 0.5) * w) / n;
      if (Math.abs(c) < skip) continue;
      f.box('glass', c - 0.72, c + 0.72, y + 0.95, y + 2.5, 0, 0.05);
      f.box('iron', c - 0.03, c + 0.03, y + 0.95, y + 2.5, 0.05, 0.08);
      f.box('tan', c - 0.85, c + 0.85, y + 0.8, y + 0.93, 0, 0.16);
      if (k === 0) f.box('stone', c - 1.05, c + 1.05, y + 2.55, y + 2.8, 0, 0.1);
    }
  }
}

/** The way in: a tall brick frame with a blue-tiled doorway, a small turret on each side and the big dome behind. */
function portal(b: B, at: { x: number; z: number; turn: number }, letter: string, roof: number): THREE.Mesh {
  const f = facade(b, at.x, at.z, at.turn);
  for (const s of [-1, 1]) {
    const side = (mat: Mat, a: number, c: number, y0: number, y1: number, v0: number, v1: number) => f.box(mat, s * a, s * c, y0, y1, v0, v1);
    side('peach', 3.4, 5.6, 0, 9.4, 0, 2.6);
    side('peach', 2.75, 3.4, 0, 8.3, 0, 2);
    for (const y of [0.4, 4.6]) side('teal', 3.38, 5.63, y, y + 0.16, 0, 2.64);
    for (const [y0, y1] of [[0.4, 3], [3.3, 4.6], [4.9, 6.9]] as const) side('tiles', 1.9, 2.7, y0, y1, 0.9, 1.02);
    side('teal', 1.35, 1.8, 0, 6.9, 0.9, 1.15);
    f.add('tan', new THREE.CylinderGeometry(0.95, 1.02, 8.9, 16), s * 6.7, 4.45, 1);
    f.add('teal', new THREE.CylinderGeometry(1.03, 1.03, 0.3, 16), s * 6.7, 8.75, 1);
    f.add('dome', new THREE.SphereGeometry(0.82, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), s * 6.7, 8.9, 1);
  }
  f.box('peach', -5.6, 5.6, 8.9, 10.6, 0, 2.6);
  f.box('peach', -3.4, 3.4, 8.3, 8.9, 0, 2.3);
  f.box('tan', -5.8, 5.8, 10.6, 10.9, 0, 2.8);
  f.box('peach', -2.75, 2.75, 0, 8.3, 0, 0.9);
  f.box('teal', -1.8, 1.8, 6.5, 6.9, 0.9, 1.15);
  f.box('tiles', -1.8, 1.8, 7.1, 8.1, 0.9, 1.02);
  f.box('glass', -1.35, 1.35, 0.25, 6.5, 0.9, 1);
  for (const u of [-0.45, 0.45]) f.box('iron', u - 0.04, u + 0.04, 0.25, 6.5, 1, 1.05);
  f.box('iron', -1.35, 1.35, 2.7, 2.8, 1, 1.05);
  f.box('marble', -4, 4, 0, 0.14, 2.6, 4);
  f.box('marble', -3.2, 3.2, 0, 0.26, 0.9, 3.4);
  f.box('glass', -4.6, 4.6, 11.1, roof - 0.5, 0.3, 0.45);

  // The dome: teal tiles with white ribs and diamonds, over a ring of tall blue windows.
  const v = -6.5, r = 4.1, base = roof + 2.9;
  f.add('teal', new THREE.CylinderGeometry(r, r, 3.2, 32), 0, roof + 1.3, v);
  f.add('tan', new THREE.CylinderGeometry(r + 0.45, r + 0.2, 0.4, 32), 0, base, v);
  f.add('dome', new THREE.SphereGeometry(r, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2), 0, base + 0.15, v);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    f.add('sheetBlue', new THREE.BoxGeometry(1.1, 2, 0.12).translate(0, 0, r).rotateY(a), 0, roof + 1.4, v);
    if (i < 6) f.add('line', new THREE.TorusGeometry(r + 0.01, 0.05, 4, 24, Math.PI).rotateY(a + 0.26), 0, base + 0.15, v);
    f.add('line', new THREE.RingGeometry(0.3, 0.42, 4).translate(0, 0, r + 0.04).rotateX(-0.62).rotateY(a), 0, base + 0.15, v);
  }
  f.add('line', new THREE.CylinderGeometry(0.03, 0.05, 1.6, 6), 0, base + r + 0.9, v);

  const [sin, cos] = [Math.sin(at.turn), Math.cos(at.turn)], u = 4.5, out = 2.66;
  return sign(letter, 0.95, 0.95, [at.x + u * cos + out * sin, 2.3, at.z - u * sin + out * cos], at.turn, '#ffffff', '#15171a');
}

/** Block B's door onto the lane: dark glass in a stone frame under a teal band. `u` is its middle. */
function laneDoor(f: Facade, u: number): void {
  for (const s of [-1, 1]) f.box('stone', u + s * 1.5, u + s * 2, 0, 3.1, 0, 0.22);
  f.box('stone', u - 2, u + 2, 2.75, 3.25, 0, 0.26);
  f.box('teal', u - 2, u + 2, 3.32, 3.5, 0, 0.08);
  f.box('glass', u - 1.5, u + 1.5, 0.02, 2.75, 0.02, 0.08);
  for (const d of [-1.5, -0.75, 0, 0.75, 1.5]) f.box('iron', u + d - 0.04, u + d + 0.04, 0, 2.75, 0.04, 0.13);
  f.box('iron', u - 1.5, u + 1.5, 2.2, 2.28, 0.04, 0.13);
  f.box('marble', u - 2, u + 2, 0, 0.06, 0, 0.9);
}

/** An open stair winding round a column, inside a tall square frame with a teal top. */
function spiralStair(b: B, x: number, z: number): void {
  b.add('tan', new THREE.CylinderGeometry(0.42, 0.42, 11.6, 14), x, 5.8, z);
  const count = 60, rise = TOP_FLOOR / count, turn = (Math.PI * 2 * 2.25) / count, R = 1.9;
  const rim = (i: number, h: number) => [x + Math.sin(i * turn) * R, i * rise + h, z + Math.cos(i * turn) * R] as const;
  for (let i = 0; i < count; i++) {
    b.add('marble', new THREE.CylinderGeometry(R + 0.05, R + 0.05, rise + 0.12, 3, 1, false, i * turn, turn * 1.04), x, i * rise + 0.08, z);
    b.bar('line', rim(i, 0.1), rim(i, 1), 0.03, 4);
    b.bar('line', rim(i, 1), rim(i + 1, 1), 0.05, 4);
  }
  const w = 2.6;
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) b.box('tan', x + sx * w - 0.35, x + sx * w + 0.35, 0, 11.6, z + sz * w - 0.35, z + sz * w + 0.35);
  b.box('tan', x - w - 0.5, x + w + 0.5, 11.2, 12.4, z - w - 0.5, z + w + 0.5);
  b.box('teal', x - w - 0.54, x + w + 0.54, 11.9, 12.15, z - w - 0.54, z + w + 0.54);
}

/** Rows of solar panels on a roof, tilted towards the sun. */
function panels(b: B, x0: number, x1: number, z0: number, z1: number, y: number): void {
  for (let z = z0; z + 3 < z1; z += 4.4) for (let x = x0; x + 6 <= x1; x += 6.6) {
    b.slope('glass', x, x + 6, z, z + 3, [y + 1.9, y + 0.9], [y + 1.82, y + 0.82]);
    for (const dx of [0.4, 5.5]) b.box('metal', x + dx, x + dx + 0.1, y, y + 1.8, z + 0.1, z + 0.2);
  }
}

/** Builds both blocks and returns their letter signs. */
export function olderBlocks(b: B): THREE.Mesh[] {
  const A = BLOCK_A, [west, front] = BLOCK_B;

  // Block A: four storeys towards the garden.
  const roofA = 15.2, floors = [0, 3.6, 7.2];
  b.box('tan', A.x0, A.x1, 0, roofA, A.z0, A.z1);
  const garden = facade(b, A.x1, (A.z0 + A.z1) / 2, Math.PI / 2), long = A.z1 - A.z0;
  plainFloors(garden, long, floors, 4, 8);
  topFloor(garden, long, 11.2, roofA, 4, 5.9);
  columns(garden, [-29.5, -18, -9.2, 9.2, 18, 29.5], 10.9, 0.9);
  for (const [z, turn] of [[A.z0, Math.PI], [A.z1, 0]] as const) {
    const end = facade(b, (A.x0 + A.x1) / 2, z, turn), w = A.x1 - A.x0;
    plainFloors(end, w, floors, 4, 0);
    topFloor(end, w, 11.2, roofA, 4, 0);
  }
  panels(b, A.x0 + 3, A.x1 - 15, A.z0 + 4, A.z1 - 4, roofA);

  // Block B: an L with arcades on the two sides that look onto its lawn.
  b.box('tan', west.x0, west.x1 - DEEP, 0, HEIGHT, west.z0, west.z1);
  b.box('tan', west.x1 - DEEP, west.x1, TOP_FLOOR - 0.4, HEIGHT, west.z0, west.z1);
  b.box('tan', front.x0, front.x1, 0, HEIGHT, front.z0 + DEEP, front.z1);
  b.box('tan', front.x0, front.x1, TOP_FLOOR - 0.4, HEIGHT, front.z0, front.z0 + DEEP);
  const lawn = facade(b, west.x1, (west.z0 + front.z0) / 2, Math.PI / 2), wl = front.z0 - west.z0;
  const gates = facade(b, (front.x0 + front.x1) / 2, front.z0, Math.PI), wf = front.x1 - front.x0;
  // The corner entrance covers the bays nearest the inside corner.
  arcade(lawn, wl, (u) => u < -wl / 2 + 8.4);
  arcade(gates, wf, (u) => u > wf / 2 - 8.4);
  topFloor(lawn, wl, TOP_FLOOR, HEIGHT, 4.2, 0);
  topFloor(gates, wf, TOP_FLOOR, HEIGHT, 4.1, 0);
  columns(lawn, [-10.5, 4.2, 12.6], TOP_FLOOR - 0.4, 0.9);
  columns(gates, [-17, -11.5, 0.5, 6.5], TOP_FLOOR - 0.4, 0.9);
  const west2 = facade(b, (west.x0 + west.x1) / 2, west.z0, Math.PI);
  plainFloors(west2, west.x1 - west.x0, [0, FLOOR], 4, 0);
  topFloor(west2, west.x1 - west.x0, TOP_FLOOR, HEIGHT, 4, 0);
  const east = facade(b, front.x1, (front.z0 + front.z1) / 2, Math.PI / 2);
  // No windows where the bridge comes in. Below it is the way in from the lane, opposite the library.
  plainFloors(east, front.z1 - front.z0, [0, FLOOR], 4.4, 5);
  topFloor(east, front.z1 - front.z0, TOP_FLOOR, HEIGHT, 4.4, 5);
  laneDoor(east, (front.z0 + front.z1 - BRIDGE.z0 - BRIDGE.z1) / 2);
  // The wall that turns the inside corner, behind the entrance.
  facade(b, PORTAL_B.x, PORTAL_B.z, PORTAL_B.turn).box('tan', -7.7, 7.7, 0, HEIGHT, -7.7, 0);
  panels(b, west.x0 + 3, west.x1 - 6, west.z0 + 3, front.z0 - 6, HEIGHT);
  panels(b, front.x0 + 14, front.x1 - 2, front.z0 + 3, front.z1 - 3, HEIGHT);

  for (const [x, z] of SPIRALS) spiralStair(b, x, z);
  return [portal(b, PORTAL_A, 'A', roofA), portal(b, PORTAL_B, 'B', HEIGHT)];
}
