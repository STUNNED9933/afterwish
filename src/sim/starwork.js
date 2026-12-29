// (2.90.0) The Ley Mage, a new and simpler kit. Ko Ko, 29 December 2026: "its effects and sounds are not bad just that the kit itself is not good compared to the other kits, also a little to complicated especially with
// the r using resonance whose term also overlaps with our arcane force". So: no circle to stand in, no Resonance, no star that spends it. Her effects and sounds stay.
//
//   One idea: STARS. Every skill she lands puts a star in orbit round her, up to five. They strike whatever they touch as she moves. R throws them all.
//   Q  Ley Bolt     as it was           W  Ley Well    as it was
//   R  Starfall     every star she has, one after another, at whoever is near her cursor; the fifth is a great one
//   E  Ley Step     away; again within three seconds, back
//   A  Ley Circle   goes where she goes, and pulses; every skill she lands is answered by three lances out of it (as the Ascendant, always). Again: it opens out, and throws them up
//   S  Upfall       the ground lets go of them: up they fall, and hang, and come down. Again: down, now
//   D  Wide Orbit   her stars swing out wide. Again: in, and everybody with them
//   F  Ley Tether   everybody near the one she points at is pulled into it
//   X  Event Horizon  a hole over her head: it draws them in and swallows their shots, and each shot is a star
//   T  Cataclysm    a Limit Break like the others': a star falls, and she is the Ley Ascendant; her stars come by themselves
import { dAtan2, dCos, dSin, dHypot } from './dmath.js';
import { unliftable } from './juggle.js';
const dist = (ax, az, bx, bz) => dHypot(ax - bx, az - bz), r2 = (v) => Math.round(v * 100) / 100, TAU = Math.PI * 2;
export const STARS = {
  most: 5, orbit: { r: 2.5, turn: 2.8, near: 1, every: 0.6, share: 0.05 },
  fall: { reach: 17, gap: 0.075, fly: 0.24, r: 2.5, share: 0.2, great: 0.62, greatR: 5, least: 2, air: 0.9 },
  back: { secs: 3 },
  ring: { every: 1, share: 0.055, burst: 0.5, burstR: 8.5, air: 0.9, lances: 3, lance: 0.1, lanceR: 1.8, form: 0.3, first: 0.14, gap: 0.07 },
  up: { reach: 14, r: 5, first: 0.3, hang: 1.25, fall: 0.8, sooner: 1.2, heavy: 0.35 },
  wide: { secs: 5, r: 5.6, turn: 5.6, every: 0.4, share: 0.075, least: 3, pull: 7.5, snap: 0.55 },
  tie: { reach: 13, r: 7, most: 10, first: 0.45, meet: 0.3, clash: 0.9, per: 0.06, clashR: 3.6, stun: 1 },
  hole: { secs: 4, r: 10, near: 2.4, pull: 5.5, every: 0.5, share: 0.05, end: 0.75, endR: 8, air: 1, eats: 5 },
  sky: { every: 0.8 },
};
export const starworkMethods = {
  starMost() { return Math.max(STARS.most, this.mods.leyMax || 0); },
  addStar(n = 1) { const p = this.player, was = p.reso || 0, max = this.starMost(); p.reso = Math.min(max, was + n); if (p.reso !== was) this.emit('resonance', { x: p.x, z: p.z, n: p.reso, max, hero: this.cur ? this.cur.pid : 0 }); },
  /** (hitEnemy, after a blow of hers) A skill of hers landed: a star, once a press (two inside her circle). */
  starFeed(src, opts, e) { const p = this.player; if (opts.star || opts.basic || opts.job || !src || src === 'basic' || src === 'x' || !this.kit[src] || p.starSeq === this.castSeq) return; p.starSeq = this.castSeq; this.addStar(1); if (p.inLey && e) this.leyAnswer(e); },
  /** (A, while the circle is up; and always as the Ley Ascendant) Ko Ko, 29 December 2026: "her a skill should not be a simple casting speed up ... it should instead do bonus attacks on skills, with bossing form always having it up even outside existing ley circle". */
  leyAnswer(e) { const p = this.player, S = STARS.ring, L = p.ley, dmg = L && L.dmg > 0 ? L.dmg * S.lance : this.job3Dmg('q') * S.form, r = L ? L.r : 3.2, a = dAtan2(e.z - p.z, e.x - p.x), pts = []; for (let i = 0; i < S.lances; i++) { const b = a + (i - (S.lances - 1) / 2) * 1.15, t = S.first + i * S.gap, x = p.x + dCos(b) * r, z = p.z + dSin(b) * r; pts.push([r2(x), r2(z), r2(t)]); this.delayed.push({ t, kind: 'star', k: 'lance', pid: this.cur.pid, slot: 'w', id: e.id, x: r2(e.x), z: r2(e.z), dmg }); } this.emit('sig', { k: 'lance', slot: 'w', sig: 'ring', x: r2(p.x), z: r2(p.z), id: e.id, tx: r2(e.x), tz: r2(e.z), pts }); },
  /** Where star `i` of `n` is now. */
  starAt(i, n) { const p = this.player, S = STARS.orbit, r = p.starR || S.r, a = (p.starA || 0) + (i / n) * TAU; return [p.x + dCos(a) * r, p.z + dSin(a) * r]; },
  starStep(dt) {
    const p = this.player, S = STARS.orbit, W = p.wide, n = p.reso || 0; if (p.dead) { p.reso = 0; p.wide = p.upfall = p.hole = p.leyBack = null; return; }
    if (p.leyBack && this.time > p.leyBack.until) p.leyBack = null; if (W && this.time >= W.until) this.wideSnap(); if (p.upfall && this.time >= p.upfall.until) this.upCrash(1); if (p.hole) this.holeStep(dt);
    if (p.form && p.form.id === 'leymage' && !(p.skyStar > this.time)) { p.skyStar = this.time + STARS.sky.every; this.addStar(1); } if (!n) return;
    const want = p.wide ? STARS.wide.r : S.r; p.starR = (p.starR || S.r) + (want - (p.starR || S.r)) * Math.min(1, dt * 7); p.starA = ((p.starA || 0) + (p.wide ? STARS.wide.turn : S.turn) * dt) % TAU;
    const H = p.starHit || (p.starHit = {}), dmg = p.wide ? p.wide.dmg * STARS.wide.share : null; let d = 0;
    for (let i = 0; i < n; i++) { const [x, z] = this.starAt(i, n); for (const e of this.enemies) { if (e.dead || e.state === 'spawn' || e.ally || H[e.id] > this.time || dist(e.x, e.z, x, z) > S.near + e.radius) continue; H[e.id] = this.time + (p.wide ? STARS.wide.every : S.every); this.hitEnemy(e, dmg ?? (d ||= this.job3Dmg('x') * S.share), { source: p.wide ? p.wide.slot : 'x', star: true, sigPet: true }); this.emit('sig', { k: 'touch', slot: 'x', sig: 'stars', x: r2(x), z: r2(z) }); } }
    if (this.tick % 240 === 0) for (const k in H) if (H[k] < this.time) delete H[k];
  },
  // ---- R: Starfall
  castStars(slot, x, z, a, dmg, say) {
    const p = this.player, S = STARS.fall, n = Math.max(S.least, p.reso || 0), L = this.enemies.filter((e) => !e.dead && e.state !== 'spawn' && !e.ally && dist(e.x, e.z, p.x, p.z) - e.radius <= S.reach).sort((u, v) => dist(u.x, u.z, x, z) - u.radius - dist(v.x, v.z, x, z) + v.radius), near = L.filter((e) => dist(e.x, e.z, x, z) <= 8), T = near.length ? near : L.slice(0, 1), pts = []; p.facing = a; p.castLock = 0.14; p.reso = 0;
    const d0 = Math.min(S.reach, dist(x, z, p.x, p.z)), at = this.clampToArena(p.x + dCos(a) * d0, p.z + dSin(a) * d0, 0.5);
    for (let i = 0; i < n; i++) { const great = i === n - 1 && n >= STARS.most, e = great ? T[0] : T[i % Math.max(1, T.length)], t = S.fly + i * S.gap + (great ? 0.12 : 0), tx = e ? e.x : at.x + dCos(i * 2.4) * 1.6 * (great ? 0 : 1), tz = e ? e.z : at.z + dSin(i * 2.4) * 1.6 * (great ? 0 : 1); pts.push([r2(tx), r2(tz), r2(t), great ? 1 : 0, e ? e.id : 0]); this.delayed.push({ t, kind: 'star', k: 'fall', pid: this.cur.pid, slot, id: e ? e.id : 0, x: r2(tx), z: r2(tz), great, dmg: dmg * (great ? S.great : S.share) }); }
    say('cast', { dir: a, n, pts, a0: r2(p.starA || 0), r0: r2(p.starR || STARS.orbit.r) });
  },
  // ---- E, again: back
  stepBack() { const p = this.player, B = p.leyBack; if (!B || p.dead || p.dash || p.leap) return false; p.leyBack = null; if (p.sigRe && p.sigRe.back) p.sigRe = null; const to = this.clampToArena(B.x, B.z, p.radius), fx = p.x, fz = p.z; p.x = p.px = to.x; p.z = p.pz = to.z; p.moveTarget = null; p.hideT = Math.max(p.hideT || 0, 0.12); this.emit('cast', { slot: 'e', fx: 'blink', x: fx, z: fz, ex: to.x, ez: to.z, ley: true, back: true }); return true; },
  // ---- A: Ley Circle (newkits.js draws it and moves it with her)
  ringPulse() { const p = this.player, L = p.ley, S = STARS.ring; if (!L || !(L.dmg > 0)) return; for (const e of this.sigRingFoes(p.x, p.z, L.r)) this.hitEnemy(e, L.dmg * S.share, { source: 'w', star: true, sigPet: true }); this.emit('sig', { k: 'pulse', slot: 'w', sig: 'ring', x: r2(p.x), z: r2(p.z), radius: L.r }); },
  ringOpen() { const p = this.player, L = p.ley, S = STARS.ring; if (!L) return false; p.ley = null; if (p.sigRe && p.sigRe.ring) p.sigRe = null; let n = 0; const left = Math.max(0, Math.floor(L.t)); for (const e of this.sigRingFoes(p.x, p.z, S.burstR)) { n++; this.hitEnemy(e, (L.dmg || 0) * (S.burst + left * S.share * 0.8), { source: 'w', heavy: true }); if (!e.dead) this.launch(e, S.air); } this.emit('sig', { k: 'open', slot: 'w', sig: 'ring', x: r2(p.x), z: r2(p.z), radius: S.burstR, from: L.r, n }); return true; },
  // ---- S: Upfall
  castUp(slot, x, z, a, dmg, say) {
    const p = this.player, S = STARS.up, d = Math.min(S.reach, dist(x, z, p.x, p.z)), at = this.clampToArena(p.x + dCos(a) * d, p.z + dSin(a) * d, 0.5), ids = [], hang = S.hang + (this.evoOn(slot, 'binding') ? 0.5 : 0); if (p.upfall) this.upCrash(1); p.facing = a; p.castLock = 0.12;
    for (const e of this.sigRingFoes(at.x, at.z, S.r)) { this.hitEnemy(e, dmg * S.first, { source: slot }); if (e.dead) continue; ids.push(e.id); this.launch(e, hang); } p.upfall = { slot, dmg, x: r2(at.x), z: r2(at.z), ids, until: this.time + hang }; p.sigRe = { slot, until: p.upfall.until, up: true }; say('cast', { dir: a, tx: p.upfall.x, tz: p.upfall.z, radius: S.r, secs: hang, ids });
  },
  upCrash(k) {
    const p = this.player, U = p.upfall, S = STARS.up; if (!U) return false; p.upfall = null; if (p.sigRe && p.sigRe.up) p.sigRe = null; const pts = [], left = Math.max(0, U.until - this.time); for (const id of U.ids) { const e = this.enemyById(id); if (!e || e.dead) continue; pts.push([r2(e.x), r2(e.z)]); this.hitEnemy(e, U.dmg * S.fall * k * (unliftable(e) ? 1 + S.heavy : 1), { source: U.slot, heavy: true }); if (e.dead) continue; e.airT = 0; this.stun(e, 0.5); } if (this.evoOn(U.slot, 'glyph')) for (const e of this.enemies) if (!e.dead && e.state !== 'spawn' && !e.ally && pts.some(([x, z]) => dist(e.x, e.z, x, z) <= 3 + e.radius)) this.hitEnemy(e, U.dmg * 0.33, { source: U.slot, sigEcho: true }); this.emit('sig', { k: 'crash', slot: U.slot, sig: 'upfall', x: U.x, z: U.z, radius: S.r, pts, early: left > 0.05 || undefined }); return true;
  },
  // ---- D: Wide Orbit
  castWide(slot, a, dmg, say) { const p = this.player, S = STARS.wide; if ((p.reso || 0) < S.least) this.addStar(S.least - (p.reso || 0)); p.castLock = 0.08; p.wide = { slot, dmg, until: this.time + S.secs }; p.starHit = {}; p.sigRe = { slot, until: p.wide.until, wide: true }; say('cast', { dir: a, secs: S.secs, radius: S.r }); },
  wideSnap() {
    const p = this.player, W = p.wide, S = STARS.wide; if (!W) return false; p.wide = null; if (p.sigRe && p.sigRe.wide) p.sigRe = null; let i = 0; const pts = [];
    for (const e of this.sigRingFoes(p.x, p.z, S.pull)) { pts.push([r2(e.x), r2(e.z)]); this.hitEnemy(e, W.dmg * S.snap, { source: W.slot, heavy: true, star: true }); if (e.dead || unliftable(e)) continue; const q = i++ * 2.4, w = 1.7 + 0.1 * i; this.stun(e, 0.7); e.kx = e.kz = 0; (this.sigPulled = this.sigPulled || []).push({ id: e.id, pid: this.cur.pid, slot: W.slot, tx: p.x + dCos(q) * w, tz: p.z + dSin(q) * w, stop: 0.2 }); } this.emit('sig', { k: 'snap', slot: W.slot, sig: 'wide', x: r2(p.x), z: r2(p.z), radius: S.pull, pts }); return true;
  },
  // ---- F: Ley Tether
  castTie(slot, x, z, a, dmg, say) {
    const p = this.player, S = STARS.tie, A = this.rkFoe(x, z, S.reach); if (!A) { this.emit('noTarget', { slot, x: p.x, z: p.z }); p.cd[slot] = 0.3; return; } p.facing = dAtan2(A.z - p.z, A.x - p.x); p.castLock = 0.12;
    const L = this.sigRingFoes(A.x, A.z, S.r).filter((e) => e !== A).sort((u, v) => dist(u.x, u.z, A.x, A.z) - dist(v.x, v.z, A.x, A.z)).slice(0, S.most), pts = L.map((e) => [r2(e.x), r2(e.z)]), hub = L.find((e) => unliftable(e)) && !unliftable(A) ? L.find((e) => unliftable(e)) : A; let i = 0;
    for (const e of [A, ...L]) { this.hitEnemy(e, dmg * S.first, { source: slot }); if (!e.dead) { e.leyMarkT = this.time + 8; e.leyMarkPid = this.cur.pid; } if (e.dead || unliftable(e)) continue; this.stun(e, S.stun); if (e === hub) continue; const q = i++ * 2.4; e.kx = e.kz = 0; (this.sigPulled = this.sigPulled || []).push({ id: e.id, pid: this.cur.pid, slot, tx: hub.x + dCos(q) * 0.5, tz: hub.z + dSin(q) * 0.5, stop: unliftable(hub) ? hub.radius + e.radius : 0.4 }); }
    this.delayed.push({ t: S.meet, kind: 'star', k: 'clash', pid: this.cur.pid, slot, id: hub.id, x: r2(hub.x), z: r2(hub.z), n: L.length, dmg }); say('cast', { dir: p.facing, tx: r2(hub.x), tz: r2(hub.z), pts, secs: S.meet, n: L.length });
  },
  // ---- X: Event Horizon (enlight.js 'hole')
  holeStart(slot, dmg) { const S = STARS.hole; this.player.hole = { slot, dmg, until: this.time + S.secs, next: this.time + 0.2, ate: 0 }; },
  holeStep(dt) {
    const p = this.player, H = p.hole, S = STARS.hole; if (this.time >= H.until) { p.hole = null; let n = 0; for (const e of this.sigRingFoes(p.x, p.z, S.endR)) { n++; this.hitEnemy(e, H.dmg * S.end, { source: H.slot, heavy: true, enl: true }); if (!e.dead) this.launch(e, S.air); } this.emit('sig', { k: 'end', slot: H.slot, sig: 'hole', x: r2(p.x), z: r2(p.z), radius: S.endR, n }); return; }
    const bite = this.time >= H.next; if (bite) H.next += S.every; let i = 0; for (const e of this.sigRingFoes(p.x, p.z, S.r)) { if (bite) this.hitEnemy(e, H.dmg * S.share, { source: H.slot, enl: true, sigPet: true }); if (e.dead || unliftable(e)) continue; const d = dist(e.x, e.z, p.x, p.z), near = S.near + (i++ % 3) * 0.4; if (d <= near) continue; const go = Math.min(d - near, S.pull * dt), q = this.clampToArena(e.x + ((p.x - e.x) / d) * go, e.z + ((p.z - e.z) / d) * go, e.radius); e.x = q.x; e.z = q.z; }
    for (const pr of this.projectiles) if (pr.owner === 'enemy' && !pr.dead && !pr.reflected && dist(pr.x, pr.z, p.x, p.z) <= S.r * 0.6) { pr.dead = true; if (H.ate++ < S.eats) this.addStar(1); this.emit('sig', { k: 'ate', slot: H.slot, sig: 'hole', x: r2(pr.x), z: r2(pr.z) }); }
  },
  // ---- all of them
  starDelayed(d) {
    const e0 = d.id ? this.enemyById(d.id) : null, at = e0 && !e0.dead ? e0 : d; let n = 0;
    if (d.k === 'fall') { const S = STARS.fall; for (const e of this.sigRingFoes(at.x, at.z, d.great ? S.greatR : S.r)) { n++; this.hitEnemy(e, d.dmg, { source: d.slot, heavy: d.great, star: true }); if (d.great && !e.dead) this.launch(e, S.air); } this.emit('sig', { k: 'land', slot: d.slot, sig: 'stars', x: r2(at.x), z: r2(at.z), radius: d.great ? S.greatR : S.r, great: d.great || undefined, n }); }
    else if (d.k === 'lance') { for (const e of this.sigRingFoes(at.x, at.z, STARS.ring.lanceR)) this.hitEnemy(e, d.dmg, { source: d.slot, star: true, sigPet: true }); this.emit('sig', { k: 'pierce', slot: d.slot, sig: 'ring', x: r2(at.x), z: r2(at.z) }); }
    else if (d.k === 'clash') { const S = STARS.tie; for (const e of this.sigRingFoes(at.x, at.z, S.clashR)) { n++; this.hitEnemy(e, d.dmg * (S.clash + S.per * Math.min(5, d.n)), { source: d.slot, heavy: true }); } this.emit('sig', { k: 'clash', slot: d.slot, sig: 'tie', x: r2(at.x), z: r2(at.z), radius: S.clashR, n }); }
  },
  /** (world.js, a key pressed) A second press of what is already out. */
  starAgain(slot) {
    const p = this.player; if (p.spec !== 'leymage') return false; if (slot === 'e' && p.leyBack && this.time <= p.leyBack.until) return this.stepBack(); if (p.upfall && p.upfall.slot === slot) return this.upCrash(STARS.up.sooner); if (p.wide && p.wide.slot === slot) return this.wideSnap(); return slot === 'w' && p.ley && !p.form && this.kit.w.type === 'leycircle' ? this.ringOpen() : false;
  },
};
