// (2.77.5) The 5th Job skills, painted. Ko Ko, 28 December 2026: 'all the classes' "3" skills should stay as map wide powerful attacks with their 360 second cooldown, but I would like
// worthy effects that are unique between all the classes/ subclasses that strongly highlights their theme'.
// Two pictures each (assets/fx/f5_<subclass>_great and _hit, painted for the game: ASSETS.md): one great thing, as large as the screen, that comes once and does something nobody else's does
// (a hawk crosses the land, a sun comes down, a stag gets up out of the ground), and the blow that every enemy takes. Nothing here covers the hero: what stands, stands behind; what lies, lies low.
import { sprite, paint } from './paintfx.js';
import { heightAt } from './terrain.js';
import { F } from './vfx.js';

const TAU = Math.PI * 2, R = Math.random;
const pic = (s, k) => `f5_${s}_${k}`;
export const PAINTED5 = new Set(['berserker', 'bulwark', 'sharpshooter', 'windrunner', 'assassin', 'shadowdancer', 'pyromancer', 'frostbinder', 'samurai', 'grovekeeper', 'leymage', 'corsair', 'whalesinger', 'soulstitcher', 'dawnwing']);
/** The two pictures of a subclass, asked for before they are wanted (skillfx.js, when a hero's path is known). */
export function warmFifth(spec) { if (PAINTED5.has(spec)) for (const k of ['great', 'hit']) paint(pic(spec, k)); }

/** How each one's blow lands on one enemy: w, h (m); feet: it stands on the ground; from: it falls from this high; way: how it is drawn on. */
const HIT = {
  berserker: { w: 3.6, h: 6.4, feet: true, way: 'down', draw: 0.07, dur: 0.42 },
  bulwark: { w: 3, h: 5, feet: true, from: 9, draw: 0.12, dur: 0.5 },
  sharpshooter: { w: 2.8, h: 5.2, feet: true, from: 12, draw: 0.13, dur: 0.46 },
  windrunner: { w: 3.2, h: 5.6, feet: true, way: 'up', draw: 0.12, dur: 0.46, sway: 2.4 },
  assassin: { w: 4.6, h: 4.6, y: 1.2, way: 'along', draw: 0.06, dur: 0.38, turn: true },
  shadowdancer: { w: 4.4, h: 4.4, y: 1.2, draw: 0.05, dur: 0.4, turn: true, grow: [1.35, 0.9] },
  pyromancer: { w: 3.6, h: 6.4, feet: true, way: 'up', draw: 0.13, dur: 0.62 },
  frostbinder: { w: 3.4, h: 5, feet: true, way: 'up', draw: 0.1, dur: 0.72 },
  samurai: { w: 5.4, h: 5.4, y: 1.3, way: 'along', draw: 0.05, dur: 0.42 },
  grovekeeper: { w: 3.2, h: 5.2, feet: true, way: 'up', draw: 0.14, dur: 0.72 },
  leymage: { w: 4.8, h: 4.8, y: 1.3, draw: 0.06, dur: 0.44, turn: true, grow: [1.3, 0.35] },
  corsair: { w: 4.4, h: 4.4, y: 1.6, way: 'out', draw: 0.07, dur: 0.48, grow: [0.7, 1.15] },
  whalesinger: { w: 3.2, h: 5.6, feet: true, way: 'up', draw: 0.15, dur: 0.6 },
  soulstitcher: { w: 2.8, h: 4.8, feet: true, from: 8, draw: 0.09, dur: 0.5 },
  dawnwing: { pic: 'dw_pillar', w: 2.6, h: 6.4, feet: true, from: 7, draw: 0.1, dur: 0.46 },
};
/** One blow of it at (x, z). */
export function paintedStrike(V, spec, x, z, n = 0, size = 1) {
  const o = HIT[spec], y = heightAt(x, z), k = size * (0.94 + R() * 0.16);
  sprite(V, o.pic || pic(spec, 'hit'), { edge: EDGE[spec], x, z, y: y + (o.feet ? -0.15 : o.y), w: o.w * k, h: o.h * k, stand: true, feet: o.feet, tip: o.tip, lean: o.turn ? n * 1.1 + R() * 0.9 : o.feet ? 0 : (R() - 0.5) * 0.5, way: o.way || 'none', draw: o.draw, dur: o.dur, out: 0.42, grow: o.grow, glow: 1.05,
    ...(o.from ? { rise: [o.from, 0], fall: true } : {}), ...(o.sway ? { move: [o.sway * (R() - 0.5), o.sway * (R() - 0.5)] } : {}) });
}
/** The same blow all over the land in sight, where nobody stands too: the skill is on the whole map, and looks it. */
function land(V, spec, x, z, { n = 14, over = 1.4, near = 4, far = 15, at = 0.25 } = {}) {
  for (let i = 0; i < n; i++) { const a = i * 2.39996 + R() * 0.4, d = near + (far - near) * Math.sqrt((i + 0.5) / n); V.later(at + ((i * 7) % n) / n * over, () => paintedStrike(V, spec, x + Math.cos(a) * d, z + Math.sin(a) * d, i, 0.72)); }
}
const kick = (r, v) => { r.shake = Math.max(r.shake || 0, v); };
/** Something as tall as a house, standing behind the hero (away from the camera, so nobody is covered). */
/** What the edge of each burns with as it goes. */
const EDGE = { berserker: 0xff6a30, bulwark: 0xffd060, sharpshooter: 0xffb040, windrunner: 0xc8ffd8, assassin: 0x9a50ff, shadowdancer: 0xb8a0ff, pyromancer: 0xff8020, frostbinder: 0xa8e0ff, samurai: 0xa8c8ff, grovekeeper: 0x90ff60, leymage: 0xa070ff, corsair: 0x60ffc0, whalesinger: 0x60c8ff, soulstitcher: 0xff4050, dawnwing: 0xffc850 };
const TALL = 0.7; // (the camera looks well down: from a hero in the middle of the screen, about nine metres fit above them)
const behind = (V, spec, x, z, o) => sprite(V, pic(spec, 'great'), { edge: EDGE[spec], x, z: z - (o.back ?? 6) * 0.45, y: heightAt(x, z) + (o.y ?? -0.3), stand: true, feet: true, order: 4, glow: 0.95, ...o, w: o.w * TALL, h: o.h * TALL, ...(o.rise ? { rise: o.rise.map((v) => v * TALL) } : {}) });
/** Something as wide as the screen, lying on the land. */
const across = (V, spec, x, z, o) => sprite(V, pic(spec, 'great'), { edge: EDGE[spec], x, z, y: heightAt(x, z) + (o.y ?? 0.35), order: 4, glow: 0.95, ...o, w: o.w * 0.78, h: o.h * 0.78 });

const CALL = {
  // three claws tear the whole sky down, each from another side
  berserker(r, V, x, z) { [[0.55, false], [-0.5, true], [2.75, false]].forEach(([dir, flip], i) => V.later(i * 0.5, () => { across(V, 'berserker', x, z - 1, { w: 27, h: 18, drape: true, lift: 0.5, dir, flip, way: 'along', draw: 0.13, dur: 0.75, out: 0.35 }); kick(r, 0.7); })); land(V, 'berserker', x, z, { n: 10, over: 1.2 }); },
  // one shield stands over them, and a ring of them walks out over the land, twice
  bulwark(r, V, x, z) {
    behind(V, 'bulwark', x, z, { w: 9.6, h: 12, way: 'up', draw: 0.25, dur: 2.0, out: 0.7, alpha: 0.85 });
    for (const [t, turn] of [[0.1, 0], [0.85, 0.35]]) V.later(t, () => { kick(r, 0.6); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + turn, c = Math.cos(a), s = Math.sin(a); sprite(V, pic('bulwark', 'great'), { edge: EDGE.bulwark, x: x + c * 2.6, z: z + s * 2.6, y: heightAt(x, z) - 0.2, w: 4, h: 5, stand: true, feet: true, move: [c * 17, s * 17], draw: 0.12, way: 'up', dur: 1.0, out: 0.6 }); } });
  },
  // a bow as tall as a tower, one arrow up, and then all of them coming down
  sharpshooter(r, V, x, z) { behind(V, 'sharpshooter', x, z, { w: 13, h: 13, back: 4, way: 'up', draw: 0.22, dur: 0.95, out: 0.6 }); V.later(0.32, () => { kick(r, 0.6); V.emit({ x, y: 4, z: z - 4, n: 26, frame: F.EMBER, color: 0xfff0c0, color2: 0xff8a20, size: 0.6, life: 0.5, speed: 2, up: 36, stretch: 5, spread: 0.7, always: true }); }); land(V, 'sharpshooter', x, z, { n: 34, over: 1.5, at: 0.4 }); },
  // a hawk made of wind crosses the land from behind her, and again from the side
  windrunner(r, V, x, z, dir) {
    for (const [t, a, s] of [[0, dir, 1], [0.7, dir + 2.1, 0.8]]) V.later(t, () => { const c = Math.cos(a), n = Math.sin(a); kick(r, 0.45); across(V, 'windrunner', x - c * 17, z - n * 17, { w: 24 * s, h: 16 * s, dir: a + Math.PI / 2, drape: true, lift: 2.6, move: [c * 40, n * 40], draw: 0.12, dur: 1.15, out: 0.62 }); });
    land(V, 'windrunner', x, z, { n: 12, over: 1.4 });
  },
  // the light goes, and something with a scythe is standing behind her
  assassin(r, V, x, z) { behind(V, 'assassin', x, z, { w: 10.4, h: 13, back: 4, way: 'up', draw: 0.3, dur: 1.9, out: 0.62, glow: 1.9 }); for (let i = 0; i < 3; i++) V.later(0.35 + i * 0.4, () => kick(r, 0.5)); land(V, 'assassin', x, z, { n: 16, over: 1.2, at: 0.35 }); },
  // every blade she has opens behind her like a tail, and then it is gone from there
  shadowdancer(r, V, x, z) { behind(V, 'shadowdancer', x, z, { w: 14.5, h: 11.6, back: 3, way: 'out', draw: 0.35, dur: 1.0, out: 0.55, grow: [0.8, 1.15] }); land(V, 'shadowdancer', x, z, { n: 26, over: 1.2, at: 0.45 }); V.later(0.45, () => kick(r, 0.5)); },
  // the sun, brought down
  pyromancer(r, V, x, z) {
    sprite(V, pic('pyromancer', 'great'), { edge: EDGE.pyromancer, x, z: z - 3.4, y: heightAt(x, z) + 3.4, w: 8.6, h: 8.6, stand: true, order: 4, rise: [11, 0], draw: 0.6, dur: 2.1, out: 0.62, grow: [0.75, 1.2], glow: 0.95 });
    V.later(0.6, () => { kick(r, 0.9); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; V.later((i % 3) * 0.06, () => paintedStrike(V, 'pyromancer', x + Math.cos(a) * 6, z + Math.sin(a) * 6, i, 1)); } }); land(V, 'pyromancer', x, z, { n: 16, near: 8, over: 1.0, at: 0.8 });
  },
  // the ground flowers in ice
  frostbinder(r, V, x, z) { across(V, 'frostbinder', x, z, { w: 25, h: 25, drape: true, way: 'out', draw: 0.5, dur: 2.5, out: 0.7, alpha: 0.85, glow: 0.85, order: 3 }); V.later(0.3, () => kick(r, 0.6)); land(V, 'frostbinder', x, z, { n: 20, over: 1.0 }); },
  // everything holds its breath: one line, then the other
  samurai(r, V, x, z, dir) { for (const [t, tilt] of [[0.1, 0.1], [0.8, -0.14]]) V.later(t, () => { across(V, 'samurai', x + Math.cos(dir) * 2.5, z + Math.sin(dir) * 2.5, { w: 52, h: 4.8, drape: true, lift: 1.1, dir: dir + Math.PI / 2 + tilt, way: 'along', draw: 0.07, dur: 0.9, out: 0.3, glow: 1.15, order: 9 }); kick(r, 0.75); });
    V.later(0.9, () => V.every(1.3, 0.03, () => V.emit({ x: x + (R() - 0.5) * 26, y: 5, z: z + (R() - 0.5) * 20, n: 1, frame: F.PETAL, color: 0xffe0ea, color2: 0xffffff, size: 0.42, life: 1.6, vy: -2.6, vx: -2, speed: 1, spin: 4 }))); },
  // the old one gets up out of the ground behind her and lifts its head
  grovekeeper(r, V, x, z) { behind(V, 'grovekeeper', x, z, { w: 12.4, h: 12.4, back: 5, rise: [-7, 0], draw: 0.6, dur: 2.2, out: 0.68, alpha: 0.92 }); V.later(0.3, () => kick(r, 0.6)); land(V, 'grovekeeper', x, z, { n: 20, over: 1.2 }); },
  // the map of every line there is, under her feet, breaking and falling in
  leymage(r, V, x, z) { across(V, 'leymage', x, z, { w: 26, h: 26, drape: true, spin: 0.9, way: 'out', draw: 0.35, dur: 1.9, out: 0.75, grow: [1.12, 0.45], order: 3 }); V.later(1.5, () => { kick(r, 0.8); paintedStrike(V, 'leymage', x, z - 1, 0, 2.6); }); land(V, 'leymage', x, z, { n: 14, over: 1.2 }); },
  // his ship comes up over the edge of the world and straight through
  corsair(r, V, x, z) { behind(V, 'corsair', x, z, { w: 10.5, h: 10.5, back: 9, move: [0, 4], grow: [0.7, 1.35], draw: 0.4, dur: 2.3, out: 0.66 }); for (let i = 0; i < 4; i++) V.later(0.4 + i * 0.35, () => kick(r, 0.5)); land(V, 'corsair', x, z, { n: 24, over: 1.4, at: 0.4 }); },
  // and something very large comes up under everybody
  whalesinger(r, V, x, z) { behind(V, 'whalesinger', x, z, { w: 9.4, h: 11.3, back: 4.5, rise: [-13, 0], way: 'none', draw: 0.55, dur: 2.1, out: 0.6 }); V.later(0.35, () => { kick(r, 0.8); for (let i = 0; i < 9; i++) paintedStrike(V, 'whalesinger', x - 6 + i * 1.5, z - 4 + Math.abs(i - 4) * 0.3, i, 0.8 + R() * 0.4); }); land(V, 'whalesinger', x, z, { n: 14, over: 1.2, at: 0.5 }); },
  // one needle, and every thread on the land pulled from it
  soulstitcher(r, V, x, z) { behind(V, 'soulstitcher', x, z, { w: 12, h: 12, back: 3.5, rise: [14, 0], fall: true, draw: 0.28, dur: 1.9, out: 0.62 }); V.later(0.28, () => kick(r, 0.8)); land(V, 'soulstitcher', x, z, { n: 18, over: 1.2, at: 0.35 }); },
  // the sky opens like a wing, and the light comes down in feathers
  dawnwing(r, V, x, z) { for (const s of [1, -1]) sprite(V, 'dw_wing', { x: x + s * 4, z: z - 1.6, y: heightAt(x, z) + 4.2, w: 7.6 * s, h: 9.6, stand: true, order: 4, way: 'up', draw: 0.35, dur: 1.9, out: 0.62, glow: 0.9, grow: [0.8, 1.15] }); sprite(V, 'dw_pillar', { x, z: z - 3, y: heightAt(x, z), w: 4.4, h: 12, stand: true, feet: true, rise: [9, 0], fall: true, draw: 0.3, dur: 1.4, out: 0.5, glow: 0.8, order: 4 }); V.later(0.3, () => kick(r, 0.8)); land(V, 'dawnwing', x, z, { n: 24, over: 1.3, at: 0.35 }); },
};
/** The skill is called. False: nothing painted for this subclass (fifthfx.js draws it as it did). */
export function paintedCall(r, V, spec, x, z, dir) { if (!CALL[spec]) return false; CALL[spec](r, V, x, z, dir); return true; }
