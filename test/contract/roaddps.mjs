// How hard each subclass hits a boss that stands still, at a level of the road, in gear of that level (the best of four
// skill orders, 40 s). For evening the subclasses where the road's bosses are met: node test/contract/roaddps.mjs 40 2
import { World, CONFIG, TICK, target } from './harness.mjs';
import { SPECS } from '../../src/sim/talents.js';
import { geared } from '../balance.mjs';
const ORDERS = [['r', 'q', 'w', 'e', 'c', 'z'], ['q', 'w', 'e', 'c', 'z', 'r'], ['w', 'e', 'q', 'z', 'c', 'r'], ['c', 'z', 'r', 'w', 'q', 'e']];
export function roadDps(cls, spec, level, rarity, order, secs = 40) {
  const w = new World({ seed: 3, mode: 'explore', cls, save: geared(cls, level, rarity) });
  const p = w.player;
  for (let i = 0; i < 60; i++) for (const k of ['q', 'w', 'e', 'r']) if (p.skillPoints > 0 && w.kit[k] && w.abilityUnlocked(k)) w.command({ type: 'rankUp', slot: k });
  w.step(TICK);
  if (spec && level >= CONFIG.SPEC_LEVEL) { w.command({ type: 'chooseSpec', id: spec }); w.step(TICK); w.command({ type: 'autoTalents' }); w.step(TICK); }
  w.loadMap('spire', 'hollow'); for (const e of w.enemies) e.dead = true; w.enemies = [];
  const e = target(w, w.basic.range > 5 ? 6 : 2.2);
  for (let i = 0; i < secs * 60; i++) {
    p.hp = p.stats.maxHp;
    if (i % 6 === 0) {
      if (p.targetId !== e.id) w.command({ type: 'attack', id: e.id });
      for (const k of order) if (w.kit[k] && !w.kit[k].passive && p.cd[k] <= 0 && w.abilityUnlocked(k)) { w.command({ type: 'cast', slot: k, x: e.x, z: e.z }); break; }
    }
    w.step(TICK); w.events.length = 0;
  }
  return (1e15 - e.hp) / secs;
}
export const bestDps = (cls, spec, level, rarity) => Math.max(...ORDERS.map((o) => roadDps(cls, spec, level, rarity, o)));
if (process.argv[1] && process.argv[1].endsWith('roaddps.mjs')) {
  const levels = (process.argv[2] || '40').split(',').map(Number), rarity = Number(process.argv[3] || 2);
  for (const [spec, S] of Object.entries(SPECS)) console.log(spec.padEnd(13), levels.map((L) => `L${L}: ${Math.round(bestDps(S.cls, spec, L, rarity)).toLocaleString().padStart(9)}`).join('   '));
}
