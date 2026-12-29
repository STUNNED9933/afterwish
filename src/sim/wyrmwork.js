// (2.86.0) The Sharpshooter, gone through again. Ko Ko, 29 December 2026: "the ultimate definitely have to be changed and should fit the rest of the cast. her z skill especially is very very bad. her w skill is very bad when
// compared to shadowdancer's w which felt satisfying, please rework completely ... i feel sharpshooter has more potential please review all her skill again. her r is also a missed opportunity and is the same as the base archer r".
// One idea: a hunter and her dragon, and every key of the four has both of them in it.
//
//   W  Flush        the dragon dives where she aims and throws them into the air; press again and she shoots every one of them out of it (it was the line that nine paths had)
//   R  Dragonline   an arrow on a chain, through everything in its way; press again and the dragon takes the chain and hauls all of them to where she points (it was a Tripline)
//   Z  Dragonback   up on its back: four seconds over everything, fire falling on what she passes, and a dive where she points (it was a bow drawn standing still)
//   T  Dragonsight  her Limit Break, thirty seconds every two minutes like everybody's: the dragon full grown, Q its fire in three, and T again is Deadeye, the finisher (it was Deadeye every six seconds, and a gauge)
//   D  Strafing Fire, and its Hunger: fed full, the next one is the full-grown dragon across the whole field
import { dAtan2, dCos, dSin, dHypot } from './dmath.js';
const dist = (ax, az, bx, bz) => dHypot(ax - bx, az - bz), r2 = (v) => Math.round(v * 100) / 100;
const heavy = (e) => !!(e.def.boss || e.def.heavy || e.def.dummy);
export const WYRMWORK = {
  flush: { reach: 14, speed: 44, width: 3, way: 0.3, r: 4.2, hit: 0.62, air: 1.35, wait: 2.4, least: 3, most: 9, shot: 0.44, low: 0.7, gap: 0.055, fly: 60 },
  line: { len: 16, width: 2.4, most: 8, first: 0.5, held: 0.6, wait: 3, reach: 16, secs: 0.34, slam: 0.46, per: 0.1, r: 4 },
  back: { every: 0.2, n: 2, reach: 12, splash: 2.2, share: 0.05, dive: 13, secs: 0.34, r: 6, hit: 0.95, air: 0.9 },
  fire: { len: 24, width: 2.6, two: 0.6, turn: 0.16, wait: 2.2 },
};
export const wyrmworkMethods = {
  // ---- W: Flush
  castFlush(slot, x, z, a, dmg, say) {
    const p = this.player, S = WYRMWORK.flush, d = Math.max(2, Math.min(S.reach, dist(x, z, p.x, p.z))), to = this.clampToArena(p.x + dCos(a) * d, p.z + dSin(a) * d, 0.5), L = dist(to.x, to.z, p.x, p.z); p.facing = a; p.castLock = 0.14; p.flush = null;
    this.dragonSend(slot, dmg * S.way, { x: p.x, z: p.z, a, len: L, width: S.width, speed: S.speed, hush: true });
    this.delayed.push({ t: L / S.speed, kind: 'wyrm', k: 'flush', pid: this.cur.pid, slot, x: r2(to.x), z: r2(to.z), dmg });
    say('cast', { dir: a, tx: r2(to.x), tz: r2(to.z), radius: S.r, secs: L / S.speed });
  },
  flushLand(d) {
    const p = this.player, S = WYRMWORK.flush, ids = [];
    for (const e of this.sigRingFoes(d.x, d.z, S.r)) { this.hitEnemy(e, d.dmg * S.hit, { source: d.slot, heavy: true }); if (e.dead) continue; ids.push(e.id); this.launch(e, S.air); this.addWyrmmark(e, 1); }
    if (ids.length && !p.dead) { p.flush = { slot: d.slot, dmg: d.dmg, ids, until: this.time + S.wait }; p.sigRe = { slot: d.slot, until: p.flush.until, flush: true }; }
    this.emit('sig', { k: 'land', slot: d.slot, sig: 'flush', x: d.x, z: d.z, radius: S.r, n: ids.length });
  },
  /** Again: an arrow for every one of them, and more for whoever is still in the air. */
  flushShoot() {
    const p = this.player, F = p.flush, S = WYRMWORK.flush; p.flush = null; if (p.sigRe && p.sigRe.flush) p.sigRe = null; if (!F || p.dead) return false;
    const L = F.ids.map((id) => this.enemyById(id)).filter((e) => e && !e.dead && dist(e.x, e.z, p.x, p.z) < 26); if (!L.length) return false; const n = Math.min(S.most, Math.max(S.least, L.length)), pts = [];
    p.facing = dAtan2(L[0].z - p.z, L[0].x - p.x) || p.facing; p.castLock = 0.12;
    for (let i = 0; i < n; i++) { const e = L[i % L.length], t = i * S.gap + dist(e.x, e.z, p.x, p.z) / S.fly; pts.push([r2(e.x), r2(e.z), r2(i * S.gap), e.airT > 0 ? 1 : 0]); this.delayed.push({ t, kind: 'wyrm', k: 'shot', pid: this.cur.pid, slot: F.slot, id: e.id, dmg: F.dmg * S.shot }); }
    this.emit('sig', { k: 'shoot', slot: F.slot, sig: 'flush', x: p.x, z: p.z, pts, speed: S.fly }); return true;
  },
  flushShot(d) { const e = this.enemyById(d.id), S = WYRMWORK.flush; if (!e || e.dead) return; this.hitEnemy(e, d.dmg * (e.airT > 0 || heavy(e) ? 1 : S.low), { source: d.slot, forceCrit: true }); if (!e.dead && e.airT > 0) this.launch(e, 0.5); this.emit('sig', { k: 'hit', slot: d.slot, sig: 'flush', x: r2(e.x), z: r2(e.z), up: e.airT > 0 ? 1 : 0 }); },
  // ---- R: Dragonline
  castLine(slot, x, z, a, dmg, say) {
    const p = this.player, S = WYRMWORK.line, len = S.len + (this.evoOn(slot, 'through') ? 5 : 0); p.facing = a; p.castLock = 0.14; const L = this.sigLaneFoes(p.x, p.z, a, len, S.width).sort((u, v) => dist(u.x, u.z, p.x, p.z) - dist(v.x, v.z, p.x, p.z)).slice(0, S.most), ids = [], pts = [];
    for (const e of L) { pts.push([r2(e.x), r2(e.z)]); this.hitEnemy(e, dmg * S.first, { source: slot }); if (e.dead) continue; ids.push(e.id); this.addWyrmmark(e, 1); if (!heavy(e)) this.stun(e, S.held); }
    p.dline = ids.length ? { slot, dmg, ids, a, until: this.time + S.wait } : null; if (p.dline) p.sigRe = { slot, until: p.dline.until, dline: true };
    say('cast', { dir: a, len, width: S.width, pts, ids });
  },
  lineHaul(x, z) {
    const p = this.player, D = p.dline, S = WYRMWORK.line; p.dline = null; if (p.sigRe && p.sigRe.dline) p.sigRe = null; if (!D || p.dead) return false;
    const L = D.ids.map((id) => this.enemyById(id)).filter((e) => e && !e.dead); if (!L.length) return false;
    const b = dAtan2(z - p.z, x - p.x), d = Math.max(2, Math.min(S.reach, dist(x, z, p.x, p.z))), to = this.clampToArena(p.x + dCos(b) * d, p.z + dSin(b) * d, 1), hold = L.find((e) => heavy(e) && dist(e.x, e.z, to.x, to.z) < S.r + e.radius + 2), k = 1 + S.per * L.length, at = hold || to; p.facing = b; p.castLock = 0.12; let i = 0;
    for (const e of L) {
      if (this.evoOn(D.slot, 'volley')) this.delayed.push({ t: 0.12, kind: 'wyrm', k: 'shot', pid: this.cur.pid, slot: D.slot, id: e.id, dmg: D.dmg * 0.6 }); // (4th Job, Snap Volley)
      if (heavy(e)) { if (dist(e.x, e.z, at.x, at.z) > S.r + e.radius) this.hitEnemy(e, D.dmg * S.slam * k, { source: D.slot, heavy: true }); continue; }
      const q = i++ * 2.4, w = 0.5 + 0.22 * i; this.stun(e, S.secs + 0.5); e.kx = e.kz = 0; (this.sigPulled = this.sigPulled || []).push({ id: e.id, pid: this.cur.pid, slot: D.slot, tx: at.x + dCos(q) * w, tz: at.z + dSin(q) * w, stop: hold ? hold.radius + e.radius : 0.15 });
    }
    this.delayed.push({ t: S.secs, kind: 'wyrm', k: 'slam', pid: this.cur.pid, slot: D.slot, x: r2(at.x), z: r2(at.z), dmg: D.dmg * S.slam * k, n: L.length });
    this.emit('sig', { k: 'haul', slot: D.slot, sig: 'dline', x: p.x, z: p.z, tx: r2(at.x), tz: r2(at.z), secs: S.secs, pts: L.map((e) => [r2(e.x), r2(e.z)]), ids: L.map((e) => e.id) }); return true;
  },
  lineSlam(d) { const S = WYRMWORK.line; for (const e of this.sigRingFoes(d.x, d.z, S.r)) this.hitEnemy(e, d.dmg, { source: d.slot, heavy: true }); this.emit('sig', { k: 'slam', slot: d.slot, sig: 'dline', x: d.x, z: d.z, radius: S.r, n: d.n }); },
  // ---- Z: Dragonback (the ride itself: rkeys.js rideStep)
  castBack(slot, a, dmg, secs, say) {
    const p = this.player; if (p.rk) this.rkEnd(); p.rk = { k: 'dragon', slot, dmg, at: this.time, until: this.time + secs, beat: this.time + 0.1 }; p.sigRe = { slot, until: p.rk.until, rk: true };
    p.ride = { k: 'dragon', a, aim: null, hit: [], pts: [[r2(p.x), r2(p.z)]] }; p.moveTarget = null; p.targetId = null; p.castLock = 0; p.hideT = Math.max(p.hideT || 0, 0.25); say('cast', { dir: a, secs });
  },
  backStep() {
    const p = this.player, R = p.rk, S = WYRMWORK.back; p.hideT = Math.max(p.hideT || 0, 0.15); if (this.time < R.beat) return; R.beat += S.every; const pts = [];
    const L = this.enemies.filter((e) => !e.dead && e.state !== 'spawn' && !e.ally && dist(e.x, e.z, p.x, p.z) <= S.reach + e.radius).sort((u, v) => dist(u.x, u.z, p.x, p.z) - dist(v.x, v.z, p.x, p.z));
    for (let i = 0; i < S.n && L.length; i++) { const t = L[i % L.length]; pts.push([r2(t.x), r2(t.z)]); for (const e of this.sigRingFoes(t.x, t.z, S.splash)) this.hitEnemy(e, R.dmg * S.share * (e === t ? 1 : 0.6), { source: R.slot }); }
    this.emit('sig', { k: 'rain', slot: R.slot, sig: 'dback', x: r2(p.x), z: r2(p.z), dir: r2(p.ride ? p.ride.a : p.facing), pts });
  },
  /** Again, or its time is up: down where she points. */
  backDive(x, z) {
    const p = this.player, R = p.rk, S = WYRMWORK.back; if (!R) return true; const f = p.ride ? p.ride.a : p.facing, far = x == null, b = far ? f : dAtan2(z - p.z, x - p.x), d = far ? 5 : Math.min(S.dive, dist(x, z, p.x, p.z)), to = this.clampToArena(p.x + dCos(b) * d, p.z + dSin(b) * d, p.radius); this.rkEnd();
    p.facing = Number.isFinite(b) ? b : f; p.hideT = Math.max(p.hideT || 0, S.secs + 0.15); p.dash = { t: 0, dur: S.secs, sx: p.x, sz: p.z, ex: to.x, ez: to.z, hit: new Set(), dmg: 0, refunded: true, slot: R.slot, frost: 0, deflect: false, width: 0, empower: null };
    this.delayed.push({ t: S.secs, kind: 'wyrm', k: 'dive', pid: this.cur.pid, slot: R.slot, x: r2(to.x), z: r2(to.z), dmg: R.dmg * S.hit });
    this.emit('sig', { k: 'dive', slot: R.slot, sig: 'dback', x: r2(p.x), z: r2(p.z), tx: r2(to.x), tz: r2(to.z), secs: S.secs, radius: S.r }); return true;
  },
  backLand(d) { const S = WYRMWORK.back; let n = 0; for (const e of this.sigRingFoes(d.x, d.z, S.r)) { n++; this.hitEnemy(e, d.dmg, { source: d.slot, heavy: true }); if (!e.dead) { this.addWyrmmark(e, 1); if (!heavy(e)) this.launch(e, S.air); } } this.emit('sig', { k: 'land', slot: d.slot, sig: 'dback', x: d.x, z: d.z, radius: S.r, n }); },
  // ---- Dragonsight's Q: its fire, in three
  castWyrmfire(slot, x, z, a, dmg, say) {
    const p = this.player, F = p.form, S = WYRMWORK.fire, n = F && this.time < (F.fireUntil || 0) ? (F.fireN % 3) + 1 : 1; if (F) { F.fireN = n; F.fireUntil = this.time + S.wait; } p.facing = a; p.castLock = 0.1;
    if (n === 3) { const G = { back: 12, len: 34, width: 8, speed: 60 }; this.dragonSend(slot, dmg * 3, { x: p.x - dCos(a) * G.back, z: p.z - dSin(a) * G.back, a, len: G.len + G.back, width: G.width, speed: G.speed, loud: true }); say('cast', { dir: a, n, len: G.len }); return; }
    const dirs = n === 2 ? [a - S.turn, a + S.turn] : [a], seen = new Set(); for (const b of dirs) for (const e of this.sigLaneFoes(p.x, p.z, b, S.len, S.width)) { if (seen.has(e.id) && !heavy(e)) continue; const again = seen.has(e.id); seen.add(e.id); const g = this.gazed(e); this.hitEnemy(e, dmg * g * (n === 2 ? S.two : 1) * (again ? 0.9 : 1), { source: slot }); }
    say('cast', { dir: a, n, len: S.len, width: S.width, dirs });
  },
  /** Under the dragon's eye (forms.js Dragon's Gaze): harder for each blow of its fire so far. */
  gazed(e) { const p = this.player; if (!(e.gazeT > 0) || e.id !== p.gazeId) return 1; const k = 1 + (e.gazeN || 0) * (e.gazePer || 0.12); e.gazeN = Math.min(e.gazeMax || 5, (e.gazeN || 0) + 1); return k; },
  wyrmDelayed(d) { if (d.k === 'flush') this.flushLand(d); else if (d.k === 'shot') this.flushShot(d); else if (d.k === 'slam') this.lineSlam(d); else if (d.k === 'dive') this.backLand(d); },
  /** (world.js, a key pressed) */
  wyrmAgain(slot, x, z) { const p = this.player; if (p.flush && p.flush.slot === slot) { if (this.time < p.flush.until) return this.flushShoot(); p.flush = null; } if (p.dline && p.dline.slot === slot) { if (this.time < p.dline.until) return this.lineHaul(x, z); p.dline = null; } return false; },
};
