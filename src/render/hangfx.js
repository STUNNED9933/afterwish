// (2.82.0) What the Samurai's reworked skills look like (sim/stillwork.js): one white cut, lying in the air until somebody goes through it (his Horizon Cut's own painting), and the moon he leaves where he stood.
import { F } from './vfx.js';
import { sprite } from './paintfx.js';

const TAU = Math.PI * 2, CUT = 'f5_samurai_great', MOON = 'f5_samurai_hit', PALE = 0xffffff, BLUE = 0xa8c8ff;
const shake = (R, ev, k) => { if (ev.ally) k *= 0.35; R.shake = Math.max(R.shake || 0, k); };
const swing = (R, ev, move, dur) => { const an = ev.ally ? R.allyAnim && R.allyAnim(ev.hero) : R.heroAnim; if (an && !ev.echo && !ev.auto) { an.move = move; an.swing = 0; an.swingDur = dur; } };
/** The white cut, from (x, z) the way `a` looks. */
const line = (V, x, z, a, len, w, o = {}) => sprite(V, CUT, { x: x + Math.cos(a) * len / 2, z: z + Math.sin(a) * len / 2, y: V.h(x, z) + 1, dir: a, drape: true, lift: 1, w: len * 1.12, h: w, way: 'along', draw: 0.07, dur: 0.4, out: 0.35, edge: BLUE, glow: 1.05, alpha: 0.82, order: 8, ...o });
const petals = (V, x, z, n, spread = 1) => V.emit({ x, y: 1.3, z, n, frame: F.PETAL, color: 0xffe0ea, color2: 0xffffff, size: 0.34, life: 1.1, speed: 3, up: 2.5, grav: 3, drag: 1.4, spin: 5, spread });
const sparks = (V, x, z, n, o = {}) => V.emit({ x, y: 1.1, z, n, frame: F.BLADE, color: PALE, color2: 0x9fc0ff, size: 0.34, life: 0.35, speed: 11, up: 2, drag: 2.4, stretch: 1.6, ...o });
export function hangFx(R, ev) {
  const V = R.vfx, { x, z, k } = ev; if (!V) return;
  const held = R.hangs || (R.hangs = new Map());
  if (ev.sig === 'hang') {
    const c = Math.cos(ev.dir), s = Math.sin(ev.dir), L = ev.len;
    if (k === 'cast') {
      swing(R, ev, 'iaiB', 0.18); line(V, x, z, ev.dir, L, 1.9, { dur: 0.3 }); sparks(V, x + c * 1.4, z + s * 1.4, 10, { dir: ev.dir, cone: 0.4 }); shake(R, ev, 0.2);
      // and there it stays: thinner, breathing, a glint running down it now and then
      const H = { on: true }; held.set(ev.id, H); V.later(0.16, () => { if (H.on) line(V, x, z, ev.dir, L, 0.8, { draw: 0.01, way: 'none', dur: ev.secs, out: 0.94, glow: 0.95, alpha: 0.8, stop: () => !H.on }); });
      V.every(ev.secs, 0.24, (i) => { if (!H.on) return; const q = ((i * 0.37) % 1) * L; V.emit({ x: x + c * q, y: 1.05, z: z + s * q, n: 1, frame: F.STAR, color: PALE, color2: BLUE, size: 0.42, size1: 0.05, life: 0.4 }); });
      if (held.size > 24) held.delete(held.keys().next().value);
    } else { // it falls
      const H = held.get(ev.id); if (H) { H.on = false; held.delete(ev.id); }
      line(V, x, z, ev.dir, L, ev.cross ? 2.3 : 1.6, { dur: ev.cross ? 0.5 : 0.36 }); if (ev.cross) V.later(0.05, () => line(V, x, z, ev.dir, L, 1.7, { flip: true, dur: 0.32 }));
      for (let i = 0; i < 6; i++) V.later(i * 0.015, () => { const q = L * (i + 0.5) / 6, px = x + c * q, pz = z + s * q; if (ev.cross) sprite(V, MOON, { x: px, z: pz, y: V.h(px, pz) + 1.2, w: 2.4, h: 2.4, stand: true, lean: i * 1.3, way: 'along', draw: 0.05, dur: 0.34, out: 0.4, edge: BLUE, glow: 1.1 }); sparks(V, px, pz, 5); petals(V, px, pz, 2); });
      shake(R, ev, ev.cross ? 0.55 : 0.3);
    }
  } else if (ev.sig === 'moon') {
    if (k === 'cast') { // still: a moon on the ground under him, closing
      swing(R, ev, 'nova', 0.4); const at = () => { const g = ev.ally ? R.allyAt && R.allyAt(ev.hero) : R.hero && R.hero.group.position; return g || { x, z }; };
      const H = { on: true }; R.moonHeld = R.moonHeld || new Map(); R.moonHeld.set(ev.hero || 0, H); sprite(V, MOON, { x, z, y: V.h(x, z) + 0.45, w: 4.2, h: 4.2, spin: 2.4, way: 'along', draw: 0.18, dur: ev.secs, out: 0.85, edge: BLUE, glow: 0.9, alpha: 0.85, follow: at, stop: () => !H.on });
    } else {
      const H = R.moonHeld && R.moonHeld.get(ev.hero || 0); if (H) H.on = false;
      if (k === 'answer') { // where he was: a moon, and petals. Where he is: three cuts
        sprite(V, MOON, { x, z, y: V.h(x, z) + 1.2, w: 3, h: 3, stand: true, draw: 0.04, dur: 0.6, out: 0.2, grow: [1, 1.3], edge: BLUE, alpha: 0.9 }); petals(V, x, z, 18, 0.6);
        const a = Math.atan2(ev.tz - z, ev.tx - x); line(V, x, z, a, Math.max(2, Math.hypot(ev.tx - x, ev.tz - z)), 1.6, { dur: 0.26 });
        swing(R, ev, 'iaiB', 0.2); for (let i = 0; i < 3; i++) V.later(0.04 + i * 0.05, () => { const b = a + 0.5 + i * 1.05, r = ev.radius * 1.25; line(V, ev.cx - Math.cos(b) * r, ev.cz - Math.sin(b) * r, b, r * 2, 1.7, { dur: 0.4 }); });
        V.arc({ x: ev.cx, z: ev.cz, y: 1, dir: a, range: ev.radius, angle: TAU, color: PALE, color2: BLUE, dur: 0.36, width: 0.4, tail: 0.9, sweep: 0.12 }); sparks(V, ev.cx, ev.cz, 26, { speed: 16 }); petals(V, ev.cx, ev.cz, 10); shake(R, ev, 0.65);
      } else { swing(R, ev, 'iaiB', 0.18); line(V, x, z, ev.dir, ev.len, 2.6); sparks(V, x + Math.cos(ev.dir) * 2, z + Math.sin(ev.dir) * 2, 10, { dir: ev.dir, cone: 0.5 }); shake(R, ev, 0.22); }
    }
  }
}
/** (skillfx.js) Q's third: one line. */
export function oneLineFx(R, ev) {
  const V = R.vfx, { x, z } = ev, L = ev.range || 14, a = ev.dir; swing(R, ev, 'iaiB', 0.22);
  line(V, x, z, a, L, 2.1, { dur: 0.5 }); V.later(0.07, () => line(V, x, z, a, L, 1.5, { flip: true, dur: 0.36 }));
  for (let i = 1; i <= 5; i++) V.later(i * 0.02, () => { const q = L * i / 5; sparks(V, x + Math.cos(a) * q, z + Math.sin(a) * q, 6); petals(V, x + Math.cos(a) * q, z + Math.sin(a) * q, 2); }); shake(R, ev, 0.45);
}
