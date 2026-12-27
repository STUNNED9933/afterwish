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
import { wearLevel } from './gear.js'; // (2.77.2)
import { ratings } from '../power.js';
import { itemScore, plusCap, upgradeCost, TEMPER } from './items.js';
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
  /**
   * (2.24.1) What a piece would be worth once the Anvil has worked it as far as the piece now worn in its slot.
   *
   * Found by the progression observatory (tools/progress), 23 December 2026: a hero wore a level 70 sword at +5 from
   * level 70 to level 120, with six level 100 swords made at the Anvil on the way, because each came out at +0 and a
   * +5 is worth two fifths more of every stat. "Wear upgrades" passed them over, the arrow stayed dark, and the Scrap
   * button took them as junk, though the tooltip said "The best level you can wear". A new level's piece is an
   * upgrade; it only has not been worked yet. This says by how much, and what the work costs.
   *
   * Worked to: the worn piece's +, but never past the piece's own cap (items.js plusCap) nor past +10, where a pass
   * stops being sure. Returns null when that is no higher than the piece already is (then gearGain says all there is
   * to say), else { gain, piece, score, plus, scrap, gold, even }: the change in Combat Power as a fraction with the piece
   * worn at that +, whether it is the better piece for piece, its gear score there, the + itself, and the Anvil's
   * price from where the piece stands; `even` is { plus, scrap, gold } for the first + at which it beats what is worn
   * (null when it never does by the hero's power). Reads only; puts everything back.
   */
  gearWorked(item, base = null) {
    const p = this.player;
    if (!item || !p || !this.recalcStats || item.eternal) return null;
    const worn = p.equipped[item.slot];
    if (!worn || worn === item || worn.eternal) return null;
    if (item.cls && item.cls !== this.cls) return null;
    if (item.rv === 5 && wearLevel(item) > p.level) return null; // not theirs to wear yet
    const from = item.plus || 0;
    const to = Math.min(worn.plus || 0, plusCap(item), TEMPER.safe);
    if (!(to > from)) return null;
    let scrap = 0, gold = 0;
    const trial = Object.assign({}, item);
    for (let n = from; n < to; n++) { trial.plus = n; const c = upgradeCost(trial); scrap += c.scrap; gold += c.gold; }
    const b = base || this.gearRatings();
    if (!(b.might > 0) || !(b.resolve > 0)) return null;
    const gainAt = (n) => {
      trial.plus = n;
      const r = this.gearRatings(trial);
      return r.might > 0 && r.resolve > 0 ? dExp(LN2 * (0.85 * dLog2(r.might / b.might) + 0.15 * dLog2(r.resolve / b.resolve))) - 1 : -1;
    };
    const gain = gainAt(to);
    // (2.25.1) and the first + at which it passes what is worn, with the price to there: the work need not be paid
    // for all at once. A level 160 sword against a level 140 one at +10 asks some 285,000 gold to reach +10, which a
    // hero of that level does not have; it is already the better sword several passes sooner.
    let even = null;
    if (gain > 0.0005) {
      let lo = from, hi = to; // (the gain only grows with each pass)
      if (gainAt(lo) > 0.0005) hi = lo;
      else while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (gainAt(mid) > 0.0005) hi = mid; else lo = mid; }
      let es = 0, eg = 0;
      for (let n = from; n < hi; n++) { trial.plus = n; const c = upgradeCost(trial); es += c.scrap; eg += c.gold; }
      even = { plus: hi, scrap: es, gold: eg };
    }
    trial.plus = to;
    // piece for piece: its own stats at that + against the worn piece's own, the level's set left aside. A hero in a
    // full set of five loses the fifth step by changing one piece, so the first piece of a new level can come out
    // even or a little behind while every further one is clear gain; it is still the piece to work on.
    const score = itemScore(trial, this.cls, p.spec);
    const piece = score > itemScore(worn, this.cls, p.spec);
    return { gain, piece, score, plus: to, scrap, gold, even };
  },
  /** (2.24.1) Not better as it stands, but better once worked at the Anvil (gearWorked): by the hero's power, or piece for piece. */
  worthWorking(item, base = null) {
    const w = this.gearWorked(item, base);
    return !!w && (w.gain > 0.0005 || w.piece);
  },
  /**
   * (2.24.1) The pieces to work on: for each slot, the bag's best piece of a higher level than the one worn that is
   * worth working (and is not already an upgrade as it stands: "Wear upgrades" takes those). One a slot, the best by
   * its own stats once worked: that one gets the amber arrow and is safe from the Scrap button; the rest of a bag
   * full of such pieces is junk as before. Returns { slot: bagIndex }.
   */
  anvilPicks(skip = null) {
    const p = this.player, out = {}, best = {};
    if (!p || !this.recalcStats) return out;
    const base = this.gearRatings();
    (p.bag || []).forEach((it, i) => {
      if (!it || it.rv !== 5 || (skip && skip.has(it.id))) return;
      const worn = p.equipped[it.slot];
      if (!worn || (it.tier || 0) <= (worn.tier || 0)) return;
      const w = this.gearWorked(it, base);
      if (!w || !(w.gain > 0.0005 || w.piece)) return;
      if (this.gearGain(it, base) > 0.0005) return; // better already: the green arrow's
      if (!(it.slot in best) || w.score > best[it.slot]) { best[it.slot] = w.score; out[it.slot] = i; }
    });
    return out;
  },
  /**
   * (2.24.1) The other side of gearWorked: a bag piece that beats the worn one only because the worn one, of a higher
   * level, has not been worked yet (it would pass this piece at this piece's own +). A player who has just put a new
   * level's sword on does not want "Wear upgrades" to take it off again, nor a green arrow on the old one.
   */
  outworked(item) {
    const p = this.player;
    if (!item || !p || !this.recalcStats) return false;
    const worn = p.equipped[item.slot];
    if (!worn || worn === item || worn.rv !== 5 || (worn.tier || 0) <= (item.tier || 0) || (worn.plus || 0) >= (item.plus || 0)) return false;
    try { p.equipped[item.slot] = item; return this.worthWorking(worn); } finally { p.equipped[item.slot] = worn; }
  },
};
