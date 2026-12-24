// (2.16.8) Kindled gear: a Burning hero's lent set, forged again at each level, bound, fading at the Burning's end.
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { SLOTS, scrapValue } from '../src/sim/items.js';
import { KINDLED } from '../src/sim/kindled.js';
import { AuctionStore } from '../src/net/auction.js';
let pass = 0, fail = 0;
const ok = (c, name, info = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (info ? '  ' + info : '')); } };
const T = CONFIG.TICK;
const B = CONFIG.BURNING;
const mk = (burning) => { const w = new World({ seed: 4, mode: 'explore', cls: 'warrior', save: Object.assign({ v: 2, level: 1, cls: 'warrior', path: 'berserker', name: 'K', key: 'berserker', made: 1 }, burning ? { burning: 'Winter Burning' } : {}) }); w.step(T); w.loadMap('greenwood', 'town'); for (let i = 0; i < 30; i++) w.step(T); return w; };
{
  const w = mk(true), p = w.player;
  // (2.38.0) the set comes by the Ember Road's chests now (test/emberroad.test.mjs), the first of them at level 1
  ok(!SLOTS.some((s) => p.equipped[s] && p.equipped[s].kindled), 'nothing is lent before a chest is opened');
  p.use.push({ id: 'ember1', n: 1 }, { id: 'ember2', n: 1 }, { id: 'ember3', n: 1 }, { id: 'ember6', n: 1 }); for (const id of ['ember1', 'ember2', 'ember3', 'ember6']) w.command({ type: 'emberOpen', id }); w.step(T);
  const K = SLOTS.map((s) => p.equipped[s]).filter((it) => it && it.kindled);
  ok(p.kindledGiven && K.length === SLOTS.length, 'a Burning hero is given the Kindled set, worn', K.length);
  ok(!mk(false).player.kindledGiven, 'a hero made outside a Burning is not');
  w.gainExp(1e7); for (let i = 0; i < 5; i++) w.step(T);
  const lv = p.level, wpn = p.equipped.weapon;
  ok(lv > 30 && wpn && wpn.kindled && wpn.rarity === KINDLED.rarity(lv) && wpn.plus === KINDLED.plus(lv) && (wpn.ilvl || wpn.tier) >= lv - 10, `levelled to ${lv}: forged again at its level`, JSON.stringify({ r: wpn && wpn.rarity, plus: wpn && wpn.plus, ilvl: wpn && wpn.ilvl }));
  // bound: not traded, stored, sold for anything, auctioned
  const it = p.equipped.helm; p.equipped.helm = null; p.bag.push(it);
  w.tradeSet && w.tradeSet([it.id], 0);
  ok(!(w.trade && w.trade.items && Object.values(w.trade.items).some((L) => L.includes(it.id))), 'it cannot be traded');
  const n0 = (p.stash && p.stash.items.length) || 0; w.loadMap('town', null); w.stashPut(p.bag.indexOf(it));
  ok(((p.stash && p.stash.items.length) || 0) === n0, 'it cannot be stored');
  ok(scrapValue(it) === 0 && AuctionStore.refuse({ kind: 'gear', item: it }, 100, 24), 'scrapped it is worth nothing; the auction refuses it');
  ok(w.toSave().kindledGiven === true, 'the save remembers it was given');
  // the Burning's end: it fades
  w.gainExp(1e14); for (let i = 0; i < 5; i++) w.step(T);
  ok(p.level >= B.until && !SLOTS.some((s) => p.equipped[s] && p.equipped[s].kindled) && !p.bag.some((x) => x && x.kindled), `level ${p.level}: the Kindled gear has faded`);
}
console.log(`kindled: ${pass} passed, ${fail} failed`);
if (fail) process.exitCode = 1;
{
  // (a Burning hero already past the Burning's end when this came: nothing given, and not asked again each step)
  const w = new World({ seed: 4, mode: 'explore', cls: 'warrior', save: { v: 2, level: 160, cls: 'warrior', path: 'berserker', name: 'K', key: 'berserker', made: 1, burning: 'Winter Burning' } });
  w.step(CONFIG.TICK); w.step(CONFIG.TICK);
  ok(w.player.kindledGiven && !Object.values(w.player.equipped).some((it) => it && it.kindled), 'a Burning hero past 150: no Kindled gear, and marked as done');
  console.log(`kindled (past 150): ${pass} passed, ${fail} failed`);
  if (fail) process.exitCode = 1;
}
