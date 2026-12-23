// On guard: how each class stands for a few seconds after a blow, before it relaxes into its idle (rigged.js ready). Until now a hero
// dropped straight out of a fight into standing about. Knees bent, weapon up, breathing, the weight shifting a little from foot to foot; a loop.
// Distances in heights of the model from the ground under them: [forward, up, right]. - yaw and twist turn them to their right.
import { pose } from './fullbody.js';

const D = 2.8, TAU = Math.PI * 2;
const guard = (f) => ({ duration: D, fps: 20, pose(P, t) { const a = (TAU * t) / D; f(P, t, Math.sin(a), 0.5 - 0.5 * Math.cos(2 * a)); } }); // s: the weight, from foot to foot; b: a breath, two to the loop

export const READY_MAGE = {
  mag_ready: guard((P, t, s, b) => pose(P, t, {
    hip: [0.012 * s, -0.06 - 0.008 * b, 0.01 * s], yaw: -16 + 2 * s, twist: -8 - 2 * s, lean: -6 + 2.5 * b, look: -2,
    lf: [0.15, -0.06, 0], lfYaw: 6, rf: [-0.15, 0.085, 0], rfYaw: 44, rfHeel: 8 + 4 * s, kneeR: 6,
    rh: [0.1, 0.6 + 0.008 * b, 0.22], rElbow: [-0.6, -0.3, 0.7],
    lh: [0.24 + 0.01 * s, 0.68 + 0.012 * b, -0.1], lElbow: [-0.2, -0.6, -0.6], palmL: { fingers: [0.6, 0.75, 0.05], palm: [0.6, -0.5, 0.3], w: 0.8 },
  })),
};
export const READY_ROGUE = {
  rog_ready: guard((P, t, s, b) => pose(P, t, {
    hip: [0.02 * s, -0.095 - 0.01 * b, 0.012 * s], yaw: -20 + 3 * s, twist: -8 - 4 * s, lean: -13 + 3 * b, look: -2,
    lf: [0.15, -0.08, 0], lfYaw: 8, lfHeel: 6 - 6 * s, rf: [-0.17, 0.1, 0], rfYaw: 44, rfHeel: 18 + 8 * s, kneeL: 4, kneeR: 8,
    lh: [0.24, 0.65 + 0.012 * b + 0.01 * s, -0.12], rh: [0.11, 0.6 + 0.012 * b - 0.01 * s, 0.2], lElbow: [-0.4, -0.5, -0.7], rElbow: [-0.6, -0.3, 0.7],
    bladeL: [0.55, 0.75, 0.35], bladeR: [0.8, 0.35, -0.2],
  })),
};
export const READY_ARCHER = {
  arc_ready: guard((P, t, s, b) => pose(P, t, {
    hip: [0.012 * s, -0.065 - 0.008 * b, 0.008 * s], yaw: -34 + 2 * s, twist: -12 - 2 * s, lean: -5 + 2.5 * b, look: -2,
    lf: [0.16, -0.065, 0], lfYaw: 4, rf: [-0.15, 0.085, 0], rfYaw: 52, rfHeel: 8 + 5 * s, kneeR: 6,
    lh: [0.26, 0.61 + 0.01 * b, -0.1], lElbow: [-0.1, -0.7, -0.6], rh: [0.16, 0.6 + 0.012 * b, 0.12], rElbow: [-0.6, -0.4, 0.6],
  })),
};
export const READY_WARRIOR = {
  war_ready: guard((P, t, s, b) => pose(P, t, {
    hip: [0.016 * s, -0.08 - 0.009 * b, 0.012 * s], yaw: -24 + 2 * s, twist: -6 - 3 * s, lean: -8 + 3 * b, look: -2,
    lf: [0.17, -0.085, 0], lfYaw: 8, rf: [-0.17, 0.1, 0], rfYaw: 46, rfHeel: 8 + 6 * s, kneeL: 4, kneeR: 8,
    rh: [0.16, 0.58 + 0.012 * b, 0.17], rElbow: [-0.6, -0.4, 0.6], bladeR: [0.78, 0.6 + 0.03 * s, -0.16],
    lh: [0.14, 0.6 + 0.01 * b, -0.17], lElbow: [-0.4, -0.5, -0.7],
  })),
};
