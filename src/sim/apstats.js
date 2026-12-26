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

import { on, M_SAME } from './menderpaths.js';
export const AP_STATS = ['str', 'dex', 'int', 'luk'];
export const AP_NAMES = { str: 'STR', dex: 'DEX', int: 'INT', luk: 'LUK' };
export const AP_PER_LEVEL = 5;
export const AP_START = 4;
/**
 * (2.61.0) Up to this level a level's points place themselves, as MapleStory's beginners' do; the first five to place by hand
 * come after the First Job. And points nobody has placed count for this share of what they would in the main stat.
 * A hero's power is measured against one whose points are all placed, so a newcomer who had not found the Stats page
 * yet lost attack with every level: 37 at level 1, 22 at level 2, 9 at level 9.
 */
export const AP_AUTO_UNTIL = 10;
export const AP_FREE = 0.8;
/**
 * What Auto-assign gives the secondary stat each level (the main gets the rest).
 * (2.19.0) None. Ko Ko, 22 December 2026: "maple also auto assigns to main stat, it should be the only correct way".
 * It was one a level, which made Auto-assign about 9% weaker at level 100 than putting everything in the main stat
 * by hand (the stat value is four times the main and once the secondary): the button players are told to trust was
 * the wrong build. A hero's own AP is now measured against this, so an Auto-assigned hero is exactly as strong as one
 * was before; gear's stats and the Sigils' keep the measure they were sized against (`gearRef`), so they are worth
 * what they were.
 */
export const AUTO_SECONDARY = 0;
/** (before 2.19.0) one a level to the secondary: what `gearRef` and the conversion of old saves are built on. */
const OLD_AUTO_SECONDARY = 1;
/** A full reset of AP, in gold: by level (MapleStory sells AP Reset Scrolls; here the trainer does it). */
export const apResetCost = (level) => Math.round(2000 + 60 * level * level);

/** Main and secondary stat: MapleStory's, by the job each subclass is closest to. */
export const JOB_STATS = {
  berserker: ['str', 'dex'], bulwark: ['str', 'dex'], samurai: ['str', 'dex'],
  sharpshooter: ['dex', 'str'], windrunner: ['dex', 'str'], grovekeeper: ['dex', 'str'],
  // (2.19.0) the Corsair is LUK and DEX, as the other two rogues. Ko Ko, 22 December 2026: "gear should work like maple
  // in terms of stat. a set should be equal strength of all classes." It was DEX and STR (MapleStory's pirate), but it
  // wears rogue gear, whose stats are LUK and DEX: the LUK did nothing for it and it found no STR anywhere, so its
  // gear's stats were worth 0.54 where every other subclass's were worth 0.89 (level 100, typical gear).
  assassin: ['luk', 'dex'], shadowdancer: ['luk', 'dex'], corsair: ['luk', 'dex'],
  pyromancer: ['int', 'luk'], frostbinder: ['int', 'luk'], leymage: ['int', 'luk'],
  ...on(M_SAME(['int', 'luk'])), // (the Mender: menderpaths.js, only while it is open)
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

/**
 * (2.19.0) What gear's stat lines (and the Sigils' stat) are measured against: the stat value Auto-assign made at a
 * level before 2.19.0 (4 a level to the main stat, 1 to the secondary), the same for every class. Kept as it was, so a
 * piece of gear is worth to a hero exactly what it was when Auto-assign changed.
 */
export const gearRef = (level) => { const n = Math.max(0, (level | 0) - 1); return 4 * (AP_START + (AP_PER_LEVEL - OLD_AUTO_SECONDARY) * n) + (AP_START + OLD_AUTO_SECONDARY * n); };
/** Gear's (or the Sigils') stats as a share of a hero's power: their stat value against `gearRef`. */
export function gearFactor(stats, level, cls, spec) {
  return statValue(stats, cls, spec) / gearRef(level);
}

/**
 * (2.19.0) A save from before Auto-assign changed, brought over once (`apV` 3 in the save). Returns { ap, how }:
 *   'auto'     the AP stood as the old Auto-assign left it (the secondary one a level, nothing in the other two): the
 *              secondary's points go to the main stat, which is what the button does now. No one loses by it.
 *   'corsair'  a Corsair, whose stats are LUK and DEX now: every point placed goes to LUK.
 *   'hand'     placed by hand some other way: left exactly as it is (the hero gets an AP Reset Scroll to redo it).
 * `was`: the main and secondary stat the hero had before (a Corsair's were DEX and STR).
 */
export function convertAp(ap, level, cls, spec) {
  const was = spec === 'corsair' ? ['dex', 'str'] : mainStats(cls, spec), [main, sec] = was, now = mainStats(cls, spec);
  const out = { ...ap };
  const placed = AP_STATS.reduce((n, k) => n + (ap[k] - AP_START), 0);
  if (spec === 'corsair') {
    for (const k of AP_STATS) out[k] = AP_START;
    out[now[0]] += placed;
    return { ap: out, how: 'corsair' };
  }
  const others = AP_STATS.filter((k) => k !== main && k !== sec).every((k) => ap[k] === AP_START);
  const inSec = ap[sec] - AP_START;
  // the old button filled the secondary to one a level, then the main: a fifth of what is placed, when last pressed
  if (others && inSec > 0 && inSec * AP_PER_LEVEL === placed * OLD_AUTO_SECONDARY) {
    out[main] += inSec; out[sec] = AP_START;
    return { ap: out, how: 'auto' };
  }
  return { ap: out, how: inSec > 0 || !others ? 'hand' : 'auto' };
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
