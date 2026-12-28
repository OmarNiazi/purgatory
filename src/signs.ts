/** Signs and lettering, drawn on canvases. */
import * as THREE from 'three';
import { drawn } from './textures.ts';

type At = readonly [number, number, number];

/** A flat panel w by h metres at a point, facing `turn` (measured from +z towards +x). */
function panel(w: number, h: number, at: At, turn: number, pixels: number, transparent: boolean, paint: (g: CanvasRenderingContext2D, width: number) => void): THREE.Mesh {
  const width = Math.round((pixels * w) / h), map = drawn(width, pixels, (g) => paint(g, width));
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map, transparent, polygonOffset: true, polygonOffsetFactor: -2 }));
  mesh.position.set(...at);
  mesh.rotation.y = turn;
  return mesh;
}

/** The university's name, for above Block C's tall glass. */
export const nameSign = (at: At, turn: number) => panel(12.6, 1.575, at, turn, 256, true, (g) => {
  g.fillStyle = '#15171a';
  g.strokeStyle = '#15171a';
  g.textBaseline = 'alphabetic';
  g.font = 'italic 900 128px "Arial Black", Arial, sans-serif';
  g.fillText('FAST', 20, 150, 300);
  g.font = '700 142px Georgia, "Times New Roman", serif';
  g.fillText('NATIONAL UNIVERSITY', 360, 124, 1400);
  g.font = '700 92px Georgia, "Times New Roman", serif';
  g.fillText('of Computer & Emerging Sciences', 360, 226, 1400);
  g.lineWidth = 9;
  for (const r of [102, 74]) {
    g.beginPath();
    g.arc(1915, 128, r, 0, Math.PI * 2);
    g.stroke();
  }
  g.font = '700 64px Georgia, serif';
  g.textAlign = 'center';
  g.fillText('NU', 1915, 150);
});

/** A line of text. Leave `back` out for bare letters. */
export const sign = (text: string, w: number, h: number, at: At, turn: number, ink: string, back?: string) => panel(w, h, at, turn, 128, !back, (g, width) => {
  if (back) {
    g.fillStyle = back;
    g.fillRect(0, 0, width, 128);
  }
  g.font = `900 ${back ? 84 : 122}px "Arial Black", Arial, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  if (!back) {
    // Raised letters: a dark edge round a pale face.
    g.lineWidth = 12;
    g.lineJoin = 'round';
    g.strokeStyle = '#3c4146';
    g.strokeText(text, width / 2, 70, width - 16);
  }
  g.fillStyle = ink;
  g.fillText(text, width / 2, 70, width - 16);
});
