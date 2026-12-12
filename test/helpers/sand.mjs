/*
 * (1.90) A line reroll takes Recasting Sand now (sim/items.js SAND_COST), besides its gold and scrap. The checks about
 * rerolling's own rules (the price, the pity, the tiers, the auto-roller) were written before Sand: importing this
 * file gives every hero they build a deep pouch of it, so they still check what they were written to check.
 * test/anvil.test.mjs checks the Sand itself. The game never does this.
 */
import { World } from '../../src/sim/world.js';

const realMake = World.prototype.makePlayer;
World.prototype.makePlayer = function (save) {
  const p = realMake.call(this, save);
  if (!(save && save.misc && 'sand' in save.misc)) p.misc.sand = 1e9;
  return p;
};
