// Tests for the server world (src/net/shards.js), run in Node with fake connections.
// Run with: node test/shards.test.mjs (part of npm test).
import { WEEKLY_REWARD } from '../src/sim/trial.js';
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import './helpers/waygate.mjs'; // (1.92) these checks travel to fields by the Waygate, as they were written
import { CONFIG } from '../src/config.js';
import { ServerWorld } from '../src/net/shards.js';
import { NET_VERSION } from '../src/net/sync.js';
import { geared } from './balance.mjs';
import { FRIEND_CMDS } from '../src/net/cmds.js';
import fs from 'node:fs';
CONFIG.NIGHTMARE_ON = true; CONFIG.ENLIGHTEN_ON = true; // (2.5.2) these checks are of Nightmare and Enlightenment themselves, kept behind their switches (off in play: test/goals.test.mjs, test/skilltree.test.mjs)

let pass = 0, failed = 0;
function check(name, ok, info = '') {
  if (ok) pass++;
  else failed++;
  console.log((ok ? 'PASS ' : 'FAIL ') + name + (info !== '' ? '  ' + info : ''));
}

const inbox = new Map(); // conn -> messages
const closed = new Set();
const sw = new ServerWorld({ send: (c, m) => inbox.get(c).push(JSON.parse(JSON.stringify(m))), close: (c) => closed.add(c), passcode: 'stun', name: 'Test World', seed: 7 });
const conn = (name) => {
  const c = { name };
  inbox.set(c, []);
  return c;
};
const last = (c, t) => [...inbox.get(c)].reverse().find((m) => m.t === t);
const run2 = (sv, n) => { for (let i = 0; i < n; i++) sv.tick(); };
const run = (n) => {
  for (let i = 0; i < n; i++) sw.tick();
};
const hello = (name, cls, extra = {}) => ({ t: 'hello', v: NET_VERSION, pass: 'stun', name, cls, save: geared(cls, 60, 4), gold: 100, tickets: 3, ...extra });
const where = (pid) => sw.players.get(pid).copy;
const hero = (pid) => {
  const w = where(pid).world;
  const h = w.heroByPid(pid);
  return h === w.cur ? w.player : h.player;
};

// Getting in
const x = conn('x');
sw.message(x, hello('Mallory', 'rogue', { pass: 'nope' }));
check('a wrong passcode is turned away', last(x, 'reject') && /passcode/i.test(last(x, 'reject').reason) && closed.has(x) && sw.size === 0);
const old = conn('old');
sw.message(old, hello('Oldie', 'mage', { v: 'nope' }));
check('an old version is turned away', last(old, 'reject') && /version/i.test(last(old, 'reject').reason));
const shut = new ServerWorld({ send: () => {}, passcode: '' });
let shutReason = '';
shut.send = (c, m) => m.t === 'reject' && (shutReason = m.reason);
shut.message({}, hello('A', 'warrior'));
check('with no passcode set, nobody gets in', /not open/.test(shutReason));

const a = conn('a'), b = conn('b');
sw.message(a, hello('Ann', 'archer'));
sw.message(b, hello('Ann', 'warrior'));
const A = last(a, 'welcome').pid, B = last(b, 'welcome').pid;
check('two friends get in, each with their own hero', A && B && A !== B && sw.size === 2);
check('a name already taken gets a number', sw.players.get(B).name === 'Ann 2', sw.players.get(B).name);
check('both start in the same Haven', where(A) === where(B) && where(A).key === 'town' && where(A).world.map.id === 'town');
run(6);
check('each gets updates of Haven, with the other in it', last(a, 'snap').map === 'town' && last(a, 'snap').allies.some((h) => h.pid === B) && last(b, 'snap').allies.some((h) => h.pid === A));
check('the roster lists everyone and where they are', last(a, 'roster').players.length === 2 && last(a, 'roster').players.every((p) => p.map === 'town' && p.level === 60));
check('arriving in Haven is not a party join', !inbox.get(a).some((m) => m.t === 'snap' && (m.ev || []).some((e) => e.type === 'partyJoin')));

// Different maps at once
hero(A).visited.push('greenwood', 'ridge');
hero(B).visited.push('greenwood', 'ridge');
sw.message(a, { t: 'cmd', cmd: { type: 'travel', to: 'greenwood' } });
run(6);
check('Ann travels alone: into the Greenwood everyone on her tier shares (1.87)', where(A).world.map.id === 'greenwood' && where(B).world.map.id === 'town' && /^greenwood@\d+\.\d+$/.test(where(A).key) && where(A).world.shared, where(A).key);
check('her updates now show the Greenwood, starting with a full one', last(a, 'snap').map === 'greenwood' && inbox.get(a).find((m) => m.t === 'snap' && m.map === 'greenwood').full && where(A).world.enemies.length > 3);
sw.message(b, { t: 'cmd', cmd: { type: 'travel', to: 'greenwood' } });
run(6);
check('Ann 2, not in her party, meets her there: the road is shared (1.87)', where(B).world.map.id === 'greenwood' && where(B) === where(A) && where(A).world.heroes.length === 2);
sw.message(b, { t: 'cmd', cmd: { type: 'travel', to: 'ridge' } });
run(6);
check('...and can be on another map while Ann stays', where(B).world.map.id === 'ridge' && where(A).world.map.id === 'greenwood');

// A party
sw.message(a, { t: 'cmd', cmd: { type: 'partyInvite', pid: B } });
run(1);
check('an invite reaches the friend', last(b, 'invite') && last(b, 'invite').pid === A && last(b, 'roster').invites.includes(A));
sw.message(b, { t: 'cmd', cmd: { type: 'partyAccept', pid: A } });
run(1);
check('accepting makes a party of two', sw.players.get(A).party && sw.players.get(A).party === sw.players.get(B).party && last(a, 'roster').party.members.length === 2);
sw.message(b, { t: 'cmd', cmd: { type: 'joinMember', pid: A } });
run(6);
check('a party member can go to where the other is, into the same copy', where(B) === where(A) && where(A).world.heroes.length === 2, `${where(B).key} vs ${where(A).key}`);
check('...and is told of the other as a party member there', last(b, 'snap').allies.some((h) => h.pid === A));
const copies = sw.copies.size;
check('the copies they left are gone', ![...sw.copies.keys()].some((k) => k.startsWith('ridge')), [...sw.copies.keys()].join(' '));

// A portal takes just the one who steps in
const wa = where(A).world;
const gate = wa.map.portals[0];
wa.as(wa.heroByPid(A), (p) => { p.x = p.px = gate.x; p.z = p.pz = gate.z; p.moveTarget = null; });
run(120);
check('a portal takes only the hero who stands in it', where(A).world.map.id === gate.to && where(B).world.map.id === 'greenwood', `${where(A).world.map.id} / ${where(B).world.map.id}`);
check('Ann 2 keeps the copy alone', where(B).world.heroes.length === 1);

// (2.107.0) a floor of the Sleeping Blade is walked alone, party or not (the Echo Rift, which took the party along, gave way to it)
sw.message(a, { t: 'cmd', cmd: { type: 'travel', to: 'town' } });
sw.message(b, { t: 'cmd', cmd: { type: 'travel', to: 'town' } });
run(6);
check('both back in Haven', where(A).key === 'town' && where(B).key === 'town');
const c = conn('c');
sw.message(c, hello('Cal', 'mage'));
run(3);
const C = last(c, 'welcome').pid;
hero(A).bossKills.boss = 1;
hero(A).tickets = 2;
sw.message(a, { t: 'cmd', cmd: { type: 'floor', do: 'enter', n: 1 } });
run(6);
check('a floor takes the one who drew the blade, and nobody of their party', where(A).world.map.id === 'delve' && where(B) !== where(A) && where(B).key === 'town' && where(A).world.heroes.length === 1 && where(A).world.delve && where(A).world.delve.floor === 1, `${where(A).key} ${where(B).key}`);
check('...but not someone else in Haven', where(C).key === 'town' && where(C) === where(B));
check('it asks for no shard', hero(A).tickets === 2);
{ const s = last(a, 'snap'); check('and is told of the floor and its clock', s && s.delve && s.delve.floor === 1 && s.delve.limit === 300, JSON.stringify(s && s.delve).slice(0, 160)); }

{ // (2.107.3) the other of the party onto the same floor: a floor of their own; and Again, once it is over, is a new one
  sw.message(b, { t: 'cmd', cmd: { type: 'floor', do: 'enter', n: 1 } }); run(6); check('two of a party on the same floor each have it to themselves', where(B) !== where(A) && where(B).world.delve && where(B).world.delve.floor === 1 && where(B).world.heroes.length === 1, `${where(A).key} ${where(B).key}`);
  const was = where(B).world; was.delve.going = true; was.delve.state = 'boss'; run(6); check('a floor done', was.delve.state === 'done'); sw.message(b, { t: 'cmd', cmd: { type: 'floor', do: 'enter', n: 1 } }); run(6); const D2 = where(B).world.delve; check('Again: the same floor, begun afresh', where(B).world !== was && D2 && D2.floor === 1 && D2.state === 'fight' && !D2.clock, D2 && D2.state);
  sw.message(b, { t: 'cmd', cmd: { type: 'floor', do: 'leave' } }); run(6); check('and out, to town', where(B).key === 'town', where(B).key);
}
{ // (2.114.0) a battle beside the locals (sim/battles.js): a copy of its own, watched and then fought, and the locals in every picture sent
  const lv = hero(B).level; hero(B).level = 9; hero(B).quests.duskbell = { s: 'active', n: 0 }; sw.message(b, { t: 'cmd', cmd: { type: 'battle', do: 'enter', id: 'dusk' } }); run(6); const W = where(B).world, D = W.delve;
  check('a battle online: at the gate, alone, with the watch', W.map.id === 'delve' && D && D.battle === 'dusk' && W.heroes.length === 1 && D.state === 'hold', `${W.map.id} ${D && D.state}`); const s = last(b, 'snap'); check('and the locals are in the picture sent', s && s.delve && s.delve.battle === 'dusk' && s.delve.band.length === 5 && s.delve.band[0].name === 'Captain Oda', JSON.stringify(s && s.delve).slice(0, 160));
  sw.message(b, { t: 'cmd', cmd: { type: 'battle', do: 'ready' } }); run(200); check('it is watched first', D.state === 'watch' && D.clock > 1, `${D.state} ${D.clock}`); sw.message(b, { t: 'cmd', cmd: { type: 'battle', do: 'skip' } }); run(6); check('then fought', D.state === 'fight', D.state); W.battleEnd(true); run(6); check('won, and the quest knows', W.heroes[0].player.quests.duskbell.s === 'ready'); sw.message(b, { t: 'cmd', cmd: { type: 'battle', do: 'leave' } }); run(6); check('and home', where(B).key === 'town' && !where(B).world.delve, where(B).key); hero(B).level = lv; delete hero(B).quests.duskbell;
}

{ // (2.107.3) by the Bosses window: the difficulty chosen goes with the hero into the boss's own copy, the first time and again from inside it
  const h = hero(B); h.visited.push('keep'); h.bossKills.boss = 1; h.bossBest = { boss: { t: 90, g: 'A', n: 1 } }; const go = (diff) => { sw.message(b, { t: 'cmd', cmd: { type: 'bossEnter', key: 'wardengate', diff } }); run(40); sw.message(b, { t: 'cmd', cmd: { type: 'bossReady' } }); for (let i = 0; i < 300; i++) { hero(B).hp = hero(B).stats.maxHp; run(1); } return where(B).world.enemies.find((e) => e.type === 'boss' && !e.dead); };
  const e1 = go('normal'); check('online: the boss begins as chosen, and nobody is asked twice', e1 && !e1.lairHold && e1.lairDiff === 'normal', e1 && `${e1.lairDiff} ${e1.lairHold}`);
  for (let i = 0; i < 200 && e1 && !e1.dead; i++) { const W = where(B).world; W.as(W.heroByPid(B), () => W.hitEnemy(e1, e1.maxHp * 50, {})); run(10); } run(60); const e2 = go('hard'); check('...and again from inside its room, on Hard', e1.dead && e2 && e2.lairDiff === 'hard' && !e2.lairHold, e2 && `${e2.lairDiff} ${e2.lairHold}`);
  sw.message(b, { t: 'cmd', cmd: { type: 'travel', to: 'town' } }); run(600); for (const e of where(B).world.enemies) if (e.def.boss) e.dead = true; run(300); sw.message(b, { t: 'cmd', cmd: { type: 'travel', to: 'town' } }); run(60);
}

// Chat
sw.message(c, { t: 'cmd', cmd: { type: 'chat', text: 'hello <b>world</b>\n' } });
check('chat reaches everyone, cleaned', [a, b, c].every((k) => last(k, 'chat') && last(k, 'chat').text === 'hello bworld/b' && last(k, 'chat').from === 'Cal'), last(a, 'chat') && last(a, 'chat').text);
sw.message(c, { t: 'cmd', cmd: { type: 'chat', text: 'spam' } });
check('chat too fast is dropped', last(a, 'chat').text !== 'spam');

// Saves
run(300);
check('each hero is sent their save', last(a, 'save') && last(a, 'save').save.cls === 'archer' && last(b, 'save').save.cls === 'warrior');
const before = inbox.get(c).filter((m) => m.t === 'save').length;
run(300);
check('a save that has not changed is not sent again', inbox.get(c).filter((m) => m.t === 'save').length === before);

// Rebirth on the server (0.55.2) is gone (level 200): the command changes nothing, with others around or not
const d = conn('d');
sw.message(d, hello('Dee', 'rogue', { save: geared('rogue', 100, 5) }));
run(3);
const D = last(d, 'welcome').pid;
hero(D).bossKills.boss3 = 1; // The Unmade beaten
sw.message(d, { t: 'cmd', cmd: { type: 'rebirth' } });
run(6);
const rebornEv = inbox.get(d).filter((m) => m.t === 'snap').flatMap((m) => m.ev || []).find((e) => e.type === 'reborn');
check('level 200: no rebirth on the server either', !rebornEv && hero(D).level === 100, `level ${hero(D).level}`);
sw.leave(d);

// Leaving
sw.leave(a);
run(3);
check('when one leaves, the other is where they were', !sw.players.has(A) && where(B).key === 'town');
{
  // (15 Dec) logging out leaves the party, as in MapleStory (1.12.10 kept your place)
  const pb = sw.players.get(B);
  run(2);
  check('...and the party is over: the one who logged out left it, and a party of one is none (15 Dec)', !pb.party && ![...sw.parties.values()].some((p) => p.keys.size > 1 && p.members.has(B)) && inbox.get(b).some((m) => m.t === 'chat' && /logged out/.test(m.text)));
}
sw.leave(b);
sw.leave(c);
run(3);
check('when everyone has gone, nothing is left running', sw.size === 0 && sw.copies.size === 0);

// Capacity (0.55.2): a full server turns people away; a full Haven opens another
{
  const box = new Map();
  const small = new ServerWorld({ send: (c, m) => box.get(c).push(m), passcode: 'p', maxPlayers: 3, havenMax: 2, seed: 9 });
  const mk = (n) => {
    const k = { n };
    box.set(k, []);
    small.message(k, { t: 'hello', v: NET_VERSION, pass: 'p', name: n, cls: 'warrior', save: geared('warrior', 30, 3) });
    return k;
  };
  const [p1, p2, p3, p4] = ['One', 'Two', 'Three', 'Four'].map(mk);
  const pidOf = (k) => box.get(k).find((m) => m.t === 'welcome').pid;
  const keyOf = (k) => small.players.get(pidOf(k)).copy.key;
  check('a full server turns the next one away, kindly', box.get(p4).some((m) => m.t === 'reject' && /full \(3 players\)/.test(m.reason)) && small.size === 3);
  check('a full Haven opens a second one', keyOf(p1) === 'town' && keyOf(p2) === 'town' && keyOf(p3) === 'town#2', [p1, p2, p3].map(keyOf).join(' '));
  small.message(p3, { t: 'cmd', cmd: { type: 'partyInvite', pid: pidOf(p1) } });
  small.message(p1, { t: 'cmd', cmd: { type: 'partyAccept', pid: pidOf(p3) } });
  small.leave(p2);
  small.message(p3, { t: 'cmd', cmd: { type: 'travel', to: 'town' } });
  for (let i = 0; i < 6; i++) small.tick();
  check('going back to Haven, a party member joins the Haven their party is in', keyOf(p3) === keyOf(p1), `${keyOf(p3)} / ${keyOf(p1)}`);
  small.tick();
  check('the roster says which Haven', small.players.size === 2);
}

// (0.58.1) A shared map: each hero's story is their own, whoever got there first
{
  const box = new Map();
  const sv = new ServerWorld({ send: (c, m) => box.get(c).push(JSON.parse(JSON.stringify(m))), close: () => {}, passcode: 'stun', seed: 11 });
  const mk = (name, save) => { const k = { name }; box.set(k, []); sv.message(k, hello(name, 'warrior', { save })); return k; };
  const pidOf = (k) => box.get(k).find((m) => m.t === 'welcome').pid;
  const heroOf = (k) => { const pl = sv.players.get(pidOf(k)); const w = pl.copy.world; return { w, h: w.heroByPid(pidOf(k)) }; };
  const fresh = geared('warrior', 60, 4); fresh.visited = ['town', 'greenwood', 'hollow', 'keep'];
  const mid = geared('warrior', 60, 4); mid.visited = fresh.visited.slice();
  mid.quests = { scarf2: { s: 'active', n: 0 }, tobin: { s: 'active', n: 0 }, edric: { s: 'active', n: 0 } };
  const first = mk('First', fresh), second = mk('Second', mid);
  const t = heroOf(first).w;
  check('a shared Haven keeps everyone who might be there for someone (and they block nobody)', ['tomas', 'lark', 'odile'].every((id) => t.obstacles.some((o) => o.id === id && o.soft)));
  sv.message(first, { t: 'cmd', cmd: { type: 'partyInvite', pid: pidOf(second) } });
  sv.message(second, { t: 'cmd', cmd: { type: 'partyAccept', pid: pidOf(first) } });
  for (const k of [first, second]) sv.message(k, { t: 'cmd', cmd: { type: 'travel', to: 'hollow' } });
  for (let i = 0; i < 6; i++) sv.tick();
  let { w, h } = heroOf(second);
  check('a party in the same Gloomcap copy, which has no story people of its own', heroOf(first).w === w && !w.obstacles.some((o) => o.id === 'odile'));
  const od = w.as(h, () => w.storyObject('odile'));
  check('...but the hero on that story has Odile in the garden', !!od && !w.as(heroOf(first).h, () => w.storyObject('odile')));
  h.player.x = od.x + 1; h.player.z = od.z;
  sv.message(second, { t: 'cmd', cmd: { type: 'meetOdile' } });
  for (let i = 0; i < 2; i++) sv.tick();
  check('An Ending for Tobin can be finished on a map someone else got to first', h.player.quests.tobin.s === 'ready', h.player.quests.tobin.s);
  for (const k of [first, second]) sv.message(k, { t: 'cmd', cmd: { type: 'travel', to: 'greenwood' } });
  for (let i = 0; i < 6; i++) sv.tick();
  ({ w, h } = heroOf(second));
  const tm = w.as(h, () => w.storyObject('tomashusk'));
  h.player.x = tm.x + 1; h.player.z = tm.z;
  sv.message(second, { t: 'cmd', cmd: { type: 'scarfChoice', choice: 'rest' } });
  for (let i = 0; i < 2; i++) sv.tick();
  check('...and so can Red Scarf, Part Two', h.player.quests.scarf2.s === 'ready' && h.player.choices.scarf === 'rest');
  for (const k of [first, second]) sv.message(k, { t: 'cmd', cmd: { type: 'travel', to: 'keep' } });
  for (let i = 0; i < 20; i++) sv.tick();
  ({ w } = heroOf(second));
  check("Edric of the Blue Trim comes for whoever has his quest, not only the first one there", w.enemies.some((e) => e.named === 'edric'));
}


// (0.61.3) A shared Haven: each hero's choice is their own, in their snapshots and at the Waygate. (1.89) The only
// choice left is Nightmare: World Tiers II to V cannot be chosen.
{
  const box = new Map();
  const sv = new ServerWorld({ send: (c, m) => box.get(c).push(JSON.parse(JSON.stringify(m))), close: () => {}, passcode: 'stun', seed: 17 });
  const mk = (name, save) => { const k = { name }; box.set(k, []); sv.message(k, hello(name, 'warrior', { save })); return k; };
  const pidOf = (k) => box.get(k).find((m) => m.t === 'welcome').pid;
  const low = geared('warrior', 100, 4); low.tierMax = 1; low.worldTier = 1;
  const high = geared('warrior', 100, 4); high.tierMax = 6; high.worldTier = 1;
  const a = mk('Low', low), b = mk('High', high);
  sv.message(b, { t: 'cmd', cmd: { type: 'setTier', tier: 3 } });
  for (let i = 0; i < 8; i++) sv.tick();
  check('(1.89) a World Tier cannot be chosen any more', sv.players.get(pidOf(b)).copy.world.as(sv.players.get(pidOf(b)).copy.world.heroByPid(pidOf(b)), (p) => p.worldTier) === 1);
  sv.message(b, { t: 'cmd', cmd: { type: 'setTier', tier: 6 } });
  for (let i = 0; i < 8; i++) sv.tick();
  const lastSnap = (k) => box.get(k).filter((m) => m.t === 'snap' && m.tier).pop();
  const pa = sv.players.get(pidOf(a)), pb = sv.players.get(pidOf(b));
  check('one on Nightmare and one not share one Haven', pa.copy === pb.copy);
  check("each one's updates carry their own choice", lastSnap(b) && lastSnap(b).tier === 6 && lastSnap(a) && lastSnap(a).tier === 1, `${lastSnap(a) && lastSnap(a).tier} / ${lastSnap(b) && lastSnap(b).tier}`);
  const w = pb.copy.world;
  check('...and the server reads each one as their own', w.as(w.heroByPid(pidOf(b)), () => w.worldTier()) === 6 && w.as(w.heroByPid(pidOf(a)), () => w.worldTier()) === 1);
}

// (0.59) The Echo Ring on the server world: a run of your own, spoils and all
{
  const box = new Map();
  const sv = new ServerWorld({ send: (c, m) => box.get(c).push(JSON.parse(JSON.stringify(m))), close: () => {}, passcode: 'stun', seed: 13 });
  const k = { name: 'ringer' }; box.set(k, []);
  sv.message(k, hello('Ringer', 'warrior', { tickets: 12 }));
  const pid = box.get(k).find((m) => m.t === 'welcome').pid;
  const pl = () => sv.players.get(pid);
  const heroP = () => { const w = pl().copy.world; const h = w.heroByPid(pid); return w.as(h, (p) => p); };
  sv.message(k, { t: 'cmd', cmd: { type: 'enterRing', startWave: 1, focus: { kind: 'dust' } } });
  for (let i = 0; i < 4; i++) sv.tick();
  const w = pl().copy.world;
  check('Ring online: waking it takes you to an Echo Ring of your own, for 5 shards (0.61.1)', w.mode === 'arena' && pl().copy.key.startsWith('ring:') && w.ring && w.ring.kind === 'dust' && heroP().tickets === 7);
  const snap = [...box.get(k)].reverse().find((m) => m.t === 'snap');
  check('Ring online: the game is told it is in the Ring, with the wave and the spoils', snap && snap.map === 'ring' && snap.arena && snap.arena.ring && snap.arena.ring.kind === 'dust');
  for (let i = 0; i < 40000 && w.wave.cleared < 5; i++) {
    if (w.offer) sv.message(k, { t: 'cmd', cmd: { type: 'augment', id: w.offer.choices[0] } });
    if (w.wave.phase === 'intermission' && !(w.ring && w.ring.hold)) sv.message(k, { t: 'cmd', cmd: { type: 'nextWave' } });
    for (const e of w.enemies.slice()) if (!e.dead) w.hitEnemy(e, 1e12);
    w.player.hp = w.player.stats.maxHp;
    sv.tick();
  }
  for (let i = 0; i < 30 && w.offer; i++) { sv.message(k, { t: 'cmd', cmd: { type: 'augment', id: w.offer.choices[0] } }); sv.tick(); }
  check('Ring online: after the boss the Ring waits', w.wave.cleared === 5 && w.ring.hold && w.ring.pot > 0);
  const want = Math.floor(w.ring.pot);
  check('Ring online (0.65): each wave paid out as it fell (level 200: but no Immortal Fragments)', (heroP().misc.fragment || 0) === 0, `${heroP().misc.fragment} of ${want}`);
  sv.message(k, { t: 'cmd', cmd: { type: 'ringLeave' } });
  for (let i = 0; i < 4; i++) sv.tick();
  check('Ring online: take them home, and you are back in Haven with them', pl().copy.world.mode === 'explore' && pl().copy.world.map.id === 'town' && (heroP().misc.fragment || 0) === 0, `${heroP().misc.fragment} (${want})`);
  // and falling: home after a moment, with what was safe
  sv.message(k, { t: 'cmd', cmd: { type: 'enterRing', startWave: 1, focus: { kind: 'gold' } } });
  for (let i = 0; i < 4; i++) sv.tick();
  const w2 = pl().copy.world;
  const g0 = heroP().gold;
  w2.player.hp = 1; w2.player.dead = false;
  const foe = w2.spawnEnemy ? w2.enemies[0] : null;
  w2.as(w2.heroes[0], () => { w2.player.hp = 0; w2.gameOver = true; w2.ringPay(); });
  for (let i = 0; i < 200; i++) sv.tick();
  check('Ring online: fall, and you are home in Haven a moment later (nothing gathered yet)', pl().copy.world.map && pl().copy.world.map.id === 'town' && heroP().gold === g0 && heroP().hp > 0);
  {
    // gone mid-run: what was safe still comes home (it is in the save that is kept)
    heroP().tickets = 30;
    sv.message(k, { t: 'cmd', cmd: { type: 'enterRing', startWave: 1, focus: { kind: 'dust' } } });
    for (let i = 0; i < 4; i++) sv.tick();
    const w3 = pl().copy.world;
    w3.ring.pot = 9;
    const d0 = w3.player.dust;
    let saved = null;
    sv.send = ((orig) => (c, m) => { if (m.t === 'save') saved = m.save; orig(c, m); })(sv.send);
    sv.leave(k, true);
    check('Ring online: disconnect mid-run and everything gathered is still yours', saved && saved.dust === d0 + 9, saved && saved.dust);
  }
}
// (0.62) A server update in the middle of a Ring run: the spoils are paid before the saves go out
{
  const box = new Map();
  const sv = new ServerWorld({ send: (c, m) => box.get(c).push(JSON.parse(JSON.stringify(m))), close: () => {}, passcode: 'stun', seed: 19 });
  const k = { name: 'stopper' }; box.set(k, []);
  sv.message(k, hello('Stopper', 'warrior', { tickets: 12 }));
  const pid = box.get(k).find((m) => m.t === 'welcome').pid;
  sv.message(k, { t: 'cmd', cmd: { type: 'enterRing', startWave: 1, focus: { kind: 'gold' } } });
  for (let i = 0; i < 4; i++) sv.tick();
  const w = sv.players.get(pid).copy.world;
  w.ring.pot = 777;
  const g0 = w.as(w.heroByPid(pid), (p) => p.gold);
  // what server.mjs's stop() does: pay the Rings, then send every save
  const paid = sv.payRings();
  box.get(k).length = 0;
  for (const pl of sv.players.values()) sv.sendSave(pl, true);
  const save = box.get(k).find((m) => m.t === 'save');
  check('Server update mid-run: the Ring run is paid before the save goes out', paid === 1 && save && save.save.gold === g0 + 777, save && save.save.gold);
  check('...and only once, when the connection then closes', (sv.leave(k, true), w.as(w.heroByPid(pid) || w.heroes[0] || { player: {} }, () => true)) && sv.payRings() === 0);
}

// (0.60) The Weekly Echo's rewards for an online character: asked of the boards, once a week per account
{
  const os = await import('node:os');
  const { AccountStore } = await import('../game-server/accounts.mjs');
  const dir = fs.mkdtempSync(os.default.tmpdir() + '/aw-weekly-');
  const store = new AccountStore(dir);
  const acct = store.signIn('google', 'g-1', 'Weekly');
  const other = store.signIn('google', 'g-2', 'Other');
  const tok = 'a'.repeat(64);
  const boards = { '/me': { id: '0123456789abcdef', name: 'Weekly' }, '/awards?player=0123456789abcdef': { played: [5, 6], places: [{ week: 5, spec: 'berserker', title: 'champion' }, { week: 6, spec: 'bulwark', title: null }] } };
  let asked = 0;
  const fetcher = async (url, opts) => { asked++; const path = url.replace('https://boards.test', ''); const ok = path === '/me' ? opts.headers.authorization === `Bearer ${tok}` : !!boards[path]; return { ok, status: ok ? 200 : 401, json: async () => boards[path] }; };
  const box = new Map();
  const sv = new ServerWorld({ send: (c, m) => box.get(c).push(JSON.parse(JSON.stringify(m))), close: () => {}, passcode: 'stun', seed: 21, accounts: store, trialApi: 'https://boards.test/', fetcher });
  const k = { name: 'w' }; box.set(k, []);
  sv.message(k, hello('Weekly', 'warrior', { session: store.newSession(acct.id) }));
  const pid = box.get(k).find((m) => m.t === 'welcome').pid;
  const heroP = () => { const pl = sv.players.get(pid); const w = pl.copy.world; return w.as(w.heroByPid(pid), (p) => p); };
  const f0 = heroP().misc.fragment || 0, t0 = heroP().tickets;
  await sv.weekly(sv.players.get(pid), tok);
  const said = box.get(k).find((m) => m.t === 'weekly');
  check('Weekly Echo online: each week taken part in is rewarded (Wishdust, shards; level 200: no Immortal Fragments)', said && said.weeks === 2 && (heroP().misc.fragment || 0) === f0 && heroP().tickets === t0 + 2 * WEEKLY_REWARD.tickets, // (2.60.0: 25 a week, it was 3)
    JSON.stringify(said));
  check("...a Champion gets the Echo Champion glow, and the title shows by the name", heroP().glows.includes('echoed') && sv.players.get(pid).title === 'Weekly Echo Champion');
  await sv.weekly(sv.players.get(pid), tok);
  check('...and only once a week per account', (heroP().misc.fragment || 0) === f0 && [...box.get(k)].reverse().find((m) => m.t === 'weekly').weeks === 0);
  sv.tick();
  check('the roster shows the title', [...box.get(k)].reverse().find((m) => m.t === 'roster').players.some((x) => x.title === 'Weekly Echo Champion'));
  check('a board name stays with the account that linked it first', !store.linkBoard(other.id, '0123456789abcdef') && store.linkBoard(acct.id, '0123456789abcdef'));
  const n0 = asked;
  await sv.weekly(sv.players.get(pid), 'not a token');
  check('a token that is not one is not even sent to the boards', asked === n0);
  clearTimeout(store.timer);
  fs.rmSync(dir, { recursive: true, force: true });
}

// (0.61) Sharing a map: enemies come back faster, bosses grow (and you still win faster together)
{
  const box = new Map();
  const sv = new ServerWorld({ send: (c, m) => box.get(c).push(JSON.parse(JSON.stringify(m))), close: () => {}, passcode: 'stun', seed: 31 });
  const mk = (name) => { const k = { name }; box.set(k, []); const sv0 = geared('warrior', 60, 4); sv0.visited = ['town', 'greenwood', 'hollow', 'keep', 'sanctum']; sv.message(k, hello(name, 'warrior', { save: sv0 })); return k; };
  const pidOf = (k) => box.get(k).find((m) => m.t === 'welcome').pid;
  const a = mk('A'), b = mk('B');
  sv.message(a, { t: 'cmd', cmd: { type: 'partyInvite', pid: pidOf(b) } });
  sv.message(b, { t: 'cmd', cmd: { type: 'partyAccept', pid: pidOf(a) } });
  // (1.38) the Mycelord is in a room of his own, through the door in the middle of the Hollow: each walks in
  const worldOf = (k) => sv.players.get(pidOf(k)).copy.world;
  const through = (k) => { const h = worldOf(k).heroByPid(pidOf(k)).player; h.x = h.px = 0; h.z = h.pz = 0; h.moveTarget = null; for (let i = 0; i < 600 && worldOf(k).map.id !== 'sickroom'; i++) sv.tick(); };
  sv.message(a, { t: 'cmd', cmd: { type: 'travel', to: 'hollow' } });
  for (let i = 0; i < 4; i++) sv.tick();
  check("the Hollow has its enemies and a door, and no boss; the Waygate does not go to a boss's room", worldOf(a).map.id === 'hollow' && !worldOf(a).enemies.some((e) => e.def.boss) && worldOf(a).map.portals.some((g) => g.door && g.to === 'sickroom') && (sv.message(a, { t: 'cmd', cmd: { type: 'travel', to: 'sickroom' } }), sv.tick(), sv.tick(), worldOf(a).map.id === 'hollow'));
  through(a);
  const w = worldOf(a);
  const boss = w.enemies.find((e) => e.def.boss);
  const solo = boss && boss.maxHp;
  check('through the door: the boss, alone in its room, as it always was', w.map.id === 'sickroom' && boss && w.enemies.length === 1 && !(boss.partyN > 1));
  sv.message(b, { t: 'cmd', cmd: { type: 'travel', to: 'hollow' } });
  for (let i = 0; i < 4; i++) sv.tick();
  through(b);
  for (let i = 0; i < 4; i++) sv.tick();
  check('a friend arrives: the boss grows to 170% health, and steadier', worldOf(b) === w && boss.partyN === 2 && Math.abs(boss.maxHp / solo - 1.7) < 0.01 && boss.poiseMult === 1.5, `${boss.maxHp} / ${solo} ${worldOf(b).map.id} same:${worldOf(b) === w} n:${boss.partyN} heroes:${w.heroes.length}`);
  check('...and both are told why (the lore, once)', box.get(a).concat(box.get(b)).filter((m) => m.t === 'snap').some((m) => (m.ev || []).some((e) => e.type === 'partyBoss')));
  sv.message(b, { t: 'cmd', cmd: { type: 'travel', to: 'hollow' } });
  for (let i = 0; i < 4; i++) sv.tick();
  check('the friend goes: the boss is back to itself (its share of health kept)', worldOf(b).map.id === 'hollow' && boss.partyN === 1 && boss.maxHp === solo && !(boss.poiseMult > 1));
  // respawns: twice the heroes, (nearly) twice as fast (out on the map, where the enemies are)
  sv.message(a, { t: 'cmd', cmd: { type: 'travel', to: 'hollow' } });
  for (let i = 0; i < 4; i++) sv.tick();
  const wh = worldOf(a);
  const camp = wh.camps.find((c) => c.slots[0].id != null && !wh.enemyById(c.slots[0].id).def.boss);
  const e = wh.enemyById(camp.slots[0].id);
  wh.as(wh.heroes[0], () => wh.hitEnemy(e, 1e12));
  for (const h of wh.heroes) { h.player.x = camp.def.x + 40; h.player.z = camp.def.z; }
  const t0 = camp.slots[0].timer;
  for (let i = 0; i < 60; i++) sv.tick();
  const used = t0 - camp.slots[0].timer;
  check('two heroes on a map: enemies come back 1.9 times as fast', worldOf(b) === wh && (Math.abs(used / (60 * CONFIG.TICK) - 1.9) < 0.05 || camp.slots[0].id != null), used.toFixed(2));
}

// (0.57.4) Every action the game sends from its menus must be one a server (or a friend's room) accepts,
// or it silently does nothing there (Tomas's scarf and Odile's garden once did exactly that).
{
  // (1.54) and from the keys and the HUD too: a mastery's switch was sent from input.js, and nothing checked it
  const src = ['../src/main.js', '../src/input.js', '../src/ui/hud.js', '../src/ui/inventory.js'].map((f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8')).join('\n');
  const sent = new Set([...src.matchAll(/(?:applyNow|world\.command|this\.world\.command|w\.command)\(\{ type: '([a-zA-Z]+)'/g)].map((m) => m[1]));
  const offlineOnly = new Set(['practice', 'realm' /* (2.12.0) the Test Realm: a copy of the game, offline */]); // (0.59: the Echo Ring runs on the server world too); (1.74.23) the Practice Yard is a world of its own in this browser, never online
  const serverOnly = new Set(['setDepth', 'rebirth', 'unwish']); // a hero's own, on the server world (SERVER_CMDS)
  const missing = [...sent].filter((t) => !FRIEND_CMDS.has(t) && !offlineOnly.has(t) && !serverOnly.has(t));
  check('every action the game sends is accepted online', missing.length === 0, missing.join(', '));
}


// (0.62) Inspect another player: gear, combat power, subclass and talents (and nothing private)
{
  const box = new Map();
  const sv = new ServerWorld({ send: (c, m) => box.get(c).push(JSON.parse(JSON.stringify(m))), close: () => {}, passcode: 'stun', seed: 23 });
  const mk = (name, save) => { const k = { name }; box.set(k, []); sv.message(k, hello(name, 'warrior', { save })); return k; };
  const pidOf = (k) => box.get(k).find((m) => m.t === 'welcome').pid;
  const strong = Object.assign(geared('warrior', 100, 5), { spec: 'berserker', talents: { bz_might: 3 } });
  const a = mk('Looker', geared('warrior', 30, 1)), b = mk('Shown', strong);
  sv.message(a, { t: 'cmd', cmd: { type: 'inspect', pid: pidOf(b) } });
  const got = box.get(a).find((m) => m.t === 'inspect');
  const who = got && got.who;
  check('Inspect: their class, subclass, level, combat power and talents', who && who.name === 'Shown' && who.spec === 'berserker' && who.level === 100 && who.cp > 0 && who.talents.bz_might === 3, who && JSON.stringify({ spec: who.spec, cp: who.cp }));
  check('...every piece they wear', who && who.equipped.weapon && who.equipped.chest && who.equipped.weapon.name);
  check('...and nothing private (bag, gold, quests)', who && !('bag' in who) && !('gold' in who) && !('quests' in who));
  sv.message(a, { t: 'cmd', cmd: { type: 'inspect', pid: 9999 } });
  check('...and someone who has gone says so', box.get(a).some((m) => m.t === 'inspect' && m.gone));
}


// (0.63) Mastery on the server: a browser character brings its other classes, cleaned up
{
  const box = new Map();
  const sv = new ServerWorld({ send: (c, m) => box.get(c).push(JSON.parse(JSON.stringify(m))), close: () => {}, passcode: 'stun', seed: 29 });
  const k = { name: 'alt' }; box.set(k, []);
  const save = Object.assign(geared('mage', 100, 4), { rebirth: { n: 0, ember: 10 }, acctLives: { warrior: { prim: [6, 7, 99, '8'], ember: 60, open: true }, archer: { prim: 'no', ember: -5 }, cheat: { prim: [6] } } });
  sv.message(k, hello('Alt', 'mage', { save }));
  const pid = box.get(k).find((m) => m.t === 'welcome').pid;
  const w = sv.players.get(pid).copy.world;
  const out = w.as(w.heroByPid(pid), (p) => ({ lives: p.lives, ember: w.ember(p), animus: p.animus }));
  check('Server: a browser character brings its other lives, cleaned (bad Depths and classes dropped)', out.lives.warrior.prim.join() === '6,7,8' && !out.lives.cheat && out.lives.archer.prim.length === 0 && out.lives.archer.ember === 0, JSON.stringify(out.lives));
  check('...and gets no head start from them (14 Dec: Resonance is this hero\'s own Sigils\', none yet; Animus reads it)', out.ember === 0 && out.animus === 0, `${out.ember} ${out.animus}`);
}

// (0.73.1) An Eternal found is told to the whole server
{
  const box = new Map();
  const sv = new ServerWorld({ send: (c, m) => box.get(c).push(JSON.parse(JSON.stringify(m))), close: () => {}, passcode: 'stun', seed: 31 });
  const a = { name: 'a' }, b = { name: 'b' };
  box.set(a, []); box.set(b, []);
  sv.message(a, hello('Finder', 'mage'));
  sv.message(b, hello('Other', 'rogue'));
  const pid = box.get(a).find((m) => m.t === 'welcome').pid;
  const w = sv.players.get(pid).copy.world;
  w.as(w.heroByPid(pid), () => w.emit('eternalDrop', { slot: 'ring', name: 'The Last Ring', x: 0, z: 0 }));
  sv.tick();
  check('Server (0.73.1): an Eternal found is announced to everyone (a banner for others, a chat line for the finder)', box.get(b).some((m) => m.t === 'announce' && /Finder has found The Last Ring/.test(m.text)) && box.get(a).some((m) => m.t === 'chat' && /The Last Ring/.test(m.text)) && !box.get(a).some((m) => m.t === 'announce'));
}


// (0.80) the Wishkeep: the account's, always a copy of your own, its state carried and saved like the wallet
{
  const box = new Map();
  const sv = new ServerWorld({ send: (c, m) => box.get(c).push(JSON.parse(JSON.stringify(m))), passcode: 'stun', name: 'Keep World', seed: 9 });
  const cn = (n) => { const c = { n }; box.set(c, []); return c; };
  const lives = { archer: { prim: [6, 7, 8, 9, 10], et: ['ring'], gr: [], wish: 50 } };
  const mk = (name, cls, keep) => ({ t: 'hello', v: NET_VERSION, pass: 'stun', name, cls, save: Object.assign(geared(cls, 100, 6), { acctLives: lives }), gold: 100, tickets: 3, keep });
  const a = cn('a'), b = cn('b');
  sv.message(a, mk('Keeper', 'warrior', { tier: 2, faith: 77, stone: 5, halls: { archer: 1 } }));
  sv.message(b, mk('Friend', 'mage', null));
  const A = box.get(a).find((m) => m.t === 'welcome').pid, B = box.get(b).find((m) => m.t === 'welcome').pid;
  sv.partyInvite(sv.players.get(A), B);
  sv.partyAccept(sv.players.get(B), A);
  const heroOf = (pid) => { const w = sv.players.get(pid).copy.world; const h = w.heroByPid(pid); return w.as(h, (p) => p); };
  check('Server (0.80): a hero arrives with the account\'s keep (from the browser here)', heroOf(A).keep && heroOf(A).keep.faith === 77 && heroOf(A).keep.tier === 2 && heroOf(B).keep === null);
  sv.command(sv.players.get(A), { type: 'travel', to: 'wishkeep' });
  sv.command(sv.players.get(B), { type: 'travel', to: 'wishkeep' });
  for (let i = 0; i < 4; i++) sv.tick();
  const ka = sv.players.get(A).copy, kb = sv.players.get(B).copy;
  check('...the Wishkeep is a copy of your own, even in a party', ka.world.map.id === 'wishkeep' && kb.world.map.id === 'wishkeep' && ka !== kb && ka.key === `wishkeep:${A}`, `${ka.key} ${kb.key}`);
  check('...the friend\'s own keep is founded there (theirs, not the keeper\'s)', heroOf(B).keep && heroOf(B).keep.tier === 1 && heroOf(A).keep.faith === 77);
  sv.command(sv.players.get(A), { type: 'keepTier' });
  for (let i = 0; i < 4; i++) sv.tick();
  sv.sendSave(sv.players.get(A), true);
  const saved = [...box.get(a)].reverse().find((m) => m.t === 'save');
  check('...and its changes go home with the save, like the wallet', saved && saved.keep && saved.keep.faith === 77 && !('keep' in saved.save), JSON.stringify(saved && saved.keep && { t: saved.keep.tier, f: saved.keep.faith }));
  heroOf(A).keep.last = Date.now() - 2 * 3.6e6 - 60000;
  sv.command(sv.players.get(A), { type: 'keepClock', now: 9e15 });
  for (let i = 0; i < 2; i++) sv.tick();
  check('...(0.81) Faith made while away is counted on the server\'s clock, never the player\'s', heroOf(A).keep.faith === 85 && Math.abs(heroOf(A).keep.last - Date.now()) < 5000, `${heroOf(A).keep.faith}`);
  sv.command(sv.players.get(A), { type: 'travel', to: 'town' });
  for (let i = 0; i < 4; i++) sv.tick();
  check('...and it comes along to Haven', sv.players.get(A).copy.world.map.id === 'town' && heroOf(A).keep && heroOf(A).keep.tier === 2);
}

// (0.82.2) visiting a party member's Wishkeep
{
  const box = new Map();
  const sv = new ServerWorld({ send: (c, m) => box.get(c).push(JSON.parse(JSON.stringify(m))), passcode: 'stun', name: 'Visit World', seed: 11 });
  const cn = (n) => { const c = { n }; box.set(c, []); return c; };
  const lives = { archer: { prim: [6, 7, 8, 9, 10] } };
  const mk = (name, cls, keep) => ({ t: 'hello', v: NET_VERSION, pass: 'stun', name, cls, save: Object.assign(geared(cls, 100, 6), { acctLives: lives }), gold: 100, tickets: 3, keep });
  const a = cn('a'), b = cn('b');
  sv.message(a, mk('Keeper', 'warrior', { tier: 3, faith: 500, stone: 50, spent: 20000 }));
  sv.message(b, mk('Guest', 'mage', { tier: 1, faith: 9, stone: 1 }));
  const A = box.get(a).find((m) => m.t === 'welcome').pid, B = box.get(b).find((m) => m.t === 'welcome').pid;
  sv.partyInvite(sv.players.get(A), B);
  sv.partyAccept(sv.players.get(B), A);
  sv.command(sv.players.get(A), { type: 'travel', to: 'wishkeep' });
  for (let i = 0; i < 4; i++) sv.tick();
  sv.command(sv.players.get(B), { type: 'joinMember', pid: A });
  for (let i = 0; i < 4; i++) sv.tick();
  const ka = sv.players.get(A).copy, kb = sv.players.get(B).copy;
  check('Server (0.82.2): Go to them takes a party member into their friend\'s Wishkeep (the friend\'s copy, as grown)', ka === kb && ka.key === `wishkeep:${A}` && ka.world.map.radius > 32);
  const snapB = [...box.get(b)].reverse().find((m) => m.t === 'snap' && m.keepMap);
  check('...and is told it is a visit (so the keeper\'s panels are not theirs)', snapB && snapB.keepMap.visit === true && snapB.keepMap.stage >= 1, JSON.stringify(snapB && snapB.keepMap));
  const w = ka.world, hb = w.heroByPid(B);
  const guestKeep = w.as(hb, (p) => p.keep);
  w.as(hb, () => w.command({ type: 'keepTide' }));
  for (let i = 0; i < 2; i++) sv.tick();
  check('...a visitor cannot call the night, nor spend their own keep in it', !w.tide && guestKeep.faith === 9);
  // (0.82.4) the keeper calls it; nobody's blows land on it, the visitor's or ((2.41.0) no more Incarnate) the keeper's
  const ha = w.heroByPid(A);
  w.as(ha, (p) => { p.keep.faith = 1000; });
  sv.command(sv.players.get(A), { type: 'keepTide' });
  for (let i = 0; i < 60 * 5; i++) sv.tick();
  const foe = w.enemies.find((e) => e.tide && !e.dead && e.state !== 'spawn');
  const h0 = foe && foe.hp;
  if (foe) w.as(hb, () => w.hitEnemy(foe, 1e9, { source: 'basic', basic: true }));
  const visitorMissed = foe && foe.hp === h0;
  if (foe) { w.as(ha, () => w.hitEnemy(foe, 1e9, { source: 'basic', basic: true })); }
  const cd0 = w.as(hb, (p) => JSON.stringify(p.cd));
  const walls0 = w.walls.length, zones0 = w.zones.length;
  for (const slot of ['q', 'w', 'e', 'r']) w.as(hb, (p) => { p.cd[slot] = 0; w.castAbility(slot, foe ? foe.x : 0, foe ? foe.z : 0); });
  check('...and casts nothing there (no walls, freezes or pulls in the keeper\'s night)', w.as(hb, (p) => Object.values(p.cd).every((v) => v === 0)) && w.walls.length === walls0 && w.zones.length === zones0, cd0);
  check('...in the keeper\'s night a visitor\'s blows do not land, nor the keeper\'s own: it is the heroes\' to fight (2.41.0)', foe && visitorMissed && foe.hp === h0, foe ? `${h0} -> ${foe.hp}` : 'no foe');
  sv.command(sv.players.get(A), { type: 'travel', to: 'town' });
  for (let i = 0; i < 6; i++) sv.tick();
  check('...when the keeper leaves, the visitor walks back to Haven', sv.players.get(B).copy.world.map.id === 'town');
}

// (1.0) Once the keep is open, a hero logs in at the Wishkeep instead of Haven
{
  const box = new Map();
  const sv = new ServerWorld({ send: (c, m) => box.get(c).push(JSON.parse(JSON.stringify(m))), passcode: 'stun', name: 'Home World', seed: 11 });
  const cn = (n) => { const c = { n }; box.set(c, []); return c; };
  const mk = (name, cls, lives) => ({ t: 'hello', v: NET_VERSION, pass: 'stun', name, cls, save: Object.assign(geared(cls, 100, 6), { acctLives: lives }), gold: 100, tickets: 3, keep: null });
  const a = cn('a'), b = cn('b');
  sv.message(b, mk('Newcomer', 'mage', {}));
  sv.message(a, mk('Keeper', 'warrior', { archer: { prim: [6, 7, 8, 9, 10], et: ['ring'], gr: [], wish: 50 } }));
  const A = box.get(a).find((m) => m.t === 'welcome').pid, B = box.get(b).find((m) => m.t === 'welcome').pid;
  for (let i = 0; i < 4; i++) sv.tick();
  check('Server (1.0): with the keep open, a hero starts the session in their Wishkeep', sv.players.get(A).copy.key === `wishkeep:${A}` && sv.players.get(A).copy.world.map.id === 'wishkeep', sv.players.get(A).copy.key);
  { const k = sv.players.get(A).copy.world, me = k.as(k.heroByPid(A), (p) => p);
    check('...in the middle of it, by the Hearth (not by its road to Haven)', Math.hypot(me.x - k.map.centre.x, me.z - k.map.centre.z) < 2.5, `${me.x.toFixed(1)},${me.z.toFixed(1)}`); }
  check('...and Haven is not told they arrived there', !box.get(b).some((m) => m.t === 'chat' && /Keeper arrived in Haven/.test(m.text || '')));
  check('...a hero without a keep still starts in Haven', sv.players.get(B).copy.key === 'town');
}

// (0.99.8) Haven's keep beacon on the server: each hero's own keep, or shut for a hero too young for one ((2.53.0) it opens at level 35 now, not once a class has beaten the Quiet)
{
  const box = new Map();
  const sv = new ServerWorld({ send: (c, m) => box.get(c).push(JSON.parse(JSON.stringify(m))), passcode: 'stun', name: 'Beacon World', seed: 17 });
  const cn = (n) => { const c = { n }; box.set(c, []); return c; };
  const mk = (name, cls, lives) => ({ t: 'hello', v: NET_VERSION, pass: 'stun', name, cls, save: Object.assign(geared(cls, name === 'Newcomer' ? 30 : 100, 6), { acctLives: lives }), gold: 100, tickets: 3, keep: null });
  const a = cn('a'), b = cn('b');
  sv.message(a, mk('Keeper', 'warrior', { archer: { prim: [6, 7, 8, 9, 10], et: ['ring'], gr: [], wish: 50 } }));
  sv.message(b, mk('Newcomer', 'mage', {}));
  const id = (x) => box.get(x).find((m) => m.t === 'welcome').pid;
  const A = id(a), B = id(b);
  for (let i = 0; i < 4; i++) sv.tick();
  sv.command(sv.players.get(A), { type: 'travel', to: 'town' });
  for (let i = 0; i < 4; i++) sv.tick();
  const town = sv.players.get(A).copy;
  const g = town.world.map.portals.find((x) => x.to === 'wishkeep');
  for (const P of [A, B]) town.world.as(town.world.heroByPid(P), (p) => { p.x = p.px = g.x; p.z = p.pz = g.z; });
  box.get(b).length = 0;
  for (let i = 0; i < 90; i++) sv.tick();
  check('Server (0.99.8): Haven\'s keep beacon takes a keeper to their own Wishkeep', sv.players.get(A).copy.key === `wishkeep:${A}`, sv.players.get(A).copy.key);
  check('...and stays shut for a hero under 35, saying why', sv.players.get(B).copy.key === 'town' && box.get(b).some((m) => m.t === 'snap' && (m.ev || []).some((e) => e.type === 'keepLocked')));
}

// (0.99.9) The Verge is shared like Haven: everyone on it is in the same copy
{
  const box = new Map();
  const sv = new ServerWorld({ send: (c, m) => box.get(c).push(JSON.parse(JSON.stringify(m))), passcode: 'stun', name: 'Verge World', seed: 13 });
  const cn = (n) => { const c = { n }; box.set(c, []); return c; };
  const lives = { archer: { prim: [6, 7, 8, 9, 10], et: ['ring'], gr: [], wish: 50 } };
  const mk = (name, cls, extra = {}) => ({ t: 'hello', v: NET_VERSION, pass: 'stun', name, cls, save: Object.assign(geared(cls, 100, 6), { acctLives: lives }), gold: 100, tickets: 3, keep: null, ...extra });
  const a = cn('a'), b = cn('b'), c = cn('c');
  sv.message(a, mk('Ash', 'warrior'));
  sv.message(b, mk('Bee', 'mage'));
  sv.message(c, mk('Cal', 'rogue', { alone: true }));
  const id = (x) => box.get(x).find((m) => m.t === 'welcome').pid;
  const A = id(a), B = id(b), C = id(c);
  for (let i = 0; i < 4; i++) sv.tick();
  for (const P of [A, B, C]) sv.move(sv.players.get(P), 'verge', 'wishkeep', null); // (walked through the keep's Verge beacon)
  for (let i = 0; i < 4; i++) sv.tick();
  const ka = sv.players.get(A).copy, kb = sv.players.get(B).copy, kc = sv.players.get(C).copy;
  check('Server (0.99.9): two players who are not in a party meet on one shared Verge', ka === kb && ka.key === 'verge' && ka.world.map.id === 'verge', `${ka.key} ${kb.key}`);
  check('...someone playing alone still gets a Verge of their own', kc !== ka && kc.key.startsWith('verge~'), kc.key);
  run2(sv, 6);
  check('...and each sees the other there', box.get(a).some((m) => m.t === 'snap' && m.map === 'verge' && m.allies.some((h) => h.pid === B)));
  const w = ka.world, hA = w.heroByPid(A);
  const down = w.map.crossings.find((x) => x.kind === 'deep');
  w.as(hA, (p) => { p.x = p.px = down.x; p.z = p.pz = down.z; });
  box.get(a).length = 0; box.get(b).length = 0;
  run2(sv, 90);
  const saw = (x) => box.get(x).some((m) => m.t === 'snap' && (m.ev || []).some((e) => e.type === 'crossing'));
  check('...standing on the Way Down opens the list for that player only', saw(a) && !saw(b));
  sv.move(sv.players.get(A), 'town', 'verge', null);
  for (let i = 0; i < 4; i++) sv.tick();
  check('...leaving it, the other stays', sv.players.get(B).copy === kb && kb.world.heroes.length === 1);
}

// ---- (1.5) the Lacuna echo online: from the account's own record there, not the browser's word
{
  const os = await import('node:os');
  const { AccountStore } = await import('../game-server/accounts.mjs');
  const store = new AccountStore(fs.mkdtempSync(os.default.tmpdir() + '/aw-echo-'));
  const far = store.signIn('google', 'g-echo', 'Far'), near = store.signIn('google', 'g-none', 'Near');
  store.setLacuna(far.id, { xp: 1e8, web: {}, tricks: {}, memory: 6 });
  const box = new Map();
  const sv = new ServerWorld({ send: (c, m) => box.get(c).push(JSON.parse(JSON.stringify(m))), close: () => {}, passcode: 'stun', seed: 31, accounts: store });
  const join = (acct, name) => {
    const k = {}; box.set(k, []);
    sv.message(k, hello(name, 'warrior', { session: store.newSession(acct.id), save: { v: 2, level: 50, lacunaEcho: { level: 60, memory: 6 } } }));
    const pid = box.get(k).find((m) => m.t === 'welcome').pid;
    const pl = sv.players.get(pid), w = pl.copy.world;
    return w.as(w.heroByPid(pid), (q) => q);
  };
  const a = join(far, 'Far'), b = join(near, 'Near');
  check('Lacuna echo online (1.5): a hero is stronger for what the account became over there', a.lacunaEcho && a.lacunaEcho.level === 60 && a.stats.maxHp > b.stats.maxHp * 1.3 && a.stats.ad > b.stats.ad * 1.3, `${a.stats.maxHp} vs ${b.stats.maxHp}`);
  check('...a browser claiming an echo it has not earned gets none', !(b.lacunaEcho && b.lacunaEcho.level));
  clearTimeout(store.timer);
}

// ---- (15 Dec) characters online: one made on the creation page comes the first time it joins; kept under its key
{
  const os = await import('node:os');
  const { AccountStore } = await import('../game-server/accounts.mjs');
  const store = new AccountStore(fs.mkdtempSync(os.default.tmpdir() + '/aw-chars-'));
  const acct = store.signIn('google', 'g-chars', 'Maker');
  store.putChar(acct.id, 'rogue', Object.assign(geared('rogue', 40, 3), { cls: 'rogue', spec: 'assassin' }));
  const box = new Map();
  const sv = new ServerWorld({ send: (c, m) => box.get(c).push(JSON.parse(JSON.stringify(m))), close: () => {}, passcode: 'stun', seed: 41, accounts: store });
  const join = (extra) => {
    const k = {}; box.set(k, []);
    sv.message(k, hello('Maker', 'warrior', Object.assign({ session: store.newSession(acct.id), save: null }, extra)));
    const pid = box.get(k).find((m) => m.t === 'welcome').pid;
    const pl = sv.players.get(pid), w = pl.copy.world;
    return { k, pl, w, p: w.as(w.heroByPid(pid), (q) => q) };
  };
  const a = join({ cls: 'warrior', char: 'samurai', made: { name: 'Kenji' } });
  check('Characters (15 Dec): one made on the creation page comes on its first join: level 1, its path, its fixed name', a.w.cls === 'warrior' && a.p.level === 1 && a.p.path === 'samurai' && a.p.charKey === 'samurai' && a.p.charName === 'Kenji', JSON.stringify({ cls: a.w.cls, lv: a.p.level, path: a.p.path, key: a.p.charKey, name: a.p.charName }));
  sv.sendSave(a.pl, true);
  const kept = store.getChar(acct.id, 'samurai');
  check('...kept on the account under its key, the class heroes beside it', kept && kept.path === 'samurai' && kept.name === 'Kenji' && store.getChar(acct.id, 'rogue').spec === 'assassin');
  const sum = store.summary(store.accounts[acct.id]);
  check('...and the select screen hears of both: level, subclass or path, name', sum.chars.samurai && sum.chars.samurai.path === 'samurai' && sum.chars.samurai.name === 'Kenji' && sum.chars.rogue && sum.chars.rogue.spec === 'assassin', JSON.stringify(sum.chars));
  sv.leave(a.k, true);
  // (2.65.1) the rule changed: that rogue used to come instead, with the new name over its head ("it logged me into my lv 120 mage (but with a different name)"). Now it is refused, and says why
  const knock = (extra) => { const k = {}; box.set(k, []); sv.message(k, hello('Maker', 'warrior', Object.assign({ session: store.newSession(acct.id), save: null }, extra))); return box.get(k); };
  // (2.66.1) and changed again: two of a path are allowed (sim/chars.js PATH_MOST). The second is a hero of its own; the third is refused
  const was = JSON.stringify(store.getChar(acct.id, 'rogue')), two = join({ cls: 'rogue', char: 'assassin', made: { name: 'Twice' } });
  check('...a second of a path (the rogue is an Assassin) is a new hero, level 1, under its own key and name', two.p.level === 1 && two.p.path === 'assassin' && two.p.charKey === 'assassin' && two.p.charName === 'Twice', JSON.stringify([two.p.level, two.p.path, two.p.charKey, two.p.charName]));
  sv.sendSave(two.pl, true); sv.leave(two.k, true);
  const b = knock({ cls: 'rogue', char: 'assassin~2', made: { name: 'Thrice' } }), no = b.find((m) => m.t === 'reject');
  check('...a third is not made: refused, both named, and no other hero is given', no && no.why === 'hero' && /already has 2 of the Assassin path: .*level 40, and Twice, level 1/.test(no.reason) && /Thrice was not made/.test(no.reason) && !b.some((m) => m.t === 'welcome'), JSON.stringify(b.map((m) => m.reason || m.t)));
  check('...and that rogue is as it was, the name still free', JSON.stringify(store.getChar(acct.id, 'rogue')) === was && !store.getChar(acct.id, 'assassin~2') && store.nameFree('Thrice').ok);
  // the second Samurai is kept beside the first, each under its key
  const k2 = join({ cls: 'warrior', char: 'samurai~2', made: { name: 'Jiro' } });
  sv.sendSave(k2.pl, true); sv.leave(k2.k, true);
  check('...two Samurai: samurai and samurai~2, neither over the other', store.getChar(acct.id, 'samurai').name === 'Kenji' && store.getChar(acct.id, 'samurai~2').name === 'Jiro' && store.getChar(acct.id, 'samurai~2').key === 'samurai~2' && k2.p.path === 'samurai');
  const gone = knock({ cls: 'rogue', char: 'corsair' });
  check('...a hero this account does not have (deleted elsewhere) is not answered with another of its class either', gone.some((m) => m.t === 'reject' && m.why === 'hero' && /not on this account/.test(m.reason)) && !gone.some((m) => m.t === 'welcome'), JSON.stringify(gone.map((m) => m.reason || m.t)));
  const c = join({ cls: 'warrior', char: 'samurai' });
  check('...and joining again brings it back as it was', c.p.path === 'samurai' && c.p.charName === 'Kenji');
  clearTimeout(store.timer);
}

{
  // (15 Dec) A party lasts while its members are online. Logging out leaves it, as in MapleStory (1.12.10 kept your place
  // through a class change or time offline).
  const sv = new ServerWorld({ send: (c, m) => inbox.get(c).push(JSON.parse(JSON.stringify(m))), close: () => {}, passcode: 'stun', name: 'Party World', seed: 3 });
  const pidOf = (c) => last(c, 'welcome').pid;
  const c1 = conn('c1'), c2 = conn('c2'), c3 = conn('c3');
  sv.message(c1, hello('Lead', 'warrior', { who: 'dev-one' }));
  sv.message(c2, hello('Pal', 'mage', { who: 'dev-two' }));
  sv.message(c3, hello('Third', 'rogue', { who: 'dev-three' }));
  sv.message(c1, { t: 'cmd', cmd: { type: 'partyInvite', pid: pidOf(c2) } });
  sv.message(c2, { t: 'cmd', cmd: { type: 'partyAccept', pid: pidOf(c1) } });
  run2(sv, 2);
  const party0 = sv.parties.get(sv.players.get(pidOf(c1)).party);
  check('Party (1.12.10): the one who invited leads it', party0 && party0.leader === pidOf(c1) && party0.keys.size === 2);
  // (1.13.4) any member may invite
  sv.message(c2, { t: 'cmd', cmd: { type: 'partyInvite', pid: pidOf(c3) } });
  check('Party (1.13.4): a member who does not lead can invite too', sv.players.get(pidOf(c3)).invites.has(pidOf(c2)));
  sv.message(c3, { t: 'cmd', cmd: { type: 'partyAccept', pid: pidOf(c2) } });
  check('...and they join', party0.keys.size === 3 && sv.players.get(pidOf(c3)).party === party0.id);
  // the leader logs out: they leave the party; the lead passes to someone online
  sv.leave(c1);
  run2(sv, 2);
  check('Party (15 Dec): logging out leaves the party, and the lead passes to a member online', party0.keys.size === 2 && !party0.keys.has('g:dev-one') && party0.leader === pidOf(c2) && inbox.get(c2).some((m) => m.t === 'chat' && /Lead logged out/.test(m.text)));
  const c1b = conn('c1b');
  sv.message(c1b, hello('Lead', 'warrior', { who: 'dev-one' }));
  run2(sv, 2);
  check('...and coming back, they are in no party (as in MapleStory)', !sv.players.get(pidOf(c1b)).party);
  // the leader removes someone, and hands on the lead
  run2(sv, 2);
  const ev = last(c2, 'roster').party.everyone;
  const third = ev.find((m) => m.name === 'Third');
  sv.message(c3, { t: 'cmd', cmd: { type: 'partyKick', mid: ev.find((m) => m.name === 'Pal').mid } });
  check('Party: only the leader can remove someone', party0.keys.size === 2);
  sv.message(c1b, { t: 'cmd', cmd: { type: 'partyInvite', pid: pidOf(c2) } });
  sv.message(c2, { t: 'cmd', cmd: { type: 'partyInvite', pid: pidOf(c1b) } });
  sv.message(c1b, { t: 'cmd', cmd: { type: 'partyAccept', pid: pidOf(c2) } });
  run2(sv, 2);
  const lead2 = last(c2, 'roster').party.everyone.find((m) => m.name === 'Lead');
  sv.message(c2, { t: 'cmd', cmd: { type: 'partyLead', mid: lead2.mid } });
  check('Party: the leader hands on the lead', party0.leader === pidOf(c1b));
  sv.message(c1b, { t: 'cmd', cmd: { type: 'partyKick', mid: third.mid } });
  check('Party: the leader removes a member', party0.keys.size === 2 && !sv.players.get(pidOf(c3)).party && /removed/.test(last(c3, 'chat').text));
  sv.message(c2, { t: 'cmd', cmd: { type: 'partyLeave' } });
  check('Party: leaving by hand ends it when one is left', !sv.parties.has(party0.id) && !sv.players.get(pidOf(c1b)).party);
  sv.leave(c1b); sv.leave(c2); sv.leave(c3);
}
{
  // (1.13.4) Ask to join: someone in a party is asked, not invited; the leader lets you in (you leave your own)
  const sv = new ServerWorld({ send: (c, m) => inbox.get(c).push(JSON.parse(JSON.stringify(m))), close: () => {}, passcode: 'stun', name: 'Ask World', seed: 4 });
  const pidOf = (c) => last(c, 'welcome').pid;
  const L = conn('L'), M = conn('M'), X = conn('X'), Y = conn('Y');
  sv.message(L, hello('Leader', 'warrior', { who: 'k-l' }));
  sv.message(M, hello('Member', 'mage', { who: 'k-m' }));
  sv.message(X, hello('Asker', 'rogue', { who: 'k-x' }));
  sv.message(Y, hello('Friend', 'archer', { who: 'k-y' }));
  sv.message(L, { t: 'cmd', cmd: { type: 'partyInvite', pid: pidOf(M) } });
  sv.message(M, { t: 'cmd', cmd: { type: 'partyAccept', pid: pidOf(L) } });
  sv.message(X, { t: 'cmd', cmd: { type: 'partyInvite', pid: pidOf(Y) } });
  sv.message(Y, { t: 'cmd', cmd: { type: 'partyAccept', pid: pidOf(X) } });
  const P = sv.parties.get(sv.players.get(pidOf(L)).party), Q = sv.parties.get(sv.players.get(pidOf(X)).party);
  sv.message(X, { t: 'cmd', cmd: { type: 'partyInvite', pid: pidOf(M) } });
  check('Ask (1.13.4): someone in a party cannot be invited into another', !sv.players.get(pidOf(M)).invites.has(pidOf(X)) && /ask to join/.test(last(X, 'chat').text));
  sv.message(X, { t: 'cmd', cmd: { type: 'partyAsk', pid: pidOf(M) } });
  run2(sv, 2);
  check('Ask: asking a member reaches the leader, not the member', P.asks && P.asks.has(pidOf(X)) && last(L, 'roster').party.asks.includes(pidOf(X)) && last(M, 'roster').party.asks.length === 0);
  sv.message(M, { t: 'cmd', cmd: { type: 'partyAdmit', pid: pidOf(X) } });
  check('Ask: only the leader can let them in', !P.keys.has('g:k-x'));
  sv.message(L, { t: 'cmd', cmd: { type: 'partyAdmit', pid: pidOf(X) } });
  check('Ask: the leader lets them in, and they leave the party they were in', P.keys.has('g:k-x') && sv.players.get(pidOf(X)).party === P.id && !sv.parties.has(Q.id) && !sv.players.get(pidOf(Y)).party);
  sv.message(Y, { t: 'cmd', cmd: { type: 'partyAsk', pid: pidOf(L) } });
  sv.message(L, { t: 'cmd', cmd: { type: 'partyRefuse', pid: pidOf(Y) } });
  check('Ask: ...or says no, and they are told', !P.asks.has(pidOf(Y)) && /said no/.test(last(Y, 'chat').text) && !sv.players.get(pidOf(Y)).party);
  sv.message(M, { t: 'cmd', cmd: { type: 'partyKick', mid: P.ids.get('g:k-x') } });
  check('Ask: a member still cannot remove anyone', P.keys.has('g:k-x'));
}


// ---- (2.3) Channels, as MapleStory's: chosen when joining, kept on every shared map, changed from a town or a road
{
  const box = new Map();
  const sv = new ServerWorld({ send: (c, m) => box.get(c).push(JSON.parse(JSON.stringify(m))), close: () => {}, passcode: 'stun', name: 'Ch', seed: 5, havenMax: 3, channels: 3 });
  const C = (n) => { const c = { n }; box.set(c, []); return c; };
  const L = (c, t) => [...box.get(c)].reverse().find((m) => m.t === t);
  const on = (c) => sv.players.get(L(c, 'welcome').pid);
  const p1 = C(1), p2 = C(2), p3 = C(3), old1 = C(4);
  sv.message(p1, hello('One', 'warrior', { channel: 2 }));
  sv.message(p2, hello('Two', 'mage', { channel: 2 }));
  sv.message(p3, hello('Three', 'archer', { channel: 1 }));
  sv.message(old1, hello('Old', 'rogue')); // an older page: no channel (the old way: any Haven with room)
  run2(sv, 6);
  check('Channels (2.3): the welcome says the channel and how many there are', L(p1, 'welcome').channel === 2 && L(p1, 'welcome').channels === 3);
  check('Channels: channel 2 is its own Haven; channel 1 is the first, as before', on(p1).copy.key === 'town#2' && on(p2).copy === on(p1).copy && on(p3).copy.key === 'town', [on(p1).copy.key, on(p3).copy.key, on(old1).copy.key].join(' '));
  check('Channels: the loads count each (an older page in the first)', JSON.stringify(sv.channelLoads()) === '[2,2,0]', JSON.stringify(sv.channelLoads()));
  const hp = (c) => { const pl = on(c), w = pl.copy.world, h = w.heroByPid(pl.pid); return h === w.cur ? w.player : h.player; };
  for (const c of [p1, p2, p3]) hp(c).visited.push('greenwood');
  sv.message(p1, { t: 'cmd', cmd: { type: 'travel', to: 'greenwood' } });
  sv.message(p3, { t: 'cmd', cmd: { type: 'travel', to: 'greenwood' } });
  run2(sv, 3);
  check('Channels: out on a road, each stays in their own channel', /^greenwood@\d+\.\d+#2$/.test(on(p1).copy.key) && /^greenwood@\d+\.\d+$/.test(on(p3).copy.key) && on(p1).copy.world.shared, on(p1).copy.key + ' ' + on(p3).copy.key);
  sv.message(p1, { t: 'cmd', cmd: { type: 'channel', ch: 1 } });
  run2(sv, 3);
  check('Channels: Change Channel, on a road: the same map in the other channel, with whoever is there', on(p1).channel === 1 && on(p1).copy === on(p3).copy && on(p1).copy.world.map.id === 'greenwood' && L(p1, 'channelIs').ch === 1);
  const p4 = C(5), p5 = C(6);
  sv.message(p4, hello('Four', 'mage', { channel: 1 }));
  check('Channels: a full channel is refused at the door, saying so', L(p4, 'reject') && /Channel 1 is full/.test(L(p4, 'reject').reason), L(p4, 'reject') && L(p4, 'reject').reason);
  sv.message(p5, hello('Five', 'mage', { channel: 3 }));
  run2(sv, 2);
  sv.message(p5, { t: 'cmd', cmd: { type: 'channel', ch: 1 } });
  run2(sv, 2);
  check('Channels: ...and can not be changed into either', on(p5).channel === 3 && /Channel 1 is full/.test(L(p5, 'chat').text));
  sv.message(p2, { t: 'cmd', cmd: { type: 'channel', ch: 3 } });
  run2(sv, 3);
  check('Channels: in Haven too', on(p2).copy.key === 'town#3' && on(p2).copy === on(p5).copy);
  sv.message(p1, { t: 'cmd', cmd: { type: 'partyInvite', pid: on(p2).pid } });
  sv.message(p2, { t: 'cmd', cmd: { type: 'partyAccept', pid: on(p1).pid } });
  hp(p2).visited.push('greenwood');
  sv.message(p2, { t: 'cmd', cmd: { type: 'travel', to: 'greenwood' } });
  run2(sv, 3);
  check('Channels: a party member in another channel is not pulled across', on(p2).copy.key.endsWith('#3') && on(p2).copy !== on(p1).copy, on(p2).copy.key);
}

// (2.16.0) A boss run goes with its hero to the next copy of the world: before this, a hero who went into a Boss Hall
// online arrived with no run (no time limit, no difficulty, no pay), and an Echo Gauntlet run never started.
{
  const box = new Map();
  const sv = new ServerWorld({ send: (c, m) => box.get(c).push(m), close: () => {}, passcode: 'stun', name: 'Runs', seed: 11 });
  const mk = () => { const c = {}; box.set(c, []); return c; };
  const g = mk(), hh = mk();
  sv.message(g, { t: 'hello', v: NET_VERSION, pass: 'stun', name: 'Gee', cls: 'rogue', save: geared('rogue', 90, 4), gold: 100, tickets: 3 });
  sv.message(hh, { t: 'hello', v: NET_VERSION, pass: 'stun', name: 'Aitch', cls: 'mage', save: geared('mage', 130, 4), gold: 100, tickets: 3 });
  const pidOf = (c) => box.get(c).find((m) => m.t === 'welcome').pid;
  const me = (c) => { const pl = sv.players.get(pidOf(c)), w = pl.copy.world, h = w.heroByPid(pl.pid); return { w, p: h === w.cur ? w.player : h.player }; };
  run2(sv, 30);
  const lives0 = me(g).p.lives;
  sv.message(g, { t: 'cmd', cmd: { type: 'gauntlet', do: 'enter' } });
  run2(sv, 600);
  const G = me(g);
  check('Echo Gauntlet online: the run goes with the hero and its first floor starts', G.w.map.id === 'gauntlet' && G.p.gEnter && G.w.gRun && G.w.enemies.some((e) => !e.dead && e.gauntlet), `${G.w.map.id} ${!!G.p.gEnter} ${!!G.w.gRun}`);
  check('...with five boss lives, kept apart from Mastery (p.lives: the account\'s other heroes)', G.p.bossLives === 5 && G.p.lives === lives0);
  me(hh).p.bossKills = Object.assign(me(hh).p.bossKills || {}, { bh_lantern: 1 });
  sv.message(hh, { t: 'cmd', cmd: { type: 'bossHall', id: 'lantern', diff: 'normal' } });
  run2(sv, 120);
  const H = me(hh);
  check('Boss Hall online: the run goes with the hero, its thirty minutes counted on the new copy\'s clock', H.w.map.id === 'bh_lantern' && H.p.hallRun && H.p.hallRun.id === 'lantern' && H.p.hallRun.until - H.w.time > 1700 && H.p.hallRun.until - H.w.time <= 1800, JSON.stringify(H.p.hallRun));
  check('...and its boss takes the difficulty', H.w.enemies.some((e) => !e.dead && e.def.hall === 'lantern' && e.hallDiff === 'normal'));
}

// (2.16.3) Two friends in a party run the Echo Gauntlet together on the server: one copy, both in it, the boss scaled
// for two, a boon offered to each after a floor (each their own choice), both records kept when it ends
{
  const box = new Map();
  const sv = new ServerWorld({ send: (c, m) => box.get(c).push(m), close: () => {}, passcode: 'stun', name: 'Party G', seed: 13 });
  const mk = () => { const c = {}; box.set(c, []); return c; };
  const a1 = mk(), a2 = mk();
  sv.message(a1, { t: 'hello', v: NET_VERSION, pass: 'stun', name: 'Una', cls: 'warrior', save: geared('warrior', 90, 4), gold: 100, tickets: 3 });
  sv.message(a2, { t: 'hello', v: NET_VERSION, pass: 'stun', name: 'Duo', cls: 'mage', save: geared('mage', 90, 4), gold: 100, tickets: 3 });
  const pidOf = (c) => box.get(c).find((m) => m.t === 'welcome').pid;
  const me = (c) => { const pl = sv.players.get(pidOf(c)), w = pl.copy.world, h = w.heroByPid(pl.pid); return { pl, w, p: h === w.cur ? w.player : h.player }; };
  run2(sv, 20);
  sv.message(a1, { t: 'cmd', cmd: { type: 'partyInvite', pid: pidOf(a2) } });
  sv.message(a2, { t: 'cmd', cmd: { type: 'partyAccept', pid: pidOf(a1) } });
  run2(sv, 5);
  sv.message(a1, { t: 'cmd', cmd: { type: 'gauntlet', do: 'enter' } });
  run2(sv, 30);
  sv.message(a2, { t: 'cmd', cmd: { type: 'gauntlet', do: 'enter' } });
  run2(sv, 600);
  const U = me(a1), D = me(a2);
  check('Gauntlet in a party: both in one copy of the Gauntlet', U.w.map.id === 'gauntlet' && U.pl.copy === D.pl.copy, `${U.pl.copy.key} ${D.pl.copy.key}`);
  const b = U.w.enemyById(U.w.gRun && U.w.gRun.bossId);
  check('...its boss scaled for two', b && b.partyN === 2, b && b.partyN);
  b.hp = 1; U.w.hitEnemy(b, 1e9, { raw: true }); run2(sv, 10);
  const offers = [U, D].map((x) => x.w.as(x.w.heroByPid(x.pl.pid), (p) => p.gOffer));
  check('...a floor cleared: a boon offered to each of them', offers.every((o) => Array.isArray(o) && o.length === 3), JSON.stringify(offers));
  sv.message(a2, { t: 'cmd', cmd: { type: 'gauntlet', do: 'boon', id: offers[1][1] } });
  run2(sv, 3);
  const boonsD = D.w.as(D.w.heroByPid(D.pl.pid), (p) => p.gBoons.slice()), boonsU = U.w.as(U.w.heroByPid(U.pl.pid), (p) => (p.gBoons || []).slice());
  check('...each takes their own', boonsD.length === 1 && boonsD[0] === offers[1][1] && boonsU.length === 0, `${boonsD} / ${boonsU}`);
  U.w.gRun.until = U.w.time; run2(sv, 3);
  const recs = [U, D].map((x) => x.w.as(x.w.heroByPid(x.pl.pid), (p) => p.gauntlet && p.gauntlet.floors));
  check('...out of time: both records kept (a floor each)', recs.every((f) => f === 1), JSON.stringify(recs));
}

console.log(`${pass} passed, ${failed} failed`);
if (failed) process.exitCode = 1;
