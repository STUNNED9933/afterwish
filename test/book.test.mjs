// (1.35) The subclass's passives, and masteries that cast themselves.
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import { PASSIVE_MAX } from '../src/sim/chains.js';
import { World, masteryAutoKind, masterySwitchKind } from '../src/sim/world.js';
import './helpers/jobs.mjs'; // (1.91) heroes built here have taken the First Job
import { FRIEND_CMDS } from '../src/net/cmds.js';
import { ledgerFactor } from '../src/sim/ledger.js'; // (2.16.0)
import { CONFIG } from '../src/config.js';
import { BOOK, BOOK_SLOTS, PASSIVE_SLOTS, PASSIVE_LEVELS } from '../src/sim/skillbook.js';
import { SPECS } from '../src/sim/talents.js';
import { BORROWED } from '../src/sim/borrowed.js'; import { BOSS_Q } from '../src/sim/bossq.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const hero = (cls, spec, level) => { const w = new World({ seed: 6, mode: 'explore', cls }); const p = w.player; for (let i = 0; i < 20000 && p.level < level; i++) w.gainExp(8000); if (spec) w.chooseSpec(spec); for (let i = 0; i < 4; i++) w.step(CONFIG.TICK); return w; };
const dummy = (w, d = 3) => { const p = w.player; const e = w.spawnEnemy('grunt', { x: p.x + d, z: p.z, level: p.level }); e.hp = e.maxHp = 1e12; e.state = 'recover'; e.t = 1e9; e.atkCds = {}; return e; };
for (const spec of Object.keys(SPECS)) {
  const B = BOOK[spec];
  ok(B && BOOK_SLOTS.every((k) => B[k] && (B[k].type === 'shape' || B[k].type === 'sig')) && PASSIVE_SLOTS.every((k) => B[k] && B[k].passive && B[k].unlock === PASSIVE_LEVELS[k] && typeof B[k].apply === 'function' && (B[k].ruled ? B[k].desc.length > 60 : /always on/.test(B[k].desc))), `${spec}: three skills and three passives in its book`);
  ok(new Set([...BOOK_SLOTS, ...PASSIVE_SLOTS].map((k) => B[k].name)).size === 6, `${spec}: six different names`);
}
{
  // a passive is nothing before its level and something after: the same blow, a level apart
  // (skills rework) and levelled with subclass points from there: nothing until a point is spent, its whole strength at PASSIVE_MAX
  const blow = (level, lv) => { const w = hero('warrior', 'berserker', level); const learnt = []; for (let i = 0; i < lv; i++) learnt.push(w.learnTalent('p1')); const e = dummy(w); w.player.rage = 5; /* (2.85.0) Red Mist goes by his Rage: half of 11% at 5 */ w.hitEnemy(e, 1000, { source: 'q', canCrit: false }); return { dmg: 1e12 - e.hp, kit: w.kit.p1 && w.kit.p1.name, open: w.abilityUnlocked('p1'), learnt: learnt.filter(Boolean).length }; };
  const a = blow(PASSIVE_LEVELS.p1 - 1, 1), a0 = blow(PASSIVE_LEVELS.p1 - 1, 0), z = blow(PASSIVE_LEVELS.p1 + 16, 0), b = blow(PASSIVE_LEVELS.p1 + 16, PASSIVE_MAX), h = blow(PASSIVE_LEVELS.p1 + 16, 2);
  ok(a.kit === 'Red Mist' && !a.open && a.learnt === 0 && b.open && b.learnt === PASSIVE_MAX && a.dmg === a0.dmg && b.dmg / z.dmg > 1.045 && b.dmg / z.dmg < 1.065, `Red Mist: 5.5% at half Rage at its top level (from level ${PASSIVE_LEVELS.p1}), nothing before or unlearned`, `${a.dmg} / ${z.dmg} -> ${b.dmg}`);
  ok(Math.abs((h.dmg / z.dmg - 1) / (b.dmg / z.dmg - 1) - 2 / PASSIVE_MAX) < 0.08, '...and at level 2 of 5, two fifths of it', `${z.dmg} ${h.dmg} ${b.dmg}`);
}
{
  // a mastery casts itself at an enemy in reach, and its key switches that off
  const w = hero('warrior', 'berserker', 40), p = w.player;
  w.borrowable = () => ['sharpshooter']; w.command({ type: 'borrow', slot: 'd', spec: 'sharpshooter' }); w.step(CONFIG.TICK);
  ok(w.kit.d && w.kit.d.name === 'Javelin' && masteryAutoKind(w.kit.d), 'the Javelin is a mastery that may cast itself');
  p.cd.d = 0; w.map.safe = false;
  const e = dummy(w, 8);
  for (let i = 0; i < 30; i++) w.step(CONFIG.TICK);
  ok(p.cd.d > 0 && e.hp < e.maxHp, 'ready, with an enemy in reach, it casts itself and hits', `cd ${p.cd.d}`);
  w.command({ type: 'masteryAuto', slot: 'd' }); p.cd.d = 0; const hp = e.hp;
  for (let i = 0; i < 30; i++) w.step(CONFIG.TICK);
  ok(!(p.cd.d > 0) && p.masteryAuto.d === false, 'its key switches that off: it waits', `cd ${p.cd.d}`);
  w.command({ type: 'masteryAuto', slot: 'd' });
  for (let i = 0; i < 30; i++) w.step(CONFIG.TICK);
  ok(p.cd.d > 0, '...and on again');
  ok(!masteryAutoKind(BORROWED.warrior.assassin) && !masteryAutoKind(BORROWED.mage.assassin), 'a mastery that moves you (a lunge or a blink behind an enemy) is never cast for you');
  void hp;
  { // (1.54) a passive mastery is a switch too: off, it gives nothing and takes nothing; and the switch is kept
    const m = hero('mage', 'pyromancer', 40), q = m.player;
    m.borrowable = () => ['berserker', 'windrunner']; m.command({ type: 'borrow', slot: 'd', spec: 'berserker' }); m.step(CONFIG.TICK);
    ok(m.kit.d && m.kit.d.passive && m.mods.bloodPact === 1 && masterySwitchKind(m.kit.d), 'a Blood Pact is a passive mastery, and on');
    m.command({ type: 'masteryAuto', slot: 'd' }); m.step(CONFIG.TICK);
    ok(!m.mods.bloodPact && m.kit.d.off && q.masteryAuto.d === false, 'its key switches it off: its price and its gift both go (1.54)');
    const sv = JSON.parse(JSON.stringify(m.toSave()));
    const m2 = new World({ seed: 9, mode: 'explore', cls: 'mage', save: sv }); m2.borrowable = () => ['berserker', 'windrunner']; m2.recalcStats();
    ok(m2.player.masteryAuto.d === false && !m2.mods.bloodPact, 'and it stays off in the save');
    m.command({ type: 'masteryAuto', slot: 'd' }); m.step(CONFIG.TICK);
    ok(m.mods.bloodPact === 1 && !m.kit.d.off, '...and on again');
    ok(FRIEND_CMDS.has('masteryAuto'), 'the switch is accepted online (it was not: "can\'t toggle off dragon\'s breath")');
  }
}
{
  // (1.35.1) the next-ability bonus is for the kit's own four: a class skill neither takes it nor uses it up
  const w = hero('rogue', 'assassin', 60), p = w.player; w.map.safe = false;
  const e = dummy(w, 3);
  p.empowerT = 3; p.empowerMult = 2.2; p.cd.z = 0; p.castLock = 0;
  const h0 = e.hp; w.castAbility('z', e.x, e.z); for (let i = 0; i < 40; i++) w.step(CONFIG.TICK);
  ok(p.empowerT > 0 && e.hp < h0, 'a Flying Dagger thrown after Ambush leaves the bonus for the next of Q W R', `empowerT ${p.empowerT}`);
  p.cd.w = 0; p.castLock = 0; w.events.length = 0; w.castAbility('w', e.x, e.z);
  ok(!(p.empowerT > 0) && w.events.some((ev) => ev.type === 'empowered' && ev.slot === 'w'), '...and the kit\'s own skill takes it');
}
{
  // (1.35.1) a class skill's slow is a light one: the Eternal passive Guardbreaker does not pay out on it
  const w = hero('warrior', 'berserker', 60), p = w.player; w.map.safe = false;
  const e = dummy(w, 2.5);
  e.slowT = 2; e.slow = 0.3; w.lightSlow(e); for (let i = 0; i < 20; i++) w.step(CONFIG.TICK); // (2.68.0) as a class skill's slow is laid (no R key slows any more)
  ok(e.slowT > 0 && !w.slowedHard(e), 'a class skill slows, lightly', `slowT ${e.slowT}`);
  e.slowT = 3; e.slow = 0.5; // a slow from anything else, laid over it
  ok(w.slowedHard(e), 'any other slow over it counts in full');
}
{
  // (1.35.1) the class skills and the book take a power of their own (BOOK_POWER), not the kit's
  const { bookPower, classPower, BOOK_POWER, BOOK_HASTE } = await import('../src/sim/balance.js');
  ok(bookPower('warrior', null, 15) === classPower('warrior', null, 15, 0, 0), 'before a subclass: the class\'s own power, as it was');
  ok(Math.abs(bookPower('rogue', 'corsair', 30) - BOOK_POWER.early.corsair * ledgerFactor('corsair', 30)) < 1e-9 && Math.abs(bookPower('rogue', 'corsair', 75, 0, 500) - BOOK_POWER.mid.corsair * ledgerFactor('corsair', 75)) < 1e-9, 'up to level 75 the rung is the level\'s (times the ledger, 2.16.0)');
  // (2.16.0) and the ledger's factor on top (sim/ledger.js: every subclass evened, the last multiplier)
  ok(Math.abs(bookPower('rogue', 'corsair', 100, 0, 0) - BOOK_POWER.late.corsair * ledgerFactor('corsair', 100)) < 1e-9 && Math.abs(bookPower('rogue', 'corsair', 100, 0, 5000) - BOOK_POWER.late.corsair * ledgerFactor('corsair', 100)) < 1e-9, 'past it, the top rung (gear rework: haste is gone, it no longer moves it)');
  ok(Math.abs(bookPower('rogue', 'corsair', 100, 1, 5000) - BOOK_POWER.late.corsair * BOOK_POWER.eternal.corsair * ledgerFactor('corsair', 100)) < 1e-9, 'and the Eternals worn multiply it');
  let smooth = true;
  for (const sp of Object.keys(BOOK_POWER.mid)) for (const lv of [76, 90, 100]) for (let h = 150; h < 1300; h += 7) { const a = bookPower('x', sp, lv, 0, h), b = bookPower('x', sp, lv, 0, h + 7), c = bookPower('x', sp, lv + (lv < 100 ? 1 : 0), 0, h); if (!(a > 0) || Math.abs(b - a) / a > 0.1 || Math.abs(c - a) / a > 0.6) smooth = false; }
  ok(smooth, 'no jump anywhere along the haste or the levels (a few points of haste never change it by a tenth; a level, by six tenths at the very most: a level 76 hero in the top gear, which nobody is)');
  const w = hero('warrior', 'samurai', 75), e = dummy(w, 3), p = w.player;
  const hit = (source) => { const h0 = e.hp; w.hitEnemy(e, 1000, { source, canCrit: false }); return h0 - e.hp; };
  BOSS_Q.on = false; const q = hit('q'), z = hit('z'); BOSS_Q.on = true; // (2.125.0) without the rule about Q's share (bossq.test.mjs)
  ok(Math.abs(z / q - (BOOK_POWER.mid.samurai * ledgerFactor('samurai', 75)) / classPower('warrior', 'samurai', 75, 0, p.stats.hasteSteady ?? p.stats.haste)) < 0.02, 'a hit from Z is scaled by the book\'s power, one from Q by the kit\'s', `${z} / ${q}`);
}
{
  // (1.35.2) the Sharpshooter's dragon guard bites back: the blow is taken whole, and whoever struck is bitten and marked
  const { DRAGON_GUARD } = await import('../src/sim/forms.js');
  const w = hero('archer', 'sharpshooter', 60), p = w.player; w.map.safe = false;
  const e = dummy(w, 4);
  for (let i = 0; i < 5; i++) w.step(CONFIG.TICK);
  const hp0 = p.hp, eh = e.hp; w.events.length = 0;
  const res = w.takeDamage(Math.round(p.stats.maxHp * 0.5), e, false);
  const ev = w.events.find((x) => x.type === 'dragonGuard');
  ok(res === 'none' && p.hp === hp0 && p.dguard === false, 'a blow for half her life: the dragon takes it whole');
  ok(e.hp < eh && e.wyrm && e.wyrm.n === 1 && ev && ev.tx === e.x && ev.id === e.id, 'and bites whoever struck: damage and one Wyrmmark', `${eh - e.hp}, marks ${e.wyrm && e.wyrm.n}`);
  const h1 = e.hp; w.takeDamage(Math.round(p.stats.maxHp * 0.5), e, false);
  ok(p.hp < hp0 && e.hp === h1, 'once: the next blow lands, and nothing bites');
  w.events.length = 0; p.dguard = true; p.hp = p.stats.maxHp;
  ok(w.takeDamage(Math.round(p.stats.maxHp * 0.5), null, false) === 'none' && !w.events.find((x) => x.type === 'dragonGuard').tx, 'a blow from nobody (a trap, the ground) is still taken; there is no one to bite');
  void DRAGON_GUARD;
}
console.log(`book: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
