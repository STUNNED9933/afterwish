// (2.77.3) Skills that only hurt. Ko Ko, 28 December 2026: "if there is no secondary effect for the skill like healing allies or getting buffs, the dmg skills should not go off when there are no nearby
// enemies. Even if they do somehow, it should not go on cd if it doesn't dmg anything (perhaps the enemy dies mid cast)".
// So, of the skills named here: pressed with nobody in reach, nothing happens and nothing is spent; and one that went off and hurt nobody gives its wait and its mana back.
// Not here: a skill that moves you, mends, shields, hides, calls something that stays, or makes the next one stronger; X (nothing can touch you while it is up); Q (it waits for next to nothing, and a swing
// at the air is how a hand finds the rhythm). The number is how long a skill is given to hit somebody, in seconds, before it counts as a miss (what is still in the air or on the ground is waited for).

import { dHypot } from './dmath.js';
const dist = (ax, az, bx, bz) => dHypot(ax - bx, az - bz);
const W = 1.3;
export const PURE = {
  // the Warrior
  Rend: W, 'Flail Swing': W, 'Blood Frenzy': 3, 'Send Off': 2, 'Crimson Rush': 2, 'Shield Bash': W, 'Shield Toss': 2.5, "Dawn's Call": 2, 'Judgment Bell': 2.5,
  'Crescent Moon': 2, 'Hanging Cut': W, 'One Breath': 2.6, 'Quiet Sheath': W, 'Hundred Moons': 2.5, 'Hundred Blossoms': 2.5, 'Field of Blades': 2,
  // the Archer
  Flush: W, Dragonline: 2.6, 'Bank Shot': 2.5, 'Homeward Arrow': 3, 'Strafing Fire': 4, Skyfall: 3, 'Sky Lance': 2, Crosswind: 3, 'Turning Wind': 4, 'Eye of Heaven': 4, Uproot: 2.5, Worldroot: 2.5,
  // the Rogue
  'Death Lotus': W, 'Black Needle': W, 'Whirl of Blades': W, Hush: 2.5, "Death's Cross": 2.5, 'Shadow Waltz': 3, 'Twin Fangs': W, 'Hanging Blades': 3, 'Moon Arc': 2.5, 'Eclipse Gate': 2.5, 'Powder Line': 3,
  'Coin Toss': 4.5, 'Chain Shot': 2.5, "Kraken's Call": 2.5, Broadside: 2.5,
  // the Mage
  Volcano: 6, 'Fire Whirl': 5, 'Flame Fan': 2, Backdraft: 2.5, 'Rolling Sun': 5, Suncrash: 3, 'Frozen Orb': 4, 'Deep Freeze': W, 'Flash Freeze': 3, 'Great Icicle': 5, Icejaw: 2.5, Glacier: 3, 'Absolute Cold': 2.5,
  Cataclysm: 2.5, Starfall: 3, Upfall: 3, 'Ley Tether': 2.5, 'Ley Convergence': 3,
  // the Mender
  Spout: 2, Pin: 6, "Cat's Cradle": 5, 'Deep Call': 7, 'The Swell': 4, 'Pull Tight': W, 'Draw In': W, Backstitch: W, Patchwork: W, 'Seam Ripper': W, Sunflash: W, Sunwheel: 7, Leviathan: 2.5, 'The Red Thread': 2.5, 'Pillar of Noon': 2.5,
};
/** Skills whose reach is not their range: what they look for. */
const REACH = { 'Quiet Sheath': 20, 'Frozen Orb': 20 };
const NEEDS = { Backstitch: 'sewn', Patchwork: 'sewn' }; // (it goes back over what is sewn, and does nothing else)

export const pureMethods = {
  /** (castAbility, the player's own press) Nobody to hurt with it: it is not cast, and nothing is spent. */
  pureIdle(slot, quiet = false) { // `quiet`: only asked (a cancel is not given for a skill that will not go: world.js)
    const p = this.player, def = this.kit[slot];
    if (!def || slot === 'q' || !PURE[def.name] || this.trial || p.dead || p.cd[slot] > 0 || !this.abilityUnlocked(slot) || p.hold || this.charging) return false; if (this.troveOn && this.troveOn.kind === 'kindle' && def.sig === 'volcano') return false; // (2.88.0) the cold brazier wants her Volcano, with nobody near
    if ((p.sigRe && p.sigRe.slot === slot) || p.sigDouble || this.projectiles.some((pr) => pr.kind === 'orb' && !pr.dead && pr.pid === this.cur.pid && def.type === 'orb')) return false; // (a second press of what is already out)
    const C = this.comboOf ? this.comboOf(slot) : null; if (NEEDS[def.name] === 'sewn' && this.sewn && !C) { if (this.sewn().length) return false; if (!quiet) this.emit('noTarget', { slot, x: p.x, z: p.z, why: 'sewn' }); return true; }
    const R = Math.max(C && C.reach ? C.reach + C.r : 0 /* (2.112.0) lit, it finds them itself, further off */, REACH[def.name] || Math.max(6, (def.range || 0) * (this.mods[slot + 'Range'] || 1) + (def.radius || 0)) + 3);
    if (this.enemies.some((e) => !e.dead && !e.ally && e.state !== 'spawn' && dist(e.x, e.z, p.x, p.z) - (e.radius || 0) <= R)) return false;
    if (!quiet) this.emit('noTarget', { slot, x: p.x, z: p.z });
    return true;
  },
  /** (castAbility, as it goes) watched until it hurts somebody. True when it is. */
  pureWatch(slot, pay) {
    const p = this.player, def = this.kit[slot];
    if (!def || slot === 'q' || !PURE[def.name] || this.trial || (p.pure && p.pure[slot])) return false;
    (p.pure || (p.pure = {}))[slot] = { name: def.name, at: this.time, until: this.time + PURE[def.name], pay };
    return true;
  },
  /** (hitEnemy) somebody is hurt by it. */
  pureHit(slot) { const p = this.player; if (p.pure && p.pure[slot]) delete p.pure[slot]; },
  /** Each step of a hero with one in the air. */
  pureTick() {
    const p = this.player, pid = this.cur ? this.cur.pid : 0;
    for (const slot in p.pure) {
      const P = p.pure[slot];
      if (p.dead) { delete p.pure[slot]; continue; }
      if (this.time < P.until) continue;
      const busy = this.time < P.at + 10 && ((p.hold && p.hold.slot === slot) || p.channel || (p.sigRe && p.sigRe.slot === slot) || this.delayed.some((d) => d.slot === slot && (d.pid ?? pid) === pid) || this.projectiles.some((pr) => !pr.dead && pr.slot === slot && (pr.pid ?? pid) === pid));
      if (busy) continue;
      delete p.pure[slot];
      if (!(p.cd[slot] > 0.3)) continue;
      p.cd[slot] = 0.3;
      if (P.pay > 0) { p.mp = Math.min(p.stats.maxMp || Infinity, (p.mp || 0) + P.pay); if (p.mpUntil) p.mpUntil[slot] = 0; }
      if (slot === 'en2' && p.burstT > this.time) { p.burstT = 0; p.burstMore = 0; } // (what it opened goes back with it)
      this.emit('castBack', { slot, x: p.x, z: p.z });
    }
  },
};
