// (2.82.0) What the Shadowdancer's reworked skills look like (sim/veilwork.js): two blades bowing out and crossing, a spin with ribbons of starglass, hers and every shadow's. Her own two paintings (assets/fx/f5_shadowdancer_*).
import { F } from './vfx.js';
import { onLand as sprite } from './paintfx.js';
import { bowed } from '../sim/veilwork.js';

const TAU = Math.PI * 2, GLASS = 'f5_shadowdancer_hit', PEA = 'f5_shadowdancer_great', PALE = 0xf0e6ff, VIO = 0xb488ff, INK = 0x3a2260;
const shake = (R, ev, k) => { if (ev.ally) k *= 0.35; R.shake = Math.max(R.shake || 0, k); };
const swing = (R, ev, move, dur) => { const an = ev.ally ? R.allyAnim && R.allyAnim(ev.hero) : R.heroAnim; if (an && !ev.echo && !ev.auto) { an.move = move; an.swing = 0; an.swingDur = dur; } return an; };
const glass = (V, x, z, n, o = {}) => V.emit({ x, y: 1.1, z, n, frame: F.SHARD, color: PALE, color2: VIO, size: 0.3, life: 0.5, speed: 8, up: 3, grav: 9, drag: 1.8, spin: 7, ...o });
export function veilFx(R, ev) {
  const V = R.vfx, { x, z, k } = ev; if (!V) return;
  if (ev.sig === 'scissor') {
    if (k === 'cast') {
      swing(R, ev, 'cone', 0.2);
      (ev.ways || []).forEach(([ox, oz, side], i) => { const pts = bowed(ox, oz, ev.tx, ev.tz, side, 10), own = i < 2; V.every(ev.secs, ev.secs / 10, (j) => { const a = pts[Math.min(9, j)], b = pts[Math.min(10, j + 1)]; if (a[0] === b[0] && a[1] === b[1]) return; const d = Math.atan2(b[1] - a[1], b[0] - a[0]); V.wake({ x0: a[0], z0: a[1], x1: b[0], z1: b[1], y: 1.15, width: own ? 0.62 : 0.4, color: own ? 0xffffff : VIO, color2: own ? VIO : INK, dur: 0.3, draw: 0.03 }); V.emit({ x: b[0], y: 1.15, z: b[1], n: own ? 2 : 1, frame: F.BLADE, color: 0xffffff, color2: VIO, size: own ? 1.1 : 0.75, size1: 0.6, life: 0.1, speed: 3, dir: d, cone: 0.02, stretch: 1.6 }); }); });
      shake(R, ev, 0.14);
    } else if (k === 'cross') {
      const r = ev.radius; for (const o of [0, 1]) V.arc({ x, z, y: 0.9 + o * 0.4, dir: o ? 0.8 : -0.8, range: r * 1.05, angle: 3.6, color: PALE, color2: VIO, dur: 0.3, width: 0.42, flip: !!o, tilt: o ? 0.3 : -0.3 });
      sprite(V, GLASS, { x, z, y: V.h(x, z) + 1.4, w: r * 1.7, h: r * 1.7, stand: true, way: 'out', draw: 0.07, dur: 0.46, out: 0.4, edge: VIO, glow: 1.15 }); glass(V, x, z, 22, { speed: 12 }); shake(R, ev, 0.4);
    }
  } else if (ev.sig === 'pirouette') {
    if (k === 'cast') { const an = swing(R, ev, 'moonSpin', 0.3); if (an) an.spin = 1; shake(R, ev, 0.12); }
    else if (k === 'turn') { const an = ev.ally ? R.allyAnim && R.allyAnim(ev.hero) : R.heroAnim; if (an) an.spin = 1; const g = !ev.ally && R.hero ? R.hero.group.position : ev;
      for (const [px, pz, own] of [[g.x, g.z, true], ...(ev.at || []).map((s) => [s[0], s[1], false])]) { const d = Math.random() * TAU, r = ev.radius; V.arc({ x: px, z: pz, y: own ? 1 : 0.8, dir: d, range: r, angle: 3.4, color: own ? PALE : 0x9a78d8, color2: own ? VIO : INK, dur: 0.3, width: own ? 0.36 : 0.26, tail: 0.95, sweep: 0.2 }); V.arc({ x: px, z: pz, y: own ? 1.7 : 1.3, dir: d + Math.PI, range: r * 0.62, angle: 2.8, color: own ? 0xffffff : VIO, color2: own ? VIO : INK, dur: 0.26, width: 0.24, tail: 0.95, tilt: 0.25, sweep: 0.18 }); glass(V, px + Math.cos(d) * r * 0.8, pz + Math.sin(d) * r * 0.8, own ? 3 : 2, { speed: 4, size: 0.22 }); } }
    else { swing(R, ev, 'nova', 0.2); const r = ev.radius; for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; V.emit({ x: x + Math.cos(a), y: 1, z: z + Math.sin(a), n: 1, frame: F.BLADE, color: 0xffffff, color2: VIO, size: 1, size1: 0.6, life: 0.3, speed: r * 5, dir: a, cone: 0.01, drag: 4, stretch: 1.8 }); } sprite(V, PEA, { x, z: z - 0.8, y: V.h(x, z) + 0.2, w: r * 1.5, h: r * 1.2, stand: true, feet: true, way: 'out', draw: 0.1, dur: 0.55, out: 0.45, edge: VIO, alpha: 0.75, order: 4 }); V.arc({ x, z, y: 0.9, dir: 0, range: r, angle: TAU, color: PALE, color2: VIO, dur: 0.36, width: 0.4, tail: 0.9, sweep: 0.12 }); shake(R, ev, 0.4); }
  }
}
