// (2.111.1) Give every path's 5th Job skill the same part of two minutes against a boss (FIFTH_SHARE in sim/fifth.js, M_FIFTH_K in sim/menderpaths.js): level 200, Immortal +10, an average player. After it: RUNGS=5 node tools/ledger.mjs --fit.
//   node tools/fifthfit.mjs [--fit]     PART=14 (of a hundred) SEEDS=3
import { execFile } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path';
const repo = path.resolve(new URL('..', import.meta.url).pathname), { FIFTH_SHARE } = await import(repo + '/src/sim/fifth.js'), S = { ...FIFTH_SHARE }, PART = Number(process.env.PART) || 14, FIT = process.argv.includes('--fit');
const bench = (spec) => new Promise((res) => execFile('node', [repo + '/test/bench-dps.mjs', spec], { env: { ...process.env, JSON: '1', AVG: '1', MID: '1', PCT1: '1', LEVEL: 200, RARITY: 6, PLUS: 10, JOB: '1', ENL: '2', SEEDS: process.env.SEEDS || '3', SECS: '120' }, maxBuffer: 1 << 26 }, (_, out) => { const l = String(out).split('\n').find((x) => x.startsWith('JSON ')); res(l ? Number((String(JSON.parse(l.slice(5)).by).match(/\bfifth ([\d.]+)/) || [0, 0])[1]) : 0); }));
const write = () => { for (const [f, name] of [['fifth.js', 'FIFTH_SHARE'], ['menderpaths.js', 'M_FIFTH_K']]) { const p = `${repo}/src/sim/${f}`; let t = fs.readFileSync(p, 'utf8'); const a = t.indexOf(`export const ${name} = {`), b = t.indexOf('}', a); let body = t.slice(a, b); for (const k in S) body = body.replace(new RegExp(`\\b${k}: [\\d.]+`), `${k}: ${Number(S[k].toFixed(2))}`); fs.writeFileSync(p, t.slice(0, a) + body + t.slice(b)); } };
for (let round = 0; round < (FIT ? 4 : 1); round++) {
  const q = Object.keys(S), got = {}; await Promise.all([0, 1].map(async () => { while (q.length) { const s = q.shift(); got[s] = await bench(s); } }));
  console.log(Object.entries(got).map(([k, v]) => `${k} ${v}%`).join(', ')); if (!FIT || Object.values(got).every((v) => Math.abs(v - PART) < 0.8)) break;
  for (const k in S) if (got[k] > 0) S[k] *= (PART / (100 - PART)) / (got[k] / (100 - got[k])); write();
}
