// (18 Dec) Appearance is cosmetic. Only palette indices and known bodies cross the wire.
export const DYES = {
  hair: [null, '#281f29', '#794732', '#b73f31', '#edb35b', '#e2e2ec', '#8164cc', '#3a8da3'],
  skin: [null, '#ffdbc0', '#ebb186', '#c5885b', '#995d41', '#61372e', '#432925'],
  cloth: [null, '#315a9c', '#ad2440', '#269379', '#8150ad', '#c9842b', '#dae1ed', '#323543'],
};
export function appearanceOf(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const a = {};
  if (raw.body === 'm' || raw.body === 'f') a.body = raw.body;
  for (const part of Object.keys(DYES)) {
    const n = raw[part];
    if (Number.isInteger(n) && n > 0 && n < DYES[part].length) a[part] = n;
  }
  if (raw.hideHelm === true) a.hideHelm = true;
  if (raw.hideArmor === true) a.hideArmor = true;
  return Object.keys(a).length ? a : null;
}

// Saved looks are forgiving. Spending a voucher requires a complete, valid
// choice. Only explicit null resets the character to its original look.
export function changedAppearance(current, value) {
  const next = appearanceOf(value);
  if (value !== null && (!next || Object.keys(next).length !== Object.keys(value).length)) return false;
  return JSON.stringify(appearanceOf(current)) !== JSON.stringify(next);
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
