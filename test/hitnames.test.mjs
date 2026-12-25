// (2.61.1) Every source of damage in the game has a name for the boss's result card ("cx 6%" was printed on it). node test/hitnames.test.mjs
import fs from 'node:fs';
import { World } from '../src/sim/world.js';
import { hitName, HIT_NAMES } from '../src/ui/hitnames.js';
let good = 0; const bad = [], ok = (c, w) => { if (c) good++; else bad.push(w); };
const keys = new Set(['basic', 'over time', 'other']), dir = new URL('../src/sim/', import.meta.url);
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.js'))) for (const m of fs.readFileSync(new URL(f, dir), 'utf8').matchAll(/source: (?:[\w.!]+ (?:\|\||\?) )?'([^']+)'/g)) keys.add(m[1]);
const w = new World({ seed: 1, mode: 'explore', cls: 'warrior' });
ok(keys.size > 25, `the sources are found (${keys.size})`);
for (const k of keys) { const n = hitName(w, k); ok(n && n !== k && (n !== 'Other' || k === 'other'), `"${k}" is called "${n}"`); }
ok(!Object.values(HIT_NAMES).some((n) => /undefined|^[a-z]/.test(n)), 'and each reads as a name');
for (const b of bad) console.log('FAIL', b);
console.log(`hitnames: ${good} passed, ${bad.length} failed`);
process.exit(bad.length ? 1 : 0);
