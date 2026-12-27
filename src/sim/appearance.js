// (18 Dec) Appearance is cosmetic. Only palette indices and known bodies cross the wire.
export const DYES = {
  hair: [null, '#281f29', '#794732', '#b73f31', '#edb35b', '#e2e2ec', '#8164cc', '#3a8da3', '#8a1f2e'],
  skin: [null, '#ffdbc0', '#ebb186', '#c5885b', '#995d41', '#61372e', '#432925', '#fff1e8'],
  eyes: [null, '#396ccc', '#309584', '#a56534', '#d68c23', '#9144bd', '#778994', '#a43153', '#86d4ff', '#ffc428'],
  cloth: [null, '#315a9c', '#ad2440', '#269379', '#8150ad', '#c9842b', '#dae1ed', '#323543'],
};
// (19 Dec) Presets are starting points. Only the actual choices travel to the server.
export const SLIDERS = ['height', 'build', 'waist', 'jaw', 'eyeSize', 'eyeGap', 'brow', 'nose', 'mouth', 'ears'];
// (24 Dec, 2.36.0) Each number is a head: a face with its own hair, nine for each body. The numbers are those the nine loose hairstyles had, so every saved look still loads.
export const HEADS = {
  f: ['Tousled', 'High tail', 'Silken bob', 'Soft waves', 'Swept tail', 'Long and pinned', 'Woven braids', 'Side sweep', 'Braided crown', 'Sea fringe', 'Pinned bun', 'Dawn braid', 'Long and straight'],
  m: ['Layered', 'Long tail', 'Silver crop', 'Shaggy', 'Short and neat', 'Curls', 'Windswept', 'Heavy fringe', 'Parted', 'Soft fringe', 'Long layers', 'Topknot', 'Swept back'], // (2.77.0) the last four, and her thirteenth: heads made as heads, which Ko Ko picked
};
export const STYLES = HEADS.f;
/** (2.68.0) The heads offered. Ko Ko, 26 Dec 2026: "fix them, or at least remove the ones that are not worth the effort so the game can look presentable first". A hero who has one of the others keeps it. */
// (2.77.2) Ko Ko, 28 Dec 2026: "the top 4 female faces are really bad, i would rather not use them" ... "you can replace them, i really don't want to see the horrible old faces": High tail, Silken bob, Long and
// pinned and Braided crown are off every head, whoever chose them (headFor, at each place a look is drawn). The number stays in the save, so a better one can come back under it.
export const HEADS_OPEN = { f: [10, 11, 12, 13], m: [10, 11, 12, 13] }; // (2.74.0) fewer again: "fix some head too that are off". Beside the three new ones these were the ones that held up
/** The nearest one offered, for a body it is not offered on. */
const NEAR = { f: { 1: 10, 2: 11, 3: 10, 4: 13, 5: 11, 6: 13, 7: 12, 8: 12, 9: 11 }, m: { 1: 10, 2: 12, 3: 13, 4: 11, 5: 13, 6: 13, 7: 13, 8: 10, 9: 10 } };
export const headFor = (body, n) => (HEADS_OPEN[body].includes(n) ? n : NEAR[body][n] || HEADS_OPEN[body][0]);
const base = { body: 'f', hair: 5, skin: 2, cloth: 1, eyes: 1, style: 10,
  ...Object.fromEntries(SLIDERS.map(k => [k, 50])) };
// (2.74.0) The looks heroes from before appearance choices are shown in: kept exactly as they were, whatever the starting looks below become.
const FIRST_LOOKS = [
  ['Moonlit', { ...base, style: 3, eyes: 5, jaw: 42, cloth: 4 }],
  ['Ember', { ...base, body: 'm', style: 7, hair: 3, eyes: 4, skin: 3, cloth: 2, build: 66, jaw: 60 }],
  ['Willow', { ...base, style: 9, hair: 2, cloth: 3, eyes: 2, skin: 2, height: 60 }],
  ['Dusk', { ...base, body: 'm', style: 8, hair: 1, cloth: 7, eyes: 6, skin: 2, height: 66 }],
  ['Marigold', { ...base, style: 6, hair: 4, cloth: 5, eyes: 1, skin: 1, height: 38 }],
  ['Frost', { ...base, body: 'm', style: 4, hair: 5, skin: 1, cloth: 1, build: 74, jaw: 58, eyes: 2 }],
];
/** The starting looks offered. (2.74.0) Ko Ko, 27 Dec: "I would like the characters to mainly be asian white skin": fair ones, on the newest heads; every other colour is a click away. */
export const PRESETS = [
  ['Moonlit', { ...base, style: 10, eyes: 5, skin: 7, jaw: 42, cloth: 4 }],
  ['Ember', { ...base, body: 'm', style: 13, hair: 2, eyes: 3, skin: 1, cloth: 2, build: 66, jaw: 60 }],
  ['Willow', { ...base, style: 12, hair: 2, cloth: 3, eyes: 2, skin: 7, height: 60 }],
  ['Dusk', { ...base, body: 'm', style: 10, hair: 1, cloth: 7, eyes: 3, skin: 7, height: 66 }],
  ['Marigold', { ...base, style: 11, hair: 4, cloth: 5, eyes: 9, skin: 7, height: 38 }],
  ['Frost', { ...base, body: 'm', style: 11, hair: 5, skin: 7, cloth: 1, build: 60, jaw: 54, eyes: 8 }],
  ['Lacquer', { ...base, style: 13, hair: 1, cloth: 2, eyes: 3, skin: 7, height: 52 }],
  ['Heron', { ...base, body: 'm', style: 12, hair: 1, cloth: 6, eyes: 3, skin: 1, height: 64 }],
];
// Saves from before appearance choices keep a class-appropriate frame. Once
// confirmed, every choice is explicit so job advancement cannot change it.
const defaults = { warrior: 1, mage: 0, archer: 2, rogue: 3 };
export const fullLook = (a, cls) => { const l = { ...(FIRST_LOOKS[defaults[cls]]?.[1] || base), ...a }; l.style = headFor(l.body, l.style); return l; };

/** (2.74.0) How a hero somebody has not dressed yet looks: a starting look of their class's own, and each of the Mender's three as her portrait has her. */
const PATH_LOOKS = {
  whalesinger: { ...base, style: 10, hair: 7, skin: 7, eyes: 8, cloth: 1 }, soulstitcher: { ...base, style: 11, hair: 8, skin: 7, eyes: 4, cloth: 7 }, dawnwing: { ...base, style: 12, hair: 4, skin: 7, eyes: 9, cloth: 6 },
};
export const startLook = (cls, path = null) => ({ ...(PATH_LOOKS[path] || PRESETS[defaults[cls] ?? 0][1]) });

export function appearanceOf(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const a = {};
  if (raw.body === 'm' || raw.body === 'f') a.body = raw.body;
  for (const part of Object.keys(DYES)) {
    const n = raw[part];
    if (Number.isInteger(n) && n > 0 && n < DYES[part].length) a[part] = n;
  }
  if (Number.isInteger(raw.style) && raw.style >= 1 && raw.style <= HEADS[raw.body === 'm' ? 'm' : 'f'].length) a.style = raw.style;
  for (const k of SLIDERS) if (Number.isInteger(raw[k]) && raw[k] >= 0 && raw[k] <= 100) a[k] = raw[k];
  if (raw.hideHelm === true) a.hideHelm = true;
  if (raw.hideArmor === true) a.hideArmor = true;
  return Object.keys(a).length ? a : null;
}

// Saved looks are forgiving. Spending a voucher requires a complete, valid
// choice. Only explicit null resets the character to its original look.
export function changedAppearance(current, value, cls) {
  const next = appearanceOf(value);
  if (value !== null && (!next || Object.keys(next).length !== Object.keys(value).length)) return false;
  const a = fullLook(appearanceOf(current), cls), b = fullLook(next, cls);
  return Object.keys({ ...a, ...b }).some(k => a[k] !== b[k]);
}

// Compact public silhouettes for parties and character select. No item IDs, rolls or bag data.
export const WEAR_SLOTS = ['helm', 'chest', 'boots', 'ring'];
export function pieceLook(item) {
  if (!item) return 0;
  const tier = Math.max(1, Math.min(200, item.tier | 0));
  return tier * 32 + Math.max(0, Math.min(6, item.rarity | 0)) + (item.boss ? 8 : 0) + (item.effect === 'edric' ? 16 : 0);
}
export function gearLook(equipped) {
  return [pieceLook(equipped?.helm), pieceLook(equipped?.chest), pieceLook(equipped?.boots), pieceLook(equipped?.ring), pieceLook(equipped?.weapon)];
}
export function shownAppearance(p) {
  return p.plain ? null : p.appearance || null;
}
