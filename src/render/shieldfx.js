// (2.80.0) What the Bulwark's combinations look like (sim/shieldwork.js): light swept off sword and shield, broken ground, and her own shield going round her. No drawn lines, no flat plates.
import * as THREE from 'three';
import { F } from './vfx.js';
import { COMBO } from '../sim/shieldwork.js';
import { loadProp } from './props.js';

const TAU = Math.PI * 2, GOLD = 0xffd27a, PALE = 0xfff3cc, DEEP = 0xffa42a;
const shake = (R, k) => { R.shake = Math.max(R.shake || 0, k); };
const animOf = (R, ev) => (ev.ally ? R.allyAnim && R.allyAnim(ev.hero) : R.heroAnim);
/** Light drawn in from `r` to the middle: what is dragged goes with it. */
function drawnIn(V, x, z, r, n, dur = 0.34) {
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU + 0.3; V.emit({ x: x + Math.cos(a) * r, y: 0.7, z: z + Math.sin(a) * r, n: 3, frame: F.WISP, color: PALE, color2: DEEP, size: 0.7, size1: 0.2, life: dur, speed: r / dur * 0.8, dir: a + Math.PI, cone: 0.06, stretch: 2.4, drag: 0.4 }); }
}
export function shieldFx(R, ev) {
  const V = R.vfx; if (!V) return;
  const { x, z } = ev, an = animOf(R, ev);
  if (ev.k === 'spin') { // Dawn Wheel: round, twice, the second the other way and harder
    if (an) { an.spin = 1; an.spinTwice = ev.n === 0; }
    const r = ev.radius, two = ev.n === 1;
    V.arc({ x, z, y: two ? 1.25 : 0.85, dir: Math.random() * TAU, range: r, angle: TAU, color: PALE, color2: two ? 0xffc040 : DEEP, dur: two ? 0.46 : 0.34, width: two ? 0.62 : 0.46, tail: 0.9, flip: two, sweep: 0.16 });
    if (two) V.arc({ x, z, y: 0.5, dir: Math.random() * TAU, range: r * 0.72, angle: TAU, color: 0xdfe9ff, color2: 0x7f9ccc, dur: 0.34, width: 0.4, tail: 0.85, sweep: 0.16 });
    drawnIn(V, x, z, r, 10);
    V.emit({ x, y: V.h(x, z) + 0.2, z, n: two ? 16 : 9, frame: F.SMOKE, smoke: true, color: 0x9a8a6c, alpha: 0.35, size: 0.9, size1: 2.2, life: 0.6, speed: r * 1.6, drag: 3 });
    shake(R, two ? 0.38 : 0.22);
  } else if (ev.k === 'left') { // Falling Dawn: light bursts where she left
    V.impact({ x, z, radius: ev.radius * 0.7, color: PALE, color2: DEEP, kind: 'crack', dust: true });
    V.emit({ x, y: 0.3, z, n: 26, frame: F.GLOW, color: PALE, color2: 0xffb030, size: 0.5, size1: 0.1, life: 0.7, speed: 1.4, spread: ev.radius * 0.5, up: 11, drag: 0.6 });
    shake(R, 0.25);
  } else if (ev.k === 'grip') { // Dawn's Grip: light is drawn in to her from all round, and they come with it
    if (an) { an.move = 'cone'; an.swing = 0; an.swingDur = 0.22; }
    drawnIn(V, x, z, ev.radius, 18, 0.42);
    V.decal({ x, z, kind: 'sun', size: ev.radius * 0.9, color: 0xc98a2a, dur: 0.7, spin: 0.6, alpha: 0.5 });
    V.emit({ x, y: 0.4, z, n: 20, frame: F.SPARK, color: PALE, color2: DEEP, size: 0.3, life: 0.5, speed: 8, up: 7, grav: 12, drag: 1.5, stretch: 2 });
    shake(R, 0.42);
  } else if (ev.k === 'wide') { // Orbit, flung out by Q
    V.arc({ x, z, y: 1, dir: Math.random() * TAU, range: ev.radius, angle: TAU, color: 0xeef4ff, color2: GOLD, dur: 0.36, width: 0.22, tail: 0.95, sweep: 0.2 });
    shake(R, 0.14);
  } else if (ev.k === 'cast' && ev.sig === 'sw_orbit') {
    if (an) { an.move = 'shieldBash'; an.swing = 0; an.swingDur = 0.2; }
    V.emit({ x, y: 1.2, z, n: 14, frame: F.SPARK, color: PALE, color2: DEEP, size: 0.26, life: 0.35, speed: 9, up: 2, drag: 3, stretch: 2 });
  }
}
/** She comes down (Falling Slam, Vault, Falling Dawn): stone and dust, not ice; the wider ones with light in the cracks. */
export function slamFx(R, ev) {
  const V = R.vfx, { x, z } = ev, r = ev.radius || 4, great = r > 5.9, gy = V.h(x, z);
  V.impact({ x, z, radius: r * 0.75, color: great ? 0xffd890 : 0xe0c090, color2: 0xa8702c, kind: 'crack', dust: true });
  const n = Math.round(6 + r * 1.6);
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU, ex = x + Math.cos(a) * r * 0.7, ez = z + Math.sin(a) * r * 0.7; V.emit({ x: ex, y: gy + 0.15, z: ez, n: 2, frame: F.SHARD, color: 0x9a8260, color2: 0x4a3a2a, size: 0.26, life: 0.7, speed: 2.4, dir: a, cone: 0.6, up: 7, grav: 19, drag: 0.4, spin: 9 }); }
  V.emit({ x, y: gy + 0.3, z, n: 12, frame: F.SMOKE, smoke: true, color: 0x9a8a6c, alpha: 0.4, size: 1.1, size1: 2.8, life: 0.7, speed: r * 1.5, drag: 3.2 });
  V.ring({ x, z, r0: 0.6, r1: r, color: 0xffdf9a, dur: 0.26, thick: 0.06 });
  if (great) V.emit({ x, y: gy + 0.3, z, n: 22, frame: F.SPARK, color: PALE, color2: DEEP, size: 0.3, life: 0.6, speed: r * 1.6, up: 7, grav: 12, drag: 1.6, stretch: 2 });
  shake(R, great ? 0.5 : 0.34);
}
/** (skillfx.js nova) Shield Stomp, and Dawnquake when it runs right out: the ground goes, in rings. */
export function stompFx(R, ev) {
  const V = R.vfx, { x, z, radius: r } = ev, great = r > 8, an = animOf(R, ev);
  if (an) { an.move = 'heavyCut'; an.swing = 0; an.swingDur = 0.2; an.spin = 0; }
  V.impact({ x, z, radius: great ? 4.4 : 3, color: 0xffd890, color2: 0xb87a30, kind: 'crack', dust: true });
  const rings = great ? 3 : 1;
  for (let k = 0; k < rings; k++) V.later(k * 0.07, () => {
    const q = great ? r * (0.42 + 0.29 * k) : r * 0.8, n = great ? 12 + k * 5 : 12;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + k, ex = x + Math.cos(a) * q, ez = z + Math.sin(a) * q, gy = V.h(ex, ez);
      V.emit({ x: ex, y: gy + 0.15, z: ez, n: 2, frame: F.SHARD, color: 0x9a8260, color2: 0x4a3a2a, size: great ? 0.34 : 0.22, life: 0.7, speed: 1.6, up: great ? 9 : 6, grav: 19, drag: 0.4, spin: 9 });
      if (i % 2 === k % 2) V.emit({ x: ex, y: gy + 0.2, z: ez, n: 1, frame: F.GLOW, color: PALE, color2: DEEP, size: great ? 1 : 0.6, size1: 0.1, life: 0.45, speed: 0.6, up: great ? 6 : 3, drag: 1 });
    }
    V.ring({ x, z, r0: Math.max(0.6, q * 0.5), r1: q, color: 0xffdf9a, dur: 0.24, thick: 0.05 });
    shake(R, great ? 0.5 : 0.34);
  });
  if (ev.pull) drawnIn(V, x, z, r, great ? 16 : 9, 0.36);
}

/** The shield that circles her: the one she throws, upright, turning as it goes, a wake of light behind it. */
export class OrbitFx {
  constructor(R) { this.R = R; this.own = new Map(); this.beat = 0; }
  update(world, dt) {
    const R = this.R, V = R.vfx, list = world.heroes && world.heroes.length ? world.heroes.map((h) => [h.player, h.pid]) : [[world.player, 0]];
    if (!this.own.size && !list.some(([p]) => p && p.orbit)) return;
    this.beat -= dt; const beat = this.beat <= 0; if (beat) this.beat = 0.03;
    const seen = new Set();
    for (const [p, id] of list) {
      const O = p && !p.dead && p.orbit; if (!O) continue;
      seen.add(id);
      let m = this.own.get(id);
      if (!m) {
        m = new THREE.Group(); m.userData.turn = new THREE.Group(); m.add(m.userData.turn); R.scene.add(m); this.own.set(id, m);
        loadProp('shield').then((P) => { if (!P || !P.geometry) return; const s = new THREE.Mesh(P.geometry, P.material), k = 1.7 / Math.max(0.01, P.size.y); s.scale.setScalar(k); s.castShadow = true; m.userData.turn.add(s); });
      }
      const g = p === world.player && R.hero ? R.hero.group.position : p, wide = O.wide > 0 ? Math.sin(Math.min(1, O.wide) * Math.PI) : 0, S = COMBO.orbit, r = S.r * 0.75 + (S.wide - S.r * 0.75) * wide;
      const x = g.x + Math.cos(O.ang) * r, z = g.z + Math.sin(O.ang) * r;
      m.position.set(x, 1.15, z); m.rotation.y = -O.ang; m.userData.turn.rotation.z = R.time * 9;
      if (V && beat) V.emit({ x, y: V.h(x, z) + 1.15, z, n: 2, frame: F.WISP, color: PALE, color2: DEEP, size: 0.75, size1: 0.1, life: 0.3, speed: 2, dir: O.ang - Math.PI / 2, cone: 0.2, stretch: 1.6 });
    }
    for (const [id, m] of this.own) if (!seen.has(id)) { R.scene.remove(m); this.own.delete(id); }
  }
}
