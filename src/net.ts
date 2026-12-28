/** The connection to the shared lawn. Reconnects by itself if it drops. */
import { SEND_HZ } from '../shared/protocol.ts';
import type { ClientMessage, Pose, ServerMessage } from '../shared/protocol.ts';

export interface NetEvents {
  message(msg: ServerMessage): void;
  status(online: boolean): void;
}

export class Net {
  private ws: WebSocket | null = null;
  private readonly events: NetEvents;
  private readonly hello: { name: string; shirt: number };
  private tries = 0;
  private stopped = false;
  private heard = 0;
  private sentAt = 0;
  private sent = '';

  constructor(hello: { name: string; shirt: number }, events: NetEvents) {
    this.hello = hello;
    this.events = events;
    this.open();
    setInterval(() => this.keepAlive(), 15000);
  }

  private open(): void {
    const ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
    this.ws = ws;
    ws.onopen = () => {
      this.heard = performance.now();
      this.sent = '';
      this.send({ t: 'join', ...this.hello });
    };
    ws.onmessage = (e) => {
      this.heard = performance.now();
      if (e.data === 'pong') return;
      const msg = JSON.parse(e.data as string) as ServerMessage;
      if (msg.t === 'refused') this.stop();
      if (msg.t === 'welcome') {
        this.tries = 0;
        this.events.status(true);
      }
      this.events.message(msg);
    };
    ws.onclose = () => {
      if (this.ws !== ws || this.stopped) return;
      this.ws = null;
      this.events.status(false);
      setTimeout(() => this.open(), Math.min(8000, 500 * 2 ** this.tries++));
    };
  }

  private keepAlive(): void {
    if (this.stopped || this.ws?.readyState !== WebSocket.OPEN) return;
    if (performance.now() - this.heard > 40000) {
      // Nothing back for a while, not even a pong: the link is dead even if the browser has not noticed.
      const dead = this.ws;
      dead.close();
      dead.onclose?.(new CloseEvent('close'));
      return;
    }
    this.ws.send('ping');
  }

  stop(): void {
    this.stopped = true;
    this.ws?.close();
  }

  send(msg: ClientMessage): void {
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(msg));
  }

  /** Reports the position a few times a second, and only when it has changed. */
  report(p: Pose, now: number): void {
    if (now - this.sentAt < 1000 / SEND_HZ) return;
    const key = p.join();
    if (key === this.sent) return;
    this.sentAt = now;
    this.sent = key;
    this.send({ t: 'move', p });
  }
}
