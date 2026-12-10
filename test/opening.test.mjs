// (1.73) The opening (src/sim/opening.js, src/ui/opening.js): a short first scene that teaches moving, the gift,
// parrying, dodging a red blow, a fight, a potion, the world's rule, the Wishkin and the first quest.
// Ko Ko: "the opening goal is just to help new players get into the game easier".
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { MAPS } from '../src/sim/maps.js';
import { QUESTS } from '../src/sim/story.js';
import * as O from '../src/sim/opening.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
{
  const w = new World({ seed: 7, mode: 'explore', cls: 'warrior', save: null }), p = w.player;
  for (let i = 0; i < 4; i++) w.step(CONFIG.TICK);
  O.openingWorld(w); p.autoAttack = false;
  ok(w.map.safe === false && MAPS.town.safe === true && p.wishkin, 'Haven is a copy that can be fought in (the real map stays safe), and the Wishkin is with you');
  const g = O.openingGift(w);
  ok(g && g.gift === 'bram' && g.rarity === 1 && p.bag.includes(g), "Bram's gift: a Fine weapon in the bag", g && g.name);
  w.command({ type: 'equip', index: p.bag.indexOf(g) }); w.step(CONFIG.TICK);
  ok(p.equipped.weapon && p.equipped.weapon.gift === 'bram', 'it can be equipped');
  p.x = p.px = 7.5; p.z = p.pz = -4;
  const e = O.openingSpar(w, 'parry'); let parried = 0, hp0 = p.hp, at = 0;
  for (let i = 0; i < 60 * 12; i++) {
    w.step(CONFIG.TICK);
    for (const v of w.events) { if (v.type === 'windup' && v.id === e.id && v.attack === 'tap') at = w.time + 1.3 - 0.18; if (v.type === 'parry') parried++; }
    w.events.length = 0;
    if (at && w.time >= at) { w.command({ type: 'parry' }); at = 0; }
  }
  ok(parried >= 3 && p.hp >= hp0 - 1, "the golem's pale blows can all be parried", `parried ${parried}, hp ${Math.round(hp0)} -> ${Math.round(p.hp)}`);
  O.openingSpar(w, 'dodge'); const hpB = p.hp; let reds = 0;
  for (let i = 0; i < 60 * 8; i++) {
    w.step(CONFIG.TICK);
    for (const v of w.events) if (v.type === 'windup' && v.id === e.id) { reds++; ok(v.parryable === false, 'the dodge step throws red (unparryable) blows'); p.moveTarget = { x: e.x - 7, z: e.z + 4 }; }
    w.events.length = 0;
  }
  ok(reds >= 1 && p.hp >= hpB - 1, 'a red blow is dodged by walking out of it', `reds ${reds}, hp ${Math.round(hpB)} -> ${Math.round(p.hp)}`);
  O.openingSparDone(w);
  const h = O.openingHusk(w);
  w.hitEnemy(h, 1e6, { source: 'q' }); for (let i = 0; i < 30; i++) w.step(CONFIG.TICK);
  ok(h.dead, 'the Husk can be beaten');
  const r = O.openingRise(w, h.x, h.z), hpC = p.hp; p.x = p.px = r.x - 2; p.z = p.pz = r.z;
  for (let i = 0; i < 60 * 4; i++) w.step(CONFIG.TICK);
  ok(!r.dead && p.hp >= hpC - 1, 'it rises where it fell, and stands calm (it does not attack)');
  O.openingLetGo(w); w.step(CONFIG.TICK);
  ok(!w.enemies.some((o) => o.opening && !o.dead), 'and is let go: nothing of the opening is left on the map');
}
{ // what it gives, in the real world: once, and only near the start
  const w = new World({ seed: 8, mode: 'explore', cls: 'mage', save: null }), p = w.player; w.step(CONFIG.TICK);
  w.command({ type: 'opening', name: 'Moss' }); w.step(CONFIG.TICK);
  ok(p.wishkin && p.bonds && p.bonds.kin && p.bonds.kin.n === 'Moss' && p.bag.some((i) => i.gift === 'bram') && p.opening, 'the opening command gives the Wishkin, its name and the gift');
  const n = p.bag.length; w.command({ type: 'opening', name: 'Again' }); w.step(CONFIG.TICK);
  ok(p.bag.length === n && p.bonds.kin.n === 'Moss', 'only once');
  const v = new World({ seed: 9, mode: 'explore', cls: 'rogue', save: { v: 2, level: 30 } }); v.step(CONFIG.TICK);
  v.command({ type: 'opening', name: 'Late' }); v.step(CONFIG.TICK);
  ok(!v.player.bag.some((i) => i.gift === 'bram'), 'not for a hero past the start (it cannot be used to fetch a weapon later)');
}
{ // Pip's quest: the Wishkin's own, for those who have it
  const q = QUESTS.kinshape;
  ok(q && q.needKin && q.giver === 'pip', "Pip's quest, Shapes in the Grass, needs the Wishkin");
  const w = new World({ seed: 10, mode: 'explore', cls: 'archer', save: { v: 2, level: 6 } }); w.step(CONFIG.TICK);
  w.player.wishkin = false;
  ok(!w.questOpen('kinshape'), 'without the Wishkin it is not offered');
}
console.log(`opening: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
