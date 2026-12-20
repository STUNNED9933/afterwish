// (2.14.6) Multi Kill (MapleStory's): three or more felled within a moment pay a bonus on each past the second.
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const M = CONFIG.MULTI_KILL;
const setup = () => {
  const w = new World({ seed: 4, mode: 'explore', cls: 'warrior', save: { v: 2, level: 12 } });
  w.loadMap('fen', 'town'); w.step(CONFIG.TICK);
  const live = w.enemies.filter((e) => !e.dead && !e.def.boss && !e.elite && !e.rare);
  for (const e of live) e.atkCd = 99;
  return { w, p: w.player, live };
};
const expOf = (w) => w.player.exp + w.player.level * 1e9;
{
  const { w, p, live } = setup();
  const [a, b, c, d] = live;
  const events = [];
  const e0 = expOf(w);
  for (const e of [a, b]) w.hitEnemy(e, 1e9, { source: 'q' });
  const two = expOf(w) - e0;
  for (const e of [c, d]) w.hitEnemy(e, 1e9, { source: 'q' });
  for (const ev of w.events) if (ev.type === 'multiKill') events.push(ev);
  ok(events.length === 2 && events[0].n === 3 && events[1].n === 4 && events[1].exp > events[0].exp, 'the third and fourth in one sweep are a Multi Kill, x3 then x4', JSON.stringify(events.map((e) => [e.n, e.exp])));
  ok(two > 0 && expOf(w) - e0 > two * 2, 'and pay more than four alone would', `${two} for two, ${expOf(w) - e0} for four`);
}
{
  const { w, live } = setup();
  w.hitEnemy(live[0], 1e9, { source: 'q' }); w.hitEnemy(live[1], 1e9, { source: 'q' });
  for (let i = 0; i < Math.ceil((M.window + 0.1) * 60); i++) w.step(CONFIG.TICK);
  w.events.length = 0;
  w.hitEnemy(live[2], 1e9, { source: 'q' });
  ok(!w.events.some((ev) => ev.type === 'multiKill'), `a kill more than ${M.window} s after the last starts the count again`);
}
console.log(`multi kill: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
