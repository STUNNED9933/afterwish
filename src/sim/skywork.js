// (2.84.0) The three archers, reworked (docs/design/berserker-and-bosses.md, 29 December 2026). Each had the same line for a W and the same S.
//
//   Windrunner, whose idea is the wind under everything:
//     W  Updraft         a column of wind where she aims: they go up, and every arrow of her Q that passes through it throws up whatever is in it again; in it herself she is quicker, and blows find her less
//     S  Homeward Arrow  goes out and comes back in a curve to where she is heading: be there and she catches it, and it is ready again and harder, three times over; the fourth is the great one
//   Grovekeeper, whose idea is what grows:
//     W  Briar Wall      a hedge across the way: what stands in it is torn and held back; press again and it closes on everything near
//     S  Seed Pod        thrown, and every spirit of hers shoots at it; it swells, and bursts by how much they gave it
//     Q  Call Spirit     and the ones that stand already all loose at the one she points at
//   Sharpshooter, whose idea is distance:
//     Q  Ricochet        one arrow that glances; two at once from two of them; and the dragon's glance, seven, each harder than the last
//     W  Piercing Shot   whoever stands in the last 3 m of it takes double, and a Wyrmmark
import { dAtan2, dCos, dSin, dHypot } from './dmath.js';
import { unliftable } from './juggle.js';
const dist = (ax, az, bx, bz) => dHypot(ax - bx, az - bz), r2 = (v) => Math.round(v * 100) / 100;
export const SKY = {
  up: { reach: 12, r: 3.4, secs: 4.5, air: 0.95, arrow: 0.6, again: 0.6, speed: 1.35, less: 0.3 },
  home: { len: 14, secs: 1.15, bow: 0.34, width: 1.5, out: 0.55, back: 0.55, catch: 2.4, lead: 4.5, more: 0.3, most: 3, great: 1.7, wait: 4 },
};
export const GROVE = {
  wall: { reach: 11, len: 9, deep: 2, secs: 5, rise: 0.75, every: 0.5, tear: 0.12, slow: 0.45, hold: 0.7, shut: 0.7, near: 4.5 },
  pod: { reach: 12, secs: 2.6, every: 0.26, most: 14, r: 4.8, base: 0.5, per: 0.085, reachS: 16, fly: 0.35 },
  all: { share: 0.6 },
};
export const SNIPE = { sweet: 3, mult: 2, two: 0.6, most: 7, per: 0.12, reach: 14 };
export const GLANCES = {
  names: { type: 'ricochet', names: ['Ricochet', 'Two at Once', "Dragon's Glance"], says: ['an arrow that glances from one to the next', 'two arrows, at two of them, each glancing on its own way', 'one arrow that glances up to seven times, each a little harder than the last'] },
  steps: [{ mult: 0.5 }, { mult: 0.56, two: true }, { mult: 1.58, glance: true, heavy: true, rangeMult: 14 / 11 }],
};
const seg = (px, pz, ax, az, bx, bz) => { const vx = bx - ax, vz = bz - az, t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / (vx * vx + vz * vz || 1))); return dHypot(px - ax - vx * t, pz - az - vz * t); };
export const skyworkMethods = {
  // ---- the Windrunner's W
  castUpdraft(slot, x, z, a, dmg, say) {
    const p = this.player, S = SKY.up, d = Math.min(S.reach, dist(x, z, p.x, p.z)); p.facing = a; p.castLock = 0.12; let n = 0;
    p.updraft = { slot, dmg, x: r2(p.x + dCos(a) * d), z: r2(p.z + dSin(a) * d), until: this.time + S.secs, at: -9 };
    for (const e of this.sigRingFoes(p.updraft.x, p.updraft.z, S.r)) { n++; this.hitEnemy(e, dmg, { source: slot }); if (!e.dead) this.launch(e, S.air); }
    this.sigGale(n); say('cast', { dir: a, tx: p.updraft.x, tz: p.updraft.z, radius: S.r, secs: S.secs });
  },
  /** (world.js 'line') An arrow of her Q: through the column, it takes the wind with it. */
  updraftArrow(a, range, width, dmg) {
    const p = this.player, U = p.updraft, S = SKY.up; if (!U || this.recasting || this.time < U.at + 0.1 || seg(U.x, U.z, p.x, p.z, p.x + dCos(a) * range, p.z + dSin(a) * range) > S.r + width / 2) return; U.at = this.time;
    for (const e of this.sigRingFoes(U.x, U.z, S.r)) { this.hitEnemy(e, dmg * S.arrow, { source: U.slot, sigEcho: true }); if (!e.dead) this.launch(e, S.again); }
    this.emit('sig', { k: 'blow', slot: U.slot, sig: 'updraft', x: U.x, z: U.z, radius: S.r, dir: r2(a) });
  },
  updraftStep() {
    const p = this.player, U = p.updraft; if (p.dead || this.time >= U.until) { p.updraft = null; p.lofted = 0; return; } p.lofted = dist(p.x, p.z, U.x, U.z) <= SKY.up.r ? 1 : 0;
  },
  // ---- the Windrunner's S
  castHome(slot, x, z, a, dmg, say) {
    const p = this.player, S = SKY.home, n = p.homeN && this.time < p.homeUntil ? p.homeN : 0, great = n >= S.most, k = great ? S.great + S.more * S.most : 1 + S.more * n; p.facing = a; p.castLock = 0.1; p.homeN = 0;
    const mv = p.moveTarget ? dAtan2(p.moveTarget.z - p.z, p.moveTarget.x - p.x) : null, go = mv == null ? 0 : Math.min(S.lead, dist(p.moveTarget.x, p.moveTarget.z, p.x, p.z)), to = this.clampToArena(p.x + dCos(mv || 0) * go, p.z + dSin(mv || 0) * go, p.radius), side = n % 2 ? -1 : 1, L = S.len * (great ? 1.2 : 1), W = S.width * (great ? 1.9 : 1);
    const ex = p.x + dCos(a) * L, ez = p.z + dSin(a) * L, way = (ax, az, bx, bz, s) => { const mx = (ax + bx) / 2 + dSin(a) * L * S.bow * s, mz = (az + bz) / 2 - dCos(a) * L * S.bow * s, P = []; for (let i = 0; i <= 8; i++) { const t = i / 8, u = 1 - t; P.push([r2(u * u * ax + 2 * u * t * mx + t * t * bx), r2(u * u * az + 2 * u * t * mz + t * t * bz)]); } return P; };
    const pts = [...way(p.x, p.z, ex, ez, 0), ...way(ex, ez, to.x, to.z, -side).slice(1)].slice(0, 17), H = { slot, dmg: dmg * k, t: 0, pts, i: 0, w: W, hit: [new Set(), new Set()], x: r2(to.x), z: r2(to.z), n, great }; (p.homing = p.homing || []).push(H);
    if (this.evoOn(slot, 'echo')) p.homing.push(Object.assign({}, H, { dmg: H.dmg * 0.5, t: -0.3, hit: [new Set(), new Set()], after: true })); // (4th Job)
    say('cast', { dir: a, pts, secs: S.secs, tx: H.x, tz: H.z, radius: S.catch, n, great, width: W });
  },
  homeStep(dt) {
    const p = this.player, S = SKY.home; if (p.dead) { p.homing = null; return; }
    for (const H of [...p.homing]) {
      H.t += dt; const last = H.pts.length - 1, want = Math.min(last, Math.floor((H.t / S.secs) * last)); if (H.t < 0) continue; while (H.i < want) { const [ax, az] = H.pts[H.i], [bx, bz] = H.pts[H.i + 1], leg = H.i < last / 2 ? 0 : 1; H.i++; for (const e of this.enemies) if (!e.dead && e.state !== 'spawn' && !e.ally && !H.hit[leg].has(e.id) && seg(e.x, e.z, ax, az, bx, bz) <= H.w / 2 + e.radius) { H.hit[leg].add(e.id); this.hitEnemy(e, H.dmg * (leg ? S.back : S.out) * this.bigGame(H.slot, e), { source: H.slot, heavy: H.great }); } if (H.i === Math.round(last / 2) && this.evoOn(H.slot, 'splinter')) for (const e of this.sigRingFoes(bx, bz, 3)) this.hitEnemy(e, H.dmg * 0.3, { source: H.slot, sigEcho: true }); }
      if (H.t < S.secs) continue; p.homing = p.homing.filter((q) => q !== H); if (!p.homing.length) p.homing = null;
      if (H.after) continue; const got = !H.great && dist(p.x, p.z, H.x, H.z) <= S.catch; if (got) { p.homeN = H.n + 1; p.homeUntil = this.time + S.wait; p.cd[H.slot] = Math.min(p.cd[H.slot] || 0, 0.05); this.sigGale(1); } // caught
      this.emit('sig', { k: got ? 'catch' : 'gone', slot: H.slot, sig: 'home', x: H.x, z: H.z, n: got ? p.homeN : 0 });
    }
  },
  // ---- the Grovekeeper's W
  castBriar(slot, x, z, a, dmg, say) {
    const p = this.player, S = GROVE.wall, d = Math.max(2, Math.min(S.reach, dist(x, z, p.x, p.z))); if (p.briar) this.briarShut(); p.facing = a; p.castLock = 0.12;
    const B = p.briar = { slot, dmg, x: r2(p.x + dCos(a) * d), z: r2(p.z + dSin(a) * d), a: a + Math.PI / 2, until: this.time + S.secs, next: this.time + S.every, held: [] }; say('cast', { dir: a, tx: B.x, tz: B.z, len: S.len, deep: S.deep, secs: S.secs });
    for (const e of this.briarFoes(B, 0)) { B.held.push(e.id); this.hitEnemy(e, dmg * S.rise, { source: slot }); if (!e.dead && !unliftable(e)) this.stun(e, S.hold); }
  },
  briarFoes(B, more) { const S = GROVE.wall, hx = dCos(B.a) * S.len / 2, hz = dSin(B.a) * S.len / 2; return this.enemies.filter((e) => !e.dead && e.state !== 'spawn' && !e.ally && seg(e.x, e.z, B.x - hx, B.z - hz, B.x + hx, B.z + hz) <= S.deep / 2 + e.radius + more); },
  briarStep() {
    const p = this.player, B = p.briar, S = GROVE.wall; if (p.dead) { p.briar = null; return; }
    if (this.time >= B.next) { B.next += S.every; for (const e of this.briarFoes(B, 0)) { if (!B.held.includes(e.id)) { B.held.push(e.id); if (!unliftable(e)) this.stun(e, S.hold); } this.hitEnemy(e, B.dmg * S.tear, { source: B.slot, sigEcho: true, chainEcho: true }); e.slowT = Math.max(e.slowT || 0, 0.8); e.slow = Math.max(e.slow || 0, S.slow); } }
    if (this.time >= B.until) this.briarShut();
  },
  /** Pressed again, or its time is up: it closes, and draws in what is near. */
  briarShut() {
    const p = this.player, B = p.briar, S = GROVE.wall; if (!B) return true; p.briar = null; const L = this.briarFoes(B, S.near), c = dCos(B.a), s = dSin(B.a);
    for (const e of L) { if (!unliftable(e)) { const u = (e.x - B.x) * c + (e.z - B.z) * s, k = Math.max(-S.len / 2, Math.min(S.len / 2, u)), tx = B.x + c * k, tz = B.z + s * k, d = dist(e.x, e.z, tx, tz) || 1, go = Math.min(d, 3.4); e.kx = ((tx - e.x) / d) * go * 9; e.kz = ((tz - e.z) / d) * go * 9; } this.hitEnemy(e, B.dmg * S.shut, { source: B.slot, heavy: true }); }
    this.emit('sig', { k: 'shut', slot: B.slot, sig: 'briar', x: B.x, z: B.z, dir: r2(B.a), len: S.len, n: L.length }); return true;
  },
  // ---- the Grovekeeper's S
  castPod(slot, x, z, a, dmg, say) {
    const p = this.player, S = GROVE.pod, d = Math.max(1.5, Math.min(S.reach, dist(x, z, p.x, p.z))); if (p.pod) this.podBurst(); p.facing = a; p.castLock = 0.1;
    p.pod = { slot, dmg, x: r2(p.x + dCos(a) * d), z: r2(p.z + dSin(a) * d), n: 0, from: this.time + S.fly, until: this.time + S.fly + S.secs, next: this.time + S.fly + 0.1 }; say('cast', { dir: a, tx: p.pod.x, tz: p.pod.z, secs: S.fly + S.secs, fly: S.fly });
  },
  podStep() {
    const p = this.player, P = p.pod, S = GROVE.pod; if (p.dead) { p.pod = null; return; }
    if (this.time >= P.next) {
      P.next += S.every; const L = (this.turrets || []).filter((t) => t.pid === this.cur.pid && !t.dead && dist(t.x, t.z, P.x, P.z) <= S.reachS), n = Math.min(S.most - P.n, Math.max(1, L.length)); P.n += n; // (alone, it swells by itself)
      this.emit('sig', { k: 'feed', slot: P.slot, sig: 'pod', x: P.x, z: P.z, n: P.n, most: S.most, from: L.map((t) => [t.x, t.z]) });
    }
    if (P.n >= S.most || this.time >= P.until) this.podBurst();
  },
  podBurst() {
    const p = this.player, P = p.pod, S = GROVE.pod; if (!P) return true; if (this.time < P.from) return true; p.pod = null; let near = null, bd = 1e9;
    for (const e of this.sigRingFoes(P.x, P.z, S.r)) { this.hitEnemy(e, P.dmg * (S.base + S.per * P.n) * this.bigGame(P.slot, e), { source: P.slot, heavy: P.n >= S.most }); const d = dist(e.x, e.z, P.x, P.z); if (!e.dead && d < bd) { bd = d; near = e; } } void near;
    if (this.evoOn(P.slot, 'splinter')) for (const e of this.sigRingFoes(P.x, P.z, S.r + 3)) if (dist(e.x, e.z, P.x, P.z) > S.r + e.radius) this.hitEnemy(e, P.dmg * (S.base + S.per * P.n) * 0.5, { source: P.slot, sigEcho: true }); // (2nd Job)
    if (this.evoOn(P.slot, 'echo')) this.delayed.push({ t: 0.45, kind: 'podAgain', pid: this.cur.pid, slot: P.slot, x: P.x, z: P.z, dmg: P.dmg * (S.base + S.per * P.n) * 0.4, n: P.n }); // (4th Job)
    if (this.placeTurret && (this.turrets || []).filter((t) => t.pid === this.cur.pid).length < ((this.mods.turretMax) || 4)) this.placeTurret(P.x, P.z); // a seed takes root
    this.emit('sig', { k: 'burst', slot: P.slot, sig: 'pod', x: P.x, z: P.z, radius: S.r, n: P.n, most: S.most }); return true;
  },
  podAgain(d) { const S = GROVE.pod; for (const e of this.sigRingFoes(d.x, d.z, S.r)) this.hitEnemy(e, d.dmg, { source: d.slot, sigEcho: true }); this.emit('sig', { k: 'burst', slot: d.slot, sig: 'pod', x: d.x, z: d.z, radius: S.r, n: Math.round(d.n * 0.5), most: S.most, again: true }); },
  /** (3rd Job, Off the Armour) What of hers that is no bank shot does to the big ones. */
  bigGame(slot, e) { return unliftable(e) && this.evoOn(slot, 'armour') ? 1.3 : 1; },
  // ---- the Grovekeeper's Q
  /** (newkits.js 'turret') The spirits that stand already all loose at the one she points at. */
  groveVolley(slot, x, z) {
    const p = this.player, e = this.foeFor ? this.foeFor(x, z, 6, 18, 18, 18) : null; if (!e || slot !== 'q') return; const L = (this.turrets || []).filter((t) => t.pid === this.cur.pid && !t.dead && dist(t.x, t.z, e.x, e.z) <= 18), kq = this.kit.q, d = typeof kq.dmg === 'function' ? this.job3Dmg('q') * GROVE.all.share : 0; void p;
    for (const t of L) { t.facing = dAtan2(e.z - t.z, e.x - t.x); t.shotT = 0.16; if (!e.dead) this.hitEnemy(e, d * (this.mods.turretDmg || 1), { source: 'q', turret: true }); this.emit('turretShot', { id: t.id, x: t.x, z: t.z, tx: r2(e.x), tz: r2(e.z) }); }
  },
  // ---- the Sharpshooter's Q
  /** (world.js 'ricochet') The second press and the third. True: done. */
  glanceStep(slot, def, target, dmg, range, crit) {
    const p = this.player, S = SNIPE; if (slot !== 'q' || !(def.two || def.glance) || !target) return false; const live = this.enemies.filter((e) => !e.dead && e.state !== 'spawn' && !e.ally);
    const run = (first, most, share, per, skip) => { const L = [first]; while (L.length < most) { const l = L[L.length - 1]; let b = null, bd = range; for (const e of live) { if (L.includes(e) || skip.includes(e)) continue; const d = dist(e.x, e.z, l.x, l.z) - e.radius; if (d < bd) { bd = d; b = e; } } if (!b) break; L.push(b); }
      let t = 0, fx = p.x, fz = p.z; const pts = [[p.x, p.z]]; for (const [i, e] of L.entries()) { t += dist(fx, fz, e.x, e.z) / def.speed; fx = e.x; fz = e.z; pts.push([e.x, e.z]); const far = this.mods.qFar > 0 && dist(p.x, p.z, e.x, e.z) > 10 ? 1 + this.mods.qFar : 1; this.delayed.push({ t, kind: 'ricochet', id: e.id, dmg: dmg * share * far * (1 + per * i), crit, sunder: this.mods.qSunder || 0, slot, burst: def.burst || null }); }
      this.emit('cast', { slot, fx: 'ricochet', x: p.x, z: p.z, pts, speed: def.speed, big: def.glance || def.big || undefined }); return L; };
    p.facing = dAtan2(target.z - p.z, target.x - p.x); p.castLock = 0.14; const more = this.mods.qBounces || 0;
    if (def.glance) { run(target, S.most + more, 1, S.per, []); return true; }
    const near = live.filter((e) => e !== target && dist(e.x, e.z, p.x, p.z) <= range + e.radius).sort((u, v) => dist(u.x, u.z, target.x, target.z) - dist(v.x, v.z, target.x, target.z))[0], most = 1 + (def.bounces || 3) + more; run(target, most, S.two, 0, near ? [near] : []); run(near || target, most, S.two, 0, near ? [target] : []); return true;
  },
  /** (world.js, a key pressed) */
  skyAgain(slot) { const p = this.player; if (p.briar && p.briar.slot === slot) return this.briarShut(); if (p.pod && p.pod.slot === slot) return this.podBurst(); return false; },
};
