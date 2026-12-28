/** Things that stand on the ground around the lawn: benches, lamps, gazebos, palms, low walls and tables. */
import * as THREE from 'three';
import {
  BENCHES, BINS, FLOODLIGHTS, FOUNTAIN, GAZEBOS, HEDGES, LAMPS, LANE_WALL, PALMS, POOL, RINGS, TABLES, TREES, WISDOM_BED, WISDOM_TREE,
  groundAt, seeded,
} from '../shared/world.ts';
import type { Builder } from './builder.ts';
import type { Mat } from './campus.ts';

type B = Builder<Mat>;

/** Black iron bench with a slatted seat. */
function bench(b: B, x: number, z: number, look: number): void {
  const put = (mat: Mat, u0: number, u1: number, y0: number, y1: number, d0: number, d1: number) => {
    const [e0, e1] = look === 0 || look === 3 ? [d0, d1] : [-d1, -d0];
    if (look < 2) b.box(mat, x + u0, x + u1, y0, y1, z + e0, z + e1);
    else b.box(mat, x + e0, x + e1, y0, y1, z + u0, z + u1);
  };
  for (const u of [-0.86, 0.8]) {
    put('iron', u, u + 0.06, 0, 0.42, -0.26, -0.2);
    put('iron', u, u + 0.06, 0, 0.9, 0.2, 0.26);
    put('iron', u, u + 0.06, 0.6, 0.65, -0.26, 0.24);
    put('iron', u, u + 0.06, 0.38, 0.43, -0.26, 0.24);
  }
  for (const d of [-0.25, -0.13, -0.01, 0.11]) put('iron', -0.86, 0.86, 0.42, 0.455, d, d + 0.09);
  for (const h of [0.52, 0.64, 0.76, 0.87]) put('iron', -0.86, 0.86, h, h + 0.07, 0.2, 0.235);
}

/** Street lantern on a slim black post with a white stripe winding up it. */
function lamp(b: B, x: number, z: number): void {
  b.add('iron', new THREE.CylinderGeometry(0.05, 0.075, 3.5, 8), x, 1.75, z);
  const stripe: number[] = [], turns = 9, n = 72;
  for (let i = 0; i < n; i++) {
    const pt = (k: number, lift: number) => {
      const y = 0.6 + (k / n) * 2.75 + lift, a = (k / n) * turns * Math.PI * 2, r = 0.08 - y * 0.0072;
      return [Math.cos(a) * r, y, Math.sin(a) * r] as const;
    };
    const [A, B, C, D] = [pt(i, 0), pt(i + 1, 0), pt(i + 1, 0.07), pt(i, 0.07)];
    for (const v of [A, C, B, A, D, C]) stripe.push(...v);
  }
  const band = new THREE.BufferGeometry();
  band.setAttribute('position', new THREE.Float32BufferAttribute(stripe, 3));
  band.computeVertexNormals();
  b.add('line', band, x, 0, z);
  b.add('iron', new THREE.CylinderGeometry(0.1, 0.15, 0.55, 8), x, 0.27, z);
  b.add('iron', new THREE.CylinderGeometry(0.17, 0.08, 0.12, 6), x, 3.55, z);
  b.add('lampGlass', new THREE.CylinderGeometry(0.2, 0.13, 0.42, 6), x, 3.82, z);
  b.add('iron', new THREE.ConeGeometry(0.27, 0.24, 6), x, 4.14, z);
}

/** Eight cream posts under a ribbed turquoise roof with a small raised cap, and a bench all the way round inside. */
function gazebo(b: B, x: number, z: number): void {
  const R = 2.5, at = (i: number, r = R) => [x + Math.cos((i + 0.5) * Math.PI / 4) * r, z + Math.sin((i + 0.5) * Math.PI / 4) * r] as const;
  const bar = (mat: Mat, i: number, y0: number, y1: number, t: number, f0 = 0, f1 = 1) => {
    const [ax, az] = at(i), [cx, cz] = at(i + 1), len = Math.hypot(cx - ax, cz - az);
    const g = new THREE.BoxGeometry(len * (f1 - f0), y1 - y0, t).rotateY(-Math.atan2(cz - az, cx - ax));
    b.add(mat, g, ax + (cx - ax) * (f0 + f1) / 2, (y0 + y1) / 2, az + (cz - az) * (f0 + f1) / 2);
  };
  const turn = Math.PI / 8;
  b.add('brick', new THREE.CylinderGeometry(3.7, 3.7, 0.14, 8).rotateY(turn), x, 0, z);
  b.add('pink', new THREE.CylinderGeometry(3.45, 3.45, 0.16, 8).rotateY(turn), x, 0, z);
  for (let i = 0; i < 8; i++) {
    const [px, pz] = at(i);
    b.box('butter', px - 0.07, px + 0.07, 0, 2.9, pz - 0.07, pz + 0.07);
    // A row of diamonds under the eaves.
    bar('butter', i, 2.3, 2.38, 0.07);
    bar('butter', i, 2.82, 2.94, 0.09);
    const [qx, qz] = at(i + 1), point = (f: number, y: number) => [px + (qx - px) * f, y, pz + (qz - pz) * f] as const;
    for (let k = 0; k < 4; k++) {
      const [l, m, r] = [k / 4 + 0.02, (k + 0.5) / 4, (k + 1) / 4 - 0.02];
      for (const [p, q] of [[l, m], [m, r]] as const) {
        b.bar('butter', point(p, 2.6), point(q, p === l ? 2.82 : 2.6), 0.016, 4);
        b.bar('butter', point(p, p === l ? 2.6 : 2.38), point(q, p === l ? 2.38 : 2.6), 0.016, 4);
      }
      b.bar('butter', point(m, 2.82), point(r, 2.6), 0.016, 4);
    }
    // Two sides, opposite each other, are open to walk in.
    if (i % 4 === 1) continue;
    bar('butter', i, 0.86, 0.94, 0.08);
    bar('butter', i, 0.14, 0.2, 0.05);
    for (let k = 1; k < 12; k++) bar('butter', i, 0.2, 0.86, 0.03, k / 12 - 0.014, k / 12 + 0.014);
    const [sx, sz] = at(i, R - 0.32), [ex, ez] = at(i + 1, R - 0.32), len = Math.hypot(ex - sx, ez - sz);
    b.add('butter', new THREE.BoxGeometry(len, 0.06, 0.42).rotateY(-Math.atan2(ez - sz, ex - sx)), (sx + ex) / 2, 0.45, (sz + ez) / 2);
  }
  b.add('roofGreen', new THREE.CylinderGeometry(0.6, 3.2, 1.05, 8).rotateY(turn), x, 3.47, z);
  for (let i = 0; i < 8; i++) {
    const [ax, az] = at(i, 3.2), [cx, cz] = at(i, 0.6);
    b.bar('roofGreen', [ax, 2.97, az], [cx, 4.02, cz], 0.05);
    const [kx, kz] = at(i, 0.42);
    b.bar('butter', [kx, 3.95, kz], [kx, 4.4, kz], 0.04);
  }
  b.add('butter', new THREE.CylinderGeometry(3.22, 3.22, 0.08, 8).rotateY(turn), x, 2.95, z);
  b.add('roofGreen', new THREE.ConeGeometry(1, 0.36, 8).rotateY(turn), x, 4.56, z);
}

/** A short trunk under a head of arching leaves. */
function palm(b: B, x: number, z: number, seed: number): void {
  const rnd = seeded(seed), pos: number[] = [], uv: number[] = [];
  b.add('bark', new THREE.CylinderGeometry(0.15, 0.22, 0.95, 9), x, 0.47, z);
  const count = 34, steps = 6;
  for (let i = 0; i < count; i++) {
    const t0 = i / count, a = i * 2.4 + rnd() * 0.3, reach = 1.75 - 0.75 * t0, half = 0.27;
    const at = (t: number) => [Math.sin(t * (1.45 - t0 * 0.6)) * reach, 0.95 + t * (0.5 + 1.7 * t0) - t * t * (1.25 - 0.35 * t0)] as const;
    for (let k = 0; k < steps; k++) for (const s of [-1, 1]) {
      const corner = (t: number, edge: number) => {
        const [r, y] = at(t);
        return [Math.cos(a) * r - Math.sin(a) * half * s * edge, y - edge * 0.1, Math.sin(a) * r + Math.cos(a) * half * s * edge, 0.5 + 0.5 * s * edge, t] as const;
      };
      const [A, B, C, D] = [corner(k / steps, 0), corner((k + 1) / steps, 0), corner((k + 1) / steps, 1), corner(k / steps, 1)];
      for (const v of [A, B, C, A, C, D]) {
        pos.push(v[0], v[1], v[2]);
        uv.push(v[3], v[4]);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 0.95 : 0.2)), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  b.add('palm', g, x, 0, z);
}

/** Dark green eight-sided picnic table with four benches fixed to it. */
function table(b: B, x: number, z: number, turn: number): void {
  b.add('green', new THREE.CylinderGeometry(0.68, 0.68, 0.05, 8), x, 0.74, z);
  for (let i = 0; i < 4; i++) {
    const a = turn + (i * Math.PI) / 2, [dx, dz] = [Math.sin(a), Math.cos(a)];
    b.add('green', new THREE.BoxGeometry(0.95, 0.05, 0.27).translate(0, 0, 0.98).rotateY(a), x, 0.44, z);
    b.bar('green', [x + dx * 0.3, 0.7, z + dz * 0.3], [x + dx * 0.62, 0, z + dz * 0.62], 0.025, 4);
    b.bar('green', [x + dx * 0.45, 0.34, z + dz * 0.45], [x + dx * 0.98, 0.42, z + dz * 0.98], 0.025, 4);
  }
}

export function props(b: B): void {
  /** Places something on the ground at a point, whatever level that is. */
  const on = (x: number, z: number, put: () => void) => {
    b.base = groundAt(x, z);
    put();
    b.base = 0;
  };
  for (const n of BENCHES) on(n.x, n.z, () => bench(b, n.x, n.z, n.look));
  for (const [x, z] of LAMPS) on(x, z, () => lamp(b, x, z));
  for (const [x, z] of FLOODLIGHTS) {
    b.add('metal', new THREE.CylinderGeometry(0.06, 0.1, 8, 10), x, 4, z);
    b.box('metal', x - 0.7, x + 0.7, 7.9, 8, z - 0.05, z + 0.05);
    for (const dx of [-0.65, 0.3]) b.box('line', x + dx, x + dx + 0.35, 7.72, 7.92, z - 0.12, z + 0.12);
  }
  for (const g of GAZEBOS) gazebo(b, g.x, g.z);
  PALMS.forEach(([x, z], i) => on(x, z, () => palm(b, x, z, 40 + i)));
  TABLES.forEach(([x, z], i) => on(x, z, () => table(b, x, z, (i % 3) * 0.26)));
  BINS.forEach(([x, z], i) => on(x, z, () => {
    const mat: Mat = i % 2 ? 'green' : 'sheetBlue';
    b.add(mat, new THREE.CylinderGeometry(0.27, 0.22, 0.75, 12), x, 0.42, z);
    b.add(mat, new THREE.CylinderGeometry(0.1, 0.32, 0.22, 4), x, 0.92, z);
  }));
  for (const h of HEDGES) b.box('gold', h.x0, h.x1, 0, 0.8, h.z0, h.z1);
  for (const w of LANE_WALL) {
    b.box('concrete', w.x0, w.x1, 0, 0.5, w.z0, w.z1);
    b.box('line', w.x0 - 0.04, w.x1 + 0.04, 0.5, 0.58, w.z0, w.z1);
  }

  // Trunks are painted white with a red band, as on campus, and stand in a small round bed.
  for (const t of TREES) {
    if (t.kind !== 'broad' && t.kind !== 'round') continue;
    const r = (t.kind === 'broad' ? 0.2 : 0.16) * t.scale;
    b.add('line', new THREE.CylinderGeometry(r * 1.17 + 0.012, r * 1.32 + 0.012, 1.15, 9, 1, true), t.x, 0.57, t.z);
    b.add('red', new THREE.CylinderGeometry(r * 1.14 + 0.014, r * 1.17 + 0.014, 0.14, 9, 1, true), t.x, 1.21, t.z);
    b.add('bark', new THREE.CylinderGeometry(0.7, 0.82, 0.05, 14), t.x, 0.02, t.z);
  }

  // The wisdom tree's round platform: dark paving with a red edge, and one step all the way round.
  const { x, z } = WISDOM_TREE, { r, h, stepR, stepH } = WISDOM_BED;
  for (const [rr, y0, y1] of [[stepR, 0, stepH], [r, stepH, h]] as const) {
    b.add('red', new THREE.CylinderGeometry(rr, rr, y1 - y0, 64, 1, true), x, (y0 + y1) / 2, z);
    b.add('red', new THREE.RingGeometry(rr - 0.14, rr, 64).rotateX(-Math.PI / 2), x, y1, z);
    const top = new THREE.CircleGeometry(rr - 0.14, 64).rotateX(-Math.PI / 2), p = top.getAttribute('position'), uv = top.getAttribute('uv');
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i), p.getZ(i));
    b.add('pavers', top, x, y1 - 0.004, z);
  }
  b.box('brick', x - 1.9, x + 1.9, h, h + 0.22, z - 1.9, z + 1.9);
  b.box('bark', x - 1.7, x + 1.7, h, h + 0.225, z - 1.7, z + 1.7);
  b.add('line', new THREE.CylinderGeometry(WISDOM_TREE.trunk * 1.42, WISDOM_TREE.trunk * 1.52, 1.1, 20, 1, true), x, h + 0.55, z);
  b.add('red', new THREE.CylinderGeometry(WISDOM_TREE.trunk * 1.4, WISDOM_TREE.trunk * 1.43, 0.16, 20, 1, true), x, h + 1.17, z);

  // Two brick tiers round a lawn with a conifer in the middle.
  for (const g of RINGS) for (const [r1, r0, top] of [[g.r, g.r - 0.8, 0.36], [g.r - 0.8, g.r - 1.6, 0.18]] as const) {
    b.add('brick', new THREE.CylinderGeometry(r1, r1, top, 56, 1, true), g.x, top / 2, g.z);
    b.add('brick', new THREE.RingGeometry(r0, r1, 56).rotateX(-Math.PI / 2), g.x, top, g.z);
    b.add('brick', new THREE.CylinderGeometry(r0, r0, top, 56, 1, true).scale(-1, 1, 1), g.x, top / 2, g.z);
  }

  // The fountain: three grey bowls in a pool of blue tiles with a brick rim.
  const q = POOL, rim = 0.5;
  b.box('brick', q.x0 - rim, q.x1 + rim, 0, 0.42, q.z0 - rim, q.z0);
  b.box('brick', q.x0 - rim, q.x1 + rim, 0, 0.42, q.z1, q.z1 + rim);
  b.box('brick', q.x0 - rim, q.x0, 0, 0.42, q.z0, q.z1);
  b.box('brick', q.x1, q.x1 + rim, 0, 0.42, q.z0, q.z1);
  b.box('water', q.x0, q.x1, 0, 0.26, q.z0, q.z1);
  b.add('concrete', new THREE.CylinderGeometry(0.14, 0.3, 2.2, 12), FOUNTAIN.x, 1.1, FOUNTAIN.z);
  for (const [y, size] of [[0.85, 1], [1.5, 0.7], [2.1, 0.42]] as const) b.add('concrete', new THREE.CylinderGeometry(size, size * 0.25, 0.26, 20), FOUNTAIN.x, y, FOUNTAIN.z);
}
