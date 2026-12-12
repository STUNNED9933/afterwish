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
// (1.99) The bags, as MapleStory has them. Ko Ko, 13 December 2026: "i would like the bag system to be just like
// maplestory ... Bag expand tokens found in use. Use tab same as gear tab but need more bag expand tokens to expand.
// (48 default slots in both gears and use tab, up to 256). Bag expand tokens to be rarely, mostly from limited time
// events (not the world events) so plays will come back and participate when new events drop. world events can just
// be for materials to do alchemy and craft potions or resources for gear stat reroll". And: "each class will always
// start with 48 ... slots shared by class not account".
//   - The gear tab and the Use tab each start at BAG.base slots and grow to BAG.max, BAG.per at a time.
//   - One Bag Expansion Token, an item in the Use tab: the gear tab takes BAG.cost.gear of them for each BAG.per
//     slots, the Use tab BAG.cost.use.
//   - Tokens come from a limited-time event's shop (so many a hero an event: sim/festival.js) and one at each of
//     the Second, Third and Fourth Job (sim/milestones.js), as MapleStory gives slots on job advancement. Never
//     from a world event, and never for money.
//   - A world event gives Wishbloom (the herb a provisioner brews potions from) and Recasting Sand.
// A hero's bags are that hero's: each class has its own save, so each starts at 48 whatever another class has.
// Only data and small pure helpers; the doing is in World.
import { CONFIG } from '../config.js';

export const USE = {
  potion: { name: 'Health Potion', heal: 0.35, stack: 20, color: '#ff6a7a', desc: 'Heals 35% of your health when drunk from the belt. Carried here, it refills your belt a few seconds after a fight.' },
  greater: { name: 'Greater Health Potion', heal: 0.55, stack: 20, color: '#ffb04a', desc: "Heals 55% of your health. Brewed by a town's provisioner from two Health Potions and a Wishbloom; Storied enemies and bosses carry one now and then." },
  // (1.99) what a provisioner brews with, and what opens bag slots
  herb: { name: 'Wishbloom', stack: 99, color: '#7fe0a0', glyph: 'leaf', desc: "A herb that comes up where a wish has landed. A town's provisioner brews it into potions. World events give it: a meteor, a shrine, a Breach seen through." },
  token: { name: 'Bag Expansion Token', stack: 99, color: '#f2c860', glyph: 'token', desc: 'Opens 8 more slots in a bag, for good: one token for the gear tab, two for the Use tab (the Add slots button under each). From a limited-time event\'s shop, and one at each of the Second, Third and Fourth Job.' },
};
export const USE_IDS = Object.keys(USE);
/** (1.99) The kinds the belt can hold: the ones that heal. */
export const DRINK_IDS = USE_IDS.filter((id) => USE[id].heal > 0);
/**
 * (1.99) The bags: the gear tab and the Use tab each start at `base` slots and grow to `max`, `per` at a time; `cost`:
 * Bag Expansion Tokens for each `per` slots.
 */
export const BAG = { base: 48, max: 256, per: 8, cost: { gear: 1, use: 2 } };
/** (1.99) What a world event seen through gives a hero who was fully part of it: Wishbloom, and Sand as a boss gives. */
export const EVENT_GOODS = { herb: 4, sand: 3 };
/** (1.99) What a token spent before 1.99 opened: a Bag Token four gear slots, a Use Token two. Each comes back as a token. */
export const OLD_TOKEN = { bag: 4, use: 2 };

/** The Use tab's slots ((1.99) the same as the gear tab's: sim BAG). */
export const USE_SLOTS = { base: BAG.base, per: BAG.per, max: BAG.max };
/** The most a tab can gain from tokens. */
export const BAG_PLUS_MAX = BAG.max - BAG.base;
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

/** A Health Potion's price at a provisioner, in gold, for a hero of this level. */
export const potionPrice = (level) => 20 + 3 * Math.max(1, Math.floor(level || 1));
/**
 * (1.99) Brewing at a provisioner, with Wishbloom (it was scrap, which is plentiful): one Wishbloom makes two Health
 * Potions; two Health Potions and a Wishbloom make a Greater one.
 */
export const BREW = { potion: { herb: 1, makes: 2 }, greater: { potions: 2, herb: 1 }, potions: 2 };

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
  if (USE[p.beltPref] && USE[p.beltPref].heal && useCount(p, p.beltPref) > 0) return p.beltPref;
  return DRINK_IDS.find((id) => useCount(p, id) > 0) || null;
}
export const BELT_SIZE = () => CONFIG.MAX_POTIONS;
