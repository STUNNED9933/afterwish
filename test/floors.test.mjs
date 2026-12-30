// (30 Dec 2026) The floors (sim/floors.js; not open yet): every one can be gone into and won, a clock that runs out loses it, its stars go by its clock, and its strength never moves with the hero.    node test/floors.test.mjs
import { World } from '../src/sim/world.js';
import { realmHero } from '../src/sim/realmhero.js';
import * as F from '../src/sim/floors.js';
let pass = 0, fail = 0; const ok = (c, n, x = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + n + '  ' + x); } };
const T = 1 / 60, go = (n, level = 200, seed = 3) => { const w = new World({ seed, mode: 'explore', cls: 'warrior', save: realmHero({ cls: 'warrior', spec: 'bulwark', level, gear: 'typical', story: 'done', seed }) }); w.step(T); w.enterFloor(n); w.events.length = 0; return w; };
let was = 0;
for (let n = 1; n <= F.FLOORS.n; n++) {
  const lv = F.floorLevel(n); ok(lv >= was && lv >= 30 && lv <= 200, `floor ${n}: never easier in level than the one before`, `${lv}`); was = lv;
  const w = go(n), D = w.delve; ok(D && D.floor === n && w.enemies.some((e) => e.realm), `floor ${n}: somebody is there`); ok(w.enemies.filter((e) => e.realm).every((e) => e.level === lv), `floor ${n}: at its own level, whoever comes`);
  for (let i = 0; i < 60 * 60 && D.state !== 'done'; i++) { for (const e of w.enemies) if (e.realm && !e.dead && i % 30 === 0) w.killEnemy(e, w.player); w.player.hp = w.player.stats.maxHp; w.step(T); }
  const e = w.events.find((x) => x.type === 'floorEnd'); ok(e && e.won && e.stars === F.floorStars(n, e.secs) && e.stars > 0, `floor ${n}: won`, JSON.stringify(e || D.state));
}
{ const w = go(3), D = w.delve; D.clock = D.limit - 0.05; for (let i = 0; i < 10; i++) w.step(T); const e = w.events.find((x) => x.type === 'floorEnd'); ok(e && !e.won && e.stars === 0, 'the clock runs out: lost'); }
ok(F.floorStars(1, 1) === 3 && F.floorStars(1, F.floorLimit(1) * 0.6) === 2 && F.floorStars(1, F.floorLimit(1)) === 1 && F.floorStars(1, F.floorLimit(1) + 1) === 0, 'three stars, two, one, none');
{ const w = go(2), b = w.enemies.find((e) => e.banner), o = w.enemies.find((e) => e.floorGuard); const hit = () => { const h = o.hp; w.hitEnemy(o, o.maxHp * 0.001, { source: 'q', canCrit: false }); return h - o.hp; }; const g = hit(); b.dead = true; const f = hit(); ok(Math.abs(f / g - 4) < 0.5, 'the bannerman: a quarter while he stands', `${g} ${f}`); }
console.log(`floors: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
