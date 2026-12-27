// (1.80) A twist on every kill quest (sim/questtwist.js): fewer kills, and a leader, a thief, parries, ripostes, several
// caught by one skill, or a streak.
//   node test/questtwist.test.mjs
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { QUESTS } from '../src/sim/story.js';
import { AFFIXES } from '../src/sim/endgame.js';
import { ENEMIES } from '../src/sim/defs.js';
import { BREATHS } from '../src/sim/lastbreath.js';
import { TWIST, twistNeed, twistDone, twistText, twistStep } from '../src/sim/questtwist.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };

// ---- every kill quest has one
{
  const kills = Object.entries(QUESTS).filter(([id, q]) => !q.retired && q.goal && q.goal.kill && !q.goal.boss && id !== 'edric');
  const bad = kills.filter(([, q]) => {
    const t = q.twist;
    if (!t) return true;
    if (t.kind === 'leader') return !t.name || (t.affix && !AFFIXES[t.affix]);
    if (t.kind === 'thief') return !t.name;
    if (t.kind === 'parry' || t.kind === 'riposte' || t.kind === 'skill' /* (2.73.0) */) return !(t.n >= 1);
    if (t.kind === 'many') return !(t.n >= 1 && t.k >= 2);
    if (t.kind === 'streak') return !(t.k >= 2);
    if (t.kind === 'breath') return !(t.n >= 1 && BREATHS[q.goal.enemy] && BREATHS[q.goal.enemy][0] === 'burst'); // (2.47.0) only of a kind that bursts
    return true;
  }).map(([id]) => id);
  ok(kills.length === 152 + 48 /* (2.73.0) four for each path */ + (CONFIG.MENDER ? 5 + 12 : 0) /* the Mender's (closed) */ /* (2.57.0) and Bram's, on the Starlit maps */ /* (2.47.0) and Mabry Reed's second, which shows the last breaths */ /* (2.42.0) and Neve's lamps */ /* (2.30.0) and the class origins' twelve (three kill quests in each of the four lines); it was 137: */ /* (2.14.2) and the Deep's seven; (1.91) with the four First Job tests; (1.92) and the towns' thirteen; (1.98) and the five job trials; (level 200) and the Far Lands' thirty-two; (2.4) and the roads' twenty-three hunts; (2.14.0) and the Boss Hall roads' twelve */ && bad.length === 0, 'every kill quest has a twist, written out in full', `${kills.length} quests; ${bad.join(', ')}`);
  ok(kills.every(([, q]) => q.goal.kill <= 15), 'and no kill quest asks for more than 15 now', kills.filter(([, q]) => q.goal.kill > 15).map(([id]) => id).join(', '));
  const kinds = new Set(kills.map(([, q]) => q.twist.kind));
  ok(['leader', 'thief', 'parry', 'riposte', 'many', 'streak', 'breath', 'skill'].every((k) => kinds.has(k)), 'all eight kinds are used');
  // a riposte needs blows that can be parried at close quarters; a parry needs blows that can be parried at all
  const melee = (t) => (ENEMIES[t].attacks || []).some((a) => a.parryable !== false && !a.proj && !/shot/.test(a.shape || ''));
  const parryable = (t) => (ENEMIES[t].attacks || []).some((a) => a.parryable !== false);
  const wrong = kills.filter(([, q]) => q.goal.enemy && ((q.twist.kind === 'riposte' && !melee(q.goal.enemy)) || (q.twist.kind === 'parry' && !parryable(q.goal.enemy)))).map(([id]) => id);
  ok(wrong.length === 0, "a parry or riposte twist is only asked of enemies whose blows can be parried", wrong.join(', '));
}

// ---- a world on the Greenwood road, with a few Husks
function setup() {
  const w = new World({ seed: 21, mode: 'explore', cls: 'warrior', save: { v: 2, level: 30 } });
  for (let i = 0; i < 3; i++) w.step(CONFIG.TICK);
  w.goMap('greenwood', w.map.id);
  for (let i = 0; i < 3; i++) w.step(CONFIG.TICK);
  const p = w.player;
  p.arriveT = 0; p.invuln = 0;
  w.enemies.length = 0;
  const evs = [];
  const run = (s) => { for (let i = 0; i < Math.round(s * 60); i++) { p.hp = p.stats.maxHp; w.step(CONFIG.TICK); evs.push(...w.events); w.events.length = 0; } };
  const husk = (dx, dz) => { const e = w.spawnEnemy('grunt', { x: p.x + dx, z: p.z + dz, level: 30 }); e.x = e.px = p.x + dx; e.z = e.pz = p.z + dz; e.aggro = false; e.state = 'recover'; e.t = 1e9; e.atkCd = 1e9; return e; };
  const kill = (e) => { w.hitEnemy(e, e.hp * 10 + 1e6, { source: 'basic', canCrit: false }); evs.push(...w.events); w.events.length = 0; };
  const take = (id, q) => { if (q) QUESTS[id] = q; p.quests[id] = { s: 'active', n: 0 }; return p.quests[id]; };
  return { w, p, run, husk, kill, take, evs };
}
const fake = (twist, kill = 5) => ({ giver: 'pip', level: 1, name: 'Test ' + twist.kind, cat: 'side', goal: { kill, enemy: 'grunt', map: 'greenwood' }, twist, offer: '', done: '', reward: {} });

// ---- the real Road Out: six Husks, and two blows turned aside
{
  const t = setup(), q = QUESTS.road, st = t.take('road');
  ok(q.goal.kill === 6 && q.twist.kind === 'parry' && q.twist.n === 2, 'The Road Out: six Husks and two parries');
  for (let i = 0; i < 6; i++) t.kill(t.husk(3, 0));
  ok(st.n === 6 && st.s === 'active', 'the kills alone do not finish it', `${st.n} ${st.s}`);
  ok(/Parry their blows · 0\/2/.test(twistText(t.w, 'road', q, st)), 'and the tracker says what is left', twistText(t.w, 'road', q, st));
  { const S = twistStep(t.w, 'road', q, st); ok(S.text === 'Parry their blows' && S.n === 0 && S.need === 2 && !S.done, '(1.104) as a step: what to do, then how far along, the way the goal reads', JSON.stringify(S)); }
  // a real parry of a Husk's blow
  const e = t.husk(1.5, 0);
  let r;
  for (let i = 0; i < 20 && r !== 'parried'; i++) { t.p.parryCd = 0; t.p.parryT = 0; t.w.tryParry(); t.p.parryAge = 0; r = t.w.hitPlayer(10, { parryable: true, src: e }); }
  ok(r === 'parried' && st.t === 1, 'a parried blow counts', `${r} ${st.t}`);
  t.w.twistParry(e);
  ok(st.t === 2 && st.s === 'ready', 'the second makes it ready', `${st.t} ${st.s}`);
  ok(t.w.events.concat(t.evs).some((v) => v.type === 'quest' && v.what === 'ready' && v.id === 'road'), 'and says so (the usual "Done. Return to..." banner)');
  ok(st.n === 6, 'kills never count past the need while the twist is open');
}
// ---- a parry from somebody else's kind, or another map, does not count
{
  const t = setup(), st = t.take('road');
  const wolf = t.w.spawnEnemy('wolf', { x: t.p.x + 2, z: t.p.z, level: 30 });
  t.w.twistParry(wolf);
  ok(!(st.t > 0), "a wolf's blow is not a Husk's");
}
// ---- the riposte
{
  const t = setup(), q = fake({ kind: 'riposte', n: 1 }, 1), st = t.take('__rip', q);
  st.n = 1;
  const e = t.husk(1.5, 0); e.hp = 1;
  let r;
  for (let i = 0; i < 20 && r !== 'parried'; i++) { t.p.parryCd = 0; t.p.parryT = 0; t.w.tryParry(); t.p.parryAge = 0; r = t.w.hitPlayer(10, { parryable: true, src: e }); }
  ok(r === 'parried' && e.dead && st.t === 1 && st.s === 'ready', 'a Husk finished by the riposte counts', `${r} dead=${e.dead} t=${st.t}`);
  const u = setup(), st2 = u.take('__rip', q); st2.n = 1;
  u.kill(u.husk(2, 0));
  ok(!(st2.t > 0), 'a plain kill is not a riposte');
  delete QUESTS.__rip;
}
// ---- several with one skill
{
  const t = setup(), q = QUESTS.kinshape, st = t.take('kinshape');
  ok(q.twist.kind === 'many' && q.twist.k === 2 && q.twist.n === 2, 'Shapes in the Grass: two at once, twice');
  t.run(1.1); // the watch for it starts
  const a = t.husk(2, 0), b = t.husk(2, 1), c = t.husk(2, -1);
  t.w.castSeq = 50;
  t.w.hitEnemy(a, 1, { source: 'q' });
  ok(!(st.t > 0), 'one caught is not two');
  t.w.hitEnemy(b, 1, { source: 'q' });
  t.w.hitEnemy(c, 1, { source: 'q' });
  ok(st.t === 1, 'two caught by one cast count once (a third does not count again)', String(st.t));
  t.w.castSeq = 51;
  t.w.hitEnemy(a, 1, { source: 'basic' }); t.w.hitEnemy(b, 1, { source: 'basic' });
  ok(st.t === 1, 'basic attacks are not a skill');
  t.w.hitEnemy(a, 1, { source: 'w' }); t.w.hitEnemy(b, 1, { source: 'w' });
  ok(st.t === 2 && twistDone(q, st), 'the next cast that catches two finishes it', String(st.t));
}
// ---- a streak
{
  const t = setup(), q = fake({ kind: 'streak', k: 3, gap: 6 }, 6), st = t.take('__run', q);
  t.kill(t.husk(3, 0)); t.run(2); t.kill(t.husk(3, 0)); t.run(7); t.kill(t.husk(3, 0));
  ok(st.t === 2, 'a pause of more than six seconds starts the run again (the best so far stays)', String(st.t));
  t.run(1); t.kill(t.husk(3, 0)); t.run(1); t.kill(t.husk(3, 0));
  ok(st.t === 3 && twistDone(q, st), 'three in a row, each within six seconds', String(st.t));
  t.kill(t.husk(3, 0));
  ok(st.n === 6 && st.s === 'ready', 'and with the kills done it is ready', `${st.n} ${st.s}`);
  delete QUESTS.__run;
}
// ---- a leader
{
  const t = setup(), q = fake({ kind: 'leader', name: 'Old Thistle', affix: 'shielded' }, 5), st = t.take('__lead', q);
  t.kill(t.husk(3, 0)); t.kill(t.husk(3, 0)); t.run(1.2);
  ok(!t.w.enemies.some((e) => e.qLead === '__lead'), 'no leader before three of five');
  t.kill(t.husk(3, 0)); t.run(1.2);
  const L = t.w.enemies.find((e) => !e.dead && e.qLead === '__lead');
  ok(L && L.rare === 'Old Thistle' && L.elite && L.elite[0] === 'shielded' && L.aggro, 'after three, the leader comes: named, with its trick, coming for you', L ? `${L.rare} ${L.elite}` : 'none');
  ok(L && L.maxHp >= TWIST.leaderHp * 0.9 * t.w.spawnEnemy('grunt', { x: 0, z: 0, level: L.level }).maxHp, 'with more health than the rest');
  t.run(1.2);
  ok(t.w.enemies.filter((e) => !e.dead && e.qLead === '__lead').length === 1, 'only one at a time');
  ok(t.evs.some((v) => v.type === 'questTwist' && v.what === 'leader' && v.name === 'Old Thistle'), 'its arrival is announced');
  ok(/Beat old Thistle \(Shielded\) · .*here now|Beat Old Thistle \(Shielded\).*here now/i.test(twistText(t.w, '__lead', q, st)), 'the tracker names it and its trick', twistText(t.w, '__lead', q, st));
  t.kill(L);
  ok(st.t === 1 && st.n === 4, 'beating it counts (and as one of them)', `${st.t} ${st.n}`);
  t.kill(t.husk(3, 0));
  ok(st.s === 'ready', 'the last kill makes it ready');
  delete QUESTS.__lead;
}
// ---- a thief
{
  const t = setup(), q = fake({ kind: 'thief', name: 'The Hat Thief' }, 4), st = t.take('__thief', q);
  t.kill(t.husk(3, 0)); t.kill(t.husk(3, 0)); t.run(1.2);
  const T1 = t.w.enemies.find((e) => !e.dead && e.qThief === '__thief');
  ok(T1 && T1.rare === 'The Hat Thief', 'after half the kills the thief turns up, named', T1 ? T1.rare : 'none');
  ok(T1 && Math.hypot(T1.x - t.p.x, T1.z - t.p.z) > 12, 'some way off, so it can be chased');
  t.p.x = T1.x - 6; t.p.z = T1.z; t.run(0.2);
  ok(T1.fleeing, 'it bolts when you come near');
  T1.lifeT = 0.05; t.run(0.2);
  ok(T1.dead && T1.escaped && st.got && !(st.t > 0), 'and gets away if not caught in time');
  ok(t.evs.some((v) => v.type === 'questTwist' && v.what === 'escaped') && !t.evs.some((v) => v.type === 'thiefEscape'), "it says it will be back (not the Wishthief's line)");
  t.run(TWIST.back - 2);
  ok(!t.w.enemies.some((e) => !e.dead && e.qThief === '__thief'), 'not straight back');
  t.run(3.5);
  const T2 = t.w.enemies.find((e) => !e.dead && e.qThief === '__thief');
  ok(!!T2, 'but back after a while');
  t.kill(T2);
  ok(st.t === 1, 'caught');
  t.kill(t.husk(3, 0));
  ok(st.s === 'ready', 'and the kills done, ready', `${st.n} ${st.s}`);
  delete QUESTS.__thief;
}
// ---- an old save: a quest taken before, with more kills than it needs now and no twist done
{
  const t = setup(), st = t.take('spit');
  st.n = 9;
  t.w.questEvent('kill', t.husk(3, 0));
  ok(st.s === 'active', 'an old quest with its old kills still waits for its twist');
  t.p.quests.imps = { s: 'ready', n: 15 };
  t.run(1.2);
  ok(t.p.quests.imps.s === 'ready', 'and one already ready stays ready');
}
// ---- (2.61.1) the way out for someone who cannot do the trick: twice the kills again
{
  const t = setup(), st = t.take('road'), need = QUESTS.road.goal.kill;
  for (let i = 0; i < need; i++) t.w.questEvent('kill', t.husk(3, 0));
  ok(st.s === 'active' && /or bring down 12 more/.test(twistText(t.w, 'road', QUESTS.road, st)), 'the kills done, the parries not: it waits, and says the other way', twistText(t.w, 'road', QUESTS.road, st));
  for (let i = 0; i < need * 2 - 1; i++) t.w.questEvent('kill', t.husk(3, 0));
  ok(st.s === 'active', 'not before twice as many again');
  t.w.questEvent('kill', t.husk(3, 0));
  ok(st.s === 'ready', 'then it is let go, and the story goes on', `${st.s} x ${st.x}`);
  const l = t.take('l_wake'); l.n = 4; for (let i = 0; i < 30; i++) t.w.questEvent('kill', t.husk(3, 0));
  ok(l.s === 'active', 'a leader is still to be beaten');
}
// ---- the words
{
  const t = setup();
  const blank = Object.entries(QUESTS).filter(([, q]) => q.twist).filter(([id, q]) => !twistText(t.w, id, q, { t: 0, n: 0 })).map(([id]) => id);
  ok(blank.length === 0, 'every twist has a line for the tracker', blank.join(', '));
  ok(twistNeed(QUESTS.l_sash) === 6 && twistNeed(QUESTS.l_wake) === 1, 'a streak needs its length; a leader, one');
}
console.log(`questtwist: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
