// (level 200) Where the endgame sits on the climb from 100 to 200: the Deep, then Caelum, then Lacuna, in the order the
// story goes (Act III, the Granted, Chapter 2). Every one of these places was level 100, so a hero past it fought
// enemies far below them and earned almost nothing (about 3,000 kills a level at 150). This is the first pass of stage
// 2 of docs/design/level200-build.md: the places that exist, at the levels a hero comes to them. New regions above 100
// come after it.
//
//   The Deep        Depths VI to X at 100, 110, 120, 130, 140 (each Primordial in its room, one above its Depth: 104 to 144)
//   Caelum          the Sky Road 145, the Court of Answers 152, the Hall of Wants 159, the Zenith 166
//   Lacuna          Act I 170 to 180, Act II 182 to 188, Act III 190 to 194, Act IV 196 to 200; the three Beyond bosses
//                   182, 191, 200
//   The Boss Hall   (sim/bosshall.js) daily 100, 125, 150, 175; weekly 160, 190
//
// A quest that sends a hero to one of these places opens two levels below it. Ember (the Deep's own measure) follows
// the level so a hero meets each Depth's need as they reach it (world.js ember: 15 at 100, 3.5 a level).
import { MAPS } from './maps.js';
import { QUESTS } from './story.js';
import { DEEP, CAELUM } from './endgame.js';
import { LACUNA_POWER } from './maps.js';
import { expToNext, enemyScale } from './defs.js';
import { dExp } from './dmath.js';

export const LEVELS_200 = {
  deep6: 100, deep7: 110, deep8: 120, deep9: 130, deep10: 140,
  skyroad: 145, answers: 152, wants: 159, zenith: 166,
  glade: 170, sunmere: 170, brightwater: 170, cairnfold: 172, watchtower: 176, tear: 180,
  palekeep: 182, archive: 186, throne: 188, ashden: 182,
  seam: 190, lastmoment: 194, ashcourt: 191,
  loosening: 196, holding: 200, brokencircle: 200,
  // and each of their boss rooms at its map's level (below)
};
/** Ember a hero has from their level (the Deep's need is met on arrival: VI 15 at 100 ... X 155 at 140). */
export const EMBER_BY_LEVEL = { at100: 15, per: 3.5 };

for (const [id, lv] of Object.entries(LEVELS_200)) {
  const M = MAPS[id];
  if (!M) continue;
  M.level = lv;
  // each map spans the levels up to the next one's (a Depth 8, Caelum's maps 6, Lacuna's 3), so the hero always has
  // enemies at their level while the next quest waits (the story bot trained ten levels at Depth VI's 100 to 103)
  if (!M.bossOnly && !M.safe) M.levelSpan = M.deep ? 8 : CAELUM.maps[id] ? 6 : 3;
}
// a boss's room is at its map's level, as every lair is (its boss one above the map's top: VI's Cinder at 104)
for (const id of Object.keys(MAPS)) {
  const M = MAPS[id], P = M.lairOf && LEVELS_200[M.lairOf] != null && MAPS[M.lairOf];
  if (!P) continue;
  M.level = P.level; M.levelSpan = 3; LEVELS_200[id] = P.level; // its boss at the map's level and four
}
// quests sent to these places open two levels below them
for (const q of Object.values(QUESTS)) {
  const g = q.goal || {};
  const where = g.map || g.reach || (g.boss && Object.keys(MAPS).find((m) => MAPS[m].boss === g.boss));
  if (where && LEVELS_200[where] != null) {
    // a boss's quest opens four below the boss (its room's level and span, and one), a place's two below the place
    const M = MAPS[where], at = g.boss && !g.map && !g.reach ? M.level + (M.levelSpan || 0) + 1 - 4 : LEVELS_200[where] - 2;
    q.level = Math.max(q.level || 1, at);
  }
  else if (!where && g.enemy && (q.level || 1) >= 100) {
    // a hunt anywhere: the first placed map its quarry lives on
    const at = Object.keys(LEVELS_200).filter((m) => MAPS[m] && MAPS[m].roster && MAPS[m].roster[g.enemy]).map((m) => LEVELS_200[m]);
    if (at.length) q.level = Math.max(q.level || 1, Math.min(...at) - 2);
  }
}

/**
 * Each area's enemies against the level they are now at: their level does the climbing, so a Depth or a Caelum map no
 * longer multiplies on top of the one before (they were 1.5 to 6.5 and 6.5 to 10 times, for heroes whose power came
 * from rebirths). hp and dmg on top of tier V; exp what a kill pays. Set with the farming bot (heroes at the area's
 * level in the gear they would have by then): about 15 to 25 kills a minute, no hero down, and a level in about 15
 * minutes at 100 rising to about 45 at 200 (docs/design/level200-build.md, Ko Ko's 50 hours).
 */
export const AREA_TUNE = {
  deep: { hp: [1.2, 1.3, 1.45, 1.6, 1.8], dmg: [1.2, 1.6, 2.2, 3.2, 4.5], exp: 1 }, // Depths VI to X
  caelum: { hp: 3, dmg: 5, exp: 2 },
  lacuna: { hp: 1.6, dmg: 15, exp: 5 },
};
for (const D of Object.values(DEEP.depths)) Object.assign(D, { hp: AREA_TUNE.deep.hp[D.n - 6], dmg: AREA_TUNE.deep.dmg[D.n - 6], exp: AREA_TUNE.deep.exp });
for (const C of Object.values(CAELUM.maps)) Object.assign(C, { hp: AREA_TUNE.caelum.hp, dmg: AREA_TUNE.caelum.dmg, exp: AREA_TUNE.caelum.exp });
CAELUM.hard = { hp: 1, dmg: 1 }; CAELUM.tone = 1; CAELUM.toneDmg = 1;
LACUNA_POWER.hp = AREA_TUNE.lacuna.hp; LACUNA_POWER.dmg = AREA_TUNE.lacuna.dmg;

/**
 * What a kill pays on a placed map, against what the same enemy paid at 100. The level needed climbs much faster than
 * an enemy's worth (expToNext about 23 times from 100 to 200, an enemy's EXP about 3.8), so this makes up all but a
 * gentle rise: kills a level grow threefold from 100 to 200 (about 700 to 2,100; 50 hours at 35 to 40 kills a minute,
 * before quests and bosses). KILLS100 is the measured kills a level at 100 with this at 1, so the factor puts it at 700.
 */
export const CLIMB = { target100: 650, rise: 2, kills100: 127 };
const X100 = expToNext(100), E100 = enemyScale(100).exp;
export function climbExp(level) {
  const L = Math.max(100, Math.min(200, level || 100));
  const need = expToNext(L) / X100, worth = enemyScale(L).exp / E100, rise = 1 + CLIMB.rise * (L - 100) / 100;
  // measured: with one power of rise the kills a level stayed flat (an enemy's worth rises a little faster than its EXP
  // scale: elites, its level within the map), so the rise is taken twice
  return (CLIMB.kills100 / CLIMB.target100) * need / worth / (rise * rise); // bend 2
}
/** Animus (Caelum's ask) a hero has from their level: a quarter at the Sky Road (145) up to all of it at the Zenith (166). */
export const animusByLevel = (level) => (level >= LEVELS_200.skyroad ? Math.min(1, 0.25 + (0.75 * (level - LEVELS_200.skyroad)) / (LEVELS_200.zenith - LEVELS_200.skyroad)) : 0);
/** Is this a map placed on the climb (its enemies at its own level, not tier V's 100)? */
export const placed = (id) => LEVELS_200[id] != null;
/** An area's own pay on top (Lacuna's people are worth less each than the Deep's). */
export const areaExp = (id) => (MAPS[id] && MAPS[id].power ? AREA_TUNE.lacuna.exp : 1);

/**
 * The hero expected at each level on the climb, by Combat Power (median of the four classes, Hyper Stats spent): Ancient
 * at 100, Immortals gathering from the daily bosses through the 140s, Immortal +10 by 190 (an Eternal or two is extra).
 * Measured (cpat runs): 100 Ancient 1.7e5, 140 Immortal 7.7e5, 160 +5 3.7e6, 175 +8 7.6e6, 200 +10 1.6e7.
 * A smooth line through them, a little under the middle, so an average player is not behind it.
 */
const LN93 = 4.532599493153256; // ln 93
export const heroCp = (level) => 170000 * dExp((LN93 * (Math.max(100, Math.min(200, level)) - 100)) / 100);
/**
 * Each placed boss's health on top of its level and area (fitted by tools: test/boss-cp.mjs then /tmp/work/bossfit.mjs):
 * a boss asks about 0.6 of the Combat Power expected at its level, so the hero who has kept up beats it in about a minute.
 */
export const BOSS_FIT = {"cinder":6.1,"undertow":5.3,"rootmother":5.2,"choir":5.9,"stillness":5.1,"ianitor":0.061,"arbiter":0.058,"desiderium":0.054,"fiat":0.05,"vesper":17,"cairnlord":20,"circlekeeper":14,"ashmother":13,"ondra":13,"lookback":13,"seneschal":12,"regent":10,"clockless":14,"threadbearer":9.6,"orison":13,"weight":9.5};

/** A boss's damage on the climb: its level's, times this for its area (the area's own, set for its people, is taken off). */
export const BOSS_DMG = { deep: 0.45, caelum: 0.33, lacuna: 0.45 }; // Caelum: the Granted live on the maps people train on
export function bossDmgFix(id) {
  const M = MAPS[id];
  if (!M) return 1;
  if (M.power) return BOSS_DMG.lacuna / AREA_TUNE.lacuna.dmg;
  if (CAELUM.maps[id]) return BOSS_DMG.caelum / AREA_TUNE.caelum.dmg;
  const D = Object.values(DEEP.depths).find((d) => d.map === id || (MAPS[id].lairOf && MAPS[id].lairOf === d.map));
  return D ? BOSS_DMG.deep / D.dmg : 1;
}
