/** The connection to the shared lawn. Reconnects by itself if it drops. */
import { SEND_HZ, type ClientMessage, type Pose, type ServerMessage } from '../shared/protocol.ts';

export class Net {
  private ws: WebSocket | null = null;
  private readonly receive: (msg: ServerMessage) => void;
  private readonly dropped: () => void;
  private readonly hello: { name: string; shirt: number };
  private tries = 0;
  private stopped = false;
  /** Pings sent since the last message of any kind. */
  private unanswered = 0;
  private readonly beat: ReturnType<typeof setInterval>;
  private sentAt = 0;
  private sent = '';

  /** `dropped` runs when the connection is lost. Net keeps trying by itself. */
  constructor(hello: { name: string; shirt: number }, receive: (msg: ServerMessage) => void, dropped: () => void) {
    this.hello = hello;
    this.receive = receive;
    this.dropped = dropped;
    this.open();
    this.beat = setInterval(() => this.keepAlive(), 15000);
  }

  private open(): void {
    const ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
    this.ws = ws;
    this.unanswered = 0;
    ws.onopen = () => {
      this.sent = '';
      this.send({ t: 'join', ...this.hello });
    };
    ws.onmessage = (e) => {
      this.unanswered = 0;
      if (e.data === 'pong') return;
      const msg = JSON.parse(e.data as string) as ServerMessage;
      if (msg.t === 'refused') this.stop();
      if (msg.t === 'welcome') this.tries = 0;
      this.receive(msg);
    };
    ws.onclose = () => {
      if (this.ws !== ws || this.stopped) return;
      this.ws = null;
      this.dropped();
      setTimeout(() => this.open(), Math.min(8000, 500 * 2 ** this.tries++));
    };
  }

  private keepAlive(): void {
    if (this.ws?.readyState !== WebSocket.OPEN) return;
    // Counted in pings and not in seconds, because browsers run this only once a minute in a background tab.
    if (this.unanswered++ >= 2) {
      const dead = this.ws;
      dead.close();
      dead.onclose?.(new CloseEvent('close'));
      return;
    }
    this.ws.send('ping');
  }

  stop(): void {
    this.stopped = true;
    clearInterval(this.beat);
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
