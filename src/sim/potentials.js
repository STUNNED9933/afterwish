// (1.17) Potentials: random lines on Eternal and Immortal gear, rolled with Wishglass.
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

export const POT_GRADES = [
  null,
  { name: 'Rare', color: '#6ab4ff' },
  { name: 'Epic', color: '#b07aff' },
  { name: 'Mythic', color: '#ffb84a' },
  { name: 'Wish', color: '#7affd8' },
];
export const POT_MAX = 4;
/** Each roll's chance to raise the grade, and the rolls after which it always rises (from that grade). */
export const POT_UP = { 1: { chance: 0.06, pity: 25 }, 2: { chance: 0.025, pity: 60 }, 3: { chance: 0.01, pity: 140 } };
/** The lines: what each says, its value at each grade (index 1 to 4), the lowest grade it appears at, how often. */
export const POT_LINES = {
  nm: { text: (v) => `+${v}% damage to Nightmare bosses`, vals: [0, 5, 8, 12, 16], w: 3 },
  boss: { text: (v) => `+${v}% damage to bosses`, vals: [0, 4, 6, 9, 13], w: 4 },
  all: { text: (v) => `+${v}% damage`, vals: [0, 3, 5, 7, 10], w: 5 },
  // (gear rework) stats only, as MapleStory's cubes: crit damage on rings, the cooldown line on helms (as its hats)
  crit: { text: (v) => `+${v}% critical damage`, vals: [0, 8, 12, 18, 25], w: 4, slots: ['ring'] },
  critRate: { text: (v) => `+${v}% crit chance`, vals: [0, 2, 3, 4, 6], w: 3 },
  reset: { text: (v) => `${v}% chance a cooldown does not start`, vals: [0, 2, 3, 4, 6], w: 4, slots: ['helm'] },
  doom: { text: (v) => `Blows that cannot be parried hit you ${v}% softer`, vals: [0, 8, 12, 18, 25], w: 3 },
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

/** Can this piece carry a Potential? Eternals and Immortals. */
export function canPotential(item) {
  if (item && item.rv === 5) return !!item.eternal || (item.tier || 0) >= POT_FROM_TIER; // (gear rework) tier 160 and up
  return !!item && (item.eternal || item.rarity >= 6);
}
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
 * Roll a piece's Potential again (with a Wishglass): maybe a grade up (always, at its pity), then three lines.
 * `lock` is the index of a line to keep (a Starseal). Returns { up } (true if the grade rose).
 */
export function rollPotential(item, rng, lock = null) {
  const pot = item.pot || (item.pot = { g: 1, l: [], n: 0 });
  let up = false;
  if (pot.l.length && pot.g < POT_MAX) {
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
