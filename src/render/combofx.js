// (2.104.0) What the other paths' combinations look like (sim/combowork.js): every beat is a painted picture (paintfx.js), standing where it lands, lying on the ground, or flying from one place to the next. One table, one painter.
import { F } from './vfx.js';
import { onLand as sprite } from './paintfx.js';
import { PATH_COMBOS } from '../sim/combowork.js';
const TAU = Math.PI * 2;
/** Each path's two lights and what flies off a blow of its. */
const HUE = {
  sharpshooter: [0xffe0a0, 0xd8301a, F.EMBER], windrunner: [0xf0fff4, 0x7fd8b0, F.LEAF], grovekeeper: [0xe8ffb8, 0x3f9a3a, F.LEAF], assassin: [0xe8d8ff, 0x5a2aa0, F.WISP], shadowdancer: [0xf0f0ff, 0x6a6ae0, F.STAR], corsair: [0xffe0a8, 0x2aa088, F.EMBER],
  pyromancer: [0xfff0c0, 0xff5a10, F.EMBER], frostbinder: [0xffffff, 0x6ab8ff, F.SHARD], leymage: [0xf4e8ff, 0x8a4af0, F.STAR], whalesinger: [0xe8ffff, 0x2aa8d8, F.DOT], soulstitcher: [0xffe0e0, 0xd01828, F.SPARK], dawnwing: [0xffffff, 0xffc050, F.FEATHER],
};
/**
 * By name. ring / each / hop / line / fly: [picture, how, size, more]. how: 'flat' lies on the ground, 'up' stands, 'fall' comes down out of the air standing, 'along' lies along its way. size: of the beat's own width (flat, up), or metres high.
 */
const LOOK = {
  Dragonfall: { ring: ['cw_dragonfall', 'fall', 1, { high: 9, dur: 0.7 }] }, 'No Wall Needed': { hop: 'cw_glance' }, 'A Star for Each': { each: ['cw_starhit', 'fall', 5.4, { wide: 0.6, high: 12 }] },
  'Eye of the Storm': { ring: ['cw_eye', 'flat', 1.08, { spin: -6, dur: 0.75, grow: [1.08, 0.8] }] }, 'The Flock': { fly: 'cw_flock' }, 'Three Winds': { line: ['cw_twister', 'walk', 5.6] },
  'Ring of Thorns': { ring: ['cw_thornring', 'flat', 1.08, { dur: 0.95, way: 'round', draw: 0.25 }], last: ['cw_thornring', 'flat', 1.1, { dur: 0.6, grow: [1, 0.3], spin: 1.5 }] }, Seedfall: { ring: ['cw_seedburst', 'up', 1.05, { dur: 0.6, grow: [0.45, 1.05] }] }, 'The Old Mouth': { ring: ['cw_flytrap', 'up', 1, { dur: 0.6, grow: [0.6, 1.05], under: 'cw_thornring' }] },
  'Needle Rain': { each: ['f5_assassin_hit', 'flat', 3] }, 'Everywhere at Once': { hop: 'cw_darkcut' }, 'Four Ways Through': { line: ['cw_darkcut', 'along', 4.2] },
  'Six Fangs': { line: ['cw_fang', 'along', 4] }, 'The Whole Stage': { ring: ['cw_fang', 'round', 1, { n: 5 }] }, 'Two Moons': { ring: ['cw_fullmoon', 'fall', 1, { high: 10, dur: 0.65 }] },
  'The Whole Magazine': { line: ['f5_corsair_hit', 'row', 4.6] }, Broadside: { ring: ['cw_boom', 'flat', 0.95, { dur: 0.42, grow: [0.5, 1.05] }] }, 'Anchor Chain': { last: ['cw_anchor', 'fall', 1.1, { high: 12, dur: 0.8, wide: 0.6, under: 'cw_boom' }] },
  Firestorm: { ring: ['cw_firewheel', 'flat', 1.1, { spin: -6, dur: 0.75, grow: [1.1, 0.8] }] }, 'Chain Fire': { hop: 'f5_pyromancer_hit', up: 3.8 }, 'Every Last Ember': { ring: ['f5_pyromancer_great', 'up', 0.95, { dur: 0.75, grow: [0.35, 1.05], under: 'cw_firewheel' }] },
  Whiteout: { ring: ['cw_icering', 'flat', 1.1, { dur: 0.7, grow: [0.3, 1.05] }] }, Icefall: { ring: ['f5_frostbinder_hit', 'fall', 1.05, { high: 9, dur: 0.7, wide: 0.6, under: 'cw_icering' }] }, "Winter's Teeth": { ring: ['cw_jawice', 'flat', 1.15, { dur: 0.6, grow: [1.1, 0.6] }] },
  'The Deep Well': { ring: ['f5_leymage_hit', 'flat', 1.05, { spin: -6, dur: 0.75, grow: [1.08, 0.75] }] }, 'Sky Underfoot': { ring: ['f5_leymage_great', 'flat', 1.05, { dur: 0.95, spin: 0.8 }], last: ['f5_leymage_great', 'flat', 1.1, { dur: 0.6, grow: [1.1, 0.8], spin: -2 }] }, 'Star on a String': { line: ['cw_starbolt', 'along', 3.4] },
  'Seven Spouts': { each: ['f5_whalesinger_hit', 'up', 5, { wide: 0.6 }] }, Stormsong: { ring: ['cw_waterring', 'flat', 1.1, { dur: 0.75, grow: [0.3, 1.06] }] }, 'A Shoal of Bubbles': { hop: 'cw_waterring', flat: 3 },
  Pincushion: { each: ['f5_soulstitcher_hit', 'fall', 7, { wide: 0.62, high: 12, dur: 0.75 }] }, 'Red Web': { line: ['cw_threads', 'along', 7, { dur: 0.6 }] }, 'Double Seam': { hop: 'cw_threads', wide: 5 },
  'High Noon': { ring: ['dw_burst', 'flat', 1, { dur: 0.46, grow: [0.35, 1.02] }] }, 'Every Feather': { fly: 'dw_thrust' }, 'Three Suns': { ring: ['dw_burst', 'fall', 0.75, { high: 11, dur: 0.42, under: 'dw_glint' }] },
};
const shake = (R, ev, k) => { if (ev.ally) k *= 0.35; R.shake = Math.max(R.shake || 0, k); };
const off = (V, x, z, H, n, r, up = 4) => V.emit({ x, y: 0.7, z, n, frame: H[2], color: H[0], color2: H[1], size: 0.42, life: 0.7, speed: r * 2, up, grav: 7, drag: 1.6, spin: 5, spread: r * 0.25 });
const inward = (V, x, z, r, H) => { for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; V.emit({ x: x + Math.cos(a) * r, y: 0.8, z: z + Math.sin(a) * r, n: 2, frame: F.WISP, color: H[0], color2: H[1], size: 0.8, size1: 0.2, life: 0.28, speed: r * 3, dir: a + Math.PI, cone: 0.06, stretch: 2.4, drag: 0.3 }); } };
/** One picture where a blow lands. `w`: metres wide. */
function put(V, [pic, how, , o = {}], x, z, w, H, alpha) {
  const wide = o.wide || 1, dur = o.dur || 0.55, base = { x, z, dur, out: 0.5, alpha, edge: H[1], glow: 1.12, grow: o.grow, order: 7 };
  if (o.under) sprite(V, o.under, { ...base, y: 0.12, w: w * 1.05, h: w * 1.05, dir: Math.random() * TAU, drape: true, lift: 0.14, order: 6, wait: how === 'fall' ? 0.1 : 0, grow: [0.4, 1.05] });
  if (how === 'flat') return sprite(V, pic, { ...base, y: 0.16, w, h: w, dir: Math.random() * TAU, spin: o.spin, drape: true, lift: 0.18, way: o.way || 'out', draw: o.draw || 0.1 });
  if (how === 'fall') return sprite(V, pic, { ...base, y: 0, w: w * wide, h: w, stand: true, feet: true, rise: [o.high || 8, -0.1], fall: true, draw: 0.13 });
  return sprite(V, pic, { ...base, y: -0.1, w: w * wide, h: w, stand: true, feet: true, way: 'up', draw: 0.12 });
}
const along = (V, pic, x0, z0, x1, z1, h, H, o = {}) => { const L = Math.hypot(x1 - x0, z1 - z0); if (L < 0.3) return null; return sprite(V, pic, { x: (x0 + x1) / 2, z: (z0 + z1) / 2, y: 1, w: L * 1.18, h: Math.min(h, L * 0.6), dir: Math.atan2(z1 - z0, x1 - x0), drape: true, lift: 0.9, way: 'along', draw: 0.07, dur: 0.36, out: 0.4, edge: H[1], glow: 1.2, order: 8, ...o }); };
export function comboFx(R, ev) {
  const V = R.vfx, L = LOOK[ev.name], H = HUE[ev.spec] || HUE.dawnwing; if (!V || !L) return; const { x, z } = ev, r = ev.radius || 5, A = ev.ally ? 0.6 : 1, pts = ev.pts || [];
  switch (ev.k) {
    case 'ring': {
      const last = ev.i === ev.of - 1, P = last && L.last ? L.last : L.ring; if (ev.pull) inward(V, x, z, r, H);
      if (P && P[1] === 'round') { const n = P[3].n, a0 = Math.random() * TAU; for (let i = 0; i < n; i++) { const a = a0 + (i / n) * TAU; sprite(V, P[0], { x: x + Math.cos(a) * r * 0.66, z: z + Math.sin(a) * r * 0.66, y: 0.9, w: r * 0.95, h: r * 0.4, dir: a + Math.PI / 2, drape: true, lift: 0.7, move: [Math.cos(a + 1.9) * r * 0.6, Math.sin(a + 1.9) * r * 0.6], spin: -3, draw: 0.05, dur: 0.36, out: 0.4, edge: H[1], alpha: A, glow: 1.15 }); } } else if (P) put(V, P, x, z, r * 2 * P[2], H, A);
      V.later(P && P[1] === 'fall' ? 0.13 : 0.02, () => { off(V, x, z, H, last ? 22 : 12, r, last ? 6 : 4); if (ev.n || !ev.me) shake(R, ev, last ? 0.42 : 0.22); }); break;
    }
    case 'each': pts.forEach(([px, pz], i) => V.later(i * ev.gap, () => { put(V, L.each, px, pz, L.each[2], H, A); V.later(0.12, () => off(V, px, pz, H, 7, 1.6)); if (i % 3 === 0) shake(R, ev, 0.16); })); break;
    case 'glance': for (let i = 1; i < pts.length; i++) V.later((i - 1) * ev.gap, () => { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], same = Math.hypot(bx - ax, bz - az) < 0.6, a = i * 2.4; if (L.up) put(V, [L.hop, 'up', 0, { wide: 0.62, dur: 0.5 }], bx, bz, L.up, H, A); else if (L.flat) put(V, [L.hop, 'flat', 0, { dur: 0.45, grow: [0.3, 1.1] }], bx, bz, L.flat, H, A);
      if (L.up || L.flat) V.wake({ x0: ax, z0: az, x1: bx, z1: bz, y: 1.1, width: 0.6, color: H[0], color2: H[1], dur: 0.3, draw: 0.07 }); else if (same) along(V, L.hop, bx - Math.cos(a) * 2.4, bz - Math.sin(a) * 2.4, bx + Math.cos(a) * 2.4, bz + Math.sin(a) * 2.4, 2.2, H, { alpha: A }); else along(V, L.hop, ax, az, bx, bz, L.wide || 2.4, H, { alpha: A }); off(V, bx, bz, H, 5, 1.4); if (i % 3 === 0) shake(R, ev, 0.14); }); break;
    case 'fan': case 'home': pts.forEach(([ex, ez]) => { const [ax, az, bx, bz] = ev.k === 'fan' ? [x, z, ex, ez] : [ex, ez, x, z], c = Math.atan2(bz - az, bx - ax), D = Math.hypot(bx - ax, bz - az); if (D < 0.5) return; const w = 4.6; sprite(V, L.fly, { x: ax + Math.cos(c) * w * 0.3, z: az + Math.sin(c) * w * 0.3, y: 1.1, w, h: w * 0.44, dir: c, drape: true, lift: 0.9, move: [Math.cos(c) * (D - w * 0.4), Math.sin(c) * (D - w * 0.4)], draw: 0.04, dur: ev.secs + 0.12, out: 0.7, edge: H[1], alpha: A, glow: 1.15 }); V.wake({ x0: ax, z0: az, x1: bx, z1: bz, y: 0.9, width: 0.7, color: H[0], color2: H[1], dur: ev.secs + 0.1, draw: ev.secs * 0.7 }); }); if (ev.k === 'home') { off(V, x, z, H, 18, 3); shake(R, ev, 0.26); } break;
    case 'lanes': case 'cross': pts.forEach(([sx, sz, a = ev.dir], i) => {
      const c = Math.cos(a), s = Math.sin(a), how = L.line[1], size = L.line[2]; if (how === 'along') { V.later(i * 0.035, () => along(V, L.line[0], sx, sz, sx + c * ev.len, sz + s * ev.len, size, H, { alpha: A, dur: (L.line[3] && L.line[3].dur) || 0.42 })); return; }
      if (how === 'walk') { sprite(V, L.line[0], { x: sx + c * 2, z: sz + s * 2, y: -0.1, w: size * 0.6, h: size, stand: true, feet: true, move: [c * (ev.len - 2), s * (ev.len - 2)], draw: 0.1, dur: ev.secs + 0.2, out: 0.7, edge: H[1], alpha: A }); V.wake({ x0: sx, z0: sz, x1: sx + c * ev.len, z1: sz + s * ev.len, y: 0.4, width: 1.6, color: H[0], color2: H[1], dur: ev.secs + 0.2, draw: ev.secs * 0.7 }); return; }
      for (let k = 0; k < 4; k++) V.later(k * 0.06 + i * 0.03, () => { const d = ev.len * (0.16 + k * 0.24), px = sx + c * d, pz = sz + s * d; put(V, [L.line[0], 'up', 0, { wide: 0.62, dur: 0.55 }], px, pz, size, H, A); off(V, px, pz, H, 6, 1.8); }); }); // (a row of them, one after another down the line)
      off(V, x, z, H, 14, 3); shake(R, ev, 0.36); break;
  }
}
/** (tools, tests) the names it knows. */
export const COMBO_LOOK = LOOK;
/** Every picture one path's need, asked for as that path comes into view (fifthpaint.js warmFifth): the first of them used to come half a second late. */
export const comboPics = (spec) => { const L = Object.values(PATH_COMBOS[spec] || {}).map((C) => LOOK[C.name] || {}), out = new Set(); for (const o of L) { for (const k of ['ring', 'last', 'each', 'line']) if (o[k]) { out.add(o[k][0]); if (o[k][3] && o[k][3].under) out.add(o[k][3].under); } if (o.hop) out.add(o.hop); if (o.fly) out.add(o.fly); } return [...out]; };
