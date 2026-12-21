// (2.16.0) The Echo Gauntlet (sim/gauntlet.js). node test/gauntlet.test.mjs
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { geared } from './balance.mjs';
import { GAUNTLET, weekPlan, BOONS, G_MODS, cleanGauntlet, gBetter } from '../src/sim/gauntlet.js';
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
console.log(`gauntlet: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
