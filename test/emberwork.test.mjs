// (2.83.0) The Pyromancer reworked (sim/emberwork.js). node test/emberwork.test.mjs
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { realmHero } from '../src/sim/realmhero.js';
let good = 0; const bad = [], ok = (c, w) => { if (c) good++; else bad.push(w); };
const make = (level = 60, seed = 5) => { const w = new World({ seed, mode: 'explore', cls: 'mage', save: realmHero({ cls: 'mage', spec: 'pyromancer', level, gear: 'typical', story: 'done' }) }), p = w.player; w.loadMap('greenwood', 'town'); w.enemies.length = 0; w.obstacles = []; p.x = p.px = 0; p.z = p.pz = 0; w.manaCost = () => 0; return w; };
const ev = [], run = (w, s) => { for (let i = 0; i < Math.round(s / CONFIG.TICK); i++) { w.player.hp = Math.max(1, w.player.hp); w.step(CONFIG.TICK); for (const e of w.events) ev.push(e); w.events.length = 0; } };
const foe = (w, dx, dz, kind = 'grunt') => { const p = w.player, e = w.spawnEnemy(kind, { x: p.x + dx, z: p.z + dz, level: 100 }); e.maxHp = e.hp = 1e15; e.noAcquire = true; e.def = Object.assign({}, e.def, { speed: 0 }); run(w, 1.2); e.x = e.px = p.x + dx; e.z = e.pz = p.z + dz; e.state = 'idle'; ev.length = 0; return e; };
const press = (w, slot, x, z) => w.command({ type: 'cast', slot, x, z, free: true });
const hits = (id) => ev.filter((e) => e.type === 'damage' && e.id === id).length;
{ const w = make(), f = foe(w, 6, 0), g = foe(w, 0, 10), far = foe(w, -13.5, 0), names = []; f.burnT = g.burnT = far.burnT = 0;
  names.push(w.kit.q.name); press(w, 'q', 1, 0); run(w, 0.5); ok(hits(f.id) > 0 && hits(g.id) > 0 && hits(far.id) === 0, 'a lash to everybody near'); const cast = () => ev.filter((e) => e.type === 'cast' && e.slot === 'q').pop();
  names.push(w.kit.q.name); press(w, 'q', 1, 0); run(w, 0.5); ok(cast().fx === 'rollfire', 'a ring of fire'); w.addBurn(far, 3); ev.length = 0;
  names.push(w.kit.q.name); press(w, 'q', 1, 0); run(w, 0.5); ok(cast().fx === 'allup' && cast().pts.length === 3 && hits(far.id) > 0, `everything burning goes up, 13.5 m off too: ${cast().pts && cast().pts.length}`); ok(new Set(names).size === 3, names.join()); }
{ const w = make(), f = foe(w, 6, 0), g = foe(w, 9, 3), h = foe(w, 12, 0); ev.length = 0; press(w, 'z', 6, 0); run(w, 1.6); ok(w.player.fly && w.player.fly.n >= 3 && hits(f.id) && hits(g.id) && hits(h.id), `it goes from one to the next: ${w.player.fly && w.player.fly.n}`); const n = w.player.fly.n, at = w.enemyById(w.player.fly.to), hp = at.hp; press(w, 'z', 0, 0); run(w, 0.05); ok(!w.player.fly && at.hp < hp, 'pressed again it goes off where it is'); ok(ev.some((e) => e.sig === 'firefly' && e.k === 'burst' && e.n === n), 'the harder the more it has bitten'); }
{ const w = make(), f = foe(w, 6, 0); press(w, 'z', 6, 0); run(w, 4); ok(!w.player.fly && ev.filter((e) => e.sig === 'firefly' && e.k === 'burst' && e.n === 7).length === 1, 'one enemy alone: seven bites, and it goes off by itself'); ok(f.burnStacks > 10, `and it burns: ${f.burnStacks}`); }
{ const w = make(200), p = w.player; for (let i = 0; i < 5; i++) foe(w, 4 + i, i - 2); const S = ['q', 'z', 'e', 'x', 'w', 'c', 'b1', 'b2', 'b3', 'en1', 'en2', 'r', 'fifth']; for (let i = 0; i < 1000; i++) { press(w, S[(i * 7) % S.length], (i * 13) % 20 - 10, (i * 5) % 20 - 10); run(w, 0.05); ok(Number.isFinite(p.x) && Number.isFinite(p.hp) && w.enemies.every((e) => Number.isFinite(e.hp)), 'sound'); if (bad.length > 5) break; }
  p.fly = p.fly || { slot: 'z', to: 0, n: 0, x: 0, z: 0, next: 1e9 }; w.loadMap('greenwood', 'town'); ok(!p.fly, 'nothing of hers crosses to another map'); }
for (const b of bad) console.log('FAIL', b); console.log(`emberwork: ${good} passed, ${bad.length} failed`); process.exit(bad.length ? 1 : 0);
