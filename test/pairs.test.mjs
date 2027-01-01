// (2.15.2) Skill pairs (sim/pairs.js): in each of the twelve subclasses one skill marks what it strikes and another does
// something new to a marked enemy. Each pair cast for real, in order: the mark is laid, the second skill spends it and
// does what its entry says; the second skill alone, with no mark, does none of it.
globalThis.__allNew = true; // (2.112.0) every skill of a job at once: how they come one at a time is test/pace.test.mjs's
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { geared } from './balance.mjs';
import { PAIRS, MARK } from '../src/sim/pairs.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const CLS = { whalesinger: 'mender', soulstitcher: 'mender', dawnwing: 'mender', berserker: 'warrior', bulwark: 'warrior', samurai: 'warrior', sharpshooter: 'archer', windrunner: 'archer', grovekeeper: 'archer', assassin: 'rogue', shadowdancer: 'rogue', corsair: 'rogue', pyromancer: 'mage', frostbinder: 'mage', leymage: 'mage' };
const held = new WeakSet(); // (2.86.0) held at any moment of the cast (Flush's second press comes after the hold is over)
const steps = (w, n) => { for (let i = 0; i < n; i++) { w.step(CONFIG.TICK); for (const e of w.enemies) if (e.stunT > 0 || e.state === 'stunned') held.add(e); } };
const hero = (spec) => {
  const w = new World({ seed: 3, mode: 'explore', cls: CLS[spec], save: geared(CLS[spec], 60, 2) });
  w.command({ type: 'chooseSpec', id: spec }); w.step(CONFIG.TICK); w.command({ type: 'autoTalents' }); w.step(CONFIG.TICK);
  w.loadMap('greenwood'); w.step(CONFIG.TICK);
  const p = w.player; p.stats.cdReset = 0; w.obstacles = [];
  const live = w.enemies.filter((e) => !e.dead && !e.def.boss);
  for (const o of live) { o.x = p.x + 80; o.z = p.z + 80; o.atkCd = 99; o.hp = o.maxHp = 1e9; o.state = 'idle'; o.speed = 0; o.shield = o.maxShield = 0; }
  const [a, b, c] = live; a.x = p.x + 4; a.z = p.z; b.x = p.x + 6; b.z = p.z + 1.2; c.x = p.x + 6.5; c.z = p.z - 1.2;
  return { w, p, a, b, c };
};
const cast = (w, slot, t) => {
  const p = w.player; p.cd[slot] = 0; p.mana = 1e6; p.castLock = 0;
  w.command({ type: 'cast', sure: true, slot, x: t.x, z: t.z, free: true }); steps(w, 70);
  if (p.coin) { w.command({ type: 'cast', sure: true, slot: 'q', x: t.x, z: t.z, free: true }); steps(w, 40); } // (2.83.0) a coin is for shooting
  if (p.sigRe || p.sigDraw || p.powder) { w.command({ type: 'cast', sure: true, slot, x: t.x, z: t.z, free: true }); steps(w, p.powder ? 40 : 90); }
};
const record = (w) => { const out = []; const em = w.emit.bind(w); w.emit = (t, d) => { if (t === 'pair' || t === 'pairMark') out.push({ t, ...d }); return em(t, d); }; return out; };
for (const spec of Object.keys(PAIRS)) {
  const P = PAIRS[spec];
  {
    const { w, p, a } = hero(spec);
    ok(w.kit[P.from[0]] && w.kit[P.from[0]].name.startsWith(P.from[1]) && w.kit[P.to[0]] && w.kit[P.to[0]].name.startsWith(P.to[1]), `${spec}: ${P.from[1]} and ${P.to[1]} are on their keys`, `${w.kit[P.from[0]] && w.kit[P.from[0]].name} / ${w.kit[P.to[0]] && w.kit[P.to[0]].name}`);
    const ev = record(w);
    cast(w, P.from[0], a);
    ok(a.pairT > 0 && a.pairT <= MARK && ev.some((e) => e.t === 'pairMark' && e.id === a.id), `${spec}: ${P.from[1]} marks it (${P.mark})`);
    const hp0 = a.hp; held.delete(a);
    cast(w, P.to[0], a);
    const fired = ev.find((e) => e.t === 'pair' && !e.again && e.id === a.id);
    ok(fired && fired.name === P.name, `${spec}: ${P.to[1]} on it is ${P.name}`, JSON.stringify(ev.map((e) => e.t + ':' + (e.name || e.mark))));
    if (P.keep) ok(a.pairT > 0, `${spec}: the wound stays open (2.15.4: every beat drags it a little, Ko Ko)`);
    else ok(!(a.pairT > 0) || ev.filter((e) => e.t === 'pairMark' && e.id === a.id).length >= 2, `${spec}: and the mark is spent (a lingering ${P.from[1]} may lay it again)`);
    if (P.stun) ok(held.has(a) || P.push, `${spec}: it is held`);
    if (P.burst || P.leap) ok(ev.some((e) => e.t === 'pair' && e.again && e.n >= 1), `${spec}: the ${P.burst ? 'burst' : 'leap'} reaches the others`, JSON.stringify(ev.filter((e) => e.again)));
    if (P.echo) ok(ev.some((e) => e.t === 'pair' && e.again), `${spec}: it is struck again`);
    ok(hp0 > a.hp, `${spec}: and it is hurt`);
  }
  {
    const { w, a } = hero(spec);
    const ev = record(w);
    cast(w, P.to[0], a);
    ok(!ev.some((e) => e.t === 'pair'), `${spec}: ${P.to[1]} alone, with no mark, is only itself`);
  }
}
{ // more damage than without the mark
  const spec = 'assassin', P = PAIRS[spec];
  const dealt = (withMark) => { const { w, a } = hero(spec); w.player.stats.crit = 0; /* (2.82.0) one crit on one side alone told them apart */ if (withMark) { cast(w, P.from[0], a); } const h = a.hp; cast(w, P.to[0], a); return h - a.hp; };
  const plain = dealt(false), marked = dealt(true);
  ok(marked > plain * 1.4, `assassin: Death's Cross on the venom is much harder`, `${Math.round(plain)} vs ${Math.round(marked)}`);
}
console.log(`pairs: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
