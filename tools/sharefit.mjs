// (2.37.0) Give every skill its place (src/sim/rotation.js SHARE): fight a boss as an average player at three levels, see what each key dealt,
// and move its damage toward TARGET; the ledger evens the twelve after (tools/ledger.mjs --fit).
//   node tools/sharefit.mjs [spec,...]     ROUNDS=6 SEEDS=3 SECS=240
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const repo = path.resolve(new URL('..', import.meta.url).pathname), file = repo + '/src/sim/rotation.js';
const { SPECS } = await import(repo + '/src/sim/talents.js'); const R = await import(repo + '/src/sim/rotation.js');
/** Of a hundred, what each key should deal over a fight (a kit with a second main loop shares the first's). */
// (2.54.0) Ko Ko, 25 Dec 2026: "sharpshooter's z x c skills feel not worthy of their long cooldowns. all z x c skills need to be powerful for both mobbing and bossing ...
// long cooldown skills should also be a good portion of boss damages". A skill pressed every twelve seconds dealt less a press than a main attack pressed every one:
// 2 or 3 in the hundred each. Now each of Z, X and C is worth about a sixth of what a hero deals on foot, so a press of a twelve-second skill is worth two or three
// seconds of them, and the long ones (B3, the two Enlightened, the ultimate) as much a press again.
// (2.63.0) Ko Ko, 26 Dec: "I want z x c to be powerful skills players are happy to unlock": the KEYS Z, X and C (the skills of a minute and two: b3, en1, en2;
// the slots called z, x and c are on W, R and S). A press of X was worth five seconds of fighting; it is worth eight or nine now, a press of C eighteen.
export const TARGET = { q: 13, w: 5, e: 3, z: 13, x: 14, c: 13, b1: 8, b2: 8, b3: 13, en1: 15, en2: 15, r: 9 };
export const TARGET_OF = {
  windrunner: { b3: 17, en1: 20, en2: 22 }, // (2.99.1) against real bosses he took three minutes where the rest took two: they open with a big blow and close with another, and he had none (tools/bossttk.mjs)
  shadowdancer: { b3: 15 } /* (2.42.0) Eclipse is her payoff */, berserker: { q: 12, w: 11 }, samurai: { q: 13, w: 9 }, sharpshooter: { q: 9, z: 14, b1: 12, r: 12 } /* (2.86.0) */, leymage: { q: 12, r: 11 }, pyromancer: { q: 11, e: 7 }, frostbinder: { q: 11 }, windrunner: { q: 13 }, grovekeeper: { q: 14, w: 11 } /* (2.93.0) her Sentinels are her A */,
};
const RUNG = { 60: [3, 0], 100: [4, 5], 200: [6, 10] };
const bench = (spec, level) => new Promise((res) => {
  const [r, p] = RUNG[level];
  execFile('node', [repo + '/test/bench-dps.mjs', spec], { env: { ...process.env, JSON: '1', AVG: '1', MID: '1', PCT1: '1', LEVEL: level, RARITY: r, PLUS: p, JOB: '1', SEEDS: process.env.SEEDS || '3', SECS: process.env.SECS || '240', ...(level >= 100 ? { ENL: '2' } : {}) }, maxBuffer: 1 << 24 }, (e, out) => {
    const l = String(out).split('\n').find((x) => x.startsWith('JSON ')); if (!l) return res(null);
    const J = JSON.parse(l.slice(5)), by = J.foot; res({ dps: J.dps, by, casts: J.casts });
  });
});
const T = JSON.parse(JSON.stringify(R.SHARE));
/** (2.42.0) Never under these: a subclass's own skill strikes at least as hard as the class's it takes the place of (test/ownicons.test.mjs). */
const FLOOR = { windrunner: { z: [2.1, 0.148, 0.114], c: [1, 0.165, 0.18] } };
const write = () => {
  for (const [s, K] of Object.entries(FLOOR)) for (const [k, m] of Object.entries(K)) if (T[s] && T[s][k]) T[s][k] = T[s][k].map((v, i) => Math.max(v, m[i]));
  const s = fs.readFileSync(file, 'utf8'), a = s.indexOf('// @share-table'), b = s.indexOf('// @share-end');
  fs.writeFileSync(file, s.slice(0, a) + '// @share-table\nexport const SHARE = {\n' + Object.entries(T).map(([k, v]) => `  ${k}: { ${Object.entries(v).map(([q, m]) => `${q}: [${m.map((x) => Number(x.toPrecision(3))).join(', ')}]`).join(', ')} },`).join('\n') + '\n};\n' + s.slice(b));
};
const Prev = {}, none = new Set(['shadowdancerw'] /* (2.63.0) a shadow placed, a spirit called: what they do is dealt under other names */); // keys that deal nothing of their own (a roll, a buff, a call): raising them changed nothing
const specs = process.argv[2] ? process.argv[2].split(',') : Object.keys(SPECS), L = [60, 100, 200], base = {};
const each = async (f) => { const q = specs.flatMap((s) => L.map((l, i) => [s, l, i])); await Promise.all([0, 1].map(async () => { while (q.length) await f(...q.shift()); })); };
for (let round = 0; round <= (Number(process.env.ROUNDS) || 6); round++) {
  const M = {}; await each(async (s, l) => { (M[s] ||= {})[l] = await bench(s, l); });
  if (round === 0) for (const s of specs) base[s] = Object.fromEntries(L.map((l) => [l, M[s][l].dps]));
  let worst = [];
  // a key whose share does not answer to its number (it deals through something else): left as it was
  if (round) for (const s of specs) for (const k of Object.keys(T[s] || {})) { let n = 0, dead = 0; L.forEach((l, i) => { const a = Prev[s] && Prev[s][l], b = M[s][l]; if (!a || !(a.by[k] > 0) || !a.t[k]) return; const dm = Math.log(T[s][k][i] / a.t[k][i]); if (Math.abs(dm) < 0.35) return; n++; if (Math.log(((b.by[k] || 1e-4) * b.dps) / (a.by[k] * a.dps)) / dm < 0.2) dead++; }); if (n && dead === n) { none.add(s + k); delete T[s][k]; } }
  for (const s of specs) { Prev[s] = {}; for (const l of L) Prev[s][l] = { ...M[s][l], t: JSON.parse(JSON.stringify(T[s] || {})) }; }
  for (const s of specs) { T[s] ||= {}; const want = { ...TARGET, ...(TARGET_OF[s] || {}) };
    L.forEach((l, i) => { const m = M[s][l], keys = Object.keys(want).filter((k) => !none.has(s + k) && m.by[k] > 0.002 && (m.casts[k] || 0) >= 1), sum = keys.reduce((n, k) => n + want[k], 0), has = keys.reduce((n, k) => n + m.by[k], 0);
      // together the keys deal most of what is dealt on foot (its basic attacks, its procs and passives the rest); a Windrunner's bow is more of him
      const onFoot = Object.values(m.by).reduce((n, v) => n + v, 0) - (m.by.fifth || 0), G = onFoot * (s === 'windrunner' ? 0.68 : 0.8), rest = onFoot - has, lift = has >= G && s !== 'windrunner' ? 1 : (G * rest) / (has * (onFoot - G)); // (his bow must keep its third: past G his keys come down too)
      for (const k of keys) { const go = (want[k] / sum) * has, off = (go / m.by[k]) * lift; worst.push([Math.abs(Math.log(off)), `${s} ${l} ${k} ${m.by[k].toFixed(1)}%, wants ${go.toFixed(1)}`]); (T[s][k] ||= [1, 1, 1]); T[s][k][i] = Math.max(0.1, Math.min(60, T[s][k][i] * Math.max(0.25, Math.min(5, Math.pow(off, 0.85))))); } }); }
  worst.sort((a, b) => b[0] - a[0]);
  console.log(`round ${round}: mean ${(100 * (Math.exp(worst.reduce((n, w) => n + w[0], 0) / worst.length) - 1)).toFixed(0)}% off; worst ${worst.slice(0, 4).map((w) => w[1]).join(' | ')}`);
  if (round < (Number(process.env.ROUNDS) || 6)) write();
}
