// (2.126.1) Nobody runs on the spot (render/pace.js): legs go when the body goes, at the speed it goes.
import { paceOf, legSpeed } from '../src/render/pace.js'; import fs from 'node:fs';
let pass = 0, fail = 0; const ok = (c, m, x = '') => { if (c) pass++; else { fail++; console.log('FAIL', m, x); } }; const dt = 1 / 60;
{ const v = {}; let x = 0; paceOf(v, 0, 0, dt); let n = 0; while (!paceOf(v, (x += 6 * dt), 0, dt).going && n < 30) n++; ok(n <= 1, 'a hero who sets off has his legs going by the next frame', n); for (let i = 0; i < 30; i++) paceOf(v, (x += 6 * dt), 0, dt); ok(legSpeed(v.paceAt, 6) === 6, 'and runs at his own speed'); n = 0; while (paceOf(v, x, 0, dt).going && n < 60) n++; ok(n < 20, 'held by a wall he stops running within a third of a second', n); }
{ const v = {}; let on = 0, x = 0; for (let i = 0; i < 600; i++) { x += (i % 7 < 3 ? 1 : -0.75) * 0.006; if (paceOf(v, x, 0, dt, 4.6).going) on++; } ok(on === 0, 'jostled in a crowd: no run', on); }
{ const v = {}; let x = 0, P; for (let i = 0; i < 60; i++) P = paceOf(v, (x += 2 * dt), 0, dt, 5); ok(P.going && Math.abs(legSpeed(P, 5) - 2) < 0.1, 'slowed to 2 m a second: legs at 2', legSpeed(P, 5)); for (let i = 0; i < 5; i++) P = paceOf(v, 40, 40, dt, 5); ok(P.pace < 3, 'put somewhere else: not a sprint', P.pace); }
{ const v = {}; let x = 0, P; for (let i = 0; i < 60; i++) P = paceOf(v, (x += 0.5 * dt), 0, dt, 0.8); ok(P.going, 'a slow thing walks too'); }
{ const s = fs.readFileSync(new URL('../src/render/renderer.js', import.meta.url), 'utf8'); ok(!/moving: e\.moving \|\||moving: a\.moving[ ,&]/.test(s) && (s.match(/paceOf\(/g) || []).length >= 3, 'the hero, the friends, the locals and the enemies all go by it'); }
console.log(`pace: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
