// (2.84.0) What the three archers' reworked skills look like (sim/skywork.js): their own paintings (assets/fx/f5_windrunner_*, f5_grovekeeper_*, f5_sharpshooter_*), leaves, thorns and wind; no drawn lines.
import * as THREE from 'three';
import { F } from './vfx.js';
import { onLand as sprite } from './paintfx.js';

const WIND = 'f5_windrunner_hit', BIRD = 'f5_windrunner_great', TREE = 'f5_grovekeeper_hit', ARROWS = 'f5_sharpshooter_hit', PALE = 0xeafff2, MINT = 0x8ff0c8, LEAF = 0xb8f08a, MOSS = 0x3f8a34, GOLD = 0xffd070, TAU = Math.PI * 2;
const shake = (R, ev, k) => { if (ev.ally) k *= 0.35; R.shake = Math.max(R.shake || 0, k); };
const swing = (R, ev, move, dur) => { const an = ev.ally ? R.allyAnim && R.allyAnim(ev.hero) : R.heroAnim; if (an && !ev.echo && !ev.auto) { an.move = move; an.swing = 0; an.swingDur = dur; } };
const column = (V, x, z, h, o = {}) => sprite(V, WIND, { x, z, y: -0.2, w: h * 0.62, h, stand: true, feet: true, way: 'up', draw: 0.14, dur: 0.7, out: 0.5, edge: MINT, glow: 1.15, ...o });
const leaves = (V, x, z, n, o = {}) => V.emit({ x, y: 0.5, z, n, frame: F.LEAF, color: LEAF, color2: MOSS, size: 0.42, life: 0.9, speed: 5, up: 3, grav: 4, spin: 6, drag: 1.8, ...o });
const mapOf = (R, k) => R[k] || (R[k] = new Map());
let KEEP = null;
const bits = () => (KEEP ||= { shaft: Object.assign(new THREE.CylinderGeometry(0.045, 0.045, 1.5, 6).rotateZ(-Math.PI / 2), { userData: { keep: true } }), head: Object.assign(new THREE.ConeGeometry(0.14, 0.42, 6).rotateZ(-Math.PI / 2), { userData: { keep: true } }), wood: Object.assign(new THREE.MeshStandardMaterial({ color: 0xe8ffe8, emissive: 0x6af0b0, emissiveIntensity: 1.1, roughness: 0.5 }), { userData: { keep: true } }),
  pod: Object.assign(new THREE.IcosahedronGeometry(0.5, 2), { userData: { keep: true } }), husk: Object.assign(new THREE.MeshStandardMaterial({ color: 0x5a9a34, emissive: 0x2a5a10, emissiveIntensity: 0.6, roughness: 0.75 }), { userData: { keep: true } }), spike: Object.assign(new THREE.ConeGeometry(0.07, 0.42, 5), { userData: { keep: true } }), pale: Object.assign(new THREE.MeshStandardMaterial({ color: 0xdff0a0, emissive: 0x90c030, emissiveIntensity: 0.5, roughness: 0.6 }), { userData: { keep: true } }) });
function podMesh() { const K = bits(), g = new THREE.Group(), b = new THREE.Mesh(K.pod, K.husk); b.castShadow = true; g.add(b); for (let i = 0; i < 26; i++) { const y = 1 - (i + 0.5) / 13, r = Math.sqrt(1 - y * y), a = i * 2.39996, s = new THREE.Mesh(K.spike, K.pale), n = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r); s.position.copy(n).multiplyScalar(0.62); s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n); g.add(s); } return g; }
export function skyFx(R, ev) {
  const V = R.vfx, { x, z, k } = ev, id = ev.hero || 0; if (!V) return;
  if (ev.sig === 'updraft') {
    if (k === 'cast') {
      swing(R, ev, 'heavyCut', 0.24); const M = mapOf(R, 'updrafts'), was = M.get(id); if (was) was.on = false; const H = { on: true }, { tx, tz, radius: r, secs } = ev; M.set(id, H); const stop = () => !H.on;
      for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.5, px = tx + Math.cos(a) * r * 0.42, pz = tz + Math.sin(a) * r * 0.42; let n = 0; V.later(i * 0.05, () => { column(V, px, pz, 5.6, { dur: 0.75, stop }); V.every(secs - 0.8, 0.42, () => { if (H.on) column(V, px, pz, 4.6 + (n % 3) * 0.6, { dur: 0.8, draw: 0.3, out: 0.35, alpha: 0.85, w: (n++ + i) % 2 ? -3 : 3, stop }); }); }); } // (each breath of it another, so it turns)
      V.every(secs - 0.3, 0.045, (i) => { if (!H.on) return; const a = i * 0.7, q = r * (0.55 + 0.45 * ((i * 0.37) % 1)); V.emit({ x: tx + Math.cos(a) * q, y: 0.2 + ((i * 0.61) % 1) * 1.4, z: tz + Math.sin(a) * q, n: 1, frame: i % 5 ? F.WISP : F.LEAF, color: PALE, color2: MINT, size: 0.55, size1: 0.2, life: 0.8, speed: q * 2.4, dir: a + Math.PI / 2, cone: 0.1, up: 6 }); });
      V.emit({ x: tx, y: 0.3, z: tz, n: 26, frame: F.SMOKE, smoke: true, color: 0xe8fff2, alpha: 0.35, size: 1, size1: 2.6, life: 0.7, speed: r * 2.6, up: 1, drag: 2.4 }); shake(R, ev, 0.22);
    } else { column(V, x, z, 7.4, { dur: 0.6, glow: 1.35 }); leaves(V, x, z, 16, { up: 11, speed: 4 }); V.emit({ x, y: 0.6, z, n: 20, frame: F.WISP, color: 0xffffff, color2: MINT, size: 0.7, life: 0.6, speed: ev.radius * 1.6, up: 12 }); shake(R, ev, 0.2); }
  } else if (ev.sig === 'home') {
    if (k === 'cast') {
      swing(R, ev, 'bolt', 0.2); const K = bits(), g = new THREE.Group(), a = new THREE.Mesh(K.shaft, K.wood), b = new THREE.Mesh(K.head, K.wood), H = { pts: ev.pts, on: true }, L = ev.pts.length - 1, s = ev.great ? 2.8 : 1.5 + 0.25 * ev.n; b.position.x = 0.9; g.add(a, b); g.scale.setScalar(s); V.scene.add(g); let t = 0; mapOf(R, 'homes').set(id, H);
      V.items.push({ update: (dt) => { t += dt; const P = H.pts, q = Math.min(1, t / ev.secs) * L, i = Math.min(L - 1, Math.floor(q)), f = q - i, [ax, az] = P[i], [bx, bz] = P[i + 1]; g.position.set(ax + (bx - ax) * f, 1.25, az + (bz - az) * f); g.rotation.y = -Math.atan2(bz - az, bx - ax); V.emit({ x: g.position.x, y: 1.25, z: g.position.z, n: ev.great ? 4 : 2, frame: F.WISP, color: 0xffffff, color2: MINT, size: 0.6 * s, size1: 0.15, life: 0.42, speed: 0.6, spread: ev.width * 0.25 }); if (t >= ev.secs) { V.scene.remove(g); return false; } return true; } });
      const rb = V.ribbon({ n: 20, width: ev.width * 0.55, color: 0xf4fff8, color2: 0x3ad0a0, alpha: 1.1 }); let q = 0; V.items.push({ update: (dt) => { q += dt; if (q < ev.secs) rb.push(g.position.x, 1.2, g.position.z); rb.mat.uniforms.uA.value = 1.1 * Math.min(1, Math.max(0, (ev.secs + 0.3 - q) / 0.3)); rb.draw(q); if (q < ev.secs + 0.3) return true; rb.dispose(); return false; } });
      if (!ev.ally && !ev.great) sprite(V, 'fx_halo', { drape: true, x: ev.tx, z: ev.tz, y: 0.08, w: ev.radius * 2.1, h: ev.radius * 2.1, tint: 0x9affd0, draw: 0.1, dur: ev.secs + 0.1, out: 0.85, spin: 1.5, glow: 1.2, edge: MINT, stop: () => H.turned }); // where to be, as it looks now
      if (ev.great) sprite(V, BIRD, { x, z, y: 2.2, w: 6, h: 4, stand: true, way: 'out', draw: 0.12, dur: 0.7, move: [Math.cos(ev.dir) * 9, Math.sin(ev.dir) * 9], out: 0.4, edge: MINT, glow: 1.3 }); shake(R, ev, ev.great ? 0.34 : 0.12);
    } else if (k === 'turn') { // (2.99.1) it has turned: this is where
      const H = mapOf(R, 'homes').get(id); if (H) { H.pts = ev.pts; H.turned = true; }
      if (!ev.ally && !ev.great) sprite(V, 'fx_halo', { drape: true, x: ev.tx, z: ev.tz, y: 0.08, w: ev.radius * 2.1, h: ev.radius * 2.1, tint: 0xd8ffe8, draw: 0.05, dur: ev.secs + 0.12, out: 0.85, spin: 3, glow: 1.6, edge: MINT });
    } else if (k === 'catch') { V.emit({ x, y: 1.4, z, n: 1, frame: F.GLOW, color: PALE, size: 2.4 + 0.4 * ev.n, life: 0.14, always: true }); V.emit({ x, y: 1.3, z, n: 10 + 5 * ev.n, frame: F.FEATHER, color: 0xffffff, color2: MINT, size: 0.45, life: 0.7, speed: 5, up: 3, grav: 5, spin: 5 }); shake(R, ev, 0.12); }
    else V.emit({ x, y: 0.3, z, n: 6, frame: F.WISP, color: PALE, color2: MINT, size: 0.4, life: 0.4, speed: 2 });
  } else if (ev.sig === 'briar') {
    const M = mapOf(R, 'briars');
    if (k === 'cast') {
      swing(R, ev, 'nova', 0.24); const H = { on: true }, a = ev.dir + Math.PI / 2, { tx, tz, len, secs } = ev, n = 6, was = M.get(id); if (was) was.on = false; M.set(id, H); const stop = () => !H.on;
      for (let i = 0; i < n; i++) { const u = ((i + 0.5) / n - 0.5) * len, px = tx + Math.cos(a) * u, pz = tz + Math.sin(a) * u, w = Math.abs(i + 0.5 - n / 2) * 0.03; V.later(w, () => { V.thorns({ x: px, z: pz, radius: 1.05, n: 4, dur: secs - w, kind: 'thorn', big: 0.85 }); const it = V.items[V.items.length - 1], u = it.update.bind(it); it.update = (dt) => u(H.on ? dt : dt * 9); /* (shut, it withers) */ leaves(V, px, pz, 5); }); if (i % 2) sprite(V, TREE, { wait: w, x: px, z: pz, y: -0.25, w: 2.3, h: 3.4, stand: true, feet: true, way: 'up', draw: 0.16, dur: secs, out: 0.95, edge: LEAF, glow: 1, stop }); }
      V.every(secs - 0.3, 0.16, () => { if (!H.on) return; const u = (Math.random() - 0.5) * len; leaves(V, tx + Math.cos(a) * u, tz + Math.sin(a) * u, 1, { speed: 1.4, up: 1.6 }); }); shake(R, ev, 0.24);
    } else { const H = M.get(id); if (H) { H.on = false; M.delete(id); } const a = ev.dir, n = 7; for (let i = 0; i < n; i++) { const u = ((i + 0.5) / n - 0.5) * ev.len, px = x + Math.cos(a) * u, pz = z + Math.sin(a) * u; V.thorns({ x: px, z: pz, radius: 1.4, n: 5, dur: 0.6, kind: 'thorn', big: 1.35 }); leaves(V, px, pz, 9, { speed: 8, up: 5 }); } shake(R, ev, 0.38); }
  } else if (ev.sig === 'pod') {
    const M = mapOf(R, 'pods');
    if (k === 'cast') {
      swing(R, ev, 'cone', 0.2); const was = M.get(id); if (was) was.on = false; const m = podMesh(), H = { on: true, m, n: 0, s: 0.8, hit: 0 }; M.set(id, H); V.scene.add(m); let t = 0; const { tx, tz, fly } = ev;
      V.items.push({ update: (dt) => { t += dt; const q = Math.min(1, t / fly); H.hit = Math.max(0, H.hit - dt * 6); H.s += (0.8 + 0.11 * H.n - H.s) * Math.min(1, dt * 12); m.scale.setScalar(H.s * (1 + H.hit * 0.16 + (H.n > 9 ? Math.sin(t * 30) * 0.03 : 0))); m.position.set(x + (tx - x) * q, 0.5 * H.s + (q < 1 ? 1 - q + Math.sin(q * Math.PI) * 2.4 : 0), z + (tz - z) * q); m.rotation.y += dt * (q < 1 ? 9 : 0.6); if (!H.on || t > ev.secs + 0.6) { V.scene.remove(m); if (M.get(id) === H) M.delete(id); return false; } return true; } });
      V.later(fly, () => { leaves(V, tx, tz, 8); shake(R, ev, 0.1); });
    } else if (k === 'feed') { const H = M.get(id); if (H) { H.n = ev.n; H.hit = 1; } for (const [ax, az] of ev.from || []) V.wake({ x0: ax, z0: az, x1: x, z1: z, y: 1.1, width: 0.22, color: 0xf4ffd8, color2: LEAF, dur: 0.18, draw: 0.05 }); V.emit({ x, y: 0.9, z, n: 4, frame: F.SPARK, color: 0xf4ffd8, color2: LEAF, size: 0.26, life: 0.3, speed: 6, stretch: 2 }); }
    else if (k === 'burst') {
      const H = M.get(id); if (H && !ev.again) { H.on = false; M.delete(id); } const q = ev.n / ev.most, r = ev.radius; sprite(V, TREE, { x, z, y: -0.3, w: (3.4 + 2.6 * q), h: 5.4 + 4 * q, stand: true, feet: true, way: 'up', draw: 0.12, dur: 0.95, out: 0.45, edge: LEAF, glow: 1.2 });
      for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; V.thorns({ x: x + Math.cos(a) * r * 0.55, z: z + Math.sin(a) * r * 0.55, radius: 1.2, n: 4, dur: 0.7, kind: 'thorn', big: 1.2 + 0.6 * q }); } leaves(V, x, z, 24 + 20 * q, { speed: r * 3.4, up: 6 }); V.emit({ x, y: 0.8, z, n: 22, frame: F.SPARK, color: 0xf8ffd0, color2: LEAF, size: 0.4, life: 0.5, speed: r * 5, up: 3, stretch: 2.4, drag: 2 }); shake(R, ev, 0.24 + 0.22 * q);
    }
  } else if (ev.sig === 'pierce') { sprite(V, ARROWS, { x, z, y: -0.1, w: 2, h: 3.3, stand: true, feet: true, way: 'up', draw: 0.06, dur: 0.45, out: 0.35, edge: GOLD, glow: 1.3 }); V.emit({ x, y: 1.3, z, n: 14, frame: F.STAR, color: 0xffffff, color2: GOLD, size: 0.5, life: 0.4, speed: 9, drag: 2 }); shake(R, ev, 0.16); }
}
