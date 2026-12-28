// The Sharpshooter's A and D, and her dragon. (2.15.0) Steady Breath looses a spotting flare. (28 Dec 2026) The dragon is a companion (sim/dragonkit.js): it was a wyrm for 6 seconds in 10 that dived when D was
// pressed again (those checks stood here); now it never leaves, D sends it down a line in fire, what it strikes fills its Hunger, and R wakes it (Dragonsight) in a pack as on a boss. She keeps her own body.
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { DRAGON } from '../src/sim/dragonkit.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const make = (lv = 60) => {
  const w = new World({ seed: 2, mode: 'explore', cls: 'archer', save: { v: 2, level: lv } });
  w.command({ type: 'chooseSpec', id: 'sharpshooter' }); w.step(CONFIG.TICK); w.command({ type: 'autoTalents' }); w.step(CONFIG.TICK);
  w.loadMap('frost', 'town'); w.map.safe = false; for (const e of w.enemies) e.dead = true;
  const p = w.player;
  const mk = (dx, dz, hp = 1e9) => { const e = w.spawnEnemy('grunt', { level: 60 }); e.x = e.px = p.x + dx; e.z = e.pz = p.z + dz; e.maxHp = e.hp = hp; e.atkCd = 99; e.speed = 0; e.state = 'recover'; e.t = 1e9; return e; };
  const evs = [];
  const run = (s) => { for (let i = 0; i < Math.round(s * 60); i++) { p.hp = p.stats.maxHp; p.atkCd = p.attackCd = 9; /* (only the blows given here: her own bow is still) */ w.step(CONFIG.TICK); evs.push(...w.events); w.events.length = 0; } };
  const cast = (slot, x, z) => { p.cd[slot] = 0; p.mp = 1e6; p.castLock = 0; w.command({ type: 'cast', slot, x: p.x + x, z: p.z + z }); };
  return { w, p, mk, run, cast, evs };
};
{
  const { w, p, mk, run, cast } = make();
  const a = mk(12, 0), b = mk(13.5, 1.5), lone = mk(-12, 0);
  cast('w', 12, 0); run(0.1);
  ok(a.hp < a.maxHp && b.hp < b.maxHp && lone.hp === lone.maxHp, 'Steady Breath\'s flare strikes round where she aims, nothing else');
  ok(a.wyrm && a.wyrm.n >= 1 && b.wyrm && b.wyrm.n >= 1, '...and leaves a Wyrmmark on each');
  ok(p.empowerT > 0, '...and the breath is taken');
  void w;
}
{ // the companion: there without a key; an arrow is an order; no arrow, and it comes home
  const { w, p, mk, run } = make();
  const a = mk(8, 0), b = mk(9.5, 1.5), far = mk(-9, 0);
  run(1);
  ok(w.dragonOf() && w.dragonOf().home && a.hp === a.maxHp, 'her dragon flies with her, and starts no fight of its own');
  w.hitEnemy(a, 10, { source: 'basic', basic: true }); const h = [a.hp, b.hp]; run(2);
  ok(a.hp < h[0] && b.hp < h[1] && far.hp === far.maxHp, 'an arrow is an order: it bites what she struck and what stands by it, not the far one');
  ok(a.wyrm && a.wyrm.n >= 1, '...and every third bite leaves a Wyrmmark');
  w.hitEnemy(far, 10, { source: 'basic', basic: true }); const f = far.hp; run(1.5); ok(far.hp < f, 'she strikes another, and it goes there');
  run(DRAGON.loyal + 1.5); const q = far.hp; run(1.5); ok(far.hp === q && w.dragonOf().home, 'she stops, and it comes home');
  w.map.safe = true; run(0.1); ok(!w.dragonOf(), 'in a town it is only at her shoulder');
  w.map.safe = false; run(0.1); ok(w.projectiles.filter((r) => r.keep && !r.dead).length === 1, '...and out of it, one dragon again, never two');
  p.dead = true; run(0.1); ok(!w.dragonOf(), 'she falls, and it is gone'); p.dead = false;
}
{ // Strafing Fire
  const { w, mk, run, cast } = make();
  const row = [mk(4, 0), mk(9, 1), mk(15, -1)], side = mk(9, 7), back = mk(-5, 0);
  cast('b1', 15, 0); run(0.7);
  ok(row.every((e) => e.hp < e.maxHp && e.wyrm && e.wyrm.n >= 1), 'Strafing Fire burns and marks everything on its line');
  ok(side.hp === side.maxHp && back.hp === back.maxHp, '...and nothing beside or behind');
  ok(w.player.hunger > 0, '...and it feeds the dragon');
}
{ // marks make it bite harder
  const { w, mk, run } = make(); const a = mk(6, 0);
  w.hitEnemy(a, 10, { source: 'basic', basic: true }); run(0.6);
  const bite = (n) => { const seen = []; for (let i = 0; i < 90 && seen.length < 5; i++) { a.wyrm = n ? { pid: w.player.pid ?? w.cur.pid, n, t: w.time + 20 } : null; const h = a.hp; w.player.lastHitAt = w.time; run(1 / 60); if (a.hp < h) seen.push(h - a.hp); } return Math.min(...seen); };
  const plain = bite(0), marked = bite(3); ok(marked / plain > 1.25 && marked / plain < 1.5, 'three Wyrmmarks: about a third harder', (marked / plain).toFixed(2));
}
{ // Hunger: a pack fills it fast, one enemy slower, a boss counts for more; R wakes it, and not before
  const fill = (n, boss) => {
    const T = make(); const es = []; for (let i = 0; i < n; i++) es.push(T.mk(7 + (i % 3) * 1.2, (i - n / 2) * 0.9)); if (boss) es[0].bars = 1;
    let t = 0; for (; t < 120 && !((T.p.hunger || 0) >= DRAGON.hunger.max); t += 0.5) { T.w.hitEnemy(es[0], 10, { source: 'basic', basic: true }); T.run(0.5); }
    return { t, T, es };
  };
  const pack = fill(6), one = fill(1), boss = fill(1, true);
  ok(pack.t < one.t / 2 && boss.t < one.t / 1.8, 'a pack and a boss both feed it far faster than one small enemy', `pack ${pack.t}s, boss ${boss.t}s, one ${one.t}s`);
  const { w, p, run, cast, evs } = pack.T;
  ok(evs.filter((e) => e.type === 'hungerFull').length === 1 && !p.form, 'full: it says so once, and waits for her');
  cast('r', 8, 0); run(0.2);
  ok(p.form && p.form.id === 'sharpshooter' && p.hunger === 0, 'R wakes it: Dragonsight');
  ok(w.dragonOf().big && w.dragonOf().radius >= DRAGON.great.radius, '...and the dragon is at its full size');
  const h = pack.es.map((e) => e.hp), behind = pack.T.mk(-8, 0); cast('q', 30, 0); run(1.2);
  ok(pack.es.every((e, i) => e.hp < h[i]) && behind.hp < behind.maxHp && p.kindle, 'its Q crosses the whole field, from behind her, and loads the next great shot');
  ok(!(p.hunger > 0), 'no Hunger while it is full grown');
  p.form.t = 0.01; run(0.5); ok(!p.form && p.formRestT > 0, 'it shrinks again, and rests'); run(1); ok(!w.dragonOf().big, '...a companion as before');
  p.hunger = 40; cast('r', 8, 0); run(0.8); ok(!p.form, 'R with its Hunger not full is Deadeye');
}
{ // three Wyrmmarks alone wake nothing now
  const { w, p, mk, run } = make(); const a = mk(8, 0); w.addWyrmmark(a, 3); w.addWyrmmark(a, 3); run(0.2);
  ok(a.wyrm.n === 3 && !p.form, 'three marks on one enemy no longer wake the dragon by themselves (they never came in a pack)');
}
{ // online: its Hunger comes along to another map; below level 30 there is no dragon yet
  const { w, p } = make(); w.restoreToggles({ hunger: 70 }); ok(p.hunger === 70, 'its Hunger comes along to a new map online');
}
{ // (28 Dec) a friend sees it: a signature skill's moments were never sent to anyone else
  const { eventFor } = await import('../src/net/sync.js');
  ok(eventFor({ type: 'sig', sig: 'hound', k: 'strafe', hero: 1 }, 2) && !eventFor({ type: 'hungerFull', hero: 1 }, 2), "a friend sees the dragon's fire, and is not told of a Hunger that is not theirs");
}
console.log(`sharpshooter: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
