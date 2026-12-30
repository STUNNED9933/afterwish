// (2.89.0) The Frostbinder, her kit made again. Ko Ko, 29 December 2026: "the ice mage effects and sounds are pretty satisfying, but the kit itself is horrible comparatively. could also use a revamp." Her ice and
// its sounds stay as they were; what the keys do with it is new.
//
//   One idea: freeze them solid, then SEND the ice. A frozen enemy is a block; a block that is sent slides, knocks the next one on ahead of it, and breaks.
//   Q  Frost Lance   as it was; and the third, the Glacier Spear, sends on every block it meets
//   W  Flash Freeze  everything before her freezes, and a great stone of ice stands there. Again: she sends the lot, where she points
//   R  Skate         longer; and a ring skated round them freezes everything inside it
//   A  Frozen Orb    turns over her head while she moves, and shoots at whoever is near. Again: thrown, and it shatters
//   S  Great Icicle  falls on them, and stands. Her lances split on it (it was the Prism). Again: it topples, where she points
//   D  Deep Freeze   holds one for four seconds and keeps half of all it takes. Again: it breaks now
//   F  Icejaw        jaws of ice shut on them, and what they shut on is frozen (no brand to set off any more)
//   X  Mirror Ice    is round her, and goes with her
import { dAtan2, dCos, dSin, dHypot } from './dmath.js';
import { unliftable } from './juggle.js';
const dist = (ax, az, bx, bz) => dHypot(ax - bx, az - bz), r2 = (v) => Math.round(v * 100) / 100, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const RIME = {
  block: { r: 2.9, share: 0.5, speed: 26, len: 13, touch: 0.35, width: 1.3, pass: 6 },
  flash: { len: 8.5, arc: 1.7, share: 0.42, secs: 2.4, stone: 3.4, stoneR: 1.25, stoneShare: 0.85, wait: 2.4, reach: 15 },
  orb: { secs: 8, every: 0.32, seek: 10.5, shard: 0.03, fly: 0.16, throw: 16, speed: 28, pass: 0.2, r: 5.4, end: 0.34, freeze: 1.4, high: 2.9 },
  icicle: { fall: 0.26, len: 9, width: 3.2, share: 0.95, freeze: 1.5 },
  jaw: { share: 1.35, freeze: 1.5 },
  ring: { near: 2.4, least: 6, freeze: 2.4, share: 0.9 },
};
export const rimeworkMethods = {
  // ---- blocks: enemies frozen solid
  /** Freeze `e` solid (something too heavy for it takes Hoarfrost instead). True when it is a block now. */
  iceBlock(e, secs, slot) {
    if (e.dead) return false; if (unliftable(e)) { this.addFrost(e, 2); return false; } const p = this.player; this.stun(e, secs); e.kx = e.kz = 0; e.blockT = this.time + secs; e.blockPid = this.cur.pid; p.blocks = (p.blocks || []).filter((id) => id !== e.id).slice(-23); p.blocks.push(e.id);
    this.emit('sig', { k: 'block', slot, sig: 'rime', x: r2(e.x), z: r2(e.z), id: e.id, secs }); return true;
  },
  isBlock(e) { return !!e && !e.dead && e.blockT > this.time && e.blockPid === this.cur.pid; },
  /** It breaks: whoever is beside it is struck. */
  blockBreak(e, x, z, dmg, slot, share = RIME.block.share) {
    const S = RIME.block; if (e) { e.blockT = 0; if (!e.dead && e.state === 'stunned') e.stunT = Math.min(e.stunT || 0, 0.25); } let n = 0; for (const o of this.sigRingFoes(x, z, S.r)) { n++; this.hitEnemy(o, dmg * share, { source: slot, heavy: true, sigEcho: o !== e }); if (!o.dead) this.addFrost(o, 1); }
    this.cwLight('shatter'); this.emit('sig', { k: 'break', slot, sig: 'rime', x: r2(x), z: r2(z), id: e ? e.id : undefined, radius: S.r, stone: e ? undefined : true, n });
  },
  /** A block (or her stone: no `id`) is sent the way `a`. */
  blockSend(o) { const p = this.player, S = RIME.block; (p.slides = p.slides || []).push({ id: o.id || 0, x: o.x, z: o.z, a: o.a, left: o.len || S.len, dmg: o.dmg, slot: o.slot, hit: o.hit || (o.id ? [o.id] : []), share: o.share || S.share }); if (o.id) { const e = this.enemyById(o.id); if (e) { this.stun(e, S.len / S.speed + 0.4); e.blockT = this.time + S.len / S.speed + 0.4; } } this.emit('sig', { k: 'send', slot: o.slot, sig: 'rime', x: r2(o.x), z: r2(o.z), id: o.id || undefined, dir: r2(o.a), len: r2(o.len || S.len), speed: S.speed }); },
  slideStep(dt) {
    const p = this.player, S = RIME.block; if (p.dead) { p.slides = null; return; }
    for (const L of [...p.slides]) {
      const e = L.id ? this.enemyById(L.id) : null; if (L.id && (!e || e.dead)) { L.done = true; this.blockBreak(null, e ? e.x : L.x, e ? e.z : L.z, L.dmg, L.slot, L.share); continue; } if (e) { L.x = e.x; L.z = e.z; }
      const go = Math.min(L.left, S.speed * dt), c = dCos(L.a), s = dSin(L.a), at = this.clampToArena(L.x + c * go, L.z + s * go, e ? e.radius : RIME.flash.stoneR), moved = dist(at.x, at.z, L.x, L.z); let stop = moved < go * 0.35; L.left -= go; L.x = at.x; L.z = at.z; if (e) { e.x = at.x; e.z = at.z; e.kx = e.kz = 0; }
      for (const o of this.sigRingFoes(L.x, L.z, S.width)) { // the first it meets: struck, frozen, and sent on; this one breaks there
        if (L.hit.includes(o.id)) continue; L.hit.push(o.id); this.hitEnemy(o, L.dmg * S.touch, { source: L.slot, heavy: true }); if (o.dead) continue; if (unliftable(o)) { stop = true; continue; } if (p.slides.some((q) => q.id === o.id && !q.done)) continue; if (L.left > 1) { this.iceBlock(o, 1.2, L.slot); this.blockSend({ id: o.id, x: o.x, z: o.z, a: L.a + clamp(((o.z - L.z) * c - (o.x - L.x) * s) * 0.22, -0.45, 0.45), len: Math.max(3, Math.min(S.pass, L.left)), dmg: L.dmg * 0.8, slot: L.slot, hit: [...L.hit, o.id] }); stop = true; }
      }
      const P = !stop && p.prisms && p.prisms.find((q) => dist(q.x, q.z, L.x, L.z) < S.width + 0.9); if (P) { stop = true; this.prismBreak(P, L.slot, L.dmg); } if (stop || L.left <= 0.001) { L.done = true; this.blockBreak(e, L.x, L.z, L.dmg, L.slot, L.share); }
    }
    p.slides = p.slides.filter((L) => !L.done); if (!p.slides.length) p.slides = null;
  },
  // ---- W: Flash Freeze
  castFlash(slot, x, z, a, dmg, say) {
    const p = this.player, S = RIME.flash; if (p.stone) this.stoneGo(null); p.facing = a; p.castLock = 0.12; const L = this.emberCone(p.x, p.z, a, S.len, S.arc), near = L.length ? Math.min(...L.map((e) => dist(e.x, e.z, p.x, p.z) - e.radius)) : 99, at = this.clampToArena(p.x + dCos(a) * clamp(near - S.stoneR, 1.7, S.stone), p.z + dSin(a) * clamp(near - S.stoneR, 1.7, S.stone), S.stoneR);
    for (const e of L) { this.hitEnemy(e, dmg * S.share, { source: slot }); this.iceBlock(e, S.secs, slot); } p.stone = { slot, dmg, x: r2(at.x), z: r2(at.z), a: r2(a), until: this.time + S.wait }; p.sigRe = { slot, until: p.stone.until, stone: true }; say('cast', { dir: a, len: S.len, arc: S.arc, tx: p.stone.x, tz: p.stone.z, secs: S.wait, n: L.length });
  },
  /** Again: the stone and every block near her go where she points. Left too long, the stone only breaks. */
  stoneGo(at) {
    const p = this.player, T = p.stone, S = RIME.flash; if (!T) return false; p.stone = null; if (p.sigRe && p.sigRe.stone) p.sigRe = null; if (!at) { this.blockBreak(null, T.x, T.z, T.dmg, T.slot, S.stoneShare * 0.6); return true; } const a0 = dAtan2(at.z - p.z, at.x - p.x), a = Number.isFinite(a0) ? a0 : T.a; p.facing = a; p.castLock = 0.1;
    this.emit('sig', { k: 'kick', slot: T.slot, sig: 'rime', x: r2(p.x), z: r2(p.z), dir: r2(a) }); const go = this.enemies.filter((e) => this.isBlock(e) && dist(e.x, e.z, p.x, p.z) <= S.reach), ids = go.map((e) => e.id);
    for (const e of go) this.blockSend({ id: e.id, x: e.x, z: e.z, a, dmg: T.dmg, slot: T.slot, hit: [...ids] }); const s0 = dAtan2(at.z - T.z, at.x - T.x), sa = Number.isFinite(s0) && dist(at.x, at.z, T.x, T.z) > 1.2 ? s0 : a; this.blockSend({ x: T.x, z: T.z, a: Math.abs(sa - a) < 0.7 ? sa : a, dmg: T.dmg, slot: T.slot, share: S.stoneShare, hit: [...ids] }); return true;
  },
  // ---- A: Frozen Orb (a projectile of hers, so that a friend online sees it)
  orbOf(pid = this.cur.pid) { return this.projectiles.find((q) => q.sig === 'forb' && !q.dead && q.pid === pid) || null; },
  castForb(slot, x, z, a, dmg, say) { const p = this.player, S = RIME.orb, was = this.orbOf(); if (was) this.orbBreak(was); p.facing = a; p.castLock = 0.1; this.sigShot({ sig: 'forb', fx: 'forb', slot, dmg, x: p.x, z: p.z, px: p.x, pz: p.z, radius: 1, life: S.secs + 4, until: this.time + S.secs, next: this.time + 0.3, n: 0 }); p.sigRe = { slot, until: this.time + S.secs, orb: true }; say('cast', { dir: a, secs: S.secs }); },
  orbStep(pr, dt) {
    const S = RIME.orb, own = this.heroByPid(pr.pid), p = own && own.player; if (!p || p.dead) { pr.dead = true; return; }
    if (pr.run) { const R = pr.run, go = Math.min(R.left, S.speed * dt), at = this.clampToArena(pr.x + dCos(R.a) * go, pr.z + dSin(R.a) * go, 0.5); R.left -= go; pr.x = at.x; pr.z = at.z; for (const e of this.sigRingFoes(pr.x, pr.z, 1.9)) if (!R.hit.includes(e.id)) { R.hit.push(e.id); this.hitEnemy(e, pr.dmg * S.pass, { source: pr.slot }); if (!e.dead) this.addFrost(e, 1); } if (R.left <= 0.001) this.orbBreak(pr); return; }
    pr.x = p.x; pr.z = p.z; if (this.time >= pr.until) { const L = this.sigRingFoes(p.x, p.z, S.throw).sort((u, v) => dist(u.x, u.z, p.x, p.z) - dist(v.x, v.z, p.x, p.z))[0]; if (L) this.orbThrow(pr, L.x, L.z); else this.orbBreak(pr); return; } if (this.time < pr.next) return; pr.next += S.every;
    const L = this.sigRingFoes(p.x, p.z, S.seek * (this.mods.wRadius || 1)).sort((u, v) => u.id - v.id); if (!L.length) { pr.next = this.time + 0.15; return; } const main = L.find((e) => e.id === p.lastHitId), T = [pr.n % 2 === 0 && main ? main : L[pr.n % L.length]]; if (L.length > 1) T.push(L[(pr.n + 1) % L.length] === T[0] ? L[(pr.n + 2) % L.length] : L[(pr.n + 1) % L.length]); pr.n++;
    const pts = []; for (const e of new Set(T)) { pts.push([r2(e.x), r2(e.z)]); this.delayed.push({ t: S.fly, kind: 'rime', k: 'shard', pid: pr.pid, slot: pr.slot, id: e.id, dmg: pr.dmg * S.shard * (T.length > 1 ? 1 : 1.5), cold: pr.n % 3 === 0 }); } this.emit('sig', { k: 'shards', slot: pr.slot, sig: 'forb', x: r2(p.x), z: r2(p.z), pts, secs: S.fly });
  },
  orbThrow(pr, x, z) { const p = this.player, S = RIME.orb, a0 = dAtan2(z - p.z, x - p.x), a = Number.isFinite(a0) ? a0 : p.facing, left = Math.max(1.5, Math.min(S.throw, dist(x, z, p.x, p.z))); pr.spare = Math.max(0, Math.round((pr.until - this.time) / S.every)); pr.run = { a, left, hit: [] }; if (p.sigRe && p.sigRe.orb) p.sigRe = null; this.emit('sig', { k: 'throw', slot: pr.slot, sig: 'forb', x: r2(p.x), z: r2(p.z), dir: r2(a), secs: left / S.speed }); return true; },
  /** It shatters: all the shards it still had in it, at once. */
  orbBreak(pr) {
    if (pr.dead) return; pr.dead = true; const S = RIME.orb, p = this.player, r = S.r * (this.mods.wRadius || 1), k = S.end + (pr.spare || 0) * S.shard * 1.3; let n = 0; if (p.sigRe && p.sigRe.orb) p.sigRe = null; for (const e of this.sigRingFoes(pr.x, pr.z, r)) { n++; this.hitEnemy(e, pr.dmg * k, { source: pr.slot, heavy: true }); if (e.dead) continue; this.addFrost(e, Math.max(2, this.mods.orbBurstFrost || 0)); this.iceBlock(e, S.freeze, pr.slot); }
    this.cwLight('shatter'); this.emit('sig', { k: 'burst', slot: pr.slot, sig: 'forb', x: r2(pr.x), z: r2(pr.z), radius: r, n });
    if (this.mods.job === 'frostbinder') { const near = this.job3Near(pr.x, pr.z, r + 7).filter((e) => dist(e.x, e.z, pr.x, pr.z) > r + e.radius).slice(0, 6); for (const e of near) { this.hitEnemy(e, pr.dmg * 0.25, { source: pr.slot, job: true }); if (!e.dead) this.addFrost(e, 2); } if (near.length) this.job3Fx('orbShards', { x: pr.x, z: pr.z, pts: near.map((e) => [r2(e.x), r2(e.z)]) }); } // (the 3rd Job's Shattering Orb)
  },
  // ---- S: the Great Icicle, again (it falls and stands as a Prism does: sim/prismwork.js)
  icicleTopple(P, x, z) {
    const p = this.player, S = RIME.icicle, a0 = dAtan2(z - P.z, x - P.x), a = Number.isFinite(a0) && dist(x, z, P.x, P.z) > 0.6 ? a0 : dAtan2(P.z - p.z, P.x - p.x); p.prisms = (p.prisms || []).filter((q) => q !== P); if (!p.prisms.length) p.prisms = null; if (p.sigRe && p.sigRe.prism) p.sigRe = null; p.castLock = 0.1; p.facing = dAtan2(P.z - p.z, P.x - p.x) || p.facing;
    this.delayed.push({ t: S.fall, kind: 'rime', k: 'topple', pid: this.cur.pid, slot: P.slot, x: P.x, z: P.z, a, dmg: P.dmg }); this.emit('sig', { k: 'topple', slot: P.slot, sig: 'prism', id: P.id, x: P.x, z: P.z, dir: r2(a), len: S.len, width: S.width, secs: S.fall }); return true;
  },
  // ---- R: Skate (sim/rkeys.js rideStep, rkShatter): has she skated a ring round somebody?
  /** The part of her track that closes on itself, or null. */
  skateRing(pts) {
    const S = RIME.ring, n = pts.length; if (n < S.least) return null; const [x, z] = pts[n - 1]; for (let i = 0; i <= n - S.least; i++) if (dist(pts[i][0], pts[i][1], x, z) <= S.near) { const R = pts.slice(i); let area = 0; for (let k = 0; k < R.length; k++) { const [ax, az] = R[k], [bx, bz] = R[(k + 1) % R.length]; area += ax * bz - bx * az; } return Math.abs(area) / 2 >= 7 ? R : null; } return null;
  },
  ringFoes(R) { return this.enemies.filter((e) => { if (e.dead || e.state === 'spawn' || e.ally) return false; let on = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) { const [xi, zi] = R[i], [xj, zj] = R[j]; if ((zi > e.z) !== (zj > e.z) && e.x < ((xj - xi) * (e.z - zi)) / (zj - zi) + xi) on = !on; } return on; }); },
  ringFreeze(R, slot, dmg) { const S = RIME.ring, L = this.ringFoes(R); for (const e of L) { this.hitEnemy(e, dmg * S.share, { source: slot, heavy: true }); if (!e.dead && !this.iceBlock(e, S.freeze, slot)) this.addFrost(e, 2); } this.emit('sig', { k: 'ring', slot, sig: 'ice', x: this.player.x, z: this.player.z, pts: R, n: L.length }); return L.length; },
  // ---- all of them
  rimeDelayed(d) {
    if (d.k === 'shard') { const e = this.enemyById(d.id); if (!e || e.dead) return; this.hitEnemy(e, d.dmg, { source: d.slot, sigPet: true }); if (d.cold && !e.dead) this.addFrost(e, 1); }
    else if (d.k === 'topple') { const S = RIME.icicle; let n = 0; for (const e of this.sigLaneFoes(d.x, d.z, d.a, S.len, S.width)) { n++; this.hitEnemy(e, d.dmg * S.share, { source: d.slot, heavy: true }); if (!e.dead) { this.addFrost(e, 1); this.iceBlock(e, S.freeze, d.slot); } } if (this.evoOn(d.slot, 'glyph')) this.blockBreak(null, d.x + dCos(d.a) * S.len, d.z + dSin(d.a) * S.len, d.dmg, d.slot); this.emit('sig', { k: 'crash', slot: d.slot, sig: 'prism', x: d.x, z: d.z, dir: d.a, len: S.len, width: S.width, n }); }
  },
  rimeStep(dt) { const p = this.player; if (p.slides) this.slideStep(dt); if (p.stone && (p.dead || this.time >= p.stone.until)) { if (p.dead) p.stone = null; else this.stoneGo(null); } },
  /** (world.js, a key pressed) A second press of what is already out. */
  rimeAgain(slot, x, z) {
    const p = this.player; if (p.spec !== 'frostbinder') return false; if (p.iceBall && p.iceBall.slot === slot && p.form) return this.ballThrow({ x, z }); if (p.stone && p.stone.slot === slot) return this.stoneGo({ x, z }); const d = this.kit[slot]; if (!d) return false; if (d.sig === 'forb') { const o = this.orbOf(); return o ? (o.run ? true : this.orbThrow(o, x, z)) : false; } if (d.sig === 'prism' && p.prisms && p.prisms.length) return this.icicleTopple(p.prisms[p.prisms.length - 1], x, z);
    if (d.sig === 'freeze' && p.sigRe && p.sigRe.ice && p.sigRe.slot === slot) { const I = (p.sigIce || []).find((q) => q.id === p.sigRe.ice && !q.done); p.sigRe = null; if (I) { I.t = 0; return true; } } return false;
  },
};
