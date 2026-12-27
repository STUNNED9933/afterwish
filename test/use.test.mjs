// (1.94) The Use tab: potions carried, and a provisioner in every town (sim/consumables.js; World.giveUse, usePotion,
// potionSlot, useBuy, useBrew). (1.100) Potions are drunk straight from it: key 1 health, key 2 mana, fixed sizes sold
// and elixirs brewed; the belt is gone. The bags' size, tokens and the festival are in test/bags.test.mjs; mana itself
// in test/mana.test.mjs.
//   node test/use.test.mjs
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { MAPS, TOWN_IDS } from '../src/sim/maps.js';
import { NPCS } from '../src/sim/story.js';
import { realmHero } from '../src/sim/realmhero.js';
import { USE, USE_IDS, DRINK_IDS, HP_IDS, MP_IDS, HP_SIZES, MP_SIZES, BREW_IDS, BAG, USE_START, USE_WELCOME, USE_DROP, USE_CHEST, potionPrice, useSlots, useCount, useRoom, useAdd, useTake, cleanUse, sizeFor, slotKind, useRestores, migrateUse, useSays } from '../src/sim/consumables.js';
import { FRIEND_CMDS } from '../src/net/cmds.js';
import { rebirthSave } from '../src/sim/rebirth.js';
import { geared } from './balance.mjs';
CONFIG.NIGHTMARE_ON = true; CONFIG.ENLIGHTEN_ON = true; // (2.5.2) these checks are of Nightmare and Enlightenment themselves, kept behind their switches (off in play: test/goals.test.mjs, test/skilltree.test.mjs)
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };
const near = (a, b, tol) => Math.abs(a - b) <= tol;
const run = (w, secs = 1 / 60) => { const evs = []; for (let i = 0; i < Math.round(secs * 60); i++) { w.step(CONFIG.TICK); evs.push(...w.events); w.events.length = 0; } return evs; };
/** `n` slots of the Use tab, each a full stack of Health Potions. */
const stacks = (n, last = 100) => Array.from({ length: n }, (_, i) => ({ id: 'hp2', n: i === n - 1 ? last : 100 }));
const hero = (level = 46, extra = {}, seed = 7) => new World({ seed, mode: 'explore', cls: 'warrior', save: Object.assign(geared('warrior', level, 3), { milestones: [10, 20, 30, 40, 50, 60, 70, 80, 90, 100], gold: 5000, scrap: 400, bag199: true, mana100: true }, extra) });
/** Out on a road with nothing on it. */
const field = (w, map = 'frost', from = 'keep') => { w.loadMap(map, from); for (const e of w.enemies) e.dead = true; w.enemies.length = 0; w.camps.length = 0; const p = w.player; p.arriveT = 0; p.invuln = 0; run(w); return p; };

// ---- what there is
ok(HP_SIZES.join() === 'hp1,hp2,hp3,hp4,hp5,hp6,hp7,hp8' && MP_SIZES.join() === 'mp1,mp2,mp3,mp4,mp5,mp6,mp7,mp8' && BREW_IDS.join() === 'elixir,wishing' && USE_IDS.join() === 'hp1,hp2,hp3,hp4,hp5,hp6,hp7,hp8,mp1,mp2,mp3,mp4,mp5,mp6,mp7,mp8,elixir,wishing,quickglass,herb,appearanceVoucher,ember1,ember2,ember3,ember4,ember5,ember6,draught,token', 'eight sizes of Health Potion (2.51.1: they stopped at level 70), eight of Mana Potion, two elixirs, Wishbloom, the appearance voucher, the Ember Road\'s (2.38.0), the token, and the keep\'s Quick Glass (2.77.4)');
ok(HP_SIZES.every((id, i) => USE[id].hp > 0 && !USE[id].hpPct && (i === 0 || (USE[id].hp > USE[HP_SIZES[i - 1]].hp && USE[id].level > USE[HP_SIZES[i - 1]].level && USE[id].price > USE[HP_SIZES[i - 1]].price))) && MP_SIZES.every((id, i) => USE[id].mp > 0 && !USE[id].mpPct && USE[id].level === USE[HP_SIZES[i]].level), 'the sizes sold restore a fixed amount, each larger, dearer and sold from a higher level than the last (Ko Ko: "early game potions should restore fixed amount of health and mana")');
ok(USE.elixir.hpPct === 0.5 && USE.elixir.mpPct === 0.5 && USE.wishing.hpPct === 1 && USE.wishing.mpPct === 1 && USE.elixir.brew.herb === 1 && USE.wishing.brew.herb === 3 && USE.wishing.brew.level > USE.elixir.brew.level && !USE.elixir.price && !USE.wishing.price, 'the elixirs are brewed, not sold, and restore a share of both: half, and all ("late game crafted potions healing percentages (up to 100%)")');
ok(DRINK_IDS.length === 18 && HP_IDS.join() === 'hp1,hp2,hp3,hp4,hp5,hp6,hp7,hp8,elixir,wishing' && MP_IDS.join() === 'mp1,mp2,mp3,mp4,mp5,mp6,mp7,mp8,elixir,wishing' && !DRINK_IDS.includes('herb') && !DRINK_IDS.includes('token'), 'eighteen things to drink; an elixir counts as both; Wishbloom and the token are not drunk');
ok(USE_IDS.every((id) => USE[id].desc && USE[id].name && USE[id].color) && /450 health/.test(useSays('hp2')) && /220 mana/.test(useSays('mp2')) && /50% of your health and mana/.test(useSays('elixir')) && /all of your health and mana/.test(useSays('wishing')), 'each says what it restores');
ok(sizeFor('hp', 1) === 'hp1' && sizeFor('hp', 19) === 'hp1' && sizeFor('hp', 20) === 'hp2' && sizeFor('mp', 46) === 'mp3' && sizeFor('hp', 99) === 'hp4' && sizeFor('hp', 100) === 'hp5' && sizeFor('mp', 200) === 'mp8' && potionPrice('hp1') === 15 && potionPrice('mp4') === 190 && potionPrice('elixir') === 0, 'the size for a level is the largest sold at it; prices are by size, not by the hero\'s level');
{ // (2.51.1) a potion of a hero's own level gives back a fair part of them at every level: from 100 up it had shrunk to a tenth
  const part = (cls, spec, L) => { const w = new World({ seed: 1, mode: 'explore', cls, save: realmHero({ cls, spec, level: L }) }); return USE[sizeFor('hp', L)].hp / w.player.stats.maxHp; };
  const low = []; for (const L of [20, 45, 70, 99, 100, 115, 130, 149, 150, 174, 175, 200]) for (const [cls, spec] of [['warrior', 'samurai'], ['rogue', 'corsair'], ['mage', 'frostbinder']]) { const k = part(cls, spec, L); if (k < 0.2 || k > 0.55) low.push(`${spec} ${L}: ${(k * 100).toFixed(0)}%`); }
  ok(!low.length, 'the potion of a level gives back between a fifth and half of a hero of that level, at every level', low.join(', '));
}
ok(CONFIG.POTION_COOLDOWN === 8 && CONFIG.POTION_COOLDOWN_BOSS === 15 && CONFIG.MAX_POTIONS === 3, 'a potion key rests 8 seconds, 15 with a boss awake (1.104: was 30); where there is no bag (the Ring) a run still has three draughts');

// ---- the helpers
{
  const p = { use: [], usePlus: 0 };
  ok(useSlots(p) === BAG.base && useRoom(p, 'hp2') === BAG.base * 100 && useAdd(p, 'hp2', 125) === 125 && p.use.length === 2 && p.use[0].n === 100 && p.use[1].n === 25 && useCount(p, 'hp2') === 125, 'potions stack 100 to a slot, and spill into the next');
  p.use = [...stacks(46), { id: 'hp2', n: 5 }];
  ok(useAdd(p, 'mp2', 250) === 100 && p.use.length === 48 && useRoom(p, 'mp2') === 0 && useRoom(p, 'hp2') === 95, 'a full tab takes no more of a new kind, but the open stack still has room');
  ok(useTake(p, 'hp2', 6) === 6 && p.use.length === 47 && useCount(p, 'hp2') === 46 * 100 - 1, 'taking out empties the small stack first, so its slot comes free');
  ok(useTake(p, 'hp2', 99999) === 46 * 100 - 1 && useCount(p, 'hp2') === 0 && useAdd(p, 'nonsense', 3) === 0, 'never more than there is; an unknown kind is nothing');
  p.usePlus = 99999;
  ok(useSlots(p) === BAG.max, 'never more than the most a tab can have');
  ok(JSON.stringify(cleanUse([{ id: 'hp2', n: 500 }, { id: 'x', n: 2 }, { id: 'elixir', n: -1 }, null, { id: 'elixir', n: 3.9 }, { id: 'herb', n: 500 }], 48)) === '[{"id":"hp2","n":100},{"id":"elixir","n":3},{"id":"herb","n":99}]', 'a saved tab is made safe: known kinds, whole stacks, within their size');
  // which kind a key drinks
  const q = { use: [{ id: 'hp1', n: 3 }, { id: 'hp3', n: 1 }, { id: 'mp2', n: 4 }, { id: 'elixir', n: 2 }] };
  ok(slotKind(q, 'hp') === 'hp3' && slotKind(q, 'mp') === 'mp2', 'a key drinks the largest size carried');
  q.slot1 = 'hp1'; q.slot2 = 'elixir';
  ok(slotKind(q, 'hp') === 'hp1' && slotKind(q, 'mp') === 'elixir', 'or the kind the hero put on it');
  q.use = [{ id: 'elixir', n: 2 }]; q.slot1 = 'hp1'; q.slot2 = null;
  ok(slotKind(q, 'hp') === 'elixir' && slotKind(q, 'mp') === 'elixir', 'with none of that kind left, whatever would do: an elixir last');
  q.use = [{ id: 'herb', n: 9 }, { id: 'token', n: 2 }];
  ok(slotKind(q, 'hp') === null && slotKind(q, 'mp') === null, 'Wishbloom and tokens are never drunk');
  ok(JSON.stringify(useRestores('hp2', 4000, 800)) === '{"hp":450,"mp":0}' && JSON.stringify(useRestores('mp3', 4000, 800)) === '{"hp":0,"mp":420}' && JSON.stringify(useRestores('elixir', 4000, 800)) === '{"hp":2000,"mp":400}' && JSON.stringify(useRestores('wishing', 4000, 800)) === '{"hp":4000,"mp":800}', 'what each restores: a fixed amount, or a share of the hero\'s most');
  ok(JSON.stringify(migrateUse([{ id: 'potion', n: 13 }, { id: 'greater', n: 2 }, { id: 'herb', n: 4 }], 47)) === '[{"id":"hp3","n":13},{"id":"elixir","n":2},{"id":"herb","n":4}]', 'what was carried before: a Health Potion becomes the size for the hero\'s level, a Greater one a Wishbloom Elixir, one for one');
}

// ---- who starts with what
{
  const fresh = new World({ seed: 3, mode: 'explore', cls: 'mage' });
  ok(JSON.stringify(fresh.player.use) === '[{"id":"hp1","n":15},{"id":"mp1","n":10}]' && USE_START.hp1 === 15 && USE_START.mp1 === 10 && fresh.bagSize() === 48, 'a new hero carries fifteen Small Health Potions and ten Small Mana Potions');
  const old = new World({ seed: 3, mode: 'explore', cls: 'mage', save: { v: 2, level: 30 } });
  ok(useCount(old.player, 'hp1') === 15 && useCount(old.player, 'mp1') === 10 && !old.player.manaNew, 'so does a hero from before there was a Use tab');
  // a hero from before mana, with potions carried
  const was = new World({ seed: 3, mode: 'explore', cls: 'warrior', save: { v: 2, level: 47, bag199: true, use: [{ id: 'potion', n: 13 }, { id: 'greater', n: 1 }], beltPref: 'greater', beltGreater: 2 } }), wp = was.player;
  ok(useCount(wp, 'hp3') === 13 + USE_WELCOME.hp && useCount(wp, 'elixir') === 1 && useCount(wp, 'mp3') === USE_WELCOME.mp && USE_WELCOME.hp === 3 && USE_WELCOME.mp === 8 && wp.manaNew === true, 'a hero from before mana: its potions as the new kinds, the belt of three it always had, and eight Mana Potions to begin with');
  const told = run(was, 0.2).filter((e) => e.type === 'manaNew');
  ok(told.length === 1 && told[0].hpId === 'hp3' && told[0].mpId === 'mp3' && !wp.manaNew && !run(was, 1).some((e) => e.type === 'manaNew'), 'told once');
  const again0 = new World({ seed: 3, mode: 'explore', cls: 'warrior', save: was.toSave() });
  ok(useCount(again0.player, 'hp3') === 16 && useCount(again0.player, 'mp3') === 8 && !again0.player.manaNew, 'and given once');
  const none = new World({ seed: 3, mode: 'explore', cls: 'mage', save: { v: 2, level: 30, use: [], mana100: true } });
  ok(none.player.use.length === 0, 'a hero who has drunk them all has none (the list is the hero\'s)');
  const w = hero(46, { use: [{ id: 'hp3', n: 7 }, { id: 'elixir', n: 2 }], usePlus: 8, bagPlus: 16, slot1: 'elixir', slot2: 'elixir' });
  const again = new World({ seed: 7, mode: 'explore', cls: 'warrior', save: w.toSave() });
  ok(JSON.stringify(again.player.use) === JSON.stringify(w.player.use) && useSlots(again.player) === 56 && again.bagSize() === 64 && again.player.slot1 === 'elixir' && again.player.slot2 === 'elixir', 'saved and loaded: what is carried, the slots, the bag, the kinds on the keys');
  const next = rebirthSave(Object.assign(w.toSave(), { level: 100 }), () => null);
  ok(next.usePlus === 8 && next.bagPlus === 16 && next.bag199 === true && next.mana100 === true && next.slot1 === 'elixir' && JSON.stringify(next.use) === JSON.stringify(w.player.use), 'a rebirth keeps the Use tab, what tokens added and the keys\' kinds');
  const junk = new World({ seed: 7, mode: 'explore', cls: 'warrior', save: { v: 2, level: 46, mana100: true, slot1: 'mp2', slot2: 'hp2', use: [] } });
  ok(junk.player.slot1 === null && junk.player.slot2 === null, 'a kind that does not belong on a key is not kept on it');
}

// ---- drinking: straight from the Use tab
{
  const w = hero(46, { use: [{ id: 'hp3', n: 4 }, { id: 'mp3', n: 4 }] }), p = field(w);
  ok(p.potionCd === 0 && p.manaCd === 0, 'both keys ready');
  w.command({ type: 'potion' }); w.command({ type: 'manaPotion' }); run(w, 0.1);
  ok(useCount(p, 'hp3') === 4 && useCount(p, 'mp3') === 4, 'at full health and mana nothing is drunk');
  p.hp = p.stats.maxHp * 0.3;
  w.command({ type: 'potion' }); let evs = run(w, 0.1);
  const ev = evs.find((e) => e.type === 'potion');
  ok(useCount(p, 'hp3') === 3 && near(p.hp, p.stats.maxHp * 0.3 + USE.hp3.hp, 12) && ev && ev.kind === 'hp' && ev.id === 'hp3' && ev.left === 3 && near(p.potionCd, CONFIG.POTION_COOLDOWN, 0.2), 'key 1: a Large Health Potion from the bag restores 1,000 health, and the key rests 8 seconds');
  p.hp = p.stats.maxHp * 0.3;
  w.command({ type: 'potion' }); run(w, 0.1);
  ok(useCount(p, 'hp3') === 3, 'not again until it has rested');
  p.mp = 10;
  w.command({ type: 'manaPotion' }); evs = run(w, 0.1);
  const em = evs.find((e) => e.type === 'potion');
  ok(useCount(p, 'mp3') === 3 && near(p.mp, 10 + USE.mp3.mp, 8) && em && em.kind === 'mp' && em.mp >= USE.mp3.mp - 1 && near(p.manaCd, CONFIG.POTION_COOLDOWN, 0.2) && p.potionCd > 0, 'key 2: a Large Mana Potion restores 420 mana, on a cooldown of its own');
  // no limit of three: a fourth, a fifth
  for (let i = 0; i < 3; i++) { p.potionCd = 0; p.hp = 1; w.command({ type: 'potion' }); run(w, 0.05); }
  ok(useCount(p, 'hp3') === 0, 'four drunk in one fight: there is no belt of three any more');
  p.potionCd = 0; p.hp = 1;
  w.command({ type: 'potion' });
  ok(run(w, 0.1).some((e) => e.type === 'noPotion' && e.kind === 'hp') && p.potionCd === 0, 'none left: the key says so, and does not rest');
  // an elixir restores both, from either key
  p.use = [{ id: 'elixir', n: 2 }]; p.hp = 1; p.mp = 0; p.potionCd = 0; p.manaCd = 0;
  w.command({ type: 'manaPotion' }); run(w, 0.1);
  ok(useCount(p, 'elixir') === 1 && near(p.hp / p.stats.maxHp, 0.5, 0.02) && near(p.mp / p.stats.maxMp, 0.5, 0.02) && p.manaCd > 0 && p.potionCd === 0, 'an elixir from key 2: half of health and of mana, and only that key rests');
  // a boss awake: the long rest
  p.use = [{ id: 'hp3', n: 9 }, { id: 'mp3', n: 9 }]; p.potionCd = 0; p.manaCd = 0; p.hp = 1; p.mp = 0;
  const boss = w.spawnEnemy('boss', { x: p.x + 30, z: p.z, level: 46 });
  boss.aggro = true; boss.state = 'recover'; boss.t = 1e9; boss.atkCd = 1e9;
  w.command({ type: 'potion' }); w.command({ type: 'manaPotion' }); run(w, 0.1);
  ok(w.bossAwake() && near(p.potionCd, CONFIG.POTION_COOLDOWN_BOSS, 0.2) && near(p.manaCd, CONFIG.POTION_COOLDOWN_BOSS, 0.2) && useCount(p, 'hp3') === 8, 'with a boss awake a potion is drunk as before, but each key rests 30 seconds');
  boss.dead = true; w.enemies.length = 0;
  // putting a kind on a key
  p.use = [{ id: 'hp1', n: 5 }, { id: 'hp3', n: 5 }, { id: 'mp3', n: 5 }, { id: 'elixir', n: 5 }];
  w.command({ type: 'potionSlot', id: 'hp1', slot: 1 }); evs = run(w, 0.1);
  ok(p.slot1 === 'hp1' && slotKind(p, 'hp') === 'hp1' && evs.some((e) => e.type === 'potionSlot' && e.slot === 1 && e.id === 'hp1'), 'a kind put on key 1');
  w.command({ type: 'potionSlot', id: 'elixir', slot: 2 }); run(w, 0.1);
  ok(p.slot2 === 'elixir' && slotKind(p, 'mp') === 'elixir', 'an elixir put on key 2');
  w.command({ type: 'potionSlot', id: 'mp3', slot: 1 }); w.command({ type: 'potionSlot', id: 'herb', slot: 2 }); w.command({ type: 'potionSlot', id: 'nonsense', slot: 1 }); run(w, 0.1);
  ok(p.slot1 === 'hp1' && p.slot2 === 'elixir', 'a Mana Potion does not go on the health key, nor Wishbloom on any');
  // a trial has its own rules
  const t = hero(46, { use: [{ id: 'hp3', n: 9 }] }), q = field(t);
  t.trial = { on: true }; q.hp = 1; q.mp = 0; q.potions = 3;
  t.command({ type: 'potion' }); t.command({ type: 'manaPotion' }); run(t, 0.1);
  ok(t.draughtMode() && q.potions === 2 && useCount(q, 'hp3') === 9 && near(q.hp / q.stats.maxHp, CONFIG.POTION_HEAL, 0.03) && near(q.mp / q.stats.maxMp, 0.35, 0.03), 'in a trial: one of the three draughts (35% of health, and of mana), and nothing from the bag');
}

// ---- found on enemies
{
  const w = hero(46, { use: [] }), p = field(w);
  const kill = (make, level = 46) => { const e = w.spawnEnemy('grunt', { x: p.x + 2, z: p.z, level }); if (make) make(e); w.hitEnemy(e, e.hp * 1e6, {}); p.hp = p.stats.maxHp; };
  let got = 0, hp = 0, mp = 0;
  for (let i = 0; i < 800; i++) { p.use = []; kill(); const g = w.events.filter((e) => e.type === 'useGot' && e.n > 0); if (g.length) { got++; if (g[0].id === 'hp3') hp++; else if (g[0].id === 'mp3') mp++; } w.events.length = 0; w.loot.length = 0; p.bag.length = 0; }
  ok(near(got / 800, USE_DROP.foe, 0.025) && hp > 5 && mp > 5 && hp + mp === got, `an ordinary enemy of your level carries a potion about ${USE_DROP.foe * 100}% of the time: a Health or a Mana Potion, in the size for its level`, `${(got / 800).toFixed(3)} hp ${hp} mp ${mp}`);
  got = 0;
  for (let i = 0; i < 400; i++) { p.use = []; kill((e) => w.makeElite(e, 1)); if (w.events.some((e) => e.type === 'useGot' && e.n > 0)) got++; w.events.length = 0; w.loot.length = 0; p.bag.length = 0; }
  ok(near(got / 400, USE_DROP.elite, 0.07), `an elite about ${USE_DROP.elite * 100}%`, (got / 400).toFixed(3));
  got = 0;
  for (let i = 0; i < 300; i++) { p.use = []; kill(null, 30); if (w.events.some((x) => x.type === 'useGot')) got++; w.events.length = 0; w.loot.length = 0; p.bag.length = 0; }
  ok(got === 0, `an enemy more than ${USE_DROP.near} levels under you carries none`);
  p.use = [];
  const boss = w.spawnEnemy('boss', { x: p.x + 3, z: p.z, level: 46 });
  w.hitEnemy(boss, boss.hp * 1e6, {}); w.events.length = 0;
  ok(useCount(p, 'hp3') === USE_DROP.boss.hp && useCount(p, 'mp3') === USE_DROP.boss.mp && useCount(p, 'elixir') === USE_DROP.boss.elixir, 'a boss always has two of each, and a Wishbloom Elixir');
  p.use = [];
  kill(null, 12);
  const low = w.spawnEnemy('boss', { x: p.x + 3, z: p.z, level: 12 });
  w.hitEnemy(low, low.hp * 1e6, {}); w.events.length = 0;
  ok(useCount(p, 'hp1') === 2 && useCount(p, 'mp1') === 2, 'in the size for the enemy\'s level, not the hero\'s');
  // a full tab: left behind, and said
  p.use = stacks(48);
  const n = w.giveUse('hp2', 2), ev = w.events.find((e) => e.type === 'useGot');
  ok(n === 0 && ev && ev.n === 0 && ev.lost === 2 && useCount(p, 'hp2') === 4800, 'a full Use tab: it is left behind, and the hero is told');
  // its own luck
  const a = hero(46, {}, 9), b = hero(46, {}, 9);
  field(a); field(b);
  const ea = a.spawnEnemy('grunt', { x: a.player.x + 2, z: a.player.z, level: 46 });
  b.spawnEnemy('grunt', { x: b.player.x + 2, z: b.player.z, level: 46 });
  a.useFromKill(ea);
  ok(a.rng() === b.rng(), 'a potion found moves no other roll');
  ok(USE_CHEST.gilded.hp === 1 && USE_CHEST.gilded.mp === 1 && USE_CHEST.radiant.hp === 2 && USE_CHEST.radiant.elixir === 1, 'a gilded chest holds one of each, a radiant chest two and an elixir');
}

// ---- a provisioner in every town
{
  const sellers = TOWN_IDS.map((id) => Object.keys(NPCS).filter((k) => NPCS[k].provisioner && (NPCS[k].map || 'town') === id));
  { const { QUESTS: QQ } = await import('../src/sim/story.js'); const shopQ = Object.values(QQ).filter((q) => q.giver && NPCS[q.giver] && (NPCS[q.giver].provisioner || NPCS[q.giver].bookseller)); ok(!shopQ.length, '(2.5.2) a shop is only a shop: no provisioner or bookseller gives a quest', shopQ.map((q) => q.name).join()); }
  ok(sellers.every((l) => l.length === 1) && sellers[0][0] === 'merrow', "every town has one provisioner (2.5.2: Haven's is Merrow's potion shop, Odile's stall no more), and none of them gives quests", sellers.map((l) => l.join('+')).join());
  ok(sellers.slice(1).every(([k]) => NPCS[k].role === 'Potion Shop' /* (2.60.0) as Haven's says; it was 'Provisioner' */ && NPCS[k].greet.length > 80 && NPCS[k].idle), 'each with something to say');
  const w = hero(46, { use: [] }), p = w.player;
  run(w, 0.2);
  w.command({ type: 'useBuy', id: 'hp3', n: 5 });
  let evs = run(w, 0.1);
  ok(useCount(p, 'hp3') === 5 && p.gold === 5000 - 5 * 110 && evs.some((e) => e.type === 'useBought' && e.n === 5 && e.gold === 550), 'five Large Health Potions bought in Haven, at their price');
  w.command({ type: 'useBuy', id: 'mp1', n: 10 }); run(w, 0.1);
  ok(useCount(p, 'mp1') === 10 && p.gold === 5000 - 550 - 120, 'a smaller size is still sold');
  w.command({ type: 'useBuy', id: 'hp4', n: 1 });
  ok(run(w, 0.1).some((e) => e.type === 'cantAfford' && e.level === 70) && useCount(p, 'hp4') === 0, 'a size above your level is not');
  p.gold = 110 * 2 + 3;
  w.command({ type: 'useBuy', id: 'hp3', n: 5 }); run(w, 0.1);
  ok(useCount(p, 'hp3') === 7 && p.gold === 3, 'only as many as the gold buys');
  w.command({ type: 'useBuy', id: 'hp3', n: 1 });
  ok(run(w, 0.1).some((e) => e.type === 'cantAfford') && useCount(p, 'hp3') === 7, 'none on credit');
  p.gold = 99999;
  w.command({ type: 'useBuy', id: 'elixir', n: 1 }); w.command({ type: 'useBuy', id: 'herb', n: 1 }); w.command({ type: 'useBuy', id: 'token', n: 1 }); run(w, 0.1);
  ok(useCount(p, 'elixir') === 0 && useCount(p, 'herb') === 0 && useCount(p, 'token') === 0 && p.gold === 99999, 'elixirs, Wishbloom and tokens are not sold for gold');
  // brewing: an elixir from Wishbloom
  w.command({ type: 'useBrew', kind: 'elixir', n: 2 });
  ok(run(w, 0.1).some((e) => e.type === 'cantAfford' && e.herb) && useCount(p, 'elixir') === 0, 'no Wishbloom, no brewing');
  w.giveUse('herb', 7, true);
  w.command({ type: 'useBrew', kind: 'elixir', n: 2 }); evs = run(w, 0.1);
  ok(useCount(p, 'elixir') === 2 && useCount(p, 'herb') === 5 && evs.some((e) => e.type === 'useBrewed' && e.id === 'elixir' && e.n === 2 && e.herb === 2), 'two Wishbloom Elixirs brewed from two Wishbloom');
  w.command({ type: 'useBrew', kind: 'wishing', n: 1 });
  ok(run(w, 0.1).some((e) => e.type === 'cantAfford' && e.level === 80) && useCount(p, 'wishing') === 0 && useCount(p, 'herb') === 5, 'the Wishing Elixir is for level 80');
  p.level = 80; w.recalcStats();
  w.command({ type: 'useBrew', kind: 'wishing', n: 5 }); evs = run(w, 0.1);
  ok(useCount(p, 'wishing') === 1 && useCount(p, 'herb') === 2 && evs.some((e) => e.type === 'useBrewed' && e.id === 'wishing' && e.n === 1 && e.herb === 3), 'at 80: one from three Wishbloom, and only as many as the Wishbloom makes');
  w.command({ type: 'useBrew', kind: 'hp3', n: 1 }); w.command({ type: 'useBrew', kind: 'nonsense', n: 1 }); run(w, 0.1);
  ok(useCount(p, 'herb') === 2, 'nothing else is brewed');
  // no room for what is brewed: the Wishbloom is kept
  p.use = [...stacks(48), { id: 'herb', n: 5 }]; // (2.66.0) Wishbloom takes no slot of the Use tab
  w.command({ type: 'useBrew', kind: 'elixir', n: 2 }); evs = run(w, 0.1);
  ok(useCount(p, 'elixir') === 0 && useCount(p, 'herb') === 5 && evs.some((e) => e.type === 'useFull'), 'a full tab with no slot for the brew: nothing is taken');
  p.use = [...stacks(47), { id: 'herb', n: 1 }];
  w.command({ type: 'useBrew', kind: 'elixir', n: 1 }); run(w, 0.1);
  ok(useCount(p, 'elixir') === 1 && useCount(p, 'herb') === 0 && p.use.length === 48, 'the slot the last Wishbloom leaves takes the brew');
  // throwing a stack away
  p.use = [{ id: 'hp3', n: 20 }, { id: 'hp3', n: 20 }, { id: 'elixir', n: 1 }];
  w.command({ type: 'useDrop', index: 0 }); evs = run(w, 0.1);
  ok(p.use.length === 2 && useCount(p, 'hp3') === 20 && evs.some((e) => e.type === 'useDropped' && e.n === 20), 'a stack thrown away frees its slot');
  // only in a town
  const f = hero(46, { use: [] }), q = field(f);
  f.command({ type: 'useBuy', id: 'hp3', n: 5 }); f.command({ type: 'useBrew', kind: 'elixir', n: 1 }); run(f, 0.1);
  ok(useCount(q, 'hp3') === 0 && q.gold === 5000, 'nothing is sold out on the road');
  ok(['useBuy', 'useBrew', 'potionSlot', 'manaPotion', 'useDrop', 'bagExpand'].every((c) => FRIEND_CMDS.has(c)), 'a friend in your world, and a hero on the server, can do all of it');
}

console.log(`use: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
