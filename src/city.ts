/** The city around the campus. Every building is one box drawn many times, with its windows worked out in the shader, so
 *  they blur into a plain wall with distance by themselves. Trees are flat pictures that turn to face the viewer. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BOUNDS, seeded } from '../shared/world.ts';
import { Builder } from './builder.ts';
import { CENTRE, CRANE, LAND, LANDMARKS, LOOK, MOSQUES, POWER_LINES, RAILWAY, ROADS, X_BEARING, atBearing, bearingOf, buildings, landUse, placeOf } from './horizon-data.ts';
import type { Building } from './horizon-data.ts';
import { CAMPUS, farMaterial, landAt } from './land.ts';

type Rgb = readonly [number, number, number];
const rgb = (hex: string): Rgb => {
  const c = new THREE.Color(hex);
  return [c.r, c.g, c.b];
};
const palette = (...hex: string[]) => hex.map(rgb);
/** Wall colours by look. Rawalpindi has its own, warmer and more brick. */
const WALLS: Record<number, Rgb[]> = {
  [LOOK.house]: palette('#e6e0d2', '#d9cfba', '#cfc6b6', '#efeae0', '#c9b79a', '#b9aa95', '#dcd6cc', '#c2a88c'),
  [LOOK.flats]: palette('#dcbfa6', '#e3cdb2', '#d3b094', '#dccbb4'),
  [LOOK.glass]: palette('#5b7f96', '#6b8a9c', '#4f6f86'),
  [LOOK.institute]: palette('#e2dccd', '#d6cbb4', '#cbbfa8', '#e9e5da', '#c7b497'),
  [LOOK.brick]: palette('#a86a50', '#b0745a', '#9f614a'),
  [LOOK.shed]: palette('#dfe2e2', '#cfd3d3', '#e6e4dc', '#b9c3c8', '#a9b7a5'),
  [LOOK.hut]: palette('#a98a68', '#b89a78', '#9a7b60', '#c1ad92'),
  [LOOK.frame]: palette('#9d9a94'),
};
const PINDI = palette('#c9b08c', '#b98f6c', '#d6c4a3', '#a87a5c', '#cbbba2', '#b7a387', '#dccfb6', '#c09a72');
const TANKS = palette('#2f5f9c', '#e9e9e6', '#2b2c2e', '#dfe4e6');
const CARS = palette('#eceae4', '#d7d9da', '#22252a', '#8f959b', '#7d2a26', '#eceae4');

interface Thing extends Building { y: number; colour: Rgb; plainHeight?: boolean }
const isPindi = (x: number, z: number) => {
  const b = bearingOf(x, z);
  return b > 95 && b < 215 && Math.hypot(x - CENTRE.x, z - CENTRE.z) > 2900;
};

function boxes(): Thing[] {
  const rnd = seeded(4242), out: Thing[] = [];
  const pick = <T>(list: readonly T[]) => list[Math.floor(rnd() * list.length)]!;
  const stand = (b: Building, colour: Rgb): Thing => ({ ...b, y: landAt(b.x, b.z), colour });
  const known = buildings();

  // Further out than the map tables go: the sectors by the hills, and the old city of Rawalpindi.
  for (let i = 0; i < 9000 && known.length < 6500; i++) {
    const b = rnd() * 360, d = 4500 + rnd() * rnd() * 4500, [x, z] = atBearing(b, d), use = landUse(x, z), old = b > 95 && b < 212;
    if (use !== LAND.houses && use !== LAND.town && !(old && use === LAND.scrub)) continue;
    const town = use === LAND.town && !old;
    known.push({ x, z, w: town ? 24 + rnd() * 16 : 12 + rnd() * 10, d: 15, h: old ? pick([7, 7.5, 10.5, 11, 14, 17]) : town ? pick([11, 14, 18, 25]) : pick([7.5, 8, 11]), turn: old ? rnd() * 3 : 0, look: town ? LOOK.institute : LOOK.house });
  }
  for (const b of known) {
    const pindi = isPindi(b.x, b.z), wall = pick(pindi && b.look !== LOOK.shed ? PINDI : WALLS[b.look]!), body = stand(b, wall), d = Math.hypot(b.x - CENTRE.x, b.z - CENTRE.z);
    out.push(body);
    // On top: the little room over the stairs, and a water tank. No roof here is without them.
    if (b.look === LOOK.shed || b.look === LOOK.hut || b.look === LOOK.frame || d > 2700 || b.w < 7) continue;
    const c = Math.cos(b.turn), s = Math.sin(b.turn);
    const on = (u: number, v: number, w: number, dd: number, h: number, colour: Rgb): void => {
      out.push({ x: b.x + u * c + v * s, z: b.z - u * s + v * c, y: body.y + b.h, w, d: dd, h, turn: b.turn, look: LOOK.roofTop, colour });
    };
    const big = b.look !== LOOK.house, u = (rnd() - 0.5) * b.w * 0.6;
    on(u, (rnd() - 0.5) * b.d * 0.5, big ? Math.min(9, b.w * 0.3) : 3.6, big ? 5 : 3, 2.7, wall);
    on(u + (rnd() < 0.5 ? 3.4 : -3.4), (rnd() - 0.5) * b.d * 0.4, 1.5, 1.5, 1.7, pick(TANKS));
  }
  for (const l of LANDMARKS) {
    if (l.kind !== 'glass' && l.kind !== 'tower' && l.kind !== 'flats') continue;
    const [x, z] = placeOf(l.lat, l.lon);
    // A box turned by t has its long side at bearing X_BEARING - t.
    out.push(stand({ x, z, w: l.w, d: l.d, h: l.h, turn: ((X_BEARING - l.along) * Math.PI) / 180, look: l.kind === 'glass' ? LOOK.glass : l.kind === 'flats' ? LOOK.flats : LOOK.institute }, pick(WALLS[l.kind === 'glass' ? LOOK.glass : l.kind === 'flats' ? LOOK.flats : LOOK.institute]!)));
  }
  // Cars waiting outside the gates and along the road, as in the photos.
  for (let i = 0; i < 46; i++) {
    const row = i % 2, x = (i < 30 ? 92 : -92) + (i % 23) * 5.6 + rnd() * 1.2, z = row ? -180.5 : -154.2, colour = pick(CARS);
    if (rnd() < 0.2 || (x > -12 && x < 3) || (x > 64 && x < 80)) continue;
    const y = row ? landAt(x, z) : 0, turn = row ? Math.PI / 2 + (rnd() - 0.5) * 0.2 : 0;
    out.push({ x, z, y: y + 0.25, w: 4.1, d: 1.7, h: 0.75, turn, look: LOOK.plain, colour }, { x, z, y: y + 0.95, w: 2.2, d: 1.5, h: 0.55, turn, look: LOOK.plain, colour: [0.03, 0.035, 0.04] });
  }
  return out;
}

/** Fills one instanced attribute per list, in order of how big each thing looks from the lawn, biggest first. */
function instanced(shape: THREE.BufferGeometry, order: number[], fill: Record<string, (i: number, rank: number) => readonly number[]>): THREE.InstancedBufferGeometry {
  const g = new THREE.InstancedBufferGeometry();
  g.index = shape.index;
  for (const [name, a] of Object.entries(shape.attributes)) g.setAttribute(name, a);
  for (const [name, of] of Object.entries(fill)) {
    const size = of(order[0]!, 0).length, data = new Float32Array(order.length * size);
    order.forEach((i, k) => data.set(of(i, k / order.length), k * size));
    g.setAttribute(name, new THREE.InstancedBufferAttribute(data, size));
  }
  g.instanceCount = order.length;
  return g;
}
/** Shrinks what the current detail level leaves out. */
const SHOWN = 'clamp((uDetail - rank) * 12.0 + 1.0, 0.0, 1.0)';

function buildingMesh(): THREE.Mesh<THREE.InstancedBufferGeometry> {
  const all = boxes();
  const size = (b: Thing) => (Math.max(b.w, b.d) * b.h) / ((b.x - CENTRE.x) ** 2 + (b.z - CENTRE.z) ** 2);
  const order = all.map((_, i) => i).sort((a, b) => size(all[b]!) - size(all[a]!));
  // A box standing on y = 0, without its underside.
  const cube = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  cube.setIndex([...cube.index!.array].filter((_, i) => Math.floor(i / 6) !== 3));
  const g = instanced(cube, order, {
    aAt: (i) => [all[i]!.x, all[i]!.y, all[i]!.z, all[i]!.turn],
    aSize: (i, rank) => [all[i]!.w, all[i]!.h, all[i]!.d, rank],
    aLook: (i) => [...all[i]!.colour, all[i]!.look],
  });
  const mesh = new THREE.Mesh(g, farMaterial({
    before: `attribute vec4 aAt; attribute vec4 aSize; attribute vec4 aLook;
varying vec4 vLook; varying vec3 vWall; varying vec2 vSeed;`,
    vertex: `  float rank = aSize.w;
  vec3 size = aSize.xyz * ${SHOWN}, p = position * size;
  // Walls go into the ground, so nothing floats on a slope.
  if (position.y < 0.5 && aLook.a < 7.5) p.y = -5.0;
  float c = cos(aAt.w), s = sin(aAt.w);
  vec3 at = aAt.xyz + vec3(p.x * c + p.z * s, p.y, p.z * c - p.x * s);
  vec3 n = vec3(normal.x * c + normal.z * s, normal.y, normal.z * c - normal.x * s);
  vWall = vec3(abs(normal.x) > 0.5 ? p.z + size.z * 0.5 : p.x + size.x * 0.5, p.y, normal.y);
  vLook = aLook; vSeed = vec2(fract(aAt.x * 0.137 + aAt.z * 0.071), size.y);
  vLight = lightOn(n);
  fadeInto(at);
  gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);`,
    helpers: `varying vec4 vLook; varying vec3 vWall; varying vec2 vSeed;
/** 1 between a and b, with edges one pixel wide. */
float span(float x, float a, float b, float w) { return clamp((x - a) / w + 0.5, 0.0, 1.0) * clamp((b - x) / w + 0.5, 0.0, 1.0); }`,
    fragment: `  c = vLook.rgb;
  int look = int(vLook.a + 0.5);
  if (vWall.z > 0.5) {
    c = look == 5 || look > 7 ? c : mix(c, vec3(0.42, 0.40, 0.36), 0.55);
  } else if (look < 5 || look == 7) {
    vec2 bay = look == 2 ? vec2(1.7, 3.6) : look == 1 ? vec2(4.2, 3.3) : look == 0 ? vec2(4.4, 3.5) : vec2(3.2, 3.5);
    vec2 open = look == 2 ? vec2(0.44, 0.40) : look == 7 ? vec2(0.42, 0.40) : look == 0 ? vec2(0.24, 0.22) : vec2(0.24 + 0.26 * step(0.55, vSeed.x), 0.19 + 0.07 * fract(vSeed.x * 7.0));
    vec2 g = vWall.xy / bay + vec2(vSeed.x, 0.0), w = max(fwidth(g), vec2(0.001)), f = fract(g);
    float hole = span(f.x, 0.5 - open.x, 0.5 + open.x, w.x) * span(f.y, 0.56 - open.y, 0.56 + open.y, w.y);
    hole = mix(hole, open.x * open.y * 4.0, smoothstep(0.4, 1.0, max(w.x, w.y)));
    vec3 pane = look == 2 ? c * 0.62 : look == 7 ? vec3(0.05) : vec3(0.055, 0.075, 0.095);
    // Slabs and balconies stand out as paler lines between the floors.
    float slab = span(f.y, 0.0, 0.13, w.y) * (1.0 - smoothstep(0.4, 1.0, w.y));
    c = mix(c, look == 2 ? c * 1.35 : c * 1.12, slab);
    // No windows in the parapet round the roof.
    hole *= step(vWall.y, vSeed.y - 0.7);
    c = mix(c, pane, hole * (look == 0 ? 0.75 : 0.85));
  }
  c *= 0.78 + 0.22 * smoothstep(-0.5, 4.0, vWall.y);`,
  }));
  mesh.renderOrder = 3;
  return mesh;
}

/** Four trees side by side in one picture. Red and green hold which way the leaves face, blue how bright they are. */
function treePicture(): THREE.CanvasTexture {
  const n = 256, canvas = document.createElement('canvas');
  canvas.width = n * 4;
  canvas.height = n;
  const g = canvas.getContext('2d')!, rnd = seeded(91);
  g.clearRect(0, 0, n * 4, n);
  /** Crowns as [across, up, radius across, radius up], all as parts of the square. */
  const kinds: { crowns: [number, number, number, number][]; trunks: number[] }[] = [
    { crowns: [[0.5, 0.6, 0.36, 0.3], [0.32, 0.5, 0.24, 0.2], [0.7, 0.5, 0.25, 0.21], [0.5, 0.78, 0.24, 0.18]], trunks: [0.5] },
    { crowns: [[0.5, 0.45, 0.22, 0.2], [0.46, 0.65, 0.2, 0.18], [0.54, 0.84, 0.14, 0.13], [0.6, 0.58, 0.16, 0.14]], trunks: [0.5] },
    { crowns: [[0.17, 0.42, 0.17, 0.32], [0.4, 0.55, 0.2, 0.38], [0.62, 0.4, 0.19, 0.32], [0.83, 0.5, 0.16, 0.36], [0.5, 0.25, 0.42, 0.22]], trunks: [] },
    { crowns: [[0.2, 0.3, 0.19, 0.24], [0.45, 0.36, 0.2, 0.3], [0.72, 0.28, 0.24, 0.22], [0.5, 0.16, 0.45, 0.15]], trunks: [] },
  ];
  kinds.forEach((kind, k) => {
    g.save();
    g.beginPath();
    g.rect(k * n + 2, 0, n - 4, n);
    g.clip();
    for (const t of kind.trunks) {
      g.fillStyle = 'rgb(128,128,70)';
      g.fillRect((k + t) * n - 4, n * 0.5, 8, n * 0.5);
    }
    for (let i = 0; i < 1500; i++) {
      const [cx, cy, rx, ry] = kind.crowns[Math.floor(rnd() * kind.crowns.length)]!;
      const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 0.94, u = Math.cos(a) * r, v = Math.sin(a) * r;
      const deep = 0.55 + 0.45 * rnd(), size = 3 + rnd() * 6;
      g.fillStyle = `rgb(${Math.round(128 + u * 110)},${Math.round(128 + v * 110)},${Math.round(255 * deep * (0.72 + 0.28 * (cy + v * ry)))})`;
      g.beginPath();
      g.ellipse((k + cx + u * rx) * n, (1 - cy - v * ry) * n, size, size * 0.7, rnd() * 3, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  });
  const t = new THREE.CanvasTexture(canvas);
  t.anisotropy = 4;
  return t;
}

interface Tree { x: number; z: number; y: number; w: number; h: number; kind: number; tint: number }
/** Trees per hectare close by. Fewer are needed further away, where each picture stands for a clump. */
const DENSITY: Record<number, number> = { [LAND.scrub]: 24, [LAND.forest]: 60, [LAND.grass]: 24, [LAND.houses]: 28, [LAND.town]: 14, [LAND.farm]: 12, [LAND.graves]: 13, [LAND.water]: 6 };

function plant(near: Thing[]): Tree[] {
  const rnd = seeded(808), out: Tree[] = [];
  const lines: [number, number, number, number, number][] = [];
  for (const [w, ...p] of [...ROADS, ...RAILWAY.map((r) => [8, ...r])]) for (let i = 0; i < p.length - 2; i += 2) lines.push([p[i]!, p[i + 1]!, p[i + 2]!, p[i + 3]!, w! / 2 + 4]);
  const onRoad = (x: number, z: number) => lines.some(([ax, az, bx, bz, r]) => {
    const dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(ax + dx * t - x, az + dz * t - z) < r;
  });
  const inside = (x: number, z: number) => near.some((b) => Math.hypot(b.x - x, b.z - z) < Math.max(b.w, b.d) / 2 + 2);
  for (let tries = 0; tries < 60000 && out.length < 8000; tries++) {
    // Even over the logarithm of distance, so every ring looks about equally full.
    const d = 150 * Math.pow(44, rnd()), [x, z] = atBearing(rnd() * 360, d);
    if (x > CAMPUS.x0 - 4 && x < CAMPUS.x1 + 4 && z > CAMPUS.z0 - 12 && z < CAMPUS.z1 + 4) continue;
    if (rnd() * 60 > DENSITY[landUse(x, z)]!) continue;
    if (d < 1800 && onRoad(x, z)) continue;
    if (d < 900 && inside(x, z)) continue;
    if (landUse(x, z) === LAND.scrub && d < 1100 && rnd() < 0.5) {
      // Low thorn bushes between the trees.
      out.push({ x, z, y: landAt(x, z), w: 5 + rnd() * 6, h: 1.8 + rnd() * 1.6, kind: 3, tint: 0.2 + rnd() * 0.75 });
      continue;
    }
    const clump = d > 420 && rnd() < Math.min(0.9, d / 1500), wood = landUse(x, z) === LAND.forest, grow = 0.8 + rnd() * 0.5;
    const kind = clump ? (rnd() < 0.5 ? 2 : 3) : rnd() < (wood ? 0.3 : 0.16) ? 1 : 0;
    const h = (kind === 1 ? 11.5 : kind === 0 ? 7.2 : 8.6) * grow, w = (kind === 1 ? 6.5 : kind === 0 ? 7.8 : 21) * grow;
    out.push({ x, z, y: landAt(x, z), w, h, kind, tint: rnd() });
  }
  return out;
}

function treeMesh(near: Thing[]): THREE.Mesh<THREE.InstancedBufferGeometry> {
  const all = plant(near), order = all.map((_, i) => i);
  const g = instanced(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), order, {
    aAt: (i) => [all[i]!.x, all[i]!.y, all[i]!.z, all[i]!.w],
    aKind: (i, rank) => [all[i]!.h, all[i]!.kind, all[i]!.tint, rank],
  });
  const picture = { value: treePicture() };
  const mesh = new THREE.Mesh(g, farMaterial({
    alphaToCoverage: true,
    side: THREE.DoubleSide,
    before: 'attribute vec4 aAt; attribute vec4 aKind; varying vec2 vUv; varying vec3 vTint; varying vec3 vRight; varying vec3 vBack;',
    vertex: `  float rank = aKind.w, grown = ${SHOWN};
  vRight = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0]));
  vBack = cross(vRight, vec3(0.0, 1.0, 0.0));
  vec3 at = aAt.xyz + (vRight * position.x * aAt.w + vec3(0.0, position.y * aKind.x - 0.3, 0.0)) * grown;
  vUv = vec2((uv.x + aKind.y) * 0.25, uv.y);
  // Fewer lush greens on the dry side, towards Rawalpindi.
  float dry = clamp((aAt.z - 100.0) / 900.0, 0.0, 0.45);
  vTint = aKind.z > 0.93 - dry * 0.3 ? vec3(0.33, 0.24, 0.10) : mix(vec3(0.070, 0.135, 0.034), vec3(0.21, 0.30, 0.07), aKind.z * aKind.z);
  vTint = mix(vTint, vec3(0.19, 0.17, 0.07), dry);
  vLight = vec3(1.0);
  fadeInto(at);
  gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);`,
    helpers: `${''}uniform sampler2D uTrees; uniform vec3 uSun; varying vec2 vUv; varying vec3 vTint; varying vec3 vRight; varying vec3 vBack;`,
    fragment: `  vec4 t = texture2D(uTrees, vUv);
  alpha = clamp((t.a - 0.42) / max(fwidth(t.a), 0.02) + 0.5, 0.0, 1.0);
  if (alpha < 0.02) discard;
  vec2 q = (t.rg - 0.5) * 2.2;
  vec3 n = normalize(vRight * q.x + vec3(0.0, q.y + 0.3, 0.0) + vBack * sqrt(max(0.0, 1.0 - dot(q, q))));
  c = vTint * (0.45 + 0.85 * t.b) * (vec3(1.114, 0.856, 0.534) * max(dot(n, uSun), 0.0) * 1.15 + mix(vec3(0.09, 0.09, 0.06), vec3(0.24, 0.29, 0.36), n.y * 0.5 + 0.5));`,
  }));
  mesh.material.uniforms = { ...mesh.material.uniforms, uTrees: picture };
  mesh.renderOrder = 3.1;
  return mesh;
}

type Paint = 'white' | 'cream' | 'green' | 'gold' | 'brick' | 'tank' | 'rust';
const PAINT: Record<Paint, string> = { white: '#f2f0ea', cream: '#ddd2ba', green: '#4d8a6c', gold: '#c9a95a', brick: '#a5623f', tank: '#c8c2b4', rust: '#b06a35' };

/** The landmarks that are not plain boxes: Faisal Mosque, neighbourhood mosques, water tanks and chimneys. */
function monuments(): THREE.Mesh {
  const b = new Builder<Paint>(), rnd = seeded(31);
  const dome = (r: number) => new THREE.SphereGeometry(r, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55);
  const tube = (r0: number, r1: number, h: number, sides = 6) => new THREE.CylinderGeometry(r1, r0, h, sides, 1, true).translate(0, h / 2, 0);
  for (const [x, z, size] of MOSQUES) {
    const y = landAt(x!, z!), s = Math.max(14, size!), tall = 20 + rnd() * 12, top: Paint = rnd() < 0.45 ? 'green' : 'white', r = s * 0.2;
    b.box(rnd() < 0.5 ? 'white' : 'cream', x! - s / 2, x! + s / 2, y - 3, y + 7.5, z! - s / 2, z! + s / 2);
    b.add(top, dome(r), x!, y + 7.5, z!);
    for (const side of rnd() < 0.4 ? [-1, 1] : [1]) {
      const mx = x! + (side * s) / 2;
      b.add('white', tube(1.1, 0.9, tall), mx, y, z! - s / 2);
      b.add('white', tube(1.7, 1.7, 0.9), mx, y + tall * 0.8, z! - s / 2);
      b.add(top, new THREE.ConeGeometry(1.2, 4, 6), mx, y + tall + 2, z! - s / 2);
    }
  }
  for (const l of LANDMARKS) {
    const [x, z] = placeOf(l.lat, l.lon), y = landAt(x, z);
    if (l.kind === 'mosque') {
      // A tent of four folded roofs between four thin minarets. They are drawn 8 m thick: at 3 m they would vanish.
      const r = l.w * 0.72, turn = ((X_BEARING - l.along) * Math.PI) / 180;
      b.add('white', new THREE.ConeGeometry(r, 40, 4).rotateY(turn + Math.PI / 4), x, y + 24, z);
      b.add('cream', new THREE.BoxGeometry(l.w * 1.7, 9, l.w * 1.5).rotateY(turn), x, y + 3, z);
      for (let i = 0; i < 4; i++) {
        const a = turn + (i * Math.PI) / 2 + Math.PI / 4, mx = x + Math.sin(a) * r * 1.02, mz = z + Math.cos(a) * r * 1.02;
        b.add('white', tube(4, 4, l.h * 0.78, 4), mx, y, mz);
        b.add('white', new THREE.ConeGeometry(4, l.h * 0.22, 4), mx, y + l.h * 0.89, mz);
      }
    } else if (l.kind === 'chimney') b.add('brick', tube(2.6, 1.6, l.h, 8), x, y, z);
    else if (l.kind === 'tank') {
      for (const [dx, dz] of [[-3, -3], [3, -3], [-3, 3], [3, 3]] as const) b.add('tank', tube(0.6, 0.6, l.h * 0.72, 5), x + dx, y, z + dz);
      b.add('tank', tube(l.w * 0.3, l.w / 2, 3, 10), x, y + l.h * 0.68, z);
      b.add('tank', new THREE.CylinderGeometry(l.w / 2, l.w / 2, l.h * 0.22, 10), x, y + l.h * 0.88, z);
    }
  }
  // The rust-coloured tank on legs across the highway, seen in photo C6OvAtJNZVD.
  const [tx, tz] = atBearing(322, 1230), ty = landAt(tx, tz);
  for (const [dx, dz] of [[-4, -3], [4, -3], [-4, 3], [4, 3]] as const) b.box('rust', tx + dx - 0.7, tx + dx + 0.7, ty - 2, ty + 15, tz + dz - 0.7, tz + dz + 0.7);
  b.box('rust', tx - 6, tx + 6, ty + 14, ty + 20, tz - 5, tz + 5);

  const plain = new THREE.MeshBasicMaterial();
  const parts = b.build(Object.fromEntries(Object.keys(PAINT).map((k) => [k, plain])) as unknown as Record<Paint, THREE.Material>).children.map((m) => {
    const g = (m as THREE.Mesh).geometry, c = new THREE.Color(PAINT[m.name as Paint]), n = g.getAttribute('position').count;
    g.deleteAttribute('uv');
    g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => [c.r, c.g, c.b][i % 3]!), 3));
    return g;
  });
  const mesh = new THREE.Mesh(mergeGeometries(parts), farMaterial({
    side: THREE.DoubleSide,
    before: 'attribute vec3 color; varying vec3 vColour;',
    vertex: `  vColour = color; vLight = lightOn(normal);
  fadeInto(position);
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);`,
    helpers: 'varying vec3 vColour;',
    fragment: '  c = vColour;',
  }));
  mesh.renderOrder = 3;
  return mesh;
}

/** Everything thin enough to be drawn as lines: pylons and their wires, radio masts, the crane, the arch and street lights. */
function lines(): THREE.LineSegments {
  const pos: number[] = [], col: number[] = [], strength: number[] = [];
  type P = readonly [number, number, number];
  const line = (a: P, b: P, c: Rgb, alpha = 0.85) => {
    pos.push(...a, ...b);
    col.push(...c, ...c);
    strength.push(alpha, alpha);
  };
  const steel = rgb('#8d9499'), wire = rgb('#4d5257'), red = rgb('#c0392f'), white = rgb('#eeeeea'), yellow = rgb('#e0a92e');
  /** A square lattice tower that narrows towards the top. */
  const lattice = (x: number, y: number, z: number, w: number, h: number, steps: number, colour: (k: number) => Rgb, turn = 0): void => {
    const corner = (k: number, i: number): P => {
      const r = (w / 2) * (1 - 0.82 * (k / steps)) * Math.SQRT2, a = turn + Math.PI / 4 + (i * Math.PI) / 2;
      return [x + Math.cos(a) * r, y + (h * k) / steps, z + Math.sin(a) * r];
    };
    for (let k = 0; k < steps; k++) for (let i = 0; i < 4; i++) {
      line(corner(k, i), corner(k + 1, i), colour(k));
      line(corner(k, i), corner(k + 1, i + 1), colour(k));
      line(corner(k + 1, i), corner(k + 1, i + 1), colour(k));
    }
  };
  for (const p of POWER_LINES) {
    let last: P[] | null = null;
    for (let i = 0; i < p.length; i += 2) {
      const x = p[i]!, z = p[i + 1]!, j = i ? i - 2 : i, dx = p[j + 2]! - p[j]!, dz = p[j + 3]! - p[j + 1]!, len = Math.hypot(dx, dz) || 1;
      if (x > BOUNDS.x0 - 20 && x < BOUNDS.x1 + 20 && z > BOUNDS.z0 - 20 && z < BOUNDS.z1 + 40) continue;
      const y = landAt(x, z), ox = -dz / len, oz = dx / len, ends: P[] = [];
      lattice(x, y, z, 6.4, 31, 7, () => steel, Math.atan2(dz, dx));
      for (const [h, arm] of [[19, 4.6], [23.5, 4], [28, 3.4]] as const) for (const s of [-1, 1]) {
        const end: P = [x + ox * arm * s, y + h, z + oz * arm * s];
        line([x, y + h + 1, z], end, steel);
        line([x, y + h - 0.6, z], end, steel);
        ends.push(end);
      }
      if (last) ends.forEach((e, k) => {
        const f = last![k]!;
        let prev = f;
        for (let t = 1; t <= 6; t++) {
          const u = t / 6, next: P = [f[0] + (e[0] - f[0]) * u, f[1] + (e[1] - f[1]) * u - 26 * u * (1 - u), f[2] + (e[2] - f[2]) * u];
          line(prev, next, wire, 0.12);
          prev = next;
        }
      });
      last = ends;
    }
  }
  for (const l of LANDMARKS) if (l.kind === 'mast') {
    const [x, z] = placeOf(l.lat, l.lon);
    lattice(x, landAt(x, z), z, l.w, l.h, 10, (k) => (Math.floor(k / 2) % 2 ? white : red));
  }
  // The tower crane in G-11.
  const cy = landAt(CRANE.x, CRANE.z), top = cy + CRANE.h + 14;
  lattice(CRANE.x + 24, cy, CRANE.z, 3, CRANE.h + 14, 8, () => yellow);
  for (const o of [0, 1.6]) line([CRANE.x + 38, top + o, CRANE.z], [CRANE.x - 22, top + o, CRANE.z], yellow);
  line([CRANE.x + 24, top + 7, CRANE.z], [CRANE.x - 20, top + 1.6, CRANE.z], yellow);
  // The arched footbridge over Srinagar Highway, seen in photo DbYjwHcDE7G.
  const [ax, az] = atBearing(18.1, 1719), ay = landAt(ax, az), half = 32;
  for (const side of [-1.6, 0, 1.6]) for (let i = 0; i < 12; i++) {
    const at = (k: number): P => {
      const u = (k / 12) * 2 - 1;
      return [ax + side, ay + 5 + 15 * (1 - u * u), az + u * half];
    };
    line(at(i), at(i + 1), yellow);
    if (!side) line(at(i), [at(i)[0], ay + 6, at(i)[2]], yellow);
  }
  // Street lights on the road past the gates.
  for (let x = -92; x < 250; x += 31) {
    const y = landAt(x, -165);
    for (const o of [0, 0.08]) line([x + o, y, -165], [x + o, y + 8.5, -165], steel);
    for (const s of [-2.4, 2.4]) line([x, y + 8.5, -165], [x, y + 8.9, -165 + s], steel);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('strength', new THREE.Float32BufferAttribute(strength, 1));
  const mesh = new THREE.LineSegments(g, farMaterial({
    transparent: true,
    before: 'attribute vec3 color; attribute float strength; varying vec3 vColour; varying float vStrength;',
    vertex: `  vColour = color; vStrength = strength; vLight = vec3(0.75, 0.68, 0.58);
  fadeInto(position);
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);`,
    helpers: 'varying vec3 vColour; varying float vStrength;',
    fragment: '  c = vColour; alpha = vStrength;',
  }));
  mesh.renderOrder = 5;
  return mesh;
}

export function city(): { meshes: THREE.Object3D[]; counted: { mesh: THREE.InstancedBufferGeometry; count: number }[] } {
  const houses = buildingMesh();
  const near = buildings().filter((b) => Math.hypot(b.x - CENTRE.x, b.z - CENTRE.z) < 950) as Thing[];
  const trees = treeMesh(near);
  return {
    meshes: [houses, trees, monuments(), lines()],
    counted: [houses, trees].map((m) => ({ mesh: m.geometry, count: m.geometry.instanceCount })),
  };
}
