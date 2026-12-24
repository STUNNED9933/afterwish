// (2.14.0, 2.14.23) Packs: three to a spawn up to level 180; below level 20 the two followers are never a kind that
// cannot be parried at all (the Fen's Stalkers), the leader stays what it was.
import { World } from '../src/sim/world.js';
import { ENEMIES } from '../src/sim/defs.js';
import { CONFIG } from '../src/config.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const hard = (t) => ENEMIES[t].attacks && ENEMIES[t].attacks.every((a) => a.parryable === false);
ok(hard('stalker'), 'a Stalker cannot be parried at all (the case this is about)');
const w = new World({ seed: 1, mode: 'explore', cls: 'rogue', save: { v: 2, level: 10 } });
w.loadMap('fen', 'town');
const fen = w.enemies.filter((e) => e.pack);
ok(fen.length >= 30, 'the Fen has packs', fen.length);
ok(fen.some((e) => e.packLead && e.type === 'stalker'), 'a Stalker still leads some');
ok(!fen.some((e) => !e.packLead && hard(e.type)), 'no follower there is all-unparryable', fen.filter((e) => !e.packLead && hard(e.type)).map((e) => e.type).join());
w.loadMap('ridge', 'town');
ok(w.enemies.some((e) => e.pack && !e.packLead && e.type === 'stalker'), 'from level 20 a Stalker can follow too');
ok(CONFIG.PACK.gentle === 20, 'the line is level 20');
{ // (2.51.1) a fight is heard: with a pack down to its last, the nearest pack within reach comes to see. Not on a new hero, one badly hurt, or one nobody is playing
  const go = (level, set = () => {}) => {
    const w = new World({ seed: 3, mode: 'explore', cls: 'archer', save: { v: 2, level } }); w.loadMap('ridge', 'greenwood'); const p = w.player; for (let i = 0; i < 150; i++) w.step(CONFIG.TICK); // (they have all risen)
    const camp = w.camps.find((c) => c.slots.length === 3 && c.slots.every((s) => s.id != null) && w.camps.some((d) => d !== c && d.slots.length === 3 && Math.hypot(d.def.x - c.def.x, d.def.z - c.def.z) < 22));
    p.x = p.px = camp.def.x + 3; p.z = p.pz = camp.def.z; p.hp = p.stats.maxHp; p.idleT = 0; for (const e of w.enemies) e.aggro = false; set(w, p); w.events.length = 0;
    const ids = camp.slots.map((s) => s.id); for (const id of ids) w.hitEnemy(w.enemyById(id), 1e9, { source: 'q' });
    const heard = w.events.filter((e) => e.type === 'heard'), came = w.enemies.filter((e) => !e.dead && e.aggro && e.calledAt != null);
    return { w, p, heard, came };
  };
  const a = go(24);
  ok(a.heard.length >= 1 && a.came.length === 3, 'the next pack, all three, comes', `${a.heard.length} calls, ${a.came.length} came`);
  const e = a.came[0], d0 = Math.hypot(e.x - a.p.x, e.z - a.p.z); for (let i = 0; i < 60 * 3; i++) { a.p.hp = a.p.stats.maxHp; a.p.autoAttack = false; a.w.step(CONFIG.TICK); }
  ok(e.dead || Math.hypot(e.x - a.p.x, e.z - a.p.z) < d0 - 3, '...and walks to the hero');
  ok(!go(6).came.length, 'a new hero is left alone');
  ok(!go(24, (w, p) => { p.hp = p.stats.maxHp * 0.2; }).came.length, 'and one badly hurt');
  ok(!go(24, (w, p) => { p.idleT = 20; }).came.length, 'and one nobody is playing: monsters never walk up to be hunted by themselves');
}
console.log(`packs: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
