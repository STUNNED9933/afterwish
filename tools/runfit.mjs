// (2.68.0) How long an Echo Rift takes (src/sim/echorun.js): a hero of a tier's own level in ordinary gear, alone, casting as an ordinary player does and walking the way between.
// node tools/runfit.mjs   TIERS=1,12,22,34 UP=0 (levels above the tier's)   Prints each run's time, when each stretch was left against the dark, glints, and health lost.
import path from 'node:path';
const repo = path.resolve(new URL('..', import.meta.url).pathname), R = await import(repo + '/src/sim/echorun.js'), { World } = await import(repo + '/src/sim/world.js'), { realmHero } = await import(repo + '/src/sim/realmhero.js'), { CONFIG } = await import(repo + '/src/config.js'), { riftLevel } = await import(repo + '/src/sim/endgame.js');
const HEROES = [['warrior', 'samurai'], ['archer', 'windrunner'], ['rogue', 'assassin'], ['mage', 'pyromancer']], PRI = ['en2', 'r', 'c', 'x', 'z', 'b2', 'b1', 'b3', 'en1', 'w', 'q', 'e'], UP = Number(process.env.UP) || 0;
function run(cls, spec, tier, seed) {
  const level = Math.min(200, riftLevel(tier) + UP), save = realmHero({ cls, spec, level, gear: process.env.GEAR || 'typical', story: 'done', seed }), w = new World({ seed, mode: 'explore', cls, save }), p = w.player;
  p.tickets = 9; p.bossKills.boss = 1; p.riftMax = 999; w.loadMap('town'); w.step(CONFIG.TICK); w.enterRun(tier);
  if (!w.delve || !w.delve.run) return { t: 0, why: w.runWhy(p) };
  let next = 0, hurt = 0, bites = 0, room = 0, at = 0; const left = [];
  for (let i = 0; i < 60 * 900 && w.delve && w.delve.state !== 'done'; i++) {
    const D = w.delve, flip = R.flipOf(D.seed + D.room); if (p.dead) p.dead = false; hurt += Math.max(0, p.stats.maxHp - p.hp); p.hp = p.stats.maxHp; p.mp = p.stats.maxMp || p.mp;
    if (D.room !== room) { left.push(`${Math.round(D.clock - at)}/${Math.round(R.RUN.grace + R.RUN.over[room])}`); at = D.clock; room = D.room; }
    let e = null, bd = 1e9; for (const o of w.enemies) if (!o.dead && o.running) { const d = Math.hypot(o.x - p.x, o.z - p.z); if (d < bd) { bd = d; e = o; } }
    if (i % 12 === 0) {
      if (e && bd < 12) w.command({ type: 'attack', id: e.id });
      else if (D.doors) { const d = R.doorSpots(D.doors.length, flip)[0]; w.command({ type: 'move', x: d.x, z: d.z }); }
      else if (D.room < R.RUN.stretches) { const s = R.wayAt(p.x, p.z, flip), c = R.wayPoint(s + 5, Math.sin((s + 5) * 0.21 + ((D.seed + D.room) % 628) / 100) * 5.2, flip); w.command({ type: 'move', x: c.x, z: c.z }); } else if (e) w.command({ type: 'attack', id: e.id });
    }
    if (e && w.time > next && !(p.castLock > 0)) { const reach = e.radius + (cls === 'warrior' || cls === 'rogue' ? 4 : 10); if (bd < reach) for (const k of PRI) if (w.kit[k] && !w.kit[k].passive && !(p.cd[k] > 0) && w.abilityUnlocked(k)) { w.command({ type: 'cast', slot: k, x: e.x, z: e.z }); next = w.time + 0.45; break; } }
    w.step(CONFIG.TICK); bites += w.events.filter((x) => x.type === 'runBite').length; w.events.length = 0;
  }
  return { t: w.delve ? w.delve.clock : 900, hurt: hurt / p.stats.maxHp, bites, left, D: w.delve, room };
}
for (const tier of (process.env.TIERS || '1,8,14,22,28,34').split(',').map(Number)) {
  const out = HEROES.map(([c, s], i) => [s, run(c, s, tier, 3 + i * 7)]);
  console.log(`tier ${tier} (level ${riftLevel(tier)}): ` + out.map(([s, r]) => `${s} ${r.t.toFixed(0)}s [${(r.left || []).join(' ')}] ${r.D && r.D.marks ? r.D.marks.grade + r.D.marks.all : 'room ' + r.room + (r.why || '')} hurt ${(r.hurt || 0).toFixed(0)} bites ${r.bites}`).join(' | '));
}
