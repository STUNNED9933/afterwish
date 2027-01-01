// (2.80.0) The Bulwark: a skill pressed just after Q comes out as something more (sim/shieldwork.js). node test/shieldwork.test.mjs
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { realmHero } from '../src/sim/realmhero.js';
import { COMBOS, COMBO, BLADE } from '../src/sim/shieldwork.js';
import { RKEY } from '../src/sim/rkeys.js';
import { MPK } from '../src/sim/menderpaths.js';
let good = 0; const bad = [], ok = (c, w) => { if (c) good++; else bad.push(w); };
const make = (spec = 'bulwark', cls = 'warrior') => {
  const w = new World({ seed: 5, mode: 'explore', cls, save: realmHero({ cls, spec, level: 200, gear: 'typical', story: 'done' }) }), p = w.player;
  w.loadMap('greenwood', 'town'); w.enemies.length = 0; w.camps = []; p.x = p.px = 0; p.z = p.pz = 0; p.mp = 1e9; w.manaCost = () => 0; w.step(CONFIG.TICK); w.takeEvents && w.takeEvents(); return w;
};
const foe = (w, dx, dz) => { const p = w.player, e = w.spawnEnemy('grunt', { x: p.x + dx, z: p.z + dz, level: 200 }); e.maxHp = e.hp = 1e15; e.noAcquire = true; run(w, 1.2); e.x = e.px = p.x + dx; e.z = e.pz = p.z + dz; return e; };
const run = (w, s) => { for (let i = 0; i < Math.round(s / CONFIG.TICK); i++) { w.player.hp = w.player.stats.maxHp; w.step(CONFIG.TICK); } };
const press = (w, slot, x, z) => w.command({ type: 'cast', sure: true, slot, x, z, free: true });
const seen = (w) => { const out = []; const was = w.emit.bind(w); w.emit = (t, o) => { out.push({ type: t, ...(o || {}) }); return was(t, o); }; return out; };
for (const slot of Object.keys(COMBOS)) {
  const w = make(), p = w.player, f = foe(w, 4, 0), ev = seen(w), hp = f.hp;
  ok(!w.comboOf(slot), `${slot}: alone it is only itself`);
  press(w, 'q', 5, 0); run(w, 0.05);
  ok(w.comboOf(slot) && w.comboOf(slot).name === COMBOS[slot].name, `${slot}: just after Q it stands as ${COMBOS[slot].name}`);
  const cd = p.cd[slot] || 0; press(w, slot, 5, 0); run(w, 0.05);
  const C = ev.filter((e) => e.type === 'shieldwork');
  ok(cd === 0 && C.length === 1 && C[0].name === COMBOS[slot].name, `${slot}: pressed, it is ${COMBOS[slot].name}: ${JSON.stringify(C)}`);
  ok(!ev.some((e) => e.type === 'castStart' && e.slot === slot), `${slot}: with no cast time`);
  ok(p.cd[slot] > 2, `${slot}: and its own cooldown runs (${(p.cd[slot] || 0).toFixed(1)})`);
  ok((p.cd.q || 0) <= Math.max(COMBO.q, p.qWhen + 0.5 - w.time) + 0.01 /* (2.105.0) at once, but never within half a second of her last */, `${slot}: Q is ready behind it`);
  ok(p.j3shield > 0 && p.j3shield <= p.stats.maxHp * COMBO.guardMost + 1, `${slot}: and her guard is up`);
  ok(!w.comboOf(slot), `${slot}: once`);
  ok(w.kit[slot].name !== COMBOS[slot].name, `${slot}: the skill is itself again`);
  run(w, 1); ok(f.hp < hp, `${slot}: and it hurts`);
  run(w, 6); ok(!w.comboOf('z'), 'the moment passes');
}
{ // too late: only itself
  const w = make(); foe(w, 4, 0); const ev = seen(w); press(w, 'q', 5, 0); run(w, COMBO.window + 0.3); press(w, 'z', 5, 0); run(w, 0.6);
  ok(!ev.some((e) => e.type === 'shieldwork'), 'late, it is only itself'); ok(w.player.cd.z > 0, 'and it still goes off');
}
{ // the three blows
  const w = make(), p = w.player; foe(w, 0, 12); ok(w.kit.q.type === 'cone', 'Q1 is a cut'); press(w, 'q', 6, 0); run(w, 0.8);
  ok(w.kit.q.type === 'line' && w.kit.q.name === BLADE.names.names[1], `Q2 is a thrust: ${w.kit.q.type} ${w.kit.q.name}`); const x0 = p.x; press(w, 'q', 9, 0); run(w, 0.8);
  ok(p.x - x0 > 2.5, `and carries her in (${(p.x - x0).toFixed(1)} m)`); ok(w.kit.q.type === 'leap', 'Q3 is a leap'); const x1 = p.x; press(w, 'q', x1 + 7, 0); run(w, 0.6);
  ok(p.x - x1 > 6, `to where she points (${(p.x - x1).toFixed(1)} m)`);
  run(w, 0.05); press(w, 'c', p.x + 10, 0); run(w, 0.6); ok(p.x - x1 > 14, `and Falling Dawn on from it (${(p.x - x1).toFixed(1)} m)`);
}
{ // the Aegis: each of them by itself
  const w = make(), p = w.player; w.enterForm('bulwark'); ok(Object.keys(COMBOS).every((s) => w.comboOf(s)), 'in the Aegis every one of them is open'); void p;
}
{ // Q behind the raised shield
  const w = make(), p = w.player, ev = seen(w); press(w, 'b3', 5, 0); run(w, 0.8); ok(!!p.sigBrace, 'the shield is up');
  for (let i = 0; i < 3; i++) { press(w, 'q', 5, 0); run(w, 0.32); }
  const S = ev.filter((e) => e.type === 'sig' && e.sig === 'brace' && e.k === 'strike'); ok(S.length === 3 && !p.sigBrace, `three shoves and it is down: ${S.length}`);
}
{ const w = make(), p = w.player; press(w, 'q', 5, 0); run(w, 0.05); press(w, 'b1', 5, 0); run(w, 0.5); /* (2.105.0) */ ok(!!p.orbit, 'the shield circles her'); press(w, 'q', 5, 0); run(w, 0.05); ok(p.orbit.wide > 0.5, 'Q flings it wide'); run(w, 5); ok(!p.orbit, 'and it comes home'); }
{ // the ride: further than the whale went, and the whale further still
  const S = RKEY.shield, W = MPK.ride; ok(S.secs * S.speed > 45, `Shield Ride ${S.secs * S.speed} m`); ok(W.secs * W.speed > S.secs * S.speed, `Whale Ride ${W.secs * W.speed} m`);
}
{ // off the shield with a leap, or a dash: the ride is over (she hung in the air for good)
  for (const s of ['q', 'e', 'c']) { const w = make(), p = w.player; foe(w, 0, 14); p.qs = { n: 2, until: w.time + 99, full: 1 }; press(w, 'x', 9, 0); run(w, 0.2); ok(!!p.ride, 'she rides'); press(w, s, p.x + 7, p.z); run(w, 1); ok(!p.ride && !p.leap && !p.rk, `${s} takes her off it`); }
}
{ // the Crest Hall's herald: it strikes often now, and a combination stings it into striking at once
  const w = make(), p = w.player; const on = w.troveOn = { kind: 'parry', spec: 'bulwark', pid: 0, n: 0, t: 99 };
  if (w.trove_parryStart(on, { name: 'a house', rarity: 0 }, null) !== false) { const e = w.enemyById(on.eid); w.troveOn = null; e.maxHp = e.hp = 1e15; p.autoAttack = false; run(w, 1); let blows = 0; w.emit = ((was) => (t, o) => was(t, o))(w.emit.bind(w)); let last = ''; for (let i = 0; i < 600; i++) { p.hp = p.stats.maxHp; p.x = e.x + 2; p.z = e.z; w.step(CONFIG.TICK); if (e.state === 'windup' && last !== 'windup') blows++; last = e.state; } ok(blows >= 6, `the herald strikes ${blows} times in 10 seconds`); }
  w.troveOn = null;
}
{ const w = make('berserker'); press(w, 'q', 5, 0); run(w, 0.05); ok(!w.comboOf('z'), 'nobody else has them'); }
for (const b of bad) console.log('FAIL', b);
console.log(`shieldwork: ${good} passed, ${bad.length} failed`);
process.exit(bad.length ? 1 : 0);
