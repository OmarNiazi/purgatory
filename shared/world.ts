/**
 * Layout of the campus in metres.
 *
 * +x runs along the front of Block C towards Block D, and -z runs from Block C across the lawn to
 * the gates. The origin is the lawn corner next to Block C and the garden. True north is
 * (0.52, -0.85) in (x, z).
 *
 * Outlines of the lawn, gardens and Blocks A, B and C come from OpenStreetMap (ODbL). Block D, the
 * courts and the tree positions are estimates from satellite views. The plaza, gazebos and planting follow
 * a 2022 campus tour video and 2026 photos by @fast.clicks and @__fasthetic. The benches follow Omar's map,
 * and the three levels follow Omar's description.
 */
import type { Bounds, Box, Post, Solids } from './collide.ts';

export interface Area { x0: number; x1: number; z0: number; z1: number }

/**
 * The campus steps down towards Block C in half floors. The lawn, the gardens and the front of Block B are
 * at 0, the plaza and Block C's basement are half a floor below, and the library is half a floor above.
 */
export const HALF_FLOOR = 1.9;
export const LOW = -HALF_FLOOR;
export const LIBRARY = HALF_FLOOR;

export const LAWN: Area = { x0: 0, x1: 69, z0: -95, z1: -5.7 };
export const WALKWAY: Area = { x0: -8, x1: -3, z0: -152, z1: 13 };
/** Between the lawn and Block C: a path with a low wall to sit on, a grass bank going down, then the plaza. */
export const C_PATH: Area = { x0: -3, x1: 71, z0: -5.7, z1: -3.3 };
export const SEAT_WALL: Area = { x0: 0.6, x1: 66.4, z0: -3.3, z1: -2.9 };
export const BANK: Area = { x0: 0.6, x1: 66.4, z0: -2.9, z1: 1.6 };
/** The bank stops this high, on top of a small stone wall. */
export const BANK_FOOT = LOW + 0.4;
export const PLAZA: Area = { x0: 0.6, x1: 71, z0: 1.6, z1: 13 };
/** From the lawn path down to the plaza, along the edge of the walkway in front of Block B. */
export const RAMP: Area = { x0: -3, x1: 0.6, z0: -3.3, z1: 9.7 };
/** The lane beside the lawn slopes down to Block D between these. The grass in front of Block D ends at D_LAWN_END. */
export const LANE_SLOPE = { z0: -5, z1: 9 };
export const D_LAWN_END = -1;
/** Nothing past this line is low any more. */
export const LOW_END = 162;
export const LANE: Area = { x0: 71, x1: 76, z0: -152, z1: 13 };
export const GARDEN: Area = { x0: -31, x1: -11, z0: -97, z1: -21 };
export const ROUND_GARDEN: Area = { x0: -31, x1: -10, z0: -18, z1: 2 };
export const FOUNTAIN = { x: -21, z: -58.5 };
export const COURT: Area = { x0: 88, x1: 116, z0: -86, z1: -56 };
export const CRICKET = { x: 178, z: -56, r: 53 };

export const BLOCK_A: Area = { x0: -74, x1: -42, z0: -98, z1: -23 };
export const BLOCK_B: Area[] = [{ x0: -72, x1: -44, z0: -20, z1: 45 }, { x0: -44, x1: -3, z0: 22, z1: 44 }];
export const BLOCK_C: Area = { x0: 5, x1: 68, z0: 13, z1: 41 };
export const BLOCK_D: Area = { x0: 82, x1: 160, z0: 14, z1: 42 };
/** Block C has an open porch at each end, this wide, running back to PORCH_BACK. */
export const C_PORCH = 10.8;
export const PORCH_BACK = 20.8;
export const PORCH_H = 7.4;

/** Steps rise by this much each. Eleven of them make half a floor. */
export const RISERS = 11;
export const RISE = HALF_FLOOR / RISERS;
/** Beside Block B: one flight down to the plaza and basement, one up to the library. Both climb along x. */
export const STEPS_DOWN: Area = { x0: -3, x1: 0.3, z0: 11.2, z1: 14.5 };
export const STEPS_UP: Area = { x0: -3, x1: 0.3, z0: 15.3, z1: 18.5 };
/** From the lawn path down to the plaza at the Block D end. */
export const STEPS_END: Area = { x0: 67, x1: 70.4, z0: -3.3, z1: 0.44 };
/** The library's own floor outside its doors, reached by a bridge from the steps. */
export const BRIDGE: Area = { x0: 0.3, x1: 5, z0: 15.3, z1: 18.5 };
export const GALLERY: Area = { x0: 5, x1: 15.8, z0: 15.3, z1: 20.8 };

export const BOUNDS: Bounds = { x0: -41.5, x1: 231, z0: -151, z1: 21 };
export const SPAWN = { x: 38, z: -18, spread: 5 };

/** Repeatable random numbers, so every player sees the same trees. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 'cloud' is the small tree clipped into flat green tiers in front of Block C. */
export type TreeKind = 'broad' | 'round' | 'cassia' | 'conifer' | 'bush' | 'cloud';
export interface Tree { kind: TreeKind; x: number; z: number; scale: number; turn: number; tint: number }

export const WISDOM_TREE = { x: 7.5, z: -28, trunk: 0.85 };
/** The round brick platform under the wisdom tree, with one step all the way round. */
export const WISDOM_BED = { r: 5.4, h: 0.5, stepR: 6.2, stepH: 0.25 };
export const GAZEBOS = [{ x: 7.6, z: -11.5 }, { x: 58.5, z: -14 }, { x: 87, z: -9 }];
/** Round lawns with two brick tiers to sit on and a conifer in the middle. */
export const RINGS = [{ x: -20.5, z: -8, r: 5 }, { x: -21, z: -82, r: 5 }];
const TIER = { h: 0.36, w: 0.8 };

/** How high the ground is. Steps, bridges and walls are not part of it: those are boxes in SOLIDS. */
export function groundAt(x: number, z: number): number {
  const down = (z0: number, z1: number) => LOW * Math.min(1, Math.max(0, (z - z0) / (z1 - z0)));
  if (x >= RAMP.x0 && x < LOW_END && z >= LANE_SLOPE.z0) {
    if (x >= LANE.x0) return x > LANE.x1 && z < D_LAWN_END ? 0 : down(LANE_SLOPE.z0, LANE_SLOPE.z1);
    if (z < C_PATH.z1) return 0;
    if (x < RAMP.x1) return down(RAMP.z0, RAMP.z1);
    if (x < BANK.x1 && z < BANK.z1) return z < BANK.z0 ? 0 : (BANK_FOOT * (z - BANK.z0)) / (BANK.z1 - BANK.z0);
    return LOW;
  }
  const tree = Math.hypot(x - WISDOM_TREE.x, z - WISDOM_TREE.z);
  if (tree < WISDOM_BED.stepR) return tree < WISDOM_BED.r ? WISDOM_BED.h : WISDOM_BED.stepH;
  for (const g of RINGS) {
    const d = g.r - Math.hypot(x - g.x, z - g.z);
    if (d > 0 && d < TIER.w * 2) return d < TIER.w ? TIER.h : TIER.h / 2;
  }
  return 0;
}

export type Spot = readonly [x: number, z: number];
export const PALMS: Spot[] = [[10, -1.9], [22, -1.9], [34, -1.9], [47, -1.9], [60, -1.9], [18, -7.2], [63.6, -7.2]];
const CLIPPED: Spot[] = [[13, -7.2], [28, -7.2], [36.8, -7.2], [45.5, -7.2], [54.3, -7.2]];

function plantTrees(): Tree[] {
  const rnd = seeded(1107);
  const out: Tree[] = [];
  const add = (kind: TreeKind, x: number, z: number, scale: number, jitter = 0.7) => out.push({
    kind,
    x: x + (rnd() - 0.5) * jitter,
    z: z + (rnd() - 0.5) * jitter,
    scale: scale * (0.86 + rnd() * 0.28),
    turn: rnd() * Math.PI * 2,
    tint: rnd(),
  });
  const mix = (): TreeKind => (rnd() < 0.55 ? 'broad' : 'round');

  for (let z = 9; z > -146; z -= 7) {
    add(mix(), -9.6, z, 1.12);
    if (z < -46) add(mix(), -1.4, z - 3, 1.05);
  }
  for (let x = 5; x < 68; x += 5.2) {
    add(mix(), x, -92.6, 0.9);
    add(mix(), x + 2.6, -97.5, 0.95);
  }
  for (let z = -8; z > -90; z -= 8.5) add(mix(), 67.6, z, 0.95);
  for (let z = -4; z > -146; z -= 9) add(mix(), 79, z, 0.95);

  for (const g of RINGS) add('conifer', g.x, g.z, 0.62, 0);
  add('conifer', -14.5, -44, 1.2, 0);
  add('conifer', -28, -34, 0.9, 0);
  for (const z of [-93, -72, -66, -51, -45, -30, -25]) {
    add('bush', -29, z, 0.9, 0.2);
    add('bush', -13, z, 0.9, 0.2);
  }
  for (const [x, z] of CLIPPED) add('cloud', x, z, 1, 0);
  for (const [x, z] of [...PALMS, ...CLIPPED]) for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 0.4 + rnd();
    add('bush', x + Math.cos(a) * 1.05, z + Math.sin(a) * 0.95, 0.42, 0.2);
  }
  for (let x = 95; x < 160; x += 8) add(mix(), x, -4.5, 0.8, 1.5);
  for (let x = 84; x < 122; x += 7) add(rnd() < 0.4 ? 'cassia' : 'round', x, -50, 0.75, 1.5);
  return out;
}
export const TREES = plantTrees();

/** Trees beyond the walls. Scenery only: nobody can reach them. */
export const FAR_TREES: Tree[] = (() => {
  const rnd = seeded(77);
  const out: Tree[] = [];
  while (out.length < 120) {
    const x = -165 + rnd() * 480, z = -262 + rnd() * 400;
    const inside = x > -86 && x < 242 && z > -176 && z < 68;
    // Kept off the side road by Block A, and thin across the road from the gates, where it is open scrub.
    if (!inside && !(x > -97 && x < -82) && (z > -176 || rnd() < 0.45)) out.push({ kind: rnd() < 0.6 ? 'broad' : 'round', x, z, scale: 0.9 + rnd() * 0.7, turn: rnd() * 6.28, tint: rnd() });
  }
  return out;
})();

/** Which way someone sitting on it looks: 0 the gates, 1 Block C, 2 Block D, 3 the garden. */
export interface Bench { x: number; z: number; look: 0 | 1 | 2 | 3 }
export const BENCHES: Bench[] = [];
// Round the wisdom tree, up on its platform.
for (const s of [-1.5, 1.5]) {
  const { x, z } = WISDOM_TREE;
  BENCHES.push({ x: x + s, z: z - 3.7, look: 0 }, { x: x + s, z: z + 3.7, look: 1 }, { x: x + 3.7, z: z + s, look: 2 }, { x: x - 3.7, z: z + s, look: 3 });
}
for (const x of [23.5, 32.5, 41, 50]) BENCHES.push({ x, z: -6.3, look: 0 });
for (let z = -86; z < -44; z += 10.5) BENCHES.push({ x: 1.6, z, look: 2 });
for (let z = -86; z < -18; z += 12.75) BENCHES.push({ x: 68.4, z: z + 2, look: 3 });

export const LAMPS: Spot[] = [[-2.2, -50], [-2.2, -85], [1.2, -7], [23, -2.4], [38.5, -2.4], [53, -2.4], [68.5, -9], [68.5, -40], [68.5, -72]];
export const FLOODLIGHTS: Spot[] = [[84, -53], [119, -53]];
/** Dark green picnic tables with their seats attached, in rows along the plaza. */
export const TABLES: Spot[] = [4.4, 7.4, 10.4].flatMap((z, row) => Array.from({ length: 14 }, (_, i) => [10 + i * 4 + (row % 2) * 0.7, z] as const));
/** Steel frames over the plaza, from the foot of the bank to Block C. */
export const PERGOLA = Array.from({ length: 10 }, (_, i) => 13.5 + i * 5);
export const BINS: Spot[] = [[14.6, -23], [3, 2.6], [66, 2.6], [-8.6, -30], [69.8, -7]];
export const LANE_WALL: Area[] = [{ x0: 70.65, x1: 71, z0: -95, z1: -47 }, { x0: 70.65, x1: 71, z0: -43, z1: -6 }];
/** The white wall between the steps at the Block D end and the lane. */
export const END_WALL: Area = { x0: 70.65, x1: 71, z0: -3.1, z1: 9 };
/** Knee-high purple hedge along the bank. Nothing stops you brushing through it. */
export const BANK_HEDGES: Area[] = [[2, 15], [17, 31], [33.5, 46], [48.5, 64]].map(([x0, x1]) => ({ x0: x0!, x1: x1!, z0: 0.3, z1: 0.8 }));
/** Red flower pots: along the edge above the ramp, and where the grass ends in front of Block D. */
export const POTS: Spot[] = [
  ...Array.from({ length: 13 }, (_, i) => [-3.5, -2.6 + i * 1.08] as const),
  ...Array.from({ length: 14 }, (_, i) => [78 + i * 1.5, -1.6] as const),
];

/** Low hedges, 0.8 m high. */
export const HEDGES: Area[] = [
  { x0: -31.6, x1: -30.9, z0: -97, z1: -60.5 }, { x0: -31.6, x1: -30.9, z0: -56.5, z1: -21 },
  { x0: -11.1, x1: -10.4, z0: -97, z1: -60.5 }, { x0: -11.1, x1: -10.4, z0: -56.5, z1: -21 },
  { x0: -31.6, x1: -10.4, z0: -97.7, z1: -97 }, { x0: -31.6, x1: -23, z0: -21, z1: -20.3 },
  { x0: -19, x1: -10.4, z0: -21, z1: -20.3 },
  // Round the small lawn in front of Block B.
  { x0: -31, x1: -11, z0: 4.3, z1: 5 }, { x0: -31, x1: -11, z0: 12.3, z1: 13 }, { x0: -31.7, x1: -31, z0: 4.3, z1: 13 }, { x0: -11, x1: -10.3, z0: 4.3, z1: 13 },
];
export const B_LAWN: Area = { x0: -31, x1: -11, z0: 5, z1: 12.3 };
/** The tiled pool round the fountain, inside its brick rim. */
export const POOL: Area = { x0: FOUNTAIN.x - 4, x1: FOUNTAIN.x + 4, z0: FOUNTAIN.z - 3.4, z1: FOUNTAIN.z + 3.4 };
/** Entrances of the older blocks: the middle of the front, and the direction it faces as an angle from +z towards +x. */
export const PORTAL_A = { x: BLOCK_A.x1, z: FOUNTAIN.z, turn: Math.PI / 2 };
export const PORTAL_B = { x: -38.55, z: 16.55, turn: Math.PI * 0.75 };
export const SPIRALS: Spot[] = [[-42, -17.6], [-10.4, 19.6]];

export const WALL_Z = -152;
export const GATES = [{ x: -4.4, w: 9 }, { x: 72, w: 9 }];
export const SHADES = [
  { x0: 2, x1: 62, z0: -112, z1: -107, blue: false }, { x0: 2, x1: 62, z0: -122, z1: -117, blue: true },
];

function solids(): Solids {
  const boxes: Box[] = [];
  const posts: Post[] = [];
  const block = (a: Area, y1: number, y0 = 0) => boxes.push({ ...a, y0, y1 });
  const post = (x: number, z: number, r: number, h: number) => posts.push({ x, z, r, h: groundAt(x, z) + h });

  block(BLOCK_A, 16);
  for (const b of BLOCK_B) block(b, 14);
  block({ x0: BLOCK_A.x1, x1: BLOCK_A.x1 + 2.7, z0: PORTAL_A.z - 7.7, z1: PORTAL_A.z + 7.7 }, 12);
  for (let u = -7.5; u <= 7.5; u += 1.5) post(PORTAL_B.x + (u + 0.9) * Math.SQRT1_2, PORTAL_B.z + (u - 0.9) * Math.SQRT1_2, 1.7, 12);
  for (const [x, z] of SPIRALS) post(x, z, 2.2, 12);

  // Block C. Its own heights are measured from the basement floor.
  const C = BLOCK_C, [p0, p1] = [C.x0 + C_PORCH, C.x1 - C_PORCH];
  const inC = (a: Area, y1: number, y0 = 0) => block(a, LOW + y1, LOW + y0);
  inC({ ...C, x0: p0, x1: p1 }, 8.6);
  inC({ ...C, z0: C.z0 + 6 }, 32, 8.6);
  for (const [x0, x1, pier] of [[C.x0, p0, C.x0], [p1, C.x1, C.x1 - 1.4]] as const) {
    inC({ x0, x1, z0: C.z0, z1: C.z1 }, 12.4, PORCH_H);
    inC({ x0, x1, z0: PORCH_BACK, z1: C.z1 }, PORCH_H);
    inC({ x0: pier, x1: pier + 1.4, z0: C.z0, z1: C.z0 + 1.6 }, PORCH_H);
    inC({ x0: pier, x1: pier + 1.4, z0: PORCH_BACK - 1.4, z1: PORCH_BACK }, PORCH_H);
  }
  inC(BLOCK_D, 32);

  // Steps. Each one is a solid block down to the plaza's level.
  const { x0: sx, x1: ex } = STEPS_DOWN, run = (ex - sx) / RISERS;
  for (let i = 0; i < RISERS; i++) {
    const across = { x0: sx + i * run, x1: sx + (i + 1) * run };
    block({ ...STEPS_DOWN, ...across }, -i * RISE, LOW);
    block({ ...STEPS_UP, ...across }, (i + 1) * RISE, LOW);
    const deep = (STEPS_END.z1 - STEPS_END.z0) / RISERS;
    if (i > 0) block({ ...STEPS_END, z0: STEPS_END.z0 + (i - 1) * deep, z1: STEPS_END.z0 + i * deep }, -i * RISE, LOW);
  }
  block({ x0: sx, x1: ex, z0: STEPS_DOWN.z1, z1: STEPS_UP.z0 }, 0, LOW);
  block({ x0: sx, x1: ex, z0: STEPS_UP.z1, z1: 22 }, 0, LOW);
  block(BRIDGE, LIBRARY, LIBRARY - 0.25);
  block(GALLERY, LIBRARY, LIBRARY - 0.25);

  // Railings and edge walls that keep people from falling.
  const edge = RAMP.x0, thin = (a: Area, y1: number, y0 = LOW) => block(a, y1, y0);
  thin({ x0: edge - 0.12, x1: edge, z0: RAMP.z0, z1: STEPS_DOWN.z0 }, 1);
  thin({ x0: edge, x1: ex, z0: STEPS_DOWN.z1 + 0.3, z1: STEPS_DOWN.z1 + 0.4 }, 2.9);
  thin({ x0: edge, x1: ex, z0: STEPS_DOWN.z0 - 0.1, z1: STEPS_DOWN.z0 }, 1);
  thin({ x0: edge, x1: ex, z0: STEPS_UP.z1, z1: STEPS_UP.z1 + 0.1 }, 2.9);
  thin({ x0: ex - 0.1, x1: ex, z0: STEPS_UP.z1, z1: 22 }, 1);
  for (const z of [BRIDGE.z0, BRIDGE.z1 - 0.1]) thin({ ...BRIDGE, z0: z, z1: z + 0.1 }, LIBRARY + 1, LIBRARY);
  thin({ ...GALLERY, z1: GALLERY.z0 + 0.1 }, LIBRARY + 1, LIBRARY);
  for (let z = RAMP.z0; z < RAMP.z1; z += 1) thin({ x0: RAMP.x1 - 0.3, x1: RAMP.x1, z0: z, z1: Math.min(z + 1, RAMP.z1) }, groundAt(0, z) + 1);
  thin(END_WALL, 0.9);
  thin({ x0: STEPS_END.x0 - 0.6, x1: STEPS_END.x0, z0: SEAT_WALL.z0, z1: BANK.z1 }, 0.5);
  block(SEAT_WALL, 0.42);

  for (const h of HEDGES) block(h, 0.8);
  for (const a of LANE_WALL) block(a, 0.58);
  const rim = { x0: POOL.x0 - 0.5, x1: POOL.x1 + 0.5, z0: POOL.z0 - 0.5, z1: POOL.z1 + 0.5 };
  for (const side of [{ ...rim, z1: POOL.z0 }, { ...rim, z0: POOL.z1 }, { ...rim, x1: POOL.x0 }, { ...rim, x0: POOL.x1 }]) block(side, 0.42);
  for (const b of BENCHES) {
    const [hx, hz] = b.look > 1 ? [0.3, 0.9] : [0.9, 0.3], y = groundAt(b.x, b.z);
    block({ x0: b.x - hx, x1: b.x + hx, z0: b.z - hz, z1: b.z + hz }, y + 0.62, y);
  }
  for (const [x, z] of TABLES) post(x, z, 0.95, 0.76);
  for (const x of PERGOLA) post(x, BANK.z1 + 0.35, 0.08, 5.6);
  post(WISDOM_TREE.x, WISDOM_TREE.z, WISDOM_TREE.trunk + 0.3, 4);
  // Gazebo rails, as a row of small posts. The sides facing Block C and the gates are open.
  for (const g of GAZEBOS) for (let i = 0; i < 8; i++) {
    const at = (k: number) => [g.x + Math.cos((k + 0.5) * Math.PI / 4) * 2.5, g.z + Math.sin((k + 0.5) * Math.PI / 4) * 2.5] as const;
    const [ax, az] = at(i), [bx, bz] = at(i + 1);
    for (let k = 0; k < (i % 4 === 1 ? 1 : 5); k++) post(ax + (bx - ax) * k / 5, az + (bz - az) * k / 5, 0.1, k ? 0.92 : 2.9);
  }
  for (const [x, z] of PALMS) post(x, z, 0.3, 1);
  for (const [x, z] of BINS) post(x, z, 0.28, 1);
  for (const [x, z] of POTS) post(x, z, 0.24, 0.45);
  post(FOUNTAIN.x, FOUNTAIN.z, 0.4, 2.4);
  for (const t of TREES) post(t.x, t.z, t.kind === 'bush' ? 0.7 * t.scale : t.kind === 'cloud' ? 0.5 : 0.2 * t.scale + 0.05, t.kind === 'bush' ? 1.1 * t.scale : 3);
  for (const [x, z] of [...LAMPS, ...FLOODLIGHTS]) post(x, z, 0.12, 8);
  for (const s of SHADES) for (let x = s.x0 + 1; x < s.x1; x += 6) post(x, (s.z0 + s.z1) / 2, 0.1, 3);
  return { boxes, posts, ground: groundAt };
}
export const SOLIDS = solids();
