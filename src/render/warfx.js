// (2.92.0) What the Berserker's and the Samurai's combinations look like (sim/warwork.js): his painted claws and red ground, his axe on its chain; the Samurai's painted moon, and the steel it is made of.
import { F } from './vfx.js';
import { onLand as sprite } from './paintfx.js';
import { redBurst } from './redfx.js';
import { WAR } from '../sim/warwork.js';
const TAU = Math.PI * 2, CLAW = 'f5_berserker_great', MOON = 'f5_samurai_hit', LINE = 'f5_samurai_great', RUN = 1.05, HOT = 0xffd0a0, WHITE = 0xffffff, STEEL = 0x9ab8ff;
const shake = (R, ev, k) => { if (ev.ally) k *= 0.35; R.shake = Math.max(R.shake || 0, k); };
const swing = (R, ev, move, dur) => { const an = ev.ally ? R.allyAnim && R.allyAnim(ev.hero) : R.heroAnim; if (an && !ev.echo && !ev.auto) { an.move = move; an.swing = 0; an.swingDur = dur; } };
const turn = (R, ev, twice = false) => { const an = ev.ally ? R.allyAnim && R.allyAnim(ev.hero) : R.heroAnim; if (an) { an.spin = 1; an.spinTwice = twice; } };
const claws = (V, x, z, a, o) => sprite(V, CLAW, { x, z, y: V.h(x, z) + 0.6, dir: a - RUN, drape: true, lift: 0.55, edge: 0xff5a30, order: 8, glow: 1.05, w: 8, h: 5.4, draw: 0.05, dur: 0.4, out: 0.5, ...o });
const seam = (V, x0, z0, x1, z1, width, dur = 1.3) => V.seam({ x0, z0, x1, z1, width, kind: 'rend', color: 0xffb890, color2: 0xe02a10, dur, draw: 0.1 });
const embers = (V, x, z, n, o = {}) => V.emit({ x, y: 1, z, n, frame: F.EMBER, color: HOT, color2: 0xd01008, size: 0.42, life: 0.6, speed: 8, up: 5, grav: 9, drag: 1.6, ...o });
const petals = (V, x, z, n, r) => V.emit({ x, y: 1, z, n, frame: F.PETAL, color: 0xffe0ea, color2: 0xe08aa8, size: 0.34, life: 1.1, speed: r, up: 3, grav: 2.4, drag: 1.4, spin: 7, spread: r * 0.3 });
const steel = (V, x, z, r, n, o = {}) => V.emit({ x, y: 1, z, n, frame: F.SPARK, color: WHITE, color2: STEEL, size: 0.3, life: 0.4, speed: r * 3, drag: 2, stretch: 3, ...o });
const inward = (V, x, z, r, n, c1, c2, dur = 0.3) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU + 0.2; V.emit({ x: x + Math.cos(a) * r, y: 0.8, z: z + Math.sin(a) * r, n: 2, frame: F.WISP, color: c1, color2: c2, size: 0.8, size1: 0.2, life: dur, speed: (r / dur) * 0.85, dir: a + Math.PI, cone: 0.06, stretch: 2.6, drag: 0.3 }); } };
export function warFx(R, ev) {
  const V = R.vfx, { x, z, k, sig } = ev; if (!V) return; const r = ev.radius || 6;
  if (sig === 'ww_cyclone') {
    if (k === 'cast') { turn(R, ev, true); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.3, b = a + 1.25; V.later(i * 0.022, () => claws(V, x + Math.cos(a) * 2, z + Math.sin(a) * 2, b, { move: [Math.cos(a + 0.35) * (r - 3), Math.sin(a + 0.35) * (r - 3)], w: 7.4, h: 5, dur: 0.38 })); seam(V, x + Math.cos(a) * 1.5, z + Math.sin(a) * 1.5, x + Math.cos(a + 0.75) * r, z + Math.sin(a + 0.75) * r, 1.2); } V.arc({ x, z, y: 1, dir: Math.random() * TAU, range: r, angle: TAU, color: 0xffb090, color2: 0xb00c08, dur: 0.36, width: 0.7, tail: 1, sweep: 0.2 }); embers(V, x, z, 26, { speed: r * 2.4 }); shake(R, ev, 0.36); }
    else { turn(R, ev); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.9; claws(V, x + Math.cos(a) * r * 0.95, z + Math.sin(a) * r * 0.95, a + Math.PI - 0.5, { move: [-Math.cos(a - 0.4) * r * 0.62, -Math.sin(a - 0.4) * r * 0.62], w: 6.6, h: 4.6, dur: 0.32 }); } inward(V, x, z, r, 16, 0xff8a60, 0x9a0a06); V.later(0.16, () => redBurst(R, { ...ev, echo: true }, x, z, 3.6)); shake(R, ev, 0.5); }
  } else if (sig === 'ww_storm') { // (the axe itself goes round on its chain: redfx.js ChainView)
    if (k === 'cast') { swing(R, ev, 'discus', 0.3); embers(V, x, z, 18, { speed: r * 2 }); shake(R, ev, 0.3); }
    else if (k === 'beat') { V.arc({ x, z, y: 1.05, dir: Math.random() * TAU, range: r * 0.98, angle: TAU * 0.92, color: 0xffc0a0, color2: 0xc01408, dur: 0.36, width: 0.5, tail: 1, sweep: 0.3 }); for (let i = 0; i < 4; i++) { const a = Math.random() * TAU; V.emit({ x: x + Math.cos(a) * r * 0.86, y: V.h(x, z) + 0.2, z: z + Math.sin(a) * r * 0.86, n: 2, frame: F.SHARD, color: 0x8a6e60, color2: 0x3a1a14, size: 0.24, life: 0.6, up: 6, speed: 2, grav: 18, spin: 9 }); } if (ev.n) shake(R, ev, 0.16); }
  } else if (sig === 'ww_hammer') {
    if (k === 'cast') { turn(R, ev); swing(R, ev, 'discus', 0.3); inward(V, x, z, WAR.hammer.grab, 10, 0xff8a60, 0x9a0a06, 0.16); for (const [px, pz] of ev.pts || []) V.wake({ x0: px, z0: pz, x1: ev.tx, z1: ev.tz, y: 1.4, width: 0.9, color: 0xffb090, color2: 0xb01008, dur: 0.4, draw: ev.secs }); V.arc({ x, z, y: 1, dir: ev.dir || 0, range: 4.6, angle: TAU, color: 0xffb090, color2: 0xc01408, dur: 0.3, width: 0.5, tail: 1, sweep: 0.2 }); shake(R, ev, 0.26); }
    else { redBurst(R, ev, x, z, r, true); }
  } else if (sig === 'ww') { // the Blood Storm's roar
    V.arc({ x, z, y: 0.7, dir: Math.random() * TAU, range: r, angle: TAU, color: 0xff9a80, color2: 0x7a0606, dur: 0.42, width: 0.9, tail: 1, sweep: 0.14 }); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; seam(V, x + Math.cos(a) * 2, z + Math.sin(a) * 2, x + Math.cos(a + 0.1) * r, z + Math.sin(a + 0.1) * r, 1); } embers(V, x, z, 34, { speed: r * 2.6 }); V.emit({ x, y: 0.4, z, n: 16, frame: F.SMOKE, smoke: true, color: 0x5a0c0c, alpha: 0.4, size: 1.3, size1: 3, life: 0.8, speed: r * 1.8, drag: 2.6 }); shake(R, ev, 0.5);
  } else if (sig === 'mm_full') {
    if (k === 'cast') turn(R, ev, true);
    else { const home = k === 'home'; for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + (home ? 0.9 : 0), q = home ? r * 0.62 : r * 0.2; sprite(V, MOON, { x: x + Math.cos(a) * q, z: z + Math.sin(a) * q, y: V.h(x, z) + 0.9, dir: a, drape: true, lift: 0.6, w: r * 1.05, h: r * 1.05, move: [Math.cos(a) * r * (home ? -0.45 : 0.45), Math.sin(a) * r * (home ? -0.45 : 0.45)], spin: home ? -5 : 5, draw: 0.05, dur: 0.34, out: 0.45, edge: 0xdfe8ff, glow: 1.15 }); } V.arc({ x, z, y: 1.05, dir: Math.random() * TAU, range: r, angle: TAU, color: WHITE, color2: STEEL, dur: 0.4, width: home ? 0.35 : 0.6, tail: 1, sweep: 0.14, flip: home }); if (home) inward(V, x, z, r, 14, WHITE, STEEL, 0.24); else steel(V, x, z, r, 30); petals(V, x, z, 12, r * 0.8); shake(R, ev, home ? 0.36 : 0.24); }
  } else if (sig === 'mm_there') {
    const cut = (x0, z0, a, L, o) => { const c = Math.cos(a), s = Math.sin(a); V.wake({ x0, z0, x1: x0 + c * L, z1: z0 + s * L, y: 1.1 + o * 0.25, width: 1.5, color: WHITE, color2: STEEL, dur: 0.34, draw: 0.09 }); sprite(V, LINE, { x: x0 + c * L / 2, z: z0 + s * L / 2, y: V.h(x0, z0) + 1, dir: a, drape: true, lift: 0.7, w: L * 1.25, h: 4.6, draw: 0.05, dur: 0.32, out: 0.5, edge: 0xdfe8ff, glow: 1.2 }); };
    if (k === 'cast') { swing(R, ev, 'dash', 0.26); cut(x, z, ev.dir, ev.len, 0); const an = ev.ally ? null : R.hero; if (an && R.ghosts) R.ghosts(an); shake(R, ev, 0.22); }
    else if (k === 'end') { V.arc({ x, z, y: 1, dir: Math.random() * TAU, range: r, angle: TAU, color: WHITE, color2: STEEL, dur: 0.32, width: 0.5, tail: 1 }); steel(V, x, z, r, 22); petals(V, x, z, 14, r); shake(R, ev, 0.3); }
    else { swing(R, ev, 'heavyCut', 0.2); cut(x, z, ev.dir, ev.len, 1); petals(V, x + Math.cos(ev.dir) * ev.len / 2, z + Math.sin(ev.dir) * ev.len / 2, 10, ev.len * 0.3); shake(R, ev, 0.34); }
  }
}
