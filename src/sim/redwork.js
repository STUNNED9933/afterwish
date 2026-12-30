// (2.81.0) The Berserker, reworked. Ko Ko, 28 December 2026: "Berserker def needs an rework on some skills, his t skill being toggle takes away the fun of the bossing mode as the players will just stay in that form. it
// should be like all the other skill ... [q to have q1-q3, w as it is too short range is not fun to use, e to be a normal dash to deal dmg in the line, r skill is a little lame, d skill is just a dash could be on e, most
// importantly t]"; "perhaps we can stick to leaping as a skill that does dmg in an aoe rather than a straight line hit box"; "the z x c skills need to feel stronger".
//
//   Q  Bloodletter   three blows: a cut, a wider backhand, and the ground split open 11 m ahead of him. Each feeds a spin, as it did
//   W  Rend          the claws fly 14 m now; press again and they are torn back, dragging what they caught to his feet
//   E  Breakthrough  a run through them, on the ground (in the Limit Break too: it was a leap that cut what it passed over)
//   R  Chain Axe     thrown up to 14 m, it stands there grinding whatever is round it (in a boss, it goes where the boss goes); press again and the chain hauls him to it, through everything between, and it is torn out
//   D  Red Comet     the leap: up, and down on all of it
//   T  Crimson Oath  his Limit Break: thirty seconds every two minutes, not a switch, and it goes out in the great wave
// A (Whirlwind), S (Flail Swing), F, 3 stay. Z, X and C are drawn as hard as they hit (render/redfx.js).
import { dAtan2, dCos, dSin, dHypot } from './dmath.js';
import { GATHER } from './gather.js'; // (2.106.0)

const dist = (ax, az, bx, bz) => dHypot(ax - bx, az - bz), r2 = (v) => Math.round(v * 100) / 100;
const heavy = (e) => !!(e.def.boss || e.def.heavy || e.def.dummy);
export const RED = {
  rend: { len: 14, width: 4.4, wait: 2.6, back: 0.75, drag: 7, stun: 0.5, gap: 0.12 },
  axe: { reach: 14, fly: 46, secs: 3.6, r: 3.4, every: 0.3, share: 0.09, haul: 52, width: 2.6, through: 0.5, burst: 0.95, burstR: 5, air: 0.8 },
  comet: { dur: 0.42, stun: 0.6, air: 0.9, wait: 2, again: 0.5, r: 8.5, push: 9 },
  oath: { secs: 30 },
};
export const CLAWS = {
  names: { type: 'cone', names: ['Red Cut', 'Backhand', 'Sunder'], says: ['a cut', 'the backhand, wider', 'the ground split open 11 m ahead of you, the first it meets thrown up'] },
  steps: [
    { mult: 0.5, castFx: 'red_cut' },
    { mult: 0.58, range: 6.4, angleMult: 1.12, castFx: 'red_back', icon: 'blood_cross' },
    { mult: 1.6, become: 'line', range: 11, width: 4.2, launch: 0.8, castFx: 'red_sunder', heavy: true, icon: 'frenzy' },
  ],
};

export const redworkMethods = {
  // ---- W: Rend, out and back
  castRend(slot, def, x, z, a, dmg, say) {
    const p = this.player, S = RED.rend, ids = [];
    p.facing = a; p.castLock = 0.14;
    let first = null, fd = 1e9;
    for (const e of this.sigLaneFoes(p.x, p.z, a, S.len, S.width)) {
      ids.push(e.id); this.hitEnemy(e, dmg, { source: slot });
      const d = dist(e.x, e.z, p.x, p.z); if (!e.dead && !heavy(e) && d < fd) { fd = d; first = e; }
    }
    if (first) this.launch(first, def.launch || 0.9);
    p.rend = ids.length ? { slot, dmg, ids, a, at: this.time, until: this.time + S.wait } : null;
    if (p.rend) p.sigRe = { slot, until: p.rend.until, rend: true };
    say('cast', { dir: a, len: S.len, width: S.width, n: ids.length });
  },
  /** Again: torn back. What the claws are in comes with them; what is too heavy to come is torn deeper. */
  rendBack() {
    const p = this.player, R = p.rend, S = RED.rend; p.rend = null; if (p.sigRe && p.sigRe.rend) p.sigRe = null;
    if (!R || p.dead) return false;
    const pts = []; let n = 0;
    for (const id of R.ids) {
      const e = this.enemyById(id); if (!e || e.dead || dist(e.x, e.z, p.x, p.z) > S.len + 8) continue;
      pts.push([r2(e.x), r2(e.z)]); n++;
      this.hitEnemy(e, R.dmg * S.back * (heavy(e) ? 1.3 : 1), { source: R.slot, heavy: true });
      if (e.dead || heavy(e)) continue;
      const g = dist(e.x, e.z, p.x, p.z), to = Math.max(p.radius + e.radius + 0.5 + (n % 3) * 0.4, g - S.drag);
      this.stun(e, S.stun); e.kx = e.kz = 0;
      if (g > to) (this.sigPulled = this.sigPulled || []).push({ id, pid: this.cur.pid, slot: R.slot, tx: p.x + ((e.x - p.x) / g) * to, tz: p.z + ((e.z - p.z) / g) * to, stop: 0.2 });
    }
    p.castLock = 0.12;
    if (n) this.sigBlood(Math.min(3, n));
    this.emit('sig', { k: 'back', slot: R.slot, sig: 'rend', x: p.x, z: p.z, dir: R.a, pts: pts.slice(0, 24), n });
    return true;
  },
  // ---- R: the axe
  castAxe(slot, x, z, a, dmg, say) {
    const p = this.player, S = RED.axe, t = this.rkFoe(x, z, S.reach), big = t && heavy(t) && dist(t.x, t.z, x, z) < t.radius + 3 ? t : null;
    const d = Math.min(S.reach, dist(x, z, p.x, p.z)), to = big ? { x: big.x, z: big.z } : this.clampToArena(p.x + dCos(a) * d, p.z + dSin(a) * d, 0.5), L = dist(to.x, to.z, p.x, p.z);
    p.facing = a; p.castLock = 0.12;
    p.rk = { k: 'axe', slot, dmg, at: this.time, until: this.time + L / S.fly + S.secs, x: r2(to.x), z: r2(to.z), id: big ? big.id : null, land: this.time + L / S.fly, beat: 0 };
    p.sigRe = { slot, until: p.rk.until, rk: true };
    say('cast', { dir: a, tx: p.rk.x, tz: p.rk.z, secs: L / S.fly, len: L });
  },
  axeAgain(R) {
    const p = this.player, S = RED.axe; if (R.go) return;
    const a = dAtan2(R.z - p.z, R.x - p.x), L = dist(R.x, R.z, p.x, p.z), e = R.id != null ? this.enemyById(R.id) : null, stop = e && !e.dead ? e.radius + p.radius + 0.3 : 0;
    const to = this.clampToArena(p.x + dCos(a) * Math.max(0, L - stop), p.z + dSin(a) * Math.max(0, L - stop), p.radius);
    for (const o of this.sigLaneFoes(p.x, p.z, a, L, S.width)) this.hitEnemy(o, R.dmg * S.through, { source: R.slot });
    R.go = true; R.until = this.time + 1.2; p.sigRe = null; p.moveTarget = null; p.facing = a;
    if (L > 0.6) p.dash = { t: 0, dur: Math.max(0.08, L / S.haul), sx: p.x, sz: p.z, ex: to.x, ez: to.z, hit: new Set(), dmg: 0, refunded: true, slot: R.slot, frost: 0, deflect: false, width: 0, empower: null };
    this.emit('sig', { k: 'haul', slot: R.slot, sig: 'axe', x: p.x, z: p.z, tx: r2(R.x), tz: r2(R.z) });
  },
  axeTick(R) {
    const p = this.player, S = RED.axe, e = R.id != null ? this.enemyById(R.id) : null;
    if (e && !e.dead) { R.x = r2(e.x); R.z = r2(e.z); } else if (R.id != null) R.id = null;
    if (R.go) { if (!p.dash) { this.axeBurst(R, p.x, p.z); this.rkEnd(); } return; }
    if (this.time >= R.land && this.time >= R.beat) {
      const first = !R.beat; R.beat = this.time + S.every; let n = 0; if (first) this.drawIn(R.x, R.z, GATHER.berserker.r, R.slot); // (2.106.0) the chain goes round them as it lands (sim/gather.js)
      for (const o of this.sigRingFoes(R.x, R.z, S.r)) { this.hitEnemy(o, R.dmg * (first ? S.share * 2.5 : S.share), { source: R.slot }); n++; if (!o.dead && !heavy(o)) { const g = dist(o.x, o.z, R.x, R.z); if (g > 1.2) { o.kx = ((R.x - o.x) / g) * 5; o.kz = ((R.z - o.z) / g) * 5; } } }
      this.emit('sig', { k: first ? 'bite' : 'grind', slot: R.slot, sig: 'axe', x: R.x, z: R.z, radius: S.r, n });
    }
    if (this.time >= R.until) { this.axeBurst(R, R.x, R.z, 0.55); this.rkEnd(); }
  },
  axeBurst(R, x, z, share = 1) {
    const S = RED.axe; let n = 0;
    for (const o of this.sigRingFoes(x, z, S.burstR)) { n++; this.hitEnemy(o, R.dmg * S.burst * share, { source: R.slot, heavy: true }); if (!o.dead && !heavy(o)) this.launch(o, S.air); }
    if (share === 1) { this.sigBlood(Math.min(3, n)); this.pathGround([[r2(x), r2(z)]], 3.6, R.dmg, R.slot); this.rkAfter(R.slot, R.dmg * S.burst, { x: r2(x), z: r2(z), r: S.burstR }); }
    this.emit('sig', { k: 'burst', slot: R.slot, sig: 'axe', x: r2(x), z: r2(z), radius: S.burstR, n, own: share === 1 });
  },
  // ---- D: the leap, and what it leaves
  castComet(slot, def, x, z, a, dmg, range) {
    const p = this.player, S = RED.comet, r = def.radius || 5.4, L = Math.min(range, dist(x, z, p.x, p.z)), end = this.clampToArena(p.x + dCos(a) * L, p.z + dSin(a) * L, p.radius);
    p.facing = a; p.moveTarget = null;
    const tele = { id: this.nextId++, kind: 'circle', friendly: true, x: end.x, z: end.z, dir: 0, radius: r, t: 0, dur: S.dur, parryable: false, soft: true };
    this.telegraphs.push(tele);
    p.leap = { t: 0, dur: S.dur, sx: p.x, sz: p.z, ex: end.x, ez: end.z, dmg, radius: r, stun: S.stun, launch: S.air, slot, comet: dmg, burn: 0, fx2: 'demonleap', tele };
    this.emit('cast', { slot, fx: 'leap', x: p.x, z: p.z, ex: end.x, ez: end.z });
    this.emit('fx2', { fx: 'demonleap', x: p.x, z: p.z, ex: end.x, ez: end.z, radius: r, dur: S.dur });
  },
  /** (leapLand) */
  cometLand(lp) {
    const p = this.player, S = RED.comet; this.sigBlood(Math.min(6, this.sigRingFoes(p.x, p.z, lp.radius).length));
    p.sigRe = { slot: lp.slot, until: this.time + S.wait, comet: { x: p.x, z: p.z, dmg: lp.comet } };
  },
  cometErupt(re) {
    const C = re.comet, S = RED.comet, p = this.player; p.sigRe = null; p.castLock = 0.1; let n = 0;
    for (const e of this.sigRingFoes(C.x, C.z, S.r)) { n++; this.hitEnemy(e, C.dmg * S.again, { source: re.slot, heavy: true }); if (!e.dead && !heavy(e)) { const g = Math.max(0.1, dist(e.x, e.z, C.x, C.z)); this.stun(e, 0.4); e.kx = ((e.x - C.x) / g) * S.push; e.kz = ((e.z - C.z) / g) * S.push; } }
    this.emit('sig', { k: 'erupt', slot: re.slot, sig: 'comet', x: r2(C.x), z: r2(C.z), radius: S.r, n });
    return true;
  },
  // ---- T: the Limit Break
  /** Its thirty seconds are up, or T was pressed again: the oath goes out in a wave. */
  oathEnd() {
    const p = this.player; if (!p.frenzyOn) return;
    p.frenzyOn = false; p.oathUntil = 0;
    this.emit('buffEnd', { name: 'Crimson Oath' });
    if (this.job3Oathbreak) this.job3Oathbreak(this.time - (p.j3oathAt ?? this.time));
  },
};
