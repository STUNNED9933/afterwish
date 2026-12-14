// (1.71.5) The Ley Mage puts her circle away: Ley Circle pressed again while it is coming back (sim/world.js castAbility).
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const w = new World({ seed: 9, mode: 'explore', cls: 'mage', save: { v: 2, level: 100 } });
w.command({ type: 'chooseSpec', id: 'leymage' }); for (let i = 0; i < 4; i++) w.step(CONFIG.TICK);
const p = w.player, run = (secs) => { const evs = []; for (let i = 0; i < Math.round(secs * 60); i++) { w.step(CONFIG.TICK); evs.push(...w.events); w.events.length = 0; } return evs; };
const slot = Object.keys(w.kit).find((k) => w.kit[k] && w.kit[k].type === 'leycircle');
const step = Object.keys(w.kit).find((k) => w.kit[k] && w.kit[k].type === 'leystep');
ok(slot && step, 'the Ley Mage has Ley Circle and Ley Step', JSON.stringify([slot, step]));
p.cd[slot] = 0; p.castLock = 0; w.command({ type: 'cast', slot, x: p.x, z: p.z }); run(1);
ok(p.ley && p.ley.t > 0 && p.cd[slot] > 0, 'Ley Circle draws her circle, and comes back in a while', JSON.stringify(p.ley));
const x0 = p.x; p.x = p.px = p.x + 20; p.castLock = 0; p.cd[step] = 0; w.command({ type: 'cast', slot: step, x: p.x + 8, z: p.z }); run(0.5);
ok(Math.abs(p.x - x0) < p.ley.r + 0.5, 'with the circle up, Ley Step out of it blinks her back into it', `${p.x} ${x0}`);
p.castLock = 0; w.command({ type: 'cast', slot, x: p.x, z: p.z }); const e1 = run(0.3);
ok(!p.ley && e1.some((e) => e.type === 'leyOff'), 'pressed again while it is coming back: the circle is put away', JSON.stringify(e1.map((e) => e.type)));
const x1 = p.x; p.castLock = 0; p.cd[step] = 0; w.command({ type: 'cast', slot: step, x: p.x + 8, z: p.z }); run(0.5);
ok(p.x > x1 + 5, 'and Ley Step blinks where she aims again', `${x1} -> ${p.x}`);
console.log(`ley circle: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
