import { MILESTONES } from './milestones.js'; // (1.93)
import { CONFIG } from '../config.js'; // (1.28)
import { emberForGear } from './endgame.js';
// Rebirth (0.43): begin again from level 1, and keep what the star remembers of you.
//
// Once a hero is level 100 and has beaten The Unmade, they can ask the fallen star to begin again.
// Everything about that life goes: level, gear, gold in the bag aside (gold belongs to the account),
// story, quests, world tiers, talents and Wishborne levels (0.62.1: scrap, Wishdust and keys stay). What stays is what the
// star remembers: Starmarks, spent on Rebirth perks that last for every life after, the weapon glows
// that hero has earned (one more for some rebirths), and a little EXP for every hero on the account.
//
// Starmarks for one rebirth = 10 for reaching level 100, plus 2 x the square root of Wishborne levels
// (25 Wishborne levels: +10, 100: +20, 400: +40). The root means a long life pays well without making
// one endless life worth more than starting again.
//
// The story (see docs/design/act-ii.md): the star grants exactly what is asked. Ask it to begin again
// and it will; it does not forget. The second ending planned for Unwish ("Take her place") is a
// special rebirth that builds on this one: `past` keeps a short record of each life it can use.

// (1.81) Ko Ko, 12 December 2026: "improve the rebirth compensations greatly (make it at most 2 rebirth to max
// everything)". Every rebirth now gives at least half of what every perk costs at its cap, so the second fills them
// all (REBIRTH_FULL); the account's EXP, the Wishkeep's faith, the weapon glows and the Ember the Deep asks for are
// full by the second too. A hero reborn before this gets what the new rules owe its first two lives (rebirthTopUp).
export const REBIRTH_FULL = 2; // rebirths that max everything
export const REBIRTH = {
  level: 100, // the least level to be reborn
  boss: 'boss3', // ...having beaten The Unmade at least once
  base: 0, // Starmarks for reaching level 100 (set below: half of every perk at its cap)
  wishK: 2, // ...plus wishK x sqrt(Wishborne levels)
  gearDiv: 4, // ...(0.58.2) plus sqrt(what you give up) / gearDiv...
  gearMax: 15, // ...up to this many
  acctExp: 0.25, // every rebirth on any hero: +25% EXP for every hero on the account (1.81: was 5%)...
  acctExpMax: 0.5, // ...full at the second
  pastMax: 12, // lives remembered
};

/** Rebirth perks: bought with Starmarks, kept for every life after. `cost` is per rank. */
// (0.71.7) caps raised a long way (Starborn 25 -> 100, Deep Pockets 3 -> 12, the rest 2x to 3x)
export const PERKS = {
  starborn: { name: 'Starborn', max: 100, cost: 2, each: '+2% damage and health', desc: (r) => `+${2 * r}% damage and health.` },
  study: { name: 'Quick Study', max: 30, cost: 1, each: '+10% EXP', desc: (r) => `+${10 * r}% EXP.` },
  fortune: { name: 'Fortune', max: 30, cost: 1, each: '+10% gold', desc: (r) => `+${10 * r}% gold from enemies and chests.` },
  luck: { name: 'Lucky Star', max: 12, cost: 3, each: '+4% better drops', desc: (r) => `${4 * r}% of gear that drops comes one rarity higher (up to Ancient).` },
  head: { name: 'Head Start', max: 15, cost: 2, each: '+1 skill shard', desc: (r) => `Begin each life ${r} skill shard${r === 1 ? '' : 's'} ahead (five make a skill point: ${Math.floor(r / 5)} point${Math.floor(r / 5) === 1 ? '' : 's'}${r % 5 ? ` and ${r % 5} toward the next` : ''}).` },
  pockets: { name: 'Deep Pockets', max: 12, cost: 3, each: '+4 bag slots', desc: (r) => `+${4 * r} bag slots.` },
  wishes: { name: 'Old Wishes', max: 12, cost: 2, each: '5% quicker Wishborne levels', desc: (r) => `Wishborne levels need ${5 * r}% less EXP.` },
};
export const PERK_IDS = Object.keys(PERKS);
/** (1.81) Starmarks to buy every perk to its cap; a rebirth gives at least 1/REBIRTH_FULL of it. */
export const PERK_TOTAL = PERK_IDS.reduce((n, id) => n + PERKS[id].max * PERKS[id].cost, 0);
REBIRTH.base = Math.ceil(PERK_TOTAL / REBIRTH_FULL);

/**
 * Echoes (0.53): what giving up your gear is worth. At a rebirth every piece you wear turns into Echo
 * Essence (more for rarer pieces, +levels and stars) and the star remembers the best piece you have
 * worn in each slot. Later lives spend Essence to:
 *   - recall a remembered piece, made again at your level (rarity, effect, how good its rolls were,
 *     its enchant; +levels and stars start again), Ancients from level 30 and Immortals from 40;
 *   - bring any piece in that slot back up to the +level and stars you once had (Essence instead of
 *     gold, scrap and duplicate Immortals);
 *   - reroll a line (1 Essence instead of gold and scrap).
 * And one piece can go with you as an Heirloom: chosen at the rebirth, back at level 1, growing with you.
 */
export const ECHOES = {
  rarity: [0, 1, 2, 4, 8, 15, 30], // Essence a piece gives, by rarity...
  plus: 0.25, // ...times (1 + 0.25 a +level)
  star: 0.5, // ...times (1 + 0.5 a star)
  recall: [0, 10, 20, 40, 80, 150, 300], // Essence to recall a remembered piece, by rarity
  recallFrom: [1, 1, 1, 10, 20, 30, 40], // the least level to recall it at
  plusCost: 4, // Essence for each +level, up to the remembered one
  starCost: 40, // Essence for each star, up to the remembered ones (no duplicate needed)
  reroll: 1, // Essence for a reroll
};
export function essenceFor(item) {
  if (!item) return 0;
  return Math.round((ECHOES.rarity[item.rarity] || 0) * (1 + ECHOES.plus * (item.plus || 0)) * (1 + ECHOES.star * (item.stars || 0)));
}
const memoryRank = (it) => (it ? it.rarity * 1000 + (it.stars || 0) * 100 + (it.plus || 0) : -1);

/** Weapon glows for some rebirths (see sim/cosmetics.js). */
// (1.81) all four by the second rebirth (they were at 1, 3, 5 and 10)
export const REBIRTH_GLOWS = { 1: ['dawn', 'thrice'], 2: ['evermore', 'eternal'] };
/** Every glow owed to a hero reborn n times. */
export function rebirthGlows(n) {
  const out = [];
  for (const k in REBIRTH_GLOWS) if (n >= Number(k)) out.push(...REBIRTH_GLOWS[k]);
  return out;
}

/**
 * (1.81) What the new rules owe a hero reborn before them: Starmarks and Ember for its first REBIRTH_FULL lives at the
 * new rate, less what it was given. Changes `rb` and returns what it added ({ marks, ember }, both 0 when nothing).
 */
export function rebirthTopUp(rb, emberPer) {
  const out = { marks: 0, ember: 0 };
  if (!rb || !(rb.n > 0)) return out;
  const lives = Math.min(rb.n, REBIRTH_FULL);
  const marks = lives * REBIRTH.base;
  if ((rb.earned || 0) < marks) { out.marks = marks - (rb.earned || 0); rb.marks = (rb.marks || 0) + out.marks; rb.earned = marks; }
  const ember = lives * emberPer;
  if ((rb.ember || 0) < ember) { out.ember = ember - (rb.ember || 0); rb.ember = ember; }
  return out;
}

/**
 * (0.58) What a rebirth turns this hero's gear into: Echo Essence, Ember and Starmarks, all from
 * what is given up: everything worn (but the Heirloom, which is kept) and everything in the bag. A gift from a
 * friend (`gift`) gives nothing: otherwise friends could hold gear through a rebirth, or pour theirs
 * into one hero's. `save` is a save or a player (equipped, bag).
 */
export function rebirthGear(save, heirloomSlot = null) {
  const out = { essence: 0, worn: 0, bag: 0, value: 0, gifts: 0, bagPieces: 0 };
  const worn = save.equipped || {};
  for (const slot in worn) {
    const it = worn[slot];
    if (!it) continue;
    if (it.gift) {
      out.gifts++;
      continue;
    }
    if (it.eternal) continue; // (0.71) an Eternal is kept, never given up
    if (slot !== heirloomSlot) out.worn += essenceFor(it);
  }
  for (const it of save.bag || []) {
    if (!it) continue;
    if (it.gift) {
      out.gifts++;
      continue;
    }
    out.bag += essenceFor(it);
    out.bagPieces++;
  }
  out.essence = out.worn + out.bag;
  out.value = out.essence; // (0.58.2) Ember and Starmarks follow everything given up too
  return out;
}

/** A hero's rebirth record, from a save (or a fresh one). */
export function migrateRebirth(r) {
  const out = { n: 0, marks: 0, earned: 0, perks: {}, past: [], ng: 0, essence: 0, memories: {}, recalled: {}, kindling: {}, deepMax: 0, act3: {}, gifts: {}, ember: 0 }; // (1.81) ember: 0 (a save with no record at all came out NaN)
  if (!r || typeof r !== 'object') return out;
  out.n = Math.max(0, Math.floor(Number(r.n) || 0));
  out.marks = Math.max(0, Math.floor(Number(r.marks) || 0));
  out.earned = Math.max(out.marks, Math.floor(Number(r.earned) || 0));
  out.ng = Math.max(0, Math.floor(Number(r.ng) || 0)); // New Game+ (0.45): times this hero took her place
  for (const id of PERK_IDS) {
    const v = Math.floor(Number(r.perks && r.perks[id]) || 0);
    if (v > 0) out.perks[id] = Math.min(PERKS[id].max, v);
  }
  if (Array.isArray(r.past)) out.past = r.past.slice(-REBIRTH.pastMax).map((x) => Object.assign({}, x));
  out.essence = Math.max(0, Math.floor(Number(r.essence) || 0)); // Echoes (0.53)
  if (r.memories && typeof r.memories === 'object') for (const k in r.memories) if (r.memories[k]) out.memories[k] = JSON.parse(JSON.stringify(r.memories[k]));
  if (r.recalled && typeof r.recalled === 'object') for (const k in r.recalled) if (r.recalled[k]) out.recalled[k] = true;
  // The Deep (0.54): Kindling found in each Depth, the deepest Depth opened, and Act III's quests done; all kept
  if (r.kindling && typeof r.kindling === 'object') for (const k in r.kindling) out.kindling[k] = Math.max(0, Math.floor(Number(r.kindling[k]) || 0));
  out.deepMax = Math.max(0, Math.floor(Number(r.deepMax) || 0));
  // Ember from rebirths (0.54.1): saved from 0.54.1; a hero reborn before then keeps 10 for each rebirth
  out.ember = r.ember != null ? Math.max(0, Math.floor(Number(r.ember) || 0)) : 10 * out.n;
  if (r.lastEmber != null) out.lastEmber = Math.max(0, Math.floor(Number(r.lastEmber) || 0));
  if (r.act3 && typeof r.act3 === 'object') for (const k in r.act3) if (r.act3[k]) out.act3[k] = true;
  // (0.57.6) story gifts of Ember already given (once per hero, whatever the life)
  out.gifts = {};
  if (r.gifts && typeof r.gifts === 'object') for (const k in r.gifts) if (r.gifts[k]) out.gifts[k] = true;
  return out;
}

/** Starmarks a rebirth would give now. */
export function starmarksFor(level, wish, given = 0) {
  if (level < REBIRTH.level) return 0;
  return REBIRTH.base + Math.floor(REBIRTH.wishK * Math.sqrt(Math.max(0, wish || 0))) + starmarksForGear(given);
}
/** (0.58.2) Starmarks for what you give up (its Echo value). */
export function starmarksForGear(given) {
  return Math.min(REBIRTH.gearMax, Math.floor(Math.sqrt(Math.max(0, given || 0)) / REBIRTH.gearDiv));
}

/** Why this hero cannot be reborn yet, or null if they can. */
export function rebirthBlock(p) {
  if (p) return 'gone'; // (level 200) there is no rebirth any more
  if (p.level < REBIRTH.level) return `Reach level ${REBIRTH.level} first.`;
  if (!((p.bossKills && p.bossKills[REBIRTH.boss]) > 0)) return 'Beat The Unmade first.';
  return null;
}

// (level 200) rebirth is gone: no perk counts any more (the conversion moved Deep Pockets into bag slots and paid the
// Starborn Legacy for the rest: sim/convert200.js)
export const perkRank = () => 0;

/** EXP multiplier from Quick Study and the account's rebirths. */
export function expMult() {
  return 1; // (level 200) Quick Study and the account's rebirths no longer add EXP: there are no rebirths
}

/**
 * The save a hero wakes up with after a rebirth: a full fresh start that keeps only what the star
 * remembers. `old` is the hero's save now (World#toSave); `extra` is what the account carries.
 */
export function rebirthSave(old, starterWeapon, heirloomSlot = null, relevel = null) {
  const rb = migrateRebirth(old.rebirth);
  // Echoes (0.53): the gear you wear turns into Essence (all but the Heirloom you take with you), and the
  // best piece ever worn in each slot is remembered
  const worn = old.equipped || {};
  const heir = heirloomSlot && worn[heirloomSlot] && relevel ? JSON.parse(JSON.stringify(worn[heirloomSlot])) : null;
  const sum = rebirthGear(old, heirloomSlot);
  const essence = sum.essence;
  const value = sum.value; // what was given up (Ember, 0.54.1; worn and bag, not the Heirloom, 0.58.2)
  for (const slot in worn) {
    const it = worn[slot];
    if (!it || it.gift || it.eternal) continue; // (0.58) a gift is not the star's to remember; (0.71) nor an Eternal (it is kept)
    if (memoryRank(it) > memoryRank(rb.memories[slot])) rb.memories[slot] = JSON.parse(JSON.stringify(it));
  }
  rb.essence += essence;
  rb.lastEssence = essence;
  rb.lastEmber = emberForGear(value);
  rb.ember += rb.lastEmber;
  rb.recalled = {}; // each memory can be recalled once a life
  const equipped = { weapon: starterWeapon(old.cls) };
  if (heir && !heir.eternal) {
    heir.heirloom = true;
    relevel(heir, 1);
    equipped[heirloomSlot] = heir;
  }
  // (0.71) every Eternal comes too, worn where it was worn, back to level 1 like an Heirloom (it grows with you)
  const eternals = {};
  for (const slot in old.eternals || {}) {
    const it = old.eternals[slot];
    if (it && it.eternal) eternals[slot] = relevel ? relevel(JSON.parse(JSON.stringify(it)), 1) : it;
  }
  for (const slot in worn) {
    const it = worn[slot];
    if (it && it.eternal) equipped[slot] = relevel ? relevel(JSON.parse(JSON.stringify(it)), 1) : it;
  }
  const marks = starmarksFor(old.level, old.wish || 0, value);
  rb.n += 1;
  rb.marks += marks;
  rb.earned += marks;
  rb.past.push({ n: rb.n, cls: old.cls, level: old.level, wish: old.wish || 0, spec: old.spec || null, marks, tier: old.tierMax || 1 });
  rb.past = rb.past.slice(-REBIRTH.pastMax);
  const glows = Array.isArray(old.glows) ? old.glows.slice() : [];
  const fresh = (REBIRTH_GLOWS[rb.n] || []).filter((g) => !glows.includes(g)); // (1.81) two at each of the first two
  for (const g of rebirthGlows(rb.n)) if (!glows.includes(g)) glows.push(g);
  const glow = fresh[fresh.length - 1] || null;
  return {
    v: 2,
    cls: old.cls,
    level: 1,
    exp: 0,
    equipped,
    bag: [],
    gold: old.gold, // (the account's: shared by every hero)
    tickets: old.tickets,
    scrap: old.scrap || 0, // (0.62.1) kept through a rebirth (and a quarter rarer to come by)
    dust: old.dust || 0, // (0.62.1) Wishdust too
    keys: old.keys || 0, // (0.62) Warden keys are kept through a rebirth
    maxCheckpoint: old.maxCheckpoint || old.checkpoint || 1, // (0.65) and where the Echo Ring can start, and its best wave
    checkpoint: old.maxCheckpoint || old.checkpoint || 1,
    bestWave: old.bestWave || 0,
    skillPoints: Math.floor(perkRank(rb, 'head') / CONFIG.SKILL_SHARDS), // (1.28) Head Start: a shard a rank
    skillShards: perkRank(rb, 'head') % CONFIG.SKILL_SHARDS,
    rankV: 2,
    glows,
    glow: glow || old.glow || null,
    appearance: old.appearance, // (18 Dec) a preference, kept through rebirth
    talentBuilds: old.talentBuilds, // a remembered build is a preference, not power
    eternals, // (0.71)
    // (1.93) a milestone's gift and a region's log are once a hero, not once a life
    milestones: Array.isArray(old.milestones) ? old.milestones.slice() : MILESTONES.filter((M) => M.level <= (old.level || 1)).map((M) => M.level),
    regionsDone: Array.isArray(old.regionsDone) ? old.regionsDone.slice() : [],
    // (1.94) what is carried in the Use tab, and what tokens have added, stay with the hero
    use: Array.isArray(old.use) ? old.use.map((x) => ({ id: x.id, n: x.n })) : undefined,
    usePlus: old.usePlus || undefined, bagPlus: old.bagPlus || undefined, bag199: old.bag199 || undefined, bagOne: old.bagOne || undefined, slot1: old.slot1 || undefined, slot2: old.slot2 || undefined, mana100: old.mana100 || undefined, // (1.99) bag199: the bags are already the new ones
    fieldKills: old.fieldKills, // (1.95) field bosses beaten: the region logs count them
    eternalEssence: old.eternalEssence || 0,
    // (1.10) the Loom stays with the hero, like the Eternals: what is woven, Skeins, and how long the Step is
    stepLv: old.stepLv || 0, skein: old.skein || 0, threads: old.threads || [], woven: old.woven || {}, threadN: old.threadN || 0, mends: old.mends || 0, loomAutoAt: old.loomAutoAt == null ? null : old.loomAutoAt, loomKeep: old.loomKeep || [], loom: old.loom || {},
    eternalPity: old.eternalPity || 0,
    eternalFirsts: old.eternalFirsts || [], // (0.73) once a hero, ever
    eternalVet: !!old.eternalVet,
    eternalAuto: old.eternalAuto || null, // (0.75)
    autoScrapAt: Number.isInteger(old.autoScrapAt) ? old.autoScrapAt : null, // (0.75.3)
    srcV: old.srcV || 0, // (gear rework, stage 4) the one switch-off of auto-scrap, done once only
    eformOff: !!old.eformOff, // (0.76)
    awaken: old.awaken || undefined, // (1.76) Skill Awakenings, earned for good
    codex: old.codex || undefined, // (1.77) the Chain Codex: what was found stays found
    kin: old.kin || undefined, // (1.82) the Wishkin's levels, choices and gear: it remembers you
    nmRanks: old.nmRanks || undefined, tech: old.tech || undefined, // (1.78) Nightmare ranks cleared, and the Techniques taken
    enlight: old.enlight | 0 || undefined, // (1.75) Enlightenments are the hero's for good, and the X and C they opened with them
    borrowed: old.borrowed ? { d: old.borrowed.d || null, f: old.borrowed.f || null } : undefined, // (0.70) the skills borrowed from old lives stay chosen
    masteryAuto: old.masteryAuto, // (1.54) and switched off, if they were
    rebirth: rb,
    acctRebirths: (old.acctRebirths || 0) + 1,
    endings: Object.assign({}, old.endings), // (0.45) the endings you have seen stay seen
    signs: Array.isArray(old.signs) ? old.signs.slice() : [], // (0.56.4) what the road remembers stays remembered
    keepsake: old.keepsake || null, // (0.53) Edric's Colours stays, made again at your new level
    job: old.job && Object.keys(old.job).length ? Object.assign({}, old.job) : undefined, // (1.24) a Job Advancement is for good (the Wishborne it lifted starts again with the life)
  };
}
