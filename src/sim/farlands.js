// (level 200) The Far Lands: eight regions off the mountain road, for levels 100 to 160.
//
// Ko Ko, 14 December 2026: "I don't want players to be stuck in 1 region for too long with the same scenery so could
// you add more maps and ensure that are multiple options for players of certain level range to level and quests to do?
// Think maple story where there is no fixed 1 route to reach level 200, but once they hit the arcane river the main
// stories start to become almost the same." He chose all eight of the regions offered, and "more mystic maps would also
// be great. Try to keep the regions interesting with their own lore."
//
// After the Unwish (level 100) the main story rests, and the world opens sideways: three regions at 100 to 120, three
// at 120 to 140, two at 140 to 160, each with its own town, four lands and a boss in a room of its own, its own people,
// quarry and story. Any of a band's regions will take a hero through it; Wren in Haven has a letter from each, and
// every region's Waygate opens to a hero of its level. At 160 the main story takes up again in the Deep (the Arcane
// River's place: levels200.js).
//
// Pure data. maps.js, regions.js, defs.js and story.js each take their part in as they are built (so every list made
// from them, MAP_IDS, REGION_IDS, QUEST_IDS, has these too); render/farlook.js gives them their looks.

/** The bands: where each region sits on the climb. */
import { dAtan2 } from './dmath.js';
import { STARLIT } from './starlit.js'; // (2.57.0)
export const FAR_BANDS = [
  { from: 100, regions: ['saltmere', 'amberwood', 'veilmoor'] },
  { from: 120, regions: ['ironroot', 'mirrorlake', 'gildedruin'] },
  { from: 140, regions: ['highcloud', 'bonefields'] },
];

// ---------------------------------------------------------------------------------------------------------------------
// Enemies. Each is one of the game's models, in its land's colours, with its own moves. Their strength is set by their
// level (as everyone's on the climb) and levels200.js AREA_TUNE.far.
// ---------------------------------------------------------------------------------------------------------------------
const M = (o) => ({ poise: 1, parryStun: 1.6, drop: 0.3, cost: 2, atkCd: [0.9, 1.5], exp: 26, ...o });
const bite = (dmg, o = {}) => ({ name: 'bite', shape: 'arc', trigger: 2.6, range: 2.8, angle: 1.4, windup: 0.5, recover: 0.7, dmg, parryable: true, lockAt: 0.15, ...o });
const swing = (dmg, o = {}) => ({ name: 'swing', shape: 'arc', trigger: 3.0, range: 3.3, angle: 1.7, windup: 0.6, recover: 0.8, dmg, parryable: true, lockAt: 0.15, ...o });
const charge = (dmg, o = {}) => ({ name: 'charge', shape: 'rect', trigger: 9, length: 11, width: 2.0, windup: 0.75, recover: 1.1, dmg, parryable: false, lockAt: 0.25, chargeDur: 0.4, cd: 4, ...o });
const shot = (dmg, o = {}) => ({ name: 'shot', shape: 'shot', trigger: 12, windup: 0.9, recover: 1.2, dmg, parryable: true, lockAt: 0.3, speed: 10, count: 1, spread: 0, ...o });
const stomp = (dmg, o = {}) => ({ name: 'stomp', shape: 'circle', trigger: 3.6, radius: 4.2, offset: 0, windup: 1.2, recover: 1.4, dmg, parryable: false, lockAt: 0, cd: 4, ...o });
const rainOf = (dmg, o = {}) => ({ name: 'rain', shape: 'rain', trigger: 14, windup: 0.8, recover: 1.3, dmg, parryable: false, lockAt: 0, count: 3, gap: 0.3, fall: 0.9, radius: 2.0, cd: 6, ...o });

export const FAR_ENEMY_DEFS = {
  // Saltmere Coast
  reefclaw: M({ name: 'Reefclaw', model: 'stalker', look: { scale: 1.2, colors: [0xd0583a, 0x5a1c14] }, hp: 120, speed: 3.8, radius: 0.8, height: 1.4, ai: 'melee', exp: 24,
    attacks: [bite(24, { name: 'pinch' }), charge(28, { name: 'scuttle', length: 8 })] }),
  brineborn: M({ name: 'Brineborn', model: 'grunt', look: { scale: 1.05, colors: [0x3a6a62, 0x10221e] }, hp: 150, speed: 2.4, radius: 0.7, height: 1.9, ai: 'melee', exp: 28,
    attacks: [swing(30, { name: 'drag' }), stomp(34, { name: 'surge', radius: 3.6, fx: 'frost' })] }),
  gullwing: M({ name: 'Gullwing', model: 'spitter', look: { scale: 0.9, colors: [0xe8eef0, 0x4a5058] }, hp: 80, speed: 4.6, radius: 0.6, height: 1.6, ai: 'ranged', band: [6, 10], exp: 22,
    attacks: [charge(26, { name: 'dive', length: 12, width: 1.6, windup: 0.6 }), shot(20, { name: 'screech', count: 3, spread: 0.5 })] }),
  wrackhound: M({ name: 'Wrack Hound', model: 'stalker', look: { scale: 1.15, colors: [0x3a4a2a, 0x141a10] }, hp: 110, speed: 5.0, radius: 0.75, height: 1.4, ai: 'melee', exp: 24,
    attacks: [bite(26), bite(30, { name: 'maul', range: 3.4, windup: 0.8, parryable: false, cd: 4 })] }),
  tidewife: M({ name: 'Tidewife', model: 'spitter', look: { scale: 1.05, colors: [0x3a6aa0, 0xd8f0ff] }, hp: 90, speed: 2.8, radius: 0.7, height: 2.1, ai: 'ranged', band: [7, 11], exp: 26,
    attacks: [shot(24, { name: 'spray', count: 2, spread: 0.3, fx: 'frost' }), stomp(30, { name: 'undertow', trigger: 12, radius: 3.4, offset: 6, windup: 1.3, pull: 2.5, fx: 'frost' })] }),
  // The Amberwood
  sapwasp: M({ name: 'Sap-Wasp', model: 'grunt', look: { scale: 0.8, colors: [0xffb020, 0x3a2006] }, hp: 70, speed: 5.2, radius: 0.55, height: 1.2, ai: 'melee', exp: 20,
    attacks: [bite(22, { name: 'sting', windup: 0.4 }), charge(24, { name: 'swarm', length: 9, width: 1.4, windup: 0.5 })] }),
  barkman: M({ name: 'Barkman', model: 'boss', look: { scale: 1.1, colors: [0x6a4a2a, 0xffc860] }, hp: 220, speed: 2.2, radius: 1.0, height: 2.4, heavy: true, poise: 2, ai: 'melee', exp: 36,
    attacks: [swing(34, { name: 'branch', range: 3.8 }), stomp(40, { name: 'rootfall', radius: 4.6 })] }),
  giltstag: M({ name: 'Gilt Stag', model: 'stalker', look: { scale: 1.4, colors: [0xe8b040, 0x5a3a10] }, hp: 140, speed: 4.8, radius: 0.9, height: 1.8, ai: 'melee', exp: 28,
    attacks: [charge(32, { name: 'antlers', length: 12 }), bite(26, { name: 'kick' })] }),
  resinbloom: M({ name: 'Resinbloom', model: 'spitter', look: { scale: 1.0, colors: [0xd88a20, 0x4a2a08] }, hp: 90, speed: 2.4, radius: 0.7, height: 1.9, ai: 'ranged', band: [7, 11], exp: 22,
    attacks: [shot(22, { name: 'sap', speed: 8, fx: 'gold' }), rainOf(26, { name: 'dripfall', fx: 'gold' })] }),
  ambercutter: M({ name: 'Amber-Cutter', model: 'grunt', look: { scale: 1.0, colors: [0x7a5a3a, 0xc89040] }, hp: 130, speed: 3.6, radius: 0.7, height: 1.85, ai: 'melee', exp: 26,
    attacks: [swing(28, { name: 'saw' }), shot(22, { name: 'chip', count: 2, spread: 0.3 })] }),
  // Veilmoor
  wisp: M({ name: 'Moor-Light', model: 'spitter', look: { scale: 0.8, colors: [0x9ae0b0, 0x1a3a2a] }, hp: 70, speed: 3.6, radius: 0.55, height: 1.4, ai: 'ranged', band: [8, 12], exp: 22,
    attacks: [shot(22, { name: 'lure', seek: 1.0, speed: 6, life: 4, fx: 'frost' }), stomp(26, { name: 'gutter', trigger: 10, radius: 3.0, offset: 5, windup: 1.1 })] }),
  boghound: M({ name: 'Bog Hound', model: 'stalker', look: { scale: 1.2, colors: [0x3a3a2a, 0x8aa070] }, hp: 120, speed: 4.6, radius: 0.8, height: 1.45, ai: 'melee', exp: 24,
    attacks: [bite(28), charge(26, { name: 'lope', length: 9 })] }),
  mistwalker: M({ name: 'Mist-Walker', model: 'spitter', look: { scale: 1.1, colors: [0xa8b0b8, 0x2a2e34] }, hp: 120, speed: 3.0, radius: 0.7, height: 2.2, ai: 'melee', exp: 28,
    attacks: [swing(30, { name: 'reach', range: 3.8 }), stomp(32, { name: 'shroud', trigger: 5, radius: 4.0, windup: 1.0, fx: 'frost' })] }),
  stonesleeper: M({ name: 'Stone-Sleeper', model: 'brute', look: { scale: 1.2, colors: [0x6a7a60, 0x2a3024] }, hp: 280, speed: 2.0, radius: 1.2, height: 3.0, heavy: true, poise: 2, ai: 'melee', exp: 40,
    attacks: [stomp(40, { name: 'wake' }), swing(36, { name: 'heave', range: 3.8 })] }),
  barrowknight: M({ name: 'Barrow-Knight', model: 'boss', look: { scale: 1.0, colors: [0x4a4a5a, 0x9ad0b0] }, hp: 180, speed: 3.0, radius: 0.8, height: 2.3, poise: 2, ai: 'melee', exp: 32,
    attacks: [swing(32, { name: 'oath' }), charge(34, { name: 'ride', length: 10 })] }),
  // Ironroot Mines
  orecrawler: M({ name: 'Ore-Crawler', model: 'stalker', look: { scale: 1.25, colors: [0x5a5a62, 0xe08a3a] }, hp: 150, speed: 3.6, radius: 0.85, height: 1.4, ai: 'melee', exp: 26,
    attacks: [bite(28, { name: 'grind' }), charge(30, { name: 'burrow', length: 10 })] }),
  railgolem: M({ name: 'Rail-Golem', model: 'brute', look: { scale: 1.25, colors: [0x4a3a30, 0xffb040] }, hp: 320, speed: 2.2, radius: 1.2, height: 3.0, heavy: true, poise: 2, ai: 'melee', exp: 42,
    attacks: [swing(38, { name: 'buffer-arm', windup: 0.6 }), stomp(42, { name: 'cave-in' }), charge(40, { name: 'runaway', length: 13, width: 2.6 })] }), // (the buffer-arm: the swing Wick says to turn)
  lampthief: M({ name: 'Lamp-Thief', model: 'grunt', look: { scale: 0.9, colors: [0x2a2a30, 0xffd27a] }, hp: 100, speed: 5.0, radius: 0.6, height: 1.6, ai: 'melee', exp: 24,
    attacks: [swing(26, { name: 'snuff', windup: 0.45 }), shot(22, { name: 'flint', count: 2, spread: 0.4 })] }),
  tunnelbat: M({ name: 'Tunnel Bat', model: 'spitter', look: { scale: 0.8, colors: [0x3a2a3a, 0xc85a5a] }, hp: 80, speed: 5.0, radius: 0.55, height: 1.2, ai: 'ranged', band: [5, 9], exp: 22,
    attacks: [charge(24, { name: 'swoop', length: 10, width: 1.4, windup: 0.5 }), shot(20, { name: 'shriek', count: 5, spread: 1.0, speed: 9 })] }),
  slagborn: M({ name: 'Slagborn', model: 'grunt', look: { scale: 1.1, colors: [0x2a1a14, 0xff6a1a] }, hp: 170, speed: 2.6, radius: 0.8, height: 2.0, ai: 'melee', exp: 30,
    attacks: [swing(34, { name: 'slag', fx: 'ember' }), stomp(36, { name: 'pour', radius: 3.6, fx: 'ember' })] }),
  // Mirrorlake
  reflection: M({ name: 'Reflection', model: 'boss', look: { scale: 0.95, colors: [0xc8d8f0, 0x3a4a6a] }, hp: 150, speed: 3.6, radius: 0.7, height: 1.9, ai: 'melee', exp: 28,
    attacks: [swing(30, { name: 'mirror' }), charge(30, { name: 'step', length: 9, windup: 0.55 })] }),
  heron: M({ name: 'Heron-Ghost', model: 'spitter', look: { scale: 1.1, colors: [0xf0f4f8, 0x6a7a8a] }, hp: 100, speed: 3.8, radius: 0.65, height: 2.3, ai: 'ranged', band: [6, 10], exp: 24,
    attacks: [shot(24, { name: 'spear', speed: 14 }), charge(28, { name: 'stab', length: 7, width: 1.2, windup: 0.5 })] }),
  iceglass: M({ name: 'Ice-Glass', model: 'grunt', look: { scale: 1.1, colors: [0xa8e0ff, 0x2a5a7a] }, hp: 170, speed: 2.4, radius: 0.8, height: 2.0, poise: 2, ai: 'melee', exp: 30,
    attacks: [swing(32, { name: 'shard', fx: 'frost' }), stomp(34, { name: 'shatter', radius: 3.8, fx: 'frost' })] }),
  strider: M({ name: 'Lake-Strider', model: 'stalker', look: { scale: 1.3, colors: [0xb0b8c8, 0x2a3040] }, hp: 120, speed: 5.2, radius: 0.85, height: 1.5, ai: 'melee', exp: 24,
    attacks: [bite(26, { name: 'skim' }), charge(28, { name: 'glide', length: 13, width: 1.6 })] }),
  reedwife: M({ name: 'Reedwife', model: 'spitter', look: { scale: 1.0, colors: [0x5a7a5a, 0xd8e8d0] }, hp: 100, speed: 2.6, radius: 0.7, height: 2.1, ai: 'ranged', band: [7, 11], exp: 26,
    attacks: [shot(22, { name: 'reed', count: 3, spread: 0.4 }), rainOf(26, { name: 'stillwater', fx: 'frost' })] }),
  // The Gilded Ruin
  giltknight: M({ name: 'Gilded Knight', model: 'boss', look: { scale: 1.1, colors: [0xe8c050, 0x5a3a10] }, hp: 220, speed: 2.8, radius: 0.85, height: 2.4, poise: 2, ai: 'melee', exp: 34,
    attacks: [swing(36, { name: 'oathblade' }), charge(36, { name: 'tilt', length: 11 })] }),
  coinback: M({ name: 'Coinback', model: 'stalker', look: { scale: 1.15, colors: [0xffd24a, 0x7a5a10] }, hp: 130, speed: 4.2, radius: 0.8, height: 1.4, ai: 'melee', exp: 26,
    attacks: [bite(28, { name: 'snap' }), shot(22, { name: 'spill', count: 6, spread: 1.6, speed: 8, fx: 'gold' })] }),
  courtier: M({ name: 'Drowned Courtier', model: 'grunt', look: { scale: 1.0, colors: [0x2a5a6a, 0xe8c050] }, hp: 140, speed: 3.0, radius: 0.7, height: 1.9, ai: 'melee', exp: 26,
    attacks: [swing(30, { name: 'curtsey' }), stomp(30, { name: 'courtesy', trigger: 4, radius: 3.4 })] }),
  goldleech: M({ name: 'Gold-Leech', model: 'spitter', look: { scale: 0.9, colors: [0xc8a030, 0x2a1a06] }, hp: 90, speed: 2.8, radius: 0.65, height: 1.7, ai: 'ranged', band: [6, 10], exp: 22,
    attacks: [shot(22, { name: 'gilt', seek: 0.9, speed: 7, life: 4, fx: 'gold' }), rainOf(24, { name: 'tithe', fx: 'gold' })] }),
  vaultgolem: M({ name: 'Vault-Golem', model: 'brute', look: { scale: 1.3, colors: [0x8a7a5a, 0xffd24a] }, hp: 340, speed: 2.0, radius: 1.3, height: 3.2, heavy: true, poise: 2, ai: 'melee', exp: 44,
    attacks: [stomp(44, { name: 'seal' }), swing(40, { name: 'door', range: 4.0 })] }),
  // Highcloud Terraces
  kitehawk: M({ name: 'Kite-Hawk', model: 'spitter', look: { scale: 0.95, colors: [0xd84a2a, 0xf0e0c0] }, hp: 90, speed: 5.0, radius: 0.6, height: 1.6, ai: 'ranged', band: [6, 10], exp: 24,
    attacks: [charge(20, { name: 'stoop', length: 12, width: 1.5, windup: 0.65, cd: 6 }), shot(22, { name: 'feather', count: 4, spread: 0.8, speed: 13 })] }),
  stonelion: M({ name: 'Guardian Lion', model: 'stalker', look: { scale: 1.35, colors: [0x9a9488, 0xc8402a] }, hp: 200, speed: 4.0, radius: 0.95, height: 1.7, poise: 2, ai: 'melee', exp: 34,
    attacks: [bite(34, { name: 'roar-bite' }), charge(36, { name: 'pounce', length: 9 })] }),
  stepsentinel: M({ name: 'Step-Sentinel', model: 'boss', look: { scale: 1.1, colors: [0xb83a2a, 0x2a2a2a] }, hp: 210, speed: 3.0, radius: 0.85, height: 2.4, poise: 2, ai: 'melee', exp: 34,
    attacks: [swing(36, { name: 'glaive', range: 3.8 }), charge(34, { name: 'rush', length: 10 })] }),
  cloudwisp: M({ name: 'Cloud-Wisp', model: 'spitter', look: { scale: 0.85, colors: [0xf0f4ff, 0x8a9ab8] }, hp: 80, speed: 3.4, radius: 0.55, height: 1.4, ai: 'ranged', band: [8, 12], exp: 22,
    attacks: [shot(24, { name: 'gust', count: 3, spread: 0.6, speed: 11 }), rainOf(28, { name: 'drizzle' })] }),
  pilgrim: M({ name: 'Cloudbitten Pilgrim', model: 'grunt', look: { scale: 1.0, colors: [0xd8c8a0, 0x4a3a2a] }, hp: 160, speed: 2.8, radius: 0.7, height: 1.9, ai: 'melee', exp: 28,
    attacks: [swing(32, { name: 'staff' }), stomp(32, { name: 'prayer', radius: 3.4 })] }),
  // The Bonefields
  dustrider: M({ name: 'Dust-Rider', model: 'boss', look: { scale: 1.1, colors: [0xb08a5a, 0x3a2a1a] }, hp: 200, speed: 4.2, radius: 0.9, height: 2.3, poise: 2, ai: 'melee', exp: 32,
    attacks: [charge(38, { name: 'ride', length: 14, width: 2.2 }), swing(32, { name: 'sabre' })] }),
  bonebeetle: M({ name: 'Bone-Beetle', model: 'stalker', look: { scale: 1.2, colors: [0xe8dcc0, 0x5a4a3a] }, hp: 150, speed: 3.4, radius: 0.85, height: 1.4, poise: 2, ai: 'melee', exp: 26,
    attacks: [bite(30, { name: 'mandible' }), charge(30, { name: 'roll', length: 10 })] }),
  grassstalker: M({ name: 'Grass-Stalker', model: 'stalker', look: { scale: 1.2, colors: [0xc8b060, 0x4a3a10] }, hp: 130, speed: 5.4, radius: 0.8, height: 1.45, ai: 'melee', exp: 26,
    attacks: [bite(30, { name: 'ambush', windup: 0.4 }), bite(34, { name: 'drag', range: 3.2, parryable: false, windup: 0.8, cd: 4 })] }),
  marrowwight: M({ name: 'Marrow-Wight', model: 'spitter', look: { scale: 1.1, colors: [0xe8e0d0, 0x5a1a1a] }, hp: 110, speed: 3.0, radius: 0.7, height: 2.3, ai: 'ranged', band: [7, 11], exp: 26,
    attacks: [shot(26, { name: 'splinter', count: 3, spread: 0.5, speed: 12 }), rainOf(30, { name: 'ossuary' })] }),
  carrion: M({ name: 'Carrion Kite', model: 'spitter', look: { scale: 0.95, colors: [0x2a2420, 0xc8a070] }, hp: 90, speed: 5.0, radius: 0.6, height: 1.5, ai: 'ranged', band: [5, 9], exp: 22,
    attacks: [charge(26, { name: 'stoop', length: 11, width: 1.4, windup: 0.55 }), bite(24, { name: 'peck' })] }),
};

/** Each region's boss (its room's). Kits are put together in defs.js (from BOSS_BASE and CHASE_KIT) with these moves. */
export const FAR_BOSS_DEFS = {
  lampcalls: { name: 'The Light That Calls', title: 'Who waits for the ships', look: { scale: 1.15, colors: [0x2a4a5a, 0xffe08a, 0x0c1418] }, hp: 2600, base: { size: 1.1, pace: 0.95, dmg: 30, slam: 7.5, shots: 9, spread: 1.6, shotSpeed: 12 },
    moves: [
      { name: 'sweep', shape: 'beam', trigger: 20, length: 20, width: 2.4, windup: 1.0, recover: 1.1, dmg: 46, parryable: false, lockAt: 0.25, cd: 7, fx: 'gold' },
      { name: 'homeward', shape: 'tether', trigger: 20, windup: 0.9, recover: 0.8, dmg: 26, parryable: false, lockAt: 0, hold: 5, snap: 14, reel: 1.2, cd: 12, hpBelow: 0.8, fx: 'gold' },
      { name: 'spray', shape: 'rain', trigger: 22, windup: 0.6, recover: 1.0, dmg: 28, parryable: false, lockAt: 0, count: 8, gap: 0.2, fall: 0.8, radius: 2.2, cd: 9, fx: 'frost' },
    ] },
  heartwood: { name: 'Old Sap, the Heartwood', title: 'Who holds the first wish', look: { scale: 1.3, colors: [0x5a3a1a, 0xffc040, 0x1a1006] }, hp: 3000, base: { size: 1.3, pace: 1.1, dmg: 34, slam: 8.5, shots: 7, spread: 1.4, shotSpeed: 10 },
    moves: [
      { name: 'amberfall', shape: 'rain', lattice: { n: 3, cell: 2.8, gap: 1.2 }, trigger: 18, windup: 0.8, recover: 1.4, dmg: 38, parryable: false, lockAt: 0, count: 0, gap: 0, fall: 1.1, radius: 1.4, cd: 12, fx: 'gold' },
      { name: 'heldbreath', shape: 'cage', trigger: 16, radius: 5, windup: 0.9, recover: 1.1, dmg: 48, parryable: false, lockAt: 0, fuse: 1.2, hold: 2.4, cd: 14, hpBelow: 0.75, fx: 'gold' },
      { name: 'rootsweep', shape: 'circle', trigger: 7, radius: 6, offset: 0, windup: 1.3, recover: 1.4, dmg: 44, parryable: false, lockAt: 0, cd: 9 },
    ] },
  namecaller: { name: 'The One Who Calls Your Name', title: 'In the fog, it knows you', look: { scale: 1.2, colors: [0x6a7a80, 0xd8f0e0, 0x141a1c] }, hp: 2400, base: { size: 1.15, pace: 0.9, dmg: 30, slam: 7.5, shots: 11, spread: 2.0, shotSpeed: 12 },
    moves: [
      { name: 'yourname', shape: 'tether', trigger: 22, windup: 0.9, recover: 0.8, dmg: 26, parryable: false, lockAt: 0, hold: 6, snap: 14, reel: 1.0, cd: 11, fx: 'frost' },
      { name: 'bellwhisper', shape: 'spiral', trigger: 16, windup: 0.9, recover: 2.8, dmg: 16, parryable: true, lockAt: 0, arms: 4, every: 0.22, turn: 0.19, dur: 3.0, speed: 8, life: 3.4, cd: 11, fx: 'frost' },
      { name: 'fogbank', shape: 'circle', trigger: 14, radius: 5.5, offset: 0, windup: 1.5, recover: 1.4, dmg: 50, parryable: false, lockAt: 0, pull: 3, cd: 13, hpBelow: 0.6, fx: 'frost' },
    ] },
  stareater: { name: 'The Star-Eater', title: 'What the miners woke', look: { scale: 1.35, colors: [0x1a1a24, 0xff8a3a, 0x060608] }, hp: 3200, base: { size: 1.3, pace: 1.1, dmg: 38, slam: 9, shots: 5, spread: 1.0, shotSpeed: 10 },
    moves: [
      { name: 'oldlight', shape: 'beam', trigger: 18, length: 18, width: 2.6, windup: 1.1, recover: 1.3, dmg: 50, parryable: false, lockAt: 0.25, cd: 8, fx: 'ember' },
      { name: 'cavein', shape: 'rain', trigger: 24, windup: 0.6, recover: 1.0, dmg: 36, parryable: false, lockAt: 0, count: 10, gap: 0.18, fall: 0.9, radius: 2.2, cd: 9, fx: 'ember' },
      { name: 'swallowlight', shape: 'circle', trigger: 12, radius: 6, offset: 0, windup: 1.5, recover: 1.5, dmg: 56, parryable: false, lockAt: 0, pull: 3.5, cd: 13, hpBelow: 0.6, fx: 'ember' },
    ] },
  otherself: { name: 'The One You Did Not Become', title: 'Your reflection, walking', look: { scale: 1.15, colors: [0xd8e4f8, 0x4a6aa0, 0x0c1424] }, hp: 2600, base: { size: 1.1, pace: 0.8, dmg: 36, slam: 7, shots: 9, spread: 1.6, shotSpeed: 15 },
    moves: [
      { name: 'mirrorcage', shape: 'cage', trigger: 16, radius: 4.5, windup: 0.85, recover: 1.0, dmg: 52, parryable: false, lockAt: 0, fuse: 1.1, hold: 2.2, cd: 12, fx: 'frost' },
      { name: 'stillsurface', shape: 'spiral', trigger: 16, windup: 0.9, recover: 2.8, dmg: 16, parryable: true, lockAt: 0, arms: 5, every: 0.22, turn: -0.18, dur: 3.0, speed: 9, life: 3.4, cd: 11, fx: 'frost' },
      { name: 'whatifs', shape: 'shot', around: true, trigger: 12, windup: 0.9, recover: 1.0, dmg: 22, parryable: true, lockAt: 0, speed: 11, count: 14, spread: 0, cd: 9, hpBelow: 0.7, fx: 'frost' },
    ] },
  aurel: { name: 'King Aurel, Who Wished for Gold', title: 'Everything he touched, he kept', look: { scale: 1.25, colors: [0xffd24a, 0x5a1a1a, 0x201006] }, hp: 3000, base: { size: 1.2, pace: 0.9, dmg: 38, slam: 8, shots: 11, spread: 2.0, shotSpeed: 13 },
    moves: [
      { name: 'midas', shape: 'tether', trigger: 20, windup: 0.9, recover: 0.8, dmg: 30, parryable: false, lockAt: 0, hold: 5, snap: 14, reel: 1.2, cd: 12, hpBelow: 0.85, fx: 'gold' },
      { name: 'treasury', shape: 'rain', trigger: 26, windup: 0.6, recover: 0.9, dmg: 34, parryable: false, lockAt: 0, count: 12, gap: 0.16, fall: 0.8, radius: 2.2, cd: 8, fx: 'gold' },
      { name: 'decree', shape: 'beam', trigger: 22, length: 22, width: 2.4, windup: 1.0, recover: 1.1, dmg: 54, parryable: false, lockAt: 0.25, cd: 7, fx: 'gold' },
    ] },
  stairwarden: { name: 'The Warden of the Last Step', title: 'Who asks why you climb', look: { scale: 1.3, colors: [0xb83a2a, 0xf0e0c0, 0x1a0806] }, hp: 3400, base: { size: 1.25, pace: 0.85, dmg: 40, slam: 8.5, shots: 9, spread: 1.6, shotSpeed: 14 },
    moves: [
      { name: 'thousandsteps', shape: 'rain', lattice: { n: 4, cell: 2.4, gap: 1.0 }, trigger: 18, windup: 0.8, recover: 1.3, dmg: 40, parryable: false, lockAt: 0, count: 0, gap: 0, fall: 1.0, radius: 1.2, cd: 11, fx: 'gold' },
      { name: 'kitewind', shape: 'spiral', trigger: 16, windup: 1.0, recover: 3.0, dmg: 18, parryable: true, lockAt: 0, arms: 6, every: 0.22, turn: 0.17, dur: 3.2, speed: 9, life: 3.6, cd: 12, hpBelow: 0.75, fx: 'gold' },
      { name: 'whyclimb', shape: 'beam', trigger: 20, length: 20, width: 2.4, windup: 0.9, recover: 1.0, dmg: 56, parryable: true, lockAt: 0.2, cd: 7, fx: 'gold' },
    ] },
  oldwant: { name: 'The Old Want', title: 'It wished to be bigger than the world', look: { scale: 1.45, colors: [0xe8dcc0, 0x8a1a1a, 0x201410] }, hp: 3600, base: { size: 1.4, pace: 1.1, dmg: 42, slam: 9.5, shots: 13, spread: 2.4, shotSpeed: 12 },
    moves: [
      { name: 'marrowquake', shape: 'circle', trigger: 9, radius: 7, offset: 0, windup: 1.4, recover: 1.5, dmg: 56, parryable: false, lockAt: 0, cd: 9 },
      { name: 'bonestorm', shape: 'shot', around: true, trigger: 12, windup: 0.9, recover: 1.0, dmg: 24, parryable: true, lockAt: 0, speed: 10, count: 16, spread: 0, cd: 8 },
      { name: 'stillhungry', shape: 'tether', trigger: 20, windup: 0.9, recover: 0.8, dmg: 34, parryable: false, lockAt: 0, hold: 6, snap: 14, reel: 1.0, cd: 13, hpBelow: 0.5 },
    ] },
};

// ---------------------------------------------------------------------------------------------------------------------
// The regions: town, four lands and a boss's room, people, quests and what is written on the walls.
// ---------------------------------------------------------------------------------------------------------------------
export const FAR = {
  saltmere: {
    name: 'Saltmere Coast', land: 'Sea cliffs, wrecks and tide pools, and a lighthouse that lit itself', art: 'land_drowned', at: [16, 46], from: 100,
    theme: 'coast', song: 'fen',
    town: { id: 'brinemark', name: 'Brinemark', blurb: 'Tarred boards and drying nets where the cliff lets the sea in. Every window faces the lighthouse',
      layout: { set: ['home_a_blue', 'tavern_blue', 'home_b_blue', 'market_blue', 'tower_b_blue', 'home_a_blue'], smithy: 'market_blue', flags: ['flag_blue'] } },
    maps: [
      { id: 'tidewrack', name: 'Tidewrack Shore', blurb: 'Black sand, white foam, and what the tide brings back each night', roster: { reefclaw: 4, brineborn: 3, gullwing: 2 } },
      { id: 'shallows', name: 'The Wreck Shallows', blurb: 'Hulls in the shallows, their ribs up like fingers. Not all of them sank', roster: { brineborn: 3, tidewife: 2, reefclaw: 2, wrackhound: 2 } },
      { id: 'gullcry', name: 'Gullcry Cliffs', blurb: 'The wind never stops up here, and neither do the gulls', roster: { gullwing: 4, wrackhound: 3, reefclaw: 2 } },
      { id: 'lampisle', name: 'The Lamp Isle', blurb: 'A causeway at low tide, out to the lighthouse that lit itself', roster: { brineborn: 3, tidewife: 3, gullwing: 2, wrackhound: 2 },
        lair: ['lamproom', 'The Lamp Room', 'The light turns. Something turns with it'], boss: 'lampcalls' },
    ],
    star: { id: 'lowstars', name: 'The Low Stars', at: [84, 52], from: 2, off: 10, light: 30, blurb: 'Tide pools at the foot of the cliffs, each with a star in it. There is nothing overhead to match them', roster: { tidewife: 3, reefclaw: 4, gullwing: 2 } }, // (2.57.0) where the star's light still falls (starlit.js)
    npcs: {
      bm_harl: { name: 'Harl', role: 'Harbour-master', look: { robe: 0x2a3a4a, trim: 0xe8d8a0, hair: 0x8a8a8a, scale: 1.04 },
        greet: "Mind the nets. ...No, you're fine, that's the dry ones.\n\nBrinemark. We fish, we mend, we look at the lighthouse. Folk come from inland and ask why every window faces the sea. They don't ask twice once they've seen it lit.",
        idle: "Tide's turning. Always is." },
      bm_ysolde: { name: 'Ysolde', role: 'The lightkeeper\'s widow', look: { robe: 0x3a3a4a, trim: 0xd8d0c0, hair: 0xd8d8d0, scale: 0.96 },
        greet: "You'll be wanting the lighthouse. Everyone who walks in from the road does.\n\nIt was my husband's. Tobin kept it thirty years, and it went dark the night he didn't come home. Then the star fell, and it lit again. I'm told I should be glad.",
        idle: "I don't look at it after dark. I know what I'd see." },
      bm_corra: { name: 'Corra', role: 'Net-mender', look: { robe: 0x6a5a3a, trim: 0x3a6a6a, hair: 0x3a2a1a, scale: 0.99 },
        greet: "Sit if you like, I'm not stopping. Forty fathom of net and a storm due.\n\nYou want news? The sea's been giving things back. Boots. A bell. Old Mabry's oar, with his name still cut in it. He went down in my gran's time.",
        idle: "Knot, pull, knot. Mind the hook." },
      bm_gannet: { name: 'Gannet', role: 'Potion Shop', provisioner: true, look: { robe: 0x4a3a2a, trim: 0xc8a060, hair: 0x1a1a1a, scale: 1.02 },
        greet: "Rope, tar, salt, lamp-oil, and things for whatever's eating at you out on the shore. Coin first, sorry. Sea's taught us that much.",
        idle: "Fresh oil in. Lamps don't care who's holding them." },
    },
    quests: {
      sm_letter: { giver: 'wren', from: 100, name: 'A Letter from the Coast', goal: { reach: 'brinemark' },
        offer: "Sit down for a moment, love. You've done something nobody thought could be done.\n\nA letter's come from Brinemark, the fishing town past the salt cliffs. Their lighthouse went dark years ago, and it lit itself again on the night the star fell. Now their harbour-master says the sea is giving things back. He wants somebody who's seen strange things before. I'd say that's you.",
        done: "You're in Brinemark already? Harl will look after you. Be careful of the tide.\n\nHere's something for the road. Come home when you can.",
        reward: { exp: 0.15, gold: 4000 } },
      sm_shore: { giver: 'bm_harl', from: 100, name: 'What the Tide Brings', goal: { kill: 12, enemy: 'reefclaw', map: 'tidewrack' }, twist: { kind: 'leader', name: 'Old Barnacle', affix: 'shielded' },
        offer: "Every night the tide comes in with more than water. Crabs as big as a cart wheel, and they've learned the boats. Twelve of them off Tidewrack and the morning boats can launch.\n\nThere's one the lads call Old Barnacle. You'll know him. Shell like a church door.",
        done: "Boats are out! First time in a week, look at that.\n\nHere: harbour dues, the other way round for once.",
        reward: { exp: 0.3, gold: 6000, item: 5, dust: 6 } },
      sm_shallows: { giver: 'bm_harl', from: 104, after: 'sm_shore', name: 'Ribs in the Water', goal: { reach: 'shallows' },
        offer: "The Wreck Shallows, past the point. Every boat that ever went down in sight of Brinemark ends up there. That's how the current runs.\n\nThe nets came up full of something last night, and it wasn't fish. It had hands. Go and look, would you? From a distance, if there's any sense in the world.",
        done: "They're walking out of the wrecks? Drowned men, walking?\n\n...Don't tell Ysolde. Not yet. Here's for your trouble.",
        reward: { exp: 0.2, gold: 5000 } },
      sm_drowned: { giver: 'bm_corra', from: 106, name: 'Coming Home', goal: { kill: 14, enemy: 'brineborn', map: 'shallows' }, twist: { kind: 'parry', n: 2 },
        offer: "Harl thinks I don't know. I mend the nets; I know what's been in them.\n\nThey come up the beach at low water, the drowned, and they walk towards the town like they've somewhere to be. Fourteen of them, before they reach the first doors. Turn their hands aside, don't trade blows. They're heavier than they look. Water does that.",
        done: "Fourteen. And none of them reached the doors.\n\nThere was a ring on one. Old style. I'll take it to the chapel. Here, the net-menders' share.",
        reward: { exp: 0.3, gold: 6500, item: 5, dust: 6 } },
      sm_cliffs: { giver: 'bm_harl', from: 110, after: 'sm_shallows', name: 'Gullcry', goal: { kill: 15, enemy: 'gullwing', map: 'gullcry' }, twist: { kind: 'streak', k: 4, gap: 8 },
        offer: "The gulls have gone strange. They used to follow the boats for scraps; now they sit on Gullcry and watch the lighthouse, and they don't let anyone up the cliff path.\n\nThe watch-post up there's the only place you can see the whole Isle. Fifteen of them cleared, and keep moving, they scatter and come back if you dawdle.",
        done: "The cliff path's open, and old Pell's got his spyglass up there already.\n\nHe says the light isn't turning the way a lamp turns. Here. You've earned the climb back down.",
        reward: { exp: 0.3, gold: 7000, item: 5, dust: 6 } },
      sm_isle: { giver: 'bm_ysolde', from: 114, after: 'sm_cliffs', name: 'The Causeway', goal: { reach: 'lampisle' },
        offer: "You've been up Gullcry. Then you've seen it.\n\nThe night the star fell, I stood on that cliff and I said it out loud. Come home, Tobin. Just come home. I didn't mean... I didn't mean everyone.\n\nThe causeway's dry at low tide. Go out to the Isle. Tell me what's waiting there.",
        done: "All of them. Everyone the sea ever took, walking home along the light.\n\nI did that. One wish, said once, on a cliff. Here, take this. It was his.",
        reward: { exp: 0.2, gold: 6000 } },
      sm_light: { giver: 'bm_ysolde', from: 115, after: 'sm_isle', name: 'Putting Out the Light', goal: { boss: 'lampcalls' },
        offer: "It isn't Tobin up there. I knew that, I think, from the first night. It's the wish, wearing his light.\n\nPut it out. Gently, if there's any way to do a thing like that gently. Let them stop walking.",
        done: "It's dark. The Isle's dark, for the first time in nineteen weeks.\n\nThe tide came in and went out and nobody came with it. I'll grieve him properly now. Thank you.\n\nIf you're going on: they say there's a mine inland where the miners dug up something like our star, only older. And a lake where folk see what they might have been. Wren will know.",
        reward: { exp: 0.4, gold: 12000, item: 6, dust: 12 } },
      sm_hounds: { giver: 'bm_corra', from: 115, name: 'Kelp and Teeth', goal: { kill: 15, enemy: 'wrackhound', map: 'lampisle' }, twist: { kind: 'many', n: 2, k: 3 },
        offer: "There's hounds on the Isle made of kelp and old rope and teeth, and they hunt in threes. The lighthouse lads used to keep dogs. I think these are what's left of them.\n\nFifteen, and catch them three at once if you can. They come back for each other.",
        done: "Poor beasts. They were guarding the place, weren't they. Still.\n\nHere, the last of the season's catch money.",
        reward: { exp: 0.3, gold: 8000, item: 5, dust: 8 } },
    },
    signs: {
      sm_z1: { map: 'lowstars', spot: 'in', title: "A child's bucket", text: 'A tin bucket at the edge of a pool, with a star in it no bigger than a pea. Someone has written on the side in chalk: PUT BACK AFTER LOOKING.' },
      sm_z2: { map: 'lowstars', spot: 'out', title: "Pell's reckoning", text: "Notches on a post, in Pell's hand. Stars overhead: 0. Stars in the pools: 41. Below, scratched later: 42. I counted twice." },
      sm_s1: { map: 'tidewrack', title: 'An oar in the sand', text: "An oar, worn silver by the sea. Cut into the blade, still clear: MABRY. And below, in a newer hand: CAME HOME." },
      sm_s2: { map: 'lampisle', title: 'The keeper\'s log', text: "\"Night of the long storm. Lamp trimmed at dusk. Boats all in but the Margery.\n\nIf she comes past the point I'll have her in. I'll not let the light go out while there's one still on the water.\"\n\nThe last line is the same hand. The ink is fresh." },
      sm_t1: { map: 'brinemark', spot: [9.4, 2.7], title: "The harbour board", text: "WATCH ROTA, LAMP-SIDE. Every name crossed out but one, and that one written over so many times the board has worn through.\n\nThe name is TOBIN." },
      sm_t2: { map: 'brinemark', spot: [-9.6, 3.6], title: "A shell window", text: "A window set with shells instead of glass, so the light comes through pearl-coloured. Under it, scratched in the sill: so we don't have to look at it straight." },
      sm_s3: { map: 'shallows', spot: 'out', title: "A ship's bell", text: "A ship's bell in the sand, green with age. Somebody has cleaned one side of it, just one, so the name shows: the MARGERY." },
      sm_s4: { map: 'gullcry', spot: 'in', title: "Pell's spyglass post", text: "A post with a notch for a spyglass, and tally marks down it. Each mark a night. Beside the last few, small letters: it turned twice. it turned the wrong way." },
      sm_s5: { map: 'tidewrack', spot: 'out', title: "A row of shells", text: "Shells laid out on a flat rock in a careful row, biggest to smallest. Each morning the tide takes them, and each morning someone lays out a new row." },
      sm_s6: { map: 'shallows', spot: 'in', title: "A hull's name", text: "A name painted on a hull, half under the water: THE PATIENT HOPE. Someone has scraped out HOPE and painted, very neatly, WAIT." },
      sm_s7: { map: 'gullcry', spot: 'out', title: "A gull's nest", text: "A nest on the cliff edge woven from rope, net and a child's ribbon. The ribbon is new. There are no children in Brinemark." },
      sm_s8: { map: 'lampisle', spot: 'out', title: "The causeway stones", text: "Every stone of the causeway has a name scratched in it, the names of the drowned. The last stone has none yet, and has been swept clean." },
    },
    bossLines: {
      intro: 'Come in out of the dark. I kept the light for you.', sweep: 'Look at the light. Only at the light.', homeward: 'You are home. Stay.',
      spray: 'The sea always comes back.', low: 'Is that the Margery? No. No.', death: 'All in. Every one. I can rest.',
    },
  },

  amberwood: {
    name: 'The Amberwood', land: 'Giant autumn trees whose sap hardens round wishes stopped mid-asking', art: 'land_undergrowth', at: [22, 16], from: 100,
    theme: 'amber', song: 'greenwood',
    town: { id: 'sapwell', name: 'Sapwell', blurb: 'Cutters\' houses under the first great trees. Lamps of amber in every window, each with something inside',
      layout: { set: ['home_a_yellow', 'lumbermill_yellow', 'home_b_yellow', 'tavern_yellow', 'market_yellow', 'home_a_red'], smithy: 'lumbermill_yellow', flags: ['flag_yellow'] } },
    maps: [
      { id: 'copperleaf', name: 'Copperleaf Glade', blurb: 'Leaves like old coins, a carpet of them, and the trees beginning', roster: { sapwasp: 4, giltstag: 2, ambercutter: 2 } },
      { id: 'resinfalls', name: 'The Resin Falls', blurb: 'A waterfall of sap, slow as honey, hardening where it lands', roster: { resinbloom: 3, sapwasp: 3, barkman: 2 } },
      { id: 'heldbreath', name: 'The Hall of Held Breath', blurb: 'Trunks of amber, and in every one something stopped in the middle of asking', roster: { barkman: 3, resinbloom: 2, ambercutter: 3, giltstag: 2 } },
      { id: 'heartwood', name: 'The Heartwood', blurb: 'The oldest tree. Its sap has not run in living memory, until now', roster: { giltstag: 3, barkman: 3, sapwasp: 2, resinbloom: 2 },
        lair: ['firstring', 'The First Ring', 'At the middle of the oldest tree, the first wish anyone ever made'], boss: 'heartwood' },
    ],
    star: { id: 'nightorchard', name: 'The Night Orchard', at: [70, 14], from: 1, off: 5, light: 25, blurb: 'It is always just past dusk between these trees, and the fruit is lit from inside', roster: { giltstag: 3, sapwasp: 4, barkman: 2 } }, // (2.57.0) where the star's light still falls (starlit.js)
    npcs: {
      sw_alder: { name: 'Alder', role: 'Master cutter', look: { robe: 0x6a4a2a, trim: 0xffc040, hair: 0xa86a3a, scale: 1.05 },
        greet: "Careful where you put your feet: that's a year's work you're stood on.\n\nSapwell cuts amber. We take the slices that have something pretty inside: a leaf, a moth, a little light. We don't take the ones that have words in. That's the rule. Was the rule.",
        idle: "Saw's sharp, sap's running. Good day for it." },
      sw_tilde: { name: 'Tilde', role: 'Amber-reader', look: { robe: 0x3a2a4a, trim: 0xe8b040, hair: 0x1a1a1a, scale: 0.98 },
        greet: "Hold one up to the light. Go on. There, see? The little shape, like smoke? That's someone's wish, caught halfway out of their mouth.\n\nThe trees catch them. Always have. I read them, for people who want to know what their grandmothers wanted.",
        idle: "This one's a love-wish. They always curl to the left." },
      sw_brock: { name: 'Brock', role: 'Woodward', look: { robe: 0x2a4a2a, trim: 0xa8c070, hair: 0x5a4a3a, scale: 1.07 },
        greet: "Woodward. I walk the trees and I tell the cutters no. Mostly they listen.\n\nSomebody didn't. There's a crew went into the Heartwood with a long saw and a buyer from the city. Since then the stags have gone gold and the bark's got up and walked.",
        idle: "Trees are restless. I'd not stray off the path." },
      sw_fern: { name: 'Fern', role: 'Potion Shop', provisioner: true, look: { robe: 0x5a6a3a, trim: 0xe8d8a0, hair: 0x8a5a2a, scale: 0.97 },
        greet: "Salves for stings, oil for blades, honey-cakes for the long walk. Wasps here are the size of your thumb and twice as angry.",
        idle: "Fresh cakes. Mind they're not sticky; well, they are, they're honey." },
    },
    quests: {
      aw_letter: { giver: 'wren', from: 100, name: 'A Letter from the Amberwood', goal: { reach: 'sapwell' },
        offer: "I've been worrying about this letter. It's from Sapwell, in the Amberwood, where they cut amber out of enormous trees.\n\nTheir forester says that somebody cut into the oldest tree there, and now the forest is walking about. He isn't a man who makes things up, love. I've known him for forty years.",
        done: "You're in Sapwell! Did they give you a honey-cake? They always give people a honey-cake.\n\nHere's something for the road.",
        reward: { exp: 0.15, gold: 4000 } },
      aw_wasps: { giver: 'sw_brock', from: 100, name: 'Stings and Sap' /* (2.5.2) from the provisioner: a shop is only a shop */, goal: { kill: 12, enemy: 'sapwasp', map: 'copperleaf' }, twist: { kind: 'leader', name: 'The Queen\'s Herald', affix: 'swift' },
        offer: "The wasps have come out of the sap-hollows, all of them at once, and the cutters can't get to the near trees. Twelve of them down, please, before somebody gets stung somewhere they'll never tell me about.\n\nThere's a big one leading them. Shiny. She'll be the queen's runner.",
        done: "The near trees are open! And you've barely a sting on you.\n\nHere, honey-cakes and coin. Mostly coin.",
        reward: { exp: 0.3, gold: 6000, item: 5, dust: 6 } },
      aw_falls: { giver: 'sw_alder', from: 104, after: 'aw_wasps', name: 'The Falls Are Running', goal: { reach: 'resinfalls' },
        offer: "The Resin Falls have started running again. Slow as honey, but running. They haven't moved since my grandfather's day.\n\nThat means the Heartwood's bleeding. Go up and see how bad, would you? I've a crew to keep from going themselves.",
        done: "Running that fast? Then the cut was deep.\n\nI should have stopped them. I sold them the saw. Here: cutter's pay.",
        reward: { exp: 0.2, gold: 5000 } },
      aw_bark: { giver: 'sw_brock', from: 106, name: 'Bark That Walks', goal: { kill: 14, enemy: 'barkman', map: 'resinfalls' }, twist: { kind: 'riposte', n: 2 },
        offer: "Barkmen. That's what the old songs call them: the bark of a hurt tree, getting up to look for who hurt it.\n\nThey're hard as oak and slow to anger, and once angry slow to stop. Fourteen. Let them swing, turn it, and strike back twice on the answer. That's how my grandmother did it.",
        done: "Fourteen. The falls are quieter.\n\nYou fight like the old songs. Here, a woodward's thanks.",
        reward: { exp: 0.3, gold: 6500, item: 5, dust: 6 } },
      aw_held: { giver: 'sw_tilde', from: 110, after: 'aw_falls', name: 'What They Were Asking', goal: { kill: 15, enemy: 'ambercutter', map: 'heldbreath' }, twist: { kind: 'thief', name: 'The Buyer\'s Man' },
        offer: "The cutters who went in for the Heartwood came back out through the Hall of Held Breath, and they've not left it. They're cutting the wishes out now, whole trunks of them, and selling them at the road.\n\nFifteen of them stopped. And there's one carrying the slices to the buyer: catch him before he runs, and bring back what he took. Those are people's grandmothers in there.",
        done: "You got the slices back. Look: this one's a child wishing for a brother. This one's someone wishing the rain would stop.\n\nI'll put them back in the trees. They'll grow over. Here.",
        reward: { exp: 0.3, gold: 7000, item: 5, dust: 6 } },
      aw_heart: { giver: 'sw_brock', from: 114, after: 'aw_held', name: 'Into the Heartwood', goal: { reach: 'heartwood' },
        offer: "Now the Heartwood. The oldest tree. Tilde says there's a slice at the middle of it that nobody's ever read, because nobody's ever been let near.\n\nThe cutters got near. Go and see what they let out.",
        done: "The middle's open, and it's... awake.\n\nTilde's white as milk. She says she knows what's in it. Here.",
        reward: { exp: 0.2, gold: 6000 } },
      aw_first: { giver: 'sw_tilde', from: 115, after: 'aw_heart', name: 'The First Wish', goal: { boss: 'heartwood' },
        offer: "The first wish anyone ever made. The trees caught it, and they've held it ever since, and they grew around it to keep it held.\n\nIt's 'let this last.' That's all. Somebody, a very long time ago, looked at something they loved and said let this last. And the forest did.\n\nThe cut let it out. It wants everything to stay. Stop it before it stops all of us.",
        done: "It's sleeping. The tree's closing over it already. Listen: the sap's slowing.\n\nLet this last. You know, I don't think it was wrong. Just too much of it. Here.\n\nIf you're going on, there's a drowned city to the south they say was a king's wish too. And a stair in the clouds. Wren will know.",
        reward: { exp: 0.4, gold: 12000, item: 6, dust: 12 } },
      aw_stags: { giver: 'sw_alder', from: 115, name: 'Gold on the Hoof', goal: { kill: 15, enemy: 'giltstag', map: 'heartwood' }, twist: { kind: 'streak', k: 3, gap: 8 },
        offer: "The stags in the Heartwood have gone gold, sap to the hoof, and they charge anything that moves. Fifteen of them, quick, before they trample the young trees.",
        done: "The young trees are standing. Here: cutter's bonus. Don't spend it on wasps.",
        reward: { exp: 0.3, gold: 8000, item: 5, dust: 8 } },
    },
    signs: {
      aw_z1: { map: 'nightorchard', spot: 'in', title: "A picker's ladder", text: 'A ladder against a tree, its top rungs worn pale. The basket beneath it is full of fruit still glowing. The dust on the handle is years deep.' },
      aw_z2: { map: 'nightorchard', spot: 'out', title: 'A price board', text: 'A market board, the chalk nearly gone. PEARS, two a copper. PLUMS, three. LIT ONES, not for sale, and under it, smaller: we tried one.' },
      aw_s1: { map: 'copperleaf', title: 'A slice of amber', text: "A slice, cut thin, left on a stump. Inside: a curl of smoke the shape of a word. Tilde would say it curls to the left.\n\nSomeone, once, wished for something very much." },
      aw_s2: { map: 'heldbreath', title: 'A price list', text: "\"FOR SALE AT THE ROAD. Wishes, old: 2 silver. Wishes, love: 5 silver. Wishes, unspoken (rare): ask.\"\n\nThe last line is crossed out, hard enough to tear the paper." },
      aw_t1: { map: 'sapwell', spot: [9.4, 2.7], title: "The cutters' rule", text: "Burned into a board over the mill door:\n\nCUT WHAT'S PRETTY. LEAVE WHAT'S SPOKEN.\n\nUnder it, newer, in chalk: and never the Heartwood." },
      aw_t2: { map: 'sapwell', spot: [-9.6, 3.6], title: "An amber lamp", text: "A lamp of amber in a window, and inside it, very small, a moth with its wings open. Tilde's tag on the string: not a wish. just a moth. it's all right." },
      aw_s3: { map: 'resinfalls', spot: 'out', title: "A boot in the sap", text: "A cutter's boot, stuck fast in the slow fall, the sap closed over it. Whoever wore it got out. The boot has been here a week, or a hundred years." },
      aw_s4: { map: 'heartwood', spot: 'in', title: "Saw marks", text: "Long saw marks in bark as thick as a wall. They go in a long way. At the deepest of them, the bark has grown back over the blade, and you can still see the handle." },
      aw_s5: { map: 'copperleaf', spot: 'out', title: "A cutter's tally", text: "Notches cut into a stump, one for every tree felled. Under the last notch, carved deep: STOPPED. IT SPOKE." },
      aw_s6: { map: 'resinfalls', spot: 'in', title: "A dragonfly", text: "A dragonfly sealed in a bead of amber on a string, hung from a branch. It turns in the wind. Under the light its wings move, almost." },
      aw_s7: { map: 'heldbreath', spot: 'out', title: "A girl in amber", text: "A trunk of amber, and in it, quite still, a girl with her hand out, as if to catch something. Her lips are parted. Nobody here knows her name." },
      aw_s8: { map: 'heartwood', spot: 'out', title: "A ring of chairs", text: "Six old chairs in a ring round the great tree, worn smooth. The elders of Sapwell sat here once a year to ask the Heartwood nothing at all." },
    },
    bossLines: {
      intro: 'Stay. Everything, stay.', amberfall: 'Hold still. I will keep you.', heldbreath: 'Do not breathe. Breathing is how things end.',
      rootsweep: 'Let this last.', low: 'Everything goes. Why must everything go?', death: 'Let... this...',
    },
  },

  veilmoor: {
    name: 'Veilmoor', land: 'A fog-drowned moor of standing stones, where lost voices go on calling', art: 'land_fen', at: [38, 34], from: 100,
    theme: 'veil', song: 'fen',
    town: { id: 'bellhollow', name: 'Bellhollow', blurb: 'A bell-town in a dip of the moor. The great bell rings every hour so the living can walk home by it',
      layout: { set: ['church_blue', 'home_a_green', 'home_b_green', 'tavern_green', 'tower_a_blue', 'home_a_green'], smithy: 'tavern_green', flags: ['flag_blue'] } },
    maps: [
      { id: 'greyfen', name: 'The Grey Fen', blurb: 'Fog, water, rushes, and footprints that do not go anywhere', roster: { wisp: 4, boghound: 3, mistwalker: 2 } },
      { id: 'standingstones', name: 'The Standing Stones', blurb: 'A ring of stones older than the moor. Some of them were not here yesterday', roster: { stonesleeper: 2, wisp: 3, barrowknight: 2, boghound: 2 } },
      { id: 'whisperbog', name: 'The Whispering Bog', blurb: 'The fog is thickest here, and it speaks in voices you almost know', roster: { mistwalker: 4, wisp: 3, boghound: 2 } },
      { id: 'barrow', name: 'The Sunken Barrow', blurb: 'An old king\'s grave, sunk into the moor, its door open', roster: { barrowknight: 4, stonesleeper: 2, mistwalker: 2, wisp: 2 },
        lair: ['barrowheart', 'The Barrow\'s Heart', 'At the bottom of the grave, a voice that knows your name'], boss: 'namecaller' },
    ],
    star: { id: 'lanternmire', name: 'The Lantern Mire', at: [84, 50], from: 2, off: 15, light: 35, blurb: 'A lamp hangs over every grave out here. No one has ever seen them lit, or seen them out', roster: { mistwalker: 3, wisp: 3, barrowknight: 3 } }, // (2.57.0) where the star's light still falls (starlit.js)
    npcs: {
      bh_maud: { name: 'Mother Maud', role: 'Bell-ringer', look: { robe: 0x3a3a4a, trim: 0xa8d8c0, hair: 0xe8e8e0, scale: 0.95 },
        greet: "Hush, now. It's nearly the hour.\n\n...There. Did you hear it? That's the Long Bell. Every hour, night and day, for three hundred years. Out on the moor, the fog says things in voices you love. The bell's the only voice it can't copy.",
        idle: "Nearly the hour. Always nearly the hour." },
      bh_oswin: { name: 'Oswin', role: 'Moor-guide', look: { robe: 0x4a4a3a, trim: 0xd8c890, hair: 0x6a5a4a, scale: 1.03 },
        greet: "You'll want a guide. Everyone wants a guide once. I'll tell you what I tell them: walk towards the bell. Never towards a voice. However much you want to.\n\nMy brother walked towards a voice. That was eleven years ago.",
        idle: "Walk to the bell. Never to a voice." },
      bh_nell: { name: 'Nell', role: 'Lamp-girl, grown', look: { robe: 0x5a3a3a, trim: 0xe8c890, hair: 0xc8783a, scale: 0.98 },
        greet: "I carry the lamps out to the stones each dusk. Have done since I was small.\n\nThe stones move. Don't let anyone tell you they don't. I count them every night. Forty-one, for years. Last night, forty-six.",
        idle: "Forty-six. I counted twice." },
      bh_cob: { name: 'Cob', role: 'Potion Shop', provisioner: true, look: { robe: 0x3a4a3a, trim: 0xc8c0a0, hair: 0x2a2a2a, scale: 1.06 },
        greet: "Wax for your ears, if you want my advice. Doesn't stop the voices, but it muffles them. And bread. And blades. Mostly people buy the wax.",
        idle: "Wax, bread, blades. In that order, usually." },
    },
    quests: {
      vm_letter: { giver: 'wren', from: 100, name: 'A Letter from Veilmoor', goal: { reach: 'bellhollow' },
        offer: "This one is from Mother Maud, the bell-ringer at Bellhollow, out on Veilmoor. I haven't heard from her since I was a girl.\n\nShe says the bell isn't loud enough any more, because the fog has learned something new. She doesn't say what. She just says \"come\".",
        done: "Can you hear the Long Bell? Then you're close enough to be safe.\n\nHere. If you get lost, walk towards the bell, love.",
        reward: { exp: 0.15, gold: 4000 } },
      vm_lights: { giver: 'bh_oswin', from: 100, name: 'Moor-Lights', goal: { kill: 12, enemy: 'wisp', map: 'greyfen' }, twist: { kind: 'parry', n: 2 },
        offer: "The moor-lights have come in close. They used to stay out on the deep fen; now they're bobbing at the edge of town, and the youngsters want to follow them.\n\nTwelve put out. They'll throw a light at you that follows. Turn it back, twice, and you'll understand how they work.",
        done: "Edge of town's dark again. Good dark. Bell-dark.\n\nHere: guide's fee, for once paid to someone else.",
        reward: { exp: 0.3, gold: 6000, item: 5, dust: 6 } },
      vm_stones: { giver: 'bh_nell', from: 104, after: 'vm_lights', name: 'Forty-Six', goal: { reach: 'standingstones' },
        offer: "Go out to the Standing Stones and count them. Please. Not because I think I'm wrong. Because I know I'm not, and I need someone else to know it too.",
        done: "Forty-six, and two of them breathing? Sleepers. Mother Maud's told stories.\n\nThank you. Here.",
        reward: { exp: 0.2, gold: 5000 } },
      vm_sleepers: { giver: 'bh_maud', from: 106, name: 'The Sleepers Wake', goal: { kill: 14, map: 'standingstones' }, twist: { kind: 'leader', name: 'The Forty-First Stone', affix: 'shielded' },
        offer: "When the moor was young, the old folk put the barrow-king's knights to sleep in stone, standing in a ring. That's what the Stones are. And the ring's been getting bigger.\n\nSomething down in the barrow is waking them. Fourteen of whatever's walking out there, and the eldest of them leading: the forty-first stone, Nell calls it.",
        done: "The ring's quiet. Nell counts forty-one again.\n\nBut they were woken. Something called them. Here, bell-money.",
        reward: { exp: 0.3, gold: 6500, item: 5, dust: 6 } },
      vm_voices: { giver: 'bh_oswin', from: 110, after: 'vm_stones', name: 'Never Towards a Voice', goal: { kill: 15, enemy: 'mistwalker', map: 'whisperbog' }, twist: { kind: 'streak', k: 4, gap: 8 },
        offer: "The Whispering Bog. That's where my brother went.\n\nThe fog there takes shape now. Mist-walkers. They speak in voices, and the voices are getting closer to town each night. Fifteen of them, quick, before they gather.\n\nIf one of them speaks in my brother's voice... no. Don't tell me if one does.",
        done: "Fifteen. The bog's quieter.\n\n...Did one? No, I said don't tell me. Here.",
        reward: { exp: 0.3, gold: 7000, item: 5, dust: 6 } },
      vm_barrow: { giver: 'bh_maud', from: 114, after: 'vm_voices', name: 'The Open Barrow', goal: { reach: 'barrow' },
        offer: "The barrow's door is open. It was sealed with the first bell, three hundred years ago, the bell before this one.\n\nGo and look. Walk to the bell when you come back. You'll hear it all the way.",
        done: "Open, and the voice is at the bottom. It called you by name, didn't it.\n\nIt calls everyone by name. Here.",
        reward: { exp: 0.2, gold: 6000 } },
      vm_name: { giver: 'bh_maud', from: 115, after: 'vm_barrow', name: 'The One Who Calls', goal: { boss: 'namecaller' },
        offer: "The barrow-king's widow wished, the night he died, to hear his voice once more. Just once.\n\nThe moor heard. It's been speaking in voices ever since, everyone's voices, trying to find the one she wanted. It's never found it. It's still looking. It's down there now, and it's grown.\n\nYou'll hear your own people in it. Walk towards the bell.",
        done: "The fog's thinning. I can see the stones from the tower for the first time in my life.\n\nOswin went out to the bog at dawn. He came back. He said the fog was only fog.\n\nGo on, then, if you're going. They say there's a lake where folk see the people they might have been. And bones in the east, big as hills. Wren will know.",
        reward: { exp: 0.4, gold: 12000, item: 6, dust: 12 } },
      vm_hounds: { giver: 'bh_nell', from: 115, name: 'The Barrow Hounds', goal: { kill: 15, map: 'barrow' }, twist: { kind: 'many', n: 2, k: 3 },
        offer: "Things come out of the barrow at dusk, when I'm carrying the lamps. Knights, hounds. They take the lamps.\n\nFifteen of them, and get three at a time if you can, they come in threes. I'd like to finish my round tonight.",
        done: "All my lamps lit, all forty-one stones. Thank you.\n\nHere. It's not much. Lamp-girls don't get much.",
        reward: { exp: 0.3, gold: 8000, item: 5, dust: 8 } },
    },
    signs: {
      vm_z1: { map: 'lanternmire', spot: 'in', title: "The lamplighter's book", text: 'A book in an oilskin bag, a line for every lamp. The last hundred pages all say the same: found it lit. Did not light it.' },
      vm_z2: { map: 'lanternmire', spot: 'out', title: 'A grave with no name', text: 'A lamp, a stone, and no name on the stone. Somebody has left a chair beside it. The seat is dry, on a moor where nothing is dry.' },
      vm_s1: { map: 'greyfen', title: 'Footprints', text: "Footprints in the mud, going out onto the fen. No footprints coming back.\n\nBeside them, scratched on a stone: WALK TO THE BELL." },
      vm_s2: { map: 'barrow', title: 'Writing on the door', text: "Old letters, cut deep: HERE LIES ALDRIC, KING OF THE MOOR. HIS QUEEN ASKED TO HEAR HIM ONCE MORE.\n\nAnd under it, newer, scratched with something sharp: SHE IS STILL ASKING." },
      vm_t1: { map: 'bellhollow', spot: [9.4, 2.7], title: "The ringers' roll", text: "A roll of names on the bell-tower door, three hundred years of them, one ringer after another. Every ringer rang the hour without a miss. The current one is MAUD." },
      vm_t2: { map: 'bellhollow', spot: [-9.6, 3.6], title: "A jar of wax", text: "A jar of soft wax by the well, with a sign: FOR YOUR EARS, IF YOU NEED IT. TAKE WHAT YOU LIKE. It is nearly empty." },
      vm_s3: { map: 'standingstones', spot: 'in', title: "A counting stone", text: "A flat stone with forty-one lines scratched in it, and five newer lines, fainter, as if someone hoped they would not count." },
      vm_s4: { map: 'whisperbog', spot: 'out', title: "A lantern on a pole", text: "A lantern on a pole in the middle of the bog, still lit. Tied to the pole: a strip of cloth, and on it, in a careful hand: for Edmund. walk to this. it's not a voice." },
      vm_s5: { map: 'greyfen', spot: 'out', title: "A bell rope", text: "A bell rope, tied to a post in the fen, going off into the fog. Pull it and far away, very faint, a bell answers. Nobody knows which bell." },
      vm_s6: { map: 'standingstones', spot: 'out', title: "A stone with a face", text: "One stone has a face, worn soft by rain. The moor-folk say it was a man who stood still too long listening. They say it kindly." },
      vm_s7: { map: 'whisperbog', spot: 'in', title: "A child's boot", text: "A small boot at the edge of the bog, set neatly beside the path, toes pointing home. Someone puts it back each time the bog takes it." },
      vm_s8: { map: 'barrow', spot: 'out', title: "Grave goods", text: "An old king's things, left where they were laid: a cup, a comb, a horn for calling. The horn has been blown recently. The mouthpiece is still wet." },
    },
    bossLines: {
      intro: 'There you are. I knew your step.', yourname: 'Come here. I said come here.', bellwhisper: 'Is this the voice? Is this one?',
      fogbank: 'Stay in the fog with me. It is warm in the fog.', low: 'Which voice did she want? Which one?', death: 'Aldric...',
    },
  },

  ironroot: {
    name: 'Ironroot Mines', land: 'A mining town and its tunnels, and an older star the miners dug up', art: 'land_ridge', at: [52, 50], from: 120,
    theme: 'mine', song: 'ridge',
    town: { id: 'lampshaft', name: 'Lampshaft', blurb: 'A mining town built down the side of the first shaft. Rails, winches, and lamps that never go out',
      layout: { set: ['mine_red', 'home_a_red', 'blacksmith_red', 'home_b_red', 'barracks_red', 'lumbermill_red'], smithy: 'blacksmith_red', flags: ['flag_red'] } },
    maps: [
      { id: 'slagterrace', name: 'The Slag Terraces', blurb: 'Steps of spoil and slag, still warm, down to the mine mouths', roster: { slagborn: 3, orecrawler: 3, lampthief: 2 } },
      { id: 'railtunnels', name: 'The Rail Tunnels', blurb: 'Carts, rails, and the sound of something heavy coming down the line', roster: { railgolem: 2, orecrawler: 3, tunnelbat: 2, lampthief: 2 } },
      { id: 'glittervein', name: 'The Glittering Vein', blurb: 'A seam of ore that glows. It did not glow before they found the star', roster: { orecrawler: 3, slagborn: 3, tunnelbat: 2, lampthief: 2 } },
      { id: 'oldstar', name: 'The Old Star', blurb: 'A cavern round a black stone that fell before there were people to see it', roster: { railgolem: 3, slagborn: 3, tunnelbat: 2, orecrawler: 2 },
        lair: ['starbed', 'The Star\'s Bed', 'Where the black stone lies, and dreams'], boss: 'stareater' },
    ],
    star: { id: 'starseam', name: 'The Star Seam', at: [70, 14], from: 1, off: 5, light: 40, blurb: 'The miners dug towards the light and stopped when it began to dig towards them', roster: { orecrawler: 3, railgolem: 2, slagborn: 3 } }, // (2.57.0) where the star's light still falls (starlit.js)
    npcs: {
      ls_greta: { name: 'Greta Ironhand', role: 'Mine-captain', look: { robe: 0x4a3a2a, trim: 0xffb040, hair: 0x8a3a1a, scale: 1.06 },
        greet: "Helmet. No? Then mind your head; the tunnels don't.\n\nLampshaft's been mining Ironroot since before the road. Iron, copper, a bit of silver. Then last spring we broke into a cavern nobody knew was there, and there was a stone in it. Black as the bottom of a well. Warm.",
        idle: "Shift's down. Lamps are lit. Mind your head." },
      ls_peck: { name: 'Old Peck', role: 'Retired hewer', look: { robe: 0x3a3a3a, trim: 0xa8a8a8, hair: 0xd8d8d8, scale: 0.96 },
        greet: "Fifty years under. You want to know about the black stone, I'll tell you what I told the captain: we should've left it.\n\nYour star, the one up on the mountain, that fell nineteen years back. This one's the same kind. Only it came down so long ago the rock grew over it.",
        idle: "Should've left it. Should've left it." },
      ls_wick: { name: 'Wick', role: 'Lamp-keeper', look: { robe: 0x2a2a3a, trim: 0xffd27a, hair: 0x3a2a1a, scale: 1.0 },
        greet: "I keep the lamps. Every lamp in Lampshaft, every lamp down every shaft. Four hundred and twelve.\n\nSomeone's taking them. And down near the Old Star, the lamps go dim on their own, like the dark's drinking them.",
        idle: "Four hundred and twelve. Three hundred and ninety, now." },
      ls_hob: { name: 'Hob', role: 'Potion Shop', provisioner: true, look: { robe: 0x4a3a2a, trim: 0xc89a5a, hair: 0x1a1a1a, scale: 1.08 },
        greet: "Picks, rope, lamp-oil, and things for what bites back. Down here, that's most things.",
        idle: "Mind the carts. They don't stop for anyone." },
    },
    quests: {
      ir_letter: { giver: 'wren', from: 120, name: 'A Letter from the Mines', goal: { reach: 'lampshaft' },
        offer: "Greta Ironhand is the captain of the mine at Lampshaft. She doesn't waste words.\n\n\"Found a star. Older than yours. It is dreaming, and the mine is listening. Send someone who has met a star.\" That's the whole letter. Well, you have met a star, love.",
        done: "You're at Lampshaft. Greta will have you down a mine shaft by supper.\n\nHere. Mind your head.",
        reward: { exp: 0.15, gold: 6000 } },
      ir_slag: { giver: 'ls_greta', from: 120, name: 'Warm Slag', goal: { kill: 12, enemy: 'slagborn', map: 'slagterrace' }, twist: { kind: 'leader', name: 'The Pour', affix: 'volatile' },
        offer: "The slag's got up. I'm not making that sound better than it is. The spoil heaps from the smelter have been getting up and walking about, hot.\n\nTwelve of them, and there's a big one, still running at the seams. My lads call it the Pour. Mind it doesn't burst on you.",
        done: "Terraces are cooling. I can get the carts down again.\n\nCaptain's pay. Don't tell the lads it's more than theirs.",
        reward: { exp: 0.3, gold: 9000, item: 5, dust: 8 } },
      ir_rails: { giver: 'ls_greta', from: 124, after: 'ir_slag', name: 'Down the Line', goal: { reach: 'railtunnels' },
        offer: "The Rail Tunnels run from here to the Old Star. Nobody's been down the line in a fortnight: carts come up on their own, full of ore nobody dug.\n\nGo down and see what's loading them.",
        done: "Golems. Made of the carts and the rails. Loading ore.\n\nThe mine's mining itself. Here.",
        reward: { exp: 0.2, gold: 7000 } },
      ir_lamps: { giver: 'ls_wick', from: 126, name: 'The Lamp-Thieves', goal: { kill: 14, enemy: 'lampthief', map: 'railtunnels' }, twist: { kind: 'thief', name: 'The Snuffer' },
        offer: "Something's taking my lamps. Small, quick, dark, and they don't like light. They take a lamp and put it out and leave it in the black.\n\nFourteen. And there's one carrying a whole sack of my lamps somewhere. Bring the sack back, please. Each of those has a name on it.",
        done: "My lamps. Every one, and the names still on them.\n\nThree hundred and ninety-two. Here. Lamp-keeper's wage. It's honest.",
        reward: { exp: 0.3, gold: 9500, item: 5, dust: 8 } },
      ir_vein: { giver: 'ls_peck', from: 130, after: 'ir_rails', name: 'The Glittering Vein', goal: { kill: 15, map: 'glittervein' }, twist: { kind: 'streak', k: 4, gap: 8 },
        offer: "The vein glows now. Nobody'll go near it. And what lives in it has come out of the rock: crawlers with ore for shells, bats that scream like a saw.\n\nFifteen of them, fast. They come out of the walls when you're slow.",
        done: "The vein's still glowing. But it's quiet.\n\nI've worked a lot of seams. I\'ve never seen one dream before. Here.",
        reward: { exp: 0.3, gold: 10000, item: 5, dust: 8 } },
      ir_star: { giver: 'ls_greta', from: 134, after: 'ir_vein', name: 'The Old Star', goal: { reach: 'oldstar' },
        offer: "All of it comes from the same place. Go down to the Old Star. See the stone. Come back and tell me if Peck's right.",
        done: "It wished. A long time ago, when it fell, it wished. Peck says it wished to shine again.\n\nAnd the mine's been trying to make it shine. Here.",
        reward: { exp: 0.2, gold: 9000 } },
      ir_eater: { giver: 'ls_peck', from: 135, after: 'ir_star', name: 'The Star-Eater', goal: { boss: 'stareater' },
        offer: "It's eating the light. That's what's happening to Wick's lamps. It wished to shine, and nobody ever told it no, and it's been eating light ever since to try.\n\nIt's awake now. Put it back to sleep, or put it out. Fifty years under, and I've never asked anyone to do a thing like that.",
        done: "The lamps are bright. All the way down. Wick cried.\n\nIt's just a stone now. Cold. We'll seal the cavern.\n\nIf you're going on: east of here's a stair the monks say goes up into the sky, and past it, bones like hills. Wren will know.",
        reward: { exp: 0.4, gold: 18000, item: 6, dust: 16 } },
      ir_golems: { giver: 'ls_wick', from: 135, name: 'Runaway Carts', goal: { kill: 15, enemy: 'railgolem', map: 'oldstar' }, twist: { kind: 'riposte', n: 2 },
        offer: "The rail-golems near the Old Star have started coming up the line with nothing in their carts. Just coming.\n\nFifteen of them, before one reaches the town. When they swing, turn it and hit back: they're slow to recover. Twice, to be sure.",
        done: "The line's clear. The carts are just carts.\n\nHere. And a lamp, from me. Keep it lit.",
        reward: { exp: 0.3, gold: 12000, item: 5, dust: 10 } },
    },
    signs: {
      ir_z1: { map: 'starseam', spot: 'in', title: "A foreman's chalk line", text: 'A line across the rock in chalk: DIG NO FURTHER. The rock on the far side has been cut away from behind, very neatly, right up to the line.' },
      ir_z2: { map: 'starseam', spot: 'out', title: 'Two lunch pails', text: 'Two pails on a ledge, side by side. One holds bread gone to stone. The other holds a bit of the seam, wrapped in a clean cloth, the way you would keep a slice for a friend.' },
      ir_s1: { map: 'slagterrace', title: 'A shift board', text: "SHIFT BOARD. Day: Greta, Tam, Hilde, Ro. Night: Peck, Joss, Ada.\n\nUnder NIGHT, in chalk, someone has added a fourth name, and rubbed it out, and added it again." },
      ir_s2: { map: 'oldstar', title: 'A miner\'s note', text: "\"Found it at the end of the new drift. Black, round, warm as a hand. When I put my lamp near it the lamp went dim, and the stone went... not bright. Hopeful.\n\nI took my lamp away. I think it was sorry.\"" },
      ir_t1: { map: 'lampshaft', spot: [9.4, 2.7], title: "The lamp board", text: "Four hundred and twelve hooks, a name above each. A lamp on most of them. Twenty-two are empty, and Wick has written NOT FORGOTTEN under every one." },
      ir_t2: { map: 'lampshaft', spot: [-9.6, 3.6], title: "A canary's cage", text: "An empty canary cage by the mine office, its door open. A note on it: she flew in the end. she always told us first." },
      ir_s3: { map: 'railtunnels', spot: 'out', title: "A cart full of ore", text: "A cart, brim-full of good ore, on a siding nobody uses. Nobody dug it. On its side someone has chalked: NOT OURS. DON'T TOUCH." },
      ir_s4: { map: 'glittervein', spot: 'in', title: "Hand-prints", text: "Hand-prints in the glowing rock, as if someone pressed both palms flat to warm them. The rock remembers the shape. It is warmer there." },
      ir_s5: { map: 'slagterrace', spot: 'out', title: "A pick on a peg", text: "A miner's pick on a peg by the steps, its handle worn to the shape of one pair of hands. A tag on it: KEPT FOR ROSA. SHE'LL WANT IT." },
      ir_s6: { map: 'railtunnels', spot: 'in', title: "A chalk arrow", text: "Chalk arrows on the tunnel wall, all pointing out. Older ones, under them, rubbed out, pointed in, towards the star." },
      ir_s7: { map: 'glittervein', spot: 'out', title: "The foreman's warning", text: "A board nailed across a side-tunnel: DON'T DIG TOWARDS IT. IT LIKES BEING DUG TOWARDS. Someone has dug round the board." },
      ir_s8: { map: 'oldstar', spot: 'out', title: "A ring of lamps", text: "Lamps set in a ring round the black stone, every one burned down to nothing. Some of the miners came down here to keep it company." },
    },
    bossLines: {
      intro: 'Light. You brought light.', oldlight: 'I shone once. Before you. Before anyone.', cavein: 'Down. Everything comes down.',
      swallowlight: 'Give it to me. Give me your light.', low: 'Not yet. I have not shone yet.', death: 'Dark... it was always going to be dark.',
    },
  },

  mirrorlake: {
    name: 'Mirrorlake', land: 'A lake so still that reflections step out of it and walk', art: 'land_frost', at: [56, 16], from: 120,
    theme: 'mirror', song: 'frost',
    town: { id: 'stiltwater', name: 'Stiltwater', blurb: 'A town on stilts over the shallows. Nobody here looks down, and every mirror is covered',
      layout: { set: ['home_a_blue', 'tavern_blue', 'home_b_blue', 'church_blue', 'home_a_blue', 'market_blue'], smithy: 'tavern_blue', flags: ['flag_blue'] } },
    maps: [
      { id: 'glassreed', name: 'Glassreed Shore', blurb: 'Reeds stiff with frost, and the lake beyond, flat as a pane', roster: { reedwife: 3, strider: 3, heron: 2 } },
      { id: 'stillwater', name: 'The Still Water', blurb: 'Out on the ice. Under your feet, someone walks upside down, keeping pace', roster: { reflection: 3, iceglass: 2, strider: 2, heron: 2 } },
      { id: 'heronisle', name: 'The Isle of Herons', blurb: 'An island of white birds that stand very still and watch', roster: { heron: 4, reedwife: 2, strider: 3 } },
      { id: 'underlake', name: 'Beneath the Reflection', blurb: 'Down through the mirror, into the world the lake keeps: everything the wrong way round', roster: { reflection: 4, iceglass: 3, heron: 2 },
        lair: ['deepmirror', 'The Deep Mirror', 'At the bottom of the lake, the one you did not become'], boss: 'otherself' },
    ],
    star: { id: 'secondsky', name: 'The Second Sky', at: [60, 55], from: 2, off: 10, light: 45, blurb: 'Ice so clear the stars look nearer below than above. Walk softly', roster: { reflection: 4, iceglass: 3, heron: 2 } }, // (2.57.0) where the star's light still falls (starlit.js)
    npcs: {
      st_ilka: { name: 'Ilka', role: 'Mirror-warden', look: { robe: 0x2a3a5a, trim: 0xd8e8ff, hair: 0xe8e8f0, scale: 0.98 },
        greet: "Don't look at the water. I'm sorry, it's the first thing we say to everyone.\n\nThe lake keeps reflections. All of them: every face that ever looked into it. And since the star fell, they don't stay in.",
        idle: "Eyes up. Always eyes up, here." },
      st_jory: { name: 'Jory', role: 'Fisher', look: { robe: 0x3a4a3a, trim: 0xa8c8d8, hair: 0x5a3a2a, scale: 1.03 },
        greet: "Fish through the ice, mostly. Fish don't have reflections, did you know that? Strange things, fish.\n\nI met myself on the ice last week. He had a wife and two little ones. I never married. He looked very happy.",
        idle: "Ice is thick. Line's down. Don't look down." },
      st_vesna: { name: 'Vesna', role: 'Glass-blower', look: { robe: 0x5a3a5a, trim: 0xffd8a0, hair: 0x2a1a2a, scale: 1.0 },
        greet: "I make the covers for the mirrors. Frosted glass. You can see light through it, but not yourself.\n\nThe Herons know something. They stand out on their isle and watch the water all day, and they never look at their own reflections. Never.",
        idle: "Frosted, every pane. Can't be too careful." },
      st_tam: { name: 'Tam', role: 'Potion Shop', provisioner: true, look: { robe: 0x3a3a4a, trim: 0xc8d0e0, hair: 0x8a6a3a, scale: 1.02 },
        greet: "Warm things, sharp things, and frosted spectacles if you're squeamish about your own face. You'd be surprised who buys those.",
        idle: "Spectacles half off today. Nobody's buying. Can't think why." },
    },
    quests: {
      ml_letter: { giver: 'wren', from: 120, name: 'A Letter from Mirrorlake', goal: { reach: 'stiltwater' },
        offer: "Ilka at Stiltwater says that people's reflections are walking about. They meet themselves out on the ice: the person they would have been, if they'd chosen differently.\n\nShe says that most of them are kind. A few aren't, and those ones are getting braver.",
        done: "You're in Stiltwater. Don't look down at the water, love. I mean it.\n\nHere.",
        reward: { exp: 0.15, gold: 6000 } },
      ml_reeds: { giver: 'st_jory', from: 120, name: 'Thin Ice', goal: { kill: 12, map: 'glassreed' }, twist: { kind: 'leader', name: 'The Long-Leg', affix: 'swift' },
        offer: "We can't get to the fishing holes. Striders on the shore, reedwives in the rushes, and they've a leader now: a strider so long in the leg it steps over the reeds.\n\nTwelve, and the Long-Leg. I'll fish you supper.",
        done: "Fishing holes are open! Supper's on me.\n\nWell. Coin's on me too. Here.",
        reward: { exp: 0.3, gold: 9000, item: 5, dust: 8 } },
      ml_ice: { giver: 'st_ilka', from: 124, after: 'ml_reeds', name: 'Out on the Still Water', goal: { reach: 'stillwater' },
        offer: "Walk out onto the Still Water. You'll see someone under the ice, keeping step with you. Don't stop. Don't look them in the eye.\n\nCome back and tell me if they followed you to the edge. They've started following.",
        done: "To the edge? And then they stood up out of the ice.\n\nIt's getting worse. Here.",
        reward: { exp: 0.2, gold: 7000 } },
      ml_selves: { giver: 'st_ilka', from: 126, name: 'The Ones Who Walked Out', goal: { kill: 14, enemy: 'reflection', map: 'stillwater' }, twist: { kind: 'parry', n: 3 },
        offer: "The unkind ones are walking towards town. They're not wicked, I don't think. They're just what we'd have been if we'd been unkind.\n\nFourteen of them, back into the water. They fight like you fight. They'll mirror you. Turn their blows aside, three times, and you'll see the trick of it.",
        done: "Fourteen. And did you see? When they break, they smile.\n\nI think they were glad to go back. Here.",
        reward: { exp: 0.3, gold: 9500, item: 5, dust: 8 } },
      ml_herons: { giver: 'st_vesna', from: 130, after: 'ml_ice', name: 'What the Herons Watch', goal: { kill: 15, enemy: 'heron', map: 'heronisle' }, twist: { kind: 'streak', k: 4, gap: 8 },
        offer: "The herons on the Isle aren't herons. They're what's left of the lake's old wardens, who stood and watched the water so nothing came up.\n\nSomething's come up anyway, and they've turned to it. They spear anyone who comes near. Fifteen, quick, before they wheel round on you.",
        done: "The Isle's still. And the water around it... there's a shape, way down. A person, standing.\n\nVesna's frosting every pane she has. Here.",
        reward: { exp: 0.3, gold: 10000, item: 5, dust: 8 } },
      ml_under: { giver: 'st_ilka', from: 134, after: 'ml_herons', name: 'Through the Mirror', goal: { reach: 'underlake' },
        offer: "There's a way down. Through the water, into where the reflections live. The old wardens used it.\n\nYou'll see everything the wrong way round. Keep your left hand on your sword; it'll feel like your right. Go and find what's standing at the bottom.",
        done: "It's you. At the bottom of the lake.\n\nOf course it is. It always is. Here.",
        reward: { exp: 0.2, gold: 9000 } },
      ml_other: { giver: 'st_ilka', from: 135, after: 'ml_under', name: 'The One You Did Not Become', goal: { boss: 'otherself' },
        offer: "When the star fell, every reflection in the lake wished the same thing: to be real. Just once, to be the one who chose.\n\nThe strongest of them is yours. Everything you didn't do, every road you didn't take, in one shape, wanting your place.\n\nYou can beat it. You're the one who chose. That's the whole of it.",
        done: "The lake's still. Properly still. I looked in it this morning and saw only me.\n\nWe'll take the covers off the mirrors. Not all at once.\n\nGoing on? East, there's a stair the monks climb, and bones like hills beyond. Wren will know.",
        reward: { exp: 0.4, gold: 18000, item: 6, dust: 16 } },
      ml_glass: { giver: 'st_vesna', from: 135, name: 'Ice That Walks', goal: { kill: 15, enemy: 'iceglass', map: 'underlake' }, twist: { kind: 'many', n: 2, k: 3 },
        offer: "Down under the reflection, the ice has started walking too: shards of it, shaped like the town's broken mirrors. Every mirror anyone ever broke here, I think.\n\nFifteen, and three at a time if you can manage. Seven years' bad luck each, the saying goes. Let's not.",
        done: "Fifteen, and I've not had a bit of bad luck all day. Here.",
        reward: { exp: 0.3, gold: 12000, item: 5, dust: 10 } },
    },
    signs: {
      ml_z1: { map: 'secondsky', spot: 'in', title: 'A chart, pinned under a stone', text: 'A star chart, drawn looking down. Every star in it is where it should be but one. Beside that one the astronomer has written: moved when I moved.' },
      ml_z2: { map: 'secondsky', spot: 'out', title: 'Skate marks', text: 'Two lines cut in the ice, side by side, as far as you can see. Halfway along they become one line. Neither of them stops.' },
      ml_s1: { map: 'glassreed', title: 'A covered mirror', text: "A hand-mirror in the reeds, wrapped tight in cloth. Tied to it, a tag: NOT YET." },
      ml_s2: { map: 'underlake', title: 'Writing backwards', text: "Words cut into the ice, backwards, so they read right from above:\n\n\"I WOULD HAVE STAYED.\"" },
      ml_t1: { map: 'stiltwater', spot: [9.4, 2.7], title: "A covered mirror", text: "The town mirror, wrapped in frosted glass. Tied to its frame, dozens of little tags, one for each person in town. Most say not today. One says I'm ready. It is not signed." },
      ml_t2: { map: 'stiltwater', spot: [-9.6, 3.6], title: "The fishers' tally", text: "Fish caught this winter, by name. And beside some names, a second tally, in a different hand: times met myself on the ice." },
      ml_s3: { map: 'stillwater', spot: 'in', title: "Footprints that meet", text: "Two lines of footprints in the frost, one on the ice and one, faint, under it. They walk side by side the whole way across. At the far edge, the top ones stop and the bottom ones go on." },
      ml_s4: { map: 'heronisle', spot: 'out', title: "A warden's staff", text: "A tall staff driven into the island, wrapped in white feathers. Carved down it, old letters: WE WATCH SO NO ONE HAS TO. The carving stops halfway down." },
      ml_s5: { map: 'glassreed', spot: 'out', title: "A skating mark", text: "A long curve cut in the ice by a skater, round and round in rings. In the middle, where the rings end, the ice is clear as glass and very deep." },
      ml_s6: { map: 'stillwater', spot: 'out', title: "A fishing hole", text: "A hole cut in the ice with a line down it. Tied to the line, instead of a hook, a little note. The note is gone. The line still twitches." },
      ml_s7: { map: 'heronisle', spot: 'in', title: "A feather wall", text: "A wall of white feathers, pushed one by one into the mud. The herons do it. Nobody taught them. It goes all the way round the island." },
      ml_s8: { map: 'underlake', spot: 'out', title: "A reversed sign", text: "A town sign, the wrong way round: RETAWTLITS. Beside it, in the right way round, someone has added: HOME? and crossed it out." },
    },
    bossLines: {
      intro: 'Hello. I have been waiting where you left me.', mirrorcage: 'Stay. Stay, the way I would have.', stillsurface: 'Look at me. Look.',
      whatifs: 'Every road. All of them mine.', low: 'You chose. You always choose.', death: 'Then go. Be the one who went.',
    },
  },

  gildedruin: {
    name: 'The Gilded Ruin', land: 'The drowned palace of a king who wished that nothing he loved would ever be lost', art: 'land_asterfell', at: [70, 40], from: 120,
    theme: 'gilded', song: 'asterfell',
    town: { id: 'tarnish', name: 'Tarnish', blurb: 'A salvagers\' camp on the palace roofs that still stand above the water. Everything here is gold, and nobody is rich',
      layout: { set: ['market_yellow', 'home_a_yellow', 'tavern_yellow', 'home_b_yellow', 'tower_a_yellow', 'market_red'], smithy: 'market_yellow', flags: ['flag_yellow', 'flag_red'] } },
    maps: [
      { id: 'goldshallows', name: 'The Gold Shallows', blurb: 'Gilded coins in the shallows, too many to be real', roster: { coinback: 4, courtier: 3, goldleech: 2 } },
      { id: 'floodedvaults', name: 'The Flooded Vaults', blurb: 'The treasury, under the water, its doors standing open', roster: { vaultgolem: 2, goldleech: 3, coinback: 3 } },
      { id: 'hallofcoins', name: 'The Hall of Coins', blurb: 'A great hall paved with faces of gold: courtiers, servants, a dog', roster: { giltknight: 3, courtier: 3, coinback: 2, goldleech: 2 } },
      { id: 'drownedthrone', name: 'The Drowned Throne', blurb: 'The throne room, half under the sea. The king is still sitting', roster: { giltknight: 3, vaultgolem: 2, courtier: 3, goldleech: 2 },
        lair: ['goldenhour', 'The Golden Hour', 'Where the king keeps everything he ever loved'], boss: 'aurel' },
    ],
    star: { id: 'sunkendome', name: 'The Sunken Dome', at: [52, 53], from: 2, off: 15, light: 50, blurb: "The king's star-watchers kept count here. The sea took the roof, and they went on counting", roster: { giltknight: 3, vaultgolem: 2, courtier: 3 } }, // (2.57.0) where the star's light still falls (starlit.js)
    npcs: {
      tn_marek: { name: 'Marek', role: 'Salvage-boss', look: { robe: 0x5a4a2a, trim: 0xffd24a, hair: 0x2a1a1a, scale: 1.05 },
        greet: "Welcome to Tarnish. Mind the gold, it's slippery.\n\nWe dive for it. The whole palace went gold the day the king made his wish, and then the sea came up to take it. Every coin you see down there was something once. We try not to think about what.",
        idle: "Tide's low. Divers are down. Don't touch the shiny ones." },
      tn_sabine: { name: 'Sabine', role: 'Once a court lady', look: { robe: 0x6a2a3a, trim: 0xffd27a, hair: 0xe8e0d0, scale: 0.97 },
        greet: "I was nine when the king made his wish. My mother was his seamstress.\n\nI was in the garden. Everyone indoors went gold. I've been eighty years on these roofs, looking down at her.",
        idle: "She's on the third floor, by the window. Still sewing." },
      tn_bastian: { name: 'Bastian', role: 'Diver', look: { robe: 0x2a4a5a, trim: 0xc8a050, hair: 0xc89a5a, scale: 1.04 },
        greet: "Best diver in Tarnish, ask anyone. Ask Marek, he'll grumble but he'll say it.\n\nSomething's changed down there. The gold's moving. Coins that crawl. Knights walking the halls in gilt. And the king's eyes are open.",
        idle: "Lungs like bellows. Don't ask how." },
      tn_pira: { name: 'Pira', role: 'Potion Shop', provisioner: true, look: { robe: 0x4a3a2a, trim: 0xd8b060, hair: 0x3a2a1a, scale: 0.99 },
        greet: "Rope, weights, oil for your joints, and gloves. Always gloves. You never touch the gold bare-handed. That's how the king got everyone.",
        idle: "Gloves. Always gloves." },
    },
    quests: {
      gr_letter: { giver: 'wren', from: 120, name: 'A Letter from Tarnish', goal: { reach: 'tarnish' },
        offer: "This letter smells of the sea. It's from Marek at Tarnish, a camp on the roofs of a drowned palace.\n\nA long time ago, the king there wished that nothing he loved would ever be lost. And it wasn't. It all turned to gold. Marek says that the gold has woken up.",
        done: "You're in Tarnish. Wear gloves, love. Promise me.\n\nHere.",
        reward: { exp: 0.15, gold: 6000 } },
      gr_coins: { giver: 'tn_marek', from: 120, name: 'Coins That Crawl', goal: { kill: 12, enemy: 'coinback', map: 'goldshallows' }, twist: { kind: 'leader', name: 'The Treasurer', affix: 'reflective' },
        offer: "The Shallows are full of coins that crawl. They gather in shells of gold and bite. My divers can't get in.\n\nTwelve, and the big one they gather round. We call it the Treasurer. Mind: it throws back what you throw at it.",
        done: "Divers are going in. And some of them are coming out, which is the important part.\n\nSalvage share. It's gold, but it's ours.",
        reward: { exp: 0.3, gold: 9000, item: 5, dust: 8 } },
      gr_vaults: { giver: 'tn_bastian', from: 124, after: 'gr_coins', name: 'The Open Vaults', goal: { reach: 'floodedvaults' },
        offer: "The treasury doors have opened. They've been shut eighty years; I've tried every one of them.\n\nGo and look. I'd go myself, but something in there sounds like a door walking.",
        done: "A vault-golem. The doors themselves, walking. The king wants his treasure guarded.\n\nHere.",
        reward: { exp: 0.2, gold: 7000 } },
      gr_leeches: { giver: 'tn_bastian', from: 126, /* (2.5.2) from the provisioner: a shop is only a shop */ name: 'Gold-Leeches', goal: { kill: 14, enemy: 'goldleech', map: 'floodedvaults' }, twist: { kind: 'thief', name: 'The Gilder' },
        offer: "Something in the Vaults spits gold that sticks: three of my divers came up with gilded hands, and the gilt's spreading.\n\nFourteen of the leeches. And there's one carrying off a diver's glove, a whole bag of them. Get them back. A glove's the difference between a diver and a statue.",
        done: "All the gloves. And the gilt's coming off my divers' hands. Slowly.\n\nHere. With my thanks. And a spare pair of gloves.",
        reward: { exp: 0.3, gold: 9500, item: 5, dust: 8 } },
      gr_hall: { giver: 'tn_sabine', from: 130, after: 'gr_vaults', name: 'The Hall of Coins', goal: { kill: 15, map: 'hallofcoins' }, twist: { kind: 'streak', k: 4, gap: 8 },
        offer: "The Hall of Coins. Bastian says the floor is faces. It isn't paved with them; they're people, laid down when the floor went gold.\n\nThe knights of the guard are walking it now, gilded, and the courtiers dance. Fifteen, quickly. I want to go down and see my mother before I die, and I'm ninety.",
        done: "Clear? Then I'll go tomorrow. Bastian will carry me.\n\nHere. It was my mother's thimble.",
        reward: { exp: 0.3, gold: 10000, item: 5, dust: 8 } },
      gr_throne: { giver: 'tn_marek', from: 134, after: 'gr_hall', name: 'The King Is Sitting', goal: { reach: 'drownedthrone' },
        offer: "The throne room. Half under the sea. Nobody's been since the day it happened.\n\nBastian swears the king's eyes are open. Go and look. And come back. That's the job: come back.",
        done: "He spoke to you. What did he say?\n\n'Nothing will be lost.' Gods. He still means it. Here.",
        reward: { exp: 0.2, gold: 9000 } },
      gr_aurel: { giver: 'tn_sabine', from: 135, after: 'gr_throne', name: 'Everything He Loved', goal: { boss: 'aurel' },
        offer: "King Aurel loved his court so much he couldn't bear to lose any of it. So he wished that nothing he loved would ever be lost. And it was all kept. In gold.\n\nHe's still keeping it. And he wants more. He'd keep you too, if you let him.\n\nLet them go. Let my mother go. She's been sewing for eighty years.",
        done: "The gold's softening. Marek says it's going back to what it was, slowly, like ice in spring.\n\nI went down this morning. She's sleeping now. Properly sleeping. I sat with her.\n\nGo on, if you're going. The monks' stair is east, and the bones beyond. Wren will know.",
        reward: { exp: 0.4, gold: 18000, item: 6, dust: 16 } },
      gr_knights: { giver: 'tn_bastian', from: 135, name: 'The King\'s Guard', goal: { kill: 15, enemy: 'giltknight', map: 'drownedthrone' }, twist: { kind: 'riposte', n: 2 },
        offer: "The king's guard won't stop. Every time we clear the throne room, they're back by the next tide.\n\nFifteen of them. They're slow behind their shields; let them swing, turn it, answer. Twice.",
        done: "The guard's down. And the throne room's quiet, for once.\n\nHere. Divers' honour.",
        reward: { exp: 0.3, gold: 12000, item: 5, dust: 10 } },
    },
    signs: {
      gr_z1: { map: 'sunkendome', spot: 'in', title: 'The night book', text: "The star-watchers' night book, its pages gone to gold. The last entry can still be read by touch: king asleep at last. Sky clear. Counted them all again, for something to do." },
      gr_z2: { map: 'sunkendome', spot: 'out', title: 'A brass eyepiece', text: 'The eyepiece of a great telescope, green with the sea. Look through it and there is only the dome above, with a hole in it, and one star exactly filling the hole.' },
      gr_s1: { map: 'goldshallows', title: 'A gold coin', text: "A coin, bigger than a palm. On one side, the king's face. On the other, where a coin would have a crest, a little gold dog, curled asleep." },
      gr_s2: { map: 'hallofcoins', title: 'The king\'s decree', text: "BY ORDER OF AUREL, KING: let nothing I love be lost.\n\nBelow, in a smaller hand, the scribe's note: His Majesty did not specify how." },
      gr_t1: { map: 'tarnish', spot: [9.4, 2.7], title: "The divers' rule", text: "Painted big on a gold roof-beam: GLOVES ON. EYES OPEN. COME BACK.\n\nSomeone has added, smaller: and don't look at the faces." },
      gr_t2: { map: 'tarnish', spot: [-9.6, 3.6], title: "A seamstress's needle", text: "A gold needle, pinned to a scrap of cloth on a post, like a flag. The cloth says, in an old lady's hand: MAMA'S. Sabine checks it every morning." },
      gr_s3: { map: 'floodedvaults', spot: 'in', title: "A ledger", text: "The treasury's ledger, gold, every page. The last entry is in a shaking hand: 'Received: one wish. Cost: everything. Balance: kept.'" },
      gr_s4: { map: 'drownedthrone', spot: 'out', title: "A gold dog", text: "A small dog, gold, curled asleep at the foot of the stair to the throne. Someone has laid a scrap of blanket over it, and the sea has not taken it." },
      gr_s5: { map: 'goldshallows', spot: 'out', title: "A beggar's bowl", text: "A gold beggar's bowl in the shallows, full of gold coins. The beggar is gold too, sitting up, looking very surprised." },
      gr_s6: { map: 'floodedvaults', spot: 'out', title: "A vault door", text: "The great vault door, open, and scratched inside it at child height: I WISHED FOR IT TO BE OURS. I DIDN'T MEAN EVERYONE." },
      gr_s7: { map: 'hallofcoins', spot: 'out', title: "A gold dancer", text: "Two gold figures in the middle of a dance, his hand on her waist. Their faces are turned to each other, and they are both laughing." },
      gr_s8: { map: 'drownedthrone', spot: 'in', title: "The court's petitions", text: "A pile of petitions on a gold table, unread, sealed in gold. The top one says only, in a careful hand: Please, my lord, take it back." },
    },
    bossLines: {
      intro: 'Welcome to my court. You may stay forever.', midas: 'Come here. I will keep you safe.', treasury: 'All of it. All of it mine, and kept.',
      decree: 'Nothing I love will be lost!', low: 'I lose nothing. I lose nothing.', death: 'Mother... is that you, in the garden?',
    },
  },

  highcloud: {
    name: 'Highcloud Terraces', land: 'Tea terraces and shrines above the clouds, and a stair the monks say reaches the sky', art: 'land_spire', at: [86, 14], from: 140,
    theme: 'terrace', song: 'spire',
    town: { id: 'mistcup', name: 'Mistcup', blurb: 'A tea village on the highest terrace. Steam from the kettles, steam from the clouds, and you cannot tell which is which',
      layout: { set: ['church_red', 'home_a_red', 'tavern_red', 'home_b_red', 'tower_b_red', 'windmill_red'], smithy: 'tavern_red', flags: ['flag_red'] } },
    maps: [
      { id: 'lowerterraces', name: 'The Lower Terraces', blurb: 'Tea in rows down the mountainside, and kites over every row', roster: { kitehawk: 4, pilgrim: 3, stonelion: 2 } },
      { id: 'thousandsteps', name: 'The Thousand Steps', blurb: 'A shrine-stair cut into the cliff. Each step has a promise carved in it', roster: { stepsentinel: 3, stonelion: 2, pilgrim: 3, cloudwisp: 2 } },
      { id: 'kitewind', name: 'Kite-Wind Ridge', blurb: 'The ridge where the wind is strong enough to fly a person', roster: { kitehawk: 4, cloudwisp: 3, stepsentinel: 2 } },
      { id: 'cloudgate', name: 'The Cloudgate', blurb: 'The top of the stair, where it goes into the cloud and does not come out', roster: { stepsentinel: 3, stonelion: 3, cloudwisp: 2, kitehawk: 2 },
        lair: ['laststep', 'The Last Step', 'The stair ends here. Someone waits to ask why you climbed'], boss: 'stairwarden' },
    ],
    star: { id: 'nightterrace', name: 'The Night Terrace', at: [86, 50], from: 2, off: 10, light: 55, blurb: 'The one terrace the sun was never invited to. The tea grows silver', roster: { stepsentinel: 3, stonelion: 3, cloudwisp: 3 } }, // (2.57.0) where the star's light still falls (starlit.js)
    npcs: {
      mc_ren: { name: 'Abbot Ren', role: 'Keeper of the Stair', look: { robe: 0x8a2a1a, trim: 0xf0d080, hair: 0xe8e8e8, scale: 0.97 },
        greet: "Sit. Drink. The tea is from the third terrace, it's the best one.\n\nWe keep the Stair. Every step a promise, carved by someone who climbed. At the top is the Cloudgate, and past the gate the Stair goes on into the sky. Nobody has come back down. We used to think that was good news.",
        idle: "Drink your tea. The Stair will wait. It always has." },
      mc_suki: { name: 'Suki', role: 'Kite-maker', look: { robe: 0xd84a2a, trim: 0x2a2a2a, hair: 0x1a1a1a, scale: 0.99 },
        greet: "Kites! I make them. Red ones for luck, white ones for remembering, black ones for... well, for the hawks.\n\nThe hawks have gone mad since the star fell. They tear the kites, and then they go for the flyers.",
        idle: "Wind's good today. Wind's always good here." },
      mc_daro: { name: 'Daro', role: 'Pilgrim', look: { robe: 0xd8c8a0, trim: 0x8a6a3a, hair: 0x5a4a3a, scale: 1.04 },
        greet: "I came to climb the Stair. Eleven years ago. I've been up the Thousand Steps nine times.\n\nEach time, at the Cloudgate, something asks me why I'm climbing. I've never had an answer good enough.",
        idle: "Ten times, maybe. Tomorrow." },
      mc_yun: { name: 'Yun', role: 'Potion Shop', provisioner: true, look: { robe: 0x3a6a3a, trim: 0xe8e0c0, hair: 0x3a3a3a, scale: 1.0 },
        greet: "Tea for the climb, rice for the road, and a blade for the lions, if they're awake. Stone lions shouldn't be awake. They are.",
        idle: "Fresh pot. Third terrace. The best one." },
    },
    quests: {
      hc_letter: { giver: 'wren', from: 140, name: 'A Letter from the Terraces', goal: { reach: 'mistcup' },
        offer: "This is from Abbot Ren at Mistcup, high in the eastern mountains, where they grow tea above the clouds.\n\nHe writes about a very old stair that goes up into the sky. Pilgrims climb it, and none of them come down. He thinks it might lead to the Granted. I don't like the sound of it, love. But I know you'll go.",
        done: "You're in Mistcup. Drink the tea, it's famous.\n\nHere. Be careful on that stair.",
        reward: { exp: 0.15, gold: 8000 } },
      hc_hawks: { giver: 'mc_suki', from: 140, name: 'Torn Kites', goal: { kill: 12, enemy: 'kitehawk', map: 'lowerterraces' }, twist: { kind: 'leader', name: 'Redcrest', affix: 'swift' },
        offer: "The hawks on the Lower Terraces tear every kite we fly, and the pickers can't work under them.\n\nTwelve of them, and Redcrest, the old one. He's fast. Faster than a kite in a storm.",
        done: "Kites up! All of them. Look at the colours.\n\nHere: kite-money. It flies away fast, mind.",
        reward: { exp: 0.3, gold: 12000, item: 5, dust: 10 } },
      hc_steps: { giver: 'mc_ren', from: 144, after: 'hc_hawks', name: 'The Thousand Steps', goal: { reach: 'thousandsteps' },
        offer: "Climb the Thousand Steps. Read the promises as you go: they're for you as much as anyone.\n\nThe sentinels on the stair have woken. They used to stand guard. Now they test. Tell me how they test you.",
        done: "They asked you to prove you meant to climb. And you did.\n\nThe Stair is testing everyone now. Here.",
        reward: { exp: 0.2, gold: 10000 } },
      hc_lions: { giver: 'mc_daro', from: 146, /* (2.5.2) from the provisioner: a shop is only a shop */ name: 'The Lions Are Awake', goal: { kill: 14, enemy: 'stonelion', map: 'thousandsteps' }, twist: { kind: 'riposte', n: 2 },
        offer: "Stone lions guard the shrines on the Steps. They're meant to sit still. They're not sitting still.\n\nFourteen. They pounce hard, so turn it and answer. Twice. My grandfather carved half of them; I'd rather they were broken than biting.",
        done: "Fourteen lions, and the shrines are quiet.\n\nGrandfather would be sad. And proud. Here.",
        reward: { exp: 0.3, gold: 12500, item: 5, dust: 10 } },
      hc_ridge: { giver: 'mc_daro', from: 150, after: 'hc_steps', name: 'Kite-Wind', goal: { kill: 15, map: 'kitewind' }, twist: { kind: 'streak', k: 4, gap: 8 },
        offer: "The ridge path goes round the cliff to the Cloudgate. The wind's strong enough to lift you, if you let it. And the wisps ride the wind, and the sentinels hold the path.\n\nFifteen, and quick, before the wind turns. Then the way's open, and maybe I'll try a tenth time.",
        done: "The ridge is clear. I could go now.\n\n...Not yet. Tomorrow. Here.",
        reward: { exp: 0.3, gold: 13000, item: 5, dust: 10 } },
      hc_gate: { giver: 'mc_ren', from: 154, after: 'hc_ridge', name: 'The Cloudgate', goal: { reach: 'cloudgate' },
        offer: "Go to the Cloudgate. Go through. Something will ask you why you climb. Answer it honestly. Whatever you say, answer it honestly.",
        done: "It asked, and you answered, and it didn't let you by.\n\nIt never lets anyone by. Here.",
        reward: { exp: 0.2, gold: 12000 } },
      hc_warden: { giver: 'mc_ren', from: 155, after: 'hc_gate', name: 'Why Do You Climb', goal: { boss: 'stairwarden' },
        offer: "The Warden of the Last Step was a monk, once. The first abbot. He wished that only the worthy would ever reach the top.\n\nAnd nobody ever has been worthy enough. Not one, in six hundred years. He's turned every pilgrim back, or kept them.\n\nBeat him. Not because you're worthy. Because nobody should decide that for everyone else.",
        done: "The Stair is open. The pilgrims are coming down. Some of them were up there forty years.\n\nDaro is climbing. For the tenth time. He says he finally has an answer.\n\nThe Stair goes up into the sky. You'll want to know where. Not yet: there's the Deep first, Wren says. But one day.",
        reward: { exp: 0.4, gold: 24000, item: 6, dust: 20 } },
      hc_wisps: { giver: 'mc_suki', from: 155, name: 'The Cloud Rides In', goal: { kill: 15, enemy: 'cloudwisp', map: 'cloudgate' }, twist: { kind: 'many', n: 2, k: 3 },
        offer: "Cloud-wisps are blowing in from the Gate, and they bring rain that cuts. Fifteen of them, three at a time if you can, before the terraces wash away.",
        done: "Dry terraces! The tea's saved. Here: and a kite. A white one.",
        reward: { exp: 0.3, gold: 16000, item: 5, dust: 12 } },
    },
    signs: {
      hc_z1: { map: 'nightterrace', spot: 'in', title: "A tea-taster's note", text: 'A slip of paper in a tin. First pour: rain. Second pour: iron. Third pour: a night I had forgotten, all of it. Do not sell this one.' },
      hc_z2: { map: 'nightterrace', spot: 'out', title: 'A step with no stair', text: 'One carved step, standing by itself on the terrace. The promise cut in it reads: I will come back for the rest of these.' },
      hc_s1: { map: 'thousandsteps', title: 'A carved step', text: "Carved into the stone of the step, worn smooth by feet:\n\n\"I WILL COME BACK FOR YOU.\"\n\nThe next step: \"I PROMISE.\"" },
      hc_s2: { map: 'cloudgate', title: 'The first abbot\'s rule', text: "\"Only the worthy shall reach the top.\"\n\nUnder it, scratched by someone in a hurry: \"WHO SAYS?\"" },
      hc_t1: { map: 'mistcup', spot: [9.4, 2.7], title: "The teahouse wall", text: "A wall of little wooden plaques, one for each pilgrim who passed through to climb the Stair. Thousands. Not one is turned to 'returned'." },
      hc_t2: { map: 'mistcup', spot: [-9.6, 3.6], title: "A white kite", text: "A white kite tied to a post, its string slack. Painted on it, a name, and under the name: for remembering." },
      hc_s3: { map: 'lowerterraces', spot: 'in', title: "A picker's song", text: "A song carved into a terrace stone, for picking by:\n\nOne leaf for the morning, two leaves for the rain, three for the climber who won't come again." },
      hc_s4: { map: 'kitewind', spot: 'out', title: "A torn kite", text: "A red kite, torn nearly in half, caught on a rock at the cliff edge. Its string goes out over the drop, and down, and down, and is still tied to something." },
      hc_s5: { map: 'lowerterraces', spot: 'out', title: "A pilgrim's sandal", text: "A worn sandal on a terrace wall with a pressed flower in it. Pickers leave them where they find them. There are a lot of them on the walls." },
      hc_s6: { map: 'thousandsteps', spot: 'out', title: "A step with no promise", text: "One step in the stair is blank. The monks say it is for the climber who does not know what they want. The step is worn the deepest of all." },
      hc_s7: { map: 'kitewind', spot: 'in', title: "Kite-flyers' rule", text: "Painted on a rock where the wind is worst: ONE HAND ON THE STRING. ONE ON THE ROCK. NONE ON THE WISH." },
      hc_s8: { map: 'cloudgate', spot: 'out', title: "The last bell", text: "A small bell hung where the stair meets the cloud. Ring it, the monks say, and someone at the top will hear. It has never been answered. It is rung every day." },
    },
    bossLines: {
      intro: 'Why do you climb?', thousandsteps: 'Each step a promise. Do you keep yours?', kitewind: 'The wind takes the unworthy.',
      whyclimb: 'Answer me. Why?', low: 'Six hundred years, and none worthy. None.', death: 'Then... perhaps none needed to be.',
    },
  },

  bonefields: {
    name: 'The Bonefields', land: 'Grass over the bones of something that once wished to be bigger than the world', art: 'land_dunes', at: [86, 46], from: 140,
    theme: 'bone', song: 'dunes',
    town: { id: 'ribcamp', name: 'Ribcamp', blurb: 'Nomad tents in the shelter of one great rib, high as a tower. The fires never go out',
      layout: { set: ['tavern_yellow', 'home_a_yellow', 'market_yellow', 'home_b_yellow', 'barracks_yellow', 'home_a_yellow'], smithy: 'market_yellow', flags: ['flag_yellow'] } },
    maps: [
      { id: 'grasssea', name: 'The Grass Sea', blurb: 'Grass to the horizon, and bones in it like the masts of sunk ships', roster: { grassstalker: 4, carrion: 3, dustrider: 2 } },
      { id: 'spineridge', name: 'The Spine Ridge', blurb: 'A ridge that is a backbone, each knuckle as big as a house', roster: { bonebeetle: 3, dustrider: 3, carrion: 2 } },
      { id: 'skullhollow', name: 'The Skull Hollow', blurb: 'A valley inside the skull. The eye-holes look at the sky', roster: { marrowwight: 4, bonebeetle: 3, grassstalker: 2 } },
      { id: 'marrowpits', name: 'The Marrow Pits', blurb: 'Where the bones go down into the earth, still warm', roster: { marrowwight: 3, dustrider: 3, bonebeetle: 2, grassstalker: 2 },
        lair: ['hungerdeep', 'The Hunger', 'At the bottom of the bones, what is left of the want'], boss: 'oldwant' },
    ],
    star: { id: 'longspine', name: 'The Long Spine', at: [70, 13], from: 1, off: 5, light: 50, blurb: 'Follow the great spine to its end, where the bones lie in the shapes of constellations nobody has named', roster: { marrowwight: 3, dustrider: 3, bonebeetle: 3 } }, // (2.57.0) where the star's light still falls (starlit.js)
    npcs: {
      rc_kesh: { name: 'Kesh', role: 'Clan-mother', look: { robe: 0x8a5a2a, trim: 0xe8d8a0, hair: 0x5a5a5a, scale: 1.0 },
        greet: "Sit at the fire. Ribcamp keeps a fire for every traveller. Under the rib, out of the wind.\n\nThe bones are older than the clan, older than the grass. My grandmother said the beast wished to be bigger than the world, and grew until it couldn't hold itself up, and fell. The grass came after.",
        idle: "The fire's lit. Sit." },
      rc_tor: { name: 'Tor', role: 'Rider', look: { robe: 0x5a3a2a, trim: 0xc8a060, hair: 0x2a1a1a, scale: 1.06 },
        greet: "I ride the Grass Sea. Have since I could sit a saddle.\n\nThe dust-riders are clan, or were. They rode out into the Spine and came back wrong. Empty-eyed. Hungry.",
        idle: "Wind's from the east. Bad sign, here." },
      rc_ama: { name: 'Ama', role: 'Bone-singer', look: { robe: 0xe8dcc0, trim: 0x8a1a1a, hair: 0x1a1a1a, scale: 0.98 },
        greet: "I sing to the bones. So they sleep. Every night, for the whole of my life, and my mother's, and hers.\n\nSince the star fell, they don't sleep when I sing. They hum along.",
        idle: "Hm-hm-hmm. That's the sleeping-song." },
      rc_gall: { name: 'Gall', role: 'Potion Shop', provisioner: true, look: { robe: 0x6a4a2a, trim: 0xd8b070, hair: 0x8a6a3a, scale: 1.04 },
        greet: "Dried meat, waterskins, arrows, and good knives. Bone-handled, naturally. Don't ask whose.",
        idle: "Trade's thin. Too many hungry things on the grass." },
    },
    quests: {
      bf_letter: { giver: 'wren', from: 140, name: 'A Letter from the Grass', goal: { reach: 'ribcamp' },
        offer: "A rider brought this, and I haven't seen a rider in years. It's from Kesh, who leads the clan at Ribcamp, out on the grass where the giant bones are.\n\nShe says that the bones are humming. The riders who went out among them came back hungry, and the hunger is spreading.",
        done: "You're at Ribcamp. Sit by the fire with them. They won't let you say no.\n\nHere.",
        reward: { exp: 0.15, gold: 8000 } },
      bf_stalkers: { giver: 'rc_tor', from: 140, name: 'In the Grass', goal: { kill: 12, enemy: 'grassstalker', map: 'grasssea' }, twist: { kind: 'leader', name: 'Old Yellowback', affix: 'swift' },
        offer: "Stalkers in the long grass, closer to camp every night. They took two foals.\n\nTwelve of them, and Old Yellowback. He's the one that whistles before he jumps.",
        done: "The herd's safe. Old Yellowback won't whistle again.\n\nHere. Rider's due.",
        reward: { exp: 0.3, gold: 12000, item: 5, dust: 10 } },
      bf_spine: { giver: 'rc_kesh', from: 144, after: 'bf_stalkers', name: 'The Spine', goal: { reach: 'spineridge' },
        offer: "Ride the Spine. Every knuckle of it. Tell me what's living on the old beast's back.",
        done: "Beetles in the bones, riders in the dust. And all of them hungry.\n\nThe hunger's coming up from somewhere. Here.",
        reward: { exp: 0.2, gold: 10000 } },
      bf_riders: { giver: 'rc_tor', from: 146, name: 'Empty-Eyed', goal: { kill: 14, enemy: 'dustrider', map: 'spineridge' }, twist: { kind: 'parry', n: 3 },
        offer: "The dust-riders were my clan. Some of them were my friends. They ride at anything now, sabres out.\n\nFourteen of them. Turn their blades, three times, and you'll see: there's nobody behind the eyes. It's easier, after you see that.",
        done: "Fourteen. Some of them I knew.\n\nAma will sing for them tonight. Here.",
        reward: { exp: 0.3, gold: 12500, item: 5, dust: 10 } },
      bf_skull: { giver: 'rc_ama', from: 150, after: 'bf_spine', name: 'What Hums', goal: { kill: 15, map: 'skullhollow' }, twist: { kind: 'streak', k: 4, gap: 8 },
        offer: "The humming comes from the Skull Hollow. Inside the head. There are wights in there now, made of marrow, and they hum the beast's old song, the wanting song.\n\nFifteen of them, and fast. If they finish the song, I don't know what happens. Nobody does.",
        done: "Quiet in the Skull. My song works again, a little.\n\nBut the hum's still there, deeper down. Here.",
        reward: { exp: 0.3, gold: 13000, item: 5, dust: 10 } },
      bf_pits: { giver: 'rc_kesh', from: 154, after: 'bf_skull', name: 'The Marrow Pits', goal: { reach: 'marrowpits' },
        offer: "Where the bones go down into the earth. The marrow's still warm, Ama says. That shouldn't be.\n\nGo down. Look. Come back to the fire.",
        done: "It's still wanting. All these years, and the want's still there, at the bottom.\n\nHere.",
        reward: { exp: 0.2, gold: 12000 } },
      bf_want: { giver: 'rc_ama', from: 155, after: 'bf_pits', name: 'The Old Want', goal: { boss: 'oldwant' },
        offer: "The beast wished to be bigger than the world. It grew until it fell. And the wish didn't die with it.\n\nThe star woke it. It's pulling the riders, the beetles, the grass, all of it, into itself, to grow again.\n\nI'll sing while you fight. It might help. It might not. Go.",
        done: "It's sleeping. Really sleeping. The bones are cold for the first time in my life.\n\nI sang the whole time. Did you hear?\n\nThe Deep is what's next, Wren says. Under Haven, where your story started. Go home first. Sit at her fire.",
        reward: { exp: 0.4, gold: 24000, item: 6, dust: 20 } },
      bf_beetles: { giver: 'rc_tor', from: 155, /* (2.5.2) from the provisioner: a shop is only a shop */ name: 'Bone-Beetles', goal: { kill: 15, enemy: 'bonebeetle', map: 'marrowpits' }, twist: { kind: 'many', n: 2, k: 3 },
        offer: "Bone-beetles are carrying marrow up out of the Pits and burying it near camp. Planting it, almost. I don't want to see what grows.\n\nFifteen, three at a time if you can. They swarm.",
        done: "Nothing planted. Good.\n\nHere: a knife. Bone-handled. Don't ask.",
        reward: { exp: 0.3, gold: 16000, item: 5, dust: 12 } },
    },
    signs: {
      bf_z1: { map: 'longspine', spot: 'in', title: 'A pattern in small bones', text: 'Small bones laid out in the grass in the shape of a hunter with a raised arm. The grass has grown everywhere but between them.' },
      bf_z2: { map: 'longspine', spot: 'out', title: "A rider's cairn", text: 'A cairn with a saddle on it. Cut into the leather, in three different hands: rode to the end of it. It goes on. It goes on.' },
      bf_s1: { map: 'grasssea', title: 'A carved bone', text: "A rib, cut with marks: a line for each winter the clan has camped here. Hundreds. Near the end, the marks change: a star, and then lines again." },
      bf_s2: { map: 'skullhollow', title: 'A song, scratched', text: "Words scratched in the bone, a sleeping-song:\n\n\"Lie down, big one. The world is big enough. You are big enough. Lie down.\"" },
      bf_t1: { map: 'ribcamp', spot: [9.4, 2.7], title: "The clan fire's stones", text: "The fire-ring under the rib, each stone painted with a sign: a horse, a hand, a star. Kesh says every stone is a grandmother. The newest stone is blank." },
      bf_t2: { map: 'ribcamp', spot: [-9.6, 3.6], title: "A rider's saddle", text: "A saddle hung on a bone peg, its leather still good. The rider's name is burned into it. Tor oils it every evening, though nobody rides it now." },
      bf_s3: { map: 'spineridge', spot: 'in', title: "A knuckle-shrine", text: "A hollow in one of the spine's great knuckles, with offerings in it: dried flowers, a carved horse, a bowl of milk gone to dust. And claw marks, from inside, out." },
      bf_s4: { map: 'marrowpits', spot: 'out', title: "Warm marrow", text: "The marrow here is warm to the touch, like a sleeping animal. There is a sound, very low, under hearing. It goes on and on, and it is one word, and the word is more." },
      bf_s5: { map: 'grasssea', spot: 'out', title: "Riders' cairn", text: "A cairn of stones, one for each rider lost in the grass. The clan passes it at a walk, every time, even in a hurry." },
      bf_s6: { map: 'spineridge', spot: 'out', title: "A ladder of ribs", text: "Pegs driven into a bone as tall as a tower, a ladder up to a lookout. From the top, the old riders say, you can see the beast's whole shape. Nobody climbs it now." },
      bf_s7: { map: 'skullhollow', spot: 'out', title: "An eye-hole", text: "The edge of the skull's eye-hole, worn smooth by people sitting in it. Carved there, many times, in many hands: it saw. it wanted. it was never full." },
      bf_s8: { map: 'marrowpits', spot: 'in', title: "The last fire", text: "The ashes of a fire, still warm, ringed with painted stones like Ribcamp's. Whoever lit it came down here to keep the beast company too." },
    },
    bossLines: {
      intro: 'More. There is always more.', marrowquake: 'I was the world. I will be again.', bonestorm: 'Every bone, mine.',
      stillhungry: 'Come here. You are small. Be part of something big.', low: 'Bigger. I have to be bigger.', death: 'Big... enough...',
    },
  },
};

export const FAR_IDS = Object.keys(FAR);

/** A far region's maps' levels: the band's start, then 5 apart; each spans 4 (its boss room one above the last). */
export function farLevels(rid) {
  const R = FAR[rid];
  return [...R.maps.map((m, i) => ({ id: m.id, level: R.from + i * 5, levelSpan: 4 })), { id: R.star.id, level: R.from + R.star.off, levelSpan: 4 }]; // (2.57.0) its Starlit land last
}

/** Where each place stands on its region's page: the town, the four lands, and the boss's room by the last. */
const FAR_SPOTS = [[16, 34], [36, 46], [52, 24], [68, 44], [84, 28], [92, 12]];
/** A portal's angle points where the region's page shows the place it leads to (as on the mountain road). */
const toward = (a, b) => Math.round(dAtan2(b[1] - a[1], b[0] - a[0]) * 1000) / 1000;

/** maps.js: the towns (for TOWNS), the lands, and the boss rooms (for LAIRS). */
export function farMaps() {
  const maps = {}, lairs = {}, towns = {};
  for (const rid of FAR_IDS) {
    const R = FAR[rid], L = farLevels(rid), T = R.town;
    const first = R.maps[0].id;
    towns[T.id] = { name: T.name, town: rid, look: R.theme, song: R.song, blurb: T.blurb, houses: 6, trees: 10, far: rid, farOpen: R.from,
      portals: [{ to: first, angle: toward(FAR_SPOTS[0], FAR_SPOTS[1]) }] }; // (maps.js TOWNS: safe, a Waygate; the way back stands on the first land)
    R.maps.forEach((m, i) => {
      const next = R.maps[i + 1];
      const portals = i === 0 ? [] : [{ to: R.maps[i - 1].id, angle: toward(FAR_SPOTS[i + 1], FAR_SPOTS[i]) }];
      if (next) portals.push({ to: next.id, angle: toward(FAR_SPOTS[i + 1], FAR_SPOTS[i + 2]) });
      maps[m.id] = { name: m.name, theme: R.theme, radius: 48, level: L[i].level, levelSpan: L[i].levelSpan, far: rid, song: R.song, blurb: m.blurb,
        roster: m.roster, spawns: 18, trees: 46, rocks: 30, portals };
      if (m.boss) { maps[m.id].boss = 'far_' + m.boss; lairs[m.id] = m.lair; }
    });
    { // (2.57.0) the region's Starlit land, off one of the four: `starlit` is the Starlight it asks (starlit.js)
      const Z = R.star, LZ = L[L.length - 1], base = R.maps[Z.from], out = toward(FAR_SPOTS[Z.from + 1], Z.at);
      maps[base.id].portals.push({ to: Z.id, angle: out });
      maps[Z.id] = { name: Z.name, theme: R.theme, look: 'star_' + R.theme, starlit: Z.light, radius: 48, level: LZ.level, levelSpan: LZ.levelSpan, far: rid, song: R.song, blurb: Z.blurb,
        roster: Z.roster, spawns: STARLIT.spawns, trees: 40, rocks: 26, portals: [{ to: base.id, angle: toward(Z.at, FAR_SPOTS[Z.from + 1]) }] };
    }
  }
  return { maps, lairs, towns };
}

/** regions.js: each as a region, on the Far Lands page of the Votum map. */
export function farRegions() {
  const out = {};
  const spots = FAR_SPOTS;
  for (const rid of FAR_IDS) {
    const R = FAR[rid], maps = { [R.town.id]: spots[0] };
    R.maps.forEach((m, i) => { maps[m.id] = spots[i + 1]; if (m.lair) maps[m.lair[0]] = spots[5]; });
    maps[R.star.id] = R.star.at;
    out[rid] = { name: R.name, land: R.land, art: R.art, at: R.at, far: true, from: R.from, maps, exits: {} };
  }
  return out;
}

/** story.js BOSS_LOOT: what each Far Lands boss gives (and so it is counted as beaten: its region's log, its quest).
 *  Mythic and Ancient pieces, more Ancients the higher the band; no Immortals (those come from the daily bosses). */
export function farBossLoot() {
  const BY_BAND = {
    100: { items: 5, min: 4, better: 2, top: [0, 0, 0, 0, 55, 45, 0], keys: 3, tickets: 2, first: 5 },
    120: { items: 6, min: 4, better: 2, top: [0, 0, 0, 0, 40, 60, 0], keys: 3, tickets: 2, first: 5 },
    140: { items: 6, min: 5, better: 2, top: [0, 0, 0, 0, 0, 100, 0], keys: 4, tickets: 3, first: 5 },
  };
  const out = {};
  for (const B of FAR_BANDS) for (const rid of B.regions) out['far_' + FAR[rid].maps.find((m) => m.boss).boss] = { ...BY_BAND[B.from], top: [...BY_BAND[B.from].top] };
  return out;
}

/** story.js: people, quests, what is written, and the bosses' lines. */
export function farStory() {
  const npcs = {}, quests = {}, signs = {}, lines = {};
  const spots = [[-3.4, -2.0], [4.0, 3.2], [6.4, -2.8], [-6.2, 3.0]];
  for (const rid of FAR_IDS) {
    const R = FAR[rid];
    Object.entries(R.npcs).forEach(([id, n], i) => { npcs[id] = { ...n, map: R.town.id, at: spots[i] }; });
    for (const [id, q] of Object.entries(R.quests)) {
      const { from, ...rest } = q;
      quests[id] = { ...rest, level: from, far: rid };
      if (q.goal.boss) quests[id].goal = { kill: 1, ...q.goal, boss: 'far_' + q.goal.boss }; // (one kill, of that boss, as the road's boss quests)
    }
    for (const [id, s] of Object.entries(R.signs)) signs[id] = { spot: 'in', ...s, id };
    const boss = R.maps.find((m) => m.boss).boss;
    lines['far_' + boss] = R.bossLines;
  }
  return { npcs, quests, signs, lines };
}

/** defs.js: the enemies, and each region's boss (its kit from the game's boss moves and its own). */
export function farEnemies(BOSS_BASE, CHASE_KIT) {
  const out = {};
  for (const [id, d] of Object.entries(FAR_ENEMY_DEFS)) out[id] = { ...d, far: true };
  for (const [id, B] of Object.entries(FAR_BOSS_DEFS)) {
    out['far_' + id] = { name: B.name, title: B.title, model: 'boss', look: B.look, hp: B.hp, speed: 3.1, radius: 1.5, height: 4, heavy: true, boss: true, exp: 400,
      poise: 4, parryStun: 3.5, drop: 1, cost: 0, ai: 'boss', atkCd: [0.7, 1.2], far: true,
      attacks: [...BOSS_BASE(B.base), ...B.moves, ...CHASE_KIT(B.base)] };
  }
  return out;
}
