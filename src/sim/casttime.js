// (1.70) Cast time. Ko Ko, 10 December 2026: "You can do the cast time for all the skills. Take into account how much
// damage the skill does, and how frequently the skill is used to estimate the cast time." And before: "like league and
// WOW, no channel time for skills that are used for animation cancel".
//
// The rule, for every skill of every kit:
//   seconds = 0.13 x the square root of (its own damage as a multiple of attack damage, at rank 1) + 0.012 x its
//   cooldown as the hero has it, haste and all (25 at most),
//   to the nearest twentieth of a second, 0.6 at most; and under 0.2 it has none at all.
// A skill whose own cooldown is under 3.5 seconds, or which this hero has back within 1.5, has none whatever it deals.
// So a quick skill on a short cooldown (the ones a rotation is woven from, and cancelled with) is cast at once, a
// mid skill takes about a quarter of a second, and a great blow on a long cooldown about half. Never cast-timed:
// anything that moves the hero (a dash, a blink, a leap), a toggle, a transformation, a second press on a skill that
// is already out, a skill that already has a wind-up of its own (the heavy ones), and a spin.
// While it is cast the hero stands and faces where it is aimed; when it is done the skill goes off there. A stun
// breaks the cast, and the skill is not spent. A skill
// with a cast time deals more for it (CAST.pay for each second), so a kit's damage over a fight stays where it was.
// A world has cast times only when it is made with `castTimes: true` (the game and its server do; the tests, which
// time single skills to the step, do not unless they ask).
// (1.74.17) Ko Ko, 11 December 2026: "The bulwark attacks can be slower (more channel time) but do more damage." A heavy
// kit: every attack she casts (not a move, a toggle or her Brace) takes `slow` times as long, her quick ones included,
// never under `floor` nor over `max` seconds; and each second of it pays `pay` (the others are paid CAST.pay).
export const HEAVY = { bulwark: { slow: 1.0, floor: 0.12, max: 0.5, pay: 2.2 } }; // (1.74.21) Ko Ko: "the channel time feels a little bad": a short wind-up on every blade (was slow 1.7, floor 0.3, max 1.0, pay 1.6), each still paid back more than any other kit's
/** What each second of casting pays this subclass (CAST.pay, or its heavy kit's). */
export const castPay = (spec) => (HEAVY[spec] ? HEAVY[spec].pay : CAST.pay);
export const CAST = { root: 0.13, perCd: 0.012, cdCap: 25, max: 0.6, min: 0.2, pay: 1.1, quick: 3.5, often: 1.5 };
/**
 * What cast times cost each kit, paid back: measured on the bench (test/bench-burst.mjs, three fights, with CAST=1 and
 * without) and set so that each kit deals over a fight what it dealt before. A kit whose cast-timed skills are small
 * ones loses the most time for the least return, so it is paid the most; none is paid more than a quarter.
 */
export const CAST_BALANCE = { bulwark: 1.165, samurai: 1.075, windrunner: 1.055, grovekeeper: 1.105, assassin: 1.25, shadowdancer: 1.175, corsair: 1.235, pyromancer: 1.215, frostbinder: 1.04, leymage: 1.015 };
const NO_CAST = new Set(['dash', 'blinkTo', 'leystep', 'leap', 'iaidash', 'transform', 'combo', 'dice', 'calm', 'overclock', 'grapple', 'spin', 'umbralshadows', 'turret']);
// (1.73) the kinds that strike one enemy they must find first (strikeTargetFor looks as their own code does)
const NEEDS_FOE = new Set(['strike', 'barrage', 'ricochet', 'blink', 'requiem', 'verdict', 'shot', 'gaze']);
const SIG_CAST = new Set(['slip', 'elder' /* (2.87.0; Four Winds is off at once) */, 'flush', 'dline' /* (2.86.0; Dragonback is off at once) */, 'updraft', 'briar', 'home', 'pod', 'well', 'prism', 'snap', /* (2.88.0: the Pyromancer's other keys are off at once; 2.89.0: and the Frostbinder's) */ 'powder', 'scissor', 'needles', 'hang', 'rend' /* (2.81.0) */, 'tripline', 'bank', 'flail', 'swap', 'sigil' /* (2.7.1, 2.9.0, 2.10.0; not Pickpocket: a slip past an enemy's blow must be at once): the short wind-up, and its pay, of the line, cone and ring skills they replaced */, 'skyfall', 'gather', 'bounce', 'totem', 'lifegift', 'uproot', 'hush', 'xmark', 'crescent', 'eclipse', 'chain', 'hook', 'mine', 'backdraft', 'freeze', 'brand', 'circle2', 'tether', 'lane', 'gyre']);
/**
 * (2.78.0) Ko Ko, 28 December 2026: "I also feel attacks should not have delayed damage from the instant the skill is cast. Players will know that they successfully hit by the hit effects and dmg number
 * popping up." These were waited for twice: the cast, and then again while the thing they called fell (a rain of arrows, a glacier, a pillar), up to a second in all. What falls now starts falling while
 * the hero is still casting, so the blow lands as the cast would have ended. How long each takes to fall, measured (seconds). Skills that travel, or are drawn back on purpose, are not here.
 */
export const FALLS = {
  berserker: { fifth: 0.4 }, bulwark: { b2: 0.4, fifth: 0.4 }, samurai: { en1: 0.2, fifth: 0.4 },
  sharpshooter: { b2: 0.3, fifth: 0.4 }, windrunner: { b2: 0.2, b3: 0.25, fifth: 0.4 }, grovekeeper: { b1: 0.25, b3: 0.3, fifth: 0.4 },
  assassin: { b3: 0.45, fifth: 0.4 }, shadowdancer: { b2: 0.23, b3: 0.17, fifth: 0.4 }, corsair: { fifth: 0.4 },
  pyromancer: { b2: 0.33, en2: 0.38, fifth: 0.4 }, frostbinder: { b2: 0.33, en2: 0.38, fifth: 0.4 }, leymage: { r: 0.25, b1: 0.33, en1: 0.2, en2: 0.38, fifth: 0.4 },
  whalesinger: { en1: 0.2, en2: 0.13, fifth: 0.4 }, soulstitcher: { en1: 0.2, en2: 0.35, fifth: 0.4 }, dawnwing: { en1: 0.2, en2: 0.35, fifth: 0.4 },
};
/** Seconds to cast a skill of this damage (as a multiple of attack damage) and cooldown. */
export function castSeconds(ratio, cd) {
  if (!(ratio > 0) || !(cd > 0)) return 0;
  const t = Math.min(CAST.max, Math.round((CAST.root * Math.sqrt(ratio) + CAST.perCd * Math.min(CAST.cdCap, cd)) * 20) / 20);
  return t < CAST.min ? 0 : t;
}

export const castMethods = {
  /** This skill's cast time as the hero stands now (0: cast at once). */
  castTimeOf(slot, damageCredit = false) {
    const def = this.kit && this.kit[slot], p = this.player;
    if (!def || def.toggle || def.heavy || def.wind || (!damageCredit && def.type === 'deadeye' && def.channel > 0) || NO_CAST.has(def.type) || (def.type === 'sig' && !SIG_CAST.has(def.sig)) || typeof def.dmg !== 'function') return 0; // (16 Dec) Deadeye already draws; retain its previous damage credit without a second cast bar.
    if ((p.sigRe && p.sigRe.slot === slot) || p.spin || p.requiem || p.verdict) return 0;
    // how hard it hits is the skill's own measure (what it deals at rank 1 to a hero of 100 attack damage), not this
    // hero's: ranks and levels raise every skill alike. How often it is used is its cooldown as this hero has it,
    // ability haste and talents taken off: what comes back within a second and a half is cast at once, whatever it is.
    const H = HEAVY[p.spec]; // (1.74.17) the Bulwark: her quick ones too
    const quick = !((def.cd || 0) >= CAST.quick);
    const cd = this.abilityCooldown ? this.abilityCooldown(slot) : def.cd;
    if (!H && (quick || !(cd >= CAST.often))) return 0;
    let ratio = 0;
    try { ratio = def.dmg(Object.assign({}, p.stats, { ad: 100, sp: 0 }), 1) / 100; } catch { ratio = 0; }
    if (!H) return castSeconds(ratio, cd);
    if (!(ratio > 0)) return 0; // not an attack
    const t = quick || !(cd >= CAST.often) ? 0 : castSeconds(ratio, cd);
    return Math.min(H.max, Math.max(H.floor, Math.round(t * H.slow * 20) / 20));
  },
  /** (castAbility) Begin casting, if this skill has a cast time and could be cast now. True: it is being cast (or another is). */
  /**
   * (1.73) Ko Ko, 10 December 2026: "frostbinder's d skill only says no enemy in reach after the channel bar is completed.
   * please make sure all targeted skill that require an enemy says no enemy in range/ targeted before the channeling".
   * Does this skill need an enemy it cannot find? Then it is not wound up at all: castAbility goes straight on and says
   * there is nobody in reach (each kind looks the way its own code looks: sim/world.js, sim/forms.js, sim/signature2.js).
   */
  foeMissing(slot, def, x, z) {
    if (!def || def.kindle) return false;
    const kind = def.type === 'sig' ? def.sig : def.type, p = this.player;
    if (kind === 'freeze') { const e = this.freezeTarget(slot, def, x, z); return !e || e.iceLock > this.time; }
    if (kind === 'uproot') return !this.turrets.some((t) => t.pid === this.cur.pid);
    if (kind === 'fireclones') return !this.enemyNear(p.x, p.z, def.seek || 11, def.seek || 11);
    if (NEEDS_FOE.has(kind)) return !this.strikeTargetFor(slot, def, x, z);
    return false;
  },
  castBegin(slot, x, z) {
    const p = this.player;
    if (!this.castTimes || this.castNow || this.recasting) return false;
    if (p.casting) return true; // one at a time
    if (p.dead || p.heldT > 0 || !this.abilityUnlocked(slot) || p.cd[slot] > 0 || p.castLock > 0.05 || p.dash || p.leap) return false;
    const t = this.castTimeOf(slot);
    if (!(t > 0)) return false;
    if (this.foldOut(slot) || this.weaveOut(slot)) return false; // (2.68.0) straight after an E: no cast time (sim/weave.js); (2.76.0) or on the beat of any other skill (sim/cancel.js)
    // (1.71.10) Ko Ko: "assassin's q also should not have a cast time if there are no targets": a strike with nobody in its
    // reach is not cast at all, and castAbility says there is no target at once, as before there were cast times
    const def = this.kit[slot];
    if (this.foeMissing(slot, def, x, z)) return false; // (1.73) and so does every other skill that needs an enemy (castAbility says so at once)
    const a = dAtan2(z - p.z, x - p.x);
    if (Number.isFinite(a) && dHypot(x - p.x, z - p.z) > 0.05) p.facing = a;
    const rest = Math.min((FALLS[p.spec] && FALLS[p.spec][slot]) || 0, t - 0.1), go = t - rest; // (2.78.0) it goes off this much sooner, and the hero is as long about it as before
    p.casting = { slot, x, z, t: go, total: go, rest, aimId: this.aimedId != null ? this.aimedId : null, caught: [], paid: !!this.castPaid || undefined }; // (1.100) paid: the player's own cast (it costs mana when it goes off) // (1.73) the enemy it aimed itself at; (1.74.17) everyone who stands in it
    p.moveTarget = null; p.castLock = t;
    this.emit('castStart', { slot, secs: go, x: p.x, z: p.z, tx: x, tz: z, name: this.kit[slot].name });
    return true;
  },
  /** Each step: the cast runs down; done, the skill goes off where it was aimed. Being held (a hero's stun) or a death breaks it (no cooldown: it was never cast). */
  castTick(p, dt) {
    const C = p.casting;
    if (!C) return;
    if (p.dead || p.heldT > 0) { p.casting = null; p.castLock = 0; if (!p.dead) this.emit('castBroken', { slot: C.slot, name: this.kit[C.slot] ? this.kit[C.slot].name : '' }); return; } // (1.70.1) a stun breaks a cast: the skill is not spent
    this.castTrack(p, C); // (1.74.17) who is in its area, this moment
    if ((C.t -= dt) > 0) { p.castLock = Math.max(p.castLock, C.t); return; }
    p.casting = null; p.castLock = 0;
    this.castNow = true;
    let { x, z } = C; // (1.73) aimed at an enemy: it goes off at where that enemy has got to
    if (C.aimId != null) { const e = this.enemyById(C.aimId); if (e && !e.dead) { x = e.x; z = e.z; } }
    this.castCaught = C.caught && C.caught.length ? new Set(C.caught) : null; // (1.74.17) they are hit wherever they went
    this.castPaid = !!C.paid; // (1.100)
    try { this.castAbility(C.slot, x, z); } finally { this.castNow = false; this.castCaught = null; this.castPaid = false; }
    if (C.rest > 0 && !p.dash && !p.leap && !p.dead) p.castLock = Math.max(p.castLock || 0, C.rest);
  },
  /**
   * (1.74.17) Ko Ko, 11 December 2026: "make sure it add hit correction for bulwark's q (like the sharpshooter ultimate
   * where it still hits the enemy even if they dash away, just like any long cast time skill)". While a skill is being
   * cast, every enemy that stands in its area at any moment is remembered (C.caught); when it goes off it strikes them
   * wherever they have got to (castCaught, read by cleaveHit, the line, novaHit and Hold the Line). For the areas
   * round the hero or in front of them: a cone, a line, a circle. A skill aimed at an enemy already follows it (castTick).
   */
  castTrack(p, C) {
    const def = this.kit && this.kit[C.slot];
    if (!def || !C.caught) return;
    const kind = def.type, m = this.mods || {};
    if (kind !== 'cone' && kind !== 'line' && kind !== 'nova' && kind !== 'bastion') return;
    let tx = C.x, tz = C.z;
    if (C.aimId != null) { const e = this.enemyById(C.aimId); if (e && !e.dead) { tx = e.x; tz = e.z; } }
    let a = dAtan2(tz - p.z, tx - p.x);
    if (!Number.isFinite(a)) a = p.facing || 0;
    const range = (def.range || 0) * (m[C.slot + 'Range'] || 1), radius = (def.radius || 0) * (m[C.slot + 'Radius'] || 1);
    const angle = Math.min(Math.PI * 2, (def.angle || 0) * (m[C.slot + 'Angle'] || 1)), cos = dCos(a), sin = dSin(a);
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn' || C.caught.includes(e.id)) continue;
      const rx = e.x - p.x, rz = e.z - p.z, de = dHypot(rx, rz);
      let inside = false;
      if (kind === 'cone') inside = de <= range + e.radius && (de <= e.radius + 0.8 || Math.abs(angGap(dAtan2(rz, rx), a)) <= angle / 2 + 0.1);
      else if (kind === 'line') { const along = rx * cos + rz * sin; inside = along >= -e.radius && along <= range + e.radius && Math.abs(rz * cos - rx * sin) <= (def.width || 1) / 2 + e.radius; }
      else inside = de <= radius + e.radius;
      if (inside) C.caught.push(e.id);
    }
  },
};
import { dAtan2, dHypot, dCos, dSin } from './dmath.js';
const angGap = (a, b) => { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
