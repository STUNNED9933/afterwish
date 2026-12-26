// (1.9.24) What stands by the town houses' doors (barrels, crates, lumber, a barrow, and banners by the landmarks), laid
// out here, where the game can see it as well as draw it: each one is solid (it was only drawn, so you walked
// through the woodpiles), and render/towns.js draws exactly this list. Pure data and maths: no three.js here.
import { onS, M_PROPS } from './menderstory.js';
import { dAtan2, dCos, dHypot, dSin } from './dmath.js';
import { FAR, FAR_IDS } from './farlands.js'; // (level 200)

export const TOWN_LAYOUT = {
  town: {
    set: ['tavern_red', 'home_a_red', 'church_red', 'home_b_red', 'windmill_red', 'home_a_green'],
    smithy: 'blacksmith_red',
    props: [['lumber', 'sack'], ['barrel', 'barrel', 'sack'], ['crate', 'barrow'], ['lumber', 'crate_s'], ['sack', 'sack', 'barrel'], ['crate_open', 'barrel']],
    flags: ['flag_red'],
  },
  // (1.74.27) Bram's yard: his cottage and his forge
  yard: {
    set: ['home_a_red', 'blacksmith_red'],
    smithy: 'blacksmith_red',
    props: [['lumber', 'barrel'], ['crate', 'barrow']],
    flags: ['flag_red'],
  },
  // (2.33.0) Each class's own first place (sim/maps.js OPENING_MAP), each with the buildings its person would have.
  // `smithy`, where there is one, is the teacher's own door (the house nearest where they stand), flags either side.
  dusk_gate: { // the watch: its barracks and the gate's tower
    set: ['tower_a_yellow', 'barracks_red'],
    smithy: 'barracks_red',
    props: [['barrel', 'crate'], ['lumber', 'sack']],
    flags: ['flag_red'],
  },
  net_yard: { // Hobb's cottage and the mill on the river
    set: ['home_b_blue', 'watermill_blue'], // (no flags at a fisherman's door: no `smithy`, so the set goes in the houses' order)
    props: [['barrel', 'crate_open'], ['crate_long', 'sack', 'barrel']], // (two by the gate-side door: a third stood in the gate's own room)
  },
  physic_garden: { // the chapel Sister Odile keeps, and the still-room
    set: ['church_red', 'home_a_green'],
    props: [['sack', 'crate_open'], ['barrow', 'sack']],
  },
  ...onS(M_PROPS),
  roll_yard: { // the Roll House and the clerk's lodging
    set: ['home_a_red', 'tower_b_blue'],
    smithy: 'tower_b_blue',
    props: [['crate_long', 'crate_s'], ['crate', 'crate_bs']],
    flags: ['flag_blue'],
  },
  sunmere: {
    set: ['home_a_yellow', 'tavern_yellow', 'home_b_yellow', 'market_yellow', 'blacksmith_yellow', 'windmill_yellow', 'home_a_yellow', 'home_b_yellow'],
    // the story's places, each the house nearest where its sign stands (story.js SIGNS)
    landmarks: [{ at: [7.8, -2.2], id: 'barracks_yellow', name: 'guild' }, { at: [-10.4, 3.6], id: 'church_yellow', name: 'temple' }, { at: [2.8, -10.2], id: 'tower_b_yellow', name: 'records' }],
    props: [['crate', 'crate_s'], ['barrel', 'crate_bs'], ['crate_long', 'sack'], ['crate_open', 'barrel'], ['sack', 'crate_s', 'crate_s']],
    flags: ['flag_yellow', 'flag_blue'],
  },
  // (1.92) the regions' towns, each with the buildings its people would have
  charwick: { // charcoal and iron, under the Keep's wall
    set: ['blacksmith_red', 'mine_red', 'home_a_red', 'lumbermill_red', 'barracks_red', 'home_b_red'],
    smithy: 'blacksmith_red',
    props: [['lumber', 'barrel'], ['barrel', 'barrel', 'sack'], ['crate', 'barrow'], ['lumber', 'lumber'], ['sack', 'barrel'], ['barrow', 'crate_s']],
    flags: ['flag_red'],
  },
  hearthstead: { // the house of the great fire, and the woodcutters'
    set: ['tavern_blue', 'home_a_blue', 'church_blue', 'home_b_blue', 'lumbermill_blue', 'home_a_blue'],
    smithy: 'tavern_blue',
    props: [['lumber', 'lumber'], ['sack', 'barrel'], ['lumber', 'crate_s'], ['barrel', 'sack', 'sack'], ['crate', 'lumber'], ['barrow', 'sack']],
    flags: ['flag_blue'],
  },
  saltgate: { // a caravan town: markets and a watchtower over the sand
    set: ['market_yellow', 'home_a_yellow', 'tavern_yellow', 'tower_a_yellow', 'home_b_yellow', 'market_red'],
    smithy: 'market_yellow',
    props: [['crate', 'crate_s', 'sack'], ['barrel', 'barrel'], ['crate_long', 'sack'], ['crate_open', 'crate_bs'], ['sack', 'sack', 'barrel'], ['crate', 'barrow']],
    flags: ['flag_yellow', 'flag_blue'],
  },
  lanternrest: { // spore-farmers' houses, lamps at every door
    set: ['home_a_green', 'lumbermill_green', 'home_b_blue', 'archeryrange_green', 'home_a_green', 'tower_b_blue'],
    smithy: 'tower_b_blue',
    props: [['crate', 'sack'], ['barrel', 'crate_s'], ['sack', 'sack'], ['crate_open', 'barrel'], ['crate_s', 'crate_bs'], ['barrow', 'sack']],
    flags: ['flag_blue'],
  },
  windbreak: { // mills that turn in any weather, and the signal tower
    set: ['windmill_blue', 'tower_b_blue', 'home_a_blue', 'windmill_red', 'barracks_red', 'home_b_blue'],
    smithy: 'tower_b_blue',
    props: [['crate', 'barrel'], ['lumber', 'crate_s'], ['sack', 'barrel'], ['crate_long', 'crate_s'], ['barrel', 'barrel'], ['crate', 'sack']],
    flags: ['flag_red', 'flag_blue'],
  },
  lastlight: { // the watch's camp: the beacon tower, the barracks, the chapel
    set: ['tower_a_yellow', 'church_yellow', 'home_a_yellow', 'barracks_yellow', 'home_b_yellow', 'tower_b_yellow'],
    smithy: 'tower_a_yellow',
    props: [['barrel', 'barrel'], ['crate', 'crate_s'], ['sack', 'barrel'], ['crate_long', 'sack'], ['crate_open', 'barrel'], ['lumber', 'crate_s']],
    flags: ['flag_yellow'],
  },
};
// (level 200) the Far Lands' towns (farlands.js): each with its people's buildings, crates and barrels by the doors
for (const rid of FAR_IDS) {
  const T = FAR[rid].town;
  TOWN_LAYOUT[T.id] = { props: [['crate', 'sack'], ['barrel', 'barrel', 'sack'], ['crate_long', 'crate_s'], ['lumber', 'barrel'], ['sack', 'crate_open'], ['barrow', 'crate']], ...T.layout };
}

/** How big each prop is (before the drawing's scale); a banner is a pole. */
export const PROP_R = { barrel: 0.45, crate: 0.5, crate_s: 0.32, crate_bs: 0.32, crate_long: 0.6, crate_open: 0.55, sack: 0.3, lumber: 1.1, barrow: 0.7 };
export const PROP_SCALE = 3.4;

/**
 * Which building each of a town's houses becomes: the story's places first (each the nearest free house to its
 * spot), then the town's set in turn. houses: [{ x, z }]. Returns ids, one a house.
 */
export function pickTownBuildings(style, houses, smithyAt = null) {
  const out = new Array(houses.length).fill(null);
  const near = (x, z) => {
    let best = -1, bd = 1e9;
    houses.forEach((h, i) => {
      if (out[i]) return;
      const d = dHypot(h.x - x, h.z - z);
      if (d < bd) { bd = d; best = i; }
    });
    return best;
  };
  for (const lm of style.landmarks || []) {
    const i = near(lm.at[0], lm.at[1]);
    if (i >= 0) out[i] = lm.id;
  }
  if (smithyAt && style.smithy) {
    const i = near(smithyAt[0], smithyAt[1]);
    if (i >= 0) out[i] = style.smithy;
  }
  let k = 0;
  for (let i = 0; i < out.length; i++) if (!out[i]) out[i] = style.set[k++ % style.set.length];
  return out;
}

/**
 * Where each prop stands in town `mapId`: [{ id, x, z, rot, s, r }] (r: how much ground it takes, for the game).
 * houses: the map's house obstacles, in the map's order; smithyAt: where the smith stands (Haven).
 */
export function townPropSpots(mapId, houses, smithyAt = null) {
  const style = TOWN_LAYOUT[mapId];
  if (!style || !houses.length) return [];
  const pick = pickTownBuildings(style, houses, smithyAt);
  const SC = PROP_SCALE;
  const list = [];
  houses.forEach((h, i) => {
    const a = dAtan2(h.z, h.x), tx = -dSin(a), tz = dCos(a), ix = -dCos(a), iz = -dSin(a);
    if ((style.landmarks || []).some((lm) => lm.id === pick[i]) || pick[i] === style.smithy) {
      // banners either side of the door (the door faces the square)
      const flags = style.flags || ['flag_red'];
      for (const sd of [-1, 1]) list.push({ id: flags[(i + (sd > 0 ? 1 : 0)) % flags.length], x: h.x + ix * ((h.hd0 ?? h.hd) + 0.9) + tx * sd * ((h.hw0 ?? h.hw) + 0.3), z: h.z + iz * ((h.hd0 ?? h.hd) + 0.9) + tz * sd * ((h.hw0 ?? h.hw) + 0.3), rot: a + Math.PI / 2, s: 2.6, r: 0.25 });
      return;
    }
    const set = style.props[i % style.props.length];
    const side = i % 2 ? 1 : -1;
    set.forEach((id, k) => {
      const along = (h.hw0 ?? h.hw) + 0.6 + (PROP_R[id] || 0.4) * SC * 0.6, back = (k - (set.length - 1) / 2) * 1.1;
      list.push({ id, x: h.x + tx * side * along + ix * back, z: h.z + tz * side * along + iz * back, rot: a + k * 0.7 + i, s: SC, r: Math.max(0.3, (PROP_R[id] || 0.4) * SC * 0.32) });
    });
  });
  return list;
}
