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

const HIP_L = [0.03, 0.56, -0.125], HIP_R = [0.03, 0.56, 0.125];

export const EMOTE_MOVES = {
  // Getting up (2.26; not emotes: rigged.js plays them once as a hero is raised). It was the fall run backwards, which no body does: these put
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
  // Dance: a side step on every beat, the free foot touching in beside the other, hips out over the standing leg and shoulders against them,
  // forearms swinging loose; then, half way, both arms swept up from low on one side to high on the other, and back.
  dance: {
    duration: 4.0, // eight beats, 120 a minute
    pose(P, t) {
      const b = t / 0.5, w = step(b + 1), dip = 0.5 + 0.5 * cos(b); // w: which leg she is on
      const up = sm((((b % 8) - 3.6) / 0.8)) * (1 - sm(((b % 8) - 7.5) / 0.5)); // the second half
      const free = bump(b % 1, 0.02, 0.62); // the free foot lifted and put down
      const lift = 0.045 * free, onL = Math.floor(b + 1) % 2 === 1; // it is the foot stepped away from that travels
      const wide = 0.115, near = 0.045;
      const lIn = sm((w + 1) / 2), rIn = 1 - lIn;
      const swing = w * (1 - up);
      // the sweep: each hand from high out on its own side, down through the middle, to the breast as the other goes up
      const w2 = Math.cos(Math.PI * b), k = (w2 + 1) / 2, dipIn = 1 - w2 * w2, down = (v) => [v[0] + 0.06 * dipIn, v[1] - 0.24 * dipIn, v[2]];
      const lh = mix([0.17 + 0.09 * swing, 0.63 + 0.05 * dip, -0.17 + 0.03 * swing], down(mix([0.12, 0.98, -0.3], [0.22, 0.75, 0.06], k)), up);
      const rh = mix([0.17 - 0.09 * swing, 0.63 + 0.05 * dip, 0.17 + 0.03 * swing], down(mix([0.22, 0.75, -0.06], [0.12, 0.98, 0.3], k)), up);
      pose(P, t, {
        hip: [0, -0.045 - 0.028 * dip, 0.075 * w], yaw: 11 * w, roll: 7 * w, twist: -24 * w * (1 - 0.4 * up), bend: -11 * w + 7 * w * up, lean: -5 + 5 * up,
        face: 0.75, look: -2 + 10 * up,
        lf: [0.02 + 0.02 * lIn, mix(-wide, -near, lIn), !onL ? 0 : lift], rf: [0.02 + 0.02 * rIn, mix(wide, near, rIn), onL ? 0 : lift], lfYaw: 14, rfYaw: 14,
        lfHeel: 26 * lIn, rfHeel: 26 * rIn, kneeL: 10, kneeR: 10,
        lh, rh, lElbow: [-0.35, -0.5, -0.8], rElbow: [-0.35, -0.5, 0.8],
      });
    },
  },
  // Dance: heels dug out in front, one and then the other, arms crossing and opening over them; a turn on the spot with the arms wrapped in; a stamp, and
  // both hands thrown up.
  dance2: {
    duration: 4.0,
    pose(P, t) {
      const b = t / 0.5; // 0-4 heels, 4-6 the turn, 6 stamp, 7 up
      const heels = 1 - sm((b - 3.7) / 0.4) + sm((b - 7.3) / 0.7), n = Math.floor(b), ph = b - n, dig = n < 4 ? held(ph, 0, 1, 0.5) : 0, right = n % 2 === 0;
      const turn = sm((b - 4.05) / 1.85), spinning = bump(b, 3.9, 6.1), stamp = bump(b, 5.95, 6.6), hands = sm((b - 6.4) / 0.6) * (1 - sm((b - 7.2) / 0.8));
      const bounce = 0.5 + 0.5 * cos(b), open = dig;
      const legL = !right ? dig : 0, legR = right ? dig : 0, hop = 0.035 * bump(b, 6.6, 7.2);
      const cross = (s) => mix([0.2, 0.62, -s * 0.07], [0.12, 0.72, s * 0.36], open);
      const wrap = (s) => [0.13, s > 0 ? 0.68 : 0.62, -s * 0.06], top = (s) => [0.08, 1.06 + 0.02 * sin(b * 2), s * 0.24], ready = (s) => [0.16, 0.6, s * 0.17];
      const arm = (s) => mix(mix(mix(ready(s), cross(s), heels), wrap(s), sm(spinning * 2.2)), top(s), hands);
      pose(P, t, {
        hip: [-0.035 * dig, -0.05 - 0.02 * bounce - 0.07 * stamp + hop, 0.05 * (legL - legR)], roll: 4 * (legL - legR), lean: -4 + 11 * dig - 12 * stamp + 8 * hands,
        yaw: 9 * (legR - legL), twist: 16 * (legL - legR), spin: 360 * turn, face: 0.8 * (1 - spinning), look: -2 + 14 * hands - 8 * dig,
        lf: [0.01 + 0.2 * legL, -0.06 - 0.03 * legL - 0.05 * sm(stamp + hands), 0.012 * legL + 0.05 * bump(b, 4.3, 5) + 0.06 * bump(b, 5.75, 6.1) + hop], lfHeel: -30 * legL + 22 * spinning + 40 * hop * 20, lfYaw: 12,
        rf: [0.01 + 0.2 * legR, 0.06 + 0.03 * legR + 0.05 * sm(stamp + hands), 0.012 * legR + 0.05 * bump(b, 5, 5.7) + hop], rfHeel: -30 * legR + 22 * spinning + 40 * hop * 20, rfYaw: 12, kneeL: 12, kneeR: 12,
        lh: arm(-1), rh: arm(1), lElbow: [-0.2, -0.4 - 0.4 * hands, -0.9], rElbow: [-0.2, -0.4 - 0.4 * hands, 0.9],
      });
    },
  },
  // Dance: low and easy, rocking from knee to knee, a ripple running along the arms from one hand to the other and back; then the hands rolled over one
  // another in front, down and up again.
  dance3: {
    duration: 5.0, // eight beats, 96 a minute
    pose(P, t) {
      const b = t / 0.625, w = sin(b / 2), roll = sm((b - 3.8) / 0.6) * (1 - sm((b - 7.5) / 0.5)), dip = 0.5 + 0.5 * cos(b);
      const wave = (x) => sin(b / 2 - x); // the ripple, x along from the left hand (0) to the right (1), a beat or so behind
      const r0 = b * 1.5, deep = bump(b, 4.2, 7.6);
      const lh = mix([0.07 + 0.03 * wave(0.1), 0.79 + 0.12 * wave(0), -0.4], [0.24 + 0.055 * cos(r0), 0.64 + 0.06 * sin(r0) - 0.1 * deep, -0.03], roll);
      const rh = mix([0.07 + 0.03 * wave(0.6), 0.79 + 0.12 * wave(0.5), 0.4], [0.24 - 0.055 * cos(r0), 0.64 - 0.06 * sin(r0) - 0.1 * deep, 0.03], roll);
      pose(P, t, {
        hip: [0.015 * cos(b), -0.085 - 0.025 * dip - 0.045 * deep, 0.07 * w], roll: 6 * w, yaw: 8 * wave(0.15), twist: -14 * wave(0.1), bend: 9 * wave(0.25) * (1 - roll) - 7 * w * roll, lean: -5 - 9 * deep,
        face: 0.7, look: -4, lf: [0.02, -0.125, 0], rf: [0.02, 0.125, 0], lfYaw: 18, rfYaw: 18, lfHeel: 18 * sm(w), rfHeel: 18 * sm(-w), kneeL: 14, kneeR: 14,
        lh, rh, lElbow: mix([-0.3, -0.5 + 0.7 * wave(0.18), -0.7], [-0.1, -0.2, -0.9], roll), rElbow: mix([-0.3, -0.5 + 0.7 * wave(0.4), 0.7], [-0.1, -0.2, 0.9], roll),
      });
    },
  },
  // A wave: up on the near leg with the hip out, the arm high and the forearm swinging from the elbow, the whole side of him going with it; the other hand
  // on the hip.
  wave: {
    duration: 2.4,
    pose(P, t) {
      const s = sin(t / 0.6), slow = sin(t / 2.4), y = 0.945 - 0.03 * s * s;
      pose(P, t, {
        hip: [0, -0.022 + 0.008 * cos(t / 0.6 * 2), -0.05 + 0.008 * s], roll: -6, yaw: 6, twist: 4 + 3 * s, bend: -8 + 3 * s, lean: 3, look: 4, face: 0.9 - 0.05 * slow,
        lf: [0, -0.05, 0], rf: [0.05, 0.1, 0], rfYaw: 26, rfHeel: 16, kneeR: 14,
        rh: [0.11, y, 0.215 + 0.105 * s], rElbow: [-0.05, -0.75, 0.7], palmR: { fingers: [0.02, 0.9, 0.55 * s], palm: [1, 0, 0], w: 0.95 },
        lh: HIP_L, lElbow: [-0.45, 0, -0.9],
      });
    },
  },
  // A bow: one foot drawn back, a hand swept out and in to the breast, the other arm out behind; down, and held there breathing.
  bow: {
    duration: 4.4, from: 1.4,
    pose(P, t) {
      const k = sm((t - 0.3) / 0.75), out = bump(t, 0, 0.8), br = 0.5 - 0.5 * cos((t - 1.4) / 3), rise = t > 1.4 ? br : 0;
      const T = Math.min(t, 1.2);
      pose(P, t, {
        hip: [-0.05 * k, -0.02 - 0.06 * k, 0], yaw: -10 * k, lean: 4 * out - 56 * k + 3 * rise, pitch: -9 * k, look: mix(-4, -46, k), face: 1,
        lf: [0.07 * k, -0.05, 0], rf: [track([[0, 0], [0.2, 0], [0.55, -0.16], [1.2, -0.16]], T), 0.07, 0.035 * bump(t, 0.2, 0.56)], rfYaw: 30, rfHeel: 34 * k, kneeR: 10,
        rh: track([[0, [0.05, 0.5, 0.2]], [0.32, [0.2, 0.74, 0.36]], [0.62, [0.26, 0.7, 0.1]], [1.05, [0.24, 0.56, -0.02]], [1.2, [0.24, 0.555, -0.02]]], T), rElbow: [0.3, -0.5, 0.8],
        palmR: { fingers: track([[0, [0, -1, 0.2]], [0.32, [0.6, 0, 0.8]], [0.8, [0, 0.2, -1]], [1.2, [0, 0.1, -1]]], T), palm: track([[0, [0, 0, -1]], [0.32, [0, 1, 0]], [0.8, [-1, 0, 0]], [1.2, [-1, 0.2, 0]]], T), w: 0.85 },
        lh: track([[0, [0.04, 0.46, -0.2]], [0.4, [-0.04, 0.55, -0.33]], [1.05, [-0.2, 0.66, -0.34]], [1.2, [-0.2, 0.665, -0.34]]], T), lElbow: [-0.6, 0, -0.6],
      });
    },
  },
  // Yes: a fist pumped down beside the hip with a dip of the knees, nodding with it, twice; then the hand held out, sure.
  nod: {
    duration: 2.4,
    pose(P, t) {
      const b = t / 0.4, p = b < 4 ? held(b % 2, 0.2, 1.75, 0.6) : 0, nod = bump(b % 2, 0.3, 1.5), hold = held(b, 3.7, 6.0, 0.7);
      pose(P, t, {
        hip: [0.01, -0.03 - 0.05 * p, 0.02], twist: -8 * p + 6 * hold, lean: -3 - 7 * p + 3 * hold, look: 2 - 20 * nod, yaw: -4, bend: 3 * p,
        lf: [0.05, -0.075, 0], rf: [-0.04, 0.08, 0], rfYaw: 26, kneeL: 6, kneeR: 8, rfHeel: 8 * p,
        rh: mix(mix([0.2, 0.76, 0.17], [0.13, 0.57, 0.19], p), [0.29, 0.74, 0.12], hold), rElbow: [-0.6, -0.5, 0.5], palmR: { fingers: mix([0.4, 0.9, 0], [0.95, 0.25, -0.3], Math.max(p, hold)), palm: [0, 0, -1], w: 0.85 },
        lh: HIP_L, lElbow: [-0.45, 0, -0.9],
      });
    },
  },
  // No: a step back, both palms up and crossing in front, twice, the head and shoulders shaking against them.
  no: {
    duration: 2.4,
    pose(P, t) {
      const s = sin(t / 0.8), c = 0.5 - 0.5 * cos(t / 0.8), sh = sin(t / 0.6);
      pose(P, t, {
        hip: [-0.05, -0.04 - 0.012 * c, 0.012 * sh], lean: 7, twist: 7 * sh, yaw: -3 * sh, roll: 2 * sh, face: 0, look: 0,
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
    duration: 4.8,
    pose(P, t, female) {
      const sh = (0.5 + 0.5 * sin(t / 0.4)) * (0.6 + 0.4 * sin(t / 4.8 * 2)), c = t / 4.8;
      if (female) {
        const over = held(c, 0.4, 0.98, 0.16), stamp = bump(c, 0.55, 0.62);
        return void pose(P, t, {
          hip: [-0.01 * over, -0.03 - 0.035 * over - 0.008 * sh, 0.05], roll: 6, yaw: -14 - 6 * over, twist: -12 - 8 * over, lean: 4 - 26 * over + 3 * sh, bend: 6, look: 6 - 22 * over + 4 * sh, face: 0.6,
          lf: [0.05, -0.09, 0.05 * stamp], lfYaw: 20, lfHeel: 14, rf: [0, 0.05, 0], kneeL: 0,
          rh: mix([0.165, 0.845, 0.03], [0.2, 0.79, 0.0], over), rElbow: [-0.1, -0.9, 0.6], palmR: { fingers: [0, 0.6, -0.8], palm: [-1, 0, 0], w: 0.85 }, lh: [0.14, 0.6, 0.02], lElbow: [0.1, -0.5, -0.9],
        });
      }
      const back = held(c < 0.6 ? c : c - 1, -0.04, 0.5, 0.12), over = held(c, 0.42, 0.98, 0.13), slap = over * Math.max(0, sin(t / 0.6));
      return void pose(P, t, {
        hip: [0.03 * back - 0.05 * over, -0.045 - 0.06 * over - 0.01 * sh, 0], lean: 19 * back - 42 * over + 5 * sh, look: 24 * back - 30 * over + 5 * sh, twist: -8 * over + 2 * sh, bend: 5 * over,
        lf: [0.02, -0.11, 0], rf: [0, 0.11, 0], lfYaw: 20, rfYaw: 20, kneeL: 12, kneeR: 12, lfHeel: 8 * back,
        lh: [0.13, 0.6 - 0.05 * over, -0.06], rh: mix([0.135, 0.575, 0.06], [0.17, 0.44 + 0.11 * slap, 0.13], over), lElbow: [-0.3, -0.2, -0.95], rElbow: [-0.3, 0, 0.95],
        palmL: { fingers: [0.1, -0.1, 1], palm: [-1, 0, 0], w: 0.8 }, palmR: { fingers: mix([0.1, -0.1, -1], [0.9, -0.3, -0.2], over), palm: mix([-1, 0, 0], [0, -1, 0], over), w: 0.8 },
      });
    },
  },
  // Clapping: hands met high in front, the shoulders and knees going with them, the weight rocked from side to side.
  clap: {
    duration: 2.0,
    pose(P, t) {
      const b = t / 0.4, open = 0.5 + 0.5 * cos(b), o = open ** 0.7, w = sin(b / 5 * 1);
      const x = 0.022 + 0.15 * o;
      pose(P, t, {
        hip: [0.01, -0.035 - 0.014 * (1 - open), 0.03 * w], roll: 3 * w, bend: -4 * w, lean: 2 + 3 * open, twist: 4 * w, look: 6 - 4 * (1 - open), lf: [0.03, -0.075, 0], rf: [-0.02, 0.075, 0], rfYaw: 22, lfHeel: 10 * sm(w), rfHeel: 10 * sm(-w), kneeL: 6, kneeR: 6,
        lh: [0.235, 0.76 + 0.02 * open, -x], rh: [0.235, 0.77 + 0.02 * open, x], lElbow: [-0.2, -0.6, -0.8], rElbow: [-0.2, -0.6, 0.8],
        palmL: { fingers: [0.75, 0.65, 0.1], palm: [0, 0, 1], w: 0.95 }, palmR: { fingers: [0.75, 0.65, -0.1], palm: [0, 0, -1], w: 0.95 },
      });
    },
  },
  // Angry: hunched forward over both fists, shaken from the shoulders; and a foot stamped down, one and then the other.
  angry: {
    duration: 2.4,
    pose(P, t) {
      const b = t / 1.2, ph = b % 1, L = b >= 1, raise = sm((ph - 0.5) / 0.32) * (1 - sm((ph - 0.86) / 0.14)), hit = bump(ph, 0, 0.36), sh = sin(t / 0.15) * (0.6 + 0.4 * sin(ph)), s = L ? -1 : 1; // (the raised foot lands as the beat turns)
      const lift = 0.13 * raise, side = 0.05 * raise * -s;
      pose(P, t, {
        hip: [0.02, -0.075 - 0.055 * hit + 0.02 * raise, side], roll: -4 * raise * s, lean: -17 - 9 * hit + 10 * raise, look: -2 - 6 * hit + 1.5 * sh, twist: 9 * raise * s - 3 * hit * s + 1.2 * sh, bend: 1.2 * sh,
        lf: [0.03, -0.1, L ? lift : 0], rf: [-0.01, 0.1, L ? 0 : lift], lfYaw: 16, rfYaw: 16, kneeL: 10, kneeR: 10,
        lh: [0.21 + 0.04 * hit, 0.66 - 0.09 * hit + 0.09 * raise + 0.008 * sh, -0.145], rh: [0.21 + 0.04 * hit, 0.66 - 0.09 * hit + 0.09 * raise - 0.008 * sh, 0.145], lElbow: [-0.6, -0.6, -0.6], rElbow: [-0.6, -0.6, 0.6],
        palmL: { fingers: [0.6, 0.8, 0.15], palm: [-0.3, 0, 0.95], w: 0.95 }, palmR: { fingers: [0.6, 0.8, -0.15], palm: [-0.3, 0, -0.95], w: 0.95 },
      });
      return { steam: true, puff: hit > 0.3 };
    },
  },
  // Proud: a fist to the chest, both hands to the hips, feet planted wide, breathing it in, head turned slowly to one side and the other.
  proud: {
    duration: 6.0, from: 1.2,
    pose(P, t) {
      const k = sm((t - 0.55) / 0.55), u = (t - 1.2) / 4.8, br = t > 1.2 ? 0.5 - 0.5 * cos(u * 2) : 0, side = t > 1.2 ? sin(u) : 0, thump = bump(t, 0.12, 0.5);
      pose(P, t, {
        hip: [0.02 * k, -0.045 + 0.012 * k + 0.008 * br, 0.018 * side], roll: 2 * side, lean: -5 * (1 - k) + 13 * k + 3 * br - 4 * thump, twist: 10 * thump + 3 * side, look: mix(-6, 13, k) + 2 * br, face: 0,
        lf: [0.03, mix(-0.06, -0.125, sm((t - 0.3) / 0.35)), 0.04 * bump(t, 0.3, 0.65)], rf: [-0.02, 0.11, 0], lfYaw: 22, rfYaw: 24, kneeL: 6, kneeR: 6,
        rh: mix([0.17, 0.75 - 0.01 * thump, -0.02], HIP_R, k), lh: mix([0.04, 0.46, -0.19], HIP_L, sm((t - 0.35) / 0.55)), lElbow: [-0.4, 0, -0.95], rElbow: [-0.4 + 0.5 * (1 - k), 0, 0.95],
      });
      P.rot('NeckTwist01', P.axis('NeckTwist01', UP), 9 * side).rot('Head', P.axis('Head', UP), 16 * side);
    },
  },
  // Crying: down onto the knees, sat back on the heels, rocking, fists to the eyes, the shoulders heaving; the head goes back to wail and drops again.
  sob: {
    duration: 5.0, from: 1.0,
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
    duration: 5.0,
    pose(P, t) {
      const inn = bump(t, 0, 1.5), drop = sm((t - 1.0) / 0.7) * (1 - sm((t - 4.3) / 0.7)), sw = drop * sin(t / 1.1) * Math.exp(-Math.max(0, t - 1.6) * 0.8), shake = drop * sin((t - 1.8) / 1.2) * sm((t - 1.8) / 0.4) * (1 - sm((t - 4) / 0.4)), scuff = bump(t, 2.9, 3.8);
      const hang = (s) => [0.02 + 0.07 * drop + 0.05 * sw, 0.45 + 0.02 * inn - 0.045 * drop, s * (0.17 - 0.02 * drop)];
      pose(P, t, {
        hip: [-0.012 * drop, -0.03 + 0.018 * inn - 0.035 * drop, 0.03 * drop], roll: 3 * drop, lean: -2 + 8 * inn - 21 * drop, look: -4 + 12 * inn - 34 * drop, face: 0, bend: -3 * drop,
        lf: [0.03 + 0.09 * scuff, -0.07, 0.012 * bump(t, 2.9, 3.35)], lfHeel: 14 * drop - 10 * scuff, rf: [-0.02, 0.065, 0], rfYaw: 20, kneeL: 4, kneeR: 4,
        lh: hang(-1), rh: hang(1), lElbow: [-0.5, -0.4, -0.5], rElbow: [-0.5, -0.4, 0.5],
      });
      P.rot('L_Clavicle', P.axis('Spine02', FWD), -9 * inn + 8 * drop).rot('R_Clavicle', P.axis('Spine02', FWD), 9 * inn - 8 * drop);
      P.rot('NeckTwist01', P.axis('NeckTwist01', UP), 9 * shake).rot('Head', P.axis('Head', UP), 17 * shake);
    },
  },
};
