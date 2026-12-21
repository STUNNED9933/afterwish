// (2.16.8) "Find your main". Ko Ko, 21 Dec 2026: "make sure every class feels unique to match player wants, so players
// can find a main that is suited for them". Four plain questions on the title page (and at the path choice) point to the
// path that fits, with the runner-up, each one's ratings, and a button to try it at level 60 in the Test Realm.
//
// Each answer gives points to the paths that play that way (written from what each kit does, not from its numbers); the
// last question weighs each path's Difficulty rating. test/findmain.test.mjs checks that every path is someone's match.

/** (1.74.31, moved here from main.js) Six ratings out of five, the same six on every card. Damage is against one strong
 * enemy (a boss), Area against crowds, Control is slowing, holding, pulling and shielding others; more Difficulty, more
 * to master. (2.16.8) The Assassin's Defence 2 → 2.5: Slip, a dash that lets blows pass. */
export const SPEC_RATINGS = {
  berserker: { dmg: 4.5, area: 4.5, def: 3, mob: 3, ctl: 2, diff: 3.5 },
  bulwark: { dmg: 2.5, area: 4, def: 5, mob: 2.5, ctl: 5, diff: 2.5 },
  samurai: { dmg: 4.5, area: 3, def: 2.5, mob: 4.5, ctl: 2, diff: 4 },
  sharpshooter: { dmg: 5, area: 2, def: 2, mob: 2.5, ctl: 1.5, diff: 3.5 },
  windrunner: { dmg: 4, area: 3, def: 2.5, mob: 5, ctl: 3, diff: 4 },
  grovekeeper: { dmg: 4, area: 3, def: 3.5, mob: 3, ctl: 2.5, diff: 2 },
  assassin: { dmg: 5, area: 2, def: 2.5, mob: 4, ctl: 2.5, diff: 4.5 },
  shadowdancer: { dmg: 4.5, area: 2, def: 2.5, mob: 4.5, ctl: 1.5, diff: 5 },
  corsair: { dmg: 4, area: 3, def: 3, mob: 3.5, ctl: 2.5, diff: 3 },
  pyromancer: { dmg: 3.5, area: 5, def: 2, mob: 3, ctl: 2, diff: 3 },
  frostbinder: { dmg: 3.5, area: 4.5, def: 3, mob: 3, ctl: 5, diff: 3 },
  leymage: { dmg: 4.5, area: 4, def: 2.5, mob: 3, ctl: 2, diff: 3.5 },
};

export const MAIN_QUESTIONS = [
  {
    q: 'Where do you like to fight?',
    a: [
      { t: 'Right up close', pts: { berserker: 3, bulwark: 3, samurai: 2, assassin: 2, corsair: 1 } },
      { t: 'From a safe distance', pts: { sharpshooter: 3, grovekeeper: 3, pyromancer: 2, frostbinder: 3, leymage: 2, windrunner: 2 } },
      { t: 'In and out, both', pts: { shadowdancer: 3, windrunner: 2, corsair: 3, samurai: 3, assassin: 1 } },
    ],
  },
  {
    q: 'What does a good fight feel like?',
    a: [
      { t: 'Wait for the moment, then one huge hit', pts: { assassin: 3, sharpshooter: 3, samurai: 2 } },
      { t: 'Never standing still', pts: { windrunner: 3, samurai: 2, shadowdancer: 2, assassin: 1 } },
      { t: 'Holding my ground and owning it', pts: { leymage: 3, bulwark: 2, grovekeeper: 3, pyromancer: 1 } },
      { t: 'Steady pressure, a little luck', pts: { corsair: 3, berserker: 2, frostbinder: 1, pyromancer: 1 } },
    ],
  },
  {
    q: 'With friends, you would rather…',
    a: [
      { t: 'Take the hits so they don’t', pts: { bulwark: 3, berserker: 2, grovekeeper: 2 } },
      { t: 'Hold the enemies still for everyone', pts: { frostbinder: 3, bulwark: 1, windrunner: 2 } },
      { t: 'Top the damage on the boss', pts: { assassin: 2, sharpshooter: 2, leymage: 2, samurai: 1, shadowdancer: 2 } },
      { t: 'Clear the whole room', pts: { pyromancer: 3, berserker: 2, frostbinder: 1, leymage: 1 } },
    ],
  },
  {
    q: 'How much do you want to master?',
    a: [
      { t: 'Easy to pick up', diff: -1 },
      { t: 'Somewhere in between', diff: 0 },
      { t: 'Something to master', diff: 1 },
    ],
  },
];

/** The paths in the order they are scored (ties go to the earlier). */
export const MAIN_ORDER = Object.keys(SPEC_RATINGS);

/** Scores for a set of answers (an answer index per question; a missing one counts nothing). */
export function mainScores(answers) {
  const s = Object.fromEntries(MAIN_ORDER.map((id) => [id, 0]));
  MAIN_QUESTIONS.forEach((Q, qi) => {
    const A = Q.a[answers[qi]];
    if (!A) return;
    if (A.pts) for (const id in A.pts) s[id] += A.pts[id] * (qi === 0 ? 1.6 : 1); // (how close you fight weighs the most: a ranged match for "right up close" reads as wrong)
    if (A.diff !== undefined) for (const id of MAIN_ORDER) s[id] -= Math.abs((SPEC_RATINGS[id].diff - 3.5) - A.diff * 1.25) * 0.8;
  });
  return s;
}

/** The two paths that fit best: [best, runner-up]. */
export function findMain(answers) {
  const s = mainScores(answers);
  return MAIN_ORDER.slice().sort((a, b) => s[b] - s[a] || MAIN_ORDER.indexOf(a) - MAIN_ORDER.indexOf(b)).slice(0, 2);
}
