// (1.25) How long the road's bosses take, against how tough the map's ordinary enemies are: a geared hero of the boss's
// level (subclass and talents from 15, skills ranked), the boss standing still, 20 s of attacks and skills.
// node test/boss-ttk.mjs [class]     GEAR=n overrides the gear tier (1..3); AT=level overrides the hero's level
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { MAPS } from '../src/sim/maps.js';
import { SPECS } from '../src/sim/talents.js';
import { geared } from './balance.mjs';
const ROAD = [['keep', 'boss'], ['hollow', 'boss2'], ['sanctum', 'boss3']];
const classes = process.argv[2] ? [process.argv[2]] : ['warrior', 'archer', 'rogue', 'mage'];
export function bossFight(cls, map, type, opts = {}) {
  const w0 = new World({ seed: 7, mode: 'explore', cls, save: geared(cls, 30, 1) });
  w0.loadMap(MAPS[map].lair || map, MAPS[map].lair ? map : MAPS[map].portals[0].to); // (1.38) the boss is in its own room
  const boss0 = w0.enemies.find((e) => e.type === type);
  const level = opts.level || (boss0 ? boss0.level : MAPS[map].level + 9);
  const gear = opts.gear || (level < 20 ? 1 : level < 50 ? 2 : 3);
  const w = new World({ seed: 7, mode: 'explore', cls, save: geared(cls, level, gear) });
  const p = w.player;
  for (let i = 0; i < 200; i++) for (const k of ['q', 'w', 'e', 'r', 'z', 'x', 'c'] /* (skills rework) each its own level */) if (p.skillPoints > 0) w.command({ type: 'rankUp', slot: k });
  w.step(CONFIG.TICK);
  if (level >= CONFIG.SPEC_LEVEL) { const sp = Object.keys(SPECS).find((s) => SPECS[s].cls === cls); w.command({ type: 'chooseSpec', id: sp }); w.step(CONFIG.TICK); w.command({ type: 'autoTalents' }); w.step(CONFIG.TICK); }
  w.loadMap(map, MAPS[map].portals[0].to);
  const mobs = w.enemies.filter((e) => !e.def.boss && !e.elite && !e.rare && !e.def.summon);
  const mobHp = mobs.reduce((a, e) => a + e.maxHp, 0) / Math.max(1, mobs.length);
  if (MAPS[map].lair) w.loadMap(MAPS[map].lair, map); // (1.38) the map's enemies measured, then through the door to its boss
  const boss = w.enemies.find((e) => e.type === type);
  for (const o of w.enemies) if (o !== boss) { o.x = o.px = p.x + 300; o.z = o.pz = p.z + 300; o.state = 'recover'; o.t = 1e9; }
  const ranged = w.basic.range > 5;
  boss.x = boss.px = p.x + (ranged ? 7 : 2.5); boss.z = boss.pz = p.z;
  const hp0 = boss.maxHp;
  boss.hp = boss.maxHp = 1e15;
  let t = 0, dealt = 0;
  while (t < 20) {
    if (p.targetId !== boss.id) w.command({ type: 'attack', id: boss.id });
    for (const k of ['r', 'q', 'w', 'e']) if (p.cd[k] <= 0 && w.abilityUnlocked(k)) { w.command({ type: 'cast', slot: k, x: boss.x, z: boss.z }); break; }
    w.step(CONFIG.TICK); t += CONFIG.TICK;
    for (const ev of w.events) if (ev.type === 'damage' && ev.who === 'enemy' && ev.id === boss.id) dealt += ev.amount || 0;
    w.events.length = 0;
    boss.state = 'recover'; boss.t = 1e9; boss.x = boss.px = p.x + (ranged ? 7 : 2.5); boss.z = boss.pz = p.z;
    p.hp = p.stats.maxHp;
  }
  const dps = dealt / t;
  return { level, gear, hp: hp0, mobHp, ratio: hp0 / mobHp, ttk: hp0 / dps, dps };
}
if (process.argv[1] && process.argv[1].endsWith('boss-ttk.mjs')) {
  for (const cls of classes) {
    console.log(cls.padEnd(8), ROAD.map(([m, b]) => { const r = bossFight(cls, m, b, { gear: +process.env.GEAR || 0, level: +process.env.AT || 0 }); return `${b} L${r.level} g${r.gear}: ${Math.round(r.hp)}hp = ${r.ratio.toFixed(0)}x mob, ${r.ttk.toFixed(1)}s`; }).join('   '));
  }
}
