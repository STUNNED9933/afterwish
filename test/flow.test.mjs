// (1.44) Flow: heavy blows whose recovery a skill can cut short, skills that throw the hero back, and chains.
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { SPECS } from '../src/sim/talents.js';
import { BOOK, LINKS } from '../src/sim/skillbook.js';
import { FLOW, BASE_LINKS } from '../src/sim/signature.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const HP = 1e12;
function setup(spec, spots) {
  const w = new World({ seed: 5, mode: 'explore', cls: SPECS[spec].cls, save: { v: 2, level: 80 } }), p = w.player;
  w.command({ type: 'chooseSpec', id: spec }); for (let i = 0; i < 4; i++) w.step(CONFIG.TICK);
  w.map.safe = false; w.enemies.length = 0; p.autoAttack = false;
  const foes = spots.map(([dx, dz]) => { const e = w.spawnEnemy('grunt', { x: p.x + dx, z: p.z + dz, level: p.level }); e.x = e.px = p.x + dx; e.z = e.pz = p.z + dz; e.maxHp = HP; e.hp = HP; e.state = 'recover'; e.t = 1e9; e.atkCds = {}; return e; });
  const all = [];
  const run = (secs) => { const evs = []; for (let i = 0; i < Math.round(secs * 60); i++) { w.step(CONFIG.TICK); for (const ev of w.events) { evs.push(ev); all.push(ev); } w.events.length = 0; for (const e of foes) if (!e.dead && e.state !== 'stunned') { e.state = 'recover'; e.t = 1e9; } } return evs; };
  const press = (slot, x, z) => w.command({ type: 'cast', slot, x: p.x + x, z: p.z + z });
  const took = (e) => (e.dead ? HP : HP - e.hp);
  const sig = (k) => all.filter((ev) => ev.type === 'sig' && ev.k === k);
  run(0.05);
  return { w, p, foes, run, press, took, all, sig };
}
{ // a heavy blow: wound up, then it goes, then a recovery
  const A = setup('pyromancer', [[0, 6], [8, 0]]), H = BOOK.pyromancer.b3.heavy;
  A.press('b3', 0, 10); A.run(H.wind - 0.1);
  const early = A.took(A.foes[0]), phase = A.p.sigHeavy && A.p.sigHeavy.phase;
  A.press('q', 8, 0); A.run(0.02);
  ok(H && phase === 'wind' && early === 0 && A.sig('wind').length === 1 && !(A.p.cd.q > 0), 'a heavy blow winds up first: nothing lands yet, and another skill cannot cut in (he is committed)');
  A.run(0.2);
  const z0 = A.p.z;
  ok(A.p.sigHeavy && A.p.sigHeavy.phase === 'recover' && A.w.projectiles.some((q) => q.sig === 'wheel'), 'then it goes, and the recovery begins');
  // (2.15.4) Q's wait is read just after the press: Q is free for everyone now (0.35 s at most), so 0.6 s on it is over
  A.run(0.1); A.press('q', 8 - (A.p.x), 0); A.run(0.02); const qWait = A.p.cd.q; A.run(0.58);
  const B = setup('pyromancer', [[0, 6], [8, 0]]); B.p.x = B.p.px = A.p.x; B.p.z = B.p.pz = A.p.z; B.press('q', 8 - B.p.x, 0 - B.p.z + B.p.z - B.p.z); B.run(0.6);
  const ratio = A.took(A.foes[1]) / Math.max(1, B.took(B.foes[1]));
  ok(qWait > 0 && A.sig('flow').length === 1 && !A.sig('flow')[0].chain && !A.p.sigHeavy && ratio > 1.1 && ratio < 1.35, 'a skill pressed in the recovery cuts it short and hits 20% harder', ratio.toFixed(2));
  ok(Math.abs((A.sig('recoil')[0] || {}).tz - (A.sig('recoil')[0] || {}).z) > 2.5, 'and the Sun Wheel throws her back as it leaves', JSON.stringify(A.sig('recoil')[0] || null).slice(0, 80));
}
{ // a dash or blink in the wind-up calls it off
  const A = setup('frostbinder', [[6, 0]]), mover = 'e';
  A.press('b3', 8, 0); A.run(0.2); A.press(mover, 0, 6); A.run(0.6);
  ok(mover && !A.p.sigHeavy && A.sig('feint').length === 1 && !A.w.projectiles.some((q) => q.sig === 'plough') && Math.abs(A.p.cd.b3 - (A.w.abilityCooldown('b3') * FLOW.feint - 0.6)) < 0.3, 'a dash or blink in the wind-up calls the blow off and gives back most of its cooldown', `${mover} ${A.p.cd.b3.toFixed(1)}`);
}
{ // recoil
  const A = setup('corsair', [[9, 0]]); const x0 = A.p.x; A.press('b2', 10, 0); A.run(0.4);
  ok(A.p.x < x0 - 4 && A.took(A.foes[0]) > 0, 'Chain Shot throws her 4.5 m back from where she aimed', (x0 - A.p.x).toFixed(1));
  const B = setup('corsair', [[9, 0]]); const bx = B.p.x; B.press('b2', -10, 0); B.run(0.4);
  ok(B.p.x > bx + 4, 'aimed behind her, it carries her forward', (B.p.x - bx).toFixed(1));
  const C = setup('sharpshooter', [[8, 0]]); const cx = C.p.x; C.press('b3', 10, 0); C.run(2.05); C.press('b3', 10, 0); C.run(0.4);
  ok(C.p.x < cx - 5, 'a full Long Draw throws her 6 m back', (cx - C.p.x).toFixed(1));
}
{ // chains
  const A = setup('assassin', [[5, 0]]), full = A.w.abilityCooldown('b2');
  A.press('b1', 5, 0); A.run(0.1); A.press('b2', 5, 0); A.run(0.02);
  ok(A.sig('flow').length === 1 && A.sig('flow')[0].chain && Math.abs(A.p.cd.b2 - full * FLOW.chainCd) < 0.2, 'Hush into There and Back: at once, and back 30% sooner', `${A.p.cd.b2.toFixed(1)} of ${full.toFixed(1)}`);
  const B = setup('assassin', [[5, 0]]);
  B.press('b1', 5, 0); B.run(FLOW.window + 0.5); B.press('b2', 5, 0); B.run(0.02);
  ok(B.sig('flow').length === 0 && Math.abs(B.p.cd.b2 - full) < 0.2, 'after 3 seconds the chain has closed');
  const C = setup('berserker', [[3, 0], [9, 0]]);
  C.press('b1', 9, 0); C.run(1.2); const t0 = C.took(C.foes[0]) + C.took(C.foes[1]); C.press('b3', 6, 0); C.run(0.15);
  ok(C.sig('wind').length === 0 && C.sig('flow').some((e) => e.chain) && C.took(C.foes[0]) + C.took(C.foes[1]) > t0, 'Red Road into Send Off: the kick comes with no wind-up', `${C.sig('wind').length} wind-ups`);
  const bad = [];
  for (const [spec, list] of Object.entries(LINKS)) { if (list.length < 1) bad.push(spec); for (const [a, b] of list) if (!BOOK[spec][a] || !BOOK[spec][b] || !BOOK[spec][b].linkFrom.includes(a) || !BOOK[spec][a].desc.includes(`Chains into ${BOOK[spec][b].name}.`) || !BOOK[spec][b].desc.includes(`of ${BOOK[spec][a].name} it goes off at once`)) bad.push(`${spec} ${a}>${b}`); }
  ok(Object.keys(LINKS).length === 12 && bad.length === 0, 'every subclass has a chain, and both skills say so', bad.join(', '));
}
{ // (1.51) Tempo, and the chain route through every kit
  const A = setup('pyromancer', [[8, 0]]); const dq = () => A.took(A.foes[0]);
  const hit = (slot) => { A.p.cd[slot] = 0; A.p.castLock = 0; A.p.sigLink = null; const t0 = dq(); A.press(slot, 8, 0); A.run(0.5); return dq() - t0; };
  A.p.tempoUntil = 0; const first = hit('z'); const same = hit('z'); A.run(FLOW.tempoFor + 0.5); const cold = hit('z');
  ok(A.p.tempo === 1 && Math.abs(same / first - 1) < 0.2 && Math.abs(cold / first - 1) < 0.2, 'the same skill twice running adds no beat', `${A.p.tempo}`);
  A.run(FLOW.tempoFor + 0.5); for (const k of ['z', 'c', 'q', 'x', 'w', 'b1']) hit(k);
  ok(A.p.tempo === FLOW.tempoMax && A.all.filter((e) => e.type === 'tempo').length >= 5, 'each different skill in a row adds a beat, up to five', String(A.p.tempo));
  A.run(FLOW.tempoFor + 0.3); A.p.cd.z = 0; A.press('z', 8, 0); A.run(0.1);
  ok(A.p.tempo === 1, 'and it falls away after 4 seconds without a skill');
  const B = setup('assassin', [[4, 0]]), full = B.w.abilityCooldown('q');
  B.press('e', 3, 0); B.run(0.45); B.p.castLock = 0; B.press('q', B.foes[0].x - B.p.x, B.foes[0].z - B.p.z); B.run(0.03);
  ok(B.sig('flow').some((e) => e.chain) && B.p.cd.q > 0 && B.p.cd.q < full * FLOW.chainCd + 0.2, 'the route every kit shares: its E chains into its Q (at once, 30% sooner)', `${B.p.cd.q.toFixed(2)} of ${full.toFixed(2)}`);
  ok(BASE_LINKS.length === 3, 'E into Q, Q into the first book skill, W into the second');
}
console.log(`flow: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
