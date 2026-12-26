// (2.67.0) A Hard boss's killing blow (sim/dance.js KILLING): nine tenths of a hero's health, whatever they wear; never all of it.
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { DANCES } from '../src/sim/bossdances.js';
import { KILLING, killingBeat, deadlyDance, danceLength } from '../src/sim/dance.js';

let passed = 0, failed = 0;
const ok = (c, what, more = '') => { if (c) passed++; else { failed++; console.log('FAIL', what, more); } };
const bosses = Object.keys(DANCES);
{
  const none = bosses.filter((t) => !killingBeat(t)), short = [], often = [], moved = [], many = [];
  for (const t of bosses) {
    const n = DANCES[t].reduce((s, D) => s + deadlyDance(t, D).beats.filter((b) => b.killing).length, 0);
    if (n !== 1) many.push(t + ' ' + n);
    for (const D of DANCES[t]) {
      const X = deadlyDance(t, D), k = X.beats.find((b) => b.killing);
      if (!k) { if (X !== D) moved.push(t + ' ' + D.name); continue; }
      if (k.tell < KILLING.tell - 1e-9 || k.t < k.tell - 1e-9) short.push(`${t} ${D.name} ${k.t} ${k.tell}`);
      if (X.cd < KILLING.cd) often.push(t);
      if (D.beats.some((b) => b.killing)) moved.push('the dance itself was changed: ' + t);
      if (danceLength(X) < danceLength(D)) moved.push(t);
      for (let i = 1; i < X.beats.length; i++) if (D.beats[i].t >= D.beats[i - 1].t && X.beats[i].t < X.beats[i - 1].t) moved.push(`${t} out of order at ${i}`);
    }
  }
  ok(!none.length && !many.length, `each of the ${bosses.length} bosses has one`, none.concat(many).join());
  ok(!short.length, 'shown for long enough to answer, from within its own dance', short.join(', '));
  ok(!often.length, 'and it does not come often', often.join());
  ok(!moved.length, 'every other dance is as it was, and a blow after it still comes after it', moved.join(', '));
}
const fight = (hard, setup = null) => {
  const w = new World({ seed: 4, mode: 'explore', cls: 'warrior', save: { v: 2, level: 140, cls: 'warrior', spec: 'samurai', path: 'samurai' } }), p = w.player;
  w.enemies = []; w.telegraphs = [];
  const e = w.spawnEnemy('boss3', { x: p.x + 3, z: p.z, level: 100 });
  e.state = 'chase'; e.aggro = true; if (hard) e.lairDiff = 'hard';
  if (setup) setup(w, p, e);
  const K = killingBeat('boss3'); w.startDance(e, K.D);
  const g = { id: e.id, group: e.dance, B: K.b.blow, killing: !!(e.dance.D.beats.find((b) => b.killing)), dmg: w.danceDmg(e, K.b.blow), tell: 1.35, pale: false, x: p.x, z: p.z, dir: 0, n: 1 };
  p.hp = p.stats.maxHp; p.iframes = 0; w.events = [];
  w.danceHits(g, e, w.cur);
  return { w, p, e, took: 1 - p.hp / p.stats.maxHp };
};
{
  const n = fight(false), h = fight(true), arm = fight(true, (w, p) => { p.stats.armor = 1e6; }), t5 = fight(false, (w) => { w.tierOverride = 5; });
  ok(!n.e.dance.D.beats.some((b) => b.killing), 'on Normal there is none', n.took);
  ok(Math.abs(h.took - KILLING.pct) < 0.02 && !h.p.dead, 'on Hard it takes nine tenths, and at full health nobody falls to it', h.took);
  ok(Math.abs(arm.took - KILLING.pct) < 0.02, 'whatever they wear', arm.took);
  ok(Math.abs(t5.took - KILLING.pct) < 0.02, 'and so it is out in the world from tier V', t5.took);
  const low = fight(true, () => {}); low.p.hp = low.p.stats.maxHp * 0.5; low.p.iframes = 0; low.p.hurtT = 0;
  ok(low.w.events.some((x) => x.type === 'killingHit'), 'it is told');
}
{
  // played through: it is shown apart from other blows, with its warning, for as long as it says
  const { w, p, e } = fight(true); p.hp = p.stats.maxHp; w.blows = []; e.dance = null; w.time = 0; e.danceCds = {}; w.startDance(e, killingBeat('boss3').D);
  let first = null, last = null, warned = 0; const ev = [];
  for (let i = 0; i < 60 * 12 && e.dance; i++) { w.events = []; p.hp = p.stats.maxHp; w.stepDance(e, CONFIG.TICK); w.stepBlows(CONFIG.TICK); warned += w.events.filter((x) => x.type === 'killingBlow').length; if (w.telegraphs.some((t) => t.killing)) { first ??= i; last = i; } }
  ok(first != null && (last - first) * CONFIG.TICK > KILLING.tell - 0.1, 'the ground under it is marked for that long', first == null ? 'never' : (last - first) * CONFIG.TICK);
  ok(warned === 1, 'and it is called once', warned);
}
console.log(`killing: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
