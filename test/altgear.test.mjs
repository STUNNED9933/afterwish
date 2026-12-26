// (2.67.0) Gear for the account's other characters (sim/altgear.js): on top of the hero's own, for a class it has, at a level it can wear, straight to the storage.
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { ALT, altFor, altPiece, stashBetter } from '../src/sim/altgear.js';
import { classBound } from '../src/sim/gear.js';
import { STASH_SIZE } from '../src/sim/gearsources.js';
import { makeRng } from '../src/sim/rng.js';

let passed = 0, failed = 0;
const ok = (c, what, more = '') => { if (c) passed++; else { failed++; console.log('FAIL', what, more); } };
const hero = (extra = {}) => { const w = new World({ seed: 9, mode: 'explore', cls: 'warrior', save: Object.assign({ v: 2, level: 140, cls: 'warrior', spec: 'samurai', path: 'samurai' }, extra) }); w.player.fellows = { archer: 62, mage: 20 }; w.events = []; return w; };
{
  const rng = makeRng(5), n = { archer: 0, mage: 0, rogue: 0, warrior: 0 }; let bad = 0;
  for (let i = 0; i < 4000; i++) {
    const who = altFor(rng, 'warrior', { archer: 62, mage: 20 }), it = altPiece(rng, who, 140); n[who.cls]++;
    if (it.alt !== who.cls || (it.cls && it.cls !== who.cls) || (!who.level && !classBound(it.slot, it.tier)) || (who.level && it.tier > who.level + ALT.ahead)) bad++;
  }
  ok(!bad, 'each is of its class, and of a tier its character may wear within nine levels', bad);
  ok(!n.warrior && n.archer > n.rogue * 3 && n.mage > n.rogue * 3 && n.rogue > 100, 'mostly for the classes the account plays, now and then for one it does not', JSON.stringify(n));
  ok(altFor(rng, 'warrior', {}).level === null, 'a player with one character finds them too, for a class to try');
}
{
  const w = hero(), p = w.player, bag = p.bag.length, orig = ALT.boss; ALT.boss = 1;
  for (let i = 0; i < 60; i++) { w.ticks += 7; w.altDrop('boss', 140, { boss: true }); }
  const it = p.stash.items, keys = it.map((o) => `${o.alt} ${o.slot}`);
  ok(p.bag.length === bag && it.length > 3 && it.every((o) => o.alt && o.alt !== 'warrior'), 'they go to the storage, never the bag', it.length);
  ok(new Set(keys).size === keys.length && it.length <= 18, 'one of each class and slot is kept, so the storage does not fill with them', keys.join());
  ok(w.events.some((e) => e.type === 'altGear' && e.hero === w.cur.pid), 'and it is said');
  // a player's own things in the storage are left alone, and room is left
  const q = hero().player; ok(q !== p, 'another');
  const f = hero(); f.player.stash = { items: Array.from({ length: STASH_SIZE - ALT.room }, (_, i) => ({ ...it[0], id: 'k' + i, alt: undefined })) };
  for (let i = 0; i < 20; i++) { f.ticks += 7; f.altDrop('boss', 140); }
  ok(f.player.stash.items.length === STASH_SIZE - ALT.room && f.player.stash.items.every((o) => !o.alt), 'a storage nearly full of your own takes no more');
  ALT.boss = orig;
  // saved with the rest, and taken out by whom it fits
  const back = JSON.parse(JSON.stringify(p.stash)).items.find((o) => o.cls === 'archer' && o.slot === 'weapon');
  const a = new World({ seed: 2, mode: 'explore', cls: 'archer', save: { v: 2, level: 75, cls: 'archer' } });
  ok(back && stashBetter(back, a.player, 'archer', null) && !stashBetter(back, { ...a.player, level: 5 }, 'archer', null) && !stashBetter(back, a.player, 'mage', null), 'better for the archer it was made for, not below its level, and not a mage\'s');
}
{
  const w = hero(); w.trial = { any: true }; const n = w.player.stash.items.length;
  for (let i = 0; i < 50; i++) { w.ticks++; w.altDrop(1, 100); }
  ok(w.player.stash.items.length === n, 'none in a trial');
}
{
  // a boss that pays its pieces pays them all the same: the hero's own are not fewer
  const w = hero(), own = []; let alt = 0;
  for (let k = 0; k < 40; k++) { w.player.bossDay = null; w.loot = []; w.ticks += 13; w.events = []; w.dropSourced({ type: 'x' + k, def: { boss: true, name: 'B' }, level: 140, x: 0, z: 0 }); own.push(w.loot.length); alt += w.events.filter((e) => e.type === 'altGear').length; }
  ok(own.every((n) => n >= 1) && w.loot.every((l) => l.item.cls === 'warrior' || !l.item.cls), 'the hero\'s own pieces drop as before', own.join());
  ok(alt >= 3, 'and some of them bring one for another character', alt);
}
console.log(`altgear: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
