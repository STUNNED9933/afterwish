// (2.15.0) Long Draw: quick arrows while it is drawn, down the line the cursor points (the 'aim' command); walking does
// not loose it; Z again looses the great shot.
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const w = new World({ seed: 2, mode: 'explore', cls: 'archer', save: { v: 2, level: 60 } });
w.command({ type: 'chooseSpec', id: 'sharpshooter' }); w.step(CONFIG.TICK); w.command({ type: 'autoTalents' }); w.step(CONFIG.TICK);
ok(w.kit.b3 && w.kit.b3.sig === 'draw', 'the Sharpshooter has Long Draw');
w.loadMap('frost', 'town'); w.map.safe = false; for (const e of w.enemies) e.dead = true;
const p = w.player;
const mk = (dx, dz) => { const e = w.spawnEnemy('grunt', { level: 60 }); e.x = e.px = p.x + dx; e.z = e.pz = p.z + dz; e.maxHp = e.hp = 1e9; e.atkCd = 99; e.speed = 0; e.state = 'recover'; e.t = 1e9; return e; };
const east = mk(7, 0), north = mk(0, 7);
p.cd.b3 = 0; p.mp = 1e6;
w.command({ type: 'cast', slot: 'b3', x: p.x + 7, z: p.z }); w.step(CONFIG.TICK);
ok(!!p.sigDraw, 'it is drawn');
const run = (s) => { for (let i = 0; i < s * 60; i++) { p.hp = p.stats.maxHp; w.step(CONFIG.TICK); } };
run(0.8);
const eastHit = east.maxHp - east.hp;
ok(eastHit > 0, 'quick arrows strike while it is drawn', eastHit);
w.command({ type: 'aim', x: p.x, z: p.z + 7 }); run(0.8);
ok(north.maxHp - north.hp > 0, 'it follows the cursor (the enemy it now points at is struck)');
w.command({ type: 'move', x: p.x + 3, z: p.z }); run(0.5);
ok(!!p.sigDraw, 'walking does not loose it');
const before = north.hp;
w.command({ type: 'cast', slot: 'b3', x: north.x, z: north.z }); w.step(CONFIG.TICK);
ok(!p.sigDraw && north.hp < before, 'Z again looses the great shot', JSON.stringify([!!p.sigDraw, before - north.hp, p.x - north.x, p.z - north.z, p.sigRe]));
console.log(`long draw: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
