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
// (2.100.0) the Windrunner again, over all twelve and six bosses: 160 and 183 s where the others took about 123 (the Last Step, the Taproot). His arrow comes home to where he is now,
// and his X and C open harder; what was left of the gap is here
export const LEDGER_PLAYED = { windrunner: 1.31, grovekeeper: 1.14, samurai: 1.08 };
// @ledger-table (tools/ledger.mjs rewrites from here to the end marker)
export const LEDGER = {
  berserker: [0.325, 0.475, 0.533, 0.546, 0.53, 0.478],
  bulwark: [0.317, 0.549, 0.615, 0.617, 0.667, 0.694],
  samurai: [0.428, 0.663, 0.634, 0.546, 0.53, 0.54],
  sharpshooter: [0.483, 0.604, 0.614, 0.355, 0.309, 0.36],
  windrunner: [0.736, 0.625, 1.031, 1.822, 1.387, 1.106],
  grovekeeper: [0.519, 0.751, 0.93, 1.175, 0.864, 0.761],
  assassin: [0.252, 0.318, 0.312, 0.243, 0.239, 0.199],
  shadowdancer: [0.111, 0.229, 0.407, 0.331, 0.224, 0.166],
  corsair: [0.96, 1.412, 1.601, 1.146, 1.056, 1.035],
  pyromancer: [0.419, 0.617, 0.741, 0.621, 0.74, 0.684],
  frostbinder: [0.448, 0.427, 0.427, 0.43, 0.484, 0.429],
  leymage: [0.207, 0.286, 0.316, 0.372, 0.394, 0.396],
  whalesinger: [1.19, 1.081, 1.41, 1.847, 2.131, 1.353],
  soulstitcher: [0.489, 0.466, 0.652, 0.996, 1, 0.799],
  dawnwing: [0.798, 0.709, 0.913, 1.199, 1.256, 1.018],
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
// (2.101.0) measured walking from one enemy to the next (tools/fieldfalls.mjs), not standing beside a pack: who was slow is raised all the way to the middle, who was fast comes half the way down
export const FIELD = {
  berserker: [0.84, 0.68, 0.89, 1.51, 1.15, 1.18],
  bulwark: [0.65, 0.62, 0.8, 0.96, 1.1, 1.2],
  samurai: [0.75, 0.7, 0.82, 1.03, 1.06, 1.11],
  sharpshooter: [0.83, 0.89, 1.21, 1.87, 1.54, 1.32],
  windrunner: [1.21, 1.14, 1.02, 1.13, 1.0, 1.08],
  grovekeeper: [1.2, 1.16, 1.03, 0.98, 0.68, 0.72],
  assassin: [1.43, 1.1, 1.21, 1.2, 1.09, 1.16],
  shadowdancer: [2.14, 1.76, 1.8, 1.53, 1.46, 1.56],
  corsair: [0.96, 0.85, 0.88, 0.97, 0.95, 0.92],
  pyromancer: [0.57, 0.65, 0.82, 1.0, 0.9, 0.82],
  frostbinder: [1.15, 1.07, 1.2, 1.62, 1.59, 1.39],
  leymage: [0.73, 0.65, 0.67, 0.87, 0.77, 0.77],
  whalesinger: [1, 1, 1, 1, 1, 1], dawnwing: [1, 1, 1, 1, 1, 1],
  soulstitcher: [2, 1.4, 1.25, 1, 1, 1], // (2.102.0) three at a time is slow going while a pack is eight and her thread is new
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
