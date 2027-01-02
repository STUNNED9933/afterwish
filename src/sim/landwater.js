// (1.85) Where a map's still water lies, for the game as well as the picture. Ko Ko: "I also see chests spawning on
// lakes (floating on the water)". The land's ponds (and ice, glowing spore-water and holes into the stars) were laid
// out by the picture alone (render/biomes.js), so the game, which places chests, never knew where they were. The
// layout lives here now, the same for both: render/biomes.js draws these pools, and the game keeps chests off them.
// Nothing here is random but the map's own name and size: every machine finds the same water.
import { dSin, dHypot, dAtan2 } from './dmath.js'; // (the game's own maths: the same on every machine)
import { NPCS, SIGNS } from './story.js';
import { LAIRS } from './maps.js';
import { poolsOf } from './fishing.js';
import { scatterSpots } from './scatter.js';
export { scatterSpots, makeRnd } from './scatter.js';

const LAIR_OF = Object.fromEntries(Object.entries(LAIRS).map(([parent, [id]]) => [id, parent])); // a boss's room -> the map it opens off

/** (1.22) Lacuna's maps, each drawn as its own place (render/biomes.js has their lands). */
export const LACUNA_LOOK = {
  glade: 'dawnglade', brightwater: 'farmland', cairnfold: 'moor', watchtower: 'autumn', tear: 'bluehour', ashden: 'regrowth', ashcourt: 'wintercamp',
  brokencircle: 'aurora', throne: 'velvet', archive: 'sunkenlib', lastmoment: 'sepia', loosening: 'loosen', holding: 'radiance',
};
const MAP_LOOK = {};
/** The look a map is drawn with (the Wilds have their own since 0.41). (1.38) a boss's room looks like the map it opens off. (1.88) `look`: a map drawn as another land than its theme's. */
export const lookOf = (map) => (map.wilds ? 'shattered' : map.look || LACUNA_LOOK[map.id] || LACUNA_LOOK[LAIR_OF[map.id]] || (map.riftTheme ? MAP_LOOK[map.riftTheme] || map.theme : map.theme));

/** Each land's pools: what they are, how many, how big (render/biomes.js dresses their shores). */
export const LAND_POOLS = {
  // (level 200) the Far Lands (farlands.js)
  coast: { kind: 'water', count: 9, size: [5, 10] }, amber: { kind: 'glow', count: 4, size: [3, 6] }, veil: { kind: 'water', count: 8, size: [4, 9] },
  mine: { kind: 'glow', count: 4, size: [3, 5] }, mirror: { kind: 'ice', count: 7, size: [6, 12] }, gilded: { kind: 'water', count: 10, size: [5, 11] },
  meadow: { kind: 'water', count: 7, size: [4, 8] },
  ...Object.fromEntries(['coast', 'amber', 'veil', 'mine', 'mirror', 'gilded', 'terrace', 'bone'].map((k) => ['star_' + k, { kind: 'glow', count: 6, size: [3, 7] }])), // (2.57.0) the Starlit maps
  swamp: { kind: 'water', count: 9, size: [4, 9] },
  frost: { kind: 'ice', count: 4, size: [5, 10] },
  fungal: { kind: 'glow', count: 6, size: [3, 6] },
  astral: { kind: 'void', count: 5, size: [3, 7] },
  drowned: { kind: 'water', count: 12, size: [5, 11] },
  rootdeep: { kind: 'glow', count: 4, size: [3, 6] },
  farmland: { kind: 'water', count: 6, size: [4, 8] },
  bluehour: { kind: 'glow', count: 6, size: [3, 6] },
  sunkenlib: { kind: 'water', count: 10, size: [4, 9] },
};

/**
 * (1.8.5) Every place on this map where the story puts someone or something, whether or not it is there yet (a missing
 * child waiting to be found, a sign): water never goes there. Fixed, so a map's ponds never move as the story goes on.
 */
export function storySpots(id) {
  const out = [];
  for (const n of Object.values(NPCS)) {
    if (n.map === id && Array.isArray(n.at)) out.push(n.at);
    if (n.where === id && Array.isArray(n.hide)) out.push(n.hide);
  }
  for (const s of Object.values(SIGNS)) if (s.map === id && Array.isArray(s.spot)) out.push(s.spot);
  return out;
}

/** A pool's shore, a little uneven, `a` radians round from its middle. */
export function poolRadius(p, a) {
  return p.r * (1 + 0.18 * dSin(a * 3 + p.wob[0]) + 0.1 * dSin(a * 5 + p.wob[1]) + 0.06 * dSin(a * 9 + p.turn));
}

/**
 * A map's still water: { kind, pools: [{ x, z, r, turn, wob, fish? }] }. The fishing pools (sim/fishing.js) first, then
 * the land's own (LAND_POOLS), clear of the portals, the boss's ground, trees and rocks, the story's places and houses.
 * Remembered per map (it never changes for a map).
 */
const memo = new WeakMap();
export function landPools(map) {
  if (!map) return { kind: undefined, pools: [] };
  const was = memo.get(map);
  if (was) return was;
  const look = lookOf(map), R = map.radius;
  const fishing = poolsOf(map, R);
  const LP = LAND_POOLS[look] || (fishing.length ? { kind: 'water', count: 0, size: [4, 6] } : null);
  const pools = [];
  if (LP && !map.dry) { // (2.123.0) dry: a slipway, with the sea at its foot (sim/battles.js)
    for (const q of fishing) pools.push({ x: q.x, z: q.z, r: q.r * 1.3, turn: 0.7, wob: [2.1, 3.3], fish: true });
    const spots = scatterSpots(map, LP.count * 40 + 1, map.id.length * 337 + 1, { minGap: 2.5 });
    const story = storySpots(map.id);
    for (const [x, z, a, b] of spots) {
      if (pools.length >= LP.count + fishing.length) break;
      const r = LP.size[0] + a * (LP.size[1] - LP.size[0]);
      if (dHypot(x, z) + r > R - 3) continue;
      if (pools.some((p) => dHypot(p.x - x, p.z - z) < p.r + r + 3)) continue;
      // keep pools off the portals and the boss's ground
      if ((map.portals || []).some((g) => dHypot(g.x - x, g.z - z) < r + 6)) continue;
      if ((map.spawns || []).some((sp) => sp.r >= 10 && dHypot(sp.x - x, sp.z - z) < r + 8)) continue;
      // and out from under the trees and rocks (only the land's own; never what the story stands there for a while)
      if ((map.obstacles || []).some((o) => o.shape === 'circle' && !o.soft && o.kind !== 'npc' && dHypot(o.x - x, o.z - z) < r * 1.15 + (o.r || 1))) continue;
      if (story.some(([sx, sz]) => dHypot(sx - x, sz - z) < r + 4)) continue;
      if ((map.obstacles || []).some((o) => o.kind === 'house' && dHypot(o.x - x, o.z - z) < r + 6)) continue;
      pools.push({ x, z, r, turn: b * 6.28, wob: [a * 7, b * 5] });
    }
  }
  const out = { kind: LP ? LP.kind : undefined, pools };
  memo.set(map, out);
  return out;
}

/** Is (x, z) in any of the map's still water (or within `margin` m of its shore)? */
export function inLandWater(map, x, z, margin = 0) {
  for (const p of landPools(map).pools) {
    const dx = x - p.x, dz = z - p.z, d = dHypot(dx, dz);
    if (d > p.r * 1.3 + margin) continue;
    if (d < poolRadius(p, dAtan2(dz, dx)) + margin) return true;
  }
  return false;
}
