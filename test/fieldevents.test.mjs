// (gear rework, stage 5, 14 December 2026) The world's own events, MapleStory's way (sim/surprises.js EVENTS.rune, .hunt).
// Ko Ko: the world events "do not really feel great"; rare field events that boost EXP instead: runes, touched for a
// timed EXP buff, and portals to a short bonus challenge, like MapleStory's bounty portals.
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { MAPS } from '../src/sim/maps.js';
import { EVENTS } from '../src/sim/surprises.js';
import { expToNext } from '../src/sim/defs.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };
const run = (w, s) => { const evs = []; for (let i = 0; i < Math.round(s * 60); i++) { w.player.hp = w.player.stats.maxHp; w.step(CONFIG.TICK); evs.push(...w.events); w.events.length = 0; } return evs; };
const field = (level = 40) => { const w = new World({ seed: 8, mode: 'explore', cls: 'warrior', save: { v: 2, level } }); w.loadMap('fen', MAPS.fen.portals[0].to); for (const e of w.enemies) e.dead = true; w.enemies = []; w.camps = []; return w; };

{ // what comes by itself now
  const w = field(), seen = {};
  for (let i = 0; i < 400; i++) { w.happening = null; w.eventClock = 0; run(w, 1 / 60); if (w.happening) seen[w.happening.kind] = (seen[w.happening.kind] || 0) + 1; }
  ok(seen.rune > 0 && seen.hunt > 0 && !seen.meteor && !seen.shrine, 'the events that come by themselves: runes and Bounty Hunts (no meteors, no shrines)', JSON.stringify(seen));
}
{ // a rune: touched, twice the EXP for five minutes, for everyone near
  const w = field(), p = w.player;
  const ev = w.startEvent('rune');
  ok(ev && ev.kind === 'rune', 'a rune appears');
  const e0 = p.exp; w.gainExp(1000); const plain = p.exp - e0;
  p.x = ev.x; p.z = ev.z;
  const evs = run(w, 0.1);
  ok(evs.some((e) => e.type === 'runeTaken') && !w.happening && p.runeLeft > EVENTS.rune.secs - 1, 'touched: the buff, and the rune is gone', String(p.runeLeft));
  const e1 = p.exp; w.gainExp(1000);
  ok(Math.abs((p.exp - e1) / plain - (1 + EVENTS.rune.exp)) < 0.02, 'twice the EXP while it lasts', `${plain} -> ${p.exp - e1}`);
  const again = new World({ seed: 1, mode: 'explore', cls: 'warrior', save: JSON.parse(JSON.stringify(w.toSave())) });
  ok(again.player.runeLeft > 0, 'it goes with the hero from map to map (in the save)');
  run(w, EVENTS.rune.secs + 1);
  const e2 = p.exp; w.gainExp(1000);
  ok(p.runeLeft === 0 && Math.abs((p.exp - e2) - plain) <= 1, 'and after five minutes it is over');
  const w2 = field(); const r2 = w2.startEvent('rune'); w2.player.x = r2.x + 40; w2.player.z = r2.z;
  const evs2 = run(w2, EVENTS.rune.life + 1);
  ok(!w2.happening && evs2.some((e) => e.type === 'eventFail' && e.kind === 'rune'), 'left alone, it fades');
}
{ // a Bounty Hunt: thirty seconds of waves, paid in EXP by your share; no gear
  const w = field(60), p = w.player;
  const ev = w.startEvent('hunt');
  p.x = ev.x; p.z = ev.z;
  let evs = run(w, 0.2);
  ok(evs.some((e) => e.type === 'huntStart') && w.happening && w.happening.state === 'fight', 'stepped into: it starts');
  const lv0 = p.level, x0 = p.exp;
  let paid = null;
  for (let t = 0; t < 40 * 60 && w.happening; t++) {
    for (const e of w.enemies) if (!e.dead && Math.hypot(e.x - p.x, e.z - p.z) < 30) w.hitEnemy(e, e.hp * 10, {});
    w.player.hp = w.player.stats.maxHp; w.step(CONFIG.TICK);
    for (const e of w.events) if (e.type === 'eventPaid') paid = e;
    w.events.length = 0;
  }
  ok(paid && paid.kind === 'hunt' && paid.exp >= Math.round(EVENTS.hunt.exp * expToNext(lv0) * 0.9) && (p.level > lv0 || p.exp > x0), 'all of it taken: about 3% of a level on top of the kills\' own EXP', paid && String(paid.exp));
  ok(!w.loot.some((l) => l.item) && !w.chests.some((c) => c.tier === 'radiant'), 'and no gear, no radiant chest (farming is for EXP)');
}
console.log(`field events: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
