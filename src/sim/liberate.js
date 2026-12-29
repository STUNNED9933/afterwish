// (gear rework, stage 7, 14 December 2026) The Eternal weapon's ability, freed by a quest line (docs/design/gear-rework.md).
//
// Ko Ko: Eternal passives go, "we can compensate with special abilities ... like maplestory's liberated weapons". So an
// Eternal weapon can be woken, once, by its hero: then it is one more skill on the bar, on 4, every 2 minutes (with the
// burst), about what the Eternal passives gave. The names are Afterwish's own.
//
// The waking, in three steps (shown in the Eternal tab):
//   1. Wear an Eternal weapon and raise it to level 10 (feeding it, as before).
//   2. Beat five bosses of level 180 or more with it in your hand (the Boss Hall's count too).
//   3. Give the forge 40 Eternal Fragments: it wakes, for good (on any Eternal weapon of this hero's from then on).
import { FIFTH_SHARE } from './fifth.js';

export const LIB = { level: 10, bosses: 5, bossLevel: 180, fragments: 40, cd: 120, radius: 9, k: 50 };

/** The ability, by class (what wakes in the weapon is the class's own). */
export const LIB_SKILLS = {
  warrior: { name: 'Unending Edge', icon: 'unending_edge', text: 'The Eternal blade remembers every cut it was made for: one stroke opens the ground all round you.' },
  archer: { name: 'Last Light Volley', icon: 'last_light_volley', text: 'The Eternal bow looses once for every star in the sky: arrows fall on everything near you.' },
  rogue: { name: 'Endless Night', icon: 'endless_night', text: 'The Eternal blades go dark and fall on everything near you at once.' },
  mage: { name: 'Undying Star', icon: 'undying_star', text: 'The Eternal staff calls the star it was cut from: it bursts round you.' },
  mender: { name: 'The Last Bell', icon: 'last_bell', text: 'The Eternal bell rings once by itself, as it did for everybody who was ever called home: the ring of it goes out all round you.' }, // (2.102.0)
};

/** A hero's record of the waking: { step: 0 to 3 (3: woken), n: bosses so far }. */
export function cleanLib(raw) {
  const step = Math.max(0, Math.min(3, Math.floor(Number(raw && raw.step) || 0)));
  return { step, n: Math.max(0, Math.min(LIB.bosses, Math.floor(Number(raw && raw.n) || 0))) };
}

/** The kit entry for a woken Eternal weapon (slot `lib`, on 4). */
export function libDef(cls, spec) {
  const L = LIB_SKILLS[cls];
  if (!L) return null;
  const per = LIB.k * ((spec && FIFTH_SHARE[spec]) || 1);
  return {
    key: '4', name: L.name, icon: L.icon, type: 'nova', radius: LIB.radius, cd: LIB.cd, realCd: true, unlock: 1, lib: true,
    dmg: (s) => s.ad * per,
    desc: `${L.text} ${Math.round(per * 100)}% of your attack to everything within ${LIB.radius} m. Your Eternal weapon's own, woken; every 2 minutes, with your burst.`,
    role: 'Your Eternal weapon, every 2 minutes: with the burst.',
  };
}
