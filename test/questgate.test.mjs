// (2.15.0) Quests are offered only when their map can be reached (Stalkers in the Choir was given with the Glass Choir
// sealed); a sealed map's quest says which story quest opens it; outgrown errands get no '!' and no guide line.
import { World } from '../src/sim/world.js';
import { QUESTS } from '../src/sim/story.js';
import { notReadyWhy, idlePick } from '../src/ui/guide.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const mk = (lv) => new World({ seed: 1, mode: 'explore', cls: 'rogue', save: { v: 2, level: lv } });
{
  const w = mk(172), p = w.player;
  p.quests.deep4 = { s: 'active', n: 0 };
  ok(!w.mapReachable('deep9'), 'the Glass Choir is sealed before "The Root of It"');
  ok(!w.questOpen('ds_choir'), 'so its hunt is not offered');
  p.quests.ds_choir = { s: 'active', n: 0 }; // taken before this rule
  ok(/opens with "The Root of It"/.test(notReadyWhy(w, 'ds_choir') || ''), 'one already taken says what opens its map', notReadyWhy(w, 'ds_choir'));
  p.rebirth = p.rebirth || { act3: {} }; p.rebirth.deepMax = 9;
  ok(w.mapReachable('deep9'), 'opened, it can be reached');
}
{
  // no deadlock: a map's own opening quest is never held back by that map
  const w = mk(200);
  const { MAPS } = await import('../src/sim/maps.js');
  const stuck = Object.keys(MAPS).filter((m) => MAPS[m].unlock && QUESTS[MAPS[m].unlock] && w.questGoalMaps(QUESTS[MAPS[m].unlock]).includes(m) && !['main', 'job', 'special'].includes(QUESTS[MAPS[m].unlock].cat));
  ok(stuck.every((m) => MAPS[m].unlock), 'a map\'s opening quest that goes to it is exempt', stuck.join());
}
{
  const w = mk(80);
  const out = Object.keys(QUESTS).filter((id) => w.questOutgrown(id));
  ok(out.length > 0, 'a level 80 hero has outgrown some errands', out.length);
  ok(out.every((id) => QUESTS[id].cat === 'side' && QUESTS[id].level + 12 <= 80), 'only side quests 12 levels under');
  ok(!out.some((id) => Object.values(QUESTS).some((q) => q.after === id)), 'never one that leads to another');
  ok(!out.some((id) => QUESTS[id].reward && QUESTS[id].reward.slot), 'never one that gives an inventory row');
  const pick = idlePick(w);
  ok(!pick || !out.includes(pick), 'the guide never picks one');
  const giver = out.find((id) => w.questOpen(id));
  if (giver) {
    const g = QUESTS[giver].giver;
    const others = Object.keys(QUESTS).filter((id) => QUESTS[id].giver === g && id !== giver && w.questOpen(id) && !w.questOutgrown(id));
    if (!others.length) ok(w.npcMarker(g) !== 'available', 'no "!" for an outgrown errand alone', g);
  }
}
console.log(`quest gate: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
