// (2.78.0) Two who fell far more often than the rest in the same boss fights (tools/bossttk.mjs, every room twice: the Corsair 1.98 falls a fight and 13 of 46 lost, the Shadowdancer
// 1.67 and 6 lost; a Windrunner 0.41, a Ley Mage 0.22). Neither had anything between them and a blow but their feet. What each has now is their own:
//   the Corsair's bad luck looks after her: a one, two or three on Lady Luck's die is a Close Call, and the next blow glances off for half (two at most wait),
//   and a Jackpot mends a fortieth of her life.
//   the Shadowdancer is not where you struck: a blow that would fell her, or take a seventh of her life, cuts one of her shadows in her place, once in fourteen seconds.
export const CLOSE_CALL = { die: 3, share: 0.5, most: 2, least: 0.02, shade: 0.15, every: 14, mend: 0.025 };

export const closeCallMethods = {
  /** The die came up low (newkits.js castLuck). */
  luckTurns(roll) {
    const p = this.player;
    if (roll > CLOSE_CALL.die) return;
    p.closeN = Math.min(CLOSE_CALL.most, (p.closeN || 0) + 1);
  },
  /** What is left of a blow: the number, or 'none'. (world.js takeDamage) */
  closeCall(dmg) {
    const p = this.player, max = p.stats.maxHp;
    if (p.spec === 'corsair' && p.closeN > 0 && dmg >= max * CLOSE_CALL.least) {
      p.closeN--; const off = Math.round(dmg * CLOSE_CALL.share);
      this.emit('closeCall', { kind: 'coin', x: p.x, z: p.z, amount: off });
      return dmg - off;
    }
    if (p.spec === 'shadowdancer' && !(p.shadeAt > this.time) && (dmg >= p.hp || dmg >= max * CLOSE_CALL.shade)) {
      let s = null; for (const o of this.shadows) if (o.pid === this.cur.pid && (!s || o.t < s.t)) s = o; // the one with the least time left
      if (!s) return dmg;
      this.shadows = this.shadows.filter((o) => o.id !== s.id); p.shadeAt = this.time + CLOSE_CALL.every;
      this.emit('closeCall', { kind: 'shade', x: p.x, z: p.z, sx: s.x, sz: s.z, amount: Math.round(dmg) });
      return 'none';
    }
    return dmg;
  },
};
