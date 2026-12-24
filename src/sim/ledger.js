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
  berserker: [0.772, 1.051, 1.056, 1.166, 1.132],
  bulwark: [0.88, 1.23, 1.068, 1.155, 1.137],
  samurai: [0.921, 0.81, 0.747, 0.87, 1.027],
  sharpshooter: [0.533, 0.611, 0.937, 0.669, 0.754],
  windrunner: [0.538, 0.522, 1.633, 1.013, 0.804],
  grovekeeper: [1.356, 1.561, 1.775, 1.458, 1.545],
  assassin: [0.386, 0.46, 0.183, 0.185, 0.175],
  shadowdancer: [0.162, 0.221, 0.378, 0.218, 0.209],
  corsair: [0.892, 0.715, 1.335, 1.289, 1.199],
  pyromancer: [0.677, 0.843, 0.925, 0.995, 0.97],
  frostbinder: [0.986, 0.884, 0.922, 1.01, 1.407],
  leymage: [0.57, 0.603, 0.656, 0.642, 0.562],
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
