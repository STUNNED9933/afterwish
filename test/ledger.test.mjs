// (2.15.7) The ledger (src/sim/ledger.js): every subclass within its band of the middle, measured on fights the table was
// not fitted on (SEED0=30), at two rungs (level 60 and 150; the full five: node tools/ledger.mjs). A change that tips a
// kit is caught here. node test/ledger.test.mjs
import { execFileSync } from 'node:child_process';
const repo = new URL('..', import.meta.url).pathname;
let out = '', code = 0;
try { out = execFileSync('node', [repo + 'tools/ledger.mjs'], { env: { ...process.env, RUNGS: '1,3', SEEDS: '5', SECS: '240', SEED0: '30', NOWRITE: '1' }, encoding: 'utf8', maxBuffer: 1 << 24, timeout: 1800000 }); }
catch (err) { out = String(err.stdout || ''); code = err.status || 1; }
console.log(out.trim());
console.log(code ? 'ledger: FAIL (a subclass out of its band)' : 'ledger: 1 passed, 0 failed');
process.exit(code ? 1 : 0);
