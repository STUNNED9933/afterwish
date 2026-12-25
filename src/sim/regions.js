// (1.88) Regions: the world as a web of places, each with a land of its own. Ko Ko, 12 December 2026: "I would like the
// waystone to have a region with dots that represents each map showing the mob levels when hovered plus the map name,
// much like maplestory ... Each map in a region won't be exactly the same but they will have a common theme."
//
// A region is a land (one theme, a few maps that are each their own take on it), the levels its roads cover, and
// where each of its maps sits on the region's own map (the Waygate's and the waystones': ui in main.js). Which maps
// join which is not written here: it is read from the maps' portals (sim/maps.js), so the picture can never disagree
// with the world. Only data and small pure helpers.
//
// (1.102) The portals of the world stand where this page shows their destinations (test/regions.test.mjs), so a dot
// or an exit moved here moves a portal: the towns' dots and the exits are placed so that every map's portals are at
// least 0.55 rad apart and a town's roads leave between its houses (test/towns.test.mjs).
// `at`: [x, y] in a 100 x 62 frame (the region map; the world map for a region's own `at`). `art`: the region's
// painting (assets/art), behind its map and on its medallion. `exits`: where the road on to each neighbouring region
// leaves the page.
import { MAPS } from './maps.js';
import { farRegions } from './farlands.js'; // (level 200) the Far Lands

export const REGIONS = {
  greenwood: {
    name: 'The Greenwood', land: 'Woods and wet meadows round Haven', art: 'land_greenwood_hr', at: [14, 46],
    maps: { town: [18, 42], greenwood: [40, 36], oldgrowth: [38, 12], thistledown: [58, 50], fen: [76, 30] },
    exits: { marches: [95, 16] },
  },
  marches: {
    name: 'The Ashen Marches', land: 'Burnt borderland, and the fortress set to hold it', art: 'land_ridge', at: [31, 30],
    maps: { ridge: [24, 42], charwick: [35, 23], cinderhollow: [44, 52], keep: [62, 34], wardengate: [62, 13], smoulder: [84, 22] },
    exits: { greenwood: [5, 28], frostfall: [95, 49] },
  },
  frostfall: {
    name: 'Frostfall', land: 'The high pass, under snow all year', art: 'land_frost', at: [47, 44],
    maps: { frost: [46, 34], hearthstead: [34, 14], tarn: [26, 50], longnight: [70, 14] },
    exits: { marches: [5, 37], sunscar: [95, 46] },
  },
  sunscar: {
    name: 'Sunscar', land: 'The dunes, and what the sand covered', art: 'land_dunes', at: [62, 28],
    maps: { dunes: [38, 36], saltgate: [44, 14], glassflats: [22, 14], singingsands: [58, 56], asterfell: [68, 22], frozencourt: [86, 12] },
    exits: { frostfall: [5, 46], gloomcap: [95, 46] },
  },
  gloomcap: {
    name: 'Gloomcap', land: 'Caves of pale caps and standing spores', art: 'land_hollow', at: [75, 46],
    maps: { hollow: [44, 36], lanternrest: [34, 20], sickroom: [49, 12], sporefall: [24, 52], motherbed: [72, 16] },
    exits: { sunscar: [5, 40], stormspire: [95, 46] },
  },
  stormspire: {
    name: 'Stormspire', land: 'Cliffs above the weather', art: 'land_spire', at: [86, 26],
    maps: { spire: [40, 38], windbreak: [12, 34], thunderhead: [22, 16], drownedstair: [62, 54], wilds: [76, 20] },
    exits: { gloomcap: [5, 55], starfall: [48, 7] },
  },
  starfall: {
    name: 'The Starfall', land: 'The crater where the star came down, and what stands in it', art: 'land_sanctum', at: [70, 10],
    maps: { maw: [22, 40], lastlight: [35, 18], glassfields: [44, 54], sanctum: [60, 30], cradle: [60, 10], starwell: [84, 30] },
    exits: { stormspire: [5, 55] },
  },
};
Object.assign(REGIONS, farRegions()); // (level 200) on the Votum map's Far Lands page
export const REGION_IDS = Object.keys(REGIONS);

const OF = {};
for (const rid of REGION_IDS) for (const id in REGIONS[rid].maps) OF[id] = rid;
/** The region a map belongs to (or null: the Deep, Caelum, Lacuna, the Wishkeep and the Verge have their own pages). */
export const regionOf = (id) => OF[id] || null;

/** (1.92) A region's town: Haven for the Greenwood, and each later region's own (maps.js TOWNS). */
export const REGION_TOWN = {};
for (const rid of REGION_IDS) REGION_TOWN[rid] = Object.keys(REGIONS[rid].maps).find((id) => MAPS[id] && MAPS[id].safe && MAPS[id].theme === 'town') || 'town';
/** The town of the region a map is in (Haven for a map in no region). */
export const townOf = (id) => REGION_TOWN[OF[id]] || 'town';

/** What a map is, for its dot: 'town', 'boss' (a boss's own room), 'danger', 'side', 'gate' (opens later) or 'road'. */
export function mapKind(id) {
  const m = MAPS[id];
  if (!m) return 'road';
  if (m.safe) return 'town';
  if (m.bossOnly) return 'boss';
  if (m.danger) return 'danger';
  if (m.starlit) return 'starlit'; // (2.57.0)
  if (m.side) return 'side';
  return 'road';
}

/** The levels of a map's enemies: [from, to] (a boss's room: its boss's level). */
export function mapLevels(id) {
  const m = MAPS[id];
  if (!m || m.safe) return null;
  if (m.bossOnly) { const lv = m.level + m.levelSpan + 1; return [lv, lv]; }
  return [m.level, m.level + m.levelSpan];
}

/** The levels a region's roads and side maps cover (not its danger maps, its bosses' rooms or what opens later). */
export function regionBand(rid) {
  let lo = 1e9, hi = 0;
  for (const id in REGIONS[rid].maps) {
    const m = MAPS[id];
    if (!m || m.safe || m.bossOnly || m.danger || m.starlit || m.fromTier) continue;
    lo = Math.min(lo, m.level);
    hi = Math.max(hi, m.level + m.levelSpan);
  }
  return hi ? [lo, hi] : null;
}

/**
 * The ways between a region's maps, and out of it: { inside: [[a, b]], out: [{ from, to, region }] }, from the maps'
 * own portals (a door into a boss's room counts; a way that only opens later is left to its own map's note).
 */
export function regionLinks(rid) {
  const ids = Object.keys(REGIONS[rid].maps), inside = [], out = [], seen = new Set();
  for (const a of ids) {
    for (const g of (MAPS[a] && MAPS[a].portals) || []) {
      const b = g.to;
      if (!MAPS[b] || (MAPS[a].fromTier && b === 'town')) continue; // (the Wilds' and Asterfell's way home is the Waygate's, not a road)
      if (OF[b] === rid) {
        const key = a < b ? `${a}|${b}` : `${b}|${a}`;
        if (!seen.has(key)) { seen.add(key); inside.push([a, b]); }
      } else if (OF[b] && !out.some((o) => o.from === a && o.region === OF[b])) out.push({ from: a, to: b, region: OF[b] });
    }
  }
  return { inside, out };
}

/** Regions joined by a road, as pairs (for the world map's lines). */
export function regionRoads() {
  const pairs = [], seen = new Set();
  for (const rid of REGION_IDS) for (const o of regionLinks(rid).out) {
    const key = rid < o.region ? `${rid}|${o.region}` : `${o.region}|${rid}`;
    if (!seen.has(key)) { seen.add(key); pairs.push([rid, o.region]); }
  }
  return pairs;
}
