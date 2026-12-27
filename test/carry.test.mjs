// (2.77.1) Going through a door on the server world takes everything you own with you.
// The storage did not: `carry` left it out, so it was empty after the first door, and the empty one was then written to the account.
import './helpers/legacy-skills.mjs';
import { ServerWorld } from '../src/net/shards.js';
import { NET_VERSION } from '../src/net/sync.js';
import { rollThread } from '../src/sim/loom.js';
import { MAPS } from '../src/sim/maps.js';
import { geared } from './balance.mjs';
import { same } from './contract/saveloop.mjs';
let pass = 0, fail = 0; const ok = (c, n, x = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + n + '  ' + x); } };
const warn = console.warn; console.warn = () => {};
for (const [cls, lv] of [['warrior', 12], ['archer', 60], ['rogue', 120], ['mage', 200]]) {
  const inbox = [], sw = new ServerWorld({ send: (c, m) => inbox.push(JSON.parse(JSON.stringify(m))), close: () => {}, passcode: 'stun', name: 'T', seed: 3 }), c = { name: 'a' };
  let s = 9; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const save = geared(cls, lv, 4); save.bag = [save.equipped.ring, save.equipped.helm]; save.visited = Object.keys(MAPS).slice(0, 40);
  save.threads = [1, 2, 3, 4].map((i) => rollThread(r, i, { floor: 3 })); save.threadN = 4; save.woven = { q: [1], w: [2], e: [3], r: [4] }; save.luckLeft = 600; save.emberLeft = 300; save.runeLeft = 60;
  sw.message(c, { t: 'hello', v: NET_VERSION, pass: 'stun', name: 'Ann', cls, save, gold: 5000, tickets: 7, stash: { items: [save.equipped.weapon, save.equipped.boots] } });
  for (let i = 0; i < 5; i++) sw.tick();
  const pl = sw.players.get(sw.byConn.get(c)), shot = () => { inbox.length = 0; sw.sendSave(pl, true); return inbox.find((m) => m.t === 'save'); };
  ok(shot().stash.items.length === 2, `${cls}: two pieces in the storage to begin with`);
  // (time runs a little on arrival: a buff's seconds, and what a first visit writes down)
  const moves = /^(save\.(luckLeft|emberLeft|runeLeft|visited|dps|bossDps|merchantCd|merchantId|exp|festival|quests|tut)|online|t)\b/;
  for (const to of ['greenwood', 'fen', 'town', 'keep']) {
    const a = shot(); sw.move(pl, to, null, null); const b = shot(), lost = same(a, b).filter((d) => !moves.test(d));
    ok(pl.copy.world.map.id === to && !lost.length, `${cls} ${lv}: to ${to}, everything came too`, lost.slice(0, 5).join(' | '));
  }
}
console.warn = warn;
console.log(`carry: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
