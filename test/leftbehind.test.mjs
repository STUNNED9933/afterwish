// (2.77.2) What a hero set down stays on the map it was set down on. Ko Ko: "after leaving the map, the 3 fold sigil persists even after 6 seconds, and even in the same coordinates on
// different map". Online the page kept whatever the server had last said of the hero and never said was over. Every hero throws everything they have, then walks through a door.
import './helpers/legacy-skills.mjs';
import { World } from '../src/sim/world.js';
import { SPECS } from '../src/sim/talents.js';
import { CLASSES } from '../src/sim/classes.js';
import { ServerWorld } from '../src/net/shards.js';
import { NET_VERSION, applySnapshot, receiveSnapshot } from '../src/net/sync.js';
import { geared } from './balance.mjs';
let pass = 0, fail = 0; const ok = (c, n, x = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + n + '  ' + x); } };
const warn = console.warn; console.warn = () => {};
const KEYS = ['q', 'w', 'e', 'r', 'z', 'x', 'c', 'a', 's', 'd', 'f', 'b1', 'b2', 'b3', 'en1', 'en2'];
/** Anything of a hero's that holds a place (or a list of places) on the ground. */
const placed = (p) => Object.keys(p).filter((k) => { const v = p[k]; if (!v || typeof v !== 'object' || /^(cd$|ranks$|mpUntil|moveTarget|chase|trail|nav|line|path|still|equipped|bag|quests|appearance|best|visited|signs|combat|down|kin|pet|fish|keep|stash|threads|run|spirit)/i.test(k)) return false; return ['x', 'ax', 'tx'].some((q) => typeof v[q] === 'number') || (Array.isArray(v.pts) && v.pts.length) || (Array.isArray(v) && v[0] && typeof v[0] === 'object' && ('x' in v[0] || 'ax' in v[0])); });
for (const [spec, S] of Object.entries(SPECS)) {
  if (!CLASSES[S.cls]) continue;
  const w = new World({ seed: 4, mode: 'explore', cls: S.cls, save: geared(S.cls, 120, 5) });
  for (const c of [{ type: 'chooseSpec', id: spec }, { type: 'autoTalents' }]) { w.command(c); w.step(1 / 60); }
  w.loadMap('spire', null); const had = new Set();
  for (let i = 0; i < 60 * 12; i++) { const p = w.player; p.hp = p.stats.maxHp; p.mp = 9999; if (i % 11 === 0) { const e = w.enemies.find((q) => !q.dead); w.command({ type: 'cast', sure: true, slot: KEYS[(i / 11) % KEYS.length], x: p.x + 4, z: p.z + ((i / 11) % 3) * 2 }); for (const k in p.cd) p.cd[k] = 0; } w.step(1 / 60); w.events.length = 0; for (const k of placed(p)) had.add(k); }
  for (const slot of KEYS) { w.command({ type: 'cast', sure: true, slot, x: w.player.x + 3, z: w.player.z }); w.step(1 / 60); }
  w.loadMap('town', null); w.step(1 / 60); const left = placed(w.player).filter((k) => k !== 'whale' || Math.hypot(w.player.whale.x - w.player.x, w.player.whale.z - w.player.z) > 4); // (2.102.0) her whale comes with her, and is beside her there
  ok(!left.length, `${spec}: nothing of theirs is carried to the next map`, `${left.join(', ')} (seen while fighting: ${[...had].join(', ')})`);
}
{ // the page of somebody playing online
  const got = [], sw = new ServerWorld({ send: (c, m) => got.push(JSON.parse(JSON.stringify(m))), close: () => {}, passcode: 'stun', name: 'T', seed: 3 }), c = {};
  const save = geared('mage', 40, 4); sw.message(c, { t: 'hello', v: NET_VERSION, pass: 'stun', name: 'Ann', cls: 'mage', save, gold: 0, tickets: 0 });
  const page = new World({ seed: 1, mode: 'explore', cls: 'mage', save: geared('mage', 40, 4) }), pl = sw.players.get(sw.byConn.get(c)), hero = () => { const w = pl.copy.world, h = w.heroByPid(pl.pid); return w.as(h, (p) => p); };
  const run = (n) => { for (let i = 0; i < n; i++) { got.length = 0; sw.tick(); for (const m of got) { const snap = m.t === 'snap' ? m.snap || m.s || m : m.snap; if (snap && snap.me !== undefined) { if (receiveSnapshot(page, snap)) applySnapshot(page, snap, 1); } } } };
  run(20); const t = () => pl.copy.world.time;
  hero().sigilWalls = { slot: 's', dmg: 1, pts: [[1, 1], [4, 1], [2, 4]], until: t() + 3, hit: {}, el: 'ice' }; hero().snare = { slot: 'x', x: 2, z: 2, eid: null, until: t() + 5 };
  run(6); ok(!!page.player.sigilWalls, 'online: the page shows the triangle', JSON.stringify(Object.keys(page.netCache || {})));
  sw.move(pl, 'greenwood', null, null); run(20);
  ok(!page.player.sigilWalls && !page.player.snare, 'online: and not after a door', JSON.stringify([page.player.sigilWalls, page.player.snare]));
}
console.warn = warn;
console.log(`leftbehind: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
