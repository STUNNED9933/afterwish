// (2.87.0) The Windrunner and the Grovekeeper gone through again. Ko Ko, 29 December 2026: "his a skill is also really bad for a 30 sec cd and really unsatisfying should rework to different skill ... all archers should
// have a better r that fits the character ... his f skill should let players decide the distance (with the time to reach the end of the distance about the same, with auto aim on as default) and the max distance should be
// much further ... windrunner's ulti is quite strong, but it should not spend a third of the charge for a mere dash (maybe only make it castable when the bar is full)".
//
//   Windrunner:
//     A  Four Winds   up to four darts in a row, untouchable on each, arrows flying from every one of them; the fourth comes down in a gust that throws everything up
//     R  Slipstream   an arrow so quick that the air shuts behind it: everything along the way is swept to where it stops. Press again and the wind takes him there too
//     F  Crosswind    goes as far as he points, and takes as long whether that is near or far (signature.js 'lane')
//     T  the storm, and only with the Gale full (world.js)
//   Grovekeeper:
//     R  Wake the Elder   the oldest tree of the grove gets up and fights where it was woken; press again and it charges where she points, carrying what is in its way, and a spirit takes root where it stops
import { dAtan2, dCos, dSin, dHypot } from './dmath.js';
import { unliftable } from './juggle.js';
const dist = (ax, az, bx, bz) => dHypot(ax - bx, az - bz), r2 = (v) => Math.round(v * 100) / 100;
export const GALE = {
  winds: { times: 4, dart: 7.5, least: 3, secs: 0.17, wait: 1.6, reach: 12, arrows: 5, shot: 0.12, gap: 0.028, fly: 58, r: 5, last: 0.8, air: 1.15 },
  slip: { len: 20, least: 5, width: 4.4, most: 10, first: 0.6, secs: 0.26, held: 0.7, wait: 3, reach: 30, ride: 0.2, r: 5, land: 0.75, air: 1.1 },
  cross: { least: 5, most: 26, secs: 1.45, past: 1.5 },
};
export const ELDER = { reach: 12, secs: 10, rise: 0.5, riseR: 4, riseAir: 0.7, speed: 5.4, seek: 13, r: 3.6, every: 1.15, wind: 0.42, slam: 0.17, charge: 16, dash: 17, width: 4, touch: 0.45, end: 0.75, endR: 4.6, endAir: 1, body: 1.1 };
export const galeworkMethods = {
  // ---- the Windrunner's A: Four Winds
  castWinds(slot, x, z, a, dmg, say) { const p = this.player; p.winds = { slot, dmg, n: 0, until: 0, next: null }; say('call', { dir: a }); this.windDart(x, z); },
  windDart(x, z) {
    const p = this.player, W = p.winds, S = GALE.winds; if (!W || p.dead) return false; W.n++; W.next = null; const last = W.n >= S.times;
    const a0 = dAtan2(z - p.z, x - p.x), d0 = dist(x, z, p.x, p.z), a = d0 > 0.05 && Number.isFinite(a0) ? a0 : p.facing, d = Math.max(S.least, Math.min(S.dart, d0)), to = this.clampToArena(p.x + dCos(a) * d, p.z + dSin(a) * d, p.radius);
    p.facing = a; p.castLock = 0; p.moveTarget = null; p.hideT = Math.max(p.hideT || 0, S.secs + 0.06); p.dash = { t: 0, dur: S.secs, sx: p.x, sz: p.z, ex: to.x, ez: to.z, hit: new Set(), dmg: 0, refunded: true, slot: W.slot, frost: 0, deflect: false, width: 0, empower: null };
    const mx = (p.x + to.x) / 2, mz = (p.z + to.z) / 2, L = this.enemies.filter((e) => !e.dead && e.state !== 'spawn' && !e.ally && dist(e.x, e.z, mx, mz) <= S.reach + e.radius).sort((u, v) => dist(u.x, u.z, to.x, to.z) - dist(v.x, v.z, to.x, to.z)), N = S.arrows + (this.mods.wExtra || 0), pts = [];
    for (let i = 0; i < N && L.length; i++) { const e = L[i % L.length], at = 0.04 + i * S.gap; pts.push([r2(e.x), r2(e.z), r2(at)]); this.delayed.push({ t: at + dist(e.x, e.z, mx, mz) / S.fly, kind: 'gale', k: 'shot', pid: this.cur.pid, slot: W.slot, id: e.id, dmg: W.dmg * S.shot }); }
    if (last) { this.delayed.push({ t: S.secs, kind: 'gale', k: 'gust', pid: this.cur.pid, slot: W.slot, x: r2(to.x), z: r2(to.z), dmg: W.dmg * S.last }); p.winds = null; if (p.sigRe && p.sigRe.winds) p.sigRe = null; }
    else { W.until = this.time + S.wait; p.sigRe = { slot: W.slot, until: W.until, winds: true }; }
    this.emit('sig', { k: 'dart', slot: W.slot, sig: 'winds', x: r2(p.x), z: r2(p.z), tx: r2(to.x), tz: r2(to.z), secs: S.secs, dir: r2(a), n: W.n, pts }); return true;
  },
  windShot(d) { const e = this.enemyById(d.id); if (!e || e.dead) return; this.hitEnemy(e, d.dmg, { source: d.slot, canCrit: true }); this.sigGale(1); },
  windGust(d) { const S = GALE.winds; let n = 0; if (this.jobOn && this.jobOn() === 'windrunner') this.delayed.push({ t: 0.05, kind: 'job3', what: 'galeRing', pid: this.cur.pid }); /* (the 3rd Job's Gale Ring) */ for (const e of this.sigRingFoes(d.x, d.z, S.r)) { n++; this.hitEnemy(e, d.dmg, { source: d.slot, heavy: true }); if (!e.dead) this.launch(e, S.air); } this.sigGale(n * 2); this.emit('sig', { k: 'gust', slot: d.slot, sig: 'winds', x: d.x, z: d.z, radius: S.r, n }); },
  // ---- the Windrunner's R: Slipstream
  castSlip(slot, x, z, a, dmg, say) {
    const p = this.player, S = GALE.slip, most = S.len + (this.evoOn(slot, 'through') ? 5 : 0), d = Math.max(S.least, Math.min(most, dist(x, z, p.x, p.z) + 1)), to = this.clampToArena(p.x + dCos(a) * d, p.z + dSin(a) * d, 0.8), len = dist(to.x, to.z, p.x, p.z); p.facing = a; p.castLock = 0.12; const ids = []; let i = 0;
    for (const e of this.sigLaneFoes(p.x, p.z, a, len + 1, S.width).sort((u, v) => dist(u.x, u.z, p.x, p.z) - dist(v.x, v.z, p.x, p.z)).slice(0, S.most)) {
      this.hitEnemy(e, dmg * S.first, { source: slot }); if (e.dead) continue; ids.push(e.id); if (unliftable(e)) continue; const q = i++ * 2.4, w = 0.4 + 0.2 * i; this.stun(e, S.secs + S.held); e.kx = e.kz = 0;
      (this.sigPulled = this.sigPulled || []).push({ id: e.id, pid: this.cur.pid, slot, tx: to.x + dCos(q) * w, tz: to.z + dSin(q) * w, stop: 0.15 }); if (this.evoOn(slot, 'volley')) this.delayed.push({ t: S.secs + 0.1, kind: 'gale', k: 'shot', pid: this.cur.pid, slot, id: e.id, dmg: dmg * 0.6 });
    }
    this.sigGale(ids.length); p.slip = { slot, dmg, x: r2(to.x), z: r2(to.z), until: this.time + S.wait }; p.sigRe = { slot, until: p.slip.until, slip: true }; say('cast', { dir: a, tx: p.slip.x, tz: p.slip.z, len, width: S.width, secs: S.secs, ids });
  },
  slipRide() {
    const p = this.player, L = p.slip, S = GALE.slip; if (!L || p.dead) return false; p.slip = null; if (p.sigRe && p.sigRe.slip) p.sigRe = null; if (dist(L.x, L.z, p.x, p.z) > S.reach) return false;
    const to = this.clampToArena(L.x, L.z, p.radius); p.facing = dAtan2(to.z - p.z, to.x - p.x) || p.facing; p.moveTarget = null; p.castLock = 0; p.hideT = Math.max(p.hideT || 0, S.ride + 0.1); p.dash = { t: 0, dur: S.ride, sx: p.x, sz: p.z, ex: to.x, ez: to.z, hit: new Set(), dmg: 0, refunded: true, slot: L.slot, frost: 0, deflect: false, width: 0, empower: null };
    this.delayed.push({ t: S.ride, kind: 'gale', k: 'land', pid: this.cur.pid, slot: L.slot, x: r2(to.x), z: r2(to.z), dmg: L.dmg * S.land }); this.emit('sig', { k: 'ride', slot: L.slot, sig: 'slip', x: r2(p.x), z: r2(p.z), tx: r2(to.x), tz: r2(to.z), secs: S.ride }); return true;
  },
  slipLand(d) { const S = GALE.slip, p = this.player; let n = 0; for (const e of this.sigRingFoes(d.x, d.z, S.r)) { n++; this.hitEnemy(e, d.dmg, { source: d.slot, heavy: true }); if (!e.dead) this.launch(e, S.air); } p.cd.e = 0; this.sigGale(n); this.emit('sig', { k: 'land', slot: d.slot, sig: 'slip', x: d.x, z: d.z, radius: S.r, n }); },
  // ---- the Grovekeeper's R: Wake the Elder (one of her projectiles, so that a friend online sees it)
  elderOf(pid = this.cur.pid) { return this.projectiles.find((q) => q.sig === 'elder' && !q.dead && q.pid === pid) || null; },
  castElder(slot, x, z, a, dmg, say) {
    const p = this.player, S = ELDER, was = this.elderOf(), d = Math.max(2, Math.min(S.reach, dist(x, z, p.x, p.z))), at = this.clampToArena(p.x + dCos(a) * d, p.z + dSin(a) * d, S.body); if (was) was.dead = true; p.facing = a; p.castLock = 0.14;
    this.sigShot({ sig: 'elder', fx: 'elder', slot, dmg, x: at.x, z: at.z, px: at.x, pz: at.z, a, radius: S.body, life: S.secs + 4, until: this.time + S.secs, next: this.time + 0.7, blow: 0 }); p.sigRe = { slot, until: this.time + S.secs, elder: true };
    for (const e of this.sigRingFoes(at.x, at.z, S.riseR)) { this.hitEnemy(e, dmg * S.rise, { source: slot, heavy: true }); if (!e.dead) this.launch(e, S.riseAir); } say('cast', { dir: a, tx: r2(at.x), tz: r2(at.z), radius: S.riseR });
  },
  /** (signature.js, each step) it walks to whoever is nearest it and brings its feet down on them; or it charges. */
  elderStep(pr, dt) {
    const S = ELDER, own = this.heroByPid(pr.pid), p = own && own.player; if (!p || p.dead) { pr.dead = true; return; } if (pr.run) return this.elderRun(pr, dt); if (this.time >= pr.until) return this.elderRoot(pr);
    if (pr.blow > 0) { if ((pr.blow -= dt) <= 0) { let n = 0; for (const e of this.sigRingFoes(pr.x, pr.z, S.r)) { n++; this.hitEnemy(e, pr.dmg * S.slam, { source: pr.slot, sigPet: true }); if (!e.dead && !unliftable(e)) { e.slowT = Math.max(e.slowT || 0, 1); e.slow = Math.max(e.slow || 0, 0.35); } } this.emit('sig', { k: 'stomp', slot: pr.slot, sig: 'elder', x: r2(pr.x), z: r2(pr.z), radius: S.r, n }); } return; }
    let t = null, best = 1e9; for (const e of this.enemies) { if (e.dead || e.state === 'spawn' || e.ally || e.dormant || e.asleep) continue; const d = dist(e.x, e.z, pr.x, pr.z) - e.radius - (e.id === p.lastHitId ? 4 : 0); if (d < S.seek && d < best) { best = d; t = e; } }
    if (!t && dist(p.x, p.z, pr.x, pr.z) < 4) return; const tx = t ? t.x : p.x, tz = t ? t.z : p.z, d = dist(tx, tz, pr.x, pr.z), near = t ? S.r * 0.55 + t.radius : 3;
    if (d > near) { const a = dAtan2(tz - pr.z, tx - pr.x), go = Math.min(d - near, S.speed * dt), at = this.clampToArena(pr.x + dCos(a) * go, pr.z + dSin(a) * go, S.body); pr.a = a; pr.x = at.x; pr.z = at.z; }
    if (t && d <= S.r + t.radius && this.time >= pr.next) { pr.next = this.time + S.every; pr.blow = S.wind; this.emit('sig', { k: 'wind', slot: pr.slot, sig: 'elder', x: r2(pr.x), z: r2(pr.z), secs: S.wind, pid: pr.pid }); }
  },
  elderGo(x, z) {
    const p = this.player, pr = this.elderOf(), S = ELDER; if (!pr || pr.run) return !!pr; const a0 = dAtan2(z - pr.z, x - pr.x), a = Number.isFinite(a0) ? a0 : pr.a, len = Math.max(4, Math.min(S.charge, dist(x, z, pr.x, pr.z))); if (p.sigRe && p.sigRe.elder) p.sigRe = null; p.facing = dAtan2(z - p.z, x - p.x) || p.facing;
    pr.a = a; pr.blow = 0; pr.run = { a, left: len, hit: new Set() }; this.emit('sig', { k: 'charge', slot: pr.slot, sig: 'elder', x: r2(pr.x), z: r2(pr.z), dir: r2(a), len: r2(len), secs: len / S.dash, pid: pr.pid }); return true;
  },
  elderRun(pr, dt) {
    const S = ELDER, R = pr.run, c = dCos(R.a), s = dSin(R.a), go = Math.min(R.left, S.dash * dt), at = this.clampToArena(pr.x + c * go, pr.z + s * go, S.body); R.left = dist(at.x, at.z, pr.x, pr.z) < go * 0.3 ? 0 : R.left - go; pr.x = at.x; pr.z = at.z;
    for (const e of this.sigRingFoes(pr.x + c * 0.8, pr.z + s * 0.8, S.width / 2 + 0.4)) {
      if (!R.hit.has(e.id)) { R.hit.add(e.id); this.hitEnemy(e, pr.dmg * S.touch, { source: pr.slot, heavy: true }); if (!e.dead && !unliftable(e)) this.stun(e, R.left / S.dash + 0.3); } if (e.dead || unliftable(e)) continue;
      const push = 1.7 - ((e.x - pr.x) * c + (e.z - pr.z) * s); if (push > 0) { const q = this.clampToArena(e.x + c * push, e.z + s * push, e.radius); e.x = q.x; e.z = q.z; e.kx = e.kz = 0; } // carried before it
    }
    if (R.left <= 0.001) this.elderRoot(pr, true);
  },
  /** Its time is up, or its charge is over: it goes back into the ground, and a spirit comes up where it stood. */
  elderRoot(pr, hard = false) {
    const S = ELDER, own = this.heroByPid(pr.pid), p = own && own.player; pr.dead = true; if (!p) return; let n = 0; if (hard) for (const e of this.sigRingFoes(pr.x + dCos(pr.a) * 1.4, pr.z + dSin(pr.a) * 1.4, S.endR)) { n++; this.hitEnemy(e, pr.dmg * S.end, { source: pr.slot, heavy: true }); if (!e.dead) this.launch(e, S.endAir); }
    this.emit('sig', { k: 'root', slot: pr.slot, sig: 'elder', x: r2(pr.x), z: r2(pr.z), dir: r2(pr.a), radius: S.endR, hard, n }); if (p.sigRe && p.sigRe.elder) p.sigRe = null;
    this.as(own, () => { if (this.placeTurret && (this.turrets || []).filter((t) => t.pid === pr.pid).length < (this.mods.turretMax || 4)) { this.placeTurret(pr.x, pr.z); this.emit('cast', { slot: pr.slot, fx: 'turret', x: pr.x, z: pr.z, noMove: true }); } });
  },
  // ---- all of them
  galeDelayed(d) { if (d.k === 'shot') this.windShot(d); else if (d.k === 'gust') this.windGust(d); else if (d.k === 'land') this.slipLand(d); },
  galeStep() { const p = this.player, W = p.winds; if (W) { if (p.dead) p.winds = null; else if (W.next && !p.dash) this.windDart(W.next.x, W.next.z); else if (!p.dash && this.time > W.until) p.winds = null; } if (p.slip && (p.dead || this.time > p.slip.until)) p.slip = null; },
  /** A second press of what is already out. True when it was one. */
  galeAgain(slot, x, z) {
    const p = this.player; if (p.winds && p.winds.slot === slot && (p.dash || this.time <= p.winds.until)) { if (p.dash || p.leap) p.winds.next = { x, z }; else this.windDart(x, z); return true; }
    if (p.slip && p.slip.slot === slot && this.time <= p.slip.until) return this.slipRide(); if (this.kit[slot] && this.kit[slot].sig === 'elder' && this.elderOf()) return this.elderGo(x, z); return false;
  },
};
