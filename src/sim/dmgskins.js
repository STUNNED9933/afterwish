// (2.12.4) Damage skins. Ko Ko, 20 December 2026: "I think the game would do better with better dmg numbers. Perhaps we
// could have dmg skins too in the cash shop (will be free for now like character customization)".
//
// A skin is how your own hits' numbers look (style.css `.float.skin-<id>`): a look only, never power. Each is our own
// design. Free for now (`free`), worn with the `dmgSkin` command and kept on the hero (save field `dmgSkin`). Prices, if
// any, are Ko Ko's decision; none of this goes into a chance system.
export const DMG_SKINS = [
  { id: 'classic', name: 'Afterwish', blurb: 'Bold cream numbers with a dark edge; crits in gold.', free: true },
  { id: 'ember', name: 'Ember', blurb: 'Hot orange numbers that glow; crits burn white.', free: true },
  { id: 'frost', name: 'Frostglass', blurb: 'Pale ice with a cold blue edge; crits wear a snowflake.', free: true },
  { id: 'ink', name: 'Ink and Brush', blurb: 'Black brush strokes on a paper-white edge; crits in seal red.', free: true },
  { id: 'candy', name: 'Sugarloaf', blurb: 'Round pastel numbers with a thick white edge, and a bounce.', free: true },
  { id: 'star', name: 'Starlight', blurb: 'Violet and gold; crits sparkle.', free: true },
  // (2.71.0) for Moonpetals (sim/petals.js): owned by the account for good
  { id: 'moon', name: 'Moonlit Snow', blurb: 'Silver-white numbers in a soft blue glow; crits rise like a full moon.', petals: 300 },
  { id: 'sakura', name: 'Blossom', blurb: 'White and pink with a deep rose edge; crits burst into petals.', petals: 300 },
  { id: 'neon', name: 'Neon Alley', blurb: 'Glowing tubes of pink and cyan on black; crits flash yellow.', petals: 300 },
  { id: 'molten', name: 'Molten Crown', blurb: 'Poured gold with a dark iron edge; crits glow white-hot.', petals: 600 },
  { id: 'pixel', name: 'Arcade', blurb: 'Blocky green-screen digits with a hard shadow.', free: true },
];
export const DMG_SKIN_IDS = DMG_SKINS.map((s) => s.id);
/** Whether a hero may wear it: a free one, or one the account bought (`p.bought`, set by the server from the account). */
export const dmgSkinOwned = (p, id) => { const S = DMG_SKINS.find((s) => s.id === id); return !!S && (!!S.free || !!(p && Array.isArray(p.bought) && p.bought.includes('skin:' + id))); };
export const dmgSkinOf = (id) => DMG_SKINS.find((s) => s.id === id) || null;
/** A save's skin, cleaned: a known one, or none (the default). */
export const cleanDmgSkin = (id) => (typeof id === 'string' && DMG_SKIN_IDS.includes(id) && id !== 'classic' ? id : undefined);
