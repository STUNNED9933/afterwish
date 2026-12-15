// (2.4.2) Brush in place of the lookouts. Ko Ko (14 Dec): players want to read and level their skills on a map full of
// foes without going back to Haven ("it is also exciting to hide from enemies while they are so close by"); (15 Dec):
// "rather than having towers as a safe spot, there should be brushes instead which should give players the hidden status
// the keeps enemies from spotting and attacking them".
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { MAPS, buildMap, BRUSH } from '../src/sim/maps.js';
import { geared } from './balance.mjs';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };

const field = Object.keys(MAPS).filter((id) => !MAPS[id].safe && !MAPS[id].wishkeep && MAPS[id].theme !== 'town');
const counts = field.map((id) => buildMap(id).obstacles.filter((o) => o.kind === 'brush').length);
ok(counts.every((n) => n >= 1) && counts.filter((n) => n >= 3).length >= field.length * 0.9, 'brush on every map out in the world (three on nearly all)', `${counts.filter((n) => n < 3).length} with fewer`);
ok(Object.keys(MAPS).filter((id) => MAPS[id].safe).every((id) => !buildMap(id).obstacles.some((o) => o.kind === 'brush')), 'none in a town');
ok(field.every((id) => !buildMap(id).obstacles.some((o) => o.kind === 'perch')), 'no lookouts left');
ok(JSON.stringify(buildMap('greenwood').obstacles.filter((o) => o.kind === 'brush')) === JSON.stringify(buildMap('greenwood').obstacles.filter((o) => o.kind === 'brush')), 'the same every time (no dice)');
ok(field.every((id) => buildMap(id).obstacles.filter((o) => o.kind === 'brush').every((o) => o.soft)), 'walked into, not round');

const w = new World({ seed: 1, mode: 'explore', cls: 'warrior', save: geared('warrior', 10, 1) });
w.loadMap('greenwood', 'town'); const p = w.player;
const ob = w.obstacles.find((o) => o.kind === 'brush');
const run = (n) => { for (let i = 0; i < n; i++) w.step(CONFIG.TICK); };
p.x = p.px = ob.x + ob.r + 2.5; p.z = p.pz = ob.z;
for (let i = 0; i < 3; i++) w.spawnEnemy(w.enemies[0].type, { x: p.x + 3 + i, z: ob.z + 1, level: 5 });
run(240);
ok(!p.hidden && w.enemies.some((e) => e.aggro && !e.dead), 'out of it: the foes close by have noticed the hero');
w.command({ type: 'move', x: ob.x, z: ob.z }); run(150);
ok(Math.hypot(p.x - ob.x, p.z - ob.z) < 0.6, 'the hero walks right into it (nothing solid)', `${Math.hypot(p.x - ob.x, p.z - ob.z).toFixed(2)} m from its middle`);
ok(p.hidden, 'in it: hidden');
run(Math.ceil((BRUSH.reveal + 1) / CONFIG.TICK)); // (a hero who struck on the way in is seen for a moment)
const hp0 = p.hp;
run(600);
ok(p.hp >= hp0 && !w.enemies.some((e) => e.aggro && !e.dead), 'hidden: they lose the trail and nothing reaches the hero', `${hp0} -> ${p.hp}`);
ok(p.hidden && w.enemies.every((e) => e.dead || Math.hypot(e.x - p.x, e.z - p.z) > 0.5), '...and the hero stays hidden while staying in it');
// a strike from it gives the hero away for a moment
const foe = w.enemies.find((e) => !e.dead);
foe.x = p.x + 1.4; foe.z = p.z; foe.aggro = false; foe.returning = false;
w.hitEnemy(foe, 1, { source: 'basic' }); run(1);
ok(!p.hidden && p.revealT > 0, 'a strike from the brush: seen again', `${p.hidden} ${p.revealT}`);
run(Math.ceil((BRUSH.reveal + 0.2) / CONFIG.TICK));
ok(p.hidden, `...and hidden again ${BRUSH.reveal} s after the last strike`);
w.command({ type: 'move', x: ob.x + ob.r + 4, z: ob.z }); run(200);
ok(!p.hidden, 'out of it again: seen');
console.log(`brush: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
