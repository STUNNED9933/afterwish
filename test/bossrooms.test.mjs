// (2.16.1) Every subclass against every boss with a fitted fight (tools/bossttk.mjs), played as the average player: each
// fight ends with the boss down or the hero's lives spent, never with the hero walked out of the room alive (the
// Mycelord fought by his door, and a hero waiting out a wind-up there was taken to the Hollow, the boss at half) and
// never at the time limit with both still standing (a boss stuck, unreachable or unhurt). About two minutes.
import { World } from '../src/sim/world.js';
import { MAPS } from '../src/sim/maps.js';
import { BOSS_GROUP } from '../src/sim/bossing.js';
import { LEDGER_SPECS } from '../src/sim/ledger.js';
let W = null;
const s0 = World.prototype.step;
World.prototype.step = function (dt) { W = this; return s0.call(this, dt); };
const { fight } = await import('../tools/bossttk.mjs');
let pass = 0, fail = 0, won = 0, n = 0;
const ok = (c, name, info = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (info ? '  ' + info : '')); } };
const rooms = Object.entries(MAPS).filter(([, m]) => m.bossOnly && m.boss && BOSS_GROUP[m.boss]);
for (const [id] of rooms) for (const spec of LEDGER_SPECS) {
  const r = fight(spec, id, { seed: 11 });
  ok(r, `${spec} in ${id}: a fight`);
  if (!r) continue;
  n++; if (r.dead) won++;
  const here = W.map && W.map.id === id;
  ok(r.dead || !here || r.downs >= 5 /* (2.78.0) the last of five lives spent in the very last seconds is a fight lost, not a fight stuck */, `${spec} in ${id}: not stuck at the time limit`, `${Math.round(100 * r.left)}% left`);
  ok(r.dead || here || r.downs >= 5 || W.player.dead, `${spec} in ${id}: never out of the room alive mid-fight`, `on ${W.map && W.map.id}`);
}
ok(won >= n * 0.9, `the average player wins at least 9 fights in 10 (${won} of ${n})`);
console.log(`bossrooms: ${pass} passed, ${fail} failed (${won} of ${n} won)`);
if (fail) process.exitCode = 1;
