// (2.92.0) The Frostbinder's Limit Break: Winter's Hands. Ko Ko, 29 December 2026: "the frostbinder's limit break form is bad, the ice sword doesn't feel like it fits and does not feel good to play". She freezes people and
// sends the ice; a sword had nothing to do with it, nor a guard of its own on Space, nor a gauge to fill. Now two hands of ice, each as large as a man, hang in the air beside her and do what hers do.
//   Q  Rake, Back-Rake, Hammerfall   the right hand, the left, both fists together where she aims
//   W  Cold Grasp    a hand comes down on everybody there and closes: they are one ball of ice. Again: it is thrown, picks up whoever it rolls over, and bursts
//   E  Palm Ride     she steps onto the palm, and it carries her through them
//   R  Winter Closes the finale: both hands shut on the whole fight
import { dAtan2, dCos, dSin, dHypot } from './dmath.js';
import { unliftable } from './juggle.js';
const dist = (ax, az, bx, bz) => dHypot(ax - bx, az - bz), r2 = (v) => Math.round(v * 100) / 100, TAU = Math.PI * 2;
export const HANDS = {
  rake: { at: 0.09, drag: 9 }, slam: { at: 0.2, air: 0.9, frost: 2 },
  grasp: { reach: 15, r: 5.2, at: 0.2, first: 0.35, hold: 2.6, most: 14 },
  ball: { speed: 25, len: 18, r: 2, touch: 0.45, burst: 5.6, share: 0.95, per: 0.05, most: 8, air: 1 },
  close: { at: 0.62, r: 14, near: 2.6 },
};
export const handworkMethods = {
  /** (forms.js castKit2) one of the hands' four. */
  castHands(def, slot, x, z, a, range, radius, dmg) {
    const p = this.player, pid = this.cur.pid, say = (k, o) => this.emit('sig', { k, slot, sig: 'hands', x: r2(p.x), z: r2(p.z), dir: r2(a), ...o }), d = Math.min(range, dist(x, z, p.x, p.z)), at = this.clampToArena(p.x + dCos(a) * d, p.z + dSin(a) * d, 0.5); p.facing = a;
    if (def.hand === 'rake') { const S = HANDS.rake; p.castLock = 0.12; this.delayed.push({ t: S.at, kind: 'hand', k: 'rake', pid, slot, a, side: def.side, range, angle: def.angle, dmg }); say('rake', { side: def.side, range, angle: def.angle, at: S.at }); }
    else if (def.hand === 'slam') { const S = HANDS.slam; p.castLock = 0.2; this.delayed.push({ t: S.at, kind: 'hand', k: 'slam', pid, slot, x: r2(at.x), z: r2(at.z), r: radius, dmg }); say('slam', { tx: r2(at.x), tz: r2(at.z), radius, at: S.at }); }
    else if (def.hand === 'grasp') { const S = HANDS.grasp; p.castLock = 0.14; if (p.iceBall) this.ballThrow(null); this.delayed.push({ t: S.at, kind: 'hand', k: 'grasp', pid, slot, x: r2(at.x), z: r2(at.z), r: radius, dmg }); say('grasp', { tx: r2(at.x), tz: r2(at.z), radius, at: S.at }); }
    else { const S = HANDS.close; p.castLock = S.at; p.hideT = Math.max(p.hideT || 0, S.at + 0.2); if (p.iceBall) this.ballThrow(null); this.delayed.push({ t: S.at, kind: 'hand', k: 'close', pid, slot, x: r2(p.x), z: r2(p.z), r: radius, dmg }); say('close', { radius, at: S.at }); }
    return true;
  },
  handDelayed(d) {
    const p = this.player; if (p.dead) return; const say = (k, o) => this.emit('sig', { k, slot: d.slot, sig: 'hands', ...o });
    if (d.k === 'rake') { // whoever is struck goes a step the way the hand went
      const S = HANDS.rake; let n = 0; this.deflectAround(p.x, p.z, d.range, d.a, d.angle); for (const e of this.sigRingFoes(p.x, p.z, d.range)) { const g = dAtan2(e.z - p.z, e.x - p.x) - d.a; if (dist(e.x, e.z, p.x, p.z) > e.radius + 0.8 && Math.abs(dAtan2(dSin(g), dCos(g))) > d.angle / 2) continue; n++; this.hitEnemy(e, d.dmg, { source: d.slot }); if (e.dead) continue; this.addFrost(e, 1); if (unliftable(e) || e.airT > 0) continue; const s = d.side; e.kx = -dSin(d.a) * s * S.drag; e.kz = dCos(d.a) * s * S.drag; } say('raked', { x: r2(p.x), z: r2(p.z), dir: r2(d.a), side: d.side, range: d.range, n });
    } else if (d.k === 'slam') {
      const S = HANDS.slam; let n = 0; for (const e of this.sigRingFoes(d.x, d.z, d.r)) { n++; this.hitEnemy(e, d.dmg, { source: d.slot, heavy: true }); if (e.dead) continue; this.addFrost(e, S.frost); this.launch(e, S.air); } say('slammed', { x: d.x, z: d.z, radius: d.r, n });
    } else if (d.k === 'grasp') {
      const S = HANDS.grasp, ids = []; let big = false; for (const e of this.sigRingFoes(d.x, d.z, d.r)) { this.hitEnemy(e, d.dmg * S.first, { source: d.slot }); if (e.dead) continue; this.addFrost(e, 2); if (unliftable(e)) { big = true; continue; } if (ids.length < S.most) { ids.push(e.id); this.stun(e, S.hold + 0.2); } }
      p.iceBall = { slot: d.slot, dmg: d.dmg, x: d.x, z: d.z, ids, until: this.time + S.hold, run: null, hit: [...ids] }; p.sigRe = { slot: d.slot, until: p.iceBall.until, ball: true }; this.ballHold(1); say('held', { x: d.x, z: d.z, n: ids.length, secs: S.hold, big: big || undefined });
    } else { // the finale: in to the middle, and shut
      const S = HANDS.close; let n = 0; for (const e of this.sigRingFoes(p.x, p.z, d.r)) { n++; if (!unliftable(e)) { const b = n * 2.4, q = this.clampToArena(p.x + dCos(b) * S.near, p.z + dSin(b) * S.near, e.radius); e.x = e.px = q.x; e.z = e.pz = q.z; e.kx = e.kz = 0; } this.addFrost(e, 3); this.hitEnemy(e, d.dmg, { source: d.slot, heavy: true }); if (!e.dead && this.shatterFrost && e.frostStacks > 0) this.shatterFrost(e); } say('closed', { x: r2(p.x), z: r2(p.z), radius: d.r, n }); this.delayed.push({ t: 0.12, kind: 'formEnd', pid: d.pid });
    }
  },
  /** Everybody in the ball is where the ball is. */
  ballHold() { const B = this.player.iceBall; if (!B) return; B.ids.forEach((id, i) => { const e = this.enemyById(id); if (!e || e.dead) return; const b = i * 2.4 + (B.roll || 0), r = B.ids.length > 1 ? 0.55 : 0; e.x = B.x + dCos(b) * r; e.z = B.z + dSin(b) * r; e.kx = e.kz = 0; }); },
  /** Again: thrown where she points. Left alone (or with nowhere to go), it bursts where it is. */
  ballThrow(at) { const p = this.player, B = p.iceBall, S = HANDS.ball; if (!B) return false; if (p.sigRe && p.sigRe.ball) p.sigRe = null; if (B.run) return true; if (!at) { this.ballBurst(); return true; } const a0 = dAtan2(at.z - B.z, at.x - B.x), a = Number.isFinite(a0) ? a0 : p.facing; p.facing = dAtan2(at.z - p.z, at.x - p.x) || p.facing; p.castLock = 0.1; B.run = { a, left: S.len }; for (const id of B.ids) { const e = this.enemyById(id); if (e && !e.dead) this.stun(e, S.len / S.speed + 0.5); } this.emit('sig', { k: 'throw', slot: B.slot, sig: 'hands', x: r2(B.x), z: r2(B.z), dir: r2(a), speed: S.speed, len: S.len, n: B.ids.length }); return true; },
  ballBurst() {
    const p = this.player, B = p.iceBall, S = HANDS.ball; if (!B) return; p.iceBall = null; if (p.sigRe && p.sigRe.ball) p.sigRe = null; const k = S.share + S.per * Math.min(S.most, B.ids.length); let n = 0;
    for (const id of B.ids) { const e = this.enemyById(id); if (e && !e.dead) e.stunT = Math.min(e.stunT || 0, 0.2); } for (const e of this.sigRingFoes(B.x, B.z, S.burst)) { n++; this.hitEnemy(e, B.dmg * k, { source: B.slot, heavy: true }); if (e.dead) continue; this.addFrost(e, 1); this.launch(e, S.air); } this.emit('sig', { k: 'burst', slot: B.slot, sig: 'hands', x: r2(B.x), z: r2(B.z), radius: S.burst, n });
  },
  /** (world.js, each step while there is a ball) */
  ballStep(dt) {
    const p = this.player, B = p.iceBall, S = HANDS.ball; if (p.dead) { p.iceBall = null; return; } if (!B.run) { if (this.time >= B.until) this.ballBurst(); else this.ballHold(); return; }
    const u = B.run, go = Math.min(u.left, S.speed * dt), at = this.clampToArena(B.x + dCos(u.a) * go, B.z + dSin(u.a) * go, S.r * 0.7), moved = dist(at.x, at.z, B.x, B.z); u.left -= go; B.x = at.x; B.z = at.z; B.roll = ((B.roll || 0) + dt * 9) % TAU; let stop = moved < go * 0.35 || u.left <= 0.001;
    for (const e of this.sigRingFoes(B.x, B.z, S.r)) { if (B.hit.includes(e.id)) continue; B.hit.push(e.id); this.hitEnemy(e, B.dmg * S.touch, { source: B.slot, heavy: true }); if (e.dead) continue; if (unliftable(e)) { stop = true; continue; } B.ids.push(e.id); this.stun(e, S.len / S.speed + 0.5); this.emit('sig', { k: 'caught', slot: B.slot, sig: 'hands', x: r2(e.x), z: r2(e.z), n: B.ids.length }); }
    this.ballHold(); if (stop) this.ballBurst();
  },
};
