// (1.90) The Anvil past +10 (tempering, Anvil Wards, Imprints) and Recasting Sand: sim/items.js TEMPER, SAND, makeImprint.
//   node test/anvil.test.mjs
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import * as I from '../src/sim/items.js';
import * as G from '../src/sim/gear.js'; // (gear rework)
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { MAPS } from '../src/sim/maps.js';
import { FRIEND_CMDS } from '../src/net/cmds.js';
import { BREACH_SHOP_BY_ID } from '../src/sim/breach.js';
import { geared } from './balance.mjs';
import { FIELD_GEAR } from '../src/sim/gearsources.js'; // (2.4)
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };
const near = (a, b, d) => Math.abs(a - b) <= d;
const hero = (rarity = 6, extra = {}, seed = 21, gear = 160) => {
  const save = Object.assign(geared('warrior', gear, rarity), { // (2.4) gear of 160 by default: the anvil's caps (items.js PLUS_CAP) let it go to +20
    gold: 1e12, scrap: 1e12, quests: { anvil: { s: 'done', n: 1 } }, milestones: [10, 20, 30, 40, 50, 60, 70, 80, 90, 100] /* (1.93) had already: no Sand or Wards made good in the middle of a count */ }, extra);
  return new World({ seed, mode: 'explore', cls: 'warrior', save });
};
const pull = (w) => { const ev = w.events.slice(); w.events.length = 0; return ev; };
const up = (w, slot = 'weapon', ward) => { w.command(Object.assign({ type: 'upgrade', slot }, ward === undefined ? {} : { ward })); w.runCommands(); return pull(w); };

// the numbers
ok(I.MAX_PLUS === 20 && near(I.plusMult(10), 1.8, 1e-9) && near(I.plusMult(15), 2.3, 1e-9) && near(I.plusMult(20), 2.9, 1e-9) && I.plusMult(0) === 1 && near(I.plusMult(7), 1.56, 1e-9), 'each + adds 8% to +10, 10% to +15, 12% to +20', `${I.plusMult(10)} ${I.plusMult(15)} ${I.plusMult(20)}`);
ok(I.temperChance(10) === 1 && I.temperChance(11) === 0.7 && I.temperChance(15) === 0.5 && I.temperChance(16) === 0.4 && I.temperChance(20) === 0.2, 'a pass always lands to +10, then 70% falling to 50%, then 40% falling to 20%');
ok(near(I.temperChance(20, 3), 0.5, 1e-9) && I.temperChance(11, 9) === 1, 'the Anvil\'s patience: +10 points for each failure at that level, never past certain');
ok(I.temperBreak(10) === 0 && I.temperBreak(11) === 0.01 && I.temperBreak(15) === 0.03 && I.temperBreak(16) === 0.03 && I.temperBreak(20) === 0.1, 'a failed pass breaks 1% to 3% of the time to +15, 3% to 10% to +20 (Ko Ko\'s numbers)');
ok(I.checkpointOf(9) === 0 && I.checkpointOf(10) === 10 && I.checkpointOf(12) === 10 && I.checkpointOf(14) === 10 && I.checkpointOf(15) === 15 && I.checkpointOf(17) === 15 && I.checkpointOf(20) === 15, 'checkpoints at +10 and +15 (12 -> 10, 17 -> 15)');
{
  const it = { rarity: 6, ilvl: 100, plus: 9 }, it2 = { rarity: 6, ilvl: 100, plus: 10 }, it3 = { rarity: 6, ilvl: 100, plus: 19 };
  const old = (n) => Math.round(25 * n * n * (1 + 6 * 0.25) * (1 + 0.1 * 99));
  ok(I.upgradeCost(it).gold === old(10) && I.upgradeCost(it2).gold > old(11) * 1.3 && I.upgradeCost(it3).gold > old(20) * 4, 'to +10 it costs what it did; tempering costs more again, steeply');
  ok(near(I.eternalLineMult(), (I.ETERNAL_LINE * I.RARITIES[6].mult * (1 + I.ROLL_SPREAD) * 1.8 * (1 + I.STAR_BONUS * I.MAX_STARS)) / (1 - I.ROLL_SPREAD), 1e-6), 'Eternal lines are measured against an Immortal at +10, as they were');
  ok(I.sandCost({ rarity: 0 }) === 1 && I.sandCost({ rarity: 2 }) === 1 && I.sandCost({ rarity: 3 }) === 2 && I.sandCost({ rarity: 4 }) === 4 && I.sandCost({ rarity: 5 }) === 6 && I.sandCost({ rarity: 6 }) === 8 && I.sandCost({ rarity: 6, eternal: true }) === 10, 'Sand a reroll: 1, 2, 4, 6, 8, and 10 for an Eternal');
  ok(I.sandFor(10) === 1 && I.sandFor(50) === 2 && I.sandFor(100) === 3 && I.sandFor(100, 4) === 6, 'stronger enemies and more perilous places leave more Sand');
  ok(I.MISC.sand && I.MISC.ward && FRIEND_CMDS.has('imprint') && FRIEND_CMDS.has('imprintScrap') && BREACH_SHOP_BY_ID.sand && BREACH_SHOP_BY_ID.ward, 'Sand and Wards are in the pouch and the Breach\'s exchange; the server world takes the Imprint commands');
}

// to +10: every pass lands, as before
{
  const w = hero();
  const it = w.player.equipped.weapon;
  for (let i = 0; i < 12 && (it.plus || 0) < 10; i++) up(w);
  ok(it.plus === 10 && !it.tf, 'ten passes (or fewer, with the anvil\'s luck) reach +10, none failing', it.plus);
  // (gear rework) its base made stronger (Attack by the upgrade to UPGRADE_POWER), its flames as rolled
  const st = I.itemStats(it), base = G.baseStats(it.slot, it.tier, it.cls), fl = G.pieceStats(Object.assign({}, it, { plus: 0, stars: 0 }));
  const upm = 1.8 * (1 + I.STAR_BONUS * (it.stars || 0));
  const flameOnly = (k) => (fl[k] || 0) - (k in base ? base[k] : 0);
  const want = (k) => Math.round(base[k] * (k === 'ad' || k === 'sp' ? Math.exp(Math.log(upm) * I.UPGRADE_POWER) : upm)) + flameOnly(k);
  ok(Object.keys(base).every((k) => Math.abs(st[k] - want(k)) <= 2), 'a +10 piece: its base made stronger (Attack by the upgrade to UPGRADE_POWER), its flames as rolled', JSON.stringify([st, base]));
}

// tempering: the chance, the patience, and the piece left as it was
{
  const w = hero();
  const p = w.player, it = p.equipped.weapon;
  let landed = 0, n = 1500, stayed = 0;
  for (let i = 0; i < n; i++) {
    it.plus = 10; delete it.tf;
    if (!p.equipped.weapon) p.equipped.weapon = it; // (a break: wear it again for the count)
    p.imprints.length = 0;
    const ev = up(w, 'weapon', false);
    if (ev.some((e) => e.type === 'upgrade' && e.temper)) landed++;
    else if (ev.some((e) => e.type === 'temperFail') && it.plus === 10 && it.tf === 1) stayed++;
  }
  ok(near(landed / n, 0.7, 0.04), `a pass to +11 lands about 70% of the time (${(landed / n).toFixed(3)})`);
  ok(stayed / (n - landed) > 0.95, 'a failed pass nearly always leaves the piece as it was, one failure counted');
  // patience
  it.plus = 19; it.tf = 0; p.equipped.weapon = it;
  let tries = 0, worst = 0;
  for (let k = 0; k < 60; k++) {
    it.plus = 19; delete it.tf; p.equipped.weapon = it; p.imprints.length = 0; p.misc.ward = 99;
    let t = 0;
    while (it.plus === 19 && t < 20) { up(w, 'weapon', true); t++; }
    tries += t; worst = Math.max(worst, t);
  }
  ok(worst <= 9 && tries / 60 < 4.2, `+20 never takes more than 9 tries (20% + 10 points a failure); about 3 on average (${(tries / 60).toFixed(2)}, worst ${worst})`);
  ok(!it.tf, 'a pass that lands clears the count');
}

// a break: the piece is gone, an Imprint is left at the checkpoint; a Ward stops one; an Eternal falls instead
{
  const w = hero();
  const p = w.player, it = p.equipped.weapon;
  it.stars = 5; it.pot = { g: 3, l: [['crit', 4]], n: 2 };
  const q0 = Object.keys(it.stats).map((k) => I.rollQuality(it, k));
  const keys0 = Object.keys(it.stats), name0 = it.name;
  let brk = null, fails = 0, breaks = 0;
  for (let i = 0; i < 6000 && !brk; i++) {
    it.plus = 17; delete it.tf;
    const ev = up(w, 'weapon', false);
    if (ev.some((e) => e.type === 'temperFail')) fails++;
    brk = ev.find((e) => e.type === 'temperBreak');
  }
  ok(!!brk && brk.to === 15 && brk.target === 18 && brk.stars === 5, 'a piece at +17 that breaks leaves +15 (Ko Ko: "lv 17 break -> lv 15")', JSON.stringify(brk));
  const imp = p.imprints[0];
  ok(!p.equipped.weapon && p.imprints.length === 1 && imp.slot === 'weapon' && imp.plus === 15 && imp.stars === 5 && imp.rarity === 6, 'the piece is gone from its slot; its Imprint waits at the anvil, with its stars and its + at the checkpoint');
  ok(imp.lines.map((x) => x[0]).join() === keys0.join() && imp.lines.every(([, q], i) => near(q, q0[i], 0.0002)) && imp.pot && imp.pot.g === 3 && imp.pot.l[0][0] === 'crit', 'it keeps every line exactly as good as it was rolled, and the Potential');
  // save and load
  const again = new World({ seed: 3, mode: 'explore', cls: 'warrior', save: JSON.parse(JSON.stringify(w.toSave())) });
  ok(again.player.imprints.length === 1 && again.player.imprints[0].plus === 15 && again.player.temperN === p.temperN, 'Imprints are saved with the hero');
  // press it onto another piece
  const rng = (() => { let s = 77; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); })();
  const mk = (rarity, slot = 'weapon', ilvl = 100) => I.rollItem(rng, ilvl, { minRarity: rarity, weights: [0, 0, 0, 0, 0, 0, 0].map((_, i) => (i === rarity ? 1 : 0)), slot, cls: 'warrior' });
  const low = mk(5);
  p.equipped.weapon = low;
  w.command({ type: 'imprint', index: 0, slot: 'weapon' }); w.runCommands();
  ok(p.imprints.length === 1 && pull(w).some((e) => e.type === 'imprintNo') && /Immortal or better/.test(I.imprintWhyNot(imp, low)), 'not onto a piece of lower rarity');
  ok(/slot/.test(I.imprintWhyNot(imp, mk(6, 'helm'))) && /Eternal/.test(I.imprintWhyNot(imp, Object.assign(mk(6), { eternal: true }))) && I.imprintWhyNot(imp, null) !== '', 'nor another slot, nor an Eternal, nor nothing');
  const other = mk(6);
  if (Object.keys(other.stats)[0] !== imp.lines[0][0]) ok(/main stat/.test(I.imprintWhyNot(imp, other)), 'nor a piece with another main stat');
  const target = mk(6, 'weapon', 90);
  // (the same main stat, as every warrior weapon has)
  const fits = I.imprintWhyNot(imp, target) === '';
  target.plus = 3; target.effect = target.effect || 'x'; const eff = target.effect, tn = target.name;
  p.equipped.weapon = target;
  w.command({ type: 'imprint', index: 0, slot: 'weapon' }); w.runCommands();
  const ev = pull(w);
  ok(fits && ev.some((e) => e.type === 'imprintPressed') && p.imprints.length === 0, 'pressed onto an Immortal of the same slot and main stat');
  ok(target.plus === 15 && target.stars === 5 && target.pot && target.pot.g === 3 && Object.keys(target.stats).join() === keys0.join() && Object.keys(target.stats).every((k, i) => near(I.rollQuality(target, k), q0[i], 0.02)), 'that piece takes the lines (as good as they were, at its own level), the Potential, +15 and five stars', `${target.plus} ${target.stars}`);
  ok(target.ilvl === 90 && target.rarity === 6 && target.effect === eff && target.name === tn, '...and keeps its own level, rarity, effect and name');

  // a Ward
  const w2 = hero(6, {}, 5);
  const p2 = w2.player, it2 = p2.equipped.weapon;
  p2.misc.ward = 1;
  let warded = null;
  for (let i = 0; i < 8000 && !warded; i++) { it2.plus = 19; delete it2.tf; warded = up(w2).find((e) => e.type === 'temperFail' && e.warded); }
  ok(!!warded && p2.misc.ward === 0 && p2.equipped.weapon === it2 && it2.plus === 19 && p2.imprints.length === 0, 'an Anvil Ward stops a break: the piece stays as it was, and the Ward is used up only then');
  let broke = null;
  for (let i = 0; i < 8000 && !broke; i++) { it2.plus = 12; delete it2.tf; broke = up(w2).find((e) => e.type === 'temperBreak'); }
  ok(!!broke && broke.to === 10 && p2.imprints[0].plus === 10, 'with no Ward left it breaks; from +12 the Imprint is at +10 ("lv 12 break -> dust returns to lv 10")');

  // an Eternal
  const w3 = hero(6, {}, 8);
  const p3 = w3.player, e3 = p3.equipped.weapon;
  e3.eternal = true; e3.level = 1;
  let fell = null;
  for (let i = 0; i < 8000 && !fell; i++) { e3.plus = 18; delete e3.tf; fell = up(w3, 'weapon', false).find((e) => e.type === 'temperFell'); }
  ok(!!fell && fell.to === 15 && e3.plus === 15 && p3.equipped.weapon === e3 && p3.imprints.length === 0, 'an Eternal never breaks: it falls back to its checkpoint and stays worn (Ko Ko: "Eternal can\'t break but the plus rating will still fall")');

  // scrapping an Imprint
  const sand0 = p2.misc.sand || 0, worth = I.imprintSand(p2.imprints[0]);
  w2.command({ type: 'imprintScrap', index: 0 }); w2.runCommands();
  ok(p2.imprints.length === 0 && (p2.misc.sand || 0) === sand0 + worth && worth === 5 * 8 * (1 + (broke.stars || 0)), 'an Imprint scrapped unused gives Recasting Sand', worth);
}

// how often a failure breaks, at the top
{
  const w = hero(6, {}, 33);
  const p = w.player, it = p.equipped.weapon;
  let fails = 0, breaks = 0;
  for (let i = 0; i < 6000; i++) {
    it.plus = 19; delete it.tf; p.equipped.weapon = it; p.imprints.length = 0;
    const ev = up(w, 'weapon', false);
    if (ev.some((e) => e.type === 'temperBreak')) { fails++; breaks++; } else if (ev.some((e) => e.type === 'temperFail')) fails++;
  }
  ok(near(fails / 6000, 0.8, 0.03) && near(breaks / fails, 0.1, 0.02), `to +20: about 80% of first tries fail, and about 10% of those break (${(fails / 6000).toFixed(3)}, ${(breaks / fails).toFixed(3)})`);
}

// (gear rework) Recasting Sand rolls a piece's flames (by its tier); Starfire, better ones
{
  const w = hero(6, {}, 2, 100); // (Sand works on gear of 150 and below)
  const p = w.player, it = p.equipped.helm;
  const need = G.flameCost(it, 'sand').sand, before = JSON.stringify(it.flames);
  p.misc.sand = 0;
  w.command({ type: 'flame', slot: 'helm' }); w.runCommands();
  ok(pull(w).some((e) => e.type === 'needSand' && e.need === need) && JSON.stringify(it.flames) === before, 'no Sand, no roll: nothing changes, and it says what it needs', need);
  p.misc.sand = need * 2 + 1;
  w.command({ type: 'flame', slot: 'helm' }); w.runCommands();
  ok(pull(w).some((e) => e.type === 'flamed') && p.misc.sand === need + 1, `a roll of a tier ${it.tier} piece's flames takes ${need} Sand`);
  p.misc.starfire = 0;
  w.command({ type: 'flame', slot: 'helm', how: 'starfire' }); w.runCommands();
  ok(pull(w).some((e) => e.type === 'needStarfire') && p.misc.sand === need + 1, 'Starfire: none, no roll');
}

// where Sand and Wards come from
{
  const w = hero(6, { level: 100 }, 12);
  const p = w.player;
  w.loadMap('wilds', 'town'); // Peril IV, level 100: 6 Sand a find
  for (const e of w.enemies) e.dead = true; // (only the ones made below)
  w.enemies.length = 0; w.camps.length = 0; w.chests.length = 0; w.chestRefill.length = 0; // (2.14.0: and no chest where the hero stands)
  let elites = 0, got = 0;
  for (let i = 0; i < 400; i++) {
    const e = w.spawnEnemy('grunt', { x: p.x + 2, z: p.z, level: 100 });
    w.makeElite(e, 1);
    FIELD_GEAR.elite = 0; // (2.4) its field gear (scrapped as it lands, into Sand) aside: only the kill's own Sand here
    const s0 = p.misc.sand || 0;
    p.hp = p.stats.maxHp;
    w.hitEnemy(e, e.hp * 1e6, {}); w.chests.length = 0; w.chestRefill.length = 0; w.step(CONFIG.TICK); // (a world event's chest at the hero's feet aside)
    if ((p.misc.sand || 0) > s0) { got++; if ((p.misc.sand || 0) - s0 !== 6) got = -1e9; }
    elites++; w.loot.length = 0; p.bag.length = 0;
  }
  ok(near(got / elites, 0.35, 0.07), `an elite leaves Sand about 35% of the time, 6 in the Wilds (${(got / elites).toFixed(2)})`);
  const b0 = p.misc.sand || 0;
  const boss = w.spawnEnemy('boss', { x: p.x + 3, z: p.z, level: 100 });
  w.hitEnemy(boss, boss.hp * 1e6, {}); w.step(CONFIG.TICK);
  ok((p.misc.sand || 0) - b0 === 18, 'a boss always leaves three times as much', (p.misc.sand || 0) - b0);
  const d = hero(2, { level: 36 }, 4);
  const danger = Object.keys(MAPS).find((id) => MAPS[id].danger);
  d.loadMap(danger, MAPS[danger].portals[0].to);
  let dn = 0;
  for (let i = 0; i < 1500; i++) { const e = d.spawnEnemy('grunt', { x: d.player.x + 2, z: d.player.z, level: 35 }); d.hitEnemy(e, e.hp * 1e6, {}); d.step(CONFIG.TICK); d.loot.length = 0; d.player.bag.length = 0; }
  dn = d.player.misc.sand || 0;
  ok(dn >= 60 * 0.4 * 2 && dn <= 60 * 2 * 2, `on a danger map an ordinary kill leaves Sand now and then (${dn} from 1,500 kills)`);
  const road = hero(2, { level: 12 }, 4);
  road.loadMap('greenwood', 'town');
  for (let i = 0; i < 300; i++) { const e = road.spawnEnemy('grunt', { x: road.player.x + 2, z: road.player.z, level: 5 }); road.hitEnemy(e, e.hp * 1e6, {}); road.step(CONFIG.TICK); road.loot.length = 0; road.player.bag.length = 0; }
  ok(!(road.player.misc.sand > 0), 'an ordinary enemy on the road leaves none');
}

// (2.4) Star Force's caps and costs (Ko Ko, 15 Dec 2026): by the piece's level, field drops 3 sooner; low gear cheap
{
  const cap = (tier, more = {}) => I.plusCap(Object.assign({ rarity: 3, tier, plus: 0 }, more));
  ok(cap(1) === 5 && cap(10) === 5 && cap(90) === 5 && cap(100) === 8 && cap(120) === 10 && cap(140) === 15 && cap(160) === 20 && cap(200) === 20, 'caps by level, as Star Force: +5 to 90, +8 at 100, +10 at 120, +15 at 140, +20 past', [1, 10, 90, 100, 120, 140, 160].map((t) => cap(t)).join(' '));
  ok(cap(10, { field: true }) === 2 && cap(100, { field: true }) === 5 && cap(160, { field: true }) === 17, '...a field drop 3 sooner');
  ok(cap(90, { plus: 10 }) === 10 && cap(10, { eternal: true }) === I.MAX_PLUS, 'a piece already past its cap keeps what it has; an Eternal goes to +20');
  const c10 = I.upgradeCost({ rarity: 3, tier: 10, plus: 0 }), c100 = I.upgradeCost({ rarity: 3, tier: 100, plus: 0 }), c50 = I.upgradeCost({ rarity: 3, tier: 50, plus: 0 });
  ok(c10.gold < c50.gold && c50.gold < c100.gold && c10.gold * 15 < c100.gold, 'lower gear costs far less to work on', [c10.gold, c50.gold, c100.gold].join(' < '));
  const w = hero(3, {}, 9, 90);
  const it = w.player.equipped.weapon;
  it.plus = 4;
  up(w);
  const at5 = it.plus;
  up(w);
  ok(at5 === 5 && it.plus === 5, 'the anvil stops at the cap (a level 90 piece at +5)', `${at5} then ${it.plus}`);
}
{
  // The Anvil: from level 11 now ((2.121.0) it was 10: not in the same minute as the First Job), with what the first pass costs given when taken
  const w = new World({ seed: 4, mode: 'explore', cls: 'warrior', save: { v: 2, level: 11 } });
  const s0 = w.player.scrap, g0 = w.player.gold;
  w.command({ type: 'acceptQuest', id: 'anvil' }); w.runCommands();
  ok(w.questState('anvil') === 'active' && w.anvilOpen() && w.player.scrap === s0 + 30 && w.player.gold === g0 + 100, 'The Anvil at level 11: taken, it opens the anvil and gives the first pass\'s scrap and gold');
  up(w);
  ok((w.player.equipped.weapon.plus || 0) === 1 && w.questState('anvil') === 'ready', '...and one pass does the quest');
}

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
