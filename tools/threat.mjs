// (2.51.1) How much an ordinary map asks of an average player of its own level: kills a minute, health lost a minute (in whole bars, potions and mending aside), the
// share of the time with nothing to fight, and how many are on the hero at once.   node tools/threat.mjs   MAPS=a,b SPECS=a,b SECS=120 SEEDS=1 LEVEL=+4   LIVE=1: health is not topped up; a potion at 45%, and the deaths are counted (a minute)   HEARD=0: nobody comes to a fight they hear
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { MAPS } from '../src/sim/maps.js';
import { SPECS } from '../src/sim/talents.js';
import { realmHero } from '../src/sim/realmhero.js';
import { sizeFor } from '../src/sim/consumables.js';
import { avgBot } from '../test/helpers/avgbot.mjs';
const maps = (process.env.MAPS || 'greenwood,fen,ridge,cinderhollow,keep,frost,tarn,dunes,hollow,spire,maw,tidewrack,greyfen,goldshallows,marrowpits').split(',');
const specs = (process.env.SPECS || 'samurai,windrunner,corsair,pyromancer').split(','), secs = Number(process.env.SECS || 120), seeds = Number(process.env.SEEDS || 1), over = Number(process.env.LEVEL || 4);
const T = [0, 0, 0, 0, 0]; let n = 0; const LIVE = !!process.env.LIVE; if (process.env.HEARD === '0') CONFIG.HEARD.from = 1e9;
for (const map of maps) {
  const row = [];
  for (const spec of specs) for (let s = 1; s <= seeds; s++) {
    const cls = SPECS[spec].cls, w = new World({ seed: s * 31, mode: 'explore', cls, save: realmHero({ cls, spec, level: Math.max(1, MAPS[map].level) + over, seed: s }) });
    w.loadMap(map, MAPS[map].portals[0].to); w.botSeed = s;
    w.player.use = [{ id: sizeFor('hp', w.player.level), n: 100 }];
    const p = w.player, ranged = w.basic.range > 5; let kills = 0, lost = 0, quiet = 0, crowd = 0, fights = 0, deaths = 0;
    for (let i = 0; i < secs * 60; i++) {
      let near = null, nd = 1e9, on = 0;
      for (const e of w.enemies) { if (e.dead || e.state === 'spawn' || e.def.boss || e.def.thief) continue; const d = Math.hypot(e.x - p.x, e.z - p.z); if (e.aggro && d < 9) on++; if (d < nd) { nd = d; near = e; } }
      if (on) { crowd += on; fights++; } else quiet++;
      if (!LIVE) p.hp = p.stats.maxHp; else if (p.hp < p.stats.maxHp * 0.45) { p.potions = Math.max(p.potions || 0, 5); if (i % 20 === 0) w.command({ type: 'potion' }); }
      if (p.dead) { deaths++; p.dead = false; p.hp = p.stats.maxHp; } if (p.stats.maxMp) p.mp = p.stats.maxMp;
      if (near) { if (nd > (ranged ? 9 : 4)) { if (i % 15 === 0) w.command({ type: 'move', x: near.x, z: near.z }); } else avgBot(w, near, nd, ranged); }
      const h0 = p.hp; w.step(CONFIG.TICK); lost += Math.max(0, h0 - p.hp) / p.stats.maxHp;
      for (const ev of w.events) if (ev.type === 'death') kills++;
      w.events.length = 0;
    }
    row.push([kills * 60 / secs, lost * 60 / secs, quiet / (secs * 60), crowd / Math.max(1, fights), deaths * 60 / secs]);
  }
  const a = [0, 1, 2, 3, 4].map((k) => row.reduce((x, r) => x + r[k], 0) / row.length); a.forEach((v, k) => { T[k] += v; }); n++;
  console.log(map.padEnd(13), `lv ${MAPS[map].level + over}`.padEnd(7), `kills ${a[0].toFixed(0).padStart(3)}/min`, `lost ${a[1].toFixed(2)} bars/min [${row.map((r) => r[1].toFixed(2)).join(' ')}]`, `quiet ${(a[2] * 100).toFixed(0)}%`, `on you ${a[3].toFixed(1)}`, LIVE ? `deaths ${a[4].toFixed(2)}/min [${row.map((r) => r[4].toFixed(1)).join(' ')}]` : '');
}
console.log(`all: kills ${(T[0] / n).toFixed(0)}/min, lost ${(T[1] / n).toFixed(2)} bars/min, quiet ${(T[2] / n * 100).toFixed(0)}%, on you ${(T[3] / n).toFixed(1)}${LIVE ? `, deaths ${(T[4] / n).toFixed(2)}/min` : ''}`);
