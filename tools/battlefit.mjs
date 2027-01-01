// (2.114.0) A battle beside the locals (sim/battles.js), fought by an average player's hands: how long it takes, how many fall to the hero and how many to the locals, how long a blow's work takes each. 
//   node tools/battlefit.mjs dusk     LEVEL=8 (the hero's; the battle's own if left out)     SEEDS=3,7
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { BATTLES } from '../src/sim/battles.js';
import { realmHero } from '../src/sim/realmhero.js';
import { avgBot } from '../test/helpers/avgbot.mjs';
const T = CONFIG.TICK;
export function fight(id, cls, seed = 3, { level = BATTLES[id].level, hands = true, skip = false, spec = null, each = null, max = 300, night = null } = {}) { // night: a night on the watch (sim/nightwatch.js), at the hero's own level
  const w = new World({ seed, mode: 'explore', cls, save: realmHero({ cls, level, seed, spec }), realm: {} }); w.realm = { exp: 1, cd: 1, log: [], tot: {} }; w.botSeed = seed; w._hands = 0.5; if (night) { const at = w.watchBoard; w.watchBoard = () => ({ id, night }); w.enterWatch(); w.watchBoard = at; } else w.enterBattle(id);
  const D = w.delve, p = w.player, B = BATTLES[id], R = { watch: null, secs: 0, falls: 0, said: [], low: 1, won: false }; w.command({ type: 'battle', do: 'ready' }); if (skip) { w.step(T); w.command({ type: 'battle', do: 'skip' }); }
  let down = false, target = null, t = 0;
  for (; t < max * 60 && w.delve && D.state !== 'done'; t++) {
    if (D.state === 'fight' && !R.watch) R.watch = { secs: t * T, down: D.band.filter((f) => f.down).map((f) => f.id), hp: D.band.map((f) => Math.round((100 * f.hp) / f.maxHp)), foes: w.enemies.filter((e) => e.war && !e.dead).length };
    if (D.state === 'fight' || D.state === 'big') R.secs += T; if (D.state === 'big' && !R.bigAt) { R.bigAt = R.secs; R.mine = D.mine; R.theirs = D.theirs; }
    if (p.dead) { if (!down) R.falls++; down = true; } else { down = false; R.low = Math.min(R.low, p.hp / p.stats.maxHp); }
    if (!p.dead && hands && R.watch) {
      if (p.hp < p.stats.maxHp * 0.45 && t % 30 === 0) w.command({ type: 'potion' });
      if (t % 20 === 0 || !target || target.dead) { let b = 1e9; target = null; for (const e of w.enemies) if (!e.dead && e.war && !(e.warBig && D.duel)) { const d = Math.hypot(e.x - p.x, e.z - p.z); if (d < b) { b = d; target = e; } } }
      if (target && t % 10 === 0) { const d = Math.hypot(target.x - p.x, target.z - p.z) - target.radius; if (d > 14) w.command({ type: 'move', x: target.x, z: target.z }); else avgBot(w, target, d, w.basic.range > 5); }
    }
    w.step(T); for (const ev of w.events) if (ev.type === 'battleSay') R.said.push([Math.round(t * T), ev.who, ev.text.slice(0, 30)]); if (each) each(w, t); w.events.length = 0;
  }
  return { ...R, won: !!D.won, total: D.total, all: [D.mine, D.theirs] };
}
if (process.argv[1] && process.argv[1].endsWith('battlefit.mjs')) for (const id of (process.argv[2] || Object.keys(BATTLES).join()).split(',')) {
  const level = Number(process.env.LEVEL) || BATTLES[id].level, seeds = (process.env.SEEDS || '3,7').split(',').map(Number);
  const q = fight(id, 'warrior', 3, { hands: false, max: 70 }); console.log(`${id}: nobody helping, 70 s: the locals fell ${q.all[1]}, ${q.watch ? `after the scene (${q.watch.secs.toFixed(0)} s) down: ${q.watch.down.join()}, health ${q.watch.hp.join(' ')}, foes ${q.watch.foes}` : 'no scene end'}`);
  for (const cls of ['warrior', 'archer', 'rogue', 'mage', 'mender']) for (const s of seeds) { const r = fight(id, cls, s, { level }); console.log(`  ${cls} ${s}: ${r.won ? 'won' : 'NOT WON'} in ${r.secs.toFixed(0)} s (leader at ${(r.bigAt || 0).toFixed(0)}), you ${r.mine}, they ${r.theirs}, falls ${r.falls}, lowest ${(r.low * 100).toFixed(0)}%`); }
}
