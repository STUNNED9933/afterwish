// (2.15.2) The kill streak and its EXP orbs (MapleStory's combo orbs): every 50th kill in a streak drops an orb by the
// one that fell, richer as the streak climbs; walking over it pays, it fades if left, and a lapse starts the count again.
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const C = CONFIG.COMBO;
const setup = () => {
  const w = new World({ seed: 4, mode: 'explore', cls: 'warrior', save: { v: 2, level: 12 } });
  w.loadMap('fen', 'town'); w.step(CONFIG.TICK);
  const live = w.enemies.filter((e) => !e.dead && !e.def.boss && !e.elite && !e.rare);
  for (const e of live) e.atkCd = 99;
  return { w, p: w.player, live };
};
const expOf = (w) => w.player.exp + w.player.level * 1e9;
const far = (w, e) => { w.player.x = e.x + 30; w.player.z = e.z; };
{
  const { w, p, live } = setup();
  w.hitEnemy(live[0], 1e9, { source: 'q' });
  ok(p.comboN === 1, 'a kill starts the streak');
  p.comboN = C.every - 2; p.comboT = w.time;
  far(w, live[1]); w.events.length = 0;
  w.hitEnemy(live[1], 1e9, { source: 'q' });
  ok(!w.orbs.length, `the ${C.every - 1}th drops nothing`);
  far(w, live[2]); w.events.length = 0;
  w.hitEnemy(live[2], 1e9, { source: 'q' });
  const drop = w.events.find((ev) => ev.type === 'orbDrop');
  ok(w.orbs.length === 1 && drop && drop.tier === 'blue' && drop.n === C.every, `the ${C.every}th drops a blue orb by it`, JSON.stringify(drop));
  ok(w.events.some((ev) => ev.type === 'combo' && ev.n === C.every), 'and the count is told');
  w.step(CONFIG.TICK);
  ok(w.orbs.length === 1, 'the orb waits while the hero is away');
  const e0 = expOf(w), orb = w.orbs[0];
  p.x = orb.x + 0.5; p.z = orb.z; w.events.length = 0;
  w.step(CONFIG.TICK);
  const got = w.events.find((ev) => ev.type === 'orbGot');
  ok(!w.orbs.length && got && expOf(w) - e0 >= orb.exp * 0.99, 'walking over it pays its EXP', `${expOf(w) - e0} vs ${orb.exp}`);
}
{
  const { w, p, live } = setup();
  p.comboN = 799; p.comboT = w.time; far(w, live[0]);
  w.hitEnemy(live[0], 1e9, { source: 'q' });
  const blueish = w.events.find((ev) => ev.type === 'orbDrop');
  ok(blueish && blueish.tier === 'red', 'at 800 the orb is red');
  p.comboN = 1999; p.comboT = w.time; far(w, live[1]); w.events.length = 0;
  w.hitEnemy(live[1], 1e9, { source: 'q' });
  const gold = w.events.find((ev) => ev.type === 'orbDrop');
  ok(gold && gold.tier === 'gold' && w.orbs[1].exp > w.orbs[0].exp, 'at 2000 gold, and worth more', JSON.stringify(w.orbs.map((o) => [o.tier, o.exp])));
  w.events.length = 0;
  for (let i = 0; i < Math.ceil((C.lasts + 0.5) * 60); i++) { far(w, live[0]); w.step(CONFIG.TICK); }
  ok(!w.orbs.length && w.events.some((ev) => ev.type === 'orbGone'), `left ${C.lasts} s, the orbs fade`);
}
{
  const { w, p, live } = setup();
  w.hitEnemy(live[0], 1e9, { source: 'q' });
  p.comboN = C.every - 1;
  p.comboT = w.time - C.window - 0.5;
  far(w, live[1]);
  w.hitEnemy(live[1], 1e9, { source: 'q' });
  ok(p.comboN === 1 && !w.orbs.length, `a kill more than ${C.window} s after the last starts the streak again`);
}
{
  const { w, p, live } = setup();
  p.comboN = C.every - 1; p.comboT = w.time; far(w, live[0]);
  w.hitEnemy(live[0], 1e9, { source: 'q' });
  ok(w.orbs.length === 1, 'an orb is down');
  w.loadMap('fen', 'town');
  ok(!w.orbs.length, 'a new map leaves the last map\'s orbs behind');
}
console.log(`combo: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
