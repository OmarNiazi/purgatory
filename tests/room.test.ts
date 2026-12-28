import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Room } from '../server/room.ts';
import { MAX_CHAT, MAX_NAME, MAX_PLAYERS } from '../shared/protocol.ts';
import type { ServerMessage } from '../shared/protocol.ts';
import { BOUNDS } from '../shared/world.ts';

function setup() {
  const inbox = new Map<string, ServerMessage[]>();
  const timers: (() => void)[] = [];
  const dropped: string[] = [];
  const room = new Room<string>({
    send: (c, data) => inbox.set(c, [...(inbox.get(c) ?? []), JSON.parse(data)]),
    drop: (c) => dropped.push(c),
    later: (_ms, run) => timers.push(run),
  });
  return {
    room,
    dropped,
    say: (c: string, msg: unknown, now = 0) => room.message(c, typeof msg === 'string' ? msg : JSON.stringify(msg), now),
    flush: () => timers.splice(0).forEach((run) => run()),
    read: (c: string) => {
      const all = inbox.get(c) ?? [];
      inbox.set(c, []);
      return all;
    },
  };
}

test('two players see each other join, move, chat and leave', () => {
  const s = setup();
  s.say('a', { t: 'join', name: 'Ali', shirt: 1 });
  s.say('b', { t: 'join', name: 'Sara', shirt: 2 });
  const [welcomeA, joined] = s.read('a');
  const [welcomeB] = s.read('b');
  assert.ok(welcomeA?.t === 'welcome' && welcomeA.players.length === 0);
  assert.ok(joined?.t === 'join' && joined.player.name === 'Sara');
  assert.ok(welcomeB?.t === 'welcome' && welcomeB.players[0]?.name === 'Ali');

  s.say('b', { t: 'move', p: [10, 0, -20, 1] });
  s.say('b', { t: 'move', p: [11, 0, -21, 1] });
  s.flush();
  assert.deepEqual(s.read('a'), [{ t: 'moves', m: [[joined.player.id, 11, 0, -21, 1]] }]);

  s.say('b', { t: 'chat', text: ' salam \n everyone ' });
  assert.deepEqual(s.read('a'), [{ t: 'chat', id: joined.player.id, text: 'salam everyone' }]);

  s.room.leave('b');
  assert.deepEqual(s.read('a'), [{ t: 'leave', id: joined.player.id }]);
});

test('bad input is ignored and out-of-range positions are pulled back', () => {
  const s = setup();
  s.say('a', { t: 'move', p: [1, 0, 1, 0] });
  s.say('a', 'not json');
  s.say('a', 'null');
  s.say('a', { t: 'join', name: ' \u200b ' });
  assert.deepEqual(s.read('a'), [{ t: 'refused', reason: 'name' }]);

  s.say('a', { t: 'join', name: 'x'.repeat(200), shirt: 999 });
  const [welcome] = s.read('a');
  assert.ok(welcome?.t === 'welcome');
  assert.equal(welcome.you.name.length, MAX_NAME);
  assert.equal(welcome.you.shirt, 0);

  for (const p of [[1, 2], [1, 0, null, 0], ['1', 0, 1, 0], 'x']) s.say('a', { t: 'move', p });
  s.flush();
  assert.deepEqual(s.read('a'), []);
  s.say('a', { t: 'move', p: [9999, -5, -9999, 0] });
  s.flush();
  assert.deepEqual(s.read('a'), [{ t: 'moves', m: [[welcome.you.id, BOUNDS.x1, 0, BOUNDS.z0, 0]] }]);
});

test('chat is limited in length and rate', () => {
  const s = setup();
  s.say('a', { t: 'join', name: 'Ali', shirt: 0 });
  s.read('a');
  for (let i = 0; i < 20; i++) s.say('a', { t: 'chat', text: 'y'.repeat(500) }, 1000);
  const got = s.read('a');
  assert.equal(got.length, 5);
  assert.ok(got.every((m) => m.t === 'chat' && m.text.length === MAX_CHAT));
  s.say('a', { t: 'chat', text: 'later' }, 9000);
  assert.equal(s.read('a').length, 1);
});

test('the room refuses players once it is full', () => {
  const s = setup();
  for (let i = 0; i < MAX_PLAYERS; i++) s.say(`p${i}`, { t: 'join', name: `P${i}`, shirt: 0 });
  s.say('late', { t: 'join', name: 'Late', shirt: 0 });
  assert.deepEqual(s.read('late'), [{ t: 'refused', reason: 'full' }]);
  s.room.leave('p0');
  s.say('late', { t: 'join', name: 'Late', shirt: 0 });
  assert.equal(s.read('late')[0]?.t, 'welcome');
  assert.equal(s.room.size, MAX_PLAYERS);
});

test('a player sending at the normal rate stays, one flooding the room is cut off', () => {
  const s = setup();
  s.say('normal', { t: 'join', name: 'Ali', shirt: 0 });
  s.say('flood', { t: 'join', name: 'Spam', shirt: 0 });
  // Half a minute of running, with a five second network stall that arrives all at once.
  for (let i = 0; i < 300; i++) s.say('normal', { t: 'move', p: [10, 0, -20, i / 100] }, i * 100 < 5000 ? 5000 : i * 100);
  assert.deepEqual(s.dropped, []);
  for (let i = 0; i < 400 && !s.dropped.length; i++) s.say('flood', { t: 'move', p: [10, 0, -20, 0] }, 40_000);
  assert.deepEqual(s.dropped, ['flood']);
  assert.equal(s.room.size, 1);
  assert.equal(s.read('normal').at(-1)?.t, 'leave');
});
