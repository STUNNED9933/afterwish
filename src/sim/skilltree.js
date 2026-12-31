// (skills rework, 14 December 2026) The skill page, MapleStory's way (docs/design/skill-tree-maple.md).
//
// Ko Ko: "please look at the skill page of maplestory and follow that, not every point should go to active skills only,
// not every skill slot has to be unlocked"; "only at lv 100 should all skills be unlocked, with 200 being the 5th job
// skills"; "After each job advancement the starglass kunai should be upgraded to something like starglass Kunai II,
// with improved effects." He chose MapleStory's skill levels (10 to 30), and every hero's points given back once.
//
// A class (and each of its subclasses) has a tree: a tab for each job, and in each tab its skills, actives and passives,
// every one at level 0 until a point learns it (the first skills of all, Q W E, come at level 1, so the first steps have
// keys). Points: each job's own (TAB_SP), spent in its own tab. By level 135 everything can be maxed; before, the order
// is the choice.
//
// An entry:
//   id     its own name in the save (actives: p.sk[id]; passives and talents: p.talents[id], as before)
//   tab    'j1' (10, the class), 'j2' (30, the subclass), 'j3' (60), 'j4' (100), 'j5' (200)
//   kind   'active' (on a key: `slot`), 'passive' (its own `apply(m, f)`, f its share 0 to 1), 'rule' (the subclass's p1
//          to p3, applied by world.js with its level's share), 'talent' (the tree's talents, as they were)
//   max    its most levels; `free` the level it starts at
//   src    an active's skill: 'class' (the class's own) or 'spec' (the subclass's kit, as built)
//   ver    [first, last]: an upgraded main attack's damage at level 1 and at its top, as shares of the kit as calibrated
//          (each version a little harder than the last; what each adds most is its effect: the Kunai's pierce, its Marks)
//   over   what an upgrade changes on the skill (name, pierce, Marks...)
//   needEnl  an Enlightenment it waits on (X and C)
//   gate   its free level comes only with its tab's job (the 5th Job's skill, given at 200)
import { CONFIG } from '../config.js';
import { FIFTH } from './fifth.js';
import { SPEC_CLASS_SKILLS } from './classskills.js'; // (2.15.0) a subclass's own skills on the class's keys (SWAP_SLOTS)

export const TABS = [
  ['j1', '1st Job', 10],
  ['j2', '2nd Job', 30],
  ['j3', '3rd Job', 60],
  ['j4', '4th Job', 100],
  ['j5', '5th Job', 200],
];
export const TAB_LEVEL = Object.fromEntries(TABS.map(([id, , lv]) => [id, lv]));
/** Points: three a level, from 10 to 149 (420 in all), as MapleStory gives three a level. */
/**
 * (14 December, 20:06) Ko Ko: "can you keep the sp points seperate between the different job levels?" As MapleStory's:
 * each job's points come with the levels it is your newest job, and are spent only in its own tab. Each tab's levels give
 * enough to fill it by the next job (its most levels, at the most any subclass's tab costs): the 1st Job 6 a level from
 * 10 to 29, the 2nd 4 a level from 30 to 59 and 6 with the job, the 3rd 2 a level from 60 to 99, the 4th 2 a level from
 * 100 to 135. The 5th Job's skill comes with the job.
 */
export const TAB_SP = { j1: { from: 10, to: 29, per: 6, bonus: 0 }, j2: { from: 30, to: 59, per: 4, bonus: 9 }, j3: { from: 60, to: 99, per: 2, bonus: 0 }, j4: { from: 100, to: 135, per: 2, bonus: 0 } };
export const SP_FROM = 10, SP_TO = 135;
/**
 * The points a job's tab has had by `level`. (2.5.1) With `cost` (what this hero's tab takes to fill, world.js tabCost),
 * exactly that by the tab's last level, spread evenly over its levels (the job's `bonus` first): every point has a
 * place, and none is left over once every skill is at its top (Ko Ko: "must have 0 points left after leveling all
 * skills"; the tables gave the most any subclass's tab costs, so the others had 1 to 21 to spare). Never more than the
 * old table gave at any level. Without `cost`: the old table (only what a save from before remembers).
 */
export const tabPointsAt = (tab, level, cost) => {
  const T = TAB_SP[tab], L = Math.floor(level || 1);
  if (!T || L < T.from) return 0;
  const n = Math.min(L, T.to) - T.from + 1;
  if (cost == null) return T.per * n + T.bonus;
  const bonus = Math.min(T.bonus, cost);
  return bonus + Math.ceil(((cost - bonus) * n) / (T.to - T.from + 1)); // (rounded up: the first levels get theirs early)
};
/** Every tab's together (for the bar's note and the save). */
export const treePointsAt = (level) => Object.keys(TAB_SP).reduce((n, t) => n + tabPointsAt(t, level), 0);
/**
 * The tree keeps the game's balance where it was (14 December 2026). Before it, a hero had every skill at its top by
 * level 30; on the tree its points come three a level and skills fill job by job, and from level 140 the passives add
 * about a third. So a hero's damage is scaled by its level so that one who pressed auto-assign every level deals what
 * the hero of that level dealt before (every point still counts: one not spent is damage not dealt). Measured with
 * test/bench-dps.mjs, LEGACY=1 against the tree, the median class (no subclass yet) and the median subclass, an average
 * player (AVG=1). [level, scale], straight lines between.
 */
export const TREE_COMP = {
  // (14 Dec, 20:06) refit for each job's own points (more early: the 1st Job's six a level): to legacy below 30, to the
  // live 2.0.0 numbers from 40 on (bench-dps, four minutes), so a level's power is what went live
  base: [[1, 1], [5, 1.413], [9, 1.844], [15, 1.157], [20, 1.063], [25, 0.953], [30, 0.785], [40, 0.92], [75, 0.888], [200, 0.88]],
  spec: [[30, 1.1], [35, 1.09], [40, 0.94], [50, 0.804], [60, 0.794], [75, 0.973], [100, 0.867], [130, 0.77], [150, 0.76], [200, 0.76]],
};
export function treeComp(level, spec) {
  const T = TREE_COMP[spec ? 'spec' : 'base'], L = Math.max(1, Math.floor(level || 1));
  if (L <= T[0][0]) return T[0][1];
  for (let i = 1; i < T.length; i++) if (L <= T[i][0]) { const [a, x] = T[i - 1], [b, y] = T[i]; return x + ((y - x) * (L - a)) / (b - a); }
  return T[T.length - 1][1];
}
/** A skill level's share of what the skill does at its top, by the old rank curve (level 1 as rank 1, the top as rank 5). */
export const levelShare = (lv, max) => (lv <= 0 ? 0 : max <= 1 ? 1 : (1 + 1.14 * ((lv - 1) / (max - 1))) / 2.14);
/** The rank (1 to 5) a skill level stands for, for everything that reads ranks. */
export const levelRank = (lv, max) => (lv <= 0 ? 1 : max <= 1 ? CONFIG.MAX_RANK : 1 + (CONFIG.MAX_RANK - 1) * ((lv - 1) / (max - 1)));

const pc = (x) => `${Math.round(x * 1000) / 10}%`;
/** A stat passive: `per` of each named number a level (small numbers, as MapleStory's masteries). */
export const stat = (id, tab, name, max, per, text) => ({
  id, tab, kind: 'passive', name, max,
  apply: (m, f) => { const L = f * max; for (const [k, v] of Object.entries(per)) m[k] = (m[k] || 0) + v * L; },
  desc: (lv) => text(lv),
});

// ---- each class's 1st Job tab: its Q W E R and Z X C (the first three free at level 1), and two passives of its own
export const CLASS_PASSIVES = {
  warrior: [
    stat('wr_body', 'j1', 'Iron Body', 10, { hpPct: 0.01, dmgTaken: 0.005 }, (lv) => `${pc(0.01 * lv)} more health, and ${pc(0.005 * lv)} less from every blow.`),
    stat('wr_mastery', 'j1', 'Sword Mastery', 10, { adPct: 0.015 }, (lv) => `${pc(0.015 * lv)} more attack.`),
  ],
  archer: [
    stat('ar_feet', 'j1', 'Light Feet', 10, { msPct: 0.01, dmgTaken: 0.003 }, (lv) => `${pc(0.01 * lv)} faster on your feet, and ${pc(0.003 * lv)} less from every blow.`),
    stat('ar_mastery', 'j1', 'Bow Mastery', 10, { adPct: 0.015 }, (lv) => `${pc(0.015 * lv)} more attack.`),
  ],
  rogue: [
    stat('rg_nimble', 'j1', 'Nimble Body', 10, { msPct: 0.01, dmgTaken: 0.005 }, (lv) => `${pc(0.01 * lv)} faster on your feet, and ${pc(0.005 * lv)} less from every blow.`),
    stat('rg_mastery', 'j1', 'Dagger Mastery', 10, { crit: 0.5, adPct: 0.01 }, (lv) => `+${0.5 * lv}% crit chance and ${pc(0.01 * lv)} more attack: a thief's eye for the gap.`),
  ],
  mage: [
    stat('mg_well', 'j1', 'Deep Well', 10, { hpPct: 0.008, dmgTaken: 0.004 }, (lv) => `${pc(0.008 * lv)} more health, and ${pc(0.004 * lv)} less from every blow.`),
    stat('mg_mastery', 'j1', 'Spell Mastery', 10, { adPct: 0.015 }, (lv) => `${pc(0.015 * lv)} more spell power.`),
  ],
};
function classTree(cls) {
  const a = CLASS_ABILITIES[cls];
  if (!a) return null;
  const e = (slot, max, free = 0) => ({ id: `${cls}_${slot}`, tab: 'j1', kind: 'active', slot, src: 'class', max, free, name: (a[slot] && a[slot].name) || slot, icon: (a[slot] && a[slot].icon) || '' });
  return [e('q', 10, 1), e('z', 20, 1), e('e', 10, 1), e('x', 20), e('w', 10), e('c', 20), e('r', 10), ...CLASS_PASSIVES[cls].map((p) => ({ ...p, passive: true }))];
}

// ---- each subclass's 2nd to 4th Job tabs, from its kit: its main attack in three versions (I, II, III), its own W and E
// (2nd), the signatures (D F, then Z), X and C (3rd and 4th, with the Enlightenments), its own ultimate (4th), the three
// passives one a job, the tree's talents row by row, and a mastery (3rd) and an expertise (4th)
const UPGRADE = {
  // (Ko Ko: "After each job advancement the starglass kunai should be upgraded ... with improved effects")
  shadowdancer: [
    { over: {} },
    { over: { pierce: 2 }, more: 'Now it passes through the first enemy it strikes and on to one behind.' },
    { over: { pierce: 3, mark: 0.1 }, more: 'It passes through two enemies, and each it strikes is Marked: 10% more from you and your friends for a while.' },
  ],
};
/**
 * (2.110.1) Four paths fell two to three times as often as the rest from level 40 to 70 (an average hero in each region at its own level: 1.5 to 2.6 whole health bars lost a minute, where the others of their reach lose
 * 0.3 to 1), and three different tests in a row lost the Sharpshooter there. Each has something of its own that takes part of every blow, learnt with the 2nd Job. No more damage: only longer on their feet.
 */
export const GRIT = {
  sharpshooter: ['Dragon\'s Shelter', 0.28, 'Your dragon puts its wing between you and every blow'], corsair: ['Sea Legs', 0.28, 'You roll with every blow, as you would with a wave'],
  shadowdancer: ['Half a Shadow', 0.22, 'Part of every blow lands on your shadow'], soulstitcher: ['Stitched Shut', 0.2, 'Your threads close a wound as it opens'],
};
/**
 * (2.111.2) From the 4th Job, five who fight inside every blow's reach stay on their feet, once in a while, where they would have fallen. Past level 150 a boss's great blow takes nine tenths of anybody's health (sim/dance.js KILLING). Somebody at a
 * bow's length is caught by one in six of them, these by six in ten, and they fell two to five times as often as the rest (tools/downs.mjs, an average player: a Samurai 2.7 times a fight, the middle of the fifteen 0.5). Less damage from every
 * blow, a second wind after one, and health from every third Q were each tried and changed little: it is that one blow. The Berserker (his rage) and the Shadowdancer (her shades) had an answer to it already. No more damage.
 * The number is how often, in seconds.
 */
export const STAND_HP = 0.35;
export const STAND = {
  samurai: ['Still Water', 30, 'The water shakes, and is still again'], assassin: ['Not Tonight', 50, 'You have seen how this ends, and it is not like that'], bulwark: ['Old Oak', 40, 'You have been struck harder than this'],
  soulstitcher: ['One More Stitch', 60, 'You catch the thread before it runs out'], dawnwing: ['Morning Comes', 50, 'It always has'],
};
/** (2.15.0) The class keys a subclass may put a skill of its own on, learnt on the 2nd Job's tab. */
export const SWAP_SLOTS = ['z', 'x', 'c'];
function specTree(spec) {
  const S = SPEC_DEFS[spec];
  if (!S) return null;
  const own = (k) => S.kit && S.kit[k] && (!CLASS_ABILITIES[S.cls][k] || CLASS_ABILITIES[S.cls][k].name !== S.kit[k].name);
  const qName = (S.kit && S.kit.q && S.kit.q.name) || CLASS_ABILITIES[S.cls].q.name;
  const up = UPGRADE[spec] || [{}, {}, {}];
  const ver = (n, tab, max, range) => ({ id: `${spec}_q${n}`, tab, kind: 'active', slot: 'q', src: 'spec', max, name: `${qName} ${['I', 'II', 'III'][n - 1]}`, ver: range,
    over: { ...(up[n - 1].over || {}), name: `${qName} ${['I', 'II', 'III'][n - 1]}` }, more: up[n - 1].more || (n > 1 ? `Version ${['I', 'II', 'III'][n - 1]}: it hits harder than the last.` : '') });
  const act = (slot, tab, max, extra = {}) => ({ id: `${spec}_${slot}`, tab, kind: 'active', slot, src: 'spec', max, name: (S.kit && S.kit[slot] && S.kit[slot].name) || '', icon: (S.kit && S.kit[slot] && S.kit[slot].icon) || '', ...extra });
  const tal = (row) => (S.talents || []).filter((t) => t.row === row).map((t) => ({ id: t.id, tab: row === 'minor' ? 'j2' : row === 'major' ? 'j3' : 'j4', kind: 'talent' }));
  return [
    ver(1, 'j2', 20, [0.8, 0.92]),
    ...(own('w') ? [act('w', 'j2', 10)] : []),
    ...(own('e') ? [act('e', 'j2', 10)] : []),
    ...(own('r') ? [act('r', 'j2', 20)] : []), // (its own ultimate comes with it, as it always did: a form is what a subclass is)
    // (2.15.0) Ko Ko: "the skills should only change when the relevant next job skill is upgraded (at least 1 skill point),
    // not when job advanced just like maple". The subclass's own skills on the class's keys (Rend for Lunge, Whirl of
    // Blades for Pickpocket) were swapped in at the advancement with no entry to learn them by: they are learnt here
    // now, and the class's skill stays on the key until one point is in them (World.applyTree)
    ...SWAP_SLOTS.filter((k) => { const o = SPEC_CLASS_SKILLS[spec] && SPEC_CLASS_SKILLS[spec][k]; return o && (!CLASS_ABILITIES[S.cls][k] || CLASS_ABILITIES[S.cls][k].name !== o.name); })
      .map((k) => ({ id: `${spec}_${k}`, tab: 'j2', kind: 'active', slot: k, src: 'spec', max: 1, /* one point learns it, at its full strength (the table's j2 bonus grew by three for them) */ name: SPEC_CLASS_SKILLS[spec][k].name, icon: SPEC_CLASS_SKILLS[spec][k].icon || (CLASS_ABILITIES[S.cls][k] || {}).icon || '' })),
    act('b1', 'j2', 20), act('b2', 'j2', 20),
    { id: 'p1', tab: 'j2', kind: 'rule', max: 10 },
    ...(GRIT[spec] ? [{ ...stat(`${spec}_grit`, 'j2', GRIT[spec][0], 1, { dmgTaken: GRIT[spec][1] }, () => `${GRIT[spec][2]}: ${pc(GRIT[spec][1])} less damage taken.`), passive: true, icon: 'hs_guard', free: 1, gate: true }] : []), // (comes with the job, for no point)
    ...(STAND[spec] ? [{ ...stat(`${spec}_stand`, 'j4', STAND[spec][0], 1, { stand: STAND[spec][1] }, () => `${STAND[spec][2]}. A blow that would knock you out leaves you ${pc(STAND_HP)} of your health instead, once in ${STAND[spec][1]} seconds.`), passive: true, icon: 'md_second_wind', free: 1, gate: true }] : []), // (2.111.2)
    ...tal('minor'),
    { ...ver(2, 'j3', 20, [0.92, 1]), book: true },
    act('b3', 'j3', 10, { book: true }), act('en1', 'j3', 20, { needEnl: 1, book: true }), // (2.5.2) book: a Mastery Book raises its top
    { id: 'p2', tab: 'j3', kind: 'rule', max: 10 },
    { ...stat(`${spec}_mastery`, 'j3', `${S.name} Mastery`, 10, { bookPct: 0.01 }, (lv) => `Every hit you deal is ${pc(0.01 * lv)} harder.`), passive: true },
    ...tal('major'),
    { ...ver(3, 'j4', 30, [1, 1.08]), book: true },
    act('en2', 'j4', 20, { needEnl: 2, book: true }),
    { id: 'p3', tab: 'j4', kind: 'rule', max: 10 },
    { ...stat(`${spec}_expert`, 'j4', `${S.name} Expert`, 10, { critMult: 0.02 }, (lv) => `Your critical hits deal a further ${pc(0.02 * lv)} damage.`), passive: true },
    ...tal('capstone'),
    // the 5th Job (level 200): one skill, given with the job (as MapleStory's), on 3 (sim/fifth.js)
    ...(FIFTH[spec] ? [{ id: `${spec}_fifth`, tab: 'j5', kind: 'active', slot: 'fifth', src: 'spec', max: 1, free: 1, gate: true, name: FIFTH[spec].name, icon: FIFTH[spec].icon }] : []),
  ];
}
let CLASS_ABILITIES = {}, SPEC_DEFS = {};
const cache = new Map();
/** Hand the tree the classes and subclasses (world.js does, once: they live in modules that import this one's users). */
export function treeData(classes, specs) {
  CLASS_ABILITIES = Object.fromEntries(Object.entries(classes).map(([k, c]) => [k, c.abilities]));
  SPEC_DEFS = specs;
  cache.clear();
}
/** A class opened later (sim/menderopen.js). */
export function treeClass(cls, abilities) { CLASS_ABILITIES[cls] = abilities; cache.clear(); }
/** This hero's tree: the class's 1st Job tab, and its subclass's from the 2nd. */
export const treeFor = (cls, spec) => {
  const id = `${cls}|${spec || ''}`;
  if (!cache.has(id)) {
    const base = classTree(cls);
    cache.set(id, base ? [...base, ...(spec ? specTree(spec) || [] : [])] : null);
  }
  return cache.get(id);
};
export const TREE_V = 2; // (2: each job's points its own; a hero who spent past a tab's own gets that tab's points back)
