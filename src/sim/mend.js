// (1.104) Mend: a skill's small chance to restore health (and, for a mage, mana). Ko Ko, 13 December 2026: "i would
// like to delete the lifesteal stat completely as it is too strong. Instead, classes will have certain skills that
// has a small chance to restore a small percentage of their max hp (like maplestory). Some mastery skills can also
// have version of these." and "mages should have chances to restore percentage of max mana on top of certain skills".
//
// How it works. A skill named here rolls once each time it lands (a spin or a volley that lands over and over rolls at
// most once every GATE seconds, so a long spin is not a fountain). A roll that comes up restores `hp` of the hero's most
// health and/or `mp` of their most mana. The rolls come from their own stream (mendRoll), never the world's rng, so
// adding or tuning a chance cannot move anything else in a fight.
//
// Which skills. Each class has one or two (used while it has no subclass, and for any key its subclass keeps). Each
// subclass names its own; a subclass's entry wins over its class's for the same key. Once a hero advances (Job
// Advancement, the "mastery"), their subclass's skills here grow by JOB_MEND.
//
// The sizes, against the lifesteal they replace: the cap was 25% of basic attacks with a budget of 15% of health a
// second. A busy hero now mends about 1 to 2% of their health a second at most, from the skills they press, not from
// gear: enough to be felt in a long fight, never enough to stand in a boss's blows.

import { on, M_SAME } from './menderpaths.js';
export const GATE = 0.6; // seconds between two rolls of the same skill

/** chance: 0..1 a roll. hp, mp: a share of the hero's most health / mana restored when it comes up. */
export const CLASS_MEND = {
  warrior: { q: { chance: 0.15, hp: 0.02 } }, // Cleave
  archer: { z: { chance: 0.12, hp: 0.02 } }, // Snap Shot
  rogue: { q: { chance: 0.15, hp: 0.02 } }, // Mercy Stroke
  mage: { q: { chance: 0.2, mp: 0.03 }, z: { chance: 0.12, hp: 0.02 } }, // Fire Bolt (mana), Spark Lance
};

export const SPEC_MEND = {
  berserker: { q: { chance: 0.2, hp: 0.03 } }, // Bloodletter
  bulwark: { w: { chance: 0.15, hp: 0.03 } }, // Whirlwind
  samurai: { q: { chance: 0.12, hp: 0.02 } }, // Iai Slash
  sharpshooter: { q: { chance: 0.15, hp: 0.03 } }, // Ricochet
  windrunner: { q: { chance: 0.15, hp: 0.03 } }, // Headwind
  grovekeeper: { w: { chance: 0.25, hp: 0.04 } }, // Spirit Song
  assassin: { q: { chance: 0.25, hp: 0.04 } }, // Shadowstrike
  shadowdancer: { q: { chance: 0.12, hp: 0.02 } }, // Starglass Kunai
  corsair: { q: { chance: 0.12, hp: 0.02 } }, // Flintlock Shot
  pyromancer: { q: { chance: 0.15, mp: 0.03 }, w: { chance: 0.15, hp: 0.02 } }, // Searing Chain (mana), Line of Fire
  frostbinder: { q: { chance: 0.15, mp: 0.03 }, w: { chance: 0.15, hp: 0.02, mp: 0.02 } }, // Frost Lance (mana), Frozen Orb
  leymage: { q: { chance: 0.1, mp: 0.02 }, w: { chance: 0.2, hp: 0.03 } }, // Ley Bolt (mana), Ley Circle
  ...on(M_SAME({ q: { chance: 0.15, mp: 0.03 }, z: { chance: 0.12, hp: 0.02 } })), // (the Mender: menderpaths.js, only while it is open)
};

/** After Job Advancement: the subclass's own mends land more often and restore more. */
export const JOB_MEND = { chance: 0.1, more: 0.01 };

/** The mend for this skill key, for a hero of this class and subclass (advanced or not), or null. */
/**
 * (gear rework) Without haste a skill comes back two to three times slower, and so mends that much less often: what a
 * mend restores is MEND_MORE times what it was, so a busy hero still mends about as much a second as before.
 */
export const MEND_MORE = 2.2;
export function mendFor(cls, spec, key, advanced = false) {
  const own = spec && SPEC_MEND[spec] && SPEC_MEND[spec][key];
  const m = own || (CLASS_MEND[cls] && CLASS_MEND[cls][key]) || null;
  if (!m) return null;
  const more = (v) => (v ? Math.round(v * MEND_MORE * 1000) / 1000 : 0);
  if (!own || !advanced) return { chance: m.chance, hp: more(m.hp), mp: more(m.mp) };
  return {
    chance: Math.min(0.5, m.chance + JOB_MEND.chance),
    hp: m.hp ? more(m.hp + JOB_MEND.more) : 0,
    mp: m.mp ? more(m.mp + JOB_MEND.more) : 0,
    job: true,
  };
}

/** Every mend a hero has, for the Passives panel: [{ key, chance, hp, mp, job }]. */
export function mendsOf(cls, spec, advanced = false) {
  const keys = new Set([...Object.keys(CLASS_MEND[cls] || {}), ...Object.keys((spec && SPEC_MEND[spec]) || {})]);
  return [...keys].sort().map((key) => ({ key, ...mendFor(cls, spec, key, advanced) }));
}

/** A roll in 0..1 from its own stream: the same step, hero and skill always give the same answer. */
export function mendRoll(step, pid, key, n) {
  let h = (Math.imul(step | 0, 0x9e3779b1) ^ Math.imul((pid | 0) + 1, 0x85ebca6b) ^ Math.imul(key.charCodeAt(0) + 31 * (n | 0), 0xc2b2ae35)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b) >>> 0;
  h = (h ^ (h >>> 16)) >>> 0;
  return h / 4294967296;
}

/** "a 15% chance to restore 3% of your most health" (and/or mana) */
export function mendText(m) {
  const parts = [];
  if (m.hp) parts.push(`${Math.round(m.hp * 100)}% of your most health`);
  if (m.mp) parts.push(`${Math.round(m.mp * 100)}% of your most mana`);
  return `a ${Math.round(m.chance * 100)}% chance to restore ${parts.join(' and ')}`;
}
