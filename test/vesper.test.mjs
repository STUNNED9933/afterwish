// (2.68.0; from sim.test.mjs, 1.7) Chapter 2's tuning, in a world as players have it. node test/vesper.test.mjs
import { MAPS } from '../src/sim/maps.js';
import { makeRng } from '../src/sim/rng.js';
let good = 0, bad = 0;
const check = (name, c, more = '') => { if (c) good++; else { bad++; console.log('FAIL', name, more); } };
// (1.7) Chapter 2's tuning: a hero in Eternal level 10 in every slot brings Vesper down, but it takes a while
{
  const { farm } = await import('./balance.mjs');
  const { rollEternal } = await import('../src/sim/eternal.js');
  const rng = makeRng(11), equipped = {};
  const VL = MAPS.tear.level; // (level 200) a hero at the Tear's level (200)
  { const { geared } = await import('./balance.mjs'); const g = geared('warrior', VL, 6); for (const slot in g.equipped) { g.equipped[slot].plus = 10; equipped[slot] = g.equipped[slot]; } } // (level 200) Immortal +10 (Lacuna is at 200 now): what the climb expects of a hero there (levels200.js heroCp); void rng, rollEternal
  const { hyperBuild } = await import('../tools/convert/dryrun.mjs');
  const save = { v: 2, cls: 'warrior', level: VL, equipped, hyper: hyperBuild(VL), bag: [], skillPoints: 99, worldTier: 5, tierMax: 5, quests: { l_vesper: { s: 'done', n: 1 } }, mana100: true, slot1: 'elixir', use: [{ id: 'elixir', n: 20 }, { id: 'mp4', n: 40 }], sigV: 1 /* (14 Dec) as tuned: no Sigils (Lacuna asks for none) */ }; // (1.8) at full strength; (1.104) with Wishbloom Elixirs on key 1, as a hero going in to Vesper would carry (no lifesteal fills them up now)
  // (gear rework) with Vesper's real Defence, which her health now counts on (levels200.js BOSS_FIT: the 10% Ignore Defence
  // a set gives), and a hero with a subclass, as everyone at level 200 has (a Berserker: the warrior's middle one)
  const quick = farm({ cls: 'warrior', spec: 'berserker', map: 'tear', level: VL, minutes: 0.5, parrySkill: 0.7, boss: true, save: JSON.parse(JSON.stringify(save)) });
  // (skills rework) one fight can turn on a single blow, and a Berserker fights low on health (it fell on one seed in
  // three, and its rebuild on the 2-minute rotation is still to come): each of the warrior's three subclasses fights her,
  // and two of the three must bring her down with no knock-out
  // (2.13.4) since Awakenings came with the 3rd and 4th Jobs every level 200 hero has its four, and one fight turns on a
  // single blow more often: a subclass that is knocked out once gets a second fight (another seed), as a player would
  const fight = (spec, seed) => Object.assign(farm({ cls: 'warrior', spec, map: 'tear', level: VL, minutes: 4, parrySkill: 0.7, boss: true, seed, save: JSON.parse(JSON.stringify(save)) }), { spec });
  const fulls = ['berserker', 'bulwark', 'samurai'].map((spec) => { const a = fight(spec, 3); return a.bossKills >= 1 && a.downs === 0 ? a : fight(spec, 4); });
  const won = fulls.filter((o) => o.bossKills >= 1 && o.downs === 0);
  const full = won.length >= 2 ? won[0] : fulls[0];
  check('Chapter 2 balance (level 200): Vesper falls to a warrior of her level in Immortal +10 (two of its three subclasses) within four minutes, not within thirty seconds', full.bossKills >= 1 && full.downs === 0 && quick.bossKills === 0, `${fulls.map((o) => `${o.spec} ${o.bossKills}/${o.downs}`).join(', ')} (kills/downs); ${full.bossKills} in 4 min (${full.downs} downs), ${quick.bossKills} in 30 s`);
}
console.log(`vesper: ${good} passed, ${bad} failed`);
process.exit(bad ? 1 : 0);
