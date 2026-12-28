/** Everything on the campus that players bump into or stand on, worked out from the layout. */
import type { Area, Box, Post, Solids } from './collide.ts';
import {
  BENCHES, BINS, BRIDGE_COLUMNS, END_WALL, FLOODLIGHTS, GAZEBOS, HEDGES, LAMPS, LANE_WALL, PALMS, PERGOLA, POOL_RIM, POTS, SHADE_POSTS, SPIRALS, TABLES, TREES,
} from './placement.ts';
import {
  CEILING, CORNER, DOWN, END, ENTRY, FLOORS, HALL, LANDINGS, STAIRS, TOWER_Z, TURN, UP, WELL, floorAreas, treads,
} from './stairs.ts';
import {
  BANK, BLOCK_A, BLOCK_B, BLOCK_C, BLOCK_D, BRIDGE, C_PORCH, FOUNTAIN, LIBRARY, LOW, PORCH_BACK, PORCH_H, PORTAL_A, PORTAL_B, RAMP,
  SEAT_WALL, STEPS_DOWN, STEPS_END, STEPS_UP, TERRACE, WISDOM_TREE, groundAt,
} from './world.ts';

function build(): Solids {
  const boxes: Box[] = [];
  const posts: Post[] = [];
  const block = (a: Area, y1: number, y0 = 0) => boxes.push({ ...a, y0, y1 });
  const post = (x: number, z: number, r: number, h: number) => posts.push({ x, z, r, h: groundAt(x, z) + h });

  block(BLOCK_A, 16);
  for (const b of BLOCK_B) block(b, 14);
  block({ x0: BLOCK_A.x1, x1: BLOCK_A.x1 + 2.7, z0: PORTAL_A.z - 7.7, z1: PORTAL_A.z + 7.7 }, 12);
  for (let u = -7.5; u <= 7.5; u += 1.5) post(PORTAL_B.x + (u + 0.9) * Math.SQRT1_2, PORTAL_B.z + (u - 0.9) * Math.SQRT1_2, 1.7, 12);
  for (const [x, z] of SPIRALS) post(x, z, 2.2, 12);

  // Block C. Its own heights are measured from the basement floor.
  const C = BLOCK_C, [p0, p1] = [C.x0 + C_PORCH, C.x1 - C_PORCH];
  const inC = (a: Area, y1: number, y0 = 0) => block(a, LOW + y1, LOW + y0);
  inC({ ...C, x0: p0, x1: p1 }, 8.6);
  inC({ ...C, x0: p0, z0: TOWER_Z }, 32, 8.6);
  inC({ ...C, x0: p1 }, 12.4, PORCH_H);
  inC({ x0: p1, x1: C.x1, z0: PORCH_BACK, z1: C.z1 }, PORCH_H);
  for (const pier of [C.x0, C.x1 - 1.4]) {
    inC({ x0: pier, x1: pier + 1.4, z0: C.z0, z1: C.z0 + 1.6 }, PORCH_H);
    inC({ x0: pier, x1: pier + 1.4, z0: PORCH_BACK - 1.4, z1: PORCH_BACK }, PORCH_H);
  }
  inC(BLOCK_D, 32);

  // Steps outside are solid down to the ground. Those in the stairwell are thin, because people walk underneath.
  for (const f of [DOWN, UP, END]) for (const t of treads(f)) block(t.area, t.y, LOW);
  for (const f of STAIRS) for (const t of treads(f)) block(t.area, t.y, t.y - 0.3);

  // Railings and edge walls that keep people from falling. The camera sees past them.
  const edge = RAMP.x0, thin = (a: Area, y1: number, y0 = LOW) => boxes.push({ ...a, y0, y1, open: true });
  thin({ x0: edge - 0.12, x1: edge, z0: RAMP.z0, z1: STEPS_DOWN.z0 }, 1);
  thin({ x0: edge - 0.12, x1: edge, z0: STEPS_DOWN.z1, z1: TERRACE.z0 }, 1);
  thin({ ...TERRACE, z0: TERRACE.z0 - 0.1, z1: TERRACE.z0 }, 1);
  for (const [s, y] of [[STEPS_DOWN, 1], [STEPS_UP, LIBRARY + 1]] as const) for (const z of [s.z0 - 0.1, s.z1]) thin({ ...s, z0: z, z1: z + 0.1 }, y);

  // Block C's open end: solid behind the library doors, then the hall's floors, stairs and railings.
  const H = HALL, top = CEILING + 2;
  block({ ...H, z0: H.z1, z1: C.z1 }, LIBRARY, LOW);
  block({ x0: ENTRY.x1, x1: H.x1, z0: H.z1, z1: C.z1 }, top, LOW);
  block({ x0: H.x0, x1: ENTRY.x1, z0: ENTRY.z1, z1: C.z1 }, top, LOW);
  block({ x0: H.x0, x1: H.x0 + 0.4, z0: H.z1, z1: BRIDGE.z0 }, top, LOW);
  block({ x0: H.x0 + CORNER, x1: H.x1, z0: TOWER_Z, z1: TOWER_Z + 0.3 }, top, FLOORS[3]);
  block({ ...H, z0: TOWER_Z, z1: C.z1 }, top, CEILING);
  for (const { area, y } of LANDINGS) block(area, y, y - 0.3);
  FLOORS.forEach((y, i) => {
    if (!i) return;
    for (const a of floorAreas(i)) block(a, y, y - 0.3);
    const side = { x0: H.x0, x1: H.x0 + 0.3 }, rail = (a: Area) => thin(a, y + 1.1, y);
    rail({ ...side, z0: i > 2 ? TOWER_Z : H.z0, z1: H.z1 });
    if (i > 2) rail({ x0: H.x0, x1: H.x0 + CORNER, z0: TOWER_Z, z1: TOWER_Z + 0.3 });
    if (i > 3) rail({ ...side, z0: BRIDGE.z0, z1: BRIDGE.z1 });
  });
  thin({ ...H, z1: H.z0 + 0.2 }, LIBRARY + 1.1, LIBRARY);
  for (const [z0, z1] of [[BRIDGE.z0, STEPS_UP.z0], [STEPS_UP.z1, BRIDGE.z1]] as const) thin({ x0: H.x0, x1: H.x0 + 0.1, z0, z1 }, LIBRARY + 1.1, LIBRARY);
  thin({ x0: H.x0, x1: H.x0 + 0.3, z0: H.z0, z1: WELL.z1 }, LOW + 1);
  // Round the stairwell and between its two flights, from the bottom to the top.
  const middle = (WELL.z0 + WELL.z1) / 2;
  for (const [x0, z0, z1] of [[H.x0, WELL.z0 - 0.1, WELL.z0], [H.x0, WELL.z1, WELL.z1 + 0.1], [TURN, middle - 0.1, middle + 0.1]] as const) thin({ x0, x1: WELL.x1, z0, z1 }, top);
  thin({ ...WELL, x0: WELL.x0 - 0.1, x1: WELL.x0 }, top);
  thin({ x0: WELL.x1 - 0.1, x1: WELL.x1, z0: middle, z1: WELL.z1 }, top, FLOORS.at(-1));

  // The open room over the porch, on the first floor.
  const over = { x0: C.x0, x1: p0, z0: C.z0, z1: PORCH_BACK }, first = FLOORS[2]!;
  block(over, first, LOW + PORCH_H);
  block({ ...over, z1: TOWER_Z }, LOW + 12.4, LOW + 11.1);
  thin({ ...over, z1: over.z0 + 0.5 }, first + 1.1, first);
  thin({ ...over, x1: over.x0 + 0.5 }, first + 1.1, first);

  for (const y of FLOORS.slice(2, 4)) {
    block(BRIDGE, y, y - 0.3);
    for (const z of [BRIDGE.z0, BRIDGE.z1 - 0.3]) thin({ ...BRIDGE, z0: z, z1: z + 0.3 }, y + 1.1, y - 1.35);
  }
  for (const [x, z] of BRIDGE_COLUMNS) post(x, z, 0.45, FLOORS[3]! - 1);
  for (let z = RAMP.z0; z < RAMP.z1; z += 1) thin({ x0: RAMP.x1 - 0.3, x1: RAMP.x1, z0: z, z1: Math.min(z + 1, RAMP.z1) }, groundAt(0, z) + 1);
  thin(END_WALL, 0.9);
  thin({ x0: STEPS_END.x0 - 0.6, x1: STEPS_END.x0, z0: SEAT_WALL.z0, z1: BANK.z1 }, 0.5);
  block(SEAT_WALL, 0.42);

  for (const h of HEDGES) block(h, 0.8);
  for (const a of LANE_WALL) block(a, 0.58);
  for (const side of POOL_RIM) block(side, 0.42);
  for (const b of BENCHES) {
    const [hx, hz] = b.look > 1 ? [0.3, 0.9] : [0.9, 0.3], y = groundAt(b.x, b.z);
    block({ x0: b.x - hx, x1: b.x + hx, z0: b.z - hz, z1: b.z + hz }, y + 0.62, y);
  }
  for (const [x, z] of TABLES) post(x, z, 0.95, 0.76);
  for (const x of PERGOLA) post(x, BANK.z1 + 0.35, 0.08, 5.6);
  post(WISDOM_TREE.x, WISDOM_TREE.z, WISDOM_TREE.trunk + 0.3, 4);
  // Gazebo rails, as a row of small posts. The sides facing Block C and the gates are open.
  for (const g of GAZEBOS) for (let i = 0; i < 8; i++) {
    const at = (k: number) => [g.x + Math.cos((k + 0.5) * Math.PI / 4) * 2.5, g.z + Math.sin((k + 0.5) * Math.PI / 4) * 2.5] as const;
    const [ax, az] = at(i), [bx, bz] = at(i + 1);
    for (let k = 0; k < (i % 4 === 1 ? 1 : 5); k++) post(ax + (bx - ax) * k / 5, az + (bz - az) * k / 5, 0.1, k ? 0.92 : 2.9);
  }
  for (const [x, z] of PALMS) post(x, z, 0.3, 1);
  for (const [x, z] of BINS) post(x, z, 0.28, 1);
  for (const [x, z] of POTS) post(x, z, 0.24, 0.45);
  post(FOUNTAIN.x, FOUNTAIN.z, 0.4, 2.4);
  for (const t of TREES) post(t.x, t.z, t.kind === 'bush' ? 0.7 * t.scale : t.kind === 'cloud' ? 0.5 : 0.2 * t.scale + 0.05, t.kind === 'bush' ? 1.1 * t.scale : 3);
  for (const [x, z] of [...LAMPS, ...FLOODLIGHTS]) post(x, z, 0.12, 8);
  for (const [x, z] of SHADE_POSTS) post(x, z, 0.1, 3);
  return { boxes, posts, ground: groundAt };
}
export const SOLIDS = build();
