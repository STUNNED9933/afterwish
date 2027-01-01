// (2.121.0) A battle beside the locals, with a friend: whoever in your party is here and of its level goes with you, it is harder for two, both get their lives and the quest, and each goes home when they like.
import './helpers/legacy-skills.mjs';
import './helpers/waygate.mjs';
import { ServerWorld } from '../src/net/shards.js';
import { NET_VERSION } from '../src/net/sync.js';
import { geared } from './balance.mjs';
import { BATTLES, BATTLE } from '../src/sim/battles.js';
let pass = 0, bad = 0; const ok = (c, n, x = '') => { if (c) pass++; else { bad++; console.log('FAIL ' + n + (x !== '' ? '  ' + x : '')); } };
const inbox = new Map(), sw = new ServerWorld({ send: (c, m) => inbox.get(c).push(JSON.parse(JSON.stringify(m))), close: () => {}, passcode: 'stun', name: 'T', seed: 7 }), run = (n) => { for (let i = 0; i < n; i++) sw.tick(); };
const join = (name, cls, level) => { const c = { name }; inbox.set(c, []); sw.connect ? sw.connect(c) : 0; sw.message(c, { t: 'hello', v: NET_VERSION, pass: 'stun', name, cls, save: geared(cls, level, 2), gold: 100, tickets: 3 }); run(2); const w = inbox.get(c).find((m) => m.t === 'welcome'); return { c, pid: w && w.pid }; };
const A = join('Ada', 'warrior', 10), B = join('Bo', 'mage', 9), C = join('Cy', 'rogue', 4); ok(A.pid && B.pid && C.pid, 'three are here');
const cmd = (X, c) => sw.message(X.c, { t: 'cmd', cmd: c }), copy = (X) => sw.players.get(X.pid).copy, hero = (X) => copy(X).world.heroByPid(X.pid).player;
for (const X of [B, C]) { cmd(A, { type: 'partyInvite', pid: X.pid }); run(2); cmd(X, { type: 'partyAccept', pid: A.pid }); run(2); } ok(copy(A) === copy(B) && copy(A) === copy(C), 'in one town');
for (const X of [A, B]) hero(X).quests.duskbell = { s: 'active', n: 0 }; delete hero(B).quests.duskbell;
cmd(A, { type: 'battle', do: 'enter', id: 'dusk' }); run(3); const w = copy(A).world, D = w.delve;
ok(D && D.battle === 'dusk' && copy(B) === copy(A) && copy(C) !== copy(A), 'two go in; the one below its level stays in the town'); ok(D.team === 2 && hero(A).bossLives === BATTLE.lives && hero(B).bossLives === BATTLE.lives && Math.hypot(hero(A).x - hero(B).x, hero(A).z - hero(B).z) > 1, 'side by side, with three lives each', `${D.team} ${hero(B).bossLives}`);
cmd(A, { type: 'battle', do: 'ready' }); run(2); ok(D.state === 'hold', 'it waits for both screens'); cmd(B, { type: 'battle', do: 'ready' }); run(3); ok(w.delve.state === 'watch', 'and then begins', w.delve.state);
const x0 = hero(B).x; cmd(B, { type: 'move', x: 9, z: 9 }); run(40); ok(Math.abs(hero(B).x - x0) < 0.4, 'both only watch'); cmd(B, { type: 'battle', do: 'skip' }); run(2); ok(w.delve.state === 'fight', 'either may skip it');
ok(inbox.get(B.c).some((m) => JSON.stringify(m).includes('"battle":"dusk"')), 'the friend is shown the battle');
// one out of lives with the other standing: up again. Both out: lost, and tried again on the spot
const spend = (X) => { const h = w.heroByPid(X.pid); w.as(h, (p) => { p.bossLives = 1; p.dead = true; w.bossDown(p); }); }; spend(A); ok(w.delve.state === 'fight' && hero(A).bossRevive, 'one is spent: the other fights on, and they get up again'); spend(B); ok(w.delve.state === 'done' && !w.delve.won, 'both are spent: lost'); run(4); ok(!hero(A).dead && !hero(B).dead, 'and on their feet for the card');
 cmd(B, { type: 'battle', do: 'again' }); run(3); ok(copy(A) === copy(B) && copy(A).world.delve.state === 'fight' && hero(A).bossLives === BATTLE.lives && copy(A).world.delve.team === 2, 'again, both of them', `${copy(A).world.delve && copy(A).world.delve.state} ${hero(A).bossLives}`);
copy(A).world.battleEnd(true); run(3); ok(hero(A).quests.duskbell.s === 'ready' && !hero(B).quests.duskbell, 'won: the one who was asked has it done, and the friend has nothing taken or given that was not theirs');
cmd(A, { type: 'battle', do: 'gather' }); cmd(B, { type: 'battle', do: 'gather' }); run(2); ok(Math.hypot(hero(A).x - hero(B).x, hero(A).z - hero(B).z) > 0.9, 'gathered, not one in the other');
cmd(B, { type: 'battle', do: 'leave' }); run(3); ok(copy(B) !== copy(A) && copy(B).world.map.id === 'town', 'the friend goes home'); ok(copy(A).world.delve && copy(A).world.delve.won, 'the other is still there'); cmd(A, { type: 'battle', do: 'leave' }); run(3); ok(copy(A).world.map.id === 'town', 'and goes when they like');
// alone it is as it was
{ const S = join('Di', 'archer', 9); hero(S).quests.duskbell = { s: 'active', n: 0 }; cmd(S, { type: 'battle', do: 'enter', id: 'dusk' }); run(3); ok(copy(S).world.delve && copy(S).world.delve.team === 1 && D.hp1 / copy(S).world.delve.hp1 > 1.5, 'harder for two than for one', (D.hp1 / copy(S).world.delve.hp1).toFixed(2)); }
console.log(`battleparty: ${pass} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
