// (1.85) Spots scattered over a map (ground cover, the land's ponds), the same on every machine. On its own, with
// nothing to import but the game's maths, so the picture's own builds (Lacuna's) can use it without the game's maps.
import { dSin, dCos, dHypot } from './dmath.js'; // (the game's own maths: the same on every machine)
export function makeRnd(seed) {
  let s = seed % 2147483647 || 1;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

/**
 * Where to scatter ground cover: random spots inside the map that do not sit in a building, rock, portal or the town
 * square. (1.85) A house counts by the box its building is fitted into (hw0, hd0), so the land stays as it was.
 */
export function scatterSpots(map, count, seed, { minGap = 0.4 } = {}) {
  const rnd = makeRnd(seed);
  const R = map.radius - 1.2;
  const out = [];
  const blocks = [];
  for (const o of map.obstacles || []) {
    if (o.soft) continue; // (1.8.5) what the story stands there for a while (people, a stall): the land must not change with it
    if (o.kind === 'house') blocks.push([o.x, o.z, dHypot(o.hw0 ?? o.hw, o.hd0 ?? o.hd) + 0.6]);
    else if (o.kind === 'tree') blocks.push([o.x, o.z, o.r * 0.7]);
    else blocks.push([o.x, o.z, (o.r || 1) + minGap]);
  }
  for (const g of map.portals || []) if (g.x != null) blocks.push([g.x, g.z, (g.r || 2) + 1]);
  for (const c of map.crossings || []) blocks.push([c.x, c.z, 3.4]); // (1.9.52) the Verge's two ways: nothing grows through them
  if (map.waygate) blocks.push([map.waygate.x, map.waygate.z, 4]);
  for (const ws of map.waystones || []) blocks.push([ws.x, ws.z, 2.5]);
  if (map.safe) blocks.push([0, 0, 10]);
  // a coarse grid of blockers, so this stays fast with thousands of spots
  const cell = 6, grid = new Map();
  for (const b of blocks) {
    const r = Math.ceil(b[2] / cell);
    const cx = Math.floor(b[0] / cell), cz = Math.floor(b[1] / cell);
    for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) {
      const k = (cx + i) * 4096 + (cz + j);
      if (!grid.has(k)) grid.set(k, []);
      grid.get(k).push(b);
    }
  }
  let tries = 0;
  while (out.length < count && tries++ < count * 4) {
    const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * R;
    const x = dCos(a) * d, z = dSin(a) * d;
    const near = grid.get(Math.floor(x / cell) * 4096 + Math.floor(z / cell));
    if (near && near.some((b) => (x - b[0]) ** 2 + (z - b[1]) ** 2 < b[2] * b[2])) continue;
    out.push([x, z, rnd(), rnd()]);
  }
  return out;
}

