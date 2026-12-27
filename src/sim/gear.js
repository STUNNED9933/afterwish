// (gear rework, docs/design/gear-rework.md) Gear by level, in sets; flames decide rarity; stats only.
//
// Ko Ko, 14 December 2026: "Rather than rarity ... can we make the gear differentiated by level requirement. Each gear in
// our expanded pool will have a fixed level to equip requirement, with a set bonus that provides substantial strength."
// "I also want to add flames to my weapons which can determine the new rarity." "Passives are also hard to manage so we
// can follow maplestory's route of only giving stats." Crit only from set bonuses, Potentials and Hyper Stats (and a
// little of the Rogue's own); never from a piece's lines. Armor is each class's own from tier 100; below it, and every
// ring, fits every class (so it can be passed to another character).
//
// A piece (rv 5):
//   { id, rv: 5, slot, tier, cls (a weapon's, or a class armor's), boss (boss gear: four lines, two tiers up),
//     flames: [{ k, t }], plus, stars, name, ilvl (= tier), rarity (from the flames), stats (worked out: pieceStats) }
// Everything a piece gives is worked out from those (pieceStats): the base for its tier and slot, made stronger by the
// Anvil, then its flames on top. Only data and pure functions.
import { migratePot } from './potentials.js';

/** The tiers: the level to wear each, and where it comes from (the plan's table). */
export const GEAR_TIERS = [10, 30, 50, 70, 90, 100, 120, 140, 160, 180, 200];
/** From this tier, armor is each class's own (below it, and every ring, fits everyone). */
export const CLASS_ARMOR_FROM = 100;
export const GEAR_SLOTS = ['weapon', 'helm', 'chest', 'boots', 'ring'];
/** The highest tier a hero of this level can wear. */
export function tierFor(level) {
  let t = GEAR_TIERS[0];
  for (const T of GEAR_TIERS) if (level >= T) t = T;
  return t;
}

/** (gear rework) A new hero's first pieces (the training weapon, the opening's gift): level 1, no set. */
export const STARTER_TIER = 1;

/** Each tier's set: its name, and the area it belongs to (original names, one set per area). */
export const GEAR_SETS = {
  10: { id: 'greenleaf', name: 'Greenleaf', area: 'the Greenwood' },
  30: { id: 'wardensteel', name: 'Wardensteel', area: 'the Marches' },
  50: { id: 'hearthfrost', name: 'Hearthfrost', area: 'Frostfall and the Sunscar' },
  70: { id: 'sporewoven', name: 'Sporewoven', area: 'Gloomcap and the Stormspire' },
  90: { id: 'starfallen', name: 'Starfallen', area: 'the Starfall' },
  100: { id: 'tidelight', name: 'Tidelight', area: 'the first Far Lands' },
  120: { id: 'deepvein', name: 'Deepvein', area: 'the middle Far Lands' },
  140: { id: 'skybone', name: 'Skybone', area: 'the last Far Lands' },
  160: { id: 'emberdeep', name: 'Emberdeep', area: 'the Deep' },
  180: { id: 'heavenwrought', name: 'Heavenwrought', area: 'Caelum' },
  200: { id: 'eternal', name: 'Eternal', area: 'Lacuna' },
};
export const SET_OF_TIER = Object.fromEntries(Object.entries(GEAR_SETS).map(([t, s]) => [s.id, +t]));

/** What each class's own piece is called, by slot; an all-class piece's names; a weapon is its class's type. */
export const PIECE = {
  all: { helm: 'Cap', chest: 'Vest', boots: 'Boots', ring: 'Ring' },
  warrior: { helm: 'Helm', chest: 'Plate', boots: 'Greaves' },
  archer: { helm: 'Hood', chest: 'Coat', boots: 'Boots' },
  rogue: { helm: 'Mask', chest: 'Garb', boots: 'Shoes' },
  mage: { helm: 'Hat', chest: 'Robe', boots: 'Slippers' },
};
export const WEAPON_TYPE = { warrior: 'Sword', archer: 'Bow', rogue: 'Daggers', mage: 'Staff' };
/** A class's two stats (the class's, as apstats.js CLASS_STATS). */
export const CLASS_TWO = { warrior: ['str', 'dex'], archer: ['dex', 'str'], rogue: ['luk', 'dex'], mage: ['int', 'luk'] };
const ALL4 = ['str', 'dex', 'int', 'luk'];

/** Does this piece fit only one class? A weapon always; armor from CLASS_ARMOR_FROM; a ring never. */
export const classBound = (slot, tier) => slot === 'weapon' || (slot !== 'ring' && tier >= CLASS_ARMOR_FROM);

/**
 * How a tier grows: the old item-level growth (items.js STATS: 17% of its level-1 value a level), so a tier's pieces
 * sit where gear of that level always did. MapleStory's sets step up about as much from one to the next.
 */
export const grow = (tier) => 1 + 0.17 * (tier - 1);
/** The numbers every piece is made from (the balance pass sets these; docs/design/gear-rework.md "Strength stays on the curve"). */
export const GEAR = {
  weaponAtk: 9 * 2.6, // a weapon's Attack (or Magic Attack): this times grow(tier)
  stat: (tier) => Math.max(1, Math.round(0.2 * tier)), // a piece's flat stat (each of the four on an all-class piece; its class's two on a class piece)
  hp: 38 * 1.2, // health: this times grow(tier), by slot below (balance pass: about what the old gear gave a hero)
  armor: 7 * 1.1,
  slotHp: { weapon: 0, helm: 1.2, chest: 1.6, boots: 0.6, ring: 0.5 },
  slotArmor: { weapon: 0, helm: 0.8, chest: 1.6, boots: 0.8, ring: 0 },
  slotStat: { weapon: 0.6, helm: 0.8, chest: 1, boots: 0.8, ring: 0.8 },
  ringAtk: 0.05, // a ring's Attack: this share of a weapon's of its tier
  bootMs: (tier) => Math.min(8, 2 + Math.floor(tier / 40)), // boots' Move Speed (MapleStory's shoes carry Speed); fixed, never a line
  eternalGrow: 0.02, // an Eternal's base grows this much a level it is fed (to 30: 1.58 times)
};
/**
 * Each tier's Attack on top of its growth: what keeps the road where it was tuned (balance pass, /tmp/work/gearcal.mjs:
 * the expected hero's Combat Power at each tier against the old gear's) and sets the climb's own curve past 100.
 */
export const TIER_POWER = { 1: 0.22, 10: 0.0944, 30: 0.173, 50: 0.618, 70: 1.15, 90: 0.998, 100: 0.948, 120: 0.96, 140: 1.72, 160: 2.48, 180: 2.44, 200: 2.47 };
/** ...and its health and armor (balance pass: a hero's toughness where the old gear put it, along the climb). */
export const TIER_TOUGH = { hp: { 100: 1.1, 120: 1.2, 140: 1.7, 160: 1.8, 180: 2, 200: 2.3 }, armor: { 100: 1, 120: 1.05, 140: 1.65, 160: 1.25, 180: 1.5, 200: 1.6 } };
/** A weapon's Attack at a tier, before the Anvil. */
export const weaponAtk = (tier) => Math.round(GEAR.weaponAtk * grow(tier) * (TIER_POWER[tier] || 1));

/** The stat a class's weapon carries its Attack in. */
export const ATK_SP = new Set(['mage']); // whose weapon gives spell power
export const atkKey = (cls) => (ATK_SP.has(cls) ? 'sp' : 'ad');

/** A piece's base stats (before the Anvil and flames). */
export function baseStats(slot, tier, cls) {
  const g = grow(tier), out = {};
  const statN = Math.max(1, Math.round(GEAR.stat(tier) * GEAR.slotStat[slot]));
  const keys = classBound(slot, tier) && cls ? CLASS_TWO[cls] : ALL4;
  if (slot === 'weapon') {
    out[atkKey(cls)] = weaponAtk(tier);
    out[(CLASS_TWO[cls] || CLASS_TWO.warrior)[0]] = statN;
    return out;
  }
  for (const k of keys) out[k] = keys === ALL4 ? statN : statN * 2; // a class's own piece: its two stats, twice as much of each (the same budget as four)
  if (GEAR.slotHp[slot]) out.hp = Math.round(GEAR.hp * g * GEAR.slotHp[slot] * (TIER_TOUGH.hp[tier] || 1));
  if (GEAR.slotArmor[slot]) out.armor = Math.round(GEAR.armor * g * GEAR.slotArmor[slot] * (TIER_TOUGH.armor[tier] || 1));
  if (slot === 'ring') out.atk = Math.max(1, Math.round(weaponAtk(tier) * GEAR.ringAtk)); // Attack for any class (pieceStats turns it into the wearer's)
  if (slot === 'boots') out.ms = GEAR.bootMs(tier);
  return out;
}

// --- Flames ------------------------------------------------------------------------------------------------------
// MapleStory's bonus stats: one to four lines, each of tier 1 to 7, from a pool by slot; boss gear always four, two
// tiers up. Rolled when the piece is made, rolled again with Recasting Sand or Starfire.

/** The lines a flame can be, by what it fits, and what tier t is worth on a piece of tier T. */
export const FLAMES = {
  str: { label: 'STR', val: (t, T) => t * (1 + Math.floor(T / 20)) },
  dex: { label: 'DEX', val: (t, T) => t * (1 + Math.floor(T / 20)) },
  int: { label: 'INT', val: (t, T) => t * (1 + Math.floor(T / 20)) },
  luk: { label: 'LUK', val: (t, T) => t * (1 + Math.floor(T / 20)) },
  strdex: { label: 'STR and DEX', pair: ['str', 'dex'], val: (t, T) => t * (1 + Math.floor(T / 40)) },
  strint: { label: 'STR and INT', pair: ['str', 'int'], val: (t, T) => t * (1 + Math.floor(T / 40)) },
  strluk: { label: 'STR and LUK', pair: ['str', 'luk'], val: (t, T) => t * (1 + Math.floor(T / 40)) },
  dexint: { label: 'DEX and INT', pair: ['dex', 'int'], val: (t, T) => t * (1 + Math.floor(T / 40)) },
  dexluk: { label: 'DEX and LUK', pair: ['dex', 'luk'], val: (t, T) => t * (1 + Math.floor(T / 40)) },
  intluk: { label: 'INT and LUK', pair: ['int', 'luk'], val: (t, T) => t * (1 + Math.floor(T / 40)) },
  hp: { label: 'Health', val: (t, T) => Math.round(t * 0.1 * GEAR.hp * grow(T)) },
  armor: { label: 'Armor', val: (t, T) => Math.round(t * 0.12 * GEAR.armor * grow(T)) },
  atk: { label: 'Attack', val: (t, T) => Math.max(1, Math.round(t * 0.0035 * weaponAtk(T))) }, // on armor and rings: a few points (MapleStory's 1 to 7)
  allPct: { label: 'All Stats', pct: true, val: (t) => t }, // 1 to 7%
  // weapons only
  watk: { label: 'Attack', weapon: true, val: (t, T) => Math.max(1, Math.round(weaponAtk(T) * t * (1 + Math.floor(T / 40)) * 0.01)) }, // a share of the weapon's own
  boss: { label: 'Boss Damage', weapon: true, pct: true, val: (t) => 2 * t }, // 2 to 14%
  dmg: { label: 'Damage', weapon: true, pct: true, val: (t) => t }, // 1 to 7%
};
export const FLAME_IDS = Object.keys(FLAMES);
/** The lines a slot can roll (a weapon: its own three as well; never two of the same on one piece). */
export const flamePool = (slot) => FLAME_IDS.filter((k) => (slot === 'weapon' ? k !== 'atk' : !FLAMES[k].weapon));

/** How often each tier comes up (MapleStory's bonus stats, 2026): a drop, Recasting Sand, Starfire. Tiers 1 to 5. */
export const FLAME_ODDS = {
  drop: [25, 30, 30, 14, 1],
  sand: [20, 30, 36, 14, 0],
  starfire: [0, 29, 45, 25, 1],
};
/** How many lines a piece that is not boss gear gets, 1 to 4 (boss gear: always four). */
export const LINE_ODDS = [40, 30, 20, 10];
/** Boss gear rolls two tiers up (to 7 at most). */
export const BOSS_UP = 2;
export const MAX_FLAME_TIER = 7;

const pickW = (rng, weights) => {
  let r = rng() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < weights.length; i++) { r -= weights[i]; if (r < 0) return i; }
  return weights.length - 1;
};

/** Roll a piece's flames: `how` is 'drop', 'sand' or 'starfire'. */
export function rollFlames(rng, piece, how = 'drop') {
  const pool = flamePool(piece.slot).slice();
  const n = piece.boss ? 4 : piece.field ? pickW(rng, LINE_ODDS) : 1 + pickW(rng, LINE_ODDS); // (2.4) a field drop: one line fewer
  const out = [];
  for (let i = 0; i < n && pool.length; i++) {
    const k = pool.splice(Math.floor(rng() * pool.length), 1)[0];
    const t = Math.min(MAX_FLAME_TIER, 1 + pickW(rng, FLAME_ODDS[how] || FLAME_ODDS.drop) + (piece.boss ? BOSS_UP : 0));
    out.push({ k, t });
  }
  return out;
}

/**
 * What a line is worth to a class, as a share of its tier (MapleStory's flame score counts only what the class uses):
 * Attack, All Stats, Boss Damage and Damage in full; the class's first stat in full and its second at half (a pair: the
 * better of its two); Health and Armor at half; anyone else's stat nothing.
 */
export function lineWorth(k, cls) {
  const F = FLAMES[k];
  if (!F) return 0;
  if (k === 'hp' || k === 'armor') return 0.5;
  const two = CLASS_TWO[cls] || CLASS_TWO.warrior;
  const one = (st) => (st === two[0] ? 1 : st === two[1] ? 0.5 : 0);
  if (F.pair) return Math.max(one(F.pair[0]), one(F.pair[1]));
  if (ALL4.includes(k)) return one(k);
  return 1;
}
/** A piece's flame score for one class: every line's tier times its worth, added up. */
export const flameScoreFor = (piece, cls) => (piece.flames || []).reduce((s, f) => s + f.t * lineWorth(f.k, cls), 0);
/**
 * (gear rework, round 4) The flame score: for a class's own piece, what its lines are worth to that class; for a piece
 * any class can wear, to the class it suits best. 4 to 28 on boss gear (four lines it uses, at tiers 1 to 7); up to 20
 * elsewhere. Lines nobody of that class uses count for nothing, so a colour always says how good the piece is to wear.
 */
export function flameScore(piece) {
  if (piece.cls) return flameScoreFor(piece, piece.cls);
  let best = 0;
  for (const c in CLASS_TWO) best = Math.max(best, flameScoreFor(piece, c));
  return best;
}
/**
 * Rarity from the flame score, Common (0) to Immortal (6): the colour a piece shows. (round 4, with the score counting
 * only lines the class uses) A boss drop is mostly Epic or Legendary, Ancient one time in twenty or so, Immortal about
 * one in a thousand; Starfire on boss gear: Ancient about one try in eight, Immortal about one in a hundred. Gear that
 * is not boss gear stops at Legendary (RARITY_PLAIN_MAX): Ancient and Immortal are boss gear's.
 */
export const RARITY_AT = [0, 3, 6, 10, 13, 17, 21];
export const RARITY_PLAIN_MAX = 4;
/** A piece's colour: its flame score's, up to Legendary unless it is boss gear (or an Eternal). */
export const FIELD_RARITY_MAX = 3; // (2.4) a field drop is Epic at best
export const rarityOf = (piece) => Math.min(piece.boss || piece.eternal ? 6 : piece.field ? FIELD_RARITY_MAX : RARITY_PLAIN_MAX, rarityOfScore(flameScore(piece)));
export function rarityOfScore(score) {
  let r = 0;
  for (let i = 0; i < RARITY_AT.length; i++) if (score >= RARITY_AT[i]) r = i;
  return r;
}

// --- Set effects -------------------------------------------------------------------------------------------------
/**
 * What wearing 2, 3, 4 and all 5 pieces of one tier's set gives. MapleStory's are attack, all stats, boss damage,
 * ignore-defence and health, and most of a set's strength is there: AbsoLab's seven pieces about +135 attack on a 241
 * weapon. Here the full set is about 0.45 of the tier's weapon in Attack, with boss damage, ignore-defence and a
 * little crit (crit is hard to get: sets, Potentials and Hyper Stats). The road's sets (below 100) give less.
 */
export function setEffect(tier, n) {
  const W = weaponAtk(tier), road = tier < 100, out = {};
  const add = (k, v) => { out[k] = (out[k] || 0) + v; };
  if (n >= 2) { add('atk', Math.round(W * (road ? 0.06 : 0.1))); add('hp', Math.round(GEAR.hp * grow(tier) * 0.6 * (TIER_TOUGH.hp[tier] || 1))); }
  if (n >= 3) { add('allStat', Math.round(GEAR.stat(tier) * (road ? 1 : 1.5))); add('boss', road ? 5 : 10); }
  if (n >= 4) { add('atk', Math.round(W * (road ? 0.08 : 0.15))); add('ied', 10); }
  if (n >= 5) { add('atk', Math.round(W * (road ? 0.08 : 0.2))); add('boss', road ? 5 : 10); add('crit', road ? 3 : 6); add('hpPct', 10); }
  return out;
}
/** Every set effect a set of equipped pieces gives, added up (pieces of one tier count together, of any class). */
export function setEffects(equipped) {
  const n = {};
  for (const slot of GEAR_SLOTS) { const it = equipped && equipped[slot]; if (it && it.rv === 5 && it.tier) n[it.tier] = (n[it.tier] || 0) + 1; }
  const out = {};
  for (const t in n) for (const [k, v] of Object.entries(setEffect(+t, n[t]))) out[k] = (out[k] || 0) + v;
  return { counts: n, stats: out };
}

// --- A piece -----------------------------------------------------------------------------------------------------
/** A piece's name: its set, and its kind. */
export function pieceName(slot, tier, cls) {
  const S = GEAR_SETS[tier] ? GEAR_SETS[tier].name : 'Worn';
  if (slot === 'weapon') return `${S} ${WEAPON_TYPE[cls] || 'Sword'}`;
  const kind = classBound(slot, tier) && cls && PIECE[cls] ? PIECE[cls][slot] : PIECE.all[slot];
  return `${S} ${kind}`;
}

let made = 0;
/** Make a piece: `boss` gear has four lines two tiers up; `how` says how its flames are rolled. */
export function makePiece(rng, { slot, tier, cls = null, boss = false, how = 'drop', id = null, field = false } = {}) {
  const T = tier === STARTER_TIER || GEAR_TIERS.includes(tier) ? tier : tierFor(tier || 1);
  const bound = classBound(slot, T);
  const piece = { id: id || 'g' + Math.floor(rng() * 2176782336).toString(36) + '-' + (made++).toString(36), rv: 5, slot, tier: T, ilvl: T, cls: bound ? cls || 'warrior' : null, boss: !!boss, plus: 0, stars: 0, ...(field && !boss ? { field: true } : {}) }; // (2.4) field: dropped by an ordinary monster
  piece.flames = rollFlames(rng, piece, how);
  return refresh(piece);
}

/** Work a piece's name, rarity and stats out again (after its flames, + level or Eternal level change). */
export function refresh(piece) {
  if (piece.fixedName) piece.name = piece.fixedName; // an Eternal keeps its own name (Everblade)
  else if (!piece.starter) piece.name = pieceName(piece.slot, piece.tier, piece.cls);
  piece.rarity = rarityOf(piece);
  piece.stats = pieceStats(piece);
  return piece;
}

/**
 * Everything a piece gives, for a wearer of this class: the base, made stronger by the Anvil (items.js plusMult; Attack
 * by its square, as before) and an Eternal's level; its flames on top, never made stronger by the Anvil (MapleStory's
 * flames are not multiplied by Star Force).
 */
export function pieceStats(piece, wearer = null, plusMult = null, atkPow = (u) => u * u) {
  const cls = wearer || piece.cls;
  const base = baseStats(piece.slot, piece.tier, piece.cls || cls);
  const up = (plusMult ? plusMult(piece.plus || 0) : 1) * (piece.eternal ? 1 + GEAR.eternalGrow * ((piece.level || 1) - 1) : 1);
  const upA = up === 1 ? 1 : atkPow(up);
  const out = {};
  const add = (k, v) => { if (v) out[k] = (out[k] || 0) + v; };
  for (const [k, v] of Object.entries(base)) {
    if (k === 'ms') { add(k, v); continue; }
    const key = k === 'atk' ? atkKey(cls) : k;
    add(key, Math.round(v * (k === 'ad' || k === 'sp' || k === 'atk' ? upA : up))); // Attack grows faster (items.js UPGRADE_POWER)
  }
  for (const f of piece.flames || []) {
    const F = FLAMES[f.k];
    if (!F) continue;
    const v = F.val(f.t, piece.tier);
    if (F.pair) for (const k of F.pair) add(k, v);
    else if (f.k === 'atk' || f.k === 'watk') add(atkKey(cls), v);
    else add(f.k, v);
  }
  return out;
}

/** A flame line, said: "+44 STR", "+12% Boss Damage". */
export function flameText(f, tier) {
  const F = FLAMES[f.k];
  if (!F) return '';
  const v = F.val(f.t, tier);
  return `+${v}${F.pct ? '%' : ''} ${F.label}`;
}

// --- Pieces made before the rework ------------------------------------------------------------------------------
/** The tier an old piece of this item level becomes: the highest at or below it (under 10: a starter piece). */
export const tierOfOld = (ilvl) => ((ilvl || 1) < GEAR_TIERS[0] ? STARTER_TIER : tierFor(ilvl || 1));
/** The flames an old piece's colour becomes: lines whose tiers add up to that colour's score (boss gear: four lines). */
export function flamesForRarity(slot, rarity, boss, cls) {
  const want = RARITY_AT[Math.max(0, Math.min(6, rarity || 0))] + (rarity > 0 ? 1 : 0);
  const n = boss ? 4 : Math.max(1, Math.min(4, Math.ceil(want / 3)));
  const [main, second] = CLASS_TWO[cls] || CLASS_TWO.warrior;
  const pair = Object.keys(FLAMES).find((k) => FLAMES[k].pair && FLAMES[k].pair.includes(main) && FLAMES[k].pair.includes(second));
  // (round 4) only lines the class uses in full, so the score is the colour it was
  const order = (slot === 'weapon' ? ['watk', main, 'boss', 'dmg'] : [main, 'atk', 'allPct', pair]).filter((k) => flamePool(slot).includes(k));
  const lo = boss ? 1 + BOSS_UP : 1, hi = boss ? MAX_FLAME_TIER : 5;
  const out = [];
  let left = Math.max(want, n * lo);
  for (let i = 0; i < n; i++) {
    const t = Math.max(lo, Math.min(hi, Math.round(left / (n - i))));
    out.push({ k: order[i % order.length], t });
    left -= t;
  }
  return out;
}
/**
 * (gear rework) A piece from before: the same slot, of the tier its item level reaches, keeping its + level and stars,
 * its colour made into flames, an Eternal its level. Immortal effects, set effects and Eternal passives are gone.
 * `cls`: the wearer's class (armor from tier 100 is a class's own).
 */
export function convertOld(item, cls = null) {
  if (!item || item.rv === 5) return item;
  const tier = item.eternal ? 200 : tierOfOld(item.ilvl);
  const boss = !!item.eternal || (item.rarity || 0) >= 5;
  const wcls = item.cls || cls || null;
  const piece = { id: item.id || 'g-old', rv: 5, slot: item.slot, tier, ilvl: tier, cls: classBound(item.slot, tier) ? wcls || 'warrior' : null, boss,
    plus: Math.max(0, Math.min(20, item.plus || 0)), stars: item.stars || 0 };
  if (item.slot === 'weapon' && tier === STARTER_TIER && (item.id === 'starter' || !(item.rarity > 0))) { piece.starter = true; piece.name = item.name; }
  piece.flames = flamesForRarity(item.slot, Math.min(6, item.rarity || 0), boss, wcls);
  if (item.eternal) Object.assign(piece, { eternal: true, level: item.level || 1, xp: item.xp || 0, fixedName: item.name });
  for (const k of ['locked', 'pot', 'struck', 'fav']) if (item[k] !== undefined) piece[k] = item[k];
  if (piece.pot) migratePot(piece.pot); // every Potential line a stat
  return refresh(piece);
}

// --- Rolling flames again -----------------------------------------------------------------------------------------
/** What a roll of a piece's flames costs: Recasting Sand by its tier, or one Starfire. */
export const flameCost = (piece, how) => (how === 'starfire' ? { starfire: 1 } : { sand: 1 + Math.floor((piece.tier || 1) / 50) });
/**
 * (14 Dec) Ko Ko: flames "like maplestory, where u use the flaming item for the specific level gear". As MapleStory's
 * Powerful flame (gear up to level 150) and Eternal flame (any): Recasting Sand on pieces of tier 150 and below, Starfire
 * on any. '' if it may, else why not.
 */
export const SAND_MAX_TIER = 150;
/** (2.77.2) The level a piece can be worn from: its own, or earlier when it was made to fit somebody (Bram, after Edric's Colours). */
export const wearLevel = (it) => (it && (it.fit > 0 ? Math.min(it.fit, it.tier || 0) : it.tier)) || 0;
export const flameBlock = (piece, how) => (!piece || piece.rv !== 5 || piece.starter ? 'This piece has no flames to roll.' : how !== 'starfire' && (piece.tier || 0) > SAND_MAX_TIER ? `Recasting Sand works on gear of level ${SAND_MAX_TIER} and below: this needs Starfire.` : '');
/** The flame value on each stat of a piece, and the highest flame tier behind it (for "+44" in that tier's colour). */
export function flameParts(piece, wearer = null) {
  const cls = wearer || piece.cls, out = {};
  for (const f of (piece && piece.flames) || []) {
    const F = FLAMES[f.k];
    if (!F) continue;
    const v = F.val(f.t, piece.tier);
    const keys = F.pair ? F.pair : [f.k === 'atk' || f.k === 'watk' ? atkKey(cls) : f.k];
    for (const k of keys) { const o = out[k] || (out[k] = { v: 0, t: 0 }); o.v += v; o.t = Math.max(o.t, f.t); }
  }
  return out;
}
/** Each flame tier's colour, 1 to 7 (MapleStory shows bonus stats apart; here the tier sets the colour of the +). */
export const FLAME_COLORS = [null, '#b9bdc7', '#58c98b', '#5aa2ff', '#b97aff', '#ef6bd6', '#ffa53a', '#ffd24a']; // (2.6.8) tier 5 pink, not red: Ko Ko, "the red stat colors make it look bad like it has negative effects"

/**
 * Fit a piece's flames to a colour: the lines rolled as usual, then tiers raised or lowered (and lines added or taken
 * away) until the flame score lands in that colour's band. For what still asks for a colour (a quest's reward, the
 * trial's standard gear) until each source is reworked (docs/design/gear-rework.md stage 4).
 */
export function fitFlames(rng, piece, rarity, forCls = null) {
  const r = Math.max(0, Math.min(6, rarity | 0));
  const lo = RARITY_AT[r], hi = r < 6 ? RARITY_AT[r + 1] - 1 : 4 * MAX_FLAME_TIER;
  const floor = piece.boss ? 1 + BOSS_UP : 1, cap = piece.boss ? MAX_FLAME_TIER : 5;
  const F = piece.flames;
  // the class the score is for (an any-class piece: the one it suits best, settled once, so the steering keeps to it)
  // (an any-class piece rolled for a hero: steered for that hero's class)
  let fitCls = piece.cls || (forCls && CLASS_TWO[forCls] ? forCls : null);
  if (!fitCls) { let best = -1; for (const c in CLASS_TWO) { const v = flameScoreFor(piece, c); if (v > best) { best = v; fitCls = c; } } }
  for (let guard = 0; guard < 300; guard++) {
    const sc = flameScoreFor(piece, fitCls);
    if (sc < lo) {
      // a line the class can't use: half the time it becomes one it can (what Recasting Sand would have given)
      const dud = F.find((f) => lineWorth(f.k, fitCls) < 1);
      if (dud && rng() < 0.5) {
        const good = flamePool(piece.slot).filter((k) => lineWorth(k, fitCls) === 1 && !F.some((f) => f.k === k));
        if (good.length) { dud.k = good[Math.floor(rng() * good.length)]; continue; }
      }
      const up = F.filter((f) => f.t < cap && lineWorth(f.k, fitCls) > 0);
      if (!piece.boss && F.length < 4 && (!up.length || rng() < 0.3)) {
        const left = flamePool(piece.slot).filter((k) => !F.some((f) => f.k === k));
        if (left.length) { F.push({ k: left[Math.floor(rng() * left.length)], t: floor }); continue; }
      }
      if (!up.length) break;
      up[Math.floor(rng() * up.length)].t++;
    } else if (sc > hi) {
      const down = F.filter((f) => f.t > floor && lineWorth(f.k, fitCls) > 0);
      if (!down.length || (!piece.boss && F.length > 1 && rng() < 0.3)) { if (!piece.boss && F.length > 1) { F.splice(Math.floor(rng() * F.length), 1); continue; } if (!down.length) break; }
      down[Math.floor(rng() * down.length)].t--;
    } else break;
  }
  refresh(piece);
  // an any-class piece shows its best class's colour, which can be above the one steered for: bring it back down
  for (let guard = 0; guard < 50 && piece.rarity > r; guard++) {
    const lo2 = F.filter((f) => f.t > floor);
    if (!lo2.length) break;
    lo2[Math.floor(rng() * lo2.length)].t--;
    refresh(piece);
  }
  return piece;
}
