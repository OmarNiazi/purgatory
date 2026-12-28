/**
 * Where Blocks B and C face each other: the two bridge decks, the terrace and steps under them, and Block C's open end
 * with its square staircase, the lift and the library doors. Follows references of the bridge, the garden side and the
 * library side at night. Heights here are measured from the lawn.
 */
import * as THREE from 'three';
import type { Area } from '../shared/collide.ts';
import { BRIDGE_COLUMNS } from '../shared/placement.ts';
import {
  CEILING, CORNER, ENTRY, FLOORS, FLOOR_NAMES, HALL, LANDINGS, LIFT, STAIRS, TOWER_Z, UP, WELL, floorAreas,
} from '../shared/stairs.ts';
import { BLOCK_C, BRIDGE, LIBRARY, LOW, RAMP, STEPS_DOWN, STEPS_UP, TERRACE } from '../shared/world.ts';
import { rail, sideWindows } from './blocks.ts';
import type { B } from './materials.ts';
import { sign } from './signs.ts';
import { flight, steelRail } from './stairs.ts';

const G = LIBRARY;

/** A floor with tiles on top. */
function slab(b: B, a: Area, y: number): void {
  b.box('cream', a.x0, a.x1, y - 0.25, y - 0.02, a.z0, a.z1);
  b.box('tiles', a.x0, a.x1, y - 0.02, y, a.z0, a.z1);
}

/** Dark framed glass doors in a wall at x. `out` is the way it faces. */
function glassDoors(b: B, x: number, out: 1 | -1, y: number, z0: number, z1: number, h: number): void {
  b.box('glass', x, x + out * 0.05, y + 0.02, y + h, z0, z1);
  const n = Math.max(2, Math.round((z1 - z0) / 1.15));
  for (let i = 0; i <= n; i++) {
    const z = z0 + ((z1 - z0) * i) / n;
    b.box('iron', x, x + out * 0.1, y, y + h, z - 0.04, z + 0.04);
  }
  for (const v of [2.15, h]) b.box('iron', x, x + out * 0.1, y + v - 0.04, y + v + 0.04, z0, z1);
}

function bridge(b: B): void {
  const { x0, x1, z0, z1 } = BRIDGE, middle = (z0 + z1) / 2, [first, second] = [FLOORS[2]!, FLOORS[3]!];
  for (const y of [first, second]) {
    slab(b, { ...BRIDGE, z0: z0 + 0.1, z1: z1 - 0.1 }, y);
    // The deep plaster band along each side, with a low rail on top.
    for (const [a, c] of [[z0, z0 + 0.3], [z1 - 0.3, z1]] as const) {
      b.box('cream', x0, x1, y - 1.35, y + 0.55, a, c);
      rail(b, x0 + 0.1, x1 - 0.1, y + 0.55, (a + c) / 2);
    }
    for (const x of [x0 + 2.4, x0 + 8.6]) b.box('cream', x - 0.25, x + 0.25, y - 1, y - 0.25, z0 + 0.3, z1 - 0.3);
    // Block B's doors, in a frame that stands out past the trim along its top floor.
    b.box('cream', x0, x0 + 0.38, y, y + 2.65, middle - 1.75, middle + 1.75);
    glassDoors(b, x0 + 0.38, 1, y, middle - 1.4, middle + 1.4, 2.4);
  }
  for (const [x, z] of BRIDGE_COLUMNS) {
    b.add('cream', new THREE.CylinderGeometry(0.42, 0.42, second - 0.25, 16), x, (second - 0.25) / 2, z);
    b.add('concrete', new THREE.CylinderGeometry(0.46, 0.46, 1, 16), x, 0.5, z);
  }
  // Ribbed roof over the upper deck. The half next to Block B is lower, and the step between them is closed with a sheet.
  const split = -1.2;
  for (const [a, c, eave] of [[split, x1 + 0.2, second + 2.35], [x0, split, second + 1.9]] as const) {
    const ridge = eave + 0.7;
    for (const [v0, v1, h0, h1] of [[z0 - 0.45, middle, eave, ridge], [middle, z1 + 0.45, ridge, eave]] as const) {
      b.slope('slat', a, c, v0, v1, [h0, h1], [h0 - 0.05, h1 - 0.05]);
      for (let x = a + 0.12; x < c; x += 0.34) b.slope('line', x - 0.05, x + 0.05, v0, v1, [h0 + 0.05, h1 + 0.05], [h0, h1]);
      for (const x of [a + 0.15, (a + c) / 2, c - 0.35]) b.slope('butter', x - 0.05, x + 0.05, v0, v1, [h0 - 0.05, h1 - 0.05], [h0 - 0.2, h1 - 0.2]);
      if (a === split) b.slope('slat', a - 0.04, a, v0, v1, [h0, h1], [eave - 0.5, eave - 0.5]);
    }
    for (const z of [z0 + 0.15, z1 - 0.15]) {
      b.box('butter', a, c, eave - 0.12, eave, z - 0.05, z + 0.05);
      for (const x of [a + 0.25, a + 0.6, (a + c) / 2, c - 0.4]) b.box('butter', x - 0.045, x + 0.045, second + 0.55, eave, z - 0.045, z + 0.045);
    }
  }
}

function terrace(b: B): void {
  const t = TERRACE, edge = RAMP.x0, s = STEPS_UP;
  b.box('pavers', t.x0, t.x1, LOW - 0.1, 0.012, t.z0, t.z1);
  // Plaster walls over a stone foot hold up the lane and the terrace, like the wall beside the ramp.
  b.box('tan', edge - 0.25, edge, LOW - 0.1, 0.06, STEPS_DOWN.z1, t.z0);
  b.box('stone', edge, edge + 0.05, LOW - 0.1, LOW + 0.55, STEPS_DOWN.z1, t.z0);
  b.box('tan', edge - 0.25, t.x1, LOW - 0.1, 0.06, t.z0 - 0.06, t.z0 + 0.2);
  b.box('stone', edge, t.x1, LOW - 0.1, LOW + 0.55, t.z0 - 0.11, t.z0 - 0.06);
  steelRail(b, [edge - 0.1, 0.04, STEPS_DOWN.z1 + 0.05], [edge - 0.1, 0.04, t.z0 + 0.05]);
  steelRail(b, [edge - 0.1, 0.04, t.z0 + 0.05], [t.x1 - 0.1, 0.04, t.z0 + 0.05]);
  flight(b, UP);
  for (const [z0, z1] of [[BRIDGE.z0, s.z0], [s.z1, BRIDGE.z1]] as const) steelRail(b, [t.x1 + 0.08, G, z0 + 0.1], [t.x1 + 0.08, G, z1 - 0.05]);
}

/** The square staircase, once round for every floor, open on the side facing Block B. */
function stairs(b: B): void {
  const w = WELL;
  for (const f of STAIRS) flight(b, f);
  for (const { area: a, y } of LANDINGS) {
    b.box('cream', a.x0, a.x1, y - 0.22, y - 0.03, a.z0, a.z1);
    b.box('marble', a.x0 - 0.02, a.x1, y - 0.03, y, a.z0, a.z1);
    steelRail(b, [a.x0 + 0.05, y, a.z0 + 0.05], [a.x0 + 0.05, y, a.z1 - 0.05]);
    for (const z of [a.z0 + 0.05, a.z1 - 0.05]) steelRail(b, [a.x0 + 0.05, y, z], [a.x1, y, z]);
  }
  for (const [i, y] of FLOORS.entries()) {
    if (!i) continue;
    // Along the edges of the opening on every floor.
    for (const z of [w.z0 - 0.06, w.z1 + 0.06]) steelRail(b, [HALL.x0 + 0.35, y, z], [w.x1, y, z]);
  }
  steelRail(b, [w.x1 + 0.05, FLOORS.at(-1)!, (w.z0 + w.z1) / 2], [w.x1 + 0.05, FLOORS.at(-1)!, w.z1]);
}

function lift(b: B): void {
  const { x, z } = LIFT;
  for (const y of FLOORS) {
    b.box('metal', x - 0.09, x, y, y + 2.45, z - 0.85, z + 0.85);
    for (const s of [-1, 1]) b.box('steel', x - 0.11, x - 0.08, y + 0.02, y + 2.15, z + s * 0.015, z + s * 0.62);
    b.box('dark', x - 0.115, x - 0.08, y + 2.22, y + 2.38, z - 0.25, z + 0.25);
    b.box('steel', x - 0.04, x, y + 1, y + 1.35, z + 1, z + 1.14);
  }
}

/** Block C's end wall on this side, open on every floor, and the floors behind it. */
function openEnd(b: B): void {
  const C = BLOCK_C, h = HALL, x = h.x0, roof = CEILING + 2.6, bandFrom = (y: number) => y - 0.95, bandTo = (y: number) => y + 0.55;
  // Solid behind the library, and the plain wall towards the back.
  b.box('cream', ENTRY.x1, h.x1, LOW, roof, h.z1, C.z1);
  b.box('cream', x, ENTRY.x1, LOW, roof, ENTRY.z1, C.z1);
  b.box('cream', x, ENTRY.x1, LOW, G - 0.02, h.z1 + 0.2, ENTRY.z1);
  b.box('cream', x, x + 0.45, LOW, roof, h.z1, BRIDGE.z0);
  sideWindows(b, x, -1, ENTRY.z1 + 0.6, ENTRY.z1 + 2.8, FLOORS.slice(1).map((y) => y + 0.9));
  // The top: solid over the sixth floor except at the corner, which has its own canopy.
  b.box('cream', x, h.x1, CEILING, roof, TOWER_Z + 2.4, C.z1);
  b.box('cream', x + CORNER, h.x1, CEILING, roof, TOWER_Z + 0.3, TOWER_Z + 2.4);

  FLOORS.forEach((y, i) => {
    const next = FLOORS[i + 1], z0 = i > 2 ? TOWER_Z : h.z0;
    if (i) {
      // Kept just behind the faces of the walls, where two surfaces in one place would flicker.
      for (const a of floorAreas(i)) slab(b, { ...a, x0: Math.max(a.x0, x + 0.1), z0: a.z0 === z0 ? z0 + 0.1 : a.z0 }, y);
      // On the bridge's two floors the second opening is the way across.
      for (const [a, c] of i > 3 ? [[z0, h.z1], [BRIDGE.z0, BRIDGE.z1]] as const : [[z0, h.z1]] as const) {
        b.box('cream', x, x + 0.3, bandFrom(y), bandTo(y), a, c);
        rail(b, a + 0.1, c, bandTo(y), x + 0.15, true);
      }
      if (i < 4) b.box('cream', x, x + 0.3, y - (i > 1 ? 1.35 : 0.7), y - 0.02, BRIDGE.z0, BRIDGE.z1);
      if (i > 2 && next) b.box('cream', x, x + 0.45, bandTo(y), bandFrom(next), TOWER_Z, TOWER_Z + 0.65);
    }
    // A glass door at the back of every floor, and the number of the floor beside it.
    if (i > 1) glassDoors(b, ENTRY.x1, -1, y, 30.6, 33.4, 2.4);
  });
  b.box('cream', x, x + 0.45, bandTo(FLOORS.at(-1)!), CEILING, TOWER_Z + 2.4, TOWER_Z + 3);

  // The library's floor, seen through from the porch, over a low wall with a stone foot. The basement is open beside it.
  const low = h.z0;
  b.box('cream', h.x0, h.x1, G - 0.6, G - 0.02, low, low + 0.25);
  steelRail(b, [h.x0 + 1.3, G, low + 0.12], [h.x1 - 0.1, G, low + 0.12]);
  b.box('cream', h.x0, WELL.x1, LOW, LOW + 1, low, low + 0.28);
  b.box('stone', h.x0 - 0.05, WELL.x1 + 0.05, LOW, LOW + 0.7, low - 0.07, low + 0.3);
  b.box('cream', h.x0, h.x0 + 0.3, LOW, LOW + 1, low, WELL.z1);
  // Doors to the basement at the back of the hall.
  b.box('glass', 6.6, 11.4, LOW + 0.02, LOW + 2.6, h.z1 - 0.05, h.z1);
  for (const u of [6.6, 7.8, 9, 10.2, 11.4]) b.box('iron', u - 0.04, u + 0.04, LOW, LOW + 2.6, h.z1 - 0.1, h.z1);
  b.box('iron', 6.6, 11.4, LOW + 2.56, LOW + 2.64, h.z1 - 0.1, h.z1);

  glassDoors(b, ENTRY.x1, -1, G, 29.4, 34.6, 2.5);
}

/** The library's name over its doors, and the floor numbers by the stairs. All face Block B. */
export function bridgeSigns(): THREE.Mesh[] {
  const middle = (BRIDGE.z0 + BRIDGE.z1) / 2, turn = -Math.PI / 2;
  return [
    sign('LIBRARY', 5.2, 0.9, [ENTRY.x1 - 0.07, G + 3.05, middle], turn, '#ffffff', '#4a3f8c'),
    ...FLOORS.slice(1).map((y, i) => sign(FLOOR_NAMES[i + 1]!, 0.7, 0.7, [ENTRY.x1 - 0.03, y + 1.9, BRIDGE.z0 + 0.4], turn, '#55524c')),
  ];
}

export function bridgeSide(b: B): void {
  terrace(b);
  bridge(b);
  openEnd(b);
  stairs(b);
  lift(b);
}
