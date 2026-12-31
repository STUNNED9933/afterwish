// What the Mender's three paths do (their data: sim/menderpaths.js; the class itself: sim/mender.js; docs/design/mender.md). Mixed into World.
//
// Two paths have a thing standing in the world that a player learns to place: the Whalesinger's whale, the Soulstitcher's seam; and the Dawnwing carries hers: how high she is (LIFT). All three look after themselves when left
// alone (the whale takes the far side of what she fights; every blow sews; every blow lifts), so pressing keys near enemies already does what the path is for.
import { dAtan2, dCos, dSin, dHypot } from './dmath.js';
import { GATHER } from './gather.js'; // (2.106.0)
import { CONFIG } from '../config.js';
import { MENDER } from './mender.js';
import { WHALE, SEAM, LIFT, MPK, MENDER_SPECS } from './menderpaths.js';

const dist = (ax, az, bx, bz) => dHypot(ax - bx, az - bz), r2 = (v) => Math.round(v * 100) / 100;
const segDist = (x, z, ax, az, bx, bz) => { const vx = bx - ax, vz = bz - az, L2 = vx * vx + vz * vz, t = L2 > 1e-6 ? Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / L2)) : 0; return dHypot(x - (ax + vx * t), z - (az + vz * t)); };
const fixed = (e) => !!(e.def.boss || e.def.heavy || e.def.dummy);
const live = (e) => !e.dead && e.state !== 'spawn' && !e.ally;
/** What sets the Echo off: a skill of hers that strikes. */
const ECHOES = new Set(['q', 'z', 'w', 'x', 'c', 'b1', 'b2', 'b3', 'en2', 'r']);
/** What carries a Dawnwing higher: what she does at arm's length (the rest spends it). */
const LIFTS = new Set(['q', 'z', 'c', 'b1']);
const PET = (slot) => ({ source: slot, sigPet: true, canCrit: false });
const ECHO = (slot) => ({ source: slot, chainEcho: true, canCrit: false });

/** The path's own kinds of signature skill (signature.js castSig1 sends them here). */
export const MENDER_SIGS = new Set(['rainsong', 'redstring', 'mantle', 'whalesong', 'spout', 'whaleride', 'deepcall', 'bubble', 'tide', 'tight', 'pin', 'cradle', 'backstitch', 'patchwork', 'ripper', 'snatch', 'sunflash', 'sunwheel', 'larksrise', 'noon']);
export const isMenderPath = (spec) => CONFIG.MENDER && MENDER_SPECS.includes(spec);

export const menderKitMethods = {
  // ================================================================ every step, every hero of a path
  menderPathTick(dt) {
    const p = this.player, s = p.spec;
    if (s === 'whalesinger') this.whaleStep(dt); else if (p.whale) p.whale = null;
    if (s === 'dawnwing') this.liftStep(); else if (p.lift) p.lift = 0;
    if (s === 'soulstitcher') { const ids = this.sewn().map((e) => e.id); if (ids.length || p.sewIds) p.sewIds = ids.length ? ids : null; } else if (p.sewIds) p.sewIds = null; // (who is sewn, for the picture: render/menderpathfx.js)
    if (p.sunwheel) this.wheelStep(dt);
    if (p.cradle) this.cradleStep(dt);
    if (p.bubble && (p.dead || this.time > p.bubble.until || !(p.halo > 0))) this.bubbleBurst();
    if (p.updraftT > 0) p.updraftT = Math.max(0, p.updraftT - dt);
    if (p.rain) this.rainStep();
    if (p.mantle && (p.dead || this.time > p.mantle.until || !(p.halo > 0))) this.mantleBurst();
    if (p.redT > 0 && (p.dead || p.redT <= this.time)) { p.redT = 0; p.redBy = null; }
  },
  /** (castAbility, once a skill has gone off) `pre`: where she stood. */
  menderPathCast(slot, x, z, x0, z0) {
    const p = this.player, s = p.spec, def = this.kit[slot] || {};
    if (this.recasting || !isMenderPath(s)) return;
    if (s === 'whalesinger') {
      if (slot === 'e') this.slipstream(x, z);
      if (slot === 'r') { // (2.77.5) Ko Ko: "the whale dive into the ground and pop up near the player rapidly"; and "when t2 is casted, it should keep the whale where it lands"
        const W = this.whaleOf(), fx = W.x, fz = W.z, up = !!(p.form && p.form.id === 'whalesinger'), at = up ? { x: p.x, z: p.z } : this.clampToArena(p.x + dCos(dAtan2(z - p.z, x - p.x)) * Math.min(20, dist(x, z, p.x, p.z)), p.z + dSin(dAtan2(z - p.z, x - p.x)) * Math.min(20, dist(x, z, p.x, p.z)), 0.5);
        W.x = W.hx = r2(at.x); W.z = W.hz = r2(at.z); W.under = 0; W.dart = 0; W.hold = this.time + (up ? 1.2 : WHALE.hold);
        this.emit('mender', { k: 'rush', x: W.x, z: W.z, fx: r2(fx), fz: r2(fz), up: up ? 1 : 0, r: up ? (def.burstR || 8) : 9, pid: this.cur.pid });
      }
      if (def.whaleTo) this.whaleSend(x, z, def.range || 14);
      if (ECHOES.has(slot)) this.whaleEcho(slot);
    } else if (s === 'dawnwing') {
      if (slot === 'w' && p.leap && p.leap.slot === 'w') { const n = this.liftTake('w'); p.leap.radius += n * LIFT.wide; this.delayed.push({ t: p.leap.dur + 0.04, kind: 'mender', k: 'landed', pid: this.cur.pid, slot, n, dmg: this.job3Dmg('w'), r: p.leap.radius }); }
      if (slot === 'e' && p.dash && p.dash.slot === 'e') { const D = p.dash, n = this.enemies.filter((o) => live(o) && segDist(o.x, o.z, D.sx, D.sz, D.ex, D.ez) <= 1.2 + o.radius).length; if (n) { this.liftUp('e'); p.cd.e = Math.max(0.5, (p.cd.e || 0) - Math.min(MPK.beat.most, n) * MPK.beat.back); } }
    }
    if (this.mods.job && slot === 'e') this.menderJobE(s, x0, z0);
  },
  /** (hitEnemy) what a path's passives multiply a blow by, before it lands. */
  menderBefore(e, opts) {
    const p = this.player, pr = this.mods.pr, dive = p.dive && p.dive.slot === opts.source && p.dive.until > this.time && !opts.dot && !opts.chainEcho ? p.dive.k : 1; // (a Dawnwing coming down: liftTake)
    if (dive !== 1 && !pr) return dive;
    if (!pr || opts.raw || opts.chainEcho || !isMenderPath(p.spec)) return 1;
    const skill = !!opts.source && !opts.basic && !opts.dot && !opts.sigPet;
    let k = 1;
    if (pr.wsLullaby && (e.slowT > 0 || (e.asleepT || 0) > this.time)) k *= 1 + this.prK('wsLullaby').amp;
    if (pr.wsFriend && p.whale && dist(p.whale.x, p.whale.z, p.x, p.z) <= this.prK('wsFriend').reach) k *= 1 + this.prK('wsFriend').amp;
    if (pr.wsHarmony && skill && p.harmony > 0) { if (p.harmonySeq === undefined) p.harmonySeq = this.castSeq; if (p.harmonySeq === this.castSeq) k *= 1 + Math.min(this.prK('wsHarmony').max, this.prK('wsHarmony').per * p.harmony); else { p.harmony = 0; p.harmonySeq = undefined; } }
    if (pr.ssTension) { const n = this.sewn().length; k *= 1 + Math.min(this.prK('ssTension').max, this.prK('ssTension').per * (e.def.boss && n <= 1 && this.isSewn(e) ? 3 : n)); }
    if (pr.ssKnot && this.isSewn(e) && (e.def.boss || this.enemies.some((o) => o !== e && live(o) && this.isSewn(o) && dist(o.x, o.z, e.x, e.z) <= 3 + o.radius + e.radius))) k *= 1 + this.prK('ssKnot').amp;
    if (pr.dwUpdraft && p.updraftT > 0) k *= 1 + this.prK('dwUpdraft').amp;
    return k * dive;
  },
  /** (prCrit) */
  menderCrit(e) { const pr = this.mods.pr; return pr && pr.dwZenith && (e.airT > 0 || e.state === 'stunned' || this.isMarked(e)) ? this.prK('dwZenith').crit : 0; },
  /** (hitEnemy) after a blow has landed. */
  menderStruck(e, dmg, opts) {
    const p = this.player, s = p.spec;
    if (!opts.source || opts.basic || opts.dot || opts.chainEcho || opts.sigEcho || !(dmg > 0)) return;
    if (s === 'dawnwing' && LIFTS.has(opts.source) && dist(e.x, e.z, p.x, p.z) <= 7 + e.radius) this.liftUp(opts.source);
    if (s === 'soulstitcher') this.seamStruck(e, dmg, opts);
    else if (s === 'dawnwing' && this.mods.job && opts.source === 'e' && !e.dead) this.menderMark(e, 'dawnwing', 8);
    if (this.mods.job && opts.source === 'q' && !opts.sigPet) this.menderJobQ(s, e, dmg);
  },
  menderMark(e, spec, lasts) { if (!e.dead) { e.cmT = this.time + lasts; e.cmPid = this.cur.pid; e.cmSpec = spec; } },
  isMarked(e) { return e.cmT > this.time && e.cmPid === this.cur.pid && e.cmSpec === this.player.spec; },

  // ================================================================ Q, the shape each path gives it (mender.js castPeal)
  /** Returns { foes, o } (o: what the event says), or null when this Q is not a path's. */
  pealPath(slot, def, x, z, a, dmg) {
    const p = this.player, n = Math.max(0, (def.qStep || 1) - 1), last = def.qStep === 3;
    if (def.peal === 'whale') {
      const r = MPK.fluke.r[n], t = this.enemyNear(x, z, 2.5, def.range), W = this.whaleSend(t ? t.x : x, t ? t.z : z, def.range);
      const foes = this.sigRingFoes(W.hx, W.hz, r);
      return { foes, at: [W.hx, W.hz], o: { sig: 'fluke', k: last ? 'great' : 'swing', x: W.hx, z: W.hz, r, n } };
    }
    if (def.peal === 'needle') {
      const R = last ? this.needleRun(slot, x, z, dmg) : null; if (R) return R;
      const N = MPK.needle, L = N.len[n], foes = this.sigLaneFoes(p.x, p.z, a, L, N.w[n]).sort((u, v) => dist(u.x, u.z, p.x, p.z) - dist(v.x, v.z, p.x, p.z)).slice(0, N.most[n]), end = foes.length && !last ? foes[foes.length - 1] : null;
      return { foes, at: [p.x, p.z], o: { sig: 'needle', k: last ? 'great' : 'throw', x: p.x, z: p.z, dir: a, len: end ? r2(dist(end.x, end.z, p.x, p.z) + 0.6) : L, width: N.w[n], pts: foes.map((e) => [r2(e.x), r2(e.z)]) } };
    }
    if (def.peal === 'lance') {
      const S = MPK.lance;
      if (n === 0) return { foes: this.sigLaneFoes(p.x, p.z, a, S.len, S.w), at: [p.x, p.z], o: { sig: 'lance', k: 'thrust', x: p.x, z: p.z, dir: a, len: S.len, width: S.w, n } };
      if (n === 1) return { foes: this.aheadFoes(p.x, p.z, a, S.sweep, S.arc), at: [p.x, p.z], o: { sig: 'lance', k: 'sweep', x: p.x, z: p.z, dir: a, r: S.sweep, arc: S.arc, n } };
      const foes = this.aheadFoes(p.x, p.z, a, S.rise, S.riseArc), ids = foes.filter((e) => !fixed(e)).map((e) => e.id); if (ids.length) this.delayed.push({ t: 0.001, kind: 'mender', k: 'toss', pid: this.cur.pid, ids, secs: S.air }); // (up once the blow has landed: a heavy one brings down what is in the air)
      return { foes, at: [p.x, p.z], o: { sig: 'lance', k: 'rise', x: p.x, z: p.z, dir: a, r: S.rise, arc: S.riseArc, n } };
    }
    return null;
  },

  // ================================================================ the skills (signature.js castSig1)
  castMenderPath(slot, def, x, z, a, dmg, range, ax, az, say) {
    const p = this.player, pid = this.cur.pid, sig = def.sig;
    p.castLock = def.lock ?? 0.14;
    // ---------------------------------------------------------------- Whalesinger
    if (sig === 'whalesong') { this.whaleSing(slot, dmg, def.radius || MPK.song.r, say); if (this.mods.job) this.delayed.push({ t: 0.55, kind: 'mender', k: 'sing', pid, slot, dmg: dmg * 0.5, r: def.radius || MPK.song.r }); }
    else if (sig === 'spout') { this.delayed.push({ t: MPK.spout.delay, kind: 'mender', k: 'spout', pid, slot, dmg, x: ax, z: az }); say('cast', { tx: ax, tz: az, r: MPK.spout.r, secs: MPK.spout.delay }); }
    else if (sig === 'whaleride') {
      p.rk = { k: 'whale', slot, dmg, at: this.time, until: this.time + MPK.ride.secs }; p.sigRe = { slot, until: this.time + MPK.ride.secs, rk: true };
      p.ride = { k: 'whale', a, aim: null, hit: [], pts: [[r2(p.x), r2(p.z)]] }; p.moveTarget = null; p.castLock = 0;
      const W = this.whaleOf(); W.x = p.x; W.z = p.z; W.under = 0; say('cast', { dir: a, secs: MPK.ride.secs });
    } else if (sig === 'deepcall') {
      const W = this.whaleOf(); W.x = W.hx = ax; W.z = W.hz = az; W.under = this.time + MPK.deep.secs; W.hold = this.time + MPK.deep.secs + 1.5;
      this.sigShot({ sig: 'deepcall', fx: 'deepcall', slot, dmg, x: ax, z: az, px: ax, pz: az, life: MPK.deep.secs + 0.1, next: 0.3, radius: MPK.deep.r }); say('cast', { tx: ax, tz: az, r: MPK.deep.r, secs: MPK.deep.secs });
    } else if (sig === 'bubble') {
      let to = this.cur, best = 6; for (const h of this.menderNear(p.x, p.z, range || 14)) { const d = dist(h.player.x, h.player.z, x, z); if (h !== this.cur && d < best) { best = d; to = h; } }
      const q = to.player; q.halo = Math.max(q.halo || 0, q.stats.maxHp * MPK.bubble.share); q.haloMax = q.halo; q.haloUntil = this.time + MPK.bubble.secs; q.bubble = { pid, slot, dmg: dmg * MPK.bubble.burst, until: q.haloUntil };
      say('cast', { tx: q.x, tz: q.z, to: to.pid, secs: MPK.bubble.secs });
    } else if (sig === 'tide') {
      const T = MPK.tide, c = dCos(a), s = dSin(a), W = this.whaleOf(); W.hold = this.time + T.len / T.speed + 1; W.hx = p.x + c * T.len; W.hz = p.z + s * T.len; W.x = p.x; W.z = p.z; W.under = 0;
      this.sigShot({ sig: 'tide', fx: 'tide', slot, dmg, vx: c * T.speed, vz: s * T.speed, left: T.len, a, radius: T.w / 2, life: 6 }); say('cast', { dir: a, len: T.len, width: T.w, speed: T.speed });
    }
    // ---------------------------------------------------------------- Soulstitcher
    else if (sig === 'tight') this.pullTight(slot, dmg, say);
    else if (sig === 'pin') { this.sigShot({ sig: 'pin', fx: 'pin', slot, dmg, x: ax, z: az, px: ax, pz: az, life: MPK.pin.secs + 0.1, next: 0.1, radius: MPK.pin.r }); say('cast', { tx: ax, tz: az, r: MPK.pin.r, secs: MPK.pin.secs }); }
    else if (sig === 'cradle') {
      const K = MPK.cradle; p.cradle = { x: r2(ax), z: r2(az), r: K.r, until: this.time + K.secs, next: 0.05, dmg, slot, ids: this.sigRingFoes(ax, az, K.r - 0.4).filter((e) => !fixed(e)).map((e) => e.id) }; p.sigRe = { slot, until: this.time + K.secs, cradle: true };
      say('cast', { tx: ax, tz: az, r: K.r, secs: K.secs });
    } else if (sig === 'backstitch') {
      const L = this.sewn(), pts = [];
      for (const e of L) { const sum = (e.sewLog || []).reduce((n, [t, d]) => n + (this.time - t <= MPK.back.secs ? d : 0), 0); this.hitEnemy(e, dmg * 0.6, { source: slot }); if (!e.dead && sum > 0) this.hitEnemy(e, Math.min(sum * MPK.back.share, dmg * MPK.back.most), { source: slot, raw: true, canCrit: false, chainEcho: true }); pts.push([r2(e.x), r2(e.z)]); }
      if (!L.length) for (const e of this.job3Near(p.x, p.z, 8).slice(0, 3)) { this.hitEnemy(e, dmg * 0.6, { source: slot }); pts.push([r2(e.x), r2(e.z)]); }
      say('cast', { pts });
    } else if (sig === 'patchwork') {
      const L = this.sewn(), pts = L.map((e) => [r2(e.x), r2(e.z)]);
      for (const e of L) { e.sewT = 0; this.hitEnemy(e, dmg, { source: slot, chainEcho: true }); }
      if (!L.length) for (const e of this.job3Near(p.x, p.z, 7).slice(0, 3)) this.hitEnemy(e, dmg, { source: slot });
      const share = Math.min(MPK.patch.most, MPK.patch.halo * Math.max(1, L.length)), to = this.menderNear(p.x, p.z, MENDER.reach).slice(0, 2);
      for (const h of to) { const q = h.player; q.halo = Math.max(q.halo || 0, p.stats.maxHp * share); q.haloMax = q.halo; q.haloUntil = this.time + MPK.patch.secs; }
      say('cast', { pts, to: to.map((h) => h.pid), n: L.length });
    } else if (sig === 'ripper') {
      const S = MPK.ripper, foes = this.sigLaneFoes(p.x, p.z, a, S.len, S.w);
      for (const e of foes) this.hitEnemy(e, dmg * (this.isSewn(e) ? 1 + S.sewn : 1), { source: slot, heavy: true });
      say('cast', { len: S.len, width: S.w, n: foes.length });
    }
    // (2.77.4) her S, each path's own
    else if (sig === 'rainsong' || sig === 'redstring' || sig === 'mantle') this.pathGift(slot, sig, dmg, say);
    // ---------------------------------------------------------------- Dawnwing
    else if (sig === 'snatch') this.snatch(slot, x, z, a, dmg, say);
    else if (sig === 'sunflash') { const S = MPK.flash, foes = this.aheadFoes(p.x, p.z, a, S.r, S.arc); for (const e of foes) this.hitEnemy(e, dmg, { source: slot }); say('cast', { dir: a, r: S.r, arc: S.arc, pts: foes.slice(0, 10).map((e) => [r2(e.x), r2(e.z)]) }); }
    else if (sig === 'sunwheel') { p.sunwheel = { until: this.time + MPK.wheel.secs, end: this.time + MPK.wheel.longest, next: 0, dmg, slot, up: 0 }; say('cast', { secs: MPK.wheel.secs, r: MPK.wheel.r }); }
    else if (sig === 'larksrise') this.larksRise(slot, dmg, say);
    else if (sig === 'noon') {
      const N = MPK.noon, to = this.clampToArena(ax, az, p.radius), n = this.liftTake(slot, N.up + 0.3), r = N.r + n * LIFT.wide;
      p.hideT = Math.max(p.hideT || 0, N.up); p.castLock = N.up; p.moveTarget = null; p.dash = null;
      this.delayed.push({ t: N.up, kind: 'mender', k: 'noon', pid, slot, dmg, n, r, x: to.x, z: to.z }); say('cast', { tx: to.x, tz: to.z, r, secs: N.up, n });
    }
  },
  /** (sigRecast) a second press. */
  cradleClose(press = false) {
    const p = this.player, K = p.cradle, S = MPK.cradle; if (!K) return false;
    p.cradle = null; p.sigRe = null; let from = null;
    // (2.77.5) pressed, not run out: along her own thread, into the middle of it. Ko Ko: "since the base meder's r skill is also a mobility tool, the follow subclasses' r should also be a mobility tool"
    if (press && !p.dead && !(p.rootT > 0)) { from = [r2(p.x), r2(p.z)]; const a = dAtan2(p.z - K.z, p.x - K.x), to = this.clampToArena(K.x + dCos(a) * 0.9, K.z + dSin(a) * 0.9, p.radius); p.x = p.px = to.x; p.z = p.pz = to.z; p.dash = null; p.moveTarget = null; this.pushOut(p, p.radius); }
    const foes = this.sigRingFoes(K.x, K.z, K.r); this.drawIn(K.x, K.z, GATHER.soulstitcher.r, K.slot, { stop: 0.4 }); // (2.106.0) its threads reach out as it closes (sim/gather.js)
    for (const e of foes) { this.hitEnemy(e, K.dmg * S.close, { source: K.slot, heavy: true }); if (!e.dead && !fixed(e)) { this.stun(e, S.stun); } }
    this.emit('sig', { k: 'close', slot: K.slot, sig: 'cradle', x: K.x, z: K.z, r: K.r, n: foes.length, from: from || undefined }); this.menderXEnd(K.slot, K.x, K.z, K.dmg);
    return true;
  },
  /** (sim/evolve.js) what the 2nd and 3rd Jobs add to her R and her S, whichever path she is on. */
  menderXEnd(slot, x, z, dmg) {
    const p = this.player;
    if (this.evoOn(slot, 'haven')) for (const h of this.menderNear(x, z, 6)) { const q = h.player, to = p.stats.maxHp * 0.05; if ((q.halo || 0) < to) { q.halo = q.haloMax = to; q.haloUntil = this.time + 5; } }
    if (this.evoOn(slot, 'ring')) this.delayed.push({ t: 0.6, kind: 'mender', k: 'ring', pid: this.cur.pid, slot, dmg: dmg * 0.5, x: r2(x), z: r2(z) });
  },
  /** (2.77.4) S: what each path gives everybody near, and the enemies near her struck as she gives it. */
  pathGift(slot, sig, dmg, say) {
    const p = this.player, pid = this.cur.pid, S = sig === 'rainsong' ? MPK.rain : sig === 'redstring' ? MPK.string : MPK.mantle, r = S.near || S.r, W = p.whale, t = this.time;
    const to = this.menderNear(p.x, p.z, S.reach), foes = this.sigRingFoes(p.x, p.z, r), also = sig === 'rainsong' && W && !(W.under > t) ? this.sigRingFoes(W.x, W.z, r) : sig === 'redstring' ? this.sewn() : [];
    for (const e of also) if (!foes.includes(e)) foes.push(e);
    for (const h of to) {
      const q = h.player;
      if (sig === 'rainsong') { this.mendHero(h, S.first); q.rain = { until: t + S.secs + 0.05, next: t + 1, pid }; }
      else if (sig === 'redstring') { q.redT = t + S.secs; q.redMore = S.more; q.redBy = pid; }
      else { q.slowT = 0; q.slow = 0; q.rootT = 0; q.halo = Math.max(q.halo || 0, q.stats.maxHp * S.share); q.haloMax = q.halo; q.haloUntil = t + S.secs; q.mantle = { pid, slot, dmg: dmg * S.burst, until: t + S.secs - 0.05 }; }
    }
    for (const e of foes) { this.hitEnemy(e, dmg, { source: slot }); if (sig === 'rainsong' && dist(e.x, e.z, p.x, p.z) <= r + e.radius) this.menderShove(e, p.x, p.z, S.shove); }
    say('cast', { r: S.reach, n: foes.length, secs: S.secs, to: to.map((h) => h.pid), at: to.map((h) => [r2(h.player.x), r2(h.player.z)]), pts: this.menderPts(foes) }); this.menderWindEnd(slot, foes, dmg);
  },
  /** (each hero it rains on) once a second, for whoever sang it. */
  rainStep() {
    const q = this.player, R = q.rain, me = this.cur; if (q.dead || this.time > R.until) { q.rain = null; return; }
    if (this.time < R.next) return; R.next += 1;
    const by = this.heroes.find((h) => h.pid === R.pid) || me; this.as(by, () => this.mendHero(me, MPK.rain.mend));
  },
  /** The wing opens again: spent, or its time up. */
  mantleBurst() {
    const q = this.player, B = q.mantle, S = MPK.mantle; q.mantle = null; if (this.time > B.until && q.halo > 0) q.halo = 0;
    const by = this.heroes.find((h) => h.pid === B.pid), x = q.x, z = q.z; if (!by || q.dead) return;
    this.as(by, () => { const foes = this.sigRingFoes(x, z, S.r); for (const e of foes) this.hitEnemy(e, B.dmg, { source: B.slot }); this.emit('sig', { k: 'pop', slot: B.slot, sig: 'mantle', x: r2(x), z: r2(z), r: S.r, n: foes.length }); });
  },
  /** (hitEnemy) a friend on her string has struck somebody sewn: the seam carries it, as a blow of hers. */
  stringStruck(e, dmg, opts) {
    const q = this.player, S = MPK.string; if (opts.chainEcho || opts.dot || q.redBy === this.cur.pid || !(e.sewT > this.time) || e.sewPid !== q.redBy || (q.redAt || 0) > this.time) return;
    const by = this.heroes.find((h) => h.pid === q.redBy); if (!by) return; q.redAt = this.time + S.icd;
    this.as(by, () => { for (const o of this.sewn()) if (o !== e && dist(o.x, o.z, e.x, e.z) <= SEAM.reach) this.hitEnemy(o, dmg * S.share, ECHO('c')); });
  },
  /** Whom Second Wind reaches: all round her; for a Whalesinger all round her whale too, and for a Soulstitcher whoever is sewn. */
  windR() { const s = this.player.spec; return s === 'whalesinger' ? MPK.rain.r : s === 'soulstitcher' ? MPK.string.r : s === 'dawnwing' ? MPK.mantle.near : MENDER.wind.r; },
  menderWindFoes() {
    const p = this.player, r = this.windR(), near = this.sigRingFoes(p.x, p.z, r), W = p.whale, more = p.spec === 'whalesinger' && W && !(W.under > this.time) ? this.sigRingFoes(W.x, W.z, r) : p.spec === 'soulstitcher' ? this.sewn() : [];
    return near.concat(more.filter((e) => !near.includes(e)));
  },
  menderWindEnd(slot, foes, dmg) {
    if (this.evoOn(slot, 'still')) for (const e of foes) if (!e.dead) { e.slowT = Math.max(e.slowT || 0, 2.5); e.slow = Math.max(e.slow || 0, 0.5); }
    if (this.evoOn(slot, 'twice')) this.delayed.push({ t: 0.9, kind: 'mender', k: 'wind', pid: this.cur.pid, slot, dmg: dmg * 0.5 });
  },
  pullTo(e, tx, tz, stop, slot) { e.kx = e.kz = 0; (this.sigPulled = this.sigPulled || []).push({ id: e.id, pid: this.cur.pid, slot, tx, tz, stop }); },

  /** (delayed, mender.js menderDelayed) */
  menderPathDelayed(d) {
    const p = this.player, pid = this.cur.pid;
    if (d.k === 'sing') { if (!p.dead) this.whaleSing(d.slot, d.dmg, d.r, null); }
    else if (d.k === 'ring') { const foes = this.sigRingFoes(d.x, d.z, 4); for (const e of foes) this.hitEnemy(e, d.dmg, { source: d.slot }); this.emit('sig', { k: 'land', slot: d.slot, sig: 'farbell', x: d.x, z: d.z, r: 4, n: foes.length }); }
    else if (d.k === 'wind') { if (p.dead) return; const foes = this.menderWindFoes(); for (const e of foes) { this.hitEnemy(e, d.dmg, { source: d.slot }); if (!e.dead && dist(e.x, e.z, p.x, p.z) <= MENDER.wind.r + e.radius) this.menderShove(e, p.x, p.z, MENDER.wind.knock); } this.emit('sig', { k: 'cast', slot: d.slot, sig: (this.kit.c && this.kit.c.sig) || 'secondwind', x: p.x, z: p.z, r: this.windR(), at: [], pts: this.menderPts(foes), n: foes.length, again: true }); }
    else if (d.k === 'spout') {
      const foes = this.sigRingFoes(d.x, d.z, MPK.spout.r);
      for (const e of foes) { this.hitEnemy(e, d.dmg, { source: d.slot }); if (!e.dead && !fixed(e)) this.launch(e, MPK.spout.air); }
      this.emit('sig', { k: 'burst', slot: d.slot, sig: 'spout', x: d.x, z: d.z, r: MPK.spout.r, n: foes.length });
    } else if (d.k === 'run') { // the needle, at its next stop
      const e = this.enemyById(d.id), from = p.needleAt || [p.x, p.z]; if (!e || e.dead) return;
      const side = dist(e.x, e.z, from[0], from[1]) < 0.8 ? (d.i % 2 ? 1 : -1) : 0, x = r2(e.x), z = r2(e.z); // (one enemy, three times: from either side of it)
      p.needleAt = [x, z]; this.hitEnemy(e, d.dmg, { source: d.slot, heavy: true });
      this.emit('sig', { k: 'through', slot: d.slot, sig: 'needle', x, z, fx: side ? r2(x - side * 2.6) : from[0], fz: side ? r2(z - side * 1.4) : from[1], i: d.i, n: d.n, last: d.i === d.n - 1, pid });
    } else if (d.k === 'echo') {
      const foes = this.enemies.filter((e) => live(e) && segDist(e.x, e.z, d.x, d.z, d.tx, d.tz) <= WHALE.line + e.radius);
      for (const e of foes) this.hitEnemy(e, d.dmg, ECHO(d.slot));
      if (foes.length) { p.harmony = Math.min(9, foes.length); p.harmonySeq = undefined; }
      this.emit('mender', { k: 'echo', x: d.x, z: d.z, tx: d.tx, tz: d.tz, n: foes.length, pid });
    } else if (d.k === 'noon') {
      if (p.dead) return;
      p.x = p.px = d.x; p.z = p.pz = d.z; p.hideT = 0; this.pushOut(p, p.radius); p.castLock = 0.1;
      const N = MPK.noon, foes = this.sigRingFoes(p.x, p.z, d.r); for (const e of foes) { this.hitEnemy(e, d.dmg, { source: d.slot, heavy: true }); if (!e.dead && !fixed(e)) this.launch(e, 0.7); }
      this.emit('sig', { k: 'land', slot: d.slot, sig: 'noon', x: p.x, z: p.z, r: d.r, n: foes.length });
      this.landed(d.slot, p.x, p.z, d.n, d.dmg, d.r);
      // and the spears after her: on whoever is there, else round where she stands
      for (let i = 0; i < N.spears + d.n; i++) { const b = p.facing + i * 2.4, e = foes.length ? foes[i % foes.length] : null, q = e && !e.dead && i < foes.length ? e : { x: p.x + dCos(b) * d.r * 0.55, z: p.z + dSin(b) * d.r * 0.55 }; this.delayed.push({ t: 0.22 + i * N.gap, kind: 'mender', k: 'spear', pid, slot: d.slot, dmg: d.dmg * N.share, x: r2(q.x), z: r2(q.z), r: N.sr }); }
    } else if (d.k === 'spear') {
      for (const e of this.sigRingFoes(d.x, d.z, d.r)) this.hitEnemy(e, d.dmg, { source: d.slot, chainEcho: true });
      this.emit('mender', { k: 'spear', x: d.x, z: d.z, r: d.r, big: d.big ? 1 : 0, pid });
    } else if (d.k === 'toss') { for (const id of d.ids) { const e = this.enemyById(id); if (e && !e.dead) this.launch(e, d.secs); }
    } else if (d.k === 'landed') { if (!p.dead) this.landed(d.slot, p.x, p.z, d.n, d.dmg, d.r);
    } else if (d.k === 'again') {
      for (const e of this.sigRingFoes(d.x, d.z, d.r)) this.hitEnemy(e, d.dmg, { source: d.slot, chainEcho: true });
      this.emit('mender', { k: 'answer', x: d.x, z: d.z, r: d.r, pid });
    } else if (d.k === 'lark') {
      const foes = this.sigRingFoes(p.x, p.z, MPK.lark.r + 0.8); for (const e of foes) this.hitEnemy(e, d.dmg, { source: d.slot });
      this.emit('sig', { k: 'run', slot: d.slot, sig: 'larksrise', x: r2(p.x), z: r2(p.z), i: d.i, pts: foes.slice(0, 8).map((e) => [r2(e.x), r2(e.z)]) });
    } else if (d.k === 'drop') {
      const e = this.enemyById(d.id), at = e && !e.dead ? e : d;
      for (const o of this.sigRingFoes(at.x, at.z, d.r || MPK.snatch.r)) this.hitEnemy(o, d.dmg, { source: d.slot, heavy: true });
      this.landed(d.slot, at.x, at.z, d.n || 0, d.dmg, d.r || MPK.snatch.r);
      if (e && !e.dead && !fixed(e)) this.stun(e, 0.8);
      this.emit('sig', { k: 'drop', slot: d.slot, sig: 'snatch', x: at.x, z: at.z, r: d.r || MPK.snatch.r }); this.menderXEnd(d.slot, at.x, at.z, d.dmg);
    } else if (d.k === 'fall') { // Leviathan, the Red Thread, the Pillar of Noon (their second blow)
      const spec = p.spec, foes = this.sigRingFoes(d.x, d.z, d.r);
      for (const e of foes) { this.hitEnemy(e, d.dmg, { source: 'en2', heavy: true }); this.menderMark(e, spec, 8); }
      this.emit('sig', { k: 'fall', slot: 'en2', sig: d.what, x: d.x, z: d.z, r: d.r, n: foes.length, again: !!d.again });
    } else if (d.k === 'pod') { const e = this.job3Near(d.x, d.z, 14)[d.i]; if (e) { this.job3Blast(e.x, e.z, 4, d.dmg, 'r'); this.emit('sig', { k: 'fall', slot: 'r', sig: 'leviathan', x: e.x, z: e.z, r: 4 }); } }
  },
  /** (stepSig) what lies on the ground or rolls along it. */
  stepMenderPath(pr, dt) {
    pr.px = pr.x; pr.pz = pr.z; pr.t += dt;
    if (pr.sig === 'pin' && (pr.life -= dt) <= 0) { pr.dead = true; return; } // (2.77.3) a pin was never taken out of the ground: it stood there for good, doing nothing
    if (pr.sig === 'tide') {
      const go = Math.min(pr.left, MPK.tide.speed * dt), c = dCos(pr.a), s = dSin(pr.a); pr.x += c * go; pr.z += s * go; pr.left -= go;
      for (const e of this.enemies) {
        if (!live(e)) continue; const dx = e.x - pr.x, dz = e.z - pr.z, f = dx * c + dz * s, w = Math.abs(dz * c - dx * s);
        if (w > pr.radius + e.radius || f < -1.2 - e.radius || f > 1.2 + e.radius) continue;
        if (!pr.hit.has(e.id)) { pr.hit.add(e.id); this.hitEnemy(e, pr.dmg, { source: pr.slot, heavy: true }); }
        if (!e.dead && !fixed(e)) { const to = this.clampToArena(e.x + c * go, e.z + s * go, e.radius); e.x = to.x; e.z = to.z; e.slowT = Math.max(e.slowT || 0, 0.6); e.slow = Math.max(e.slow || 0, 0.6); }
      }
      if (pr.left <= 0.01) { pr.dead = true; this.emit('sig', { k: 'break', slot: pr.slot, sig: 'tide', x: pr.x, z: pr.z, dir: pr.a, width: pr.radius * 2 }); }
      return;
    }
    if (pr.sig === 'deepcall') for (const e of this.sigRingFoes(pr.x, pr.z, GATHER.whalesinger.r)) if (!fixed(e)) { const d = dist(e.x, e.z, pr.x, pr.z); if (d > 0.7) { const k = Math.min(GATHER.whalesinger.speed * dt, d - 0.6) / d; e.x += (pr.x - e.x) * k; e.z += (pr.z - e.z) * k; } }
    if ((pr.next -= dt) > 0) return;
    if (pr.sig === 'deepcall') {
      const S = MPK.deep; if (pr.t >= S.secs) {
        pr.dead = true; for (const e of this.sigRingFoes(pr.x, pr.z, S.r + 0.6)) { this.hitEnemy(e, pr.dmg * S.burst, { source: pr.slot, heavy: true }); if (!e.dead && !fixed(e)) this.launch(e, 0.9); }
        const W = this.whaleOf(); W.under = 0; this.emit('sig', { k: 'rise', slot: pr.slot, sig: 'deepcall', x: pr.x, z: pr.z, r: S.r }); return;
      }
      pr.next += S.every; for (const e of this.sigRingFoes(pr.x, pr.z, S.r)) this.hitEnemy(e, pr.dmg * S.share, { source: pr.slot }); return;
    }
    if (pr.sig === 'pin') {
      const S = MPK.pin; if (pr.t >= S.secs) return; pr.next += S.every;
      const foes = this.sigRingFoes(pr.x, pr.z, S.r); for (const e of foes) { this.hitEnemy(e, pr.dmg * S.share, { source: pr.slot }); if (!e.dead) { e.slowT = Math.max(e.slowT || 0, 1.2); e.slow = Math.max(e.slow || 0, S.slow); } }
      this.emit('sig', { k: 'toll', slot: pr.slot, sig: 'pin', x: pr.x, z: pr.z, r: S.r, n: foes.length });
    }
  },

  // ================================================================ Whalesinger
  whaleOf() { const p = this.player; return p.whale || (p.whale = { x: p.x - dCos(p.facing || 0) * 2, z: p.z - dSin(p.facing || 0) * 2, a: p.facing || 0, hx: p.x, hz: p.z, hold: 0, next: 1, n: 0, under: 0 }); },
  /** Sent to a spot, where it stays for a while. */
  whaleSend(x, z, reach) {
    const p = this.player, W = this.whaleOf(), a = dAtan2(z - p.z, x - p.x), L = Math.min(reach, dist(x, z, p.x, p.z)), at = this.clampToArena(p.x + dCos(a) * L, p.z + dSin(a) * L, 0.5);
    W.hx = r2(at.x); W.hz = r2(at.z); W.hold = this.time + WHALE.hold; W.under = 0; W.dart = this.time + 0.4;
    return W;
  },
  /** (castPress) Pointed past somebody, her whale goes past them: that is how they come to stand between the two. Pointed at nothing, a Fluke aims itself, as any skill does. */
  whaleAim(x, z) {
    const p = this.player, L = Math.min(MPK.fluke.reach, dist(x, z, p.x, p.z)), a = dAtan2(z - p.z, x - p.x), tx = p.x + dCos(a) * L, tz = p.z + dSin(a) * L;
    return this.enemies.some((e) => live(e) && segDist(e.x, e.z, p.x, p.z, tx, tz) <= WHALE.line + e.radius);
  },
  whaleStep(dt) {
    const p = this.player; if (p.dead) { p.whale = null; return; }
    const W = this.whaleOf(), big = p.form && p.form.id === 'whalesinger';
    let tx, tz;
    if (p.ride && p.ride.k === 'whale') { W.x = p.x; W.z = p.z; W.a = p.ride.a; W.hold = 0; return; }
    if (W.under > this.time) return;
    if (dist(W.x, W.z, p.x, p.z) > 30) { W.x = p.x; W.z = p.z; W.hold = 0; }
    if (W.hold > this.time) { tx = W.hx; tz = W.hz; } else {
      // left alone: the far side of what she fights, so that it stands between them
      let t = p.lastHitId != null ? this.enemyById(p.lastHitId) : null;
      if (!t || t.dead || dist(t.x, t.z, p.x, p.z) > WHALE.see) { t = null; let best = WHALE.see; for (const e of this.enemies) { if (!live(e) || e.idle) continue; const d = dist(e.x, e.z, p.x, p.z) - e.radius; if (d < best) { best = d; t = e; } } }
      if (t) { const a = dAtan2(t.z - p.z, t.x - p.x); tx = t.x + dCos(a) * (t.radius + 1.6); tz = t.z + dSin(a) * (t.radius + 1.6); } else { const a = (p.facing || 0) + 2.5; tx = p.x + dCos(a) * WHALE.near; tz = p.z + dSin(a) * WHALE.near; }
    }
    const d = dist(tx, tz, W.x, W.z), sp = (W.dart > this.time ? WHALE.rush : WHALE.speed) * dt;
    if (d > 0.05) { const k = Math.min(1, sp / d), ox = W.x, oz = W.z; W.x = r2(W.x + (tx - W.x) * k); W.z = r2(W.z + (tz - W.z) * k); if (d > 0.4) W.a = r2(dAtan2(tz - oz, tx - ox)); } // (to the centimetre: it is sent to everyone near)
    if ((W.next -= dt) > 0) return;
    const r = WHALE.r * (big ? WHALE.big : 1), foes = this.sigRingFoes(W.x, W.z, r).filter(live);
    if (!foes.length) { W.next = 0.15; return; }
    W.next = WHALE.every - (this.mods.whaleQuick || 0); W.n++;
    const breach = big && W.n % WHALE.breach === 0, dmg = this.job3Dmg('q') * WHALE.share * (big ? 1.5 : 1) * (breach ? 2 : 1);
    for (const e of breach ? this.sigRingFoes(W.x, W.z, r + 1.2) : foes) { this.hitEnemy(e, dmg, PET('q')); if (breach && !e.dead && !fixed(e)) this.launch(e, 0.8); }
    this.mendWorst(WHALE.mend, W.x, W.z, MENDER.reach);
    this.emit('mender', { k: breach ? 'breach' : 'slap', x: r2(W.x), z: r2(W.z), r, n: foes.length, pid: this.cur.pid });
  },
  /** The Echo: a moment after a skill of hers, everything between her and the whale. */
  whaleEcho(slot) {
    const p = this.player, W = p.whale; if (!W || p.dead || this.time < (p.whaleEchoAt || 0)) return;
    const tx = W.hold > this.time && W.dart > this.time ? W.hx : W.x, tz = W.hold > this.time && W.dart > this.time ? W.hz : W.z;
    if (dist(tx, tz, p.x, p.z) < 1.5) return;
    p.whaleEchoAt = this.time + WHALE.icd;
    this.delayed.push({ t: 0.14, kind: 'mender', k: 'echo', pid: this.cur.pid, slot, dmg: this.job3Dmg(slot) * (WHALE.echo + (this.mods.whaleEcho || 0)), x: r2(p.x), z: r2(p.z), tx: r2(tx), tz: r2(tz) });
  },
  whaleSing(slot, dmg, r, say) {
    const p = this.player, W = this.whaleOf(), S = MPK.song, both = [], pts = [[p.x, p.z], [W.x, W.z]];
    for (const e of this.enemies) {
      if (!live(e)) continue; const n = pts.filter(([x, z]) => dist(e.x, e.z, x, z) <= r + e.radius).length; if (!n) continue;
      this.hitEnemy(e, dmg, { source: slot }); if (e.dead) continue;
      e.slowT = Math.max(e.slowT || 0, S.secs); e.slow = Math.max(e.slow || 0, S.slow);
      if (n > 1 && !fixed(e)) { this.stun(e, S.sleep); e.asleepT = this.time + S.sleep; both.push(e.id); }
    }
    this.mendWorst(S.mend);
    const o = { wx: r2(W.x), wz: r2(W.z), r, asleep: both.length }; if (say) say('cast', o); else this.emit('sig', { k: 'again', slot, sig: 'whalesong', x: p.x, z: p.z, ...o });
  },
  /** E: toward the whale, all the way to it. */
  slipstream(x, z) {
    const p = this.player, D = p.dash, W = p.whale; if (!D || D.slot !== 'e' || !W || W.under > this.time) return;
    const held = W.hold > this.time, wx = held ? W.hx : W.x, wz = held ? W.hz : W.z, a = dAtan2(z - D.sz, x - D.sx), b = dAtan2(wz - D.sz, wx - D.sx), g = Math.abs(dAtan2(dSin(a - b), dCos(a - b))), L = dist(wx, wz, D.sx, D.sz);
    if (g > 0.6 || L <= dist(D.ex, D.ez, D.sx, D.sz) || L > 16) return;
    const to = this.clampToArena(wx, wz, p.radius); D.ex = to.x; D.ez = to.z; D.dur = Math.min(0.34, D.dur * (L / 8)); p.facing = b;
    this.emit('mender', { k: 'slip', x: D.sx, z: D.sz, tx: to.x, tz: to.z, pid: this.cur.pid });
  },
  /** (rkeys.js) the ride: what it goes through, and its end. */
  whaleRam(e) {
    const p = this.player, R = p.rk, D = p.ride, S = MPK.ride;
    this.hitEnemy(e, R.dmg * S.share, { source: R.slot, heavy: true });
    if (!e.dead && !fixed(e)) { const side = (e.x - p.x) * -dSin(D.a) + (e.z - p.z) * dCos(D.a) >= 0 ? 1 : -1, k = D.a + side; e.kx = dCos(k) * S.knock; e.kz = dSin(k) * S.knock; this.stun(e, S.stun); }
    this.emit('sig', { k: 'ram', slot: R.slot, sig: 'whaleride', x: e.x, z: e.z, id: e.id });
  },
  whaleOff() {
    const p = this.player, R = p.rk, S = MPK.ride, W = this.whaleOf(), a = p.ride ? p.ride.a : p.facing;
    const at = this.clampToArena(p.x + dCos(a) * 3.5, p.z + dSin(a) * 3.5, 0.5); W.hx = W.x = at.x; W.hz = W.z = at.z; W.hold = this.time + WHALE.hold; W.next = 1;
    const foes = this.sigRingFoes(at.x, at.z, S.offR); for (const e of foes) { this.hitEnemy(e, R.dmg * S.off, { source: R.slot, heavy: true }); if (!e.dead && !fixed(e)) this.launch(e, 0.8); }
    this.emit('sig', { k: 'off', slot: R.slot, sig: 'whaleride', x: p.x, z: p.z, tx: at.x, tz: at.z, r: S.offR, n: foes.length }); this.menderXEnd(R.slot, at.x, at.z, R.dmg);
    p.castLock = 0.1; this.rkEnd();
  },
  /** A bubble has done its work (or run out): it bursts on whoever is near the one inside it, for whoever blew it. */
  bubbleBurst() {
    const q = this.player, B = q.bubble; q.bubble = null; if (this.time > B.until && q.halo > 0) q.halo = 0;
    const by = this.heroes.find((h) => h.pid === B.pid); if (!by || q.dead) return;
    let x = q.x, z = q.z; this.as(by, () => { let foes = this.sigRingFoes(x, z, MPK.bubble.r); const fx = x, fz = z; if (!foes.length) { const e = this.job3Near(x, z, MPK.bubble.throw)[0]; if (e) { x = e.x; z = e.z; foes = this.sigRingFoes(x, z, 3); } } // (nobody close: it is thrown at the nearest)
      for (const e of foes) this.hitEnemy(e, B.dmg, { source: B.slot }); this.emit('sig', { k: 'pop', slot: B.slot, sig: 'bubble', x, z, fx, fz, r: MPK.bubble.r }); });
  },

  // ================================================================ Soulstitcher
  isSewn(e) { return e.sewT > this.time && e.sewPid === this.cur.pid; },
  sewn() { return this.enemies.filter((e) => live(e) && this.isSewn(e)); },
  seamMost() { const p = this.player; return p.form && p.form.id === 'soulstitcher' ? 40 : this.mods.seamMost || SEAM.most; },
  sew(e) {
    if (!live(e)) return false; const pid = this.cur.pid, fresh = !this.isSewn(e);
    if (fresh) { const L = this.sewn(); if (L.length >= this.seamMost()) { const old = L.filter((o) => !o.def.boss).sort((a, b) => a.sewT - b.sewT || a.id - b.id)[0]; if (!old) return false; old.sewT = 0; } e.sewLog = []; }
    e.sewT = this.time + SEAM.secs; e.sewPid = pid;
    if (fresh) this.emit('mender', { k: 'sew', x: e.x, z: e.z, id: e.id, pid });
    return fresh;
  },
  /**
   * (2.77.3) Her third Q, with anybody sewn: the needle does not fly in a line, it runs the seam. Into whoever is sewn nearest where she aims, on to the nearest of the rest, and so through every one of them wherever
   * they stand, each harder than the one before; one enemy alone it goes through three times. Ko Ko, 28 December 2026: "i can barely tell that the q3 does its attack ... as the stringing effect already effectively acts as
   * a circle aoe dmg ... i just want soulstitcher's q3 to be different".
   */
  seamRun(x, z) {
    const p = this.player, S = MPK.run, left = this.sewn().filter((e) => dist(e.x, e.z, p.x, p.z) <= S.reach), out = []; let ax = x, az = z;
    while (left.length && out.length < S.most) { let b = 0, bd = 1e9; left.forEach((e, i) => { const d = dist(e.x, e.z, ax, az); if (d < bd) { bd = d; b = i; } }); const e = left.splice(b, 1)[0]; out.push(e); ax = e.x; az = e.z; }
    return out;
  },
  needleRun(slot, x, z, dmg) {
    const p = this.player, S = MPK.run, L = this.seamRun(x, z); if (!L.length) return null;
    const stops = L.length === 1 ? [L[0], L[0], L[0]] : L, g = this.graceSpend(); p.needleAt = [r2(p.x), r2(p.z)];
    stops.forEach((e, i) => this.delayed.push({ t: S.wind + i * S.gap, kind: 'mender', k: 'run', pid: this.cur.pid, slot, id: e.id, i, n: stops.length, dmg: dmg * g * (L.length === 1 ? S.lone : S.first + S.more * i) }));
    return { foes: [], run: L.length, at: [p.x, p.z], o: { sig: 'needle', k: 'run', x: p.x, z: p.z, dir: dAtan2(L[0].z - p.z, L[0].x - p.x), pts: this.menderPts(L) } };
  },
  /** A blow of hers on somebody: it is sewn, and the others sewn feel it. */
  seamStruck(e, dmg, opts) {
    const p = this.player, was = this.isSewn(e);
    if (opts.source !== 'b2') this.sew(e);
    if (e.sewLog) { e.sewLog.push([this.time, dmg]); if (e.sewLog.length > 40) e.sewLog.shift(); }
    if (e.dead && this.mods.seamPass && was) { const o = this.job3Near(e.x, e.z, 9).find((q) => !this.isSewn(q)); if (o) this.sew(o); }
    const at = p.seamAt || (p.seamAt = {}); if (!was || at[opts.source] > this.time) return; at[opts.source] = this.time + SEAM.icd;
    const w = p.form && p.form.id === 'soulstitcher' ? 1.5 : 1, share = (SEAM.share + (this.mods.seamMore || 0)) * w, L = this.sewn().filter((o) => o !== e && dist(o.x, o.z, e.x, e.z) <= SEAM.reach);
    if (!L.length) return;
    for (const o of L) { this.hitEnemy(o, dmg * share, ECHO(opts.source)); if (o.sewLog && !o.dead) o.sewLog.push([this.time, dmg * share]); }
    if (this.mods.pr && this.mods.pr.ssMending && this.time >= (p.seamMendAt || 0)) { p.seamMendAt = this.time + this.prK('ssMending').icd; this.mendWorst(this.prK('ssMending').heal); }
    if (this.time >= (p.seamFx || 0)) { p.seamFx = this.time + 0.2; this.emit('mender', { k: 'seam', x: r2(e.x), z: r2(e.z), to: L.slice(0, 8).map((o) => [r2(o.x), r2(o.z)]), pid: this.cur.pid }); }
  },
  pullTight(slot, dmg, say) {
    const p = this.player, S = MPK.tight;
    let L = this.sewn().filter((e) => dist(e.x, e.z, p.x, p.z) <= S.reach);
    if (!L.length) L = this.job3Near(p.x, p.z, 9).slice(0, 3);
    if (!L.length) { say('cast', { pts: [] }); return; }
    const anchor = L.find((e) => e.def.boss) || L.find(fixed), cx = anchor ? anchor.x : L.reduce((n, e) => n + e.x, 0) / L.length, cz = anchor ? anchor.z : L.reduce((n, e) => n + e.z, 0) / L.length, pts = L.map((e) => [r2(e.x), r2(e.z)]);
    for (const e of L) { this.hitEnemy(e, dmg, { source: slot }); if (e.dead || fixed(e)) continue; this.stun(e, S.stun + dist(e.x, e.z, cx, cz) / 22); this.pullTo(e, cx, cz, anchor ? anchor.radius + e.radius + 0.15 : 0.7, slot); }
    if (this.mods.job) this.delayed.push({ t: 0.4, kind: 'job3', what: 'menderKnot', pid: this.cur.pid, x: cx, z: cz, dmg: dmg * 0.6 });
    say('cast', { tx: cx, tz: cz, pts });
  },
  cradleStep(dt) {
    const p = this.player, K = p.cradle, S = MPK.cradle; if (p.dead) { p.cradle = null; return; }
    if (this.time > K.until) { this.cradleClose(); return; }
    for (const id of K.ids) { const e = this.enemyById(id); if (!e || e.dead) continue; const d = dist(e.x, e.z, K.x, K.z); if (d > K.r - 0.3) { const k = (K.r - 0.3) / d; e.x = K.x + (e.x - K.x) * k; e.z = K.z + (e.z - K.z) * k; e.kx = e.kz = 0; } }
    if ((K.next -= dt) > 0) return; K.next += S.every;
    for (const e of this.sigRingFoes(K.x, K.z, K.r)) { this.hitEnemy(e, K.dmg * S.share, { source: K.slot }); if (!fixed(e) && !K.ids.includes(e.id)) K.ids.push(e.id); }
  },

  // ================================================================ Dawnwing
  /** Everything within `r` of (x, z), inside an arc `w` wide (radians) facing `a`. What stands on top of her is always in it. */
  aheadFoes(x, z, a, r, w) { return this.sigRingFoes(x, z, r).filter((e) => { const d = dist(e.x, e.z, x, z); if (d <= e.radius + 0.7) return true; const g = dAtan2(e.z - z, e.x - x) - a; return Math.abs(dAtan2(dSin(g), dCos(g))) <= w / 2 + Math.min(0.5, e.radius / d); }); },
  liftAlways() { const p = this.player; return !!(p.form && p.form.id === 'dawnwing'); },
  /** One step higher, once for each press of a skill (once a second from one that goes on by itself). */
  liftUp(slot, n = 1) {
    const p = this.player, at = p.liftAt || (p.liftAt = {}); if (slot && (slot === 'b1' ? at.b1 > this.time : at[slot] === this.castSeq)) return; if (slot) at[slot] = slot === 'b1' ? this.time + 1 : this.castSeq;
    const was = p.lift || 0; p.lift = Math.min(LIFT.most, was + n); p.liftT = this.time + LIFT.secs;
    p.cwHits = (p.cwHits || 0) + 1; if (p.cwHits >= 3) { p.cwHits = 0; this.cwLight('up'); } // (2.112.0) every third of them lights her other keys (sim/combowork.js), whatever became of the Lift
    if (p.lift > was) this.emit('mender', { k: 'climb', n: p.lift, full: p.lift >= LIFT.most ? 1 : 0, x: r2(p.x), z: r2(p.z), pid: this.cur.pid });
  },
  liftStep() {
    const p = this.player; if (p.dead) { p.lift = 0; return; }
    if (this.liftAlways()) { if (p.lift !== LIFT.most) p.lift = LIFT.most; p.liftT = this.time + LIFT.secs; } else if (p.lift > 0 && p.liftT <= this.time) p.lift = 0;
    if (p.dive && p.dive.until <= this.time) p.dive = null;
  },
  /** Coming down in `slot`: all of it spent, and what that blow gains by it. Returns how many steps. */
  liftTake(slot, secs = 1.2) {
    const p = this.player, n = p.lift || 0; if (!this.liftAlways()) p.lift = 0;
    p.dive = n ? { slot, k: 1 + n * (LIFT.more + (this.mods.liftMore || 0)), until: this.time + secs } : null;
    if (n && p.sunwheel) p.sunwheel.until = Math.min(p.sunwheel.end, p.sunwheel.until + MPK.wheel.more);
    return n;
  },
  /** She is down: a wing over whoever is near, and the ground's answer. */
  landed(slot, x, z, n, dmg, r) {
    if (this.troveOn) this.troveToll(x, z, n); // (sim/mendertroves.js) on the old bell?
    const p = this.player, pid = this.cur.pid, pr = this.mods.pr;
    if (n) {
      p.updraftT = Math.max(p.updraftT || 0, pr && pr.dwUpdraft ? this.prK('dwUpdraft').lasts : 3); const to = [];
      for (const h of this.menderNear(x, z, LIFT.reach)) {
        const q = h.player, v = q.stats.maxHp * n * (LIFT.halo + (this.mods.liftHalo || 0)); if (q.dead) continue;
        if (!(q.halo > v)) { q.halo = v; q.haloMax = v; } q.haloUntil = Math.max(q.haloUntil || 0, this.time + LIFT.keep); to.push([r2(q.x), r2(q.z)]);
        if (pr && pr.dwWarm) { q.warm = this.prK('dwWarm').share; q.warmT = this.time + this.prK('dwWarm').lasts; }
      }
      this.emit('mender', { k: 'under', x: r2(x), z: r2(z), n, to, pid });
    }
    if (n >= LIFT.most && this.mods.landTwice) this.delayed.push({ t: 0.45, kind: 'mender', k: 'again', pid, slot, dmg: dmg * this.mods.landTwice, x: r2(x), z: r2(z), r });
    if (slot === 'w' && this.mods.job && !(p.form && p.form.id)) this.delayed.push({ t: 0.3, kind: 'mender', k: 'again', pid, slot, dmg: dmg * 0.5, x: r2(x), z: r2(z), r: 7 });
  },
  wheelStep(dt) {
    const p = this.player, H = p.sunwheel, S = MPK.wheel; if (p.dead || this.time > Math.min(H.until, H.end)) { p.sunwheel = null; if (!p.dead) this.emit('sig', { k: 'end', slot: H.slot, sig: 'sunwheel', x: p.x, z: p.z }); return; }
    if ((H.next -= dt) > 0) return; H.next += S.every;
    for (const e of this.sigRingFoes(p.x, p.z, S.r)) this.hitEnemy(e, H.dmg * S.share, { source: H.slot });
  },
  larksRise(slot, dmg, say) {
    const p = this.player, S = MPK.lark, foes = this.sigRingFoes(p.x, p.z, S.r), pid = this.cur.pid;
    for (const e of foes) { this.hitEnemy(e, dmg * S.first, { source: slot, heavy: true }); if (!e.dead && !fixed(e)) this.launch(e, S.air); }
    this.drawIn(p.x, p.z, GATHER.dawnwing.r, slot); // (2.106.0) her wings beat inward first (sim/gather.js)
    for (let i = 0; i < S.n; i++) this.delayed.push({ t: 0.26 + i * S.gap, kind: 'mender', k: 'lark', pid, slot, i, dmg: dmg * S.each });
    this.liftUp(null, LIFT.most); p.castLock = 0.26; say('cast', { r: S.r, n: foes.length, pts: foes.slice(0, 10).map((e) => [r2(e.x), r2(e.z)]) });
  },
  snatch(slot, x, z, a, dmg, say) {
    const p = this.player, S = MPK.snatch, reach = S.reach; let e = this.rkFoe(x, z, reach), h = null, best = e ? dist(e.x, e.z, x, z) - e.radius : 1e9;
    for (const q of this.menderNear(p.x, p.z, reach)) { if (q === this.cur) continue; const d = dist(q.player.x, q.player.z, x, z); if (d < best && d < 4) { best = d; h = q; e = null; } }
    const t = h ? h.player : e, b = t ? dAtan2(t.z - p.z, t.x - p.x) : a, near = t ? dist(t.x, t.z, p.x, p.z) : 0, ox = p.x, oz = p.z, end = this.clampToArena(p.x + dCos(b) * (t ? near + S.carry : 8), p.z + dSin(b) * (t ? near + S.carry : 8), p.radius);
    p.facing = b; p.moveTarget = null; p.castLock = 0; const dur = Math.max(0.16, dist(end.x, end.z, ox, oz) / 42);
    p.dash = { t: 0, dur, sx: ox, sz: oz, ex: end.x, ez: end.z, hit: new Set(), dmg: 0, refunded: true, slot, frost: 0, deflect: false, width: 0, empower: null };
    const n = this.liftTake(slot, dur + 0.4), r = S.r + n * LIFT.wide;
    if (h) { this.delayed.push({ t: dur + 0.02, kind: 'mender', k: 'landed', pid: this.cur.pid, slot, n, dmg: 0, r }); const q = h.player; q.halo = Math.max(q.halo || 0, q.stats.maxHp * S.halo); q.haloMax = q.halo; q.haloUntil = this.time + 6; q.moveTarget = null; q.x = q.px = end.x - dCos(b) * 0.9; q.z = q.pz = end.z - dSin(b) * 0.9; this.mendHero(h, 0.04); }
    else if (e) { this.hitEnemy(e, dmg * 0.6, { source: slot }); if (!e.dead && !fixed(e)) { this.stun(e, dur + 0.6); this.pullTo(e, end.x, end.z, 0.3, slot); } this.delayed.push({ t: dur + 0.06, kind: 'mender', k: 'drop', pid: this.cur.pid, slot, n, r, dmg: dmg * 0.8, id: fixed(e) ? null : e.id, x: end.x, z: end.z }); }
    say('cast', { tx: end.x, tz: end.z, id: e ? e.id : undefined, to: h ? h.pid : undefined });
  },

  // ================================================================ X and C (enlight.js castEnl, guardStep)
  menderEnl(def, x, z, a, dmg, at, linked) {
    const p = this.player, pid = this.cur.pid, s = p.spec;
    if (def.enl === 'heldbreath' || def.enl === 'cocoon' || def.enl === 'foldedwings') { this.emit('sig', { k: 'cast', slot: 'en1', sig: def.enl, x: p.x, z: p.z }); return true; }
    if (def.enl === 'leviathan' || def.enl === 'highnoon' || def.enl === 'redthread') {
      let t = at(def.range), r = def.radius;
      if (def.enl === 'redthread') { const L = this.job3Near(x, z, 9).filter((e) => dist(e.x, e.z, p.x, p.z) <= def.range + 3); const m = L.sort((u, v) => (v.def.boss ? 1 : 0) - (u.def.boss ? 1 : 0) || v.maxHp - u.maxHp || u.id - v.id)[0]; if (m) t = { x: m.x, z: m.z }; }
      if (s === 'whalesinger') { const W = this.whaleOf(); W.x = W.hx = t.x; W.z = W.hz = t.z; W.hold = this.time + WHALE.hold; W.under = 0; }
      const push = (d, k, again) => this.delayed.push({ t: d, kind: 'mender', k: 'fall', what: def.enl, pid, dmg: dmg * k, x: r2(t.x), z: r2(t.z), r, again });
      push(0.35, 1, false);
      if (linked) { this.job3Name({ whalesinger: 'It bounces', soulstitcher: 'All the others', dawnwing: 'A second noon' }[s], t.x, t.z, true); if (s === 'soulstitcher') for (const e of this.sewn()) this.delayed.push({ t: 0.5, kind: 'kitHit', id: e.id, dmg: dmg * 0.6, slot: 'en2' }); else push(0.85, 0.6, true); }
      this.emit('sig', { k: 'cast', slot: 'en2', sig: def.enl, x: p.x, z: p.z, tx: r2(t.x), tz: r2(t.z), r, secs: 0.35, linked });
      return true;
    }
    return false;
  },
  /** Each wave of X, and as it ends. */
  menderWave(end) {
    const p = this.player, s = p.spec;
    if (s === 'whalesinger' && !end) this.mendWorst(0.02, p.x, p.z, 8);
    if (!end) return; p.menderXAt = this.time;
    if (s === 'soulstitcher') for (const e of this.sewn()) if (!fixed(e)) this.pullTo(e, p.x, p.z, 1.6, 'en1');
    if (s === 'dawnwing') { this.liftUp(null, LIFT.most); for (const e of this.sigRingFoes(p.x, p.z, 5)) if (!fixed(e)) { const k = dAtan2(e.z - p.z, e.x - p.x); e.kx = dCos(k) * 13; e.kz = dSin(k) * 13; } }
  },
  menderLinked() { const p = this.player; return p.xGuardT > 0 || this.time - (p.menderXAt ?? -99) <= 4; },

  // ================================================================ the Job Advancement's own (jobs3.js)
  menderJobE(s, x0, z0) {
    const p = this.player, D = p.dash; if (!D) return;
    if (s === 'whalesinger') for (const e of this.enemies) if (live(e) && segDist(e.x, e.z, D.sx, D.sz, D.ex, D.ez) <= 1.8 + e.radius) this.menderMark(e, s, 8);
    if (s === 'soulstitcher') { const d = this.job3Dmg('q') * 0.6; for (const e of this.job3Near(D.ex, D.ez, 8).slice(0, 2)) this.delayed.push({ t: D.dur + 0.05, kind: 'kitHit', id: e.id, dmg: d, slot: 'q' }); }
    void x0; void z0;
  },
  /** Q on an enemy that bears the path's mark (once each press). */
  menderJobQ(s, e, dmg) {
    const p = this.player; if (!this.isMarked(e) || p.menderQSeq === this.castSeq) return; p.menderQSeq = this.castSeq;
    if (s === 'whalesinger') { for (const o of this.job3Near(e.x, e.z, 5, e)) if (!fixed(o)) this.pullTo(o, e.x, e.z, e.radius + o.radius + 0.2, 'q'); this.job3Name('Undertow', e.x, e.z); }
    else if (s === 'soulstitcher') { let n = 0; for (const o of this.job3Near(e.x, e.z, 6, e)) if (!this.isSewn(o) && n < 3) { this.sew(o); n++; } if (n) this.job3Name('Snag', e.x, e.z); }
    else if (s === 'dawnwing') { for (const o of this.job3Near(e.x, e.z, 4, e)) this.hitEnemy(o, dmg * 0.35, ECHO('q')); this.job3Name('Glare', e.x, e.z); }
  },
  /** The ultimate's finale (jobs3.js job3Cast) and the combo's end (job3Finish): true when they were ours. */
  menderFinale(x, z) {
    const p = this.player, s = p.spec, d = this.job3Dmg('r') * 0.3 * ((this.kit.r && this.kit.r.finaleMult) || 1), pid = this.cur.pid;
    if (s === 'whalesinger') for (let i = 0; i < 2; i++) this.delayed.push({ t: 0.6 + 0.35 * i, kind: 'mender', k: 'pod', i, pid, x: r2(x), z: r2(z), dmg: d });
    else if (s === 'soulstitcher') for (const e of this.sewn()) this.delayed.push({ t: 0.4, kind: 'kitHit', id: e.id, dmg: d * 1.33, slot: 'r' });
    else if (s === 'dawnwing') for (let i = 0; i < 6; i++) { const b = (i * Math.PI) / 3; this.delayed.push({ t: 0.5 + i * 0.09, kind: 'mender', k: 'spear', big: 1, pid, slot: 'r', dmg: d, x: r2(x + dCos(b) * 5), z: r2(z + dSin(b) * 5), r: 4 }); }
  },
  menderCombo(s) {
    const p = this.player, q = this.job3Dmg('q');
    if (s === 'whalesinger') { const W = this.whaleOf(); this.job3Blast(p.x, p.z, 6, q * 0.75, 'q'); this.job3Blast(W.x, W.z, 6, q * 0.75, 'q'); this.emit('sig', { k: 'again', slot: 'q', sig: 'whalesong', x: p.x, z: p.z, wx: r2(W.x), wz: r2(W.z), r: 6 }); }
    else if (s === 'soulstitcher') { const L = this.sewn(); for (const e of L) this.hitEnemy(e, q * 1.2, { source: 'q', job: true, chainEcho: true }); this.emit('mender', { k: 'seam', x: p.x, z: p.z, to: L.slice(0, 8).map((o) => [r2(o.x), r2(o.z)]), pid: this.cur.pid }); }
    else if (s === 'dawnwing') { this.liftUp(null, LIFT.most); this.job3Near(p.x, p.z, 8).slice(0, 12).forEach((e, i) => this.delayed.push({ t: 0.12 + i * 0.05, kind: 'mender', k: 'spear', pid: this.cur.pid, slot: 'q', dmg: q, x: r2(e.x), z: r2(e.z), r: 1.2 })); }
  },
};
