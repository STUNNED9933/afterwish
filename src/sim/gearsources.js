// (gear rework, stage 4, 14 December 2026) Where gear comes from (docs/design/gear-rework.md, round 3).
//
// Ko Ko: "Farming is for EXP only"; "Gear becomes much harder to get, so every piece feels valuable"; gear "mostly from
// bosses, quests, crafting and shops (some shops trade for the top gear)"; low gear stays useful and goes to an account
// storage for your other characters; "nothing scraps itself away"; Immortal shards are spent at NPCs.
//
//   fields    (2.4) now and then a piece of their area's tier, as MapleStory's monsters drop gear (Ko Ko, 15 Dec 2026:
//             "lack of early game gear. Maybe some mobs can drop low level gear, just like maple"): field gear, weaker
//             than a boss's, a quest's or crafted (one flame line fewer, Epic at best, its anvil cap 3 lower). And their
//             area's Ore (and gold, Sand, potions as before); elites and Storied ones more of both.
//   bosses    a boss out in the world drops one or two pieces of its tier (boss gear: four flame lines, two tiers up)
//             the first time each day it falls to a hero; after that, Ore and Sand. Every boss beaten opens its tier's
//             crafting for that hero.
//   quests    a quest done once gives a piece of its region's tier, as before; one done again and again gives Ore.
//   crafting  any piece of a tier whose boss you have beaten, at the Anvil, for that tier's Ore and gold.
//   shops     the 160 and 180 sets (the Deep's, Caelum's) for Boss Coins, from the Boss Hall and the Deep's and Caelum's
//             bosses. (The 200 set is the Eternal set, forged from Eternal Fragments as before.)
//   chests    gold, potions, Sand and Ore; no gear and no Immortal Fragments.
//   scrapping a piece gives its tier's Ore too.
//   storage   the account's: forty pieces any of its heroes can put in and take out, in a town.
import { GEAR_TIERS, GEAR_SETS, GEAR_SLOTS, tierFor } from './gear.js';

/** The tiers that have Ore (and crafting): all but the Eternal set's. */
export const ORE_TIERS = GEAR_TIERS.filter((t) => t < 200);
export const oreId = (tier) => 'ore' + tier;
/** The Ore an enemy of this level drops: its area's tier (the first tier below level 10). */
export const oreTierOf = (level) => Math.min(180, tierFor(Math.max(10, Math.floor(level || 1))));
/** The Ore misc items, for items.js MISC. */
export const ORE_MISC = Object.fromEntries(ORE_TIERS.map((t) => [oreId(t), {
  name: `${GEAR_SETS[t].name} Ore`,
  desc: `From enemies in ${GEAR_SETS[t].area}, and from scrapping its pieces. Bastian, the Wishkeep's smith, makes ${GEAR_SETS[t].name} gear of it, once that area's boss has fallen to you.`,
  color: '#b9c7a2',
}]));

/** Fields: how much more often Ore falls than gear used to (one Ore a drop), and what elites, Storied enemies and the Wishthief add. */
export const FIELD = { oreMore: 2, elite: { ore: 2 }, rare: { ore: 4 }, thief: { ore: 6 } }; // (Sand from kills is items.js SAND, as before)
/** (2.4) Field gear: the chance a kill drops a piece of its area's tier (an elite, a Storied one, the Wishthief more often). */
export const FIELD_GEAR = { chance: 0.008, elite: 0.08, rare: 0.3, thief: 0.6 };
/** Bosses out in the world: pieces on the first kill of the day (one, or two half the time); after it, Ore. */
export const BOSS_DAY = { pieces: [1, 2], ore: 6 };
/** Repeatable quests: Ore of their tier instead of a piece. */
export const QUEST_ORE = 5;
/** Crafting at the Anvil: Ore and gold for a piece of a tier you have opened (its flames as quest gear: tiers 1 to 5). */
export const CRAFT = { ore: 12, gold: (tier) => Math.round(150 * tier) };
/** The Boss Coin shop: the Deep's and Caelum's sets, a piece for this many coins. */
export const SHOP_GEAR = { 160: 30, 180: 60 };
/** Boss Coins: from the Boss Hall (daily, weekly; Hard pays DIFFS.hard.pay times as many), the Deep's and Caelum's bosses. */
export const COINS = { daily: 2, weekly: 8, deep: 1 };
/** (2.56.0) Gear is made by the keep's smith: the level his trade asks for a tier, and what a piece teaches it; and the same for a cube at the glass bench. */
export const smithNeed = (tier) => (tier < 90 ? 1 : tier < 120 ? 2 : tier < 160 ? 3 : 4);
export const SMITH_XP = 8;
export const GLASS_NEED = { prism: 2, wishglass: 5 };
/** (2.56.0) What Crake, in Haven, gives for Immortal Fragments (world.js trophyTrade). `slot`: the hero chooses one. */
export const TROPHY = [
  { id: 'starfire', cost: 8, level: 1, pic: 'starfire', name: 'Starfire', says: "Rolls a piece's flames again, better than Sand." },
  { id: 'wishglass', cost: 25, level: 1, pic: 'wishglass', name: 'Wishglass', says: "Rolls a piece's Bonus Lines again, up to Mythic." },
  { id: 'ward', cost: 35, level: 1, pic: 'ward', name: 'Anvil Ward', says: 'Stops one break on the Anvil.' },
  { id: 'piece', cost: 80, level: 30, slot: true, pic: 'gearBox', name: "A boss's piece", says: 'For the slot you choose, of the highest level you can wear. A boss carried it: four flames, and better ones.' },
  { id: 'best', cost: 250, level: 70, slot: true, pic: 'fragment', name: "A boss's piece with Immortal flames", says: 'The same, and its flames are certain to be Immortal.' },
];
export const TROPHY_BY_ID = Object.fromEntries(TROPHY.map((t) => [t.id, t]));
/** The account's storage: how many pieces it holds. */
export const STASH_SIZE = 40;
/** Scrapping: Ore of the piece's tier (boss gear twice as much). */
export const SCRAP_ORE = 1;

/** A stash as saved: a list of pieces (anything else is dropped). */
export function cleanStash(raw) {
  const items = raw && Array.isArray(raw.items) ? raw.items.filter((it) => it && typeof it === 'object' && GEAR_SLOTS.includes(it.slot)).slice(0, STASH_SIZE) : [];
  return { items };
}

/**
 * (gear rework, stage 6) Normal and Hard for every boss with a room of its own (MapleStory's Normal and Chaos Zakum).
 * Arriving, once that boss has fallen to a hero there, it waits (nothing in its room can hurt anyone) while the door
 * stone asks: Normal or Hard. Walking up to it or striking it is Normal. Hard: this much more health and damage; its
 * drop once a week: two or three pieces, flames rolled as Starfire rolls them (two tiers up, as boss gear is), and a
 * Starfire.
 */
// (2.50.0) Ko Ko, 24 December 2026: "i think it's okay to 1 shot hard bosses, but it should mean the reward should not be too great if it is dying that quickly
// ... drop gear or resources fitting of their difficulty (drop gear that do not 1 shot it unless fully upgraded, potential cubes only for gear of that level,
// rewards only drop from first kill a day to prevent over farming)". So: one piece of the boss's own tier and one Sealed Prism of it (potentials.js SEALED), for
// the first Hard kill of each boss a day, and nothing after it until tomorrow. The week's first still gives its Starfire. (It was two or three pieces a week,
// then Ore for every kill after.)
export const LAIR_HARD = { hp: 3, dmg: 1.6, pieces: [1, 1], sealed: 1, starfire: 1, near: 12 };
