// (2.107.0) A floor of the Sleeping Blade as it looks (sim/floors.js): the rooms are cut out of solid rock. Walls stand where nobody walks, lit at their feet and black a few metres in, so that what is not yours to walk on reads as
// dark at a glance; the land's own stones and plants grow along their edges (biomes.js, where a map has `dun`). One mesh for the walls and one for their tops. The clumps come up out of rings of the blade's light.
import * as THREE from 'three';
import { CELL, dunWalk } from '../sim/floors.js';

export const WALL_H = 2.5;
/** The colour of each land's stone: [its side (unused now that it is painted), its top at the edge]. */
const STONE = {
  forest: ['#6d7466', '#4f6a3c'], swamp: ['#5b6156', '#46583a'], ash: ['#6a605a', '#8a827a'], keep: ['#74747e', '#5a5a66'], frost: ['#8ba2b6', '#dfeaf4'], desert: ['#b58e5e', '#d8b47c'],
  fungal: ['#5f5470', '#6a4f8a'], storm: ['#5c6676', '#77859a'], volcano: ['#4c3e3a', '#5e4038'], astral: ['#5b5478', '#7a68b0'],
};
const pictures = new Map();
/** Each land's wall, painted (assets/art/dun): one repeat is as tall as the wall is. */
function wallPicture(look) {
  const k = STONE[look] ? look : 'keep'; if (!pictures.has(k)) { const t = new THREE.TextureLoader().load(`art/dun/${k}.webp`); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; pictures.set(k, t); }
  return pictures.get(k);
}
const WIDE = 3.2; // a picture is this many times as wide as it is tall
/** The walls and their tops for a map with `dun`; dispose() with the map. */
export function buildDungeon(map, look) {
  const P = map.dun, g = new THREE.Group(), top = new THREE.Color((STONE[look] || STONE.keep)[1]), W = (i, j) => j >= 0 && j < P.H && i >= 0 && i < P.W && P.walk[j][i] === '1';
  const pos = [], nor = [], uv = [], col = [], tp = [], tc = [], black = new THREE.Color('#05060b'), c = new THREE.Color();
  // how far each corner is from where anybody walks (in squares), for the tops' light
  const near = (x, z) => { let b = 9; for (let a = -4; a < 4; a++) for (let k = -4; k < 4; k++) if (W(x + a, z + k)) { const dx = Math.max(0, a >= 0 ? a : -a - 1), dz = Math.max(0, k >= 0 ? k : -k - 1); b = Math.min(b, Math.hypot(dx, dz)); } return b; };
  const wall = (x1, z1, x2, z2, nx, nz) => { const n = [[x1, 0, z1], [x2, 0, z2], [x2, WALL_H, z2], [x1, 0, z1], [x2, WALL_H, z2], [x1, WALL_H, z1]], along = (x, z) => ((nx ? z * -nx : x * nz)) / (WALL_H * WIDE); for (const [x, y, z] of n) { pos.push(x, y, z); nor.push(nx, 0.25, nz); uv.push(along(x, z), y / WALL_H); const k = (0.62 + 0.38 * (y / WALL_H)) * (nz > 0 ? 1 : 0.82); col.push(k, k, k); } };
  for (let j = 0; j < P.H; j++) for (let i = 0; i < P.W; i++) {
    const x = P.x0 + i * CELL, z = P.z0 + j * CELL, X = x + CELL, Z = z + CELL;
    if (W(i, j)) { if (!W(i, j - 1)) wall(x, z, X, z, 0, 1); if (!W(i, j + 1)) wall(X, Z, x, Z, 0, -1); if (!W(i - 1, j)) wall(x, Z, x, z, 1, 0); if (!W(i + 1, j)) wall(X, z, X, Z, -1, 0); continue; }
    const q = [near(i, j), near(i + 1, j), near(i + 1, j + 1), near(i, j + 1)]; if (Math.min(...q) > 3.5) continue; // (further in, the great black sheet)
    const at = [[x, z], [X, z], [X, Z], [x, Z]]; for (const k of [0, 3, 2, 0, 2, 1]) { tp.push(at[k][0], WALL_H, at[k][1]); const f = Math.min(1, q[k] / 1.5); c.copy(top).multiplyScalar(0.5).lerp(black, f ** 0.7); tc.push(c.r, c.g, c.b); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeBoundingSphere();
  const walls = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: wallPicture(look), emissiveMap: wallPicture(look), emissive: 0xffffff, emissiveIntensity: 0.3, vertexColors: true, roughness: 0.95, metalness: 0, side: THREE.DoubleSide })); walls.castShadow = false; walls.receiveShadow = true; g.add(walls);
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3)); tg.setAttribute('color', new THREE.Float32BufferAttribute(tc, 3)); tg.computeBoundingSphere();
  const flat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }); g.add(new THREE.Mesh(tg, flat));
  // the rest is the dark: one sheet a little lower than the tops, with the rooms left open by what stands over it being drawn first
  const big = new THREE.Shape(), B = 260; big.moveTo(-B, -B); big.lineTo(B, -B); big.lineTo(B, B); big.lineTo(-B, B);
  const hole = new THREE.Path(), hx = P.x0, hz = P.z0; hole.moveTo(hx, hz); hole.lineTo(hx, hz + P.H * CELL); hole.lineTo(hx + P.W * CELL, hz + P.H * CELL); hole.lineTo(hx + P.W * CELL, hz); big.holes.push(hole);
  const dark = new THREE.MeshBasicMaterial({ color: black, fog: false, side: THREE.DoubleSide }), rim = new THREE.Mesh(new THREE.ShapeGeometry(big).rotateX(Math.PI / 2), dark); rim.position.y = WALL_H - 0.01; g.add(rim);
  // squares deep inside the rock, that no top was made for: rows of them as one quad each
  const dp = []; for (let j = 0; j < P.H; j++) { let run = -1; for (let i = 0; i <= P.W; i++) { const deep = i < P.W && !W(i, j) && Math.min(near(i, j), near(i + 1, j), near(i + 1, j + 1), near(i, j + 1)) > 3.5; if (deep && run < 0) run = i; if (!deep && run >= 0) { const x = P.x0 + run * CELL, X = P.x0 + i * CELL, z = P.z0 + j * CELL, Z = z + CELL; dp.push(x, WALL_H, z, x, WALL_H, Z, X, WALL_H, Z, x, WALL_H, z, X, WALL_H, Z, X, WALL_H, z); run = -1; } } }
  if (dp.length) { const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(dp, 3)); g.add(new THREE.Mesh(dg, dark)); }
  g.userData.dun = true; return g;
}
/** Where the land's own stones go along the walls: [{ x, z, y, turn, s }] (biomes.js places them). */
export function dungeonEdge(P, rnd) {
  const out = [], W = (i, j) => j >= 0 && j < P.H && i >= 0 && i < P.W && P.walk[j][i] === '1';
  for (let j = 0; j < P.H; j++) for (let i = 0; i < P.W; i++) {
    if (W(i, j)) continue; const by = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => W(i + a, j + b)); if (!by.length) continue;
    const [a, b] = by[Math.floor(rnd() * by.length)], n = rnd() < 0.5 ? 2 : 1; for (let k = 0; k < n; k++) out.push({ x: P.x0 + (i + 0.5) * CELL + a * 0.45 + (rnd() - 0.5) * (b ? 1.7 : 0.7), z: P.z0 + (j + 0.5) * CELL + b * 0.45 + (rnd() - 0.5) * (a ? 1.7 : 0.7), y: rnd() < 0.75 ? WALL_H - 0.35 : 0, turn: rnd() * 6.28, s: 0.5 + rnd() * 0.5, shade: 0.7 + rnd() * 0.35 });
  }
  return out;
}
export { dunWalk };
