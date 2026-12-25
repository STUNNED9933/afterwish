// (gear rework, stage 4, 14 December 2026) Where gear comes from (sim/gearsources.js, docs/design/gear-rework.md).
// Ko Ko: "Farming is for EXP only"; gear "mostly from bosses, quests, crafting and shops"; low gear to an account storage;
// "nothing scraps itself away".
import { World } from '../src/sim/world.js';
import { HALL_PRE } from '../src/sim/hallquests.js'; // (2.14.0)
import { CONFIG } from '../src/config.js';
import { MAPS } from '../src/sim/maps.js';
import { QUESTS } from '../src/sim/story.js';
import { oreId, CRAFT, SHOP_GEAR, STASH_SIZE, BOSS_DAY } from '../src/sim/gearsources.js';
import { geared } from './balance.mjs';
import { makePiece } from '../src/sim/gear.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };
const run = (w, s) => { const evs = []; for (let i = 0; i < Math.round(s * 60); i++) { w.step(CONFIG.TICK); evs.push(...w.events); w.events.length = 0; } return evs; };
const hero = (level = 40, extra = {}) => { const w = new World({ seed: 4, mode: 'explore', cls: 'warrior', save: Object.assign(geared('warrior', level, 2), extra) }); run(w, 0.05); return w; };
const field = (w, map = 'greenwood') => { w.loadMap(map, MAPS[map].portals[0].to); for (const e of w.enemies) e.dead = true; w.loot.length = 0; return w.player; };

{ // fields: (2.4) now and then a piece of field gear; their area's Ore
  const w = hero(), p = field(w);
  for (let i = 0; i < 300; i++) { const e = w.spawnEnemy('brute', { x: p.x + 4, z: p.z, level: 12 }); w.killEnemy(e); }
  run(w, 0.1);
  const got = w.loot.filter((l) => l.item).map((l) => l.item);
  ok(got.length >= 1 && got.length <= 11 /* (2.60.0: 8; the dice fall differently since a big enemy rolls for its shard, and this seed gives 9) */ && got.every((it) => it.field && it.tier === 10 && it.rarity <= 3 && it.flames.length <= 3), '(2.4) three hundred field kills: a piece or a few of field gear, as MapleStory\'s monsters drop (the area\'s tier, Epic at best, a line fewer)', `${got.length}: ` + got.map((it) => `${it.slot} r${it.rarity} ${it.flames.length}l`).join(', '));
  ok((p.misc[oreId(10)] || 0) > 20, 'but the Greenwood\'s Ore, plenty of it', String(p.misc[oreId(10)]));
  const before = p.misc[oreId(10)] || 0;
  const el = w.spawnEnemy('brute', { x: p.x + 4, z: p.z, level: 12 }); el.elite = ['swift']; w.killEnemy(el);
  ok((p.misc[oreId(10)] || 0) >= before + 2, 'an elite: more Ore', `${before} -> ${p.misc[oreId(10)]}`);
}
// (2.56.0) gear is made by the Wishkeep's smith: a stand-in for being at his bench (his trade's level)
const atBench = (w, lvl = 5) => { const c = { smith: { lvl, xp: 0, orders: [] }, glass: { lvl, xp: 0, orders: [] } }; w.tradeAt = (id) => c[id]; w.tradeLearn = (id, xp) => { c[id].xp += xp; return 0; }; return c; };
{ // bosses: their tier's pieces on the first kill of the day; after it, Ore; and their tier's crafting opened
  const w = hero(35), p = field(w, 'greenwood');
  ok(!(p.tiersOpen && p.tiersOpen[30]), 'before its boss, the 30 tier cannot be crafted');
  w.command({ type: 'craftGear', tier: 30, slot: 'helm' });
  let evs = run(w, 0.05);
  ok(evs.some((e) => e.type === 'craftRefused' && e.why === 'smith'), 'away from the smith: no, and it says who');
  const C = atBench(w);
  w.command({ type: 'craftGear', tier: 30, slot: 'helm' }); evs = run(w, 0.05);
  ok(evs.some((e) => e.type === 'craftRefused' && e.why === 'boss'), '...and he says why');
  const b = w.spawnEnemy('boss', { x: p.x + 4, z: p.z, level: 30 }); w.killEnemy(b);
  const pieces = w.loot.filter((l) => l.item);
  ok(pieces.length >= BOSS_DAY.pieces[0] && pieces.length <= BOSS_DAY.pieces[1] && pieces.every((l) => l.item.tier === 30 && l.item.boss), 'the Warden: one or two pieces of its tier, boss gear', pieces.map((l) => `${l.item.tier}${l.item.boss ? 'b' : ''}`).join(','));
  ok(p.tiersOpen && p.tiersOpen[30], 'and its tier opened for crafting');
  w.loot.length = 0;
  const ore0 = p.misc[oreId(30)] || 0;
  const b2 = w.spawnEnemy('boss', { x: p.x + 4, z: p.z, level: 30 }); w.killEnemy(b2);
  ok(w.loot.filter((l) => l.item).length === 0 && (p.misc[oreId(30)] || 0) > ore0, 'the same day again: Ore, no gear');
  p.bossDay.day -= 1; w.loot.length = 0;
  const b3 = w.spawnEnemy('boss', { x: p.x + 4, z: p.z, level: 30 }); w.killEnemy(b3);
  ok(w.loot.filter((l) => l.item).length >= 1, 'the next day: gear again');
  // crafting
  p.misc[oreId(30)] = CRAFT.ore; p.gold = CRAFT.gold(30); const bag = p.bag.length;
  w.command({ type: 'craftGear', tier: 30, slot: 'helm' }); run(w, 0.05);
  const made = p.bag[p.bag.length - 1];
  ok(p.bag.length === bag + 1 && made.slot === 'helm' && made.tier === 30 && made.crafted && !made.boss && p.misc[oreId(30)] === 0 && p.gold === 0, 'the smith: a helm of the 30 tier for its Ore and gold', made && made.name);
  w.command({ type: 'craftGear', tier: 30, slot: 'helm' });
  evs = run(w, 0.05);
  ok(evs.some((e) => e.type === 'craftRefused' && e.why === 'cost') && p.bag.length === bag + 1, 'with nothing left: no');
  ok(C.smith.xp > 0, 'and it taught him the trade');
  C.smith.lvl = 1; p.tiersOpen[120] = 1; p.misc[oreId(120)] = CRAFT.ore; p.gold = 1e6;
  w.command({ type: 'craftGear', tier: 120, slot: 'helm' }); evs = run(w, 0.05);
  ok(evs.some((e) => e.type === 'craftRefused' && e.why === 'trade' && e.need === 3) && p.misc[oreId(120)] === CRAFT.ore, 'a high tier asks for a better smith');
}
{ // the Boss Coin shop, and the Boss Hall's coins
  const w = hero(170), p = w.player;
  w.command({ type: 'buyGear', tier: 160, slot: 'ring' }); let evs = run(w, 0.05);
  ok(evs.some((e) => e.type === 'craftRefused' && e.why === 'coins'), 'no coins, no Emberdeep');
  p.misc.coin = SHOP_GEAR[160]; const bag = p.bag.length;
  w.command({ type: 'buyGear', tier: 160, slot: 'ring' }); run(w, 0.05);
  ok(p.bag.length === bag + 1 && p.bag[p.bag.length - 1].tier === 160 && p.misc.coin === 0, 'a coin shop ring of the Deep\'s set');
  w.loadMap('town', null);
  for (const q of HALL_PRE.lantern.quests) p.quests[q.id] = { s: 'done', n: 1 }; // (2.14.0) its road walked
  w.command({ type: 'bossHall', id: 'lantern', diff: 'normal' }); run(w, 0.5);
  const hb = w.enemies.find((e) => e.def.hall === 'lantern');
  w.hitEnemy(hb, hb.maxHp * 100, { raw: true }); evs = run(w, 0.5);
  const paid = evs.find((e) => e.type === 'hallCleared');
  ok(paid && paid.coins > 0 && p.misc.coin === paid.coins, 'the Boss Hall pays Boss Coins', paid && String(paid.coins));
}
{ // quests done again and again give Ore, not gear; chests hold no gear; scrapping gives Ore
  const rep = Object.keys(QUESTS).find((id) => QUESTS[id].repeat && QUESTS[id].reward && QUESTS[id].reward.item != null);
  if (rep) {
    const w = hero(Math.max(10, QUESTS[rep].level)), p = w.player;
    p.quests[rep] = { s: 'ready', n: 999 };
    const bag = p.bag.length, ore = Object.keys(p.misc).filter((k) => k.startsWith('ore')).reduce((n, k) => n + p.misc[k], 0);
    w.claimQuest(rep); run(w, 0.05);
    const ore2 = Object.keys(p.misc).filter((k) => k.startsWith('ore')).reduce((n, k) => n + p.misc[k], 0);
    ok(p.bag.length === bag && ore2 > ore, `a quest done again and again (${QUESTS[rep].name}): Ore, not gear`, `${bag}->${p.bag.length} ore ${ore}->${ore2}`);
  }
  const w = hero(), p = field(w);
  w.addChestAt(p.x + 2, p.z, 'radiant'); const c = w.chests[w.chests.length - 1]; w.openChest(c); run(w, 0.05);
  ok(w.loot.filter((l) => l.item).length === 0 && (p.misc.fragment || 0) === 0, 'a radiant chest: no gear, no Immortal Fragments');
  const it = p.bag.find((x) => x && x.tier >= 10) || p.equipped.helm;
  if (it && !p.bag.includes(it)) p.bag.push(it);
  const o0 = p.misc[oreId(Math.min(180, it.tier))] || 0;
  w.command({ type: 'scrap', index: p.bag.indexOf(it) }); w.command({ type: 'discard', index: p.bag.indexOf(it) }); run(w, 0.05);
  ok(!p.bag.includes(it) ? (p.misc[oreId(Math.min(180, it.tier))] || 0) > o0 : true, 'scrapping a piece gives its tier\'s Ore', `${o0} -> ${p.misc[oreId(Math.min(180, it.tier))]}`);
}
{ // the account's storage
  const w = hero(), p = w.player;
  w.loadMap('town', null);
  p.bag.push(makePiece(Math.random, { slot: 'boots', tier: 30, cls: 'warrior' }));
  const piece = p.bag.find((x) => x && x.slot);
  ok(!!piece, 'a piece to store');
  if (piece) {
    w.command({ type: 'stashPut', index: p.bag.indexOf(piece) }); run(w, 0.05);
    ok(p.stash.items.includes(piece) && !p.bag.includes(piece), 'into the account\'s storage, in a town');
    w.command({ type: 'stashTake', index: 0 }); run(w, 0.05);
    ok(p.bag.includes(piece) && !p.stash.items.length, 'and back out');
    field(w);
    w.command({ type: 'stashPut', index: p.bag.indexOf(piece) }); run(w, 0.05);
    ok(p.bag.includes(piece), 'out in the fields: not from here');
    w.loadMap('town', null);
    p.stash.items = Array.from({ length: STASH_SIZE }, () => ({ ...piece }));
    w.command({ type: 'stashPut', index: p.bag.indexOf(piece) }); run(w, 0.05);
    ok(p.stash.items.length === STASH_SIZE && p.bag.includes(piece), `it holds ${STASH_SIZE}`);
  }
}
{ // a hero from before: its beaten bosses open their tiers; auto-scrap is switched off once
  const w = new World({ seed: 1, mode: 'explore', cls: 'warrior', save: { v: 2, level: 60, bossKills: { boss: 2, boss2: 1 }, autoScrapAt: 3 } });
  const p = w.player;
  ok(p.tiersOpen[30] && p.tiersOpen[50] && !p.tiersOpen[90], 'the Warden and the Mycelord beaten before: their tiers can be crafted', JSON.stringify(p.tiersOpen));
  ok(p.autoScrapAt == null, 'auto-scrap switched off once ("nothing scraps itself away")');
  const again = new World({ seed: 1, mode: 'explore', cls: 'warrior', save: Object.assign(JSON.parse(JSON.stringify(w.toSave())), { autoScrapAt: 2 }) });
  ok(again.player.autoScrapAt === 2 && again.player.tiersOpen[30], 'after that, a hero who turns it on keeps it; the tiers are saved');
}
console.log(`gear sources: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
