// (2.106.0) What share of a hero's damage to a boss is Q's (src/sim/bossq.js), at each rung of the ledger, as an average player.
//   node tools/bossq.mjs          measure as the game is: every path's Q should be about a quarter
//   node tools/bossq.mjs --fit    measure without it, and write the table        SEEDS=3 RUNGS=0,1 ONLY=corsair
import { execFile } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path';
const repo = path.resolve(new URL('..', import.meta.url).pathname), L = await import(repo + '/src/sim/ledger.js'), B = await import(repo + '/src/sim/bossq.js'), fit = process.argv.includes('--fit');
const WHO = process.env.ONLY ? process.env.ONLY.split(',') : L.LEDGER_SPECS, pick = process.env.RUNGS ? process.env.RUNGS.split(',').map(Number) : L.LEDGER_RUNGS.map((_, i) => i), OUT = {}, DPS = {};
const run = (r) => new Promise((res) => { const R = L.LEDGER_RUNGS[r], env = { ...process.env, AVG: '1', MID: '1', LEVEL: String(R.level), RARITY: String(R.rarity), PLUS: String(R.plus), SEEDS: process.env.SEEDS || '3', SECS: '120', ...(R.job ? { JOB: '1' } : {}), ...(fit ? { BOSSQ: '0' } : {}) };
  execFile('node', [repo + '/test/bench-dps.mjs', WHO.join(',')], { env, maxBuffer: 1 << 24, timeout: 1800000 }, (err, out) => { for (const line of String(out).split('\n')) { const m = line.match(/^(\S+)\s.*boss dps\s+(\d+)/), q = line.match(/\bqshare ([0-9.]+)/); if (m && q) { (OUT[m[1]] = OUT[m[1]] || [])[r] = Number(q[1]); (DPS[m[1]] = DPS[m[1]] || [])[r] = Number(m[2]); } } res(); }); });
if (fit && !process.env.RUNGS) pick.shift(); // (level 30 by itself: RUNGS=0)
const todo = pick.slice(); await Promise.all([0, 1].map(async () => { while (todo.length) await run(todo.shift()); }));
for (const s of WHO) console.log(s.padEnd(13), pick.map((r) => ((OUT[s] && OUT[s][r]) || 0).toFixed(3)).join('  '), ' of the middle', pick.map((r) => ((DPS[s] && DPS[s][r]) / L.LEDGER_MID[r]).toFixed(2)).join(' '));
if (fit) { const f = repo + '/src/sim/bossq.js', t = fs.readFileSync(f, 'utf8'), a = t.indexOf('// @bossq-table'), b = t.indexOf('// @bossq-end'), T = { ...B.Q_SHARE }; for (const s of WHO) { T[s] = (T[s] || L.LEDGER_RUNGS.map(() => 0.25)).slice(); for (const r of pick) if (OUT[s] && OUT[s][r] > 0) T[s][r] = Number(Math.max(0.02, OUT[s][r]).toFixed(3)); }
  fs.writeFileSync(f, t.slice(0, a) + '// @bossq-table\nexport const Q_SHARE = {\n' + Object.entries(T).map(([s, v]) => `  ${s}: [${v.join(', ')}],`).join('\n') + '\n};\n' + t.slice(b)); }
