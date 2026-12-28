/** Everything beyond the campus walls, all the way round. The land and hills are in land.ts, the buildings and trees in
 *  city.ts, and the tables both are built from in horizon-data.ts. */
import * as THREE from 'three';
import { city } from './city.ts';
import { buildLand, uniforms } from './land.ts';

export class Horizon {
  readonly group = new THREE.Group();
  private want = 1;
  private readonly parts: { mesh: THREE.InstancedBufferGeometry; count: number }[];

  constructor() {
    const { meshes, counted } = city();
    this.parts = counted;
    this.group.add(buildLand(), ...meshes);
    for (const m of this.group.children) {
      m.frustumCulled = false;
      m.matrixAutoUpdate = false;
    }
  }

  /** How much of the city and its trees to draw, from 0 to 1. The smallest go first, and they shrink away rather than vanish. */
  setDetail(k: number): void {
    this.want = k;
  }

  update(dt: number): void {
    const now = uniforms.uDetail.value, next = now + Math.max(-dt, Math.min(dt, this.want - now)) * 0.6;
    if (next === now && this.parts[0]!.mesh.instanceCount <= Math.ceil(this.parts[0]!.count * Math.min(1, now + 0.09))) return;
    uniforms.uDetail.value = Math.abs(next - this.want) < 0.002 ? this.want : next;
    for (const p of this.parts) p.mesh.instanceCount = Math.ceil(p.count * Math.min(1, uniforms.uDetail.value + 0.09));
  }
}
