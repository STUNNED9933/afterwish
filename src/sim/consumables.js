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
//   - One Bag Expansion Token opens BAG.per more slots in either tab. (2.66.0) It was two for the Use tab; Ko Ko, 26 Dec 2026: "all bag expansion should cost the same number of
//     tokens ... Can you refund the extra tokens already spent": a hero who paid two is given the second back, once (World, `bagOne`).
//   - `etc`: kept with the rest here, shown in the Etc tab, and taking no slot: what is not used by itself (tokens, Wishbloom).
//   - Tokens come from a limited-time event's shop (so many a hero an event: sim/festival.js) and one at each of
//     the Second, Third and Fourth Job (sim/milestones.js), as MapleStory gives slots on job advancement. Never
//     from a world event, and never for money.
//   - A world event gives Wishbloom (the herb a provisioner brews potions from) and Recasting Sand.
// A hero's bags are that hero's: each class has its own save, so each starts at 48 whatever another class has.
// Only data and small pure helpers; the doing is in World.
import { CONFIG } from '../config.js';

// (1.100) Mana, and potions drunk from the bag. Ko Ko, 13 December 2026: "I would like to add mana into the game. This
// will also add mana potions. Also there should only be 1 number on the potion use slot to avoid confusion (it should
// be the number of potions available, which can be changed if player wants to use a different potion). We will need 2
// to be the mana potion. early game potions should restore fixed amount of health and mana, with late game crafted
// potions healing percentages (up to 100%)." He chose: no belt, as in MapleStory; keys 1 and 2 drink straight from the
// Use tab, limited only by a cooldown.
//   - Sold by a provisioner, and carried by enemies: four sizes of Health Potion and four of Mana Potion, each a
//     fixed amount (`hp`, `mp`), each sold from a level on (`level`) at a set price.
//   - Brewed from Wishbloom: the Wishbloom Elixir (half of both) and the Wishing Elixir (all of both).
// A slot's number is how many of its kind are carried. `hp`/`mp`: a fixed amount; `hpPct`/`mpPct`: a share of the most.
const P = (name, o) => ({ name, stack: 100, ...o });
export const USE = {
  hp1: P('Small Health Potion', { hp: 150, level: 1, price: 15, color: '#ff8a96' }),
  hp2: P('Health Potion', { hp: 450, level: 20, price: 45, color: '#ff6a7a' }),
  hp3: P('Large Health Potion', { hp: 1000, level: 45, price: 110, color: '#f04860' }),
  hp4: P('Grand Health Potion', { hp: 2000, level: 70, price: 240, color: '#d02848' }),
  // (2.51.1) four more of each for the second hundred levels. The sizes stopped at 70, where the largest gave back a third of a hero's health; by 150 it gave back a
  // tenth, so past 100 nothing carried in a bag could keep a hero in melee on their feet. A third again, at each step of the gear.
  hp5: P('Radiant Health Potion', { hp: 3200, level: 100, price: 520, color: '#c02a70' }),
  hp6: P('Crown Health Potion', { hp: 4500, level: 130, price: 900, color: '#a02a8a' }),
  hp7: P('Summit Health Potion', { hp: 7500, level: 150, price: 1500, color: '#c04a2a' }),
  hp8: P('Highstar Health Potion', { hp: 9500, level: 175, price: 2200, color: '#e8743a' }),
  mp1: P('Small Mana Potion', { mp: 80, level: 1, price: 12, color: '#8ab8ff' }),
  mp2: P('Mana Potion', { mp: 220, level: 20, price: 36, color: '#6a9aff' }),
  mp3: P('Large Mana Potion', { mp: 420, level: 45, price: 90, color: '#4a78f0' }),
  mp4: P('Grand Mana Potion', { mp: 700, level: 70, price: 190, color: '#3058d8' }),
  mp5: P('Radiant Mana Potion', { mp: 900, level: 100, price: 420, color: '#4a40d0' }),
  mp6: P('Crown Mana Potion', { mp: 1150, level: 130, price: 720, color: '#6a3ad0' }),
  mp7: P('Summit Mana Potion', { mp: 1400, level: 150, price: 1200, color: '#2a86c0' }),
  mp8: P('Highstar Mana Potion', { mp: 1750, level: 175, price: 1760, color: '#2ab0b0' }),
  elixir: P('Wishbloom Elixir', { hpPct: 0.5, mpPct: 0.5, brew: { herb: 1, level: 40 }, color: '#ffb04a' }),
  wishing: P('Wishing Elixir', { hpPct: 1, mpPct: 1, brew: { herb: 3, level: 80 }, color: '#f2e27a' }),
  // (2.77.4) Ko Ko, 28 December 2026: "could give a free speed up token (to be added, which can be a drop from bosses or bought from special stores)"
  quickglass: { name: 'Quick Glass', etc: true, stack: 99, color: '#ffc8f0', glyph: 'token', desc: "Finishes one of the Wishkeep's orders at once: press Finish now on the order. Bosses of level 100 and up drop one now and then, and Crake, in Haven, trades them for shards." },
  // (1.99) what a provisioner brews with, and what opens bag slots
  herb: { name: 'Wishbloom', etc: true, stack: 99, color: '#7fe0a0', glyph: 'leaf', desc: "A herb that comes up where a wish has landed. A town's potion shop brews it into elixirs. World events give it: a meteor, a shrine, a Breach seen through." },
  // (19 Dec) From the Cash Shop (cashshop.js; 2.6.5): free for now, one held at a time. No recipe or drop source.
  appearanceVoucher: { name: 'Appearance Voucher', stack: 99, color: '#dfa6ff', glyph: 'voucher', cash: true, desc: 'Every new hero starts with one; more in the Cash Shop. Double-click to change this character’s appearance once. Only a confirmed change uses the voucher.' },
  // (2.38.0) the Ember Road's (sim/emberroad.js): Kindled gear by the chest, and a draught of EXP. Never dropped, sold or traded.
  ember1: { name: 'Ember Chest: weapon', stack: 9, color: '#ff8a3a', glyph: 'chest', keep: true, open: 'emberOpen', desc: 'Double-click to open: a Kindled weapon, forged again at every level you gain.' },
  ember2: { name: 'Ember Chest: helm and chest', stack: 9, color: '#ff8a3a', glyph: 'chest', keep: true, open: 'emberOpen', desc: 'Double-click to open: a Kindled helm and chestpiece, forged again at every level you gain.' },
  ember3: { name: 'Ember Chest: boots and ring', stack: 9, color: '#ff8a3a', glyph: 'chest', keep: true, open: 'emberOpen', desc: 'Double-click to open: Kindled boots and a ring, forged again at every level you gain.' },
  ember4: { name: 'Epic Ember Chest', stack: 9, color: '#b070ff', glyph: 'chest', keep: true, open: 'emberOpen', desc: 'Double-click to open: your whole Kindled set, forged again as Epic.' },
  ember5: { name: 'Mythic Ember Chest', stack: 9, color: '#ff5a5a', glyph: 'chest', keep: true, open: 'emberOpen', desc: 'Double-click to open: your whole Kindled set, forged again as Mythic.' },
  ember6: { name: 'Ancient Ember Chest', stack: 9, color: '#ffd24a', glyph: 'chest', keep: true, open: 'emberOpen', desc: 'Double-click to open: your whole Kindled set, forged again as Ancient.' },
  draught: { name: 'Ember Draught', stack: 20, color: '#ff9a4a', glyph: 'flask', keep: true, open: 'emberDrink', desc: 'Double-click to drink: 50% more EXP for 15 minutes. It runs down only outside towns, and up to an hour can be stored up.' },
  token: { name: 'Bag Expansion Token', etc: true, stack: 99, color: '#f2c860', glyph: 'token', desc: 'Opens 8 more slots in your Gear or Use tab, for good. Click a locked slot there. Crake, in Haven, trades them for shards.' },
};
export const USE_IDS = Object.keys(USE);
/** What a kind restores, in words: "150 health", "half your health and mana". */
export function useSays(id) {
  const U = USE[id];
  if (!U) return '';
  if (U.hp) return `Restores ${U.hp.toLocaleString('en-US')} health.`;
  if (U.mp) return `Restores ${U.mp.toLocaleString('en-US')} mana.`;
  if (U.hpPct) return U.hpPct >= 1 ? 'Restores all of your health and mana.' : `Restores ${Math.round(U.hpPct * 100)}% of your health and mana.`;
  return U.desc || '';
}
for (const id of USE_IDS) if (!USE[id].desc) USE[id].desc = useSays(id) + (USE[id].brew ? ` Brewed at a town's potion shop from ${USE[id].brew.herb === 1 ? 'a Wishbloom' : `${USE[id].brew.herb} Wishbloom`}, from level ${USE[id].brew.level}.` : ` Sold at a town's potion shop from level ${USE[id].level}; enemies carry them too.`);
/** The kinds that restore health, weakest fixed size first and the elixirs last; and those that restore mana. */
export const HP_IDS = USE_IDS.filter((id) => USE[id].hp > 0 || USE[id].hpPct > 0);
export const MP_IDS = USE_IDS.filter((id) => USE[id].mp > 0 || USE[id].mpPct > 0);
/** Everything that is drunk. */
export const DRINK_IDS = USE_IDS.filter((id) => HP_IDS.includes(id) || MP_IDS.includes(id));
/** The sizes sold, weakest first. */
export const HP_SIZES = USE_IDS.filter((id) => USE[id].hp > 0), MP_SIZES = USE_IDS.filter((id) => USE[id].mp > 0);
/** The size of potion for this level: the largest sold at it. `kind`: 'hp' or 'mp'. */
export const sizeFor = (kind, level) => (kind === 'mp' ? MP_SIZES : HP_SIZES).filter((id) => USE[id].level <= Math.max(1, level || 1)).pop();
/**
 * Which kind a slot drinks now. `kind`: 'hp' (key 1) or 'mp' (key 2). The one the hero put on the slot while any is
 * carried; else the largest fixed size carried; else an elixir. Null: nothing carried that would do.
 */
export function slotKind(p, kind) {
  const ids = kind === 'mp' ? MP_IDS : HP_IDS, want = p && (kind === 'mp' ? p.slot2 : p.slot1);
  if (want && ids.includes(want) && useCount(p, want) > 0) return want;
  const sizes = (kind === 'mp' ? MP_SIZES : HP_SIZES).slice().reverse();
  return sizes.find((id) => useCount(p, id) > 0) || ids.find((id) => !sizes.includes(id) && useCount(p, id) > 0) || null;
}
/** How much of each a kind restores for this hero: { hp, mp }. */
export function useRestores(id, maxHp, maxMp) {
  const U = USE[id] || {};
  return { hp: (U.hp || 0) + (U.hpPct || 0) * (maxHp || 0), mp: (U.mp || 0) + (U.mpPct || 0) * (maxMp || 0) };
}
/**
 * (1.100) What a hero carried before: a Health Potion (35%) becomes the Health Potion of the hero's level, one for
 * one; a Greater one (55%) becomes a Wishbloom Elixir, one for one (half of both).
 */
export function migrateUse(list, level) {
  if (!Array.isArray(list)) return list;
  return list.map((s) => (!s ? s : s.id === 'potion' ? { id: sizeFor('hp', level), n: s.n } : s.id === 'greater' ? { id: 'elixir', n: s.n } : s));
}
/**
 * (1.99) The bags: the gear tab and the Use tab each start at `base` slots and grow to `max`, `per` at a time; `cost`:
 * Bag Expansion Tokens for each `per` slots.
 */
export const BAG = { base: 48, max: 256, per: 8, cost: { gear: 1, use: 1 } };
/** (1.99) What a world event seen through gives a hero who was fully part of it: Wishbloom, and Sand as a boss gives. */
export const EVENT_GOODS = { herb: 4, sand: 3 };
/** (1.99) What a token spent before 1.99 opened: a Bag Token four gear slots, a Use Token two. Each comes back as a token. */
export const OLD_TOKEN = { bag: 4, use: 2 };

/** The Use tab's slots ((1.99) the same as the gear tab's: sim BAG). */
export const USE_SLOTS = { base: BAG.base, per: BAG.per, max: BAG.max };
/** The most a tab can gain from tokens. */
export const BAG_PLUS_MAX = BAG.max - BAG.base;
/** The belt out in the world: `wait` seconds after the last blow given or taken, then one draught every `every`. */
/** What a new hero starts with. */
export const USE_START = { hp1: 15, mp1: 10 };
/** (1.100) What a hero from before mana is given, once, in the size for its level: the belt of three, and mana to begin with. */
export const USE_WELCOME = { hp: 3, mp: 8 };
/**
 * What enemies carry, in the size for the enemy's level. `foe`: the chance on an ordinary enemy no more than `near`
 * levels under the hero (a health or a mana potion, evenly); `elite`: on an elite; a Storied enemy always has one of
 * each, and a Wishbloom Elixir `storiedElixir` of the time; a boss has `boss`.
 */
export const USE_DROP = { foe: 0.06, near: 8, elite: 0.35, storiedElixir: 0.25, boss: { hp: 2, mp: 2, elixir: 1, quick: 0.1 } }; // (quick: a Quick Glass, from bosses of 100 and up)
/** A chest that held potions holds these. */
export const USE_CHEST = { gilded: { hp: 1, mp: 1 }, radiant: { hp: 2, mp: 2, elixir: 1 } };
/** A potion's price at a provisioner, in gold. */
export const potionPrice = (id) => (USE[id] && USE[id].price) || 0;
/** (1.100) Brewing at a provisioner: an elixir from Wishbloom alone, from the level it says (USE[id].brew). */
export const BREW_IDS = USE_IDS.filter((id) => USE[id].brew);

/** How many slots this hero's Use tab has. */
export const useSlots = (p) => Math.min(USE_SLOTS.max, USE_SLOTS.base + ((p && p.usePlus) || 0));
/** How many of a kind this hero carries. */
export const useCount = (p, id) => ((p && p.use) || []).reduce((n, s) => n + (s.id === id ? s.n : 0), 0);
/** (2.66.0) How many slots of the Use tab are taken: what the Etc tab shows takes none. */
export const useTaken = (p) => ((p && p.use) || []).reduce((n, s) => n + (USE[s.id] && USE[s.id].etc ? 0 : 1), 0);
/** How many more of a kind would fit: room on its stacks, and a full stack for each empty slot. */
export function useRoom(p, id) {
  const U = USE[id];
  if (!U || !p) return 0;
  if (U.etc) return 1e6;
  const mine = (p.use || []).filter((s) => s.id === id);
  const free = Math.max(0, useSlots(p) - useTaken(p));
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
  while (left > 0 && (U.etc || useTaken(p) < useSlots(p))) {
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
  let taken = 0;
  for (const s of Array.isArray(list) ? list : []) {
    if (!s || !USE[s.id] || (!USE[s.id].etc && taken >= slots) || out.length >= 1000) continue;
    const n = Math.max(0, Math.min(USE[s.id].stack, Math.floor(Number(s.n) || 0)));
    if (n > 0) { out.push({ id: s.id, n }); if (!USE[s.id].etc) taken++; }
  }
  return out;
}
