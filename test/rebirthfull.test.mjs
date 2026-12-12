// (1.81) Ko Ko: "improve the rebirth compensations greatly (make it at most 2 rebirth to max everything)". Two rebirths
// fill every perk, the account's EXP, the Wishkeep's faith from rebirths, the four weapon glows and the Ember the deepest
// Depth asks for; a hero reborn before gets what the new rules owe its first two lives.
//   node test/rebirthfull.test.mjs
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { REBIRTH, REBIRTH_FULL, PERKS, PERK_IDS, PERK_TOTAL, rebirthSave, expMult, rebirthGlows } from '../src/sim/rebirth.js';
import { DEEP, DEPTH_IDS } from '../src/sim/endgame.js';
import { KEEP } from '../src/sim/wishkeep.js';
import { starterWeapon } from '../src/sim/items.js';
import { geared } from './balance.mjs';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };

// ---- two lives, from nothing
{
  const save = Object.assign(geared('warrior', 100, 1), { bossKills: { boss3: 1 }, quests: { unmade: { s: 'done', n: 1 } } });
  const one = rebirthSave(save, starterWeapon);
  ok(one.rebirth.n === 1 && one.rebirth.marks >= REBIRTH.base && one.rebirth.marks * REBIRTH_FULL >= PERK_TOTAL, 'one rebirth: half of every perk at its cap (or more)', `${one.rebirth.marks} of ${PERK_TOTAL}`);
  ok(['dawn', 'thrice'].every((g) => one.glows.includes(g)) && one.glow, 'two weapon glows at the first');
  ok(one.rebirth.ember >= DEEP.emberFloor, 'and Ember well past Depth VI');
  const again = Object.assign(JSON.parse(JSON.stringify(one)), { level: 100, bossKills: { boss3: 1 } });
  const two = rebirthSave(again, starterWeapon);
  ok(two.rebirth.marks >= PERK_TOTAL, 'two rebirths: Starmarks for every perk to its cap', `${two.rebirth.marks} of ${PERK_TOTAL}`);
  ok(['dawn', 'thrice', 'evermore', 'eternal'].every((g) => two.glows.includes(g)), 'and all four glows');
  ok(two.rebirth.ember + 8 >= Math.max(...DEPTH_IDS.map((d) => DEEP.depths[d].ember)), 'and, with The Breath Below, the Ember of the deepest Depth');
  // spend them all
  const w = new World({ seed: 5, mode: 'explore', cls: 'warrior', save: two });
  for (const id of PERK_IDS) for (let i = 0; i < PERKS[id].max; i += 10) w.command({ type: 'rebirthPerk', id, n: 10 }); // (ten at a time, as Shift + click)
  w.runCommands();
  const full = PERK_IDS.filter((id) => (w.player.rebirth.perks[id] || 0) === PERKS[id].max);
  ok(full.length === PERK_IDS.length, 'every perk bought to its cap after two lives', `${full.length} of ${PERK_IDS.length}; ${w.player.rebirth.marks} left`);
}
// ---- the account: EXP and the Wishkeep's faith full at the second
{
  ok(expMult({ perks: {} }, 2) - 1 === REBIRTH.acctExpMax && expMult({ perks: {} }, 1) - 1 < REBIRTH.acctExpMax, "the account's EXP: full at the second rebirth on any hero");
  ok(KEEP.start.perRebirth * 2 >= KEEP.start.rebirthMax, "the Wishkeep's faith from rebirths: full at the second");
  ok(rebirthGlows(2).length === 4 && rebirthGlows(1).length === 2 && rebirthGlows(0).length === 0, 'glows: two at each of the first two rebirths');
}
// ---- a hero reborn before (the old rules: 10 Starmarks and up to 45 Ember a life)
{
  const old = Object.assign(geared('rogue', 60, 2), { rebirth: { n: 3, marks: 4, earned: 96, perks: { starborn: 30, study: 10 }, ember: 70 }, glows: ['dawn', 'thrice'] });
  const w = new World({ seed: 9, mode: 'explore', cls: 'rogue', save: old });
  const rb = w.player.rebirth;
  ok(rb.earned === 2 * REBIRTH.base && rb.marks === 4 + (2 * REBIRTH.base - 96), 'reborn three times before: made up to what two lives give now', `${rb.marks} to spend, ${rb.earned} earned`);
  ok(rb.perks.starborn === 30 && rb.perks.study === 10, 'the perks it bought are kept');
  ok(rb.ember === 2 * DEEP.emberFloor, 'its Ember made up too');
  ok(['evermore', 'eternal'].every((g) => w.player.glows.includes(g)), 'and the glows it is owed');
  w.step(CONFIG.TICK);
  const ev = w.events.find((e) => e.type === 'rebirthOwed');
  ok(ev && ev.marks === 2 * REBIRTH.base - 96 && ev.ember === 2 * DEEP.emberFloor - 70, 'it is told, once', JSON.stringify(ev || null));
  const back = new World({ seed: 9, mode: 'explore', cls: 'rogue', save: JSON.parse(JSON.stringify(w.toSave())) });
  back.step(CONFIG.TICK);
  ok(back.player.rebirth.earned === rb.earned && back.player.rebirth.marks === rb.marks && !back.events.some((e) => e.type === 'rebirthOwed'), 'and only once: loading again gives nothing more');
  const one = new World({ seed: 9, mode: 'explore', cls: 'rogue', save: Object.assign(geared('rogue', 60, 2), { rebirth: { n: 1, marks: 0, earned: 25, ember: 20 } }) });
  ok(one.player.rebirth.marks === REBIRTH.base - 25 && one.player.rebirth.ember === DEEP.emberFloor, 'reborn once before: made up to one life now');
  const none = new World({ seed: 9, mode: 'explore', cls: 'rogue', save: Object.assign(geared('rogue', 60, 2), { rebirth: { n: 0, marks: 0, earned: 0, ember: 8 } }) });
  ok(none.player.rebirth.marks === 0 && none.player.rebirth.ember === 8, 'never reborn: nothing to make up');
  const rich = new World({ seed: 9, mode: 'explore', cls: 'rogue', save: Object.assign(geared('rogue', 60, 2), { rebirth: { n: 2, marks: 7, earned: 500, ember: 200 } }) });
  ok(rich.player.rebirth.marks === 7 && rich.player.rebirth.ember === 200, 'one already past it is left as it is');
}
console.log(`rebirthfull: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
