import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FAR_TREES } from '../shared/placement.ts';
import { BLOCK_C, BLOCK_D, BOUNDS, GATES, WALL_Z } from '../shared/world.ts';
import { CENTRE, LANDMARKS, MARGALLA, atBearing, bearingOf, buildings, drop, placeOf } from '../src/horizon-data.ts';
import { MOSQUES } from '../src/horizon-tables.ts';
import { CAMPUS, landAt } from '../src/land.ts';

const rad = Math.PI / 180;
/** Compass bearing on a round Earth, worked out separately from the game's own conversion. */
function trueBearing(lat: number, lon: number): number {
  const a = CENTRE.lat * rad, b = lat * rad, d = (lon - CENTRE.lon) * rad;
  return (Math.atan2(Math.sin(d) * Math.cos(b), Math.cos(a) * Math.sin(b) - Math.sin(a) * Math.cos(b) * Math.cos(d)) / rad + 360) % 360;
}
const apart = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

test('the compass agrees with the gates and Block C on the map', () => {
  // Gate 1 and Gate 2 as OpenStreetMap has them, against where the game puts them.
  for (const [i, lat, lon] of [[0, 33.6569406, 73.0150498], [1, 33.6573085, 73.0157471]] as const) {
    const [x, z] = placeOf(lat, lon);
    assert.ok(Math.hypot(x - GATES[i]!.x, z - WALL_Z) < 5, `gate ${i + 1} lands at ${x.toFixed(1)}, ${z.toFixed(1)}`);
  }
  const [ax, az] = placeOf(33.655705, 73.016075), [bx, bz] = placeOf(33.655993, 73.016657);
  assert.ok(Math.abs(az - BLOCK_C.z0) < 5 && Math.abs(bz - BLOCK_C.z0) < 5, `Block C's front runs from z ${az.toFixed(1)} to ${bz.toFixed(1)}`);
  assert.ok(Math.abs(ax - BLOCK_C.x0) < 5 && Math.abs(bx - BLOCK_C.x1) < 5, `Block C's front runs from x ${ax.toFixed(1)} to ${bx.toFixed(1)}`);
});

test('landmarks stand in their true direction', () => {
  for (const l of LANDMARKS) {
    const [x, z] = placeOf(l.lat, l.lon);
    assert.ok(apart(bearingOf(x, z), trueBearing(l.lat, l.lon)) < 0.2, `${l.name} is at ${bearingOf(x, z).toFixed(1)}`);
  }
  for (const [name, bearing] of [['Faisal Mosque', 14], ['Centaurus 2', 28.7], ['Stock Exchange Tower', 32], ['One Constitution Avenue 1', 53.4], ['I-10 chimney', 99.5], ['Life Style Residency', 260.3]] as const) {
    const l = LANDMARKS.find((o) => o.name === name)!;
    assert.ok(apart(bearingOf(...placeOf(l.lat, l.lon)), bearing) < 2, name);
  }
});

test('the Margalla ridge has its real shape', () => {
  const rise = (bearing: number) => {
    const row = Math.round(((bearing - MARGALLA.from + 360) % 360) / MARGALLA.step) * MARGALLA.rings.length;
    return Math.max(...MARGALLA.rings.map((d, i) => Math.atan2(MARGALLA.y[row + i]! - drop(d), d) / rad));
  };
  const all = Array.from({ length: 239 }, (_, i) => (290 + i * 0.5) % 360), top = all.reduce((a, b) => (rise(b) > rise(a) ? b : a));
  assert.ok(apart(top, 330) < 2, `the highest point is at ${top}`);
  assert.ok(rise(330) > 3.2 && rise(330) < 3.9, `it stands ${rise(330).toFixed(2)} degrees high`);
  // The dip beside it, and the lower hills towards the west.
  assert.ok(rise(340) < rise(330) - 0.9 && rise(292) < 1);
});

test('nothing outside the campus can be walked into', () => {
  const clear = (x: number, z: number, r: number) => x + r < BOUNDS.x0 || x - r > BOUNDS.x1 || z + r < BOUNDS.z0 || z - r > BOUNDS.z1 + 25;
  const all = buildings();
  assert.ok(all.length > 3000);
  for (const b of all) assert.ok(clear(b.x, b.z, Math.hypot(b.w, b.d) / 2), `a building at ${b.x}, ${b.z}`);
  for (const [x, z, size] of MOSQUES) assert.ok(clear(x, z, size));
  for (const l of LANDMARKS) assert.ok(clear(...placeOf(l.lat, l.lon), l.w));
  for (const t of FAR_TREES) assert.ok(clear(t.x, t.z, 4), `a tree at ${t.x}, ${t.z}`);
});

test('the land meets the campus ground without a step', () => {
  for (let b = 0; b < 360; b += 3) {
    let d = 60;
    for (; d < 400; d += 0.5) {
      const [x, z] = atBearing(b, d);
      if (x < CAMPUS.x0 || x > CAMPUS.x1 || z < CAMPUS.z0 || z > CAMPUS.z1) break;
    }
    const [x, z] = atBearing(b, d), level = z > 0 && x > -3 && x < 162 ? -2 : -0.1;
    assert.ok(Math.abs(landAt(x, z) - level) < 0.15, `${landAt(x, z).toFixed(2)} at bearing ${b}`);
  }
  assert.ok(BLOCK_D.x1 < CAMPUS.x1);
});
