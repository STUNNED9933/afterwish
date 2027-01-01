// (1.74.23) The Practice Yard (sim/practice.js): a world of its own, never saved; no waves; what is asked for comes in.
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { practiceSave, practiceBosses, PRACTICE } from '../src/sim/practice.js';
import { JOBS } from '../src/sim/jobs.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const run = (w, secs) => { for (let i = 0; i < Math.round(secs * 60); i++) { w.step(CONFIG.TICK); w.events.length = 0; } };
const real = { cls: 'warrior', level: 37, spec: 'bulwark', ranks: { q: 3 }, gold: 1234 };
const copy = practiceSave(real, 'warrior', 'samurai');
ok(copy !== real && real.level === 37 && real.spec === 'bulwark' && copy.level === PRACTICE.level && copy.spec === 'samurai' && copy.ranks.q === 3 && copy.ranks.b3 === 1, "the yard's hero is a copy: at least level 100, every skill at least rank one; the save itself is untouched");
const w = new World({ seed: 7, mode: 'arena', cls: 'warrior', save: practiceSave(real, 'warrior', 'bulwark'), practice: true, castTimes: true }), p = w.player;
run(w, 30);
ok(w.practice && w.enemies.length === 0 && w.wave.n === 0, 'no waves come in the yard, however long you stand there');
w.command({ type: 'practice', do: 'dummy' }); w.command({ type: 'practice', do: 'pack' }); w.command({ type: 'practice', do: 'elite' });
const boss = practiceBosses().find(([k]) => k === 'boss');
w.command({ type: 'practice', do: 'boss', boss: 'boss' }); run(w, 0.1);
ok(boss && w.enemies.some((e) => e.type === 'training_dummy') && w.enemies.filter((e) => ['grunt', 'knight', 'brute'].includes(e.type)).length >= 6 && w.enemies.some((e) => e.type === 'boss'), 'the dummy, five foes, an elite and any boss come in when asked', w.enemies.map((e) => e.type).join(','));
run(w, 8);
ok(p.hp === p.stats.maxHp && !p.dead, 'taking no damage (on by default): their blows land on nothing');
w.command({ type: 'practice', do: 'god', on: false }); run(w, 12);
ok(!p.dead && w.player === p && !w.gameOver, 'with damage on, a fallen hero is up again at once (no defeat, no going home)');
w.command({ type: 'practice', do: 'clear' }); run(w, 0.1);
ok(w.enemies.length === 0, 'Clear empties the yard');
w.command({ type: 'practice', do: 'noCd', on: true }); p.cd.q = 0; p.castLock = 0;
w.command({ type: 'cast', sure: true, slot: 'q', x: p.x + 3, z: p.z }); run(w, 0.8); // (2.105.0: half a second between two Qs, in the yard too)
ok(Object.values(p.cd).every((v) => v === 0), 'no cooldowns: every skill is ready again at once');
w.command({ type: 'practice', do: 'spec', id: 'samurai' }); run(w, 0.1);
ok(p.spec === 'samurai' && w.kit.b2 && w.kit.b2.name === 'Quiet Sheath', 'any subclass of the class at a click, free', p.spec); // (2.15.4) Quiet Sheath is on F (b2) now
w.command({ type: 'practice', do: 'job', on: true }); run(w, 0.1);
ok(!JOBS.samurai || (p.job && p.job.samurai && w.mods.job === 'samurai'), 'its job advancement on at a click');
w.command({ type: 'practice', do: 'form' }); run(w, 0.1);
ok(!!p.form, 'and its form at a click');
const plain = new World({ seed: 7, mode: 'arena', cls: 'warrior', save: { cls: 'warrior', level: 10 } });
plain.command({ type: 'practice', do: 'boss', boss: 'boss' }); run(plain, 0.1);
ok(!plain.practice && !plain.enemies.some((e) => e.type === 'boss'), 'outside the yard the requests do nothing');
{ // (1.74.26) the dummy where it is asked for (inside the yard), every rank at once, Dimension Step on request
  const y = new World({ seed: 7, mode: 'arena', cls: 'warrior', save: practiceSave({ cls: 'warrior', level: 50 }, 'warrior', 'bulwark'), practice: true, castTimes: true }), q = y.player;
  run(y, 0.5);
  y.command({ type: 'practice', do: 'dummy', x: 5.1, z: -0.8 }); y.command({ type: 'practice', do: 'dummy', x: 90, z: 0 }); run(y, 2);
  const ds = y.enemies.filter((e) => e.type === 'training_dummy');
  ok(ds.length === 2 && Math.abs(ds[0].x - 5.1) < 0.05 && Math.abs(ds[0].z + 0.8) < 0.05, 'the dummy stands where the cursor was (and stays there)', ds.map((e) => `${e.x.toFixed(1)},${e.z.toFixed(1)}`).join(' '));
  ok(ds[1] && Math.hypot(ds[1].x, ds[1].z) <= y.radius - 1.4, 'asked for beyond the edge, it stands just inside');
  y.command({ type: 'practice', do: 'ranks', n: 5 }); run(y, 0.1);
  ok(['q', 'w', 'e', 'r'].every((k) => q.ranks[k] === 5), 'every skill at its most rank at once', JSON.stringify(q.ranks));
  ok(!y.limitOpen(), 'Dimension Step is shut in the yard until asked for');
  y.command({ type: 'practice', do: 'limit', on: true }); run(y, 0.1);
  ok(y.limitOpen() && q.limit === 100, 'asked for, it opens with its gauge full');
}
console.log(`practice yard: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
