// (2.65.0) Pings: who sees one, what it sticks to, how many, and the clutch.
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { PINGS, PING, PING_WHEEL } from '../src/sim/pings.js';
import { PING_ICONS, pingSays } from '../src/ui/pings.js';
import { FRIEND_CMDS } from '../src/net/cmds.js';
import { isPublic, eventFor } from '../src/net/sync.js';

import { ServerWorld } from '../src/net/shards.js';
import { NET_VERSION } from '../src/net/sync.js';

let passed = 0, failed = 0;
const ok = (c, what) => { if (c) passed++; else { failed++; console.log('FAIL', what); } };
const make = (n) => {
  const w = new World({ seed: 5, cls: 'warrior', mode: 'explore', save: { v: 2, level: 120, cls: 'warrior', path: 'samurai', spec: 'samurai' } });
  for (let i = 1; i < n; i++) w.addHero(i, { name: `F${i}`, cls: 'archer', save: { v: 2, level: 120, cls: 'archer' } });
  w.events = [];
  return w;
};
const run = (w, secs) => { for (let i = 0; i < Math.round(secs / CONFIG.TICK); i++) w.step(CONFIG.TICK); };
const pings = (w) => w.events.filter((e) => e.type === 'ping');
const say = (w, c) => { w.command(Object.assign({ type: 'ping' }, c)); w.step(CONFIG.TICK); };

ok(PING_WHEEL.length === 9 && PING_WHEEL.every((k, i) => PINGS[k].at === i), 'eight on the wheel, each in its own place');
ok(Object.keys(PINGS).every((k) => PING_ICONS[k] && pingSays(k, '') && pingSays(k, 'Rook') && /^#[0-9a-f]{6}$/.test(PINGS[k].color)), 'each has a picture, a line for the chat and a colour' /* (2.66.0) the word went from under the sign to the chat */);
ok(FRIEND_CMDS.has('ping'), 'a joiner may ping');
{
  const w = make(3), p = w.heroes[0].player;
  say(w, { kind: 'danger', x: p.x + 3, z: p.z });
  const P = pings(w);
  ok(P.length === 3 && [0, 1, 2].every((i) => P.some((e) => e.hero === i && e.from === 0)), 'everyone in a party\'s copy sees it');
  ok(!isPublic(P[0]) && eventFor(P[0], P[0].hero) && !eventFor(P[0], 9), 'each is sent to one hero alone');
  w.events = [];
  w.shared = true;
  w.heroes[0].band = 7; w.heroes[1].band = 7; w.heroes[2].band = 8;
  say(w, { kind: 'look', x: p.x, z: p.z });
  ok(pings(w).map((e) => e.hero).sort().join() === '0,1', 'on a shared road only your party does');
  w.events = [];
  say(w, { kind: 'what', h: 2, x: 0, z: 0 });
  ok(!pings(w).length, 'and a stranger there cannot be pinged');
  say(w, { kind: 'what', h: 1, x: 0, z: 0 });
  ok(pings(w).length === 2 && pings(w)[0].h === 1, 'a friend can: it is on them');
}
{
  const w = make(2), p = w.heroes[0].player;
  for (const bad of [{ kind: 'constructor', x: 0, z: 0 }, { kind: 'toString', x: 0, z: 0 }, { x: 0, z: 0 }, { kind: 'look' }, { kind: 'look', x: 1e7, z: 0 }, { kind: 'what', h: 44, x: p.x, z: p.z }]) say(w, bad);
  ok(!pings(w).length, 'nothing broken goes out');
  for (let i = 0; i < 20; i++) say(w, { kind: 'look', x: p.x, z: p.z });
  ok(pings(w).length === PING.most * 2, `a burst is ${PING.most} (${pings(w).length / 2})`);
  ok(w.events.some((e) => e.type === 'pingWait' && e.hero === 0) && !w.events.some((e) => e.type === 'pingWait' && e.hero === 1), 'and the one sending is told to wait');
  w.events = [];
  run(w, PING.back + 0.1);
  say(w, { kind: 'look', x: p.x, z: p.z }); say(w, { kind: 'look', x: p.x, z: p.z });
  ok(pings(w).length === 2, 'then one comes back');
  ok(!JSON.stringify(w.toSave()).includes('pingN'), 'none of it is on the save');
  p.dead = true; w.respawnT = 60; run(w, PING.back * 2); w.events = []; p.dead = true;
  w.command({ type: 'ping', kind: 'what', h: 1, x: 0, z: 0 }); w.runCommands();
  ok(pings(w).length === 2, 'the knocked out may ping');
}
{
  // the clutch: a boss falls with one of three still up
  const fell = (setup) => { const w = make(3); setup(w); w.events = []; w.clutchCheck({ def: { name: 'The Boss' } }); return w; };
  const down = (w, ...who) => { for (const i of who) w.heroes[i].player.dead = true; w.loneWatch(); };
  ok(!fell(() => {}).events.some((e) => e.type === 'clutch'), 'no clutch with everyone up');
  ok(!fell((w) => { down(w, 1); w.time += 30; }).events.some((e) => e.type === 'clutch'), 'nor with two of three');
  ok(!fell((w) => { down(w, 1, 2); w.time += PING.alone / 2; }).events.some((e) => e.type === 'clutch'), 'nor alone for only a blink');
  const w = fell((w) => { down(w, 1, 2); w.time += 12; }), C = w.events.filter((e) => e.type === 'clutch');
  ok(C.length === 1 && C[0].pid === 0 && isPublic(C[0]), 'the last one up for twelve seconds: a clutch, told to all');
  w.use(w.heroes[1]);
  let n = 0;
  for (let i = 0; i < 40; i++) { w.time += 0.4; if (w.sendPing({ kind: 'what', h: 0 })) n++; }
  ok(n > 20 && n < 40, `for a while after it, pings come freely (${n} in 16 s)`);
  ok(!fell((w) => { down(w, 1, 2); w.time += 5; w.heroes[1].player.dead = false; w.loneWatch(); w.heroes[1].player.dead = true; w.loneWatch(); w.time += 1; }).events.some((e) => e.type === 'clutch'), 'a friend who got up in between starts the count again');
  ok(!fell((w) => { w.heroes.length = 1; w.loneWatch(); w.time += 60; }).events.some((e) => e.type === 'clutch'), 'and alone in the room is no clutch');
}
{
  // on the server: three in Haven, two of them a party
  const inbox = new Map(), sw = new ServerWorld({ send: (c, m) => inbox.get(c).push(JSON.parse(JSON.stringify(m))), passcode: 'stun', name: 'T', seed: 7 });
  const join = (c, cls) => { inbox.set(c, []); sw.message(c, { t: 'hello', v: NET_VERSION, pass: 'stun', name: c, cls, save: { v: 2, level: 60, cls }, gold: 1 }); return inbox.get(c).find((m) => m.t === 'welcome').pid; };
  const run2 = (n) => { for (let i = 0; i < n; i++) sw.tick(); };
  const A = join('ana', 'warrior'), B = join('bo', 'archer'); join('cy', 'mage');
  const cmd = (c, o) => sw.message(c, { t: 'cmd', cmd: o });
  run2(5); cmd('ana', { type: 'partyInvite', pid: B }); run2(5); cmd('bo', { type: 'partyAccept', pid: A }); run2(5);
  cmd('bo', { type: 'ping', kind: 'what', h: A, x: 0, z: 0, pid: A }); run2(12);
  const got = (c) => inbox.get(c).filter((m) => m.t === 'snap').flatMap((m) => m.ev || []).filter((e) => e.type === 'ping');
  ok(got('ana').length === 1 && got('ana')[0].from === B && got('ana')[0].h === A, 'on the server a party member gets it, from the one who sent it');
  ok(got('bo').length === 1 && !got('cy').length, 'so does the sender; a stranger in the same town does not');
}
{
  // (2.66.0) Burst now: one count for everyone, and none over another
  const w = make(3), p = w.heroes[0].player, at = { kind: 'burst', x: p.x, z: p.z };
  say(w, at);
  ok(pings(w).length === 3 && pings(w).every((e) => e.count === PING.count), 'a burst counts for everyone there');
  w.events = []; run(w, 1); w.command({ type: 'ping', pid: 1, ...at }); w.runCommands();
  ok(pings(w).length === 3 && pings(w).every((e) => !e.count), 'a second one in the middle of it is a sign alone');
  w.events = []; run(w, PING.again); say(w, at);
  ok(pings(w).some((e) => e.count === PING.count), 'and after it another may start');
  // a skill said to the party
  w.events = []; p.cd.q = 0; say(w, { slot: 'q' });
  const S = () => w.events.filter((e) => e.type === 'pingSkill');
  ok(S().length === 3 && S()[0].left === 0 && S()[0].name === w.kit.q.name && !pings(w).length, 'a skill is told to everyone: ready');
  w.events = []; p.cd.q = 7.4; say(w, { slot: 'q' });
  ok(S()[0].left === 7 || S()[0].left === 8, 'or how long it has left');
  w.events = []; for (const slot of ['constructor', '__proto__', 'nope', 42, {}]) say(w, { slot });
  ok(!S().length, 'and nothing that is not a skill');
}
console.log(`pings: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
