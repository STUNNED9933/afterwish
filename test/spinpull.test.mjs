// (2.14.21) Whirlwind draws in what stands near its edge (CONFIG.SPIN_PULL): never a boss, never closer than arm's length.
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const w = new World({ seed: 4, mode: 'explore', cls: 'warrior', save: { v: 2, level: 40 } });
w.command({ type: 'chooseSpec', id: 'berserker' }); w.step(CONFIG.TICK); w.command({ type: 'autoTalents' }); w.step(CONFIG.TICK);
ok(w.kit.w && w.kit.w.type === 'spin', 'the Berserker\'s W is Whirlwind');
w.loadMap('frost', 'town'); w.map.safe = false; for (const e of w.enemies) e.dead = true;
const p = w.player;
const foe = w.spawnEnemy('grunt', { level: 40 }); foe.x = foe.px = p.x + 6.5; foe.z = foe.pz = p.z; foe.maxHp = foe.hp = 1e9; foe.atkCd = 99; foe.speed = 0; foe.state = 'recover'; foe.t = 1e9;
const far = w.spawnEnemy('grunt', { level: 40 }); far.x = far.px = p.x - 12; far.z = far.pz = p.z; far.maxHp = far.hp = 1e9; far.atkCd = 99; far.speed = 0; far.state = 'recover'; far.t = 1e9;
const boss = w.spawnEnemy('boss', { level: 40 }); boss.x = boss.px = p.x; boss.z = boss.pz = p.z + 6.5; boss.atkCd = 99; boss.speed = 0; boss.state = 'recover'; boss.t = 1e9;
const d0 = Math.hypot(foe.x - p.x, foe.z - p.z), b0 = [boss.x, boss.z], f0 = [far.x, far.z], p0 = [p.x, p.z];
p.cd.w = 0; p.mp = 1e6;
w.command({ type: 'cast', sure: true, slot: 'w', x: p.x + 1, z: p.z });
let minD = d0;
for (let i = 0; i < 60 * 3; i++) { p.hp = p.stats.maxHp; w.step(CONFIG.TICK); minD = Math.min(minD, Math.hypot(foe.x - p.x, foe.z - p.z)); }
ok(minD < d0 - 1.5, 'an enemy near the edge is drawn in', `${d0.toFixed(2)} -> ${minD.toFixed(2)}`);
ok(minD >= foe.radius + p.radius + 0.5, '...never closer than arm\'s length', minD.toFixed(2));
ok(Math.hypot(boss.x - b0[0], boss.z - b0[1]) < 0.05, 'a boss is not moved', `${Math.hypot(boss.x - b0[0], boss.z - b0[1])}`);
ok(Math.hypot(far.x - f0[0], far.z - f0[1]) < 0.05, 'one far from the edge is not moved', `${Math.hypot(far.x - f0[0], far.z - f0[1])} hero moved ${Math.hypot(p.x - p0[0], p.z - p0[1]).toFixed(2)}`);
console.log(`spin pull: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
