// (2.107.0) The Sleeping Blade, floor by floor. Ko Ko, 30 December 2026: "echo rift is completely different from what i wanted, so is sword ... focus on the dungeon aspect, pay attention to the map and how enemies spawn in
// clumps as the player enter new rooms, trying to fill the gauge to reach 100% to enter the boss room. Also they were supposed to be the same idea, so you can merge them, while removing the entry requirement ... i was
// thinking this should be a solo mode as there will be a leaderboard of who can reach the highest floor that players will strive for."
//
// One dungeon in place of the Echo Rift (sim/echorun.js) and the Sleeping Blade's halls (sim/spirit.js). A floor:
// - Rooms and the ways between them, cut out of the dark (floorPlan). The same for everybody who comes to that floor, so it can be learnt and its times compared.
// - Nobody is there until you walk in. Then they come up in clumps, and when those are nearly down, the room's next clumps. Strong ones wait in the rooms marked on the map.
// - Every one that falls fills the gauge. There are more of them than it needs (FLOORS.spare), so a room can be left out: which one is yours to choose.
// - Full, and the blade takes you to whoever it could not finish. The clock has been running all along: five minutes, three stars under half of it.
// - Alone, always. Its strength is its own and never moves with the hero (2.56.0's rule). Every fifth floor's boss is a wall, every tenth's a bigger one ("i want there to be walls for players to hit and strive to overcome").
//
// A floor is a delve (world.js) with `realm` and `floor` set, as the halls were: a copy of its own on the server world.
import { ENEMIES } from './defs.js';
import { dCos, dSin, dHypot } from './dmath.js';
import { makeRng } from './rng.js';
import { G_POOL, G_TUNE, gLowHp } from './gauntlet.js';
import { FIELD_BOSSES, fieldKind } from './fieldboss.js';
import { ELITE } from './endgame.js';
import { MAPS, buildMap } from './maps.js';
import { dayOf } from './bosshall.js';

export const FLOORS = {
  n: 100, minLevel: 10, rise: 60, from: 10, to: 200, // the first sixty climb from level 10 to 200; the forty past them stay at 200 and only grow harder: nobody is meant to see the end of them soon
  limit: 300, stars: [225, 150], // seconds: the clock; two stars; three
  spare: 1.36, // there are this many times as many (by what they are worth) as the gauge asks for
  elite: 6, // a strong one is worth this many ordinary ones
  late: 0.07, lateDmg: 0.025, // past the sixtieth: each floor this much more health and bite again
  lives: 3, whisk: 2.4, // seconds between the gauge full and the boss's room
  crowd: 0.6, // a pack comes all at once: each bites this much as hard as it would alone
  packShare: 0.022, // each of a pack: never less health than this share of the floor's boss
  exp: 0.33, // of a field enemy's experience and gold: the fields are where a hero levels
  daily: 3, thin: 1 / 3, // full pay this many clears a day
  wall: { parry: 2, broken: 1.9 }, // at a wall a parry fills the Break this many times as fast, and a Broken boss takes this much (1.3 elsewhere): hands are the other way through, beside strength
};
/** Whose enemies stand on a floor for a hero of this level: the field nearest below it (never the Lacuna's or Caelum's). */
export function spiritFoes(level) {
  let best = null;
  for (const [id, m] of Object.entries(MAPS)) {
    if (!m || m.safe || m.lacuna || m.caelum || !(m.spawns > 8) || !m.roster) continue;
    const types = Object.keys(m.roster).filter((t) => ENEMIES[t] && !ENEMIES[t].boss);
    if (types.length < 2 || (m.level || 1) > Math.max(1, level)) continue;
    if (!best || (m.level || 1) > best.level || ((m.level || 1) === best.level && id < best.id)) best = { id, level: m.level || 1, types };
  }
  return best || { id: 'greenwood', level: 1, types: ['grunt', 'spitter'] };
}
export const floorLevel = (n) => (n >= FLOORS.rise ? FLOORS.to : FLOORS.from + Math.round(((n - 1) * (FLOORS.to - FLOORS.from)) / (FLOORS.rise - 1)));
export const floorKind = (n) => (n % 10 === 0 ? 'big' : n % 5 === 0 ? 'small' : 'plain');
export const floorStars = (n, secs) => (secs > FLOORS.limit ? 0 : secs <= FLOORS.stars[1] ? 3 : secs <= FLOORS.stars[0] ? 2 : 1);
/** The floor a hero of this level is ready for. */
export const floorFor = (level) => { let n = 1; while (n < FLOORS.rise && floorLevel(n + 1) <= level) n++; return n; };
/** What is odd about a floor: one thing each. */
export const TWISTS = {
  2: { id: 'banner', name: 'The bannerman', say: 'One in each clump glows gold. While he stands, the rest take a quarter of the damage.' },
  3: { id: 'swift', name: 'Fast on their feet', say: 'They run faster and strike sooner.' },
  4: { id: 'keepers', name: 'More strong ones', say: 'Strong enemies fill the gauge six times as fast. There are more of them here.' },
  6: { id: 'many', name: 'Crowds', say: 'Twice as many, half as tough. Bring them together.' },
  7: { id: 'volatile', name: 'They burst', say: 'Step away from each one as it falls.' },
  8: { id: 'shielded', name: 'Shields up', say: 'Every one has a shield. A parry breaks it at once.' },
  9: { id: 'banner', name: 'The bannerman', say: 'One in each clump glows gold. While he stands, the rest take a quarter of the damage.' },
};
export const floorTwist = (n) => TWISTS[n % 10] || null;
/** What each ten floors look like. */
export const FLOOR_LOOKS = ['greenwood', 'fen', 'ridge', 'keep', 'frost', 'dunes', 'hollow', 'spire', 'maw', 'sanctum'];
export const floorLook = (n) => FLOOR_LOOKS[Math.floor((n - 1) / 10) % FLOOR_LOOKS.length];
const POOL = G_POOL.filter((t) => !/^bh_/.test(t)); // (the Boss Hall's six are met there)
/** Whose room it ends in. Somebody about as strong as the floor, whom a hero of that level has met or soon will ('f_': one of the fields' named ones, fieldboss.js, drawn as tall as it is there); on the big walls the story's own. Past 60, anybody. */
const ENDS = ('f_mossback f_whitehowl f_heartwood f_mossback f_heartwood f_glassmother f_whitehowl f_unquenched f_mossback boss '
  + 'f_whitehowl f_glassmother f_unquenched boss f_unquenched f_longwatcher f_glassvoice f_whitehowl boss boss2 '
  + 'f_stormcrown f_longwatcher boss2 f_firstcap f_firstcap f_glassvoice f_drownedcaptain f_stormcrown boss2 boss3 '
  + 'herald f_drownedcaptain boss3 f_firstcap herald far_lampcalls boss3 far_heartwood f_drownedcaptain far_namecaller '
  + 'far_heartwood far_lampcalls far_stareater herald far_otherself far_namecaller far_aurel boss3 far_stareater far_stairwarden '
  + 'cinder undertow far_aurel rootmother choir stillness far_otherself cinder undertow far_oldwant').split(' ');
export const floorBoss = (n) => ENDS[n - 1] || (n % 5 ? POOL[(n * 7 + Math.floor(n / 5)) % POOL.length] : POOL[(n / 5 - 1) % POOL.length]);
/** { type, name, scale, dmg, affix, face } of one of those. */
export function floorLast(id) {
  const f = id && id.startsWith('f_') ? FIELD_BOSSES[id.slice(2)] : null; if (f) return { type: f.type, name: f.name, scale: fieldKind(id.slice(2)).scale, dmg: fieldKind(id.slice(2)).dmg, affix: /vampiric|reflective/.test(f.affix) ? null : f.affix /* (one that heals itself outlasts the clock) */, face: `boss_${id}` };
  const type = ENEMIES[id] ? id : POOL[0]; return { type, name: ENEMIES[type].name, scale: 0, dmg: (G_TUNE[type] || [1, 1])[1], affix: null, face: `boss_${type}` };
}
export const floorSays = (n) => { const k = floorKind(n), T = floorTwist(n); return k === 'big' ? 'Big wall' : k === 'small' ? 'Wall' : T ? T.name : 'Rooms'; };
// @floor-fit (tools/floorfit.mjs rewrites from here to the end marker): at some floors, how tough the crowd is and how tough the boss is; between them, a line
export const FLOOR_FIT = { 1: [0.404, 0.0871], 2: [0.172, 0.0934], 3: [0.353, 0.0994], 4: [0.668, 0.118], 5: [1.3, 0.157], 6: [2.65, 0.167], 7: [1.03, 0.172], 8: [7.06, 0.796], 9: [4.19, 1.06], 10: [10.7, 1.49], 11: [7.33, 0.889], 12: [3.13, 0.71], 13: [3.94, 0.619], 14: [4.89, 1.09], 15: [7.95, 1.05], 16: [13.9, 1.15], 17: [4.71, 1.1], 18: [3.01, 1.09], 19: [2.98, 0.898], 20: [11.7, 1.46], 21: [12.9, 1.15], 22: [4.88, 1.22], 23: [9.65, 1.38], 24: [7.02, 1.19], 25: [11.8, 1.1], 26: [9.47, 1.01], 27: [2.46, 0.434], 28: [2.29, 0.523], 29: [2.61, 0.937], 30: [8.65, 1.31], 31: [6.54, 1.56], 32: [3.42, 1.24], 33: [9.01, 0.893], 34: [3.52, 1.16], 35: [5.16, 0.978], 36: [6.33, 1.2], 37: [4.28, 1.08], 38: [3.39, 0.786], 39: [4.14, 1.21], 40: [3.4, 0.949], 41: [3.2, 0.83], 42: [3.9, 1.39], 43: [5.26, 1.15], 44: [4.75, 1.31], 45: [6.3, 1.2], 46: [9, 1.14], 47: [3.46, 0.918], 48: [5.65, 1.33], 49: [5.77, 1.17], 50: [5.71, 1.49], 51: [10.2, 1.24], 52: [2.12, 1.18], 53: [8.07, 1.49], 54: [6.45, 1.37], 55: [7.56, 1.41], 56: [6.26, 0.969], 57: [4.91, 1.06], 58: [3.4, 1.12], 59: [5.47, 1.86], 60: [11.3, 2.72] };
// @floor-fit-end
// The board is by the clock, so the paths are evened here as the bosses' ledger and the field's (ledger.js) even them elsewhere: rooms of clumps suit an Assassin and tire a Dawnwing. [crowd at EVEN_AT's levels, boss at them], on top of those.
export const EVEN_AT = [29, 74, 139];
// @floor-even (tools/floorfit.mjs --even rewrites from here to the end marker)
// (half way there and no more, and the crowd only: a hero whose blows halve at a door feels it, and a boss of 45 seconds is too short to measure anybody by)
export const FLOOR_EVEN = {
  berserker: [[0.87, 0.93, 0.77], [1, 1, 1]],
  bulwark: [[0.86, 1.01, 0.91], [1, 1, 1]],
  sharpshooter: [[1.4, 1.09, 1.05], [1, 1, 1]],
  windrunner: [[1.04, 0.7, 0.7], [1, 1, 1]],
  assassin: [[0.7, 0.7, 0.7], [1, 1, 1]],
  shadowdancer: [[0.81, 0.84, 0.9], [1, 1, 1]],
  pyromancer: [[0.91, 0.76, 0.86], [1, 1, 1]],
  frostbinder: [[0.91, 0.83, 0.74], [1, 1, 1]],
  whalesinger: [[1.09, 1.13, 1.25], [1, 1, 1]],
  soulstitcher: [[0.74, 0.82, 1.03], [1, 1, 1]],
  dawnwing: [[0.99, 1.4, 1.13], [1, 1, 1]],
  samurai: [[1.04, 1.21, 0.99], [1, 1, 1]],
  grovekeeper: [[1.11, 1.0, 1.17], [1, 1, 1]],
  leymage: [[1.01, 1.18, 1.09], [1, 1, 1]],
  corsair: [[1.05, 1.21, 1.15], [1, 1, 1]],
};
// @floor-even-end
export function floorEven(spec, level, boss) {
  const T = FLOOR_EVEN[spec]; if (!T) return 1; const L = T[boss ? 1 : 0], A = EVEN_AT; if (level <= A[0]) return L[0];
  for (let i = 1; i < A.length; i++) if (level <= A[i]) return L[i - 1] + ((L[i] - L[i - 1]) * (level - A[i - 1])) / (A[i] - A[i - 1]); return L[A.length - 1];
}
/** [the crowd's health, the boss's health] at a floor. */
export function floorFit(n) {
  const K = Object.keys(FLOOR_FIT).map(Number).sort((a, b) => a - b); if (n <= K[0]) return FLOOR_FIT[K[0]]; const late = 1 + FLOORS.late * Math.max(0, n - FLOORS.rise);
  for (let i = 1; i < K.length; i++) if (n <= K[i]) { const t = (n - K[i - 1]) / (K[i] - K[i - 1]), a = FLOOR_FIT[K[i - 1]], b = FLOOR_FIT[K[i]]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
  const L = FLOOR_FIT[K[K.length - 1]]; return [L[0] * late, L[1] * late];
}
export const WALL = { plain: 1, small: 2.4, big: 3.6 }; // a wall's boss, beside the floors round it

// ---- the ground: a grid of two-metre squares, walked on or solid
export const CELL = 2;
/** The rooms of floor `n` and the ways between: { n, W, H, x0, z0, walk (one letter a square), rooms: [{ x, z, w, h, kind, far }], links, half }. The same every time it is asked. */
const plans = new Map();
export function floorPlan(n) {
  if (plans.has(n)) return plans.get(n);
  const rng = makeRng(n * 9173 + 41), int = (a, b) => a + Math.floor(rng() * (b - a + 1)), count = Math.min(9, 5 + Math.floor(n / 14)), PX = 19, PZ = 17;
  const at = [{ i: 0, j: 0, up: -1 }], links = [], has = (i, j) => at.findIndex((r) => r.i === i && r.j === j), D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  while (at.length < count) {
    const from = rng() < 0.62 ? at.length - 1 : int(0, at.length - 1), free = D4.filter(([a, b]) => has(at[from].i + a, at[from].j + b) < 0 && Math.abs(at[from].i + a) < 3 && Math.abs(at[from].j + b) < 3);
    if (!free.length) continue; const [a, b] = free[int(0, free.length - 1)]; at.push({ i: at[from].i + a, j: at[from].j + b, up: from }); links.push([from, at.length - 1]);
  }
  // now and then a second way round, so that nobody has to walk back
  for (let q = 0; q < at.length; q++) for (const [a, b] of [[1, 0], [0, 1]]) { const o = has(at[q].i + a, at[q].j + b); if (o >= 0 && !links.some(([x, y]) => (x === q && y === o) || (x === o && y === q)) && rng() < 0.3) links.push([q, o]); }
  const size = at.map((_, i) => (i ? [int(11, 14), int(10, 12)] : [9, 9])), iLo = Math.min(...at.map((r) => r.i)), iHi = Math.max(...at.map((r) => r.i)), jLo = Math.min(...at.map((r) => r.j)), jHi = Math.max(...at.map((r) => r.j));
  const W = (iHi - iLo + 1) * PX + 4, H = (jHi - jLo + 1) * PZ + 4, G = Array.from({ length: H }, () => new Uint8Array(W)), mid = at.map((r) => [2 + (r.i - iLo) * PX + (PX >> 1), 2 + (r.j - jLo) * PZ + (PZ >> 1)]);
  const fill = (x, z, w, h, v) => { for (let b = z; b < z + h; b++) for (let a = x; a < x + w; a++) if (b > 0 && a > 0 && b < H - 1 && a < W - 1) G[b][a] = v; };
  mid.forEach(([x, z], i) => fill(x - (size[i][0] >> 1), z - (size[i][1] >> 1), size[i][0], size[i][1], 1));
  for (const [a, b] of links) { const [x1, z1] = mid[a], [x2, z2] = mid[b]; if (z1 === z2) fill(Math.min(x1, x2), z1 - 2, Math.abs(x1 - x2), 4, 1); else fill(x1 - 2, Math.min(z1, z2), 4, Math.abs(z1 - z2), 1); }
  // something to fight round: a block or two in the bigger rooms, never across a way in
  mid.forEach(([x, z], i) => { if (!i) return; const w = size[i][0], h = size[i][1]; for (const [sx, sz] of [[-1, -1], [1, 1], [1, -1], [-1, 1]]) if (rng() < 0.42 && w >= 12) fill(x + sx * 4 - 1 + (sx > 0 ? 0 : 0), z + sz * (h >= 11 ? 4 : 3) - 1, 2, h >= 12 ? 2 : 1, 0); });
  const half = CELL / 2, x0 = -W * half, z0 = -H * half, hops = at.map(() => -1); hops[0] = 0; for (let k = 0; k < at.length; k++) for (const [a, b] of links) { if (hops[a] >= 0 && (hops[b] < 0 || hops[b] > hops[a] + 1)) hops[b] = hops[a] + 1; if (hops[b] >= 0 && (hops[a] < 0 || hops[a] > hops[b] + 1)) hops[a] = hops[b] + 1; }
  const rooms = mid.map(([x, z], i) => ({ x: x0 + x * CELL + (size[i][0] % 2 ? half : 0), z: z0 + z * CELL + (size[i][1] % 2 ? half : 0), w: size[i][0] * CELL, h: size[i][1] * CELL, kind: i ? 'foes' : 'start', far: hops[i] }));
  const strong = 1 + (count > 6 ? 1 : 0) + (n % 10 === 4 ? 2 : 0); rooms.map((r, i) => [i, r.far + rng() * 0.9]).slice(1).sort((a, b) => b[1] - a[1]).slice(0, strong).forEach(([i]) => { rooms[i].kind = 'strong'; });
  const plan = { n, W, H, x0, z0, walk: G.map((r) => Array.from(r, (v) => (v ? '1' : '0')).join('')), rooms, links, r: dHypot(W * half, H * half) + 2 };
  plans.set(n, plan); if (plans.size > 24) plans.delete(plans.keys().next().value); return plan;
}
export const dunWalk = (P, x, z) => { const a = Math.floor((x - P.x0) / CELL), b = Math.floor((z - P.z0) / CELL); return b >= 0 && b < P.H && a >= 0 && a < P.W && P.walk[b][a] === '1'; };
/** The nearest spot to (x, z) a body of radius `r` can stand on. */
export function dunClamp(P, x, z, r) {
  const rr = Math.min(r, 0.95), a = Math.floor((x - P.x0) / CELL), b = Math.floor((z - P.z0) / CELL), W = (i, j) => j >= 0 && j < P.H && i >= 0 && i < P.W && P.walk[j][i] === '1'; let best = null, bd = 1e9;
  const into = (i, j) => { const lx = P.x0 + i * CELL, lz = P.z0 + j * CELL, qx = Math.max(lx + (W(i - 1, j) ? 0 : rr), Math.min(lx + CELL - (W(i + 1, j) ? 0 : rr), x)), qz = Math.max(lz + (W(i, j - 1) ? 0 : rr), Math.min(lz + CELL - (W(i, j + 1) ? 0 : rr), z)), d = dHypot(qx - x, qz - z); if (d < bd - 1e-9) { bd = d; best = { x: qx, z: qz }; } };
  if (W(a, b)) { into(a, b); return best; }
  for (let k = 1; k <= 40; k++) { for (let i = -k; i <= k; i++) for (let j = -k; j <= k; j++) if (Math.max(Math.abs(i), Math.abs(j)) === k && W(a + i, b + j)) into(a + i, b + j); if (best && bd <= k * CELL) return best; }
  return best || { x: P.rooms[0].x, z: P.rooms[0].z };
}
/** The solid squares next to where anybody walks, in as few boxes as they come to. */
export function dunBoxes(P) {
  const near = (i, j) => { for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const q = P.walk[j + b]; if (q && q[i + a] === '1') return true; } return false; };
  const S = P.walk.map((row, j) => Array.from(row, (c, i) => c === '0' && near(i, j))), out = [];
  for (let j = 0; j < P.H; j++) for (let i = 0; i < P.W; i++) {
    if (!S[j][i]) continue; let w = 1; while (i + w < P.W && S[j][i + w]) w++; let h = 1; while (j + h < P.H && S[j + h].slice(i, i + w).every(Boolean)) h++;
    // the taller way, if that takes more in
    let h2 = 1; while (j + h2 < P.H && S[j + h2][i]) h2++; let w2 = 1; while (i + w2 < P.W && Array.from({ length: h2 }, (_, k) => S[j + k][i + w2]).every(Boolean)) w2++; if (w2 * h2 > w * h) { w = w2; h = h2; }
    for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) S[j + b][i + a] = false;
    out.push({ kind: 'dunwall', shape: 'box', x: P.x0 + (i + w / 2) * CELL, z: P.z0 + (j + h / 2) * CELL, hw: w * CELL / 2, hd: h * CELL / 2, rot: 0, r: dHypot(w * CELL / 2, h * CELL / 2) });
  }
  return out;
}
export const roomAt = (P, x, z, pad = 0) => P.rooms.findIndex((q) => Math.abs(x - q.x) <= q.w / 2 - pad && Math.abs(z - q.z) <= q.h / 2 - pad);
/** The map of a floor: its rooms (room 0), or the round hall its boss waits in (room 1). */
export function buildFloorMap(D) {
  const n = D.floor, look = floorLook(n), P = D.room ? null : floorPlan(n);
  const def = { name: `The Sleeping Blade, floor ${n}`, theme: (MAPS[look] || MAPS.greenwood).theme, radius: P ? P.r : 23, level: D.lvl, levelSpan: 0, song: 'starwell', roster: {}, spawns: 0, trees: 0, rocks: P ? 0 : 4, houses: 0, boss: null, portals: [{ to: MAPS[D.from] ? D.from : 'town', angle: Math.PI }] };
  const map = buildMap('delve', { def, key: `floor:${n}:${D.room}` }); map.id = 'delve'; map.room = D.room; map.realm = true;
  if (P) { map.dun = P; map.portals = []; map.obstacles = map.obstacles.filter((o) => o.kind === 'none').concat(dunBoxes(P)); map.centre = { x: P.rooms[0].x, z: P.rooms[0].z, facing: 0 }; }
  return map;
}

// ---- the hero's record
/** { v, top (highest cleared), stars: { n: 1..3 }, best: { n: seconds }, day, runs (today's clears), clears, got (star prizes taken) }: old saves have none. */
export function cleanFloors(raw) {
  const out = { v: 1, top: 0, stars: {}, best: {}, day: 0, runs: 0, clears: 0, got: 0, taught: false }; if (!raw || typeof raw !== 'object') return out;
  const i = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.floor(Number(v) || 0)));
  out.top = i(raw.top, 0, FLOORS.n); out.day = i(raw.day, 0, 1e7); out.runs = i(raw.runs, 0, 1e6); out.clears = i(raw.clears, 0, 1e9); out.got = i(raw.got, 0, PRIZES.length); out.taught = !!raw.taught;
  for (const [k, v] of Object.entries(raw.stars && typeof raw.stars === 'object' ? raw.stars : {})) { const n = Number(k); if (Number.isInteger(n) && n >= 1 && n <= FLOORS.n && v >= 1 && v <= 3) out.stars[n] = Math.floor(v); }
  for (const [k, v] of Object.entries(raw.best && typeof raw.best === 'object' ? raw.best : {})) { const n = Number(k), s = Math.round(Number(v) * 10) / 10; if (Number.isInteger(n) && n >= 1 && n <= FLOORS.n && s > 0 && s <= FLOORS.limit) out.best[n] = s; }
  return out;
}
export const floorStarsAll = (rec) => Object.values((rec && rec.stars) || {}).reduce((a, b) => a + b, 0);
/** The highest floor a hero may walk into: the one past the highest cleared, or the one their level is ready for. */
export const floorOpen = (rec, level) => Math.min(FLOORS.n, Math.max((rec && rec.top) || 0, floorFor(level) - 1) + 1);
/** What stars add up to, once each: { at, sand, starfire, prism, ward, wishglass }. */
export const PRIZES = [
  { at: 6, sand: 10 }, { at: 15, sand: 15, starfire: 2 }, { at: 30, sand: 20, prism: 1 }, { at: 45, sand: 25, starfire: 4, ward: 1 }, { at: 60, sand: 30, prism: 2 }, { at: 80, sand: 35, starfire: 6 }, { at: 100, sand: 40, wishglass: 1 },
  { at: 120, sand: 45, starfire: 8, ward: 1 }, { at: 140, sand: 50, prism: 3 }, { at: 160, sand: 55, starfire: 10 }, { at: 180, sand: 60, wishglass: 2 }, { at: 210, sand: 70, starfire: 12, ward: 2 }, { at: 240, sand: 80, prism: 4 }, { at: 270, sand: 90, wishglass: 3 }, { at: 300, sand: 120, starfire: 20, ward: 3, wishglass: 5 },
];
/** What a clear pays, before the day's thinning. */
export const floorPay = (n, stars) => { const m = [0, 0.75, 1.1, 1.5][stars], t = 1 + ((floorLevel(n) - 10) / 190) * 19 + Math.max(0, n - FLOORS.rise) * 0.15; return { sand: Math.max(1, Math.ceil((2.4 + t * 0.6) * m)), starfire: t >= 4 ? Math.max(0, Math.round((t / 5) * m - 0.25)) : 0, chest: stars >= 2 ? 'gilded' : 'wooden' }; };
/** Which of two is better for the board: the higher floor, then the shorter time. */
export const floorBetter = (a, b) => !b || (a.n || 0) > (b.n || 0) || ((a.n || 0) === (b.n || 0) && (a.secs || 1e9) < (b.secs || 1e9));

const CLUMP = 5; // to a clump, about
export const floorMethods = {
  floorRec(p = this.player) { if (!p.floors) p.floors = cleanFloors(null); const day = dayOf(Date.now()); if (p.floors.day !== day) { p.floors.day = day; p.floors.runs = 0; } return p.floors; },
  /** Why the blade cannot be drawn now (null when it can). */
  floorWhy(p = this.player) {
    if (p.level < FLOORS.minLevel) return `The Sleeping Blade wakes at level ${FLOORS.minLevel}.`;
    if (this.mode !== 'explore' || this.trial) return 'Not here.';
    if (!this.travelHook && this.heroes.length > 1) return 'The blade takes one at a time. Go in from a game of your own, or from the server world.';
    if (p.dead) return 'Not while you are down.';
    if ((this.delve && this.delve.floor) || this.realm) return null; // from one floor into another; and the Test Realm goes where it likes
    const M = this.map && MAPS[this.map.id];
    if (this.delve || this.instanced() || !M || M.lacuna || this.map.id === 'gauntlet' || (this.depthNow && this.depthNow())) return 'The blade will not wake here. Draw it in a town or out on the road.';
    if (!this.map.safe && this.enemies.some((e) => !e.dead && !e.friendly && e.aggro && dHypot(e.x - p.x, e.z - p.z) < 16)) return 'Not in a fight: shake them off first.';
    return null;
  },
  enterFloor(n) {
    const p = this.player, why = this.floorWhy(p); if (why) { this.emit('floorNo', { why, hero: this.cur.pid }); return false; }
    const from = this.delve && this.delve.floor ? this.delve.from : this.map.id; n = Math.max(1, Math.min(this.realm ? FLOORS.n : floorOpen(this.floorRec(p), p.level), Math.floor(Number(n) || 1)));
    this.goMap('delve', from, { delve: { realm: true, solo: true, floor: n, tier: n, rooms: 2, room: 0, route: [0, 1], seed: n * 10, state: 'fight', wait: 0, clock: 0, limit: FLOORS.limit, lvl: floorLevel(n), from, boss: floorBoss(n), got: 0, need: 1, seen: '', kills: 0 } });
    return true;
  },
  floorLeave() { const D = this.delve; if (!D || !D.floor || !this.map || this.map.id !== 'delve') return; const to = MAPS[D.from] ? D.from : 'town'; if (this.travelHook) this.goMap(to, 'delve'); else this.loadMap(to, 'delve'); },
  /** The floor is walked into: its rooms are empty, and the first is quiet. */
  floorSpawn() {
    const D = this.delve, n = D.floor, T = floorTwist(n), P = this.map.dun, B = floorLast(D.boss), F = spiritFoes(D.lvl);
    for (const h of this.heroes) if (h.player) { const q = h.player; q.livesMap = 'delve'; q.bossLives = FLOORS.lives; q.bossRevive = false; q.x = q.px = P.rooms[0].x; q.z = q.pz = P.rooms[0].z; }
    const whole = (type) => { const low = gLowHp(type, D.lvl); if (low != null) return low; const q = this.spawnEnemy(type, { x: 0, z: 0, level: D.lvl }); if (!q) return 1; this.enemies = this.enemies.filter((x) => x !== q); this.events = this.events.filter((ev) => !(ev.type === 'spawn' && ev.id === q.id)); return Math.round(q.maxHp * (G_TUNE[type] || [1])[0]); };
    D.crowd0 = whole('boss'); D.boss0 = B.scale ? D.crowd0 : whole(B.type); // a boss's health at this level: what everything here is a share of (the crowd's always of the same one: a floor's crowd is not tougher for who waits behind it)
    D.foes = F.types; D.rng = this.streamRng('floor', n * 7 + 1);
    // what each room will hold: how many clumps come each time, and how many times
    const many = T && T.id === 'many' ? 2 : 1; let all = 0;
    D.plan = P.rooms.map((r) => { if (r.kind === 'start') return null; const big = r.w * r.h > 560, waves = r.kind === 'strong' ? [{ c: 1, s: 1 }, { c: big ? 2 : 1, s: T && T.id === 'keepers' ? 1 : 0 }] : [{ c: 2, s: 0 }, { c: big ? 3 : 2, s: 0 }]; for (const w of waves) { w.each = CLUMP * many; all += w.c * w.each + w.s * (FLOORS.elite - 1); } return { waves, at: -1, wait: 0 }; });
    D.need = Math.max(1, Math.round(all / FLOORS.spare)); D.got = 0; D.seen = P.rooms.map((_, i) => (i ? '0' : '2')).join(''); this.floorSee(0);
    this.emit('floorStart', { n, level: D.lvl, limit: D.limit, twist: T && T.name, say: T && T.say, boss: B.name, wall: floorKind(n) === 'plain' ? '' : floorKind(n) });
  },
  /** Room `i` is walked into: 2; the ones its ways lead to are guessed at: 1 (the map in the corner draws them faint). */
  floorSee(i) { const D = this.delve, P = this.map.dun, S = D.seen.split(''); S[i] = '2'; for (const [a, b] of P.links) { if (a === i && S[b] === '0') S[b] = '1'; if (b === i && S[a] === '0') S[a] = '1'; } D.seen = S.join(''); },
  /** A room's next clumps, each round a spot of its own, a little way off from the hero. */
  floorClumps(i) {
    const D = this.delve, P = this.map.dun, R = P.rooms[i], Q = D.plan[i], V = Q.waves[++Q.at], p = this.player, T = floorTwist(D.floor), at = [], fit = floorFit(D.floor), hp = Math.max(1, D.crowd0 * FLOORS.packShare * fit[0] * (T && T.id === 'many' ? 0.55 : 1)), bite = FLOORS.crowd * Math.min(1, 0.45 + 0.03 * D.floor) * (1 + FLOORS.lateDmg * Math.max(0, D.floor - FLOORS.rise));
    for (let c = 0; c < V.c; c++) {
      let best = null, bs = -1e9; // the best of a few throws: away from the hero, away from the other clumps
      for (let k = 0; k < 14; k++) { const x = R.x + (D.rng() - 0.5) * (R.w - 6), z = R.z + (D.rng() - 0.5) * (R.h - 6); if (!dunWalk(P, x, z)) continue; const d = dHypot(x - p.x, z - p.z), s = Math.min(9, d) * 2 - Math.abs(d - 9) * 0.4 + Math.min(9, ...at.map((o) => dHypot(o.x - x, o.z - z)), 9); if (s > bs) { bs = s; best = { x, z }; } }
      const o = best || { x: R.x, z: R.z }; at.push(o); const mine = [];
      for (let k = 0; k < V.each + (c < V.s ? 1 : 0); k++) {
        const strong = c < V.s && k === 0, a = k * 2.4, d = k ? 0.75 + 0.55 * Math.sqrt(k) : 0, s = dunClamp(P, o.x + dCos(a) * d, o.z + dSin(a) * d, 0.7), e = this.spawnEnemy(D.foes[Math.floor(D.rng() * D.foes.length)], { x: s.x, z: s.z, level: D.lvl });
        if (!e) continue; e.x = e.px = s.x; e.z = e.pz = s.z; e.maxHp = e.hp = Math.round(hp * (0.9 + D.rng() * 0.2)); e.dmgMult = (e.dmgMult || 1) * bite; e.worth = strong ? FLOORS.elite : 1; e.dunRoom = i; mine.push(e); (D.out ||= []).push({ id: e.id, worth: e.worth });
        if (strong) { this.makeElite(e, D.floor > 30 ? 2 : 1); e.maxHp = e.hp = Math.round(e.maxHp * 1.6); }
        else if (T && (T.id === 'swift' || T.id === 'volatile' || T.id === 'shielded')) { e.elite = [T.id]; e.swift = T.id === 'swift'; e.dmgMult *= ELITE.dmg; if (T.id === 'shielded') e.shield = e.maxShield = Math.round(e.maxHp * 0.4); } // (one trick, an ordinary body)
        e.expValue = (e.expValue || 0) * FLOORS.exp; e.goldValue = Math.round((e.goldValue || 0) * FLOORS.exp); e.home = null; e.aggro = true; e.realm = true;
      }
      if (T && T.id === 'banner' && mine.length > 2) { const b = mine.find((e) => e.worth === 1); b.banner = true; b.maxHp = b.hp = Math.round(b.maxHp * 1.8); b.radius *= 1.15; for (const e of mine) if (e !== b) e.floorGuard = b.id; }
    }
    D.going = true; this.emit('floorClumps', { room: i, at: at.map((o) => [Math.round(o.x * 10) / 10, Math.round(o.z * 10) / 10]), strong: V.s > 0, first: Q.at === 0 });
  },
  floorStep(dt) {
    const D = this.delve; if (D.state === 'done') return; if (D.going) D.clock += dt; /* (from the first room walked into: online, the server would run it behind the loading screen) */ if (D.clock >= D.limit) return this.floorEnd(false);
    const p = this.player;
    if (D.state === 'fight') {
      const P = this.map.dun; if (!P) return;
      if (D.out && D.out.length) { const up = new Set(); for (const e of this.enemies) if (!e.dead) up.add(e.id); D.out = D.out.filter((q) => { if (up.has(q.id)) return true; D.got += q.worth; D.kills++; return false; }); } // (counted by who is missing: some are gone from the field in the very step they fall)
      if (D.got >= D.need) { D.got = D.need; D.state = 'whisk'; D.wait = FLOORS.whisk; for (const e of this.enemies) if (e.realm && !e.dead) { e.dead = true; e.hp = 0; e.noLoot = true; e.deadT = 0; } D.out = []; this.projectiles = this.projectiles.filter((q) => q.owner !== 'enemy'); this.telegraphs = this.telegraphs.filter((t) => t.friendly); this.safeArrive(p); this.emit('floorFull', { n: D.floor, boss: floorLast(D.boss).name, left: Math.max(0, D.limit - D.clock) }); return; }
      const i = p.dead ? -1 : roomAt(P, p.x, p.z, 0.6);
      if (i >= 0 && D.seen[i] !== '2') this.floorSee(i);
      if (i > 0 && D.plan[i].at < 0) this.floorClumps(i);
      for (let k = 1; k < D.plan.length; k++) { const Q = D.plan[k]; if (Q.at < 0 || Q.at + 1 >= Q.waves.length) continue; const up = this.enemies.reduce((m, e) => m + (e.realm && !e.dead && e.dunRoom === k ? 1 : 0), 0); if (up <= 2 && (Q.wait += dt) > 0.7) { Q.wait = 0; this.floorClumps(k); } }
      return;
    }
    if (D.state === 'whisk') { if ((D.wait -= dt) > 0) return; D.room = 1; D.state = 'boss'; this.loadMap('delve', 'delve'); this.floorBossIn(); return; }
    if (D.state === 'boss' && !this.enemies.some((e) => e.realmBoss && !e.dead)) this.floorEnd(true);
  },
  floorBossIn() {
    const D = this.delve, k = floorKind(D.floor), B = floorLast(D.boss), late = Math.max(0, D.floor - FLOORS.rise); for (const h of this.heroes) if (h.player) { const q = h.player; q.x = q.px = 0; q.z = q.pz = -11; q.facing = Math.PI / 2; this.as(h, (x) => this.safeArrive(x)); }
    const e = this.spawnEnemy(B.type, { x: 0, z: 6, level: D.lvl }); if (!e) return this.floorEnd(true); e.x = e.px = 0; e.z = e.pz = 6; e.maxHp = e.hp = Math.max(1, Math.round(D.boss0 * floorFit(D.floor)[1] * WALL[k])); e.dmgMult = (e.dmgMult || 1) * B.dmg * (1 + FLOORS.lateDmg * late);
    if (B.scale) { e.rare = B.name; e.elite = B.affix ? [B.affix] : null; e.swift = B.affix === 'swift'; e.radius *= B.scale; e.troveSize = B.scale; } // (as world.js fieldStep makes one)
    e.home = { x: 0, z: 6 }; e.aggro = true; e.realm = true; e.realmBoss = true; if (k !== 'plain') { e.parryBreak = FLOORS.wall.parry; e.brokenTaken = FLOORS.wall.broken; } e.noLoot = true; e.exp = e.expValue = e.goldValue = 0; // (its fall is the floor's end and nothing else: world.js killEnemy stops at noLoot, bossing.js bossResult at realmBoss)
    this.emit('floorBoss', { n: D.floor, name: B.name, wall: k === 'plain' ? '' : k, left: Math.max(0, D.limit - D.clock) });
  },
  floorEnd(won) {
    const D = this.delve, n = D.floor, secs = Math.round(D.clock * 10) / 10; D.state = 'done'; D.won = won;
    if (!won) for (const e of this.enemies) if (e.realm && !e.dead) { e.dead = true; e.hp = 0; e.noLoot = true; e.deadT = 0; }
    const stars = won ? floorStars(n, secs) : 0;
    for (const h of this.heroes) this.as(h, (p) => {
      if (won) this.safeArrive(p); if (!won || this.realm) return this.emit('floorEnd', { won, n, secs, stars, limit: D.limit, hero: h.pid });
      const rec = this.floorRec(p), full = rec.runs < FLOORS.daily, k = full ? 1 : FLOORS.thin, pay = floorPay(n, stars), first = !(rec.top >= n) && !rec.stars[n], was = rec.best[n], best = !(was > 0) || secs < was;
      rec.runs++; rec.clears++; if (best) rec.best[n] = secs; rec.stars[n] = Math.max(rec.stars[n] || 0, stars); rec.top = Math.max(rec.top, n);
      const sand = Math.max(1, Math.round(pay.sand * k)), starfire = Math.round(pay.starfire * k), ward = (first && floorKind(n) !== 'plain' ? 1 : 0) + (full && rec.runs === FLOORS.daily && floorLevel(n) >= p.level - 25 ? 1 : 0); // a wall's first fall, and the day's third clear (as the depths paid: 2.77.2)
      this.giveMisc('sand', sand); if (starfire > 0) this.giveMisc('starfire', starfire); if (ward) this.giveMisc('ward', ward);
      const prizes = []; for (const all = floorStarsAll(rec); rec.got < PRIZES.length && all >= PRIZES[rec.got].at; rec.got++) { const Z = PRIZES[rec.got]; prizes.push(Z); if (Z.sand) this.giveMisc('sand', Z.sand); if (Z.starfire) this.giveMisc('starfire', Z.starfire); if (Z.ward) this.giveMisc('ward', Z.ward); if (Z.prism) this.giveCube('prism', Z.prism, true); if (Z.wishglass) this.giveCube('wishglass', Z.wishglass, true); }
      this.addChestAt(0, 3, pay.chest); this.questEvent('spirit', { tier: n }); this.bountyEvent('rift'); if (n >= 20) this.unlockGlow('rift');
      this.emit('floorEnd', { won, n, secs, stars, limit: D.limit, hero: h.pid, first, best, sand, starfire, ward, full, runs: rec.runs, daily: FLOORS.daily, prizes, all: floorStarsAll(rec), next: PRIZES[rec.got] ? PRIZES[rec.got].at : 0, cls: this.cls, spec: p.spec });
    });
  },
};
/** What the hero's own screen needs of a floor (net/sync.js). */
export const floorSnap = (D) => ({ realm: true, solo: true, floor: D.floor, from: D.from, lvl: D.lvl, limit: D.limit, clock: Math.round(D.clock * 100) / 100, got: D.got, need: D.need, seen: D.seen, boss: D.boss, won: D.won, left: (D.plan || []).map((q) => (q ? Math.max(0, q.waves.length - 1 - q.at) : 0)).join('') });
