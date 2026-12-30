import { PRIZES } from './shop.js';
import { MONTH_GLOWS, MONTHS } from './monthnames.js';
// Cosmetics (0.31): weapon glows. They change nothing but how you look, which matters
// in co-op. Each is earned once and kept by that character; pick one on the gear screen.
export const GLOWS = {
  ember: { name: 'Oathfire', color: 0xff8a3a, how: 'Sometimes dropped by the Remnant of The Warden' },
  spore: { name: 'Sporelight', color: 0x9fe07a, how: 'Sometimes dropped by the Remnant of The Mycelord' },
  void: { name: 'Voidlight', color: 0xa64bff, how: 'Sometimes dropped by the Remnant of The Unmade' },
  rift: { name: 'Riftfire', color: 0x7fd8ff, how: 'Clear floor 20 of the Sleeping Blade' },
  gold: { name: "Thief's Gold", color: 0xffd27a, how: 'Catch 10 Wishthieves' },
  star: { name: 'Afterwish', color: 0xfff2c0, how: 'Beat The Unmade again, once The Asker has fallen' },
  starglass: { name: 'Starglass', color: 0xa8ecff, how: 'Crake, in Haven, trades it for 1,500 shards' }, // (2.60.0) sim/oddments.js
  wishlight: { name: 'Wishlight', color: 0xc79bff, how: 'Crake, in Haven, trades it for 4,000 Wishdust' },
  // Rebirth's (0.43), a level's since (2.60.0): rebirth is gone, and nobody new could earn them. Those who had them keep them.
  dawn: { name: 'Second Dawn', color: 0xff9e7a, how: 'Reach level 60' },
  thrice: { name: 'Twice Wished', color: 0x8fd4ff, how: 'Reach level 100' },
  evermore: { name: 'Evermore', color: 0xd38cff, how: 'Reach level 150' },
  eternal: { name: 'The Star Remembers', color: 0xffffff, how: 'Reach level 200' },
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
// (1.46) the Wishing Shop's glows (sim/shop.js): the account's, so every hero has them
for (const z of PRIZES) if (z.kind === 'glow') GLOWS[z.ref] = { name: z.name.replace(/ glow$/, ''), color: z.color, how: 'The Wishing Shop (the pause menu)' };
// (2.64.0) the Feat of the Month's, one for each month (sim/feats.js): a look and nothing else
MONTH_GLOWS.forEach(([name, color], i) => { GLOWS['month' + (i + 1)] = { name, color, how: `Silver or better in ${MONTHS[i]}'s Feat of the Month` }; });
export const GLOW_IDS = Object.keys(GLOWS);
/** (2.60.0) The glows a level brings: at `level`, all a hero of it should have. */
export const LEVEL_GLOWS = { 60: 'dawn', 100: 'thrice', 150: 'evermore', 200: 'eternal' };
export const levelGlows = (level) => Object.keys(LEVEL_GLOWS).filter((l) => level >= Number(l)).map((l) => LEVEL_GLOWS[l]);

/**
 * (1.20.1) Looks a subclass can earn (outfit 'u'): the Assassin and the Shadowdancer are masked by default; their
 * faces-showing looks (1.19) come from beating one boss each, five times (it was once on Nightmare).
 */
const LOOK_WINS = 5; // (2.60.0) Nightmare is off, so its bosses could not be beaten there: five wins do it
const lookWon = (boss) => (p) => ((p.nightmareKills || {})[boss] || 0) > 0 || ((p.bossKills || {})[boss] || 0) >= LOOK_WINS;
const CAELUM_BOSSES = ['ianitor', 'arbiter', 'desiderium', 'fiat']; // (endgame.js CAELUM's four Granted)
/**
 * (1.21.3) base: what the subclass's own look is called; name/note/how: the earned one; ok(p): earned yet?
 * The Berserker's (1.21.3): a youth by default (his bossing form grows from him); the grown man, with his own bossing
 * form, once all four of Caelum's Granted have fallen.
 */
export const SPEC_LOOKS = {
  assassin: { id: 'u', base: 'Original (masked)', name: 'Unmasked', note: 'Your subclass\'s own look, face showing', how: `Beat The Seneschal ${LOOK_WINS} times`, ok: lookWon('seneschal') },
  shadowdancer: { id: 'u', base: 'Original (masked)', name: 'Unmasked', note: 'Your subclass\'s own look, face showing', how: `Beat Vesper ${LOOK_WINS} times`, ok: lookWon('vesper') },
  // (1.23) the Berserker's Grown look is benched (the grown man and his form were too much trouble): the boy only
};
/** Has this hero earned their subclass's own look? */
export const specLookOk = (p) => {
  const L = p && SPEC_LOOKS[p.spec];
  return !!L && L.ok(p);
};
/**
 * The outfit others see: an earned look only while it is earned (a respec puts it away). (1.21.3) The Sworn outfits
 * are gone (each subclass has looks made for it instead): a save that wore one wears its own look again.
 */
export const outfitShown = (p) => (p.outfit === 'u' ? (specLookOk(p) ? 'u' : null) : null);
/** Which glow each Remnant can drop. */
export const REMNANT_GLOW = { boss: 'ember', boss2: 'spore', boss3: 'void' };
