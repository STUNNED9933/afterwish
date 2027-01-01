// (2.6.0) Burning: a hero made in a Burning window levels three at a time until CONFIG.BURNING.until.
import './helpers/legacy-skills.mjs';
import { CONFIG } from '../src/config.js';
import { World } from '../src/sim/world.js';
import { newCharSave, burningNow, burnAllowance, lightFlame } from '../src/sim/chars.js';
import { expToNext } from '../src/sim/defs.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };
const B = CONFIG.BURNING;
ok(burningNow(Date.parse('2026-12-20T12:00:00Z')) && burningNow(Date.parse('2027-01-31T23:00:00Z')) && !burningNow(Date.parse('2027-02-01T00:00:01Z')) && !burningNow(Date.parse('2026-12-15T23:59:00Z')), 'the window: from the 16th of December to the end of the 31st of January');
{ // (2.63.1) then every season, by the calendar
  const at = (d) => { const w = burningNow(Date.parse(d + 'T12:00:00Z')); return w ? w.name : '-'; };
  const got = ['2027-02-10', '2027-03-15', '2027-03-16', '2027-04-30', '2027-05-01', '2027-06-16', '2027-08-01', '2027-10-31', '2027-12-15', '2027-12-31', '2028-01-31', '2028-02-01', '2028-03-20'].map(at).join();
  ok(got === '-,-,Spring Burning 2027,Spring Burning 2027,-,Summer Burning 2027,-,Autumn Burning 2027,-,Winter Burning 2027,Winter Burning 2027,-,Spring Burning 2028', 'Burning comes back each season on its own, each year its own event', got);
  const T = Date.parse('2027-04-01T12:00:00Z'), old = { a: { burning: 'Winter Burning' }, b: { burning: 'Winter Burning' } };
  ok(burnAllowance(old, T).left === 4 && burnAllowance({ a: { burning: 'Spring Burning 2027' } }, T).left === 3, 'last season\'s heroes do not count against this one');
}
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
{ // (2.122.0) an account's first hero: one level at a time to CONFIG.BURNING.first, so that each new thing has room; then it catches, and says so. One who has been there before burns from the start
  const now = Date.parse('2026-12-20T12:00:00Z'), F = lightFlame(true, {}, now), again = lightFlame(true, { a: { level: B.first, burning: 'Another' } }, now), low = lightFlame(true, { a: { level: 12 } }, now);
  ok(F.burning && F.burnFrom === B.first && again.burning && !again.burnFrom && low.burnFrom === B.first, 'the first hero of an account carries its flame unlit; once a hero has been to that level the next burns at once');
  const f = hero(newCharSave('sharpshooter', 'First', F.burning, null, 0, 'sharpshooter', F.burnFrom)); for (let i = 0; i < 5; i++) f.gainExp(expToNext(f.player.level)); ok(f.player.level === 6, 'unlit: one at a time', f.player.level);
  ok(hero(JSON.parse(JSON.stringify(f.toSave()))).player.burnFrom === B.first, 'kept in the save'); const g = hero(Object.assign(newCharSave('sharpshooter', 'Near', F.burning, null, 0, 'sharpshooter', F.burnFrom), { level: B.first - 1 }));
  g.events.length = 0; g.gainExp(expToNext(g.player.level)); ok(g.player.level === B.first && g.events.some((e) => e.type === 'burnLit'), 'at that level it catches', g.player.level); g.gainExp(expToNext(g.player.level)); ok(g.player.level === B.first + 1 + B.extra, 'and from there three at a time', g.player.level);
}
console.log(`burning: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
