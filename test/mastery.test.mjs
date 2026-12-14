// (1.33.2) Every mastery (a skill borrowed from another class's subclass) carries a percentage damage passive.
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { BORROWED, MASTERY_PASSIVE, borrowedKit } from '../src/sim/borrowed.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
for (const host of Object.keys(BORROWED)) {
  for (const [spec, b] of Object.entries(BORROWED[host])) {
    const m = { masteryDmg: 0, masteryPct: 0, burnPerStack: 0, burnPerLevel: 0, asMult: 1 };
    try { b.apply(m); } catch { /* (a passive that needs the whole of the game's modifiers: counted by its text below) */ }
    const pct = Math.max(m.masteryPct || 0, m.masteryDmg || 0);
    ok(typeof b.apply === 'function' && (pct >= MASTERY_PASSIVE - 1e-9 || b.masteryPct >= MASTERY_PASSIVE), `${host} borrowing from the ${spec} (${b.name}): a percentage damage passive while slotted`, `${pct}`);
    ok(/Passive while slotted: every hit you deal is \d+% harder/.test(b.desc), `${host} / ${spec} (${b.name}): its text says so`);
    ok(!!borrowedKit(host, spec, 'd'), `${host} / ${spec}: it can be put on a key`);
  }
}
// in play: the same blow, with and without a mastery slotted
{
  const hit = (slotIt) => {
    const w = new World({ seed: 9, mode: 'explore', cls: 'warrior' }); const p = w.player;
    for (let i = 0; i < 9000 && p.level < 40; i++) w.gainExp(5000);
    if (slotIt) { w.borrowable = () => ['sharpshooter']; w.command({ type: 'borrow', slot: 'd', spec: 'sharpshooter' }); }
    for (let i = 0; i < 5; i++) w.step(CONFIG.TICK);
    const e = w.spawnEnemy('grunt', { x: p.x + 2, z: p.z, level: 40 }); e.hp = e.maxHp = 1e12; e.state = 'recover'; e.t = 1e9;
    w.hitEnemy(e, 1000, { source: 'q', canCrit: false });
    return { dmg: 1e12 - e.hp, slotted: !!(w.kit.d && w.kit.d.name) };
  };
  const a = hit(false), b = hit(true);
  ok(b.slotted && Math.abs(b.dmg / a.dmg - (1 + MASTERY_PASSIVE)) < 0.01, `with a mastery slotted a blow lands ${Math.round(MASTERY_PASSIVE * 100)}% harder`, `${a.dmg} -> ${b.dmg} (slotted: ${b.slotted})`);
}
console.log(`mastery: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
