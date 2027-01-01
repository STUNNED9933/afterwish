// (1.67) Blood Debt, Afterimage, Powder Casks (sim/reworks.js).
import './helpers/atnothing.mjs';
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { REWORK } from '../src/sim/reworks.js';
import { SIG2 } from '../src/sim/signature2.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const CLS = { berserker: 'warrior', samurai: 'warrior', corsair: 'rogue' };
const make = (spec) => { const w = new World({ seed: 9, mode: 'explore', cls: CLS[spec], save: { v: 2, level: 100 } }); w.command({ type: 'chooseSpec', id: spec }); for (let i = 0; i < 4; i++) w.step(CONFIG.TICK); w.enemies.length = 0; return w; };
const run = (w, secs) => { const evs = []; for (let i = 0; i < Math.round(secs * 60); i++) { w.step(CONFIG.TICK); evs.push(...w.events); w.events.length = 0; } return evs; };
const foe = (w, dx, dz, hp = 1e9) => { const p = w.player, e = w.spawnEnemy('grunt', { x: p.x + dx, z: p.z + dz, level: 100 }); e.x = e.px = p.x + dx; e.z = e.pz = p.z + dz; e.maxHp = e.hp = hp; e.state = 'recover'; e.t = 1e9; e.dmgMult = 0; return e; };
const cast = (w, slot, x, z) => { const p = w.player; p.cd[slot] = 0; p.castLock = 0; w.command({ type: 'cast', sure: true, slot, x, z }); };
{ // (1.69) Blood Frenzy (in Battle Trance's place), and the Blood Debt it leaves
  const S = SIG2.trance;
  const w = make('berserker'), p = w.player; p.hp = p.stats.maxHp;
  ok(w.kit.b2 && w.kit.b2.sig === 'trance' && w.kit.b2.name === 'Blood Frenzy' && w.kit.b3.sig === 'kick', 'the Berserker has Blood Frenzy and Send Off', JSON.stringify([w.kit.b2 && w.kit.b2.name, w.kit.b3 && w.kit.b3.sig]));
  const e = foe(w, 3, 0), far = foe(w, 12, 0);
  cast(w, 'b2', p.x + 1, p.z); run(w, 0.1);
  const hp0 = p.hp; w.hitEnemy(e, 100, { source: 'q' }); w.hitEnemy(e, 100, { source: 'q' }); run(w, 0.02);
  ok(p.sigTrance && p.sigTrance.stacks === 1 && p.hp >= hp0 && p.rage > 0.4, '(2.85.0) a blow landed in the frenzy costs him nothing, fills his Rage and is a stack: one each 0.3 seconds', `${p.sigTrance && p.sigTrance.stacks} ${(hp0 - p.hp) / p.stats.maxHp}`);
  for (let i = 0; i < 16; i++) { run(w, S.icd + 0.02); if (p.sigTrance) w.hitEnemy(e, 100, { source: i % 2 ? 'w' : undefined, basic: !(i % 2) }); }
  ok(p.sigTrance && p.sigTrance.stacks === S.max, 'twelve stacks at most, from skills and plain blows alike', String(p.sigTrance && p.sigTrance.stacks));
  const V = p.sigTrance, spent = V.spent, hf = far.hp, x0 = p.x;
  const r0 = w.rng; w.rng = () => 0.99; p.sigRe = p.sigRe || { slot: 'b2', until: w.time + 5, two: 'trance' };
  w.command({ type: 'cast', sure: true, slot: 'b2', x: far.x, z: far.z }); const e1 = run(w, S.leapDur + 0.2); w.rng = r0;
  ok(!p.sigTrance && p.x - x0 > 6 && e1.some((x) => x.type === 'sig' && x.sig === 'trance' && x.k === 'burst' && x.stacks === S.max) && far.hp < hf, "pressed again: Reaver's Fall, a leap to where he aims and a blow on what is there", `${p.x - x0} ${hf - far.hp}`);
  const D = p.bloodDebt;
  ok(D && D.pct === S.max && e1.some((x) => x.type === 'primed' && /Blood Debt/.test(x.name)), 'its stacks are a Blood Debt', D ? `${D.pct} ${spent / p.stats.maxHp}` : 'none');
  const k0 = e.hp; const near = foe(w, 2, 0); cast(w, 'b3', near.x, near.z); const e2 = run(w, 0.6); void k0;
  ok(!p.bloodDebt && e2.some((x) => x.type === 'chain' && /Debt paid/.test(x.name)), 'Send Off pays it, once');
  ok(w.debtPay(p) === 0, 'and with nothing owed it is an ordinary kick');
  p.bloodDebt = { pct: 4, until: w.time + 10 }; ok(Math.abs(w.debtPay(p) - 4 * REWORK.debt.per) < 1e-9, '7.5% of the kick for each stack');
  p.bloodDebt = { pct: 0.4, until: w.time - 1 }; ok(w.debtPay(p) === 0, 'a debt not paid in ten seconds is forgiven');
  // harder for each stack: the same fall with none and with twelve
  const fall = (stacks) => { const w2 = make('berserker'), p2 = w2.player; p2.hp = p2.stats.maxHp; const t = foe(w2, 2, 0); w2.rng = () => 0.99; const h = t.hp; w2.sigFallNow({ slot: 'b2', dmg: 1000, spent: 0, hurt: 0, stacks }); return h - t.hp; };
  const f0 = fall(0), f12 = fall(S.max);
  ok(f0 > 0 && Math.abs(f12 / f0 - (1 + S.per * S.max)) < 0.05, 'the fall is 20% harder for each stack', `${f0} ${f12}`);
  // left to run out: it falls where he stands
  const w3 = make('berserker'), p3 = w3.player; p3.hp = p3.stats.maxHp; const x3 = p3.x; cast(w3, 'b2', p3.x + 1, p3.z); const e3 = run(w3, S.lasts + 0.3);
  ok(!p3.sigTrance && Math.abs(p3.x - x3) < 0.5 && e3.some((x) => x.type === 'sig' && x.sig === 'trance' && x.k === 'burst'), 'left to run out, it ends where he stands');
  // a blow that lands on him in the frenzy is owed as well
  const w2 = make('berserker'), p2 = w2.player; p2.hp = p2.stats.maxHp; cast(w2, 'b2', p2.x + 1, p2.z); run(w2, 0.2);
  const before = p2.sigTrance.hurt || 0; w2.hitPlayer(p2.stats.maxHp * 0.1, { x: p2.x + 1, z: p2.z }); run(w2, 0.05);
  ok(p2.sigTrance && (p2.sigTrance.hurt || 0) > before, 'a blow taken in the frenzy is banked too', `${before} -> ${p2.sigTrance && p2.sigTrance.hurt}`);
}
{ // Afterimage
  const w = make('samurai'), p = w.player, x0 = p.x, z0 = p.z;
  const far = foe(w, 14, 0), mid = foe(w, 9, 0);
  // (2.15.4) Sheathed Cut is gone: the cut to Waiting Blade's blade leaves the image now
  const put = [[mid, mid.x, mid.z], [far, far.x, far.z]]; cast(w, 'b1', p.x + 6, p.z - 3); run(w, 0.2); w.command({ type: 'cast', sure: true, slot: 'b1', x: p.x + 6, z: p.z - 3 }); const e1 = run(w, 0.1);
  ok(p.afterimage && Math.hypot(p.afterimage.x - x0, p.afterimage.z - z0) < 0.01 && e1.some((x) => x.type === 'afterimage' && !x.gone), 'the cut to the Waiting Blade leaves a still image where it began');
  run(w, 1.2);
  for (const [e, x, z] of put) { e.x = e.px = x; e.z = e.pz = z; e.home = null; } // (2.106.0; and no home to walk back to, healing: this is a town) the blade in the ground draws them to it now: back where they stood
  ok(!!p.afterimage, 'its own wound opening does not spend the image');
  const hm = mid.hp, hf = far.hp; w.hitEnemy(far, 1000, { source: 'q', canCrit: false }); const e2 = run(w, 0.12); const first = hf - far.hp;
  const h2 = far.hp; w.hitEnemy(far, 1000, { source: 'q', canCrit: false }); run(w, 0.05); const plain = h2 - far.hp;
  ok(!p.afterimage && e2.some((x) => x.type === 'chain' && x.name === 'Afterimage') && mid.hp < hm && Math.abs(first / plain - (1 + REWORK.image.share)) < 0.05, 'his next skill that strikes: the image cuts from where it stands, through everything between, for half as much', `${hm - mid.hp} ${first} ${plain}`);
  const h4 = far.hp; w.hitEnemy(far, 1000, { source: 'q', canCrit: false }); run(w, 0.05);
  ok(Math.abs((h4 - far.hp) - plain) < 1, 'once');
  cast(w, 'b2', p.x - 8, p.z); run(w, REWORK.image.lasts + 1.5); const h3 = mid.hp; w.hitEnemy(far, 1000, { source: 'q' }); run(w, 0.05);
  ok(!p.afterimage && mid.hp === h3, 'an image not used in five seconds fades');
}
{ // Powder Casks
  const w = make('corsair'), p = w.player, e = foe(w, 6, 0), C = REWORK.cask;
  const evs = [];
  w.hitEnemy(e, 1000, { source: 'q' }); w.hitEnemy(e, 1000, { source: 'q' }); evs.push(...run(w, 0.05));
  ok((w.casks || []).length === 1, 'a pistol shot leaves a cask: one a second', String((w.casks || []).length));
  for (let i = 1; i < C.max; i++) { evs.push(...run(w, C.icd + 0.05)); w.hitEnemy(e, 1000, { source: 'q' }); } const hp1 = e.hp; evs.push(...run(w, 2)); // (2.83.0) six now: it is the blunderbuss that sets them off (test/powderwork.test.mjs)
  const booms = evs.filter((x) => x.type === 'cask' && x.k === 'boom').length;
  ok(booms === C.max && (w.casks || []).length === 0, 'one too many sets off the first, and each sets off its neighbours', String(booms));
  ok(hp1 - e.hp > 0 && evs.filter((x) => x.type === 'cask' && x.k === 'plant').length === C.max, 'as many bursts as were planted, on what stands among them', String(hp1 - e.hp));
  // far apart, they do not reach each other
  const w2 = make('corsair'), e2 = foe(w2, 6, 0), ev2 = [];
  for (let i = 0; i < C.max; i++) { e2.x = e2.px = w2.player.x + 6 + i * 12; w2.hitEnemy(e2, 1000, { source: 'q' }); ev2.push(...run(w2, C.icd + 0.05)); }
  ev2.push(...run(w2, 1));
  ok(ev2.filter((x) => x.type === 'cask' && x.k === 'boom').length === 1 && (w2.casks || []).length === C.max - 1, 'casks too far apart do not set each other off', String(ev2.filter((x) => x.type === 'cask' && x.k === 'boom').length));
  ev2.length = 0; ev2.push(...run(w2, C.lasts + 1));
  ok((w2.casks || []).length === 0 && ev2.some((x) => x.type === 'cask' && x.k === 'gone'), 'and a cask left alone goes out');
  const w3 = make('berserker'), e3 = foe(w3, 6, 0); w3.hitEnemy(e3, 1000, { source: 'q' }); run(w3, 0.05);
  ok(!(w3.casks || []).length, 'nobody else plants them');
}
console.log(`reworks: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
