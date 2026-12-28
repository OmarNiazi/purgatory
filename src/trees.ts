/** Trees built from a trunk and many small leaf cards, drawn as instances. */
import * as THREE from 'three';
import { FAR_TREES, TREES, type Tree, type TreeKind } from '../shared/placement.ts';
import { WISDOM_TREE, groundAt, seeded } from '../shared/world.ts';
import { Builder, geometry } from './builder.ts';
import { ONE_NORMAL } from './glsl.ts';
import { buildings } from './horizon-data.ts';
import { landAt } from './land.ts';
import type { Textures } from './textures.ts';

interface Blob { x: number; y: number; z: number; r: number; flat: number }
interface Shape { blobs: Blob[]; cards: number; card: number; trunk: number; limbs: boolean }

const blob = (x: number, y: number, z: number, r: number, flat = 0.8): Blob => ({ x, y, z, r, flat });

const SHAPES: Record<Exclude<TreeKind, 'conifer'>, Shape> = {
  broad: { trunk: 0.2, limbs: true, cards: 210, card: 1.35, blobs: [blob(0, 5.6, 0, 2.3), blob(1.7, 4.7, 0.6, 1.7), blob(-1.5, 4.9, -0.9, 1.8), blob(-0.3, 4.5, 1.7, 1.6), blob(0.5, 6.8, -0.4, 1.5)] },
  round: { trunk: 0.16, limbs: true, cards: 170, card: 1.2, blobs: [blob(0, 4.9, 0, 1.8, 0.95), blob(1.2, 4.1, 0.5, 1.3), blob(-1.2, 4, -0.7, 1.35), blob(0.3, 3.7, -1.3, 1.15), blob(-0.2, 6.1, 0.3, 1.2)] },
  cassia: { trunk: 0.13, limbs: true, cards: 150, card: 1, blobs: [blob(0, 4.9, 0, 1.5), blob(1.5, 4.1, 0.6, 1.2), blob(-1.4, 4.4, -0.7, 1.2), blob(-0.3, 3.8, 1.4, 1.05), blob(0.5, 5.9, -0.5, 1)] },
  bush: { trunk: 0.05, limbs: false, cards: 46, card: 0.6, blobs: [blob(0, 0.55, 0, 0.62, 0.9)] },
  cloud: { trunk: 0.045, limbs: true, cards: 260, card: 0.42, blobs: [blob(0.1, 2.35, 0, 0.72, 0.42), blob(-0.6, 2.2, 0.3, 0.5, 0.42), blob(0.5, 2.2, -0.45, 0.5, 0.42), blob(0.25, 1.35, 0.2, 0.55, 0.42), blob(0, 0.45, 0, 0.75, 0.55), blob(-0.35, 0.4, -0.3, 0.5, 0.6)] },
};
const WISDOM: Shape = {
  trunk: WISDOM_TREE.trunk, limbs: true, cards: 1500, card: 1.9,
  blobs: [
    blob(0, 9.2, 0, 5, 0.62), blob(5.2, 7.6, 1.4, 4, 0.62), blob(-4.6, 7.8, 2.4, 3.9, 0.62), blob(-3.4, 7.4, -4.6, 4, 0.62),
    blob(2.8, 7.8, -5, 4, 0.62), blob(1.6, 7.2, 5.6, 3.9, 0.62), blob(0.6, 11, -0.6, 3.6, 0.6),
  ],
};

function wood(s: Shape): THREE.BufferGeometry {
  const b = new Builder<'bark'>();
  const low = Math.min(...s.blobs.map((c) => c.y - c.r * c.flat));
  const fork = [0, Math.max(0.3, low * (s.trunk > 0.5 ? 0.62 : 0.85)), 0] as const;
  b.bar('bark', [0, -0.1, 0], fork, s.trunk * 1.3, 7, s.trunk * 0.85);
  if (s.limbs) for (const c of s.blobs) b.bar('bark', fork, [c.x * 0.8, c.y, c.z * 0.8], s.trunk * 0.6, 7, s.trunk * 0.16);
  return b.geometries()[0]![1];
}

/** Leaf cards spread over a set of balls. Normals point outwards so the crown is lit as one soft mass. */
function crown(place: (rnd: () => number) => { p: THREE.Vector3; n: THREE.Vector3; size: number; light: number }, count: number, seed: number, flowers = 0): THREE.BufferGeometry {
  const rnd = seeded(seed);
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], col: number[] = [], index: number[] = [];
  const q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    const { p, n, size, light } = place(rnd);
    q.setFromEuler(e.set((rnd() - 0.5) * 2.4, rnd() * Math.PI * 2, (rnd() - 0.5) * 2.4));
    const flower = rnd() < flowers;
    for (const [cx, cy] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]] as const) {
      v.set(cx * size, cy * size, 0).applyQuaternion(q).add(p);
      pos.push(v.x, v.y, v.z);
      nor.push(n.x, n.y, n.z);
      uv.push(cx + 0.5, cy + 0.5);
      if (flower) col.push(2.5 * light, 1.75 * light, 0.12);
      else col.push(light, light, light);
    }
    index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  }
  return geometry({ position: pos, normal: nor, uv, color: col }, index);
}

function leafy(s: Shape, seed: number, flowers = 0): THREE.BufferGeometry {
  const weight = s.blobs.map((c) => c.r * c.r);
  const total = weight.reduce((a, c) => a + c, 0);
  const top = Math.max(...s.blobs.map((c) => c.y + c.r * c.flat)), low = Math.min(...s.blobs.map((c) => c.y - c.r * c.flat));
  return crown((rnd) => {
    let pick = rnd() * total, i = 0;
    while (i < weight.length - 1 && (pick -= weight[i]!) > 0) i++;
    const c = s.blobs[i]!;
    const n = new THREE.Vector3(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1).normalize();
    const depth = 0.55 + 0.45 * Math.sqrt(rnd());
    const p = new THREE.Vector3(c.x + n.x * c.r * depth, c.y + n.y * c.r * c.flat * depth, c.z + n.z * c.r * depth);
    const height = (p.y - low) / (top - low);
    return { p, n: n.clone().setY(n.y * 0.7 + 0.45).normalize(), size: s.card * (0.75 + rnd() * 0.5), light: (0.5 + 0.5 * height) * (0.5 + 0.5 * depth) };
  }, s.cards, seed, flowers);
}

function coniferCrown(): THREE.BufferGeometry {
  return crown((rnd) => {
    const h = Math.pow(rnd(), 1.25), tier = Math.floor(h * 13) / 13;
    const r = (1 - tier) * 2.5 * (0.25 + 0.75 * Math.sqrt(rnd())), a = rnd() * Math.PI * 2;
    const p = new THREE.Vector3(Math.cos(a) * r, 1.3 + tier * 8.8 - r * 0.12, Math.sin(a) * r);
    return { p, n: new THREE.Vector3(Math.cos(a), 0.6, Math.sin(a)).normalize(), size: 1.25 - tier * 0.5, light: 0.5 + 0.4 * (r / 2.5) + 0.15 * tier };
  }, 330, 31);
}

export function buildTrees(t: Textures, time: { value: number }): THREE.Group {
  const group = new THREE.Group();
  const leafMaterial = (map: THREE.Texture) => {
    const m = new THREE.MeshLambertMaterial({ map, vertexColors: true, alphaTest: 0.42, side: THREE.DoubleSide });
    m.onBeforeCompile = (s) => {
      s.uniforms.uTime = time;
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
  float gust = uTime * 1.3 + instanceMatrix[3].x * 0.35 + instanceMatrix[3].z * 0.2;
  transformed.x += (sin(gust + position.y * 0.8) + 0.5 * sin(gust * 2.7 + position.z * 2.0)) * 0.012 * position.y;
  transformed.z += cos(gust * 0.8 + position.x * 1.5) * 0.008 * position.y;
#endif`);
      s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', ONE_NORMAL);
    };
    return m;
  };
  const leaves = leafMaterial(t.leaves), needles = leafMaterial(t.needles);
  const barkMap = t.bark.clone();
  barkMap.repeat.set(3, 3);
  const bark = new THREE.MeshLambertMaterial({ map: barkMap });

  const greens: Record<TreeKind, [string, string]> = {
    broad: ['#5f8339', '#809c4b'], round: ['#567a3a', '#759447'], cassia: ['#86a04a', '#a0b055'], conifer: ['#44694a', '#567d52'], bush: ['#5f873c', '#7a9d49'], cloud: ['#7fa03c', '#93b44c'],
  };
  const place = (list: Tree[], kind: TreeKind, trunk: THREE.BufferGeometry, top: THREE.BufferGeometry, shadows: boolean) => {
    const mine = list.filter((p) => p.kind === kind);
    if (!mine.length) return;
    const parts = [new THREE.InstancedMesh(trunk, bark, mine.length), new THREE.InstancedMesh(top, kind === 'conifer' ? needles : leaves, mine.length)] as const;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color(), c2 = new THREE.Color();
    mine.forEach((p, i) => {
      m.compose(new THREE.Vector3(p.x, (shadows ? groundAt : landAt)(p.x, p.z), p.z), q.setFromAxisAngle(up, p.turn), new THREE.Vector3(p.scale, p.scale, p.scale));
      for (const part of parts) part.setMatrixAt(i, m);
      parts[1].setColorAt(i, c.set(greens[kind][0]).lerp(c2.set(greens[kind][1]), p.tint));
    });
    for (const part of parts) {
      part.castShadow = shadows;
      part.receiveShadow = shadows;
      group.add(part);
    }
  };

  const next = buildings().filter((b) => Math.hypot(b.x - 60, b.z + 50) < 420);
  const outside = FAR_TREES.filter((p) => next.every((b) => Math.hypot(p.x - b.x, p.z - b.z) > Math.max(b.w, b.d) / 2 + 4));
  const seeds = { broad: 11, round: 12, cassia: 13, bush: 14, cloud: 15 };
  for (const kind of ['broad', 'round', 'cassia', 'bush', 'cloud'] as const) {
    const trunk = wood(SHAPES[kind]), top = leafy(SHAPES[kind], seeds[kind], kind === 'cassia' ? 0.45 : 0);
    place(TREES, kind, trunk, top, true);
    place(outside, kind, trunk, leafy({ ...SHAPES[kind], cards: 55, card: SHAPES[kind].card * 1.7 }, seeds[kind]), false);
  }
  const coniferTrunk = new THREE.CylinderGeometry(0.04, 0.2, 9.6, 7, 1, true).translate(0, 4.8, 0);
  place(TREES, 'conifer', coniferTrunk, coniferCrown(), true);
  place([{ kind: 'broad', x: WISDOM_TREE.x, z: WISDOM_TREE.z, scale: 1.12, turn: 0.4, tint: 0.1 }], 'broad', wood(WISDOM), leafy(WISDOM, 99), true);
  return group;
}
