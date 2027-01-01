// (2.106.0) Every path has a skill, back within 14 seconds, that brings most of a scattered crowd to one spot (sim/gather.js); and no skill is given back so often that its wait is gone. node test/gather.test.mjs
import { gathers } from '../tools/gather.mjs';
import { GATHER } from '../src/sim/gather.js';
import { SPECS } from '../src/sim/talents.js';
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { realmHero } from '../src/sim/realmhero.js';
let good = 0; const bad = [], ok = (c, w) => { if (c) good++; else bad.push(w); };
for (const spec of Object.keys(SPECS)) {
  if (spec === 'mender') continue;
  const G = GATHER[spec]; ok(!!G, `${spec} has a grouping skill`); if (!G) continue;
  const g = gathers(spec, G.slot); ok(g && g.start <= 2, `${spec}: they start scattered (${g && g.start})`); ok(g && g.top >= 5, `${spec}: ${g && g.name} brings at least five of nine together (${g && g.top})`); ok(g && g.cd <= 14.05, `${spec}: ${g && g.name} is back within 14 seconds (${g && g.cd})`);
}
// a boss is not moved
{
  const w = new World({ seed: 5, mode: 'explore', cls: 'rogue', save: realmHero({ cls: 'rogue', spec: 'shadowdancer', level: 100, gear: 'typical', story: 'done' }) }), p = w.player; w.loadMap('greenwood', 'town'); w.enemies.length = 0; w.camps = []; w.step(CONFIG.TICK);
  const b = w.spawnEnemy('boss3', { x: p.x + 6, z: p.z, level: 100 }); b.hp = b.maxHp = 1e15; b.def = { ...b.def, speed: 0 }; b.state = 'recover'; b.t = 1e9; const x0 = b.x;
  w.command({ type: 'cast', sure: true, slot: 'b1', x: b.x, z: b.z, free: true }); for (let i = 0; i < 150; i++) w.step(CONFIG.TICK); ok(Math.abs(b.x - x0) < 0.3, 'a boss stays where it is under Hanging Blades'); ok(b.hp < 1e15, 'and is cut by them');
  // Hanging Blades keeps its wait, however many it cuts (Ko Ko: "sometimes led to near zero cd for this skill in sword game mode")
  for (let i = 0; i < 14; i++) { const a = i * 0.45, e = w.spawnEnemy('grunt', { x: p.x + 2.5 * Math.cos(a), z: p.z + 2.5 * Math.sin(a), level: 100 }); e.hp = e.maxHp = 1e15; e.noAcquire = true; e.def = { ...e.def, speed: 0 }; e.state = 'recover'; e.t = 1e9; }
  p.stats.cdReset = 0; let casts = 0; const was = w.emit.bind(w); w.emit = (t, o) => { if (t === 'sig' && o.k === 'cast' && o.sig === 'returning') casts++; return was(t, o); };
  for (let i = 0; i < 60 * 40; i++) { p.hp = p.stats.maxHp; p.stats.cdReset = 0; if (i % 6 === 0) for (const s of ['b1', 'q', 'c', 'z', 'x', 'b2']) w.command({ type: 'cast', sure: true, slot: s, x: p.x + 2, z: p.z, free: true }); w.step(CONFIG.TICK); w.events.length = 0; }
  ok(casts >= 2 && casts <= 5, `forty seconds in the thick of it: Hanging Blades three or four times (${casts})`);
}
console.log(bad.length ? '   FAIL ' + bad.join('\n   FAIL ') : '', `\ngrouping: ${good} passed, ${bad.length} failed`); process.exit(bad.length ? 1 : 0);
