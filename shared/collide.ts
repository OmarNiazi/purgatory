/** Player movement against the campus. No rendering code here, so it can be tested on its own. */

export interface Box { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number }
/** An upright pole. `h` is the height of its top. */
export interface Post { x: number; z: number; r: number; h: number }
/** `ground` gives the height of the ground at a point. Without it the ground is flat at 0. */
export interface Solids { boxes: Box[]; posts: Post[]; ground?: (x: number, z: number) => number }
export interface Vec { x: number; y: number; z: number }
export interface Bounds { x0: number; x1: number; z0: number; z1: number }

export const BODY = { radius: 0.32, height: 1.75, step: 0.38 };
const GRAVITY = 18;
const level = () => 0;

const above = (p: Vec, b: Box): boolean => {
  const r = BODY.radius;
  return p.x + r > b.x0 && p.x - r < b.x1 && p.z + r > b.z0 && p.z - r < b.z1;
};
const overlaps = (p: Vec, b: Box): boolean => above(p, b) && p.y + BODY.height > b.y0 && p.y < b.y1;

/** Moves along one horizontal axis, climbing low steps and stopping at walls. */
function slide(p: Vec, v: Vec, axis: 'x' | 'z', dt: number, solids: Solids, canStep: boolean): void {
  const delta = v[axis] * dt;
  if (delta === 0) return;
  const from = p[axis];
  p[axis] += delta;
  for (const b of solids.boxes) {
    if (!overlaps(p, b)) continue;
    if (canStep && b.y1 - p.y <= BODY.step) {
      const raised = { ...p, y: b.y1 };
      if (!solids.boxes.some((o) => o !== b && overlaps(raised, o))) {
        p.y = b.y1;
        continue;
      }
    }
    const [lo, hi] = axis === 'x' ? [b.x0, b.x1] : [b.z0, b.z1];
    p[axis] = delta > 0 ? lo - BODY.radius : hi + BODY.radius;
    v[axis] = 0;
  }
  // Ground that jumps up by more than a step is a wall.
  const ground = solids.ground ?? level, ahead = p[axis] + Math.sign(delta) * BODY.radius;
  if ((axis === 'x' ? ground(ahead, p.z) : ground(p.x, ahead)) - p.y > BODY.step) {
    p[axis] = from;
    v[axis] = 0;
  }
}

/** Advances the player by dt seconds. Changes p and v in place and returns whether they stand on something. */
export function moveBody(p: Vec, v: Vec, dt: number, grounded: boolean, solids: Solids, bounds: Bounds): boolean {
  const ground = solids.ground ?? level, x = p.x, z = p.z;
  slide(p, v, 'x', dt, solids, grounded);
  slide(p, v, 'z', dt, solids, grounded);

  let pushed = false;
  for (const t of solids.posts) {
    if (p.y >= t.h) continue;
    const dx = p.x - t.x, dz = p.z - t.z, min = t.r + BODY.radius;
    const d2 = dx * dx + dz * dz;
    if (d2 >= min * min) continue;
    const d = Math.sqrt(d2) || 1e-4;
    p.x = t.x + (d2 === 0 ? min : (dx / d) * min);
    p.z = t.z + (dz / d) * min;
    pushed = true;
  }
  // A post next to a wall must not squeeze anyone through it.
  if (pushed && (ground(p.x, p.z) - p.y > BODY.step || solids.boxes.some((b) => overlaps(p, b)))) {
    p.x = x;
    p.z = z;
  }

  p.x = Math.min(bounds.x1 - BODY.radius, Math.max(bounds.x0 + BODY.radius, p.x));
  p.z = Math.min(bounds.z1 - BODY.radius, Math.max(bounds.z0 + BODY.radius, p.z));

  v.y -= GRAVITY * dt;
  p.y += v.y * dt;
  let onGround = false;
  for (const b of solids.boxes) {
    if (!overlaps(p, b)) continue;
    if (v.y <= 0) {
      p.y = b.y1;
      onGround = true;
    } else {
      p.y = b.y0 - BODY.height;
    }
    v.y = 0;
  }
  let floor = ground(p.x, p.z);
  if (!onGround) for (const b of solids.boxes) if (b.y1 > floor && b.y1 <= p.y + 0.01 && above(p, b)) floor = b.y1;
  // Someone walking keeps their feet on slopes and steps instead of hopping down them.
  if (p.y <= floor || (!onGround && grounded && v.y <= 0 && p.y - floor <= BODY.step)) {
    p.y = floor;
    v.y = 0;
    onGround = true;
  }
  return onGround;
}

/** Distance along a ray to the first box, or max if nothing is hit. Keeps the camera out of walls. */
export function rayDistance(o: Vec, d: Vec, max: number, boxes: Box[]): number {
  let best = max;
  for (const b of boxes) {
    let near = 0, far = best;
    for (const [oo, dd, lo, hi] of [[o.x, d.x, b.x0, b.x1], [o.y, d.y, b.y0, b.y1], [o.z, d.z, b.z0, b.z1]] as const) {
      if (Math.abs(dd) < 1e-9) {
        if (oo < lo || oo > hi) { near = Infinity; break; }
        continue;
      }
      const a = (lo - oo) / dd, c = (hi - oo) / dd;
      near = Math.max(near, Math.min(a, c));
      far = Math.min(far, Math.max(a, c));
    }
    if (near < far) best = near;
  }
  return best;
}
