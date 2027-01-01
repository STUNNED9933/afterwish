// (2.34.0) Undertow, the Ley Mage's sink (it was Ley Walk), held. Ko Ko, 24 December 2026: "she should sink into another
// (2.122.0) inside a form R waits for the end unless it is meant (sim/forms.js finaleHeld): here it is meant, so the command says sure
// dimension while the skill is held, and come out dealing massive damage". The rules checked here: nothing touches her
// under; the key coming up surfaces her (but not in the first quarter second, so a tap still sinks for the whole time);
// the Breach is harder and wider the longer she stayed under, six times as hard after the whole three seconds; she casts nothing from under; nobody
// can stay under for longer than that; and its wait is what it was, like every path's skill on that key.
import './helpers/legacy-skills.mjs';
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { SIG } from '../src/sim/signature.js';
import { BOOK } from '../src/sim/skillbook.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const S = SIG.leywalk;
const HP = 1e12;
function setup(spots) {
  const w = new World({ seed: 5, mode: 'explore', cls: 'mage', save: { v: 2, level: 80 } }), p = w.player;
  w.awakenOn = () => null;
  w.command({ type: 'chooseSpec', id: 'leymage' }); for (let i = 0; i < 4; i++) w.step(CONFIG.TICK);
  w.map.safe = false; w.enemies.length = 0; p.autoAttack = false;
  const foes = spots.map(([dx, dz]) => { const e = w.spawnEnemy('grunt', { x: p.x + dx, z: p.z + dz, level: p.level }); e.x = e.px = p.x + dx; e.z = e.pz = p.z + dz; e.maxHp = e.hp = HP; e.state = 'recover'; e.t = 1e9; e.atkCds = {}; return e; });
  const run = (secs) => { const evs = []; for (let i = 0; i < Math.round(secs * 60); i++) { w.step(CONFIG.TICK); for (const ev of w.events) evs.push(ev); w.events.length = 0; for (const e of foes) if (!e.dead && e.state !== 'stunned') { e.state = 'recover'; e.t = 1e9; } } return evs; };
  const sink = () => { p.cd.b3 = 0; p.castLock = 0; w.command({ type: 'cast', sure: true, slot: 'b3', x: p.x, z: p.z, free: true }); };
  return { w, p, foes, run, sink, took: (e) => (e.dead ? HP : HP - e.hp) };
}
// a Breach after `under` seconds, by letting the key go: what the enemy at 3 m took, and how far out it reached
function breach(under) {
  const T = setup([[3, 0], [6.4, 0], [8.4, 0]]);
  T.sink(); T.run(under);
  T.w.command({ type: 'castUp', slot: 'b3' }); const evs = T.run(0.1);
  const ev = evs.find((e) => e.type === 'sig' && e.sig === 'leywalk' && e.k === 'erupt');
  return { ...T, ev, d: T.took(T.foes[0]) };
}
{
  const T = setup([[3, 0]]);
  ok(T.w.kit.b3 && T.w.kit.b3.sig === 'leywalk' && T.w.kit.b3.name === 'Undertow' && BOOK.leymage.b3.cd === 20 && /six times/.test(BOOK.leymage.b3.desc) && /cast nothing/.test(BOOK.leymage.b3.desc) && S.hi === 6, 'Undertow is the Ley Mage\'s skill on that key; its wait is not changed, and its text says what the rule says', T.w.kit.b3 && T.w.kit.b3.name);
  T.sink(); T.run(0.1);
  ok(T.p.sigWalk && T.w.takeDamage(99999, null, false) === 'none', 'under, nothing touches her');
  T.w.command({ type: 'castUp', slot: 'b3' }); T.run(0.05);
  ok(!!T.p.sigWalk, 'the key let go at once (a tap) does not surface her: she stays under');
  { const hp0 = T.foes[0].hp; for (const sl of ['q', 'z', 'x']) { T.p.cd[sl] = 0; T.w.command({ type: 'cast', sure: true, slot: sl, x: T.foes[0].x, z: T.foes[0].z, free: true }); T.run(0.3); }
    ok(!!T.p.sigWalk && T.foes[0].hp === hp0, 'from under she casts nothing (Q, her lance and her fan do not go)'); }
  T.run(S.dur);
  ok(!T.p.sigWalk && T.took(T.foes[0]) > 0 && T.p.cd.b3 > 0, '...and comes up by herself when the time runs out, with the Breach');
}
{
  const tap = (() => { const T = setup([[3, 0], [6.4, 0], [8.4, 0]]); T.sink(); T.run(0.02); T.w.command({ type: 'cast', sure: true, slot: 'b3', x: T.p.x, z: T.p.z }); T.run(0.1); return T.took(T.foes[0]); })(); // (2.121.0) in the same company as the others: a kit made for packs hits a lone enemy harder (ledger.js crowdFactor)
  const a = breach(0.5), b = breach(1.5), c = breach(2.9);
  ok(tap > 0 && a.ev && b.ev && c.ev && !a.p.sigWalk, 'letting go of the key surfaces her, once she has been under a quarter second');
  ok(a.d > tap * 1.5 && b.d > a.d * 1.5 && c.d > b.d * 1.5, 'the longer under, the harder the Breach', [tap, a.d, b.d, c.d].map((x) => (x / tap).toFixed(2)).join(' < '));
  ok(c.d / tap > S.hi * 0.9 && c.d / tap < S.hi * 1.05, `after the whole time it is ${S.hi} times a tap's`, (c.d / tap).toFixed(2));
  ok(a.took(a.foes[1]) === 0 && c.took(c.foes[1]) > 0 && c.took(c.foes[2]) === 0 && c.ev.radius > a.ev.radius && Math.abs(c.ev.radius - S.radius * (1 + (S.grow - 1) * (2.9 / S.dur))) < 0.2, 'and wider: 6.4 m is reached only by a long one, 8.4 m by none', `${a.ev.radius.toFixed(2)} m, ${c.ev.radius.toFixed(2)} m`);
  ok(c.ev.power > 0.9 && a.ev.power < 0.25, 'the Breach says how full it was (for what is drawn)');
  const long = setup([[3, 0]]); long.sink(); long.run(S.dur + 0.1);
  ok(!long.p.sigWalk, 'nobody stays under for longer than the three seconds, key held or not');
  const dps3 = c.d / S.dur; // what three seconds under gave one enemy, a second
  ok(c.d < tap * S.hi * 1.01, 'no more than the rule says (nothing else multiplies it outside her Circle)');
  ok(dps3 > 0, 'bench', `a full Breach is ${Math.round(c.d).toLocaleString()} to each enemy at level 80`);
}
{ // follow-ups count from the Breach: after a whole three seconds under, the skill that follows it still gets its twist
  const T = setup([[3, 0]]);
  T.sink(); T.run(S.dur + 0.1);
  T.p.cd.r = 0; T.p.castLock = 0; T.w.command({ type: 'cast', sure: true, slot: 'r', x: T.foes[0].x, z: T.foes[0].z, free: true }); const evs = T.run(0.3);
  ok(evs.some((e) => e.type === 'chain' && e.follow && e.slot === 'r'), 'what follows the Breach (her R after it) gets its follow-up even after the whole time under');
}
console.log(`undertow: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
