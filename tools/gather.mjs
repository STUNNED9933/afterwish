// (30 Dec 2026, 2.106.0) Which skills bring scattered enemies together. Ko Ko: "make sure all classes have at least a decent grouping skill ... with how the mobs are scattered it will be annoying to clear each map
// without such help". Nine plain enemies stand scattered 3 to 9 m from a spot 6 m ahead of the hero; each skill is pressed at that spot, and again a second later. How many end within 3.2 m of one another, at the best moment
// of the next five seconds (at rest: 2 or 3)?      node tools/gather.mjs [spec,spec]
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { SPECS as ALL } from '../src/sim/talents.js';
import { geared } from '../test/balance.mjs';
const T = CONFIG.TICK, SLOTS = ['q', 'w', 'e', 'z', 'x', 'c', 'b1', 'b2', 'b3', 'en1', 'en2'];
export function gathers(spec, slot, { lv = 100, foes = 9, prep = null } = {}) {
  const cls = ALL[spec].cls, w = new World({ seed: 5, mode: 'practice', cls, save: geared(cls, lv, 'epic'), castTimes: true }); w.step(T); w.command({ type: 'chooseSpec', id: spec }); w.step(T); w.command({ type: 'autoTalents' }); w.step(T);
  const p = w.player; w.enemies.length = 0; w.hitPlayer = () => {}; p.x = 0; p.z = 0; p.mana = 1e6;
  const cx = 6, cz = 0, L = [];
  for (let i = 0; i < foes; i++) { const a = i * 2.39996, r = 2.5 + 5 * Math.sqrt((i + 0.5) / foes); const ex = cx + Math.cos(a) * r, ez = cz + Math.sin(a) * r, e = w.spawnEnemy('grunt', { x: ex, z: ez, level: 200 }); e.hp = e.maxHp = 1e15; e.noAcquire = true; e.def = { ...e.def, speed: 0 }; e.state = 'recover'; e.t = 1e9; e.x = e.px = ex; e.z = e.pz = ez; L.push(e); }
  const best = () => { let b = 0; for (const e of L) { let n = 0; for (const o of L) if (Math.hypot(o.x - e.x, o.z - e.z) <= 3.2) n++; if (n > b) b = n; } return b; };
  const start = best(); let top = 0;
  const cast = (s) => { p.cd = {}; p.mana = 1e6; w.command({ type: 'cast', slot: s, x: cx, z: cz }); };
  if (prep) for (const s of prep) { cast(s); for (let i = 0; i < 50; i++) w.step(T); }
  if (!w.kit[slot]) return null;
  cast(slot); for (let i = 0; i < 300; i++) { w.step(T); w.events.length = 0; if (i === 60 || i === 150) w.command({ type: 'cast', slot, x: cx, z: cz }); if (i % 6 === 0) top = Math.max(top, best()); }
  return { name: w.kit[slot].name, cd: Math.round(w.rawCooldown(slot) * 10) / 10, start, top };
}
if (process.argv[1].endsWith('gather.mjs')) for (const s of process.argv[2] ? process.argv[2].split(',') : Object.keys(ALL)) {
  const R = SLOTS.map((k) => { try { const g = gathers(s, k); return g && { k, ...g }; } catch (e) { return { k, name: 'ERR ' + e.message, top: 0, start: 0 }; } }).filter(Boolean);
  console.log(s.padEnd(13), 'at rest', R[0] && R[0].start, '|', R.filter((r) => r.top > r.start + 1 || /ERR/.test(r.name)).sort((a, b) => b.top - a.top).map((r) => `${r.k} ${r.name} ${r.top} (${r.cd}s)`).join(', ') || 'NOTHING');
}
