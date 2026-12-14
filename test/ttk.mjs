// (1.14.2) How fast a hero of each level kills the ordinary enemies of a map of that level: hits and seconds.
// node test/ttk.mjs [class]   (a geared hero of the level, subclass and talents from 15, skills ranked; the enemy stands still)
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { MAPS } from '../src/sim/maps.js';
import { SPECS } from '../src/sim/talents.js';
import { geared } from './balance.mjs';
const MAPOF = [[1, 'greenwood'], [10, 'fen'], [20, 'ridge'], [30, 'keep'], [40, 'frost'], [50, 'dunes'], [60, 'hollow'], [70, 'spire'], [80, 'maw'], [90, 'sanctum']];
const LEVELS = (process.env.LEVELS || '3,8,14,20,30,45,60,75,90').split(',').map(Number);
const classes = process.argv[2] ? [process.argv[2]] : ['warrior', 'archer', 'rogue', 'mage'];
function measure(cls, level) {
  const map = MAPOF.filter(([l]) => l <= level).pop()[1];
  const w = new World({ seed: 7, mode: 'explore', cls, save: geared(cls, level, level < 20 ? 1 : level < 50 ? 2 : 3) });
  const p = w.player;
  for (let i = 0; i < 200; i++) for (const k of ['q', 'w', 'e', 'r', 'z', 'x', 'c'] /* (skills rework) each its own level */) if (p.skillPoints > 0) w.command({ type: 'rankUp', slot: k });
  w.step(CONFIG.TICK);
  if (level >= CONFIG.SPEC_LEVEL) { const sp = Object.keys(SPECS).find((s) => SPECS[s].cls === cls); w.command({ type: 'chooseSpec', id: sp }); w.step(CONFIG.TICK); w.command({ type: 'autoTalents' }); w.step(CONFIG.TICK); }
  w.loadMap(map, MAPS[map].portals[0].to);
  const foes = w.enemies.filter((e) => !e.def.boss && !e.elite && !e.rare).slice(0, 6);
  const out = [];
  const ranged = w.basic.range > 5;
  for (const e of foes) {
    for (const o of w.enemies) if (o !== e) { o.x = o.px = p.x + 300; o.z = o.pz = p.z + 300; o.state = 'recover'; o.t = 1e9; }
    p.hp = p.stats.maxHp; for (const k in p.cd) p.cd[k] = 0;
    e.x = e.px = p.x + (ranged ? 6 : 2); e.z = e.pz = p.z; e.state = 'recover'; e.t = 1e9;
    let hits = 0, t = 0, dealt = 0;
    const hp0 = e.maxHp;
    if (process.env.RATE) { e.hp = e.maxHp = 1e15; }
    while (!e.dead && t < (process.env.RATE ? 2 : 30)) {
      if (p.targetId !== e.id) w.command({ type: 'attack', id: e.id });
      for (const k of ['q', 'w', 'e']) if (p.cd[k] <= 0 && w.abilityUnlocked(k)) { w.command({ type: 'cast', slot: k, x: e.x, z: e.z }); break; }
      w.step(CONFIG.TICK); t += CONFIG.TICK;
      for (const ev of w.events) if (ev.type === 'damage' && ev.who === 'enemy' && ev.id === e.id) { hits++; dealt += ev.amount || 0; }
      w.events.length = 0;
      e.state = 'recover'; e.t = 1e9;
      p.hp = p.stats.maxHp;
    }
    out.push({ hits, t, rate: dealt / 2 / hp0 });
  }
  out.sort((a, b) => a.t - b.t);
  const mid = out[Math.floor(out.length / 2)] || { hits: 0, t: 0 };
  return { map, hits: mid.hits, t: mid.t, rate: mid.rate, hp: Math.round(foes[0] ? foes[0].maxHp : 0) };
}
for (const cls of classes) {
  console.log(cls.padEnd(8), LEVELS.map((l) => { const m = measure(cls, l); return process.env.RATE ? `L${l}:${m.rate.toFixed(1)}` : `L${l}:${m.hits}h/${m.t.toFixed(1)}s`; }).join('  '));
}
