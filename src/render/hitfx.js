// (2.38.0) A blow lands the way its weapon strikes. Ko Ko, 24 Dec: "nor are there more diversity in hit effects". Every blow of every path was one
// white star and a pinch of orange sparks. Each has its own now, small and quick (most are gone in a fifth of a second), thrown the way the blow
// came. n: how much of it (1, less in a crowd); k: how large (a crit or a heavy blow more, a basic attack less).
import { F } from './vfx.js';
const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a);
/**
 * A cut across the body at `turn` from the way of the blow: one streak of light, thick in the middle and thin at both ends, there and gone (not a line laid
 * on the ground: Ko Ko, "i don't really like these lines as skill effect"). A bright heart in the cut's own colour.
 */
const cut = (V, h, turn, len, width, color, color2, dur = 0.2) => {
  const a = h.dir + turn, sz = width * 4.2, o = { x: h.x, y: h.y, z: h.z, n: 1, frame: F.WISP, vx: Math.cos(a) * 1.5, vz: Math.sin(a) * 1.5, always: true };
  V.emit({ ...o, color: color2, size: sz * 1.5, size1: sz * 0.7, stretch: Math.max(0, len * 1.1 / (sz * 1.5) - 1) * 1.0, life: dur, alpha: 0.9 });
  V.emit({ ...o, color, size: sz * 0.7, size1: sz * 0.2, stretch: Math.max(0, len / (sz * 0.7) - 1), life: dur * 0.75, alpha: 1 });
};
const glow = (V, h, color, size) => V.emit({ x: h.x, y: h.y, z: h.z, n: 1, frame: F.GLOW, color, size, size1: size * 1.6, life: 0.1, alpha: 0.5, always: true });
const spray = (V, h, frame, color, color2, n, o = {}) => V.emit({ x: h.x, y: h.y, z: h.z, n: Math.max(1, Math.round(n * h.n)), frame, color, color2, size: 0.42 * h.k, size1: 0.1, life: 0.3, speed: 8, dir: h.dir, cone: 0.8, up: 2.2, drag: 4, ...o });
const steel = (V, h) => { glow(V, h, 0xfff0d8, 0.8 * h.k); cut(V, h, rnd(0.7, 1.5) * (Math.random() < 0.5 ? 1 : -1), 2.0 * h.k, 0.4, 0xffffff, 0xb8c8e0); spray(V, h, F.SPARK, 0xfff2d0, 0xffa040, h.basic ? 4 : 7, { stretch: 2.6 }); };
const LAND = {
  warrior: steel,
  // an axe: a heavy red gash and embers thrown on past
  berserker(V, h) { glow(V, h, 0xff8060, 1.0 * h.k); cut(V, h, rnd(0.5, 1.2) * (Math.random() < 0.5 ? 1 : -1), 2.3 * h.k, 0.52, 0xffd8c8, 0xd01810, 0.24); spray(V, h, F.EMBER, 0xffc080, 0xe02008, h.basic ? 4 : 9, { speed: 9, grav: 6, up: 3.5, life: 0.45 }); if (h.crit) spray(V, h, F.SHARD, 0xff9080, 0x900804, 5, { speed: 7 }); },
  // a shield or a broad blade: struck like a bell, a ring of gold standing off the blow
  bulwark(V, h) { glow(V, h, 0xffe6a0, 1.1 * h.k); V.ring({ x: h.x, z: h.z, y: h.y, r0: 0.2, r1: 1.25 * h.k, color: 0xffd870, dur: 0.18, thick: 0.2, flat: false }); spray(V, h, F.STAR, 0xfff8dc, 0xffb830, h.basic ? 3 : 6, { cone: 1.4, speed: 6, spin: 8, size: 0.5 * h.k }); },
  // a katana: one hair-thin line right through, much longer than the body; petals when it bites deep
  samurai(V, h) { cut(V, h, rnd(-0.55, 0.55), 4.2 * h.k, 0.15, 0xffffff, 0xc8d4ff, 0.24); if (!h.basic) cut(V, h, rnd(1.0, 1.4), 2.6 * h.k, 0.1, 0xffffff, 0xffb8c8, 0.2); if (h.crit) spray(V, h, F.PETAL, 0xffe4ec, 0xff90b0, 7, { speed: 4, up: 2, life: 0.8, drag: 2, spin: 5, size: 0.3 }); },
  archer(V, h) { glow(V, h, 0xfff0c8, 0.6 * h.k); spray(V, h, F.SPARK, 0xffffff, 0xe0b060, h.basic ? 4 : 7, { cone: 0.32, speed: 13, stretch: 3.2 }); },
  // a great bow: straight through, a tongue of gold fire out of the far side
  sharpshooter(V, h) { glow(V, h, 0xffe0a0, 0.9 * h.k); spray(V, h, F.FLAME, 0xfff0c0, 0xff7a10, h.basic ? 3 : 6, { cone: 0.22, speed: 14, up: 0.6, size: 0.6 * h.k, life: 0.26, drag: 5 }); spray(V, h, F.SPARK, 0xffffff, 0xffc040, h.crit ? 9 : 4, { cone: 0.3, speed: 17, stretch: 3.6 }); },
  // wind: a turn of air round the body, and a feather
  windrunner(V, h) { const t0 = rnd(0, TAU), n = Math.max(3, Math.round((h.basic ? 5 : 8) * h.n)); for (let i = 0; i < n; i++) { const t = t0 + (i / n) * TAU, r = 0.55 * h.k; V.emit({ x: h.x + Math.cos(t) * r, y: h.y + rnd(-0.3, 0.3), z: h.z + Math.sin(t) * r, n: 1, frame: F.WISP, color: 0xffffff, color2: 0x50e0c0, size: 0.42 * h.k, size1: 0.1, life: 0.22, vx: -Math.sin(t) * 7, vz: Math.cos(t) * 7, stretch: 1.8 }); } if (h.crit || Math.random() < 0.25) spray(V, h, F.FEATHER, 0xf4fffa, 0xa0ffe0, 1, { speed: 4, up: 3, life: 0.8, drag: 2, spin: 6, size: 0.34 }); },
  // thorns: splinters and torn leaves
  grovekeeper(V, h) { glow(V, h, 0xc8ffa0, 0.7 * h.k); spray(V, h, F.SHARD, 0xe0ffb0, 0x4a9a20, h.basic ? 3 : 5, { cone: 1.1, speed: 7 }); spray(V, h, F.LEAF, 0xc8ff90, 0x3a8a20, h.basic ? 2 : 5, { cone: 1.6, speed: 4.5, up: 3, life: 0.6, drag: 2, spin: 7, size: 0.5 }); },
  rogue(V, h) { cut(V, h, rnd(0.6, 1.0) * (Math.random() < 0.5 ? 1 : -1), 1.6 * h.k, 0.22, 0xffffff, 0xb0b8d0, 0.16); spray(V, h, F.SPARK, 0xffffff, 0xc0c8e0, h.basic ? 3 : 5, { stretch: 2.2 }); },
  // knives out of the dark: two short cuts crossed, violet, a breath of smoke
  assassin(V, h) { const t = rnd(0.55, 0.85); cut(V, h, t, 1.9 * h.k, 0.24, 0xf4e0ff, 0x8020d0, 0.18); cut(V, h, -t, 1.9 * h.k, 0.24, 0xf4e0ff, 0x8020d0, 0.18); if (!h.basic) spray(V, h, F.SMOKE, 0x3a2050, 0x3a2050, 2, { smoke: true, alpha: 0.4, size: 0.6, size1: 1.2, speed: 2, life: 0.4 }); if (h.crit) spray(V, h, F.SHARD, 0xe8c0ff, 0x6010b0, 6, { speed: 9 }); },
  // starglass: a glint and splinters of light
  shadowdancer(V, h) { V.emit({ x: h.x, y: h.y, z: h.z, n: 1, frame: F.STAR, color: 0xe8f0ff, size: 1.7 * h.k, size1: 0.2, life: 0.18, spin: 9, alpha: 0.95, always: true }); spray(V, h, F.SHARD, 0xffffff, 0x7080ff, h.basic ? 3 : 6, { cone: 1.2, speed: 8, spin: 9 }); if (h.crit) cut(V, h, rnd(-0.5, 0.5), 2.6, 0.16, 0xffffff, 0x8090ff, 0.2); },
  // a ball of lead: a puff of powder, sparks straight on
  corsair(V, h) { glow(V, h, 0xffd8a0, 0.9 * h.k); spray(V, h, F.SMOKE, 0xb0a498, 0xb0a498, h.basic ? 1 : 2, { smoke: true, alpha: 0.5, size: 0.6, size1: 1.4, speed: 2.4, life: 0.5, up: 1 }); spray(V, h, F.SPARK, 0xfff4d0, 0xff8a20, h.basic ? 5 : 9, { cone: 0.45, speed: 13, stretch: 2.6 }); },
  mage(V, h) { glow(V, h, 0xa8ccff, 0.9 * h.k); spray(V, h, F.STAR, 0xe8f2ff, 0x5a90ff, h.basic ? 3 : 6, { cone: 1.8, speed: 5, spin: 8, size: 0.5 }); },
  // fire: it catches
  pyromancer(V, h) { glow(V, h, 0xffb060, 1.1 * h.k); spray(V, h, F.FLAME, 0xffe090, 0xff3008, h.basic ? 3 : 6, { cone: 1.2, speed: 3.5, up: 3.6, size: 1.05 * h.k, size1: 0.2, life: 0.4, drag: 3 }); spray(V, h, F.EMBER, 0xffd070, 0xff4010, h.crit ? 9 : 4, { cone: 1.8, speed: 5, up: 5, life: 0.6 }); },
  // ice: it chips
  frostbinder(V, h) { glow(V, h, 0xd0f0ff, 0.8 * h.k); spray(V, h, F.SHARD, 0xffffff, 0x60b8ff, h.basic ? 4 : 8, { cone: 1.1, speed: 8, up: 3, grav: 9, life: 0.4, spin: 8, size: 0.55 * h.k }); if (h.crit) { spray(V, h, F.SNOW, 0xffffff, 0xa0d8ff, 5, { cone: 3, speed: 2.5, life: 0.8, drag: 2, spin: 3 }); V.ring({ x: h.x, z: h.z, y: 0.1, r0: 0.2, r1: 1.2, color: 0xb0e4ff, dur: 0.25, thick: 0.12 }); } },
  // a bell struck: warm rings
  mender(V, h) { glow(V, h, 0xffe8b0, 0.9 * h.k); V.ring({ x: h.x, z: h.z, y: h.y, r0: 0.2, r1: 1.2 * h.k, color: 0xffe0a0, dur: 0.22, thick: 0.12, flat: false }); spray(V, h, F.DOT, 0xfff8e0, 0x6ad0b8, h.basic ? 3 : 6, { cone: 1.6, speed: 4, up: 1.5 }); },
  // deep water: a drop thrown up, and rings
  whalesinger(V, h) { glow(V, h, 0xb0f0ff, 0.9 * h.k); V.ring({ x: h.x, z: h.z, y: 0.12, r0: 0.3, r1: 1.7 * h.k, color: 0x8ae8ff, dur: 0.3, thick: 0.1 }); spray(V, h, F.DOT, 0xf0fdff, 0x3aa8e0, h.basic ? 4 : 9, { cone: 1.4, speed: 5, up: 5, grav: 11, life: 0.45, size: 0.5 * h.k }); },
  // a needle: one stitch through, and thread after it
  soulstitcher(V, h) { glow(V, h, 0xffb0c0, 0.7 * h.k); cut(V, h, rnd(-0.3, 0.3), 2.6 * h.k, 0.12, 0xffffff, 0xff4a70, 0.22); spray(V, h, F.WISP, 0xffd0da, 0xd02a50, h.basic ? 2 : 5, { cone: 1.2, speed: 4, life: 0.4, drag: 3 }); },
  // a spear of morning: a bright line and feathers
  dawnwing(V, h) { glow(V, h, 0xffe6a0, 1.0 * h.k); cut(V, h, 0, 2.4 * h.k, 0.26, 0xffffff, 0xffb830, 0.2); spray(V, h, F.FEATHER, 0xffffff, 0xffd060, h.basic ? 2 : 5, { cone: 1.4, speed: 4, up: 2, life: 0.6, drag: 2.5, spin: 4, size: 0.55 }); },
  // ley light: a ring opening, motes drawn up out of it
  leymage(V, h) { V.ring({ x: h.x, z: h.z, y: h.y, r0: 0.2, r1: 1.3 * h.k, color: 0xc090ff, dur: 0.2, thick: 0.18, flat: false }); glow(V, h, 0xd8b8ff, 0.8 * h.k); spray(V, h, F.DOT, 0xf4e8ff, 0x9050ff, h.basic ? 4 : 8, { cone: 3.1, speed: 3, up: 4.5, life: 0.5, drag: 2, size: 0.4 }); },
};
/** hit: { x, y, z, dir, crit, heavy, basic, room (of this moment's blows it is among the first) }; who: the path, or its class. */
export function landBlow(V, who, cls, hit) {
  const f = LAND[who] || LAND[cls] || steel;
  f(V, { ...hit, k: hit.crit || hit.heavy ? 1.25 : hit.basic ? 0.8 : 1, n: (hit.room ? 1 : 0.4) * Math.max(0.5, V.quality) });
}
export const HIT_PATHS = Object.keys(LAND);

// (2.72.0) How each skill strikes, over the path's own colours (src/hitstyle.js says which skill has which, and its sound is the same one). Ko Ko: "I would like skills to have different hit effects."
// i of n: which line of the blow this is: each turns a little further round the body and the last is the largest, so eight lines are eight cuts and not one drawn eight times.
const PAL = { warrior: [0xffffff, 0xc8d8f0, 0xffb060], archer: [0xffffff, 0xffe0a0, 0x7ad0c0], rogue: [0xffffff, 0xc8c0e8, 0x8a70c0], mage: [0xf0f6ff, 0x8ab8ff, 0x5a70ff], mender: [0xfff8e0, 0xffe0a0, 0x6ad0b8],
  berserker: [0xffe0d0, 0xff4028, 0xb00810], bulwark: [0xfff8d8, 0xffd060, 0xe09020], samurai: [0xffffff, 0xd0dcff, 0xff90b0], sharpshooter: [0xfff4d0, 0xffb030, 0xff5a10], windrunner: [0xf0fff8, 0x90f0d8, 0x40b8c0], grovekeeper: [0xf0ffd0, 0x90e050, 0x2f8a28],
  assassin: [0xf4e0ff, 0xa040f0, 0x40106a], shadowdancer: [0xf0f4ff, 0x90a0ff, 0x4a48c8], corsair: [0xfff0d0, 0xffa840, 0x4ac0c8], pyromancer: [0xfff0b0, 0xff7a18, 0xe02808], frostbinder: [0xffffff, 0x90dcff, 0x3a90e8], leymage: [0xf8ecff, 0xc080ff, 0x7a3af0],
  whalesinger: [0xf0fdff, 0x70e0ff, 0x2090e0], soulstitcher: [0xffeef2, 0xff5a80, 0xb01840], dawnwing: [0xffffff, 0xffd870, 0xff9a30] };
const ringAt = (V, h, c, r, o = {}) => V.ring({ x: h.x, z: h.z, y: h.y, r0: 0.15, r1: r * h.k, color: c, dur: 0.2, thick: 0.16, flat: false, ...o });
const one = (V, h, frame, color, size, o = {}) => V.emit({ x: h.x, y: h.y, z: h.z, n: 1, frame, color, size: size * h.k, size1: 0.15, life: 0.18, alpha: 0.95, always: true, ...o });
export const STYLE = {
  slash(V, h, P, i) { cut(V, h, (i % 2 ? -1 : 1) * (0.7 + (i * 0.53) % 0.9), 2.7 * h.k, 0.42, P[0], P[1], 0.2); spray(V, h, F.SPARK, P[0], P[2], 5, { stretch: 2.6 }); },
  cross(V, h, P, i) { const t = 0.55 + (i * 0.37) % 0.6; cut(V, h, t, 2.2 * h.k, 0.26, P[0], P[1], 0.17); cut(V, h, -t, 2.2 * h.k, 0.26, P[0], P[1], 0.17); glow(V, h, P[1], 0.7 * h.k); },
  pierce(V, h, P, i) { cut(V, h, (i % 3 - 1) * 0.16, 3.4 * h.k, 0.16, P[0], P[1], 0.18); spray(V, h, F.SPARK, P[0], P[1], 6, { cone: 0.24, speed: 15, stretch: 3.4 }); ringAt(V, h, P[1], 0.8, { dur: 0.14, thick: 0.1 }); },
  slam(V, h, P) { glow(V, h, P[1], 1.6 * h.k); ringAt(V, h, P[0], 1.9, { y: 0.12, flat: true, dur: 0.28, thick: 0.24 }); spray(V, h, F.EMBER, P[0], P[2], 9, { cone: 3, speed: 7, up: 6, grav: 12, life: 0.45, size: 0.5 * h.k }); one(V, h, F.STAR, P[0], 2.2, { life: 0.13 }); },
  claw(V, h, P, i) { const s = i % 2 ? -1 : 1; for (const o of [-0.32, 0, 0.32]) { const a = h.dir + Math.PI / 2; cut(V, { ...h, x: h.x + Math.cos(a) * o * h.k, z: h.z + Math.sin(a) * o * h.k }, s * 0.95, 2.1 * h.k, 0.24, P[0], P[1], 0.2 + Math.abs(o) * 0.1); } spray(V, h, F.SHARD, P[1], P[2], 5, { speed: 8, grav: 8, up: 3 }); },
  star(V, h, P, i) { one(V, h, F.STAR, P[0], 2.3, { spin: i % 2 ? 9 : -9 }); one(V, h, F.STAR, P[1], 3.1, { life: 0.12, alpha: 0.6 }); spray(V, h, F.STAR, P[0], P[1], 5, { cone: 3, speed: 6, spin: 8, size: 0.5 * h.k }); },
  petal(V, h, P, i) { cut(V, h, (i % 2 ? -0.35 : 0.35) + (i * 0.7) % 1.2, 4.0 * h.k, 0.14, P[0], P[1], 0.22); spray(V, h, F.PETAL, P[0], P[2], 6, { cone: 1.6, speed: 5, up: 2.4, life: 0.65, drag: 3, spin: 5, size: 0.5 }); },
  shard(V, h, P) { glow(V, h, P[1], 0.9 * h.k); one(V, h, F.STAR, P[0], 1.4, { life: 0.1 }); spray(V, h, F.SHARD, P[0], P[1], 9, { cone: 2.6, speed: 9, up: 4, grav: 11, life: 0.42, spin: 9, size: 0.6 * h.k }); },
  ring(V, h, P, i) { ringAt(V, h, P[1], 1.5 + (i % 3) * 0.2); ringAt(V, h, P[0], 0.9, { dur: 0.13, thick: 0.26 }); glow(V, h, P[0], 0.8 * h.k); spray(V, h, F.STAR, P[0], P[2], 4, { cone: 2, speed: 6, spin: 7, size: 0.5 }); },
  gust(V, h, P, i) { const t0 = i * 1.3; for (let j = 0; j < Math.max(4, Math.round(8 * h.n)); j++) { const t = t0 + (j / 8) * TAU, r = 0.6 * h.k; V.emit({ x: h.x + Math.cos(t) * r, y: h.y + rnd(-0.3, 0.3), z: h.z + Math.sin(t) * r, n: 1, frame: F.WISP, color: P[0], color2: P[1], size: 0.8 * h.k, size1: 0.2, vx: -Math.sin(t) * 7, vz: Math.cos(t) * 7, life: 0.24, drag: 4, stretch: 1.6, alpha: 0.8 }); } spray(V, h, F.SPARK, P[0], P[1], 3, { cone: 0.6, speed: 10, stretch: 2 }); },
  flame(V, h, P) { glow(V, h, P[1], 1.3 * h.k); spray(V, h, F.FLAME, P[0], P[2], 6, { cone: 2.2, speed: 3.6, up: 4.4, size: 1.2 * h.k, size1: 0.2, life: 0.42, drag: 3 }); spray(V, h, F.EMBER, P[0], P[1], 6, { cone: 3, speed: 6, up: 5, grav: 6, life: 0.5 }); },
  splash(V, h, P) { ringAt(V, h, P[1], 1.8, { y: 0.12, flat: true, dur: 0.3, thick: 0.12 }); glow(V, h, P[0], 0.8 * h.k); spray(V, h, F.DOT, P[0], P[2], 11, { cone: 3, speed: 5, up: 6.5, grav: 13, life: 0.5, size: 0.4 * h.k }); },
  ley(V, h, P, i) { ringAt(V, h, P[1], 1.4, { dur: 0.24 }); one(V, h, F.RUNE, P[1], 1.25, { life: 0.2, /* (2.90.0) violet and smaller: white wheels on every foe */ spin: i % 2 ? 5 : -5 }); spray(V, h, F.DOT, P[0], P[2], 7, { cone: 3.1, speed: 3.4, up: 5, life: 0.45 }); },
  shot(V, h, P) { glow(V, h, P[0], 1.1 * h.k); one(V, h, F.STAR, P[1], 1.9, { life: 0.09 }); spray(V, h, F.SPARK, P[0], P[1], 9, { cone: 0.7, speed: 13, stretch: 2.8 }); spray(V, h, F.SMOKE, 0xb0a498, 0xb0a498, 1, { smoke: true, alpha: 0.4, size: 0.6, size1: 1.3, speed: 2, life: 0.4, up: 1 }); },
  thorn(V, h, P, i) { cut(V, h, (i % 2 ? -1 : 1) * 0.5, 2.0 * h.k, 0.22, P[0], P[1], 0.18); spray(V, h, F.SHARD, P[0], P[1], 6, { cone: 1.3, speed: 8, spin: 6 }); spray(V, h, F.LEAF, P[1], P[2], 4, { cone: 2, speed: 5, up: 3, life: 0.6, drag: 2, spin: 7, size: 0.5 }); },
};
/** One line of a skill's blow. hit as landBlow's; style: hitstyle.js; i of n. */
export function landLine(V, who, cls, style, hit, i, n) {
  const f = STYLE[style]; if (!f) return landBlow(V, who, cls, hit);
  const last = i === n - 1, a = i * 2.39996, r = n > 1 && !last ? 0.32 : 0;
  f(V, { ...hit, x: hit.x + Math.cos(a) * r, z: hit.z + Math.sin(a) * r, y: hit.y + (n > 1 && !last ? ((i % 3) - 1) * 0.28 : 0), k: (last ? (n > 4 ? 1.55 : 1.3) : 0.85) * (hit.crit || hit.heavy ? 1.15 : 1), n: (hit.room ? 1 : 0.4) * Math.max(0.5, V.quality) * (last ? 1 : 0.55) }, PAL[who] || PAL[cls] || PAL.warrior, i);
}
