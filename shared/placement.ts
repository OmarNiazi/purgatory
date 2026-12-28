/** What stands on the campus ground, and where: trees, benches, lamps, hedges and so on. Move things here. */
import type { Area } from './collide.ts';
import { FOUNTAIN, RINGS, WISDOM_TREE, seeded } from './world.ts';

export type Spot = readonly [x: number, z: number];
/** 'cloud' is the small tree clipped into flat green tiers in front of Block C. */
export type TreeKind = 'broad' | 'round' | 'cassia' | 'conifer' | 'bush' | 'cloud';
export interface Tree { kind: TreeKind; x: number; z: number; scale: number; turn: number; tint: number }

export const GAZEBOS = [{ x: 7.6, z: -11.5 }, { x: 58.5, z: -14 }, { x: 87, z: -9 }];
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
  // Behind the bridge, at the end of the lane.
  add('round', -0.6, 41, 0.95);
  add('broad', 1.6, 46, 0.9);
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
/** Red flower pots: along the edge above the ramp, where the grass ends in front of Block D, then towards the bridge and by its steps. */
export const POTS: Spot[] = [
  ...Array.from({ length: 13 }, (_, i) => [-3.5, -2.6 + i * 1.08] as const),
  ...Array.from({ length: 14 }, (_, i) => [78 + i * 1.5, -1.6] as const),
  ...Array.from({ length: 11 }, (_, i) => [-3.5, 15.2 + i * 1.08] as const),
  [0.9, 29.9], [0.9, 34.1],
];

/** Low hedges, 0.8 m high. */
export const HEDGES: Area[] = [
  { x0: -31.6, x1: -30.9, z0: -97, z1: -60.5 }, { x0: -31.6, x1: -30.9, z0: -56.5, z1: -21 },
  { x0: -11.1, x1: -10.4, z0: -97, z1: -60.5 }, { x0: -11.1, x1: -10.4, z0: -56.5, z1: -21 },
  { x0: -31.6, x1: -10.4, z0: -97.7, z1: -97 }, { x0: -31.6, x1: -23, z0: -21, z1: -20.3 },
  { x0: -19, x1: -10.4, z0: -21, z1: -20.3 },
  // Round the small lawn in front of Block B.
  { x0: -31, x1: -11, z0: 4.3, z1: 5 }, { x0: -31, x1: -11, z0: 12.3, z1: 13 }, { x0: -31.7, x1: -31, z0: 4.3, z1: 13 }, { x0: -11, x1: -10.3, z0: 4.3, z1: 13 },
  // Across the end of the lane, behind the bridge.
  { x0: -8, x1: 5, z0: 37.6, z1: 38.4 },
];
/** The tiled pool round the fountain, inside its brick rim. */
export const POOL: Area = { x0: FOUNTAIN.x - 4, x1: FOUNTAIN.x + 4, z0: FOUNTAIN.z - 3.4, z1: FOUNTAIN.z + 3.4 };
/** Its brick rim, 0.42 m high, as four walls. */
export const POOL_RIM: Area[] = [
  { x0: POOL.x0 - 0.5, x1: POOL.x1 + 0.5, z0: POOL.z0 - 0.5, z1: POOL.z0 }, { x0: POOL.x0 - 0.5, x1: POOL.x1 + 0.5, z0: POOL.z1, z1: POOL.z1 + 0.5 },
  { x0: POOL.x0 - 0.5, x1: POOL.x0, z0: POOL.z0, z1: POOL.z1 }, { x0: POOL.x1, x1: POOL.x1 + 0.5, z0: POOL.z0, z1: POOL.z1 },
];
export const SPIRALS: Spot[] = [[-42, -17.6], [-20, 19.6]];
/** Round columns under the bridge between Blocks B and C, clear of the steps. */
export const BRIDGE_COLUMNS: Spot[] = [[-5.6, 28.8], [0.6, 28.8], [-5.6, 35.2], [0.6, 35.2]];
export const SHADES = [
  { x0: 2, x1: 62, z0: -112, z1: -107, blue: false }, { x0: 2, x1: 62, z0: -122, z1: -117, blue: true },
];
export const SHADE_POSTS: Spot[] = SHADES.flatMap((s) => Array.from({ length: 10 }, (_, i) => [s.x0 + 1 + i * 6, (s.z0 + s.z1) / 2] as const));
