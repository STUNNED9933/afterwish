// (2.81.0) The Berserker reworked (sim/redwork.js). node test/redwork.test.mjs
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { realmHero } from '../src/sim/realmhero.js';
import { RED } from '../src/sim/redwork.js';
let good = 0; const bad = [], ok = (c, w) => { if (c) good++; else bad.push(w); };
const make = (level = 100) => {
  const w = new World({ seed: 5, mode: 'explore', cls: 'warrior', save: realmHero({ cls: 'warrior', spec: 'berserker', level, gear: 'typical', story: 'done' }) }), p = w.player;
  w.loadMap('greenwood', 'town'); w.enemies.length = 0; w.camps = []; p.x = p.px = 0; p.z = p.pz = 0; p.mp = 1e9; w.manaCost = () => 0; w.step(CONFIG.TICK); return w;
};
const run = (w, s, heal = true) => { for (let i = 0; i < Math.round(s / CONFIG.TICK); i++) { if (heal) w.player.hp = w.player.stats.maxHp; w.step(CONFIG.TICK); } };
const foe = (w, dx, dz, kind = 'grunt') => { const p = w.player, e = w.spawnEnemy(kind, { x: p.x + dx, z: p.z + dz, level: 100 }); e.maxHp = e.hp = 1e15; e.noAcquire = true; run(w, 1.2); e.x = e.px = p.x + dx; e.z = e.pz = p.z + dz; e.stunT = 99; return e; };
const press = (w, slot, x, z) => w.command({ type: 'cast', sure: true, slot, x, z, free: true });
const seen = (w) => { const out = [], was = w.emit.bind(w); w.emit = (t, o) => { out.push({ type: t, ...(o || {}) }); return was(t, o); }; return out; };
{ // Q: three blows, three shapes
  const w = make(), got = []; const f = foe(w, 9, 0);
  for (let i = 0; i < 3; i++) { got.push([w.kit.q.type, w.kit.q.range, w.kit.q.name]); const h = f.hp; press(w, 'q', 9, 0); run(w, 0.9); if (i === 2) ok(f.hp < h, 'Sunder reaches 9 m'); }
  ok(got[0][0] === 'cone' && got[1][0] === 'cone' && got[1][1] > got[0][1] && got[2][0] === 'line' && got[2][1] >= 11, 'Q1 a cut, Q2 wider, Q3 a line: ' + JSON.stringify(got));
}
{ // W: out and back
  const w = make(), f = foe(w, 11, 0), h = f.hp; press(w, 'z', 12, 0); run(w, 0.6); const h1 = f.hp; ok(h1 < h, 'Rend reaches 11 m'); ok(w.player.rend, 'the claws are in it');
  press(w, 'z', 12, 0); run(w, 0.7); ok(f.hp < h1, 'torn back, it is struck again'); ok(Math.hypot(f.x - w.player.x, f.z - w.player.z) < 6, `and dragged in (${Math.hypot(f.x - w.player.x, f.z - w.player.z).toFixed(1)})`);
  ok(!w.player.rend && w.player.cd.z > 0.5, 'once, and the cooldown runs'); const w2 = make(); press(w2, 'z', 9, 0); run(w2, 0.3); ok(!w2.player.rend, 'into empty air there is nothing to pull');
}
{ // R: the axe
  const w = make(), f = foe(w, 10, 0), g = foe(w, 5, 0), ev = seen(w), h = f.hp; press(w, 'x', 10, 0); run(w, 1.2); ok(f.hp < h, 'the axe grinds what stands by it'); const gh = g.hp;
  press(w, 'x', 0, 0); run(w, 0.6); ok(Math.hypot(w.player.x - 10, w.player.z) < 2.6, `the chain hauls him to it (${w.player.x.toFixed(1)})`); ok(g.hp < gh, 'through what stood between');
  ok(ev.filter((e) => e.sig === 'axe' && e.k === 'burst').length === 1, 'and it is torn out once'); ok(!w.player.rk, 'and is over');
  const w2 = make(), b = foe(w2, 9, 0, 'golem'); press(w2, 'x', 9, 0); run(w2, 0.6); if (w2.player.rk && w2.player.rk.id != null) { b.x = b.px = 4; b.z = b.pz = 6; run(w2, 0.1); ok(Math.abs(w2.player.rk.x - 4) < 1 && Math.abs(w2.player.rk.z - 6) < 1, 'in a big one, it goes where that goes'); } else ok(false, 'a golem holds the axe');
  run(w2, 5); ok(!w2.player.rk, 'left alone it ends');
}
{ // E runs on the ground, D leaps
  const w = make(), p = w.player, f = foe(w, 4, 0), h = f.hp; press(w, 'e', 9, 0); run(w, 0.05); ok(p.dash && !p.leap, 'E is a run'); run(w, 0.6); ok(f.hp < h && p.x > 5, 'through them');
  const w2 = make(), g = foe(w2, 9, 2), gh = g.hp; press(w2, 'b1', 9, 0); run(w2, 0.4); ok(!!w2.player.leap || w2.player.x > 6, 'D is a leap'); run(w2, 0.4); ok(g.hp < gh, 'and it strikes all round where he lands'); const g1 = g.hp; press(w2, 'b1', 0, 0); run(w2, 0.1); ok(g.hp < g1 && !w2.player.sigRe, 'pressed again, the crater erupts, once');
}
{ // T: thirty seconds, two minutes
  const w = make(), p = w.player, ev = seen(w); press(w, 'r', 3, 0); run(w, 0.5, false); ok(p.frenzyOn && p.form && p.form.id === 'berserker', 'the Fiend wakes'); ok(p.hp > p.stats.maxHp * 0.95 && p.rage === 10, '(2.85.0) for no price, and in full Rage');
  ok(p.cd.r > 60, `its cooldown runs from the start (${(p.cd.r || 0).toFixed(0)})`); ok(w.kit.e.type === 'dash' && w.kit.e.name === 'Hellrush', 'E still runs');
  run(w, RED.oath.secs - 2, false); ok(!!p.form, 'it holds'); run(w, 3, false); ok(!p.form && !p.frenzyOn, 'and goes out at thirty seconds'); ok(ev.some((e) => e.type === 'buffEnd'), 'and says so');
  const w2 = make(200), q = w2.player, e2 = seen(w2); press(w2, 'r', 3, 0); run(w2, 5, false); press(w2, 'r', 3, 0); run(w2, 0.3, false); ok(!q.form && !q.frenzyOn, 'T again lets it go early'); ok(JSON.stringify(e2).includes('oathbreaker'), 'in the wave'); ok(q.cd.r > 60, 'and the wait is not shorter for it');
}
{ // every key, mashed, for a while: never stuck
  const w = make(200), p = w.player; for (let i = 0; i < 5; i++) foe(w, 4 + i, i - 2); const S = ['q', 'z', 'e', 'x', 'w', 'c', 'b1', 'b2', 'b3', 'en1', 'en2', 'r', 'fifth']; let far = 0;
  for (let i = 0; i < 1500; i++) { press(w, S[(i * 7) % S.length], (i * 13) % 17 - 8, (i * 5) % 15 - 7); run(w, 0.05); far = Math.max(far, p.leap ? 1 : 0); ok(Number.isFinite(p.x + p.z + p.hp), 'finite'); }
  run(w, 4); ok(!p.leap && !p.dash && !p.rk && !(p.castLock > 0.5), 'and he stands free after it');
}
for (const b of bad) console.log('FAIL', b); console.log(`redwork: ${good} passed, ${bad.length} failed`); process.exit(bad.length ? 1 : 0);
