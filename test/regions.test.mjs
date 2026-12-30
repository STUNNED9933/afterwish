// (1.88) The world as a web: regions (sim/regions.js), their side and danger maps (sim/maps.js WEB), the ways between
// them, and the steadier climb (defs.js LEVEL_PACE, LEVEL_BAND).
//   node test/regions.test.mjs
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import './helpers/waygate.mjs'; // (1.92) these checks travel to fields by the Waygate, as they were written
import { MAPS, buildMap, sharedRoad } from '../src/sim/maps.js';
import { REGIONS, REGION_IDS as ALL_REGION_IDS, regionOf, mapKind, mapLevels, regionBand, regionLinks, regionRoads } from '../src/sim/regions.js';
import { SIGNS } from '../src/sim/story.js';
import { ENEMIES, expToNext, levelPace, levelBandMult, LEVEL_BAND, LEVEL_PACE_188 } from '../src/sim/defs.js';
import { lookOf, BIOMES } from '../src/render/biomes.js';
import { GROUND, THEME_MOOD, MOODS } from '../src/render/environment.js';
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
// (level 200) these are the mountain road's seven; the Far Lands have their own test (farlands.test.mjs)
const REGION_IDS = ALL_REGION_IDS.filter((r) => !REGIONS[r].far);
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };

const web = Object.keys(MAPS).filter((id) => MAPS[id].side || MAPS[id].danger);
const sides = web.filter((id) => MAPS[id].side), dangers = web.filter((id) => MAPS[id].danger);
ok(sides.length === 7 && dangers.length === 6, 'seven side maps and six danger maps', `${sides.length} / ${dangers.length}`);

// regions hold the whole road to 100, each map once
const road = Object.keys(MAPS).filter((id) => { const m = MAPS[id]; return !m.hall /* (level 200) the Boss Hall's rooms: from any town */ && !m.gauntlet /* (2.16.0) the Echo Gauntlet: from Haven's Ring */ && !m.deep && !m.lacuna && !m.caelum && !m.wishkeep && !m.verge && !m.tutorial && !Object.values(MAPS).some((p) => p.deep && p.lair === id) && !(m.lairOf && (MAPS[m.lairOf].deep || MAPS[m.lairOf].lacuna)) && !['skyroad', 'answers', 'wants', 'zenith'].includes(id); });
ok(road.every((id) => regionOf(id)), 'every map of the road, its bosses\' rooms and what opens later is in a region', road.filter((id) => !regionOf(id)).join());
const all = REGION_IDS.flatMap((r) => Object.keys(REGIONS[r].maps));
ok(all.every((id) => MAPS[id]) && new Set(all).size === all.length, 'a region names only real maps, each in one region');
ok(REGION_IDS.every((r) => { const P = Object.values(REGIONS[r].maps); return P.every(([x, y], i) => x >= 8 && x <= 92 && y >= 8 && y <= 56 && P.every(([a, b], j) => i === j || Math.hypot(a - x, (b - y) * 1.3) >= 14)); }), 'on a region\'s map every dot is inside the frame and clear of the others');
ok(JSON.stringify(regionRoads()) === JSON.stringify([['greenwood', 'marches'], ['marches', 'frostfall'], ['frostfall', 'sunscar'], ['sunscar', 'gloomcap'], ['gloomcap', 'stormspire'], ['stormspire', 'starfall']]), 'the regions lie along one road, Haven to the Starfall', JSON.stringify(regionRoads()));
ok(REGION_IDS.every((r) => Object.values(REGIONS[r].exits || {}).length === regionLinks(r).out.length), 'every way out of a region has its place on the page');
const bands = REGION_IDS.map(regionBand);
ok(bands[0][0] === 1 && bands[6][1] === 99 && bands.every((b, i) => i === 0 || b[0] === bands[i - 1][1] + 1), 'the regions\' levels follow on, 1 to 99', JSON.stringify(bands));

// one land each
const THEMES = { greenwood: ['forest', 'swamp'], marches: ['ash', 'keep'], frostfall: ['frost'], sunscar: ['desert', 'glass'], gloomcap: ['fungal'], stormspire: ['storm', 'volcano'], starfall: ['volcano', 'astral', 'glass'] };
ok(REGION_IDS.every((r) => Object.keys(REGIONS[r].maps).every((id) => MAPS[id].safe || THEMES[r].includes(MAPS[id].theme))), 'a region\'s maps share its land');
ok(REGION_IDS.every((r) => Object.keys(REGIONS[r].maps).some((id) => MAPS[id].side)) && REGION_IDS.filter((r) => Object.keys(REGIONS[r].maps).some((id) => MAPS[id].danger)).length === 6, 'each region has a side map; all but the last a danger map');
ok(sides.every((id) => { const b = regionBand(regionOf(id)), lv = mapLevels(id); return lv[0] >= b[0] && lv[1] <= b[1]; }), 'a side map is at its region\'s levels');
ok(dangers.every((id) => { const b = regionBand(regionOf(id)); return MAPS[id].level >= b[1] + 10 && MAPS[id].level + MAPS[id].levelSpan <= 99; }), 'a danger map is ten levels or more above its region');
ok(web.every((id) => mapKind(id) === (MAPS[id].danger ? 'danger' : 'side')) && mapKind('town') === 'town' && mapKind('wardengate') === 'boss' && mapKind('fen') === 'road', 'each dot knows what it is');

// the ways in and out
const gates = (id) => MAPS[id].portals.filter((g) => !g.door);
ok(web.every((id) => gates(id).every((g) => gates(g.to).some((b) => b.to === id))), 'every way into a new map has a way back');
ok(web.every((id) => gates(id).every((g) => { const back = gates(g.to).find((b) => b.to === id); const d = Math.abs(Math.atan2(Math.sin(g.angle - back.angle - Math.PI), Math.cos(g.angle - back.angle - Math.PI))); return d < 0.05; })), 'and it comes out on the side it went in from');
ok(Object.keys(MAPS).filter((id) => regionOf(id)).every((id) => { const g = gates(id); return g.every((a, i) => g.every((b, j) => i === j || Math.abs(Math.atan2(Math.sin(a.angle - b.angle), Math.cos(a.angle - b.angle))) >= 0.45)); }), 'no two portals on a map stand too close');
// (1.102) Ko Ko: "the map says the portal to old woodgrowth from greenwood trail should be at the top, please make sure
// they are accurate to the portal location on the map". A portal stands on the side of its map that the region map
// shows its destination on (screen right is +x, screen down is +z, as the region map's own x and y run): toward the
// other map's dot, or toward where the road leaves the page for the next region. Not held to it: a boss's room (its
// door is in the middle of its map) and the far places' own way back to Haven.
{
  const off = [];
  for (const id of Object.keys(MAPS)) {
    const rid = regionOf(id);
    if (!rid || MAPS[id].lairOf) continue;
    const R = REGIONS[rid], at = R.maps[id];
    for (const g of gates(id)) {
      const r2 = regionOf(g.to);
      if (!r2 || MAPS[g.to].lairOf || (g.to === 'town' && rid !== 'greenwood')) continue;
      const to = r2 === rid ? R.maps[g.to] : R.exits && R.exits[r2];
      if (!to) { off.push(`${id} to ${g.to}: no exit drawn for ${r2}`); continue; }
      const want = Math.atan2(to[1] - at[1], to[0] - at[0]);
      const d = Math.abs(Math.atan2(Math.sin(g.angle - want), Math.cos(g.angle - want)));
      if (d > 0.3) off.push(`${id} to ${g.to}: ${Math.round((d * 180) / Math.PI)} degrees off`);
    }
  }
  ok(!off.length, 'every portal stands where the region map shows its destination', off.join('; '));
  const up = MAPS.greenwood.portals.find((g) => g.to === 'oldgrowth');
  ok(Math.sin(up.angle) < -0.9, 'The Old Growth is above Greenwood Trail on the map, and its portal is at the top of the Trail', String(up.angle));
}
ok(web.every((id) => sharedRoad(id)), 'the new maps are shared roads on a server: strangers meet there');

// built, dressed, signed
for (const id of web) {
  const m = buildMap(id), def = MAPS[id];
  const look = lookOf(m);
  ok(m.spawns.length >= def.spawns - 1 && m.spawns.every((s) => s.level >= def.level && s.level <= def.level + def.levelSpan && ENEMIES[s.type] && !ENEMIES[s.type].boss), `${def.name}: its enemies, at its levels`, `${m.spawns.length} of ${def.spawns}`);
  ok(BIOMES[look] && GROUND[look] && MOODS[THEME_MOOD[look]] && (!def.look || (m.look === def.look && look === def.look)), `${def.name}: drawn as a land that exists`, look);
  // (2.30.0) two, and on Thistledown Meadow a third: the lookout oak, which the Archer's own story sends them to read (story.js `thistle_oak`)
  { const all = Object.values(SIGNS).filter((s) => s.map === id), n = all.length, glim = all.filter((s) => !s.rabbit && !s.errand /* (2.103.0) the hog of the mounts' quest: not in the region's log either */).length /* (2.42.0) and a snow rabbit on seven maps */; ok(glim === (id === 'thistledown' ? (CONFIG.MENDER ? 4 : 3) /* (and the hive of the Mender's opening) */ : 2) && m.obstacles.filter((o) => o.kind === 'sign').length === n, `${def.name}: two glimmers to read (three on Thistledown Meadow)`); }
  ok(m.waystones.length === 2 && !!def.blurb, `${def.name}: waystones, and a line for the map`);
}
{
  // walking in and out
  const w = new World({ seed: 5, mode: 'explore', save: { v: 2, level: 12 } });
  w.loadMap('greenwood', 'town');
  for (let i = 0; i < 30; i++) w.step(CONFIG.TICK);
  const g = w.map.portals.find((x) => x.to === 'thistledown');
  w.player.x = w.player.px = g.x; w.player.z = w.player.pz = g.z; w.player.moveTarget = null;
  for (let i = 0; i < 60 * 8 && w.map.id !== 'thistledown'; i++) w.step(CONFIG.TICK);
  ok(w.map.id === 'thistledown' && w.player.visited.includes('thistledown'), 'a hero walks from the Trail into the Meadow, and the Waygate remembers it');
  const back = w.map.portals.find((x) => x.to === 'greenwood');
  ok(Math.hypot(w.player.x - back.x, w.player.z - back.z) < 12, '...arriving by the portal that leads back');
  // (2.15.2) the rule changed: Ko Ko, "All mob maps unlocked, but teleport only once the region's town is visited". A map
  // of a region whose town is not found is still out of reach; one of Haven's own region now goes, found or not
  w.command({ type: 'travel', to: 'cinderhollow' }); w.step(CONFIG.TICK);
  ok(w.map.id === 'thistledown', 'the Waygate does not go to a map of a region whose town is not found yet');
  w.command({ type: 'travel', to: 'oldgrowth' }); w.step(CONFIG.TICK);
  ok(w.map.id === 'oldgrowth', "it does go to any map of a region whose town is found (Haven's), walked there or not", `on ${w.map.id}`);
  w.command({ type: 'travel', to: 'greenwood' }); w.step(CONFIG.TICK);
  ok(w.map.id === 'greenwood', '...and does to one that is');
}

// the steadier climb
let rising = true;
for (let L = 1; L < 99; L++) if (expToNext(L + 1) <= expToNext(L)) rising = false;
ok(rising, 'every level needs more EXP than the last');
ok([1, 10, 25, 50, 75, 99].every((L) => levelPace(L) >= 1) && levelPace(1) === 4.5 && Math.abs(levelPace(15, LEVEL_PACE_188) - 6.5) < 1e-9 && levelPace(150) === levelPace(100), 'the pace: never quicker than it was, straight lines between its levels');
{
  // (1.92) timed again with the story bot: never quicker than 1.88's at any level, and a save from 1.88 keeps its bar
  let slower = true;
  for (let L = 1; L <= 100; L++) if (levelPace(L) < levelPace(L, LEVEL_PACE_188)) slower = false;
  ok(slower && Math.abs(levelPace(15) - (7.3 + 8.8) / 2) < 1e-9, '(1.92) the climb timed with the story bot is never quicker than 1.88\'s');
  const was = new World({ seed: 2, mode: 'explore', save: { v: 2, level: 50, exp: 1000, pace4: true, pace5: true } });
  const again = new World({ seed: 2, mode: 'explore', save: was.toSave() });
  ok(Math.abs(was.player.exp - 1000 * levelPace(50) / levelPace(50, LEVEL_PACE_188)) < 1e-6 && again.player.exp === was.player.exp && was.toSave().pace6 === true, '...and a save from 1.88 keeps how far along its bar it was, once', `${was.player.exp} ${again.player.exp}`);
}
ok(LEVEL_BAND.full === 5 && levelBandMult(5) === 10 && levelBandMult(-5) === 10 && levelBandMult(12) === 2 && levelBandMult(8) < 10 && levelBandMult(8) > 2, 'full EXP within 5 levels, sliding to the least at 12 apart');
{
  const old = new World({ seed: 4, mode: 'explore', save: { v: 2, level: 30, exp: 1000, pace4: true } });
  const again = new World({ seed: 4, mode: 'explore', save: JSON.parse(JSON.stringify(old.toSave())) });
  ok(Math.abs(old.player.exp - 1000 * levelPace(30)) < 1e-6 && again.player.exp === old.player.exp && old.toSave().pace5 === true, 'a save from before keeps how far along its bar it was, once');
}
{ // (2.51.0) the painted maps: a picture for all of Votum and for every region, and every place on its own picture has a spot, near the one its portals go by, clear of the others
  const { WORLD_AT, WORLD_BEYOND, ATLAS_AT } = await import('../src/ui/atlasat.js'), { existsSync } = await import('node:fs');
  ok(['world', 'clouds', 'patch', ...ALL_REGION_IDS].every((r) => existsSync(new URL(`../assets/art/atlas/${r}.webp`, import.meta.url))), 'every painted map is there', ALL_REGION_IDS.filter((r) => !existsSync(new URL(`../assets/art/atlas/${r}.webp`, import.meta.url))).join());
  const at = [...ALL_REGION_IDS.map((r) => [r, WORLD_AT[r]]), ...Object.entries(WORLD_BEYOND)], close = [];
  for (const [i, [a, p]] of at.entries()) for (const [b, q] of at.slice(i + 1)) if (Math.abs(p[0] - q[0]) < 11.5 && Math.abs(p[1] - q[1]) < 4.2) close.push(a + '/' + b);
  ok(at.every(([, p]) => p && p[0] > 4 && p[0] < 96 && p[1] > 3 && p[1] < 59) && !close.length, 'every land has its name on the world map, and no two names touch', close.join());
  const off = [];
  for (const r of ALL_REGION_IDS) for (const [id, q] of Object.entries(REGIONS[r].maps)) { const p = (ATLAS_AT[r] || {})[id]; if (!p || Math.abs(p[0] - q[0]) > 1 || Math.abs(p[1] - q[1]) > 6) off.push(r + '/' + id); }
  ok(!off.length, 'and every map is marked where it stands on its region\'s picture', off.join());
}
console.log(`regions: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
