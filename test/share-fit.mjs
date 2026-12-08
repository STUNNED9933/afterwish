// (1.32) What the skills' own cooldown floors (CONFIG.CD_SHARE) did to each subclass on the boss bench, rung by rung:
// the same bench (AVG=1) in this tree and in a checkout of the game before the floors, and the factor that holds each
// subclass where it was at each rung's haste. The table goes in SHARE_CURVE (src/sim/balance.js).
//   git worktree add /tmp/aw-old 6c6967db && ln -s $PWD/node_modules /tmp/aw-old/node_modules && cp test/bench-dps.mjs /tmp/aw-old/test/
//   node test/share-fit.mjs /tmp/aw-old
import { execFileSync } from 'node:child_process';
import { shareFactor } from '../src/sim/balance.js';
const OLD = process.argv[2] || '/tmp/aw-old', NEW = new URL('..', import.meta.url).pathname;
const RUNGS = [
  ['L55 Epic', { MID: '1', LEVEL: '55', RARITY: '3' }], ['L75 Epic', { MID: '1', LEVEL: '75', RARITY: '3' }], ['L90 Epic', { MID: '1', LEVEL: '90', RARITY: '3' }],
  ['L100 Epic', { LATE_RARITY: '3', LATE_PLUS: '0' }], ['L100 Ancient', { LATE_RARITY: '5', LATE_PLUS: '0' }], ['Immortal +0', { LATE_RARITY: '6', LATE_PLUS: '0' }],
  ['Immortal +3', { LATE_RARITY: '6', LATE_PLUS: '3' }], ['Immortal +6', { LATE_RARITY: '6', LATE_PLUS: '6' }], ['Immortal +10', { LATE_RARITY: '6', LATE_PLUS: '10' }],
];
const run = (dir, env) => {
  const out = execFileSync('node', ['test/bench-dps.mjs'], { cwd: dir, env: { ...process.env, AVG: '1', ...env }, encoding: 'utf8', maxBuffer: 1 << 24 });
  const rows = {};
  for (const line of out.split('\n')) { const m = line.match(/^(\w+)\s.*haste\s+(\d+)\s*\|\s*boss dps\s+(\d+)/); if (m && !/\(base\)/.test(line)) rows[m[1]] = { haste: Number(m[2]), dps: Number(m[3]) }; }
  return rows;
};
const table = {};
for (const [name, env] of RUNGS) {
  const a = run(OLD, env), b = run(NEW, env);
  for (const spec of Object.keys(b)) {
    if (!a[spec]) continue;
    const raw = b[spec].dps / shareFactor(spec, b[spec].haste); // what this tree deals with no correction
    (table[spec] = table[spec] || []).push({ rung: name, haste: b[spec].haste, old: a[spec].dps, now: b[spec].dps, need: a[spec].dps / raw });
  }
  console.error('done', name);
}
for (const [spec, rows] of Object.entries(table)) console.log(spec.padEnd(13), rows.map((r) => `${r.haste}:${r.need.toFixed(3)}(${Math.round(r.now / r.old * 100)}%)`).join('  '));
console.log(JSON.stringify(Object.fromEntries(Object.entries(table).map(([s, rows]) => [s, rows.map((r) => [r.haste, Number(r.need.toFixed(3))])]))));
