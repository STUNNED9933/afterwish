// (1.42) Every signature skill obeys its kit's rule (docs/design/skills-4-league-study.md: "It names its kit's rule").
import './helpers/atnothing.mjs';
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { SPECS } from '../src/sim/talents.js';
import { BOOK } from '../src/sim/skillbook.js';
import { SIG, BIND } from '../src/sim/signature.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const HP = 1e12;
function setup(spec, spots) {
  const w = new World({ seed: 5, mode: 'explore', cls: SPECS[spec].cls, save: { v: 2, level: 80 } }), p = w.player;
  w.command({ type: 'chooseSpec', id: spec }); for (let i = 0; i < 4; i++) w.step(CONFIG.TICK);
  w.map.safe = false; w.enemies.length = 0; p.autoAttack = false;
  const foes = spots.map(([dx, dz, hp]) => { const e = w.spawnEnemy('grunt', { x: p.x + dx, z: p.z + dz, level: p.level }); e.x = e.px = p.x + dx; e.z = e.pz = p.z + dz; e.maxHp = HP; e.hp = hp ?? HP; e.state = 'recover'; e.t = 1e9; e.atkCds = {}; return e; });
  const run = (secs) => { const evs = []; for (let i = 0; i < Math.round(secs * 60); i++) { w.step(CONFIG.TICK); for (const ev of w.events) evs.push(ev); w.events.length = 0; for (const e of foes) if (!e.dead && e.state !== 'stunned') { e.state = 'recover'; e.t = 1e9; } } return evs; };
  const cast = (slot, x, z) => { p.cd[slot] = 0; p.castLock = 0; p.sigLink = null; w.command({ type: 'cast', slot, x: p.x + x, z: p.z + z }); const h = w.kit[slot] && w.kit[slot].heavy; if (h) for (let i = 0; i < Math.round(h.wind * 60) - 1; i++) { w.step(CONFIG.TICK); w.events.length = 0; } if (w.kit[slot] && w.kit[slot].sig === 'brand') for (let i = 0; i < 25; i++) { w.step(CONFIG.TICK); w.events.length = 0; for (const e of w.enemies) if (!e.dead && e.state !== 'stunned') { e.state = 'recover'; e.t = 1e9; } } /* (1.45) Rime Brand's icicles take 0.4 s to meet */ }; /* (1.44) a heavy blow: these checks begin as its wind-up ends; and no chain is open unless a check opens one */
  const took = (e) => (e.dead ? HP : HP - e.hp);
  run(0.05);
  return { w, p, foes, run, cast, took };
}
{ // every signature skill's text says what it does for its kit's rule
  const none = [];
  for (const [spec, B] of Object.entries(BOOK)) for (const k of ['b1', 'b2', 'b3']) if (B[k].type === 'sig' && !(B[k].rule && B[k].rule.length > 20 && B[k].desc.includes(B[k].rule))) none.push(`${spec} ${B[k].name}`);
  ok(none.length === 0, 'every signature skill says in its text how it serves its kit\'s rule', none.join(', '));
}
{ // Pyromancer: burns
  const A = setup('pyromancer', [[9, 0.4]]); A.cast('b1', 10, 0); A.run(1.4);
  ok(A.foes[0].burnStacks >= BIND.burnMine && A.foes[0].burnT > 0, 'Cinder Chain: every cinder sets burns', String(A.foes[0].burnStacks));
  const B = setup('pyromancer', [[5, 0]]); B.cast('b3', 14, 0); B.run(0.9);
  ok(B.foes[0].burnStacks >= 2, 'Sun Wheel: what it rolls over burns', String(B.foes[0].burnStacks));
}
{ // Frostbinder: Hoarfrost
  const A = setup('frostbinder', [[9, 0]]); A.cast('b2', 9, 0); A.run(0.2);
  ok(A.foes[0].frostStacks >= BIND.frostBrand, 'Rime Brand: the rime is Hoarfrost', String(A.foes[0].frostStacks));
}
{ // Sharpshooter: the Mark and the Breath
  const A = setup('sharpshooter', [[10, 0]]); A.cast('b1', 10, 0); A.run(2.2);
  ok(A.foes[0].wyrm && A.foes[0].wyrm.n >= 1, 'Circling Wyrm: every third bite leaves a Wyrmmark', JSON.stringify(A.foes[0].wyrm));
  const B = setup('sharpshooter', [[10, 0]]); B.cast('w', 0, 0); B.run(0.3); B.cast('b2', 10, 0); B.run(0.45);
  const C = setup('sharpshooter', [[10, 0]]); C.cast('b2', 10, 0); C.run(0.45);
  ok(B.took(B.foes[0]) > 0 && C.took(C.foes[0]) === 0 && !(B.p.empowerT > 0), 'Skyfall under Steady Breath lands at once (and spends the breath); without it, a second later');
}
{ // Ley Mage: the Circle and Resonance
  const A = setup('leymage', [[5, -2], [5, 2]]); A.cast('w', 0, 0); A.run(0.4); const r0 = A.p.reso || 0; A.cast('b2', 5, -2); A.run(0.3);
  const B = setup('leymage', [[5, -2], [5, 2]]); const q0 = B.p.reso || 0; B.cast('b2', 5, -2); B.run(0.3);
  ok(A.p.inLey && (A.p.reso || 0) - r0 >= 2 && (B.p.reso || 0) - q0 === 0, 'Ley Tether cast from her Circle builds Resonance for each enemy bound (none outside it)', `${r0} -> ${A.p.reso}`);
  // (2.34.0) Undertow (it was Ley Walk) grows a little even in a fifth of a second under (SIG.leywalk.grow), so the enemy
  // stands at 5.9 m now (it was 5.6): still past the Breach outside her Circle, still inside it within
  const W = setup('leymage', [[5.9, 0]]); W.cast('w', 0, 0); W.run(0.4); W.cast('b3', 0, 0); W.run(0.2); W.w.command({ type: 'cast', slot: 'b3', x: W.p.x, z: W.p.z }); W.run(0.2);
  const X = setup('leymage', [[5.9, 0]]); X.cast('b3', 0, 0); X.run(0.2); X.w.command({ type: 'cast', slot: 'b3', x: X.p.x, z: X.p.z }); X.run(0.2);
  ok(W.took(W.foes[0]) > 0 && X.took(X.foes[0]) === 0, 'Undertow breaching inside her Circle tears the ground a third wider (5.9 m is reached only there)');
}
{ // Grovekeeper: her spirits
  const A = setup('grovekeeper', [[20, 0]]); A.cast('q', 3, 0); A.run(0.5);
  const t = A.w.turrets[0]; t.hp = t.maxHp * 0.5; t.fast = 0; A.cast('b1', 3, 0); A.run(1.6);
  ok(t && t.fast > 0 && t.hp > t.maxHp * 0.5, 'Heartwood quickens and mends the spirits in its reach', t && `${t.fast.toFixed(2)} ${(t.hp / t.maxHp).toFixed(2)}`);
}
{ // Shadowdancer: the shadow copies
  const A = setup('shadowdancer', [[20, 0]]); A.cast('w', 5, 5); A.run(0.5); const sh = A.w.shadows.length; A.cast('b1', 7, 0); A.run(0.1);
  ok(sh >= 1 && A.w.projectiles.filter((q) => q.sig === 'returning').length === SIG.returning.n * (1 + sh), 'Hanging Blades: his shadow throws a fan of its own', `${sh} shadow, ${A.w.projectiles.filter((q) => q.sig === 'returning').length} blades`);
  const B = setup('shadowdancer', [[20, 0]]); B.cast('w', 5, 5); B.run(0.5); B.cast('b2', 10, 0); B.run(0.1);
  ok(B.w.projectiles.filter((q) => q.sig === 'crescent').length === 1 + B.w.shadows.length, 'Moon Arc: and a crescent of its own');
}
{ // Assassin: Openings
  const A = setup('assassin', [[4, 0, HP * 0.3]]); A.cast('b2', 8, 0); A.run(1.2);
  ok(A.foes[0].exposedT > 0 && A.foes[0].exposedPid === A.w.cur.pid, 'There and Back: what the phantom passes is Exposed');
  A.foes[0].hp = HP * 0.3; A.cast('b3', A.foes[0].x - A.p.x, A.foes[0].z - A.p.z); A.run(0.8);
  const B = setup('assassin', [[4, 0, HP * 0.3]]); B.cast('b3', 4, 0); B.run(0.8);
  ok(A.foes[0].dead && !B.foes[0].dead, "Death's Cross kills an Exposed enemy from 35% of its health (30% here: dead only when Exposed)");
}
{ // Berserker: Blood
  const A = setup('berserker', [[3, 0], [10, 1]]); A.p.hp = Math.round(A.p.stats.maxHp * 0.3); A.p.rage = 8; A.p.rageAt = A.w.time; A.run(0.1); const h0 = A.p.hp; A.cast('b1', 11, 0); A.run(1);
  const B = setup('berserker', [[3, 0], [10, 1]]); const g0 = B.p.hp; B.cast('b1', 11, 0); B.run(1);
  ok(A.p.bloodied && A.p.hp > h0 && B.p.hp <= g0, 'Red Road: Enraged, he takes health back from everyone it strikes (not without his Rage)', `${h0} -> ${Math.round(A.p.hp)}`);
}
{ // Bulwark: they look at him
  const A = setup('bulwark', [[5, 0]]); A.cast('b1', 10, 0); A.run(0.5);
  ok(A.foes[0].tauntT > 0 && A.foes[0].tauntPid === A.w.cur.pid, 'Shield Toss: what the shield strikes must look at him');
  const B = setup('bulwark', [[9, 3]]); B.cast('b2', 9, 0); B.run(0.8);
  ok(B.foes[0].tauntT > 0, "Dawn's Call: and what the call gathers");
}
{ // Samurai: Iai ready again
  // (2.15.4) Sheathed Cut is gone (Ko Ko): Hundred Moons, the blade home, readies Iai Slash
  const A = setup('samurai', [[4, 0]]); A.cast('b3', 4, 0); A.run(0.3); A.p.cd.q = 5; A.run(1.2);
  ok(A.p.cd.q === 0, 'Hundred Moons: the blade home, Iai Slash is ready again', String(A.p.cd.q));
}
{ // Windrunner: the Gale
  const A = setup('windrunner', [[4, 0], [6, 0.5]]); const g0 = A.p.gale || 0; A.cast('b2', 10, 0); A.run(2.2);
  ok((A.p.gale || 0) - g0 >= BIND.galeLane * 4, 'Crosswind: every enemy his twister cuts fills the Gale', `${g0} -> ${A.p.gale}`);
}
{ // Corsair: luck
  const A = setup('corsair', [[10, 0]]); A.p.cd.w = 10; A.cast('b1', 8, 0); A.run(0.3); A.cast('q', 8, 0); A.run(0.3);
  ok(A.p.cd.w < 10 - BIND.luck * CONFIG.CD_BASE + 0.01 && A.p.cd.w > 5, /* (gear rework) its share of Loaded Dice's cooldown, now half what it was */ 'Coin Toss: a coin shot brings Loaded Dice back 3 seconds sooner', A.p.cd.w.toFixed(2));
}
console.log(`kit rules: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
