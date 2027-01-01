// (2.54.0) The field's ledger (src/sim/ledger.js FIELD): how long each subclass takes over three packs of eight at each level, as an average player, and (with --fit) a
// factor on ordinary enemies that brings each to the middle of the twelve. The middle is measured once, before the first round, so the whole game does not drift.
//   node tools/fieldfit.mjs           measure            node tools/fieldfit.mjs --fit        fit (ROUNDS=4), then measure
//   LV=30,60 FIGHTS=3
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const repo = path.resolve(new URL('..', import.meta.url).pathname), file = repo + '/src/sim/ledger.js', L = await import(file);
const GEAR = { 30: [2, 0, 0], 45: [3, 0, 1], 60: [3, 0, 1], 80: [4, 0, 1], 100: [4, 5, 1], 200: [6, 10, 1] };
const pick = (process.env.LV ? process.env.LV.split(',').map(Number) : L.FIELD_LEVELS), FIGHTS = Number(process.env.FIGHTS) || 3;
const OFF = [0, 3, -2, 5, -4], CAP = { 100: [0.7, 1.8], 200: [0.8, 1.35] };
const T = Object.fromEntries(L.LEDGER_SPECS.map((s) => [s, (L.FIELD[s] || L.FIELD_LEVELS.map(() => 1)).slice()]));
const one = (spec, lv, seed) => new Promise((res) => { const [r, p, j] = GEAR[lv];
  execFile('node', [repo + '/test/bench-dps.mjs', spec], { env: { ...process.env, ALLNEW: '1', JSON: '1', AVG: '1', FLOOR: process.env.FLOOR || '1' /* (2.122.0) a first week's hands, as the ledger */, MID: '1', PCT1: '1', MOBS: '1', LEVEL: String(lv + OFF[seed % OFF.length]), RARITY: String(r), PLUS: String(p), SEEDS: '1', SEED0: String(seed), SECS: '30', ...(j ? { JOB: '1' } : {}), ...(lv >= 100 ? { ENL: '2' } : {}) }, maxBuffer: 1 << 24 }, (e, out) => {
    const l = String(out).split('\n').find((x) => x.startsWith('JSON ')); res(l ? JSON.parse(l.slice(5)).packs : null); }); });
const WHO = process.env.ONLY ? process.env.ONLY.split(',') : L.LEDGER_SPECS, TWELVE = L.LEDGER_SPECS.slice(0, 12); // ONLY: only these are fitted, to the middle the twelve have
async function measure(list = L.LEDGER_SPECS) {
  const M = {}, q = [];
  for (const s of list) for (const lv of pick) for (let f = 0; f < FIGHTS; f++) q.push(async () => { const t = await one(s, lv, f * 41 + 1); if (t > 0) ((M[s] ||= {})[lv] ||= []).push(t); });
  await Promise.all([0, 1].map(async () => { while (q.length) await q.shift()(); }));
  for (const s in M) for (const lv in M[s]) M[s][lv] = M[s][lv].reduce((a, b) => a + b, 0) / M[s][lv].length;
  return M;
}
// a hero a few levels on meets other breakpoints (a blow that fells, a blow that leaves a sliver): each fight is at a level of its own near the rung
const mid = (M, lv) => { const v = TWELVE.map((s) => M[s][lv]).sort((a, b) => a - b); return (v[5] + v[6]) / 2; };
const show = (M) => { for (const lv of pick) console.log(`level ${lv}: middle ${mid(M, lv).toFixed(1)} s | ` + L.LEDGER_SPECS.map((s) => `${s} ${M[s][lv].toFixed(1)}`).join(', ')); };
const write = () => { const s = fs.readFileSync(file, 'utf8'), a = s.indexOf('// @field-table'), b = s.indexOf('// @field-end');
  fs.writeFileSync(file, s.slice(0, a) + '// @field-table\nexport const FIELD = {\n' + Object.entries(T).map(([k, v]) => `  ${k}: [${v.map((x) => Number(x.toFixed(2))).join(', ')}],`).join('\n') + '\n};\n' + s.slice(b)); };
// ...and a factor that leaps from one rung to the next would be felt as a level that makes you weaker: each is drawn towards its neighbours and towards 1
function smooth() { for (const s of WHO) { const g = T[s].map(Math.log); T[s] = g.map((v, i) => { const lv = L.FIELD_LEVELS[i], [a, b] = CAP[lv] || [0.5, 2.8], n = [g[i - 1], g[i + 1]].filter((x) => x != null), m = n.reduce((x, y) => x + y, 0) / n.length; return Math.max(a, Math.min(b, Math.exp((v * 0.7 + m * 0.3) * 0.96))); }); } }
let M = await measure(); show(M);
if (process.argv.includes('--fit')) {
  const want = Object.fromEntries(pick.map((lv) => [lv, mid(M, lv)]));
  for (let r = 0; r < (Number(process.env.ROUNDS) || 4); r++) {
    for (const s of WHO) for (const lv of pick) { const i = L.FIELD_LEVELS.indexOf(lv); T[s][i] *= Math.pow(M[s][lv] / want[lv], 0.7); }
    smooth();
    write(); M = { ...M, ...(await measure(WHO)) }; console.log(`round ${r + 1}`); show(M);
  }
}
