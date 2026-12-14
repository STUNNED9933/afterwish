// (gear rework) The gear model: tiers, base stats, flames and rarity from them, set effects. sim/gear.js
//   node test/gear.test.mjs
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import { GEAR_TIERS, tierFor, makePiece, pieceStats, baseStats, rollFlames, flamePool, FLAMES, flameScore, rarityOfScore, RARITY_AT, setEffect, setEffects, classBound, weaponAtk, refresh, GEAR_SETS, MAX_FLAME_TIER } from '../src/sim/gear.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };
const rngOf = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };

// ---- tiers
ok(GEAR_TIERS.join() === '10,30,50,70,90,100,120,140,160,180,200' && GEAR_TIERS.every((t) => GEAR_SETS[t]), 'eleven tiers, each its own set');
ok(tierFor(1) === 10 && tierFor(29) === 10 && tierFor(30) === 30 && tierFor(139) === 120 && tierFor(250) === 200, 'a hero wears the highest tier at or below their level');
ok(GEAR_TIERS.every((t, i) => i === 0 || weaponAtk(t) > weaponAtk(GEAR_TIERS[i - 1])), 'every tier\'s weapon is stronger than the last');

// ---- who can wear what
ok(classBound('weapon', 10) && !classBound('helm', 90) && classBound('helm', 100) && !classBound('ring', 200), 'weapons are a class\'s own; armor from 100; rings fit everyone');
{
  const all = baseStats('chest', 50, null), war = baseStats('chest', 120, 'warrior'), mage = baseStats('chest', 120, 'mage');
  ok(all.str && all.dex && all.int && all.luk, 'an all-class piece gives all four stats', JSON.stringify(all));
  ok(war.str && war.dex && !war.int && mage.int && mage.luk && !mage.str, 'a class piece gives its class\'s two', JSON.stringify([war, mage]));
}

// ---- stats only: nothing on gear rolls crit, attack speed, haste or move speed
{
  const banned = ['crit', 'as', 'haste', 'ms', 'critDmg'];
  ok(!Object.keys(FLAMES).some((k) => banned.includes(k)), 'no flame is crit, attack speed, haste or move speed');
  const rng = rngOf(7);
  let worst = 0;
  for (let i = 0; i < 400; i++) {
    const p = makePiece(rng, { slot: ['weapon', 'helm', 'chest', 'boots', 'ring'][i % 5], tier: GEAR_TIERS[i % 11], cls: ['warrior', 'archer', 'rogue', 'mage'][i % 4], boss: i % 3 === 0 });
    for (const k of ['crit', 'as', 'haste', 'critDmg']) if (p.stats[k]) worst++;
  }
  ok(worst === 0, '400 pieces of every kind: none gives crit, attack speed or haste', worst);
}

// ---- flames and rarity
{
  const rng = rngOf(11);
  const boss = Array.from({ length: 300 }, () => makePiece(rng, { slot: 'weapon', tier: 160, cls: 'archer', boss: true }));
  const plain = Array.from({ length: 300 }, () => makePiece(rng, { slot: 'helm', tier: 50 }));
  ok(boss.every((p) => p.flames.length === 4 && p.flames.every((f) => f.t >= 3 && f.t <= MAX_FLAME_TIER)), 'boss gear: always four lines, tiers 3 to 7');
  ok(plain.every((p) => p.flames.length >= 1 && p.flames.length <= 4 && p.flames.every((f) => f.t >= 1 && f.t <= 5)), 'other gear: one to four lines, tiers 1 to 5');
  ok([...boss, ...plain].every((p) => new Set(p.flames.map((f) => f.k)).size === p.flames.length && p.flames.every((f) => flamePool(p.slot).includes(f.k))), 'never the same line twice, and only lines the slot can carry');
  ok(plain.every((p) => !p.flames.some((f) => FLAMES[f.k].weapon)), 'boss damage, damage % and weapon Attack only on weapons');
  ok([...boss, ...plain].every((p) => p.rarity === Math.min(p.boss ? 6 : 4, rarityOfScore(flameScore(p)))), 'rarity is the flame score (up to Legendary unless it is boss gear)');
  // (round 4) the score counts what the class uses: a warrior's weapon with four lines of INT and LUK scores less than one with Attack and STR
  { const a = makePiece(rngOf(3), { slot: 'weapon', tier: 160, cls: 'warrior', boss: true }), b = makePiece(rngOf(3), { slot: 'weapon', tier: 160, cls: 'warrior', boss: true });
    a.flames = [{ k: 'int', t: 7 }, { k: 'luk', t: 7 }, { k: 'intluk', t: 7 }, { k: 'hp', t: 3 }]; b.flames = [{ k: 'watk', t: 5 }, { k: 'str', t: 5 }, { k: 'boss', t: 5 }, { k: 'hp', t: 3 }];
    refresh(a); refresh(b); ok(flameScore(a) === 1.5 && flameScore(b) === 16.5 && b.rarity > a.rarity, 'the flame score counts only what the class uses', `${flameScore(a)} ${flameScore(b)}`); }
  const mean = (a) => a.reduce((s, p) => s + p.rarity, 0) / a.length;
  ok(mean(boss) > mean(plain) + 1.5, 'boss gear shows a better colour on the whole', `${mean(boss).toFixed(2)} vs ${mean(plain).toFixed(2)}`);
  ok(!plain.some((p) => p.rarity >= 5) && boss.some((p) => p.rarity >= 5), 'Ancient and up: only on boss gear', boss.filter((p) => p.rarity === 6).length + ' Immortal of 300');
  ok(rarityOfScore(28) === 6 && rarityOfScore(20) === 5 && rarityOfScore(0) === 0 && RARITY_AT.length === 7, 'a perfect boss piece is Immortal');
  const p = boss[0], before = JSON.stringify(p.flames);
  p.flames = rollFlames(rng, p, 'starfire'); refresh(p);
  ok(JSON.stringify(p.flames) !== before && p.rarity === rarityOfScore(flameScore(p)), 'rerolled: new flames, and its colour follows');
}

// ---- set effects
{
  ok(Object.keys(setEffect(160, 1)).length === 0 && setEffect(160, 2).atk > 0 && setEffect(160, 5).atk > setEffect(160, 4).atk && setEffect(160, 4).atk > setEffect(160, 2).atk, 'set effects grow from 2 to 5 pieces');
  ok(setEffect(160, 5).crit > 0 && setEffect(160, 5).boss >= 20 && setEffect(160, 5).ied === 10, 'the full set: boss damage, ignore-defence, and a little crit');
  ok(setEffect(200, 5).atk > 0.4 * weaponAtk(200) && setEffect(200, 5).atk < 0.5 * weaponAtk(200), 'a full set is worth about 0.45 of its weapon in Attack (MapleStory: most of a set\'s strength)');
  const rng = rngOf(3), eq = {};
  for (const slot of ['weapon', 'helm', 'chest', 'boots']) eq[slot] = makePiece(rng, { slot, tier: 120, cls: 'rogue' });
  eq.ring = makePiece(rng, { slot: 'ring', tier: 100 });
  const S = setEffects(eq);
  ok(S.counts[120] === 4 && S.counts[100] === 1 && S.stats.atk === setEffect(120, 4).atk, 'pieces count by tier: four of 120 give its four-piece effect');
}

// ---- the wearer's Attack
{
  const ring = makePiece(rngOf(5), { slot: 'ring', tier: 100 });
  const mage = pieceStats(ring, 'mage'), war = pieceStats(ring, 'warrior');
  ok(mage.sp > 0 && !mage.ad && war.ad > 0 && !war.sp, 'a ring\'s Attack is Magic Attack on a mage, Attack on anyone else');
}

console.log(`${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
