/** The campus as one group: the ground, courts and walls from here, buildings from blocks.ts and older.ts, what joins
 *  Blocks B and C from bridge.ts, the steps down to Block C from levels.ts and smaller things from props.ts. */
import * as THREE from 'three';
import type { Area } from '../shared/collide.ts';
import { GAZEBOS, SHADES, SHADE_POSTS } from '../shared/placement.ts';
import {
  B_LAWN, COURT, CRICKET, C_PATH, D_LAWN_END, FOUNTAIN, GARDEN, GATES, LANE, LANE_SLOPE, LAWN, LOW, LOW_END, PLAZA, RAMP,
  ROUND_GARDEN, TERRACE, WALKWAY, WALL_Z,
} from '../shared/world.ts';
import { modernBlocks, modernSigns } from './blocks.ts';
import { bridgeSide, bridgeSigns } from './bridge.ts';
import { Builder } from './builder.ts';
import { CAMPUS } from './land.ts';
import { levels } from './levels.ts';
import { materials, type B, type Mat } from './materials.ts';
import { olderBlocks } from './older.ts';
import { props } from './props.ts';
import type { Textures } from './textures.ts';


const flat = (b: B, mat: Mat, a: Area, y: number) => b.box(mat, a.x0, a.x1, y - 0.3, y, a.z0, a.z1);

function ground(b: B): void {
  // Bare ground under everything, with a gap where the campus steps down and the lower ground inside it.
  const edge = RAMP.x0, far = CAMPUS.z1;
  flat(b, 'dry', { ...CAMPUS, z1: LANE_SLOPE.z0 }, -0.06);
  flat(b, 'dry', { x0: CAMPUS.x0, x1: edge, z0: LANE_SLOPE.z0, z1: far }, -0.06);
  flat(b, 'dry', { x0: LOW_END, x1: CAMPUS.x1, z0: LANE_SLOPE.z0, z1: far }, -0.06);
  flat(b, 'dry', { x0: edge, x1: LOW_END, z0: LANE_SLOPE.z0, z1: far }, LOW - 0.06);
  flat(b, 'grass', LAWN, 0);
  flat(b, 'grass', { x0: -3, x1: 0, z0: -98, z1: -5.7 }, -0.004);
  flat(b, 'grass', { x0: 69, x1: 71, z0: -98, z1: -5.7 }, -0.004);
  flat(b, 'grass', { x0: -3, x1: 71, z0: -99.5, z1: -95 }, -0.004);
  flat(b, 'grass', { x0: -11, x1: -8, z0: -98, z1: 13 }, -0.004);
  flat(b, 'grass', { x0: 76, x1: LOW_END, z0: -53, z1: D_LAWN_END }, -0.008);
  flat(b, 'grass', GARDEN, 0);
  flat(b, 'grass', ROUND_GARDEN, 0);
  flat(b, 'asphalt', { x0: -8, x1: 76, z0: WALL_Z, z1: -99.5 }, -0.01);
  for (const g of GATES) flat(b, 'asphalt', { x0: g.x - g.w / 2, x1: g.x + g.w / 2, z0: -158, z1: WALL_Z }, -0.02);
  flat(b, 'pavers', WALKWAY, 0.012);
  flat(b, 'pavers', { ...LANE, z1: LANE_SLOPE.z0 }, 0.012);
  flat(b, 'pavers', { x0: -42, x1: -31, z0: -98, z1: -20 }, 0.004);
  flat(b, 'pavers', { x0: -44, x1: -8, z0: -20, z1: 22 }, -0.02);
  flat(b, 'pavers', { x0: -8, x1: edge, z0: 13, z1: TERRACE.z1 }, 0.004);
  // The boundary wall, seen past the bridge. Both ends are out of sight behind the blocks.
  b.box('brick', -20, 24, LOW, 2.3, TERRACE.z1, TERRACE.z1 + 0.3);
  flat(b, 'grass', B_LAWN, 0);
  // Paved court round the fountain, with a path straight through to Block A's door.
  flat(b, 'pavers', { x0: -31, x1: -8, z0: FOUNTAIN.z - 1.6, z1: FOUNTAIN.z + 1.6 }, 0.016);
  flat(b, 'tiles', { x0: FOUNTAIN.x - 7, x1: FOUNTAIN.x + 7, z0: FOUNTAIN.z - 6.6, z1: FOUNTAIN.z + 6.6 }, 0.02);
  flat(b, 'tiles', C_PATH, 0.02);
  // The plaza and the open porches of Block C, all on the basement's level.
  flat(b, 'pink', { ...PLAZA, x0: edge }, LOW + 0.004);
  flat(b, 'pink', { x0: edge, x1: LANE.x0, z0: PLAZA.z1, z1: 45 }, LOW);
  // Pale bands cross the plaza every seven metres, as seen from above.
  for (let x = 5; x < 70; x += 7) b.box('slat', x - 0.2, x + 0.2, LOW - 0.1, LOW + 0.01, PLAZA.z0, PLAZA.z1);
  for (const g of GAZEBOS.slice(0, 2)) flat(b, 'tiles', { x0: g.x - 1.1, x1: g.x + 1.1, z0: g.z + 3, z1: LAWN.z1 }, 0.018);
  for (const x of [LAWN.x0, LAWN.x1]) b.box('brick', x - 0.12, x + 0.12, -0.1, 0.07, LAWN.z0, LAWN.z1);
  b.box('brick', LAWN.x0, LAWN.x1, -0.1, 0.07, LAWN.z0 - 0.12, LAWN.z0 + 0.12);
}

function surroundings(b: B): void {
  flat(b, 'pavers', COURT, 0.02);
  const cx = (COURT.x0 + COURT.x1) / 2;
  const disc = (mat: Mat, r: number, z: number, y: number, half: 0 | 1 | -1 = 0) =>
    b.add(mat, new THREE.CircleGeometry(r, 40, half > 0 ? Math.PI : 0, half ? Math.PI : Math.PI * 2).rotateX(-Math.PI / 2), cx, y, z);
  for (const [z, s] of [[COURT.z0 + 1, 1], [COURT.z1 - 1, -1]] as const) {
    disc('courtBlue', 7.2, z, 0.03, s);
    b.box('courtRed', cx - 2.4, cx + 2.4, 0, 0.035, z, z + s * 5.8);
    disc('courtYellow', 1.8, z + s * 5.8, 0.04);
    b.add('metal', new THREE.CylinderGeometry(0.08, 0.1, 3.6, 10), cx, 1.8, z - s * 0.7);
    b.box('line', cx - 0.9, cx + 0.9, 2.9, 3.95, z + s * 0.35 - 0.03, z + s * 0.35 + 0.03);
    b.box('metal', cx - 0.05, cx + 0.05, 3.3, 3.4, z - s * 0.7, z + s * 0.35);
    b.add('courtRed', new THREE.TorusGeometry(0.23, 0.02, 6, 20).rotateX(Math.PI / 2), cx, 3.05, z + s * 0.65);
  }
  disc('courtYellow', 1.8, (COURT.z0 + COURT.z1) / 2, 0.03);
  b.box('line', COURT.x0 + 5, COURT.x1 - 5, 0, 0.032, (COURT.z0 + COURT.z1) / 2 - 0.05, (COURT.z0 + COURT.z1) / 2 + 0.05);

  b.add('grass', new THREE.CircleGeometry(CRICKET.r, 72).rotateX(-Math.PI / 2), CRICKET.x, -0.01, CRICKET.z);
  b.add('line', new THREE.RingGeometry(CRICKET.r - 0.5, CRICKET.r, 72).rotateX(-Math.PI / 2), CRICKET.x, 0.01, CRICKET.z);
  flat(b, 'dry', { x0: CRICKET.x - 1.6, x1: CRICKET.x + 1.6, z0: CRICKET.z - 11, z1: CRICKET.z + 11 }, 0.01);

  let x = -80;
  for (const g of GATES) {
    b.box('brick', x, g.x - g.w / 2, 0, 2.3, WALL_Z - 0.3, WALL_Z);
    for (const px of [g.x - g.w / 2, g.x + g.w / 2]) b.box('tan', px - 0.5, px + 0.5, 0, 3.6, WALL_Z - 0.6, WALL_Z + 0.4);
    b.box('metal', g.x - g.w / 2, g.x + g.w / 2, 0.2, 2.1, WALL_Z - 0.2, WALL_Z - 0.12);
    x = g.x + g.w / 2;
  }
  b.box('brick', x, 236, 0, 2.3, WALL_Z - 0.3, WALL_Z);
  b.box('brick', 236, 236.3, 0, 2.3, WALL_Z, 60);

  for (const s of SHADES) b.box(s.blue ? 'sheetBlue' : 'sheetTeal', s.x0, s.x1, 2.9, 2.98, s.z0, s.z1);
  for (const [px, z] of SHADE_POSTS) b.box('metal', px - 0.06, px + 0.06, 0, 2.9, z - 0.06, z + 0.06);
}

/** Flat on the ground: casts no shadow and is drawn last. */
const GROUND: Mat[] = ['grass', 'dry', 'asphalt', 'pavers', 'pink', 'tiles', 'courtBlue', 'courtRed', 'courtYellow', 'water'];

export function buildCampus(textures: Textures): THREE.Group {
  const b: B = new Builder<Mat>();
  ground(b);
  modernBlocks(b);
  levels(b);
  bridgeSide(b);
  const letters = olderBlocks(b);
  props(b);
  surroundings(b);
  const group = b.build(materials(textures), GROUND);
  // Walls first, then the ground they hide, so covered ground costs nothing.
  for (const mesh of group.children) mesh.renderOrder = GROUND.includes(mesh.name as Mat) ? 2 : 1;
  group.add(...modernSigns(), ...bridgeSigns(), ...letters);
  return group;
}
