import { dHypot } from './dmath.js';
import { CONFIG } from '../config.js';
import { SIG } from './signature.js';
import { SIG2 } from './signature2.js';
// (1.73) Skill-shots aim themselves.
// Ko Ko, 10 December 2026: "all skill-shot skills should auto aim by default unless otherwise stated" / "nearest enemy to
// player or cursor". A skill thrown, shot, swung or dropped on enemies goes at the enemy nearest your cursor (if one
// is close to it: in the skill's reach first, else toward it anyway), and only with no enemy near your cursor at the
// enemy nearest you in its reach (1.74.15, Ko Ko: "enemies near cursor first"); with none, where you point. It is the rule targeted skills already used (strikeTargetFor), now for every aimed skill.
// Otherwise stated (they go exactly where you point, because where is the point of them):
//   - moving yourself: dashes, blinks, leaps, charges, Grapple, There and Back, Waiting Blade, Eclipse, Slipstream
//   - putting something down: circles, a turret, a sapling, your shadow
//   - a gift for an ally (Sap Gift)
// A skill can also say so itself with `aim: 'free'`. A player who would rather aim everything by hand turns it off in
// Settings ("Aim skill-shots for me"); their casts then carry `free: true`.
// Also by hand: a second press inside its window, and a skill that throws you back pointed away from the enemy.
// A skill with a cast bar keeps its enemy: it goes off at where that enemy has got to (castTick), not where it stood.
//
// (1.84) Ko Ko: "the skill-shot skills (with auto aim) would miss targets that are running around quickly". A skill that
// takes time to get there (a shot's flight, a meteor's fall) now leads its enemy: it is aimed where the enemy will be
// when it arrives, from how the enemy moved in the last step (an intercept, worked out three times over). Never more
// than LEAD.time seconds or LEAD.max metres ahead, and nothing for a foe that blinked or was flung. Instant skills
// (a swing, a thrust, a strike) aim where it stands, as before.

export const AIM = {
  pick: 4, // (m) how close to the cursor an enemy must be to be the one you meant
  slack: 1.5, // (m) beyond the skill's reach still counted (its edge, the enemy's body)
  away: -0.17, // a recoil skill pointed more than 100 degrees from the enemy is a move, aimed by hand (cos 100°)
};
export const LEAD = { time: 1.2, max: 6, fast: 25 }; // (1.84) at most 1.2 s or 6 m ahead; a step faster than 25 m/s is a blink

/** (1.84) The kinds that fly to their mark (a line, a cone, a strike lands at once: its `speed` is only its look). */
export const FLY_KINDS = new Set(['bolt', 'kunai', 'orb', 'ricochet', 'shot', 'crescent', 'returning', 'bounce', 'wheel', 'plough', 'hook', 'chain', 'tether']);
/** (1.84) And those that come down after a wait (a meteor, a cross of cuts, a fall from the sky). */
export const LATE_KINDS = new Set(['meteor', 'cataclysm', 'xmark', 'skyfall', 'backdraft', 'wounds', 'double', 'gather']);

/** (1.84) How long a skill takes to reach a spot `d` m away: its flight (speed) and any wait before it lands (delay). */
export function arriveTime(def, d) {
  if (!def) return 0;
  const kind = def.type === 'sig' ? def.sig : def.type;
  const sg = def.type === 'sig' ? SIG[def.sig] || SIG2[def.sig] || {} : {};
  const speed = FLY_KINDS.has(kind) ? def.speed || sg.speed || 0 : 0;
  const delay = LATE_KINDS.has(kind) ? (typeof def.delay === 'number' ? def.delay : 0) || sg.delay || 0 : 0;
  return delay + (speed > 0 ? d / speed : 0);
}

/** (1.84) Where to aim at a moving enemy `t` from (x, z) with this skill: its spot when the skill arrives. */
export function leadAt(def, x, z, t, tick = CONFIG.TICK) {
  if (!t || t.px == null || !(arriveTime(def, 1) > 0)) return [t.x, t.z];
  let vx = (t.x - t.px) / tick, vz = (t.z - t.pz) / tick;
  const v = dHypot(vx, vz);
  if (!(v > 0.05) || v > LEAD.fast) return [t.x, t.z];
  let ax = t.x, az = t.z, T = 0;
  for (let i = 0; i < 3; i++) {
    T = Math.min(LEAD.time, arriveTime(def, dHypot(ax - x, az - z)));
    ax = t.x + vx * T;
    az = t.z + vz * T;
  }
  const L = dHypot(ax - t.x, az - t.z);
  if (L > LEAD.max) { ax = t.x + ((ax - t.x) / L) * LEAD.max; az = t.z + ((az - t.z) / L) * LEAD.max; }
  return [ax, az];
}

/** The kinds that go where you point (`def.type`, or `def.sig` for a signature skill). */
export const FREE_AIM = new Set([
  // moving yourself
  'dash', 'blinkTo', 'leystep', 'grapple', 'leap', 'phantom', 'anchor', 'stream', 'leywalk',
  // putting something down
  'turret', 'leycircle', 'totem', 'shadowcast',
  'maw', // (2.93.0) Snapjaw: on the pack, not on whoever is nearest; and thrown where she points
  ...(CONFIG.MENDER ? ['bubble', 'snatch', 'whaleride', 'noon'] : []), // (the Mender's: sim/menderkit.js; Snatch finds its own, whoever is nearest the cursor, friend or foe)
]);

/**
 * (2.15.0) Skills aimed by hand unless the player ticks them on in Settings: where they go is the point of them, not
 * which enemy is nearest. Ko Ko: "skills like trip line should be not auto target on default as players want to
 * position the skill ... same for bank shot, please check every skill to decide". Traps and walls set down (Tripline,
 * Wyrm Snare, Seedfall, Sunwall, Mirror Ice, Turning Wind, Tailwind Road), a shot played off the walls (Bank Shot),
 * a kick sent somewhere (Send Off), and moves of your own (Crimson Rush, Hundred Blossoms, Shadow Swap, Eclipse Gate).
 * By the skill's name without its rank (Ricochet III is Ricochet).
 */
export const HAND_AIM = new Set(['Blast Jump', 'Tripline', 'Dragonline', 'Flush', 'Dragonback', 'Windfall', 'Four Winds', 'Wake the Elder', 'Shield Ride', 'Skate', 'Frozen Orb', 'Ley Step', 'Chain Axe', 'Hanging Cut', 'Moon on Water', 'Powder Line', 'Deck Gun', 'Coin Toss', 'Bank Shot', 'Homeward Arrow', 'Briar Wall', 'Updraft', 'Wyrm Snare', 'Seedfall', 'Sunwall', 'Mirror Ice', 'Turning Wind', 'Tailwind Trail', 'Send Off', 'Crimson Rush', 'Hundred Blossoms', 'Shadow Swap', 'Eclipse Gate']);
export const handAimByDefault = (def) => !!def && HAND_AIM.has(String(def.name || '').replace(/ [IVX]+$/, ''));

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
    // (1.84) a shot or a falling blow leads a moving enemy (a friend's copy of the world only shows: no lead in its preview)
    if (!this.netCache) { const [lx, lz] = leadAt(def, p.x, p.z, t); return [lx, lz, t.id]; }
    return [t.x, t.z, t.id];
  },
};
