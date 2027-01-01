// The Mender's three paths (sim/menderpaths.js, sim/menderkit.js; docs/design/mender.md). Ko Ko, 26 December 2026: "3 sub classes. they should be unique and fun to play, even solo"; "healers should be
// considered easier classes ... or less apm heavy ... not too simple though, should still have interesting mechanics, just lower skill floor".
import './helpers/mender.mjs';
import './helpers/legacy-skills.mjs';
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { SPECS } from '../src/sim/talents.js';
import { WHALE, SEAM, LIFT, MPK, MENDER_SPECS } from '../src/sim/menderpaths.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };
const HP = 1e14, T = CONFIG.TICK;
function setup(spec, spots = [], o = {}) {
  const w = new World({ seed: 5, mode: 'explore', cls: 'mender', save: { v: 2, level: o.level || 90 } }), p = w.player;
  w.command({ type: 'chooseSpec', id: spec }); for (let i = 0; i < 4; i++) w.step(T);
  w.map.safe = false; w.enemies.length = 0; w.obstacles = []; p.autoAttack = false; p.x = p.px = 0; p.z = p.pz = 0; p.facing = 0; p.whale = null; p.stats.crit = 0; p.stats.cdReset = 0;
  const foes = spots.map(([dx, dz]) => { const e = w.spawnEnemy(o.type || 'grunt', { x: dx, z: dz, level: p.level }); e.x = e.px = dx; e.z = e.pz = dz; e.maxHp = e.hp = HP; e.state = 'recover'; e.t = 1e9; e.atkCds = {}; return e; });
  const all = [];
  const run = (secs) => { for (let i = 0; i < Math.round(secs / T); i++) { w.step(T); all.push(...w.events); w.events.length = 0; for (const e of foes) if (!e.dead && e.state !== 'stunned') { e.state = 'recover'; e.t = 1e9; } } };
  const press = (slot, x, z, free = true) => { p.cd[slot] = 0; p.mp = p.stats.maxMp; w.command({ type: 'cast', sure: true, slot, x, z, free }); run(T); };
  run(0.05);
  return { w, p, foes, run, press, all, took: (e) => HP - e.hp, sig: (s, k) => all.filter((e) => e.type === 'sig' && e.sig === s && (!k || e.k === k)), m: (k) => all.filter((e) => e.type === 'mender' && e.k === k), as: (f) => w.as(w.cur, f) };
}
const D = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

for (const s of MENDER_SPECS) { // every key of every path goes off, strikes something, and says no more than it should
  const A = setup(s, [[4, 0], [5, 1.5], [6, -1.5]], { level: 200 });
  ok(A.p.spec === s && SPECS[s].cls === 'mender', `${s}: a path of the Mender`, A.p.spec);
  for (const slot of ['q', 'z', 'e', 'x', 'w', 'c', 'b1', 'b2', 'b3', 'en1', 'en2', 'r', 'fifth']) {
    ok(A.w.kit[slot] && A.w.abilityUnlocked(slot), `${s}: ${slot} is there at 200`, A.w.kit[slot] && A.w.kit[slot].name);
    const B = setup(s, [[4, 0], [5, 1.5], [6, -1.5]], { level: 200 }), seq = B.w.castSeq || 0;
    B.press(slot, 5, 0); B.run(0.3); B.press('q', 5, 0); B.run(slot === 'en1' ? 1.5 : 0.6);
    ok((B.w.castSeq || 0) > seq, `${s}: ${slot} goes off`); if (slot !== 'c') ok(B.foes.some((e) => B.took(e) > 0), `${s}: ${slot} and Q strike`);
    B.run(8); ok(B.foes.every((e) => Number.isFinite(e.x) && Number.isFinite(e.hp)) && Number.isFinite(B.p.x), `${s}: ${slot} leaves everything where it can be found`);
  }
  const long = Object.entries(A.w.kit).filter(([, d]) => d && d.desc && d.desc.length > 520); ok(!long.length, `${s}: no skill says too much`, long.map(([k, d]) => `${k} ${d.desc.length}`).join());
}

{ // Whalesinger: the whale
  const A = setup('whalesinger', [[5, 0]]); A.run(3);
  ok(A.p.whale && A.p.whale.x > A.foes[0].x + 0.5, 'left alone, the whale goes to the far side of what she fights', A.p.whale && A.p.whale.x.toFixed(1));
  const h = A.took(A.foes[0]); A.run(2.5); ok(A.took(A.foes[0]) > h && A.m('slap').length > 0, 'and strikes it by itself');
  A.press('q', 0, -8); A.run(0.4); ok(D(A.p.whale, { x: 0, z: -8 }) < 1.5, 'Fluke sends it where she points', JSON.stringify([A.p.whale.x, A.p.whale.z]));
  A.run(3); ok(D(A.p.whale, { x: 0, z: -8 }) < 1.5, 'and it stays'); A.run(WHALE.hold); ok(A.p.whale.x > A.foes[0].x, 'and then it comes back to the fight');
  { const N = setup('whalesinger', [[5, 0]]); N.press('q', 10, 0, false); N.run(0.6); ok(N.p.whale.x > 8, 'pointed past them, it goes past them, with no key held for it', N.p.whale.x.toFixed(1)); const M = setup('whalesinger', [[5, 0]]); M.press('q', -9, -9, false); M.run(0.4); ok(M.took(M.foes[0]) > 0, 'pointed at nothing, it finds them itself'); }
  const B = setup('whalesinger', [[4, 0], [4, 6]]); B.press('q', 10, 0); B.run(0.5); ok(B.took(B.foes[0]) > 0 && B.took(B.foes[1]) === 0 && B.m('echo').length === 1, 'the Echo: what stands between them is struck too, what does not is not');
  const C = setup('whalesinger', [[1, 0], [1, 8]]); C.p.whale = null; C.press('q', 1, 8); C.run(0.3); const s0 = C.took(C.foes[1]); C.press('w', 0, 0); C.run(0.1); ok(C.foes[1].slowT > 0 && C.foes[0].slowT > 0 && C.took(C.foes[1]) > s0, 'Whalesong sounds from both of them');
  const E = setup('whalesinger', [[3, 0]]); E.press('q', 5, 0); E.run(0.3); E.press('w', 0, 0); ok(E.foes[0].stunT > 0 || E.foes[0].state === 'stunned', 'and sends to sleep whatever hears both');
  const F = setup('whalesinger', []); F.press('q', 12, 0); F.run(0.5); F.press('e', 12, 0); F.run(0.5); ok(F.p.x > 10, 'Slipstream carries her all the way to it', F.p.x.toFixed(1));
  { const N = setup('soulstitcher', [[4, 0], [4, 7], [-9, -6]]); for (const e of N.foes) { e.sewT = N.w.time + 9; e.sewPid = 0; e.sewLog = []; } N.p.qs = { n: 2, until: N.w.time + 9, full: 0 }; N.w.qStringShow(); N.press('q', 4, 0); N.run(0.7); const L = N.sig('needle', 'through'); ok(L.length === 3 && N.foes.every((e) => N.took(e) > 0) && L[0].x === 4 && L[2].last, 'the third Q runs the seam, through everyone sewn wherever they stand', L.length); }
  { const N = setup('soulstitcher', [[4, 0]]); N.foes[0].sewT = N.w.time + 9; N.foes[0].sewPid = 0; N.foes[0].sewLog = []; N.p.qs = { n: 2, until: N.w.time + 9, full: 0 }; N.w.qStringShow(); N.press('q', 4, 0); N.run(0.7); ok(N.sig('needle', 'through').length === 3, 'and one alone it goes through three times'); }
  { const N = setup('soulstitcher', [[6, 0]]); N.press('z', 6, 0); N.run(4); ok(N.w.projectiles.some((q) => q.sig === 'pin' && !q.dead), 'a pin stands its five seconds'); N.run(1.6); ok(!N.w.projectiles.some((q) => q.sig === 'pin' && !q.dead), 'and is gone after them (it stood for good)'); }
  const G = setup('whalesinger', [[6, 0]]); G.press('x', 12, 0); G.w.command({ type: 'aim', x: 12, z: 6 }); G.run(0.7); ok(G.p.ride && G.took(G.foes[0]) > 0 && G.p.x > 6, 'Whale Ride: over them', G.p.x.toFixed(1)); G.press('x', 12, 6); G.run(0.1); ok(!G.p.ride && G.sig('whaleride', 'off').length === 1, 'press again: off she gets, and it goes down'); const G2 = setup('whalesinger', []); G2.press('x', 12, 0); G2.run(MPK.ride.secs + 0.3); ok(!G2.p.ride && G2.sig('whaleride', 'off').length === 1, 'or by itself at the end');
  const H = setup('whalesinger', [[8, 3], [8, -3]]); H.press('b1', 8, 0); H.run(3); ok(Math.abs(H.foes[0].z) < 2.4 && H.took(H.foes[0]) > 0, 'Deep Call draws them in', H.foes[0].z.toFixed(1)); H.run(2.6); ok(H.sig('deepcall', 'rise').length === 1 && !(H.p.whale.under > H.w.time), 'and it comes up through them');
  const I = setup('whalesinger', [[2, 0]]); I.press('b2', 0, 0); I.run(0.1); ok(I.p.halo > 0 && I.p.bubble, 'Bubble, on herself with nobody near'); const b = I.took(I.foes[0]); I.p.halo = 0; I.run(0.1); ok(I.sig('bubble', 'pop').length === 1 && I.took(I.foes[0]) > b, 'burst, it strikes what is near');
  const J = setup('whalesinger', [[4, 0], [6, 2]]); J.press('b3', 12, 0); J.run(1.5); ok(J.foes.every((e) => J.took(e) > 0 && e.x > 9), 'The Swell carries them with it', J.foes.map((e) => e.x.toFixed(1)).join());
}
{ // Soulstitcher: the seam
  const A = setup('soulstitcher', [[4, 0], [7, 0], [2, 9]]); A.press('q', 8, 0); A.run(0.1);
  ok(A.as(() => A.w.sewn().length) === 2, 'the needle sews what it goes through', A.as(() => A.w.sewn().length)); const h = A.took(A.foes[1]);
  A.foes[1].x = A.foes[1].px = 0; A.foes[1].z = A.foes[1].pz = -9; A.run(0.5); A.press('q', 5, 0); A.run(0.1); const d1 = A.took(A.foes[1]) - h; ok(d1 > 0 && A.took(A.foes[2]) === 0, 'and a blow on one is felt by the other, wherever it has got to');
  const B = setup('soulstitcher', Array.from({ length: 9 }, (_, i) => [3 + i, 0])); for (let i = 0; i < 3; i++) { B.press('q', 12, 0); B.run(0.6); } ok(B.as(() => B.w.sewn().length) <= SEAM.most, 'six at the most', B.as(() => B.w.sewn().length));
  const C = setup('soulstitcher', [[6, 4], [6, -4]]); C.as(() => C.foes.forEach((e) => C.w.sew(e))); C.press('w', 0, 0); C.run(0.6); ok(D(C.foes[0], C.foes[1]) < 3.5, 'Pull Tight brings them together', D(C.foes[0], C.foes[1]).toFixed(1));
  const E = setup('soulstitcher', [[6, 0]]); E.press('x', 6, 0); E.run(0.2); E.foes[0].x = 14; E.run(0.1); ok(D(E.foes[0], { x: 6, z: 0 }) <= MPK.cradle.r + 0.1, "Cat's Cradle: it cannot leave"); E.press('x', 6, 0); E.run(0.1); ok(!E.p.cradle && E.sig('cradle', 'close').length === 1, 'press again and it closes'); ok(D(E.p, { x: 6, z: 0 }) < 1.6, 'and she is in the middle of it', JSON.stringify([E.p.x, E.p.z]));
  const F = setup('soulstitcher', [[4, 0]]); F.press('q', 6, 0); F.run(0.5); const f = F.took(F.foes[0]); F.press('b1', 0, 0); F.run(0.05); ok(F.took(F.foes[0]) > f, 'Backstitch goes back over it');
  const G = setup('soulstitcher', [[4, 0], [5, 2]]); G.as(() => G.foes.forEach((e) => G.w.sew(e))); G.press('b2', 0, 0); G.run(0.05); ok(G.p.halo > 0 && G.as(() => G.w.sewn().length) === 0, 'Patchwork: the threads into halos');
  const one = (sewn) => { const H = setup('soulstitcher', [[4, 0]]); if (sewn) H.as(() => H.w.sew(H.foes[0])); H.press('b3', 9, 0); H.run(0.05); return H.took(H.foes[0]); }; ok(Math.abs(one(true) / one(false) - 1 - MPK.ripper.sewn) < 0.25, 'Seam Ripper tears a sewn one harder', (one(true) / one(false)).toFixed(2));
}
{ // (2.77.5) Dawnwing: Lift. Ko Ko, 28 December 2026: "I want it to be a melee variant ... Please rework dawnwing's entire kit" (the roads of light, and what was asked of them here, are gone)
  const D1 = (spots, o) => setup('dawnwing', spots, o), step = (A, n) => { A.p.qs = { n, until: A.w.time + 9, full: 0 }; A.w.qStringShow(); };
  const A = D1([[3, 0], [3, 3], [-3, 0]]); A.press('q', 9, 0); A.run(0.05); ok(A.took(A.foes[0]) > 0 && !A.took(A.foes[1]) && A.p.lift === 1, 'Q: a thrust, and a step of Lift', A.p.lift);
  A.run(0.5); A.press('q', 9, 0); A.run(0.05); ok(A.took(A.foes[1]) > 0 && !A.took(A.foes[2]) && A.p.lift === 2, 'then a wide cut before her', A.p.lift);
  A.run(0.5); A.press('q', 9, 0); A.run(0.05); ok(A.foes[0].airT > 0 && A.p.lift === 3 && A.m('climb').some((e) => e.full), 'then up from the ground, and they are in the air', JSON.stringify([A.p.lift, A.foes[0].airT, A.m('climb').map((e) => [e.n, e.full]), A.all.filter((e) => e.type === 'sig').map((e) => e.k)])); A.run(LIFT.secs + 0.2); ok(!A.p.lift, 'left alone, she comes down');
  { const L = D1([[8, 0]]); L.press('q', 8, 0, false); L.run(0.4); ok(L.p.x > 2 && L.took(L.foes[0]) > 0, 'just out of reach, she steps in to thrust', L.p.x.toFixed(1)); }
  const land = (n, slot = 'w', x = 8) => { const B = D1([[x, 0], [x, MPK.alight.r + 1.3]], { level: 60 }); B.p.lift = n; B.p.liftT = 1e9; B.press(slot, x, 0); B.run(slot === 'b3' ? 0.74 : 0.5); return B; }, b0 = land(0), b3 = land(3);
  ok(Math.abs(b3.took(b3.foes[0]) / b0.took(b0.foes[0]) - 1 - 3 * LIFT.more) < 0.06, 'Alight: harder for every step', (b3.took(b3.foes[0]) / b0.took(b0.foes[0])).toFixed(2)); ok(!b0.took(b0.foes[1]) && b3.took(b3.foes[1]) > 0, 'and wider'); ok(!b3.p.lift && b3.p.halo > 0.07 * b3.p.stats.maxHp && !(b0.p.halo > 0), 'spent, and a shield for it', b3.p.halo / b3.p.stats.maxHp);
  { const G = D1([[5, 0]]), h = G.w.addHero(7, { name: 'Friend', save: { v: 2, level: 60 }, cls: 'warrior' }) || G.w.heroes.find((q) => q.pid === 7); h.player.x = h.player.px = 7; h.player.z = h.player.pz = 2; h.player.autoAttack = false; G.p.lift = 3; G.p.liftT = 1e9; G.press('w', 5, 0); G.run(0.5); ok(h.player.halo > 0.07 * h.player.stats.maxHp, 'a friend near is under it too', h.player.halo); }
  const E = D1([[5, 0], [12, 0]]); E.press('x', 5, 0); E.run(0.6); ok(E.foes[0].x > 8 && E.took(E.foes[1]) > 0, 'Snatch carries one off and drops it on the others', E.foes[0].x.toFixed(1));
  const Z = D1([[4, 0.5], [-4, 0]]); Z.press('z', 9, 0); Z.run(0.05); ok(Z.took(Z.foes[0]) > 0 && !Z.took(Z.foes[1]) && Z.p.lift === 1, 'Sunflash: before her, not behind', JSON.stringify([Z.took(Z.foes[0]), Z.took(Z.foes[1]), Z.p.lift]));
  const W = D1([[4, 0]]); W.press('e', 8, 0); W.run(0.3); const e1 = W.p.cd.e, W2 = D1([]); W2.press('e', 8, 0); W2.run(0.3); ok(W.p.lift === 1 && e1 < W2.p.cd.e - 0.3 && !W2.p.lift, 'Wingbeat: through somebody, a step, and sooner back', `${e1.toFixed(2)} ${W2.p.cd.e.toFixed(2)}`);
  const F = D1([[3, 0], [0, 4], [9, 0]]); F.press('b2', 0, 0); F.run(0.1); ok(F.foes[0].airT > 0 && F.foes[1].airT > 0 && F.p.lift === 3 && !F.took(F.foes[2]), "Lark's Rise: up they go, and her Lift is full"); const f = F.took(F.foes[0]); F.run(1); ok(F.took(F.foes[0]) > f && F.sig('larksrise', 'run').length === MPK.lark.n, 'and run through before they are down');
  const N = (n) => { const G = D1([[9, 0]]); G.p.lift = n; G.p.liftT = 1e9; G.press('b3', 9, 0); G.run(1.8); return G; }, n0 = N(0), n3 = N(3); ok(n0.took(n0.foes[0]) > 0 && D(n0.p, { x: 9, z: 0 }) < 2.5, 'Noonfall: up, and down on them'); ok(n0.m('spear').length === MPK.noon.spears && n3.m('spear').length === MPK.noon.spears + 3, 'and spears after her, one more a step', `${n0.m('spear').length} ${n3.m('spear').length}`);
  const H = D1([[2, 0]]); H.press('b1', 0, 0); H.run(3.2); ok(H.took(H.foes[0]) > 0 && H.p.sunwheel && H.p.lift === 3, 'Sunwheel turns as she goes, and lifts her', H.p.lift); H.press('w', 3, 0); H.run(3.3); ok(H.p.sunwheel, 'coming down keeps it turning'); H.run(1.6); ok(!H.p.sunwheel, 'and it stops');
  const M = D1([[3, 0]]); M.press('r', 0, 0); M.run(0.2); ok(M.p.lift === 3, 'the Morning: her Lift is full'); M.press('w', 5, 0); M.run(0.6); ok(M.p.lift === 3 && M.p.halo > 0, 'and full again, however often it is spent', M.p.lift);
  const X = D1([[2, 0]], { level: 90 }); X.press('en1', 0, 0); X.run(3.4); ok(X.p.lift === 3, 'as Folded Wings open she is as high as she goes', JSON.stringify([X.p.lift, X.p.xGuardT, X.all.filter((e) => e.type === 'sig').map((e) => e.sig + e.k)]));
}
for (const s of MENDER_SPECS) { // what the 2nd and 3rd Jobs add to R and S (sim/evolve.js)
  const A = setup(s, [[4, 0], [5, 1]], { level: 120 }); ok(A.as(() => A.w.evoOn('x', 'haven') && A.w.evoOn('x', 'ring') && A.w.evoOn('c', 'still') && A.w.evoOn('c', 'twice')), `${s}: all four are on at 120`);
  A.press('x', 6, 0); A.run(0.5); A.press('x', 6, 0); A.run(0.3); ok(A.p.halo > 0, `${s}: where R ends, a halo`); A.run(0.9); ok(A.all.some((e) => e.type === 'sig' && e.sig === 'farbell' && e.k === 'land'), `${s}: and the place is struck again`);
  const B = setup(s, [[2, 0]], { level: 120 }); B.press('c', 0, 0); B.run(0.1); ok(B.foes[0].slowT > 0, `${s}: S slows, in time`); B.run(1); ok(B.sig({ whalesinger: 'rainsong', soulstitcher: 'redstring', dawnwing: 'mantle' }[s], 'cast').length === 2, `${s}: and strikes again`);
}
{ // (2.77.4) S, each path's own
  const A = setup('whalesinger', [[3, 0]]); A.p.hp = A.p.stats.maxHp * 0.3; A.press('c', 0, 0); A.run(0.1); const h0 = A.p.hp / A.p.stats.maxHp; ok(h0 > 0.33 && A.took(A.foes[0]) > 0, 'Rainsong mends at once, and strikes what is near', h0); A.run(5.5); ok(A.p.hp / A.p.stats.maxHp > h0 + 0.07, 'and goes on mending', A.p.hp / A.p.stats.maxHp); A.run(1); ok(!A.p.rain, 'until the rain stops');
  const B = setup('soulstitcher', [[3, 0]]); B.p.stats.crit = 0; B.press('z', 3, 0); B.run(0.05); B.run(6); const b0 = B.took(B.foes[0]); B.press('c', 0, 0); B.run(0.1); ok(B.p.redT > 0 && B.p.redMore === 0.2 && B.took(B.foes[0]) > b0, 'Red String: all tied to it hit a fifth harder'); B.run(8.2); ok(!(B.p.redT > 0), 'for eight seconds');
  const C = setup('dawnwing', [[3, 0]]); C.p.slowT = 5; C.p.slow = 0.5; C.press('c', 0, 0); C.run(0.1); const c0 = C.took(C.foes[0]); ok(C.p.halo > C.p.stats.maxHp * 0.14 && !(C.p.slowT > 0), 'Under My Wing: a wing that takes the blows, and no slow left'); C.run(6.2); ok(!(C.p.halo > 0) && C.took(C.foes[0]) > c0 && C.sig('mantle', 'pop').length === 1, 'and it bursts as it opens');
}
{ // ...and to a friend, well across the room
  const pal = (A, x) => { const h = A.w.addHero(7, { name: 'Friend', save: { v: 2, level: 60 }, cls: 'warrior' }) || A.w.heroes.find((q) => q.pid === 7); h.player.x = h.player.px = x; h.player.z = h.player.pz = 0; h.player.autoAttack = false; return h; };
  const A = setup('whalesinger', [[3, 0]]), f = pal(A, 12); f.player.hp = f.player.stats.maxHp * 0.3; A.press('c', 0, 0); A.run(3.2); ok(f.player.hp > f.player.stats.maxHp * 0.37, 'it rains on a friend 12 m off', f.player.hp / f.player.stats.maxHp);
  const B = setup('soulstitcher', [[3, 0], [9, 5]]), g = pal(B, 12); for (const e of B.foes) { e.sewT = B.w.time + 20; e.sewPid = B.w.heroes[0].pid; e.sewLog = []; } B.press('c', 0, 0); B.run(0.2); const t1 = B.took(B.foes[1]); B.w.as(g, () => B.w.hitEnemy(B.foes[0], 1000, { source: 'q', canCrit: false })); ok(g.player.redT > 0 && B.took(B.foes[1]) > t1, 'a friend on the string strikes one sewn enemy, and the other feels it', B.took(B.foes[1]) - t1);
  const C = setup('dawnwing', [[3, 0]]), d = pal(C, 12); C.press('c', 0, 0); C.run(0.2); ok(d.player.halo > d.player.stats.maxHp * 0.14, 'the wing folds round a friend');
}
for (const s of MENDER_SPECS) { // the same fight twice is the same fight
  const go = () => { const A = setup(s, [[4, 0], [5, 2], [8, -2]], { level: 120 }); for (const k of ['q', 'w', 'z', 'q', 'x', 'b1', 'e', 'q', 'b3', 'r', 'q', 'w', 'en1']) { A.press(k, 6, 0); A.run(0.5); } return A.foes.map((e) => e.hp.toFixed(3) + e.x.toFixed(4)).join() + A.p.x.toFixed(4); }; ok(go() === go(), `${s}: deterministic`);
}
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
