// Companions (1.9.8): a little creature that floats along beside your hero (1.12.10: or walks at your heel). Other players see it. It also fetches:
// anything that drops for you within a few metres comes to you without walking over.
// (1.20) There is one companion now, the Wishkin: a little wish-spirit, a white bunny when it is itself, met through Pip's
// Special Quest. It can take every shape below once you have earned it (each says how), and its bond and name are one,
// whatever shape it wears.
import { STICKERS } from './emotes.js';
import { reachOf } from './endgame.js'; // (1.89) how far past The Unmade (it was: the World Tier reached)

const BOSSES = STICKERS.filter((s) => s.boss).map((s) => s.boss);
const nm = (p) => BOSSES.filter((b) => (p.nightmareKills || {})[b] > 0).length;

/**
 * look: how the renderer builds it. body: colour; glow: its light; kind: shape (wisp: a round spirit,
 * ember: a flame with a spark tail, snow: a small snowman, gloom: a cat-eared shadow, star: a five-point star).
 */
export const COMPANIONS = [
  { id: 'bunny', name: 'Bunny', how: "The Wishkin's own shape", look: { kind: 'hare', walk: true, body: 0xf4ecdf, belly: 0xffffff, glow: 0xffc0d0, model: { url: 'models/pet_bunny.glb', height: 0.62, idle: 'Sitting.000', run: 'Running', hop: 'Jump', runAt: 0.6 } }, ok: () => true },
  { id: 'wisp', name: 'Wisp', how: 'The first shape it learns', look: { kind: 'wisp', body: 0xbfe8ff, glow: 0x7fd0ff }, ok: () => true },
  { id: 'ember', name: 'Emberling', how: 'Seal a level 10 Breach', look: { kind: 'ember', body: 0xff9a3a, glow: 0xff6a1a }, ok: (p) => ((p.breach && p.breach.best) || 0) >= 10 },
  { id: 'gloom', nm: true, name: 'Gloomkit', how: 'Beat 5 different bosses on Nightmare', look: { kind: 'gloom', body: 0x3a2a4a, glow: 0xb07aff }, ok: (p) => nm(p) >= 5 },
  { id: 'star', name: 'Starling', how: "Beat The Cinder, or one of Caelum's Granted", look: { kind: 'star', body: 0xfff2b0, glow: 0xffd860 }, ok: (p) => reachOf(p) >= 5 },
  { id: 'snow', name: 'Snowpal', how: 'The Frostlight Festival stall (winter)', look: { kind: 'snow', body: 0xffffff, glow: 0x9fe0ff }, ok: (p) => !!(p.festival && p.festival.owned.includes('pet')) },
  // (1.12.10) ones that walk at your heel rather than float at your shoulder
  { id: 'pup', name: 'Hearth Pup', how: 'Reach level 25', look: { kind: 'pup', walk: true, body: 0x9a6a3e, belly: 0xe8d2b0, glow: 0xffc070 }, ok: (p) => (p.level || 1) >= 25 },
  { id: 'fox', name: 'Spirit Fox', how: 'Beat The Herald, in Asterfell', look: { kind: 'fox', body: 0xffffff, belly: 0xfff4e6, glow: 0xff5a4a, hover: 0.45, model: { url: 'models/pet_kitsune.glb', height: 0.8 } }, ok: (p) => (p.tierMax || 1) >= 3 }, // (1.20) the nine-tailed fox (Grab3D, CC0)
  { id: 'hare', name: 'Frost Hare', how: 'Beat The Asker, in the Starwell', look: { kind: 'hare', walk: true, body: 0xeef4ff, belly: 0xffffff, glow: 0x9fe0ff }, ok: (p) => reachOf(p) >= 4 },
  { id: 'moss', name: 'Mossback', how: "Finish a region's log (on its map)", look: { kind: 'moss', walk: true, body: 0x6f8a4a, belly: 0xc8b47a, glow: 0x9fe07a }, ok: (p) => (p.regionsDone || []).length > 0 || !!(p.rebirth && p.rebirth.n >= 1) },
];
export const COMPANION_BY_ID = Object.fromEntries(COMPANIONS.map((c) => [c.id, c]));
export const hasCompanion = (p, id) => !!(p && p.wishkin) && !!COMPANION_BY_ID[id] && COMPANION_BY_ID[id].ok(p); // (1.20) once met
/** (1.20) Its name when it has none of yours. */
export const WISHKIN = 'Wishkin';
/** The companion a hero has out, or null (one they no longer hold is put away). */
export const companionOf = (p) => (p && p.pet && !p.plain && hasCompanion(p, p.pet) ? p.pet : null); // (1.10) none while looking plain
/** How far a companion fetches from (m). */
export const FETCH = 16; // (1.100) it was 7: Ko Ko asked for it to loot as MapleStory's pets do, so it fetches from about as far as you can see

// ---- (1.18) Bonds: the longer a companion is out with you, the closer you grow. Each has its own bond (1 to 10), a
// name you can give it, and small jobs it takes on as the bond grows. Bond comes from fights it sees you through and the
// odd pat (right-click it); nothing is bought.
/** Bond points to reach each level (index = level). */
export const BOND_AT = [0, 0, 120, 360, 800, 1500, 2500, 3900, 5800, 8300, 11500];
export const BOND_MAX = 10;
/** Bond points: a foe felled, an elite, a rare beast, a boss; a pat (once every few minutes). */
export const BOND = { kill: 1, elite: 4, rare: 10, boss: 30, pat: 8, patEvery: 180, spot: 22, spotAt: 3, pocketAt: 5, pocketBelow: 0.3, pocketHeal: 0.25, giftAt: 7, gift: 150 };
/** What it does for you, by bond level (shown on its card). */
export const BOND_JOBS = [
  { at: 1, name: 'Fetching', text: 'Brings you drops from 7 m away, half a metre further with every bond level' },
  { at: 3, name: 'Keen nose', text: 'Spots chests, elites and rare beasts within 22 m and points them out' },
  { at: 5, name: 'Pocket potion', text: 'Once a map, when you fall below 30% health, gives you a potion it was keeping (a quarter of your health)' },
  { at: 7, name: 'A daily find', text: 'Once a day, brings you something it found: gold, more the higher your level' },
  { at: 10, name: 'Kindred', text: 'A soft light of its own, and its name shows to the players you are with' },
];
export const bondLevel = (xp) => {
  let lv = 1;
  while (lv < BOND_MAX && (xp || 0) >= BOND_AT[lv + 1]) lv++;
  return lv;
};
/** The Wishkin's bond with this hero: { lv, xp, name, next } (next: points to the next level, or 0 at the top). (1.20)
 *  One bond, whatever shape it wears (the id is kept for the callers, and ignored). */
export function bondOf(p, id) {
  void id;
  const b = (p && p.bonds && p.bonds.kin) || {};
  const lv = bondLevel(b.x);
  return { lv, xp: b.x || 0, name: b.n || '', next: lv < BOND_MAX ? BOND_AT[lv + 1] : 0, from: BOND_AT[lv] };
}
/** Fetching reach (m) for the companion out. */
export const fetchRange = (p) => { const id = companionOf(p); return id ? FETCH + 0.5 * (bondOf(p, id).lv - 1) : FETCH; };
/** A name as given: letters, digits, spaces, ' and -, at most 14, trimmed; '' clears it. */
export function cleanPetName(t) {
  return String(t || '').normalize('NFKC').replace(/[^\p{L}\p{N} '\-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14).trim();
}
/**
 * The bond from a save, cleaned: { kin: { x, n } }. (1.20) Saves from before kept one per companion: the closest of
 * them becomes the Wishkin's, with the first name given.
 */
export function cleanBonds(raw) {
  if (!raw || typeof raw !== 'object') return {};
  const fix = (b) => (b && typeof b === 'object' ? { x: Math.max(0, Math.min(BOND_AT[BOND_MAX] * 4, Math.floor(Number(b.x) || 0))), n: cleanPetName(b.n) } : null);
  let kin = fix(raw.kin);
  if (!kin) {
    for (const C of COMPANIONS) {
      const b = fix(raw[C.id]);
      if (!b) continue;
      if (!kin) kin = { x: 0, n: '' };
      kin.x = Math.max(kin.x, b.x);
      if (!kin.n && b.n) kin.n = b.n;
    }
  }
  if (!kin || (!kin.x && !kin.n)) return {};
  return { kin: { x: kin.x, ...(kin.n ? { n: kin.n } : {}) } };
}
