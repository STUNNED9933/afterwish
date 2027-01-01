// (1.33) The skills' keys: the layout Ko Ko chose, the menu's rebinding, and the skills that sit on them.
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import { BAR_TOP, BAR_BOTTOM, BAR_BIG, SKILL_SLOTS, DEFAULT_SKILL_KEYS, RESERVED_KEYS, skillKeys, keyToSlot, rebind, keyed, setCurrentKeys } from '../src/ui/skillkeys.js';
import { CLASSES, CLASS_IDS } from '../src/sim/classes.js';
import { CLASS_SLOTS, CLASS_SKILLS, CLASS_SKILL_LEVELS } from '../src/sim/classskills.js';
import { World } from '../src/sim/world.js';
import './helpers/jobs.mjs'; // (1.91) heroes built here have taken the First Job
import { CONFIG } from '../src/config.js';

let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const TICK = CONFIG.TICK;

// the layout: quick skills on Q W E R, stronger ones on A S D F, the ultimate on T
ok(BAR_TOP.map((s) => DEFAULT_SKILL_KEYS[s]).join('') === 'qwer', 'the top row of the bar is on Q W E R');
ok(BAR_BOTTOM.map((s) => DEFAULT_SKILL_KEYS[s]).join('') === 'as', 'the stronger class skills are on A and S');
ok(DEFAULT_SKILL_KEYS.d === 'g' && DEFAULT_SKILL_KEYS.f === 'h', '(1.35) the masteries are on G and H, apart');
ok(DEFAULT_SKILL_KEYS[BAR_BIG] === 't', 'the ultimate is on T');
ok(new Set(Object.values(DEFAULT_SKILL_KEYS)).size === SKILL_SLOTS.length, 'no two skills share a key');
ok(Object.values(DEFAULT_SKILL_KEYS).every((k) => !RESERVED_KEYS.has(k)), 'no skill sits on a key kept for something else');
ok(CLASS_SLOTS.every((s) => SKILL_SLOTS.includes(s)), 'every class skill has a key');

// what is on them: for every class, the resting row comes back fast and the row below it slower, the ultimate slowest
for (const cls of CLASS_IDS) {
  const kit = CLASSES[cls].abilities;
  const top = BAR_TOP.map((s) => kit[s]), big = kit[BAR_BIG];
  ok(top.every((d) => d && d.cd > 0), `${cls}: a skill on each of Q W E R`, top.map((d) => d && d.name).join(', '));
  const quick = [kit.q, kit.z, kit.x];
  const slow = cls === 'mender'; // (Ko Ko, 26 Dec, of healers: "or less apm heavy": fewer presses, so hers come back a little slower, and the two rows sit closer)
  ok(quick.every((d) => d.cd <= (slow ? 8 : 6)), `${cls}: Q, W and R hold skills that come back within 6 seconds`, quick.map((d) => `${d.name} ${d.cd}`).join(', '));
  const strong = [kit.w, kit.c];
  ok(strong.every((d) => d.cd >= (slow ? 6 : 8) && d.cd <= 20), `${cls}: A and S hold the stronger skills (8 to 20 seconds)`, strong.map((d) => `${d.name} ${d.cd}`).join(', '));
  ok(big.cd >= 25 && [...top, ...strong].every((d) => d.cd < big.cd), `${cls}: the ultimate has the longest cooldown`, String(big.cd));
  // the third class skill: locked before its level, cast after it, and hurting what it reaches
  const w = new World({ seed: 5, mode: 'explore', cls });
  const p = w.player;
  ok(!w.abilityUnlocked('x'), `${cls}: ${kit.x.name} is locked at level 1`);
  for (let i = 0; i < 5000 && p.level < CLASS_SKILL_LEVELS.x - 1; i++) w.gainExp(200);
  ok(p.level === CLASS_SKILL_LEVELS.x - 1 && !w.abilityUnlocked('x'), `${cls}: ...and still locked a level before`);
  for (let i = 0; i < 5000 && p.level < CLASS_SKILL_LEVELS.x; i++) w.gainExp(200);
  ok(w.abilityUnlocked('x') && (CLASS_SKILLS[cls] || kit).x.unlock === CLASS_SKILL_LEVELS.x, `${cls}: ${kit.x.name} opens at level ${CLASS_SKILL_LEVELS.x}`);
  const e = w.spawnEnemy('grunt', { x: p.x + 2.5, z: p.z, level: 15 });
  e.hp = e.maxHp = 1e9; e.state = 'recover'; e.t = 1e9;
  w.command({ type: 'cast', sure: true, slot: 'x', x: e.x, z: e.z });
  let low = e.hp, cd = 0; for (let i = 0; i < 90; i++) { w.step(TICK); low = Math.min(low, e.hp); cd = Math.max(cd, p.cd.x); } // (2.68.0) as it goes: an enemy in Haven heals once it is let be
  ok(low < e.maxHp && cd > 0, `${cls}: ${kit.x.name} hits what is in front of it and goes on cooldown`, `${e.maxHp - low} damage, cd ${cd.toFixed(1)}`);
}

// the player's own keys
{
  const keys = skillKeys(undefined);
  ok(JSON.stringify(keys) === JSON.stringify(DEFAULT_SKILL_KEYS), 'with nothing saved, the keys are the usual ones');
  const a = rebind(keys, 'x', 'u');
  ok(a.ok && a.keys.x === 'u' && !a.swapped && keyToSlot(a.keys).u === 'x' && !keyToSlot(a.keys).r, 'a skill moves to a free key');
  ok(['b1', 'b2', 'b3'].map((k) => DEFAULT_SKILL_KEYS[k]).join('') === 'dfz', '(1.41.1) the subclass\'s book is on D, F and Z: F holds a skill, and the bar reads Q W E R, A S D F, Z X C V');
  const b = rebind(keys, 'q', 'w');
  ok(b.ok && b.keys.q === 'w' && b.keys.z === 'q' && b.swapped === 'z', 'a key another skill is on: the two trade places');
  for (const k of [' ', 'escape', 'tab', '1', 'v', 'i', 'l']) ok(!rebind(keys, 'q', k).ok, `a skill cannot take ${k === ' ' ? 'Space' : k}`);
  ok(skillKeys({ q: 'escape', w: 5, r: 'TT', x: 'Z' }).q === 'q' && skillKeys({ x: 'Z' }).x === 'z', 'a broken saved key falls back to the usual one; a good one is kept');
  const dup = skillKeys({ q: 'a' });
  ok(new Set(Object.values(dup).filter(Boolean)).size === Object.values(dup).filter(Boolean).length, 'two skills never end up on one key', JSON.stringify(dup));
}

// text that names a skill by its old letter follows the key
{
  setCurrentKeys(DEFAULT_SKILL_KEYS);
  ok(keyed('Press W again to shatter it early.') === 'Press A again to shatter it early.', 'the W skill reads as A');
  ok(keyed('<b class="W">Your R</b> and Q') === '<b class="W">Your T</b> and Q', 'only text changes, never a tag; Q stays Q');
  ok(keyed("the R's ranks") === "the T's ranks" && keyed('Rime Slash, Whirlwind, Eclipse') === 'Rime Slash, Whirlwind, Eclipse', 'names of skills are left alone');
  setCurrentKeys({ ...DEFAULT_SKILL_KEYS, q: 'q', w: 'w', e: 'e', r: 'r' });
  ok(keyed('Press W again') === 'Press W again', 'on the old keys nothing changes');
  setCurrentKeys(DEFAULT_SKILL_KEYS);
}

// (1.84) the bar opens row by row, as it reads (Q W E R, then A S D F, then Z X C V), for every class and subclass
{
  const { BAR_ROWS } = await import('../src/ui/skillkeys.js');
  const { SPECS } = await import('../src/sim/talents.js');
  const order = BAR_ROWS.flat();
  // (X and C open with their Enlightenments, not a level: kept as they were, as Ko Ko chose)
  const levels = (w) => order.filter((s) => w.kit[s] && typeof w.kit[s].unlock === 'number' && w.kit[s].type !== 'enl' && !s.startsWith('en')).map((s) => [DEFAULT_SKILL_KEYS[s] || s, w.kit[s].unlock]);
  const rising = (L) => L.every((x, i) => i === 0 || x[1] >= L[i - 1][1]);
  for (const cls of CLASS_IDS) {
    const w = new World({ seed: 1, mode: 'explore', cls });
    const L = levels(w);
    ok(rising(L) && L.slice(0, 6).map((x) => x[0]).join('') === 'qweras' && L[0][1] === 1, `${cls}: the bar opens row by row`, L.map((x) => x.join(' ')).join(', '));
    for (const sp of Object.keys(SPECS).filter((k) => SPECS[k].cls === cls)) {
      const v = new World({ seed: 1, mode: 'explore', cls, save: { level: 90, spec: sp } });
      const M = levels(v);
      if (!rising(M)) ok(false, `${cls} as ${sp}: the bar opens row by row`, M.map((x) => x.join(' ')).join(', '));
      else pass++;
    }
  }
}

{ // (1.84) a hero below 15 who had ranked A (it opened at 2 before): those points come back to spend
  const young = new World({ seed: 1, mode: 'explore', cls: 'warrior', save: { v: 2, rankV: 2, level: 8, ranks: { q: 2, w: 3, e: 1, r: 1 }, skillPoints: 1 } });
  ok(young.player.ranks.w === 1 && young.player.skillPoints === 3 && young.player.ranks.q === 2, 'below level 15: points spent on A come back', JSON.stringify([young.player.ranks, young.player.skillPoints]));
  const old = new World({ seed: 1, mode: 'explore', cls: 'warrior', save: { v: 2, rankV: 2, level: 30, ranks: { q: 2, w: 3, e: 1, r: 1 }, skillPoints: 1 } });
  ok(old.player.ranks.w === 3 && old.player.skillPoints === 22, 'from 15 up, its levels stay (skills rework: and its levels give their points, 28 by 30, less the 6 in them)', String(old.player.skillPoints));
}
console.log(`skill keys: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
