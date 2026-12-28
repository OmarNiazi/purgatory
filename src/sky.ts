/** The sky and the sun. */
import * as THREE from 'three';
import { AIR, noise } from './glsl.ts';

/** Direction to the sun: late afternoon, from the west, which lights the front of Block C. */
export const SUN = new THREE.Vector3(-0.72, 0.62, -0.5).normalize();
export const HAZE = new THREE.Color('#c3d3df');


export function buildSky(): THREE.Mesh {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: { uSun: { value: SUN }, uHaze: { value: HAZE } },
    vertexShader: `varying vec3 vDir;
void main() { vDir = normalize(position); gl_Position = (projectionMatrix * modelViewMatrix * vec4(position, 1.0)).xyww; }`,
    fragmentShader: `varying vec3 vDir;
${AIR}
${noise(41.3, 289.1)}
float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; } return v; }
void main() {
  vec3 d = normalize(vDir);
  float up = max(d.y, 0.0);
  vec3 c = mix(airColour(d), vec3(0.13, 0.32, 0.66), pow(smoothstep(0.0, 0.75, up), 0.62));
  float s = max(dot(d, uSun), 0.0);
  c += vec3(1.0, 0.82, 0.56) * (pow(s, 90.0) * 0.45 + smoothstep(0.9994, 0.9998, s) * 9.0);
  vec2 q = d.xz / (d.y + 0.16) * 1.15;
  float cloud = smoothstep(0.5, 0.82, fbm(q + 3.7)) * smoothstep(0.03, 0.26, d.y);
  c = mix(c, vec3(0.95, 0.94, 0.93) * (0.82 + 0.3 * fbm(q * 2.0 + 9.0)), cloud * 0.8);
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 48, 24), m);
  // Behind everything, and last, so the clouds are only worked out where the sky shows.
  sky.renderOrder = 4;
  return sky;
}
