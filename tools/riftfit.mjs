// (2.58.0) How tough each tier of the Echo Rifts is (src/sim/endgame.js RIFT_TOUGH): heroes of a tier's own level in ordinary gear, each alone, four of the twelve subclasses, casting as
// an ordinary player does; the middle of their times is brought to about four of the six minutes.   node tools/riftfit.mjs [--fit]   TIERS=1,8 UP=0 (levels above the tier's)
import fs from 'node:fs'; import path from 'node:path';
const repo = path.resolve(new URL('..', import.meta.url).pathname), E = await import(repo + '/src/sim/endgame.js'), { World } = await import(repo + '/src/sim/world.js'), { realmHero } = await import(repo + '/src/sim/realmhero.js'), { CONFIG } = await import(repo + '/src/config.js');
const HEROES = [['warrior', 'samurai'], ['archer', 'windrunner'], ['rogue', 'assassin'], ['mage', 'pyromancer']], PRI = ['en2', 'r', 'c', 'x', 'z', 'b2', 'b1', 'b3', 'en1', 'w', 'q'], WANT = Number(process.env.WANT) || 240, UP = Number(process.env.UP) || 0;
function run(cls, spec, tier, seed) {
  const level = Math.min(200, E.riftLevel(tier) + UP), w = new World({ seed, mode: 'explore', cls, save: realmHero({ cls, spec, level, gear: process.env.GEAR || 'typical', story: 'done', seed }) }), p = w.player; w.step(CONFIG.TICK);
  p.bossKills.boss = 1; p.tickets = 9; p.riftMax = Math.max(p.riftMax, tier); w.loadMap('town', 'rift'); w.enterRift(tier); let next = 0, hurt = 0, i = 0;
  if (!w.rift) return null;
  for (; i < 60 * 1200 && w.rift && w.rift.state !== 'done'; i++) {
    w.rift.timeLeft = Math.max(w.rift.timeLeft, 10); if (p.dead) p.dead = false; hurt += Math.max(0, p.stats.maxHp - p.hp); p.hp = p.stats.maxHp; p.mp = p.stats.maxMp || p.mp;
    let e = null, bd = 1e9; for (const o of w.enemies) if (!o.dead && !o.ally) { const d = o.riftGuardian ? 0.1 : Math.hypot(o.x - p.x, o.z - p.z); if (d < bd) { bd = d; e = o; } }
    if (e) bd = Math.hypot(e.x - p.x, e.z - p.z);
    if (e && i % 12 === 0) w.command({ type: 'attack', id: e.id });
    if (e && w.time > next && !(p.castLock > 0)) { const reach = e.radius + (cls === 'warrior' || cls === 'rogue' ? 4 : 10); if (bd < reach) for (const k of PRI) if (w.kit[k] && !w.kit[k].passive && !(p.cd[k] > 0) && w.abilityUnlocked(k)) { w.command({ type: 'cast', slot: k, x: e.x, z: e.z }); w.command({ type: 'release', slot: k, x: e.x, z: e.z }); next = w.time + 0.45; break; } }
    w.step(CONFIG.TICK); w.events.length = 0;
  }
  return { t: i / 60, hurt: hurt / p.stats.maxHp };
}
const K = E.RIFT_TOUGH, only = process.env.TIERS ? process.env.TIERS.split(',').map(Number) : K.map((k) => k[0]), fit = process.argv.includes('--fit');
for (const tier of only) for (let round = 0; round < (fit ? 4 : 1); round++) {
  const R = HEROES.map(([c, s], i) => run(c, s, tier, 3 + i * 7 + round)), v = R.map((r) => r.t).sort((a, b) => a - b), mid = (v[1] + v[2]) / 2, k = K.find((x) => x[0] === tier);
  console.log(`tier ${tier} (level ${E.riftLevel(tier)}) x${E.riftScale(tier).hp.toFixed(2)}: ${R.map((r, i) => `${HEROES[i][1]} ${r.t.toFixed(0)}s hurt ${r.hurt.toFixed(1)}`).join(', ')} | middle ${mid.toFixed(0)}`);
  if (fit && k) { if (Math.abs(mid - WANT) < 20) break; k[1] *= Math.max(0.2, Math.min(6, (WANT - 30) / Math.max(5, mid - 30))) ** 0.9; }
}
if (fit) { const f = repo + '/src/sim/endgame.js'; fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/export const RIFT_TOUGH = \[.*\];/, `export const RIFT_TOUGH = [${K.map(([t, x]) => `[${t}, ${Number(x.toFixed(2))}]`).join(', ')}];`)); }
