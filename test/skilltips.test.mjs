// (2.6.3) Ko Ko: "make sure all the skill descriptions are consistent, all skills should have dmg calculations shown".
// The tooltip's damage (World.abilityBreakdown) is what a skill really deals (abilityDamage, times class power), for
// every key of every class and subclass, and every skill that deals damage shows some (Z, X, C and the 5th Job's showed
// none: NaN). And the next level's gain (skillNextGain) is that level's, not the old ranks' fixed step.
//   node test/skilltips.test.mjs
import { World } from '../src/sim/world.js';
import { SPECS } from '../src/sim/talents.js';
import { geared } from './balance.mjs';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };
const BUFF_ONLY = new Set(['Evasive Roll', 'Nightstep']); // movement and a buff: they say what they give instead
for (const cls of ['warrior', 'archer', 'rogue', 'mage']) {
  for (const spec of [null, ...Object.keys(SPECS).filter((s) => SPECS[s].cls === cls)]) {
    for (const L of [20, 160]) {
      const save = Object.assign(geared(cls, L, 4), spec ? { spec, level: L } : { level: L });
      const w = new World({ seed: 1, mode: 'explore', cls, save });
      for (const slot of Object.keys(w.kit)) {
        const d = w.kit[slot];
        if (!d || d.passive || d.bookPassive) continue;
        const b = w.abilityBreakdown(slot), real = w.abilityDamage(slot) * b.power;
        ok(Math.abs(b.final - real) <= Math.abs(real) * 1e-6 + 1e-9, `${spec || cls} ${L} ${slot} ${d.name}: the tooltip's damage is what it deals`, `${b.final} vs ${real}`);
        if (!BUFF_ONLY.has(d.name)) ok(b.final > 0, `${spec || cls} ${L} ${slot} ${d.name}: shows its damage`, b.final);
        const g = w.skillNextGain(slot);
        if (g && !g.learn) ok(g.dmg >= 1 && g.dmg < 1.6 && g.cd <= 1 && g.cd > 0.5, `${spec || cls} ${slot} ${d.name}: a next level that makes sense`, JSON.stringify(g));
      }
    }
  }
}
// a skill on the page: its next level is the step between its levels' ranks, smaller than the old rank's +28%
{
  const w = new World({ seed: 1, mode: 'explore', cls: 'warrior', save: Object.assign(geared('warrior', 40, 4), { level: 40 }) });
  const q = w.kit.q;
  ok(q.treeMax > 1, 'Cleave is on the skill page', q.treeMax);
  if (q.treeLv < q.treeMax) { const g = w.skillNextGain('q'); ok(g && g.dmg > 1 && g.dmg < 1.28, 'its next level: less than the old +28%, more than nothing', JSON.stringify(g)); }
}
console.log(`skilltips: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
