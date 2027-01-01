// (2.72.0) Animation cancelling, timed (sim/cancel.js). Ko Ko: "i want the timing to be precise, just like in league".
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { SPECS } from '../src/sim/talents.js';
import { CANCEL } from '../src/sim/cancel.js';
import { FRIEND_CMDS } from '../src/net/cmds.js';
import { geared } from './balance.mjs';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };
const T = CONFIG.TICK;
function make(spec, lv = 60) {
  const cls = SPECS[spec].cls, save = geared(cls, lv, 3); save.spec = spec;
  const w = new World({ mode: 'explore', cls, seed: 5, save, castTimes: true });
  w.enemies.length = 0; w.obstacles = []; w.recalcStats(); w.manaCost = () => 0;
  const p = w.player; p.mp = 1e6; p.stats.as = 1.2; // (a slow, even swing: the timing is what is looked at)
  const e = w.spawnEnemy('wolf', { x: p.x + Math.min(w.basicRange(), 4) - 0.3, z: p.z, level: lv });
  e.hp = e.maxHp = 1e12; e.def = Object.assign({}, e.def, { speed: 0, dummy: true });
  const at = { x: e.x, z: e.z }, evs = [];
  const step = (secs, until) => { for (let i = 0; i < Math.round(secs / T); i++) { e.x = e.px = at.x; e.z = e.pz = at.z; p.hp = p.stats.maxHp; w.step(T); for (const v of w.events) evs.push(v); w.events.length = 0; if (until && until()) return true; } return !until; };
  w.command({ type: 'cancelWatch', on: true }); w.command({ type: 'attack', id: e.id });
  return { w, p, e, at, evs, step, q: () => w.command({ type: 'cast', sure: true, slot: 'q', x: e.x, z: e.z }), hit: () => w.command({ type: 'attack', id: e.id }), last: (t) => evs.filter((v) => v.type === t).pop() };
}
ok(FRIEND_CMDS.has('cancelWatch'), 'online too');
for (const spec of ['berserker', 'samurai', 'windrunner', 'frostbinder']) {
  { // attack, then Q on the beat: ready at once
    const g = make(spec); g.q(); g.step(0.02); const cast0 = g.w.castSeq;
    g.step(3, () => g.evs.some((v) => v.type === 'blow' && v.k === 'aa'));
    ok(g.last('blow') && g.last('blow').k === 'aa', `${spec}: the attack lands, and says so`);
    g.p.cd.q = 0.3; g.p.qAt = g.w.time - 0.9 * g.w.qPace(); g.p.qWhen = g.w.time - 0.6; /* (2.105.0: never two Qs within half a second, a clean cancel or not) */ g.p.qs = null; g.step(0.05); g.q(); g.step(0.05);
    const c = g.last('cancel');
    ok(c && c.grade === 'clean' && c.from === 'aa' && c.to === 'q' && c.saved > 0.1 && g.w.castSeq > cast0, `${spec}: Q just after it lands is clean, and goes off at once`, JSON.stringify(c));
    // ...and the attack straight after Q
    g.p.castLock = 0.1; g.p.attackCd = 0.5; const n = g.p.swingCount; g.step(0.03); g.hit(); g.step(0.02);
    const d = g.last('cancel');
    ok(d && d.grade === 'clean' && d.from === 'q' && d.to === 'aa' && d.saved > 0.05 && g.p.castLock === 0, `${spec}: attack just after Q lands is clean`, JSON.stringify(d));
    ok(g.step(0.6, () => g.p.swingCount > n), `${spec}: and the swing comes`);
  }
  { // too late: nothing saved, nothing lost
    const g = make(spec); g.step(3, () => g.evs.some((v) => v.type === 'blow'));
    g.p.cd.q = 0.39; g.p.qAt = g.w.time; g.p.attackCd = 2; g.p.down.dur = 1; g.step(CANCEL.window + 0.06); const cd = g.p.cd.q; g.q(); g.step(T);
    const c = g.last('cancel'); ok(c && c.grade === 'late' && g.p.cd.q > cd - 0.05, `${spec}: too late saves nothing`, JSON.stringify(c));
  }
  { // too early: the attack is thrown away, or the cancel after it is spoiled
    const g = make(spec); g.step(1, () => g.p.atkWind > 0.02 && g.p.atkWind < 0.12); g.p.cd.q = 0.3; g.p.qAt = g.w.time; g.q(); g.step(T);
    const c = g.last('cancel'); ok(c && c.grade === 'early' && c.ms < 0, `${spec}: too early is told`, JSON.stringify(c));
    g.p.press = null; g.step(2, () => g.last('blow')); g.p.cd.q = 0.3; g.q(); g.step(T);
    ok(g.last('cancel').grade !== 'clean' && g.p.cd.q > 0.2, `${spec}: and mashing on through spoils it`, JSON.stringify(g.last('cancel')));
  }
}
{ // one cut to a blow; the same action never cuts itself; Q never comes back sooner than its floor
  const g = make('samurai'); g.step(3, () => g.last('blow')); g.p.cd.q = 0.4; g.p.qAt = g.w.time; g.q(); g.step(T);
  ok(g.p.cd.q >= g.w.qPace() * CANCEL.qFloor - 0.05, 'Q keeps a floor to its rhythm', g.p.cd.q.toFixed(2));
  const d = make('samurai'); d.step(3, () => d.last('blow')); const n = d.evs.length, cd = d.p.attackCd; d.hit(); d.step(T);
  ok(!d.evs.slice(n).some((v) => v.type === 'cancel') && d.p.attackCd > cd - 0.05, 'an attack does not cut an attack');
  d.w.command({ type: 'cancelWatch', on: false }); d.step(T); const m = d.evs.length; d.step(2); ok(!d.evs.slice(m).some((v) => v.type === 'blow'), 'the timing is only told to those who asked');
}
{ // (2.89.0: the Frostbinder's slow one is Great Icicle, S; Flash Freeze is at once)
  // (2.76.0) a skill hides inside another: pressed on its beat it has no cast time; pressed late it has all of it; and never inside itself
  for (const spec of ['berserker', 'frostbinder', 'sharpshooter', 'assassin']) {
    const slow = spec === 'frostbinder' ? 'c' : 'z', go = (gap, first = 'q', then = slow) => { const g = make(spec); g.p.autoAttack = false; g.step(1.5); g.p.targetId = null; for (const k in g.p.cd) g.p.cd[k] = 0; const n = g.evs.length, cast = (slot) => g.w.command({ type: 'cast', sure: true, slot, x: g.e.x, z: g.e.z });
      cast(first); g.step(1.2, () => g.evs.slice(n).some((v) => v.type === 'blow' && v.k === first)); const t = g.w.time; g.step(gap); cast(then); g.step(1.5, () => g.evs.slice(n).some((v) => v.type === 'blow' && v.k === then && g.w.time > t)); return g.w.time - t - gap; };
    const need = make(spec).w.castTimeOf(slow), on = go(0.06), late = go(0.5);
    ok(need >= 0.3 && on < 0.1, `${spec}: on the beat, no cast time`, `${need} ${on}`); ok(late >= need - 0.05, `${spec}: late, all of it`, `${need} ${late}`);
  }
}
{ // (2.76.0) the timing alone: nobody hit. (2.77.4: it was "nobody even there"; a skill that only hurts does not go off with nobody in reach now, and gives no cancel either.) Ko Ko: "in league it never had anything to do with whether the skill hits an enemy or not, just the timing alone and skill combination was what mattered"
  for (const spec of ['berserker', 'frostbinder', 'sharpshooter', 'samurai']) for (const near of spec === 'frostbinder' ? [true] /* (2.83.0) her W is a Prism, and it stands whether anybody is there or not */ : [true, false]) {
    const g = make(spec); g.p.autoAttack = false; g.p.targetId = null; g.w.enemies.length = 0; for (const k in g.p.cd) g.p.cd[k] = 0; g.step(0.4);
    if (near) { g.w.enemies.push(g.e); g.at.x = g.p.x - 5.5; g.at.z = g.p.z; g.step(0.02); } // (behind the hero, out of the way of both)
    g.evs.length = 0; g.w.command({ type: 'cast', sure: true, slot: 'q', x: g.p.x + 4, z: g.p.z }); g.step(0.06); g.w.command({ type: 'cast', sure: true, slot: 'z', x: g.p.x + 4, z: g.p.z }); g.step(0.1);
    if (near) ok(g.last('cancel') && g.last('cancel').grade === 'clean' && g.last('blow').k === 'z', `${spec}: with nobody hit at all`, JSON.stringify(g.evs.map((v) => [v.type, v.slot || v.k, v.why, v.grade])).slice(0, 700));
    else ok(!g.evs.some((v) => v.type === 'cancel' && v.to === 'z') && g.evs.some((v) => v.type === 'noTarget'), `${spec}: with nobody there it does not go off, and Q is not cut short for it`, JSON.stringify(g.last('cancel')));
  }
}
{ // hands that never cancel lose nothing by it, and hands that always do gain what a good weapon's roll would, not a second hero
  const run = (spec, on) => { const g = make(spec, 60); g.p.stats.as = 1.4; let acted = null; const w0 = CANCEL.window; if (on === 'off') CANCEL.window = -1;
    for (let t = 0; t < 30; t += T) { const D = g.p.down, s = D ? g.w.time - D.at : 9, busy = g.p.atkWind > 0 || g.p.casting;
      if (on === true) { if (D && D !== acted && s >= 0.08 && !busy) { acted = D; if (D.k === 'aa') g.q(); else g.hit(); } else if (!busy && s > 0.5 && !(g.p.cd.q > 0)) g.q(); }
      else if (!busy && !(g.p.castLock > 0.05) && !(g.p.cd.q > 0)) g.q();
      if (g.p.targetId !== g.e.id && !busy) g.hit(); g.step(T); }
    CANCEL.window = w0; return g.e.maxHp - g.e.hp; };
  for (const s of ['berserker', 'samurai', 'frostbinder', 'windrunner']) { const plain = run(s), off = run(s, 'off'), best = run(s, true); console.log(`  ${s}: perfect ${(best / plain).toFixed(2)}, plain ${(plain / off).toFixed(2)}`); ok(plain / off > 0.97, `${s}: plain play is as it was`, (plain / off).toFixed(2)); ok(best / plain < 1.4, `${s}: perfect play is within bounds`, (best / plain).toFixed(2)); }
}
console.log(`cancel: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
