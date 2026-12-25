// (2.52.0) A picture for everything a hero holds or buys. Ko Ko, 25 Dec 2026: "there needs to be icons for all the items from the shop so players can visualize the items
// and remember them". Everything any shop sells and any bag holds has one, the picture is there, and no two things on one shelf wear the same.
// node test/goods.test.mjs
import fs from 'node:fs';
import { GOODS, goodOf } from '../src/ui/goods.js';
import { FEST_SHOP } from '../src/sim/festival.js';
import { EXP_SHOP } from '../src/net/expedition.js';
import { BREACH_SHOP } from '../src/sim/breach.js';
import { CASH_SHOP } from '../src/sim/cashshop.js';
import { USE } from '../src/sim/consumables.js';
import { MISC } from '../src/sim/items.js';
let good = 0, bad = 0;
const ok = (c, what, more = '') => { if (c) good++; else { bad++; console.log('FAIL', what, more); } };
const file = (g) => fs.existsSync(new URL(`../assets/icons/items/${g}.webp`, import.meta.url));
ok(![...GOODS].some((g) => !file(g)), 'every picture named is there', [...GOODS].filter((g) => !file(g)).join(', '));
for (const [shelf, list, pic] of [
  ['festival stall', FEST_SHOP, (S) => goodOf(S.use || S.misc, S.name)], ['expedition stores', EXP_SHOP, (S) => goodOf(S.name)], ['Breach exchange', BREACH_SHOP, (S) => goodOf(S.misc || S.kind, S.name)],
  ['Wishing Shop', CASH_SHOP, (S) => goodOf(S.id)], ['Use tab', Object.entries(USE).map(([id, d]) => ({ id, name: d.name })), (S) => goodOf(S.id)], ['pouch', Object.entries(MISC).map(([id, d]) => ({ id, name: d.name })), (S) => goodOf(S.id)],
]) {
  const by = new Map();
  for (const S of list) { const g = pic(S); ok(g && file(g), `${shelf}: a picture for ${S.name || S.id}`, g); if (!by.has(g)) by.set(g, []); by.get(g).push(S.name || S.id); }
  const twice = [...by.values()].filter((v) => v.length > 1 && !v.every((n) => /snowpal/i.test(n)));
  ok(!twice.length, `${shelf}: no two things look the same`, JSON.stringify(twice));
}
ok(goodOf('nothing', 'a thing with no name') === '', 'what has no picture says so');
console.log(`goods: ${good} passed, ${bad} failed`);
process.exit(bad ? 1 : 0);
