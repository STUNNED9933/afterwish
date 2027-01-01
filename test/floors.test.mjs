// (2.107.0) The Sleeping Blade's floors (sim/floors.js): every one can be walked, filled and won; nobody waits in a room before it is entered; the clock loses it; alone, always; and what is cleared is kept.    node test/floors.test.mjs
import { World } from '../src/sim/world.js';
import { realmHero } from '../src/sim/realmhero.js';
import { makeSnapshot, applySnapshot } from '../src/net/sync.js';
import * as F from '../src/sim/floors.js';
import fs from 'node:fs';
import { fieldLevel } from '../src/sim/fieldboss.js';
import { bossBook } from '../src/sim/bossdiff.js'; // (after world.js: the levels are the live ones)
let pass = 0, fail = 0; const ok = (c, n, x = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + n + '  ' + x); } };
const T = 1 / 60, hero = (level = 200, seed = 3) => { const w = new World({ seed, mode: 'explore', cls: 'warrior', save: realmHero({ cls: 'warrior', spec: 'bulwark', level, gear: 'typical', story: 'done', seed }) }); w.step(T); w.player.floors.top = F.FLOORS.n - 1; return w; };
const go = (n, level, seed) => { const w = hero(level, seed); w.command({ type: 'floor', do: 'enter', n }); w.step(T); return w; };
/** Walks into rooms and fells whoever comes, until the floor is over. Says what it saw. */
const win = (w, { each = 25, max = 60 * 90 } = {}) => {
  const D = w.delve, ev = [], S = { early: 0, clumps: 0, near: 1e9 }, P = w.map.dun, p = w.player; let k = 1;
  for (let i = 0; i < max && D.state !== 'done'; i++) {
    if (D.state === 'fight') { const up = w.enemies.filter((e) => e.realm && !e.dead); if (!up.length && i % 60 === 0) { while (k < P.rooms.length && D.plan[k].at >= 0) k++; if (k < P.rooms.length) { p.x = p.px = P.rooms[k].x; p.z = p.pz = P.rooms[k].z; p.moveTarget = null; } } if (i % each === 0) for (const e of up) w.killEnemy(e, p); }
    else if (D.state === 'boss' && i % 120 === 0) for (const e of w.enemies) if (e.realmBoss && !e.dead) { e.hp = 1; w.hitEnemy(e, 1e12, { source: 'q', raw: true }); }
    p.hp = p.stats.maxHp; w.step(T); for (const e of w.events) { ev.push(e); if (e.type === 'floorClumps') { S.clumps++; for (const [x, z] of e.at) if (!F.dunWalk(P, x, z)) S.early++; } } w.events.length = 0;
  }
  return { ev, S, D, end: ev.find((e) => e.type === 'floorEnd') };
};
let was = 0; const boxHits = (B, x, z) => B.some((o) => Math.abs(x - o.x) < o.hw - 0.01 && Math.abs(z - o.z) < o.hd - 0.01);
for (let n = 1; n <= F.FLOORS.n; n++) {
  const lv = F.floorLevel(n), P = F.floorPlan(n), B = F.dunBoxes(P); ok(lv >= was && lv >= 10 && lv <= 200, `floor ${n}: never lower in level than the one before`, `${lv}`); was = lv;
  ok(P.rooms.length >= 5 && P.rooms[0].kind === 'start' && P.rooms.some((r) => r.kind === 'strong'), `floor ${n}: five rooms or more, a quiet one to begin in, a strong one somewhere`);
  // every square anybody can stand on is reached from the first room, and none is inside a wall; every wall beside one is solid
  const q = [[Math.floor((P.rooms[0].x - P.x0) / F.CELL), Math.floor((P.rooms[0].z - P.z0) / F.CELL)]], S = new Set([q[0].join()]); while (q.length) { const [a, b] = q.pop(); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = `${a + i},${b + j}`; if (!S.has(k) && P.walk[b + j] && P.walk[b + j][a + i] === '1') { S.add(k); q.push([a + i, b + j]); } } }
  let open = 0, inWall = 0, bare = 0; for (let j = 0; j < P.H; j++) for (let i = 0; i < P.W; i++) { const x = P.x0 + (i + 0.5) * F.CELL, z = P.z0 + (j + 0.5) * F.CELL; if (P.walk[j][i] === '1') { open++; if (boxHits(B, x, z)) inWall++; } else if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => P.walk[j + b] && P.walk[j + b][i + a] === '1') && !boxHits(B, x, z)) bare++; }
  ok(open === S.size && !inWall && !bare, `floor ${n}: all of it can be reached, and its walls are where they are drawn`, `${open - S.size} cut off, ${inWall} in a wall, ${bare} with none`);
  ok(F.floorPlan(n) === P || JSON.stringify(F.floorPlan(n)) === JSON.stringify(P), `floor ${n}: the same rooms every time`);
}
{ const P = F.floorPlan(7); let bad = 0; for (let i = 0; i < 4000; i++) { const x = Math.sin(i * 12.9) * 90, z = Math.sin(i * 78.2) * 90, c = F.dunClamp(P, x, z, 0.5); if (!F.dunWalk(P, c.x, c.z)) bad++; else if (F.dunWalk(P, x, z) && F.dunWalk(P, x + 0.6, z) && F.dunWalk(P, x - 0.6, z) && F.dunWalk(P, x, z + 0.6) && F.dunWalk(P, x, z - 0.6) && Math.hypot(c.x - x, c.z - z) > 0.01) bad++; } ok(!bad, 'whatever is thrown or leaps comes down where somebody can stand, and is not moved when it already does', String(bad)); }
for (const n of [1, 2, 4, 5, 6, 7, 8, 9, 10, 23, 37, 40, 58, 60, 75, 100]) {
  const w = go(n), D = w.delve; ok(D && D.floor === n && D.state === 'fight' && w.enemies.filter((e) => e.realm).length === 0, `floor ${n}: empty as you come in`);
  for (let i = 0; i < 90; i++) w.step(T); ok(w.enemies.filter((e) => e.realm).length === 0, `floor ${n}: and it stays so until you walk on`);
  const R = win(w); ok(R.end && R.end.won && R.end.stars === F.floorStars(n, R.end.secs) && R.end.stars > 0, `floor ${n}: won`, JSON.stringify(R.end || { state: D.state, got: D.got, need: D.need }));
  ok(R.S.clumps >= 5 && !R.S.early, `floor ${n}: they come in clumps, inside the rooms`, JSON.stringify(R.S)); ok(R.ev.some((e) => e.type === 'floorFull') && R.ev.some((e) => e.type === 'floorBoss'), `floor ${n}: the gauge fills, and then the boss`);
  ok(R.ev.filter((e) => e.type === 'spawn' && e.level && e.level !== F.floorLevel(n)).length === 0, `floor ${n}: at its own level, whoever comes`);
}
{ const w = go(3), D = w.delve, rooms = D.plan.filter(Boolean).length; win(w); ok(D.plan.filter((q) => q && q.at >= 0).length < rooms || D.plan.some((q) => q && q.at + 1 < q.waves.length), 'the gauge is full before everybody has been beaten: something can be left out'); }
{ const w = go(3), D = w.delve; for (let i = 0; i < 120; i++) w.step(T); ok(!D.clock, 'the clock waits for the first room walked into'); D.going = true; D.clock = D.limit - 0.05; let e; for (let i = 0; i < 10; i++) { w.step(T); e = e || w.events.find((x) => x.type === 'floorEnd'); } ok(e && !e.won && e.stars === 0 && !w.player.floors.stars[3], 'the clock runs out: lost, and nothing kept'); }
{ const w = go(3); w.events.length = 0; w.command({ type: 'floor', do: 'leave' }); w.step(T); const e = w.events.find((x) => x.type === 'floorEnd'); ok(w.map.id !== 'delve' && !w.delve && e && !e.won, 'leaving puts you back where you were, and loses the run', w.map.id); }
{ const w = go(3), p = w.player, R = w.map.dun.rooms[1]; p.x = p.px = R.x; p.z = p.pz = R.z; for (let i = 0; i < 30; i++) w.step(T); for (let i = 0; i < 60 * 30 && !(p.bossLives < F.FLOORS.lives); i++) { p.hp = Math.min(p.hp, 1); w.hitPlayer(1e9, { x: p.x + 1, z: p.z, doom: 1 }); w.step(T); } for (let i = 0; i < 60 * 12 && p.dead; i++) w.step(T); ok(!p.dead && w.map.id === 'delve' && F.dunWalk(w.map.dun, p.x, p.z), 'a fall costs a life, and you are up again on the same floor', `${p.dead} ${w.map.id} ${p.bossLives}`); }
{ // the record: opens the next, keeps the best, pays, and stars add up to prizes
  const w = new World({ seed: 3, mode: 'explore', cls: 'warrior', save: realmHero({ cls: 'warrior', spec: 'bulwark', level: 40, gear: 'typical', story: 'done', seed: 3 }) }), p = w.player; w.step(T); const ready = F.floorFor(40);
  ok(F.floorOpen(p.floors, 40) === ready, 'a new climber may begin at the floor their level is ready for', `${ready}`); w.command({ type: 'floor', do: 'enter', n: 90 }); w.step(T); ok(w.delve.floor === ready, 'and no higher');
  const sand = p.misc ? p.misc.sand || 0 : 0, R = win(w); ok(p.floors.top === ready && p.floors.stars[ready] === R.end.stars && p.floors.best[ready] === R.end.secs && R.end.first, 'the floor is kept: its stars and its time', JSON.stringify(p.floors)); ok(R.end.sand > 0 && F.floorOpen(p.floors, 40) === ready + 1, 'it pays, and the next one opens'); void sand;
  p.floors.stars = Object.fromEntries(Array.from({ length: 5 }, (_, i) => [i + 1, 1])); p.floors.got = 0; w.command({ type: 'floor', do: 'enter', n: ready + 1 }); w.step(T); ok(w.delve && w.delve.floor === ready + 1 && w.delve.state === 'fight', 'straight from one floor into the next'); const R2 = win(w); ok(R2.end.prizes.length >= 1 && p.floors.got === R2.end.prizes.length, 'six stars: the first prize, once', JSON.stringify(R2.end.prizes));
  const back = new World({ seed: 1, mode: 'explore', cls: 'warrior', save: JSON.parse(JSON.stringify(w.toSave())) }).player.floors; ok(JSON.stringify(back) === JSON.stringify(F.cleanFloors(p.floors)), 'saved with the character'); const c = F.cleanFloors({ top: 1e9, stars: { 1: 9, x: 2, 3: 2 }, best: { 3: -4, 4: 1e9 }, got: 99 }); ok(c.top === F.FLOORS.n && c.stars[1] === undefined && c.stars[3] === 2 && !Object.keys(c.best).length && c.got <= F.PRIZES.length, 'and rubbish in a save is left out', JSON.stringify(c));
  p.floors.runs = F.FLOORS.daily; w.command({ type: 'floor', do: 'enter', n: ready }); w.step(T); p.floors.runs = F.FLOORS.daily; const R3 = win(w); ok(R3.end && !R3.end.full && R3.end.sand < R.end.sand, 'past the day\'s three it pays a third');
}
{ const w = hero(9); w.player.level = 9; w.player.floors.top = 0; w.command({ type: 'floor', do: 'enter', n: 1 }); w.step(T); ok(!w.delve, 'not before level 10'); }
{ // on somebody's own screen, from the server's picture
  const w = go(12), p = w.player, R = w.map.dun.rooms[1]; p.x = p.px = R.x; p.z = p.pz = R.z; for (let i = 0; i < 20; i++) w.step(T); const c = new World({ seed: 1, mode: 'explore', cls: 'warrior', save: null }); c.loadMapMirror ||= () => {}; const snap = JSON.parse(JSON.stringify(makeSnapshot(w, w.cur ? w.cur.pid : 0, {}))); applySnapshot(c, snap);
  ok(c.map && c.map.dun && c.map.dun.n === 12 && c.delve.seen === w.delve.seen && c.delve.need === w.delve.need && c.obstacles.length === w.obstacles.length, 'a joiner sees the same rooms, the same marks and the same gauge', `${c.map && c.map.id}`);
}
{ const w = go(2), p = w.player, R = w.map.dun.rooms[1]; p.x = p.px = R.x; p.z = p.pz = R.z; for (let i = 0; i < 90; i++) w.step(T); const b = w.enemies.find((e) => e.banner), o = w.enemies.find((e) => e.floorGuard === (b && b.id)); const hit = () => { const h = o.hp; w.hitEnemy(o, o.maxHp * 0.001, { source: 'q', canCrit: false }); return h - o.hp; }; const g = hit(); b.dead = true; const h = hit(); ok(g < h * 0.4, 'the bannerman guards his clump while he stands', `${g} ${h}`); }
{ const a = { n: 5, secs: 200 }; ok(F.floorBetter(a, null) && F.floorBetter({ n: 6, secs: 299 }, a) && F.floorBetter({ n: 5, secs: 100 }, a) && !F.floorBetter({ n: 4, secs: 10 }, a), 'the board: the higher floor, then the shorter time'); }
{ // (2.107.1) somebody of the floor's own strength waits at its end, with a face; the story's bosses on the first three big walls
  const at = (id) => (id.startsWith('f_') ? fieldLevel(id.slice(2)) : (bossBook().find((b) => b.type === id) || {}).level); for (let n = 1; n <= 60; n++) { const id = F.floorBoss(n), L = F.floorLast(id), l = at(id); ok(l > 0 && l <= F.floorLevel(n) + 40 && L.name && !/undefined/.test(L.name), `floor ${n}: ${id} is not far past it`, `${l} at ${F.floorLevel(n)}`); ok(fs.existsSync(new URL(`../assets/portraits/${L.face}.webp`, import.meta.url)), `floor ${n}: a face`); }
  ok(F.floorBoss(10) === 'boss' && F.floorBoss(20) === 'boss2' && F.floorBoss(30) === 'boss3' && F.floorLast(F.floorBoss(77)).name, 'the big walls are the story\'s'); const seen = go(1); for (let i = 0; i < 60 * 3; i++) seen.step(T); seen.delve.got = seen.delve.need; for (let i = 0; i < 60 * 6; i++) { seen.player.hp = seen.player.stats.maxHp; seen.step(T); } const b = seen.enemies.find((e) => e.realmBoss); ok(b && b.rare === 'Old Mossback' && b.troveSize > 1.5, 'Old Mossback, as tall as in the meadow', b && b.rare);
}
{ // (2.113.1) the first floors, for the people who meet them first: a class with no path and its skills learnt one at a time. They were fitted on heroes with every skill, and an average Archer needed all of Floor 1's five minutes
  const { floorStart, CLASSES } = await import('../tools/floorstart.mjs'); for (const [n, most] of [[1, 210], [2, 230], [3, 240]]) for (const c of CLASSES) { const r = floorStart(n, c, [3, 11]); ok(r.won === r.of && r.worst < most, `floor ${n}: a new ${c} clears it with time to spare`, `${r.worst.toFixed(0)} s of ${most}, won ${r.won} of ${r.of}`); }
}
console.log(`floors: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
