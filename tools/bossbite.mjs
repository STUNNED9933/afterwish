// (2.77.4) How much of a hero's health each boss's blows take, fought by the bench's average player in the gear of the boss's level.
//   node tools/bossbite.mjs [boss,boss...]    SPECS=berserker,pyromancer MAX=300
import { MAPS } from '../src/sim/maps.js';
import { ENEMIES } from '../src/sim/defs.js';
const { fight } = await import('./bossttk.mjs');
import { World } from '../src/sim/world.js';
const O = World.prototype.takeDamage; let log = [];
World.prototype.takeDamage = function (n, src, t) { if (this.player && !this.player.dead) log.push([n / this.player.stats.maxHp, src && src.def ? src.type : '-', t]); return O.apply(this, arguments); };
const want = process.argv[2] ? process.argv[2].split(',') : null;
for (const [id, m] of Object.entries(MAPS)) if (m.bossOnly && m.boss && ENEMIES[m.boss] && (!want || want.includes(m.boss))) {
  for (const spec of (process.env.SPECS || 'berserker,pyromancer').split(',')) { log = []; let r = null; try { r = fight(spec, id, { seed: 11 }); } catch (e) { console.log(m.boss, 'ERR', e.message.slice(0, 80)); continue; } if (!r) { console.log(m.boss, 'none'); continue; }
    const s = log.map((x) => x[0]).filter((x) => x > 0.004).sort((a, b) => a - b), q = (k) => s.length ? (100 * s[Math.min(s.length - 1, Math.floor(k * s.length))]).toFixed(0) : '-';
    console.log(m.boss.padEnd(16), id.padEnd(14), spec.padEnd(12), 'lv', r.level, 'secs', r.secs.toFixed(0), r.dead ? '' : 'NOT WON', 'downs', r.downs, 'hits', s.length, '% of HP: median', q(0.5), 'q80', q(0.8), 'max', q(0.999)); }
}
