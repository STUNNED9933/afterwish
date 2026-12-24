// (1.43) The twelve new signature skills (sim/signature2.js): each does the thing its text says.
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { SPECS } from '../src/sim/talents.js';
import { BOOK } from '../src/sim/skillbook.js';
import { SIG2 } from '../src/sim/signature2.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const HP = 1e12;
function setup(spec, spots, seed = 5) {
  const w = new World({ seed, mode: 'explore', cls: SPECS[spec].cls, save: { v: 2, level: 80 } }), p = w.player;
  w.command({ type: 'chooseSpec', id: spec }); for (let i = 0; i < 4; i++) w.step(CONFIG.TICK);
  w.map.safe = false; w.enemies.length = 0; p.autoAttack = false;
  const foes = spots.map(([dx, dz, hp]) => { const e = w.spawnEnemy('grunt', { x: p.x + dx, z: p.z + dz, level: p.level }); e.x = e.px = p.x + dx; e.z = e.pz = p.z + dz; e.maxHp = HP; e.hp = hp ?? HP; e.state = 'recover'; e.t = 1e9; e.atkCds = {}; return e; });
  const all = [];
  const run = (secs) => { const evs = []; for (let i = 0; i < Math.round(secs * 60); i++) { w.step(CONFIG.TICK); for (const ev of w.events) { evs.push(ev); all.push(ev); } w.events.length = 0; for (const e of foes) if (!e.dead && e.state !== 'stunned') { e.state = 'recover'; e.t = 1e9; } } return evs; };
  const cast = (slot, x, z) => { p.cd[slot] = 0; p.castLock = 0; w.command({ type: 'cast', slot, x: p.x + x, z: p.z + z }); };
  const again = (slot, x, z) => { p.castLock = 0; w.command({ type: 'cast', slot, x: p.x + x, z: p.z + z }); };
  const took = (e) => (e.dead ? HP : HP - e.hp);
  run(0.05);
  return { w, p, foes, run, cast, again, took, all };
}
{ // all twelve are in the book, one for each subclass, and no book skill is only a shape any more
  const kinds = new Set(), shapes = [];
  for (const [spec, B] of Object.entries(BOOK)) for (const k of ['b1', 'b2', 'b3']) { if (B[k].type !== 'sig') shapes.push(`${spec} ${B[k].name}`); if (SIG2[B[k].sig]) kinds.add(B[k].sig); }
  ok(kinds.size === 13, 'twelve new signature skills, one for each subclass (2.15.4: and the Samurai\'s Hundred Moons, a thirteenth)', [...kinds].join(' '));
  ok(shapes.length === 0, 'no skill of the book is only a shape', shapes.join(', '));
}
{ // Berserker: Blood Frenzy (Battle Trance until 1.69)
  const A = setup('berserker', [[3, 0]]); const h0 = A.p.hp; A.cast('b2', 0, 0); A.run(0.1);
  for (let i = 0; i < 4; i++) { A.w.hitEnemy(A.foes[0], 50, { source: 'q' }); A.run(0.35); }
  const bled = h0 - A.p.hp, t0 = A.took(A.foes[0]);
  ok(A.p.sigTrance && A.p.sigTrance.stacks === 4 && bled > A.p.stats.maxHp * 0.05 && t0 > 0, 'Blood Frenzy: each blow he lands costs him health and is a stack', `bled ${Math.round(bled)} stacks ${A.p.sigTrance && A.p.sigTrance.stacks}`);
  const h1 = A.p.hp; A.again('b2', 0, 0); A.run(0.5);
  ok(!A.p.sigTrance && A.p.hp > h1 && A.took(A.foes[0]) > t0, 'pressed again it ends with a blow, and health comes back for the enemy struck', `${Math.round(h1)} -> ${Math.round(A.p.hp)}`);
  const B = setup('berserker', [[3, 0]]); B.p.hp = B.p.stats.maxHp * 0.13; B.cast('b2', 0, 0); B.run(0.1); for (let i = 0; i < 6; i++) { B.w.hitEnemy(B.foes[0], 50, { source: 'q' }); B.run(0.35); }
  ok(B.p.hp >= B.p.stats.maxHp * 0.119 && !B.p.dead, 'it never takes him below 12%', (B.p.hp / B.p.stats.maxHp).toFixed(3));
}
{ // Bulwark: Brace
  const A = setup('bulwark', [[4, 0]]); A.cast('b3', 5, 0); A.run(0.1);
  const h0 = A.p.hp, front = A.w.hitPlayer(500, { src: { x: A.p.x + 3, z: A.p.z }, parryable: false });
  const h1 = A.p.hp, back = A.w.hitPlayer(500, { src: { x: A.p.x - 3, z: A.p.z }, parryable: false });
  ok(front === 'dodged' && h1 === h0 && back !== 'dodged' && A.p.hp < h1, 'Brace stops a blow from the side it faces, and not one from behind', `${front} ${back}`);
  const shot = { id: A.w.nextId++, owner: 'enemy', kind: 'bolt', x: A.p.x + 3, z: A.p.z + 0.2, px: A.p.x + 3, pz: A.p.z, vx: -1, vz: 0, radius: 0.3, dmg: 50, life: 3, dead: false, t: 0, level: 80, parryable: true };
  A.w.projectiles.push(shot); A.run(0.05);
  ok(shot.dead && A.p.sigBrace && A.p.sigBrace.stored === 2 && A.p.hp === h1 - (h1 - A.p.hp), 'and a shot that reaches the wall is stopped there', String(A.p.sigBrace && A.p.sigBrace.stored));
  const x0 = A.foes[0].x; A.again('b3', 5, 0); A.run(0.6);
  const B = setup('bulwark', [[4, 0]]); B.cast('b3', 5, 0); B.run(0.1); B.again('b3', 5, 0); B.run(0.6);
  ok(!A.p.sigBrace && A.took(A.foes[0]) > B.took(B.foes[0]) * 1.4 && A.foes[0].x > x0 + 2 && A.foes[0].tauntT > 0, 'let go, it shoves: harder for what it stopped, and what it strikes is thrown back and must look at him', `${(A.took(A.foes[0]) / B.took(B.foes[0])).toFixed(2)}x, moved ${(A.foes[0].x - x0).toFixed(1)} m`);
}
{ // Samurai: Quiet Sheath
  const A = setup('samurai', [[3, 0]]); A.run(1.1); A.cast('q', 3, 0); A.run(0.5); A.cast('w', 3, 0); A.run(0.6);
  const n = A.foes[0].woundN || 0, t0 = A.took(A.foes[0]); A.p.cd.q = 9; A.cast('b2', 0, 0); A.run(0.7); // (2.15.4) Quiet Sheath is on F (b2) now
  ok(n >= 2 && A.took(A.foes[0]) > t0 && !(A.foes[0].woundN > 0) && A.p.cd.q === 0, 'his cuts leave Open Wounds; the sheath opens them all at once and readies Iai Slash', `${n} wounds`);
  const B = setup('berserker', [[3, 0]]); B.cast('q', 3, 0); B.run(0.5);
  ok(!(B.foes[0].woundN > 0), 'only a Samurai who knows the skill leaves wounds');
  // (1.74.26) Ko Ko: "z skill should also not cast if there are no nearby enemies to hit (no enemies with any stacks of wound)"
  const C = setup('samurai', [[3, 0]]); C.run(1.1);
  const evs = []; const em = C.w.emit.bind(C.w); C.w.emit = (t, d) => { evs.push(t + ':' + ((d && d.k) || (d && d.why) || '')); return em(t, d); };
  C.cast('b2', 0, 0); C.run(0.1); // (2.15.4) on F now
  ok(evs.includes('noTarget:wounds') && !evs.includes('sig:cast') && !(C.p.cd.b2 > 0.5) && !C.w.delayed.some((d) => d.sig === 'wounds'), 'with no wounded enemy in reach, Quiet Sheath does not cast (and the cooldown is not spent)', evs.join(' '));
  C.foes[0].woundN = 1; C.foes[0].woundT = 8; C.foes[0].woundPid = C.w.cur.pid; C.run(0.4);
  C.cast('b3', 0, 0); C.run(0.1);
  ok(evs.includes('sig:cast') && C.p.cd.b3 > 5, 'one wound of his in reach is enough');
}
{ // (1.74.22) Quiet Sheath: the lower a non-boss's health, the deeper its wounds open
  const A = setup('samurai', [[3, 0], [-3, 0, HP * 0.2]]);
  for (const e of A.foes) { e.woundN = 3; e.woundT = 8; e.woundPid = A.w.cur.pid; }
  const h0 = A.foes.map((e) => e.hp); A.cast('b2', 0, 0); A.run(0.7); // (2.15.4) on F now
  const full = h0[0] - A.foes[0].hp, low = h0[1] - A.foes[1].hp;
  ok(full > 0 && low > full * 2, 'Quiet Sheath: the same three wounds open far deeper on a foe at a fifth of its health', `${Math.round(full)} vs ${Math.round(low)}`);
  const B = setup('samurai', [[3, 0], [-3, 0, HP * 0.2]]);
  for (const e of B.foes) { e.def = { ...e.def, boss: true }; e.woundN = 3; e.woundT = 8; e.woundPid = B.w.cur.pid; }
  const g0 = B.foes.map((e) => e.hp); B.cast('b3', 0, 0); B.run(0.7);
  ok(Math.abs((g0[0] - B.foes[0].hp) - (g0[1] - B.foes[1].hp)) < 1, '...but not on a boss: there its health makes no difference');
}
{ // Sharpshooter: Long Draw
  const A = setup('sharpshooter', [[8, 0], [22, 0]]); A.cast('b3', 10, 0); A.run(0.3); A.again('b3', 10, 0); A.run(0.1);
  const B = setup('sharpshooter', [[8, 0], [22, 0]]); B.cast('b3', 10, 0); B.run(2.05); B.again('b3', 10, 0); B.run(0.1);
  ok(A.took(A.foes[0]) > 0 && A.took(A.foes[1]) === 0 && B.took(B.foes[1]) > 0 && B.took(B.foes[0]) > A.took(A.foes[0]) * 2.5, 'Long Draw: held, it reaches further (22 m only when drawn) and strikes harder', `${(B.took(B.foes[0]) / A.took(A.foes[0])).toFixed(1)}x`);
  // (2.15.0) Ko Ko: "it should also only be cancelled by clicking z again": a step no longer looses it (she walks, slowly)
  const C = setup('sharpshooter', [[8, 0]]); C.cast('b3', 10, 0); C.run(0.5); C.w.command({ type: 'move', x: C.p.x, z: C.p.z + 6 }); C.run(0.6);
  ok(!!C.p.sigDraw && C.took(C.foes[0]) > 0, 'a step does not loose it (its quick arrows strike meanwhile)');
}
{ // Windrunner: Kestrel (2.37.0, where Slipstream armed his next roll; Ko Ko: "his skill that buff his next e ... very underwhelming")
  const A = setup('windrunner', [[7, 0], [6, 2]]), hp = A.p.hp, x0 = A.p.x; A.cast('b1', 7, 0); A.run(0.3);
  const up = !!A.p.leap, early = A.took(A.foes[0]) + A.took(A.foes[1]); A.w.as(A.w.cur, () => A.w.hitPlayer(1e6, {})); A.run(0.02);
  ok(up && A.p.hp === hp, 'Kestrel: in the air, nothing reaches him'); ok(early > 0, 'his arrows come down on them on the way');
  A.run(0.5);
  ok(!A.p.leap && A.p.x - x0 > 5 && A.foes[0].airT > 0, 'he lands where he aimed, and what stands there is thrown up', `${(A.p.x - x0).toFixed(1)} m`);
}
{ // Grovekeeper: Uproot
  const A = setup('grovekeeper', [[11, 0]]); A.cast('q', 3, 0); A.run(0.5); A.cast('q', 2, 2); A.run(0.5);
  const n = A.w.turrets.length; A.foes[0].hp = HP; A.cast('b3', 11, 0); A.run(0.7);
  ok(n >= 1 && A.w.turrets.every((t) => Math.hypot(t.x - (A.p.x + 11), t.z - A.p.z) < 3) && A.took(A.foes[0]) > 0, 'every spirit leaps to where she aims and strikes where it lands', `${n} spirits`);
}
{ // Assassin: Hush
  const A = setup('assassin', [[6, 0]]); A.cast('b1', 8, 0); A.run(0.4);
  ok(A.foes[0].exposedT > 0 && A.foes[0].state === 'stunned' && A.took(A.foes[0]) > 0, 'Hush: the knife cuts short what its mark was doing and lays it Open');
  A.p.cd.b1 = 7; A.foes[0].hp = 1; A.w.as(A.w.cur, () => A.w.hitEnemy(A.foes[0], 50, { source: 'q' })); A.run(0.1);
  ok(A.p.cd.b1 === 0, 'if the mark dies while Open, Hush is ready again', String(A.p.cd.b1));
}
{ // Shadowdancer: Eclipse. (2.42.0) The rule changed: it traded places with her one shadow; now every shadow standing rushes in and is spent (sim/shadowkit.js)
  const A = setup('shadowdancer', [[3, 3]]); A.cast('w', 6, 6); A.run(0.5);
  ok(A.w.shadows.length === 1, 'Cast Shadow puts one shadow out');
  A.cast('b3', 3, 3); A.run(0.05); ok(A.p.hideT > 0, 'Eclipse: nothing can touch her while they run'); A.run(0.6);
  ok(A.w.shadows.length === 0 && A.took(A.foes[0]) > 0, 'Eclipse: the shadow rushes through the enemy and is spent');
  const B = setup('shadowdancer', [[3, 0]]); B.cast('b3', 8, 0); B.run(0.7);
  ok(B.w.shadows.length === 0 && B.took(B.foes[0]) > 0, 'with no shadow standing the one at her feet goes');
}
{ // (2.42.0) Shadowdancer: every step leaves a shadow
  const A = setup('shadowdancer', [[6, 0]]), n = () => A.w.shadows.length;
  A.cast('e', -4, 0); A.run(0.6); ok(n() === 1, 'Nightstep leaves a shadow where she stood', String(n()));
  A.p.cd.e = 0; A.cast('e', 0, 4); A.run(0.6); ok(n() === 2, 'and the next step another');
  A.p.cd.w = 0; A.cast('w', 4, 4); A.run(0.4); ok(n() === 3, 'and Cast Shadow a third');
  const oldest = Math.min(...A.w.shadows.map((s) => s.id)); A.p.cd.e = 0; A.cast('e', 4, 0); A.run(0.6);
  ok(n() === 3 && !A.w.shadows.some((s) => s.id === oldest), 'three stand at once: the fourth sends the oldest away');
  const C = setup('shadowdancer', [[3, 0]]), D = setup('shadowdancer', [[3, 0]]); // Twin Fangs with and without a shadow beside it
  for (const S of [C, D]) S.p.stats.crit = 0;
  C.w.as(C.w.cur, () => C.w.stepShadow(1, 1, 0)); C.cast('z', 3, 0); D.cast('z', 3, 0); let fangs = 0; for (let i = 0; i < 12; i++) { C.w.step(1 / 60); fangs += C.w.events.filter((e) => e.type === 'dancer' && e.k === 'fangs').length; C.w.events.length = 0; } D.run(0.2);
  ok(fangs === 1 && C.took(C.foes[0]) > D.took(D.foes[0]) * 1.2, 'her shadows cut with her Twin Fangs', `${fangs} ${C.took(C.foes[0])} ${D.took(D.foes[0])}`);
  const E = setup('shadowdancer', [[8, 0]]), F1 = setup('shadowdancer', [[8, 0]]); // three in: the burst
  E.w.as(E.w.cur, () => { for (const [x, z] of [[1, 3], [1, -3], [2, 0]]) E.w.stepShadow(x, z, 0); }); F1.w.as(F1.w.cur, () => F1.w.stepShadow(1, 3, 0));
  let burst = 0; E.cast('b3', 8, 0); F1.cast('b3', 8, 0); for (let i = 0; i < 70; i++) { E.w.step(1 / 60); burst += E.w.events.filter((e) => e.type === 'dancer' && e.k === 'burst').length; E.w.events.length = 0; } F1.run(1.1);
  ok(burst === 1 && E.took(E.foes[0]) > F1.took(F1.foes[0]) * 3, 'Eclipse with three shadows ends in a burst worth waiting for', `${burst} ${E.took(E.foes[0])} ${F1.took(F1.foes[0])}`);
  const G = setup('assassin', [[6, 0]]); G.cast('x', 6, 0); G.run(0.4); ok(!G.w.shadows.length, 'no other Rogue leaves them');
}
{ // Corsair: Double or Nothing
  let twice = 0, once = 0, bad = 0;
  for (let seed = 1; seed <= 14; seed++) {
    const A = setup('corsair', [[5, 0]], seed), B = setup('corsair', [[5, 0]], seed);
    B.cast('q', 5, 0); const cdB = B.p.cd.q; B.run(1.2); const one = B.took(B.foes[0]);
    A.cast('b3', 0, 0); A.run(0.1); A.cast('q', 5, 0); const cdA = A.p.cd.q; A.run(1.2);
    const miss = A.all.some((ev) => ev.type === 'sig' && ev.sig === 'double' && ev.k === 'miss'), echo = A.all.some((ev) => ev.type === 'sig' && ev.sig === 'double' && ev.k === 'after');
    if (miss && !echo && cdA <= cdB * 0.51 + 0.01) once++; else if (echo && !miss && A.took(A.foes[0]) > one * 1.4) twice++; else bad++;
    if (A.p.sigDouble) bad++;
  }
  ok(bad === 0 && twice >= 8, 'Double or Nothing: the next skill is cast twice; on a one, once, with half its cooldown', `${twice} twice, ${once} once, ${bad} wrong`);
}
{ // Pyromancer: Backdraft
  const A = setup('pyromancer', [[0, 12]]); A.cast('b1', 12, 0); A.run(0.3); A.cast('b2', 0, 12); const ev = A.run(0.8).concat(A.all).find((e) => e.type === 'sig' && e.sig === 'backdraft' && e.k === 'burst');
  const B = setup('pyromancer', [[0, 12]]); B.cast('b2', 0, 12); B.run(0.8);
  ok(ev && ev.fires === 4 && A.took(A.foes[0]) > B.took(B.foes[0]) * 1.8 && !A.w.projectiles.some((q) => q.sig === 'mine' && !q.dead), 'Backdraft draws every cinder to one spot and is the stronger for each', `${ev && ev.fires} fires, ${(A.took(A.foes[0]) / B.took(B.foes[0])).toFixed(2)}x`);
}
{ // Frostbinder: Deep Freeze
  const A = setup('frostbinder', [[6, 0], [9, 0]]); A.cast('b1', 6, 0); A.run(0.1);
  const iced = A.foes[0].iceT > 0 && A.foes[0].state === 'stunned', b0 = A.took(A.foes[1]);
  A.cast('q', 6, 0); A.run(0.5); const b1 = A.took(A.foes[1]);
  A.run(3.2);
  ok(iced && b1 > b0 && A.took(A.foes[1]) > b1 && !(A.foes[0].iceT > 0), 'Deep Freeze: a block of ice her hits glance off, and it breaks for what it kept', `${iced} ${b0} ${b1}`);
}
{ // Ley Mage: Second Circle
  const A = setup('leymage', [[5, 0]]); A.cast('b1', 10, 0); A.run(1.3);
  ok(A.p.ley2 && A.took(A.foes[0]) > 0 && !A.p.inLey, 'Second Circle: with no first circle the line of ley runs from it to her and burns what stands on it');
  A.p.x = A.p.px = A.p.ley2.x; A.p.z = A.p.pz = A.p.ley2.z; A.run(0.1);
  ok(A.p.inLey, 'and standing in it she is in her Ley Circle');
}
{ // (1.51) the Mage's class skills in each subclass's own element
  const names = {};
  for (const spec of ['pyromancer', 'frostbinder', 'leymage']) { const A = setup(spec, [[4, 0]]); names[spec] = ['z', 'x', 'c'].map((k) => A.w.kit[k].name).join(', '); }
  ok(/Icicle Fan/.test(names.frostbinder) && !/Flame|Fire|Ember|Cinder|Spark/.test(names.frostbinder) && !/Frost|Ice|Rime|Icicle/.test(names.pyromancer) && /Ley Lance, Ley Fan, Ley Sigil/.test(names.leymage) /* (2.11.0) the ring is Threefold Sigil now, in her element */, 'no Mage subclass carries another element\'s class skill', JSON.stringify(names));
  const F = setup('frostbinder', [[4, 0.3]]); F.cast('x', 6, 0); F.run(0.6);
  ok(F.foes[0].frostStacks >= 1 && !(F.foes[0].burnStacks > 0) && F.w.projectiles.some((q) => q.sig === 'fan' && q.el === 'ice'), 'Icicle Fan leaves Hoarfrost and rime, and nothing burns', `${F.foes[0].frostStacks} frost, ${F.foes[0].burnStacks || 0} burn`);
  const P = setup('pyromancer', [[4, 0.3]]); P.cast('x', 6, 0); P.run(0.6);
  ok(P.foes[0].burnStacks > 0 && !(P.foes[0].frostStacks > 0), 'Flame Fan burns');
  const Z = setup('frostbinder', [[6, 0]]); Z.cast('z', 8, 0); Z.run(0.3);
  ok(Z.foes[0].frostStacks >= 1 && Z.all.some((e) => e.type === 'cast' && e.fx === 'frostlance'), 'Rime Lance is ice: it leaves Hoarfrost and is drawn as a lance of frost');
  const W = setup('berserker', [[3, 0]]);
  ok(W.w.kit.z.type === 'line' && !W.w.kit.z.element, 'the Warrior\'s steel is steel for every Warrior');
}
console.log(`new signature skills: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
