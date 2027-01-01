// (2.87.0) The Windrunner's A, R, F and T, and the Grovekeeper's R (sim/galework.js). node test/galework.test.mjs
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { realmHero } from '../src/sim/realmhero.js';
import { GALE, ELDER } from '../src/sim/galework.js';
let good = 0; const bad = [], ok = (c, w) => { if (c) good++; else bad.push(w); };
const make = (spec, level = 100) => { const w = new World({ seed: 5, mode: 'explore', cls: 'archer', save: realmHero({ cls: 'archer', spec, level, gear: 'typical', story: 'done' }) }), p = w.player; w.loadMap('greenwood', 'town'); w.enemies.length = 0; w.obstacles = []; p.x = p.px = 0; p.z = p.pz = 0; w.step(CONFIG.TICK); return w; };
const ev = [], run = (w, s) => { for (let i = 0; i < Math.round(s / CONFIG.TICK); i++) { w.player.hp = Math.max(1, w.player.hp); w.step(CONFIG.TICK); for (const e of w.events) ev.push(e); w.events.length = 0; } };
const foe = (w, dx, dz, boss = false) => { const p = w.player, e = w.spawnEnemy('grunt', { x: p.x + dx, z: p.z + dz, level: 100 }); e.maxHp = e.hp = 1e15; e.noAcquire = true; e.def = Object.assign({}, e.def, { speed: 0, ...(boss ? { boss: true } : {}) }); run(w, 1.2); e.x = e.px = p.x + dx; e.z = e.pz = p.z + dz; e.state = 'idle'; e.airT = 0; return e; };
const press = (w, slot, x, z) => w.command({ type: 'cast', sure: true, slot, x, z, free: true }), sig = (s, k) => ev.filter((e) => e.type === 'sig' && e.sig === s && e.k === k), lost = (e) => 1e15 - e.hp;
{ // A: Four Winds
  const w = make('windrunner'), p = w.player, f = foe(w, 8, 2), far = foe(w, 40, 40); ev.length = 0; const at = []; for (const [x, z] of [[7, 0], [7, 6], [0, 6]]) { press(w, 'w', x, z); run(w, 0.05); ok(p.hideT > 0, 'nothing can touch him on the way'); run(w, 0.25); at.push([p.x, p.z]); }
  ok(sig('winds', 'dart').length === 3 && Math.abs(at[0][0] - 7) < 0.6 && at[1][1] > 5 && at[2][0] < 2, `where he points, three times: ${JSON.stringify(at.map((a) => a.map((v) => Math.round(v))))}`); ok(lost(f) > 0 && lost(far) === 0 && p.gale > 5, 'arrows from every dart, and the Gale fills'); ok(p.cd.w > 5 && p.winds, 'one wait for all four'); f.airT = 0;
  press(w, 'w', f.x - 1, f.z); run(w, 0.4); ok(sig('winds', 'gust').length === 1 && f.airT > 0 && !p.winds, 'the fourth throws them up'); press(w, 'w', 0, 0); run(w, 0.3); ok(sig('winds', 'dart').length === 4, 'and there is no fifth');
  const q = make('windrunner'); press(q, 'w', 5, 0); run(q, GALE.winds.wait + 0.4); ev.length = 0; press(q, 'w', 0, 0); run(q, 0.2); ok(!sig('winds', 'dart').length, 'wait too long and the wind has dropped');
  const m = make('windrunner'); ev.length = 0; press(m, 'w', 6, 0); run(m, 0.03); press(m, 'w', 6, 6); run(m, 0.5); ok(sig('winds', 'dart').length === 2, 'pressed on the way, the next one goes as he lands');
}
{ // R: Windfall
  const w = make('windrunner'), p = w.player, L = [foe(w, 5, 0.5), foe(w, 9, -1), foe(w, 13, 0)], off = foe(w, 8, 6), big = foe(w, 7, 1, true); ev.length = 0; press(w, 'x', 15, 0); run(w, 0.5); ok(L.every((e) => Math.hypot(e.x - 16, e.z) < 2.2), `swept to where it stops: ${L.map((e) => e.x.toFixed(1))}`); ok(lost(off) === 0 && lost(big) > 0 && Math.abs(big.x - 7) < 1.5, 'not the one beside the way; a boss is struck where it stands');
  p.cd.e = 5; press(w, 'x', 0, 0); run(w, 0.4); ok(p.x > 14 && L.every((e) => e.airT > 0) && !(p.cd.e > 0), 'again: he is there, they are in the air, and the roll is ready'); ok(p.cd.x > 5, 'and it rests');
}
{ // F: Crosswind
  const time = (d) => { const w = make('windrunner'); foe(w, 2, 12); ev.length = 0; press(w, 'b2', d, 0); let t = 0; while (t < 5 && !sig('lane', 'burst').length) { run(w, 0.02); t += 0.02; } return [t, sig('lane', 'burst')[0] ? sig('lane', 'burst')[0].x : 0]; }, near = time(6), far = time(24), past = time(60);
  ok(near[1] > 6 && near[1] < 9 && far[1] > 23 && far[1] < 27, `as far as he points: ${near[1].toFixed(1)} and ${far[1].toFixed(1)} m`); ok(Math.abs(near[0] - far[0]) < 0.15, `as soon near as far: ${near[0].toFixed(2)} and ${far[0].toFixed(2)} s`); ok(past[1] <= GALE.cross.most + 1, 'and no further than its reach');
}
{ // T: only a full Gale
  const w = make('windrunner'), p = w.player; p.gale = 100; ev.length = 0; press(w, 'r', 5, 0); run(w, 0.2); ok(!p.form && p.gale >= 100 && !p.dash && ev.some((e) => e.type === 'galeShort'), 'not full: nothing is spent, and it says how far it is'); p.gale = 150; press(w, 'r', 5, 0); run(w, 0.4); ok(p.form && p.form.id === 'windrunner', 'full: the storm');
}
{ // the Elder
  const w = make('grovekeeper'), p = w.player, L = [foe(w, 7, 0), foe(w, 9, 2)], far = foe(w, 16, 0); w.turrets = []; ev.length = 0; press(w, 'x', 7, 0); run(w, 0.2); ok(L.every((e) => e.airT > 0 && lost(e) > 0) && w.elderOf(), 'he gets up, and up they go'); const h = lost(L[0]); run(w, 3.5); ok(sig('elder', 'stomp').length >= 2 && lost(L[0]) > h, 'he walks to them and stamps'); ok(p.sigRe && p.sigRe.elder, 'the key waits for its second press');
  ev.length = 0; press(w, 'x', 24, 0); run(w, 1.6); ok(sig('elder', 'charge').length === 1 && sig('elder', 'root').length === 1 && !w.elderOf(), 'again: he charges'); ok(far.x > 19 && lost(far) > 0, `carrying what he meets: ${far.x.toFixed(1)}`); ok(w.turrets.length === 1, 'and a spirit takes root there');
  const q = make('grovekeeper'); foe(q, 30, 30); press(q, 'x', 5, 0); run(q, 0.1); if (!q.elderOf()) { foe(q, 5, 0); press(q, 'x', 5, 0); run(q, 0.1); } q.enemies.length = 0; run(q, ELDER.secs + 0.5); ok(!q.elderOf() && q.turrets.length >= 1, 'left alone he goes back into the ground, and leaves one too');
}
if (bad.length) console.log(bad.map((b) => 'FAIL ' + b).join('\n')); console.log(`the wind and the Elder: ${good} passed, ${bad.length} failed`); process.exit(bad.length ? 1 : 0);
