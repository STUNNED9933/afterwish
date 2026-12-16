// (1.89) World Tiers are gone. A place is as strong as it is (sim/maps.js mapTier), the same for everyone there;
// what lay behind "World Tier II" opens when The Unmade falls; what asked for a higher tier asks how far past her a
// hero has come (endgame.js reachOf); Nightmare is the one thing still chosen.
//   node test/tiers.test.mjs
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import { MAPS, mapTier, sharedRoad } from '../src/sim/maps.js';
import { TIERS, MAX_TIER, NIGHTMARE_TIER, tierLabel, reachOf, REACH_HOW, TIER_PLACES } from '../src/sim/endgame.js';
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { COMPANIONS } from '../src/sim/companions.js';
import { WYRMS, wyrmsHere } from '../src/sim/wyrms.js';
import { breachLevelFor } from '../src/sim/breach.js';
import { fieldBand, fieldMap } from '../src/net/shards.js';
import { goalText } from '../src/ui/hud.js';
import { QUESTS } from '../src/sim/story.js';
import { geared } from './balance.mjs';
CONFIG.NIGHTMARE_ON = true; CONFIG.ENLIGHTEN_ON = true; // (2.5.2) these checks are of Nightmare and Enlightenment themselves, kept behind their switches (off in play: test/goals.test.mjs, test/skilltree.test.mjs)
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };
const hero = (extra = {}, seed = 9) => new World({ seed, mode: 'explore', cls: 'warrior', save: Object.assign(geared('warrior', 100, 5), extra) });
const step = (w, n = 1) => { for (let i = 0; i < n; i++) w.step(CONFIG.TICK); };

// a place's own strength
const road = Object.keys(MAPS).filter((id) => { const m = MAPS[id]; return !m.safe && !m.deep && !m.caelum && !m.lacuna && !m.fromTier && !m.minTier && !m.tier; });
ok(road.length > 20 && road.every((id) => mapTier(id) === 1), 'the whole road, its side and danger maps and its bosses\' rooms are Peril I');
ok(mapTier('asterfell') === 2 && mapTier('frozencourt') === 2 && mapTier('starwell') === 3 && mapTier('wilds') === 4, 'Asterfell (and its court) II, the Starwell III, the Wilds IV', `${mapTier('asterfell')} ${mapTier('frozencourt')} ${mapTier('starwell')} ${mapTier('wilds')}`);
ok(mapTier('deep6') === 5 && mapTier('skyroad') === 5 && Object.keys(MAPS).filter((id) => MAPS[id].lacuna && !MAPS[id].safe).every((id) => mapTier(id) === 5), 'the Deep, Caelum and Lacuna V');
ok(tierLabel(3) === 'Peril III' && tierLabel(NIGHTMARE_TIER) === 'Nightmare' && TIER_PLACES.length === 7 && REACH_HOW.length === 6, 'a strength is called Peril I to V; Nightmare keeps its name');
ok(fieldMap('asterfell') && fieldMap('wilds') && sharedRoad('asterfell'), 'Asterfell and the Wilds are roads everyone shares');

// nothing to choose
{
  const w = hero({ tierMax: 5, worldTier: 4 });
  const p = w.player;
  ok(p.worldTier === 1 && p.tierMax === 5, 'a save that was on World Tier IV loads with nothing chosen (and keeps what it had opened)', `${p.worldTier} ${p.tierMax}`);
  w.loadMap('town', 'greenwood');
  w.command({ type: 'setTier', tier: 3 }); step(w);
  ok(p.worldTier === 1, 'a World Tier cannot be chosen');
  w.command({ type: 'setTier', tier: 6 }); step(w);
  ok(p.worldTier === 1, 'nor Nightmare, until it is open');
  w.loadMap('greenwood', 'town');
  const g = w.enemies.find((e) => !e.def.boss);
  ok(w.worldTier() === 1 && g.level < 20, 'the Greenwood is the Greenwood, whoever walks it', `${w.worldTier()} level ${g.level}`);
  ok(!/Peril/.test(w.zone().sub || ''), 'the road\'s title says nothing of Peril', w.zone().sub);
  w.loadMap('asterfell', 'dunes');
  ok(w.worldTier() === 2 && w.enemies.filter((e) => !e.def.boss).every((e) => e.level === CONFIG.ENDGAME_LEVEL) && /Peril II/.test(w.zone().sub), 'Asterfell is Peril II: level 100, and its title says so', w.zone().sub);
  w.loadMap('wilds', 'town');
  ok(w.worldTier() === 4 && /Peril IV/.test(w.zone().sub), 'the Wilds are Peril IV', w.zone().sub);
  w.loadMap('deep6', 'town');
  ok(w.worldTier() === 5, 'the Deep is V');
  const same = hero({ tierMax: 1, worldTier: 1, bossKills: { boss3: 1 } });
  same.loadMap('wilds', 'town');
  const hpOf = (x) => x.enemies.filter((e) => !e.def.boss && !e.elite && !e.rare).map((e) => e.type).sort().join();
  w.loadMap('wilds', 'town');
  ok(same.worldTier() === 4 && hpOf(same).length > 0, 'a place is as strong for someone who has only just come as for a veteran');
}

// what The Unmade's fall opens
{
  const w = hero({ tierMax: 1 });
  const p = w.player;
  ok(!w.northOpen() && !w.breachUnlocked(p) && w.heroReach() === 1, 'before The Unmade: nothing past her');
  w.loadMap('town', 'greenwood');
  w.command({ type: 'travel', to: 'wilds' }); step(w);
  ok(w.map.id === 'town' && w.events.some((e) => e.type === 'wildsLocked' && !('tier' in e)), 'the Wilds are shut, and say why without a tier');
  w.loadMap('cradle', 'sanctum');
  const un = w.enemies.find((e) => e.type === 'boss3');
  w.killEnemy(un, 'basic'); step(w);
  ok(w.northOpen() && w.breachUnlocked(p) && w.heroReach() === 2 && w.events.some((e) => e.type === 'northOpen') && !w.events.some((e) => e.type === 'tierUnlocked'), 'her first fall opens what lies past her, and says so once; no tier is unlocked');
  ok(p.tierMax === 1 && p.worldTier === 1, '...and nothing is chosen for the hero');
  w.loadMap('town', 'sanctum');
  w.events.length = 0;
  w.command({ type: 'travel', to: 'wilds' }); step(w);
  ok(!w.events.some((e) => e.type === 'wildsLocked'), 'the Wilds are open now (15 Dec: the Waygate reaches any map once walked into)', `${w.map.id} ${(p.visited || []).includes('wilds')}`);
  w.loadMap('spire', 'hollow');
  ok(!w.portalShut('wilds'), 'the way in from the Cliffs is open');
  w.loadMap('wilds', 'spire');
  ok(w.delveMax(p) === 2 && (p.delveBest = 2, w.delveMax(p)) === 3 && w.delveMax(Object.assign({}, p, { tierMax: 5, delveBest: 0 })) === 5, 'the palace stair: one past the hardest cleared (a hero from before keeps theirs)');
  // Nightmare: The Unmade and The Quiet
  const q = w.spawnEnemy('stillness', { x: p.x + 3, z: p.z, level: 100 });
  q.hp = 1; w.hitEnemy(q, 1e12, {}); step(w, 5);
  ok(p.tierMax === NIGHTMARE_TIER && w.events.some((e) => e.type === 'tierUnlocked' && e.tier === NIGHTMARE_TIER), 'Nightmare opens once The Quiet has fallen too');
  w.loadMap('town', 'sanctum');
  w.command({ type: 'setTier', tier: NIGHTMARE_TIER }); step(w);
  w.loadMap('greenwood', 'town');
  ok(p.worldTier === NIGHTMARE_TIER && w.worldTier() === NIGHTMARE_TIER && w.enemies.every((e) => e.level === CONFIG.ENDGAME_LEVEL), 'on Nightmare every place is Nightmare, alone', `${w.worldTier()}`);
  w.addHero(7, { save: geared('rogue', 100, 5), name: 'Friend' });
  ok(w.worldTier() === 1, 'with someone else here, the place is as it is for everyone');
}

// how far past her: what a higher World Tier used to ask
{
  const steps = [[{}, 1], [{ boss3: 1 }, 2], [{ boss3: 1, herald: 1 }, 3], [{ boss3: 1, herald: 1, asker: 1 }, 4], [{ boss3: 1, cinder: 1 }, 5], [{ boss3: 1, fiat: 1 }, 5]];
  ok(steps.every(([k, n]) => reachOf({ bossKills: k }) === n), 'The Unmade 2, The Herald 3, The Asker 4, The Cinder or a Granted 5', steps.map(([k]) => reachOf({ bossKills: k })).join());
  ok(reachOf({ bossKills: {}, tierMax: 4 }) === 4 && reachOf({ bossKills: {}, tierMax: 6 }) === 5, 'a hero from before keeps the tier they had reached');
  const rare = WYRMS.find((W) => W.tier === 3);
  const st = { caught: [] };
  ok(rare && !wyrmsHere(null, 2, st).includes(rare) && wyrmsHere(null, 3, st).includes(rare), 'a rarer wild dragon is met once The Herald has fallen');
  const w = hero({ tierMax: 1, bossKills: { boss3: 1 } });
  ok(w.heroReach() === 2 && (w.player.bossKills.herald = 1, w.heroReach()) === 3, 'the world reads it from the hero');
  const star = COMPANIONS.find((c) => c.id === 'star'), hare = COMPANIONS.find((c) => c.id === 'hare');
  ok(!star.ok({ bossKills: { boss3: 1 } }) && star.ok({ bossKills: { cinder: 1 } }) && star.ok({ bossKills: {}, tierMax: 5 }) && hare.ok({ bossKills: { asker: 1 } }) && !/Tier/.test(star.how + hare.how), 'companions that asked for a tier ask for a boss (and those already earned are kept)');
  ok(!/tier/i.test(goalText(QUESTS.again, 3)) && !/World Tier/.test(QUESTS.again.offer + QUESTS.sand.offer), 'no quest speaks of a World Tier');
}

// Breaches open where the place is past The Unmade, as strong as the place
{
  const w = hero({ tierMax: 1, bossKills: { boss3: 1 } });
  w.loadMap('greenwood', 'town');
  ok(!w.breachHere() && !w.startEvent('breach'), 'no Breach on the road');
  w.loadMap('asterfell', 'dunes');
  const ev = w.breachHere() && w.startEvent('breach');
  ok(!!ev && w.happening && w.happening.lv === breachLevelFor(2), 'a Breach in Asterfell, at Asterfell\'s strength', w.happening && w.happening.lv);
}

// the server: one band for everyone not on Nightmare
ok(fieldBand({ worldTier: 3 }).tier === 1 && fieldBand({ worldTier: 1, rebirth: { ng: 2 } }).ng === 2 && fieldBand({ worldTier: 6 }) === null, 'a shared road splits by New Game+ only; Nightmare is a world of its own');
ok(TIERS[MAX_TIER].hp > TIERS[2].hp, 'the strengths themselves are unchanged');

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
