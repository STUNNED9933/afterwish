// (2.87.0) What lies on the ground after a fight. Ko Ko, 29 December 2026: "i would like gear drops to look cooler the higher level they are, killing the broken circle boss only to get lame looking drops is a missed
// opportunity for players to get excitement ... Please make sure to use real good proper effects to make it look cool rather than drawn effects like in the past for immortal gear, and no excess beacon of light unless
// you think it is worthy." Every drop had a cylinder of light and a flat ring; an Immortal three wire hoops, twelve flat rays and two cylinders.
//
// The thing itself is the show, lit and larger the better it is, and what is round it is light, fire and sparks:
//   Common, Uncommon   the thing, and a little of its colour on the ground
//   Rare, Epic         it breathes light; motes of its colour climb off it
//   Mythic, Ancient    it burns in its own colour: a slow whirl of sparks round it, rays behind it, a glint now and then; it lands with a thud
//   Immortal           golden fire. It is thrown high, it breaks the ground where it falls, and it goes on burning
//   Eternal            white and crimson, the fire of an Immortal and more, shards of glass in the air round it, and the one pillar of light there is: only the Granted drop these
import * as THREE from 'three';
import { F } from './vfx.js';
const NOISE = `float h1(float n) { return fract(sin(n) * 43758.5453); } float n1(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h1(i), h1(i + 1.0), f); }
  float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }`;
const V_UV = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
/** Light standing out from behind it: rays that come and go, soft to nothing at the edge. Faces the camera. */
const RAYS = `uniform vec3 uCol; uniform vec3 uHot; uniform float uT; uniform float uA; varying vec2 vUv; ${NOISE}
  void main() { vec2 p = vUv * 2.0 - 1.0; float r = length(p), a = atan(p.y, p.x) / 6.28318 + 0.5; float k = 0.0;
    for (int i = 0; i < 2; i++) { float s = i == 0 ? 11.0 : 23.0, d = i == 0 ? 1.0 : -1.0, x = a * s + d * uT * 0.35, w = fract(a) * s; float q = mix(n1(x), n1(x - s), smoothstep(0.92, 1.0, a)); k += smoothstep(0.45, 0.95, q) * (i == 0 ? 0.75 : 0.45); }
    float body = exp(-r * r * 9.0), fall = pow(max(0.0, 1.0 - r), 1.7); float v = (k * fall + body * 0.8) * uA; gl_FragColor = vec4(mix(uCol, uHot, clamp(body * 1.3, 0.0, 1.0)) * v, 1.0); }`;
/** A pool of light on the ground, uneven and slowly moving, as light through water is. */
const POOL = `uniform vec3 uCol; uniform float uT; uniform float uA; varying vec2 vUv; ${NOISE}
  void main() { vec2 p = vUv * 2.0 - 1.0; float r = length(p), n = n2(p * 3.0 + vec2(uT * 0.25, -uT * 0.18)) * 0.6 + n2(p * 7.0 - vec2(uT * 0.3, uT * 0.21)) * 0.4; float v = pow(max(0.0, 1.0 - r), 1.5) * (0.45 + 0.9 * n) * uA; gl_FragColor = vec4(uCol * v, 1.0); }`;
/** (the Eternal's) A pillar of light with smoke moving up through it; its sides soft, its top lost. */
const PILLAR_V = 'varying vec2 vUv; varying float vF; void main() { vUv = uv; vec3 n = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vF = abs(dot(n, normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }';
const PILLAR = `uniform vec3 uCol; uniform vec3 uHot; uniform float uT; uniform float uA; varying vec2 vUv; varying float vF; ${NOISE}
  void main() { float a = vUv.x * 6.28318; vec2 c = vec2(cos(a), sin(a)); float n = n2(c * 1.8 + vec2(0.0, vUv.y * 9.0 - uT * 1.6)) * 0.6 + n2(c * 4.0 + vec2(uT * 0.4, vUv.y * 22.0 - uT * 3.4)) * 0.4; float s = smoothstep(0.3, 0.8, n);
    float v = pow(vF, 2.4) * (0.35 + s) * smoothstep(0.0, 0.05, vUv.y) * pow(1.0 - vUv.y, 1.6) * uA; gl_FragColor = vec4(mix(uCol, uHot, s * vF) * v, 1.0); }`;
const GEO = {}; const geo = (k, make) => (GEO[k] ||= Object.assign(make(), { userData: { keep: true } }));
const glow = (frag, vert, col, hot, side = THREE.DoubleSide) => new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, side, blending: THREE.AdditiveBlending, uniforms: { uCol: { value: new THREE.Color(col) }, uHot: { value: new THREE.Color(hot) }, uT: { value: 0 }, uA: { value: 0 } } });
/** By rarity: how large it is, how high it is thrown and for how long, and how much of each effect. */
export const LOOK = [
  { size: 0.92, high: 1.2, air: 0.45, pool: 0.35, r: 0.9 },
  { size: 0.96, high: 1.4, air: 0.45, pool: 0.5, r: 1.0 },
  { size: 1.0, high: 1.7, air: 0.5, pool: 0.75, r: 1.15, motes: 0.1, breathe: 0.12 },
  { size: 1.06, high: 2.0, air: 0.55, pool: 0.95, r: 1.3, motes: 0.2, breathe: 0.18, rays: 0.25 },
  { size: 1.12, high: 2.5, air: 0.62, pool: 1.1, r: 1.5, motes: 0.25, breathe: 0.25, rays: 0.5, whirl: 0.35, glint: 1.6, thud: 1 },
  { size: 1.2, high: 3.0, air: 0.7, pool: 1.3, r: 1.75, motes: 0.3, breathe: 0.3, rays: 0.75, whirl: 0.6, glint: 1.2, thud: 2 },
  { size: 1.42, high: 5.2, air: 0.95, pool: 1.05, r: 2.5, motes: 0.35, breathe: 0.4, rays: 1.25, whirl: 0.7, glint: 0.7, fire: 1, thud: 3 },
  { size: 1.62, high: 7.5, air: 1.15, pool: 1.2, r: 3.1, motes: 0.45, breathe: 0.45, rays: 1.5, whirl: 1, glint: 0.5, fire: 1.5, pillar: 1, thud: 4 },
];
const tierOf = (item) => (item.struck && item.rarity < 6 ? 6 : Math.max(0, Math.min(7, item.rarity | 0))); // (a Wishstruck piece is an event, whatever it is)
/** What is round a drop: made once, hung on its group. */
export function lootGlow(item, color) {
  const T = tierOf(item), L = LOOK[T], eternal = T >= 7, col = eternal ? new THREE.Color(0xff3348) : color, hot = eternal ? new THREE.Color(0xffffff) : color.clone().lerp(new THREE.Color(0xffffff), T >= 6 ? 0.75 : 0.5), g = new THREE.Group();
  const pool = new THREE.Mesh(geo('pool', () => new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2)), glow(POOL, V_UV, col, hot)); pool.position.y = 0.05; pool.scale.setScalar(L.r); g.add(pool);
  let rays = null, pillar = null; if (L.rays) { rays = new THREE.Mesh(geo('rays', () => new THREE.PlaneGeometry(2, 2)), glow(RAYS, V_UV, col, hot)); rays.scale.setScalar(1.15 + L.rays * 0.95); rays.position.y = 0.95; rays.renderOrder = 1; g.add(rays); }
  if (L.pillar) { pillar = new THREE.Mesh(geo('pillar', () => new THREE.CylinderGeometry(0.75, 0.5, 11, 28, 1, true).translate(0, 5.5, 0)), glow(PILLAR, PILLAR_V, col, hot)); g.add(pillar); }
  return { group: g, pool, rays, pillar, L, T, col: col.getHex(), hot: hot.getHex(), eternal, glint: 0.4, landed: false, lit: 0 };
}
/** It comes down. */
function thud(R, V, G, x, z) {
  const { T, L, col, hot, eternal } = G, n = L.thud || 0; if (!V) return;
  V.emit({ x, y: 0.2, z, n: 5 + T * 3, frame: F.SMOKE, smoke: true, color: 0xb8a888, alpha: 0.4, size: 0.5 + T * 0.08, size1: 1.3 + T * 0.2, life: 0.55, speed: 2 + T * 0.8, up: 0.5, drag: 2.6 }); V.emit({ x, y: 0.3, z, n: 4 + T * 4, frame: F.SPARK, color: hot, color2: col, size: 0.22 + T * 0.03, life: 0.4 + T * 0.05, speed: 3 + T, up: 3 + T * 0.6, grav: 11, stretch: 1.6 });
  if (!n) return; V.decal({ x, z, kind: 'crack', size: 1.6 + n * 1.1, color: col, dur: n >= 3 ? 4.5 : 1.6, alpha: 0.25 + n * 0.07 }); V.emit({ x, y: 0.9, z, n: 1, frame: F.GLOW, color: hot, size: 2 + n * 1.2, life: 0.2, always: true }); const near = R.hero ? Math.hypot(R.hero.group.position.x - x, R.hero.group.position.z - z) : 99; if (near < 26) R.shake = Math.max(R.shake || 0, n * 0.1 * (1 - near / 30));
  if (n < 3) return; V.impact({ x, z, radius: eternal ? 3.2 : 2.4, color: col, color2: eternal ? 0x7a0818 : 0x9a4a06, kind: 'scorch', dust: true });
  V.emit({ x, y: 0.4, z, n: eternal ? 90 : 56, frame: F.EMBER, color: hot, color2: col, size: 0.42, life: 1.5, speed: 7, up: eternal ? 13 : 10, grav: 8, drag: 1.2, spin: 4 }); V.emit({ x, y: 0.4, z, n: eternal ? 40 : 26, frame: F.FLAME, color: hot, color2: col, size: 1.3, size1: 0.2, life: 0.55, speed: 5, up: 4, drag: 1.6 });
  if (eternal) V.later(0.16, () => { V.disc({ x, z, r0: 0.6, r1: 8, color: 0xffffff, dur: 0.8, alpha: 0.5 }); V.emit({ x, y: 0.6, z, n: 40, frame: F.SHARD, color: 0xffffff, color2: col, size: 0.4, life: 1.4, speed: 6, up: 9, grav: 10, spin: 9 }); });
}
/** Each frame. `y` is where the thing itself hangs; `up` how high it still is in its throw; `down` true once it has landed. */
export function lootStep(R, G, x, z, y, up, down, dt, seed, crowd) {
  const V = R.vfx, { L, T, col, hot, eternal } = G, t = R.time + seed * 1.7, q = crowd * (V ? Math.max(0.4, V.quality || 1) : 0), chance = (r) => Math.random() < r * dt * 60 * q;
  if (down && !G.landed) { G.landed = true; if (up !== -1) thud(R, V, G, x, z); } G.lit = Math.min(1, G.lit + (down ? dt * 3 : 0)); const breath = 0.5 + 0.5 * Math.sin(t * (T >= 6 ? 2.6 : 1.8));
  G.pool.material.uniforms.uT.value = t; G.pool.material.uniforms.uA.value = 0.55 * L.pool * (0.75 + 0.35 * breath) * G.lit;
  if (G.rays) { G.rays.position.y = y + up; G.rays.quaternion.copy(R.camera.quaternion); G.rays.material.uniforms.uT.value = t; G.rays.material.uniforms.uA.value = L.rays * 0.5 * (0.7 + 0.4 * breath) * (0.5 + 0.5 * G.lit); }
  if (G.pillar) { G.pillar.material.uniforms.uT.value = t; G.pillar.material.uniforms.uA.value = 0.6 * G.lit * (0.8 + 0.25 * breath); G.pillar.scale.set(0.9 + 0.1 * breath, 1, 0.9 + 0.1 * breath); }
  if (!V || !q) return;
  if (!down) { if (T >= 2) V.emit({ x, y: y + up, z, n: T >= 6 ? 4 : T >= 4 ? 2 : 1, frame: T >= 6 ? F.FLAME : F.SPARK, color: hot, color2: col, size: 0.25 + T * 0.07, size1: 0.05, life: 0.35 + T * 0.03, speed: 0.8, spread: 0.12 }); return; } // the tail of its throw
  if (L.motes && chance(L.motes)) { const a = Math.random() * 6.283, r = L.r * 0.55 * Math.sqrt(Math.random()); V.emit({ x: x + Math.cos(a) * r, y: 0.15, z: z + Math.sin(a) * r, n: 1, frame: F.DOT, color: hot, color2: col, size: 0.16 + T * 0.015, size1: 0.02, life: 1.3, speed: 0.15, up: 1.1 + T * 0.18, swirl: 1.5, cx: x, cz: z }); }
  if (L.whirl) { const a = t * 2.6; for (let i = 0; i < 2; i++) if (chance(L.whirl)) { const b = a + i * Math.PI, r = 0.75 + 0.12 * Math.sin(t * 3 + i); V.emit({ x: x + Math.cos(b) * r, y: y - 0.25 + 0.4 * Math.sin(t * 1.9 + i * 3), z: z + Math.sin(b) * r, n: 1, frame: F.SPARK, color: hot, color2: col, size: 0.3, size1: 0.05, life: 0.5, speed: 1.6, dir: b + Math.PI / 2, cone: 0.1, up: 0.25, stretch: 1.4 }); } }
  if (L.glint && (G.glint -= dt) <= 0) { G.glint = L.glint * (0.7 + Math.random() * 0.8); V.emit({ x: x + (Math.random() - 0.5) * 0.6, y: y + (Math.random() - 0.3) * 0.7, z: z + (Math.random() - 0.5) * 0.6, n: 1, frame: F.STAR, color: 0xffffff, size: 0.75 + T * 0.07, size1: 0.1, life: 0.32, speed: 0, spin: 3, always: true }); }
  if (L.fire) {
    for (let i = 0; i < 2; i++) if (chance(0.8 * L.fire)) { const a = Math.random() * 6.283, r = 0.18 + Math.random() * 0.34; V.emit({ x: x + Math.cos(a) * r, y: y - 0.55 + Math.random() * 0.3, z: z + Math.sin(a) * r, n: 1, frame: F.FLAME, color: hot, color2: col, size: 0.95 + Math.random() * 0.55, size1: 0.1, life: 0.55, speed: 0.3, up: 2.7, alpha: 0.8 }); }
    if (chance(0.22 * L.fire)) V.emit({ x, y: y - 0.2, z, n: 1, frame: F.EMBER, color: hot, color2: col, size: 0.24, life: 1.9, speed: 0.9, up: 3.1, grav: -0.4, drag: 0.6, spread: 0.6, swirl: 1.2, cx: x, cz: z });
    if ((G.crack = (G.crack ?? 3.8) - dt) <= 0) { G.crack = 3.4; V.decal({ x, z, kind: 'crack', size: eternal ? 4.2 : 3.2, color: eternal ? 0xa01028 : 0xc07a10, dur: 4.4, fadeIn: 0.8, alpha: 0.24 }); } // the ground under it stays broken, and glows
  }
  if (eternal) { if (chance(0.14)) { const a = Math.random() * 6.283; V.emit({ x: x + Math.cos(a) * 1.6, y: 0.4 + Math.random() * 2, z: z + Math.sin(a) * 1.6, n: 1, frame: F.SHARD, color: 0xffffff, color2: col, size: 0.3, life: 1.7, speed: 2, dir: a + Math.PI / 2, cone: 0.1, up: 0.7, spin: 5 }); } if ((G.beat = (G.beat ?? 1.4) - dt) <= 0) { G.beat = 1.7; V.disc({ x, z, r0: 0.5, r1: 4.6, color: col, dur: 0.9, alpha: 0.35 }); } }
}
