// (1.66) Fishing (sim/fishing.js): pools, the cast, the bite, the hook, what it pays, the journal.
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { MAPS } from '../src/sim/maps.js';
import { FISH, FISHES, FISH_BY_ID, FISH_WATER, WATER_NAME, poolsOf, cleanFish, journalPower, fishStat, pullPos } from '../src/sim/fishing.js';
import { FRIEND_CMDS } from '../src/net/cmds.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const make = () => { const w = new World({ seed: 11, mode: 'explore', cls: 'warrior', save: { v: 2, level: 40, angler: true } }); /* (2.4) taught to fish (the angler's quest) */ for (let i = 0; i < 4; i++) w.step(CONFIG.TICK); return w; };
const run = (w, secs) => { const evs = []; for (let i = 0; i < Math.round(secs * 60); i++) { w.step(CONFIG.TICK); evs.push(...w.events); w.events.length = 0; } return evs; };
const toPool = (w) => { if (!w.pools().length) w.goMap('greenwood', w.map.id); const q = w.pools()[0], p = w.player; w.enemies.length = 0; p.x = p.px = q.x + q.r + 1; p.z = p.pz = q.z; p.moveTarget = null; run(w, 0.05); w.enemies.length = 0; return q; };
{ // the table
  const O = FISH.odds, sum = Object.values(O).reduce((a, b) => a + b, 0);
  ok(Math.abs(sum - 100) < 1e-9, 'the odds are one cast in a hundred each', String(sum));
  ok(FISHES.length === 38 && new Set(FISHES.map((x) => x.id)).size === 38 && new Set(FISHES.map((x) => x.name)).size === 38, 'thirty-eight kinds, each its own');
  { const own = FISHES.filter((x) => x.map); ok(own.length === 12 && new Set(own.map((x) => x.map)).size === 12 && own.every((x) => FISH_WATER[x.map] === x.water && x.rarity === 1), '(1.70) twelve of them live on one map only, one for each road map'); }
  ok(Object.keys(WATER_NAME).every((wt) => { const k = FISHES.filter((x) => x.water === wt && !x.map); return k.filter((x) => x.rarity === 0).length === 2 && k.filter((x) => x.rarity === 1).length === 1 && k.filter((x) => x.rarity === 2).length === 1; }), 'every water: two Common, a Rare and an Epic');
  ok(FISHES.filter((x) => x.water === null).map((x) => x.rarity).join() === '3,4', 'and two that come up anywhere: a Mythic and an Immortal');
  ok(FISHES.every((x) => { const z = fishStat(x), k = Object.keys(z)[0]; return k === 'crit' ? z[k] <= 2 : k === 'haste' ? z[k] <= 18 : z[k] <= 0.06; }), "a kind's first catch gives a sliver, never more");
  const full = journalPower({ caught: Object.fromEntries(FISHES.map((x) => [x.id, [1, x.cm[0]]])) });
  ok(full.n === 38 && full.ad > 0.05 && full.ad < 0.25 && full.hp > 0 && full.as > 0 && full.haste > 0, 'the whole journal: worth having, not a second gear set', JSON.stringify(full));
  ok(FRIEND_CMDS.has('fish'), 'the cast is accepted online');
}
{ // the pools
  let bad = [];
  for (const id of Object.keys(FISH_WATER)) {
    const M = Object.assign({ id }, MAPS[id]), P = poolsOf(M, M.radius), P2 = poolsOf(M, M.radius);
    if (P.length !== (M.safe ? 1 : FISH.pools) || JSON.stringify(P) !== JSON.stringify(P2)) bad.push(id + ':' + P.length);
    for (const q of P) for (const o of M.obstacles || []) if (Math.hypot(o.x - q.x, o.z - q.z) < (o.r || 1) + q.r) bad.push(id + ' on ' + (o.kind || 'obstacle'));
    for (const q of P) for (const g of M.portals || []) if (Math.hypot(g.x - q.x, g.z - q.z) < q.r + 4) bad.push(id + ' on a portal');
  }
  ok(!bad.length, 'every fishing map has its pools, the same each time, clear of what is solid and of the ways out', bad.slice(0, 6).join('; '));
  ok(poolsOf(Object.assign({ id: 'deep6' }, MAPS.deep6), MAPS.deep6.radius).length === 0, 'and the Deep has none');
}
{ // cast, bite, hook
  const w = make(), p = w.player, q = toPool(w);
  ok(w.interactables().some((o) => o.kind === 'pool') && w.interactable() && w.interactable().kind === 'pool', 'a pool is something to interact with, in reach from its bank');
  const gold0 = p.gold, tok0 = w.shopOf(p).tokens;
  w.command({ type: 'fish' }); const e0 = run(w, 0.1);
  ok(p.fishing && p.fishing.state === 'wait' && e0.some((x) => x.type === 'fishCast') && Math.hypot(p.fishing.x - q.x, p.fishing.z - q.z) < q.r, 'a cast: the float is in the pool');
  const e1 = run(w, FISH.wait[1] + 0.05);
  ok(e1.some((x) => x.type === 'fishBite'), `a bite within ${FISH.wait[1]} seconds`);
  const w2 = make(); toPool(w2); w2.command({ type: 'fish' }); const ee = run(w2, FISH.wait[0] - 0.2);
  ok(!ee.some((x) => x.type === 'fishBite'), `never before ${FISH.wait[0]}`);
  // a fresh one to hook: wait for the bite itself
  w2.rng = () => 0.3; let bit = false; for (let i = 0; i < 600 && !bit; i++) bit = run(w2, 1 / 60).some((x) => x.type === 'fishBite');
  const p2 = w2.player, g2 = p2.gold; w2.command({ type: 'fish' }); const e2 = run(w2, 0.1), C = e2.find((x) => x.type === 'fishCaught');
  ok(bit && C && C.id && FISH_BY_ID[C.id].water === 'meadow' && C.first && C.record && !p2.fishing && e2.some((x) => x.type === 'fishEnd'), 'hooked while it bites: a fish of this water, the first of its kind', JSON.stringify(C));
  ok(p2.gold === g2 + C.gold && C.gold > 0 && p2.fish.caught[C.id][0] === 1 && p2.fish.caught[C.id][1] === C.cm && C.cm >= FISH_BY_ID[C.id].cm[0] && C.cm <= FISH_BY_ID[C.id].cm[1], 'it pays gold, and goes in the journal with its length');
  ok(C.tokens === FISH.tokens[C.rarity] && w2.shopOf(p2).tokens >= C.tokens && p2.fishPower && p2.fishPower.n === 1, 'a first catch: Wish Tokens, and its sliver of a stat for good');
  void gold0; void tok0;
}
{ // (1.70) the pulls: a sweet spot somewhere on the bar; a heavy fish fights; left too long; walked off; reeled in early
  const w = make(), p = w.player; toPool(w);
  const bite = () => { w.command({ type: 'fish' }); run(w, 0.02); p.fishing.t = 0.01; run(w, 0.05); return p.fishing && p.fishing.state === 'bite'; };
  const aim = (inside) => { const F = p.fishing; F.kind = 0; const at = inside ? (F.zone[0] + F.zone[1]) / 2 : Math.max(0.02, F.zone[0] - 0.12); F.t = F.win * (1 - at); };
  ok(bite() && p.fishing.zone[0] >= 0.2 && p.fishing.zone[1] <= 0.97 && Math.abs((p.fishing.zone[1] - p.fishing.zone[0]) - FISH.zones[0]) < 0.002, 'it bites: a sweet spot somewhere on the bar, never at its very start', JSON.stringify(p.fishing.zone));
  ok(pullPos(0, 0.5) === 0.5 && pullPos(1, 0.25) === 0.5 && pullPos(1, 0.75) === 0.5 && pullPos(1, 0.5) === 1 && pullPos(2, 0.5) === 0.25, 'the marker moves one of three ways: across, there and back, slow then fast');
  const zones = new Set(); for (let i = 0; i < 12; i++) { w.fishPull(p, 'bite', 0, 1); zones.add(p.fishing.zone[0] + ':' + p.fishing.kind); } ok(zones.size >= 6, 'and no two bites are alike', String(zones.size));
  aim(true); const seq = [0.999, 0, 0.5, 0.5, 0.5]; let k = 0; const r0 = w.rng; w.rng = () => seq[k++ % seq.length];
  const chests = w.chestCount; w.command({ type: 'fish' }); const e0 = run(w, 0.05);
  ok(p.fishing && p.fishing.state === 'fight' && p.fishing.stage === 1 && p.fishing.of === 3 && e0.some((x) => x.type === 'fishFight' && x.of === 3) && !e0.some((x) => x.type === 'fishCaught'), 'the luckiest cast: something heavy, and it fights (three pulls)', JSON.stringify(p.fishing && [p.fishing.state, p.fishing.stage, p.fishing.of]));
  aim(true); w.command({ type: 'fish' }); run(w, 0.05); ok(p.fishing && p.fishing.stage === 2, 'a pull pressed in its sweet spot: on to the next');
  aim(true); w.command({ type: 'fish' }); const e = run(w, 0.05), C = e.find((x) => x.type === 'fishCaught');
  ok(C && C.perfect && C.rarity === 4 && C.plums === FISH.plums[4] && w.wyrmState(p).food >= FISH.plums[4] && w.chestCount === chests + 1, 'the last pull lands it: the Immortal fish, Ember Plums and a chest of its own', JSON.stringify(C));
  k = 0; bite(); aim(true); w.command({ type: 'fish' }); run(w, 0.05); aim(false); w.command({ type: 'fish' }); const eB = run(w, 0.05);
  ok(eB.some((x) => x.type === 'fishPress' && x.grade === 'bad') && !eB.some((x) => x.type === 'fishStop' && x.why === 'thrown'), '(1.71.3) a Bad pull: said at once, and the line only slackens', JSON.stringify(eB.map((x) => x.type)));
  if (p.fishing) w.fishStop(p, 'away');
  k = 0; bite(); aim(true); w.command({ type: 'fish' }); run(w, 0.05); if (p.fishing) p.fishing.slack = 1; aim(false); w.command({ type: 'fish' }); const eT = run(w, 0.05);
  ok(!p.fishing && eT.some((x) => x.type === 'fishStop' && x.why === 'thrown') && !eT.some((x) => x.type === 'fishCaught'), 'a second pull outside the gold throws the hook');
  { bite(); const F0 = p.fishing; ok(F0 && F0.best && F0.best[0] > F0.zone[0] && F0.best[1] < F0.zone[1], '(1.71.3) a Perfect band in the middle of every Good one', JSON.stringify([F0.zone, F0.best])); w.fishStop(p, 'away'); }
  w.rng = () => 0.3; bite(); aim(false); w.command({ type: 'fish' }); const eC = run(w, 0.05).find((x) => x.type === 'fishCaught');
  ok(eC && eC.rarity === 0 && !eC.perfect, 'a Common fish comes up on the bite alone, sweet spot or not');
  w.rng = () => 0.96; bite(); aim(false); const c2 = w.chestCount; w.command({ type: 'fish' }); const e3 = run(w, 0.05).find((x) => x.type === 'fishCaught');
  ok(e3 && e3.chest && w.chestCount === c2 + 1, 'now and then a waterlogged chest instead of a fish', JSON.stringify(e3));
  w.rng = r0;
  bite(); const e4 = run(w, FISH.windows[0] + 0.1);
  ok(!p.fishing && e4.some((x) => x.type === 'fishStop' && x.why === 'away'), 'left too long, it is gone');
  w.command({ type: 'fish' }); run(w, 0.05); p.x += 2; p.px = p.x; const e5 = run(w, 0.1);
  ok(!p.fishing && e5.some((x) => x.type === 'fishStop' && x.why === 'moved'), 'walking off ends it');
  toPool(w); w.command({ type: 'fish' }); run(w, 0.05); const j = JSON.stringify(p.fish.caught); w.command({ type: 'fish' }); const e6 = run(w, 0.05);
  ok(!p.fishing && e6.some((x) => x.type === 'fishStop' && x.why === 'reeled') && JSON.stringify(p.fish.caught) === j, 'pulled before the bite: reeled in, nothing caught');
  toPool(w); w.command({ type: 'fish' }); run(w, 0.05); p.hp -= 5; const e7 = run(w, 0.1);
  ok(!p.fishing && e7.some((x) => x.type === 'fishStop' && x.why === 'struck'), 'and a blow ends it');
  p.x = p.px = 0; p.z = p.pz = 0; const far = w.pools().every((q) => Math.hypot(q.x, q.z) - q.r > FISH.reach);
  if (far) { w.command({ type: 'fish' }); run(w, 0.05); } ok(!far || !p.fishing, 'no pool in reach, no cast');
}
{ // kept
  const c = cleanFish({ caught: { mossback: [3, 999], nope: [1, 1], brookdart: 'x' }, casts: 7.9 });
  ok(Object.keys(c.caught).join() === 'mossback' && c.caught.mossback[1] === FISH_BY_ID.mossback.cm[1] && c.casts === 7, 'the journal is kept with the hero, checked');
  const w = make(), p = w.player; p.fish.caught.wishfin = [2, 90]; const s = w.exportSave ? w.exportSave() : (w.saveHero ? w.saveHero() : null);
  ok(!s || (s.fish && s.fish.caught.wishfin && s.fish.caught.wishfin[0] === 2), 'and saved');
}
// (2.4) fishing comes with the angler's quest: before it, no pool to cast in; taking it, the line; a catch does it
{
  const w = new World({ seed: 11, mode: 'explore', cls: 'warrior', save: { v: 2, level: 8 } });
  for (let i = 0; i < 4; i++) w.step(CONFIG.TICK);
  w.loadMap('greenwood', 'town');
  ok(!w.player.angler && !w.interactables().some((o) => o.kind === 'pool'), '(2.4) not taught: the pools are not for casting in yet');
  ok(w.map.obstacles.some((o) => o.kind === 'npc' && o.id === 'gw_hobb'), '(2.4) the angler waits on the Greenwood road');
  w.command({ type: 'acceptQuest', id: 'angler' }); w.runCommands();
  ok(w.player.angler && w.interactables().some((o) => o.kind === 'pool') && w.questState('angler') === 'active', '(2.4) his quest taken: the line is yours, and the pools are open');
  w.questEvent('fish', { id: 'x' });
  ok(w.questState('angler') === 'ready', '(2.4) one catch does it');
  // (2.4.2) its guide's "in a tutorial" status: only while the angler's quest is in hand, and only so long
  const g = new World({ seed: 11, mode: 'explore', cls: 'warrior', save: { v: 2, level: 8 } });
  for (let i = 0; i < 4; i++) g.step(CONFIG.TICK);
  g.loadMap('greenwood', 'town');
  g.command({ type: 'tutorGuard', on: true }); g.runCommands();
  ok(!(g.player.tutorT > 0), '(2.4.2) no tutorial guard without its quest in hand (never a way to be untouchable)');
  g.command({ type: 'acceptQuest', id: 'angler' }); g.command({ type: 'tutorGuard', on: true }); g.runCommands();
  const hp0 = g.player.hp;
  ok(g.player.tutorT > 0 && g.hitPlayer(50, {}) === 'none' && g.player.hp === hp0, '(2.4.2) with it: nothing reaches the hero while the tutorial plays');
  const e = g.enemies.find((x) => !x.def.boss && !x.dead); e.x = g.player.x + 2; e.z = g.player.z; e.aggro = true;
  for (let i = 0; i < 240; i++) g.step(CONFIG.TICK); // (past its rising from the ground)
  ok(!e.aggro && g.player.hp === hp0, '(2.4.2) ...and an enemy close by takes no notice', `${e.aggro} ${e.state}`);
  for (let i = 0; i < 12; i++) { g.player.tutorT = 0; g.command({ type: 'tutorGuard', on: true }); g.runCommands(); }
  ok(g.player.guardUsed.angler <= 240 + 1e-6, '(2.4.2) four minutes of it at most, however often it is asked for', String(g.player.guardUsed.angler));
  g.command({ type: 'tutorGuard', on: false }); g.runCommands();
  ok(!(g.player.tutorT > 0), '(2.4.2) off when the tutorial ends');
  const kept = new World({ seed: 1, mode: 'explore', save: { v: 2, level: 40, fish: { caught: {}, casts: 3 } } });
  ok(kept.player.angler, '(2.4) a hero who already fished keeps fishing');
}

{ // (2.50.1) Ko Ko: "with auto attack, they player very easily starts attacking nearby mobs and will be confused why their fishing does not work"
  const w = new World({ seed: 4, mode: 'explore', cls: 'warrior', save: { v: 2, level: 40, fish: { caught: {}, casts: 1 } } });
  w.loadMap('greenwood', 'town'); for (let i = 0; i < 20; i++) w.step(CONFIG.TICK);
  const p = w.player, q = w.pools()[0], d = Math.hypot(q.x, q.z) || 1;
  p.x = p.px = q.x - (q.x / d) * (q.r + 1.2); p.z = p.pz = q.z - (q.z / d) * (q.r + 1.2); w.enemies.length = 0; w.spawnT = 1e9;
  const e = w.spawnEnemy('grunt', { x: p.x + 2, z: p.z, level: 5 }); e.x = e.px = p.x + 2; e.z = e.pz = p.z; e.aggro = false; e.state = 'recover'; e.t = 1e9; e.hp = e.maxHp = 1e9;
  p.autoAttack = true; p.autoAcquire = true; p.targetId = null; p.combatAt = -1e9;
  w.command({ type: 'fishGo' }); for (let i = 0; i < 60; i++) { e.aggro = false; w.step(CONFIG.TICK); }
  ok(p.targetId == null && e.hp === e.maxHp, 'on the way to a pool, auto-attack leaves an enemy beside it be');
  w.command({ type: 'fish' }); for (let i = 0; i < 90; i++) { e.aggro = false; w.step(CONFIG.TICK); }
  ok(p.fishing && p.targetId == null && e.hp === e.maxHp, 'the line goes in, and auto-attack still holds', String(p.fishing && p.fishing.state));
  w.command({ type: 'fish' }); w.command({ type: 'stop' }); for (let i = 0; i < 60; i++) { e.aggro = false; w.step(CONFIG.TICK); }
  ok(!p.fishing && e.hp === e.maxHp, 'the line in: a moment to cast again');
  p.autoAcquire = true; for (let i = 0; i < 60 * 9; i++) { e.aggro = false; w.step(CONFIG.TICK); }
  ok(e.hp < e.maxHp, '...and after it auto-attack is itself again');
}

{ // (2.68.0) a thicket on the bank of every pool out in the world: in casting reach, away from the enemies' ground, and nothing sees you in it
  const { buildMap } = await import('../src/sim/maps.js'); const bad = []; let n = 0;
  for (const id of Object.keys(FISH_WATER)) {
    if (!MAPS[id] || MAPS[id].safe || MAPS[id].theme === 'town' || MAPS[id].wishkeep) continue;
    const m = buildMap(id), P = poolsOf(m, m.radius);
    P.forEach((q, i) => { n++; const b = m.obstacles.find((o) => o.bank === i); if (!b) return bad.push(`${id} ${i}: none`); const d = Math.hypot(b.x - q.x, b.z - q.z) - q.r; if (d > FISH.reach - 0.3 || d < 2) bad.push(`${id}: ${d.toFixed(1)} m off`); if (m.spawns.some((s) => Math.hypot(s.x - b.x, s.z - b.z) < 6)) bad.push(`${id}: on their ground`); });
  }
  ok(n > 10 && !bad.length, 'a brush by every pool, in reach of the water and off the enemies\' ground', bad.join(' | '));
  const w = make(), p = w.player; w.loadMap('greenwood'); const b = w.pools()[0].bush; p.x = p.px = b.x; p.z = p.pz = b.z; p.moveTarget = null;
  { let miss = 0; for (let i = 0; i < 12; i++) { p.x = p.px = b.x + Math.cos(i * 0.524) * 2; p.z = p.pz = b.z + Math.sin(i * 0.524) * 2; const n = w.interactable(); if (!n || n.kind !== 'pool') miss++; } ok(!miss, 'the line can be cast from anywhere in it', `${miss} of 12 places`); p.x = p.px = b.x; p.z = p.pz = b.z; }
  const e = w.enemies.find((o) => !o.dead && !o.def.boss); w.enemies.length = 0; w.enemies.push(e); w.spawnTimer = 1e9; e.x = e.px = b.x + 6; e.z = e.pz = b.z; e.aggro = true; e.state = 'chase'; p.autoAttack = false; run(w, 4);
  w.command({ type: 'fish' }); const hp = p.hp; run(w, 2); ok(p.hidden && p.fishing && p.hp >= hp && !e.aggro, 'from it the line is cast in peace, though one was after you', JSON.stringify([p.hidden, !!p.fishing, e.aggro]));
}
console.log(`fishing: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
