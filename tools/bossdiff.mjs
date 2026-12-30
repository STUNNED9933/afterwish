// (2.107.0) Easy, Normal, Hard and Nightmare: how long each takes a hero of the level it is made for, and how often they fall. node tools/bossdiff.mjs [rooms] [diffs]
import { fight } from './bossttk.mjs';
import { bossBook, BOSS_DIFF_IDS, diffLevel } from '../src/sim/bossdiff.js';
const want = process.argv[2] ? process.argv[2].split(',') : null, diffs = process.argv[3] ? process.argv[3].split(',') : BOSS_DIFF_IDS, specs = (process.env.SPECS || 'berserker,sharpshooter,shadowdancer,pyromancer').split(',');
for (const b of bossBook()) if (!b.hall && (!want || want.includes(b.key))) for (const d of diffs) {
  const R = specs.map((s) => fight(s, b.key, { level: diffLevel(b.level, d), diff: d, seed: 11 })).filter(Boolean), won = R.filter((r) => r.dead), m = won.map((r) => r.secs).sort((x, y) => x - y);
  console.log(`${b.key.padEnd(14)} ${d.padEnd(9)} L${String(diffLevel(b.level, d)).padEnd(3)} won ${won.length}/${R.length}  ${m.length ? `${Math.round(m[0])} to ${Math.round(m[m.length - 1])} s, middle ${Math.round(m[m.length >> 1])}` : ''}  falls ${(R.reduce((a, r) => a + r.downs, 0) / R.length).toFixed(1)}  left ${R.filter((r) => !r.dead).map((r) => Math.round(r.left * 100) + '%').join(' ')}`);
}
