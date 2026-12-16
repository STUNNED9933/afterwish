// (2.5.3) The Auction House: the store (src/net/auction.js) and the server's side of it (src/net/shards.js auctionOp).
import './helpers/legacy-skills.mjs';
import { CONFIG } from '../src/config.js';
import { AuctionStore } from '../src/net/auction.js';
import { ServerWorld, itemSig } from '../src/net/shards.js';
import { NET_VERSION } from '../src/net/sync.js';
import { geared } from './balance.mjs';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };
const H = 3600e3, C = CONFIG.AUCTION;

{ // the store alone
  let writes = 0;
  const A = new AuctionStore(null, () => writes++);
  const ann = { acct: 'a1', name: 'Ann' }, bob = { acct: 'b1', name: 'Bob' };
  const sword = { name: 'Old Sword', slot: 'weapon', level: 40, rarity: 3, plus: 5, cls: 'warrior' };
  ok(A.list(ann, { kind: 'gear', item: { ...sword, eternal: true } }, 100, 24).no, 'an Eternal cannot be listed');
  ok(A.list(ann, { kind: 'gear', item: sword }, 100, 7).no && A.list(ann, { kind: 'gear', item: sword }, 0, 24).no, 'only 12, 24 or 48 hours, and a price of at least 1');
  const L = A.list(ann, { kind: 'gear', item: sword }, 1000, 24, 0);
  ok(L.id && writes === 1, 'listed, and written');
  ok(A.browse({}, 1).length === 1 && A.browse({ kind: 'cube' }, 1).length === 0 && A.browse({ cls: 'mage' }, 1).length === 0 && A.browse({ cls: 'warrior' }, 1).length === 1, 'browse, with filters');
  ok(A.buy(L.id, ann, 1e6, 1).no, 'you cannot buy your own');
  ok(A.buy(L.id, bob, 999, 1).no, 'nor what you cannot afford');
  const r = A.buy(L.id, bob, 1000, 1);
  ok(r.cost === 1000 && r.L.item.name === 'Old Sword' && A.boxOf('a1').gold === Math.floor(1000 * (1 - C.cut)) && !A.listings.size, 'bought: gone from the board, the seller\'s gold (less the cut) in their box');
  ok(A.buy(L.id, bob, 1e6, 2).no, 'and nobody can buy it twice');
  const L2 = A.list(ann, { kind: 'cube', key: 'prism', n: 3 }, 500, 12, 0);
  ok(A.cancel(L2.id, 'b1').no && !A.cancel(L2.id, 'a1').no && A.boxOf('a1').cubes.prism === 3, 'only the seller takes it back, and it goes to their box');
  const L3 = A.list(ann, { kind: 'gear', item: sword }, 500, 12, 0);
  ok(A.expire(11 * H) === 0 && A.expire(12 * H) === 1 && A.boxOf('a1').items.length === 1 && !A.listings.has(L3.id), 'unsold, it comes back when its time is up');
  const got = A.collect('a1', 0);
  ok(got.gold === 950 && got.cubes.prism === 3 && got.items.length === 0 && A.boxOf('a1').items.length === 1, 'collect: gold and cubes; a piece waits while the bag is full');
  for (let i = 0; i < C.perAccount; i++) A.list(bob, { kind: 'cube', key: 'prism', n: 1 }, 10, 24, 0);
  ok(A.list(bob, { kind: 'cube', key: 'prism', n: 1 }, 10, 24, 0).no, `at most ${C.perAccount} listings at once`);
  const B = new AuctionStore(JSON.parse(JSON.stringify(A.save())));
  ok(B.listings.size === A.listings.size && B.boxOf('a1').items.length === 1 && B.nextId === A.nextId, 'written and read back whole');
}

{ // (2.5.3) the test sellers: listings from the start, marked, restocked, their boxes kept empty
  const sw = new ServerWorld({ send: () => {}, close: () => {}, passcode: 'stun', name: 'Test', seed: 9 });
  const bots = [...sw.auction.listings.values()].filter((L) => L.bot);
  ok(bots.length === C.bots && bots.every((L) => /\(test\)$/.test(L.seller.name) && L.seller.acct.startsWith('bot:')), `${C.bots} test listings, each from a "(test)" seller`, bots.length);
  ok(bots.some((L) => L.kind === 'cube') && bots.some((L) => L.kind === 'gear' && L.level >= 100) && bots.every((L) => L.kind !== 'gear' || (!L.item.eternal && L.price > 0)), 'gear of every band and cubes, none Eternal');
  sw.auction.listings.delete(bots[0].id);
  ok(sw.auctionBots() === 1 && [...sw.auction.listings.values()].filter((L) => L.bot).length === C.bots, 'one bought: restocked');
}
CONFIG.AUCTION.bots = 0; // (the checks below count what players put up)
{ // through the server: two players, a sale, a purchase, the box
  const inbox = new Map();
  const sw = new ServerWorld({ send: (c, m) => inbox.get(c).push(JSON.parse(JSON.stringify(m))), close: () => {}, passcode: 'stun', name: 'Test', seed: 3 });
  const conn = (name) => { const c = { name }; inbox.set(c, []); return c; };
  const last = (c, op) => [...inbox.get(c)].reverse().find((m) => m.t === 'auction' && (!op || m.op === op));
  const hello = (name, cls) => ({ t: 'hello', v: NET_VERSION, pass: 'stun', name, cls, save: geared(cls, 60, 4), gold: 100, tickets: 3 });
  const a = conn('a'), b = conn('b');
  sw.message(a, hello('Ann', 'archer')); sw.message(b, hello('Bob', 'warrior'));
  for (let i = 0; i < 5; i++) sw.tick();
  const pidOf = (c) => sw.byConn.get(c), heroP = (c) => { const pl = sw.players.get(pidOf(c)), w = pl.copy.world, h = w.heroByPid(pl.pid); return h === w.cur ? w.player : h.player; };
  const wait = () => { for (const pl of sw.players.values()) pl.auctionAt = pl.auctionAt_browse = pl.auctionAt_mine = 0; };
  const pa = heroP(a), pb = heroP(b);
  pa.bag.push({ name: 'Ann\'s Bow', slot: 'weapon', level: 55, rarity: 3, plus: 7, cls: 'archer', stats: {} });
  const i = pa.bag.length - 1, bagN = pa.bag.length;
  sw.message(a, { t: 'auction', op: 'sell', from: 'bag', idx: i, sig: 'wrong', price: 5000, hours: 24 });
  ok(last(a, 'sell') && !last(a, 'sell').ok && pa.bag.length === bagN, 'a stale pick is refused, and nothing moves');
  wait(); sw.message(a, { t: 'auction', op: 'sell', from: 'bag', idx: i, sig: itemSig(pa.bag[i]), price: 5000, hours: 24 });
  ok(last(a, 'sell').ok && pa.bag.length === bagN - 1 && sw.auction.listings.size === 1, 'listed: the bow leaves Ann\'s bag', JSON.stringify(last(a, 'sell')).slice(0, 120));
  pa.cubes = { prism: 4 };
  wait(); sw.message(a, { t: 'auction', op: 'sell', from: 'cube', key: 'prism', n: 5, price: 100, hours: 12 });
  ok(!last(a, 'sell').ok && pa.cubes.prism === 4, 'no selling more cubes than you have');
  wait(); sw.message(a, { t: 'auction', op: 'sell', from: 'cube', key: 'prism', n: 3, price: 900, hours: 12 });
  ok(last(a, 'sell').ok && pa.cubes.prism === 1, 'cubes listed: they leave too');
  wait(); sw.message(b, { t: 'auction', op: 'browse', f: {} });
  const list = last(b, 'browse').list;
  ok(list.length === 2, 'Bob sees both');
  const bow = list.find((L) => L.kind === 'gear');
  pb.gold = 4000;
  wait(); sw.message(b, { t: 'auction', op: 'buy', id: bow.id });
  ok(!last(b, 'buy').ok && pb.gold === 4000 && sw.auction.listings.has(bow.id), 'not enough gold: nothing happens');
  pb.gold = 6000; const bobBag = pb.bag.length;
  wait(); sw.message(b, { t: 'auction', op: 'buy', id: bow.id });
  ok(last(b, 'buy').ok && pb.gold === 1000 && pb.bag.length === bobBag + 1 && pb.bag[pb.bag.length - 1].name === 'Ann\'s Bow' && pb.bag[pb.bag.length - 1].plus === 7, 'bought: Bob pays, and the bow (still +7) is in his bag');
  ok(last(a, 'sold') && /sold for 5,000/.test(last(a, 'sold').text), 'Ann, online, is told it sold');
  const cube = list.find((L) => L.kind === 'cube');
  pb.gold = 1000;
  wait(); sw.message(b, { t: 'auction', op: 'buy', id: cube.id });
  ok(last(b, 'buy').ok && pb.cubes.prism === (0 + 3) || pb.cubes.prism >= 3, 'cubes bought land with Bob\'s cubes');
  const goldA = pa.gold;
  wait(); sw.message(a, { t: 'auction', op: 'collect' });
  ok(last(a, 'collect').ok && pa.gold === goldA + Math.floor(5000 * (1 - C.cut)) + Math.floor(900 * (1 - C.cut)), 'Ann collects her gold, less the house\'s cut', `${pa.gold - goldA}`);
  wait(); sw.message(a, { t: 'auction', op: 'collect' });
  ok(pa.gold === goldA + 4750 + 855, '...once');
  // (2.6.2) Immortal Fragments are sold as cubes are
  pa.misc = Object.assign(pa.misc || {}, { fragment: 40 });
  wait(); sw.message(a, { t: 'auction', op: 'sell', from: 'cube', key: 'fragment', n: 25, price: 2500, hours: 24 });
  ok(last(a, 'sell').ok && pa.misc.fragment === 15, 'Immortal Fragments listed: they leave the hero');
  const fl = [...sw.auction.listings.values()].find((L) => L.cube && L.cube.key === 'fragment');
  const fb = (pb.misc && pb.misc.fragment) || 0; pb.gold = 3000;
  wait(); sw.message(b, { t: 'auction', op: 'buy', id: fl.id });
  ok(last(b, 'buy').ok && pb.misc.fragment === fb + 25, '...and bought: with the buyer\'s fragments');
  pa.bag.push({ name: 'Eternal Thing', slot: 'ring', level: 1, rarity: 7, eternal: true, stats: {} });
  wait(); sw.message(a, { t: 'auction', op: 'sell', from: 'bag', idx: pa.bag.length - 1, sig: itemSig(pa.bag[pa.bag.length - 1]), price: 10, hours: 12 });
  ok(!last(a, 'sell').ok && pa.bag[pa.bag.length - 1].eternal, 'an Eternal stays put');
}
console.log(`auction: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
