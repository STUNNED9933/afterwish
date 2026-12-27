// (2.61.1) What a share of the damage is called, for whoever reads a boss's result card. A skill's own key has its name in the hero's kit; everything else that hurts (a ring, a
// passive, a hidden chain) hurts under a word of the code's, and the card printed it: "cx 6%". test/hitnames.test.mjs asks for a name for every one of them.
import { AFTERSTRIKE } from '../sim/jobs.js';
import { fifthDef } from '../sim/fifth.js';

export const HIT_NAMES = {
  basic: 'Basic attacks', 'over time': 'Damage over time', other: 'Other', riposte: 'Riposte', limit: 'Dimension Step', kin: 'Your Wishkin', cx: 'Hidden chains', storm: 'Stormcaller',
  retribution: 'Retribution', potential: 'Bonus Lines', p2: 'Passive', p: 'Passive', oath: "Edric's oath", rune: 'A rune', mark: 'Mark', levelup: 'Level up', burn: 'Burning', bleed: 'Bleeding',
  aw: 'Awakenings', veil: 'Shadows', shade: 'Shadows', spore: 'Sporeheart', shatter: 'Shatter', link: 'Chained enemies', guard: 'Dragon Guard', gale: 'Gale arrows', finale: 'Finale',
  breath: 'A last breath', afterstrike: 'Afterstrike', fifth: '5th Job skill', en1: 'First Enlightenment (X)', en2: 'Second Enlightenment (C)', turret: 'Turret', job: 'Job skill',
};

/** `k`: a source of damage, as sim/bossing.js counts it. */
export function hitName(world, k) {
  const S = world && world.kit && world.kit[k], spec = world && world.player && world.player.spec;
  if (S && S.name) return S.name;
  if (k === 'afterstrike' && AFTERSTRIKE[spec]) return AFTERSTRIKE[spec].name;
  if (k === 'fifth' && spec && fifthDef(spec)) return fifthDef(spec).name;
  return HIT_NAMES[k] || (/^[a-z]$/.test(k) ? `${k.toUpperCase()} skill` : 'Other');
}
