// (2.10.0) The Rogue's own keys, remade (docs/design/kits-8-strings-evolve.md, section 3c), as the Archer's and the
// Warrior's were. Whirl of Blades (a ring round you) and Twin Fangs (a cone) were shapes; each is a thief's trick now,
// and each rewards reading the enemy (the wind-ups every attack shows, P8) and where it is looking.
//
//   Pickpocket (R, slot x; was Whirl of Blades). Slip past the enemy nearest where you aim, cutting it as you go, and
//     come up behind it. Catch it in the middle of a wind-up and you lift the blow out of its hands: its attack comes to
//     nothing (a boss's still lands: it only lets you copy it), and for 6 seconds you hold the stolen blow. Press again
//     to throw it at the enemy nearest where you aim, more than twice as hard as the cut (a red blow, three times).
//     The Assassin keeps her Whirl of Blades: her rhythm is built on it (sim/chains.js, Bloodwheel).
//   Shadow Swap (S, slot c; was Twin Fangs). Throw a dagger: it sticks in the first enemy it meets, or in what stops it,
//     or the ground at 11 m. For 4 seconds, press again to trade places with it: with an enemy, you stand where it stood
//     and it stands where you stood, turned away from you, dazed (your next blow is from behind); with the dagger in
//     the ground, you are there. Too heavy to move, a boss: you step to its back instead.
import { dAtan2, dCos, dSin, dHypot } from './dmath.js';
import { rayHit } from './archerkit.js';

const dist = (ax, az, bx, bz) => dHypot(ax - bx, az - bz);
const heavy = (e) => !!(e.def.boss || e.def.heavy || e.def.dummy);

export const PICK = { reach: 7, dash: 0.16, width: 1.4, stagger: 0.8, holdFor: 6, blow: 2.2, red: 3, throwReach: 12, miss: 6 };
export const SWAP = { range: 11, catch: 0.9, lasts: 4, first: 0.6, swap: 0.6, daze: 0.7 };
// (2.13.2) the base kit's tricks: Fan of Knives' knives ripped back, Flying Dagger's mark; and the job upgrades
// (sim/evolve.js): Sleight of Hand (the thrown blow cuts its whole line), Shatter (it bursts round the target), Swap Back
// (a second swap, home), Shadow Mark (the swapped enemy's next blows are sure crits)
export const RIP = { lasts: 3, share: 0.6, pull: 2.5 };
export const MARK = { lasts: 4 };
export const ROGUE_UP = { lineW: 1.2, burstR: 3, burstShare: 0.5, backFor: 2, markN: 3, markFor: 5 };

export const rogueKitMethods = {
  // ---- Pickpocket
  castPick(slot, def, x, z, a, dmg, range, say) {
    const p = this.player;
    let t = null, best = 1e9;
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn' || dist(e.x, e.z, p.x, p.z) > PICK.reach + e.radius) continue;
      const d = dist(e.x, e.z, x, z);
      if (d < best) { best = d; t = e; }
    }
    let end;
    if (t) {
      // up behind it: on the far side from where you start
      const away = dAtan2(t.z - p.z, t.x - p.x), stand = t.radius + p.radius + 0.4;
      end = this.clampToArena(t.x + dCos(away) * stand, t.z + dSin(away) * stand, p.radius);
    } else end = this.clampToArena(p.x + dCos(a) * PICK.miss, p.z + dSin(a) * PICK.miss, p.radius); // no one near: a slip toward your aim
    this.stepShadow(p.x, p.z, a); // (2.42.0) a Shadowdancer's step
    p.dash = { t: 0, dur: PICK.dash, sx: p.x, sz: p.z, ex: end.x, ez: end.z, hit: new Set(), dmg: 0, refunded: true, slot, frost: 0, deflect: false, width: 0, empower: null };
    p.moveTarget = null;
    if (!t) { say('cast', { tx: end.x, tz: end.z }); return; }
    const winding = t.state === 'windup' && t.atk;
    const atk = winding || null; // (2.16.8) kept from before the hit: a hit that starts a boss's phase change clears its blow
    this.hitEnemy(t, dmg, { source: slot });
    if (winding && !t.dead) {
      // its blow, lifted: a red (unparryable) or heavy one is worth more
      const red = atk.parryable === false;
      if (!t.def.boss) { this.stun(t, PICK.stagger); this.emit('stagger', { x: t.x, z: t.z, id: t.id }); }
      p.stolen = { slot, until: this.time + PICK.holdFor, dmg: dmg * (red ? PICK.red : PICK.blow), name: atk.name || 'its blow', red };
      p.sigRe = { slot, until: this.time + PICK.holdFor, stolen: true };
      if (p.spec === 'corsair' && this.pathOf(slot)) { p.sureSix = true; this.emit('path', { k: 'luck', spec: 'corsair', x: p.x, z: p.z }); } // (2.42.0) Stolen Luck
      say('steal', { tx: t.x, tz: t.z, id: t.id, red, name: p.stolen.name });
    } else say('cast', { tx: end.x, tz: end.z, id: t.id });
  },
  /** Press again with a blow in hand: thrown back at the enemy nearest where you aim. */
  pickThrow(slot, x, z) {
    const p = this.player, S = p.stolen;
    p.sigRe = null;
    if (!S) return false;
    p.stolen = null;
    let t = null, best = 1e9;
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn' || dist(e.x, e.z, p.x, p.z) > PICK.throwReach + e.radius) continue;
      const d = Number.isFinite(x) ? dist(e.x, e.z, x, z) : dist(e.x, e.z, p.x, p.z);
      if (d < best) { best = d; t = e; }
    }
    if (!t) { this.emit('sig', { k: 'miss', slot, sig: 'pick', x: p.x, z: p.z }); return true; }
    const tx = t.x, tz = t.z;
    if (this.evoOn(slot, 'sleight')) { // (2.13.2) Sleight of Hand (2nd Job): everything on the way is cut too
      const L = dist(tx, tz, p.x, p.z) || 1, c = (tx - p.x) / L, s = (tz - p.z) / L;
      for (const o of this.enemies) {
        if (o === t || o.dead || o.state === 'spawn') continue;
        const rx = o.x - p.x, rz = o.z - p.z, along = rx * c + rz * s;
        if (along < 0 || along > L || Math.abs(-rx * s + rz * c) > ROGUE_UP.lineW + o.radius) continue;
        this.hitEnemy(o, S.dmg * 0.5, { source: slot });
      }
    }
    this.hitEnemy(t, S.dmg, { source: slot, heavy: true });
    if (!t.dead && !heavy(t)) this.stun(t, 0.5);
    if (this.evoOn(slot, 'shatter')) { // (2.13.2) Shatter (3rd Job): it bursts round where it lands
      for (const o of this.enemies) if (o !== t && !o.dead && o.state !== 'spawn' && dist(o.x, o.z, tx, tz) <= ROGUE_UP.burstR + o.radius) this.hitEnemy(o, S.dmg * ROGUE_UP.burstShare, { source: slot });
      this.emit('sig', { k: 'shatter', slot, sig: 'pick', x: tx, z: tz, r: ROGUE_UP.burstR });
    }
    this.emit('sig', { k: 'return', slot, sig: 'pick', x: p.x, z: p.z, tx, tz, id: t.id, red: S.red });
    return true;
  },

  // ---- Shadow Swap
  castSwap(slot, def, x, z, a, dmg, range, say) {
    const p = this.player, c = dCos(a), s = dSin(a), reach = SWAP.range;
    const wall = rayHit(this.obstacles, this.radius, p.x, p.z, c, s, reach);
    const far = wall ? wall.t : reach;
    let t = null, td = far;
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn') continue;
      const rx = e.x - p.x, rz = e.z - p.z, along = rx * c + rz * s;
      if (along < 0 || along > td + e.radius || Math.abs(-rx * s + rz * c) > SWAP.catch + e.radius) continue;
      t = e; td = along;
    }
    const ax = t ? t.x : p.x + c * far, az = t ? t.z : p.z + s * far;
    if (t) this.hitEnemy(t, dmg * SWAP.first, { source: slot });
    p.dagger = { slot, x: ax, z: az, eid: t && !t.dead ? t.id : null, until: this.time + SWAP.lasts, dmg };
    p.sigRe = { slot, until: this.time + SWAP.lasts, dagger: true };
    say('cast', { tx: ax, tz: az, id: t ? t.id : null, wall: !t && !!wall });
  },
  daggerTick() {
    const p = this.player, D = p && p.dagger;
    if (!D) return;
    if (D.eid != null) { const e = this.enemyById(D.eid); if (e && !e.dead) { D.x = e.x; D.z = e.z; } else D.eid = null; }
    if (p.dead || this.time > D.until) { p.dagger = null; if (p.sigRe && p.sigRe.dagger) p.sigRe = null; }
  },
  /** Press again: trade places with it. */
  swapNow(slot) {
    const p = this.player, D = p.dagger;
    p.sigRe = null;
    if (!D) return false;
    p.dagger = null;
    const e = D.eid != null ? this.enemyById(D.eid) : null, fx = p.x, fz = p.z;
    if (p.spec === 'assassin') p.evadeT = Math.max(p.evadeT || 0, 0.45); // (2.16.8) the swap: Slip (world.js SLIP)
    let tx = D.x, tz = D.z;
    if (e && !e.dead && !heavy(e)) {
      // you stand where it stood; it stands where you stood, turned away from you, dazed: its back is yours
      tx = e.x; tz = e.z;
      const to = this.clampToArena(fx, fz, e.radius);
      e.x = to.x; e.z = to.z; e.kx = e.kz = 0;
      e.facing = dAtan2(e.z - tz, e.x - tx); // looking away from where you are now
      this.hitEnemy(e, D.dmg * SWAP.swap, { source: slot });
      if (!e.dead) this.stun(e, SWAP.daze);
    } else if (e && !e.dead) {
      // too heavy to move: you step to its back
      const back = (e.facing || 0) + Math.PI, stand = e.radius + p.radius + 0.4;
      tx = e.x + dCos(back) * stand; tz = e.z + dSin(back) * stand;
      this.hitEnemy(e, D.dmg * SWAP.swap, { source: slot });
    }
    const at = this.clampToArena(tx, tz, p.radius);
    p.x = p.px = at.x; p.z = p.pz = at.z; p.dash = null; p.moveTarget = null;
    if (this.pushOut) this.pushOut(p, p.radius);
    if (e && !e.dead) p.facing = dAtan2(e.z - p.z, e.x - p.x);
    if (e && !e.dead && this.evoOn(slot, 'mark')) this.markSure(e); // (2.13.2) Shadow Mark (3rd Job)
    if (!D.back && this.evoOn(slot, 'back')) this.wayBack(slot, fx, fz); // (2.13.2) Swap Back (2nd Job)
    this.stepShadow(fx, fz, dAtan2(p.z - fz, p.x - fx)); // (2.42.0) a Shadowdancer's step
    this.pathSwap(slot, D.dmg, fx, fz, e); // (2.42.0) sim/pathkit.js
    this.emit('sig', { k: 'swap', slot, sig: 'swap', x: fx, z: fz, tx: p.x, tz: p.z, id: e ? e.id : null });
    return true;
  },
  /** (2.82.0) the Rogue's two upgrades of S, for whichever S she has. */
  markSure(e) { e.critMarkN = ROGUE_UP.markN; e.critMarkT = this.time + ROGUE_UP.markFor; e.critMarkPid = this.cur.pid; },
  wayBack(slot, x, z) { const p = this.player; p.swapBack = { x, z, until: this.time + ROGUE_UP.backFor }; p.sigRe = { slot, until: this.time + ROGUE_UP.backFor, back: true }; },
  /** (2.13.2) Swap Back: home to where the swap took you from. */
  swapHome(slot) {
    const p = this.player, B = p.swapBack;
    p.sigRe = null; p.swapBack = null;
    if (!B || this.time > B.until) return false;
    const fx = p.x, fz = p.z, at = this.clampToArena(B.x, B.z, p.radius);
    p.x = p.px = at.x; p.z = p.pz = at.z; p.dash = null; p.moveTarget = null;
    if (this.pushOut) this.pushOut(p, p.radius);
    this.emit('sig', { k: 'swap', slot, sig: 'swap', x: fx, z: fz, tx: p.x, tz: p.z, home: true });
    return true;
  },
  /** (2.13.2) Fan of Knives: the knives stay in what they hit (marked), ready to be ripped back. */
  knivesIn(slot, radius) {
    const p = this.player, until = this.time + RIP.lasts;
    let n = 0;
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn' || dist(e.x, e.z, p.x, p.z) > radius + e.radius) continue;
      e.knifeT = until; e.knifePid = this.cur.pid; n++;
    }
    if (n) p.sigRe = { slot, until, rip: true };
  },
  /** Press again: every knife ripped back, striking its enemy again and dragging it toward you. */
  ripKnives(slot) {
    const p = this.player, dmg = this.abilityDamage ? this.abilityDamage(slot) : 0;
    p.sigRe = null;
    let n = 0;
    for (const e of this.enemies) {
      if (e.dead || !(e.knifeT > this.time) || e.knifePid !== this.cur.pid) continue;
      e.knifeT = 0;
      this.hitEnemy(e, dmg * RIP.share, { source: slot });
      if (!e.dead && !heavy(e)) {
        const d = dist(e.x, e.z, p.x, p.z) || 1, go = Math.min(RIP.pull, Math.max(0, d - p.radius - e.radius - 0.3));
        const at = this.clampToArena(e.x - ((e.x - p.x) / d) * go, e.z - ((e.z - p.z) / d) * go, e.radius);
        e.x = at.x; e.z = at.z;
      }
      this.emit('sig', { k: 'rip', slot, sig: 'knives', x: p.x, z: p.z, tx: e.x, tz: e.z, id: e.id });
      n++;
    }
    return n > 0 || true;
  },
};
