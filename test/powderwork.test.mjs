// (2.83.0) The Corsair reworked (sim/powderwork.js). node test/powderwork.test.mjs
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { realmHero } from '../src/sim/realmhero.js';
let good = 0; const bad = [], ok = (c, w) => { if (c) good++; else bad.push(w); };
const make = (level = 100, seed = 5) => { const w = new World({ seed, mode: 'explore', cls: 'rogue', save: realmHero({ cls: 'rogue', spec: 'corsair', level, gear: 'typical', story: 'done' }) }), p = w.player; w.loadMap('greenwood', 'town'); w.enemies.length = 0; w.obstacles = []; p.x = p.px = 0; p.z = p.pz = 0; w.manaCost = () => 0; return w; };
const ev = [], run = (w, s) => { for (let i = 0; i < Math.round(s / CONFIG.TICK); i++) { w.player.hp = Math.max(1, w.player.hp); w.step(CONFIG.TICK); for (const e of w.events) ev.push(e); w.events.length = 0; } };
const foe = (w, dx, dz, kind = 'grunt') => { const p = w.player, e = w.spawnEnemy(kind, { x: p.x + dx, z: p.z + dz, level: 100 }); e.maxHp = e.hp = 1e15; e.noAcquire = true; e.def = Object.assign({}, e.def, { speed: 0 }); run(w, 1.2); e.x = e.px = p.x + dx; e.z = e.pz = p.z + dz; e.state = 'idle'; ev.length = 0; return e; };
const press = (w, slot, x, z) => w.command({ type: 'cast', sure: true, slot, x, z, free: true });
const lost = (e) => 1e15 - e.hp;
{ // Q: a shot, two from the hip, the blunderbuss
  const w = make(60), p = w.player, f = foe(w, 5, 0), g = foe(w, 5, 6), names = [];
  names.push(w.kit.q.name); press(w, 'q', f.x, f.z); run(w, 0.5); const h1 = lost(f); ok(h1 > 0 && lost(g) === 0 && (w.casks || []).length === 1, `one shot, one cask: ${(w.casks || []).length}`);
  names.push(w.kit.q.name); press(w, 'q', f.x, f.z); run(w, 0.5); ok(lost(g) > 0 && lost(f) > h1 && w.casks.length === 3, `from the hip: both, a cask under each: ${w.casks.length}`);
  names.push(w.kit.q.name); const h2 = lost(f); press(w, 'q', f.x, f.z); run(w, 0.8); ok(w.casks.length === 0, `the blunderbuss sets off what it reaches: ${w.casks.length} left`); ok(lost(f) - h2 > h1 * 2, 'and is the great one'); ok(new Set(names).size === 3, names.join());
}
{ // W: poured, and lit three ways; it lights casks beside it; left alone it lights itself
  for (const how of ['press', 'shot', 'left']) {
    const w = make(60), f = foe(w, 6, 0), far = foe(w, 11, 0); if (how !== 'shot') w.job3Cask(far, 1000); press(w, 'z', 9, 0); run(w, 0.3); const a = lost(f); ok(w.player.powder && a > 0 && f.slow > 0, `${how}: poured`);
    if (how === 'press') press(w, 'z', 9, 0); if (how === 'shot') press(w, 'q', f.x, f.z); run(w, how === 'left' ? 4.6 : 1); ok(!w.player.powder && lost(f) > a * 2 && lost(far) > 0, `${how}: it burns`); if (how !== 'shot') ok(w.casks.length === 0, `${how}: and the cask at the end of it goes up`);
  }
}
{ // S: three rounds where she aims, the last the great one; what is left it fires itself; W and S stand at once
  const w = make(60), p = w.player, f = foe(w, 10, 0), k = foe(w, 0, 10); press(w, 'c', 5, 0); run(w, 0.4); ok(p.gun && p.gun.left === 2, 'set down, and the first is away'); press(w, 'z', 0, -9); run(w, 0.2); ok(p.powder && p.gun, 'her powder and her gun together');
  press(w, 'c', f.x, f.z); run(w, 0.5); const a = lost(f); ok(a > 0 && lost(k) === 0 && p.gun.left === 1, 'a round where she aims'); press(w, 'c', k.x, k.z); run(w, 0.5); ok(lost(k) > a * 1.5 && !p.gun, `the last, another way and twice as hard: ${(lost(k) / a).toFixed(2)}`);
  run(w, 2.2); p.cd.c = 0; press(w, "c", 5, 0); run(w, 9); ok(!p.gun && ev.filter((e) => e.sig === 'gun' && e.k === 'land').length >= 6, 'left alone it fires what it has');
}
{ // D: the coin
  let H = 0, T = 0; for (let s = 1; s < 13; s++) { const w = make(60, s), p = w.player, f = foe(w, 6, 2), g = foe(w, 6, -5), far = foe(w, -9, 0); press(w, 'b1', 6, 0); run(w, 0.3); ok(p.coin && lost(f) === 0, 'in the air'); const heads = p.coin.heads, cd = p.cd.b1; if (heads) H++; else T++; press(w, 'q', 6, 0); run(w, 0.1); ok(!p.coin && lost(f) > 0 && lost(g) > 0 && lost(far) === 0, 'it rings off to everybody round it'); const a = lost(f); run(w, 0.4); ok(heads ? lost(f) > a : p.cd.b1 < cd * 0.7, heads ? 'heads: twice' : 'tails: half the wait'); }
  ok(H > 0 && T > 0, `${H} heads, ${T} tails`); const w = make(60), f = foe(w, 6, 1); press(w, 'b1', 6, 0); run(w, 4); ok(!w.player.coin && lost(f) > 0, 'nobody shot it: it falls');
}
{ const w = make(60), p = w.player; let n = 0; press(w, 'w', 1, 0); run(w, 0.2); if (p.reroll) { press(w, 'w', 1, 0); run(w, 0.2); n = ev.filter((e) => e.type === 'dice').length; ok(n === 2 && !p.reroll && p.diceT > 9, `rolled once more: ${n}`); } else ok(p.diceCrit > 0 && p.diceDmg > 0, 'a six is kept'); }
{ const w = make(200), p = w.player; for (let i = 0; i < 5; i++) foe(w, 4 + i, i - 2); const S = ['q', 'z', 'e', 'x', 'w', 'c', 'b1', 'b2', 'b3', 'en1', 'en2', 'r', 'fifth']; for (let i = 0; i < 1200; i++) { press(w, S[(i * 7) % S.length], (i * 13) % 20 - 10, (i * 5) % 20 - 10); run(w, 0.05); ok(Number.isFinite(p.x) && Number.isFinite(p.hp) && w.enemies.every((e) => Number.isFinite(e.hp)), 'sound'); if (bad.length > 5) break; }
  p.coin = p.coin || { x: 0, z: 0 }; w.loadMap('greenwood', 'town'); ok(!p.coin && !p.gun && !p.powder, 'nothing of hers crosses to another map'); }
for (const b of bad) console.log('FAIL', b); console.log(`powderwork: ${good} passed, ${bad.length} failed`); process.exit(bad.length ? 1 : 0);
