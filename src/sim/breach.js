// Unbound Breaches (1.9.1): the endgame's repeatable fight. Since the Tear opened, the Unbound push through
// wherever the world is thin. A Breach is a tear that opens on a map out in the world: stand at it, kill what
// pours out until it is sealed, before it closes on its own. Each level you seal opens the next, harder one,
// with no top. Sealing pays Tearglass, spent at the exchange (1.9.27: in Ex Voto; a Breach is a world event now, at the world tier's level).
//
// Data and small pure helpers only; world.js runs it (startEvent('breach'), stepEvents).

export const BREACH = {
  r: 7, // m: the ring around the tear
  wait: 120, // s: an unopened tear waits this long for someone to come
  time: 100, // s: to seal it once it starts
  grace: 8, // s: with nobody near, it collapses
  wave: 5.5, // s between waves at level 1 (less as it rises, never under 3.2)
  per: 3, // Unbound per wave at level 1 (one more every 6 levels, at most 7)
  need: 22, // kills to seal at level 1 (one more every 2 levels, at most 50)
  captainAt: 0.5, // the captain comes through when the seal is half done
  daily: 3, // the first seals each day (UTC) pay double
  delay: 6, // s after arriving before a Breach opens, while hunting them
  again: 14, // s after one ends before the next opens, while hunting
};

/**
 * (1.9.27) A Breach is a world event now, not something hunted at a level you pick: its level is the world tier's
 * (II to VI, Nightmare). So the stickers come on the way (5 on II, 10 on III, the glow on IV, 30 on Nightmare), and
 * the Tearwoven from tier III.
 */
export const BREACH_TIER_LV = [0, 1, 5, 10, 15, 20, 30];
export const breachLevelFor = (tier) => BREACH_TIER_LV[Math.max(1, Math.min(BREACH_TIER_LV.length - 1, tier || 1))];

/** How much harder each level is (on top of the map's own enemies). */
export function breachScale(lv) {
  const n = Math.max(0, lv - 1);
  return { hp: 1 + 0.16 * n, dmg: 1 + 0.07 * n, elite: Math.min(0.6, n >= 4 ? 0.08 + 0.03 * (n - 4) : 0), affixes: lv >= 20 ? 3 : lv >= 10 ? 2 : 1 };
}
export const breachWave = (lv) => Math.max(3.2, BREACH.wave - 0.12 * (lv - 1));
export const breachPer = (lv) => Math.min(7, BREACH.per + Math.floor((lv - 1) / 6));
export const breachNeed = (lv) => Math.min(50, BREACH.need + Math.floor((lv - 1) / 2));
/** (1.9.5) The chance a seal also drops a Tearwoven piece for each hero there: from level 10, more as it rises. */
export const tearwovenChance = (lv) => (lv < 10 ? 0 : Math.min(0.5, 0.1 + 0.02 * (lv - 10)));
/** Tearglass for sealing a level (before the daily double). */
export const breachPay = (lv) => 6 + lv;

/** Which Unbound come through: thralls and acolytes, ash wolves from level 3, a cairn now and then from 8. */
export function breachTypes(lv) {
  const t = ['thrall', 'thrall', 'acolyte'];
  if (lv >= 3) t.push('ashwolf');
  if (lv >= 8) t.push('cairn');
  return t;
}

/** Firsts worth keeping: a sticker, a weapon glow. */
export const BREACH_MILESTONES = [
  { lv: 5, sticker: 'br_seal', label: 'the Sealed sticker' },
  { lv: 10, sticker: 'br_lord', label: 'the Down You Go sticker' },
  { lv: 15, glow: 'tearlight', label: 'the Tearlight weapon glow' },
  { lv: 30, sticker: 'br_rank', label: 'the Rank on Rank sticker' },
];

/**
 * The exchange (at the Waygate). cost: Tearglass. kind: what you get.
 * gear: one piece at your level on `weights` (Common to Immortal).
 */
export const BREACH_SHOP = [
  { id: 'cache', name: 'Unbound Cache', desc: 'One piece of gear at your level: Mythic or better, sometimes Immortal.', cost: 24, kind: 'gear', weights: [0, 0, 0, 0, 62, 34, 4] },
  { id: 'fragments', name: '5 Immortal Fragments', desc: 'Toward an Immortal of the slot you choose.', cost: 18, kind: 'misc', misc: 'fragment', n: 5 },
  { id: 'sigil', name: 'Lucky Star', desc: 'Half again as many drops for 30 minutes, bosses\' rare ones too.', cost: 14, kind: 'misc', misc: 'sigil', n: 1 },
  { id: 'dust', name: '10 Wishdust', desc: 'For reforging.', cost: 10, kind: 'dust', n: 10 },
  { id: 'sand', name: '10 Recasting Sand', desc: 'For rerolling lines.', cost: 12, kind: 'misc', misc: 'sand', n: 10 }, // (1.90)
  { id: 'ward', name: 'Anvil Ward', desc: 'Stops one break on the Anvil. Needs a level 10 seal.', cost: 45, kind: 'misc', misc: 'ward', n: 1, needBest: 10 }, // (1.90)
  { id: 'glass', name: 'Unwishing Glass', desc: 'Takes back every Wish point you have spent.', cost: 30, kind: 'misc', misc: 'glass', n: 1 },
  { id: 'tearwoven', name: 'Tearwoven piece', desc: 'A piece of the Tearwoven set (any class), in a random slot. Needs a level 10 seal.', cost: 60, kind: 'tearwoven', needBest: 10 },
];
export const BREACH_SHOP_BY_ID = Object.fromEntries(BREACH_SHOP.map((s) => [s.id, s]));

/** A fresh (or loaded) breach record. */
export function cleanBreach(b) {
  const o = b && typeof b === 'object' ? b : {};
  const n = (v) => (Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0);
  return { best: n(o.best), pick: Math.max(1, n(o.pick) || 1), hunt: !!o.hunt, day: n(o.day), today: n(o.today), sealed: n(o.sealed), week: n(o.week), weekBest: n(o.weekBest) };
}

/** The UTC day number, for the daily double. */
export const dayIndex = (ms) => Math.floor(ms / 86400000);

// --- Weekly Nightmare hunts (1.9.3) -------------------------------------------------------------------------
// Each week three bosses are featured. The first Nightmare win over each that week pays a pile of Tearglass.
// Weeks run Monday to Monday (UTC), counted from the same start as the Weekly Echo.
import { STICKERS } from './emotes.js';
export const HUNT = { n: 3, pay: 40 };
const HUNT_EPOCH = Date.UTC(2026, 10, 9);
const HUNT_WEEK = 7 * 24 * 3600 * 1000;
export const huntWeek = (ms) => Math.max(0, Math.floor((ms - HUNT_EPOCH) / HUNT_WEEK));
/** When this week's hunts change (ms). */
export const huntEnds = (ms) => HUNT_EPOCH + (huntWeek(ms) + 1) * HUNT_WEEK;
const HUNT_BOSSES = STICKERS.filter((s) => s.boss && !s.late).map((s) => s.boss); // (1.11.7) not the late ones: a new sticker must not reshuffle the weeks
/** The bosses featured in a week: the same for everyone. One from each third of the list, so the spread varies. */
export function huntsFor(week) {
  let h = (week * 2654435761 + 97) >>> 0;
  const r = () => ((h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0), (h >>> 8) / 16777216);
  const third = Math.ceil(HUNT_BOSSES.length / 3);
  const out = [];
  for (let k = 0; k < HUNT.n; k++) {
    const part = HUNT_BOSSES.slice(k * third, (k + 1) * third);
    out.push(part[Math.floor(r() * part.length)]);
  }
  return out;
}
export function cleanHunts(o) {
  return { week: Number.isFinite(o?.week) ? o.week : -1, done: Array.isArray(o?.done) ? o.done.filter((t) => HUNT_BOSSES.includes(t)).slice(0, 10) : [], total: Number.isFinite(o?.total) ? Math.max(0, Math.floor(o.total)) : 0 };
}

// --- Breach twists (1.9.7) ------------------------------------------------------------------------------------
// Each week two twists change how Breaches fight, the same for everyone: the first from level 5, the second from 15.
export const BREACH_TWISTS = {
  volatile: { name: 'Volatile', desc: 'The Unbound burst a moment after they fall, so step out of the circle.' },
  swift: { name: 'Swift', desc: 'The Unbound move a quarter faster.' },
  bolstered: { name: 'Bolstered', desc: 'When one falls, the Unbound near it grow stronger.' },
  tethered: { name: 'Tethered', desc: 'The Captain takes far less damage while four or more of the others still stand.' },
  hungry: { name: 'Hungry', desc: 'The tear closes 25 seconds sooner, but pays a quarter more Tearglass.' },
};
export const BREACH_TWIST_IDS = Object.keys(BREACH_TWISTS);
export const TWIST_AT = [5, 15];
/** The week's two twists (in order: from level 5, from level 15). */
export function breachTwists(week) {
  const n = BREACH_TWIST_IDS.length;
  const a = (week * 3 + 1) % n;
  const b = (a + 1 + ((week * 7 + 2) % (n - 1))) % n;
  return [BREACH_TWIST_IDS[a], BREACH_TWIST_IDS[b]];
}
/** The twists a Breach of this level has this week. */
export const twistsFor = (week, lv) => breachTwists(week).filter((_, i) => lv >= TWIST_AT[i]);
export const TWIST = { burstR: 2.2, burstWarn: 0.9, burstDmg: 26, bolster: 0.08, bolsterMax: 5, bolsterR: 6, tetherN: 4, tetherCut: 0.3, hungryTime: 25, hungryPay: 1.25, swift: 1.25 };
