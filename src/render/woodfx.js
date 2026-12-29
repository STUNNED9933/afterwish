// (2.93.0) What the Grovekeeper's own hands do (sim/grovework.js), made of wood: vines with thorns on them, a root as thick as a tree, a jaw of roots, and the spear her Sentinels loose. Models made here, moved here; no drawn lines, no flat plates.
import * as THREE from 'three';
import { F } from './vfx.js';
import { heightAt } from './terrain.js';
import { kitSpecies, kitTexture } from './naturekit.js';
const TAU = Math.PI * 2, clamp = (v) => Math.max(0, Math.min(1, v)), out = (k) => 1 - (1 - k) ** 3, rnd = (r) => (Math.random() * 2 - 1) * r, G = {}, keep = (o) => { o.userData.keep = true; return o; };
const shake = (R, ev, k) => { if (ev.ally) k *= 0.35; R.shake = Math.max(R.shake || 0, k); };
const swing = (R, ev, move, dur) => { const an = ev.ally ? R.allyAnim && R.allyAnim(ev.hero) : R.heroAnim; if (an && !ev.echo && !ev.auto) { an.move = move; an.swing = 0; an.swingDur = dur; } };
const leaves = (V, x, z, n, o = {}) => V.emit({ x, y: 0.8, z, n, frame: F.LEAF, color: 0xc8ff90, color2: 0x3a7a2a, size: 0.4, life: 0.8, speed: 6, up: 5, grav: 8, drag: 1.4, spin: 7, ...o });
const earth = (V, x, z, n, r = 1, up = 8) => V.emit({ x, y: V.h(x, z) + 0.2, z, n, frame: F.SHARD, color: 0x7a5a38, color2: 0x3a2a18, size: 0.3, life: 0.8, speed: 4, up, grav: 19, spread: r, spin: 9 });
const dust = (V, x, z, r, n = 10) => V.emit({ x, y: V.h(x, z) + 0.3, z, n, frame: F.SMOKE, smoke: true, color: 0x8a7a5a, alpha: 0.4, size: 1.1, size1: 2.8, life: 0.8, speed: r * 1.4, drag: 3 });
/** A limb of wood: thick at the foot, a point at its tip, bent over as it goes. `bend`: how far over (radians), `twist`: round as it goes. */
function limb(len, r0, bend, twist = 0, seed = 1) {
  const N = 14, S = 9, P = [], UV = [], I = []; let y = 0, z = 0; const dl = len / N;
  for (let i = 0; i <= N; i++) { const k = i / N, a = bend * k * k, c = Math.cos(a), s = Math.sin(a); if (i) { y += c * dl; z += s * dl; } const r = r0 * (1 - k) ** 0.75 * (1 + 0.16 * Math.sin(k * 21 + seed)) + 0.004; for (let j = 0; j <= S; j++) { const b = (j / S) * TAU + twist * k, w = 1 + 0.2 * Math.sin(b * 3 + seed + k * 5); P.push(Math.cos(b) * r * w, y - s * Math.sin(b) * r * w, z + c * Math.sin(b) * r * w); UV.push((j / S) * 2, k * len * 0.4); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) { const a = i * (S + 1) + j, b = a + S + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals(); return keep(g);
}
function wood() {
  if (G.bark) return G; const sp = kitSpecies('willow', { seed: 5 }), L = sp && sp.layers.find((l) => String(l.mat).startsWith('Bark_')), map = L ? kitTexture(L.mat) : null; if (map) { map.wrapS = map.wrapT = THREE.RepeatWrapping; }
  G.bark = keep(new THREE.MeshStandardMaterial({ map, color: map ? 0x7a6048 : 0x5a4028, roughness: 0.95, side: THREE.DoubleSide })); G.vine = keep(new THREE.MeshStandardMaterial({ color: 0x4f8a34, roughness: 0.7, emissive: 0x1c4a10, emissiveIntensity: 0.5 })); G.thorn = keep(new THREE.MeshStandardMaterial({ color: 0xe8dcae, roughness: 0.5, emissive: 0x5a7a20, emissiveIntensity: 0.35 }));
  G.root = limb(9, 0.8, 2.15, 1.2, 3); G.jaw = [limb(5.2, 0.42, 1.25, 0.8, 2), limb(4.4, 0.36, 1.35, -0.8, 7)]; G.side = [limb(4.6, 0.42, 1.9, 1, 1), limb(3.8, 0.36, 2.2, -1, 5)]; G.spear = keep(new THREE.ConeGeometry(0.24, 3.4, 7, 1).rotateX(Math.PI / 2)); G.barb = keep(new THREE.ConeGeometry(0.09, 0.5, 5).rotateX(Math.PI / 2)); G.seg = keep(new THREE.CylinderGeometry(0.8, 1, 1, 6, 1).translate(0, 0.5, 0).rotateX(Math.PI / 2)); G.bit = keep(new THREE.ConeGeometry(0.5, 1.6, 5).translate(0, 0.9, 0));
  return G;
}
const D = new THREE.Object3D(), V3 = THREE.Vector3;
/** A vine cracked like a whip: from her hand, `L` long, from one side to the other, its tip behind its root all the way. */
function lash(R, ev, a, L, wide, side, delay, y0) {
  const V = R.vfx, W = wood(), n = 18, m = new THREE.InstancedMesh(W.seg, W.vine, n), t2 = new THREE.InstancedMesh(W.barb, W.thorn, n); for (const q of [m, t2]) { q.frustumCulled = false; q.castShadow = q === m; q.userData.keep = true; R.scene.add(q); } let t = -delay; const T = 0.2, pts = Array.from({ length: n + 1 }, () => new V3()), body = ev.ally ? null : R.hero && R.hero.group;
  V.items.push({ update: (dt) => {
    t += dt; const k = clamp(t / T), e = k * k * (3 - 2 * k), over = clamp((t - T) / 0.2), reach = L * out(clamp(t / 0.09)) * (1 - over ** 2), x0 = body ? body.position.x : ev.x, z0 = body ? body.position.z : ev.z, gy = heightAt(x0, z0);
    for (let i = 0; i <= n; i++) { const s = i / n, lag = (1 - e) * 0.95 * s * s + 0.5 * s * s * Math.sin(e * Math.PI), b = a + side * wide * (-1 + 2 * e) - side * lag * wide, d = reach * s; pts[i].set(x0 + Math.cos(b) * d, 0, z0 + Math.sin(b) * d); pts[i].y = Math.max(heightAt(pts[i].x, pts[i].z) + 0.2, gy + y0 + Math.sin(s * Math.PI) * 0.9 * (1 - over) - s * 0.5); }
    for (let i = 0; i < n; i++) { const p = pts[i], q = pts[i + 1], l = p.distanceTo(q), r = (0.2 * (1 - i / n) ** 0.7 + 0.035) * (t < 0 ? 0 : 1); D.position.copy(p); D.lookAt(q); D.scale.set(r, r, Math.max(0.001, l * 1.06)); D.updateMatrix(); m.setMatrixAt(i, D.matrix); D.rotateY(i % 2 ? 1.1 : -1.1); D.rotateX(i % 3 ? 0.5 : -0.6); D.scale.setScalar(t < 0 ? 0.001 : 0.5 + 0.5 * (1 - i / n)); D.updateMatrix(); t2.setMatrixAt(i, D.matrix); }
    m.instanceMatrix.needsUpdate = t2.instanceMatrix.needsUpdate = true; if (k > 0 && k < 1) { const p = pts[n]; leaves(V, p.x, p.z, 2, { y: 1, speed: 3 }); V.emit({ x: p.x, y: 1, z: p.z, n: 1, frame: F.WISP, color: 0xe0ffb0, color2: 0x5a9a3a, size: 1, size1: 0.2, life: 0.22 }); }
    if (over < 1) return true; R.scene.remove(m, t2); m.dispose(); t2.dispose(); return false; } });
}
/** The great root: up from under them, over, and down again into the ground. */
function greatRoot(R, ev) {
  const V = R.vfx, W = wood(), { x, z } = ev, r = ev.radius || 5.4, g = new THREE.Group(), a = Math.random() * TAU, parts = []; const add = (geo, s, ry, dx, dz, at) => { const m = new THREE.Mesh(geo, W.bark); m.castShadow = true; m.frustumCulled = false; m.userData.keep = true; m.position.set(dx, 0, dz); m.rotation.y = ry; m.scale.setScalar(s); g.add(m); parts.push({ m, s, at }); }; add(W.root, r / 6.6, a, -Math.sin(a) * r * 0.55, -Math.cos(a) * r * 0.55, 0);
  for (let i = 0; i < 6; i++) { const b = a + 0.7 + (i / 6) * TAU, d = r * 0.62; add(W.side[i % 2], r / 5.4, b + Math.PI * 0.12, Math.sin(b) * d * 0.55, Math.cos(b) * d * 0.55, 0.015 + (i % 3) * 0.02); } g.position.set(x, heightAt(x, z), z); R.scene.add(g); let t = 0;
  V.items.push({ update: (dt) => { t += dt; for (const p of parts) { const k = out(clamp((t - p.at) / 0.13)), o = clamp((t - 0.62 - p.at) / 0.4) ** 2, over = 1 + 0.12 * Math.sin(Math.min(1, (t - p.at) / 0.4) * Math.PI); p.m.scale.set(p.s * (0.6 + 0.4 * k), p.s * Math.max(0.001, k * over * (1 - o)), p.s * (0.6 + 0.4 * k)); p.m.position.y = -1.6 * o; } if (t < 1.12) return true; R.scene.remove(g); return false; } });
  V.impact({ x, z, radius: r * 0.8, color: 0xc8e880, color2: 0x4a6a20, kind: 'crack', dust: true }); earth(V, x, z, 30, r * 0.5, 11); leaves(V, x, z, 30, { speed: r * 1.8, up: 9 }); dust(V, x, z, r, 14); shake(R, ev, 0.5);
}
/** (skillfx.js, a cast) */
export function woodCast(R, ev, fx) {
  const V = R.vfx, { x, z } = ev, a = ev.dir || 0, c = Math.cos(a), s = Math.sin(a); if (!V) return false;
  switch (fx) {
  case 'vinelash': { swing(R, ev, 'cone', 0.24); const L = ev.range || 8.5, w = (ev.angle || 2.4) / 2; lash(R, ev, a, L, w, 1, 0, 1.2); lash(R, ev, a, L * 0.86, w * 0.9, -1, 0.045, 1.5); V.emit({ x: x + c * L * 0.6, y: 0.6, z: z + s * L * 0.6, n: 14, frame: F.LEAF, color: 0xc8ff90, color2: 0x3a7a2a, size: 0.36, life: 0.7, speed: 7, up: 3, grav: 5, spread: L * 0.3, spin: 8 }); shake(R, ev, 0.16); return true; }
  case 'thornrow': { swing(R, ev, 'line', 0.24); const L = ev.range || 14, n = 7; for (let i = 0; i < n; i++) V.later(i * 0.022, () => { const d = ((i + 0.7) / n) * L; for (const o of i % 2 ? [-0.9, 0.9] : [0]) V.thorns({ x: x + c * d - s * o, z: z + s * d + c * o, radius: 1.25, n: 5, dur: 0.8, big: 1.15 + i * 0.05 }); earth(V, x + c * d, z + s * d, 4, 0.8, 6); leaves(V, x + c * d, z + s * d, 3); }); shake(R, ev, 0.24); return true; }
  case 'greatroot': { swing(R, ev, 'meteor', 0.26); const r = ev.radius || 5.4; V.every(ev.delay || 0.24, 0.02, () => { const b = Math.random() * TAU, d = Math.sqrt(Math.random()) * r * 0.8; earth(V, x + Math.cos(b) * d, z + Math.sin(b) * d, 2, 0.3, 5); dust(V, x + Math.cos(b) * d, z + Math.sin(b) * d, 1, 1); }); shake(R, ev, 0.12); return true; }
  }
  return false;
}
/** (skillfx.js, a landing) */
export function woodLand(R, ev) { if (ev.kind !== 'greatroot') return false; greatRoot(R, ev); return true; }
/** (skillfx.js turretShot) The spear a Sentinel looses. */
export function spearShot(R, ev) {
  const V = R.vfx, W = wood(), a = Math.atan2(ev.tz - ev.z, ev.tx - ev.x), L = Math.hypot(ev.tx - ev.x, ev.tz - ev.z), secs = Math.max(0.12, ev.secs || L / 46), c = Math.cos(a), s = Math.sin(a), list = ev.twin ? [-0.55, 0.55] : [0], g0 = heightAt(ev.x, ev.z) + 2.3, g1 = heightAt(ev.tx, ev.tz) + 0.7; V.emit({ x: ev.x + c, y: 2.2, z: ev.z + s, n: 12, frame: F.LEAF, color: 0xd8ffa0, color2: 0x3a7a2a, size: 0.4, life: 0.5, dir: a, cone: 0.5, speed: 12, up: 2, spin: 8 });
  for (const o of list) { const m = new THREE.Mesh(W.spear, W.thorn); m.frustumCulled = false; m.castShadow = true; m.userData.keep = true; m.rotation.order = 'YXZ'; m.rotation.y = Math.PI / 2 - a; m.rotation.x = Math.atan2(g0 - g1, L); R.scene.add(m); let t = 0, done = false; V.items.push({ update: (dt) => { t += dt; const k = clamp(t / secs), x = ev.x + c * L * k - s * o, z = ev.z + s * L * k + c * o, up = g0 + (g1 - g0) * k, over = up - heightAt(x, z); m.position.set(x, up, z); m.rotation.z += dt * 14; if (k < 1) V.emit({ x: x - c, y: over, z: z - s, n: 2, frame: F.WISP, color: 0xe8ffb8, color2: 0x5a9a3a, size: 0.9, size1: 0.2, life: 0.22, dir: a, cone: 0.05, speed: 8, stretch: 2.5 }); else if (!done) { done = true; earth(V, x, z, 8, 0.5); leaves(V, x, z, 10); dust(V, x, z, 1.4, 4); } if (t < secs + 0.35) return true; R.scene.remove(m); return false; } }); }
  shake(R, ev, 0.1);
}
/** (skillfx.js) A Sentinel comes up. */
export function sentinelUp(R, ev) { const V = R.vfx, { x, z } = ev; swing(R, ev, 'nova', 0.3); V.impact({ x, z, radius: 3, color: 0xc8e880, color2: 0x4a6a20, kind: 'crack', dust: true }); earth(V, x, z, 24, 1.6, 11); leaves(V, x, z, 26, { speed: 9, up: 9 }); dust(V, x, z, 3.5, 12); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; V.thorns({ x: x + Math.cos(a) * 2.6, z: z + Math.sin(a) * 2.6, radius: 1, n: 4, dur: 0.8 }); } shake(R, ev, 0.4); }
/** (sigfx.js) Snapjaw */
export function mawFx(R, ev) {
  const V = R.vfx, { x, z, k } = ev, M = R.maws || (R.maws = new Map()), key = ev.ally ? ev.hero : 'me'; if (!V) return; const S = M.get(key);
  if (k === 'cast') {
    swing(R, ev, 'meteor', 0.24); if (S) S.go = true; const W = wood(), g = new THREE.Group(), r = ev.radius, n = 13, L = []; for (let i = 0; i < n; i++) { const b = (i / n) * TAU + rnd(0.08), w = new THREE.Group(), q = new THREE.Group(), m = new THREE.Mesh(W.jaw[i % 2], W.bark), k = (r / 3.8) * (0.9 + 0.22 * ((i * 0.618) % 1)); m.castShadow = true; m.frustumCulled = false; m.userData.keep = true; m.scale.setScalar(k); q.add(m); for (let j = 0; j < 4; j++) { const t = new THREE.Mesh(W.barb, W.thorn), u = 0.25 + j * 0.17, a = 1.25 * u * u, y = 5 * k * u * (1 - 0.12 * u), z0 = 5 * k * u * u * 0.42; t.position.set((j % 2 ? 0.24 : -0.24) * k * (1 - u), y, z0 + 0.2 * k); t.rotation.set(-0.2 + a, (j % 2 ? 0.5 : -0.5), 0); t.scale.setScalar(1.35 * k); t.userData.keep = true; q.add(t); } w.position.set(Math.sin(b) * r, 0, Math.cos(b) * r); w.rotation.y = b + Math.PI; w.add(q); g.add(w); L.push({ q, d: ((i * 0.37) % 1) * 0.03 }); } g.position.set(ev.tx, heightAt(ev.tx, ev.tz), ev.tz); R.scene.add(g);
    const O = { g, t: 0, shut: null, at: ev.at, y: heightAt(ev.tx, ev.tz), until: 0.9, chew: 0, go: false, dir: null }; M.set(key, O); V.items.push({ update: (dt) => { O.t += dt; O.chew = Math.max(0, O.chew - dt * 5); if (!O.go && O.t > O.until) O.go = true; if (O.go && O.end == null) O.end = O.t; const e = O.end == null ? 0 : clamp((O.t - O.end) / 0.45); L.forEach((l, i) => { const up = out(clamp((O.t - l.d) / (O.at * 0.8))), sh = O.shut == null ? 0 : out(clamp((O.t - O.shut - l.d) / 0.08)); l.q.rotation.x = -0.75 + 1.02 * sh - 0.95 * out(clamp(e * 2.6)) + 0.09 * O.chew * Math.sin(O.t * 46 + i); l.q.position.y = -(1 - up) * r * 1.4 - e * e * r * 1.8; }); if (e < 1) return true; R.scene.remove(g); if (M.get(key) === O) M.delete(key); return false; } });
    V.every(ev.at, 0.03, () => { const b = Math.random() * TAU; earth(V, ev.tx + Math.cos(b) * r * 0.6, ev.tz + Math.sin(b) * r * 0.6, 2, 0.4, 6); }); return;
  }
  if (k === 'bite') { if (S) { S.shut = S.t; S.until = S.t + (ev.secs || 0.25) + 0.15; } leaves(V, x, z, 26, { speed: 10 }); earth(V, x, z, 14, 1.6, 9); V.impact({ x, z, radius: ev.radius * 0.8, color: 0xd8f090, color2: 0x4a6a20, kind: 'crack', dust: true }); shake(R, ev, 0.45); }
  else if (k === 'chew') { if (S) S.chew = 1; leaves(V, x, z, 6, { y: 2.4 }); shake(R, ev, 0.12); }
  else if (k === 'spit') { if (S) S.go = true; swing(R, ev, 'bolt', 0.24); const c = Math.cos(ev.dir), s = Math.sin(ev.dir), L = ev.len; if (ev.n) V.wake({ x0: x, z0: z, x1: x + c * L, z1: z + s * L, y: 1.2, width: 2, color: 0xe0ffb0, color2: 0x4a8a2a, dur: 0.45, draw: ev.secs }); V.emit({ x, y: 1.6, z, n: 24, frame: F.LEAF, color: 0xd0ff9a, color2: 0x3a7a2a, size: 0.45, life: 0.7, dir: ev.dir, cone: 0.5, speed: 18, up: 4, drag: 1.6, spin: 9 }); if (ev.n) V.later(ev.secs * 0.75, () => { const ex = x + c * L * 0.9, ez = z + s * L * 0.9; earth(V, ex, ez, 14, 1, 8); dust(V, ex, ez, 2.5, 8); shake(R, ev, 0.4); }); shake(R, ev, 0.25); }
}
