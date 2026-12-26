// (2.69.1) Keeping the picture moving, for Automatic graphics. Ko Ko, 26 Dec 2026: "i noticed there is a lot of lag in the game, can you try to fix this?". On his own PC
// (an RTX 3070, 2560 wide) a frame on High took about 15 of the 16.7 ms there are, so a big fight went over. The old check looked at the first six seconds of play, in
// town, and never again, and all it could do was take a whole graphics level off, which builds the land again in sight. This one goes on looking: three slow seconds take a
// step off the picture's sharpness (hardly seen, and nothing is rebuilt), and it comes back once there is room. A level goes only when the least sharp is still slow.
// Pure numbers in, one word out: test/steady.test.mjs.

export const SHARP = [1, 0.87, 0.75, 0.66];
export const STEADY = { window: 3, slow: 54, fine: 58, poor: 45, warm: 1.5, helped: 1.06, up: 20, burnt: 90, capped: 120 };

export function makeSteady() {
  const S = { at: 0, i: 0, t: 0, n: 0, warm: 3, cutFps: 0, cutFrom: 0, since: 0, noUp: 0, rest: 0, drops: 0, raised: false };
  return {
    state: S,
    get sharp() { return SHARP[S.i]; },
    reset() { Object.assign(S, { i: 0, t: 0, n: 0, warm: 3, cutFps: 0, since: 0, noUp: 0, rest: 0, drops: 0, raised: false }); },
    /** One frame of play, `dt` seconds long. `last`: already at the lowest level. Returns null, 'sharp' (the sharpness has changed) or 'level' (take a graphics level off). */
    frame(dt, last = false) {
      S.at += dt;
      if (S.rest > 0) { S.rest -= dt; return null; }
      if (S.warm > 0) { S.warm -= dt; return null; }
      S.t += dt; S.n++;
      if (S.t < STEADY.window) return null;
      const fps = S.n / S.t; S.t = S.n = 0; S.fps = fps;
      if (fps < STEADY.slow) {
        // a cut that did not help: it is not the number of pixels (a screen or a browser that shows 30 a second, a slow processor). The picture is given back, and let be for a while
        if (S.cutFps && fps < S.cutFps * STEADY.helped && fps >= 24) { const i = S.i; S.i = S.cutFrom; S.cutFps = 0; S.rest = STEADY.capped; S.warm = STEADY.warm; return i !== S.i ? 'sharp' : null; }
        if (S.raised) { S.noUp = S.at + STEADY.burnt; S.raised = false; }
        if (S.i < SHARP.length - 1) { S.cutFrom = S.i; S.i++; S.cutFps = fps; S.since = S.at; S.warm = STEADY.warm; return 'sharp'; }
        S.cutFps = 0;
        if (fps < STEADY.poor && !last && S.drops < 3) { S.drops++; S.i = 1; S.since = S.at; S.warm = 3; return 'level'; }
        return null;
      }
      S.cutFps = 0; S.raised = false;
      if (fps >= STEADY.fine && S.i > 0 && S.at - S.since > STEADY.up && S.at > S.noUp) { S.i--; S.since = S.at; S.raised = true; S.warm = STEADY.warm; return 'sharp'; }
      return null;
    },
  };
}
