// (2.47.0) The last breaths (sim/lastbreath.js): what some monsters leave behind as they fall, and what they never do.
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { ENEMIES } from '../src/sim/defs.js';
import { MAPS } from '../src/sim/maps.js';
import { QUESTS } from '../src/sim/story.js';
import { BREATH, BREATHS, breathText } from '../src/sim/lastbreath.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };

/** A hero in the Fen and `types` set out in a row beside them, a step apart, doing nothing. */
const field = (types, { gap = 1.5, level = 40, quests } = {}) => {
  const w = new World({ seed: 4, mode: 'explore', cls: 'warrior', save: { v: 2, level: 12, quests } });
  w.loadMap('fen', 'town'); for (let i = 0; i < 90; i++) w.step(CONFIG.TICK);
  const p = w.player; w.enemies = []; w.obstacles = []; w.command({ type: 'stop' }); p.autoAttack = false;
  const es = types.map((t, i) => { const e = w.spawnEnemy(t, { x: p.x + 14 + i * gap, z: p.z, level }); e.x = e.px = p.x + 8 + i * gap; e.z = e.pz = p.z; e.state = 'recover'; e.t = 1e9; e.elite = null; e.home = null; return e; });
  w.events.length = 0;
  const seen = [];
  const run = (secs) => { for (let i = 0; i < Math.round(secs * 60); i++) { for (const e of es) { if (!e.dead) { e.state = 'recover'; e.t = 1e9; } } w.step(CONFIG.TICK); for (const ev of w.events) if (ev.type === 'breath') seen.push(ev); w.events.length = 0; } };
  const fell = (e) => { w.hitEnemy(e, 1e12, { source: 'q' }); for (const ev of w.events) if (ev.type === 'breath') seen.push(ev); w.events.length = 0; };
  return { w, p, es, seen, run, fell };
};
const left = (e) => e.hp / e.maxHp;

{ // every one of them is a monster of the game, with a kind the game knows and words for its page
  const bad = Object.entries(BREATHS).filter(([t, [k]]) => !ENEMIES[t] || ENEMIES[t].boss || !BREATH[k] || !breathText(t)).map(([t]) => t);
  ok(!bad.length, 'every last breath belongs to a monster and says what it does', bad.join());
  const none = Object.entries(MAPS).filter(([, m]) => m.level >= 10 && m.roster && Object.keys(m.roster).length > 2 && !Object.keys(m.roster).some((t) => BREATHS[t])).map(([id]) => id);
  ok(none.length <= 12, 'nearly every hunting ground has one', none.join());
}
{ // a burst: half the health of what is near, nothing further off, and the next one it fells bursts too
  const { es, seen, run, fell } = field(['spitter', 'grunt', 'grunt', 'grunt', 'grunt', 'grunt']);
  fell(es[0]); run(0.15);
  ok(es[1].hp === es[1].maxHp, 'a burst waits a moment');
  run(0.4);
  ok(Math.abs(left(es[1]) - (1 - BREATH.burst.share)) < 0.02 && Math.abs(left(es[2]) - 0.5) < 0.02, 'then takes half the health of those near it', `${left(es[1])} ${left(es[2])}`);
  ok(left(es[5]) === 1, 'and nothing of one out of reach');
  ok(seen.some((e) => e.k === 'burst') && seen.some((e) => e.k === 'swell'), 'both are told to the picture');
}
{
  const { es, run, fell, seen } = field(['spitter', 'spitter', 'spitter', 'spitter', 'spitter']);
  es[1].hp = es[1].maxHp * 0.4; es[2].hp = es[2].maxHp * 0.9; es[3].hp = es[3].maxHp * 0.9;
  fell(es[0]); run(2);
  ok(es[1].dead && es[2].dead && es[3].dead, 'one burst sets off the next, down the line', es.map((e) => left(e).toFixed(2)).join(' '));
  ok(seen.filter((e) => e.k === 'burst').length >= 4, 'each with a burst of its own');
}
{ // never a boss, never an elite, never a hero
  const { w, p, es, run, fell } = field(['spitter', 'boss', 'grunt'], { gap: 1 });
  es[2].elite = ['swift']; p.x = es[0].x - 1; p.z = es[0].z; p.hp = p.stats.maxHp; const hp = p.hp;
  fell(es[0]); run(0.6);
  ok(left(es[1]) === 1 && left(es[2]) === 1, 'a boss and an elite are not hurt by one', `${left(es[1])} ${left(es[2])}`);
  ok(p.hp >= hp, 'nor is a hero standing in it'); void w;
}
{ // the spark, the lure, the gust, the dew
  const a = field(['wraith', 'grunt', 'grunt', 'grunt', 'grunt']); a.fell(a.es[0]); a.run(0.5);
  ok(a.es.slice(1, 4).every((e) => Math.abs(left(e) - (1 - BREATH.spark.share)) < 0.02) && left(a.es[4]) === 1, 'a spark goes to the three nearest', a.es.map((e) => left(e).toFixed(2)).join(' '));
  const b = field(['wisp', 'grunt', 'grunt'], { gap: 4 }), far = b.es[2].x - b.es[0].x; b.fell(b.es[0]); b.run(1);
  ok(b.es[2].x - b.es[0].x < far - 2.5, 'a lure draws them in', `${far} to ${(b.es[2].x - b.es[0].x).toFixed(1)}`);
  const c = field(['heron']); c.fell(c.es[0]); ok(c.p.gustT > 2, 'a gust lends the hero speed');
  const x0 = c.p.x; c.w.command({ type: 'move', x: c.p.x - 8, z: c.p.z }); c.run(0.5); const quick = Math.abs(c.p.x - x0); c.run(3.2); const x1 = c.p.x; c.w.command({ type: 'move', x: c.p.x + 8, z: c.p.z }); c.run(0.5);
  ok(quick > Math.abs(c.p.x - x1) * 1.12, 'for a few seconds', `${quick.toFixed(2)} m, then ${Math.abs(c.p.x - x1).toFixed(2)} m`);
  const d = field(['reedwife']); d.p.hp = d.p.stats.maxHp * 0.5; const h0 = d.p.hp; d.fell(d.es[0]);
  ok(d.p.hp - h0 >= d.p.stats.maxHp * BREATH.dew.heal * 0.6, 'a dew mends', `${h0} to ${d.p.hp}`);
}
{ // the first lands stay simple
  const { es, run, fell } = field(['spitter', 'grunt'], { level: BREATH.from - 1 });
  fell(es[0]); run(0.6); ok(left(es[1]) === 1, `none below level ${BREATH.from}`);
}
{ // Mabry Reed's quest counts the ones a burst brought down
  const q = QUESTS.fn_burst;
  ok(q && q.twist.kind === 'breath' && BREATHS[q.goal.enemy][0] === 'burst', 'the quest that shows it asks for a monster that bursts');
  const { w, p, es, run, fell } = field(['spitter', 'spitter', 'spitter'], { quests: { fn_burst: { s: 'active', n: 0 } } });
  p.quests.fn_burst = { s: 'active', n: 0 }; es[1].hp = es[2].hp = es[1].maxHp * 0.2;
  fell(es[0]); run(1); void w;
  ok(p.quests.fn_burst.t === 2 && p.quests.fn_burst.n === 7, 'two neighbours count for it: the three of them, and two more for each burst (2.112.0)', JSON.stringify(p.quests.fn_burst));
}
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
