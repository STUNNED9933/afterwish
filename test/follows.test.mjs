// (1.72) Follow-ups (sim/follows.js): every skill of a subclass has a twist when it comes straight after one other
// skill of its kit, and the pairs run as one loop through the whole kit. And (sim/chains.js) every skill that strikes
// has a chain reaction of its own.
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { SPECS } from '../src/sim/talents.js';
import { FOLLOWS, FOLLOW, followOf, followInto } from '../src/sim/follows.js';
import { REACTIONS } from '../src/sim/chains.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const HP = 1e12;
function setup(spec, { boss = false } = {}) {
  const w = new World({ seed: 5, mode: 'explore', cls: SPECS[spec].cls, save: { v: 2, level: 100 } }), p = w.player;
  w.command({ type: 'chooseSpec', id: spec }); for (let i = 0; i < 4; i++) w.step(CONFIG.TICK);
  w.map.safe = false; w.enemies.length = 0; p.autoAttack = false;
  const foes = [[4, 0], [5, 1.5], [5, -1.5], [6.5, 0]].map(([dx, dz]) => { const e = w.spawnEnemy('grunt', { x: p.x + dx, z: p.z + dz, level: p.level }); e.x = e.px = p.x + dx; e.z = e.pz = p.z + dz; e.maxHp = HP; e.hp = HP; e.state = 'recover'; e.t = 1e9; e.atkCds = {}; if (boss) e.def = { ...e.def, boss: true }; return e; });
  const run = (secs) => { const evs = []; for (let i = 0; i < Math.round(secs * 60); i++) { w.step(CONFIG.TICK); evs.push(...w.events); w.events.length = 0; for (const e of foes) if (!e.dead && e.state !== 'stunned') { e.state = 'recover'; e.t = 1e9; } } return evs; };
  const cast = (slot) => { p.cd[slot] = 0; p.castLock = 0; p.dash = null; w.command({ type: 'cast', sure: true, slot, x: foes[0].x, z: foes[0].z }); };
  const took = () => foes.reduce((a, e) => a + (e.dead ? HP : HP - e.hp), 0);
  run(0.1);
  return { w, p, foes, run, cast, took };
}
const named = (evs, fu) => evs.filter((e) => e.type === 'chain' && e.follow && !e.again && e.name === fu.name).length;

{ // the table: in every kit, one loop through every skill
  for (const spec of Object.keys(SPECS)) {
    const F = FOLLOWS[spec];
    ok(!!F, `${spec} has follow-ups`);
    if (!F) continue;
    const { w } = setup(spec);
    const kit = Object.keys(w.kit).filter((k) => w.kit[k] && !w.kit[k].passive && !/^p\d$/.test(k) && w.kit[k].type !== 'enl' && w.kit[k].type !== 'fifth'); // (skills rework) nor the 5th Job's: its own moment, no follow-up // (1.75) X and C have their own link (C "with X", sim/enlight.js), not a follow-up
    const keys = Object.keys(F), afters = keys.map((k) => F[k].after);
    ok(kit.every((k) => keys.includes(k)) && keys.every((k) => kit.includes(k)), `${spec}: every skill of the kit has a follow-up, and only they do`, `kit ${kit.join(',')} | ${keys.join(',')}`);
    ok(new Set(afters).size === afters.length && afters.every((a) => keys.includes(a)), `${spec}: each skill opens exactly one follow-up`, afters.join(','));
    let at = keys[0], seen = 0; do { at = followInto(spec, at); seen++; } while (at && at !== keys[0] && seen < 20);
    ok(at === keys[0] && seen === keys.length, `${spec}: the follow-ups run as one loop through the whole kit`, `${seen} of ${keys.length}`);
    ok(keys.every((k) => F[k].name && F[k].text && F[k].after !== k), `${spec}: each has a name and says what it does, and none follows itself`);
  }
}
{ // each one goes off when its skill comes straight after the one it names
  const missed = [];
  for (const spec of Object.keys(FOLLOWS)) for (const [slot, fu] of Object.entries(FOLLOWS[spec])) {
    const { p, run, cast, w: W0 } = setup(spec);
    for (const s in p.cd) p.cd[s] = 0;
    if (spec === 'soulstitcher') { cast('q', 3, 0); run(0.8); } // (2.102.0) somebody is sewn first: what goes back over the thread, or cuts it, needs one
    cast(fu.after); run(fu.within ? 3.5 : 0.7);
    // (2.34.0) under the world (Undertow) nothing else is cast: what follows it comes as she surfaces (the key let go)
    if (p.sigWalk) { W0.command({ type: 'castUp' }); run(0.05); }
    cast(slot); const evs = run(1.2);
    if (!named(evs, fu)) missed.push(`${spec} ${slot}`);
  }
  ok(missed.length === 0, 'all the follow-ups go off when their skill follows the one they name', missed.join(', '));
}
{ // and not otherwise: after another skill, or too late
  const { p, run, cast } = setup('assassin'), fu = followOf('assassin', 'z');
  cast('x'); run(0.6); cast('z'); let evs = run(1);
  ok(!named(evs, fu), 'Pinned Shadow does not go off after the wrong skill');
  cast('q'); run(FOLLOW.window + 0.5); cast('z'); evs = run(1);
  ok(!named(evs, fu), `nor ${FOLLOW.window} seconds too late`);
  cast('q'); run(0.6); cast('z'); evs = run(1);
  ok(named(evs, fu) === 1, '...and it does straight after Shadowstrike');
  void p;
}
{ // what twists do: a stun and a primer (Pinned Shadow); nothing stuns a boss
  const { foes, run, cast } = setup('assassin');
  cast('q'); run(0.6); cast('z'); run(0.15);
  ok(foes.some((e) => e.state === 'stunned') && foes.some((e) => e.exposedT > 0), 'Pinned Shadow: the needle stuns what it passes through and leaves it Exposed', foes.map((e) => e.state + '/' + (e.exposedT || 0).toFixed(1)).join(' '));
  const B = setup('assassin', { boss: true });
  B.cast('q'); B.run(0.6); B.cast('z'); B.run(0.15);
  ok(!B.foes.some((e) => e.state === 'stunned'), 'a boss keeps its feet');
}
{ // cooldowns: Stampede (Red Road comes back 3 seconds sooner)
  const { p, run, cast } = setup('berserker');
  cast('b1'); run(0.1); const plain = p.cd.b1;
  run(3); cast('c'); run(0.5); cast('b1'); run(0.1);
  ok(p.cd.b1 < plain - 2.5 * CONFIG.CD_BASE, /* (gear rework) 3 written seconds: its share of a cooldown half what it was */ 'Stampede: Red Road after Groundbreaker comes back 3 seconds sooner', `${plain.toFixed(2)} -> ${p.cd.b1.toFixed(2)}`);
}
{ // harder: Lance Pair (the Frost Lance after the Rime Lance strikes 20% harder)
  const A = setup('frostbinder'); A.cast('q'); A.run(0.5); const plain = A.took();
  const B = setup('frostbinder'); B.cast('z'); B.run(0.5); const pre = B.took(); B.cast('q'); B.run(0.5);
  const twisted = B.took() - pre;
  ok(twisted > plain * 1.1, 'Lance Pair: the Frost Lance after a Rime Lance hits harder', `${(plain / 1e3).toFixed(0)}k -> ${(twisted / 1e3).toFixed(0)}k`);
}
{ // every skill that strikes reacts to its kit's primer now
  for (const spec of Object.keys(REACTIONS)) {
    const R = REACTIONS[spec], { w } = setup(spec);
    const silent = Object.keys(w.kit).filter((k) => {
      const d = w.kit[k];
      if (!d || d.passive || /^p\d$/.test(k) || k === R.primerSlot || (R.mark && R.mark.slots && R.mark.slots.includes(k)) || R.by[k]) return false;
      return !['focus', 'dice', 'overclock', 'shadowcast', 'double', 'stream', 'brace', 'turret', 'transform', 'blink', 'fifth' /* (skills rework) the 5th Job: every enemy on the map, its own moment, no chain */].includes(d.sig || d.type) && !(d.type === 'dash' && spec === 'sharpshooter') && !(d.type === 'dash' && spec === 'windrunner') && !(d.type === 'dash' && spec === 'grovekeeper') && !(d.type === 'dash' && spec === 'assassin') && !(d.type === 'dash' && spec === 'shadowdancer') && !(spec === 'shadowdancer' && k === 'r') && !(spec === 'assassin' && (k === 'e' || k === 'w')) && !(spec === 'windrunner' && k === 'w') && !(spec === 'berserker' && k === 'r'); // (Death Lotus Exposes what it strikes itself; Barrage's arrows are basic attacks; the Oath is a toggle)
    });
    ok(silent.length === 0, `${spec}: every skill that strikes has a chain reaction`, silent.map((k) => `${k} ${w.kit[k].name} (${w.kit[k].type})`).join(', '));
  }
}
console.log(`follows: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
