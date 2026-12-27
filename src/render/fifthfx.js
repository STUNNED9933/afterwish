// (2.21.0) The 5th Job skills, seen. Ko Ko, 23 December 2026, of the trailer: "please improve the effects ... there is no hit
// effects and the mobs seem to just die from nothing."
//
// Each of the twelve struck every enemy on the map with the same small ring and ten sparks: from the game's camera
// nothing seemed to touch them. Now the call is a great circle under the hero, a column of light and a wave that
// crosses the whole field; and each blow lands on every enemy as that subclass's own strike (a meteor, ice from the
// ground, arrows out of the sky, a line cut through it, roots, a cannon shell ...), rippling outward from the hero as
// the wave reaches them. The nearest enemies get the whole strike and the rest its flash and sparks, so a field of 168
// costs no more than a field of 30. Everything is the effects toolkit's own (vfx.js): painted circles, the game's ice
// spires and roots, its meteors; nothing drawn new.
import { F } from './vfx.js';
import { shipFires } from './ghostship.js'; // (2.49.0)
import { paintedCall, paintedStrike, PAINTED5 } from './fifthpaint.js'; // (2.77.5) painted, each its own

const WHOLE = 16; // enemies given the whole strike each wave (the nearest); the rest: a flash, sparks and a ring

/**
 * (2.49.0) What the sky does while it is called. The words of these skills speak of it ("the sky splits red", "the light goes out"), and nothing but a
 * pale circle on the ground was drawn: the largest skill in the game was the plainest thing on the screen. The land's own light turns for about two
 * seconds (renderer.skyTurn): [the sky's light, how much of it, the sun's, how much of it].
 */
export const SKY = {
  berserker: [0xff8468, 0.62, 0xff6844, 0.8], bulwark: [0xfff0c0, 1.1, 0xffd870, 1.4], sharpshooter: [0xb8a894, 0.62, 0xffd8b0, 0.7], windrunner: [0xb0ffe8, 0.95, 0xd0fff0, 0.75],
  assassin: [0x3a2870, 0.3, 0x6a50b0, 0.1], shadowdancer: [0x6a3ac0, 0.42, 0xb07ae0, 0.25], pyromancer: [0xff9a5a, 0.95, 0xffa040, 1.7], frostbinder: [0xb8e0ff, 0.95, 0xa8d4ff, 0.65],
  samurai: [0x8a92b8, 0.5, 0xffffff, 0.45], grovekeeper: [0xc0e8a0, 0.75, 0xe8ffc8, 0.65], whalesinger: [0x5ab8e0, 0.6, 0x9ae8ff, 0.5], soulstitcher: [0xc05070, 0.55, 0xffa0b0, 0.5], dawnwing: [0xffe0a0, 1.1, 0xffd070, 1.6], leymage: [0x7a5ae0, 0.5, 0xa88aff, 0.35], corsair: [0x4a96a0, 0.55, 0x8ae8d8, 0.5],
};
const round = (n, f, turn = 0) => { for (let i = 0; i < n; i++) f((i / n) * Math.PI * 2 + turn, i); };

/** (2.49.0) Each one's own great thing, at the hero: (r, V, x, z, colour, dir: the way they face). */
const CALL = {
  berserker: (r, V, x, z, c) => { // three cleaves as wide as the field of view, and the ground torn away from him
    for (let i = 0; i < 3; i++) V.later(i * 0.5, () => { V.arc({ x, z, y: 1.3, dir: i * 2.2, range: 13, angle: 3.6, color: 0xffd0c0, color2: 0xe01808, dur: 0.5, width: 0.5 }); r.shake = Math.max(r.shake || 0, 0.6); });
    round(7, (a) => V.seam({ x0: x + Math.cos(a) * 1.4, z0: z + Math.sin(a) * 1.4, x1: x + Math.cos(a) * 13, z1: z + Math.sin(a) * 13, width: 2.4, kind: 'rend', color: 0xffb090, color2: 0xff2a10, dur: 2.2, draw: 0.3 }), 0.3);
  },
  bulwark: (r, V, x, z, c) => { // two walls of gold light going out over the land
    for (const t of [0, 0.8]) V.later(t, () => { V.ring({ x, z, r0: 1, r1: 24, color: 0xffe6a0, dur: 0.9, thick: 0.22 }); V.ring({ x, z, y: 1.4, r0: 1, r1: 24, color: c, dur: 0.9, thick: 0.1 }); V.ring({ x, z, y: 2.6, r0: 1, r1: 24, color: 0xfff6d8, dur: 0.9, thick: 0.05 }); V.dome({ x, z, radius: 6, dur: 0.8, color: c }); });
    round(10, (a, i) => V.later(0.05 * i, () => V.emit({ x: x + Math.cos(a) * 5.5, y: 0.2, z: z + Math.sin(a) * 5.5, n: 7, frame: F.GLOW, color: 0xffffff, color2: c, size: 1.2, size1: 0.4, life: 0.9, speed: 0.2, up: 15, stretch: 4, spread: 0.3, always: true })));
  },
  sharpshooter: (r, V, x, z, c) => { // the volleys seen coming down on all the land about her
    V.emit({ x, y: 1.6, z, n: 26, frame: F.BLADE, color: 0xfff6d8, color2: c, size: 0.8, life: 0.45, speed: 2, up: 34, stretch: 6, spread: 0.8, spin: 0, always: true });
    V.later(0.15, () => V.arrowField({ x, z, radius: 17, n: 300, over: 1.7, color: c }));
  },
  windrunner: (r, V, x, z, c, dir) => {
    V.airPool({ x, z, radius: 13, dur: 2, alpha: 1 }); V.cyclone({ x, z, radius: 5.5, dur: 1.7 });
    V.every(1.6, 0.05, () => { const s = (Math.random() - 0.5) * 26, px = x - Math.cos(dir) * 14 - Math.sin(dir) * s, pz = z - Math.sin(dir) * 14 + Math.cos(dir) * s; V.emit({ x: px, y: 0.6 + Math.random() * 2.4, z: pz, n: 2, frame: Math.random() < 0.4 ? F.FEATHER : F.WISP, color: 0xffffff, color2: c, size: 0.7, life: 0.9, dir, cone: 0.06, speed: 40, stretch: 3 }); });
  },
  assassin: (r, V, x, z, c) => { // in the dark, only the cuts
    V.inkPool({ x, z, dur: 1.9, radius: 6 });
    for (let i = 0; i < 3; i++) V.later(0.25 + i * 0.4, () => round(3, (a) => { const d = (Math.random() - 0.5) * 9, L = 17, cx = x - Math.sin(a) * d, cz = z + Math.cos(a) * d; V.slashLine({ x0: cx - Math.cos(a) * L, z0: cz - Math.sin(a) * L, x1: cx + Math.cos(a) * L, z1: cz + Math.sin(a) * L, y: 1.2, width: 0.6, color: 0xffffff, color2: c, dur: 0.4, draw: 0.1 }); }, i * 0.5));
  },
  shadowdancer: (r, V, x, z, c) => { // the hole her shadows come out of, and every way they go
    V.well({ x, z, radius: 5, dur: 2, color: 0xffd8ec, color2: 0x7a2ab0 });
    round(16, (a, i) => V.later(0.2 + (i % 4) * 0.35 + Math.random() * 0.1, () => { V.wake({ x0: x + Math.cos(a) * 2, z0: z + Math.sin(a) * 2, x1: x + Math.cos(a) * 16, z1: z + Math.sin(a) * 16, y: 1.1, width: 0.8, color: 0xffe0f0, color2: 0x7a2ab0, dur: 0.45, draw: 0.3, style: 'ink' }); V.slashLine({ x0: x + Math.cos(a) * 2, z0: z + Math.sin(a) * 2, x1: x + Math.cos(a) * 17, z1: z + Math.sin(a) * 17, y: 1.2, width: 0.9, color: 0xffffff, color2: 0x9a4ae8, dur: 0.5, draw: 0.25 }); }), 0.2);
  },
  pyromancer: (r, V, x, z, c) => { // the sun itself, brought down
    V.meteor({ x, z, delay: 0.55, radius: 9, color: 0xffb040, color2: 0xff2a08, scale: 2.6 });
    V.later(0.55, () => { V.patch({ x, z, radius: 10, color: 0xffe08a, color2: 0xff3a08, dur: 2.4 }); V.ring({ x, z, r0: 2, r1: 20, color: 0xffa040, dur: 0.6, thick: 0.16 }); r.shake = Math.max(r.shake || 0, 0.9); });
  },
  frostbinder: (r, V, x, z, c) => {
    V.decal({ x, z, kind: 'frost', size: 26, color: 0x9ad4f4, dur: 2.6, fadeIn: 0.35, alpha: 0.75, grow: 1.1 }); V.iceSpikes({ x, z, radius: 6.5, n: 16, dur: 1.8 });
    round(8, (a) => V.later(0.25, () => V.iceSpikes({ x: x + Math.cos(a) * 10.5, z: z + Math.sin(a) * 10.5, radius: 1.8, n: 5, dur: 1.5 })), 0.4);
    V.every(1.9, 0.02, () => V.emit({ x: x + (Math.random() - 0.5) * 34, y: 8, z: z + (Math.random() - 0.5) * 26, n: 2, frame: F.SNOW, color: 0xffffff, color2: 0xcfeaff, size: 0.35, life: 1.1, vy: -8, vx: -5, speed: 1, always: true }));
  },
  samurai: (r, V, x, z, c, dir) => { // everything holds its breath; one line, then the other; then blossom
    for (const [t, tilt] of [[0.12, 0.12], [0.82, -0.12]]) V.later(t, () => { const a = dir + Math.PI / 2 + tilt, L = 24, ca = Math.cos(a), sa = Math.sin(a), px = x + Math.cos(dir) * 3, pz = z + Math.sin(dir) * 3;
      V.slashLine({ x0: px - ca * L, z0: pz - sa * L, x1: px + ca * L, z1: pz + sa * L, y: 1.25, width: 1.5, color: 0xffffff, color2: 0xa8b4ff, dur: 0.6, draw: 0.08 });
      V.seam({ x0: px - ca * L, z0: pz - sa * L, x1: px + ca * L, z1: pz + sa * L, width: 1.1, kind: 'rend', color: 0xffffff, color2: 0x98a8ff, dur: 1.5, draw: 0.05 }); r.shake = Math.max(r.shake || 0, 0.7); });
    V.later(0.9, () => V.every(1.3, 0.03, () => V.emit({ x: x + (Math.random() - 0.5) * 26, y: 5, z: z + (Math.random() - 0.5) * 20, n: 1, frame: F.PETAL, color: 0xffe0ea, color2: 0xffffff, size: 0.42, life: 1.6, vy: -2.6, vx: -2, speed: 1, spin: 4 })));
  },
  grovekeeper: (r, V, x, z, c) => { // the old roots, waking outward from her, and the ground in leaf behind them
    round(8, (a, i) => { const b = a + (i % 2 ? 0.12 : -0.12); V.seam({ x0: x + Math.cos(a) * 1.5, z0: z + Math.sin(a) * 1.5, x1: x + Math.cos(b) * 12, z1: z + Math.sin(b) * 12, width: 2, kind: 'rend', color: 0xe8ffb8, color2: 0x4a9a1a, dur: 2.2, draw: 0.35 });
      for (let k = 1; k <= 3; k++) V.later(k * 0.12, () => V.thorns({ x: x + Math.cos(b) * k * 3.6, z: z + Math.sin(b) * k * 3.6, radius: 0.9 + 0.25 * k, n: 4, dur: 1.7 - k * 0.1, big: 0.9 + 0.3 * k })); }, 0.2);
    V.every(1.8, 0.03, () => { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * 13; V.emit({ x: x + Math.cos(a) * d, y: 0.3, z: z + Math.sin(a) * d, n: 1, frame: F.LEAF, color: 0xe8ffb8, color2: 0x5aa82a, size: 0.45, life: 1.2, up: 3.5, speed: 1, swirl: 2, cx: x, cz: z, spin: 5 }); });
  },
  whalesinger: (r, V, x, z, c) => { // water comes up everywhere, and something very large is under it
    V.airPool({ x, z, radius: 13, dur: 2.2, color: 0xe8fcff, color2: 0x2a88b8, alpha: 0.5 });
    round(10, (a, i) => { const d = 4 + (i % 3) * 3.4, tx = x + Math.cos(a) * d, tz = z + Math.sin(a) * d; V.ring({ x: tx, z: tz, r0: 0.3, r1: 3.4, color: 0x9aeaff, dur: 0.5, thick: 0.14 }); V.emit({ x: tx, y: 0.3, z: tz, n: 16, frame: F.DOT, color: 0xffffff, color2: 0x4ab8e8, size: 0.6, life: 0.9, speed: 2.5, up: 13, grav: 16, stretch: 2 }); }, 0.9);
  },
  soulstitcher: (r, V, x, z, c) => { // red threads out to the edge of the land, and pulled
    round(14, (a, i) => { const b = a + (i % 2 ? 0.2 : -0.2); V.slashLine({ x0: x, z0: z, x1: x + Math.cos(b) * 26, z1: z + Math.sin(b) * 26, y: 1.2, width: 0.16, color: 0xffffff, color2: 0xe0406a, dur: 1.5, draw: 0.3 }); }, 0.5);
    V.later(0.9, () => V.ring({ x, z, r0: 14, r1: 0.5, color: 0xff7a96, dur: 0.5, thick: 0.14 }));
  },
  dawnwing: (r, V, x, z, c, dir) => { // the sun comes up behind her
    V.decal({ x, z, kind: 'sun', size: 22, color: 0xffd070, dur: 1.9, spin: 0.5, alpha: 0.7 });
    round(12, (a) => V.slashLine({ x0: x + Math.cos(a) * 2, z0: z + Math.sin(a) * 2, x1: x + Math.cos(a) * 17, z1: z + Math.sin(a) * 17, y: 0.4, width: 0.9, color: 0xffffff, color2: 0xffc040, dur: 1.0, draw: 0.25 }), 0.3);
    V.every(1.6, 0.03, () => V.emit({ x: x + (Math.random() - 0.5) * 24, y: 6, z: z + (Math.random() - 0.5) * 18, n: 1, frame: F.FEATHER, color: 0xffffff, color2: 0xffe090, size: 0.5, life: 1.7, vy: -2.4, speed: 1, spin: 2 }));
  },
  leymage: (r, V, x, z, c) => { // every line under the land breaks open from where she stands
    V.well({ x, z, radius: 4.6, dur: 2.1 });
    round(9, (a, i) => { const b = a + (Math.random() - 0.5) * 0.3, mx = x + Math.cos(b) * 8, mz = z + Math.sin(b) * 8, e = b + (i % 2 ? 0.45 : -0.45); V.seam({ x0: x + Math.cos(b) * 2.5, z0: z + Math.sin(b) * 2.5, x1: mx, z1: mz, width: 2, kind: 'rune', color: 0xf0e6ff, color2: 0x6a3ae0, dur: 2.1, draw: 0.2 }); V.later(0.2, () => V.seam({ x0: mx, z0: mz, x1: mx + Math.cos(e) * 10, z1: mz + Math.sin(e) * 10, width: 1.6, kind: 'rune', color: 0xf0e6ff, color2: 0x6a3ae0, dur: 1.9, draw: 0.2 })); });
  },
  corsair: (r, V, x, z, c, dir, ev) => { // his ship comes up out of the ground behind him, and every gun on it speaks
    const id = ev.ally ? ev.hero : 'me'; (r.shipVisits ||= new Map()).set(id, { t: 2.6, x, z });
    V.airPool({ x, z, radius: 11, dur: 2.3, color: 0xe8fff8, color2: 0x2a8a78, alpha: 0.55 });
    for (let i = 0; i < 14; i++) V.later(0.45 + i * 0.12, () => { const a = Math.random() * 6.283, d = 3 + Math.sqrt(Math.random()) * 9, tx = x + Math.cos(a) * d, tz = z + Math.sin(a) * d;
      shipFires(r, id, tx, tz); V.later(0.1, () => { V.impact({ x: tx, z: tz, radius: 2.4, color: 0xfff0c0, color2: 0x3ad8b0 }); V.emit({ x: tx, y: 0.5, z: tz, n: 8, frame: F.SPARK, color: 0xffffff, color2: 0x5affd0, size: 0.4, life: 0.4, speed: 8, up: 5, grav: 12, stretch: 2 }); }); r.shake = Math.max(r.shake || 0, 0.3); });
  },
};

/** The skill is called: at the hero. (2.49.0) The sky turns, and each has a great thing of its own; the seal of light is the same faint start for all. */
export function fifthCall(r, V, ev, at) {
  const spec = ev.spec, c = spec === 'shadowdancer' ? 0xb07cff : ev.color || 0xffd24a, x = at.x, z = at.z, dir = Math.PI / 2 - (at.rot || 0);
  if (r.skyTurn && SKY[spec]) r.skyTurn(SKY[spec], 2.4, ev.ally ? 0.45 : 1);
  if (!PAINTED5.has(spec)) V.ring({ x, z, r0: 0.6, r1: 12, color: c, dur: 0.45, thick: 0.12 });
  V.ring({ x, z, r0: 2, r1: 64, color: c, dur: 1.15, thick: 0.1 }); // the wave that crosses the field
  V.emit({ x, y: 0.4, z, n: 14, frame: F.GLOW, color: c, size: 1, size1: 0.3, life: 0.8, speed: 0.5, up: 24, stretch: 5, spread: 0.4, alpha: 0.6, always: true }); // the column of light
  V.emit({ x, y: 1.4, z, n: 40, frame: F.SPARK, color: 0xffffff, color2: c, size: 0.45, life: 0.8, speed: 13, up: 7, stretch: 2.6, drag: 3, always: true });
  if (!paintedCall(r, V, spec, x, z, dir) && CALL[spec]) CALL[spec](r, V, x, z, c, dir, ev); // (2.77.5)
  r.shake = Math.max(r.shake || 0, 0.55);
}

// what every struck enemy shows, whole strike or not: a white flash, sparks in the skill's colour, a ring on the ground
function struck(V, x, z, c, big, painted = false) {
  if (painted) { V.emit({ x, y: 1.1, z, n: big ? 8 : 5, frame: F.SPARK, color: 0xffffff, color2: c, size: 0.34, life: 0.38, speed: 10, up: 4, stretch: 3, drag: 4, always: !big }); if (!big) V.ring({ x, z, r0: 0.3, r1: 2.3, color: c, dur: 0.3, thick: 0.09 }); return; } // (2.78.0) the painted blow is the light: no white star over it
  V.emit({ x, y: 1.1, z, n: 1, frame: F.GLOW, color: c, size: big ? 1.3 : 1, size1: big ? 2.2 : 1.7, life: 0.14, alpha: 0.5, always: true });
  V.emit({ x, y: 1.1, z, n: 1, frame: F.STAR, color: 0xffffff, color2: c, size: big ? 1.3 : 1, size1: 0.3, life: 0.2, spin: 6, alpha: 0.9, always: true });
  V.emit({ x, y: 1.1, z, n: big ? 18 : 9, frame: F.SPARK, color: 0xffffff, color2: c, size: 0.4, life: 0.42, speed: 10, up: 4, stretch: 3, drag: 4, always: !big });
  V.ring({ x, z, r0: 0.3, r1: big ? 3 : 2.3, color: c, dur: 0.3, thick: 0.09 });
}

/** Each subclass's own strike on one enemy: (r, V, x, z, colour, { hx, hz: the hero, n: which wave, roots }) */
const STRIKE = {
  // Sunfall: a meteor on it
  pyromancer: (r, V, x, z, c) => V.meteor({ x, z, delay: 0.24, radius: 2.8, color: 0xff8a2a, color2: 0xff2a10, scale: 0.55 }),
  // Long Winter: ice out of the ground round it, and snow thrown up
  frostbinder: (r, V, x, z, c) => {
    V.iceSpikes({ x, z, radius: 1.6, n: 6, dur: 0.95 }); // (the frost flower, the shards and a crown of crystals: vfx.js)
  },
  // Ten Thousand Arrows: a volley out of the sky, then where it lands
  sharpshooter: (r, V, x, z, c) => {
    V.emit({ x: x + 1.2, y: 11, z: z - 0.8, n: 9, frame: F.BLADE, color: 0xfff2c8, color2: c, size: 0.7, size1: 0.6, life: 0.26, speed: 0.5, vy: -40, vx: -4.4, vz: 2.9, stretch: 6, spread: 1.1, spreadY: 2.5, spin: 0, always: true });
    V.later(0.22, () => {
      V.decal({ x, z, kind: 'crack', size: 3.2, color: c, dur: 0.9, alpha: 0.8 });
      V.emit({ x, y: 0.4, z, n: 12, frame: F.SPARK, color: 0xfff6d8, color2: c, size: 0.35, life: 0.4, speed: 7, up: 6, grav: 12, stretch: 2 });
    });
  },
  // World Gale: the wind through it, along the way the wave travels
  windrunner: (r, V, x, z, c, o) => {
    const a = Math.atan2(z - o.hz, x - o.hx), L = 4.6;
    V.wake({ x0: x - Math.cos(a) * L, z0: z - Math.sin(a) * L, x1: x + Math.cos(a) * L, z1: z + Math.sin(a) * L, y: 1.1, width: 1.5, color: 0xffffff, color2: c, dur: 0.38, draw: 0.18, style: 'gale' });
    V.emit({ x, y: 1.2, z, n: 10, frame: F.FEATHER, color: 0xffffff, color2: c, size: 0.5, life: 0.7, speed: 9, dir: a, cone: 0.5, up: 3, drag: 2 });
  },
  // Night Without Stars: two cuts crossing on it, in the dark
  assassin: (r, V, x, z, c, o) => {
    const a = 0.7 + o.n * 0.9, L = 2.6;
    for (const b of [a, a + Math.PI / 2]) V.slashLine({ x0: x - Math.cos(b) * L, z0: z - Math.sin(b) * L, x1: x + Math.cos(b) * L, z1: z + Math.sin(b) * L, y: 1.15, width: 0.75, color: 0xffffff, color2: c, dur: 0.34, draw: 0.12 });
    V.decal({ x, z, kind: 'ink', size: 3.6, color: 0x2a1840, dur: 0.9, alpha: 0.8, additive: false });
    V.emit({ x, y: 1, z, n: 8, frame: F.WISP, color: c, color2: 0x1a1030, size: 0.6, life: 0.6, speed: 3, up: 3 });
  },
  // Thousand Shadows: starglass thrown from the hero to it
  shadowdancer: (r, V, x, z, c, o) => {
    V.slashLine({ x0: o.hx, z0: o.hz, x1: x, z1: z, y: 1.2, width: 0.42, color: 0xffffff, color2: c, dur: 0.26, draw: 0.1 });
    V.emit({ x, y: 1.1, z, n: 12, frame: F.STAR, color: 0xffffff, color2: c, size: 0.5, life: 0.5, speed: 7, up: 4, drag: 3 });
  },
  // Red Horizon: a crimson cleave down on it, and the ground split
  berserker: (r, V, x, z, c, o) => {
    V.arc({ x, z, y: 1.2, dir: 0.6 + o.n * 2.1, range: 3.4, angle: 2.8, color: 0xffffff, color2: c, dur: 0.3, width: 0.6 });
    V.decal({ x, z, kind: 'crack', size: 4.4, color: c, dur: 1.2, alpha: 0.9 });
    V.emit({ x, y: 0.5, z, n: 14, frame: F.EMBER, color: 0xffd0a0, color2: c, size: 0.45, life: 0.7, speed: 6, up: 7, grav: 8 });
  },
  // Bastion Unbroken: gold light standing up out of the ground on it
  bulwark: (r, V, x, z, c) => {
    V.decal({ x, z, kind: 'sun', size: 4.4, color: c, dur: 0.9, spin: 1.2 });
    V.emit({ x, y: 0.3, z, n: 12, frame: F.GLOW, color: 0xffffff, color2: c, size: 1.1, size1: 0.4, life: 0.5, speed: 0.4, up: 15, stretch: 4, spread: 0.6, always: true });
    V.ring({ x, z, r0: 0.4, r1: 3.6, color: 0xffffff, dur: 0.34, thick: 0.2 });
  },
  // Horizon Cut: one line through it, as long as the eye goes, and blossom after
  samurai: (r, V, x, z, c, o) => {
    const t = (o.n ? -0.12 : 0.12), L = 7.5;
    V.slashLine({ x0: x - L, z0: z - L * t, x1: x + L, z1: z + L * t, y: 1.15, width: 0.5, color: 0xffffff, color2: c, dur: 0.3, draw: 0.08 });
    V.emit({ x, y: 1.2, z, n: 10, frame: F.PETAL, color: 0xffe6ee, color2: 0xffffff, size: 0.42, life: 0.9, speed: 4, up: 3, drag: 1.5, grav: 2 });
  },
  // Rootwake: the old roots up through the ground under it
  grovekeeper: (r, V, x, z, c, o) => {
    V.decal({ x, z, kind: 'crack', size: 3.8, color: 0xa8ff88, dur: 1.1, alpha: 0.8 });
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + o.n, parts = o.roots ? o.roots((i + o.n) % 5) : null;
      if (parts) V.riseFrom({ parts, x: x + Math.cos(a) * 0.8, z: z + Math.sin(a) * 0.8, h: 3.2, sink: 1.6, dir: a + Math.PI, tilt: 0.4, dur: 0.9, up: 0.1 });
    }
    V.emit({ x, y: 0.5, z, n: 12, frame: F.LEAF, color: 0xc8ffa8, color2: c, size: 0.45, life: 0.8, speed: 5, up: 6, drag: 2, grav: 5 });
  },
  whalesinger: (r, V, x, z, c) => { V.ring({ x, z, r0: 0.4, r1: 3.8, color: c, dur: 0.4, thick: 0.16 }); V.emit({ x, y: 0.3, z, n: 18, frame: F.DOT, color: 0xffffff, color2: 0x3ab0e8, size: 0.55, life: 0.8, speed: 2, up: 13, grav: 15, stretch: 2 }); },
  soulstitcher: (r, V, x, z, c, o) => { V.slashLine({ x0: o.hx, z0: o.hz, x1: x, z1: z, y: 1.2, width: 0.18, color: 0xffffff, color2: 0xe0406a, dur: 0.4, draw: 0.06 }); V.ring({ x, z, r0: 2.4, r1: 0.3, color: c, dur: 0.24, thick: 0.14 }); },
  dawnwing: (r, V, x, z, c) => { V.emit({ x, y: 0.3, z, n: 12, frame: F.GLOW, color: 0xffffff, color2: c, size: 1.2, size1: 0.4, life: 0.45, speed: 0.3, up: 18, stretch: 4, spread: 0.5, always: true }); V.emit({ x, y: 1.2, z, n: 7, frame: F.FEATHER, color: 0xffffff, color2: 0xffe090, size: 0.45, life: 0.9, speed: 4, up: 3, drag: 2, spin: 3 }); },
  // Ley Collapse: the line under it folding in on itself
  leymage: (r, V, x, z, c) => {
    V.decal({ x, z, kind: 'rune', size: 4.6, color: c, dur: 0.7, spin: -4, grow: 0.5 });
    V.ring({ x, z, r0: 3.6, r1: 0.3, color: c, dur: 0.26, thick: 0.16 });
    V.later(0.2, () => V.emit({ x, y: 1.1, z, n: 14, frame: F.RUNE, color: 0xffffff, color2: c, size: 0.5, life: 0.6, speed: 8, up: 5, drag: 3 }));
  },
  // Last Broadside: a shell from the sea on it, and its smoke
  corsair: (r, V, x, z, c) => V.meteor({ x, z, delay: 0.2, radius: 2.6, color: 0xd8e8e0, color2: c, scale: 0.42 }),
};

/** A wave of it lands: on every enemy the world named (ev.pts), nearest the hero first. */
export function fifthWave(r, V, ev, roots = null) {
  const c = ev.color || 0xffd24a, hx = ev.x ?? 0, hz = ev.z ?? 0, strike = STRIKE[ev.spec];
  const pts = (ev.pts || []).map(([x, z]) => ({ x, z, d: Math.hypot(x - hx, z - hz) })).sort((a, b) => a.d - b.d);
  const whole = Math.max(6, Math.round(WHOLE * Math.min(1, V.quality || 1)));
  // the wave itself, from the hero each time
  V.ring({ x: hx, z: hz, r0: 1, r1: 52, color: c, dur: 0.8, thick: 0.08 });
  pts.forEach((p, i) => {
    const land = () => {
      struck(V, p.x, p.z, c, i < whole, PAINTED5.has(ev.spec));
      if (i < whole) { if (PAINTED5.has(ev.spec)) paintedStrike(V, ev.spec, p.x, p.z, ev.n || 0); else if (strike) strike(r, V, p.x, p.z, c, { hx, hz, n: ev.n || 0, roots }); }
    };
    const wait = Math.min(0.4, p.d / 80); // as the wave reaches it
    if (wait > 0.02) V.later(wait, land); else land();
  });
  if (pts.length) r.shake = Math.max(r.shake || 0, ev.n === (ev.of || 1) - 1 ? 0.5 : 0.3);
}
