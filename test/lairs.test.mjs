// (gear rework, stage 6, 14 December 2026) Normal and Hard for every boss with a room of its own (sim/gearsources.js LAIR_HARD).
// Ko Ko: bosses get "a difficulty choice, made in a safe room before the boss where small enemies can't hit you. Harder
// means much harder with better drops, like Normal Zakum and Chaos Zakum."
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { MAPS } from '../src/sim/maps.js';
import { LAIR_HARD } from '../src/sim/gearsources.js';
import { tierFor, makePiece, GEAR_TIERS } from '../src/sim/gear.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };
const run = (w, s) => { const evs = []; for (let i = 0; i < Math.round(s * 60); i++) { w.player.hp = w.player.stats.maxHp; w.step(CONFIG.TICK); evs.push(...w.events); w.events.length = 0; } return evs; };
const room = (kills) => { const w = new World({ seed: 5, mode: 'explore', cls: 'warrior', save: { v: 2, level: 45, bossKills: kills } }); w.loadMap(MAPS.keep.lair, 'keep'); const evs = run(w, 0.2); return { w, p: w.player, b: w.enemies.find((e) => e.def.boss), evs }; };

{ // (2.107.0) a first fight asks too: Easy is there for whoever wants it (it was Normal without asking, when there were two)
  const { b, evs } = room({});
  ok(b && b.lairHold && evs.some((e) => e.type === 'lairChoice'), 'the first time: the door stone asks');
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
  // (2.50.0) Ko Ko: "drop gear that do not 1 shot it unless fully upgraded, potential cubes only for gear of that level, rewards only drop from first kill a day".
  // (It was two or three pieces and a Starfire once a week, then Ore for every kill after.)
  const sf = p.misc.starfire || 0, tier = tierFor(b.level), kill = (e) => { w.hitEnemy(e, e.maxHp * 10, { raw: true }); return run(w, 0.1); };
  kill(b);
  const pieces = w.loot.filter((l) => l.item);
  ok(pieces.length === 1 && pieces[0].item.boss && pieces[0].item.tier === tier && tier <= b.level, "Hard's pay: one piece, of the boss's own level", `${pieces.length} pieces, tier ${pieces[0] && pieces[0].item.tier}, boss ${b.level}`);
  ok((p.misc.starfire || 0) === sf + LAIR_HARD.starfire && p.sealed[tier] === 1, 'a Sealed Prism of that level, and the week\'s Starfire');
  ok(p.bossDay.hard.boss === 1 && p.bossDay.hd.boss === 1 && !p.bossDay.got.boss, "counted as today's Hard, not today's Normal");
  const again = () => { const e = w.spawnEnemy('boss', { x: p.x + 4, z: p.z, level: b.level }); e.lairSeen = true; w.lairWake(e, 'hard'); w.loot.length = 0; const ores = () => Object.entries(p.misc).filter(([k]) => /^ore/.test(k) || k === 'starfire').join(), ore = ores(), ev = kill(e); return { n: w.loot.filter((l) => l.item).length, ev, same: ores() === ore }; };
  const r = again();
  ok(r.n === 0 && p.sealed[tier] === 1 && r.same && r.ev.some((e) => e.type === 'lairPaid'), 'again the same day: no piece, prism, Ore or Starfire, and it says so', JSON.stringify(p.misc));
  p.bossDay.day -= 1; p.bossDay.week = Math.floor(Date.now() / 86400000 / 7);
  const t = again();
  ok(t.n === 1 && p.sealed[tier] === 2 && (p.misc.starfire || 0) === sf + 1, 'the next day: a piece and a prism again; the Starfire stays once a week');
  // the prism: on gear of that level and below, never above it
  const piece = (T) => { const it = makePiece(() => 0.5, { slot: 'helm', tier: T, cls: 'warrior', boss: true, how: 'starfire' }); it.rarity = 6; return it; };
  p.equipped.helm = piece(GEAR_TIERS[GEAR_TIERS.indexOf(tier) + 1]); w.command({ type: 'potRoll', slot: 'helm', cube: 'sealed' }); run(w, 0.05);
  ok(!p.equipped.helm.pot && p.sealed[tier] === 2, 'a Sealed Prism does nothing for a piece above its level');
  p.equipped.helm = piece(tier); w.command({ type: 'potRoll', slot: 'helm', cube: 'sealed' }); run(w, 0.05);
  ok(p.equipped.helm.pot && p.sealed[tier] === 1, '...and rolls one of its own level');
  const v = new World({ seed: 5, mode: 'explore', cls: 'warrior', save: JSON.parse(JSON.stringify(w.toSave())) });
  ok(v.player.sealed[tier] === 1 && v.player.bossDay.hd.boss === 1, 'both are kept in the save');
  const o = new World({ seed: 5, mode: 'explore', cls: 'warrior', save: { v: 2, level: 45, bossDay: { day: 1, got: { boss: 1 }, week: 0, hard: { boss: 1 } }, sealed: { 7: 3, 30: 'x', 50: 2 } } });
  ok(JSON.stringify(o.player.sealed) === '{"50":2}' && o.player.bossDay.hard.boss === 1 && o.player.bossDay.hd && !o.player.bossDay.hd.boss, 'an old save loads, and a bad one is made safe');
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
  ok(b.lairHold, 'a boss this hero has not beaten: it asks'); w.command({ type: 'lairPick', diff: 'hard' }); run(w, 0.2); ok(b.lairHold, '...and Hard is not open'); w.command({ type: 'lairPick', diff: 'easy' }); run(w, 0.2); ok(!b.lairHold && b.lairDiff === 'easy', '...but Easy is');
}
console.log(`lairs: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
