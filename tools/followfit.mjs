// (2.122.0) What the follow-up moves add to a path's fight with a boss, in an average player's hands (src/sim/ledger.js FOLLOW).
//   node tools/followfit.mjs          measure: with them, over without them          node tools/followfit.mjs --fit     set each so that they add FOLLOW_WORTH, then measure.  Fit the ledger after it.
//   RUNGS=0,1 SEEDS=5 SECS=90 ONLY=corsair
import { execFile } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path';
const repo = path.resolve(new URL('..', import.meta.url).pathname), file = repo + '/src/sim/ledger.js', L = await import(file), WHO = process.env.ONLY ? process.env.ONLY.split(',') : L.LEDGER_SPECS, pick = process.env.RUNGS ? process.env.RUNGS.split(',').map(Number) : L.LEDGER_RUNGS.map((_, i) => i);
const run = (r, s, x) => new Promise((res) => { const R = L.LEDGER_RUNGS[r]; execFile('node', [repo + '/test/bench-dps.mjs', s], { env: { ...process.env, AVG: '1', ALLNEW: '1', JSON: '1', MID: '1', LEVEL: String(R.level), RARITY: String(R.rarity), PLUS: String(R.plus), SEEDS: process.env.SEEDS || '5', SECS: process.env.SECS || '90', ...(R.job ? { JOB: '1' } : {}), ...x }, maxBuffer: 1 << 26 }, (e, out) => { const l = String(out).split('\n').find((q) => q.startsWith('JSON ')); res(l ? JSON.parse(l.slice(5)).dps : 0); }); });
async function all(list) { const M = {}, q = []; for (const r of pick) for (const s of WHO) for (const k in list) q.push(async () => { ((M[r] ||= {})[s] ||= {})[k] = await run(r, s, list[k]); }); await Promise.all([0, 1].map(async () => { while (q.length) await q.shift()(); })); return M; }
const T = Object.fromEntries(L.LEDGER_SPECS.map((s) => [s, (L.FOLLOW[s] || L.LEDGER_RUNGS.map(() => 1)).slice()]));
if (process.argv.includes('--fit')) {
  const M = await all({ off: { NOCOMBO: '1' }, one: { FOLLOWK: '1' }, two: { FOLLOWK: '2' } });
  for (const r of pick) for (const s of WHO) { const m = M[r][s], a = m.one / m.off, b = m.two / m.off; T[s][r] = Math.max(1, Math.min(L.FOLLOW_MOST, b - a > 0.005 ? 1 + (L.FOLLOW_WORTH - a) / (b - a) : L.FOLLOW_MOST)); }
  for (const s of WHO) T[s] = T[s].map((v, i) => Number(((v * 2 + (T[s][i - 1] ?? v) + (T[s][i + 1] ?? v)) / 4).toFixed(2))); // (drawn to its neighbours: no leap from one level to the next)
  const t = fs.readFileSync(file, 'utf8'), a = t.indexOf('// @follow-table'), b = t.indexOf('// @follow-end'); fs.writeFileSync(file, t.slice(0, a) + '// @follow-table (tools/followfit.mjs rewrites from here to the end marker)\nexport const FOLLOW = {\n' + Object.entries(T).map(([s, v]) => `  ${s}: [${v.join(', ')}],`).join('\n') + '\n};\n' + t.slice(b));
}
const N = await all({ off: { NOCOMBO: '1' }, on: {} }); for (const s of WHO) console.log(s.padEnd(13), pick.map((r) => `x${(N[r][s].on / N[r][s].off).toFixed(2)}`).join('  '), '  set', pick.map((r) => T[s][r]).join(' '));
