// (2.38.0) The Ember Road (sim/emberroad.js): stops, chests, draughts, the choice to burn, a flame carried over, and old saves.
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { SLOTS } from '../src/sim/items.js';
import { ROAD, roadReady, roadRes, EMBER_CHEST, burnExtra, roadGoods } from '../src/sim/emberroad.js';
import { USE, useCount } from '../src/sim/consumables.js';
import { lightFlame, burnAllowance, newCharSave } from '../src/sim/chars.js';
import { TITLES } from '../src/sim/titles.js';
import { FRIEND_CMDS } from '../src/net/cmds.js';
let pass = 0, fail = 0;
const ok = (c, name, info = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (info !== '' ? '  ' + info : '')); } };
const T = CONFIG.TICK, B = CONFIG.BURNING, NOW = Date.parse('2026-12-25T12:00:00Z'), W = B.windows[0].name;
const hero = (o = {}) => { const w = new World({ seed: 4, mode: 'explore', cls: 'warrior', save: { v: 2, level: 1, cls: 'warrior', path: 'berserker', name: 'K', key: 'berserker', made: 1, burning: W, ...o } }); w.step(T); return w; };
const evs = (w) => { w.step(T); return w.drainEvents ? w.drainEvents() : w.events; };
const lent = (p) => SLOTS.filter((s) => p.equipped[s] && p.equipped[s].kindled);
{
  ok(ROAD.length === 12 && ROAD[0].at === 1 && ROAD[11].at === B.until && ROAD.every((R, i) => !i || R.at > ROAD[i - 1].at), 'twelve stops from 1 to the end of the Burning');
  ok(ROAD.every((R) => R.gives.length && roadGoods(R, R.at).every(([id, n]) => USE[id] && n > 0 && n <= USE[id].stack)), 'each gives real goods, within a stack');
  const w = hero(), p = w.player;
  ok(roadReady(p).map((R) => R.at).join() === '1', 'at level 1 the first stop waits');
  w.command({ type: 'emberClaim', at: 10 }); w.step(T);
  ok(useCount(p, 'ember2') === 0, 'a stop not reached gives nothing');
  w.command({ type: 'emberClaim', at: 1 }); w.command({ type: 'emberClaim', at: 1 }); w.step(T);
  ok(useCount(p, 'ember1') === 1 && !roadReady(p).length, 'a stop is claimed once');
  w.command({ type: 'emberOpen', id: 'ember1' }); w.step(T);
  ok(lent(p).join() === 'weapon' && useCount(p, 'ember1') === 0 && p.equipped.weapon.rarity === 2, 'the chest gives the weapon, worn, and is spent');
  w.command({ type: 'emberOpen', id: 'ember1' }); w.command({ type: 'emberOpen', id: 'nonsense' }); w.command({ type: 'emberOpen' }); w.step(T);
  ok(lent(p).length === 1, 'nothing to open, nothing opened');
  // to 100, claiming as they come
  while (p.level < 100) { w.gainExp(w.expNeed()); for (const R of roadReady(p)) { w.command({ type: 'emberClaim', at: R.at }); w.step(T); for (const id in EMBER_CHEST) if (useCount(p, id)) w.command({ type: 'emberOpen', id }); w.step(T); } }
  const all = [...p.bag, ...SLOTS.map((s) => p.equipped[s])].filter((it) => it && it.kindled);
  ok(all.length === SLOTS.length && all.every((it) => it.rarity === 5), `the whole set by 100, Ancient`, lent(p).map((s) => p.equipped[s].rarity).join());
  // a draught
  const n = useCount(p, 'draught'); w.command({ type: 'emberDrink' }); w.step(T);
  ok(n >= 6 && useCount(p, 'draught') === n - 1 && p.emberLeft > 890, 'a draught is drunk', n);
  const e0 = p.exp; w.gainExp(1000); const a = p.exp - e0; p.emberLeft = 0; const e1 = p.exp; w.gainExp(1000); ok(Math.abs(a / (p.exp - e1) - 1.5) < 0.01, '50% more EXP while it lasts', (a / (p.exp - e1)).toFixed(3));
  for (let i = 0; i < 9; i++) w.command({ type: 'emberDrink' }); w.step(T);
  ok(p.emberLeft <= 3600, 'no more than an hour stored', p.emberLeft);
  w.loadMap('town', null); const l0 = p.emberLeft; for (let i = 0; i < 60; i++) w.step(T); ok(p.emberLeft === l0, 'it does not run down in a town');
  // saved and loaded
  const s = JSON.parse(JSON.stringify(w.toSave())), w2 = new World({ seed: 5, mode: 'explore', cls: 'warrior', save: s });
  ok(w2.player.ember.got.length === p.ember.got.length && w2.player.ember.grade === 4 && Math.abs(w2.player.emberLeft - p.emberLeft) < 1, 'the road is kept in the save');
  while (p.level < 150) w.gainExp(w.expNeed());
  w.step(T); ok(!lent(p).length, 'at 150 what was lent fades');
  for (const R of roadReady(p)) w.command({ type: 'emberClaim', at: R.at }); w.step(T); w.step(T);
  const mine = [...p.bag, p.equipped.weapon].filter((it) => it && it.slot === 'weapon' && !it.kindled && it.rarity === 4);
  ok(mine.length >= 1 && p.ember.got.length === 12, 'the last stop leaves a Mythic weapon of its own', mine.length);
  ok(TITLES.find((t) => t.id === 'emberborn').ok(p), 'and the title');
  p.use.push({ id: 'ember5', n: 1 }); const el = useCount(p, 'elixir'); w.command({ type: 'emberOpen', id: 'ember5' }); w.step(T);
  ok(!lent(p).length && useCount(p, 'elixir') === el + 5, 'a chest opened after the Burning gives elixirs, not gear that would fade');
  w.command({ type: 'useDrop', index: p.use.findIndex((x) => x.id === 'draught') }); 
}
{
  // a hero who burned before the road: its set stays, every passed stop can be claimed
  const g = hero(); g.player.use.push({ id: 'ember1', n: 1 }, { id: 'ember4', n: 1 }); g.command({ type: 'emberOpen', id: 'ember1' }); g.command({ type: 'emberOpen', id: 'ember4' }); g.step(T);
  const old = JSON.parse(JSON.stringify(g.toSave())); delete old.ember; old.level = 64; old.kindledGiven = true;
  const w = new World({ seed: 6, mode: 'explore', cls: 'warrior', save: old }), p = w.player; w.step(T);
  ok(lent(p).length === SLOTS.length && roadReady(p).map((R) => R.at).join() === '1,10,20,30,45,60', 'an older Burning hero keeps its set and may claim what it passed', roadReady(p).map((R) => R.at).join());
  w.command({ type: 'emberClaim', at: 1 }); w.step(T); w.command({ type: 'emberOpen', id: 'ember1' }); w.step(T); w.gainExp(w.expNeed()); w.step(T);
  ok(p.equipped.weapon.rarity === 4, 'opening an early chest late never lowers its set', p.equipped.weapon.rarity);
  // a full bag (of potions: (2.66.0) Wishbloom takes no slot of it now): nothing claimed, nothing lost
  const f = hero({ level: 50 }), q = f.player; q.use = Array.from({ length: 48 }, () => ({ id: 'hp8', n: 100 }));
  f.command({ type: 'emberClaim', at: 1 }); f.step(T); ok(!(q.ember.got.length) && roadReady(q).length === 5, 'a full bag claims nothing, and nothing is lost');
}
{
  // burning or not, and (2.62.0) how many: one as the event opens, one more every five days, a deleted one given back. No flame is carried over any more: deleting is the only way to choose again
  const mk = (o) => ({ ...newCharSave('samurai', 'Old', W), level: 47, gold: 900, ...o }), at = (d) => Date.parse(`2026-12-${d}T12:00:00Z`);
  ok(lightFlame(false, {}, NOW).burning === null && lightFlame(true, {}, NOW).burning === W && lightFlame(undefined, {}, NOW).burning === W && lightFlame(true, {}, Date.parse('2027-06-01')).burning === null, 'no, yes, not said (an older page), and outside a Burning');
  ok([16, 20, 21, 25, 26, 31].map((d) => burnAllowance({}, at(d)).given).join() === '1,1,2,2,3,4', 'one on the first day, and one more every five', [16, 20, 21, 25, 26, 31].map((d) => burnAllowance({}, at(d)).given).join());
  ok(burnAllowance({}, Date.parse('2027-01-31T12:00:00Z')).given === 4 /* (2.63.1) four at most: it was ten */ && burnAllowance({}, Date.parse('2027-01-31T12:00:00Z')).next === null, 'four at most, and none to come');
  const one = { samurai: mk() }, two = { ...one, berserker: mk() };
  ok(lightFlame(true, one, at(18)).burning === null && lightFlame(true, one, at(22)).burning === W && lightFlame(true, two, at(22)).burning === null, 'none left: it does not burn, until the next comes');
  delete two.samurai; ok(lightFlame(true, two, at(22)).burning === W, 'one deleted gives its Burning back');
  ok(burnAllowance({ a: mk(), b: mk(), c: mk(), d: mk() }, at(18)).left === 0 && burnAllowance({ a: mk({ burning: 'Another' }) }, at(18)).left === 1, 'an account with more than its share keeps them; another event\'s do not count');
  ok(lightFlame('samurai', one, at(22)).burning === W && !('from' in lightFlame('samurai', one, at(22))), "an older page asking for another hero's flame: its own, and nothing taken");
  const w = hero({ burnTo: 47 }), p = w.player; ok(burnExtra(p) === B.carried, 'the new one climbs six at a time');
  w.gainExp(w.expNeed()); ok(p.level === 7, 'one level earned: at level 7', p.level);
  while (p.level < 47) w.gainExp(w.expNeed()); ok(burnExtra(p) === B.extra, 'then three', p.level);
  // the hero before, waking
  const o = hero(); o.player.use.push({ id: 'ember1', n: 1 }); o.command({ type: 'emberOpen', id: 'ember1' }); o.step(T); const sv = JSON.parse(JSON.stringify(o.toSave())); sv.level = 30; sv.key = 'berserker';
  const { burning, burnTo, ...rest } = sv, x = new World({ seed: 7, mode: 'explore', cls: 'warrior', save: { ...rest, burnMoved: W } }); // (a hero whose flame was handed on before 2.62.0)
  void burning; void burnTo; x.step(T);
  ok(!lent(x.player).length && x.player.level === 30 && x.toSave().burnMoved === W, 'its lent gear is gone, its level is not');
  x.gainExp(x.expNeed()); ok(x.player.level === 31, 'and it climbs one at a time');
}
{ // (2.78.3) Resonance from the last four stops, the hero's own: counted with the Sigils', in the save, and still there when the Burning is over
  const w = hero({ level: 150 }), p = w.player, was = w.ember(); for (const at of [90, 100, 120, 135, 150]) { w.command({ type: 'emberClaim', at }); w.step(T); }
  ok(was === 0 && roadRes(p) === 40 && w.ember() === 40, 'forty from the road, ten a stop', [was, roadRes(p), w.ember()]);
  const { burning, ...sv } = JSON.parse(JSON.stringify(w.toSave())); void burning; const x = new World({ seed: 7, mode: 'explore', cls: 'warrior', save: sv }); x.step(T);
  ok(x.ember() === 40, 'and it does not go out with the Burning', x.ember());
}
ok(['emberClaim', 'emberOpen', 'emberDrink'].every((c) => FRIEND_CMDS.has(c)), 'a hero on the server can do all of it');
console.log(`emberroad: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
