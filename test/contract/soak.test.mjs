// The soak check: random-input bots on every map (soak.mjs), and the door every command passes (sim/cmdguard.js).
//   - a player bot on each map: fights, casts everything, walks through portals
//   - a vandal on each map: every command a connected player may send, with nonsense in it
// Nothing may throw, leave a broken number, write onto the language's shared objects, or pile up without end.
// A failure prints the seed; play it again with:  node test/contract/replay.mjs <seed> <map> <seconds> [--hostile]
// SOAK=long (the nightly run) plays about ten times as much.
import { soak } from './soak.mjs';
import { World, MAPS, TICK } from './harness.mjs';
import { cleanCommand } from '../../src/sim/cmdguard.js';

let pass = 0, fail = 0;
const check = (name, ok, detail = '') => { if (ok) pass++; else { fail++; console.log('FAIL', name, detail); } };
const long = process.env.SOAK === 'long';

// --- the door
check('door: an ordinary command passes', cleanCommand({ type: 'cast', sure: true, slot: 'q', x: 1.5, z: -3, hold: true }) && cleanCommand({ type: 'tradeSet', items: ['sw1'], gold: 50 }) && cleanCommand({ type: 'borrow', slot: 'd', spec: null }));
check('door: a broken number is turned away', !cleanCommand({ type: 'move', x: NaN, z: 1 }) && !cleanCommand({ type: 'move', x: 1, z: Infinity }) && !cleanCommand({ type: 'rankUp', slot: 'q', n: NaN }));
check('door: a word that names part of the language is turned away, wherever it hides', !cleanCommand({ type: 'upgrade', slot: '__proto__' }) && !cleanCommand({ type: 'equip', index: 0, extra: { constructor: 1 } }) && !cleanCommand({ type: 'tradeSet', items: ['toString'] }));
check('door: a walk needs a place, and a place is both numbers', !cleanCommand({ type: 'move' }) && !cleanCommand({ type: 'cast', sure: true, slot: 'r', x: 3 }) && cleanCommand({ type: 'cast', sure: true, slot: 'r' }));
check('door: a word where a number belongs is turned away', !cleanCommand({ type: 'equip', index: 'x' }) && !cleanCommand({ type: 'buyMerchant', i: {} }));
check('door: oversized or shapeless things are turned away', !cleanCommand({ type: 'x'.repeat(300) }) && !cleanCommand({ type: 'equip', a: { b: { c: { d: { e: 1 } } } } }) && !cleanCommand(null) && !cleanCommand('move') && !cleanCommand({ type: 5 }));
{
  const w = new World({ seed: 5, cls: 'warrior', mode: 'explore', save: { v: 2, cls: 'warrior', level: 30 } });
  const before = w.commands.length;
  w.command({ type: 'move', x: NaN, z: 0 });
  check('door: the world counts what it turns away', w.commands.length === before && w.cmdRefused === 1);
}
// --- in a shared world, one hero's command that goes wrong must not stop the step for the others
{
  const w = new World({ seed: 7, cls: 'archer', mode: 'explore', save: { v: 2, cls: 'archer', level: 30 } });
  w.addHero(1, { name: 'Friend', cls: 'rogue', save: { v: 2, cls: 'rogue', level: 6 } });
  w.loadMap('greenwood', 'town');
  const equip = w.equip; w.equip = () => { throw new Error('a handler that breaks'); };
  const log = console.error; console.error = () => {};
  w.command({ type: 'equip', index: 0, pid: 1 });
  const host = w.heroes[0].player, x0 = host.x;
  w.command({ type: 'move', x: host.x + 5, z: host.z, pid: 0 });
  let threw = false;
  try { for (let i = 0; i < 60; i++) w.step(TICK); } catch { threw = true; }
  console.error = log; w.equip = equip;
  check('shared world: a friend\'s command that throws is dropped and counted', !threw && w.cmdFailures === 1, `threw ${threw}, failures ${w.cmdFailures}`);
  check('...and everyone else\'s commands still happen', Math.abs(host.x - x0) > 1, host.x - x0);
}

// --- the bots
const failed = [];
let seed = 1, runs = 0;
const t0 = Date.now();
for (const map of Object.keys(MAPS)) {
  for (const [hostile, n, seconds] of long ? [[false, 6, 120], [true, 14, 90]] : [[false, 1, 45], [true, 2, 45]]) {
    for (let k = 0; k < n; k++) { const r = soak({ seed: seed++, map, seconds, hostile }); runs++; if (!r.ok) failed.push(r); }
  }
}
for (const f of failed.slice(0, 12)) console.log(`FAIL soak seed ${f.seed} on ${f.map} (${f.cls}/${f.spec}${f.hostile ? ', vandal' : ''}) at tick ${f.tick}: ${f.why}\n     replay: node test/contract/replay.mjs ${f.seed} ${f.map} ${long ? (f.hostile ? 90 : 120) : 45}${f.hostile ? ' --hostile' : ''}`);
check(`soak: ${runs} bot runs on ${Object.keys(MAPS).length} maps, none broke anything`, failed.length === 0, `${failed.length} failed`);
check('soak: the language\'s shared objects are untouched', Object.keys(Object.prototype).length === 0 && (() => { for (const k in {}) return false; return true; })());

console.log(`soak: ${pass} passed, ${fail} failed (${runs} runs, ${((Date.now() - t0) / 1000).toFixed(0)} s)`);
process.exit(fail ? 1 : 0);
