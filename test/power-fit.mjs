// (level 200) Fits the subclasses' power (src/sim/balance.js: POWER.mid.spec, POWER.late.spec, ETERNAL_POWER) on the boss
// bench for an average player (test/bench-dps.mjs AVG=1), after the gear was toned down: crit and haste no longer
// carry the late game, and an Eternal set is no longer a thousand times an Immortal one. The old factors were fitted to
// even the subclasses out under those numbers, and under the new ones they pulled them apart (the Sharpshooter's
// Eternal factor was 27.9, the Bulwark's 1.4).
//
// Every subclass is brought to one number at each rung: a share of what the middle subclass dealt there in 1.106.0
// (LIVE), the game as it was before the tone-down. Ko Ko, 13 December 2026: the gear "quite strong right now", so a little
// under it: 0.85 of it on the road (level 75 in Epics), 0.75 at the top of it (Immortals +10). An Eternal set (five at
// level 30) aims at ETERNAL_OVER times the Immortal +10 target. Each round runs the bench and moves every factor by target / measured.
//   node test/power-fit.mjs            fit late, then Eternal, then mid, and write them into src/sim/balance.js
//   node test/power-fit.mjs check      measure only
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
const repo = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const FILE = repo + '/src/sim/balance.js';
const ETERNAL_OVER = 2.5, ROUNDS = 7;
/** The middle subclass on the bench (AVG=1) in 1.106.0, and the share of it each rung aims at. */
const LIVE = { mid: 85818, late: 5862740 }, SHARE = { mid: 0.85, late: 0.75 };
const SPECS = ['berserker', 'bulwark', 'samurai', 'sharpshooter', 'windrunner', 'grovekeeper', 'assassin', 'shadowdancer', 'corsair', 'pyromancer', 'frostbinder', 'leymage'];

function bench(env) {
  const out = execFileSync('node', [repo + '/test/bench-dps.mjs'], { env: { ...process.env, AVG: '1', ...env }, encoding: 'utf8', maxBuffer: 1 << 24 });
  const got = {};
  for (const l of out.split('\n')) { const m = l.match(/^(\w+)\s+ad .*\| boss dps\s+(\d+)/); if (m && SPECS.includes(m[1])) got[m[1]] = Number(m[2]); }
  return got;
}
const q3 = (o) => { const v = Object.values(o).sort((a, b) => a - b); const i = (v.length - 1) * 0.75, lo = Math.floor(i); return v[lo] + (v[Math.ceil(i)] - v[lo]) * (i - lo); };
const fmt = (o) => '{ ' + SPECS.map((s) => `${s}: ${+o[s].toFixed(3)}`).join(', ') + ' }';

function readTable(re) {
  const src = fs.readFileSync(FILE, 'utf8'), m = src.match(re);
  if (!m) throw new Error('not found: ' + re);
  return Object.fromEntries([...m[1].matchAll(/(\w+): ([\d.]+)/g)].map((x) => [x[1], Number(x[2])]));
}
function writeTable(re, table) {
  const src = fs.readFileSync(FILE, 'utf8');
  fs.writeFileSync(FILE, src.replace(re, (all, inner) => all.replace(`{ ${inner} }`, fmt(table)).replace(`{${inner}}`, fmt(table))));
}
const LATE = /late: \{\n\s+base: [^\n]*\n\s+spec: \{ ([^}]*) \}/;
const MID = /mid: \{\n\s+base: [^\n]*\n(?:\s+\/\/[^\n]*\n)*\s+spec: \{ ([^}]*) \}/;
const ETER = /export const ETERNAL_POWER = \{ ([^}]*) \}/;

function fit(name, re, env, targetOf) {
  let table = readTable(re);
  for (let r = 0; r < ROUNDS; r++) {
    const got = bench(env), target = targetOf(got);
    const worst = Math.max(...SPECS.map((s) => Math.abs(Math.log(got[s] / target))));
    console.log(`${name} round ${r + 1}: target ${Math.round(target).toLocaleString()}, furthest off x${Math.exp(worst).toFixed(2)}`);
    if (worst < Math.log(1.04)) break;
    for (const s of SPECS) table[s] = Math.max(0.05, Math.min(60, table[s] * Math.min(4, Math.max(0.25, target / got[s]))));
    writeTable(re, table);
  }
  return table;
}

if (process.argv[2] === 'check') {
  for (const [n, env] of [['mid (L75 Epic)', { MID: '1' }], ['late (Immortal +10)', {}], ['Eternal 30', { ETERNAL: '1' }]]) {
    const got = bench(env);
    const t = n.startsWith('mid') ? LIVE.mid * SHARE.mid : n.startsWith('late') ? LIVE.late * SHARE.late : LIVE.late * SHARE.late * ETERNAL_OVER;
    console.log(n.padEnd(20), 'target', Math.round(t).toLocaleString(), ' ', SPECS.map((s) => `${s} ${(got[s] / t).toFixed(2)}`).join(' '));
  }
} else {
  // (gear rework) Ko Ko, 14 December 2026: gear by level, stats only, no haste. The road (level 75, the mid rung) keeps
  // its strength: every subclass to the same number as before. Past 100 the gear makes a flatter curve of its own (the
  // climb is refitted to it: levels200.js heroCp), so the top rung only evens the subclasses out at their middle, and
  // Eternals have no passives any more: one factor for all (1).
  const med = (o) => { const v = Object.values(o).sort((a, b) => a - b); return Math.sqrt(v[5] * v[6]); };
  writeTable(ETER, Object.fromEntries(SPECS.map((s) => [s, 1])));
  fit('mid', MID, { MID: '1' }, () => LIVE.mid * SHARE.mid);
  let lateTarget = null;
  fit('late', LATE, {}, (got) => (lateTarget = lateTarget || med(got)));
}
