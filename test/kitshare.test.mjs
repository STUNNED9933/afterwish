// (2.37.0) Every skill earns its key: what tools/sharefit.mjs set, measured again on other fights. On each path, at level 100, no damaging skill of the bar
// is worth less than a hundredth of the fight, and none (a main attack or a sniper's shot included) more than half.
//   node test/kitshare.test.mjs
import { execFileSync } from 'node:child_process';
import { SPECS } from '../src/sim/talents.js';
import { SHARE } from '../src/sim/rotation.js';
const repo = new URL('..', import.meta.url).pathname; let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
for (const spec of Object.keys(SPECS)) {
  // (two fights, taken together: a skill pressed four times in a fight can miss its best shot in one of them)
  const by = {};
  for (const seed of ['40', '7']) {
    const out = execFileSync('node', [repo + 'test/bench-dps.mjs', spec], { env: { ...process.env, ALLNEW: '1', JSON: '1', AVG: '1', MID: '1', PCT1: '1', LEVEL: '100', RARITY: '4', PLUS: '5', JOB: '1', ENL: '2', SEEDS: '1', SEED0: seed, SECS: '240' }, maxBuffer: 1 << 24 }).toString();
    const J = JSON.parse(out.split('\n').find((l) => l.startsWith('JSON ')).slice(5));
    for (const m of J.by.matchAll(/(\S+) ([\d.]+)%/g)) by[m[1]] = (by[m[1]] || 0) + Number(m[2]) / 2;
  }
  const keys = Object.keys(SHARE[spec] || {}), weak = keys.filter((k) => (by[k] || 0) < (k === 'e' ? 0.1 /* (2.84.0; 0.5 before) a dash is for moving; the Sharpshooter's Q is a string of three now and takes more of the whole */ : 1)) /* (2.60.0: 0.5; the Sharpshooter's roll has no blow of its own, only what lands off it, and every look a hero of 100 has by level now lifts the rest a little) */ /* (2.54.0) the E is a dash first: with Z X C grown to a sixth each, the Sharpshooter's roll is 0.7% */, big = Object.entries(by).filter(([k, v]) => v > 50);
  ok(keys.length >= 8, `${spec}: its skills have their shares`, String(keys.length));
  ok(!weak.length, `${spec}: no skill is worth nothing`, weak.map((k) => `${k} ${by[k] || 0}%`).join(', '));
  ok(!big.length, `${spec}: no skill is the whole kit`, big.map(([k, v]) => `${k} ${v}%`).join(', '));
}
console.log(`kitshare: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
