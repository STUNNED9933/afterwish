// (2.55.0) The way a hero walks. Ko Ko, 25 December 2026: "sometimes the player can get stuck trying to walk due to bad pathing that keeps trying to walk the same way despite not
// being able to squeeze between blocking objects. could you improve the movement pathing in the game?" He stood between the fountain and two people of Haven: a gap wide enough for
// the slim body the straight way was looked at with (0.85 of the hero), too narrow for the hero, so the way was "clear" and they pushed into it until the order was given up.
//
// Three things now. A straight way counts only if the hero's own body can take it: brushing one thing is a slide, between two is a wall (walkLine). The way round is found on a grid of
// half a metre padded by the hero's own width, so a gap on it can be walked and one that cannot is not on it (footPath); a spot nobody can stand on is walked up to as near as it
// goes. And a hero who gets no nearer for a moment has the next way worked out a little wider, instead of the same one again (world.js collide).
import { dHypot, dCos, dSin } from './dmath.js';

const CELL = 0.5;
let SZ = 0, G = null, FROM = null, STAMP = null, stamp = 0; // (the search's own scratch, kept between calls: nothing of it outlives one)
const heapF = [], heapC = [];
const push = (f, c) => { let i = heapF.length; heapF.push(f); heapC.push(c); while (i > 0) { const p = (i - 1) >> 1; if (heapF[p] <= f) break; heapF[i] = heapF[p]; heapC[i] = heapC[p]; i = p; } heapF[i] = f; heapC[i] = c; };
const pop = () => {
  const top = heapC[0], f = heapF.pop(), c = heapC.pop(), n = heapF.length;
  if (n) { let i = 0; for (;;) { let l = 2 * i + 1; if (l >= n) break; if (l + 1 < n && heapF[l + 1] < heapF[l]) l++; if (heapF[l] >= f) break; heapF[i] = heapF[l]; heapC[i] = heapC[l]; i = l; } heapF[i] = f; heapC[i] = c; }
  return top;
};

export const footMethods = {
  /** Which half-metre spots a body `rad` wide can stand on; made again when something solid moves. */
  footGrid(rad) {
    const mark = this.solidsMark(false), key = Math.round(rad * 50), was = this._foot;
    if (was && was.map === this.map && was.mark === mark && was.key === key) return was;
    const R = Math.ceil(this.radius / CELL), n = 2 * R + 1, block = new Uint8Array(n * n), edge = this.radius - rad;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (dHypot(i - R, j - R) * CELL > edge) block[j * n + i] = 1;
    for (const ob of this.obstacles) {
      if (ob.soft) continue;
      const box = ob.shape === 'box', ext = (box ? dHypot(ob.hw, ob.hd) : ob.r) + rad, c = box ? dCos(ob.rot) : 1, s = box ? dSin(ob.rot) : 0;
      const i0 = Math.max(0, Math.floor((ob.x - ext) / CELL) + R), i1 = Math.min(n - 1, Math.ceil((ob.x + ext) / CELL) + R), j0 = Math.max(0, Math.floor((ob.z - ext) / CELL) + R), j1 = Math.min(n - 1, Math.ceil((ob.z + ext) / CELL) + R);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const dx = (i - R) * CELL - ob.x, dz = (j - R) * CELL - ob.z; let d;
        if (box) { const ax = Math.max(0, Math.abs(dx * c + dz * s) - ob.hw), az = Math.max(0, Math.abs(-dx * s + dz * c) - ob.hd); d = dHypot(ax, az); } else d = dHypot(dx, dz) - ob.r;
        if (d < rad) block[j * n + i] = 1;
      }
    }
    return (this._foot = { map: this.map, mark, key, R, n, block });
  },
  /** Can this body walk straight from a to b? Along a wall or round one trunk it slides; a gap narrower than itself is shut. */
  walkLine(ax, az, bx, bz, rad) {
    if (this.lineFree(ax, az, bx, bz, rad - 0.01)) return true;
    if (!this.lineFree(ax, az, bx, bz, rad * 0.85)) return false;
    const L = dHypot(bx - ax, bz - az), n = Math.ceil(L / 0.2), near = [];
    for (const ob of this.obstacles) { if (ob.soft) continue; const ext = (ob.shape === 'box' ? dHypot(ob.hw, ob.hd) : ob.r) + rad, t = L > 0 ? Math.max(0, Math.min(1, ((ob.x - ax) * (bx - ax) + (ob.z - az) * (bz - az)) / (L * L))) : 0; if (dHypot(ax + (bx - ax) * t - ob.x, az + (bz - az) * t - ob.z) < ext) near.push(ob); }
    for (let k = 0; k <= n; k++) {
      const x = ax + ((bx - ax) * k) / n, z = az + ((bz - az) * k) / n; let fx = 0, fz = 0, hit = false;
      for (const ob of near) {
        const v = this.awayFrom(ob, x, z);
        if (v.d >= rad) continue;
        if (hit && v.x * fx + v.z * fz < 0.3) return false; // something on the other side as well: it does not fit
        fx = v.x; fz = v.z; hit = true;
      }
    }
    return true;
  },
  /** From the nearest point of a solid thing to (x, z): how far, and which way. */
  awayFrom(ob, x, z) {
    let dx = x - ob.x, dz = z - ob.z;
    if (ob.shape === 'box') { const c = dCos(ob.rot), s = dSin(ob.rot), lx = dx * c + dz * s, lz = -dx * s + dz * c, qx = lx - Math.max(-ob.hw, Math.min(ob.hw, lx)), qz = lz - Math.max(-ob.hd, Math.min(ob.hd, lz)); dx = qx * c - qz * s; dz = qx * s + qz * c; const d = dHypot(dx, dz) || 1e-6; return { d, x: dx / d, z: dz / d }; }
    const d = dHypot(dx, dz) || 1e-6; return { d: d - ob.r, x: dx / d, z: dz / d };
  },
  /**
   * The way on foot from s to t for a body `rad` wide: the fewest straight legs, each one it can walk. The last point is t, or the nearest place to it that can be reached
   * (`.short` is true then). Null only when there is nowhere to go.
   */
  footPath(sx, sz, tx, tz, rad, budget = 14000) {
    const N = this.footGrid(rad + 0.03), { R, n, block } = N;
    if (SZ < n * n) { SZ = n * n; G = new Float64Array(SZ); FROM = new Int32Array(SZ); STAMP = new Int32Array(SZ); stamp = 0; }
    stamp++;
    const ci = (v) => Math.max(0, Math.min(n - 1, Math.round(v / CELL) + R)), X = (i) => (i - R) * CELL;
    // where it can step off from: the nearest open spot it can get to from here
    let start = -1, best = Infinity; const si = ci(sx), sj = ci(sz);
    for (let r = 0; r <= 4 && start < 0; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
      if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
      const i = si + di, j = sj + dj; if (i < 0 || j < 0 || i >= n || j >= n || block[j * n + i]) continue;
      const d = dHypot(X(i) - sx, X(j) - sz); if (d < best && this.lineFree(sx, sz, X(i), X(j), rad * 0.7)) { best = d; start = j * n + i; }
    }
    if (start < 0) return null;
    const ti = ci(tx), tj = ci(tz), h = (i, j) => { const a = Math.abs(i - ti), b = Math.abs(j - tj); return a > b ? a + 0.41421 * b : b + 0.41421 * a; };
    heapF.length = heapC.length = 0; G[start] = 0; FROM[start] = -1; STAMP[start] = stamp;
    push(h(start % n, (start - (start % n)) / n), start);
    let near = start, nearH = h(start % n, (start - (start % n)) / n);
    while (heapF.length && budget-- > 0) {
      const f0 = heapF[0], cur = pop(), i = cur % n, j = (cur - i) / n, g = G[cur], hc = h(i, j);
      if (f0 > g + hc + 1e-6) continue; // (an older, longer way to it)
      if (hc < nearH - 1e-9) { nearH = hc; near = cur; if (hc === 0) break; }
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= n || b >= n) continue;
        const c = b * n + a; if (block[c] || (di && dj && (block[j * n + a] || block[b * n + i]))) continue;
        const ng = g + (di && dj ? 1.41421 : 1);
        if (STAMP[c] === stamp && G[c] <= ng + 1e-9) continue;
        STAMP[c] = stamp; G[c] = ng; FROM[c] = cur; push(ng + h(a, b), c);
      }
    }
    const cells = []; for (let c = near; c >= 0; c = FROM[c]) cells.push({ x: X(c % n), z: X((c - (c % n)) / n) });
    cells.reverse();
    const last = cells[cells.length - 1], ends = nearH <= 1.5 && this.walkLine(last.x, last.z, tx, tz, rad);
    if (ends) cells.push({ x: tx, z: tz });
    // the fewest legs: from each point, on along the way for as long as a straight walk still fits
    const pts = []; let ax = sx, az = sz, k = 0;
    while (k < cells.length - 1) {
      let m = k + 1, step = 1;
      while (step >= 1) { const t = Math.min(cells.length - 1, m + step); if (t > m && this.lineFree(ax, az, cells[t].x, cells[t].z, rad)) { m = t; step *= 2; } else { step = step > 1 ? Math.floor(step / 2) : 0; if (step && t === m) step = 0; } }
      pts.push(cells[m]); ax = cells[m].x; az = cells[m].z; k = m;
    }
    if (!pts.length) pts.push(last);
    pts.short = !ends;
    return pts;
  },
};
