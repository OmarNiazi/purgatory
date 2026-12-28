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

export class Builder<M extends string> {
  /** Added to the height of everything placed, for things that stand on lower or higher ground. */
  base = 0;
  private readonly buckets = new Map<M, Bucket>();

  private bucket(mat: M): Bucket {
    let b = this.buckets.get(mat);
    if (!b) this.buckets.set(mat, (b = { pos: [], nor: [], uv: [] }));
    return b;
  }

  /** An upright box. Texture coordinates are in metres, so patterns keep their real size. */
  box(mat: M, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): void {
    this.slope(mat, x0, x1, z0, z1, [y1, y1], [y0, y0]);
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

  /** A round bar between two points. */
  bar(mat: M, from: readonly [number, number, number], to: readonly [number, number, number], r: number, sides = 5): void {
    const a = new THREE.Vector3(...from), d = new THREE.Vector3(...to).sub(a), len = d.length();
    const g = new THREE.CylinderGeometry(r, r, len, sides, 1, true).translate(0, len / 2, 0);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    this.add(mat, g, ...from);
  }

  build(materials: Record<M, THREE.Material>, noShadow: M[] = []): THREE.Group {
    const group = new THREE.Group();
    for (const [name, b] of this.buckets) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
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

/** Builds against a wall that can face any way: u runs along it, v stands out from it. Turn is measured from +z towards +x. */
export class Facade<M extends string> {
  private readonly b: Builder<M>;
  private readonly x: number;
  private readonly z: number;
  private readonly turn: number;

  constructor(b: Builder<M>, x: number, z: number, turn: number) {
    this.b = b;
    this.x = x;
    this.z = z;
    this.turn = turn;
  }

  add(mat: M, g: THREE.BufferGeometry, u = 0, y = 0, v = 0): void {
    this.b.add(mat, g.translate(u, y, v).rotateY(this.turn), this.x, 0, this.z);
  }

  box(mat: M, u0: number, u1: number, y0: number, y1: number, v0: number, v1: number): void {
    const g = new THREE.BoxGeometry(u1 - u0, y1 - y0, v1 - v0).translate((u0 + u1) / 2, (y0 + y1) / 2, (v0 + v1) / 2);
    const p = g.getAttribute('position'), n = g.getAttribute('normal'), uv = g.getAttribute('uv');
    // Texture coordinates in metres, like the Builder's own boxes.
    for (let i = 0; i < p.count; i++) {
      if (Math.abs(n.getX(i)) > 0.5) uv.setXY(i, p.getZ(i), p.getY(i));
      else if (Math.abs(n.getY(i)) > 0.5) uv.setXY(i, p.getX(i), p.getZ(i));
      else uv.setXY(i, p.getX(i), p.getY(i));
    }
    this.add(mat, g);
  }
}
