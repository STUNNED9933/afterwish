// (1.99) The bags as MapleStory has them (sim/consumables.js BAG; World.bagExpand, eventGoods; sim/festival.js FEST_BAR,
// the shop's limits; sim/milestones.js the job tokens). Ko Ko, 13 December 2026: "48 default slots in both gears and
// use tab, up to 256 ... Bag expand tokens to be rarely, mostly from limited time events ... each class will always
// start with 48 ... the limited events should have a limit to how many tokens they can buy ... The event currency can
// be earned by filling resource bars (via killing mobs in level range and bosses, with more from daily bosses) up to a
// cap every day".
//   node test/bags.test.mjs
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { USE, BAG, BAG_PLUS_MAX, EVENT_GOODS, OLD_TOKEN, useSlots, useCount, useAdd, useTaken } from '../src/sim/consumables.js';
import { FESTIVAL, FEST_BAR, FEST_DAILY, FEST_SHOP, FEST_SHOP_BY_ID, festInRange, festLeft, cleanFestival, festivalAt, festivalOn, stallOpen, NIGHTS } from '../src/sim/festival.js';
import { MILESTONES, MILESTONE_AT, milestonesOwed, milestoneSays } from '../src/sim/milestones.js';
import { sandFor } from '../src/sim/items.js';
import { rebirthSave } from '../src/sim/rebirth.js';
import { FRIEND_CMDS } from '../src/net/cmds.js';
import { geared } from './balance.mjs';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };
const run = (w, secs = 1 / 60) => { const evs = []; for (let i = 0; i < Math.round(secs * 60); i++) { w.step(CONFIG.TICK); evs.push(...w.events); w.events.length = 0; } return evs; };
const ALL = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
const hero = (level = 46, extra = {}, cls = 'warrior', seed = 7) => new World({ seed, mode: 'explore', cls, save: Object.assign(geared(cls, level, 3), { milestones: ALL.filter((l) => l <= level), gold: 5000, bag199: true, mana100: true, use: [] }, extra) });
const field = (w, map = 'frost', from = 'keep') => { w.loadMap(map, from); for (const e of w.enemies) e.dead = true; w.enemies.length = 0; w.camps.length = 0; const p = w.player; p.arriveT = 0; p.invuln = 0; run(w); return p; };

// ---- the size of the bags
ok(BAG.base === 48 && BAG.max === 256 && BAG.per === 8 && BAG.cost.gear === 1 && BAG.cost.use === 1 && CONFIG.BAG_SIZE === 48 && BAG_PLUS_MAX === 208, 'both tabs: 48 to start, 256 at most, 8 at a time; one token in either tab');
ok(BAG_PLUS_MAX / BAG.per * BAG.cost.gear === 26 && BAG_PLUS_MAX / BAG.per * BAG.cost.use === 26, '26 tokens fill either tab');
for (const cls of ['warrior', 'archer', 'rogue', 'mage']) {
  const w = new World({ seed: 3, mode: 'explore', cls });
  ok(w.bagSize() === 48 && useSlots(w.player) === 48 && useCount(w.player, 'token') === 0, `${cls}: a new hero starts with 48 slots in each tab and no tokens`);
}

// ---- spending tokens
{
  const w = hero(46, { use: [{ id: 'token', n: 3 }] }), p = w.player;
  run(w, 0.1);
  w.command({ type: 'bagExpand', tab: 'gear' });
  let evs = run(w, 0.1);
  ok(w.bagSize() === 56 && p.bagPlus === 8 && useCount(p, 'token') === 2 && evs.some((e) => e.type === 'bagExpanded' && e.tab === 'gear' && e.size === 56 && e.cost === 1 && e.left === 2 && e.max === 256), 'one token: eight more gear slots');
  w.command({ type: 'bagExpand', tab: 'use' }); evs = run(w, 0.1);
  ok(useSlots(p) === 56 && p.usePlus === 8 && useCount(p, 'token') === 1 && evs.some((e) => e.type === 'bagExpanded' && e.tab === 'use' && e.size === 56 && e.cost === 1), 'one token: eight more Use slots' /* (2.66.0) it was two: Ko Ko asked for the same price in every tab */);
  w.command({ type: 'bagExpand', tab: 'use' }); run(w, 0.1);
  ok(useSlots(p) === 64 && useCount(p, 'token') === 0 && p.use.length === 0, 'the last one spent');
  w.command({ type: 'bagExpand', tab: 'gear' });
  ok(run(w, 0.1).some((e) => e.type === 'cantAfford' && e.id === 'token' && e.need === 1 && e.have === 0) && w.bagSize() === 56, 'no token, no slots');
  w.command({ type: 'bagExpand', tab: 'use' });
  ok(run(w, 0.1).some((e) => e.type === 'cantAfford' && e.need === 1 && e.have === 0) && useSlots(p) === 64, 'nor in the Use tab');
  p.use = [{ id: 'token', n: 1 }];
  w.command({ type: 'bagExpand', tab: 'nonsense' }); w.command({ type: 'bagExpand' }); run(w, 0.1);
  ok(useCount(p, 'token') === 1, 'an unknown tab is nothing');
  // to the top, and no further
  p.use = [{ id: 'token', n: 99 }];
  for (let i = 0; i < 40; i++) { w.command({ type: 'bagExpand', tab: 'gear' }); run(w, 0.02); }
  ok(w.bagSize() === 256 && useCount(p, 'token') === 99 - 25, '25 more tokens take the gear tab to 256');
  w.command({ type: 'bagExpand', tab: 'gear' });
  ok(run(w, 0.1).some((e) => e.type === 'bagMaxed' && e.tab === 'gear') && w.bagSize() === 256 && useCount(p, 'token') === 74, 'at 256 a token is not taken');
  // the gear a bigger bag holds is kept through a save
  for (let i = 0; i < 100; i++) p.bag.push({ ...p.equipped.weapon, id: 'x' + i });
  const again = new World({ seed: 7, mode: 'explore', cls: 'warrior', save: w.toSave() });
  ok(again.bagSize() === 256 && useSlots(again.player) === 64 && again.player.bag.length === 100 && useCount(again.player, 'token') === 74, 'saved and loaded: the slots, and every piece in them (before 1.99 a load kept only the first 24)');
  const next = rebirthSave(Object.assign(w.toSave(), { level: 100 }), () => null);
  const reborn = new World({ seed: 7, mode: 'explore', cls: 'warrior', save: next });
  ok(reborn.bagSize() >= 256 && useSlots(reborn.player) === 64 && useCount(reborn.player, 'token') === 74 && !reborn.player.tokenBack, 'a rebirth keeps the slots and the tokens, and gives none back twice');
  {
    // (2.66.0) two tokens were paid for each eight Use slots: a save from then is given one back for each, once
    const old = Object.assign(w.toSave(), { usePlus: 24, use: [{ id: 'token', n: 2 }, { id: 'hp3', n: 7 }] }); delete old.bagOne;
    const r1 = new World({ seed: 7, mode: 'explore', cls: 'warrior', save: old }), e1 = run(r1, 0.2);
    ok(useCount(r1.player, 'token') === 5 && useSlots(r1.player) === 72 && useCount(r1.player, 'hp3') === 7 && e1.some((e) => e.type === 'bagRefund' && e.n === 3), 'the second token of each pair comes back, and it is said');
    const r2 = new World({ seed: 7, mode: 'explore', cls: 'warrior', save: r1.toSave() });
    ok(useCount(r2.player, 'token') === 5 && !run(r2, 0.2).some((e) => e.type === 'bagRefund'), 'once');
    // tokens and Wishbloom stand in the Etc tab and take no slot of the Use tab
    const q = r2.player; q.use = Array.from({ length: 72 }, () => ({ id: 'hp3', n: 100 }));
    ok(useTaken(q) === 72 && useAdd(q, 'token', 3) === 3 && useAdd(q, 'herb', 150) === 150 && useAdd(q, 'hp3', 1) === 0 && useTaken(q) === 72, 'a full Use tab still takes tokens and Wishbloom');
    const r3 = new World({ seed: 7, mode: 'explore', cls: 'warrior', save: r2.toSave() });
    ok(useCount(r3.player, 'token') === 3 && useCount(r3.player, 'herb') === 150 && useCount(r3.player, 'hp3') === 7200, 'and all of it is there after a save');
  }
  ok(FRIEND_CMDS.has('bagExpand'), 'a friend in your world, and a hero on the server, can spend a token');
  const t = hero(46, { use: [{ id: 'token', n: 5 }] });
  t.trial = { on: true };
  t.command({ type: 'bagExpand', tab: 'gear' }); run(t, 0.1);
  ok(t.bagSize() === 48, 'not in a trial');
}
// ---- a class's bags are its own
{
  const a = hero(46, { use: [{ id: 'token', n: 3 }] }, 'warrior'), b = new World({ seed: 3, mode: 'explore', cls: 'mage' });
  a.command({ type: 'bagExpand', tab: 'gear' }); run(a, 0.1);
  ok(a.bagSize() === 56 && b.bagSize() === 48 && useSlots(b.player) === 48 && useCount(b.player, 'token') === 0, 'a warrior with 56 slots: the mage of the same account still starts at 48 (each class has its own save)');
}

// ---- a hero from before 1.99
{
  // Bag Tokens gave 4 gear slots each (to +24), Use Tokens 2 Use slots each (4 to 12)
  const w = new World({ seed: 7, mode: 'explore', cls: 'warrior', save: { v: 2, level: 65, bagPlus: 12, usePlus: 6, milestones: [10, 20, 30, 40, 50, 60], use: [{ id: 'potion', n: 5 }], festival: { owned: ['bagtoken', 'usetoken', 'title'], day: 3 } } }), p = w.player;
  ok(OLD_TOKEN.bag === 4 && OLD_TOKEN.use === 2 && w.bagSize() === 48 && useSlots(p) === 48 && p.bagPlus === 0 && p.usePlus === 0, 'both tabs are 48 (more than the 36 gear and 10 Use slots it had), with nothing spent');
  ok(useCount(p, 'token') === 3 + 3 + 2 && p.tokenBack === 8, 'its three Bag Tokens and three Use Tokens come back as six tokens, and two more for the Second and Third Job it has taken');
  ok(p.festival.owned.join() === 'title' && !FEST_SHOP_BY_ID.bagtoken && !FEST_SHOP_BY_ID.usetoken, 'the stall no longer has the old tokens (they were given back above); a keepsake bought stays bought');
  const evs = run(w, 0.2).filter((e) => e.type === 'tokenBack');
  ok(evs.length === 1 && evs[0].n === 8 && !p.tokenBack && !run(w, 1).some((e) => e.type === 'tokenBack'), 'said once');
  const again = new World({ seed: 7, mode: 'explore', cls: 'warrior', save: w.toSave() });
  ok(useCount(again.player, 'token') === 8 && !again.player.tokenBack, 'and given once');
  // a hero with no milestone list yet: the job tokens come with its back pay, once
  const o = new World({ seed: 7, mode: 'explore', cls: 'warrior', save: { v: 2, level: 100 } });
  ok(useCount(o.player, 'token') === 0 && o.player.milestones === null, 'a hero from before milestones: none at the door');
  const back = run(o, 1).filter((e) => e.type === 'milestoneBack');
  ok(back.length === 1 && back[0].token === 3 && useCount(o.player, 'token') === 3 && milestonesOwed(100).token === 3 && milestonesOwed(59).token === 1, 'three with its back pay, for the Second, Third and Fourth Job');
  const o2 = new World({ seed: 7, mode: 'explore', cls: 'warrior', save: o.toSave() });
  ok(useCount(o2.player, 'token') === 3 && !run(o2, 1).some((e) => e.type === 'milestoneBack' || e.type === 'tokenBack'), 'once');
}

// ---- a token with each of the Second, Third and Fourth Job
{
  ok(MILESTONES.filter((M) => M.token).map((M) => M.level).join() === '30,60,100' && MILESTONES.every((M) => !M.token || M.job) && /a Bag Expansion Token/.test(milestoneSays(MILESTONE_AT[30])) && !/Token/.test(milestoneSays(MILESTONE_AT[40])), 'the milestones at 30, 60 and 100 give one each, and say so');
  const w = hero(29, {}), p = w.player;
  run(w, 0.2);
  w.gainExp(1e7);
  const evs = run(w, 0.3).filter((e) => e.type === 'milestone');
  ok(p.level >= 30 && evs.some((e) => e.level === 30 && e.token === 1) && evs.filter((e) => e.token).length === useCount(p, 'token') && useCount(p, 'token') >= 1, 'reaching level 30 puts one in the Use tab');
}

// ---- a world event: Wishbloom and Recasting Sand, and no token
{
  ok(EVENT_GOODS.herb === 4 && EVENT_GOODS.sand === 3, 'a world event: four Wishbloom, and Sand as a boss gives');
  const w = hero(46), p = field(w), sand0 = p.misc.sand || 0;
  w.eventGoods(1);
  const ev = w.events.find((e) => e.type === 'eventGoods');
  ok(useCount(p, 'herb') === 4 && (p.misc.sand || 0) === sand0 + 3 * sandFor(46, 1) && ev && ev.herb === 4 && ev.sand === 3 * sandFor(46, 1) && useCount(p, 'token') === 0, 'seen through in full: four Wishbloom and the Sand, and never a token');
  w.events.length = 0;
  w.eventGoods(0.25);
  ok(useCount(p, 'herb') === 5 && w.events.find((e) => e.type === 'eventGoods').sand >= 1, 'a small part in it: one Wishbloom, and at least one Sand');
  const a = hero(46, {}, 'warrior', 9), b = hero(46, {}, 'warrior', 9);
  field(a); field(b);
  a.eventGoods(1);
  ok(a.rng() === b.rng(), 'it moves no roll');
  ok(typeof w.tokenFromEvent === 'undefined' && typeof w.tokenGive === 'undefined', 'the old way of giving tokens is gone');
}

// ---- the festival's bar
{
  ok(FEST_BAR.need === 100 && FEST_BAR.pay === 10 && FEST_BAR.cap === 100 && FEST_BAR.range === 20 && FEST_BAR.daily > FEST_BAR.boss && FEST_BAR.boss > FEST_BAR.storied && FEST_BAR.storied > FEST_BAR.elite && FEST_BAR.elite > FEST_BAR.kill, 'the bar: 100 to fill, 10 lanterns a fill, 100 lanterns a day; a boss more than a Storied enemy, more than an elite, more than an enemy; a boss for the first time that day most of all');
  ok(festInRange(26, 46) && festInRange(66, 46) && !festInRange(25, 46) && !festInRange(67, 46), 'an enemy counts within 20 levels of the hero, above or below (as in MapleStory)');
  const w = hero(46), p = field(w), f = p.festival;
  w.festForce = true;
  const kill = (level, make) => { const e = w.spawnEnemy('grunt', { x: p.x + 2, z: p.z, level }); if (make) make(e); w.hitEnemy(e, e.hp * 1e6, {}); p.hp = p.stats.maxHp; w.loot.length = 0; p.bag.length = 0; return e; };
  // lanterns from the bar alone (the day's small jobs pay too: "Beat 60 enemies", "Beat a boss")
  const lant = () => (p.misc.lantern || 0) - FEST_DAILY.filter((d) => f.paid.includes(d.id)).reduce((n, d) => n + d.pay, 0);
  kill(46); run(w, 0.05);
  ok(f.bar === 1 && lant() === 0, 'an enemy of your level: one point, and no lantern by chance any more');
  for (let i = 0; i < 40; i++) kill(20);
  run(w, 0.05);
  ok(f.bar === 1, 'forty enemies 26 levels under you: nothing');
  kill(46, (e) => w.makeElite(e, 1)); run(w, 0.05);
  ok(f.bar === 1 + FEST_BAR.elite, 'an elite: five');
  kill(46, (e) => { e.rare = 'Someone Storied'; }); run(w, 0.05);
  ok(f.bar === 1 + FEST_BAR.elite + FEST_BAR.storied, 'a Storied enemy: ten');
  w.events.length = 0;
  for (let i = 0; i < 84; i++) kill(46);
  const evs = run(w, 0.05).filter((e) => e.type === 'festBar');
  ok(f.bar === 0 && f.barPaid === 10 && lant() === 10 && evs.length === 1 && evs[0].paid === 10 && evs[0].today === 10 && evs[0].cap === 100, 'the hundredth point: the bar empties and pays 10 lanterns, said once');
  // bosses: the first time each day, a whole bar; again, a quarter
  const boss = (type) => { const e = w.spawnEnemy(type, { x: p.x + 3, z: p.z, level: 46 }); w.hitEnemy(e, e.hp * 1e6, {}); p.hp = p.stats.maxHp; w.loot.length = 0; p.bag.length = 0; run(w, 0.05); };
  boss('boss');
  ok(f.barPaid === 20 && f.bar === 0 && f.bossDay.join() === 'boss', 'the Warden, for the first time today: a whole bar');
  boss('boss');
  ok(f.barPaid === 20 && f.bar === FEST_BAR.boss, 'the Warden again: a quarter of one');
  boss('boss2');
  ok(f.barPaid === 30 && f.bar === FEST_BAR.boss && f.bossDay.join() === 'boss,boss2', 'another boss, for the first time today: a whole bar again');
  // the cap
  f.barPaid = 90; f.bar = 99;
  kill(46); run(w, 0.05);
  ok(f.barPaid === 100 && f.bar === 0 && lant() === 30 + 10, 'the tenth fill of the day');
  const l0 = lant();
  for (let i = 0; i < 150; i++) kill(46);
  boss('boss3');
  ok(f.barPaid === 100 && f.bar === 0 && lant() === l0 && f.paid.includes('boss') && f.paid.includes('kills'), 'after that the bar gives nothing more today (the day\'s small jobs have paid as they always did)');
  // a new day
  f.day -= 1;
  kill(46); run(w, 0.05);
  ok(f.barPaid === 0 && f.bar === 1 && f.bossDay.length === 0, 'tomorrow it starts again');
  // only while the festival is on, and not in a trial
  w.festForce = false;
  for (let i = 0; i < 20; i++) kill(46);
  ok(f.bar === 1, 'not once the festival is over');
  const c = cleanFestival({ bar: 5000, barPaid: 5000, bossDay: ['boss', 7, null], bought: { token: 500, sand: -2, nonsense: 4, glass: 9 }, eid: FESTIVAL.id }, Date.UTC(2026, 11, 22)); // (2.18.0) on a day of Frostlight: by the calendar the event of the moment changes (Lantern Nights), and this check must not
  ok(c.bar === 99 && c.barPaid === 100 && c.bossDay.join() === 'boss' && JSON.stringify(c.bought) === '{"token":10}', 'a saved festival is made safe');
  ok(JSON.stringify(cleanFestival({ bought: { token: 4 }, eid: 'another-event' }).bought) === '{}', 'what was bought in another event does not count against this one');
}

// ---- (2.18.0) Lantern Nights: the festival comes back by the calendar (festival.js festivalAt)
{
  const D = (y, m, d, h = 12) => Date.UTC(y, m, d, h);
  ok(festivalAt(D(2026, 11, 22)).id === 'frostlight' && festivalOn(D(2026, 11, 22)) && festivalOn(D(2027, 0, 5)) && !festivalOn(D(2027, 0, 6)), 'Frostlight is as it was: on until the end of 5 January');
  ok(stallOpen(D(2027, 0, 12)) && !stallOpen(D(2027, 0, 13)) && !festivalOn(D(2027, 0, 20)) && !stallOpen(D(2027, 0, 31)), 'its stall a week more, then nothing for the rest of January');
  const feb = festivalAt(D(2027, 1, 3));
  ok(feb.id === 'nights-2027-02' && feb.name === NIGHTS.name && festivalOn(D(2027, 1, 1, 0)) && festivalOn(D(2027, 1, 10, 23)) && !festivalOn(D(2027, 1, 11, 0)), 'from February the lights go up for the first ten days of each month');
  ok(stallOpen(D(2027, 1, 14, 23)) && !stallOpen(D(2027, 1, 15, 0)), 'and the stall stays four days more');
  ok(festivalAt(D(2027, 2, 2)).id === 'nights-2027-03' && festivalAt(D(2027, 2, 2)).id !== feb.id && festivalAt(D(2028, 0, 4)).id === 'nights-2028-01', 'each month is an event of its own, year after year');
  ok(festivalAt(D(2027, 1, 3)).snow && !festivalAt(D(2027, 4, 3)).snow && festivalAt(D(2027, 11, 3)).snow, 'snow only in winter\'s runs');
  const kept = cleanFestival({ bought: { token: 10 }, owned: ['pet'], eid: 'nights-2027-02' }, D(2027, 1, 5));
  const next = cleanFestival({ bought: { token: 10 }, owned: ['pet'], eid: 'nights-2027-02' }, D(2027, 2, 5));
  ok(kept.bought.token === 10 && JSON.stringify(next.bought) === '{}' && next.owned.join() === 'pet' && next.eid === 'nights-2027-03', 'the next month: the limits start again, a keepsake bought once stays bought');
  // a hero playing across the turn of a run: the counts start again without a reload
  const w = hero(46), p = w.player, realNow = Date.now;
  try {
    Date.now = () => D(2027, 1, 5);
    p.festival = cleanFestival({}, D(2027, 1, 5)); p.misc.lantern = 2000;
    run(w, 0.1);
    for (let i = 0; i < 10; i++) w.command({ type: 'festBuy', id: 'token' });
    run(w, 0.1);
    ok(festLeft(p.festival, 'token') === 0 && p.festival.eid === 'nights-2027-02', 'February: ten bought, bought out');
    Date.now = () => D(2027, 1, 20);
    w.command({ type: 'festBuy', id: 'sand' }); run(w, 0.1);
    ok(p.misc.lantern === 2000 - 300, 'between runs the stall is shut, and the lanterns are kept');
    Date.now = () => D(2027, 2, 2);
    w.command({ type: 'festBuy', id: 'token' }); run(w, 0.1);
    ok(festLeft(p.festival, 'token') === 9 && p.festival.eid === 'nights-2027-03' && p.misc.lantern === 2000 - 330, 'March: the stall sells again, to its limit, with what was kept');
  } finally { Date.now = realNow; }
}

// ---- the festival's shop: limits a hero, an event
{
  const T = FEST_SHOP_BY_ID.token;
  ok(T && T.limit === 10 && T.kind === 'use' && T.use === 'token' && T.n === 1 && T.cost === 30, 'the stall has the Bag Expansion Token: ten a hero in one event, 30 lanterns');
  const limited = FEST_SHOP.filter((S) => S.limit);
  ok(limited.map((S) => S.id).join() === 'token,sand,ward,apscroll,herb' /* (2.19.0) and the AP Reset Scroll, one a run */ && T.cost < FEST_SHOP_BY_ID.sand.cost && T.cost < FEST_SHOP_BY_ID.ward.cost, 'five things have a limit, and the token is cheaper than the Sand and the Ward beside it');
  ok(T.limit * 1 < BAG_PLUS_MAX / BAG.per && T.limit < 26, 'one event cannot fill even the gear tab: several are needed');
  const s = hero(46), r = s.player;
  s.festForce = true; r.misc.lantern = 2000;
  run(s, 0.1);
  for (let i = 0; i < 10; i++) s.command({ type: 'festBuy', id: 'token' });
  let evs = run(s, 0.1);
  ok(useCount(r, 'token') === 10 && r.misc.lantern === 2000 - 300 && festLeft(r.festival, 'token') === 0 && evs.filter((e) => e.type === 'festBought').pop().left === 0, 'ten bought: into the Use tab, not spent for you');
  s.command({ type: 'festBuy', id: 'token' }); evs = run(s, 0.1);
  ok(useCount(r, 'token') === 10 && r.misc.lantern === 1700 && evs.some((e) => e.type === 'festLimit' && e.limit === 10), 'the eleventh is refused, and nothing is taken');
  s.command({ type: 'festBuy', id: 'sand' }); s.command({ type: 'festBuy', id: 'ward' }); s.command({ type: 'festBuy', id: 'herb' }); s.command({ type: 'festBuy', id: 'glass' }); s.command({ type: 'festBuy', id: 'glass' });
  const sand0 = r.misc.sand || 0, ward0 = r.misc.ward || 0;
  run(s, 0.1);
  ok((r.misc.sand || 0) === sand0 + 5 && (r.misc.ward || 0) === ward0 + 1 && useCount(r, 'herb') === 5 && festLeft(r.festival, 'sand') === 19 && festLeft(r.festival, 'ward') === 2 && festLeft(r.festival, 'glass') === Infinity, 'Sand, a Ward and Wishbloom count against their limits; what has no limit has none');
  // another class of the same account has its own count
  const m = hero(46, {}, 'mage'), q = m.player;
  m.festForce = true; q.misc.lantern = 400;
  run(m, 0.1);
  for (let i = 0; i < 3; i++) m.command({ type: 'festBuy', id: 'token' });
  run(m, 0.1);
  ok(useCount(q, 'token') === 3 && festLeft(q.festival, 'token') === 7 && festLeft(r.festival, 'token') === 0, 'the warrior bought out; the mage can still buy its own ten');
  // saved; and a new event starts the counts again
  const again = new World({ seed: 7, mode: 'explore', cls: 'warrior', save: s.toSave() });
  ok(festLeft(again.player.festival, 'token') === 0 && useCount(again.player, 'token') === 10, 'saved and loaded: still bought out');
  const sv = s.toSave(); sv.festival.eid = 'last-year';
  const later = new World({ seed: 7, mode: 'explore', cls: 'warrior', save: sv });
  ok(festLeft(later.player.festival, 'token') === 10 && useCount(later.player, 'token') === 10, 'the next event: ten more to buy, and the ones in hand kept');
  // (2.66.0) no room in the Use tab: a token stands in the Etc tab now, so it is still sold (it was refused)
  const full = hero(46, { use: Array.from({ length: 48 }, () => ({ id: 'potion', n: 20 })) }), u = full.player;
  full.festForce = true; u.misc.lantern = 100;
  run(full, 0.1);
  full.command({ type: 'festBuy', id: 'token' });
  ok(!run(full, 0.1).some((e) => e.type === 'useFull') && useCount(u, 'token') === 1 && festLeft(u.festival, 'token') === 9, 'a full Use tab: the token is sold all the same');
}

// ---- how long it takes
{
  // a hero who plays every day of a 36-day event, to the bar's cap, with the day's jobs
  const days = Math.round((FESTIVAL.end - FESTIVAL.start) / 86400000);
  ok(days === 36 && FEST_SHOP_BY_ID.token.limit * FEST_SHOP_BY_ID.token.cost <= FEST_BAR.cap * 3, 'the ten tokens are three days of the bar: within reach of someone who comes for a week');
  const events = { gear: Math.ceil(26 / 10), both: Math.ceil((26 + 52 - 3) / 10) };
  ok(events.gear === 3 && events.both === 8, 'the gear tab is filled in three events, both tabs in eight (with the three job tokens)');
}

// ---- (1.102) a worn piece taken off by a double-click: into the bag, the slot left empty
{
  const w = new World({ seed: 3, mode: 'explore', cls: 'warrior', save: geared('warrior', 60, 3) });
  const p = w.player, run = () => { for (let i = 0; i < 3; i++) w.step(CONFIG.TICK); const e = w.events.slice(); w.events.length = 0; return e; };
  const helm = p.equipped.helm, hp0 = p.stats.maxHp, n0 = p.bag.length;
  w.command({ type: 'unequip', slot: 'helm' }); let ev = run();
  ok(p.equipped.helm === null && p.bag.includes(helm) && p.bag.length === n0 + 1 && ev.some((e) => e.type === 'unequip' && e.bag) && p.stats.maxHp < hp0, 'unequip: the helm goes to the bag, the slot is empty, and its stats are gone', `${hp0} -> ${p.stats.maxHp}`);
  const wp = p.equipped.weapon; w.command({ type: 'unequip', slot: 'weapon' }); run();
  ok(p.equipped.weapon === null && p.bag.includes(wp), '(1.105.2) unequip: the weapon slot is left empty (no training weapon put in its place)');
  // no weapon: skills wait, basic attacks do not
  w.loadMap('greenwood', 'town'); for (const e of w.enemies) e.dead = true; w.enemies.length = 0;
  const foe = w.spawnEnemy('grunt', { x: p.x + 1.5, z: p.z, level: 60 }); foe.hp = foe.maxHp = 1e9; foe.state = 'recover'; foe.t = 1e9;
  p.cd.q = 0; p.mp = p.stats.maxMp; w.events.length = 0;
  w.command({ type: 'cast', sure: true, slot: 'q', x: foe.x, z: foe.z }); ev = run();
  ok(ev.some((e) => e.type === 'noWeapon') && !(p.cd.q > 0) && foe.hp === 1e9, '(1.105.2) no weapon: a skill is not cast, and it says why');
  w.command({ type: 'attack', id: foe.id }); for (let i = 0; i < 90; i++) w.step(CONFIG.TICK);
  ok(foe.hp < 1e9, '(1.105.2) no weapon: basic attacks still land (bare hands)');
  // the copying: take it off, put it on, again and again: the bag holds the one weapon, never a training weapon more
  const idx = p.bag.indexOf(wp);
  w.command({ type: 'equip', index: idx }); run();
  const n1 = p.bag.length;
  for (let i = 0; i < 5; i++) { w.command({ type: 'unequip', slot: 'weapon' }); run(); w.command({ type: 'equip', index: p.bag.indexOf(wp) }); run(); }
  ok(p.equipped.weapon === wp && p.bag.length === n1 && !p.bag.some((it) => it && it.id === 'starter'), '(1.105.2) off and on five times: nothing copied', `${n1} -> ${p.bag.length}`);
  w.command({ type: 'unequip', slot: 'weapon' }); run();
  const w2 = new World({ seed: 3, mode: 'explore', cls: 'warrior', save: JSON.parse(JSON.stringify(w.toSave())) });
  ok(w2.player.equipped.helm == null && w2.player.equipped.weapon == null && w2.player.bag.length === p.bag.length, 'unequip: an empty slot (the weapon\'s too) is kept by the save');
  while (p.bag.length < w.bagSize()) p.bag.push(Object.assign({}, helm, { id: 'f' + p.bag.length }));
  w.command({ type: 'unequip', slot: 'chest' }); ev = run();
  ok(!!p.equipped.chest && ev.some((e) => e.type === 'bagFull'), 'unequip: with a full bag the piece stays on, and it says so');
  ok(FRIEND_CMDS.has('unequip'), 'unequip: a hero on the server may do it');
}
console.log(`bags: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
