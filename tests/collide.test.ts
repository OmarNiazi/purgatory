import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BODY, moveBody, rayDistance, type Solids, type Vec } from '../shared/collide.ts';
import { BENCHES, GAZEBOS } from '../shared/placement.ts';
import { SOLIDS } from '../shared/solids.ts';
import { ENTRY, FLOORS, HALL, LIFT, STAIRS, WELL } from '../shared/stairs.ts';
import {
  BANK, BLOCK_B, BLOCK_C, BOUNDS, BRIDGE, C_PATH, C_PORCH, HALF_FLOOR, LANE, LAWN, LIBRARY, LOW, PORCH_BACK, RAMP, SPAWN, STEPS_DOWN, STEPS_END,
  TERRACE, WISDOM_BED, WISDOM_TREE, groundAt,
} from '../shared/world.ts';

/** Walks at a steady speed. `hops` counts the frames where the feet were off the ground. */
function stroll(from: Vec, vx: number, vz: number, seconds: number, solids: Solids = SOLIDS): { p: Vec; hops: number } {
  const p = { ...from }, v = { x: 0, y: 0, z: 0 };
  let grounded = true, hops = 0;
  for (let t = 0; t < seconds; t += 1 / 60) {
    v.x = vx;
    v.z = vz;
    grounded = moveBody(p, v, 1 / 60, grounded, solids, BOUNDS);
    if (!grounded) hops++;
  }
  return { p, hops };
}
const walk = (...how: Parameters<typeof stroll>): Vec => stroll(...how).p;

test('walking at the middle of Block C stops at the glass', () => {
  const p = walk({ x: 36.5, y: LOW, z: 11.8 }, 0, 6, 3);
  assert.ok(Math.abs(p.z - (BLOCK_C.z0 - BODY.radius)) < 0.01, `stopped at z=${p.z}`);
  assert.equal(p.y, LOW);
});

test('both porches of Block C can be walked into, up to the basement doors', () => {
  for (const [x, back] of [[LIFT.x - 1.5, HALL.z1], [BLOCK_C.x1 - C_PORCH / 2 - 0.8, PORCH_BACK]] as const) {
    const p = walk({ x, y: LOW, z: 12.2 }, 0, 4, 6);
    assert.ok(Math.abs(p.z - (back - BODY.radius)) < 0.01, `x=${x} stopped at z=${p.z}`);
    assert.equal(p.y, LOW);
  }
});

test('the lawn is half a floor above the plaza and half a floor below the library', () => {
  assert.equal(groundAt(30, -30), 0);
  assert.equal(groundAt(30, 8), -HALF_FLOOR);
  assert.equal(LIBRARY, HALF_FLOOR);
  assert.equal(groundAt(-6, 18), 0, 'the front of Block B is level with the lawn');
});

test('the ramp leads from the lawn path down to the plaza and back up', () => {
  const x = (RAMP.x0 + RAMP.x1) / 2;
  const down = stroll({ x, y: 0, z: C_PATH.z0 + 0.5 }, 0, 6.4, 2.45);
  assert.ok(Math.abs(down.p.y - LOW) < 0.01, `ended at y=${down.p.y}, z=${down.p.z}`);
  assert.equal(down.hops, 0, 'feet stay on the ramp, even running');
  const out = stroll(down.p, 4, 0, 1.2);
  assert.ok(out.p.x > RAMP.x1 + 1, `the foot of the ramp opens onto the plaza, got x=${out.p.x}`);
  const up = stroll({ x, y: LOW, z: 10.2 }, 0, -3.1, 5);
  assert.ok(up.p.z < C_PATH.z1 && Math.abs(up.p.y) < 0.01, `ended at y=${up.p.y}, z=${up.p.z}`);
});

test('steps lead from the lane down to the plaza', () => {
  const low = stroll({ x: -5, y: 0, z: (STEPS_DOWN.z0 + STEPS_DOWN.z1) / 2 }, 3.1, 0, 2.6);
  assert.ok(Math.abs(low.p.y - LOW) < 0.01 && low.hops === 0, `ended at y=${low.p.y}, ${low.hops} hops`);
  const back = stroll(low.p, -3.1, 0, 2.6);
  assert.ok(Math.abs(back.p.y) < 0.01 && back.p.x < STEPS_DOWN.x0, `came back to y=${back.p.y}, x=${back.p.x}`);
});

const middle = (BRIDGE.z0 + BRIDGE.z1) / 2;

test('the library doors are straight across the lane from Block B', () => {
  const start = { x: BLOCK_B[1].x1 + 0.4, y: 0, z: middle };
  const p = stroll(start, 3.1, 0, 8);
  assert.ok(Math.abs(p.p.x - (ENTRY.x1 - BODY.radius)) < 0.01 && Math.abs(p.p.y - LIBRARY) < 0.01 && p.hops === 0, `ended at x=${p.p.x}, y=${p.p.y}`);
  const back = stroll(p.p, -3.1, 0, 8);
  assert.ok(back.p.x < BLOCK_B[1].x1 + 0.4 && Math.abs(back.p.y) < 0.01 && back.hops === 0, `came back to x=${back.p.x}, y=${back.p.y}`);
  // The lane runs under the bridge, all the way from the lawn.
  assert.ok(walk({ x: -6.8, y: 0, z: 10 }, 0, 3.1, 8).z > BRIDGE.z1 - 2);
});

test('the staircase by the lift goes from the basement to the sixth floor and back', () => {
  const lanes = [0, 1].map((k) => (STAIRS[k]!.area.z0 + STAIRS[k]!.area.z1) / 2) as [number, number];
  let p: Vec = { x: WELL.x1 + 1, y: LOW, z: lanes[0] };
  const go = (vx: number, vz: number, seconds: number) => {
    const r = stroll(p, vx, vz, seconds);
    assert.equal(r.hops, 0, `left the ground near y=${r.p.y}`);
    p = r.p;
  };
  const over = (lanes[0] - lanes[1]) / 3;
  for (const y of FLOORS.slice(1)) {
    go(-3, 0, 2.4);
    go(0, -3, over);
    go(3, 0, 2.2);
    assert.ok(Math.abs(p.y - y) < 0.01 && p.x > WELL.x1, `expected y=${y}, got y=${p.y} at x=${p.x}`);
    go(0, 3, over);
  }
  assert.ok(Math.abs(p.y - FLOORS.at(-1)!) < 0.01);
  // At the top there is a rail where the next flight would start.
  go(-3, 0, 2);
  assert.ok(p.x > WELL.x1, `fell into the stairwell at x=${p.x}, y=${p.y}`);
  for (const y of FLOORS.slice(0, -1).reverse()) {
    go(0, -3, over);
    go(-3, 0, 2.4);
    go(0, 3, over);
    go(3, 0, 2.2);
    assert.ok(Math.abs(p.y - y) < 0.01, `expected y=${y}, got y=${p.y} at x=${p.x}`);
  }
});

test('both bridge decks lead from the stair hall to Block B', () => {
  for (const y of FLOORS.slice(2, 4)) {
    const hall = stroll({ x: LIFT.x - 1, y, z: LIFT.z + 3.6 }, -3.1, 0, 2);
    const entry = stroll(hall.p, 0, 3.1, 1.6), far = stroll(entry.p, -3.1, 0, 8);
    assert.ok(Math.abs(far.p.x - (BLOCK_B[1].x1 + BODY.radius)) < 0.01 && Math.abs(far.p.y - y) < 0.01, `ended at x=${far.p.x}, y=${far.p.y}`);
    for (const s of [-1, 1]) {
      const edge = stroll({ x: -2, y, z: middle }, 0, 6 * s, 2);
      assert.ok(Math.abs(edge.p.y - y) < 0.01, `fell off the bridge to y=${edge.p.y}`);
    }
  }
});

test('nobody can fall out of the open end of Block C', () => {
  FLOORS.forEach((y, i) => {
    if (!i) return;
    const out = stroll({ x: 7, y, z: 26 }, -6, 0, 2);
    assert.ok(out.p.x > HALL.x0 && Math.abs(out.p.y - y) < 0.01, `floor ${i}: x=${out.p.x}, y=${out.p.y}`);
    const well = stroll({ x: 9, y, z: 26 }, 0, -6, 2);
    assert.ok(well.p.z > WELL.z1 && Math.abs(well.p.y - y) < 0.01, `floor ${i}: z=${well.p.z}, y=${well.p.y}`);
    const front = stroll({ x: LIFT.x - 1.2, y, z: LIFT.z }, 0, -6, 4);
    assert.ok(Math.abs(front.p.y - y) < 0.01, `floor ${i}: z=${front.p.z}, y=${front.p.y}`);
  });
});

test('the steps at the Block D end lead down to the plaza and back up', () => {
  const x = (STEPS_END.x0 + STEPS_END.x1) / 2;
  const low = stroll({ x, y: 0, z: C_PATH.z0 + 1 }, 0, 3.1, 2.4);
  assert.ok(Math.abs(low.p.y - LOW) < 0.01 && low.hops === 0, `ended at y=${low.p.y}, ${low.hops} hops`);
  const up = stroll(low.p, 0, -3.1, 2.4);
  assert.ok(Math.abs(up.p.y) < 0.01, `came back to y=${up.p.y}`);
});

test('nobody can climb the retaining walls or fall over the railings', () => {
  // From the foot of the ramp towards Block B's walkway, and from that walkway towards the ramp.
  const wall = stroll({ x: -1, y: LOW, z: 10.4 }, -6, 0, 2);
  assert.ok(wall.p.x > RAMP.x0 && wall.p.y < -1.5, `climbed to x=${wall.p.x}, y=${wall.p.y}`);
  const rail = stroll({ x: -6, y: 0, z: 6.6 }, 6, 0, 2);
  assert.ok(rail.p.x < RAMP.x0 && rail.p.y === 0, `went over to x=${rail.p.x}, y=${rail.p.y}`);
  const terrace = stroll({ x: 0, y: 0, z: TERRACE.z0 + 2 }, 0, -6, 2);
  assert.ok(terrace.p.z > TERRACE.z0 && terrace.p.y === 0, `fell to y=${terrace.p.y}`);
});

test('the grass bank and the lane can be walked down without hopping', () => {
  const bank = stroll({ x: 28, y: 0, z: BANK.z0 + 0.4 }, 0, 3.1, 1.2);
  assert.ok(bank.p.y < -1 && bank.p.y >= LOW, `ended at y=${bank.p.y}`);
  const lane = stroll({ x: (LANE.x0 + LANE.x1) / 2, y: 0, z: -9 }, 0, 6.4, 3.4);
  assert.ok(Math.abs(lane.p.y - LOW) < 0.01 && lane.hops === 0, `ended at y=${lane.p.y}, ${lane.hops} hops`);
});

test('the gazebos are open towards Block C and the gates, and railed elsewhere', () => {
  for (const g of GAZEBOS) {
    for (const s of [-1, 1]) {
      const inside = walk({ x: g.x, y: 0, z: g.z + 4.5 * s }, 0, -3 * s, 1.5);
      assert.ok(Math.hypot(inside.x - g.x, inside.z - g.z) < 1.5, `ended at ${inside.x}, ${inside.z}`);
      const kept = walk({ x: g.x + 4.5 * s, y: 0, z: g.z }, -3 * s, 0, 3);
      assert.ok(Math.abs(kept.x - g.x) > 1.9, `went through the rail to x=${kept.x}`);
    }
  }
});

test('running at a wall never passes through it', () => {
  const wall: Solids = { boxes: [{ x0: 5, x1: 5.2, y0: 0, y1: 3, z0: -10, z1: 10 }], posts: [], ground: () => 0 };
  assert.ok(walk({ x: 0, y: 0, z: 0 }, 7, 0, 5, wall).x < 5);
});

test('the wisdom tree platform can be stepped onto, and its trunk blocks the way', () => {
  const p = walk({ x: WISDOM_TREE.x + 8, y: 0, z: WISDOM_TREE.z }, -4, 0, 1.5);
  assert.ok(Math.abs(p.y - WISDOM_BED.h) < 0.01, `standing at y=${p.y}`);
  assert.ok(Math.hypot(p.x - WISDOM_TREE.x, p.z - WISDOM_TREE.z) >= WISDOM_TREE.trunk + BODY.radius);
});

test('nobody can leave the campus', () => {
  for (const [vx, vz] of [[7, 0], [-7, 0], [0, 7], [0, -7]] as const) {
    const p = walk({ x: 78, y: 0, z: -30 }, vx, vz, 60);
    assert.ok(p.x > BOUNDS.x0 && p.x < BOUNDS.x1 && p.z > BOUNDS.z0 && p.z < BOUNDS.z1);
  }
});

test('the spawn area is on the lawn and clear of everything', () => {
  const { x, z, spread } = SPAWN;
  assert.ok(x - spread > LAWN.x0 && x + spread < LAWN.x1 && z - spread > LAWN.z0 && z + spread < LAWN.z1);
  const near = (px: number, pz: number, r: number) => Math.hypot(px - x, pz - z) < spread * Math.SQRT2 + r + 1;
  assert.ok(!SOLIDS.posts.some((t) => near(t.x, t.z, t.r)));
  assert.ok(!BENCHES.some((b) => near(b.x, b.z, 1)));
});

test('the camera ray stops at Block C and ignores open space', () => {
  const eye = { x: 30, y: 1.6, z: 8 };
  assert.ok(Math.abs(rayDistance(eye, { x: 0, y: 0, z: 1 }, 20, [{ ...BLOCK_C, y0: 0, y1: 30 }]) - 5) < 1e-6);
  assert.equal(rayDistance(eye, { x: 0, y: 1, z: 0 }, 20, [{ ...BLOCK_C, y0: 0, y1: 30 }]), 20);
});
