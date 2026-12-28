/** Slim flights of steps and steel railings, used wherever the campus changes level. */
import * as THREE from 'three';
import { treads, type Flight } from '../shared/stairs.ts';
import type { B, Mat } from './materials.ts';

type Point = readonly [number, number, number];

/** Steel rail between two points on the floor: a taller post with a ball at each end, thin posts, a handrail and three bars. */
export function steelRail(b: B, from: Point, to: Point): void {
  const at = (t: number, h: number): Point => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t + h, from[2] + (to[2] - from[2]) * t];
  const n = Math.max(1, Math.round(Math.hypot(to[0] - from[0], to[2] - from[2]) / 1.5));
  for (let i = 1; i < n; i++) b.bar('steel', at(i / n, 0), at(i / n, 0.95), 0.02);
  for (const t of [0, 1]) {
    b.bar('steel', at(t, 0), at(t, 1.06), 0.032, 7);
    b.add('steel', new THREE.SphereGeometry(0.05, 8, 6), ...at(t, 1.1));
  }
  b.bar('steel', at(0, 0.95), at(1, 0.95), 0.03, 6);
  for (const h of [0.25, 0.48, 0.71]) b.bar('steel', at(0, h), at(1, h), 0.012, 4);
}

/** Stone treads on a thin sloping slab with nothing underneath, and a rail along each side that needs one. */
export function flight(b: B, f: Flight, rails: readonly ('low' | 'high')[] = ['low', 'high'], tread: Mat = 'marble'): void {
  const { area: a, y0, y1, steps, up } = f, along = up === '-z' ? 'z' : 'x', way = up === '+x' ? 1 : -1;
  const [lo, hi, s0, s1] = along === 'x' ? [a.x0, a.x1, a.z0, a.z1] : [a.z0, a.z1, a.x0, a.x1];
  const run = (hi - lo) / steps, rise = (y1 - y0) / steps, start = way > 0 ? lo : hi, thick = 0.16;
  // The side view: steps along the top, a straight slope below.
  const side: THREE.Vector2[] = [new THREE.Vector2(0, 0)];
  for (let i = 0; i < steps; i++) side.push(new THREE.Vector2(i * run, (i + 1) * rise - 0.03), new THREE.Vector2((i + 1) * run, (i + 1) * rise - 0.03));
  side.push(new THREE.Vector2(steps * run, (steps - 1) * rise - thick), new THREE.Vector2(run * 0.9, 0));
  const slab = new THREE.ExtrudeGeometry(new THREE.Shape(side), { depth: s1 - s0, bevelEnabled: false });
  // The shape is drawn along +x and pushed out along +z. Turn it to climb the right way.
  slab.rotateY(along === 'z' ? Math.PI / 2 : way > 0 ? 0 : Math.PI);
  if (along === 'z') b.add('cream', slab, s0, y0, start);
  else b.add('cream', slab, start, y0, way > 0 ? s0 : s1);
  for (const { area: t, y } of treads(f)) {
    const nose = way * -0.03;
    if (along === 'x') b.box(tread, t.x0 + Math.min(0, nose), t.x1 + Math.max(0, nose), y - 0.03, y, s0 - 0.02, s1 + 0.02);
    else b.box(tread, s0 - 0.02, s1 + 0.02, y - 0.03, y, t.z0, t.z1 + 0.03);
  }
  for (const r of rails) {
    const s = r === 'low' ? s0 + 0.05 : s1 - 0.05, foot = start + way * run * 0.5, head = start + way * run * (steps - 0.5);
    const point = (u: number, y: number): Point => (along === 'x' ? [u, y, s] : [s, y, u]);
    steelRail(b, point(foot, y0 + rise), point(head, y1));
  }
}
