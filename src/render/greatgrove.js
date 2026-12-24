// (2.45.0) The Spirit of the Grove's own tree. Her ultimate was a small figure in a small light: now a great tree of the grove comes up behind her,
// flowers open in the ground round it, and the thorns that fly on their own leave its crown. It stands where it grew; if she goes far, it
// sinks and comes up again beside her. (The tree and the flowers are the nature kit's: naturekit.js.)
import * as THREE from 'three';
import { kitSpecies, kitTexture } from './naturekit.js';
import { heightTex, T_HALF, T_SIZE } from './terrain.js';
import { F } from './vfx.js';

const TALL = 6.6, OFF = [-4.6, -2.2], FAR = 13, BLOOMS = 70, RING = 5.2;
const VERT = `
attribute vec3 color; varying vec3 vC, vN, vV; varying vec2 vUv2; varying float vY; uniform float uTime, uSway, uK;
void main() {
  vUv2 = uv; vC = color; vY = position.y; vec3 p = position; float up = max(0.0, p.y);
  p.x += sin(uTime * 1.1 + p.y * 3.0) * 0.012 * up * uSway; p.z += cos(uTime * 0.9 + p.x * 4.0) * 0.010 * up * uSway;
  p.xz *= mix(0.55, 1.0, uK); vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(p, 1.0); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`;
const FRAG = `
varying vec3 vC, vN, vV; varying vec2 vUv2; varying float vY; uniform sampler2D uMap; uniform float uK, uTime, uLeaf, uHot;
void main() {
  vec4 t = texture2D(uMap, vUv2); if (uLeaf > 0.5 && t.a < 0.5) discard;
  float line = uK * 1.15 - 0.05; if (vY > line) discard;
  float edge = smoothstep(line - 0.12, line, vY) * step(uK, 0.98), rim = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.0);
  float sap = smoothstep(0.72, 1.0, sin(vY * 14.0 - uTime * 3.2) * 0.5 + 0.5);
  float lum = dot(t.rgb, vec3(0.34));
  vec3 bark = mix(vec3(0.03, 0.035, 0.02), vec3(0.20, 0.22, 0.11), lum) + vec3(0.75, 1.0, 0.35) * (sap * 0.40 + rim * 0.16);
  float lit = smoothstep(0.05, 0.34, vC.g) * (0.65 + 0.5 * lum), glint = pow(max(0.0, sin(vUv2.x * 21.0 + vY * 17.0 + uTime * 1.3)), 24.0);
  vec3 leaf = mix(vec3(0.010, 0.055, 0.030), vec3(0.25, 0.50, 0.13), clamp(lit, 0.0, 1.0)) + vec3(1.0, 0.85, 0.35) * ((0.05 + 0.16 * uHot) * lit + glint * 0.55 * lit) + vec3(0.35, 0.6, 0.2) * rim * 0.12;
  vec3 c = mix(bark, leaf, uLeaf) + vec3(1.0, 1.0, 0.6) * edge * 1.4;
  gl_FragColor = vec4(c, (uLeaf > 0.5 ? 0.86 : 0.92) * smoothstep(0.0, 0.15, uK));
}`;
// the flowers: open faces turned up to the light (the kit's own painted ones), each a little after the last, from the trunk out
const FACES = [[0.0, 0.545, 0.47, 0.455], [0.555, 0.55, 0.43, 0.44], [0.335, 0.305, 0.37, 0.365], [0.645, 0.0, 0.355, 0.415]]; // cream, violet, pink, yellow (red is the colour of danger here)
const BLOOM_V = `
attribute vec4 aAt; attribute vec4 aFace; uniform sampler2D awHeight; uniform float uK, uTime; varying vec2 vUv2; varying float vSh;
void main() {
  vUv2 = aFace.xy + uv * aFace.zw; float k = clamp((uK * 1.5 - aAt.w * 0.5) / 0.35, 0.0, 1.0); k = k * k * (3.0 - 2.0 * k) * (1.0 + 0.35 * sin(k * 3.14159));
  float a = aAt.z * 6.283, s = 0.50 + 0.42 * fract(aAt.z * 7.3); vec3 p = position * s * k; p.y += dot(position.xz, position.xz) * 0.5 * s * k; p.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xz; p.y += p.z * 0.35 + (0.16 + 0.22 * fract(aAt.z * 3.7)) * k; p.x += sin(uTime * 1.5 + aAt.x) * 0.03;
  vSh = 0.62 + 0.75 * length(position.xz); vec4 w = modelMatrix * vec4(p + vec3(aAt.x, 0.0, aAt.y), 1.0); w.y = p.y + texture2D(awHeight, (w.xz + ${T_HALF.toFixed(1)}) / ${T_SIZE.toFixed(1)}).r; gl_Position = projectionMatrix * viewMatrix * w; }`;
const BLOOM_F = `varying vec2 vUv2; varying float vSh; uniform sampler2D uMap; void main() { vec4 t = texture2D(uMap, vUv2); if (t.a < 0.45) discard; gl_FragColor = vec4(t.rgb * vSh, 1.0); }`;

function grow(R, v) {
  const sp = kitSpecies('willow', { seed: 2 }), faces = kitTexture('Flowers');
  if (!sp) return false;
  v.g = new THREE.Group(); v.mats = []; v.u = { uK: { value: 0 }, uTime: { value: 0 }, uHot: { value: 0 } };
  for (const L of sp.layers) {
    const leaf = !L.mat.startsWith('Bark_');
    const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...v.u, uSway: { value: leaf ? 1.6 : 0.7 }, uLeaf: { value: leaf ? 1 : 0 }, uMap: { value: kitTexture(L.mat) } }, transparent: true, side: THREE.DoubleSide });
    const m = new THREE.Mesh(L.geo, mat); m.scale.setScalar(TALL); m.renderOrder = 6; m.frustumCulled = false; v.g.add(m); v.mats.push(mat);
  }
  if (faces) {
    const at = new Float32Array(BLOOMS * 4), fc = new Float32Array(BLOOMS * 4), q = new THREE.PlaneGeometry(1, 1, 4, 4).rotateX(-Math.PI / 2), g = new THREE.InstancedBufferGeometry();
    for (let i = 0; i < BLOOMS; i++) { const a = i * 2.39996, r = 1.1 + (RING - 1.1) * Math.sqrt((i + 0.5) / BLOOMS) + ((i * 0.618) % 1) * 0.5; at.set([Math.cos(a) * r, Math.sin(a) * r, (i * 0.381) % 1, r / (RING + 0.5)], i * 4); fc.set(FACES[(i * 7 + (i >> 2)) % 4], i * 4); }
    for (const k of ['position', 'uv']) g.setAttribute(k, q.attributes[k]); g.setIndex(q.index);
    g.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4)); g.setAttribute('aFace', new THREE.InstancedBufferAttribute(fc, 4)); g.instanceCount = BLOOMS;
    const mat = new THREE.ShaderMaterial({ vertexShader: BLOOM_V, fragmentShader: BLOOM_F, uniforms: { ...v.u, uMap: { value: faces }, awHeight: { value: heightTex } }, side: THREE.DoubleSide });
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; v.g.add(m); v.mats.push(mat); v.geos = [g];
  }
  R.scene.add(v.g);
  return true;
}
function gone(R, v) { if (v.g) { R.scene.remove(v.g); for (const m of v.mats) m.dispose(); for (const g of v.geos || []) g.dispose(); v.g = null; } }

/** The trees of every Spirit of the Grove: her own, and her friends'. */
export function syncGroves(R, world, dt) {
  const S = (R.groves ||= new Map()), me = world.player, who = [];
  if (me && !me.dead && me.form && me.form.id === 'grovekeeper') who.push(['me', me.x, me.z]);
  for (const a of world.allies ? world.allies() : []) if (a.form === 'grovekeeper' && !a.dead && !a.troop) who.push([a.pid, a.x, a.z]);
  if (!who.length && !S.size) return;
  const V = R.vfx, q = V ? Math.max(0.5, V.quality) : 1;
  for (const [id, x, z] of who) {
    let v = S.get(id);
    if (v && Math.hypot(v.hx0 - x, v.hz0 - z) > FAR) { S.set(id + ':old' + Math.round(v.t * 10), v); v = null; }
    if (!v) {
      v = { x: x + OFF[0], z: z + OFF[1], hx0: x, hz0: z, k: 0, t: 0, hot: 0, drop: 0 }; S.set(id, v); grow(R, v);
      if (V) { V.decal({ x: v.x, z: v.z, kind: 'sun', size: 7, color: 0x9be05a, dur: 1.6, alpha: 0.5, spin: 0.6 }); V.ring({ x: v.x, z: v.z, r0: 0.6, r1: RING, color: 0xd8ffa0, dur: 0.7, thick: 0.08 }); V.emit({ x: v.x, y: V.h(v.x, v.z) + 0.3, z: v.z, n: Math.round(26 * q), frame: F.LEAF, color: 0xe0ffa0, color2: 0x4a9a3a, size: 0.45, life: 1.2, speed: 6, up: 7, grav: 7, spin: 5 }); }
    }
    v.on = true;
  }
  for (const [id, v] of S) {
    v.t += dt; v.k = v.on ? Math.min(1, v.k + dt / 1.1) : v.k - dt / 0.7; v.on = false; v.hot = Math.max(0, v.hot - dt * 4);
    if (v.k <= 0 && v.t > 0.1) { gone(R, v); S.delete(id); continue; }
    if (!v.g) continue;
    const e = v.k * v.k * (3 - 2 * v.k), y = V ? V.h(v.x, v.z) : 0;
    v.g.position.set(v.x, y, v.z); v.u.uK.value = e; v.u.uTime.value = v.t; v.u.uHot.value = v.hot;
    if (V && v.k > 0.9 && (v.drop += dt * 5 * q) > 1) { v.drop = 0; const a = Math.random() * 6.283, r = Math.random() * 3; V.emit({ x: v.x + Math.cos(a) * r, y: y + TALL * (0.55 + Math.random() * 0.3), z: v.z + Math.sin(a) * r, n: 1, frame: F.LEAF, color: 0xf0ffb0, color2: 0x86c850, size: 0.3, size1: 0.22, life: 2.6, speed: 0.6, grav: 0.9, drag: 0.4, spin: 3 }); }
  }
}

/** A thorn from the crown to (tx, tz). False if the tree is not up yet (it comes from her then, as it did). */
export function groveThorn(R, id, tx, tz) {
  const v = R.groves && R.groves.get(id), V = R.vfx;
  if (!v || !v.g || !V || v.k < 0.7) return false;
  const a = Math.atan2(tz - v.z, tx - v.x) + (Math.random() - 0.5) * 1.2, x = v.x + Math.cos(a) * 1.6, z = v.z + Math.sin(a) * 1.6, y = V.h(v.x, v.z) + TALL * (0.5 + Math.random() * 0.22), T = 0.2;
  v.hot = 1;
  V.emit({ x, y, z, n: 1, always: true, frame: F.SHARD, color: 0xf6ffd0, color2: 0x8fe04a, size: 0.42, size1: 0.3, life: T, vx: (tx - x) / T, vz: (tz - z) / T, vy: (V.h(tx, tz) + 1.1 - y) / T, stretch: 3.2, fadePow: 0.4 });
  V.emit({ x, y, z, n: 2, frame: F.LEAF, color: 0xd8ff90, color2: 0x4a9a3a, size: 0.3, life: 0.6, speed: 2, up: 1, grav: 3, spin: 5 });
  V.emit({ x: tx, y: V.h(tx, tz) + 1.1, z: tz, n: 3, frame: F.SPARK ?? 1, color: 0xeaffb0, color2: 0x7ac04a, size: 0.3, life: 0.25, speed: 6, up: 2, stretch: 1.4 });
  return true;
}
