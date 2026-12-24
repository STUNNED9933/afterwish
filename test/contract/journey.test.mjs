// The journey check: a new hero who only ever follows the quest trail gets where the story is going.
//
// Every commit: each class from level 1 to the Locked Gate (the first road, the first three quests, level 20 and the
// subclass), with no stall, no place the trail goes dark, nothing it cannot reach, no error. And the four things that
// broke it before 1.31.5, each on its own. SOAK=long (nightly): every subclass, three heroes each, to the Starwell.
import { World, CONFIG, MAPS, TICK, lateSave } from './harness.mjs';
import { journey } from './journey.mjs';
import { guideTarget, notReadyWhy } from '../../src/ui/guide.js';
import { expToNext } from '../../src/sim/defs.js';
import { plusCap } from '../../src/sim/items.js'; // (2.4) the anvil's caps
import { SPECS } from '../../src/sim/talents.js';

let failed = 0, passed = 0;
const ok = (cond, what) => { if (cond) passed++; else { failed++; console.log(`FAIL ${what}`); } };
const steps = (w, n) => { for (let i = 0; i < n; i++) w.step(TICK); w.events.length = 0; };

// 1. Level 20 reached standing in Haven (a quest handed in): the instructor is by the well, and the trail leads there.
for (const cls of ['warrior', 'archer', 'rogue', 'mage']) {
  const w = new World({ seed: 3, mode: 'explore', cls });
  const p = w.player;
  for (const id of ['road', 'husks', 'stones']) p.quests[id] = { s: 'done', n: 1 };
  p.level = CONFIG.SPEC_LEVEL - 1; w.recalcStats();
  w.gainExp(expToNext(p.level) + 5); steps(w, 30);
  w.command({ type: 'acceptQuest', id: 'path' }); steps(w, 30);
  ok(w.obstacles.some((o) => o.id === `m_${cls}`), `${cls}: the instructor stands in Haven the moment level ${CONFIG.SPEC_LEVEL} comes there`);
  ok(!!guideTarget(w, 'path'), `${cls}: the trail for A Path of Your Own leads somewhere in Haven`);
}

// 2. A boss comes back on time with the hero standing on its spot (where the trail has them wait).
for (const [map, boss] of [['keep', 'boss'], ['asterfell', 'herald']]) {
  const s = lateSave('warrior'); s.worldTier = 2;
  const w = new World({ seed: 5, mode: 'explore', cls: 'warrior', save: s });
  const p = w.player; p.quests.w = { s: 'done', n: 1 };
  w.loadMap(MAPS[map].lair || map, MAPS[map].lair ? map : MAPS[map].portals[0].to); // (1.38)
  const sp = w.map.spawns.find((x) => x.type === boss), e = w.enemies.find((x) => x.type === boss);
  w.hitEnemy(e, e.hp * 10, {});
  let back = false;
  for (let i = 0; i < 60 * (sp.respawn + 20) && !back; i++) {
    for (const o of w.enemies) if (o.type !== boss && !o.dead) o.dead = true;
    p.hp = p.stats.maxHp; p.x = p.px = sp.x + 0.5; p.z = p.pz = sp.z; p.moveTarget = null; p.targetId = null;
    w.step(TICK); w.events.length = 0;
    back = i > 60 && w.enemies.some((x) => x.type === boss && !x.dead);
  }
  ok(!back, `${boss}: not back by itself while the hero stays`); // (2.51.3) it comes when someone walks in (it was: a minute after it fell)
  { const M = w.map.id; w.loadMap('town', M); w.loadMap(M, 'town'); ok(w.enemies.some((x) => x.type === boss && !x.dead), `${boss}: there again on walking in again`); }
}

// 3. Other People's Words at 3 of 4, Haven's three glimmers read: the trail leads out to the road.
{
  const w = new World({ seed: 2, mode: 'explore', cls: 'rogue' });
  const p = w.player;
  for (const id of ['road', 'husks']) p.quests[id] = { s: 'done', n: 1 };
  p.level = 10; w.recalcStats();
  w.command({ type: 'acceptQuest', id: 'stones' }); steps(w, 5);
  for (const o of w.obstacles.filter((x) => x.kind === 'sign')) { p.x = p.px = o.x + 1; p.z = p.pz = o.z; w.command({ type: 'readSign', id: o.id }); steps(w, 5); }
  const t = guideTarget(w, 'stones');
  ok(p.quests.stones.s === 'active' && !!t && !!t.portal, `Other People's Words, Haven's glimmers read: the trail leads to a portal (it says ${JSON.stringify(t)})`);
}

// 4. (1.89) World Tiers are gone: a place past The Unmade waits on The Unmade and says so; once she has fallen the
// trail leads there (it led to Haven's Waygate, to choose World Tier II).
{
  const s = lateSave('mage'); s.worldTier = 1; s.tierMax = 1; s.bossKills = Object.assign({}, s.bossKills, { boss3: 0 });
  const w = new World({ seed: 4, mode: 'explore', cls: 'mage', save: s });
  const p = w.player;
  for (const id of ['road', 'husks', 'stones', 'path', 'gate', 'warden', 'pass', 'gardener', 'stair', 'unmade', 'w']) p.quests[id] = { s: 'done', n: 1 };
  w.command({ type: 'acceptQuest', id: 'sand' }); steps(w, 5);
  const why = notReadyWhy(w, 'sand');
  ok(p.quests.sand && /The Unmade has fallen/.test(why || '') && !/Tier/.test(why || ''), `Under the Sand before The Unmade has fallen says what it waits on (it says "${why}")`);
  p.bossKills.boss3 = 1;
  const why2 = notReadyWhy(w, 'sand'), t = guideTarget(w, 'sand');
  ok(!/Tier|Unmade/.test(why2 || '') && !!t, `Under the Sand once she has: nothing in the way, and the trail leads on (it says "${why2}", ${JSON.stringify(t)})`);
}

// 4b. (1.32) Wishstruck, the long shot: it falls when its turn comes, far above what falls there; never in a trial,
// never from what the hero has outgrown; and the anvil's luck never goes past the top.
{
  const { WISHSTRUCK } = await import('../../src/sim/surprises.js');
  // (gear rework, stage 4) fields are for EXP only: the long shot falls from bosses now (a boss's own drop first, then its luck)
  const kill = (w, level, type = 'boss') => { const p = w.player; const e = w.spawnEnemy(type, { x: p.x + 2, z: p.z, level }); w.hitEnemy(e, e.hp * 10, {}); const ev = w.events.slice(); w.events.length = 0; return ev; };
  const w = new World({ seed: 9, mode: 'explore', cls: 'archer' });
  const p = w.player; p.level = 12; w.recalcStats(); w.loadMap('fen', 'greenwood'); w.events.length = 0;
  p.struckDry = WISHSTRUCK.pity - 1;
  const ev = kill(w, 12), st = ev.find((x) => x.type === 'wishstruck'), drop = w.loot.find((l) => l.item && l.item.struck);
  ok(!!st && !!drop && drop.item.rarity === 5 && drop.item.tier === 10 /* (gear rework) the tier of level 12 */ && p.struck === 1 && p.struckDry === 0, `Wishstruck: at its turn an Ancient of the hero's level falls from a boss (${st ? st.name : 'nothing'}, rarity ${drop && drop.item.rarity})`);
  p.struckDry = WISHSTRUCK.pity - 1;
  ok(!kill(w, 1).some((x) => x.type === 'wishstruck') && p.struckDry === WISHSTRUCK.pity - 1, 'Wishstruck: not from a boss far below the hero');
  let seen = 0; for (let i = 0; i < 3000; i++) { if (kill(w, 12, 'grunt').some((x) => x.type === 'wishstruck')) seen++; w.loot.length = 0; }
  ok(seen === 0 && !w.loot.some((l) => l.item), `Wishstruck: never from the fields (${seen} in 3000 kills)`);
  const late = new World({ seed: 9, mode: 'explore', cls: 'mage', save: lateSave('mage') });
  late.loadMap('cradle', 'sanctum'); late.events.length = 0; late.player.struckDry = WISHSTRUCK.pity - 1;
  kill(late, 99);
  ok(late.loot.some((l) => l.item && l.item.struck && l.item.rarity === 5), 'Wishstruck: from level 70 the piece is Ancient (level 200: Immortals come only from the daily bosses)');
  const s = lateSave('warrior'); for (const k in s.equipped) s.equipped[k].plus = 0;
  const a = new World({ seed: 4, mode: 'explore', cls: 'warrior', save: s }); a.player.quests.anvil = { s: 'done', n: 1 }; a.player.gold = a.player.scrap = 1e12;
  let lucky = 0, ups = 0; for (let i = 0; i < 400; i++) { for (const slot of Object.keys(a.player.equipped)) { if ((a.player.equipped[slot].plus || 0) < Math.min(10, plusCap(a.player.equipped[slot]))) a.command({ type: 'upgrade', slot }); } /* (1.90) to +10: past it is tempering (test/anvil.test.mjs) */ a.step(TICK); for (const x of a.events) if (x.type === 'upgrade') { ups++; if (x.lucky) lucky++; } a.events.length = 0; }
  ok(Object.values(a.player.equipped).every((it) => it.plus === Math.min(10, plusCap(it))) && lucky >= 1 && lucky <= ups / 4, `The anvil's luck: some upgrades land twice (${lucky} of ${ups}), none past +10 (nor past a piece's cap: 2.4)`);
}

// 5. The road itself, as a player who follows the trail.
const long = process.env.SOAK === 'long';
const runs = [];
if (long) for (const [spec, S] of Object.entries(SPECS)) for (const [seed, skill] of [[1, 0.2], [2, 0.4], [3, 0.7]]) runs.push({ cls: S.cls, spec, seed, skill, hours: 2.5, until: 'starwell' });
else for (const [cls, spec, seed] of [['warrior', 'bulwark', 1], ['archer', 'grovekeeper', 2], ['rogue', 'corsair', 3], ['mage', 'leymage', 2]]) runs.push({ cls, spec, seed, skill: 0.4, hours: 0.9 /* (1.92) the climb is slower: Past the Gate opens at level 28, about half an hour in (it was 0.4) */, until: 'gate' });
for (const run of runs) {
  const R = journey(run);
  const name = `${run.cls}/${run.spec} seed ${run.seed}`;
  ok(R.ok, `${name}: reached the end of "${run.until}" (ended "${R.end}" at level ${R.level}, doing ${JSON.stringify(R.at)})`);
  ok(!R.errors.length, `${name}: no errors (${JSON.stringify(R.errors).slice(0, 300)})`);
  ok(!R.stuck.length, `${name}: never stuck (${JSON.stringify(R.stuck).slice(0, 300)})`);
  ok(!R.silent.filter((x) => R.quests[x.id] && R.quests[x.id].cat === 'main').length, `${name}: the trail never went dark on the main story (${JSON.stringify(R.silent).slice(0, 300)})`);
  ok(!R.refused, `${name}: no command refused`);
  if (long) console.log(`  ${name}: ${R.end}, level ${R.level} in ${Math.round(R.seconds / 60)} min, ${R.deaths.length} knock-outs`);
}
console.log(`journey: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
