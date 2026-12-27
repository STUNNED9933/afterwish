// (1.91) Job advancements: skills arrive in batches, at levels 10, 30, 60 and 100 (sim/classskills.js JOB1, JOB_LEVELS).
//   node test/jobs.test.mjs
import './helpers/atnothing.mjs';
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { SLOT_LEVELS, JOB1, JOB_LEVELS, JOB_NAMES } from '../src/sim/classskills.js';
import { BOOK_LEVELS } from '../src/sim/skillbook.js';
import { ENLIGHTEN, enlightOf } from '../src/sim/enlight.js';
import { QUESTS, NPCS, JOB1_WAITING, questCat } from '../src/sim/story.js';
import { MASTER_FOR } from '../src/sim/jobs.js';
import { CLASS_IDS } from '../src/sim/classes.js';
import { guideTarget } from '../src/ui/guide.js';
import { geared } from './balance.mjs';
import { twistNeed, twistDone } from '../src/sim/questtwist.js';
CONFIG.NIGHTMARE_ON = true; CONFIG.ENLIGHTEN_ON = true; // (2.5.2) these checks are of Nightmare and Enlightenment themselves, kept behind their switches (off in play: test/goals.test.mjs, test/skilltree.test.mjs)
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };
const step = (w, n = 1) => { for (let i = 0; i < n; i++) w.step(CONFIG.TICK); };
const lvl = (w, n) => { for (let i = 0; i < 200000 && w.player.level < n; i++) w.gainExp(50 + w.player.level * 40); };
const pull = (w) => { const ev = w.events.slice(); w.events.length = 0; return ev; };

ok(JOB_LEVELS.join() === '10,30,60,100' && JOB_NAMES.length === 4 && CONFIG.SPEC_LEVEL === 30, 'four advancements, at levels 10, 30, 60 and 100 (Ko Ko\'s word)');
ok(SLOT_LEVELS.q === 1 && SLOT_LEVELS.z === 2 && SLOT_LEVELS.e === 3 && JOB1.slots.every((k) => SLOT_LEVELS[k] === 10) && JOB1.slots.length === 4, 'Q, W and E in the first three levels; R, A, S and T together at 10');
ok(Object.values(BOOK_LEVELS).every((l) => l === CONFIG.SPEC_LEVEL), 'the subclass\'s three book skills come with the subclass, at 30');
ok(ENLIGHTEN.every((E) => E.level === 60 && E.boss === 'boss'), 'X and C come together, at 60 with the Warden beaten');
ok(CLASS_IDS.every((c) => { const q = QUESTS[`job1_${c}`]; return q && q.giver === MASTER_FOR[c] && NPCS[q.giver] && q.cls === c && q.level === 10 && q.goal.kill === JOB1.kills && q.goal.map === JOB1.map && q.reward.job1 && q.offer.length > 80 && q.done.length > 60 && JOB1_WAITING[c] && questCat(q) === 'main' && q.twist; }), 'every class\'s instructor has a First Job test of their own, in their own words');

for (const cls of CLASS_IDS) {
  // a new hero
  const w = new World({ seed: 11, mode: 'explore', cls });
  const p = w.player, m = MASTER_FOR[cls], q1 = `job1_${cls}`;
  for (const id of ['road', 'husks', 'stones']) p.quests[id] = { s: 'done', n: 1 };
  ok(!p.job1 && w.abilityUnlocked('q') && !w.abilityUnlocked('r') && !w.npcHere(m) && !w.questOpen(q1) && !w.questOpen('calling'), `${cls}: a new hero has Q, no First Job, and no instructor by the well yet`);
  lvl(w, 9); step(w);
  ok(p.level === 9 && w.abilityUnlocked('q') && w.abilityUnlocked('z') && w.abilityUnlocked('e') && JOB1.slots.every((k) => !w.abilityUnlocked(k)) && !w.questOpen(q1), `${cls}: at level 9: Q, W and E, and nothing else (the ultimate no longer comes at 6)`);
  pull(w);
  lvl(w, 10); step(w);
  const up = pull(w).find((e) => e.type === 'levelUp' && e.level === 10);
  ok(p.level === 10 && JOB1.slots.every((k) => !w.abilityUnlocked(k)) && up && up.unlocked.length === 0, `${cls}: level 10 alone opens none of the four`);
  ok(w.npcHere(m) && w.questOpen(q1) && w.questOpen('calling') && CLASS_IDS.filter((c) => c !== cls).every((c) => !w.questOpen(`job1_${c}`) && !w.npcHere(MASTER_FOR[c])), `${cls}: the instructor stands by the well, with the test; Wren sends you there; no other class's`);
  w.command({ type: 'acceptQuest', id: 'calling' }); w.command({ type: 'acceptQuest', id: q1 }); step(w);
  ok(w.questState('calling') === 'active' && w.questState(q1) === 'active', `${cls}: both taken`);
  w.command({ type: 'cast', slot: 'r', x: p.x + 3, z: p.z }); step(w, 3);
  ok(!(p.cd.r > 0), `${cls}: the ultimate cannot be cast yet`);
  // the test: a dozen on the Greenwood Trail (not elsewhere)
  w.loadMap('fen', 'greenwood');
  for (let i = 0; i < 3; i++) { const e = w.spawnEnemy('grunt', { x: p.x + 2, z: p.z, level: 9 }); p.hp = p.stats.maxHp; w.hitEnemy(e, e.hp * 1e6, {}); step(w); }
  ok(p.quests[q1].n === 0, `${cls}: kills in the Fen do not count`);
  w.loadMap('greenwood', 'town');
  for (let i = 0; i < JOB1.kills - 1; i++) { const e = w.spawnEnemy('grunt', { x: p.x + 2, z: p.z, level: 10 }); p.hp = p.stats.maxHp; w.hitEnemy(e, e.hp * 1e6, {}); step(w); }
  {
    // its twist is part of the test (a parry, a riposte, a streak, a skill that catches several: each class's own)
    const st = p.quests[q1];
    if (!twistDone(QUESTS[q1], st)) {
      const e = w.spawnEnemy('grunt', { x: p.x + 2, z: p.z, level: 10 }); p.hp = p.stats.maxHp; w.hitEnemy(e, e.hp * 1e6, {}); step(w);
      ok(w.questState(q1) === 'active', `${cls}: a dozen without the twist is not the test passed`);
      st.t = twistNeed(QUESTS[q1]);
    }
    const e = w.spawnEnemy('grunt', { x: p.x + 2, z: p.z, level: 10 }); p.hp = p.stats.maxHp; w.hitEnemy(e, e.hp * 1e6, {}); step(w);
  }
  ok(w.questState(q1) === 'ready' && !p.job1, `${cls}: a dozen on the Trail: the test is passed, and the Job is not yours until you go back`);
  w.loadMap('town', 'greenwood'); pull(w);
  w.command({ type: 'claimQuest', id: q1 }); step(w);
  const adv = pull(w).find((e) => e.type === 'jobAdvanced');
  ok(p.job1 && adv && adv.n === 1 && adv.slots.join() === JOB1.slots.join() && adv.skills.length === 4 && JOB1.slots.every((k) => w.abilityUnlocked(k)), `${cls}: handed in: all four skills at once (${adv ? adv.skills.join(', ') : ''})`);
  ok(w.questState('calling') === 'ready' && !w.questOpen(q1), `${cls}: Wren's quest is ready to hand in, and the test is not offered again`);
  w.command({ type: 'cast', slot: 'x', x: p.x + 3, z: p.z }); step(w, 3);
  ok(p.cd.x > 0, `${cls}: and they can be cast`);
  const again = new World({ seed: 11, mode: 'explore', cls, save: JSON.parse(JSON.stringify(w.toSave())) });
  ok(again.player.job1 && again.abilityUnlocked('r'), `${cls}: saved with the hero`);
  // the Second Job: not at 20 any more
  lvl(w, 29); step(w);
  w.command({ type: 'chooseSpec', id: Object.keys(w.specs ? w.specs() : {})[0] || 'none' }); step(w);
  ok(!p.spec && !w.questOpen('path'), `${cls}: no subclass before level 30`);
}

// a hero from before keeps what they had
{
  const old = new World({ seed: 2, mode: 'explore', cls: 'warrior', save: { v: 2, cls: 'warrior', level: 7 } });
  ok(old.player.job1 && old.abilityUnlocked('q') && !old.abilityUnlocked('r') && !old.questOpen('job1_warrior'), 'a hero from before, level 7 (who had the ultimate at 6): the First Job is theirs already; its four still wait for level 10');
  lvl(old, 10); step(old);
  ok(JOB1.slots.every((k) => old.abilityUnlocked(k)) && !old.questOpen('calling'), '...and at 10 all four open, with no test and no errand from Wren');
  const vet = new World({ seed: 2, mode: 'explore', cls: 'warrior', save: Object.assign(geared('warrior', 45, 3), { spec: 'berserker', enlight: 1, bossKills: { boss: 1 } }) });
  step(vet);
  ok(vet.player.job1 && vet.player.spec === 'berserker' && vet.abilityUnlocked('b1') && vet.abilityUnlocked('b2') && vet.abilityUnlocked('b3') && enlightOf(vet.player) === 1 && vet.abilityUnlocked('en1') && !vet.abilityUnlocked('en2'), 'a level 45 veteran keeps their subclass and X, gains the whole skill book now, and gets C at 60');
  lvl(vet, 60); step(vet);
  ok(enlightOf(vet.player) === 2 && vet.abilityUnlocked('en2'), '...C at 60');
  const young = new World({ seed: 2, mode: 'explore', cls: 'mage', save: { v: 2, cls: 'mage', level: 3 } });
  ok(!young.player.job1, 'a hero from before who had not reached the ultimate takes the First Job like anyone');
  const none = new World({ seed: 2, mode: 'explore', cls: 'mage', save: { v: 2, cls: 'mage', level: 40, job1: false } });
  ok(!none.player.job1 && !none.abilityUnlocked('r') && none.questOpen('job1_mage'), 'a save that says the First Job is not taken is believed');
}

// the trail leads to the instructor
{
  const w = new World({ seed: 5, mode: 'explore', cls: 'archer' });
  const p = w.player;
  for (const id of ['road', 'husks', 'stones']) p.quests[id] = { s: 'done', n: 1 };
  lvl(w, 10); step(w);
  w.command({ type: 'acceptQuest', id: 'job1_archer' }); step(w);
  const t = guideTarget(w, 'job1_archer');
  ok(!!t, 'the First Job\'s test is on the trail (toward the Greenwood Trail)', JSON.stringify(t));
}

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
