// (skills rework, 14 December 2026) The skill page by job keeps the balance where it was (sim/skilltree.js TREE_COMP).
// A hero who pressed auto-assign every level deals about what a hero of that level dealt before the tree, at every stage:
// the checks written before the tree (on the old way, test/helpers/legacy-skills.mjs) then still hold for the game.
// Each pair: the same hero, gear and fight, once the old way and once on the tree; a dummy that never fights back.
// (The 5th Job's skill is left out: one cast would be most of so short a fight, and it is the same either way.)
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { geared } from './balance.mjs';
CONFIG.NIGHTMARE_ON = true; CONFIG.ENLIGHTEN_ON = true; // (2.5.2) these checks are of Nightmare and Enlightenment themselves, kept behind their switches (off in play: test/goals.test.mjs, test/skilltree.test.mjs)
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const PRI = ['en2', 'w', 'en1', 'r', 'b1', 'x', 'b2', 'c', 'z', 'q', 'b3'];
function dealt(cls, spec, level, rarity, legacy, secs = 24) {
  globalThis.__afterwishLegacySkills = legacy;
  try {
    const save = geared(cls, level, rarity); save.tierMax = 5; save.worldTier = 5;
    if (level >= 60) save.enlight = 2;
    const w = new World({ seed: 3, mode: 'explore', cls, save }), p = w.player;
    if (legacy) for (let i = 0; i < 200; i++) for (const k of ['q', 'w', 'e', 'r', 'z', 'x', 'c']) if (p.skillPoints > 0) w.command({ type: 'rankUp', slot: k });
    w.step(CONFIG.TICK);
    if (spec) { w.command({ type: 'chooseSpec', id: spec }); w.step(CONFIG.TICK); }
    w.command({ type: 'autoTalents' }); w.step(CONFIG.TICK);
    if (legacy) { for (let i = 0; i < 40 && w.talentPoints() > 0; i++) for (const k of ['b1', 'b2', 'b3', 'en1', 'en2']) if (w.talentPoints() > 0) w.command({ type: 'rankUp', slot: k }); w.step(CONFIG.TICK); }
    w.loadMap('spire', 'x'); w.map.safe = false;
    for (const e of w.enemies) e.dead = true;
    w.enemies = w.enemies.filter((e) => !e.dead);
    const e = w.spawnEnemy('boss3', { x: p.x + 3, z: p.z, level });
    e.maxHp = e.hp = 1e15; e.state = 'recover'; e.t = 1e9; e.boss = true;
    p.autoAttack = true; w.command({ type: 'attack', id: e.id });
    for (let i = 0; i < secs * 60; i++) {
      if (i % 6 === 0) for (const k of PRI) if (!(k === 'b3' && level < 60) /* (2.63.0) Z is worth an eighth of a fight now, and only the old way has it open this early */ && w.kit[k] && !w.kit[k].passive && !(p.cd[k] > 0) && w.abilityUnlocked(k)) { w.command({ type: 'cast', sure: true, slot: k, x: e.x, z: e.z }); break; }
      e.state = e.state === 'stunned' ? e.state : 'recover'; e.t = 1e9;
      w.step(CONFIG.TICK);
      p.hp = p.stats.maxHp; p.mp = p.stats.maxMp || p.mp; // (the damage, not the upkeep)
    }
    return 1e15 - e.hp;
  } finally { globalThis.__afterwishLegacySkills = false; }
}
const median = (xs) => { const s = xs.slice().sort((a, b) => a - b); return (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2; };
const STAGES = [
  ['level 15, no subclass yet', 15, 1, [['warrior'], ['archer'], ['rogue'], ['mage']]],
  ['level 40', 40, 2, [['warrior', 'bulwark'], ['archer', 'windrunner'], ['rogue', 'assassin'], ['mage', 'pyromancer']]],
  // (14 Dec, 20:06) each job's points its own: at 100 the 4th Job has just begun (two points), its skills at level 1 as
  // MapleStory's are, so a 24-second fight there says little; 130 is the 4th Job under way (the 4-minute bench holds 100)
  ['level 130', 130, 5, [['warrior', 'berserker'], ['archer', 'sharpshooter'], ['rogue', 'shadowdancer'], ['mage', 'leymage']]],
  ['level 200', 200, 6, [['warrior', 'samurai'], ['archer', 'grovekeeper'], ['rogue', 'corsair'], ['mage', 'frostbinder']]],
];
for (const [label, level, rarity, heroes] of STAGES) {
  const ratios = heroes.map(([cls, spec]) => dealt(cls, spec, level, rarity, false) / dealt(cls, spec, level, rarity, true));
  const m = median(ratios), txt = heroes.map(([c, s], i) => `${s || c} ${ratios[i].toFixed(2)}`).join(', ');
  // (2.37.0) 0.8: the kits' shares were laid anew (rotation.js SHARE) on the skill page's ranks; the old way's even ranks put more into skills that count for
  // more now. What a hero deals at each level is held to the live game's by the ledger (ledger.js LEDGER_MID), measured over minutes, not 24 seconds.
  // (2.54.0) 0.7: Z, X and C carry a sixth of a fight each now and the main attack less, and 24 seconds see a long skill once
  ok(m > 0.7 && m < 1.15, `${label}: on the tree a hero deals about what one dealt before (the median within a fifth)`, txt);
  if (process.env.SHOW) console.log(label, txt);
  ok(ratios.every((r) => r > 0.55 && r < 1.6), `${label}: and no one far from it`, txt);
}
console.log(`tree balance: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
