// (1.87) Shared road maps: strangers meet on them. Everyone on the same map, world tier and New Game+ is in one copy
// (a channel of up to FIELD.cap); a party stays together; bosses' rooms, Nightmare and the Deep stay a party's own.
// What a party shares goes only to its own heroes there; a stranger who struck a foe is paid for it too.
//   node test/fields.test.mjs
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import './helpers/waygate.mjs'; // (1.92) these checks travel to fields by the Waygate, as they were written
import { ServerWorld, FIELD, fieldMap, LFG } from '../src/net/shards.js';
import { NET_VERSION } from '../src/net/sync.js';
import { geared } from './balance.mjs';
import { CONFIG as CONFIG_SW } from '../src/config.js';
CONFIG_SW.NIGHTMARE_ON = true; CONFIG_SW.ENLIGHTEN_ON = true; // (2.5.2) these checks are of Nightmare and Enlightenment themselves, kept behind their switches (off in play: test/goals.test.mjs, test/skilltree.test.mjs)
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };

const inbox = new Map();
const sw = new ServerWorld({ send: (c, m) => inbox.get(c).push(m), passcode: 'p', seed: 11 });
const last = (c, t) => [...inbox.get(c)].reverse().find((m) => m.t === t);
const run = (n) => { for (let i = 0; i < n; i++) sw.tick(); };
let n = 0;
const join = (cls, save = {}) => {
  const c = { n: n++ };
  inbox.set(c, []);
  sw.message(c, { t: 'hello', v: NET_VERSION, pass: 'p', name: 'H' + c.n, cls, save: Object.assign(geared(cls, 60, 4), save), gold: 10, tickets: 1 });
  return { c, pid: last(c, 'welcome').pid };
};
const pl = (x) => sw.players.get(x.pid);
const copyOf = (x) => pl(x).copy;
const heroOf = (x) => { const w = copyOf(x).world, h = w.heroByPid(x.pid); return { w, h, p: h === w.cur ? w.player : h.player }; };
const go = (x, to) => sw.move(pl(x), to, 'town', null);

// which maps are shared
ok(fieldMap('greenwood') && fieldMap('hollow') && fieldMap('keep') && fieldMap('glade'), 'road maps are shared');
ok(!fieldMap('town') && !fieldMap('wardengate') && !fieldMap('deep6') && !fieldMap('skyroad') && !fieldMap('wishkeep') && !fieldMap('starwell'), 'Haven (a hub of its own), bosses\' rooms, the Deep, Caelum\'s arenas and the Wishkeep are not');

// strangers meet
const a = join('warrior'), b = join('mage'), c = join('archer');
go(a, 'hollow'); go(b, 'hollow'); go(c, 'hollow');
run(3);
ok(copyOf(a) === copyOf(b) && copyOf(b) === copyOf(c) && copyOf(a).key === 'hollow@1.0' && copyOf(a).world.shared, 'three strangers on the same map and tier share one copy', copyOf(a).key);
// (1.89) World Tiers are gone: a hero whose save still says "tier II" walks the same road as everyone else
const t2 = join('rogue', { worldTier: 2, tierMax: 2 });
go(t2, 'hollow');
run(3);
ok(copyOf(t2).key === 'hollow@1.0' && copyOf(t2) === copyOf(a), 'a hero whose save was on World Tier II shares the same copy (there are no tiers to split by)', copyOf(t2).key);
ok(copyOf(t2).world.worldTier() === 1 && pl(t2) && copyOf(t2).world.as(copyOf(t2).world.heroByPid(t2.pid), (p) => p.worldTier) === 1, 'the road is as strong as it is, and the old choice is let go');
const nm = join('rogue', { worldTier: 6, tierMax: 6 });
go(nm, 'hollow');
run(3);
ok(copyOf(nm).key === `hollow:solo${nm.pid}`, 'Nightmare is fought alone: its own copy', copyOf(nm).key);
ok(sw.keyFor(pl(a), 'wardengate', null, { save: geared('warrior', 60, 4) }) === `wardengate:solo${a.pid}`, 'a boss\'s room is still your own');
ok(last(a.c, 'snap') && last(a.c, 'snap').allies.some((x) => x.pid === b.pid && !x.mate), 'a stranger is seen, and seen as a stranger');

// a party: mates are mates, strangers are not
sw.message(a.c, { t: 'cmd', cmd: { type: 'partyInvite', pid: c.pid } });
run(1);
sw.message(c.c, { t: 'cmd', cmd: { type: 'partyAccept', pid: a.pid } });
run(3);
const W = copyOf(a).world;
const [hA, hB, hC] = [a, b, c].map((x) => W.heroByPid(x.pid));
ok(hA.band && hA.band === hC.band && !hB.band, 'the server marks who is whose party', `${hA.band} ${hB.band} ${hC.band}`);
ok(W.sameSide(hA, hC) && !W.sameSide(hA, hB) && W.mates(hA).length === 2, 'party mates are one side; the stranger is not');
run(2);
ok(last(a.c, 'snap').allies.some((x) => x.pid === c.pid && x.mate) && last(a.c, 'snap').allies.some((x) => x.pid === b.pid && !x.mate), 'and the screen is told which is which');

// a kill: the killer's party, and a stranger who struck it; not a stranger who only stood by
const put = (h, x, z) => W.as(h, (p) => { p.x = p.px = x; p.z = p.pz = z; p.moveTarget = null; p.dead = false; p.hp = p.stats.maxHp; });
run(120);
const foe = W.enemies.find((e) => !e.dead && !e.def.boss);
ok(!!foe, 'the map has foes', W.enemies.length);
const gold0 = [hA, hB, hC].map((h) => (h === W.cur ? W.player : h.player).gold);
const exp0 = [hA, hB, hC].map((h) => (h === W.cur ? W.player : h.player).exp);
put(hA, foe.x + 2, foe.z); put(hC, foe.x - 2, foe.z); put(hB, foe.x, foe.z + 2);
const d = join('warrior'); go(d, 'hollow'); run(2);
const hD = W.heroByPid(d.pid);
ok(!!hD, 'a fourth stranger arrives in the same copy');
put(hD, foe.x, foe.z - 2);
const expD0 = hD === W.cur ? W.player.exp : hD.player.exp;
W.as(hB, () => W.hitEnemy(foe, 1, { raw: true, canCrit: false }));
W.as(hA, () => W.hitEnemy(foe, 1e12, { raw: true, canCrit: false }));
const gained = [hA, hB, hC].map((h, i) => (h === W.cur ? W.player : h.player).exp - exp0[i] + ((h === W.cur ? W.player : h.player).gold - gold0[i]));
const expD1 = hD === W.cur ? W.player.exp : hD.player.exp;
ok(foe.dead && gained[0] > 0 && gained[2] > 0, 'the killer and their party member nearby are paid', gained.join(' '));
ok(gained[1] > 0, 'the stranger who struck it is paid too: nobody\'s kill is stolen', gained.join(' '));
ok(expD1 === expD0, 'a stranger who only stood by is not');

// (2.112.0) knocked out on a hunting map: the region's town, for everybody, a mate still standing or not (Ko Ko: "dying in mobbing map should always bring back to town"; it was Haven, and the map's entrance for a party member)
W.as(hB, (p) => { p.dead = true; p.hp = 0; });
W.as(hD, (p) => { p.dead = true; p.hp = 0; });
W.as(hC, (p) => { p.dead = true; p.hp = 0; });
for (let i = 0; i < 60 * 30 && (copyOf(b).world.map.id !== 'lanternrest' || heroOf(c).p.dead); i++) sw.tick();
ok(copyOf(b).world.map.id === 'lanternrest' && copyOf(d).world.map.id === 'lanternrest', 'strangers on their own, knocked out, wake in the region\'s town');
ok(copyOf(c).world.map.id === 'lanternrest' && copyOf(a).world.map.id === 'hollow' && !heroOf(c).p.dead, 'and so does a party member, while their mate fights on');

// channels: the fullest with room, up to the cap; then a second
const crowd = [];
for (let i = 0; i < FIELD.cap + 1; i++) { const x = join('archer'); go(x, 'fen'); run(1); crowd.push(x); }
const keys = crowd.map((x) => copyOf(x).key);
ok(keys.slice(0, FIELD.cap).every((k) => k === 'fen@1.0') && keys[FIELD.cap] === 'fen@1.0#2', `the first ${FIELD.cap} share a channel; the next opens channel 2`, keys.join(' '));
sw.tick(); sw.roster();
ok(last(crowd[FIELD.cap].c, 'roster').players.find((x) => x.pid === crowd[FIELD.cap].pid).ch === 2, 'the roster says which channel');
// a stranger leaving: the copy carries on, on its tier
const F = copyOf(crowd[0]);
sw.move(pl(crowd[0]), 'town', 'fen', null); run(2);
ok(F.world.worldTier() === 1 && F.world.heroes.length === FIELD.cap - 1, 'the first hero leaving changes nothing for the rest');

// echoes: channel 2 sees channel 1, faint (and channel 1 sees channel 2)
for (let i = 0; i < FIELD.echoEvery; i++) sw.tick();
const lone = crowd[FIELD.cap], E = last(lone.c, 'echoes');
ok(E && E.map === 'fen' && E.list.length === Math.min(FIELD.echoes, FIELD.cap - 1) && E.list.every((e) => e.ch === 1 && e.name && e.cls), 'a hero in channel 2 is told who walks channel 1 (the nearest few), as echoes', E && JSON.stringify(E.list[0]));
const E1 = last(crowd[1].c, 'echoes');
ok(E1 && E1.list.some((e) => e.pid === lone.pid && e.ch === 2), 'and channel 1 sees them back');
ok(!last(a.c, 'echoes') || last(a.c, 'echoes').list.every((e) => e.pid !== lone.pid), 'nobody is told of echoes on another map');

// a world event: told to whoever could walk into it, and its channel is where travellers arrive
const C2 = copyOf(lone);
const far = join('mage'); // in Haven, tier I: could walk into it
const other = join('mage', { worldTier: 6, tierMax: 6 }); // on Nightmare (a world of their own): could not
run(1);
C2.world.emit('breachStart', { x: 0, z: 0, lv: 1, secs: 60, twists: [], n: 5 });
run(1);
const call = last(far.c, 'worldEvent');
ok(call && call.map === 'fen' && /Breach/.test(call.text) && /channel 2/.test(call.text), 'a Breach on a shared road is told to someone who could go', call && call.text);
ok(!last(other.c, 'worldEvent'), '...not to someone on Nightmare');
ok(!last(lone.c, 'worldEvent'), '...nor to those already there');
sw.move(pl(crowd[2]), 'town', 'fen', null); run(1); // room in channel 1 again
go(far, 'fen'); run(2);
ok(copyOf(far) === C2, 'for a while, travellers to that map arrive in the event\'s channel', copyOf(far).key);
const calls = (x) => inbox.get(x.c).filter((m) => m.t === 'worldEvent').length;
const before = calls(crowd[2]);
C2.world.emit('breachStart', { x: 0, z: 0, lv: 1, secs: 60, twists: [], n: 5 });
run(1);
ok(calls(crowd[2]) === before, `at most one call every ${FIELD.eventGap} seconds`);

// looking for a party
sw.message(b.c, { t: 'cmd', cmd: { type: 'lfgPost', why: 'breach', map: 'fen' } });
sw.message(d.c, { t: 'cmd', cmd: { type: 'lfgPost', why: 'nonsense', map: 'wardengate' } });
run(1); sw.roster();
const R = last(a.c, 'roster').players;
ok(R.find((x) => x.pid === b.pid).lfg.why === 'breach' && R.find((x) => x.pid === b.pid).lfg.map === 'fen', 'a party search shows on the players list');
ok(R.find((x) => x.pid === d.pid).lfg.why === 'any' && R.find((x) => x.pid === d.pid).lfg.map === '', 'only the choices on offer: anything, and only a road');
sw.message(b.c, { t: 'cmd', cmd: { type: 'lfgOff' } });
for (let i = 0; i < (LFG.life + 1) / (1 / 60) && pl(d).lfg; i += 600) { for (let k = 0; k < 600; k++) sw.ticks++; sw.roster(); }
sw.roster();
const R2 = last(a.c, 'roster').players;
ok(!R2.find((x) => x.pid === b.pid).lfg, 'taken down');
ok(!R2.find((x) => x.pid === d.pid).lfg, `and gone by itself after ${LFG.life / 60} minutes`);

console.log(`fields: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
