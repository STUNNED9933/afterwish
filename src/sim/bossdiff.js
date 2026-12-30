// (2.107.0) Easy, Normal, Hard and Nightmare, for every boss with a room of its own and the Boss Hall's six, and the list the Bosses window shows. Ko Ko, 30 December 2026: "we should have a dedicated boss UI to bring players
// to the boss map, just like in maplestory. Also we don't have an appropriate boss difficutly setting (easy, normal, hard, nightmare). The difficulty structure can follow maple."
//
// As there: the same boss, four fights. Each has a level it is meant for, its own health and bite, and its own pay. Easy and Normal share the day's one reward (the better is paid); Hard has one of its own each day; Nightmare
// one each week. Easy and Normal are open to whoever can reach the boss; Hard once it has fallen on Normal, Nightmare once on Hard. Beating any of them counts for the story.
// (Its Nightmare is not the Nightmare Board's: that one sizes a boss to its hero. This one is what it is, for everybody.)
import { MAPS, LAIRS } from './maps.js';
import { ENEMIES } from './defs.js';
import { BOSS_HALL } from './bosshall.js';

export const BOSS_DIFF = {
  easy: { name: 'Easy', hp: 0.3, dmg: 0.5, bite: 0.6, up: -4, colour: '#8fd39a' },
  normal: { name: 'Normal', hp: 1, dmg: 1, bite: 1, up: 0, colour: '#6cc4ff' },
  hard: { name: 'Hard', hp: 3, dmg: 1.6, bite: 1.35, up: 12, colour: '#ff9f5a', after: 'normal' },
  nightmare: { name: 'Nightmare', hp: 9, dmg: 2.3, bite: 1.75, up: 25, colour: '#e0567a', after: 'hard' },
};
export const BOSS_READY = 4; // seconds to find your feet, come by the Bosses window, before it begins
export const BOSS_DIFF_IDS = Object.keys(BOSS_DIFF);
/** What each pays, in a room of its own (world.js dropSourced). pieces: [least, most]; how: the flames. */
export const LAIR_PAY = {
  easy: { pieces: [0, 1], how: 'drop', every: 'day' }, normal: { pieces: [1, 2], how: 'drop', every: 'day' },
  hard: { pieces: [1, 1], how: 'starfire', sealed: 1, every: 'day' }, nightmare: { pieces: [2, 2], how: 'starfire', sealed: 3, starfire: 3, ward: 1, every: 'week' },
};
// The level a fight is made for (tools/bossdiff.mjs measures it): on the road to 100 a hero grows about twice as fast as past it.
export const diffRaw = (level, diff) => Math.max(1, level + (level < 95 && BOSS_DIFF[diff].up > 0 ? Math.round(BOSS_DIFF[diff].up * 0.6) : BOSS_DIFF[diff].up));
export const diffLevel = (level, diff) => Math.min(200, diffRaw(level, diff));
/** A boss stands above its land: by ten levels on the road to 100, by four past it (as world.js brings it up). */
const standsAt = (M) => Math.min(200, (M.level || 1) + ((M.level || 1) < 100 ? 10 : 4));
export const TIER_AT = [71, 102, 127, 152, 177, 999]; // one star to six: up to these levels
/** Every boss with a room, easiest first: { key, type, room, map (the land its door is on), hall (a Boss Hall id), level, kind, tier (1 to 6 stars) }. */
let book = null;
export function bossBook() {
  if (book) return book; const out = [];
  for (const [map, [room]] of Object.entries(LAIRS)) { const M = MAPS[room], type = M && M.boss; if (type && ENEMIES[type]) out.push({ key: room, type, room, map, hall: null, level: standsAt(M), kind: 'daily' }); }
  for (const [id, B] of Object.entries(BOSS_HALL)) out.push({ key: 'bh_' + id, type: B.type, room: 'bh_' + id, map: null, hall: id, level: B.level, kind: B.kind });
  for (const b of out) b.tier = TIER_AT.findIndex((n) => b.level < n) + 1;
  return (book = out.sort((a, b) => a.level - b.level || (a.key < b.key ? -1 : 1)));
}
/** Has this hero beaten `type` on `diff`? (bossing.js bossBest: 'type', 'type:hard', ...; a Boss Hall clear is in p.hall too) */
export function diffBeaten(p, type, diff) {
  const B = p.bossBest || {}, k = diff === 'normal' ? type : `${type}:${diff}`; if (B[k]) return true; const hall = Object.entries(BOSS_HALL).find(([, b]) => b.type === type);
  if (hall && p.hall && p.hall.beaten && (p.hall.beaten[hall[0]] || []).includes(diff)) return true;
  if (diff === 'normal') return !!(p.bossKills && p.bossKills[type] > 0 && !B[`${type}:easy`]) || diffBeaten(p, type, 'hard'); // (from before there were bests, or a fight without a record)
  return diff === 'hard' ? !!B[`${type}:nightmare`] : false;
}
/** Is this difficulty open? null, or the one that has to fall first. */
export const diffShut = (p, type, diff) => { const a = BOSS_DIFF[diff] && BOSS_DIFF[diff].after; return a && !diffBeaten(p, type, a) ? a : null; };
/** Has today's (or this week's) reward from it been had? */
export function diffPaid(p, type, diff) {
  const D = p.bossDay, day = Math.floor(Date.now() / 86400000); if (!D) return false;
  if (diff === 'nightmare') return D.week === Math.floor(day / 7) && !!(D.nm && D.nm[type]);
  return D.day === day && !!((diff === 'hard' ? D.hd : D.got) || {})[type];
}
