/** The land outside the campus: the plain with its roads, the Margalla Hills and the hills towards Murree, and how far
 *  things fade into the air. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CENTRE, LAND, MARGALLA, MURREE, PLAIN, RAILWAY, ROADS, atBearing, bearingOf, drop, landUse } from './horizon-data.ts';
import type { Relief } from './horizon-data.ts';
import { AIR, HAZE, SUN } from './sky.ts';

/** The ground drawn by campus.ts. The land outside starts at its edge. */
export const CAMPUS = { x0: -100, x1: 252, z0: -176, z1: 66 };

export const uniforms = { uSun: { value: SUN }, uHaze: { value: HAZE }, uDetail: { value: 1 } };

/**
 * A surface far outside the shadows: lit like the campus, then faded into the air. Dust hangs low, so hilltops
 * stay clearer than the ground in front of them.
 */
export function farMaterial(o: { vertex: string; before?: string; fragment: string; helpers?: string } & THREE.ShaderMaterialParameters): THREE.ShaderMaterial {
  const { vertex, before = '', fragment, helpers = '', ...rest } = o;
  return new THREE.ShaderMaterial({
    uniforms,
    ...rest,
    vertexShader: `${AIR}
uniform float uDetail; varying vec4 vAir; varying vec3 vLight;
vec3 lightOn(vec3 n) {
  return vec3(1.114, 0.856, 0.534) * max(dot(n, uSun), 0.0) + mix(vec3(0.09, 0.09, 0.06), vec3(0.24, 0.29, 0.36), n.y * 0.5 + 0.5);
}
void fadeInto(vec3 at) {
  vec3 v = at - cameraPosition;
  float d = max(length(v), 1.0), high = max(v.y, 1.0) / 300.0;
  float amount = 1.0 - exp(-d / 9500.0 * (1.0 - exp(-high)) / high);
  // A little air looks blue, or brown over Rawalpindi. A lot of it takes the colour of the horizon.
  vec3 thin = mix(vec3(0.21, 0.37, 0.56), vec3(0.52, 0.39, 0.27), dusty(v / d));
  vAir = vec4(mix(thin, airColour(v / d), amount * amount), amount);
}
${before}
void main() {
${vertex}
}`,
    fragmentShader: `varying vec4 vAir; varying vec3 vLight;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
${helpers}
void main() {
  vec3 c; float alpha = 1.0;
${fragment}
  gl_FragColor = vec4(mix(c * vLight, vAir.rgb, vAir.a), alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  });
}

function sample(r: Relief, bearing: number, metres: number): number {
  const rows = r.y.length / r.rings.length, turn = (((bearing - r.from) % 360) + 360) % 360 / r.step;
  const whole = rows * r.step >= 360, i = whole ? Math.floor(turn) : Math.min(Math.floor(turn), rows - 2), t = Math.min(1, turn - i);
  let k = 0;
  while (k < r.rings.length - 2 && r.rings[k + 1]! < metres) k++;
  const u = Math.min(1, Math.max(0, (metres - r.rings[k]!) / (r.rings[k + 1]! - r.rings[k]!)));
  const at = (row: number, ring: number) => r.y[(row % rows) * r.rings.length + ring]!;
  return (at(i, k) * (1 - t) + at(i + 1, k) * t) * (1 - u) + (at(i, k + 1) * (1 - t) + at(i + 1, k + 1) * t) * u;
}

/** Metres from the lawn to the edge of the campus ground along a bearing. */
function edgeAt(bearing: number): number {
  const [x, z] = atBearing(bearing, 1), dx = x - CENTRE.x, dz = z - CENTRE.z;
  const tx = dx > 0 ? (CAMPUS.x1 - CENTRE.x) / dx : dx < 0 ? (CAMPUS.x0 - CENTRE.x) / dx : Infinity;
  const tz = dz > 0 ? (CAMPUS.z1 - CENTRE.z) / dz : dz < 0 ? (CAMPUS.z0 - CENTRE.z) / dz : Infinity;
  return Math.min(tx, tz);
}

const inHills = (bearing: number) => (bearing - MARGALLA.from + 360) % 360 < 119.4;

/** Height of the land outside the campus, where 0 is the lawn. It meets the campus ground at the same level. */
export function landAt(x: number, z: number): number {
  const d = Math.hypot(x - CENTRE.x, z - CENTRE.z), b = bearingOf(x, z);
  if (d > 5000 && inHills(b)) return sample(MARGALLA, b, d) - drop(d);
  const rim = z > 0 && x > -3 && x < 162 ? -2 : -0.1, t = Math.min(1, Math.max(0, (d - edgeAt(b)) / 260)), s = t * t * (3 - 2 * t);
  return rim * (1 - s) + sample(PLAIN, b, Math.max(200, d)) * s;
}

const linear = (hex: string) => new THREE.Color(hex);
const GROUND: Record<number, THREE.Color> = {
  [LAND.scrub]: linear('#7f854a'), [LAND.forest]: linear('#4f632d'), [LAND.grass]: linear('#6c813b'), [LAND.houses]: linear('#8f8a72'),
  [LAND.town]: linear('#97907f'), [LAND.farm]: linear('#a19a5c'), [LAND.graves]: linear('#a39f8c'), [LAND.water]: linear('#6b8286'),
};
/** Next to the walls the land has the colour of the campus' own bare ground, so no edge shows. */
const VERGE = linear('#857b54');
/** The plain dries out towards Rawalpindi. */
const DRY = linear('#a08a58');
const PINE = linear('#3d5530'), ROCK = linear('#8c8560'), FAR_PINE = linear('#53684a');

/**
 * A sheet of land over bearings and rings. Slopes that can never be seen from the campus are left out. Folds are
 * shaded half as deep again as they are, which makes up for the smoothing in the height data.
 */
function sheet(bearings: number[], rings: (row: number) => number[], height: (x: number, z: number, b: number, d: number) => number,
  colour: (x: number, z: number, y: number) => THREE.Color, rough: number, skip: (b: number, d: number) => boolean = () => false): THREE.BufferGeometry {
  const pos: number[] = [], col: number[] = [], grain: number[] = [], index: number[] = [], angle: number[] = [];
  const cols = rings(0).length;
  bearings.forEach((b, row) => {
    let top = -9;
    rings(row).forEach((d) => {
      const [x, z] = atBearing(b, d), y = height(x, z, b, d), c = colour(x, z, y);
      const up = Math.atan2(y - 22, d);
      angle.push(up - top);
      top = Math.max(top, up);
      pos.push(x, y, z);
      col.push(c.r, c.g, c.b);
      grain.push(rough);
    });
  });
  for (let r = 0; r < bearings.length - 1; r++) for (let k = 0; k < cols - 1; k++) {
    const a = r * cols + k, b = a + cols;
    if (skip(bearings[r]!, rings(r)[k]!)) continue;
    if (Math.max(angle[a]!, angle[a + 1]!, angle[b]!, angle[b + 1]!) < -0.002) continue;
    index.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos.map((v, i) => (i % 3 === 1 && rough ? v * 1.5 : v)), 3));
  g.setIndex(index);
  g.computeVertexNormals();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('grain', new THREE.Float32BufferAttribute(grain, 1));
  return g;
}

/** Roads and rails laid over the land as flat ribbons. */
function ribbon(points: number[], width: number, colour: THREE.Color, lift: number): THREE.BufferGeometry {
  const pos: number[] = [], col: number[] = [], index: number[] = [];
  const list: [number, number][] = [];
  for (let i = 0; i < points.length - 2; i += 2) {
    const [ax, az, bx, bz] = points.slice(i, i + 4) as [number, number, number, number], n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 60));
    for (let k = i ? 1 : 0; k <= n; k++) list.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]);
  }
  list.forEach(([x, z], i) => {
    const [px, pz] = list[Math.max(0, i - 1)]!, [nx, nz] = list[Math.min(list.length - 1, i + 1)]!;
    const len = Math.hypot(nx - px, nz - pz) || 1, ox = (-(nz - pz) / len) * (width / 2), oz = ((nx - px) / len) * (width / 2);
    const y = landAt(x, z) + lift + Math.hypot(x, z) / 1500;
    pos.push(x - ox, y, z - oz, x + ox, y, z + oz);
    for (let k = 0; k < 2; k++) col.push(colour.r, colour.g, colour.b);
    if (i) index.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('grain', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3), 1));
  g.setIndex(index);
  return g;
}

export function buildLand(): THREE.Mesh {
  const every = (from: number, to: number, step: number) => Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from + i * step);
  const mix = new THREE.Color();
  /** The land use under a point, softened over its surroundings. */
  const plainColour = (x: number, z: number) => {
    const s = 12 + Math.hypot(x, z) * 0.02;
    mix.setRGB(0, 0, 0);
    for (const [dx, dz] of [[0, 0], [s, s], [-s, s], [s, -s], [-s, -s]] as const) mix.add(GROUND[landUse(x + dx, z + dz)]!);
    const south = Math.max(0, (z - CENTRE.z) / (Math.hypot(x - CENTRE.x, z - CENTRE.z) || 1));
    const out = Math.hypot(x - CENTRE.x, z - CENTRE.z) - edgeAt(bearingOf(x, z));
    return mix.multiplyScalar(0.2).lerp(DRY, 0.55 * south * Math.min(1, Math.hypot(x, z) / 700)).lerp(VERGE, Math.min(1, Math.max(0, 1 - out / 60)));
  };
  const plainRings = [-9, 0.5, 14, 36, 70, 115, 170, 240, 330, 440, 580, 760, 980, 1250, 1600, 2050, 2600, 3300, 4200, 5300, 6800, 9000, 12500, 17000, 21500];
  const round = every(0, 360, 2);
  const plain = sheet(round, (row) => plainRings.map((r) => edgeAt(round[row]! + 0.01) + r),
    (x, z, _b, d) => landAt(x, z) - (d < edgeAt(bearingOf(x, z)) ? 0.5 : 0), plainColour, 0, (b, d) => d > 5600 && inHills(b) && inHills(b + 2));
  const hills = sheet(every(290, 409.5, 0.5), () => MARGALLA.rings, (_x, _z, b, d) => sample(MARGALLA, b, d) - drop(d) - (d < 5100 ? 25 : 0),
    (x, z, y) => {
      const wooded = Math.min(1, Math.max(0, (y - 45) / 70));
      return plainColour(x, z).lerp(PINE, wooded);
    }, 1);
  const murree = sheet(every(MURREE.from, 103, 1), () => MURREE.rings, (_x, _z, b, d) => sample(MURREE, b, d) - drop(d), () => FAR_PINE, 1);
  const parts = [plain, hills, murree];
  for (const [w, ...p] of ROADS) parts.push(ribbon(p, w!, linear('#8b8983'), 0.12));
  for (const p of RAILWAY) parts.push(ribbon(p, 6, linear('#8e8371'), 0.3), ribbon(p, 1.6, linear('#5d5148'), 0.42));

  const mesh = new THREE.Mesh(mergeGeometries(parts), farMaterial({
    side: THREE.DoubleSide,
    before: 'attribute vec3 color; attribute float grain; varying vec3 vColour; varying vec3 vAt; varying float vGrain;',
    vertex: `  vColour = color; vAt = position; vGrain = grain;
  vLight = lightOn(normal);
  fadeInto(position);
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);`,
    helpers: 'varying vec3 vColour; varying vec3 vAt; varying float vGrain;',
    fragment: `  c = vColour;
  if (vGrain > 0.5) {
    // Forest on the slopes, thinning into scrub and pale rock in patches.
    float patches = noise(vAt.xz / 420.0) * 0.55 + noise(vAt.xz / 130.0) * 0.45;
    c = mix(c, vec3(${ROCK.r.toFixed(3)}, ${ROCK.g.toFixed(3)}, ${ROCK.b.toFixed(3)}), smoothstep(0.52, 0.86, patches) * 0.55 * step(60.0, vAt.y));
    c *= 0.72 + 0.56 * noise(vAt.xz / 55.0);
  } else {
    float far = clamp(length(vAt.xz) / 900.0, 0.0, 1.0);
    c *= 1.0 + (noise(vAt.xz * 0.05) - 0.5) * 0.5 + (noise(vAt.xz * 0.35) - 0.5) * 0.35 * (1.0 - far);
  }`,
  }));
  mesh.renderOrder = 3.3;
  return mesh;
}
