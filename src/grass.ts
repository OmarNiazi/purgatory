/** Blades of grass around the player. One patch follows the camera, so the cost stays the same everywhere. */
import * as THREE from 'three';
import { GAZEBOS, POOL } from '../shared/placement.ts';
import { BANK, BANK_FOOT, B_LAWN, GARDEN, LAWN, RINGS, ROUND_GARDEN, WISDOM_BED, WISDOM_TREE, seeded } from '../shared/world.ts';
import { ONE_NORMAL } from './glsl.ts';

const PATCH = 34;

export class Grass {
  readonly mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.MeshLambertMaterial>;
  private readonly centre = { value: new THREE.Vector2() };
  private readonly full: number;

  constructor(count: number, time: { value: number }) {
    this.full = count;
    const rnd = seeded(5);
    const pos: number[] = [], tip: number[] = [];
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + rnd(), r = 0.035 * rnd(), lean = 0.02 + rnd() * 0.045, h = 0.05 + rnd() * 0.05, w = 0.008;
      const x = Math.cos(a) * r, z = Math.sin(a) * r, sx = -Math.sin(a) * w, sz = Math.cos(a) * w;
      pos.push(x - sx, 0, z - sz, x + sx, 0, z + sz, x + Math.cos(a) * lean, h, z + Math.sin(a) * lean);
      tip.push(0, 0, 1);
    }
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    g.setAttribute('tip', new THREE.Float32BufferAttribute(tip, 1));
    const seat = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) seat.set([rnd() * PATCH, rnd() * PATCH, rnd() * Math.PI * 2, 0.7 + rnd() * 0.75], i * 4);
    g.setAttribute('seat', new THREE.InstancedBufferAttribute(seat, 4));
    g.instanceCount = count;

    const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
    const areas = [LAWN, GARDEN, ROUND_GARDEN, BANK, B_LAWN].map((a) => new THREE.Vector4(a.x0 + 0.2, a.x1 - 0.2, a.z0 + 0.2, a.z1 - 0.2));
    // No blades on the wisdom tree's platform, the brick rings, the gazebo floors or the fountain's paving.
    const bare = [{ ...WISDOM_TREE, r: WISDOM_BED.stepR }, ...RINGS, ...GAZEBOS.slice(0, 2).map((c) => ({ ...c, r: 3.6 }))]
      .map((c) => `size *= smoothstep(${c.r.toFixed(1)}, ${(c.r + 1.2).toFixed(1)}, distance(at, vec2(${c.x.toFixed(1)}, ${c.z.toFixed(1)})));`).join('\n');
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uTime: time, uCentre: this.centre, uAreas: { value: areas } });
      s.vertexShader = s.vertexShader
        .replace('#include <common>', `#include <common>
uniform float uTime; uniform vec2 uCentre; uniform vec4 uAreas[5];
attribute vec4 seat; attribute float tip;
varying float vTip; varying float vTone;`)
        .replace('#include <begin_vertex>', `
vec2 at = mod(seat.xy - uCentre + ${(PATCH / 2).toFixed(1)}, ${PATCH.toFixed(1)}) - ${(PATCH / 2).toFixed(1)} + uCentre;
float inside = 0.0;
for (int i = 0; i < 5; i++) inside = max(inside, step(uAreas[i].x, at.x) * step(at.x, uAreas[i].y) * step(uAreas[i].z, at.y) * step(at.y, uAreas[i].w));
float away = distance(at, uCentre);
float size = inside * seat.w * (1.0 - smoothstep(${(PATCH * 0.3).toFixed(1)}, ${(PATCH * 0.5).toFixed(1)}, away));
${bare}
size *= 1.0 - step(abs(at.x - ${((POOL.x0 + POOL.x1) / 2).toFixed(1)}), 7.0) * step(abs(at.y - ${((POOL.z0 + POOL.z1) / 2).toFixed(1)}), 6.6);
float cs = cos(seat.z), sn = sin(seat.z);
vec3 transformed = vec3(position.x * cs - position.z * sn, position.y, position.x * sn + position.z * cs) * size;
transformed.x += sin(uTime * 1.7 + at.x * 0.6 + at.y * 0.35) * 0.014 * tip * size;
transformed.xz += at;
transformed.y += step(0.0, at.x) * ${BANK_FOOT.toFixed(2)} * clamp((at.y - ${BANK.z0.toFixed(2)}) / ${(BANK.z1 - BANK.z0).toFixed(2)}, 0.0, 1.0);
vTip = tip; vTone = fract(seat.z * 7.3);`);
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vTip; varying float vTone;')
        .replace('#include <color_fragment>', `vec3 blade = mix(vec3(0.075, 0.125, 0.026), vec3(0.24, 0.32, 0.085), vTip);
diffuseColor.rgb = mix(blade, blade * vec3(1.35, 1.1, 0.7), vTone * 0.7);`)
        .replace('#include <normal_fragment_begin>', ONE_NORMAL);
    };
    this.mesh = new THREE.Mesh(g, m);
    this.mesh.frustumCulled = false;
    this.mesh.receiveShadow = true;
  }

  setDensity(share: number): void {
    this.mesh.geometry.instanceCount = Math.floor(this.full * share);
    this.mesh.visible = share > 0;
  }

  follow(x: number, z: number): void {
    this.centre.value.set(x, z);
  }
}
