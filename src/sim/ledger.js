// (2.15.7) The ledger: the last word on how hard each subclass hits. Ko Ko, 21 Dec 2026: "we need ways to ensure every
// damage is calculated properly so that all characters have an even playing field".
//
// One factor per subclass at each rung of the road (LEDGER_RUNGS: a hero of that level in the gear such a player
// usually has, an average player at the keys: test/bench-dps.mjs AVG=1), set so that every subclass deals the middle
// of the twelve to a boss over two minutes. Between two rungs the factor is the line between them. It multiplies
// everything the hero deals (sim/balance.js classPower and bookPower), so a skill's own numbers keep their shape and
// the kits stay as different as they are; only the total is evened.
//
// Written by `node tools/ledger.mjs --fit` (measure, fit, measure again); never by hand. test/ledger.test.mjs measures
// again and fails when a subclass leaves the band (LEDGER_BAND of the middle) at any rung, so a new skill or a change
// that tips a kit is caught the same day.
import { dPow } from './dmath.js';
import { CONFIG } from '../config.js';
import { MENDER_SPECS } from './menderpaths.js';
export const LEDGER_RUNGS = [
  { level: 30, rarity: 2, plus: 0, job: 0 },
  { level: 60, rarity: 3, plus: 0, job: 1 },
  { level: 80, rarity: 3, plus: 0, job: 1 }, // (2.63.0) halfway: nothing was measured between 60 and 100, and at 80 a Corsair dealt three times what the others did, a Windrunner twice
  { level: 100, rarity: 4, plus: 5, job: 1 },
  { level: 150, rarity: 5, plus: 5, job: 1 },
  { level: 200, rarity: 6, plus: 10, job: 1 },
];
export const LEDGER_BAND = 0.12;
// (2.37.0) What the middle of the twelve dealt at each rung in 2.36.0, on the same fights: the fit aims here, so evening the kits among
// themselves can never move the whole game (enemies' health is set against it). Change it only when all of them are meant to hit harder or softer.
// (2.86.0) Raised by 22%, and nobody hits harder or softer for it on the whole: the bench held every other key back while a finisher waited for the end of its form (test/bench-dps.mjs finaleWait), so what a
// Limit Break is worth was hardly counted. Measured rightly the middle of the twelve stood here already, and some were far from it (a Corsair at 173%, a Shadowdancer at 97%).
export const LEDGER_MID = [9955, 52250, 201300, 1378100, 7935200, 59430200];
// Kits whose two minutes hang on a roll of the dice (the Sharpshooter's dragon waking, the Corsair's luck): the same
// fights measured twice over other seeds moved them 20 to 30% (tools/ledger.mjs SEED0=30), so their band is wider
export const LEDGER_NOISY = { sharpshooter: 0.35, corsair: 0.3, shadowdancer: 0.2 /* (2.38.0) how often his eclipse finds the boss in the open: 84 to 105% on the same table */ };
export const LEDGER_SPECS = ['berserker', 'bulwark', 'samurai', 'sharpshooter', 'windrunner', 'grovekeeper', 'assassin', 'shadowdancer', 'corsair', 'pyromancer', 'frostbinder', 'leymage', ...(CONFIG.MENDER ? MENDER_SPECS : [])];
// (2.84.2) What a bench cannot see: a boss that breaks early pays the kits that open hardest, and these two are the steadiest of the twelve. Even on
// the bench at every length from 60 to 240 s, they took 200 s where the others took 130 to 158 (tools/bossttk.mjs, 12 fights each). So from level 100
// they are fitted this much over the middle; tools/ledger.mjs measures against it.
// (2.85.0) the Samurai: his numbers are for a hand that catches One Breath's ring and dashes back through a Hanging Cut. Ko Ko, trying him: "it seems to be lacking damage or i don't understand his damage rotation well enough"
export const LEDGER_PLAYED = { windrunner: 1.14, grovekeeper: 1.14, samurai: 1.08 };
// @ledger-table (tools/ledger.mjs rewrites from here to the end marker)
export const LEDGER = {
  berserker: [0.338, 0.438, 0.492, 0.522, 0.502, 0.502],
  bulwark: [0.342, 0.556, 0.65, 0.616, 0.638, 0.696],
  samurai: [0.508, 0.779, 0.787, 0.725, 0.655, 0.636],
  sharpshooter: [0.483, 0.604, 0.614, 0.355, 0.309, 0.36],
  windrunner: [0.728, 0.612, 1.011, 1.52, 1.198, 0.875],
  grovekeeper: [0.722, 1.137, 1.296, 1.609, 1.105, 0.953],
  assassin: [0.252, 0.323, 0.302, 0.258, 0.237, 0.208],
  shadowdancer: [0.111, 0.229, 0.398, 0.33, 0.22, 0.164],
  corsair: [0.708, 1.338, 1.453, 1.045, 1.013, 0.995],
  pyromancer: [0.377, 0.566, 0.663, 0.568, 0.687, 0.654],
  frostbinder: [0.591, 0.513, 0.448, 0.385, 0.503, 0.525],
  leymage: [0.196, 0.251, 0.312, 0.362, 0.383, 0.31],
  whalesinger: [1.498, 1.18, 1.496, 2.021, 2.266, 1.272],
  soulstitcher: [0.567, 0.478, 0.698, 1.093, 1.07, 0.816],
  dawnwing: [0.919, 0.74, 0.963, 1.232, 1.278, 0.989],
};
// @ledger-end

/** The ledger's factor for a subclass at a level (1 with none, or no subclass yet). */
export function ledgerFactor(spec, level) {
  const T = spec && LEDGER[spec];
  if (!T) return 1;
  const R = LEDGER_RUNGS;
  if (!(level > R[0].level)) return T[0];
  for (let i = 1; i < R.length; i++) if (level <= R[i].level) return T[i - 1] * dPow(T[i] / T[i - 1], (level - R[i - 1].level) / (R[i].level - R[i - 1].level)); // (2.63.0) by ratio, as the shares are: a falling line times a rising one bulged between the rungs
  return T[R.length - 1];
}

// ---- (2.54.0) the field's ledger ------------------------------------------------------------------
// Ko Ko, 25 December 2026: "all z x c skills need to be powerful for both mobbing and bossing while keeping classes to have similar total power budgets for bossing and
// mobbing". The ledger above evens bosses. Three packs of eight took a Frostbinder of level 45 four seconds and a Shadowdancer twenty-three: a kit made of single blows is
// held down by its boss factor in the field too. So one more factor, on ordinary enemies only, set so that the twelve clear the same packs in about the same time.
// Written by `node tools/fieldfit.mjs`, never by hand; test/field.test.mjs measures again.
export const FIELD_LEVELS = [30, 45, 60, 80, 100, 200];
// @field-table
export const FIELD = {
  berserker: [2.1, 1.68, 1.2, 1.01, 1.11, 1.12],
  bulwark: [0.5, 0.5, 0.5, 0.5, 0.7, 0.8],
  samurai: [1.17, 0.58, 0.5, 0.59, 0.76, 0.83],
  sharpshooter: [0.65, 0.72, 1.37, 2.46, 1.8, 1.35],
  windrunner: [1.17, 1.32, 1.68, 2.18, 1.8, 1.35],
  grovekeeper: [2.03, 1.45, 1.17, 0.84, 0.7, 0.8],
  assassin: [2.72, 2.67, 2.42, 1.62, 1.16, 1.11],
  shadowdancer: [2.8, 2.64, 1.99, 1.41, 1.16, 1.12],
  corsair: [0.65, 0.65, 0.67, 0.7, 0.71, 0.8],
  pyromancer: [0.71, 0.9, 1, 1.28, 1.36, 1.25],
  frostbinder: [0.5, 0.56, 0.68, 0.61, 0.7, 0.8],
  leymage: [1.54, 2.17, 3, 3.15, 1.95, 1.35], // (2.80.0) the middle of the twelve moved (the Bulwark was the slowest with a pack, and is the fastest)
  whalesinger: [0.5, 0.5, 0.61, 0.74, 0.72, 0.8],
  soulstitcher: [1.74, 1.32, 1.18, 1.11, 1.33, 1.25],
  dawnwing: [0.5, 0.51, 0.52, 0.59, 0.95, 1.09],
};
// @field-end
export function fieldFactor(spec, level) {
  const T = spec && FIELD[spec];
  if (!T) return 1;
  const L = FIELD_LEVELS;
  if (!(level > L[0])) return T[0];
  for (let i = 1; i < L.length; i++) if (level <= L[i]) return T[i - 1] + ((T[i] - T[i - 1]) * (level - L[i - 1])) / (L[i] - L[i - 1]);
  return T[L.length - 1];
}
