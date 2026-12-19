// (2.14.0) The roads to the Boss Hall's bosses (src/sim/hallquests.js): three quests before each boss's first fight, as
// MapleStory's Zakum has its pre-quest. Ko Ko: "pre boss fights also have no built up quests for players to care about".
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { HALL_PRE, hallPreLast } from '../src/sim/hallquests.js';
import { BOSS_HALL, BOSS_HALL_IDS } from '../src/sim/bosshall.js';
import { QUESTS, NPCS, SIGNS, questCat } from '../src/sim/story.js';
import { MAPS, buildMap } from '../src/sim/maps.js';
import { ENEMIES } from '../src/sim/defs.js';
import { geared } from './balance.mjs';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const run = (w, sec) => { const out = []; for (let i = 0; i < sec * 60; i++) { w.step(CONFIG.TICK); out.push(...w.events); } return out; };

// ---- every boss has a road, and every road holds together
ok(BOSS_HALL_IDS.every((id) => HALL_PRE[id] && HALL_PRE[id].quests.length === 3), 'every Boss Hall boss has a road of three quests');
for (const id of BOSS_HALL_IDS) {
  const C = HALL_PRE[id], B = BOSS_HALL[id];
  const qs = C.quests.map((q) => QUESTS[q.id]);
  ok(qs.every(Boolean) && qs.every((q) => q.giver === C.giver && questCat(q) === 'feature' && q.hallPre === id), `${id}: its quests are in the story, given by ${C.giver}, as New Content`);
  ok(NPCS[C.giver] && MAPS[NPCS[C.giver].map] && MAPS[NPCS[C.giver].map].name === C.town, `${id}: ${C.giver} lives in ${C.town}`);
  ok(qs[1].after === qs[0].id && qs[2].after === qs[1].id && hallPreLast(id) === qs[2].id, `${id}: one after another`);
  ok(qs.every((q) => q.level <= B.level && q.level >= B.level - 10), `${id}: each at most ten levels under the boss, none over it`, qs.map((q) => q.level).join(' '));
  ok(qs[0].goal.sign && SIGNS[qs[0].goal.sign] && buildMap(SIGNS[qs[0].goal.sign].map).obstacles.some((o) => o.kind === 'sign' && o.id === qs[0].goal.sign), `${id}: the first is a sign to read, and it stands on its map`);
  for (const q of qs.slice(1)) {
    const g = q.goal;
    ok(ENEMIES[g.enemy] && MAPS[g.map] && MAPS[g.map].roster && MAPS[g.map].roster[g.enemy] && Math.abs(MAPS[g.map].level - q.level) <= 12 && q.twist, `${q.id}: ${g.kill} ${g.enemy} live on ${g.map}, near its level, with a twist`);
    if (q.twist.kind === 'parry') ok(ENEMIES[g.enemy].attacks.some((a) => a.parryable), `${q.id}: the ${g.enemy} has a blow that can be parried`);
  }
  ok(qs[2].twist.kind === 'leader' && qs[2].twist.name, `${id}: the last ends with its herald`);
}
// a sign on the map's middle stands where a hero can stand (and not on another sign)
for (const C of Object.values(HALL_PRE)) {
  const m = buildMap(C.sign.map), s = m.obstacles.find((o) => o.id === C.sign.id);
  const others = m.obstacles.filter((o) => o !== s && o.shape === 'circle' && Math.hypot(o.x - s.x, o.z - s.z) < o.r + s.r + 0.6 && o.kind !== 'tree');
  ok(Math.hypot(s.x, s.z) < m.radius - 4 && others.length === 0, `${C.sign.id}: on ${C.sign.map}, clear of everything else`, others.map((o) => o.kind).join(' '));
}

// ---- the gate: refused before the road, open after it, and open to anyone who has beaten the boss before
const hero = (level, extra = {}) => new World({ seed: 9, mode: 'explore', cls: 'warrior', save: Object.assign(geared('warrior', level, 5), extra) });
{
  const w = hero(110);
  w.loadMap('town', null); run(w, 0.1);
  let evs = (w.command({ type: 'bossHall', id: 'lantern', diff: 'normal' }), run(w, 0.2));
  ok(w.map.id === 'town' && evs.some((e) => e.type === 'hallRefused' && e.why === 'prequest' && e.quest === 'hp_lantern1'), 'before its road: refused, and pointed at the first quest');
  for (const q of HALL_PRE.lantern.quests) w.player.quests[q.id] = { s: 'done', n: 1 };
  w.command({ type: 'bossHall', id: 'lantern', diff: 'normal' }); run(w, 0.3);
  ok(w.map.id === 'bh_lantern', 'its road walked: in', w.map.id);
}
{
  const w = hero(110, { hall: { day: 0, week: 0, daily: {}, weekly: {}, beaten: { lantern: ['normal'] } } });
  w.loadMap('town', null); run(w, 0.1);
  w.command({ type: 'bossHall', id: 'lantern', diff: 'normal' }); run(w, 0.3);
  ok(w.map.id === 'bh_lantern', 'a hero who beat it before this release: open, no road asked');
}
{
  const w = hero(110, { bossKills: { bh_lantern: 2 } });
  ok(w.hallPreOpen('lantern') && !w.hallPreOpen('grindstone'), 'a boss already beaten is open; the others still have their roads');
}

// ---- walking the Lantern's road, as a player does
{
  const w = hero(100), p = w.player;
  ok(w.questOpen('hp_lantern1') && !w.questOpen('hp_lantern2'), 'at level 100 the first is on offer, the second not yet');
  w.command({ type: 'acceptQuest', id: 'hp_lantern1' }); run(w, 0.1);
  w.loadMap('tidewrack', 'brinemark'); run(w, 0.2);
  w.command({ type: 'readSign', id: 'hp_lantern_s' }); run(w, 0.2);
  ok(w.questState('hp_lantern1') === 'ready', 'reading the lamp-glass finishes the first', w.questState('hp_lantern1'));
  w.command({ type: 'claimQuest', id: 'hp_lantern1' }); run(w, 0.1);
  ok(w.questState('hp_lantern1') === 'done' && w.questOpen('hp_lantern2'), 'handed in: the second is on offer');
}

console.log(`hall roads: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
