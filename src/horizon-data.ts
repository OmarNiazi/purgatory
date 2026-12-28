/**
 * What stands around the campus: where the landmarks are, and the terrain, land use, streets and buildings decoded
 * from horizon-tables.ts.
 *
 * Positions and outlines come from OpenStreetMap (ODbL), heights of the land from NASA's SRTM. Buildings that
 * OpenStreetMap does not have yet are filled in along its streets, or placed by eye next to the campus.
 * Nothing here is ever walked on: see BOUNDS in shared/world.ts.
 */
import { FAR_LAND, HILL_HEIGHTS, HOUSES, MURREE_HEIGHTS, NEAR_LAND, PLAIN_HEIGHTS } from './horizon-tables.ts';

/** The middle of the CS Lawn. Bearings and distances are measured from here. */
export const CENTRE = { lat: 33.6563, lon: 73.01601, x: 34.49, z: -46.9 };
/** The front of Block C runs along this bearing, in degrees clockwise from north. That is +x. */
export const X_BEARING = 58.6;
const TURN = (X_BEARING * Math.PI) / 180, EARTH = 6371000;

export function atBearing(degrees: number, metres: number): [x: number, z: number] {
  const a = (degrees * Math.PI) / 180 - TURN;
  return [CENTRE.x + Math.cos(a) * metres, CENTRE.z + Math.sin(a) * metres];
}
export function placeOf(lat: number, lon: number): [x: number, z: number] {
  const east = (lon - CENTRE.lon) * 92663, north = (lat - CENTRE.lat) * 110920;
  return atBearing((Math.atan2(east, north) * 180) / Math.PI, Math.hypot(east, north));
}
export function bearingOf(x: number, z: number): number {
  return ((Math.atan2(z - CENTRE.z, x - CENTRE.x) * 180) / Math.PI + X_BEARING + 360) % 360;
}
/** Metres from the middle of the lawn. */
export const distanceOf = (x: number, z: number) => Math.hypot(x - CENTRE.x, z - CENTRE.z);
/** How far the ground curves away below eye level, with the bending of light taken off. */
export const drop = (metres: number) => (0.87 * metres * metres) / (2 * EARTH);

export type LandmarkKind = 'mosque' | 'glass' | 'tower' | 'flats' | 'chimney' | 'tank' | 'mast';
/** Size in metres: along its long side, across it, and up. `along` is the bearing of the long side. */
export interface Landmark { name: string; lat: number; lon: number; kind: LandmarkKind; w: number; d: number; h: number; along: number }
const L = (name: string, lat: number, lon: number, kind: LandmarkKind, w: number, d: number, h: number, along = 148): Landmark => ({ name, lat, lon, kind, w, d, h, along });
export const LANDMARKS: Landmark[] = [
  L('Faisal Mosque', 33.73, 73.038, 'mosque', 62, 62, 90, 76),
  L('Centaurus 1', 33.7075, 73.0492, 'glass', 55, 23, 110),
  L('Centaurus 2', 33.7078, 73.0498, 'glass', 55, 22, 110),
  L('Centaurus 3', 33.7082, 73.0502, 'glass', 52, 24, 110),
  L('Centaurus Mall', 33.7078, 73.0497, 'tower', 178, 76, 24, 58),
  L('Jazz head office', 33.7123, 73.0402, 'glass', 40, 29, 38),
  L('Ufone Tower', 33.7116, 73.0573, 'glass', 63, 34, 80),
  L('Stock Exchange Tower', 33.7119, 73.0578, 'glass', 65, 40, 78),
  L('Saudi Pak Tower', 33.7148, 73.0635, 'tower', 74, 31, 72),
  L('State Life Tower', 33.7154, 73.0642, 'tower', 110, 40, 64),
  L('One Constitution Avenue 1', 33.7131, 73.1075, 'glass', 41, 26, 105),
  L('One Constitution Avenue 2', 33.7133, 73.108, 'glass', 41, 26, 105),
  L('Emporium', 33.6985, 73.0113, 'tower', 31, 32, 37),
  L('E-11 flats north', 33.6981, 72.9802, 'flats', 43, 42, 34, 88),
  L('E-11 flats west', 33.6954, 72.9677, 'flats', 53, 74, 41),
  L('E-11 flats south', 33.6963, 72.9682, 'flats', 98, 20, 27, 59),
  L('Life Style Residency', 33.6487, 72.9627, 'flats', 90, 30, 60, 58),
  L('Zarkon Heights', 33.6371, 72.9265, 'flats', 61, 27, 37, 44),
  L('Shifa College', 33.679, 73.0734, 'tower', 34, 25, 30),
  L('Kohistan Tower', 33.5984, 73.046, 'tower', 63, 38, 24, 123),
  L('Dubai Tower', 33.6292, 73.1166, 'tower', 50, 35, 36, 166),
  L('I-9 water tank', 33.6574, 73.0574, 'tank', 14, 14, 30),
  L('Pindi water tank 1', 33.6477, 73.0757, 'tank', 12, 12, 28),
  L('Pindi water tank 2', 33.6402, 73.0828, 'tank', 12, 12, 28),
  L('Pindi water tank 3', 33.6123, 73.0638, 'tank', 12, 12, 28),
  L('Pindi water tank 4', 33.6045, 73.0577, 'tank', 12, 12, 28),
  L('I-10 chimney', 33.6522, 73.0453, 'chimney', 4, 4, 34),
  L('Marble works chimney 1', 33.6207, 73.0249, 'chimney', 4, 4, 32),
  L('Marble works chimney 2', 33.6199, 73.0154, 'chimney', 4, 4, 32),
  // Placed from two photos (DVJAUqODPlj and C36tRz3ockX) that show it from different roofs.
  L('Mast by the Islamic University', 33.6629, 73.0206, 'mast', 3.4, 3.4, 48),
  L('H-9 mast', 33.6681, 73.0385, 'mast', 3.4, 3.4, 40),
];

/** Two characters or one per number, from a table of 88 printable ones. */
const DIGITS = '#%&()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[]^_abcdefghijklmnopqrstuvwxyz{|}~';
const VALUE = new Uint8Array(128);
for (let i = 0; i < DIGITS.length; i++) VALUE[DIGITS.charCodeAt(i)] = i;
const digit = (s: string, i: number) => VALUE[s.charCodeAt(i)]!;

/** Reads a table of heights: one row per bearing, each value stored as the change from the one nearer in. */
function heights(text: string, columns: number, step: number): Float32Array {
  const out = new Float32Array(text.length);
  for (let i = 0, last = 0; i < text.length; i++) {
    last = (i % columns ? last : 0) + digit(text, i) - 44;
    out[i] = last * step;
  }
  return out;
}
export interface Relief { from: number; step: number; rings: number[]; y: Float32Array }

/** Metres above the lawn, in rings round the campus, every 4 degrees. The Earth's curve is already taken off. */
const NEAR_RINGS = [200, 400, 700, 1000, 1500, 2000, 2500, 3000, 3500, 4000, 4500, 5000, 6000, 8000, 10000, 13000, 17000, 22000];
export const PLAIN: Relief = { from: 0, step: 4, rings: NEAR_RINGS, y: heights(PLAIN_HEIGHTS, NEAR_RINGS.length, 2) };
/** The Margalla Hills, every half degree from 290 to 409.5. */
const HILL_RINGS = [5000, 5500, 6000, 6500, 7000, 7500, 8000, 8200, 8400, 8600, 8800, 9000, 9200, 9400, 9600, 9800, 10000, 10200, 10400, 10600, 10800, 11000, 11200, 11400, 11600, 11800, 12000, 12200, 12400, 12600, 12800, 13000, 13200, 13400, 13600, 13800, 14000, 14500, 15000, 15500, 16000, 16500, 17000, 17500, 18000, 18500, 19000, 19500, 20000, 21000, 22000, 23000, 24000, 25000, 26000];
export const MARGALLA: Relief = { from: 290, step: 0.5, rings: HILL_RINGS, y: heights(HILL_HEIGHTS, HILL_RINGS.length, 7) };
/** The hills towards Murree, 24 to 62 km away, every degree. */
const MURREE_RINGS = [24000, 26000, 28000, 30000, 32000, 34000, 36000, 38000, 40000, 42000, 44000, 46000, 48000, 50000, 52000, 54000, 56000, 58000, 60000, 62000];
export const MURREE: Relief = { from: 34, step: 1, rings: MURREE_RINGS, y: heights(MURREE_HEIGHTS, MURREE_RINGS.length, 20) };

/** What covers the ground. */
export const LAND = { scrub: 0, forest: 1, grass: 2, houses: 3, town: 4, farm: 5, graves: 6, water: 7 } as const;
function runs(text: string, size: number): Uint8Array {
  const out = new Uint8Array(size);
  for (let i = 0, at = 0; i < text.length; i += 2) {
    out.fill(Number(text[i + 1]), at, at + digit(text, i));
    at += digit(text, i);
  }
  return out;
}
/** Square grids centred on the lawn, along the game's own axes: 128 cells of 50 m, then 64 cells of 250 m. */
const GRIDS = [
  { n: 128, cell: 50, land: runs(NEAR_LAND, 128 * 128) },
  { n: 64, cell: 250, land: runs(FAR_LAND, 64 * 64) },
];
export function landUse(x: number, z: number): number {
  for (const g of GRIDS) {
    const i = Math.floor((x - CENTRE.x) / g.cell + g.n / 2), j = Math.floor((z - CENTRE.z) / g.cell + g.n / 2);
    if (i >= 0 && j >= 0 && i < g.n && j < g.n) return g.land[j * g.n + i]!;
  }
  return LAND.scrub;
}

/** The tower block going up in G-11, which has a crane on it. Seen in photo C6OvAtJNZVD. */
export const CRANE = { x: -395, z: -2051, h: 44 };

/** What a building looks like. The shader in city.ts compares these numbers directly. */
export const LOOK = { house: 0, flats: 1, glass: 2, institute: 3, brick: 4, shed: 5, hut: 6, frame: 7, roofTop: 8, plain: 9 } as const;
export interface Building { x: number; z: number; w: number; d: number; h: number; turn: number; look: number }
/** Every building within 4.7 km that can be seen from the campus or from 22 m above it. */
export function buildings(): Building[] {
  const [x1, x0, z1, z0, size, high, rest] = HOUSES;
  return Array.from({ length: x1.length }, (_, i) => ({
    x: (digit(x1, i) * 88 + digit(x0, i)) * 1.25 - 4840, z: (digit(z1, i) * 88 + digit(z0, i)) * 1.25 - 4840,
    w: digit(size, i * 2), d: digit(size, i * 2 + 1), h: digit(high, i) * 0.6,
    turn: (digit(rest, i * 2) * Math.PI) / 88, look: digit(rest, i * 2 + 1),
  }));
}
