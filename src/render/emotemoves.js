// The emotes, acted with the whole body (fullbody.js), posed on each hero's own skeleton as they are first played (rigged.js): nothing
// to download, and every body stands on its own feet. Until now an emote moved the arms and the head over legs that stood still.
// Every one loops without a seam: it is written in turns and beats that come round together. `from`: where the loop comes back to, for one that
// begins with something (kneeling down). Distances in heights of the model, [forward, up, right]; + yaw and twist turn to the left, + roll and bend
// lean to the right.
import { UP, FWD } from './bodypose.js';
import { pose, track } from './fullbody.js';

const TAU = Math.PI * 2;
const sin = (x) => Math.sin(TAU * x), cos = (x) => Math.cos(TAU * x);
const sm = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const mix = (a, b, k) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * k) : a + (b - a) * k);
/** From -1 to 1 and back over two beats, quick to arrive and settling there: a step taken on the beat. */
const step = (b) => { const u = ((b % 2) + 2) % 2, k = sm(Math.min(1, (u % 1) / 0.55)); return u < 1 ? -1 + 2 * k : 1 - 2 * k; };
/** Up to 1 at the start of [a, b], held, and down again at its end, each over e. */
const held = (x, a, b, e) => sm((x - a) / e) * sm((b - x) / e);
/** A bump of 1 in the middle of [a, b]. */
const bump = (x, a, b) => (x <= a || x >= b ? 0 : Math.sin(((x - a) / (b - a)) * Math.PI));

/** The weight coming down on each beat: 1 as it lands, gone by half way, and sinking again just before the next. */
const down = (b) => { const u = ((b % 1) + 1) % 1; return u < 0.62 ? 1 - sm(u / 0.62) : sm((u - 0.72) / 0.28); };

const HIP_L = [0.03, 0.585, -0.115], HIP_R = [0.03, 0.585, 0.115];

/** On a mount (render/mounts.js; not an emote): the seat, the thighs out round the barrel of it and down its sides, the hands low on its neck. `k`: 0 standing, 1 at the gallop. */
const SEAT = { lf: [0.06, -0.25, 0.19], rf: [0.06, 0.25, 0.19], lh: [0.2, 0.62, -0.055], rh: [0.2, 0.62, 0.055], lean: -5, pitch: -4, knee: 58 };
const seat = (P, t, k, T) => {
  const u = t / T, up = k ? 0.022 * sin(u) : 0.004 * sin(u), f = k ? 0.012 * cos(u) : 0, x = k ? 0 : 0.06, hf = (k ? 0.27 : 0.2) + f, hu = (k ? 0.63 : 0.62) + up * 0.5;
  pose(P, t, {
    hip: [f, up, 0], pitch: k ? -16 : SEAT.pitch, lean: k ? -16 + 5 * sin(u + 0.2) : SEAT.lean + 1.2 * sin(u), face: 1, look: k ? 2 : -3,
    lf: [x, -0.25, 0.19], rf: [x, 0.25, 0.19], lfYaw: 16, rfYaw: 16, lfHeel: k ? 6 : -8, rfHeel: k ? 6 : -8, kneeL: SEAT.knee, kneeR: SEAT.knee,
    lh: [hf, hu, -0.055], rh: [hf, hu, 0.055], lElbow: [-0.4, -0.5, -0.55], rElbow: [-0.4, -0.5, 0.55],
  });
};
/**
 * Climbing on, from the beast's left (u 0..1): turned to its side with both hands on the saddle, the left foot up into the stirrup, a push off the right, which goes back and over it, and down
 * into the seat. Where the body itself has got to (its feet's place, in heights of the hero: to the right, and up) is `climbAt`: the stirrup and the saddle stay where they are and the body goes
 * past them, so the foot and the hands do not slide. Getting off is the same, the other way round.
 */
export const CLIMB = { side: 0.47, up: 0.3 };
export const climbAt = (u) => ({ side: CLIMB.side * track([[0, 0], [0.3, 0.1], [0.62, 0.62], [0.86, 1], [1, 1]], u), up: CLIMB.up * track([[0, 0], [0.26, 0.04], [0.6, 1.02], [0.78, 1.22], [1, 1]], u) });
const climb = (P, t, u, call = 0) => {
  const g = (...k) => track(k, u), A = climbAt(u), at = ([f, r, y]) => [f, r - A.side, y - A.up], turn = g([0, 1], [0.5, 0.92], [0.92, 0.06], [1, 0]), mix3 = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const stirrup = [SEAT.lf[0], CLIMB.side + SEAT.lf[1], CLIMB.up + SEAT.lf[2]], ground = [0.08, 0.02, 0], up1 = g([0, 0], [0.26, 1], [1, 1]);
  const lift = Math.sin(Math.PI * Math.min(1, up1)) * 0.05, L = mix3(ground, stirrup, up1); L[0] += 0.03 * Math.sin(Math.PI * up1); L[2] += lift;
  // the right foot: on the ground till the push, then straight back, high over its rump, and down the far side
  const R = u < 0.42 ? at([-0.08, 0.0, g([0, 0], [0.34, 0], [0.42, 0.06])]) : [g([0.42, -0.1], [0.62, -0.42], [0.76, -0.34], [0.92, -0.02], [1, SEAT.rf[0]]), g([0.42, -0.1], [0.62, 0.0], [0.76, 0.22], [0.92, 0.29], [1, SEAT.rf[1]]), g([0.42, 0.0], [0.62, 0.36], [0.76, 0.5], [0.92, 0.3], [1, SEAT.rf[2]])];
  const horn = (r) => mix3(at([0.16 + r * 0.1, CLIMB.side - 0.04, 0.86]), [SEAT.lh[0], r * 0.055, SEAT.lh[1]], g([0, 0], [0.7, 0], [0.96, 1], [1, 1]));
  const lh = call > 0 ? mix3(horn(1), [0.05, 0.14, 0.86], call) : horn(1), rh = horn(-1);
  pose(P, t, {
    hip: [0, 0, 0], yaw: -78 * turn, pitch: g([0, 0], [0.3, -6], [0.6, -26], [0.8, -20], [1, SEAT.pitch]), lean: g([0, -4], [0.3, -14], [0.62, -12], [1, SEAT.lean]), roll: g([0, 0], [0.6, -6], [0.78, -10], [1, 0]),
    face: g([0, 0.75], [0.7, 0.9], [1, 1]), look: g([0, 0], [0.4, 10], [0.7, -4], [1, -3]),
    lf: at(L), rf: R, lfYaw: g([0, -70], [0.6, -50], [1, 16]), rfYaw: g([0, 74], [0.45, 70], [0.9, 20], [1, 16]), lfHeel: g([0, 0], [0.3, -6], [1, -8]), rfHeel: g([0, 0], [0.34, 6], [0.46, 48], [0.7, 40], [1, -8]),
    kneeL: g([0, 0], [0.3, 40], [1, SEAT.knee]), kneeR: g([0, 0], [0.5, 10], [1, SEAT.knee]),
    lh, rh, lElbow: [-0.4, -0.5, -0.55], rElbow: [-0.4, -0.5, 0.55],
  });
};
const COME = 0.55, UP_FOR = 0.95, DOWN_FOR = 0.6; // (sim/mounts.js RIDE)

export const EMOTE_MOVES = {
  ride: { duration: 3, pose: (P, t) => seat(P, t, 0, 3) },
  gallop: { duration: 0.5, pose: (P, t) => seat(P, t, 1, 0.5) },
  mountup: { duration: 1.7, from: 1.6, pose: (P, t) => climb(P, t, Math.max(0, Math.min(1, (t - COME) / UP_FOR)), t < COME ? held(t, 0.02, 0.42, 0.14) : 0) },
  mountdown: { duration: 0.8, from: 0.7, pose: (P, t) => climb(P, t, 1 - Math.min(1, t / DOWN_FOR)) },
  // Getting up (2.27; not emotes: rigged.js plays them once as a hero is raised). It was the fall run backwards, which no body does: these put
  // hands to the ground, bring a foot under and stand on it. Each starts from about where that fall leaves him and takes 1.05 s.
  // From his front: pushed up off the ground, a foot swung through under him, up from the knee.
  rise_front: {
    duration: 1.2,
    pose(P, t) {
      const g = (...k) => track(k, t);
      pose(P, t, {
        hip: [g([0, 0.14], [0.26, 0.05], [0.5, -0.06], [0.78, -0.03], [1.05, 0]), g([0, -0.43], [0.26, -0.25], [0.5, -0.235], [0.8, -0.08], [1.05, -0.005]), g([0, 0], [0.5, 0.015], [1.05, 0])],
        pitch: g([0, -86], [0.26, -64], [0.5, -34], [0.8, -14], [1.05, 0]), lean: g([0, 8], [0.26, 10], [0.5, -10], [0.8, -12], [1.05, -2]), twist: g([0, 0], [0.45, -10], [0.8, 4], [1.05, 0]),
        face: g([0, 0.2], [0.3, 0.6], [0.8, 0.9]), look: g([0, -20], [0.5, -6], [1.05, 0]),
        lf: [g([0, -0.42], [0.2, -0.36], [0.44, 0.13], [1.2, 0.11]), g([0, -0.07], [0.44, -0.08], [1.2, -0.07]), g([0, 0.02], [0.2, 0.02], [0.33, 0.07], [0.44, 0])],
        rf: [g([0, -0.42], [0.3, -0.37], [0.6, -0.31], [0.86, -0.2], [1.2, -0.12]), 0.075, g([0, 0.02], [0.62, 0], [0.75, 0.025], [0.86, 0])],
        lfHeel: g([0, 70], [0.3, 50], [0.44, 0]), rfHeel: g([0, 74], [0.62, 66], [0.86, 30], [1.1, 8]), kneeL: 14, kneeR: 8, lfYaw: 14, rfYaw: 18,
        lh: [g([0, 0.34], [0.3, 0.3], [0.5, 0.25], [0.8, 0.2], [1.05, 0.1]), g([0, 0.03], [0.32, 0.03], [0.52, 0.3], [0.8, 0.42], [1.05, 0.45]), g([0, -0.24], [0.3, -0.17], [0.52, -0.1], [1.05, -0.19])],
        rh: [g([0, 0.34], [0.4, 0.29], [0.62, 0.22], [1.05, 0.08]), g([0, 0.03], [0.42, 0.03], [0.68, 0.3], [1.05, 0.45]), g([0, 0.24], [0.4, 0.17], [1.05, 0.19])],
        lElbow: [-0.6, 0.2, -0.8], rElbow: [-0.6, 0.2, 0.8],
      });
    },
  },
  // From his back: sat up on one hand, the feet drawn in under him, and up off that hand.
  rise_back: {
    duration: 1.2,
    pose(P, t) {
      const g = (...k) => track(k, t);
      pose(P, t, {
        hip: [g([0, -0.31], [0.3, -0.27], [0.52, -0.13], [0.8, -0.03], [1.05, 0]), g([0, -0.47], [0.3, -0.42], [0.52, -0.31], [0.8, -0.1], [1.05, -0.005]), g([0, 0], [0.35, 0.03], [0.6, 0.02], [1.05, 0])],
        pitch: g([0, 86], [0.14, 72], [0.32, 22], [0.52, -14], [0.8, -14], [1.05, 0]), lean: g([0, 0], [0.14, -18], [0.34, -22], [0.6, -22], [0.85, -12], [1.05, -2]), twist: g([0, 0], [0.32, -16], [0.6, -8], [1.05, 0]), roll: g([0, 0], [0.32, 6], [0.6, 3], [0.9, 0]),
        face: g([0, 0.2], [0.3, 0.7], [0.8, 0.9]), look: g([0, 10], [0.4, -8], [1.05, 0]),
        lf: [g([0, 0.27], [0.18, 0.24], [0.38, 0.13], [1.2, 0.11]), g([0, -0.14], [0.38, -0.085], [1.2, -0.07]), g([0, 0.01], [0.26, 0.035], [0.38, 0])],
        rf: [g([0, 0.27], [0.24, 0.2], [0.5, -0.03], [0.86, -0.1], [1.2, -0.12]), g([0, 0.13], [0.5, 0.08]), g([0, 0.01], [0.36, 0.045], [0.5, 0])],
        lfHeel: 0, rfHeel: g([0, 0], [0.36, 10], [0.5, 42], [0.86, 24], [1.1, 8]), kneeL: g([0, 20], [0.4, 14]), kneeR: g([0, 30], [0.5, 20]), lfYaw: 14, rfYaw: 18,
        lh: [g([0, -0.52], [0.16, -0.2], [0.36, 0.1], [0.6, 0.2], [0.85, 0.17], [1.05, 0.1]), g([0, 0.04], [0.16, 0.3], [0.36, 0.36], [0.6, 0.34], [1.05, 0.45]), g([0, -0.24], [0.36, -0.13], [1.05, -0.19])],
        rh: [g([0, -0.6], [0.16, -0.5], [0.3, -0.46], [0.56, -0.42], [0.76, -0.12], [1.05, 0.06]), g([0, 0.04], [0.16, 0.03], [0.54, 0.03], [0.76, 0.32], [1.05, 0.45]), g([0, 0.25], [0.3, 0.2], [0.56, 0.19], [1.05, 0.19])],
        lElbow: [-0.6, 0, -0.8], rElbow: [-0.7, 0.2, 0.7],
      });
    },
  },
  // (2.66.0) Ko Ko: "the dances and model movement emotes could be much better, especially the clapping ... Currently the dances look too stiff". They were a squat that never changed with the
  // arms going round over it. A dance is in the legs: the weight drops ON the beat and the knees straighten between, the hips get there first and everything above comes after (`loose`:
  // rigged.js lets the chest, the head, the forearms and the hands follow a few hundredths of a second behind), and a foot with no weight on it is off its heel.
  // Dance one: step, touch and clap; low for four beats, over the head for four.
  dance: {
    duration: 4.0, loose: 1, // eight beats, 120 a minute
    pose(P, t) {
      const b = t / 0.5, w = step(b + 1), hi = sm((((b + 0.6) % 8) - 4) / 0.7) * (1 - sm((((b + 0.6) % 8) - 7.4) / 0.6)), D = down(b), onL = Math.floor(b + 1) % 2 === 1;
      const free = bump(b % 1, 0.0, 0.62), d = Math.abs((b % 2) - 1), o = sm(d / 0.72), lIn = sm((w + 1) / 2), rIn = 1 - lIn;
      const arm = (s) => mix([mix(0.165, 0.10, o), mix(0.675, 0.60, o) + 0.02 * D, s * mix(0.014, 0.27, o)], [mix(0.05, 0.02, o), mix(1.02, 0.93, o), s * mix(0.014, 0.30, o)], hi);
      pose(P, t, {
        hip: [0.005, 0, 0.098 * w], tall: 0.988 - 0.045 * D, yaw: 9 * w, roll: 6.5 * w, twist: -13 * w, bend: -13 * w + 4 * w * hi, lean: -4 * D + 3 + 5 * hi,
        face: 0.65, look: -2 + 11 * hi - 5 * D,
        lf: [0.01 + 0.045 * lIn, mix(-0.125, 0.045, lIn), onL ? 0.05 * free : 0], rf: [0.01 + 0.045 * rIn, mix(0.125, -0.045, rIn), onL ? 0 : 0.05 * free], lfYaw: 14, rfYaw: 14, lfHeel: 42 * lIn, rfHeel: 42 * rIn, kneeL: -6 * lIn, kneeR: -6 * rIn,
        lh: arm(-1), rh: arm(1), lElbow: [-0.45, -0.75 + 0.5 * hi, -0.75], rElbow: [-0.45, -0.75 + 0.5 * hi, 0.75],
        palmL: { fingers: mix([0.6, 0.75, 0.15 - 0.6 * o], [0.1, 1, 0.1 - 0.5 * o], hi), palm: [0.25 * o, 0.1, 1], w: 0.9 }, palmR: { fingers: mix([0.6, 0.75, -0.15 + 0.6 * o], [0.1, 1, -0.1 + 0.5 * o], hi), palm: [0.25 * o, 0.1, -1], w: 0.9 },
      });
    },
  },
  // Dance two: the hip thrown out, the far arm shot up over it and swept down across, four times; a turn on one heel, arms wrapped; landed wide, both arms flung open; and shaken out.
  dance2: {
    duration: 4.0, loose: 0.9,
    pose(P, t) {
      const b = t / 0.5, u = b < 4 ? 1 - sm((b - 3.6) / 0.5) : sm((b - 7.4) / 0.6), hit = (x) => sm(Math.min(1, (x % 1) / 0.38)); // u: the pointing
      const n = Math.floor(b), up = n % 2 === 0, k = up ? hit(b) : 1 - hit(b), D = down(b), turn = sm((b - 4.0) / 1.7), wrap = bump(b, 3.75, 5.9), land = sm((b - 5.7) / 0.35) * (1 - sm((b - 7.0) / 0.8)), drop = bump(b, 5.6, 6.5);
      const side = 1, hipOut = -side * (0.075 * k - 0.05 * (1 - k)) * u, w = hipOut / 0.075;
      const point_ = mix([0.20, 0.44, -0.10], [0.05, 1.06, 0.33], k), rest = [0.045, 0.555, -0.135];
      const open = (s) => [0.06, 0.88 + 0.03 * sin(b), s * 0.42], tuck = (s) => [0.13, s > 0 ? 0.69 : 0.63, -s * 0.03], easy = (s) => [0.13, 0.60, s * 0.18];
      const rh = mix(mix(mix(easy(1), point_, u), tuck(1), sm(wrap * 1.8)), open(1), land), lh = mix(mix(mix(easy(-1), rest, u), tuck(-1), sm(wrap * 1.8)), open(-1), land);
      pose(P, t, {
        hip: [0.0, 0, hipOut], tall: 0.988 - 0.035 * D * (1 - land) - 0.13 * drop - 0.02 * land, roll: 9 * w * u, yaw: -10 * k * u + 6 * (1 - k) * u, twist: 24 * (k - 0.45) * -1 * u, bend: -15 * w * u, lean: 2 + 7 * k * u - 9 * drop + 7 * land, spin: 360 * turn,
        face: 0.75 * (1 - wrap), look: -4 + 15 * k * u + 9 * land,
        lf: [0.02, mix(-0.10, -0.165, land) + 0.055 * wrap, 0.03 * bump(b, 5.2, 5.75)], rf: [0.045 - 0.02 * land, mix(0.115, 0.165, land) - 0.07 * wrap, 0.05 * wrap + 0.025 * bump(b, 5.3, 5.8)],
        lfYaw: 20, rfYaw: 26, lfHeel: 14 * (1 - k) * u + 16 * wrap, rfHeel: 40 * k * u + 24 * wrap, kneeL: 2, kneeR: 4 - 24 * k * u,
        lh, rh, lElbow: mix([-0.7, 0.05, -0.8], [-0.3, -0.3, -0.9], 1 - u), rElbow: [-0.25, mix(-0.6, 0.0, k * u), 0.9],
        palmR: { fingers: mix([0.5, 0.2, 0.5], mix([0.7, -0.6, -0.4], [0.05, 0.9, 0.42], k), u), palm: [0.9, 0.1, -0.2], w: 0.75 * u + 0.4 * land },
      });
    },
  },
  // Dance three: loose and low. Rocking from foot to foot with the fists going like a slow bag, the head in it; then both arms up, and the whole of him swaying under them.
  dance3: {
    duration: 5.216, loose: 1.25, // eight beats, 92 a minute
    pose(P, t) {
      const b = t / 0.652, s2 = sin(b / 2), w = Math.sign(s2) * Math.abs(s2) ** 0.7, D = down(b), hi = sm((b - 3.7) / 0.6) * (1 - sm((b - 7.5) / 0.5)), p = sin(b / 2 + 0.12), r = 0.5 + 0.5 * cos(b);
      const fist = (s) => [0.175 + 0.075 * s * p, 0.665 + 0.05 * r * (s * p > 0 ? 1 : 0.2) - 0.03 * D, s * (0.115 + 0.02 * r)], over = (s) => [0.055 + 0.02 * cos(b), 1.03 - 0.035 * D + 0.035 * s * w, s * 0.15 + 0.17 * w];
      pose(P, t, {
        hip: [0.012 * cos(b), 0, 0.095 * w], tall: 0.985 - 0.05 * D - 0.02 * (1 - hi), roll: 8 * w, yaw: 10 * w * (1 - hi), twist: 22 * p * (1 - hi) + 4 * w * hi, bend: -8 * w * (1 - hi) + 15 * w * hi, lean: -6 * (1 - hi) - 3 * D + 5 * hi,
        face: 0.6, look: -5 - 8 * D * (1 - hi) + 12 * hi, lf: [0.03, -0.125, 0], rf: [-0.01, 0.125, 0], lfYaw: 20, rfYaw: 22, lfHeel: 38 * sm(w * 1.2), rfHeel: 38 * sm(-w * 1.2), kneeL: 2 - 16 * sm(w), kneeR: 2 - 16 * sm(-w),
        lh: mix(fist(-1), over(-1), hi), rh: mix(fist(1), over(1), hi), lElbow: mix([-0.6, -0.55, -0.7], [-0.1, 0.2, -1], hi), rElbow: mix([-0.6, -0.55, 0.7], [-0.1, 0.2, 1], hi),
      });
    },
  },
  // A wave: up on the near leg with the hip out, the arm high and the forearm swinging from the elbow, the whole side of him going with it; the other hand
  // on the hip.
  wave: {
    duration: 2.4, loose: 0.8,
    pose(P, t) {
      const s = sin(t / 0.6), slow = sin(t / 2.4), y = 0.945 - 0.03 * s * s;
      pose(P, t, {
        hip: [0, 0, -0.05 + 0.010 * s], tall: 0.982 + 0.006 * cos(t / 0.6 * 2), roll: -6, yaw: 6, twist: 4 + 3 * s, bend: -8 + 3 * s, lean: 3, look: 4, face: 0.9 - 0.05 * slow,
        lf: [0, -0.05, 0], rf: [0.05, 0.1, 0], rfYaw: 26, rfHeel: 16, kneeR: 14,
        rh: [0.11, y, 0.215 + 0.105 * s], rElbow: [-0.05, -0.75, 0.7], palmR: { fingers: [0.02, 0.9, 0.55 * s], palm: [1, 0, 0], w: 0.95 },
        lh: HIP_L, lElbow: [-0.45, 0, -0.9],
      });
    },
  },
  // A bow: one foot drawn back, a hand swept out and in to the breast, the other arm out behind; down, and held there breathing.
  bow: {
    duration: 4.4, loose: 0.6, from: 1.4,
    pose(P, t) {
      const k = sm((t - 0.3) / 0.75), out = bump(t, 0, 0.8), br = 0.5 - 0.5 * cos((t - 1.4) / 3), rise = t > 1.4 ? br : 0;
      const T = Math.min(t, 1.2);
      pose(P, t, {
        hip: [-0.05 * k, 0, 0], tall: 0.988 - 0.035 * k, yaw: -10 * k, lean: 4 * out - 56 * k + 3 * rise, pitch: -9 * k, look: mix(-4, -46, k), face: 1,
        lf: [0.07 * k, -0.05, 0], rf: [track([[0, 0], [0.2, 0], [0.55, -0.16], [1.2, -0.16]], T), 0.07, 0.035 * bump(t, 0.2, 0.56)], rfYaw: 30, rfHeel: 34 * k, kneeR: 10,
        rh: track([[0, [0.05, 0.5, 0.2]], [0.32, [0.2, 0.74, 0.36]], [0.62, [0.26, 0.7, 0.1]], [1.05, [0.24, 0.56, -0.02]], [1.2, [0.24, 0.555, -0.02]]], T), rElbow: [0.3, -0.5, 0.8],
        palmR: { fingers: track([[0, [0, -1, 0.2]], [0.32, [0.6, 0, 0.8]], [0.8, [0, 0.2, -1]], [1.2, [0, 0.1, -1]]], T), palm: track([[0, [0, 0, -1]], [0.32, [0, 1, 0]], [0.8, [-1, 0, 0]], [1.2, [-1, 0.2, 0]]], T), w: 0.85 },
        lh: track([[0, [0.04, 0.46, -0.2]], [0.4, [-0.04, 0.55, -0.33]], [1.05, [-0.2, 0.66, -0.34]], [1.2, [-0.2, 0.665, -0.34]]], T), lElbow: [-0.6, 0, -0.6],
      });
    },
  },
  // Yes: a fist pumped down beside the hip with a dip of the knees, nodding with it, twice; then the hand held out, sure.
  nod: {
    duration: 2.4, loose: 0.8,
    pose(P, t) {
      const b = t / 0.4, p = b < 4 ? held(b % 2, 0.2, 1.75, 0.6) : 0, nod = bump(b % 2, 0.3, 1.5), hold = held(b, 3.7, 6.0, 0.7);
      pose(P, t, {
        hip: [0.01, 0, 0.02], tall: 0.988 - 0.05 * p, twist: -8 * p + 6 * hold, lean: -3 - 7 * p + 3 * hold, look: 2 - 20 * nod, yaw: -4, bend: 3 * p,
        lf: [0.05, -0.075, 0], rf: [-0.04, 0.08, 0], rfYaw: 26, kneeL: 6, kneeR: 8, rfHeel: 8 * p,
        rh: mix(mix([0.2, 0.76, 0.17], [0.13, 0.57, 0.19], p), [0.29, 0.74, 0.12], hold), rElbow: [-0.6, -0.5, 0.5], palmR: { fingers: mix([0.4, 0.9, 0], [0.95, 0.25, -0.3], Math.max(p, hold)), palm: [0, 0, -1], w: 0.85 },
        lh: HIP_L, lElbow: [-0.45, 0, -0.9],
      });
    },
  },
  // No: a step back, both palms up and crossing in front, twice, the head and shoulders shaking against them.
  no: {
    duration: 2.4, loose: 0.7,
    pose(P, t) {
      const s = sin(t / 0.8), c = 0.5 - 0.5 * cos(t / 0.8), sh = sin(t / 0.6);
      pose(P, t, {
        hip: [-0.05, 0, 0.012 * sh], tall: 0.975 - 0.012 * c, lean: 7, twist: 7 * sh, yaw: -3 * sh, roll: 2 * sh, face: 0, look: 0,
        lf: [0.07, -0.07, 0], rf: [-0.12, 0.08, 0], rfYaw: 34, lfHeel: 0, kneeL: 4,
        lh: [0.25, 0.71 + 0.02 * s, mix(-0.19, 0.055, c)], rh: [0.28, 0.75 - 0.02 * s, mix(0.19, -0.055, c)], lElbow: [-0.2, -0.7, -0.7], rElbow: [-0.2, -0.7, 0.7],
        palmL: { fingers: [0.1, 0.95, 0.25 * c], palm: [1, 0, 0], w: 0.9 }, palmR: { fingers: [0.1, 0.95, -0.25 * c], palm: [1, 0, 0], w: 0.9 },
      });
      P.rot('NeckTwist01', P.axis('NeckTwist01', UP), 12 * sin(t / 0.6 - 0.1)).rot('Head', P.axis('Head', UP), 18 * sin(t / 0.6 - 0.12));
    },
  },
  // A laugh. Him: thrown back with his hands on his belly, shoulders going, then folded over it slapping his thigh. Her: a hand to her mouth, turned away
  // over one hip and shaking, a little stamp, and back.
  laugh: {
    duration: 4.8, loose: 0.4,
    pose(P, t, female) {
      const sh = (0.5 + 0.5 * sin(t / 0.4)) * (0.6 + 0.4 * sin(t / 4.8 * 2)), c = t / 4.8;
      if (female) {
        const over = held(c, 0.4, 0.98, 0.16), stamp = bump(c, 0.55, 0.62);
        return void pose(P, t, {
          hip: [-0.01 * over, 0, 0.05], tall: 0.985 - 0.035 * over - 0.008 * sh, roll: 6, yaw: -14 - 6 * over, twist: -12 - 8 * over, lean: 4 - 26 * over + 3 * sh, bend: 6, look: 6 - 22 * over + 4 * sh, face: 0.6,
          lf: [0.05, -0.09, 0.05 * stamp], lfYaw: 20, lfHeel: 14, rf: [0, 0.05, 0], kneeL: 0,
          arms: (P) => { const S = P.pos('R_Upperarm'), m = P.at('Head', [0.125, 0.0, 0.055]); P.reach('R', m, S.clone().addScaledVector(UP, -0.9 * P.H).addScaledVector(P.axis('Spine02', FWD), 0.1 * P.H)); }, palmR: { fingers: [0.05, 0.72, -0.69], palm: [-1, 0, 0.1], w: 0.95 }, lh: [0.14, 0.6, 0.02], lElbow: [0.1, -0.5, -0.9],
        });
      }
      const back = held(c < 0.6 ? c : c - 1, -0.04, 0.5, 0.12), over = held(c, 0.42, 0.98, 0.13), slap = over * Math.max(0, sin(t / 0.6));
      return void pose(P, t, {
        hip: [0.03 * back - 0.05 * over, 0, 0], tall: 0.98 - 0.06 * over - 0.01 * sh, lean: 19 * back - 42 * over + 5 * sh, look: 24 * back - 30 * over + 5 * sh, twist: -8 * over + 2 * sh, bend: 5 * over,
        lf: [0.02, -0.11, 0], rf: [0, 0.11, 0], lfYaw: 20, rfYaw: 20, kneeL: 12, kneeR: 12, lfHeel: 8 * back,
        lh: [0.13, 0.6 - 0.05 * over, -0.06], rh: mix([0.135, 0.575, 0.06], [0.17, 0.44 + 0.11 * slap, 0.13], over), lElbow: [-0.3, -0.2, -0.95], rElbow: [-0.3, 0, 0.95],
        palmL: { fingers: [0.1, -0.1, 1], palm: [-1, 0, 0], w: 0.8 }, palmR: { fingers: mix([0.1, -0.1, -1], [0.9, -0.3, -0.2], over), palm: mix([-1, 0, 0], [0, -1, 0], over), w: 0.8 },
      });
    },
  },
  // Clapping: in front of the breastbone, the right hand coming down on to the left, three times a second, with a nod in it and the weight going slowly from foot to foot; and every
  // so often the hands lifted for whoever it is for.
  clap: {
    duration: 4.32, loose: 0.35, // twelve claps
    pose(P, t) {
      const b = t / 0.36, d = Math.abs(((b + 0.5) % 1) - 0.5) * 2, o = sm(d) ** 0.8, hit = 1 - sm(d / 0.5), w = sin(t / 4.32), hi = sm((t - 1.9) / 0.5) * (1 - sm((t - 3.6) / 0.5)), y = 0.665 + 0.115 * hi;
      pose(P, t, {
        hip: [0.0, 0, 0.04 * w], tall: 0.988 - 0.008 * hit, roll: 4 * w, bend: -5 * w, lean: 1 - 2.5 * hit + 4 * hi, twist: 5 * w, yaw: -4, face: 0.8, look: -2 - 4 * hit + 7 * hi,
        lf: [0.03, -0.075, 0], rf: [-0.02, 0.07, 0], lfYaw: 16, rfYaw: 22, lfHeel: 14 * sm(w), rfHeel: 14 * sm(-w), kneeL: 0, kneeR: 0,
        lh: [0.19, y - 0.012 * o, -0.012 - 0.06 * o], rh: [0.195, y + 0.012 + 0.05 * o, 0.012 + 0.09 * o], lElbow: [-0.35, -1, -0.5], rElbow: [-0.35, -0.9, 0.62],
        palmL: { fingers: [0.72, 0.62, 0.28], palm: [-0.1, 0.32, 0.94], w: 1 }, palmR: { fingers: [0.78, 0.5, -0.36], palm: [-0.1, -0.32, -0.94], w: 1 },
      });
    },
  },
  // Angry: hunched forward over both fists, shaken from the shoulders; and a foot stamped down, one and then the other.
  angry: {
    duration: 2.4, loose: 0.3,
    pose(P, t) {
      const b = t / 1.2, ph = b % 1, L = b >= 1, raise = sm((ph - 0.5) / 0.32) * (1 - sm((ph - 0.86) / 0.14)), hit = bump(ph, 0, 0.36), sh = sin(t / 0.15) * (0.6 + 0.4 * sin(ph)), s = L ? -1 : 1; // (the raised foot lands as the beat turns)
      const lift = 0.13 * raise, side = 0.05 * raise * -s;
      pose(P, t, {
        hip: [0.02, 0, side], tall: 0.95 - 0.05 * hit + 0.015 * raise, roll: -4 * raise * s, lean: -17 - 9 * hit + 10 * raise, look: -2 - 6 * hit + 1.5 * sh, twist: 9 * raise * s - 3 * hit * s + 1.2 * sh, bend: 1.2 * sh,
        lf: [0.03, -0.1, L ? lift : 0], rf: [-0.01, 0.1, L ? 0 : lift], lfYaw: 16, rfYaw: 16, kneeL: 10, kneeR: 10,
        lh: [0.21 + 0.04 * hit, 0.66 - 0.09 * hit + 0.09 * raise + 0.008 * sh, -0.145], rh: [0.21 + 0.04 * hit, 0.66 - 0.09 * hit + 0.09 * raise - 0.008 * sh, 0.145], lElbow: [-0.6, -0.6, -0.6], rElbow: [-0.6, -0.6, 0.6],
        palmL: { fingers: [0.6, 0.8, 0.15], palm: [-0.3, 0, 0.95], w: 0.95 }, palmR: { fingers: [0.6, 0.8, -0.15], palm: [-0.3, 0, -0.95], w: 0.95 },
      });
      return { steam: true, puff: hit > 0.3 };
    },
  },
  // Proud: a fist to the chest, both hands to the hips, feet planted wide, breathing it in, head turned slowly to one side and the other.
  proud: {
    duration: 6.0, loose: 0.4, from: 1.2,
    pose(P, t) {
      const k = sm((t - 0.55) / 0.55), u = (t - 1.2) / 4.8, br = t > 1.2 ? 0.5 - 0.5 * cos(u * 2) : 0, side = t > 1.2 ? sin(u) : 0, thump = bump(t, 0.12, 0.5);
      pose(P, t, {
        hip: [0.02 * k, 0, 0.018 * side], tall: 0.97 + 0.018 * k + 0.003 * br, roll: 2 * side, lean: -5 * (1 - k) + 13 * k + 3 * br - 4 * thump, twist: 10 * thump + 3 * side, look: mix(-6, 13, k) + 2 * br, face: 0,
        lf: [0.03, mix(-0.06, -0.125, sm((t - 0.3) / 0.35)), 0.04 * bump(t, 0.3, 0.65)], rf: [-0.02, 0.11, 0], lfYaw: 22, rfYaw: 24, kneeL: 6, kneeR: 6,
        rh: mix([0.17, 0.75 - 0.01 * thump, -0.02], HIP_R, k), lh: mix([0.04, 0.46, -0.19], HIP_L, sm((t - 0.35) / 0.55)), lElbow: [-0.4, 0, -0.95], rElbow: [-0.4 + 0.5 * (1 - k), 0, 0.95],
      });
      P.rot('NeckTwist01', P.axis('NeckTwist01', UP), 9 * side).rot('Head', P.axis('Head', UP), 16 * side);
    },
  },
  // Crying: down onto the knees, sat back on the heels, rocking, fists to the eyes, the shoulders heaving; the head goes back to wail and drops again.
  sob: {
    duration: 5.0, loose: 0.3, from: 1.0,
    pose(P, t) {
      const k = sm((t - 0.1) / 0.8), u = t > 1 ? (t - 1) / 4 : 0, heave = t > 1 ? (0.5 - 0.5 * cos(u * 8)) : 0, wail = t > 1 ? bump(u, 0.42, 0.96) : 0, eyes = sm((t - 0.35) / 0.6);
      pose(P, t, {
        hip: [mix(0, -0.09, k), mix(-0.03, -0.335 + 0.008 * heave, k), 0], pitch: -4 * k, lean: mix(-3, -21 + 27 * wail + 5 * heave, k), look: mix(-6, -28 + 58 * wail + 5 * heave, k), bend: 3 * (t > 1 ? sin(u * 2) : 0),
        lf: [mix(0, -0.27, k), -0.075, 0], rf: [mix(0, -0.27, k), 0.075, 0], lfHeel: 86 * k, rfHeel: 86 * k, lfYaw: 0, rfYaw: 0, kneeL: 14 * k, kneeR: 14 * k, // the knees out ahead of him on the ground
      });
      const eye = (n, s) => { const h = P.at('Head', [0.115, 0.045 - 0.008 * heave, 0.04 * s]); P.reach(n, P.pos(`${n}_Hand`).lerp(h, eyes), P.pos(`${n}_Upperarm`).add(P.pos('Hip').sub(P.pos('Head')).multiplyScalar(0.6)).add(P.at('Spine02', [0.2, 0, 0.5 * s]).sub(P.pos('Spine02')))); };
      eye('L', -1); eye('R', 1);
      return { tears: t > 0.8 };
    },
  },
  // Disappointed: a long breath in with the shoulders up, and let go: everything drops, the arms swing loose, the head hangs and shakes; a toe scuffed at the
  // ground.
  sigh: {
    duration: 5.0, loose: 1.2,
    pose(P, t) {
      const inn = bump(t, 0, 1.5), drop = sm((t - 1.0) / 0.7) * (1 - sm((t - 4.3) / 0.7)), sw = drop * sin(t / 1.1) * Math.exp(-Math.max(0, t - 1.6) * 0.8), shake = drop * sin((t - 1.8) / 1.2) * sm((t - 1.8) / 0.4) * (1 - sm((t - 4) / 0.4)), scuff = bump(t, 2.9, 3.8);
      const hang = (s) => [0.02 + 0.07 * drop + 0.05 * sw, 0.45 + 0.02 * inn - 0.045 * drop, s * (0.17 - 0.02 * drop)];
      pose(P, t, {
        hip: [-0.012 * drop, 0, 0.03 * drop], tall: 0.98 + 0.01 * inn - 0.03 * drop, roll: 3 * drop, lean: -2 + 8 * inn - 21 * drop, look: -4 + 12 * inn - 34 * drop, face: 0, bend: -3 * drop,
        lf: [0.03 + 0.09 * scuff, -0.07, 0.012 * bump(t, 2.9, 3.35)], lfHeel: 14 * drop - 10 * scuff, rf: [-0.02, 0.065, 0], rfYaw: 20, kneeL: 4, kneeR: 4,
        lh: hang(-1), rh: hang(1), lElbow: [-0.5, -0.4, -0.5], rElbow: [-0.5, -0.4, 0.5],
      });
      P.rot('L_Clavicle', P.axis('Spine02', FWD), -9 * inn + 8 * drop).rot('R_Clavicle', P.axis('Spine02', FWD), 9 * inn - 8 * drop);
      P.rot('NeckTwist01', P.axis('NeckTwist01', UP), 9 * shake).rot('Head', P.axis('Head', UP), 17 * shake);
    },
  },
};
