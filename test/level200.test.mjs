// (level 200) MapleStory's stats and damage: AP, Auto-assign, the stat value, stat lines on gear, Defence and Ignore
// Defence, crit. node test/level200.test.mjs
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import { World, DEFENCE } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { SPECS } from '../src/sim/talents.js';
import { AP_PER_LEVEL, AP_START, apAt, autoStats, statValue, statFactor, mainStats, JOB_STATS, apResetCost, gearRef, gearFactor, convertAp } from '../src/sim/apstats.js';
import { rollItem, RARITIES, itemStats } from '../src/sim/items.js';
import { makeRng } from '../src/sim/rng.js';
import { HYPER } from '../src/sim/hyper.js';
import { geared } from './balance.mjs';
import { expToNext } from '../src/sim/defs.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };

// ---- the numbers
ok(AP_PER_LEVEL === 5 && AP_START === 4 && apAt(1) === 0 && apAt(100) === 495, '5 AP a level from level 2; every stat starts at 4');
ok(Object.keys(JOB_STATS).length === Object.keys(SPECS).length && JOB_STATS.berserker.join() === 'str,dex' && JOB_STATS.sharpshooter.join() === 'dex,str' && JOB_STATS.assassin.join() === 'luk,dex' && JOB_STATS.corsair.join() === 'luk,dex' /* (2.19.0) the rule changed: the Corsair is LUK and DEX, as the rogue gear it wears (it was DEX and STR) */ && JOB_STATS.pyromancer.join() === 'int,luk', 'each subclass its MapleStory main and secondary stat');
// (2.19.0) the rule changed: Auto-assign puts every point in the main stat (it was 4 a level there and 1 in the secondary)
{ const a = autoStats(100, 'warrior', 'berserker'); ok(a.str === 4 + 495 && a.dex === 4 && a.int === 4 && a.luk === 4, 'Auto-assign: every point to the main stat', JSON.stringify(a)); }
{ // no hand-placed build beats Auto-assign: the button is the best build
  const ref = statValue(autoStats(100, 'warrior', 'berserker'), 'warrior', 'berserker');
  let best = 0; for (let sec = 0; sec <= 495; sec += 5) best = Math.max(best, statValue({ str: 4 + 495 - sec, dex: 4 + sec }, 'warrior', 'berserker'));
  ok(best === ref, 'and nothing placed by hand is stronger than the button');
}
// gear's stats and the Sigils' keep the measure they were sized for: what Auto-assign made before 2.19.0
ok(gearRef(100) === 4 * (4 + 4 * 99) + (4 + 99) && gearRef(1) === 20 && Math.abs(gearFactor({ str: 100, dex: 50 }, 100, 'warrior', 'berserker') - 450 / 1703) < 1e-12, 'gear is measured against what it always was (so a piece is worth what it was)');
// ---- (2.19.0) saves from before, brought over once
{
  const c = (ap, lv, cls, spec) => convertAp({ int: 4, luk: 4, str: 4, dex: 4, free: 0, ...ap }, lv, cls, spec);
  let r = c({ str: 400, dex: 103 }, 100, 'warrior', 'berserker');
  ok(r.how === 'auto' && r.ap.str === 499 && r.ap.dex === 4, 'the old Auto-assign\'s build: its secondary points go to the main stat', JSON.stringify(r));
  r = c({ str: 204, dex: 54, free: 245 }, 100, 'warrior', 'berserker');
  ok(r.how === 'auto' && r.ap.str === 254 && r.ap.dex === 4 && r.ap.free === 245, '...also where the button was last pressed some levels ago (points still free stay free)', JSON.stringify(r));
  r = c({ str: 300, dex: 103, int: 96 }, 100, 'warrior', 'berserker');
  ok(r.how === 'hand' && r.ap.str === 300 && r.ap.dex === 103 && r.ap.int === 96, 'a build placed by hand is left exactly as it is', JSON.stringify(r));
  r = c({ str: 499 }, 100, 'warrior', 'berserker');
  ok(r.how === 'auto' && r.ap.str === 499, 'all in the main stat already: nothing to do');
  r = c({ dex: 400, str: 103 }, 100, 'rogue', 'corsair');
  ok(r.how === 'corsair' && r.ap.luk === 499 && r.ap.dex === 4 && r.ap.str === 4, 'a Corsair: every point placed goes to LUK, its main stat now', JSON.stringify(r));
  // in the world: converted on load, told once, one scroll, and no weaker for it
  const before = new World({ seed: 3, mode: 'explore', cls: 'warrior', save: { v: 2, level: 100, cls: 'warrior', spec: 'berserker', apV: 3, ap: { str: 499, dex: 4, int: 4, luk: 4 } } });
  const w = new World({ seed: 3, mode: 'explore', cls: 'warrior', save: { v: 2, level: 100, cls: 'warrior', spec: 'berserker', apV: 2, ap: { str: 400, dex: 103, int: 4, luk: 4 } } });
  ok(w.player.ap.str === 499 && w.player.ap.dex === 4 && w.player.apNote === 'auto', 'an old save is converted as it loads');
  ok(Math.abs(w.player.stats.ad - before.player.stats.ad) < 1e-9, 'and is exactly as strong as a hero who auto-assigns today');
  const evs = []; for (let i = 0; i < 90; i++) { w.step(1 / 60); evs.push(...w.events); w.events.length = 0; }
  ok(evs.filter((e) => e.type === 'apRefit').length === 1 && (w.player.misc.apScroll || 0) === 1 && !w.player.apNote, 'the hero is told once and given one AP Reset Scroll');
  const sv = w.toSave();
  ok(sv.apV === 3 && !sv.apNote, 'the save says it is done');
  const again = new World({ seed: 3, mode: 'explore', cls: 'warrior', save: sv });
  for (let i = 0; i < 90; i++) { again.step(1 / 60); again.events.length = 0; }
  ok(again.player.misc.apScroll === 1 && again.player.ap.str === 499, 'loaded again: not converted twice, no second scroll');
  // the scroll: a reset for no gold, before any gold is asked
  const gold = (again.player.gold = 5);
  again.command({ type: 'apReset' }); again.runCommands();
  ok(again.player.ap.free === apAt(100) && again.player.ap.str === 4 && again.player.gold === gold && again.player.misc.apScroll === 0, 'Reset AP uses the scroll and takes no gold');
  again.command({ type: 'apAuto' }); again.runCommands();
  ok(again.player.ap.str === 499 && again.player.ap.free === 0, 'Auto Assign places them all in the main stat');
  again.command({ type: 'apReset' }); again.runCommands();
  ok(again.player.ap.str === 499, 'with no scroll and no gold, the reset is refused as before');
  // a new hero is not "from before": no note, no scroll
  const fresh = new World({ seed: 3, mode: 'explore', cls: 'mage' });
  for (let i = 0; i < 90; i++) { fresh.step(1 / 60); fresh.events.length = 0; }
  ok(!fresh.player.apNote && !(fresh.player.misc.apScroll > 0), 'a new hero gets neither');
}
ok(statValue({ str: 100, dex: 50 }, 'warrior', 'berserker') === 450, "MapleStory's stat value: 4 x main + secondary");
ok(Math.abs(statFactor(autoStats(80, 'mage', 'leymage'), 80, 'mage', 'leymage') - 1) < 1e-12, 'an auto-assigned hero is exactly as strong as the balance was set for');

// ---- in play
{
  const w = new World({ seed: 1, mode: 'explore', cls: 'archer', save: { v: 2, level: 30 } });
  const p = w.player;
  ok(p.ap && p.ap.free === 0 && p.ap.dex === autoStats(30, 'archer', null).dex, 'a hero from before has its AP placed by Auto-assign', JSON.stringify(p.ap));
  const ad0 = p.stats.ad;
  w.command({ type: 'apAuto', on: false }); w.runCommands();
  for (let i = 0; i < 3; i++) w.gainExp(expToNext(p.level) - p.exp + 1);
  const gained = p.level - 30;
  ok(gained > 0 && p.ap.free === gained * AP_PER_LEVEL, 'Auto-assign off: each level leaves 5 AP to place', `${p.level} ${p.ap.free}`);
  const free = p.ap.free;
  w.command({ type: 'apSpend', stat: 'int', n: free }); w.runCommands();
  const wasted = p.stats.ad;
  w.command({ type: 'apAuto', on: true }); w.runCommands();
  ok(p.ap.int === 4 + free && p.ap.free === 0 && wasted < ad0 * 1.2, 'AP put into a stat that is not yours does nothing for damage');
  p.gold = 0;
  w.command({ type: 'apReset' }); w.runCommands();
  ok(p.ap.int === 4 + free, 'a reset costs gold: without it, nothing happens');
  p.gold = apResetCost(p.level);
  w.command({ type: 'apReset' }); w.runCommands();
  ok(p.ap.int === 4 && p.ap.free === apAt(p.level) && p.gold === 0, 'with it, every AP comes back to place');
  w.command({ type: 'apSpend', stat: 'luk', n: p.ap.free }); w.runCommands();
  const bad = p.stats.ad;
  p.gold = apResetCost(p.level); w.command({ type: 'apReset' }); w.runCommands();
  w.command({ type: 'apSpend', stat: 'dex', n: p.ap.free }); w.runCommands();
  const good = p.stats.ad;
  ok(good > bad * 3, 'every AP in the main stat makes a hero several times stronger than every AP in a stat not its own', `${bad} -> ${good}`);
  const again = new World({ seed: 1, mode: 'explore', cls: 'archer', save: JSON.parse(JSON.stringify(w.toSave())) });
  ok(again.player.ap.dex === p.ap.dex && again.player.apAuto === p.apAuto, 'kept in the save');
}
{
  // a subclass chosen: its own stats, placed for it
  const w = new World({ seed: 1, mode: 'explore', cls: 'rogue', save: { v: 2, level: 40 } });
  w.player.ap = { ...autoStats(40, 'rogue', null), free: 0 };
  w.player.spec = null;
  const want = autoStats(40, 'rogue', 'corsair');
  w.command({ type: 'chooseSpec', id: 'corsair' }); w.runCommands();
  ok(w.player.spec !== 'corsair' || (w.player.ap.luk === want.luk && w.player.ap.dex === want.dex), 'choosing a subclass places its AP for its own main stat (a Corsair: LUK, since 2.19.0)', JSON.stringify(w.player.ap));
}
{
  // (gear rework) gear's stats: an all-class piece (to 90) gives all four; a class's own (from 100) its two, twice over
  const rng = makeRng(5);
  const all = rollItem(rng, 80, { slot: 'chest', cls: 'mage' }), own = rollItem(rng, 120, { slot: 'chest', cls: 'mage' });
  const base = (it) => { const b = { ...it, flames: [] }; return itemStats(b); };
  const A = base(all), O = base(own);
  ok(A.str > 0 && A.dex > 0 && A.int > 0 && A.luk > 0 && O.int > 0 && O.luk > 0 && !O.str && !O.dex && O.int > 2 * A.int, 'gear\'s stats: four on an all-class piece, its class\'s two (twice as much) on a class piece', JSON.stringify([A, O]));
  const w = new World({ seed: 2, mode: 'explore', cls: 'mage', save: geared('mage', 80, 3) });
  ok(w.player.stats.int > autoStats(80, 'mage', null).int && w.player.stats.statFactor > 1, 'worn, their stats add to the hero\'s, and so to its damage', w.player.stats.statFactor);
}
{
  // Defence and Ignore Defence
  const w = new World({ seed: 3, mode: 'explore', cls: 'warrior', save: geared('warrior', 100, 3) });
  w.loadMap('cradle', null);
  const b = w.enemies.find((x) => x.def.boss);
  b.level = 100;
  const D = w.enemyDefence(b);
  ok(Math.abs(D - (DEFENCE.boss + DEFENCE.bossRise * 0.375)) < 1e-9 && D <= DEFENCE.cap, 'a level 100 boss shrugs off a third of every blow', D);
  const hit = () => { b.hp = b.maxHp = 1e12; w.hitEnemy(b, 1000, { canCrit: false, source: 'q' }); return 1e12 - b.hp; };
  const withD = hit();
  w.enemyDefence = () => 0; const without = hit(); delete w.enemyDefence;
  const gearIed = w.mods.ied || 0; // (gear rework) a set's four pieces ignore some of it
  ok(Math.abs(withD / without - (1 - D * (1 - gearIed))) < 0.01, 'and every blow on it is that much lighter (less what the gear ignores)', `${withD} / ${without}`);
  w.player.hyper = { ied: 15 }; w.recalcStats();
  const ied = w.mods.ied;
  ok(Math.abs(ied - (1 - 0.55 * (1 - gearIed))) < 1e-9 && HYPER.ied.per(15) === 45, "Ignore Defence: 3% a Hyper Stat level, 45% at the top (with the gear's, MapleStory's way: each of the rest)", ied);
  const pierced = hit();
  ok(Math.abs(pierced / without - (1 - D * (1 - ied))) < 0.01, '...and it takes that share off the Defence', `${pierced} / ${without}`);
  const m = w.enemies.find((x) => !x.def.boss) || w.spawnEnemy('grunt', { x: 5, z: 0, level: 100 });
  ok(w.enemyDefence(m) === DEFENCE.mob, 'an ordinary enemy has a little Defence (5%)');
}
ok(CONFIG.CRIT_MULT === 1.35, "a crit: MapleStory's 35% on average, and Crit Damage on top");

// (level 200) knocked out: a minute, a friend who stands over you raises you, Return goes home at once
{
  const w = new World({ seed: 31, mode: 'explore', save: geared('warrior', 45, 2) });
  w.addHero(1, { save: geared('archer', 45, 2), name: 'Far', parry: 'standard' });
  w.loadMap('greenwood', 'town');
  for (const e of w.enemies) e.dead = true; w.enemies = [];
  const lead = w.heroes[0], friend = w.heroByPid(1), p = lead.player;
  const stepN = (n) => { for (let i = 0; i < n; i++) w.step(CONFIG.TICK); };
  w.use(lead); w.takeDamage(1e9, null); w.use(lead);
  friend.player.x = p.x + 20; friend.player.z = p.z;
  stepN(60 * 5);
  ok(p.dead, 'a hero knocked out stays down while no friend is near', String(p.dead));
  friend.player.x = p.x + 1; friend.player.z = p.z; friend.player.moveTarget = null;
  stepN(Math.round(60 * (CONFIG.REVIVE.time + 0.3)));
  ok(!p.dead && Math.abs(p.hp - Math.round(p.stats.maxHp * CONFIG.REVIVE.hp)) <= p.stats.maxHp * 0.05 && w.map.id === 'greenwood', 'a friend standing over them for a few seconds raises them where they fell, with some health', `${p.dead} ${p.hp}/${p.stats.maxHp}`);
  ok(CONFIG.EXPLORE_RESPAWN_DELAY === 60, 'the wait is a minute');
}
{
  const w = new World({ seed: 32, mode: 'explore', save: geared('warrior', 45, 2) });
  w.loadMap('greenwood', 'town');
  for (const e of w.enemies) e.dead = true; w.enemies = [];
  const p = w.player;
  w.takeDamage(1e9, null);
  for (let i = 0; i < 60 * 5; i++) w.step(CONFIG.TICK);
  const still = p.dead && w.map.id === 'greenwood';
  w.command({ type: 'wakeTown' });
  for (let i = 0; i < 3; i++) w.step(CONFIG.TICK);
  ok(still && !p.dead && w.map.id !== 'greenwood', 'alone: still down after five seconds; Return wakes them in town at once', `${still} ${p.dead} ${w.map.id}`);
}

console.log(`level200: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
