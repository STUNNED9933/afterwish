// (2.72.0) Hits you can see and hear (src/hitstyle.js, src/hitmix.js, ui/dmglines.js), and the hidewish: whoever chased you looks for you before it gives up (sim/world.js searchStart).
import fs from 'node:fs';
import { HIT_STYLES, HIT_KEYS, styleTable, hitStyle, linesOf, splitLines, LineShare } from '../src/hitstyle.js';
import { HitMix, MIX, HIT_CEILING } from '../src/hitmix.js';
import { STYLE } from '../src/render/hitfx.js';
import { VOICE_SETS } from '../src/deathvoice.js';
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { SPECS } from '../src/sim/talents.js';
import { geared } from './balance.mjs';
World.prototype.qSoon = () => false; // (2.105.0) Q is driven by hand here, faster than anybody may press it: the half second between two of them is test/qfloor.test.mjs's
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };
const at = (f) => fs.existsSync(new URL('../assets/sfx/' + f + '.mp3', import.meta.url));
for (const s of HIT_STYLES) ok(typeof STYLE[s] === 'function' && [1, 2, 3].every((k) => at(`hb_${s}${k}`)), `${s}: seen and heard`);
ok([1, 2, 3].every((k) => at('hb_crit' + k)) && Object.entries(VOICE_SETS).every(([s, n]) => Array.from({ length: n }, (_, k) => k + 1).every((k) => at(`dd_${s}${k}`))), 'a crit, and every kind of monster falling');
for (const who of [...Object.keys(SPECS), 'warrior', 'archer', 'rogue', 'mage']) {
  const T = styleTable(who), main = ['q1', 'q2', 'q3', 'w', 'r'].map((k) => T[k]);
  ok(HIT_KEYS.every((k) => HIT_STYLES.includes(T[k])) && new Set(HIT_KEYS.map((k) => T[k])).size >= 6 && new Set(main).size >= 3, `${who}: its skills do not all strike alike`, [...new Set(HIT_KEYS.map((k) => T[k]))].join());
}
ok(hitStyle('berserker', 'warrior', 'q', 3) === styleTable('berserker').q3 && hitStyle('nobody', 'mage', 'w') === styleTable('mage').w && hitStyle(null, null, undefined) === styleTable('warrior').basic, 'found by path, by class, or plain');
// lines
ok(linesOf('basic') === 1 && linesOf('q', null, 1) < linesOf('q', null, 3), 'a plain attack is one line, a finisher more than the blow before it');
{ const n = [6, 8, 12, 20, 40, 90].map((cd) => linesOf('w', { cd })); ok(n.every((v, i) => !i || v >= n[i - 1]) && n[5] > n[0] * 2 && linesOf('fifth') > n[5], 'the longer a skill takes to come back, the more lines', n.join()); }
for (const [a, n] of [[1000, 8], [7, 12], [1, 5], [123456789, 15], [0, 4]]) { const L = splitLines(a, n); ok(L.reduce((x, y) => x + y, 0) === a && L.every((v) => v >= 0) && (L.length < 3 || a < 100 || Math.max(...L) === L[L.length - 1]), `${a} in ${n}: adds up exactly, the last the largest`, L.join('+')); }
{ const S = new LineShare(); S.cast('r'); let first = 0; for (let i = 0; i < 10; i++) first += S.take('r', 1, 12); S.cast('r'); let second = 0; for (let i = 0; i < 10; i++) second += S.take('r', 1, 12); ok(first <= 12 * 1.5 + 10 && second >= 10 && second <= 14, 'a skill that already strikes ten times shares its lines out', `${first} then ${second}`); S.cast('w'); ok(S.take('w', 1, 8) === 8 && S.take('w', 2, 8) === 8, 'one that strikes once shows them all, on each it strikes'); }
// how loud
{ const M = new HitMix(); let sum = 0, n = 0; for (let t = 0; t < 0.2; t += 0.001) for (let k = 0; k < 10; k++) { const g = M.hit(10 + t); if (g) { n++; sum += g; ok(g <= 1, 'never louder than one'); } } ok(n <= MIX.hitMax, 'ten enemies struck without end: no more than a handful sound at once', n); ok(sum < 5.5, 'and each quieter than the last', sum.toFixed(2)); }
{ const M = new HitMix(); let n = 0, sum = 0; for (let k = 0; k < 40; k++) { const g = M.fall(5 + k * 0.002); if (g) { n++; sum += g; } } ok(n <= MIX.falls.length && sum < 3.2, 'forty monsters dying at once', `${n} cries, ${sum.toFixed(2)}`); ok(M.fall(9) === 1, 'and the next, a moment later, is heard in full'); ok(HIT_CEILING <= 0.7, 'under a hard ceiling'); }
// what the world tells
const T = CONFIG.TICK;
{ const save = geared('archer', 60, 3); save.spec = 'grovekeeper'; const w = new World({ mode: 'explore', cls: 'archer', seed: 5, save }); w.enemies.length = 0; w.obstacles = []; w.recalcStats(); w.manaCost = () => 0; const p = w.player, e = w.spawnEnemy('wolf', { x: p.x + 4, z: p.z, level: 60 }); e.hp = e.maxHp = 1e12; e.state = 'idle'; e.def = { ...e.def, speed: 0, dummy: true }; const seen = [];
  for (let n = 0; n < 3; n++) { p.cd.q = 0; w.command({ type: 'cast', sure: true, slot: 'q', x: p.x + 4, z: p.z }); for (let i = 0; i < 20; i++) { e.x = e.px = p.x + 4; e.z = e.pz = p.z; w.step(T); for (const v of w.events) if (v.type === 'damage' && v.who === 'enemy') seen.push(v.src === 'q' ? v.qn : v.src || 'basic'); w.events.length = 0; } }
  ok(seen.includes(1) && seen.includes(2) && seen.includes(3), 'each blow of Q says which it is', seen.join()); }
// the hidewish
{ const w = new World({ mode: 'explore', cls: 'warrior', seed: 5, save: geared('warrior', 60, 3) }); w.goMap('greenwood', 'town'); w.enemies.length = 0; for (const c of w.camps || []) c.slots = [];
  const p = w.player, b = w.obstacles.find((o) => o.kind === 'brush'), evs = [], e = w.spawnEnemy('grunt', { x: b.x + 7, z: b.z, level: 5 }); e.hp = e.maxHp = 1e9; e.home = { x: b.x + 9, z: b.z }; e.state = 'chase'; e.aggro = true; p.autoAttack = false; p.autoAcquire = false;
  const go = (secs, x, z) => { for (let i = 0; i < Math.round(secs / T); i++) { p.x = p.px = x; p.z = p.pz = z; p.hp = p.stats.maxHp; w.step(T); for (const v of w.events) evs.push({ ...v, at: w.time }); w.events.length = 0; } };
  go(0.4, b.x + 3.4, b.z); e.aggro = true; go(0.1, b.x, b.z);
  ok(p.hidden && !e.aggro && e.search, 'you are hidden, and it has lost you'); const t0 = w.time, x0 = e.x, faces = []; for (let i = 0; i < 20; i++) { go(0.12, b.x, b.z); faces.push(e.facing); }
  ok(!e.returning && e.search && Math.max(...faces) - Math.min(...faces) > 0.8, 'it does not turn for home: it comes to where it saw you last and looks about', (Math.max(...faces) - Math.min(...faces)).toFixed(2));
  ok(Math.hypot(e.x - b.x, e.z - b.z) > b.r * 0.9 && Math.hypot(e.x - b.x, e.z - b.z) < b.r + 4, 'beside the leaves, not in them', Math.hypot(e.x - b.x, e.z - b.z).toFixed(1));
  go(3.2, b.x, b.z); ok(!e.search && !e.aggro && e.returning !== undefined && w.time - t0 > 3, 'then it gives up and walks home'); ok(evs.some((v) => v.type === 'searching' && v.secs > 2), 'and says so, for the mark over it'); void x0;
  e.x = e.px = b.x + 3.6; e.z = e.pz = b.z; e.returning = false; go(0.2, b.x + 3, b.z); e.aggro = true; go(0.1, b.x, b.z); ok(!!e.search, 'lost again'); p.revealT = 1; go(0.1, b.x, b.z); ok(e.aggro && evs.some((v) => v.type === 'searching' && v.found), 'a strike from inside gives you away: it is on you at once'); }
console.log(`hits: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
