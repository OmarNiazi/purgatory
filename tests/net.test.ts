import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Net } from '../src/net.ts';

/** Runs a Net against a pretend server and a pretend clock, where `answers` decides whether pings get a pong. */
function setup(answers: boolean) {
  let now = 0, sockets = 0;
  const beats = new Map<number, () => void>();
  class Socket {
    static OPEN = 1;
    readyState = 1;
    onopen?: () => void;
    onmessage?: (e: { data: string }) => void;
    onclose?: () => void;
    constructor() { sockets++; }
    send(data: string) { if (data === 'ping' && answers) this.onmessage?.({ data: 'pong' }); }
    close() { this.readyState = 3; }
  }
  Object.assign(globalThis, {
    WebSocket: Socket, location: { protocol: 'http:', host: 'test' }, CloseEvent: class {},
    setInterval: (run: () => void) => (beats.set(beats.size + 1, run), beats.size), clearInterval: (id: number) => beats.delete(id),
    setTimeout: (run: () => void) => run(),
  });
  performance.now = () => now;
  const net = new Net({ name: 'Ali', shirt: 0 }, () => {}, () => {});
  return { net, beats, sockets: () => sockets, beat: (ms: number) => { now += ms; beats.forEach((run) => run()); } };
}

test('a background tab, where timers run once a minute, stays connected', () => {
  const s = setup(true);
  for (let i = 0; i < 10; i++) s.beat(60_000);
  assert.equal(s.sockets(), 1);
});

test('a link that stops answering is replaced', () => {
  const s = setup(false);
  for (let i = 0; i < 4; i++) s.beat(15_000);
  assert.equal(s.sockets(), 2);
});

test('stopping leaves no timer behind', () => {
  const s = setup(true);
  s.net.stop();
  assert.equal(s.beats.size, 0);
});
