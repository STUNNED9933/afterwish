// (2.6.7) Red attacks (cannot be parried) for bosses only (sim/redrule.js). Ko Ko, 19 Dec 2026: "light mobs should not
// have red attacks, only bosses should keep their red attacks, and maybe some large heavy mobs with slow attacks".
//   node test/redrule.test.mjs
import { World } from '../src/sim/world.js';
import { ENEMIES } from '../src/sim/defs.js';
import { redKept, softAtk, RED_KEPT } from '../src/sim/redrule.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };
const reds = (id) => (ENEMIES[id].attacks || []).filter((a) => a.parryable === false && a.shape !== 'call');

// ---- the rule, over every enemy
const keptBy = {};
for (const id in ENEMIES) {
  const d = ENEMIES[id];
  for (const a of reds(id)) {
    const kept = redKept({ def: d }, a);
    if (kept) (keptBy[id] = keptBy[id] || []).push(a.name);
    const boss = d.boss || d.ai === 'boss' || d.final || d.wyrm;
    if (boss) ok(kept, `${id}: a boss keeps its red ${a.name}`);
    else if (!d.heavy || d.hp < RED_KEPT.hp) ok(!kept, `${id}: a light enemy's ${a.name} is parryable`);
    else ok(kept === a.windup >= RED_KEPT.windup, `${id}: a heavy enemy keeps only its slow red blows (${a.name}, ${a.windup} s)`);
  }
}
ok(!keptBy.spitter && !keptBy.wolf && !keptBy.imp && !keptBy.stalker && !keptBy.brute, 'Greenwood and early mobs: no red at all', JSON.stringify(Object.keys(keptBy)));
ok(keptBy.golem && keptBy.golem.includes('quake') && keptBy.cairn, 'golems and cairns keep their slow quakes');
ok(redKept({ def: ENEMIES.wolf, field: 'whitehowl' }, ENEMIES.wolf.attacks.find((a) => a.parryable === false)), 'a field boss (The White Howl) keeps red');
const lightKinds = Object.keys(ENEMIES).filter((id) => reds(id).length && !keptBy[id]).length;
ok(lightKinds > 40, `most enemies with red blows lose it (${lightKinds})`);

// ---- the copy
const a = reds('wolf')[0], s = softAtk(a);
ok(s.parryable === true && s.name === a.name && s.windup === a.windup && s.dmg === a.dmg && a.parryable === false, 'the softened blow is the same blow, parryable; the data is unchanged');
ok(softAtk(a) === s, 'made once');

// ---- in play: a wolf's pounce winds up parryable, a golem's quake red
const w = new World({ seed: 5, mode: 'explore', cls: 'warrior', save: { v: 2, cls: 'warrior', level: 40, key: 'warrior', name: 'Tester' } });
w.loadMap('frost', 'keep');
const wolf = w.spawnEnemy('wolf', { x: w.player.x + 4, z: w.player.z, level: 40 });
w.startWindup(wolf, reds('wolf')[0]);
ok(wolf.atk.parryable === true && wolf.tele && wolf.tele.parryable === true, 'a wolf\'s pounce: parryable, and its warning is not red');
const golem = w.spawnEnemy('golem', { x: w.player.x - 4, z: w.player.z, level: 40 });
const quake = reds('golem').find((x) => x.name === 'quake');
w.startWindup(golem, quake);
ok(golem.atk.parryable === false && golem.tele && golem.tele.parryable === false, 'a golem\'s quake: still red');

console.log(`redrule: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
