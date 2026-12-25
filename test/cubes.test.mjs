// (14 Dec 2026) Potential on every piece Rare and up, rolled with cubes of several kinds; flames rolled whole. Ko Ko: "can we
// move the stat reroll to potential lines, that can be rerolled randomly with cubes? ... so no more rerolling each stat
// line"; "different types of cubes, only strong weekly/ monthly bosses gives cubes for rarity above mythic (immortal,
// eternal). Crafting the cubes should also be difficult"; flames "like maplestory ... for the specific level gear".
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { CUBES, SEALED, CUBE_PAY, CUBE_CRAFT, POT_GRADES, POT_MAX, rollPotential, cubeCount, canPotential } from '../src/sim/potentials.js';
import { makePiece, flameBlock, SAND_MAX_TIER, flameParts } from '../src/sim/gear.js';
import { makeRng } from '../src/sim/rng.js';
import { geared } from './balance.mjs';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };

ok(POT_MAX === 5 && POT_GRADES[4].name === 'Immortal' && POT_GRADES[5].name === 'Eternal', 'five grades: Rare, Epic, Mythic, Immortal, Eternal');
ok(CUBES.prism.max === 2 && CUBES.wishglass.max === 3 && CUBES.starlit.max === 4 && CUBES.aeon.max === 5, 'each cube reaches its own grade and no further');
{
  const rng = makeRng(3), it = { rv: 5, slot: 'helm', rarity: 3 };
  for (let i = 0; i < 400; i++) rollPotential(it, rng, null, CUBES.prism.max);
  ok(it.pot.g === 2, 'four hundred Dull Prisms: Epic, never past it', JSON.stringify(it.pot.g));
  for (let i = 0; i < 400; i++) rollPotential(it, rng, null, CUBES.wishglass.max);
  ok(it.pot.g === 3, '...and Wishglass then takes it to Mythic, never past it');
}
const pays = (kind) => Object.values(CUBE_PAY[kind]).flat().map(([id]) => id);
ok(!pays('daily').some((id) => (CUBES[id] || SEALED).max > 3) && pays('weekly').includes('starlit') && CUBE_PAY.weekly.hard.some(([id]) => id === 'aeon'), 'only the weekly bosses give the cubes that go past Mythic (Aeon only on Hard)');
ok(!CUBE_CRAFT.starlit && !CUBE_CRAFT.aeon && CUBE_CRAFT.prism.ore >= 40 && CUBE_CRAFT.wishglass.prisms >= 8, 'the forge makes only the two lower cubes, and dearly');
{
  const save = geared('rogue', 130, 5);
  const w = new World({ seed: 5, mode: 'explore', cls: 'rogue', save }), p = w.player;
  const it = makePiece(makeRng(9), { slot: 'helm', tier: 120, cls: 'rogue', boss: true });
  p.equipped.helm = it; w.recalcStats();
  ok(canPotential(it), 'a boss piece of tier 120 can carry a Potential', `rarity ${it.rarity}`);
  w.command({ type: 'potRoll', slot: 'helm', cube: 'prism' }); w.step(CONFIG.TICK);
  ok(!it.pot, 'no Dull Prism: nothing happens');
  p.cubes.prism = 2;
  w.command({ type: 'potRoll', slot: 'helm', cube: 'prism' }); w.step(CONFIG.TICK);
  ok(it.pot && it.pot.g === 1 && p.cubes.prism === 1, 'a Dull Prism gives it a Rare Potential, and is used');
  it.pot.g = 3;
  w.command({ type: 'potRoll', slot: 'helm', cube: 'prism' }); w.step(CONFIG.TICK);
  ok(p.cubes.prism === 1 && w.events.some((e) => e.type === 'potNo'), 'a Dull Prism will not touch a Mythic piece (and is not used)');
  // the forge
  // (2.56.0) at Mira's bench, in the hero's own Wishkeep (Ko Ko: "crafting gear also should only be done through the crafting profession")
  p.misc.ore120 = 40; p.misc.coin = 20; p.gold = 3e6;
  w.command({ type: 'craftCube', id: 'prism', tier: 120 }); w.step(CONFIG.TICK);
  ok(cubeCount(p, 'prism') === 1 && p.misc.ore120 === 40, 'no cube is made out on the road');
  w.loadMap('wishkeep', 'town'); w.step(CONFIG.TICK); p.keep.settlers.maren = p.keep.settlers.maren || { at: 1 }; p.keep.crafts.glass.lvl = 10;
  w.command({ type: 'craftCube', id: 'prism', tier: 120 }); w.step(CONFIG.TICK);
  ok(cubeCount(p, 'prism') === 2 && p.misc.ore120 === 0 && p.misc.coin === 17, 'a Dull Prism made: 40 Ore of 100 or more, 3 Boss Coins, gold', JSON.stringify(p.cubes));
  p.cubes.prism = 8;
  w.command({ type: 'craftCube', id: 'wishglass' }); w.step(CONFIG.TICK);
  ok(p.cubes.prism === 0 && p.wishglass === 1 && p.misc.coin === 5, 'a Wishglass from eight Dull Prisms and 12 Boss Coins');
  w.command({ type: 'craftCube', id: 'starlit' }); w.step(CONFIG.TICK);
  ok(!p.cubes.starlit, 'a Starlit Prism cannot be made');
  const again = new World({ seed: 5, mode: 'explore', cls: 'rogue', save: JSON.parse(JSON.stringify(w.toSave())) });
  p.cubes.aeon = 3; const sv = new World({ seed: 5, mode: 'explore', cls: 'rogue', save: JSON.parse(JSON.stringify(w.toSave())) });
  ok(again.player.wishglass === 1 && sv.player.cubes.aeon === 3, 'cubes kept in the save');
}
{
  const hi = makePiece(makeRng(2), { slot: 'chest', tier: 160, cls: 'mage' }), lo = makePiece(makeRng(2), { slot: 'chest', tier: 140, cls: 'mage' });
  ok(flameBlock(hi, 'sand') && !flameBlock(hi, 'starfire') && !flameBlock(lo, 'sand'), `Recasting Sand on gear of ${SAND_MAX_TIER} and below; Starfire on any`);
  const parts = flameParts(lo), sum = Object.values(parts).reduce((n, o) => n + o.v, 0);
  ok(lo.flames.length === 0 || sum > 0, 'each stat\'s flame part is known, to show as a coloured +');
}
console.log(`cubes: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
