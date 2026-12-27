// (2.67.0) Gear for your other characters. Ko Ko, 26 Dec 2026: "I also don't think currently players will be aware of the storage system, which is quite powerful and a good incentive for
// players to try new characters. However the current issue is that different class characters may not have the gear drops that can help their alt characters ... should have a chance to
// drop for other class types (but we should be careful of players who may feel sad getting good drops but for the wrong class, while not making the class type trivial by allow them to
// change the gear class type)".
// So: a piece for another class is always on top of what a kill gives, never in place of it, and it is never in the way. It is made for a character the account has (its class, a tier it can
// wear soon) and goes straight to the storage, the best of its kind kept. It cannot be made another class's.
import { CLASSES } from './classes.js';
import { wearLevel, GEAR_TIERS, GEAR_SLOTS, tierFor, makePiece, classBound } from './gear.js';
import { STASH_SIZE, cleanStash } from './gearsources.js';
import { itemScore } from './items.js';

/** Chances: a boss that pays pieces, a Storied enemy or Wishthief, an elite; an ordinary enemy as often as its own field gear, times `field`. `own`: how often it is for a class the account
 *  plays; `ahead`: how many levels past that character it may be; `room`: slots of the storage it leaves to the player. */
export const ALT = { boss: 0.4, rare: 0.12, elite: 0.03, field: 0.35, own: 0.8, ahead: 9, room: 8 };
const lowest = GEAR_TIERS[0];

/** Whom the next one is for: { cls, level (theirs, or null: nobody of that class yet) }. `fellows`: the account's other classes by highest level (World p.fellows). */
export function altFor(rng, cls, fellows) {
  const all = Object.keys(CLASSES).filter((c) => c !== cls), mine = all.filter((c) => fellows && fellows[c] > 0);
  const from = mine.length && rng() < ALT.own ? mine : all, who = from[Math.floor(rng() * from.length)];
  return { cls: who, level: (fellows && fellows[who]) || null };
}
/** The piece: of the kill's tier, or the highest its character may soon wear if that is lower. Armour below the tiers where it is a class's own fits anyone, so for a class nobody plays yet it is a
 *  piece only that class can use. `alt`: whom it was found for. */
export function altPiece(rng, who, lv, opts = {}) {
  const at = tierFor(Math.max(lowest, Math.min(180, lv))), can = who.level ? tierFor(Math.max(lowest, Math.min(180, who.level + ALT.ahead))) : at, tier = Math.min(at, can);
  const slots = who.level ? GEAR_SLOTS : GEAR_SLOTS.filter((s) => classBound(s, tier));
  const it = makePiece(rng, { slot: slots[Math.floor(rng() * slots.length)], tier, cls: who.cls, ...opts });
  it.alt = who.cls;
  return it;
}
/** Is this piece from the storage one this hero could put on now, and better than what it wears there? */
export const stashBetter = (it, p, cls, spec) => !!it && (!it.cls || it.cls === cls) && !(it.rv === 5 && wearLevel(it) > p.level) && itemScore(it, cls, spec) > itemScore(p.equipped[it.slot], cls, spec);

export const altMethods = {
  /** After a kill: perhaps one for another character. `kind`: 'boss', 'rare', 'elite', or a chance. */
  altDrop(kind, lv, opts = {}) {
    const p = this.player;
    if (this.trial || this.practice || this.realm || !p.stash) return null;
    const rng = this.streamRng('alt', this.ticks * 31 + this.nextId), chance = typeof kind === 'number' ? kind : ALT[kind];
    if (!(rng() < chance)) return null;
    const who = altFor(rng, this.cls, p.fellows), it = altPiece(rng, who, lv, opts);
    if (!this.altKeep(it)) return null;
    this.emit('altGear', { hero: this.cur.pid, name: it.name, slot: it.slot, cls: it.alt, tier: it.tier, rarity: it.rarity, level: who.level });
    return it;
  },
  /** Into the storage: the best of each class and slot is kept, and the other is Ore. True if this one stayed. */
  altKeep(it) {
    const p = this.player;
    p.stash = cleanStash(p.stash);
    const items = p.stash.items, at = items.findIndex((o) => o.alt === it.alt && o.slot === it.slot);
    if (at >= 0) {
      const worse = itemScore(it, it.alt) <= itemScore(items[at], it.alt) ? it : items[at];
      this.scrapOre(worse);
      if (worse === it) return false;
      items.splice(at, 1);
    } else if (items.length >= STASH_SIZE - ALT.room) { this.scrapOre(it); return false; }
    items.push(it);
    return true;
  },
};
