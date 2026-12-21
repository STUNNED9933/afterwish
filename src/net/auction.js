// (2.5.3) The Auction House (Ko Ko: "add a auction shop just like in maple that players can interact with. player can sell
// their cubes or even non-eternity gear upgraded or not, with listings lasting a certain period"), MapleStory's.
//
// A seller lists a piece of gear from their bag (any but an Eternal, upgraded or not) or some of their cubes, at a price in
// gold, for 12, 24 or 48 hours. The goods leave the hero at once and are held here. Anyone else may buy it outright;
// the seller's gold (less the house's cut) waits in their Auction box, and so does anything that did not sell in time or
// was taken back. A box is the account's: any of its heroes collects it, at the Auction House.
//
// This is the server's alone (net/shards.js uses it; game-server/server.mjs keeps it in a file). It never touches a
// hero: the shard takes the goods off the hero, hands them here, and puts what comes back onto the hero.
import { CONFIG } from '../config.js';

const A = () => CONFIG.AUCTION;
const clampInt = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.floor(Number(v) || 0)));

export class AuctionStore {
  /** `data`: what save() gave before (or nothing); `onChange()`: called after every change (to write it down). */
  constructor(data = null, onChange = () => {}) {
    this.listings = new Map();
    this.boxes = new Map(); // account -> { gold, items: [], cubes: {}, notes: [] }
    this.nextId = 1;
    this.onChange = onChange;
    if (data) this.load(data);
  }
  load(d) {
    for (const L of d.listings || []) if (L && L.id) this.listings.set(L.id, L);
    for (const [k, b] of Object.entries(d.boxes || {})) this.boxes.set(k, { gold: b.gold || 0, items: b.items || [], cubes: b.cubes || {}, notes: b.notes || [] });
    this.nextId = Math.max(1, d.nextId || 1);
  }
  save() {
    return { v: 1, nextId: this.nextId, listings: [...this.listings.values()], boxes: Object.fromEntries(this.boxes) };
  }
  changed() { this.onChange(); }
  boxOf(acct) {
    if (!this.boxes.has(acct)) this.boxes.set(acct, { gold: 0, items: [], cubes: {}, notes: [] });
    return this.boxes.get(acct);
  }
  mine(acct) { return [...this.listings.values()].filter((L) => L.seller.acct === acct); }

  /** Can this be listed at all? A reason if not. */
  static refuse(goods, price, hours) {
    const C = A();
    if (!goods) return 'Choose something to sell.';
    if (goods.kind === 'gear') {
      if (!goods.item || typeof goods.item !== 'object') return 'Choose something to sell.';
      if (goods.item.eternal) return 'Eternal pieces cannot be sold.';
      if (goods.item.kindled) return 'Kindled gear is lent by the Burning: it cannot be sold.'; // (2.16.8)
    } else if (goods.kind === 'cube') {
      if (!goods.key || !(goods.n >= 1)) return 'Choose how many to sell.';
      if (goods.key === 'eternalFragment' || goods.key === 'eternalEssence') return 'Bound to its hero: it cannot be sold.'; // (2.16.8)
    } else return 'That cannot be sold here.';
    if (!(price >= C.minPrice && price <= C.maxPrice)) return `A price from ${C.minPrice.toLocaleString()} to ${C.maxPrice.toLocaleString()} gold.`;
    if (!C.hours.includes(hours)) return 'Choose how long it stays up.';
    return null;
  }

  /** Put goods up. `seller`: { acct, char, name, cls }. Returns the listing, or { no: reason }. */
  list(seller, goods, price, hours, now = Date.now()) {
    price = clampInt(price, 0, 1e12);
    hours = clampInt(hours, 0, 1000);
    const why = AuctionStore.refuse(goods, price, hours);
    if (why) return { no: why };
    if (this.mine(seller.acct).length >= A().perAccount) return { no: `You have ${A().perAccount} things up already. Wait for one to sell, or take one back.` };
    const L = { id: `a${this.nextId++}`, seller: { acct: seller.acct, char: seller.char || '', name: String(seller.name || 'Someone').slice(0, 24) }, kind: goods.kind, price, at: now, until: now + hours * 3600e3 };
    if (goods.kind === 'gear') { L.item = goods.item; L.cls = goods.item.cls || null; L.slot = goods.item.slot || null; L.level = goods.item.ilvl || goods.item.level || 1; L.rarity = goods.item.rarity || 0; L.plus = goods.item.plus || 0; }
    else { L.cube = { key: goods.key, n: clampInt(goods.n, 1, 9999) }; }
    this.listings.set(L.id, L);
    this.changed();
    return L;
  }

  /** What is up, as buyers see it (filters: kind, slot, cls, minLevel, maxLevel, q; sort: 'price' | 'new' | 'level'). */
  browse(f = {}, now = Date.now()) {
    let out = [...this.listings.values()].filter((L) => L.until > now);
    if (f.kind) out = out.filter((L) => L.kind === f.kind);
    if (f.slot) out = out.filter((L) => L.slot === f.slot);
    if (f.cls) out = out.filter((L) => L.kind !== 'gear' || !L.cls || L.cls === f.cls);
    if (f.minLevel) out = out.filter((L) => L.kind !== 'gear' || L.level >= f.minLevel);
    if (f.maxLevel) out = out.filter((L) => L.kind !== 'gear' || L.level <= f.maxLevel);
    if (f.q) { const q = String(f.q).toLowerCase().slice(0, 40); out = out.filter((L) => (L.item && String(L.item.name || '').toLowerCase().includes(q)) || (L.cube && L.cube.key.includes(q))); }
    const by = f.sort === 'new' ? (a, b) => b.at - a.at : f.sort === 'level' ? (a, b) => (b.level || 0) - (a.level || 0) || a.price - b.price : (a, b) => a.price - b.price || a.at - b.at;
    return out.sort(by).slice(0, A().page);
  }

  /** Buy outright. `buyer`: { acct }; `gold`: what they hold. Returns { L, cost } or { no }. Takes the listing off. */
  buy(id, buyer, gold, now = Date.now()) {
    const L = this.listings.get(id);
    if (!L || L.until <= now) return { no: 'That has already gone.' };
    if (L.seller.acct === buyer.acct) return { no: 'That is your own listing (take it back under My listings).' };
    if (gold < L.price) return { no: `It costs ${L.price.toLocaleString()} gold (you have ${Math.floor(gold).toLocaleString()}).` };
    this.listings.delete(id);
    const B = this.boxOf(L.seller.acct), get = Math.floor(L.price * (1 - A().cut));
    B.gold += get;
    B.notes.push({ at: now, text: `Sold: ${what(L)} for ${L.price.toLocaleString()} gold (${get.toLocaleString()} to you after the house's ${Math.round(A().cut * 100)}%).` });
    if (B.notes.length > 30) B.notes.splice(0, B.notes.length - 30);
    this.changed();
    return { L, cost: L.price };
  }

  /** Take back your own listing: its goods go to your box. */
  cancel(id, acct, now = Date.now()) {
    const L = this.listings.get(id);
    if (!L || L.seller.acct !== acct) return { no: 'That is not yours to take back.' };
    this.listings.delete(id);
    this.toBox(L, `Taken back: ${what(L)}.`, now);
    this.changed();
    return { L };
  }

  /** Whatever's time is up goes back to its seller's box. Returns how many. */
  expire(now = Date.now()) {
    let n = 0;
    for (const L of [...this.listings.values()]) if (L.until <= now) { this.listings.delete(L.id); this.toBox(L, `Did not sell in time: ${what(L)}.`, now); n++; }
    if (n) this.changed();
    return n;
  }
  toBox(L, text, now) {
    const B = this.boxOf(L.seller.acct);
    if (L.kind === 'gear') B.items.push(L.item);
    else B.cubes[L.cube.key] = (B.cubes[L.cube.key] || 0) + L.cube.n;
    B.notes.push({ at: now, text });
    if (B.notes.length > 30) B.notes.splice(0, B.notes.length - 30);
  }

  /**
   * Hand over a box: `room` is how many pieces the hero's bag can take. Returns { gold, items, cubes } taken out (items
   * past the room stay in the box).
   */
  collect(acct, room) {
    const B = this.boxes.get(acct);
    if (!B) return { gold: 0, items: [], cubes: {} };
    const items = B.items.splice(0, Math.max(0, room));
    const out = { gold: B.gold, items, cubes: B.cubes };
    B.gold = 0;
    B.cubes = {};
    return out; // (no write here: the shard writes once the hero has it, so a crash in between can never lose it)
  }
}

/** A listing in words. */
export function what(L) {
  if (L.kind === 'cube') return `${L.cube.n} × ${L.cube.key}`;
  const it = L.item || {};
  return `${it.name || 'a piece'}${it.plus ? ` +${it.plus}` : ''}`;
}
