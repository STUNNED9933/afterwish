// (1.62) Every passive of every subclass has a rule of its own (sim/chains.js PR and RULES; sim/skillbook.js).
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import { PASSIVE_MAX } from '../src/sim/chains.js';
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { SPECS } from '../src/sim/talents.js';
import { BOOK, PASSIVE_SLOTS } from '../src/sim/skillbook.js';
import { PR, REACTIONS, LEY_MARK } from '../src/sim/chains.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const near = (a, b, tol = 0.012) => Math.abs(a / b - 1) < tol;
const HP = 1e12;
/** (skills rework) a give-back written in seconds: its share of the old half-time pace, or whole on a skill of the 2-minute cycle (sim/rotation.js) */
const GB = (A, k) => (A.w.kit[k] && A.w.kit[k].realCd ? 1 : CONFIG.CD_BASE);
function setup(spec, more = []) {
  const w = new World({ seed: 7, mode: 'explore', cls: SPECS[spec].cls, save: { v: 2, level: 80 } }), p = w.player;
  w.command({ type: 'chooseSpec', id: spec }); for (let i = 0; i < 4; i++) w.step(CONFIG.TICK);
  for (const k of PASSIVE_SLOTS) p.talents[k] = PASSIVE_MAX; w.recalcStats(); // (skills rework) passives are levelled now: these checks are of each at its top level
  w.map.safe = false; w.enemies.length = 0; p.autoAttack = false;
  const mk = (dx, dz) => { const e = w.spawnEnemy('grunt', { level: p.level }); e.x = e.px = p.x + dx; e.z = e.pz = p.z + dz; e.maxHp = e.hp = HP; e.state = 'recover'; e.t = 1e9; return e; };
  const e = mk(4, 0), others = more.map(([dx, dz]) => mk(dx, dz));
  const hit = (opts = {}, on = e) => { const h = on.hp; w.hitEnemy(on, 1000, { canCrit: false, ...opts }); return h - on.hp; };
  const run = (secs) => { const evs = []; for (let i = 0; i < Math.round(secs * 60); i++) { w.step(CONFIG.TICK); for (const ev of w.events) evs.push(ev); w.events.length = 0; for (const o of w.enemies) if (!o.dead && o.state !== 'stunned') { o.state = 'recover'; o.t = 1e9; } } return evs; };
  return { w, p, e, others, hit, run, cm: w.critMultiplier(0), pid: w.cur.pid };
}
{ // all of them: a rule, and words that say what it is
  let n = 0;
  for (const spec of Object.keys(SPECS)) for (const k of PASSIVE_SLOTS) { const a = BOOK[spec][k]; n++; ok(a && a.ruled && a.desc.length > 40 && !/always on, nothing to press/.test(a.desc), `${spec} ${k}: ${a && a.name} has a rule of its own`); }
  ok(n === 3 * Object.keys(SPECS).length, 'three passives for every path (thirty-six; forty-five with the Mender open)', String(n));
  for (const spec of Object.keys(SPECS)) ok(new Set(PASSIVE_SLOTS.map((k) => BOOK[spec][k].desc)).size === 3, `${spec}: three different passives`);
  const A = setup('berserker'); ok(near(A.hit(), A.hit(), 1e-9), 'a plain blow is the same twice (what the sums below rest on)');
}
{ // Berserker
  const A = setup('berserker'); const was = A.w.mods.lowHpDmg; A.w.mods.lowHpDmg = 0; A.p.rage = 0; const d0 = A.hit(); A.p.rage = 4; const d1 = A.hit(); A.w.mods.lowHpDmg = was; // (2.85.0) by his Rage now, not the health he has lost
  ok(near(d1 / d0, 1 + 0.4 * PR.redMist.max), 'Red Mist: two fifths of his Rage, 4.4% harder', (d1 / d0).toFixed(3));
  A.p.rage = 10; ok(A.w.prBefore(A.e, {}) <= 1 + PR.redMist.max + 1e-9 && A.w.prBefore(A.e, {}) > 1 + PR.redMist.max - 0.01, '...11% at the most');
  A.p.rage = 0; A.p.hp = A.p.stats.maxHp; A.e.cmT = A.w.time + 5; A.e.cmPid = A.pid; A.e.cmSpec = 'berserker';
  ok(near(A.hit() / d0, 1 + PR.noMercy.amp), 'No Mercy: a Gashed enemy takes more');
  A.p.cd.z = 2; A.e.hp = 1; A.hit({ source: 'q' }); ok(A.e.dead && A.p.cd.z === 0, 'No Mercy: a Gashed enemy dies, and Lunge is ready', String(A.p.cd.z));
}
{ // Bulwark
  const A = setup('bulwark'); const d0 = A.hit(); A.w.sigTaunt(A.e, 9);
  for (let i = 0; i < 3; i++) A.hit({ source: 'q' });
  ok(A.p.resolveN === 3 && near(A.hit() / d0, 1 + 3 * PR.resolve.per) && near(A.w.prGuard(A.p), 3 * PR.resolve.per, 1e-6), 'Oathkeeper: three skills on a taunted enemy, three Resolve: harder hits, lighter blows', `${A.p.resolveN}`);
  for (let i = 0; i < 9; i++) A.hit({ source: 'q' }); ok(A.p.resolveN === PR.resolve.max, '...six at the most');
  A.run(PR.resolve.lasts + 0.5); ok(!A.p.resolveN, '...and it fades');
  const B = setup('bulwark'); const b0 = B.hit({ source: 'x' });
  B.w.prStore(B.p, B.p.stats.maxHp * 0.3, 0); ok(near(B.p.bastion, PR.bastion.keep, 1e-6), "Dawn's Weight: half of what is turned aside is stored", String(B.p.bastion));
  B.p.bastion = 1; ok(near(B.hit({ basic: true, source: 'basic' }) / B.hit({ basic: true, source: 'basic' }), 1) && B.p.bastion === 1, '...a basic attack does not let it go');
  ok(near(B.hit({ source: 'x' }) / b0, 1 + PR.bastion.most) && B.p.bastion === 0, '...the next skill does: 60% harder when full');
  ok(near(B.hit({ canCrit: true, forceCrit: true }) / B.hit(), B.cm + PR.bastion.crit), '...and his crits keep 15 points');
}
{ // Samurai
  const A = setup('samurai'); const c0 = A.hit({ canCrit: true, forceCrit: true, wound: true });
  A.e.woundN = 5; A.e.woundT = 8; A.e.woundPid = A.pid;
  ok(near(A.hit({ canCrit: true, forceCrit: true, wound: true }) / c0, (A.cm + PR.stillness.crit) / A.cm), 'Stillness: a crit on five Open Wounds');
  const B = setup('samurai'); const d0 = B.hit({ source: 'q', wound: true, chainEcho: false }); B.p.flow = null; B.p.cd.w = 5; B.p.cd.e = 5; B.p.cd.q = 5;
  const C = setup('samurai'); C.p.cd.w = 5; C.p.cd.e = 5; C.p.cd.q = 5; const c1 = C.hit({ source: 'q', wound: true });
  ok(near(c1 / d0, 1 + 2 * PR.oneCut.per), 'One Cut: two other skills coming back, 4% harder (its own does not count)', (c1 / d0).toFixed(3));
}
{ // Windrunner
  const A = setup('windrunner'); A.p.cd.w = 5; A.p.cd.b2 = 0.3; A.hit({ source: 'q' });
  ok(near(A.p.cd.w, 5 - PR.tailwind.back * GB(A, 'w'), 1e-6) /* (gear rework) the cooldowns are half what they were, and a give-back is its share */ && A.p.cd.b2 === 0, 'Tailwind: Headwind through an enemy takes time off the others', String(A.p.cd.w));
  for (let i = 0; i < 5; i++) A.hit({ source: 'q' }, A.e); ok(A.p.cd.w >= 5 - PR.tailwind.back * GB(A, 'w') * PR.tailwind.most - 1e-6, '...three enemies a cast at the most', String(A.p.cd.w));
  const B = setup('windrunner'); const ds = []; for (let i = 0; i < PR.galeHeart.every; i++) ds.push(B.hit({ basic: true, source: 'basic' }));
  ok(ds[PR.galeHeart.every - 1] / ds[0] > 1 + PR.galeHeart.more * 0.7 && near(ds[1] / ds[0], 1) && B.e.cmT > B.w.time && B.e.cmSpec === 'windrunner', 'Gale Heart: the fifth arrow is a gale arrow, and leaves it Windswept', ds.map((x) => Math.round(x)).join(','));
}
{ // Assassin
  const A = setup('assassin'); const lone = A.hit({ canCrit: true, forceCrit: true }) / A.hit();
  const B = setup('assassin', [[5, 1]]); const crowd = B.hit({ canCrit: true, forceCrit: true }) / B.hit();
  ok(near(lone, A.cm + PR.keenEdge.base + PR.keenEdge.crit) && near(crowd, B.cm + PR.keenEdge.base), 'Keen Edge: crits are worth more, and more again on an enemy with nobody near it', `${lone.toFixed(2)} ${crowd.toFixed(2)}`);
  const d0 = A.hit(); A.e.hp = A.e.maxHp * 0.3; ok(near(A.hit() / d0, 1 + PR.coup.amp), 'Coup de Grace: below 40% it takes a fifth more');
  A.p.cd.b1 = A.p.cd.b3 = 10; A.e.hp = 1; A.hit({ source: 'z' }); ok(A.e.dead && near(A.p.cd.b1, 10 - PR.coup.back * GB(A, 'b1'), 1e-6) && near(A.p.cd.b3, 10 - PR.coup.back * GB(A, 'b3'), 1e-6), '...and a kill takes 3 seconds off his signature skills', String(A.p.cd.b1));
}
{ // Shadowdancer
  const A = setup('shadowdancer'); A.w.addShadow('t', A.p.x - 20, A.p.z, 0); const d0 = A.hit(); A.w.addShadow('t', A.e.x + 2, A.e.z, 0);
  ok(near(A.hit() / d0, 1 + PR.twinShadows.amp), 'Twin Shadows: an enemy near her shadow takes more (and not one far from it)', (A.hit() / d0).toFixed(3));
  const c0 = A.hit({ canCrit: true, forceCrit: true }); A.e.cmT = A.w.time + 5; A.e.cmPid = A.pid; A.e.cmSpec = 'shadowdancer';
  ok(near(A.hit({ canCrit: true, forceCrit: true }) / c0, (A.cm + PR.moonlit.crit) / A.cm), 'Moonlit Edge: a crit on a Bladed enemy');
}
{ // Corsair
  const A = setup('corsair'); A.p.diceT = 0; const d0 = A.hit(); A.p.diceT = 5; A.p.diceDmg = 0;
  ok(near(A.hit() / d0, 1 + PR.barrels.amp), "Loaded Barrels: while the dice's luck is on him");
  A.p.diceT = 0; const cs = []; for (let i = 0; i < 7; i++) cs.push(A.hit({ canCrit: true, forceCrit: true }));
  ok(near(cs[2] / cs[0], (A.cm + 2 * PR.nerve.per) / A.cm) && near(cs[6] / cs[0], (A.cm + PR.nerve.max * PR.nerve.per) / A.cm), "Gambler's Nerve: each crit in a row is worth more, to five", cs.map((x) => (x / cs[0]).toFixed(2)).join(','));
  A.w.prNoCrit({}); ok(near(A.hit({ canCrit: true, forceCrit: true }) / cs[0], 1), '...and a hit that does not crit starts it over');
}
{ // Pyromancer
  const A = setup('pyromancer'); const d0 = A.hit(); A.e.burnT = 3; A.e.burnStacks = 4;
  ok(near(A.hit() / d0, 1 + 4 * PR.kindling.per), 'Kindling: harder for each burn'); A.e.burnStacks = 30; ok(near(A.hit() / d0, 1 + PR.kindling.max * PR.kindling.per), '...six at the most');
  A.e.burnT = 0; A.e.burnStacks = 0; A.p.stokeN = 2; A.p.stokeT = A.w.time + 5; ok(near(A.hit() / d0, 1 + 2 * PR.phoenix.per), 'Phoenix Heart: stoked twice');
  const B = setup('pyromancer', [[5, 1]]); B.e.burnT = 5; B.e.burnStacks = 3; B.w.hitEnemy(B.e, 1000, { source: 'b1', canCrit: false });
  ok(B.p.stokeN === 1 && B.p.stokeT > B.w.time, '...a chain reaction set off stokes her', String(B.p.stokeN));
}
{ // Frostbinder
  const A = setup('frostbinder'); A.p.coldAt = A.w.time + 99; const d0 = A.hit({ source: 'x' }); A.e.frostT = 5; A.e.frostStacks = 3; A.e.frostLock = 0;
  const d1 = A.hit({ source: 'x' }); ok(near(d1 / d0, 1 + PR.winter.amp), "Winter's Heart: the frosted take more", (d1 / d0).toFixed(3));
  A.p.coldAt = 0; A.e.frostT = 5; A.e.frostStacks = 3; const d2 = A.hit({ source: 'x', canCrit: true });
  ok(d2 / d1 > A.cm * (1 + PR.coldFocus.more) * 0.97 && A.p.coldAt > A.w.time, 'Cold Focus: a sure crit, and heavier, on the cold', (d2 / d1).toFixed(2));
  const B = setup('frostbinder'); B.e.x = B.e.px = B.p.x + 3; B.run(PR.winter.every + 0.3); ok(B.e.frostStacks >= 1, "Winter's Heart: the cold round her lays Hoarfrost", String(B.e.frostStacks));
  const C = setup('frostbinder'); C.e.x = C.e.px = C.p.x + 12; C.run(PR.winter.every + 0.3); ok(!(C.e.frostStacks >= 1), '...not 12 m away');
}
{ // Ley Mage
  const A = setup('leymage'); const t = A.w.time; A.e.leyMarkT = t + 8; A.e.leyMarkPid = A.pid; A.e.leySince = t; const d0 = A.hit();
  A.e.leySince = t - 5; ok(near(A.hit() / d0, 1 + 5 * PR.clearSight.per), 'Clear Sight: a mark five seconds old gives 5% more');
  A.e.leySince = t - 60; ok(near(A.hit() / d0, 1 + PR.clearSight.max), '...ten at the most');
  A.e.leySince = t; A.p.ley = { x: A.p.x, z: A.p.z, r: 40, t: 5, dmg: 0, next: 9 }; /* (2.90.0) under her feet */ ok(near(A.hit() / d0, 1 + PR.leyHeart.amp), 'Ley Heart: an enemy in her circle');
  A.p.ley = { x: A.p.x, z: A.p.z, r: 0.1, t: 5, dmg: 0, next: 9 }; ok(near(A.hit() / d0, 1), '...not one outside it');
  const B = setup('leymage'); B.w.hitEnemy(B.e, 1000, { source: LEY_MARK.slot, canCrit: false }); ok(B.e.leySince === B.w.time, 'the Lance writes down when its mark began');
}
{ // Sharpshooter
  const A = setup('sharpshooter'); const d0 = A.hit();
  for (let i = 0; i < 3; i++) A.hit({ sigPet: true, source: 'b1' });
  ok(A.p.dbN === 3 && near(A.hit() / d0, 1 + 3 * PR.dragonBlood.per), "Dragon's Blood: three bites, three times warmed", String(A.p.dbN));
  A.p.dbN = 0; A.p.dbT = 0; const plain = A.hit({ canCrit: true, forceCrit: true }) / A.hit();
  A.p.cd.b1 = 0; A.p.castLock = 0; A.w.command({ type: 'cast', sure: true, slot: 'b1', x: A.e.x, z: A.e.z }); A.run(1.3); // (28 Dec) it flies its line of fire first, then circles
  ok(!!REACTIONS.sharpshooter.primed(A.w, A.e, A.pid), 'her dragon has it within reach');
  A.p.dbN = 0; A.p.dbT = 0; const eyed = A.hit({ canCrit: true, forceCrit: true }) / A.hit();
  ok(near(plain, A.cm) && near(eyed, A.cm + PR.huntersEye.crit), "Hunter's Eye: a crit on the one her wyrm circles", `${plain.toFixed(2)} ${eyed.toFixed(2)}`);
}
{ // Grovekeeper
  const A = setup('grovekeeper'); const d0 = A.hit(); A.w.turrets.push({ id: 9e6, pid: A.pid, slot: 'q', x: A.p.x + 2, z: A.p.z, hp: 1, maxHp: 1, next: 99, fast: 0, facing: 0, shotT: 0 });
  ok(near(A.hit() / d0, 1 + PR.deepRoots.amp), 'Deep Roots: near one of her spirits'); A.w.turrets.length = 0;
  A.p.growN = 3; ok(near(A.hit() / d0, 1 + 3 * PR.oldGrowth.per), 'Old Growth: grown three times');
  const B = setup('grovekeeper'); let grew = 0;
  for (let i = 0; i < 10; i++) { B.hit(); grew += B.run(1).filter((ev) => ev.type === 'chain' && /^Old Growth/.test(ev.name)).length; }
  ok(B.p.growN === 2 && grew === 2, '...ten seconds of a fight: twice (every 4 seconds)', `${B.p.growN} ${grew}`);
  B.run(PR.oldGrowth.rest + 0.5); ok(!B.p.growN, '...five seconds without a blow, and it is gone', String(B.p.growN));
}
console.log(`passives: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
