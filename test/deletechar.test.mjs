// (2.62.0) A character deleted from the select page: off the account at once, its name and its Burning free again, a copy kept on the server for a month. node test/deletechar.test.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { AccountStore } from '../game-server/accounts.mjs';
import { createApi } from '../game-server/api.mjs';
import { ServerWorld } from '../src/net/shards.js';
import { NET_VERSION } from '../src/net/sync.js';
import { newCharSave, lightFlame } from '../src/sim/chars.js';
import { CONFIG } from '../src/config.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const dir = fs.mkdtempSync(os.tmpdir() + '/aw-del-'), W = CONFIG.BURNING.windows[0], first = Date.parse(`${W.from}T12:00:00Z`);
let clock = first; const store = new AccountStore(dir, () => clock); if (store.now() !== clock) store.now = () => clock;
const a = store.signIn('google', 'd-1', 'A'), b = store.signIn('google', 'd-2', 'B');
const mk = (sp, name, lv = 40) => ({ ...newCharSave(sp, name, W.name), level: lv, gold: 77 });
store.putChar(a.id, 'samurai', mk('samurai', 'Kenji')); store.putChar(a.id, 'bulwark', { ...newCharSave('bulwark', 'Osk'), level: 9 }); store.putChar(b.id, 'samurai', mk('samurai', 'Mio')); store.claimName(a.id, 'samurai', 'Kenji');
ok(lightFlame(true, store.charsOf(a.id), first).burning === null, 'its one Burning is in use');
ok(!store.deleteChar(a.id, 'samurai', 'Kenj').ok && !store.deleteChar(a.id, 'samurai', '').ok && !!store.getChar(a.id, 'samurai'), 'the wrong name deletes nothing');
ok(!store.deleteChar(a.id, 'assassin', 'Mio').ok && !store.deleteChar(a.id, '__proto__', '').ok && !store.deleteChar('nobody', 'samurai', 'Mio').ok, 'nor a hero that is not on the account');
ok(store.deleteChar(a.id, 'samurai', 'kenji').ok && !store.getChar(a.id, 'samurai') && !!store.getChar(a.id, 'bulwark') && !!store.getChar(b.id, 'samurai'), 'deleted: that one, and no other');
ok(store.nameFree('Kenji').ok, 'its name is free');
ok(lightFlame(true, store.charsOf(a.id), first).burning === W.name, 'and its Burning is given back');
const file = path.join(dir, 'chars', 'deleted', `${a.id}.json`);
ok(fs.existsSync(file) && JSON.parse(fs.readFileSync(file, 'utf8'))[0].save.gold === 77, 'a whole copy is kept');
{ const s2 = new AccountStore(dir); ok(!s2.getChar(a.id, 'samurai') && !!s2.getChar(a.id, 'bulwark') && s2.nameFree('Kenji').ok, 'and it stays deleted when the server starts again'); }
ok(store.undeleteChar(a.id, 'samurai').ok && store.getChar(a.id, 'samurai').level === 40 && !store.nameFree('Kenji').ok, 'whoever runs the server can give it back');
// (2.103.2) three a day of those somebody has played; one made to try a class goes as often as anyone likes
const L0 = store.deletesLeft(a.id); ok(L0.left === 2 || L0.left === 3, 'how many are left is known', JSON.stringify(L0));
for (let i = 0; i < 25; i++) { const k = i % 2 ? 'bulwark' : 'corsair'; if (!store.getChar(a.id, k)) store.putChar(a.id, k, { ...newCharSave(k, `Try${i}`), level: 29 }); if (!store.deleteChar(a.id, k, store.getChar(a.id, k).name).ok) ok(false, `low hero ${i} could not go`); }
ok(store.deletesLeft(a.id).left === L0.left, 'heroes below 30 never count', JSON.stringify(store.deletesLeft(a.id)));
const big = ['samurai', 'berserker', 'pyromancer', 'assassin'], names = ['Kenji', 'Ragn', 'Vela', 'Nox']; big.forEach((k, i) => { if (!store.getChar(a.id, k)) store.putChar(a.id, k, mk(k, names[i], 30 + i)); });
for (let i = 0; i < L0.left; i++) ok(store.deleteChar(a.id, big[i], names[i]).ok, `a hero of level 30 or more: ${i + 1}`);
{ const r = store.deleteChar(a.id, big[L0.left], names[L0.left]), L = store.deletesLeft(a.id); ok(!r.ok && /24 hours|23 hours/.test(r.reason) && L.left === 0 && L.next > clock && !!store.getChar(a.id, big[L0.left]), 'then no more today, and it says when', r.reason); }
{ store.putChar(a.id, 'bulwark', { ...newCharSave('bulwark', 'Pip'), level: 5 }); ok(store.deleteChar(a.id, 'bulwark', 'Pip').ok, 'a new one still goes'); store.putChar(a.id, 'bulwark', { ...newCharSave('bulwark', 'Olden'), level: 9, lives: { mage: { level: 140 } } }); ok(!store.deleteChar(a.id, 'bulwark', 'Olden').ok, 'one who was level 140 in another class counts, whatever it is now'); }
ok(store.deletedChars(a.id).some((d) => d.save.name === 'Kenji' && d.save.level >= 30) && store.deletedChars(a.id).filter((d) => d.save.level < 30).length <= 15, 'no number of new ones pushes out the copy of a real one');
clock += 86400000 * 1.1; ok(store.deletesLeft(a.id).left === 3 && store.deleteChar(a.id, big[L0.left], names[L0.left]).ok, 'and again the next day');
clock += 86400000 * 40; store.putChar(a.id, 'corsair', mk('corsair', 'Finn')); store.deleteChar(a.id, 'corsair', 'Finn'); ok(store.deletedChars(a.id).length === 1, 'copies older than a month are let go');
// over the wire: only by its owner, and a hero out in the world is signed out first
{
  const box = new Map(); let left = null;
  const world = new ServerWorld({ accounts: store, passcode: 'x', send: (c, m) => { if (!box.has(c)) box.set(c, []); box.get(c).push(m); }, close: (c) => { left = c; } });
  const api = createApi({ store, cfg: { leaveWorld: (id, key) => world.leaveHero(id, key) }, originOk: () => true, now: () => clock });
  const call = async (session, body) => { const req = { method: 'POST', url: '/account/delete-character', headers: { ...(session ? { authorization: `Bearer ${session}` } : {}), 'content-type': 'application/json', origin: 'http://x' }, socket: {}, on(ev, f) { if (ev === 'data') f(Buffer.from(JSON.stringify(body))); if (ev === 'end') f(); return this; }, async *[Symbol.asyncIterator]() { yield Buffer.from(JSON.stringify(body)); } }; let status = 0, out = ''; const res = { setHeader() {}, writeHead(s) { status = s; }, end(t) { out = t || ''; } }; await api(req, res, '1.1.1.1'); return { status, body: out ? JSON.parse(out) : {} }; };
  const sb = store.newSession(b.id), sa = store.newSession(a.id), k = {};
  world.join(k, { v: NET_VERSION, pass: 'x', cls: 'warrior', char: 'samurai', session: sb, name: 'Mio' });
  ok((box.get(k) || []).some((m) => m.t === 'welcome'), 'the hero is out in the world', JSON.stringify((box.get(k) || []).slice(0, 1)).slice(0, 200));
  ok((await call(null, { char: 'samurai', name: 'Mio' })).status === 401 && !!store.getChar(b.id, 'samurai'), 'nobody signed out deletes anything');
  ok((await call(sa, { char: 'samurai', name: 'Mio' })).status === 409 && !!store.getChar(b.id, 'samurai'), "nor anyone another's hero");
  const r = await call(sb, { char: 'samurai', name: 'Mio' });
  ok(r.body.account && r.body.account.deletes && r.body.account.deletes.left === 2, 'and the page is told how many are left', JSON.stringify(r.body.account && r.body.account.deletes)); ok(r.status === 200 && !('samurai' in r.body.account.chars) && !store.getChar(b.id, 'samurai') && left === k, 'its owner does, and the hero in the world is signed out', JSON.stringify(r).slice(0, 200));
  for (let i = 0; i < 120; i++) world.step && world.step(1 / 60);
  ok(!store.getChar(b.id, 'samurai'), 'and nothing saves it again');
}
fs.rmSync(dir, { recursive: true, force: true });
console.log(`deletechar: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
