import { dExp, dLog2 } from './dmath.js'; // (level 200) bookPower's blend
import { ledgerFactor } from './ledger.js'; // (2.15.7) the last word: every subclass evened at each rung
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
    spec: { berserker: 1.157, bulwark: 1.71, samurai: 0.698, sharpshooter: 0.323, windrunner: 0.994, grovekeeper: 0.329, assassin: 0.382, shadowdancer: 0.766, corsair: 0.318, pyromancer: 1.073, frostbinder: 0.622, leymage: 1.023 }, // (1.31) the new four, set to about 46k too
  },
  late: {
    base: { warrior: 1.6, archer: 1.95, rogue: 1, mage: 1.22 }, // (0.56.3) mage 2.55 -> 1.22: measured fairly (the bench no longer drifts off the map)
    spec: { berserker: 1.481, bulwark: 3.219, samurai: 1.122, sharpshooter: 0.332, windrunner: 0.814, grovekeeper: 0.35, assassin: 0.927, shadowdancer: 1.521, corsair: 0.967, pyromancer: 1.713, frostbinder: 1.066, leymage: 1.86 }, // (0.56.3) assassin 1.71 -> 1.8: within 70% of a fully burning Pyromancer
  },
};

/**
 * (1.14) The Eternal endgame (docs/design/kits-2.md): with every slot a level 30 Eternal, every subclass deals
 * about the same to a boss (the bench: ETERNAL=1 node test/bench-dps.mjs). The weaker ones are raised to meet the
 * strongest, never the other way; it grows with the Eternal levels worn (eterShare: 0 with none, 1 with five at
 * level 30), so the road there (and every boss before the Nightmare tier) is as it was.
 */
// (1.32) each times what holds it where it was under the skills' own floors (ETERNAL=1 AVG=1, before and after, with SHARE_CURVE in)
export const ETERNAL_POWER = { berserker: 1, bulwark: 1, samurai: 1, sharpshooter: 1, windrunner: 1, grovekeeper: 1, assassin: 1, shadowdancer: 1, corsair: 1, pyromancer: 1, frostbinder: 1, leymage: 1 }; // (1.31)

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
 * (gear rework, round 4) Fitted again on that bench with the shorter cooldowns (/tmp/work/earlyfit.mjs): the bow paths,
 * the Berserker, the Grovekeeper and the Leymage now need a lift too; the Shadowdancer and Samurai need less, the Bulwark none.
 */
export const EARLY_POWER = { assassin: 1.7, shadowdancer: 1.06, samurai: 1.32, corsair: 1.85, berserker: 1.24, sharpshooter: 1.44, windrunner: 1.55, grovekeeper: 1.37, leymage: 1.11 };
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
 * (1.35.4) Fitted on the middle of five fights each (`SEEDS=5 node test/book-fit.mjs`): one fight is one roll of the
 * dice, and the first table, fitted on one, read 0.81 to 1.61 when measured over five. Now 1.17 to 1.22 for every
 * subclass at every rung but the Sharpshooter's at two: 1.88 at level 40 and 1.02 in Eternals. Her minute hangs on
 * when her dragon wakes (one Deadeye after Steady Breath that lands or goes wide), and no power on the shared skills
 * moves that; she has the middle of the others there.
 */
// (level 200) fitted again (node test/book-fit.mjs) after gear was toned down and BOOK_HASTE re-anchored
// (gear rework) fitted again (node test/book-fit.mjs): no haste, ultimates on 40 s, mana as it is now
export const BOOK_POWER = {
  early: { berserker: 0.53, bulwark: 0.38, samurai: 0.61, sharpshooter: 0.58, windrunner: 0.93, grovekeeper: 0.39, assassin: 0.3, shadowdancer: 1.01, corsair: 0.3, pyromancer: 0.58, frostbinder: 0.61, leymage: 0.55 },
  mid: { berserker: 0.68, bulwark: 0.3, samurai: 0.3, sharpshooter: 0.3, windrunner: 1.74, grovekeeper: 0.59, assassin: 0.3, shadowdancer: 0.5, corsair: 0.3, pyromancer: 0.57, frostbinder: 0.95, leymage: 0.76 },
  high: { berserker: 1.96, bulwark: 32.98, samurai: 25.66, sharpshooter: 4.15, windrunner: 4.06, grovekeeper: 5.98, assassin: 1.84, shadowdancer: 1.89, corsair: 9.82, pyromancer: 32.64, frostbinder: 18.06, leymage: 4.42 }, // (gear rework) unused: haste is gone
  late: { berserker: 5.26, bulwark: 0.61, samurai: 0.3, sharpshooter: 2.71, windrunner: 8.58, grovekeeper: 0.77, assassin: 0.74, shadowdancer: 2.71, corsair: 5.91, pyromancer: 4.22, frostbinder: 3.86, leymage: 0.79 },
  eternal: { berserker: 0.99, bulwark: 0.99, samurai: 0.45, sharpshooter: 0.3, windrunner: 1, grovekeeper: 0.83, assassin: 0.84, shadowdancer: 1, corsair: 1.01, pyromancer: 1, frostbinder: 1, leymage: 1 },
};
/**
 * Up to level 75 the rung is the level's (early at 40 and below, mid at 75). From there to level 100 it climbs to the
 * top, and what the top is depends on the haste worn (high at 256: Epic gear; late at 1140: Immortals +10), as with
 * SHARE_CURVE: what makes a kit so much stronger at the very top is haste past its skills' floors, and that comes with
 * gear, not with the level. (By level alone, a level 100 hero in Epic gear had the top rung's power on a kit not yet
 * there: measured, the new skills doubled a Berserker's and a Shadowdancer's damage. This way: within a third.)
 */
export const BOOK_HASTE = { high: 150, late: 268 }; // (level 200) the haste those rungs carry now (it was 256 and 1,140: gear's haste toned down, and no longer raised by upgrades)
export function bookPower(cls, spec, level = 1, eterShare = 0, haste = 0) {
  if (!spec) return classPower(cls, null, level, 0, 0);
  const B = BOOK_POWER, v = (k) => B[k][spec] ?? 1, H = BOOK_HASTE;
  const mix = (a, b, k) => a + (b - a) * Math.min(1, Math.max(0, k));
  // at level 100: `high` up to the haste of Epic gear, `late` at the haste of Immortals +10, the line between
  // (level 200) on a log scale: the haste between the rungs is a narrow band now (150 to 268), and a straight line
  // across it moved a kit by a fifth for a few points of haste
  // (gear rework) haste is gone, so the top of the road is one rung (late), whatever the gear
  const top = v('late');
  const road = level <= 75 ? mix(v('early'), v('mid'), (level - 40) / 35) : mix(v('mid'), top, (level - 75) / 25);
  return road * (1 + (v('eternal') - 1) * Math.min(1, Math.max(0, eterShare))) * ledgerFactor(spec, level);
}
export const BOOK_SOURCES = new Set(['z', 'x', 'c', 'b1', 'b2', 'b3', 'en1', 'en2']); // (1.75) and the X and C of Enlightenment

const one = (T, cls, spec) => (T.base[cls] || 1) * ((spec && T.spec[spec]) || 1);
/**
 * (gear rework) A class before its subclass: what holds it against the subclasses where it stood (haste and crit lines
 * carried it more than them). Fitted by /tmp/work/basefit.mjs (the bench, AVG=1, against the level-200 branch).
 */
export const NOSPEC_POWER = { mid: { warrior: 0.717, archer: 0.734, rogue: 0.715, mage: 0.793 }, late: { warrior: 0.973, archer: 0.964, rogue: 1.199, mage: 0.9 } };
export function classPower(cls, spec, level = 1, eterShare = 0, haste = 0) {
  const k = Math.min(1, Math.max(0, (level - 75) / 25));
  const ns = spec ? 1 : (NOSPEC_POWER.mid[cls] || 1) + ((NOSPEC_POWER.late[cls] || 1) - (NOSPEC_POWER.mid[cls] || 1)) * k;
  const a = one(POWER.mid, cls, spec) * ns, b = one(POWER.late, cls, spec) * ns;
  const e = spec && eterShare > 0 ? 1 + ((ETERNAL_POWER[spec] || 1) - 1) * Math.min(1, eterShare) : 1;
  const sh = shareFactor(spec, haste); // (1.32)
  return (a + (b - a) * k) * e * sh * earlyFactor(spec, level) * ledgerFactor(spec, level);
}
/** (1.14) How far into the Eternal endgame a hero is: their worn Eternal pieces' levels (up to 30 each) over 150. */
export function eternalShare(equipped) {
  let n = 0;
  for (const k in equipped || {}) { const it = equipped[k]; if (it && it.eternal) n += Math.min(30, it.level || 1); }
  return n / 150;
}
