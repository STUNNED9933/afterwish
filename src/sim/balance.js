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
    spec: { berserker: 1.218, bulwark: 2.18, sharpshooter: 1.737, windrunner: 0.962, assassin: 0.902, shadowdancer: 0.484, pyromancer: 1.245, frostbinder: 0.698, samurai: 0.462, grovekeeper: 0.466, leymage: 1.456, corsair: 0.365 }, // (1.31) the new four, set to about 46k too
  },
  late: {
    base: { warrior: 1.6, archer: 1.95, rogue: 1, mage: 1.22 }, // (0.56.3) mage 2.55 -> 1.22: measured fairly (the bench no longer drifts off the map)
    spec: { berserker: 1.58, bulwark: 1.1, sharpshooter: 0.61, windrunner: 0.645, assassin: 1.8, shadowdancer: 0.98, pyromancer: 1.29, frostbinder: 1.54, samurai: 0.822, grovekeeper: 0.736, leymage: 2.51, corsair: 0.727 }, // (0.56.3) assassin 1.71 -> 1.8: within 70% of a fully burning Pyromancer
  },
};

/**
 * (1.14) The Eternal endgame (docs/design/kits-2.md): with every slot a level 30 Eternal, every subclass deals
 * about the same to a boss (the bench: ETERNAL=1 node test/bench-dps.mjs). The weaker ones are raised to meet the
 * strongest, never the other way; it grows with the Eternal levels worn (eterShare: 0 with none, 1 with five at
 * level 30), so the road there (and every boss before the Nightmare tier) is as it was.
 */
// (1.32) each times what holds it where it was under the skills' own floors (ETERNAL=1 AVG=1, before and after, with SHARE_CURVE in)
export const ETERNAL_POWER = { berserker: 4.15, bulwark: 1.433, sharpshooter: 27.867, windrunner: 5.396, assassin: 10.232, shadowdancer: 3.211, pyromancer: 1.588, frostbinder: 3.873, samurai: 4.332, grovekeeper: 3.434, leymage: 3.695, corsair: 4.165 }; // (1.31)

/**
 * (1.32) Skills have floors of their own now (CONFIG.CD_SHARE): past about 150 haste a skill comes back less often and
 * hits harder for it. On paper that is the same damage; in a fight it favours kits that could never press everything
 * (the Assassin's long cooldowns, the Berserker's spin) and costs kits that lived on a skill always being ready (the
 * Bulwark's Hold the Line, the Shadowdancer's shadow), and how much depends on how much haste there is. This holds
 * every subclass where it was on the boss bench for an average player, at nine rungs of gear from level 55 in Epics to
 * Immortals +10: each row is [haste, factor], and between two rungs the factor is the line between them. Worked out
 * by `node test/share-fit.mjs` (the same bench before and after the floors); lightly smoothed, because the bench is
 * not perfectly steady. The Sharpshooter, the weakest at the top rung, keeps there what the change gave her.
 */
export const SHARE_CURVE = {
  "berserker": [[150, 1.0], [194, 0.911], [218, 0.846], [246, 0.771], [358, 0.697], [431, 0.635], [636, 0.587], [820, 0.566], [1147, 0.561]],
  "bulwark": [[150, 1.0], [194, 1.07], [218, 1.123], [246, 1.144], [358, 1.154], [431, 1.154], [636, 1.175], [820, 1.245], [1147, 1.393]],
  "pyromancer": [[169, 1.0], [206, 1.034], [237, 1.033], [260, 1.06], [372, 1.059], [446, 1.071], [651, 1.08], [835, 1.035], [1162, 1.022]],
  "frostbinder": [[169, 1.0], [206, 1.036], [237, 1.054], [260, 1.022], [372, 0.993], [446, 0.997], [651, 1.0], [835, 1.0], [1162, 1]],
  "sharpshooter": [[140, 1.0], [180, 1.016], [210, 1.024], [231, 0.973], [341, 0.9], [413, 0.826], [614, 0.8], [794, 0.784], [1116, 1.0]],
  "windrunner": [[140, 1.0], [180, 1.0], [210, 1.002], [231, 1.008], [341, 1.006], [413, 0.967], [614, 0.936], [794, 0.92], [1116, 0.882]],
  "assassin": [[140, 1.0], [184, 1.053], [208, 1.213], [236, 1.256], [348, 1.103], [421, 0.872], [626, 0.631], [810, 0.443], [1137, 0.331]],
  "shadowdancer": [[140, 1.0], [184, 1.337], [208, 1.432], [236, 1.425], [348, 1.316], [421, 1.097], [626, 1.039], [810, 1.085], [1137, 1.056]],
  "samurai": [[150, 1.0], [194, 0.977], [218, 0.929], [246, 0.894], [358, 0.876], [431, 0.858], [636, 0.853], [820, 0.871], [1147, 0.885]],
  "grovekeeper": [[140, 1.0], [180, 0.93], [210, 0.851], [231, 0.811], [341, 0.819], [413, 0.842], [614, 0.876], [794, 0.898], [1116, 0.903]],
  "leymage": [[169, 1.0], [206, 0.909], [237, 0.861], [260, 0.832], [372, 0.82], [446, 0.814], [651, 0.802], [835, 0.792], [1162, 0.807]],
  "corsair": [[140, 1.0], [184, 0.964], [208, 0.928], [236, 0.875], [348, 0.836], [421, 0.839], [626, 0.817], [810, 0.771], [1137, 0.808]],
};
/** (1.32) The factor that holds a subclass where it was, at this haste (see classPower). */
export function shareFactor(spec, haste) {
  const C = spec && SHARE_CURVE[spec];
  if (!C || !(haste > C[0][0])) return 1;
  for (let i = 1; i < C.length; i++) if (haste <= C[i][0]) return C[i - 1][1] + ((C[i][1] - C[i - 1][1]) * (haste - C[i - 1][0])) / (C[i][0] - C[i - 1][0]);
  return C[C.length - 1][1];
}

/**
 * (1.32) The road, for the subclasses that were weak on it. The tables above even the subclasses at level 75 and at
 * the top; at level 25 to 40, where the road's first bosses are met, the same bench (MID=1 AVG=1 LEVEL=40 RARITY=2)
 * had the three Rogue paths and the Samurai at 40 to 55% of the rest, and the Bulwark at 75%. Bots playing them as an
 * average player lost to Captain Aldric at level 40 six times in six, where every other subclass won. Each is raised
 * to the middle of the pack there; the lift is whole up to level 40 and fades to nothing by 75. Nobody is lowered.
 */
export const EARLY_POWER = { assassin: 1.7, shadowdancer: 2.2, samurai: 1.7, corsair: 1.85, bulwark: 1.25 };
export const EARLY_LEVELS = { full: 40, none: 75 };
export const earlyFactor = (spec, level) => (spec && EARLY_POWER[spec] ? 1 + (EARLY_POWER[spec] - 1) * Math.min(1, Math.max(0, (EARLY_LEVELS.none - level) / (EARLY_LEVELS.none - EARLY_LEVELS.full))) : 1);

/**
 * (1.35.1) The power of the skills that are not a kit's own four: the class skills (slots z, x, c) and the book's
 * three (b1, b2, b3). Class power above exists to even out twelve different KITS (0.37 for a Corsair to 2.2 for a
 * Bulwark on the road; 1.4 to 27.9 in Eternal gear), so multiplying these skills by it made a like skill worth six
 * times as much to one subclass as to another: on the boss bench with the whole bar pressed, they gave a Bulwark +57%
 * and a Windrunner -4% at level 40, and at the top an Assassin who pressed them lost a fifth of her damage (the
 * presses cost more time than their damage paid for). They take a power of their own instead, set for each subclass
 * so that an average player who presses the whole bar deals about a fifth more than one who presses Q W E R alone, at
 * each of five rungs (level 40 Rare, 75 Epic, 100 Epic, 100 Immortal +10, five level 30 Eternals; in between, the line
 * between):
 * `node test/book-fit.mjs`. `eternal` multiplies `late`, growing with the Eternal levels worn, as ETERNAL_POWER does.
 * A hero with no subclass yet (before level 20) keeps its class's own power, as it was.
 * Three places where the gain is not the skills' damage, so no power can set it. The Sharpshooter at level 25 to 40:
 * the bench's player lets one aimed skill in five go wide, and in the Q W E R run the one that went wide was the
 * Deadeye after Steady Breath (two marks lost, her dragon half a minute late), so the "gain" there is the luck of one
 * draw: she has the middle of the others. The Assassin at level 100 in Epic gear and in Eternals: Culling Edge takes a
 * share of health with every hit, whatever the hit; she has the least there, and still gains 1.2 to 1.3 times.
 */
export const BOOK_POWER = {
  early: { berserker: 1.23, bulwark: 0.82, samurai: 0.75, sharpshooter: 1.52, windrunner: 3.29, grovekeeper: 1.68, assassin: 0.89, shadowdancer: 2.12, corsair: 0.88, pyromancer: 3.09, frostbinder: 2.11, leymage: 1.52 },
  mid: { berserker: 1.49, bulwark: 1.13, samurai: 0.47, sharpshooter: 3.78, windrunner: 3.31, grovekeeper: 1.29, assassin: 0.87, shadowdancer: 1.35, corsair: 0.63, pyromancer: 1.33, frostbinder: 1, leymage: 0.58 },
  high: { berserker: 2.54, bulwark: 0.3, samurai: 1.36, sharpshooter: 9.61, windrunner: 5.45, grovekeeper: 8.86, assassin: 0.3, shadowdancer: 6.18, corsair: 1.19, pyromancer: 1.45, frostbinder: 3.29, leymage: 2.36 },
  late: { berserker: 13.57, bulwark: 0.48, samurai: 1.23, sharpshooter: 29.48, windrunner: 7.12, grovekeeper: 5.56, assassin: 3.92, shadowdancer: 40, corsair: 2.83, pyromancer: 3.73, frostbinder: 2.43, leymage: 2 },
  eternal: { berserker: 2.16, bulwark: 11.48, samurai: 2.89, sharpshooter: 0.3, windrunner: 5.23, grovekeeper: 2.83, assassin: 0.3, shadowdancer: 0.65, corsair: 5.77, pyromancer: 2.43, frostbinder: 3.21, leymage: 1.07 },
};
/**
 * Up to level 75 the rung is the level's (early at 40 and below, mid at 75). From there to level 100 it climbs to the
 * top, and what the top is depends on the haste worn (high at 256: Epic gear; late at 1140: Immortals +10), as with
 * SHARE_CURVE: what makes a kit so much stronger at the very top is haste past its skills' floors, and that comes with
 * gear, not with the level. (By level alone, a level 100 hero in Epic gear had the top rung's power on a kit not yet
 * there: measured, the new skills doubled a Berserker's and a Shadowdancer's damage. This way: within a third.)
 */
export const BOOK_HASTE = { high: 256, late: 1140 };
export function bookPower(cls, spec, level = 1, eterShare = 0, haste = 0) {
  if (!spec) return classPower(cls, null, level, 0, 0);
  const B = BOOK_POWER, v = (k) => B[k][spec] ?? 1, H = BOOK_HASTE;
  const mix = (a, b, k) => a + (b - a) * Math.min(1, Math.max(0, k));
  // at level 100: `high` up to the haste of Epic gear, `late` at the haste of Immortals +10, the line between
  const top = mix(v('high'), v('late'), (haste - H.high) / (H.late - H.high));
  const road = level <= 75 ? mix(v('early'), v('mid'), (level - 40) / 35) : mix(v('mid'), top, (level - 75) / 25);
  return road * (1 + (v('eternal') - 1) * Math.min(1, Math.max(0, eterShare)));
}
export const BOOK_SOURCES = new Set(['z', 'x', 'c', 'b1', 'b2', 'b3']);

const one = (T, cls, spec) => (T.base[cls] || 1) * ((spec && T.spec[spec]) || 1);
export function classPower(cls, spec, level = 1, eterShare = 0, haste = 0) {
  const k = Math.min(1, Math.max(0, (level - 75) / 25));
  const a = one(POWER.mid, cls, spec), b = one(POWER.late, cls, spec);
  const e = spec && eterShare > 0 ? 1 + ((ETERNAL_POWER[spec] || 1) - 1) * Math.min(1, eterShare) : 1;
  const sh = shareFactor(spec, haste); // (1.32)
  return (a + (b - a) * k) * e * sh * earlyFactor(spec, level);
}
/** (1.14) How far into the Eternal endgame a hero is: their worn Eternal pieces' levels (up to 30 each) over 150. */
export function eternalShare(equipped) {
  let n = 0;
  for (const k in equipped || {}) { const it = equipped[k]; if (it && it.eternal) n += Math.min(30, it.level || 1); }
  return n / 150;
}
