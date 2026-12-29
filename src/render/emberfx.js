// (2.88.0) What the Pyromancer's new kit looks like (sim/emberwork.js). Every key has a shape of its own: a leaning funnel of fire, a jet, a mountain, a ball that boils and goes out, a sun. All of it is one fire (the shader
// below: it boils, it goes dark at its edges and comes apart as it dies), so it reads as hers, and on snow as well as at night. No drawn lines, no rings.
import * as THREE from 'three';
import { F } from './vfx.js';
import { heightAt } from './terrain.js';

const HOT = 0xfff0b0, ORANGE = 0xff8a20, RED = 0xff2a08, TAU = Math.PI * 2, clamp = (v) => Math.max(0, Math.min(1, v));
const shake = (R, ev, k) => { if (ev.ally) k *= 0.35; R.shake = Math.max(R.shake || 0, k); };
const swing = (R, ev, move, dur) => { const an = ev.ally ? R.allyAnim && R.allyAnim(ev.hero) : R.heroAnim; if (an && !ev.echo && !ev.auto) { an.move = move; an.swing = 0; an.swingDur = dur; } };
const bodyOf = (R, ev) => { if (ev.ally) { const v = R.allyViews && R.allyViews.get(ev.hero); return v && v.model ? v.model.group : null; } return R.hero ? R.hero.group : null; };
const from = (R, ev) => { const g = bodyOf(R, ev); return g ? { x: g.position.x, z: g.position.z } : { x: ev.x, z: ev.z }; };
const flames = (V, x, z, n, o = {}) => V.emit({ x, y: 0.4, z, n, frame: F.FLAME, color: HOT, color2: RED, size: 0.9, size1: 0.2, life: 0.45, speed: 2.4, up: 3.6, spread: 0.4, ...o });
const embers = (V, x, z, n, o = {}) => V.emit({ x, y: 0.9, z, n, frame: F.EMBER, color: HOT, color2: ORANGE, size: 0.34, life: 0.9, speed: 7, up: 6, grav: 9, drag: 1.2, ...o });
const smoke = (V, x, z, n, o = {}) => V.emit({ x, y: 1, z, n, frame: F.SMOKE, smoke: true, color: 0x3a2a24, alpha: 0.4, size: 1.2, size1: 3, life: 1, speed: 1.6, up: 2.4, drag: 1.4, spread: 0.6, ...o });
const scorch = (V, x, z, r, dur = 1.8) => V.decal({ x, z, kind: 'scorch', size: r * 1.6, color: 0x9a2a08, dur, alpha: 0.34, additive: false });

// ---- the fire
const NOISE = `float h3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
float fbm(vec3 p) { return n3(p) * 0.55 + n3(p * 2.1 + 7.0) * 0.3 + n3(p * 4.3 + 3.0) * 0.15; }
vec3 fire(float t) { vec3 c = mix(vec3(0.16, 0.012, 0.0), vec3(0.95, 0.12, 0.01), smoothstep(0.0, 0.35, t)); c = mix(c, vec3(1.0, 0.42, 0.05), smoothstep(0.3, 0.6, t)); return mix(c, vec3(1.0, 0.86, 0.45), smoothstep(0.62, 0.95, t)); }`;
const BLEND = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
const keep = (o) => { o.userData.keep = true; return o; }; let BALL = null, FUNNEL = null, JET = null;
const ballGeo = () => (BALL ||= keep(new THREE.IcosahedronGeometry(1, 5)));
/** A ball of fire. uGone 0 to 1: it cools, and comes apart. */
function ballMat() {
  return new THREE.ShaderMaterial({ ...BLEND, side: THREE.FrontSide, uniforms: { uT: { value: Math.random() * 20 }, uGone: { value: 0 }, uSeed: { value: Math.random() * 30 }, uBoil: { value: 0.32 }, uA: { value: 1 } },
    vertexShader: `uniform float uT, uSeed, uBoil, uGone; varying vec3 vP; varying float vN, vF; ${NOISE} void main() { vP = position; vN = fbm(position * 1.7 + vec3(uSeed, -uT * 1.6, uSeed)); vec3 p = position * (1.0 - uBoil * 0.5 + uBoil * 1.6 * vN); vec4 v = modelViewMatrix * vec4(p, 1.0); vF = abs(dot(normalize(normalMatrix * normal), normalize(-v.xyz))); gl_Position = projectionMatrix * v; }`,
    fragmentShader: `uniform float uT, uSeed, uGone, uA; varying vec3 vP; varying float vN, vF; ${NOISE} void main() { float f = fbm(vP * 4.6 + vec3(uSeed, -uT * 3.2, 0.0)), q = fbm(vP * 11.0 + vec3(0.0, -uT * 5.0, uSeed)), t = f * 0.7 + q * 0.4 + vN * 0.3 + vF * 0.34 - 0.2 - uGone * 0.62; float w = f * 0.62 + q * 0.34 + vF * 0.22, hole = smoothstep(uGone * 1.12 - 0.12, uGone * 1.12 + 0.05, w), a = hole * smoothstep(0.12, 0.7, vF + (q - 0.5) * 0.7) * uA; gl_FragColor = vec4(fire(t) * a * (1.1 + 0.5 * smoothstep(0.6, 1.0, t)), a * mix(0.85, 0.6, uGone)); }` });
}
/** It goes up: a ball of fire that swells, boils, cools and comes apart, and what it throws. */
export function boom(V, x, z, r, o = {}) {
  const m = new THREE.Mesh(ballGeo(), ballMat()), U = m.material.uniforms, dur = (o.dur ?? 0.42 + r * 0.03) * 0.92, y = o.y ?? r * 0.32, g = heightAt(x, z), q = V.quality ?? 1; let t = -(o.wait || 0); m.renderOrder = 7; m.frustumCulled = false; m.visible = false; m.rotation.y = Math.random() * TAU; V.scene.add(m); let lit = false;
  V.items.push({ update: (dt) => {
    t += dt; if (t < 0) return true; if (!lit) { lit = true; V.emit({ x, y: y + 0.4, z, n: 1, frame: F.GLOW, color: ORANGE, size: r * 1.3, size1: r * 2, life: 0.14, always: true }); embers(V, x, z, Math.round((6 + r * 4) * q), { y, speed: r * 2.6, up: 3 + r * 1.6 }); if (!o.quiet) { flames(V, x, z, Math.round(4 + r * 3), { speed: r * 2, up: r * 1.3, spread: r * 0.3, size: 0.7 + r * 0.14 }); smoke(V, x, z, Math.round(2 + r), { size1: r * 0.8, speed: r * 0.7 }); } if (o.ground !== false) scorch(V, x, z, r); }
    const k = t / dur; if (k >= 1) { V.scene.remove(m); m.material.dispose(); return false; } const s = r * (o.tall ? 0.6 : 0.7) * (1 - Math.pow(1 - Math.min(1, k * 2.4), 3)) * (1 + k * 0.12); m.visible = true; m.scale.set(s, s * (o.tall ?? 0.82), s); m.position.set(x, g + y + k * r * 0.35, z); U.uT.value += dt * 1.6; U.uGone.value = clamp((k - 0.1) / 0.9); return true;
  } });
}
/** A ball of fire on its way: from a to b in `secs`, over `arc` metres of air, `side` metres round the way. */
function thrown(V, a, b, secs, o = {}) {
  const m = new THREE.Mesh(ballGeo(), ballMat()), U = m.material.uniforms, dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1, s0 = o.size || 0.5; let t = -(o.wait || 0); m.renderOrder = 7; m.frustumCulled = false; m.visible = false; U.uBoil.value = 0.5; V.scene.add(m);
  V.items.push({ update: (dt) => {
    t += dt; if (t < 0) return true; const k = t / secs; if (k >= 1) { V.scene.remove(m); m.material.dispose(); if (o.end) o.end(); return false; }
    const e = o.even ? k : k * k * 0.35 + k * 0.65, w = Math.sin(k * Math.PI), sx = (o.side || 0) * w, x = a.x + dx * e - (dz / L) * sx, z = a.z + dz * e + (dx / L) * sx, y = (o.y0 ?? 1.2) + ((o.y1 ?? 0.9) - (o.y0 ?? 1.2)) * k + (o.arc || 0) * w; m.visible = true; m.position.set(x, y + heightAt(x, z), z); const s = s0 * Math.min(1, 0.4 + k * 5); m.scale.setScalar(s); U.uT.value += dt * 3;
    V.emit({ x, y, z, n: o.big ? 5 : 2, frame: F.FLAME, color: HOT, color2: RED, size: s0 * 1.9, size1: 0.12, life: o.big ? 0.42 : 0.28, speed: 0.8, up: 0.8, spread: s0 * 0.5 }); if (o.rock) V.emit({ x, y, z, n: 1, frame: F.SMOKE, smoke: true, color: 0x2a201c, alpha: 0.4, size: 0.5, size1: 1.1, life: 0.6 }); else V.emit({ x, y, z, n: 1, frame: F.EMBER, color: HOT, color2: ORANGE, size: 0.26, life: 0.5, speed: 1.6, grav: 3 }); return true;
  } });
}

// ---- W: the whirl
function funnelGeo() {
  if (FUNNEL) return FUNNEL; const N = 40, M = 26, P = [], T = [], I = []; for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { P.push(i / N, j / M, 0); T.push(i / N, j / M); } for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; I.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); return (FUNNEL = keep(g));
}
function funnelMat(turn, back) {
  return new THREE.ShaderMaterial({ ...BLEND, side: back ? THREE.BackSide : THREE.FrontSide, uniforms: { uT: { value: 0 }, uR: { value: 2.5 }, uH: { value: 4 }, uIn: { value: 0 }, uTurn: { value: turn }, uLean: { value: new THREE.Vector2() }, uDim: { value: back ? 0.72 : 1 } },
    vertexShader: `uniform float uT, uR, uH, uTurn; uniform vec2 uLean; varying vec2 vUv; varying float vF; void main() { vUv = uv; float y = uv.y, a = uv.x * 6.28318, r = uR * (0.2 + 0.85 * pow(y, 1.15) + 0.3 * exp(-y * 16.0)) * (1.0 + 0.07 * sin(a * 3.0 - uT * 9.0 + y * 8.0)); vec2 c = uLean * y * y + vec2(sin(uT * 2.6 + y * 5.0), cos(uT * 2.1 + y * 4.0)) * 0.16 * y * uR * 0.4; vec3 p = vec3(cos(a) * r + c.x, y * uH, sin(a) * r + c.y); vec4 v = modelViewMatrix * vec4(p, 1.0); vec3 n = normalize(normalMatrix * vec3(cos(a), -0.35, sin(a))); vF = abs(dot(n, normalize(-v.xyz))); gl_Position = projectionMatrix * v; }`,
    fragmentShader: `uniform float uT, uIn, uTurn, uDim; varying vec2 vUv; varying float vF; ${NOISE} void main() { float a = vUv.x * 6.28318, y = vUv.y, w = a + y * 4.6 * uTurn - uT * 5.5 * uTurn; vec3 p = vec3(cos(w) * 1.3, y * 3.4 - uT * 1.1, sin(w) * 1.3); float s = fbm(vec3(p.x * 1.2, p.y * 2.6, p.z * 1.2)), b = fbm(p * 3.2 + 5.0), t = s * 0.85 + b * 0.35; float arm = 0.5 + 0.5 * sin(3.0 * (a + (y * 4.6 - uT * 5.5) * uTurn) + b * 2.0); float gone = 0.3 + 0.3 * pow(y, 1.8) + 0.3 * arm + (1.0 - uIn); float m = smoothstep(gone - 0.06, gone + 0.16, t); float al = m * (0.55 + 0.45 * vF) * smoothstep(0.0, 0.04, y) * smoothstep(0.36, 0.56, t); gl_FragColor = vec4(fire((t - 0.34) * 1.7 + 0.12 * (1.0 - y)) * al * uDim * 1.15, al * 0.72); }` });
}
/** (sigfx.js) The whirl's view. It is a place on the ground; the fire is its own. */
export function whirlView() { const m = new THREE.Object3D(), L = [funnelMat(1, true), funnelMat(-1, false), funnelMat(1, false)].map((mat, i) => { const q = new THREE.Mesh(funnelGeo(), mat); q.frustumCulled = false; q.renderOrder = 6 + i; m.add(q); return q; }); m.userData.shells = L; m.userData.t = 0; m.userData.r = 1.2; m.userData.lean = [0, 0]; return m; }
export function whirlStep(R, pr, m, x, z, dt) {
  const U = m.userData, V = R.vfx, sp = U.at ? [(x - U.at.x) / Math.max(dt, 0.004), (z - U.at.z) / Math.max(dt, 0.004)] : [0, 0]; U.at = { x, z }; U.t += dt; U.r += ((pr.radius || 2.7) - U.r) * Math.min(1, dt * 7); for (const i of [0, 1]) U.lean[i] += (Math.max(-1.6, Math.min(1.6, -sp[i] * 0.13)) - U.lean[i]) * Math.min(1, dt * 5); const h = 3 + U.r * 1.15, on = Math.min(1, U.t / 0.25);
  m.position.set(x, heightAt(x, z) + 0.02, z); m.rotation.set(0, 0, 0); for (const [i, q] of U.shells.entries()) { const u = q.material.uniforms; u.uT.value = U.t * (i === 2 ? 1.35 : 1) + i * 3; u.uR.value = U.r * (i === 2 ? 0.55 : 1); u.uH.value = h * (i === 2 ? 1.12 : 1); u.uIn.value = on; u.uLean.value.set(U.lean[0], U.lean[1]); }
  if (!V) return; const n = 2 + (pr.n || 0); for (let i = 0; i < n; i++) { const a = Math.random() * TAU, r = U.r * (0.75 + Math.random() * 0.5); V.emit({ x: x + Math.cos(a) * r, y: 0.25 + Math.random() * 0.5, z: z + Math.sin(a) * r, n: 1, frame: F.FLAME, color: HOT, color2: RED, size: 0.75, size1: 0.12, life: 0.42, vx: -Math.sin(a) * 7, vz: Math.cos(a) * 7, up: 3.4 }); }
  if (Math.random() < 0.5) { const a = Math.random() * TAU, y = 0.5 + Math.random() * h, r = U.r * (0.4 + y / h * 0.6); V.emit({ x: x + Math.cos(a) * r, y, z: z + Math.sin(a) * r, n: 1, frame: F.EMBER, color: HOT, color2: ORANGE, size: 0.3, life: 0.9, vx: -Math.sin(a) * 6, vz: Math.cos(a) * 6, up: 3 }); }
  if ((U.sc = (U.sc || 0) - dt) <= 0) { U.sc = 0.3; V.decal({ x, z, kind: 'scorch', size: U.r * 1.3, color: 0x9a2a08, dur: 0.9, alpha: 0.2, additive: false }); smoke(V, x + U.lean[0], z + U.lean[1], 1, { y: h, size: 1.4, up: 2 }); }
}

// ---- A: the volcano
let CONE = null, VEIN = null;
function coneGeo() {
  if (CONE) return CONE; const N = 30, M = 12, P = [], C = [], I = [], hash = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5; return v - Math.floor(v); }, dark = new THREE.Color(0x17110f), pale = new THREE.Color(0x3a2b25), glow = new THREE.Color(0x7a2a12), c = new THREE.Color();
  for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const y = j / M, k = i % N, a = (k / N) * TAU, rough = hash(k, j) - 0.5, rib = Math.abs(Math.sin(a * 4 + hash(3, 1) * 6)), r = j === M ? 0.16 : (1 - Math.pow(y, 0.62)) * 0.78 + 0.23 + rough * 0.1 * (1 - y * 0.6) + rib * 0.1 * (1 - y); P.push(Math.cos(a) * r, j === M ? 0.86 : y + rough * 0.05, Math.sin(a) * r); c.copy(dark).lerp(pale, clamp(hash(k + 9, j) * 0.8 + rib * 0.25)).lerp(glow, clamp((y - 0.72) * 2.4)); C.push(c.r, c.g, c.b); }
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; I.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); } const mid = P.length / 3; P.push(0, 0.83, 0); C.push(1, 0.32, 0.05); for (let i = 0; i < N; i++) I.push(M * (N + 1) + i, mid, M * (N + 1) + i + 1); let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g = g.toNonIndexed(); g.computeVertexNormals(); return (CONE = keep(g));
}
const rock = () => (VEIN ||= keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true })));
/** What runs down it: lava in the cracks, brighter toward the top. */
function veinMat() {
  return new THREE.ShaderMaterial({ ...BLEND, uniforms: { uT: { value: 0 }, uHot: { value: 1 } }, vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position * vec3(1.012, 1.006, 1.012), 1.0); }',
    fragmentShader: `uniform float uT, uHot; varying vec3 vP; ${NOISE} void main() { float a = atan(vP.z, vP.x), y = vP.y; vec3 q = vec3(vP.x * 2.6, y * 2.0 + uT * 0.1, vP.z * 2.6); float n = abs(fbm(q * 1.5) - 0.5) * 2.0 + 0.16 * n3(q * 9.0), k = 1.0 - smoothstep(0.05, 0.13 + 0.12 * y, n), run = 0.65 + 0.35 * n3(vec3(a * 3.0, y * 7.0 + uT * 2.2, 1.0)); k = max(k, smoothstep(0.84, 0.95, y)) * run; k = max(k, (1.0 - smoothstep(0.13, 0.2, length(vP.xz))) * step(0.75, y)); gl_FragColor = vec4(fire(0.32 + 0.42 * k * uHot * (0.6 + 0.6 * y)) * k * 1.2, k * 0.9); }` });
}
export function volcanoView() { const m = new THREE.Object3D(), a = new THREE.Mesh(coneGeo(), rock()), b = new THREE.Mesh(coneGeo(), veinMat()); a.castShadow = true; b.renderOrder = 5; m.add(a, b); m.userData.vein = b; m.userData.a = a; m.userData.t = 0; return m; }
export function volcanoStep(R, pr, m, x, z, dt) {
  const U = m.userData, V = R.vfx, S = (pr.radius || 4.4) * 0.62 * (pr.small ? 0.75 : 1), H = S * 1.12; U.t += dt; const k = Math.min(1, U.t / 0.3), e = 1 - Math.pow(1 - k, 3), over = k < 1 ? 1 + 0.12 * Math.sin(k * Math.PI) : 1, puff = 1 + 0.02 * Math.sin(U.t * 9) + (U.kick = Math.max(0, (U.kick || 0) - dt * 4)) * 0.06;
  m.rotation.set(0, (pr.id || 1) * 1.7, 0); m.scale.set(1, 1, 1); m.position.set(x, 0, z); U.a.scale.set(S * puff, H * e * over, S * puff); U.vein.scale.copy(U.a.scale); U.vein.position.y = heightAt(x, z); U.vein.material.uniforms.uT.value = U.t; U.vein.material.uniforms.uHot.value = 1 + U.kick;
  if (!V) return; V.emit({ x, y: H * e * 0.95, z, n: 2, frame: F.FLAME, color: HOT, color2: RED, size: 0.7 + S * 0.16, size1: 0.2, life: 0.4, speed: 0.7, up: 4.5, spread: S * 0.1 }); if (Math.random() < 0.35) embers(V, x, z, 1, { y: H, speed: 2.6, up: 7 }); if ((U.sm = (U.sm || 0) - dt) <= 0) { U.sm = 0.14; smoke(V, x, z, 1, { y: H + 0.5, size: S * 0.45, size1: S * 1.1, up: 3.2, speed: 0.6, life: 1.5, spread: 0.1 }); }
  const a = Math.random() * TAU, r = S * (0.95 + Math.random() * 0.55); flames(V, x + Math.cos(a) * r, z + Math.sin(a) * r, 1, { y: 0.2, size: 0.6, up: 1.8, speed: 0.4 });
}

// ---- R: the torrent
function jetGeo() {
  if (JET) return JET; const N = 28, M = 26, P = [], T = [], I = []; for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { P.push(j / M, 0, 0); T.push(i / N, j / M); } for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; I.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); return (JET = keep(g));
}
function jetMat(k, back) {
  return new THREE.ShaderMaterial({ ...BLEND, side: back ? THREE.BackSide : THREE.FrontSide, uniforms: { uT: { value: 0 }, uL: { value: 9.5 }, uW: { value: 5 }, uOn: { value: 0 }, uOff: { value: 0 }, uK: { value: k } },
    vertexShader: `uniform float uT, uL, uW, uK; varying vec2 vUv; varying float vF; ${NOISE} void main() { vUv = uv; float u = uv.y, a = uv.x * 6.28318, w = 0.14 + uW * uK * pow(u, 0.75) * (0.7 + 0.75 * n3(vec3(cos(a) * 1.3, u * 5.0 - uT * 9.0, sin(a) * 1.3))); vec3 p = vec3(u * uL, sin(a) * w * 0.62 + u * 0.5 * uK, cos(a) * w); vec4 v = modelViewMatrix * vec4(p, 1.0); vec3 n = normalize(normalMatrix * vec3(-0.25, sin(a), cos(a))); vF = abs(dot(n, normalize(-v.xyz))); gl_Position = projectionMatrix * v; }`,
    fragmentShader: `uniform float uT, uOn, uOff; varying vec2 vUv; varying float vF; ${NOISE} void main() { float u = vUv.y, a = vUv.x * 6.28318; vec3 p = vec3(cos(a) * 1.7, u * 6.5 - uT * 10.0, sin(a) * 1.7); float s = fbm(p), b = fbm(p * vec3(2.2, 2.0, 2.2) + 4.0), t = s * 0.75 + b * 0.45; float gone = 0.2 + 0.62 * pow(u, 1.7) + step(uOn, u) * 2.0 + smoothstep(uOff + 0.12, uOff - 0.12, u) * step(0.001, uOff) * 2.0; float m = smoothstep(gone - 0.08, gone + 0.14, t), al = m * (0.4 + 0.6 * vF); gl_FragColor = vec4(fire((t - 0.32) * 1.7 + 0.34 * pow(1.0 - u, 2.0)) * al * 1.2, al * 0.75); }` });
}
function jet(R, ev) {
  const V = R.vfx, M = R.pyJets || (R.pyJets = new Map()), id = ev.hero || 0, was = M.get(id); if (was) was.on = false; const g = new THREE.Group(), L = [[1, true], [1, false], [0.5, false]].map(([k, b], i) => { const m = new THREE.Mesh(jetGeo(), jetMat(k * 0.4, b)); m.frustumCulled = false; m.renderOrder = 6 + i; g.add(m); return m; }), J = { on: true, t: 0, off: 0 }; M.set(id, J); V.scene.add(g); let acc = 0;
  V.items.push({ update: (dt) => {
    J.t += dt; if (J.t > ev.secs + 0.1) J.on = false; if (!J.on) J.off += dt; const b = bodyOf(R, ev); if (!b || J.off > 0.3) { V.scene.remove(g); for (const m of L) m.material.dispose(); if (M.get(id) === J) M.delete(id); return false; }
    const a = Math.PI / 2 - b.rotation.y, x = b.position.x + Math.cos(a) * 0.7, z = b.position.z + Math.sin(a) * 0.7; g.position.set(x, heightAt(x, z) + 1.15 + (b.position.y || 0), z); g.rotation.y = -a; for (const [i, m] of L.entries()) { const u = m.material.uniforms; u.uT.value = J.t + i * 1.7; u.uL.value = ev.len * (i === 2 ? 0.82 : 1); u.uOn.value = Math.min(1.2, J.t / 0.16); u.uOff.value = J.off > 0 ? 0.001 + (J.off / 0.26) * 1.2 : 0; }
    if (!J.on) return true; const c = Math.cos(a), s = Math.sin(a); V.emit({ x, y: 1.15, z, n: 3, frame: F.FLAME, color: HOT, color2: RED, size: 0.5, size1: 1.5, life: 0.36, dir: a, cone: 0.3, speed: 30, up: 0.4, drag: 1.4 }); V.emit({ x: x + c * 2, y: 1.2, z: z + s * 2, n: 2, frame: F.EMBER, color: HOT, color2: ORANGE, size: 0.28, life: 0.7, dir: a, cone: 0.4, speed: 17, up: 2, grav: 5 });
    if ((acc += dt) > 0.07) { acc = 0; const d = ev.len * (0.45 + Math.random() * 0.55), q = a + (Math.random() - 0.5) * 0.6; flames(V, x + Math.cos(q) * d, z + Math.sin(q) * d, 2, { y: 0.25, up: 2.4, size: 0.8 }); smoke(V, x + c * ev.len * 0.9, z + s * ev.len * 0.9, 1, { y: 1.6, size1: 2.4 }); scorch(V, x + Math.cos(q) * d, z + Math.sin(q) * d, 1.1, 1.2); if (!ev.ally) R.shake = Math.max(R.shake || 0, 0.07); } return true;
  } }); return J;
}

// ---- X: living flame
function aflame(R, ev) {
  const V = R.vfx, M = R.pyLive || (R.pyLive = new Map()), id = ev.hero || 0; const was = M.get(id); if (was) was.on = false; const me = { on: true }; M.set(id, me); const m = new THREE.Mesh(ballGeo(), ballMat()), U = m.material.uniforms; m.frustumCulled = false; m.renderOrder = 7; U.uBoil.value = 0.7; U.uA.value = 0.72; V.scene.add(m); let t = 0, px = null, pz = null;
  V.items.push({ update: (dt) => {
    t += dt; const b = bodyOf(R, ev); if (!b || !me.on || t > (ev.secs || 4) + 0.1) { V.scene.remove(m); m.material.dispose(); if (M.get(id) === me) M.delete(id); return false; } const x = b.position.x, z = b.position.z, sp = px == null ? 0 : Math.hypot(x - px, z - pz) / Math.max(dt, 0.004), k = Math.min(1, t / 0.2), out = clamp(((ev.secs || 4) - t) / 0.3); px = x; pz = z;
    m.position.set(x, heightAt(x, z) + 1.25 + (b.position.y || 0), z); m.scale.set(1.05 * k, 1.75 * k, 1.05 * k); U.uT.value += dt * 2.6; U.uGone.value = 0.3 + 0.7 * (1 - out); V.emit({ x, y: 1.1, z, n: 4, frame: F.FLAME, color: HOT, color2: RED, size: 1.1, size1: 0.2, life: 0.5, speed: 0.8, up: 3.8, spread: 0.45, spreadY: 0.8 }); if (sp > 2) flames(V, x, z, 3, { y: 0.2, size: 1, up: 2, life: 0.7, speed: 0.6 }); embers(V, x, z, 1, { speed: 2.4, up: 4 }); return true;
  } }); return me;
}

// ---- Z: the sun it rolls
export function sunView() { const m = new THREE.Mesh(ballGeo(), ballMat()); m.frustumCulled = false; m.renderOrder = 7; m.material.uniforms.uBoil.value = 0.22; m.userData.r = 0.3; const roll = new THREE.Object3D(); m.userData.roll = roll; return m; }
export function sunStep(R, pr, m, x, z, dt, a) {
  const U = m.userData, V = R.vfx, r = pr.radius || 1.8; U.r += (r - U.r) * Math.min(1, dt * 8); m.scale.setScalar(U.r * 0.98); m.position.set(x, heightAt(x, z) + U.r * 0.86, z); m.material.uniforms.uT.value += dt * 1.4; m.rotation.set(0, -a, 0); U.spin = (U.spin || 0) - (9 * dt) / Math.max(0.6, U.r); m.rotateZ(U.spin); if (!V) return;
  for (let i = 0; i < 4; i++) { const t = Math.random() * TAU, u = (Math.random() - 0.5) * 1.6; V.emit({ x: x + Math.cos(a) * Math.cos(t) * U.r - Math.sin(a) * u * U.r * 0.5, y: U.r * 0.9 + Math.sin(t) * U.r, z: z + Math.sin(a) * Math.cos(t) * U.r + Math.cos(a) * u * U.r * 0.5, n: 1, frame: F.FLAME, color: HOT, color2: RED, size: 0.6 + U.r * 0.28, size1: 0.15, life: 0.45, speed: 0.7, up: 2, grav: -1 }); }
  flames(V, x - Math.cos(a) * U.r * 0.7, z - Math.sin(a) * U.r * 0.7, 2, { y: 0.2, spread: U.r * 0.4 }); if ((U.sc = (U.sc || 0) - dt) <= 0) { U.sc = 0.12; scorch(V, x, z, U.r * 0.8, 1.6); embers(V, x, z, 3, { y: 0.3, dir: a + Math.PI, cone: 0.9 }); }
}

/** (skillfx.js) her Q's three throws. */
export function brandFx(R, ev) {
  const V = R.vfx, p = from(R, ev), q = { x: ev.ex, z: ev.ez }, c = Math.cos(ev.dir), s = Math.sin(ev.dir);
  if (ev.fx === 'comet') {
    swing(R, ev, 'heavyCut', 0.3); const a = { x: p.x + c * 0.8, z: p.z + s * 0.8 }; thrown(V, a, q, ev.secs + 0.06, { size: ev.width * 0.36, big: true, even: true, y0: 1.5, y1: 1.1 }); let i = 0; V.every(ev.secs + 0.04, 0.025, () => { const k = Math.min(1, (i++ * 0.025) / ev.secs), x = a.x + (q.x - a.x) * k, z = a.z + (q.z - a.z) * k; flames(V, x, z, 3, { y: 0.3, size: 1.2, up: 3, spread: ev.width * 0.25, life: 0.6 }); if (i % 3 === 0) scorch(V, x, z, ev.width * 0.55, 1.6); }); embers(V, a.x, a.z, 14, { dir: ev.dir, cone: 0.6, speed: 12 }); shake(R, ev, 0.2); return;
  }
  const two = ev.fx === 'crossfire', T = ev.secs - 0.05; swing(R, ev, two ? 'nova' : 'cone', two ? 0.24 : 0.2); V.emit({ x: p.x + c * 0.8, y: 1.3, z: p.z + s * 0.8, n: 1, frame: F.GLOW, color: ORANGE, size: 1.6, life: 0.1, always: true });
  if (two) for (const o of [-1, 1]) thrown(V, { x: p.x - s * 0.5 * o, z: p.z + c * 0.5 * o }, q, T + (o > 0 ? 0.05 : 0), { size: 0.44, side: o * Math.min(3.4, 0.8 + Math.hypot(q.x - p.x, q.z - p.z) * 0.24), y1: 1 }); else thrown(V, { x: p.x + c * 0.5, z: p.z + s * 0.5 }, q, T, { size: 0.56, arc: 0.5, y1: 1 });
  for (const [x, z] of ev.sparks || []) thrown(V, q, { x, z }, 0.16, { size: 0.24, wait: T, arc: 1, y0: 1, end: () => boom(V, x, z, 1.1, { quiet: true, ground: false }) });
}
export function emberFx(R, ev) {
  const V = R.vfx, { x, z, k } = ev; if (!V) return;
  if (ev.sig === 'ember') {
    if (k === 'ball') { boom(V, x, z, ev.radius * 0.8); shake(R, ev, 0.1); } else if (k === 'cometEnd') { boom(V, x, z, ev.radius); V.impact({ x, z, radius: ev.radius * 0.8, color: ORANGE, color2: RED }); shake(R, ev, 0.36); }
    else if (k === 'up') { boom(V, x, z, ev.radius, { tall: 1.3 }); shake(R, ev, 0.24); } else if (k === 'land') { boom(V, x, z, ev.radius * 0.75); }
  } else if (ev.sig === 'whirl') {
    if (k === 'cast') { swing(R, ev, 'cone', 0.26); flames(V, ev.tx, ev.tz, 16, { speed: 5, up: 5, spread: 1 }); shake(R, ev, 0.14); }
    else if (k === 'grow') { flames(V, x, z, 18, { speed: ev.radius * 2.4, up: 6 }); embers(V, x, z, 20, { speed: ev.radius * 3, up: 7 }); V.emit({ x, y: 1.6, z, n: 1, frame: F.GLOW, color: ORANGE, size: ev.radius * 1.4, size1: ev.radius * 2, life: 0.2, always: true }); shake(R, ev, 0.12); }
    else if (k === 'through') { embers(V, x, z, 16, { up: 9 }); V.emit({ x, y: 1.2, z, n: 10, frame: F.SPARK, color: 0xffffff, color2: HOT, size: 0.34, life: 0.3, speed: 9, stretch: 2 }); }
    else if (k === 'burst') { boom(V, x, z, ev.radius, { tall: 1.25, dur: 0.75 }); for (let i = 0; i < 4 + ev.n * 2; i++) { const a = (i / (4 + ev.n * 2)) * TAU + 0.3, d = ev.radius * 0.72; boom(V, x + Math.cos(a) * d, z + Math.sin(a) * d, ev.radius * 0.38, { wait: 0.05 + 0.02 * i, quiet: true, ground: false, tall: 1.3 }); } embers(V, x, z, 40, { speed: ev.radius * 3.4, up: 12 }); shake(R, ev, 0.3 + ev.n * 0.1); }
  } else if (ev.sig === 'torrent') {
    if (k === 'cast') { swing(R, ev, 'bolt', 0.3); jet(R, ev); } else if (k === 'blast') { const J = R.pyJets && R.pyJets.get(ev.hero || 0); if (J) J.on = false; swing(R, ev, 'bolt', 0.24); const n = ev.arc > 5 ? 9 : 5; for (let i = 0; i < n; i++) { const a = ev.dir + (n > 5 ? (i / n) * TAU : (i / (n - 1) - 0.5) * ev.arc * 0.8), d = ev.len * (n > 5 || i % 2 ? 0.45 : 0.72); boom(V, x + Math.cos(a) * d, z + Math.sin(a) * d, ev.len * (i % 2 ? 0.26 : 0.34), { wait: 0.012 * i + d * 0.008, quiet: i % 2 === 1 }); } embers(V, x, z, 34, { dir: ev.dir, cone: ev.arc * 0.5, speed: 20, up: 4 }); if (ev.tx != null) V.every(0.24, 0.02, (i) => { const q = Math.min(1, (i * 0.02) / 0.24); flames(V, x + (ev.tx - x) * q, z + (ev.tz - z) * q, 2, { y: 0.8, dir: ev.dir, cone: 0.5, speed: 6 }); }); shake(R, ev, 0.42); }
  } else if (ev.sig === 'volcano') {
    if (k === 'cast') { swing(R, ev, 'heavyCut', 0.3); const X = ev.tx, Z = ev.tz; V.impact({ x: X, z: Z, radius: ev.radius, color: ORANGE, color2: RED, kind: 'crack' }); boom(V, X, Z, ev.radius * 0.7, { tall: 1.2, y: 0.6 }); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.2; thrown(V, { x: X, z: Z }, { x: X + Math.cos(a) * ev.radius * 1.3, z: Z + Math.sin(a) * ev.radius * 1.3 }, 0.55, { size: 0.24, arc: 3 + (i % 3), rock: true, y0: 0.5, y1: 0.1, even: true }); } smoke(V, X, Z, 14, { speed: 4, size1: 3.6, spread: 1.6 }); shake(R, ev, 0.45); }
    else if (k === 'bomb') { const H = 3; V.later(ev.late || 0, () => { V.emit({ x, y: H, z, n: 6, frame: F.FLAME, color: HOT, color2: RED, size: 1, life: 0.35, speed: 3, up: 6 }); thrown(V, { x, z }, { x: ev.tx, z: ev.tz }, ev.secs, { size: 0.42, arc: 3.2, rock: true, y0: H, y1: 0.4, even: true }); }); }
    else if (k === 'splash') { boom(V, x, z, ev.radius * 0.72); shake(R, ev, 0.05); }
    else if (k === 'top') { const r = ev.radius * (ev.small ? 0.75 : 1); boom(V, x, z, r, { tall: 1.45, dur: 0.95 }); boom(V, x, z, r * 0.6, { wait: 0.1, y: r * 0.95, tall: 1.2, ground: false }); V.impact({ x, z, radius: r, color: ORANGE, color2: RED, kind: 'crack' }); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + (i % 2) * 0.2, d = r * (0.8 + 0.5 * ((i * 0.37) % 1)), tx = x + Math.cos(a) * d, tz = z + Math.sin(a) * d; thrown(V, { x, z }, { x: tx, z: tz }, 0.5 + 0.03 * (i % 4), { size: 0.34, arc: 4.5 + (i % 3) * 1.4, rock: true, y0: 2.5, y1: 0.2, even: true, end: () => boom(V, tx, tz, 1.3, { quiet: true, ground: false }) }); } smoke(V, x, z, 22, { y: 2.5, speed: 5, up: 5, size1: 5, life: 1.8, spread: 1.6 }); shake(R, ev, ev.small ? 0.4 : 0.7); }
  } else if (ev.sig === 'snap') { // k: cast
    swing(R, ev, 'sky', 0.3); const p = from(R, ev); V.emit({ x: p.x, y: 1.9, z: p.z, n: 14, frame: F.SPARK, color: 0xffffff, color2: HOT, size: 0.34, life: 0.25, speed: 8, stretch: 2 }); V.emit({ x: p.x, y: 1.9, z: p.z, n: 1, frame: F.GLOW, color: HOT, size: 2.2, life: 0.12, always: true }); const P = ev.pts || [], big = P.length > 7 ? ev.radius * 0.8 : ev.radius; for (const [i, [ex, ez]] of P.slice(0, 16).entries()) { V.later(0.05, () => V.emit({ x: ex, y: 1.1, z: ez, n: 10, frame: F.EMBER, color: 0xffffff, color2: HOT, size: 0.3, life: 0.14, speed: 3 })); boom(V, ex, ez, big, { wait: 0.15 + 0.02 * (i % 8), tall: 1.5, quiet: i > 5 }); } V.later(0.16, () => shake(R, ev, Math.min(0.55, 0.24 + P.length * 0.04)));
  } else if (ev.sig === 'blastjump') {
    swing(R, ev, 'nova', 0.3); boom(V, x, z, ev.radius, { tall: 0.7 }); V.impact({ x, z, radius: ev.radius * 0.8, color: ORANGE, color2: RED, kind: 'crack' }); smoke(V, x, z, 12, { speed: 6, up: 1.4 }); shake(R, ev, 0.42); let i = 0; V.every(ev.secs, 0.02, () => { const q = Math.min(1, (i++ * 0.02) / ev.secs); flames(V, x + (ev.tx - x) * q, z + (ev.tz - z) * q, 3, { y: 0.5 + Math.sin(q * Math.PI) * 2.2, speed: 1.4, up: -1.5, size: 1 }); }); V.later(ev.secs, () => { boom(V, ev.tx, ev.tz, ev.landR * 0.85); shake(R, ev, 0.3); });
  } else if (ev.sig === 'backdraft') {
    const X = ev.tx, Z = ev.tz; if (k === 'mark') { swing(R, ev, 'nova', 0.3); for (let i = 0; i < 26; i++) { const a = Math.random() * TAU, d = 9 * (0.5 + Math.random() * 0.5); V.later(Math.random() * ev.delay * 0.5, () => { V.emit({ x: X + Math.cos(a) * d, y: 0.6, z: Z + Math.sin(a) * d, n: 2, frame: F.SMOKE, smoke: true, color: 0xd8c8b8, alpha: 0.3, size: 0.8, size1: 0.3, life: 0.3, dir: a + Math.PI, cone: 0.05, speed: d * 4.4 }); V.emit({ x: X + Math.cos(a) * d * 0.8, y: 0.8, z: Z + Math.sin(a) * d * 0.8, n: 1, frame: F.EMBER, color: HOT, color2: ORANGE, size: 0.4, life: 0.32, dir: a + Math.PI, cone: 0.05, speed: d * 3.6 }); }); } for (const [px, pz] of ev.pts || []) thrown(V, { x: px, z: pz }, { x: X, z: Z }, ev.delay, { size: 0.6, side: 1.4, big: true, y0: 0.6, y1: 1.2 }); const m = new THREE.Mesh(ballGeo(), ballMat()); m.renderOrder = 7; m.material.uniforms.uBoil.value = 0.15; V.scene.add(m); let t = 0; V.items.push({ update: (dt) => { t += dt; const q = t / ev.delay; if (q >= 1) { V.scene.remove(m); m.material.dispose(); return false; } m.scale.setScalar(0.15 + 0.75 * q * q); m.position.set(X, heightAt(X, Z) + 1.2, Z); m.material.uniforms.uT.value += dt * 4; return true; } }); }
    else if (k === 'burst') { boom(V, x, z, ev.radius, { tall: 1.15, dur: 0.75 }); V.impact({ x, z, radius: ev.radius, color: ORANGE, color2: RED }); embers(V, x, z, 30 + 6 * (ev.fires || 0), { speed: ev.radius * 3.2, up: 10 }); shake(R, ev, 0.4 + 0.04 * (ev.fires || 0)); }
  } else if (ev.sig === 'wheel') {
    if (k === 'cast') { swing(R, ev, 'heavyCut', 0.34); flames(V, x + Math.cos(ev.dir), z + Math.sin(ev.dir), 20, { dir: ev.dir, cone: 0.9, speed: 7 }); shake(R, ev, 0.2); } else if (k === 'take') { flames(V, x, z, 9, { speed: 5, up: 5 }); embers(V, x, z, 6); shake(R, ev, 0.08); }
    else if (k === 'burst') { boom(V, x, z, ev.radius, { tall: 1.1, dur: 0.8 }); V.impact({ x, z, radius: ev.radius, color: ORANGE, color2: RED }); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; boom(V, x + Math.cos(a) * ev.radius * 0.7, z + Math.sin(a) * ev.radius * 0.7, ev.radius * 0.36, { wait: 0.06 + 0.02 * i, quiet: true, ground: false }); } embers(V, x, z, 36, { speed: ev.radius * 3, up: 11 }); shake(R, ev, 0.4 + 0.03 * (ev.n || 0)); }
  } else if (ev.sig === 'living') { if (k === 'touch') { flames(V, x, z, 8, { speed: 3, up: 5 }); embers(V, x, z, 5); } else if (k === 'out') { const M = R.pyLive && R.pyLive.get(ev.hero || 0); if (M) M.on = false; const p = from(R, ev); flames(V, p.x, p.z, 20, { speed: 6, up: 6 }); } }
}
/** (job3fx.js) X: she is fire for as long as it lasts. */
export function livingFx(R, ev) { swing(R, ev, 'nova', 0.3); const p = from(R, ev); boom(R.vfx, p.x, p.z, 2.6, { tall: 1.3 }); shake(R, ev, 0.3); aflame(R, { ...ev, secs: ev.secs || 4 }); }
