import * as THREE from 'three';
import { SHIRTS } from '../shared/protocol.ts';
import type { ServerMessage } from '../shared/protocol.ts';
import { buildCampus } from './campus.ts';
import { Crowd } from './crowd.ts';
import type { Figure } from './crowd.ts';
import { Grass } from './grass.ts';
import { Horizon } from './horizon.ts';
import { Labels } from './labels.ts';
import { Net } from './net.ts';
import { LocalPlayer } from './player.ts';
import { RemotePlayer } from './remote.ts';
import { HAZE, SUN, buildSky } from './sky.ts';
import { makeTextures } from './textures.ts';
import { buildTrees } from './trees.ts';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = $<HTMLCanvasElement>('view');

// --- Scene -------------------------------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.92;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(HAZE, 0.0006);
const camera = new THREE.PerspectiveCamera(58, 1, 0.12, 70000);
const time = { value: 0 };

const sky = buildSky();
const skyOnly = new THREE.Scene();
skyOnly.add(sky);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(skyOnly, 0, 1, 2000).texture;
scene.environmentIntensity = 0.42;
pmrem.dispose();

const sun = new THREE.DirectionalLight('#ffe3b8', 3.5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.0004;
sun.shadow.autoUpdate = false;
sun.shadow.normalBias = 0.05;
const REACH = 46;
Object.assign(sun.shadow.camera, { left: -REACH, right: REACH, top: REACH, bottom: -REACH, near: 1, far: 260 });
scene.add(sky, sun, sun.target, new THREE.HemisphereLight('#bcd3ee', '#6f7048', 0.95));

const textures = makeTextures();
const grass = new Grass(42000, time);
const crowd = new Crowd();
const horizon = new Horizon();
scene.add(buildCampus(textures), buildTrees(textures, time), grass.mesh, crowd.group, horizon.group);

/** Keeps the shadow area around a point, moving in whole shadow pixels so edges do not shimmer. */
const lightRight = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), SUN).normalize();
const lightUp = new THREE.Vector3().crossVectors(SUN, lightRight);
function aimSun(x: number, z: number): void {
  const texel = (REACH * 2) / sun.shadow.mapSize.x;
  const p = new THREE.Vector3(x, 0, z);
  const r = Math.round(p.dot(lightRight) / texel) * texel, u = Math.round(p.dot(lightUp) / texel) * texel, d = p.dot(SUN);
  sun.target.position.set(0, 0, 0).addScaledVector(lightRight, r).addScaledVector(lightUp, u).addScaledVector(SUN, d);
  sun.position.copy(sun.target.position).addScaledVector(SUN, 130);
}

// --- Quality: steps down by itself on slower computers --------------------------------------------
const LEVELS = [
  { ratio: 1.75, grass: 1, shadow: 2048, city: 1 }, { ratio: 1.25, grass: 0.7, shadow: 2048, city: 0.75 },
  { ratio: 1, grass: 0.4, shadow: 1024, city: 0.5 }, { ratio: 0.75, grass: 0.2, shadow: 1024, city: 0.3 },
];
let level = 0;
function applyLevel(): void {
  const q = LEVELS[level]!;
  renderer.setPixelRatio(Math.min(devicePixelRatio, q.ratio));
  grass.setDensity(q.grass);
  horizon.setDetail(q.city);
  if (sun.shadow.mapSize.x !== q.shadow) {
    sun.shadow.mapSize.set(q.shadow, q.shadow);
    sun.shadow.map?.dispose();
    sun.shadow.map = null;
  }
}
function resize(): void {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
applyLevel();
resize();

/** Each level gets one second chance, so a short slow spell does not cost the good look for good. */
const retried = LEVELS.map(() => false);
let slowFor = 0, fastFor = 0, fps = 60, settle = 4;
function changeLevel(to: number): void {
  level = to;
  slowFor = fastFor = 0;
  fps = 60;
  settle = 1;
  applyLevel();
}
function watchSpeed(dt: number): void {
  // A long gap means the tab was in the background or still loading, which says nothing about the computer.
  if (dt > 0.2) settle = 2;
  if (settle > 0) {
    settle -= dt;
    fps = 60;
    slowFor = fastFor = 0;
    return;
  }
  fps += (1 / Math.max(dt, 0.001) - fps) * 0.04;
  slowFor = fps < 38 ? slowFor + dt : 0;
  fastFor = fps > 55 ? fastFor + dt : 0;
  if (slowFor > 3 && level < LEVELS.length - 1) changeLevel(level + 1);
  else if (fastFor > 12 && level > 0 && !retried[level - 1]) {
    retried[level - 1] = true;
    changeLevel(level - 1);
  }
}

// --- People and chat ------------------------------------------------------------------------------
const labels = new Labels($('labels'));
const others = new Map<number, RemotePlayer>();
let me: LocalPlayer | null = null;
let myName = '';
let net: Net | null = null;

const joinForm = $<HTMLFormElement>('join'), nameBox = $<HTMLInputElement>('name'), note = $('note');
const hud = $('hud'), statusLine = $('status'), log = $('log'), line = $<HTMLInputElement>('line'), stats = $('stats');

function addLine(who: string | null, text: string): void {
  const li = document.createElement('li');
  if (who === null) li.className = 'event';
  else {
    const b = document.createElement('b');
    b.textContent = `${who}: `;
    li.append(b);
  }
  li.append(text);
  log.append(li);
  if (who === null) setTimeout(() => li.remove(), 8000);
  while (log.childElementCount > 9) log.firstElementChild!.remove();
}

function showCount(): void {
  statusLine.className = '';
  statusLine.textContent = others.size ? `${others.size + 1} people on the lawn` : 'Only you on the lawn';
}

function addOther(p: RemotePlayer): void {
  others.set(p.figure.id, p);
  labels.add(p.figure.id, p.name);
}

function receive(msg: ServerMessage): void {
  const now = performance.now();
  switch (msg.t) {
    case 'welcome': {
      for (const id of others.keys()) labels.remove(id);
      others.clear();
      // After a dropped connection, carry on from where you were standing.
      const pose = me?.pose ?? msg.you.pose;
      if (me) labels.remove(me.figure.id);
      me?.dispose();
      me = new LocalPlayer(msg.you.id, msg.you.shirt, pose, canvas);
      myName = msg.you.name;
      labels.add(msg.you.id, '');
      for (const p of msg.players) addOther(new RemotePlayer(p, now));
      joinForm.hidden = true;
      hud.hidden = false;
      showCount();
      break;
    }
    case 'refused':
      net = null;
      note.className = 'bad';
      note.textContent = msg.reason === 'full' ? 'The lawn is full right now. Try again in a minute.' : 'That name is empty. Type at least one letter.';
      ready();
      break;
    case 'join':
      addOther(new RemotePlayer(msg.player, now));
      addLine(null, `${msg.player.name} joined`);
      showCount();
      break;
    case 'leave': {
      const p = others.get(msg.id);
      if (!p) break;
      addLine(null, `${p.name} left`);
      others.delete(msg.id);
      labels.remove(msg.id);
      showCount();
      break;
    }
    case 'moves':
      for (const [id, ...pose] of msg.m) others.get(id)?.push(pose, now);
      break;
    case 'chat': {
      const who = msg.id === me?.figure.id ? myName : others.get(msg.id)?.name;
      if (!who) break;
      addLine(who, msg.text);
      labels.say(msg.id, msg.text, now);
      break;
    }
  }
}

const memory = { get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private window */ } } };
const lastShirt = Number(memory.get('shirt') ?? Math.floor(Math.random() * SHIRTS.length));
const SHIRT_NAMES = ['Red', 'Blue', 'Yellow', 'Green', 'Purple', 'White', 'Black', 'Pink'];
SHIRTS.forEach((c, i) => {
  const label = document.createElement('label'), input = document.createElement('input'), dot = document.createElement('span');
  Object.assign(input, { type: 'radio', name: 'shirt', value: String(i), checked: i === lastShirt, ariaLabel: SHIRT_NAMES[i] });
  dot.style.background = c;
  label.append(input, dot);
  $('shirts').append(label);
});
nameBox.value = memory.get('name') ?? '';

function ready(): void {
  const b = joinForm.querySelector('button')!;
  b.disabled = false;
  b.textContent = 'Walk in';
}
joinForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = nameBox.value.trim(), shirt = Number(new FormData(joinForm).get('shirt') ?? 0);
  if (!name || net) return;
  memory.set('name', name);
  memory.set('shirt', String(shirt));
  const b = joinForm.querySelector('button')!;
  b.disabled = true;
  b.textContent = 'Joining…';
  net = new Net({ name, shirt }, {
    message: receive,
    status: (online) => {
      if (online) return;
      statusLine.className = 'offline';
      statusLine.textContent = 'Connection lost. Reconnecting…';
      if (!me) {
        note.className = 'bad';
        note.textContent = 'Cannot reach the game server. Still trying…';
      }
    },
  });
  nameBox.blur();
});

addEventListener('keydown', (e) => {
  if (e.code === 'F3') {
    e.preventDefault();
    stats.hidden = !stats.hidden;
  }
  if (e.code === 'Enter' && me && document.activeElement !== line) {
    e.preventDefault();
    me.release();
    line.focus();
  }
  if (e.code === 'Escape' && document.activeElement === line) line.blur();
});
$('say').addEventListener('submit', (e) => {
  e.preventDefault();
  const text = line.value.trim();
  if (text) net?.send({ t: 'chat', text });
  line.value = '';
  line.blur();
});

// --- Every frame ------------------------------------------------------------------------------------
let last = performance.now(), statsAt = 0, frame = 0;
renderer.setAnimationLoop((now: number) => {
  const gap = (now - last) / 1000, dt = Math.min(0.1, Math.max(0, gap));
  last = now;
  time.value += dt;

  const figures: Figure[] = [];
  for (const p of others.values()) {
    p.update(now, dt);
    figures.push(p.figure);
  }
  let fx = 34, fz = -24;
  if (me) {
    me.update(dt);
    me.aim(camera, dt);
    net?.report(me.pose, now);
    figures.push(me.figure);
    fx = me.figure.x;
    fz = me.figure.z;
  } else {
    const a = -0.35 + Math.sin(time.value * 0.05) * 0.45;
    camera.position.set(fx + Math.sin(a) * -46, 7.5, fz - Math.cos(a) * 40);
    camera.lookAt(fx - 6, 8, 6);
    fx = camera.position.x;
    fz = camera.position.z + 22;
  }
  if (import.meta.env.DEV) {
    // While developing, setting window.look to [from x, y, z, to x, y, z] in the console fixes the camera there.
    const at = (window as { look?: number[] }).look;
    if (at) {
      camera.position.set(at[0]!, at[1]!, at[2]!);
      camera.lookAt(at[3]!, at[4]!, at[5]!);
      fx = at[0]! + Math.sign(at[3]! - at[0]!) * Math.min(20, Math.abs(at[3]! - at[0]!));
      fz = at[2]! + Math.sign(at[5]! - at[2]!) * Math.min(20, Math.abs(at[5]! - at[2]!));
    }
  }
  grass.follow(camera.position.x + (fx - camera.position.x) * 1.6, camera.position.z + (fz - camera.position.z) * 1.6);
  sky.position.copy(camera.position);
  if (frame % 2 === 0) aimSun(fx, fz);
  horizon.update(dt);
  crowd.draw(figures, time.value);
  // Shadows cost about as much as the picture itself, so they are redrawn every second frame.
  sun.shadow.needsUpdate = frame++ % 2 === 0;
  renderer.render(scene, camera);

  for (const f of figures) labels.place(f.id, f.x, f.y, f.z, camera, innerWidth, innerHeight, now);
  watchSpeed(gap);
  if (!stats.hidden && now - statsAt > 250) {
    statsAt = now;
    const r = renderer.info.render;
    stats.textContent = `${fps.toFixed(0)} fps · quality ${LEVELS.length - level}/${LEVELS.length}\n${r.calls} draw calls\n${(r.triangles / 1000).toFixed(0)}k triangles\nx ${fx.toFixed(1)}  z ${fz.toFixed(1)}`;
  }
});
ready();
