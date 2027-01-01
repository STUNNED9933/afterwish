// (2.105.0) Never two of a hero's own Qs within half a second, whatever hands it back, in a Limit Break or out of one; and rare spawns only on hunting maps. node test/qfloor.test.mjs
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { MAPS } from '../src/sim/maps.js';
import { realmHero } from '../src/sim/realmhero.js';
import { SPECS } from '../src/sim/talents.js';
import { TROVES } from '../src/sim/troves.js';
import { Q_LEAST, Q_PACE } from '../src/sim/weave.js';
let good = 0; const bad = [], ok = (c, w) => { if (c) good++; else bad.push(w); };
ok(Q_LEAST === 0.5 && Object.values(Q_PACE).every((v) => v >= Q_LEAST), 'every kit has half a second at least');
const make = (spec) => { const cls = SPECS[spec].cls, w = new World({ seed: 5, mode: 'explore', cls, save: realmHero({ cls, spec, level: 200, gear: 'typical', story: 'done' }) }), p = w.player; w.loadMap('greenwood', 'town'); w.enemies.length = 0; w.camps = []; w.obstacles = []; w.spawnTimer = 1e9; p.x = p.px = 0; p.z = p.pz = 0; w.manaCost = () => 0; return w; };
for (const spec of Object.keys(SPECS)) for (const form of [false, true]) {
  if (spec === 'mender') continue; const w = make(spec), p = w.player, e = w.spawnEnemy('grunt', { x: 4, z: 0, level: 200 }); e.maxHp = e.hp = 1e16; const pin = () => { e.state = 'recover'; e.t = 1e9; e.x = e.px = 4; e.z = e.pz = 0; e.kx = e.kz = 0; p.hp = p.stats.maxHp; if (p.form) { p.form.t = 0; p.form.until = 1e9; } };
  for (let i = 0; i < 30; i++) { pin(); w.step(CONFIG.TICK); } if (form) { p.frenzyOn = spec === 'berserker'; w.enterForm(spec); }
  const at = [], was = p.qWhen; let last = was; for (let t = 0; t < 6; t += CONFIG.TICK) { pin(); if (Math.round(t * 60) % 9 === 0) p.cd.q = 0; w.command({ type: 'cast', sure: true, slot: 'q', x: 4, z: 0 }); w.step(CONFIG.TICK); w.events.length = 0; if (p.qWhen !== last) { last = p.qWhen; at.push(last); } } // (its wait taken away again and again)
  const gaps = at.slice(1).map((v, i) => v - at[i]), least = Math.min(...gaps); ok(at.length >= 6 && least >= Q_LEAST - 0.001, `${spec}${form ? ' in its Limit Break' : ''}: ${at.length} in six seconds, the closest two ${least.toFixed(3)} s apart`);
}
{ // rare spawns: every collection's own maps are hunting grounds; the rest are not
  const w = make('corsair'), at = (id) => { w.map = { ...w.map, id, safe: !!MAPS[id].safe }; return w.huntingGround(); };
  for (const s in TROVES) for (const I of TROVES[s].items) for (const m of I.maps || []) ok(at(m), `${I.id} may still come on ${m}`);
  for (const id of ['town', 'yard', 'wardengate', 'gauntlet', 'throne', 'bh_lantern', 'brinemark']) ok(!at(id), `never on ${id}`); ok(at('greenwood'), 'on the Greenwood road, yes'); w.delve = { realm: true }; ok(!at('greenwood') && !w.troveHunting() && !w.wyrmHunting(), 'never in the Sleeping Blade'); w.delve = null; w.map.id = 'delve'; ok(!w.huntingGround(), 'nor in any run under the palace');
}
console.log(`Q's half second, and where rare ones come: ${good} passed, ${bad.length} failed`); for (const b of bad) console.log('   FAIL ' + b); process.exit(bad.length ? 1 : 0);
