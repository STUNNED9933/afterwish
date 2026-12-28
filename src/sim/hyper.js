// (level 200) Hyper Stats, in place of Wishborne. Ko Ko, 13 December 2026: "we can drop the wishborne system entirely,
// and have the hyper stats system in maple instead (get these points from leveling, each point in same stat like boss
// dmg or crit rate costs more points exponentially, likely not enough to max out everything at level 200, have to wait
// for level cap increase)". Points start at level 100, as MapleStory's do at 140 of 300.
//
// Only data and pure helpers; the World applies them (recalcStats) and spends them (hyperSpend, hyperReset).

/** What each stat level costs: MapleStory's ladder. 550 points take one stat to 15. */
export const HYPER_COST = [1, 2, 4, 8, 10, 15, 20, 25, 30, 35, 50, 65, 80, 95, 110];
export const HYPER_MAX = HYPER_COST.length;
/** The level the points start after, and the points each level past it gives, by band of 20. */
export const HYPER_FROM = 100;
export const HYPER_BANDS = [10, 12, 14, 16, 18];

/**
 * The stats. `per(n)`: what n levels give, in the stat's own unit. `apply(m, v)`: onto the World's mods.
 * Crit Rate and Boss Damage step up after level 5, as MapleStory's do.
 */
export const HYPER = {
  crit: { name: 'Crit Rate', icon: 'hs_crit', unit: '% crit chance', per: (n) => Math.min(n, 5) * 1 + Math.max(0, n - 5) * 2, apply: (m, v) => { m.crit += v; } },
  critDmg: { name: 'Crit Damage', icon: 'hs_critdmg', unit: '% crit damage', per: (n) => n, apply: (m, v) => { m.critMult += v / 100; } },
  boss: { name: 'Boss Damage', icon: 'hs_boss', unit: '% damage to bosses', per: (n) => Math.min(n, 5) * 3 + Math.max(0, n - 5) * 4, apply: (m, v) => { m.bossDmg = (m.bossDmg || 0) + v / 100; } },
  // (level 200) MapleStory's Ignore Defence: 3% a level, each source taking its share of what is left
  ied: { name: 'Armor Penetration', icon: 'hs_ied', unit: '% armor penetration', per: (n) => n * 3, apply: (m, v) => { m.ied = 1 - (1 - (m.ied || 0)) * (1 - v / 100); } },
  dmg: { name: 'Damage', icon: 'hs_dmg', unit: '% damage', per: (n) => n * 3, apply: (m, v) => { m.hyperDmg = (m.hyperDmg || 0) + v / 100; } },
  att: { name: 'Attack', icon: 'hs_att', unit: '% attack (spell power for a mage)', per: (n) => n, apply: (m, v) => { m.adPct += v / 100; } },
  hp: { name: 'Health', icon: 'hs_hp', unit: '% health', per: (n) => n * 2, apply: (m, v) => { m.hpPct += v / 100; } },
  mp: { name: 'Mana', icon: 'hs_mp', unit: '% mana', per: (n) => n * 2, apply: (m, v) => { m.mpPct = (m.mpPct || 0) + v / 100; } },
  haste: { name: 'Cooldown Reset', icon: 'hs_haste', unit: '% chance a skill has no cooldown', per: (n) => n * 0.5, apply: (m, v) => { m.cdResetPct = (m.cdResetPct || 0) + v; } },
  guard: { name: 'Guard', icon: 'hs_guard', unit: '% less damage taken', per: (n) => n, apply: (m, v) => { m.dmgTaken = (m.dmgTaken || 0) + v / 100; } },
  exp: { name: 'Bonus EXP', icon: 'hs_exp', unit: '% EXP', per: (n) => n, apply: (m, v) => { m.hyperExp = (m.hyperExp || 0) + v / 100; } },
};
export const HYPER_IDS = Object.keys(HYPER);

/** Points earned by a hero of this level, in all. */
export function hyperPointsAt(level) {
  let pts = 0;
  for (let L = HYPER_FROM + 1; L <= Math.floor(level || 0); L++) pts += HYPER_BANDS[Math.min(HYPER_BANDS.length - 1, Math.floor((L - HYPER_FROM - 1) / 20))];
  return pts;
}
/** Points this many levels of a stat cost, in all. */
export const hyperSpentOn = (n) => HYPER_COST.slice(0, Math.max(0, Math.min(HYPER_MAX, n | 0))).reduce((a, b) => a + b, 0);
/** Points spent across a hero's stats. */
export function hyperSpent(hs) {
  let n = 0;
  for (const k of HYPER_IDS) n += hyperSpentOn(hs && hs[k]);
  return n;
}
/** Points left to spend. */
export const hyperFree = (level, hs) => hyperPointsAt(level) - hyperSpent(hs);
/** The cost of this stat's next level (null at the top). */
export const hyperNextCost = (hs, k) => { const n = (hs && hs[k]) | 0; return n >= HYPER_MAX ? null : HYPER_COST[n]; };

/** A save's Hyper Stats, cleaned: known stats, whole levels 0..15, never more spent than earned (trimmed from the top). */
export function cleanHyper(raw, level) {
  const out = {};
  for (const k of HYPER_IDS) {
    const n = Math.floor(Number(raw && raw[k]) || 0);
    if (n > 0) out[k] = Math.min(HYPER_MAX, n);
  }
  const have = hyperPointsAt(level);
  while (hyperSpent(out) > have) {
    // the most expensive last level goes first
    let top = null;
    for (const k of HYPER_IDS) if (out[k] && (!top || HYPER_COST[out[k] - 1] > HYPER_COST[out[top] - 1])) top = k;
    out[top]--;
    if (!out[top]) delete out[top];
  }
  return out;
}

/** Gold to reset every point (rises with each reset, as MapleStory's does; the first is cheap). */
export const hyperResetCost = (resets) => 10000 * (1 << Math.max(0, Math.min(10, resets | 0))); // whole numbers: the same in every browser

/** "+25% crit chance" */
export const hyperText = (k, n) => `+${HYPER[k].per(n)}${HYPER[k].unit}`;
