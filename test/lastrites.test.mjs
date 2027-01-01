// (2.15.0) Last Rites: harder the more the enemy has lost; a kill carries the Rogue on by herself to the next (up to four).
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const mk = () => { const w = new World({ seed: 2, mode: 'explore', cls: 'rogue', save: { v: 2, level: 25 } }); w.player.job1 = true; w.recalcStats(); w.command({ type: 'autoTalents' }); w.step(CONFIG.TICK); w.loadMap('greenwood', 'town'); w.map.safe = false; for (const e of w.enemies) e.dead = true; return w; };
const foe = (w, dx, dz, hp) => { const p = w.player, e = w.spawnEnemy('grunt', { level: 20 }); e.x = e.px = p.x + dx; e.z = e.pz = p.z + dz; e.maxHp = 1e6; e.hp = hp; e.atkCd = 99; e.speed = 0; e.state = 'recover'; e.t = 1e9; return e; };
const run = (w, s) => { for (let i = 0; i < s * 60; i++) { w.player.hp = w.player.stats.maxHp; w.step(CONFIG.TICK); } };
ok(true, 'loaded');
{
  const w = mk(), p = w.player;
  const full = foe(w, 5, 0, 1e6);
  p.cd.r = 0; p.mp = 1e6; w.command({ type: 'cast', sure: true, slot: 'r', x: full.x, z: full.z }); run(w, 0.6);
  const dFull = 1e6 - full.hp;
  const w2 = mk(), p2 = w2.player;
  const half = foe(w2, 5, 0, 5e5);
  p2.cd.r = 0; p2.mp = 1e6; w2.command({ type: 'cast', sure: true, slot: 'r', x: half.x, z: half.z }); run(w2, 0.6);
  const dHalf = 5e5 - half.hp;
  ok(dFull > 0 && dHalf > dFull * 1.3, 'harder on an enemy that has lost half', `${Math.round(dFull)} ${Math.round(dHalf)}`);
}
{
  const w = mk(), p = w.player;
  const a = foe(w, 5, 0, 1), b = foe(w, 9, 0, 1), c = foe(w, 13, 2, 1), far = foe(w, 40, 0, 1);
  p.cd.r = 0; p.mp = 1e6; w.command({ type: 'cast', sure: true, slot: 'r', x: a.x, z: a.z }); run(w, 2);
  ok(a.dead && b.dead && c.dead, 'a kill carries her on to the next, and the next');
  ok(!far.dead, 'never to one far off');
  ok(p.cd.r > w.abilityCooldown('r') - 3, 'its wait is not given back', p.cd.r);
}
console.log(`last rites: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
