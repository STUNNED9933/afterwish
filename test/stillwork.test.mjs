// (2.82.0) The Samurai reworked (sim/stillwork.js). node test/stillwork.test.mjs
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { realmHero } from '../src/sim/realmhero.js';
import { STILL, meets } from '../src/sim/stillwork.js';
let good = 0; const bad = [], ok = (c, w) => { if (c) good++; else bad.push(w); };
const make = (level = 100) => { const w = new World({ seed: 5, mode: 'explore', cls: 'warrior', save: realmHero({ cls: 'warrior', spec: 'samurai', level, gear: 'typical', story: 'done' }) }), p = w.player; w.loadMap('greenwood', 'town'); w.enemies.length = 0; w.camps = []; p.x = p.px = 0; p.z = p.pz = 0; p.mp = 1e9; w.manaCost = () => 0; w.step(CONFIG.TICK); return w; };
const run = (w, s) => { for (let i = 0; i < Math.round(s / CONFIG.TICK); i++) { w.player.hp = Math.max(1, w.player.hp); w.step(CONFIG.TICK); } };
const foe = (w, dx, dz, kind = 'grunt') => { const p = w.player, e = w.spawnEnemy(kind, { x: p.x + dx, z: p.z + dz, level: 100 }); e.maxHp = e.hp = 1e15; e.noAcquire = true; run(w, 1.2); e.x = e.px = p.x + dx; e.z = e.pz = p.z + dz; e.state = 'recover'; e.t = 1e9; return e; };
const press = (w, slot, x, z) => w.command({ type: 'cast', sure: true, slot, x, z, free: true });
const seen = (w) => { const out = [], was = w.emit.bind(w); w.emit = (t, o) => { out.push({ type: t, ...(o || {}) }); return was(t, o); }; return out; };
{ const w = make(), p = w.player, f = foe(w, 6, 0), got = []; for (let i = 0; i < 3; i++) { const K = w.kit.q, h = f.hp, x0 = p.x; got.push([K.type, K.name, K.width]); press(w, 'q', f.x, f.z); run(w, 0.5); p.cd.q = 0; ok(f.hp < h, `${K.name} strikes`); if (i < 2) ok(Math.abs(p.x - x0) > 4, `${K.name} goes through`); else ok(Math.abs(p.x - x0) < 1, 'One Line is cut from where he stands'); }
  ok(got[0][0] === 'iaidash' && got[1][2] > got[0][2] * 1.5 && got[2][0] === 'line', JSON.stringify(got)); }
{ const L = { x: 0, z: 0, a: 0, len: 10 }; ok(meets(L, 5, -2, 5, 2) < 0.1, 'straight across'); ok(meets(L, 1, 0.1, 6, 0.1) > 0.99, 'along'); ok(meets(L, 5, 3, 8, 3) == null, 'beside it'); ok(meets(L, 14, -2, 14, 2) == null, 'past its end'); }
for (const [name, from, to, cross] of [['across', [7, -5], [7, 5], true], ['along', [0, 0], [9, 0], false]]) {
  const w = make(), p = w.player, f = foe(w, 7, 0.5), ev = seen(w), h = f.hp; press(w, 'z', 12, 0); run(w, 0.8); const h1 = f.hp; ok(h1 < h && p.hang && p.hang.length === 1, 'the cut lands, and hangs');
  p.x = p.px = from[0]; p.z = p.pz = from[1]; p.cd.q = 2; press(w, 'e', to[0], to[1]); run(w, 0.4); const F = ev.filter((e) => e.sig === 'hang' && e.k === 'fall'); ok(F.length === 1 && F[0].cross === cross && F[0].n >= 1, `${name}: it falls once: ${JSON.stringify(F)}`); ok(!p.hang, 'and is gone'); }
{ const w = make(); foe(w, 6, 0); foe(w, 0, 6); foe(w, -6, 0); press(w, 'z', 12, 0); run(w, 0.8); w.player.cd.z = 0; press(w, 'z', 0, 12); run(w, 0.8); w.player.cd.z = 0; press(w, 'z', -12, 0); run(w, 0.8); ok(w.player.hang.length === STILL.hang.most, 'two at most'); run(w, 6); const q = w.player.x; press(w, 'e', 5, 5); run(w, 0.4); ok(!w.player.hang && w.player.x !== q, 'they fade'); }
{ // the answer
  const w = make(), p = w.player, f = foe(w, 3, 0), ev = seen(w), h = f.hp; p.hp = p.stats.maxHp; press(w, 'c', 3, 0); run(w, 0.2); ok(p.moon, 'he waits'); const hp = p.hp; w.takeDamage(p.stats.maxHp * 0.5, f); run(w, 0.05);
  ok(p.hp >= hp && p.x > f.x && f.hp < h && f.woundN >= 3 && !(p.cd.q > 0), `the blow finds nobody, he is behind it: ${p.x.toFixed(1)} wounds ${f.woundN}`); ok(ev.some((e) => e.sig === 'moon' && e.k === 'answer') && !p.moon, 'once'); w.takeDamage(100, f); ok(p.hp >= hp, 'nothing reaches him as he does it'); run(w, 0.8); const h2 = p.hp; w.takeDamage(100, f); ok(p.hp < h2, 'and then he can be struck'); }
{ const w = make(), f = foe(w, 5, 0), h = f.hp; press(w, 'c', 5, 0); run(w, 1.4); ok(f.hp < h && !w.player.moon && !w.player.sigRe, 'nothing came: the cut goes out by itself'); const w2 = make(), g = foe(w2, 5, 0), h2 = g.hp; press(w2, 'c', 5, 0); run(w2, 0.3); press(w2, 'c', 5, 0); run(w2, 0.1); ok(g.hp < h2 && !w2.player.moon, 'or when he likes'); }
{ const w = make(200), p = w.player; for (let i = 0; i < 5; i++) foe(w, 4 + i, i - 2); const S = ['q', 'z', 'e', 'x', 'w', 'c', 'b1', 'b2', 'b3', 'en1', 'en2', 'r', 'fifth']; for (let i = 0; i < 1200; i++) { press(w, S[(i * 7) % S.length], (i * 13) % 17 - 8, (i * 5) % 15 - 7); run(w, 0.05); ok(Number.isFinite(p.x + p.z + p.hp), 'finite'); } run(w, 4); ok(!p.dash && !p.moon && !p.rk && !(p.castLock > 0.5), 'and he stands free after it'); }
for (const b of bad) console.log('FAIL', b); console.log(`stillwork: ${good} passed, ${bad.length} failed`); process.exit(bad.length ? 1 : 0);
