// (2.68.0) The pace of Q, and weaving. Ko Ko, 26 December 2026: "The cooldown between q too short as well, forcing competitive players to spam the keys which can get tiring -> have longer cooldown with
// cast time, but allow ways to cancel the cast time with animation cancels which players love ... perhaps most/ all skills can animation cancel with e, and this can apply to all classes, with the
// players who main slower classes (longer channel time) benefitting the most from this mechanic".
//
//   The pace     Q came back in 0.2 to 0.35 s for everyone: four presses a second. It now has a swing's rhythm of its own, slower the heavier the kit (Q_PACE), and each press deals the more for it
//                (Q_WEIGHT, fitted with test/bench-dps.mjs so that no kit gained or lost by it).
//   Weaving      E cuts short whatever the hero is in the middle of. A skill still being cast goes off at once and the dash follows; the recovery after a skill is gone; Falling Slam lands where he is;
//                and Q's rhythm starts at once. The first skill straight after an E has no cast time either. What is saved is the wait and nothing else, so the longer a kit's casts, the more E gives it.
//   The press    a skill pressed a moment too early (another still going, or the last instant of its wait) is kept and goes off as soon as it can, so weaving is a matter of rhythm and not of luck.
import { on, M_QPACE, M_QWEIGHT } from './menderpaths.js';
import { baseLinked } from './signature.js';

export const WEAVE = { after: 0.5, keep: 0.4 };
/**
 * (2.105.0) Ko Ko, 30 December 2026: "no q skill should have less than 0.5 second cooldown even in bossing form, it becomes ridiculous to have to spam the skill so many times a second. but that doesn't mean q should drop its dps". Whatever hands Q
 * back sooner (a reset, a cancel, a follow-up, a Limit Break), one of a hero's own never follows another within this long. The five kits that were quicker had their Q_WEIGHT raised by as much (test/qfloor.test.mjs).
 */
export const Q_LEAST = 0.5;
export const Q_PACE = { warrior: 0.6, archer: 0.5, rogue: 0.5, mage: 0.56, berserker: 0.58, bulwark: 0.72, samurai: 0.5, sharpshooter: 0.54, windrunner: 0.5, grovekeeper: 0.54, assassin: 0.5, shadowdancer: 0.5, corsair: 0.5, pyromancer: 0.56, frostbinder: 0.52, leymage: 0.6, ...on(M_QPACE) };
export const Q_WEIGHT = { warrior: 1.12, archer: 1.12, rogue: 1.2, mage: 1.16, berserker: 1.18, bulwark: 1.24, samurai: 1.08, sharpshooter: 1.3, windrunner: 1.15, grovekeeper: 1.15, assassin: 1.17, shadowdancer: 1.18, corsair: 1.75, pyromancer: 1.2, frostbinder: 1.31, leymage: 1.15, ...on(M_QWEIGHT) };
const paceOf = (T, p, cls) => T[p.spec] ?? T[cls];

export const weaveMethods = {
  /** Seconds from one Q to the next. */
  qPace() { return paceOf(Q_PACE, this.player, this.cls) || 0.5; },
  /** (2.105.0) Is it still too soon after her last Q for another? */
  qSoon() { const p = this.player; return p.qLast > -1 && this.time < p.qLast + Q_LEAST - 1e-6 && this.time >= p.qLast; },
  /** (each step, and after every cast) whatever set her Q ready, it waits its half second out. */
  qHold() { const p = this.player; if (this.qSoon()) p.cd.q = Math.max(p.cd.q || 0, p.qLast + Q_LEAST - this.time); },
  /** What each Q deals for its slower rhythm. */
  qWeight() { return paceOf(Q_WEIGHT, this.player, this.cls) || 1; },
  /** Nothing the hero is in the middle of but a cast or a skill's plain recovery (E may cut those, never a dash, a held skill, a heavy blow or a dance). */
  weaveFree() { const p = this.player; return !p.dash && !p.leap && !p.hold && !p.channel && !p.spin && !p.sigHeavy && !p.round && !p.sigWalk && !p.sigDraw && !p.requiem && !p.verdict && !(p.sealT > 0 && p.sealSlot === 'e'); },
  /** (castAbility, before an E the player pressed) what it cuts short: the cast goes off now, the slam lands now, the recovery is over. */
  weaveIn() {
    const p = this.player, def = this.kit.e;
    if (!def || def.passive || p.dead || p.heldT > 0 || p.cd.e > 0 || !this.abilityUnlocked('e') || (p.mp || 0) < this.manaCost('e')) return;
    const C = p.casting, was = { paid: this.castPaid, aim: this.aimedId };
    let slot = null, saved = 0;
    if (C && C.slot !== 'e') {
      slot = C.slot; saved = C.t; C.t = 0;
      try { this.castTick(p, 0); } finally { this.castPaid = was.paid; this.aimedId = was.aim; }
    } else if (p.leap && (p.leap.qFin || p.leap.weave)) { slot = p.leap.slot; saved = Math.max(0, p.leap.dur - p.leap.t); this.leapLand(p.leap); }
    if (p.dash && p.dash.stride) p.dash = null; // (2.77.4) the step a swing takes forward (signature.js strideIn) is not in the way of an E
    if (p.castLock > 0.05 && this.weaveFree() && p.recSlot && p.recSlot !== 'e' && this.time - p.recAt < 1) { slot = slot || p.recSlot; saved += p.castLock; p.castLock = 0; }
    if (slot) p.wove = { slot, saved, at: this.time }; // (2.77.1: it was called p.woven, which is where the Loom keeps what you have woven: one E in the middle of a skill took every thread off, and the save kept it so)
  },
  /** (castAbility, once a skill the player pressed went off) an E opens the next skill, and Q's rhythm; any other skill leaves a recovery that E may cut. */
  weaveAfter(slot) {
    const p = this.player;
    if (slot !== 'e') { p.recSlot = slot; p.recAt = this.time; return; }
    const cut = p.wove && this.time - p.wove.at < 0.05 ? p.wove : null, early = p.cd.q > 0 && p.cd.q <= this.qPace() && this.time - (p.qAt ?? -9) < 1;
    p.wove = null;
    if (early) p.cd.q = 0;
    p.weaveUntil = this.time + (p.dash ? p.dash.dur : p.leap ? p.leap.dur : 0) + WEAVE.after;
    if (cut || early) this.emit('weave', { slot: cut ? cut.slot : 'q', saved: cut ? cut.saved : 0, x: p.x, z: p.z, hero: this.cur ? this.cur.pid : 0 });
  },
  /** (castBegin) the first skill straight after an E: no cast time. */
  weaveOut(slot) {
    const p = this.player;
    if (slot === 'e' || !(p.weaveUntil > this.time)) return false;
    p.weaveUntil = 0;
    this.emit('weave', { slot, saved: this.castTimeOf(slot), out: true, x: p.x, z: p.z, hero: this.cur ? this.cur.pid : 0 });
    return true;
  },
  /** A press that came a moment too early: kept (true), to go off as soon as it can. */
  pressKeep(c) {
    const p = this.player, s = c.slot, def = this.kit && this.kit[s];
    if (!def || def.passive || c.hold || c.kept || p.dead || p.heldT > 0 || p.hold || p.sigWalk || p.sigRe || !this.abilityUnlocked(s)) return false;
    if (p.sigHeavy || (p.sigLink && this.time <= p.sigLink.until && ((def.linkFrom && def.linkFrom.includes(p.sigLink.slot)) || baseLinked(p.sigLink.slot, s)))) return false; // (a heavy blow, or a chain's next link: sim/signature.js has rules of its own)
    const cd = p.cd[s] || 0;
    if (cd > WEAVE.keep) return false;
    if (s === 'e' && (p.casting || (p.leap && (p.leap.qFin || p.leap.weave)) || (p.castLock > 0.05 && this.weaveFree() && p.recSlot && p.recSlot !== 'e')) && !(cd > 0)) return false; // (it weaves)
    if (!(cd > 0) && !p.casting && !p.dash && !p.leap && !(p.castLock > 0.05)) return false;
    p.press = { c: { type: 'cast', slot: s, x: c.x, z: c.z, free: c.free, kept: true }, until: this.time + WEAVE.keep };
    return true;
  },
  /** (each step) the press that was kept, as soon as the hero is free. */
  pressTick() {
    const p = this.player, K = p.press;
    if (!K) return;
    if (p.dead || p.heldT > 0 || this.time > K.until + (p.dash ? p.dash.dur : p.leap ? p.leap.dur : 0)) { p.press = null; return; }
    if (p.casting || p.dash || p.leap || p.castLock > 0.05 || p.cd[K.c.slot] > 0) return;
    p.press = null;
    this.castPress(K.c);
  },
};
