// (2.68.0) The R key (slot x), a skill of its own for every path. Ko Ko, 26 December 2026: "all the warriors should get a proper r skill, currently it is very boring and not fun to use. I noticed all the
// classes have same r skills while under the same class which is not good (archer is a little more okay as the base r skill is quite fun, however it should have variants between the archer subclasses,
// while being a fun additional mobility tool)". Each is pressed twice or more, and the second press is a choice of when or where:
//
//   Warrior        Faultline       a crack races off along the ground; press again and you ride it: out you burst where it has got to (left alone, it bursts at its end)
//   Berserker      Rampage         three leaps, each where you point, each harder and wider than the last; the third throws up everything under it
//   Bulwark        Shield Ride     onto the shield and away, steering: what you ram is thrown aside and half of every blow glances off; press again to kick it on ahead of you
//   Samurai        One Breath      a ring closes on you; press as it closes and the cut is twice as hard, twice as long, and Iai Slash is ready
//   Archers        the Tripline, and what its rope does for each when it is snapped back in the ground, wood or something heavy:
//     Sharpshooter   Zipline       along the rope, loosing an arrow at each of the three nearest on the way
//     Windrunner     Kite          round the arrow on the end of the rope, tripping what it sweeps, and off with a gust
//     Grovekeeper    Slingvine     over the arrow and away beyond it; what the vine tripped is hauled to the spirit that wakes there
//   Rogue          Pickpocket (the class's; the Corsair keeps it, with his loaded dice)
//     Assassin       Whirl of Blades  press again: behind the enemy you point at, and round once more
//     Shadowdancer   Curtain Call  she cuts through the enemy you point at, and every shadow of hers with her, from wherever it stands
//   Mage           the Fan (the class's; the Pyromancer keeps it, with her fires)
//     Frostbinder    Skate         away over her own ice, steering; press again and the whole track shatters
//     Ley Mage       Orrery        stars of ley circle her, striking what they touch; press again and they fall where she points
import { dAtan2, dCos, dSin, dHypot } from './dmath.js';

const dist = (ax, az, bx, bz) => dHypot(ax - bx, az - bz), r2 = (v) => Math.round(v * 100) / 100;
const gap = (a, b) => { const d = a - b; return dAtan2(dSin(d), dCos(d)); };
const segDist = (x, z, ax, az, bx, bz) => { const vx = bx - ax, vz = bz - az, L2 = vx * vx + vz * vz, t = L2 > 1e-6 ? Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / L2)) : 0; return dHypot(x - (ax + vx * t), z - (az + vz * t)); };
const heavy = (e) => !!(e.def.boss || e.def.heavy || e.def.dummy);

export const RKEY = {
  fault: { len: 13, speed: 17, width: 2.4, share: 0.6, r: 3.4, burst: 0.9, air: 0.7, ride: 38 },
  rampage: { reach: 7.5, dur: 0.27, wait: 2.2, r: [2.8, 3.4, 4.8], share: [0.4, 0.55, 1.15], air: 0.9 },
  shield: { secs: 2.3, speed: 21, turn: 4.2, /* (2.80.0) Ko Ko: "her r should slide her faster to cover a longer distance, even longer than the current whalesinger r" (that was 45 m; this was 17 m, and is 48) */ width: 1.5, share: 0.55, knock: 16, stun: 0.6, guard: 0.5, kick: 9, kickWidth: 2.6, kickShare: 0.95 },
  breath: { close: 0.55, early: 0.09, late: 0.13, end: 0.95, len: 6, share: 0.8, perfectLen: 11, perfect: 1.6, width: 2.2, wounds: 2 },
  zip: { shots: 3, reach: 14, share: 0.5 },
  kite: { secs: 0.5, turn: 2.7, min: 3.5, max: 7 },
  sling: { beyond: 6 },
  flick: { wait: 2.2, reach: 9, share: 0.6 },
  curtain: { reach: 10, beyond: 2.4, width: 1.8, share: 0.52, each: 0.22, most: 4 },
  ice: { secs: 1.5, speed: 12.5, turn: 3.6, width: 1.7, touch: 0.4, share: 1.7, stun: 0.5, step: 0.6 },
  whale: { secs: 2, speed: 13, turn: 3.2, width: 1.9 }, // (the Whalesinger's, sim/menderkit.js)
  orrery: { secs: 4, stars: 3, circle: 5, r: 3.1, spin: 4.4, touch: 0.95, every: 0.5, share: 0.2, reach: 12, fall: 0.26, fallR: 3.3, burst: 0.72 },
};

export const rkeyMethods = {
  /** (castSig1) the first press. */
  castRKey(kind, slot, def, x, z, a, dmg, range, say) {
    const p = this.player, S = RKEY[kind], t = this.time;
    if (p.rk) this.rkEnd();
    const open = (secs, o) => { p.rk = Object.assign({ k: kind, slot, dmg, at: t, until: t + secs }, o); p.sigRe = { slot, until: t + secs, rk: true }; };
    if (kind === 'fault') {
      open(S.len / S.speed, { x: p.x, z: p.z, a, hit: [] });
      say('cast', { dir: a, len: S.len, speed: S.speed });
    } else if (kind === 'rampage') {
      open(S.wait, { n: 0 });
      this.rkLeap(x, z); say('cast', { n: 1 });
    } else if (kind === 'shield' || kind === 'ice') {
      open(S.secs, {});
      p.ride = { k: kind, a, aim: null, hit: [], pts: [[r2(p.x), r2(p.z)]] };
      p.moveTarget = null; p.castLock = 0;
      say('cast', { dir: a, secs: S.secs });
    } else if (kind === 'breath') {
      open(S.end, { a });
      p.castLock = 0;
      say('cast', { secs: S.close, end: S.end });
    } else if (kind === 'curtain') this.rkCurtain(slot, x, z, a, dmg, say);
    else if (kind === 'orrery') {
      open(S.secs, { ang: a, n: p.inLey ? S.circle : S.stars, hit: {} });
      say('cast', { secs: S.secs, n: p.rk.n, r: S.r, spin: S.spin, dir: a });
    }
  },
  /** (castAbility0) a skill whose own kind is not a signature, but which opens a second press (Whirl of Blades). */
  rkOpen(slot, dmg) { const p = this.player, S = RKEY.flick; p.rk = { k: 'flick', slot, dmg, at: this.time, until: this.time + S.wait }; p.sigRe = { slot, until: this.time + S.wait, rk: true }; },
  rkEnd() { const p = this.player; p.rk = null; p.ride = null; if (p.sigRe && p.sigRe.rk) p.sigRe = null; },

  /** (sigRecast) pressed again. */
  rkAgain(slot, x, z) {
    const p = this.player, R = p.rk;
    if (!R || R.slot !== slot) { if (p.sigRe && p.sigRe.rk) p.sigRe = null; return false; }
    if (p.leap || p.dash) { R.next = { x, z }; return true; } // (pressed in the air: as soon as the feet are down)
    const S = RKEY[R.k], a = dist(x, z, p.x, p.z) > 0.05 ? dAtan2(z - p.z, x - p.x) : p.facing;
    if (R.k === 'fault') {
      if (R.riding) return true;
      const to = this.clampToArena(R.x, R.z, p.radius), L = dist(to.x, to.z, p.x, p.z);
      R.riding = true; R.until = this.time + 1; p.sigRe = null; p.facing = R.a; p.moveTarget = null;
      p.dash = { t: 0, dur: Math.max(0.06, L / S.ride), sx: p.x, sz: p.z, ex: to.x, ez: to.z, hit: new Set(), dmg: 0, refunded: true, slot, frost: 0, deflect: false, width: 0, empower: null };
      this.emit('sig', { k: 'ride', slot, sig: 'fault', x: p.x, z: p.z, tx: to.x, tz: to.z });
    } else if (R.k === 'rampage') this.rkLeap(x, z);
    else if (R.k === 'shield') this.rkKick(a);
    else if (R.k === 'ice') this.rkShatter();
    else if (R.k === 'whale') this.whaleOff();
    else if (R.k === 'breath') this.rkCut(a);
    else if (R.k === 'orrery') this.rkFall(x, z);
    else if (R.k === 'flick') {
      const e = this.rkFoe(x, z, S.reach);
      if (!e) { this.emit('noTarget', { slot, x: p.x, z: p.z }); return true; }
      const b = dAtan2(e.z - p.z, e.x - p.x), L = dist(e.x, e.z, p.x, p.z) + e.radius + p.radius + 0.4, to = this.clampToArena(p.x + dCos(b) * L, p.z + dSin(b) * L, p.radius);
      R.go = true; R.until = this.time + 1; p.sigRe = null; p.moveTarget = null; p.facing = b;
      p.dash = { t: 0, dur: 0.12, sx: p.x, sz: p.z, ex: to.x, ez: to.z, hit: new Set(), dmg: 0, refunded: true, slot, frost: 0, deflect: false, width: 0, empower: null, faceId: e.id };
      this.emit('sig', { k: 'go', slot, sig: 'flick', x: p.x, z: p.z, tx: to.x, tz: to.z, id: e.id });
    }
    return true;
  },
  /** The enemy nearest to where the player points, within `reach` of the hero. */
  rkFoe(x, z, reach) {
    const p = this.player; let t = null, best = 1e9;
    for (const e of this.enemies) { if (e.dead || e.state === 'spawn' || e.ally || dist(e.x, e.z, p.x, p.z) - e.radius > reach) continue; const d = dist(e.x, e.z, x, z) - e.radius; if (d < best) { best = d; t = e; } }
    return t;
  },

  /** Each step of a hero who has one going. */
  rkTick(dt) {
    const p = this.player, R = p.rk;
    if (!R) return;
    if (p.dead) { this.rkEnd(); return; }
    const S = RKEY[R.k];
    if (R.next && !p.leap && !p.dash) { const n = R.next; R.next = null; this.rkAgain(R.slot, n.x, n.z); if (p.rk !== R) return; }
    if (R.k === 'fault') {
      if (R.riding) { if (!p.dash) { this.rkBurst(p.x, p.z, R); this.rkEnd(); } return; }
      const go = S.speed * dt, nx = R.x + dCos(R.a) * go, nz = R.z + dSin(R.a) * go;
      for (const e of this.enemies) {
        if (e.dead || e.state === 'spawn' || R.hit.includes(e.id) || segDist(e.x, e.z, R.x, R.z, nx, nz) > S.width / 2 + e.radius) continue;
        R.hit.push(e.id); this.hitEnemy(e, R.dmg * S.share, { source: R.slot });
        if (!e.dead && !heavy(e)) this.stun(e, 0.5);
      }
      R.x = nx; R.z = nz;
      if (this.time >= R.until) { const at = this.clampToArena(R.x, R.z, 0.5); this.rkBurst(at.x, at.z, R); this.rkEnd(); }
      return;
    }
    if (R.k === 'flick' && R.go) { if (!p.dash) { this.rkWhirl(R); this.rkEnd(); } return; }
    if (R.k === 'orrery') this.rkStars(R, dt);
    if (this.time < R.until || p.leap || p.dash) return;
    if (R.k === 'shield') this.rkKick(p.ride ? p.ride.a : p.facing); // (its time up: kicked on ahead)
    else if (R.k === 'ice') this.rkShatter();
    else if (R.k === 'whale') this.whaleOff();
    else if (R.k === 'breath') this.rkCut(R.a, true);
    else if (R.k === 'orrery') { const e = this.rkFoe(p.x, p.z, S.reach); this.rkFall(e ? e.x : p.x, e ? e.z : p.z); }
    else this.rkEnd();
  },

  /** (sim/evolve.js Aftershock) the ground a Warrior's R struck last erupts again a moment later, for half. */
  rkAfter(slot, dmg, at) { if (this.evoOn(slot, 'aftershock')) this.delayed.push({ t: 0.6, kind: 'rkAfter', pid: this.cur.pid, slot, dmg: dmg * 0.5, at }); },
  rkAfterGo(d) {
    const A = d.at, foes = A.len ? this.sigLaneFoes(A.x, A.z, A.a, A.len, A.w) : this.sigRingFoes(A.x, A.z, A.r);
    for (const e of foes) { this.hitEnemy(e, d.dmg, { source: d.slot }); if (!e.dead && !heavy(e)) this.stun(e, 0.4); }
    this.emit('sig', { k: 'after', slot: d.slot, sig: 'fault', x: A.x, z: A.z, r: A.r, dir: A.a, len: A.len, width: A.w });
  },
  /** (leapLand) Rampage's third comes down: red ground, and its aftershock. */
  rkLanded(lp) { const p = this.player; if (!lp.last) return; const at = [[r2(p.x), r2(p.z)]]; this.pathGround(at, lp.radius, lp.last, lp.slot); this.rkAfter(lp.slot, lp.dmg, { x: at[0][0], z: at[0][1], r: lp.radius }); },
  // ---- Warrior: Faultline
  rkBurst(x, z, R) {
    const S = RKEY.fault, up = this.evoOn(R.slot, 'upheaval');
    let n = 0;
    for (const e of this.sigRingFoes(x, z, S.r)) { n++; this.hitEnemy(e, R.dmg * S.burst, { source: R.slot, heavy: true }); if (!e.dead && !heavy(e)) this.launch(e, S.air + (up ? 0.4 : 0)); }
    this.rkAfter(R.slot, R.dmg * S.burst, { x: r2(x), z: r2(z), r: S.r });
    this.emit('sig', { k: 'burst', slot: R.slot, sig: 'fault', x, z, radius: S.r, n, rode: !!R.riding });
  },
  // ---- Berserker: Rampage
  rkLeap(x, z) {
    const p = this.player, R = p.rk, S = RKEY.rampage, n = R.n, r = S.r[n], a = dist(x, z, p.x, p.z) > 0.05 ? dAtan2(z - p.z, x - p.x) : p.facing;
    const t = this.foeFor(x, z, 3.5, S.reach + r, S.reach + r, S.reach + r);
    let len = Math.min(dist(x, z, p.x, p.z), S.reach), dir = a;
    if (t) { const d = dist(t.x, t.z, p.x, p.z); if (d > 0.05) dir = dAtan2(t.z - p.z, t.x - p.x); len = Math.max(0, Math.min(S.reach, d - t.radius - p.radius - 0.5)); }
    const end = this.clampToArena(p.x + dCos(dir) * len, p.z + dSin(dir) * len, p.radius);
    p.facing = dir; p.moveTarget = null; p.castLock = 0;
    const tele = { id: this.nextId++, kind: 'circle', friendly: true, x: end.x, z: end.z, dir: 0, radius: r, t: 0, dur: S.dur, parryable: false };
    this.telegraphs.push(tele);
    p.leap = { t: 0, dur: S.dur, sx: p.x, sz: p.z, ex: end.x, ez: end.z, dmg: R.dmg * S.share[n], radius: r, stun: 0.35, launch: n === 2 ? S.air + (this.evoOn(R.slot, 'upheaval') ? 0.4 : 0) : 0, slot: R.slot, burn: 0, fx2: `rampage${n + 1}`, tele, weave: true };
    R.n = n + 1;
    this.emit('sig', { k: 'leap', slot: R.slot, sig: 'rampage', x: p.x, z: p.z, tx: end.x, tz: end.z, n: n + 1 });
    if (R.n >= 3) { p.leap.last = R.dmg; p.rk = null; if (p.sigRe && p.sigRe.rk) p.sigRe = null; } else { R.until = this.time + S.dur + S.wait; p.sigRe = { slot: R.slot, until: R.until, rk: true }; }
  },

  // ---- riding: the Bulwark's shield, the Frostbinder's ice
  /** (stepPlayer) where the ride has got to; true while there is one. */
  rideStep(dt) {
    const p = this.player, D = p.ride, R = p.rk;
    if (!D) return false;
    if (!R || p.dead || p.heldT > 0 || p.leap || (p.dash && p.dash.slot !== 'recoil')) { this.rkEnd(); return false; } // (2.80.0) a leap or a dash off it ends the ride (she stood in the air for good, on neither)
    const S = RKEY[D.k], to = p.moveTarget || D.aim;
    if (to && dist(to.x, to.z, p.x, p.z) > 0.8) { const g = gap(dAtan2(to.z - p.z, to.x - p.x), D.a), m = S.turn * dt; D.a += Math.max(-m, Math.min(m, g)); }
    const ox = p.x, oz = p.z, at = this.clampToArena(p.x + dCos(D.a) * S.speed * dt, p.z + dSin(D.a) * S.speed * dt, p.radius);
    p.x = at.x; p.z = at.z; p.facing = D.a; this.pushOut(p, p.radius);
    const [lx, lz] = D.pts[D.pts.length - 1];
    if (D.k === 'ice' && dist(p.x, p.z, lx, lz) >= RKEY.ice.step && D.pts.length < 40) D.pts.push([r2(p.x), r2(p.z)]);
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn' || D.hit.includes(e.id) || segDist(e.x, e.z, ox, oz, p.x, p.z) > S.width + e.radius) continue;
      D.hit.push(e.id);
      if (D.k === 'whale') { this.whaleRam(e); continue; }
      if (D.k === 'ice') { this.hitEnemy(e, R.dmg * S.touch, { source: R.slot }); if (!e.dead) this.addFrost(e, 1); continue; }
      this.hitEnemy(e, R.dmg * S.share, { source: R.slot, heavy: true });
      this.addReckoning(e.def.boss ? 2 : 1);
      if (!e.dead && !heavy(e)) { const side = (e.x - p.x) * -dSin(D.a) + (e.z - p.z) * dCos(D.a) >= 0 ? 1 : -1, k = D.a + side * 0.9; e.kx = dCos(k) * S.knock; e.kz = dSin(k) * S.knock; this.stun(e, S.stun); }
      this.emit('sig', { k: 'ram', slot: R.slot, sig: 'shield', x: e.x, z: e.z, id: e.id });
      if (heavy(e)) { this.rkKick(D.a); return true; } // (something too heavy to ram: the shield goes into it, and she stops)
    }
    return true;
  },
  rkKick(a) {
    const p = this.player, R = p.rk, S = RKEY.shield;
    let n = 0;
    p.facing = a;
    for (const e of this.sigLaneFoes(p.x, p.z, a, S.kick, S.kickWidth)) { n += e.def.boss ? 2 : 1; this.hitEnemy(e, R.dmg * S.kickShare, { source: R.slot, heavy: true }); if (!e.dead && !heavy(e)) { if (this.evoOn(R.slot, 'upheaval')) this.launch(e, 0.8); else this.stun(e, S.stun); } }
    if (n) this.addReckoning(n);
    const ex = r2(p.x + dCos(a) * S.kick), ez = r2(p.z + dSin(a) * S.kick);
    this.pathGround([[r2(p.x), r2(p.z)], [ex, ez]], S.kickWidth / 2 + 0.4, R.dmg, R.slot);
    this.rkAfter(R.slot, R.dmg * S.kickShare, { x: r2(p.x), z: r2(p.z), a, len: S.kick, w: S.kickWidth });
    this.emit('sig', { k: 'kick', slot: R.slot, sig: 'shield', x: p.x, z: p.z, dir: a, len: S.kick, width: S.kickWidth, n });
    p.castLock = 0.14; this.rkEnd();
  },
  rkShatter() {
    const p = this.player, R = p.rk, S = RKEY.ice, D = p.ride;
    const pts = D ? D.pts.concat([[r2(p.x), r2(p.z)]]) : [[r2(p.x), r2(p.z)]];
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn') continue;
      let on = false;
      for (let i = 1; i < pts.length && !on; i++) on = segDist(e.x, e.z, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]) <= S.width + e.radius;
      if (!on) continue;
      this.hitEnemy(e, R.dmg * S.share, { source: R.slot, heavy: true });
      if (!e.dead) { this.addFrost(e, 2); if (!heavy(e)) this.stun(e, S.stun); }
    }
    this.emit('sig', { k: 'shatter', slot: R.slot, sig: 'ice', x: p.x, z: p.z, pts });
    this.rkEnd();
  },

  // ---- Samurai: One Breath
  rkCut(a, late = false) {
    const p = this.player, R = p.rk, S = RKEY.breath, t = this.time - R.at - (this.remote && this.remote() ? Math.min(0.25, this.cur.lag || 0) : 0); // (what the player saw when he pressed)
    const good = !late && t >= S.close - S.early && t <= S.close + S.late, len = good ? S.perfectLen : S.len;
    const ox = p.x, oz = p.z, foes = this.sigLaneFoes(ox, oz, a, len, S.width);
    for (const e of foes) { this.hitEnemy(e, R.dmg * (good ? S.perfect : S.share), { source: R.slot, heavy: good || undefined, forceCrit: good || undefined }); if (good && !e.dead) this.openWounds(e, S.wounds); }
    p.facing = a; p.moveTarget = null;
    if (good || !late) { const to = this.clampToArena(ox + dCos(a) * len, oz + dSin(a) * len, p.radius); p.dash = { t: 0, dur: good ? 0.12 : 0.16, sx: ox, sz: oz, ex: to.x, ez: to.z, hit: new Set(), dmg: 0, refunded: true, slot: R.slot, frost: 0, deflect: false, width: 0, empower: null }; }
    if (good) this.sigIai();
    if (good && this.evoOn(R.slot, 'upheaval')) for (const e of foes) if (!e.dead && !heavy(e)) this.launch(e, 0.8);
    if (good) this.rkAfter(R.slot, R.dmg * S.perfect, { x: r2(ox), z: r2(oz), a, len, w: S.width });
    this.emit('sig', { k: good ? 'perfect' : 'cut', slot: R.slot, sig: 'breath', x: ox, z: oz, dir: a, len, width: S.width, n: foes.length, late: late || undefined });
    this.rkEnd();
  },

  // ---- Assassin: Whirl of Blades, again
  rkWhirl(R) {
    const p = this.player, def = this.kit[R.slot], r = (def && def.radius) || 4.4;
    this.novaHit(R.slot, def, R.dmg * RKEY.flick.share, r, true, true);
    this.emit('cast', { slot: R.slot, fx: 'nova', x: p.x, z: p.z, radius: r });
  },
  // ---- Shadowdancer: Curtain Call
  rkCurtain(slot, x, z, a, dmg, say) {
    const p = this.player, S = RKEY.curtain, pid = this.cur.pid, t = this.rkFoe(x, z, S.reach);
    const tx = t ? t.x : p.x + dCos(a) * Math.min(S.reach, dist(x, z, p.x, p.z)), tz = t ? t.z : p.z + dSin(a) * Math.min(S.reach, dist(x, z, p.x, p.z)), pad = t ? t.radius : 0;
    const lines = [], through = (ox, oz, share) => {
      const b = dist(tx, tz, ox, oz) > 0.05 ? dAtan2(tz - oz, tx - ox) : a, L = dist(tx, tz, ox, oz) + pad + S.beyond;
      for (const e of this.sigLaneFoes(ox, oz, b, L, S.width)) this.hitEnemy(e, dmg * share, { source: slot });
      const to = this.clampToArena(ox + dCos(b) * L, oz + dSin(b) * L, p.radius); lines.push([r2(ox), r2(oz), r2(to.x), r2(to.z)]); return { to, b };
    };
    const mine = (this.shadows || []).filter((s) => s.pid === pid).slice(0, S.most), ox = p.x, oz = p.z, me = through(ox, oz, S.share);
    for (const s of mine) { const g = through(s.x, s.z, S.each); s.x = g.to.x; s.z = g.to.z; s.facing = g.b + Math.PI; }
    this.addShadow('curtain', ox, oz, me.b); // (and one stays where she set out from, as her Pickpocket's did)
    p.facing = me.b; p.moveTarget = null; p.castLock = 0;
    p.dash = { t: 0, dur: 0.16, sx: ox, sz: oz, ex: me.to.x, ez: me.to.z, hit: new Set(), dmg: 0, refunded: true, slot, frost: 0, deflect: false, width: 0, empower: null, faceId: t ? t.id : null };
    say('cast', { lines, tx, tz, n: mine.length });
  },
  // ---- Ley Mage: Orrery
  rkStars(R, dt) {
    const p = this.player, S = RKEY.orrery;
    R.ang += S.spin * dt;
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn' || this.time - (R.hit[e.id] ?? -9) < S.every || dist(e.x, e.z, p.x, p.z) > S.r + S.touch + e.radius) continue;
      for (let i = 0; i < R.n; i++) { const b = R.ang + (i * Math.PI * 2) / R.n; if (dist(e.x, e.z, p.x + dCos(b) * S.r, p.z + dSin(b) * S.r) > S.touch + e.radius) continue; R.hit[e.id] = this.time; this.hitEnemy(e, R.dmg * S.share, { source: R.slot }); break; }
    }
  },
  rkFall(x, z) {
    const p = this.player, R = p.rk, S = RKEY.orrery, a = dAtan2(z - p.z, x - p.x), L = Math.min(S.reach, dist(x, z, p.x, p.z)), at = this.clampToArena(p.x + dCos(a) * L, p.z + dSin(a) * L, 0.5);
    this.delayed.push({ t: S.fall, kind: 'rkStar', pid: this.cur.pid, x: at.x, z: at.z, dmg: R.dmg * S.burst * R.n, n: R.n, slot: R.slot, circle: !!p.inLey });
    this.emit('sig', { k: 'fall', slot: R.slot, sig: 'orrery', x: p.x, z: p.z, tx: at.x, tz: at.z, n: R.n, secs: S.fall, r: S.fallR, ang: r2(R.ang) });
    this.rkEnd();
  },
  /** (delayed) the stars come down. */
  rkStarFall(d) {
    const p = this.player, foes = this.sigRingFoes(d.x, d.z, RKEY.orrery.fallR);
    for (const e of foes) this.hitEnemy(e, d.dmg, { source: d.slot, heavy: true });
    if (foes.length && p.spec === 'leymage') p.reso = Math.min(this.mods.leyMax || 5, (p.reso || 0) + 1);
    this.emit('sig', { k: 'land', slot: d.slot, sig: 'orrery', x: d.x, z: d.z, r: RKEY.orrery.fallR, n: d.n });
  },

  // ---- the Archers, on the end of the rope (sim/archerkit.js triplineRecast)
  /** The arrow is in the ground, wood, stone or something heavy: what this path does instead of the plain pull. True when it did. */
  rkRope(S, slot, e, x, z) {
    const p = this.player, pid = this.cur.pid, d = dist(S.x, S.z, p.x, p.z);
    if (p.form || this.kit[slot].rope !== p.spec) return false;
    if (p.spec === 'windrunner' && d > 1) {
      const K = RKEY.kite, a0 = dAtan2(p.z - S.z, p.x - S.x), side = (x - p.x) * -dSin(a0) + (z - p.z) * dCos(a0) >= 0 ? 1 : -1;
      p.kite = { x: S.x, z: S.z, r: Math.max(K.min, Math.min(K.max, d)), r0: d, a: a0, side, t: 0, slot, dmg: S.dmg };
      p.moveTarget = null; S.until = this.time + K.secs + 0.05; S.zip = true;
      if (e) this.hitEnemy(e, S.dmg, { source: slot });
      this.emit('sig', { k: 'kite', slot, sig: 'tripline', x: p.x, z: p.z, tx: S.x, tz: S.z, side, r: p.kite.r });
      return true;
    }
    if (p.spec === 'grovekeeper') {
      const a = dAtan2(S.z - p.z, S.x - p.x), end = this.clampToArena(S.x + dCos(a) * RKEY.sling.beyond, S.z + dSin(a) * RKEY.sling.beyond, p.radius), L = dist(end.x, end.z, p.x, p.z);
      p.dash = { t: 0, dur: Math.max(0.12, L / 30), sx: p.x, sz: p.z, ex: end.x, ez: end.z, hit: new Set(), dmg: 0, refunded: true, slot, frost: 0, deflect: false, width: 0, empower: null };
      p.moveTarget = null; S.until = this.time + p.dash.dur + 0.05; S.zip = true;
      if (e) this.hitEnemy(e, S.dmg, { source: slot });
      let n = 0;
      for (const id of S.trip) { const o = this.enemyById(id); if (!o || o.dead || o === e || heavy(o)) continue; n++; this.stun(o, 0.9); o.kx = o.kz = 0; (this.sigPulled = this.sigPulled || []).push({ id: o.id, pid, slot, tx: S.x, tz: S.z, stop: 1.1 }); }
      this.placeTurret(S.x, S.z); this.emit('cast', { slot, fx: 'turret', x: S.x, z: S.z, noMove: true });
      this.emit('sig', { k: 'pull', slot, sig: 'tripline', x: p.x, z: p.z, tx: end.x, tz: end.z, zip: true, vine: n });
      return true;
    }
    return false;
  },
  /** (stepPlayer) round the arrow on the end of the rope; true while she is. */
  kiteStep(dt) {
    const p = this.player, F = p.kite, K = RKEY.kite;
    if (!F) return false;
    if (p.dead || p.heldT > 0) { p.kite = null; return false; }
    F.t += dt;
    const k = Math.min(1, F.t / K.secs), a = F.a + F.side * K.turn * k, r = F.r0 + (F.r - F.r0) * Math.min(1, k * 2), at = this.clampToArena(F.x + dCos(a) * r, F.z + dSin(a) * r, p.radius);
    p.facing = a + (F.side * Math.PI) / 2; p.x = at.x; p.z = at.z;
    if (k >= 1) { p.kite = null; this.pushOut(p, p.radius); this.pathGust({ slot: F.slot, dmg: F.dmg }); }
    return true;
  },
  /** Zipline: as she goes, an arrow at each of the nearest (a Wyrmmark on what it strikes). */
  rkZip(slot, dmg) {
    const p = this.player, Z = RKEY.zip, pid = this.cur.pid, dur = p.dash ? p.dash.dur : 0.1, mx = p.dash ? (p.dash.sx + p.dash.ex) / 2 : p.x, mz = p.dash ? (p.dash.sz + p.dash.ez) / 2 : p.z;
    const foes = this.enemies.filter((e) => !e.dead && e.state !== 'spawn' && !e.ally && dist(e.x, e.z, mx, mz) - e.radius <= Z.reach).sort((a, b) => dist(a.x, a.z, mx, mz) - dist(b.x, b.z, mx, mz) || a.id - b.id);
    if (!foes.length) return;
    const shots = [];
    for (let i = 0; i < Z.shots; i++) { const e = foes[i % foes.length]; shots.push([r2(mx), r2(mz), r2(e.x), r2(e.z)]); this.delayed.push({ t: 0.04 + (dur * i) / Z.shots, kind: 'pathShot', pid, id: e.id, slot, dmg: dmg * Z.share, mark: true }); }
    this.emit('path', { k: 'split', spec: 'sharpshooter', x: mx, z: mz, shots });
  },
};
