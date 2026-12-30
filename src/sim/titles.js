// Titles (1.9.3): a few words under your name that other players see. Earned, never bought; pick one on the
// emote wheel (X). Each is worked out from what the hero has done, so nothing extra is kept but the choice.
import { on, M_TITLES } from './menderpaths.js';
import { CONFIG } from '../config.js';
import { STICKERS } from './emotes.js';
import { reachOf } from './endgame.js'; // (1.89) how far past The Unmade (it was: the World Tier reached)
import { keepStage, isKingdom } from './wishkeep.js';

const BOSSES = STICKERS.filter((s) => s.boss).map((s) => s.boss);
const nmBeaten = (p) => BOSSES.filter((b) => (p.nightmareKills || {})[b] > 0).length;
// (1.11.6) Chapter 2's Acts II and III got their stickers (so their Nightmare wins count) in 1.11.3. Dreadless keeps to
// the bosses it was earned on, so nobody loses it; these four have a title of their own.
const UNHELD = STICKERS.filter((s) => s.boss && s.late).map((s) => s.boss);
const DREAD = STICKERS.filter((s) => s.boss && !s.late).map((s) => s.boss);
const best = (p) => (p.breach && p.breach.best) || 0;

import { FEATS } from './feats.js'; // (2.64.0)
import { PRIZES, shopHas } from './shop.js';
import { TROVES, TROVE_SPECS, troveDone } from './troves.js'; // (1.74)
/** (2.5.0) Nightmare is off (CONFIG.NIGHTMARE_ON): what only it gave is listed only for those who have it. */
export const nmGone = (x) => !CONFIG.NIGHTMARE_ON && !!(x && (x.nm || x.boss));
export const stickerShown = (S, own) => own || !nmGone(S);
export const titlesShown = (p) => TITLES.filter((T) => !(nmGone(T) || T.id.startsWith('codex_') /* (2.105.0) sim/codex.js: no longer to be won */) || T.ok(p));

// (2.16.0) Bossing 2.0's grades (bossBest: the best grade on each boss, as type[:diff]) and the Echo Gauntlet's runs
const sGrades = (p) => new Set(Object.entries(p.bossBest || {}).filter(([, v]) => v && v.g === 'S').map(([k]) => k.split(':')[0])).size;
const gBest = (p) => (p.gauntlet && p.gauntlet.best && p.gauntlet.best.floors) || 0;
// (2.20.3) the bosses beaten in rooms of their own (bossBest's keys, whatever the difficulty), and the World Boss's chests
const bossesBeaten = (p) => new Set(Object.keys(p.bossBest || {}).map((k) => k.split(':')[0])).size;
const wbChests = (p) => (p.worldBoss && p.worldBoss.chests) || 0, wbFells = (p) => (p.worldBoss && p.worldBoss.fells) || 0;
const qDone = (p, id) => !!(p.quests && p.quests[id] && p.quests[id].s === 'done'); // (2.30.0)
export const TITLES = [
  // (2.30.0) the class origins (story.js `or_*`): each class's own first story, finished. A look, not power; the same for
  // every class, as the origins' pay is.
  { id: 'duskwatch', name: 'of the Dusk Watch', how: "Finish the Warrior's own story in Haven, The Dusk Watch", ok: (p) => qDone(p, 'or_w5') },
  { id: 'potfiller', name: 'Pot-Filler', how: "Finish the Archer's own story in Haven, Something for the Pot", ok: (p) => qDone(p, 'or_a5') },
  { id: 'quietfeet', name: 'Quiet Feet', how: "Finish the Rogue's own story in Haven, Quiet Feet", ok: (p) => qDone(p, 'or_r5') },
  ...(CONFIG.MENDER ? [{ id: 'duskbell', name: 'of the Dusk Bell', how: "Finish the Mender's own story in Haven, The Dusk Bell", ok: (p) => qDone(p, 'or_h5') }] : []),
  { id: 'smallwants', name: 'of Small Wants', how: "Finish the Mage's own story in Haven, Small Wants", ok: (p) => qDone(p, 'or_m5') },
  { id: 'rabbits', name: 'Counter of Rabbits', how: "Find all seven of the snow rabbits Neve didn't build", ok: (p) => ['nr1', 'nr2', 'nr3', 'nr4', 'nr5', 'nr6', 'nr7'].every((k) => (p.signs || []).includes(k)) }, // (2.42.0)
  { id: 'bosshunter', name: 'Boss Hunter', how: 'Beat 10 different bosses in rooms of their own', ok: (p) => bossesBeaten(p) >= 10 }, // (2.20.3)
  { id: 'trophyhall', name: 'Keeper of Trophies', how: 'Beat 25 different bosses in rooms of their own', ok: (p) => bossesBeaten(p) >= 25 }, // (2.20.3)
  { id: 'worldshand', name: 'A Hand in It', how: 'Take the chest of a felled World Boss', ok: (p) => wbFells(p) >= 1 }, // (2.20.3)
  { id: 'worldbreaker', name: 'Worldbreaker', how: 'Open 10 chests of your own from the World Boss', ok: (p) => wbChests(p) >= 10 }, // (2.20.3)
  { id: 'untouched', name: 'Untouched', how: 'Beat a boss in its own room with grade S (no falls, hardly a heavy blow)', ok: (p) => sGrades(p) >= 1 }, // (2.16.0)
  { id: 'flawless', name: 'Flawless', how: 'Grade S on 10 different bosses', ok: (p) => sGrades(p) >= 10 }, // (2.16.0)
  { id: 'echobreaker', name: 'Echo-Breaker', how: 'Clear all six floors of an Echo Gauntlet', ok: (p) => gBest(p) >= 6 }, // (2.16.0)
  { id: 'echodeep', name: 'Deep Echo', how: 'Clear all six floors of an Echo Gauntlet at depth 5 or deeper', ok: (p) => gBest(p) >= 6 && ((p.gauntlet && p.gauntlet.best && p.gauntlet.best.depth) || 1) >= 5 }, // (2.16.0) Echo Depth
  { id: 'bugcatcher', name: 'Bug Catcher', how: 'Report a bug that is confirmed (Send feedback)', ok: (p) => !!p.bugCatcher }, // (2.71.0) set by the server from the account (game-server/accounts.mjs)
  { id: 'playtester', name: 'Playtester', how: 'Play in the first playtest (and help shape the game)', ok: (p) => !!p.tester }, // (1.86) Ko Ko: testers keep their progress, and a title
  { id: 'wishstruck', name: 'Wishstruck', how: 'Find a Wishstruck piece (the long shot on any kill near your level)', ok: (p) => (p.struck || 0) >= 1 }, // (1.32)
  { id: 'starfavoured', name: 'Star-Favoured', how: 'Find five Wishstruck pieces', ok: (p) => (p.struck || 0) >= 5 }, // (1.32)
  { id: 'sleepless', nm: true, name: 'Sleepless', how: 'Beat any boss on Nightmare', ok: (p) => nmBeaten(p) >= 1 },
  { id: 'sealer', name: 'Tear-Sealer', how: 'Seal a level 5 Breach', ok: (p) => best(p) >= 5 },
  { id: 'chatty', name: 'Chatterbox', how: 'Use 100 emotes or stickers', ok: (p) => (p.emotesUsed || 0) >= 100 },
  { id: 'afterwish', name: 'Afterwish', how: "Beat The Cinder, or one of Caelum's Granted", ok: (p) => reachOf(p) >= 5 },
  { id: 'nightwalker', nm: true, name: 'Nightwalker', how: 'Beat 10 different bosses on Nightmare', ok: (p) => nmBeaten(p) >= 10 },
  { id: 'tearwalker', name: 'Tearwalker', how: 'Seal a level 15 Breach', ok: (p) => best(p) >= 15 },
  { id: 'hunter', nm: true, name: 'Hunter', how: 'Finish 9 weekly hunts', ok: (p) => ((p.hunts && p.hunts.total) || 0) >= 9 },
  { id: 'limitless', name: 'Limitless', how: 'Reach level 200', ok: (p) => p.level >= 100 && (p.beyond || 0) >= CONFIG.BEYOND.max },
  { id: 'rankbreaker', name: 'Rank-Breaker', how: 'Seal a level 30 Breach', ok: (p) => best(p) >= 30 },
  { id: 'dreadless', nm: true, name: 'Dreadless', how: 'Beat every boss of Chapter 1, and Lacuna\'s before the Pale Keep, on Nightmare', ok: (p) => DREAD.every((b) => (p.nightmareKills || {})[b] > 0) },
  { id: 'unheld', nm: true, name: 'Unheld', how: 'Beat the Seneschal, the Regent of Ash, the Clockless and Maelis, Thread-Bearer on Nightmare', ok: (p) => UNHELD.every((b) => (p.nightmareKills || {})[b] > 0) }, // (1.11.6)
  { id: 'lamplighter', name: 'Lamplighter', how: 'The Frostlight Festival stall (winter)', ok: (p) => !!(p.festival && p.festival.owned.includes('title')) },
  { id: 'bane', name: "The Unbound's Bane", how: 'Seal a level 50 Breach', ok: (p) => best(p) >= 50 },
  { id: 'steward', name: 'Steward', how: 'Grow the Wishkeep to the Wishkeep Entire', ok: (p) => !!p.keep && keepStage(p.keep) >= 5 }, // (1.9.36)
  { id: 'sovereign', name: 'Sovereign', how: 'Raise the Wishkeep to a kingdom', ok: (p) => isKingdom(p.keep) }, // (1.9.36)
];
// (2.64.0) the Feat of the Month (sim/feats.js): one for each feat, and the same with a star for its Gold
for (const [id, F] of Object.entries(FEATS)) {
  TITLES.push({ id: 'feat_' + id, name: F.name, how: `Bronze or better in the Feat of the Month, when it is ${F.name}`, ok: (p) => ((p.feat && p.feat.won && p.feat.won[id]) || 0) >= 1 });
  TITLES.push({ id: 'feat_' + id + '_gold', name: `${F.name} ★`, how: `Gold in the Feat of the Month, when it is ${F.name}`, ok: (p) => ((p.feat && p.feat.won && p.feat.won[id]) || 0) >= 3 });
}
// (1.74) one for finishing each subclass's collection (sim/troves.js): all eight found
for (const spec of TROVE_SPECS) TITLES.push({ id: 'trove_' + spec, name: TROVES[spec].title, how: `Find all eight in ${TROVES[spec].name} (the ${spec[0].toUpperCase() + spec.slice(1)}'s collection)`, ok: (p) => troveDone(p, spec) });
// (1.77) the Chain Codex (sim/codex.js): one for all four of a subclass's entries, and one for every entry
import { CODEX_ENTRIES, CODEX_ALL, codexFound, codexTotal } from './codex.js';
const SCRIBE = { berserker: 'Bloodscribe', bulwark: 'Dawnscribe', samurai: 'Bladescribe', sharpshooter: 'Wyrmscribe', windrunner: 'Windscribe', grovekeeper: 'Leafscribe', assassin: 'Shadescribe', shadowdancer: 'Starscribe', corsair: 'Powderscribe', pyromancer: 'Flamescribe', frostbinder: 'Rimescribe', leymage: 'Leyscribe', ...on(M_TITLES) };
for (const spec of Object.keys(CODEX_ENTRIES)) TITLES.push({ id: 'codex_' + spec, name: SCRIBE[spec] || 'Scribe', how: `Find all four of the ${spec[0].toUpperCase() + spec.slice(1)}'s hidden combos`, ok: (p) => codexFound(p, spec) >= CODEX_ENTRIES[spec].length });
TITLES.push({ id: 'codex_all', name: 'Keeper of the Codex', how: `Find every subclass's hidden combos (${CODEX_ALL})`, ok: (p) => codexTotal(p) >= CODEX_ALL });
// (1.46) the Wishing Shop's titles (sim/shop.js)
for (const z of PRIZES) if (z.kind === 'title') TITLES.push({ id: 'shop_' + z.ref, name: z.title, how: 'The Wishing Shop (the pause menu)', ok: (p) => shopHas(p, z.id) });
// (1.93) the level milestones' titles (sim/milestones.js), and one for each region's finished log (sim/regionlog.js)
import { MILESTONES } from './milestones.js';
import { REGION_PRIZE, ALL_REGIONS_PRIZE, ALL_FAR_PRIZE } from './regionlog.js';
import { REGIONS } from './regions.js';
const MILESTONE_TITLE = { roadworn: 'Roadworn', fartravelled: 'Far-Travelled', hundredfold: 'Hundredfold', twohundredfold: 'Twice Hundredfold' }; // (2.17.0) level 200's
for (const M of MILESTONES) if (M.title) TITLES.push({ id: M.title, name: MILESTONE_TITLE[M.title], how: `Reach level ${M.level}: the ${M.job}`, ok: (p) => (p.milestones || []).includes(M.level) });
for (const rid in REGION_PRIZE) TITLES.push({ id: REGION_PRIZE[rid].title, name: REGION_PRIZE[rid].name, how: `Finish the region log of ${REGIONS[rid].name} (on the region's map)`, ok: (p) => (p.regionsDone || []).includes(rid) });
TITLES.push({ id: 'emberborn', name: 'Emberborn', how: 'Reach the end of the Ember Road: a Burning hero at level 150', ok: (p) => !!(p.ember && p.ember.got.includes(150)) }); // (2.38.0)
TITLES.push({ id: ALL_REGIONS_PRIZE.title, name: ALL_REGIONS_PRIZE.name, how: 'Finish the region log of all seven regions of the mountain road', ok: (p) => (p.regionsDone || []).includes('votum') });
TITLES.push({ id: ALL_FAR_PRIZE.title, name: ALL_FAR_PRIZE.name, how: 'Finish the region log of all eight of the Far Lands', ok: (p) => (p.regionsDone || []).includes('farlands') }); // (level 200)
// (1.97) every elder beaten (sim/fieldboss.js)
import { ELDER_IDS, ELDER_TITLE, eldersBeaten } from './fieldboss.js';
TITLES.push({ id: ELDER_TITLE.id, name: ELDER_TITLE.name, how: `Beat the elder of every danger map (${ELDER_IDS.length})`, ok: (p) => eldersBeaten(p) >= ELDER_IDS.length });
export const TITLE_BY_ID = Object.fromEntries(TITLES.map((t) => [t.id, t]));
export const hasTitle = (p, id) => !!TITLE_BY_ID[id] && TITLE_BY_ID[id].ok(p);
/** The name of the title this hero wears, or '' (one they no longer hold shows nothing). */
export const titleOf = (p) => (p && p.title && !p.plain && hasTitle(p, p.title) ? TITLE_BY_ID[p.title].name : ''); // (1.10) none while looking plain
