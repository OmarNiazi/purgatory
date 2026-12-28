/** Puts the game together: the scene, the players in it, and what happens every frame. */
import * as THREE from 'three';
import type { ServerMessage } from '../shared/protocol.ts';
import { buildCampus } from './campus.ts';
import { Crowd, type Figure } from './crowd.ts';
import { Grass } from './grass.ts';
import { Horizon } from './horizon.ts';
import { addLine, canvas, joined, labelHost, onChat, onJoin, ready, showCount, showOffline, stats } from './hud.ts';
import { Labels } from './labels.ts';
import { Net } from './net.ts';
import { LocalPlayer } from './player.ts';
import { watchQuality } from './quality.ts';
import { RemotePlayer } from './remote.ts';
import { HAZE, SUN, buildSky } from './sky.ts';
import { makeTextures } from './textures.ts';
import { buildTrees } from './trees.ts';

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

const quality = watchQuality((q) => {
  renderer.setPixelRatio(Math.min(devicePixelRatio, q.ratio));
  grass.setDensity(q.grass);
  horizon.setDetail(q.city);
  if (sun.shadow.mapSize.x === q.shadow) return;
  sun.shadow.mapSize.set(q.shadow, q.shadow);
  sun.shadow.map?.dispose();
  sun.shadow.map = null;
});
function resize(): void {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

// --- People and chat ------------------------------------------------------------------------------
const labels = new Labels(labelHost);
const others = new Map<number, RemotePlayer>();
let me: LocalPlayer | null = null;
let myName = '';
let net: Net | null = null;

function addOther(p: RemotePlayer): void {
  others.set(p.figure.id, p);
  labels.add(p.figure.id, p.name);
}

function receive(msg: ServerMessage): void {
  const now = performance.now();
  switch (msg.t) {
    case 'welcome':
      for (const id of others.keys()) labels.remove(id);
      others.clear();
      if (me) {
        // Back after a dropped connection, with a new id. Carry on from where you were standing.
        labels.remove(me.figure.id);
        Object.assign(me.figure, { id: msg.you.id, shirt: msg.you.shirt });
      } else me = new LocalPlayer(msg.you, canvas);
      myName = msg.you.name;
      labels.add(msg.you.id, '');
      for (const p of msg.players) addOther(new RemotePlayer(p, now));
      joined();
      showCount(others.size + 1);
      break;
    case 'refused':
      net = null;
      ready(msg.reason === 'full' ? 'The lawn is full right now. Try again in a minute.' : 'That name is empty. Type at least one letter.');
      break;
    case 'join':
      addOther(new RemotePlayer(msg.player, now));
      addLine(null, `${msg.player.name} joined`);
      showCount(others.size + 1);
      break;
    case 'leave': {
      const p = others.get(msg.id);
      if (!p) break;
      addLine(null, `${p.name} left`);
      others.delete(msg.id);
      labels.remove(msg.id);
      showCount(others.size + 1);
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

onJoin((name, shirt) => {
  net = new Net({ name, shirt }, receive, showOffline);
});
onChat((text) => net?.send({ t: 'chat', text }));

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

  for (const f of figures) labels.place(f, camera, now);
  quality.frame(gap);
  if (!stats.hidden && now - statsAt > 250) {
    statsAt = now;
    const r = renderer.info.render;
    stats.textContent = `${quality.report()}\n${r.calls} draw calls\n${(r.triangles / 1000).toFixed(0)}k triangles\nx ${fx.toFixed(1)}  z ${fz.toFixed(1)}`;
  }
});
ready();
