// (2.88.0) The Pyromancer, a whole new kit. Ko Ko, 29 December 2026: "everything about the pyromancer is really bad compared to the best of the other classes, i think the entire kit needs a rehaul", and
// "maybe with this in mind i will be the taster and you can be the chef". Made for somebody who does not enjoy mages: nothing is poked from far away, nothing is waited for, and every key does one big thing you can see.
//
//   One idea: a FIRE WHIRL that you steer, and everything else you throw into it makes it bigger.
//   Q  Firebrand      a ball of fire; two that come round from either side; and a comet, through everything on its way
//   W  Fire Whirl     a whirlwind of fire that goes where you point and drags them in. Each skill that strikes inside it makes it a size bigger. Again: it bursts
//   E  Flamestep      through the whirl, it is back at once
//   R  Fire Torrent   fire out of both hands for as long as it lasts, wherever you point, while you walk. Again: it all goes at once, and throws you back
//   A  Volcano        out of the ground, under them. It throws lava at whoever is near. Again: it blows its top
//   S  Combustion     a snap of the fingers: everything burning goes up where it stands
//   D  Blast Jump     the ground goes off under you: they fly out, you fly where you point
//   F  Backdraft      it breathes in (every fire of yours, and everybody near), and out
//   Z  Rolling Sun    a sun that rolls over them, takes them along, and grows with each
//   X  Living Flame   four seconds of being fire: whoever you run through goes up when it leaves you
import { dAtan2, dCos, dSin, dHypot } from './dmath.js';
import { unliftable } from './juggle.js';
const dist = (ax, az, bx, bz) => dHypot(ax - bx, az - bz), r2 = (v) => Math.round(v * 100) / 100, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2;
export const EMBERS = {
  brand: { reach: 14, speed: 34, r: 3, side: 0.55, sideR: 2.6, len: 18, width: 3.4, fast: 40, end: 4.8, on: 0.35, spark: 0.4, hop: 9 },
  whirl: { reach: 13, secs: 6, more: 0.8, speed: 9, r: 2.7, grow: 0.75, most: 3, every: 0.3, bite: 0.045, up: 0.012, seek: 5, pull: 7, burst: [0.5, 0.75, 1.05, 1.45], wide: 1.5, air: 1, stun: 0.35 },
  torrent: { secs: 2.2, len: 9.5, arc: 0.85, every: 0.11, share: 0.052, turn: 9, blast: 0.62, blastLen: 7.5, blastArc: 1.7, back: 6.5, fly: 0.24, knock: 9 },
  volcano: { reach: 13, r: 4.4, rise: 0.32, air: 1, secs: 8, every: 0.5, first: 0.6, seek: 12, bomb: 0.075, bombR: 2.6, fall: 0.5, top: 0.3, topR: 6.6, topAir: 1.2, again: 4 },
  snap: { reach: 18, r: 3.2, splash: 0.35, heat: 0.6, full: 50 },
  jump: { reach: 10, least: 3, r: 4.6, off: 0.62, air: 0.9, secs: 0.42, land: 0.5, landR: 3.8 },
  draft: { pull: 9 },
  sun: { grow: 0.16, most: 8, wide: 0.22, harder: 0.09 },
  living: { secs: 4, speed: 0.4, r: 1.7, touch: 0.16, again: 0.7, up: 0.9, upR: 3.2 },
};
/** How far the heat of an enemy goes: 0 not burning, 1 at 50 burns or more. */
const heatOf = (e) => (e.burnT > 0 ? Math.min(1, (e.burnStacks || 0) / EMBERS.snap.full) : 0);
export const LASHES = {
  names: { type: 'chain', names: ['Firebrand', 'Both Hands', 'Comet'], says: ['a ball of fire that bursts on the enemy nearest your cursor', 'two more, one from each side, that meet there', 'a comet 18 m long, through everything on its way, that bursts at the end of it'] },
  steps: [{ mult: 0.5 }, { mult: 0.56, cross: true }, { mult: 1.58, comet: true, heavy: true, range: EMBERS.brand.len }],
};
export const emberworkMethods = {
  // ---- Q: Firebrand
  /** (forms.js 'chain') Any press of her Q. True: done. */
  lashStep(slot, def, dmg, burn, cx, cz) {
    const p = this.player, S = EMBERS.brand; if (slot !== 'q' || !def.brand) return false; const c = { x: cx, z: cz };
    const near = this.enemies.filter((e) => !e.dead && e.state !== 'spawn' && !e.ally && dist(e.x, e.z, p.x, p.z) - e.radius <= (def.comet ? S.len : S.reach)).sort((u, v) => dist(u.x, u.z, c.x, c.z) - u.radius - (dist(v.x, v.z, c.x, c.z) - v.radius)), t = near[0];
    if (!t) { this.emit('noTarget', { slot, x: p.x, z: p.z }); p.cd[slot] = 0; return true; }
    const a = dAtan2(t.z - p.z, t.x - p.x), heat = 1 + (def.perStack || 0) * Math.min(t.burnT > 0 ? t.burnStacks || 0 : 0, 60), d = dist(t.x, t.z, p.x, p.z), pid = this.cur.pid; p.facing = a; p.castLock = def.comet ? 0.16 : 0.1;
    if (def.comet) {
      const L = this.sigLaneFoes(p.x, p.z, a, S.len, S.width), end = this.clampToArena(p.x + dCos(a) * S.len, p.z + dSin(a) * S.len, 0.5), len = dist(end.x, end.z, p.x, p.z);
      for (const e of L) this.delayed.push({ t: 0.08 + dist(e.x, e.z, p.x, p.z) / S.fast, kind: 'chainHit', pid, id: e.id, dmg: dmg * heat, slot, burn });
      this.delayed.push({ t: 0.08 + len / S.fast, kind: 'ember', k: 'burst', pid, slot, x: r2(end.x), z: r2(end.z), r: S.end, dmg: dmg * S.on, skip: L.map((e) => e.id) });
      this.emit('cast', { slot, fx: 'comet', x: p.x, z: p.z, dir: a, ex: r2(end.x), ez: r2(end.z), secs: len / S.fast, width: S.width, radius: S.end, range: S.len }); return true;
    }
    const T = 0.05 + d / S.speed, n = def.cross ? 2 : 1, r = def.cross ? S.sideR : S.r;
    for (let i = 0; i < n; i++) this.delayed.push({ t: T + i * 0.05, kind: 'ember', k: 'ball', pid, slot, id: t.id, x: r2(t.x), z: r2(t.z), r, dmg: (dmg * heat) / n, burn, last: i === n - 1 });
    // (Chainfire, and whatever else makes her Q leap on) sparks of it, at others
    const more = this.mods.qBounces || 0, sparks = []; for (const e of near.filter((o) => o !== t && dist(o.x, o.z, t.x, t.z) <= S.hop).slice(0, more)) { sparks.push([r2(e.x), r2(e.z)]); this.delayed.push({ t: T + 0.12, kind: 'chainHit', pid, id: e.id, dmg: dmg * S.spark, slot, burn }); }
    this.emit('cast', { slot, fx: def.cross ? 'crossfire' : 'brand', x: p.x, z: p.z, dir: a, ex: r2(t.x), ez: r2(t.z), id: t.id, secs: T, radius: r, sparks, range: S.reach }); return true;
  },
  /** One ball of it bursts: on the one it was thrown at wherever that has gone, and on whoever is beside it. */
  emberBall(d) {
    const e0 = this.enemyById(d.id), at = e0 && !e0.dead ? e0 : d; let n = 0;
    for (const e of this.sigRingFoes(at.x, at.z, d.r)) { n++; this.hitEnemy(e, d.dmg, { source: d.slot, heavy: false }); if (!e.dead && d.burn) this.addBurn(e, d.burn); }
    this.emit('sig', { k: 'ball', slot: d.slot, sig: 'ember', x: r2(at.x), z: r2(at.z), radius: d.r, n });
  },
  // ---- W: Fire Whirl (a projectile of hers, so that a friend online sees it)
  whirlOf(pid = this.cur.pid) { return this.projectiles.find((q) => q.sig === 'whirl' && !q.dead && q.pid === pid) || null; },
  castWhirl(slot, x, z, a, dmg, say) {
    const p = this.player, S = EMBERS.whirl, was = this.whirlOf(); if (was) this.whirlBurst(was); p.facing = a; p.castLock = 0.12;
    const at = this.clampToArena(p.x + dCos(a) * 1.8, p.z + dSin(a) * 1.8, 0.6), pr = this.sigShot({ sig: 'whirl', fx: 'whirl', slot, dmg, x: at.x, z: at.z, px: at.x, pz: at.z, n: 0, radius: S.r, life: S.secs + S.more * S.most + 3, until: this.time + S.secs, next: this.time + 0.15 });
    p.whirl = { slot, id: pr.id, aim: { x: r2(x), z: r2(z), at: this.time }, seq: this.castSeq }; p.sigRe = { slot, until: pr.until, whirl: true }; say('cast', { dir: a, tx: r2(at.x), tz: r2(at.z), radius: S.r });
  },
  /** (signature.js, each step) it goes where she points (or for whoever is near that), and what it reaches goes with it. */
  whirlStep(pr, dt) {
    const S = EMBERS.whirl, own = this.heroByPid(pr.pid), p = own && own.player; if (!p || p.dead) { pr.dead = true; return; } if (this.time >= pr.until) return this.whirlBurst(pr);
    const W = p.whirl, lost = !(W && W.aim && this.time - (W.aim.at ?? 0) < 0.6), aim = W && W.aim && !lost ? W.aim : { x: pr.x, z: pr.z }; let tx = aim.x, tz = aim.z, best = lost ? 12 : S.seek; /* (nobody pointing: it finds its own way) */ for (const e of this.enemies) { if (e.dead || e.state === 'spawn' || e.ally || e.dormant || e.asleep) continue; const d = dist(e.x, e.z, aim.x, aim.z) - e.radius; if (d < best) { best = d; tx = e.x; tz = e.z; } }
    const d = dist(tx, tz, pr.x, pr.z), had = this.sigRingFoes(pr.x, pr.z, pr.radius); if (d > 0.25) { const a = dAtan2(tz - pr.z, tx - pr.x), go = Math.min(d, S.speed * Math.min(1, 0.35 + d / 3) * dt), at = this.clampToArena(pr.x + dCos(a) * go, pr.z + dSin(a) * go, 0.6), mx = at.x - pr.x, mz = at.z - pr.z; pr.x = at.x; pr.z = at.z; for (const e of had) if (!unliftable(e)) { const q = this.clampToArena(e.x + mx, e.z + mz, e.radius); e.x = q.x; e.z = q.z; } }
    const bite = this.time >= pr.next; if (bite) pr.next = this.time + S.every;
    for (const e of this.sigRingFoes(pr.x, pr.z, pr.radius)) {
      if (bite) { this.hitEnemy(e, pr.dmg * (S.bite + S.up * pr.n), { source: pr.slot, sigPet: true, whirl: true }); if (e.dead) continue; }
      if (unliftable(e)) continue; const g = dist(e.x, e.z, pr.x, pr.z); if (g < 0.5) continue; // round it, and in
      const u = dAtan2(e.z - pr.z, e.x - pr.x) + (4.2 / Math.max(1, g)) * dt, to = Math.max(0.5 + (e.id % 4) * 0.35, g - S.pull * dt), q = this.clampToArena(pr.x + dCos(u) * to, pr.z + dSin(u) * to, e.radius); e.x = q.x; e.z = q.z; e.kx = e.kz = 0; if (bite) this.stun(e, S.stun);
    }
  },
  /** (hitEnemy, after a blow of hers) One of her other skills struck something inside the whirl: a size bigger, once a press. */
  whirlFeed(e, src, k = 1) {
    const p = this.player, W = p.whirl, S = EMBERS.whirl; if (!W || src === W.slot || src === 'basic' || src === 'burn' || W.seq === this.castSeq) return; const pr = this.whirlOf(); if (!pr) { p.whirl = null; return; }
    if (pr.n >= S.most || (e && dist(e.x, e.z, pr.x, pr.z) > pr.radius + e.radius + 0.8)) return; W.seq = this.castSeq; this.whirlGrow(pr, k);
  },
  whirlGrow(pr, k = 1) {
    const S = EMBERS.whirl, p = this.player, was = pr.n; pr.n = Math.min(S.most, pr.n + k); if (pr.n === was) return; pr.radius = r2(S.r + S.grow * pr.n); pr.until += S.more * (pr.n - was); if (p.sigRe && p.sigRe.whirl) p.sigRe.until = pr.until;
    this.emit('sig', { k: 'grow', slot: pr.slot, sig: 'whirl', x: r2(pr.x), z: r2(pr.z), radius: pr.radius, n: pr.n, id: pr.id });
  },
  whirlBurst(pr) {
    const S = EMBERS.whirl, r = pr.radius + S.wide, own = this.heroByPid(pr.pid), p = own && own.player; pr.dead = true; let n = 0; if (p) { p.whirl = null; if (p.sigRe && p.sigRe.whirl) p.sigRe = null; }
    for (const e of this.sigRingFoes(pr.x, pr.z, r)) { n++; this.hitEnemy(e, pr.dmg * S.burst[pr.n], { source: pr.slot, heavy: true }); if (e.dead) continue; this.addBurn(e, 1 + pr.n); this.launch(e, S.air); }
    this.emit('sig', { k: 'burst', slot: pr.slot, sig: 'whirl', x: r2(pr.x), z: r2(pr.z), radius: r, n: pr.n, hits: n }); return true;
  },
  /** (forms.js 'blinkTo') Her Flamestep, done: out of one place and into another, and through the whirl it is back at once. */
  flamestepped(slot, fx, fz, tx, tz) {
    const p = this.player, W = p.whirl, pr = W && this.whirlOf(); if (!pr || W.stepped === pr.n) return; const L = dist(fx, fz, tx, tz) || 1, u = clamp(((pr.x - fx) * (tx - fx) + (pr.z - fz) * (tz - fz)) / (L * L), 0, 1); if (dist(fx + (tx - fx) * u, fz + (tz - fz) * u, pr.x, pr.z) > pr.radius + 0.6) return;
    if (W.seq !== this.castSeq) { W.seq = this.castSeq; this.whirlGrow(pr); } W.stepped = pr.n; this.delayed.push({ t: 0.02, kind: 'ember', k: 'step', pid: this.cur.pid, slot, x: r2(pr.x), z: r2(pr.z) });
  },
  // ---- R: Fire Torrent
  castTorrent(slot, x, z, a, dmg, say) { const p = this.player, S = EMBERS.torrent, secs = S.secs + (this.evoOn(slot, 'wildfire') ? 0.8 : 0); p.facing = a; p.castLock = 0; p.torrent = { slot, dmg, a: r2(a), aim: { x: r2(x), z: r2(z), at: this.time }, until: this.time + secs, next: this.time + 0.05 }; p.sigRe = { slot, until: p.torrent.until, torrent: true }; say('cast', { dir: a, len: S.len, secs }); },
  torrentStep(dt) {
    const p = this.player, T = p.torrent, S = EMBERS.torrent; if (p.dead) { p.torrent = null; return; } if (this.time >= T.until) { this.torrentBlast(null); return; }
    const lost = this.time - T.aim.at > 0.6, ox = lost ? p.x : T.aim.x, oz = lost ? p.z : T.aim.z; let ax = T.aim.x, az = T.aim.z, best = lost ? S.len : 3; for (const e of this.enemies) { if (e.dead || e.state === 'spawn' || e.ally) continue; const d = dist(e.x, e.z, ox, oz) - e.radius; if (d < best) { best = d; ax = e.x; az = e.z; } }
    if (dist(ax, az, p.x, p.z) > 0.4) { let d = dAtan2(az - p.z, ax - p.x) - T.a; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; T.a += clamp(d, -S.turn * dt, S.turn * dt); } if (!(p.castLock > 0) && !p.dash && !p.leap) p.facing = T.a;
    if (this.time < T.next) return; T.next += S.every; for (const e of this.emberCone(p.x, p.z, T.a, S.len, S.arc)) this.hitEnemy(e, T.dmg * S.share, { source: T.slot, sigPet: true });
  },
  emberCone(x, z, a, len, arc) { return this.enemies.filter((e) => { if (e.dead || e.state === 'spawn' || e.ally) return false; const d = dist(e.x, e.z, x, z); if (d > len + e.radius) return false; if (d < e.radius + 0.9) return true; let u = dAtan2(e.z - z, e.x - x) - a; while (u > Math.PI) u -= TAU; while (u < -Math.PI) u += TAU; return Math.abs(u) <= arc / 2 + e.radius / Math.max(1, d); }); },
  /** The rest of it at once. Pressed for (an aim given): it throws her back, out of their reach. */
  torrentBlast(at) {
    const p = this.player, T = p.torrent, S = EMBERS.torrent; if (!T) return false; p.torrent = null; if (p.sigRe && p.sigRe.torrent) p.sigRe = null; if (p.dead) return false; const a = at && dist(at.x, at.z, p.x, p.z) > 0.3 ? dAtan2(at.z - p.z, at.x - p.x) : T.a, left = Math.max(0, Math.floor((T.until - this.time) / S.every)), k = S.blast + left * S.share * 0.8; let n = 0; const twice = this.evoOn(T.slot, 'firestorm');
    for (const e of this.emberCone(p.x, p.z, a, S.blastLen, twice ? TAU : S.blastArc)) { n++; this.hitEnemy(e, T.dmg * k, { source: T.slot, heavy: true }); if (e.dead) continue; this.addBurn(e, 2); if (!unliftable(e)) { const u = dAtan2(e.z - p.z, e.x - p.x); e.kx = dCos(u) * S.knock; e.kz = dSin(u) * S.knock; this.stun(e, 0.4); } }
    p.facing = a; let to = null; if (at && !p.dash && !p.leap) { to = this.clampToArena(p.x - dCos(a) * S.back, p.z - dSin(a) * S.back, p.radius); p.moveTarget = null; p.castLock = 0; p.hideT = Math.max(p.hideT || 0, S.fly + 0.05); p.dash = { t: 0, dur: S.fly, sx: p.x, sz: p.z, ex: to.x, ez: to.z, hit: new Set(), dmg: 0, refunded: true, slot: 'recoil', frost: 0, deflect: false, width: 0, empower: null }; }
    this.emit('sig', { k: 'blast', slot: T.slot, sig: 'torrent', x: r2(p.x), z: r2(p.z), dir: r2(a), len: S.blastLen, arc: twice ? TAU : S.blastArc, tx: to ? r2(to.x) : undefined, tz: to ? r2(to.z) : undefined, n }); return true;
  },
  // ---- A: Volcano
  volcanoOf(pid = this.cur.pid) { return this.projectiles.find((q) => q.sig === 'volcano' && !q.dead && q.pid === pid) || null; },
  castVolcano(slot, x, z, a, dmg, say) {
    const p = this.player, S = EMBERS.volcano, was = this.volcanoOf(), d = Math.min(S.reach, dist(x, z, p.x, p.z)), at = this.clampToArena(p.x + dCos(a) * d, p.z + dSin(a) * d, 1); if (was) this.volcanoTop(was); p.facing = a; p.castLock = 0.14; this.volcanoRise(slot, at.x, at.z, dmg, S.secs); p.sigRe = { slot, until: this.time + S.secs, volcano: true }; say('cast', { dir: a, tx: r2(at.x), tz: r2(at.z), radius: S.r, secs: S.secs });
  },
  volcanoRise(slot, x, z, dmg, secs, small = false) {
    const S = EMBERS.volcano, r = S.r * (this.mods.wRadius || 1); for (const e of this.sigRingFoes(x, z, r)) { this.hitEnemy(e, dmg * S.rise * (small ? 0.6 : 1), { source: slot, heavy: true }); if (e.dead) continue; this.addBurn(e, 2); this.launch(e, S.air); if (!unliftable(e)) { const u = dAtan2(e.z - z, e.x - x); e.kx = dCos(u) * 5; e.kz = dSin(u) * 5; } }
    this.zones.push({ x, z, radius: r, left: secs, dur: secs, next: 0.5, tick: 1, dmg: 0, burn: 1, slow: 0.25, slowDur: 1, slot, pid: this.cur.pid, fire: true, lava: true, tele: this.emberTele(x, z, r, secs) });
    if (this.troveOn) this.troveFire(x, z); this.sigShot({ sig: 'volcano', fx: 'volcano', slot, dmg, x, z, px: x, pz: z, radius: r, life: secs + 2, until: this.time + secs, next: this.time + S.first, small, turn: 0 });
  },
  volcanoStep(pr) {
    const S = EMBERS.volcano, own = this.heroByPid(pr.pid), p = own && own.player; if (!p || p.dead) { pr.dead = true; return; } if (this.time >= pr.until) return this.volcanoTop(pr); if (this.time < pr.next) return; pr.next += S.every;
    const L = this.enemies.filter((e) => !e.dead && e.state !== 'spawn' && !e.ally && !e.dormant && !e.asleep && dist(e.x, e.z, pr.x, pr.z) <= S.seek + e.radius).sort((u, v) => u.id - v.id); if (!L.length) { pr.next = this.time + 0.2; return; }
    const e = L.find((o) => o.id === p.lastHitId && pr.turn % 2 === 0) || L[pr.turn % L.length]; pr.turn++; this.volcanoBomb(pr, e.x, e.z);
  },
  volcanoBomb(pr, x, z, late = 0) { const S = EMBERS.volcano; this.delayed.push({ t: S.fall + late, kind: 'ember', k: 'bomb', pid: pr.pid, slot: pr.slot, x: r2(x), z: r2(z), r: S.bombR, dmg: pr.dmg * S.bomb * (pr.small ? 0.7 : 1) }); this.emit('sig', { k: 'bomb', slot: pr.slot, sig: 'volcano', x: r2(pr.x), z: r2(pr.z), tx: r2(x), tz: r2(z), secs: S.fall, late, radius: S.bombR }); },
  /** It blows its top: all it still had in it, at once. */
  volcanoTop(pr) {
    const S = EMBERS.volcano, own = this.heroByPid(pr.pid), p = own && own.player; if (pr.dead) return true; pr.dead = true; if (!p) return true; const left = Math.max(0, Math.round((pr.until - this.time) / S.every)), k = (S.top + left * S.bomb * 0.85) * (pr.small ? 0.6 : 1); let n = 0; if (p.sigRe && p.sigRe.volcano) p.sigRe = null; for (const zn of this.zones) if (zn.lava && zn.pid === pr.pid && zn.left > 0.05 && dist(zn.x, zn.z, pr.x, pr.z) < 0.5) zn.left = 0.02;
    for (const e of this.sigRingFoes(pr.x, pr.z, S.topR)) { n++; this.hitEnemy(e, pr.dmg * k, { source: pr.slot, heavy: true }); if (e.dead) continue; this.addBurn(e, 3); this.launch(e, S.topAir); } this.emit('sig', { k: 'top', slot: pr.slot, sig: 'volcano', x: r2(pr.x), z: r2(pr.z), radius: S.topR, small: pr.small || undefined, n });
    if (!pr.small && this.jobOn && this.jobOn() === 'pyromancer') { let t = null, bd = 14; for (const e of this.enemies) { if (e.dead || e.state === 'spawn' || e.ally) continue; const d = dist(e.x, e.z, pr.x, pr.z); if (d < bd) { bd = d; t = e; } } if (t) this.delayed.push({ t: 0.7, kind: 'ember', k: 'rise', pid: pr.pid, slot: pr.slot, id: t.id, x: r2(t.x), z: r2(t.z), dmg: pr.dmg }); } // (the 3rd Job's Marching Fire)
    return true;
  },
  // ---- S: Combustion
  castSnap(slot, x, z, a, dmg, say) {
    const p = this.player, S = EMBERS.snap, L = this.enemies.filter((e) => !e.dead && e.state !== 'spawn' && !e.ally && e.burnT > 0 && dist(e.x, e.z, p.x, p.z) - e.radius <= S.reach); p.castLock = 0.14; if (!L.length) { this.emit('noTarget', { slot, x: p.x, z: p.z }); p.cd[slot] = 0.3; return; }
    const pts = L.map((e) => [r2(e.x), r2(e.z), e.id]); for (const [i, e] of L.entries()) this.delayed.push({ t: 0.16 + 0.02 * (i % 8), kind: 'ember', k: 'up', pid: this.cur.pid, slot, id: e.id, dmg: dmg * (1 + S.heat * heatOf(e)) });
    this.delayed.push({ t: 0.2, kind: 'ember', k: 'beside', pid: this.cur.pid, slot, dmg: dmg * S.splash, pts, r: S.r }); say('cast', { dir: a, pts: pts.map(([px, pz]) => [px, pz]), radius: S.r, n: L.length });
    if (this.evoOn(slot, 'glyph')) this.delayed.push({ t: 1.2, kind: 'ember', k: 'againUp', pid: this.cur.pid, slot, dmg: dmg * 0.5 }); // (4th Job, Living Glyph)
  },
  emberUp(d) { const e = this.enemyById(d.id); if (!e || e.dead) return; this.hitEnemy(e, d.dmg, { source: d.slot, heavy: true }); if (e.dead) return; if (this.evoOn(d.slot, 'binding') && !e.def.boss) this.stun(e, 1.5); else if (!unliftable(e)) this.stun(e, 0.4); },
  /** Whoever stands beside one that goes up is burnt too (once, however many go up round it). */
  emberBeside(d) { for (const e of this.enemies) if (!e.dead && e.state !== 'spawn' && !e.ally && d.pts.some(([x, z, id]) => id !== e.id && dist(e.x, e.z, x, z) <= d.r + e.radius)) { this.hitEnemy(e, d.dmg, { source: d.slot, sigEcho: true, chainEcho: true, canCrit: false }); if (!e.dead) this.addBurn(e, 1); } },
  // ---- D: Blast Jump
  castBlastJump(slot, x, z, a, dmg, say) {
    const p = this.player, S = EMBERS.jump, d = clamp(dist(x, z, p.x, p.z), S.least, S.reach), to = this.clampToArena(p.x + dCos(a) * d, p.z + dSin(a) * d, p.radius); let n = 0;
    for (const e of this.sigRingFoes(p.x, p.z, S.r)) { n++; this.hitEnemy(e, dmg * S.off, { source: slot, heavy: true }); if (e.dead) continue; this.addBurn(e, 2); this.launch(e, S.air); if (!unliftable(e)) { const u = dAtan2(e.z - p.z, e.x - p.x); e.kx = dCos(u) * 8; e.kz = dSin(u) * 8; } }
    say('cast', { dir: a, tx: r2(to.x), tz: r2(to.z), secs: S.secs, radius: S.r, landR: S.landR, n }); const tele = this.emberTele(to.x, to.z, S.landR, S.secs); p.facing = a; p.moveTarget = null; p.castLock = 0; p.hideT = Math.max(p.hideT || 0, S.secs + 0.08);
    p.leap = { t: 0, dur: S.secs, sx: p.x, sz: p.z, ex: to.x, ez: to.z, dmg: dmg * S.land, radius: S.landR, stun: 0.4, launch: 0, slot, burn: 2, fx2: 'blastjump', tele };
  },
  // ---- F: Backdraft (signature2.js calls the fires in; here, everybody near)
  draftPull(slot, x, z) { const S = EMBERS.draft, pr = this.whirlOf(); let i = 0; for (const e of this.sigRingFoes(x, z, S.pull)) { if (unliftable(e)) continue; const q = i * 2.4, w = 0.3 + 0.18 * i++; this.stun(e, 0.7); e.kx = e.kz = 0; (this.sigPulled = this.sigPulled || []).push({ id: e.id, pid: this.cur.pid, slot, tx: x + dCos(q) * w, tz: z + dSin(q) * w, stop: 0.15 }); } if (pr && dist(pr.x, pr.z, x, z) <= 40) { const W = this.player.whirl; if (W) { W.aim = { x: r2(x), z: r2(z), at: this.time }; W.seq = this.castSeq; } pr.x = x; pr.z = z; this.whirlGrow(pr); return pr; } return null; },
  // ---- Z: Rolling Sun (signature.js 'wheel'): what it rolls over goes with it, and it grows with each
  sunTake(pr) {
    const S = EMBERS.sun, own = this.heroByPid(pr.pid); if (!own || own.player.spec !== 'pyromancer') return; pr.took = pr.took || []; const c = dCos(dAtan2(pr.vz, pr.vx)), s = dSin(dAtan2(pr.vz, pr.vx));
    for (const e of this.sigRingFoes(pr.x, pr.z, pr.radius)) { if (!pr.took.includes(e.id)) { pr.took.push(e.id); if (pr.took.length <= S.most) { pr.radius = r2(pr.radius + S.grow); this.emit('sig', { k: 'take', slot: pr.slot, sig: 'wheel', x: r2(pr.x), z: r2(pr.z), n: pr.took.length, id: pr.id, radius: pr.radius }); } } if (e.dead || unliftable(e)) continue; const i = pr.took.indexOf(e.id), q = this.clampToArena(pr.x + c * 0.5 - s * ((i % 5) - 2) * 0.4, pr.z + s * 0.5 + c * ((i % 5) - 2) * 0.4, e.radius); e.x = q.x; e.z = q.z; e.kx = e.kz = 0; this.stun(e, 0.3); }
  },
  sunSize(pr) { const n = Math.min(EMBERS.sun.most, (pr.took || []).length); return { r: n * EMBERS.sun.wide, k: 1 + n * EMBERS.sun.harder }; },
  // ---- X: Living Flame (enlight.js 'living')
  livingStart(slot, dmg) { const p = this.player; p.living = { slot, dmg, until: this.time + EMBERS.living.secs, seen: {} }; },
  livingStep() {
    const p = this.player, L = p.living, S = EMBERS.living; if (p.dead) { p.living = null; return; }
    if (this.time >= L.until) { p.living = null; const ids = Object.keys(L.seen).map(Number), pts = []; for (const id of ids) { const e = this.enemyById(id); if (!e || e.dead || dist(e.x, e.z, p.x, p.z) > 40) continue; pts.push([r2(e.x), r2(e.z)]); this.delayed.push({ t: 0.1 + 0.03 * (pts.length % 8), kind: 'ember', k: 'burst', pid: this.cur.pid, slot: L.slot, x: r2(e.x), z: r2(e.z), id, r: S.upR, dmg: L.dmg * S.up / Math.max(1, Math.min(3, ids.length * 0.6)), quiet: true }); } this.emit('sig', { k: 'out', slot: L.slot, sig: 'living', x: r2(p.x), z: r2(p.z), pts, radius: S.upR }); return; }
    for (const e of this.sigRingFoes(p.x, p.z, S.r)) { if (L.seen[e.id] > this.time) continue; L.seen[e.id] = r2(this.time + S.again); this.hitEnemy(e, L.dmg * S.touch, { source: L.slot, enl: true }); if (!e.dead) this.addBurn(e, 3); this.emit('sig', { k: 'touch', slot: L.slot, sig: 'living', x: r2(e.x), z: r2(e.z) }); }
  },
  emberTele(x, z, radius, dur) { const tele = { id: this.nextId++, kind: 'circle', friendly: true, x, z, dir: 0, radius, t: 0, dur, parryable: false, soft: true }; this.telegraphs.push(tele); return tele; },
  // ---- all of them
  emberDelayed(d) {
    if (d.k === 'ball') this.emberBall(d); else if (d.k === 'up') this.emberUp(d); else if (d.k === 'beside') this.emberBeside(d); else if (d.k === 'step') { this.player.cd[d.slot] = 0; this.emit('sig', { k: 'through', slot: d.slot, sig: 'whirl', x: d.x, z: d.z }); }
    else if (d.k === 'againUp') { const p = this.player, pts = []; for (const e of this.enemies) if (!e.dead && e.state !== 'spawn' && !e.ally && e.burnT > 0 && dist(e.x, e.z, p.x, p.z) <= EMBERS.snap.reach + e.radius) { pts.push([r2(e.x), r2(e.z)]); this.hitEnemy(e, d.dmg, { source: d.slot, sigEcho: true }); } if (pts.length) this.emit('sig', { k: 'cast', slot: d.slot, sig: 'snap', x: p.x, z: p.z, dir: p.facing, pts, radius: EMBERS.snap.r, n: pts.length, echo: true }); }
    else if (d.k === 'rise') { const e = this.enemyById(d.id), at = e && !e.dead ? e : d; this.volcanoRise(d.slot, at.x, at.z, d.dmg, EMBERS.volcano.again, true); this.emit('sig', { k: 'cast', slot: d.slot, sig: 'volcano', x: r2(at.x), z: r2(at.z), dir: 0, tx: r2(at.x), tz: r2(at.z), radius: EMBERS.volcano.r, secs: EMBERS.volcano.again, small: true, echo: true }); }
    else if (d.k === 'bomb') { let n = 0; for (const e of this.sigRingFoes(d.x, d.z, d.r)) { n++; this.hitEnemy(e, d.dmg, { source: d.slot, sigPet: true }); if (!e.dead) this.addBurn(e, 1); } this.emit('sig', { k: 'splash', slot: d.slot, sig: 'volcano', x: d.x, z: d.z, radius: d.r, n }); }
    else if (d.k === 'burst') { const e0 = d.id ? this.enemyById(d.id) : null, at = e0 && !e0.dead ? e0 : d; for (const e of this.sigRingFoes(at.x, at.z, d.r)) if (!(d.skip && d.skip.includes(e.id))) { this.hitEnemy(e, d.dmg, { source: d.slot, heavy: true, enl: d.quiet }); if (!e.dead) this.addBurn(e, 2); } this.emit('sig', { k: d.quiet ? 'up' : 'cometEnd', slot: d.slot, sig: 'ember', x: r2(at.x), z: r2(at.z), radius: d.r }); }
  },
  emberStep(dt) { const p = this.player; if (p.torrent) this.torrentStep(dt); if (p.living) this.livingStep(); if (p.whirl && !this.whirlOf()) p.whirl = null; },
  /** Where she points now (world.js 'aim'): the whirl and the torrent follow it. */
  emberAim(x, z) { const p = this.player, aim = { x: r2(x), z: r2(z), at: this.time }; if (p.whirl) p.whirl.aim = aim; if (p.torrent) p.torrent.aim = aim; },
  /** (world.js, a key pressed) A second press of what is already out. */
  emberAgain(slot, x, z) {
    const p = this.player; if (p.spec !== 'pyromancer') return false; if (p.torrent && p.torrent.slot === slot) return this.torrentBlast({ x, z }); if (p.whirl && p.whirl.slot === slot) { const pr = this.whirlOf(); if (pr) return this.whirlBurst(pr); }
    const v = this.kit[slot] && this.kit[slot].sig === 'volcano' ? this.volcanoOf() : null; return v && !v.small ? this.volcanoTop(v) : false;
  },
};
