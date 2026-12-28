import { DurableObject } from 'cloudflare:workers';
import { MAX_PLAYERS } from '../shared/protocol.ts';
import type { PlayerInfo } from '../shared/protocol.ts';
import { Room } from './room.ts';

/**
 * One shared lawn. Cloudflare puts it to sleep while nobody is moving, which costs nothing, so each
 * player's details are stored on their connection and read back when it wakes.
 */
export class LawnRoom extends DurableObject {
  private readonly room = new Room<WebSocket>({
    send: (ws, data) => {
      try {
        ws.send(data);
      } catch {
        // The connection is already closing; its close event removes the player.
      }
    },
    save: (ws, player) => ws.serializeAttachment(player),
    drop: (ws) => ws.close(1008, 'Too many messages'),
    later: (ms, run) => void setTimeout(run, ms),
  });

  constructor(ctx: DurableObjectState, env: unknown) {
    super(ctx, env as never);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    for (const ws of ctx.getWebSockets()) {
      const player = ws.deserializeAttachment() as PlayerInfo | null;
      if (player) this.room.restore(ws, player);
    }
  }

  override async fetch(): Promise<Response> {
    // A little above the player limit, so a full lawn can still answer that it is full.
    if (this.ctx.getWebSockets().length >= MAX_PLAYERS + 20) return new Response('Too many connections', { status: 503 });
    const pair = new WebSocketPair();
    this.ctx.acceptWebSocket(pair[1]);
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  override webSocketMessage(ws: WebSocket, message: string | ArrayBuffer): void {
    if (typeof message === 'string') this.room.message(ws, message, Date.now());
  }

  override webSocketClose(ws: WebSocket): void {
    this.room.leave(ws);
  }

  override webSocketError(ws: WebSocket): void {
    this.room.leave(ws);
  }
}

export default {
  async fetch(request, _env, ctx): Promise<Response> {
    if (new URL(request.url).pathname !== '/ws') return new Response('Not found', { status: 404 });
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('Expected a WebSocket', { status: 426 });
    const rooms = (ctx.exports as unknown as { LawnRoom: DurableObjectNamespace<LawnRoom> }).LawnRoom;
    return rooms.get(rooms.idFromName('cs-lawn')).fetch(request);
  },
} satisfies ExportedHandler;
