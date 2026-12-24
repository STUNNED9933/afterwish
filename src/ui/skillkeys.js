// (1.33) Which key casts which skill, in the click-to-move way of playing.
//
// Ko Ko, 8 December 2026: "Lower cooldown skills should be on the resting buttons for the fingers (q w e r), higher cd
// skills can be played around the resting keys, move the shortcuts like emote and talents if they are in the way of
// the skills, I plan to have many skills (think maplestory)." He chose the layout below from two drawn for him:
//
//   [Q][W][E][R]   the quick skills (a cooldown up to about 6 seconds)      [T] the ultimate
//   [A][S][D][F]   the stronger skills (about 8 to 20 seconds)
//   [Z][X][C]      for the skills still to come            [V] Dimension Step   [1] potion   [Space] parry
//
// A skill lives in a slot of the hero's kit (`world.kit[slot]`); the slot's name is the code's, not the key's: the four
// of the kit are q, w, e, r (as they were on those keys until 1.33), the class skills z, x, c, the borrowed ones d, f.
// This file is the only place that says which key a slot is on. Every key can be changed in the menu
// (`settings.skillKeys`), so a wrong default costs a player one click.
//
// Over the shoulder (W A S D walks there) the keys are their own and are not changed here: see `shoulderKey` in
// src/input.js and `SHOULDER_KEYS` below.

/** The slots on the bar: the top row, the bottom row, and the big one. */
export const BAR_TOP = ['q', 'z', 'e', 'x'];
export const BAR_BOTTOM = ['w', 'c'];
/** (1.36.1) The bar as the keys lie: three rows of four. `use` is F (talk, trade, read), `step` is V (Dimension Step), `open` is a place still to be filled. */
export const BAR_ROWS = [['q', 'z', 'e', 'x'], ['w', 'c', 'b1', 'b2'], ['b3', 'en1', 'en2', 'step']]; // (1.75) X and C hold the skills of Enlightenment // (1.41.1) F holds a skill (Ko Ko: "F should hold a skill, not the interact button that is obsolete"): the book on D, F and Z; X and C are places kept
export const KEYS_VERSION = 3; // (saved keys from an older layout are put back to the defaults once)
export const BAR_MASTERY = ['d', 'f']; // (1.35) the masteries, apart from your own skills, on G and H
export const BAR_BIG = 'r';
export const BAR_THIRD = ['b1', 'b2', 'b3']; // (1.34) the subclass's book, on Z X C
export const BAR_ENL = ['en1', 'en2']; // (1.75)
export const BAR_FIFTH = 'fifth'; // (skills rework) the 5th Job's skill, at level 200, beside the T
export const BAR_LIB = 'lib'; // (gear rework, stage 7) a woken Eternal weapon's, beside it
export const SKILL_SLOTS = [...BAR_TOP, ...BAR_BOTTOM, BAR_BIG, ...BAR_THIRD, ...BAR_MASTERY, ...BAR_ENL, BAR_FIFTH, BAR_LIB];

/** Slot -> key, as shipped. */
export const DEFAULT_SKILL_KEYS = { q: 'q', z: 'w', e: 'e', x: 'r', w: 'a', c: 's', d: 'g', f: 'h', r: 't', b1: 'd', b2: 'f', b3: 'z', en1: 'x', en2: 'c', fifth: '3', lib: '4' }; // (skills rework) the 5th Job on 3; (stage 7) the Eternal weapon on 4 // (1.75) X and C: the skills of Enlightenment // (1.36.1) the book on D, Z and X, so the bar reads as the keyboard does: Q W E R, A S D F, Z X C V // (1.35) the masteries on G and H; D and F are free

/** What each slot's key is over the shoulder (shown on the bar there). */
export const SHOULDER_KEYS = { q: 'Q', w: 'E', e: 'Shift', r: 'R', d: 'Z', f: 'X', z: '2', x: '4', c: '3', b1: '5', b2: '6', b3: '7', en1: '8', en2: '9', fifth: '0', lib: '-' }; // (1.35.3) the book on 5, 6, 7

/**
 * Keys a skill may not take: each does something a player cannot do without, and a skill on it would hide that.
 * (A, S and T are not here: a skill takes them, and attack-move stays on Shift+click, stop moves to `, talents to L.)
 */
export const RESERVED_KEYS = new Set([' ', 'escape', 'tab', 'enter', 'shift', 'control', 'alt', 'meta', 'capslock', '1', '2', 'v', 'i', 'j', 'b', 'm', 'p', 'o', 'l', 'k', 'y', 'n', '`', '?', '[', ']']);

/** A key as a skill may be bound to it: one letter, digit or punctuation mark, lower case. */
export const cleanKey = (k) => {
  const s = String(k || '').toLowerCase();
  return s.length === 1 && !RESERVED_KEYS.has(s) ? s : null;
};

/** The player's keys: the defaults, with whatever the menu changed (anything broken falls back to the default). */
export function skillKeys(saved) {
  const out = { ...DEFAULT_SKILL_KEYS };
  if (saved && typeof saved === 'object') {
    for (const slot of SKILL_SLOTS) {
      const k = cleanKey(saved[slot]);
      if (k) out[slot] = k;
    }
  }
  // two slots on one key (a hand-edited save): the later one goes back to its default, or loses the key
  const seen = new Map();
  for (const slot of SKILL_SLOTS) {
    if (seen.has(out[slot])) out[slot] = [...seen.keys()].includes(DEFAULT_SKILL_KEYS[slot]) ? '' : DEFAULT_SKILL_KEYS[slot];
    if (out[slot]) seen.set(out[slot], slot);
  }
  return out;
}

/** Key -> slot, for the input code. */
export function keyToSlot(keys) {
  const out = {};
  for (const slot of SKILL_SLOTS) if (keys[slot]) out[keys[slot]] = slot;
  return out;
}

/**
 * Put `slot` on `key`. If another skill is on that key, the two trade keys. Returns { ok, keys, why, swapped }.
 */
export function rebind(keys, slot, key) {
  const k = cleanKey(key);
  if (!SKILL_SLOTS.includes(slot)) return { ok: false, keys, why: 'No such skill.' };
  if (!k) return { ok: false, keys, why: `${keyName(key)} is kept for something else. Choose another key.` };
  const next = { ...keys };
  const other = SKILL_SLOTS.find((s) => s !== slot && next[s] === k);
  if (other) next[other] = keys[slot];
  next[slot] = k;
  return { ok: true, keys: next, swapped: other || null };
}

/** A key's name on a key cap. */
export const keyName = (k) => {
  const s = String(k || '');
  if (s === ' ') return 'Space';
  return s.length === 1 ? s.toUpperCase() : s.charAt(0).toUpperCase() + s.slice(1);
};

/** The keys in use now (set by the game when it starts and when the menu changes one), for text that names a key. */
let current = { ...DEFAULT_SKILL_KEYS };
export const setCurrentKeys = (keys) => { current = { ...keys }; };
export const currentKeys = () => current;
/** The key a slot is on now, as a key cap ('' when it has none). */
export const slotKey = (slot) => (current[slot] ? keyName(current[slot]) : '');

/**
 * Skill text written when the kit sat on Q W E R names a skill by that letter ("Press W again", "Your Q fires two
 * bolts"). This puts the skill's key of today in its place, in text only (never inside a tag).
 * (2.37.0) Ko Ko, 24 Dec: "wrong key for w skill combo guide (shows a instead of w)". A key cap (<kbd>) already says the
 * key of today, so it is left alone, and a card done once (KEYED at its end) is not done again: Flying Dagger, on W, was
 * written W, read as the old W, and shown as A.
 */
export const KEYED = '<!--keyed-->';
export function keyed(html) {
  if (!html || (current.q === 'q' && current.w === 'w' && current.e === 'e' && current.r === 'r')) return html;
  if (String(html).includes(KEYED)) return html;
  const swap = (t) => t.replace(/\b([QWER])\b/g, (m, L) => slotKey(L.toLowerCase()) || m);
  return String(html).split(/(<kbd\b[^>]*>[^<]*<\/kbd>|<[^>]+>)/).map((part) => (part.startsWith('<') ? part : swap(part))).join('');
}
