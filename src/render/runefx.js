// (2.77.4) Runes (sim/runes.js), seen: the standing stone lit in its rune's colour, the ring that fills while you hold still, and each power as it strikes.
import * as THREE from 'three';
import { RUNES } from '../sim/runes.js';
import { F } from './vfx.js';
const VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
// lightning: a white core that jumps from side to side as it comes down, forking, in a soft glow, made new three times as it burns
const BOLT = `uniform float uT, uS; uniform vec3 uC; varying vec2 vUv;
float h(float n) { return fract(sin(n * 91.7 + uS) * 43758.5); } float w(float y, float o) { float i = floor(y), f = fract(y); return mix(h(i + o), h(i + 1.0 + o), f) - 0.5; }
void main() { float k = floor(uT * 3.0) * 17.0, y = vUv.y * 9.0, x = (vUv.x - 0.5) * 2.0, amp = smoothstep(0.0, 0.12, vUv.y);
  float a = (w(y, k) * 0.9 + w(y * 2.7, k + 40.0) * 0.4) * amp, d = abs(x - a), b = a + (w(y * 1.6, k + 80.0) + 0.5) * max(0.0, 0.62 - vUv.y) * 1.7, e = abs(x - b) + step(0.62, vUv.y) * 9.0;
  float core = smoothstep(0.05, 0.012, d) + 0.6 * smoothstep(0.035, 0.008, e), glow = 0.10 / (0.06 + d) * 0.32 + 0.05 / (0.06 + e) * 0.2, edge = smoothstep(1.0, 0.55, abs(x));
  float fade = (1.0 - uT) * (0.65 + 0.35 * h(floor(uT * 9.0))); gl_FragColor = vec4(mix(uC, vec3(1.0), clamp(core, 0.0, 1.0)), clamp(core + glow * edge, 0.0, 1.0) * fade * edge); }`;
// the ring that fills, clockwise from the top
const FILL = `uniform float uK, uT; uniform vec3 uC; varying vec2 vUv;
void main() { vec2 p = (vUv - 0.5) * 2.0; float r = length(p), a = fract(atan(p.x, p.y) / 6.28318 + 1.0), on = step(a, uK), band = smoothstep(0.05, 0.02, abs(r - 0.9)), soft = exp(-pow((r - 0.9) * 9.0, 2.0));
  float pool = smoothstep(0.9, 0.2, r) * uK * 0.28, idle = 0.38 + 0.12 * sin(uT * 2.2); gl_FragColor = vec4(mix(uC, vec3(1.0), band * on * 0.7), (band * mix(idle, 1.0, on) + soft * mix(0.12, 0.6, on) + pool) * smoothstep(1.0, 0.97, r)); }`;
// a beam: it snaps on along its whole length, white in the middle with light running down it, and thins away
const BEAM = `uniform float uT; uniform vec3 uC; varying vec2 vUv;
void main() { float y = abs(vUv.y - 0.5) * 2.0, on = smoothstep(vUv.x - 0.03, vUv.x, uT * 9.0), thin = mix(1.0, 0.12, smoothstep(0.25, 1.0, uT)), core = exp(-pow(y / (0.16 * thin), 2.0)), halo = exp(-pow(y / (0.52 * mix(1.0, 0.5, uT)), 2.0));
  float run = 0.8 + 0.2 * sin(vUv.x * 46.0 - uT * 40.0), ends = smoothstep(0.0, 0.06, vUv.x) * smoothstep(1.0, 0.94, vUv.x), a = (core + halo * 0.62 * run) * on * ends * (1.0 - smoothstep(0.55, 1.0, uT)); gl_FragColor = vec4(mix(uC, vec3(1.0), core * 0.92), a); }`;
const mat = (f, u) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: u, vertexShader: VS, fragmentShader: f });
/** The stone in the world (renderer's eventView). */
export function buildRune(R, ev) {
  const D = RUNES[ev.rune] || RUNES.might, g = new THREE.Group(), u = { uK: { value: 0 }, uT: { value: 0 }, uC: { value: new THREE.Color(D.color) } };
  const ring = new THREE.Mesh(new THREE.PlaneGeometry(ev.r * 2.2, ev.r * 2.2).rotateX(-Math.PI / 2), mat(FILL, u)); ring.position.y = 0.08; ring.renderOrder = 2; g.add(ring);
  R.placeProp('standingstone', g, { h: 2.5, tint: D.color, tintBy: 0.45, glow: 0.45, glowColor: D.color });
  let k = 0;
  return { group: g, anim: (t, now) => { u.uT.value = t; k += ((now || 0) - k) * 0.25; u.uK.value = k; } };
}
export function strike(V, x, z, color, h = 11) {
  const u = { uT: { value: 0 }, uS: { value: Math.random() * 60 }, uC: { value: new THREE.Color(color) } }, m = new THREE.Mesh(new THREE.PlaneGeometry(4.2, h).translate(0, h / 2, 0), mat(BOLT, u));
  m.position.set(x, V.h ? V.h(x, z) : 0, z); m.renderOrder = 5; let t = 0; V.scene.add(m);
  V.items.push({ update: (dt) => {
    t += dt; u.uT.value = Math.min(1, t / 0.3); if (V.camera) m.rotation.y = Math.atan2(V.camera.position.x - x, V.camera.position.z - z);
    if (t < 0.3) return true; V.scene.remove(m); m.geometry.dispose(); m.material.dispose(); return false;
  } });
  V.emit({ x, y: 0.4, z, n: 7, frame: F.GLOW, color: 0xffffff, color2: color, size: 0.45, life: 0.35, speed: 5, up: 2.5 });
  V.decal({ x, z, kind: 'scorch', size: 2.4, color: 0x9ac4ff, dur: 0.8, alpha: 0.5 });
}
export function runeTaken(R, ev) {
  const V = R.vfx, D = RUNES[ev.rune] || RUNES.might, me = () => (R.hero && R.hero.group ? { x: R.hero.group.position.x, z: R.hero.group.position.z } : { x: ev.x, z: ev.z });
  V.emit({ x: ev.x, y: 1.2, z: ev.z, n: 34, frame: F.RUNE, color: 0xffffff, color2: D.color, size: 0.6, life: 1.1, speed: 6, up: 4 });
  V.impact({ x: ev.x, z: ev.z, radius: 4, color: 0xffffff, color2: D.color, kind: 'rune', dust: false });
  if (ev.rune === 'blight') { V.patch({ x: ev.x, z: ev.z, radius: D.r, color: 0xd8ff8a, color2: 0x3a7a10, dur: ev.power, alpha: 0.75 }); }
  else V.decal({ x: ev.x, z: ev.z, kind: 'rune', size: 3.6, color: D.color, dur: ev.power, spin: 0.7, alpha: 0.6, follow: me });
}
export function runeFx(R, ev) {
  const V = R.vfx, D = RUNES[ev.rune]; if (!D) return;
  if (ev.rune === 'storm') (ev.pts || []).forEach(([x, z], i) => V.later(i * 0.035, () => strike(V, x, z, D.color)));
  else if (ev.rune === 'lances') {
    const u = { uT: { value: 0 }, uC: { value: new THREE.Color(D.color) } }, len = Math.hypot(ev.ex - ev.x, ev.ez - ev.z), g = new THREE.Group(), geo = new THREE.PlaneGeometry(len, ev.w * 3.2), m = mat(BEAM, u);
    const low = new THREE.Mesh(geo, m), high = new THREE.Mesh(new THREE.PlaneGeometry(len, ev.w * 1.5), m); low.rotation.x = -Math.PI / 2; low.position.y = 0.12; high.position.y = 0.9; g.add(low, high); g.renderOrder = 5;
    g.position.set((ev.x + ev.ex) / 2, 0, (ev.z + ev.ez) / 2); g.rotation.y = -Math.atan2(ev.ez - ev.z, ev.ex - ev.x); V.scene.add(g); let t = 0;
    V.items.push({ update: (dt) => { t += dt; u.uT.value = Math.min(1, t / 0.5); if (t < 0.5) return true; V.scene.remove(g); geo.dispose(); high.geometry.dispose(); m.dispose(); return false; } });
    for (let i = 0; i < 8; i++) { const k = (i + 0.5) / 8; V.emit({ x: ev.x + (ev.ex - ev.x) * k, y: 0.5, z: ev.z + (ev.ez - ev.z) * k, n: 2, frame: F.GLOW, color: 0xffffff, color2: D.color, size: 0.4, life: 0.5, speed: 2, up: 2 }); }
  }
}
