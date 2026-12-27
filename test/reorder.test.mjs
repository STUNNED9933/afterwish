// (2.17.0) The climb's new order. Ko Ko, 22 December 2026: "having more content before caelum would be good, pushing
// back the unlock conditions. perhaps lacuna can come before caelum and the story can work around it." Lacuna is the
// climb from 176 to 200, Caelum the endgame at 200; the crack opens after the Deep; nobody loses a door or a quest.
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { MAPS } from '../src/sim/maps.js';
import { QUESTS, STORY_SO_FAR } from '../src/sim/story.js';
import { LEVELS_200, LACUNA_ACT, CAELUM_STEP, BOSS_FIT } from '../src/sim/levels200.js';
import { GATES, CAELUM_GATE_WAS, gateLack } from '../src/sim/gates.js';
import { CAELUM } from '../src/sim/endgame.js';
import { BOSS_CP } from '../src/sim/bosscp.js';
import { expToNext } from '../src/sim/defs.js';
import { calm, CALM } from '../src/sim/surprises.js';
import { FESTIVAL } from '../src/sim/festival.js';
let pass = 0, fail = 0;
const ok = (c, name, info = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (info !== '' ? '  ' + info : '')); } };
const T = CONFIG.TICK;
const run = (w, n = 1) => { const evs = []; for (let i = 0; i < n; i++) { w.step(T); evs.push(...w.events); w.events.length = 0; } return evs; };

// ---- where things stand
{
  const lac = Object.keys(LACUNA_ACT).filter((id) => MAPS[id] && !MAPS[id].lairOf);
  ok(lac.every((id) => LEVELS_200[id] >= 176 && LEVELS_200[id] < 200), 'every Lacuna map is on the climb, 176 to 199', lac.map((id) => id + ':' + LEVELS_200[id]).join(' '));
  const byAct = [1, 2, 3, 4].map((a) => lac.filter((id) => LACUNA_ACT[id] === a).map((id) => LEVELS_200[id]));
  ok(byAct.every((L, i) => !i || Math.min(...L) > Math.min(...byAct[i - 1])) && Math.max(...byAct[0]) <= Math.min(...byAct[1]) && Math.max(...byAct[2]) <= Math.min(...byAct[3]), 'each act starts above the one before', JSON.stringify(byAct));
  ok(CAELUM.ids.every((id) => LEVELS_200[id] === 200 && MAPS[id].level === 200 && MAPS[id].levelSpan === 0), 'all four of Caelum\'s maps are level 200');
  ok(CAELUM.ids.every((id, i) => !i || (CAELUM_STEP[id].hp > CAELUM_STEP[CAELUM.ids[i - 1]].hp && CAELUM_STEP[id].ask > CAELUM_STEP[CAELUM.ids[i - 1]].ask)), '...each a little stronger than the last');
  ok(LEVELS_200.deep10 === 176 && LEVELS_200.glade === 176, 'Lacuna begins where the Deep ends (176)');
  ok(GATES.lacuna.level === 176 && GATES.caelum.level === 198 && GATES.caelum.cp > GATES.lacuna.cp, 'the gates: the crack at 176, the Sky Road at 198', JSON.stringify(GATES));
  ok(BOSS_CP.l_vesper < BOSS_CP.l2_regent && BOSS_CP.l2_regent < BOSS_CP.l3_maelis && BOSS_CP.l3_maelis < BOSS_CP.l4_kept && BOSS_CP.l4_kept <= BOSS_CP.sky1 && BOSS_CP.sky1 < BOSS_CP.sky4, 'what the bosses ask climbs through Lacuna into Caelum');
  ok(BOSS_CP.sky4 < 4.6e6, 'the last Granted asks less than the hero expected at 200 has (no Eternal gear needed)', String(BOSS_CP.sky4));
  for (const b of ['vesper', 'regent', 'threadbearer', 'weight', 'ianitor', 'fiat']) ok(BOSS_FIT[b] > 0, `${b} is fitted`);
}
// ---- the story's order
{
  ok(QUESTS.crack.after === 'lives' && QUESTS.sky1.after === 'l4_letgo', 'The Crack in the Air follows The Other Lives; The Sky Road follows Lacuna\'s last quest');
  const main = Object.entries(QUESTS).filter(([, q]) => q.ch2);
  ok(main.every(([, q]) => q.level >= 174 && q.level <= 198), 'every Lacuna quest opens between 174 and 198', main.filter(([, q]) => !(q.level >= 174 && q.level <= 198)).map(([id, q]) => id + ':' + q.level).join(' '));
  ok(main.every(([, q]) => !q.after || !QUESTS[q.after] || !QUESTS[q.after].ch2 || QUESTS[q.after].level <= q.level), 'a Lacuna quest is never below the one before it');
  ok(['sky1', 'sky2', 'sky3', 'sky4'].every((id) => QUESTS[id].level === 198), 'Caelum\'s quests open with its gate (198)');
  ok(main.every(([, q]) => q.reward && q.reward.exp > 0), 'every Lacuna story quest pays EXP now');
  const order = STORY_SO_FAR.map((e) => e.after);
  ok(order.indexOf('lives') < order.indexOf('l_wake') && order.indexOf('l4_letgo') < order.indexOf('sky1') && order.indexOf('sky1') < order.indexOf('sky4') && order.indexOf('sky4') === order.length - 1, 'Story so far: the crack, Lacuna, then the sky, which is where it ends');
  ok(/don't mean the sky/.test(QUESTS.crack.offer) && /It can wait/.test(QUESTS.crack.offer) && /answer it first/.test(QUESTS.sky1.offer), // (2.77.0: her words were written again; what she says is the same)
    'Wren puts the sky off, and comes back to it with what Lacuna left open');
}
// ---- the crack opens after the Deep
{
  const fresh = new World({ seed: 2, mode: 'explore', cls: 'warrior', save: { v: 2, level: 180, cls: 'warrior' } });
  run(fresh, 5);
  ok(!fresh.lacunaOpen(), 'a hero whose account has not beaten the Stillness: the crack is shut');
  fresh.player.quests.crack = { s: 'active', n: 0 };
  ok(fresh.lacunaOpen(), 'with Wren\'s quest to go and look: open');
  const old = new World({ seed: 2, mode: 'explore', cls: 'warrior', save: { v: 2, level: 200, cls: 'warrior', quests: { l_wake: { s: 'done', n: 4 } } } });
  run(old, 5);
  ok(old.lacunaOpen(), 'a hero already in Lacuna keeps the way in');
  const lowLv = new World({ seed: 2, mode: 'explore', cls: 'warrior', save: { v: 2, level: 150, cls: 'warrior', quests: { crack: { s: 'active', n: 0 } } } });
  run(lowLv, 5);
  const lack = gateLack(lowLv, 'lacuna');
  ok(lack && lack.level === 176, 'the hero\'s own level still takes them through it (176)', JSON.stringify(lack));
}
// ---- nobody loses a door or a quest (a save from the old order)
{
  const sv = { v: 2, level: 186, cls: 'warrior', visited: ['town', 'skyroad', 'answers'], quests: { deep6q: { s: 'done', n: 1 }, lives: { s: 'done', n: 1 }, sky1: { s: 'done', n: 1 }, sky2: { s: 'active', n: 0 } } };
  const w = new World({ seed: 4, mode: 'explore', cls: 'warrior', save: sv }), p = w.player;
  run(w, 5);
  ok(w.questState('sky1') === 'done' && w.questState('sky2') === 'active', 'a hero mid-Caelum from before: its quests are as they were');
  ok(w.caelumOpen('skyroad') && w.caelumOpen('answers'), '...and the maps it had reached are still open to it');
  const lack = gateLack(w, 'caelum');
  ok(!lack || !lack.level, 'the gate asks it for the level it asked then (180), not 198', JSON.stringify(lack));
  ok(CAELUM_GATE_WAS.level === 180, 'the old gate is kept for them');
  const back = w.toSave();
  ok(back.quests.sky2 && back.quests.sky1 && back.level === 186, 'and it saves as it loaded');
}
// ---- quests past 100 pay their share of the level they are done at
{
  const w = new World({ seed: 3, mode: 'explore', cls: 'warrior', save: { v: 2, level: 178, cls: 'warrior' } });
  run(w, 3);
  const q = QUESTS.l_vesper, pay = w.questReward('l_vesper').exp;
  ok(pay === Math.round(expToNext(Math.max(q.level, Math.min(178, q.level + CONFIG.QUEST_EXP_LATE))) * q.reward.exp * CONFIG.QUEST_EXP), 'a Lacuna boss quest pays 0.4 of a level\'s share at 178, measured at 178', String(pay));
  ok(pay > expToNext(99) * 0.5, '...more than any quest could pay while the measure stopped at level 99');
}
// ---- a calm start
{
  ok(calm('thief', MAPS.greenwood) && calm('merchant', MAPS.greenwood) && calm('rare', MAPS.thistledown) && calm('event', MAPS.greenwood), 'no thief, merchant, Rare or world event on a new hero\'s first two maps');
  ok(!calm('thief', MAPS.fen) && !calm('merchant', MAPS.ridge) && !calm('rare', MAPS.keep), '...and all of them from the Fen on', JSON.stringify(CALM));
  const w = new World({ seed: 6, mode: 'explore', cls: 'warrior' });
  run(w, 3); w.loadMap('greenwood', 'town'); run(w, 10);
  ok(w.spawnThief() === null && w.spawnMerchant() === null && w.startEvent('meteor') === null, 'the world itself refuses them there');
  ok(FESTIVAL.from === 10, 'a festival starts for a hero at the First Job');
  if (w.player.festival) { w.festForce = true; const f = w.player.festival, bar0 = f.bar || 0; const e = w.enemies.find((x) => !x.def.boss); if (e) { w.festivalEvent('kill', { e }); ok((f.bar || 0) === bar0, 'a level 1 hero\'s kills do not fill the festival bar yet'); } }
}
console.log(`reorder: ${pass} passed, ${fail} failed`);
if (fail) process.exitCode = 1;
