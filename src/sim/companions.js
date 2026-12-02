// Companions (1.9.8): a little creature that floats along beside your hero (1.12.10: or walks at your heel). Other players see it. It also fetches:
// anything that drops for you within a few metres comes to you without walking over. Pick one on the emote
// wheel (X). Earned, like titles: each says how.
import { STICKERS } from './emotes.js';

const BOSSES = STICKERS.filter((s) => s.boss).map((s) => s.boss);
const nm = (p) => BOSSES.filter((b) => (p.nightmareKills || {})[b] > 0).length;

/**
 * look: how the renderer builds it. body: colour; glow: its light; kind: shape (wisp: a round spirit,
 * ember: a flame with a spark tail, snow: a small snowman, gloom: a cat-eared shadow, star: a five-point star).
 */
export const COMPANIONS = [
  { id: 'wisp', name: 'Wisp', how: 'Everyone has one', look: { kind: 'wisp', body: 0xbfe8ff, glow: 0x7fd0ff }, ok: () => true },
  { id: 'ember', name: 'Emberling', how: 'Seal a level 10 Breach', look: { kind: 'ember', body: 0xff9a3a, glow: 0xff6a1a }, ok: (p) => ((p.breach && p.breach.best) || 0) >= 10 },
  { id: 'gloom', name: 'Gloomkit', how: 'Beat 5 different bosses on Nightmare', look: { kind: 'gloom', body: 0x3a2a4a, glow: 0xb07aff }, ok: (p) => nm(p) >= 5 },
  { id: 'star', name: 'Starling', how: 'Reach World Tier V', look: { kind: 'star', body: 0xfff2b0, glow: 0xffd860 }, ok: (p) => (p.tierMax || 1) >= 5 },
  { id: 'snow', name: 'Snowpal', how: 'The Frostlight Festival stall (winter)', look: { kind: 'snow', body: 0xffffff, glow: 0x9fe0ff }, ok: (p) => !!(p.festival && p.festival.owned.includes('pet')) },
  // (1.12.10) ones that walk at your heel rather than float at your shoulder
  { id: 'pup', name: 'Hearth Pup', how: 'Reach level 25', look: { kind: 'pup', walk: true, body: 0x9a6a3e, belly: 0xe8d2b0, glow: 0xffc070 }, ok: (p) => (p.level || 1) >= 25 },
  { id: 'fox', name: 'Ember Fox', how: 'Reach World Tier III', look: { kind: 'fox', walk: true, body: 0xe8762a, belly: 0xfff4e6, glow: 0xff8a3a }, ok: (p) => (p.tierMax || 1) >= 3 },
  { id: 'hare', name: 'Frost Hare', how: 'Reach World Tier IV', look: { kind: 'hare', walk: true, body: 0xeef4ff, belly: 0xffffff, glow: 0x9fe0ff }, ok: (p) => (p.tierMax || 1) >= 4 },
  { id: 'moss', name: 'Mossback', how: 'Be reborn once', look: { kind: 'moss', walk: true, body: 0x6f8a4a, belly: 0xc8b47a, glow: 0x9fe07a }, ok: (p) => !!(p.rebirth && p.rebirth.n >= 1) },
];
export const COMPANION_BY_ID = Object.fromEntries(COMPANIONS.map((c) => [c.id, c]));
export const hasCompanion = (p, id) => !!COMPANION_BY_ID[id] && COMPANION_BY_ID[id].ok(p);
/** The companion a hero has out, or null (one they no longer hold is put away). */
export const companionOf = (p) => (p && p.pet && !p.plain && hasCompanion(p, p.pet) ? p.pet : null); // (1.10) none while looking plain
/** How far a companion fetches from (m). */
export const FETCH = 7;
