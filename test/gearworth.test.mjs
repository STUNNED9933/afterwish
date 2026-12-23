// (2.12.2) Upgrades by the hero's real power (sim/gearworth.js) and a gear score that counts stats as the class uses
// them (items.js itemScore). Ko Ko: "i don't think stats like dex are being used for dmg calculations. also it seems
// wrong for a weapon with perfect flame to be not considered an upgrade."
import { World } from '../src/sim/world.js';
import { realmHero } from '../src/sim/realmhero.js';
import { steadyRatings } from '../src/power.js';
import { rollItem, itemScore, RARITIES, bestUpgrades } from '../src/sim/items.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const hero = (cls, L) => new World({ seed: 2, mode: 'explore', cls, save: realmHero({ cls, level: L, seed: 5 }) });
const plain = (stats, slot = 'ring', L = 60) => ({ id: 'f' + Math.random().toString(36).slice(2), slot, rarity: 0, ilvl: L, rv: 4, plus: 0, stats });

// DEX is used: an Archer's DEX moves her power, INT does not; the score says so too
{
  const w = hero('archer', 60), p = w.player, base = Object.assign({}, p.equipped.ring.stats);
  const dex = plain({ ...base, dex: (base.dex || 0) + 20 }), int = plain({ ...base, int: (base.int || 0) + 20 }), same = plain({ ...base });
  const b = steadyRatings(w, same).might;
  ok(steadyRatings(w, dex).might > b * 1.02, "20 DEX makes an Archer hit harder (it is in the damage)", `${steadyRatings(w, dex).might} ${b}`);
  ok(steadyRatings(w, int).might === b, 'INT does nothing for an Archer');
  ok(itemScore(dex, 'archer') > itemScore(int, 'archer') && itemScore(dex) === itemScore(int), "the score counts DEX for an Archer, not INT (without a wearer, alike)");
  ok(itemScore(plain({ str: 20 }), 'warrior') > itemScore(plain({ dex: 20 }), 'warrior') && itemScore(plain({ dex: 20 }), 'warrior') > 0, "a Warrior's STR first, DEX (secondary) a little");
}
// the real-power test agrees with Combat Power, piece by piece
{
  let agree = 0, n = 0;
  for (const [cls, L] of [['archer', 60], ['warrior', 45], ['mage', 80], ['rogue', 120]]) {
    const w = hero(cls, L);
    let s = 77; const rng = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    for (const slot of ['weapon', 'helm', 'ring']) for (let i = 0; i < 12; i++) {
      const W = (r) => rollItem(rng, L, { weights: RARITIES.map((_, k) => (k === r ? 1 : 0)), slot, cls });
      const a = W(3 + Math.floor(rng() * 4)), b = W(3 + Math.floor(rng() * 4));
      n++; if ((w.gearGain(a) > w.gearGain(b)) === (steadyRatings(w, a).cp > steadyRatings(w, b).cp)) agree++;
    }
  }
  ok(agree === n, 'which of two pieces is better: the same answer as Combat Power, every time', `${agree}/${n}`);
}
// Wear upgrades puts on what makes the hero strongest, and the hero is left exactly as they were by the measuring
{
  const w = hero('archer', 60), p = w.player;
  const before = JSON.stringify(p.stats), hp = p.hp;
  let s = 9; const rng = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  p.bag = []; for (let i = 0; i < 10; i++) p.bag.push(rollItem(rng, 60, { weights: RARITIES.map((_, k) => (k === 3 + (i % 4) ? 1 : 0)), slot: 'weapon', cls: 'archer' }));
  const g = p.bag.map((it) => w.gearGain(it));
  ok(JSON.stringify(p.stats) === before && p.hp === hp, 'measuring leaves the hero as they were');
  const bestI = g.indexOf(Math.max(...g));
  const picks = bestUpgrades(p.equipped, p.bag, 'archer', new Set(), p.spec, (it) => w.gearGain(it));
  ok(Math.max(...g) > 0 ? picks.weapon === bestI : picks.weapon === undefined, 'Wear upgrades picks the bow that makes her strongest', `${picks.weapon} ${bestI}`);
  const cpBefore = steadyRatings(w).cp;
  w.command({ type: 'autoEquip' }); w.runCommands();
  ok(steadyRatings(w).cp >= cpBefore, 'and her Combat Power never goes down for it', `${cpBefore} -> ${steadyRatings(w).cp}`);
}
// (2.22.1) Of two pieces, one is the better: never each of them while the other is worn. Before this the judgement
// summed Might's and Resolve's changes as plain fractions; a plain chest with strong flames against the same chest at
// +5 with weak ones came out an upgrade both ways (12 of 300 such pairs at level 45, 14 at level 60), each showed the
// green arrow while the other was worn, and "Wear upgrades" swapped them on every press (a hero in the progression
// observatory did it 153 times in two minutes: tools/progress/observe.mjs).
for (const L of [45, 60]) {
  const w = hero('warrior', L), p = w.player;
  let s = 11, both = 0, n = 0, swaps = 0, lower = 0; const rng = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 300; i++) {
    const A = rollItem(rng, L, { weights: RARITIES.map((_, k) => (k === 4 ? 1 : 0)), slot: 'chest', cls: 'warrior' });
    const B = rollItem(rng, L, { weights: RARITIES.map((_, k) => (k === 3 ? 1 : 0)), slot: 'chest', cls: 'warrior' }); B.plus = 5;
    p.equipped.chest = A; w.recalcStats(); const there = w.gearGain(B), cpA = steadyRatings(w).cp;
    p.equipped.chest = B; w.recalcStats(); const back = w.gearGain(A), cpB = steadyRatings(w).cp;
    n++; if (there > 0 && back > 0) both++;
    if ((there > 0 && cpB < cpA) || (back > 0 && cpA < cpB)) lower++; // called an upgrade, and Combat Power is lower with it on
    if (i % 25 === 0) { // and the button itself: the second press changes nothing
      p.equipped.chest = A; p.bag = [B]; w.recalcStats();
      w.command({ type: 'autoEquip' }); w.runCommands(); const after1 = p.equipped.chest;
      w.command({ type: 'autoEquip' }); w.runCommands(); if (p.equipped.chest !== after1) swaps++;
      p.bag = [];
    }
  }
  ok(both === 0, `level ${L}: of two chests, never each an upgrade over the other`, `${both}/${n}`);
  ok(lower === 0, `level ${L}: never called an upgrade with Combat Power lower for it`, `${lower}/${n}`);
  ok(swaps === 0, `level ${L}: Wear upgrades pressed twice, the second press changes nothing`, `${swaps} swapped back`);
}
// (2.24.1) A new level's piece, not yet worked. Found by the progression observatory (tools/progress), 23 December
// 2026: a hero wore a level 70 sword at +5 from level 70 to level 120 with six level 100 swords made at the Anvil on
// the way. Each came out at +0, "Wear upgrades" passed it over (rightly: as it stands it is weaker), the arrow stayed
// dark, and the Scrap button took it. gearWorked says what the Anvil would make of it, and such a piece is never junk.
{
  const { makePiece } = await import('../src/sim/gear.js');
  const { upgradeCost } = await import('../src/sim/items.js');
  for (const [cls, L, wornT, newT, plus] of [['warrior', 100, 70, 100, 5], ['mage', 100, 70, 100, 5], ['archer', 140, 120, 140, 10], ['rogue', 70, 50, 70, 5]]) {
    const w = hero(cls, L), p = w.player;
    for (const slot of ['weapon', 'helm', 'chest', 'boots', 'ring']) { const it = makePiece(w.rng, { slot, tier: wornT, cls, how: 'quest' }); it.plus = plus; p.equipped[slot] = it; }
    w.recalcStats();
    const made = makePiece(w.rng, { slot: 'weapon', tier: newT, cls, how: 'quest' });
    const now = w.gearGain(made), wk = w.gearWorked(made), cp0 = steadyRatings(w).cp;
    ok(wk && wk.plus === plus && wk.gain > 0.005, `${cls} ${L}: a level ${newT} weapon at +0 against a level ${wornT} one at +${plus} is the better one once worked to +${plus}`, JSON.stringify({ now, wk }));
    ok(wk && wk.gain > now, `${cls} ${L}: and worked is worth more than as it stands`);
    // (2.25.1) the first + at which it passes what is worn: no later than the full work, never cheaper than nothing,
    // and true: at that + it is the better piece, one pass sooner it is not
    if (wk && wk.gain > 0.0005 && now <= 0.0005) {
      const ev = wk.even, cpWith = (n) => { const worn = p.equipped.weapon; p.equipped.weapon = { ...made, plus: n }; w.recalcStats(); const c = steadyRatings(w).cp; p.equipped.weapon = worn; w.recalcStats(); return c; };
      ok(ev && ev.plus >= 1 && ev.plus <= wk.plus && ev.gold <= wk.gold && ev.scrap <= wk.scrap && ev.gold > 0, `${cls} ${L}: it passes the worn piece at some + on the way, for part of the price`, JSON.stringify(ev));
      ok(ev && cpWith(ev.plus) > cp0 && cpWith(ev.plus - 1) <= cp0 * 1.001, `${cls} ${L}: at that + it is the stronger, one pass sooner it is not`, ev ? `${cp0} ${cpWith(ev.plus - 1)} ${cpWith(ev.plus)}` : '');
    }
    let scrap = 0, gold = 0; for (let n = 0; n < plus; n++) { const c = upgradeCost({ ...made, plus: n }); scrap += c.scrap; gold += c.gold; }
    ok(wk && wk.scrap === scrap && wk.gold === gold, `${cls} ${L}: the price is the Anvil's own, pass by pass`, `${wk && wk.gold} ${gold}`);
    ok(steadyRatings(w).cp === cp0 && p.equipped.weapon.tier === wornT && !made.plus, `${cls} ${L}: asking changes nothing`);
    // what it says is what happens: wear it, work it to that +, and Combat Power is up by that much
    if (wk) {
      const worn = p.equipped.weapon; p.equipped.weapon = { ...made, plus: wk.plus }; w.recalcStats();
      const cp1 = steadyRatings(w).cp; p.equipped.weapon = worn; w.recalcStats();
      ok(Math.abs(cp1 / cp0 - 1 - wk.gain) < 0.01, `${cls} ${L}: worn and worked, Combat Power rises by what was said`, `${(cp1 / cp0 - 1).toFixed(4)} ${wk.gain.toFixed(4)}`);
    }
    // the Scrap button leaves it; a same-level plain piece that is no better still goes
    const junk = makePiece(w.rng, { slot: 'helm', tier: wornT, cls, how: 'drop' }); junk.rarity = 0;
    p.bag = [made, junk];
    const keepsJunk = w.gearGain(junk) > 0 || w.itemWorth(junk) > w.itemWorth(p.equipped.helm);
    w.command({ type: 'scrap', keep: [] }); w.runCommands();
    ok(p.bag.includes(made), `${cls} ${L}: the Scrap button leaves a piece worth working`);
    ok(keepsJunk || !p.bag.includes(junk), `${cls} ${L}: and still takes a piece of the worn level that is no better`);
    // "Wear upgrades" is as it was: it wears only what is better now
    if (now <= 0) { p.bag = [made]; w.command({ type: 'autoEquip' }); w.runCommands(); ok(p.equipped.weapon.tier === wornT, `${cls} ${L}: Wear upgrades still wears only what is better as it stands`); }
    // and once it is worn, "Wear upgrades" does not take it off again for the old piece, though the old one is the
    // stronger as they stand; once the new one has been worked past it, the old one is plain junk
    if (now <= 0) { // (where the new piece is already the better as it stands, there is nothing to hold on to)
      const old = p.equipped.weapon; p.equipped.weapon = made; p.bag = [old]; w.recalcStats();
      ok(w.gearGain(old) > 0 && w.outworked(old), `${cls} ${L}: the old piece is the stronger as they stand, and known to be outworked`);
      w.command({ type: 'autoEquip' }); w.runCommands();
      ok(p.equipped.weapon === made, `${cls} ${L}: Wear upgrades leaves the new level's piece on`);
      w.command({ type: 'scrap', keep: [] }); w.runCommands();
      ok(p.bag.includes(old), `${cls} ${L}: and the Scrap button leaves the old piece until the new one has been worked`);
      made.plus = plus; w.recalcStats();
      ok(!w.outworked(old) && !(w.gearGain(old) > 0), `${cls} ${L}: worked to +${plus}, the new piece is simply the better`);
      made.plus = 0; p.equipped.weapon = old; p.bag = []; w.recalcStats();
    }
    // nothing to say where nothing would change: the worn piece itself, a piece already at that +, a level not yet theirs
    ok(w.gearWorked(p.equipped.weapon) === null, `${cls} ${L}: nothing to say of the piece worn`);
    ok(w.gearWorked({ ...made, plus }) === null, `${cls} ${L}: nor of a piece already worked that far (the arrow says it)`);
    const later = makePiece(w.rng, { slot: 'weapon', tier: newT + (newT >= 100 ? 20 : 20), cls, how: 'quest' });
    ok(later.tier <= L || w.gearWorked(later) === null, `${cls} ${L}: nor of a level they cannot wear yet`);
    // auto-scrap on pick-up keeps the first such piece, and lets a second of the same level go
    p.bag = []; p.autoScrapAt = 3; p.autoScrapKeep = [];
    const d1 = makePiece(w.rng, { slot: 'weapon', tier: newT, cls, how: 'drop' }), d2 = makePiece(w.rng, { slot: 'weapon', tier: newT, cls, how: 'drop' });
    d1.rarity = d2.rarity = 0; d1.field = d2.field = false;
    const worth1 = w.worthWorking(d1);
    const took1 = w.autoScrapNew(d1); if (!took1) p.bag.push(d1);
    ok(!worth1 || !took1, `${cls} ${L}: auto-scrap keeps a picked-up piece worth working`);
    const took2 = w.autoScrapNew(d2);
    const s1 = w.gearWorked(d1), s2 = w.gearWorked(d2);
    ok(took1 || took2 || (s1 && s2 && s2.score > s1.score), `${cls} ${L}: and a second of that level goes unless it is the better of the two, one to work on being enough`);
    // a bag of such pieces: one a slot is marked (the best once worked), and the Scrap button takes the rest
    {
      const many = [0, 1, 2, 3].map(() => { const it = makePiece(w.rng, { slot: 'weapon', tier: newT, cls, how: 'drop' }); it.field = false; return it; });
      p.bag = many.slice(); w.recalcStats();
      const picks = w.anvilPicks(), candidates = many.filter((it) => !(w.gearGain(it) > 0.0005) && w.worthWorking(it));
      ok(Object.keys(picks).length <= 1 && (candidates.length === 0) === !('weapon' in picks), `${cls} ${L}: of four pieces to work on, one is marked`, JSON.stringify(picks));
      if ('weapon' in picks) {
        const pick = p.bag[picks.weapon], top = Math.max(...candidates.map((it) => w.gearWorked(it).score));
        ok(w.gearWorked(pick).score === top, `${cls} ${L}: the best of them once worked`);
        w.command({ type: 'scrap', keep: [] }); w.runCommands();
        ok(p.bag.includes(pick) && candidates.every((it) => it === pick || !p.bag.includes(it) || w.itemWorth(it) > w.itemWorth(p.equipped.weapon)), `${cls} ${L}: and the Scrap button keeps that one and takes the others`, `${p.bag.length} left`);
      }
      p.bag = [];
    }
    p.autoScrapAt = null; p.bag = [];
  }
}
// (2.25.0) "Equip every upgrade" with two levels' sets about: one piece at a time, each measured with the earlier ones
// on. Before, it picked for every slot against the hero as they stood and wore them all together: with a helm of one
// set and a chest of the other, each was better changed given the other, both were changed, and the next press changed
// both back (2 of 400 such bags went round in circles on 2.24.1, each press costing up to 2.5% Combat Power; a
// Berserker in the progression observatory swapped a cap and a vest every half second for ten minutes).
{
  const { makePiece } = await import('../src/sim/gear.js');
  let circles = 0, lower = 0, n = 0, moved = 0;
  for (const cls of ['warrior', 'mage', 'archer', 'rogue']) for (const [L, a, b] of [[90, 70, 90], [100, 90, 100], [120, 100, 120], [50, 30, 50]]) {
    const w = new World({ seed: 3, mode: 'explore', cls, save: realmHero({ cls, level: L, seed: 5 }) }), p = w.player;
    for (let trial = 0; trial < 25; trial++) {
      p.bag = [];
      for (const slot of ['weapon', 'helm', 'chest', 'boots', 'ring']) { // each slot wears one level's piece and often has the other's in the bag
        const up = w.rng() < 0.5, x = makePiece(w.rng, { slot, tier: up ? b : a, cls, how: 'quest' }), y = makePiece(w.rng, { slot, tier: up ? a : b, cls, how: 'quest' });
        x.plus = 5; y.plus = w.rng() < 0.75 ? 5 : 0; p.equipped[slot] = x; if (w.rng() < 0.8) p.bag.push(y);
      }
      w.recalcStats(); n++;
      const seen = [];
      for (let press = 0; press < 6; press++) {
        const before = steadyRatings(w).cp;
        w.command({ type: 'autoEquip' }); w.runCommands();
        if (steadyRatings(w).cp < before - 1) lower++;
        const sig = Object.values(p.equipped).map((it) => it.id).join(',');
        if (press === 0 && seen.length === 0 && steadyRatings(w).cp > before) moved++;
        if (seen.length && seen[seen.length - 1] !== sig) { circles++; break; } // anything at all changed on a later press
        seen.push(sig);
      }
    }
  }
  ok(circles === 0, 'Equip every upgrade: after the first press, no later press changes anything', `${circles}/${n}`);
  ok(lower === 0, 'Equip every upgrade: no press ever lowers Combat Power', `${lower}`);
  ok(moved > n / 10, 'and the bags were ones where it had something to do', `${moved}/${n}`);
}
console.log(`gearworth: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
