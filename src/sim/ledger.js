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
// (2.122.0) Evened from the floor up. Ko Ko, 1 January 2027: "More difficult classes should be balanced from the skill floor, rather than the skill ceiling, thus rewarding advanced players." The same fights in two more pairs of hands: a first week's
// (test/bench-dps.mjs FLOOR=1) and ones that miss nothing. In a first week's hands every path deals LEDGER_FLOOR; what good play adds is the path's own, more for a hard one, between LEDGER_LOW and LEDGER_HIGH of LEDGER_BEST (the floor gives way
// where one of those bites). Both lines were measured on the table that was even in an average player's hands (LEDGER_MID), so the game as a whole is neither harder nor softer for it.
export const LEDGER_FLOOR = [8020, 42440, 168000, 1166900, 7202000, 54423000];
export const LEDGER_BEST = [12230, 64820, 248560, 1667800, 9540900, 71358800];
export const LEDGER_LOW = 0.9, LEDGER_HIGH = 1.18;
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
// (2.122.0) the Samurai's is gone: his floor is what he is measured on now. And most of the Windrunner's was the finisher: pressed inside Stormborne it ended it (forms.js finaleHeld)
export const LEDGER_PLAYED = { windrunner: 1.1, grovekeeper: 1.1 };
// @ledger-table (tools/ledger.mjs rewrites from here to the end marker)
export const LEDGER = {
  berserker: [0.38, 0.505, 0.606, 0.581, 0.59, 0.493],
  bulwark: [0.347, 0.594, 0.727, 0.684, 0.758, 0.702],
  samurai: [0.462, 0.728, 0.716, 0.578, 0.562, 0.459],
  sharpshooter: [0.493, 0.572, 0.638, 0.353, 0.3, 0.309],
  windrunner: [0.705, 0.589, 0.968, 1.305, 1.138, 0.925],
  grovekeeper: [0.49, 0.749, 0.986, 1.183, 0.903, 0.716],
  assassin: [0.234, 0.321, 0.312, 0.211, 0.217, 0.185],
  shadowdancer: [0.089, 0.189, 0.374, 0.306, 0.205, 0.141],
  corsair: [0.911, 1.445, 1.434, 1.066, 1.055, 1.001],
  pyromancer: [0.383, 0.573, 0.706, 0.566, 0.702, 0.618],
  frostbinder: [0.425, 0.409, 0.446, 0.395, 0.472, 0.358],
  leymage: [0.186, 0.258, 0.284, 0.357, 0.42, 0.347],
  whalesinger: [1.074, 1.005, 1.365, 1.915, 2.138, 1.53],
  soulstitcher: [0.402, 0.394, 0.574, 0.885, 0.934, 0.694],
  dawnwing: [0.737, 0.684, 0.856, 1.207, 1.286, 1.111],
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
  berserker: [0.5, 0.55, 0.61, 0.76, 1, 1.07],
  bulwark: [0.5, 0.5, 0.5, 0.51, 0.7, 0.8],
  samurai: [0.57, 0.58, 0.56, 0.73, 0.89, 0.96],
  sharpshooter: [1.18, 1.09, 1.04, 0.85, 0.7, 0.8],
  windrunner: [1.81, 1.78, 1.78, 1.74, 1.32, 1.08],
  grovekeeper: [2.22, 2.03, 1.19, 0.81, 0.7, 0.8],
  assassin: [1.52, 1.2, 1.31, 1.56, 1.53, 1.35],
  shadowdancer: [2.54, 2.26, 1.65, 1.49, 1.5, 1.35],
  corsair: [1.16, 0.97, 0.93, 1.28, 1.43, 1.35],
  pyromancer: [0.68, 0.8, 0.96, 1.03, 0.79, 0.8],
  frostbinder: [1.15, 1.64, 1.83, 1.53, 1.39, 1.33],
  leymage: [0.55, 0.57, 0.52, 0.79, 1.37, 1.35],
  whalesinger: [0.53, 0.65, 0.66, 0.6, 0.7, 0.8],
  soulstitcher: [0.98, 1.12, 1.17, 1.22, 1.15, 1.13],
  dawnwing: [0.51, 0.62, 0.62, 0.68, 0.8, 0.88],
};
// @field-end
/**
 * (2.121.0) The field's factor is for a pack. Where it is under 1 (a kit made to hit eight at once) it held that kit down on one enemy as well: a quest's leader, an elite, the last one standing, whoever leads in a battle. There a Berserker of 47 dealt half of
 * what the middle path did, and a Shadowdancer twice (found in the battles beside the locals: 65 s against 28). So it comes in with the company an enemy keeps: none of it alone, all of it with four others round. Over 1 it stands as it is: nobody is lowered.
 */
export const crowdFactor = (f, company) => (f < 1 ? 1 + (f - 1) * Math.min(1, Math.max(0, company) / 4) : f);
export function fieldFactor(spec, level) {
  const T = spec && FIELD[spec];
  if (!T) return 1;
  const L = FIELD_LEVELS;
  if (!(level > L[0])) return T[0];
  for (let i = 1; i < L.length; i++) if (level <= L[i]) return T[i - 1] + ((T[i] - T[i - 1]) * (level - L[i - 1])) / (L[i] - L[i - 1]);
  return T[L.length - 1];
}
