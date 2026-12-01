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
    ctx.__clip = clip;
  } catch {
    ctx.__guard = ctx.destination; // (a browser without these: as before)
  }
  return ctx.__guard;
}

/** (1.9.39) Call fn(newGuard) whenever the guard is rebuilt (resetGuard): reconnect your output to it. */
export function onGuardReset(ctx, fn) {
  if (ctx) (ctx.__guardFns = ctx.__guardFns || []).push(fn);
}

/**
 * (1.9.39) Build the guard afresh and hand everyone the new one. Web Audio has a failure where one bad value (NaN)
 * reaching a node with memory (a compressor, a filter, the clipper's oversampling) leaves it silent for good: every
 * sound in the game goes quiet until the page is reloaded. Swapping the nodes out brings it back.
 */
export function resetGuard(ctx) {
  if (!ctx) return null;
  for (const n of [ctx.__guard, ctx.__clip]) try { n && n !== ctx.destination && n.disconnect(); } catch {}
  ctx.__guard = null;
  ctx.__clip = null;
  const g = guardOf(ctx);
  for (const fn of ctx.__guardFns || []) try { fn(g); } catch {}
  return g;
}

/** (1.9.39) A listener on what goes into the guard: true if anything coming through is not a number (NaN). */
export function guardPoisoned(ctx) {
  if (!ctx || !ctx.__guard || ctx.__guard === ctx.destination) return false;
  try {
    if (!ctx.__tap) {
      ctx.__tap = ctx.createAnalyser();
      ctx.__tap.fftSize = 512;
      ctx.__tapBuf = new Float32Array(512);
    }
    if (ctx.__tapOn !== ctx.__guard) {
      ctx.__guard.connect(ctx.__tap);
      ctx.__tapOn = ctx.__guard;
    }
    ctx.__tap.getFloatTimeDomainData(ctx.__tapBuf);
    for (let i = 0; i < ctx.__tapBuf.length; i += 4) if (!Number.isFinite(ctx.__tapBuf[i])) return true;
  } catch {}
  return false;
}
