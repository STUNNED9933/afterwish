// (2.77.1) A save with something broken in it still loads, with everything else in it (src/sim/mendsave.js), and a sound save is not touched.
import { run } from './contract/saveloop.mjs';
import { World, TICK, badNumber } from './contract/harness.mjs';
import { mendSave } from '../src/sim/mendsave.js';
let pass = 0, fail = 0; const ok = (c, n, x = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + n + '  ' + x); } };
const say = console.warn; console.warn = () => {};
const long = process.env.SOAK === 'long', bases = (long ? [5, 10, 15, 20, 25, 30] : [5, 15, 25]).map((seed) => run({ seed, n: 300 }).s1);
for (const b of bases) { const t = JSON.stringify(b), gone = mendSave(b); ok(!gone.length && JSON.stringify(b) === t, `a sound ${b.cls} of level ${b.level} passes untouched`, gone.join(', ')); }
{ const s = JSON.parse(JSON.stringify(bases[0])); s.gold = 'x'; s.bag.push(null, 7); s.exp = {}; s.level = '30'; const n = s.bag.length - 2, gone = mendSave(s); ok(s.gold === undefined && s.bag.length === n && s.exp === undefined && s.level === 30, 'only the broken parts go, and a number written as a word is a number', gone.join(', ')); }
let sd = 5; const r = () => ((sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296);
const JUNK = [null, -1, 0, 1e12, 'x', '', [], {}, true, [null], { a: null }, ['x'], [{}], '__proto__'], bad = [];
let n = 0; const all = new Set(bases.flatMap((b) => Object.keys(b))), share = long ? 0.3 : 0.035;
const tryIt = (s, name) => {
  n++;
  try {
    const w = new World({ seed: 1, mode: 'explore', cls: s.cls, save: s }); for (let i = 0; i < 3; i++) w.step(TICK);
    w.loadMap('greenwood', 'town'); for (let i = 0; i < 5; i++) w.step(TICK);
    const b = badNumber(w); if (b) throw Error('a broken number: ' + b);
    new World({ seed: 1, mode: 'explore', cls: 'warrior', save: JSON.parse(JSON.stringify(w.toSave())) });
  } catch (e) { bad.push(`${name}: ${String(e.stack).split('\n').slice(0, 2).join(' ').slice(0, 160)}`); }
};
for (const b of bases) {
  for (const k of all) for (const v of JUNK) if (r() < share && !(k === 'cls' && typeof v !== 'string')) { const s = JSON.parse(JSON.stringify(b)); s[k] = v; tryIt(s, `${k} = ${JSON.stringify(v)}`); }
  for (const k in b) if (b[k] && typeof b[k] === 'object') for (const kk of Object.keys(b[k]).slice(0, 8)) for (const v of JUNK) if (r() < share) { const s = JSON.parse(JSON.stringify(b)); s[k][kk] = JSON.parse(JSON.stringify(v)); tryIt(s, `${k}.${kk} = ${JSON.stringify(v)}`); }
}
console.warn = say;
ok(!bad.length, `${n} saves with one broken thing each: every hero loads, walks to the Greenwood and saves again`, `${bad.length} did not: ` + bad.slice(0, 6).join(' | '));
console.log(`badsave: ${pass} passed, ${fail} failed (${n} saves)`); process.exit(fail ? 1 : 0);
