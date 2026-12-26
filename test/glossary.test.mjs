// (1.74.15) The Glossary (src/ui/glossary.js): Ko Ko, "a page where players can understand all the terms again". It is
// read from the game's data, so this checks that every class and subclass has its passives and its mark on it, and that
// a hero of every subclass sees their own.
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import { glossaryPage, firstLine, skillName } from '../src/ui/glossary.js';
import { CLASSES } from '../src/sim/classes.js';
import { SPECS } from '../src/sim/talents.js';
import { BOOK, PASSIVE_SLOTS } from '../src/sim/skillbook.js';
import { REACTIONS } from '../src/sim/chains.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const unesc = (s) => s.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const all = unesc(glossaryPage(null));
for (const [id, C] of Object.entries(CLASSES)) ok(all.includes(C.passive.name), `${id}: its class passive is listed`);
for (const [id, S] of Object.entries(SPECS)) {
  ok(all.includes(S.perk.name), `${id}: its passive ${S.perk.name} is listed`);
  for (const k of PASSIVE_SLOTS) ok(!BOOK[id] || !BOOK[id][k] || all.includes(BOOK[id][k].name), `${id}: ${k} is listed`);
  ok(!REACTIONS[id] || all.includes(REACTIONS[id].primer), `${id}: its mark is listed`);
  ok(!REACTIONS[id] || !/^[A-Z0-9]{1,2}$/.test(skillName(id, REACTIONS[id].primerSlot)), `${id}: its mark's skill has a name`, skillName(id, REACTIONS[id].primerSlot));
  const mine = unesc(glossaryPage({ cls: S.cls, player: { spec: id }, kit: {} }));
  ok(mine.includes('Your hero') && mine.includes(S.name), `a ${S.name} sees their own hero first`);
  ok(!REACTIONS[id] || Object.values(REACTIONS[id].by || {}).every((x) => mine.includes(x.name)), `a ${S.name} sees every chain reaction of their mark`);
}
for (const w of ['>Tempo<', 'Combo chain', 'Mind-Lock', 'Animus']) ok(!all.includes(w), `"${w}" is gone from the game, and from here (2.56.0)`);
for (const w of ['Parry', 'Stunned', 'Auto-aim', 'Resonance', 'Bonus Lines' /* (2.66.0) was Potential */, 'BURNING', 'HOARFROST', 'EXPOSED']) ok(all.includes(w), `"${w}" is explained`);
ok(firstLine('+25 ability haste. Basic attacks deal 60% damage. More.') === '+25 ability haste. Basic attacks deal 60% damage.', 'a very short first sentence takes the next with it');
console.log(`glossary: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
