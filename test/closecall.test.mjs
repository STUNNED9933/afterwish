// (2.78.0) sim/closecall.js: a Corsair's low die halves the next blow, a Jackpot mends; a Shadowdancer's shadow is struck in her place; the Sharpshooter's dragon is awake in Dragonsight.
import { World } from '../src/sim/world.js';
import { CLOSE_CALL } from '../src/sim/closecall.js';
let pass = 0, fail = 0; const ok = (c, n, i = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + n, i); } };
const hero = (cls, spec) => { const w = new World({ seed: 5, mode: 'explore', cls }); w.step(1 / 60); w.player.level = 60; w.command({ type: 'chooseSpec', id: spec }); w.step(1 / 60); w.recalcStats(); w.player.hp = w.player.stats.maxHp; w.player.invuln = 0; w.player.shield = 0; return w; };
{ const w = hero('rogue', 'corsair'), p = w.player, max = p.stats.maxHp, take = (d) => { const h = p.hp; p.invuln = 0; w.takeDamage(d, null, false); const t = h - p.hp; p.hp = max; return t; };
  ok(p.spec === 'corsair', 'a Corsair'); const whole = take(max * 0.2);
  for (const r of [1, 2, 3]) w.luckTurns(r); ok(p.closeN === CLOSE_CALL.most, 'two at most wait', p.closeN); w.luckTurns(5);
  const half = take(max * 0.2); ok(Math.abs(half / whole - 0.5) < 0.06, 'the next blow is halved', [half, whole]); ok(p.closeN === 1, 'and one is spent'); take(max * 0.2); ok(Math.abs(take(max * 0.2) / whole - 1) < 0.06, 'then a blow is a blow');
  p.closeN = 1; take(max * 0.005); ok(p.closeN === 1, 'a scratch spends none');
  p.hp = max * 0.5; p.sureSix = true; w.castLuck('q'); ok(p.hp > max * 0.5, 'a Jackpot mends'); }
{ const w = hero('rogue', 'shadowdancer'), p = w.player, max = p.stats.maxHp; w.shadows = []; p.shadeAt = 0;
  ok(w.closeCall(max * 0.3) === max * 0.3, 'no shadow: the blow is hers'); const pid = w.cur.pid; w.shadows = [{ id: 901, pid, x: 3, z: 0, t: 5 }, { id: 902, pid, x: 4, z: 0, t: 2 }];
  ok(w.closeCall(max * 0.05) === max * 0.05 && w.shadows.length === 2, 'a small one is hers too'); ok(w.closeCall(max * 0.3) === 'none' && w.shadows.length === 1 && w.shadows[0].id === 901, 'a great one cuts the shadow with the least time left');
  ok(w.closeCall(max * 0.3) !== 'none' && w.shadows.length === 1, 'and not twice in a row'); }
console.log(`closecall: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
