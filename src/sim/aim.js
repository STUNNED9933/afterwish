import { dHypot } from './dmath.js';
// (1.73) Skill-shots aim themselves.
// Ko Ko, 10 December 2026: "all skill-shot skills should auto aim by default unless otherwise stated" / "nearest enemy to
// player or cursor". A skill thrown, shot, swung or dropped on enemies goes at the enemy nearest your cursor (if one
// is close to it: in the skill's reach first, else toward it anyway), and only with no enemy near your cursor at the
// enemy nearest you in its reach (1.74.15, Ko Ko: "enemies near cursor first"); with none, where you point. It is the rule targeted skills already used (strikeTargetFor), now for every aimed skill.
// Otherwise stated (they go exactly where you point, because where is the point of them):
//   - moving yourself: dashes, blinks, leaps, charges, Grapple, There and Back, Waiting Blade, Eclipse, Slipstream
//   - putting something down: circles, a turret, a sapling, cinders, your shadow, a line of fire you draw
//   - a gift for an ally (Sap Gift)
// A skill can also say so itself with `aim: 'free'`. A player who would rather aim everything by hand turns it off in
// Settings ("Aim skill-shots for me"); their casts then carry `free: true`.
// Also by hand: a second press inside its window, and a skill that throws you back pointed away from the enemy.
// A skill with a cast bar keeps its enemy: it goes off at where that enemy has got to (castTick), not where it stood.

export const AIM = {
  pick: 4, // (m) how close to the cursor an enemy must be to be the one you meant
  slack: 1.5, // (m) beyond the skill's reach still counted (its edge, the enemy's body)
  away: -0.17, // a recoil skill pointed more than 100 degrees from the enemy is a move, aimed by hand (cos 100°)
};

/** The kinds that go where you point (`def.type`, or `def.sig` for a signature skill). */
export const FREE_AIM = new Set([
  // moving yourself
  'dash', 'blinkTo', 'leystep', 'grapple', 'leap', 'phantom', 'carry', 'anchor', 'eclipse', 'stream', 'leywalk',
  // putting something down
  'turret', 'leycircle', 'totem', 'mine', 'circle2', 'shadowcast', 'draw', 'lane',
  // for an ally
  'lifegift',
]);

/** Does this skill aim itself? */
export function aimsItself(def) {
  if (!def || def.aim === 'free' || !(def.range > 0)) return false;
  const kind = def.type === 'sig' ? def.sig : def.type;
  return !FREE_AIM.has(kind);
}

export const aimMethods = {
  /**
   * Where a skill cast at (x, z) really goes: [x, z, id of the enemy it is aimed at, or null].
   * Only the hero casting (this.player) is looked from; the world is the same for everyone (deterministic).
   */
  aimFor(slot, x, z) {
    const def = this.kit && this.kit[slot], p = this.player;
    if (!p || !Number.isFinite(x) || !Number.isFinite(z) || !aimsItself(def)) return [x, z, null];
    // a second press inside its window does something else (Reaver's Fall leaps where you point): by hand
    if (p.sigRe && p.sigRe.slot === slot && this.time < p.sigRe.until) return [x, z, null];
    const reach = def.range * ((this.mods && this.mods[slot + 'Range']) || 1) + AIM.slack;
    // (1.74.15) the enemy you point at first, even beyond reach (the shot goes its way); the one nearest you only when
    // no enemy is near the cursor at all
    const t = this.enemyNear(x, z, AIM.pick, reach) || this.enemyNear(x, z, AIM.pick, Infinity) || this.enemyNear(p.x, p.z, reach, reach);
    if (!t) return [x, z, null];
    // a skill that throws you back (Chain Shot, Send Off, Sun Wheel, Headwind) pointed away from the enemy is a way to
    // move: it goes where you point (aim behind you to be carried forward)
    if (def.recoil) {
      const ux = x - p.x, uz = z - p.z, vx = t.x - p.x, vz = t.z - p.z, lu = dHypot(ux, uz), lv = dHypot(vx, vz);
      if (lu > 0.5 && lv > 0.01 && (ux * vx + uz * vz) / (lu * lv) < AIM.away) return [x, z, null];
    }
    return [t.x, t.z, t.id];
  },
};
