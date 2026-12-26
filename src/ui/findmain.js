// (2.16.8) "Find your main". Ko Ko, 21 Dec 2026: "make sure every class feels unique to match player wants, so players
// can find a main that is suited for them". Plain questions on the creation page (and at the path choice) point to the
// path that fits, with the runner-up, each one's ratings and a few seconds of it played.
//
// Each answer gives points to the paths that play that way (written from what each kit does, not from its numbers); the
// last question weighs each path's Difficulty rating. test/findmain.test.mjs checks that every path is someone's match.

import { CONFIG } from '../config.js';
/** (1.74.31, moved here from main.js) Six ratings out of five, the same six on every card. Damage is against one strong
 * enemy (a boss), Area against crowds, Control is slowing, holding, pulling and shielding others; more Difficulty, more
 * to master. (2.16.8) The Assassin's Defence 2 → 2.5: Slip, a dash that lets blows pass. */
const M = (o) => (CONFIG.MENDER ? o : {}); // the Mender's (closed: docs/design/mender.md)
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
  ...(CONFIG.MENDER ? { whalesinger: { dmg: 3.5, area: 4.5, def: 4, mob: 3.5, ctl: 4, diff: 1.5 }, soulstitcher: { dmg: 4, area: 5, def: 3.5, mob: 3, ctl: 4.5, diff: 2 }, dawnwing: { dmg: 4, area: 3.5, def: 3.5, mob: 5, ctl: 2.5, diff: 2.5 } } : {}),
};

/**
 * (2.51.0) The questions, again. Ko Ko, 25 December 2026: "the questions need to be better. perhaps ask for their experience of what type of classes they have played
 * from other games. Also from a safe distance is not a good option it sounds weak ... never standing still is weird and so are the others."
 *
 * First what somebody has played before (up to three, `many`), then whether they want it again; then two moments of a fight, told as you would see them; then how
 * much there is to learn. `pts`: the paths that play that way. `mix`: how the first answer counts (1 as told, below 0: anything but).
 */
export const MAIN_QUESTIONS = [
  {
    q: 'What do you usually play in other games?', sub: 'Pick up to three.', many: 3,
    a: [
      { t: 'The tank', s: 'Shield up, in front of everyone', pts: { bulwark: 4, berserker: 1 } },
      { t: 'The big weapon', s: 'Warriors, slayers, barbarians', pts: { berserker: 4, bulwark: 1, samurai: 1 } },
      { t: 'The swordsman', s: 'Samurai, duelists, fencers', pts: { samurai: 4, shadowdancer: 1.5, berserker: 0.5 } },
      { t: 'The assassin', s: 'Thieves, ninjas, rogues', pts: { assassin: 4, shadowdancer: 3 } },
      { t: 'The combo fighter', s: 'Brawlers, dancers, fighting games', pts: { shadowdancer: 4, samurai: 2, windrunner: 1 } },
      { t: 'The archer', s: 'Bows, rangers, hunters', pts: { windrunner: 4, sharpshooter: 3, grovekeeper: 1 } },
      { t: 'The sniper', s: 'One bullet, one kill', pts: { sharpshooter: 4, assassin: 1, corsair: 0.5 } },
      { t: 'The gunner', s: 'Pirates, gunslingers, gamblers', pts: { corsair: 4, windrunner: 1.5 } },
      { t: 'The fire mage', s: 'Wizards who burn it all down', pts: { pyromancer: 4, leymage: 1.5 } },
      { t: 'The ice mage', s: 'Freeze first, break after', pts: { frostbinder: 4, pyromancer: 0.5, leymage: 1 } },
      { t: 'The arcane mage', s: 'Magic circles, beams, turrets', pts: { leymage: 4, frostbinder: 1, pyromancer: 1 } },
      { t: 'The summoner', s: 'Pets, minions, druids', pts: { grovekeeper: 4, shadowdancer: 1, ...M({ whalesinger: 2 }) } },
      ...(CONFIG.MENDER ? [{ t: 'The healer', s: 'Priests, clerics, bards', pts: { whalesinger: 4, soulstitcher: 1.5, dawnwing: 1.5 } }, { t: 'The controller', s: 'Links, curses, puppet strings', pts: { soulstitcher: 4, frostbinder: 0.6 } }, { t: 'The battle angel', s: 'Valkyries, and paladins with wings', pts: { dawnwing: 4, bulwark: 0.6 } }] : []),
      { t: 'This is my first one', s: 'Welcome', none: true, pts: { grovekeeper: 1, bulwark: 1, corsair: 0.6, pyromancer: 0.6, frostbinder: 0.6, ...M({ whalesinger: 1 }) } },
    ],
  },
  {
    q: 'And this time?', skip: (a) => first(a),
    a: [
      { t: 'The same again. I know what I like.', mix: 1.9 },
      { t: 'Something close to it, with a twist', mix: 0.75 },
      { t: 'The thing I never pick', mix: -1.3 },
    ],
  },
  {
    q: 'The boss lifts its weapon for the big one. What do you do?',
    a: [
      { t: 'Step into it, turn it aside, and hit back', pts: { samurai: 3, bulwark: 2.4, shadowdancer: 1, leymage: 0.6 } },
      { t: 'I am already behind it', pts: { assassin: 3, shadowdancer: 2.4, windrunner: 1 } },
      { t: 'One more shot. Then I move.', pts: { sharpshooter: 3, corsair: 1.8, windrunner: 2, pyromancer: 1.2, leymage: 1.4 } },
      { t: 'Hit it so hard it forgets what it was doing', pts: { berserker: 3, pyromancer: 1.4, sharpshooter: 1, corsair: 1 } },
      { t: 'It can try. It is frozen to the floor.', pts: { frostbinder: 3, bulwark: 1, grovekeeper: 1.6, ...M({ soulstitcher: 1.4 }) } },
      ...(CONFIG.MENDER ? [{ t: 'Get to whoever it is swinging at', pts: { dawnwing: 3, whalesinger: 1.8, soulstitcher: 1.2, bulwark: 1 } }] : []),
    ],
  },
  {
    q: 'Thirty monsters come over the hill. What is the best way for that to end?',
    a: [
      { t: 'One swing, and nobody standing', pts: { berserker: 3, samurai: 2.2, frostbinder: 1 } },
      { t: 'The whole hill on fire', pts: { pyromancer: 3, corsair: 1.8, leymage: 0.6 } },
      { t: 'They reach the line I drew, and stop there', pts: { bulwark: 2.4, leymage: 3, frostbinder: 2 } },
      { t: 'They fall one after another and never see who', pts: { assassin: 3, sharpshooter: 2.2, shadowdancer: 1.6 } },
      { t: 'I run circles round them until there are none', pts: { windrunner: 3, corsair: 1.6, shadowdancer: 1.4 } },
      { t: 'I have friends of my own on that hill', pts: { grovekeeper: 3, shadowdancer: 1.6, ...M({ whalesinger: 2.4 }) } },
      ...(CONFIG.MENDER ? [{ t: 'I hit one of them, and all thirty feel it', pts: { soulstitcher: 3, pyromancer: 0.8 } }] : []),
    ],
  },
  {
    q: 'How do you like to learn a class?',
    a: [
      { t: 'I want to be good at it tonight', diff: -1 },
      { t: 'A few things to get right, and time to do it', diff: 0 },
      { t: 'Hard is fine. I want to show off later.', diff: 1 },
    ],
  },
];
/** The first question's answers hold only "This is my first one" (then there is nothing to have again). */
function first(answers) { const A = [].concat(answers[0] ?? []); return !A.length || A.every((i) => MAIN_QUESTIONS[0].a[i] && MAIN_QUESTIONS[0].a[i].none); }

/** The paths in the order they are scored (ties go to the earlier). */
export const MAIN_ORDER = Object.keys(SPEC_RATINGS);

/** Scores for a set of answers (an answer index per question, a list of them for the first; a missing one counts nothing). */
export function mainScores(answers) {
  const s = Object.fromEntries(MAIN_ORDER.map((id) => [id, 0]));
  const again = MAIN_QUESTIONS[1].a[answers[1]], mix = again && !first(answers) ? again.mix : 1;
  MAIN_QUESTIONS.forEach((Q, qi) => {
    const list = [].concat(answers[qi] ?? []).map((i) => Q.a[i]).filter(Boolean);
    for (const A of list) {
      if (A.pts) for (const id in A.pts) s[id] += (A.pts[id] * (qi === 0 ? mix : 1)) / (qi === 0 ? Math.sqrt(list.length) : 1);
      if (A.diff !== undefined) for (const id of MAIN_ORDER) s[id] -= Math.abs((SPEC_RATINGS[id].diff - 3.4) - A.diff * 1.1) * 0.7;
    }
  });
  return s;
}

/** The two paths that fit best: [best, runner-up]. */
export function findMain(answers) {
  const s = mainScores(answers);
  return MAIN_ORDER.slice().sort((a, b) => s[b] - s[a] || MAIN_ORDER.indexOf(a) - MAIN_ORDER.indexOf(b)).slice(0, 2);
}
