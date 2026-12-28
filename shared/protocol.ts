/** Messages between the browser and the room. Everything is JSON except the "ping"/"pong" keepalive. */

/** Position in metres plus the direction the player faces: [x, y, z, yaw]. */
export type Pose = [number, number, number, number];

export interface PlayerInfo {
  id: number;
  name: string;
  /** Index into SHIRTS. */
  shirt: number;
  pose: Pose;
}

export type ClientMessage =
  | { t: 'join'; name: string; shirt: number }
  | { t: 'move'; p: Pose }
  | { t: 'chat'; text: string };

export type ServerMessage =
  | { t: 'welcome'; you: PlayerInfo; players: PlayerInfo[] }
  | { t: 'refused'; reason: 'full' | 'name' }
  | { t: 'join'; player: PlayerInfo }
  | { t: 'leave'; id: number }
  | { t: 'moves'; m: [id: number, ...Pose][] }
  | { t: 'chat'; id: number; text: string };

export const MAX_PLAYERS = 40;
export const MAX_NAME = 20;
export const MAX_CHAT = 160;
/** How often a moving player reports their position, per second. */
export const SEND_HZ = 10;

export const SHIRTS = [
  '#c8453b', '#2f6db5', '#e0a526', '#3f8a55', '#7d4e9e', '#e9e6df', '#2b2f36', '#d9779a',
];
