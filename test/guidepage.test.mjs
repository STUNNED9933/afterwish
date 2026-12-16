// (2.5.1) The Guide page (ui/guidepage.js): one next step, the next job, where to level, bosses, quests for the level.
import './helpers/legacy-skills.mjs';
import { World } from '../src/sim/world.js';
import { guidePage, QUEST_BAND } from '../src/ui/guidepage.js';
import { MAPS } from '../src/sim/maps.js';
import { QUESTS } from '../src/sim/story.js';
import { geared } from './balance.mjs';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const hero = (lv, extra = {}) => new World({ seed: 3, mode: 'explore', cls: 'archer', save: Object.assign(geared('archer', lv, 3), { spec: lv >= 30 ? 'sharpshooter' : null }, extra) });

{
  const g = guidePage(hero(12));
  ok(g.step && g.step.kind === 'quest' && g.step.main, 'a new hero: the next step is the story', JSON.stringify(g.step));
  ok(g.job.next && g.job.next.at === 30, 'level 12: the next job is the 2nd, at 30');
  ok(g.maps.length && g.maps.every((m) => m.level <= 12), 'where to level: never a map above the hero');
}
{
  const w = hero(118), g = guidePage(w);
  ok(g.job.next && g.job.next.id === 'j5' && g.job.next.at === 200, 'level 118: the 5th Job at 200 is next');
  ok(g.maps.length === 3 && g.maps.every((m) => m.level <= 118 && m.go), 'three places to level, each one Go away (the map, or its town)', JSON.stringify(g.maps));
  ok(g.bosses.length && g.bosses.every((b) => b.level <= 123), 'bosses near the level', JSON.stringify(g.bosses.map((b) => b.name + b.level)));
  ok(g.quests.length <= 5 && g.quests.every((q) => q.level <= 120 && (q.have || q.level >= 118 - QUEST_BAND)), 'at most five quests, all for the level');
  const town = g.maps.find((m) => MAPS[m.go] && MAPS[m.go].safe);
  if (town) { w.command({ type: 'travel', to: town.go }); for (let i = 0; i < 3; i++) w.step(1 / 60); ok(w.map.id === town.go, 'Go: the Waygate takes the hero to the town of a map not walked yet', w.map.id); }
}
{
  const g = guidePage(hero(45, { quests: { road: { s: 'done', n: 1 } } }));
  ok(!g.quests.some((q) => QUESTS[q.id].retired), 'no retired quest is offered');
}
console.log(`guide page: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
