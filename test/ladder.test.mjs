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

// ------------------------------------------------------------------ (2.20.0) the World Boss's pool, on the server
{
  const { WORLD } = await import('../src/sim/worldboss.js');
  const { huntWeek } = await import('../src/sim/breach.js');
  const store = new AccountStore(tmp(), { now: () => clock, bots: false });
  const A = ['Ann', 'Bo', 'Cy'].map((n) => store.signIn('google', 'g-' + n, n));
  const wk = 2900;
  const put = (i, key, pts, week = wk) => { store.putChar(A[i].id, key, { cls: key, level: 60, name: ['Ann', 'Bo', 'Cy'][i], worldBoss: { week, pts, best: pts, day: 1, used: 1, claimed: 0, felled: false } }); clock += 31000; };
  check('nobody has struck: an empty pool, with one player\'s goal', store.worldPool(wk, WORLD.goalPer).total === 0 && store.worldPool(wk, WORLD.goalPer).goal === WORLD.goalPer);
  put(0, 'warrior', 500); put(0, 'mage', 300); put(1, 'rogue', 900);
  let P = store.worldPool(wk, WORLD.goalPer);
  check('every hero\'s points are in the pool, and the goal grows with the players who struck (not their heroes)', P.total === 1700 && P.heroes === 2 && P.goal === 2 * WORLD.goalPer, JSON.stringify(P));
  check('the board lists who gave most, by name, and nothing of the account', P.top.length === 2 && P.top[0].pts === 900 && P.top[1].pts === 800 && P.top.every((r) => Object.keys(r).join() === 'name,pts'));
  put(0, 'warrior', 650);
  P = store.worldPool(wk, WORLD.goalPer);
  check('a hero\'s newer total replaces its older one (it is not added twice)', P.total === 1850, String(P.total));
  put(2, 'archer', 400, wk + 1);
  check('another week\'s points are another week\'s pool', store.worldPool(wk, WORLD.goalPer).total === 1850 && store.worldPool(wk + 1, WORLD.goalPer).total === 400 && store.worldPool(wk + 1, WORLD.goalPer).heroes === 1);
  put(0, 'warrior', 100, wk + 1);
  check('a new week starts an account over', store.worldPool(wk + 1, WORLD.goalPer).total === 500 && store.worldPool(wk, WORLD.goalPer).total === 900);
  check('rubbish in a save adds nothing', (store.putChar(A[2].id, 'mage', { cls: 'mage', worldBoss: { week: wk + 1, pts: 'lots' } }), clock += 31000, store.worldPool(wk + 1, WORLD.goalPer).total === 500));
  // in the server world: the roster carries the pool, every copy of the world is told it, and a claim is judged by it
  clock = Date.UTC(2027, 0, 5, 12); // (a day the game's weeks are counted from: the test's own clock starts before them)
  const week = huntWeek(clock);
  check('the week is a real one', week > 0, String(week));
  const inbox = new Map();
  const sw = new ServerWorld({ send: (c, m) => inbox.get(c).push(JSON.parse(JSON.stringify(m))), close: () => {}, passcode: 'stun', name: 'Test', seed: 7, accounts: store, requireAccount: true });
  const c = { id: 77 }; inbox.set(c, []);
  const me = store.signIn('google', 'g-Dee', 'Dee');
  store.putChar(A[1].id, 'rogue', { cls: 'rogue', level: 60, name: 'Bo', worldBoss: { week, pts: 5000, best: 900, day: 1, used: 3, claimed: 0, felled: false } });
  sw.message(c, { t: 'hello', v: NET_VERSION, name: 'Dee', cls: 'warrior', pass: 'stun', session: store.newSession(me.id) });
  for (let i = 0; i < 1300; i++) { clock += 17; sw.step ? sw.step() : sw.tick(); }
  const roster = inbox.get(c).filter((m) => m.t === 'roster').pop();
  check('the roster carries this week\'s pool', !!roster && !!roster.wb && roster.wb.week === week && roster.wb.total === 5000 && roster.wb.goal === WORLD.goalPer && roster.wb.top[0].name === 'Bo', JSON.stringify(roster && roster.wb));
  const pl = [...sw.players.values()][0], w = pl.copy.world;
  check('and every copy of the world is told it', !!w.wbShared && w.wbShared.total === 5000 && w.wbShared.goal === WORLD.goalPer);
  const got = w.as(w.heroByPid(pl.pid), (p) => { p.worldBoss = { week, pts: WORLD.minShare, best: 100, day: Math.floor(clock / 86400000), used: 1, claimed: 0, felled: false }; w.gWeekNow = week; const t0 = p.tickets || 0; w.wbClaim('felled'); return { felled: p.worldBoss.felled, shards: (p.tickets || 0) - t0 }; });
  check('a hero who gave their share takes the felled chest when the server\'s pool is full', got.felled && got.shards === WORLD.felled.shards, JSON.stringify(got));
}

// ------------------------------------------------------------------ (2.21.0) the other boards: Spirit Realm, boss clears
{
  const { bossTop, BOSS_HALL } = await import('../src/sim/bosshall.js');
  const store = new AccountStore(tmp(), { now: () => clock, bots: false });
  const A = ['Ann', 'Bo', 'Cy', 'Di'].map((n) => store.signIn('google', 'h-' + n, n));
  const note = (i, key, row) => { clock += 1000; store.ladderNote(A[i].id, key, row); clock += 31000; };
  note(0, 'warrior', { name: 'Ann', cls: 'warrior', spec: 'berserker', level: 120, cp: 50000, realm: [4, 210.5], boss: [400, 300, 'lantern', 1] });
  note(1, 'mage', { name: 'Bo', cls: 'mage', spec: 'pyromancer', level: 150, cp: 40000, realm: [6, 280], boss: [200, 90, 'lantern', 0] });
  note(2, 'mage', { name: 'Cy', cls: 'mage', spec: 'frostbinder', level: 120, cp: 90000, realm: [6, 190.2] });
  note(3, 'rogue', { name: 'Di', cls: 'rogue', spec: '', level: 20, cp: 300 });
  const rl = store.ladderPage('realm', '', 0);
  check('Spirit Realm: the deepest first, and at one depth the fastest', rl.rows.map((r) => r.name).join() === 'Cy,Bo,Ann' && rl.rows[0].realm[0] === 6 && rl.rows[0].realm[1] === 190.2, rl.rows.map((r) => r.name).join());
  check('a hero who has cleared nothing there is not on it', rl.total === 3);
  const bs = store.ladderPage('boss', '', 0);
  check('Boss clears: the higher rank first', bs.rows.map((r) => r.name).join() === 'Ann,Bo' && bs.rows[0].boss[2] === 'lantern' && bs.rows[0].boss[3] === 1, bs.rows.map((r) => r.name).join());
  note(1, 'mage', { name: 'Bo', cls: 'mage', spec: 'pyromancer', level: 150, cp: 40000, realm: [6, 150], boss: [400, 250, 'lantern', 1] });
  check('a better time moves a hero up, on both', store.ladderPage('realm', '', 0).rows[0].name === 'Bo' && store.ladderPage('boss', '', 0).rows[0].name === 'Bo');
  note(1, 'mage', { name: 'Bo', cls: 'mage', spec: 'pyromancer', level: 151, cp: 40000 });
  check('a note without them (an older save) keeps what was known', store.ladderPage('realm', '', 0).rows[0].name === 'Bo' && store.ladderPage('realm', '', 0).rows[0].realm[1] === 150);
  note(3, 'rogue', { name: 'Di', cls: 'rogue', spec: '', level: 20, cp: 300, realm: ['x', -5], boss: [50, 10, '<b>', 1] });
  check('nonsense is not listed', store.ladderPage('realm', '', 0).total === 3 && store.ladderPage('boss', '', 0).total === 2);
  check('the level and Combat Power boards are as they were', store.ladderPage('cp', '', 0).rows[0].name === 'Cy' && store.ladderPage('level', '', 0).rows[0].name === 'Bo' && store.ladderPage('nonsense', '', 0).by === 'level');
  const hc = BOSS_HALL.hollowcrown.type, la = BOSS_HALL.lantern.type;
  const t = bossTop({ [la]: { t: 60, g: 'S', n: 3 }, [la + ':hard']: { t: 200, g: 'A', n: 1 }, [hc]: { t: 400, g: 'B', n: 1 }, boss2: { t: 5, g: 'S', n: 9 } });
  check('the strongest boss a hero has beaten: the highest boss', t && t.id === 'hollowcrown' && !t.hard && t.secs === 400, JSON.stringify(t));
  const t2 = bossTop({ [la]: { t: 60 }, [la + ':hard']: { t: 200 } });
  check('of one boss, its Hard clear above its Normal one', t2.id === 'lantern' && t2.hard && t2.secs === 200);
  check('with only Normal clears, the highest boss', bossTop({ [la]: { t: 60 }, [hc]: { t: 400 } }).id === 'hollowcrown' && bossTop({}) === null && bossTop(null) === null);
}

Date.now = realNow;
console.log(`${pass} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
