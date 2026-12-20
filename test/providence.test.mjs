// (2.15.0) Divine Providence: a tutorial's first start out in the world strikes the enemies near the hero from it (no
// reward), throws back what it cannot strike, and holds the hero still and safe until it ends; never near a boss,
// once a tutorial, and a capped time.
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const run = (w, s) => { for (let i = 0; i < s * 60; i++) w.step(CONFIG.TICK); };
const w = new World({ seed: 3, mode: 'explore', cls: 'warrior', save: { v: 2, level: 12 } });
w.loadMap('greenwood', 'town');
const p = w.player;
const e = w.enemies.find((x) => !x.dead && !x.def.boss);
p.x = p.px = e.x - 3; p.z = p.pz = e.z;
const near = () => w.enemies.filter((x) => !x.dead && Math.hypot(x.x - p.x, x.z - p.z) < 10).length;
ok(near() > 0, 'enemies near to begin with');
const exp0 = p.exp, lv0 = p.level;
let seen = null;
w.command({ type: 'providence', id: 'autopot' }); w.step(CONFIG.TICK);
for (const ev of w.events) if (ev.type === 'providence') seen = ev;
ok(seen && seen.struck.length > 0, 'its light strikes the enemies near', seen && seen.struck.length);
ok(near() === 0, 'none left near');
ok(p.exp === exp0 && p.level === lv0, 'no reward for them');
ok(p.provLock && p.tutorT > 20, 'the hero is held, and safe');
const x0 = p.x;
w.command({ type: 'move', x: p.x + 10, z: p.z }); run(w, 1);
ok(Math.abs(p.x - x0) < 0.01, 'a move is not taken while it holds');
w.command({ type: 'providence', on: false }); run(w, 0.1);
ok(!p.provLock && !(p.tutorT > 0), 'it ends with the tutorial');
w.command({ type: 'move', x: p.x + 10, z: p.z }); run(w, 1);
ok(Math.abs(p.x - x0) > 1, 'then the hero walks');
p.tut = [...(p.tut || []), 'gear'];
w.command({ type: 'providence', id: 'gear' }); w.step(CONFIG.TICK);
ok(!p.provLock, 'not for a tutorial already seen (a replay)');
{ // (2.15.4) a walk already set and auto-attack already choosing stop too (Ko Ko: "still walks around and attack");
  // a step that asks you to act (hold: false) frees you, still safe
  const v = new World({ seed: 5, mode: 'explore', cls: 'warrior', save: { v: 2, level: 12 } });
  v.loadMap('greenwood', 'town'); v.step(CONFIG.TICK);
  const q = v.player;
  v.command({ type: 'move', x: q.x + 30, z: q.z }); v.step(CONFIG.TICK);
  q.autoAcquire = true;
  v.command({ type: 'providence', id: 'combo' }); v.step(CONFIG.TICK);
  const x1 = q.x; run(v, 1);
  ok(Math.abs(q.x - x1) < 0.01 && !q.autoAcquire && !q.moveTarget, 'a walk set before, and auto-attack, stop while it holds', `${q.x - x1}`);
  v.command({ type: 'providence', id: 'combo', hold: false }); v.step(CONFIG.TICK);
  ok(!q.provLock && q.tutorT > 0 && q.autoAcquire, 'a step to act: free to move, still safe, auto-attack back as it was');
  v.command({ type: 'move', x: q.x + 10, z: q.z }); run(v, 1);
  ok(Math.abs(q.x - x1) > 1, 'and the hero walks');
  v.command({ type: 'providence', on: false }); v.step(CONFIG.TICK);
  ok(!(q.tutorT > 0) && !q.provFree, 'it ends with the tutorial');
}
// near a boss: refused
const b = new World({ seed: 3, mode: 'explore', cls: 'warrior', save: { v: 2, level: 12 } });
b.loadMap('greenwood', 'town');
const boss = b.spawnEnemy('boss', { level: 12 });
boss.x = boss.px = b.player.x + 6; boss.z = boss.pz = b.player.z;
b.command({ type: 'providence', id: 'autopot' }); b.step(CONFIG.TICK);
ok(!b.player.provLock && !boss.dead, 'never in a boss fight');
console.log(`providence: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
