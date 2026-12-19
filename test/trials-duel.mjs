// (2.6.9) A report: a hero of the trial's level, in gear of that level, against each job trial's leader.
// Ko Ko, 19 Dec 2026, of Old Quickfoot: "this guy is way too strong to beat for job advancements and not fun to fight".
//   node test/trials-duel.mjs [parrySkill]
import { rotHold } from '../src/sim/rotation.js';
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { QUESTS } from '../src/sim/story.js';
import { geared } from './balance.mjs';

const BAR = ['q', 'w', 'r', 'z', 'x', 'c', 'b1', 'b2', 'b3', 'a', 's', 'd', 'f'];
export function duel({ cls, quest, level, parrySkill = 0.5, seed = 3, minutes = 3, gearLevel = level }) {
  const q = QUESTS[quest];
  const save = geared(cls, gearLevel, 1, seed);
  save.level = level;
  save.job1 = true;
  save.quests = { job1call: { s: 'done', n: 1 }, ['job1_' + cls]: { s: 'done', n: 1 }, [quest]: { s: 'active', n: q.goal.kill, t: 0 } };
  const w = new World({ seed, mode: 'explore', cls, save });
  const p = w.player;
  if (w.tree()) { w.command({ type: 'autoTalents' }); w.step(CONFIG.TICK); }
  w.loadMap(q.goal.map, null);
  let r = seed * 7 + 1;
  const rnd = () => ((r = (r * 1664525 + 1013904223) >>> 0) / 4294967296);
  const out = { downs: 0, killedAt: null, seenAt: null, hurt: 0, leaderHp: 0 };
  let last = p.hp;
  const ranged = w.basic.range > 5;
  for (let tick = 0; tick < minutes * 3600; tick++) {
    const lead = w.enemies.find((e) => !e.dead && e.qLead === quest);
    if (lead && out.seenAt == null) { out.seenAt = tick / 60; out.leaderHp = lead.maxHp; out.heroHp = p.stats.maxHp; }
    let near = lead, nd = lead ? Math.hypot(lead.x - p.x, lead.z - p.z) : 1e9;
    if (!near) for (const e of w.enemies) { if (e.dead || e.def.boss) continue; const d = Math.hypot(e.x - p.x, e.z - p.z); if (d < nd) { nd = d; near = e; } }
    if (tick % 20 === 0 && near && p.targetId !== near.id) w.command({ type: 'attack', id: near.id });
    for (const e of w.enemies) {
      if (e.state !== 'windup') continue;
      const remain = e.dur - e.t;
      if (e.atk.parryable && e.atk.shape !== 'shot' && e.cue && p.parryT <= 0 && remain < 0.2 && rnd() < parrySkill) w.command({ type: 'parry' });
      if (!e.atk.parryable && remain < 0.3 && p.cd.e <= 0 && rnd() < parrySkill) w.command({ type: 'cast', slot: 'e', x: p.x + (p.x - e.x), z: p.z + (p.z - e.z) });
    }
    for (const pr of w.projectiles) if (pr.owner === 'enemy' && pr.parryable !== false && Math.hypot(pr.x - p.x, pr.z - p.z) < 2.2 && p.parryT <= 0 && rnd() < parrySkill) w.command({ type: 'parry' });
    if (near && nd < (ranged ? 12 : 4)) for (const k of BAR) if (w.kit[k] && !w.kit[k].passive && !rotHold(w, k) && !w.kit[k].toggleForm && p.cd[k] <= 0 && w.abilityUnlocked(k) && !(k === 'r' && w.kit.r && w.kit.r.toggle && p.frenzyOn)) { w.command({ type: 'cast', slot: k, x: near.x, z: near.z }); break; }
    if (p.hp < p.stats.maxHp * 0.4) w.command({ type: 'potion' });
    w.step(CONFIG.TICK);
    for (const ev of w.events) if (ev.type === 'playerDown') { out.downs++; if (out.seenAt == null) out.downsBefore = (out.downsBefore || 0) + 1; }
    w.events.length = 0;
    if (!p.dead && p.hp < last) out.hurt += (last - p.hp) / p.stats.maxHp;
    last = p.dead ? p.stats.maxHp : p.hp;
    if (out.seenAt != null && out.killedAt == null && !w.enemies.some((e) => !e.dead && e.qLead === quest)) { out.killedAt = tick / 60; break; }
  }
  out.fight = out.killedAt != null ? +(out.killedAt - out.seenAt).toFixed(1) : null;
  return out;
}

if (process.argv[1].endsWith('trials-duel.mjs')) {
  const skill = Number(process.argv[2] || 0.5), lag = Number(process.argv[3] || 0); // lag: gear this many levels below the hero's
  console.log(`each job trial's leader, a bot of the trial's level in plain gear of that level, parrying ${skill * 100}% of the time`);
  for (const [cls, quest, level] of [['warrior', 'job2_warrior', 30], ['archer', 'job2_archer', 30], ['rogue', 'job2_rogue', 30], ['mage', 'job2_mage', 30], ['warrior', 'job3', 60], ['archer', 'job3', 60], ['rogue', 'job3', 60], ['mage', 'job3', 60]]) {
    const rs = [1, 2, 3].map((seed) => duel({ cls, quest, level, parrySkill: skill, seed, gearLevel: Math.max(10, level - lag) }));
    const fights = rs.map((o) => (o.fight == null ? 'not beaten' : o.fight + ' s'));
    console.log(`${(quest + ' ' + cls).padEnd(22)} leader hp ${String(rs[0].leaderHp).padStart(6)} (hero ${rs[0].heroHp})  fight ${fights.join(', ').padEnd(30)} downs ${rs.map((o) => o.downs + (o.downsBefore ? `(${o.downsBefore} before)` : '')).join('/')}  health lost ${rs.map((o) => o.hurt.toFixed(1)).join('/')} bars`);
  }
}
