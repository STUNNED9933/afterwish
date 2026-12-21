// (2.16.8) Tailwind Trail (the Windrunner's first Enlightenment skill): a gust carries her, then the wind follows her; its
// bonus only while she runs. Ko Ko: "it goes against his theme of constantly moving".
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { geared } from './balance.mjs';
let pass = 0, fail = 0;
const ok = (c, name, info = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (info ? '  ' + info : '')); } };
const T = CONFIG.TICK;
const w = new World({ seed: 5, mode: 'explore', cls: 'archer', save: geared('archer', 150, 5) });
w.step(T); w.command({ type: 'chooseSpec', id: 'windrunner' }); w.step(T); w.command({ type: 'autoTalents' }); w.step(T);
w.loadMap('greenwood', 'town'); for (let i = 0; i < 100; i++) w.step(T);
const p = w.player; p.arriveT = 0;
ok(w.kit.en1 && w.kit.en1.name === 'Tailwind Trail', 'the Windrunner has Tailwind Trail', w.kit.en1 && w.kit.en1.name);
const x0 = p.x, z0 = p.z;
p.cd.en1 = 0; w.castAbility('en1', p.x + 10, p.z);
for (let i = 0; i < 20; i++) w.step(T);
ok(Math.hypot(p.x - x0, p.z - z0) > 4, 'a gust carries her along her aim', Math.hypot(p.x - x0, p.z - z0).toFixed(1));
const R = (w.enlZones || []).find((z) => z.kind === 'road');
ok(R && R.trail, 'the wind follows her (a trail)');
for (let i = 0; i < 90; i++) w.step(T); // (standing: the trail runs down to where she stands)
ok(R.run < 1.5, 'standing still: the wind drops', R.run);
w.command({ type: 'move', x: p.x - 12, z: p.z }); for (let i = 0; i < 45; i++) w.step(T);
ok(R.run >= 1.5 && Math.hypot(R.ex - p.x, R.ez - p.z) < 0.6, 'running: the trail is the path she ran, to where she is (a step behind)', R.run.toFixed(1));
ok(R.until - w.time > 5, 'it lasts 8 seconds from the cast');
console.log(`trail: ${pass} passed, ${fail} failed`);
if (fail) process.exitCode = 1;
