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
// (2.125.0) what the best hands may reach, raised by 6 to 14%: Q is over a third of everything now (sim/bossq.js), and weaving it in between the others is what good play is. With the old line half the paths met the rail, and it was a beginner's hands that paid for it.
export const LEDGER_BEST = [12960, 68060, 268440, 1834600, 10876600, 79921900];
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
  berserker: [0.339, 0.478, 0.592, 0.591, 0.581, 0.476],
  bulwark: [0.386, 0.613, 0.751, 0.725, 0.821, 0.774],
  samurai: [0.497, 0.772, 0.804, 0.642, 0.625, 0.536],
  sharpshooter: [0.446, 0.514, 0.556, 0.315, 0.265, 0.264],
  windrunner: [0.574, 0.415, 0.687, 0.94, 0.814, 0.711],
  grovekeeper: [0.484, 0.76, 0.962, 1.229, 0.906, 0.706],
  assassin: [0.236, 0.329, 0.311, 0.191, 0.192, 0.148],
  shadowdancer: [0.089, 0.178, 0.351, 0.242, 0.158, 0.107],
  corsair: [0.819, 1.44, 1.513, 1.156, 1.135, 1.097],
  pyromancer: [0.376, 0.565, 0.698, 0.593, 0.719, 0.659],
  frostbinder: [0.387, 0.357, 0.34, 0.311, 0.363, 0.294],
  leymage: [0.181, 0.246, 0.277, 0.359, 0.416, 0.345],
  whalesinger: [0.89, 0.865, 1.214, 1.735, 2.029, 1.68],
  soulstitcher: [0.414, 0.396, 0.581, 0.921, 0.959, 0.726],
  dawnwing: [0.691, 0.65, 0.8, 1.199, 1.285, 1.164],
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

// ---- (2.122.0) what a follow-up is worth ----------------------------------------------------------
// Ko Ko, 1 January 2027: "Please make sure all overall the classes together with their follow up skills do not fall too far behind others"; and of the follow-ups, the day before: "i like the follow up skills". Measured (tools/followfit.mjs: the same fights with no
// follow-up moves at all): they added 17% to a Bulwark and nothing to half the others, and a Berserker did better without them: a lit key pressed was worth no more than the key he would have pressed anyway. So what a follow-up deals, and the blows that
// come after it for FOLLOW_SECS, is multiplied, path by path, until they add FOLLOW_WORTH to an average player's fight. The ledger is fitted after it, so nobody is stronger for it as a whole: more of it is in the key that lights.
export const FOLLOW_SECS = 2.6, FOLLOW_WORTH = 1.2, FOLLOW_MOST = 4, FOLLOW_FORM = 0; // (in a Limit Break, where they come at every press for some, they are as they were: a Berserker felled Vesper in under half a minute, test/vesper)
export const FOLLOW_SET = { k: 0 }; // (the fit's own: every path's at once)
// @follow-table (tools/followfit.mjs rewrites from here to the end marker)
export const FOLLOW = {
  berserker: [2.42, 2.25, 2.02, 1.91, 2.19, 2.74],
  bulwark: [1.06, 1.17, 1.27, 1.33, 1.3, 1.23],
  samurai: [1.09, 1.2, 1.18, 1.14, 1.32, 1.6],
  sharpshooter: [1.71, 2.07, 2.04, 1.88, 2.08, 2.35],
  windrunner: [3.23, 4, 4, 4, 4, 4],
  grovekeeper: [1.95, 2.26, 2.42, 2.51, 2.59, 2.78],
  assassin: [1.64, 2, 2.14, 2.38, 2.77, 3.02],
  shadowdancer: [1.5, 1.77, 1.93, 2.26, 2.81, 3.12],
  corsair: [3.13, 2.81, 1.96, 1.36, 1.52, 1.93],
  pyromancer: [2.05, 2.19, 2.08, 2.1, 2.23, 2.23],
  frostbinder: [1.96, 2.73, 3.02, 2.84, 2.77, 2.69],
  leymage: [1.77, 2.21, 2.51, 2.5, 2.67, 3.04],
  whalesinger: [2.83, 4, 4, 4, 4, 4],
  soulstitcher: [1.18, 1.56, 1.89, 2.14, 2.39, 2.54],
  dawnwing: [2.25, 3.29, 3.92, 4, 4, 4],
};
// @follow-end
export function followK(spec, level) {
  if (FOLLOW_SET.k) return FOLLOW_SET.k; const T = FOLLOW[spec], R = LEDGER_RUNGS; if (!T) return 1; if (!(level > R[0].level)) return T[0];
  for (let i = 1; i < R.length; i++) if (level <= R[i].level) return T[i - 1] + ((T[i] - T[i - 1]) * (level - R[i - 1].level)) / (R[i].level - R[i - 1].level);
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
  berserker: [0.5, 0.63, 0.81, 0.92, 1.24, 1.34],
  bulwark: [0.5, 0.5, 0.5, 0.5, 0.7, 0.81],
  samurai: [0.65, 0.64, 0.55, 0.62, 0.77, 0.84],
  sharpshooter: [1.23, 1.17, 1.17, 0.97, 0.7, 0.8],
  windrunner: [1.87, 2.01, 2.1, 1.59, 1.08, 0.89],
  grovekeeper: [2.69, 2.4, 1.47, 0.95, 0.71, 0.8],
  assassin: [1.67, 1.32, 1.32, 1.49, 1.56, 1.35],
  shadowdancer: [2.42, 2.11, 1.55, 1.35, 1.37, 1.34],
  corsair: [1.27, 1.1, 1.07, 1.39, 1.72, 1.35],
  pyromancer: [0.75, 0.92, 0.91, 0.88, 0.74, 0.8],
  frostbinder: [1.4, 2.06, 2.18, 1.32, 1.1, 1.07],
  leymage: [0.5, 0.56, 0.74, 1.22, 1.8, 1.35],
  whalesinger: [0.53, 0.62, 0.52, 0.5, 0.7, 0.8],
  soulstitcher: [0.91, 1.02, 0.94, 1.02, 1.04, 1.02],
  dawnwing: [0.51, 0.64, 0.64, 0.72, 0.92, 1.01],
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
