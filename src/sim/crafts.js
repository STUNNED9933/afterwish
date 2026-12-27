// (2.53.0) The Wishkeep's trades. Ko Ko, 25 December 2026: "reconsider the unlock conditions for the wishkeep and the buildings inside. this is intended to be an more
// idle form of gameplay for players to opt into. Also the rewards are not that desirable, maybe give potential cubes and crafting materials for professions ... The
// profession NPCs can be located in the wishkeep."
//
// Three of the keep's people each have a trade. The keep's works and its Nights bring in materials whether you play or not; you leave an order with one of them, it
// takes its hours by the clock, and you collect it when you come by. Every order teaches the trade: better recipes, more orders at once, and now and then fine work
// (twice as many). Everything they make is for the hero who collects it, so an old keep looks after a new hero.
//
// The keep is the account's (player.keep, carried with the wallet): `mats` what it holds, `crafts` each trade's experience and orders. Here: the rules, and the
// World's own methods for them (mixed in at the end of world.js).
import { oreId, oreTierOf } from './gearsources.js';
import { sizeFor, useCount, useTake } from './consumables.js';
import { rollHeroGear, WORKS, WORK_IDS, ARMORY_MAX, HERO_GEAR, HERO_RARITY, HERO_SLOT_NAMES, NIGHT } from './wishkeep.js';

export const MATS = {
  leaf: { name: 'Moonleaf', color: '#8fd08a', from: 'the keep\'s fields, by the hour' },
  iron: { name: 'Hearth Iron', color: '#c0c8d8', from: 'the keep\'s mines, by the hour' },
  nightglass: { name: 'Night-glass', color: '#a08aff', from: 'the first three Nights held each day (more from a higher one), raids, and slowly from the deeper mines' },
};
export const MAT_IDS = Object.keys(MATS);
/** What the works bring in an hour for each of their levels, and how the Nights pay. */
export const MAT_PAY = { field: 0.8, mine: 0.8, deep: 0.12, nights: 3, night: (L) => 4 + Math.floor(L / 2), raid: (L) => 1 + Math.floor(L / 10), start: { leaf: 14, iron: 14, nightglass: 8 }, cap: 9999 };

export const CRAFTS = {
  smith: { who: 'bastian', name: 'Smithing', what: 'gear from Ore, scrap, arms for the keep, Anvil Wards' },
  glass: { who: 'maren', name: 'Glasswork', what: 'Recasting Sand, Lucky Stars and the prisms that change a piece\'s Bonus Lines' },
  brew: { who: 'liesl', name: 'Brewing', what: 'potions, elixirs, and draughts that teach you faster' },
};
export const CRAFT_IDS = Object.keys(CRAFTS);
export const craftOf = (who) => CRAFT_IDS.find((c) => CRAFTS[c].who === who) || null;
export const CRAFT_MAX = 10;
/** Experience from a trade's level to the next: an order teaches ten for each hour it takes. */
export const craftNeed = (lvl) => (lvl >= CRAFT_MAX ? Infinity : 30 * lvl);
export const CRAFT_XP = 10;
/** Orders a trade can have on at once. */
export const craftSlots = (lvl) => 1 + (lvl >= 3) + (lvl >= 6) + (lvl >= 9);
/** The chance an order comes out as fine work (twice as many). */
export const craftFine = (lvl) => 0.03 * lvl;
/** The very first order a keep gives is a small one, done while you watch. */
export const CRAFT_FIRST = 20; // seconds

// `pic`: its picture (ui/goods.js). `give`: what whoever collects it gets (craftGive).
export const RECIPES = [
  { id: 'scrap', craft: 'smith', lvl: 1, h: 1, cost: { iron: 6 }, give: { scrap: 250 }, pic: 'scrap', name: '250 Anvil scrap', desc: 'For the Anvil: every pass costs scrap.' },
  { id: 'ore', craft: 'smith', lvl: 2, h: 2, cost: { iron: 10 }, give: { ore: 10 }, pic: 'ore', name: '10 Ore', desc: 'Of your own level\'s kind, for the gear he makes.' },
  { id: 'arms', craft: 'smith', lvl: 4, h: 4, cost: { iron: 16, nightglass: 4 }, give: { arms: 1 }, pic: 'hammer', name: 'Arms for the keep', desc: 'A piece of Hero gear, a little better than your best Night gives.' },
  { id: 'ward', craft: 'smith', lvl: 6, h: 8, cost: { iron: 36, nightglass: 8 }, give: { misc: 'ward', n: 1 }, pic: 'ward', name: 'Anvil Ward', desc: 'Stops one break on the Anvil.' },
  { id: 'orecart', craft: 'smith', lvl: 9, h: 10, cost: { iron: 50 }, give: { ore: 60 }, pic: 'ore', name: 'A cart of Ore', desc: '60 of your own level\'s kind: enough for five pieces of gear.' },
  { id: 'sand', craft: 'glass', lvl: 1, h: 1, cost: { nightglass: 3 }, give: { misc: 'sand', n: 4 }, pic: 'sand', name: '4 Recasting Sand', desc: 'Rolls a piece\'s flames again.' },
  { id: 'star', craft: 'glass', lvl: 2, h: 3, cost: { nightglass: 8, leaf: 6 }, give: { misc: 'sigil', n: 1 }, pic: 'sigil', name: 'Lucky Star', desc: 'Half again as many drops for 30 minutes, bosses\' rare ones too.' },
  { id: 'prism', craft: 'glass', lvl: 3, h: 5, cost: { nightglass: 12, iron: 6 }, give: { cube: 'prism', n: 1 }, pic: 'prism', name: 'Dull Prism', desc: 'Rolls a piece\'s Bonus Lines again, up to Epic.' },
  { id: 'starfire', craft: 'glass', lvl: 5, h: 8, cost: { nightglass: 24 }, give: { misc: 'starfire', n: 1 }, pic: 'starfire', name: 'Starfire', desc: 'Rolls a piece\'s flames again, better than Sand.' },
  { id: 'wishglass', craft: 'glass', lvl: 7, h: 12, cost: { nightglass: 60, iron: 20 }, give: { cube: 'wishglass', n: 1 }, pic: 'wishglass', name: 'Wishglass', desc: 'Rolls a piece\'s Bonus Lines again, up to Mythic.' },
  { id: 'potions', craft: 'brew', lvl: 1, h: 1, cost: { leaf: 6 }, give: { potions: 20 }, pic: 'hp4', name: '20 health and 20 mana potions', desc: 'The largest your level can drink.' },
  { id: 'elixir', craft: 'brew', lvl: 2, h: 2, cost: { leaf: 8 }, give: { use: 'elixir', n: 4 }, pic: 'elixir', name: '4 Wishbloom Elixirs', desc: 'Half your health and mana back.' },
  { id: 'draught', craft: 'brew', lvl: 4, h: 6, cost: { leaf: 20, nightglass: 4 }, give: { use: 'draught', n: 1 }, pic: 'draught', name: 'Ember Draught', desc: '50% more EXP for 15 minutes.' },
  { id: 'wishing', craft: 'brew', lvl: 6, h: 6, cost: { leaf: 24 }, give: { use: 'wishing', n: 4 }, pic: 'wishing', name: '4 Wishing Elixirs', desc: 'All your health and mana back.' },
  { id: 'apscroll', craft: 'brew', lvl: 8, h: 12, cost: { leaf: 60, nightglass: 10 }, give: { misc: 'apScroll', n: 1 }, pic: 'apScroll', name: 'Stat Reset Scroll', desc: 'Every stat point back, to place again.' },
];
export const RECIPE_BY_ID = Object.fromEntries(RECIPES.map((r) => [r.id, r]));

const int = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.floor(Number.isFinite(+v) ? +v : lo)));
/** A keep's materials and trades from a save, every field checked (a keep from before the trades: the start's materials). */
export function cleanCrafts(raw, k) {
  const m = raw && raw.mats && typeof raw.mats === 'object' ? raw.mats : null;
  k.mats = {};
  for (const id of MAT_IDS) k.mats[id] = m ? int(m[id], 0, MAT_PAY.cap) : MAT_PAY.start[id];
  k.matAcc = {};
  for (const id of MAT_IDS) k.matAcc[id] = Math.max(0, Math.min(1, Number(raw && raw.matAcc && raw.matAcc[id]) || 0));
  k.crafts = {};
  for (const c of CRAFT_IDS) {
    const r = raw && raw.crafts && raw.crafts[c];
    const lvl = int(r && r.lvl, 1, CRAFT_MAX);
    k.crafts[c] = {
      lvl, xp: int(r && r.xp, 0, 1e6),
      orders: (r && Array.isArray(r.orders) ? r.orders : []).filter((o) => o && RECIPE_BY_ID[o.id] && RECIPE_BY_ID[o.id].craft === c).slice(0, craftSlots(CRAFT_MAX)).map((o) => ({ id: o.id, at: int(o.at, 0, 1e15), until: int(o.until, 0, 1e15) })),
    };
  }
  k.ordered = int(raw && raw.ordered, 0, 1e9); // orders ever given
  k.hurried = int(raw && raw.hurried, 0, 1); // (2.77.4) the keep's free Quick Glass, used
  k.glassDay = { d: int(raw && raw.glassDay && raw.glassDay.d, 0, 1e7), n: int(raw && raw.glassDay && raw.glassDay.n, 0, 99) }; // Nights that have paid Night-glass today
}
/** What the keep's works bring in of each material, an hour. */
export function matRates(k) {
  const out = { leaf: 0, iron: 0, nightglass: 0 };
  for (const id of WORK_IDS) {
    const lvl = (k && k.works && k.works[id]) || 0;
    if (!lvl) continue;
    if (WORKS[id].kind === 'fields') out.leaf += MAT_PAY.field * lvl;
    else { out.iron += MAT_PAY.mine * lvl; if (id !== 'mine') out.nightglass += MAT_PAY.deep * lvl; }
  }
  return out;
}
/** Orders done and waiting, at this time (ms). */
export const ordersReady = (k, now) => (k && k.crafts ? CRAFT_IDS.reduce((n, c) => n + k.crafts[c].orders.filter((o) => o.until <= now).length, 0) : 0);

/** (2.53.0) Lucky Stars: what a Remnant Sigil has become. */
export const LUCK = { more: 0.5, secs: 1800, most: 7200 };

export const craftMethods = {
  /** The works' materials, for the hours gone by (keepClock). */
  keepMats(hours) {
    const k = this.player.keep, r = matRates(k), got = {};
    for (const id of MAT_IDS) {
      const x = r[id] * hours + (k.matAcc[id] || 0), n = Math.floor(x);
      k.matAcc[id] = Math.round((x - n) * 1000) / 1000;
      k.mats[id] = Math.min(MAT_PAY.cap, (k.mats[id] || 0) + n);
      if (n) got[id] = n;
    }
    return got;
  },
  /** A Night or a raid held: its Night-glass (the first three Nights a day). Returns how much. */
  keepNightGlass(L, raid) {
    const k = this.player.keep, d = Math.floor((k.last || Date.now()) / 86400000);
    if (!raid) {
      if (k.glassDay.d !== d) k.glassDay = { d, n: 0 };
      if (k.glassDay.n >= MAT_PAY.nights) return 0;
      k.glassDay.n++;
    }
    const n = raid ? MAT_PAY.raid(L) : MAT_PAY.night(L);
    k.mats.nightglass = Math.min(MAT_PAY.cap, (k.mats.nightglass || 0) + n);
    return n;
  },
  /** (2.56.0) A trade's record, if this hero stands in their own keep and its settler has come: else null. */
  tradeAt(craft) { const k = this.player.keep; return this.inKeep() && k.crafts && k.settlers[CRAFTS[craft].who] ? k.crafts[craft] : null; },
  /** (2.56.0) Experience for a trade: its new level if it rose, else 0. */
  tradeLearn(craft, xp) {
    const C = this.player.keep.crafts[craft];
    let up = 0;
    C.xp += Math.round(xp);
    while (C.xp >= craftNeed(C.lvl)) { C.xp -= craftNeed(C.lvl); C.lvl++; up = C.lvl; }
    if (C.lvl >= CRAFT_MAX) C.xp = 0;
    return up;
  },
  /** Leave an order with one of the keep's people. */
  keepCraft(id) {
    const k = this.player.keep, R = RECIPE_BY_ID[id];
    if (!this.inKeep() || !R) return;
    const C = k.crafts[R.craft];
    if (!k.settlers[CRAFTS[R.craft].who] || C.lvl < R.lvl) return this.emit('craftShut', { id, need: R.lvl });
    if (C.orders.length >= craftSlots(C.lvl)) return this.emit('craftFull', { craft: R.craft, slots: craftSlots(C.lvl) });
    for (const m in R.cost) if ((k.mats[m] || 0) < R.cost[m]) return this.emit('keepShort', { what: 'mat', name: MATS[m].name, need: R.cost[m], have: k.mats[m] || 0 });
    for (const m in R.cost) k.mats[m] -= R.cost[m];
    const at = k.last || 0, secs = k.ordered ? R.h * 3600 : CRAFT_FIRST;
    k.ordered++;
    C.orders.push({ id, at, until: at + secs * 1000 });
    this.emit('craftOrdered', { id, craft: R.craft, secs });
  },
  /** (2.77.4) A Quick Glass turned over an order: it is done now. The keep's first is free (its tutorial). `i`: which of the trade's orders. */
  keepHurry(craft, i) {
    const p = this.player, k = p.keep, C = k && k.crafts && k.crafts[craft], o = C && C.orders[i | 0];
    if (!k || !this.inKeep() || !k.last || !o || o.until <= k.last) return;
    if (k.hurried) { if (useCount(p, 'quickglass') < 1) return this.emit('keepShort', { what: 'glass', name: 'Quick Glass', need: 1, have: 0 }); useTake(p, 'quickglass', 1); } else k.hurried = 1;
    o.until = k.last; this.emit('craftHurried', { id: o.id, craft });
  },
  /** Take what is done: one trade's, or everybody's. */
  keepCollect(craft) {
    const k = this.player.keep;
    if (!this.inKeep() || !k.last) return;
    const got = [];
    for (const c of CRAFT_IDS) {
      if (craft && craft !== c) continue;
      const C = k.crafts[c];
      for (const o of C.orders.filter((x) => x.until <= k.last)) {
        const R = RECIPE_BY_ID[o.id], fine = this.streamRng('keepcraft', o.at % 1e9 + k.ordered)() < craftFine(C.lvl);
        C.orders.splice(C.orders.indexOf(o), 1);
        this.craftGive(R, fine ? 2 : 1);
        const up = this.tradeLearn(c, R.h * CRAFT_XP);
        got.push({ id: o.id, craft: c, fine, up });
      }
    }
    if (got.length) this.emit('craftGot', { got });
  },
  /** What an order gives the hero who collects it, `x` times over. */
  craftGive(R, x) {
    const p = this.player, G = R.give, k = p.keep;
    if (G.scrap) p.scrap += G.scrap * x;
    else if (G.ore) this.giveOre(oreId(oreTierOf(p.level)), G.ore * x);
    else if (G.misc) this.giveMisc(G.misc, G.n * x);
    else if (G.cube) this.giveCube(G.cube, G.n * x);
    else if (G.use) this.giveUse(G.use, G.n * x);
    else if (G.potions) for (const kind of ['hp', 'mp']) this.giveUse(sizeFor(kind, p.level), G.potions * x);
    else if (G.arms) for (let i = 0; i < x; i++) {
      const g = rollHeroGear(this.streamRng('keeparms', ++k.gearN), Math.max(1, Math.min(NIGHT.max, (k.nightMax || 0) + 2)), 'g' + k.gearN);
      if (k.armory.length >= ARMORY_MAX) k.stone += HERO_GEAR.salvage(g); else k.armory.push(g);
      this.emit('craftArms', { name: g.name, rar: HERO_RARITY.names[g.r], slot: HERO_SLOT_NAMES[g.slot] });
    }
  },
  /**
   * (2.53.0) A Lucky Star, broken open. Ko Ko: "remnant sigils can be changed, perhaps it can be used to improve drop chances (like maple)": half again as much of what
   * enemies drop for thirty minutes, spent only outside towns, and up to two hours kept.
   */
  luckUse() {
    const p = this.player;
    if (this.trial || p.dead || !((p.misc.sigil || 0) > 0)) return;
    if ((p.luckLeft || 0) + LUCK.secs > LUCK.most) return this.emit('luckFull', {});
    p.misc.sigil--;
    p.luckLeft = (p.luckLeft || 0) + LUCK.secs;
    this.emit('luckOn', { left: p.luckLeft, have: p.misc.sigil, x: p.x, z: p.z });
  },
  luckTick(dt) {
    const p = this.player;
    if (p.dead || !this.map || this.map.safe) return;
    p.luckLeft = Math.max(0, p.luckLeft - dt);
    if (!p.luckLeft) this.emit('luckOut', {});
  },
  /** What a drop's chance is multiplied by while one shines. */
  starLuck() { return this.player.luckLeft > 0 ? 1 + LUCK.more : 1; },
};
