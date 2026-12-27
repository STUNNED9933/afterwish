// (2.72.0) How loud a crowd of blows may be. Ko Ko, 27 December 2026: "Please make sure they are not too soft but also have regulations to make sure they don't die too loud when multiple mosters are
// killed (maple had this issue in the past, please place a cap on the sound amplitude)". Two rules, so that thirty things dying at once sound like a good hit and not like a wall:
//   1. How many: a sound that starts on top of others starts quieter, and past a handful it does not start at all (this file: numbers only, so a test can read them).
//   2. How loud: everything struck or felled goes out through one limiter of its own with a hard ceiling (audio.js hitBus). Whatever comes in, no more than the ceiling comes out.
// The slider "Hits and monsters" moves both together, so the ceiling is always the same distance above one plain hit.
export const HIT_CEILING = 0.6; // of full scale, before the slider
export const MIX = { hitGap: 0.026, hitSpan: 0.2, hitMax: 8, hitEase: 0.2, fallGap: 0.04, fallSpan: 0.35, falls: [1, 0.72, 0.54, 0.42, 0.33] };
export class HitMix {
  constructor() { this.hits = []; this.falls = []; }
  /** A blow asks to sound at `now` (seconds): how loud it may be (0: not at all). `strong`: a crit or a finisher is let in where a plain one is not. */
  hit(now, strong = false) {
    const L = this.hits; while (L.length && now - L[0] > MIX.hitSpan) L.shift();
    if (L.length && now - L[L.length - 1] < MIX.hitGap && !strong) return 0;
    if (L.length >= MIX.hitMax + (strong ? 2 : 0)) return 0;
    const g = 1 / (1 + MIX.hitEase * L.length); L.push(now); return strong ? Math.min(1, g * 1.25) : g;
  }
  /** A monster falls. */
  fall(now) {
    const L = this.falls; while (L.length && now - L[0] > MIX.fallSpan) L.shift();
    if (L.length && now - L[L.length - 1] < MIX.fallGap) return 0;
    const g = MIX.falls[L.length] || 0; if (g) L.push(now); return g;
  }
}
