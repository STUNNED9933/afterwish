// The Mender (sim/mender.js, docs/design/mender.md): not open to players yet, and what it does once it is. Ko Ko: "add the heal class ... unique and fun to play, even solo."
import './helpers/legacy-skills.mjs';
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { CLASSES, CLASS_IDS } from '../src/sim/classes.js';
import { openMender } from '../src/sim/menderopen.js';
import { MENDER } from '../src/sim/mender.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };
const HP = 1e12, T = CONFIG.TICK;

if (!CONFIG.MENDER) { // closed: not a name of hers in any table a player's screen is made from
  const { SPECS } = await import('../src/sim/talents.js'), { NPCS, QUESTS, SIGNS, ORIGINS } = await import('../src/sim/story.js'), { MAPS } = await import('../src/sim/maps.js'), { TITLES } = await import('../src/sim/titles.js'), { LINKS } = await import('../src/sim/links.js'), { MAIN_ORDER, MAIN_QUESTIONS } = await import('../src/ui/findmain.js');
  const all = JSON.stringify([Object.keys(SPECS), NPCS, QUESTS, SIGNS, ORIGINS, Object.keys(MAPS), TITLES.map((t) => [t.name, t.how]), LINKS, MAIN_ORDER, MAIN_QUESTIONS]);
  ok(!/whalesinger|soulstitcher|dawnwing|Bellamy|Morwenna/i.test(all), 'closed: nobody in the game speaks of her', (all.match(/.{40}(whalesinger|soulstitcher|dawnwing|Bellamy|Morwenna).{20}/i) || [''])[0]);
}
if (!CONFIG.MENDER) { ok(!CLASSES.mender && !CLASS_IDS.includes('mender'), 'closed: there is no such class anywhere, for a save or a server to name'); }
openMender();
ok(CLASSES.mender && CLASS_IDS.filter((c) => c === 'mender').length === 1, 'opened: in the tables, once');

function setup(spots = [], o = {}) {
  const w = new World({ seed: 5, mode: 'explore', cls: 'mender', save: { v: 2, level: o.level || 28, job1: true } }), p = w.player;
  for (let i = 0; i < 4; i++) w.step(T);
  p.job1 = true; w.map.safe = false; w.enemies.length = 0; w.obstacles = []; p.autoAttack = false; p.x = p.px = 0; p.z = p.pz = 0; p.stats.crit = 0; p.stats.cdReset = 0;
  const foes = spots.map(([dx, dz]) => { const e = w.spawnEnemy('grunt', { x: dx, z: dz, level: p.level }); e.x = e.px = dx; e.z = e.pz = dz; e.maxHp = e.hp = HP; e.state = 'recover'; e.t = 1e9; e.atkCds = {}; return e; });
  const all = [];
  const run = (secs) => { for (let i = 0; i < Math.round(secs / T); i++) { w.step(T); all.push(...w.events); w.events.length = 0; for (const e of foes) if (!e.dead && e.state !== 'stunned') { e.state = 'recover'; e.t = 1e9; } } };
  const press = (slot, x, z) => { p.cd[slot] = 0; p.mp = p.stats.maxMp; w.command({ type: 'cast', sure: true, slot, x, z }); run(T); };
  run(0.05);
  return { w, p, foes, run, press, all, took: (e) => HP - e.hp, sig: (s, k) => all.filter((e) => e.type === 'sig' && e.sig === s && (!k || e.k === k)), m: (k) => all.filter((e) => e.type === 'mender' && e.k === k) };
}
const hurt = (p, f) => { p.hp = p.stats.maxHp * f; };

{ // she stands, equipped, with her seven keys
  const { w, p } = setup();
  ok(w.cls === 'mender' && p.stats.ad > 0 && p.stats.maxHp > 0, 'a Mender', `${Math.round(p.stats.ad)} ${Math.round(p.stats.maxHp)}`);
  ok(['q', 'z', 'e', 'x', 'w', 'c', 'r'].every((s) => w.kit[s] && w.abilityUnlocked(s)), 'all seven keys at 28');
  ok(p.equipped.weapon && p.equipped.weapon.cls === 'mender', 'with a weapon of her own', JSON.stringify(p.equipped.weapon && [p.equipped.weapon.cls, p.equipped.weapon.name]));
  const long = Object.values(CLASSES.mender.abilities).filter((d) => d.desc.length > 420); ok(!long.length, 'no skill says too much', long.map((d) => `${d.name} ${d.desc.length}`).join());
}
{ // Peal: two before her, one round whom she strikes (2.77.3: it was all round her, though it locked on somebody), and Grace goes into the third
  const A = setup([[2.4, 0], [8.4, 0]]);
  A.press('q', 5, 0); A.run(0.6); ok(A.took(A.foes[0]) > 0 && A.took(A.foes[1]) === 0, 'Peal: the first ring strikes what is before her');
  A.press('q', 5, 0); A.run(0.6); const t1 = A.took(A.foes[0]);
  ok(A.p.grace > 0.02, 'unhurt, its mends are Grace', A.p.grace);
  A.p.grace = 0; A.press('q', 5, 0); A.run(0.1); const plain = A.took(A.foes[0]) - t1;
  ok(A.took(A.foes[1]) > 0 && A.sig('peal', 'great').length === 1, 'the third is a ring round whom she strikes, past where she could reach herself');
  const B = setup([[2.4, 0]]); for (let i = 0; i < 2; i++) { B.press('q', 5, 0); B.run(0.6); } const t2 = B.took(B.foes[0]); B.p.grace = MENDER.grace.max; B.p.graceAt = B.w.time; B.press('q', 5, 0); B.run(0.1);
  const full = B.took(B.foes[0]) - t2; ok(Math.abs(full / plain - 2.5) < 0.1 && B.p.grace < 0.05, 'and with all her Grace it is two and a half times as hard, and the Grace is spent', (full / plain).toFixed(2));
}
{ // hurt, a mend is a mend; nothing overfills
  const A = setup([[2.4, 0]]); hurt(A.p, 0.5); const h0 = A.p.hp; A.press('q', 5, 0); A.run(0.1);
  ok(A.p.hp > h0 && !(A.p.grace > 0), 'hurt, the same key mends her and makes no Grace', ((A.p.hp - h0) / A.p.stats.maxHp).toFixed(4));
  const B = setup([[2.4, 0]]); B.press('q', 5, 0); B.run(0.1); ok(B.p.hp <= B.p.stats.maxHp, 'never past full');
  const C = setup([]); C.press('q', 5, 0); C.run(0.1); ok(!(C.p.grace > 0), 'a ring that strikes nothing mends nothing');
  const D = setup([]); hurt(D.p, 0.2); const h = D.p.hp; for (let i = 0; i < 20; i++) D.w.mendHero(D.w.cur, 0.05); ok((D.p.hp - h) / D.p.stats.maxHp <= MENDER.cap + 1e-3 && D.p.grace > 0.2, 'no more than the cap at once, the rest Grace', ((D.p.hp - h) / D.p.stats.maxHp).toFixed(3));
}
{ // Lantern Seed
  const A = setup([[6, 0], [12, 0]]); hurt(A.p, 0.5); A.press('z', 6, 0); A.run(3.2);
  ok(A.took(A.foes[0]) > 0 && A.took(A.foes[1]) === 0 && A.sig('lantern', 'toll').length >= 3, 'Lantern Seed: once a second on what is near it');
  const h0 = A.p.hp; A.p.x = A.p.px = 5; A.run(1.2); ok(A.p.hp > h0 + A.p.stats.maxHp * 0.01, 'and it mends who stands in it');
  A.run(4); const n = A.sig('lantern', 'toll').length; A.run(2); ok(n === 6 && A.sig('lantern', 'toll').length === 6, 'six beats, and out', n);
  const B = setup([]); for (let i = 0; i < 4; i++) { B.press('z', 3 + i, 0); B.run(0.5); } ok(B.w.projectiles.filter((o) => o.sig === 'lantern' && !o.dead).length === MENDER.lantern.most, 'two of them at most');
}
{ // Lift
  const A = setup([[3, 0], [4, 0.5], [3, 6]]); hurt(A.p, 0.5); const h0 = A.p.hp; A.press('e', 8, 0); A.run(0.4);
  ok(A.p.x > 7 && A.took(A.foes[0]) > 0 && A.took(A.foes[2]) === 0, 'Lift: through what is in the way', A.p.x.toFixed(1));
  ok(Math.abs((A.p.hp - h0) / A.p.stats.maxHp - 2 * MENDER.lift.mend) < 0.006, 'a mend for each', ((A.p.hp - h0) / A.p.stats.maxHp).toFixed(3));
}
{ // Farbell
  const A = setup([[9, 0]]); hurt(A.p, 0.5); A.press('x', 9.5, 0); A.run(0.6); const t0 = A.took(A.foes[0]);
  ok(t0 > 0 && A.p.x < 0.5, 'Farbell: it rings where it lands, and she has not moved'); const h0 = A.p.hp;
  A.w.command({ type: 'cast', sure: true, slot: 'x', x: 0, z: 0 }); A.run(0.1); ok(A.p.x > 8 && A.took(A.foes[0]) > t0 * 2 && A.p.hp > h0 && A.foes[0].state === 'stunned', 'again: she is where it is, it rings harder, stuns and mends', A.p.x.toFixed(1));
  const B = setup([]); B.press('x', 9, 0); B.run(4.5); B.p.cd.x = 9; B.w.command({ type: 'cast', sure: true, slot: 'x', x: 0, z: 0 }); B.run(0.2); ok(B.p.x < 0.5, 'left too long, it is gone');
}
{ // Kindly Light
  const A = setup([[5, 0], [9, 0.4], [5, 5]]); hurt(A.p, 0.5); A.press('w', 10, 0); A.run(0.3); const h0 = A.p.hp, t0 = A.took(A.foes[0]); A.run(0.6);
  ok(t0 > 0 && A.took(A.foes[0]) > t0 * 1.5 && A.took(A.foes[2]) === 0, 'Kindly Light: out, and home');
  ok((A.p.hp - h0) / A.p.stats.maxHp > 1.7 * MENDER.light.mend, 'and home it mends, for the two it struck', ((A.p.hp - h0) / A.p.stats.maxHp).toFixed(3));
}
{ // Second Wind
  const A = setup([[2, 0], [0, 3]]); A.press('c', 1, 0); A.run(0.5);
  ok(Math.hypot(A.foes[0].x, A.foes[0].z) > 3 && A.p.halo > A.p.stats.maxHp * 0.065, 'Second Wind: thrown back, and a halo that is larger for two', (A.p.halo / A.p.stats.maxHp).toFixed(3));
  const h0 = A.p.hp, halo = A.p.halo; A.w.hitPlayer(halo * 0.2, { src: A.foes[0] }); ok(A.p.hp === h0 && A.p.halo < halo, 'the halo goes first', `${A.p.hp} ${h0} ${A.p.halo} ${halo}`);
  A.run(MENDER.wind.secs + 0.2); ok(!(A.p.halo > 0), 'and runs out');
}
{ // Evensong
  const A = setup([[6, 0], [6, 5], [20, 0]]); hurt(A.p, 0.3); const h0 = A.p.hp; A.press('r', 6, 0); A.run(1.5);
  ok(A.took(A.foes[0]) > 0 && A.took(A.foes[1]) > 0 && A.took(A.foes[2]) === 0 && A.foes[0].slowT > 0, 'Evensong: struck and slowed within 7 m'); A.run(5.5);
  ok(A.sig('evensong', 'toll').length === 6 && A.p.hp > h0 + A.p.stats.maxHp * 0.1, 'six tolls, and she is mended by them', ((A.p.hp - h0) / A.p.stats.maxHp).toFixed(3));
}
{ // Grace fades
  const A = setup([]); A.w.graceAdd(0.2); A.run(9.5); ok(A.p.grace > 0.19, 'Grace keeps for ten seconds'); A.run(6); ok(!(A.p.grace > 0), 'then fades', A.p.grace);
}
{ // a friend: the one hurt most, whoever it is
  const A = setup([[2.4, 0]]), h = A.w.addHero(7, { name: 'Friend', save: { v: 2, level: 28 }, cls: 'warrior' }) || A.w.heroes.find((q) => q.pid === 7), f = h.player;
  A.run(0.1); f.x = f.px = -3; f.z = f.pz = 0; hurt(f, 0.4); hurt(A.p, 0.8); const a0 = A.p.hp / A.p.stats.maxHp, b0 = f.hp / f.stats.maxHp; A.press('q', 5, 0); A.run(0.05);
  ok(f.hp / f.stats.maxHp > b0 + 0.008 && A.p.hp / A.p.stats.maxHp < a0 + 0.004, 'a mend goes to the friend who is hurt more', `${(f.hp / f.stats.maxHp - b0).toFixed(4)} ${(A.p.hp / A.p.stats.maxHp - a0).toFixed(4)}`);
  A.press('c', 1, 0); ok(f.halo > 0 && A.p.halo > 0, 'and Second Wind gives them both a halo');
}
{ // the same twice
  const go = () => { const A = setup([[3, 0], [4, 2]]); for (const s of ['q', 'z', 'x', 'w', 'e', 'c', 'r', 'q']) { A.press(s, 4, 1); A.run(0.4); } return JSON.stringify([A.p.x, A.p.z, A.p.hp, A.p.grace, A.foes.map((e) => e.hp)]); };
  ok(go() === go(), 'the same keys give the same fight');
}
{ // her save is hers
  const A = setup([]), s = A.w.toSave(), w2 = new World({ seed: 1, mode: 'explore', cls: 'mender', save: JSON.parse(JSON.stringify(s)) }); ok(w2.player.level === 28 && w2.player.equipped.weapon.cls === 'mender' && !('grace' in s) && !('halo' in s), 'saved and loaded, with nothing of a fight in it');
}
console.log(`mender: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
