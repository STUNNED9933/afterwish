// Characters (15 December 2026): MapleStory's character select and creation. Ko Ko: "we don't have the typical character
// selection screen like maplestory"; "players should choose their subclass before entering the game (just like maple),
// with a dedicated characters page"; one character per subclass, twelve slots (event tokens to raise it to 24 later).
//
// A character is a save under a key. The four first heroes keep their class's key ('warrior' ... 'mage': every save
// from before is one of them); a character made on the creation page is keyed by its subclass ('berserker'; a second one 'berserker~2'), and the
// path it was made for is its own (`path`): the instructor's trial at level 30 makes it that subclass. Only data and
// pure helpers.
import { CLASSES } from './classes.js';
import { SPECS } from './talents.js';
import { appearanceOf } from './appearance.js';
import { CONFIG } from '../config.js';

/** Character slots on an account (MapleStory's start; event tokens may add up to CHAR_SLOTS_MAX, later). */
export const CHAR_SLOTS = 15; // (2.102.0: 12) one for each path, now that there are fifteen
export const CHAR_SLOTS_MAX = 24;
/** A name: 2 to 12 letters or digits, _ between (fixed once made). */
// (2.6.2) Ko Ko: "player names should not have a space like maple": letters and digits, and _ between (2 to 12)
export const NAME_RX = /^[A-Za-z0-9][A-Za-z0-9_]{0,10}[A-Za-z0-9]$/;
/** (2.6.2) A name from before, made fit: its spaces become _, anything else not allowed goes, 12 at most. */
export const spacelessName = (n) => {
  let s = String(n || '').trim().replace(/\s+/g, '_').replace(/[^A-Za-z0-9_]/g, '').replace(/_+/g, '_').slice(0, 12).replace(/^_+|_+$/g, '');
  if (s.length < 2) s = (s + 'Hero').slice(0, 12);
  return s;
};
/** (15 Dec) A name as names are compared (no two characters may share one): letters in lower case, spaces single. */
export const nameKey = (n) => String(n || '').trim().replace(/\s+/g, ' ').toLowerCase();
/** (15 Dec) Names no character may take: the classes' own (what an unnamed hero is called), and a few that would mislead. */
export const isClassName = (n) => RESERVED_NAMES.has(nameKey(n));
const RESERVED_NAMES = new Set(['player', 'warrior', 'archer', 'rogue', 'mage', 'hero', 'admin', 'registrar', 'moderator', 'stunned games']);

/** The class a character key is of: a class's own key, or a subclass's ('berserker', 'berserker~2'). */
export function clsOfKey(key) {
  const k = String(key || '').split('~')[0];
  if (CLASSES[k]) return k;
  return SPECS[k] ? SPECS[k].cls : null;
}
/** A key a character may be kept under. */
export const keyOk = (key) => typeof key === 'string' && key.length <= 24 && /^[a-z]+(~\d{1,2})?$/.test(key) && !!clsOfKey(key);
/** The subclass a character is, or is made for: its own subclass if chosen, else its path. */
export const pathOf = (save) => (save && (save.spec || save.path)) || null;
/** (2.66.1) Characters of one path an account may have. Ko Ko, 26 Dec 2026: "yes we should allow players to have 2 characters of the same path" (it was one). */
export const PATH_MOST = 2;
/** Of this path already, among these saves (a class hero who is, or is made for, it counts)? */
export const pathCount = (spec, saves) => saves.filter((s) => s && pathOf(s) === spec).length;
/** Has the account as many of this path as it may? */
export const pathTaken = (spec, saves) => pathCount(spec, saves) >= PATH_MOST;
/** The key for a new character of this path: 'berserker', or 'berserker~2' and on when that one is kept already (by whatever path it has since changed to). Null for no such path. */
export function keyForNew(spec, taken) {
  if (!SPECS[spec]) return null;
  const busy = new Set(taken);
  if (!busy.has(spec)) return spec;
  for (let n = 2; n <= CHAR_SLOTS_MAX; n++) if (!busy.has(`${spec}~${n}`)) return `${spec}~${n}`;
  return null;
}
/**
 * A fresh character's save: level 1, its class, its path and its fixed name. (2.69.0) `lookGift`: an Appearance Voucher in its bag, once, as it is first loaded (world.js).
 * Ko Ko, 26 Dec 2026: "perhaps they can get a free character customization token if they are new and just made a new character".
 */
export const newCharSave = (spec, name, burning = null, choices = null, burnTo = 0, key = spec, burnFrom = 0) => {
  const appearance = appearanceOf(choices);
  return Object.assign({ v: 2, level: 1, cls: SPECS[spec].cls, path: spec, name: String(name).trim(), key, made: 1, lookGift: 1 }, burning ? { burning, ...(burnTo > 1 ? { burnTo } : {}), ...(burnFrom > 1 ? { burnFrom } : {}) } : {}, appearance ? { appearance } : {});
};

/** (2.6.0) The Burning window open at `ms` (a time; never read inside the sim), or null. A hero made in it burns. */
export function burningNow(ms) {
  const B = CONFIG.BURNING;
  if (!B || !Array.isArray(B.windows)) return null;
  for (const w of B.windows) {
    const a = Date.parse(`${w.from}T00:00:00Z`), b = Date.parse(`${w.to}T23:59:59Z`);
    if (ms >= a && ms <= b) return w;
  }
  return burningSeason(ms);
}
/**
 * (2.63.1) After the windows written in config.js, Burning comes back every season by the calendar, with nobody having to release it. Ko Ko, 26 Dec 2026: "i am worried
 * about long periods during content where eager players will run out of things to play"; Winter Burning was the last thing on it. The same 47 days as that one: from the
 * 16th of March, June, September and December. Each is named for its year too: a hero is marked with the event it was made in, and the next spring's is not this one's.
 */
export const BURN_SEASONS = [['Spring', 3, 16, 4, 30], ['Summer', 6, 16, 7, 31], ['Autumn', 9, 16, 10, 31], ['Winter', 12, 16, 1, 31]];
export function burningSeason(ms) {
  if (!(ms >= Date.UTC(2027, 1, 1))) return null;
  const y = new Date(ms).getUTCFullYear(), day = (yy, m, d) => `${yy}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  for (const [season, m0, d0, m1, d1] of BURN_SEASONS) for (const y0 of m1 < m0 ? [y - 1, y] : [y]) {
    const w = { name: `${season} Burning ${y0}`, from: day(y0, m0, d0), to: day(m1 < m0 ? y0 + 1 : y0, m1, d1) };
    if (ms >= Date.parse(`${w.from}T00:00:00Z`) && ms <= Date.parse(`${w.to}T23:59:59Z`)) return w;
  }
  return null;
}

/**
 * (2.62.0) How many Burning heroes an account may have in the event that is on. Ko Ko, 25 December 2026: "every 5 days should give 1 burning character (compiled from the
 * start)", and "when players delete a burning character, it is refunded ... this should be the only way to reselect burning". One as the event opens and one more for every
 * CONFIG.BURNING.every days of it gone by, whenever the account came, up to CONFIG.BURNING.most. The heroes themselves are the count, so a deleted one gives its Burning back; an account that made more
 * before this keeps them all. Returns null outside an event, else { name, to, given, used, left, next (ms, when the next comes; null if none does), heroes: [key...] }.
 */
export function burnAllowance(saves, ms) {
  const B = burningNow(ms);
  if (!B) return null;
  const step = CONFIG.BURNING.every * 86400000, from = Date.parse(`${B.from}T00:00:00Z`), end = Date.parse(`${B.to}T23:59:59Z`), most = CONFIG.BURNING.most, n = Math.min(most - 1, Math.floor((ms - from) / step)), next = from + (n + 1) * step;
  const heroes = Object.entries(saves || {}).filter(([, s]) => s && s.burning === B.name).map(([key]) => key);
  return { name: B.name, to: B.to, given: n + 1, used: heroes.length, left: Math.max(0, n + 1 - heroes.length), next: n + 1 < most && next <= end ? next : null, heroes };
}
/** (2.38.0) A new hero's Burning, as its maker chose on the last step of creation: false, no; anything else, yes, while the account has one left (2.62.0). `saves`: its heroes by key. */
export function lightFlame(choice, saves, ms) {
  const A = burnAllowance(saves, ms);
  const on = A && choice !== false && A.left > 0;
  return { burning: on ? A.name : null, ...(on && !knowsTheWay(saves) ? { burnFrom: CONFIG.BURNING.first } : {}) };
}
/** (2.122.0) Has this account taken a hero to where a first one starts to burn (CONFIG.BURNING.first)? */
export const knowsTheWay = (saves) => Object.values(saves || {}).some((s) => s && ((Number(s.level) || 1) >= CONFIG.BURNING.first || !!(s.rebirth && s.rebirth.n > 0) || Object.values(s.lives || {}).some((L) => L && (Number(L.level) || 0) >= CONFIG.BURNING.first)));

/** (2.103.2) Whether deleting this hero counts against the day's few (game-server/accounts.mjs DELETED): one that has ever been level 30, in any class it has been. The page and the server both ask this. */
export const DELETE_FROM = 30;
export const deleteCounts = (save) => !!save && ((Number(save.level) || 1) >= DELETE_FROM || !!(save.rebirth && save.rebirth.n > 0) || Object.values(save.lives || {}).some((L) => L && (Number(L.level) || 0) >= DELETE_FROM));
