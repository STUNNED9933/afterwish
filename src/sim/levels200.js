// (level 200) Where everything past The Unmade sits on the climb from 100 to 200.
//
// (2.17.0) Ko Ko, 22 December 2026: "having more content before caelum would be good, pushing back the unlock
// conditions. perhaps lacuna can come before caelum and the story can work around it." So Lacuna is the last stretch of
// the climb and Caelum is what waits at its end:
//
//   100 to 160      the Far Lands (farlands.js): eight regions, two or three for each twenty levels, any of them
//   The Deep        Depths VI to X at 160, 164, 168, 172, 176 (each Primordial in its room, four above its Depth)
//   Lacuna          Act I 176 to 183, Act II 183 to 189, Act III 189 to 194, Act IV 195 to 200: its people as strong as
//                   their level, for the gear a hero has by then (no Eternals asked: it was all 200, its acts asking
//                   up to 5.5 times the strength of a hero at 200, behind Caelum's Eternal gear)
//   Caelum          the endgame: all four maps at 200, each a little stronger than the last (CAELUM_STEP), every
//                   Granted within reach of Immortal +10 (it was 180, 185, 190, 195: four maps for the slowest twenty
//                   levels of the climb, while Lacuna's eight sat behind them)
//   The Boss Hall   (sim/bosshall.js) daily 100, 125, 150, 175; weekly 160, 190
//
// Before (14 December): "Lacuna is to be content for level 200 and up", after Caelum. The Far Lands widened the road to
// 160 as he asked then, "no fixed 1 route to reach level 200, but once they hit the arcane river the main stories start
// to become almost the same": that is the Deep, and now Lacuna after it.
// A quest that sends a hero to one of these places opens two levels below it. Resonance (sigils.js) is what the Deep
// and Caelum ask.
import { MAPS } from './maps.js';
import { QUESTS, SIGNS } from './story.js';
import { DEEP, CAELUM } from './endgame.js';
import { LACUNA_POWER } from './maps.js';
import { expToNext, enemyScale } from './defs.js';
import { dExp } from './dmath.js';
import { FAR_IDS, farLevels } from './farlands.js';

export const LEVELS_200 = {
  deep6: 160, deep7: 164, deep8: 168, deep9: 172, deep10: 176,
  // Lacuna, Act I
  glade: 176, sunmere: 176, brightwater: 177, cairnfold: 179, tear: 180, watchtower: 181,
  // Act II (and the first unwritten contract)
  palekeep: 183, ashden: 184, archive: 186, throne: 188,
  // Act III
  seam: 189, ashcourt: 190, lastmoment: 193,
  // Act IV
  loosening: 195, holding: 199, brokencircle: 199,
  // Caelum, at the top
  skyroad: 200, answers: 200, wants: 200, zenith: 200,
  // and the Far Lands' (below), and each boss room at its map's level
};
for (const rid of FAR_IDS) for (const m of farLevels(rid)) LEVELS_200[m.id] = m.level;
/** Lacuna's acts (the journal, the Loom's drops): which act a map belongs to. */
export const LACUNA_ACT = {
  glade: 1, sunmere: 1, brightwater: 1, cairnfold: 1, watchtower: 1, tear: 1,
  palekeep: 2, archive: 2, throne: 2, ashden: 2,
  seam: 3, lastmoment: 3, ashcourt: 3,
  loosening: 4, holding: 4, brokencircle: 4,
};
/** How far each Lacuna hunting map's people rise above its level (to the next map's, so there is always a fight at
 *  the hero's level while the next quest waits). */
export const LACUNA_SPAN = { glade: 2, brightwater: 2, cairnfold: 2, watchtower: 2, palekeep: 3, archive: 3, seam: 5, loosening: 5 };
/** (2.17.0) An act asks nothing on top of its level now (it was health 1, 1.8, 3, 5; damage 1, 1.3, 1.7, 2.2; and a
 *  boss's ask 1, 1.8, 3.2, 5.5 times the hero at 200: Eternals by Act IV). Kept as a table so a tool can still read it. */
export const ACT_POWER = { hp: [1, 1, 1, 1], dmg: [1, 1, 1, 1], ask: [1, 1, 1, 1] };
/** (2.17.0) Caelum's four maps are all level 200: each one's people a little stronger than the last (health, damage),
 *  and what its Granted asks (times 0.6 of the hero expected at 200). The Sky Road is a hero fresh from Lacuna's. */
export const CAELUM_STEP = { skyroad: { hp: 0.85, dmg: 0.9, ask: 1 }, answers: { hp: 1, dmg: 1, ask: 1.1 }, wants: { hp: 1.2, dmg: 1.1, ask: 1.25 }, zenith: { hp: 1.45, dmg: 1.2, ask: 1.4 } };
/** (2.17.0) Where Caelum stood before (180 to 195), for the one thing that still reads it: the Sigils' head start for a
 *  hero from before them (sigils.js sigilHeadStart), so nobody converted now gets less than they would have then. */
export const CAELUM_WAS = { skyroad: 180, zenith: 195 };
/** Ember a hero has from their level: the Deep's need met on arrival (VI 15 at 160 ... X 155 at 176). */
export const EMBER_BY_LEVEL = { from: 160, base: 15, per: 8.75 };

for (const [id, lv] of Object.entries(LEVELS_200)) {
  const M = MAPS[id];
  if (!M) continue;
  M.level = lv;
  // each map spans the levels up to the next one's, so the hero always has enemies at their level while the next
  // quest waits (the story bot trained ten levels at a Depth spanning three); Lacuna's by LACUNA_SPAN; Caelum is all 200
  if (!M.bossOnly && !M.safe) M.levelSpan = LACUNA_SPAN[id] != null ? LACUNA_SPAN[id] : CAELUM.maps[id] || LACUNA_ACT[id] ? 0 : 4;
  // (2.17.0) Thessaly's unwritten contracts opened by Beyond level (50, 75, 100): now by their room's level
  if (M.beyond) M.beyond = Math.max(0, lv - 100);
}
// a boss's room is at its map's level, as every lair is (its boss four above the map's level)
for (const id of Object.keys(MAPS)) {
  const M = MAPS[id], P = M.lairOf && LEVELS_200[M.lairOf] != null && MAPS[M.lairOf];
  if (!P) continue;
  const top = M.caelum ? 0 : 3; // (28 Dec) (the Granted stay at the level they were on their roads) // (2.17.0) Lacuna's too (they were at the map's level while every map there was 200)
  M.level = P.level; M.levelSpan = top; LEVELS_200[id] = P.level;
  if (LACUNA_ACT[M.lairOf]) LACUNA_ACT[id] = LACUNA_ACT[M.lairOf];
  // (28 Dec) a Granted's room is as much Caelum as its road: what the road asks and how strong it is, by the room's own name too (not listed: CAELUM.ids and Object.values(CAELUM.maps) are still the four roads)
  if (CAELUM.maps[M.lairOf]) { Object.defineProperty(CAELUM.maps, id, { value: CAELUM.maps[M.lairOf], enumerable: false }); CAELUM_STEP[id] = CAELUM_STEP[M.lairOf]; }
}
// quests sent to these places open two levels below them (the Far Lands' have their own levels)
for (const q of Object.values(QUESTS)) {
  if (q.far || q.hallPre) continue; // (2.14.0) a Boss Hall boss's road has its levels set by hand (hallquests.js)
  const g = q.goal || {};
  const where = g.map || g.reach || (g.boss && Object.keys(MAPS).find((m) => MAPS[m].boss === g.boss));
  if (where && LEVELS_200[where] != null) {
    // a boss's quest opens four below the boss (its room's level and span, and one), a place's two below the place
    const M = MAPS[where], at = g.boss && !g.map && !g.reach ? M.level + (M.levelSpan || 0) + 1 - 4 : LEVELS_200[where] - 2;
    q.level = Math.min(200, Math.max(q.level || 1, at));
  }
  else if (!where && g.enemy && (q.level || 1) >= 100) {
    // a hunt anywhere: the first placed map its quarry lives on
    const at = Object.keys(LEVELS_200).filter((m) => MAPS[m] && MAPS[m].roster && MAPS[m].roster[g.enemy]).map((m) => LEVELS_200[m]);
    if (at.length) q.level = Math.min(200, Math.max(q.level || 1, Math.min(...at) - 2));
  }
}

// the Deep's first step (the sealed door under Haven) opens with the Deep
if (QUESTS.deep1) QUESTS.deep1.level = Math.max(QUESTS.deep1.level || 1, LEVELS_200.deep6 - 2);
// (2.17.0) Caelum's quests open with its gate, two below its maps (gates.js): the last stretch to 200 is made up there
for (const id of ['sky1', 'sky2', 'sky3', 'sky4']) if (QUESTS[id]) QUESTS[id].level = LEVELS_200.skyroad - 2;
// (2.17.0) a Lacuna quest is never below the way in (talks, errands in Sunmere and side stories have no place of their
// own to take a level from); one that follows another is never below it, so the journal's order is the story's
const inLacuna = (id, q) => !!q && (q.ch2 || /^l\d?_/.test(id)); // its story, and its side stories (Tam and Elsie, the Silver Sash, Thessaly's contracts...)
for (const [id, q] of Object.entries(QUESTS)) if (inLacuna(id, q)) q.level = Math.max(q.level || 1, LEVELS_200.glade - 2);
for (let pass = 0; pass < 40; pass++) {
  let moved = false;
  for (const [id, q] of Object.entries(QUESTS)) {
    const a = inLacuna(id, q) && q.after && QUESTS[q.after];
    if (a && inLacuna(q.after, a) && (q.level || 1) < (a.level || 1)) { q.level = a.level; moved = true; }
  }
  if (!moved) break;
}
// (2.77.2) signs spread over several maps: from two below the highest of them, as one place is (Sorrel's Notebook sent a 177 to 181)
for (const q of Object.values(QUESTS)) for (const s of (q.goal && !q.far && !q.hallPre && q.goal.signs) || []) { const m = SIGNS[s] && SIGNS[s].map; if (m && LEVELS_200[m] != null) q.level = Math.min(200, Math.max(q.level || 1, LEVELS_200[m] - 2)); }
// (2.77.2) and so is every other quest that follows one: Unwish was marked 100 and waits for a door at 158, and The Other
// Lives 170 behind the last Primordial at 176, so the journal promised them long before they could be had
for (let pass = 0; pass < 40; pass++) {
  let moved = false;
  for (const q of Object.values(QUESTS)) {
    const a = q.after && !q.far && QUESTS[q.after];
    if (a && !a.repeat && (q.level || 1) < (a.level || 1)) { if (q.raised == null) q.raised = q.level || 1; q.level = a.level; moved = true; } // (raised: a hero who has done what came before it is never told to wait: world.js questOpen)
  }
  if (!moved) break;
}

/**
 * Each area's enemies against the level they are now at: their level does the climbing, so a Depth or a Caelum map no
 * longer multiplies on top of the one before (they were 1.5 to 6.5 and 6.5 to 10 times, for heroes whose power came
 * from rebirths). hp and dmg on top of tier V; exp what a kill pays. Set with the farming bot (heroes at the area's
 * level in the gear they would have by then): about 15 to 25 kills a minute, no hero down, and a level in about 15
 * minutes at 100 rising to about 45 at 200 (docs/design/level200-build.md, Ko Ko's 50 hours).
 */
export const AREA_TUNE = {
  // (2.6.0) Ko Ko: "make sure the game progression is not too painfully slow": with the bot in the gear of each stage
  // (Ancient from 140, Immortal from 180), the Deep had heroes down twice a run and Caelum took them to 0% health, at
  // 60 to 145 minutes a level. Softer now (deep dmg was 3.5 to 5; caelum hp and dmg were 5), and the bar follows (PACE_FIT).
  deep: { hp: [2.4, 2.4, 2.4, 2.4, 2.4], dmg: [2.8, 3.0, 3.2, 3.4, 3.6], exp: 2 }, // Depths VI to X (160 to 180)
  caelum: { hp: 3.4, dmg: 3.2, exp: 0.9 }, // 180 to 200
  // (2.17.0) Lacuna is the climb from 176 to 200 now, for heroes in the gear of those levels: its people hit a fifth
  // softer (dmg was 15: the farming bot fell in every run in the glade, against none to three in eight in the Deep and Caelum)
  lacuna: { hp: 1.6, dmg: 12, exp: 5 },
  // the Far Lands, 100 to 160: their people's damage and pay rise with their level (the hero's gear climbs fast there:
  // Immortals and upgrades); at a map's level L, times (1 + (L - 100) * rise)
  far: { hp: 1.2, hpRise: 0.05, dmg: 2.2, dmgRise: 0.07, exp: 2.1, expRise: 0.03 }, // (2.6.0) exp was 1.7: the wall at 100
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
/** Animus (Caelum's ask) a hero had from their level before the Sigils: a quarter at the Sky Road's old level (180) up
 *  to all of it at the Zenith's (195). Only the Sigils' head start reads it (CAELUM_WAS). */
export const animusByLevel = (level) => (level >= CAELUM_WAS.skyroad ? Math.min(1, 0.25 + (0.75 * (level - CAELUM_WAS.skyroad)) / (CAELUM_WAS.zenith - CAELUM_WAS.skyroad)) : 0);
/**
 * (2.17.1) The measure Nightmare's Eternal Essence and its Board are counted in: the health of the Zenith's Granted as
 * it stood up to 2.16.7 (level 200, Caelum's 3.4, fitted 0.18). It followed Fiat itself, and Fiat was refitted twice
 * (2.16.8: 2.5 times the health, so it could be fought without Eternal gear; 2.17.0: level 201 and the Zenith's step),
 * which quietly made every Essence cost 2.2 times the damage and every old record on the Board worth more than a new
 * one. A measure does not move when the boss it was named for does.
 */
export const ZENITH_UNIT = { level: 200, area: 3.4, fit: 0.18 };
/** Is this a map placed on the climb (its enemies at its own level, not tier V's 100)? */
export const placed = (id) => LEVELS_200[id] != null;
/** An area's own pay on top (Lacuna's people are worth less each than the Deep's). */
/**
 * (2.51.1) How hard an ordinary enemy of the Far Lands hits, against what its level alone would make of it. Damage grows with every level and gear in steps, and in between
 * the steps the lands had run away from the heroes in them: a typical Samurai lost 3% of their health to an ordinary blow up to level 100, 18% at 119, 28 to 44% at 139 (one
 * vault golem 72%), and 17% again at 144 with the next gear on. An average player in melee died every forty seconds at 139, a ranged one never. Measured with
 * tools/threat.mjs; now 6 to 12% on ordinary blows, up to about a third for a heavy one that is told. test/farlands.test.mjs holds it there.
 */
const BITE = [[105, 1], [119, 0.6], [129, 0.6], [139.5, 0.36], [140, 0.66], [149.5, 0.5], [150, 0.68], [160, 0.5]];
export function farBite(level) {
  if (level <= BITE[0][0]) return 1;
  for (let i = 1; i < BITE.length; i++) { const [b, y] = BITE[i], [a, x] = BITE[i - 1]; if (level <= b) return x + ((y - x) * (level - a)) / (b - a); }
  return BITE[BITE.length - 1][1];
}
export const areaExp = (id) => (MAPS[id] && MAPS[id].power ? AREA_TUNE.lacuna.exp : MAPS[id] && MAPS[id].far ? AREA_TUNE.far.exp * (1 + (MAPS[id].level - 100) * AREA_TUNE.far.expRise) : 1);
/**
 * (2.113.0) What an ordinary enemy's blow takes, map by map, from 160 up. Measured on a hero of the map's level in the gear people have by then (tools/blowshare.mjs): from 100 to 155 a blow was 10 to 20% of their health, in the Deep 2 to 8%,
 * where Lacuna begins 19 to 41% (the farming bot fell there every other minute), and in Caelum, the highest place there is, 2 to 7%. These bring them to one line, about 12 to 16%. Bosses keep their own numbers (BOSS_DMG).
 */
export const FIELD_DMG = { deep6: 2.4, deep7: 3, deep8: 1.4, deep9: 2.6, deep10: 1.3, glade: 0.5, brightwater: 0.52, cairnfold: 0.52, watchtower: 1.1, palekeep: 0.7, archive: 0.7, skyroad: 4, answers: 3.4, wants: 3, zenith: 2.8 };
/** An area's own strength on top of its level, for every enemy there: the Far Lands' (AREA_TUNE.far) and Lacuna's acts. */
export function climbPower(id) {
  const M = MAPS[id];
  if (!M) return { hp: 1, dmg: 1 };
  if (M.far && M.bossOnly) return { hp: 1, dmg: 1 }; // a Far Lands boss's room: the boss is set by its own numbers (BOSS_DMG.far, its hp)
  if (M.far) { const F = AREA_TUNE.far, k = M.level - 100; return { hp: F.hp * (1 + k * F.hpRise), dmg: F.dmg * (1 + k * F.dmgRise) }; }
  if (CAELUM_STEP[id]) return { hp: CAELUM_STEP[id].hp, dmg: CAELUM_STEP[id].dmg }; // (2.17.0)
  const a = LACUNA_ACT[id];
  return a ? { hp: ACT_POWER.hp[a - 1], dmg: ACT_POWER.dmg[a - 1] } : { hp: 1, dmg: 1 };
}

/**
 * The hero expected at each level on the climb, by Combat Power (median of the four classes, Hyper Stats spent): Ancient
 * at 100, Immortals gathering from the daily bosses through the 140s, Immortal +10 by 190 (an Eternal or two is extra).
 * Measured (cpat runs): 100 Ancient 1.7e5, 140 Immortal 7.7e5, 160 +5 3.7e6, 175 +8 7.6e6, 200 +10 1.6e7.
 * A smooth line through them, a little under the middle, so an average player is not behind it.
 */
/**
 * (gear rework, 14 December 2026) The same expected hero, measured again (/tmp/work/gearcal2: the PLAN gear in the new
 * model, which hits a boss as hard as the old one did): 100 1.4e5, 120 3.2e5, 140 6.1e5, 160 1.7e6, 180 2.8e6, 200 4.5e6.
 * Combat Power reads lower than before for the same damage (no more attack speed, crit and haste piling up), so the
 * line comes down with it; each boss's health stays as it was (BOSS_FIT), as the damage it meets is the same.
 * Was: 170000 * 93^((level - 100) / 100).
 */
export const HERO_CP_100 = 141000, HERO_CP_LN = 3.4704; // ln 32.2: from 100 to 200
export const heroCpOld = (level) => 170000 * dExp((4.532599493153256 * (Math.max(100, Math.min(200, level)) - 100)) / 100);
export const heroCp = (level) => HERO_CP_100 * dExp((HERO_CP_LN * (Math.max(100, Math.min(200, level)) - 100)) / 100);
/** What a boss on the climb asks (Combat Power): about 0.6 of the hero expected at its level; in Lacuna, of the hero at
 *  200 times its act's ask (Immortal +10 for Act I, Eternals by Act IV). The boss table is fitted to it (bossfit). */
export function climbAsk(mapId, level) {
  const a = LACUNA_ACT[mapId];
  return 0.6 * heroCp(level) * (CAELUM_STEP[mapId] ? CAELUM_STEP[mapId].ask : a ? ACT_POWER.ask[a - 1] : 1);
}
/**
 * Each placed boss's health on top of its level and area (fitted by tools: test/boss-cp.mjs then /tmp/work/bossfit.mjs):
 * a boss asks about 0.6 of the Combat Power expected at its level, so the hero who has kept up beats it in about a minute.
 */
// (gear rework) times (1 - D x 0.9) / (1 - D) for the boss's Defence D: the expected hero now brings 10% Ignore Defence
// (a set's four pieces), which the old one didn't, so each boss keeps the length of fight it had for that hero (1.07 on
// the Far Lands, 1.3 to 1.9 in the Deep, Caelum and Lacuna, where Defence is highest). Was: {"cinder":5.9,"undertow":5.7,"rootmother":5.7,"choir":7.1,"stillness":7.2,"ianitor":0.083,"arbiter":0.09,"desiderium":0.1,"fiat":0.097,"vesper":31,"cairnlord":45,"circlekeeper":26,"ashmother":31,"ondra":39,"lookback":46,"seneschal":28,"regent":20,"clockless":38,"threadbearer":25,"orison":48,"weight":34,"far_lampcalls":32,"far_heartwood":28,"far_namecaller":35,"far_stareater":34,"far_otherself":42,"far_aurel":36,"far_stairwarden":45,"far_oldwant":42}
// (2.68.0) Vesper 70, was 56.4 (84 in 2.68.0: four minutes and five falls for a Sharpshooter of her level): a Berserker as strong as she asks for had her down in 20 to 30 s (test/vesper.test.mjs, now in the world as players have it).
export const BOSS_FIT = {"cinder":7.8,"undertow":7.7,"rootmother":7.9,"choir":10,"stillness":11,"ianitor":0.515,"arbiter":0.392,"desiderium":0.32,"fiat":0.27,"vesper":70,"cairnlord":31.8,"circlekeeper":28.9,"ashmother":22.1,"ondra":21.8,"lookback":12.7,"seneschal":12.4,"regent":16.1,"clockless":14.7,"threadbearer":12.2,"orison":10.7,"weight":8.66,"far_lampcalls":34,"far_heartwood":30,"far_namecaller":37,"far_stareater":37,"far_otherself":46,"far_aurel":39,"far_stairwarden":50,"far_oldwant":47};
// (2.16.8) the four Granted: refitted for an average level-200 hero in Immortal +10 (their blows at CAELUM.grantedDmg):
// the Sky Road about 90 s, the Court 2 min, the Hall 1.5, the Zenith 2 to 3 (tools: /tmp/work/probe/cfit.mjs, cdet9.mjs)

/** A boss's damage on the climb: its level's, times this for its area (the area's own, set for its people, is taken off). */
export const BOSS_DMG = { deep: 0.45, caelum: 0.33, lacuna: 0.45, far: 0.4 }; // Caelum: the Granted live on the maps people train on
export function bossDmgFix(id) {
  const M = MAPS[id];
  if (!M) return 1;
  if (M.far) return BOSS_DMG.far / climbPower(id).dmg;
  if (M.power) return BOSS_DMG.lacuna / AREA_TUNE.lacuna.dmg; // (its act's strength stays: later acts' bosses hit harder)
  if (CAELUM.maps[id]) return BOSS_DMG.caelum / AREA_TUNE.caelum.dmg;
  const D = Object.values(DEEP.depths).find((d) => d.map === id || (MAPS[id].lairOf && MAPS[id].lairOf === d.map));
  return D ? BOSS_DMG.deep / D.dmg : 1;
}
