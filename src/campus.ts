/** Ground, courts and walls, and the materials everything shares. Buildings are in blocks.ts and older.ts, the steps down
 *  to Block C in levels.ts, smaller things in props.ts. */
import * as THREE from 'three';
import {
  B_LAWN, COURT, CRICKET, C_PATH, D_LAWN_END, FOUNTAIN, GARDEN, GATES, GAZEBOS, LANE, LANE_SLOPE, LAWN, LOW, LOW_END, PLAZA, RAMP,
  ROUND_GARDEN, SHADES, WALKWAY, WALL_Z,
} from '../shared/world.ts';
import type { Area } from '../shared/world.ts';
import { modernBlocks, modernSigns } from './blocks.ts';
import { Builder } from './builder.ts';
import { CAMPUS } from './land.ts';
import { levels } from './levels.ts';
import { olderBlocks } from './older.ts';
import { props } from './props.ts';
import type { Textures } from './textures.ts';

export type Mat =
  | 'grass' | 'dry' | 'asphalt' | 'pavers' | 'pink' | 'tiles' | 'brick' | 'concrete' | 'cream' | 'white' | 'tan' | 'shade' | 'dark' | 'glass' | 'dome'
  | 'metal' | 'steel' | 'iron' | 'slat' | 'stone' | 'marble' | 'red' | 'bark' | 'palm' | 'lampGlass' | 'roofGreen' | 'hedge' | 'gold' | 'purple' | 'water'
  | 'line' | 'courtBlue' | 'courtRed' | 'courtYellow' | 'sheetTeal' | 'sheetBlue' | 'butter' | 'green' | 'peach' | 'teal';
type B = Builder<Mat>;

/** A surface with no shine. Looks the same as MeshStandardMaterial would here and costs less to draw. */
function matt(o: THREE.MeshLambertMaterialParameters): THREE.MeshLambertMaterial {
  // Casting shadows from the lit faces stops light leaking in where a ceiling meets a wall.
  return new THREE.MeshLambertMaterial({ shadowSide: THREE.FrontSide, ...o });
}

/** Varies a surface's brightness over tens of metres, which hides the repeating texture. */
function varied(m: THREE.MeshLambertMaterial, amount: number): THREE.MeshLambertMaterial {
  // Without its own key, three.js would reuse the first amount for every surface.
  m.customProgramCacheKey = () => `varied ${amount}`;
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vGround;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround = position.xz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec2 vGround;
float gHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float gNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(gHash(i), gHash(i + vec2(1, 0)), f.x), mix(gHash(i + vec2(0, 1)), gHash(i + vec2(1, 1)), f.x), f.y);
}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
float patchy = gNoise(vGround * 0.07) * 0.55 + gNoise(vGround * 0.23) * 0.3 + gNoise(vGround * 0.9) * 0.15;
diffuseColor.rgb *= 1.0 + (patchy - 0.5) * ${amount.toFixed(2)};
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.18, 1.04, 0.72), smoothstep(0.55, 0.85, patchy) * ${(amount * 0.8).toFixed(2)});`);
  };
  return m;
}

function materials(t: Textures): Record<Mat, THREE.Material> {
  const tiled = (map: THREE.Texture, metres: number) => {
    const c = map.clone();
    c.repeat.set(1 / metres, 1 / metres);
    return c;
  };
  const shiny = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ shadowSide: THREE.FrontSide, ...o });
  return {
    grass: varied(matt({ map: tiled(t.grass, 4), color: '#f3dfe6' }), 0.42),
    dry: varied(matt({ map: tiled(t.dryGround, 9) }), 0.5),
    asphalt: matt({ map: tiled(t.asphalt, 4) }),
    pavers: matt({ map: tiled(t.pavers, 2.2) }),
    brick: matt({ map: tiled(t.brick, 1.9) }),
    pink: matt({ map: tiled(t.slabs, 3.6) }),
    tiles: matt({ map: tiled(t.tiles, 2.4) }),
    cream: matt({ map: tiled(t.plaster, 7), color: '#dccdb2' }),
    concrete: matt({ map: tiled(t.plaster, 7), color: '#cdc6b8' }),
    white: matt({ map: tiled(t.plaster, 7), color: '#e4dfd4' }),
    tan: matt({ map: tiled(t.plaster, 7), color: '#d5bf99' }),
    dark: matt({ color: '#24221f' }),
    shade: matt({ color: '#857d70' }),
    glass: shiny({ color: '#474d50', roughness: 0.1, metalness: 0.82, envMapIntensity: 1.25 }),
    dome: shiny({ color: '#3fa3a8', roughness: 0.4, metalness: 0.1 }),
    metal: shiny({ color: '#5a6066', roughness: 0.5, metalness: 0.6 }),
    iron: shiny({ color: '#1b1d1f', roughness: 0.55, metalness: 0.4 }),
    steel: shiny({ color: '#b9bdc0', roughness: 0.3, metalness: 0.75 }),
    slat: matt({ color: '#d2c4a4' }),
    butter: matt({ color: '#e3cd8e' }),
    green: matt({ color: '#22564b' }),
    peach: matt({ map: tiled(t.plaster, 4), color: '#d29a70' }),
    teal: matt({ color: '#2a8f98' }),
    marble: matt({ map: tiled(t.plaster, 5), color: '#e2d6c2' }),
    // Brighter than white on purpose: they tint the dark grass picture into yellow-green and purple leaves.
    gold: varied(matt({ map: tiled(t.grass, 1.1), color: new THREE.Color(2.5, 2.1, 1.1) }), 0.4),
    purple: varied(matt({ map: tiled(t.grass, 1.1), color: new THREE.Color(1.7, 0.55, 2.2) }), 0.4),
    stone: matt({ map: tiled(t.tiles, 1.1), color: '#b7a283' }),
    red: matt({ color: '#b23a30' }),
    bark: matt({ color: '#6f5a45' }),
    palm: matt({ map: t.frond, color: '#8fae5c', alphaTest: 0.35, side: THREE.DoubleSide }),
    lampGlass: shiny({ color: '#f2ead2', roughness: 0.3 }),
    roofGreen: matt({ color: '#4ba7a6' }),
    hedge: varied(matt({ map: tiled(t.grass, 1.1), color: '#8fae72' }), 0.4),
    water: shiny({ color: '#17757a', roughness: 0.08, metalness: 0.2 }),
    line: matt({ color: '#e8e6df' }),
    courtBlue: matt({ map: tiled(t.pavers, 2.2), color: '#5fb4e6' }),
    courtRed: matt({ map: tiled(t.pavers, 2.2), color: '#e08a95' }),
    courtYellow: matt({ map: tiled(t.pavers, 2.2), color: '#f0cc62' }),
    sheetTeal: matt({ color: '#2f9c94', side: THREE.DoubleSide }),
    sheetBlue: matt({ color: '#2f6fb0', side: THREE.DoubleSide }),
  };
}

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
  flat(b, 'pavers', { x0: -8, x1: edge, z0: 13, z1: 22 }, 0.004);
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
    b.box('courtRed', cx - 2.4, cx + 2.4, 0, 0.035, Math.min(z, z + s * 5.8), Math.max(z, z + s * 5.8));
    disc('courtYellow', 1.8, z + s * 5.8, 0.04);
    b.add('metal', new THREE.CylinderGeometry(0.08, 0.1, 3.6, 10), cx, 1.8, z - s * 0.7);
    b.box('line', cx - 0.9, cx + 0.9, 2.9, 3.95, z + s * 0.35 - 0.03, z + s * 0.35 + 0.03);
    b.box('metal', cx - 0.05, cx + 0.05, 3.3, 3.4, Math.min(z - s * 0.7, z + s * 0.35), Math.max(z - s * 0.7, z + s * 0.35));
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

  for (const s of SHADES) {
    b.box(s.blue ? 'sheetBlue' : 'sheetTeal', s.x0, s.x1, 2.9, 2.98, s.z0, s.z1);
    for (let px = s.x0 + 1; px < s.x1; px += 6) b.box('metal', px - 0.06, px + 0.06, 0, 2.9, (s.z0 + s.z1) / 2 - 0.06, (s.z0 + s.z1) / 2 + 0.06);
  }
}

/** Flat on the ground: casts no shadow and is drawn last. */
const GROUND: Mat[] = ['grass', 'dry', 'asphalt', 'pavers', 'pink', 'tiles', 'courtBlue', 'courtRed', 'courtYellow', 'water'];

export function buildCampus(textures: Textures): THREE.Group {
  const b: B = new Builder<Mat>();
  ground(b);
  modernBlocks(b);
  levels(b);
  const letters = olderBlocks(b);
  props(b);
  surroundings(b);
  const group = b.build(materials(textures), GROUND);
  // Walls first, then the ground they hide, so covered ground costs nothing.
  for (const mesh of group.children) mesh.renderOrder = GROUND.includes(mesh.name as Mat) ? 2 : 1;
  group.add(...modernSigns(), ...letters);
  return group;
}
