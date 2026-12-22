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

const WHOLE = 16; // enemies given the whole strike each wave (the nearest); the rest: a flash, sparks and a ring

/** The skill is called: at the hero. */
export function fifthCall(r, V, ev, at) {
  const c0 = ev.color || 0xffd24a, x = at.x, z = at.z;
  // (light spread over a wide area is the skill's colour made deeper: a pale colour spread wide reads as white)
  const c = ((((c0 >> 16) & 255) * 0.72) << 16) | ((((c0 >> 8) & 255) * 0.78) << 8) | ((c0 & 255) * 0.9);
  V.decal({ x, z, kind: 'rune', size: 13, color: c, dur: 1.7, spin: 1.4, grow: 1.25 });
  V.decal({ x, z, kind: 'starring', size: 8, color: c, dur: 1.1, spin: -2.2, alpha: 0.6 });
  V.disc({ x, z, r0: 1, r1: 8, color: c, dur: 0.5, alpha: 0.22 });
  V.ring({ x, z, r0: 0.6, r1: 12, color: c, dur: 0.45, thick: 0.12 });
  V.ring({ x, z, r0: 2, r1: 64, color: c, dur: 1.15, thick: 0.1 }); // the wave that crosses the field
  // the column: light climbing out of the circle
  V.emit({ x, y: 0.4, z, n: 12, frame: F.GLOW, color: c, size: 0.9, size1: 0.3, life: 0.7, speed: 0.5, up: 22, stretch: 5, spread: 0.4, alpha: 0.45, always: true });
  V.emit({ x, y: 1.4, z, n: 60, frame: F.SPARK, color: 0xffffff, color2: c, size: 0.45, life: 0.8, speed: 13, up: 7, stretch: 2.6, drag: 3, always: true });
  V.emit({ x, y: 1.2, z, n: 1, frame: F.GLOW, color: c, size: 3, size1: 6, life: 0.2, alpha: 0.5, always: true }); // (in its own colour: never a white-out)
  r.shake = Math.max(r.shake || 0, 0.55);
}

// what every struck enemy shows, whole strike or not: a white flash, sparks in the skill's colour, a ring on the ground
function struck(V, x, z, c, big) {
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
      struck(V, p.x, p.z, c, i < whole);
      if (i < whole && strike) strike(r, V, p.x, p.z, c, { hx, hz, n: ev.n || 0, roots });
    };
    const wait = Math.min(0.4, p.d / 80); // as the wave reaches it
    if (wait > 0.02) V.later(wait, land); else land();
  });
  if (pts.length) r.shake = Math.max(r.shake || 0, ev.n === (ev.of || 1) - 1 ? 0.5 : 0.3);
}
