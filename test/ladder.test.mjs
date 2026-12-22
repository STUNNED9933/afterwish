// (2.20.0) The Rankings: every hero by level or Combat Power (game-server/accounts.mjs ladder*, src/net/shards.js).
// Ko Ko, 22 December 2026: "players also want hireachy, so a ranking leaderboard feels necessary and being able to
// inspect other players' power". Run with: node test/ladder.test.mjs
import './helpers/legacy-skills.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { AccountStore } from '../game-server/accounts.mjs';
import { ServerWorld } from '../src/net/shards.js';
import { NET_VERSION } from '../src/net/sync.js';

let pass = 0, failed = 0;
function check(name, ok, info = '') { if (ok) pass++; else { failed++; console.log('FAIL ' + name + (info !== '' ? '  ' + info : '')); } }
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'afterwish-ladder-'));
let clock = 1.7e12;
const realNow = Date.now;
Date.now = () => clock;

// ------------------------------------------------------------------ the list itself
{
  const store = new AccountStore(tmp(), { now: () => clock, bots: false });
  const A = ['Ann', 'Bo', 'Cy', 'Di', 'Eve'].map((n) => store.signIn('google', 'g-' + n, n));
  const note = (i, key, row) => { clock += 1000; store.ladderNote(A[i].id, key, row); clock += 31000; };
  note(0, 'warrior', { name: 'Ann', cls: 'warrior', spec: 'berserker', level: 120, cp: 50000 });
  note(1, 'mage', { name: 'Bo', cls: 'mage', spec: 'pyromancer', level: 150, cp: 40000 });
  note(2, 'mage', { name: 'Cy', cls: 'mage', spec: 'frostbinder', level: 120, cp: 90000 });
  note(3, 'rogue', { name: 'Di', cls: 'rogue', spec: '', level: 20, cp: 300 });
  note(0, 'archer', { name: 'Annbow', cls: 'archer', spec: 'windrunner', level: 60, cp: 9000 });
  const lv = store.ladderPage('level', '', 0);
  check('by level: the highest first, and of two at one level the first to reach it', lv.rows.map((r) => r.name).join() === 'Bo,Ann,Cy,Annbow,Di', lv.rows.map((r) => r.name).join());
  check('places count from 1', lv.rows[0].place === 1 && lv.rows[4].place === 5 && lv.total === 5);
  const cp = store.ladderPage('cp', '', 0);
  check('by Combat Power: the strongest first', cp.rows.map((r) => r.name).join() === 'Cy,Ann,Bo,Annbow,Di', cp.rows.map((r) => r.name).join());
  const mg = store.ladderPage('level', 'mage', 0);
  check('one class alone', mg.rows.map((r) => r.name).join() === 'Bo,Cy' && mg.total === 2);
  check('an account sees which rows are its own, and where its best hero stands', store.ladderPage('level', '', -1, A[0].id).me.place === 2 && store.ladderPage('level', '', -1, A[0].id).rows.filter((r) => r.me).length === 2);
  check('an account with no hero listed is told so', store.ladderPage('level', '', -1, A[4].id).me === null);
  check('a row says nothing of the account', lv.rows.every((r) => !('id' in r) && !('key' in r) && !('at' in r)));
  // a hero gains a level: its place follows; power moving by under 1% is not worth a write
  note(3, 'rogue', { name: 'Di', cls: 'rogue', spec: 'assassin', level: 151, cp: 800 });
  check('a level gained moves a hero up', store.ladderPage('level', '', 0).rows[0].name === 'Di');
  const before = JSON.stringify(A[3].ladder);
  store.ladderNote(A[3].id, 'rogue', { name: 'Di', cls: 'rogue', spec: 'assassin', level: 151, cp: 803 });
  check('power that barely moved changes nothing', JSON.stringify(store.accounts[A[3].id].ladder) === before);
  // pages
  for (let i = 0; i < 45; i++) { const a = store.signIn('google', 'g-x' + i, 'X' + i); store.ladderNote(a.id, 'warrior', { name: 'X' + i, cls: 'warrior', spec: '', level: 10 + i, cp: 100 + i }); }
  clock += 31000;
  const p0 = store.ladderPage('level', '', 0), p2 = store.ladderPage('level', '', 2), far = store.ladderPage('level', '', 99);
  check('twenty to a page, and the pages counted', p0.rows.length === 20 && p0.pages === 3 && p2.rows.length === 10 && p2.rows[0].place === 41, `${p0.rows.length} ${p0.pages} ${p2.rows.length}`);
  check('a page past the end is the last page', far.page === 2);
  const mine = store.ladderPage('level', '', -1, store.signIn('google', 'g-x0', 'X0').id);
  check('page -1 is the page the asker is on', mine.rows.some((r) => r.me) && mine.me.place === 50 && mine.page === 2, JSON.stringify(mine.me));
  // a banned account is not listed, and is again when the ban ends
  store.setMod(A[1].id, 'ban', clock + 3600e3, 'test', 'owner'); clock += 31000;
  check('a banned account is not listed', !store.ladderPage('level', '', 0, null, 100).rows.some((r) => r.name === 'Bo'));
  clock += 3700e3;
  check('and is again once the ban has ended', store.ladderPage('level', '', 0, null, 100).rows.some((r) => r.name === 'Bo'));
  check('odd input is a plain answer, never a throw', store.ladderPage('nonsense', 'nope', NaN).rows.length === 0 && store.ladderPage('nonsense', '', -5).by === 'level');
  // it survives a restart
  store.flush && store.flush();
  store.save && store.save();
}

// ------------------------------------------------------------------ in the server world
{
  const dir = tmp();
  const store = new AccountStore(dir, { now: () => clock, bots: false });
  const inbox = new Map();
  const sw = new ServerWorld({ send: (c, m) => inbox.get(c).push(JSON.parse(JSON.stringify(m))), close: () => {}, passcode: 'stun', name: 'Test', seed: 7, accounts: store, requireAccount: true });
  let n = 0;
  const join = (name) => {
    const c = { id: ++n }; inbox.set(c, []);
    const a = store.signIn('google', 'g-' + name, name);
    sw.connect && sw.connect(c);
    sw.message(c, { t: 'hello', v: NET_VERSION, name, cls: 'warrior', pass: 'stun', session: store.newSession(a.id) });
    return { c, a, box: inbox.get(c), pid: (inbox.get(c).find((m) => m.t === 'welcome') || {}).pid };
  };
  const a = join('Ann'), b = join('Bo');
  check('two players join', !!a.pid && !!b.pid);
  for (let i = 0; i < 900; i++) { clock += 17; sw.step ? sw.step() : sw.tick(); }
  clock += 31000;
  sw.message(a.c, { t: 'ladder', by: 'level', cls: '', page: -1 });
  const got = a.box.filter((m) => m.t === 'ladder').pop();
  check('a hero saved by the server world is on the Rankings', !!got && got.rows.some((r) => r.name === 'Ann') && got.rows.some((r) => r.name === 'Bo'), JSON.stringify(got && got.rows));
  check('with its class and level, and the asker\'s own row marked', !!got && got.rows.find((r) => r.name === 'Ann').me === true && got.rows.find((r) => r.name === 'Bo').me === false && got.rows.every((r) => r.cls === 'warrior' && r.level >= 1));
  check('and its Combat Power', !!got && got.rows.every((r) => r.cp > 0), JSON.stringify(got && got.rows.map((r) => r.cp)));
  sw.message(a.c, { t: 'ladder', by: 'cp', cls: 'mage', page: 0 });
  const none = a.box.filter((m) => m.t === 'ladder').pop();
  check('a class nobody plays is an empty page', none.cls === 'mage' && none.by === 'cp' && none.rows.length === 0);
  sw.message(a.c, { t: 'ladder', by: { evil: 1 }, cls: 12, page: 'x' });
  check('odd asks are answered plainly', a.box.filter((m) => m.t === 'ladder').pop().by === 'level');
}

Date.now = realNow;
console.log(`${pass} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
