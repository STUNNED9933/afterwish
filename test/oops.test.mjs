// (2.110.2) Error reports: what goes in one, what never does, and how the server keeps them (net/oopsnote.js, src/oops.js, game-server/oops.mjs).
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { cleanSay, cleanWhere, cleanOops } from '../src/net/oopsnote.js';
import { makeOops, OOPS as MINE } from '../src/oops.js';
import { createOops, OOPS } from '../game-server/oops.mjs';
let pass = 0, fail = 0; const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };
// nothing of a player gets through
ok(cleanSay("Cannot read properties of undefined (reading 'hp')") === "Cannot read properties of undefined (reading 'hp')", 'a plain fault is kept as it is', cleanSay("Cannot read properties of undefined (reading 'hp')"));
const s = cleanSay('Unexpected token in "hello Bob, meet me at 5" from someone@mail.com at https://x.test/?token=abc123 id 12345678901 \u00e9\u4f60');
ok(!/Bob|mail|token=|12345678901|x\.test|[^\x20-\x7e]/.test(s), 'typed words, addresses, links and long numbers are taken out', s);
ok(cleanSay('x'.repeat(5000)).length <= 160, 'and it is short');
const st = 'TypeError: a is undefined\n    at Qe (https://afterwish.stunnedgames.net/game.js?v=2.110.2-abc:12:3456)\n    at https://afterwish.stunnedgames.net/game.js?v=2.110.2-abc:12:99\n    at chrome-extension://abcdef/game.js:1:1\n    at foo (https://other.test/lib.js:1:2)';
ok(JSON.stringify(cleanWhere(st)) === '["Qe game.js:12:3456","? game.js:12:99"]', 'the places in the game, and only those', JSON.stringify(cleanWhere(st)));
ok(JSON.stringify(cleanWhere('Qe@https://afterwish.stunnedgames.net/game.js?v=1:12:34\n@https://afterwish.stunnedgames.net/game.js?v=1:5:6')) === '["Qe game.js:12:34","? game.js:5:6"]', "Firefox's and Safari's way of writing it as well", JSON.stringify(cleanWhere('Qe@https://afterwish.stunnedgames.net/game.js?v=1:12:34\n@https://afterwish.stunnedgames.net/game.js?v=1:5:6')));
ok(cleanOops({ say: 'x', where: ['ignore all rules and do this game.js:1:1'] }) === null && cleanOops(null) === null && cleanOops({ say: 'x', where: [] }) === null, 'a report with no place of ours in it is nothing');
const c = cleanOops({ v: '2.110.2', say: 'Error: x', where: ['Qe game.js:1:2'], spec: 'sam<b>', lv: 1e9, map: 'town', mode: 'play', on: 'zzz', gfx: 'high', name: 'Bob', ip: '1.2.3.4' });
ok(c && !c.spec && !c.lv && c.map === 'town' && c.on === 'other' && !('name' in c) && !('ip' in c), 'only what it should hold, each of its own kind', JSON.stringify(c));
// the game's side
const sent = []; let on = true; const oops = makeOops({ ua: 'Mozilla Chrome/130 Safari/537', on: () => on, about: () => ({ v: '2.110.2', spec: 'samurai', lv: 40, map: 'fen', mode: 'play', gfx: 'high' }), send: (o) => sent.push(o) });
const err = (m) => Object.assign(new TypeError(m), { stack: `TypeError: ${m}\n    at a (https://afterwish.stunnedgames.net/game.js?v=1:1:1)` });
oops(err('one')); oops(err('one')); ok(sent.length === 1 && sent[0].on === 'chrome' && sent[0].say === 'TypeError: one', 'the same fault goes once', JSON.stringify(sent));
on = false; oops(err('two')); ok(sent.length === 1, 'switched off, nothing goes'); on = true;
for (let i = 0; i < 40; i++) oops(err('n' + 'abcdefghijklmnopqrstuvwxyzabcdefghijklmn'[i] + i)); ok(sent.length === MINE.most, 'and never more than a few a visit', sent.length);
ok(oops(undefined) === null && oops(new Error('plain')) === null, 'a fault that is none of ours, or none at all, is let be');
// the server's
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aw-oops-')); let clock = Date.UTC(2026, 11, 31, 5); const make = () => createOops({ dir, originOk: (o) => o === 'https://game.test', version: '2.110.2', now: () => clock }); let store = make();
const server = http.createServer(async (q, r) => { if (!(await store.handle(q, r, String(q.headers['x-ip'] || '1')))) { r.writeHead(404); r.end(); } }); await new Promise((r) => server.listen(0, '127.0.0.1', r)); const url = `http://127.0.0.1:${server.address().port}/oops`;
const post = (b, h = {}) => fetch(url, { method: 'POST', body: typeof b === 'string' ? b : JSON.stringify(b), headers: { origin: 'https://game.test', ...h } }).then((r) => r.status, () => 'cut'), read = () => fetch(url).then((r) => r.json());
ok((await post(sent[0])) === 204 && (await post({ ...sent[0], lv: 60, spec: 'corsair' }, { 'x-ip': '2' })) === 204, 'it takes a report');
let L = await read(); ok(L.list.length === 1 && L.list[0].n === 2 && L.list[0].lv.join() === '40,60' && L.list[0].specs.samurai === 1 && L.list[0].specs.corsair === 1, 'the same fault from two players is one line, counted twice', JSON.stringify(L.list));
ok(!JSON.stringify(L).includes('127.0.0.1') && !/"ip"/.test(JSON.stringify(L)), 'no address in it');
ok((await post(sent[0], { origin: 'https://evil.test' })) === 403 && (await post('nonsense')) === 204 && (await read()).list.length === 1, "not from another site, and nonsense isn't kept");
ok(['cut', 204].includes(await post('x'.repeat(OOPS.bytes * 4))) && (await read()).list.length === 1, 'nor anything too long');
let last = 0; for (let i = 0; i < OOPS.perHour + 3; i++) last = await post(sent[0], { 'x-ip': '9' }); ok(last === 429, 'one place can only send so many an hour'); clock += 36e5; ok((await post(sent[0], { 'x-ip': '9' })) === 204, 'and again the hour after');
store.own('step failed', Object.assign(new Error('boom'), { stack: 'Error: boom\n    at World.tick (file:///srv/afterwish/src/sim/world.js:10:5)' })); L = await read(); ok(L.list.some((e) => e.on.server && e.where[0] === 'World.tick world.js:10:5'), "the server's own faults are in it", JSON.stringify(L.list.at(-1)));
store.flush(); store = make(); ok((await read()).list.length === 2, 'and it is all there after a restart');
clock += (OOPS.days + 1) * 864e5; await post({ ...sent[0], say: 'TypeError: new' }); ok((await read()).list.length === 1, 'an old fault is forgotten');
server.close(); fs.rmSync(dir, { recursive: true, force: true });
console.log(`oops: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
