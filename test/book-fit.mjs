// (1.35.1) Fits BOOK_POWER (src/sim/balance.js): the power of the class skills (z x c) and the book's (b1 b2 b3), for
// each subclass at each of five rungs, so that an average player who presses the whole bar deals about TARGET times
// what one who presses Q W E R alone does. The gain is close to a straight line in the power (damage added, less the
// time the extra presses take), so two measurements give a first answer, and each further round corrects it.
//   node test/book-fit.mjs            fit and print the table
//   node test/book-fit.mjs check      only measure what src/sim/balance.js holds now
//   SEEDS=5 node test/book-fit.mjs check   the same over five fights each (test/bench-dps.mjs)
import { execFile } from 'node:child_process';
const repo = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const { BOOK_POWER } = await import(repo + '/src/sim/balance.js');
const TARGET = 1.2, LO = 0.3, HI = 40, ROUNDS = 4;
const RUNGS = [['early', { MID: '1', LEVEL: '40', RARITY: '2' }], ['mid', { MID: '1', LEVEL: '75', RARITY: '3' }], /* (gear rework) no 'high' rung: haste is gone, the top is one rung */ ['late', {}], ['eternal', { ETERNAL: '1' }]]
  .filter(([k]) => !process.env.RUNGS || process.env.RUNGS.split(',').includes(k)); // RUNGS=high,late: only those
const SPECS = ['berserker', 'bulwark', 'samurai', 'sharpshooter', 'windrunner', 'grovekeeper', 'assassin', 'shadowdancer', 'corsair', 'pyromancer', 'frostbinder', 'leymage'];
const bench = (env) => new Promise((res, rej) => execFile('node', [repo + '/test/bench-dps.mjs', SPECS.join(',')], { env: { ...process.env, AVG: '1', ...env }, maxBuffer: 1 << 24 }, (err, out) => {
  if (err) return rej(err);
  const d = {};
  for (const l of out.split('\n')) { const m = l.match(/^(\S+)\s+ad .*boss dps\s+(\d+)/); if (m) d[m[1]] = Number(m[2]); }
  res(d);
}));
const median = (a) => { const s = [...a].sort((x, y) => x - y); return (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2; };
const clamp = (v) => Math.max(LO, Math.min(HI, v));
const show = (name, P, g) => console.log(`${name.padEnd(8)} gain: middle ${median(SPECS.map((s) => g[s])).toFixed(2)}, ${SPECS.map((s) => `${s.slice(0, 5)} ${g[s].toFixed(2)}`).join(' ')}\n         power: ${SPECS.map((s) => `${s.slice(0, 5)} ${P[s]}`).join(' ')}`);
const T = JSON.parse(JSON.stringify(BOOK_POWER));
const checkOnly = process.argv[2] === 'check';
for (const [key, env] of RUNGS) {
  const base = await bench({ ...env, BOOK: '0' });
  const at = async (P) => { const got = await bench({ ...env, BOOK_POWER: JSON.stringify({ ...T, [key]: P }) }); const g = {}; for (const s of SPECS) g[s] = got[s] / base[s]; return g; };
  const now = Object.fromEntries(SPECS.map((s) => [s, T[key][s] ?? 1]));
  if (checkOnly) { show(key, now, await at(now)); continue; }
  const all = (v) => Object.fromEntries(SPECS.map((s) => [s, v]));
  const [g1, g4] = await Promise.all([at(all(1)), at(all(4))]);
  // per subclass: the line through (1, g1) and (4, g4); where the presses' damage explains nothing of the gain (a flat
  // or falling line: the bot's timing, not the skills), the middle of the others
  let P = {}, odd = [];
  for (const s of SPECS) { const slope = (g4[s] - g1[s]) / 3; if (slope > 0.004) P[s] = clamp(1 + (TARGET - g1[s]) / slope); else odd.push(s); }
  // and where even the least power leaves the gain well over the target, the gain is not the skills' damage either (the
  // Sharpshooter's bot at level 40: with more to press, its Steady Breath happens to fall before Deadeye more often)
  { const low = await at(Object.fromEntries(SPECS.map((s) => [s, P[s] === LO ? LO : P[s] ?? 1]))); for (const s of SPECS) if (P[s] === LO && low[s] > TARGET + 0.1) { odd.push(s); delete P[s]; } }
  for (const s of odd) P[s] = Math.round(median(SPECS.filter((x) => !odd.includes(x)).map((x) => P[x])) * 100) / 100;
  let pts = Object.fromEntries(SPECS.map((s) => [s, [[1, g1[s]], [4, g4[s]]]]));
  let g = await at(P);
  for (let r = 0; r < ROUNDS; r++) {
    let moved = false;
    for (const s of SPECS) {
      pts[s].push([P[s], g[s]]);
      if (odd.includes(s) || Math.abs(g[s] - TARGET) <= 0.04) continue;
      // the line through the two measurements nearest the target
      const near = [...pts[s]].sort((a, b) => Math.abs(a[1] - TARGET) - Math.abs(b[1] - TARGET)), [a, b] = [near[0], near.find((q) => Math.abs(q[0] - near[0][0]) > 1e-6) || near[1]];
      const slope = (b[1] - a[1]) / (b[0] - a[0] || 1e-9);
      if (!(slope > 0.004)) continue;
      const v = clamp(a[0] + (TARGET - a[1]) / slope);
      if (Math.abs(v - P[s]) > 0.01) { P[s] = v; moved = true; }
    }
    if (!moved) break;
    g = await at(P);
  }
  for (const s of SPECS) P[s] = Math.round(P[s] * 100) / 100;
  T[key] = P;
  show(key, P, await at(P));
  if (odd.length) console.log(`         (${odd.join(', ')}: the gain does not follow the power here; given the middle of the others)`);
}
console.log('export const BOOK_POWER = {\n' + Object.keys(T).map((k) => [k]).map(([k]) => `  ${k}: { ${SPECS.map((s) => `${s}: ${T[k][s] ?? 1}`).join(', ')} },`).join('\n') + '\n};');
