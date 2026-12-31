// (1.98) The trials of the Second and Third Job (story.js job2_<class>, job3; World.specNeedsTrial, takeJob2, takeJob3;
// enlight.js job3Owed; questtwist.js a trial's foe). The doc of 12 December: "Each advancement is a visit to a master,
// a short trial, and then every skill of that job lights up at once."
//   node test/jobtrials.test.mjs
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { QUESTS, NPCS } from '../src/sim/story.js';
import { MASTER_FOR } from '../src/sim/jobs.js';
import { CLASS_IDS } from '../src/sim/classes.js';
import { SPECS } from '../src/sim/talents.js';
import { ENEMIES } from '../src/sim/defs.js';
import { AFFIXES } from '../src/sim/endgame.js';
import { MAPS } from '../src/sim/maps.js';
import { ENLIGHTEN, enlightOf, enlightWhy, job3Owed, nextEnlighten } from '../src/sim/enlight.js';
import { twistText, twistAt, TWIST } from '../src/sim/questtwist.js';
import { questWants } from '../src/ui/guide.js';
import { rebirthSave } from '../src/sim/rebirth.js';
import { geared } from './balance.mjs';
CONFIG.NIGHTMARE_ON = true; CONFIG.ENLIGHTEN_ON = true; // (2.5.2) these checks are of Nightmare and Enlightenment themselves, kept behind their switches (off in play: test/goals.test.mjs, test/skilltree.test.mjs)
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };
const run = (w, secs = 1 / 60) => { const evs = []; for (let i = 0; i < Math.round(secs * 60); i++) { w.step(CONFIG.TICK); evs.push(...w.events); w.events.length = 0; } return evs; };
const specOf = (cls) => Object.keys(SPECS).find((s) => SPECS[s].cls === cls);
const hero = (cls, level, extra = {}) => new World({ seed: 7, mode: 'explore', cls, save: Object.assign(geared(cls, level, 3), { milestones: [10, 20, 30, 40, 50, 60, 70, 80, 90, 100] }, extra) });
/** Beat `n` ordinary enemies of this map outright, then run a moment. */
const fell = (w, n) => {
  const p = w.player;
  let k = 0;
  for (let i = 0; i < 400 && k < n; i++) {
    const e = w.enemies.find((x) => !x.dead && !x.qLead && !x.field && !x.def.boss && !x.rare);
    if (!e) { run(w, 1); continue; }
    p.x = p.px = e.x + 2; p.z = p.pz = e.z; p.invuln = 5;
    w.hitEnemy(e, e.hp * 100, {});
    run(w, 0.05);
    k++;
  }
  return k;
};

// ---- what they are
const J2 = CLASS_IDS.map((c) => `job2_${c}`);
ok(J2.every((id) => QUESTS[id]) && QUESTS.job3, 'a Second Job trial for each class, and one Third Job trial');
ok(CLASS_IDS.every((c) => { const q = QUESTS[`job2_${c}`]; return q.giver === MASTER_FOR[c] && q.cls === c && q.second && q.level === CONFIG.SPEC_LEVEL && q.minLevel === CONFIG.SPEC_LEVEL && q.goal.kill === 8 && q.goal.map === 'keep' && q.reward.job2 && q.offer.length > 200 && q.waiting.length > 80 && q.done.length > 80; }), "each from the class's own instructor, at level 30: eight on the Warden's Keep, with words for the offer, the wait and the end");
ok(MAPS.keep.level === 30, "the Warden's Keep begins at level 30: the trial is where the hero already is");
{
  const all = [...J2, 'job3'].map((id) => QUESTS[id].twist);
  ok(all.every((t) => t.kind === 'leader' && t.trial && t.name && ENEMIES[t.type] && !ENEMIES[t.type].boss && (!t.affix || AFFIXES[t.affix]) && t.hp >= 3 /* (2.112.0) a dozen seconds: it was up to half a minute, with a job's skills still to come */ && t.scale >= 1.5 && t.at === 1), 'every trial ends with a named foe of its own kind (2.6.9: an elite trait where it is fair, never Swift; about half a minute of fight, test/trials-duel.mjs), far sturdier and taller than a leader, after the last of the kills');
  ok(all.slice(0, -1).every((t) => t.level === 30) && QUESTS.job3.twist.level === 60, 'a trial foe is the level of the trial, not the top of its map');
  ok(new Set(all.map((t) => t.name)).size === all.length && new Set(all.slice(0, -1).filter((t) => t.affix).map((t) => t.affix)).size === all.slice(0, -1).filter((t) => t.affix).length && all.every((t) => t.affix !== 'swift'), 'five names; the four Second Job foes each have a different trait (the lesson of the class)');
  ok(QUESTS.job3.giver === 'lr_hush' && NPCS.lr_hush.map === 'lanternrest' && QUESTS.job3.third && QUESTS.job3.level === ENLIGHTEN[0].level && QUESTS.job3.goal.map === 'hollow' && QUESTS.job3.reward.job3, "the Third Job's trial: Hush, in Lanternrest, at level 60, in the Hollow");
}

// ---- the Second Job, for each class
for (const cls of CLASS_IDS) {
  const q2 = `job2_${cls}`, Q = QUESTS[q2], spec = specOf(cls);
  const w = hero(cls, 29), p = w.player;
  run(w);
  ok(p.job1 && !p.job2 && !p.spec && !w.questOpen(q2) && w.specNeedsTrial(), `${cls}: a level 29 hero with the First Job has the trial still to pass, and it is not on offer yet`);
  p.level = 30; w.recalcStats(); run(w);
  ok(w.questOpen(q2) && w.specNeedsTrial() && CLASS_IDS.filter((c) => c !== cls).every((c) => !w.questOpen(`job2_${c}`)), `${cls}: at 30 the instructor has the trial (and no other class's)`);
  w.command({ type: 'chooseSpec', id: spec }); run(w);
  ok(!p.spec, `${cls}: no subclass before the trial`);
  for (const id of ['road', 'husks', 'stones']) p.quests[id] = { s: 'done', n: 1 };
  w.command({ type: 'acceptQuest', id: 'path' }); w.command({ type: 'acceptQuest', id: q2 }); run(w);
  ok(w.questState(q2) === 'active' && JSON.stringify(questWants(w, 'path')) === JSON.stringify(questWants(w, q2)) && questWants(w, q2)[0].map === 'keep', `${cls}: with the trial in hand, A Path of Your Own leads where the trial leads: the Warden's Keep`);
  ok(/comes to you once 8 are down/.test(twistText(w, q2, Q, p.quests[q2])) && twistAt(w, Q) === 8, `${cls}: the tracker says when the foe comes`, twistText(w, q2, Q, p.quests[q2]));
  w.loadMap('keep', 'ridge'); w.hitPlayer = () => 'none'; run(w, 2); // (2.14.0) the Keep comes in packs now: a hero standing still among them is not what is checked
  fell(w, 7);
  ok(p.quests[q2].n === 7 && !run(w, 3).some((e) => e.type === 'questTwist') && !w.enemies.some((e) => e.qLead === q2), `${cls}: seven down: the foe has not come`);
  fell(w, 1);
  const came = run(w, 3).filter((e) => e.type === 'questTwist' && e.what === 'leader'), b = w.enemies.find((e) => e.qLead === q2 && !e.dead);
  ok(came.length === 1 && came[0].trial === true && came[0].name === Q.twist.name && b && b.type === Q.twist.type && b.level === 30 && b.rare === Q.twist.name && (Q.twist.affix ? b.elite && b.elite.join() === Q.twist.affix : !b.elite), `${cls}: the eighth: ${Q.twist.name} comes, level 30, with its trait, and the page is told it is a trial`);
  const plain = w.spawnEnemy(Q.twist.type, { x: 0, z: 0, level: 30 });
  ok(Math.abs(b.maxHp / plain.maxHp - Q.twist.hp) < 0.01 && b.troveSize === Q.twist.scale && Math.abs(b.radius / plain.radius - Q.twist.scale) < 0.01 && Q.twist.hp >= TWIST.leaderHp, /* (2.6.9) it was over four times a leader's: too much */ `${cls}: its own health and height, well past an ordinary quest's leader`);
  plain.dead = true;
  ok(w.questState(q2) === 'active' && /here now/.test(twistText(w, q2, Q, p.quests[q2])), `${cls}: eight down is not the trial passed: the foe is`);
  p.x = p.px = b.x + 3; p.z = p.pz = b.z; p.invuln = 5;
  w.hitEnemy(b, b.hp * 100, {});
  run(w, 0.3);
  ok(b.dead && w.questState(q2) === 'ready' && questWants(w, 'path')[0].npc === MASTER_FOR[cls], `${cls}: the foe down: the trial is ready to hand in, and the trail leads back to the instructor`);
  w.loadMap('town', 'greenwood'); run(w, 1);
  w.command({ type: 'chooseSpec', id: spec }); run(w);
  ok(!p.spec, `${cls}: still no subclass until the instructor has been told`);
  w.command({ type: 'claimQuest', id: q2 });
  const evs = run(w, 0.2), passed = evs.filter((e) => e.type === 'trialPassed');
  ok(p.job2 && passed.length === 1 && passed[0].n === 2 && !w.specNeedsTrial() && !w.questOpen(q2) && w.questState(q2) === 'done', `${cls}: handed in: the trial is passed, said once, and not offered again`);
  w.command({ type: 'chooseSpec', id: spec }); run(w);
  ok(p.spec === spec && w.questState('path') === 'ready', `${cls}: now the subclass is chosen, and A Path of Your Own is done`);
  const again = new World({ seed: 7, mode: 'explore', cls, save: w.toSave() });
  ok(again.player.job2 && again.player.spec === spec && !again.questOpen(q2), `${cls}: saved and loaded: passed`);
}

// ---- who is not asked
{
  const old = new World({ seed: 7, mode: 'explore', cls: 'warrior', save: { v: 2, level: 44, spec: 'samurai' } });
  ok(old.player.job2 && !old.specNeedsTrial() && !old.questOpen('job2_warrior'), 'a hero from before the trials who has a subclass is not asked for the Second');
  const past = new World({ seed: 7, mode: 'explore', cls: 'warrior', save: { v: 2, level: 33 } });
  ok(past.player.job2 && !past.specNeedsTrial(), 'nor one already past level 30 without a subclass');
  const young = new World({ seed: 7, mode: 'explore', cls: 'warrior', save: { v: 2, level: 12 } });
  ok(young.player.job1 && !young.player.job2 && young.player.job3 === false, 'a hero from before them at level 12 will meet both in turn');
  const fresh = new World({ seed: 7, mode: 'explore', cls: 'warrior' });
  fresh.player.level = 30; fresh.recalcStats();
  ok(!fresh.player.job1 && !fresh.specNeedsTrial() && !fresh.questOpen('job2_warrior'), 'a hero without the First Job is not offered the Second (the jobs come in order; the instructor gives the First)');
  const arena = new World({ seed: 7, cls: 'warrior', save: { v: 2, level: 30, job1: true, job2: false } });
  arena.command({ type: 'chooseSpec', id: 'samurai' }); arena.step(CONFIG.TICK);
  ok(arena.mode !== 'explore' && arena.player.spec === 'samurai', 'outside the world (the Ring, a trial run) nothing is asked');
  const life = rebirthSave(Object.assign(geared('warrior', 100, 3), { level: 100, spec: 'samurai', job1: true, job2: true, job3: true, enlight: 2 }), () => null);
  const reborn = new World({ seed: 7, mode: 'explore', cls: 'warrior', save: life });
  ok(!reborn.player.job2 && enlightOf(reborn.player) === 2 && !job3Owed(reborn.player), 'a new life meets the Second again, as it does the First; X and C are kept, and the Third is not asked twice');
}

// ---- the Third Job
{
  const w = hero('archer', 59, { spec: 'sharpshooter', bossKills: { boss: 1 } }), p = w.player;
  run(w);
  ok(p.job3 === false && job3Owed(p) && !w.questOpen('job3') && enlightOf(p) === 0, 'level 59: the trial is ahead, and not yet on offer');
  p.level = 60; w.recalcStats(); w.checkEnlighten(); run(w);
  const nx = nextEnlighten(p);
  ok(enlightOf(p) === 0 && nx.level && nx.boss && !nx.trial && w.questOpen('job3'), 'level 60 with the Warden beaten: X and C wait on the trial, and Hush has it');
  ok(/pass Hush's trial in Lanternrest\.$/.test(enlightWhy(p, 1)), 'the lock on X says so', enlightWhy(p, 1));
  w.command({ type: 'acceptQuest', id: 'job3' }); run(w);
  w.loadMap('hollow', 'dunes'); run(w, 2);
  fell(w, 10);
  const came = run(w, 3).filter((e) => e.type === 'questTwist' && e.what === 'leader'), b = w.enemies.find((e) => e.qLead === 'job3' && !e.dead);
  ok(came.length === 1 && came[0].trial && b && b.rare === 'The Dark Between Lamps' && b.type === 'wraith' && b.level === 60 && !b.swift, 'ten down in the Hollow: The Dark Between Lamps comes, a wraith of level 60 (2.6.9: no longer Swift)');
  p.x = p.px = b.x + 3; p.z = p.pz = b.z; p.invuln = 5;
  w.hitEnemy(b, b.hp * 100, {});
  run(w, 0.3);
  ok(w.questState('job3') === 'ready' && enlightOf(p) === 0, 'beaten: ready to hand in, and nothing given yet');
  w.command({ type: 'claimQuest', id: 'job3' });
  const evs = run(w, 0.2);
  ok(p.job3 === true && enlightOf(p) === 2 && w.abilityUnlocked('en1') && w.abilityUnlocked('en2') && evs.filter((e) => e.type === 'trialPassed' && e.n === 3).length === 1 && evs.filter((e) => e.type === 'enlightened').length === 2, 'handed in: the trial is passed, and X and C come at once');
  ok(!w.questOpen('job3') && !job3Owed(p), 'once');
  const again = new World({ seed: 7, mode: 'explore', cls: 'archer', save: w.toSave() });
  ok(again.player.job3 === true && enlightOf(again.player) === 2, 'saved and loaded');
}
{
  // the trial passed before the Warden is beaten: X and C come with the Warden
  const w = hero('mage', 60, { spec: 'leymage', job3: false }), p = w.player;
  run(w);
  w.takeJob3(); run(w);
  ok(p.job3 && enlightOf(p) === 0 && /beat the Warden and pass Hush's trial in Lanternrest \(done\)/.test(enlightWhy(p, 1)), 'the trial passed without the Warden: nothing yet, and the lock says what is left', enlightWhy(p, 1));
  p.bossKills = { boss: 1 }; w.checkEnlighten();
  ok(enlightOf(p) === 2, 'the Warden beaten: both');
  const old = new World({ seed: 7, mode: 'explore', cls: 'mage', save: { v: 2, level: 72, spec: 'leymage', enlight: 2 } });
  ok(old.player.job3 === true && !old.questOpen('job3'), 'a hero from before the trials who has X and C is not asked for the Third');
  const high = new World({ seed: 7, mode: 'explore', cls: 'mage', save: { v: 2, level: 64, spec: 'leymage' } });
  ok(high.player.job3 === true && !job3Owed(high.player), 'nor one already past level 60');
}

console.log(`job trials: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
