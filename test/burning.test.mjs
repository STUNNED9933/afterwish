// (2.6.0) Burning: a hero made in a Burning window levels three at a time until CONFIG.BURNING.until.
import './helpers/legacy-skills.mjs';
import { CONFIG } from '../src/config.js';
import { World } from '../src/sim/world.js';
import { newCharSave, burningNow } from '../src/sim/chars.js';
import { expToNext } from '../src/sim/defs.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };
const B = CONFIG.BURNING;
ok(burningNow(Date.parse('2026-12-20T12:00:00Z')) && burningNow(Date.parse('2027-01-31T23:00:00Z')) && !burningNow(Date.parse('2027-02-01T00:00:01Z')) && !burningNow(Date.parse('2026-12-15T23:59:00Z')), 'the window: from the 16th of December to the end of the 31st of January');
const hero = (save) => new World({ seed: 1, mode: 'explore', cls: 'archer', save });
const w = hero(newCharSave('sharpshooter', 'Burny', 'Winter Burning'));
const ev = [];
for (let i = 0; i < 4; i++) { w.events.length = 0; w.gainExp(expToNext(w.player.level)); ev.push(...w.events.filter((e) => e.type === 'levelUp')); }
ok(w.player.level === 1 + 4 * (1 + B.extra) && ev.length === 4 * (1 + B.extra) && ev.filter((e) => e.burnt).length === 4 * B.extra, `a level earned brings ${B.extra} more (each a level-up of its own)`, w.player.level);
ok(w.player.skillPoints >= w.player.level - 1, 'and their points come with them');
const plain = hero(newCharSave('sharpshooter', 'Plain'));
for (let i = 0; i < 4; i++) plain.gainExp(expToNext(plain.player.level));
ok(plain.player.level === 5 && !plain.toSave().burning, 'a hero made outside a window: one at a time');
ok(hero(JSON.parse(JSON.stringify(w.toSave()))).player.burning === 'Winter Burning', 'kept in the save');
const top = hero(Object.assign(newCharSave('sharpshooter', 'Top', 'W'), { level: B.until - 2 }));
top.gainExp(expToNext(top.player.level));
ok(top.player.level === B.until, `never past level ${B.until}`, top.player.level);
top.gainExp(expToNext(top.player.level));
ok(top.player.level === B.until + 1, 'and from there, one at a time');
console.log(`burning: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
