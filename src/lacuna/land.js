// Lacuna (Chapter 2), engine phase 1: the land.
//
// A square land 512 m across, cut into 64 m chunks (8 by 8). Everything on it is worked out from a seed and the
// chunk's own coordinates, so a chunk comes out the same on the server and in every browser, whenever and in
// whatever order it is made: a browser only ever builds the chunks near its player (streaming), the server
// only the ones near someone.
//
// What is where (working layout for the test land):
//   - Sunmere, the first town, in the middle: a paved plaza, rings of houses, four roads out to the edges.
//   - The Wakewood (the opening forest) to the west: dense trees.
//   - Meadows with groves elsewhere, a lake to the south-east, rocky ground to the north.
//
// Collisions use a spatial hash (8 m cells): a body only ever looks at the few cells it overlaps, never at
// every tree on the land. This is simulation code: no Math.sin/cos/atan2/hypot/pow/random (see sim/dmath.js).
import { makeRng } from '../sim/rng.js';
import { dCos, dSin, dHypot, dAtan2 } from '../sim/dmath.js';
import { FOOTPRINTS } from './footprints.js';

/**
 * (1.5.1) What a body can step up onto without jumping: a stair, a doorstep, a low block. (It was 0.15 m: every
 * stair was a wall.) Shared by standing (groundAt), walls (pushOut) and the buildings' real shapes (footprints.js).
 */
export const STEP_UP = 0.62;
const SHAPES = new Map();
/** (1.5.1) A building model's real shape (footprints.js), decoded once: per cell, its floor and its top, in model units. */
function shapeOf(id) {
  if (!FOOTPRINTS[id]) return null;
  if (!SHAPES.has(id)) {
    const f = FOOTPRINTS[id], dec = (b64) => { const s = atob(b64), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; };
    SHAPES.set(id, { ...f, lowQ: dec(f.low), highQ: dec(f.high) });
  }
  return SHAPES.get(id);
}
/** (1.5.1) A building placed in its footprint (fw by fd metres) gets its model's shape at the scale it is drawn. */
function giveShape(ob, id, fw, fd) {
  const s = shapeOf(id);
  if (!s) return;
  const k = Math.min(fw / s.sx, fd / s.sz);
  ob.hf = { s, k, m: (s.sy * k) / 250 }; // m: metres per step of the stored heights
}
/** (1.5.1) The cell of a shaped building under (x, z), or -1 off its footprint. */
function hfCell(ob, x, z) {
  const { s, k } = ob.hf;
  const c = dCos(ob.rot), sn = dSin(ob.rot), dx = x - ob.x, dz = z - ob.z;
  const lx = dx * c + dz * sn, lz = -dx * sn + dz * c;
  // drawn turned half round (its door to the street): model x and z are the local ones, reversed
  const i = Math.floor((-lx / k + s.sx / 2) / s.cell), j = Math.floor((-lz / k + s.sz / 2) / s.cell);
  return i < 0 || j < 0 || i >= s.nx || j >= s.nz ? -1 : j * s.nx + i;
}
/** (1.5.1) Whether a shaped building's cell `i` is in the way of feet at `y`: a wall below its top, or a floor too high to step to. */
function hfSolid(ob, i, y) {
  const { s, m } = ob.hf, base = ob.base || 0;
  if (s.lowQ[i] === 255) return y < base + s.highQ[i] * m - 0.15;
  return base + s.lowQ[i] * m > y + STEP_UP;
}

export const LAND = { size: 512, chunk: 64, cell: 8, seed: 20261126 };
export const HALF = LAND.size / 2;
export const CHUNKS = LAND.size / LAND.chunk; // chunks along a side
const CELLS = LAND.size / LAND.cell; // hash cells along a side

export const TOWN = { x: 0, z: 0, plaza: 14, r: 44 }; // Sunmere
// (0.99.20) the Adventurers' Guild on the plaza's north side, and its reading crystal in the yard before it
const GUILD_A = -1.84;
export const GUILD = { x: TOWN.x + dCos(GUILD_A) * 21.5, z: TOWN.z + dSin(GUILD_A) * 21.5, a: GUILD_A, hw: 4.4, hd: 3.4 };
export const CRYSTAL = { x: TOWN.x + dCos(GUILD_A) * 16, z: TOWN.z + dSin(GUILD_A) * 16, a: GUILD_A, r: 0.7 };
export const LAKE = { x: 132, z: 118, r: 26 };
/** (1.5.1) The old rowan, in the heart of the Wakewood (Sorrel's tale): a great tree, kept clear of the forest round it. */
export const OLD_ROWAN = { x: -141.6, z: -33.2, r: 0.9 };
/** (1.5.1) The shepherds' cairn on the north stones (the Ninth Hand's first contract): someone has carved it. */
export const CAIRN = { x: 18, z: -152, r: 0.75, top: 2.6 };
// (0.99.21) the Iron Hounds' training ground, outside Sunmere's east gate: a ring of posts (Rowan's) and a range of
// three targets at 8, 16 and 24 m from the shooting line (Juni's). Packed earth: nothing grows there, no beast lives there.
export const TRAINING = {
  x0: 46, x1: 90, z0: 11, z1: 32,
  ring: { x: 54, z: 25, r: 2.4 },
  line: { x: 60, z: 16 },
  targets: [{ x: 68, z: 13 }, { x: 76, z: 17.5 }, { x: 84, z: 21 }], // staggered: the near ones never block the far one
};
// (0.99.24) the plaza's well (the days with the Hounds: water for Ilse)
export const WELL = { x: 6, z: 4.5, r: 0.85 };
// (1.0) the old watchtower on the north ridge, on the stony ground (Quest 6): solid, and nothing grows on it
export const WATCHTOWER = { x: 62, z: -205, hw: 2.4, hd: 2.4 };
export const inTraining = (x, z, pad = 0) => x > TRAINING.x0 - pad && x < TRAINING.x1 + pad && z > TRAINING.z0 - pad && z < TRAINING.z1 + pad;
/** Every post of the training ground: four round the ring, then the three targets (the order the sim makes them in). */
export function trainingPosts() {
  const R = TRAINING.ring;
  const out = [];
  for (let i = 0; i < 4; i++) out.push({ x: R.x + dCos((i * Math.PI) / 2) * R.r, z: R.z + dSin((i * Math.PI) / 2) * R.r, ring: true });
  for (const t of TRAINING.targets) out.push({ x: t.x, z: t.z, ring: false });
  return out;
}
export const GLADE = { x: -150, z: 34, r: 11 }; // (phase 2) where the hero wakes, in the Wakewood: open grass, no beasts near
export const ROAD_W = 3.2; // half the width of a road

/** A number in [0, 1) from two integers and a seed (the same everywhere). */
export function hash2(x, z, seed) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263) + Math.imul(seed | 0, 1103515245)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Smooth value noise in [0, 1), one feature every `1` unit. */
export function noise(x, z, seed) {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = x - ix, fz = z - iz;
  const sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz, seed), b = hash2(ix + 1, iz, seed), c = hash2(ix, iz + 1, seed), d = hash2(ix + 1, iz + 1, seed);
  return a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz;
}

/** The four roads: from the town out to each edge, gently winding. Distance from (x, z) to the nearest. */
export function roadDist(x, z) {
  const ew = Math.abs(z - 7 * dSin(x / 37)); // east-west road
  const ns = Math.abs(x - 6 * dSin(z / 41 + 1)); // north-south road
  return Math.min(ew, ns);
}

/** What the ground is at (x, z): for placing things here, and for colouring the ground in the renderer. */
export function groundAt(x, z, seed = LAND.seed) {
  const town = dHypot(x - TOWN.x, z - TOWN.z);
  if (town < TOWN.plaza) return 'plaza';
  if (dHypot(x - (CRYSTAL.x + GUILD.x) / 2, z - (CRYSTAL.z + GUILD.z) / 2) < 6.2) return 'plaza'; // the Guild's yard, paved
  if (dHypot(x - GLADE.x, z - GLADE.z) < GLADE.r) return 'glade';
  if (inTraining(x, z)) return 'yard';
  if (dHypot(x - LAKE.x, z - LAKE.z) < LAKE.r) return 'water';
  if (dHypot(x - LAKE.x, z - LAKE.z) < LAKE.r + 3) return 'shore';
  if (roadDist(x, z) < ROAD_W) return town < TOWN.r + 4 ? 'street' : 'road';
  if (town < TOWN.r) return 'town';
  // (1.4.2) the stony south begins along a wandering line, not at z = -150 exactly
  const edge = -150 + (noise(x / 60, 0.5, seed + 13) - 0.5) * 50 + (noise(x / 17, z / 17, seed + 14) - 0.5) * 14;
  return forest(x, z, seed) > 0.55 ? 'forest' : z < edge ? 'stony' : 'meadow';
}

// ---- (1.5) the lie of the land: hills. One function, the same on the server and in every browser (it is all the sim
// needs to know about height). Rolling hills everywhere, rougher in the stony north, rising into a rim at the land's
// edge, and a hill under the watchtower; flattened where people built (Sunmere, the training ground, the glade, the
// lake's shore), and the roads follow a gentler line than the hills round them (cut into the slopes).
const ss = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const HILLS = { big: 8, mid: 2.3, small: 0.4, rim: 16, tower: 7 };
/** How high the land is at (x, z), in metres (0 in town). */
export function heightAt(x, z, seed = LAND.seed) {
  const n1 = noise(x / 110, z / 110, seed + 21) - 0.5, n2 = noise(x / 42, z / 42, seed + 22) - 0.5, n3 = noise(x / 15, z / 15, seed + 23) - 0.5;
  const north = ss(-120, -175, z); // the stony ground is rougher
  let full = n1 * 2 * HILLS.big + n2 * 2 * HILLS.mid * (1 + north * 0.5) + n3 * 2 * HILLS.small * (1 + north);
  const low = n1 * 2 * HILLS.big * 0.55; // the roads' line: only the longest swells
  // the rim: the land rises toward its edge (a natural end to the world)
  const edge = Math.max(Math.abs(x), Math.abs(z));
  const re = (edge - 200) / 56;
  const rim = edge > 200 ? re * re * HILLS.rim : 0;
  full += rim;
  // the watchtower's hill (its top flat enough to stand the tower on)
  const tw = dHypot(x - WATCHTOWER.x, z - WATCHTOWER.z);
  const towerBump = HILLS.tower * (1 - ss(7, 42, tw));
  full += towerBump;
  // roads: the gentler line along them, blending into the hills over a few metres either side
  const rd = roadDist(x, z);
  let h = low + rim + towerBump + (full - low - rim - towerBump) * ss(ROAD_W + 1, ROAD_W + 12, rd);
  if (rd >= ROAD_W + 12) h = full;
  // flat where people built (and the lake's shore at the water)
  const town = ss(TOWN.r + 3, TOWN.r + 30, dHypot(x - TOWN.x, z - TOWN.z));
  const tdx = Math.max(TRAINING.x0 - x, 0, x - TRAINING.x1), tdz = Math.max(TRAINING.z0 - z, 0, z - TRAINING.z1);
  const train = ss(3, 22, dHypot(tdx, tdz));
  const glade = ss(GLADE.r + 2, GLADE.r + 22, dHypot(x - GLADE.x, z - GLADE.z));
  const ld = dHypot(x - LAKE.x, z - LAKE.z), lake = ss(LAKE.r + 3, LAKE.r + 24, ld);
  // (1.5.1) the lake has a bed: shallow at the edge (wade in), deep enough to swim further out
  const bed = ld < LAKE.r ? WATER.deep * (1 - ss(LAKE.r - 14, LAKE.r - 1, ld)) : 0;
  return h * Math.min(town, train, glade, lake) - bed;
}
/** (1.5.1) The lake's water: its surface, how deep a body floats in it, and how deep the bed goes at the middle. */
export const WATER = { y: 0.06, float: 0.6, deep: 2.2 };
/** (1.5.1) Whether (x, z) is in the lake (its water, not its shore). */
export function inLake(x, z) { return dHypot(x - LAKE.x, z - LAKE.z) < LAKE.r - 0.3; }
/** (1.5) The building each of Sunmere's houses is (its KayKit model), and how tall that is for its footprint: its
 * walls rise to `eave`, its roof to `ridge` (a hip roof, highest along the middle). Shared by the sim (you can stand
 * on a roof) and the renderer (which draws that building). Sizes: the models' own proportions (x, height, z). */
export const TOWN_SET = ['tavern_yellow', 'home_a_blue', 'church_blue', 'home_b_yellow', 'windmill_yellow', 'home_a_green'];
const BUILD_DIMS = { tavern_yellow: [384, 458, 437], home_a_blue: [259, 305, 280], church_blue: [337, 539, 378], home_b_yellow: [287, 419, 360], windmill_yellow: [369, 328, 260], home_a_green: [259, 305, 280], barracks_red: [472, 537, 513] };
export function houseHeights(h) {
  const d = BUILD_DIMS[h.id] || BUILD_DIMS.home_a_blue;
  const k = Math.min((h.hw * 2 + 0.3) / d[0], (h.hd * 2 + 0.3) / d[2]);
  const ridge = d[1] * k;
  return { eave: Math.max(2.2, ridge * 0.5), ridge };
}
/** (1.5) The height of a solid thing's top at (x, z), if it can be stood on there (a rock, a roof), or undefined. */
export function topAt(ob, x, z) {
  if (ob.hf) {
    // (1.5.1) a shaped building: its floor here (a step, a platform), or its top where it is solid (a roof)
    const i = hfCell(ob, x, z);
    if (i < 0) return undefined;
    const { s, m } = ob.hf, base = ob.base || 0;
    if (s.lowQ[i] === 255) return base + s.highQ[i] * m;
    return s.lowQ[i] > 0 ? base + s.lowQ[i] * m : undefined;
  }
  if (ob.shape === 'box') {
    if (ob.eave === undefined) return undefined;
    const c = dCos(ob.rot), s = dSin(ob.rot), dx = x - ob.x, dz = z - ob.z;
    const lx = (dx * c + dz * s) / ob.hw, lz = (-dx * s + dz * c) / ob.hd;
    const m = Math.max(Math.abs(lx), Math.abs(lz));
    if (m > 1) return undefined;
    return ob.base + ob.eave + (ob.ridge - ob.eave) * (1 - m);
  }
  if (ob.top === undefined) return undefined;
  return dHypot(x - ob.x, z - ob.z) < ob.r * 0.8 ? (ob.base || 0) + ob.top : undefined;
}

/** How wooded (x, z) is, 0 to 1: the Wakewood to the west, groves elsewhere. */
export function forest(x, z, seed = LAND.seed) {
  const groves = noise(x / 46, z / 46, seed + 7) * 0.75 + noise(x / 13, z / 13, seed + 9) * 0.25;
  const west = x < -70 ? Math.min(1, (-70 - x) / 60) : 0; // the Wakewood
  return Math.min(1, groves * (1 - west) + west * (0.78 + groves * 0.3));
}

/** Sunmere's houses: rings round the plaza, never on a street. The same list everywhere. */
export function townHouses(seed = LAND.seed) {
  const out = [];
  const rings = [{ r: 21, n: 10 }, { r: 33, n: 15 }];
  for (const [ri, ring] of rings.entries()) {
    for (let i = 0; i < ring.n; i++) {
      const a = (i / ring.n) * Math.PI * 2 + ri * 0.21 + 0.09;
      const x = TOWN.x + dCos(a) * ring.r, z = TOWN.z + dSin(a) * ring.r;
      if (roadDist(x, z) < ROAD_W + 4.2) continue; // leave the streets open
      if (dHypot(x - GUILD.x, z - GUILD.z) < 9) continue; // the Guild stands here
      const big = hash2(i, ri, seed + 31) < 0.3;
      const v = Math.floor(hash2(i, ri, seed + 37) * 1000);
      out.push({ kind: 'house', shape: 'box', x, z, hw: big ? 3.2 : 2.5, hd: big ? 2.6 : 2.1, rot: a + Math.PI / 2, r: big ? 4.2 : 3.3, v, id: TOWN_SET[v % TOWN_SET.length] });
    }
  }
  out.push({ kind: 'house', guild: true, id: 'barracks_red', shape: 'box', x: GUILD.x, z: GUILD.z, hw: GUILD.hw, hd: GUILD.hd, rot: GUILD.a + Math.PI / 2, r: 5.6, v: 0 });
  for (const h of out) Object.assign(h, houseHeights(h), { base: 0 }); // (1.5) walls and a roof you can stand on
  return out;
}

/**
 * (1.5.1) Sunmere furnished: KayKit's props (models/kk_props.glb) by the houses, the Guild, the training ground and
 * the lake. Each is { id, x, z, rot, s, r, top }: r the solid round it (0: not solid), top how high it can be stood
 * on. Part of the land (the server's too), so where you can walk is the same for everyone.
 */
export const PROP_SCALE = 4.4;
const PROP_H = { barrel: 0.21, crate: 0.21, crate_s: 0.14, crate_b: 0.21, crate_long: 0.15, crate_open: 0.2, sack: 0.06, bucket: 0.11, arrows: 0.23, lumber: 0.21, stone: 0.28, barrow: 0.19, rack: 0.24, target: 0.3, tent: 0.52, flag_red: 0.28, pallet: 0.08, ladder: 0.77, lily: 0.02 };
const PROP_R = { barrel: 0.45, crate: 0.5, crate_s: 0.32, crate_b: 0.5, crate_long: 0.6, crate_open: 0.55, sack: 0.3, bucket: 0.3, arrows: 0.3, lumber: 1.1, stone: 0.85, barrow: 0.7, rack: 0.4, target: 0.45, tent: 1.1, flag_red: 0.15, pallet: 0.6, ladder: 0, lily: 0 };
const HOUSE_HOME = { x: -18, z: 10.8 }; // (story.js) the Hounds' lodging: the house nearest here
const SETS = [['barrel', 'barrel', 'crate'], ['sack', 'sack', 'barrow'], ['lumber', 'crate_long'], ['bucket', 'barrel'], ['crate', 'crate_s', 'sack'], ['crate_open', 'barrel', 'pallet']];
/** (1.5.4) Old Benno's, by the east road: where his goat Duchess is tied once she is home (tales.js) */
export const GOAT_HOME = { x: 117.5, z: -9 };
export function townProps(houses, seed = LAND.seed) {
  const out = [];
  const put = (id, x, z, rot, scale = 1) => (id !== 'lily' && roadDist(x, z) < ROAD_W + 0.6) || out.push({ id, x, z, rot, s: PROP_SCALE * scale, r: (PROP_R[id] || 0) * scale, top: PROP_R[id] && PROP_H[id] * PROP_SCALE * scale <= 1.05 ? PROP_H[id] * PROP_SCALE * scale : undefined });
  for (const [i, h] of houses.entries()) {
    if (h.guild) continue;
    // beside the house, against one of its side walls (the door faces the plaza: the sides are out of everyone's way)
    const a = dAtan2(h.z - TOWN.z, h.x - TOWN.x), tx = -dSin(a), tz = dCos(a), ix = -dCos(a), iz = -dSin(a);
    if (dHypot(h.x - HOUSE_HOME.x, h.z - HOUSE_HOME.z) < 3) continue; // the Hounds' lodging has its woodpile
    const side = hash2(i, 3, seed + 71) < 0.5 ? 1 : -1, set = SETS[Math.floor(hash2(i, 5, seed + 73) * SETS.length)];
    set.forEach((id, k) => {
      const along = h.hw + 0.55 + (PROP_R[id] || 0.4), back = (k - (set.length - 1) / 2) * 1.15 - h.hd * 0.1;
      put(id, h.x + tx * side * along + ix * back, h.z + tz * side * along + iz * back, a + hash2(i, k, seed + 79) * 1.2);
    });
  }
  // the Guild: its banners either side of the great door, a rack of practice blades and a bucket of arrows
  {
    const ux = dCos(CRYSTAL.a), uz = dSin(CRYSTAL.a), at = (back, side) => [CRYSTAL.x + ux * back - uz * side, CRYSTAL.z + uz * back + ux * side];
    for (const sd of [-2.6, 2.6]) put('flag_red', ...at(0.4, sd), CRYSTAL.a + Math.PI / 2, 2.2); // (flanking the way in, well clear of the wall: you walk past them, not squeeze)
    put('rack', ...at(0.0, -4.6), CRYSTAL.a + Math.PI);
    put('arrows', ...at(-0.1, -5.4), 0.4);
  }
  // the training ground: racks by the ring, arrows by the line, the Hounds' tent and their lumber at the edge
  put('rack', TRAINING.ring.x - 3.6, TRAINING.ring.z - 2.4, 0.3);
  put('rack', TRAINING.ring.x - 3.9, TRAINING.ring.z - 0.9, 0.1);
  put('arrows', TRAINING.line.x - 1.6, TRAINING.line.z - 1.4, 0.2);
  put('arrows', TRAINING.line.x - 2.2, TRAINING.line.z - 0.8, 1.1);
  // (the far corner, past the targets: out of the way of every scene played here)
  put('tent', TRAINING.x1 - 4.0, TRAINING.z1 - 3.0, 2.4);
  put('crate', TRAINING.x1 - 7.0, TRAINING.z1 - 1.8, 0.2);
  put('barrel', TRAINING.x1 - 7.9, TRAINING.z1 - 2.6, 0);
  put('lumber', TRAINING.x0 + 3.0, TRAINING.z0 + 2.0, 1.4);
  // the watchtower: what the Unbound left (stone, crates), at its foot
  put('stone', WATCHTOWER.x + 5.6, WATCHTOWER.z + 3.2, 0.5);
  put('crate_b', WATCHTOWER.x - 4.6, WATCHTOWER.z + 3.6, 0.9);
  put('crate_s', WATCHTOWER.x - 5.4, WATCHTOWER.z + 2.8, 0.3);
  // (1.5.4) Old Benno's, by the east road: a barrel and a crate by the stake his goat is tied to
  put('barrel', GOAT_HOME.x + 2.6, GOAT_HOME.z - 1.2, 0.4);
  put('crate', GOAT_HOME.x + 2.4, GOAT_HOME.z + 0.4, 0.7);
  // Brightwater: lilies on the lake, near its edge (on the water: not solid)
  for (let k = 0; k < 14; k++) {
    const a = hash2(k, 1, seed + 83) * 6.283, d = LAKE.r - 4 - hash2(k, 2, seed + 89) * 6;
    put('lily', LAKE.x + dCos(a) * d, LAKE.z + dSin(a) * d, a * 3, 1.2 + hash2(k, 3, seed + 97) * 0.8);
  }
  return out;
}

/** Which chunk (cx, cz from 0 to CHUNKS - 1) holds (x, z), and the chunk's index. */
export function chunkOf(x, z) {
  const cx = Math.max(0, Math.min(CHUNKS - 1, Math.floor((x + HALF) / LAND.chunk)));
  const cz = Math.max(0, Math.min(CHUNKS - 1, Math.floor((z + HALF) / LAND.chunk)));
  return { cx, cz, i: cz * CHUNKS + cx };
}

/** Enemy kinds of the test land (placeholder beasts: real ones come with phase 2). */
// (0.99.22) hp and dmg are tuned for a hero with no Link (it sleeps until the story wakes it): a third of what they
// were when they were tuned for Eternal level 10 in every slot
export const BEASTS = {
  wolf: { name: 'Mossback Wolf', speed: 5.0, aggro: 11, leash: 30, r: 0.6, where: 'forest', hp: 140, dmg: 14, every: 1.3, xp: 12 },
  hog: { name: 'Thornhog', speed: 4.2, aggro: 8, leash: 24, r: 0.7, where: 'meadow', hp: 190, dmg: 12, every: 1.5, xp: 14 },
  golem: { name: 'Cairn Golem', speed: 2.8, aggro: 9, leash: 20, r: 1.0, where: 'stony', hp: 500, dmg: 32, every: 2.1, xp: 30 },
  // (0.99.21) not a beast: the training ground's posts and targets (they never move, fight back or fall)
  dummy: { name: 'Training Post', speed: 0, aggro: 0, leash: 0, r: 0.45, where: 'none', hp: 5000, dmg: 0, every: 99, xp: 0, post: true },
};

/** The land: chunks made on demand, and a spatial hash of everything solid on what has been made. */
export class Land {
  /** flat: no hills (the tests of moving and fighting, which measure heights from the ground at 0). */
  constructor(seed = LAND.seed, { flat = false } = {}) {
    this.seed = seed;
    this.flat = flat;
    this.chunks = new Array(CHUNKS * CHUNKS).fill(null);
    this.cells = new Array(CELLS * CELLS).fill(null);
    this.stamp = 0;
    this.houses = townHouses(seed);
    // The lake is one big solid circle, in the hash from the start (it spans several chunks).
    this.insert({ kind: 'water', shape: 'circle', x: LAKE.x, z: LAKE.z, r: LAKE.r - 1.2 });
    // (1.5.1) the Telling Glass stands inside the Guild hall now (its scenes are played there): nothing in the yard
    this.insert({ kind: 'well', shape: 'circle', x: WELL.x, z: WELL.z, r: WELL.r }); // (0.99.24) the plaza's well
    const tower = { kind: 'tower', id: 'tower_a_yellow', shape: 'box', x: WATCHTOWER.x, z: WATCHTOWER.z, hw: WATCHTOWER.hw, hd: WATCHTOWER.hd, rot: 0, r: 3.4, base: this.heightAt(WATCHTOWER.x, WATCHTOWER.z) }; // (1.0) the watchtower
    if (!flat) giveShape(tower, tower.id, WATCHTOWER.hw * 2 + 0.4, WATCHTOWER.hd * 2 + 0.4); // (1.5.1) its real shape
    this.insert(tower);
    if (!flat) for (const h of this.houses) giveShape(h, h.id, h.hw * 2 + 0.3, h.hd * 2 + 0.3); // (1.5.1) walls, steps and a roof where the model has them
    // (1.5.1) the town's things (barrels, crates, racks...): solid, and the low ones can be stood on
    if (!flat) this.insert({ kind: 'tree', shape: 'circle', x: OLD_ROWAN.x, z: OLD_ROWAN.z, r: OLD_ROWAN.r, old: true }); // (1.5.1) the old rowan
    if (!flat) this.insert({ kind: 'cairn', shape: 'circle', x: CAIRN.x, z: CAIRN.z, r: CAIRN.r, top: CAIRN.top, base: this.heightAt(CAIRN.x, CAIRN.z) }); // (1.5.1) the carved cairn
    this.props = flat ? [] : townProps(this.houses, seed);
    for (const p of this.props) {
      p.base = p.id === 'lily' ? 0.06 : this.heightAt(p.x, p.z);
      if (p.r > 0) this.insert({ kind: 'prop', shape: 'circle', x: p.x, z: p.z, r: p.r, top: p.top, base: p.base, prop: p.id });
    }
  }

  /** (1.5) The land's height here (0 everywhere on a flat test land). */
  heightAt(x, z) {
    return this.flat ? 0 : heightAt(x, z, this.seed);
  }

  /** The chunk at (cx, cz), made the first time it is asked for. */
  chunk(cx, cz) {
    const i = cz * CHUNKS + cx;
    if (!this.chunks[i]) {
      this.chunks[i] = this.makeChunk(cx, cz);
      for (const o of this.chunks[i].solid) this.insert(o);
    }
    return this.chunks[i];
  }

  /** Make every chunk now (the server and the tests: 64 chunks take a few milliseconds). */
  all() {
    for (let cz = 0; cz < CHUNKS; cz++) for (let cx = 0; cx < CHUNKS; cx++) this.chunk(cx, cz);
    return this.chunks;
  }

  makeChunk(cx, cz) {
    const rng = makeRng(Math.floor(hash2(cx, cz, this.seed) * 4294967296));
    const x0 = -HALF + cx * LAND.chunk, z0 = -HALF + cz * LAND.chunk;
    const solid = [];
    const trees = [], rocks = [];
    const free = (x, z, r, gap) => solid.every((o) => o.shape === 'box' || dHypot(o.x - x, o.z - z) > o.r + r + gap) && !this.housesNear(x, z, r + 1.5) && dHypot(x - WATCHTOWER.x, z - WATCHTOWER.z) > 12;
    // Trees: many tries, kept where the land is wooded enough and there is room.
    for (let k = 0; k < 220; k++) {
      const x = x0 + rng() * LAND.chunk, z = z0 + rng() * LAND.chunk, roll = rng(), size = rng(), kind = rng();
      const g = groundAt(x, z, this.seed);
      if (g !== 'forest' && g !== 'meadow' && g !== 'stony') continue;
      const want = g === 'forest' ? 0.55 : g === 'meadow' ? 0.04 : 0.02;
      if (roll > want || roadDist(x, z) < ROAD_W + 1.5 || !free(x, z, 0.5, 1.6) || dHypot(x - OLD_ROWAN.x, z - OLD_ROWAN.z) < 6 || dHypot(x - CAIRN.x, z - CAIRN.z) < 5) continue;
      const t = { kind: 'tree', shape: 'circle', x, z, r: 0.45, s: 0.8 + size * 0.7, pine: kind < (x < -70 ? 0.55 : 0.25), base: this.heightAt(x, z) };
      trees.push(t);
      solid.push(t);
    }
    // Rocks: a few everywhere, many on the stony ground.
    for (let k = 0; k < 40; k++) {
      const x = x0 + rng() * LAND.chunk, z = z0 + rng() * LAND.chunk, roll = rng(), size = rng(), turn = rng();
      const g = groundAt(x, z, this.seed);
      const want = g === 'stony' ? 0.55 : g === 'forest' || g === 'meadow' ? 0.07 : 0;
      if (roll > want || roadDist(x, z) < ROAD_W + 1 || !free(x, z, 1, 1.2) || dHypot(x - OLD_ROWAN.x, z - OLD_ROWAN.z) < 6 || dHypot(x - CAIRN.x, z - CAIRN.z) < 5) continue;
      const rk = { kind: 'rock', shape: 'circle', x, z, r: 0.5 + size * 1.0, turn: turn * 6.283 };
      rk.top = rk.r * 0.95; // (0.99.35) a rock can be stood on: its top (as drawn: a squashed dodecahedron)
      rk.base = this.heightAt(x, z); // (1.5) where the hill puts it
      rocks.push(rk);
      solid.push(rk);
    }
    const houses = this.houses.filter((h) => chunkOf(h.x, h.z).i === cz * CHUNKS + cx);
    solid.push(...houses);
    // Where beasts live (the sim makes them): further from town, more of them.
    const spawns = [];
    const far = dHypot(x0 + 32 - TOWN.x, z0 + 32 - TOWN.z);
    const n = far < 80 ? 0 : Math.min(18, 6 + Math.floor((far - 80) / 22));
    for (let k = 0; k < n * 4 && spawns.length < n; k++) {
      const x = x0 + 4 + rng() * (LAND.chunk - 8), z = z0 + 4 + rng() * (LAND.chunk - 8);
      const g = groundAt(x, z, this.seed);
      const type = g === 'forest' ? 'wolf' : g === 'meadow' ? 'hog' : g === 'stony' ? 'golem' : null;
      if (!type || !free(x, z, 1.2, 1) || spawns.some((s) => dHypot(s.x - x, s.z - z) < 4)) continue;
      if (roadDist(x, z) < 16 || dHypot(x - GLADE.x, z - GLADE.z) < 45 || inTraining(x, z, 22) || dHypot(x - WATCHTOWER.x, z - WATCHTOWER.z) < 48) continue; // (phase 2) the roads, the glade and the training ground are safe; (1.0) and the watchtower's hill is left to the Unbound
      spawns.push({ type, x, z });
    }
    return { cx, cz, x0, z0, trees, rocks, houses, solid, spawns };
  }

  housesNear(x, z, r) {
    if (dHypot(x - TOWN.x, z - TOWN.z) > TOWN.r + 8) return false;
    return this.houses.some((h) => dHypot(h.x - x, h.z - z) < h.r + r);
  }

  /** Put a solid thing in every hash cell its bounds touch. */
  insert(o) {
    const r = o.shape === 'box' ? o.hw + o.hd : o.r;
    const c0 = this.cellIdx(o.x - r), c1 = this.cellIdx(o.x + r), r0 = this.cellIdx(o.z - r), r1 = this.cellIdx(o.z + r);
    for (let rz = r0; rz <= r1; rz++)
      for (let cx = c0; cx <= c1; cx++) {
        const i = rz * CELLS + cx;
        (this.cells[i] || (this.cells[i] = [])).push(o);
      }
  }

  cellIdx(v) {
    return Math.max(0, Math.min(CELLS - 1, Math.floor((v + HALF) / LAND.cell)));
  }

  /** Everything solid within `r` of (x, z) (each once), making the chunks there if need be. */
  near(x, z, r, out = []) {
    const k0 = chunkOf(x - r, z - r), k1 = chunkOf(x + r, z + r);
    for (let cz = k0.cz; cz <= k1.cz; cz++) for (let cx = k0.cx; cx <= k1.cx; cx++) this.chunk(cx, cz);
    const s = ++this.stamp;
    const c0 = this.cellIdx(x - r), c1 = this.cellIdx(x + r), r0 = this.cellIdx(z - r), r1 = this.cellIdx(z + r);
    for (let rz = r0; rz <= r1; rz++)
      for (let cx = c0; cx <= c1; cx++) {
        const cell = this.cells[rz * CELLS + cx];
        if (!cell) continue;
        for (const o of cell) {
          if (o._s === s) continue;
          o._s = s;
          out.push(o);
        }
      }
    return out;
  }

  /**
   * (0.99.35) The ground under (x, z) for a body whose feet are at height y: the top of a rock it is over (and up to
   * a step above), or the land itself.
   */
  groundAt(x, z, y = 0) {
    // (1.5) the hill under you, or the top of something you stand on (a rock, a roof), up to a step above your feet
    let g = this.heightAt(x, z);
    for (const ob of this.near(x, z, 6, this._scratchG || (this._scratchG = []))) {
      const t = topAt(ob, x, z);
      if (t !== undefined && y >= t - STEP_UP && t > g) g = t; // (1.5.1) a step up, not a jump
    }
    this._scratchG.length = 0;
    return g;
  }

  /** Whether a body at (x, z), feet at y, is against something it could kick off (a tree, a rock's side, a wall): the
   * way out from it, or null. */
  wallAt(x, z, y, rad) {
    let best = null, bd = Infinity;
    for (const ob of this.near(x, z, rad + 2, this._scratchW || (this._scratchW = []))) {
      if (ob.kind === 'water' || ob.kind === 'crystal') continue;
      if (ob.hf) {
        // (1.5.1) a shaped building: the nearest solid cell round you, and away from it
        for (let a = 0; a < 8; a++) {
          const ax = dCos(a * 0.785398), az = dSin(a * 0.785398), d = rad + 0.3;
          const i = hfCell(ob, x + ax * d, z + az * d);
          if (i >= 0 && hfSolid(ob, i, y) && 0.3 < bd) { bd = 0.3; best = { nx: -ax, nz: -az }; }
        }
        continue;
      }
      { const t = topAt(ob, x, z); if (t !== undefined ? y >= t - 0.15 : ob.top !== undefined && y >= (ob.base || 0) + ob.top - 0.15) continue; }
      let nx, nz, gap;
      if (ob.shape === 'box') {
        const c = dCos(ob.rot), s = dSin(ob.rot), dx = x - ob.x, dz = z - ob.z;
        const lx = dx * c + dz * s, lz = -dx * s + dz * c;
        const cx = Math.max(-ob.hw, Math.min(ob.hw, lx)), cz = Math.max(-ob.hd, Math.min(ob.hd, lz));
        const ex = lx - cx, ez = lz - cz, d = dHypot(ex, ez) || 1e-6;
        gap = d - rad;
        nx = ((ex / d) * c - (ez / d) * s); nz = ((ex / d) * s + (ez / d) * c);
      } else {
        const dx = x - ob.x, dz = z - ob.z, d = dHypot(dx, dz) || 1e-6;
        gap = d - ob.r - rad;
        nx = dx / d; nz = dz / d;
      }
      if (gap < 0.55 && gap < bd) { bd = gap; best = { nx, nz }; }
    }
    this._scratchW.length = 0;
    return best;
  }

  /**
   * (1.5.1) Push a round body out of a shaped building's solid cells (walls, and floors too high to step onto): the
   * nearest point of each solid cell it overlaps, out by as much as it is in. True if it moved.
   */
  pushShape(o, rad, oy, ob) {
    const { s, k } = ob.hf;
    const c = dCos(ob.rot), sn = dSin(ob.rot);
    let lx = (o.x - ob.x) * c + (o.z - ob.z) * sn, lz = -(o.x - ob.x) * sn + (o.z - ob.z) * c;
    const cw = s.cell * k; // a cell, in metres
    let moved = false;
    for (let pass = 0; pass < 2; pass++) {
      // the cells under the body's square, in model order (local x and z reversed)
      const i0 = Math.max(0, Math.floor((-(lx + rad) / k + s.sx / 2) / s.cell)), i1 = Math.min(s.nx - 1, Math.floor((-(lx - rad) / k + s.sx / 2) / s.cell));
      const j0 = Math.max(0, Math.floor((-(lz + rad) / k + s.sz / 2) / s.cell)), j1 = Math.min(s.nz - 1, Math.floor((-(lz - rad) / k + s.sz / 2) / s.cell));
      let any = false;
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          if (!hfSolid(ob, j * s.nx + i, oy)) continue;
          // the cell's square in local metres
          const xa = -((i + 1) * s.cell - s.sx / 2) * k, za = -((j + 1) * s.cell - s.sz / 2) * k;
          const qx = Math.max(xa, Math.min(xa + cw, lx)), qz = Math.max(za, Math.min(za + cw, lz));
          let ex = lx - qx, ez = lz - qz, d = dHypot(ex, ez);
          if (d >= rad) continue;
          if (d < 1e-6) { ex = lx - (xa + cw / 2); ez = lz - (za + cw / 2); d = dHypot(ex, ez) || 1e-6; lx += (ex / d) * (rad + cw / 2 - d); lz += (ez / d) * (rad + cw / 2 - d); }
          else { lx += (ex / d) * (rad - d); lz += (ez / d) * (rad - d); }
          any = moved = true;
        }
      if (!any) break;
    }
    if (moved) { o.x = ob.x + lx * c - lz * sn; o.z = ob.z + lx * sn + lz * c; }
    return moved;
  }

  /** Push a round body (o.x, o.z, radius rad) out of anything solid, and keep it on the land. */
  pushOut(o, rad) {
    // (1.5) heights are the land's own now (hills): a body given no height stands on the ground where it is. (It
    // counted as height 0, so in a hollow every rock's top was under its feet and it walked through them.)
    const oy = o.y !== undefined ? o.y : this.heightAt(o.x, o.z);
    const near = this.near(o.x, o.z, rad + 1, this._scratch || (this._scratch = []));
    let pushed = false;
    for (const ob of near) {
      const dx = o.x - ob.x, dz = o.z - ob.z;
      if (ob.kind === 'water' && o.swim !== undefined) continue; // (1.5.1) a player swims; beasts and townsfolk keep to the shore
      if (ob.hf) { if (this.pushShape(o, rad, oy, ob)) pushed = true; continue; } // (1.5.1) its real walls and steps
      if (ob.shape === 'box') {
        if (ob.eave !== undefined && oy >= ob.base + ob.eave - STEP_UP && topAt(ob, o.x, o.z) !== undefined && oy >= topAt(ob, o.x, o.z) - STEP_UP) continue; // (1.5) on the roof: over it, not into it
        const c = dCos(ob.rot), s = dSin(ob.rot);
        const lx = dx * c + dz * s, lz = -dx * s + dz * c;
        const cx = Math.max(-ob.hw, Math.min(ob.hw, lx)), cz = Math.max(-ob.hd, Math.min(ob.hd, lz));
        let nx = lx - cx, nz = lz - cz;
        let d = dHypot(nx, nz);
        if (d >= rad) continue;
        if (d < 1e-6) {
          const px = ob.hw - Math.abs(lx), pz = ob.hd - Math.abs(lz);
          if (px < pz) { nx = lx < 0 ? -1 : 1; nz = 0; d = -px; } else { nx = 0; nz = lz < 0 ? -1 : 1; d = -pz; }
        } else { nx /= d; nz /= d; }
        const push = rad - d;
        o.x += (nx * c - nz * s) * push;
        o.z += (nx * s + nz * c) * push;
        pushed = true;
      } else {
        if (ob.top !== undefined && oy >= (ob.base || 0) + ob.top - STEP_UP) continue; // (0.99.35) above a rock: over it, not into it ((1.5.1) or a step from its top)
        const d = dHypot(dx, dz), min = ob.r + rad;
        if (d >= min) continue;
        if (d < 1e-6) { o.x += min; pushed = true; continue; }
        o.x = ob.x + (dx / d) * min;
        o.z = ob.z + (dz / d) * min;
        pushed = true;
      }
    }
    near.length = 0;
    const edge = HALF - 2;
    if (o.x < -edge) o.x = -edge; else if (o.x > edge) o.x = edge;
    if (o.z < -edge) o.z = -edge; else if (o.z > edge) o.z = edge;
    return pushed;
  }
}
