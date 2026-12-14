// (1.85) The land and the clicks on it: houses as solid as their walls (sim/housefoot.js), the land's water known to
// the game so chests keep off it (sim/landwater.js), a click on something solid walking to its nearest free spot and
// a straight way taken when the real shapes allow (World.freeNear, lineFree), and a quest's thief cornered at half health.
//   node test/land.test.mjs
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { buildMap, MAPS } from '../src/sim/maps.js';
import { FOOT, FIT_PAD, houseBuildingIds } from '../src/sim/housefoot.js';
import { landPools, inLandWater, lookOf } from '../src/sim/landwater.js';
import { THIEF } from '../src/sim/surprises.js';
import { NPCS } from '../src/sim/story.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const world = (map, level = 30) => { const w = new World({ seed: 5, mode: 'explore', cls: 'warrior', save: { v: 2, level, tierMax: 5 } }); for (let i = 0; i < 2; i++) w.step(CONFIG.TICK); if (w.map.id !== map) w.goMap(map, w.map.id); for (let i = 0; i < 2; i++) w.step(CONFIG.TICK); w.player.arriveT = 0; return w; };

// ---- houses: solid as their walls
for (const id of ['town', 'sunmere', 'asterfell', 'yard']) {
  if (!MAPS[id]) continue;
  const M = buildMap(id), houses = M.obstacles.filter((o) => o.kind === 'house');
  const known = houses.filter((o) => FOOT[o.building]);
  ok(houses.length > 0 && known.length === houses.length, `${id}: every house knows its building`, `${known.length} of ${houses.length}`);
  let worst = 0;
  for (const o of known) {
    const F = FOOT[o.building], k = Math.min(o.fw / F.s[0], o.fd / F.s[1]);
    worst = Math.max(worst, Math.abs(o.hw * 2 - F.w[0] * k), Math.abs(o.hd * 2 - F.w[1] * k));
  }
  ok(worst < 0.15, `${id}: each house's solid box is its building's walls (within a hand)`, worst.toFixed(2));
  ok(known.every((o) => Math.abs(o.fw - (o.hw0 * 2 + FIT_PAD)) < 1e-9), `${id}: the building is still fitted into its old box`);
}
{
  const M = buildMap('town'), houses = M.obstacles.filter((o) => o.kind === 'house');
  ok(JSON.stringify(houseBuildingIds({ id: 'town' }, houses, NPCS.bram.at)) === JSON.stringify(houses.map((o) => o.building)), 'the picture and the game choose the same buildings');
  const gone = houses.reduce((a, o) => a + (o.hw0 * 2 * o.hd0 * 2 - o.hw * 2 * o.hd * 2), 0);
  ok(gone > 5, 'Haven: square metres of invisible wall gone', gone.toFixed(1));
}

// ---- the land's water: the game knows it; chests keep off it
{
  let maps = 0, wet = 0, chests = 0;
  for (const id of ['fen', 'greenwood', 'hollow', 'frost', 'dunes']) {
    const w = world(id, 99);
    const W = landPools(w.map);
    if (W.pools.length) maps++;
    for (let k = 0; k < 30; k++) { const c = w.addChest(); if (!c) continue; chests++; if (inLandWater(w.map, c.x, c.z)) wet++; }
  }
  ok(maps >= 4 && chests > 60 && wet === 0, 'no chest ever lies in a pond, on ice or over a hole into the stars', `${wet} of ${chests} wet`);
  const fen = buildMap('fen');
  ok(lookOf(fen) === 'swamp' && JSON.stringify(landPools(fen)) === JSON.stringify(landPools(buildMap('fen'))), 'the same water on every machine');
}

// ---- clicks on something solid; straight ways
{
  const w = world('town'), p = w.player, well = w.obstacles.find((o) => o.kind === 'well');
  p.x = p.px = well.x + 0.3; p.z = p.pz = well.z + 3.3; p.moveTarget = null;
  w.command({ type: 'move', x: well.x, z: well.z + 0.4 }); w.runCommands();
  const t = p.moveTarget;
  ok(t && !w.solidAt(t.x, t.z, p.radius) && Math.hypot(t.x - well.x, t.z - well.z) < well.r + p.radius + 0.4 && t.z > well.z, 'a click on the well: the free spot nearest it, on your side', JSON.stringify(t));
  let n = 0; while (p.moveTarget && n++ < 120) w.step(CONFIG.TICK);
  ok(!p.moveTarget && n < 60, 'and you are there at once, not walking round it', `${n} steps`);
  const house = w.obstacles.find((o) => o.kind === 'house');
  // stand by a house's wall and walk along it: straight, no detour
  const c = Math.cos(house.rot), s = Math.sin(house.rot);
  const side = (u, v) => ({ x: house.x + u * c - v * s, z: house.z + u * s + v * c });
  const a = side(-house.hw - 0.2, house.hd + 0.7), b = side(house.hw + 0.2, house.hd + 0.7);
  ok(w.lineFree(a.x, a.z, b.x, b.z, p.radius * 0.85), 'along a house, a hand from its wall, the way is clear');
  p.x = p.px = a.x; p.z = p.pz = a.z; p.moveTarget = null; p.navPath = null;
  w.command({ type: 'move', x: b.x, z: b.z }); w.runCommands();
  let far = 0; n = 0;
  while (p.moveTarget && n++ < 240) { w.step(CONFIG.TICK); const l = Math.abs((p.x - a.x) * (b.z - a.z) - (p.z - a.z) * (b.x - a.x)) / Math.hypot(b.x - a.x, b.z - a.z); far = Math.max(far, l); }
  ok(!p.moveTarget && far < 0.5, 'and the hero walks it straight (no long way round)', `${far.toFixed(2)} m off the line, ${n} steps`);
}

// ---- a quest's thief is cornered at half health
{
  const w = world('greenwood', 12), p = w.player;
  p.autoAttack = false; w.enemies.length = 0;
  const e = w.spawnEnemy('spitter', { x: p.x + 6, z: p.z, level: 12 }); e.x = e.px = p.x + 6; e.z = e.pz = p.z; e.qThief = 'q'; e.rare = 'The Wire-Gut'; e.maxHp = e.hp = 1000;
  for (let i = 0; i < 60; i++) w.step(CONFIG.TICK);
  ok(e.fleeing && e.thiefK > 0.8 && e.thiefK < 1, 'a thief runs, and its time to get away is shown');
  e.hp = e.maxHp * THIEF.corner - 1;
  const evs = [];
  for (let i = 0; i < 240; i++) { w.step(CONFIG.TICK); evs.push(...w.events.map((v) => v.type)); w.events.length = 0; }
  ok(e.cornered && evs.includes('thiefCornered') && evs.includes('windup'), 'half its health gone: cornered, it turns and fights');
  const t = w.spawnEnemy('wishthief', { x: p.x + 5, z: p.z, level: 12 }); t.x = t.px = p.x + 5; t.z = t.pz = p.z; t.hp = t.maxHp * 0.2;
  for (let i = 0; i < 60; i++) w.step(CONFIG.TICK);
  ok(!t.cornered && t.fleeing, 'a Wishthief (it has no blows) keeps running');
}
console.log(`land: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
