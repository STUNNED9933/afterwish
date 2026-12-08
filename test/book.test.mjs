// (1.35) The subclass's passives, and masteries that cast themselves.
import { World, masteryAutoKind } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { BOOK, BOOK_SLOTS, PASSIVE_SLOTS, PASSIVE_LEVELS } from '../src/sim/skillbook.js';
import { SPECS } from '../src/sim/talents.js';
import { BORROWED } from '../src/sim/borrowed.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const hero = (cls, spec, level) => { const w = new World({ seed: 6, mode: 'explore', cls }); const p = w.player; for (let i = 0; i < 20000 && p.level < level; i++) w.gainExp(8000); if (spec) w.chooseSpec(spec); for (let i = 0; i < 4; i++) w.step(CONFIG.TICK); return w; };
const dummy = (w, d = 3) => { const p = w.player; const e = w.spawnEnemy('grunt', { x: p.x + d, z: p.z, level: p.level }); e.hp = e.maxHp = 1e12; e.state = 'recover'; e.t = 1e9; e.atkCds = {}; return e; };
for (const spec of Object.keys(SPECS)) {
  const B = BOOK[spec];
  ok(B && BOOK_SLOTS.every((k) => B[k] && B[k].type === 'shape') && PASSIVE_SLOTS.every((k) => B[k] && B[k].passive && B[k].unlock === PASSIVE_LEVELS[k] && typeof B[k].apply === 'function' && /always on/.test(B[k].desc)), `${spec}: three skills and three passives in its book`);
  ok(new Set([...BOOK_SLOTS, ...PASSIVE_SLOTS].map((k) => B[k].name)).size === 6, `${spec}: six different names`);
}
{
  // a passive is nothing before its level and something after: the same blow, a level apart
  const blow = (level) => { const w = hero('warrior', 'berserker', level); const e = dummy(w); w.hitEnemy(e, 1000, { source: 'q', canCrit: false }); return { dmg: 1e12 - e.hp, kit: w.kit.p1 && w.kit.p1.name, open: w.abilityUnlocked('p1') }; };
  const a = blow(PASSIVE_LEVELS.p1 - 1), b = blow(PASSIVE_LEVELS.p1);
  ok(a.kit === 'Red Mist' && !a.open && b.open && b.dmg / a.dmg > 1.05 && b.dmg / a.dmg < 1.075, `Red Mist: 6% from level ${PASSIVE_LEVELS.p1}, nothing before`, `${a.dmg} -> ${b.dmg}`);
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
}
console.log(`book: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
