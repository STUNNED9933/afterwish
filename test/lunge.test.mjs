// (2.15.5) The Q lunge (sim/lunge.js): a melee Q pressed at a foe just out of reach lunges in, and the Q follows.
// Run with: node test/lunge.test.mjs
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { LUNGE } from '../src/sim/lunge.js';
import { geared } from './balance.mjs';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) { pass++; console.log('PASS ' + name); } else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
function setup(cls, spec, d, opts = {}) {
  const w = new World({ seed: 1, mode: 'explore', cls, save: geared(cls, 60, 2) });
  w.step(CONFIG.TICK);
  if (spec) { w.command({ type: 'chooseSpec', id: spec }); w.step(CONFIG.TICK); w.command({ type: 'autoTalents' }); w.step(CONFIG.TICK); }
  w.loadMap('hollow', 'town'); w.enemies.length = 0; if (!opts.wall) w.obstacles.length = 0;
  const p = w.player; p.x = p.px = 0; p.z = p.pz = 0; p.cd.q = 0;
  const e = w.spawnEnemy('grunt', { level: 60, x: d, z: 0 }); e.x = e.px = d; e.z = e.pz = 0; e.state = 'idle'; e.speed = 0; e.atkCd = 99; e.hp = e.maxHp = 1e7;
  if (opts.wall) { w.obstacles.length = 0; w.obstacles.push({ x: d / 2, z: 0, r: 0.8, kind: 'rock' }); }
  const ev = [];
  const run = (n) => { for (let i = 0; i < n; i++) { w.step(CONFIG.TICK); ev.push(...w.events); w.events.length = 0; } };
  return { w, p, e, ev, run };
}
{
  const A = setup('warrior', 'berserker', 6.5);
  A.w.command({ type: 'cast', sure: true, slot: 'q', x: A.e.x, z: A.e.z }); A.run(1);
  ok(A.p.dash && A.p.dash.thenQ && A.ev.some((v) => v.type === 'cast' && v.lunge), 'a Berserker\'s Q at a foe 6.5 m off (reach 4) lunges in', JSON.stringify(A.p.dash));
  A.run(30);
  ok(A.p.x > 3 && A.e.hp < A.e.maxHp, 'it lands near the foe and the Q strikes it', `x ${A.p.x.toFixed(2)} lost ${A.e.maxHp - A.e.hp}`);
}
{
  const A = setup('warrior', null, 3.5);
  A.w.command({ type: 'cast', sure: true, slot: 'q', x: A.e.x, z: A.e.z }); A.run(1);
  ok(!A.ev.some((v) => v.type === 'cast' && v.lunge) && Math.abs(A.p.x) < 0.3, 'in reach: no lunge, the Q at once');
}
{
  const A = setup('warrior', 'berserker', 4 + LUNGE.max + 3);
  A.w.command({ type: 'cast', sure: true, slot: 'q', x: A.e.x, z: A.e.z }); A.run(20);
  ok(!A.ev.some((v) => v.type === 'cast' && v.lunge) && Math.abs(A.p.x) < 0.5, `too far (more than ${LUNGE.max} m past the reach): no lunge`, A.p.x.toFixed(2));
}
{
  const A = setup('archer', 'sharpshooter', 8);
  A.w.command({ type: 'cast', sure: true, slot: 'q', x: A.e.x, z: A.e.z }); A.run(20);
  ok(!A.ev.some((v) => v.type === 'cast' && v.lunge), 'a ranged hero never lunges');
}
{
  const A = setup('warrior', 'bulwark', 11);
  A.w.command({ type: 'cast', sure: true, slot: 'q', x: A.e.x, z: A.e.z }); A.run(20);
  ok(!A.ev.some((v) => v.type === 'cast' && v.lunge), `a Q that already reaches ${LUNGE.longReach} m or more (the Bulwark's 9 m cleave) does not lunge`);
}
{
  const A = setup('warrior', 'berserker', 6.5, { wall: true });
  A.w.command({ type: 'cast', sure: true, slot: 'q', x: A.e.x, z: A.e.z }); A.run(20);
  ok(!A.ev.some((v) => v.type === 'cast' && v.lunge), 'never through a rock in the way');
}
{
  const A = setup('warrior', 'berserker', 6.5);
  const mp = A.p.mp;
  A.w.command({ type: 'cast', sure: true, slot: 'q', x: A.e.x, z: A.e.z }); A.run(1);
  ok(A.p.dash && A.p.mp === mp, 'nothing is spent until the Q itself goes off', `${mp} -> ${A.p.mp}`);
}
console.log(`lunge: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
