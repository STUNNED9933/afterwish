// (2.62.0) Selling to a shop. Ko Ko, 26 December 2026: "Shop NPCs should have different UI, with options to buy and sell."
//
// Any shop in a town buys gear, potions and Ore for gold. The price of a piece is a number of ordinary kills at its own
// level (a Common two, an Immortal a hundred and twenty), so selling never pays better than fighting where the piece
// came from, and never more than the cache it came out of cost. Scrapping gives scrap and Ore instead: gold or materials,
// whichever is short. What was sold can be bought back at the same price, the last SHOP.back things, and it is saved
// with the hero, so a wrong click is never a lost piece.
import { USE, useCount, useAdd, useTake } from './consumables.js';
import { MISC } from './items.js';
import { CONFIG } from '../config.js';
import { dHypot } from './dmath.js';

export const SHOP = { back: 12, potion: 0.25, ore: 0.4, kills: [2, 4, 8, 15, 30, 60, 120] };
/** About the gold of one ordinary kill at a level (measured in the fields). */
const killGold = (L) => { const l = Math.max(1, Math.min(200, Number(L) || 1)); return Math.min(180, 4 + 0.1 * l + 0.007 * l * l); };

/** What a shop pays for a piece of gear; 0: it does not buy it. */
export function gearPrice(it) {
  if (!it || it.eternal || it.kindled || it.starter || it.id === 'starter' || !SHOP.kills[it.rarity]) return 0;
  return Math.max(1, Math.round(killGold(it.tier || it.ilvl) * SHOP.kills[it.rarity]));
}
/** ...for one of something in the Use tab (potions only). */
export const usePrice = (id) => (USE[id] && USE[id].price > 0 ? Math.max(1, Math.floor(USE[id].price * SHOP.potion)) : 0);
/** ...for one of something in the pouch (Ore only: the rest is each spent somewhere else). */
export const miscPrice = (id) => { const m = /^ore(\d+)$/.exec(String(id)); return m && MISC[id] ? Math.max(1, Math.round(killGold(Number(m[1])) * SHOP.ore)) : 0; };

/** What was sold, as saved: whole and known things only. */
export function cleanSold(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.filter((s) => s && typeof s === 'object' && s.gold > 0 && ((s.item && typeof s.item === 'object' && s.item.slot) || ((USE[s.use] || MISC[s.misc]) && s.n > 0)))
    .map((s) => (s.item ? { item: s.item, gold: Math.round(s.gold) } : { [s.use ? 'use' : 'misc']: s.use || s.misc, n: Math.floor(s.n), gold: Math.round(s.gold) })).slice(-SHOP.back);
}

export const shopkeepMethods = {
  /** A shop buys here: in a town, exploring; (2.64.0) or beside the travelling merchant. */
  shopHere() {
    const mc = this.merchant, p = this.player;
    return this.provisionerHere() || (this.mode === 'explore' && !this.trial && !!mc && dHypot(p.x - mc.x, p.z - mc.z) <= CONFIG.INTERACT_RANGE + 1.5);
  },
  /** Sell gear by its id (several at once), or `n` of a potion or an Ore. */
  shopSell(c) {
    const p = this.player;
    if (!this.shopHere()) return;
    p.sold = p.sold || [];
    let gold = 0, count = 0, name = '';
    if (Array.isArray(c.ids)) {
      const trade = this.tradeFor(this.cur.pid), on = new Set((trade && trade.items[this.cur.pid]) || []);
      for (const id of new Set(c.ids.slice(0, 200))) {
        const i = p.bag.findIndex((b) => b && b.id === id), it = p.bag[i], g = gearPrice(it);
        if (!g || it.locked || on.has(it.id)) continue;
        p.bag.splice(i, 1);
        p.sold.push({ item: it, gold: g });
        gold += g; count++; name = it.name;
      }
    } else if (c.use && usePrice(c.use)) {
      const n = Math.min(useCount(p, c.use), Math.max(0, Math.floor(Number(c.n) || 0)));
      if (n > 0) { useTake(p, c.use, n); count = n; name = USE[c.use].name; gold = n * usePrice(c.use); p.sold.push({ use: c.use, n, gold }); }
    } else if (c.misc && miscPrice(c.misc)) {
      const n = Math.min(Math.floor((p.misc && p.misc[c.misc]) || 0), Math.max(0, Math.floor(Number(c.n) || 0)));
      if (n > 0) { p.misc[c.misc] -= n; count = n; name = MISC[c.misc].name; gold = n * miscPrice(c.misc); p.sold.push({ misc: c.misc, n, gold }); }
    }
    if (!count) return;
    if (p.sold.length > SHOP.back) p.sold.splice(0, p.sold.length - SHOP.back);
    p.gold += gold;
    this.emit('shopSold', { gold, count, name, gear: Array.isArray(c.ids), hero: this.cur.pid });
  },
  /** Buy back what was sold, at what it was sold for. `i` counts from the oldest kept; `gold` must match (so a list that moved buys nothing wrong). */
  shopBack(i, goldWas) {
    const p = this.player, s = (p.sold || [])[i];
    if (!s || !this.shopHere() || s.gold !== goldWas) return;
    if (p.gold < s.gold) return this.emit('cantAfford');
    if (s.item) {
      if (p.bag.length >= this.bagSize(p)) return this.emit('bagFull', {});
      p.bag.push(s.item);
    } else if (s.use) {
      const got = useAdd(p, s.use, s.n);
      if (got < s.n) { if (got > 0) useTake(p, s.use, got); return this.emit('useFull', { id: s.use }); }
    } else p.misc[s.misc] = (p.misc[s.misc] || 0) + s.n;
    p.gold -= s.gold;
    p.sold.splice(i, 1);
    this.emit('shopBack', { gold: s.gold, name: s.item ? s.item.name : s.use ? USE[s.use].name : MISC[s.misc].name, hero: this.cur.pid });
  },
};
