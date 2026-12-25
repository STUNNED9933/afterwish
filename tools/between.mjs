// (2.63.0) Between the ledger's rungs: how far each subclass strays from the middle of the twelve at the levels nobody fits. node tools/between.mjs
import { execFile } from 'node:child_process';
const repo = new URL('..', import.meta.url).pathname, L = await import(repo + 'src/sim/ledger.js');
const AT = [[45, 2, 0], [70, 3, 0], [90, 3, 0], [125, 4, 5], [175, 5, 5]];
const run = (s, [l, r, p]) => new Promise((res) => execFile('node', [repo + 'test/bench-dps.mjs', s], { env: { ...process.env, JSON: '1', AVG: '1', MID: '1', LEVEL: String(l), RARITY: String(r), PLUS: String(p), JOB: '1', SEEDS: '3', SECS: '120', ...(l >= 100 ? { ENL: '2' } : {}) }, maxBuffer: 1 << 24 }, (e, out) => { const x = String(out).split('\n').find((y) => y.startsWith('JSON ')); res(x ? JSON.parse(x.slice(5)).dps : 0); }));
let bad = 0;
for (const a of AT) {
  const got = {}, q = L.LEDGER_SPECS.slice(); await Promise.all([0, 1].map(async () => { while (q.length) { const s = q.shift(); got[s] = await run(s, a); } }));
  const v = Object.values(got).sort((x, y) => x - y), mid = (v[5] + v[6]) / 2;
  console.log(`level ${a[0]}: ` + L.LEDGER_SPECS.map((s) => { const k = got[s] / mid; if (k < 0.7 || k > 1.4) bad++; return `${s} ${Math.round(k * 100)}%`; }).join(', '));
}
console.log(bad ? `${bad} strays` : 'all within 70 to 140%');
