// THE CONVERSION TO LEVEL 200. (level 200, as built) The World runs it on every save it loads that is not yet marked
// `v200` (makePlayer). It ships only once Ko Ko has read the dry run's report (tools/convert/dryrun.mjs).
//
// Ko Ko, 12 December 2026: "this way we can remove world tiers. I also don't like the rebirth system to be honest";
// asked how, he chose: raise the level cap, convert existing characters, do not wait for the playtest. The redesign
// doc (docs/design, "Converting existing characters") lists what each saved thing becomes. This file is that list as
// code, so the dry run can show, hero by hero, what would be kept and what would be lost BEFORE anything is changed.
// Ko Ko approves the report first; only then is any of this wired into the game.
//
// What it does to one save (never in place: it returns a new one, and a receipt):
//   level      a hero at 100 becomes 100 + the greater of its Beyond levels and its Wishborne levels / 20 (at most 200)
//   stat points  one for each level above 100, each worth 20 of today's Wish points, put where the Wish points were
//   rebirth    gone: Starmarks and every perk; the count is kept for a title, the weapon glows stay
//   Starborn   made up by the Starborn Legacy: Recasting Sand, Anvil Wards, Smith's Favours, worn gear to +10
//   Deep Pockets   kept as bag slots, for good
//   Ember, New Game+   gone; every Depth already opened stays open
//   remembered gear not yet recalled   refunded as Echo Essence (what the recall would have cost)
//   gear       its class's STR/DEX/INT/LUK lines added (statGear); item level 90 and up rises to the hero's level (levelGear)
//   everything else (gold, quests, titles, Nightmare records, Eternals, the Loom, the Wishkeep)   untouched
//
// Only data and pure functions.
import { PERKS, ECHOES, migrateRebirth } from './rebirth.js';
import { WISH_IDS } from './endgame.js';
import { relevelItem, classStatLines } from './items.js';
import { AP_STATS } from './apstats.js';

export const CAP_200 = 200;
/** This many Wishborne levels are one real level above 100; a real level's stat point is worth this many Wish points. */
export const WISH_PER_LEVEL = 20;
/** The Starborn Legacy (the redesign doc, "Making up for Starborn"): by Starborn rank, 0 to 100. */
export const LEGACY = { sand: 20, sandMax: 2000, wardEvery: 10, wardMax: 10, favourEvery: 25, favourMax: 4, plus: 10 };

const int = (x) => Math.max(0, Math.floor(Number(x) || 0));

/** The level a hero becomes. */
export function levelAfter(save) {
  const level = int(save.level) || 1;
  if (level < 100) return { level, from: 'unchanged', beyond: 0, wish: int(save.wish), carry: 0 };
  const beyond = Math.min(100, int(save.beyond)), wish = int(save.wish);
  const byWish = Math.floor(wish / WISH_PER_LEVEL), up = Math.min(100, Math.max(beyond, byWish));
  // Wishborne levels that did not make a whole level are a share of the next level's bar
  const carry = up === byWish && up < 100 ? (wish % WISH_PER_LEVEL) / WISH_PER_LEVEL : 0;
  if (level > 100 + up) return { level: Math.min(CAP_200, level), from: 'unchanged', beyond, wish, carry: 0 }; // never lower
  return { level: 100 + up, from: up === 0 ? 'unchanged' : beyond >= byWish ? 'beyond' : 'wishborne', beyond, wish, carry };
}

/** Today's Wish points (spent and unspent). */
export function wishPointsOf(save) {
  let n = int(save.wishPts);
  for (const k of WISH_IDS) n += int(save.wishStats && save.wishStats[k]);
  return n;
}

/** What the Starborn Legacy pays for a Starborn rank. */
export function legacyFor(rank) {
  const r = Math.max(0, Math.min(PERKS.starborn.max, int(rank)));
  return { rank: r, sand: Math.min(LEGACY.sandMax, LEGACY.sand * r), wards: Math.min(LEGACY.wardMax, Math.floor(r / LEGACY.wardEvery)), favours: Math.min(LEGACY.favourMax, Math.floor(r / LEGACY.favourEvery)) };
}

/**
 * Convert one save. Returns { after, receipt }: `after` is the save as it would be kept (a level up to 200, no
 * rebirth record but what is kept of it), `receipt` says in numbers what changed, for the report and for the notice
 * the hero would be shown.
 */
export function convert200(save) {
  const before = JSON.parse(JSON.stringify(save || {}));
  const rb = migrateRebirth(before.rebirth);
  const L = levelAfter(before);
  const up = L.level - 100;
  const perks = {};
  for (const id in PERKS) if (rb.perks[id] > 0) perks[id] = rb.perks[id];
  const legacy = legacyFor(rb.perks.starborn || 0);
  // stat points: one a level above 100, each worth WISH_PER_LEVEL Wish points, put where the hero's Wish points were
  const had = wishPointsOf(before), points = Math.max(0, up);
  const spread = {};
  let spent = 0;
  for (const k of WISH_IDS) spent += int(before.wishStats && before.wishStats[k]);
  if (points > 0) {
    let left = points;
    const order = WISH_IDS.slice().sort((a, b) => int(before.wishStats && before.wishStats[b]) - int(before.wishStats && before.wishStats[a]));
    for (const k of order) {
      const n = spent > 0 ? Math.min(left, Math.round((points * int(before.wishStats[k])) / spent)) : 0;
      if (n > 0) { spread[k] = n; left -= n; }
    }
    if (left > 0) spread[order[0]] = (spread[order[0]] || 0) + left; // rounding, or a hero who had spent none: the first stat
  }
  // gear: every worn piece below +10 is raised to it (an Eternal's + is its own: left alone)
  const raised = [];
  const equipped = JSON.parse(JSON.stringify(before.equipped || {}));
  if (legacy.rank > 0) {
    for (const slot in equipped) {
      const it = equipped[slot];
      if (!it || it.eternal || (it.plus || 0) >= LEGACY.plus) continue;
      raised.push({ slot, from: it.plus || 0 });
      it.plus = LEGACY.plus;
    }
  }
  // remembered gear not yet recalled this life: what the recall would have cost, as Echo Essence
  let refund = 0;
  const memories = [];
  for (const slot in rb.memories) {
    const it = rb.memories[slot];
    if (!it || rb.recalled[slot]) continue;
    const e = ECHOES.recall[it.rarity] || 0;
    refund += e;
    memories.push({ slot, rarity: it.rarity, essence: e });
  }
  const bagKept = 4 * (rb.perks.pockets || 0);
  // (level 200, as built) the game still keeps a record of what lasts (Act III, the Depths opened, story gifts, Echo
  // Essence, memories, the Primordials beaten) in `rebirth`: it stays, with rebirth's own parts emptied. Hyper Stat
  // points come from the level itself, so the old Wish points are not re-spread (`spread` is kept for the report).
  // Ember from rebirths goes (it follows level now); Kindling, earned in the Deep, stays
  const record = Object.assign({}, rb, { perks: {}, marks: 0, ember: 0, ng: 0, essence: rb.essence + refund });
  const after = Object.assign({}, before, {
    v200: true, // converted: never again
    level: L.level,
    expShare: L.carry || undefined, // how far along the next level's bar (the new curve decides the EXP)
    equipped,
    bagLegacy: bagKept || undefined,
    lives: rb.n || undefined, // how many times it was reborn: a title, nothing more
    essence: rb.essence + refund || undefined, // Echo Essence stays a currency (rerolls)
    deepOpen: rb.deepMax || undefined, // every Depth already opened stays open
    act3: Object.keys(rb.act3).length ? rb.act3 : undefined,
    legacy: legacy.rank ? { starborn: legacy.rank, sand: legacy.sand, wards: legacy.wards, favours: legacy.favours } : undefined,
    misc: Object.assign({}, before.misc, legacy.rank ? { sand: int(before.misc && before.misc.sand) + legacy.sand, ward: int(before.misc && before.misc.ward) + legacy.wards } : null),
  });
  for (const k of ['wish', 'wishExp', 'wishPts', 'wishStats', 'wishBank', 'beyond', 'beyondExp', 'acctRebirths', 'headStart']) delete after[k];
  after.rebirth = record;
  // at 100 the EXP went to Beyond or Wishborne: the share of the next bar is in expShare, priced by the new curve when
  // the World loads it. Below 100 nothing changes: the EXP stays as it was saved (the World's own pace marks turn it over)
  if (int(before.level) >= 100) after.exp = 0;
  const receipt = {
    cls: before.cls || null,
    level: { was: int(before.level) || 1, beyond: L.beyond, wishborne: L.wish, becomes: L.level, from: L.from, carry: Math.round((L.carry || 0) * 100) },
    statPoints: { wishPointsWere: had, become: points, worthInWishPoints: points * WISH_PER_LEVEL, spread },
    rebirths: rb.n,
    perksLost: perks,
    lost: {
      damageAndHealthPct: 2 * (rb.perks.starborn || 0), // Starborn
      expPct: 10 * (rb.perks.study || 0), // Quick Study
      goldPct: 10 * (rb.perks.fortune || 0),
      betterDropsPct: 4 * (rb.perks.luck || 0),
      skillShardsHeadStart: rb.perks.head || 0,
      wishbornePct: 5 * (rb.perks.wishes || 0),
      starmarksUnspent: rb.marks,
      ember: rb.ember,
      newGamePlus: rb.ng,
    },
    kept: { bagSlots: bagKept, depthsOpenTo: rb.deepMax, essence: rb.essence, glows: Array.isArray(before.glows) ? before.glows.length : 0 },
    legacy: legacy.rank ? { ...legacy, gearRaised: raised } : null,
    memoriesRefunded: { n: memories.length, essence: refund },
  };
  return { after, receipt };
}


/**
 * (level 200, as built) What the World runs on a save it loads: convert200, written back onto the same save (its gear,
 * bag and the rest keep their identity: only the fields the conversion changes are set, and the ones it drops are
 * deleted). A save already marked `v200` is left alone. Returns the receipt, or null when there was nothing to do.
 */
/** What convert200 sets on a save, and what it takes away. */
const SET = ['v200', 'level', 'expShare', 'exp', 'bagLegacy', 'lives', 'essence', 'deepOpen', 'act3', 'legacy', 'misc', 'rebirth'];
const DROPPED = ['statPoints', 'wish', 'wishExp', 'wishPts', 'wishStats', 'wishBank', 'beyond', 'beyondExp', 'acctRebirths', 'headStart'];
export function convertSave(save) {
  if (!save || typeof save !== 'object' || save.v200) return null;
  const { after, receipt } = convert200(save);
  for (const k of DROPPED) delete save[k];
  for (const k of SET) {
    if (after[k] === undefined) delete save[k];
    else save[k] = after[k];
  }
  // gear: only what the Legacy raised changes, on the very pieces
  if (receipt.legacy) for (const r of receipt.legacy.gearRaised) if (save.equipped && save.equipped[r.slot]) save.equipped[r.slot].plus = LEGACY.plus;
  receipt.gearStats = statGear(save);
  receipt.gearLevelled = levelGear(save, int(save.level));
  return receipt;
}

/**
 * Endgame gear grows with its hero (13 December): every piece of item level 90 or more that the hero owned at the old
 * cap rises to the hero's new level, its stats as a piece of that level would have them. Without it a veteran made
 * level 200 wore level-100 gear and stood at a twentieth of what the climb's content expects of a hero there; with it
 * their Immortals and Eternals keep the place they had. Anything with an item level, wherever it is kept (worn, bag,
 * Eternal stash, the Loom). Returns how many pieces rose.
 */
/**
 * Gear from before STR, DEX, INT and LUK gets its class's lines, as a piece dropped now would have them (rollItem's
 * classStatLines): the hero's class, or the piece's own if it has one. Eternals make their own (remakeEternal).
 */
export function statGear(save) {
  let n = 0;
  const one = (it) => {
    if (!it || typeof it !== 'object' || it.eternal || !it.stats || typeof it.ilvl !== 'number') return;
    if (AP_STATS.some((k) => it.stats[k] != null)) return;
    classStatLines(it.stats, it.cls || save.cls, it.rarity | 0, it.ilvl);
    if (!AP_STATS.some((k) => it.stats[k] != null)) return; // a Common piece has none
    if (it.q) for (const k of AP_STATS) if (it.stats[k] != null) it.q[k] = 0.5;
    if (it.qv) for (const k of AP_STATS) if (it.stats[k] != null) it.qv[k] = it.stats[k];
    n++;
  };
  for (const s of Object.keys(save.equipped || {})) one(save.equipped[s]);
  for (const it of Array.isArray(save.bag) ? save.bag : []) one(it);
  return n;
}
export const LEVEL_GEAR_FROM = 90;
export function levelGear(save, level) {
  let n = 0;
  const grow = (it) => {
    if (!(it.ilvl >= LEVEL_GEAR_FROM) || !(level > it.ilvl)) return;
    relevelItem(it, level); // its rolls kept as a share of the range, the range that of its new level
    n++;
  };
  const walk = (o, depth) => {
    if (!o || typeof o !== 'object' || depth > 6) return;
    if (typeof o.ilvl === 'number' && o.stats && typeof o.stats === 'object' && typeof o.slot === 'string') return grow(o);
    for (const k of Object.keys(o)) walk(o[k], depth + 1);
  };
  walk({ equipped: save.equipped, bag: save.bag, eternals: save.eternals, stash: save.stash, loom: save.loom }, 0);
  return n;
}
