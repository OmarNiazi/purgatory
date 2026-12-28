/**
 * The campus ground in metres: its levels, areas and buildings. What stands on it is in placement.ts.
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
import type { Area } from './collide.ts';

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
export const BLOCK_B: [west: Area, front: Area] = [{ x0: -72, x1: -44, z0: -20, z1: 45 }, { x0: -44, x1: -8, z0: 22, z1: 44 }];
export const BLOCK_C: Area = { x0: 5, x1: 68, z0: 13, z1: 41 };
export const BLOCK_D: Area = { x0: 82, x1: 160, z0: 14, z1: 42 };
/** Block C has an open porch at each end, this wide, running back to PORCH_BACK. */
export const C_PORCH = 10.8;
export const PORCH_BACK = 20.8;
export const PORCH_H = 7.4;

/** Two decks between Blocks B and C, on their first and second floors. The doors below them face each other across the lane. */
export const BRIDGE: Area = { x0: BLOCK_B[1].x1, x1: BLOCK_C.x0, z0: 28.25, z1: 35.75 };
/** Level with the lane, under the bridge and behind it. Between here and the plaza the ground beside Block C is low. */
export const TERRACE: Area = { x0: -3, x1: BLOCK_C.x0, z0: 27.4, z1: 52 };
/** From the lane down to the plaza, and from the terrace up to the library's floor. Both climb along x. */
export const STEPS_DOWN: Area = { x0: -3, x1: 0.3, z0: 11.3, z1: 13.7 };
export const STEPS_UP: Area = { x0: 1.4, x1: BLOCK_C.x0, z0: 30.4, z1: 33.6 };
/** From the lawn path down to the plaza at the Block D end. */
export const STEPS_END: Area = { x0: 67, x1: 70.4, z0: -3.3, z1: 0.44 };

export const BOUNDS: Area = { x0: -41.5, x1: 231, z0: -151, z1: 38 };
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

export const WISDOM_TREE = { x: 7.5, z: -28, trunk: 0.85 };
/** The round brick platform under the wisdom tree, with one step all the way round. */
export const WISDOM_BED = { r: 5.4, h: 0.5, stepR: 6.2, stepH: 0.25 };
/** Round lawns with two brick tiers to sit on, each h/2 high and w wide, and a conifer in the middle. */
export const RINGS = [{ x: -20.5, z: -8, r: 5 }, { x: -21, z: -82, r: 5 }];
export const TIER = { h: 0.36, w: 0.8 };

/** How high the ground is. Steps, bridges and walls are not part of it: those are boxes in solids.ts. */
export function groundAt(x: number, z: number): number {
  const down = (z0: number, z1: number) => LOW * Math.min(1, Math.max(0, (z - z0) / (z1 - z0)));
  if (x >= RAMP.x0 && x < LOW_END && z >= LANE_SLOPE.z0) {
    if (x >= LANE.x0) return x > LANE.x1 && z < D_LAWN_END ? 0 : down(LANE_SLOPE.z0, LANE_SLOPE.z1);
    if (z < C_PATH.z1 || (x < TERRACE.x1 && z >= TERRACE.z0)) return 0;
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

export const B_LAWN: Area = { x0: -31, x1: -11, z0: 5, z1: 12.3 };
/** Entrances of the older blocks: the middle of the front, and the direction it faces as an angle from +z towards +x. */
export const PORTAL_A = { x: BLOCK_A.x1, z: FOUNTAIN.z, turn: Math.PI / 2 };
export const PORTAL_B = { x: -38.55, z: 16.55, turn: Math.PI * 0.75 };

export const WALL_Z = -152;
export const GATES = [{ x: -4.4, w: 9 }, { x: 72, w: 9 }];
