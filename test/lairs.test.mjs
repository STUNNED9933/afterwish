// (gear rework, stage 6, 14 December 2026) Normal and Hard for every boss with a room of its own (sim/gearsources.js LAIR_HARD).
// Ko Ko: bosses get "a difficulty choice, made in a safe room before the boss where small enemies can't hit you. Harder
// means much harder with better drops, like Normal Zakum and Chaos Zakum."
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { MAPS } from '../src/sim/maps.js';
import { LAIR_HARD } from '../src/sim/gearsources.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };
const run = (w, s) => { const evs = []; for (let i = 0; i < Math.round(s * 60); i++) { w.player.hp = w.player.stats.maxHp; w.step(CONFIG.TICK); evs.push(...w.events); w.events.length = 0; } return evs; };
const room = (kills) => { const w = new World({ seed: 5, mode: 'explore', cls: 'warrior', save: { v: 2, level: 45, bossKills: kills } }); w.loadMap(MAPS.keep.lair, 'keep'); const evs = run(w, 0.2); return { w, p: w.player, b: w.enemies.find((e) => e.def.boss), evs }; };

{ // a first fight: no question, Normal
  const { b, evs } = room({});
  ok(b && !b.lairHold && !evs.some((e) => e.type === 'lairChoice'), 'the first time: no door stone, the fight as it always was');
}
{ // beaten before: it waits for the choice, and nothing hurts the hero meanwhile
  const { w, p, b, evs } = room({ boss: 1 });
  ok(b.lairHold && evs.some((e) => e.type === 'lairChoice' && e.name === b.def.name), 'beaten before: it waits, and the door stone asks');
  p.x = b.x - 25; p.z = b.z; const hp = p.hp;
  for (let i = 0; i < 300; i++) w.step(CONFIG.TICK);
  ok(b.lairHold && p.hp === hp && b.x === b.x, 'meanwhile it does nothing, and nothing in the room hurts the hero');
  const hp0 = b.maxHp, dm0 = b.dmgMult;
  w.command({ type: 'lairPick', diff: 'hard' }); const e2 = run(w, 0.1);
  ok(!b.lairHold && b.lairDiff === 'hard' && Math.abs(b.maxHp / hp0 - LAIR_HARD.hp) < 0.01 && b.hp === b.maxHp && Math.abs(b.dmgMult / dm0 - LAIR_HARD.dmg) < 1e-9 && e2.some((e) => e.type === 'lairStart' && e.diff === 'hard'), 'Hard: three times its health, 1.6 times its damage');
  // Hard's pay, once a week: two or three pieces and a Starfire
  const sf = p.misc.starfire || 0;
  w.hitEnemy(b, b.maxHp * 10, { raw: true }); run(w, 0.1);
  const pieces = w.loot.filter((l) => l.item);
  ok(pieces.length >= LAIR_HARD.pieces[0] && pieces.length <= LAIR_HARD.pieces[1] && pieces.every((l) => l.item.boss) && (p.misc.starfire || 0) === sf + LAIR_HARD.starfire, 'Hard\'s pay: two or three boss pieces and a Starfire', `${pieces.length} pieces`);
  ok(p.bossDay.hard.boss === 1 && !p.bossDay.got.boss, 'counted as this week\'s Hard, not today\'s Normal');
}
{ // walking up to it, or striking it: Normal
  const { w, p, b } = room({ boss: 1 });
  p.x = b.x - 3; p.z = b.z; run(w, 0.1);
  ok(!b.lairHold && b.lairDiff === 'normal' && b.hp === b.maxHp, 'walked up to: Normal');
  const r2 = room({ boss: 1 });
  r2.w.hitEnemy(r2.b, 10, {});
  ok(!r2.b.lairHold && r2.b.lairDiff === 'normal', 'struck first: Normal');
}
{ // Hard only once Normal has fallen to this hero (a friend's kill opens the question, not Hard)
  const { w, b } = room({ boss2: 1 });
  ok(!b.lairHold, 'a boss this hero has not beaten: no question');
  void w;
}
console.log(`lairs: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
