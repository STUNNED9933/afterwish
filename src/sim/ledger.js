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
  berserker: [0.384, 0.507, 0.606, 0.558, 0.517, 0.478],
  bulwark: [0.325, 0.581, 0.642, 0.668, 0.696, 0.666],
  samurai: [0.433, 0.694, 0.65, 0.57, 0.529, 0.521],
  sharpshooter: [0.468, 0.581, 0.591, 0.36, 0.303, 0.313],
  windrunner: [0.689, 0.63, 1.024, 1.785, 1.451, 1.143],
  grovekeeper: [0.492, 0.748, 0.934, 1.184, 0.847, 0.701],
  assassin: [0.234, 0.29, 0.3, 0.224, 0.207, 0.169],
  shadowdancer: [0.095, 0.202, 0.393, 0.336, 0.229, 0.148],
  corsair: [0.883, 1.435, 1.437, 0.962, 0.911, 0.914],
  pyromancer: [0.415, 0.61, 0.702, 0.601, 0.697, 0.618],
  frostbinder: [0.406, 0.37, 0.453, 0.421, 0.457, 0.321],
  leymage: [0.195, 0.274, 0.304, 0.359, 0.383, 0.337],
  whalesinger: [1.128, 1.017, 1.37, 1.781, 1.991, 1.682],
  soulstitcher: [0.417, 0.424, 0.61, 0.924, 0.966, 0.788],
  dawnwing: [0.758, 0.716, 0.89, 1.212, 1.303, 1.094],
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
  berserker: [0.5, 0.5, 0.5, 0.6, 0.87, 1.02],
  bulwark: [0.5, 0.5, 0.5, 0.5, 0.7, 0.8],
  samurai: [0.53, 0.61, 0.68, 0.82, 0.92, 1.07],
  sharpshooter: [1.15, 1.11, 1.16, 1.26, 1.04, 0.85],
  windrunner: [1.82, 1.82, 1.76, 2.14, 1.8, 1.35],
  grovekeeper: [1.55, 1.42, 1.19, 0.88, 0.7, 0.8],
  assassin: [2.26, 1.99, 1.55, 1.32, 1.15, 1.12],
  shadowdancer: [2.2, 1.74, 1.51, 1.43, 1.49, 1.35],
  corsair: [1.23, 0.91, 0.79, 0.78, 0.98, 1.06],
  pyromancer: [0.68, 0.91, 0.98, 1.02, 0.97, 0.8],
  frostbinder: [0.95, 1.1, 1.21, 1.74, 1.8, 1.35],
  leymage: [0.66, 0.74, 0.51, 0.5, 0.7, 0.8],
  whalesinger: [0.5, 0.57, 0.66, 0.85, 0.78, 0.8],
  soulstitcher: [0.94, 1.17, 1.46, 1.69, 1.34, 1.07],
  dawnwing: [0.5, 0.5, 0.5, 0.55, 0.71, 0.89],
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
