// (2.86.0) What the Sharpshooter's own skills look like (sim/wyrmwork.js): her real dragon does what they say it does (renderer.js guardDragon), and round it fire, sparks and her own paintings (assets/fx/f5_sharpshooter_*). No drawn lines.
import * as THREE from 'three';
import { F } from './vfx.js';
import { onLand as sprite } from './paintfx.js';
const ARROWS = 'f5_sharpshooter_hit', BOW = 'f5_sharpshooter_great', GOLD = 0xffd070, DEEP = 0xe0420a, TAU = Math.PI * 2;
const shake = (R, ev, k) => { if (ev.ally) k *= 0.35; R.shake = Math.max(R.shake || 0, k); };
const swing = (R, ev, move, dur) => { const an = ev.ally ? R.allyAnim && R.allyAnim(ev.hero) : R.heroAnim; if (an && !ev.echo && !ev.auto) { an.move = move; an.swing = 0; an.swingDur = dur; } };
const flames = (V, x, z, n, o = {}) => V.emit({ x, y: 0.6, z, n, frame: F.FLAME, color: 0xffe0a0, color2: 0xff5a10, size: 0.9, size1: 0.1, life: 0.45, speed: 5, up: 3.5, drag: 1.6, ...o });
const embers = (V, x, z, n, o = {}) => V.emit({ x, y: 0.9, z, n, frame: F.EMBER, color: GOLD, color2: DEEP, size: 0.4, life: 0.8, speed: 8, up: 6, grav: 9, drag: 1.4, ...o });
/** Fire standing up out of the ground in a ring: particles, no painted tongues (they read as stickers). */
const pyre = (V, x, z, r, n, h) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU + 0.4, k = 0.8 + 0.4 * ((i * 0.37) % 1), fx = x + Math.cos(a) * r, fz = z + Math.sin(a) * r; V.later((i % 3) * 0.03, () => V.every(0.22, 0.03, (q) => V.emit({ x: fx, y: 0.3, z: fz, n: 2, frame: F.FLAME, color: 0xfff0c0, color2: 0xff5a10, size: 1.25 * k, size1: 0.15, life: 0.24 + 0.09 * h * k, speed: 0.9, up: h * 2.1 * k, drag: 0.9 }))); } };
/** It comes down: the ground under it breaks, fire goes out from it in a ring. */
function slamDown(R, ev, x, z, r, big) {
  const V = R.vfx; V.impact({ x, z, radius: r * 0.75, color: 0xffa040, color2: 0xb02a06, kind: 'crack', dust: true }); pyre(V, x, z, r * 0.62, big ? 9 : 6, big ? 3.6 : 2.6); if (big) pyre(V, x, z, r * 0.25, 4, 4.6);
  flames(V, x, z, big ? 40 : 24, { speed: r * 2.6, up: 3 }); embers(V, x, z, big ? 40 : 22, { speed: r * 2.4 }); shake(R, ev, big ? 0.7 : 0.45);
}
let CH = null; const links = () => (CH ||= { geo: Object.assign(new THREE.TorusGeometry(0.13, 0.035, 5, 9), { userData: { keep: true } }), mat: Object.assign(new THREE.MeshStandardMaterial({ color: 0xffd890, emissive: 0xff7a10, emissiveIntensity: 0.9, metalness: 0.7, roughness: 0.35 }), { userData: { keep: true } }) });
/** A chain between two moving ends, for as long as `alive` says. `ends()`: [[x, y, z], [x, y, z]] or null. */
function chain(V, ends, alive) {
  const K = links(), N = 46, m = new THREE.InstancedMesh(K.geo, K.mat, N), M = new THREE.Matrix4(), q = new THREE.Quaternion(), r = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), d = new THREE.Vector3(), p = new THREE.Vector3(), one = new THREE.Vector3(1.35, 1, 1); m.frustumCulled = false; m.castShadow = true; V.scene.add(m); let t = 0;
  V.items.push({ update: (dt) => {
    t += dt; const E = ends(); if (!E || !alive(t)) { V.scene.remove(m); m.dispose(); return false; } const [a, b] = E; d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const L = d.length(), n = Math.min(N, Math.max(2, Math.ceil(L / 0.3))); d.normalize(); q.setFromUnitVectors(X, d); m.count = n;
    for (let i = 0; i < n; i++) { const k = (i + 0.5) / n; p.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - Math.sin(k * Math.PI) * Math.min(0.5, L * 0.03), a[2] + (b[2] - a[2]) * k); r.setFromAxisAngle(X, (i % 2) * Math.PI / 2).premultiply(q); M.compose(p, r, one); m.setMatrixAt(i, M); } m.instanceMatrix.needsUpdate = true; return true;
  } });
}
const foeAt = (R, id) => { const v = R.views && R.views.get(id), g = v && (v.group || v.g || (v.model && v.model.group)); return g ? g.position : null; };
export function wyrmFx(R, ev) {
  const V = R.vfx, { x, z, k } = ev; if (!V) return;
  if (ev.sig === 'flush') {
    if (k === 'cast') { swing(R, ev, 'cone', 0.2); V.emit({ x, y: 1.5, z, n: 8, frame: F.SPARK, color: 0xffffff, color2: GOLD, size: 0.4, life: 0.25, speed: 7, dir: ev.dir, cone: 0.4 }); }
    else if (k === 'land') { slamDown(R, ev, x, z, ev.radius, false); V.emit({ x, y: 0.4, z, n: 26, frame: F.SMOKE, smoke: true, color: 0xffd9a8, alpha: 0.3, size: 1, size1: 2.4, life: 0.7, speed: ev.radius * 2, up: 7, drag: 2 }); }
    else if (k === 'shoot') { swing(R, ev, 'bolt', 0.24); sprite(V, BOW, { x, z, y: 0.9, w: 2.6, h: 2.6, stand: true, way: 'up', draw: 0.05, dur: 0.4, out: 0.35, edge: GOLD, glow: 1.2 }); for (const [tx, tz, at, up] of ev.pts) V.later(at, () => V.dragon({ x, z, tx, tz, y: up ? 1.9 : 1.2, speed: ev.speed, scale: 0.36, len: 12, sway: 0.25 })); shake(R, ev, 0.16); }
    else if (k === 'hit') { V.emit({ x, y: ev.up ? 2.3 : 1.2, z, n: 1, frame: F.GLOW, color: GOLD, size: 2.6, life: 0.12, always: true }); embers(V, x, z, 9, { y: ev.up ? 2.2 : 1.1, speed: 7, up: 2 }); V.emit({ x, y: ev.up ? 2.2 : 1.1, z, n: 6, frame: F.STAR, color: 0xffffff, color2: GOLD, size: 0.5, life: 0.3, speed: 6 }); }
  } else if (ev.sig === 'dline') {
    const M = R.dlines || (R.dlines = new Map()), id = ev.hero || 0, who = () => { if (ev.ally) { const v = R.allyViews && R.allyViews.get && R.allyViews.get(ev.hero), g = v && (v.group || (v.model && v.model.group)); return g ? g.position : { x, y: 0, z }; } return R.hero ? R.hero.group.position : { x, y: 0, z }; };
    if (k === 'cast') {
      swing(R, ev, 'bolt', 0.22); const c = Math.cos(ev.dir), s = Math.sin(ev.dir), H = { on: true, haul: null }, was = M.get(id); if (was) was.on = false; M.set(id, H); let q = 0; const L = ev.len, fly = 0.16;
      V.dragon({ x, z, tx: x + c * L, tz: z + s * L, y: 1.15, speed: L / fly, scale: 0.42, len: 14, sway: 0.1 }); for (const [ex, ez] of ev.pts || []) V.later(0.1, () => { V.emit({ x: ex, y: 1.1, z: ez, n: 10, frame: F.SPARK, color: 0xffffff, color2: GOLD, size: 0.4, life: 0.3, speed: 8, stretch: 2 }); embers(V, ex, ez, 6); });
      const ids = (ev.ids || []).slice(); if (!ids.length) { chain(V, () => { q += 0.016; const h = who(), m = Math.min(1, q / fly) * L; return [[h.x, 1.2, h.z], [h.x + c * m, 1.1, h.z + s * m]]; }, (t) => t < 0.34); return; }
      const order = [null, ...ids]; for (let i = 0; i < ids.length; i++) chain(V, () => { const a = order[i] == null ? (H.haul ? H.haul() : who()) : foeAt(R, order[i]), b = foeAt(R, ids[i]); return a && b ? [[a.x, (a.y || 0) + 1.15, a.z], [b.x, (b.y || 0) + 1.05, b.z]] : null; }, (t) => H.on && t < 3.1);
      shake(R, ev, 0.18);
    } else if (k === 'haul') {
      swing(R, ev, 'heavyCut', 0.24); const H = M.get(id); let t = 0; if (H) { H.haul = () => ({ x: ev.tx, y: 0.6, z: ev.tz }); V.later(ev.secs + 0.05, () => { H.on = false; }); }
      V.dragon({ x, z, tx: ev.tx, tz: ev.tz, y: 2.2, speed: Math.max(20, Math.hypot(ev.tx - x, ev.tz - z) / ev.secs), scale: 1.15, len: 26, wings: true, sway: 0.5 });
      for (const [ex, ez] of ev.pts) V.every(ev.secs, 0.05, () => { t += 0.01; V.emit({ x: ex + (ev.tx - ex) * Math.min(1, t * 2), y: 0.25, z: ez + (ev.tz - ez) * Math.min(1, t * 2), n: 2, frame: F.SMOKE, smoke: true, color: 0xd8c0a0, alpha: 0.3, size: 0.7, size1: 1.6, life: 0.5, speed: 1.5 }); });
    } else if (k === 'slam') slamDown(R, ev, x, z, ev.radius, ev.n >= 4);
  } else if (ev.sig === 'dback') {
    if (k === 'cast') { swing(R, ev, 'nova', 0.3); flames(V, x, z, 26, { speed: 7, up: 7 }); embers(V, x, z, 18); V.impact({ x, z, radius: 2.4, color: 0xffb050, color2: DEEP, kind: 'scorch', dust: true }); shake(R, ev, 0.35); }
    else if (k === 'rain') { for (const [tx, tz] of ev.pts) { V.dragon({ x, z, tx, tz, y: 1.6, speed: 46, scale: 0.4, len: 10, sway: 0.3 }); V.later(Math.hypot(tx - x, tz - z) / 46, () => { flames(V, tx, tz, 7, { speed: 4 }); pyre(V, tx, tz, 0.35, 3, 1.9); }); } flames(V, x, z, 3, { y: 1, dir: ev.dir + Math.PI, cone: 0.6, speed: 6, up: 1 }); }
    else if (k === 'dive') { if (!ev.ally) R.backDive = ev.secs + 0.08; flames(V, x, z, 14, { y: 2 }); V.every(ev.secs, 0.02, (i) => { const q = Math.min(1, (i * 0.02) / ev.secs); flames(V, x + (ev.tx - x) * q, z + (ev.tz - z) * q, 3, { y: 2.4 * (1 - q) + 0.5, speed: 2 }); }); }
    else if (k === 'land') slamDown(R, ev, x, z, ev.radius, true);
  } else if (ev.sig === 'wyrmfire') {
    if (ev.n === 3) { swing(R, ev, 'bolt', 0.3); sprite(V, BOW, { x, z, y: 1, w: 4.4, h: 4.4, stand: true, way: 'up', draw: 0.07, dur: 0.6, out: 0.4, edge: GOLD, glow: 1.25 }); shake(R, ev, 0.3); return; }
    swing(R, ev, 'bolt', 0.16); for (const a of ev.dirs) { V.dragon({ x, z, tx: x + Math.cos(a) * ev.len, tz: z + Math.sin(a) * ev.len, y: 1.2, speed: 62, scale: 0.85, len: 22, wings: true, sway: ev.n === 2 ? 0.9 : 0.4 }); V.every(ev.len / 62, 0.03, (i) => { const q = i * 0.03 * 62; if (q < ev.len) flames(V, x + Math.cos(a) * q, z + Math.sin(a) * q, 2, { y: 0.4, size: 0.7, speed: 1.6, up: 2 }); }); } shake(R, ev, 0.12);
  }
}
/** (sigfx.js 'hound' dive) Her dragon goes for the ground: a tail of fire behind it. */
export function diveFx(R, ev) {
  const V = R.vfx, who = ev.ally ? ev.hero : 'me', seen = R.dragonSeen && R.dragonSeen.get(who === 'me' ? R.dragonMe : who); if (seen) seen.run = { t: 0, secs: ev.secs }; if (!V) return; const c = Math.cos(ev.dir), s = Math.sin(ev.dir);
  V.every(ev.secs, 0.016, (i) => { const q = Math.min(ev.len, (i * 0.016 / ev.secs) * ev.len); flames(V, ev.x + c * q, ev.z + s * q, 3, { y: 1.1, speed: 1.6, up: 1, size: 0.8 }); });
}
