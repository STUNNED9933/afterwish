// (2.15.0) The Sharpshooter's A and D: Steady Breath looses a spotting flare (a blow and a Wyrmmark round where she
// aims); Circling Wyrm pressed again dives (a burst on what it circles, a pin, 40% of the wait back).
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const w = new World({ seed: 2, mode: 'explore', cls: 'archer', save: { v: 2, level: 60 } });
w.command({ type: 'chooseSpec', id: 'sharpshooter' }); w.step(CONFIG.TICK); w.command({ type: 'autoTalents' }); w.step(CONFIG.TICK);
w.loadMap('frost', 'town'); w.map.safe = false; for (const e of w.enemies) e.dead = true;
const p = w.player;
const mk = (dx, dz) => { const e = w.spawnEnemy('grunt', { level: 60 }); e.x = e.px = p.x + dx; e.z = e.pz = p.z + dz; e.maxHp = e.hp = 1e9; e.atkCd = 99; e.speed = 0; e.state = 'recover'; e.t = 1e9; return e; };
const run = (s) => { for (let i = 0; i < s * 60; i++) { p.hp = p.stats.maxHp; w.step(CONFIG.TICK); } };
const a = mk(12, 0), b = mk(13.5, 1.5), lone = mk(-12, 0);
p.cd.w = 0; p.mp = 1e6;
w.command({ type: 'cast', slot: 'w', x: a.x, z: a.z }); run(0.1);
ok(a.hp < a.maxHp && b.hp < b.maxHp && lone.hp === lone.maxHp, 'Steady Breath\'s flare strikes round where she aims, nothing else');
ok(a.wyrm && a.wyrm.n >= 1 && b.wyrm && b.wyrm.n >= 1, '...and leaves a Wyrmmark on each');
ok(p.empowerT > 0, '...and the breath is taken');
p.cd.b1 = 0;
w.command({ type: 'cast', slot: 'b1', x: a.x, z: a.z }); run(1.2);
const pr = w.projectiles.find((q) => !q.dead && q.sig === 'hound');
ok(!!pr, 'Circling Wyrm flies');
const cdBefore = p.cd.b1, hp0 = a.hp;
w.command({ type: 'cast', slot: 'b1', x: a.x, z: a.z }); w.step(CONFIG.TICK);
ok(!w.projectiles.some((q) => !q.dead && q.sig === 'hound'), 'pressed again, it dives (and is gone)');
ok(a.hp < hp0, '...bursting on what it circled', hp0 - a.hp);
ok(p.cd.b1 < cdBefore * 0.7, '...and gives back part of the wait', `${cdBefore.toFixed(1)} -> ${p.cd.b1.toFixed(1)}`);
console.log(`sharpshooter: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
