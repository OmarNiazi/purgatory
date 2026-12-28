/** Draws every person with one set of instanced body parts, so 40 players cost the same draw calls as one. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { MAX_PLAYERS, SHIRTS, type PlayerInfo } from '../shared/protocol.ts';

export interface Figure {
  id: number;
  shirt: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** Ground speed in metres per second. */
  speed: number;
  airborne: boolean;
  /** Step cycle in radians, advanced by distance walked. */
  stride: number;
}

export const figureOf = ({ id, shirt, pose: [x, y, z, yaw] }: PlayerInfo): Figure => ({ id, shirt, x, y, z, yaw, speed: 0, airborne: false, stride: 0 });
/** Moves the step cycle on by some metres. Running takes longer steps. */
export function stride(f: Figure, metres: number): void {
  f.stride += metres * (f.speed > 4 ? 2.15 : 2.7);
}

type Tint = 'shirt' | 'skin' | 'hair' | 'trousers' | 'shoe' | 'bag';
interface Part { node: THREE.Object3D; mesh: THREE.InstancedMesh; tint: Tint }

const SKIN = ['#c99770', '#b57f58', '#d9ab85', '#a06b47'];
const HAIR = ['#17120f', '#241a14', '#0f0d0d'];
const TROUSERS = ['#2b3547', '#3d3a36', '#5b5344', '#1f2226'];
const BAGS = ['#23272e', '#3b4a3a', '#4a2f2c'];

/** A cap of hair that sits higher over the face than at the back, with an uneven edge so it does not read as a hat. */
function hair(): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(0.118, 18, 12);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const around = Math.atan2(x, -z), front = Math.max(0, Math.cos(around));
    const edge = -0.075 + 0.115 * Math.pow(front, 0.7) + Math.sin(around * 7) * 0.007;
    const tuck = y < edge ? 0.72 : 1 + 0.05 * Math.sin(x * 95) * Math.sin(z * 80 + 1);
    p.setXYZ(i, x * 0.96 * tuck, Math.max(y, edge - 0.03) * 1.12 * (y > 0.05 ? 1.06 : 1), z * 1.05 * tuck);
  }
  g.computeVertexNormals();
  return g;
}

export class Crowd {
  readonly group = new THREE.Group();
  private readonly parts: Part[] = [];
  private readonly root = new THREE.Object3D();
  private readonly hips = new THREE.Object3D();
  private readonly chest = new THREE.Object3D();
  private readonly head = new THREE.Object3D();
  private readonly arms: { shoulder: THREE.Object3D; elbow: THREE.Object3D }[] = [];
  private readonly legs: { hip: THREE.Object3D; knee: THREE.Object3D; ankle: THREE.Object3D }[] = [];
  private readonly colour = new THREE.Color();

  constructor() {
    const { root, hips, chest, head } = this;
    root.add(hips);
    hips.position.y = 0.93;
    hips.add(chest);
    chest.add(head);
    head.position.y = 0.56;

    const part = (parent: THREE.Object3D, tint: Tint, g: THREE.BufferGeometry, x = 0, y = 0, z = 0, rough = 0.85) => {
      const node = new THREE.Object3D();
      node.position.set(x, y, z);
      parent.add(node);
      const mesh = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: rough }), MAX_PLAYERS + 1);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      this.group.add(mesh);
      this.parts.push({ node, mesh, tint });
    };

    part(hips, 'trousers', new THREE.CapsuleGeometry(0.135, 0.1, 3, 10).rotateZ(Math.PI / 2).scale(1, 0.95, 0.86), 0, -0.02);
    part(chest, 'shirt', new THREE.CapsuleGeometry(0.17, 0.27, 4, 12).scale(1.06, 1, 0.7), 0, 0.23);
    part(chest, 'shirt', new THREE.CapsuleGeometry(0.075, 0.27, 3, 8).rotateZ(Math.PI / 2), 0, 0.42);
    part(chest, 'bag', new RoundedBoxGeometry(0.29, 0.4, 0.15, 2, 0.05), 0, 0.24, 0.19);
    for (const s of [-1, 1]) part(chest, 'bag', new RoundedBoxGeometry(0.045, 0.36, 0.02, 1, 0.008), s * 0.105, 0.3, -0.108);
    part(head, 'skin', new THREE.CylinderGeometry(0.052, 0.06, 0.12, 12), 0, -0.05, 0, 0.7);
    part(head, 'skin', new THREE.SphereGeometry(0.108, 14, 11).scale(0.9, 1.18, 1.02), 0, 0.1, 0, 0.7);
    part(head, 'skin', new THREE.ConeGeometry(0.017, 0.045, 8).rotateX(-0.35), 0, 0.09, -0.112, 0.7);
    part(head, 'hair', hair(), 0, 0.118, 0.008);
    for (const s of [-1, 1]) part(head, 'hair', new THREE.SphereGeometry(0.0125, 6, 5), s * 0.037, 0.115, -0.098, 0.3);

    for (const s of [-1, 1]) {
      const shoulder = new THREE.Object3D(), elbow = new THREE.Object3D();
      shoulder.position.set(s * 0.215, 0.42, 0);
      elbow.position.y = -0.27;
      chest.add(shoulder);
      shoulder.add(elbow);
      this.arms.push({ shoulder, elbow });
      part(shoulder, 'shirt', new THREE.CapsuleGeometry(0.058, 0.2, 3, 8), 0, -0.12);
      part(elbow, 'skin', new THREE.CapsuleGeometry(0.038, 0.2, 2, 8), 0, -0.1, 0, 0.7);
      part(elbow, 'skin', new THREE.SphereGeometry(0.045, 8, 6).scale(0.75, 1.3, 1), 0, -0.26, 0, 0.7);
    }
    for (const s of [-1, 1]) {
      const hip = new THREE.Object3D(), knee = new THREE.Object3D(), ankle = new THREE.Object3D();
      hip.position.set(s * 0.092, -0.04, 0);
      knee.position.y = -0.42;
      ankle.position.y = -0.41;
      hips.add(hip);
      hip.add(knee);
      knee.add(ankle);
      this.legs.push({ hip, knee, ankle });
      part(hip, 'trousers', new THREE.CapsuleGeometry(0.082, 0.32, 3, 9), 0, -0.2);
      part(knee, 'trousers', new THREE.CapsuleGeometry(0.063, 0.32, 3, 9), 0, -0.19);
      part(ankle, 'shoe', new RoundedBoxGeometry(0.1, 0.085, 0.27, 2, 0.035), 0, -0.015, -0.055);
    }
  }

  private pose(f: Figure, time: number): void {
    const move = Math.min(1, f.speed / 2.5), run = Math.min(1, Math.max(0, (f.speed - 3.6) / 2.4));
    const s = Math.sin(f.stride), breathe = Math.sin(time * 1.6 + f.id) * (1 - move);
    this.root.position.set(f.x, f.y, f.z);
    this.root.rotation.y = f.yaw;
    this.hips.position.y = 0.93 - 0.02 * move + Math.abs(Math.cos(f.stride)) * 0.045 * move * (1 + run) - run * 0.03;
    this.hips.rotation.y = s * 0.1 * move;
    this.chest.rotation.set(-0.03 * move - 0.2 * run, -s * 0.2 * move, 0);
    this.chest.position.y = breathe * 0.004;
    this.head.rotation.set(0.03 * move + 0.16 * run, s * 0.1 * move, 0);
    for (const [i, side] of [[0, -1], [1, 1]] as const) {
      const w = i ? s : -s, lift = Math.max(0, Math.cos(f.stride + (i ? 0 : Math.PI)));
      const leg = this.legs[i]!, arm = this.arms[i]!;
      if (f.airborne) {
        leg.hip.rotation.x = i ? 0.55 : -0.15;
        leg.knee.rotation.x = i ? -0.95 : -0.4;
        leg.ankle.rotation.x = 0.25;
        arm.shoulder.rotation.set(i ? -0.5 : 0.35, 0, side * 0.35);
        arm.elbow.rotation.x = 0.5;
        continue;
      }
      leg.hip.rotation.x = w * (0.46 + 0.36 * run) * move + 0.1 * run;
      leg.knee.rotation.x = -(lift * (0.75 + 0.85 * run) + 0.06) * move;
      leg.ankle.rotation.x = -(leg.hip.rotation.x + leg.knee.rotation.x) * 0.55;
      arm.shoulder.rotation.set(-w * (0.42 + 0.5 * run) * move, 0, side * (0.09 + breathe * 0.008));
      arm.elbow.rotation.x = 0.14 + 0.2 * move + 1.15 * run;
    }
    this.root.updateMatrixWorld(true);
  }

  draw(figures: Figure[], time: number): void {
    const count = Math.min(figures.length, MAX_PLAYERS + 1);
    for (let i = 0; i < count; i++) {
      const f = figures[i]!;
      this.pose(f, time);
      const tints: Record<Tint, string> = {
        shirt: (SHIRTS[f.shirt] ?? SHIRTS[0]!).colour, skin: SKIN[f.id % SKIN.length]!, hair: HAIR[f.id % HAIR.length]!,
        trousers: TROUSERS[(f.id >> 2) % TROUSERS.length]!, shoe: f.id % 2 ? '#e4e2dc' : '#2a2623', bag: BAGS[(f.id >> 3) % BAGS.length]!,
      };
      for (const p of this.parts) {
        p.mesh.setMatrixAt(i, p.node.matrixWorld);
        p.mesh.setColorAt(i, this.colour.set(tints[p.tint]));
      }
    }
    for (const { mesh } of this.parts) {
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }
}
