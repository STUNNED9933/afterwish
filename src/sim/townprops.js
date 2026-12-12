// (1.9.24) What stands by the town houses' doors (barrels, crates, lumber, a barrow, and banners by the landmarks), laid
// out here, where the game can see it as well as draw it: each one is solid (it was only drawn, so you walked
// through the woodpiles), and render/towns.js draws exactly this list. Pure data and maths: no three.js here.
import { dAtan2, dCos, dHypot, dSin } from './dmath.js';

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
  sunmere: {
    set: ['home_a_yellow', 'tavern_yellow', 'home_b_yellow', 'market_yellow', 'blacksmith_yellow', 'windmill_yellow', 'home_a_yellow', 'home_b_yellow'],
    // the story's places, each the house nearest where its sign stands (story.js SIGNS)
    landmarks: [{ at: [7.8, -2.2], id: 'barracks_yellow', name: 'guild' }, { at: [-10.4, 3.6], id: 'church_yellow', name: 'temple' }, { at: [2.8, -10.2], id: 'tower_b_yellow', name: 'records' }],
    props: [['crate', 'crate_s'], ['barrel', 'crate_bs'], ['crate_long', 'sack'], ['crate_open', 'barrel'], ['sack', 'crate_s', 'crate_s']],
    flags: ['flag_yellow', 'flag_blue'],
  },
};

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
