// (2.7.1) The Archer's own keys, remade (docs/design/kits-8-strings-evolve.md, section 3). Ko Ko, 19-20 December 2026:
// "the archer's skill that simply shoot in a arc (scatter shot) is very weak"; "some skills should be able to cause unique
// effects ... (don't merely copy the idea and add more features)". Both replace a plain shape (a line, a cone) with a
// moment the player chooses. The Archer's hook is space: both reward where you stand and where you aim.
//
//   Tripline (R, slot x; was Pinning Shot). An arrow trailing a rope. It sticks in the first enemy, or in a tree, a rock
//     or the ground at its reach. While it holds, the rope is a tripwire between you and the arrow: any enemy it sweeps
//     through (you run round them, they walk into it) is tripped, once. Press again and the rope is snapped back: an
//     enemy on the arrow is yanked to your feet (something too heavy to move hauls you to it instead), an arrow in the
//     ground pulls you to it, and the rope trips whatever it passes on the way.
//   Bank Shot (S, slot c; was Scatter Shot). An arrow that rebounds off trees, rocks, walls and the edge of the map, up
//     to three times, a third harder after each. It goes through enemies. Its aim shows the path it will take: finding
//     the angle that sends it back through a pack is the skill.
//
// Both are signature skills (type 'sig'), cast from signature.js's castSig1. The path maths (bankPath) is pure and
// shared with the aim indicator (src/ui/aim.js), so what you see is what flies.
import { dCos, dSin, dHypot } from './dmath.js';

const dist = (ax, az, bx, bz) => dHypot(ax - bx, az - bz);
const segDist = (x, z, ax, az, bx, bz) => {
  const vx = bx - ax, vz = bz - az, L2 = vx * vx + vz * vz;
  const t = L2 > 1e-6 ? Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / L2)) : 0;
  return dHypot(x - (ax + vx * t), z - (az + vz * t));
};

export const TRIP = { range: 13, catch: 0.9, width: 0.45, lasts: 5, snap: 18, first: 0.5, trip: 0.55, stun: 0.9, bossSlow: 0.4, slowFor: 1.5, yank: 1, yankStun: 1, zip: 30 };
export const BANK = { range: 26, bounces: 3, per: 0.33, width: 1.1, most: 2 };

/** What an arrow may rebound off: what blocks the way (not people, not the soft things only some can see). */
const solid = (ob) => !ob.soft && ob.kind !== 'npc' && (ob.shape === 'box' ? ob.hw > 0 && ob.hd > 0 : ob.r > 0);

/** Where a ray from (x, z) along (c, s) first meets an obstacle or the map's edge, within `max`: { t, nx, nz } or null. */
export function rayHit(obstacles, R, x, z, c, s, max) {
  let best = null;
  const take = (t, nx, nz) => { if (t > 1e-4 && t <= max && (!best || t < best.t)) best = { t, nx, nz }; };
  for (const ob of obstacles || []) {
    if (!solid(ob)) continue;
    const dx = x - ob.x, dz = z - ob.z;
    if (ob.shape === 'box') {
      // into the box's own frame; the slabs of its two axes
      const rc = dCos(ob.rot || 0), rs = dSin(ob.rot || 0);
      const lx = dx * rc + dz * rs, lz = -dx * rs + dz * rc, lc = c * rc + s * rs, ls = -c * rs + s * rc;
      let t0 = -Infinity, t1 = Infinity, ax0 = 0;
      for (const [o, d, h, ax] of [[lx, lc, ob.hw, 0], [lz, ls, ob.hd, 1]]) {
        if (Math.abs(d) < 1e-9) { if (o < -h || o > h) { t0 = Infinity; break; } continue; }
        let a = (-h - o) / d, b = (h - o) / d;
        if (a > b) [a, b] = [b, a];
        if (a > t0) { t0 = a; ax0 = ax; }
        if (b < t1) t1 = b;
      }
      if (t0 <= t1 && t0 > 1e-4) {
        // the face it struck: its normal, back in the world's frame
        const sgn = ax0 === 0 ? (lc > 0 ? -1 : 1) : (ls > 0 ? -1 : 1);
        const lnx = ax0 === 0 ? sgn : 0, lnz = ax0 === 1 ? sgn : 0;
        take(t0, lnx * rc - lnz * rs, lnx * rs + lnz * rc);
      }
    } else {
      // a circle: |d + t u| = r
      const b = dx * c + dz * s, cc = dx * dx + dz * dz - ob.r * ob.r, disc = b * b - cc;
      if (cc > 0 && disc >= 0) { const t = -b - Math.sqrt(disc); if (t > 1e-4) { const hx = x + c * t - ob.x, hz = z + s * t - ob.z, L = dHypot(hx, hz) || 1; take(t, hx / L, hz / L); } }
    }
  }
  if (R > 0) {
    // the edge of the map, from inside: |p + t u| = R
    const b = x * c + z * s, cc = x * x + z * z - R * R, disc = b * b - cc;
    if (disc >= 0) { const t = -b + Math.sqrt(disc); if (t > 1e-4) { const hx = x + c * t, hz = z + s * t, L = dHypot(hx, hz) || 1; take(t, -hx / L, -hz / L); } }
  }
  return best;
}

/** The path of an arrow loosed from (x, z) toward `dir`, `len` long, rebounding up to `bounces` times: its pieces in order. */
export function bankPath(obstacles, R, x, z, dir, len, bounces) {
  const out = [];
  let c = dCos(dir), s = dSin(dir), left = len, px = x, pz = z;
  for (let k = 0; k <= bounces && left > 0.05; k++) {
    const h = rayHit(obstacles, R, px, pz, c, s, left);
    const t = h ? h.t : left;
    const ex = px + c * t, ez = pz + s * t;
    out.push({ x0: px, z0: pz, x1: ex, z1: ez, n: k, wall: !!h });
    left -= t;
    if (!h) break;
    const dot = c * h.nx + s * h.nz;
    c -= 2 * dot * h.nx; s -= 2 * dot * h.nz;
    const L = dHypot(c, s) || 1; c /= L; s /= L;
    px = ex + h.nx * 0.05; pz = ez + h.nz * 0.05;
  }
  return out;
}

export const archerKitMethods = {
  // ---- Tripline
  castTripline(slot, def, x, z, a, dmg, range, say) {
    const p = this.player, c = dCos(a), s = dSin(a), reach = range || TRIP.range;
    // the first enemy on its line, or what it sticks in: a tree, a rock, the map's edge, the ground at its reach
    const wall = rayHit(this.obstacles, this.radius, p.x, p.z, c, s, reach);
    const far = wall ? wall.t : reach;
    let t = null, td = far;
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn') continue;
      const rx = e.x - p.x, rz = e.z - p.z, along = rx * c + rz * s;
      if (along < 0 || along > td + e.radius || Math.abs(-rx * s + rz * c) > TRIP.catch + e.radius) continue;
      t = e; td = along;
    }
    const ax = t ? t.x : p.x + c * far, az = t ? t.z : p.z + s * far;
    if (t) this.hitEnemy(t, dmg * TRIP.first, { source: slot });
    p.snare = { slot, x: ax, z: az, eid: t && !t.dead ? t.id : null, until: this.time + TRIP.lasts, dmg, trip: t ? [t.id] : [], wall: !t && !!wall };
    p.sigRe = { slot, until: this.time + TRIP.lasts, snare: true };
    say('cast', { tx: ax, tz: az, id: t ? t.id : null, wall: !t && !!wall });
  },
  /** Where the arrow is now: in its enemy, or where it stuck. */
  snareAnchor(S) {
    if (S.eid != null) {
      const e = this.enemyById(S.eid);
      if (e && !e.dead) { S.x = e.x; S.z = e.z; return e; }
      S.eid = null; // its enemy fell: the arrow lies where it fell
    }
    return null;
  },
  /** Press again: snapped back. */
  triplineRecast(slot) {
    const p = this.player, S = p.snare;
    p.sigRe = null;
    if (!S) return false;
    const e = this.snareAnchor(S);
    const d = dist(S.x, S.z, p.x, p.z) || 1;
    if (e && !(e.def.boss || e.def.heavy || e.def.dummy)) {
      // the enemy on it, yanked to your feet (the hook's haul): struck, and held for the way
      this.hitEnemy(e, S.dmg * TRIP.yank, { source: slot });
      if (!e.dead) { this.stun(e, TRIP.yankStun + d / 34); e.kx = e.kz = 0; (this.sigPulled = this.sigPulled || []).push({ id: e.id, pid: this.cur.pid, slot }); }
      S.until = this.time + 0.6; // the rope trips what it passes as it comes in
      this.emit('sig', { k: 'catch', slot, sig: 'tripline', x: S.x, z: S.z, hx: p.x, hz: p.z, id: e.id, yank: true });
      return true;
    }
    // an arrow in the ground (or in something too heavy to move): you are pulled to it
    const stop = e ? e.radius + p.radius + 0.6 : 0.4, L = d - stop;
    if (L > 0.4) {
      const end = this.clampToArena(p.x + ((S.x - p.x) / d) * L, p.z + ((S.z - p.z) / d) * L, p.radius);
      p.dash = { t: 0, dur: Math.max(0.08, L / TRIP.zip), sx: p.x, sz: p.z, ex: end.x, ez: end.z, hit: new Set(), dmg: 0, refunded: true, slot, frost: 0, deflect: false, width: 0, empower: null };
      p.moveTarget = null;
      S.until = this.time + p.dash.dur + 0.05; S.zip = true;
      if (e) this.hitEnemy(e, S.dmg * TRIP.yank, { source: slot });
      this.emit('sig', { k: 'pull', slot, sig: 'tripline', x: p.x, z: p.z, tx: end.x, tz: end.z, zip: true });
    } else { p.snare = null; this.emit('sig', { k: 'snap', slot, sig: 'tripline', x: S.x, z: S.z }); }
    return true;
  },
  /** Each step: the rope trips what crosses it; it snaps when stretched too far or when its time is up. */
  triplineTick() {
    const p = this.player, S = p && p.snare;
    if (!S) return;
    if (p.dead) { p.snare = null; return; }
    const held = this.snareAnchor(S);
    if (this.time > S.until || (!S.zip && dist(S.x, S.z, p.x, p.z) > TRIP.snap)) {
      p.snare = null;
      if (p.sigRe && p.sigRe.snare) p.sigRe = null;
      this.emit('sig', { k: 'snap', slot: S.slot, sig: 'tripline', x: S.x, z: S.z, hx: p.x, hz: p.z });
      return;
    }
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn' || (held && e === held) || S.trip.includes(e.id)) continue;
      if (segDist(e.x, e.z, p.x, p.z, S.x, S.z) > TRIP.width + e.radius) continue;
      S.trip.push(e.id);
      this.hitEnemy(e, S.dmg * TRIP.trip, { source: S.slot });
      if (e.dead) continue;
      if (e.def.boss || e.def.dummy) { e.slowT = Math.max(e.slowT || 0, TRIP.slowFor); e.slow = Math.max(e.slow || 0, TRIP.bossSlow); if (this.lightSlow) this.lightSlow(e); }
      else this.stun(e, TRIP.stun);
      this.emit('sig', { k: 'trip', slot: S.slot, sig: 'tripline', x: e.x, z: e.z, id: e.id });
    }
  },

  // ---- Bank Shot
  castBankShot(slot, def, x, z, a, dmg, range, say) {
    const p = this.player;
    const path = bankPath(this.obstacles, this.radius, p.x, p.z, a, range || BANK.range, BANK.bounces);
    const struck = new Map();
    for (const seg of path) {
      const mult = 1 + BANK.per * seg.n;
      for (const e of this.enemies) {
        if (e.dead || e.state === 'spawn') continue;
        const n = struck.get(e.id) || 0;
        if (n >= BANK.most || segDist(e.x, e.z, seg.x0, seg.z0, seg.x1, seg.z1) > BANK.width / 2 + e.radius) continue;
        if (n && struck.get(-e.id) === seg.n) continue; // once a piece
        struck.set(e.id, n + 1); struck.set(-e.id, seg.n);
        this.hitEnemy(e, dmg * mult, { source: slot, heavy: seg.n >= 2 || undefined });
      }
    }
    say('cast', { path: path.map((g) => [Math.round(g.x0 * 10) / 10, Math.round(g.z0 * 10) / 10, Math.round(g.x1 * 10) / 10, Math.round(g.z1 * 10) / 10, g.wall ? 1 : 0]) });
  },
};
