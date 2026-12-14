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
const PIECE = {
  all: { helm: 'Cap', chest: 'Vest', boots: 'Boots', ring: 'Ring' },
  warrior: { helm: 'Helm', chest: 'Plate', boots: 'Greaves' },
  archer: { helm: 'Hood', chest: 'Coat', boots: 'Boots' },
  rogue: { helm: 'Mask', chest: 'Garb', boots: 'Shoes' },
  mage: { helm: 'Hat', chest: 'Robe', boots: 'Slippers' },
};
const WEAPON_TYPE = { warrior: 'Sword', archer: 'Bow', rogue: 'Daggers', mage: 'Staff' };
/** A class's two stats (the class's, as apstats.js CLASS_STATS). */
const CLASS_TWO = { warrior: ['str', 'dex'], archer: ['dex', 'str'], rogue: ['luk', 'dex'], mage: ['int', 'luk'] };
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
  stat: (tier) => Math.round(2 + 0.25 * tier), // a piece's flat stat (each of the four on an all-class piece; its class's two on a class piece)
  hp: 38 * 0.9, // health: this times grow(tier), by slot below
  armor: 7 * 0.7,
  slotHp: { weapon: 0, helm: 1.2, chest: 1.6, boots: 0.6, ring: 0.5 },
  slotArmor: { weapon: 0, helm: 0.8, chest: 1.6, boots: 0.8, ring: 0 },
  slotStat: { weapon: 0.6, helm: 0.8, chest: 1, boots: 0.8, ring: 0.8 },
  ringAtk: 0.05, // a ring's Attack: this share of a weapon's of its tier
  bootMs: (tier) => Math.min(8, 2 + Math.floor(tier / 40)), // boots' Move Speed (MapleStory's shoes carry Speed); fixed, never a line
  eternalGrow: 0.02, // an Eternal's base grows this much a level it is fed (to 30: 1.58 times)
};
/** A weapon's Attack at a tier, before the Anvil. */
export const weaponAtk = (tier) => Math.round(GEAR.weaponAtk * grow(tier));

/** The stat a class's weapon carries its Attack in. */
export const atkKey = (cls) => (cls === 'mage' ? 'sp' : 'ad');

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
  for (const k of keys) out[k] = statN;
  if (GEAR.slotHp[slot]) out.hp = Math.round(GEAR.hp * g * GEAR.slotHp[slot]);
  if (GEAR.slotArmor[slot]) out.armor = Math.round(GEAR.armor * g * GEAR.slotArmor[slot]);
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
  const n = piece.boss ? 4 : 1 + pickW(rng, LINE_ODDS);
  const out = [];
  for (let i = 0; i < n && pool.length; i++) {
    const k = pool.splice(Math.floor(rng() * pool.length), 1)[0];
    const t = Math.min(MAX_FLAME_TIER, 1 + pickW(rng, FLAME_ODDS[how] || FLAME_ODDS.drop) + (piece.boss ? BOSS_UP : 0));
    out.push({ k, t });
  }
  return out;
}

/** The flame score: every line's tier, added up (4 to 28 on boss gear; 1 to 20 elsewhere). */
export const flameScore = (piece) => (piece.flames || []).reduce((s, f) => s + f.t, 0);
/** Rarity from the flame score, Common (0) to Immortal (6): the colour a piece shows. */
export const RARITY_AT = [0, 5, 9, 13, 17, 21, 25];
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
  if (n >= 2) { add('atk', Math.round(W * (road ? 0.06 : 0.1))); add('hp', Math.round(GEAR.hp * grow(tier) * 0.6)); }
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
  const S = GEAR_SETS[tier] ? GEAR_SETS[tier].name : 'Old';
  if (slot === 'weapon') return `${S} ${WEAPON_TYPE[cls] || 'Sword'}`;
  const kind = classBound(slot, tier) && cls && PIECE[cls] ? PIECE[cls][slot] : PIECE.all[slot];
  return `${S} ${kind}`;
}

let made = 0;
/** Make a piece: `boss` gear has four lines two tiers up; `how` says how its flames are rolled. */
export function makePiece(rng, { slot, tier, cls = null, boss = false, how = 'drop', id = null } = {}) {
  const T = GEAR_TIERS.includes(tier) ? tier : tierFor(tier || 1);
  const bound = classBound(slot, T);
  const piece = { id: id || 'g' + Math.floor(rng() * 2176782336).toString(36) + '-' + (made++).toString(36), rv: 5, slot, tier: T, ilvl: T, cls: bound ? cls || 'warrior' : null, boss: !!boss, plus: 0, stars: 0 };
  piece.flames = rollFlames(rng, piece, how);
  return refresh(piece);
}

/** Work a piece's name, rarity and stats out again (after its flames, + level or Eternal level change). */
export function refresh(piece) {
  piece.name = pieceName(piece.slot, piece.tier, piece.cls);
  piece.rarity = rarityOfScore(flameScore(piece));
  piece.stats = pieceStats(piece);
  return piece;
}

/**
 * Everything a piece gives, for a wearer of this class: the base, made stronger by the Anvil (items.js plusMult; Attack
 * by its square, as before) and an Eternal's level; its flames on top, never made stronger by the Anvil (MapleStory's
 * flames are not multiplied by Star Force).
 */
export function pieceStats(piece, wearer = null, plusMult = null) {
  const cls = wearer || piece.cls;
  const base = baseStats(piece.slot, piece.tier, piece.cls || cls);
  const up = (plusMult ? plusMult(piece.plus || 0) : 1) * (piece.eternal ? 1 + GEAR.eternalGrow * ((piece.level || 1) - 1) : 1);
  const out = {};
  const add = (k, v) => { if (v) out[k] = (out[k] || 0) + v; };
  for (const [k, v] of Object.entries(base)) {
    if (k === 'ms') { add(k, v); continue; }
    const key = k === 'atk' ? atkKey(cls) : k;
    add(key, Math.round(v * (k === 'ad' || k === 'sp' || k === 'atk' ? up * up : up))); // Attack grows by the square (items.js UPGRADE_POWER)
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
