/** Another player. Drawn slightly in the past, so their movement stays smooth between updates. */
import type { PlayerInfo, Pose } from '../shared/protocol.ts';
import type { Figure } from './crowd.ts';

const DELAY = 190;

export class RemotePlayer {
  readonly name: string;
  readonly figure: Figure;
  private readonly track: { at: number; p: Pose }[];

  constructor(info: PlayerInfo, now: number) {
    const [x, y, z, yaw] = info.pose;
    this.name = info.name;
    this.figure = { id: info.id, shirt: info.shirt, x, y, z, yaw, speed: 0, airborne: false, stride: 0 };
    this.track = [{ at: now, p: info.pose }];
  }

  push(p: Pose, now: number): void {
    const last = this.track[this.track.length - 1]!;
    // They were standing still, so start the new movement from now and not from their last update.
    if (now - last.at > 250) this.track.push({ at: now - 100, p: last.p });
    this.track.push({ at: now, p });
    if (this.track.length > 40) this.track.shift();
  }

  update(now: number, dt: number): void {
    const t = now - DELAY;
    while (this.track.length > 2 && this.track[1]!.at <= t) this.track.shift();
    const a = this.track[0]!, b = this.track[1] ?? a;
    const k = b.at > a.at ? Math.min(1, Math.max(0, (t - a.at) / (b.at - a.at))) : 1;
    const f = this.figure;
    const mix = (i: 0 | 1 | 2) => a.p[i] + (b.p[i] - a.p[i]) * k;
    const x = mix(0), y = mix(1), z = mix(2);
    const moved = Math.hypot(x - f.x, z - f.z);
    if (dt > 0) f.speed += (Math.min(9, moved / dt) - f.speed) * (1 - Math.exp(-14 * dt));
    if (f.speed < 0.05) f.speed = 0;
    f.stride += Math.min(moved, 1) * (f.speed > 4 ? 2.15 : 2.7);
    f.airborne = Math.abs(b.p[1] - a.p[1]) > 0.12 && k < 1;
    f.x = x;
    f.y = y;
    f.z = z;
    f.yaw = a.p[3] + Math.atan2(Math.sin(b.p[3] - a.p[3]), Math.cos(b.p[3] - a.p[3])) * k;
  }
}
