// (1.85) Ko Ko, 12 December 2026: "many buildings have still invisible boxes that get in the way of many movement
// commands and make right clicking to move feel unresponsive". A house's solid box was the box its building is fitted
// into, but a building is scaled evenly to fit (render/buildings.js placeBuilding), so it fills one side of the box and
// falls short of the other: Haven's cottages stand 4.4 m wide in boxes 5.2 m wide, 0.4 m of nothing on each side that
// you could not walk into, and a click there went round the house or nowhere.
//
// Now each house's solid box is its building's own walls. Which building stands on each house is worked out here, the
// same way the picture chooses it (render/renderer.js setMap uses houseBuildingIds too), and FOOT holds each building's
// size and the footprint of its walls (the wider of what stands from knee to head height once placed and what stands
// between 8% and 45% of its height: below the eaves, above the steps), measured from the models by
// tools/measure-buildings.py. The picture still fits the building into the old box (fw, fd); the box
// you bump into is what you see. A house whose building is not in FOOT keeps its old box.
import { TOWN_LAYOUT, pickTownBuildings } from './townprops.js';
import { dHypot } from './dmath.js';

export const TOWN_SET = ['tavern_yellow', 'home_a_blue', 'church_blue', 'home_b_yellow', 'windmill_yellow', 'home_a_green'];
export const KEEP_HOMES = ['home_a_red', 'home_b_red', 'tavern_red', 'windmill_red', 'lumbermill_red', 'home_b_yellow', 'home_a_green', 'watermill_blue'];
export const KEEP_HALLS = { warrior: 'barracks_red', archer: 'archeryrange_green', mage: 'tower_b_blue', rogue: 'market_yellow' };
export const CITY_SET = ['home_a_blue', 'home_b_blue', 'tavern_yellow', 'church_blue', 'home_b_red', 'tower_a_yellow', 'home_a_green', 'market_red', 'watermill_blue', 'lumbermill_green', 'home_b_yellow', 'blacksmith_red'];
export const WISHKEEP_HOMES = ['home_a_blue', 'home_b_blue', 'tavern_blue', 'windmill_blue', 'lumbermill_blue', 'home_a_green', 'watermill_blue', 'market_blue'];

/** Each building's size (s) and wall footprint (w), [x, z], in its own units (tools/measure-buildings.py; ours, in metres: tools/models/houses.py). */
export const FOOT = {
  archeryrange_green: { s: [5.5, 4.7], w: [5.1, 4.2] }, barracks_red: { s: [5.5, 4.7], w: [5.1, 4.0] },
  barracks_yellow: { s: [5.5, 4.7], w: [5.1, 4.0] }, blacksmith_red: { s: [5.5, 4.7], w: [5.0, 4.1] },
  blacksmith_yellow: { s: [5.5, 4.7], w: [5.0, 4.1] }, castle_red: { s: [9.5, 8.7], w: [9.0, 8.2] },
  church_blue: { s: [5.5, 4.7], w: [5.1, 4.3] }, church_red: { s: [5.5, 4.7], w: [5.1, 4.3] },
  mine_red: { s: [5.5, 4.7], w: [4.7, 4.1] }, church_yellow: { s: [5.5, 4.7], w: [5.1, 4.3] }, home_a_blue: { s: [5.5, 4.7], w: [4.9, 4.15] },
  home_a_green: { s: [5.5, 4.7], w: [4.9, 4.15] }, home_a_red: { s: [5.5, 4.7], w: [4.9, 4.15] },
  home_a_yellow: { s: [5.5, 4.7], w: [4.9, 4.15] }, home_b_blue: { s: [5.5, 4.7], w: [5.0, 4.1] },
  home_b_red: { s: [5.5, 4.7], w: [5.0, 4.1] }, home_b_yellow: { s: [5.5, 4.7], w: [5.0, 4.1] },
  lumbermill_blue: { s: [5.5, 4.7], w: [5.1, 4.1] }, lumbermill_green: { s: [5.5, 4.7], w: [5.1, 4.1] },
  lumbermill_red: { s: [5.5, 4.7], w: [5.1, 4.1] }, market_blue: { s: [5.5, 4.7], w: [5.2, 4.3] },
  market_red: { s: [5.5, 4.7], w: [5.2, 4.3] }, market_yellow: { s: [5.5, 4.7], w: [5.2, 4.3] },
  tavern_blue: { s: [5.5, 4.7], w: [4.85, 3.95] }, tavern_red: { s: [5.5, 4.7], w: [4.85, 3.95] },
  tavern_yellow: { s: [5.5, 4.7], w: [4.85, 3.95] }, tower_a_yellow: { s: [5.5, 4.7], w: [3.6, 3.6] },
  tower_b_blue: { s: [5.5, 4.7], w: [4.2, 3.8] }, tower_b_yellow: { s: [5.5, 4.7], w: [4.2, 3.8] },
  watermill_blue: { s: [5.5, 4.7], w: [5.2, 4.1] }, windmill_blue: { s: [5.5, 4.7], w: [4.1, 4.1] },
  windmill_red: { s: [5.5, 4.7], w: [4.1, 4.1] }, windmill_yellow: { s: [5.5, 4.7], w: [4.1, 4.1] },
};
export const FIT_PAD = 0.3; // the picture fits a building into its box and this much more
const SKIN = 0.05; // the solid box sits this far inside the walls, so a hero can stand right against them

/** The building on each house (`houses`: the map's house obstacles, in order), as the picture chooses it. */
export function houseBuildingIds(map, houses, bramAt = null) {
  const TS = map && map.wishkeep ? { homes: WISHKEEP_HOMES } : (map && TOWN_LAYOUT[map.id]) || null;
  const homes = (TS && TS.homes) || KEEP_HOMES;
  const townPick = TS && TS.set ? pickTownBuildings(TS, houses.map((h) => ({ x: h.x, z: h.z })), bramAt || null) : null;
  const smithy = bramAt ? houses.reduce((b, h) => (!b || dHypot(h.x - bramAt[0], h.z - bramAt[1]) < dHypot(b.x - bramAt[0], b.z - bramAt[1]) ? h : b), null) : null;
  let home = 0, town = 0;
  return houses.map((o, i) => {
    if (o.hall) return KEEP_HALLS[o.hall] || null;
    if (o.castle) return 'castle_red';
    if (o.cottage) return homes[home++ % homes.length];
    if (townPick) return townPick[i];
    if (o.city) return CITY_SET[(i * 5) % CITY_SET.length];
    if (o === smithy) return 'blacksmith_red';
    return TOWN_SET[town++ % TOWN_SET.length];
  });
}

/** Each house's solid box made its building's walls; the box the picture fits it into kept as fw, fd. */
export function fitHouses(map, obstacles, bramAt = null) {
  const houses = obstacles.filter((o) => o.kind === 'house' && o.shape === 'box');
  if (!houses.length) return;
  const ids = houseBuildingIds(map, houses, bramAt);
  houses.forEach((o, i) => {
    const F = FOOT[ids[i]];
    o.hw0 = o.hw; o.hd0 = o.hd; // (what the town's props are laid out round: sim/townprops.js)
    o.fw = o.hw * 2 + FIT_PAD;
    o.fd = o.hd * 2 + FIT_PAD;
    o.building = ids[i] || null;
    if (!F) return;
    const k = Math.min(o.fw / F.s[0], o.fd / F.s[1]);
    o.hw = Math.max(0.5, (F.w[0] * k) / 2 - SKIN);
    o.hd = Math.max(0.5, (F.w[1] * k) / 2 - SKIN);
  });
}
