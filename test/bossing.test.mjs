// (2.16.0) Bossing 2.0 (sim/bossing.js): lives in a boss's room, the Break, the signature mechanics, the second phase
// and the result. node test/bossing.test.mjs
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { geared } from './balance.mjs';
import { LIVES, BREAK, MECH, BOSS_MECH, MECH_AT, gradeOf, cleanBossBest, bountyFor, bossLevels, BOUNTY, BOSS_DOOR, PHASES, phasesOf, barOf } from '../src/sim/bossing.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) { pass++; console.log('PASS ' + name); } else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const T = CONFIG.TICK;
function hero(spec = 'bulwark', cls = 'warrior', lv = 60, rarity = 3) {
  const w = new World({ seed: 7, mode: 'explore', cls, save: geared(cls, lv, rarity) });
  w.step(T);
  w.command({ type: 'chooseSpec', id: spec }); w.step(T); w.command({ type: 'autoTalents' }); w.step(T);
  return w;
}
function room(w, map) {
  w.loadMap(map, 'town');
  for (let i = 0; i < 60; i++) w.step(T);
  const b = w.enemies.find((e) => e.def.boss && !e.dead);
  if (b && b.lairHold) w.lairPick('normal');
  w.player.autoAttack = false; w.player.targetId = null; // (the hero only does what the test does)
  w.events.length = 0;
  return b;
}
const evs = [];
const run = (w, secs) => { for (let i = 0; i < secs * 60; i++) { w.step(T); evs.push(...w.events); w.events.length = 0; } };

// ---- the Break: blows fill it, a full gauge Breaks the boss, more damage while Broken
{
  const w = hero(); const b = room(w, 'sickroom'); const p = w.player;
  ok(b && b.type === 'boss2', 'the Mycelord waits in his room');
  b.atkCd = 99; const hp0 = b.hp;
  w.hitEnemy(b, b.maxHp * BREAK.fill * 0.5 / (w.bossTaken(b) || 1), { source: 'q', raw: true });
  ok(b.brk > 0.4 && b.brk < 0.6, 'half a Break of damage fills half the gauge', b.brk);
  w.hitEnemy(b, b.maxHp * BREAK.fill * 0.6, { source: 'q', raw: true });
  ok(b.brokenT > 0 && b.state === 'stunned' && b.brkN === 1, 'a full gauge Breaks it (down, stunned)', `${b.brokenT} ${b.state}`);
  ok(w.bossTaken(b) === BREAK.taken, `Broken, it takes ${BREAK.taken} times as much`);
  ok(b.brkNeed > 1, 'the next Break needs more', b.brkNeed);
  run(w, BREAK.dur + 0.5);
  ok(!(b.brokenT > 0), 'Broken wears off');
  const before = b.brk || 0;
  w.bossParried(b, true);
  ok(b.brk - before >= BREAK.perfect / b.brkNeed - 1e-9 || b.brk - before >= BREAK.perfect - 1e-9, 'a perfect parry fills a good share', b.brk - before);
}
// ---- the signature mechanics, at their marks
for (const [map, kind] of [['sickroom', 'ward'], ['wardengate', 'channel'], ['cradle', 'haven']]) {
  const w = hero('bulwark', 'warrior', 90, 4); const b = room(w, map); const p = w.player;
  if (!b) { ok(false, map + ': no boss'); continue; }
  ok(BOSS_MECH[b.type] && BOSS_MECH[b.type].kind === kind, `${b.def.name}'s signature is a ${kind}`);
  evs.length = 0;
  b.hp = b.maxHp * (MECH_AT[0] + 0.01);
  w.hitEnemy(b, b.maxHp * 0.02, { source: 'q', raw: true });
  ok(b.mech && b.mech.kind === kind && evs.concat(w.events).some((v) => v.type === 'mechStart' && v.kind === kind), `${kind}: it starts at ${MECH_AT[0] * 100}% health`);
  w.events.length = 0;
  if (kind === 'ward') {
    const wards = b.mech.ids.map((id) => w.enemyById(id));
    ok(wards.length === MECH.ward.n && wards.every((x) => x && x.def.ward), `${MECH.ward.n} wards stand`);
    ok(Math.abs(w.bossTaken(b) - MECH.ward.taken) < 1e-9, 'behind them it takes far less');
    for (const x of wards) w.hitEnemy(x, x.maxHp * 2, { source: 'q', raw: true });
    run(w, 0.2);
    ok(!b.mech && b.brokenT > 0, 'all broken: it is Broken');
  } else if (kind === 'channel') {
    ok(b.mech.need > 0 && b.state !== 'windup', 'it gathers itself, attacking nothing');
    w.hitEnemy(b, b.mech.need * 1.05, { source: 'q', raw: true });
    ok(!b.mech && b.brokenT > 0 && evs.concat(w.events).some((v) => v.type === 'mechEnd' && v.ok), 'hurt enough in time: interrupted and Broken');
    // the second time, not stopped: the blow lands on everyone
    w.events.length = 0; run(w, BREAK.dur + 0.5);
    b.ph = 2; b.pb = 2; b.hp = b.maxHp * (MECH_AT[1] + 0.01); /* (2.16.8) in its second phase already: a jump past its first bar would start the change instead */ p.hp = p.stats.maxHp;
    w.hitEnemy(b, b.maxHp * 0.02, { source: 'q', raw: true });
    ok(b.mech && b.mech.kind === 'channel', `again at ${MECH_AT[1] * 100}%`);
    const hp = p.hp; run(w, MECH.channel.dur + 0.2);
    ok(!b.mech && p.hp < hp - p.stats.maxHp * 0.3, 'not stopped: the great blow lands', `${hp} -> ${p.hp}`);
  } else {
    const S = b.mech;
    p.x = p.px = S.x + 20 > 25 ? S.x - S.safe - 4 : S.x + S.safe + 4; p.z = p.pz = S.z;
    const hp = p.hp; run(w, MECH.haven.warn + 0.3);
    ok(!b.mech && p.hp < hp - p.stats.maxHp * 0.3, 'outside the light: the blow lands', `${hp} -> ${p.hp}`);
    run(w, 1);
    b.ph = 2; b.pb = 2; b.hp = b.maxHp * (MECH_AT[1] + 0.01); /* (2.16.8) in its second phase already: a jump past its first bar would start the change instead */ p.hp = p.stats.maxHp;
    w.hitEnemy(b, b.maxHp * 0.02, { source: 'q', raw: true });
    const S2 = b.mech;
    ok(S2 && S2.kind === 'haven', 'the light comes again');
    p.x = p.px = S2.x; p.z = p.pz = S2.z; p.moveTarget = null;
    evs.length = 0;
    for (let i = 0; i < (MECH.haven.warn + 0.3) * 60; i++) { p.x = p.px = S2.x; p.z = p.pz = S2.z; w.step(T); evs.push(...w.events); w.events.length = 0; }
    ok(!b.mech && evs.some((v) => v.type === 'mechEnd' && v.kind === 'haven' && v.ok), 'standing in the light: safe (its blow passes over)');
  }
}
// ---- after its mechanic, it fights on (2.16.0: it was left idle, never attacking again)
{
  const w = hero('bulwark', 'warrior', 40, 2); const b = room(w, 'wardengate'); const p = w.player;
  p.hp = p.stats.maxHp = 1e9;
  b.hp = b.maxHp * 0.76; w.hitEnemy(b, b.maxHp * 0.02, { source: 'q', raw: true });
  ok(b.mech && b.mech.kind === 'channel', 'its signature starts');
  run(w, MECH.channel.dur + 0.5);
  ok(!b.mech, '...and ends');
  evs.length = 0; run(w, 12);
  ok(evs.some((v) => v.type === 'windup' && v.id === b.id), 'after it, the boss attacks again', b.state);
}
// ---- the second phase
{
  const w = hero(); const b = room(w, 'wardengate'); evs.length = 0;
  const m = b.dmgMult || 1;
  // (2.16.8) phase bars: a bar a phase; under 20% of its bar the boss stops to change; the next phase only when it's done
  ok(phasesOf(b) === 2, 'a Bossing 2.0 boss has two bars');
  b.hp = b.maxHp * 0.62; w.hitEnemy(b, b.maxHp * 0.01, { source: 'q', raw: true });
  ok(!(b.shiftT > 0) && !b.p2, 'its first bar at 22%: fighting on');
  w.hitEnemy(b, b.maxHp * 0.02, { source: 'q', raw: true });
  ok(b.shiftT > 0 && b.shiftTo === 2 && !b.p2 && w.events.some((v) => v.type === 'bossShift'), 'under 20% of its bar: it stops to change, not yet in its second phase');
  ok(w.events.some((v) => v.type === 'bossLine' && v.key === 'phase2'), '...saying its piece');
  evs.length = 0; run(w, 2);
  ok(b.shiftT > 0 && !evs.some((v) => v.type === 'windup' && v.id === b.id) && evs.some((v) => v.type === 'bossLine' && v.key === 'shift2'), '...it holds while it changes (no attack), and speaks again halfway');
  const h0 = b.hp; w.hitEnemy(b, b.maxHp * 0.03, { source: 'q', raw: true });
  ok(b.hp < h0, '...and takes every blow while it changes');
  evs.length = 0; run(w, PHASES.dur);
  ok(b.p2 && b.ph === 2 && (b.dmgMult || 1) > m && evs.some((v) => v.type === 'bossPhase2' && v.skipped === 0), 'the change done: its second phase (it hits harder)');
  ok(barOf(b.hp, b.maxHp, 2) === 2, '...its second bar');
}
// ---- skipping a phase: burst through the next bar while it changes (the final boss, three bars)
{
  const w = hero(); const b = room(w, 'cradle');
  ok(b.def.final && phasesOf(b) === 3, 'the Unmade: three bars');
  b.hp = b.maxHp * (2 / 3 + 0.05); w.hitEnemy(b, b.maxHp * 0.02, { source: 'q', raw: true });
  ok(b.shiftT > 0 && b.shiftTo === 2, 'its first bar under 20%: the change to phase two');
  w.hitEnemy(b, b.maxHp * 0.4, { source: 'q', raw: true }); // (an endgame burst: through all of phase two's bar)
  ok(b.shiftT > 0 && barOf(b.hp, b.maxHp, 3) === 3, '...burst into its third bar while it still changes');
  evs.length = 0; run(w, PHASES.dur + 0.2);
  ok(b.phase === 3 && b.ph === 3 && evs.some((v) => v.type === 'bossPhase' && v.phase === 3 && v.skipped === 1), 'the change done: phase two skipped, straight to three', JSON.stringify(evs.filter((v) => v.type === 'bossPhase')));
}
{
}
// ---- lives: falling in a boss's room
{
  const w = hero(); const b = room(w, 'wardengate'); const p = w.player;
  b.atkCd = 99;
  w.hitEnemy(b, 10, { source: 'q', raw: true });
  const bossHp = b.hp;
  p.hp = 1; w.takeDamage(p.stats.maxHp * 3, b);
  ok(p.dead && p.bossLives === LIVES.n - 1 && p.bossRevive, `knocked out: a life spent (${LIVES.n - 1} left)`);
  { const L = w.events.filter((v) => v.type === 'bossLife').pop() || evs.filter((v) => v.type === 'bossLife').pop();
    ok(L && L.recap && L.recap.blows.length >= 1 && L.recap.blows.some((x) => x.who === b.def.name && x.dmg > 0 && x.pct >= 100), 'the knock-out says what knocked you out: who, how hard', JSON.stringify(L && L.recap)); }
  run(w, LIVES.revive + 0.3);
  ok(!p.dead && w.map.id === 'wardengate' && p.hp === p.stats.maxHp, 'up again in the room, whole, in a moment');
  ok(Math.abs(b.hp - bossHp) < b.maxHp * 0.05 && !b.dead, 'the boss keeps the health it lost');
  for (let i = 0; i < LIVES.n - 1; i++) { p.hp = 1; w.takeDamage(p.stats.maxHp * 3, b); if (i < LIVES.n - 2) run(w, LIVES.revive + 0.3); }
  ok(p.dead && p.bossLives === 0 && !p.bossRevive, 'the last life gone: no rising here');
  run(w, CONFIG.EXPLORE_RESPAWN_DELAY + 1);
  ok(!p.dead && w.map.id !== 'wardengate', '...back to town, as before');
}
{ // (28 Dec) Ko Ko: "i died once and lost": the card's one button gave the fight away. Going on is a button of its own, and the boss does not heal while anyone who fought it is still there
  const w = hero(); const b = room(w, 'wardengate'); const p = w.player; b.atkCd = 99;
  w.hitEnemy(b, b.maxHp * 0.3, { source: 'q', raw: true }); const hp = b.hp;
  p.hp = 1; w.takeDamage(p.stats.maxHp * 3, b); ok(w.riseHere(p), 'down in a boss\'s room with lives left: may go on');
  w.command({ type: 'wakeHere' }); run(w, 0.1);
  ok(!p.dead && w.map.id === 'wardengate' && p.bossLives === LIVES.n - 1, 'Fight on: up at once, in the room, one life fewer');
  b.x = b.home.x + 12; b.returning = true; for (let i = 0; i < 40; i++) { p.hp = p.stats.maxHp; p.x = p.px = b.home.x - 24; run(w, 0.1); }
  ok(b.hp <= hp + b.maxHp * 0.001, 'the boss walks home and does not heal on the way', `${(hp / b.maxHp).toFixed(3)} -> ${(b.hp / b.maxHp).toFixed(3)}`);
}
{ // out in the world: up at the way in, or town
  const w = hero(); w.loadMap('greenwood', 'town'); const p = w.player; p.arriveT = 0; run(w, 1.6);
  p.hp = 1; w.takeDamage(p.stats.maxHp * 3, null); ok(p.dead && !p.bossRevive && w.riseHere(p), 'knocked out in a field: may get up there');
  w.command({ type: 'wakeHere' }); run(w, 0.1); ok(!p.dead && w.map.id === 'greenwood' && p.hp === p.stats.maxHp, 'Get up here: whole, at the way in, the same map');
  p.arriveT = 0; p.hp = 1; w.takeDamage(p.stats.maxHp * 3, null); w.command({ type: 'wakeTown' }); run(w, 0.1); ok(!p.dead && w.map.safe, 'Return to town: town');
}
// ---- the result, the grade and the best
{
  const w = hero(); const b = room(w, 'wardengate'); const p = w.player;
  w.hitEnemy(b, b.maxHp * 0.3, { source: 'q', raw: true });
  w.hitEnemy(b, b.maxHp * 0.2, { source: 'w', raw: true });
  run(w, 2);
  evs.length = 0;
  w.hitEnemy(b, b.maxHp * 2, { source: 'q', raw: true });
  const R = w.events.find((v) => v.type === 'bossResult');
  ok(R && R.first && R.grade === 'S' && R.parts.length >= 2 && R.parts[0][0] === 'q', 'a fall: the result (first time, a clean S, Q the largest share)', JSON.stringify(R));
  ok(p.bossBest.boss && p.bossBest.boss.t > 0 && p.bossBest.boss.g === 'S', 'its best kept on the hero');
  const s = w.toSave();
  ok(cleanBossBest(s.bossBest).boss.t === p.bossBest.boss.t, 'saved, and read back');
  ok(gradeOf(0, 1) === 'S' && gradeOf(0, 5) === 'A' && gradeOf(1, 10) === 'B' && gradeOf(3, 0) === 'C' && gradeOf(4, 0) === 'D', 'grades: by how cleanly, never by gear or time');
}
// ---- the day's Boss Bounty
{
  const L = bossLevels();
  ok(L.boss && L.bh_lantern === 100, 'every Bossing 2.0 boss has its level');
  const a = bountyFor(500, 60, L), b = bountyFor(500, 60, L), c = new Set(Array.from({ length: 30 }, (_, d) => bountyFor(d, 120, L)));
  ok(a && a === b && L[a] <= 60 + BOUNTY.ahead, 'a bounty the hero is ready for, the same for everyone that day');
  ok(c.size >= 5, 'over a month, many different bosses', c.size);
  ok(bountyFor(5, 10, L) === null, 'none before any boss is in reach');
  // beaten well: paid once that day
  const w = hero('bulwark', 'warrior', 45, 2); const day = [...Array(400).keys()].find((d) => bountyFor(d, 45, L) === 'boss');
  w.bountyDayNow = day;
  const bb = room(w, 'wardengate'), p = w.player, t0 = p.tickets;
  w.hitEnemy(bb, bb.maxHp * 2, { source: 'q', raw: true });
  const R = w.events.find((v) => v.type === 'bossResult');
  ok(R && R.bounty && R.bounty.shards === BOUNTY.shards && p.tickets >= t0 + BOUNTY.shards && p.bounty.day === day, 'its bounty paid (grade A or better)', JSON.stringify(R && R.bounty));
  ok(cleanBossBest && w.toSave().bounty.day === day, '...and kept, so once a day');
}

// ---- a boss's door, mid-fight: a fight by the door does not walk you out (the Mycelord fought by his, and a hero
// waiting out a wind-up there was taken to the Hollow, alive, the boss at half: tools/bossttk.mjs found it)
{
  const w = hero(); const b = room(w, 'sickroom'); const p = w.player;
  const g = w.map.portals[0];
  b.atkCd = 99; b.x = b.px = g.x + 6; b.z = b.pz = g.z; b.state = 'idle';
  p.x = p.px = g.x; p.z = p.pz = g.z;
  run(w, CONFIG.PORTAL_TIME + 0.4);
  ok(w.map.id !== 'sickroom', 'before the fight, the door takes you as any door does', w.map.id);
  const w2 = hero(); const b2 = room(w2, 'sickroom'); const p2 = w2.player, g2 = w2.map.portals[0];
  b2.atkCd = 99; b2.hp = Math.round(b2.maxHp * 0.6); b2.x = b2.px = g2.x + 6; b2.z = b2.pz = g2.z;
  p2.x = p2.px = g2.x; p2.z = p2.pz = g2.z; p2.combatAt = -1e9;
  run(w2, CONFIG.PORTAL_TIME + 0.6);
  ok(w2.map.id === 'sickroom', `mid-fight, standing ${CONFIG.PORTAL_TIME + 0.6} s on the door keeps you in the room`);
  run(w2, BOSS_DOOR);
  ok(w2.map.id !== 'sickroom', `...${BOSS_DOOR} s of standing there still takes you out (leaving stays yours)`, w2.map.id);
  const w3 = hero(); const b3 = room(w3, 'sickroom'); const p3 = w3.player, g3 = w3.map.portals[0];
  b3.atkCd = 99; b3.hp = Math.round(b3.maxHp * 0.6); b3.x = b3.px = g3.x + 6; b3.z = b3.pz = g3.z;
  p3.x = p3.px = g3.x; p3.z = p3.pz = g3.z;
  for (let i = 0; i < 8; i++) { p3.combatAt = w3.time; run(w3, 1); }
  ok(w3.map.id === 'sickroom', 'struck or struck at in the last 3 s, the door waits however long you stand');
  ok(w3.clearOfDoors(g3.x + 20, g3.z) && !w3.clearOfDoors(g3.x + 2, g3.z), 'wards and the circle of light are kept clear of doors');
  const w4 = hero(); const b4 = room(w4, 'sickroom'); const g4 = w4.map.portals[0];
  b4.x = b4.px = g4.x + 3; b4.z = b4.pz = g4.z; // (the Mycelord right by his door)
  w4.mechStart(b4, BOSS_MECH.boss2);
  const wards = b4.mech.ids.map((id) => w4.enemyById(id)).filter(Boolean);
  ok(wards.length === MECH.ward.n && wards.every((x) => Math.hypot(x.x - g4.x, x.z - g4.z) > 8), 'his wards, raised by the door, stand clear of it', wards.map((x) => Math.hypot(x.x - g4.x, x.z - g4.z).toFixed(1)).join(' '));
}
console.log(`bossing: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
