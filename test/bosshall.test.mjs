// (level 200) The Boss Hall (sim/bosshall.js): daily and weekly bosses, their clears and pay; Immortals only from them
// (and the forge); Eternal pieces forged and levelled with Eternal Fragments. node test/bosshall.test.mjs
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import { World, IMMORTAL_GATE } from '../src/sim/world.js';
import { HALL_PRE } from '../src/sim/hallquests.js'; // (2.14.0)
import { CONFIG } from '../src/config.js';
import { BOSS_HALL, BOSS_HALL_IDS, DAILY_IDS, WEEKLY_IDS, DIFFS, PAY, cleanHall, hallWhy } from '../src/sim/bosshall.js';
import { MAPS } from '../src/sim/maps.js';
import { ENEMIES, expToNext } from '../src/sim/defs.js';
import { ETERNAL } from '../src/sim/eternal.js';
import { FRIEND_CMDS } from '../src/net/cmds.js';
import { geared } from './balance.mjs';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };
const run = (w, s) => { const evs = []; for (let i = 0; i < Math.round(s * 60); i++) { w.step(CONFIG.TICK); evs.push(...w.events); w.events.length = 0; } return evs; };

// ---- the table
ok(DAILY_IDS.length === 4 && WEEKLY_IDS.length === 2 && DAILY_IDS.map((id) => BOSS_HALL[id].level).join() === '100,125,150,175', 'four daily bosses (levels 100, 125, 150, 175) and two weekly');
ok(BOSS_HALL_IDS.every((id) => { const B = BOSS_HALL[id], M = MAPS['bh_' + id], E = ENEMIES[B.type]; return M && M.bossOnly && M.boss === B.type && M.level === B.level && E && E.boss && E.attackByName && E.attacks.length >= 8; }), 'each its own room and its own kit');
ok(FRIEND_CMDS.has('bossHall') && FRIEND_CMDS.has('levelEternal'), 'its commands are taken online');
{
  const rec = cleanHall(null);
  ok(hallWhy(rec, 'lantern', 'normal', 89) === 'level' && hallWhy(rec, 'lantern', 'normal', 90) === null && hallWhy(rec, 'lantern', 'hard', 100) === 'normalFirst', 'ten levels under it at most; Hard after Normal');
}

// ---- in, at the difficulty chosen, and paid once
const ROADS = Object.fromEntries(Object.values(HALL_PRE).flatMap((C) => C.quests.map((q) => [q.id, { s: 'done', n: 1 }]))); // (2.14.0) each boss's road walked (test/hallquests.test.mjs)
const hero = (level = 120, extra = {}) => {
  const base = geared('warrior', level, 5);
  const w = new World({ seed: 9, mode: 'explore', cls: 'warrior', save: Object.assign(base, { quests: { ...(base.quests || {}), ...ROADS } }, extra) });
  run(w, 0.1);
  return w;
};
{
  const w = hero();
  const p = w.player;
  w.loadMap('greenwood', 'town');
  let evs = (w.command({ type: 'bossHall', id: 'lantern', diff: 'normal' }), run(w, 0.1));
  ok(w.map.id === 'greenwood' && evs.some((e) => e.type === 'hallRefused' && e.why === 'town'), 'only from a town');
  w.loadMap('town', null);
  w.command({ type: 'bossHall', id: 'lantern', diff: 'normal' }); run(w, 0.5);
  const b = w.enemies.find((e) => e.def.hall === 'lantern');
  ok(w.map.id === 'bh_lantern' && b && b.hallDiff === 'normal', 'in to its room, the boss at Normal', w.map.id);
  const gold = p.gold, frags = (p.misc.fragment || 0), lv = p.level, exp0 = p.exp;
  evs = (w.hitEnemy(b, b.maxHp * 100, { raw: true }), run(w, 0.5));
  const paid = evs.find((e) => e.type === 'hallCleared');
  ok(paid && paid.diff === 'normal' && p.gold >= gold + Math.round(PAY.daily.gold) && p.misc.fragment === frags + PAY.daily.fragments, 'beaten: gold and Immortal Fragments', JSON.stringify(paid));
  ok(paid && paid.exp === Math.round(PAY.daily.exp * expToNext(100)) && (p.level > lv || p.exp > exp0), 'and a fifth of a level\'s EXP at its level');
  ok(p.hall.daily.lantern === 'normal' && p.hall.beaten.lantern.includes('normal'), 'counted: cleared today, and Normal beaten');
  w.loadMap('town', null);
  evs = (w.command({ type: 'bossHall', id: 'lantern', diff: 'hard' }), run(w, 0.1));
  ok(w.map.id === 'town' && evs.some((e) => e.type === 'hallRefused' && e.why === 'cleared'), 'once a day, whatever the difficulty');
  p.hall.day -= 1; // tomorrow
  w.command({ type: 'bossHall', id: 'lantern', diff: 'hard' }); run(w, 0.5);
  const h = w.enemies.find((e) => e.def.hall === 'lantern');
  ok(w.map.id === 'bh_lantern' && h && h.hallDiff === 'hard' && Math.abs(h.maxHp / b.maxHp - DIFFS.hard.hp) < 0.01, 'the next day, Hard: much more health', `${w.map.id} ${h && h.hallDiff} ${h && h.maxHp / b.maxHp} ${h && h.dead}`);
  const again = new World({ seed: 1, mode: 'explore', cls: 'warrior', save: JSON.parse(JSON.stringify(w.toSave())) });
  ok(again.player.hall.beaten.lantern.includes('normal'), 'kept in the save');
}
{
  // (skills rework) thirty minutes for a fight: shown running down, and out of time back to town, the boss whole again
  const { BOSS_TIME } = await import('../src/sim/bosshall.js');
  const w = hero(), p = w.player;
  w.loadMap('town', null);
  w.command({ type: 'bossHall', id: 'grindstone', diff: 'normal' }); run(w, 0.5);
  const b = w.enemies.find((e) => e.def.hall === 'grindstone'), full = b && b.maxHp;
  ok(BOSS_TIME === 1800 && p.hallRun && Math.abs(p.hallRun.until - w.time - BOSS_TIME) < 1, 'a Boss Hall fight has thirty minutes', `${p.hallRun && p.hallRun.until - w.time}`);
  w.hitEnemy(b, full * 0.4, { raw: true });
  w.time = p.hallRun.until - 0.05;
  let evs = run(w, 0.2);
  ok(evs.some((e) => e.type === 'hallTimeUp') && w.map.id === 'town' && !p.hallRun, 'out of time: back in the town you came from', w.map.id);
  ok(!(p.hall.daily && p.hall.daily.grindstone), 'and it is not a clear: it can be tried again');
  w.command({ type: 'bossHall', id: 'grindstone', diff: 'normal' }); run(w, 0.5);
  const b2 = w.enemies.find((e) => e.def.hall === 'grindstone' && !e.dead);
  ok(w.map.id === 'bh_grindstone' && b2 && b2.hp === b2.maxHp && Math.abs(b2.maxHp - full) < 1, 'the next try: the boss whole, at the difficulty chosen', `${b2 && b2.hp} ${b2 && b2.maxHp} ${full}`);
}
{
  // a weekly boss: Eternal Fragments
  const w = hero(165);
  const p = w.player;
  w.loadMap('town', null);
  w.command({ type: 'bossHall', id: 'vaelmor', diff: 'normal' }); run(w, 0.5);
  const b = w.enemies.find((e) => e.def.hall === 'vaelmor');
  const ef = p.misc.eternalFragment || 0;
  w.hitEnemy(b, b.maxHp * 100, { raw: true }); run(w, 0.5);
  ok(p.misc.eternalFragment === ef + PAY.weekly.eternal.normal && p.hall.weekly.vaelmor === 'normal', 'a weekly boss: Eternal Fragments, once a week');
}

// ---- Immortals only from the daily bosses
{
  const w = hero(100);
  const p = w.player;
  ok(!IMMORTAL_GATE.open, 'the gate is shut in play');
  w.command({ type: 'openCache', tier: 'warden' }); w.runCommands();
  let imm = 0;
  for (let i = 0; i < 40; i++) { w.loadMap('cradle', null); const e = w.enemies.find((x) => x.type === 'boss3'); if (e) { w.killEnemy(e, 'test'); run(w, 0.05); } }
  imm = w.loot.filter((l) => l.item && l.item.rarity === 6).length + p.bag.filter((it) => it.rarity === 6).length;
  ok(imm === 0, 'forty Unmade falls, and not one Immortal');
  const f0 = p.misc.fragment || 0;
  w.giveMisc('fragment', 5);
  ok((p.misc.fragment || 0) === f0, 'no Immortal Fragments from anywhere else either');
  // (2.56.0) Ko Ko: "crafting immortal also makes no sense now that the rarity is only the stats": a boss's piece is traded with Crake, in Haven
  p.misc.fragment = 250; const had = p.bag.length;
  w.command({ type: 'craftImmortal', slot: 'ring' }); w.runCommands();
  ok(p.misc.fragment === 250 && p.bag.length === had, 'and none is forged from fragments any more');
}

// ---- Eternal pieces from Eternal Fragments
{
  const w = hero(150);
  const p = w.player;
  p.misc.eternalFragment = ETERNAL.forgeFrags - 1;
  w.command({ type: 'forgeEternal', slot: 'helm' }); w.runCommands();
  ok(!w.eternalAt('helm'), 'short of fragments, nothing is forged');
  p.misc.eternalFragment = ETERNAL.forgeFrags + 50; p.gold = 1e9;
  w.command({ type: 'forgeEternal', slot: 'helm' }); w.runCommands();
  const it = w.eternalAt('helm');
  ok(it && it.level === 1 && p.misc.eternalFragment === 50, 'forged from twenty fragments');
  const c = ETERNAL.levelCost(1);
  w.command({ type: 'levelEternal', slot: 'helm' }); w.runCommands();
  ok(it.level === 2 && p.misc.eternalFragment === 50 - c.frags && p.gold === 1e9 - c.gold, 'a level for fragments and gold');
  let total = 0; for (let l = 1; l < ETERNAL.maxLevel; l++) total += ETERNAL.levelCost(l).frags;
  ok(total > 80 && total < 130, 'about a hundred fragments to level 30', total);
  w.command({ type: 'feedEternal', slot: 'helm', essence: 5 }); w.runCommands();
  ok(it.level === 2, 'nothing is fed to it any more');
}
{ // (level 200) the room's door goes back to the town the hero came in from
  const w = new World({ seed: 9, mode: 'explore', save: Object.assign(geared('warrior', 130, 5), { quests: ROADS }) }); // (2.14.0) its road walked
  const p = w.player;
  const town = Object.keys(MAPS).find((id) => MAPS[id].safe && id !== 'town' && MAPS[id].waygate !== false && !MAPS[id].lacuna) || 'town';
  w.loadMap(town, null); for (let i = 0; i < 3; i++) w.step(CONFIG.TICK);
  w.command({ type: 'bossHall', id: 'lantern', diff: 'normal' }); for (let i = 0; i < 3; i++) w.step(CONFIG.TICK);
  const inRoom = w.map.id === 'bh_lantern';
  ok(inRoom && w.homeOf('town') === town, 'out of a Boss Hall room, the door leads back to the town the hero came from', `${w.map.id} ${town} ${w.homeOf('town')}`);
}

console.log(`bosshall: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
