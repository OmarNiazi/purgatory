/** Surface textures drawn in code at start-up, so the game ships no image files. */
import * as THREE from 'three';
import { seeded } from '../shared/world.ts';

type Paint = (g: CanvasRenderingContext2D, size: number, rnd: () => number) => void;

/** A picture drawn on a canvas. */
export function drawn(width: number, height: number, paint: (g: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d')!);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function canvasTexture(size: number, seed: number, paint: Paint, tile = true): THREE.CanvasTexture {
  const t = drawn(size, size, (g) => paint(g, size, seeded(seed)));
  if (tile) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Smooth noise that repeats seamlessly, returned as size*size values from 0 to 1. */
function tilingNoise(size: number, cells: number, octaves: number, rnd: () => number): Float32Array {
  const out = new Float32Array(size * size);
  let total = 0;
  for (let o = 0, amp = 1; o < octaves; o++, amp *= 0.5) {
    const n = cells << o;
    const grid = Float32Array.from({ length: n * n }, rnd);
    total += amp;
    for (let y = 0; y < size; y++) {
      const fy = (y / size) * n, y0 = Math.floor(fy), ty = fy - y0, sy = ty * ty * (3 - 2 * ty);
      for (let x = 0; x < size; x++) {
        const fx = (x / size) * n, x0 = Math.floor(fx), tx = fx - x0, sx = tx * tx * (3 - 2 * tx);
        const x1 = (x0 + 1) % n, y1 = (y0 + 1) % n;
        const a = grid[y0 * n + x0]! * (1 - sx) + grid[y0 * n + x1]! * sx;
        const b = grid[y1 * n + x0]! * (1 - sx) + grid[y1 * n + x1]! * sx;
        out[y * size + x]! += (a * (1 - sy) + b * sy) * amp;
      }
    }
  }
  return out.map((v) => v / total);
}

/** Fills the canvas with a colour that wanders between dark and light. */
function mottle(g: CanvasRenderingContext2D, size: number, rnd: () => number, dark: number[], light: number[], cells: number, grain: number) {
  const noise = tilingNoise(size, cells, 4, rnd);
  const img = g.createImageData(size, size);
  for (let i = 0; i < noise.length; i++) {
    const v = Math.min(1, Math.max(0, (noise[i]! - 0.5) * 1.9 + 0.5 + (rnd() - 0.5) * grain));
    for (let c = 0; c < 3; c++) img.data[i * 4 + c] = dark[c]! + (light[c]! - dark[c]!) * v;
    img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
}

const pavers = (base: number[][], joint: string, cols: number, rows: number): Paint => (g, size, rnd) => {
  g.fillStyle = joint;
  g.fillRect(0, 0, size, size);
  const w = size / cols, h = size / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const [cr, cg, cb] = base[Math.floor(rnd() * base.length)]!;
      const k = 0.86 + rnd() * 0.24;
      g.fillStyle = `rgb(${cr! * k},${cg! * k},${cb! * k})`;
      const x = c * w + (r % 2 ? w / 2 : 0);
      for (const ox of [x, x - size]) g.fillRect(ox + 1, r * h + 1, w - 2, h - 2);
    }
  }
  const speck = g.getImageData(0, 0, size, size);
  for (let i = 0; i < speck.data.length; i += 4) {
    const n = (rnd() - 0.5) * 22;
    for (let c = 0; c < 3; c++) speck.data[i + c]! += n;
  }
  g.putImageData(speck, 0, 0);
};

/** A clump of leaves on a transparent background. Drawn pale so each tree can tint it. */
const leafClump = (count: number, length: number, slim: number): Paint => (g, size, rnd) => {
  g.clearRect(0, 0, size, size);
  for (let i = 0; i < count; i++) {
    const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * size * 0.4;
    const shade = 158 + (i / count) * 72 + rnd() * 25;
    g.save();
    g.translate(size / 2 + Math.cos(a) * d, size / 2 + Math.sin(a) * d);
    g.rotate(a + (rnd() - 0.5) * 2.2);
    g.fillStyle = `rgb(${shade * 0.94},${shade},${shade * 0.86})`;
    g.beginPath();
    const l = size * length * (0.7 + rnd() * 0.6);
    g.ellipse(0, 0, l, l * slim, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
};

/** One feathery palm leaf: a rib up the middle with thin leaflets that lean towards the tip. */
const frond: Paint = (g, size, rnd) => {
  g.clearRect(0, 0, size, size);
  g.lineCap = 'round';
  for (let i = 0; i < 46; i++) {
    const t = i / 46, y = size * (1 - t * 0.94), reach = size * 0.47 * Math.sin(Math.PI * (0.14 + 0.82 * t)) ** 0.7;
    for (const s of [-1, 1]) {
      const v = 150 + rnd() * 80;
      g.strokeStyle = `rgb(${v * 0.92},${v},${v * 0.7})`;
      g.lineWidth = size * 0.013;
      g.beginPath();
      g.moveTo(size / 2, y);
      g.quadraticCurveTo(size / 2 + s * reach * 0.6, y - size * 0.05, size / 2 + s * reach * (0.9 + rnd() * 0.12), y - size * (0.1 + rnd() * 0.03));
      g.stroke();
    }
  }
  g.fillStyle = '#c9c795';
  g.fillRect(size / 2 - size * 0.012, size * 0.05, size * 0.024, size * 0.95);
};

export function makeTextures() {
  return {
    grass: canvasTexture(512, 1, (g, s, r) => mottle(g, s, r, [78, 101, 44], [108, 130, 60], 14, 0.7)),
    dryGround: canvasTexture(512, 2, (g, s, r) => mottle(g, s, r, [104, 98, 58], [152, 136, 92], 6, 0.4)),
    plaster: canvasTexture(256, 3, (g, s, r) => mottle(g, s, r, [238, 236, 231], [255, 254, 250], 5, 0.2)),
    asphalt: canvasTexture(256, 4, (g, s, r) => mottle(g, s, r, [88, 88, 90], [122, 121, 120], 6, 0.5)),
    pavers: canvasTexture(512, 5, pavers([[158, 152, 144], [146, 142, 136], [168, 160, 150]], '#6d675f', 10, 20)),
    slabs: canvasTexture(512, 15, pavers([[206, 178, 162], [198, 170, 156], [212, 186, 170]], '#a08a7e', 4, 4)),
    tiles: canvasTexture(512, 16, pavers([[186, 182, 176], [178, 176, 172], [192, 187, 180]], '#8d8983', 4, 4)),
    brick: canvasTexture(512, 6, pavers([[156, 88, 70], [142, 78, 64], [168, 100, 80]], '#75594d', 8, 16)),
    bark: canvasTexture(128, 7, (g, s, r) => mottle(g, s, r, [84, 68, 54], [142, 122, 100], 8, 0.5)),
    leaves: canvasTexture(256, 8, leafClump(150, 0.075, 0.42), false),
    frond: canvasTexture(256, 17, frond, false),
    needles: canvasTexture(256, 9, leafClump(240, 0.1, 0.13), false),
  };
}
export type Textures = ReturnType<typeof makeTextures>;
