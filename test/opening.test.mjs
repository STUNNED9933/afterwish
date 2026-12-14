// (1.73) The opening (src/sim/opening.js, src/ui/opening.js): a short first scene that teaches moving, the gift,
// parrying, dodging a red blow, a fight, a potion, the world's rule, the Wishkin and the first quest.
// Ko Ko: "the opening goal is just to help new players get into the game easier".
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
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
  ok(w.map.id === 'yard' && w.map.safe === false && MAPS.yard.safe === true && p.wishkin, "(1.74.27) Bram's yard, a copy that can be fought in (the map itself stays quiet), and the Wishkin is with you");
  ok(w.openingLock === true && w.obstacles.some((o) => o.kind === 'npc' && o.id === 'bram'), 'Bram is in his yard, and its gate is shut');
  const g = O.openingGift(w);
  ok(g && g.gift === 'bram' && g.rarity === 1 && p.bag.includes(g), "Bram's gift: a Fine weapon in the bag", g && g.name);
  w.command({ type: 'equip', index: p.bag.indexOf(g) }); w.step(CONFIG.TICK);
  ok(p.equipped.weapon && p.equipped.weapon.gift === 'bram', 'it can be equipped');
  p.x = p.px = O.OPENING.golem[0] + 1.6; p.z = p.pz = O.OPENING.golem[1] + 1.2; // (1.74.27) by the golem, in the yard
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
{ // (1.74.27) the yard's gate: shut through the lessons, open after; never on any list of places to go
  const w = new World({ seed: 9, mode: 'explore', cls: 'mage', save: null }), p = w.player;
  for (let i = 0; i < 4; i++) w.step(CONFIG.TICK);
  O.openingWorld(w);
  const g = w.map.portals.find((q) => q.to === 'town');
  const evs = [];
  p.x = p.px = g.x - 4; p.z = p.pz = g.z; for (let i = 0; i < 30; i++) w.step(CONFIG.TICK); // (off it first: a portal arms when you step on)
  p.x = p.px = g.x; p.z = p.pz = g.z; p.moveTarget = null;
  for (let i = 0; i < 60 * 4; i++) { w.step(CONFIG.TICK); for (const v of w.events) evs.push(v.type); w.events.length = 0; p.x = p.px = g.x; p.z = p.pz = g.z; }
  ok(w.map.id === 'yard' && evs.includes('openingLocked'), 'standing in the gate during the lessons: it stays shut, and says so');
  w.openingLock = false;
  p.x = p.px = g.x - 4; p.z = p.pz = g.z; for (let i = 0; i < 30; i++) w.step(CONFIG.TICK);
  for (let i = 0; i < 60 * 4 && w.map.id === 'yard'; i++) { p.x = p.px = g.x; p.z = p.pz = g.z; w.step(CONFIG.TICK); }
  ok(w.map.id === 'town', 'the lessons done, the gate takes him into Haven', w.map.id);
  ok(MAPS.yard.safe && !MAPS.town.portals.some((q) => q.to === 'yard'), 'nothing leads back into the yard, and no list of places offers it (it counts as a town)');
}
{ // (1.74.29) Ko Ko: "the first husk takes too long to spawn in the tutorial": it comes over the fence nearest him, in view, and at him
  const w = new World({ seed: 9, mode: 'explore', cls: 'warrior', save: null }), p = w.player;
  for (let i = 0; i < 4; i++) w.step(CONFIG.TICK);
  O.openingWorld(w);
  p.x = p.px = O.OPENING.golem[0] - 2; p.z = p.pz = O.OPENING.golem[1];
  const h = O.openingHusk(w);
  const d0 = Math.hypot(h.x - p.x, h.z - p.z);
  ok(d0 <= 8.5 && d0 >= 2 && h.aggro, 'the Husk comes over the fence within 8 m of him, already after him', d0.toFixed(1));
  for (let i = 0; i < 60 * 3; i++) w.step(CONFIG.TICK);
  ok(Math.hypot(h.x - p.x, h.z - p.z) < 3, '...and is on him within three seconds', Math.hypot(h.x - p.x, h.z - p.z).toFixed(1));
  p.x = p.px = 0.2; p.z = p.pz = 0.1;
  const h2 = O.openingHusk(w);
  ok(Math.hypot(h2.x, h2.z) <= (w.map.radius || 17), 'from the middle of the yard too, inside its fence');
}
{ // (1.74.30) Ko Ko: "World event spawned during my tutorial" / "Going to the next map brought the player to the center of haven"
  const w = new World({ seed: 11, mode: 'explore', cls: 'archer', save: null }), p = w.player;
  for (let i = 0; i < 4; i++) w.step(CONFIG.TICK);
  O.openingWorld(w);
  ok(!w.startEvent('meteor') && !w.startEvent('shrine') && !w.startEvent('breach') && !w.happening, 'no world event can start in Bram\'s yard during the lessons');
  w.openingLock = false;
  ok(!w.startEvent('meteor') && !w.happening, '...nor after them (the yard is a tutorial map)');
  w.goMap('town', 'yard'); for (let i = 0; i < 3; i++) w.step(CONFIG.TICK);
  const R = w.map.radius || 24, d = Math.hypot(p.x, p.z);
  ok(w.map.id === 'town' && d > R * 0.55, 'from the yard, in at Haven\'s edge, not its middle', d.toFixed(1));
  ok(w.map.portals.every((g) => Math.hypot(g.x - p.x, g.z - p.z) > 8), '...and not on top of one of its portals');
}
console.log(`opening: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
