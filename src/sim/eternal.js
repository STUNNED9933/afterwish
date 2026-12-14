// Eternal gear (0.71): the tier above Immortal. Only the Granted, Caelum's four bosses, let it fall.
//
// - Each class gathers its own five pieces (weapon, helm, chest, boots, ring), one of each: a piece that
//   falls is always one the hero does not have yet, and with all five it falls as Eternity Essence.
// - Soulbound: never in the gear box, never traded, scrapped, sold or thrown away. It lives in its own
//   panel and is worn in its slot like anything else. A rebirth keeps every piece (worn and stowed),
//   brought back to level 1 with you like an Heirloom, and it grows with you.
// - It grows by Feeding: an Immortal from the gear box, or Eternity Essence, gives it experience. Each
//   level adds to its stats; levels 4, 7 and 10 open another passive slot. Feeding past the last level
//   comes back as Essence.
// - Its passives are its own pool, all damage: strongest on a boss, half that on anything else (ETERNAL_PASSIVES).
import { CLASS_STATS, AP_STATS } from './apstats.js'; // (level 200)
import { ETERNAL_RARITY, WEAPONS, SLOTS, STAT_KEYS, statRange, LEGACY_ROLL } from './items.js';
import { makePiece, refresh, convertOld } from './gear.js'; // (gear rework) an Eternal is the 200 set: its base grows with its level, no passives

export const ETERNAL = {
  // (0.73.1) a long road, not an afternoon: 30 levels on a rising curve (about 56,000 experience, some
  // 560 Immortals, to the top), its five passive slots spread along it
  maxLevel: 30,
  slotsAt: [1, 6, 12, 20, 30], // the levels that open a passive slot (one at level 1)
  statPerLevel: 0.02, // +2% to every stat a level, on top of what it rolled (+58% at 30)
  potencyPerLevel: 0.025, // and +2.5% to its passives (+72.5% at 30)
  // (level 200) Ko Ko, 13 December 2026: "eternal gear should be leveled differently rather than feeding immortal gear";
  // he chose Eternal Fragments and gold (MapleStory's Star Force, with nothing lost on a failure: there are none). The
  // fragments come from the weekly bosses only. A piece to level 30 takes about 100; a full set about 600.
  forgeFrags: 20,
  levelCost: (level) => ({ frags: 1 + Math.floor(level / 5), gold: 40000 * level }),
  copyShare: 0.25, // (level 200) the same passive on a second piece adds this share of its own (the strongest counts in full)
  /** Experience from one level to the next: 54 at 1, 750 at 10, 4,520 at 29. */
  xpFor: (level) => 50 * level + 4 * level * level,
  // What Feeding gives
  immortalXp: 100, // an Immortal...
  starXp: 25, // ...and a little more for each of its stars
  plusXp: 5, // and each blacksmith +
  essenceXp: 600, // one Eternity Essence
  essencePerDrop: 3, // what a piece falls as when the hero has all five
  firstKill: 2, // (0.73) Eternity Essence the first time each Granted falls to a hero (8 in all)
  forgeCost: 8, // (0.74) Essence to forge a piece you do not have (the four first kills make one)
  veteran: 4, // (0.74) more, once, for each Granted a hero had beaten before 0.74 (when they had twice the health)
  GRANTED: ['ianitor', 'arbiter', 'desiderium', 'fiat'],
  partyShare: 2, // (0.74.1) a party shares twice the chance between them (a pair: the whole of it each)
  pity: 0.02, // (0.71.1) +2% for each Granted beaten without one (reset when one falls)
  // The chance a Granted lets one fall, by Caelum map (the Sky Road first)
  chance: { skyroad: 0.05, answers: 0.06, wants: 0.07, zenith: 0.08 },
};

const NAMES = {
  weapon: { warrior: 'Everblade', archer: 'Everstring', rogue: 'Everfangs', mage: 'Everflame Staff' },
  helm: 'Crown Without End',
  chest: 'Mantle of Always',
  boots: 'Unending Stride',
  ring: 'The Last Ring',
};

/**
 * The pool (0.75.1): every passive is damage. (1.9.37) Each works at full strength on every enemy (it was strongest
 * on a boss, with OTHER_SHARE of that on everything else).
 * [lo, hi] is the range a roll lands in (q, 0 to 1); level adds potencyPerLevel on top. {v} is the boss
 * number and {o} the one for everything else, worked out, in the text.
 */
export const OTHER_SHARE = 1; // (1.9.37) full strength on everything (was half off bosses)
// (level 200) a quarter to a fifth of what they were, and they add to one bonus (world.js) where they multiplied each
// other: a full set at level 30 adds about +100% on a boss in a fight that meets most of their conditions.
export const ETERNAL_PASSIVES = {
  colossus: { name: 'Colossus Breaker', range: [0.06, 0.1], pct: true, desc: 'You deal {v} more damage.' },
  sunder: { name: 'Sunder', range: [0.0012, 0.002], pct: true, dec: 1, all: true, desc: 'Each of your hits makes the enemy take {v} more from you, stacking up to 30 times (for 8 s after your last hit).' },
  focus: { name: 'Fixed Gaze', range: [0.004, 0.006], pct: true, dec: 1, all: true, desc: 'Each hit on the same enemy deals {v} more than the last, up to 30 hits. Hitting another starts again.' },
  titanfall: { name: 'Titanfall', range: [0.4, 0.6], pct: true, desc: 'Your hits deal an extra {v} of your attack damage (at most 4 times a second).' },
  openwound: { name: 'Open Wound', range: [0.12, 0.2], pct: true, desc: 'Your critical hits deal {v} more.' },
  relentless: { name: 'Relentless', range: [0.01, 0.015], pct: true, dec: 1, desc: 'For every tenth of its health an enemy has lost, you deal {v} more to it: up to ten times that near the end.' },
  guardbreak: { name: 'Guardbreaker', range: [0.1, 0.16], pct: true, desc: 'An enemy that is stunned or slowed takes {v} more from you. (The passing slow of a class skill or of your subclass\'s Z X C skills does not count.)' },
  duelist: { name: 'Duelist', range: [0.06, 0.09], pct: true, all: true, desc: 'You deal {v} more to an enemy with no other within 12 m of you. A boss counts as alone with only its lesser enemies around.' },
  deathmark: { name: 'Death Mark', range: [0.6, 1], pct: true, desc: 'Every 8 seconds, your next hit deals {v} more.' },
};
export const ETERNAL_KEYS = Object.keys(ETERNAL_PASSIVES);

/** How strong a passive is on this piece (its roll and the piece's level). */
export function passiveValue(p, item) {
  const P = ETERNAL_PASSIVES[p.key];
  if (!P) return 0;
  const [lo, hi] = P.range;
  return (lo + (p.q || 0) * (hi - lo)) * (1 + ETERNAL.potencyPerLevel * ((item.level || 1) - 1));
}

/** A passive's text, its number worked out (and in gold for the html tooltip). */
export function passiveText(p, item, html = false) {
  const P = ETERNAL_PASSIVES[p.key];
  if (!P) return '';
  const v = passiveValue(p, item);
  const fmt = (x) => (P.pct ? `${(x * 100).toFixed(P.dec || 0)}%` : `${x.toFixed(P.dec || 0)}${P.unit || ''}`);
  const b = (t) => (html ? `<b class="pot">${t}</b>` : t);
  return P.desc.replace('{v}', b(fmt(v))).replace('{o}', b(fmt(v * OTHER_SHARE)));
}

/** How many passive slots a piece has open at its level (a piece from before 0.73.1 keeps any extra it had). */
export const slotsOpen = (item) => Math.max(ETERNAL.slotsAt.filter((l) => (item.level || 1) >= l).length, (item.passives || []).length);

/** (0.73.1) The level that opens this piece's next passive slot, or null. */
export function nextSlotAt(item) {
  const have = (item.passives || []).length;
  return ETERNAL.slotsAt.find((l, i) => i >= have && l > (item.level || 1)) ?? null;
}

/** Experience still to go to the last level. */
export function xpToMax(item) {
  let need = 0;
  for (let l = item.level || 1; l < ETERNAL.maxLevel; l++) need += ETERNAL.xpFor(l);
  return Math.max(0, need - (item.xp || 0));
}

/** What an Immortal is worth fed to an Eternal. */
export function feedValue(item) {
  return ETERNAL.immortalXp + ETERNAL.starXp * (item.stars || 0) + ETERNAL.plusXp * (item.plus || 0);
}

/** Roll a passive the piece does not have yet. */
function newPassive(item, rng) {
  const have = new Set((item.passives || []).map((p) => p.key));
  const left = ETERNAL_KEYS.filter((k) => !have.has(k));
  const key = left[Math.floor(rng() * left.length)] || ETERNAL_KEYS[0];
  return { key, q: Math.round(rng() * 100) / 100 };
}

/** Fill any passive slot its level has opened. */
export function fillSlots(item, rng) {
  if (item && item.rv === 5) return; // (gear rework) no passives
  item.passives = item.passives || [];
  const open = ETERNAL.slotsAt.filter((l) => (item.level || 1) >= l).length;
  while (item.passives.length < open && item.passives.length < ETERNAL_KEYS.length) item.passives.push(newPassive(item, rng));
}

/**
 * Give a piece experience. Returns what did not fit (past the last level), in experience, so the caller
 * hands it back as Essence. Levels add to its stats (see eternalStats) and may open passive slots.
 */
export function feed(item, xp, rng) {
  item.xp = (item.xp || 0) + xp;
  item.level = item.level || 1;
  while (item.level < ETERNAL.maxLevel && item.xp >= ETERNAL.xpFor(item.level)) {
    item.xp -= ETERNAL.xpFor(item.level);
    item.level++;
  }
  let over = 0;
  if (item.level >= ETERNAL.maxLevel) {
    over = item.xp;
    item.xp = 0;
  }
  fillSlots(item, rng);
  if (item.rv === 5) refresh(item); // (gear rework) each level makes its base stronger (gear.js GEAR.eternalGrow)
  return over;
}

/**
 * (0.75) Every stat on every piece: its slot's main stat first, then all the rest. The power line is the
 * class's own (Spell Power for the Mage, Attack Damage for the rest), so none of it is wasted.
 */
export function eternalLines(slot, cls) {
  const power = cls === 'mage' ? 'sp' : 'ad';
  const main = { weapon: power, helm: 'hp', chest: 'armor', boots: 'ms', ring: 'haste' }[slot] || power;
  const own = CLASS_STATS[cls] || CLASS_STATS.warrior; // (level 200) of the four stats, only the class's main and secondary
  return [main, ...STAT_KEYS.filter((k) => k !== main && k !== (power === 'ad' ? 'sp' : 'ad') && (!AP_STATS.includes(k) || own.includes(k)))];
}

/** Set every line of a piece from its roll quality (0 to 1 a line), at its item level. */
function setLines(item, q) {
  item.stats = {};
  item.q = {};
  item.qv = {};
  for (const k of eternalLines(item.slot, item.ecls)) {
    item.stats[k] = 1; // the key first, so statRange sees the line
    const { lo, hi } = statRange(item, k);
    item.q[k] = q[k];
    item.stats[k] = item.qv[k] = Math.max(1, Math.round(lo + q[k] * (hi - lo)));
  }
}

/** A new Eternal piece for this class and slot. */
export function rollEternal(rng, ilvl, slot, cls) {
  const n = NAMES[slot];
  if (!LEGACY_ROLL.on) {
    // (gear rework) the 200 set's piece for this slot: boss gear (four flame lines, two tiers up), level 1, its old name
    const piece = makePiece(rng, { slot, tier: 200, cls: cls || 'warrior', boss: true });
    Object.assign(piece, { eternal: true, level: 1, xp: 0, fixedName: typeof n === 'string' ? n : n[cls] || n.warrior });
    return refresh(piece);
  }
  const item = {
    id: 'e' + slot + '-' + Math.floor(rng() * 1e9).toString(36),
    name: typeof n === 'string' ? n : n[cls] || n.warrior,
    slot, rarity: ETERNAL_RARITY, ilvl, stats: {}, plus: 0, rv: 4, ev: 3, ecls: cls || 'warrior',
    eternal: true, level: 1, xp: 0, passives: [],
  };
  if (slot === 'weapon' && cls && WEAPONS[cls]) item.cls = cls;
  const q = {};
  for (const k of eternalLines(slot, item.ecls)) q[k] = Math.round(rng() * 100) / 100;
  setLines(item, q);
  fillSlots(item, rng);
  return item;
}

/**
 * (0.75) A piece from before 0.75 (four lines, a little above an Immortal) made over with every stat at
 * the new strength. Its level, experience, passives and blacksmith work are kept; each line is set at a
 * good roll (70%), the old ones and the new alike, to be rerolled from there.
 */
export function remakeEternal(item, cls) {
  if (!item || !item.eternal || item.ev === 3 || item.rv === 5) return item;
  item.ev = 3;
  item.ecls = item.cls || cls || 'warrior';
  const q = {};
  for (const k of eternalLines(item.slot, item.ecls)) q[k] = 0.7;
  setLines(item, q);
  return item;
}

/** (0.76) Wearing a full set of Eternal gear (and not choosing to hide it): the hero takes their Eternal form. */
export function eternalForm(p) {
  return !!p && !p.eformOff && !p.plain && !!p.equipped && // (1.10) and not while the hero looks plain
    SLOTS.every((s) => p.equipped[s] && p.equipped[s].eternal);
}

/** The pieces a hero has, worn or stowed, by slot. */
export function eternalsOwned(p) {
  const out = {};
  for (const slot of SLOTS) {
    const worn = p.equipped && p.equipped[slot];
    if (worn && worn.eternal) out[slot] = worn;
    else if (p.eternals && p.eternals[slot]) out[slot] = p.eternals[slot];
  }
  return out;
}

/** The slots a falling piece may take (ones the hero has none for). */
export const eternalMissing = (p) => SLOTS.filter((s) => !eternalsOwned(p)[s]);

/** The passives of every Eternal worn, added up by key. */
export function eternalMods(equipped) {
  // (level 200) a passive counts once, at its strongest; the same one on another piece adds a quarter of its own.
  // Ko Ko, 13 December 2026: "eternals passive may be too strong" (a full set of 25 passives, each multiplying the rest,
  // hit about a thousand times an Immortal +10 set); he chose to rework them, each "unique but also give dmg bonus".
  const all = {};
  for (const slot of SLOTS) {
    const it = equipped && equipped[slot];
    if (!it || !it.eternal) continue;
    for (const p of it.passives || []) (all[p.key] = all[p.key] || []).push(passiveValue(p, it));
  }
  const out = {};
  for (const k in all) {
    const v = all[k].sort((a, b) => b - a);
    out[k] = v[0] + ETERNAL.copyShare * v.slice(1).reduce((a, b) => a + b, 0);
  }
  return out;
}

/** A save's Eternal store, cleaned: one piece a slot, only real Eternals. */
export function cleanEternals(raw, cls = null) {
  const out = {};
  for (const slot of SLOTS) {
    const it = raw && raw[slot];
    out[slot] = it && it.eternal && it.slot === slot ? (LEGACY_ROLL.on ? it : convertOld(it, cls)) : null; // (gear rework) made into the 200 set
  }
  return out;
}

/**
 * (level 200) What a set's passives add in an ordinary boss fight, for Combat Power (power.js): each at the share of
 * its condition a fight usually meets (stacks half built, half the enemy's health gone, a crit as often as you crit).
 */
export const TYPICAL = { colossus: 1, sunder: 15, focus: 15, relentless: 5, guardbreak: 0.4, duelist: 0.7, deathmark: 0.08, titanfall: 0.3 };
export function eternalTypical(ev, crit = 0) {
  if (!ev) return 0;
  let b = 0;
  for (const k in ev) b += k === 'openwound' ? ev[k] * Math.min(1, crit / 100) : ev[k] * (TYPICAL[k] || 0);
  return b;
}
