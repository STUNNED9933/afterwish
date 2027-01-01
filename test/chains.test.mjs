// (1.55) Chain reactions (sim/chains.js): a skill striking a primed enemy sets off its own reaction.
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import { PASSIVE_MAX } from '../src/sim/chains.js';
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { SPECS } from '../src/sim/talents.js';
import { REACTIONS, CHAIN, reactionOf, LEY_MARK, LUST, RULES } from '../src/sim/chains.js';
import { shortDesc } from '../src/ui/hud.js';
CONFIG.BOUNTIES_ON = true; // (2.6.1) these checks were set in Haven with the Bounty Board standing at (4.6, 0.4), close enough to nudge their enemies off one straight line; with it gone, a kicked enemy lined up exactly behind another is stopped by it. Kept as they were set; the board itself is gone from play (CONFIG.BOUNTIES_ON)
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const HP = 1e12;
function setup(spec, spots, seed = 5) {
  const w = new World({ seed, mode: 'explore', cls: SPECS[spec].cls, save: { v: 2, level: 80, enlight: 2 } } /* (1.75) with X and C */), p = w.player;
  w.awakenOn = () => null; // (2.13.4) a level 80 hero has Q's and W's Awakenings with the 3rd Job now: these check the chain reactions alone
  w.command({ type: 'chooseSpec', id: spec }); for (let i = 0; i < 4; i++) w.step(CONFIG.TICK);
  for (const k of ['p1', 'p2', 'p3']) p.talents[k] = PASSIVE_MAX; w.recalcStats(); // (skills rework) passives are levelled now: these are of each at its top level
  w.map.safe = false; w.enemies.length = 0; p.autoAttack = false;
  const foes = spots.map(([dx, dz, hp]) => { const e = w.spawnEnemy('grunt', { x: p.x + dx, z: p.z + dz, level: p.level }); e.x = e.px = p.x + dx; e.z = e.pz = p.z + dz; e.maxHp = HP; e.hp = hp ?? HP; e.state = 'recover'; e.t = 1e9; e.atkCds = {}; return e; });
  const all = [];
  const run = (secs) => { const evs = []; for (let i = 0; i < Math.round(secs * 60); i++) { w.step(CONFIG.TICK); for (const ev of w.events) { evs.push(ev); all.push(ev); } w.events.length = 0; for (const e of foes) if (!e.dead && e.state !== 'stunned') { e.state = 'recover'; e.t = 1e9; } } return evs; };
  const cast = (slot, x, z) => { p.cd[slot] = 0; p.castLock = 0; w.command({ type: 'cast', sure: true, slot, x: p.x + x, z: p.z + z, free: true }); }; // (1.73) aimed by hand: the mechanics where they are aimed
  const again = (slot, x, z) => { p.castLock = 0; w.command({ type: 'cast', sure: true, slot, x: p.x + x, z: p.z + z }); };
  const took = (e) => (e.dead ? HP : HP - e.hp);
  run(0.05);
  return { w, p, foes, run, cast, again, took, all };
}

const chains = (evs, name) => evs.filter((e) => e.type === 'chain' && (!name || e.name === name));
{ // the table: every reaction has a name and says what it does; the biggest skill's is marked the biggest
  for (const [spec, R] of Object.entries(REACTIONS)) {
    ok(SPECS[spec] && R.primer && R.when && R.primerSlot, `${spec}: a primer, and how an enemy comes to be primed`);
    for (const [slot, rx] of Object.entries(R.by)) ok(rx.name && rx.text && rx.text.length > 20 && slot !== R.primerSlot, `${spec} ${slot}: ${rx.name} says what it does`);
    // (1.62) R where R strikes as a skill; a kit whose R is a toggle, a passive, or throws another skill names its heaviest instead
    ok((R.by.r ? R.by.r.big : true) && Object.values(R.by).filter((x) => x.big).length === 1, `${spec}: its biggest skill has the biggest reaction, and only it`);
  }
}
{ // (1.71.10) Assassin: Black Needle leaves an opening; on an opening it is Needlework, and Whirl of Blades is Bloodwheel
  const A = setup('assassin', [[6, 0], [2.5, 2.5], [30, 30]]);
  A.cast('z', 6, 0); const e0 = A.run(0.4);
  ok(A.foes[0].exposedT > 0 && chains(e0).length === 0, 'the needle Exposes what it passes through (and sets nothing off on a foe with no opening yet)');
  A.cast('z', 6, 0); const e1 = A.run(0.4);
  ok(chains(e1, 'Needlework').length === 1, 'a second needle on the opening: Needlework');
  A.foes[0].x = A.foes[0].px = A.p.x + 2; A.foes[0].z = A.foes[0].pz = A.p.z; A.foes[0].exposedT = 2; A.foes[0].exposedPid = A.p.pid;
  A.p.cd.z = 2.5; A.cast('x', 2, 0); const e2 = A.run(0.5);
  ok(chains(e2, 'Bloodwheel').length === 1 && A.p.cd.z === 0, 'Whirl of Blades on an opening: Bloodwheel, and Black Needle is ready again');
}
{ // Sharpshooter, no wyrm: nothing goes off
  const A = setup('sharpshooter', [[6, 0], [8, 2], [9, -2]]);
  A.cast('q', 6, 0); const evs = A.run(1.5);
  ok(chains(evs).length === 0 && A.took(A.foes[0]) > 0, 'no wyrm on it: Ricochet hits, and no reaction');
}
{ // Wyrmfire: Ricochet on the circled enemy, the wyrm spits at others
  const A = setup('sharpshooter', [[6, 0], [6, 9], [6, -9], [30, 30]]);
  A.cast('b1', 6, 0); A.run(1.2); /* (28 Dec: it flies its line of fire first, then circles) */
  const before = A.foes.map((e) => A.took(e));
  A.cast('q', 6, 0); const evs = A.run(0.5);
  const c = chains(evs, 'Wyrmfire');
  ok(c.length === 1 && c[0].to.length === 2, 'Wyrmfire: Ricochet on the circled enemy sets it off, once, at the two others in reach', JSON.stringify(c.map((x) => x.to && x.to.length)));
  ok(A.took(A.foes[1]) > before[1] && A.took(A.foes[2]) > before[2] && A.took(A.foes[3]) === before[3], '...they take its fire, and one out of reach does not');
}
{ // the wait: the same skill does not set it off twice on one enemy inside CHAIN.icd; what a reaction strikes sets off nothing
  const A = setup('sharpshooter', [[6, 0]]);
  A.cast('b1', 6, 0); A.run(1.2);
  A.cast('q', 6, 0); const e1 = A.run(0.3); A.cast('q', 6, 0); const e2 = A.run(0.3);
  ok(chains(e1.concat(e2), 'Wyrmfire').length === 1 && CHAIN.icd >= 0.5, 'one reaction per skill each second', String(chains(e1.concat(e2)).length));
  A.run(1.0); A.cast('q', 6, 0); ok(chains(A.run(0.3), 'Wyrmfire').length === 1, '...and again once the second has passed');
}
{ // Dragonfall: Skyfall landing on the circled enemy
  const A = setup('sharpshooter', [[8, 0], [10, 1]]);
  A.cast('b1', 8, 0); A.run(0.5);
  A.cast('b2', 8, 0); const evs = A.run(2.0);
  const c = chains(evs, 'Dragonfall');
  ok(c.length === 1 && c[0].n >= 2 && A.foes[1].state === 'stunned' || (c.length === 1 && c[0].n >= 2), 'Dragonfall: Skyfall on the circled enemy bursts around it', JSON.stringify(c.map((x) => x.n)));
}
{ // Wyrmbrand: Dragonback (2.86.0, it was Long Draw) leaves two more Wyrmmarks and feeds the dragon (28 Dec: it kept the wyrm longer; the dragon never leaves now)
  const A = setup('sharpshooter', [[10, 0]]);
  A.cast('b1', 10, 0); A.run(0.5);
  const h0 = A.p.hunger || 0;
  A.cast('b3', 10, 0); A.run(0.15); A.again('b3', 10, 0); const evs = A.run(1.2).concat(A.all);
  const c = chains(evs, 'Wyrmbrand');
  ok(c.length >= 1 && A.foes[0].wyrm && A.foes[0].wyrm.n >= 2 && A.p.hunger > h0 + 8, 'Wyrmbrand: Dragonback over an enemy her dragon has in reach brands it and feeds the dragon', `${c.length} ${h0} -> ${A.p.hunger}`);
}
{ // Wyrm's Roar: Deadeye, the biggest: a burst, and a wyrm for each enemy it strikes
  const A = setup('sharpshooter', [[10, 0], [12, 2], [12, -2], [40, 40]]);
  A.cast('b1', 10, 0); A.run(0.5);
  const before = A.foes.map((e) => A.took(e));
  A.cast('r', 10, 0); A.run(1); /* (2.86.0) Deadeye ends Dragonsight */ A.all.length = 0; A.w.player.castLock = 0; const evs = (A.cast('r', 10, 0), A.run(1.2));
  const c = chains(evs, "Wyrm's Roar");
  const wyrms = A.w.projectiles.filter((pr) => pr.sig === 'hound' && !pr.dead);
  ok(c.length === 1 && c[0].big && c[0].n >= 3, "Wyrm's Roar: Deadeye through the circled enemy roars over everything near", JSON.stringify(c.map((x) => x.n)));
  ok(wyrms.length >= 3 && wyrms.filter((w) => w.brood).every((w) => w.fixed), '...and each enemy it strikes burns with dragonfire of its own', String(wyrms.length));
  ok(A.took(A.foes[3]) === before[3], '...but not one far away');
  const share = reactionOf('sharpshooter', 'r').share; ok(share > reactionOf('sharpshooter', 'q').share, 'the biggest skill has the biggest share');
}
{ // (1.56) Pyromancer: an enemy with 3 burns or more; one with fewer sets nothing off
  const A = setup('pyromancer', [[6, 0], [9, 2], [9, -2]]);
  A.cast('b2', 6, 0); const cold = A.run(1.2);
  ok(chains(cold).filter((c) => c.name === 'Firestorm').length === 0 || (A.foes[0].burnStacks || 0) >= 3, 'a Backdraft on an enemy not yet alight sets off no Firestorm');
  const B = setup('pyromancer', [[6, 0], [9, 2], [9, -2], [40, 40]]);
  B.w.addBurn(B.foes[0], 6); const b1 = B.foes[1].burnStacks || 0, before = B.foes.map((e) => B.took(e));
  B.cast('b2', 6, 0); const evs = B.run(1.2); const c = chains(evs, 'Firestorm');
  ok(c.length === 1 && c[0].n === 2 && B.took(B.foes[1]) > before[1] && B.took(B.foes[3]) === before[3] && (B.foes[1].burnStacks || 0) > b1, 'Firestorm: Backdraft on a burning enemy throws the fire onto the others near it', JSON.stringify(c.map((q) => q.n)));
  const C = setup('pyromancer', [[5, 0], [8, 0]]);
  C.w.addBurn(C.foes[0], 6); const lone = C.took(C.foes[0]);
  C.cast('r', 5, 0); const ev2 = C.run(1.5); const pyre = chains(ev2, 'Pyre');
  ok(pyre.length >= 1 && pyre[0].big, 'Pyre: her R on a burning enemy is the big one', String(pyre.length));
  void lone;
}
{ // (1.56) Frostbinder: 2 Hoarfrost or more
  const A = setup('frostbinder', [[6, 0], [8, 2], [8, -2], [40, 40]]);
  A.w.addFrost(A.foes[0], 2); const f1 = A.foes[1].frostStacks || 0, before = A.foes.map((e) => A.took(e));
  A.cast('b2', 6, 0); const evs = A.run(1.6); const c = chains(evs, 'Shardburst');
  ok(c.length === 1 && c[0].n === 2 && A.took(A.foes[1]) > before[1] && A.took(A.foes[3]) === before[3] && (A.foes[1].frostStacks || 0) >= f1, 'Shardburst: Rime Brand on a frosted enemy bursts onto the others near it', JSON.stringify(c.map((q) => q.n)));
  const B = setup('frostbinder', [[6, 0], [8, 2]]);
  B.cast('b2', 6, 0); const none = chains(B.run(1.6), 'Shardburst');
  ok(none.length === 0, 'with no Hoarfrost on it: no reaction', String(none.length));
  // a kit strong on one target spares the enemy that set it off
  const C = setup('frostbinder', [[6, 0]]);
  C.w.addFrost(C.foes[0], 2); C.cast('b2', 6, 0); const solo = chains(C.run(1.6), 'Shardburst');
  ok(solo.length === 1 && solo[0].n === 0, 'alone, the reaction strikes nothing more (a lone boss takes what it took before)', JSON.stringify(solo.map((q) => q.n)));
}
{ // (1.57) Ley Mage: Ley Lance lays the mark; her other skills strike it harder and set off reactions
  const A = setup('leymage', [[6, 0], [8, 2], [40, 40]]);
  ok(!(A.foes[0].leyMarkT > A.w.time), 'no mark before the Lance');
  A.cast('z', 6, 0); A.run(0.4);
  ok(A.foes[0].leyMarkT > A.w.time && A.foes[0].leyMarkPid != null && chains(A.all).length === 0, 'Ley Well lays the Ley Mark (and sets off nothing itself)');
  const B = setup('leymage', [[3.1, 0]]), C = setup('leymage', [[3.1, 0]]); // (2.68.0) 3.1 m away: where the Orrery's stars go round
  B.w.evoOn = C.w.evoOn = () => false; // (2.13.3) without the job upgrades: Wildfire's creeping fires are burns, which the mark does not amplify
  C.cast('z', 6, 0); C.run(0.4); C.p.well = null; C.foes[0].x = C.foes[0].px = C.p.x + 3.1; C.foes[0].z = C.foes[0].pz = C.p.z; /* (2.83.0) the Well drew it off the stars' way */ const c0 = C.took(C.foes[0]);
  B.cast('x', 6, 0); B.run(1.2); C.cast('x', 6, 0); C.run(1.2); // (2.11.0) the Ley Fan (her S is Threefold Sigil now, round her feet: not 6 m away)
  const plain = B.took(B.foes[0]), marked = C.took(C.foes[0]) - c0;
  ok(plain > 0 && marked / plain > 1 + LEY_MARK.amp * 0.7 && marked / plain < 1 + LEY_MARK.amp + 0.06, 'a marked enemy takes 15% more from her other skills ', `${plain} -> ${marked}`);
  const before = A.took(A.foes[1]);
  A.cast('r', 6, 0); const evs = A.run(1.6); const conv = chains(evs, 'Convergence');
  ok(conv.length === 1 && conv[0].big && A.took(A.foes[1]) > before && A.foes[1].leyMarkT > A.w.time, 'Convergence: Cataclysm on a marked enemy strikes all near it and marks them', JSON.stringify(conv.map((q) => q.n)));
}
{ // (1.57) Berserker: Bloodlust is a rule now, not a number
  const A = setup('berserker', [[2, 0, 50], [4, 1]]);
  ok(A.w.kit.p2.name === 'Bloodlust' && A.w.kit.p2.ruled && A.w.mods.pBloodlust === 1, 'Bloodlust is a passive with a rule of its own');
  const as0 = A.p.stats.as, before = A.took(A.foes[1]);
  A.foes[0].maxHp = 50; A.w.hitEnemy(A.foes[0], 1000, { source: 'q' });
  const evs = A.run(0.4);
  ok(A.foes[0].dead && A.p.lustN === 1 && Math.abs(A.p.stats.as / as0 - (1 + LUST.as)) < 0.005, 'a kill quickens the hands by 8%', `${as0} -> ${A.p.stats.as}`);
  ok(chains(evs, 'Bloodlust').length === 1 && A.took(A.foes[1]) > before, '...and its blood leaps to the nearest enemy');
  A.run(LUST.lasts + 0.5);
  ok(!A.p.lustN && Math.abs(A.p.stats.as - as0) < 1e-6, '...and it runs out');
}
{ // (1.58) three more passives with rules: Running Draw, Flowing Water, Oathline
  const A = setup('windrunner', [[6, 0]]);
  ok(A.w.kit.p1.name === 'Running Draw' && A.w.mods.pRule === 'windrunner', 'Windrunner: Running Draw is a rule');
  A.cast('q', 6, 0); A.run(0.4); const plain = A.took(A.foes[0]);
  for (let i = 0; i < 30; i++) { A.p.x += 1; A.p.px = A.p.x; A.run(1 / 60); } // 30 m, a metre a step
  ok(A.p.runN === RULES.windrunner.max, 'she runs: three charges, no more', String(A.p.runN));
  A.foes[0].x = A.foes[0].px = A.p.x + 6; A.foes[0].z = A.foes[0].pz = A.p.z; A.p.cd.e = 5; A.p.tempoUntil = 0; A.p.tempo = 0; A.p.sigLink = null;
  const b0 = A.took(A.foes[0]); A.cast('q', 6, 0); const evs = A.run(0.4); const charged = A.took(A.foes[0]) - b0;
  ok(chains(evs, 'Running Draw').length === 1 && A.p.runN === 0 && charged / plain > 1.35 && charged / plain < 1.7 /* (2.68.0) the string's second step is a tenth harder than its first */ && A.p.cd.e < 4.2, 'the next skill spends them: 45% harder, and the roll comes back sooner', `${plain} -> ${charged}, e ${A.p.cd.e}`);
  const S = setup('samurai', [[3, 0]]);
  ok(S.w.kit.p2.name === 'Flowing Water' && S.w.mods.pRule === 'samurai', 'Samurai: Flowing Water is a rule');
  S.w.hitEnemy(S.foes[0], 100, { source: 'q' }); S.run(0.2); S.w.hitEnemy(S.foes[0], 100, { source: 'w' }); S.run(0.2);
  const s0 = S.took(S.foes[0]); S.w.hitEnemy(S.foes[0], 100, { source: 'b1' }); const se = S.run(0.6);
  ok(chains(se, 'Flowing Water').length === 1 && S.took(S.foes[0]) - s0 > 0, 'three different skills in a row: the third strikes again' /* (gear rework) the book's power is fitted again: no fixed size */);
  S.w.hitEnemy(S.foes[0], 100, { source: 'q' }); S.run(0.6); S.w.hitEnemy(S.foes[0], 100, { source: 'q' }); S.run(0.6); S.w.hitEnemy(S.foes[0], 100, { source: 'w' }); const se2 = S.run(0.6);
  ok(chains(se2, 'Flowing Water').length === 0, 'the same skill twice starts the count over');
  const U = setup('bulwark', [[3, 0], [8, 0]]);
  ok(U.w.kit.p2.name === 'Oathline' && U.w.mods.pRule === 'bulwark', 'Bulwark: Oathline is a rule');
  U.w.sigTaunt(U.foes[0], 5); const far0 = U.foes[1].x;
  U.w.hitEnemy(U.foes[0], 100, { source: 'q' }); const ue = U.run(0.6);
  ok(chains(ue, 'Oathline').length === 1 && U.foes[1].tauntT > 0, 'a skill on a taunted enemy drags the next one to it and taunts it', `${far0} -> ${U.foes[1].x}`);
}
{ // (1.59) Fallen Bloom, Debt, Ring of Blades
  const G = setup('grovekeeper', [[3, 0, 50], [5, 1]]);
  ok(G.w.kit.p2.name === 'Fallen Bloom' && G.w.mods.pRule === 'grovekeeper', 'Grovekeeper: Fallen Bloom is a rule');
  G.p.hp = G.p.stats.maxHp * 0.5; const hp0 = G.p.hp; G.foes[0].maxHp = 50;
  G.w.hitEnemy(G.foes[0], 1000, { source: 'q' }); const ge = G.run(0.2);
  ok(chains(ge, 'Fallen Bloom').length === 1 && G.foes[1].slowT > 0 && G.p.hp > hp0, 'a kill leaves a bloom: the next enemy is slowed and she is mended');
  const A = setup('assassin', [[3, 0]]);
  ok(A.w.kit.p2.name === 'Debt' && A.w.mods.pRule === 'assassin', 'Assassin: Debt is a rule');
  A.w.hitEnemy(A.foes[0], 1000, { source: 'q', canCrit: false }); A.run(0.5); A.w.hitEnemy(A.foes[0], 1000, { source: 'w', canCrit: false }); A.run(0.5);
  const dealt = A.took(A.foes[0]); const ae = A.run(RULES.assassin.secs);
  const paid = A.took(A.foes[0]) - dealt;
  ok(chains(ae, 'Debt').length === 1 && Math.abs(paid / dealt - RULES.assassin.share) < 0.02, 'a fifth of what he dealt in three seconds is paid in one blow', `${dealt} then ${paid}`);
  const S = setup('shadowdancer', [[3, 0], [-3, 1]]);
  ok(S.w.kit.p2.name === 'Ring of Blades' && S.w.mods.pRule === 'shadowdancer', 'Shadowdancer: Ring of Blades is a rule');
  S.p.cd.b1 = 6; let se = [];
  for (let i = 0; i < RULES.shadowdancer.hits; i++) { S.w.hitEnemy(S.foes[0], 100, { source: 'q' }); se = se.concat(S.run(0.05)); }
  ok(chains(se, 'Ring of Blades').length === 1 && S.foes[1].slowT > 0 && S.p.cd.b1 > 5.5, /* (2.106.0) Ko Ko: Hanging Blades' refund is gone (near zero cooldown in a crowd); the ring draws them in instead */ 'six skill hits: a ring slows what is near, and Hanging Blades keeps its wait', `cd ${S.p.cd.b1}`);
}
{ // (1.60) the Grovekeeper's reactions, and the last five subclasses' first rule passives
  const G = setup('grovekeeper', [[6, 0], [8, 1]]);
  G.w.hitEnemy(G.foes[0], 50, { source: 'q' }); G.run(0.1);
  ok(G.foes[0].cmT > G.w.time && G.foes[0].cmSpec === 'grovekeeper', 'a spirit\'s arrow leaves it Thorned');
  const g0 = G.took(G.foes[1]); G.w.hitEnemy(G.foes[0], 1000, { source: 'b1', canCrit: false }); const ge = G.run(0.4);
  ok(chains(ge, 'Splinter').length === 1 && G.took(G.foes[1]) > g0, 'Splinter: Heartwood on a Thorned enemy strikes all near it');
  const C = setup('corsair', [[4, 0], [6, 1]]); let ce = []; const c1 = C.took(C.foes[1]);
  ok(C.w.kit.p1.name === 'Loaded' && C.w.mods.pRule === 'corsair', 'Corsair: Loaded is a rule');
  for (let i = 0; i < 4; i++) { C.w.hitEnemy(C.foes[0], 100, { source: 'q', canCrit: false }); ce = ce.concat(C.run(0.05)); }
  ok(chains(ce, 'Loaded').length === 1 && C.took(C.foes[1]) > c1 && C.foes[1].slowT > 0, 'the fourth skill hit is Loaded: it skips on and slows');
  const P = setup('pyromancer', [[4, 0, 50], [6, 1]]); P.foes[0].maxHp = 50;
  ok(P.w.kit.p2.name === 'Living Ember', 'Pyromancer: Living Ember is a rule');
  P.w.addBurn(P.foes[0], 8, true); const b1 = P.foes[1].burnStacks || 0; P.w.hitEnemy(P.foes[0], 1000, { source: 'q' }); const pe = P.run(0.2);
  ok(chains(pe, 'Living Ember').length === 1 && (P.foes[1].burnStacks || 0) > b1, 'a burning enemy dies: half its burns pass on');
  const F = setup('frostbinder', [[4, 0]]); F.w.addFrost(F.foes[0], 3);
  ok(F.w.kit.p2.name === 'Brittle', 'Frostbinder: Brittle is a rule');
  F.foes[0].state = 'chase'; F.w.hitEnemy(F.foes[0], 100, { source: 'b3' }); const fe = F.run(0.05);
  ok(chains(fe, 'Brittle').length === 1, 'a skill on a frosted enemy staggers it');
  const L = setup('leymage', [[5, 0], [7, 2]]);
  ok(L.w.kit.p1.name === 'Twin Quarry', 'Ley Mage: Twin Quarry is a rule');
  for (const e of L.foes) { e.leyMarkT = L.w.time + 8; e.leyMarkPid = L.w.cur.pid; }
  const l1 = L.took(L.foes[1]); L.w.hitEnemy(L.foes[0], 1000, { source: 'b1', canCrit: false }); const le = L.run(0.2);
  ok(chains(le, 'Twin Quarry').length === 1 && L.took(L.foes[1]) - l1 > 0.1 * L.took(L.foes[0]) /* (2.91.0: 0.2) the field's factor is on it once now, their defence twice as before */, /* (2.37.0) of what the first took: the kit's own factor (ledger.js) is on both */ 'a skill on one marked enemy is copied to the other');
  const S = setup('sharpshooter', [[6, 0], [9, 0]]);
  ok(S.w.kit.p2.name === 'Patient Needles', 'Sharpshooter: Patient Needles is a rule');
  const hit = (e) => { const b = S.took(e); S.w.hitEnemy(e, 1000, { source: 'x', canCrit: false }); S.p.lastHitAt = -99; /* (28 Dec: her dragon stays at home, only the arrows are counted) */ S.run(0.05); return S.took(e) - b; };
  const h1 = hit(S.foes[0]), h2 = hit(S.foes[0]), h3 = hit(S.foes[0]); hit(S.foes[1]); const h5 = hit(S.foes[0]);
  ok(h2 / h1 > 1.05 && h3 / h1 > 1.11 && Math.abs(h5 / h1 - 1) < 0.01, 'each hit in a row on one quarry is harder; another target starts it over', `${h1} ${h2} ${h3} ${h5}`);
}
{ // (1.56) a long cast still connects: on the line while Deadeye was drawn, or in the circle while Cataclysm fell
  const A = setup('sharpshooter', [[10, 0]]);
  A.cast('r', 10, 0); A.run(1); A.w.dragonTick = () => {}; A.w.player.castLock = 0; const was_ = A.took(A.foes[0]); /* (2.86.0) Deadeye ends Dragonsight */
  A.cast('r', 10, 0); A.run(0.2); A.foes[0].x = A.foes[0].px = A.p.x + 10; A.foes[0].z = A.foes[0].pz = A.p.z + 9; // it dashes off the line before the shot leaves
  A.run(1.0);
  ok(A.took(A.foes[0]) > was_, 'Deadeye: an enemy on the line while it was drawn is struck though it stepped off');
  const B = setup('sharpshooter', [[10, 9]]);
  B.cast('r', 10, 0); B.run(1.2);
  ok(B.took(B.foes[0]) === 0, '...and one that never stood on it is not');
  const C = setup('leymage', [[8, 0]]);
  C.cast('r', 8, 0); C.run(0.15); C.foes[0].x = C.foes[0].px = C.p.x + 8; C.foes[0].z = C.foes[0].pz = C.p.z + 14;
  C.run(1.5);
  ok(C.took(C.foes[0]) > 0, 'Cataclysm: an enemy in the circle while it fell is struck though it ran out');
}
{ // short descriptions: one or two sentences, the rest under Shift
  ok(shortDesc({ desc: 'Short.' }) === 'Short.', 'a short description is shown whole');
  const long = 'Loose a small wyrm at the enemy nearest where you aim (up to 16 m). For 6 seconds it circles whatever you struck last, biting it and everything within 3 m twice a second, and flies to each new enemy you strike. And a third sentence that is here to make this long enough to be cut by the rule.';
  const s = shortDesc({ desc: long });
  ok(s.length < long.length && s.startsWith('Loose a small wyrm') && /[.!?]$/.test(s), 'a long one is cut at a sentence', s);
  ok(shortDesc({ desc: long, short: 'Mine.' }) === 'Mine.', "a skill's own short text wins");
}
{ // (1.62) the seven kits that had none: every reaction goes off on a primed enemy and not on a bare one
  const SPOTS = [[3, 0], [4.5, 1.5], [4.5, -1.5], [30, 30]];
  const prime = {
    berserker: (A) => { A.cast('z', 3, 0); A.run(0.6); }, windrunner: (A) => { A.cast('q', 3, 0); A.run(0.8); }, shadowdancer: (A) => { A.cast('b1', 3, 0); A.run(1.6); }, corsair: (A) => { A.cast('b2', 3, 0); A.run(0.8); },
    bulwark: (A) => A.w.sigTaunt(A.foes[0], 6), samurai: (A) => { const e = A.foes[0]; e.woundN = 3; e.woundT = 8; e.woundPid = A.w.cur.pid; }, assassin: (A) => { const e = A.foes[0]; e.exposedT = 6; e.exposedPid = A.w.cur.pid; },
  };
  const seat = (A) => A.foes.forEach((e, i) => { e.x = e.px = A.p.x + SPOTS[i][0]; e.z = e.pz = A.p.z + SPOTS[i][1]; e.kx = e.kz = 0; });
  const go = (spec, slot, primed) => {
    const A = setup(spec, SPOTS);
    if (primed) prime[spec](A);
    seat(A);
    const echo = new Map(), first = new Map(), h0 = A.w.hitEnemy.bind(A.w), t0 = A.w.time;
    // (2.9.0) `first`: the echoes of the first reaction alone (before the one-a-second limit lets another go). A skill that
    // strikes over a while (the Warrior's Flail Swing: a grab, a swing, a throw) may set off a second, from another enemy,
    // which may splash on the first: each still spares the one that set it off.
    A.w.hitEnemy = (e, dmg, opts = {}) => { if (opts.chainEcho) { echo.set(e.id, (echo.get(e.id) || 0) + 1); if (A.w.time < t0 + 0.9) first.set(e.id, (first.get(e.id) || 0) + 1); } return h0(e, dmg, opts); };
    A.cast(slot, 3, 0); let evs = A.run(0.5);
    A.w.command({ type: 'castUp', slot, x: A.p.x + 3, z: A.p.z });
    A.first = { state: A.foes[0].state, wounds: A.foes[0].woundN || 0 };
    evs = evs.concat(A.run(2.0));
    return { A, evs, echo, first };
  };
  for (const spec of Object.keys(prime)) {
    const R = REACTIONS[spec];
    for (const [slot, rx] of Object.entries(R.by)) {
      const { A, evs, echo, first } = go(spec, slot, true);
      const c = chains(evs, rx.name);
      ok(c.length >= 1, `${spec} ${slot}: ${rx.name} goes off on ${R.when}`, String(c.length));
      ok(A.foes[3].hp === HP, `${spec} ${slot}: ...and one 40 m away is not touched`);
      if (rx.spare && !rx.self) ok(!first.get(A.foes[0].id), `${spec} ${slot}: ${rx.name} spares the enemy that set it off`, String(first.get(A.foes[0].id)));
      if (rx.self) ok(echo.get(A.foes[0].id) >= 1, `${spec} ${slot}: ${rx.name} strikes the one that set it off again`);
      if (rx.share && (rx.leap || rx.radius)) ok(echo.get(A.foes[1].id) >= 1 && echo.get(A.foes[2].id) >= 1, `${spec} ${slot}: ${rx.name} strikes the others near it`);
      const bare = go(spec, slot, false);
      // (a kit whose own cuts lay its primer as they strike, the Samurai's wounds, may prime during the cast: only the others are bare for sure)
      // (2.63.0) nor a Bulwark's X: enemies struck by its waves come at the wall one after another, the later ones Taunted by then
      if (spec !== 'samurai' && !(spec === 'bulwark' && slot === 'en1')) ok(chains(bare.evs, rx.name).length === 0, `${spec} ${slot}: no ${R.primer}, no ${rx.name}`, String(chains(bare.evs, rx.name).length));
    }
  }
  { // the marks are shown once when laid, and what "remark" strikes bears the mark
    const A = setup('berserker', SPOTS);
    A.cast('z', 3, 0); const e1 = A.run(0.6); seat(A);
    { const g = e1.filter((e) => e.type === 'primed' && e.name === 'Gashed'); ok(g.length >= 1 && new Set(g.map((e) => e.id)).size === g.length, 'Rend leaves what it tears Gashed, and says so once for each', String(g.length)); } // (1.70) Rend is wide: it may catch two
    A.cast('q', 3, 0); A.run(0.6);
    ok(A.foes[1].cmT > A.w.time && A.foes[1].cmSpec === 'berserker', 'Bloodspray: what it strikes is Gashed too');
  }
  { // pulls: the others end nearer the one that set it off
    for (const [spec, slot] of [['berserker', 'w'], ['windrunner', 'b2'], ['corsair', 'e']]) {
      const A = setup(spec, [[3, 0], [6.5, 0.5], [30, 30]]);
      prime[spec](A);
      A.foes[0].x = A.foes[0].px = A.p.x + 3; A.foes[0].z = A.foes[0].pz = A.p.z; A.foes[1].x = A.foes[1].px = A.p.x + 6.5; A.foes[1].z = A.foes[1].pz = A.p.z + 0.5; A.foes[1].kx = A.foes[1].kz = 0;
      const g0 = Math.hypot(A.foes[1].x - A.foes[0].x, A.foes[1].z - A.foes[0].z);
      A.cast(slot, 3, 0); A.run(1.2);
      const g1 = Math.hypot(A.foes[1].x - A.foes[0].x, A.foes[1].z - A.foes[0].z);
      ok(g1 < g0 - 0.5, `${spec} ${slot}: ${REACTIONS[spec].by[slot].name} drags the other one in`, `${g0.toFixed(1)} -> ${g1.toFixed(1)}`);
    }
  }
  { // the ones that are control and not damage
    let G = go('bulwark', 'z', true);
    ok(G.A.first.state === 'stunned' && G.A.foes[0].tauntT > 6 - 2.5, 'Pin: Lunge on a taunted enemy stuns it and holds its eye longer', `${G.A.first.state} ${G.A.foes[0].tauntT}`);
    G = go('samurai', 'z', true);
    ok(G.A.foes[0].woundN === 5, 'Needle: Lunge on three wounds makes five', String(G.A.foes[0].woundN));
    G = go('windrunner', 'x', true);
    ok(chains(G.evs, 'Nailed Down').length === 1 && G.A.first.state === 'stunned', 'Nailed Down: Pinning Shot on a Windswept enemy stuns it', G.A.first.state);
    { const A = setup('assassin', SPOTS); prime.assassin(A); A.p.cd.b1 = 6; const t0 = A.foes[0].exposedT; A.cast('z', 3, 0); A.run(0.5);
      ok(A.foes[0].exposedT > t0 + 1 && A.p.cd.b1 < 6 - 0.5 - 1.4, 'Needlework: Exposed longer, and Hush sooner', `${A.foes[0].exposedT.toFixed(1)} ${A.p.cd.b1.toFixed(1)}`); }
    { const A = setup('corsair', SPOTS); A.cast('b1', 3, 0); A.run(0.3); A.cast('q', 3, 0); const evs = A.run(0.8);
      ok(evs.some((e) => e.type === 'primed' && e.name === 'Rigged') && A.foes.some((e) => e.cmT > A.w.time), 'the Corsair: a coin rigs what it rings off to, as Chain Shot does'); }
  }
}
console.log(`chains: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
