// (2.9.0) The Warrior's own keys, remade (docs/design/kits-8-strings-evolve.md, section 3b), as the Archer's were. Ko Ko,
// 20 December 2026: "please do not make up for the weaknesses of unsatisfying skills by merely increasing the damage ...
// some skills should be able to cause unique effects". Rising Cut (a cone that staggered) and Groundbreaker (a ring
// round you) were shapes; each is now a thing a Warrior does with his weight, and a choice of where.
//
//   Earthsplitter (R, slot x; was Rising Cut). The blade goes into the ground and you walk with it, carving a fissure
//     behind you (slower on your feet), for up to 2.2 seconds. Press again (or when the time is up) and the whole
//     fissure erupts at once, end to end: everything on it is struck and thrown off its feet. You draw the shape: a
//     line through a pack, a hook round one, a short stab where you stand (not moving at all, it bursts round you).
//     As you carve, the crack snares what it passes beside (held fast until it erupts): carving gathers the pack.
//   Flail Swing (S, slot c; was Groundbreaker). Seize the enemy nearest where you aim (within reach) and swing it round
//     you for a moment, a club made of your foe: whatever it strikes is struck and knocked away. Press again and it is
//     thrown where you aim, through whatever is in its way (as the Berserker's kick flies). Something too heavy to lift
//     takes a heaving blow instead.
import { dAtan2, dCos, dSin, dHypot } from './dmath.js';

const dist = (ax, az, bx, bz) => dHypot(ax - bx, az - bz);
const segDist = (x, z, ax, az, bx, bz) => {
  const vx = bx - ax, vz = bz - az, L2 = vx * vx + vz * vz;
  const t = L2 > 1e-6 ? Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / L2)) : 0;
  return dHypot(x - (ax + vx * t), z - (az + vz * t));
};
const r2 = (v) => Math.round(v * 100) / 100;

// (2.15.4) Ko Ko: "i don't like how berserker's r seems to slow himself, if anything it should give movement speed";
// "make sure skills do not slow players without a good reason". Carving, you go 15% faster (`haste`); `slow` is gone.
export const FISSURE = { lasts: 2.2, haste: 0.15, step: 0.6, max: 24, width: 3.6, stun: 0.7, still: 3, snare: 0.85, drive: 4, driveShare: 0.5 }; // (drive: the blade going in reaches as far as Rising Cut's cut did, for half) // (width: rock breaks up 1.8 m either side of the crack: a fight is beside you, not under your feet)
// (2.13.0) the job upgrades (sim/evolve.js): Aftershock's second eruption, Upheaval's launch, Gathering Swing's draw, Crash Landing's burst
export const WARRIOR_UP = { after: 0.6, afterShare: 0.5, upAir: 1.0, gatherR: 7, gatherSpeed: 4, crashR: 3, crashShare: 0.6, crashAir: 0.8 };
export const FLAIL = { reach: 4, r: 2.3, spin: 13, lasts: 0.8, hitR: 1.1, share: 0.8, knock: 5, knockStun: 0.4, first: 0.2, fly: 10, heave: 1.4 }; // (its damage in the swing and the throw, as Groundbreaker's was in everything round you: a grab that killed left nothing to swing)
/** Too heavy to swing: a boss, a heavy foe, the training dummy. */
const heavy = (e) => !!(e.def.boss || e.def.heavy || e.def.dummy);

export const warriorKitMethods = {
  // ---- Earthsplitter
  castFissure(slot, def, x, z, a, dmg, range, say) {
    const p = this.player;
    // the blade going in is a blow of its own, round your feet: the press lands at once (the eruption is the reward for the carving)
    for (const e of this.enemies) if (!e.dead && e.state !== 'spawn' && dist(e.x, e.z, p.x, p.z) <= FISSURE.drive + e.radius) this.hitEnemy(e, dmg * FISSURE.driveShare, { source: slot });
    p.fissure = { slot, dmg, pts: [[r2(p.x), r2(p.z)]], until: this.time + FISSURE.lasts };
    p.sigRe = { slot, until: this.time + FISSURE.lasts, fissure: true };
    say('cast');
  },
  /** Each step: the fissure follows the hero's feet; when its time is up, it erupts. */
  fissureTick() {
    const p = this.player, F = p && p.fissure;
    if (!F) return;
    if (p.dead) { p.fissure = null; return; }
    const [lx, lz] = F.pts[F.pts.length - 1];
    if (F.pts.length < FISSURE.max && dist(p.x, p.z, lx, lz) >= FISSURE.step) F.pts.push([r2(p.x), r2(p.z)]);
    // the crack snares what it passes beside: held fast in the broken ground until it erupts (carving through a pack
    // gathers it on the line, and keeps it off you). Never a boss.
    const left = Math.max(0.1, F.until - this.time + 0.1), [ax, az] = F.pts[Math.max(0, F.pts.length - 2)];
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn' || e.def.boss || e.def.dummy) continue;
      if (segDist(e.x, e.z, ax, az, p.x, p.z) > FISSURE.width / 2 + e.radius) continue;
      if (!(F.held || (F.held = [])).includes(e.id)) { F.held.push(e.id); this.emit('sig', { k: 'snare', slot: F.slot, sig: 'fissure', x: e.x, z: e.z, id: e.id }); }
      e.slowT = Math.max(e.slowT || 0, left); e.slow = Math.max(e.slow || 0, FISSURE.snare); if (this.lightSlow) this.lightSlow(e);
    }
    if (this.time >= F.until) this.fissureErupt();
  },
  /** The whole fissure at once (press again, or its time up): everything on it struck and thrown down. */
  fissureErupt(again = null) {
    const p = this.player, F = again || p.fissure;
    if (!F) return false;
    if (!again) { p.fissure = null; if (p.sigRe && p.sigRe.fissure) p.sigRe = null; }
    const [lx, lz] = F.pts[F.pts.length - 1];
    const all = again ? F.pts : dist(p.x, p.z, lx, lz) > 0.2 ? F.pts.concat([[r2(p.x), r2(p.z)]]) : F.pts; // (to your feet: the last stretch too)
    const pts = all.length > 1 ? all : null;
    let n = 0;
    const struck = []; // (2.42.0) for the path's own word (sim/pathkit.js)
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn') continue;
      if (!again && F.held && F.held.includes(e.id) && !e.def.boss) { e.slowT = 0; e.slow = 0; } // let go (the eruption throws them down instead)
      let on = false;
      if (pts) { for (let i = 1; i < pts.length && !on; i++) on = segDist(e.x, e.z, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]) <= FISSURE.width / 2 + e.radius; }
      else on = dist(e.x, e.z, again ? F.pts[0][0] : p.x, again ? F.pts[0][1] : p.z) <= FISSURE.still + e.radius; // you never moved: it bursts round where you stand
      if (!on) continue;
      this.hitEnemy(e, F.dmg * (F.share || 1), { source: F.slot, heavy: true });
      if (!e.dead && !e.def.boss && !e.def.dummy) { if (this.evoOn(F.slot, 'upheaval')) this.launch(e, WARRIOR_UP.upAir); else this.stun(e, FISSURE.stun); } // (2.13.0) Upheaval (3rd Job): up instead of down
      n++; struck.push(e);
    }
    this.pathErupt(F, pts || [again ? F.pts[0] : [r2(p.x), r2(p.z)]], struck);
    // (2.13.0) Aftershock (2nd Job): the same line again, a moment later, for half
    if (!F.after && this.evoOn(F.slot, 'aftershock')) this.delayed.push({ t: WARRIOR_UP.after, kind: 'jobAftershock', pid: this.cur.pid, F: { slot: F.slot, dmg: F.dmg, pts: pts || [[r2(p.x), r2(p.z)]], share: WARRIOR_UP.afterShare, after: true } });
    this.emit('sig', { k: 'erupt', slot: F.slot, sig: 'fissure', x: again ? F.pts[0][0] : p.x, z: again ? F.pts[0][1] : p.z, pts: pts || undefined, radius: pts ? undefined : FISSURE.still, n, again: again ? true : undefined });
    return true;
  },

  // ---- Flail Swing
  castFlail(slot, def, x, z, a, dmg, range, say) {
    const p = this.player;
    let t = null, best = 1e9;
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn' || dist(e.x, e.z, p.x, p.z) > FLAIL.reach + e.radius) continue;
      const d = dist(e.x, e.z, x, z);
      if (d < best) { best = d; t = e; }
    }
    if (!t) { p.cd[slot] = Math.min(p.cd[slot] || 0, 0.5); say('miss'); return; } // nothing in reach: no wait to speak of
    if (heavy(t)) {
      // too heavy to lift: you heave at it instead, one great blow
      if (this.pathHeave(slot, t, dmg)) { say('heave', { tx: t.x, tz: t.z, id: t.id, path: true }); return; } // (2.42.0) each path's own answer (sim/pathkit.js)
      this.hitEnemy(t, dmg * FLAIL.heave, { source: slot, heavy: true });
      say('heave', { tx: t.x, tz: t.z, id: t.id });
      return;
    }
    this.hitEnemy(t, dmg * FLAIL.first, { source: slot });
    if (t.dead) { say('grab', { tx: t.x, tz: t.z, id: t.id }); return; }
    this.stun(t, FLAIL.lasts + 0.4);
    t.kx = t.kz = 0;
    p.flail = { slot, dmg, id: t.id, ang: dAtan2(t.z - p.z, t.x - p.x), until: this.time + FLAIL.lasts, hit: [t.id], aim: a };
    p.sigRe = { slot, until: this.time + FLAIL.lasts, flail: true };
    say('grab', { tx: t.x, tz: t.z, id: t.id });
  },
  /** Each step: round it goes, a club of your foe; what it strikes is struck and knocked away. Its time up, it is thrown. */
  flailTick(dt) {
    const p = this.player, F = p && p.flail;
    if (!F) return;
    const e = this.enemyById(F.id);
    if (!e || e.dead || p.dead) { p.flail = null; if (p.sigRe && p.sigRe.flail) p.sigRe = null; return; }
    F.ang += FLAIL.spin * dt;
    if (this.evoOn(F.slot, 'gather')) { // (2.13.0) Gathering Swing (2nd Job): the pack is drawn into the swing
      for (const o of this.enemies) {
        if (o === e || o.dead || o.state === 'spawn' || o.def.boss || o.def.dummy || o.def.heavy) continue;
        const d = dist(o.x, o.z, p.x, p.z);
        if (d > WARRIOR_UP.gatherR + o.radius || d < FLAIL.r) continue;
        const go = Math.min(d - FLAIL.r, WARRIOR_UP.gatherSpeed * dt), at = this.clampToArena(o.x - ((o.x - p.x) / d) * go, o.z - ((o.z - p.z) / d) * go, o.radius);
        o.x = at.x; o.z = at.z;
      }
    }
    const to = this.clampToArena(p.x + dCos(F.ang) * FLAIL.r, p.z + dSin(F.ang) * FLAIL.r, e.radius);
    e.x = to.x; e.z = to.z; e.kx = e.kz = 0;
    for (const o of this.enemies) {
      if (o === e || o.dead || o.state === 'spawn' || F.hit.includes(o.id) || dist(o.x, o.z, e.x, e.z) > FLAIL.hitR + o.radius + e.radius * 0.5) continue;
      F.hit.push(o.id);
      this.hitEnemy(o, F.dmg * FLAIL.share, { source: F.slot });
      if (!o.dead && !o.def.boss && !o.def.dummy) {
        const d = dist(o.x, o.z, p.x, p.z) || 1;
        o.kx = ((o.x - p.x) / d) * FLAIL.knock * 3; o.kz = ((o.z - p.z) / d) * FLAIL.knock * 3;
        this.stun(o, FLAIL.knockStun);
      }
      this.emit('sig', { k: 'struck', slot: F.slot, sig: 'flail', x: o.x, z: o.z, id: o.id });
    }
    if (this.time >= F.until) this.flailThrow(null, null);
  },
  /** (2.13.0) Crash Landing (3rd Job): the thrown foe bursts where it comes down, throwing what is round it into the air. */
  flailCrash(e, T) {
    for (const o of this.enemies) {
      if (o === e || o.dead || o.state === 'spawn' || dist(o.x, o.z, e.x, e.z) > WARRIOR_UP.crashR + o.radius) continue;
      this.hitEnemy(o, T.dmg * WARRIOR_UP.crashShare, { source: T.slot });
      if (!o.dead) this.launch(o, WARRIOR_UP.crashAir);
    }
    if (!e.dead) this.launch(e, WARRIOR_UP.crashAir);
    this.emit('sig', { k: 'crashland', slot: T.slot, sig: 'flail', x: e.x, z: e.z, r: WARRIOR_UP.crashR });
  },
  /** Let go: it flies the way you aim (or the way it was going), through whatever is in its way. */
  flailThrow(x, z) {
    const p = this.player, F = p.flail;
    if (!F) return false;
    p.flail = null;
    if (p.sigRe && p.sigRe.flail) p.sigRe = null;
    const e = this.enemyById(F.id);
    if (!e || e.dead) return true;
    const a = Number.isFinite(x) && dist(x, z, p.x, p.z) > 0.3 ? dAtan2(z - p.z, x - p.x) : F.aim;
    const cos = dCos(a), sin = dSin(a);
    // from the front of the swing, out along the throw
    const from = this.clampToArena(p.x + cos * 1.4, p.z + sin * 1.4, e.radius);
    e.x = from.x; e.z = from.z;
    this.stun(e, 0.5 + FLAIL.fly / 24);
    (this.sigThrown = this.sigThrown || []).push({ id: e.id, pid: this.cur.pid, cos, sin, left: FLAIL.fly, dmg: F.dmg, slot: F.slot, hit: new Set(F.hit), crash: this.evoOn(F.slot, 'crash') || undefined });
    this.emit('sig', { k: 'throw', slot: F.slot, sig: 'flail', x: e.x, z: e.z, tx: e.x + cos * FLAIL.fly, tz: e.z + sin * FLAIL.fly, id: e.id });
    return true;
  },
};
