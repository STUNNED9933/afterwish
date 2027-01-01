// (gear rework, stage 7, 14 December 2026) The Eternal weapon's ability, freed by a quest line (sim/liberate.js).
// Ko Ko: Eternal passives go, compensated "with special abilities ... like maplestory's liberated weapons".
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { LIB } from '../src/sim/liberate.js';
import { makePiece } from '../src/sim/gear.js';
import { geared } from './balance.mjs';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };
const run = (w, s) => { const evs = []; for (let i = 0; i < Math.round(s * 60); i++) { w.player.hp = w.player.stats.maxHp; w.step(CONFIG.TICK); evs.push(...w.events); w.events.length = 0; } return evs; };
const save = geared('warrior', 200, 6);
const w = new World({ seed: 3, mode: 'explore', cls: 'warrior', save }), p = w.player;
const eternal = Object.assign(makePiece(Math.random, { slot: 'weapon', tier: 200, cls: 'warrior', boss: true }), { eternal: true, level: 1, xp: 0 });
p.equipped.weapon = eternal; w.recalcStats();
ok(p.lib.step === 0 && !w.kit.lib, 'an Eternal weapon at level 1: asleep, no skill');
eternal.level = LIB.level; w.recalcStats();
ok(p.lib.step === 1, 'step one: worn at level 10');
w.loadMap('spire', 'x'); for (const e of w.enemies) e.dead = true;
for (let i = 0; i < LIB.bosses; i++) { const b = w.spawnEnemy('boss', { x: p.x + 4, z: p.z, level: 185 }); w.killEnemy(b); }
ok(p.lib.step === 2 && p.lib.n === LIB.bosses, 'step two: five bosses of level 180 or more with it in hand', JSON.stringify(p.lib));
p.misc.eternalFragment = LIB.fragments - 1;
w.command({ type: 'libFree' }); let evs = run(w, 0.05);
ok(p.lib.step === 2 && evs.some((e) => e.type === 'eternalShort'), 'short of Eternal Fragments: not yet');
p.misc.eternalFragment = LIB.fragments;
w.command({ type: 'libFree' }); evs = run(w, 0.05);
ok(p.lib.step === 3 && p.misc.eternalFragment === 0 && w.kit.lib && w.kit.lib.cd === LIB.cd && w.abilityUnlocked('lib') && evs.some((e) => e.type === 'libStep' && e.step === 3), 'step three: the forge paid, it wakes: a skill of its own, every 2 minutes', w.kit.lib && w.kit.lib.name);
const foe = w.spawnEnemy('grunt', { x: p.x + 3, z: p.z, level: 200 }); foe.maxHp = foe.hp = 1e15; foe.state = 'recover'; foe.t = 1e9;
w.command({ type: 'cast', sure: true, slot: 'lib', x: foe.x, z: foe.z }); run(w, 0.5);
ok(foe.hp < 1e15 && p.cd.lib > LIB.cd - 2, 'it strikes, and waits its two minutes');
const again = new World({ seed: 1, mode: 'explore', cls: 'warrior', save: JSON.parse(JSON.stringify(w.toSave())) });
ok(again.player.lib.step === 3 && again.kit.lib, 'woken for good (saved)');
again.player.equipped.weapon = makePiece(Math.random, { slot: 'weapon', tier: 180, cls: 'warrior' }); again.recalcStats();
ok(!again.kit.lib, 'without an Eternal weapon in hand, no skill');
console.log(`liberate: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
