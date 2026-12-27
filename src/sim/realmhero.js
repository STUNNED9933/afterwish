// (2.12.0) The Test Realm's heroes (see sim/realm.js): a hero of any class, subclass and level, built the way a player
// of that level has one. Kept out of realm.js because it makes a World (world.js takes realm.js's methods).
//
// - Levels: earned one by one through gainExp, so every milestone gift, skill point, Iron Cache token and the job
//   advancement at its level come as they would.
// - Jobs: the 1st at 10, the 2nd and the subclass at 30, the 3rd at 60 (as the job quests give them).
// - Story: every main quest below the hero's level done (no rewards: the levels already paid for them), the next one
//   waiting to be taken, as a player who kept up with the story.
// - Skills: every point spent as Auto spends it (the skill page's own button), as the balance bot does.
// - Gear: `typical` keeps, for each slot, the best of the drops a player of that level would have seen (rolled from the
//   game's own drop odds, items a few levels below the hero's); `base` is the balance tests' Uncommon set; 0 to 6 a full
//   set of that rarity. Potions as a player of the level carries.
import { World } from './world.js';
import { SPECS } from './talents.js';
import { CONFIG } from '../config.js';
import { rollItem, RARITIES, SLOTS, itemScore } from './items.js';
import { USE } from './consumables.js';
import { QUESTS } from './story.js';
import { expToNext } from './defs.js';
import { sigilHeadStart } from './sigils.js';
import { LEDGER_RUNGS } from './ledger.js'; // (2.16.0) the 'fit' gear

/** The main story's quests, in the order a player meets them (each after the one it follows; the roots by level). */
export function storyChain() {
  const ids = Object.keys(QUESTS).filter((id) => (QUESTS[id].cat === 'main' || QUESTS[id].cat === 'story') && !QUESTS[id].retired);
  const set = new Set(ids), kids = {};
  for (const id of ids) { const a = QUESTS[id].after; if (a && set.has(a)) (kids[a] = kids[a] || []).push(id); }
  const roots = ids.filter((id) => !(QUESTS[id].after && set.has(QUESTS[id].after))).sort((a, b) => (QUESTS[a].level || 0) - (QUESTS[b].level || 0));
  const out = [], seen = new Set();
  const walk = (id) => { if (seen.has(id)) return; seen.add(id); out.push(id); for (const k of (kids[id] || []).sort((a, b) => (QUESTS[a].level || 0) - (QUESTS[b].level || 0))) walk(k); };
  for (const r of roots) walk(r);
  return out;
}

/** How many drops of a slot a player has had the pick of by this level (a stand-in, measured against play in the realm). */
export const seenDrops = (level) => Math.max(3, Math.min(20, 3 + Math.floor(level / 5)));

/** One slot's gear for a hero of this level, by the realm's gear choice. */
/** (2.16.8) The gear a player of a level wears, by band: rarity range, levels behind, enhancement (see realmGear). */
export const TYPICAL = [
  { to: 20, rar: [1, 2], lag: [0, 6], plus: 0 },
  { to: 40, rar: [2, 4], lag: [5, 12], plus: 5 },
  { to: 60, rar: [2, 5], lag: [5, 15], plus: 5 },
  { to: 100, rar: [3, 5], lag: [10, 25], plus: 5 },
  { to: 150, rar: [4, 5], lag: [5, 15], plus: 5 },
  { to: 999, rar: [5, 6], lag: [5, 15], plus: 7 },
];
export function realmGear(rng, cls, level, slot, gear = 'typical') {
  if (gear === 'fit') {
    // (2.16.0) the gear the balance is fitted on (sim/ledger.js LEDGER_RUNGS: the subclasses evened, the bosses' lengths
    // set): a full set of the rung's rarity at its enhancement
    let R = LEDGER_RUNGS[0];
    for (const x of LEDGER_RUNGS) if (level >= x.level - 5) R = x;
    const it = rollItem(rng, level, { minRarity: R.rarity, weights: RARITIES.map((_, i) => (i === R.rarity ? 1 : 0)), slot, cls });
    if (it && R.plus) { it.plus = R.plus; it.stars = Math.round(R.plus / 2); }
    return it;
  }
  if (gear === 'typical') {
    // (2.16.8) "Like a player", from a simulated playtest (the journey bot, a new hero to level 98 as the tracker leads:
    // tools /tmp/work/gearsim): what it wore was a little behind its level (10 to 25 levels), of higher rarity than the
    // drops alone (Mythic and Ancient from about 60) and at +5 from about 20. The best of the drops seen (as before) gave
    // about 60% of that hero's attack at 98: too little. Past 100 it follows the balance's own rungs, nudged down.
    const T = TYPICAL.find((t) => level < t.to) || TYPICAL[TYPICAL.length - 1];
    const rar = T.rar[0] + Math.floor(rng() * (T.rar[1] - T.rar[0] + 1));
    const il = Math.max(1, level - T.lag[0] - Math.floor(rng() * (T.lag[1] - T.lag[0] + 1)));
    const w = RARITIES.map((_, i) => (i === rar ? 1 : 0));
    let it = rollItem(rng, il, { minRarity: rar, weights: w, slot, cls });
    if (it && it.ilvl < level - 20) it = rollItem(rng, level, { minRarity: rar, weights: w, slot, cls }); // (item levels come in tiers: a lag of a few levels can drop a whole tier; never over 20 behind)
    if (it && T.plus) it.plus = T.plus; // (no stars: the simulated players had none)
    return it;
  }
  const r = gear === 'base' ? 1 : Math.max(0, Math.min(RARITIES.length - 1, Math.floor(Number(gear)) || 0));
  return rollItem(rng, level, { minRarity: r, weights: RARITIES.map((_, i) => (i === r ? 1 : 0)), slot, cls });
}

/** The best potion of each kind a provisioner sells at this level (as the balance tests carry them). */
function potions(level) {
  const best = (k) => ['1', '2', '3', '4'].map((n) => k + n).filter((id) => USE[id] && USE[id].level <= level).pop();
  return [{ id: best('hp'), n: 60 }, { id: best('mp'), n: 40 }].filter((u) => u.id);
}

/**
 * A test hero's save: { cls, spec, level, gear, story, seed }. Returns a save marked `testHero` (the server refuses one)
 * and `realm` (made in the Test Realm).
 */
export function realmHero({ cls = 'warrior', spec = null, level = 1, gear = 'typical', story = true, seed = 1 } = {}) {
  const L = Math.max(1, Math.min(CONFIG.MAX_LEVEL, Math.floor(Number(level)) || 1));
  const w = new World({ seed, mode: 'explore', cls, save: { v: 2, cls, level: 1 }, realm: {} });
  const p = w.player;
  const step = () => w.step(CONFIG.TICK);
  // jobs before the levels that need them, as the job quests come before the next stretch of levels
  w.realm.raw = true; // (each level's EXP exactly, as it is: sim/realm.js)
  for (let g = 0; p.level < L && g < 400; g++) w.gainExp(Math.max(1, expToNext(p.level) - (p.exp || 0)));
  w.realm.raw = false;
  // (Burning can carry a level or two past L in one go: back to the level asked for)
  if (p.level !== L) { p.level = L; p.exp = 0; w.recalcStats(); }
  if (L >= 10) p.job1 = true;
  if (L >= CONFIG.SPEC_LEVEL) {
    p.job2 = true;
    const sp = spec && SPECS[spec] && SPECS[spec].cls === cls ? spec : Object.keys(SPECS).find((s) => SPECS[s].cls === cls);
    if (sp) { w.command({ type: 'chooseSpec', id: sp }); step(); }
  }
  if (L >= 60) p.job3 = true;
  w.recalcStats();
  // skill points, as Auto spends them
  if (w.tree()) { w.command({ type: 'autoTalents' }); step(); }
  else for (let i = 0; i < 400 && p.skillPoints > 0; i++) for (const k of ['q', 'w', 'e', 'r', 'z', 'x', 'c']) if (p.skillPoints > 0) { w.command({ type: 'rankUp', slot: k }); step(); }
  if (p.ap && p.ap.free > 0) { w.command({ type: 'apAuto', on: true }); step(); }
  // story: the main quests below this level done, the rest not yet taken
  if (story) for (const id of storyChain()) if ((QUESTS[id].level || 1) < L || (QUESTS[id].level || 1) <= 1 && L > 1) p.quests[id] = { s: 'done', n: 1 };
  // gear
  let s = (seed * 2654435761 + L * 97) >>> 0;
  const rng = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (const slot of SLOTS) p.equipped[slot] = realmGear(rng, cls, L, slot, gear);
  w.recalcStats();
  p.hp = p.stats.maxHp; p.mp = p.stats.maxMp || p.mp;
  const save = w.toSave();
  save.sig = sigilHeadStart(L); // (2.77.3) what a player of the level has from the Deep's and Caelum's days: with none, every blow in Caelum was 1
  save.use = potions(L);
  save.testHero = true;
  save.realm = true;
  return save;
}
