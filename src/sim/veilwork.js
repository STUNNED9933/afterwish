// (2.82.0) The Shadowdancer, reworked (docs/design/berserker-and-bosses.md, 29 December 2026). One idea: whatever she does, her shadows do, from where they stand: so where they stand is the skill.
//
//   Q  Starglass Kunai  a string of three (2.85.0; Ko Ko: "shadowdancer is miss q2 and q3, just having q1 is boring"): one kunai; three in a fan; and a star, wide, through everything, that comes back
//      to whoever threw it. Every shadow throws each of them too
//   W  Scissor          two blades out to either side, and they cross where she points: what stands there takes both; every shadow's cross there too (it was the line that nine paths had)
//   S  Pirouette        she spins as she goes, and every shadow spins where it stands (it was the Assassin's Shadow Swap)
import { dAtan2, dCos, dSin, dHypot } from './dmath.js';
const dist = (ax, az, bx, bz) => dHypot(ax - bx, az - bz), r2 = (v) => Math.round(v * 100) / 100;
export const VEIL = {
  star: { width: 2.6, out: 0.66, home: 0.34 }, // (2.85.0) `out`, `home`: what it deals going and coming
  fan: { n: 3, turn: 0.3, bend: 7, share: 0.4 }, // three from each hand, the outer two swinging in; each this much of the throw
  cross: { reach: 13, bow: 0.42, width: 0.9, way: 0.5, at: 0.24, r: 3, hit: 1.05, shadow: 0.4 },
  spin: { secs: 1.4, every: 0.2, r: 4, share: 0.24, shadow: 0.5, speed: 1.2, less: 0.3, end: 5.4, last: 0.9 },
};
export const GLASS = {
  names: { type: 'kunai', names: ['Starglass Kunai', 'Glass Fan', 'Falling Star'], says: ['one kunai, that follows its mark', 'three in a fan, swinging in', 'a star through everything in 22 m, and back to your hand'] },
  steps: [{ mult: 0.5 }, { mult: 0.56, fan: true, icon: 'kunai_2' }, { mult: 1.58, star: true, rangeMult: 22 / 16, heavy: true, icon: 'kunai_3' }],
};
/** The way one blade of a pair goes: bowed out to one side of the line from (ax, az) to (bx, bz). */
export function bowed(ax, az, bx, bz, side, n = 8) {
  const dx = bx - ax, dz = bz - az, L = dHypot(dx, dz) || 1, cx = (ax + bx) / 2 - (dz / L) * L * VEIL.cross.bow * side, cz = (az + bz) / 2 + (dx / L) * L * VEIL.cross.bow * side, out = [];
  for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; out.push([r2(u * u * ax + 2 * u * t * cx + t * t * bx), r2(u * u * az + 2 * u * t * cz + t * t * bz)]); }
  return out;
}
const near = (pts, x, z) => { let m = 1e9; for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], vx = bx - ax, vz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz || 1))); m = Math.min(m, dHypot(x - ax - vx * t, z - az - vz * t)); } return m; };
export const veilworkMethods = {
  // ---- W
  castScissor(slot, x, z, a, dmg, say) {
    const p = this.player, S = VEIL.cross, L = Math.max(3, Math.min(S.reach, dist(x, z, p.x, p.z))), tx = r2(p.x + dCos(a) * L), tz = r2(p.z + dSin(a) * L); p.facing = a; p.castLock = 0.12;
    const from = [[p.x, p.z, 1], ...(this.recasting ? [] : this.myShadows().map((s) => { s.facing = dAtan2(tz - s.z, tx - s.x) || s.facing; s.throwT = 0.25; return [s.x, s.z, S.shadow]; }))], ways = [];
    for (const [ox, oz, k] of from) for (const side of [-1, 1]) {
      const pts = bowed(ox, oz, tx, tz, side); ways.push([r2(ox), r2(oz), side]);
      for (const e of this.enemies) if (!e.dead && e.state !== 'spawn' && !e.ally && dist(e.x, e.z, tx, tz) > S.r + e.radius && near(pts, e.x, e.z) <= S.width + e.radius) this.hitEnemy(e, dmg * S.way * k, { source: slot });
    }
    this.delayed.push({ t: S.at, kind: 'veilCross', pid: this.cur.pid, slot, x: tx, z: tz, dmg: dmg * S.hit * from.reduce((n, f) => n + f[2], 0) });
    say('cast', { dir: a, tx, tz, ways, radius: S.r, secs: S.at });
  },
  veilCross(d) {
    let n = 0; for (const e of this.sigRingFoes(d.x, d.z, VEIL.cross.r)) { n++; this.hitEnemy(e, d.dmg, { source: d.slot, heavy: true }); }
    this.emit('sig', { k: 'cross', slot: d.slot, sig: 'scissor', x: d.x, z: d.z, radius: VEIL.cross.r, n });
  },
  // ---- S
  castSpin(slot, dmg, say) {
    const p = this.player, S = VEIL.spin; p.castLock = 0; this.stepShadow(p.x, p.z, p.facing);
    p.pirouette = { slot, dmg, until: this.time + S.secs, next: this.time + 0.05, x: p.x, z: p.z }; p.sigRe = { slot, until: p.pirouette.until, spin: true };
    say('cast', { secs: S.secs, radius: S.r });
  },
  pirouetteStep() {
    const p = this.player, P = p.pirouette, S = VEIL.spin; if (p.dead) { p.pirouette = null; return; }
    p.attackCd = Math.max(p.attackCd || 0, 0.12);
    if (this.time >= P.next) {
      P.next += S.every; const at = [[p.x, p.z, 1], ...this.myShadows().map((s) => [r2(s.x), r2(s.z), S.shadow])];
      for (const [x, z, k] of at) for (const e of this.sigRingFoes(x, z, S.r)) this.hitEnemy(e, P.dmg * S.share * k, { source: P.slot });
      this.emit('sig', { k: 'turn', slot: P.slot, sig: 'pirouette', x: p.x, z: p.z, at: at.slice(1), radius: S.r });
    }
    if (this.time >= P.until) this.pirouetteEnd();
  },
  /** Time, or pressed again: the last turn, wide. */
  pirouetteEnd() {
    const p = this.player, P = p.pirouette, S = VEIL.spin; p.pirouette = null; if (p.sigRe && p.sigRe.spin) p.sigRe = null; if (!P) return true;
    const foes = this.sigRingFoes(p.x, p.z, S.end); let best = null, bd = 1e9;
    for (const e of foes) { this.hitEnemy(e, P.dmg * S.last, { source: P.slot, heavy: true }); const d = dist(e.x, e.z, p.x, p.z); if (!e.dead && d < bd) { bd = d; best = e; } }
    if (best && this.evoOn(P.slot, 'mark')) this.markSure(best); // (3rd Job)
    if (this.evoOn(P.slot, 'back')) this.wayBack(P.slot, P.x, P.z); // (2nd Job)
    this.emit('sig', { k: 'end', slot: P.slot, sig: 'pirouette', x: p.x, z: p.z, radius: S.end, n: foes.length }); return true;
  },
};
