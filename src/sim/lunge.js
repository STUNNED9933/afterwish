// (2.15.5) Q lunges. Ko Ko, 21 December 2026, after Q went free for everyone and the Sharpshooter out-farmed the rest:
// measured, every melee subclass clears a pack at its feet as fast as she does or faster; what it lost was the walk to
// the next foe. He chose a melee Q that closes a short gap: pressed at a foe just out of its reach (up to LUNGE.max
// metres beyond), the hero lunges in (a quick dash, LUNGE.speed metres a second) and the Q goes off where it lands, at
// that foe. Only a melee hero's own cut, stab or cleave (a Q that moves the hero already, the Samurai's Iai Slash, is
// left as it is), never through a wall, and nothing is spent until the Q itself is cast.
import { MPK } from './menderpaths.js';
import { dAtan2, dCos, dSin, dHypot } from './dmath.js';

export const LUNGE = { max: 4, speed: 24, stand: 0.6, minDur: 0.08, longReach: 6, types: new Set(['cone', 'strike', 'feed', 'combo']) };
// longReach: a Q that already reaches this far (the Bulwark's 9 m cleave, the Assassin's Shadowstrike) does not lunge

export const lungeMethods = {
  /** Where a Q pressed at (x, z) would lunge to first, and at whom: { a, end, id }, or null for no lunge. (2.77.3: on its own, so the indicator can show it: ui/aim.js) */
  qLungePlan(x, z, aimedId) {
    const p = this.player, def = this.kit.q;
    if (!p || p.dead || !def || def.passive || !(LUNGE.types.has(def.type) || def.peal === 'lance') || this.basicRange() >= 5) return null;
    if (def.peal === 'lance' && p.qs && p.qs.n === 2 && this.time <= p.qs.until) return null; // (a Dawnwing's third is a dive of its own)
    if (!this.abilityUnlocked('q') || p.cd.q > 0 || p.dash || p.leap || p.castLock > 0.05 || p.channel || p.hold || p.rootT > 0 || p.stunT > 0) return null;
    // a combo's reach is its first blow's (the Crimson Fiend's Hellcleave lunges; the Aegis's Dawnbreaker, 7 m and more, does not)
    const reach = (def.peal === 'lance' ? MPK.lance.len : (def.type === 'combo' && def.steps && def.steps[0].range) || def.range || def.radius || 4) * (this.mods.qRange || 1);
    if (reach >= LUNGE.longReach) return null;
    let t = aimedId != null ? this.enemyById(aimedId) : null;
    if (!t || t.dead) {
      let bd = 3;
      for (const e of this.enemies) {
        if (e.dead || e.ally || e.state === 'spawn' || e.def.dummy) continue;
        const d = dHypot(e.x - x, e.z - z) - e.radius;
        if (d < bd) { bd = d; t = e; }
      }
    }
    if (!t || t.dead || t.ally) return null;
    const d = dHypot(t.x - p.x, t.z - p.z) - t.radius - p.radius;
    if (d <= reach * 0.9 || d > reach + LUNGE.max) return null;
    if (this.obstacles.length && !this.lineFree(p.x, p.z, t.x, t.z, p.radius * 0.85)) return null;
    const a = dAtan2(t.z - p.z, t.x - p.x), stand = t.radius + p.radius + reach * LUNGE.stand;
    return { a, end: this.clampToArena(t.x - dCos(a) * stand, t.z - dSin(a) * stand, p.radius), id: t.id, x: t.x, z: t.z };
  },
  /** A Q press at (x, z): lunge first if a foe there is just out of reach. True when a lunge began (the Q follows it). */
  qLungeStart(x, z, aimedId) {
    const p = this.player, L = this.qLungePlan(x, z, aimedId); if (!L) return false;
    const { a, end } = L;
    const len = dHypot(end.x - p.x, end.z - p.z);
    p.dash = { t: 0, dur: Math.max(LUNGE.minDur, len / LUNGE.speed), sx: p.x, sz: p.z, ex: end.x, ez: end.z, hit: new Set(), dmg: 0, refunded: true, slot: 'lunge', width: 0, thenQ: { id: L.id } };
    p.facing = a; p.moveTarget = null;
    this.emit('cast', { slot: 'dodge', fx: 'dash', lunge: true, /* heard and drawn as a quick dash, not as the Q (which follows) */  x: p.x, z: p.z, dir: a, ex: end.x, ez: end.z });
    return true;
  },
  /** The lunge has landed: the Q, at the foe it went for (paid for as the player's own press). */
  qLungeLand(L) {
    const t = this.enemyById(L.id), p = this.player;
    const x = t && !t.dead ? t.x : p.x + dCos(p.facing) * 2, z = t && !t.dead ? t.z : p.z + dSin(p.facing) * 2;
    this.aimedId = t && !t.dead ? t.id : null; this.castPaid = true;
    try { this.castAbility('q', x, z); } finally { this.aimedId = null; this.castPaid = false; }
  },
};
