// (2.77.3) Does each skill's indicator show what the skill hits? Every path, every aimed slot, on a field of still dummies 1 m apart: what the cast struck in its first moment
// against what the picture covered. Ko Ko, 28 December 2026: "q indicator is wrong. it makes players think the skill is supposed to hit when it doesn't".   node tools/indicators.mjs [path,...]
import { World } from '../src/sim/world.js';
import { realmHero } from '../src/sim/realmhero.js';
import { SPECS } from '../src/sim/talents.js';
import { CONFIG } from '../src/config.js';
import { skillPreview, previewKind, canPreview } from '../src/ui/aim.js';
import { openMender } from '../src/sim/menderopen.js';
if (process.env.AW_MENDER) openMender();
const only = process.argv[2] ? process.argv[2].split(',') : Object.keys(SPECS), rows = [];
const SLOTS = ['q', 'w', 'e', 'r', 'z', 'x', 'c', 'b1', 'b2', 'b3', 'en1', 'en2'];
function covers(P, e) {
  const dx = e.x - P.hx, dz = e.z - P.hz, f = dx * Math.cos(P.dir) + dz * Math.sin(P.dir), s = Math.abs(-dx * Math.sin(P.dir) + dz * Math.cos(P.dir)), r = e.radius;
  if (P.shape === 'circle' || P.shape === 'self') return Math.hypot(e.x - P.tx, e.z - P.tz) <= P.radius + r;
  if (P.shape === 'line' || P.shape === 'path') return f >= -r && f <= (P.len || P.range) + r && s <= P.width / 2 + r;
  if (P.shape === 'cone') return Math.hypot(dx, dz) <= P.range + r && (Math.hypot(dx, dz) < 1 || Math.abs(Math.atan2(Math.sin(Math.atan2(dz, dx) - P.dir), Math.cos(Math.atan2(dz, dx) - P.dir))) <= P.angle / 2);
  return null;
}
for (const spec of only) for (const form of [false, true]) for (const slot of SLOTS) for (const step of slot === 'q' && !form ? [1, 2, 3] : [0]) {
  try {
    const cls = SPECS[spec].cls, S = realmHero({ cls, spec, level: 100, gear: 'typical' }), w = new World({ seed: 5, mode: 'explore', cls, save: S.save || S }), p = w.player; w.loadMap('fen', null); w.obstacles = []; w.projectiles = [];
    p.x = p.px = 0; p.z = p.pz = 0; p.autoAttack = false; p.cd = Object.fromEntries(Object.keys(p.cd).map((k) => [k, 0])); p.mana = 1e9;
    if (form) { if (!w.kit.r || w.kit.r.type !== 'transform') break; w.command({ type: 'cast', slot: 'r', x: 4, z: 0 }); for (let i = 0; i < 40; i++) w.step(CONFIG.TICK); if (!p.form) break; p.cd = Object.fromEntries(Object.keys(p.cd).map((k) => [k, 0])); p.x = p.px = p.z = p.pz = 0; }
    const base = w.enemies.find((e) => !e.def.boss); w.enemies.length = 0; let id = 9000; const E = [];
    for (let x = -14; x <= 26; x += 1.25) for (let z = -14; z <= 14; z += 1.25) { if (Math.hypot(x, z) < 1.5) continue; const e = Object.assign(Object.create(Object.getPrototypeOf(base)), base, { id: id++, x, z, px: x, pz: z, hp: 1e14, maxHp: 1e14, radius: 0.4, state: 'recover', t: 1e9, dead: false, elite: null, rare: null, kx: 0, kz: 0 }); E.push(e); }
    w.enemies.push(...E);
    for (let i = 1; i < step; i++) { w.command({ type: 'cast', slot: 'q', x: 6.25, z: 0, free: true }); for (let k = 0; k < 45; k++) { for (const e of E) { e.x = e.px; e.z = e.pz; } w.step(CONFIG.TICK); } p.cd.q = 0; p.x = p.px = p.z = p.pz = 0; p.dash = p.leap = null; }
    const def = w.kit[slot]; if (!def || def.passive || !w.abilityUnlocked(slot)) continue;
    const kind = previewKind(w, slot); if (!kind || kind === 'self' || kind === 'sig' || kind === 'swap' || kind === 'target' || kind === 'path' || !canPreview(w, slot)) continue;
    const P = skillPreview(w, slot, 6.25, 0, 0, 0); if (!P) continue;
    const struck = new Set(), hit = w.hitEnemy; let on = true; w.hitEnemy = function (e, d, o) { if (on && o && o.source === slot && !o.dot && !o.sigPet && !o.chainEcho) struck.add(e.id); return hit.apply(this, arguments); };
    w.command({ type: 'cast', slot, x: 6.25, z: 0, free: true }); const long = /line|orb|bolt|meteor|leap|zone/.test(def.type) ? 60 : 20; for (let k = 0; k < long; k++) { for (const e of E) { e.x = e.px; e.z = e.pz; } w.step(CONFIG.TICK); }
    if (!struck.size) continue;
    const said = new Set(E.filter((e) => covers(P, { x: e.px, z: e.pz, radius: e.radius })).map((e) => e.id)), both = [...struck].filter((i) => said.has(i)).length, promised = said.size - both, unsaid = struck.size - both;
    if (process.env.MAP) { console.log(`\n${spec} ${form ? 'form ' : ''}${slot}${step || ''} ${def.name} (${def.type}) ${P.shape} r ${P.radius} range ${P.range} w ${P.width} angle ${P.angle}   #=both o=shown only x=struck only`); for (let z = -14; z <= 14; z += 1.25) console.log(E.filter((e) => e.pz === z).map((e) => { const a = said.has(e.id), b = struck.has(e.id); return a && b ? '#' : a ? 'o' : b ? 'x' : '.'; }).join('')); }
    rows.push({ spec, name: `${form ? 'form ' : ''}${slot}${step || ''} ${def.name} (${def.type})`, shape: P.shape, said: said.size, struck: struck.size, promised: said.size ? promised / said.size : 1, unsaid: unsaid / struck.size });
  } catch (e) { rows.push({ spec, name: `${slot} ${e.message.slice(0, 80)}`, shape: 'ERR', said: 0, struck: 0, promised: 0, unsaid: 0 }); }
}
for (const r of rows) if (r.shape === 'ERR' || r.promised > 0.3 || r.unsaid > 0.35 || process.env.ALL) console.log(`${r.spec.padEnd(13)} ${r.name.padEnd(42)} ${r.shape.padEnd(7)} shown ${String(r.said).padStart(4)} struck ${String(r.struck).padStart(4)}  shown and not struck ${(r.promised * 100).toFixed(0)}%  struck and not shown ${(r.unsaid * 100).toFixed(0)}%`);
console.log(rows.length, 'skills looked at');
