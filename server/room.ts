/** The rules of a shared room. Knows nothing about Cloudflare, so it can be tested or hosted anywhere. */
import { MAX_CHAT, MAX_NAME, MAX_PLAYERS, SHIRTS } from '../shared/protocol.ts';
import type { PlayerInfo, Pose, ServerMessage } from '../shared/protocol.ts';
import { BOUNDS, SPAWN, groundAt } from '../shared/world.ts';

/** Moves that arrive within this window go out together as one message. */
const FLUSH_MS = 50;
const CHATS_PER_WINDOW = 5;
const CHAT_WINDOW_MS = 6000;
/** The game sends about 100 messages in this window. Far more than that is someone burning the daily free allowance. */
const FLOOD_WINDOW_MS = 10_000;
const FLOOD_LIMIT = 300;

export interface RoomIO<C> {
  send(conn: C, data: string): void;
  /** Called when a player's details change, so a host that sleeps can restore them. */
  save?(conn: C, player: PlayerInfo): void;
  /** Cuts off a connection that is flooding the room. */
  drop?(conn: C): void;
  later(ms: number, run: () => void): void;
}

const clean = (s: unknown, max: number): string =>
  typeof s === 'string' ? [...s.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, ' ').replace(/\s+/g, ' ').trim()].slice(0, max).join('') : '';

const round = (n: number) => Math.round(n * 1000) / 1000;

function readPose(p: unknown): Pose | null {
  if (!Array.isArray(p) || p.length !== 4 || !p.every((n) => typeof n === 'number' && Number.isFinite(n))) return null;
  const [px, y, pz, yaw] = p as Pose;
  const x = round(Math.min(BOUNDS.x1, Math.max(BOUNDS.x0, px))), z = round(Math.min(BOUNDS.z1, Math.max(BOUNDS.z0, pz)));
  return [
    x,
    round(Math.min(40, Math.max(groundAt(x, z), y))),
    z,
    round(Math.atan2(Math.sin(yaw), Math.cos(yaw))),
  ];
}

export class Room<C> {
  private readonly io: RoomIO<C>;
  private readonly players = new Map<C, PlayerInfo>();
  private readonly chats = new Map<C, number[]>();
  private readonly moved = new Set<C>();
  private readonly traffic = new Map<C, { since: number; count: number }>();
  private flushing = false;

  constructor(io: RoomIO<C>) {
    this.io = io;
  }

  get size(): number {
    return this.players.size;
  }

  /** Puts a player back after the host slept, without telling anyone. */
  restore(conn: C, player: PlayerInfo): void {
    this.players.set(conn, player);
  }

  message(conn: C, raw: string, now: number): void {
    if (this.flooding(conn, now)) {
      this.leave(conn);
      this.io.drop?.(conn);
      return;
    }
    if (raw.length > 2000) return;
    let msg: Record<string, unknown>;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }
    if (typeof msg !== 'object' || msg === null) return;
    const player = this.players.get(conn);
    if (msg.t === 'join' && !player) this.join(conn, msg);
    else if (msg.t === 'move' && player) this.move(conn, player, msg.p);
    else if (msg.t === 'chat' && player) this.chat(conn, player, msg.text, now);
  }

  leave(conn: C): void {
    this.traffic.delete(conn);
    const player = this.players.get(conn);
    if (!player) return;
    this.players.delete(conn);
    this.chats.delete(conn);
    this.moved.delete(conn);
    this.broadcast({ t: 'leave', id: player.id });
  }

  private flooding(conn: C, now: number): boolean {
    let t = this.traffic.get(conn);
    if (!t || now - t.since > FLOOD_WINDOW_MS) this.traffic.set(conn, (t = { since: now, count: 0 }));
    return ++t.count > FLOOD_LIMIT;
  }

  private join(conn: C, msg: Record<string, unknown>): void {
    const name = clean(msg.name, MAX_NAME);
    if (!name) return this.tell(conn, { t: 'refused', reason: 'name' });
    if (this.players.size >= MAX_PLAYERS) return this.tell(conn, { t: 'refused', reason: 'full' });

    const taken = new Set([...this.players.values()].map((p) => p.id));
    let id: number;
    do id = 1 + Math.floor(Math.random() * 1e6); while (taken.has(id));
    const shirt = Number.isInteger(msg.shirt) && (msg.shirt as number) >= 0 && (msg.shirt as number) < SHIRTS.length ? (msg.shirt as number) : 0;
    const spot = () => (Math.random() - 0.5) * 2 * SPAWN.spread;
    const you: PlayerInfo = { id, name, shirt, pose: [round(SPAWN.x + spot()), 0, round(SPAWN.z + spot()), Math.PI] };

    this.tell(conn, { t: 'welcome', you, players: [...this.players.values()] });
    this.broadcast({ t: 'join', player: you });
    this.players.set(conn, you);
    this.io.save?.(conn, you);
  }

  private move(conn: C, player: PlayerInfo, p: unknown): void {
    const pose = readPose(p);
    if (!pose) return;
    player.pose = pose;
    this.moved.add(conn);
    if (this.flushing) return;
    this.flushing = true;
    this.io.later(FLUSH_MS, () => this.flush());
  }

  private flush(): void {
    this.flushing = false;
    const m: [number, ...Pose][] = [];
    for (const conn of this.moved) {
      const player = this.players.get(conn);
      if (!player) continue;
      m.push([player.id, ...player.pose]);
      this.io.save?.(conn, player);
    }
    this.moved.clear();
    if (m.length) this.broadcast({ t: 'moves', m });
  }

  private chat(conn: C, player: PlayerInfo, raw: unknown, now: number): void {
    const text = clean(raw, MAX_CHAT);
    if (!text) return;
    const recent = (this.chats.get(conn) ?? []).filter((t) => now - t < CHAT_WINDOW_MS);
    if (recent.length >= CHATS_PER_WINDOW) return;
    recent.push(now);
    this.chats.set(conn, recent);
    this.broadcast({ t: 'chat', id: player.id, text });
  }

  private tell(conn: C, msg: ServerMessage): void {
    this.io.send(conn, JSON.stringify(msg));
  }

  private broadcast(msg: ServerMessage): void {
    const data = JSON.stringify(msg);
    for (const conn of this.players.keys()) this.io.send(conn, data);
  }
}
