// (1.17) Potentials: random lines on gear (since 14 Dec 2026 every piece Rare and up), rolled with cubes.
//
// Every Eternal or Immortal piece can carry a Potential: a grade (Rare, Epic, Mythic, Wish) and three lines. A
// Wishglass rolls all three again (a Starseal keeps one of them as it is); each roll may also raise the grade, and a
// piece that has been rolled often enough at one grade always rises (bad luck is not forever). The first line is
// always of the grade; the other two often of the grade below.
//
// What they do is felt everywhere, and on Nightmare they are the one strength the bosses do not measure: a
// Nightmare boss is sized to your damage without your Potentials (world.js noteDamage), so they shorten every
// fight, and let you take on a boss raised above your measure (the rank wager) and win.
//
// Wishglass and Starseals are never bought: they come from risk (a wagered Nightmare boss, the cursed Wishglass chest,
// now and then a Nightmare elite).

// (14 Dec 2026) Ko Ko: "can we move the stat reroll to potential lines, that can be rerolled randomly with cubes? ... so no
// more rerolling each stat line". Potential on every piece Rare and up; cubes of several kinds, each able to raise the
// grade only so far ("only strong weekly/ monthly bosses gives cubes for rarity above mythic (immortal, eternal).
// Crafting the cubes should also be difficult"). Grades: Rare, Epic, Mythic, Immortal (the old Wish), Eternal.
import { GEAR_TIERS, tierOfOld } from './gear.js';
export const POT_GRADES = [
  null,
  { name: 'Rare', color: '#5aa2ff' },
  { name: 'Epic', color: '#b97aff' },
  { name: 'Mythic', color: '#ef6bd6' }, // (2.6.8) pink, not red
  { name: 'Immortal', color: '#ffd24a' },
  { name: 'Eternal', color: '#7affd8' },
];
export const POT_MAX = 5;
/** Each roll's chance to raise the grade, and the rolls after which it always rises (from that grade). */
export const POT_UP = { 1: { chance: 0.06, pity: 25 }, 2: { chance: 0.025, pity: 60 }, 3: { chance: 0.01, pity: 140 }, 4: { chance: 0.004, pity: 300 } };
/**
 * (14 Dec) The cubes: what each is called, the highest grade it can raise a piece to (and roll at), where it comes from.
 * `key`: where a hero keeps the count (the Wishglass keeps its old place, p.wishglass). Never bought with money.
 */
export const CUBES = {
  prism: { name: 'Dull Prism', max: 2, key: 'prism', color: '#9fb4d8', from: 'daily bosses, bosses along the road, the World Boss, Crake in Haven for shards, Mira\'s bench' },
  wishglass: { name: 'Wishglass', max: 3, key: 'wishglass', color: '#ff5d7a', from: 'weekly bosses, Crake in Haven, Mira\'s bench' },
  starlit: { name: 'Gilded Prism' /* (2.60.1: 'Starlit', which is what a map is now) */, max: 4, key: 'starlit', color: '#ffd24a', from: 'weekly bosses' },
  aeon: { name: 'Aeon Prism', max: 5, key: 'aeon', color: '#7affd8', from: 'weekly bosses on Hard, rarely' },
};
export const CUBE_IDS = Object.keys(CUBES);
/**
 * (2.50.0) The Sealed Prism, from a boss beaten on Hard (gearsources.js LAIR_HARD): it reaches as far as a Wishglass, but only on gear up to that boss's own
 * tier, so a boss that falls in one blow gives nothing for the gear that did it. Kept by tier (p.sealed: { tier: count }), never sold at the auction.
 */
export const SEALED = { name: 'Sealed Prism', max: 3, key: 'sealed', color: '#ff9f6a', from: 'bosses beaten on Hard, once a day each' };
export function cleanSealed(raw) {
  const out = {};
  if (raw && typeof raw === 'object') for (const [t, n] of Object.entries(raw)) { const T = Math.floor(Number(t)), N = Math.floor(Number(n)); if (GEAR_TIERS.includes(T) && N > 0) out[T] = Math.min(9999, N); }
  return out;
}
/** The tier of the Sealed Prism this piece would use: the lowest that reaches it (null: none does). */
export function sealedFor(p, item) {
  const need = item ? item.tier || tierOfOld(item.ilvl) : Infinity;
  return Object.keys(p.sealed || {}).map(Number).filter((t) => t >= need && p.sealed[t] > 0).sort((a, b) => a - b)[0] ?? null;
}
export const sealedCount = (p) => Object.values(p.sealed || {}).reduce((a, n) => a + n, 0);
/**
 * (14 Dec) What a Boss Hall clear pays in cubes, by kind and difficulty: [cube, count, chance]. Only the weekly bosses pay
 * the cubes that reach past Mythic (Starlit, and on Hard, rarely, Aeon).
 */
export const CUBE_PAY = {
  daily: { easy: [['prism', 1, 0.5]], normal: [['prism', 1, 1]], hard: [['prism', 2, 1], ['sealed', 1, 1]], nightmare: [['prism', 3, 1], ['sealed', 2, 1], ['wishglass', 1, 1]] }, // (2.50.0) it was a Wishglass one time in three: a Sealed Prism of its own tier, every time
  weekly: { easy: [['prism', 2, 1]], nightmare: [['prism', 6, 1], ['wishglass', 4, 1], ['starlit', 2, 1], ['aeon', 1, 0.2]], normal: [['prism', 3, 1], ['wishglass', 1, 1], ['starlit', 1, 0.25]], hard: [['prism', 4, 1], ['wishglass', 2, 1], ['starlit', 1, 1], ['aeon', 1, 0.06]] },
};
/**
 * (14 Dec) Cubes made at the forge: Ko Ko, "Crafting the cubes should also be difficult". A Dull Prism from 40 Ore of a
 * tier of 100 or more, Boss Coins and gold; a Wishglass from eight Dull Prisms, more Boss Coins and far more gold. The
 * cubes past Mythic are never made: only the weekly bosses give them.
 */
export const CUBE_CRAFT = {
  prism: { ore: 40, oreFrom: 100, coins: 3, gold: 250000 },
  wishglass: { prisms: 8, coins: 12, gold: 2000000 },
};
/** A field boss of level 100 and up, the first time each day: a Dull Prism this often. */
export const CUBE_FIELD = { from: 100, chance: 0.4 };
/** A save's cubes, cleaned (the Wishglass is kept apart, as before). */
export function cleanCubes(raw) {
  const out = {};
  for (const id of CUBE_IDS) if (id !== 'wishglass') out[id] = Math.max(0, Math.min(9999, Math.floor(Number(raw && raw[id]) || 0)));
  return out;
}
/** How many of a cube a hero has. */
export const cubeCount = (p, id) => (CUBES[id] ? Math.max(0, Math.floor((id === 'wishglass' ? p.wishglass : p.cubes && p.cubes[id]) || 0)) : 0);
/** The lines: what each says, its value at each grade (index 1 to 4), the lowest grade it appears at, how often. */
export const POT_LINES = {
  nm: { text: (v) => `+${v}% damage to Nightmare bosses`, vals: [0, 5, 8, 12, 16, 20], w: 3 },
  boss: { text: (v) => `+${v}% damage to bosses`, vals: [0, 4, 6, 9, 13, 17], w: 4 },
  all: { text: (v) => `+${v}% damage`, vals: [0, 3, 5, 7, 10, 13], w: 5 },
  // (gear rework) stats only, as MapleStory's cubes: crit damage on rings, the cooldown line on helms (as its hats)
  crit: { text: (v) => `+${v}% critical damage`, vals: [0, 8, 12, 18, 25, 32], w: 4, slots: ['ring'] },
  critRate: { text: (v) => `+${v}% crit chance`, vals: [0, 2, 3, 4, 6, 8], w: 3 },
  reset: { text: (v) => `${v}% chance a cooldown does not start`, vals: [0, 2, 3, 4, 6, 8], w: 4, slots: ['helm'] },
  doom: { text: (v) => `Blows that cannot be parried hit you ${v}% softer`, vals: [0, 8, 12, 18, 25, 32], w: 3 },
  // (14 Dec) MapleStory's commonest lines, now that every piece Rare and up has a Potential: main stat %, Attack %, Health %
  stat: { text: (v) => `+${v}% main stat`, vals: [0, 3, 6, 9, 12, 15], w: 8 },
  att: { text: (v) => `+${v}% attack`, vals: [0, 2, 4, 6, 9, 12], w: 4, slots: ['weapon', 'ring'] },
  hpPct: { text: (v) => `+${v}% health`, vals: [0, 3, 6, 9, 12, 15], w: 5 },
};
/** (gear rework) A line from before that is not a stat now: what it becomes (at the grade it was). */
const OLD_LINE = { haste: 'reset', form: 'all', parry: 'all', star: 'boss' };
/** (gear rework) A Potential from before: every line a stat (at the same grade), the grade kept. */
export function migratePot(pot) {
  if (!pot || !Array.isArray(pot.l)) return pot;
  pot.l = pot.l.map(([id, v]) => {
    if (POT_LINES[id]) return [id, v];
    const to = OLD_LINE[id] || 'all';
    return [to, lineValue(to, pot.g || 1)];
  });
  return pot;
}
export const POT_IDS = Object.keys(POT_LINES);

/** Can this piece carry a Potential? (14 Dec) Every piece Rare and up (and every Eternal). */
export function canPotential(item) {
  if (item && item.rv === 5) return !!item.eternal || !!(item.pot && item.pot.l && item.pot.l.length) || (item.rarity || 0) >= POT_FROM_RARITY; // (a Potential once given stays, whatever its flames make its colour)
  return !!item && (item.eternal || item.rarity >= 6);
}
/** (14 Dec) Ko Ko: "All gear, Rare and up". */
export const POT_FROM_RARITY = 2;
/** (gear rework) Ko Ko: Potentials stay, stats only, on tier 160 and up. */
export const POT_FROM_TIER = 160;

/** The value a line has at a grade. */
export const lineValue = (id, grade) => (POT_LINES[id] ? POT_LINES[id].vals[Math.max(1, Math.min(POT_MAX, grade))] : 0);

/** One line, rolled at `grade` (the pool is the lines open at that grade; no more than two of one kind). */
function rollLine(rng, grade, have, slot = null) {
  const pool = POT_IDS.filter((id) => (POT_LINES[id].min || 1) <= grade && have.filter((h) => h === id).length < 2 && lineValue(id, grade) > 0 && (!POT_LINES[id].slots || !slot || POT_LINES[id].slots.includes(slot)));
  let total = 0;
  for (const id of pool) total += POT_LINES[id].w;
  let r = rng() * total;
  for (const id of pool) {
    r -= POT_LINES[id].w;
    if (r <= 0) return id;
  }
  return pool[pool.length - 1];
}

/**
 * Roll a piece's Potential again (with a cube): maybe a grade up (always, at its pity; never past the cube's `max`), then
 * three lines. `lock` is the index of a line to keep (a Starseal). Returns { up } (true if the grade rose).
 */
export function rollPotential(item, rng, lock = null, max = POT_MAX) {
  const pot = item.pot || (item.pot = { g: 1, l: [], n: 0 });
  let up = false;
  if (pot.l.length && pot.g < Math.min(POT_MAX, max)) { // (14 Dec) a cube raises the grade only as far as its own
    pot.n = (pot.n || 0) + 1;
    const U = POT_UP[pot.g];
    if (rng() < U.chance || pot.n >= U.pity) {
      pot.g++;
      pot.n = 0;
      up = true;
    }
  }
  const keep = lock != null && pot.l[lock] && !up ? pot.l[lock] : null; // (a grade up rolls all three fresh, at the new grade)
  const lines = [];
  const ids = [];
  for (let i = 0; i < 3; i++) {
    if (keep && i === lock) {
      lines.push(keep);
      ids.push(keep[0]);
      continue;
    }
    // the first line of the grade; the others of it a third of the time, else one below (never below Rare)
    const g = i === 0 || rng() < 0.34 ? pot.g : Math.max(1, pot.g - 1);
    const id = rollLine(rng, g, ids, item.slot);
    ids.push(id);
    lines.push([id, lineValue(id, g)]);
  }
  pot.l = lines;
  return { up };
}

/** Everything worn adds up: { nm, boss, all, crit, haste, doom, form, parry, star } (percentages and seconds). */
export function potentialTotals(equipped) {
  const out = {};
  for (const slot in equipped || {}) {
    const it = equipped[slot];
    if (!it || !it.pot || !canPotential(it)) continue;
    for (const [id, v] of it.pot.l || []) out[id] = (out[id] || 0) + v;
  }
  return out;
}
