// (2.15.7) The ledger (src/sim/ledger.js): measure every subclass at every rung, as an average player, and (with --fit)
// set each one's factor so that it deals the middle of the twelve. Writes docs/ledger.md with what was measured.
//   node tools/ledger.mjs            measure and report (exit 1 if a subclass is out of the band)
//   node tools/ledger.mjs --fit      fit (up to 6 rounds), then report
//   RUNGS=0,1 SEEDS=3 SECS=120       which rungs, how many fights each (the middle is taken), how long
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const repo = path.resolve(new URL('..', import.meta.url).pathname);
const L = await import(repo + '/src/sim/ledger.js');
const WHO = process.env.ONLY ? process.env.ONLY.split(',') : L.LEDGER_SPECS; // ONLY=whalesinger,dawnwing: only these are measured and fitted, against the same middle
const SEEDS = process.env.SEEDS || '3', SECS = process.env.SECS || '120';
const pick = process.env.RUNGS ? process.env.RUNGS.split(',').map(Number) : L.LEDGER_RUNGS.map((_, i) => i);
const run = (rung, specs) => new Promise((res) => {
  const R = L.LEDGER_RUNGS[rung];
  const env = { ...process.env, ALLNEW: '1' /* (2.112.0) with the job's page full: the levels it fills over are sim/pace.js NEW_FIT's */, AVG: '1', MID: '1', LEVEL: String(R.level), RARITY: String(R.rarity), PLUS: String(R.plus), SEEDS, SECS, ...(R.job ? { JOB: '1' } : {}), ...(process.env.PACKS ? { MOBS: '1' } : {}) };
  execFile('node', [repo + '/test/bench-dps.mjs', specs.join(',')], { env, maxBuffer: 1 << 24, timeout: 1800000 }, (err, out) => {
    const got = {};
    for (const line of String(out).split('\n')) {
      const m = line.match(/^(\S+)\s.*boss dps\s+(\d+).*\|\s*([^|]*)$/);
      if (m) { const pk = line.match(/3 packs ([0-9.]+) s/); got[m[1]] = { dps: Number(m[2]), parts: m[3].trim(), packs: pk ? Number(pk[1]) : null }; }
    }
    res(got);
  });
});
async function measure() {
  const out = {};
  const jobs = pick.map((r) => async () => { out[r] = await run(r, WHO); });
  // two at a time (two cores)
  const q = jobs.slice();
  await Promise.all([0, 1].map(async () => { while (q.length) await q.shift()(); }));
  return out;
}
const median = (a) => { const s = a.slice().sort((x, y) => x - y), n = s.length; return n ? (s[(n - 1) >> 1] + s[n >> 1]) / 2 : 0; };
function rows(M) {
  const res = [];
  for (const r of pick) {
    const got = M[r] || {}, mid0 = L.LEDGER_MID ? L.LEDGER_MID[r] : median(WHO.map((s) => got[s] && got[s].dps).filter((v) => v > 0));
    for (const s of WHO) { const mid = mid0 * (r >= 3 ? L.LEDGER_PLAYED[s] || 1 : 1); res.push({ rung: r, spec: s, dps: got[s] ? got[s].dps : 0, mid, ratio: got[s] && mid ? got[s].dps / mid : 0, parts: got[s] ? got[s].parts : '', packs: got[s] ? got[s].packs : null }); }
  }
  return res;
}
function writeTable(T) {
  const file = repo + '/src/sim/ledger.js', src = fs.readFileSync(file, 'utf8');
  const a = src.indexOf('// @ledger-table'), b = src.indexOf('// @ledger-end');
  const body = 'export const LEDGER = {\n' + ROWS.map((s) => `  ${s}: [${T[s].map((v) => Number(v.toFixed(3))).join(', ')}],`).join('\n') + '\n};\n';
  fs.writeFileSync(file, src.slice(0, a) + '// @ledger-table (tools/ledger.mjs rewrites from here to the end marker)\n' + body + src.slice(b));
}
const T = {};
const ROWS = [...new Set([...L.LEDGER_SPECS, ...Object.keys(L.LEDGER)])]; // (every row there is: a closed class's are kept, not dropped)
for (const s of ROWS) T[s] = (L.LEDGER[s] || L.LEDGER_RUNGS.map(() => 1)).slice();
let M = null;
if (process.argv.includes('--fit')) {
  for (let round = 0; round < 6; round++) {
    M = await measure();
    const R = rows(M);
    const worst = Math.max(...R.map((x) => Math.abs(x.ratio - 1)));
    console.log(`round ${round + 1}: worst ${(worst * 100).toFixed(1)}% off the middle`);
    if (worst < 0.04) break;
    for (const x of R) if (x.ratio > 0) T[x.spec][x.rung] *= Math.pow(1 / x.ratio, round < 2 ? 1 : 0.8);
    writeTable(T);
    // the new table must be read by the bench's own processes: they import the file afresh
  }
}
M = M && !process.argv.includes('--fit') ? M : await measure();
const R = rows(M);
const out = (x) => `| ${L.LEDGER_RUNGS[x.rung].level} | ${x.spec} | ${x.dps.toLocaleString('en')} | ${(x.ratio * 100).toFixed(0)}% | ${T[x.spec][x.rung].toFixed(3)} | ${x.packs != null ? x.packs + ' s' : '-'} | ${x.parts.split(' ').slice(0, 12).join(' ')} |`;
const md = ['# The ledger (src/sim/ledger.js)', '', `Measured ${new Date().toISOString().slice(0, 10)} by \`node tools/ledger.mjs\`: an average player (test/bench-dps.mjs AVG=1), ${SECS} s on a boss, the middle of ${SEEDS} fights. Band: within ${L.LEDGER_BAND * 100}% of the middle of the twelve.`, '',
  '| Level | Subclass | Boss DPS | Of the middle | Factor | 3 packs (PACKS=1; not evened) | Where it comes from |', '| --- | --- | --- | --- | --- | --- | --- |', ...R.map(out), ''].join('\n');
if (!process.env.NOWRITE && !process.env.ONLY) fs.writeFileSync(repo + '/docs/ledger.md', md);
const bad = R.filter((x) => !(Math.abs(x.ratio - 1) <= (L.LEDGER_NOISY[x.spec] || L.LEDGER_BAND)));
for (const r of pick) console.log(`level ${L.LEDGER_RUNGS[r].level}: ` + R.filter((x) => x.rung === r).map((x) => `${x.spec} ${(x.ratio * 100).toFixed(0)}%`).join(', '));
if (bad.length) { console.log('OUT OF BAND: ' + bad.map((x) => `${x.spec}@${L.LEDGER_RUNGS[x.rung].level} ${(x.ratio * 100).toFixed(0)}%`).join(', ')); process.exitCode = 1; }
