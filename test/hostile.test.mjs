// (2.78.2) A page that has been tampered with can send the server anything. Four signed-in heroes (levels 1, 45, 120 and 210) send every command the server takes with everything a command could hold: the wrong kind
// of thing, numbers that are not numbers, below nothing, past counting and in between, names that mean something to the language itself, other people's pieces. What must stay true: nothing throws (a throw in the
// step stops the world for everybody in that place), every number of every hero is still a number, nothing is below nothing or in fractions, no piece is in two places, and the world goes on.
//   node test/hostile.test.mjs [seed]     SOAK=long for forty times as many
import './helpers/legacy-skills.mjs';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { CONFIG } from '../src/config.js';
import { AccountStore } from '../game-server/accounts.mjs';
import { ServerWorld } from '../src/net/shards.js';
import { FRIEND_CMDS } from '../src/net/cmds.js';
import { NET_VERSION } from '../src/net/sync.js';
import { realmHero } from '../src/sim/realmhero.js';
import { MAPS } from '../src/sim/maps.js';
import { rollItem, SLOTS } from '../src/sim/items.js';
CONFIG.AUCTION.bots = 0;
let pass = 0, fail = 0; const ok = (c, n, x = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + n + '  ' + x); } };
const say = [console.warn, console.error]; console.warn = () => {};
// the words a command may hold: read from the simulation itself, so a new one is in as soon as it is written
const src = fs.readdirSync(new URL('../src/sim/', import.meta.url)).filter((f) => f.endsWith('.js')).map((f) => fs.readFileSync(new URL('../src/sim/' + f, import.meta.url), 'utf8')).join('\n') + fs.readFileSync(new URL('../src/net/shards.js', import.meta.url), 'utf8');
const NAMES = [...new Set([...src.matchAll(/\b(?:c|cmd|msg)\.([a-zA-Z]\w*)/g)].map((m) => m[1]))].filter((k) => !['type', 'length', 'map', 'filter', 'push', 'pid', 'friend'].includes(k));
const body = {}; { const w = fs.readFileSync(new URL('../src/sim/world.js', import.meta.url), 'utf8'); for (const m of w.matchAll(/case '(\w+)':((?:(?!\n        case ')[\s\S]){0,2500})/g)) body[m[1]] = [...new Set([...m[2].matchAll(/\bc\.([a-zA-Z]\w*)/g)].map((x) => x[1]))].filter((k) => k !== 'type'); }
const CMDS = [...FRIEND_CMDS, 'setDepth', 'rebirth', 'unwish'], OWN = ['partyInvite', 'partyAccept', 'partyDecline', 'partyLeave', 'partyKick', 'partyAsk', 'partyAdmit', 'partyRefuse', 'partyLead', 'joinMember', 'lfgPost', 'lfgOff', 'channel', 'chat', 'report', 'inspect'];
const WORDS = [...new Set([...src.matchAll(/'([a-z][A-Za-z_0-9]{1,18})'/g)].map((m) => m[1]))]; // (every short name in the game: an id of something, most likely)
const RAW = [...new Set([...fs.readFileSync(new URL('../src/net/shards.js', import.meta.url), 'utf8').matchAll(/msg\.t === '(\w+)'/g)].map((m) => m[1]))].filter((t) => t !== 'bye'), OPS = ['browse', 'mine', 'sell', 'buy', 'cancel', 'collect', 'start', 'send', 'claim', 'recall'];
const threw = new Map(), RUNS = process.env.SOAK === 'long' ? 80000 : 6000, SEED = Number(process.argv[2]) || 1;
let s = SEED * 7919; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296), pick = (a) => a[Math.floor(r() * a.length)];
const ODD = [NaN, Infinity, -Infinity, -1, 0, 0.5, 1, 1e9, 1e308, -1e308, 2 ** 53, null, undefined, true, false, '', '0', '1', '-1', 'NaN', '__proto__', 'constructor', 'toString', 'hasOwnProperty', 'prototype', 'x'.repeat(5000), [], [null], [[]], [0, 0, 0], {}, { length: 1e9 }, { __proto__: null }, { valueOf: 1 }, { toString: null }, '<img src=x onerror=alert(1)>', '\u0000', '😀'];
const store = new AccountStore(fs.mkdtempSync(path.join(os.tmpdir(), 'afterwish-hostile-')));
const sw = new ServerWorld({ send: (c, m) => { try { JSON.stringify(m); } catch (e) { note('send ' + (m && m.t), e); } }, close: () => {}, passcode: 'stun', name: 'Test', seed: SEED, accounts: store, requireAccount: true });
function note(what, e) { const at = String((e && e.stack) || e).split('\n').slice(0, 3).map((x) => x.trim().replace(/file:\/\/\S*\/(src|game-server)\//, '$1/')).join(' < '); const k = at.replace(/\d+/g, '#').slice(0, 160); if (!threw.has(k)) threw.set(k, what + '  ' + at); }
console.error = (...a) => { const e = a.find((x) => x instanceof Error || /Error/.test(String(x))); if (e) note('said', e); };
const who = [['warrior', 1], ['archer', 45], ['rogue', 120], ['mage', 210]].map(([cls, level], i) => {
  const a = store.signIn('google', 'g' + i, 'P' + i), save = realmHero({ cls, level, seed: 5 + i }); save.name = 'P' + 'abcd'[i]; save.bag = save.bag || [];
  for (let k = 0; k < 6; k++) save.bag.push(rollItem(r, Math.max(5, level - k), { slot: pick(SLOTS), cls }));
  let n = 0; for (const it of [...save.bag, ...Object.values(save.equipped)]) if (it) it.id = `P${i}-${n++}`;
  store.putChar(a.id, cls, save); store.setWallet(a.id, { gold: 5e6, tickets: 50 });
  return { a, cls, name: save.name, token: store.newSession(a.id), conn: null };
});
const join = (q) => { q.conn = {}; sw.message(q.conn, { t: 'hello', v: NET_VERSION, pass: 'stun', name: q.name, cls: q.cls, session: q.token }); };
const plOf = (q) => q.conn && sw.players.get(sw.byConn.get(q.conn)), heroOf = (q) => { const pl = plOf(q); if (!pl || !pl.copy) return null; const w = pl.copy.world, h = w.heroByPid(pl.pid); return h && w.as(h, (p) => p); };
const val = (k, q) => {
  const p = heroOf(q), o = heroOf(pick(who)), n = r();
  if (n < 0.34) return pick(ODD);
  if (n < 0.44 && p && p.bag.length) return pick([pick(p.bag).id, pick((o || p).bag.length ? (o || p).bag : p.bag).id, [pick(p.bag).id, pick(p.bag).id], Math.floor(r() * p.bag.length)]);
  if (n < 0.52) return pick(Object.keys(MAPS)); if (n < 0.6) return pick(SLOTS); if (n < 0.75) return Math.floor(r() * 8); if (n < 0.8) return -Math.floor(r() * 9) - r();
  if (n < 0.82) return r() * 200 - 100; if (n < 0.84) return Array.from({ length: 5 }, () => pick(WORDS)); if (n < 0.86) return { [pick(WORDS)]: pick(ODD), [pick(NAMES)]: pick(WORDS) };
  return pick(WORDS);
};
/** Every number a hero has, looked at: the way to the first that is wrong, or ''. */
const wrong = (v, at = '', deep = 0, seen = new Set()) => {
  if (typeof v === 'number') return Number.isFinite(v) ? '' : `${at} is ${v}`;
  if (!v || typeof v !== 'object' || deep > 9 || seen.has(v)) return ''; seen.add(v);
  for (const k of Object.keys(v)) { const w = wrong(v[k], at + '.' + k, deep + 1, seen); if (w) return w; } return '';
};
for (const q of who) join(q); for (let i = 0; i < 5; i++) sw.tick();
ok(who.every((q) => heroOf(q)), 'all four are in', who.filter((q) => !heroOf(q)).map((q) => q.cls).join());
const PLACES = ['town', 'town', 'hearthstead', ...Object.keys(MAPS).filter((k) => !MAPS[k].lairOf && !MAPS[k].hidden)], went = new Set();
const found = new Map(), first = (k, x) => { if (!found.has(k)) found.set(k, x); }; let last = [], did = 0;
for (let i = 0; i < RUNS; i++) {
  const q = pick(who), pl = plOf(q); if (!pl || !pl.copy) { if (r() < 0.5) { try { join(q); } catch (e) { note('hello', e); } } try { sw.tick(); } catch (e) { note('tick', e); } continue; }
  if (i % 60 === 0) { // on to somewhere else, up and well, with something to spend: or most of what could go wrong would stop at "you are dead" or "not here"
    const h = heroOf(q); if (h) { h.dead = false; h.hp = h.stats.maxHp; h.scrap = Math.max(h.scrap || 0, 50000); h.gold = Math.max(h.gold || 0, 1e6); while (h.bag.length < 6) h.bag.push(rollItem(r, 60, { slot: pick(SLOTS), cls: q.cls })); }
    const to = pick(PLACES); try { sw.move(pl, to, null, null); sw.tick(); } catch (e) { note('going to ' + to, e); }
    went.add(to); continue;
  }
  const raw = r() < 0.08, type = raw ? pick(RAW) : r() < 0.12 ? pick(OWN) : pick(CMDS);
  const m = raw ? { t: type } : { type }; const mine = body[type] || []; const names = mine.length && r() < 0.9 ? mine.filter(() => r() < 0.85) : Array.from({ length: Math.floor(r() * 4) }, () => pick(NAMES)); for (const k of names) m[k] = val(k, q);
  if (raw && r() < 0.8) { m.op = pick(OPS); for (const k of ['id', 'idx', 'sig', 'price', 'hours', 'page', 'cls', 'from', 'by', 'name', 'text']) if (r() < 0.6) m[k] = val(k, q); }
  let sent; try { sent = JSON.parse(JSON.stringify(m, (k, v) => (v === Infinity ? 1e308 : v)) || '{}'); } catch { continue; } // (what a page can really send is JSON; the biggest number stands for the endless ones: "1e999" reads as Infinity)
  if (r() < 0.1) for (const k in sent) if (sent[k] === 1e308) sent[k] = Infinity;
  const name = JSON.stringify(m).slice(0, 220); last.push(name); if (last.length > 6) last.shift(); did++;
  try { pl.auctionAt = 0; sw.message(q.conn, raw ? sent : { t: 'cmd', cmd: sent }); } catch (e) { note(name, e); }
  for (let k = r() < 0.2 ? 20 : 1; k--; ) { try { sw.tick(); } catch (e) { note('step after ' + name, e); } }
  if (i % 5 === 0 || r() < 0.2) for (const x of who) {
    const p = heroOf(x); if (!p) continue;
    for (const k of ['gold', 'scrap', 'exp', 'level', 'tickets', 'hp']) if (p[k] != null && (typeof p[k] !== 'number' || !Number.isFinite(p[k]) || p[k] < 0 || (k !== 'hp' && k !== 'exp' && !Number.isInteger(p[k])))) first('hero ' + k, `${p[k]} after ${last.slice(-5).join('  ')}`);
    if (![p.x, p.z].every(Number.isFinite)) { first('hero place', `${p.x}, ${p.z} after ${last.slice(-5).join('  ')}`); p.x = 0; p.z = 0; }
    const ids = [...p.bag, ...Object.values(p.equipped)].filter(Boolean).map((it) => it.id); if (new Set(ids).size !== ids.length) first('one piece twice', last.slice(-5).join('  ')); if (p.bag.some((it) => !it || typeof it !== 'object')) first('a hole in the bag', last.slice(-5).join('  '));
  }
  if (i % 40 === 0) for (const x of who) { const y = plOf(x); if (!y || !y.copy) continue; try { sw.sendSave(y); } catch (e) { note('save after ' + last.slice(-3).join('  '), e); } const sv = store.getChar(x.a.id, x.cls), w = wrong(sv); if (w) first('save ' + w.replace(/\d+/g, '#'), last.join('  ')); }
  if (i % 40 === 0 && (({}).polluted !== undefined || Object.keys(Object.prototype).length)) { first('the language itself changed', Object.keys(Object.prototype).join()); for (const k of Object.keys(Object.prototype)) delete Object.prototype[k]; }
}
[console.warn, console.error] = say;
ok(did > RUNS * 0.7, 'and they were in to send them', String(did));
ok(!threw.size, `${did} messages, none of them threw`, '\n   ' + [...threw.values()].slice(0, 40).join('\n   '));
ok(!found.size, 'every hero whole after them', '\n   ' + [...found].slice(0, 20).map(([k, x]) => `${k}: ${x}`).join('\n   '));
console.log(`hostile: ${pass} passed, ${fail} failed  (${did} messages, ${CMDS.length + OWN.length} kinds, ${NAMES.length} words, ${went.size} places)`); process.exit(fail ? 1 : 0);
