// (2.83.0) What the Frostbinder's and the Ley Mage's reworked skills look like (sim/prismwork.js, sim/wellwork.js): ice that stands, and a well in the ley. Their own paintings (assets/fx/f5_frostbinder_*, f5_leymage_*); no drawn lines.
import { F } from './vfx.js';
import { onLand as sprite } from './paintfx.js';

const ICE = 'f5_frostbinder_hit', WHIRL = 'f5_leymage_hit', LEYRING = 'f5_leymage_great', PALE = 0xeafaff, BLUE = 0x6ac0ff, VIO = 0x9a60ff, SOFT = 0xd8c8ff, TAU = Math.PI * 2;
const shake = (R, ev, k) => { if (ev.ally) k *= 0.35; R.shake = Math.max(R.shake || 0, k); };
const swing = (R, ev, move, dur) => { const an = ev.ally ? R.allyAnim && R.allyAnim(ev.hero) : R.heroAnim; if (an && !ev.echo && !ev.auto) { an.move = move; an.swing = 0; an.swingDur = dur; } };
const from = (R, ev) => { const g = !ev.ally && R.hero && R.hero.group ? R.hero.group.position : null; return g ? { x: g.x, z: g.z } : { x: ev.x, z: ev.z }; };
const ice = (V, x, z, h, o = {}) => sprite(V, ICE, { x, z, y: V.h(x, z) - 0.2, w: h * 0.62, h, stand: true, feet: true, way: 'up', draw: 0.09, dur: 0.7, out: 0.55, edge: BLUE, glow: 1.05, lean: (Math.random() - 0.5) * 0.2, ...o });
const shards = (V, x, z, n, o = {}) => V.emit({ x, y: V.h(x, z) + 1, z, n, frame: F.SHARD, color: PALE, color2: BLUE, size: 0.5, size1: 0.2, life: 0.55, speed: 9, up: 4, grav: 16, spin: 9, drag: 1.4, ...o });
const mist = (V, x, z, n, o = {}) => V.emit({ x, y: V.h(x, z) + 0.4, z, n, frame: F.SMOKE, smoke: true, color: 0xdff2ff, alpha: 0.4, size: 0.9, size1: 2.4, life: 0.8, speed: 3, up: 0.5, drag: 2.4, ...o });
export function prismFx(R, ev) {
  const V = R.vfx, { x, z, k } = ev; if (!V) return; const M = R.prismViews || (R.prismViews = new Map());
  if (k === 'cast') {
    swing(R, ev, 'heavyCut', 0.24); const H = { on: true }, { tx, tz } = ev; M.set(ev.id, H);
    V.later(0.06, () => { ice(V, tx, tz, 4.1, { dur: ev.secs + 0.2, out: 0.97, lean: 0, stop: () => !H.on }); for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.3; ice(V, tx + Math.cos(a) * ev.radius * 0.6, tz + Math.sin(a) * ev.radius * 0.6, 1.9, { dur: 0.55 }); } shards(V, tx, tz, 16); mist(V, tx, tz, 8); shake(R, ev, 0.2); });
    V.every(ev.secs, 0.22, () => { if (H.on) V.emit({ x: tx + (Math.random() - 0.5), y: V.h(tx, tz) + 0.5 + Math.random() * 3, z: tz + (Math.random() - 0.5), n: 1, frame: F.SNOW, color: 0xffffff, color2: BLUE, size: 0.22, life: 0.9, speed: 0.3, up: -0.5 }); });
  } else if (k === 'split') {
    V.emit({ x, y: V.h(x, z) + 1.8, z, n: 1, frame: F.GLOW, color: PALE, size: 3.4, life: 0.12, always: true }); shards(V, x, z, 8);
    for (const a of ev.ways || []) { const c = Math.cos(a), s = Math.sin(a), L = ev.len; V.wake({ x0: x, z0: z, x1: x + c * L, z1: z + s * L, y: 1.2, width: 0.62, color: 0xffffff, color2: BLUE, dur: 0.3, draw: 0.07 }); for (let q = 1; q <= 4; q++) V.later(q * 0.016, () => ice(V, x + c * L * q * 0.23, z + s * L * q * 0.23, 1.5, { dur: 0.42, out: 0.4 })); }
    shake(R, ev, 0.12);
  } else if (k === 'break') {
    const H = M.get(ev.id); if (H) { H.on = false; M.delete(ev.id); } const r = ev.radius; ice(V, x, z, 5, { dur: 0.45, out: 0.2, lean: 0 });
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.2; ice(V, x + Math.cos(a) * r * 0.62, z + Math.sin(a) * r * 0.62, 2.5, { wait: 0.03, dur: 0.6, lean: -Math.cos(a) * 0.5 }); } shards(V, x, z, 40, { speed: r * 4.6, size: 0.7 }); mist(V, x, z, 16, { speed: r * 1.6 }); V.disc({ x, z, r0: 0.4, r1: r, color: BLUE, dur: 0.35, alpha: 0.5 }); shake(R, ev, 0.36);
  }
}
/** (skillfx.js 'frostlance', the third) ice comes up all along the way the spear goes. */
export function spearFx(R, ev) {
  const V = R.vfx, c = Math.cos(ev.dir), s = Math.sin(ev.dir), n = Math.round(ev.range / 2.6), p = from(R, ev);
  for (let i = 0; i < n; i++) { const u = 1.8 + i * 2.6, o = ((i % 3) - 1) * ev.width * 0.24, x = p.x + c * u - s * o, z = p.z + s * u + c * o; V.later(i * 0.012, () => { ice(V, x, z, 3 + (i % 2) * 1.1, { dur: 0.85, out: 0.5 }); shards(V, x, z, 3, { dir: ev.dir, cone: 0.8 }); if (i % 2) mist(V, x, z, 2); }); }
  shake(R, ev, 0.4);
}
export function wellFx(R, ev) {
  const V = R.vfx, { x, z, k } = ev, id = ev.hero || 0; if (!V) return; const M = R.wellViews || (R.wellViews = new Map());
  if (k === 'cast') {
    const was = M.get(id); if (was) was.on = false; swing(R, ev, 'meteor', 0.24); const H = { on: true }, { tx, tz, radius: r } = ev; M.set(id, H); const stop = () => !H.on;
    sprite(V, WHIRL, { x: tx, z: tz, y: V.h(tx, tz) + 0.12, w: r * 2.15, h: r * 2.15, drape: true, way: 'out', draw: 0.26, dur: ev.secs + 0.3, out: 0.93, spin: 3.4, edge: VIO, glow: 1.15, stop }); sprite(V, WHIRL, { x: tx, z: tz, y: V.h(tx, tz) + 0.5, w: r, h: r, way: 'out', draw: 0.3, dur: ev.secs + 0.3, out: 0.93, spin: 6, edge: SOFT, glow: 1.3, alpha: 0.8, stop });
    V.every(ev.secs - 0.2, 0.05, (i) => { if (!H.on) return; const a = i * 2.39996, q = r * (0.75 + 0.35 * Math.random()), px = tx + Math.cos(a) * q, pz = tz + Math.sin(a) * q; V.emit({ x: px, y: V.h(px, pz) + 0.3, z: pz, n: 1, frame: i % 4 ? F.WISP : F.SHARD, color: SOFT, color2: VIO, size: 0.45, size1: 0.12, life: 0.55, speed: q * 1.7, dir: a + Math.PI + 0.5, cone: 0.1, up: 0.8 }); }); shake(R, ev, 0.2);
  } else if (k === 'drink' || k === 'echo') {
    const q = k === 'drink' ? 1 : 0.8, s = ev.radius * 2 * q * (ev.big ? 1.25 : 1); sprite(V, LEYRING, { x, z, y: V.h(x, z) + 0.7, w: s, h: s, way: 'out', draw: 0.1, dur: 0.4, out: 0.35, spin: k === 'drink' ? 5 : -5, edge: SOFT, glow: 1.35 });
    V.emit({ x, y: V.h(x, z) + 1, z, n: 18, frame: F.SHARD, color: 0xffffff, color2: VIO, size: 0.42, life: 0.45, speed: ev.radius * 4, up: 4, grav: 8, drag: 1.6 }); V.emit({ x, y: V.h(x, z) + 1.1, z, n: 1, frame: F.GLOW, color: SOFT, size: 3 * q, life: 0.12, always: true }); shake(R, ev, ev.big ? 0.32 : 0.16);
  } else if (k === 'shut') {
    const H = M.get(id); if (H) { H.on = false; M.delete(id); } const s = ev.radius * 2.3; sprite(V, WHIRL, { x, z, y: V.h(x, z) + 0.6, w: s * 1.3, h: s * 1.3, way: 'out', draw: 0.05, dur: 0.3, out: 0.4, spin: 14, grow: [1, 0.25], edge: SOFT, glow: 1.4 });
    V.later(0.14, () => { sprite(V, LEYRING, { x, z, y: V.h(x, z) + 0.8, w: s, h: s, way: 'out', draw: 0.12, dur: 0.6, out: 0.4, spin: -3, grow: [0.5, 1.15], edge: SOFT, glow: 1.5 }); V.emit({ x, y: V.h(x, z) + 1, z, n: 26 + 6 * ev.n, frame: F.SHARD, color: 0xffffff, color2: VIO, size: 0.5, life: 0.7, speed: ev.radius * 4.4, up: 6, grav: 10, drag: 1.4 }); V.decal({ x, z, kind: 'scorch', size: ev.radius * 1.7, color: 0x4a2a90, dur: 1.8, alpha: 0.6, additive: false }); shake(R, ev, 0.26 + 0.04 * ev.n); });
  }
}
/** (skillfx.js) a bolt that bends into her Well: it leaves her hand the way she threw it, and turns. */
export function wellBoltFx(R, ev) {
  const V = R.vfx, p = from(R, ev), T = Math.max(0.08, ev.secs), D = Math.hypot(ev.tx - p.x, ev.tz - p.z), cx = p.x + Math.cos(ev.dir) * D * 0.62, cz = p.z + Math.sin(ev.dir) * D * 0.62; swing(R, ev, 'bolt', 0.2); let t = 0; const big = ev.step === 3 ? 1.7 : 1;
  for (const s of ev.step === 2 ? [-1, 1] : [0]) { const kx = cx - Math.sin(ev.dir) * 3 * s, kz = cz + Math.cos(ev.dir) * 3 * s; let u = 0; V.items.push({ update: (dt) => { u += dt; const q = Math.min(1, u / T), r = 1 - q, x = r * r * p.x + 2 * r * q * kx + q * q * ev.tx, z = r * r * p.z + 2 * r * q * kz + q * q * ev.tz, y = V.h(x, z) + 1.2 * (1 - q * 0.6); V.emit({ x, y, z, n: 1, frame: F.GLOW, color: SOFT, size: 1.5 * big, size1: 0.4, life: 0.16, always: true }); V.emit({ x, y, z, n: 3, frame: F.SHARD, color: 0xffffff, color2: VIO, size: 0.36 * big, life: 0.3, speed: 1.4, spread: 0.2 }); return q < 1; } }); } void t;
}
