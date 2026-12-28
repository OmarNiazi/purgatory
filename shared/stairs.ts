/** Flights of steps, and the open stair hall at the end of Block C that faces Block B. Heights are measured from the lawn. */
import type { Area } from './collide.ts';
import { BLOCK_C, BRIDGE, C_PORCH, LIBRARY, LOW, PORCH_BACK, STEPS_DOWN, STEPS_END, STEPS_UP } from './world.ts';

/** `up` is the way it climbs. */
export interface Flight { area: Area; y0: number; y1: number; steps: number; up: '+x' | '-x' | '-z' }

/** Each step and the height of its top, from the bottom. The last one is level with the floor it leads to. */
export function treads({ area, y0, y1, steps, up }: Flight): { area: Area; y: number }[] {
  const [lo, hi] = up === '-z' ? [area.z0, area.z1] : [area.x0, area.x1], run = (hi - lo) / steps;
  return Array.from({ length: steps }, (_, i) => {
    const from = lo + (up === '+x' ? i : steps - 1 - i) * run, to = from + run;
    return { area: up === '-z' ? { ...area, z0: from, z1: to } : { ...area, x0: from, x1: to }, y: y0 + ((y1 - y0) * (i + 1)) / steps };
  });
}

export const DOWN: Flight = { area: STEPS_DOWN, y0: LOW, y1: 0, steps: 11, up: '-x' };
export const UP: Flight = { area: STEPS_UP, y0: 0, y1: LIBRARY, steps: 11, up: '+x' };
export const END: Flight = { area: STEPS_END, y0: LOW, y1: 0, steps: 11, up: '-z' };

/** The floors at this end of Block C: the basement, the library's (G), then the first to the sixth. */
export const FLOORS = [LOW, LIBRARY, 6.4, 9.7, 13.5, 17.75, 21.55, 25.35];
export const FLOOR_NAMES = ['', 'G', '1', '2', '3', '4', '5', '6'];
/** The ceiling over the sixth floor. */
export const CEILING = 28.1;
/** Above the porch the tower comes forward to here. */
export const TOWER_Z = BLOCK_C.z0 + 6;
/** The hall with the stairs and the lift, and beside it the way in from the bridge, with a glass door at the back on every floor. */
export const HALL: Area = { x0: BLOCK_C.x0, x1: BLOCK_C.x0 + C_PORCH, z0: PORCH_BACK, z1: 27.4 };
export const ENTRY: Area = { x0: BLOCK_C.x0, x1: 12, z0: HALL.z1, z1: BRIDGE.z1 };
/** The square stairwell. Its landings are at the x0 end, looking out at Block B. */
export const WELL: Area = { x0: 6.3, x1: 12.3, z0: 21.1, z1: 24.9 };
export const TURN = WELL.x0 + 1.8;
export const LIFT = { x: HALL.x1, z: 22.4 };
/** The corner balconies of the tower are this long. */
export const CORNER = 3.5;

const half = (WELL.z0 + WELL.z1) / 2;
/** Up towards Block B on one side, round the landing, and back on the other, once for every floor. */
export const STAIRS: Flight[] = FLOORS.slice(1).flatMap((top, i) => {
  const from = FLOORS[i]!, middle = (from + top) / 2, flight = { x0: TURN, x1: WELL.x1 };
  return [
    { area: { ...flight, z0: half + 0.1, z1: WELL.z1 }, y0: from, y1: middle, steps: 12, up: '-x' as const },
    { area: { ...flight, z0: WELL.z0, z1: half - 0.1 }, y0: middle, y1: top, steps: 12, up: '+x' as const },
  ];
});
export const LANDINGS = STAIRS.filter((f) => f.up === '-x').map((f) => ({ area: { ...WELL, x1: TURN }, y: f.y1 }));

/** Where floor number `i` can be walked on, all round the stairwell. */
export function floorAreas(i: number): Area[] {
  const z0 = i > 2 ? TOWER_Z : HALL.z0;
  return [
    { x0: WELL.x1, x1: HALL.x1, z0, z1: HALL.z1 }, { x0: HALL.x0, x1: WELL.x1, z0, z1: WELL.z0 },
    { x0: HALL.x0, x1: WELL.x1, z0: WELL.z1, z1: HALL.z1 }, ENTRY,
  ];
}
