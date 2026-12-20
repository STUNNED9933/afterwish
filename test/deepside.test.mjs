// (2.14.2) The Deep's and the Sky Road's side quests (src/sim/deepside.js): Haven's people each want something from the
// bottom of the mountain. A hunt with a twist and a piece of writing a Depth, opening as the main story gets there.
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { DEEP_SIDE, DEEP_SIGNS } from '../src/sim/deepside.js';
import { QUESTS, NPCS, SIGNS, questCat } from '../src/sim/story.js';
import { MAPS, buildMap } from '../src/sim/maps.js';
import { ENEMIES } from '../src/sim/defs.js';
import { geared } from './balance.mjs';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const run = (w, sec) => { for (let i = 0; i < sec * 60; i++) w.step(CONFIG.TICK); };

const ids = Object.keys(DEEP_SIDE);
ok(ids.length === 12, 'twelve quests from 158 to 185', ids.length);
for (const id of ids) {
  const q = QUESTS[id];
  ok(q && NPCS[q.giver] && !NPCS[q.giver].map && !NPCS[q.giver].onlyAfter /* (always in Haven: Tomas comes home once) */ && QUESTS[q.after] && questCat(q) === 'side' && q.offer.length > 120 && q.done.length > 60, `${id}: from ${q && q.giver} in Haven, after ${q && q.after}, a side quest, written out`);
  const g = q.goal;
  if (g.kill) {
    ok(ENEMIES[g.enemy] && !ENEMIES[g.enemy].boss && MAPS[g.map].roster[g.enemy] && Math.abs(MAPS[g.map].level - q.level) <= 12 && q.twist, `${id}: ${g.kill} ${g.enemy} on ${g.map}, near its level, with a twist`);
    if (q.twist.kind === 'parry') ok(ENEMIES[g.enemy].attacks.some((a) => a.parryable), `${id}: a ${g.enemy} has a blow to parry`);
  } else {
    const S = SIGNS[g.sign], m = S && buildMap(S.map), o = m && m.obstacles.find((x) => x.id === g.sign);
    const crowd = o && m.obstacles.filter((x) => x !== o && x.shape === 'circle' && x.kind !== 'tree' && Math.hypot(x.x - o.x, x.z - o.z) < x.r + o.r + 0.6);
    ok(o && Math.hypot(o.x, o.z) < m.radius - 4 && crowd.length === 0, `${id}: its writing stands on ${S && S.map}, clear of everything else`, crowd && crowd.map((x) => x.kind).join(' '));
  }
}
ok(Object.keys(DEEP_SIGNS).every((id) => SIGNS[id] && SIGNS[id].text.length > 60), 'every piece of writing is in the story');

// opens with the main story, not before
{
  const w = new World({ seed: 5, mode: 'explore', cls: 'rogue', save: geared('rogue', 170, 5) });
  const p = w.player;
  p.quests.deep3 = { s: 'active', n: 0 };
  ok(!w.questOpen('ds_roots'), 'the Undergrowth\'s hunt waits until the Drowned Court is done');
  p.quests.deep3 = { s: 'done', n: 1 };
  ok(!w.questOpen('ds_roots'), '(2.15.0) ...and while the Undergrowth is still sealed, not then either');
  p.rebirth = p.rebirth || { act3: {} }; p.rebirth.deepMax = 8; // (2.15.0) what finishing "The First City" does (claimQuest): the Depth opens
  ok(w.questOpen('ds_roots') && w.questOpen('ds_roots_read'), '...and opens after it');
  w.command({ type: 'acceptQuest', id: 'ds_roots_read' }); run(w, 0.1);
  w.command({ type: 'readSign', id: 'ds_roots_s' }); run(w, 0.1);
  ok(w.questState('ds_roots_read') === 'ready', 'reading the bottle finishes it', w.questState('ds_roots_read'));
}
console.log(`deep side: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
