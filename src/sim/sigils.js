// Sigils and Resonance (14 December 2026), in Ember's and Animus's place. Ko Ko: "we can also remove animus, instead we
// can have daily missions for arcane force", "same for ember (another form of arcane force)", and, of the shapes
// offered, a symbol per area (MapleStory's Arcane Symbols): one per Depth of the Deep, one for Caelum.
//
// A sigil is found the first time its area is walked into (level 1). Each day its area's mission (defeat this many
// enemies there) grows it; it levels to 20. Each sigil gives Resonance by its level, and a little main stat. Resonance
// is what each Depth asks (where Ember was) and what Caelum asks (where Animus was: Mind-Lock cannot touch a hero with
// what a map asks).
//
// Only data and pure helpers; the World keeps them (p.sig, p.sigDay), grows them (sigilKill) and reads them.
import { DEEP, DEPTH_IDS, CAELUM } from './endgame.js';
import { LEVELS_200, animusByLevel, CAELUM_WAS } from './levels200.js';

export const SIGIL_MAX = 20;
/** Resonance a sigil of this level gives (MapleStory's: 10 for each level and 20 more), 0 if none. */
export const sigilForce = (lv) => (lv > 0 ? 10 * (Math.min(SIGIL_MAX, lv) + 2) : 0);
/** Main stat a sigil of this level gives ("plus a little main stat"). */
export const sigilStat = (lv) => (lv > 0 ? Math.min(SIGIL_MAX, lv) + 2 : 0);
/** Growth from a level to the next. */
export const sigilNext = (lv) => (lv >= SIGIL_MAX ? Infinity : 2 * lv + 8);
/** A day's mission in a sigil's area: defeat this many enemies there, for this much growth. */
export const SIGIL_DAILY = { kills: 150, gain: 20 };

/** Resonance each Depth asks (Ember's 15, 50, 85, 120, 155 before) and each Caelum map (Animus's 25% to 100% before). */
export const DEPTH_RES = { 6: 30, 7: 70, 8: 120, 9: 180, 10: 250 };
export const CAELUM_RES = { from: 240, span: 240 }; // a map's Animus a was asked as Resonance from + a * span (300 to 480)
export const caelumNeed = (animus) => Math.round(CAELUM_RES.from + CAELUM_RES.span * (animus || 0));
/** What Resonance does against Mind-Lock: the share of a Caelum map's ask met, as Animus was (0 to 1). */
export const animusOf = (res) => Math.max(0, Math.min(1, ((res || 0) - CAELUM_RES.from) / CAELUM_RES.span));

/** The sigils: one for each Depth, one for Caelum. `maps`: where it is found and grown. */
export const SIGILS = Object.fromEntries([
  ...DEPTH_IDS.map((d) => [`deep${d}`, { name: `Sigil of ${DEEP.depths[d].name.replace(/^The /, 'the ')}`, short: `Depth ${DEEP.depths[d].numeral}`, maps: [DEEP.depths[d].map], color: DEEP.depths[d].color }]),
  ['caelum', { name: 'Sigil of Caelum', short: 'Caelum', maps: CAELUM.ids.slice(), color: 0xf2e6c0 }],
]);
export const SIGIL_IDS = Object.keys(SIGILS);
/** The sigil whose area this map is, or null. */
export const sigilOfMap = (mapId) => SIGIL_IDS.find((id) => SIGILS[id].maps.includes(mapId)) || null;

/** A hero's Resonance: every sigil's. */
export function resonance(sig) {
  let n = 0;
  for (const id of SIGIL_IDS) n += sigilForce(sig && sig[id] && sig[id].lv);
  return n;
}
/** The main stat a hero's sigils give together. */
export function sigilsStat(sig) {
  let n = 0;
  for (const id of SIGIL_IDS) n += sigilStat(sig && sig[id] && sig[id].lv);
  return n;
}
/** Growth into a sigil: levels gained (it stops at 20, the rest kept off). Returns the levels gained. */
export function growSigil(s, n) {
  let up = 0;
  s.xp = (s.xp || 0) + n;
  while (s.lv < SIGIL_MAX && s.xp >= sigilNext(s.lv)) { s.xp -= sigilNext(s.lv); s.lv++; up++; }
  if (s.lv >= SIGIL_MAX) s.xp = 0;
  return up;
}
/** A save's sigils, cleaned. */
export function cleanSigils(raw) {
  const out = {};
  if (raw && typeof raw === 'object') for (const id of SIGIL_IDS) {
    const s = raw[id];
    const lv = Math.floor(Number(s && s.lv) || 0);
    if (lv > 0) out[id] = { lv: Math.min(SIGIL_MAX, lv), xp: Math.max(0, Math.floor(Number(s.xp) || 0)) };
  }
  return out;
}

/**
 * (14 Dec) A head start, once, for a hero from before the Sigils: Ember and Animus came from its level then, so it had
 * what each Depth (and Caelum) asked as its level reached it. Every area its level has reached gets its Sigil, all at the
 * lowest level that gives that same Resonance, so nobody loses a Depth or a Caelum map they could fight in.
 */
export function sigilHeadStart(level) {
  const L = Math.floor(level || 0);
  let want = 0;
  const reached = [];
  for (const d of DEPTH_IDS) if (L >= LEVELS_200[DEEP.depths[d].map]) { reached.push(`deep${d}`); want = Math.max(want, DEPTH_RES[d]); }
  if (L >= CAELUM_WAS.skyroad) { reached.push('caelum'); want = Math.max(want, caelumNeed(animusByLevel(L))); } // (2.17.0) by where Caelum stood then: nobody gets less
  const out = {};
  if (!reached.length) return out;
  let lv = 1;
  while (lv < SIGIL_MAX && reached.length * sigilForce(lv) < want) lv++;
  for (const id of reached) out[id] = { lv, xp: 0 };
  return out;
}
