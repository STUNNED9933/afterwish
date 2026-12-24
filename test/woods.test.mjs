// (2.50.1) Enemies come round trees and rocks. Ko Ko, 25 December 2026: "they often get stuck between trees making the fight trivial."
// A hero keeps moving from tree to tree for 40 s with a Rare of each kind after them; before this, a Crusher stood wedged for up to 8 s at a time and a golem for 16.
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const T = CONFIG.TICK;
const world = (map, seed) => { const w = new World({ seed, mode: 'explore', cls: 'warrior', save: { v: 2, level: 60 } }); w.loadMap(map, 'town'); w.step(T); w.enemies.length = 0; w.spawnT = 1e9; w.hitPlayer = () => 'hit'; w.player.autoAttack = false; return w; };
for (const [map, type] of [['greenwood', 'grunt'], ['greenwood', 'brute'], ['oldgrowth', 'brute'], ['hollow', 'golem'], ['frost', 'wolf'], ['dunes', 'golem'], ['copperleaf', 'barkman']]) {
  let tried = 0, wedged = 0, worst = 0;
  for (let s = 0; s < 4; s++) {
    const w = world(map, 100 + s), p = w.player;
    const ob = w.obstacles.filter((o) => !o.soft && o.shape !== 'box' && Math.hypot(o.x, o.z) < w.radius - 16 && !w.inTown({ x: o.x, z: o.z })), spots = [];
    for (let i = 0; i < 9; i++) {
      const o = ob[(s * 37 + i * 11) % ob.length], near = ob.filter((q) => Math.hypot(q.x - o.x, q.z - o.z) < 14), q = near[(i * 7) % near.length];
      for (let h = 0; h < 24; h++) { const a = i + h * 0.8, r = q.r + 0.7 + h * 0.1, x = q.x + Math.cos(a) * r, z = q.z + Math.sin(a) * r; if (!w.solidAt(x, z, 0.5)) { spots.push({ x, z }); break; } }
    }
    p.x = p.px = spots[0].x; p.z = p.pz = spots[0].z;
    const e = w.spawnEnemy(type, { x: spots[0].x + 10, z: spots[0].z, level: 20 }); e.radius *= 1.35; e.maxHp = e.hp = 1e12; e.home = null; e.aggro = true; e.state = 'chase';
    let k = 1, run = 0, hx = e.x, hz = e.z, c = 0;
    for (let t = 0; t < 40; t += T) {
      if (!p.moveTarget && k < spots.length && t > k * 4) { w.command({ type: 'move', x: spots[k].x, z: spots[k].z }); k++; }
      p.hp = p.stats.maxHp; w.step(T); w.events.length = 0;
      if (++c < 30) continue;
      const m = Math.hypot(e.x - hx, e.z - hz) / (30 * T), d = Math.hypot(e.x - p.x, e.z - p.z); hx = e.x; hz = e.z; c = 0;
      if (e.state !== 'chase' || d <= e.def.attacks[0].trigger + 0.3) { run = 0; continue; }
      tried++; if (m < e.def.speed * 0.33) { wedged++; run += 30 * T; worst = Math.max(worst, run); } else run = 0;
    }
  }
  ok(worst <= 1.6, `${map}: a rare ${type} is never held for longer than a moment (worst ${worst.toFixed(1)} s of ${tried * 0.5} s hunting)`);
}
{ // the same seed walks the same way
  const run = () => { const w = world('greenwood', 7), p = w.player, o = w.obstacles.find((q) => !q.soft && q.shape !== 'box' && Math.hypot(q.x, q.z) > 20); p.x = p.px = o.x - o.r - 1; p.z = p.pz = o.z; const e = w.spawnEnemy('brute', { x: o.x + o.r + 9, z: o.z + 0.2, level: 10 }); e.home = null; e.aggro = true; e.state = 'chase'; for (let i = 0; i < 400; i++) w.step(T); return `${e.x},${e.z}`; };
  ok(run() === run(), 'the way round is the same for the same seed');
}
{ // a pack of forty hunting one hero costs little: one field between them
  const w = world('oldgrowth', 3), p = w.player; p.x = p.px = 0; p.z = p.pz = -30; for (let i = 0; i < 40; i++) { const e = w.spawnEnemy('grunt', { x: Math.cos(i) * 20, z: -30 + Math.sin(i) * 20, level: 5 }); e.home = null; e.aggro = true; }
  const t0 = process.hrtime.bigint(); for (let i = 0; i < 300; i++) { p.hp = p.stats.maxHp; p.x += 0.05; w.step(T); w.events.length = 0; } const ms = Number(process.hrtime.bigint() - t0) / 1e6 / 300;
  console.log(`  forty hunting: ${ms.toFixed(2)} ms a step`); ok(ms < 8, `forty hunters fit in a step (${ms.toFixed(2)} ms)`);
}
console.log(`woods: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
