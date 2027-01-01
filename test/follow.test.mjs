// (2.122.0) The follow-up moves (sim/shieldwork.js comboCast) are worth pressing for every path: what they add to an average player's fight with a boss, at levels 60 and 150 (tools/followfit.mjs).
import { execFileSync } from 'node:child_process';
import { FOLLOW, FOLLOW_MOST, followK, LEDGER_SPECS } from '../src/sim/ledger.js';
let n = 0, bad = 0; const ok = (c, name, x = '') => { n++; if (!c) { bad++; console.log('FAIL ' + name + (x !== '' ? '  ' + x : '')); } };
for (const s of LEDGER_SPECS) ok(FOLLOW[s] && FOLLOW[s].length === 6 && FOLLOW[s].every((v) => v >= 1 && v <= FOLLOW_MOST), `${s} is in the table`); ok(followK(null, 60) === 1 && followK('samurai', 1) === FOLLOW.samurai[0] && followK('samurai', 999) === FOLLOW.samurai[5], 'no path: nothing changes');
const out = execFileSync('node', ['tools/followfit.mjs'], { env: { ...process.env, RUNGS: '1,4', SEEDS: '4', SEED0: '20' }, encoding: 'utf8', maxBuffer: 1 << 24 });
for (const s of LEDGER_SPECS) { const m = out.match(new RegExp('^' + s + '\\s+x([\\d.]+)\\s+x([\\d.]+)', 'm')); ok(m && m[1] > 1.04 && m[2] > 1 /* (a Tidecaller's and a Windrunner's come mostly inside their Limit Break up there, where they are as they were) */ && m[1] < 1.5 && m[2] < 1.5, `${s}: they add something, and not everything`, m && `${m[1]} ${m[2]}`); }
console.log(`follow: ${n - bad} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
