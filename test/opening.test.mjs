// (1.73) The opening (src/sim/opening.js, src/ui/opening.js): a short first scene that teaches moving, the gift,
// parrying, dodging a red blow, a fight, a potion, the world's rule, the Wishkin and the first quest.
// Ko Ko: "the opening goal is just to help new players get into the game easier".
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { MAPS, OPENING_PLACES, OPENING_MAP, buildMap } from '../src/sim/maps.js';
import { NPCS } from '../src/sim/story.js';
import { QUESTS } from '../src/sim/story.js';
import * as O from '../src/sim/opening.js';
import { SPECS } from '../src/sim/talents.js';
import { existsSync, readFileSync as readSrc } from 'node:fs';
const PEOPLE_SRC = readSrc(new URL('../src/render/creatures.js', import.meta.url), 'utf8');
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
{
  const w = new World({ seed: 7, mode: 'explore', cls: 'warrior', save: null }), p = w.player;
  for (let i = 0; i < 4; i++) w.step(CONFIG.TICK);
  O.openingWorld(w); p.autoAttack = false;
  // (2.32.0) each class has its own first place and its own teacher there: the Warrior's is the watch's gate, with
  // Bastian (it was Bram's yard for everyone, and Bram, a smith, taught the fighting)
  ok(w.map.id === 'dusk_gate' && w.map.safe === false && MAPS.dusk_gate.safe === true && MAPS.dusk_gate.tutorial && p.wishkin, "(1.74.27) a place of the opening's own, a copy that can be fought in (the map itself stays quiet), and the Wishkin is with you; (2.32.0) the Warrior's is the Dusk Gate");
  ok(w.openingLock === true && w.obstacles.some((o) => o.kind === 'npc' && o.id === 'tr_bulwark') && !w.obstacles.some((o) => o.kind === 'npc' && o.id === 'bram'), '(2.51.0) a retired knight is at the gate (Bram is not), and the way into Haven is shut');
  const g = O.openingGift(w);
  ok(g && g.gift === 'bram' && g.rarity === 1 && p.bag.includes(g), "Bram's gift: a Fine weapon in the bag", g && g.name);
  w.command({ type: 'equip', index: p.bag.indexOf(g) }); w.step(CONFIG.TICK);
  ok(p.equipped.weapon && p.equipped.weapon.gift === 'bram', 'it can be equipped');
  { const G = O.openingSpots(w).golem; p.x = p.px = G[0] + 1.6; p.z = p.pz = G[1] + 1.2; } // (1.74.27) by the golem, in the yard; (2.32.0) wherever this class's is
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
{ // (2.32.0) every class its own place; (2.51.0) every path its own teacher there, a retired fighter of its own kind (Ko Ko: "maybe a retired knight/ merc (depending on
  // the subclass) would be better"), its own gift, and the same lessons
  const PLACE = { warrior: 'dusk_gate', archer: 'net_yard', rogue: 'physic_garden', mage: 'roll_yard', mender: 'bell_yard' }, paths = Object.keys(O.TRAINERS);
  ok(paths.length === Object.keys(SPECS).length && paths.every((s) => SPECS[s] && NPCS[O.TRAINERS[s]] && /^Retired/.test(NPCS[O.TRAINERS[s]].role)) && new Set(paths.map((s) => NPCS[O.TRAINERS[s]].name)).size === Object.keys(SPECS).length, 'twelve paths, twelve retired fighters');
  ok(paths.every((s) => existsSync(new URL(`../assets/portraits/${O.TRAINERS[s]}.webp`, import.meta.url)) && PEOPLE_SRC.includes(`  ${O.TRAINERS[s]}: { model:`)), 'each has a face and a body');
  ok(new Set(paths.map((s) => O.GIFT_NAME[s])).size === Object.keys(SPECS).length, 'and something of their own to give');
  for (const spec of paths) {
    const cls = SPECS[spec].cls, map = PLACE[cls], who = O.TRAINERS[spec], gift = O.GIFT_NAME[spec];
    const w = new World({ seed: 11, mode: 'explore', cls, save: { v: 2, level: 1, made: true, path: spec } }), p = w.player;
    for (let i = 0; i < 4; i++) w.step(CONFIG.TICK);
    O.openingWorld(w);
    const S = O.openingSpots(w);
    ok(w.map.id === map && OPENING_MAP[cls] === map && S.who === who && NPCS[who], `${spec}: begins at ${MAPS[map].name}, with ${NPCS[who] && NPCS[who].name}`, `${w.map.id} ${S.who}`);
    ok(w.obstacles.filter((o) => o.kind === 'npc').length === 1 && w.obstacles.some((o) => o.kind === 'npc'), `${spec}: only that teacher is there`);
    ok(Math.hypot(p.x - S.start[0], p.z - S.start[1]) < 0.5 && w.openingLock === true && w.map.opening === true, `${spec}: the hero starts at its place, the gate shut`);
    const m = buildMap(map), clear = (pt, r) => m.obstacles.every((o) => (o.kind === 'npc') || o.kind === 'well' || Math.hypot(o.x - pt[0], o.z - pt[1]) > (o.r || Math.max(o.hw || 0, o.hd || 0) || 0.5) + r);
    ok(clear(S.start, 0.6) && clear(S.forge, 0.4) && clear(S.golem, 0.6) && MAPS[map].tutorial && MAPS[map].safe && (m.portals || []).some((q) => q.to === 'town'), `${spec}: the start, the teacher and the golem stand on clear ground, and one gate leads to Haven`);
    const g = O.openingGift(w);
    ok(g && g.name === gift && g.gift === 'bram' && g.rarity === 1, `${spec}: the gift is ${gift}`, g && g.name);
    const e = O.openingSpar(w, 'parry');
    ok(e && Math.hypot(e.x - S.golem[0], e.z - S.golem[1]) < 0.5, `${spec}: the golem is in its place`);
    const h = O.openingHusk(w); w.hitEnemy(h, 1e6, { source: 'q' }); for (let i = 0; i < 30; i++) w.step(CONFIG.TICK);
    ok(h.dead, `${spec}: the Husk comes and can be beaten`);
  }
  ok(new Set(Object.values(OPENING_MAP)).size === new Set(Object.values(SPECS).map((S) => S.cls)).size && Object.values(OPENING_MAP).every((id) => OPENING_PLACES[id] && MAPS[id]) && Object.values(OPENING_MAP).every((id) => NPCS[OPENING_PLACES[id].who].trainer), 'four places, a teacher in each');
  ok(MAPS.yard && OPENING_PLACES.yard.who === 'bram', "Bram's Yard is still there, for a hero standing in it");
  // (2.33.0) and each place looks its own: its person's buildings (sim/townprops.js), no two places the same
  const looks = Object.values(OPENING_MAP).map((id) => buildMap(id).obstacles.filter((o) => o.kind === 'house').map((o) => o.building).join('+'));
  ok(looks.every((l) => l && !/null|undefined/.test(l)) && new Set(looks).size === looks.length && !looks.some((l) => /blacksmith/.test(l)), 'each place has its own buildings, and none of them is a forge', looks.join(' | '));
  ok(/barracks/.test(looks[0]) && /church/.test(looks[2]) && buildMap('physic_garden').obstacles.some((o) => o.kind === 'decor' && o.what === 'stall'), 'the watch has its barracks; the Physic Garden its chapel and herb stall');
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
  ok(w.map.id === 'roll_yard' && evs.includes('openingLocked'), 'standing in the gate during the lessons: it stays shut, and says so'); // (2.32.0) the Mage's own place (it was Bram's yard)
  w.openingLock = false;
  p.x = p.px = g.x - 4; p.z = p.pz = g.z; for (let i = 0; i < 30; i++) w.step(CONFIG.TICK);
  for (let i = 0; i < 60 * 4 && w.map.id === 'roll_yard'; i++) { p.x = p.px = g.x; p.z = p.pz = g.z; w.step(CONFIG.TICK); }
  ok(w.map.id === 'town', 'the lessons done, the gate takes him into Haven', w.map.id);
  ok(['yard', ...Object.values(OPENING_MAP)].every((id) => MAPS[id].safe && !MAPS.town.portals.some((q) => q.to === id)), 'nothing leads back into an opening place, and no list of places offers one (each counts as a town)');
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
{ // (2.50.0) Ko Ko: "divine providence triggers during tutorial which makes the player stuck and can't move"
  const w = new World({ seed: 12, mode: 'explore', cls: 'rogue', save: null }), p = w.player;
  for (let i = 0; i < 4; i++) w.step(CONFIG.TICK);
  O.openingWorld(w); w.step(CONFIG.TICK);
  w.command({ type: 'providence', id: 'brush' }); w.step(CONFIG.TICK);
  ok(!p.provLock, 'a tutorial cannot hold a hero still inside the opening');
  const x0 = p.x, z0 = p.z; w.command({ type: 'move', x: p.x > 0 ? p.x - 4 : p.x + 4, z: p.z }); for (let i = 0; i < 40; i++) w.step(CONFIG.TICK);
  ok(Math.hypot(p.x - x0, p.z - z0) > 1.5, '...and they walk on');
}
{ // (2.50.0) the lessons used: the pack, the one that breaks the fence, and what the light does. For every class
  for (const cls of ['warrior', 'archer', 'rogue', 'mage']) {
    const w = new World({ seed: 13, mode: 'explore', cls, save: null }), p = w.player;
    for (let i = 0; i < 4; i++) w.step(CONFIG.TICK);
    O.openingWorld(w); w.step(CONFIG.TICK);
    const pack = O.openingPack(w, { x: p.x + 3, z: p.z + 2 });
    ok(pack.length === 3 && pack.every((e) => e.aggro && Math.hypot(e.x, e.z) < 17), `${cls}: three of them, inside the yard`);
    for (let i = 0; i < 60 * 12; i++) w.step(CONFIG.TICK);
    ok(!p.dead && p.hp > p.stats.maxHp * 0.15, `${cls}: standing still for twelve seconds among them is not the end`, `${Math.round(p.hp)}/${p.stats.maxHp}`);
    for (const e of pack) w.hitEnemy(e, 1e6, { source: 'q' });
    p.hp = p.stats.maxHp;
    const b = O.openingBig(w), evs = new Set(); let pale = 0, red = 0;
    ok(Math.hypot(b.x, b.z) < 17 && Math.hypot(b.x - p.x, b.z - p.z) < 9.5, `${cls}: it comes through the fence in view`);
    for (let i = 0; i < 60 * 25; i++) { p.hp = p.stats.maxHp; w.step(CONFIG.TICK); for (const v of w.events) if (v.type === 'windup' && v.id === b.id) { if (v.parryable) pale++; else red++; } w.events.length = 0; }
    ok(pale >= 2 && red >= 1, `${cls}: it throws both the blows that were taught`, `${pale} pale, ${red} red`);
    w.hitEnemy(b, 1e6, { source: 'q' }); w.step(CONFIG.TICK);
    ok(!b.dead && b.hp > 0, `${cls}: nothing but the light finishes it`);
    O.openingFlare(w); for (const v of w.events) evs.add(v.type);
    for (let i = 0; i < 90; i++) { w.step(CONFIG.TICK); for (const v of w.events) evs.add(v.type); w.events.length = 0; }
    ok(b.dead && evs.has('openingFlare') && !w.enemies.some((e) => e.opening && !e.dead), `${cls}: and it does`);
  }
}
{ // (2.50.0) Ko Ko: "too much text": no line of the lessons is longer than a breath, and nobody shares one
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../src/ui/opening.js', import.meta.url), 'utf8'), L = src.slice(src.indexOf('const LINES = {'), src.indexOf('\n};\n', src.indexOf('const LINES = {')) + 3);
  const LINES = new Function('onS', 'M_LINES_OPENING', `${L} return LINES;`)((await import('../src/sim/menderstory.js')).onS, (await import('../src/sim/menderstory.js')).M_LINES_OPENING), all = Object.values(LINES).flatMap((T) => Object.values(T).flat());
  ok(all.every((t) => t.length <= 90), 'no line longer than 90 letters', all.filter((t) => t.length > 90).join(' | '));
  ok(Object.values(LINES).every((T) => Object.keys(T).join() === Object.keys(LINES.bram).join()) && new Set(all).size >= all.length - 1, 'each teacher has every line, in words of their own');
  ok(Object.values(O.TRAINERS).every((t) => LINES[t]), 'and all twelve have theirs');
}
{ // (2.73.0) the dream (ui/opening.js, sim/opening.js dreamFoes): for every path, its crowd is there, falls to it, and leaves nothing behind
  const { dreamFoes } = await import('../src/sim/opening.js'), { practiceSave } = await import('../src/sim/practice.js'), { SPECS } = await import('../src/sim/talents.js'), { World } = await import('../src/sim/world.js'), { COLD } = await import('../src/ui/opening.js');
  ok(COLD.filter((c) => c.dream).length === 1 && COLD.findIndex((c) => c.dream) === 1 && COLD.every((c) => c.dream || c.art), 'one painting, then the dream; and no page of it is black');
  for (const s of Object.keys(SPECS)) {
    const w = new World({ mode: 'arena', practice: true, cls: SPECS[s].cls, seed: 4, save: practiceSave({}, SPECS[s].cls, s) }), p = w.player; w.manaCost = () => 0; w.practice.god = true; w.enemies.length = 0; dreamFoes(w, 0); const n = w.enemies.length, bag = JSON.stringify([p.gold, p.bag.length]);
    for (let i = 0; i < 60 * 14; i++) { p.hp = p.stats.maxHp; if (i % 28 === 0) { let e = null, b = 99; for (const o of w.enemies) { if (o.dead || o.state === 'spawn') continue; const d = Math.hypot(o.x - p.x, o.z - p.z); if (d < b) { b = d; e = o; } } if (e) w.command({ type: 'cast', slot: i % 112 === 84 ? 'r' : i % 112 === 56 ? 'w' : 'q', x: e.x, z: e.z }); } w.step(1 / 60); if (w.events) w.events.length = 0; }
    const left = w.enemies.filter((e) => !e.dead).length; ok(n === 11 && left <= 3, `${s}: eleven come, and they fall within fifteen seconds of pressing keys`, `${left} of ${n} left`); void bag;
  }
}
console.log(`opening: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
