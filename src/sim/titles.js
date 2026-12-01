// Titles (1.9.3): a few words under your name that other players see. Earned, never bought; pick one on the
// emote wheel (X). Each is worked out from what the hero has done, so nothing extra is kept but the choice.
import { CONFIG } from '../config.js';
import { STICKERS } from './emotes.js';
import { keepStage, isKingdom } from './wishkeep.js';

const BOSSES = STICKERS.filter((s) => s.boss).map((s) => s.boss);
const nmBeaten = (p) => BOSSES.filter((b) => (p.nightmareKills || {})[b] > 0).length;
const best = (p) => (p.breach && p.breach.best) || 0;

export const TITLES = [
  { id: 'sleepless', name: 'Sleepless', how: 'Beat any boss on Nightmare', ok: (p) => nmBeaten(p) >= 1 },
  { id: 'sealer', name: 'Tear-Sealer', how: 'Seal a level 5 Breach', ok: (p) => best(p) >= 5 },
  { id: 'chatty', name: 'Chatterbox', how: 'Use 100 emotes or stickers', ok: (p) => (p.emotesUsed || 0) >= 100 },
  { id: 'afterwish', name: 'Afterwish', how: 'Reach World Tier V', ok: (p) => (p.tierMax || 1) >= 5 },
  { id: 'nightwalker', name: 'Nightwalker', how: 'Beat 10 different bosses on Nightmare', ok: (p) => nmBeaten(p) >= 10 },
  { id: 'tearwalker', name: 'Tearwalker', how: 'Seal a level 15 Breach', ok: (p) => best(p) >= 15 },
  { id: 'hunter', name: 'Hunter', how: 'Finish 9 weekly hunts', ok: (p) => ((p.hunts && p.hunts.total) || 0) >= 9 },
  { id: 'limitless', name: 'Limitless', how: 'Reach level 200', ok: (p) => p.level >= 100 && (p.beyond || 0) >= CONFIG.BEYOND.max },
  { id: 'rankbreaker', name: 'Rank-Breaker', how: 'Seal a level 30 Breach', ok: (p) => best(p) >= 30 },
  { id: 'dreadless', name: 'Dreadless', how: 'Beat every boss on Nightmare', ok: (p) => nmBeaten(p) >= BOSSES.length },
  { id: 'lamplighter', name: 'Lamplighter', how: 'The Frostlight Festival stall (winter)', ok: (p) => !!(p.festival && p.festival.owned.includes('title')) },
  { id: 'bane', name: "The Unbound's Bane", how: 'Seal a level 50 Breach', ok: (p) => best(p) >= 50 },
  { id: 'steward', name: 'Steward', how: 'Grow the Wishkeep to the Wishkeep Entire', ok: (p) => !!p.keep && keepStage(p.keep) >= 5 }, // (1.9.36)
  { id: 'sovereign', name: 'Sovereign', how: 'Raise the Wishkeep to a kingdom', ok: (p) => isKingdom(p.keep) }, // (1.9.36)
];
export const TITLE_BY_ID = Object.fromEntries(TITLES.map((t) => [t.id, t]));
export const hasTitle = (p, id) => !!TITLE_BY_ID[id] && TITLE_BY_ID[id].ok(p);
/** The name of the title this hero wears, or '' (one they no longer hold shows nothing). */
export const titleOf = (p) => (p && p.title && !p.plain && hasTitle(p, p.title) ? TITLE_BY_ID[p.title].name : ''); // (1.10) none while looking plain
