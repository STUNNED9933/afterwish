// (2.125.0) Q and nothing else: how long one ordinary enemy of your level takes, and a pack of eight, path by path. What a player feels who leans on Q while the rest is on cooldown.
//   node tools/qalone.mjs      LV=30,60 ONLY=samurai
import { World } from '../src/sim/world.js'; import { CONFIG } from '../src/config.js'; import { realmHero } from '../src/sim/realmhero.js'; import { SPECS } from '../src/sim/talents.js'; import { LEDGER_SPECS, LEDGER_RUNGS } from '../src/sim/ledger.js'; import { BOSS_Q } from '../src/sim/bossq.js';
if (process.env.BOSSQ === '0') BOSS_Q.on = false; if (process.env.TARGET) BOSS_Q.target = Number(process.env.TARGET);
const T = CONFIG.TICK, LV = process.env.LV ? process.env.LV.split(',').map(Number) : LEDGER_RUNGS.map((r) => r.level), WHO = process.env.ONLY ? process.env.ONLY.split(',') : LEDGER_SPECS;
export function alone(spec, level, n, key = 'q', seed = 3) {
  const cls = SPECS[spec].cls, w = new World({ seed, mode: 'explore', cls, save: realmHero({ cls, level, seed, spec }) }); for (let i = 0; i < 20; i++) w.step(T); w.enemies = []; w.map = { ...w.map, safe: false, obstacles: [], portals: [] }; w.spawnCamp = () => null; const p = w.player, far = w.basic.range > 5, list = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * 6.28, r = n > 1 ? 1.8 : 0, e = w.spawnEnemy('grunt', { x: p.x + (far ? 7 : 2.6) + Math.cos(a) * r, z: p.z + Math.sin(a) * r, level }); if (e) { e.x = e.px = p.x + (far ? 7 : 2.6) + Math.cos(a) * r; e.z = e.pz = p.z + Math.sin(a) * r; list.push(e); } }
  const hp = list.reduce((s, e) => s + e.maxHp, 0); let t = 0; for (; t < 60 * 60 && list.some((e) => !e.dead); t++) { p.hp = p.stats.maxHp; p.mana = p.stats.maxMana || p.mana; for (const e of list) { e.state = 'recover'; e.t = 1e9; e.stunT = 0; }
    let b = null, bd = 1e9; for (const e of list) if (!e.dead) { const d = Math.hypot(e.x - p.x, e.z - p.z); if (d < bd) { bd = d; b = e; } } if (b && t % 6 === 0) { if (!far && bd > 3) w.command({ type: 'move', x: b.x, z: b.z }); else w.command({ type: 'cast', slot: key, x: b.x, z: b.z, id: b.id, free: key !== 'q' }); } w.step(T); w.events.length = 0; }
  return { t: t / 60, hp };
}
if (process.argv[1].endsWith('qalone.mjs')) { console.log(''.padEnd(13), LV.map((l) => `${l}: one, eight`.padStart(19)).join('')); for (const s of WHO) console.log(s.padEnd(13), LV.map((l) => `${alone(s, l, 1).t.toFixed(1)} ${alone(s, l, 8).t.toFixed(1)}`.padStart(19)).join('')); }
