// (2.89.0) The Frostbinder's kit made again (sim/rimework.js): blocks that slide, an orb over her head, an icicle that topples, a ring skated round them. node test/rimework.test.mjs
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { realmHero } from '../src/sim/realmhero.js';
import { RIME } from '../src/sim/rimework.js';
let good = 0; const bad = [], ok = (c, w) => { if (c) good++; else bad.push(w); };
const make = (level = 100) => { const w = new World({ seed: 5, mode: 'explore', cls: 'mage', save: realmHero({ cls: 'mage', spec: 'frostbinder', level, gear: 'typical', story: 'done' }) }), p = w.player; w.loadMap('greenwood', 'town'); w.enemies.length = 0; w.obstacles = []; p.x = p.px = 0; p.z = p.pz = 0; w.step(CONFIG.TICK); p.autoAttack = false; return w; };
const ev = [], run = (w, s) => { for (let i = 0; i < Math.round(s / CONFIG.TICK); i++) { w.player.hp = Math.max(w.player.stats.maxHp * 0.5, w.player.hp); w.step(CONFIG.TICK); for (const e of w.events) ev.push(e); w.events.length = 0; } };
const foe = (w, dx, dz, boss = false) => { const p = w.player, e = w.spawnEnemy('grunt', { x: p.x + dx, z: p.z + dz, level: 100 }); e.maxHp = e.hp = 1e15; e.noAcquire = true; e.def = Object.assign({}, e.def, { speed: 0, ...(boss ? { boss: true } : {}) }); e.state = 'idle'; run(w, 1.2); e.x = e.px = p.x + dx; e.z = e.pz = p.z + dz; e.state = 'idle'; e.stunT = 0; return e; };
const press = (w, slot, x, z) => w.command({ type: 'cast', sure: true, slot, x, z, free: true }), aim = (w, x, z) => w.command({ type: 'aim', x, z }), sig = (s, k) => ev.filter((e) => e.type === 'sig' && e.sig === s && (!k || e.k === k)), lost = (e) => 1e15 - e.hp, hyp = Math.hypot, fresh = (w) => { for (const k in w.player.cd) w.player.cd[k] = 0; };
{ // W: freeze them, send them
  const w = make(), p = w.player, a = foe(w, 5, 0.6), b = foe(w, 6, -1.4), c = foe(w, 12, 0.6), side = foe(w, 0, 7); ev.length = 0; press(w, 'z', 6, 0); run(w, 0.2); ok(w.isBlock(a) && w.isBlock(b) && !w.isBlock(side) && p.stone, 'everything before her freezes, and the stone stands there'); const x0 = a.x, hc = lost(c);
  press(w, 'z', 14, 0); run(w, 0.8); ok(a.x > x0 + 3 && lost(c) > hc && c.x > 13 && !p.stone, `sent: they slide, and knock the next one on: ${[a.x, b.x, c.x].map((v) => v.toFixed(1))}`); run(w, 1.2); ok(sig('rime', 'break').length >= 3 && !p.slides, `and break: ${sig('rime', 'break').length}`); ok(p.cd.z > 1, 'one wait for both presses');
  const q = make(), big = foe(q, 5, 0, true); ev.length = 0; press(q, 'z', 5, 0); run(q, 0.2); const h = lost(big); ok(!q.isBlock(big), 'a boss does not freeze'); press(q, 'z', 5, 0); run(q, 0.6); ok(lost(big) > h * 1.5 && Math.abs(big.x - 5) < 0.2, 'the stone breaks on it, and it stays where it is'); const z = make(); foe(z, 5, 0); press(z, 'z', 5, 0); run(z, 3); ok(!z.player.stone && !z.player.sigRe, 'left alone the stone breaks by itself');
}
{ // Q, the third: sends on what is frozen
  const w = make(), a = foe(w, 6, 0); for (let i = 0; i < 2; i++) { press(w, 'q', 6, 0); run(w, 0.6); } w.iceBlock(a, 3, 'z'); const x0 = a.x; press(w, 'q', 6, 0); run(w, 0.8); ok(a.x > x0 + 5, `the Glacier Spear sends a block on: ${a.x.toFixed(1)}`);
}
{ // A: the orb over her head
  const w = make(), p = w.player, a = foe(w, 7, 0), b = foe(w, -6, 3), far = foe(w, 0, 20); ev.length = 0; press(w, 'w', 0, 0); run(w, 1); ok(lost(a) > 0 && lost(b) > 0 && lost(far) === 0, 'shards at whoever is near'); w.command({ type: 'move', x: 0, z: 10 }); run(w, 1.4); const o = w.orbOf(); ok(o && hyp(o.x - p.x, o.z - p.z) < 0.3 && p.z > 5 && lost(far) > 0, 'it goes where she goes'); press(w, 'w', 0, 20); run(w, 0.8); ok(!w.orbOf() && w.isBlock(far) && sig('forb', 'burst').length === 1, 'thrown, it shatters and freezes them'); ok(!p.sigRe, 'and that is the end of it');
  const q = make(); const e = foe(q, 9, 0); ev.length = 0; press(q, 'w', 0, 0); run(q, RIME.orb.secs + 1.2); ok(!q.orbOf() && sig('forb', 'burst').length === 1 && Math.abs(sig('forb', 'burst')[0].x - e.x) < 1.5, 'left alone it falls on the nearest');
}
{ // S: the icicle
  const w = make(), p = w.player, a = foe(w, 8, 0), b = foe(w, 8, 7), side = foe(w, 14, 5); ev.length = 0; press(w, 'c', 8, 0); run(w, 0.4); ok(lost(a) > 0 && p.prisms && p.prisms.length === 1, 'it falls, and stands'); const hs = lost(side); press(w, 'q', 9, 0); run(w, 0.5); ok(sig('prism', 'split').length === 1 && lost(side) > hs, 'a lance splits on it'); const hb = lost(b); fresh(w); press(w, 'c', 8, 9); run(w, 0.6); ok(!p.prisms && lost(b) > hb && w.isBlock(b) && sig('prism', 'crash').length === 1 && p.cd.c < 0.1, 'again: it topples where she points, and freezes what it falls on');
}
{ // R: a ring skated round somebody
  const w = make(), p = w.player, a = foe(w, 3.4, 0.2); a.x = 0; a.z = 3.6; ev.length = 0; press(w, 'x', 6, 0); run(w, 0.05); for (let i = 0; i < 70 && p.ride; i++) { const u = Math.atan2(p.z - 3.6, p.x) + 0.7; aim(w, Math.cos(u) * 3.6, 3.6 + Math.sin(u) * 3.6); run(w, 1 / 30); } ok(sig('ice', 'ring').length === 1 && sig('ice', 'ring')[0].n === 1 && w.isBlock(a), `skated round, it is frozen: ${sig('ice', 'ring').length}, ${p.ride ? p.ride.pts.length : 'done'}`); ok(!p.ride && sig('ice', 'shatter').length === 1, 'and the track shatters');
  const q = make(), pp = q.player; foe(q, 20, 20); ev.length = 0; press(q, 'x', 9, 0); for (let i = 0; i < 40; i++) { aim(q, 30, 0); run(q, 1 / 30); } ok(!sig('ice', 'ring').length && pp.x > 9, 'straight on: no ring');
}
{ // D: again, it breaks now; F: jaws; X: the dome goes with her
  const w = make(), p = w.player, a = foe(w, 7, 0), b = foe(w, 9, 1); press(w, 'b1', 7, 0); run(w, 0.4); ok(a.iceT > 3 && p.sigRe && p.sigRe.ice === a.id, 'held for four seconds'); press(w, 'q', 7, 0); run(w, 0.4); const h = lost(b); press(w, 'b1', 7, 0); run(w, 0.2); ok(!(a.iceT > 0) && lost(b) > h, 'again: it breaks now');
  const j = make(), c = foe(j, 8, 0), d = foe(j, 14, 0); press(j, 'b2', 8, 0); run(j, 0.9); ok(j.isBlock(c) && !j.isBlock(d), 'the jaws freeze what they shut on');
  const x = make(220); x.practice = true; foe(x, 4, 0); press(x, 'en1', 4, 0); run(x, 0.3); x.command({ type: 'move', x: 0, z: 8 }); run(x, 1.3); const D = x.enlMine('dome')[0]; ok(D && hyp(D.x - x.player.x, D.z - x.player.z) < 0.3 && x.player.z > 5, 'her dome goes where she goes');
}
if (bad.length) console.log(bad.map((b) => 'FAIL ' + b).join('\n')); console.log(`the Frostbinder's ice: ${good} passed, ${bad.length} failed`); process.exit(bad.length ? 1 : 0);
