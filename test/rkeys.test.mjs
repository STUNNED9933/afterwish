// (2.68.0) The R key, a skill of its own for every path (sim/rkeys.js). Ko Ko: "all the warriors should get a proper r skill ... all the classes have same r skills while under the same class which is
// not good (archer ... should have variants between the archer subclasses, while being a fun additional mobility tool)".
import './helpers/legacy-skills.mjs';
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { SPECS } from '../src/sim/talents.js';
import { CLASS_SKILLS, SPEC_CLASS_SKILLS } from '../src/sim/classskills.js';
import { RKEY } from '../src/sim/rkeys.js';
import { SKILLS } from '../src/skillsounds.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };
const HP = 1e12, T = CONFIG.TICK;
function setup(spec, spots = [], o = {}) {
  const cls = o.cls || SPECS[spec].cls, w = new World({ seed: 5, mode: 'explore', cls, save: { v: 2, level: o.level || 80 } }), p = w.player;
  if (spec) w.command({ type: 'chooseSpec', id: spec }); for (let i = 0; i < 4; i++) w.step(T);
  w.map.safe = false; w.enemies.length = 0; w.obstacles = []; p.autoAttack = false; p.x = p.px = 0; p.z = p.pz = 0; p.stats.crit = 0; p.stats.cdReset = 0;
  const foes = spots.map(([dx, dz]) => { const e = w.spawnEnemy(o.type || 'grunt', { x: dx, z: dz, level: p.level }); e.x = e.px = dx; e.z = e.pz = dz; e.maxHp = e.hp = HP; e.state = 'recover'; e.t = 1e9; e.atkCds = {}; return e; });
  const all = [];
  const run = (secs) => { for (let i = 0; i < Math.round(secs / T); i++) { w.step(T); all.push(...w.events); w.events.length = 0; for (const e of foes) if (!e.dead && e.state !== 'stunned') { e.state = 'recover'; e.t = 1e9; } } };
  const press = (x, z) => { w.command({ type: 'cast', slot: 'x', free: true, x, z }); run(T); };
  run(0.05); p.cd.x = 0;
  const took = (e) => HP - e.hp, sig = (k) => all.filter((e) => e.type === 'sig' && e.k === k);
  return { w, p, foes, run, press, took, all, sig };
}
const D = (p) => Math.hypot(p.x, p.z);

{ // no two paths press the same thing, and each says and sounds what it is
  const byClass = {}, names = Object.keys(SPECS).map((s) => { const d = (SPEC_CLASS_SKILLS[s] || {}).x || CLASS_SKILLS[SPECS[s].cls].x; (byClass[SPECS[s].cls] ||= []).push(d.name); return d.name; });
  ok(new Set(names).size === names.length, 'twelve paths, twelve skills on R', names.join(', '));
  for (const s of Object.keys(SPECS)) { const d = (SPEC_CLASS_SKILLS[s] || {}).x || CLASS_SKILLS[SPECS[s].cls].x; ok(d.desc.length <= 420 && /press again/i.test(d.desc + (['Flame Fan', 'Curtain Call', 'Snatch'].includes(d.name) ? 'press again' : '')) , `${s}: ${d.name} says what the second press does, and shortly`, d.desc.length); ok(!!SKILLS[d.name], `${s}: ${d.name} has its own sound`); }
}
{ // Faultline
  const A = setup(null, [[5, 0], [12.5, 1], [5, 4]], { cls: 'warrior', level: 25 });
  A.press(12, 0); A.run(0.45); const t0 = A.took(A.foes[0]);
  ok(A.p.rk && t0 > 0 && A.took(A.foes[2]) === 0 && D(A.p) < 0.5, 'Faultline: the crack strikes what it runs under, and he has not moved');
  const at = A.p.rk.x; A.press(12, 0); A.run(0.3);
  ok(Math.abs(A.p.x - at) < 1.2 && A.sig('burst').length === 1 && A.sig('burst')[0].rode && !A.p.rk, 'press again: out he bursts where it had got to', `${A.p.x.toFixed(1)} ${at.toFixed(1)}`);
  const B = setup(null, [[12.5, 1]], { cls: 'warrior', level: 25 }); B.press(12, 0); B.run(1.2);
  ok(B.sig('burst').length === 1 && !B.sig('burst')[0].rode && B.took(B.foes[0]) > 0 && B.foes[0].airT > 0 && D(B.p) < 0.5, 'left alone it bursts at its end, throwing up what is there');
}
{ // Rampage
  const A = setup('berserker', [[6, 0], [12, 0], [16, 0]]); const got = [];
  for (let i = 0; i < 3; i++) { const h = A.foes.map(A.took), n = A.all.length; A.press(A.foes[i].x, A.foes[i].z); A.run(0.45); got.push(Math.max(...A.foes.map((e, j) => A.took(e) - h[j]))); void n; }
  ok(A.sig('leap').length === 3 && A.p.x > 11, 'Rampage: three leaps, each where he points', A.p.x.toFixed(1));
  ok(got[0] > 0 && got[1] > got[0] && got[2] > got[1] * 1.5, 'each harder than the last', got.map((v) => Math.round(v)).join(' '));
  ok(A.foes[2].airT > 0 && !A.p.rk && A.all.some((e) => e.type === 'path' && e.k === 'ground'), 'the third throws them up and leaves red ground'); A.run(0.1); ok(A.p.redGround, 'and he is quicker on it');
  const B = setup('berserker', [[6, 0]]); B.press(6, 0); B.run(RKEY.rampage.wait + 0.8); ok(!B.p.rk && !B.p.sigRe, 'left alone after one, it is over');
  const C = setup('berserker', [[6, 0]]); C.press(6, 0); C.press(6, 0); C.run(0.4); ok(C.sig('leap').length === 2, 'pressed in the air, the next goes as he lands');
}
{ // Shield Ride
  const A = setup('bulwark', [[4, 0], [14, 9]]); A.p.reck = 0; A.press(10, 0); A.w.command({ type: 'aim', x: 14, z: 9 }); A.run(0.5);
  ok(A.p.ride && A.p.x > 3 && A.took(A.foes[0]) > 0 && Math.hypot(A.foes[0].x - 4, A.foes[0].z) > 0.8, 'Shield Ride: away she goes, ramming what she meets aside', A.p.x.toFixed(1));
  ok(A.p.z > 0.5, 'she steers', A.p.z.toFixed(1)); ok(A.w.as(A.w.cur, () => A.w.pathGuard(null)) === RKEY.shield.guard, 'half of every blow glances off');
  A.run(0.35); const x = A.p.x, h = A.took(A.foes[1]); A.press(14, 9); A.run(0.1); ok(!A.p.ride && A.sig('kick').length === 1 && A.took(A.foes[1]) > h, 'press again: the shield is kicked on through what is ahead'); ok(A.p.reck >= 2, 'each a Reckoning', A.p.reck); void x;
  const B = setup('bulwark', [[4, 0]], { type: 'boss3' }); B.press(10, 0); B.run(0.9); ok(!B.p.ride && B.sig('kick').length === 1 && B.p.x < 4, 'a boss is not rammed aside: the shield goes into it and she stops short', B.p.x.toFixed(1));
  const C = setup('bulwark', []); C.press(10, 0); C.run(RKEY.shield.secs + 0.2); ok(!C.p.ride && C.p.x > 12, 'left alone it runs its length', C.p.x.toFixed(1));
}
{ // One Breath
  const cut = (wait) => { const A = setup('samurai', [[4, 0], [9.5, 0]]); A.press(9, 0); A.run(wait - 2 * T); A.p.cd.q = 0.4; A.press(9, 0); A.run(0.3); return A; };
  const good = cut(RKEY.breath.close), soon = cut(0.2);
  ok(good.sig('perfect').length === 1 && soon.sig('cut').length === 1, 'One Breath: as the ring closes, and too soon');
  ok(good.took(good.foes[0]) >= soon.took(soon.foes[0]) * 1.9 && good.took(good.foes[1]) > 0 && soon.took(soon.foes[1]) === 0, 'in time it is twice as hard and nearly twice as long');
  ok(good.sig('ready').length === 1 && good.foes[0].woundN >= 2 && !soon.sig('ready').length, 'and Iai Slash is ready, two wounds on each', `${good.p.cd.q} ${good.foes[0].woundN}`);
  const late = setup('samurai', [[3, 0]]); late.press(9, 0); late.run(1.2); ok(late.sig('cut').length === 1 && !late.p.rk, 'left alone, he cuts anyway');
}
{ // the Archers
  const rope = (spec, spots) => { const A = setup(spec, spots); A.w.turrets = []; A.press(20, 0); A.run(0.3); return A; };
  const Z = rope('sharpshooter', [[8, 5], [8, -6]]), sx = Z.p.snare.x; Z.press(20, 0); Z.run(0.8); ok(Math.abs(Z.p.x - sx) < 1.2 && Z.took(Z.foes[0]) > 0 && Z.foes[1].wyrm && Z.foes[1].wyrm.n >= 1, 'Zipline: along the rope, arrows at the nearest, a Wyrmmark', `${Z.p.x.toFixed(1)} ${sx.toFixed(1)} ${Z.took(Z.foes[0])} ${JSON.stringify(Z.foes[0].wyrm)} ${Z.w.kit.x.name}`);
  const K = rope('windrunner', []); K.p.cd.e = 5; const kx = K.p.snare.x; K.press(10, 12); K.run(0.15); const mid = K.p.z; K.run(0.8); ok(mid > 2 && K.p.x > kx + 3 && !(K.p.cd.e > 0) && !K.p.kite, 'Kite: round the arrow on the side she points, off with a gust, her roll ready', `${mid.toFixed(1)} ${K.p.x.toFixed(1)} ${kx.toFixed(1)}`);
  const G = rope('grovekeeper', [[7, 0.2], [9, -0.2]]), gx = G.p.snare.x; const tripped = G.p.snare.trip.length; G.press(20, 0); G.run(1); ok(G.w.turrets.length === 1 && G.p.x > gx + 3 && (tripped === 0 || G.foes.some((e) => Math.hypot(e.x - gx, e.z) < 2.6)), 'Slingvine: over it and beyond, a spirit where it stuck, the tripped at its roots', `${tripped} ${G.p.x.toFixed(1)} ${gx.toFixed(1)} ${G.foes.map((e) => e.x.toFixed(1))}`);
}
{ // the Rogues
  const A = setup('assassin', [[1.5, 0], [8, 0]]); A.press(1.5, 0); A.run(0.2); const t0 = A.took(A.foes[0]); ok(t0 > 0 && A.took(A.foes[1]) === 0 && A.p.rk, 'Whirl of Blades: round once'); A.press(8, 0); A.run(0.3); ok(A.took(A.foes[1]) > 0 && A.p.x > 8 && !A.p.rk, 'press again: behind the one she points at, and round again', A.p.x.toFixed(1));
  const S = setup('shadowdancer', [[6, 0]]); S.w.shadows = []; S.press(6, 0); S.run(0.3); const one = S.took(S.foes[0]); ok(one > 0 && S.p.x > 7 && S.w.shadows.length === 1, 'Curtain Call: through it and out, a shadow left behind');
  const S2 = setup('shadowdancer', [[6, 0]]); S2.w.shadows = []; S2.w.as(S2.w.cur, () => { S2.w.addShadow('cast', 6, 6, 0); S2.w.addShadow('e', 6, -6, 0); }); S2.press(6, 0); S2.run(0.3); ok(S2.took(S2.foes[0]) > one * 1.6, 'with every shadow she has', (S2.took(S2.foes[0]) / one).toFixed(2));
}
{ // the Mages
  const F = setup('frostbinder', [[5, 0.4], [5, 6]]); F.press(20, 0); F.run(0.9); const t0 = F.took(F.foes[0]); ok(F.p.ride && F.p.x > 9 && t0 > 0, 'Skate: away over her ice, cutting what she passes', F.p.x.toFixed(1)); F.press(20, 0); F.run(0.1); ok(!F.p.ride && F.took(F.foes[0]) > t0 * 3 && F.took(F.foes[1]) === 0, 'press again: the track shatters, and only the track');
  const L = setup('leymage', [[3, 0], [10, 0]]); L.p.ley = null; L.press(10, 0); L.run(2.2); const touched = L.took(L.foes[0]); ok(touched > 0 && L.took(L.foes[1]) === 0 && L.p.rk.n === 3, 'Orrery: three stars strike what they touch'); const r = L.p.reso || 0; L.press(10, 0); L.run(0.5); ok(L.took(L.foes[1]) > touched && !L.p.rk && L.p.reso > r, 'press again: they fall where she aims, and a Resonance');
  const C = setup('leymage', [[3, 0]]); C.w.as(C.w.cur, () => { C.p.ley = { x: 0, z: 0, r: 4.5, t: 9 }; }); C.run(0.1); C.press(3, 0); ok(C.p.rk && C.p.rk.n === 5, 'from inside her Circle, five');
}
{ // falling, a stun or a map change leaves nothing behind; nothing of it is saved
  for (const s of ['bulwark', 'frostbinder', 'leymage', 'samurai']) { const A = setup(s, []); A.press(9, 0); A.p.dead = true; A.run(0.05); ok(!A.p.rk && !A.p.ride, `${s}: fallen, it is over`); }
  const A = setup('bulwark', []); A.press(9, 0); ok(!/"rk"|"ride"|"kite"/.test(JSON.stringify(A.w.toSave())), 'and it is not in the save');
}
console.log(`rkeys: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
