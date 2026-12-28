/** Every surface on the campus, by name. */
import * as THREE from 'three';
import type { Builder } from './builder.ts';
import { noise } from './glsl.ts';
import type { Textures } from './textures.ts';

export type Mat =
  | 'grass' | 'dry' | 'asphalt' | 'pavers' | 'pink' | 'tiles' | 'brick' | 'concrete' | 'cream' | 'white' | 'tan' | 'shade' | 'dark' | 'glass' | 'dome'
  | 'metal' | 'steel' | 'iron' | 'slat' | 'stone' | 'marble' | 'red' | 'bark' | 'palm' | 'lampGlass' | 'roofGreen' | 'hedge' | 'gold' | 'purple' | 'water'
  | 'line' | 'courtBlue' | 'courtRed' | 'courtYellow' | 'sheetTeal' | 'sheetBlue' | 'butter' | 'green' | 'peach' | 'teal';
/** What the campus is built with: one mesh per material. */
export type B = Builder<Mat>;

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
${noise()}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
float patchy = noise(vGround * 0.07) * 0.55 + noise(vGround * 0.23) * 0.3 + noise(vGround * 0.9) * 0.15;
diffuseColor.rgb *= 1.0 + (patchy - 0.5) * ${amount.toFixed(2)};
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.18, 1.04, 0.72), smoothstep(0.55, 0.85, patchy) * ${(amount * 0.8).toFixed(2)});`);
  };
  return m;
}

export function materials(t: Textures): Record<Mat, THREE.Material> {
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
