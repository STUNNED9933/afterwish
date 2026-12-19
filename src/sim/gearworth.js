// (2.12.2) Is a piece an upgrade? By the hero's real power with it on.
//
// Ko Ko, 20 December 2026: "it seems wrong for a weapon with perfect flame to be not considered an upgrade". The
// green arrow, "Wear upgrades" and the bag's advice compared gear scores, which count each stat at one fixed worth for
// everyone. A piece's worth depends on the hero: their class's main stat, their level (an Attack point is worth less as
// Attack grows; a Damage % is worth the same), their sets. gearGain puts the piece on, works the hero's stats out as the
// rules do (recalcStats), and reads Combat Power's two parts (power.js: Might, how hard you hit; Resolve, how much you
// can take), then puts everything back exactly as it was. Combat Power is Might^0.85 x Resolve^0.15; for a change of
// one piece that is, near enough, 0.85 of Might's change and 0.15 of Resolve's, which needs no powers (the same in every
// browser). Returns the change as a fraction: 0.05 is 5% stronger, below 0 weaker, 0 for what is worn.
import { ratings } from '../power.js';
import { itemScore } from './items.js';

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
    return 0.85 * (r.might / b.might - 1) + 0.15 * (r.resolve / b.resolve - 1);
  },
};
