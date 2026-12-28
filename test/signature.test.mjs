// (1.36) Signature skills (src/sim/signature.js): each does what its text says.
import './helpers/atnothing.mjs';
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { MENDER_SIGS } from '../src/sim/menderkit.js';
import { BOOK } from '../src/sim/skillbook.js';
import { SPECS } from '../src/sim/talents.js';
import { SIG, inLane, curveAt } from '../src/sim/signature.js';
import { SIG2 } from '../src/sim/signature2.js';
CONFIG.BOUNTIES_ON = true; // (2.6.1) these checks were set in Haven with the Bounty Board standing at (4.6, 0.4), close enough to nudge their enemies off one straight line; with it gone, a kicked enemy lined up exactly behind another is stopped by it. Kept as they were set; the board itself is gone from play (CONFIG.BOUNTIES_ON)
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const HP = 1e12;
function setup(spec, spots) {
  const w = new World({ seed: 5, mode: 'explore', cls: SPECS[spec].cls, save: { v: 2, level: 80 } }), p = w.player;
  w.awakenOn = () => null; // (2.13.4) a level 80 hero has Q's and W's Awakenings with the 3rd Job now: these check the signature skills alone
  w.command({ type: 'chooseSpec', id: spec }); for (let i = 0; i < 4; i++) w.step(CONFIG.TICK);
  w.map.safe = false; w.enemies.length = 0; p.autoAttack = false;
  const foes = spots.map(([dx, dz, hp]) => { const e = w.spawnEnemy('grunt', { x: p.x + dx, z: p.z + dz, level: p.level }); e.x = e.px = p.x + dx; e.z = e.pz = p.z + dz; e.maxHp = HP; e.hp = hp ?? HP; e.state = 'recover'; e.t = 1e9; e.atkCds = {}; return e; });
  const run = (secs, each) => { const evs = []; for (let i = 0; i < Math.round(secs * 60); i++) { w.step(CONFIG.TICK); for (const ev of w.events) evs.push(ev); w.events.length = 0; for (const e of foes) if (!e.dead && e.state !== 'stunned') { e.state = 'recover'; e.t = 1e9; } if (each) each(i); } return evs; };
  const cast = (slot, x, z) => { p.cd[slot] = 0; p.castLock = 0; p.sigLink = null; w.command({ type: 'cast', slot, x: p.x + x, z: p.z + z, free: true }); /* (1.73) aimed by hand: these check the mechanics where they are aimed (sim/aim.js is tested in aim.test.mjs) */ const h = w.kit[slot] && w.kit[slot].heavy; if (h) for (let i = 0; i < Math.round(h.wind * 60) - 1; i++) { w.step(CONFIG.TICK); w.events.length = 0; } if (w.kit[slot] && w.kit[slot].sig === 'brand') for (let i = 0; i < 25; i++) { w.step(CONFIG.TICK); w.events.length = 0; for (const e of w.enemies) if (!e.dead && e.state !== 'stunned') { e.state = 'recover'; e.t = 1e9; } } /* (1.45) Rime Brand's icicles take 0.4 s to meet */ }; /* (1.44) a heavy blow: these checks begin as its wind-up ends; and no chain is open unless a check opens one */
  const took = (e) => (e.dead ? HP : HP - e.hp);
  return { w, p, foes, run, cast, took };
}
// every subclass has one, and its text names what the numbers say
{
  let n = 0;
  for (const [spec, B] of Object.entries(BOOK)) for (const k of ['b1', 'b2', 'b3']) if (B[k].type === 'sig') { n++; ok((SIG[B[k].sig] || SIG2[B[k].sig] || MENDER_SIGS.has(B[k].sig)) && typeof B[k].dmg === 'function' && B[k].desc.length > 40, `${spec} ${B[k].name}: a known mechanic with a text`); }
  ok(n === 3 * Object.keys(BOOK).length && Object.keys(BOOK).every((sp) => ['b1', 'b2', 'b3'].filter((k) => BOOK[sp][k].type === 'sig').length >= 2) && Object.keys(BOOK).every((sp) => new Set(['b1', 'b2', 'b3'].filter((k) => BOOK[sp][k].type === 'sig').map((k) => BOOK[sp][k].sig)).size === ['b1', 'b2', 'b3'].filter((k) => BOOK[sp][k].type === 'sig').length), 'thirty-six signature skills: every subclass has three, and no bar has two of a kind', String(n) + ' ' + Object.keys(BOOK).filter((sp) => !['b1', 'b2', 'b3'].some((k) => BOOK[sp][k].type === 'sig')).join(','));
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
  cast('b1', 10, 0); run(0.1); const out = took(foes[0]); run(3); // (1.74.17: it flies at 34 m/s now, home again within 0.3 s)
  ok(out > 0 && took(foes[0]) > out * 1.4, 'Shield Toss: the one it struck going out is struck again as it flies home', `${Math.round(out)} then ${Math.round(took(foes[0]))}`);
}
{ // ...and the phantom comes to where he is, not to where the dash ended (1.41.1)
  const { p, foes, run, cast, took } = setup('assassin', [[4, 6], [7, 0]]);
  run(0.05); const sx = p.x, sz = p.z; cast('b2', 8, 0); run(0.3); const onLine = took(foes[1]);
  p.x = p.px = sx + 8; p.z = p.pz = sz + 12; p.moveTarget = null; const evs = run(0.8); /* he steps far aside: the line from the start to him passes (4, 6) */
  const after = evs.find((e) => e.type === 'sig' && e.sig === 'phantom' && e.k === 'after');
  ok(took(foes[0]) > 0 && foes[0].state === 'stunned' && took(foes[1]) === onLine && after && Math.abs(after.tx - p.x) < 0.01 && Math.abs(after.tz - p.z) < 0.01, 'There and Back: the phantom runs to wherever he is by then, cutting what lies between (not the old line again)', `${Math.round(took(foes[0]))}, ${Math.round(took(foes[1]) - onLine)}`);
}
{ // (2.15.4) Samurai, Hundred Moons (Z; Sheathed Cut is gone, Ko Ko): eight cuts round him while nothing reaches him, then a stun
  const { w, p, foes, run, cast, took } = setup('samurai', [[4, 0], [-6, 3], [14, 0]]);
  ok(w.kit.b3 && w.kit.b3.name === 'Hundred Moons' && w.kit.b2 && w.kit.b2.name === 'Quiet Sheath', 'the Samurai: Quiet Sheath on F, Hundred Moons on Z');
  cast('b3', 1, 0); const evs = run(0.6);
  const hp0 = p.hp; w.hitPlayer(p.stats.maxHp * 0.3, { x: p.x + 1, z: p.z }); w.step(CONFIG.TICK);
  ok(p.hp === hp0, 'nothing reaches him while the moons cross');
  evs.push(...run(0.8));
  ok(evs.filter((e) => e.type === 'sig' && e.sig === 'moons' && e.k === 'cut').length === 7 && evs.some((e) => e.type === 'sig' && e.sig === 'moons' && e.k === 'burst'), 'eight cuts, the last a burst');
  ok(took(foes[0]) > 0 && took(foes[1]) > 0 && took(foes[2]) === 0, 'everything within 9 m is cut, nothing beyond');
  ok(foes[0].state === 'stunned' || foes[0].stunT > 0, 'and what stands is stunned');
  const far = setup('samurai', [[20, 0]]); far.cast('b3', 1, 0); far.run(0.2);
  ok(!(far.p.sigMoonsT > 0) && far.p.cd.b3 < 1, 'with nobody near it does not cast');
}
{ // Sharpshooter, Skyfall: nothing until it lands; double in the bullseye
  const { foes, run, cast, took } = setup('sharpshooter', [[10, 0], [10, 3], [10, 8]]);
  cast('b2', 10, 0); run(0.5); const early = took(foes[0]); run(1);
  ok(early === 0 && took(foes[0]) > 0, 'Skyfall: lands a moment later');
  // (her hits crit at random: the middle of nine arrows for each)
  const eye = [], rim = [], mid = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
  // (2.15.4) the rain after it falls round the ring: measured at the moment it lands, before the rain
  for (let i = 0; i < 9; i++) { cast('b2', 10, 0); run(SIG.skyfall.delay - 0.02); const a0 = took(foes[0]), b0 = took(foes[1]); run(0.06); eye.push(took(foes[0]) - a0); rim.push(took(foes[1]) - b0); run(1.2); }
  ok(Math.abs(mid(eye) / mid(rim) - SIG.skyfall.eyeMult) < 0.4 && took(foes[2]) === 0, '...double in the bullseye, nothing outside the ring', `${Math.round(mid(eye))} / ${Math.round(mid(rim))}`);
}
{ // Windrunner, Crosswind (2.37.0: a twister where it was a lane on the ground; Ko Ko: "very underwhelming")
  const { p, foes, run, cast, took } = setup('windrunner', [[4, 0], [4, 7]]);
  const x0 = foes[0].x; cast('b2', 14, 0); run(1.0);
  ok(foes[0].airT > 0 && foes[0].x - x0 > 2, 'Crosswind: it lifts what it meets and takes it along', `${(foes[0].x - x0).toFixed(1)} m, ${(foes[0].airT || 0).toFixed(2)} s in the air`);
  run(1.6);
  ok(took(foes[0]) > 0 && foes[0].x - p.x > SIG.lane.len - 4 && took(foes[1]) === 0, '...to its end, and nothing beside its road', `${(foes[0].x - p.x).toFixed(1)} m`);
  const B = setup('windrunner', [[5, 0]]); B.foes[0].def = Object.assign({}, B.foes[0].def, { boss: true }); B.cast('b2', 14, 0); let n = 0, h = B.took(B.foes[0]); for (let i = 0; i < 160; i++) { B.run(1 / 60); const t = B.took(B.foes[0]); if (t > h) n++; h = t; }
  ok(n >= 7 && Math.abs(B.foes[0].x - B.p.x - 5) < 1.5, 'a boss keeps its feet and holds it: cut again and again', `${n} cuts`);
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
{ // (1.74.34) Hanging Blades: each blade cuts on its own: one far off, all five up close
  const far = setup('shadowdancer', [[7.2, 0]]); far.cast('b1', 7, 0); far.run(3); const farDmg = far.took(far.foes[0]);
  const near = setup('shadowdancer', [[1.4, 0]]); near.cast('b1', 7, 0); near.run(3); const nearDmg = near.took(near.foes[0]);
  ok(farDmg > 0 && nearDmg > farDmg * 2.5, 'Hanging Blades (1.74.34): up close every blade cuts, out and home (far off, one or two)', `${Math.round(farDmg)} far, ${Math.round(nearDmg)} near`);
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
  const a = took(foes[0]), b = took(foes[1]), c = took(foes[2]); w.hitEnemy(foes[0], 1000, { source: 'w', canCrit: false }); run(0.1); // ('w': a skill with no chain reaction of its own; 1.62: his Q on a chained enemy sets off Powder Flash; 1.72: and every skill that strikes has one now)
  const da = took(foes[0]) - a, db = took(foes[1]) - b, dc = took(foes[2]) - c;
  ok(da > 0 && Math.abs(db / da - SIG.chain.share) < 0.02 && Math.abs(dc / da - SIG.chain.share) < 0.02 && took(foes[3]) === 0, '...of what one takes, the others each take 35% (and it is not shared again)', `${Math.round(da)} -> ${Math.round(db)}, ${Math.round(dc)}`);
  foes[1].hp = 5; w.hitEnemy(foes[1], 1000, { source: 'q', canCrit: false }); const ev2 = run(0.2);
  ok(foes[1].dead && foes[0].state === 'stunned' && foes[2].state === 'stunned' && ev2.some((e) => e.type === 'sig' && e.k === 'drag'), '...and when one of them dies the rest are dragged down');
  run(5.2); ok(!(foes[0].linkT > 0), '...the chain lasts 5 seconds');
}
{ // Berserker, Red Road: carries the first enemy met and throws it down where the charge ends
  const { p, foes, run, cast, took } = setup('berserker', [[3, 0], [9, 2], [9, 9]]);
  run(0.05); const x0 = p.x, e0 = foes[0].x; cast('b1', 11, 0); const evs = run(1);
  ok(p.x - x0 > 9 && foes[0].x - e0 > 6 && foes[0].x > p.x && took(foes[0]) > 0 && foes[0].state === 'stunned' && evs.some((e) => e.type === 'sig' && e.k === 'grab') && evs.some((e) => e.type === 'sig' && e.k === 'slam'), 'Red Road: the first enemy met is carried in front of you and thrown down, stunned', `${(p.x - x0).toFixed(1)} m, carried ${(foes[0].x - e0).toFixed(1)} m`);
  ok(took(foes[1]) > 0 && took(foes[1]) < took(foes[0]) && took(foes[2]) === 0, '...those where it ends are struck too (less), the far one not');
  const B = setup('berserker', [[5, 0]]); B.foes[0].def = Object.assign({}, B.foes[0].def, { boss: true }); B.run(0.05);
  const bx = B.foes[0].x, px = B.p.x; B.cast('b1', 11, 0); B.run(1);
  ok(Math.abs(B.foes[0].x - bx) < 0.01 && B.took(B.foes[0]) > 0 && B.p.x - px < 5 && B.p.x < B.foes[0].x, '...a boss is not carried: the charge ends on it', `${(B.p.x - px).toFixed(1)} m`);
  // into the edge of the map: half as much again
  const open = took(foes[0]);
  const W = setup('berserker', [[3, 0]]); W.run(0.05);
  const R = W.w.radius, d0 = Math.hypot(W.p.x, W.p.z); const ux = W.p.x / (d0 || 1), uz = W.p.z / (d0 || 1);
  W.p.x = W.p.px = ux * (R - 8) || R - 8; W.p.z = W.p.pz = uz * (R - 8) || 0; const dir = Math.atan2(W.p.z, W.p.x);
  W.foes[0].x = W.foes[0].px = W.p.x + Math.cos(dir) * 3; W.foes[0].z = W.foes[0].pz = W.p.z + Math.sin(dir) * 3;
  W.cast('b1', Math.cos(dir) * 11, Math.sin(dir) * 11); const ev2 = W.run(1);
  ok(ev2.some((e) => e.type === 'sig' && e.k === 'slam' && e.wall) && W.took(W.foes[0]) > open * 1.25, '...driven into the edge of the map it takes half as much again', `${Math.round(open)} in the open, ${Math.round(W.took(W.foes[0]))} at the edge`);
}
{ // Bulwark, Dawn's Call: struck after a moment, and drawn to the middle
  const { p, foes, run, cast, took } = setup('bulwark', [[9, 4.5], [9, -5], [13, 0], [9, 9]]);
  run(0.05); cast('b2', 9, 0); run(0.3); const early = took(foes[0]); const evs = run(1.2);
  const cx = p.x + 9, cz = p.z, far = (e) => Math.hypot(e.x - cx, e.z - cz);
  ok(early === 0 && took(foes[0]) > 0 && took(foes[1]) > 0 && took(foes[2]) > 0 && took(foes[3]) === 0, "Dawn's Call: half a second later, everything within 6 m is struck (not the one outside)");
  ok(far(foes[0]) < 2.2 && far(foes[1]) < 2.2 && far(foes[2]) < 2.2 && far(foes[3]) > 8 && evs.some((e) => e.type === 'sig' && e.k === 'pull' && e.n === 3), '...and drawn to its middle', foes.map((e) => far(e).toFixed(1)).join(' '));
}
{ // Samurai, Waiting Blade: a small cut where it lands; again: you are there, having cut all between
  const { p, foes, run, cast, took } = setup('samurai', [[10, 0], [5, 0], [5, 6]]);
  run(0.05); const x0 = p.x; cast('b1', 10, 0); run(0.2); const first = took(foes[0]);
  ok(first > 0 && took(foes[1]) === 0 && p.sigRe && p.sigRe.anchor && Math.abs(p.x - x0) < 0.01, 'Waiting Blade: a small cut where it lands, and it waits (you have not moved)');
  ok(p.cd.b1 > 0, '...its cooldown runs from the first press');
  const S2 = setup('samurai', [[10, 0], [5, 0], [5, 6]]); S2.run(0.05); const sx = S2.p.x; S2.cast('b1', 10, 0); S2.run(0.3); const f0 = S2.took(S2.foes[0]);
  S2.p.castLock = 0; S2.w.command({ type: 'cast', slot: 'b1', x: S2.p.x + 3, z: S2.p.z + 3 }); const evs = S2.run(0.2);
  ok(S2.p.x - sx > 9.5 && S2.took(S2.foes[1]) > f0 * 2 && S2.took(S2.foes[0]) > f0 * 2 && S2.took(S2.foes[2]) === 0 && !S2.p.sigRe && evs.some((e) => e.type === 'sig' && e.sig === 'anchor' && e.k === 'strike'), '...a second press: you are at the blade, everything between struck in full, the ground round it burst (wherever you aim)', `${(S2.p.x - sx).toFixed(1)} m`);
  const S3 = setup('samurai', [[10, 0]]); S3.run(0.05); S3.cast('b1', 10, 0); S3.run(SIG.anchor.lasts + 0.3);
  ok(!S3.p.sigRe, '...left for 4 seconds, the blade is gone');
}
{ // (28 Dec) Sharpshooter: her dragon never leaves (it was Circling Wyrm, a wyrm for 6 seconds in 10); D is a line of fire, and it flies to whomever she strikes next
  const { w, p, foes, run, cast, took } = setup('sharpshooter', [[10, 0], [11.5, 1], [10, 12]]);
  run(0.05); cast('b1', 10, 0); run(2);
  const a = took(foes[0]), b = took(foes[1]);
  ok(a > 0 && b > 0 && took(foes[2]) === 0 && w.dragonOf(), 'Strafing Fire: what it flies over and what it bites after, not the far one');
  w.hitEnemy(foes[2], 100, { source: 'basic', basic: true }); const c0 = took(foes[2]); run(1.5);
  ok(took(foes[2]) > c0 && took(foes[0]) - a < (took(foes[2]) - c0), '...strike another enemy and it flies to that one');
  run(3.5); const d0 = took(foes[2]); run(2); const pr = w.dragonOf();
  ok(pr && pr.home && took(foes[2]) === d0, '...and when she stops shooting, it comes home and bites nobody');
}
{ // Windrunner, Turning Wind: enemy shots that enter are sent back; enemies in it are cut and slowed
  const { w, p, foes, run, cast, took } = setup('windrunner', [[10, 0], [10, -9]]);
  run(0.05); cast('b3', 10, 0); run(0.4);
  const shot = { id: w.nextId++, owner: 'enemy', kind: null, x: p.x + 10, z: p.z + 3, px: p.x + 10, pz: p.z + 3, vx: 0, vz: -8, radius: 0.3, dmg: 5, life: 5, dead: false, parryable: false, reflected: false };
  w.projectiles.push(shot); run(0.5);
  ok(shot.reflected && shot.owner === 'player' && shot.vz > 0, 'Turning Wind: an enemy shot that enters it is turned back');
  run(4); ok(took(foes[0]) > 0 && took(foes[1]) === 0 && foes[0].slowT >= 0 && !w.projectiles.some((q) => q.sig === 'gyre'), '...enemies in it are cut (not those outside), and it blows itself out after 4.5 seconds');
}
{ // Grovekeeper, Heartwood: mends heroes near it, lashes enemies, roots each once
  const { w, p, foes, run, cast, took } = setup('grovekeeper', [[4, 0], [4, 12]]);
  run(0.05); p.hp = Math.round(p.stats.maxHp * 0.5); const hp0 = p.hp; cast('b1', 3, 0); const evs = run(1.0);
  ok(p.hp > hp0 && took(foes[0]) > 0 && took(foes[1]) === 0 && foes[0].state === 'stunned' && evs.some((e) => e.type === 'sig' && e.sig === 'totem' && e.k === 'pulse' && e.healed > 0), 'Heartwood: it mends the hero beside it, lashes the enemy near it and roots it', `${hp0} -> ${Math.round(p.hp)}`);
  const one = p.hp; run(3); const stunnedAgain = foes[0].state === 'stunned';
  ok(p.hp > one && !stunnedAgain, '...every second while it stands; the roots hold each enemy only once');
  p.x += 20; p.px = p.x; const ev3 = run(1.5); ok(ev3.filter((e) => e.type === 'sig' && e.k === 'pulse').every((e) => e.healed === 0), '...and not a hero who has walked away from it');
  run(3); ok(!w.projectiles.some((q) => q.sig === 'totem'), '...gone after 8 seconds');
}
{ // Pyromancer, Cinder Chain: stepping on one sets it off, and each lights the next
  const { w, foes, run, cast, took } = setup('pyromancer', [[20, 0], [9, -12], [9, 12]]);
  run(0.05); cast('b1', 10, 0); run(1); /* (nobody on the row yet) */
  ok(w.projectiles.filter((q) => q.sig === 'mine').length === 4 && took(foes[0]) === 0, 'Cinder Chain: four cinders wait in a row');
  foes[1].z = foes[1].pz = foes[1].z + 12.5; const evs = run(1);
  const bursts = evs.filter((e) => e.type === 'sig' && e.sig === 'mine' && e.k === 'burst').length;
  ok(bursts === 4 && took(foes[1]) > 0 && took(foes[2]) === 0 && !w.projectiles.some((q) => q.sig === 'mine'), '...an enemy steps on one: it goes off and lights the rest, one after another', `${bursts} bursts`);
  const L = setup('pyromancer', [[30, 0]]); L.run(0.05); L.cast('b1', 10, 0); const ev2 = L.run(SIG.mine.lasts + 0.6);
  ok(ev2.filter((e) => e.type === 'sig' && e.sig === 'mine' && e.k === 'burst').length === 4, '...left alone, they go off by themselves after 8 seconds');
}
{ // Ley Mage, Ley Tether: two enemies pulled into each other; one alone is held; a boss is not moved
  const { foes, run, cast, took } = setup('leymage', [[8, -3], [8, 3], [8, 14]]);
  run(0.05); cast('b2', 8, -3); const evs = run(0.8);
  const gap = Math.hypot(foes[0].x - foes[1].x, foes[0].z - foes[1].z);
  ok(gap < 2 && took(foes[0]) > 0 && took(foes[1]) > 0 && took(foes[2]) === 0 && foes[0].state === 'stunned' && evs.some((e) => e.type === 'sig' && e.sig === 'tether' && e.k === 'meet'), 'Ley Tether: the two are struck, pulled into each other and held; the ground bursts where they meet', `${gap.toFixed(1)} m apart`);
  const A = setup('leymage', [[8, 0]]); A.run(0.05); const x0 = A.foes[0].x; A.cast('b2', 8, 0); A.run(0.3);
  ok(A.took(A.foes[0]) > 0 && A.foes[0].state === 'stunned' && Math.abs(A.foes[0].x - x0) < 0.01, '...one alone is struck and held where it stands');
  const B = setup('leymage', [[8, -3], [8, 3]]); B.foes[0].def = Object.assign({}, B.foes[0].def, { boss: true }); B.run(0.05); const bx = B.foes[0].x, bz = B.foes[0].z; B.cast('b2', 8, -3); B.run(0.8);
  ok(Math.abs(B.foes[0].x - bx) < 0.01 && Math.abs(B.foes[0].z - bz) < 0.01 && Math.hypot(B.foes[1].x - bx, B.foes[1].z - bz) < 2.6, '...a boss is not moved: the other is pulled to it');
}
console.log(`signature: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
