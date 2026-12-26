// (2.15.2) How each subclass's collection find arrives (sim/troves.js, the 'coming' moment), drawn.
//
// Ko Ko, 20 Dec 2026: "Trophy Wall/collection animations ... different for each class, keep a list of what animations
// are need for when we make new classes including their collection spawn animation. try to find good online spawn
// animations without licensing issues". Every find used to arrive the same way (the wyrm's closing ring). Now each
// subclass summons its own: the same three beats (a circle drawn on the ground, its theme gathering, a flash as it
// comes), in its own colour and with its own matter. The circles are Kenney's Particle Pack (CC0; ASSETS.md); the rest
// is the game's own effects (vfx.js). The list of what a new class needs: docs/design/class-animations.md.
//
// The Sharpshooter's Roost keeps the wyrm's own arrival (renderer.wyrmOmen / wyrmLand).
import { F } from './vfx.js';

/** Each subclass's arrival: its colours, its circle, and what gathers in it (`gather`) and bursts as it comes (`land`). */
export const ARRIVALS = {
  berserker: { c: 0xff3a2a, c2: 0x5a0008, circle: 'stars5', gather: 'embers', land: 'cracks', word: 'a Challenger beast tears up out of cracked ground' },
  bulwark: { c: 0xffd36a, c2: 0xfff2c8, circle: 'starring', gather: 'motes', land: 'dome', word: 'a herald knight descends in a dome of gold light' },
  samurai: { c: 0xffb0c8, c2: 0xffffff, circle: 'twirl', gather: 'petals', land: 'slashes', word: 'petals whirl, and the master is there between two cuts' },
  windrunner: { c: 0xbfffe6, c2: 0x5ad0b0, circle: 'twirl2', gather: 'wind', land: 'gust', word: 'a cyclone gathers and the gust of rings is loosed' },
  grovekeeper: { c: 0x7ad65a, c2: 0x2a5a1a, circle: 'stars8', gather: 'leaves', land: 'roots', word: 'leaves spiral in and roots break the ground round the seed' },
  assassin: { c: 0x9bff4a, c2: 0x101810, circle: 'stars5', gather: 'smoke', land: 'ink', word: 'smoke pools and the mark steps out of it' },
  shadowdancer: { c: 0xb07cff, c2: 0x200838, circle: 'stars8', gather: 'falling', land: 'ink', word: 'starglass falls like sparks into a pool of shadow' },
  corsair: { c: 0xffc04a, c2: 0xff5a1a, circle: 'starring', gather: 'coins', land: 'powder', word: 'gold glints gather and a powder flash marks the spot' },
  pyromancer: { c: 0x7ab8ff, c2: 0xff7a2a, circle: 'twirl', gather: 'coldflame', land: 'kindle', word: 'a cold blue flame rises, then catches warm' },
  frostbinder: { c: 0x9fe0ff, c2: 0xeaffff, circle: 'twirl2', gather: 'snow', land: 'ice', word: 'snow spins in and ice bursts up round the blade' },
  whalesinger: { c: 0x8ae8ff, c2: 0x2a7aa8, circle: 'twirl2', gather: 'motes', land: 'dome', word: 'water gathers out of the air and something great breaks it' },
  soulstitcher: { c: 0xff8aa4, c2: 0x7a1a34, circle: 'stars5', gather: 'runes', land: 'slashes', word: 'red threads cross, pull tight, and somebody is standing in them' },
  dawnwing: { c: 0xffe08a, c2: 0xfff8e0, circle: 'starring', gather: 'motes', land: 'dome', word: 'a line of light comes down and opens like wings' },
  leymage: { c: 0xc8a4ff, c2: 0x7a4ae0, circle: 'stars8', gather: 'runes', land: 'sigil', word: 'the ley lines draw a circle and a sigil flares' },
};

/**
 * The arrival at x, z over `secs` (the moment before it comes). `V` is the renderer's Vfx; `shake` sets the camera's.
 * Returns false for a subclass with no arrival of its own (the caller draws the old ring).
 */
export function troveArrive(V, { spec, x, z, secs = 3, color = null }, shake = () => {}) {
  const A = ARRIVALS[spec];
  if (!A) return false;
  const c = A.c, rare = color != null ? color : c, R = 1.7; // (kept small: a flat circle on a slope sinks into the ground at its far side)
  // 1. the circle: a halo widening, the subclass's own circle turning on it, two swirls the other way
  V.decal({ x, z, kind: 'halo', size: R * 2.4, color: rare, dur: secs + 0.4, spin: 0.4, alpha: 0.4 });
  V.decal({ x, z, kind: A.circle, size: R * 2.2, color: c, dur: secs + 0.3, spin: 1.4, alpha: 1 });
  V.decal({ x, z, kind: 'twirl', size: R * 1.7, color: c, dur: secs, spin: -5.5, alpha: 0.7 });
  V.decal({ x, z, kind: 'twirl2', size: R * 1.3, color: A.c2, dur: secs, spin: 6.5, alpha: 0.6 });
  // 2. what gathers in it
  const gather = {
    embers: () => V.emit({ x, y: 0.3, z, n: 3, frame: F.EMBER, color: 0xffb060, color2: c, size: 0.22, life: 1, speed: 0.4, up: 3.5, spread: R }),
    motes: () => V.emit({ x, y: 5, z, n: 2, frame: F.STAR, color: 0xfff2c8, color2: c, size: 0.3, life: 1.1, speed: 0.2, up: -3, spread: R * 0.8 }),
    petals: () => V.emit({ x, y: 3.5, z, n: 2, frame: F.PETAL, color: c, color2: 0xffffff, size: 0.35, life: 1.4, speed: 2, up: -1, spread: R, swirl: 4, cx: x, cz: z, spin: 4 }),
    wind: () => V.emit({ x, y: 0.6 + Math.random() * 2.5, z, n: 2, frame: F.WISP, color: c, size: 0.6, life: 0.7, spread: R, swirl: 10, pull: 1.4, cx: x, cz: z, stretch: 1.6 }),
    leaves: () => V.emit({ x, y: 2.5, z, n: 2, frame: F.LEAF, color: c, color2: 0xd0f080, size: 0.35, life: 1.2, spread: R * 1.1, swirl: 6, pull: 1.2, cx: x, cz: z, spin: 5 }),
    smoke: () => V.emit({ x, y: 0.4, z, n: 2, frame: F.SMOKE, color: 0x3a4a34, color2: 0x101410, size: 1.2, size1: 2, life: 1.2, speed: 0.3, up: 0.8, spread: R * 0.8 }),
    falling: () => V.emit({ x: x + (Math.random() - 0.5) * 3, y: 7, z: z + (Math.random() - 0.5) * 3, n: 1, frame: F.SPARK, color: 0xffffff, color2: c, size: 0.35, life: 0.6, speed: 0.2, up: -12, stretch: 3 }),
    coins: () => V.emit({ x, y: 0.5, z, n: 2, frame: F.SPARK, color: 0xffe08a, color2: c, size: 0.25, life: 0.8, speed: 1.5, up: 3, grav: 4, spread: R * 0.8 }),
    coldflame: () => V.emit({ x, y: 0.3, z, n: 3, frame: F.FLAME, color: 0xc8e8ff, color2: c, size: 0.9, size1: 0.2, life: 0.6, speed: 0.3, up: 4, spread: 0.6 }),
    snow: () => V.emit({ x, y: 3, z, n: 3, frame: F.SNOW, color: 0xffffff, color2: c, size: 0.22, life: 1.1, spread: R, swirl: 8, pull: 1.3, cx: x, cz: z }),
    runes: () => V.emit({ x, y: 0.4, z, n: 1, frame: F.RUNE, color: c, color2: A.c2, size: 0.45, life: 1.2, speed: 0.1, up: 1.6, spread: R * 0.9 }),
  }[A.gather];
  if (gather) V.every(secs, 0.06, gather);
  // 3. as it comes: a flash on the circle, a ring racing out, and its own burst
  V.later(Math.max(0.1, secs - 0.15), () => {
    V.decal({ x, z, kind: 'flare', size: R * 2.6, color: 0xffffff, dur: 0.45, alpha: 0.95, grow: 1.3 });
    V.ring({ x, z, r0: 0.4, r1: R * 2.2, color: rare, dur: 0.45, thick: 0.14 });
    V.emit({ x, y: 1, z, n: 18, frame: F.STAR, color: 0xffffff, color2: rare, size: 0.4, life: 0.6, speed: 6, up: 2 });
    const land = {
      cracks: () => { V.impact({ x, z, radius: 3.4, color: c, color2: A.c2, kind: 'crack' }); shake(0.45); },
      dome: () => V.dome({ x, z, radius: 2.6, dur: 0.9, color: c }),
      slashes: () => { for (const a of [0.7, -0.7]) V.slash({ x0: x - Math.cos(a) * 3, z0: z - Math.sin(a) * 3, x1: x + Math.cos(a) * 3, z1: z + Math.sin(a) * 3, color: 0xffffff, color2: c, dur: 0.3 }); },
      gust: () => V.cyclone({ x, z, radius: 3, dur: 0.9, color: c }),
      roots: () => { V.decal({ x, z, kind: 'crack', size: 6, color: c, dur: 1.6 }); V.emit({ x, y: 0.6, z, n: 20, frame: F.LEAF, color: c, size: 0.35, life: 1, speed: 5, up: 3, spin: 6 }); },
      ink: () => V.inkPool({ x, z, dur: 1.2, radius: 2.2 }),
      powder: () => { V.impact({ x, z, radius: 2.4, color: c, color2: A.c2, kind: 'scorch', dust: true }); shake(0.3); },
      kindle: () => V.emit({ x, y: 0.4, z, n: 26, frame: F.FLAME, color: 0xffd060, color2: A.c2, size: 1.1, size1: 0.2, life: 0.7, speed: 2, up: 6 }),
      ice: () => V.iceSpikes({ x, z, radius: 2.6, n: 9, dur: 1.2 }),
      sigil: () => { V.decal({ x, z, kind: 'sigil', size: 5, color: c, dur: 1, spin: -4 }); V.decal({ x, z, kind: 'starring', size: 4, color: 0xffffff, dur: 0.7, spin: 3 }); },
    }[A.land];
    if (land) land();
  });
  return true;
}
