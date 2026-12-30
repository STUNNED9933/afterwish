// (2.62.0) The shop window's selling: src/sim/shopkeep.js. node test/shopkeep.test.mjs
import { World } from '../src/sim/world.js';
import { rollItem, CACHES, RARITIES } from '../src/sim/items.js';
import { USE, useCount, useAdd, potionPrice } from '../src/sim/consumables.js';
import { gearPrice, usePrice, miscPrice, cleanSold, SHOP } from '../src/sim/shopkeep.js';
import { shopTabs, sellTabs, spare } from '../src/ui/counter.js';
import { tierFor } from '../src/sim/gear.js';
import { NPCS } from '../src/sim/story.js';
import { FRIEND_CMDS } from '../src/net/cmds.js';
let bad = 0, n = 0;
const check = (name, ok, info = '') => { n++; if (!ok) { bad++; console.log('FAIL ' + name, info); } else console.log('PASS ' + name); };
const DT = 1 / 60;
const mk = (save = {}) => { const w = new World({ seed: 4, mode: 'explore', cls: 'warrior', save: Object.assign({ v: 2, level: 120, gold: 1000 }, save) }); w.loadMap('town'); w.step(DT); return w; };
const go = (w, c) => { w.command(c); w.step(DT); };
const piece = (id, rarity, more = {}) => Object.assign({ id, name: 'Test Helm', slot: 'helm', rarity, ilvl: 100, tier: 100, rv: 5, stats: { hp: 10 }, plus: 0 }, more);
{
  const w = mk(), p = w.player;
  p.bag = [piece('a', 1), piece('b', 3), piece('c', 5, { locked: true }), piece('d', 2, { kindled: true })];
  const g0 = p.gold, want = gearPrice(p.bag[0]) + gearPrice(p.bag[1]);
  go(w, { type: 'shopSell', ids: ['a', 'b', 'b', 'c', 'd', 'nope'] });
  check('two pieces sold for their prices, each once', p.gold === g0 + want && want > 0, [p.gold - g0, want]);
  check('a locked piece and Kindled gear stay', p.bag.map((b) => b.id).join() === 'c,d', p.bag.map((b) => b.id));
  check('what was sold is kept to buy back', p.sold.length === 2);
  const again = new World({ seed: 4, mode: 'explore', cls: 'warrior', save: JSON.parse(JSON.stringify(w.toSave())) });
  check('...and saved with the hero', (again.player.sold || []).length === 2 && again.player.sold[0].item.id != null);
  go(w, { type: 'shopBack', i: 0, gold: 1 });
  check('a list that moved buys nothing back', p.sold.length === 2);
  go(w, { type: 'shopBack', i: 0, gold: p.sold[0].gold });
  check('bought back at the same price: the piece itself', p.bag.some((b) => b.id === 'a') && p.gold === g0 + gearPrice(piece('b', 3)));
  p.gold = 0;
  go(w, { type: 'shopBack', i: 0, gold: p.sold[0].gold });
  check('not without the gold', p.sold.length === 1 && p.gold === 0);
}
{
  const w = mk(), p = w.player;
  useAdd(p, 'hp4', 30); p.misc.ore100 = 12; p.misc.fragment = 50;
  const had = useCount(p, 'hp4'), g0 = p.gold;
  go(w, { type: 'shopSell', use: 'hp4', n: 10 });
  check('ten potions sold', useCount(p, 'hp4') === had - 10 && p.gold === g0 + 10 * usePrice('hp4'));
  go(w, { type: 'shopSell', misc: 'ore100', n: 999 });
  check('Ore sold, no more than there is', p.misc.ore100 === 0 && p.gold === g0 + 10 * usePrice('hp4') + 12 * miscPrice('ore100'));
  const g1 = p.gold;
  for (const c of [{ misc: 'fragment', n: 5 }, { misc: 'ore100', n: 5 }, { use: 'token', n: 1 }, { use: 'hp4', n: -5 }, { use: 'hp4', n: 'x' }, { misc: '__proto__', n: 1 }, {}]) go(w, Object.assign({ type: 'shopSell' }, c));
  check('fragments, tokens, nothing and nonsense sell for nothing', p.gold === g1 && p.misc.fragment === 50);
  go(w, { type: 'shopBack', i: 0, gold: p.sold[0].gold });
  check('the potions come back', useCount(p, 'hp4') === had);
  for (let i = 0; i < 20; i++) { p.misc.ore100 = 1; go(w, { type: 'shopSell', misc: 'ore100', n: 1 }); }
  check(`only the last ${SHOP.back} are kept`, p.sold.length === SHOP.back);
  w.loadMap('ridge'); w.step(DT);
  const g2 = p.gold; p.misc.ore100 = 5;
  go(w, { type: 'shopSell', misc: 'ore100', n: 5 });
  check('nothing is sold out of town', p.gold === g2 && p.misc.ore100 === 5);
}
// no loop makes gold: a potion sells for less than it costs, a cache's pieces for less than the cache
for (const id in USE) if (usePrice(id) >= Math.max(1, potionPrice(id))) check('a potion sells for less than it costs: ' + id, potionPrice(id) === 0);
{
  const w = mk(), p = w.player;
  for (const lv of [1, 10, 20, 39, 40, 60, 80, 100, 140, 180, 200]) for (const tier of ['iron', 'gilded']) {
    p.level = lv;
    const O = CACHES[tier].odds, sum = O.reduce((a, b) => a + b, 0), pays = O.reduce((a, o, r) => a + (o / sum) * gearPrice({ rarity: r, tier: Math.max(10, lv), ilvl: lv }), 0);
    const floor = gearPrice({ rarity: CACHES[tier].floor, tier: Math.max(10, lv) }) / CACHES[tier].pity; // the sure one, every `pity`
    if (!(pays + floor < w.cacheCost(tier).gold)) check(`a ${tier} cache at ${lv} sells for less than it costs`, false, [Math.round(pays + floor), w.cacheCost(tier).gold]);
  }
  check('no cache is worth more sold than bought', true);
}
check('prices rise with rarity', RARITIES.slice(0, 7).every((r, i) => i === 0 || gearPrice(piece('x', i)) > gearPrice(piece('x', i - 1))));
check('an Eternal is never bought', gearPrice(piece('e', 7, { eternal: true })) === 0);
check('a spoiled save loads', cleanSold([null, 3, { gold: 5 }, { misc: 'no', n: 3, gold: 3 }, { use: 'hp1', n: 2, gold: 6 }, { item: { slot: 'helm' }, gold: -1 }]).length === 1 && cleanSold('x').length === 0);
check('the server takes both commands from a friend', FRIEND_CMDS.has('shopSell') && FRIEND_CMDS.has('shopBack'));
{
  const w = mk(), p = w.player;
  const shops = Object.entries(NPCS).filter(([, N]) => N.provisioner || N.bookseller || N.trader);
  check('every shopkeeper has goods, each with a price and a command', shops.length > 8 && shops.every(([, N]) => { const T = shopTabs(w, N); return T.length && T.every((t) => t.goods.every((g) => g.name && g.cost.length && g.cost.every((c) => c.n > 0) && g.cmd(1, 'helm').type)); }));
  p.bag = [piece('low', 1, { stats: { hp: 1 } }), piece('up', 1, { plus: 3 }), piece('m', 4), piece('lk', 1, { locked: true })];
  const list = sellTabs(w)[0].list, sp = spare(w, list);
  check('"what I don\'t need" never picks the upgraded, the locked, or Mythic', !sp.includes('up') && !sp.includes('m') && !sp.includes('lk'), sp);
}
void rollItem;
{ // (2.64.0) the travelling merchant is a shop too, and buys beside him
  const w = mk(), p = w.player; w.loadMap('ridge'); w.step(DT); w.enemies.length = 0;
  w.merchant = { id: 5, seed: 77, x: p.x + 1, z: p.z, left: 100, stock: [{ kind: 'dust', n: 50, gold: 100, tickets: 0 }, { kind: 'gear', rarity: 4, gold: 0, tickets: 15 }] };
  const T = shopTabs(w, { merchant: true, me: w.cur.pid })[0].goods;
  check('his wares, with what each costs', T.length === 2 && T[0].cost[0].n === 100 && T[1].item.rarity === 4 && T[1].item.tier === tierFor(p.level) /* (2.108.0) no more mystery gear: the piece itself, of the best level the hero can wear */ && T[1].cost[0].pic === 'tickets', JSON.stringify(T.map((g) => [g.name, g.says])));
  const d0 = p.dust; p.gold = 500; go(w, T[0].cmd());
  check('bought from him, once', p.dust > d0 && p.gold === 400 && shopTabs(w, { merchant: true, me: w.cur.pid })[0].goods[0].done === 'Sold', [p.dust - d0, p.gold]);
  { const want = T[1].item, same = (a) => [a.slot, a.tier, a.name, JSON.stringify(a.flames)].join(); p.tickets = 50; go(w, T[1].cmd()); check('what was seen on the shelf is what is in the bag', same(p.bag[p.bag.length - 1]) === same(want) && p.tickets === 35, p.bag.map(same)); }
  p.misc.ore100 = 5; const g = p.gold; go(w, { type: 'shopSell', misc: 'ore100', n: 5 });
  check('and he buys', p.gold > g && p.misc.ore100 === 0);
  w.merchant.x += 30; p.misc.ore100 = 5; go(w, { type: 'shopSell', misc: 'ore100', n: 5 });
  check('not from across the map', p.misc.ore100 === 5);
}
{ // (2.108.0) what drops leans towards the slot that is behind
  const w = mk(), p = w.player; for (const s of ['helm', 'chest', 'boots', 'ring']) p.equipped[s] = piece('e' + s, 3, { slot: s, tier: 30 }); p.equipped.weapon = piece('old', 3, { slot: 'weapon', tier: 10 }); p.level = 38;
  const n1 = {}; for (let i = 0; i < 2000; i++) { const s = w.slotBehind(30); n1[s] = (n1[s] || 0) + 1; }
  check('a slot that is behind drops about three times as often as another', n1.weapon > 2.4 * n1.ring && n1.weapon < 3.8 * n1.ring && Object.keys(n1).length === 5, n1);
}
console.log(bad ? `FAILED ${bad} of ${n}` : `ALL PASSED (${n})`);
process.exit(bad ? 1 : 0);
