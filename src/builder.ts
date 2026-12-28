/** Collects simple shapes and merges them into one mesh per material, so the whole campus costs a few draw calls. */
import * as THREE from 'three';

interface Bucket { pos: number[]; nor: number[]; uv: number[] }

const FACES: [n: [number, number, number], corners: [number, number, number][]][] = [
  [[1, 0, 0], [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]]],
  [[-1, 0, 0], [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]]],
  [[0, 1, 0], [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]]],
  [[0, -1, 0], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]],
  [[0, 0, 1], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]],
  [[0, 0, -1], [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]]],
];

/** A geometry from plain lists of numbers. How many belong to each corner follows from the length of `position`. */
export function geometry(lists: { position: number[]; [name: string]: number[] }, index: number[] | null = null): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry().setIndex(index), corners = lists.position.length / 3;
  for (const [name, list] of Object.entries(lists)) g.setAttribute(name, new THREE.Float32BufferAttribute(list, list.length / corners));
  return g;
}

export class Builder<M extends string> {
  /** Added to the height of everything placed, for things that stand on lower or higher ground. */
  base = 0;
  private readonly buckets = new Map<M, Bucket>();

  private bucket(mat: M): Bucket {
    let b = this.buckets.get(mat);
    if (!b) this.buckets.set(mat, (b = { pos: [], nor: [], uv: [] }));
    return b;
  }

  /** An upright box. The ends can come in either order. Texture coordinates are in metres, so patterns keep their real size. */
  box(mat: M, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): void {
    this.slope(mat, Math.min(x0, x1), Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1), [y1, y1], [y0, y0]);
  }

  /** A box whose top and bottom can tilt along z: each has a height at z0 and a height at z1. */
  slope(mat: M, x0: number, x1: number, z0: number, z1: number, top: readonly [number, number], bottom: readonly [number, number]): void {
    const b = this.bucket(mat);
    for (const [n, corners] of FACES) {
      const v = corners.map(([cx, cy, cz]) => [cx ? x1 : x0, (cy ? top : bottom)[cz]! + this.base, cz ? z1 : z0] as const);
      for (const i of [0, 1, 2, 0, 2, 3]) {
        const [x, y, z] = v[i]!;
        b.pos.push(x, y, z);
        b.nor.push(...n);
        if (n[0]) b.uv.push(z, y);
        else if (n[1]) b.uv.push(x, z);
        else b.uv.push(x, y);
      }
    }
  }

  add(mat: M, geometry: THREE.BufferGeometry, x = 0, y = 0, z = 0): void {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    const b = this.bucket(mat);
    const p = g.getAttribute('position'), n = g.getAttribute('normal'), uv = g.getAttribute('uv');
    for (let i = 0; i < p.count; i++) {
      b.pos.push(p.getX(i) + x, p.getY(i) + y + this.base, p.getZ(i) + z);
      b.nor.push(n.getX(i), n.getY(i), n.getZ(i));
      b.uv.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
    }
  }

  /** A round bar between two points, which can get thinner towards the second. */
  bar(mat: M, from: readonly [number, number, number], to: readonly [number, number, number], r: number, sides = 5, r1 = r): void {
    const a = new THREE.Vector3(...from), d = new THREE.Vector3(...to).sub(a), len = d.length();
    const g = new THREE.CylinderGeometry(r1, r, len, sides, 1, true).translate(0, len / 2, 0);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    this.add(mat, g, ...from);
  }

  /** The merged shapes, one geometry per material. */
  geometries(): [M, THREE.BufferGeometry][] {
    return [...this.buckets].map(([mat, b]) => [mat, geometry({ position: b.pos, normal: b.nor, uv: b.uv })]);
  }

  build(materials: Record<M, THREE.Material>, noShadow: M[] = []): THREE.Group {
    const group = new THREE.Group();
    for (const [name, g] of this.geometries()) {
      const mesh = new THREE.Mesh(g, materials[name]);
      mesh.name = name;
      mesh.castShadow = !noShadow.includes(name);
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      group.add(mesh);
    }
    return group;
  }
}
