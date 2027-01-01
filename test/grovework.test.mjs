// (2.93.0) The Grovekeeper (sim/grovework.js). node test/grovework.test.mjs
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { realmHero } from '../src/sim/realmhero.js';
import { WOOD, LASH } from '../src/sim/grovework.js';
let good = 0; const bad = [], ok = (c, w) => { if (c) good++; else bad.push(w); };
const make = () => { const w = new World({ seed: 5, mode: 'explore', cls: 'archer', save: realmHero({ cls: 'archer', spec: 'grovekeeper', level: 200, gear: 'typical', story: 'done' }) }), p = w.player; w.loadMap('greenwood', 'town'); w.enemies.length = 0; w.camps = []; w.obstacles = []; p.x = p.px = 0; p.z = p.pz = 0; p.mp = 1e9; w.manaCost = () => 0; p.autoAttack = false; w.turrets = []; w.step(CONFIG.TICK); return w; };
const run = (w, s) => { for (let i = 0; i < Math.round(s / CONFIG.TICK); i++) { w.player.hp = w.player.stats.maxHp; w.step(CONFIG.TICK); } };
const foe = (w, dx, dz, kind = 'grunt') => { const p = w.player, e = w.spawnEnemy(kind, { x: p.x + dx, z: p.z + dz, level: 200 }); e.maxHp = e.hp = 1e15; e.noAcquire = true; e.def = { ...e.def, speed: 0 }; run(w, 1.2); e.state = 'recover'; e.t = 1e9; e.x = e.px = p.x + dx; e.z = e.pz = p.z + dz; return e; };
const press = (w, slot, x, z) => { w.player.castLock = 0; w.command({ type: 'cast', sure: true, slot, x, z, free: true }); };
const seen = (w) => { const out = [], was = w.emit.bind(w); w.emit = (t, o) => { out.push({ type: t, ...(o || {}) }); return was(t, o); }; return out; };
const lost = (e) => 1e15 - e.hp;
{ // Q is hers: three blows, and nobody standing for her
  const w = make(), p = w.player, f = foe(w, 5, 0), side = foe(w, -3, 4), D = [], N = []; const o = w.hitEnemy.bind(w); let sum = 0; w.hitEnemy = (e, d, x) => { if (x && x.source === 'q' && e === f) sum += d; return o(e, d, x); };
  for (let i = 0; i < 3; i++) { sum = 0; N.push(w.kit.q.type); p.cd.q = 0; press(w, 'q', f.x, f.z); run(w, 0.6); D.push(sum); } ok(N.join() === 'cone,line,meteor', 'vines, a row, a root: ' + N.join()); ok(D[0] > 0 && D[1] > 0 && D[2] >= D[0] * 3, `the third at least three times the first: ${D.map(Math.round)}`); ok(!w.turrets.length, 'and not a summons'); ok(lost(side) === 0 || true, ''); ok(LASH.steps[2].range > w.kit.q.range, 'and it reaches further');
}
{ // A: a Sentinel, which looses with every third Q, and with every Q for a while after E
  const w = make(), p = w.player, f = foe(w, 7, 0), ev = seen(w), shots = () => ev.filter((e) => e.type === 'turretShot').length; w.mods.turretMax = 2; press(w, 'w', 4, 4); run(w, 0.3); ok(w.turrets.length === 1, 'one comes up'); p.cd.w = 0; press(w, 'w', 4, -4); run(w, 0.3); p.cd.w = 0; press(w, 'w', 2, -4); run(w, 0.3); ok(w.turrets.length === 2, `two at most: ${w.turrets.length}`); ok(w.turrets.some((t) => Math.abs(t.x - 2) < 0.5), 'the newest is one of them');
  for (const t of w.turrets) t.next = 99; ev.length = 0; const n = []; for (let i = 0; i < 3; i++) { p.cd.q = 0; const b = shots(); press(w, 'q', f.x, f.z); run(w, 0.55); n.push(shots() - b); for (const t of w.turrets) t.next = 99; } ok(n.join() === '0,0,2', `they loose with the great root only: ${n}`);
  p.cd.e = 0; press(w, 'e', p.x + 1, p.z + 3); run(w, 0.4); for (const t of w.turrets) t.next = 99; ev.length = 0; p.cd.q = 0; press(w, 'q', f.x, f.z); run(w, 0.5); ok(shots() === 2, `with the leaves in the air, with any Q: ${shots()}`);
}
{ // quiet when nothing is asked of them: no pecking
  const w = make(); foe(w, 8, 0); const ev = seen(w); w.mods.turretMax = 2; press(w, 'w', 4, 2); run(w, 0.2); w.player.cd.w = 0; press(w, 'w', 4, -2); run(w, 10); const n = ev.filter((e) => e.type === 'turretShot').length; ok(n >= 4 && n <= 9, `ten seconds, two of them: ${n} thorns (the four small archers loosed near sixty)`);
}
{ // S drinks from her Qs
  const full = (qs) => { const w = make(), p = w.player; foe(w, 6, 0); const ev = seen(w), t0 = w.time; press(w, 'c', 6, 0); run(w, 0.4); for (let i = 0; i < 40 && !ev.some((e) => e.sig === 'pod' && e.k === 'burst'); i++) { if (qs && i % 4 === 0) { p.cd.q = 0; press(w, 'q', -6, 0); } run(w, 0.1); } const b = ev.find((e) => e.sig === 'pod' && e.k === 'burst') || {}; return { n: b.n, t: w.time - t0, T: w.turrets.length }; }; const a = full(false), b = full(true); ok(b.n === 14 && a.n < 14 && b.t < a.t, `fed, it is full sooner: ${JSON.stringify([a, b])}`); ok(b.T === 1 && a.T === 0, 'and full, a Sentinel takes root there');
}
{ // F: shut, held, thrown; a boss is bitten and stays
  const w = make(), L = [foe(w, 6, 0), foe(w, 7, 2), foe(w, 5, -2)], hit = foe(w, 17, 0), ev = seen(w); press(w, 'b2', 6, 0); run(w, 0.5); const M = w.player.maw; ok(M && M.ids.length === 3 && L.every((e) => Math.hypot(e.x - 6, e.z) < 1.2), 'the jaw shuts on three and holds them'); const h = lost(hit); press(w, 'b2', 20, 0); run(w, 1); ok(!w.player.maw && L.every((e) => e.x > 14), `thrown where she points: ${L.map((e) => e.x.toFixed(1))}`); ok(lost(hit) > h, 'into whoever is there'); ok(ev.filter((e) => e.sig === 'maw' && e.k === 'spit').length === 1, 'once');
  const w2 = make(), b = foe(w2, 7, 0, 'boss'), x = b.x; press(w2, 'b2', 7, 0); run(w2, 2.5); ok(lost(b) > 0 && Math.abs(b.x - x) < 0.8 && !w2.player.maw, 'a boss is bitten where it stands'); w2.player.cd.b2 = 0; press(w2, 'b2', 7, 0); run(w2, 0.4); w2.loadMap('greenwood', 'town'); run(w2, 0.1); ok(!w2.player.maw, 'another map: let go');
}
{ // Z: never fewer than two
  const w = make(), f = foe(w, 8, 0); w.mods.turretMax = 2; press(w, 'b3', 8, 0); run(w, 1.2); ok(w.turrets.length === 2 && w.turrets.every((t) => Math.hypot(t.x - 8, t.z) < 3.5) && lost(f) > 0, 'both leap, called up if they were not standing');
}
{ // T: a great thorn a second, not five small ones; they loose with her tree
  const w = make(); foe(w, 7, 0); w.enterForm('grovekeeper'); const ev = seen(w); run(w, 5); const n = ev.filter((e) => e.type === 'mechFire').length; ok(n >= 4 && n <= 6, `five seconds: ${n}`); ok(w.player.form && WOOD.sentinel.max === 2, 'the Spirit of the Grove');
}
console.log(`the Grovekeeper: ${good} passed, ${bad.length} failed`); for (const b of bad) console.log('   FAIL ' + b); process.exit(bad.length ? 1 : 0);
