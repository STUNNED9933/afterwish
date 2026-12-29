// (2.81.0) What the Berserker's reworked skills look like (sim/redwork.js). Ko Ko: "the z x c skills need to feel stronger, their animations do not back their strong dmg or strong utility". Each blow is a picture painted for
// him (the claws and the red spike of his Red Horizon, assets/fx/f5_berserker_*), the ground breaking under it, and the screen feeling it. The chain is a real one.
import * as THREE from 'three';
import { F } from './vfx.js';
import { onLand as sprite } from './paintfx.js';
import { loadProp } from './props.js';
import { RED } from '../sim/redwork.js';

const TAU = Math.PI * 2, RED1 = 0xff6a4a, HOT = 0xffd0a0, DARK = 0x8a0a0a, CLAW = 'f5_berserker_great', SPIKE = 'f5_berserker_hit', RUN = 1.05; // (RUN: which way the painted claws run in their picture)
const shake = (R, ev, k) => { if (ev.ally) k *= 0.35; R.shake = Math.max(R.shake || 0, k); };
const animOf = (R, ev) => (ev.ally ? R.allyAnim && R.allyAnim(ev.hero) : R.heroAnim);
const swing = (R, ev, move, dur) => { const an = animOf(R, ev); if (an && !ev.echo && !ev.auto) { an.move = move; an.swing = 0; an.swingDur = dur; } };
const seam = (V, x0, z0, x1, z1, width, dur = 1.4, draw = 0.09) => V.seam({ x0, z0, x1, z1, width, kind: 'rend', color: 0xffb890, color2: 0xe02a10, dur, draw });
/** The three claws, lying low, going the way `a` looks. */
const claws = (V, x, z, a, o) => sprite(V, CLAW, { x, z, y: V.h(x, z) + 0.6, dir: a - RUN, drape: true, lift: 0.55, edge: 0xff5a30, order: 8, glow: 1.05, w: 9, h: 6, draw: 0.06, dur: 0.42, out: 0.5, ...o });
/** A red spike standing up out of the ground. */
const spike = (V, x, z, k, o = {}) => sprite(V, SPIKE, { x, z, y: V.h(x, z) - 0.15, w: 2.9 * k, h: 4.9 * k, stand: true, feet: true, way: 'up', draw: 0.08, dur: 0.46, out: 0.42, edge: 0xff5a30, glow: 1.05, ...o });
/** And one lying along the ground, from (x, z) the way `a` looks: the whole of a blow that goes that far. */
const along = (V, x, z, a, len, w, o = {}) => sprite(V, SPIKE, { x: x + Math.cos(a) * len / 2, z: z + Math.sin(a) * len / 2, y: V.h(x, z) + 0.8, dir: a + Math.PI / 2, drape: true, lift: 0.75, w, h: len * 1.1, way: 'up', draw: 0.1, dur: 0.5, out: 0.4, edge: 0xff5a30, glow: 1.05, order: 8, ...o });
const stones = (V, x, z, r, n, up = 7) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU + 0.4, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; V.emit({ x: px, y: V.h(px, pz) + 0.15, z: pz, n: 2, frame: F.SHARD, color: 0x8a6a58, color2: 0x3a2018, size: 0.27, life: 0.75, speed: 2.4, dir: a, cone: 0.6, up, grav: 19, drag: 0.4, spin: 9 }); } };
const dust = (V, x, z, r, n = 12) => V.emit({ x, y: V.h(x, z) + 0.3, z, n, frame: F.SMOKE, smoke: true, color: 0x8a6e60, alpha: 0.4, size: 1.1, size1: 2.8, life: 0.7, speed: r * 1.6, drag: 3.2 });
const embers = (V, x, z, n, o = {}) => V.emit({ x, y: 1, z, n, frame: F.EMBER, color: HOT, color2: 0xd01008, size: 0.42, life: 0.6, speed: 8, up: 5, grav: 9, drag: 1.6, ...o });
/** He lands, or tears something out of the ground: how big says how much of it. */
export function redBurst(R, ev, x, z, r, great = false) {
  const V = R.vfx; if (!V) return;
  V.impact({ x, z, radius: r * 0.72, color: 0xff7a50, color2: 0x9a1006, kind: 'crack', dust: true });
  const n = great ? 7 : 5; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + 0.5; seam(V, x + Math.cos(a) * 0.6, z + Math.sin(a) * 0.6, x + Math.cos(a + 0.12) * r, z + Math.sin(a + 0.12) * r, great ? 1.5 : 1, 1.5); }
  if (great) for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.2; V.later(0.03 + (i % 3) * 0.04, () => spike(V, x + Math.cos(a) * r * 0.62, z + Math.sin(a) * r * 0.62, 0.62)); }
  spike(V, x, z - 0.4, great ? 1.25 : 0.85, { draw: 0.06 }); stones(V, x, z, r * 0.65, Math.round(6 + r * 1.5), great ? 10 : 7); dust(V, x, z, r); embers(V, x, z, great ? 34 : 20, { speed: r * 2.2 });
  shake(R, ev, great ? 0.75 : 0.5);
}
export function redFx(R, ev) {
  const V = R.vfx, { x, z, k } = ev; if (!V) return;
  if (ev.sig === 'rend') {
    if (k === 'cast') { // the claws go out: three of them, and three furrows behind them
      const c = Math.cos(ev.dir), s = Math.sin(ev.dir), L = ev.len; swing(R, ev, 'rendCut', 0.2);
      for (const o of [-1, 0, 1]) { const w = o * ev.width * 0.3; seam(V, x + c * 1 - s * w, z + s * 1 + c * w, x + c * (L - Math.abs(o) * 1.4) - s * w * 1.15, z + s * (L - Math.abs(o) * 1.4) + c * w * 1.15, 1.05, 1.3, 0.14); }
      claws(V, x + c * 2.6, z + s * 2.6, ev.dir, { move: [c * (L - 5), s * (L - 5)], w: 8.4, h: 5.6, dur: 0.46 });
      for (const q of [0.35, 0.7, 1]) V.later(q * 0.14, () => { stones(V, x + c * L * q, z + s * L * q, 0.8, 4, 6); embers(V, x + c * L * q, z + s * L * q, 6, { dir: ev.dir, cone: 0.7 }); });
      shake(R, ev, 0.3);
    } else if (k === 'back') { // and are torn back
      swing(R, ev, 'heavyCut', 0.22);
      for (const [ex, ez] of ev.pts || []) {
        const a = Math.atan2(z - ez, x - ex), L = Math.hypot(x - ex, z - ez); seam(V, ex, ez, ex + Math.cos(a) * L * 0.85, ez + Math.sin(a) * L * 0.85, 0.9, 0.9);
        V.emit({ x: ex, y: 1.1, z: ez, n: 10, frame: F.EMBER, color: HOT, color2: 0xc00808, size: 0.45, life: 0.4, speed: L * 2.4, dir: a, cone: 0.16, drag: 0.8, stretch: 2 });
      }
      const f = (ev.pts || [])[0], d = f ? Math.atan2(z - f[1], x - f[0]) : ev.dir + Math.PI, L = f ? Math.min(9, Math.hypot(x - f[0], z - f[1])) : 8;
      claws(V, x - Math.cos(d) * L, z - Math.sin(d) * L, d, { move: [Math.cos(d) * L * 0.8, Math.sin(d) * L * 0.8], flip: false, w: 8.4, h: 5.6, dur: 0.36 }); shake(R, ev, 0.42);
    }
  } else if (ev.sig === 'comet') { // what he came down on goes up
    swing(R, ev, 'heavyCut', 0.2); const r = ev.radius; V.impact({ x, z, radius: r * 0.6, color: 0xff7a50, color2: 0x9a1006, kind: 'crack', dust: true });
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + 0.13, q = r * (i % 2 ? 0.5 : 0.85); V.later(i % 2 ? 0 : 0.07, () => spike(V, x + Math.cos(a) * q, z + Math.sin(a) * q, i % 2 ? 0.7 : 0.95)); }
    stones(V, x, z, r * 0.7, 16, 11); dust(V, x, z, r, 18); embers(V, x, z, 30, { speed: r * 2 }); shake(R, ev, 0.65);
  } else if (ev.sig === 'axe') {
    if (k === 'cast') { swing(R, ev, 'discus', 0.24); shake(R, ev, 0.16); }
    else if (k === 'bite') { V.impact({ x, z, radius: 2.2, color: 0xff7a50, color2: 0x9a1006, kind: 'crack', dust: true }); stones(V, x, z, 1.1, 8); embers(V, x, z, 14); shake(R, ev, 0.34); }
    else if (k === 'grind') { V.arc({ x, z, y: 0.95, dir: Math.random() * TAU, range: ev.radius * 0.95, angle: TAU * 0.8, color: 0xffb090, color2: 0xd01808, dur: 0.3, width: 0.34, tail: 0.9, sweep: 0.2 }); if (ev.n) embers(V, x, z, 5, { speed: 10 }); }
    else if (k === 'haul') { const a = Math.atan2(ev.tz - z, ev.tx - x), L = Math.hypot(ev.tx - x, ev.tz - z); swing(R, ev, 'dash', 0.2); V.wake({ x0: x, z0: z, x1: ev.tx, z1: ev.tz, style: 'rend', width: 1.7, dur: 0.4, draw: 0.16 }); if (L > 2) { along(V, x, z, a, L, 2.6, { dur: 0.36 }); seam(V, x, z, ev.tx, ev.tz, 1.2, 1); } dust(V, x, z, 2, 8); shake(R, ev, 0.3); }
    else if (k === 'burst') { if (ev.own) swing(R, ev, 'heavyCut', 0.2); redBurst(R, ev, x, z, ev.radius, !!ev.own); }
  }
}
/** Send Off: the kick, and what goes down the lane from it. */
export function kickFx(R, ev, width) {
  const V = R.vfx, { x, z, k } = ev; if (!V) return;
  if (k === 'crash') { redBurst(R, ev, x, z, 2.2); return; }
  if (k === 'land') { V.impact({ x, z, radius: ev.wall ? 4 : 2.8, color: 0xff7a50, color2: 0x9a1006, kind: 'crack', dust: true }); stones(V, x, z, ev.wall ? 2 : 1.3, ev.wall ? 14 : 9, ev.wall ? 11 : 7); dust(V, x, z, 3); shake(R, ev, ev.wall ? 0.6 : 0.4); return; }
  const c = Math.cos(ev.dir), s = Math.sin(ev.dir), L = ev.len, tx = ev.tx, tz = ev.tz; swing(R, ev, 'cone', 0.2);
  along(V, tx - c * 0.6, tz - s * 0.6, ev.dir, L + 1, Math.max(4.4, width * 2.2), { dur: 0.6 }); V.later(0.05, () => along(V, tx, tz, ev.dir, L * 0.8, 2.8, { flip: true, dur: 0.4 }));
  spike(V, tx, tz - 0.3, 1.15, { draw: 0.05 }); V.impact({ x: tx, z: tz, radius: 2.8, color: 0xff9a70, color2: 0xa81408, kind: 'crack', dust: true });
  for (const o of [-1, 0, 1]) seam(V, tx, tz, tx + Math.cos(ev.dir + o * 0.13) * L * (o ? 0.8 : 1), tz + Math.sin(ev.dir + o * 0.13) * L * (o ? 0.8 : 1), o ? 0.9 : 1.6, 1.7, 0.1);
  for (let i = 1; i <= 5; i++) V.later(i * 0.035, () => { const q = L * i / 5; stones(V, tx + c * q, tz + s * q, 1, 5, 8); embers(V, tx + c * q, tz + s * q, 5, { dir: ev.dir, cone: 0.8, speed: 12 }); });
  shake(R, ev, 0.8);
}
/** Blood Tether is called: a wave of it, and a spike under each of those it binds. (The chains themselves: ChainView.) */
export function tetherFx(R, ev, at) {
  const V = R.vfx, { x, z } = ev; swing(R, ev, 'nova', 0.3); redBurst(R, ev, x, z, 5, true);
  (ev.ids || []).forEach((id, i) => { const g = at(id); if (g) V.later(0.05 + i * 0.07, () => { spike(V, g.x, g.z, 1.25); V.impact({ x: g.x, z: g.z, radius: 2, color: 0xff6a4a, color2: 0x901006, kind: 'crack' }); }); });
}
/** Crimson Rush: he goes through them like the claws do. */
export function rushFx(R, ev) {
  const V = R.vfx, { x, z } = ev, a = Math.atan2(ev.ez - z, ev.ex - x), L = Math.hypot(ev.ex - x, ev.ez - z), c = Math.cos(a), s = Math.sin(a);
  V.wake({ x0: x, z0: z, x1: ev.ex, z1: ev.ez, style: 'rend', dur: 0.55, width: 2.6 }); claws(V, x + c * 2, z + s * 2, a, { move: [c * (L - 2), s * (L - 2)], w: 10.5, h: 7, dur: 0.5 });
  for (const o of [-1, 0, 1]) seam(V, x - s * o * 1.2, z + c * o * 1.2, ev.ex - s * o * 1.2, ev.ez + c * o * 1.2, 1.2, 1.8, 0.2);
  for (let i = 0; i < 6; i++) V.later(i * 0.035, () => { dust(V, x + c * L * i / 6, z + s * L * i / 6, 2.4, 4); embers(V, x + c * L * i / 6, z + s * L * i / 6, 7); }); shake(R, ev, 0.4);
}
export function rushSlamFx(R, ev) { const r = ev.r || 6; swing(R, ev, 'heavyCut', 0.2); redBurst(R, ev, ev.x, ev.z, r, true); R.vfx.later(0.09, () => { for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; spike(R.vfx, ev.x + Math.cos(a) * r * 0.95, ev.z + Math.sin(a) * r * 0.95, 0.75); } shake(R, ev, 0.9); }); }
/** (skillfx.js) Q's three blows, and his run in the Limit Break. */
export function redBlow(R, ev, fx) {
  const V = R.vfx, { x, z } = ev, a = ev.dir, c = Math.cos(a), s = Math.sin(a);
  if (fx === 'red_cut' || fx === 'red_back') {
    const two = fx === 'red_back'; swing(R, ev, two ? 'riposteCut' : 'rendCut', two ? 0.22 : 0.18);
    V.arc({ x, z, y: two ? 1.15 : 0.95, dir: a, range: ev.range, angle: ev.angle, color: two ? 0xffc0a0 : 0xff7a60, color2: two ? 0xd81808 : 0x8a0810, dur: two ? 0.36 : 0.28, width: two ? 0.66 : 0.5, flip: two });
    if (two) V.arc({ x, z, y: 0.6, dir: a, range: ev.range * 0.72, angle: ev.angle * 0.9, color: 0xff5a40, color2: 0x5a0008, dur: 0.3, width: 0.5, flip: true });
    embers(V, x + c * ev.range * 0.6, z + s * ev.range * 0.6, two ? 14 : 8, { dir: a, cone: 1 }); shake(R, ev, two ? 0.28 : 0.2); return true;
  }
  if (fx === 'red_sunder') {
    const L = ev.range || 11, g = L * 0.92; swing(R, ev, 'heavyCut', 0.2); along(V, x + c, z + s, a, g, 4, { dur: 0.5 }); seam(V, x + c, z + s, x + c * L, z + s * L, 2.1, 1.6, 0.1); for (const o of [-1, 1]) seam(V, x + c * 2, z + s * 2, x + Math.cos(a + o * 0.2) * L * 0.75, z + Math.sin(a + o * 0.2) * L * 0.75, 0.9, 1.3, 0.12);
    for (let i = 1; i <= 4; i++) V.later(i * 0.03, () => { const q = L * i / 4; spike(V, x + c * q, z + s * q, 0.55 + 0.1 * i); stones(V, x + c * q, z + s * q, 0.9, 5, 8); }); shake(R, ev, 0.5); return true;
  }
  return false;
}
export function hellrushFx(R, ev, x1, z1) {
  const V = R.vfx, { x, z } = ev, a = Math.atan2(z1 - z, x1 - x), L = Math.hypot(x1 - x, z1 - z); if (!(L > 0.5)) return;
  V.wake({ x0: x, z0: z, x1, z1, style: 'rend', width: 2.4, dur: 0.5 }); along(V, x, z, a, L, 3.6, { dur: 0.42 }); V.fireLine({ pts: [[x, z], [(x + x1) / 2, (z + z1) / 2], [x1, z1]], life: 1.6, width: 1.3 }); seam(V, x, z, x1, z1, 1.5, 1.4); shake(R, ev, 0.36);
}

/** The axe where it stands, and the chain that runs to it from his hand; and the chains of Blood Tether, from one to the next of those it binds. */
export class ChainView {
  constructor(R) { this.R = R; this.axes = new Map(); this.binds = []; }
  bind(ids, secs, hero) { this.binds.push({ ids, until: this.R.time + secs, hero, born: this.R.time }); }
  links() {
    if (this.mesh) return this.mesh;
    const m = this.mesh = new THREE.InstancedMesh(new THREE.TorusGeometry(0.15, 0.05, 5, 9).scale(1.45, 1, 1), new THREE.MeshStandardMaterial({ color: 0x5a3030, metalness: 0.7, roughness: 0.38, emissive: 0xb01808, emissiveIntensity: 0.55 }), 240);
    m.frustumCulled = false; m.count = 0; this.R.scene.add(m); return m;
  }
  run(ax, ay, az, bx, by, bz, sag) {
    const M = this.links(), L = Math.hypot(bx - ax, by - ay, bz - az), n = Math.min(60, Math.ceil(L / 0.36)), D = this.d || (this.d = new THREE.Object3D()), yaw = -Math.atan2(bz - az, bx - ax);
    for (let i = 0; i < n && this.n < 240; i++) { const q = (i + 0.5) / n, w = Math.sin(q * Math.PI); D.position.set(ax + (bx - ax) * q, ay + (by - ay) * q - sag * w, az + (bz - az) * q); D.rotation.set(i % 2 ? Math.PI / 2 : 0, yaw, Math.atan2(by - ay - sag * Math.PI * Math.cos(q * Math.PI), Math.hypot(bx - ax, bz - az) || 1), 'YXZ'); D.updateMatrix(); M.setMatrixAt(this.n++, D.matrix); }
  }
  update(world, dt) {
    const R = this.R, list = world.heroes && world.heroes.length ? world.heroes.map((h) => [h.player, h.pid]) : [[world.player, 0]], any = this.binds.length || list.some(([p]) => p && ((p.rk && p.rk.k === 'axe') || p.axeStorm));
    if (!any && !this.on) return; this.on = !!any; this.n = 0;
    const at = (p) => (p === world.player && R.hero ? R.hero.group.position : p), seen = new Set();
    for (const [p, id] of list) {
      let A = p && !p.dead && p.rk && p.rk.k === 'axe' ? p.rk : null; if (!A && p && !p.dead && p.axeStorm) { const g = at(p), b = R.time * 9.5; A = { at: 0, land: 0.12, x: g.x + Math.cos(b) * 6.4, z: g.z + Math.sin(b) * 6.4, storm: b }; } /* (2.92.0) Axe Storm: round him on its chain */ if (!A) continue; seen.add(id);
      let m = this.axes.get(id);
      if (!m) { m = new THREE.Group(); m.userData.born = R.time; R.scene.add(m); this.axes.set(id, m); loadProp('chain_axe').then((P) => { if (!P || !P.geometry) return; const s = new THREE.Mesh(P.geometry, P.material), k = 2.5 / Math.max(0.01, P.size.y); s.scale.setScalar(k); s.position.y = -0.55 * P.size.y * k; s.castShadow = true; const t = new THREE.Group(); t.add(s); t.rotation.z = Math.PI / 2; m.add(t); }); }
      const g = at(p), S = RED.axe, L = Math.max(0.1, A.land - A.at), q = Math.min(1, (R.time - m.userData.born) / L), flying = q < 1; // (its own clock: a friend's comes with their word of it)
      const x = g.x + (A.x - g.x) * q, z = g.z + (A.z - g.z) * q, y = V3h(R, x, z) + 0.95 + (flying ? Math.sin(q * Math.PI) * 0.8 : 0);
      m.position.set(x, y, z); if (A.storm) m.rotation.y = -A.storm - Math.PI / 2; else m.rotation.y -= dt * (A.go ? 0 : flying ? 26 : 17); this.run(g.x, V3h(R, g.x, g.z) + 1.15, g.z, x, y, z, A.go || A.storm ? 0.05 : 0.5); void S;
    }
    for (const [id, m] of this.axes) if (!seen.has(id)) { R.scene.remove(m); this.axes.delete(id); }
    this.binds = this.binds.filter((B) => B.until > R.time);
    for (const B of this.binds) {
      const foes = B.ids.map((id) => world.enemies.find((e) => e.id === id && !e.dead)).filter(Boolean); if (foes.length < 1) continue;
      const pts = foes.map((e) => { const v = R.views && R.views.get(e.id), g = v && v.model ? v.model.group.position : e; return [g.x, V3h(R, g.x, g.z) + 1.1, g.z]; });
      const h = (list.find(([, id]) => id === B.hero) || list[0])[0]; if (h && R.time - B.born < 1) { const g = at(h); for (const q of pts) this.run(g.x, V3h(R, g.x, g.z) + 1.15, g.z, ...q, 0.25); }
      for (let i = 0; i < pts.length; i++) if (pts.length > 2 || i + 1 < pts.length) this.run(...pts[i], ...pts[(i + 1) % pts.length], 0.35);
    }
    const M = this.links(); M.count = this.n; M.instanceMatrix.needsUpdate = true;
  }
}
const V3h = (R, x, z) => (R.vfx ? R.vfx.h(x, z) : 0);
