// (2.37.0) No combo is spent on bringing Q back. Ko Ko, 24 Dec: "the combos that lower his q cooldown is useless as it is on low cd now". Q comes back
// at a swing's pace for everyone (weave.js Q_PACE), so a follow-up or a Casebook pair that only shortens it does nothing.
//   node test/qhaste.test.mjs
import fs from 'node:fs';
import { FOLLOWS } from '../src/sim/follows.js';
import { Q_PACE } from '../src/sim/weave.js'; // (2.68.0) each kit's own pace (it was 0.35 s for all)
const bad = [];
for (const [spec, F] of Object.entries(FOLLOWS)) for (const [slot, f] of Object.entries(F)) {
  if ((f.back || []).some(([k]) => k === 'q')) bad.push(`${spec} ${f.name}: brings Q`);
  if (slot === 'q' && f.refund) bad.push(`${spec} ${f.name}: refunds Q`);
  if (f.ready === 'q') bad.push(`${spec} ${f.name}: readies Q`);
}
for (const m of fs.readFileSync(new URL('../src/sim/codex.js', import.meta.url), 'utf8').matchAll(/P\('\w+', '\w+', '([^']+)', 'haste', \{ slots: \['q'\]/g)) bad.push(`Casebook ${m[1]}`);
if (Math.max(...Object.values(Q_PACE)) <= 1 && bad.length) { console.log('FAIL ' + bad.join(' | ')); process.exit(1); }
console.log('qhaste: passed');
