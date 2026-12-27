// (2.77.4) A hidden way (sim/ways.js), drawn: a well of pale light in the ground with a ring turning slowly round it and motes going up. Not gold: gold is a quest's.
import * as THREE from 'three';
const V = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const N = 'float h(vec2 p) { return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }';
const WELL = `uniform float uT; varying vec2 vUv; ${N}
void main() { vec2 p = (vUv - 0.5) * 2.0; float r = length(p), a = atan(p.y, p.x), s = n(vec2(a * 1.6 + r * 5.0 - uT * 0.9, r * 4.0 - uT * 0.5)); s = mix(s, n(vec2(-a * 1.6 + 9.0 + r * 5.0 - uT * 0.9, r * 4.0 - uT * 0.5)), 0.5);
  float ring = exp(-pow((r - 0.78 - 0.03 * sin(a * 3.0 + uT)) * 13.0, 2.0)), pool = smoothstep(0.85, 0.1, r) * (0.35 + 0.65 * s), out1 = smoothstep(1.0, 0.8, r);
  vec3 c = mix(vec3(0.35, 0.75, 0.85), vec3(0.93, 1.0, 0.98), ring + pow(s, 3.0) * pool); gl_FragColor = vec4(c, (ring * 0.95 + pool * 0.55) * out1); }`;
const RISE = `uniform float uT; varying vec2 vUv; ${N} void main() { float s = n(vec2(vUv.x * 14.0, vUv.y * 1.6 - uT * 0.8)), a = pow(1.0 - vUv.y, 2.4) * (0.10 + 0.5 * pow(s, 2.5)); gl_FragColor = vec4(0.72, 0.96, 1.0, a); }`;
let G = null;
export function buildWays(ways) {
  G ||= { well: Object.assign(new THREE.PlaneGeometry(3, 3).rotateX(-Math.PI / 2), { userData: { keep: true } }), rise: Object.assign(new THREE.CylinderGeometry(1.12, 1.0, 1.9, 28, 1, true).translate(0, 0.95, 0), { userData: { keep: true } }) };
  const uT = { value: 0 }, mat = (f) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT }, vertexShader: V, fragmentShader: f }), a = mat(WELL), b = mat(RISE), group = new THREE.Group();
  for (const w of ways) { const g = new THREE.Group(), m = new THREE.Mesh(G.well, a), r = new THREE.Mesh(G.rise, b); m.position.y = 0.07; m.renderOrder = 2; r.renderOrder = 3; g.add(m, r); g.position.set(w.x, 0, w.z); group.add(g); }
  return { group, anim: (t) => { uT.value = t; } };
}
