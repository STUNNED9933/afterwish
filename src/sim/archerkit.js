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
import { dAtan2, dCos, dSin, dHypot } from './dmath.js';

const dist = (ax, az, bx, bz) => dHypot(ax - bx, az - bz);
const segDist = (x, z, ax, az, bx, bz) => {
  const vx = bx - ax, vz = bz - az, L2 = vx * vx + vz * vz;
  const t = L2 > 1e-6 ? Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / L2)) : 0;
  return dHypot(x - (ax + vx * t), z - (az + vz * t));
};

export const TRIP = { range: 13, catch: 0.9, width: 0.45, lasts: 5, snap: 18, first: 0.5, trip: 0.55, stun: 0.9, bossSlow: 0.4, slowFor: 1.5, yank: 1, yankStun: 1, zip: 30 };
export const BANK = { range: 26, bounces: 3, per: 0.33, width: 1.1, most: 2 };
/** (2.8.0) The Evolutions' numbers (sim/evolve.js names and explains them). */
export const EVO_ARCHER = { stakesFor: 6, stakesEvery: 1.5, throughRange: 20, volley: 0.6, volleyReach: 20, splinter: 3, splinterShare: 0.5, homeBack: 2.5, echoDelay: 0.8, echoShare: 0.5 };
/** What Bank Shot may rebound off for this hero: the map's things, and (Off the Armour) bosses and heavy enemies. */
export function bankObstacles(world, armour) {
  // (2.42.0) Through the Grove: a Grovekeeper's own spirits stand in its way as a tree would (sim/pathkit.js)
  const me = world.player, pid = world.cur ? world.cur.pid : world.selfPid != null ? world.selfPid : 0;
  const mine = me && me.spec === 'grovekeeper' ? (world.turrets || []).filter((t) => t.pid === pid && dist(t.x, t.z, me.x, me.z) > 1.2).map((t) => ({ x: t.x, z: t.z, r: 0.7, spirit: t.id })) : [];
  if (!armour) return mine.length ? (world.obstacles || []).concat(mine) : world.obstacles;
  const big = (world.enemies || []).filter((e) => !e.dead && e.state !== 'spawn' && e.def && (e.def.boss || e.def.heavy || e.elite)).map((e) => ({ x: e.x, z: e.z, r: e.radius || 1, foe: e.id }));
  return big.length || mine.length ? (world.obstacles || []).concat(big, mine) : world.obstacles;
}

/** What an arrow may rebound off: what blocks the way (not people, not the soft things only some can see). */
const solid = (ob) => !ob.soft && ob.kind !== 'npc' && (ob.shape === 'box' ? ob.hw > 0 && ob.hd > 0 : ob.r > 0);

/** Where a ray from (x, z) along (c, s) first meets an obstacle or the map's edge, within `max`: { t, nx, nz } or null. */
export function rayHit(obstacles, R, x, z, c, s, max) {
  let best = null, cur = null;
  const take = (t, nx, nz, edge) => { if (t > 1e-4 && t <= max && (!best || t < best.t)) best = { t, nx, nz, edge: !!edge, foe: cur && cur.foe != null ? cur.foe : undefined, spirit: cur && cur.spirit != null ? cur.spirit : undefined }; };
  for (const ob of obstacles || []) {
    if (!solid(ob)) continue;
    cur = ob;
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
  cur = null;
  if (R > 0) {
    // the edge of the map, from inside: |p + t u| = R
    const b = x * c + z * s, cc = x * x + z * z - R * R, disc = b * b - cc;
    if (disc >= 0) { const t = -b + Math.sqrt(disc); if (t > 1e-4) { const hx = x + c * t, hz = z + s * t, L = dHypot(hx, hz) || 1; take(t, -hx / L, -hz / L, true); } }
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
    out.push({ x0: px, z0: pz, x1: ex, z1: ez, n: k, wall: !!h, edge: !!(h && h.edge), foe: h ? h.foe : undefined, spirit: h ? h.spirit : undefined });
    left -= t;
    if (!h) break;
    const dot = c * h.nx + s * h.nz;
    c -= 2 * dot * h.nx; s -= 2 * dot * h.nz;
    const L = dHypot(c, s) || 1; c /= L; s /= L;
    px = ex + h.nx * 0.05; pz = ez + h.nz * 0.05;
  }
  return out;
}

/**
 * (2.15.4) Ko Ko: "sharpshooter's bank shot is hard to aim to rebound consistently, maybe if obstacles are blocking between
 * player and target on cursor, the ricochet indicator could change automatically". The enemy nearest the cursor (within
 * `pick` m of it): if the way to it is blocked by a tree, rock or wall, the angle is found for you: of every way round
 * (`tries` of them), the one whose rebounds pass through it, fewest rebounds first, then nearest where you pointed.
 * Returns the direction to loose (the cursor's own if nothing is blocked, or nothing round finds it), and the target.
 */
export const BANK_AUTO = { pick: 5, tries: 120 };
export function bankAuto(obstacles, R, x, z, dir, len, bounces, foes, gx, gz) {
  let t = null, best = BANK_AUTO.pick;
  for (const e of foes) { const d = dHypot(e.x - gx, e.z - gz) - (e.radius || 0.6); if (d < best) { best = d; t = e; } }
  if (!t) return { dir, target: null, auto: false };
  const tr = (t.radius || 0.6) + BANK.width / 2;
  const reaches = (path) => { for (const g of path) if (segDist(t.x, t.z, g.x0, g.z0, g.x1, g.z1) <= tr) return g.n + 1; return 0; };
  const toT = dAtan2(t.z - z, t.x - x), dT = dHypot(t.x - x, t.z - z);
  const h = rayHit(obstacles, R, x, z, dCos(toT), dSin(toT), Math.max(0.1, dT - (t.radius || 0.6)));
  if (!h) return { dir, target: t, auto: false }; // the way is clear: as you aim it
  if (reaches(bankPath(obstacles, R, x, z, dir, len, bounces))) return { dir, target: t, auto: false }; // already finds it
  let pick = null, pn = 99, pd = 9;
  for (let i = 0; i < BANK_AUTO.tries; i++) {
    const a = (i / BANK_AUTO.tries) * Math.PI * 2;
    const n = reaches(bankPath(obstacles, R, x, z, a, len, bounces));
    if (!n || n === 1) continue; // straight there is blocked: a way round only
    let da = Math.abs(a - dir) % (Math.PI * 2); if (da > Math.PI) da = Math.PI * 2 - da;
    if (n < pn || (n === pn && da < pd)) { pick = a; pn = n; pd = da; }
  }
  return pick == null ? { dir, target: t, auto: false } : { dir: pick, target: t, auto: true };
}

// (2.13.4) Arrow Storm's cage: a ring of arrows round the storm; what was inside when it opened is kept in
export const CAGE = { share: 0.12, trip: 0.8, edge: 0.4 };

export const archerKitMethods = {
  /** (2.13.4) The storm opens: everything inside is caged. */
  cageOpen(z) {
    const p = this.player, ids = [];
    for (const e of this.enemies) if (!e.dead && e.state !== 'spawn' && !e.def.boss && !e.def.dummy && dist(e.x, e.z, z.x, z.z) <= z.radius + e.radius * 0.5) ids.push(e.id);
    p.cage = { x: z.x, z: z.z, r: z.radius, until: this.time + z.lasts, ids, dmg: z.total, slot: z.slot };
    this.emit('sig', { k: 'cage', slot: z.slot, sig: 'storm', x: z.x, z: z.z, radius: z.radius, lasts: z.lasts });
  },
  /** Each step: a caged enemy at the ring is tripped, struck and thrown back in. */
  cageTick() {
    const p = this.player, C = p.cage;
    if (!C) return;
    if (p.dead || this.time > C.until) { p.cage = null; return; }
    for (const id of C.ids) {
      const e = this.enemyById(id);
      if (!e || e.dead) continue;
      const d = dist(e.x, e.z, C.x, C.z);
      if (d < C.r - CAGE.edge) continue;
      const k = (C.r - CAGE.edge - 0.8) / (d || 1), at = this.clampToArena(C.x + (e.x - C.x) * k, C.z + (e.z - C.z) * k, e.radius);
      e.x = at.x; e.z = at.z; e.kx = e.kz = 0;
      this.hitEnemy(e, C.dmg * CAGE.share, { source: C.slot });
      if (!e.dead) this.stun(e, CAGE.trip);
      this.emit('sig', { k: 'caged', slot: C.slot, sig: 'storm', x: e.x, z: e.z, id: e.id });
    }
  },
  // ---- Tripline
  castTripline(slot, def, x, z, a, dmg, range, say) {
    const p = this.player, c = dCos(a), s = dSin(a), through = this.evoOn && this.evoOn(slot, 'through'), reach = through ? EVO_ARCHER.throughRange : range || TRIP.range;
    // the first enemy on its line, or what it sticks in: a tree, a rock, the map's edge, the ground at its reach
    const wall = rayHit(this.obstacles, this.radius, p.x, p.z, c, s, reach);
    const far = wall ? wall.t : reach;
    if (through) {
      // (2.8.0) Through and Into: through every enemy on its line, each tripped as it passes; it sticks only in what is solid
      const passed = [];
      for (const e of this.enemies) {
        if (e.dead || e.state === 'spawn') continue;
        const rx = e.x - p.x, rz = e.z - p.z, along = rx * c + rz * s;
        if (along < 0 || along > far + e.radius || Math.abs(-rx * s + rz * c) > TRIP.catch + e.radius) continue;
        passed.push(e);
      }
      const ax = p.x + c * far, az = p.z + s * far;
      p.snare = { slot, x: ax, z: az, eid: null, until: this.time + TRIP.lasts, dmg, trip: [], wall: !!wall, snap: EVO_ARCHER.throughRange + 4 }; // (its rope is as long as its reach, and a little more)
      p.sigRe = { slot, until: this.time + TRIP.lasts, snare: true };
      say('cast', { tx: ax, tz: az, id: null, wall: !!wall, through: true });
      for (const e of passed) this.tripOne(p.snare, e);
      return;
    }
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
  triplineRecast(slot, x, z) {
    const p = this.player, S = p.snare;
    p.sigRe = null;
    if (!S) return false;
    const e = this.snareAnchor(S);
    const d = dist(S.x, S.z, p.x, p.z) || 1;
    if (this.evoOn(slot, 'stakes') && Number.isFinite(x)) {
      // (2.8.0) Two Stakes: a second arrow where you aim, and the rope strung between the two as a standing trap line
      const a = dHypot(x - p.x, z - p.z) > 0.05 ? dAtan2(z - p.z, x - p.x) : p.facing, c = dCos(a), s = dSin(a);
      const wall = rayHit(this.obstacles, this.radius, p.x, p.z, c, s, TRIP.range);
      let far = wall ? wall.t : TRIP.range;
      for (const f of this.enemies) { if (f.dead || f.state === 'spawn') continue; const rx = f.x - p.x, rz = f.z - p.z, al = rx * c + rz * s; if (al >= 0 && al < far && Math.abs(-rx * s + rz * c) <= TRIP.catch + f.radius) far = al; }
      const bx = p.x + c * far, bz = p.z + s * far;
      p.snare = null;
      p.traps = (p.traps || []).concat([{ slot, ax: Math.round(S.x * 100) / 100, az: Math.round(S.z * 100) / 100, bx: Math.round(bx * 100) / 100, bz: Math.round(bz * 100) / 100, until: this.time + EVO_ARCHER.stakesFor, dmg: S.dmg, hit: {} }]).slice(-2);
      this.emit('sig', { k: 'trap', slot, sig: 'tripline', x: S.x, z: S.z, tx: bx, tz: bz, secs: EVO_ARCHER.stakesFor, hx: p.x, hz: p.z });
      return true;
    }
    this.snapTripped(S, slot, e ? e.id : null);
    if (e && !(e.def.boss || e.def.heavy || e.def.dummy)) {
      // the enemy on it, yanked to your feet (the hook's haul): struck, and held for the way
      this.hitEnemy(e, S.dmg * TRIP.yank, { source: slot });
      if (!e.dead) { this.stun(e, TRIP.yankStun + d / 34); e.kx = e.kz = 0; (this.sigPulled = this.sigPulled || []).push({ id: e.id, pid: this.cur.pid, slot }); }
      S.until = this.time + 0.6; // the rope trips what it passes as it comes in
      this.emit('sig', { k: 'catch', slot, sig: 'tripline', x: S.x, z: S.z, hx: p.x, hz: p.z, id: e.id, yank: true });
      return true;
    }
    if (this.rkRope(S, slot, e, x, z)) return true; // (2.68.0) each Archer her own way along it (sim/rkeys.js)
    // an arrow in the ground (or in something too heavy to move): you are pulled to it
    const stop = e ? e.radius + p.radius + 0.6 : 0.4, L = d - stop;
    if (L > 0.4) {
      const end = this.clampToArena(p.x + ((S.x - p.x) / d) * L, p.z + ((S.z - p.z) / d) * L, p.radius);
      p.dash = { t: 0, dur: Math.max(0.08, L / TRIP.zip), sx: p.x, sz: p.z, ex: end.x, ez: end.z, hit: new Set(), dmg: 0, refunded: true, slot, frost: 0, deflect: false, width: 0, empower: null };
      p.moveTarget = null;
      S.until = this.time + p.dash.dur + 0.05; S.zip = true;
      if (e) this.hitEnemy(e, S.dmg * TRIP.yank, { source: slot });
      this.emit('sig', { k: 'pull', slot, sig: 'tripline', x: p.x, z: p.z, tx: end.x, tz: end.z, zip: true });
      if (this.kit[slot].rope === 'sharpshooter') this.rkZip(slot, S.dmg); // (2.68.0) Zipline
    } else { p.snare = null; this.emit('sig', { k: 'snap', slot, sig: 'tripline', x: S.x, z: S.z }); }
    return true;
  },
  /** Each step: the rope trips what crosses it; it snaps when stretched too far or when its time is up. */
  triplineTick() {
    const p = this.player, S = p && p.snare;
    if (!S) return;
    if (p.dead) { p.snare = null; return; }
    const held = this.snareAnchor(S);
    if (this.time > S.until || (!S.zip && dist(S.x, S.z, p.x, p.z) > (S.snap || TRIP.snap))) {
      p.snare = null;
      if (p.sigRe && p.sigRe.snare) p.sigRe = null;
      this.emit('sig', { k: 'snap', slot: S.slot, sig: 'tripline', x: S.x, z: S.z, hx: p.x, hz: p.z });
      return;
    }
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn' || (held && e === held) || S.trip.includes(e.id)) continue;
      if (segDist(e.x, e.z, p.x, p.z, S.x, S.z) > TRIP.width + e.radius) continue;
      this.tripOne(S, e);
    }
  },
  /** One enemy caught on a rope: struck and tripped (a boss is slowed); `S.trip` remembers it. */
  tripOne(S, e) {
    if (S.trip && !S.trip.includes(e.id)) S.trip.push(e.id);
    this.hitEnemy(e, S.dmg * TRIP.trip, { source: S.slot });
    if (this.player.spec === 'sharpshooter' && !e.dead) this.addWyrmmark(e, 1); // (2.42.0) Marked Line
    if (e.dead) return;
    if (e.def.boss || e.def.dummy) { e.slowT = Math.max(e.slowT || 0, TRIP.slowFor); e.slow = Math.max(e.slow || 0, TRIP.bossSlow); if (this.lightSlow) this.lightSlow(e); }
    else this.stun(e, TRIP.stun);
    this.emit('sig', { k: 'trip', slot: S.slot, sig: 'tripline', x: e.x, z: e.z, id: e.id });
  },
  /** (2.8.0) Two Stakes: the trap lines a hero has strung (player.traps), each tripping what crosses it every so often. */
  trapTick() {
    const p = this.player, T = p.traps;
    if (!T || !T.length) return;
    p.traps = T.filter((L) => this.time <= L.until);
    for (const L of p.traps) for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn') continue;
      if ((L.hit[e.id] ?? -99) + EVO_ARCHER.stakesEvery > this.time) continue;
      if (segDist(e.x, e.z, L.ax, L.az, L.bx, L.bz) > TRIP.width + e.radius) continue;
      L.hit[e.id] = this.time;
      this.tripOne({ slot: L.slot, dmg: L.dmg }, e);
    }
    if (!p.traps.length) p.traps = undefined;
  },
  /** (2.8.0) Drag Line and Snap Volley: what the snap back does to every enemy the rope tripped. */
  snapTripped(S, slot, but) {
    const p = this.player, ids = (S.trip || []).filter((id) => id !== but);
    if (this.evoOn(slot, 'drag')) {
      let n = 0;
      for (const id of ids) {
        const e = this.enemyById(id);
        if (!e || e.dead || e.def.boss || e.def.heavy || e.def.dummy) continue;
        this.stun(e, TRIP.yankStun); e.kx = e.kz = 0;
        (this.sigPulled = this.sigPulled || []).push({ id: e.id, pid: this.cur.pid, slot });
        n++;
      }
      if (n) this.emit('sig', { k: 'drag', slot, sig: 'tripline', x: p.x, z: p.z, n });
    }
    if (this.evoOn(slot, 'volley')) {
      const pts = [];
      for (const id of ids) {
        const e = this.enemyById(id);
        if (!e || e.dead || dist(e.x, e.z, p.x, p.z) > EVO_ARCHER.volleyReach) continue;
        pts.push([Math.round(e.x * 10) / 10, Math.round(e.z * 10) / 10]);
        this.hitEnemy(e, S.dmg * EVO_ARCHER.volley, { source: slot });
      }
      if (pts.length) this.emit('sig', { k: 'volley', slot, sig: 'tripline', x: p.x, z: p.z, pts });
    }
  },

  // ---- Bank Shot
  castBankShot(slot, def, x, z, a, dmg, range, say) {
    const p = this.player, on = (id) => this.evoOn && this.evoOn(slot, id), obs = bankObstacles(this, on('armour'));
    a = bankAuto(obs, this.radius, p.x, p.z, a, range || BANK.range, BANK.bounces, this.enemies.filter((e) => !e.dead && e.state !== 'spawn' && !e.ally), x, z).dir; // (2.15.4) round what is in the way, for you
    p.facing = a;
    const path = bankPath(obs, this.radius, p.x, p.z, a, range || BANK.range, BANK.bounces);
    const struck = new Map();
    const strike = (seg, mult) => {
      for (const e of this.enemies) {
        if (e.dead || e.state === 'spawn') continue;
        const n = struck.get(e.id) || 0;
        // (an enemy it rebounds off, Off the Armour, is struck as it turns even though the arrow stops short of its middle)
        const onIt = seg.foe === e.id || segDist(e.x, e.z, seg.x0, seg.z0, seg.x1, seg.z1) <= BANK.width / 2 + e.radius;
        if (n >= BANK.most || !onIt) continue;
        if (n && struck.get(-e.id) === seg.n) continue; // once a piece
        struck.set(e.id, n + 1); struck.set(-e.id, seg.n);
        this.hitEnemy(e, dmg * mult, { source: slot, heavy: seg.n >= 2 || undefined, forceCrit: (seg.n >= 1 && p.spec === 'sharpshooter') || undefined /* (2.42.0) Called Angle */ });
      }
    };
    const splinters = [];
    for (const seg of path) {
      const mult = 1 + BANK.per * seg.n;
      strike(seg, mult);
      if (on('splinter') && seg.wall && !seg.edge && seg.foe == null) {
        // (2.8.0) Splinters: the wood or stone it struck bursts, round where it struck
        for (const e of this.enemies) if (!e.dead && e.state !== 'spawn' && dist(e.x, e.z, seg.x1, seg.z1) <= EVO_ARCHER.splinter + e.radius) this.hitEnemy(e, dmg * mult * EVO_ARCHER.splinterShare, { source: slot });
        splinters.push([Math.round(seg.x1 * 10) / 10, Math.round(seg.z1 * 10) / 10]);
      }
    }
    const last = path[path.length - 1];
    let home = null;
    if (on('home') && last) {
      // (2.8.0) Homecoming: from the end of its path straight back to the archer, through all between; caught, it gives time back
      home = { x0: last.x1, z0: last.z1, x1: p.x, z1: p.z, n: last.n, wall: false };
      for (const e of this.enemies) if (!e.dead && e.state !== 'spawn' && segDist(e.x, e.z, home.x0, home.z0, home.x1, home.z1) <= BANK.width / 2 + e.radius) this.hitEnemy(e, dmg * (1 + BANK.per * last.n), { source: slot });
      if (p.cd[slot] > 0) p.cd[slot] = Math.max(0, p.cd[slot] - EVO_ARCHER.homeBack);
    }
    this.pathBank(slot, dmg, path); // (2.42.0) sim/pathkit.js
    if (on('echo') && path.length) this.delayed.push({ t: EVO_ARCHER.echoDelay, kind: 'jobBankEcho', pid: this.cur.pid, slot, dmg, path: path.map((g) => [g.x0, g.z0, g.x1, g.z1, g.n]) });
    const r1 = (v) => Math.round(v * 10) / 10;
    say('cast', { path: path.map((g) => [r1(g.x0), r1(g.z0), r1(g.x1), r1(g.z1), g.wall ? 1 : 0]), splinters: splinters.length ? splinters : undefined, home: home ? [r1(home.x0), r1(home.z0), r1(home.x1), r1(home.z1)] : undefined });
  },
  /** (2.8.0) Echo Path: the second arrow, from the end of the path back to where it began, for half. */
  bankEcho(d) {
    const segs = d.path.slice().reverse();
    for (const [x1, z1, x0, z0, n] of segs) for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn' || segDist(e.x, e.z, x0, z0, x1, z1) > BANK.width / 2 + e.radius) continue;
      this.hitEnemy(e, d.dmg * (1 + BANK.per * n) * EVO_ARCHER.echoShare, { source: d.slot });
    }
    const r1 = (v) => Math.round(v * 10) / 10;
    this.emit('sig', { k: 'echo', slot: d.slot, sig: 'bank', x: segs[0][2], z: segs[0][3], path: segs.map(([a, b, c, e2]) => [r1(c), r1(e2), r1(a), r1(b), 0]), hero: d.pid });
  },
};
