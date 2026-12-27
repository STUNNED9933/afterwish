// (2.16.8) Kindled gear: what a hero made in a Burning window wears while it burns. Ko Ko: "burning events should give
// players temporary gear to aid with their fast leveling."
//
// A Burning hero gains three levels for each one earned up to CONFIG.BURNING.until (150): drops fall far behind. The
// Kindled set (weapon, helm, chest, boots, ring) is forged again at the hero's level each time it levels, at what a
// simulated playtest found a player of that level wearing (the journey bot to level 98: Rare early, Epic and Mythic by
// 40 to 60, Mythic and Ancient by 70 to 100, +5 from about 20; past 100, the balance's own rungs). It is bound to the
// hero (never traded, stored, sold for anything or put up for auction) and fades when the Burning does, at 150: by then
// the hero has found better, and it says so ten levels ahead.
import { wearLevel } from './gear.js'; // (2.77.2)
import { CONFIG } from '../config.js';
import { EMBER_GRADE } from './emberroad.js';
import { rollItem, RARITIES, SLOTS, itemScore } from './items.js';

export const KINDLED = {
  /** The rarity a Kindled piece has at a level (index into RARITIES: 2 Rare, 3 Epic, 4 Mythic, 5 Ancient). */
  rarity: (lv) => (lv < 30 ? 2 : lv < 60 ? 3 : lv < 100 ? 4 : 5),
  /** Its enhancement. */
  plus: (lv) => (lv < 20 ? 0 : lv < 100 ? 5 : 7),
  warnAt: 10, // levels before the fade to say it is coming
};

/** A fixed stream for a piece (no world randomness spent: a Kindled piece is the same for the same hero and level). */
const lcg = (seed) => { let s = seed >>> 0 || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };

export const isKindled = (it) => !!(it && it.kindled);

export const kindledMethods = {
  /**
   * Forge (or forge again) the Kindled set at the hero's level; let it fade at the Burning's end. (2.38.0) The pieces come from the
   * Ember Road's chests now (sim/emberroad.js): `add`, the slots a chest just opened holds; without it, only what the hero has is
   * forged again. A set's rarity is the best chest's opened, never past its level's. Returns the pieces forged.
   */
  kindleGear(add = null) {
    const p = this.player, B = CONFIG.BURNING;
    if (!p || !p.burning || !B) return [];
    if (p.level >= B.until) { p.kindledGiven = true; this.kindleFade(); return []; } // (past the Burning: nothing to give, and not asked again)
    const lv = p.level, rar = p.ember && p.ember.grade < 9 ? Math.min(KINDLED.rarity(lv), EMBER_GRADE[p.ember.grade] || 2) : KINDLED.rarity(lv), plus = KINDLED.plus(lv);
    const had = new Set(), made = [];
    for (const slot of SLOTS) {
      const it = this.kindledMake(slot, lv, rar, plus);
      if (!it) continue;
      let done = false;
      if (isKindled(p.equipped[slot])) { p.equipped[slot] = it; done = true; }
      const bi = p.bag.findIndex((x) => isKindled(x) && x.slot === slot);
      if (bi >= 0) { p.bag[bi] = it; done = true; }
      if (done) { had.add(slot); made.push(it); continue; }
      if (!add || !add.includes(slot)) continue; // (one taken off and scrapped is gone, till a later chest forges the set again)
      const cur = p.equipped[slot];
      if (!cur) p.equipped[slot] = it;
      else if (!cur.eternal && itemScore(it, this.cls) >= itemScore(cur, this.cls)) { p.equipped[slot] = it; p.bag.push(cur); } // (as good as what is worn, or better: on; it grows)
      else p.bag.push(it);
      made.push(it);
      had.add(slot);
    }
    if (had.size && !add) this.emit('kindled', { level: lv, warn: B.until - lv <= KINDLED.warnAt ? B.until : 0 });
    this.recalcStats();
    return made;
  },
  /** (2.38.0) A Burning hero's first step out in the world: the road is shown (it was: the whole set, given at once). */
  kindleStart() {
    const p = this.player;
    p.kindledGiven = true;
    if (p.level >= CONFIG.BURNING.until) return;
    p.ember = p.ember || { got: [], grade: 0, slots: [] };
    this.emit('emberRoad', { first: true });
  },
  kindledMake(slot, lv, rar, plus) {
    const r = lcg(lv * 131 + SLOTS.indexOf(slot) * 7919 + 17);
    const it = rollItem(r, lv, { minRarity: rar, weights: RARITIES.map((_, i) => (i === rar ? 1 : 0)), slot, cls: this.cls });
    if (!it) return null;
    it.id = `kindled-${slot}`;
    it.kindled = true;
    it.plus = plus;
    it.stars = Math.round(plus / 2);
    it.name = `Kindled ${it.name}`;
    it.flames = [];
    return it;
  },
  /** The Burning is over for this hero: its Kindled gear fades (from wherever it is). */
  kindleFade(moved = false) {
    const p = this.player;
    let n = 0;
    for (const slot of SLOTS) if (isKindled(p.equipped[slot])) { p.equipped[slot] = null; n++; }
    if (p.bag.some(isKindled)) { const before = p.bag.length; p.bag = p.bag.filter((it) => !isKindled(it)); n += before - p.bag.length; }
    if (!n) return;
    // what it leaves bare, the best in the bag fills
    for (const slot of SLOTS) {
      if (p.equipped[slot]) continue;
      let best = -1, bs = -Infinity;
      p.bag.forEach((it, i) => { if (it && it.slot === slot && (!it.cls || it.cls === this.cls) && !(wearLevel(it) > p.level)) { const sc = (it.rarity || 0) * 1000 + (it.ilvl || 0); if (sc > bs) { bs = sc; best = i; } } });
      if (best >= 0) { p.equipped[slot] = p.bag[best]; p.bag.splice(best, 1); }
    }
    this.recalcStats();
    this.emit('kindledFade', { n, moved });
  },
};
