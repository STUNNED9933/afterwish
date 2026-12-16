// (2.6.1) Expeditions: the rules (src/net/expedition.js) and the server's side (net/shards.js expeditionOp).
import './helpers/legacy-skills.mjs';
import * as X from '../src/net/expedition.js';
import { ServerWorld } from '../src/net/shards.js';
import { NET_VERSION } from '../src/net/sync.js';
import { World } from '../src/sim/world.js';
import { geared } from './balance.mjs';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };
const H = 3600e3, E = X.EXPEDITION;

{ // the rules
  ok(X.rateOf(X.fresh(0), [59, 40]) === 0 && X.rateOf(X.fresh(0), [60]) > 0, `only heroes of level ${E.heroFrom} and up go out`);
  const one = X.rateOf(X.fresh(0), [120]), four = X.rateOf(X.fresh(0), [120, 120, 120, 120]);
  ok(one > 20 && one < 45 && four > 2.5 * one, 'one hero at 120: about 30 Seals an hour; four of them, near three times that', `${one.toFixed(1)} ${four.toFixed(1)}`);
  const S = X.fresh(0);
  X.accrue(S, 6 * H, [120]);
  ok(Math.abs(S.stored - one * 6) < 1e-6, 'it fills by the clock');
  X.accrue(S, 40 * H, [120]);
  ok(Math.floor(S.stored) === X.capOf(S, [120]) && X.capHoursOf(S) === 12, 'up to 12 hours, then it waits');
  const got = X.collect(S, 40 * H, [120]);
  ok(got === X.capOf(S, [120]) && S.coins === got && S.stored < 1, 'collected into the purse');
  ok(X.buy(S, 'voucher', 40 * H).id === 'voucher' && S.coins === got - 60, 'bought');
  S.coins = 1e6;
  for (let i = 0; i < 20; i++) X.buy(S, 'ward', 40 * H);
  ok(S.bought.ward === 3 && X.buy(S, 'ward', 40 * H).no, 'only so many a week');
  ok(!X.buy(S, 'ward', 40 * H + 8 * 86400e3).no, '...and more the next week');
  const r0 = X.rateOf(S, [120]); X.upgrade(S);
  ok(S.lvl === 1 && X.rateOf(S, [120]) > r0 * 1.07 && X.capHoursOf(S) === 13, 'a camp level: faster, and an hour more');
  S.earned = E.stageEvery * 3;
  ok(X.stageOf(S) === 3, 'stages from Seals ever earned');
  const B = X.fresh(0); B.coins = 1e9;
  for (let i = 0; i < 30; i++) X.upgrade(B);
  ok(B.lvl === E.maxLvl, `the camp tops out at ${E.maxLvl}`);
}
{ // a hero gets what is bought
  const w = new World({ seed: 2, mode: 'explore', cls: 'mage', save: geared('mage', 120, 4) });
  const p = w.player, lv = p.level, ex = p.exp, fr = (p.misc && p.misc.fragment) || 0;
  X.giveTo(w, { exp: 0.25 }); X.giveTo(w, { fragments: 10 }); X.giveTo(w, { cube: 'prism', n: 1 }); X.giveTo(w, { scrap: 300 });
  ok(p.level > lv || p.exp > ex, 'a voucher: EXP');
  ok(p.misc.fragment === fr + 10 && p.cubes.prism >= 1 && p.scrap >= 300, 'fragments (past the daily bosses\' gate, a narrow door), a cube, scrap');
}
{ // the server
  const inbox = new Map();
  const ex = { data: {}, n: 0, changed() { this.n++; } };
  const sw = new ServerWorld({ send: (c, m) => inbox.get(c).push(JSON.parse(JSON.stringify(m))), close: () => {}, passcode: 'stun', name: 'Test', seed: 3, expeditions: ex });
  const conn = () => { const c = {}; inbox.set(c, []); return c; };
  const last = (c) => [...inbox.get(c)].reverse().find((m) => m.t === 'expedition');
  const a = conn(), b = conn();
  sw.message(a, { t: 'hello', v: NET_VERSION, pass: 'stun', name: 'Low', cls: 'warrior', save: geared('warrior', 50, 2), gold: 0, tickets: 0 });
  sw.message(b, { t: 'hello', v: NET_VERSION, pass: 'stun', name: 'High', cls: 'rogue', save: geared('rogue', 130, 4), gold: 0, tickets: 0 });
  for (let i = 0; i < 5; i++) sw.tick();
  sw.message(a, { t: 'expedition', op: 'view' });
  ok(last(a).locked && !last(a).ok, 'below 100: not yet');
  sw.message(b, { t: 'expedition', op: 'view' });
  ok(last(b).ok && last(b).view.heroes === 1 && last(b).view.rate > 0, 'at 130: the camp, one hero out', JSON.stringify(last(b).view));
  ex.data['local:High'].at -= 5 * H;
  sw.message(b, { t: 'expedition', op: 'collect' });
  const got = last(b).got;
  ok(got > 100 && last(b).view.coins === got && ex.n >= 1, 'five hours later: Seals collected, and written', got);
  const pl = [...sw.players.values()].find((x) => x.name === 'High'), w = pl.copy.world, h = w.heroByPid(pl.pid);
  const before = w.as(h, (p) => (p.misc && p.misc.fragment) || 0);
  sw.message(b, { t: 'expedition', op: 'buy', id: 'fragments' });
  ok(last(b).ok && w.as(h, (p) => p.misc.fragment) === before + 10 && last(b).view.coins === got - 70, 'bought: on the hero who bought them');
  sw.message(b, { t: 'expedition', op: 'buy', id: 'wishglass' });
  ok(!last(b).ok && /costs/.test(last(b).reason), 'not what you cannot afford');
}
{ // the bounty board is gone (Expeditions are the loop)
  const { CONFIG } = await import('../src/config.js');
  const w = new World({ seed: 2, mode: 'explore', cls: 'mage', save: geared('mage', 120, 4) });
  w.fillBounties();
  ok(!CONFIG.BOUNTIES_ON && !w.map.obstacles.some((o) => o.id === 'bounties') && !(w.player.bounties || []).length, 'no bounty board in Haven, and no jobs');
}
console.log(`expedition: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
