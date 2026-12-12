// (1.94) The Use tab: potions carried, the belt that fills from them, and a provisioner in every town
// (sim/consumables.js; World.giveUse, beltTown, beltStep, useBuy, useBrew). (1.99) The bags' size, the Bag Expansion
// Token, Wishbloom from world events and the festival's bar and shop are in test/bags.test.mjs.
//   node test/use.test.mjs
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { MAPS, TOWN_IDS } from '../src/sim/maps.js';
import { NPCS } from '../src/sim/story.js';
import { USE, USE_IDS, DRINK_IDS, BAG, BELT, USE_START, USE_DROP, USE_CHEST, potionPrice, BREW, useSlots, useCount, useRoom, useAdd, useTake, cleanUse } from '../src/sim/consumables.js';
import { FRIEND_CMDS } from '../src/net/cmds.js';
import { rebirthSave } from '../src/sim/rebirth.js';
import { geared } from './balance.mjs';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };
const near = (a, b, tol) => Math.abs(a - b) <= tol;
const run = (w, secs = 1 / 60) => { const evs = []; for (let i = 0; i < Math.round(secs * 60); i++) { w.step(CONFIG.TICK); evs.push(...w.events); w.events.length = 0; } return evs; };
/** `n` slots of the Use tab, each a full stack of Health Potions. */
const stacks = (n, last = 20) => Array.from({ length: n }, (_, i) => ({ id: 'potion', n: i === n - 1 ? last : 20 }));
const hero = (level = 46, extra = {}, seed = 7) => new World({ seed, mode: 'explore', cls: 'warrior', save: Object.assign(geared('warrior', level, 3), { milestones: [10, 20, 30, 40, 50, 60, 70, 80, 90, 100], gold: 5000, scrap: 400, bag199: true }, extra) });
/** Out on a road with nothing on it. */
const field = (w, map = 'frost', from = 'keep') => { w.loadMap(map, from); for (const e of w.enemies) e.dead = true; w.enemies.length = 0; w.camps.length = 0; const p = w.player; p.arriveT = 0; p.invuln = 0; run(w); return p; };

// ---- what there is
ok(DRINK_IDS.join() === 'potion,greater' && USE.potion.heal === CONFIG.POTION_HEAL && USE.greater.heal === 0.55 && USE.potion.stack === 20 && USE.greater.stack === 20, 'two kinds to drink: a Health Potion (35%, what the belt always held) and a Greater one (55%), 20 to a slot');
ok(USE_IDS.join() === 'potion,greater,herb,token' && !USE.herb.heal && !USE.token.heal && USE.herb.stack === 99 && USE.token.stack === 99, '(1.99) and two that are not drunk: Wishbloom and the Bag Expansion Token, 99 to a slot');
ok(CONFIG.MAX_POTIONS === 3 && CONFIG.POTION_COOLDOWN === 8, 'the belt is still three, eight seconds apart');
ok(potionPrice(1) === 23 && potionPrice(50) === 170 && potionPrice(100) === 320 && BREW.potion.herb === 1 && BREW.potion.makes === 2 && BREW.greater.potions === 2 && BREW.greater.herb === 1, 'a potion costs 20 gold and 3 a level; (1.99) one Wishbloom brews two, and two with a Wishbloom brew a Greater one');

// ---- the helpers
{
  const p = { use: [], usePlus: 0 };
  ok(useSlots(p) === BAG.base && useRoom(p, 'potion') === BAG.base * 20 && useAdd(p, 'potion', 25) === 25 && p.use.length === 2 && p.use[0].n === 20 && p.use[1].n === 5 && useCount(p, 'potion') === 25, 'potions stack 20 to a slot, and spill into the next');
  p.use = [...stacks(46), { id: 'potion', n: 5 }];
  ok(useAdd(p, 'greater', 50) === 20 && p.use.length === 48 && useRoom(p, 'greater') === 0 && useRoom(p, 'potion') === 15, 'a full tab takes no more of a new kind, but the open stack still has room');
  ok(useTake(p, 'potion', 6) === 6 && p.use.length === 47 && useCount(p, 'potion') === 46 * 20 - 1, 'taking out empties the small stack first, so its slot comes free');
  ok(useTake(p, 'potion', 99999) === 46 * 20 - 1 && useCount(p, 'potion') === 0 && useAdd(p, 'nonsense', 3) === 0, 'never more than there is; an unknown kind is nothing');
  p.usePlus = 99999;
  ok(useSlots(p) === BAG.max, 'never more than the most a tab can have');
  ok(JSON.stringify(cleanUse([{ id: 'potion', n: 500 }, { id: 'x', n: 2 }, { id: 'greater', n: -1 }, null, { id: 'greater', n: 3.9 }, { id: 'herb', n: 500 }], 48)) === '[{"id":"potion","n":20},{"id":"greater","n":3},{"id":"herb","n":99}]', 'a saved tab is made safe: known kinds, whole stacks, within their size');
}

// ---- who starts with what
{
  const fresh = new World({ seed: 3, mode: 'explore', cls: 'mage' });
  ok(JSON.stringify(fresh.player.use) === '[{"id":"potion","n":5}]' && USE_START.potion === 5 && fresh.player.potions === 3 && fresh.bagSize() === 48, 'a new hero carries five Health Potions, on top of a full belt');
  const old = new World({ seed: 3, mode: 'explore', cls: 'mage', save: { v: 2, level: 30 } });
  ok(useCount(old.player, 'potion') === 5, 'so does a hero from before there was a Use tab');
  const none = new World({ seed: 3, mode: 'explore', cls: 'mage', save: { v: 2, level: 30, use: [] } });
  ok(none.player.use.length === 0, 'but a hero who has drunk them all has none (the list is the hero\'s)');
  const w = hero(46, { use: [{ id: 'potion', n: 7 }, { id: 'greater', n: 2 }], usePlus: 8, bagPlus: 16, beltPref: 'greater' });
  const again = new World({ seed: 7, mode: 'explore', cls: 'warrior', save: w.toSave() });
  ok(JSON.stringify(again.player.use) === JSON.stringify(w.player.use) && useSlots(again.player) === 56 && again.bagSize() === 64 && again.player.beltPref === 'greater', 'saved and loaded: what is carried, the slots, the bag, the belt\'s choice');
  const next = rebirthSave(Object.assign(w.toSave(), { level: 100 }), () => null);
  ok(next.usePlus === 8 && next.bagPlus === 16 && next.bag199 === true && JSON.stringify(next.use) === JSON.stringify(w.player.use), 'a rebirth keeps the Use tab and what tokens added');
}

// ---- the belt in a town: filled for nothing, as it always was
{
  const w = hero(46, { use: [{ id: 'potion', n: 7 }] }), p = w.player;
  run(w, 0.2);
  p.potions = 0;
  run(w, 0.2);
  ok(p.potions === 3 && useCount(p, 'potion') === 7 && (p.beltGreater || 0) === 0, 'in Haven an empty belt is full again and nothing carried is used');
}
// ---- the belt out in the world: from the Use tab, after a fight
{
  const w = hero(46, { use: [{ id: 'potion', n: 4 }] }), p = field(w);
  ok(p.potions === 3 && useCount(p, 'potion') === 4, 'a full belt takes nothing');
  p.hp = p.stats.maxHp * 0.3; p.combatAt = w.time;
  w.command({ type: 'potion' }); const evs = run(w, 0.1);
  ok(p.potions === 2 && near(p.hp / p.stats.maxHp, 0.65, 0.03) && evs.some((e) => e.type === 'potion'), 'a Health Potion heals 35%');
  run(w, BELT.wait - 1);
  ok(p.potions === 2 && useCount(p, 'potion') === 4, `still in the fight's ${BELT.wait} seconds: nothing yet`);
  const fill = run(w, 2).filter((e) => e.type === 'beltFill');
  ok(p.potions === 3 && useCount(p, 'potion') === 3 && fill.length === 1 && fill[0].id === 'potion' && fill[0].left === 3, 'then one comes from the Use tab onto the belt');
  // two gone at once: one every BELT.every seconds
  p.potions = 1; p.combatAt = w.time - 100; p.beltAt = -1e9;
  run(w, 0.2);
  ok(p.potions === 2, 'the first at once (the fight was long ago)');
  run(w, BELT.every - 0.4);
  ok(p.potions === 2, `not two at once: one every ${BELT.every} seconds`);
  run(w, 0.6);
  ok(p.potions === 3 && useCount(p, 'potion') === 1, 'then the next');
  // a blow struck or taken starts the wait again
  p.potions = 2; p.combatAt = w.time;
  run(w, 2);
  ok(p.potions === 2, 'fighting again: it waits');
  // nothing carried: nothing happens
  p.use = []; p.combatAt = -1e9;
  run(w, 3);
  ok(p.potions === 2, 'nothing carried: the belt stays as it is until a town');
  // a boss awake: the belt it was met with
  p.use = [{ id: 'potion', n: 9 }];
  const boss = w.spawnEnemy('boss', { x: p.x + 30, z: p.z, level: 46 });
  boss.aggro = true; boss.state = 'recover'; boss.t = 1e9; boss.atkCd = 1e9;
  p.combatAt = -1e9;
  run(w, 3);
  ok(p.potions === 2 && useCount(p, 'potion') === 9, 'with a boss awake nothing is drawn: a boss is fought on three');
  boss.dead = true; w.enemies.length = 0;
  run(w, 2);
  ok(p.potions === 3, 'the boss down: it fills again');
  // a trial has its own rules
  const t = hero(46, { use: [{ id: 'potion', n: 9 }] }), q = field(t);
  t.trial = { on: true }; q.potions = 1; q.combatAt = -1e9;
  run(t, 3);
  ok(q.potions === 1, 'not in a trial');
}
// ---- Greater ones
{
  const w = hero(46, { use: [{ id: 'potion', n: 4 }, { id: 'greater', n: 2 }] }), p = w.player;
  run(w, 0.2);
  w.command({ type: 'beltPref', id: 'greater' });
  const evs = run(w, 0.3);
  ok(p.beltPref === 'greater' && evs.some((e) => e.type === 'beltPref') && p.potions === 3 && p.beltGreater === 2 && useCount(p, 'greater') === 0, 'asked for in a town: the belt takes the Greater ones carried (two of its three)');
  field(w);
  p.hp = p.stats.maxHp * 0.2; p.combatAt = w.time; // (in a fight: the belt does not refill between these)
  w.command({ type: 'potion' }); run(w, 0.1);
  ok(p.potions === 2 && p.beltGreater === 1 && near(p.hp / p.stats.maxHp, 0.75, 0.03), 'the Greater one is drunk first, and heals 55%');
  p.potionCd = 0; p.hp = p.stats.maxHp * 0.2; p.combatAt = w.time; w.command({ type: 'potion' }); run(w, 0.1);
  p.potionCd = 0; p.hp = p.stats.maxHp * 0.2; p.combatAt = w.time; w.command({ type: 'potion' }); run(w, 0.1);
  ok(p.potions === 0 && p.beltGreater === 0 && near(p.hp / p.stats.maxHp, 0.55, 0.03), 'then the ordinary one');
  p.combatAt = -1e9;
  run(w, BELT.every * 3 + 1);
  ok(p.potions === 3 && p.beltGreater === 0 && useCount(p, 'potion') === 1, 'with no Greater ones left the belt fills with what there is');
  w.command({ type: 'beltPref', id: 'nonsense' }); w.command({ type: 'beltPref', id: 'herb' }); w.command({ type: 'beltPref', id: 'token' }); run(w, 0.1);
  ok(p.beltPref === 'greater', 'an unknown kind is not a choice, and (1.99) neither is something that is not drunk');
  // (1.99) the belt never draws Wishbloom or a token
  p.use = [{ id: 'herb', n: 9 }, { id: 'token', n: 3 }]; p.potions = 1; p.beltGreater = 0; p.combatAt = -1e9; p.beltAt = -1e9;
  run(w, 4);
  ok(p.potions === 1 && useCount(p, 'herb') === 9 && useCount(p, 'token') === 3, '(1.99) with only Wishbloom and tokens carried, the belt takes nothing');
}

// ---- found on enemies
{
  const w = hero(46, { use: [] }), p = field(w);
  const kill = (make) => { const e = w.spawnEnemy('grunt', { x: p.x + 2, z: p.z, level: 46 }); if (make) make(e); w.hitEnemy(e, e.hp * 1e6, {}); p.hp = p.stats.maxHp; };
  let got = 0;
  for (let i = 0; i < 600; i++) { const n0 = useCount(p, 'potion'); p.use = p.use.filter(() => false); kill(); if (w.events.some((e) => e.type === 'useGot' && e.n > 0)) got++; w.events.length = 0; w.loot.length = 0; p.bag.length = 0; }
  ok(near(got / 600, USE_DROP.foe, 0.02), `an ordinary enemy of your level carries a potion about ${USE_DROP.foe * 100}% of the time`, (got / 600).toFixed(3));
  got = 0;
  for (let i = 0; i < 400; i++) { p.use = []; kill((e) => w.makeElite(e, 1)); if (w.events.some((e) => e.type === 'useGot' && e.n > 0)) got++; w.events.length = 0; w.loot.length = 0; p.bag.length = 0; }
  ok(near(got / 400, USE_DROP.elite, 0.06), `an elite about ${USE_DROP.elite * 100}%`, (got / 400).toFixed(3));
  got = 0;
  for (let i = 0; i < 300; i++) { p.use = []; const e = w.spawnEnemy('grunt', { x: p.x + 2, z: p.z, level: 30 }); w.hitEnemy(e, e.hp * 1e6, {}); if (w.events.some((x) => x.type === 'useGot')) got++; w.events.length = 0; w.loot.length = 0; p.bag.length = 0; }
  ok(got === 0, `an enemy more than ${USE_DROP.near} levels under you carries none`);
  p.use = [];
  const boss = w.spawnEnemy('boss', { x: p.x + 3, z: p.z, level: 46 });
  w.hitEnemy(boss, boss.hp * 1e6, {}); w.events.length = 0;
  ok(useCount(p, 'potion') === USE_DROP.boss.potion && useCount(p, 'greater') === USE_DROP.boss.greater, 'a boss always has two, and a Greater one');
  // a full tab: left behind, and said
  p.use = stacks(48);
  const n = w.giveUse('potion', 2), ev = w.events.find((e) => e.type === 'useGot');
  ok(n === 0 && ev && ev.n === 0 && ev.lost === 2 && useCount(p, 'potion') === 960, 'a full Use tab: it is left behind, and the hero is told');
  // its own luck
  const a = hero(46, {}, 9), b = hero(46, {}, 9);
  field(a); field(b);
  const ea = a.spawnEnemy('grunt', { x: a.player.x + 2, z: a.player.z, level: 46 });
  b.spawnEnemy('grunt', { x: b.player.x + 2, z: b.player.z, level: 46 });
  a.useFromKill(ea);
  ok(a.rng() === b.rng(), 'a potion found moves no other roll');
  ok(USE_CHEST.gilded.potion === 1 && USE_CHEST.radiant.potion === 2 && USE_CHEST.radiant.greater === 1, 'a gilded chest holds one, a radiant chest two and a Greater one');
}

// ---- a provisioner in every town
{
  const sellers = TOWN_IDS.map((id) => Object.keys(NPCS).filter((k) => NPCS[k].provisioner && (NPCS[k].map || 'town') === id));
  ok(sellers.every((l) => l.length >= 1) && sellers[0].includes('odile') && sellers[0].includes('lark') && sellers.slice(1).every((l) => l.length === 1), "every town has a provisioner (Haven's is Sister Odile's stall, and Lark when she has gone)", sellers.map((l) => l.join('+')).join());
  ok(sellers.slice(1).every(([k]) => NPCS[k].role === 'Provisioner' && NPCS[k].greet.length > 80 && NPCS[k].idle), 'each with something to say');
  const w = hero(46, { use: [] }), p = w.player;
  run(w, 0.2);
  w.command({ type: 'useBuy', id: 'potion', n: 5 });
  let evs = run(w, 0.1);
  ok(useCount(p, 'potion') === 5 && p.gold === 5000 - 5 * potionPrice(46) && evs.some((e) => e.type === 'useBought' && e.n === 5 && e.gold === 5 * potionPrice(46)), 'five Health Potions bought in Haven, at the price for your level');
  p.gold = potionPrice(46) * 2 + 3;
  w.command({ type: 'useBuy', id: 'potion', n: 5 }); run(w, 0.1);
  ok(useCount(p, 'potion') === 7 && p.gold === 3, 'only as many as the gold buys');
  w.command({ type: 'useBuy', id: 'potion', n: 1 });
  ok(run(w, 0.1).some((e) => e.type === 'cantAfford') && useCount(p, 'potion') === 7, 'none on credit');
  w.command({ type: 'useBuy', id: 'greater', n: 1 }); run(w, 0.1);
  ok(useCount(p, 'greater') === 0, 'Greater ones are not sold: they are brewed');
  // brewing ((1.99) with Wishbloom; it was scrap)
  const scrap0 = p.scrap;
  w.command({ type: 'useBrew', n: 2 });
  ok(run(w, 0.1).some((e) => e.type === 'cantAfford' && e.herb) && useCount(p, 'greater') === 0 && useCount(p, 'potion') === 7, 'no Wishbloom, no brewing; nothing is lost');
  w.giveUse('herb', 3, true);
  w.command({ type: 'useBrew', n: 2 }); evs = run(w, 0.1);
  ok(useCount(p, 'greater') === 2 && useCount(p, 'potion') === 3 && useCount(p, 'herb') === 1 && p.scrap === scrap0 && evs.some((e) => e.type === 'useBrewed' && e.id === 'greater' && e.n === 2 && e.herb === 2), 'two Greater brewed: four Health Potions and two Wishbloom, and no scrap');
  w.giveUse('herb', 9, true);
  w.command({ type: 'useBrew', kind: 'greater', n: 5 }); run(w, 0.1);
  ok(useCount(p, 'greater') === 3 && useCount(p, 'potion') === 1 && useCount(p, 'herb') === 9, 'only as many as the potions make');
  w.command({ type: 'useBrew', kind: 'potion', n: 4 }); evs = run(w, 0.1);
  ok(useCount(p, 'potion') === 9 && useCount(p, 'herb') === 5 && evs.some((e) => e.type === 'useBrewed' && e.id === 'potion' && e.n === 8 && e.herb === 4), 'Health Potions brewed: two from each Wishbloom');
  w.command({ type: 'useBrew', kind: 'potion', n: 99 }); run(w, 0.1);
  ok(useCount(p, 'potion') === 19 && useCount(p, 'herb') === 0, 'only as many as the Wishbloom makes');
  w.command({ type: 'useBrew', kind: 'nonsense', n: 1 }); w.command({ type: 'useBrew', kind: 'potion', n: 1 });
  ok(run(w, 0.1).some((e) => e.type === 'cantAfford') && useCount(p, 'potion') === 19, 'nothing from nothing');
  // no room for what is brewed: the makings are put back
  p.use = [...stacks(46), { id: 'potion', n: 19 }, { id: 'herb', n: 3 }];
  w.command({ type: 'useBrew', kind: 'greater', n: 1 }); evs = run(w, 0.1);
  ok(useCount(p, 'potion') === 939 && useCount(p, 'greater') === 0 && useCount(p, 'herb') === 3 && evs.some((e) => e.type === 'useFull'), 'a full tab with no slot for the brew: nothing is taken');
  p.use = [...stacks(46), { id: 'potion', n: 2 }, { id: 'herb', n: 3 }];
  w.command({ type: 'useBrew', kind: 'greater', n: 1 }); run(w, 0.1);
  ok(useCount(p, 'potion') === 920 && useCount(p, 'greater') === 1 && useCount(p, 'herb') === 2, 'the slot the last two potions leave takes the brew');
  p.use = [...stacks(47), { id: 'herb', n: 1 }];
  w.command({ type: 'useBrew', kind: 'potion', n: 1 }); run(w, 0.1);
  ok(useCount(p, 'potion') === 942 && useCount(p, 'herb') === 0 && p.use.length === 48, 'and the slot the last Wishbloom leaves takes the potions it made');
  p.use = [...stacks(47), { id: 'herb', n: 5 }];
  w.command({ type: 'useBrew', kind: 'potion', n: 2 }); evs = run(w, 0.1);
  ok(useCount(p, 'potion') === 940 && useCount(p, 'herb') === 5 && evs.some((e) => e.type === 'useFull'), 'no room for potions (the Wishbloom still holds its slot): the Wishbloom is kept');
  p.use = [{ id: 'potion', n: 20 }, { id: 'potion', n: 20 }, { id: 'potion', n: 20 }, { id: 'greater', n: 1 }];
  // throwing a stack away
  w.command({ type: 'useDrop', index: 0 }); evs = run(w, 0.1);
  ok(p.use.length === 3 && useCount(p, 'potion') === 40 && evs.some((e) => e.type === 'useDropped' && e.n === 20), 'a stack thrown away frees its slot');
  // only in a town
  const f = hero(46, { use: [] }), q = field(f);
  f.command({ type: 'useBuy', id: 'potion', n: 5 }); f.command({ type: 'useBrew', n: 1 }); run(f, 0.1);
  ok(useCount(q, 'potion') === 0 && q.gold === 5000, 'nothing is sold out on the road');
  ok(['useBuy', 'useBrew', 'beltPref', 'useDrop', 'bagExpand'].every((c) => FRIEND_CMDS.has(c)), 'a friend in your world, and a hero on the server, can do all of it');
}

console.log(`use: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
