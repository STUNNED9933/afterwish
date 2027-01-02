// (2.82.0) What the Assassin's reworked skills look like (sim/darkwork.js): needles that stay in, a lotus of knives that opens and shuts, and the dark. Her own two paintings (assets/fx/f5_assassin_*), smoke, steel; no drawn lines.
import { F } from './vfx.js';
import { onLand as sprite } from './paintfx.js';

const TAU = Math.PI * 2, CROSS = 'f5_assassin_hit', PALE = 0xe8d8ff, VIO = 0x9a50ff, DEEP = 0x2a1048;
const shake = (R, ev, k) => { if (ev.ally) k *= 0.35; R.shake = Math.max(R.shake || 0, k); };
const swing = (R, ev, move, dur) => { const an = ev.ally ? R.allyAnim && R.allyAnim(ev.hero) : R.heroAnim; if (an && !ev.echo && !ev.auto) { an.move = move; an.swing = 0; an.swingDur = dur; } };
const at = (R, id) => { const v = R.views && R.views.get(id); return v && v.model ? v.model.group.position : null; };
const cross = (V, x, z, s, o = {}) => sprite(V, CROSS, { x, z, y: V.h(x, z) + 1.25, w: s, h: s, stand: true, way: 'along', draw: 0.06, dur: 0.36, out: 0.35, edge: VIO, glow: 1.1, ...o });
const smoke = (V, x, z, r, n, o = {}) => V.emit({ x, y: V.h(x, z) + 0.5, z, n, frame: F.SMOKE, smoke: true, color: 0x160a26, alpha: 0.55, size: 1.6, size1: 3.2, life: 1.1, speed: r, spread: r * 0.4, up: 0.5, drag: 2.2, ...o });
export function nightFx(R, ev) {
  const V = R.vfx, { x, z, k } = ev; if (!V) return;
  if (ev.sig === 'needles') {
    const held = R.needled || (R.needled = new Map());
    if (k === 'cast') {
      swing(R, ev, 'line', 0.16); for (const o of [-1, 0, 1]) { const a = ev.dir + o * ev.spread; V.wake({ x0: x + Math.cos(a), z0: z + Math.sin(a), x1: x + Math.cos(a) * ev.len, z1: z + Math.sin(a) * ev.len, y: 1.2, width: 0.32, color: 0xffffff, color2: VIO, dur: 0.26, draw: 0.08 }); }
      for (const [id, n] of ev.ids || []) { const H = { n: Math.min(3, n + ((held.get(id) || {}).n || 0)), on: true }, was = held.get(id); if (was) was.on = false; held.set(id, H);
        V.every(6, 0.13, (i) => { const g = H.on && at(R, id); if (!g) return; const q = i % H.n; V.emit({ x: g.x + Math.cos(q * 2.1 + 0.6) * 0.32, y: g.y + 1.05 + q * 0.28, z: g.z + Math.sin(q * 2.1 + 0.6) * 0.32, n: 1, frame: F.BLADE, color: PALE, color2: VIO, size: 0.95, size1: 0.85, life: 0.17, speed: 0.01, always: true }); }); }
      shake(R, ev, 0.12);
    } else { // out, all at once, and back to her hand
      swing(R, ev, 'cone', 0.18); for (const H of held.values()) H.on = false; held.clear();
      for (const [ex, ez, n] of ev.pts || []) { cross(V, ex, ez, 1.7 + n * 0.55, { lean: n }); const a = Math.atan2(z - ez, x - ex), L = Math.hypot(x - ex, z - ez); V.emit({ x: ex, y: 1.2, z: ez, n: 3 * n, frame: F.BLADE, color: 0xffffff, color2: VIO, size: 0.42, life: 0.22, speed: Math.min(60, L / 0.2), dir: a, cone: 0.1, stretch: 2.2, drag: 0.3 }); V.emit({ x: ex, y: 1.1, z: ez, n: 5 + 2 * n, frame: F.WISP, color: VIO, color2: DEEP, size: 0.5, life: 0.5, speed: 4, up: 2, drag: 2 }); }
      shake(R, ev, 0.16 + 0.05 * Math.min(6, ev.n || 0));
    }
  } else if (ev.sig === 'hush') {
    swing(R, ev, 'nova', 0.2); const { tx, tz, radius: r, secs } = ev; V.wake({ x0: x, z0: z, x1: tx, z1: tz, y: 1.3, width: 0.4, color: PALE, color2: DEEP, dur: 0.24, draw: 0.12 });
    V.later(0.08, () => {
      smoke(V, tx, tz, r * 1.6, 26); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.4; V.inkPool({ x: tx + Math.cos(a) * r * 0.42, z: tz + Math.sin(a) * r * 0.42, dur: secs, radius: r * 0.62 }); } V.inkPool({ x: tx, z: tz, dur: secs, radius: r * 0.8 });
      V.every(secs - 0.4, 0.07, (i) => { const a = i * 2.39996, q = r * (0.35 + 0.6 * ((i * 0.37) % 1)), px = tx + Math.cos(a) * q, pz = tz + Math.sin(a) * q; smoke(V, px, pz, 0.6, 1, { life: 1.3, alpha: 0.42 }); if (i % 3 === 0) V.emit({ x: tx + Math.cos(a) * r, y: 0.4, z: tz + Math.sin(a) * r, n: 1, frame: F.WISP, color: 0xb890ff, color2: DEEP, size: 0.6, life: 0.9, speed: 1.6, dir: a + 1.57, up: 1.4 }); if (i % 11 === 0) V.emit({ x: px, y: 1.3, z: pz, n: 2, frame: F.STAR, color: PALE, color2: VIO, size: 0.3, life: 0.3, speed: 0.3 }); }); // (eyes in it)
      shake(R, ev, 0.3);
    });
  }
}
/** (skillfx.js) both blades, through everything in front. */
export function bothBladesFx(R, ev) {
  const V = R.vfx, { x, z } = ev, a = ev.dir, r = ev.range; swing(R, ev, 'cone', 0.18);
  for (const o of [0, 1]) V.arc({ x, z, y: o ? 0.85 : 1.25, dir: a, range: r, angle: ev.angle, color: PALE, color2: VIO, dur: 0.26, width: 0.42, flip: !!o, tilt: o ? 0.3 : -0.3, ...(ev.angle > 5 ? { tail: 0.9, sweep: 0.1 } : {}) });
  if (ev.angle > 5) cross(V, x, z, r * 0.8, {}); else cross(V, x + Math.cos(a) * r * 0.6, z + Math.sin(a) * r * 0.6, 3, {}); // (2.127.0) shake(R, ev, 0.24);
}
/** (skillfx.js) the lotus: a ring of knives opens where it lands, stands, and shuts. */
export function lotusFx(R, ev) {
  const V = R.vfx, { tx, tz, radius: r } = ev; swing(R, ev, 'nova', 0.22); V.wake({ x0: ev.x, z0: ev.z, x1: tx, z1: tz, y: 1.2, width: 0.5, color: PALE, color2: VIO, dur: 0.22, draw: 0.08 });
  for (const [m, w, turn] of [[12, 1, 0], [8, 0.55, 0.3]]) for (let i = 0; i < m; i++) { const a = (i / m) * TAU + turn; V.emit({ x: tx, y: 0.9 + turn, z: tz, n: 1, frame: F.BLADE, color: 0xffffff, color2: VIO, size: 1.15 * (0.6 + 0.4 * w), size1: 0.8, life: 0.34, speed: r * w * 6.4, dir: a, cone: 0.01, drag: 5, stretch: 1.8 }); }
  V.arc({ x: tx, z: tz, y: 0.8, dir: 0, range: r, angle: TAU, color: PALE, color2: VIO, dur: 0.34, width: 0.4, tail: 0.9, sweep: 0.12 });
  V.later(0.24, () => { for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; V.emit({ x: tx + Math.cos(a) * r * 0.9, y: 0.9, z: tz + Math.sin(a) * r * 0.9, n: 1, frame: F.BLADE, color: PALE, color2: DEEP, size: 0.95, size1: 0.3, life: 0.24, speed: r * 4, dir: a + Math.PI, cone: 0.02, stretch: 2 }); } cross(V, tx, tz, r * 0.8, { dur: 0.4 }); shake(R, ev, 0.34); });
  shake(R, ev, 0.28);
}
