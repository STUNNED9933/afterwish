// Replay one soak seed and stop at the first tick anything breaks, showing the commands the world had just taken.
//   node test/contract/replay.mjs <seed> <map> [seconds] [--hostile]
import { World } from '../../src/sim/world.js';
import { cleanCommand } from '../../src/sim/cmdguard.js';
import { badNumber } from './harness.mjs';
const taken = [];
const command = World.prototype.command;
World.prototype.command = function (c) { if (cleanCommand(c)) { taken.push(`t${this.ticks} ${JSON.stringify(c)}`); if (taken.length > 8) taken.shift(); } return command.call(this, c); };
const step = World.prototype.step; let done = false;
World.prototype.step = function (dt) {
  const r = step.call(this, dt);
  if (!done && this.player) { const bad = badNumber(this); if (bad) { done = true; console.log(`first broken at tick ${this.ticks} on ${this.map && this.map.id}: ${bad}\n  ` + taken.join('\n  ')); } }
  return r;
};
const { soak } = await import('./soak.mjs');
const r = soak({ seed: Number(process.argv[2]), map: process.argv[3], seconds: Number(process.argv[4]) || 60, hostile: process.argv.includes('--hostile') });
console.log(r.ok ? 'ok' : r.why);
