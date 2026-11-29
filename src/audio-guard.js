// (1.4.3) A ceiling on everything the game plays: the sound effects, both worlds, and the music all go out through
// one guard per audio context: a soft clipper. Whatever comes in, what comes out never goes past CEILING. (No
// compressor here: the browser's adds its own make-up gain, which made quiet sounds louder.) Quiet sounds pass untouched (the
// curve is straight near zero); only a pile of them at once (a boss's spoils picked up, a dozen deaths together)
// meets the ceiling, and is rounded off rather than blasting.

export const CEILING = 0.5; // of full scale (about -6 dB)

/** The node to connect a game's output to, instead of ctx.destination (made once per context). */
export function guardOf(ctx) {
  if (!ctx) return null;
  if (ctx.__guard) return ctx.__guard;
  try {
    const pre = ctx.createGain();
    pre.gain.value = 0.5; // inputs up to 2 fall inside the shaper's range (it holds its end value past it)
    const clip = ctx.createWaveShaper();
    const n = 2048, curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i / (n - 1)) * 2 - 1; // -1..1 here is -2..2 coming in
      curve[i] = CEILING * Math.tanh((2 * x) / CEILING);
    }
    clip.curve = curve;
    clip.oversample = '2x';
    pre.connect(clip).connect(ctx.destination);
    ctx.__guard = pre;
  } catch {
    ctx.__guard = ctx.destination; // (a browser without these: as before)
  }
  return ctx.__guard;
}
