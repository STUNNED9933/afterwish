// (1.95) Field bosses (sim/fieldboss.js; World.fieldStep, fieldKill): a great named enemy on the side map of each
// region with no boss of its own.
//   node test/fieldboss.test.mjs
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { MAPS } from '../src/sim/maps.js';
import { regionOf } from '../src/sim/regions.js';
import { ENEMIES } from '../src/sim/defs.js';
import { AFFIXES } from '../src/sim/endgame.js';
import { FIELD, ELDER, FIELD_BOSSES, FIELD_IDS, fieldOn, fieldOf, elderOf, fieldKind, fieldLevel, fieldBeaten, fieldWait } from '../src/sim/fieldboss.js';
import { regionLog } from '../src/sim/regionlog.js';
import { hasTitle } from '../src/sim/titles.js';
import { ELDER_IDS, eldersBeaten } from '../src/sim/fieldboss.js';
import { REGION_IDS } from '../src/sim/regions.js';
import { rebirthSave } from '../src/sim/rebirth.js';
import { geared } from './balance.mjs';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };
const run = (w, secs = 1 / 60) => { const evs = []; for (let i = 0; i < Math.round(secs * 60); i++) { w.step(CONFIG.TICK); evs.push(...w.events); w.events.length = 0; } return evs; };
const hero = (level, extra = {}, seed = 3) => new World({ seed, mode: 'explore', cls: 'warrior', save: Object.assign(geared('warrior', level, 3), { milestones: [10, 20, 30, 40, 50, 60, 70, 80, 90, 100], job1: true, use: [] }, extra) });

// ---- who they are
const SIDE = FIELD_IDS.filter((id) => !FIELD_BOSSES[id].elder), ELDERS = FIELD_IDS.filter((id) => FIELD_BOSSES[id].elder);
ok(SIDE.join() === 'mossback,whitehowl,glassmother,stormcrown', 'four field bosses');
ok(SIDE.every((id) => { const F = FIELD_BOSSES[id], m = MAPS[F.map]; return m && m.side && !m.danger && regionOf(F.map) === F.region && ENEMIES[F.type] && !ENEMIES[F.type].boss && (!F.affix || AFFIXES[F.affix]) && F.name && F.say.length > 30; }), "each on its region's side map, an ordinary kind of enemy made great, with a name and a line");
ok(SIDE.every((id) => fieldOn(FIELD_BOSSES[id].map) === id && fieldOf(FIELD_BOSSES[id].region) === id) && fieldOn('frost') === null && fieldOf('marches') === null, 'found by map and by region; the regions with a boss of their own have none');
ok(fieldLevel('mossback') === 13 && fieldLevel('whitehowl') === 49 && fieldLevel('glassmother') === 59 && fieldLevel('stormcrown') === 79, "each at the top of its map's levels");
ok(FIELD.hp === 16 && FIELD.kills === 60 && FIELD.rarity === 4, 'sixteen times an ordinary enemy\'s health; back after sixty kills; a sure Mythic piece');

// ---- it is there, at the far end
{
  const w = hero(47), p = w.player;
  run(w);
  ok(!run(w, 3).some((e) => e.type === 'fieldSpawn'), 'not in Haven');
  w.loadMap('tarn', 'frost');
  const evs = run(w, 3), sp = evs.filter((e) => e.type === 'fieldSpawn'), b = w.enemies.find((e) => e.field);
  ok(sp.length === 1 && sp[0].id === 'whitehowl' && b && b.rare === 'The White Howl' && b.named === 'field:whitehowl' && b.type === 'wolf' && b.level === 49, 'on Stillwater Tarn the White Howl is there within two seconds, said once');
  const plain = w.spawnEnemy('wolf', { x: 0, z: 0, level: 49 });
  ok(Math.abs(b.maxHp / plain.maxHp - FIELD.hp) < 0.01 && b.elite.join() === 'frostbound' && b.troveSize === FIELD.scale && !b.def.boss, 'sixteen times a wolf of its level, Frostbound, drawn taller, and not a boss as the game counts bosses');
  plain.dead = true;
  const gate = w.map.portals[0];
  const far = Math.max(...w.map.spawns.map((s) => Math.hypot(s.x - gate.x, s.z - gate.z)));
  ok(Math.abs(Math.hypot(b.x - gate.x, b.z - gate.z) - far) < 2.5 && Math.hypot(b.x - p.x, b.z - p.z) > 30, 'at the camp furthest from the way in, nowhere near the hero');
  ok(!run(w, 6).some((e) => e.type === 'fieldSpawn') && w.enemies.filter((e) => e.field && !e.dead).length === 1, 'one at a time');

  // ---- beaten: its spoils, the log, and the wait
  const bag0 = p.bag.length, sand0 = p.misc.sand || 0;
  for (const e of w.enemies) if (!e.field) e.dead = true;
  p.x = p.px = b.x + 3; p.z = p.pz = b.z; p.invuln = 5;
  w.hitEnemy(b, b.hp * 100, {});
  const down = run(w, 0.2).filter((e) => e.type === 'fieldDown');
  ok(b.dead && down.length === 1 && down[0].first === true && down[0].item.rarity === 4 && down[0].item.tier === 30 /* (gear rework) the tier of its level (49) */ && down[0].wait === 60, 'down: a Mythic piece of its level, said once, the first time');
  ok(fieldBeaten(p, 'whitehowl') && p.fieldKills.whitehowl === 1 && fieldWait(p, 'whitehowl') === 60 && (p.misc.sand || 0) > sand0 && (p.bag.length > bag0 || Object.values(p.equipped).includes(down[0].item)), 'counted for the region log; Recasting Sand; the piece is the hero\'s');
  ok(!run(w, 8).some((e) => e.type === 'fieldSpawn'), 'it does not come straight back');
  // sixty ordinary kills later
  for (let i = 0; i < 59; i++) { const e = w.spawnEnemy('wolf', { x: p.x + 2, z: p.z, level: 45 }); w.hitEnemy(e, e.hp * 100, {}); }
  run(w, 0.1);
  ok(fieldWait(p, 'whitehowl') === 1 && !run(w, 4).some((e) => e.type === 'fieldSpawn'), 'fifty-nine enemies later: not yet');
  { const e = w.spawnEnemy('wolf', { x: p.x + 2, z: p.z, level: 45 }); w.hitEnemy(e, e.hp * 100, {}); }
  p.x = p.px = gate.x * 0.7; p.z = p.pz = gate.z * 0.7; // back near the way in (not on it: that is the portal)
  const back = run(w, 4).filter((e) => e.type === 'fieldSpawn');
  ok(fieldWait(p, 'whitehowl') === 0 && back.length === 1, 'the sixtieth: it is back');
  const b2 = w.enemies.find((e) => e.field && !e.dead);
  w.hitEnemy(b2, b2.hp * 100, {});
  const d2 = run(w, 0.2).find((e) => e.type === 'fieldDown');
  ok(d2 && d2.first === false && p.fieldKills.whitehowl === 2, 'beaten again: its spoils again, not a first');

  // ---- saved, and kept through a rebirth
  const again = new World({ seed: 3, mode: 'explore', cls: 'warrior', save: w.toSave() });
  ok(again.player.fieldKills.whitehowl === 2 && fieldWait(again.player, 'whitehowl') === 60, 'saved and loaded: beaten, and still waiting');
  again.loadMap('tarn', 'frost');
  ok(!run(again, 5).some((e) => e.type === 'fieldSpawn'), 'walking out and in again does not bring it back');
  const next = rebirthSave(Object.assign(w.toSave(), { level: 100 }), () => null);
  ok(next.fieldKills.whitehowl === 2, 'a rebirth keeps who was beaten');
  const junk = new World({ seed: 3, mode: 'explore', cls: 'warrior', save: { v: 2, level: 50, fieldKills: { whitehowl: 2.7, nonsense: 4, mossback: -1 }, fieldWait: { whitehowl: 'x' } } });
  ok(JSON.stringify(junk.player.fieldKills) === '{"whitehowl":2}' && JSON.stringify(junk.player.fieldWait) === '{}', 'a saved record is made safe');
}

// ---- someone who beat it too lately gets its ordinary spoils only
{
  const w = hero(47, { fieldKills: { whitehowl: 1 }, fieldWait: { whitehowl: 30 } }), p = w.player;
  run(w);
  w.loadMap('tarn', 'frost');
  ok(!run(w, 5).some((e) => e.type === 'fieldSpawn'), 'alone, and not owed it: it is not there');
  w.fieldStep = World.prototype.fieldStep;
  // (as on a shared road, where someone else was owed it) it stands, and falls
  p.fieldWait.whitehowl = 0; run(w, 3); p.fieldWait.whitehowl = 30;
  const b = w.enemies.find((e) => e.field && !e.dead);
  const bag0 = p.bag.length;
  w.hitEnemy(b, b.hp * 100, {});
  const evs = run(w, 0.2);
  ok(b && b.dead && !evs.some((e) => e.type === 'fieldDown') && p.fieldKills.whitehowl === 1 && p.fieldWait.whitehowl === 30, 'no field spoils, no count, and the wait is not reset');
}

// ---- its own luck; not in a trial
{
  const a = hero(47, {}, 9), b = hero(47, {}, 9);
  run(a); run(b);
  a.loadMap('tarn', 'frost'); b.loadMap('tarn', 'frost');
  const ea = a.spawnEnemy('wolf', { x: 0, z: 0, level: 49 }); b.spawnEnemy('wolf', { x: 0, z: 0, level: 49 });
  ea.field = 'whitehowl';
  a.fieldKill(ea);
  ok(a.rng() === b.rng(), 'its spoils move no other roll');
  const t = hero(47);
  run(t);
  t.loadMap('tarn', 'frost');
  for (const e of t.enemies) if (e.field) e.dead = true;
  t.trial = { on: true };
  ok(!run(t, 5).some((e) => e.type === 'fieldSpawn'), 'none in a trial');
}

// ---- each can be beaten by a hero of its map's levels in plain Epic gear
for (const [id, level, cls] of [['mossback', 9, 'mage'], ['whitehowl', 46, 'warrior'], ['glassmother', 56, 'archer'], ['stormcrown', 76, 'rogue']]) {
  const F = FIELD_BOSSES[id], from = MAPS[F.map].portals[0].to;
  const w = new World({ seed: 5, mode: 'explore', cls, save: Object.assign(geared(cls, level, 3), { milestones: [10, 20, 30, 40, 50, 60, 70, 80, 90, 100], job1: true }) }), p = w.player;
  run(w);
  w.loadMap(F.map, from);
  run(w, 3);
  const b = w.enemies.find((e) => e.field);
  for (const e of w.enemies) if (!e.field) e.dead = true;
  w.camps.length = 0;
  p.x = p.px = b.x + 3; p.z = p.pz = b.z; p.arriveT = 0; p.invuln = 0;
  let t = 0, r = 7;
  const rnd = () => ((r = (r * 1664525 + 1013904223) >>> 0) / 4294967296);
  while (!b.dead && !p.dead && t < 60 * 240) {
    if (t % 20 === 0) w.command({ type: 'attack', id: b.id });
    if (b.state === 'windup' && b.atk && b.atk.parryable && b.dur - b.t < 0.2 && p.parryT <= 0 && rnd() < 0.4) w.command({ type: 'parry' });
    for (const k of ['q', 'w', 'e', 'r', 'x', 'c']) if (p.cd[k] <= 0 && w.kit[k] && w.abilityUnlocked(k) && rnd() < 0.3) { w.command({ type: 'cast', sure: true, slot: k, x: b.x, z: b.z }); break; }
    if (p.hp < p.stats.maxHp * 0.4 && p.potions > 0 && !(p.potionCd > 0)) w.command({ type: 'potion' });
    w.step(CONFIG.TICK); t++; w.events.length = 0;
  }
  // (2.15.4) Q free for everyone (0.35 s at most): a level 9 Mage in Epic gear took Old Mossback in 9 s; the floor is 8 s now
  ok(b.dead && !p.dead && t / 60 >= 8 && t / 60 <= 180, `${F.name}: a level ${level} ${cls} in Epic gear beats it alone, in between eight seconds and three minutes`, `${(t / 60).toFixed(0)} s, hero ${p.dead ? 'down' : 'up'}`);
}


// ---- (1.97) the elders: one on each danger map
ok(ELDERS.join() === 'heartwood,unquenched,longwatcher,glassvoice,firstcap,drownedcaptain', 'six elders');
ok(ELDERS.every((id) => { const F = FIELD_BOSSES[id], m = MAPS[F.map]; return m && m.danger && regionOf(F.map) === F.region && ENEMIES[F.type] && !ENEMIES[F.type].boss && m.roster[F.type] > 0 && AFFIXES[F.affix] && F.name && F.say && F.hp > 0; }), "each on its region's danger map, a kind that lives there made great, with a name, a line and its own health");
ok(Object.keys(MAPS).filter((id) => MAPS[id].danger).every((id) => fieldOn(id) && FIELD_BOSSES[fieldOn(id)].elder), 'every danger map has one');
ok(ELDERS.every((id) => elderOf(FIELD_BOSSES[id].region) === id && fieldOn(FIELD_BOSSES[id].map) === id) && elderOf('starfall') === null && fieldOf('frostfall') === 'whitehowl' && elderOf('frostfall') === 'longwatcher', 'found by map and by region, apart from the field boss of the same region');
ok(ELDERS.map(fieldLevel).join() === '38,58,68,78,88,98', "each at the top of its map's levels");
ok(ELDER.rarity === 5 && ELDER.reward > FIELD.reward && ELDER.dmg < FIELD.dmg && ELDER.scale > FIELD.scale && ELDER.greater === 1 && ELDERS.every((id) => fieldKind(id).hp === FIELD_BOSSES[id].hp && fieldKind(id).rarity === 5) && fieldKind('mossback') === FIELD, 'an Ancient piece and a Greater Potion; bigger and worth more than a field boss, and each with its own health');
ok(new Set(FIELD_IDS.map((id) => FIELD_BOSSES[id].name)).size === FIELD_IDS.length, 'no two share a name');
{
  const w = hero(66), p = w.player;
  run(w);
  w.loadMap('longnight', 'frost');
  const sp = run(w, 3).filter((e) => e.type === 'fieldSpawn'), b = w.enemies.find((e) => e.field);
  ok(sp.length === 1 && sp[0].id === 'longwatcher' && sp[0].elder === true && b && b.rare === 'The Long Watcher' && b.type === 'wraith' && b.level === 68 && b.elite.join() === 'frostbound', 'on the Long Night the Long Watcher is there, and the page is told it is an elder');
  const plain = w.spawnEnemy('wraith', { x: 0, z: 0, level: 68 });
  ok(Math.abs(b.maxHp / plain.maxHp - FIELD_BOSSES.longwatcher.hp) < 0.01 && b.troveSize === ELDER.scale && !b.def.boss, 'its own multiple of a wraith of its level, drawn taller than a field boss, and not a boss');
  plain.dead = true;
  const greater0 = (p.use.find((u) => u.id === 'elixir') || { n: 0 }).n, sand0 = p.misc.sand || 0;
  for (const e of w.enemies) if (!e.field) e.dead = true;
  p.x = p.px = b.x + 3; p.z = p.pz = b.z; p.invuln = 5;
  w.hitEnemy(b, b.hp * 100, {});
  const down = run(w, 0.2).filter((e) => e.type === 'fieldDown');
  ok(b.dead && down.length === 1 && down[0].elder === true && down[0].first === true && down[0].item.rarity === 5 && down[0].item.tier === 50 /* (gear rework) the tier of its level (68) */ && down[0].wait === ELDER.kills, 'down: an Ancient piece of its level');
  ok((p.use.find((u) => u.id === 'elixir') || { n: 0 }).n === greater0 + 1 && (p.misc.sand || 0) > sand0 && fieldBeaten(p, 'longwatcher') && fieldWait(p, 'longwatcher') === ELDER.kills, 'and a Wishbloom Elixir ((1.100) it was a Greater Health Potion), Sand, and the wait before it comes back');
  ok(regionLog(p, 'frostfall').find((x) => x.id === 'elder').done && !regionLog(p, 'frostfall').find((x) => x.id === 'field').done, "the region's log has its elder line done, and the field boss's line is its own");
  ok(REGION_IDS.filter((r) => regionLog(p, r).some((x) => x.id === 'elder')).length === 6 && !regionLog(p, 'starfall').some((x) => x.id === 'elder'), 'six logs have an elder line; the Starfall, with no danger map, has none');
}

// ---- (1.97) all six: the title Came Back Stronger, said with the last
{
  const w = hero(96, { fieldKills: { heartwood: 1, unquenched: 2, longwatcher: 1, glassvoice: 1, firstcap: 1, mossback: 3 } }), p = w.player;
  run(w);
  ok(eldersBeaten(p) === 5 && !hasTitle(p, 'elders'), 'five of six elders: no title yet (a field boss is not an elder)');
  w.loadMap('drownedstair', 'spire');
  run(w, 3);
  const b = w.enemies.find((e) => e.field);
  for (const e of w.enemies) if (!e.field) e.dead = true;
  p.x = p.px = b.x + 3; p.z = p.pz = b.z; p.invuln = 5;
  w.hitEnemy(b, b.hp * 100, {});
  const d = run(w, 0.2).find((e) => e.type === 'fieldDown');
  ok(d && d.elders === 6 && d.of === 6 && d.title === 'Came Back Stronger' && hasTitle(p, 'elders') && ELDER_IDS.length === 6, 'the Drowned Captain down: six of six, and the title Came Back Stronger');
  const again = new World({ seed: 3, mode: 'explore', cls: 'warrior', save: w.toSave() });
  ok(hasTitle(again.player, 'elders'), 'saved and loaded: still held');
}
{
  const w = hero(66), p = w.player;
  run(w); w.loadMap('longnight', 'frost'); run(w, 3);
  const b = w.enemies.find((e) => e.field);
  for (const e of w.enemies) if (!e.field) e.dead = true;
  p.x = p.px = b.x + 3; p.z = p.pz = b.z; p.invuln = 5;
  w.hitEnemy(b, b.hp * 100, {});
  const d = run(w, 0.2).find((e) => e.type === 'fieldDown');
  ok(d && d.elders === 1 && d.title === undefined && !hasTitle(p, 'elders'), 'the first elder: one of six, no title');
}

console.log(`field bosses: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
