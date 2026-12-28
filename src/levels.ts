/** Where the campus steps down to Block C: the bank, the ramp, the steps, their walls and rails, and the pergola. */
import * as THREE from 'three';
import {
  BANK, BANK_FOOT, BANK_HEDGES, BRIDGE, D_LAWN_END, END_WALL, GALLERY, LANE, LANE_SLOPE, LIBRARY, LOW, LOW_END, PERGOLA, PLAZA, POTS, RAMP,
  RISE, RISERS, SEAT_WALL, STEPS_DOWN, STEPS_END, STEPS_UP, groundAt, seeded,
} from '../shared/world.ts';
import type { Area } from '../shared/world.ts';
import type { Builder } from './builder.ts';
import type { Mat } from './campus.ts';

type B = Builder<Mat>;
type Point = readonly [number, number, number];

/** Steel rail between two points on the floor: posts, a handrail and two thinner bars. */
export function steelRail(b: B, from: Point, to: Point): void {
  const at = (t: number, h: number): Point => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t + h, from[2] + (to[2] - from[2]) * t];
  const n = Math.max(1, Math.round(Math.hypot(to[0] - from[0], to[2] - from[2]) / 1.5));
  for (let i = 0; i <= n; i++) b.bar('steel', at(i / n, 0), at(i / n, 0.95), 0.025);
  b.bar('steel', at(0, 0.95), at(1, 0.95), 0.03, 6);
  for (const h of [0.35, 0.65]) b.bar('steel', at(0, h), at(1, h), 0.014, 4);
}

function steps(b: B): void {
  const run = (STEPS_DOWN.x1 - STEPS_DOWN.x0) / RISERS, deep = (STEPS_END.z1 - STEPS_END.z0) / RISERS;
  // A pale stone tread with a thin nose on every step.
  const step = (a: Area, y: number, nose: Mat) => {
    b.box('marble', a.x0, a.x1, LOW - 0.05, y - 0.03, a.z0, a.z1);
    b.box(nose, a.x0 - 0.02, a.x1 + 0.02, y - 0.03, y + 0.005, a.z0 - 0.01, a.z1 + 0.01);
  };
  for (let i = 0; i < RISERS; i++) {
    const across = { x0: STEPS_DOWN.x0 + i * run, x1: STEPS_DOWN.x0 + (i + 1) * run };
    step({ ...STEPS_DOWN, ...across }, -i * RISE, 'marble');
    step({ ...STEPS_UP, ...across }, (i + 1) * RISE, 'marble');
    if (i > 0) step({ ...STEPS_END, z0: STEPS_END.z0 + (i - 1) * deep, z1: STEPS_END.z0 + i * deep }, -i * RISE, 'brick');
  }
  const { x0, x1 } = STEPS_DOWN;
  b.box('tan', x0, x1, LOW, 0, STEPS_DOWN.z1, STEPS_UP.z0);
  b.box('tan', x0, x1, LOW, 0, STEPS_UP.z1, 22);
  b.box('tan', x0 - 0.05, x1, LOW, 0.02, STEPS_DOWN.z0 - 0.12, STEPS_DOWN.z0);

  // The bridge from the top of the steps to the library's floor, on two posts, with a flat roof over it.
  b.box('marble', BRIDGE.x0, BRIDGE.x1, LIBRARY - 0.25, LIBRARY, BRIDGE.z0, BRIDGE.z1);
  for (const x of [BRIDGE.x0 + 0.2, BRIDGE.x1 - 0.4]) for (const z of [BRIDGE.z0 + 0.1, BRIDGE.z1 - 0.3]) b.box('tan', x, x + 0.2, LOW, LIBRARY - 0.25, z, z + 0.2);
  b.box('slat', x0 - 0.4, BRIDGE.x1, LIBRARY + 2.75, LIBRARY + 2.87, BRIDGE.z0 - 0.4, BRIDGE.z1 + 0.4);
  for (const x of [x0, x1, BRIDGE.x1 - 0.2]) for (const z of [BRIDGE.z0 - 0.15, BRIDGE.z1 + 0.15]) b.bar('line', [x, x < 0 ? 0 : LIBRARY - 0.25, z], [x, LIBRARY + 2.75, z], 0.055, 8);

  const down = STEPS_DOWN, up = STEPS_UP;
  for (const z of [down.z0 - 0.05, down.z1 + 0.35]) steelRail(b, [x0, 0, z], [x1, LOW, z]);
  steelRail(b, [x0, 0, down.z1 + 0.35], [x1, 0, down.z1 + 0.35]);
  for (const z of [up.z0 + 0.03, up.z1 - 0.03]) {
    steelRail(b, [x0, 0, z], [x1, LIBRARY, z]);
    steelRail(b, [x1, LIBRARY, z], [BRIDGE.x1, LIBRARY, z]);
  }
  steelRail(b, [x1 - 0.05, 0, up.z1], [x1 - 0.05, 0, 22]);
  steelRail(b, [GALLERY.x0, LIBRARY, GALLERY.z0 + 0.05], [GALLERY.x1, LIBRARY, GALLERY.z0 + 0.05]);
}

function ramp(b: B): void {
  const r = RAMP, foot = STEPS_DOWN.z0;
  b.slope('pink', r.x0, r.x1, r.z0, r.z1, [0, LOW], [LOW - 0.3, LOW - 0.3]);
  // The tall wall under Block B's walkway: plaster over a stone foot that follows the ramp down.
  b.box('tan', r.x0 - 0.25, r.x0, LOW - 0.1, 0.06, r.z0, foot);
  b.slope('stone', r.x0, r.x0 + 0.05, r.z0, r.z1, [0.02, LOW + 0.55], [-0.1, LOW - 0.1]);
  b.box('stone', r.x0, r.x0 + 0.05, LOW - 0.1, LOW + 0.55, r.z1, foot);
  steelRail(b, [r.x0 - 0.1, 0.04, r.z0], [r.x0 - 0.1, 0.04, foot]);
  b.bar('steel', [r.x0 + 0.12, 0.8, r.z0 + 1], [r.x0 + 0.12, LOW + 0.9, r.z1], 0.025);
  // The low white wall on the plaza's side.
  b.slope('line', r.x1 - 0.3, r.x1, r.z0, r.z1, [0.45, LOW + 0.45], [LOW - 0.1, LOW - 0.1]);
  steelRail(b, [r.x1 - 0.15, 0.1, r.z0], [r.x1 - 0.15, LOW + 0.1, r.z1]);
}

function bank(b: B): void {
  const k = BANK, w = SEAT_WALL, rnd = seeded(31);
  b.slope('grass', k.x0, k.x1, k.z0, k.z1, [0, BANK_FOOT], [LOW - 0.2, LOW - 0.2]);
  b.box('stone', k.x0, k.x1, LOW - 0.1, BANK_FOOT + 0.06, k.z1 - 0.05, k.z1 + 0.2);
  b.box('tan', w.x0, w.x1, LOW, 0.36, w.z0, w.z1);
  b.box('stone', w.x0 - 0.04, w.x1 + 0.04, 0.36, 0.42, w.z0 - 0.04, w.z1 + 0.04);
  for (const h of BANK_HEDGES) {
    const [near, far] = [groundAt(h.x0, h.z0), groundAt(h.x0, h.z1)];
    b.slope('purple', h.x0, h.x1, h.z0, h.z1, [near + 0.36, far + 0.42], [near - 0.1, far - 0.1]);
  }
  // Clumps of yellow flowers higher up.
  for (let i = 0; i < 46; i++) {
    const x = k.x0 + 1 + rnd() * (k.x1 - k.x0 - 2), z = -2.5 + rnd() * 1.2;
    b.add('gold', new THREE.IcosahedronGeometry(0.14 + rnd() * 0.12, 0), x, groundAt(x, z) + 0.1, z);
  }
  // Beside the steps at the Block D end.
  b.box('tan', STEPS_END.x0 - 0.6, STEPS_END.x0, LOW, 0.42, w.z0, k.z1);
  b.box('red', STEPS_END.x0 - 0.62, STEPS_END.x0 + 0.02, 0.42, 0.5, w.z0, k.z1);
  b.box('white', END_WALL.x0, END_WALL.x1, LOW, 0.85, END_WALL.z0, END_WALL.z1);
  b.box('line', END_WALL.x0 - 0.05, END_WALL.x1 + 0.05, 0.85, 0.9, END_WALL.z0, END_WALL.z1);
  b.box('tan', STEPS_END.x0, END_WALL.x0, LOW, -0.03, SEAT_WALL.z0 - 0.3, SEAT_WALL.z0);
}

/** Cream steel frames over the plaza, joined by a rail at head height. */
function pergola(b: B): void {
  const z0 = BANK.z1 + 0.35, z1 = PLAZA.z1 + 0.1, y = LOW + 5.6;
  for (const x of PERGOLA) {
    b.box('butter', x - 0.07, x + 0.07, LOW, y, z0 - 0.07, z0 + 0.07);
    for (const h of [0, 0.5]) b.box('butter', x - 0.05, x + 0.05, y + h - 0.1, y + h, z0 - 0.1, z1);
    for (let i = 0; i <= 12; i++) {
      const z = z0 + ((z1 - z0) * i) / 12;
      b.box('butter', x - 0.03, x + 0.03, y, y + 0.4, z - 0.035, z + 0.035);
    }
  }
  b.box('butter', PERGOLA[0]!, PERGOLA.at(-1)!, LOW + 2.7, LOW + 2.78, z0 - 0.04, z0 + 0.04);
}

function pots(b: B): void {
  const rnd = seeded(77);
  for (const [x, z] of POTS) {
    const y = groundAt(x, z);
    b.add('red', new THREE.CylinderGeometry(0.23, 0.16, 0.4, 12), x, y + 0.2, z);
    b.add(rnd() < 0.25 ? 'purple' : 'hedge', new THREE.IcosahedronGeometry(0.24 + rnd() * 0.12, 1).scale(1, 1.25, 1), x, y + 0.6, z);
  }
}

/** The lane and the paving in front of Block D, which go down together. */
function lane(b: B): void {
  const { z0, z1 } = LANE_SLOPE, { x0, x1 } = LANE, deep = LOW - 0.4;
  b.slope('pavers', x0, x1, z0, z1, [0.012, LOW + 0.012], [deep, deep]);
  b.box('pavers', x0, x1, deep, LOW + 0.012, z1, 90);
  const edge = groundAt(x1 + 1, D_LAWN_END);
  b.slope('pavers', x1, LOW_END, D_LAWN_END, z1, [edge, LOW], [deep, deep]);
  b.box('pavers', x1, LOW_END, deep, LOW, z1, 22);
  b.box('white', x1, LOW_END, edge - 0.3, 0.12, D_LAWN_END - 0.16, D_LAWN_END);
  b.box('white', x1 - 0.08, x1 + 0.08, edge - 0.3, 0.12, z0, D_LAWN_END);
  b.box('concrete', LOW_END, LOW_END + 0.3, deep, 0.9, D_LAWN_END, 60);
}

export function levels(b: B): void {
  ramp(b);
  steps(b);
  bank(b);
  pergola(b);
  pots(b);
  lane(b);
}
