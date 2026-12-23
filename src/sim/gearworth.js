// (2.12.2) Is a piece an upgrade? By the hero's real power with it on.
//
// Ko Ko, 20 December 2026: "it seems wrong for a weapon with perfect flame to be not considered an upgrade". The
// green arrow, "Wear upgrades" and the bag's advice compared gear scores, which count each stat at one fixed worth for
// everyone. A piece's worth depends on the hero: their class's main stat, their level (an Attack point is worth less as
// Attack grows; a Damage % is worth the same), their sets. gearGain puts the piece on, works the hero's stats out as the
// rules do (recalcStats), and reads Combat Power's two parts (power.js: Might, how hard you hit; Resolve, how much you
// can take), then puts everything back exactly as it was. Combat Power is Might^0.85 x Resolve^0.15, and the change
// returned is that number's change (2.22.1: exactly, through dmath's logarithm and exponent; it was a sum of the two
// parts' changes until then, which could call each of two pieces the better one). Returns the change as a fraction:
// 0.05 is 5% stronger, below 0 weaker, 0 for what is worn.
import { ratings } from '../power.js';
import { itemScore } from './items.js';
import { dExp, dLog2 } from './dmath.js';
const LN2 = 0.6931471805599453;

export const gearWorthMethods = {
  /** A piece's gear score for this hero (its stats as the hero's class and subclass use them). */
  itemWorth(item) { return itemScore(item, this.cls, this.player && this.player.spec); },
  /** The hero's ratings with `swap` worn in its slot (null: as they are), nothing temporary counted. */
  gearRatings(swap = null) {
    const p = this.player;
    const keep = { rushT: p.rushT, slipT: p.slipT, hurricaneT: p.hurricaneT, bloodied: p.bloodied, hp: p.hp, mp: p.mp, stats: p.stats };
    const saved = { augments: this.augments, mods: this.mods, kit: this.kit };
    const slot = swap && swap.slot;
    const worn = slot ? p.equipped[slot] : null;
    try {
      p.rushT = p.slipT = p.hurricaneT = 0;
      p.bloodied = false;
      p.stats = Object.assign({}, p.stats);
      this.augments = [];
      if (slot) p.equipped[slot] = swap;
      this.recalcStats();
      return ratings(this);
    } finally {
      if (slot) p.equipped[slot] = worn;
      Object.assign(p, keep);
      Object.assign(this, saved);
    }
  },
  /** How much stronger (a fraction) the hero is with `item` on instead of what is in its slot. */
  gearGain(item, base = null) {
    const p = this.player;
    if (!item || !p || !this.recalcStats) return 0;
    if (p.equipped[item.slot] === item) return 0;
    const b = base || this.gearRatings();
    const r = this.gearRatings(item);
    if (!(b.might > 0) || !(b.resolve > 0)) return itemScore(item, this.cls, p.spec) - itemScore(p.equipped[item.slot], this.cls, p.spec);
    // (2.22.1) Found by the progression observatory (tools/progress): a hero at level 143 swapped a +8 plate and a
    // plain one 153 times in two minutes of "Wear upgrades". The sum below was 0.85 of Might's change plus 0.15 of
    // Resolve's, taken as plain fractions. That is near enough for a small change, but not for a piece that trades a
    // fifth of Might for three times the Resolve: the sum came out above nothing both ways (+13% putting it on,
    // +11% taking it off), so each piece showed the green arrow while the other was worn, and Combat Power fell 7%
    // on every other press. Now it is Combat Power's own change, Might^0.85 x Resolve^0.15, worked through the
    // sim's own logarithm and exponent (dmath: the same in every browser), so what is better one way is worse the
    // other, always.
    if (!(r.might > 0) || !(r.resolve > 0)) return -1;
    return dExp(LN2 * (0.85 * dLog2(r.might / b.might) + 0.15 * dLog2(r.resolve / b.resolve))) - 1;
  },
};
