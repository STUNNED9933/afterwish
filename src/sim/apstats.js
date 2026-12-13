// (level 200) MapleStory's stats: STR, DEX, INT and LUK, and Ability Points (AP) to raise them.
//
// Ko Ko, 13 December 2026: "currently there are no real stats like luck dex str or int like maplestory, and ability
// points (for stats) as players level. I would like these to be added into the game ... I would like the damage
// calculations to be as close to maple as possible". He chose MapleStory's way: 5 AP a level, placed by hand or by
// Auto-assign, and a reset for gold; and the full formula.
//
// - Every hero starts with 4 in each stat and gets 5 AP a level (from level 2), as in MapleStory.
// - Each subclass has a main stat and a secondary one (docs/design/level200-build.md, by the MapleStory job each is
//   closest to); before a subclass, the class's. MapleStory's stat value is 4 x main + secondary.
// - Auto-assign does what MapleStory's does: the secondary stat gets a little each level (one AP), the main the rest.
// - The hero's power (`ad`, which every skill's damage reads) is the stat value against what Auto-assign would have
//   made at that level: an auto-assigned hero is exactly as strong as before stats existed (the balance stands), one
//   who builds badly is weaker, and stat lines on gear make a hero stronger, as MapleStory's do.
//
// Only data and pure functions.

export const AP_STATS = ['str', 'dex', 'int', 'luk'];
export const AP_NAMES = { str: 'STR', dex: 'DEX', int: 'INT', luk: 'LUK' };
export const AP_PER_LEVEL = 5;
export const AP_START = 4;
/** What Auto-assign gives the secondary stat each level (the main gets the rest). */
export const AUTO_SECONDARY = 1;
/** A full reset of AP, in gold: by level (MapleStory sells AP Reset Scrolls; here the trainer does it). */
export const apResetCost = (level) => Math.round(2000 + 60 * level * level);

/** Main and secondary stat: MapleStory's, by the job each subclass is closest to. */
export const JOB_STATS = {
  berserker: ['str', 'dex'], bulwark: ['str', 'dex'], samurai: ['str', 'dex'],
  sharpshooter: ['dex', 'str'], windrunner: ['dex', 'str'], grovekeeper: ['dex', 'str'],
  assassin: ['luk', 'dex'], shadowdancer: ['luk', 'dex'], corsair: ['dex', 'str'],
  pyromancer: ['int', 'luk'], frostbinder: ['int', 'luk'], leymage: ['int', 'luk'],
};
/** Before a subclass: the class's own. */
export const CLASS_STATS = { warrior: ['str', 'dex'], archer: ['dex', 'str'], rogue: ['luk', 'dex'], mage: ['int', 'luk'] };
export function mainStats(cls, spec) {
  return (spec && JOB_STATS[spec]) || CLASS_STATS[cls] || ['str', 'dex'];
}

/** AP earned by a level. */
export const apAt = (level) => AP_PER_LEVEL * Math.max(0, (level | 0) - 1);

/** The stats Auto-assign makes at a level, for this class and subclass (all AP placed). */
export function autoStats(level, cls, spec) {
  const [main, sec] = mainStats(cls, spec);
  const out = { str: AP_START, dex: AP_START, int: AP_START, luk: AP_START };
  const n = apAt(level), s = Math.min(n, AUTO_SECONDARY * Math.max(0, (level | 0) - 1));
  out[sec] += s;
  out[main] += n - s;
  return out;
}

/** MapleStory's stat value: 4 x main + secondary (stats as they stand, AP and gear together). */
export function statValue(stats, cls, spec) {
  const [main, sec] = mainStats(cls, spec);
  return 4 * (stats[main] || 0) + (stats[sec] || 0);
}

/** What the hero's power is multiplied by: their stat value against what Auto-assign would make at their level. */
export function statFactor(stats, level, cls, spec) {
  const ref = statValue(autoStats(level, cls, spec), cls, spec);
  return ref > 0 ? statValue(stats, cls, spec) / ref : 1;
}

/** A save's AP, cleaned: { str, dex, int, luk, free }, never more placed than the level gives. */
export function cleanAp(raw, level, cls, spec) {
  if (!raw || typeof raw !== 'object') { const a = autoStats(level, cls, spec); return { ...a, free: 0 }; }
  const out = {};
  let placed = 0;
  for (const k of AP_STATS) { out[k] = Math.max(AP_START, Math.floor(Number(raw[k]) || AP_START)); placed += out[k] - AP_START; }
  const have = apAt(level);
  if (placed > have) { const a = autoStats(level, cls, spec); return { ...a, free: 0 }; }
  out.free = have - placed;
  return out;
}
