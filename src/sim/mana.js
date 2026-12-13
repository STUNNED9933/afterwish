// (1.100) Mana. Ko Ko, 13 December 2026: "I would like to add mana into the game ... We should also have mana as a
// new stat, using it as resource for defense for mages (some jobs have mana shield in maple)." He chose: every skill
// costs mana, as in MapleStory (basic attacks and the parry are free); the mages' shield is always on.
//
// How it is sized. A skill's cost comes from its cooldown: a skill that is back sooner costs less each time, so a
// hero casting everything the moment it is ready spends mana at about the same pace whatever the kit, and a hero with
// more skills spends more. With three skills (below the First Job) a fight never runs dry; with all thirteen, casting
// without pause, a hero who is not a mage empties the pool in about half a minute of a long fight and reaches for a
// Mana Potion. Out of a fight it comes back quickly; in a town, at once.
//
// Only data and small pure helpers; the doing is in World (manaCost, manaStep, the cast, hitPlayerCore).
export const MANA = {
  base: 60, per: 9, // the pool a hero of level L has before its class: base + per * (L - 1)
  cls: { warrior: 1, archer: 1.1, rogue: 1.1, mage: 1.8 }, // the class's share of it: a mage has most, and a shield to feed
  rate: 0.001, // a skill's cost: this share of the level's pool for each second of its cooldown
  cdMin: 2, cdCap: 30, // counted between these (so an ultimate on a long cooldown is not the whole pool)
  regenFight: 0.01, // a second, of the hero's most, with a blow given or taken in the last `rest` seconds
  regenRest: 0.06, // out of a fight
  regenTown: 0.34, // in a town: full in three seconds
  rest: 5,
  // The mages' shield: this share of every blow is paid in mana while there is mana, `per` damage for each point
  shield: { share: 0.5, per: 2 },
  // Outside the world (the Ring, a Weekly Echo run) there is no bag: the three draughts held there restore this share of mana too
  draught: 0.35,
};
/** The pool at this level, before the class's share (what costs are measured against). */
export const manaPool = (level) => MANA.base + MANA.per * (Math.max(1, Math.floor(level || 1)) - 1);
/** The most mana a hero of this class and level has. */
export const maxMana = (cls, level) => Math.round(manaPool(level) * (MANA.cls[cls] || 1));
/** What a skill with this cooldown (seconds, as written: no haste) costs a hero of this level. */
export const manaCostOf = (cd, level) => Math.max(1, Math.round(MANA.rate * Math.min(MANA.cdCap, Math.max(MANA.cdMin, cd || 0)) * manaPool(level)));
/** Does this class have the shield? */
export const hasManaShield = (cls) => cls === 'mage';
