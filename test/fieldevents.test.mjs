// (gear rework, stage 5, 14 December 2026) The world's own events, MapleStory's way (sim/surprises.js EVENTS.rune, .hunt).
// Ko Ko: the world events "do not really feel great"; rare field events that boost EXP instead: runes, touched for a
// timed EXP buff, and portals to a short bonus challenge, like MapleStory's bounty portals.
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { MAPS } from '../src/sim/maps.js';
import { EVENTS } from '../src/sim/surprises.js';
import { RUNE, RUNES, RUNE_IDS } from '../src/sim/runes.js';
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
  // (2.77.4) Ko Ko: "The runes also should take time to channel so players don't pick it up by mistake": it was touched and taken; now it is stood in, still, for RUNE.hold
  ok(!run(w, 0.5).some((e) => e.type === 'runeTaken') && w.happening, 'walked across, it is not taken');
  const evs = run(w, RUNE.hold); // (2.108.0) under a second in all, and moving about in the ring does not start it again
  ok(evs.some((e) => e.type === 'runeTaken') && !w.happening && p.runeLeft > EVENTS.rune.secs - 1, 'stood in: the buff, and the rune is gone', String(p.runeLeft));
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
{ // (2.77.4) each rune's own power: on this map only, never on a boss
  const take = (k, boss = false) => {
    const w = field(200), p = w.player, ev = w.startEvent('rune'); ev.rune = k; p.autoAttack = false; p.x = p.px = ev.x; p.z = p.pz = ev.z; run(w, RUNE.hold + 0.1);
    const type = boss ? 'boss' : 'grunt', foes = [[2, 0], [-2, 1], [0, 3]].map(([x, z]) => { const e = w.spawnEnemy(type, { x: ev.x + x, z: ev.z + z, level: 200 }); Object.assign(e, { x: ev.x + x, px: ev.x + x, z: ev.z + z, pz: ev.z + z, state: 'idle', hp: 1e12, maxHp: 1e12, level: 200, speed: 0, atkCd: 1e9 }); return e; });
    return { w, p, ev, foes, took: () => foes.map((e) => 1e12 - e.hp) };
  };
  for (const k of ['storm', 'blight', 'lances']) {
    const A = take(k); ok(A.p.rune && A.p.rune.k === k, `${RUNES[k].name}: its power is on`); const evs = run(A.w, 6); ok(A.took().every((d) => d > 0), `${RUNES[k].name}: every monster near is hurt`, JSON.stringify(A.took()));
    if (k !== 'blight') ok(evs.some((e) => e.type === 'runeFx' && e.rune === k), `${RUNES[k].name}: and seen`);
    const B = take(k, true); run(B.w, 6); ok(B.took().every((d) => !(d > 0)), `${RUNES[k].name}: nothing to a boss`, JSON.stringify(B.took()));
  }
  { const hit = (A) => { const b = A.foes[0].hp; A.w.hitEnemy(A.foes[0], 1e6, { canCrit: false }); return b - A.foes[0].hp; }, A = take('might'), on = hit(A); A.p.rune = null; const off = hit(A), B = take('might', true), bon = hit(B); B.p.rune = null;
    ok(Math.abs(on / off - 1.5) < 0.02 && Math.abs(bon / hit(B) - 1) < 0.02, 'Might: half again on a monster, nothing more on a boss', `${on / off} ${bon}`); }
  { const A = take('haste'); A.p.cd.q = 9; A.p.cd.w = 20; run(A.w, 0.05); ok(A.p.cd.q <= RUNE.keep && A.p.cd.w <= RUNE.keepLong, 'Echoes: a skill is back in seconds'); }
  { const A = take('storm'); ok(A.p.runeWait > RUNE.wait - 5, 'then none for ten minutes'); const r2 = A.w.startEvent('rune'); A.p.x = A.p.px = r2.x; A.p.z = A.p.pz = r2.z; run(A.w, RUNE.hold + 1); ok(A.w.happening && A.p.rune.x !== r2.x, 'another does not answer meanwhile');
    A.w.loadMap('greenwood', 'town'); run(A.w, 0.05); ok(!A.p.rune && A.p.runeLeft > 0, 'its power stays behind on its own map; the EXP goes with you'); }
  { const seen = new Set(), w = field(200); for (let i = 0; i < 60; i++) { w.happening = null; const e = w.startEvent('rune'); if (e) seen.add(e.rune); } ok(seen.size === RUNE_IDS.length, 'all of them come', [...seen].join()); }
  { const w = new World({ seed: 8, mode: 'explore', cls: 'warrior', save: { v: 2, level: 200 } }); w.loadMap('brokencircle', MAPS.brokencircle.portals[0].to); let any = false; for (let i = 0; i < 300; i++) { w.eventClock = 0; w.player.hp = w.player.stats.maxHp; w.step(CONFIG.TICK); any = any || !!w.happening; } ok(!any && !w.spawnMerchant(), "nothing of the kind in a boss's room, nor a merchant");
    w.command({ type: 'lairPick', diff: 'normal' }); run(w, 0.2); // (2.107.0: the door stone asks the first time too, and the clock waits for the fight)
    ok(w.player.roomRun && w.player.roomRun.until > w.time + 1700, "and a boss's own room has its thirty minutes", JSON.stringify(w.player.roomRun)); w.player.roomRun.until = w.time; const evs = run(w, 0.2); ok(evs.some((e) => e.type === 'hallTimeUp' && e.door) && w.map.id !== 'brokencircle' && !w.player.roomRun, 'out of time: out by the door', w.map.id); }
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
