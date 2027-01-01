// (2.77.0) node test/dream.test.mjs: the dream's crowd and the skill each path is told to sweep it with (ui/opening.js, sim/opening.js). On its own, for test/opening.test.mjs opens skills the old way and the dream does not.
import { dreamFoes, dreamArea, DREAM_WAVES } from '../src/sim/opening.js';
import { practiceSave } from '../src/sim/practice.js';
import { SPECS } from '../src/sim/talents.js';
import { World } from '../src/sim/world.js';
let pass = 0, fail = 0; const ok = (c, n, x = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + n + '  ' + x); } };
ok(DREAM_WAVES.length === 3, 'a few, a crowd, and everything');
for (const s of Object.keys(SPECS)) {
    { // (2.77.0) the crowd close in: one press of the path's own sweep takes most of it. Ko Ko: "A ... is useful for clearing large clumps of mobs suited for that tutorial"
      const w = new World({ mode: 'arena', practice: true, castTimes: true, cls: SPECS[s].cls, seed: 4, save: practiceSave({}, SPECS[s].cls, s) }), p = w.player; w.manaCost = () => 0; w.practice.god = true; w.enemies.length = 0; dreamFoes(w, 1); p.autoAttack = false;
      for (let i = 0; i < 78; i++) { w.step(1 / 60); w.events.length = 0; } const all = w.enemies.filter((e) => !e.dead), f = all.slice().sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
      w.command({ type: 'cast', sure: true, slot: dreamArea(w), x: f.x, z: f.z }); for (let i = 0; i < 120; i++) { p.targetId = null; w.step(1 / 60); w.events.length = 0; }
      const down = all.filter((e) => e.dead).length; ok(down >= 7, `${s}: one sweep takes at least half the crowd`, `${down} of ${all.length} with ${dreamArea(w)}`); }
}
console.log(`dream: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
