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

/** Each building's size (s) and wall footprint (w), [x, z], in its own units (tools/measure-buildings.py). */
export const FOOT = {
  archeryrange_green: { s: [1.671, 1.551], w: [1.607, 1.477] }, barracks_red: { s: [1.44, 1.566], w: [1.435, 1.525] },
  barracks_yellow: { s: [1.44, 1.566], w: [1.435, 1.524] }, blacksmith_red: { s: [1.288, 1.245], w: [1.26, 1.233] },
  blacksmith_yellow: { s: [1.288, 1.245], w: [1.26, 1.233] }, castle_red: { s: [1.975, 2.256], w: [1.975, 2.256] },
  church_blue: { s: [1.029, 1.155], w: [1.029, 1.155] }, church_red: { s: [1.029, 1.155], w: [1.029, 1.155] },
  church_yellow: { s: [1.029, 1.155], w: [1.029, 1.155] }, home_a_blue: { s: [0.792, 0.854], w: [0.792, 0.854] },
  home_a_green: { s: [0.792, 0.854], w: [0.792, 0.854] }, home_a_red: { s: [0.792, 0.854], w: [0.792, 0.854] },
  home_a_yellow: { s: [0.792, 0.854], w: [0.792, 0.854] }, home_b_blue: { s: [0.875, 1.099], w: [0.875, 1.029] },
  home_b_red: { s: [0.875, 1.099], w: [0.875, 1.029] }, home_b_yellow: { s: [0.875, 1.099], w: [0.875, 1.029] },
  lumbermill_blue: { s: [1.367, 1.189], w: [1.304, 1.02] }, lumbermill_green: { s: [1.367, 1.189], w: [1.304, 1.02] },
  lumbermill_red: { s: [1.367, 1.189], w: [1.304, 1.02] }, market_blue: { s: [1.799, 1.316], w: [1.799, 1.316] },
  market_red: { s: [1.799, 1.316], w: [1.799, 1.316] }, market_yellow: { s: [1.799, 1.316], w: [1.799, 1.316] },
  tavern_blue: { s: [1.172, 1.332], w: [1.075, 1.305] }, tavern_red: { s: [1.172, 1.332], w: [1.075, 1.305] },
  tavern_yellow: { s: [1.172, 1.332], w: [1.075, 1.305] }, tower_a_yellow: { s: [0.993, 1.153], w: [0.93, 1.033] },
  tower_b_blue: { s: [1.197, 1.383], w: [0.93, 1.033] }, tower_b_yellow: { s: [1.197, 1.383], w: [0.93, 1.033] },
  watermill_blue: { s: [1.05, 1.236], w: [1.05, 1.169] }, windmill_blue: { s: [1.126, 0.817], w: [1.126, 0.794] },
  windmill_red: { s: [1.126, 0.817], w: [1.126, 0.794] }, windmill_yellow: { s: [1.126, 0.817], w: [1.126, 0.794] },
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
