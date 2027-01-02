// (2.121.0) A night on the watch (sim/nightwatch.js), and what the battles leave in Haven (render/havenfolk.js SAYS).
import fs from 'node:fs';
import { World } from '../src/sim/world.js';
import { realmHero } from '../src/sim/realmhero.js';
import { BATTLES, nightK } from '../src/sim/battles.js';
import { NIGHTS, NIGHT, tonight, wonBattles, nedRank, nextMark, cleanWatch } from '../src/sim/nightwatch.js';
import { dayOf } from '../src/sim/bosshall.js';
let n = 0, bad = 0; const ok = (c, name, x = '') => { n++; if (!c) { bad++; console.log('FAIL ' + name + (x !== '' ? '  ' + x : '')); } }, T = 1 / 60;
const all = Object.keys(BATTLES); ok(tonight([], 5) === null, 'nobody asks before the first battle'); for (let d = 0; d < 60; d++) { const a = tonight(all, d), b = tonight(all, d + 1), c = tonight(['dusk'], d), e = tonight(['dusk'], d + 1); ok(a.night !== b.night && a.id !== b.id && c.night !== e.night, `never the same night twice running (${d})`); }
ok(NIGHTS.every((k) => nightK({ night: k.id }) && k.say.length < 90) && new Set(Array.from({ length: 25 }, (_, d) => tonight(all, d).night)).size === NIGHTS.length, 'every kind of night comes round'); ok(nedRank(0) === 0 && nedRank(3) === 1 && nedRank(99) === 3 && nextMark(3) === 7 && nextMark(500) === 0, 'what the nights add up to');
ok(JSON.stringify(cleanWatch({ n: -4, day: 'x' })) === '{"n":0,"day":0}' && cleanWatch(undefined) === undefined && cleanWatch({ n: 1e99 }).n === 1e6, 'a save is made safe');
const hero = (lv, won) => { const w = new World({ seed: 4, mode: 'explore', cls: 'warrior', save: { ...realmHero({ cls: 'warrior', level: lv, seed: 4 }) } }); w.step(T); for (const id of all) delete w.player.quests[BATTLES[id].quest]; for (const id of won) w.player.quests[BATTLES[id].quest] = { s: 'done', n: 1 }; return w; };
{ const w = hero(20, []); w.command({ type: 'battle', do: 'watch' }); w.step(T); ok(!w.delve && w.watchBoard() === null, 'not before the first battle is won'); }
for (const id of all) for (const K of NIGHTS) { // every battle on every kind of night: begins at once, can be won, and the count comes out
  const w = hero(Math.max(50, BATTLES[id].level), [id]), p = w.player, now = Date.now, L = Array.from({ length: 30 }, (_, i) => 20000 + i).find((d) => tonight([id], d).night === K.id); Date.now = () => L * 86400000 + 1000;
  w.command({ type: 'battle', do: 'watch' }); w.step(T); const D = w.delve; ok(D && D.battle === id && D.night === K.id && D.lvl === p.level, `${id} ${K.id}: in, at your own level`); w.command({ type: 'battle', do: 'ready' }); w.step(T); w.step(T); ok(D.state === 'fight', `${id} ${K.id}: no scene before it`, D.state);
  const g0 = p.gold, l0 = p.level, e0 = p.exp; let t = 0; while (w.delve && w.delve.state !== 'done' && t++ < 60 * 400) { p.hp = p.stats.maxHp; if (t % 12 === 0) for (const e of w.enemies) if (e.war && !e.dead && (!e.rear)) { w.hitEnemy(e, e.hp + 1, { source: 'q' }); break; } w.step(T); }
  ok(w.delve && w.delve.won, `${id} ${K.id}: won`, `${w.delve && w.delve.state} ${Math.round(t / 60)} s`); ok(Math.abs(D.mine + D.theirs - D.base - D.total) <= 3 || !!BATTLES[id].stages || !!BATTLES[id].drums || !!BATTLES[id].guard /* (2.124.0: they come for as long as the tear is open) */, `${id} ${K.id}: counted`, `${D.mine} + ${D.theirs} of ${D.total}`);
  ok(p.watch && p.watch.n === 1 && p.gold >= g0 + NIGHT.gold * l0 && (p.exp > e0 || p.level > l0), `${id} ${K.id}: it pays`); ok(p.quests[BATTLES[id].quest].s === 'done', `${id} ${K.id}: its quest is as it was`);
  if (K.id === 'many') { const S = JSON.parse(JSON.stringify(w.toSave())); ok(S.watch.n === 1, 'and is kept'); w.command({ type: 'battle', do: 'leave' }); w.step(T); ok(w.watchBoard().held, 'the board knows'); w.command({ type: 'battle', do: 'watch' }); w.step(T); w.battleEnd(true); ok(p.watch.n === 1, 'once a day'); w.command({ type: 'battle', do: 'leave' }); w.step(T); Date.now = () => (L + 1) * 86400000 + 1000; ok(!w.watchBoard().held, 'and again tomorrow'); w.command({ type: 'battle', do: 'watch' }); w.step(T); w.battleEnd(true); ok(p.watch.n === 2, 'two nights'); }
  Date.now = now;
}
// what people say: short, no dashes, one each
{ const src = fs.readFileSync(new URL('../src/render/havenfolk.js', import.meta.url), 'utf8'), L = [...src.slice(src.indexOf('export const SAYS'), src.indexOf('const PLACE')).matchAll(/\['([a-z0-9]+)', (?:'((?:[^'\\]|\\.)*)'|"([^"]*)")\]/g)].map((m) => [m[1], m[2] || m[3]]); ok(L.length >= 24 && L.every(([, s]) => s.length < 115 && !/[—–]| - /.test(s)), 'what is said as you pass', L.length); ok(new Set(L.map((l) => l[1])).size === L.length, 'nothing twice'); }
console.log(`nightwatch: ${n - bad} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
