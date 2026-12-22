// (2.20.0) The World Boss (sim/worldboss.js): one boss a week, a strike at a time, everyone's points in one pool.
// Run with: node test/worldboss.test.mjs
import './helpers/legacy-skills.mjs';
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { SPECS } from '../src/sim/talents.js';
import { G_POOL, GAUNTLET } from '../src/sim/gauntlet.js';
import { WORLD, worldBossOf, worldBossName, cleanWorldBoss, wbNow, worldTier, worldPool } from '../src/sim/worldboss.js';
import { LEDGER_RUNGS } from '../src/sim/ledger.js';
import { geared } from './balance.mjs';
import { avgBot } from './helpers/avgbot.mjs';

let pass = 0, failed = 0;
function check(name, ok, info = '') { if (ok) pass++; else { failed++; console.log('FAIL ' + name + (info !== '' ? '  ' + info : '')); } }
const T = CONFIG.TICK;

// ------------------------------------------------------------------ the week's boss, and the record
{
  const a = worldBossOf(2900), b = worldBossOf(2900);
  check('the week\'s World Boss is the same for everyone', a === b && G_POOL.includes(a));
  check('and not the same every week', new Set(Array.from({ length: 30 }, (_, i) => worldBossOf(2900 + i))).size >= 6);
  check('it has a name', /, the Great Echo$/.test(worldBossName(2900)));
  const r = wbNow({ week: 5, pts: 400, best: 200, day: 40, used: 3, claimed: 1, felled: true }, 40, 5);
  check('a record in its own week and day is kept as it is', r.pts === 400 && r.used === 3 && r.claimed === 1 && r.felled);
  const d = wbNow(r, 41, 5);
  check('a new day gives the strikes back, and keeps the week', d.used === 0 && d.pts === 400 && d.claimed === 1);
  const w = wbNow(r, 47, 6);
  check('a new week starts it over', w.pts === 0 && w.best === 0 && w.claimed === 0 && !w.felled && w.used === 0);
  check('but what was ever opened is kept through it (2.20.3)', wbNow({ week: 5, pts: 400, chests: 7, fells: 2 }, 47, 6).chests === 7 && wbNow({ week: 5, chests: 7, fells: 2 }, 47, 6).fells === 2);
  check('rubbish in a save is a clean record', JSON.stringify(cleanWorldBoss({ week: 'x', pts: -4, used: 1e9, claimed: 77, felled: 'yes' })) === JSON.stringify({ week: 0, pts: 0, best: 0, day: 0, used: 99, claimed: WORLD.tiers.length, felled: true, chests: 0, fells: 0 })); // (2.20.3) the record has two counts more (chests, fells)
  check('and no record at all is one too', cleanWorldBoss(undefined).pts === 0);
  check('points open the chests in order', worldTier(0) === 0 && worldTier(WORLD.tiers[0]) === 1 && worldTier(WORLD.tiers[2] + 5) === 3);
  check('alone, the pool is the hero\'s own', worldPool(null, { week: 5, pts: 700 }).total === 700 && worldPool(null, { week: 5, pts: 700 }).goal === WORLD.goalPer);
  check('on a server world, the server\'s (this week\'s only)', worldPool({ week: 5, total: 9000, goal: 12000, heroes: 10 }, { week: 5, pts: 700 }).goal === 12000 && worldPool({ week: 4, total: 9000, goal: 12000 }, { week: 5, pts: 700 }).goal === WORLD.goalPer);
}

function hero(spec, lv, seed = 11) {
  const cls = SPECS[spec].cls;
  let R = LEDGER_RUNGS[0];
  for (const x of LEDGER_RUNGS) if (lv >= x.level - 5) R = x;
  const save = geared(cls, lv, R.rarity);
  for (const k in save.equipped) { save.equipped[k].plus = R.plus; save.equipped[k].stars = Math.round(R.plus / 2); }
  const w = new World({ seed, mode: 'explore', cls, save });
  w.step(T); w.command({ type: 'chooseSpec', id: spec }); w.step(T); w.command({ type: 'autoTalents' }); w.step(T);
  if (R.job) { w.player.job = { [spec]: 1 }; w.recalcStats(); }
  w.gWeekNow = 2900; w.wbDayNow = 20000; w.botSeed = seed;
  return w;
}
/** One strike, played by the bench's average player. Returns the events of it. */
function strike(w, { leaveAt = 0 } = {}) {
  const seen = [];
  const take = () => { for (const e of w.events) seen.push(e); w.events.length = 0; };
  w.command({ type: 'worldBoss', do: 'enter' }); w.step(T); take();
  if (w.map.id !== 'gauntlet') return seen;
  const p = w.player, ranged = w.basic.range > 5;
  for (let t = 0; t < (WORLD.secs + GAUNTLET.rest + 20) * 60; t++) {
    if (seen.some((e) => e.type === 'wbEnd')) break;
    if (leaveAt && t === leaveAt) { w.loadMap ? w.goMap('town', 'gauntlet') : null; w.step(T); take(); break; }
    const b = w.enemies.find((e) => e.worldBoss && !e.dead);
    if (b && !p.dead) {
      if (p.hp < p.stats.maxHp * 0.45 && t % 30 === 0) w.command({ type: 'potion' });
      const S = b.mech;
      if (S && S.kind === 'haven' && S.t > 0.8 && Math.hypot(S.x - p.x, S.z - p.z) > S.safe * 0.6) { if (t % 10 === 0) w.command({ type: 'move', x: S.x, z: S.z }); }
      else {
        let target = b;
        if (S && S.kind === 'ward') { const ward = S.ids.map((id) => w.enemyById(id)).find((x) => x && !x.dead); if (ward) target = ward; }
        if (t % 10 === 0) avgBot(w, target, Math.hypot(target.x - p.x, target.z - p.z) - target.radius, ranged);
      }
    }
    w.step(T); take();
  }
  if (w.map.id === 'gauntlet') { w.goMap('town', 'gauntlet'); w.step(T); take(); }
  return seen;
}

// ------------------------------------------------------------------ a strike
{
  const w = hero('berserker', 60), p = w.player;
  const tickets0 = p.tickets || 0;
  const ev = strike(w), end = ev.find((e) => e.type === 'wbEnd'), start = ev.find((e) => e.type === 'gStart'), floor = ev.find((e) => e.type === 'gFloor');
  check('a strike begins in the Ring\'s room, and says it is the World Boss', !!start && start.world === true && !!floor && floor.world === true && floor.of === 1, JSON.stringify(start));
  check('it ends on the clock, never by the boss falling', !!end && end.why === 'time', JSON.stringify(end));
  check('what the hero took off it is counted in points', !!end && end.pts > 40 && end.pts < 1500, end && String(end.pts));
  check('and goes on the hero\'s week', p.worldBoss.week === 2900 && p.worldBoss.pts === end.pts && p.worldBoss.used === 1 && p.worldBoss.best === end.pts && end.left === WORLD.strikes - 1);
  check('a strike by itself pays nothing (the chests do)', (p.tickets || 0) === tickets0);
  check('the hero is home again, with no run left on them', w.map.id === 'town' && !p.gEnter);
  // the save
  const save = JSON.parse(JSON.stringify(w.toSave()));
  check('the week is in the save', save.worldBoss && save.worldBoss.pts === end.pts);
  const w2 = new World({ seed: 3, mode: 'explore', cls: 'warrior', save });
  check('and comes back from it', w2.player.worldBoss && w2.player.worldBoss.pts === end.pts && w2.player.worldBoss.used === 1);
  delete save.worldBoss;
  const w3 = new World({ seed: 3, mode: 'explore', cls: 'warrior', save });
  check('a save from before the World Boss loads as it always did', w3.player.level === p.level && !w3.player.worldBoss);
  // two more, then no more today
  strike(w); strike(w);
  check('three strikes a day count', p.worldBoss.used === 3 && p.worldBoss.pts > end.pts);
  const no = strike(w);
  check('a fourth is refused, and says why', w.map.id === 'town' && no.some((e) => e.type === 'gRefused' && e.why === 'strikes') && p.worldBoss.used === 3);
  const week = p.worldBoss.pts;
  w.wbDayNow++;
  const next = strike(w);
  check('the next day they are back, and the week goes on', next.some((e) => e.type === 'wbEnd') && p.worldBoss.used === 1 && p.worldBoss.pts > week);
  w.gWeekNow++; w.wbDayNow++;
  w.command({ type: 'worldBoss', do: 'claim', what: 'tier' }); w.step(T);
  check('a new week starts from nothing (last week\'s unclaimed chests are gone with it)', p.worldBoss.week === 2901 && p.worldBoss.pts === 0);
  // the Gauntlet is as it was
  w.events.length = 0;
  w.command({ type: 'gauntlet', do: 'enter' }); for (let i = 0; i < 30; i++) w.step(T);
  const gs = w.events.find((e) => e.type === 'gStart');
  check('the Echo Gauntlet is as it was: six floors, not a strike', w.map.id === 'gauntlet' && !!gs && !gs.world && gs.floors.length === GAUNTLET.floors);
  w.goMap('town', 'gauntlet'); w.step(T);
  check('and leaving it does not touch the World Boss\'s week', p.worldBoss.pts === 0 && p.worldBoss.used === 0);
}

// ------------------------------------------------------------------ leaving before it stands up
{
  const w = hero('pyromancer', 80), p = w.player;
  strike(w, { leaveAt: 60 });
  check('leaving before the boss stands up uses no strike', w.map.id === 'town' && (!p.worldBoss || p.worldBoss.used === 0) && !p.gEnter, JSON.stringify(p.worldBoss));
}

// ------------------------------------------------------------------ where it is refused
{
  const w = hero('berserker', 20);
  w.events.length = 0;
  w.command({ type: 'worldBoss', do: 'enter' }); w.step(T);
  check('below its level it is refused', w.map.id !== 'gauntlet' && w.events.some((e) => e.type === 'gRefused' && e.why === 'level'));
}

// ------------------------------------------------------------------ an even field: a hero's level does not decide their points
{
  const pts = {};
  for (const [spec, lv] of [['berserker', 40], ['berserker', 150], ['sharpshooter', 100]]) {
    const w = hero(spec, lv), end = strike(w).find((e) => e.type === 'wbEnd');
    pts[`${spec}@${lv}`] = end ? end.pts : 0;
  }
  const v = Object.values(pts), lo = Math.min(...v), hi = Math.max(...v);
  console.log('points in one strike:', JSON.stringify(pts));
  check('heroes of level 40, 100 and 150 score within three times of each other', lo > 0 && hi / lo < 3, JSON.stringify(pts));
}

// ------------------------------------------------------------------ the chests
{
  const w = hero('berserker', 60), p = w.player;
  const cubes = () => (p.cubes && p.cubes.prism) || 0;
  const claim = (what) => { w.events.length = 0; w.command({ type: 'worldBoss', do: 'claim', what }); w.step(T); return w.events.find((e) => e.type === 'wbClaimed'); };
  p.worldBoss = { week: 2900, pts: WORLD.tiers[1] + 10, best: 300, day: 20000, used: 2, claimed: 0, felled: false };
  const t0 = p.tickets || 0, c0 = cubes();
  const got = claim('tier');
  check('points past the second mark open two chests at once', !!got && got.tier === 2 && (p.tickets || 0) - t0 === WORLD.pay[0].shards + WORLD.pay[1].shards && cubes() - c0 === WORLD.pay[1].prism && p.worldBoss.claimed === 2, JSON.stringify(got));
  check('a chest is taken once', !claim('tier') && (p.tickets || 0) - t0 === WORLD.pay[0].shards + WORLD.pay[1].shards);
  check('the chests opened are counted, for the titles (2.20.3)', p.worldBoss.chests === 2 && p.worldBoss.fells === 0);
  check('alone, the boss is not felled until the hero\'s own points fill the pool', !claim('felled') && !p.worldBoss.felled);
  p.worldBoss.pts = WORLD.goalPer + 5;
  const t1 = p.tickets || 0;
  const f = claim('felled');
  check('and then its chest is theirs, once', !!f && f.what === 'felled' && (p.tickets || 0) - t1 === WORLD.felled.shards && p.worldBoss.felled && !claim('felled'));
  {
    const { TITLES } = await import('../src/sim/titles.js');
    const T = (id) => TITLES.find((x) => x.id === id);
    check('a felled chest taken earns its title, and ten chests another (2.20.3)', p.worldBoss.fells === 1 && T('worldshand').ok(p) && !T('worldbreaker').ok(p) && T('worldbreaker').ok({ worldBoss: { chests: 10 } }));
    check('bosses beaten in rooms of their own are counted once each, whatever the difficulty', !T('bosshunter').ok({ bossBest: { boss: { t: 9, g: 'A', n: 1 }, 'bh_lantern:normal': {}, 'bh_lantern:hard': {} } }) && T('bosshunter').ok({ bossBest: Object.fromEntries(Array.from({ length: 10 }, (_, i) => ['b' + i, {}])) }) && !T('trophyhall').ok({}));
  }
  // on a server world the pool is everyone's
  const w2 = hero('berserker', 60), q = w2.player;
  const claim2 = (what) => { w2.events.length = 0; w2.command({ type: 'worldBoss', do: 'claim', what }); w2.step(T); return w2.events.find((e) => e.type === 'wbClaimed'); };
  q.worldBoss = { week: 2900, pts: WORLD.goalPer + 5, best: 300, day: 20000, used: 2, claimed: 3, felled: false };
  w2.wbShared = { week: 2900, total: 5000, goal: 12000, heroes: 10 };
  check('on a server world a hero\'s own points do not fell it', !claim2('felled'));
  w2.wbShared = { week: 2900, total: 12000, goal: 12000, heroes: 10 };
  q.worldBoss.pts = WORLD.minShare - 1;
  check('nor does the server\'s pool pay a hero who gave too little', !claim2('felled'));
  q.worldBoss.pts = WORLD.minShare;
  check('a full pool pays everyone who gave their share', !!claim2('felled') && q.worldBoss.felled);
}

// ------------------------------------------------------------------ (2.20.0) the Gauntlet below level 100 (G_LOW)
{
  const { gLowHp, G_LOW } = await import('../src/sim/gauntlet.js');
  const { gfight } = await import('../tools/bossttk.mjs');
  check('below level 100 a floor has its own health, growing with the level', gLowHp('boss', 40) > 0 && gLowHp('boss', 40) < gLowHp('boss', 80) && gLowHp('boss', 80) < G_LOW.hp100.boss);
  check('at level 100 and above the Gauntlet is as it was fitted', gLowHp('boss', 100) === null && gLowHp('boss', 170) === null);
  check('every boss the Gauntlet draws from is in the table', G_POOL.every((t) => G_LOW.hp100[t] > 0), G_POOL.filter((t) => !(G_LOW.hp100[t] > 0)).join());
  check('the World Boss\'s bar is fitted at every level', gLowHp('boss', 200, true) > gLowHp('boss', 100, true) && gLowHp('boss', 100, true) > gLowHp('boss', 60, true));
  // an average hero of level 40 or 70 can win a floor now (before: most could not in ten minutes)
  const runs = [['berserker', 'far_otherself', 40], ['pyromancer', 'cinder', 70], ['sharpshooter', 'boss', 50]].map(([spec, type, lv]) => ({ spec, type, lv, ...gfight(spec, type, lv) }));
  console.log('a floor below level 100:', runs.map((r) => `${r.spec}@${r.lv} vs ${r.type} ${r.dead ? r.secs.toFixed(0) + ' s' : 'not won'}`).join(', '));
  check('a floor below level 100 can be won in a few minutes', runs.every((r) => r.dead && r.secs < 240), JSON.stringify(runs.map((r) => [r.dead, Math.round(r.secs)])));
}

console.log(`${pass} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
