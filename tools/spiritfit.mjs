// (2.56.0) How tough each depth of the Spirit Realm is (src/sim/spirit.js SPIRIT_TOUGH). Heroes of a depth's own level in ordinary gear, each alone, four of the twelve subclasses, casting as
// an ordinary player does; the middle of their times is brought to about four of the five minutes.   node tools/spiritfit.mjs [--fit]   DEPTHS=1,8 UP=0 (levels above the depth's)
import fs from 'node:fs';
import path from 'node:path';
const repo = path.resolve(new URL('..', import.meta.url).pathname), S = await import(repo + '/src/sim/spirit.js'), { World } = await import(repo + '/src/sim/world.js'), { realmHero } = await import(repo + '/src/sim/realmhero.js'), { CONFIG } = await import(repo + '/src/config.js');
const EVERY = { warrior: ['bulwark', 'berserker', 'samurai'], archer: ['sharpshooter', 'windrunner', 'grovekeeper'], rogue: ['assassin', 'shadowdancer', 'corsair'], mage: ['pyromancer', 'frostbinder', 'leymage'], mender: ['whalesinger', 'soulstitcher', 'dawnwing'] };
const HEROES = process.env.ALL ? Object.entries(EVERY).flatMap(([c, L]) => L.map((x) => [c, x])) /* (2.103.0) ALL=1: every path */ : process.env.WHO ? process.env.WHO.split(',').map((x) => x.split(':')) : [['warrior', 'samurai'], ['archer', 'windrunner'], ['rogue', 'assassin'], ['mage', 'pyromancer']], PRI = ['en2', 'r', 'c', 'x', 'z', 'b2', 'b1', 'b3', 'en1', 'w', 'q'], WANT = Number(process.env.WANT) || 235, UP = Number(process.env.UP) || 0;
function run(cls, spec, tier, seed) {
  const level = Math.min(200, S.spiritLevel(tier) + UP), w = new World({ seed, mode: 'explore', cls, save: realmHero({ cls, spec, level, gear: process.env.GEAR || 'typical', story: 'done', seed }) }), p = w.player; w.step(CONFIG.TICK);
  p.spirit = { ...S.cleanSpirit(null), day: Math.floor(Date.now() / 86400000) }; w.enterSpirit(tier); let next = 0, hurt = 0;
  if (!w.delve || !w.delve.realm) return null;
  for (let i = 0; i < 60 * 900 && w.delve && w.delve.state !== 'done'; i++) {
    w.delve.limit = 1e9; if (p.dead) p.dead = false; hurt += Math.max(0, p.stats.maxHp - p.hp); p.hp = p.stats.maxHp; p.mp = p.stats.maxMp || p.mp;
    let e = null, bd = 1e9; for (const o of w.enemies) if (!o.dead && o.realm) { const d = Math.hypot(o.x - p.x, o.z - p.z); if (d < bd) { bd = d; e = o; } }
    if (e && i % 12 === 0) w.command({ type: 'attack', id: e.id });
    if (e && w.time > next && !(p.castLock > 0)) { const reach = e.radius + (cls === 'warrior' || cls === 'rogue' ? 4 : 10); if (bd < reach) for (const k of PRI) if (w.kit[k] && !w.kit[k].passive && !(p.cd[k] > 0) && w.abilityUnlocked(k)) { w.command({ type: 'cast', slot: k, x: e.x, z: e.z }); next = w.time + 0.42; break; } }
    if (process.env.TRACE && i % 1200 === 0) { const D = w.delve; let B = null; for (const o of w.enemies) if (!o.dead && o.realm && (!B || o.maxHp > B.maxHp)) B = o; console.log(`   ${spec} ${D.clock.toFixed(0)}s hall ${D.room + 1} left ${w.enemies.filter((o) => o.realm && !o.dead).length} ${B ? `${B.type} ${(B.hp / B.maxHp * 100).toFixed(0)}% ${B.state} at ${B.x.toFixed(1)},${B.z.toFixed(1)} shield ${B.shield || 0}` : ''} | me ${p.x.toFixed(1)},${p.z.toFixed(1)} mp ${Math.round(p.mp)} form ${p.form ? p.form.id : '-'} near ${bd.toFixed(1)} ready ${PRI.filter((k) => w.kit[k] && !w.kit[k].passive && !(p.cd[k] > 0) && w.abilityUnlocked(k)).join('')}`); }
    w.step(CONFIG.TICK); w.events.length = 0;
  }
  return { t: w.delve ? w.delve.clock : 900, hurt: hurt / p.stats.maxHp };
}
const T = S.SPIRIT_TOUGH, tiers = process.env.DEPTHS ? process.env.DEPTHS.split(',').map(Number) : T.map((_, i) => i + 1), fit = process.argv.includes('--fit');
for (const tier of tiers) for (let round = 0; round < (fit ? 4 : 1); round++) {
  const R = HEROES.map(([c, s], i) => run(c, s, tier, (Number(process.env.SEED0) || 3) + i * 7 + round)), v = R.map((r) => r.t).sort((a, b) => a - b), mid = (v[(v.length - 1) >> 1] + v[v.length >> 1]) / 2;
  console.log(`depth ${tier} (level ${S.spiritLevel(tier)}${UP ? ` + ${UP}` : ''}) x${T[tier - 1].toFixed(2)}: ${R.map((r, i) => `${HEROES[i][1]} ${r.t.toFixed(0)}s hurt ${r.hurt.toFixed(1)}`).join(', ')} | middle ${mid.toFixed(0)}`);
  if (fit) { if (Math.abs(mid - WANT) < 18) break; T[tier - 1] *= Math.max(0.2, Math.min(8, (WANT - 25) / Math.max(5, mid - 25))) ** 0.9; }
}
if (fit) { const f = repo + '/src/sim/spirit.js'; fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/export const SPIRIT_TOUGH = \[.*?\];/, `export const SPIRIT_TOUGH = [${T.map((x) => Number(x.toFixed(2))).join(', ')}];`)); }
