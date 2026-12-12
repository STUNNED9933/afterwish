// (1.94) The Use tab: potions you carry, and the tokens that make the bags bigger.
//
// Ko Ko, 12 December 2026: "bag size can be unlocked from events just like maple (bag size increase token) I also
// want health potions to be consumables that players can pick up or craft (new tab in inventory). this tab will be
// like the use tab in maplestory, which will also need tokens to expand the bag size."
//
// How it fits what was there. A hero has a belt of three draughts (CONFIG.MAX_POTIONS), drunk with the potion key, 8
// seconds apart; every boss is balanced on three. That stays. What changes is where the belt is filled from:
//   - in a town the belt is still filled for nothing, as it always was (so nobody is worse off than before);
//   - out in the world, a few seconds after a fight, the belt fills itself from the potions in the Use tab.
// So potions carried are how long a hero can stay out, not how many can be drunk in one fight. They are found on
// enemies and in chests, bought from a town's provisioner, and brewed there into Greater ones.
//
// The Use tab has a few slots; each holds one kind, stacked. A Use Token adds slots; a Bag Token adds gear-bag slots.
// Tokens come from world events (a meteor, a shrine, a Breach seen through) and the festival stall: never bought with
// money, and each is used the moment it is got. Only data and small pure helpers; the doing is in World.
import { CONFIG } from '../config.js';

export const USE = {
  potion: { name: 'Health Potion', heal: 0.35, stack: 20, color: '#ff6a7a', desc: 'Heals 35% of your health when drunk from the belt. Carried here, it refills your belt a few seconds after a fight.' },
  greater: { name: 'Greater Health Potion', heal: 0.55, stack: 20, color: '#ffb04a', desc: "Heals 55% of your health. Brewed by a town's provisioner from two Health Potions and a little scrap; Storied enemies and bosses carry one now and then." },
};
export const USE_IDS = Object.keys(USE);

/** The Use tab's slots: `base` to start, `per` more for each Use Token, `max` at most. */
export const USE_SLOTS = { base: 4, per: 2, max: 12 };
/** The gear bag: `per` more slots for each Bag Token, `max` more at most (on top of CONFIG.BAG_SIZE). */
export const BAG_TOKEN = { per: 4, max: 24 };
/** The belt out in the world: `wait` seconds after the last blow given or taken, then one draught every `every`. */
export const BELT = { wait: 5, every: 1.5 };
/** What a new hero (and a hero from before) starts with. */
export const USE_START = { potion: 5 };
/**
 * What enemies carry. `foe`: the chance on an ordinary enemy no more than `near` levels under the hero; `elite`: on
 * an elite; a Storied enemy always has one, and a Greater one `storiedGreater` of the time; a boss has `boss`.
 */
export const USE_DROP = { foe: 0.03, near: 8, elite: 0.25, storiedGreater: 0.25, boss: { potion: 2, greater: 1 } };
/** A chest that fills the belt also holds these. */
export const USE_CHEST = { gilded: { potion: 1 }, radiant: { potion: 2, greater: 1 } };
/** A world event seen through: the chance of a token (the first one a hero sees through always gives one). */
export const TOKEN = { chance: 0.15 };

/** A Health Potion's price at a provisioner, in gold, for a hero of this level. */
export const potionPrice = (level) => 20 + 3 * Math.max(1, Math.floor(level || 1));
/** Brewing one Greater Health Potion: Health Potions and scrap. */
export const BREW = { potions: 2, scrap: (level) => 5 + Math.floor(Math.max(1, level || 1) / 5) };

/** How many slots this hero's Use tab has. */
export const useSlots = (p) => Math.min(USE_SLOTS.max, USE_SLOTS.base + ((p && p.usePlus) || 0));
/** How many of a kind this hero carries. */
export const useCount = (p, id) => ((p && p.use) || []).reduce((n, s) => n + (s.id === id ? s.n : 0), 0);
/** How many more of a kind would fit: room on its stacks, and a full stack for each empty slot. */
export function useRoom(p, id) {
  const U = USE[id];
  if (!U || !p) return 0;
  const mine = (p.use || []).filter((s) => s.id === id);
  const free = Math.max(0, useSlots(p) - (p.use || []).length);
  return mine.reduce((n, s) => n + Math.max(0, U.stack - s.n), 0) + free * U.stack;
}
/** Put up to `n` of a kind in the Use tab; returns how many went in. */
export function useAdd(p, id, n) {
  const U = USE[id];
  if (!U || !p || !(n > 0)) return 0;
  if (!Array.isArray(p.use)) p.use = [];
  let left = Math.floor(n);
  for (const s of p.use) {
    if (s.id !== id || left <= 0) continue;
    const add = Math.min(left, U.stack - s.n);
    if (add > 0) { s.n += add; left -= add; }
  }
  while (left > 0 && p.use.length < useSlots(p)) {
    const add = Math.min(left, U.stack);
    p.use.push({ id, n: add });
    left -= add;
  }
  return Math.floor(n) - left;
}
/** Take up to `n` of a kind out (from its smallest stack first, so slots come free); returns how many came out. */
export function useTake(p, id, n) {
  if (!p || !Array.isArray(p.use) || !(n > 0)) return 0;
  let left = Math.floor(n);
  const mine = p.use.filter((s) => s.id === id).sort((a, b) => a.n - b.n);
  for (const s of mine) {
    if (left <= 0) break;
    const take = Math.min(left, s.n);
    s.n -= take; left -= take;
  }
  p.use = p.use.filter((s) => s.n > 0);
  return Math.floor(n) - left;
}
/** A saved Use tab made safe: known kinds, whole stacks within their size, no more slots than the hero has. */
export function cleanUse(list, slots) {
  const out = [];
  for (const s of Array.isArray(list) ? list : []) {
    if (!s || !USE[s.id] || out.length >= slots) continue;
    const n = Math.max(0, Math.min(USE[s.id].stack, Math.floor(Number(s.n) || 0)));
    if (n > 0) out.push({ id: s.id, n });
  }
  return out;
}
/** The kind the belt draws next: what is on it while any is left, else the hero's choice if carried, else whatever is. */
export function beltKindNext(p) {
  if (p.potions > 0 && USE[p.potionKind]) return p.potionKind;
  if (USE[p.beltPref] && useCount(p, p.beltPref) > 0) return p.beltPref;
  return USE_IDS.find((id) => useCount(p, id) > 0) || null;
}
export const BELT_SIZE = () => CONFIG.MAX_POTIONS;
