// (1.71.14) The gear icons rendered from models (assets/icons/gear, tools/models/gearjobs.mjs): every item a player can
// own has one, and every one listed was made.
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import { readdirSync } from 'node:fs';
import { GEAR_KEYS } from '../src/ui/gearkeys.js';
import { gearKey } from '../src/ui/itemicons.js';
import { rollItem, starterWeapon, WEAPONS, SLOTS, RARITIES, SETS } from '../src/sim/items.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const files = new Set(readdirSync(new URL('../assets/icons/gear', import.meta.url)).filter((f) => f.endsWith('.webp')).map((f) => f.slice(0, -5)));
ok([...GEAR_KEYS].every((k) => files.has(k)) && [...files].every((k) => GEAR_KEYS.has(k)), 'every listed icon was rendered, and nothing else', [...GEAR_KEYS].filter((k) => !files.has(k)).join(','));
let seed = 7; const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const none = [];
for (const cls of Object.keys(WEAPONS)) {
  if (!gearKey(starterWeapon(cls))) none.push('starter ' + cls);
  for (const slot of SLOTS) for (let ilvl = 1; ilvl <= 100; ilvl += 7) for (let r = 0; r < RARITIES.length; r++) {
    if (RARITIES[r].eternal) continue;
    const w = RARITIES.map((_, i) => (i === r ? 1 : 0));
    const it = rollItem(rng, ilvl, { weights: w, slot, cls });
    if (!gearKey(it)) none.push(`${cls} ${slot} ${ilvl} ${it.name}`);
  }
}
ok(none.length === 0, 'every rolled item, of every class, slot, level and rarity, has a picture made from its model', none.slice(0, 6).join(' | '));
const sets = [];
for (const id in SETS) if (!SETS[id].any) for (const slot of SLOTS) { const it = { slot, set: id, cls: SETS[id].cls, name: 'x', ilvl: 60, rarity: 5 }; if (!gearKey(it)) sets.push(id + ' ' + slot); }
ok(sets.length === 0, 'every set piece has its set\'s picture', sets.join(','));
const et = [];
for (const cls of Object.keys(WEAPONS)) if (!gearKey({ slot: 'weapon', cls, eternal: true })) et.push(cls);
for (const slot of SLOTS) if (slot !== 'weapon' && !gearKey({ slot, eternal: true })) et.push(slot);
ok(et.length === 0, 'every Eternal has its picture', et.join(','));
console.log(`gearicons: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
