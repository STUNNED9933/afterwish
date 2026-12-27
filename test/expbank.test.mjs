// (2.77.3) EXP earned at the top level is saved (p.expBank), in the save and through it, and paid when the top moves.
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { expToNext, savedLevels } from '../src/sim/defs.js';
let pass = 0, fail = 0; const ok = (c, m, i = '') => { if (c) pass++; else { fail++; console.log('FAIL', m, i); } };
const make = (save) => new World({ seed: 3, mode: 'explore', cls: 'mage', save }), TOP = CONFIG.MAX_LEVEL;
const w = make({ v: 2, level: TOP, pace4: true, pace5: true, pace6: true }), p = w.player;
w.gainExp(1e6); const one = p.expBank; ok(one > 0 && p.exp === 0 && p.level === TOP, 'at the top a kill fills the bank and not the bar', [one, p.exp]);
for (let i = 0; i < 3; i++) w.gainExp(1e6); ok(Math.abs(p.expBank - 4 * one) <= 4, 'and it adds up');
const s = JSON.parse(JSON.stringify(w.toSave())); ok(s.expBank === p.expBank, 'it is in the save');
ok(make(s).player.expBank === p.expBank, 'and comes back out of it'); ok(!('expBank' in JSON.parse(JSON.stringify(make({ v: 2, level: 5 }).toSave()))), 'a hero below the top has none, and no line for it');
ok(make({ ...s, expBank: 'x' }).player.expBank === 0, 'a broken one is none');
const near = make({ v: 2, level: TOP - 1, pace4: true, pace5: true, pace6: true }); near.player.exp = 0; near.gainExp(expToNext(TOP - 1) * 3); ok(near.player.level === TOP && near.player.expBank > 0, 'what is over as the last level comes is saved too');
{ // the top moves (the save is a level under it now)
  const L = savedLevels(expToNext(TOP) + 5, TOP); ok(L.n === 1 && L.have === 5, 'shown as levels past the top', JSON.stringify(L));
  const bank = expToNext(TOP) + expToNext(TOP + 1) + 7, was = CONFIG.MAX_LEVEL; CONFIG.MAX_LEVEL = was + 20;
  try { const v = make({ ...s, expBank: bank }); let paid = 0; for (let i = 0; i < 3; i++) { v.step(CONFIG.TICK); paid += v.events.filter((e) => e.type === 'bankPaid').length; v.events.length = 0; } ok(v.player.level === was + 2 && v.player.exp === 7 && v.player.expBank === 0 && paid === 1, 'the day it does, the levels come at once, and once', [v.player.level, v.player.exp, paid]); } finally { CONFIG.MAX_LEVEL = was; }
}
console.log(`expbank: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
