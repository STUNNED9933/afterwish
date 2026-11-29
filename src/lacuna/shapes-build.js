// (1.5.1) The real shape of a building, for walking on and into: worked out once from its model (by
// tools/models/footprints.py, in a browser, with the game's own loader) and kept in footprints.js for the land.
// Over a grid on the model's footprint, each cell gets the lowest surface a person would stand on there (the ground,
// a step, a platform), the highest point of the model (the roof), and whether it is blocked: anything between a
// step above that surface and head height (a wall, a post, a low eave), or a floor that cannot be reached from
// outside up steps no higher than a stair (inside the walls).
import * as THREE from 'three';

export const SHAPE = { cells: 48, cell: 0.12, step: 0.62, head: 1.2, overhead: 1.7 }; // (head: the hero is a metre tall) // (metres, at the model's own scale: see k)

/** The shape of a building model, `scene` standing on y = 0 with its footprint centred (as loadBuilding gives it). */
export function shapeOf(scene, size, unit = 1, debug = false) {
  scene.updateMatrixWorld(true);
  const cell = Math.min(Math.max(size.x, size.z) / SHAPE.cells, SHAPE.cell / unit); // (fine enough for a stair's treads)
  const nx = Math.max(1, Math.ceil(size.x / cell)), nz = Math.max(1, Math.ceil(size.z / cell));
  const N = nx * nz;
  const ups = Array.from({ length: N }, () => []), spans = Array.from({ length: N }, () => []);
  const high = new Float32Array(N);
  const idx = (x, z) => {
    const i = Math.floor((x + size.x / 2) / cell), j = Math.floor((z + size.z / 2) / cell);
    return i < 0 || j < 0 || i >= nx || j >= nz ? -1 : j * nx + i;
  };
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  scene.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    const g = o.geometry, pos = g.attributes.position, index = g.index;
    const count = index ? index.count : pos.count;
    for (let t = 0; t < count; t += 3) {
      const ia = index ? index.getX(t) : t, ib = index ? index.getX(t + 1) : t + 1, ic = index ? index.getX(t + 2) : t + 2;
      a.fromBufferAttribute(pos, ia).applyMatrix4(o.matrixWorld);
      b.fromBufferAttribute(pos, ib).applyMatrix4(o.matrixWorld);
      c.fromBufferAttribute(pos, ic).applyMatrix4(o.matrixWorld);
      n.crossVectors(e1.subVectors(b, a), e2.subVectors(c, a));
      const len = n.length();
      if (len < 1e-9) continue;
      n.divideScalar(len);
      const ylo = Math.min(a.y, b.y, c.y), yhi = Math.max(a.y, b.y, c.y);
      if (Math.abs(n.y) < 0.35) {
        // a wall, more or less upright: along its edges, the cells it passes through hold it from bottom to top
        for (const [p, q] of [[a, b], [b, c], [c, a]]) {
          const L = Math.hypot(q.x - p.x, q.z - p.z), steps = Math.max(1, Math.ceil(L / (cell * 0.4)));
          for (let s = 0; s <= steps; s++) {
            const k = s / steps, i = idx(p.x + (q.x - p.x) * k, p.z + (q.z - p.z) * k);
            if (i >= 0) { spans[i].push([ylo, yhi]); if (yhi > high[i]) high[i] = yhi; }
          }
        }
        continue;
      }
      // facing up (a floor, a step, a roof) or down (an eave's underside): its height at each cell centre under it
      const x0 = Math.min(a.x, b.x, c.x), x1 = Math.max(a.x, b.x, c.x), z0 = Math.min(a.z, b.z, c.z), z1 = Math.max(a.z, b.z, c.z);
      const i0 = Math.max(0, Math.floor((x0 + size.x / 2) / cell)), i1 = Math.min(nx - 1, Math.floor((x1 + size.x / 2) / cell));
      const j0 = Math.max(0, Math.floor((z0 + size.z / 2) / cell)), j1 = Math.min(nz - 1, Math.floor((z1 + size.z / 2) / cell));
      const d = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z);
      if (Math.abs(d) < 1e-12) continue;
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          const px = -size.x / 2 + (i + 0.5) * cell, pz = -size.z / 2 + (j + 0.5) * cell;
          const w1 = ((b.z - c.z) * (px - c.x) + (c.x - b.x) * (pz - c.z)) / d, w2 = ((c.z - a.z) * (px - c.x) + (a.x - c.x) * (pz - c.z)) / d, w3 = 1 - w1 - w2;
          if (w1 < -1e-4 || w2 < -1e-4 || w3 < -1e-4) continue;
          const y = w1 * a.y + w2 * b.y + w3 * c.y, k = j * nx + i;
          if (n.y > 0) ups[k].push(y); else spans[k].push([y, y]);
          if (y > high[k]) high[k] = y;
        }
    }
  });
  const step = SHAPE.step / unit, head = SHAPE.head / unit, over = SHAPE.overhead / unit;
  const low = new Float32Array(N), blocked = new Uint8Array(N);
  for (let k = 0; k < N; k++) {
    // what you stand on: up the stack of surfaces from the ground (a hidden slab, a stair's treads one on another)
    // while each next one is within a head's height; the first with headroom over it is the floor here
    const under = ups[k].filter((y) => y > -0.05).sort((p, q) => p - q);
    let L = under.length && under[0] < step ? under[0] : 0;
    for (const y of under) { if (y <= L) continue; if (y - L < head) L = y; else break; }
    low[k] = L;
    const inWay = (lo, hi) => hi > L + step && lo < L + head;
    blocked[k] = spans[k].some(([lo, hi]) => inWay(lo, hi)) ? 1 : 0;
  }
  // inside the walls: what cannot be reached from the edge of the footprint, a stair at a time
  const seen = new Uint8Array(N), queue = [];
  for (let i = 0; i < nx; i++) for (const j of [0, nz - 1]) { const k = j * nx + i; if (!blocked[k] && low[k] <= step && !seen[k]) { seen[k] = 1; queue.push(k); } }
  for (let j = 0; j < nz; j++) for (const i of [0, nx - 1]) { const k = j * nx + i; if (!blocked[k] && low[k] <= step && !seen[k]) { seen[k] = 1; queue.push(k); } }
  while (queue.length) {
    const k = queue.pop(), i = k % nx, j = (k - i) / nx;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ii = i + di, jj = j + dj;
      if (ii < 0 || jj < 0 || ii >= nx || jj >= nz) continue;
      const q = jj * nx + ii;
      if (seen[q] || blocked[q] || Math.abs(low[q] - low[k]) > step) continue;
      seen[q] = 1;
      queue.push(q);
    }
  }
  const why = debug ? Array.from(blocked, (v, k) => (v ? 'W' : !seen[k] ? 'U' : String(Math.min(9, Math.round(low[k] * unit * 10))))) : null; // (W: in the way; U: out of reach)
  for (let k = 0; k < N; k++) if (!seen[k]) blocked[k] = 1;
  if (debug) {
    const col = (i) => Array.from({ length: nz }, (_, j) => j * nx + i).slice(-12).map((k) => ({ low: +(low[k] * unit).toFixed(2), ups: ups[k].map((y) => +(y * unit).toFixed(2)), spans: spans[k].map(([a, b]) => [+(a * unit).toFixed(2), +(b * unit).toFixed(2)]).slice(0, 8) }));
    return { nx, nz, why, col: col(Math.floor(nx / 2)) };
  }
  const q8 = (arr) => Array.from(arr, (y) => Math.max(0, Math.min(250, Math.round((y / size.y) * 250))));
  const lowQ = q8(low), highQ = q8(high);
  for (let k = 0; k < N; k++) if (blocked[k]) lowQ[k] = 255;
  const b64 = (arr) => btoa(String.fromCharCode(...arr));
  return { sx: size.x, sy: size.y, sz: size.z, cell, nx, nz, low: b64(lowQ), high: b64(highQ) };
}
