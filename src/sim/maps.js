// Exploration maps. The world is a chain of separate maps joined by portals,
// each with its own enemies, ten levels tougher than the one before:
//
//   Haven > Greenwood Trail (1) > Spitter Fen (10) > Ashen Ridge (20) > Warden's Keep (30)
//         > Frostfall Pass (40) > Sunscar Dunes (50) > Gloomcap Hollow (60)
//         > Stormspire Cliffs (70) > Obsidian Maw (80) > Starfall Sanctum (90, boss at 100)
//
// Haven's Waygate takes you straight to any map you have already reached.
//
// A map is described by a few numbers in MAPS; buildMap() turns that into the
// actual layout: where the portals, enemy spawn points, trees, rocks and
// houses are. The layout is generated from the map's name, so it is the same
// every time and the same for every player.
//
// Everything solid is in `obstacles`. The simulation stops heroes and enemies
// walking through them, and the renderer draws them, from this one list.
import { WAYS, waysOf } from './ways.js'; // (2.77.4)
import { onS, M_PLACE, M_MAP } from './menderstory.js';
import { CONFIG } from '../config.js'; // (2.5.0) Nightmare's Board
import { NPCS, SIGNS } from './story.js';
import { KINGDOM, SETTLERS, SETTLER_SPOTS, GROWTH, WORKS, WORK_IDS, STATUE } from './wishkeep.js';
import { makeRng } from './rng.js';
import { townPropSpots } from './townprops.js'; // (1.9.24)
import { fitHouses } from './housefoot.js'; // (1.85)
import { dAtan2, dCos, dHypot, dSin } from './dmath.js';
import { bankBrush } from './fishing.js'; // (2.68.0)
import { farMaps } from './farlands.js'; // (level 200) the Far Lands

// roster:  enemy types and how common each is on this map
// spawns:  how many enemies live here (each returns a while after it is killed)
// level:   enemy level at the entrance; it rises by up to levelSpan as you cross the map
// portals: where you can go from here; `angle` places the portal on the map's edge
// (1.7) Chapter 2's foes, on top of World Tier V: Lacuna opens after Caelum, for heroes in Eternal gear. Tuned so
// a hero in Eternal level 10 in every slot brings a boss down in one to two minutes, pushed into potion range
// (the Quiet at Depth X takes two to four), and farms its roads at a steady pace.
export const LACUNA_POWER = { hp: 6, dmg: 0.13 }; // (level 200) it was 440 and 5.6, sized for Eternal gear that hit a hundred times harder and had twenty-five times the health
export const MAPS = {
  town: {
    name: 'Haven', theme: 'town', safe: true, radius: 24, level: 0, levelSpan: 0,
    roster: {}, spawns: 0, trees: 16, rocks: 0, houses: 6,
    // (0.99.8) and, once your keep is open, a beacon home to it and one to the Verge (between the houses)
    portals: [{ to: 'greenwood', angle: 0 }, { to: 'wishkeep', angle: 2.09 }, { to: 'verge', angle: 4.19 }],
  },
  greenwood: {
    name: 'Greenwood Trail', theme: 'forest', radius: 46, level: 1, levelSpan: 8,
    roster: { grunt: 5, spitter: 1 }, spawns: 16, trees: 75, rocks: 10,
    portals: [{ to: 'town', angle: 2.88 }, { to: 'fen', angle: -0.17 }],
  },
  fen: {
    name: 'Spitter Fen', theme: 'swamp', radius: 46, level: 10, levelSpan: 9,
    roster: { spitter: 4, stalker: 2, grunt: 2 }, spawns: 18, trees: 42, rocks: 16,
    portals: [{ to: 'greenwood', angle: 2.98 }, { to: 'ridge', angle: -0.64 }],
  },
  ridge: {
    name: 'Ashen Ridge', theme: 'ash', radius: 48, level: 20, levelSpan: 9,
    roster: { imp: 4, grunt: 2, brute: 2, stalker: 2 }, spawns: 18, trees: 20, rocks: 48,
    portals: [{ to: 'fen', angle: -2.51 }, { to: 'keep', angle: -0.21 }],
  },
  keep: {
    name: "Warden's Keep", theme: 'keep', radius: 44, level: 30, levelSpan: 9,
    roster: { knight: 4, brute: 2, stalker: 2, spitter: 2 }, spawns: 15, trees: 6, rocks: 34,
    boss: 'boss', // The Warden waits in the middle and returns a minute after it falls
    portals: [{ to: 'ridge', angle: 2.93 }, { to: 'frost', angle: 0.43 }],
  },
  frost: {
    name: 'Frostfall Pass', theme: 'frost', radius: 48, level: 40, levelSpan: 9,
    roster: { wolf: 5, shaman: 3, brute: 1 }, spawns: 18, trees: 55, rocks: 22,
    portals: [{ to: 'keep', angle: 3.07 }, { to: 'dunes', angle: 0.24 }],
  },
  dunes: {
    name: 'Sunscar Dunes', theme: 'desert', radius: 52, level: 50, levelSpan: 9,
    roster: { scarab: 4, golem: 2, imp: 3 }, spawns: 18, trees: 16, rocks: 30,
    portals: [{ to: 'frost', angle: 2.85 }, { to: 'hollow', angle: 0.17 }, { to: 'asterfell', angle: -0.44 }],
  },
  hollow: {
    name: 'Gloomcap Hollow', theme: 'fungal', radius: 46, level: 60, levelSpan: 9,
    roster: { sporecap: 4, wolf: 2, shaman: 2, golem: 1 }, spawns: 17, trees: 60, rocks: 14,
    boss: 'boss2',
    portals: [{ to: 'dunes', angle: 3.04 }, { to: 'spire', angle: 0.19 }],
  },
  spire: {
    name: 'Stormspire Cliffs', theme: 'storm', radius: 50, level: 70, levelSpan: 9,
    roster: { wraith: 4, knight: 3, wolf: 2 }, spawns: 18, trees: 24, rocks: 44,
    portals: [{ to: 'hollow', angle: 2.69 }, { to: 'maw', angle: -1.32 }, { to: 'wilds', angle: -0.46 }],
  },
  maw: {
    name: 'Obsidian Maw', theme: 'volcano', radius: 50, level: 80, levelSpan: 9,
    roster: { imp: 4, golem: 3, knight: 2, wraith: 2 }, spawns: 19, trees: 26, rocks: 46,
    portals: [{ to: 'spire', angle: 2.42 }, { to: 'sanctum', angle: -0.26 }],
  },
  sanctum: {
    name: 'Starfall Sanctum', theme: 'astral', radius: 48, level: 90, levelSpan: 9,
    roster: { wraith: 3, knight: 3, shaman: 3, golem: 2 }, spawns: 18, trees: 34, rocks: 28,
    boss: 'boss3', // The Unmade: the level 100 fight
    portals: [{ to: 'maw', angle: 2.88 }, { to: 'starwell', angle: 0 }],
  },
  // The Wilds (0.33): one big open map for world tier II and up (so always level 100), with a bit of
  // every late region in it, more events, thieves, Storied enemies and merchants. Only by the Waygate.
  wilds: {
    name: 'The Shattered Wilds', theme: 'volcano', radius: 92, level: 90, levelSpan: 9, wilds: true, fromTier: 2, tier: 4,
    blurb: 'Huge and restless: world events, Wishthieves, Storied enemies and the merchant turn up far more often',
    roster: { wraith: 3, knight: 3, golem: 2, shaman: 2, wolf: 2, scarab: 2, sporecap: 2, imp: 2 }, spawns: 56, trees: 110, rocks: 80,
    portals: [{ to: 'town', angle: 0 }, { to: 'spire', angle: 2.68 }],
  },
  // Act II (0.39): the Queen's city under the Dunes, held up by star-glass. By the Waygate only,
  // once Wren has told you about it (quest 'w') and from world tier II (so level 100).
  asterfell: {
    name: 'Asterfell', theme: 'glass', radius: 62, level: 90, levelSpan: 9, fromTier: 2, tier: 2, unlock: 'w',
    blurb: "The Queen's city under the Dunes, still celebrating your naming day",
    roster: { glassbound: 4, courtguard: 3, wishling: 2, knight: 2, wraith: 1 }, spawns: 32, trees: 40, rocks: 30, houses: 22,
    boss: 'herald', // in the Frozen Court, the middle of the city (0.40)
    portals: [{ to: 'town', angle: 0 }, { to: 'dunes', angle: 2.7 }],
  },
  // The Starwell (0.40): the round chamber where the star came down. Only the Asker is here.
  starwell: {
    name: 'The Starwell', theme: 'glass', radius: 30, level: 90, levelSpan: 9, fromTier: 2, tier: 3, unlock: 'court', song: 'starwell', bossOnly: true,
    blurb: 'Where the star came down. It will ask you what you want',
    roster: {}, spawns: 0, trees: 14, rocks: 10, boss: 'asker',
    portals: [{ to: 'town', angle: 0 }, { to: 'sanctum', angle: 3.14 }],
  },
  // The Deep (0.54, Act III): each Primordial's own domain, at the bottom of its Depth (sim/endgame.js DEEP).
  // Reached by the Waygate once that Depth is open; always at its own Depth, whatever is chosen in Haven.
  deep6: {
    name: 'The Ashen Deep', theme: 'deepash', radius: 44, level: 100, levelSpan: 0, deep: 6, song: 'starwell',
    blurb: 'Embers that never cool, and ash falling upward. The Cinder is waiting',
    roster: { ashwalker: 4, grunt: 3, brute: 2, imp: 3 }, spawns: 22, trees: 18, rocks: 30, boss: 'cinder',
    portals: [{ to: 'town', angle: 0 }],
  },
  deep7: {
    name: 'The Drowned Court', theme: 'drowned', radius: 46, level: 100, levelSpan: 0, deep: 7, song: 'starwell',
    blurb: 'The first Asterfell, under the second, forgotten on purpose',
    roster: { unnamed: 5, glassbound: 3, courtguard: 2, wraith: 2 }, spawns: 24, trees: 16, rocks: 26, houses: 10, boss: 'undertow',
    portals: [{ to: 'town', angle: 0 }],
  },
  deep8: {
    name: 'The Undergrowth', theme: 'rootdeep', radius: 46, level: 100, levelSpan: 0, deep: 8, song: 'starwell',
    blurb: 'Roots older than the mountain. Everything here is still growing',
    roster: { rootbound: 4, sporecap: 3, shaman: 2, golem: 2 }, spawns: 24, trees: 40, rocks: 20, boss: 'rootmother',
    portals: [{ to: 'town', angle: 0 }],
  },
  deep9: {
    name: 'The Glass Choir', theme: 'choir', radius: 44, level: 100, levelSpan: 0, deep: 9, song: 'starwell',
    blurb: 'Every voice the mountain lost, still singing. Yours among them',
    roster: { echo: 4, wishling: 3, stalker: 2, spitter: 2 }, spawns: 22, trees: 24, rocks: 24, boss: 'choir',
    portals: [{ to: 'town', angle: 0 }],
  },
  // Caelum (0.64, sim/endgame.js CAELUM): where the Granted live, above the Starwell. Laid out as roads
  // (layout 'road'): a way from the entrance to the keeper at the far end, camps with a captain off to
  // either side, side paths to shrines (a stone to read and a chest), rough ground everywhere else.
  skyroad: {
    name: 'The Sky Road', theme: 'caelum', radius: 62, level: 100, levelSpan: 0, layout: 'road', caelum: true, camps: 4, patrols: 6,
    blurb: 'White stone over nothing, and a door at the end of it',
    roster: { answered: 3, cantor: 2, wishmote: 2, veiled: 1 }, spawns: 0, trees: 50, rocks: 120, boss: 'ianitor',
    portals: [{ to: 'town', angle: Math.PI }, { to: 'answers', angle: 0 }],
  },
  answers: {
    name: 'The Court of Answers', theme: 'caelum', radius: 64, level: 100, levelSpan: 0, layout: 'road', caelum: true, camps: 4, patrols: 7,
    blurb: 'Every question asked on the mountain, answered, and filed',
    roster: { answered: 3, cantor: 3, thurifer: 2, colossus: 1 }, spawns: 0, trees: 60, rocks: 110, boss: 'arbiter',
    portals: [{ to: 'skyroad', angle: Math.PI }, { to: 'wants', angle: 0 }],
  },
  wants: {
    name: 'The Hall of Wants', theme: 'caelum', radius: 66, level: 100, levelSpan: 0, layout: 'road', caelum: true, camps: 5, patrols: 7,
    blurb: 'Everything anyone ever wished for, heaped up and still wanted',
    roster: { veiled: 3, thurifer: 2, wishmote: 3, colossus: 1, answered: 1 }, spawns: 0, trees: 50, rocks: 130, boss: 'desiderium',
    portals: [{ to: 'answers', angle: Math.PI }, { to: 'zenith', angle: 0 }],
  },
  zenith: {
    name: 'The Zenith', theme: 'caelum', radius: 68, level: 100, levelSpan: 0, layout: 'road', caelum: true, camps: 5, patrols: 8,
    blurb: 'The top of the sky. Something there has never once said no',
    roster: { answered: 2, cantor: 2, thurifer: 1, colossus: 2, veiled: 2 }, spawns: 0, trees: 40, rocks: 140, boss: 'fiat',
    portals: [{ to: 'wants', angle: Math.PI }],
  },
  // The Wishkeep (0.80, sim/wishkeep.js): the account's sanctuary. Haven's look, its own layout (buildMap):
  // the Hearth and Altar in the middle, the wishes board, four halls, the settlers, a Waygate home.
  // By the Waygate only, once any class has beaten the Quiet; always a copy of your own.
  wishkeep: {
    name: 'The Wishkeep', theme: 'town', safe: true, wishkeep: true, radius: 64, level: 100, levelSpan: 0, // (1.71) wider, with a lake; (1.71.4) wider again
    blurb: 'The people the Unmade took from, and the fire they keep for you',
    roster: {}, spawns: 0, trees: 100, rocks: 22, houses: 0, // (1.71) as thick a wood on the wider land
    portals: [{ to: 'town', angle: Math.PI }, { to: 'verge', angle: -0.8 }], // (1.0) and out to the Verge, north-east (clear of the Unmade's ways in)
  },
  // (1.0) The Verge: out past the Wishkeep, where the ways part. A way down to the Deep and a way up to
  // Caelum (stand on one: the list of where it goes), and a crack in the air that nobody can explain yet.
  verge: {
    name: 'The Verge', theme: 'forest', safe: true, verge: true, radius: 30, level: 100, levelSpan: 0,
    blurb: "Where the keep's road ends: a way down, a way up, and a crack in the air",
    roster: {}, spawns: 0, trees: 34, rocks: 14, houses: 0,
    portals: [{ to: 'wishkeep', angle: Math.PI / 2 }, { to: 'town', angle: Math.PI }], // (0.99.8) and a beacon down to Haven
    // (1.7) the crack itself (an object, not a portal) takes you through to the Tear Glade (world.js 'crack')
  },
  // Chapter 2 (1.7, docs/design/chapter-2-topdown.md): Lacuna, through the crack on the Verge, once all four
  // Granted have fallen. Its own row on the Waygate; at least World Tier IV everywhere (minTier).
  glade: {
    name: 'The Tear Glade', theme: 'forest', radius: 46, level: 100, levelSpan: 0, lacuna: true, minTier: 5, power: LACUNA_POWER,
    blurb: 'Where you woke, beside a tear in the air that never quite closes',
    roster: { ashwolf: 5, wolf: 2, thornhog: 1 }, spawns: 18, trees: 80, rocks: 12,
    // (1.9.21) no portal back to the Verge: the tear itself is the way back (a flashback; world.js 'tearBack')
    portals: [{ to: 'sunmere', angle: 0 }, { to: 'tear', angle: 2.6 }, { to: 'palekeep', angle: -Math.PI / 2 }],
  },
  sunmere: {
    name: 'Sunmere', theme: 'town', safe: true, lacuna: true, radius: 28, level: 100, levelSpan: 0,
    blurb: 'A sunny market town, the Adventurers\' Guild, and the Iron Hounds\' house',
    roster: {}, spawns: 0, trees: 18, rocks: 0, houses: 11, outer: 14, outerR: 22.5,
    portals: [{ to: 'glade', angle: Math.PI }, { to: 'brightwater', angle: Math.PI / 2 }, { to: 'cairnfold', angle: 0 }, { to: 'watchtower', angle: -Math.PI / 2 }],
  },
  brightwater: {
    name: 'The Brightwater Road', theme: 'meadow', hills: 0.8, radius: 50, level: 100, levelSpan: 0, lacuna: true, minTier: 5, power: LACUNA_POWER,
    blurb: 'Meadows and a quick river; thornhogs in the hedges, and wolves that should not be this far south',
    roster: { thornhog: 4, ashwolf: 3, wolf: 2 }, spawns: 22, trees: 46, rocks: 16,
    portals: [{ to: 'sunmere', angle: -Math.PI / 2 }, { to: 'archive', angle: Math.PI / 2 }],
  },
  cairnfold: {
    name: 'Cairnfold Hills', theme: 'forest', hills: 1.5, radius: 50, level: 100, levelSpan: 0, lacuna: true, minTier: 5, power: LACUNA_POWER,
    blurb: 'Stone hills and old cairns. One of them has started walking',
    roster: { cairn: 3, ashwolf: 3, thornhog: 2 }, spawns: 20, trees: 16, rocks: 60, boss: 'cairnlord',
    portals: [{ to: 'sunmere', angle: Math.PI }, { to: 'ashden', angle: 0 }],
  },
  watchtower: {
    name: 'The North Watchtower', theme: 'storm', radius: 50, level: 100, levelSpan: 0, lacuna: true, minTier: 5, power: LACUNA_POWER,
    blurb: 'An old tower on the north ridge at dusk, and a circle of ash-wards',
    roster: { thrall: 4, acolyte: 3, ashwolf: 2 }, spawns: 22, trees: 20, rocks: 40, boss: 'circlekeeper',
    portals: [{ to: 'sunmere', angle: Math.PI / 2 }, { to: 'ashcourt', angle: -0.6 }, { to: 'brokencircle', angle: -2.5 }],
  },
  tear: {
    name: 'The Tear', theme: 'forest', radius: 30, level: 100, levelSpan: 0, lacuna: true, minTier: 5, power: LACUNA_POWER, bossOnly: true, unlock: 'l_telling',
    blurb: 'A tear in the air at the edge of the woods. Come close and it shows you something', // (1.13.8) it named who falls there before the story does
    roster: {}, spawns: 0, trees: 40, rocks: 8, boss: 'vesper',
    portals: [{ to: 'glade', angle: 0 }],
  },
  // (1.8) Beyond: Thessaly's unwritten contracts, by the Waygate once your Beyond level is high enough (`beyond`)
  ashden: {
    name: 'The Ash Den', theme: 'storm', radius: 32, level: 150, levelSpan: 0, lacuna: true, minTier: 5, power: LACUNA_POWER, bossOnly: true, beyond: 50,
    blurb: 'A burnt hollow in the east woods, where every grey wolf was whelped',
    roster: {}, spawns: 0, trees: 30, rocks: 20, boss: 'ashmother',
    portals: [{ to: 'sunmere', angle: 0 }, { to: 'cairnfold', angle: Math.PI }],
  },
  ashcourt: {
    name: 'The Ash Court', theme: 'storm', radius: 32, level: 175, levelSpan: 0, lacuna: true, minTier: 5, power: LACUNA_POWER, bossOnly: true, beyond: 75,
    blurb: 'The Unbound\'s camp in the north ridge, and the one who taught Vesper',
    roster: {}, spawns: 0, trees: 8, rocks: 40, boss: 'ondra',
    portals: [{ to: 'sunmere', angle: 0 }, { to: 'watchtower', angle: Math.PI }],
  },
  brokencircle: {
    name: 'The Broken Circle', theme: 'storm', radius: 34, level: 200, levelSpan: 0, lacuna: true, minTier: 5, power: LACUNA_POWER, bossOnly: true, beyond: 100,
    blurb: 'Behind the watchtower\'s wards, where something vast is still looking',
    roster: {}, spawns: 0, trees: 0, rocks: 30, boss: 'lookback',
    portals: [{ to: 'sunmere', angle: 0 }, { to: 'watchtower', angle: Math.PI }],
  },
  // (1.10) Chapter 2, Act II (docs/design/chapter-2-act-ii.md): the Pale Keep, the Drowned Archive, the Unspun Throne.
  // `act2`: its foes drop Skeins and Threads (world.js loomDrops)
  palekeep: {
    name: 'The Pale Keep', theme: 'pale', radius: 46, level: 100, levelSpan: 0, lacuna: true, act2: true, minTier: 5, power: LACUNA_POWER, unlock: 'l2_dusk',
    blurb: 'A keep of white stone that comes through at dusk, where the birds won\'t sing. The court is still here, coming apart',
    roster: { unwoven: 5, courtier: 2, spindle: 1 }, spawns: 22, trees: 30, rocks: 34, boss: 'seneschal',
    portals: [{ to: 'glade', angle: 0 }, { to: 'throne', angle: Math.PI }],
  },
  archive: {
    name: 'The Drowned Archive', theme: 'drowned', radius: 44, level: 100, levelSpan: 0, lacuna: true, act2: true, minTier: 5, power: LACUNA_POWER, unlock: 'l2_loom',
    blurb: 'The Crown\'s old archive, under Brightwater\'s lake since the flood. Someone has been reading here',
    roster: { inkwraith: 3, clerk: 3, spindle: 1 }, spawns: 22, trees: 10, rocks: 40,
    portals: [{ to: 'brightwater', angle: 0 }],
  },
  throne: {
    name: 'The Unspun Throne', theme: 'pale', radius: 32, level: 100, levelSpan: 0, lacuna: true, act2: true, minTier: 5, power: LACUNA_POWER, bossOnly: true, unlock: 'l2_follow',
    blurb: 'The Pale Keep\'s throne room, where the Regent of Ash waits for the door',
    roster: {}, spawns: 0, trees: 12, rocks: 18, boss: 'regent',
    portals: [{ to: 'palekeep', angle: 0 }, { to: 'seam', angle: Math.PI }], // (1.11) the door behind the throne
  },
  // (1.11) Chapter 2, Act III (docs/design/chapter-2-act-iii.md): the Seam, between Lacuna and Votum, and its last moment.
  seam: {
    name: 'The Seam', theme: 'seam', radius: 46, level: 100, levelSpan: 0, lacuna: true, act2: true, minTier: 5, power: LACUNA_POWER, unlock: 'l3_door',
    blurb: 'The wound between Lacuna and Votum, where Votum\'s last day is held still. The fire is caught mid-flicker',
    roster: { stilled: 5, hourglass: 1, spindle: 1 }, spawns: 22, trees: 26, rocks: 36, boss: 'clockless',
    portals: [{ to: 'throne', angle: 0 }, { to: 'lastmoment', angle: Math.PI }, { to: 'loosening', angle: Math.PI / 2 }], // (Act IV) the Loosening
  },
  lastmoment: {
    name: 'The Last Moment', theme: 'seam', radius: 32, level: 100, levelSpan: 0, lacuna: true, act2: true, minTier: 5, power: LACUNA_POWER, bossOnly: true, unlock: 'l3_knights',
    blurb: 'The last held moment of all. Someone in white and gold is standing very still at the far end of it',
    roster: {}, spawns: 0, trees: 10, rocks: 16, boss: 'threadbearer',
    portals: [{ to: 'seam', angle: 0 }, { to: 'holding', angle: Math.PI }], // (Act IV) on, past her
  },
  // (Act IV, act-iv branch) the Seam, loosening: the held moment has begun to move
  loosening: {
    name: 'The Loosening', theme: 'seam', radius: 46, level: 100, levelSpan: 0, lacuna: true, act2: true, minTier: 5, power: LACUNA_POWER, unlock: 'l3_maelis',
    blurb: 'The Seam, starting to move. The ash is falling now, and things are coming through from behind her',
    roster: { remembered: 4, uncalled: 2, stilled: 2 }, spawns: 22, trees: 24, rocks: 36, boss: 'orison',
    portals: [{ to: 'seam', angle: 0 }],
  },
  // (Act IV) behind the Last Moment: where she holds the wall
  holding: {
    name: 'Where She Holds', theme: 'seam', radius: 34, level: 100, levelSpan: 0, lacuna: true, act2: true, minTier: 5, power: LACUNA_POWER, bossOnly: true, unlock: 'l4_maelis',
    blurb: 'The far side of the last moment. A woman in white and gold, holding a wall made of herself, and something on the other side, pushing',
    roster: {}, spawns: 0, trees: 8, rocks: 18, boss: 'weight',
    portals: [{ to: 'lastmoment', angle: 0 }],
  },
  deep10: {
    name: 'The Quiet', theme: 'quiet', radius: 42, level: 100, levelSpan: 0, deep: 10, song: 'starwell',
    blurb: 'Nothing, and room for it',
    roster: { hush: 5, ashwalker: 1, unnamed: 1, rootbound: 1, echo: 1 }, spawns: 20, trees: 6, rocks: 14, boss: 'stillness',
    portals: [{ to: 'town', angle: 0 }],
  },
  // (1.74.27) Ko Ko: "please make a dedicated tutorial map rather than doing it in haven where players might walk away".
  // Bram's yard, behind Haven: his cottage and forge, his practice golem, a fence all round and one gate out to Haven.
  // The opening's lessons happen here (sim/opening.js); the gate stays shut until they are done. Last in the list (the
  // road's order is read from it), and `safe` like a town so no list of places to go offers it.
  yard: {
    name: "Bram's Yard", theme: 'town', safe: true, tutorial: true, radius: 17, level: 1, levelSpan: 0,
    blurb: 'Where you grew up, behind the forge',
    roster: {}, spawns: 0, trees: 10, rocks: 2, houses: 2,
    portals: [{ to: 'town', angle: 0 }],
  },
  // (2.32.0) Each class's own first place. Ko Ko, 24 December 2026: the class stories should start somewhere of their
  // own, with someone who can credibly be there ("if a blacksmith is teaching you combat, he should not say that u are
  // better than he was (he's not even a fighter)"). Four yards on Haven's edge, built as Bram's is (a fence all round,
  // one gate into Haven, quiet until the opening makes its own copy), each with its own person (OPENING_PLACES):
  // the watch's gate, Hobb's net yard, Sister Odile's physic garden, the yard behind the Roll House. Bram's Yard stays
  // for a hero already standing in it. Last in the list, as the yard is (the road's order is read from it).
  dusk_gate: {
    name: 'The Dusk Gate', theme: 'town', safe: true, tutorial: true, radius: 17, level: 1, levelSpan: 0,
    blurb: "Haven's gate onto the Greenwood road, where the watch stands",
    roster: {}, spawns: 0, trees: 4, rocks: 5, houses: 2,
    portals: [{ to: 'town', angle: 0 }],
  },
  net_yard: {
    name: 'The River Yard', theme: 'town', safe: true, tutorial: true, radius: 17, level: 1, levelSpan: 0,
    blurb: 'An old practice yard above the river. Hobb dries his nets here when nobody is shooting',
    roster: {}, spawns: 0, trees: 12, rocks: 3, houses: 2,
    portals: [{ to: 'town', angle: 0 }],
  },
  physic_garden: {
    name: 'The Physic Garden', theme: 'town', safe: true, tutorial: true, radius: 17, level: 1, levelSpan: 0,
    blurb: "Sister Odile's herb beds. She lets the far end to a neighbour who keeps to himself",
    roster: {}, spawns: 0, trees: 16, rocks: 1, houses: 2,
    portals: [{ to: 'town', angle: 0 }],
  },
  roll_yard: {
    name: 'The Roll House Yard', theme: 'town', safe: true, tutorial: true, radius: 17, level: 1, levelSpan: 0,
    blurb: 'Behind the Roll House, where Ines keeps what must not be near paper',
    roster: {}, spawns: 0, trees: 7, rocks: 2, houses: 2,
    portals: [{ to: 'town', angle: 0 }],
  },
  ...onS(M_MAP), // the Mender's (sim/menderstory.js)
};
/**
 * (1.88) The world as a web. Ko Ko, 12 December 2026: "we should make a map system, rather than our super linear world so
 * that the mmo feel can work ... more difficult maps that players can stumble into and see other players, just like
 * maple", and "each map in a region won't be exactly the same but they will have a common theme".
 *
 * Each region (sim/regions.js) keeps its road maps and gains:
 *   - a side map (`side`): the region's own land, another way through it or a corner of it, at the road's levels;
 *   - a danger map (`danger`): the same land gone wrong, well above the region's levels. Anyone can walk in. The
 *     heroes strong enough for it hunt there, so a newcomer who wanders in sees them (and is warned at the portal).
 * `look` draws a map as another land than its theme's (its music and its region stay the theme's). The danger maps
 * borrow the Deep's lands: where a danger map is, something from below has started to come up.
 * Added after the road so the road's order (ROAD_MAPS, read from this list) is what it was.
 */
const WEB = {
  // The Greenwood (1 to 19)
  thistledown: {
    name: 'Thistledown Meadow', theme: 'forest', look: 'meadow', side: true, hills: 0.6, radius: 44, level: 5, levelSpan: 8,
    blurb: 'Open grass between the trail and the fen. The Husks here walk in from both',
    roster: { grunt: 3, stalker: 2, spitter: 2 }, spawns: 16, trees: 24, rocks: 8,
    portals: [{ to: 'greenwood', angle: -2.48 }, { to: 'fen', angle: -0.84 }],
  },
  oldgrowth: {
    name: 'The Old Growth', theme: 'forest', danger: true, radius: 48, level: 32, levelSpan: 6,
    blurb: 'The oldest trees in the Greenwood. Nothing that went in to cut them came back out',
    roster: { brute: 3, stalker: 3, wolf: 2 }, spawns: 17, trees: 120, rocks: 14,
    portals: [{ to: 'greenwood', angle: 1.49 }],
  },
  // The Ashen Marches (20 to 39)
  cinderhollow: {
    name: 'Cinder Hollow', theme: 'ash', side: true, hills: 1.0, radius: 44, level: 24, levelSpan: 9,
    blurb: 'A burnt valley under the Ridge, and the back way up to the Keep',
    roster: { imp: 4, brute: 2, knight: 1 }, spawns: 16, trees: 10, rocks: 60,
    portals: [{ to: 'ridge', angle: -2.68 }, { to: 'keep', angle: -0.79 }],
  },
  smoulder: {
    name: 'The Smoulder', theme: 'ash', look: 'deepash', danger: true, radius: 46, level: 52, levelSpan: 6,
    blurb: 'Behind the Keep the ground never went out. The Warden was posted to keep people from it',
    roster: { imp: 4, golem: 3, knight: 2 }, spawns: 17, trees: 12, rocks: 40,
    portals: [{ to: 'keep', angle: 2.64 }],
  },
  // Frostfall (40 to 49)
  tarn: {
    name: 'Stillwater Tarn', theme: 'frost', side: true, hills: 0.5, radius: 44, level: 43, levelSpan: 6,
    blurb: 'A frozen lake off the Pass. The wolves come down to it',
    roster: { wolf: 3, shaman: 2, knight: 2 }, spawns: 16, trees: 30, rocks: 30,
    portals: [{ to: 'frost', angle: -0.67 }],
  },
  longnight: {
    name: 'The Long Night', theme: 'frost', look: 'quiet', danger: true, radius: 46, level: 62, levelSpan: 6,
    blurb: 'Past the last cairn the sun does not come up. Something there likes it that way',
    roster: { wolf: 4, wraith: 3, shaman: 2 }, spawns: 17, trees: 10, rocks: 24,
    portals: [{ to: 'frost', angle: 2.45 }],
  },
  // Sunscar (50 to 59)
  glassflats: {
    name: 'The Glass Flats', theme: 'desert', side: true, radius: 48, level: 53, levelSpan: 6,
    blurb: 'Where the sand melted and set. The scarabs nest under it',
    roster: { scarab: 4, imp: 2, shaman: 2 }, spawns: 17, trees: 6, rocks: 44,
    portals: [{ to: 'dunes', angle: 0.94 }],
  },
  singingsands: {
    name: 'The Singing Sands', theme: 'desert', look: 'choir', danger: true, radius: 48, level: 72, levelSpan: 6,
    blurb: 'The wind over the glass sounds like voices. Some of them know your name',
    roster: { scarab: 3, golem: 3, wraith: 3 }, spawns: 17, trees: 8, rocks: 36,
    portals: [{ to: 'dunes', angle: -2.36 }],
  },
  // Gloomcap (60 to 69)
  sporefall: {
    name: 'Sporefall Grotto', theme: 'fungal', side: true, radius: 42, level: 63, levelSpan: 6,
    blurb: 'Low caves where the caps grow thickest and the spores never settle',
    roster: { sporecap: 4, shaman: 2, stalker: 2 }, spawns: 16, trees: 80, rocks: 10,
    portals: [{ to: 'hollow', angle: -0.67 }],
  },
  motherbed: {
    name: 'The Mother Bed', theme: 'fungal', look: 'rootdeep', danger: true, radius: 46, level: 82, levelSpan: 6,
    blurb: 'Every cap in the Hollow is one growth. This is where it starts',
    roster: { sporecap: 4, golem: 3, wraith: 2 }, spawns: 17, trees: 60, rocks: 16,
    portals: [{ to: 'hollow', angle: 2.52 }],
  },
  // Stormspire (70 to 79)
  thunderhead: {
    name: 'Thunderhead Shelf', theme: 'storm', side: true, hills: 1.4, radius: 46, level: 73, levelSpan: 6,
    blurb: 'A ledge above the clouds. The lightning comes up from underneath',
    roster: { wraith: 3, wolf: 3, brute: 2 }, spawns: 16, trees: 14, rocks: 50,
    portals: [{ to: 'spire', angle: 0.89 }],
  },
  drownedstair: {
    name: 'The Drowned Stair', theme: 'storm', look: 'drowned', danger: true, radius: 46, level: 92, levelSpan: 6,
    blurb: 'A stair cut down into the cliff, flooded to the third landing. It still goes down',
    roster: { wraith: 4, knight: 3, golem: 2 }, spawns: 17, trees: 8, rocks: 40,
    portals: [{ to: 'spire', angle: -2.51 }],
  },
  // The Starfall (80 to 100)
  glassfields: {
    name: 'The Black Glass Fields', theme: 'volcano', side: true, hills: 0.7, radius: 48, level: 84, levelSpan: 8,
    blurb: 'The crater floor, set hard and sharp. A second way up to the Sanctum',
    roster: { imp: 3, golem: 3, wraith: 2, shaman: 1 }, spawns: 18, trees: 10, rocks: 56,
    portals: [{ to: 'maw', angle: -2.57 }, { to: 'sanctum', angle: -0.98 }],
  },
};
/** Where each new map joins the maps that were there (the far side of each of its portals). */
const WEB_JOINS = {
  greenwood: [{ to: 'thistledown', angle: 0.66 }, { to: 'oldgrowth', angle: -1.65 }],
  fen: [{ to: 'thistledown', angle: 2.3 }],
  ridge: [{ to: 'cinderhollow', angle: 0.46 }],
  keep: [{ to: 'cinderhollow', angle: 2.36 }, { to: 'smoulder', angle: -0.5 }],
  frost: [{ to: 'tarn', angle: 2.47 }, { to: 'longnight', angle: -0.69 }],
  dunes: [{ to: 'glassflats', angle: -2.2 }, { to: 'singingsands', angle: 0.79 }],
  hollow: [{ to: 'sporefall', angle: 2.47 }, { to: 'motherbed', angle: -0.62 }],
  spire: [{ to: 'thunderhead', angle: -2.26 }, { to: 'drownedstair', angle: 0.63 }],
  maw: [{ to: 'glassfields', angle: 0.57 }],
  sanctum: [{ to: 'glassfields', angle: 2.16 }],
};
Object.assign(MAPS, WEB);
for (const [id, list] of Object.entries(WEB_JOINS)) MAPS[id].portals = [...MAPS[id].portals, ...list];

/**
 * (1.92) A town for every region. Ko Ko, in the world map redesign doc: "full towns would be good", and the Waygate
 * "reaches only towns once every region has one, so the rest is walked and players cross each other's paths".
 *
 * The Greenwood has Haven. Each region after it gains a town of its own: safe, with a Waygate, its own people and
 * their quests (sim/story.js), and its region's music. A town stands between two of its region's maps, off the road
 * (the road's own portals are as they were), so it is a junction and a place to come back to, not a gate to pass.
 * `town`: its region. `look`: it is drawn on its region's land. Every town is a shared hub on the server
 * (net/shards.js), and where a hero knocked out in its region wakes (regions.js townOf).
 */
const TOWNS = {
  charwick: {
    name: 'Charwick', town: 'marches', look: 'ash', song: 'ridge',
    blurb: "Charcoal-burners and smiths, under the Keep's wall. They fed the fortress its fire",
    houses: 6, trees: 6, portals: [{ to: 'ridge', angle: 2.1 }, { to: 'keep', angle: 0.39 }],
  },
  hearthstead: {
    name: 'Hearthstead', town: 'frostfall', look: 'frost', song: 'frost',
    blurb: 'One great fire in the pass, never let go out. Anyone may sit at it',
    houses: 6, trees: 10, portals: [{ to: 'frost', angle: 1.03 }, { to: 'tarn', angle: 1.79 }],
  },
  saltgate: {
    name: 'Saltgate', town: 'sunscar', look: 'desert', song: 'dunes',
    blurb: 'The caravan town at the edge of the sand: salt, glass, and water by the measure',
    houses: 6, trees: 6, portals: [{ to: 'dunes', angle: 1.84 }, { to: 'glassflats', angle: 3.14 }],
  },
  lanternrest: {
    name: 'Lanternrest', town: 'gloomcap', look: 'fungal', song: 'hollow',
    blurb: 'A lamp at every door, down where the caps grow. Nobody here lets a light go out',
    houses: 6, trees: 10, portals: [{ to: 'hollow', angle: 1.01 }, { to: 'sporefall', angle: 1.87 }],
  },
  windbreak: {
    name: 'Windbreak', town: 'stormspire', look: 'storm', song: 'spire',
    blurb: 'Behind the one wall the wind has not taken: kite-flyers, signal-keepers, and their flags',
    houses: 6, trees: 4, portals: [{ to: 'spire', angle: 0.14 }, { to: 'thunderhead', angle: -1.06 }],
  },
  lastlight: {
    name: 'Last Light', town: 'starfall', look: 'astral', song: 'sanctum',
    blurb: 'The last camp before the crater. Its beacon has faced the Sanctum for nineteen years',
    houses: 6, trees: 6, portals: [{ to: 'maw', angle: 2.1 }, { to: 'sanctum', angle: 0.45 }],
  },
};
const FAR_MAPS = farMaps(); // (level 200) the Far Lands: their lands, and their towns as the road's are
Object.assign(MAPS, FAR_MAPS.maps);
Object.assign(TOWNS, FAR_MAPS.towns);
for (const id in TOWNS) MAPS[id] = Object.assign({ theme: 'town', safe: true, radius: 24, level: 0, levelSpan: 0, roster: {}, spawns: 0, rocks: 0 }, TOWNS[id]);
// Each way into a town stands on the map beside it straight across from where it comes out in the town (as every
// portal pair does), at an angle chosen clear of that map's other portals.
for (const id in TOWNS) for (const g of TOWNS[id].portals) MAPS[g.to].portals = [...MAPS[g.to].portals, { to: id, angle: Math.round(((g.angle + Math.PI) % (Math.PI * 2)) * 1000) / 1000 }];
// (2.5.1) Ko Ko: "Unlock towns in way stone too, exploring should be optional not forced". Every road town opens to the
// Waygate and the waystones at the level of the road beside it (as the Far Lands towns do, farOpen), walked into or not:
// Charwick at 20, Hearthstead at 40 ... Last Light at 80. The maps between are still walked, or reached once walked.
for (const id in TOWNS) if (MAPS[id].farOpen == null) {
  const lv = (TOWNS[id].portals || []).map((g) => MAPS[g.to]).filter((m) => m && !m.safe && !m.wishkeep && m.level > 0).map((m) => m.level);
  if (lv.length) MAPS[id].farOpen = Math.min(...lv);
}
/** Every town of the road, Haven first: where the Waygate and the waystones reach. */
export const TOWN_IDS = ['town', ...Object.keys(TOWNS)];
/** Is this one of the road's towns (Haven, or a region's)? */
export const isTown = (id) => TOWN_IDS.includes(id);

/** (1.74.27) Bram's yard: where things stand (the opening's lessons, sim/opening.js). */
export const YARD = { bram: [9.2, 4.2], start: [-9.0, -3.4], golem: [1.0, -6.8], husk: [-1.5, 12.2] }; // the forge by the gate (east), home to the west, the golem north, the fence the Husk comes over south
/**
 * (2.32.0) The opening places, by map: who teaches there (an NPCS id) and where things stand (as YARD: the teacher,
 * where the hero starts, the golem, the fence the Husk comes over). And which place is each class's.
 * (2.51.0) `who` is the class's first teacher; the path's own takes the spot when the opening begins (sim/opening.js TRAINERS).
 */
export const OPENING_PLACES = {
  yard: { who: 'bram', ...YARD },
  dusk_gate: { who: 'tr_bulwark', bram: [9.2, 4.2], start: [-9.0, -3.4], golem: [1.0, -6.8], husk: [-1.5, 12.2] },
  net_yard: { who: 'tr_sharpshooter', bram: [9.2, 4.2], start: [-9.0, -3.4], golem: [1.0, -6.8], husk: [-1.5, 12.2] },
  physic_garden: { who: 'tr_assassin', bram: [9.2, 4.2], start: [-9.0, -3.4], golem: [1.0, -6.8], husk: [-1.5, 12.2] },
  roll_yard: { who: 'tr_pyromancer', bram: [9.2, 4.2], start: [-9.0, -3.4], golem: [1.0, -6.8], husk: [-1.5, 12.2] },
  ...onS(M_PLACE),
};
export const OPENING_MAP = { warrior: 'dusk_gate', archer: 'net_yard', rogue: 'physic_garden', mage: 'roll_yard', ...onS({ mender: 'bell_yard' }) };

/**
 * (1.38) A room of its own for every boss that shared its map with other enemies. Ko Ko, 9 December 2026: "I also
 * want bosses to have their own boss room without trash mobs interrupting (make a new room for them)."
 *
 * Each is a small map with nothing in it but the boss (`bossOnly`, as the Tear and the Unspun Throne already are),
 * reached through a door that stands where the boss used to wait on its old map; the way out leads back to that
 * door. The room has its old map's level, theme and strength, so the boss is exactly the boss it was. The old map
 * keeps its enemies and loses the boss (`lair`: its room; `lairBoss`: who is in it). Rooms are not on any Waygate's
 * list: you walk in. LAIRS: old map -> [room id, name, what the Waygate-style tooltip says of it].
 * (1.41) The Deep's five are moved too. (28 Dec 2026) And Caelum's four. Ko Ko: "all bosses should have their own boss room, not randomly in the mobbing map", and he had fallen once to a Granted on its road, where there are no lives, and lost the fight.
 */
/**
 * (1.89) How strong a place is. Ko Ko, 12 December 2026: "i don't believe in the world tier system anymore, as it gets
 * in the way of natural interaction between player (world 5 players may not be in the same map as world 1). feel free
 * to delete that system." Nobody chooses a World Tier any more: a place is as hard as it is, the same for everyone
 * there. The road and its side and danger maps are 1 (their own levels). Past The Unmade, every enemy is level 100
 * and the place's own strength (endgame.js TIERS: health, damage, pace, loot) says how hard: Asterfell 2, the
 * Starwell 3, the Shattered Wilds 4, and Caelum, the Deep and Lacuna 5, as they always were. On screen it is the
 * place's Peril (endgame.js tierLabel). `fromTier` on a map now only means it opens once The Unmade has fallen.
 */
export function mapTier(id) {
  const m = MAPS[id];
  if (!m) return 1;
  if (m.deep || m.caelum) return 5;
  return m.tier || m.minTier || 1;
}

/**
 * (1.87) A road everyone shares on the server (in channels): not a safe place, a boss's own room, the
 * Deep, or a map with its boss standing in it (Caelum's arenas). See net/shards.js keyFor.
 */
export function sharedRoad(id) {
  const m = MAPS[id];
  return !!m && !m.safe && !m.bossOnly && !m.deep && !m.caelum && !m.boss && !m.lairOf;
}

/** (2.57.0) The Starlit maps (starlit.js), by what they ask. */
export const STARLIT_IDS = Object.keys(MAPS).filter((id) => MAPS[id].starlit).sort((a, b) => MAPS[a].starlit - MAPS[b].starlit || MAPS[a].level - MAPS[b].level);
/** The one that suits a hero of this level with this Starlight: the highest they are ready for; ready for none, the one that asks least. */
export function starlitFor(level, have) {
  const open = STARLIT_IDS.filter((id) => MAPS[id].level <= level), ok = open.filter((id) => have >= MAPS[id].starlit);
  return ok[ok.length - 1] || open[0] || STARLIT_IDS[0];
}

export const LAIRS = {
  keep: ['wardengate', 'The Barred Gate', 'The gate the Warden was set to hold. No one else is posted here'],
  hollow: ['sickroom', 'The Quiet Garden', 'Where the Mycelord tends what he could not cure'],
  sanctum: ['cradle', 'The Cradle', 'The middle of the Sanctum. She is alone in it'],
  asterfell: ['frozencourt', 'The Frozen Court', "The middle of the city, where the ceremony never ended"],
  cairnfold: ['foldtop', 'The Top of the Fold', 'One cairn stands apart from the others, at the top'],
  watchtower: ['thecircle', 'The Circle', 'Inside the ring of stones by the tower'],
  palekeep: ['closeddoors', 'The Closed Doors', 'The hall before the throne. Its keeper does not receive'],
  seam: ['heldsecond', 'The Held Second', 'A moment that has not passed, and what keeps it'],
  loosening: ['bowedfloor', 'Where the Floor Bows', 'The floor leans towards something'],
  // (1.41) the Deep's five: each Primordial at the bottom of its own Depth
  deep6: ['feverend', 'Where the Fever Ends', 'The heat comes from here'],
  deep7: ['undercourt', 'Beneath the Court', 'Where the low water went'],
  deep8: ['taproot', 'The Taproot', 'Everything in the Undergrowth grows from here'],
  deep9: ['thirdrow', 'The Third Row', 'The Choir keeps a place'],
  deep10: ['whatisleft', 'What Is Left', 'When everything has been asked for'],
  // (28 Dec 2026) Caelum's four Granted
  skyroad: ['shutdoor', 'The Shut Door', 'The door at the end of the road, and the one who keeps it'],
  answers: ['lastquestion', 'The Last Question', 'The one room in the Court where something is still asked'],
  wants: ['fullhands', 'The Full Hands', 'At the bottom of the heap, someone still wants more'],
  zenith: ['lastword', 'The Last Word', 'Where whatever is said is done'],
};
Object.assign(LAIRS, FAR_MAPS.lairs); // (level 200) and theirs
for (const [parent, [id, name, blurb]] of Object.entries(LAIRS)) {
  const P = MAPS[parent];
  MAPS[id] = {
    name, blurb, theme: P.theme, radius: 30, level: P.level, levelSpan: P.levelSpan, bossOnly: true, lairOf: parent,
    roster: {}, spawns: 0, trees: Math.min(10, P.trees >> 2), rocks: Math.min(14, P.rocks >> 1), boss: P.boss,
    portals: [{ to: parent, angle: Math.PI }],
  };
  for (const k of ['fromTier', 'tier', 'lacuna', 'minTier', 'power', 'act2', 'song', 'deep', 'far', 'caelum']) if (P[k] !== undefined) MAPS[id][k] = P[k]; // (`deep`: the room is at its map's Depth; (level 200) `far`: its Far Lands region)
  P.lair = id;
  P.lairBoss = P.boss;
  P.boss = null;
  P.portals = [...P.portals, { to: id, door: true }];
}
export const MAP_IDS = Object.keys(MAPS);

/** (1.12.6) Each region's Waygate has its own name, so it's clear which part of the world it opens on first. */
export function waygateName(id) {
  const m = MAPS[id];
  if (m && m.lacuna) return "Lacuna's Waygate";
  if (id === 'town') return "Haven's Waygate";
  return 'Waygate';
}

function hash(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Build the full layout of a map. */
/**
 * (1.13.8) The nearest clear spot round the middle of a town for something new (the Nightmare Board): out of everyone's
 * way, `gap` metres from anything solid or anyone standing there, and `fromGate` from the Waygate.
 */
function clearSpot(obstacles, { from = 4, to = 13, gap = 1.7, gate = null, fromGate = 4, avoid = [] } = {}) {
  for (let r = from; r <= to; r += 0.5) {
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2 + 0.13, x = dCos(a) * r, z = dSin(a) * r;
      if (gate && dHypot(gate.x - x, gate.z - z) < fromGate + (gate.r || 0)) continue;
      if (avoid.some((q) => dHypot(q.x - x, q.z - z) < q.r)) continue;
      if (obstacles.every((o) => dHypot(o.x - x, o.z - z) - (o.shape === 'box' ? dHypot(o.hw, o.hd) : o.r) >= gap)) return { x, z };
    }
  }
  return null;
}

/** (2.4) A clear spot a few steps in from a way in (`g`), for someone standing on a road: off to the side of the way to the map's middle. */
function fieldSpot(obstacles, spawns, g, R, off) {
  const base = dAtan2(-g.z, -g.x); // toward the middle; they stand off to one side of it, never on the way in
  const turns = [4, -4, 5, -5, 3, -3, 6, -6, 7, -7, 8, -8];
  for (let r = off; r <= off + 10; r += 1) {
    for (let i = 0; i < turns.length; i++) {
      const a = base + (turns[i] * Math.PI) / 12, x = g.x + dCos(a) * r, z = g.z + dSin(a) * r;
      if (dHypot(x, z) > R - 4) continue;
      if (spawns.some((sp) => dHypot(sp.x - x, sp.z - z) < (sp.r || 6) + 5)) continue;
      if (obstacles.every((o) => dHypot(o.x - x, o.z - z) - (o.shape === 'box' ? dHypot(o.hw, o.hd) : o.r) >= 2)) return { x, z };
    }
  }
  return null;
}

/**
 * (2.4.2) Brush beside the road (sim/world.js: the hidden status): where along it, how far off it, how wide. Ko Ko:
 * "rather than having towers as a safe spot, there should be brushes instead which should give players the hidden
 * status that keeps enemies from spotting and attacking them". `reveal`: seconds a hero who strikes from it stays seen.
 */
export const BRUSH = { along: [0.3, 0.6, 0.85], off: [5.4, 7.4, 9], angles: [0.6, 2.7, 4.8], rings: [0.5, 0.65, 0.35, 0.8, 0.25], r: 2.2, inside: 0.6, reveal: 2 };

export function buildMap(id, custom = null) {
  // `custom` (Echo Rifts): { def, key } builds a map from a made-up description instead.
  const def = custom ? custom.def : MAPS[id] || MAPS.town;
  if (!custom && !MAPS[id]) id = 'town';
  const rng = makeRng(hash(custom ? custom.key : id));
  const R = def.radius;
  const far = (x, z, list, pad = 0) => list.every((o) => dHypot(o.x - x, o.z - z) >= o.r + pad);

  // (1.38) a door (`door: true`) is a portal in the middle of the map, where its boss used to wait: into its room
  const portals = def.portals.map((g) => (g.door ? { to: g.to, name: MAPS[g.to].name, angle: null, x: 0, z: 0, r: 2.2, door: true } : {
    to: g.to, name: MAPS[g.to].name, angle: g.angle,
    x: dCos(g.angle) * (R - 4.5), z: dSin(g.angle) * (R - 4.5), r: 2.2,
  }));

  // Areas that must stay open: around portals, the town plaza, enemy spawn points.
  const keepClear = portals.map((g) => ({ x: g.x, z: g.z, r: 6 }));
  const obstacles = [];
  const road = def.layout === 'road' && !custom ? layRoad(def, R, portals, rng, keepClear, obstacles) : null;

  if (def.houses && def.theme !== 'town') {
    // A buried city (Asterfell): houses along two rings of streets, gaps left for the roads.
    for (let i = 0; i < def.houses; i++) {
      const ring = i % 2 ? 0.42 : 0.7;
      const a = (i / def.houses) * Math.PI * 2 + rng() * 0.18;
      if (portals.some((g) => !g.door && Math.abs(dAtan2(dSin(a - g.angle), dCos(a - g.angle))) < 0.3)) continue;
      const x = dCos(a) * R * ring, z = dSin(a) * R * ring;
      if (Object.values(SIGNS).some((sg) => sg.map === id && Array.isArray(sg.spot) && dHypot(sg.spot[0] - x, sg.spot[1] - z) < 7)) continue; // not on a sign
      obstacles.push({ kind: 'house', shape: 'box', x, z, hw: 2.4 + rng() * 1.2, hd: 2.0 + rng(), rot: a + Math.PI / 2, height: 3.2 + rng() * 2.4, r: 3.6, city: true }); // (1.85) city: its buildings are the buried city's (housefoot.js)
      keepClear.push({ x, z, r: 4.5 });
    }
  }
  // (1.71) the keep's lake (sim/fishing.js FISH.homeLake) and (1.71.1) its training yard (world.js TRAINING): nothing is built or grows there
  if (def.wishkeep) layKeep(R, obstacles, keepClear, def.keepStage || 0, [{ x: 47, z: 0, r: 17 }, { x: -26, z: 20, r: 8 }]); // (1.71.4) the lake far out east, past every work (the farthest stands 31 m out)
  // (1.0) The Verge: two crossings (stand on one: where it goes) and the crack (G: look at it)
  const crossings = def.verge ? [{ kind: 'deep', name: 'The Way Down', x: -10, z: -7, r: 2 }, { kind: 'caelum', name: 'The Way Up', x: 10, z: -7, r: 2 }] : null;
  if (def.verge) {
    for (const c of crossings) keepClear.push({ x: c.x, z: c.z, r: 6 });
    // (1.9.52) the Way Down's seven shards of black stone round its rim are solid (as drawn: render/gates.js, turned
    // to face the middle; the gaps between them are wide enough to walk through). The Way Up is light and a stair
    // in the air: nothing there to bump into.
    for (const c of crossings) {
      if (c.kind !== 'deep') continue;
      const f = dAtan2(c.x, c.z) + Math.PI, cs = dCos(f), sn = dSin(f);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 + 0.3, lx = dCos(a) * 2.55, lz = dSin(a) * 2.55;
        obstacles.push({ kind: 'prop', shape: 'circle', x: c.x + lx * cs + lz * sn, z: c.z - lx * sn + lz * cs, r: 0.22 });
      }
    }
    obstacles.push({ kind: 'crack', shape: 'circle', id: 'crack', name: 'A crack in the air', x: 0, z: -17, r: 1.1, pickR: 2.2, reach: 1.6 });
    keepClear.push({ x: 0, z: -17, r: 6 }, { x: 0, z: 0, r: 8 });
  }
  // (1.7) Chapter 2: Sunmere's Telling Glass, by the Guild (its glimmer, the sign l_glass, is beside it)
  if (!custom && id === 'sunmere') obstacles.push({ kind: 'tellingglass', shape: 'circle', x: 7.8, z: -2.2, r: 0.7 });
  // (1.7) Chapter 2: the North Watchtower's tower, on the ridge behind the circle (solid, like a house)
  if (!custom && id === 'watchtower') {
    obstacles.push({ kind: 'tower', shape: 'circle', x: 0, z: -(R - 13), r: 3.4, height: 12 });
    keepClear.push({ x: 0, z: -(R - 13), r: 6 });
  }
  // (1.7) Chapter 2: the tear itself, in the glade where you woke and at the Tear (drawn like the Verge's crack)
  const TEAR_AT = { glade: [-12, 10], tear: [-9, 0] };
  if (!custom && TEAR_AT[id]) {
    const [tx, tz] = TEAR_AT[id];
    obstacles.push({ kind: 'crack', shape: 'circle', id: 'tear', name: 'The tear', x: tx, z: tz, r: 1.1, pickR: 2.2, reach: 1.6 });
    keepClear.push({ x: tx, z: tz, r: 5 });
  }
  if (def.theme === 'town' && !def.wishkeep) {
    keepClear.push({ x: 0, z: 0, r: 9 });
    for (let i = 0; i < def.houses; i++) {
      const a = (i / def.houses) * Math.PI * 2 + 0.52;
      if (portals.some((g) => !g.door && Math.abs(dAtan2(dSin(a - g.angle), dCos(a - g.angle))) < 0.45)) continue; // leave the road to a portal open
      const x = dCos(a) * 15;
      const z = dSin(a) * 15;
      // A box: `rot` turns it to face the plaza; hw / hd are half the width and depth.
      obstacles.push({ kind: 'house', shape: 'box', x, z, hw: 2.6, hd: 2.2, rot: a + Math.PI / 2, height: 3 + (i % 2) * 0.8, r: 3.4 });
    }
    // (1.8) a bigger town (Sunmere): an outer ring of houses between the roads, clear of what you can read
    for (let i = 0; i < (def.outer || 0); i++) {
      const a = (i / def.outer) * Math.PI * 2 + 0.2;
      if (portals.some((g) => !g.door && Math.abs(dAtan2(dSin(a - g.angle), dCos(a - g.angle))) < 0.32)) continue;
      const x = dCos(a) * def.outerR, z = dSin(a) * def.outerR;
      if (Object.values(SIGNS).some((sg) => sg.map === id && Array.isArray(sg.spot) && dHypot(sg.spot[0] - x, sg.spot[1] - z) < 5.5)) continue;
      if (obstacles.some((o) => o.kind === 'house' && dHypot(o.x - x, o.z - z) < 7.5)) continue;
      obstacles.push({ kind: 'house', shape: 'box', x, z, hw: 2.4, hd: 2.0, rot: a + Math.PI / 2, height: 3.2, r: 3.2 });
    }
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      obstacles.push({ kind: 'brazier', shape: 'circle', x: dCos(a) * 8, z: dSin(a) * 8, r: 0.5, lit: i % 2 === 0 });
    }
    obstacles.push({ kind: 'well', shape: 'circle', x: 0, z: -4.5, r: 1.3 });
    // (1.9.24) the barrels, crates and woodpiles by the doors, and the landmarks' banners: solid (they were only drawn)
    if (!custom) for (const pr of townPropSpots(id, obstacles.filter((o) => o.kind === 'house'), id === 'town' && NPCS.bram ? NPCS.bram.at : OPENING_PLACES[id] ? OPENING_PLACES[id].bram : null)) obstacles.push({ kind: 'prop', shape: 'circle', x: pr.x, z: pr.z, r: pr.r });
    // (1.74.27) Bram in his own yard (he is Haven's smith too: one person, in whichever map you are)
    // (2.32.0) and each class's own teacher in their own place (OPENING_PLACES)
    { const OP = OPENING_PLACES[id]; if (OP && NPCS[OP.who]) obstacles.push({ kind: 'npc', shape: 'circle', id: OP.who, name: NPCS[OP.who].name, x: OP.bram[0], z: OP.bram[1], r: 0.55 }); }
    // (2.33.0) the Physic Garden has its herb stall too, beyond where Odile stands (clear of every spot of the opening)
    if (id === 'physic_garden') obstacles.push({ kind: 'decor', what: 'stall', shape: 'box', id: 'stall', x: OPENING_PLACES[id].bram[0] + 1.9, z: OPENING_PLACES[id].bram[1] + 1.5, hw: 1.15, hd: 0.7, rot: 0, r: 1.4 });
    // (1.9.24) Lark's herb stall by the garden: always there, and solid (it was the story's, so nobody's in the way)
    if (id === 'town' && NPCS.odile) obstacles.push({ kind: 'decor', what: 'stall', shape: 'box', id: 'stall', x: NPCS.odile.at[0] - 1.8, z: NPCS.odile.at[1] - 0.6, hw: 1.15, hd: 0.7, rot: 0, r: 1.4 });
    // The bounty board (0.33)
    if (id === 'town' && CONFIG.BOUNTIES_ON) obstacles.push({ kind: 'board', shape: 'circle', id: 'bounties', name: 'Bounty Board', x: 4.6, z: 0.4, r: 0.95, pickR: 1.9 }); // (1.9.38) its posts solid
    // (1.9.35) the Nightmare Board: each class's best single Nightmare fights, and its Champions
    if (id === 'town') obstacles.push({ kind: 'board', shape: 'circle', id: 'anvil', name: 'The Anvil', x: 8.6, z: -4.6, r: 0.9, pickR: 1.9 }); // (2.5.2) the anvil, its own station by Bram's forge
    if (id === 'town' && CONFIG.NIGHTMARE_ON) obstacles.push({ kind: 'board', shape: 'circle', id: 'nightmares', name: 'The Nightmare Board', x: 3.5, z: -3.5, r: 0.95, pickR: 1.9 });
    // (0.59) The Echo Ring's stones: wake the Ring from Haven. (0.61) On the west side, opposite the road
    // out and well clear of the Waygate; you walk into the circle (it blocks nobody) and press G.
    // (2.3.1) the Echo Ring's stones are gone from Haven (Ko Ko: "echo ring also has become obsolete so we can remove that
    // for now, until we find use for it"); its runs are left in the code, unreachable
    // (1.9.38) its seven standing stones are solid (you walk between them, into the circle)
    // (2.68.0) and now the Echo Rift stands in them (sim/echorun.js)
    if (id === 'town') obstacles.push({ kind: 'crack', shape: 'circle', id: 'echorift', name: 'The Sleeping Blade' /* (2.107.0; it was the Echo Rift's) */, x: -15.2, z: -0.4, r: 0.5, soft: true, pickR: 1.9, reach: 2.7 });
    if (id === 'town') for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + 0.2;
      obstacles.push({ kind: 'prop', shape: 'circle', x: -15.2 + dCos(a) * 2.3, z: -0.4 + dSin(a) * 2.3, r: 0.32 });
    }
  }
  // People to talk to (Haven) and signs to read (two on every map). See sim/story.js.
  // ((1.0) a second copy of the buried city's houses stood here, so Asterfell had them twice, on top of each other)
  if (def.theme === 'town' && !def.wishkeep) {
    // (0.58.1) Someone who is here for some heroes and not others (by their own story) never blocks the
    // way, so a shared Haven on the server moves everyone the same way whatever each of them sees.
    for (const nid in NPCS) if (NPCS[nid].at && (NPCS[nid].map || 'town') === id) obstacles.push({ kind: 'npc', shape: 'circle', id: nid, name: NPCS[nid].name, x: NPCS[nid].at[0], z: NPCS[nid].at[1], r: 0.55, ...(NPCS[nid].onlyAfter || NPCS[nid].onlyFlag || NPCS[nid].master || nid === 'odile' ? { soft: true } : {}) }); // (1.24) the masters: soft (all eight share one spot; each hero sees its own)
    // (1.13.8) every town has the Nightmare Board: Sunmere's at the nearest clear spot round its square (signs too)
    if (!custom && id === 'sunmere') {
      const signs = Object.values(SIGNS).filter((sg) => sg.map === id && Array.isArray(sg.spot)).map((sg) => ({ x: sg.spot[0], z: sg.spot[1], r: 2.5 }));
      const at = clearSpot(obstacles, { gate: { x: 0, z: 5.5, r: 1.8 }, avoid: signs });
      if (at && CONFIG.NIGHTMARE_ON) obstacles.push({ kind: 'board', shape: 'circle', id: 'nightmares', name: 'The Nightmare Board', x: at.x, z: at.z, r: 0.95, pickR: 1.9 });
    }
  }
  for (const sid in SIGNS) {
    const sg = SIGNS[sid];
    if (sg.map !== id) continue;
    let x, z;
    if (Array.isArray(sg.spot)) [x, z] = sg.spot;
    else if (sg.spot === 'mid' && portals[0]) {
      // (2.14.0) 'mid': off to the side of the map's middle, square to the way in (a third sign on a map with both ends taken)
      const d = dHypot(portals[0].x, portals[0].z) || 1;
      x = (-portals[0].z / d) * 9;
      z = (portals[0].x / d) * 9;
    }
    else if (road && /^shrine\d$/.test(sg.spot)) {
      const sh = road.shrines[Number(sg.spot.slice(6)) - 1];
      if (!sh) continue;
      x = sh.x + sh.nx * 2.4;
      z = sh.z + sh.nz * 2.4;
    } else {
      // 'in': a few steps inside the entrance, off to one side. 'out': the same by the far
      // portal, or on the far side of the middle when the road ends here.
      const gate = sg.spot === 'in' ? portals[0] : portals[1];
      if (gate && !gate.door) { // (level 200) a boss's door stands in the middle: by it is not 'out' (the road ends here)
        const d = dHypot(gate.x, gate.z);
        const side = sg.spot === 'in' ? 1 : -1;
        x = gate.x * (1 - 8 / d) + (-gate.z / d) * 3.6 * side;
        z = gate.z * (1 - 8 / d) + (gate.x / d) * 3.6 * side;
      } else {
        const d = dHypot(portals[0].x, portals[0].z);
        x = (-portals[0].x / d) * 17;
        z = (-portals[0].z / d) * 17;
      }
    }
    obstacles.push({ kind: 'sign', shape: 'circle', id: sid, name: sg.title, x, z, r: 0.45 });
    keepClear.push({ x, z, r: 3 });
  }
  // The Waygate: fast travel to maps you have discovered. Stand on it like a portal.
  // (0.99.10) Where you arrive when you did not come through one of its portals (logging in, the Waygate):
  // in the keep, between the Hearth and the Waygate, facing the Hearth; on the Verge, in the middle, facing the crack.
  const centre = def.wishkeep ? { x: 0, z: 5.5, facing: -Math.PI / 2 } : def.verge ? { x: 0, z: 0, facing: -Math.PI / 2 } : null;
  const waygate = def.wishkeep ? { x: 0, z: 9, r: 1.8 } : def.theme === 'town' && !def.tutorial ? { x: 0, z: 5.5, r: 1.8 } : null; // (1.74.27) not in Bram's yard
  // (1.9.38) its four obelisks are solid (you walk between them, onto the pad)
  if (waygate) for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    obstacles.push({ kind: 'prop', shape: 'circle', x: waygate.x + dCos(a) * (waygate.r + 0.35), z: waygate.z + dSin(a) * (waygate.r + 0.35), r: 0.3 });
  }

  // Waystones (out in the world): one by the entrance, where fallen teammates wake up, and one
  // on the far side. Stand on one to jump to the other (just you), or travel on like the Waygate.
  const waystones = [];
  if (def.theme !== 'town' && !def.verge && portals.length && !custom) {
    const g = portals[0];
    const d = dHypot(g.x, g.z);
    waystones.push({ x: g.x * (1 - 10 / d) + (g.z / d) * 4, z: g.z * (1 - 10 / d) - (g.x / d) * 4, r: 1.5, name: 'Entrance waystone' });
    if (road) waystones.push({ x: road.far.x, z: road.far.z, r: 1.5, name: 'Far waystone' }); // (0.64) on the road, before the keeper
    else waystones.push({ x: (-g.x / d) * R * 0.62, z: (-g.z / d) * R * 0.62, r: 1.5, name: 'Far waystone' });
    for (const w of waystones) keepClear.push({ x: w.x, z: w.z, r: 3.5 });
    for (const w of waystones) {
      // (1.9.38) its pillar is solid: on its east side, or its west if something stands there (a sign)
      const free = (sx) => obstacles.every((o) => dHypot(o.x - (w.x + sx * (w.r + 0.55)), o.z - w.z) > (o.r || 0) + 1);
      w.side = free(1) ? 1 : -1;
      obstacles.push({ kind: 'prop', shape: 'circle', x: w.x + w.side * (w.r + 0.55), z: w.z, r: 0.4 });
    }
  }

  // Enemy spawn points, spread over the whole map.
  const spawns = [];
  const types = Object.keys(def.roster);
  const total = types.reduce((n, t) => n + def.roster[t], 0);
  if (road) {
    for (const sp of road.spawns) spawns.push(sp);
  } else if (def.boss || def.lairBoss) {
    // (1.38) a map whose boss has a room of its own keeps the middle clear for the door, laid out as it always was
    spawns.push({ x: 0, z: 0, type: def.boss || def.lairBoss, level: def.level + def.levelSpan + 1, respawn: def.boss === 'boss3' ? 120 : 60, r: 12, ...(def.boss ? {} : { door: true }) }); // the final boss takes longer
    keepClear.push({ x: 0, z: 0, r: 9 });
  }
  const bossSpot = def.boss || def.lairBoss ? 1 : 0;
  for (let tries = 0; !road && spawns.length < def.spawns + bossSpot && tries < 4000; tries++) {
    const a = rng() * Math.PI * 2;
    const r = 7 + Math.sqrt(rng()) * (R - 13);
    const x = dCos(a) * r;
    const z = dSin(a) * r;
    if (def.boss === 'boss3' && dHypot(x, z) < 24) continue; // the final boss's ground stays clear of small fry
    if (def.lairBoss && dHypot(x, z) < 9) continue; // (1.38) nobody waits on the door
    if (!far(x, z, spawns, -1) || portals.some((g) => dHypot(g.x - x, g.z - z) < 11) || waystones.some((w) => dHypot(w.x - x, w.z - z) < 9) || !far(x, z, obstacles, 3)) continue;
    let roll = rng() * total;
    let type = types[0];
    for (const t of types) {
      roll -= def.roster[t];
      if (roll <= 0) {
        type = t;
        break;
      }
    }
    // Enemies get tougher the further you are from the entrance (the first portal).
    const depth = Math.min(1, dHypot(x - portals[0].x, z - portals[0].z) / (2 * R - 12));
    spawns.push({ x, z, type, level: def.level + Math.round(def.levelSpan * depth), depth, r: 6.5, pack: true }); // (2.14.0) a pack's spot (world.js loadMap: CONFIG.PACK)
  }
  { // (2.61.0) the nearest pack stands at the map's lowest level and the farthest at its highest, as the map's own name says. No pack is let near a portal,
    // so the first of "levels 1 to 9" was level 3, and a newcomer's first fight was two levels over them (the Fen's 10 was a 13)
    const D = spawns.filter((sp) => sp.depth != null), lo = Math.min(...D.map((sp) => sp.depth)), hi = Math.max(...D.map((sp) => sp.depth));
    for (const sp of D) { sp.level = def.level + Math.round(def.levelSpan * (hi > lo ? (sp.depth - lo) / (hi - lo) : 0)); delete sp.depth; }
  }
  { const di = spawns.findIndex((sp) => sp.door); if (di >= 0) spawns.splice(di, 1); } // (1.38) the door's place was only kept: nothing spawns there
  // (1.102) Each kind gets its share of the map. A kind was drawn for each place by chance, so a map could come out
  // with one place for a kind its roster gives a sixth of (Greenwood Trail had two spitters' places, and one after
  // its portals moved: "Scrap for the Forge" asks for six). Now the places are shared out by the roster's weights
  // (largest remainders), and no kind has fewer than two while there are places enough. Where each place stands, and
  // its level, are as drawn.
  if (!road && types.length > 1) {
    const mine = spawns.filter((sp) => def.roster[sp.type] != null && !sp.door && sp.r === 6.5);
    const n = mine.length, floor = n >= types.length * 2 ? 2 : n >= types.length ? 1 : 0;
    const want = {}, frac = [];
    let given = 0;
    for (const t of types) { const q = (n * def.roster[t]) / total; want[t] = Math.max(floor, Math.floor(q)); given += want[t]; frac.push([q - Math.floor(q), t]); }
    frac.sort((a, b) => b[0] - a[0] || types.indexOf(a[1]) - types.indexOf(b[1]));
    for (let i = 0; given < n; i = (i + 1) % frac.length) { want[frac[i][1]]++; given++; }
    for (let guard = 0; given > n && guard < 99; guard++) { const t = types.slice().sort((a, b) => want[b] - want[a])[0]; want[t]--; given--; } // (the floor gave out more than there are)
    const have = {};
    for (const t of types) have[t] = 0;
    for (const sp of mine) have[sp.type]++;
    for (let i = mine.length - 1; i >= 0; i--) {
      const sp = mine[i];
      if (have[sp.type] <= want[sp.type]) continue;
      const to = types.find((t) => have[t] < want[t]);
      if (!to) break;
      have[sp.type]--; have[to]++; sp.type = to;
    }
  }
  for (const s of spawns) keepClear.push({ x: s.x, z: s.z, r: 2.5 });

  // Trees and rocks: solid, scattered wherever there is room.
  const scatter = (count, make) => {
    for (let n = 0, tries = 0; n < count && tries < count * 40; tries++) {
      const a = rng() * Math.PI * 2;
      const r = (def.theme === 'town' ? 11 : 3) + Math.sqrt(rng()) * (R - (def.theme === 'town' ? 12 : 4.5));
      const ob = make(dCos(a) * r, dSin(a) * r);
      if (!far(ob.x, ob.z, keepClear, ob.r) || !far(ob.x, ob.z, obstacles, ob.r + 1.6)) continue;
      obstacles.push(ob);
      n++;
    }
  };
  scatter(def.trees, (x, z) => {
    const scale = 0.8 + rng() * 0.7;
    return { kind: 'tree', shape: 'circle', x, z, r: 0.55 * scale, scale, turn: rng() * 6 };
  });
  scatter(def.rocks, (x, z) => {
    const r = 0.8 + rng() * 1.1;
    return { kind: 'rock', shape: 'circle', x, z, r, scale: r, turn: rng() * 6 };
  });

  // (14 Dec) Ko Ko: "while fighting, players will want to read and level their skills without having to go all the way
  // back to haven ... In maplestory they had ladders, can we make a similar system so players can get some breathing room
  // while in maps with enemies (it is also exciting to hide from enemies while they are so close by)". Lookouts: a tall
  // post with a ladder beside the road, three on a road map out in the world. (2.4.2) Brush now, in the same places: walk
  // in and enemies lose sight of you (sim/world.js hidden); strike from it and they see you again for a moment.
  if (!def.safe && def.theme !== 'town' && !custom && !def.wishkeep) {
    const solid = obstacles.filter((o) => o.kind !== 'tree' && o.kind !== 'rock');
    const ok = (x, z) => dHypot(x, z) <= R - 5 && far(x, z, solid, BRUSH.r + 1.5) && far(x, z, portals, BRUSH.r + 3) && far(x, z, spawns, BRUSH.r + 1.2) && (!road || far(x, z, road.line.map(([px, pz]) => ({ x: px, z: pz, r: 2.2 })), BRUSH.r));
    const tries = [];
    if (road) {
      // beside the road: a third, three fifths and most of the way along it
      const L = road.line;
      for (const f0 of BRUSH.along) {
        // (2.4.2) brush is wider than a lookout was: a little up or down the road too, where it will not fit at first
        tries.push([0, -0.06, 0.06, -0.12].flatMap((df) => {
          const f = f0 + df, i = Math.min(L.length - 2, Math.max(0, Math.floor(f * (L.length - 1))));
          const [ax, az] = L[i], [bx, bz] = L[i + 1], dd = dHypot(bx - ax, bz - az) || 1, nx = -(bz - az) / dd, nz = (bx - ax) / dd;
          return BRUSH.off.flatMap((off) => [1, -1].map((sd) => ({ x: ax + nx * off * sd, z: az + nz * off * sd })));
        }));
      }
    } else {
      // an open map: three about the middle ring, a third of the way round from each other (no dice: the same every time)
      for (const a0 of BRUSH.angles) tries.push(BRUSH.rings.flatMap((k) => [0, 0.35, -0.35, 0.7, -0.7, 1.0, -1.0].map((da) => ({ x: dCos(a0 + da) * R * k, z: dSin(a0 + da) * R * k }))));
    }
    let n = 0;
    for (const list of tries) {
      const spot = list.find((q) => ok(q.x, q.z));
      if (!spot) continue;
      for (let k = obstacles.length - 1; k >= 0; k--) if ((obstacles[k].kind === 'tree' || obstacles[k].kind === 'rock') && dHypot(obstacles[k].x - spot.x, obstacles[k].z - spot.z) < obstacles[k].r + BRUSH.r + 0.6) obstacles.splice(k, 1);
      obstacles.push({ kind: 'brush', shape: 'circle', soft: true, id: `brush${n++}`, name: 'Brush', x: spot.x, z: spot.z, r: BRUSH.r, turn: dAtan2(-spot.x, -spot.z) }); // soft: walked into, not round
    }
  }

  if (id === 'asterfell') {
    // The palace stair (0.46): the way down into the delves, beside the city gate.
    const door = { kind: 'delve', shape: 'circle', id: 'delve', name: 'The palace stair', x: R - 11, z: 6, r: 1.3 };
    const clear = (o) => dHypot(o.x - door.x, o.z - door.z) >= o.r + 3.5;
    while (!obstacles.filter((o) => o.kind === 'sign' || o.kind === 'npc').every(clear)) door.z += 3; // never on a sign
    for (let i = obstacles.length - 1; i >= 0; i--) if (!clear(obstacles[i]) && obstacles[i].kind !== 'sign') obstacles.splice(i, 1);
    obstacles.push(door);
    for (let i = 0; i < 6; i++) obstacles.push({ kind: 'prop', shape: 'circle', x: door.x + dCos((i / 6) * Math.PI * 2) * 3.24, z: door.z + dSin((i / 6) * Math.PI * 2) * 3.24, r: 0.3 }); // (1.9.38) its standing stones
    for (const sp of spawns) {
      // (and nobody waits among them)
      const dx = sp.x - door.x, dz = sp.z - door.z, d = dHypot(dx, dz);
      if (d < 4.8 && !(sp.r >= 10)) { const k = 4.8 / Math.max(0.01, d); sp.x = door.x + dx * k; sp.z = door.z + dz * k; }
    }
  }

  // (2.4) People out on the roads (story.js NPCS whose `map` is this one, not a town, with no fixed `at`). Ko Ko, 15
  // Dec 2026: field NPCs "can have their own circumstance and should give worth while rewards. Just like maple". Each
  // stands a few steps from the way in it names (`by`: the map that way leads to; else the first), clear of everything
  // solid and of where enemies gather, so a word with them is a breath between fights.
  if (def.theme !== 'town' && !custom) {
    for (const nid in NPCS) {
      const N = NPCS[nid];
      if (N.map !== id || N.at) continue;
      const g = portals.find((q) => q.to === N.by) || portals[0];
      if (!g) continue;
      const at = fieldSpot(obstacles, spawns, g, R, N.off || 6);
      if (at) obstacles.push({ kind: 'npc', shape: 'circle', id: nid, name: N.name, x: at.x, z: at.z, r: 0.55, field: true });
    }
  }
  // (1.85) each house as solid as its building's walls, no more (sim/housefoot.js)
  fitHouses({ id, wishkeep: !!def.wishkeep }, obstacles, id === 'town' && NPCS.bram ? NPCS.bram.at : OPENING_PLACES[id] ? OPENING_PLACES[id].bram : null);
  const built = {
    id, name: def.name, theme: def.theme, ...(def.look ? { look: def.look } : {}), ...(def.danger ? { danger: true } : {}), ...(def.starlit ? { starlit: def.starlit } : {}), ...(def.side ? { side: true } : {}), ...(def.hills ? { hills: def.hills } : {}), song: def.song || null, safe: !!def.safe, radius: R, wilds: !!def.wilds, // (1.88) look: drawn as another land
    level: def.level, levelMax: def.level + def.levelSpan, deep: def.deep || 0,
    portals, obstacles, spawns, waygate, waystones, ...(WAYS[id] ? { ways: waysOf(id) } : {}) /* (2.77.4) */, ...(crossings ? { crossings } : {}), ...(centre ? { centre } : {}), ...(def.wishkeep ? { gates: [0, 1.571, 2.75, 4.712].map((a) => ({ x: dCos(a) * (R - 4), z: dSin(a) * (R - 4) })) } : {}),
    ...(road ? { road: road.line, sidePaths: road.sidePaths, chestSpots: road.shrines.map((sh) => ({ x: sh.x - sh.nx * 1.5, z: sh.z - sh.nz * 1.5 })), arena: road.arena } : {}),
  };
  if (!custom && !def.safe && !def.wishkeep) bankBrush(built, BRUSH.r); // (2.68.0) a thicket by every fishing pool
  return built;
}

/** (0.82.1) The Wishkeep's map at a stage of its growth: wider, with more trees and cottages. */
export function buildKeepMap(stage = 0) {
  const st = Math.max(0, Math.min(GROWTH.at.length - 1, Math.floor(stage) || 0));
  const def = Object.assign({}, MAPS.wishkeep, { radius: GROWTH.radius(st), trees: MAPS.wishkeep.trees + 6 * st, rocks: MAPS.wishkeep.rocks + 2 * st, keepStage: st }, st >= KINGDOM.stage ? { name: KINGDOM.name, kingdom: true } : {}); // (1.9.33) a kingdom
  const m = buildMap('wishkeep', { def, key: 'wishkeep' });
  m.keepStage = st;
  if (def.kingdom) m.kingdom = true;
  return m;
}

/**
 * (0.80) The Wishkeep's ground: the Hearth's Altar in the middle, the wishes board, four braziers, the four
 * class halls round the plaza (a hall, and a banner in front of it you speak to), and a spot for each settler
 * (world.js leaves out those who have not come yet).
 */
function layKeep(R, obstacles, keepClear, stage = 0, held = []) {
  const ways = waysOf('wishkeep').map((w) => ({ x: w.x, z: w.z, r: 2.6 })); // (2.77.4) nothing built or grown on a hidden way
  for (const o of keepClear) o.gate = true; // (1.9.33) what's in already are the portals: cottages keep well clear of them
  keepClear.push(...held, ...ways); // (1.71.1) the lake and the training yard: kept clear, without a portal's wide berth
  keepClear.push({ x: 0, z: 0, r: 11 }, { x: 0, z: 9, r: 3 });
  // (0.82.1) the works, out past the halls: mines (a mouth in the rock) and fields (rows of grain);
  // (0.88) more of them as the keep grows
  const shut = [0, 1.571, 2.75, 4.712, Math.PI]; // gates, the road home
  for (const id of WORK_IDS) {
    const W = WORKS[id];
    if (W.stage > stage) continue;
    const x = dCos(W.a) * W.r, z = dSin(W.a) * W.r;
    obstacles.push({ kind: 'works', shape: 'circle', id, work: W.kind, name: W.name, x, z, r: 1, soft: true, pickR: 2.2, reach: 2.6 });
    // (0.99.3) the mine's rock is solid: its mouth (where you speak to it) at the spot, its body behind, away from the Hearth
    if (W.kind !== 'mine') {
      // (1.9.38) the scarecrow's pole (as drawn, turned to face the Hearth)
      const th = dAtan2(-x, -z), c = dCos(th), sn = dSin(th);
      obstacles.push({ kind: 'prop', shape: 'circle', x: x + 2.9 * c + 0.9 * sn, z: z - 2.9 * sn + 0.9 * c, r: 0.2 });
    }
    if (id === 'fields3') {
      // (1.9.36) the Orchard's apple trees and beehives are solid (as drawn: renderer.js, turned to face the Hearth)
      const th = dAtan2(-x, -z), c = dCos(th), sn = dSin(th);
      const at = (lx, lz, r) => obstacles.push({ kind: 'prop', shape: 'circle', x: x + lx * c + lz * sn, z: z - lx * sn + lz * c, r });
      for (let i = 0; i < 6; i++) at(-2.4 + (i % 3) * 2.4, -3 + Math.floor(i / 3) * 2.4, 0.55);
      for (let i = 0; i < 2; i++) at(-1 + i * 2, 0.9, 0.45);
    }
    // (1.9.38) as a box the shape of the drawn mine (5.6 by 6.6, turned to face the Hearth), not a circle inside it
    if (W.kind === 'mine') obstacles.push({ kind: 'minebody', shape: 'box', id: id + '_rock', x: dCos(W.a) * (W.r + 3.1), z: dSin(W.a) * (W.r + 3.1), hw: 2.8, hd: 3.3, rot: -dAtan2(-x, -z), r: 4.3 });
    keepClear.push({ x, z, r: W.kind === 'mine' ? 5 : 6 });
    shut.push(W.a);
  }
  // (1.9.33) a kingdom's castle: out past the halls, where nothing else stands, the first free spot round
  if (stage >= KINGDOM.stage) {
    for (let i = 0; i < 64; i++) {
      const a = 2.36 + i * 0.3927, rr = 25 + (i % 2) * 3; // from behind the rogues' hall, round
      const x = dCos(a) * rr, z = dSin(a) * rr;
      if (!keepClear.every((o) => dHypot(o.x - x, o.z - z) >= o.r + (o.gate ? 8 : 4))) continue;
      obstacles.push({ kind: 'house', shape: 'box', x, z, hw: 4.6, hd: 4.2, rot: a + Math.PI / 2, height: 8, r: 6.3, castle: true });
      keepClear.push({ x, z, r: 8 });
      break;
    }
  }
  // (0.82.1) cottages, more as the keep grows, round the edge (never on a gate, the road home or the works)
  let placed = 0;
  for (let i = 0; i < 200 && placed < 2 * stage; i++) { // (1.9.33: more tries, now they keep clear of more)
    const a = ((i * 0.618034) % 1) * Math.PI * 2;
    if (shut.some((b) => Math.abs(dAtan2(dSin(a - b), dCos(a - b))) < 0.22)) continue;
    const rr = R - 7 - (i % 3) * 2.5; // (1.9.33: three rings deep, so they fit round what's kept clear)
    const x = dCos(a) * rr, z = dSin(a) * rr;
    // (1.9.33) and never by a portal (the Verge's came after the gates above, and cottages crowded it), the halls or
    // the works: everything kept clear, with room for a cottage and a path round it
    if (!keepClear.every((o) => dHypot(o.x - x, o.z - z) >= o.r + (o.gate ? 6 : 1))) continue;
    obstacles.push({ kind: 'house', shape: 'box', x, z, hw: 2.1, hd: 1.8, rot: a + Math.PI / 2, height: 3.2, r: 3.1, cottage: true });
    keepClear.push({ x, z, r: 4 });
    placed++;
  }
  obstacles.push({ kind: 'keepaltar', shape: 'circle', id: 'keepaltar', name: 'The Hearth', x: 0, z: 0, r: 1.6, pickR: 2.4 });
  for (let i = 0; i < 6; i++) obstacles.push({ kind: 'prop', shape: 'circle', x: dCos((i / 6) * Math.PI * 2) * 3, z: dSin((i / 6) * Math.PI * 2) * 3, r: 0.28 }); // (1.9.38) the Hearth's six standing stones
  obstacles.push({ kind: 'statue', shape: 'circle', id: 'seraph', name: 'The Seraph', x: STATUE.at.x, z: STATUE.at.z, r: 1.0, pickR: 2.4 }); // (0.92) its plinth, empty until the worshippers raise it
  obstacles.push({ kind: 'board', shape: 'circle', id: 'wishes', name: 'The Wishes', x: 4.6, z: 1.6, r: 0.95, pickR: 1.9 });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    obstacles.push({ kind: 'brazier', shape: 'circle', x: dCos(a) * 8.6, z: dSin(a) * 8.6, r: 0.5, lit: true });
  }
  const halls = [['warrior', -2.36], ['archer', -0.79], ['mage', 0.79], ['rogue', 2.36]];
  for (const [cls, a] of halls) {
    const x = dCos(a) * 17, z = dSin(a) * 17;
    obstacles.push({ kind: 'house', shape: 'box', x, z, hw: 3.4, hd: 2.8, rot: a + Math.PI / 2, height: 4.6, r: 4.4, hall: cls });
    keepClear.push({ x, z, r: 6 });
    const bx = dCos(a) * 12.4, bz = dSin(a) * 12.4;
    obstacles.push({ kind: 'hall', shape: 'circle', id: 'hall_' + cls, cls, name: 'hall', x: bx, z: bz, r: 0.5, soft: true, pickR: 1.4 });
    obstacles.push({ kind: 'prop', shape: 'circle', x: bx, z: bz, r: 0.2 }); // (1.9.38) its banner's pole is solid
    keepClear.push({ x: bx, z: bz, r: 2 });
  }
  for (const id in SETTLER_SPOTS) {
    const [x, z] = SETTLER_SPOTS[id];
    obstacles.push({ kind: 'npc', shape: 'circle', id, name: SETTLERS[id].name, x, z, r: 0.55 }); // (0.99.3) solid: in nobody's keep only some see them
  }
  keepClear.push({ x: -R + 4.5, z: 0, r: 8 }); // the road home
  if (CONFIG.NIGHTMARE_ON) { // (1.13.8) the Nightmare Board, by the plaza, (2.5.0) while Nightmare is on; wherever is clear of the settlers and the stones
    const at = clearSpot(obstacles, { from: 5, to: 10, avoid: [{ x: 0, z: 9, r: 4.5 }, { x: 0, z: 5.5, r: 3.5 }] }); // (never on the way in from the Waygate)
    if (at) { obstacles.push({ kind: 'board', shape: 'circle', id: 'nightmares', name: 'The Nightmare Board', x: at.x, z: at.z, r: 0.95, pickR: 1.9 }); keepClear.push({ x: at.x, z: at.z, r: 2.5 }); }
  }
  // (1.9.24) the benches round the plaza, where the old folk sit: laid here (they were only drawn, so you walked
  // through them), solid, and drawn from this list (render/village.js benchSpots)
  const clear = (px, pz) => obstacles.every((o) => o.soft || dHypot(o.x - px, o.z - pz) > (o.shape === 'box' ? dHypot(o.hw, o.hd) : o.r) + 0.9);
  let benches = 0;
  for (let i = 0; i < 10 && benches < 4; i++) {
    const a = 0.4 + i * ((Math.PI * 2) / 10), x = dCos(a) * 9.5, z = dSin(a) * 9.5;
    if (!clear(x, z) || !clear(x + dCos(a) * 1.5, z + dSin(a) * 1.5)) continue;
    if (obstacles.some((o) => o.kind === 'bench' && dHypot(o.x - x, o.z - z) < 5)) continue;
    const face = a + Math.PI; // facing in, toward the Hearth
    obstacles.push({ kind: 'bench', shape: 'box', x, z, hw: 0.8, hd: 0.3, rot: face - Math.PI / 2, face, r: 0.9 });
    benches++;
  }
}

/**
 * A road map (0.64): from the entrance across to the far side, winding, the keeper at its end and the
 * way on (the second portal) past it. Fills `keepClear` along everything that must stay walkable, puts
 * pillars round the keeper's arena into `obstacles`, and returns the spawn points it chose: camps of
 * four off to either side (the one in the middle always an elite, `elite: true`), a few on the road.
 */
function layRoad(def, R, portals, rng, keepClear, obstacles) {
  const g = portals[0];
  const gd = dHypot(g.x, g.z);
  const ux = -g.x / gd, uz = -g.z / gd; // across the map, away from the way in
  const nx = -uz, nz = ux; // and to one side of that
  const sx = g.x + ux * 9, sz = g.z + uz * 9;
  const bx = ux * (R - 18), bz = uz * (R - 18); // the keeper's ground
  const amp = R * (0.36 + rng() * 0.1), ph = rng() * Math.PI * 2, turns = 1.5 + rng() * 0.6;
  const at = (t) => {
    const side = dSin(t * Math.PI * turns + ph) * amp * dSin(t * Math.PI);
    let x = sx + (bx - sx) * t + nx * side, z = sz + (bz - sz) * t + nz * side;
    const d = dHypot(x, z);
    if (d > R - 10) { x *= (R - 10) / d; z *= (R - 10) / d; }
    return { x, z };
  };
  const line = [];
  for (let i = 0; i <= 28; i++) {
    const q = at(i / 28);
    line.push([q.x, q.z]);
  }
  line.unshift([g.x, g.z]);
  const out = portals.find((q, i) => i > 0 && !q.door), door = portals.find((q) => q.door);
  if (door) { door.x = bx; door.z = bz; } // (28 Dec) the keeper has a room of its own: its door stands on the ground it kept
  if (out) line.push([out.x, out.z]);
  const clearLine = (pts, r) => {
    for (let i = 1; i < pts.length; i++) {
      const [x0, z0] = pts[i - 1], [x1, z1] = pts[i];
      const n = Math.max(1, Math.ceil(dHypot(x1 - x0, z1 - z0) / 2.2));
      for (let k = 0; k <= n; k++) keepClear.push({ x: x0 + ((x1 - x0) * k) / n, z: z0 + ((z1 - z0) * k) / n, r });
    }
  };
  clearLine(line, 3.6);
  // the arena: open ground, pillars round it with gaps for the road in and out
  keepClear.push({ x: bx, z: bz, r: 12 });
  const inA = dAtan2(line[line.length - (out ? 4 : 3)][1] - bz, line[line.length - (out ? 4 : 3)][0] - bx);
  const outA = out ? dAtan2(out.z - bz, out.x - bx) : null;
  const types = Object.keys(def.roster);
  const total = types.reduce((n, t) => n + def.roster[t], 0);
  const pick = () => {
    let roll = rng() * total;
    for (const t of types) if ((roll -= def.roster[t]) <= 0) return t;
    return types[0];
  };
  const inside = (x, z, m) => {
    const d = dHypot(x, z);
    return d > R - m ? { x: (x * (R - m)) / d, z: (z * (R - m)) / d } : { x, z };
  };
  const spawns = !def.boss ? [] : [{ x: bx, z: bz, type: def.boss, level: def.level + def.levelSpan + 1, respawn: 120, r: 12 }];
  // camps, alternating sides of the road, with a short spur out to each
  const camps = [];
  for (let i = 0; i < def.camps; i++) {
    const t = 0.16 + (0.66 * i) / Math.max(1, def.camps - 1);
    const q = at(t);
    const side = i % 2 ? 1 : -1;
    const c = inside(q.x + nx * side * (10 + rng() * 3), q.z + nz * side * (10 + rng() * 3), 9);
    camps.push(c);
    clearLine([[q.x, q.z], [c.x, c.z]], 2.8);
    keepClear.push({ x: c.x, z: c.z, r: 6.5 });
    spawns.push({ x: c.x, z: c.z, type: pick(), level: def.level, r: 6.5, elite: true });
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + rng();
      spawns.push({ x: c.x + dCos(a) * 3.4, z: c.z + dSin(a) * 3.4, type: pick(), level: def.level, r: 6.5 });
    }
  }
  // on the road itself, between the camps
  for (let i = 0; i < def.patrols; i++) {
    const q = at(0.1 + (0.78 * (i + 0.5)) / def.patrols);
    spawns.push({ x: q.x + nx * (rng() - 0.5) * 3, z: q.z + nz * (rng() - 0.5) * 3, type: pick(), level: def.level, r: 6.5 });
  }
  // two side paths, each to a shrine: out on the side away from the nearest camp
  const shrines = [], sidePaths = [];
  for (const t of [0.34, 0.7]) {
    const q = at(t);
    const near = camps.reduce((b, c) => (dHypot(c.x - q.x, c.z - q.z) < dHypot(b.x - q.x, b.z - q.z) ? c : b), camps[0] || q);
    const side = (near.x - q.x) * nx + (near.z - q.z) * nz > 0 ? -1 : 1;
    const mid = inside(q.x + nx * side * 10 + ux * 4, q.z + nz * side * 10 + uz * 4, 9);
    const end = inside(q.x + nx * side * 20 + ux * 2, q.z + nz * side * 20 + uz * 2, 8);
    const path = [[q.x, q.z], [mid.x, mid.z], [end.x, end.z]];
    sidePaths.push(path);
    clearLine(path, 2.6);
    keepClear.push({ x: end.x, z: end.z, r: 5 });
    const d = dHypot(end.x - mid.x, end.z - mid.z) || 1;
    shrines.push({ x: end.x, z: end.z, nx: (end.x - mid.x) / d, nz: (end.z - mid.z) / d });
  }
  // outposts: the ground furthest from everything above, reached by a path of their own, a harder camp
  // (a captain and four) and a chest at the end. Exploring is paid for.
  const outposts = [];
  const taken = () => [...line.map(([x, z]) => ({ x, z })), ...camps, ...shrines, ...outposts, { x: bx, z: bz }];
  for (let o = 0; o < (def.outposts ?? 2); o++) {
    let best = null, bd = 22;
    for (let gx = -R; gx <= R; gx += 4) {
      for (let gz = -R; gz <= R; gz += 4) {
        if (dHypot(gx, gz) > R - 11) continue;
        const d = taken().reduce((m, q) => Math.min(m, dHypot(q.x - gx, q.z - gz)), 1e9);
        if (d > bd) { bd = d; best = { x: gx, z: gz }; }
      }
    }
    if (!best) break;
    const from = line.slice(1, -1).reduce((b, q) => (dHypot(q[0] - best.x, q[1] - best.z) < dHypot(b[0] - best.x, b[1] - best.z) ? q : b), line[1]);
    const mx = (from[0] + best.x) / 2 + (rng() - 0.5) * 8, mz = (from[1] + best.z) / 2 + (rng() - 0.5) * 8;
    const path = [[from[0], from[1]], [mx, mz], [best.x, best.z]];
    sidePaths.push(path);
    clearLine(path, 2.6);
    keepClear.push({ x: best.x, z: best.z, r: 7 });
    outposts.push(best);
    spawns.push({ x: best.x, z: best.z, type: pick(), level: def.level, r: 7, elite: true });
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + rng();
      spawns.push({ x: best.x + dCos(a) * 3.8, z: best.z + dSin(a) * 3.8, type: pick(), level: def.level, r: 7 });
    }
    const d = dHypot(best.x - mx, best.z - mz) || 1;
    shrines.push({ x: best.x + ((best.x - mx) / d) * 4.5, z: best.z + ((best.z - mz) / d) * 4.5, nx: (best.x - mx) / d, nz: (best.z - mz) / d, outpost: true });
  }
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const off = (b) => Math.abs(dAtan2(dSin(a - b), dCos(a - b)));
    if (off(inA) < 0.5 || (outA != null && off(outA) < 0.5)) continue;
    const px = bx + dCos(a) * 13.5, pz = bz + dSin(a) * 13.5;
    if (spawns.some((sp) => dHypot(sp.x - px, sp.z - pz) < 3)) continue;
    obstacles.push({ kind: 'tree', shape: 'circle', x: px, z: pz, r: 0.7, scale: 1.3, turn: a });
  }
  for (const sp of spawns) keepClear.push({ x: sp.x, z: sp.z, r: 2.5 });
  const far = at(0.8);
  return { line, sidePaths, shrines, spawns, far: { x: far.x + nx * 4, z: far.z + nz * 4 }, arena: { x: bx, z: bz, r: 12 } };
}

/**
 * Asterfell delves (0.46): the palace under the city, room by room. Each room is a small round hall
 * of the palace, its enemies placed by the world (not camps), with one way out, back up to the city.
 */
export const DELVE_ROOMS = [
  { name: "Bakers' Row", line: 'The ovens are still warm. The bread in them has been rising for nineteen years.' },
  { name: 'The Guard Hall', line: 'Every spear is polished. Every bed is made. Nobody has slept in them.' },
  { name: 'The Ballroom', line: 'The musicians have their bows lifted, waiting for a first note that never came.' },
  { name: 'The Royal Nursery', line: 'A cradle, a rattle, a little coat on a hook. The coat is your size, once.' },
  { name: 'The Throne Room', line: 'Her chair is empty. Something sits beside it, waiting for her to come home.' },
];
/** Which rooms a delve of this many rooms goes through (the Throne Room is always last). */
export function delveRoute(n) {
  return n >= 5 ? [0, 1, 2, 3, 4] : n === 4 ? [0, 1, 3, 4] : [0, 3, 4];
}
export function buildDelveRoom(roomIdx, seed) {
  const def = {
    name: 'Asterfell delve · ' + DELVE_ROOMS[roomIdx].name, theme: 'glass', radius: 21, level: 100, levelSpan: 0, song: 'asterfell',
    roster: {}, spawns: 0, trees: 0, rocks: 8, houses: 0, boss: null,
    portals: [{ to: 'asterfell', angle: Math.PI }],
  };
  const map = buildMap('delve', { def, key: `delve:${roomIdx}:${seed}` });
  map.id = 'delve';
  map.room = roomIdx;
  return map;
}

/**
 * (2.21.0) A hall of the Spirit Realm (sim/spirit.js): a round island in the dark, its enemies placed by the world, one
 * tear back to where the Sleeping Blade was drawn. `names`: the halls' names (kept in spirit.js with their rules).
 */
export function buildSpiritRoom(roomIdx, seed, from, level = 30, name = 'The Spirit Realm') {
  const def = {
    name, theme: 'astral', radius: 22, level, levelSpan: 0, song: 'starwell',
    roster: {}, spawns: 0, trees: 0, rocks: 5, houses: 0, boss: null,
    portals: [{ to: MAPS[from] ? from : 'town', angle: Math.PI }],
  };
  const map = buildMap('delve', { def, key: `spirit:${roomIdx}:${seed}` });
  map.id = 'delve';
  map.room = roomIdx;
  map.realm = true;
  return map;
}

