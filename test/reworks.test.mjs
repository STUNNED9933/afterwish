// (1.67) Blood Debt, Afterimage, Powder Casks (sim/reworks.js).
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
const cast = (w, slot, x, z) => { const p = w.player; p.cd[slot] = 0; p.castLock = 0; w.command({ type: 'cast', slot, x, z }); };
{ // Blood Debt
  const w = make('berserker'), p = w.player; p.hp = p.stats.maxHp;
  ok(w.kit.b2 && w.kit.b2.sig === 'trance' && w.kit.b3.sig === 'kick', 'the Berserker has Battle Trance and Send Off', JSON.stringify([w.kit.b2 && w.kit.b2.sig, w.kit.b3 && w.kit.b3.sig]));
  cast(w, 'b2', p.x + 1, p.z); const e1 = run(w, SIG2.trance.lasts + 0.5);
  const D = p.bloodDebt;
  ok(D && D.pct > 0.2 && D.pct <= REWORK.debt.cap && e1.some((x) => x.type === 'primed' && /Blood Debt/.test(x.name)), 'a whole trance leaves a Blood Debt: what its burn took', D ? String(D.pct) : 'none');
  const e = foe(w, 2, 0); const hp0 = e.hp; cast(w, 'b3', e.x, e.z); const e2 = run(w, 0.6);
  ok(!p.bloodDebt && e2.some((x) => x.type === 'chain' && /Debt paid/.test(x.name)) && e.hp < hp0, 'Send Off pays it, once');
  ok(w.debtPay(p) === 0, 'and with nothing owed it is an ordinary kick');
  p.bloodDebt = { pct: 0.4, until: w.time + 10 }; ok(Math.abs(w.debtPay(p) - 0.4 * REWORK.debt.per) < 1e-9, '1.5% of the kick for each 1% of health taken');
  p.bloodDebt = { pct: 0.4, until: w.time - 1 }; ok(w.debtPay(p) === 0, 'a debt not paid in ten seconds is forgiven');
  // a blow that lands in the trance is owed as well
  const w2 = make('berserker'), p2 = w2.player; p2.hp = p2.stats.maxHp; cast(w2, 'b2', p2.x + 1, p2.z); run(w2, 0.2);
  const before = p2.sigTrance.hurt || 0; w2.hitPlayer ? w2.hitPlayer(p2.stats.maxHp * 0.1, { x: p2.x + 1, z: p2.z }) : null; run(w2, 0.05);
  ok(!w2.hitPlayer || (p2.sigTrance && (p2.sigTrance.hurt || 0) > before), 'a blow taken in the trance is banked too', `${before} -> ${p2.sigTrance && p2.sigTrance.hurt}`);
}
{ // Afterimage
  const w = make('samurai'), p = w.player, x0 = p.x, z0 = p.z;
  const far = foe(w, 14, 0), mid = foe(w, 9, 0);
  cast(w, 'b2', p.x + 8, p.z); const e1 = run(w, 0.1);
  ok(p.afterimage && Math.hypot(p.afterimage.x - x0, p.afterimage.z - z0) < 0.01 && e1.some((x) => x.type === 'afterimage' && !x.gone), 'Sheathed Cut leaves a still image where the cut began');
  run(w, 1.2);
  ok(!!p.afterimage, 'its own wound opening does not spend the image');
  const hm = mid.hp, hf = far.hp; w.hitEnemy(far, 1000, { source: 'q', canCrit: false }); const e2 = run(w, 0.05); const first = hf - far.hp;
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
  evs.push(...run(w, C.icd)); w.hitEnemy(e, 1000, { source: 'q' }); evs.push(...run(w, C.icd + 0.05));
  const hp0 = e.hp; w.hitEnemy(e, 1000, { source: 'q' }); const hp1 = e.hp; evs.push(...run(w, 1.2));
  const booms = evs.filter((x) => x.type === 'cask' && x.k === 'boom').length;
  ok(booms === 3 && (w.casks || []).length === 0, 'the third cask sets off the first, and each sets off its neighbours', String(booms));
  ok(hp1 - e.hp > 0 && evs.filter((x) => x.type === 'cask' && x.k === 'plant').length === 3, 'three planted, three bursts on what stands among them', String(hp1 - e.hp)); void hp0;
  // far apart, they do not reach each other
  const w2 = make('corsair'), e2 = foe(w2, 6, 0), ev2 = [];
  for (let i = 0; i < 3; i++) { e2.x = e2.px = w2.player.x + 6 + i * 12; w2.hitEnemy(e2, 1000, { source: 'q' }); ev2.push(...run(w2, C.icd + 0.05)); }
  ev2.push(...run(w2, 1));
  ok(ev2.filter((x) => x.type === 'cask' && x.k === 'boom').length === 1 && (w2.casks || []).length === 2, 'casks too far apart do not set each other off', String(ev2.filter((x) => x.type === 'cask' && x.k === 'boom').length));
  ev2.length = 0; ev2.push(...run(w2, C.lasts + 1));
  ok((w2.casks || []).length === 0 && ev2.some((x) => x.type === 'cask' && x.k === 'gone'), 'and a cask left alone goes out');
  const w3 = make('berserker'), e3 = foe(w3, 6, 0); w3.hitEnemy(e3, 1000, { source: 'q' }); run(w3, 0.05);
  ok(!(w3.casks || []).length, 'nobody else plants them');
}
console.log(`reworks: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
