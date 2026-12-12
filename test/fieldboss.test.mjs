// (1.95) Field bosses (sim/fieldboss.js; World.fieldStep, fieldKill): a great named enemy on the side map of each
// region with no boss of its own.
//   node test/fieldboss.test.mjs
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { MAPS } from '../src/sim/maps.js';
import { regionOf } from '../src/sim/regions.js';
import { ENEMIES } from '../src/sim/defs.js';
import { AFFIXES } from '../src/sim/endgame.js';
import { FIELD, FIELD_BOSSES, FIELD_IDS, fieldOn, fieldOf, fieldLevel, fieldBeaten, fieldWait } from '../src/sim/fieldboss.js';
import { rebirthSave } from '../src/sim/rebirth.js';
import { geared } from './balance.mjs';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };
const run = (w, secs = 1 / 60) => { const evs = []; for (let i = 0; i < Math.round(secs * 60); i++) { w.step(CONFIG.TICK); evs.push(...w.events); w.events.length = 0; } return evs; };
const hero = (level, extra = {}, seed = 3) => new World({ seed, mode: 'explore', cls: 'warrior', save: Object.assign(geared('warrior', level, 3), { milestones: [10, 20, 30, 40, 50, 60, 70, 80, 90, 100], job1: true, use: [] }, extra) });

// ---- who they are
ok(FIELD_IDS.join() === 'mossback,whitehowl,glassmother,stormcrown', 'four of them');
ok(FIELD_IDS.every((id) => { const F = FIELD_BOSSES[id], m = MAPS[F.map]; return m && m.side && !m.danger && regionOf(F.map) === F.region && ENEMIES[F.type] && !ENEMIES[F.type].boss && (!F.affix || AFFIXES[F.affix]) && F.name && F.say.length > 30; }), "each on its region's side map, an ordinary kind of enemy made great, with a name and a line");
ok(FIELD_IDS.every((id) => fieldOn(FIELD_BOSSES[id].map) === id && fieldOf(FIELD_BOSSES[id].region) === id) && fieldOn('frost') === null && fieldOf('marches') === null, 'found by map and by region; the regions with a boss of their own have none');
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
  ok(Math.abs(Math.hypot(b.x - gate.x, b.z - gate.z) - far) < 0.01 && Math.hypot(b.x - p.x, b.z - p.z) > 30, 'at the camp furthest from the way in, nowhere near the hero');
  ok(!run(w, 6).some((e) => e.type === 'fieldSpawn') && w.enemies.filter((e) => e.field && !e.dead).length === 1, 'one at a time');

  // ---- beaten: its spoils, the log, and the wait
  const bag0 = p.bag.length, sand0 = p.misc.sand || 0;
  for (const e of w.enemies) if (!e.field) e.dead = true;
  p.x = p.px = b.x + 3; p.z = p.pz = b.z; p.invuln = 5;
  w.hitEnemy(b, b.hp * 100, {});
  const down = run(w, 0.2).filter((e) => e.type === 'fieldDown');
  ok(b.dead && down.length === 1 && down[0].first === true && down[0].item.rarity === 4 && down[0].item.ilvl === 49 && down[0].wait === 60, 'down: a Mythic piece of its level, said once, the first time');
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
    for (const k of ['q', 'w', 'e', 'r', 'x', 'c']) if (p.cd[k] <= 0 && w.kit[k] && w.abilityUnlocked(k) && rnd() < 0.3) { w.command({ type: 'cast', slot: k, x: b.x, z: b.z }); break; }
    if (p.hp < p.stats.maxHp * 0.4 && p.potions > 0 && !(p.potionCd > 0)) w.command({ type: 'potion' });
    w.step(CONFIG.TICK); t++; w.events.length = 0;
  }
  ok(b.dead && !p.dead && t / 60 >= 10 && t / 60 <= 180, `${F.name}: a level ${level} ${cls} in Epic gear beats it alone, in between ten seconds and three minutes`, `${(t / 60).toFixed(0)} s, hero ${p.dead ? 'down' : 'up'}`);
}

console.log(`field bosses: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
