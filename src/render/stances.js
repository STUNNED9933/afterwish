// (24 Dec) Ko Ko: "the stance is quite unnatural in character select (should look cool not too tense). they don't feel alive at
// all." Until now a hero stood on the select screen in a loop of a fighting idle: braced legs, arms held off the body, a hand
// thrown out. Now each path has a stance of its own, the way someone stands who knows they are being looked at: weight on one leg,
// shoulders down, the weapon carried as if it weighed nothing. A stance is numbers, solved on the hero's own skeleton every
// frame (the feet planted by leg IK, the hands brought to the weapon), so the weight can shift without a foot sliding.
//
// Places are [forward, up, right] in heights of the model from the ground under the hips; angles in degrees; + yaw and twist
// turn to the hero's left, + roll and bend lean to the right.
import { Matrix4, Quaternion, Vector3 } from 'three';
import { FWD, UP, RIGHT } from './bodypose.js';

const R = (d) => (d * Math.PI) / 180, deg = (r) => (r * 180) / Math.PI;
/** Where every stance starts from: easy on both feet, arms down. */
export const EASY = {
  hip: [0, -0.008, 0], yaw: 0, roll: 0, pitch: 0, lean: 1, twist: 0, bend: 0, head: 0, tilt: 0, nod: -3,
  lf: [0.012, -0.062], rf: [-0.005, 0.062], lfYaw: 14, rfYaw: 18, lfHeel: 0, rfHeel: 0, kneeL: 4, kneeR: 4, lift: [0, 0],
  shrug: [-3, -3], // the shoulders, down
  lh: [0.035, 0.445, -0.128], rh: [0.035, 0.445, 0.128], lElbow: [-0.5, -0.5, -0.55], rElbow: [-0.5, -0.5, 0.55],
  // a hand hangs from its forearm, the palm to the thigh; or it is turned: { along, palm }
  lHand: null, rHand: null, lShape: 'relaxed', rShape: 'relaxed', lOn: null, rOn: null,
};
// weight on the right leg, the left one loose in front; and the other way about
const ON_R = { hip: [-0.006, -0.017, 0.034], roll: -5.5, bend: 6.5, lf: [0.060, -0.086], rf: [-0.014, 0.040], lfYaw: 30, rfYaw: 10, lfHeel: 0, kneeL: 14, kneeR: 2 };
const ON_L = { hip: [-0.006, -0.017, -0.034], roll: 5.5, bend: -6.5, rf: [0.060, 0.086], lf: [-0.014, -0.040], rfYaw: 30, lfYaw: 10, kneeR: 14, kneeL: 2 };
// a hand on the hip: measured from the hips and turned with them, the fingers forward over the bone and the elbow out behind
const HIP_HAND_L = { lh: [-0.012, 0.056, -0.088], lOn: 'Hip', lElbow: [-0.62, -0.05, -0.85], lHand: { along: [0.74, -0.42, 0.46], palm: [-0.52, -0.22, 0.82] }, lShape: 'hip' };
const HIP_HAND_R = { rh: [-0.012, 0.056, 0.088], rOn: 'Hip', rElbow: [-0.62, -0.05, 0.85], rHand: { along: [0.74, -0.42, -0.46], palm: [-0.52, -0.22, -0.82] }, rShape: 'hip' };
/**
 * What a weapon does in a stance. main: in the right hand (a bow in the left). dir: the way its blade (or a staff's head, a bow's upper limb)
 * points; at: how far along it from its own grip the hand takes it, in metres; flip: held with the point below the little finger; plant: [forward, right],
 * its end stands on the ground there and the hand comes to it; edge: the way its edge (a bow's back) faces.
 */
export const STANCES = {
  // the blade's point on the stone, one hand resting on its pommel, the other fist on the hip: nothing to prove
  warrior: { ...ON_L, yaw: -6, twist: 4, head: -4, nod: -4, ...HIP_HAND_L,
    main: { plant: [0.092, 0.154], dir: [0.03, -1, 0.02], at: -0.06, flip: true, edge: [0, 0, 1] }, rElbow: [-0.45, -0.35, 0.8],
    enter: { hip: [0.0, -0.03, -0.015], twist: 12, nod: -10 }, acts: ['shoulders', 'neck', 'look'] },
  // the great sword over his shoulder like a day's work, chin down, amused
  berserker: { ...ON_R, yaw: 9, twist: -7, lean: 3, head: 7, tilt: 4, nod: -8, shrug: [-4, 3],
    main: { dir: [-0.88, 0.44, 0.13], at: -0.02, edge: [0.44, 0.89, 0] }, rh: [0.155, 0.790, 0.168], rElbow: [0.30, -0.95, 0.30],
    lh: [0.02, 0.45, -0.150], lShape: 'relaxed',
    enter: { rh: [0.20, 0.52, 0.16], twist: 18, nod: -14, lean: -8 }, acts: ['heft', 'neck', 'fist', 'look'] },
  // square, still, both hands on the sword she has set down before her
  bulwark: { hip: [-0.006, -0.008, 0.006], roll: -1, bend: 1, yaw: 0, lean: 0, nod: -1, lf: [0.0, -0.082], rf: [0.0, 0.082], lfYaw: 18, rfYaw: 18, shrug: [-3, -3],
    main: { plant: [0.106, 0.004], dir: [0.02, -1, 0], at: -0.06, flip: true, edge: [0, 0, 1] }, rElbow: [-0.5, -0.3, 0.75], lElbow: [-0.5, -0.3, -0.75], over: 'L',
    enter: { hip: [0.02, -0.04, 0.006], lean: -9, nod: -12 }, acts: ['shoulders', 'look', 'resettle'] },
  // half turned, the sword at rest in the crook of his hip, a thumb by its guard
  samurai: { ...ON_R, yaw: 20, twist: -9, lean: 0, head: -13, nod: -5, main: { sheathed: true },
    lh: [0.10, 0.555, -0.112], lElbow: [-0.7, -0.15, -0.75], lShape: 'saya', lHilt: 0.17, rh: [0.03, 0.44, 0.130],
    enter: { rh: [0.17, 0.56, -0.02], twist: 12, nod: -14 }, acts: ['neck', 'hilt', 'look'] },
  // the bow low along the thigh, a hand on the hip
  archer: { ...ON_R, yaw: 14, twist: -6, head: -9, nod: -3, ...HIP_HAND_R,
    main: { dir: [0.92, 0.36, -0.06], edge: [0.25, -0.95, 0] }, lh: [0.045, 0.452, -0.160], lElbow: [-0.6, -0.4, -0.45],
    enter: { lh: [0.24, 0.70, -0.10], twist: 14 }, acts: ['string', 'neck', 'look'] },
  // the great bow upright at her side like a standard, the other hand on her hip
  sharpshooter: { ...ON_R, yaw: 6, twist: 5, head: -6, nod: -4, tilt: -2, ...HIP_HAND_R,
    main: { dir: [0.12, 0.99, 0.06], edge: [0.72, 0, -0.70] }, lh: [0.135, 0.565, -0.205], lElbow: [-0.5, -0.7, -0.55],
    enter: { twist: 20, nod: -10, lean: -4 }, acts: ['string', 'shoulders', 'look'] },
  // loose, weight thrown to one side, the bow laid across his shoulders
  windrunner: { ...ON_L, yaw: -13, twist: 7, bend: -7, head: 10, tilt: -5, nod: -1, 
    main: { dir: [0.24, 0.965, 0.07], edge: [0.55, -0.10, -0.75] }, lh: [0.130, 0.565, -0.205], lElbow: [-0.45, -0.70, -0.60],
    rh: [0.03, 0.447, 0.142], enter: { hip: [0.02, -0.035, -0.02], twist: 26 }, acts: ['string', 'neck', 'look'] },
  // quiet, both hands easy on the bow before her
  grovekeeper: { ...ON_L, yaw: -8, twist: 5, head: 4, tilt: 4, nod: -5,
    main: { dir: [0.18, 0.86, 0.46], edge: [0.9, -0.2, 0.05] }, lh: [0.150, 0.540, -0.070], lElbow: [-0.45, -0.75, -0.5],
    rh: [0.03, 0.447, 0.130], rShape: 'soft', enter: { lh: [0.17, 0.66, -0.10], nod: -14 }, acts: ['string', 'look', 'shoulders'] },
  // a dagger loose in each hand, arms down: nobody has noticed him yet
  rogue: { ...ON_R, yaw: 16, twist: -8, lean: -1, head: -8, nod: -7,
    main: { dir: [0.78, -0.50, 0.36] }, off: { dir: [0.66, -0.70, -0.10] }, rh: [0.045, 0.458, 0.188], lh: [0.045, 0.452, -0.140],
    enter: { rh: [0.17, 0.60, 0.05], twist: 14 }, acts: ['heft', 'neck', 'look'] },
  // one blade turned back along the arm, head down, watching from under the brow
  assassin: { ...ON_L, yaw: -18, twist: 8, lean: -4, head: 11, nod: -12, shrug: [-2, -4],
    main: { dir: [-0.42, -0.72, 0.42], flip: true }, off: { dir: [0.70, -0.66, -0.20] }, rh: [0.085, 0.485, 0.150], rElbow: [-0.7, -0.3, 0.6], lh: [0.04, 0.455, -0.178],
    enter: { rh: [0.19, 0.66, 0.02], lean: -14, nod: -20 }, acts: ['heft', 'neck', 'look'] },
  // all in one hip, a blade held up by her shoulder like a fan
  shadowdancer: { ...ON_R, hip: [-0.004, -0.017, 0.038], roll: -7, bend: 8, yaw: 10, twist: -10, head: 9, tilt: 5, nod: -4,
    main: { dir: [0.42, 0.88, 0.20] }, off: { dir: [-0.40, -0.80, -0.42], flip: true }, rh: [0.145, 0.700, 0.115], rElbow: [-0.1, -0.95, 0.45], lh: [0.0, 0.492, -0.158], lElbow: [-0.55, -0.1, -0.85],
    enter: { rh: [0.20, 0.56, -0.03], twist: 22 }, acts: ['heft', 'look', 'neck'] },
  // cutlass on her shoulder, the pistol idle at her hip: she has already won
  corsair: { ...ON_L, hip: [-0.004, -0.016, -0.034], roll: 6, bend: -7, yaw: -10, twist: 9, head: 7, tilt: -5, nod: -1,
    main: { dir: [-0.84, 0.52, -0.08], edge: [0.5, 0.86, 0] }, rh: [0.128, 0.690, 0.128], rElbow: [0.22, -1.0, 0.18], off: { dir: [0.97, 0.12, -0.10] }, lh: [0.045, 0.462, -0.155],
    enter: { rh: [0.22, 0.60, 0.08], twist: -8 }, acts: ['heft', 'neck', 'look'] },
  // a staff to lean on, and a hand free for the other thing
  mage: { ...ON_R, yaw: 8, twist: -4, head: -5, nod: -3,
    main: { plant: [0.075, 0.180], dir: [0.02, 1, 0.045], hand: 0.60 }, rElbow: [-0.3, -0.8, 0.55], ...HIP_HAND_L,
    enter: { twist: 14, nod: -10, hip: [0.01, -0.03, 0.02] }, acts: ['spark', 'look', 'shoulders'] },
  // the staff out to one side at arm's length, a little fire kept in the other palm
  pyromancer: { ...ON_L, yaw: -11, twist: 8, head: 5, tilt: -3, nod: -4,
    main: { plant: [0.066, 0.162], dir: [0.02, 1, 0.05], hand: 0.600 }, rElbow: [-0.3, -0.75, 0.65],
    lh: [0.165, 0.655, -0.150], lElbow: [-0.35, -0.85, -0.45], lHand: { along: [0.86, 0.12, -0.34], palm: [-0.12, 1, 0.12] }, lShape: 'cast',
    enter: { lh: [0.12, 0.76, -0.17], twist: -1 }, acts: ['spark', 'neck', 'look'] },
  // upright, the staff exactly vertical, the other hand behind him
  frostbinder: { hip: [-0.004, -0.007, 0.016], roll: -2, bend: 2, yaw: -4, twist: 3, lean: 2, head: 2, nod: -5, lf: [0.034, -0.052], rf: [-0.008, 0.048], lfYaw: 18, rfYaw: 12,
    main: { plant: [0.080, 0.170], dir: [0, 1, 0], hand: 0.60 }, rElbow: [-0.3, -0.8, 0.5],
    lh: [-0.095, 0.545, -0.040], lElbow: [-0.6, -0.25, -0.75], lHand: { along: [-0.10, -0.25, 1], palm: [-1, 0, -0.1] },
    enter: { lh: [0.12, 0.66, -0.10], nod: -12 }, acts: ['spark', 'shoulders', 'look'] },
  // both hands on the staff, cheek near it, somewhere else entirely
  leymage: { ...ON_R, yaw: 5, twist: 6, bend: 6, head: 5, tilt: 7, nod: -5,
    main: { plant: [0.105, 0.120], dir: [-0.02, 1, 0.03], hand: 0.575 }, rElbow: [-0.35, -0.75, 0.6],
    lh: [0.165, 0.640, -0.105], lElbow: [-0.35, -0.85, -0.45], lHand: { along: [0.86, 0.22, 0.05], palm: [-0.18, 0.95, 0.1] }, lShape: 'cast',
    enter: { lh: [0.11, 0.78, -0.10], nod: -16 }, acts: ['spark', 'look', 'neck'] },
  // the bell-staff planted beside her, easy on both feet, listening
  mender: { ...ON_R, yaw: 7, twist: -3, head: 4, tilt: 4, nod: -4,
    main: { plant: [0.078, 0.172], dir: [0.02, 1, 0.04], hand: 0.60 }, rElbow: [-0.3, -0.8, 0.55], ...HIP_HAND_L,
    enter: { twist: 12, nod: -12, hip: [0.01, -0.03, 0.02] }, acts: ['spark', 'look', 'shoulders'] },
  // a palm held low and open for something that swims up to it
  whalesinger: { ...ON_L, yaw: -9, twist: 6, bend: -3, head: 6, tilt: 6, nod: -7,
    main: { plant: [0.070, 0.168], dir: [0.02, 1, 0.05], hand: 0.600 }, rElbow: [-0.3, -0.75, 0.65],
    lh: [0.175, 0.590, -0.160], lElbow: [-0.35, -0.85, -0.45], lHand: { along: [0.88, -0.04, -0.30], palm: [-0.02, 1, 0.08] }, lShape: 'cast',
    enter: { lh: [0.12, 0.74, -0.17], nod: -12 }, acts: ['spark', 'look', 'neck'] },
  // upright and still, a thread held up to the light to be looked along
  soulstitcher: { hip: [-0.004, -0.007, 0.014], roll: -2, bend: 2, yaw: -6, twist: 4, lean: 1, head: 9, tilt: -4, nod: -7, lf: [0.034, -0.052], rf: [-0.008, 0.048], lfYaw: 18, rfYaw: 12,
    main: { plant: [0.082, 0.168], dir: [0, 1, 0.02], hand: 0.60 }, rElbow: [-0.3, -0.8, 0.5],
    lh: [0.150, 0.720, -0.120], lElbow: [-0.35, -0.95, -0.4], lHand: { along: [0.70, 0.55, 0.05], palm: [-0.4, 0.8, 0.2] }, lShape: 'cast',
    enter: { lh: [0.10, 0.80, -0.14], twist: 10 }, acts: ['spark', 'neck', 'look'] },
  // weight forward, half gone already
  dawnwing: { ...ON_R, yaw: 12, twist: -7, bend: 3, lean: 3, head: -7, nod: -1,
    main: { plant: [0.088, 0.175], dir: [0.06, 1, 0.06], hand: 0.62 }, rElbow: [-0.25, -0.85, 0.5], ...HIP_HAND_L,
    enter: { hip: [0.02, -0.04, 0.02], twist: 22 }, acts: ['look', 'shoulders', 'neck'] },
  // nothing in hand
  bare_f: { ...ON_R, yaw: 8, twist: -4, head: -5, nod: -3, ...HIP_HAND_L, rh: [0.025, 0.447, 0.142], acts: ['shoulders', 'neck', 'look'] },
  bare_m: { ...ON_L, yaw: -7, twist: 4, head: 4, nod: -5, lh: [0.03, 0.445, -0.135], rh: [0.02, 0.447, 0.140], acts: ['shoulders', 'neck', 'fist', 'look'] },
};
/** The small things they do now and then: how long each takes, and what is added to the stance at its height (k: 0 to 1 to 0; u: how far through). */
export const ACTS = {
  shoulders: { secs: 2.6, add: (u, k) => ({ shrug: [6 * Math.sin(u * 6.283) * k + 2.5 * k, 6 * Math.sin(u * 6.283 - 1.2) * k + 2.5 * k], lean: 3.5 * k, nod: 2 * k, twist: 3 * Math.sin(u * 6.283) * k }) },
  neck: { secs: 2.8, add: (u, k) => ({ tilt: 17 * Math.sin(u * 6.283) * k, nod: -5 * k, head: 5 * Math.sin(u * 6.283 + 0.8) * k, shrug: [1.5 * k, 1.5 * k] }) },
  look: { secs: 3.4, add: (u, k, s) => ({ head: 32 * s * k, twist: 9 * s * k, nod: 3 * k, hip: [0, 0, 0.004 * s * k] }) },
  heft: { secs: 1.9, add: (u, k) => ({ rh: [0.012 * k, 0.046 * Math.sin(u * 9.42) * k, 0], shrug: [0, 5 * k], hip: [0, -0.007 * Math.sin(u * 9.42) * k, 0], lean: 1.5 * k }), grip: 'open' },
  hilt: { secs: 2.6, add: (u, k) => ({ rh: [0.115 * k, 0.118 * k, -0.150 * k], twist: 7 * k, nod: -3 * k, lean: -3 * k }) },
  fist: { secs: 2.4, add: (u, k) => ({ lh: [0.055 * k, 0.055 * k, -0.012 * k], nod: -7 * k, tilt: -2 * k }), left: 'fist' },
  resettle: { secs: 2.6, add: (u, k) => ({ hip: [0, -0.003 * k, 0.012 * Math.sin(u * 6.283) * k], roll: 2 * Math.sin(u * 6.283) * k, lean: 1.5 * k, nod: 3 * k }) },
  string: { secs: 3.4, add: (u, k) => ({ nod: -7 * k, head: 7 * k, twist: 3 * k }), string: true },
  spark: { secs: 4.6, add: (u, k) => ({ nod: -7 * k, head: 12 * k, twist: 4 * k }), spark: true },
};
const PALM_UP = { lOn: null, lh: [0.165, 0.640, -0.125], lElbow: [-0.35, -0.85, -0.4], lHand: { along: [0.90, 0.14, -0.10], palm: [-0.12, 1, 0.1] } };

const sm = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const NUM = Object.keys(EASY).filter((k) => typeof EASY[k] === 'number' || (Array.isArray(EASY[k]) && typeof EASY[k][0] === 'number'));
const add = (to, from, w = 1) => { for (const k in from) { const v = from[k]; if (typeof v === 'number') to[k] += v * w; else if (Array.isArray(v)) for (let i = 0; i < v.length; i++) to[k][i] += v[i] * w; } };
const toward = (to, goal, w) => { for (const k of NUM) { if (goal[k] === undefined) continue; if (typeof to[k] === 'number') to[k] += (goal[k] - to[k]) * w; else for (let i = 0; i < goal[k].length; i++) to[k][i] += (goal[k][i] - to[k][i]) * w; } };

/** The stance for a hero: their path's, their class's, or the one with empty hands. */
export const stanceOf = (cls, spec, armed = true, gender = 'm') => (armed ? STANCES[spec] || STANCES[cls] || STANCES.warrior : gender === 'f' ? STANCES.bare_f : STANCES.bare_m);

/**
 * One hero standing: what the numbers are at each moment. look: { yaw, pitch } (radians) towards something worth looking at, or null; calm: held still.
 */
export function makeStander(stance, seed = 1) {
  let n = (Math.imul(seed + 7, 2654435761) >>> 0) || 1;
  const rnd = () => (n = Math.imul(n ^ (n >>> 15), 2246822519) + 0x9e3779b9 >>> 0) / 4294967296;
  const base = {}, now = {};
  for (const k in EASY) { const v = stance[k] !== undefined ? stance[k] : EASY[k]; base[k] = Array.isArray(v) ? v.slice() : v; now[k] = Array.isArray(v) ? v.slice() : v; }
  let t = 0, act = null, actT = 0, side = 1, wait = 3 + rnd() * 2, last = -1, shift = 0, shiftTo = 0, shiftIn = 2 + rnd() * 2, yaw = 0, pitch = 0;
  const out = { p: now, act: null, k: 0, u: 0, spark: 0, palmUp: 0, string: 0 };
  return {
    stance, out,
    /** Do one of the small things now (tests, and the film). */
    play(name) { act = ACTS[name] || null; out.act = act ? name : null; actT = 0; side = rnd() < 0.5 ? -1 : 1; },
    step(dt, { look = null, still = false } = {}) {
      for (const k in base) { const v = base[k]; if (Array.isArray(v)) for (let i = 0; i < v.length; i++) now[k][i] = v[i]; else now[k] = v; }
      out.k = out.u = out.spark = out.palmUp = out.string = 0;
      if (still) return out;
      t += dt;
      // coming into it: from a little way off, quick at first and settling
      const e = t < 1.15 ? 1 - Math.pow(1 - t / 1.15, 3) : 1;
      if (e < 1 && stance.enter) toward(now, stance.enter, 1 - e);
      // the weight: a slow sway, and now and then a real shift, settled into over a second or two
      if ((shiftIn -= dt) <= 0) { shiftIn = 5 + rnd() * 6; shiftTo = shiftTo > 0.1 ? -rnd() * 0.5 : 0.35 + rnd() * 0.65; }
      shift += (shiftTo - shift) * (1 - Math.exp(-dt / 0.75));
      const w = shift * -Math.sign(base.hip[2] || 1), sway = Math.sin(t * 0.53 + seed) * 0.6 + Math.sin(t * 0.31) * 0.4;
      now.hip[2] += 0.021 * w + 0.0036 * sway; now.hip[0] += 0.0034 * Math.sin(t * 0.43 + 1); now.hip[1] -= 0.003 * Math.abs(w);
      now.roll += 3.6 * w; now.bend -= 4.2 * w; now.twist += 1.8 * Math.sin(t * 0.37 + 2) + 2.4 * w; now.head += 3.5 * Math.sin(t * 0.29) + 2 * Math.sin(t * 0.71 + 2) - 2 * w; now.tilt += 1.4 * Math.sin(t * 0.47 + 1);
      { const g = Math.sin(t * 0.61 + 0.5), f = Math.sin(t * 0.49 + 2.4); if (!stance.lOn) { now.lh[0] += 0.004 * g; now.lh[1] += 0.0015 * f; } if (!stance.rOn) now.rh[0] += 0.004 * f; } // the arms hang, they are not hung up
      // something worth looking at: the head first, the shoulders after it
      const a = 1 - Math.exp(-dt / 0.32), b = 1 - Math.exp(-dt / 0.75);
      yaw += ((look ? look.yaw : 0) - yaw) * a; pitch += ((look ? look.pitch : 0) - pitch) * a;
      out.turn = (out.turn || 0) + ((look ? look.yaw : 0) - (out.turn || 0)) * b;
      now.head += deg(yaw) * 0.95; now.nod += deg(pitch) * 0.85; now.twist += deg(out.turn) * 0.42;
      if (look) wait = Math.max(wait, 1.5);
      if (act) {
        actT += dt;
        const u = actT / act.secs;
        if (u >= 1) { act = null; out.act = null; wait = 8 + rnd() * 7; }
        else {
          const k = sm(u / 0.26) * sm((1 - u) / 0.30);
          out.k = k; out.u = u;
          add(now, act.add(u, k, side));
          if (act.spark) { out.spark = sm((u - 0.18) / 0.18) * sm((0.92 - u) / 0.16); if (stance.lShape !== 'cast') { if (!stance.lOn) toward(now, PALM_UP, k); out.palmUp = k; } }
          if (act.string) out.string = k;
        }
      } else if ((wait -= dt) <= 0) {
        const list = stance.acts || ['look']; let i = Math.floor(rnd() * list.length); if (i === last && list.length > 1) i = (i + 1) % list.length; last = i;
        this.play(list[i]);
      }
      return out;
    },
  };
}

const v1 = new Vector3(), v2 = new Vector3(), v3 = new Vector3(), va = new Vector3(), vb = new Vector3(), vc = new Vector3(), m1 = new Matrix4(), m2 = new Matrix4(), q1 = new Quaternion(), q2 = new Quaternion();
const FORE = 0.016; // the hips ahead of where the file has them: over the instep, not the ankle
/** A turn that carries +X to `along` and +Y to `up` (unit vectors, `along` made square to `up`). */
const m2q = (along, up, out) => { const x = along.clone().addScaledVector(up, -along.dot(up)).normalize(); return out.setFromRotationMatrix(new Matrix4().makeBasis(x, up, new Vector3().crossVectors(x, up))); };
/** A foot tipped onto its ball by `a` radians, along `way`. */
const heelTurn = (way, a, out) => out.setFromAxisAngle(new Vector3().crossVectors(way, UP), -a);
/** A foot's sole in its bone's space: from the body itself (P.soles, given by the rig), or, for a bare skeleton, as the file stands. */
function soleOf(P, n) {
  P.soleFrames = P.soleFrames && P.soleFrames.from === P.soles ? P.soleFrames : { from: P.soles };
  if (P.soleFrames[n]) return P.soleFrames[n];
  const b = P.bone(`${n}_Foot`), toe = P.bone(`${n}_ToeBase`).position.clone(), scale = b.getWorldScale(new Vector3()).x;
  let pts = P.soles && P.soles[n], up;
  if (pts) {
    up = new Vector3().crossVectors(pts[1].clone().sub(pts[0]), pts[2].clone().sub(pts[0])).normalize();
    if (up.dot(pts[0]) > 0) up.negate(); // (the ankle is above its sole)
  } else {
    const turn = P.bindTurn(`${n}_Foot`).invert(), at = (x, y) => new Vector3(x, y, 0).applyQuaternion(turn).multiplyScalar(1 / scale);
    up = new Vector3(0, 1, 0).applyQuaternion(turn); const y = P.ground0 - P.ankle; pts = [at(-0.02 * P.H, y), at(P.foot, y), at(P.foot, y)];
  }
  const high = -pts[0].dot(up), way = toe.clone().addScaledVector(up, -toe.dot(up)).normalize();
  return (P.soleFrames[n] = { pts, up, way, high, scale, ball: (pts[1].dot(way) + pts[2].dot(way)) / 2 });
}
const flat = (v) => { v.y = 0; return v.normalize(); };
const vec = (a, o) => o.set(a[0], a[1], a[2]).normalize();
/** Turn a hand so its fingers lie along `along` and its palm faces `palm` (model space, unit vectors). */
function turnHand(P, side, along, palm) {
  va.copy(palm).addScaledVector(along, -palm.dot(along)).normalize();
  m1.makeBasis(along, va, vb.crossVectors(along, va));
  v2.set(0, 0, side === 'L' ? -1 : 1); v3.set(0, -1, 0);
  m2.makeBasis(v2, v3, vc.crossVectors(v2, v3)).transpose();
  q1.setFromRotationMatrix(m1.multiply(m2)).multiply(P.bindQ[side]);
  const b = P.bone(`${side}_Hand`);
  b.quaternion.copy(b.parent.getWorldQuaternion(q2).invert().multiply(q1));
  b.updateMatrixWorld(true);
}
/** Turn a hand so that what it holds runs along `hole` out of the thumb's side, the wrist cocked no further than a wrist goes. */
function turnGrip(P, side, hole) {
  const fore = P.pos(`${side}_Hand`, new Vector3()).sub(P.pos(`${side}_Forearm`, v1)).normalize(), h = hole.clone();
  const k = h.dot(fore), most = 0.72;
  if (Math.abs(k) > most) { h.addScaledVector(fore, -k).normalize().multiplyScalar(Math.sqrt(1 - most * most)).addScaledVector(fore, Math.sign(k) * most); }
  const along = fore.addScaledVector(h, -h.dot(fore)).normalize();
  const palm = side === 'R' ? new Vector3().crossVectors(h, along) : new Vector3().crossVectors(along, h);
  turnHand(P, side, along, palm);
}
const point = (P, a, o) => o.copy(P.origin).addScaledVector(FWD, a[0] * P.H).addScaledVector(UP, a[1] * P.H).addScaledVector(RIGHT, a[2] * P.H);

/**
 * Pose the body P (bodypose.js, on a copy of the hero's own skeleton at rest) by one moment's numbers. hold: what is in each hand,
 * { main, off }: { side, kind: 'blade' | 'staff' | 'bow', z0, z1: its ends along itself from its grip, r: its handle, all in the model's own units }. palms: where a handle lies in
 * each hand, in the hand's space. Fills `out`: each weapon's place { pos, dir, edge, plant }.
 */
export function standPose(P, S, o, hold, palms, out) {
  const p = o.p;
  if (!P.origin) {
    P.reset(null);
    P.origin = P.pos('Hip').clone(); P.origin.y = P.ground0;
    P.ankle = (P.pos('L_Foot').y + P.pos('R_Foot').y) / 2;
    P.foot = P.pos('L_ToeBase').distanceTo(P.pos('L_Foot')); P.slope = Math.asin(Math.max(-1, Math.min(1, (P.pos('L_ToeBase').y - P.pos('L_Foot').y) / P.foot)));
    P.bindQ = { L: P.bindTurn('L_Hand'), R: P.bindTurn('R_Hand') };
  }
  P.reset(null);
  // (2.37.0) Ko Ko, 24 Dec: "feet is not flat on the ground, and center of balance is off". Measured (24 stances): soles from 4 cm under the
  // floor to 7 above it, tipped up to 4 cm to a side, and every trunk leaning back, the head 5 to 9 cm behind the weight. Now the sole itself
  // is laid on the floor (articulation.js solesOf), the hips go over the standing foot's instep, the leg under them is as long as a leg
  // is, and the head is over the hips.
  P.hips([p.hip[0] + FORE, p.hip[1], p.hip[2]]);
  P.rot('Hip', UP, p.yaw); P.rot('Hip', flat(P.axis('Hip', RIGHT)), p.pitch); P.rot('Hip', P.axis('Hip', FWD), p.roll);
  const feet = {};
  for (const [n, sign] of [['L', -1], ['R', 1]]) {
    const f = n === 'L' ? p.lf : p.rf, yaw = n === 'L' ? p.lfYaw : p.rfYaw, heel = n === 'L' ? p.lfHeel : p.rfHeel, knee = n === 'L' ? p.kneeL : p.kneeR;
    const a = R(-sign * yaw), way = new Vector3(Math.cos(a), 0, -Math.sin(a)), F = soleOf(P, n), at = point(P, [f[0], 0, f[1]], new Vector3());
    // the foot's turn: its sole's normal up, its length along the way it points (and the heel raised by turning about the ball)
    const turn = heelTurn(way, R(heel), new Quaternion()).multiply(m2q(way, UP, new Quaternion()).multiply(m2q(F.way, F.up, q2).invert()));
    at.y = P.ground0 + (heel ? Math.max(...F.pts.map((q) => -v1.copy(q).multiplyScalar(F.scale).applyQuaternion(turn).y)) : F.high * F.scale);
    if (heel) at.addScaledVector(way, F.ball * F.scale * (1 - Math.cos(R(heel))));
    feet[n] = { at, turn, k: a - R(sign * knee) };
  }
  { // the hips as high as the standing leg holds them (both, when the weight is on both), and by what the moment adds
    let up = Infinity;
    for (const n of ['L', 'R']) {
      if (Math.abs(p.hip[2]) > 0.02 && (n === 'L') === p.hip[2] > 0) continue;
      const j = P.pos(`${n}_Thigh`, v1), long = (j.distanceTo(P.pos(`${n}_Calf`, v2)) + v2.distanceTo(P.pos(`${n}_Foot`, v3))), a = feet[n].at, d2 = (j.x - a.x) ** 2 + (j.z - a.z) ** 2;
      const most = Math.sqrt(Math.max(0, (long * 0.9985) ** 2 - d2)), want = Math.sqrt(Math.max(0, (long * 0.993) ** 2 - d2)) + (p.hip[1] - (S.hip ? S.hip[1] : EASY.hip[1])) * P.H;
      up = Math.min(up, a.y + Math.min(most, want) - j.y);
    }
    if (Number.isFinite(up)) P.hips([0, up / P.H, 0]);
  }
  for (const n of ['L', 'R']) {
    const { at, turn, k } = feet[n];
    P.step(n, at, P.pos(`${n}_Thigh`, new Vector3()).lerp(at, 0.5).addScaledVector(v2.set(Math.cos(k), 0, -Math.sin(k)), 0.5 * P.H));
    const b = P.bone(`${n}_Foot`);
    b.quaternion.copy(b.parent.getWorldQuaternion(q2).invert().multiply(turn));
    b.updateMatrixWorld(true);
  }
  P.rot('Waist', P.axis('Waist', RIGHT), p.lean * 0.6); P.rot('Spine01', P.axis('Spine01', RIGHT), p.lean * 0.4);
  P.rot('Waist', P.axis('Waist', UP), p.twist * 0.25).rot('Spine01', P.axis('Spine01', UP), p.twist * 0.4).rot('Spine02', P.axis('Spine02', UP), p.twist * 0.35);
  P.rot('Waist', P.axis('Waist', FWD), p.bend * 0.5).rot('Spine01', P.axis('Spine01', FWD), p.bend * 0.3).rot('Spine02', P.axis('Spine02', FWD), p.bend * 0.2);
  // (2.68.0) the chest open and the shoulders back. Ko Ko, 26 Dec 2026: "feminine model's body is too hunched forward, entire posture needs to be fixed to look more confident"
  { const open = p.open ?? 11; P.rot('Spine02', P.axis('Spine02', RIGHT), open); P.rot('L_Clavicle', UP, open * 0.7); P.rot('R_Clavicle', UP, -open * 0.7); }
  { // the head over the hips, a hand's breadth forward or back of it as the stance leans
    const h = P.pos('Head', v1).sub(P.pos('Hip', v2)), want = P.H * (0.002 - 0.0045 * p.lean), up = Math.hypot(h.x, h.y);
    const off = deg(Math.asin(Math.max(-0.4, Math.min(0.4, h.x / up))) - Math.asin(want / up));
    P.rot('Waist', RIGHT, off * 0.55); P.rot('Spine01', RIGHT, off * 0.45);
  }
  P.rot('L_Clavicle', P.axis('Spine02', FWD), p.shrug[0]); P.rot('R_Clavicle', P.axis('Spine02', FWD), -p.shrug[1]);
  // the head: level and to the front whatever the chest does, then where the stance wants it
  for (const [n, share] of [['NeckTwist01', 0.45], ['Head', 1]]) {
    const f = P.axis('Head', FWD), want = p.head;
    let d = want - deg(Math.atan2(-f.z, f.x)); d = Math.max(-55, Math.min(55, d));
    P.rot(n, UP, d * share);
    const g = P.axis('Head', FWD), r = P.axis('Head', RIGHT);
    P.rot(n, flat(r.clone()), (p.nod - deg(Math.asin(Math.max(-1, Math.min(1, g.y))))) * share);
    P.rot(n, P.axis('Head', FWD), (p.tilt + deg(Math.asin(Math.max(-1, Math.min(1, P.axis('Head', RIGHT).y))))) * share);
  }
  // (2.68.0) an arm at rest is never quite straight: "elbows too locked straight which makes the models look too tense"
  const ease = (n, at) => { const a = P.pos(`${n}_Upperarm`, v1), long = a.distanceTo(P.pos(`${n}_Forearm`, v2)) + v2.distanceTo(P.pos(`${n}_Hand`, v3)), d = at.distanceTo(a); if (d > long * 0.95) at.sub(a).multiplyScalar((long * 0.95) / d).add(a); };
  const elbow = (n, e) => P.pos(`${n}_Upperarm`, new Vector3()).addScaledVector(FWD, e[0] * P.H).addScaledVector(UP, e[1] * P.H).addScaledVector(RIGHT, e[2] * P.H);
  const done = {}, bow = hold.main && hold.main.kind === 'bow', kind = hold.main && hold.main.kind;
  for (const key of ['main', 'off']) {
    const h = hold[key], w = h && S[key], res = out[key];
    if (res) res.on = false;
    if (!h || !w || w.sheathed) continue;
    const n = h.side, e = n === 'L' ? p.lElbow : p.rElbow, dir = vec(w.dir, new Vector3()), hole = dir.clone().multiplyScalar(w.flip ? -1 : 1), target = new Vector3(), fist = new Vector3();
    let along = (w.at || 0) / h.unit;
    const tip = w.plant ? point(P, [w.plant[0], 0, w.plant[1]], new Vector3()) : null;
    if (tip) {
      // stood on the ground: the hand goes to its place on it
      const foot = dir.y < 0 ? h.z1 : h.z0;
      if (w.hand) along = foot + ((w.hand * P.H) / Math.abs(dir.y)) * Math.sign(dir.y);
      else if (kind === 'blade') along = Math.max(h.z0 + 0.03 / h.unit, Math.min(0, along));
      fist.copy(tip).addScaledVector(dir, along - foot);
    } else point(P, n === 'L' ? p.lh : p.rh, fist);
    // the wrist from the palm: the way the hand is turned hangs on where the arm comes from, so round again a few times
    const hb = P.bone(`${n}_Hand`), pole = elbow(n, e);
    target.copy(fist);
    for (let i = 0; i < 9; i++) {
      if (!tip) ease(n, target);
      P.reach(n, target, pole);
      turnGrip(P, n, hole);
      v1.copy(palms[n]).applyMatrix4(hb.matrixWorld);
      target.add(v2.copy(fist).sub(v1));
    }
    v1.copy(palms[n]).applyMatrix4(hb.matrixWorld);
    res.on = true; res.along = along; res.side = n; res.flip = !!w.flip; res.bow = kind === 'bow';
    if (tip) { res.tip = (res.tip || new Vector3()).copy(tip); res.foot = dir.y < 0 ? h.z1 : h.z0; } else res.tip = null;
    res.dir = (res.dir || new Vector3()).copy(dir);
    res.edge = w.edge ? vec(w.edge, res.edge || new Vector3()) : null;
    done[n] = true;
  }
  if (S.lHilt && out.stow) {
    // his left hand round the scabbard, the thumb by the guard
    const hole = v1.copy(out.stow.dir).negate().clone(), fist = out.stow.pos.clone().addScaledVector(out.stow.dir, S.lHilt / out.unit), hb = P.bone('L_Hand'), pole = elbow('L', p.lElbow), target = fist.clone();
    for (let i = 0; i < 7; i++) { P.reach('L', target, pole); turnGrip(P, 'L', hole); target.add(v2.copy(fist).sub(v1.copy(palms.L).applyMatrix4(hb.matrixWorld))); }
    done.L = true;
  }
  for (const n of ['L', 'R']) {
    if (done[n]) continue;
    const at = n === 'L' ? p.lh : p.rh, h = n === 'L' ? S.lHand : S.rHand, frame = S[n === 'L' ? 'lOn' : 'rOn'], lift = n === 'L' ? o.palmUp : 0;
    const target = frame ? P.at(frame, n === 'L' ? o.lhOwn || at : at) : point(P, at, new Vector3());
    if (frame && lift > 0) target.lerp(point(P, PALM_UP.lh, v1), lift);
    if (S.over === n && out.main && out.main.on) {
      // laid over the hand that has the pommel
      const o2 = n === 'L' ? 'R' : 'L', hb = P.bone(`${o2}_Hand`);
      hb.updateMatrixWorld(true);
      const top = v1.copy(palms[o2]).applyMatrix4(hb.matrixWorld).clone();
      top.addScaledVector(UP, 0.010 * P.H).addScaledVector(FWD, 0.026 * P.H).addScaledVector(RIGHT, (n === 'L' ? -1 : 1) * 0.030 * P.H);
      P.reach(n, top, elbow(n, n === 'L' ? p.lElbow : p.rElbow));
      turnHand(P, n, new Vector3(0.45, -0.30, n === 'L' ? 0.84 : -0.84).normalize(), new Vector3(-0.75, -0.62, 0).normalize());
      continue;
    }
    ease(n, target);
    P.reach(n, target, elbow(n, n === 'L' ? p.lElbow : p.rElbow));
    const fore = P.pos(`${n}_Hand`, new Vector3()).sub(P.pos(`${n}_Forearm`, v1)).normalize();
    // hanging: on from the forearm, the fingers a little forward and in, the palm to the thigh and a little back
    const s = n === 'L' ? 1 : -1, along = fore.clone().addScaledVector(FWD, 0.10).addScaledVector(RIGHT, 0.05 * s).normalize(), palm = v2.set(-0.42, 0, s).normalize().clone();
    if (h) { along.copy(vec(h.along, v1)); palm.copy(vec(h.palm, v1)); if (frame) { const t = P.turn(frame); along.applyQuaternion(t); palm.applyQuaternion(t); } }
    if (lift > 0) { along.lerp(vec(PALM_UP.lHand.along, v1), lift).normalize(); palm.lerp(vec(PALM_UP.lHand.palm, v1), lift).normalize(); }
    turnHand(P, n, along, palm);
  }
  void bow;
}
