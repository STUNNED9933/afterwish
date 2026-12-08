// (1.36) Signature skills (src/sim/signature.js): each does what its text says.
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { BOOK } from '../src/sim/skillbook.js';
import { SPECS } from '../src/sim/talents.js';
import { SIG, inLane, curveAt } from '../src/sim/signature.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const HP = 1e12;
function setup(spec, spots) {
  const w = new World({ seed: 5, mode: 'explore', cls: SPECS[spec].cls, save: { v: 2, level: 80 } }), p = w.player;
  w.command({ type: 'chooseSpec', id: spec }); for (let i = 0; i < 4; i++) w.step(CONFIG.TICK);
  w.map.safe = false; w.enemies.length = 0; p.autoAttack = false;
  const foes = spots.map(([dx, dz, hp]) => { const e = w.spawnEnemy('grunt', { x: p.x + dx, z: p.z + dz, level: p.level }); e.x = e.px = p.x + dx; e.z = e.pz = p.z + dz; e.maxHp = HP; e.hp = hp ?? HP; e.state = 'recover'; e.t = 1e9; e.atkCds = {}; return e; });
  const run = (secs, each) => { const evs = []; for (let i = 0; i < Math.round(secs * 60); i++) { w.step(CONFIG.TICK); for (const ev of w.events) evs.push(ev); w.events.length = 0; for (const e of foes) if (!e.dead && e.state !== 'stunned') { e.state = 'recover'; e.t = 1e9; } if (each) each(i); } return evs; };
  const cast = (slot, x, z) => { p.cd[slot] = 0; p.castLock = 0; w.command({ type: 'cast', slot, x: p.x + x, z: p.z + z }); };
  const took = (e) => (e.dead ? HP : HP - e.hp);
  return { w, p, foes, run, cast, took };
}
// every subclass has one, and its text names what the numbers say
{
  let n = 0;
  for (const [spec, B] of Object.entries(BOOK)) for (const k of ['b1', 'b2', 'b3']) if (B[k].type === 'sig') { n++; ok(SIG[B[k].sig] && typeof B[k].dmg === 'function' && B[k].desc.length > 40, `${spec} ${B[k].name}: a known mechanic with a text`); }
  ok(n === 16, 'sixteen signature skills so far, and every subclass has one', String(n) + ' ' + Object.keys(BOOK).filter((sp) => !['b1', 'b2', 'b3'].some((k) => BOOK[sp][k].type === 'sig')).join(','));
  ok(inLane(5, 0.5, 0, 0, 1, 0, 8, 2) && !inLane(5, 1.5, 0, 0, 1, 0, 8, 2) && !inLane(9, 0, 0, 0, 1, 0, 8, 2), 'a lane is a lane');
  const c = { sx: 0, sz: 0, cx: 5, cz: 5, ex: 10, ez: 0 }, mid = curveAt(c, 0.5);
  ok(mid[0] === 5 && mid[1] === 2.5 && curveAt(c, 1)[0] === 10, 'a curve bows through its middle');
}
{ // Berserker, Send Off: the one in front flies; those behind it are struck and thrown down
  const { foes, run, cast, took } = setup('berserker', [[2.5, 0], [6, 0], [6, 4]]);
  const x0 = foes[0].x; cast('b3', 8, 0); run(0.05); const kick = took(foes[0]), early = took(foes[1]); const evs = run(1);
  ok(took(foes[0]) > 0 && foes[0].x - x0 > 7.5, 'Send Off: the enemy kicked flies its 9 m', `${(foes[0].x - x0).toFixed(1)} m`);
  ok(early === 0 && took(foes[1]) > 0 && took(foes[1]) < kick && took(foes[2]) === 0, '...and strikes the one it crashes into when it reaches it (not before), not the one aside');
  ok(took(foes[0]) > kick * 1.2 && evs.some((e) => e.type === 'sig' && e.k === 'crash') && evs.some((e) => e.type === 'sig' && e.k === 'land'), '...the crash hurts the one flying too, and it lands');
}
{ // Bulwark, Shield Toss: first, then leaps, each weaker, then home
  const { w, foes, run, cast, took } = setup('bulwark', [[5, 0], [8, 2], [9, -3], [30, 0]]);
  cast('b1', 10, 0); const evs = run(3);
  ok(took(foes[0]) > took(foes[1]) && took(foes[1]) > 0 && took(foes[2]) > 0 && took(foes[3]) === 0, 'Shield Toss: three struck, each weaker, the far one never', foes.map(took).map(Math.round).join(','));
  ok(evs.some((e) => e.type === 'sig' && e.k === 'catch') && !w.projectiles.some((q) => q.kind === 'sig'), '...and it comes back to the arm');
}
{ // ...and strikes what is in its way home (1.36.1)
  const { foes, run, cast, took } = setup('bulwark', [[4, 0], [9, 0]]);
  cast('b1', 10, 0); run(0.32); const out = took(foes[0]); run(3);
  ok(out > 0 && took(foes[0]) > out * 1.4, 'Shield Toss: the one it struck going out is struck again as it flies home', `${Math.round(out)} then ${Math.round(took(foes[0]))}`);
}
{ // Samurai, Sheathed Cut: a little at the cut, most when the blade goes home
  const { p, foes, run, cast, took } = setup('samurai', [[4, 0]]);
  const x0 = p.x; cast('b2', 8, 0); run(0.4); const first = took(foes[0]); run(0.8);
  ok(p.x - x0 > 6 && first > 0 && took(foes[0]) > first * 2.5, 'Sheathed Cut: through them, and the wound opens after', `${Math.round(first)} then ${Math.round(took(foes[0]))}`);
}
{ // Sharpshooter, Skyfall: nothing until it lands; double in the bullseye
  const { foes, run, cast, took } = setup('sharpshooter', [[10, 0], [10, 3], [10, 8]]);
  cast('b2', 10, 0); run(0.5); const early = took(foes[0]); run(1);
  ok(early === 0 && took(foes[0]) > 0, 'Skyfall: lands a second later');
  // (her hits crit at random: the middle of nine arrows for each)
  const eye = [], rim = [], mid = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
  for (let i = 0; i < 9; i++) { const a0 = took(foes[0]), b0 = took(foes[1]); cast('b2', 10, 0); run(1.3); eye.push(took(foes[0]) - a0); rim.push(took(foes[1]) - b0); }
  ok(Math.abs(mid(eye) / mid(rim) - SIG.skyfall.eyeMult) < 0.4 && took(foes[2]) === 0, '...double in the bullseye, nothing outside the ring', `${Math.round(mid(eye))} / ${Math.round(mid(rim))}`);
}
{ // Windrunner, Crosswind: cut and carried along it
  const { foes, run, cast, took } = setup('windrunner', [[4, 0], [4, 5]]);
  const x0 = foes[0].x; cast('b2', 10, 0); run(4.5);
  ok(took(foes[0]) > 0 && foes[0].x - x0 > 2 && took(foes[1]) === 0, 'Crosswind: those in the lane are cut and carried along it', `${(foes[0].x - x0).toFixed(1)} m`);
}
{ // Grovekeeper, Sap Gift: the briars alone when no one is with her (and nothing paid)
  const { p, foes, run, cast, took } = setup('grovekeeper', [[3, 0], [9, 0]]);
  const hp = p.hp; cast('b2', 6, 0); run(0.3);
  ok(took(foes[0]) > 0 && took(foes[1]) === 0 && p.hp === hp, 'Sap Gift alone: the briars lash those within 5 m; no health is paid with no one to give it to');
}
{ // Assassin, There and Back: the phantom follows and stuns
  const { p, foes, run, cast, took } = setup('assassin', [[4, 0]]);
  const x0 = p.x; cast('b2', 8, 0); run(0.4); const first = took(foes[0]); const evs = run(0.8);
  ok(p.x - x0 > 5 && first > 0 && took(foes[0]) > first && foes[0].state === 'stunned' && evs.some((e) => e.type === 'sig' && e.k === 'after'), 'There and Back: you cut through, and your phantom cuts again and stuns');
}
{ // Assassin, Death's Cross: executes the low, and a kill readies it again
  const { p, foes, run, cast, took } = setup('assassin', [[6, 0, HP * 0.2], [7.6, 1.6], [14, 0]]);
  cast('b3', 6, 0); run(0.3); const before = foes[0].dead; run(0.5);
  ok(!before && foes[0].dead && took(foes[1]) > 0 && !foes[1].dead && took(foes[2]) === 0, "Death's Cross: falls after a moment, kills the one below a quarter, cuts the other arm's");
  ok(p.cd.b3 === 0, '...and the kill readies it again', String(p.cd.b3));
}
{ // Shadowdancer, Hanging Blades: out, hang, and home (harder)
  const { w, foes, run, cast, took } = setup('shadowdancer', [[5, 0]]);
  cast('b1', 7, 0); run(0.55); const out = took(foes[0]); const hanging = w.projectiles.filter((q) => q.kind === 'sig' && q.phase === 'hang').length; run(2);
  ok(out > 0 && hanging >= 3 && took(foes[0]) > out * 2 && !w.projectiles.some((q) => q.kind === 'sig'), 'Hanging Blades: cut going out, hang, and cut harder coming home', `${Math.round(out)} then ${Math.round(took(foes[0]))}, hanging ${hanging}`);
}
{ // Shadowdancer, Moon Arc: on a curve (not the straight line), bursting where it lands
  const { foes, run, cast, took } = setup('shadowdancer', [[5, 0], [5, 2.6], [5, -2.6], [10, 0.5]]);
  cast('b2', 10, 0); const evs = run(1.5);
  const bowed = [took(foes[1]) > 0, took(foes[2]) > 0];
  ok(took(foes[0]) === 0 && bowed.filter(Boolean).length === 1, 'Moon Arc: it bows round the straight line, to one side', foes.map(took).map(Math.round).join(','));
  ok(took(foes[3]) > 0 && evs.some((e) => e.type === 'sig' && e.k === 'burst'), '...and bursts where it lands');
}
{ // Pyromancer, Sun Wheel: rolls and burns; a second press bursts it where it is
  const { w, p, foes, run, cast, took } = setup('pyromancer', [[4, 0], [8, 0], [14, 0]]);
  cast('b3', 14, 0); run(0.7); const rolled = took(foes[0]);
  ok(rolled > 0 && p.sigRe && p.sigRe.slot === 'b3', 'Sun Wheel: burns what it rolls over, and waits for a second press');
  w.command({ type: 'cast', slot: 'b3', x: p.x + 14, z: p.z }); const evs = run(0.2);
  ok(evs.some((e) => e.type === 'sig' && e.k === 'burst' && e.early) && took(foes[1]) > 0 && took(foes[2]) === 0 && !w.projectiles.some((q) => q.kind === 'sig') && p.cd.b3 > 0, '...which bursts it where it is (not at the end of its road), without casting another');
}
{ // Ley Mage, Ley Walk: untouchable and fast, then the ground breaks (on a second press, or by itself)
  const { w, p, foes, run, cast, took } = setup('leymage', [[3, 0], [12, 0]]);
  cast('b3', 0, 0); run(0.2);
  ok(p.sigWalk && p.hideT > 0 && w.takeDamage(99999, null, false) === 'none', 'Ley Walk: under the ground nothing touches you');
  w.command({ type: 'cast', slot: 'b3', x: p.x, z: p.z }); run(0.2);
  ok(!p.sigWalk && took(foes[0]) > 0 && took(foes[1]) === 0, '...a second press breaks the ground where you stand');
  cast('b3', 0, 0); run(SIG.leywalk.dur + 0.3);
  ok(!p.sigWalk && !p.sigRe, '...or it breaks by itself when the walk runs out');
}
{ // Frostbinder, Rime Brand: marks; the next hit shatters it round the bearer and freezes
  const { w, p, foes, run, cast, took } = setup('frostbinder', [[9, 0], [11, 0], [9, 9]]);
  cast('b2', 9, 0); run(0.3); const first = took(foes[0]);
  ok(first > 0 && foes[0].brandT > 5 && foes[0].slowT > 0 && took(foes[1]) > 0 && took(foes[2]) === 0 && foes[0].state !== 'stunned', 'Rime Brand: those in the circle are hit, slowed and branded (not yet frozen)');
  w.hitEnemy(foes[0], 100, { source: 'q' }); const evs = run(0.3);
  ok(took(foes[0]) > first * 2.5 && foes[0].state === 'stunned' && !(foes[0].brandT > 0) && evs.some((e) => e.type === 'sig' && e.sig === 'brand' && e.k === 'burst'), '...the next hit shatters the brand: a burst, and its bearer is frozen', `${Math.round(first)} then ${Math.round(took(foes[0]))}`);
  ok(took(foes[1]) > first * 2.5 && foes[1].brandT > 0, "...the burst reaches the one beside it, whose own brand still waits (one burst does not set off the next)");
  const mid = took(foes[1]); run(6.5); w.hitEnemy(foes[1], 100, { source: 'q' }); run(0.3);
  ok(took(foes[1]) - mid < first, '...and a brand left for 6 seconds is gone');
}
{ // Frostbinder, Glacier: carries what is before it, shatters and freezes where it stops; a boss is not moved
  const { foes, run, cast, took } = setup('frostbinder', [[4, 0], [5, 2.5], [5, 6], [6, -3]]);
  foes[3].def = Object.assign({}, foes[3].def, { boss: true });
  run(0.05); const x0 = foes[0].x, b0 = foes[3].x; cast('b3', 10, 0); run(0.5); /* (a step first: the arena's edge settles where they stand) */ const touch = took(foes[0]); const evs = run(1.2);
  ok(touch > 0 && foes[0].x - x0 > 7 && foes[1].x - x0 > 7 && took(foes[2]) === 0, 'Glacier: the wall carries what stands before it (the one beside its edge is left)', `${(foes[0].x - x0).toFixed(1)} m`);
  ok(took(foes[0]) > touch * 2 && foes[0].state === 'stunned' && evs.some((e) => e.type === 'sig' && e.sig === 'plough' && e.k === 'burst'), '...and shatters where it stops: hit again and frozen');
  ok(Math.abs(foes[3].x - b0) < 0.01 && took(foes[3]) > 0 && foes[3].state !== 'stunned', '...a boss is struck and stands where it stood', `${(foes[3].x - b0).toFixed(2)} ${Math.round(took(foes[3]))} ${foes[3].state}`);
}
{ // Corsair, Boarding Hook: the first enemy on the line is hauled to your feet; a boss hauls you
  const { p, foes, run, cast, took } = setup('corsair', [[10, 0], [13, 0]]);
  cast('b1', 12, 0); const evs = run(1);
  ok(took(foes[0]) > 0 && Math.hypot(foes[0].x - p.x, foes[0].z - p.z) < 2.2 && took(foes[1]) === 0 && evs.some((e) => e.type === 'sig' && e.k === 'catch' && !e.self), 'Boarding Hook: the first enemy caught is hit and hauled to your feet (the one behind is not touched)', Math.hypot(foes[0].x - p.x, foes[0].z - p.z).toFixed(1));
  const B = setup('corsair', [[10, 0]]); B.foes[0].def = Object.assign({}, B.foes[0].def, { boss: true });
  const x0 = B.p.x, bx = B.foes[0].x; B.cast('b1', 12, 0); const ev2 = B.run(1);
  ok(B.p.x - x0 > 7 && Math.abs(B.foes[0].x - bx) < 0.01 && ev2.some((e) => e.type === 'sig' && e.k === 'catch' && e.self), '...a boss does not move: the rope pulls you to it', (B.p.x - x0).toFixed(1));
  const M = setup('corsair', [[10, 6]]); M.cast('b1', 12, 0); const ev3 = M.run(1);
  ok(ev3.some((e) => e.type === 'sig' && e.k === 'miss') && !M.w.projectiles.some((q) => q.kind === 'sig'), '...and a hook that catches nothing falls at the end of its rope');
}
{ // Corsair, Chain Shot: binds the one struck and those near it; what one takes the others share; a death drags the rest down
  const { w, foes, run, cast, took } = setup('corsair', [[8, 0], [10, 3], [9, -4], [8, 14]]);
  cast('b2', 12, 0); const evs = run(0.6);
  ok(took(foes[0]) > took(foes[1]) && took(foes[1]) > 0 && took(foes[2]) > 0 && took(foes[3]) === 0 && foes[0].linkT > 4 && foes[1].linkG === foes[0].linkG && !(foes[3].linkT > 0) && evs.some((e) => e.type === 'sig' && e.k === 'bind' && e.ids.length === 3), 'Chain Shot: the one struck and those within 6 m are chained (the far one is not)');
  const a = took(foes[0]), b = took(foes[1]), c = took(foes[2]); w.hitEnemy(foes[0], 1000, { source: 'q', canCrit: false }); run(0.1);
  const da = took(foes[0]) - a, db = took(foes[1]) - b, dc = took(foes[2]) - c;
  ok(da > 0 && Math.abs(db / da - SIG.chain.share) < 0.02 && Math.abs(dc / da - SIG.chain.share) < 0.02 && took(foes[3]) === 0, '...of what one takes, the others each take 35% (and it is not shared again)', `${Math.round(da)} -> ${Math.round(db)}, ${Math.round(dc)}`);
  foes[1].hp = 5; w.hitEnemy(foes[1], 1000, { source: 'q', canCrit: false }); const ev2 = run(0.2);
  ok(foes[1].dead && foes[0].state === 'stunned' && foes[2].state === 'stunned' && ev2.some((e) => e.type === 'sig' && e.k === 'drag'), '...and when one of them dies the rest are dragged down');
  run(5.2); ok(!(foes[0].linkT > 0), '...the chain lasts 5 seconds');
}
console.log(`signature: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
