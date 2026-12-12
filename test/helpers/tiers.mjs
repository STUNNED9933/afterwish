/*
 * (1.89) World Tiers are gone from the game: a place is as strong as it is (sim/maps.js mapTier: the road I, Asterfell
 * II, the Starwell III, the Wilds IV, Caelum and the Deep V), and Nightmare is the only thing a hero chooses.
 *
 * The strengths themselves are all still there (a tier's health, damage, Doom, pace, elites, loot), and the checks
 * written while a hero chose the tier still say "on tier III" by giving the hero worldTier 3. For those checks,
 * importing this file makes a hero's worldTier of 2 to 5 stand for "every map at this strength", as it did: the same
 * thing as World.tierOverride, read from the hero. The game itself never does this.
 */
import { World } from '../../src/sim/world.js';
import { MAPS } from '../../src/sim/maps.js';

const realTier = World.prototype.worldTier;
const realMake = World.prototype.makePlayer;

World.prototype.makePlayer = function (save) {
  const p = realMake.call(this, save);
  const t = save && save.worldTier;
  if (t >= 2 && t <= 5 && t <= (save.tierMax ?? 1)) p.worldTier = t; // (a save's old tier is let go on loading: kept here)
  return p;
};

World.prototype.worldTier = function () {
  const base = realTier.call(this);
  if (this.syncTier || this.tierOverride || base === 6) return base;
  const own = this.travelHook && this.map && this.map.safe;
  const lead = !own && this.heroes && this.heroes[0] ? this.heroes[0].player : this.player;
  const t = lead && lead.worldTier;
  if (!(t >= 2 && t <= 5)) return base;
  const m = this.mode === 'explore' && this.map ? MAPS[this.map.id] : null;
  if ((this.depthNow && this.depthNow()) || (m && (m.deep || m.caelum))) return 5;
  return Math.max((m && m.minTier) || 1, t);
};

/** Choose a tier as the old Waygate did (for the checks that walk through tiers). */
export function oldTier(w, t, p = w.player) {
  p.worldTier = t;
  if (t >= 2 && t <= 5) p.tierMax = Math.max(p.tierMax || 1, t);
}
