// (2.13.0) Launch and juggle (sim/juggle.js), and the Warrior's kit that uses it: Skyfall, Falling Slam, Lunge, and the
// job upgrades of the R key and Flail Swing (sim/evolve.js, sim/rkeys.js, sim/warriorkit.js).
import './helpers/legacy-skills.mjs';
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { AIR } from '../src/sim/juggle.js';
World.prototype.qSoon = () => false; // (2.105.0) Q is driven by hand here, faster than anybody may press it: the half second between two of them is test/qfloor.test.mjs's
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const steps = (w, n) => { for (let i = 0; i < n; i++) { w.step(CONFIG.TICK); w.events.length = 0; } };
const hero = (level = 20, spec = null) => {
  const w = new World({ seed: 4, mode: 'explore', cls: 'warrior' }), p = w.player;
  p.job1 = true; p.level = level; if (spec) p.spec = spec; w.recalcMods(); w.recalcStats();
  w.loadMap('greenwood');
  w.command({ type: 'autoTalents' }); steps(w, 1); p.stats.cdReset = 0;
  const live = w.enemies.filter((e) => !e.dead);
  for (const o of live) { o.x = p.x + 80; o.z = p.z + 80; o.atkCd = 99; o.hp = o.maxHp = 1e9; o.state = 'idle'; o.speed = 0; o.shield = o.maxShield = 0; }
  w.obstacles = [];
  return { w, p, live };
};
// the rules
{
  const { w, p, live } = hero(); const e = live[0]; e.x = p.x + 3; e.z = p.z;
  ok(w.launch(e, 1) && e.airT === 1 && e.state === 'stunned', 'launched: up, and helpless');
  const h0 = e.hp; w.hitEnemy(e, 100, { source: 'q', canCrit: false }); const d1 = h0 - e.hp;
  const g = live[1]; g.x = p.x + 3; g.z = p.z + 3; const h1 = g.hp; w.hitEnemy(g, 100, { source: 'q', canCrit: false }); const d0 = h1 - g.hp;
  ok(d1 > d0 * 1.1 && e.airT > 1, 'a blow in the air lands harder and keeps it up', `${d1} ${d0} ${e.airT}`);
  for (let i = 0; i < 40; i++) w.hitEnemy(e, 1, { source: 'q', canCrit: false });
  ok(e.airT <= AIR.cap + 0.01, 'but no longer than the cap from its launch', `${e.airT}`);
  steps(w, Math.ceil((AIR.cap + 0.2) / CONFIG.TICK));
  ok(!(e.airT > 0) && e.state !== 'stunned', 'it comes down, and acts again', `${e.airT} ${e.state} ${e.stunT}`);
  w.launch(e, 1); const n = live[2]; n.x = e.x + 1; n.z = e.z; const hn = n.hp;
  w.hitEnemy(e, 100, { source: 'q', heavy: true });
  ok(!(e.airT > 0) && n.hp < hn, 'a heavy blow slams it down: a thud strikes what is round it');
  w.launch(e, 1); w.hitEnemy(e, 1, {}); steps(w, 10); w.launch(e, 2);
  ok(e.airT <= AIR.cap, 'launched again while still up: no longer than the first launch allowed');
  const boss = live[3]; boss.def = Object.assign({}, boss.def, { boss: true });
  ok(!w.launch(boss, 1) && !(boss.airT > 0), 'a boss is never lifted');
}
// Skyfall, Falling Slam, Lunge
{
  const { w, p, live } = hero(); const [a, b] = live; a.x = p.x + 6; a.z = p.z; b.x = p.x + 6.5; b.z = p.z + 1;
  p.cd.r = 0; w.command({ type: 'cast', sure: true, slot: 'r', x: p.x + 6, z: p.z }); steps(w, 40);
  ok(a.airT > 0 && b.airT > 0, 'Skyfall: what it lands on goes up');
}
{
  const { w, p, live } = hero(); const a = live[0]; a.x = p.x + 2; a.z = p.z;
  for (let i = 0; i < 3; i++) { p.cd.q = 0; p.castLock = 0; w.command({ type: 'cast', sure: true, slot: 'q', x: a.x, z: a.z }); steps(w, 22); }
  ok(a.airT > 0 || a.state === 'stunned', "Falling Slam (Q's third): it goes up", `${a.airT} ${a.state}`);
}
{
  const { w, p, live } = hero(); const a = live[0]; a.x = p.x + 2; a.z = p.z; const x0 = a.x;
  p.cd.z = 0; w.command({ type: 'cast', sure: true, slot: 'z', x: p.x + 6.5, z: p.z, free: true }); steps(w, 20);
  ok(a.x > x0 + 2.5 && a.airT > 0 && p.x > x0, 'Lunge: you go with it; the first it meets is carried to the end and thrown up', `${(a.x - x0).toFixed(1)} ${a.airT}`);
}
// the job upgrades
// (2.68.0) it was Earthsplitter's eruption; now whatever a Warrior's R ends on (here the Berserker's third leap)
const three = (w, p, a) => { p.cd.x = 0; for (let i = 0; i < 3; i++) { w.command({ type: 'cast', sure: true, slot: 'x', x: a.x, z: a.z }); steps(w, 19); } };
{
  const { w, p, live } = hero(40, 'berserker'); const a = live[0]; a.x = p.x + 2; a.z = p.z;
  ok(w.evoOn('x', 'aftershock') && !w.evoOn('x', 'upheaval'), 'the 2nd Job: Aftershock');
  const h0 = a.hp; three(w, p, a); const h1 = a.hp; p.autoAttack = false; p.targetId = null; steps(w, Math.ceil(0.7 / CONFIG.TICK));
  ok(h1 < h0 && a.hp < h1, 'Aftershock: the ground erupts again a moment later', `${h0 - h1} ${h1 - a.hp}`);
}
{
  const { w, p, live } = hero(70, 'berserker'); const a = live[0]; a.x = p.x + 2; a.z = p.z;
  three(w, p, a); ok(w.evoOn('x', 'upheaval') && a.airT > 0, 'Upheaval (3rd Job): up they go');
}
{
  const { w, p, live } = hero(40, 'berserker'); const [a, b] = live; a.x = p.x + 2; a.z = p.z; b.x = p.x + 6; b.z = p.z + 1;
  const d0 = Math.hypot(b.x - p.x, b.z - p.z);
  p.cd.c = 0; w.command({ type: 'cast', sure: true, slot: 'c', x: a.x, z: a.z }); steps(w, 20);
  ok(Math.hypot(b.x - p.x, b.z - p.z) < d0 - 1, 'Gathering Swing (2nd Job): the pack is drawn in');
}
{
  const { w, p, live } = hero(70, 'berserker'); const [a, b] = live; a.x = p.x + 2; a.z = p.z;
  p.cd.c = 0; w.command({ type: 'cast', sure: true, slot: 'c', x: a.x, z: a.z }); steps(w, 5);
  w.command({ type: 'cast', sure: true, slot: 'c', x: p.x + 10, z: p.z }); steps(w, 2);
  b.x = p.x + 11.4; b.z = p.z; b.state = 'idle'; b.stunT = 0;
  let crashed = false; const em = w.emit.bind(w); w.emit = (t, d) => { if (t === 'sig' && d.k === 'crashland') crashed = true; return em(t, d); };
  for (let i = 0; i < 90 && !crashed; i++) w.step(CONFIG.TICK);
  ok(crashed && b.airT > 0, 'Crash Landing (3rd Job): the throw bursts where it lands, throwing what is there up', `${crashed} ${b.airT}`);
}
console.log(`juggle: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
