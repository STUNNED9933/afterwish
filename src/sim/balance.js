// Class power (0.51): the last step of balancing, one damage multiplier per base class and one per
// subclass (a subclass's stacks on its class's). It scales everything the hero deals: abilities, basic
// attacks, burns, bleeds and procs. Tuned on the boss bench (late game: level 100, Immortals +10 with 5
// stars, 120 Wish points, world tier V, a minute on The Unmade) so that:
//   - every base class is within 70% of the strongest base class;
//   - every subclass is within 70% of the strongest subclass, and the ones built for clearing packs
//     (Assassin, Bulwark the tank) sit at the low end of that, the boss specialists (Shadowdancer,
//     Sharpshooter) at the top.
// Raise or lower a number here to move a class without touching its skills.
// (0.60.3) Berserker 1.52 -> 1.33 (mid), 1.79 -> 1.58 (late): Red Embrace (+30% up close Bloodied, +50% in
// Crimson Oath) makes him the top on bosses when he fights in their face; from range he is a little weaker.
// (0.60.2) Windrunner 1.06 -> 1.09 (mid), 1.1 -> 0.645 (late): Hurricane became a passive (Tailwind always,
// arrows that curve in and hit a lone boss too); a little above where she was on bosses, below the top.
// Two tables: up to level 75 (cooldowns still above the 1 s floor), and level 100 (haste past the floor
// turns into damage, which favours some kits far more than others). Between 75 and 100 the two blend.
export const POWER = {
  mid: {
    base: { warrior: 1, archer: 1.05, rogue: 1, mage: 0.9 }, // (0.56.3) 1.55 -> 0.9, measured fairly
    // (1.14) the new kits, set so each sits about 10% above where it was mid-game (the bench, MID=1);
    // (1.14.2) with the damage talents, all eight even at about 52k (bench MID=1); (1.16.24) evened for an average player
    // instead (AVG=1 MID=1: about 46k), so the hard-to-play kits are not punished for their ceiling
    spec: { berserker: 1.218, bulwark: 2.18, sharpshooter: 1.737, windrunner: 0.962, assassin: 0.902, shadowdancer: 0.484, pyromancer: 1.245, frostbinder: 0.698, samurai: 0.558, grovekeeper: 0.466, leymage: 1.456, corsair: 0.365 }, // (1.31) the new four, set to about 46k too
  },
  late: {
    base: { warrior: 1.6, archer: 1.95, rogue: 1, mage: 1.22 }, // (0.56.3) mage 2.55 -> 1.22: measured fairly (the bench no longer drifts off the map)
    spec: { berserker: 1.58, bulwark: 1.1, sharpshooter: 0.61, windrunner: 0.645, assassin: 1.8, shadowdancer: 0.98, pyromancer: 1.29, frostbinder: 1.54, samurai: 1.067, grovekeeper: 0.736, leymage: 2.51, corsair: 0.727 }, // (0.56.3) assassin 1.71 -> 1.8: within 70% of a fully burning Pyromancer
  },
};

/**
 * (1.14) The Eternal endgame (docs/design/kits-2.md): with every slot a level 30 Eternal, every subclass deals
 * about the same to a boss (the bench: ETERNAL=1 node test/bench-dps.mjs). The weaker ones are raised to meet the
 * strongest, never the other way; it grows with the Eternal levels worn (eterShare: 0 with none, 1 with five at
 * level 30), so the road there (and every boss before the Nightmare tier) is as it was.
 */
export const ETERNAL_POWER = { berserker: 4.065, bulwark: 1.072, sharpshooter: 10.25, windrunner: 4.863, assassin: 3.751, shadowdancer: 2.552, pyromancer: 1.506, frostbinder: 2.897, samurai: 3.99, grovekeeper: 3.47, leymage: 3.15, corsair: 4.93 }; // (1.31)

const one = (T, cls, spec) => (T.base[cls] || 1) * ((spec && T.spec[spec]) || 1);
export function classPower(cls, spec, level = 1, eterShare = 0) {
  const k = Math.min(1, Math.max(0, (level - 75) / 25));
  const a = one(POWER.mid, cls, spec), b = one(POWER.late, cls, spec);
  const e = spec && eterShare > 0 ? 1 + ((ETERNAL_POWER[spec] || 1) - 1) * Math.min(1, eterShare) : 1;
  return (a + (b - a) * k) * e;
}
/** (1.14) How far into the Eternal endgame a hero is: their worn Eternal pieces' levels (up to 30 each) over 150. */
export function eternalShare(equipped) {
  let n = 0;
  for (const k in equipped || {}) { const it = equipped[k]; if (it && it.eternal) n += Math.min(30, it.level || 1); }
  return n / 150;
}
