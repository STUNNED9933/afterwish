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
console.log(`gearworth: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
