// (2.111.0) A calmer start (ui/calm.js): what comes on the screen, and when. The game's own page must have every button named here, and no two come at once.
import { readFileSync } from 'node:fs';
import { CALM, nameShown } from '../src/ui/calm.js';
let pass = 0, fail = 0; const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };
const html = readFileSync('src/index.html', 'utf8'), lv = Object.values(CALM.bar).map((x) => x[0]);
for (const id of Object.keys(CALM.bar)) ok(html.includes(`id="${id}"`), `${id} is on the page`);
ok(new Set(lv).size === lv.length && lv.every((x) => x >= 2 && x <= 30), 'each comes at a level of its own, and all by the 2nd Job', lv.join());
for (const [, why] of Object.values(CALM.bar)) ok(!why || why.length < 90, 'and says so briefly');
ok(!nameShown(1, 'npc', false, 400) && nameShown(1, 'npc', false, 9) && nameShown(1, 'npc', true, 400) && nameShown(60, 'npc', false, 400), 'a new hero sees who has a quest and who is near; a hero further along sees everybody');
ok(!nameShown(4, 'sign', false, 400) && nameShown(5, 'sign', false, 400), 'and glimmers a little sooner');
console.log(`calm: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
