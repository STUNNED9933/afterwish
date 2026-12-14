// (1.63) A move order goes round what is in the way (world.js: the hero's walk to p.moveTarget, and collide()).
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
function trial(rocks, to, secs = 25) {
  const w = new World({ seed: 5, mode: 'explore', cls: 'warrior', save: { v: 2, level: 50 } }), p = w.player;
  for (let i = 0; i < 4; i++) w.step(CONFIG.TICK);
  w.enemies.length = 0; w.obstacles.length = 0; w.nav = null; // an empty field: only these rocks
  const x0 = p.x, z0 = p.z, gx = x0 + to[0], gz = z0 + to[1];
  for (const [dx, dz, r] of rocks) w.obstacles.push({ shape: 'circle', kind: 'rock', x: x0 + dx, z: z0 + dz, r });
  w.command({ type: 'move', x: gx, z: gz });
  let t = 0, inside = false;
  for (let i = 0; i < 60 * secs; i++) {
    w.step(CONFIG.TICK); t += CONFIG.TICK;
    for (const ob of w.obstacles) if (Math.hypot(p.x - ob.x, p.z - ob.z) < ob.r + p.radius - 0.05) inside = true;
    if (Math.hypot(p.x - gx, p.z - gz) < 0.3) return { arrived: true, t, inside };
    if (!p.moveTarget && i > 10) break;
  }
  return { arrived: false, t, short: Math.hypot(p.x - gx, p.z - gz), inside };
}
const cup = []; for (let k = -3; k <= 3; k++) cup.push([6, k * 1.3, 0.8]); for (let k = 1; k <= 3; k++) { cup.push([6 - k * 1.3, -3.9, 0.8]); cup.push([6 - k * 1.3, 3.9, 0.8]); }
const wall = []; for (let k = -6; k <= 2; k++) wall.push([5, k * 1.2, 0.75]);
let r = trial(cup, [12, 0]);
ok(r.arrived && r.t < 6 && !r.inside, 'a cup of rocks, the spot straight behind it: he walks out and round (it wedged him before)', JSON.stringify(r));
r = trial(wall, [10, -3]);
ok(r.arrived && r.t < 6 && !r.inside, 'a long wall with its end far to one side: round the end', JSON.stringify(r));
r = trial([[5, 0, 1.2]], [10, 0]);
ok(r.arrived && r.t < 3 && !r.inside, 'one rock dead ahead: round it, no slower than sliding past', JSON.stringify(r));
const open = trial([], [10, 2]);
ok(open.arrived && open.t < 2, 'nothing in the way: straight there', JSON.stringify(open));
r = trial([[8, 0, 1.5]], [8, 0]);
ok(!r.arrived && r.t < 5 && r.short < 3, 'a spot inside a rock: as near as he can get, then the order is given up (not walked at for ever)', JSON.stringify(r));
{ // the same fight twice is the same: the path is the simulation's own
  const a = trial(cup, [12, 0]), b = trial(cup, [12, 0]);
  ok(a.t === b.t, 'the same order twice takes the same time to the tick', `${a.t} ${b.t}`);
}
console.log(`nav: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
