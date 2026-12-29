// (2.85.0) Blood Rage. Ko Ko, 29 December 2026: "berserker should not have a penalty for his ulti skill that lowers his hp, his passives also should not need players to be wounded to have their best effect.
// Perhaps it can be like battle frenzy ... that does more dmg the longer the player is in combat".
//
// A Berserker's Rage climbs from 0 to 10 while his blows keep landing, and what he used to be given below half health he is given by it, a tenth a step: damage, attack speed, less damage
// taken. From 5 he is Enraged (`p.bloodied`, the old name, everywhere in the code): his swings fly on as crescents, Red Embrace, Last Breath, the mending of his Blood skills. It waits
// `hold` seconds after his last blow, so it lives from one pack to the next, and then runs out twice as fast as it came. The Limit Break fills it at once and holds it full.
// Nothing in his kit costs him health any more (Q and Whirlwind took 4%, Blood Frenzy 2% a blow, the Oath more than half).
export const RAGE = { full: 10, up: 0.75, hold: 5, down: 1.5, half: 5, frenzy: 0.5, fresh: 2.5 };

export const bloodrageMethods = {
  /** 0 to 1: how much of what Rage gives he has. */
  rageOf(p = this.player) { return p && p.rage > 0 ? Math.min(1, Math.floor(p.rage) / RAGE.full) : 0; },
  /** (hitEnemy) a blow of his landed. */
  rageBlow() { const p = this.player; p.rageAt = this.time; },
  rageAdd(n) { const p = this.player; if (this.mods.bloodRage && !p.dead) p.rage = Math.min(RAGE.full, (p.rage || 0) + n); },
  stepRage(dt) {
    const p = this.player, was = Math.floor(p.rage || 0);
    if (!this.mods.bloodRage || p.dead) { p.rage = 0; } else if (p.frenzyOn) p.rage = RAGE.full;
    else {
      const since = this.time - (p.rageAt ?? -99);
      if (since < RAGE.fresh) p.rage = Math.min(RAGE.full, (p.rage || 0) + RAGE.up * dt);
      else if (since > RAGE.hold && p.rage > 0) p.rage = Math.max(0, p.rage - RAGE.down * dt);
    }
    const now = Math.floor(p.rage || 0), on = now >= RAGE.half;
    if (on !== !!p.bloodied) { p.bloodied = on; this.emit('bloodied', { on, x: p.x, z: p.z }); if (now === was) this.recalcStats(); }
    if (now !== was) { this.recalcStats(); if (now >= RAGE.full) this.emit('rageFull', { x: p.x, z: p.z }); }
  },
};
