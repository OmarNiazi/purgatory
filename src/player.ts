/** Your own player: keyboard and mouse input, movement and the camera behind them. */
import * as THREE from 'three';
import { moveBody, rayDistance } from '../shared/collide.ts';
import type { Pose } from '../shared/protocol.ts';
import { BOUNDS, SOLIDS, groundAt } from '../shared/world.ts';
import type { Figure } from './crowd.ts';

const WALK = 3.1, RUN = 6.4, JUMP = 5.6, STEP = 1 / 60;
const KEYS: Record<string, [number, number]> = {
  KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0],
};

export class LocalPlayer {
  readonly figure: Figure;
  /** Where the camera looks. The player turns to face the way they walk. */
  private look: number;
  private pitch = -0.12;
  private zoom = 4.6;
  private boom = 4.6;
  private readonly pos: THREE.Vector3;
  private readonly vel = new THREE.Vector3();
  private readonly held = new Set<string>();
  private eyeY: number;
  private grounded = true;
  private spare = 0;
  private jump = false;
  private dragging = false;
  private readonly canvas: HTMLCanvasElement;
  private readonly off = new AbortController();

  constructor(id: number, shirt: number, pose: Pose, canvas: HTMLCanvasElement) {
    const [x, y, z, yaw] = pose;
    this.figure = { id, shirt, x, y, z, yaw, speed: 0, airborne: false, stride: 0 };
    this.pos = new THREE.Vector3(x, y, z);
    this.look = yaw;
    this.eyeY = y;
    this.canvas = canvas;
    this.listen();
  }

  private listen(): void {
    const o = { signal: this.off.signal };
    const typing = () => document.activeElement instanceof HTMLInputElement;
    addEventListener('keydown', (e) => {
      if (typing() || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === 'Space') {
        if (!e.repeat) this.jump = true;
        e.preventDefault();
      } else if (KEYS[e.code] || e.code.startsWith('Shift')) {
        this.held.add(e.code);
        e.preventDefault();
      }
    }, o);
    addEventListener('keyup', (e) => void this.held.delete(e.code), o);
    addEventListener('blur', () => this.release(), o);
    this.canvas.addEventListener('pointerdown', () => {
      (document.activeElement as HTMLElement | null)?.blur();
      this.dragging = true;
      // Some browsers refuse to lock the mouse; dragging still turns the camera then.
      Promise.resolve(this.canvas.requestPointerLock?.()).catch(() => {});
    }, o);
    addEventListener('pointerup', () => (this.dragging = false), o);
    addEventListener('mousemove', (e) => {
      if (document.pointerLockElement !== this.canvas && !this.dragging) return;
      this.look -= e.movementX * 0.0024;
      this.pitch = Math.max(-1.25, Math.min(0.75, this.pitch - e.movementY * 0.0021));
    }, o);
    this.canvas.addEventListener('wheel', (e) => {
      this.zoom = Math.max(1.8, Math.min(11, this.zoom * Math.exp(e.deltaY * 0.001)));
      e.preventDefault();
    }, { ...o, passive: false });
  }

  /** Lets go of every key, for example when the chat box opens. */
  release(): void {
    this.held.clear();
    this.dragging = false;
  }

  dispose(): void {
    this.off.abort();
  }

  get pose(): Pose {
    const r = (n: number) => Math.round(n * 100) / 100;
    return [r(this.pos.x), r(this.pos.y), r(this.pos.z), r(this.figure.yaw)];
  }

  update(dt: number): void {
    let side = 0, ahead = 0;
    for (const code of this.held) {
      const k = KEYS[code];
      if (k) {
        side += k[0];
        ahead += k[1];
      }
    }
    const len = Math.hypot(side, ahead);
    const running = this.held.has('ShiftLeft') || this.held.has('ShiftRight');
    const speed = len ? (running ? RUN : WALK) : 0;
    const sin = Math.sin(this.look), cos = Math.cos(this.look);
    const wx = len ? ((-sin * ahead + cos * side) / len) * speed : 0;
    const wz = len ? ((-cos * ahead - sin * side) / len) * speed : 0;

    const f = this.figure;
    this.spare = Math.min(this.spare + dt, 0.1);
    while (this.spare >= STEP) {
      this.spare -= STEP;
      const grip = 1 - Math.exp(-(this.grounded ? 13 : 3) * STEP);
      this.vel.x += (wx - this.vel.x) * grip;
      this.vel.z += (wz - this.vel.z) * grip;
      if (this.jump && this.grounded) this.vel.y = JUMP;
      this.jump = false;
      const px = this.pos.x, pz = this.pos.z;
      this.grounded = moveBody(this.pos, this.vel, STEP, this.grounded, SOLIDS, BOUNDS);
      const moved = Math.hypot(this.pos.x - px, this.pos.z - pz);
      f.speed += (moved / STEP - f.speed) * 0.25;
      f.stride += moved * (f.speed > 4 ? 2.15 : 2.7);
    }
    if (len) {
      const want = Math.atan2(-wx, -wz);
      f.yaw += Math.atan2(Math.sin(want - f.yaw), Math.cos(want - f.yaw)) * (1 - Math.exp(-12 * dt));
    }
    f.x = this.pos.x;
    f.y = this.pos.y;
    f.z = this.pos.z;
    f.airborne = !this.grounded;
  }

  aim(camera: THREE.PerspectiveCamera, dt: number): void {
    this.eyeY += (this.pos.y - this.eyeY) * (1 - Math.exp(-14 * dt));
    const eye = { x: this.pos.x, y: this.eyeY + 1.52, z: this.pos.z };
    const cp = Math.cos(this.pitch);
    const back = { x: Math.sin(this.look) * cp, y: -Math.sin(this.pitch), z: Math.cos(this.look) * cp };
    let room = rayDistance(eye, back, this.zoom + 0.3, SOLIDS.boxes) - 0.3;
    // Stop before the ground too, which can be a bank or a wall behind the player.
    for (let t = 0.4; t < room; t += 0.2) if (eye.y + back.y * t < groundAt(eye.x + back.x * t, eye.z + back.z * t) + 0.25) room = t - 0.2;
    room = Math.max(0.5, room);
    // Pull in at once when something is in the way, and ease back out.
    this.boom = room < this.boom ? room : this.boom + (room - this.boom) * (1 - Math.exp(-6 * dt));
    camera.position.set(eye.x + back.x * this.boom, eye.y + back.y * this.boom, eye.z + back.z * this.boom);
    camera.lookAt(eye.x, eye.y + 0.12, eye.z);
  }
}
