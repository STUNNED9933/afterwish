// (1.70) Cast time (sim/casttime.js).
import './helpers/atnothing.mjs';
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { CAST, CAST_BALANCE, castSeconds } from '../src/sim/casttime.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const make = (cls, spec, castTimes = true, level = 40) => { const w = new World({ seed: 5, mode: 'explore', cls, castTimes, save: { v: 2, level } }); if (spec) w.command({ type: 'chooseSpec', id: spec }); for (let i = 0; i < 4; i++) w.step(CONFIG.TICK); w.enemies.length = 0; return w; };
const run = (w, secs) => { const evs = []; for (let i = 0; i < Math.round(secs * 60); i++) { w.step(CONFIG.TICK); evs.push(...w.events); w.events.length = 0; } return evs; };
{ // the rule
  ok(castSeconds(2, 2.2) === 0.2 && castSeconds(1, 3) === 0 && castSeconds(2.5, 8) === 0.3 && castSeconds(6, 60) === CAST.max && castSeconds(0, 10) === 0, 'harder and rarer is cast longer; 0.6 seconds at most; under 0.2 not at all', [castSeconds(2, 2.2), castSeconds(1, 3), castSeconds(2.5, 8), castSeconds(6, 60)].join(' '));
  ok(Object.values(CAST_BALANCE).every((x) => x >= 1 && x <= 1.25), 'no kit is paid back more than a quarter for what casting costs it');
}
{ // in a world with cast times
  const w = make('warrior', 'samurai'), p = w.player;
  const slots = Object.keys(w.kit).filter((k) => w.kit[k] && typeof w.kit[k].dmg === 'function');
  const timed = slots.filter((k) => w.castTimeOf(k) > 0), quick = slots.filter((k) => w.castTimeOf(k) === 0);
  // (skills rework) on the 2-minute cycle the first class skill comes back every 6 s and hits as hard as that: it may take a moment now
  ok(timed.length >= 1 && quick.includes('q') && quick.includes('e'), 'some skills take time; Q and the dash never do', `${timed.join(',')} | ${quick.join(',')}`);
  const k = timed[0], t = w.castTimeOf(k);
  p.cd[k] = 0; p.castLock = 0; w.command({ type: 'cast', sure: true, slot: k, x: p.x + 3, z: p.z }); const e0 = run(w, 0.05);
  ok(p.casting && p.casting.slot === k && e0.some((x) => x.type === 'castStart' && x.secs === t) && !e0.some((x) => x.type === 'cast' && x.slot === k) && p.cd[k] <= 0, `${w.kit[k].name}: it is being cast (${t} s), and has not gone off yet`);
  const x0 = p.x; w.command({ type: 'move', x: p.x + 9, z: p.z }); w.command({ type: 'cast', sure: true, slot: 'q', x: p.x + 3, z: p.z }); run(w, 0.05);
  ok(p.casting && Math.abs(p.x - x0) < 0.2, 'while it is cast he stands, and nothing else is cast over it');
  const e1 = run(w, t + 0.1);
  ok(!p.casting && p.cd[k] > 0 && e1.some((x) => x.type === 'cast' && x.slot === k), 'when the time is up it goes off, and its cooldown begins');
  const wOff = make('warrior', 'samurai', false), pOff = wOff.player;
  ok(wOff.castTimeOf(k) >= 0 && Math.abs(w.abilityDamage(k) / wOff.abilityDamage(k) - (1 + CAST.pay * t) * (CAST_BALANCE.samurai || 1)) < 0.01, 'a cast skill deals more for the time it takes', String(w.abilityDamage(k) / wOff.abilityDamage(k)));
  pOff.cd[k] = 0; pOff.castLock = 0; wOff.command({ type: 'cast', sure: true, slot: k, x: pOff.x + 3, z: pOff.z }); const e2 = run(wOff, 0.05);
  ok(!pOff.casting && e2.some((x) => x.type === 'cast' && x.slot === k), 'a world made without cast times casts at once (the tests that time skills to the step)');
}
{ // (1.70.1) a stun breaks a cast, and the skill is not spent
  const w = make('warrior', 'samurai'), p = w.player, k = Object.keys(w.kit).find((s) => w.castTimeOf(s) > 0);
  p.cd[k] = 0; p.castLock = 0; w.command({ type: 'cast', sure: true, slot: k, x: p.x + 3, z: p.z }); run(w, 0.05);
  const was = !!p.casting; p.heldT = 0.5; const e = run(w, 0.05);
  ok(was && !p.casting && !(p.cd[k] > 0) && e.some((x) => x.type === 'castBroken') && !e.some((x) => x.type === 'cast' && x.slot === k), 'held (stunned) while casting: the cast breaks, nothing goes off, no cooldown');
}
{ // what is used often is cast fast
  const w = make('mage', 'pyromancer', true, 100), p = w.player, k = Object.keys(w.kit).find((s) => w.castTimeOf(s) > 0);
  const t0 = w.castTimeOf(k); const real = w.abilityCooldown; w.abilityCooldown = () => 1.0;
  ok(t0 > 0 && w.castTimeOf(k) === 0, 'a skill this hero has back within a second and a half is cast at once', `${k} ${t0}`);
  w.abilityCooldown = real; void p;
}
{ // (1.71.10) Ko Ko: "assassin's q also should not have a cast time if there are no targets"
  const w = make('rogue', 'assassin', true, 80), p = w.player;
  w.map.safe = false; w.enemies.length = 0; run(w, 0.1);
  ok(w.castTimeOf('q') > 0, 'Shadowstrike has a cast time', String(w.castTimeOf('q')));
  p.cd.q = 0; p.castLock = 0; w.command({ type: 'cast', sure: true, slot: 'q', x: p.x + 4, z: p.z }); const e0 = run(w, 0.05);
  ok(!p.casting && !e0.some((x) => x.type === 'castStart') && e0.some((x) => x.type === 'noTarget') && !(p.cd.q > 0), 'with nobody in reach it is not cast: "no target" at once, and it is not spent');
  const e = w.spawnEnemy('grunt', { x: p.x + 5, z: p.z, level: p.level }); e.x = e.px = p.x + 5; e.z = e.pz = p.z; e.state = 'idle'; e.maxHp = e.hp = 1e12;
  p.cd.q = 0; p.castLock = 0; w.command({ type: 'cast', sure: true, slot: 'q', x: p.x + 5, z: p.z }); const e1 = run(w, 0.05);
  ok(p.casting && p.casting.slot === 'q' && e1.some((x) => x.type === 'castStart'), 'with someone in reach it is cast as before');
}
{ // (1.73) Ko Ko: "frostbinder's d skill only says no enemy in reach after the channel bar is completed ... it currently does nothing when i tested on training dummies"
  const w = make('mage', 'frostbinder', true, 60), p = w.player, d = w.kit.b1;
  w.map = { ...w.map, safe: false }; p.autoAttack = false;
  ok(d && d.sig === 'freeze' && w.castTimeOf('b1') > 0, 'Deep Freeze takes time to cast');
  p.cd.b1 = 0; p.castLock = 0; w.command({ type: 'cast', sure: true, slot: 'b1', x: p.x + 6, z: p.z }); const e0 = run(w, 0.1);
  ok(!p.casting && !e0.some((x) => x.type === 'castStart') && e0.some((x) => x.type === 'noTarget' && x.slot === 'b1') && p.cd.b1 < 1, 'with nobody in reach it says so at once, with no cast bar, and costs nothing');
  const dm = w.spawnEnemy('training_dummy', { x: p.x + 6, z: p.z, level: p.level }); run(w, 2);
  p.x = p.px = dm.x - 6; p.z = p.pz = dm.z; p.cd.b1 = 0; p.castLock = 0;
  w.command({ type: 'cast', sure: true, slot: 'b1', x: dm.x, z: dm.z }); const e1 = run(w, 1);
  ok(e1.some((x) => x.type === 'castStart') && e1.some((x) => x.type === 'sig' && x.sig === 'freeze') && dm.iceT > 0 && !e1.some((x) => x.type === 'noTarget'), 'it freezes a training dummy', `ice ${dm.iceT}`);
  for (const [cls, spec] of [['rogue', 'assassin'], ['mage', 'pyromancer'], ['archer', 'sharpshooter'], ['warrior', 'samurai']]) {
    const v = make(cls, spec, true, 60), P = v.player; v.map = { ...v.map, safe: false }; P.autoAttack = false;
    for (const k of Object.keys(v.kit)) {
      const def = v.kit[k]; if (!def || !(v.castTimeOf(k) > 0) || !v.abilityUnlocked(k) || !v.foeMissing(k, def, P.x + 5, P.z)) continue;
      P.cd[k] = 0; P.castLock = 0; v.command({ type: 'cast', sure: true, slot: k, x: P.x + 5, z: P.z }); const ev = run(v, 0.1);
      ok(!P.casting && !ev.some((x) => x.type === 'castStart') && ev.some((x) => x.type === 'noTarget'), `${spec} ${def.name}: needs an enemy, so with none it says so before any cast bar`);
      P.casting = null; run(v, 0.5);
    }
  }
}
{ // (1.74.17) the Bulwark is heavy: every blade skill takes a moment, and pays back more for it
  const w = make('warrior', 'bulwark', true, 80);
  for (const k of ['q', 'z', 'w'] /* (2.68.0) R is Shield Ride: away at once */) ok(w.castTimeOf(k) >= 0.1 && w.castTimeOf(k) <= 0.5, `bulwark ${w.kit[k].name}: a short wind-up, never a long one (${w.castTimeOf(k)} s)`);
  ok(w.castTimeOf('e') === 0 && w.castTimeOf('b3') === 0, 'her dash and Brace are still at once');
  const off = make('warrior', 'bulwark', false, 80), t = w.castTimeOf('q');
  ok(w.abilityDamage('q') / off.abilityDamage('q') > 1 + 2 * t, 'and Cleave hits harder for the time it takes', (w.abilityDamage('q') / off.abilityDamage('q')).toFixed(3));
}
{ // (1.74.17) hit correction: whoever stood in a cast-time skill's area while it was cast is hit when it lands, even
  // after dashing out of it (Ko Ko: "like the sharpshooter ultimate where it still hits the enemy even if they dash away")
  for (const [k, label] of [['q', 'Cleave (a cone)'], ['z', 'Shield Bash (a line)'], ['w', 'Whirlwind (around her)']]) {
    const w = make('warrior', 'bulwark', true, 80), p = w.player; w.map = { ...w.map, safe: false }; p.autoAttack = false;
    w.enemies.length = 0;
    const foe = (dx, dz) => { const e = w.spawnEnemy('grunt', { x: p.x + dx, z: p.z + dz, level: p.level }); e.x = e.px = p.x + dx; e.z = e.pz = p.z + dz; e.hp = e.maxHp = 1e12; e.state = 'recover'; e.t = 1e9; return e; };
    const e = foe(2.5, 0), far = foe(-30, 30);
    const t = w.castTimeOf(k);
    p.cd[k] = 0; p.castLock = 0; w.command({ type: 'cast', sure: true, slot: k, x: e.x, z: e.z }); run(w, 0.05);
    const was = !!p.casting; e.x = e.px = p.x - 25; e.z = e.pz = p.z - 25; // it dashes far out of reach before the blow lands
    const hp0 = e.hp, farHp = far.hp; run(w, t + 0.1);
    ok(was && t > 0 && e.hp < hp0, `bulwark ${label}: an enemy that was in it while it was cast is still hit after it dashes away`, `${hp0} -> ${e.hp}`);
    ok(far.hp === farHp, `bulwark ${label}: one that never stood in it is not`);
  }
}
console.log(`cast time: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
