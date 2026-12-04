// Cosmetics (0.31): weapon glows. They change nothing but how you look, which matters
// in co-op. Each is earned once and kept by that character; pick one on the gear screen.
export const GLOWS = {
  ember: { name: 'Oathfire', color: 0xff8a3a, how: 'Sometimes dropped by the Remnant of The Warden' },
  spore: { name: 'Sporelight', color: 0x9fe07a, how: 'Sometimes dropped by the Remnant of The Mycelord' },
  void: { name: 'Voidlight', color: 0xa64bff, how: 'Sometimes dropped by the Remnant of The Unmade' },
  rift: { name: 'Riftfire', color: 0x7fd8ff, how: 'Clear Echo Rift tier 10' },
  gold: { name: "Thief's Gold", color: 0xffd27a, how: 'Catch 10 Wishthieves' },
  star: { name: 'Afterwish', color: 0xfff2c0, how: 'Beat The Unmade on world tier V' },
  // Rebirth (0.43)
  dawn: { name: 'Second Dawn', color: 0xff9e7a, how: 'Be reborn once' },
  thrice: { name: 'Thrice Wished', color: 0x8fd4ff, how: 'Be reborn three times' },
  evermore: { name: 'Evermore', color: 0xd38cff, how: 'Be reborn five times' },
  eternal: { name: 'The Star Remembers', color: 0xffffff, how: 'Be reborn ten times' },
  gloomcap: { name: 'Gloomcap', color: 0xb98aff, how: 'An Ending for Tobin' }, // (0.47)
  hearth: { name: 'Hearthlight', color: 0xffb060, how: 'Haven Grows' },
  primordial: { name: 'Sixfold', color: 0xff9a5a, how: 'Answer the Stillness at the bottom of the Deep' }, // (0.54)
  afterlight: { name: 'Afterlight', color: 0xfff6d6, how: 'Unwish yourself at the Starwell' }, // (0.45)
  echoed: { name: 'Echo Champion', color: 0x9fe7ff, how: 'Finish first on a Weekly Echo board' }, // (0.60)
  wishkeep: { name: 'Kept', color: 0xff5a6a, how: 'Raise the Wishkeep to tier III' }, // (0.80)
  frostlight: { name: 'Frostlight', color: 0x9fe0ff, how: 'The Frostlight Festival stall (winter)' }, // (1.9.4)
  tearlight: { name: 'Tearlight', color: 0xff7a2a, how: 'Seal a level 15 Unbound Breach' }, // (1.9.1)
  crownlight: { name: 'Crownlight', color: 0xffe9a8, how: 'Raise the Wishkeep to a kingdom (its Hearth to Eternal)' }, // (1.9.36)
};
export const GLOW_IDS = Object.keys(GLOWS);

/**
 * (1.20.1) Looks a subclass can earn (outfit 'u'): the Assassin and the Shadowdancer are masked by default; their
 * faces-showing looks (1.19) come from beating one Nightmare boss each.
 */
export const SPEC_LOOKS = {
  assassin: { id: 'u', name: 'Unmasked', boss: 'seneschal', bossName: 'The Seneschal' },
  shadowdancer: { id: 'u', name: 'Unmasked', boss: 'vesper', bossName: 'Vesper' },
};
/** Has this hero earned their subclass's own look? */
export const specLookOk = (p) => {
  const L = p && SPEC_LOOKS[p.spec];
  return !!L && ((p.nightmareKills || {})[L.boss] || 0) > 0;
};
/** The outfit others see: an earned look only while it is earned (a respec puts it away). */
export const outfitShown = (p) => (p.outfit === 'u' ? (specLookOk(p) ? 'u' : null) : p.outfit || null);
/** Which glow each Remnant can drop. */
export const REMNANT_GLOW = { boss: 'ember', boss2: 'spore', boss3: 'void' };
