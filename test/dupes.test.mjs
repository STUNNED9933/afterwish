// (2.77.1) Nothing on the server world can be copied, and nothing goes missing. Four signed-in players trade, store, list, buy,
// take back, collect, change maps and channels, form parties, vanish in the middle of a trade and come back, in any order.
// After every action each piece of gear (it has its own number) is in exactly one place, and the gold adds up to what it was, less
// the Auction House's cut. MapleStory's worst days were copied items; this is how ours are looked for before a player finds one.
import './helpers/legacy-skills.mjs';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { CONFIG } from '../src/config.js';
import { AccountStore } from '../game-server/accounts.mjs';
import { cleanSave } from '../game-server/api.mjs';
import { ServerWorld, itemSig } from '../src/net/shards.js';
import { NET_VERSION } from '../src/net/sync.js';
import { rollItem, SLOTS } from '../src/sim/items.js';
import { geared } from './balance.mjs';
CONFIG.AUCTION.bots = 0;
let pass = 0, fail = 0; const ok = (c, n, x = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + n + '  ' + x); } };
const say = [console.warn, console.log]; console.warn = () => {};
const counts = {};
for (let seed = 1; seed <= (process.env.SOAK === 'long' ? 40 : 6); seed++) {
  let s = seed * 7919; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296), pick = (a) => a[Math.floor(r() * a.length)];
  const store = new AccountStore(fs.mkdtempSync(path.join(os.tmpdir(), 'afterwish-dup-')));
  const sw = new ServerWorld({ send: () => {}, close: () => {}, passcode: 'stun', name: 'Test', seed, accounts: store, requireAccount: true });
  const who = ['warrior', 'archer', 'rogue', 'mage'].map((cls, i) => {
    const a = store.signIn('google', 'g' + i, 'P' + i), save = geared(cls, 60, 3);
    for (let k = 0; k < 12; k++) save.bag.push(rollItem(r, 40 + k, { slot: pick(SLOTS), cls }));
    let n = 0; for (const it of [...save.bag, ...Object.values(save.equipped)]) it.id = `P${i}-${n++}`; // (its number)
    save.cubes = { red: 5 };
    store.importOnce(a.id, { [cls]: save }, { gold: 100000, tickets: 3 }, cleanSave);
    return { a, cls, name: 'P' + i, token: store.newSession(a.id), conn: null };
  });
  const join = (q) => { q.conn = {}; sw.message(q.conn, { t: 'hello', v: NET_VERSION, pass: 'stun', name: q.name, cls: q.cls, session: q.token }); };
  const plOf = (q) => q.conn && sw.players.get(sw.byConn.get(q.conn));
  const heroOf = (q) => { const pl = plOf(q); if (!pl) return null; const w = pl.copy.world, h = w.heroByPid(pl.pid); return h && w.as(h, (p) => p); };
  /** Where every piece is, and all the gold there is. */
  const count = () => {
    const at = new Map(), put = (it, where) => { if (it && it.id) at.set(it.id, [...(at.get(it.id) || []), where]); }; let gold = 0;
    for (const q of who) {
      const p = heroOf(q), save = p || store.getChar(q.a.id, q.cls), stash = p ? p.stash : store.stashOf(q.a.id);
      gold += p ? p.gold : store.accounts[q.a.id].wallet.gold;
      for (const it of save.bag) put(it, q.name + ' bag'); for (const k in save.equipped) put(save.equipped[k], q.name + ' worn'); for (const it of (stash && stash.items) || []) put(it, q.name + ' storage');
      const B = sw.auction.boxes.get(q.a.id); if (B) { gold += B.gold; for (const it of B.items) put(it, q.name + ' box'); }
    }
    for (const L of sw.auction.listings.values()) if (L.item) put(L.item, 'auction');
    return { at, gold };
  };
  for (const q of who) join(q); for (let i = 0; i < 5; i++) sw.tick();
  let was = count(); const first = was, log = []; let why = '', cut = 0; const start = [...was.at.keys()].length;
  ok(start === 4 * 17 && [...was.at.values()].every((x) => x.length === 1), `seed ${seed}: everyone starts with their own`, String(start));
  for (let i = 0; i < 1500 && !why; i++) {
    const q = pick(who), pl = plOf(q), o = pick(who.filter((x) => x !== q)), opl = plOf(o); let did = '';
    if (!pl) { join(q); did = 'join'; } else {
      const p = heroOf(q), w = pl.copy.world; pl.auctionAt = pl.auctionAt_mine = pl.auctionAt_browse = 0;
      const auc = (m) => sw.message(q.conn, { t: 'auction', ...m }); const cmd = (c) => sw.command(pl, c);
      const A = [
        ['tradeAsk', () => opl && cmd({ type: 'tradeAsk', to: opl.pid })], ['tradeAnswer', () => cmd({ type: 'tradeAnswer', yes: r() < 0.9 })], ['tradeAnswer', () => opl && sw.command(opl, { type: 'tradeAnswer', yes: true })],
        ['tradeSet', () => cmd({ type: 'tradeSet', items: p.bag.filter(() => r() < 0.2).map((it) => it.id), gold: Math.floor(r() * 3000) })], ['tradeSet', () => cmd({ type: 'tradeSet', items: p.bag.slice(0, 2).map((it) => it.id), gold: p.gold })],
        ['tradeOk', () => { cmd({ type: 'tradeOk' }); if (opl && r() < 0.7) sw.command(opl, { type: 'tradeOk' }); }], ['tradeOk', () => { cmd({ type: 'tradeOk' }); if (opl) sw.command(opl, { type: 'tradeOk' }); }], ['tradeCancel', () => r() < 0.3 && cmd({ type: 'tradeCancel' })],
        ['stashPut', () => cmd({ type: 'stashPut', index: Math.floor(r() * p.bag.length) })], ['stashTake', () => cmd({ type: 'stashTake', index: Math.floor(r() * 6) })],
        ['equip', () => cmd({ type: 'equip', index: Math.floor(r() * p.bag.length) })], ['unequip', () => cmd({ type: 'unequip', slot: pick(SLOTS) })],
        ['sell', () => { const k = Math.floor(r() * p.bag.length), it = p.bag[k]; auc({ op: 'sell', from: 'bag', idx: k, sig: itemSig(it), price: 50 + Math.floor(r() * 5000), hours: pick([12, 24, 48]) }); }],
        ['buy', () => { const L = pick([...sw.auction.listings.values()]); if (L) { auc({ op: 'buy', id: L.id }); if (r() < 0.3) { pl.auctionAt = 0; auc({ op: 'buy', id: L.id }); } } }], ['cancel', () => { const L = pick([...sw.auction.listings.values()]); if (L) auc({ op: 'cancel', id: L.id }); }], ['collect', () => auc({ op: 'collect' })],
        ['party', () => { if (opl) { cmd({ type: 'partyInvite', pid: opl.pid }); sw.command(opl, { type: 'partyAccept', pid: pl.pid }); } }], ['party', () => { if (opl) { cmd({ type: 'partyInvite', pid: opl.pid }); sw.command(opl, { type: 'partyAccept', pid: pl.pid }); } }], ['partyLeave', () => r() < 0.3 && cmd({ type: 'partyLeave' })],
        ['travel', () => r() < 0.4 && sw.move(pl, pick(['town', 'greenwood', 'fen']), null, null)], ['home', () => { for (const x of who) { const y = plOf(x); if (y && y.copy.world.map.id !== 'town' && r() < 0.8) sw.move(y, 'town', null, null); } }], ['channel', () => r() < 0.3 && cmd({ type: 'channel', ch: 1 + Math.floor(r() * 3) })],
        ['vanish', () => r() < 0.4 && (sw.leave(q.conn), q.conn = null)], ['again', () => r() < 0.3 && join(q)], ['save', () => sw.sendSave(pl)], ['lock', () => cmd({ type: 'lockItem', id: (pick(p.bag) || {}).id, index: Math.floor(r() * p.bag.length) })],
      ];
      const [name, f] = pick(A), inTrade = w.tradeFor && w.tradeFor(pl.pid); did = `${name}(${q.name}${opl ? ',' + o.name : ''}${inTrade ? ', in a trade' : ''})`; f();
    }
    if (r() < 0.8) sw.tick();
    log.push(did); if (log.length > 14) log.shift();
    const now = count();
    for (const [id, x] of now.at) if (x.length > 1) why = `${id} is in ${x.length} places: ${x.join(', ')}`;
    for (const id of was.at.keys()) if (!now.at.has(id)) why = `${id} is gone (it was in ${was.at.get(id)[0]})`;
    if (now.gold > was.gold) why = `gold from nowhere: ${was.gold} to ${now.gold}`;
    if (now.gold < was.gold) { const lost = was.gold - now.gold; cut += lost; if (!/^(buy|again|collect|sell)/.test(did)) why = `gold lost: ${was.gold} to ${now.gold}`; }
    const moved = [...now.at].filter(([id, x]) => was.at.get(id) && was.at.get(id)[0] !== x[0]); for (const [id, x] of moved) { const k = `${was.at.get(id)[0].replace(/^P\d /, '')} to ${x[0].replace(/^P\d /, '')}`; counts[k] = (counts[k] || 0) + 1; }
    was = now;
  }
  ok(!why, `seed ${seed}: 1500 actions, everything in one place`, why + '\n     last: ' + log.join(' · '));
}
[console.warn] = say;
const seen = (k) => (counts[k] || 0) > 0;
ok(seen('bag to bag') && seen('bag to storage') && seen('storage to bag') && seen('bag to auction') && seen('auction to bag') && seen('auction to box') && seen('box to bag'), 'and every way for a piece to move was taken', JSON.stringify(counts));
console.log(`dupes: ${pass} passed, ${fail} failed  ${JSON.stringify(counts)}`); process.exit(fail ? 1 : 0);
