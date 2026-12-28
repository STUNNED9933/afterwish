// (2.83.0) What the Pyromancer's reworked skills look like (sim/emberwork.js): a ring of fire that rolls out over the ground, pillars of it, and a small thing of fire with two beating wings. Her own two paintings (assets/fx/f5_pyromancer_*); no drawn lines.
import * as THREE from 'three';
import { F } from './vfx.js';
import { heightAt } from './terrain.js';
import { onLand as sprite, paintMat } from './paintfx.js';

const HIT = 'f5_pyromancer_hit', HOT = 0xfff0b0, ORANGE = 0xff8a20, RED = 0xff2a08, TAU = Math.PI * 2;
const shake = (R, ev, k) => { if (ev.ally) k *= 0.35; R.shake = Math.max(R.shake || 0, k); };
const swing = (R, ev, move, dur) => { const an = ev.ally ? R.allyAnim && R.allyAnim(ev.hero) : R.heroAnim; if (an && !ev.echo && !ev.auto) { an.move = move; an.swing = 0; an.swingDur = dur; } };
const from = (R, ev) => { const g = !ev.ally && R.hero && R.hero.group ? R.hero.group.position : null; return g ? { x: g.x, z: g.z } : { x: ev.x, z: ev.z }; };
const pillar = (V, x, z, s, o = {}) => sprite(V, HIT, { x, z, y: V.h(x, z) - 0.15, w: s * 0.62, h: s, stand: true, feet: true, way: 'up', draw: 0.1, dur: 0.62, out: 0.4, edge: ORANGE, glow: 1.15, lean: (Math.random() - 0.5) * 0.25, ...o });
const flames = (V, x, z, n, o = {}) => V.emit({ x, y: V.h(x, z) + 0.3, z, n, frame: F.FLAME, color: HOT, color2: RED, size: 0.95, size1: 0.25, life: 0.5, speed: 2.6, up: 4, spread: 0.6, ...o });
/** (skillfx.js) the second press: fire rolls out through all of them, low, as a wave does. */
export function rollFx(R, ev) {
  const V = R.vfx, p = from(R, ev), L = ev.range, T = L / 34; swing(R, ev, 'nova', 0.24);
  for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU + 0.1, c = Math.cos(a), n = Math.sin(a); pillar(V, p.x + c * 1.4, p.z + n * 1.4, 3, { dur: 0.62, out: 0.5, draw: 0.07, move: [c * (L - 1.4), n * (L - 1.4)], grow: [0.55, 1.15], y: -0.1 }); }
  for (let q = 1; q <= 6; q++) V.later((q / 6) * T, () => { for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + q * 0.35; flames(V, p.x + Math.cos(a) * L * (q / 6), p.z + Math.sin(a) * L * (q / 6), 2, { dir: a, cone: 0.7, speed: 5 }); } });
  V.emit({ x: p.x, y: 0.5, z: p.z, n: 48, frame: F.EMBER, color: HOT, color2: ORANGE, size: 0.4, life: 0.5, speed: L * 2.6, up: 1.5, drag: 1.6 }); V.patch({ x: p.x, z: p.z, radius: L * 0.5, color: ORANGE, color2: RED, dur: 0.7, alpha: 0.5 }); shake(R, ev, 0.22);
}
/** (skillfx.js) the third: whatever burns goes up where it stands. */
export function allUpFx(R, ev) {
  const V = R.vfx, P = ev.pts || []; swing(R, ev, 'sky', 0.34); const big = P.length > 8 ? 4.4 : 5.6;
  for (const [i, [x, z]] of P.entries()) V.later(0.07 + 0.012 * (i % 8), () => { pillar(V, x, z, big, { dur: 0.75 }); flames(V, x, z, 7, { up: 9, size: 1.2 }); V.disc({ x, z, r0: 0.4, r1: ev.radius, color: ORANGE, dur: 0.4, alpha: 0.4 }); V.decal({ x, z, kind: 'scorch', size: 3.6, color: RED, dur: 2.2, alpha: 0.7, additive: false }); V.emit({ x, y: 0.6, z, n: 8, frame: F.EMBER, color: HOT, color2: ORANGE, size: 0.3, life: 0.9, speed: 4, up: 9, grav: 9 }); });
  shake(R, ev, Math.min(0.55, 0.28 + P.length * 0.03));
}
/** The firefly: two wings of fire on a bright grain of it. */
function moth() {
  const g = new THREE.Group(), wings = [1, -1].map((side) => {
    const geo = new THREE.PlaneGeometry(1, 1.2, 4, 1), P = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < P.count; i++) { const u = P.getX(i) + 0.5; P.setX(i, u * side); uv.setX(i, 0.5 + 0.5 * u); } const m = new THREE.Mesh(geo, paintMat('dw_wing', { tint: 0xff9a3a, glow: 1.9, edge: ORANGE })), h = new THREE.Group(); m.rotation.x = -Math.PI / 2; m.renderOrder = 8; m.frustumCulled = false; h.add(m); g.add(h); return { h, m, side };
  });
  g.userData = { wings, drop() { for (const w of wings) { w.m.geometry.dispose(); w.m.material.dispose(); } } }; return g;
}
export function emberFx(R, ev) {
  const V = R.vfx, { x, z, k } = ev, id = ev.hero || 0; if (!V) return; const M = R.pyFlies || (R.pyFlies = new Map()); let H = M.get(id);
  if (k === 'cast') {
    if (H) H.on = false; swing(R, ev, 'cone', 0.2); const p = from(R, ev), g = moth(); H = { on: true, g, ax: p.x, az: p.z, bx: ev.tx, bz: ev.tz, t: 0, T: Math.max(0.08, ev.secs), n: 0, to: ev.to }; M.set(id, H); V.scene.add(g); let t = 0; const me = H;
    V.items.push({ update: (dt) => {
      t += dt; me.t += dt; if (!me.on || t > 6) { V.scene.remove(g); g.userData.drop(); if (M.get(id) === me) M.delete(id); return false; }
      const v = me.to && R.views && R.views.get(me.to), b = v && v.model ? v.model.group.position : null, bx = b ? b.x : me.bx, bz = b ? b.z : me.bz, q = Math.min(1, me.t / me.T), px = g.position.x, pz = g.position.z, w = Math.sin(q * Math.PI);
      const up = 1.5 + w * 0.9 + Math.sin(t * 9) * 0.08; g.position.set(me.ax + (bx - me.ax) * q, 0, me.az + (bz - me.az) * q); g.position.y = up + heightAt(g.position.x, g.position.z); // (her wings are a picture, lifted by hand; her sparks lift themselves)
      if (Math.hypot(g.position.x - px, g.position.z - pz) > 0.02) g.rotation.y = -Math.atan2(g.position.z - pz, g.position.x - px) - Math.PI / 2;
      const s = 0.85 + me.n * 0.08, beat = Math.sin(t * 34) * 0.7; g.scale.setScalar(s); for (const W of g.userData.wings) W.h.rotation.z = W.side * (0.25 + beat);
      V.emit({ x: g.position.x, y: up, z: g.position.z, n: 1, frame: F.GLOW, color: ORANGE, size: 1 + me.n * 0.12, life: 0.07, always: true }); V.emit({ x: g.position.x, y: up, z: g.position.z, n: 2, frame: F.EMBER, color: HOT, color2: RED, size: 0.36, size1: 0.1, life: 0.5, speed: 0.8, spread: 0.2 }); return true;
    } }); return;
  }
  if (k === 'hop') { flames(V, x, z, 6, { up: 3, size: 0.8 }); V.emit({ x, y: 1.3, z, n: 6, frame: F.SPARK, color: HOT, color2: ORANGE, size: 0.28, life: 0.3, speed: 7, stretch: 2 }); if (H) { H.ax = H.g.position.x; H.az = H.g.position.z; H.bx = ev.tx; H.bz = ev.tz; H.to = ev.to; H.t = 0; H.T = ev.secs; H.n = ev.n; } }
  else if (k === 'burst') {
    if (H) H.on = false; const s = 4.4 + ev.n * 0.4; pillar(V, x, z, s, { dur: 0.7 }); for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.4; V.later(0.03, () => pillar(V, x + Math.cos(a) * ev.radius * 0.6, z + Math.sin(a) * ev.radius * 0.6, s * 0.6)); }
    V.disc({ x, z, r0: 0.4, r1: ev.radius * 1.1, color: ORANGE, dur: 0.4, alpha: 0.5 }); V.decal({ x, z, kind: 'scorch', size: ev.radius * 1.9, color: RED, dur: 2.2, alpha: 0.7, additive: false }); flames(V, x, z, 10, { up: 6, spread: 1.6 }); V.emit({ x, y: 1, z, n: 26, frame: F.EMBER, color: HOT, color2: RED, size: 0.42, life: 0.8, speed: ev.radius * 3.4, up: 5, grav: 7 }); shake(R, ev, 0.24 + 0.03 * ev.n);
  }
}
