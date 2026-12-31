// (1.92) The climb, timed with a hero that plays the game: quest EXP (CONFIG.QUEST_EXP), the pace (defs.js LEVEL_PACE),
// when a quest is offered (story.js questOpensAt), where the trail sends a hero to grow (guide.js trainMap), twists a
// map can support, and "Wear upgrades" letting go of an outgrown Immortal or set piece (items.js OUTGROWN).
//   node test/pace.test.mjs
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import { CONFIG } from '../src/config.js';
import { QUESTS, NPCS, questOpensAt } from '../src/sim/story.js';
import { MAPS } from '../src/sim/maps.js';
import { regionOf } from '../src/sim/regions.js';
import { ENEMIES, expToNext, steady, levelPace, LEVEL_PACE, LEVEL_PACE_188 } from '../src/sim/defs.js';
import { bestUpgrades, itemScore, rollItem, OUTGROWN } from '../src/sim/items.js';
import { trainMap, TRAIN_SIDE, nextMain } from '../src/ui/guide.js';
import { World } from '../src/sim/world.js';
import { capExp, wishNeed, beyondNeed } from '../src/sim/endgame.js';
import { geared } from './balance.mjs';
import './helpers/jobs.mjs';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };

// ---- quest EXP: half a level for a full share; (2.4) quests about half of the road
{
  ok(CONFIG.QUEST_EXP === 0.5, 'a quest pays half a level for a full share (it was four levels)');
  const road = Object.entries(QUESTS).filter(([, q]) => !q.retired && !q.ch2 && !q.act3 && !q.beyond && !q.job && !q.repeat && !q.perTier && !q.cls && (q.level || 0) < 100 && q.reward && q.reward.exp);
  const levels = road.reduce((s, [, q]) => s + q.reward.exp * CONFIG.QUEST_EXP, 0);
  // (2.4) Ko Ko, 15 Dec 2026: "Severe lack of quests to level up" ... "ensuring the player gets enough exp to progress the
  // main story", as MapleStory, where quests carry much of the climb: the roads' people add about twenty levels' worth
  ok(levels > 40 && levels < 60, 'every quest on the road to 100 together: between 40 and 60 levels, about half the climb (kills the rest)', levels.toFixed(1));
  const big = road.filter(([, q]) => q.reward.exp * CONFIG.QUEST_EXP > 0.7).map(([id]) => id);
  ok(big.length === 0, 'and no single quest pays more than seven tenths of a level', big.join());
  const w = new World({ seed: 9, mode: 'explore' });
  w.player.level = QUESTS.knights.level;
  ok(w.questReward('knights').exp === Math.round(expToNext(QUESTS.knights.level) * QUESTS.knights.reward.exp * 0.5 * steady(w.player, 'quest')), 'the reward shown is the reward paid');
}

// ---- the pace
{
  let rising = true, slower = true;
  for (let L = 1; L < 99; L++) if (expToNext(L + 1) <= expToNext(L)) rising = false;
  for (let L = 1; L <= 100; L++) if (levelPace(L) < levelPace(L, LEVEL_PACE_188)) slower = false;
  ok(rising, 'every level needs more EXP than the last');
  ok(slower && LEVEL_PACE[0][0] === 1 && LEVEL_PACE[0][1] === LEVEL_PACE_188[0][1], 'never quicker than 1.88 at any level, and level 1 is as quick as it was');
  // the first levels stay quick: the First Job is minutes away, not an hour
  const husk = (L) => 10 * 10 * ENEMIES.grunt.exp; // a plain Husk of your own level, at the level band's full pay (a rough yardstick)
  let toTen = 0;
  for (let L = 1; L < 10; L++) toTen += expToNext(L);
  let toHundred = 0;
  for (let L = 1; L < 100; L++) toHundred += expToNext(L);
  ok(toTen / toHundred < 0.001 && husk(1) > 0, 'levels 1 to 10 are under a thousandth of the road', (toTen / toHundred).toFixed(5));
  // a save from before keeps how far along its bar it was (once)
  const was = new World({ seed: 2, mode: 'explore', save: { v: 2, level: 70, exp: 5000, pace4: true, pace5: true } });
  const again = new World({ seed: 2, mode: 'explore', save: was.toSave() });
  ok(Math.abs(was.player.exp - 5000 * levelPace(70) / levelPace(70, LEVEL_PACE_188)) < 1e-6 && again.player.exp === was.player.exp, 'a save from 1.88 keeps its place on the bar, once');
  const fresh = new World({ seed: 2, mode: 'explore' });
  ok(fresh.toSave().pace6 === true && fresh.player.exp === 0, 'and a new hero is at the new pace from the start');
}

// ---- past the cap nothing changed (1.94.1)
{
  const L = CONFIG.ENDGAME_LEVEL - 1, was = expToNext(L) * levelPace(L, LEVEL_PACE_188) / levelPace(L);
  ok(Math.abs(capExp() - was) < 1e-6 && capExp() < expToNext(L) / 4, 'a level at the cap is priced as it was before 1.92 (under a quarter of what level 99 needs now)', `${Math.round(capExp())} of ${expToNext(L)}`);
  ok(wishNeed(0) === Math.round(was * 0.6) && wishNeed(100) === Math.round(was * 0.6 * 4) && beyondNeed(0) === Math.round(was * 10) && beyondNeed(50) === Math.round(was * 10 * 3), 'so Wishborne and Beyond levels need what they did (1.92.0 to 1.94.0 made them 4.4 times as long by accident)');
  let wish = 0;
  for (let w = 0; w < 1000; w++) wish += wishNeed(w);
  ok(wish / was > 9000 && wish / was < 10000, 'the Fourth Job\'s 1,000 Wishborne levels are about 9,600 old levels\' worth, as they were', (wish / was).toFixed(0));
}

// ---- when a quest is offered
{
  ok(CONFIG.QUEST_LEAD === 2, 'a quest is offered two levels before its own (it was four)');
  ok(questOpensAt(QUESTS.gardener) === QUESTS.gardener.level - 2 && questOpensAt(QUESTS.knights) === QUESTS.knights.level - 2, 'the main story and a side quest alike');
  ok(questOpensAt(QUESTS.scarf) === QUESTS.scarf.level - 1 && questOpensAt(QUESTS.spit) === QUESTS.spit.level - 1 && questOpensAt(QUESTS.road) <= 1, "the first ten levels' side quests: one level before (1.74.29), as they were; Wren's road from the start");
  ok(questOpensAt(QUESTS.r_scarabs) === 50 && questOpensAt(QUESTS.stone) === 50, 'and a side quest onto the next gear level\'s ground waits for that gear (2.110.1)', `${questOpensAt(QUESTS.r_scarabs)}`);
  const w = new World({ seed: 3, mode: 'explore', cls: 'warrior', save: Object.assign(geared('warrior', 29, 2), { quests: { road: { s: 'done', n: 1 }, stones: { s: 'done', n: 1 }, gate: { s: 'done', n: 1 }, path: { s: 'done', n: 1 } }, spec: 'berserker' }) });
  const p = w.player;
  p.level = QUESTS.knights.level - 3;
  ok(!w.questOpen('knights'), 'three levels early: not offered');
  p.level = QUESTS.knights.level - 2;
  ok(w.questOpen('knights'), 'two levels early: offered');
  p.level = 60;
  const nm = nextMain(w);
  ok(!nm || nm.at === 0 || nm.at === questOpensAt(QUESTS[nm.id]), 'the trail waits on the same level the world opens it at', JSON.stringify(nm));
}

// ---- where the trail sends a hero to grow
{
  const at = (level) => trainMap(new World({ seed: 3, mode: 'explore', cls: 'warrior', save: geared('warrior', level, 2) }));
  ok(at(7) === 'greenwood' && at(8) === 'thistledown' && at(9) === 'thistledown' && at(10) === 'fen', 'a level 8 hero is not sent to the Fen (level 10): the Greenwood, then Thistledown Meadow, and the Fen at 10', [7, 8, 9, 10].map(at).join());
  ok(at(19) === 'fen' || MAPS[at(19)].level <= 19, 'nor a level 19 hero to the Ridge (level 20)', at(19));
  const above = [];
  for (let L = 1; L <= 99; L++) { const m = at(L); if (!m || (MAPS[m].level || 1) > L) above.push(`${L}:${m}`); }
  ok(above.length === 0, 'at every level there is a map to grow on, and never one above the hero', above.join(' '));
  ok(TRAIN_SIDE === 3, "a region's side map takes over three levels into its range");
  const side = Object.entries(MAPS).filter(([, m]) => m.side && !m.safe).map(([id, m]) => [id, m.level]);
  const wrong = side.filter(([id, lv]) => at(lv + TRAIN_SIDE) !== id || at(lv + TRAIN_SIDE - 1) === id).map(([id]) => id);
  ok(side.length >= 6 && wrong.length === 0, 'each side map: from three levels in, not before', wrong.join());
  const danger = [];
  for (let L = 1; L <= 99; L++) if (MAPS[at(L)].danger) danger.push(L);
  ok(danger.length === 0, 'and never a danger map', danger.join());
  // the road map keeps the first half of a region's levels
  ok(at(40) === 'frost' && at(45) === 'frost' && at(46) === 'tarn' && at(49) === 'tarn' && at(50) === 'dunes', 'Frostfall: the Pass from 40, the Tarn from 46, then on to the Dunes at 50', [40, 45, 46, 49, 50].map(at).join());
}

// ---- twists a map can support
{
  const kills = Object.entries(QUESTS).filter(([, q]) => !q.retired && q.goal && q.goal.kill && q.twist);
  // "catch K with one skill" needs K of them to stand together: never asked of an enemy that keeps its distance
  const apart = kills.filter(([, q]) => q.twist.kind === 'many' && q.goal.enemy && ENEMIES[q.goal.enemy] && ENEMIES[q.goal.enemy].ai === 'ranged' && (q.level || 0) < 100).map(([id]) => id);
  ok(apart.length === 0, '"catch K at once" is never asked of an enemy that keeps its distance (on the road to 100)', apart.join());
  ok(QUESTS.imps.twist.kind === 'riposte' && QUESTS.sg_scarabs.twist.kind === 'streak' && QUESTS.lr_caps.twist.kind === 'leader', 'Cinders, A Fair Measure and Trim the Wick ask for something their maps can give');
  const wide = kills.filter(([, q]) => q.twist.kind === 'many' && q.twist.k > 3 && (q.level || 0) < 100).map(([id]) => id);
  ok(wide.length === 0, 'and never more than three at once on the road to 100', wide.join());
  // what a quest says is what it asks
  const says = (id, re) => re.test(QUESTS[id].offer);
  ok(says('star', /Three at once, twice/) && says('r_mushrooms', /Three at once! Twice!/) && says('r_colossus', /break four of them/) && says('r_colossus', /Finish two of them like that/) && !says('sg_scarabs', /single stroke/) && !says('lr_caps', /one stroke/), 'the words match the numbers');
}

// ---- the side maps' jobs
{
  const jobs = ['cw_ruts', 'hs_ice', 'sg_singer', 'lr_seed', 'wb_rings', 'la_lens'];
  ok(jobs.every((id) => { const q = QUESTS[id]; return q && NPCS[q.giver] && q.after && QUESTS[q.after].goal.reach === q.goal.map && MAPS[q.goal.map].side && regionOf(q.goal.map) === MAPS[NPCS[q.giver].map].town; }), "six side-map jobs, each after the look at its map, from the same person, in the town's own region");
  ok(jobs.every((id) => { const q = QUESTS[id], m = MAPS[q.goal.map]; return q.level >= m.level + 2 && q.level <= m.level + m.levelSpan && q.goal.kill <= 12 && (!q.goal.enemy || m.roster[q.goal.enemy] > 0); }), 'each at its side map\'s levels, twelve kills at most, of something that lives there');
  ok(new Set(jobs.map((id) => QUESTS[id].twist.kind)).size >= 5, 'with five kinds of twist among the six', jobs.map((id) => QUESTS[id].twist.kind).join());
}

// ---- "Wear upgrades" lets go of an outgrown Immortal or set piece
{
  let s = 11;
  const rng = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const plain = (ilvl, rarity) => rollItem(rng, ilvl, { weights: [0, 0, 0, 0, 0, 0, 0].map((_, i) => (i === rarity ? 1 : 0)), slot: 'chest' });
  const old = plain(18, 3);
  old.set = 'rimeheart';
  const eq = { weapon: null, helm: null, chest: old, boots: null, ring: null };
  const alittle = plain(18, 3);
  let n = 0;
  while (!(itemScore(alittle) > itemScore(old) && itemScore(alittle) < itemScore(old) * OUTGROWN) && n++ < 200) Object.assign(alittle, plain(19 + (n % 4), 3));
  const far = plain(60, 3);
  ok(OUTGROWN === 1.5 && itemScore(far) >= itemScore(old) * OUTGROWN, 'a level 60 chest is more than half again as strong as a level 18 one', `${Math.round(itemScore(old))} ${Math.round(itemScore(far))}`);
  ok(!('chest' in bestUpgrades(eq, [alittle], 'warrior')), 'a set piece stays on for a plain piece a little better on paper', `${Math.round(itemScore(old))} ${Math.round(itemScore(alittle))}`);
  ok(bestUpgrades(eq, [alittle, far], 'warrior').chest === 1, 'but comes off for one half again as strong');
  const imm = plain(18, 3);
  imm.effect = 'x';
  ok(!('chest' in bestUpgrades({ ...eq, chest: imm }, [alittle], 'warrior')) && bestUpgrades({ ...eq, chest: imm }, [far], 'warrior').chest === 0, 'the same for an Immortal');
  const et = plain(18, 3);
  et.eternal = true;
  ok(!('chest' in bestUpgrades({ ...eq, chest: et }, [far], 'warrior')), 'and an Eternal still never comes off');
}

console.log(`pace: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
