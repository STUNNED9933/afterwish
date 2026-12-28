// (2.83.0) What the Corsair's reworked skills look like (sim/powderwork.js): real powder on the ground, a real gun and a real coin; fire, smoke and his own painting (assets/fx/f5_corsair_hit) for what goes off. No drawn lines.
import * as THREE from 'three';
import { F } from './vfx.js';
import { sprite } from './paintfx.js';
import { heightAt } from './terrain.js';

const FIRE = 'f5_corsair_hit', GOLD = 0xffd070, HOT = 0xfff0c8, ORANGE = 0xff8a20, SMOKE = 0xa8a49c, TAU = Math.PI * 2, UP = 2.3;
const shake = (R, ev, k) => { if (ev.ally) k *= 0.35; R.shake = Math.max(R.shake || 0, k); };
const swing = (R, ev, move, dur) => { const an = ev.ally ? R.allyAnim && R.allyAnim(ev.hero) : R.heroAnim; if (an && !ev.echo && !ev.auto) { an.move = move; an.swing = 0; an.swingDur = dur; } };
const from = (R, ev) => { const g = !ev.ally && R.hero && R.hero.group ? R.hero.group.position : null; return g ? { x: g.x, z: g.z } : { x: ev.x, z: ev.z }; };
const blaze = (V, x, z, s, o = {}) => sprite(V, FIRE, { x, z, y: V.h(x, z) - 0.15, w: s * 0.72, h: s * 1.15, stand: true, feet: true, way: 'up', draw: 0.09, dur: 0.6, out: 0.35, edge: ORANGE, glow: 1.2, lean: (Math.random() - 0.5) * 0.3, ...o });
const smoke = (V, x, z, n, o = {}) => V.emit({ x, y: V.h(x, z) + 0.7, z, n, frame: F.SMOKE, smoke: true, color: SMOKE, alpha: 0.5, size: 0.9, size1: 2.6, life: 1, speed: 2.4, spread: 0.6, up: 1.2, drag: 2, ...o });
const boom = (V, x, z, r) => { blaze(V, x, z, r * 1.5); V.impact({ x, z, radius: r, color: GOLD, color2: ORANGE, kind: 'scorch', dust: true }); V.emit({ x, y: V.h(x, z) + 0.6, z, n: 18, frame: F.SPARK, color: HOT, color2: ORANGE, size: 0.32, life: 0.5, speed: r * 4.4, up: 6, grav: 16, stretch: 2, drag: 1.2 }); smoke(V, x, z, 7, { spread: r * 0.4 }); };
const muzzle = (V, x, z, a, k = 1, y = 1.3) => {
  const mx = x + Math.cos(a) * 0.9 * k, mz = z + Math.sin(a) * 0.9 * k;
  V.emit({ x: mx, y, z: mz, n: 1, frame: F.GLOW, color: 0xffe0a0, size: 2.6 * k, life: 0.09, always: true }); V.emit({ x: mx, y, z: mz, n: 12, frame: F.SPARK, color: HOT, color2: ORANGE, size: 0.26 * k, life: 0.22, speed: 11 * k, dir: a, cone: 0.35, stretch: 3, drag: 4 });
  V.emit({ x: mx, y: y + 0.05, z: mz, n: 5, frame: F.SMOKE, smoke: true, color: SMOKE, alpha: 0.5, size: 0.5 * k, size1: 1.5 * k, life: 0.8, speed: 1.6, up: 0.8, dir: a, cone: 0.6 });
};
let GUN = null, COIN = null, BALL = null, GRAIN = null; const keep = (o) => { o.userData.keep = true; return o; };
/** A ship's gun: bronze, turned on a lathe, on a low oak carriage. */
function gunMesh() {
  if (!GUN) {
    const bronze = keep(new THREE.MeshStandardMaterial({ color: 0xc08a3e, metalness: 0.75, roughness: 0.36, emissive: 0x3a2408, emissiveIntensity: 0.5 })), oak = keep(new THREE.MeshStandardMaterial({ color: 0x6a4426, roughness: 0.85 })), iron = keep(new THREE.MeshStandardMaterial({ color: 0x2c2e34, metalness: 0.6, roughness: 0.5 }));
    const P = [[0, -0.78], [0.1, -0.78], [0.12, -0.7], [0.07, -0.64], [0.27, -0.58], [0.3, -0.5], [0.27, -0.44], [0.26, 0], [0.29, 0.04], [0.25, 0.09], [0.21, 0.62], [0.27, 0.72], [0.28, 0.82], [0.17, 0.84], [0.15, 0.4]].map(([r, y]) => new THREE.Vector2(r, y));
    const tube = keep(new THREE.LatheGeometry(P, 18).rotateZ(-Math.PI / 2)), cheek = keep(new THREE.BoxGeometry(1.1, 0.34, 0.1)), bed = keep(new THREE.BoxGeometry(1, 0.1, 0.5)), wheel = keep(new THREE.CylinderGeometry(0.21, 0.21, 0.1, 14).rotateX(Math.PI / 2)), hoop = keep(new THREE.TorusGeometry(0.21, 0.03, 6, 16));
    GUN = () => { const g = new THREE.Group(), b = new THREE.Mesh(tube, bronze); b.position.set(0.1, 0.68, 0); b.rotation.z = 0.12; b.castShadow = true; g.add(b); g.userData.tube = b; for (const s of [-1, 1]) { const c = new THREE.Mesh(cheek, oak); c.position.set(-0.06, 0.46, 0.3 * s); c.castShadow = true; g.add(c); for (const x of [-0.42, 0.34]) { const w = new THREE.Mesh(wheel, oak), h = new THREE.Mesh(hoop, iron); w.position.set(x, 0.21, 0.4 * s); h.position.copy(w.position); w.castShadow = true; g.add(w, h); } } const d = new THREE.Mesh(bed, oak); d.position.set(-0.06, 0.32, 0); g.add(d); return g; };
  }
  return GUN();
}
function coinMesh() {
  if (!COIN) { const gold = keep(new THREE.MeshStandardMaterial({ color: 0xffc648, metalness: 0.85, roughness: 0.24, emissive: 0xa86a08, emissiveIntensity: 0.7 })), disc = keep(new THREE.CylinderGeometry(0.4, 0.4, 0.07, 26)), rim = keep(new THREE.TorusGeometry(0.4, 0.05, 8, 28).rotateX(Math.PI / 2)), boss = keep(new THREE.SphereGeometry(0.17, 12, 8).scale(1, 0.5, 1)); COIN = () => { const g = new THREE.Group(); g.add(new THREE.Mesh(disc, gold), new THREE.Mesh(rim, gold)); for (const s of [-1, 1]) { const b = new THREE.Mesh(boss, gold); b.position.y = 0.035 * s; g.add(b); } return g; }; }
  return COIN();
}
/** Black powder: grains of it, lying as they fell along the line. */
function pour(R, V, ev) {
  if (!GRAIN) GRAIN = [keep(new THREE.IcosahedronGeometry(0.05, 0).scale(1.5, 0.6, 1.2)), keep(new THREE.MeshStandardMaterial({ color: 0x15131a, roughness: 0.55, metalness: 0.25 }))];
  const n = 900, m = new THREE.InstancedMesh(GRAIN[0], GRAIN[1], n), D = new THREE.Object3D(), c = Math.cos(ev.dir), s = Math.sin(ev.dir), H = { on: true, m };
  for (let i = 0; i < n; i++) { const u = (i / n) * ev.len, r = (Math.random() + Math.random() + Math.random() - 1.5) * 0.72, x = ev.x + c * u - s * r, z = ev.z + s * u + c * r; D.position.set(x, heightAt(x, z) + 0.05, z); D.rotation.set(Math.random() * 3, Math.random() * 3, 0); D.scale.setScalar(0.5 + Math.random() * 1.1 - Math.min(0.4, Math.abs(r) * 0.4)); D.updateMatrix(); m.setMatrixAt(i, D.matrix); }
  m.count = 0; m.frustumCulled = false; V.scene.add(m); let t = 0;
  V.items.push({ update: (dt) => { t += dt; if (H.burnt != null) { H.burnt += dt; } m.count = Math.min(n, Math.ceil((t / 0.16) * n)); if (t > ev.secs + 1 || H.burnt > 0.42 || !H.on) { V.scene.remove(m); m.dispose(); return false; } return true; } });
  V.every(ev.secs - 0.2, 0.09, () => { if (!H.on || H.burnt != null) return; const u = Math.random() * ev.len; V.emit({ x: ev.x + c * u, y: heightAt(ev.x + c * u, ev.z + s * u) + 0.15, z: ev.z + s * u, n: 1, frame: F.SPARK, color: HOT, color2: ORANGE, size: 0.16, life: 0.25, up: 1 }); });
  return H;
}
const mine = (R, k) => R[k] || (R[k] = new Map());
export function powderFx(R, ev) {
  const V = R.vfx, { x, z, k } = ev, id = ev.hero || 0; if (!V) return;
  if (ev.sig === 'powder') {
    const L = mine(R, 'csPowder');
    if (k === 'cast') { const was = L.get(id); if (was) was.on = false; swing(R, ev, 'cone', 0.2); L.set(id, pour(R, V, ev)); V.emit({ x, y: 1, z, n: 14, frame: F.SMOKE, smoke: true, color: 0x2a262c, alpha: 0.5, size: 0.4, size1: 1.1, life: 0.6, speed: 12, dir: ev.dir, cone: 0.12, drag: 3 }); return; }
    const H = L.get(id); if (H) { H.burnt = 0; L.delete(id); } const c = Math.cos(ev.dir), s = Math.sin(ev.dir), n = 9;
    for (let i = 0; i < n; i++) { const u = ((i + 0.5) / n) * ev.len, px = x + c * u, pz = z + s * u; V.later((Math.abs(u - ev.at) / ev.len) * ev.run, () => { blaze(V, px, pz, 2.5 + (i % 3) * 0.6, { dur: 0.7 }); V.emit({ x: px, y: V.h(px, pz) + 0.3, z: pz, n: 7, frame: F.FLAME, color: HOT, color2: 0xff5a10, size: 0.9, size1: 0.3, life: 0.5, speed: 2.4, up: 4.5, spread: 0.7 }); V.emit({ x: px, y: V.h(px, pz) + 0.3, z: pz, n: 4, frame: F.SPARK, color: HOT, color2: ORANGE, size: 0.26, life: 0.5, speed: 5, up: 6, grav: 14 }); if (i % 2) smoke(V, px, pz, 2); }); }
    shake(R, ev, 0.3);
  } else if (ev.sig === 'gun') {
    const G = mine(R, 'csGuns'), end = (H) => { H.on = false; };
    if (k === 'cast') {
      const was = G.get(id); if (was) end(was); const m = gunMesh(), H = { on: true, m, kick: 0, a: ev.dir, want: ev.dir }, y = V.h(x, z); m.position.set(x, y + 1.6, z); m.scale.setScalar(1.35); V.scene.add(m); G.set(id, H); swing(R, ev, 'meteor', 0.24); let t = 0, out = 0;
      V.items.push({ update: (dt) => { t += dt; const q = Math.min(1, t / 0.16); let d = H.want - H.a; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; H.a += d * Math.min(1, dt * 26); H.kick = Math.max(0, H.kick - dt * 4.5); const kx = H.kick * H.kick * 0.7; m.position.set(x - Math.cos(H.a) * kx, y + 1.6 * (1 - q * q), z - Math.sin(H.a) * kx); m.rotation.y = -H.a; m.userData.tube.rotation.z = 0.12 + H.kick * 0.2; if (!H.on || t > ev.secs + 1) { out += dt; m.scale.setScalar(1.35 * Math.max(0.01, 1 - out * 5)); if (out > 0.2) { V.scene.remove(m); if (G.get(id) === H) G.delete(id); return false; } } return true; } });
      V.later(0.16, () => { V.emit({ x, y: y + 0.2, z, n: 14, frame: F.SMOKE, smoke: true, color: 0x9a8a74, alpha: 0.5, size: 0.6, size1: 1.8, life: 0.6, speed: 5, drag: 4 }); shake(R, ev, 0.22); });
    } else if (k === 'fire') {
      const H = G.get(id), a = ev.dir, T = ev.secs, mx = x + Math.cos(a) * 1.3, mz = z + Math.sin(a) * 1.3, y0 = V.h(x, z) + 1.05; if (H) { H.want = H.a = a; H.kick = ev.last ? 1.25 : 1; if (ev.last) V.later(0.4, () => end(H)); }
      muzzle(V, mx, mz, a, ev.last ? 2.6 : 2, y0); sprite(V, FIRE, { x: mx + Math.cos(a) * 1.4, z: mz + Math.sin(a) * 1.4, y: y0, w: 2.2, h: ev.last ? 4.6 : 3.4, dir: a + Math.PI / 2, way: 'up', draw: 0.05, dur: 0.26, out: 0.3, edge: ORANGE, glow: 1.3 });
      if (!BALL) BALL = [keep(new THREE.SphereGeometry(0.24, 14, 10)), keep(new THREE.MeshStandardMaterial({ color: 0x24242a, metalness: 0.6, roughness: 0.4, emissive: 0x7a2a08, emissiveIntensity: 0.12 }))];
      const b = new THREE.Mesh(BALL[0], BALL[1]), y1 = V.h(ev.tx, ev.tz) + 0.2; b.scale.setScalar(ev.last ? 1.5 : 1); V.scene.add(b); let t = 0;
      V.items.push({ update: (dt) => { t += dt; const q = Math.min(1, t / T); b.position.set(mx + (ev.tx - mx) * q, y0 + (y1 - y0) * q + Math.sin(q * Math.PI) * 1.3, mz + (ev.tz - mz) * q); V.emit({ x: b.position.x, y: b.position.y, z: b.position.z, n: 1, frame: F.SMOKE, smoke: true, color: SMOKE, alpha: 0.4, size: 0.4, size1: 1, life: 0.5, speed: 0.3 }); if (q >= 1) { V.scene.remove(b); return false; } return true; } });
      shake(R, ev, ev.last ? 0.4 : 0.24);
    } else if (k === 'land') { boom(V, x, z, ev.radius); shake(R, ev, ev.last ? 0.55 : 0.32); if (ev.last) for (let i = 0; i < 5; i++) { const a = i * 1.26, r = ev.radius * 0.62; V.later(0.04 + i * 0.02, () => blaze(V, x + Math.cos(a) * r, z + Math.sin(a) * r, 3)); } } else if (k === 'gone') { const H = G.get(id); if (H) end(H); }
  } else if (ev.sig === 'coin') {
    const C = mine(R, 'csCoins');
    if (k === 'cast') {
      const was = C.get(id); if (was) was.on = false; swing(R, ev, 'cone', 0.16); const m = coinMesh(), H = { on: true, m }, y = V.h(ev.tx, ev.tz), s = from(R, ev); C.set(id, H); V.scene.add(m); m.scale.setScalar(1.3); let t = 0;
      V.items.push({ update: (dt) => { t += dt; const q = Math.min(1, t / ev.up), end = Math.max(0, t - (ev.secs - 0.25)) / 0.25; m.position.set(s.x + (ev.tx - s.x) * q, y + 1.2 + (UP - 1.2 + Math.sin(q * Math.PI) * 1.2) * q + Math.sin(t * 3) * 0.1 - end * end * 2.2, s.z + (ev.tz - s.z) * q); m.rotation.set(t * 9, 0.4, 0.25); if (!H.on || t > ev.secs + 0.02) { V.scene.remove(m); if (C.get(id) === H) C.delete(id); return false; } return true; } });
      V.every(ev.secs, 0.12, () => { if (H.on) V.emit({ x: m.position.x, y: m.position.y, z: m.position.z, n: 1, frame: F.STAR, color: HOT, color2: GOLD, size: 0.5, life: 0.3, speed: 0.8, spread: 0.5 }); });
      V.later(ev.up, () => { if (H.on) V.emit({ x: ev.tx, y: y + UP, z: ev.tz, n: 1, frame: F.GLOW, color: GOLD, size: 2.2, life: 0.2, always: true }); });
    } else if (k === 'ring') {
      const H = C.get(id), y = V.h(x, z) + UP; if (H) V.later(0.2, () => { H.on = false; }); V.emit({ x, y, z, n: 1, frame: F.GLOW, color: HOT, size: 4, life: 0.12, always: true }); V.emit({ x, y, z, n: 22, frame: F.SPARK, color: HOT, color2: GOLD, size: 0.34, life: 0.4, speed: 13, stretch: 2.6, drag: 2 });
      for (const [i, [ex, ez]] of (ev.pts || []).entries()) V.later(i * 0.018, () => { const a = Math.atan2(ez - z, ex - x), L = Math.max(0.5, Math.hypot(ex - x, ez - z)); V.emit({ x, y, z, n: 7, frame: F.SPARK, color: 0xffffff, color2: GOLD, size: 0.5, life: 0.16, speed: L / 0.13, dir: a, cone: 0.03, up: -((UP - 1.1) / 0.13), stretch: 4 }); V.wake({ x0: x, z0: z, x1: ex, z1: ez, y: 1.7, width: 0.34, color: HOT, color2: GOLD, dur: 0.2, draw: 0.06 }); blaze(V, ex, ez, 2.5, { dur: 0.4, tint: 0xffe0a0 }); V.emit({ x: ex, y: 1.3, z: ez, n: 5, frame: F.STAR, color: HOT, color2: GOLD, size: 0.5, life: 0.4, speed: 5, up: 3, grav: 9 }); });
      shake(R, ev, 0.26);
    } else if (k === 'fall') { V.emit({ x, y: V.h(x, z) + 0.2, z, n: 10, frame: F.STAR, color: HOT, color2: GOLD, size: 0.4, life: 0.4, speed: 4, up: 3, grav: 10 }); }
  }
}
/** (skillfx.js) both pistols, a target each. */
export function hipFx(R, ev) { const V = R.vfx, p = from(R, ev); swing(R, ev, 'shot', 0.2); muzzle(V, p.x, p.z, ev.dir, 1.15); muzzle(V, p.x, p.z, ev.dir2 != null ? ev.dir2 : ev.dir + 0.12, 1.15); shake(R, ev, 0.12); }
/** (skillfx.js) the blunderbuss: a mouthful of fire as long as the blast. */
export function blunderFx(R, ev) {
  const V = R.vfx, p = from(R, ev), a = ev.dir, L = ev.range, c = Math.cos(a), s = Math.sin(a); swing(R, ev, 'line', 0.26); muzzle(V, p.x, p.z, a, 2.4);
  for (const [o, k, w] of [[0, 1, 0], [0.26, 0.86, 0.02], [-0.26, 0.86, 0.03]]) { const q = a + o, l = L * k; sprite(V, FIRE, { wait: w, x: p.x + Math.cos(q) * l * 0.5, z: p.z + Math.sin(q) * l * 0.5, y: V.h(p.x, p.z) + 1.05 + w, w: l * 0.42, h: l, dir: q + Math.PI / 2, way: 'up', draw: 0.1, dur: 0.46, out: 0.24, edge: ORANGE, glow: 1.15, tint: 0xffe2b0 }); }
  V.emit({ x: p.x + c, y: 1.2, z: p.z + s, n: 46, frame: F.SPARK, color: 0xffffff, color2: ORANGE, size: 0.34, life: 0.32, speed: L * 3.4, dir: a, cone: ev.angle / 2, stretch: 3, drag: 1.5 }); V.emit({ x: p.x + c * 2, y: 1.2, z: p.z + s * 2, n: 16, frame: F.SMOKE, smoke: true, color: SMOKE, alpha: 0.5, size: 1.1, size1: 3.2, life: 1, speed: L * 0.9, dir: a, cone: ev.angle / 2, drag: 2.4, up: 0.8 });
  shake(R, ev, 0.42);
}
/** (skillfx.js) the shot at the coin. */
export function coinShotFx(R, ev) { const V = R.vfx, p = from(R, ev); swing(R, ev, 'shot', 0.18); muzzle(V, p.x, p.z, ev.dir, 1.3); V.wake({ x0: p.x, z0: p.z, x1: ev.tx, z1: ev.tz, y: 1.7, width: 0.3, color: 0xffffff, color2: GOLD, dur: 0.16, draw: 0.04 }); shake(R, ev, 0.14); }
/** (renderer.js caskFx) a cask goes up. */
export function caskBoom(R, ev) { boom(R.vfx, ev.x, ev.z, ev.radius || 3); R.shake = Math.max(R.shake || 0, 0.3); }
