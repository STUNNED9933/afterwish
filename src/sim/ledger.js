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
export const LEDGER_RUNGS = [
  { level: 30, rarity: 2, plus: 0, job: 0 },
  { level: 60, rarity: 3, plus: 0, job: 1 },
  { level: 100, rarity: 4, plus: 5, job: 1 },
  { level: 150, rarity: 5, plus: 5, job: 1 },
  { level: 200, rarity: 6, plus: 10, job: 1 },
];
export const LEDGER_BAND = 0.12;
// (2.37.0) What the middle of the twelve dealt at each rung in 2.36.0, on the same fights: the fit aims here, so evening the kits among
// themselves can never move the whole game (enemies' health is set against it). Change it only when all of them are meant to hit harder or softer.
export const LEDGER_MID = [8160, 42830, 1129600, 6504300, 48713300];
// Kits whose two minutes hang on a roll of the dice (the Sharpshooter's dragon waking, the Corsair's luck): the same
// fights measured twice over other seeds moved them 20 to 30% (tools/ledger.mjs SEED0=30), so their band is wider
export const LEDGER_NOISY = { sharpshooter: 0.35, corsair: 0.3, shadowdancer: 0.2 /* (2.38.0) how often his eclipse finds the boss in the open: 84 to 105% on the same table */ };
export const LEDGER_SPECS = ['berserker', 'bulwark', 'samurai', 'sharpshooter', 'windrunner', 'grovekeeper', 'assassin', 'shadowdancer', 'corsair', 'pyromancer', 'frostbinder', 'leymage'];
// @ledger-table (tools/ledger.mjs rewrites from here to the end marker)
export const LEDGER = {
  berserker: [0.741, 1.02, 1.106, 1.14, 1.002],
  bulwark: [0.669, 1.112, 1.054, 1.141, 1.126],
  samurai: [0.624, 0.787, 0.732, 0.92, 1.003],
  sharpshooter: [0.497, 0.573, 0.846, 0.555, 0.669],
  windrunner: [0.554, 0.51, 1.578, 1.01, 0.847],
  grovekeeper: [1.103, 1.741, 1.861, 1.522, 1.347],
  assassin: [0.266, 0.407, 0.24, 0.24, 0.216],
  shadowdancer: [0.077, 0.155, 0.314, 0.197, 0.159],
  corsair: [0.565, 0.502, 1.339, 1.371, 1.061],
  pyromancer: [0.619, 0.75, 0.809, 0.917, 0.809],
  frostbinder: [0.894, 0.825, 0.802, 0.975, 1.24],
  leymage: [0.467, 0.468, 0.503, 0.499, 0.448],
};
// @ledger-end

/** The ledger's factor for a subclass at a level (1 with none, or no subclass yet). */
export function ledgerFactor(spec, level) {
  const T = spec && LEDGER[spec];
  if (!T) return 1;
  const R = LEDGER_RUNGS;
  if (!(level > R[0].level)) return T[0];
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
  berserker: [1.37, 1.26, 1.16, 1.2, 1.24, 1.13],
  bulwark: [0.56, 0.5, 0.5, 0.5, 0.7, 0.8],
  samurai: [0.7, 0.54, 0.52, 0.67, 0.9, 1.06],
  sharpshooter: [0.7, 0.78, 1.16, 1.29, 1.48, 1.35],
  windrunner: [1.14, 1.33, 1.34, 1.16, 1.49, 1.35],
  grovekeeper: [1.39, 1.21, 0.99, 0.86, 0.7, 0.8],
  assassin: [1.71, 1.51, 1.25, 1.17, 0.8, 0.8],
  shadowdancer: [2.59, 2.8, 2.8, 2.11, 1.53, 1.33],
  corsair: [0.77, 0.7, 0.62, 0.54, 0.7, 0.8],
  pyromancer: [0.79, 0.91, 0.99, 1.03, 0.89, 0.84],
  frostbinder: [0.64, 0.63, 0.68, 0.61, 0.7, 0.8],
  leymage: [1.56, 2.05, 2.39, 2.8, 1.8, 1.35],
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
