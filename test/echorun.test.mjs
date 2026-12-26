// (2.68.0) The Echo Rift as a run (sim/echorun.js). Ko Ko: "deserves a major reworked ... it could be a dungeon runner type game, with suitable rewards".
import { World } from '../src/sim/world.js';
import * as R from '../src/sim/echorun.js';
import { CONFIG } from '../src/config.js';
import { FRIEND_CMDS } from '../src/net/cmds.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };
const T = CONFIG.TICK, RUN = R.RUN;
const make = (o = {}) => { const w = new World({ seed: o.seed ?? 5, mode: 'explore', cls: 'warrior', save: { v: 2, level: 140, cls: 'warrior', spec: 'samurai', path: 'samurai', tickets: 3, bossKills: { boss: 1 }, ...o.save } }); w.loadMap('town'); w.events.length = 0; return w; };
const cmd = (w, c) => { w.command({ type: 'echoRun', ...c }); w.step(T); const e = w.events.slice(); w.events.length = 0; return e; };

{ // the way: every place on it knows how far along it is, whichever way it is turned; the doors, glints and floors are inside it
  let off = 0; for (let seed = 0; seed < 4; seed++) { const f = R.flipOf(seed); for (let s = 0; s <= R.WAY; s += 2) { const c = R.wayPoint(s, 0, f); off = Math.max(off, Math.abs(R.wayAt(c.x, c.z, f) - s)); } }
  ok(off <= 9, 'the dark reaches a place when the way does', off.toFixed(1));
  for (let seed = 0; seed < 4; seed++) { const m = R.buildRunRoom({ room: 1, seed, place: 'fen', lvl: 60 }), solid = m.obstacles.filter((o) => !o.soft && o.kind !== 'riftgate'), inside = (p) => Math.hypot(p.x, p.z) < RUN.R && !solid.some((o) => o.shape === 'box' ? Math.abs(p.x - o.x) < o.hw + 0.3 && Math.abs(p.z - o.z) < o.hd + 0.3 : Math.hypot(p.x - o.x, p.z - o.z) < o.r);
    const gl = R.glintsOf(seed + 1).filter((g) => !inside(g)).length, dr = R.doorSpots(3, m.run.flip).filter((g) => !inside(g)).length; ok(gl === 0 && dr === 0, `turned ${seed}: every glint and door can be stood on`, `${gl} ${dr}`); }
}
{ // the way in
  const w = make(), p = w.player; ok(w.runWhy() === null && FRIEND_CMDS.has('echoRun'), 'the crack in Haven lets a hero in who has beaten The Warden and has a shard');
  ok(/Warden/.test(make({ save: { bossKills: {} } }).runWhy()) && /Shard/.test(make({ save: { tickets: 0 } }).runWhy()) && /level/.test(make({ save: { level: 12 } }).runWhy()), 'and says why it will not');
  p.riftMax = 3; const e = cmd(w, { do: 'enter', tier: 99 }); ok(w.delve && w.delve.run && w.delve.tier <= 99 && p.tickets === 2 && w.map.id === 'delve' && e.some((x) => x.type === 'runRoom'), 'it takes a shard, and the first stretch is set out', `${w.delve && w.delve.tier} ${p.tickets}`);
  const n = make({ save: { tickets: 0 } }); cmd(n, { do: 'enter', tier: 1 }); ok(!n.delve && n.player.tickets === 0, 'with none, nothing happens');
}
{ // the dark, a fall, giving up
  const w = make(), p = w.player; cmd(w, { do: 'enter', tier: 1 }); for (const e of w.enemies) e.dead = true; w.enemies.length = 0; const D = w.delve; D.state = 'wait';
  const c = R.wayPoint(1, 0, R.flipOf(D.seed)); p.x = p.px = c.x; p.z = p.pz = c.z; p.arriveT = 0; const hp0 = p.hp; let bit = 0;
  for (let i = 0; i < 60 * 14 && !bit; i++) { p.x = c.x; p.z = c.z; w.step(T); bit = w.events.filter((e) => e.type === 'runBite').length; w.events.length = 0; }
  ok(bit > 0 && p.hp < hp0 && D.t > RUN.grace, 'the dark comes, and what stands in it loses health', D.t.toFixed(1));
  D.dark = 40; w.runRise(p); ok(R.wayAt(p.x, p.z, R.flipOf(D.seed)) > D.dark + 5 && D.falls === 1, 'fallen, a hero is up again ahead of it, and it counts');
  cmd(w, { do: 'home' }); ok(!w.delve && w.map.id === 'town' && !(p.run && p.run.cards), 'given up: home, with no cards');
}
{ // a whole run
  const w = make({ seed: 9 }), p = w.player; p.riftMax = 20; cmd(w, { do: 'enter', tier: 20 }); const seen = {}, rooms = new Set(); let doors = 0;
  for (let i = 0; i < 60 * 500 && w.delve && w.delve.state !== 'done'; i++) {
    const d = w.delve; rooms.add(d.room); p.hp = p.stats.maxHp;
    if (i % 20 === 0) { const e = w.enemies.find((x) => !x.dead); if (e) w.killEnemy(e, 'basic'); }
    if (d.doors) { const at = R.doorSpots(d.doors.length, R.flipOf(d.seed + d.room))[0]; p.x = p.px = at.x; p.z = p.pz = at.z; doors = Math.max(doors, d.doors.length); }
    w.step(T); for (const e of w.events) if (/^run/.test(e.type)) (seen[e.type] ||= []).push(e); w.events.length = 0;
  }
  const end = seen.runEnd && seen.runEnd[0], D = w.delve;
  ok(rooms.size === RUN.stretches + 1 && seen.runGate.length === RUN.stretches * 2 && seen.runGift.length === RUN.stretches && doors === 3, 'four stretches, two gates in each, a gift at each door, and the guardian', JSON.stringify([rooms.size, (seen.runGate || []).length, (seen.runGift || []).length, doors]));
  ok(end && end.marks && 'SABC'.includes(end.marks.grade) && p.riftMax === 21 && p.run.runs === 1 && p.run.best[20], 'a grade, the next tier open, and a best kept', end && JSON.stringify(end.marks));
  const C = p.run.cards; ok(C && C.all.length === 6 && C.left === Math.min(5, RUN.turns[end.marks.grade] + (D.gifts.keepers || 0)), 'six cards, as many to turn as the grade says', C && C.left);
  ok(R.runShown(p.run).cards.all.every((c) => !c.k), 'what is under a card is not told before it is turned');
  const s1 = JSON.parse(JSON.stringify(w.toSave())), again = new World({ seed: 1, mode: 'explore', cls: 'warrior', save: s1 }); ok(again.player.run.cards && again.player.run.cards.left === C.left && again.player.run.best[20], 'a save keeps them');
  let turned = 0; while (p.run.cards) { const i = p.run.cards.all.findIndex((c) => !c.up); const e = cmd(w, { do: 'card', i }); turned += e.filter((x) => x.type === 'runCard').length; if (turned > 6) break; }
  ok(turned === C.all.filter((c) => c.up).length && p.run.shown, 'turned one by one, then the others are shown'); const g = p.gold; cmd(w, { do: 'card', i: 0 }); ok(p.gold === g, 'and no more after the last');
  cmd(w, { do: 'home' }); ok(w.map.id === 'town' && !w.delve, 'and home');
}
{ // cards never turned are not lost; an odd record is made whole
  const w = make({ save: { run: { v: 1, runs: 4, best: {}, cards: { tier: 3, left: 2, all: Array.from({ length: 6 }, () => ({ k: 'gold', n: 100, up: false })) } } } }), p = w.player; for (let i = 0; i < 5; i++) w.step(T); const g = p.gold; cmd(w, { do: 'enter', tier: 1 });
  ok(p.gold === g + 200 && !p.run.cards, 'cards left are turned for you as you go in again', p.gold - g);
  ok(R.cleanRun('x').runs === 0 && R.cleanRun({ runs: -5, best: { a: 1 }, cards: { all: [1] } }).cards === null, 'nonsense in the record is nothing');
}
{ const a = R.runMarks(RUN.fast, 100, 100, 0), b = R.runMarks(RUN.slow, 0, 100, 2); ok(a.all === 100 && a.grade === 'S' && b.all === 0 && b.grade === 'C', 'the marks: a hundred at best, nothing at worst', `${a.all} ${b.all}`); }
console.log(`echo run: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
