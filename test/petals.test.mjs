// (2.71.0) Moonpetals, bug reports with rewards, and what the privacy page promises about IP addresses. Ko Ko, 27 December 2026.
//   node test/petals.test.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { AccountStore } from '../game-server/accounts.mjs';
import { ServerWorld } from '../src/net/shards.js';
import { PETAL_SHOP, BUG_MARKS, petalsIn, cleanPetals, cheapest } from '../src/sim/petals.js';
import { DMG_SKINS } from '../src/sim/dmgskins.js';
import { NUM_STYLES } from '../src/ui/dmgnum.js';
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'petals-'));
const A = new AccountStore(dir, { bots: false });
const me = A.signIn('google', 'g1', 'Me').account || A.byProvider('google', 'g1'), you = A.signIn('google', 'g2', 'You').account || A.byProvider('google', 'g2');
ok(me && you && me.id !== you.id, 'two accounts');

// ---- what is sold: looks only, never chance or power
ok(PETAL_SHOP.length >= 4 && PETAL_SHOP.every((x) => x.kind === 'skin' && x.price >= 100 && NUM_STYLES[x.ref]), 'petals buy damage skins, each priced and drawn');
ok(DMG_SKINS.every((s) => !!s.free !== s.petals > 0), 'every skin is free or priced, never both');
ok(DMG_SKINS.filter((s) => s.free).length === 7, 'the seven free skins are still free');
ok(BUG_MARKS.critical.pays >= cheapest().price && BUG_MARKS.small.pays < cheapest().price, 'one critical report buys a look; a small one goes toward it');

// ---- the wallet
ok(petalsIn(A.petalsOf(me.id)) === 0, 'an account from before starts empty');
ok(!A.petalsBuy(me.id, 'skin:moon').ok, 'nothing is bought with nothing');
A.petalsAdd(me.id, 200, 'test'); A.petalsAdd(me.id, 250, 'bought', '', { paid: true });
let r = A.petalsBuy(me.id, 'skin:moon'), w = A.petalsOf(me.id);
ok(r.ok && w.free === 0 && w.paid === 150 && w.own.includes('skin:moon'), 'earned petals go first, bought ones after', JSON.stringify(w));
ok(!A.petalsBuy(me.id, 'skin:moon').ok && petalsIn(A.petalsOf(me.id)) === 150, 'a look owned is not sold twice');
ok(!A.petalsBuy(me.id, 'skin:classic').ok && !A.petalsBuy(me.id, 'gold').ok, 'only what is on the shelf');
ok(A.petalsAdd(me.id, -500, 'no') === 0 && A.petalsAdd(me.id, NaN, 'no') === 0 && A.petalsAdd('nobody', 5, 'no') === 0, 'no taking away by adding, nothing to nobody');
ok(petalsIn(cleanPetals({ free: 'x', paid: -4, own: 'z' })) === 0, 'a broken wallet reads as empty');

// ---- bug reports
const b1 = A.bugAdd({ acct: you.id, name: 'Finder', text: 'The gate does not open.' }), b2 = A.bugAdd({ acct: you.id, name: 'Finder', text: 'Same again.' });
ok(b2 === b1 + 1 && A.bugPage('open').of === 2 && A.bugPage('open').rows[0].id === b1, 'reports are numbered; the oldest waits first');
ok(!('acct' in JSON.parse(JSON.stringify(A.bugPage('open').rows[0]))), 'the desk does not carry account ids');
r = A.bugMark(b1, 'real');
ok(r.ok && r.paid === 150 && petalsIn(A.petalsOf(you.id)) === 150 && A.petalsOf(you.id).bugs === 1, 'confirmed: paid');
A.bugMark(b1, 'real'); ok(petalsIn(A.petalsOf(you.id)) === 150, 'marked the same again: nothing more');
A.bugMark(b1, 'serious'); ok(petalsIn(A.petalsOf(you.id)) === 400, 'marked up: the difference');
A.bugMark(b1, 'small'); ok(petalsIn(A.petalsOf(you.id)) === 400 && A.petalsOf(you.id).bugs === 1, 'marked down: nothing taken back');
A.bugMark(b2, 'known'); ok(petalsIn(A.petalsOf(you.id)) === 400, 'known already: nothing');
ok(!A.bugMark(999, 'real').ok && !A.bugMark(b1, 'open').ok && !A.bugMark(b1, 'constructor').ok, 'only real reports and real marks');
const news = A.bugNews(you.id); ok(news.length === 2 && !A.bugNews(you.id).length, 'the player is told once');
A.flush();
const B = new AccountStore(dir, { bots: false });
ok(petalsIn(B.petalsOf(you.id)) === 400 && B.bugsOf(you.id).length === 2 && B.bugs.next === b2 + 1, 'all of it is kept on the disk');
// old reports, taken in once
const dir2 = fs.mkdtempSync(path.join(os.tmpdir(), 'petals2-')), C = new AccountStore(dir2, { bots: false });
const n = C.bugsImport([{ at: '2026-12-20T10:00:00Z', acct: 'x', kind: 'bug', text: 'old one', name: 'O' }, { acct: 'x', kind: 'idea', text: 'idea' }, { acct: null, kind: 'bug', text: 'nobody' }].map((x) => JSON.stringify(x)).join('\n') + '\nnot json\n');
ok(n === 1 && C.bugsImport('{"acct":"x","kind":"bug","text":"again"}') === 0, 'earlier bug reports are numbered once');
// two accounts made one: nothing lost
const pre = petalsIn(B.petalsOf(me.id)) + petalsIn(B.petalsOf(you.id));
delete B.accounts[you.id].google; B.accounts[you.id].steam = 's9';
const m = B.mergeInto(me.id, you.id);
ok(m.ok && petalsIn(B.petalsOf(me.id)) === pre && B.petalsOf(me.id).own.includes('skin:moon') && B.bugsOf(me.id).length === 2, 'a merge adds the petals, looks and reports', JSON.stringify(m).slice(0, 120));

// ---- wearing: only what is free or owned
const hero = (save = {}) => new World({ seed: 3, mode: 'explore', cls: 'mage', save: { v: 2, cls: 'mage', level: 20, key: 'mage', name: 'T', ...save } });
const wear = (H, id) => { H.command({ type: 'dmgSkin', id }); H.step(CONFIG.TICK); H.events.length = 0; return H.player.dmgSkin; };
const H = hero(); ok(!wear(H, 'moon') && wear(H, 'ember') === 'ember', 'a priced skin is not worn unowned; a free one is');
H.player.bought = ['skin:moon']; ok(wear(H, 'moon') === 'moon', 'owned: worn'); ok(hero(H.toSave()).player.dmgSkin === 'moon', 'and kept by the save');

// ---- over the wire: the server answers from the account, and only the owner has the desk
const said = [], store = new AccountStore(fs.mkdtempSync(path.join(os.tmpdir(), 'petals3-')), { bots: false });
store.signIn('google', 'o', 'Owner'); store.signIn('google', 'p', 'Player');
const own = store.byProvider('google', 'o'), pl2 = store.byProvider('google', 'p');
const S = new ServerWorld({ send: (c, msg) => said.push([c, msg]), accounts: store, admins: [own.id] });
S.heroOf = () => ({ w: null, p: null, cls: null });
const P = { pid: 7, conn: 'p', accountId: pl2.id, name: 'Player' }, O = { pid: 8, conn: 'o', accountId: own.id, name: 'Owner' };
for (const x of [P, O]) { S.players.set(x.pid, x); S.byConn.set(x.conn, x.pid); }
const got = (c, t) => said.filter(([a, b]) => a === c && b.t === t).map(([, b]) => b);
S.message('p', { t: 'feedback', kind: 'bug', text: 'I fell through the floor.' });
ok(got('p', 'feedback')[0].bug === 1, 'a bug report gets its number');
S.message('p', { t: 'bugs' }); S.message('p', { t: 'bugMark', id: 1, as: 'critical' });
ok(!got('p', 'bugs').length && petalsIn(store.petalsOf(pl2.id)) === 0, 'a player cannot open the desk or mark a report');
S.message('o', { t: 'bugMark', id: 1, as: 'critical', list: 'open' });
ok(petalsIn(store.petalsOf(pl2.id)) === 1000 && got('p', 'petals').some((x) => x.n === 1000 && x.news && x.news[0].paid === 1000), 'marked: paid and told at once');
S.message('p', { t: 'petalBuy', id: 'skin:molten' }); ok(got('p', 'petals').pop().got === 'skin:molten' && petalsIn(store.petalsOf(pl2.id)) === 400, 'bought');
S.message('p', { t: 'petalBuy', id: 'skin:molten', price: 0 }); ok(petalsIn(store.petalsOf(pl2.id)) === 400, 'the browser has no say in the price');

// ---- what the privacy page says of IP addresses stays true
const read = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const walk = (d) => fs.readdirSync(new URL('../' + d, import.meta.url), { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(`${d}/${e.name}`) : /\.(js|mjs)$/.test(e.name) ? [`${d}/${e.name}`] : []);
ok(walk('src').every((f) => !/RTCPeerConnection|from 'peerjs'|createDataChannel/.test(read(f))), 'players never connect to each other: no peer-to-peer code in the game');
ok(!JSON.parse(read('package.json')).dependencies?.peerjs, 'nor the library for it');
ok(!/\bipOf\b|remoteAddress|connecting-ip|\bip\b/.test(read('src/net/shards.js') + read('game-server/accounts.mjs')), 'what keeps accounts and talks to players never holds an address');
const srv = read('game-server/server.mjs') + read('game-server/api.mjs');
ok(!srv.split('\n').some((l) => /console\.|appendFile|writeFile|logTo\(/.test(l) && /\bip\b|ipOf/.test(l)), 'the server never writes one down');
ok(/DELETE FROM limits/.test(read('server/src/app.js')), 'the boards drop their scrambled marks');
console.log(`petals: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
