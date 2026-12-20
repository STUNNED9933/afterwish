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
console.log(`packs: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
