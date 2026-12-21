// (2.16.0) The damage audit (tools/dmgaudit.mjs) as a test: every subclass on a real boss at two of the ledger's rungs,
// played as the average player, each blow checked: a number above zero, under half the boss's health, under 20 times
// its skill's usual blow, no skill over 90% of the damage. Ko Ko: "we need ways to ensure every damage is calculated
// properly so that all characters have a even playing field." (The ledger, test/ledger.test.mjs, evens the totals.)
import { audit } from '../tools/dmgaudit.mjs';
import { LEDGER_SPECS } from '../src/sim/ledger.js';
let pass = 0, fail = 0;
const ok = (c, name, info = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (info ? '  ' + info : '')); } };
for (const [lv, map] of [[60, 'sickroom'], [150, 'laststep']]) {
  for (const spec of LEDGER_SPECS) {
    const a = audit(spec, map, 11);
    ok(a, `${spec} at ${lv}: a fight`);
    if (!a) continue;
    ok(a.rows.length > 0, `${spec} at ${lv}: blows landed on the boss`);
    ok(!a.fails.length, `${spec} at ${lv}: every blow sound`, a.fails.join('; '));
  }
}
console.log(`dmgaudit: ${pass} passed, ${fail} failed`);
if (fail) process.exitCode = 1;
