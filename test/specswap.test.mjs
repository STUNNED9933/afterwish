// (2.15.0) Ko Ko: "the skills should only change when the relevant next job skill is upgraded (at least 1 skill point),
// not when job advanced just like maple". A subclass's own skill on a class key waits for a point on the 2nd Job's tab;
// once learnt it keeps the class skill's rule and strikes harder. A hero who had it before keeps it.
globalThis.__allNew = true; // (2.112.0) every skill of a job at once: how they come one at a time is test/pace.test.mjs's
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { SWAP_UP } from '../src/sim/classskills.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const step = (w) => w.step(CONFIG.TICK);
for (const [cls, spec, base, own] of [['warrior', 'berserker', 'Lunge', 'Rend'], ['rogue', 'assassin', 'Flying Dagger', 'Black Needle'], ['archer', 'windrunner', 'Snap Shot', 'Updraft']]) {
  const w = new World({ seed: 1, mode: 'explore', cls, save: { v: 2, level: 30 } });
  w.player.job1 = true; w.recalcStats(); w.command({ type: 'autoTalents' }); step(w);
  w.player.job2 = true; w.command({ type: 'chooseSpec', id: spec }); step(w);
  ok(w.kit.z.name === base, `${spec}: at the advancement, Z is still ${base}`, w.kit.z.name);
  w.command({ type: 'autoTalents' }); step(w);
  ok(w.kit.z.name === own, `${spec}: with a point in it, ${own}`, w.kit.z.name);
}
{
  const w = new World({ seed: 1, mode: 'explore', cls: 'warrior', save: { v: 2, level: 30 } });
  w.player.job1 = true; w.recalcStats(); w.command({ type: 'autoTalents' }); step(w);
  const lunge = w.abilityDamage('z');
  w.player.job2 = true; w.command({ type: 'chooseSpec', id: 'berserker' }); step(w); w.command({ type: 'autoTalents' }); step(w);
  ok(w.kit.z.launch > 0, 'Rend throws the first it meets into the air, as Lunge did');
  ok(w.abilityDamage('z') >= lunge * (SWAP_UP - 0.05), 'and strikes harder than Lunge', `${Math.round(lunge)} -> ${Math.round(w.abilityDamage('z'))}`);
}
{
  // a hero from before: a subclass and its Z, with no point in it (none could be put there)
  const w0 = new World({ seed: 1, mode: 'explore', cls: 'rogue', save: { v: 2, level: 40 } });
  w0.player.job1 = true; w0.player.job2 = true; w0.recalcStats(); w0.command({ type: 'chooseSpec', id: 'assassin' }); step(w0); w0.command({ type: 'autoTalents' }); step(w0);
  const save = JSON.parse(JSON.stringify(w0.toSave()));
  delete save.swapV; if (save.sk) delete save.sk.assassin_z;
  const w = new World({ seed: 1, mode: 'explore', cls: 'rogue', save });
  ok(w.kit.z.name === 'Black Needle', 'an old hero keeps the subclass\'s Z', w.kit.z.name);
  ok(w.toSave().swapV === 4 /* (2.82.0) the second time, for a path whose S became its own */, '...once: the save remembers it was done');
}
console.log(`spec swap: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
