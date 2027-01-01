// (2.86.0) The Sharpshooter gone through again (sim/wyrmwork.js): Flush, Dragonline, Dragonback, Dragonsight and Deadeye. node test/wyrmwork.test.mjs
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { realmHero } from '../src/sim/realmhero.js';
import { WYRMWORK as S } from '../src/sim/wyrmwork.js';
import { DRAGON } from '../src/sim/dragonkit.js';
let good = 0; const bad = [], ok = (c, w) => { if (c) good++; else bad.push(w); };
const make = (level = 100) => { const w = new World({ seed: 5, mode: 'explore', cls: 'archer', save: realmHero({ cls: 'archer', spec: 'sharpshooter', level, gear: 'typical', story: 'done' }) }), p = w.player; w.loadMap('greenwood', 'town'); w.enemies.length = 0; w.obstacles = []; { const R = w.recalcStats.bind(w); w.recalcStats = (...a) => { R(...a); p.stats.crit = 0; }; w.recalcStats(); } p.x = p.px = 0; p.z = p.pz = 0; w.step(CONFIG.TICK); return w; };
const ev = [], run = (w, s) => { for (let i = 0; i < Math.round(s / CONFIG.TICK); i++) { w.player.hp = Math.max(1, w.player.hp); w.step(CONFIG.TICK); for (const e of w.events) ev.push(e); w.events.length = 0; } };
const foe = (w, dx, dz, kind = 'grunt') => { const p = w.player, e = w.spawnEnemy(kind, { x: p.x + dx, z: p.z + dz, level: 100 }); e.maxHp = e.hp = 1e15; e.noAcquire = true; e.def = Object.assign({}, e.def, { speed: 0 }); run(w, 1.2); e.x = e.px = p.x + dx; e.z = e.pz = p.z + dz; e.state = 'idle'; e.airT = 0; return e; };
const press = (w, slot, x, z) => w.command({ type: 'cast', sure: true, slot, x, z, free: true }), sig = (s, k) => ev.filter((e) => e.type === 'sig' && e.sig === s && e.k === k), lost = (e) => 1e15 - e.hp;
{ // W: Flush
  const w = make(), p = w.player, L = [foe(w, 9, 0), foe(w, 10.5, 1), foe(w, 8, -1.6)], off = foe(w, 0, 10); p.targetId = null; ev.length = 0; press(w, 'z', 9, 0); run(w, 0.5);
  ok(L.every((e) => e.airT > 0 && lost(e) > 0 && e.wyrm) && lost(off) === 0, 'the dragon dives: up they go, each Wyrmmarked'); ok(p.flush && p.flush.ids.length === 3 && p.cd.z > 0, 'and they wait for the second press');
  const was = L.map(lost); press(w, 'z', 9, 0); run(w, 0.5); ok(sig('flush', 'shoot').length === 1 && sig('flush', 'hit').length === 3 && L.every((e, i) => lost(e) > was[i]), 'again: an arrow for each'); ok(ev.filter((v) => v.type === 'damage' && v.crit && L.some((e) => e.id === v.id)).length >= 3 && !p.flush, 'always a crit');
  const a = make(), b = foe(a, 9, 0); ev.length = 0; press(a, 'z', 9, 0); run(a, 0.5); press(a, 'z', 9, 0); run(a, 0.5); ok(sig('flush', 'hit').length === S.flush.least, `one alone takes ${S.flush.least}`); void b;
  const c = make(); foe(c, 9, 0); press(c, 'z', 9, 0); run(c, S.flush.wait + 0.8); ev.length = 0; press(c, 'z', 9, 0); run(c, 0.5); ok(!sig('flush', 'shoot').length, 'too late, and there is nobody to shoot');
}
{ // R: Dragonline
  const w = make(), p = w.player, L = [foe(w, 6, 0.3), foe(w, 9, -0.4), foe(w, 13, 0.2)], off = foe(w, 5, 6); ev.length = 0; press(w, 'x', 16, 0); run(w, 0.2);
  ok(p.dline && p.dline.ids.length === 3 && lost(off) === 0 && L.every((e) => e.wyrm && e.state === 'stunned'), 'everything on the line is on the chain, and held'); press(w, 'x', 3, 9); run(w, 0.8);
  ok(sig('dline', 'haul').length === 1 && sig('dline', 'slam').length === 1 && L.every((e) => Math.hypot(e.x - 3, e.z - 9) < 3), `hauled to where she points: ${L.map((e) => `${e.x.toFixed(1)},${e.z.toFixed(1)}`).join(' ')}`);
  const slam = (n) => { const x = make(), M = []; x.dragonTick = () => {}; for (let k = 0; k < n; k++) M.push(foe(x, 6 + 2 * k, 0)); for (let k = n; k < 4; k++) foe(x, 6 + k, 5); /* (2.121.0) in the same company either way, off the line: a kit made for packs hits a lone enemy harder (ledger.js crowdFactor) */ press(x, 'x', 16, 0); run(x, 0.2); ev.length = 0; press(x, 'x', 8, 0); run(x, 0.4); return ev.filter((e) => e.type === 'damage' && e.id === M[0].id && !e.crit).pop().amount; }, a1 = slam(1), a4 = slam(4); ok(a4 / a1 > 1.12, `harder for each on the chain: ${(a4 / a1).toFixed(2)}`);
}
{ // Z: Dragonback
  const w = make(), p = w.player, a = foe(w, 9, 2), b = foe(w, 40, 40); ev.length = 0; press(w, 'b3', 20, 0); run(w, 0.3); ok(p.ride && p.ride.k === 'dragon' && p.hideT > 0, 'up on its back, and nothing can touch her'); run(w, 1); ok(sig('dback', 'rain').length >= 5 && lost(a) > 0 && lost(b) === 0 && p.x > 10, 'over them in fire, faster than anything runs');
  const h = lost(a); press(w, 'b3', a.x, a.z); run(w, 0.6); ok(!p.ride && sig('dback', 'land').length === 1 && lost(a) > h && Math.hypot(p.x - a.x, p.z - a.z) < 4, 'again: down where she points'); ok(p.cd.b3 > 20, 'and it rests');
  const c = make(); run(c, 1); press(c, 'b3', 20, 0); run(c, 5); ok(!c.player.ride && sig('dback', 'land').length === 2, 'left alone, it lands by itself');
}
{ // D, fed full
  const w = make(), p = w.player, L = [foe(w, 6, 0), foe(w, 30, 3)]; p.hunger = 0; press(w, 'b1', 20, 0); run(w, 1.2); ok(lost(L[0]) > 0 && lost(L[1]) === 0, 'Strafing Fire: 18 m of it'); const q = make(), M = [foe(q, 6, 0), foe(q, 30, 3)]; q.player.hunger = DRAGON.hunger.max; press(q, 'b1', 20, 0); run(q, 1.2); ok(M.every((e) => lost(e) > 0) && lost(M[0]) > lost(L[0]) * 1.6 && q.player.hunger < DRAGON.hunger.max / 2, 'fed full: across the field, far harder, and it is hungry again');
}
{ // T: Dragonsight, and Deadeye to end it
  const w = make(), p = w.player, L = [foe(w, 8, 0), foe(w, 18, 0.5), foe(w, 30, 0)]; press(w, 'r', 8, 0); run(w, 0.6); ok(p.form && p.form.id === 'sharpshooter' && p.form.t > 25 && p.cd.r < 5, `thirty seconds of it: ${p.form && p.form.t}`);
  ev.length = 0; const h = [0, 0, 0]; let q = lost(L[0]); for (let i = 0; i < 3; i++) { p.cd.q = 0; p.castLock = 0; w.dragonTick = () => {}; press(w, 'q', 18, 0); run(w, i === 2 ? 0.9 : 0.6); h[i] = lost(L[0]) - q; q = lost(L[0]); } ok(ev.filter((e) => e.type === 'sig' && e.sig === 'wyrmfire').map((e) => e.n).join() === '1,2,3' && h.every((d) => d > 0) && h[2] > h[0] * 1.7, `Wyrmfire in three: ${h.map((d) => (d / h[0]).toFixed(2))}`);
  const r = L.map(lost); press(w, 'r', 30, 0); run(w, 0.9); ok(!p.form && L.every((e, i) => lost(e) > r[i]) && ev.some((e) => e.type === 'cast' && e.fx === 'deadeye'), 'T again: Deadeye, through all of them, and it is over'); ok(lost(L[0]) - r[0] > h[0] * 4, `the finisher is worth it: ${((lost(L[0]) - r[0]) / h[0]).toFixed(1)} of a Wyrmfire`); ok(p.cd.r > 60, 'every two minutes');
  const x = make(), y = x.player, e = foe(x, 10, 0); press(x, 'r', 8, 0); run(x, 0.6); y.form.t = 0.05; const l = lost(e); run(x, 1.2); ok(!y.form && lost(e) > l, 'its time up, Deadeye goes by itself');
}
if (bad.length) { console.log(bad.map((b) => 'FAIL ' + b).join('\n')); } console.log(`the Sharpshooter's own: ${good} passed, ${bad.length} failed`); process.exit(bad.length ? 1 : 0);
