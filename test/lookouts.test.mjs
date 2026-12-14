// (14 Dec 2026) Lookouts, as MapleStory's ladders: breathing room on a map full of foes. Ko Ko: "while fighting, players
// will want to read and level their skills without having to go all the way back to haven to hide from enemies. In
// maplestory they had ladders ... (it is also exciting to hide from enemies while they are so close by)".
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { MAPS, buildMap } from '../src/sim/maps.js';
import { geared } from './balance.mjs';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };

const field = Object.keys(MAPS).filter((id) => !MAPS[id].safe && !MAPS[id].wishkeep && MAPS[id].theme !== 'town');
const counts = field.map((id) => buildMap(id).obstacles.filter((o) => o.kind === 'perch').length);
ok(counts.every((n) => n >= 1) && counts.filter((n) => n >= 3).length >= field.length * 0.9, 'lookouts on every map out in the world (three on nearly all)', `${counts.filter((n) => n < 3).length} with fewer`);
ok(Object.keys(MAPS).filter((id) => MAPS[id].safe).every((id) => !buildMap(id).obstacles.some((o) => o.kind === 'perch')), 'none in a town');
ok(JSON.stringify(buildMap('greenwood').obstacles.filter((o) => o.kind === 'perch')) === JSON.stringify(buildMap('greenwood').obstacles.filter((o) => o.kind === 'perch')), 'the same every time (no dice)');

const w = new World({ seed: 1, mode: 'explore', cls: 'warrior', save: geared('warrior', 10, 1) });
w.loadMap('greenwood', 'town'); const p = w.player;
const ob = w.obstacles.find((o) => o.kind === 'perch');
const run = (n) => { for (let i = 0; i < n; i++) w.step(CONFIG.TICK); };
p.x = p.px = ob.x + 8; p.z = p.pz = ob.z;
w.command({ type: 'perch', id: ob.id }); run(1);
ok(!p.perch, 'only from its foot');
p.x = p.px = ob.x + 2; p.z = p.pz = ob.z;
for (let i = 0; i < 3; i++) w.spawnEnemy(w.enemies[0].type, { x: ob.x + 3 + i, z: ob.z + 1, level: 5 });
run(90);
ok(w.enemies.some((e) => e.aggro && !e.dead), 'the foes at its foot have noticed the hero');
const hp0 = p.hp;
w.command({ type: 'perch', id: ob.id }); run(1);
ok(p.perch && p.x === ob.x && p.z === ob.z && w.interactable() === ob, 'up it: standing on top');
run(600);
ok(p.hp >= hp0 && !w.enemies.some((e) => e.aggro && !e.dead), 'up there nothing reaches the hero, and they lose interest', `${hp0} -> ${p.hp}`);
ok(p.perch && p.x === ob.x, '...and the hero stays up until they choose to come down');
w.command({ type: 'move', x: ob.x - 9, z: ob.z }); run(1);
ok(!p.perch && p.x < ob.x && Math.hypot(p.x - ob.x, p.z - ob.z) < ob.r + p.radius + 0.5, 'a move climbs down first, on that side');
w.command({ type: 'perch', id: ob.id }); run(1);
w.loadMap('ridge', 'greenwood');
ok(!p.perch, 'a new map: off it');
console.log(`lookouts: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
