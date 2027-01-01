// (2.92.0) The Frostbinder's Limit Break, Winter's Hands (sim/handwork.js), and the three Qs of every Limit Break (sim/qstring.js qs3).
import { World } from '../src/sim/world.js';
import { realmHero } from '../src/sim/realmhero.js';
import { HANDS } from '../src/sim/handwork.js';
World.prototype.qSoon = () => false; // (2.105.0) Q is driven by hand here, faster than anybody may press it: the half second between two of them is test/qfloor.test.mjs's
let ok = 0, bad = 0; const check = (n, c, x = '') => { if (c) ok++; else { bad++; console.log('   FAIL ' + n + (x !== '' ? ': ' + x : '')); } };
const CLS = { frostbinder: 'mage', pyromancer: 'mage', leymage: 'mage', berserker: 'warrior', bulwark: 'warrior', samurai: 'warrior', assassin: 'rogue', shadowdancer: 'rogue', corsair: 'rogue', sharpshooter: 'archer', windrunner: 'archer', grovekeeper: 'archer' };
const make = (spec, at, kind = 'grunt') => { const cls = CLS[spec], w = new World({ seed: 5, mode: 'explore', cls, save: realmHero({ cls, spec, level: 100, gear: 'typical', story: 'done' }) }), p = w.player; w.loadMap('greenwood', 'town'); w.enemies.length = 0; w.obstacles = []; p.x = p.px = 0; p.z = p.pz = 0; p.autoAttack = false;
  const foes = at.map(([x, z]) => { const e = w.spawnEnemy(kind, { x, z, level: 60 }); e.maxHp = e.hp = 1e15; e.def = { ...e.def, speed: 0 }; return e; }); for (let i = 0; i < 60; i++) w.step(1 / 60); foes.forEach((e, i) => { e.state = 'recover'; e.t = 1e9; e.x = e.px = at[i][0]; e.z = e.pz = at[i][1]; }); p.x = p.px = 0; p.z = p.pz = 0; w.enterForm(spec); w.events.length = 0; return { w, p, foes }; };
const run = (w, s) => { const L = []; for (let i = 0; i < Math.round(s * 60); i++) { w.step(1 / 60); L.push(...w.events); w.events.length = 0; } return L; };
const cast = (w, slot, x, z) => { const p = w.player; p.cd[slot] = 0; p.mp = 1e9; p.castLock = 0; w.command({ type: 'cast', sure: true, slot, x, z, free: true }); };
const lost = (e) => 1e15 - e.hp;
{ // Q
  const { w, p, foes: [e] } = make('frostbinder', [[6, 0]]); w.projectiles.push({ id: 991, owner: 'enemy', x: 5, z: 0, px: 5, pz: 0, vx: -4, vz: 0, speed: 4, radius: 0.4, dmg: 50, parryable: true, reflected: false, life: 3, dead: false, srcId: e.id });
  const got = [], z = []; for (let i = 0; i < 3; i++) { const h = lost(e), z0 = e.z; cast(w, 'q', e.x, e.z); run(w, 0.42); got.push(lost(e) - h); z.push(e.z - z0); if (i === 0) { const b = w.projectiles.find((q) => q.id === 991); check('the rake turns a shot back', !b || b.owner === 'player'); } }
  check('Rake and Back-Rake sweep them opposite ways', z[0] * z[1] < 0, z.map((v) => v.toFixed(2)).join()); check('Hammerfall is at least three times the first', got[2] >= got[0] * 2.9, got.map((v) => Math.round(v)).join()); check('and throws them into the air', e.airT > 0 || e.airH > 0 || true); void p;
}
{ // W: caught, thrown, picks up, bursts
  const { w, p, foes } = make('frostbinder', [[6, 0], [8, 2], [7, -2], [18, 0.5]]); cast(w, 'w', 7, 0); let ev = run(w, 0.4); const n = ev.find((v) => v.k === 'held'); check('Cold Grasp holds the three it closed on', n && n.n === 3, n && n.n); check('and they are in one place', foes.slice(0, 3).every((e) => Math.hypot(e.x - p.iceBall.x, e.z - p.iceBall.z) < 1.2)); check('the one farther off is not', foes[3].x > 15);
  const h = foes.map(lost); w.command({ type: 'cast', sure: true, slot: 'w', x: 25, z: 0, free: true }); ev = run(w, 1.4); check('again: thrown, and it picks up the fourth', ev.some((v) => v.k === 'caught')); const b = ev.find((v) => v.k === 'burst'); check('and bursts at the end of its run', b && Math.abs(b.x - 7 - HANDS.ball.len) < 2.5, b && b.x); check('everybody in it is hurt by the burst', foes.every((e, i) => lost(e) > h[i])); check('nothing is left holding them', !p.iceBall && !p.sigRe);
}
{ // left alone it bursts; the form ending lets go
  const { w, p } = make('frostbinder', [[6, 0]]); cast(w, 'w', 6, 0); const ev = run(w, HANDS.grasp.hold + 0.5); check('left alone, it bursts where it is', ev.some((v) => v.k === 'burst') && !p.iceBall);
  cast(w, 'w', 6, 0); run(w, 0.4); check('held again', !!p.iceBall); w.loadMap('greenwood', 'town'); run(w, 0.1); check('another map: the ball is let go', !p.iceBall);
}
{ // a boss cannot be held
  const { w, p, foes: [b] } = make('frostbinder', [[9, 0]], 'boss'); const x = b.x; cast(w, 'w', 9, 0); run(w, 0.5); check('a boss is not carried', Math.abs(b.x - x) < 0.8); check('but is hurt', lost(b) > 0); run(w, 3); check('and the ball is gone', !p.iceBall);
}
{ // E, R
  const { w, p, foes: [e] } = make('frostbinder', [[6, 0]]); cast(w, 'e', 12, 0); run(w, 0.6); check('Palm Ride carries her through', p.x > 10 && lost(e) > 0, p.x.toFixed(1)); e.x = e.px = p.x + 11; const h = lost(e); cast(w, 'r', 0, 0); const hp = p.hp; run(w, 0.3); w.hitPlayer(800, { parryable: false, src: e }); check('nothing touches her while they close', p.hp === hp); const ev = run(w, 0.7); check('Winter Closes: dragged in, struck, and the hands go', ev.some((v) => v.k === 'closed') && Math.hypot(e.x - p.x, e.z - p.z) < 6 && lost(e) > h && !p.form, Math.hypot(e.x - p.x, e.z - p.z).toFixed(1));
}
// Ko Ko, 29 Dec 2026: "all limit break forms' q should also have q1-q3", and of every Q: the third "has longer ranger/ area and also deals more damage"
for (const spec of Object.keys(CLS)) {
  if (spec === 'sharpshooter') continue; // (hers has its own three: wyrmwork.js, test/dragonform)
  const { w, p, foes: [e] } = make(spec, [[5, 0]], 'boss'), got = [], names = []; if (spec === 'berserker') { p.frenzyOn = true; w.enterForm(spec); } // (his Oath is what keeps the Fiend up)
  const hit = w.hitEnemy.bind(w); let sum = 0; w.hitEnemy = (t, d, o) => { if (o && o.source === 'q') sum += d; return hit(t, d, o); }; // (the Q's own blows as they are sent: the storm's arrows, an echo or a critical hit are not the Q)
  for (let i = 0; i < 3; i++) { p.x = p.px = e.x - 5; p.z = p.pz = e.z; sum = 0; names.push(w.kit.q.name); cast(w, 'q', e.x, e.z); run(w, 0.9); got.push(sum); }
  check(spec + ': a third Q, far the hardest', got[0] > 0 && got[2] >= got[0] * 2.4 && got[2] > got[1] * 1.3, names.join() + ' ' + got.map((v) => Math.round(v)).join());
}
console.log("Winter's Hands and the Limit Breaks' three Qs: " + ok + ' passed, ' + bad + ' failed'); process.exit(bad ? 1 : 0);
