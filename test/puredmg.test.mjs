// (2.77.3) A skill that only hurts is not spent on nobody (sim/puredmg.js): pressed with no enemy near it does not go off; gone off and nobody hurt, its wait and its mana come back; and a blow that lands costs what it costs.
import './helpers/mender.mjs';
import { World } from '../src/sim/world.js';
import { realmHero } from '../src/sim/realmhero.js';
import { SPECS } from '../src/sim/talents.js';
import { CONFIG } from '../src/config.js';
import { PURE } from '../src/sim/puredmg.js';
let pass = 0, fail = 0; const ok = (c, m, i = '') => { if (c) pass++; else { fail++; console.log('FAIL', m, i); } };
const T = CONFIG.TICK, seen = new Set(), SLOTS = ['w', 'e', 'r', 'z', 'x', 'c', 'b1', 'b2', 'b3', 'en1', 'en2'];
for (const spec of Object.keys(SPECS)) {
  const cls = SPECS[spec].cls, save = JSON.stringify(realmHero({ cls, spec, level: 130, gear: 'typical' }));
  for (const form of [false, true]) {
    const w = new World({ seed: 5, mode: 'explore', cls, save: JSON.parse(save) }), p = w.player; w.loadMap('fen', null); w.obstacles = []; const base = w.enemies.find((e) => !e.def.boss);
    const clear = () => { w.enemies.length = 0; w.projectiles.length = 0; w.delayed.length = 0; w.spawnTimer = 1e9; p.x = p.px = p.z = p.pz = 0; p.dash = p.leap = p.hold = p.channel = p.sigRe = p.rk = p.ride = p.spin = null; p.castLock = 0; p.autoAttack = false; p.hp = p.stats.maxHp; p.mp = p.stats.maxMp; p.stats.cdReset = 0; p.pure = null; p.mpUntil = null; for (const k in p.cd) p.cd[k] = 0; };
    const run = (secs, stop) => { for (let i = 0; i < secs / T; i++) { w.step(T); if (!stop || stop !== 'keep') for (let k = w.enemies.length - 1; k >= 0; k--) if (!w.enemies[k].mine) w.enemies.splice(k, 1); p.hp = p.stats.maxHp; } };
    const foe = (x, z) => { const e = Object.assign(Object.create(Object.getPrototypeOf(base)), base, { id: w.nextId++, x, z, px: x, pz: z, hp: 1e14, maxHp: 1e14, radius: 0.5, state: 'recover', t: 1e9, dead: false, elite: null, rare: null, mine: true }); w.enemies.push(e); return e; };
    clear(); if (form) { if (!w.kit.r || w.kit.r.type !== 'transform') continue; w.command({ type: 'cast', sure: true, slot: 'r', x: 4, z: 0 }); run(0.7); if (!p.form) continue; }
    for (const slot of SLOTS) {
      const def = w.kit[slot]; if (!def || !PURE[def.name] || seen.has(def.name)) continue; if (form && p.form) { p.form.t = 0; p.form.until = 1e9; } seen.add(def.name);
      clear(); w.command({ type: 'cast', sure: true, slot, x: 5, z: 0, free: true }); run(0.4);
      ok(!(p.cd[slot] > 0) && p.mp >= p.stats.maxMp - 1, `${def.name} (${spec}): with nobody near it does not go off, and costs nothing`, `${p.cd[slot]} ${p.mp} of ${p.stats.maxMp}`);
      // near enough to go off, and aimed at nobody (the enemy is taken away as it goes)
      clear(); const e = foe(3, 0); if (w.isSewn) { e.sewT = w.time + 9; e.sewPid = w.cur.pid; e.sewLog = []; } w.command({ type: 'cast', sure: true, slot, x: 3, z: 0, free: true }); w.runCommands(); for (let i = 0; i < 90 && !(p.cd[slot] > 0); i++) w.step(T);
      ok(p.cd[slot] > 0, `${def.name} (${spec}): with somebody near it goes off`);
      const hits = {}, h0 = w.hitEnemy; w.hitEnemy = function (q, d, o = {}) { if (d > 0) hits[o.source] = (hits[o.source] || 0) + 1; return h0.apply(this, arguments); }; w.events.length = 0; let back = 0;
      for (let i = 0; i < 8 / T; i++) { e.x = e.px = 3; e.z = e.pz = 0; e.state = 'recover'; e.t = 1e9; p.hp = p.stats.maxHp; w.step(T); back += w.events.filter((v) => v.type === 'castBack' && v.slot === slot).length; w.events.length = 0; }
      w.hitEnemy = h0; if (e.hp < 1e14 && back) ok(false, `${def.name} (${spec}): it hurt somebody, and still said it hit nobody`, JSON.stringify(hits));
    }
  }
}
{ // one that goes off and misses, one that lands
  const w = new World({ seed: 5, mode: 'explore', cls: 'warrior', save: realmHero({ cls: 'warrior', spec: 'samurai', level: 130 }) }), p = w.player; w.loadMap('fen', null); w.obstacles = []; const base = w.enemies.find((e) => !e.def.boss); w.enemies.length = 0; w.spawnTimer = 1e9; p.x = p.px = p.z = p.pz = 0; p.autoAttack = false; p.stats.cdReset = 0; p.mp = p.stats.maxMp;
  const e = Object.assign(Object.create(Object.getPrototypeOf(base)), base, { id: w.nextId++, x: -5, z: 0, px: -5, pz: 0, hp: 1e14, maxHp: 1e14, state: 'recover', t: 1e9 }); w.enemies.push(e);
  const step = (s) => { for (let i = 0; i < s / T; i++) { e.x = e.px = -5; e.z = e.pz = 0; e.state = 'recover'; e.t = 1e9; w.step(T); } };
  w.command({ type: 'cast', sure: true, slot: 'z', x: 6, z: 0, free: true }); step(0.6); const cd = p.cd.z, mp = p.mp; w.events.length = 0; let back = 0; for (let i = 0; i < 1.2 / T; i++) { step(T); back += w.events.filter((v) => v.type === 'castBack').length; w.events.length = 0; }
  ok(cd > 1 && !(p.cd.z > 0.3) && back === 1, 'Hanging Cut at the air: its wait comes back a moment later, said once', [cd, p.cd.z, back]);
  p.cd.z = 0; p.mpUntil = null; w.command({ type: 'cast', sure: true, slot: 'z', x: -5, z: 0, free: true }); step(0.4); const cd2 = p.cd.z; w.events.length = 0; let again = 0; for (let i = 0; i < 1.6 / T; i++) { step(T); again += w.events.filter((v) => v.type === 'castBack').length; w.events.length = 0; } ok(cd2 > 0.5 && !again, 'and one that lands costs what it costs', [cd2, again]);
}
{ const own = new Set(Object.values((await import('../src/sim/classskills.js')).CLASS_SKILLS).flatMap((k) => Object.values(k).map((d) => d && d.name))); /* (2.88.0) the Flame Fan is the Mage's before she has a path */ const never = Object.keys(PURE).filter((n) => !seen.has(n) && !own.has(n)); ok(!never.length, 'every skill on the list is a skill of somebody', never.join()); }
console.log(`puredmg: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
