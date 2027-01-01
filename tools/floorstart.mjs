// (2.113.1) The first floors of the Sleeping Blade for the people who meet them first: each class below level 30, before any path, with the new skills it has by then, in the gear people have (sim/realmhero.js), an average player's hands. tools/floorfit.mjs is the same for the fifteen paths.
//   node tools/floorstart.mjs 1,2,3,4,5     SEEDS=3,7,11     prints, for each class, seconds for the gauge + the boss, and falls
import { World } from '../src/sim/world.js';
import { realmHero } from '../src/sim/realmhero.js';
import { floorLevel, FLOORS } from '../src/sim/floors.js';
import { play } from './bladefit.mjs';
export const CLASSES = ['warrior', 'archer', 'rogue', 'mage', 'mender'];
export function floorStart(n, cls, seeds = [3, 7, 11]) {
  const R = []; for (const seed of seeds) {
    const w = new World({ seed, mode: 'explore', cls, save: realmHero({ cls, level: Math.max(10, floorLevel(n)), seed }), realm: {} }); w.realm = { exp: 1, cd: 1, log: [], tot: {} }; w.player.livesMap = null; w.enterFloor(n); if (w.delve) R.push(play(w, 900, 0.5)); }
  const mean = (f) => R.reduce((a, r) => a + f(r), 0) / Math.max(1, R.length); return { crowd: mean((r) => r.rooms[0]), boss: mean((r) => r.rooms[1] || 0), secs: mean((r) => r.secs), worst: Math.max(...R.map((r) => r.secs)), falls: mean((r) => r.falls), won: R.filter((r) => r.won).length, of: R.length };
}
if (process.argv[1] && process.argv[1].endsWith('floorstart.mjs')) for (const n of (process.argv[2] || '1,2,3,4').split(',').map(Number)) console.log(`floor ${n} (level ${floorLevel(n)}, ${FLOORS.limit} s): ` + CLASSES.map((c) => { const r = floorStart(n, c, (process.env.SEEDS || '3,7,11').split(',').map(Number)); return `${c} ${r.crowd.toFixed(0)}+${r.boss.toFixed(0)} worst ${r.worst.toFixed(0)}${r.falls ? ` falls ${r.falls.toFixed(1)}` : ''}${r.won < r.of ? ` LOST ${r.of - r.won}` : ''}`; }).join(' | '));
