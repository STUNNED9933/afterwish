// Characters (15 December 2026): MapleStory's character select and creation. Ko Ko: "we don't have the typical character
// selection screen like maplestory"; "players should choose their subclass before entering the game (just like maple),
// with a dedicated characters page"; one character per subclass, twelve slots (event tokens to raise it to 24 later).
//
// A character is a save under a key. The four first heroes keep their class's key ('warrior' ... 'mage': every save
// from before is one of them); a character made on the creation page is keyed by its subclass ('berserker'), and the
// path it was made for is its own (`path`): the instructor's trial at level 30 makes it that subclass. Only data and
// pure helpers.
import { CLASSES } from './classes.js';
import { SPECS } from './talents.js';
import { appearanceOf } from './appearance.js';
import { CONFIG } from '../config.js';

/** Character slots on an account (MapleStory's start; event tokens may add up to CHAR_SLOTS_MAX, later). */
export const CHAR_SLOTS = 12;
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
/** The key for a new character of this subclass, given the keys taken (one per subclass for now). */
export function keyForNew(spec, taken) {
  if (!SPECS[spec]) return null;
  const busy = new Set(taken);
  return busy.has(spec) ? null : spec;
}
/** Is this subclass taken by one of these saves (its own key, or a class hero who is, or is made for, it)? */
export const pathTaken = (spec, saves) => saves.some((s) => s && pathOf(s) === spec);
/** A fresh character's save: level 1, its class, its path and its fixed name. */
export const newCharSave = (spec, name, burning = null, choices = null, burnTo = 0) => {
  const appearance = appearanceOf(choices);
  return Object.assign({ v: 2, level: 1, cls: SPECS[spec].cls, path: spec, name: String(name).trim(), key: spec, made: 1 }, burning ? { burning, ...(burnTo > 1 ? { burnTo } : {}) } : {}, appearance ? { appearance } : {});
};

/** (2.6.0) The Burning window open at `ms` (a time; never read inside the sim), or null. A hero made in it burns. */
export function burningNow(ms) {
  const B = CONFIG.BURNING;
  if (!B || !Array.isArray(B.windows)) return null;
  for (const w of B.windows) {
    const a = Date.parse(`${w.from}T00:00:00Z`), b = Date.parse(`${w.to}T23:59:59Z`);
    if (ms >= a && ms <= b) return w;
  }
  return null;
}

/** (2.38.0) Is this hero's Burning one that can be carried over: burning still, below its end, and no flame of the account's carried this window? */
export function flameFrom(saves, ms) {
  const B = burningNow(ms), list = Object.entries(saves || {}).filter(([, s]) => s);
  if (!B || list.some(([, s]) => s.burnMoved === B.name)) return [];
  return list.filter(([, s]) => s.burning === B.name && (s.level || 1) > 1 && (s.level || 1) < CONFIG.BURNING.until).map(([key, s]) => ({ key, name: s.name || null, level: s.level || 1 }));
}
/**
 * (2.38.0) A new hero's Burning, as its maker chose on the last step of creation (`choice`): false, no; true or nothing said (a page
 * from before the choice), the window's; the key of another of the account's heroes, that hero's flame. `saves`: the account's heroes by
 * key (not changed). Returns { burning, burnTo, from, fromSave }: the last two, the hero before as it is to be kept (its levels and all
 * it owns untouched; only the Burning gone, and its lent gear with it when it next wakes).
 */
export function lightFlame(choice, saves, ms) {
  const B = burningNow(ms);
  if (!B || choice === false) return { burning: null };
  if (typeof choice === 'string') {
    const f = flameFrom(saves, ms).find((x) => x.key === choice);
    if (f) { const { burning, burnTo, ...rest } = saves[f.key]; return { burning: B.name, burnTo: Math.max(f.level, burnTo || 0), from: f.key, fromSave: { ...rest, burnMoved: B.name } }; }
  }
  return { burning: B.name };
}
