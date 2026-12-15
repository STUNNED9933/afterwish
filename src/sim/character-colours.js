// Saved palette indices: index 0 leaves that part of the original texture unchanged.
// Keep the order stable once a character can save a choice.
export const HAIR_COLOURS = [null, '#231b19', '#543525', '#8f572d', '#d9b36c', '#d8d5cd', '#b34838', '#545eaa'];
export const SKIN_COLOURS = [null, '#f6d2b4', '#dbaa83', '#bb805b', '#875739', '#5b392b'];
export const OUTFIT_COLOURS = [null, '#253f6c', '#6b3437', '#35604e', '#6b5180', '#b08140', '#d9d6c9', '#343842'];

/** A valid selection, or null for an unchanged appearance. Invalid fields do not become arbitrary shader values. */
export function cleanCharacterColours(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const index = (n, options) => Number.isInteger(n) && n >= 0 && n < options.length ? n : 0;
  const out = { hair: index(value.hair, HAIR_COLOURS), skin: index(value.skin, SKIN_COLOURS), outfit: index(value.outfit, OUTFIT_COLOURS) };
  return out.hair || out.skin || out.outfit ? out : null;
}
