// (2.16.0) The Echo Gauntlet (sim/gauntlet.js). node test/gauntlet.test.mjs
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { geared } from './balance.mjs';
import { GAUNTLET, weekPlan, BOONS, G_MODS, cleanGauntlet, gBetter, DEPTH, depthMods } from '../src/sim/gauntlet.js';
import { BOSS_MECH, LIVES } from '../src/sim/bossing.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) { pass++; console.log('PASS ' + name); } else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const T = CONFIG.TICK;
// ---- the week's plan
{
  const a = weekPlan(100), b = weekPlan(100), c = weekPlan(101);
  ok(JSON.stringify(a) === JSON.stringify(b), 'the same week, the same gauntlet (for everyone)');
  ok(JSON.stringify(a.floors) !== JSON.stringify(c.floors), 'the next week, another');
  ok(a.floors.length === GAUNTLET.floors && new Set(a.floors).size === a.floors.length && a.floors.every((t) => BOSS_MECH[t]), `${GAUNTLET.floors} different bosses, each with its signature`);
  let rows = 0; for (let wk = 0; wk < 60; wk++) { const P = weekPlan(wk); for (let i = 1; i < P.floors.length; i++) if (BOSS_MECH[P.floors[i]].kind === BOSS_MECH[P.floors[i - 1]].kind) rows++; }
  ok(rows === 0, 'never two of one kind of mechanic in a row (60 weeks)');
  ok(a.mods.length === 2 && a.mods.every((m) => G_MODS[m]) && a.mods[0] !== a.mods[1], 'two modifiers a week');
}
// ---- a run
function hero(lv = 80) {
  const w = new World({ seed: 9, mode: 'explore', cls: 'warrior', save: geared('warrior', lv, 3) });
  w.step(T); w.command({ type: 'chooseSpec', id: 'berserker' }); w.step(T); w.command({ type: 'autoTalents' }); w.step(T);
  w.gWeekNow = 100;
  w.loadMap('town', null); w.step(T);
  return w;
}
const evs = [];
const run = (w, secs) => { for (let i = 0; i < secs * 60; i++) { w.step(T); evs.push(...w.events); w.events.length = 0; } };
{
  const w = hero(), p = w.player;
  w.command({ type: 'gauntlet', do: 'enter' }); run(w, 0.5);
  ok(w.map.id === 'gauntlet' && p.bossLives === LIVES.n, 'into the Gauntlet from Haven, five lives');
  run(w, GAUNTLET.rest + 0.5);
  const plan = weekPlan(100);
  let b = w.enemies.find((e) => e.gauntlet && !e.dead);
  ok(b && b.type === plan.floors[0] && evs.some((v) => v.type === 'gFloor' && v.n === 1), "the week's first boss comes", b && b.type);
  ok(b && Math.abs(b.level - p.level) <= 1, 'at the hero\'s own level');
  // clear floors by force, taking a boon each time
  for (let f = 0; f < GAUNTLET.floors; f++) {
    b = w.enemies.find((e) => e.gauntlet && !e.dead);
    if (!b) { ok(false, 'floor ' + (f + 1) + ': no boss'); break; }
    evs.length = 0;
    w.hitEnemy(b, b.maxHp * 5, { source: 'q', raw: true });
    run(w, 0.2);
    if (f < GAUNTLET.floors - 1) {
      const off = evs.find((v) => v.type === 'gOffer');
      if (f === 0) ok(off && off.choices.length === 3 && off.choices.every((c) => BOONS[c]), 'cleared: three boons offered');
      w.command({ type: 'gauntlet', do: 'boon', id: p.gOffer[0] }); run(w, 0.2);
      if (f === 0) ok(p.gBoons.length === 1, '...and one taken');
      run(w, GAUNTLET.rest + 0.5);
    }
  }
  const end = evs.find((v) => v.type === 'gEnd');
  ok(end && end.won && end.floors === GAUNTLET.floors && end.shards > 0, 'all six: the run is won, shards paid', JSON.stringify(end));
  ok(end && end.bosses.length === GAUNTLET.floors && end.splits.length === GAUNTLET.floors && end.boons.length >= 1 && end.boons.every((b) => typeof b === 'string' && !/^[a-z]+$/.test(b)), 'the end card has each boss, its time and the boons taken (by name)');
  ok(p.gauntlet && p.gauntlet.week === 100 && p.gauntlet.floors === GAUNTLET.floors && p.gauntlet.best.floors === GAUNTLET.floors, "kept on the hero: the week's best and the best ever");
  const s = w.toSave();
  ok(cleanGauntlet(s.gauntlet).floors === GAUNTLET.floors, 'saved');
  ok(gBetter({ floors: 4, secs: 900 }, { floors: 3, secs: 100 }) && gBetter({ floors: 4, secs: 300 }, { floors: 4, secs: 400 }) && !gBetter({ floors: 2, secs: 10 }, { floors: 3, secs: 999 }), 'better: more floors, then less time');
}
// ---- boons and modifiers do what they say
{
  const w = hero(), p = w.player;
  w.command({ type: 'gauntlet', do: 'enter' }); run(w, GAUNTLET.rest + 1);
  const b = w.enemies.find((e) => e.gauntlet && !e.dead);
  const k0 = w.gauntletDealt(b);
  p.gBoons = ['keen']; ok(Math.abs(w.gauntletDealt(b) / k0 - 1.12) < 1e-9, 'Keen Edge: 12% more');
  p.gBoons = ['iron']; ok(Math.abs(w.gauntletTaken(p, 100) - 85) < 1e-9, 'Iron Skin: 15% less taken');
  p.gBoons = ['steady']; ok(w.gauntletTaken(p, p.stats.maxHp * 0.5) < p.stats.maxHp * 0.5 && w.gauntletTaken(p, 10) === 10, 'Steady: only heavy blows lessened');
  const lives = p.bossLives; p.gOffer = ['secondwind', 'keen', 'iron']; w.gauntletBoon('secondwind');
  ok(p.bossLives === lives + 1, 'Second Wind: a life at once');
  b.stoneskin = true; p.gBoons = []; ok(Math.abs(w.gauntletDealt(b) - 0.7) < 1e-9, 'Stoneskin: 30% less before its first Break');
}
// ---- leaving ends your run, kept
{
  const w = hero(), p = w.player;
  w.command({ type: 'gauntlet', do: 'enter' }); run(w, GAUNTLET.rest + 1);
  const b = w.enemies.find((e) => e.gauntlet && !e.dead);
  w.hitEnemy(b, b.maxHp * 5, { source: 'q', raw: true }); run(w, 0.3);
  evs.length = 0;
  w.goMap('town', null); run(w, 0.3);
  const end = evs.find((v) => v.type === 'gEnd');
  ok(end && !end.won && end.floors === 1 && p.gauntlet.floors === 1 && !p.gEnter, 'leaving: the run ends, one floor kept');
}
// ---- not from the road, not too low
{
  const w = hero(20), p = w.player; evs.length = 0;
  w.command({ type: 'gauntlet', do: 'enter' }); run(w, 0.2);
  ok(w.map.id !== 'gauntlet' && evs.some((v) => v.type === 'gRefused' && v.why === 'level'), `below level ${GAUNTLET.minLevel}: refused, and told why`);
}

// ---- Echo Depth: all six opens the next; deeper is tougher, pays more, ranks first
{
  ok(cleanGauntlet({}).open === 1 && cleanGauntlet(null).open === 1, 'a new hero: depth 1 only');
  ok(cleanGauntlet({ best: { floors: 6, secs: 900, week: 99 } }).open === 2, 'a save from before depths that cleared all six: depth 2 is open');
  ok(cleanGauntlet({ open: 99 }).open === DEPTH.max && cleanGauntlet({ open: -3 }).open === 1, 'the open depth is kept within 1 to 10');
  const P = weekPlan(100);
  ok(depthMods(P, 1).length === 2 && depthMods(P, 3).length === 3 && depthMods(P, 9).length === 5 && depthMods(P, 9).slice(0, 2).join() === P.mods.join() && new Set(depthMods(P, 9)).size === 5, 'more modifiers at depths 3, 6 and 9, the week\'s two first');
  ok(JSON.stringify(depthMods(P, 6)) === JSON.stringify(depthMods(weekPlan(100), 6)), '...the same for everyone that week');
  ok(gBetter({ depth: 3, floors: 2, secs: 900 }, { depth: 2, floors: 6, secs: 300 }) && !gBetter({ depth: 1, floors: 6, secs: 100 }, { depth: 2, floors: 1, secs: 900 }), 'deeper ranks first, then floors, then time');
  const w = hero(), p = w.player;
  w.command({ type: 'gauntlet', do: 'enter', depth: 4 }); run(w, 0.5);
  ok(p.gEnter && p.gEnter.depth === 1, 'a depth not yet open is not entered (the deepest open instead)');
  w.goMap('town', null); run(w, 0.3);
  p.gauntlet = { open: 4, best: { depth: 3, floors: 6, secs: 800, week: 99 } };
  w.command({ type: 'gauntlet', do: 'enter', depth: 4 }); run(w, GAUNTLET.rest + 1);
  const R = w.gRun, b = w.enemyById(R && R.bossId);
  ok(R && R.depth === 4 && R.mods.length === 3 && b, 'depth 4: entered, three modifiers', JSON.stringify(R && { d: R.depth, m: R.mods }));
  const w1 = hero(), p1 = w1.player; w1.command({ type: 'gauntlet', do: 'enter' }); run(w1, GAUNTLET.rest + 1);
  const b1 = w1.enemyById(w1.gRun.bossId);
  ok(b && b1 && Math.abs(b.maxHp / b1.maxHp - (1 + DEPTH.hp * 3)) < 0.02, `its boss has ${Math.round(DEPTH.hp * 300)}% more health than at depth 1`, (b && b1 && b.maxHp / b1.maxHp).toFixed(3));
  ok(p.gHud && p.gHud.d === 4, 'the run\'s panel says the depth');
  // all six at depth 4: depth 5 opens, shards a quarter more a depth
  R.floor = GAUNTLET.floors; const t0 = p.tickets || 0;
  w.gauntletEnd(true); evs.length = 0;
  ok(cleanGauntlet(p.gauntlet).open === 5, 'all six at depth 4: depth 5 opens');
  const base = GAUNTLET.shards.reduce((a, c) => a + c, 0);
  ok((p.tickets || 0) - t0 === Math.round(base * (1 + DEPTH.shards * 3)), 'shards paid at depth 4: three quarters more', `${(p.tickets || 0) - t0} of base ${base}`);
  ok(p.gauntlet.best.depth === 4 && p.gauntlet.depth === 4, 'kept as the best: depth 4');
  ok(w.toSave().gauntlet.open === 5 && cleanGauntlet(w.toSave().gauntlet).open === 5, 'saved');
}

// ---- (2.16.6) between floors the door is shut: a boss that fell by it left heroes there reading the boons, and the
// door took them out of the run
{
  const w = hero(), p = w.player;
  w.command({ type: 'gauntlet', do: 'enter' }); run(w, GAUNTLET.rest + 1);
  const R = w.gRun, b = w.enemyById(R.bossId), g = w.map.portals[0];
  b.x = b.px = g.x - 3; b.z = b.pz = g.z; b.hp = 1; w.hitEnemy(b, 1e9, { raw: true }); run(w, 0.2);
  ok(R.phase === 'pick', 'a floor cleared: the boons');
  p.x = p.px = g.x; p.z = p.pz = g.z; p.moveTarget = null; p.targetId = null;
  run(w, 5);
  ok(w.map.id === 'gauntlet' && p.gEnter, 'standing on the door while choosing a boon keeps you in the run', w.map.id);
  R.phase = 'done'; p.gEnter = null; run(w, CONFIG.PORTAL_TIME + 0.5);
  ok(w.map.id !== 'gauntlet', 'once the run is over, the door takes you home (also: a swing whose target died stops, or a hero on a door was never still)', w.map.id);
}
console.log(`gauntlet: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
