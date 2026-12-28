/** Shader code used by more than one material. */

/** noise(p), smooth random values from 0 to 1. Another pair of numbers gives another pattern. */
export const noise = (a = 127.1, b = 311.7) => `float hash(vec2 p) { return fract(sin(dot(p, vec2(${a}, ${b}))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}`;

/** Replaces three's normal_fragment_begin so both sides of a leaf or blade share its normal. Otherwise the backs go black. */
export const ONE_NORMAL = 'vec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;';

/** lightOn(n, sun): sun and sky light on a surface facing n, to match the lights in main.ts. Needs uSun. */
export const LIGHT = `vec3 lightOn(vec3 n, float sun) {
  return vec3(1.114, 0.856, 0.534) * max(dot(n, uSun), 0.0) * sun + mix(vec3(0.09, 0.09, 0.06), vec3(0.24, 0.29, 0.36), n.y * 0.5 + 0.5);
}`;

/** The colour far things fade to in direction d. Rawalpindi lies towards +z, and the air there is dustier. */
export const AIR = `uniform vec3 uSun; uniform vec3 uHaze;
float dusty(vec3 d) { return 0.7 * smoothstep(-0.35, 0.9, d.z / max(length(d.xz), 0.001)); }
vec3 airColour(vec3 d) {
  return mix(uHaze, vec3(0.80, 0.64, 0.45), dusty(d)) + vec3(1.0, 0.82, 0.56) * pow(max(dot(d, uSun), 0.0), 6.0) * 0.16;
}`;
