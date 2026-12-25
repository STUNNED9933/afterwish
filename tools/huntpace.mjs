// (2.47.0) How fast a hero of a land's own level hunts it: kills a minute, with the last breaths (sim/lastbreath.js) and without.
//   (2.57.0) and the EXP a minute; PLUS=7 sets every piece's upgrade
//   node tools/huntpace.mjs            MAPS=fen,ridge,... SECS=150 SEEDS=2 SPECS=samurai,pyromancer
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { MAPS } from '../src/sim/maps.js';
import { SPECS } from '../src/sim/talents.js';
import { realmHero } from '../src/sim/realmhero.js';
import { BREATH } from '../src/sim/lastbreath.js';
import { avgBot } from '../test/helpers/avgbot.mjs';
const maps = (process.env.MAPS || 'fen,ridge,dunes,hollow,spire,maw,tidewrack,resinfalls,greyfen,slagterrace,goldshallows,marrowpits').split(',');
const specs = (process.env.SPECS || 'samurai,sharpshooter,pyromancer').split(','), secs = Number(process.env.SECS || 150), seeds = Number(process.env.SEEDS || 1), from = BREATH.from;
const hunt = (map, spec, seed) => {
  const cls = SPECS[spec].cls, level = Math.max(1, MAPS[map].level) + 4;
  const w = new World({ seed: seed * 31, mode: 'explore', cls, save: (() => { const h = realmHero({ cls, spec, level, seed }); if (process.env.PLUS) for (const k in h.equipped) if (h.equipped[k]) h.equipped[k].plus = +process.env.PLUS; return h; })() });
  w.loadMap(map, MAPS[map].portals[0].to); w.botSeed = seed;
  let exp = 0; { const g = w.gainExp; w.gainExp = function (n) { exp += n; return g.call(this, n); }; }
  const p = w.player, ranged = w.basic.range > 5; let kills = 0, breaths = 0;
  for (let i = 0; i < secs * 60; i++) {
    let near = null, nd = 1e9;
    for (const e of w.enemies) { if (e.dead || e.state === 'spawn' || e.def.boss || e.def.thief) continue; const d = Math.hypot(e.x - p.x, e.z - p.z); if (d < nd) { nd = d; near = e; } }
    p.hp = p.stats.maxHp; if (p.stats.maxMp) p.mp = p.stats.maxMp;
    if (near) { if (nd > (ranged ? 9 : 4)) { if (i % 15 === 0) w.command({ type: 'move', x: near.x, z: near.z }); } else avgBot(w, near, nd, ranged); }
    w.step(CONFIG.TICK);
    for (const ev of w.events) if (ev.type === 'death') kills++; else if (ev.type === 'breath') breaths++;
    w.events.length = 0;
  }
  return [kills * 60 / secs, breaths * 60 / secs, exp * 60 / secs];
};
const tot = [0, 0];
for (const map of maps) for (const spec of specs) {
  const r = [0, 0]; let b = 0, xp = 0;
  for (let s = 1; s <= seeds; s++) { BREATH.from = 1e9; r[0] += hunt(map, spec, s)[0]; BREATH.from = from; const [k, n, x] = hunt(map, spec, s); r[1] += k; b += n; xp += x; }
  tot[0] += r[0]; tot[1] += r[1];
  console.log(map.padEnd(13), spec.padEnd(13), (r[0] / seeds).toFixed(1).padStart(6), (r[1] / seeds).toFixed(1).padStart(6), `${((r[1] / r[0] - 1) * 100).toFixed(0)}%`.padStart(5), `  breaths ${(b / seeds).toFixed(1)}  EXP a minute ${Math.round(xp / seeds).toLocaleString('en-US')}`);
}
console.log(`all: ${((tot[1] / tot[0] - 1) * 100).toFixed(1)}% more kills a minute`);
