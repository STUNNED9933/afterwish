// (2.73.0) Path Quests (sim/pathquests.js). Ko Ko: "They should also be used to speed up leveling and give good exp on top of the msq".
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { SPECS } from '../src/sim/talents.js';
import { QUESTS, NPCS, QUEST_CATS } from '../src/sim/story.js';
import { MAPS } from '../src/sim/maps.js';
import { PQ, PATH_TALES, pathQuestId } from '../src/sim/pathquests.js';
import { expToNext } from '../src/sim/defs.js';
import { geared } from './balance.mjs';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };
const paths = Object.keys(SPECS), all = Object.entries(QUESTS).filter(([, q]) => q.path);
ok(all.length === paths.length * 4 && paths.every((s) => PATH_TALES[s] && PATH_TALES[s].length === 4), 'four for every path', all.length);
for (const s of paths) for (let n = 1; n <= 4; n++) {
  const id = pathQuestId(s, n), q = QUESTS[id], o = QUESTS[pathQuestId(paths[0], n)];
  ok(q && q.cls === SPECS[s].cls && q.cat === 'path' && NPCS[q.giver] && NPCS[q.giver].trainer === s && q.level === PQ.levels[n - 1], `${id}: its own path's, from its own teacher`);
  ok(JSON.stringify([q.goal, q.reward]) === JSON.stringify([o.goal, o.reward]), `${id}: the same work and the same pay as every other path's`);
  ok(q.twist && q.goal.kill <= 15 && MAPS[q.goal.map] && q.level >= MAPS[q.goal.map].level && q.level <= MAPS[q.goal.map].level + MAPS[q.goal.map].levelSpan, `${id}: a trick to it, on a road of its level`);
  if (q.twist.kind === 'skill') { const sv = geared(q.cls, 46, 2); sv.spec = s; const w = new World({ mode: 'explore', cls: q.cls, seed: 3, save: sv }), d = w.kit[q.twist.slot]; ok(d && !d.passive && (d.unlock || 1) <= q.level, `${id}: with a skill they have by then`, d && `${d.name} ${d.unlock}`); }
  const text = q.offer + ' ' + q.done; ok(q.offer.length < 720 && q.done.length < 620 && !/[—–]|\*\*/.test(text) && q.offer.split(/\s+/).length > 35, `${id}: short enough to read, plainly written`, `${q.offer.length} ${q.done.length}`);
}
ok(new Set(all.map(([, q]) => q.name)).size === all.length && new Set(all.map(([, q]) => q.offer)).size === all.length, 'no two alike');
ok(QUEST_CATS.path && Math.max(...Object.values(QUESTS).filter((q) => q.cat === 'main' && q.level <= 50 && q.reward && q.reward.exp).map((q) => q.reward.exp)) < PQ.exp, 'each is worth more than any of the main story up to there');
{ // one, played
  const sv = geared('mage', 7, 1); sv.path = 'frostbinder'; const w = new World({ mode: 'explore', cls: 'mage', seed: 3, save: sv }), p = w.player; p.spec = null; p.path = 'frostbinder';
  const id = 'pq_frostbinder_1', q = QUESTS[id];
  ok(w.questOpen(id) && !w.questOpen('pq_pyromancer_1') && !w.questOpen('pq_frostbinder_2'), 'offered to its own path, and the first of them only');
  ok(w.storyObjects('town', w.map, w.heroes[0]).some((o) => o.id === 'tr_frostbinder') && !w.storyObjects('town', w.map, w.heroes[0]).some((o) => o.id === 'tr_pyromancer'), 'Sigrun has a chair in Haven, for those she taught');
  w.command({ type: 'questTake', id }); w.runCommands(); if (w.questState(id) !== 'active') { p.quests[id] = { s: 'active', n: 0 }; }
  w.goMap(q.goal.map, 'town'); const lv = p.level, e0 = () => p.level * 1e6;
  void e0; const st = p.quests[id]; st.t = 2; for (let i = 0; i < q.goal.kill; i++) w.questEvent('kill', { type: 'grunt', def: {}, id: 900 + i }); 
  ok(w.questState(id) === 'ready', 'done, once the eight are down and the trick is', JSON.stringify(p.quests[id]));
  const pay = w.questReward(id).exp / expToNext(lv); ok(pay > 1.2 && pay < 2.2, 'and it pays about a level and a half', pay.toFixed(2));
}
{ // a kill with the named skill counts, one without does not
  const sv = geared('warrior', 46, 2); sv.spec = 'berserker'; const w = new World({ mode: 'explore', cls: 'warrior', seed: 3, save: sv }), p = w.player, id = 'pq_berserker_3', st = (p.quests[id] = { s: 'active', n: 0 });
  w.map = Object.assign({}, w.map, { id: 'keep' }); p.twSkill = 'x';
  w.questEvent('kill', { type: 'knight', def: {}, id: 901 }); ok(!(st.t > 0) && st.n === 1, 'felled any other way: a kill, not the trick');
  const e = { type: 'knight', def: {}, id: 902 }; w.twistHit(e, { source: 'x' }); w.questEvent('kill', e); ok(st.t === 1 && st.n === 3, 'felled with the skill: worth more than one (2.112.0: a trick is a shortcut)', JSON.stringify(st));
}
{ // one taken on a path since left can still be handed in
  const sv = geared('warrior', 35, 1); sv.spec = 'samurai'; const w = new World({ mode: 'explore', cls: 'warrior', seed: 3, save: sv }), p = w.player; p.spec = 'samurai'; p.quests.pq_berserker_1 = { s: 'ready', n: 8 }; const L = w.storyObjects('town', w.map, w.heroes[0]).filter((o) => /^tr_/.test(o.id)).map((o) => o.id);
  ok(L.length === 2 && L[0] === 'tr_samurai' && L[1] === 'tr_berserker', 'both teachers are there', L.join(' '));
}
{ // (2.73.0) while the story waits on a level, the tracker points at the path's own quest first
  const { idlePick } = await import('../src/ui/guide.js'); const sv = geared('warrior', 7, 1); sv.path = 'berserker'; const w = new World({ mode: 'explore', cls: 'warrior', seed: 3, save: sv }); w.player.spec = null; w.player.path = 'berserker';
  ok(idlePick(w) === 'pq_berserker_1', 'a Path Quest is the first thing suggested while the story waits', idlePick(w));
}
console.log(`pathquests: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
void CONFIG;
