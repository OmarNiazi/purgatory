/**
 * Blocks C and D, modelled from a 2022 campus tour video, 2026 Instagram photos, the university's own photos
 * and satellite views. Heights here start at the basement floor, half a storey below the lawn.
 * Both have eight storeys: a two-storey row of tall glass, a terrace level, two plain window floors, a
 * cornice, then three finned floors around two tall glass panels. Block C's open end facing Block B is in bridge.ts.
 */
import { BLOCK_C, BLOCK_D, C_PORCH, LOW, PORCH_BACK, PORCH_H } from '../shared/world.ts';
import type { B, Mat } from './materials.ts';
import { nameSign, sign } from './signs.ts';

/** A window on a wall that faces -z, with a raised frame. */
function windowAt(b: B, wall: Mat, xc: number, y0: number, w: number, h: number, z: number, frame = 0.12): void {
  const f = 0.13;
  b.box('glass', xc - w / 2, xc + w / 2, y0, y0 + h, z - 0.02, z + 0.1);
  b.box(wall, xc - w / 2 - f, xc - w / 2, y0 - f, y0 + h + f, z - frame, z);
  b.box(wall, xc + w / 2, xc + w / 2 + f, y0 - f, y0 + h + f, z - frame, z);
  b.box(wall, xc - w / 2, xc + w / 2, y0 + h, y0 + h + f, z - frame, z);
  b.box(wall, xc - w / 2 - f, xc + w / 2 + f, y0 - f - 0.05, y0 - 0.02, z - frame - 0.05, z);
  if (w > 1) b.box('metal', xc - 0.025, xc + 0.025, y0, y0 + h, z - 0.05, z);
}

/** White two-bar rail along x, or along z when `side` is set. */
export function rail(b: B, u0: number, u1: number, y: number, v: number, side = false): void {
  const put = (a0: number, a1: number, y0: number, y1: number, t: number) =>
    side ? b.box('line', v - t, v + t, y0, y1, a0, a1) : b.box('line', a0, a1, y0, y1, v - t, v + t);
  if (u0 > u1) [u0, u1] = [u1, u0];
  for (const h of [0.3, 0.6]) put(u0, u1, y + h - 0.03, y + h + 0.03, 0.03);
  const n = Math.max(1, Math.round((u1 - u0) / 1.8));
  for (let i = 0; i <= n; i++) {
    const u = u0 + ((u1 - u0) * i) / n;
    put(u - 0.03, u + 0.03, y, y + 0.6, 0.03);
  }
}

/** A flat slatted canopy. Slats run front to back, which gives the toothed edge seen from the lawn. */
function slats(b: B, x0: number, x1: number, y: number, z0: number, z1: number): void {
  if (x0 > x1) [x0, x1] = [x1, x0];
  const n = Math.round((x1 - x0) / 0.42);
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    b.box('slat', x - 0.07, x + 0.07, y, y + 0.13, z0, z1);
  }
  for (const z of [z0 + 0.5, z1 - 0.4]) b.box('slat', x0, x1, y - 0.2, y, z - 0.07, z + 0.07);
}

/** A glass wall three storeys high with thin dark bars. */
function glassPanel(b: B, x0: number, x1: number, y0: number, y1: number, z: number): void {
  b.box('glass', x0, x1, y0, y1, z, z + 0.2);
  for (let i = 0; i <= 5; i++) {
    const x = x0 + ((x1 - x0) * i) / 5;
    b.box('metal', x - 0.04, x + 0.04, y0, y1, z - 0.07, z);
  }
  for (let i = 1; i < 6; i++) {
    const y = y0 + ((y1 - y0) * i) / 6;
    b.box('metal', x0, x1, y - 0.035, y + 0.035, z - 0.06, z);
  }
}

/** Three columns of windows set back between four deep fins. */
function finned(b: B, wall: Mat, x0: number, x1: number, floors: number[], y0: number, top: number, z: number, depth: number): void {
  const w = (x1 - x0) / 3;
  for (let i = 0; i <= 3; i++) b.box(wall, x0 + w * i - 0.17, x0 + w * i + 0.17, y0, top, z, z + depth);
  b.box(wall, x0 - 0.17, x1 + 0.17, top - 0.9, top, z, z + depth);
  for (let i = 0; i < 3; i++) for (const f of floors) windowAt(b, wall, x0 + w * (i + 0.5), f + 1, Math.min(1.7, w - 0.8), 1.9, z + depth, 0.05);
}

/** Windows down a wall that faces along x. `out` is the way it faces. */
export function sideWindows(b: B, x: number, out: 1 | -1, z0: number, z1: number, floors: number[]): void {
  const n = Math.max(1, Math.round((z1 - z0) / 4.2));
  for (const y of floors) for (let i = 0; i < n; i++) {
    const z = z0 + ((z1 - z0) * (i + 0.5)) / n;
    b.box('glass', x - out * 0.1, x + out * 0.03, y, y + 1.9, z - 0.7, z + 0.7);
    b.box('concrete', x, x + out * 0.16, y - 0.14, y, z - 0.85, z + 0.85);
  }
}

/** Open corridors with rails, one above the other, along a wall that faces along x. `x` is the outer face. */
function openFloors(b: B, wall: Mat, x: number, out: 1 | -1, z0: number, z1: number, floors: number[], top: number, piers: number[] = []): void {
  const put = (mat: Mat, d0: number, d1: number, y0: number, y1: number, a: number, c: number) =>
    b.box(mat, x - out * d0, x - out * d1, y0, y1, a, c);
  floors.forEach((f, i) => {
    put(wall, 0, 0.3, f - 0.95, f + 0.55, z0, z1);
    put(wall, 0.3, OPEN, f - 0.25, f, z0, z1);
    rail(b, z0, z1, f + 0.55, x - out * 0.15, true);
    if (i === floors.length - 1) put(wall, 0, 0.3, f + 2.75, top, z0, z1);
  });
  const foot = floors[0]! - 0.95;
  for (const z of piers) put(wall, 0, 0.45, foot, top, z - 0.4, z + 0.4);
  for (const [a, c] of [[z0, z0 + 0.5], [z1 - 0.7, z1]] as const) put(wall, 0, OPEN, foot, top, a, c);
}
const OPEN = 2.4;

function blockC(b: B): void {
  const wall: Mat = 'cream', { x0, x1, z0: z, z1: zb } = BLOCK_C;
  const p0 = x0 + C_PORCH, p1 = x1 - C_PORCH, sec = (p1 - p0) / 5;
  // The tower is level with the end of the porch towards Block B, and set back at the Block D end.
  const T = z + 6, t0 = x0, t1 = x1 - 4.5, bay = 3.5;
  const BAND = 6.95, DECK = 8.6, ROW1 = 11.6, ROW2 = 15.4, COR = 19.2, TOP = 31.2;
  const upper = [19.65, 23.45, 27.25];

  // Two storeys of tall glass between thin ribs, in five groups of three.
  b.box(wall, p0, p1, 0, BAND, z + 0.45, zb);
  b.box('shade', p0, p1, 0, 0.42, z + 0.3, z + 0.46);
  for (let s = 0; s < 5; s++) for (const k of [-1, 0, 1]) {
    const xc = p0 + sec * (s + 0.5) + k * 2.35, w = 1.72;
    b.box('glass', xc - w / 2, xc + w / 2, 0.42, BAND, z + 0.38, z + 0.46);
    for (const y of [2.6, 4.9]) b.box('metal', xc - w / 2, xc + w / 2, y - 0.03, y + 0.03, z + 0.34, z + 0.38);
    for (const e of [-1, 1]) b.box(wall, xc + e * (w / 2 + 0.08) - 0.08, xc + e * (w / 2 + 0.08) + 0.08, 0.2, BAND, z, z + 0.45);
  }
  // The band that carries the university's name, and the long terrace behind it.
  b.box(wall, p0, p1, BAND, DECK, z - 0.02, z + 0.5);
  b.box(wall, p0, p1, BAND, 8, z + 0.5, T);
  rail(b, p0, p1, DECK, z + 0.2);
  b.box('glass', p0 + 0.3, p1 - 0.3, 8.3, 10.9, T - 0.06, T);
  for (let i = 0; i <= 20; i++) b.box(wall, p0 + ((p1 - p0) * i) / 20 - 0.1, p0 + ((p1 - p0) * i) / 20 + 0.1, 8, 11, T - 0.14, T);
  slats(b, p0, p1, 11.15, z + 0.35, T);
  b.box('slat', p0, p1, 11.28, 11.3, z + 0.5, T);
  for (let i = 0; i <= 10; i++) for (const d of [-0.22, 0.22]) {
    const x = Math.min(p1 - 0.1, Math.max(p0 + 0.1, p0 + (sec * i) / 2 + d));
    b.box('slat', x - 0.06, x + 0.06, 8, 11, z + 0.8, z + 0.92);
  }

  // The tall block: two plain window floors, then the cornice.
  b.box(wall, p0, t1 - bay, 8, COR, T, zb);
  b.box(wall, t0 + bay, p0, 11.1, COR, T, T + 0.3);
  b.box(wall, t1 - bay, t1 - OPEN, 8, COR, T + 6, zb);
  for (let s = 0; s < 5; s++) for (const k of [-1, 0, 1]) {
    const xc = p0 + sec * (s + 0.5) + k * 2.35;
    windowAt(b, wall, xc, ROW2 + 0.75, 1.5, 1.95, T);
    b.box('glass', xc - 0.75, xc + 0.75, ROW1 + 0.55, ROW1 + 2.6, T - 0.02, T + 0.1);
    for (const e of [-1, 1]) b.box(wall, xc + e * 0.83 - 0.08, xc + e * 0.83 + 0.08, ROW1 + 0.2, ROW1 + 2.75, T - 0.35, T);
  }
  // The cornice, in strips where it passes the open stairwell.
  for (const [c0, c1, v0, v1] of [[p0, t1 + 1.5, T - 1.6, zb + 1], [t0 - 1.5, p0, T - 1.6, T + 0.3], [t0 - 1.5, t0 + 0.3, T + 0.3, zb + 1], [t0 + 0.3, p0, zb, zb + 1]] as const) {
    b.box(wall, c0, c1, COR, COR + 0.42, v0, v1);
    b.box('shade', c0, c1, COR - 0.05, COR, v0, v1);
  }

  // Above the cornice: fins, glass, fins, glass, fins.
  b.box(wall, p0, p1, COR + 0.42, TOP - 0.4, T + 1.4, zb);
  for (let s = 0; s < 5; s++) {
    const a = p0 + sec * s, c = a + sec;
    if (s % 2 === 0) finned(b, wall, a, c, upper, COR + 0.42, TOP + 0.5, T, 1.4);
    else {
      glassPanel(b, a + 0.17, c - 0.17, COR + 0.5, TOP - 0.5, T + 0.8);
      slats(b, a + 0.2, c - 0.2, TOP - 0.3, T - 0.5, T + 1.6);
    }
  }

  for (const e of [1, -1] as const) {
    // Distances inwards from the end of the tall block, and from the end of the porch.
    const t = e > 0 ? t0 : t1, p = e > 0 ? x0 : x1, at = (u: number) => t + e * u, px = (u: number) => p + e * u, inner = p0 - t0;
    type Ends = [y0: number, y1: number, v0: number, v1: number];
    const put = (mat: Mat, u0: number, u1: number, ...ends: Ends) => b.box(mat, at(u0), at(u1), ...ends);
    const wing = (mat: Mat, u0: number, u1: number, ...ends: Ends) => b.box(mat, px(u0), px(u1), ...ends);
    // The end towers: a column of single windows, then open corner balconies.
    put(wall, bay, inner, COR + 0.42, TOP + 1.4, T, e > 0 ? T + 0.3 : zb);
    if (e < 0) put(wall, OPEN, bay, COR + 0.42, TOP - 0.6, T + 6, zb);
    for (const f of [ROW1, ROW2, ...upper]) windowAt(b, wall, at(inner - 1.4), f + 0.95, 1.15, 1.9, T);
    for (const f of [ROW1, ROW2, ...upper]) {
      const top = f === upper[2], h = top ? 0.5 : 3.8;
      put(wall, 0, bay, f - 0.25, f + 0.5, T, T + 0.22);
      if (!top) {
        put(wall, 0, bay, f + 2.75, f + h, T, T + 0.22);
        for (const [u0, u1, v1] of [[0, 0.65, T + 0.65], [bay - 0.4, bay, T + 0.22]] as const) put(wall, u0, u1, f, f + h, T, v1);
      }
      rail(b, at(0.3), at(bay - 0.2), f + 0.5, T + 0.11);
      if (e > 0) continue;
      put(wall, 0, bay, f - 0.25, f, T + 0.22, T + 6);
      put(wall, 0, 0.22, f, f + 0.5, T, T + 6);
      if (!top) {
        put(wall, 0, 0.22, f + 2.75, f + h, T, T + 6);
        put(wall, 0, 0.22, f, f + h, T + 4.6, T + 6);
      }
      rail(b, T + 0.4, T + 5, f + 0.5, at(0.11), true);
    }
    slats(b, at(-0.7), at(bay), TOP - 0.2, T - 0.7, e > 0 ? T + 2.4 : T + 5.5);
    put('slat', 0.2, 0.32, upper[2]!, TOP - 0.3, T + 0.2, T + 0.32);

    // The open porches at each end, which are the ways in.
    const W = C_PORCH, back = PORCH_BACK;
    wing(wall, 0, 1.4, 0, PORCH_H, z, z + 1.6);
    wing(wall, 0, 1.2, 0, PORCH_H, back - 1.4, back);
    wing(wall, 0, W, PORCH_H, 8.9, z, z + 0.5);
    wing(wall, 0, 0.5, PORCH_H, 8.9, z, back);
    wing('shade', 0.5, W, PORCH_H, 8, z + 0.5, back);
    wing(wall, 0, W, 11.15, 12.4, z, z + 0.5);
    wing(wall, 0, 0.5, 11.15, 12.4, z, e > 0 ? T : back);
    if (e > 0) wing(wall, 0, W, 11.1, 11.6, z + 0.5, back);
    else wing(wall, 0, W, 11.5, 12.1, z + 0.5, back);
    for (const [u0, u1, v0, v1] of [[0, 1.4, z, z + 1.4], [W - 1.3, W, z, z + 0.5], [0, 0.5, back - 1.4, back]] as const) wing(wall, u0, u1, 8.9, 11.15, v0, v1);
    rail(b, px(1.4), px(W - 1.3), 8.9, z + 0.25);
    rail(b, z + 1.4, back - 1.4, 8.9, px(0.25), true);
    rail(b, px(0.2), px(W), 12.4, z + 0.25);
    rail(b, z + 0.3, T, 12.4, px(0.25), true);
    slats(b, px(-0.4), px(W - 1.5), 15, z + 0.1, T + 0.4);
    for (const u of [0.5, 3.6, 6.6, 9]) wing('slat', u, u + 0.12, 11.6, 14.85, z + 0.6, z + 0.72);
    for (const [u0, u1, v0, v1] of [[-0.07, 1.47, z - 0.07, z + 1.67], [-0.07, 1.27, back - 1.47, back]] as const) wing('stone', u0, u1, 0, 0.75, v0, v1);
    if (e > 0) {
      wing('tiles', 0.5, W, 8, 8.3, z + 0.5, back + 0.1);
      continue;
    }
    wing(wall, OPEN, W, 0, 12.4, back, zb);
    wing(wall, 0, W, 11.9, 12.4, back, zb);
    // The way in: a dark passage at ground level under a railed opening, in a plain wall with a stone foot.
    wing(wall, 7.3, W, 0, PORCH_H, back - 1.6, back);
    wing(wall, 3.3, 4.6, 0, PORCH_H, back - 1.6, back);
    wing(wall, 4.6, 7.3, 2.7, 3.7, back - 1.6, back);
    wing(wall, 4.6, 7.3, 6.3, PORCH_H, back - 1.6, back);
    wing('glass', 4.6, 7.3, 0.03, 2.7, back - 0.1, back);
    wing('glass', 4.6, 7.3, 3.7, 6.3, back - 0.1, back);
    for (const u of [5.45, 5.92, 6.4]) wing('metal', u, u + 0.06, 0.03, 2.7, back - 0.16, back - 0.1);
    rail(b, px(4.6), px(7.3), 3.7, back - 1.5);
    for (const [u0, u1] of [[7.3, W], [3.22, 4.68]] as const) wing('stone', u0, u1, 0, 0.75, back - 1.68, back);
    // The end is open corridors on every level.
    openFloors(b, wall, p, 1, back, zb, [3.8, 8.3], 11.9, [back + 11]);
    openFloors(b, wall, t, 1, T + 6, zb, [ROW1, ROW2], COR, [T + 13]);
    openFloors(b, wall, t, 1, T + 6, zb, upper, TOP - 0.6, [T + 13]);
  }
}

function blockD(b: B): void {
  const wall: Mat = 'white', { x0, x1, z0: z, z1: zb } = BLOCK_D;
  const TW = 13, p0 = x0 + TW, p1 = x1 - TW, T = z + 3.5, COR = 19.4, TOP = 31.4;
  const upper = [19.85, 23.65, 27.45];

  b.box(wall, p0, p1, 0, 10.6, z, zb);
  b.box(wall, p0, p1, 13.1, 14.4, z, z + 0.4);
  b.box(wall, p0, p1, 12.9, 13.2, z, T + 4);
  b.box(wall, p0, p1, 10.6, COR, T + 4, zb);
  b.box(wall, p0, p1, 13.2, COR, T, T + 4);
  rail(b, p0, p1, 14.4, z + 0.2);
  // A long terrace under a flat canopy on pairs of posts.
  slats(b, p0, p1, 17.3, z + 0.2, T);
  b.box('slat', p0, p1, 17.43, 17.46, z + 0.4, T);
  for (let i = 0; i <= 10; i++) for (const d of [-0.2, 0.2]) {
    const u = Math.min(p1 - 0.1, Math.max(p0 + 0.1, p0 + ((p1 - p0) * i) / 10 + d));
    b.box('slat', u - 0.06, u + 0.06, 13.2, 17.2, z + 0.6, z + 0.72);
  }
  // Pairs of slim windows either side of a wide one.
  const n = 5, unit = (p1 - p0) / n;
  for (let i = 0; i < n; i++) {
    const c = p0 + unit * (i + 0.5);
    for (const [d, w] of [[-3.3, 1.15], [0, 2.3], [3.3, 1.15]] as const) {
      windowAt(b, wall, c + d, 3.7, w, 5, z);
      if (i < n - 1) windowAt(b, wall, c + d, 0.7, w, 1.2, z);
      windowAt(b, wall, c + d, 14.5, w, 2.2, T);
    }
    // The wide opening to the parking level.
    if (i === n - 1) b.box('dark', c - 4, c + 4, 0.02, 2.3, z - 0.03, z + 0.1);
    b.box(wall, p0 + unit * i - 0.6, p0 + unit * i + 0.6, 10.6, 13.1, z, z + 0.7);
    rail(b, p0 + unit * i + 0.6, p0 + unit * (i + 1) - 0.6, 10.6, z + 0.2);
  }
  b.box(wall, x0 - 0.9, x1 + 0.9, COR, COR + 0.42, z - 1.2, zb + 0.9);
  b.box('shade', x0 - 0.9, x1 + 0.9, COR - 0.05, COR, z - 1.2, zb + 0.9);

  b.box(wall, p0, p1, COR + 0.42, TOP - 0.4, T + 1.2, zb);
  let x = p0;
  for (const [kind, share] of [['fins', 9], ['glass', 7.5], ['fins', 9], ['glass', 7.5], ['fins', 9]] as const) {
    const next = x + ((p1 - p0) * share) / 42;
    if (kind === 'fins') finned(b, wall, x, next, upper, COR + 0.42, TOP + 0.4, T, 1.2);
    else glassPanel(b, x + 0.17, next - 0.17, COR + 0.6, TOP - 0.4, T + 0.6);
    x = next;
  }
  const levels = [3.8, 7.6, 11.4, 15.2, 19.65, 23.45, 27.25], open = z + 9;
  for (const a of [x0, x1 - TW]) {
    // The side facing Block C is plain at the front, then open corridors on every level behind it.
    const near = a === x0, inner = near ? x0 + OPEN : a;
    b.box(wall, a, a + TW, 0, TOP + 1.6, z, open);
    b.box(wall, inner, a + TW, 0, TOP + 1.6, open, zb - 5);
    b.box(wall, inner, a + TW, 0, TOP - 0.5, zb - 5, zb);
    if (near) {
      openFloors(b, wall, x0, -1, open, zb, levels.slice(0, 4), COR, [open + 11]);
      openFloors(b, wall, x0, -1, open, zb, levels.slice(4), TOP - 0.5, [open + 11]);
      b.box(wall, x0, inner, TOP - 0.5, TOP + 1.6, open, zb - 5);
    } else sideWindows(b, x1, 1, z + 2, zb - 5, [1.2, 5, 8.8, 12.6, 16.4, 20.8, 24.6, 28.4]);
    for (let i = 0; i < 4; i++) {
      const c = a + TW * (0.17 + i * 0.22);
      windowAt(b, wall, c, 0.6, 1.1, 1.5, z);
      windowAt(b, wall, c, 3.7, 1.1, 5, z);
      windowAt(b, wall, c, 10.8, 1.1, 2, z);
      windowAt(b, wall, c, 14.4, 1.1, 4.4, z);
      b.box('glass', c - 0.55, c + 0.55, COR + 1.4, TOP - 1.6, z - 0.03, z + 0.1);
    }
  }
}

/** Block C's letter, and the big letters on Block D's two towers. */
export function modernSigns() {
  const C = BLOCK_C, D = BLOCK_D, high = LOW + 31.7;
  return [
    nameSign([(C.x0 + C.x1) / 2, LOW + 7.78, C.z0 - 0.06], Math.PI),
    sign('C', 0.95, 0.95, [C.x0 + 0.7, 1.4, C.z0 - 0.04], Math.PI, '#ffffff', '#15171a'),
    sign('NUCES', 9.6, 2.1, [D.x0 + 6.5, high, D.z0 - 0.06], Math.PI, '#e9ebec'),
    sign('FAST', 9, 2.1, [D.x1 - 6.5, high, D.z0 - 0.06], Math.PI, '#e9ebec'),
  ];
}

export function modernBlocks(b: B): void {
  b.base = LOW;
  blockC(b);
  blockD(b);
  b.base = 0;
}
