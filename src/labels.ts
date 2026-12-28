/** Names and speech bubbles above people's heads. */
import * as THREE from 'three';
import type { Figure } from './crowd.ts';

interface Label { root: HTMLElement; bubble: HTMLElement; until: number }

export class Labels {
  private readonly host: HTMLElement;
  private readonly labels = new Map<number, Label>();
  private readonly v = new THREE.Vector3();

  constructor(host: HTMLElement) {
    this.host = host;
  }

  /** An empty name shows speech bubbles only, which is how you see yourself. */
  add(id: number, name: string): void {
    this.remove(id);
    const root = document.createElement('div');
    root.className = 'label';
    const bubble = document.createElement('p');
    bubble.className = 'bubble';
    bubble.hidden = true;
    root.append(bubble);
    if (name) {
      const tag = document.createElement('span');
      tag.textContent = name;
      root.append(tag);
    }
    this.host.append(root);
    this.labels.set(id, { root, bubble, until: 0 });
  }

  remove(id: number): void {
    this.labels.get(id)?.root.remove();
    this.labels.delete(id);
  }

  say(id: number, text: string, now: number): void {
    const l = this.labels.get(id);
    if (!l) return;
    l.bubble.textContent = text;
    l.bubble.hidden = false;
    l.until = now + 4000 + text.length * 60;
  }

  /** Puts someone's label above their head, or hides it when they are far away or out of view. */
  place(f: Figure, camera: THREE.Camera, now: number): void {
    const l = this.labels.get(f.id);
    if (!l) return;
    if (l.until && now > l.until) {
      l.bubble.hidden = true;
      l.until = 0;
    }
    const v = this.v.set(f.x, f.y + 2.02, f.z);
    const far = v.distanceTo(camera.position);
    v.project(camera);
    const seen = v.z < 1 && Math.abs(v.x) < 1.15 && Math.abs(v.y) < 1.15 && far < 70;
    l.root.style.display = seen ? '' : 'none';
    if (!seen) return;
    l.root.style.transform = `translate(-50%, -100%) translate(${((v.x + 1) * innerWidth) / 2}px, ${((1 - v.y) * innerHeight) / 2}px)`;
    l.root.style.opacity = String(Math.min(1, (70 - far) / 25));
    l.root.style.zIndex = String(1000 - Math.floor(far * 10));
  }
}
