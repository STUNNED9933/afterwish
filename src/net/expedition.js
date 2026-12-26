// (2.6.1) Expeditions: the idle loop from level 100 (Ko Ko: "I want the mid-late game to have a more idle game aspect
// apart of the daily/ weekly bossing, e.g when players hit lv 100 and start to hit a power wall that needs immortal gear
// or to upgrade their current gear"; he chose MapleStory's Legion raid over away-hunting, in place of the bounty board).
//
// The account's heroes go out on an expedition of their own: every hero of level 60 or more adds to its strength, and
// the stronger it is the faster Expedition Seals pile up in its chest, by the clock, whether anyone is playing or not,
// until the chest is full (12 hours at first). Collect them, spend them at the camp on what gets a hero over the wall
// (EXP, Immortal Fragments, cubes, anvil scrap and Wards), or on the camp itself: a bigger chest and a faster pace.
// Every so many Seals the expedition pushes on to a new stage, which pays a little more.
//
// Pure rules on a plain state object; the time is passed in. The server keeps each account's state (net/shards.js,
// game-server/server.mjs: expeditions.json); offline, the page keeps this browser's (main.js). Never in the sim.
import { CONFIG } from '../config.js';

export const EXPEDITION = {
  from: 100, // a hero of this level opens it for the account
  heroFrom: 60, // heroes of this level and up count towards its strength
  base: 12, // Seals an hour with one hero at 100...
  perPoint: 0.3, // ...and this much more for each level past 59 of every counting hero (each counts to 200)
  capHours: 12, capPerLvl: 1, // the chest holds this many hours, and an hour more for each camp level
  ratePerLvl: 0.08, // each camp level: 8% faster
  maxLvl: 20,
  stageEvery: 600, stagePct: 0.01, stageMax: 40, // a stage every 600 Seals ever earned: 1% faster each, up to 40
};

/** What the camp sells. `per`: how many a week (Monday, UTC) on this account. `give` is applied to the hero who buys. */
export const EXP_SHOP = [
  { id: 'voucher', name: 'Expedition EXP Voucher', text: 'A quarter of a level, at the level of the hero who reads it.', cost: 60, per: 14, give: { exp: 0.25 } },
  { id: 'fragments', name: '10 Immortal Fragments', text: 'Crake, in Haven, trades gear, Wishglass and Starfire for them.', cost: 70, per: 25, give: { fragments: 10 } },
  { id: 'scrap', name: '300 Anvil Scrap', text: 'For the anvil: every pass costs scrap.', cost: 40, per: 20, give: { scrap: 300 } },
  { id: 'ward', name: 'Anvil Ward', text: 'Stops one break on the anvil.', cost: 150, per: 3, give: { ward: 1 } },
  { id: 'prism', name: 'Dull Prism', text: 'Rolls a piece\'s Bonus Lines again, up to Epic.', cost: 120, per: 5, give: { cube: 'prism', n: 1 } },
  { id: 'wishglass', name: 'Wishglass', text: 'The rarer prism.', cost: 320, per: 2, give: { cube: 'wishglass', n: 1 } },
  { id: 'gold', name: 'Purse of Gold', text: 'Gold for the anvil and the shops: more for a hero of a higher level.', cost: 30, per: 20, give: { gold: 1 } },
];

export const fresh = (now) => ({ v: 1, lvl: 0, at: now, stored: 0, coins: 0, earned: 0, week: weekOf(now), bought: {} });
export const weekOf = (ms) => Math.floor((ms / 86400e3 + 3) / 7); // weeks starting Monday 00:00 UTC

/** The expedition's strength from the account's heroes' levels (an array). */
export function strengthOf(levels) {
  let pts = 0, n = 0;
  for (const L of levels || []) { const l = Math.floor(Number(L) || 0); if (l >= EXPEDITION.heroFrom) { pts += Math.min(200, l) - (EXPEDITION.heroFrom - 1); n++; } }
  return { points: pts, heroes: n };
}
export const stageOf = (S) => Math.min(EXPEDITION.stageMax, Math.floor((S.earned || 0) / EXPEDITION.stageEvery));
/** Seals an hour. */
export function rateOf(S, levels) {
  const E = EXPEDITION, { points } = strengthOf(levels);
  if (!points) return 0;
  return (E.base + E.perPoint * points) * (1 + E.ratePerLvl * (S.lvl || 0)) * (1 + E.stagePct * stageOf(S));
}
export const capHoursOf = (S) => EXPEDITION.capHours + EXPEDITION.capPerLvl * (S.lvl || 0);
export const capOf = (S, levels) => Math.floor(rateOf(S, levels) * capHoursOf(S));
export const upgradeCost = (S) => ((S.lvl || 0) >= EXPEDITION.maxLvl ? null : Math.round(150 * Math.pow(1.45, S.lvl || 0) / 10) * 10);

/** Bring the chest up to `now`. */
export function accrue(S, now, levels) {
  const dt = Math.max(0, Math.min(now - (S.at == null ? now : S.at), 30 * 86400e3));
  S.stored = Math.min(capOf(S, levels), (S.stored || 0) + rateOf(S, levels) * dt / 3600e3);
  S.at = now;
  if (S.week !== weekOf(now)) { S.week = weekOf(now); S.bought = {}; }
  return S;
}

/** Empty the chest into the purse. Returns how many. */
export function collect(S, now, levels) {
  accrue(S, now, levels);
  const n = Math.floor(S.stored);
  S.stored -= n;
  S.coins = (S.coins || 0) + n;
  S.earned = (S.earned || 0) + n;
  return n;
}

/** Buy one of EXP_SHOP. Returns the item (its `give` for the caller to hand over), or { no }. */
export function buy(S, id, now) {
  const it = EXP_SHOP.find((x) => x.id === id);
  if (!it) return { no: 'That is not sold here.' };
  if (S.week !== weekOf(now)) { S.week = weekOf(now); S.bought = {}; }
  if ((S.bought[id] || 0) >= it.per) return { no: `That's all of those this week (${it.per}). More on Monday.` };
  if ((S.coins || 0) < it.cost) return { no: `It costs ${it.cost} Seals (you have ${Math.floor(S.coins || 0)}).` };
  S.coins -= it.cost;
  S.bought[id] = (S.bought[id] || 0) + 1;
  return it;
}

/** Raise the camp a level. Returns the new level, or { no }. */
export function upgrade(S) {
  const c = upgradeCost(S);
  if (c == null) return { no: 'The camp is as big as it gets.' };
  if ((S.coins || 0) < c) return { no: `It costs ${c} Seals (you have ${Math.floor(S.coins || 0)}).` };
  S.coins -= c;
  S.lvl = (S.lvl || 0) + 1;
  return { lvl: S.lvl };
}

/** What a page shows. */
export function view(S, now, levels) {
  accrue(S, now, levels);
  const st = strengthOf(levels);
  return { lvl: S.lvl || 0, coins: Math.floor(S.coins || 0), stored: Math.floor(S.stored || 0), cap: capOf(S, levels), capHours: capHoursOf(S), rate: Math.round(rateOf(S, levels) * 10) / 10, points: st.points, heroes: st.heroes, stage: stageOf(S), earned: Math.floor(S.earned || 0), next: upgradeCost(S), bought: S.bought || {}, week: S.week };
}

/**
 * Hand a bought item to a hero, in its World (`w`, with the hero current: call inside w.as). Kept here so the page
 * (offline) and the server (online) give exactly the same.
 */
export function giveTo(w, give) {
  const p = w.player;
  if (give.exp) { const need = w.expNeed ? w.expNeed() : 0; if (need > 0) w.gainExp(Math.round(need * give.exp)); }
  // Immortal Fragments come only from the daily bosses (world.js IMMORTAL_GATE, Ko Ko 13 Dec: no farming Immortals without
  // end); the camp's are the one other door, and a narrow one: 250 a week at most, one Immortal piece's worth
  if (give.fragments) { p.misc = p.misc || {}; p.misc.fragment = (p.misc.fragment || 0) + give.fragments; w.emit('miscGot', { id: 'fragment', n: give.fragments, total: p.misc.fragment }); }
  if (give.scrap) p.scrap = (p.scrap || 0) + give.scrap;
  if (give.ward) { p.misc = p.misc || {}; p.misc.ward = (p.misc.ward || 0) + give.ward; w.emit('miscGot', { id: 'ward', n: give.ward, total: p.misc.ward }); }
  if (give.cube) { if (give.cube === 'wishglass') p.wishglass = (p.wishglass || 0) + (give.n || 1); else { p.cubes = p.cubes || {}; p.cubes[give.cube] = (p.cubes[give.cube] || 0) + (give.n || 1); } }
  if (give.gold) p.gold = (p.gold || 0) + Math.round(2000 * (1 + (p.level || 1) / 10));
}
void CONFIG;
