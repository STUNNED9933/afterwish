// Each map's own place (0.41): which trees, rocks and ground cover grow there, what stands at
// its edge, and what lies in its hollows. Drawing only: the simulation's obstacles stay exactly
// where they are, and are drawn here at exactly their size.
import * as THREE from 'three';
import { TREES, ROCKS, DECOR } from './species.js';
import { kitSpecies, kitReady, kitTexture, KIT_TEX, KIT_LEAFY, MADE_GLOW } from './naturekit.js'; // (1.64)
import { makeRnd } from './environment.js';
import { FAR_BIOMES } from './farlook.js'; // (level 200)
import { lookOf, landPools, poolRadius, scatterSpots } from '../sim/landwater.js'; // (1.85) where the water lies: the game's to know too


// (1.85) lookOf and LACUNA_LOOK live in sim/landwater.js (the game needs them to know where the water is)
import { dungeonEdge, dunWalk } from './dungeonfx.js'; // (2.107.0)
const WALL_GROWTH = new Set(['boulder', 'basalt', 'bush', 'crystal', 'fern', 'fungusRock', 'iceRock', 'lavaRock', 'mushroom', 'mushrooms', 'smallCrystals', 'sporeCaps', 'reeds', 'flowers', 'snowDrift', 'obsidian']); // (2.107.0) what grows along a floor's walls: nothing that stands up straight and tall
export { lookOf, LACUNA_LOOK } from '../sim/landwater.js';

// species: [builder name, options, weight]
const S = (name, opts = {}, w = 1) => ({ name, opts, w });

/**
 * (2.15.2) Ko Ko: "brush variants by theme (no green brush in Warden's Keep), still obviously hideable". The brush keeps
 * its shape everywhere (a mound of bushes, chest high, so it always reads as a place to hide); in a land with no bush of
 * its own its leaves take the land's colours: dead bramble in the Keep, snow-laden in the cold, charred by the fire.
 * [dark, light].
 */
const BRUSH_LEAVES = {
  swamp: ['#26341e', '#5e6e34'], ash: ['#2a2622', '#7a6650'], keep: ['#30261c', '#8f7848'], frost: ['#5a7088', '#eef6ff'],
  desert: ['#6a5430', '#d0b068'], fungal: ['#3a2450', '#a070d0'], storm: ['#2a323c', '#70808e'], volcano: ['#1a1210', '#b0481c'],
  astral: ['#24245a', '#8a8cff'], glass: ['#2e5262', '#a8e4f4'], deepash: ['#1e1a18', '#6a5a4c'], drowned: ['#143636', '#4a9480'],
  rootdeep: ['#2a1e12', '#7a5a32'], choir: ['#4a3a5e', '#d0b8ea'], seam: ['#3a2814', '#b8823a'], pale: ['#7a7a72', '#e4e0d4'],
  caelum: ['#98a8c4', '#f6f2ff'], quiet: ['#34343c', '#8c8c9a'], dawnglade: ['#5a4424', '#ecbc5c'], bluehour: ['#16264a', '#4c70b0'],
  regrowth: ['#26522a', '#8ccc54'], wintercamp: ['#566676', '#e4f0fa'], aurora: ['#143e44', '#5ee4c4'], velvet: ['#3a1428', '#b03c72'],
  sunkenlib: ['#22383a', '#6c9282'], sepia: ['#4a3822', '#b08e5a'], loosen: ['#38382a', '#8e8e58'], radiance: ['#8a7834', '#fff2a4'],
};

// The regions of the Shattered Wilds: pieces of four lands, broken apart and pushed together.
export const SHARDS = ['verdant', 'frozen', 'sands', 'ember'];

export const BIOMES = {
  town: {
    trees: [S('broadleaf', { leaves: ['#1a3826', '#3e6a3e'] }, 3), S('broadleaf', { leaves: ['#3a2e1a', '#6a4e2a'], seed: 4 }, 1), S('pine', {}, 1), S('birch', {}, 1)],
    rocks: [S('boulder', { stone: '#6a6a72', top: '#5a7a3a' })],
    decor: [S('flowers', {}, 3), S('bush', { berries: '#c8304a' }, 2), S('fern', {}, 1)], decorDensity: 0.05,
    edge: { kind: 'trees', species: [S('pine', { seed: 9 }, 2), S('broadleaf', { seed: 5 }, 2), S('bush', {}, 2)] },
  },
  forest: {
    trees: [S('broadleaf', {}, 3), S('broadleaf', { leaves: ['#1c3a20', '#40683a'], seed: 7 }, 2), S('birch', {}, 1.5), S('pine', {}, 1.5)],
    rocks: [S('boulder', { stone: '#5e626a', top: '#4a7a30', topAmt: 0.85 }, 2), S('stump', {}, 1), S('log', {}, 0.6)], // (1.9.24) the log is solid now
    decor: [S('fern', {}, 4), S('bush', {}, 3), S('flowers', { colors: ['#ffffff', '#ffe84a', '#c8a8ff'] }, 1), S('mushrooms', {}, 0.7), S('mushrooms', { seed: 2 }, 0.4)], decorDensity: 0.07, // (1.64.1) mushrooms underfoot
    edge: { kind: 'trees', species: [S('broadleaf', { seed: 11 }, 2), S('pine', { seed: 12 }, 2), S('broadleaf', { leaves: ['#1c3a20', '#40683a'], seed: 13 }, 1)] },
  },
  // (1.7) Lacuna's Brightwater Road: meadow, hedges, clear ponds with reeds and lilies, flowers everywhere
  meadow: {
    trees: [S('broadleaf', { leaves: ['#2e5a2a', '#5a8a3e'] }, 3), S('birch', {}, 2), S('willow', { leaves: ['#2a4e2a', '#5a8a42'], seed: 6 }, 1)],
    rocks: [S('boulder', { stone: '#7a7a82', top: '#5a8a3a', topAmt: 0.7 }, 2), S('stump', {}, 0.6)],
    decor: [S('flowers', { colors: ['#ffffff', '#ffe84a', '#ff9ac8', '#c8a8ff'] }, 4), S('bush', { berries: '#c8304a' }, 2), S('fern', {}, 1), S('reeds', {}, 0.6)], decorDensity: 0.08,
    pools: { kind: 'water', count: 7, size: [4, 8], edge: [S('reeds', {}, 3), S('lilypads', {}, 2)] },
    edge: { kind: 'trees', species: [S('broadleaf', { seed: 31, leaves: ['#2e5a2a', '#5a8a3e'] }, 2), S('birch', { seed: 32 }, 1), S('bush', {}, 2)] },
  },
  swamp: {
    trees: [S('willow', { leaves: ['#1a3224', '#3e5a30'] }, 3), S('dead', { bark: '#2e2c28', seed: 3 }, 1.5), S('willow', { leaves: ['#1e3626', '#4a5e2e'], seed: 8 }, 1)],
    rocks: [S('boulder', { stone: '#3e4a48', top: '#4a6a3a', topAmt: 0.9 }, 2), S('stump', { bark: '#2e2a22', wood: '#6a5a40' }, 1)],
    decor: [S('reeds', {}, 3), S('fern', { color: ['#24402e', '#4a6a3a'] }, 2), S('lilypads', {}, 0), S('mushrooms', { cap: '#b8a070' }, 0.8)], decorDensity: 0.06,
    pools: { kind: 'water', count: 9, size: [4, 9], edge: [S('reeds', {}, 3), S('lilypads', {}, 2)] },
    edge: { kind: 'trees', species: [S('willow', { seed: 21, leaves: ['#18301f', '#36502c'] }, 2), S('dead', { bark: '#2a2824', seed: 22 }, 1)] },
  },
  ash: {
    trees: [S('dead', { bark: '#1e1a18', ember: '#ff6a1a', seed: 2 }, 3), S('dead', { bark: '#2a2622', seed: 5, tall: 1.2 }, 2)],
    rocks: [S('boulder', { stone: '#5a5450', top: '#b0aaa4', topAmt: 0.85 }, 3), S('stump', { bark: '#1e1a18', wood: '#3a2a20' }, 1)],
    decor: [S('ashPile', {}, 1.5), S('embers', {}, 2)], decorDensity: 0.03,
    edge: { kind: 'cliff', species: [S('boulder', { stone: '#4a4440', top: '#a8a29c', topAmt: 0.9, flat: 1.1 })], also: [S('dead', { bark: '#1e1a18', ember: '#ff6a1a', seed: 9 })] },
  },
  keep: {
    trees: [S('pillar', {}, 2), S('dead', { bark: '#1e1e24', seed: 4 }, 2)],
    rocks: [S('ruinWall', {}, 3), S('boulder', { stone: '#585a66', top: '#3e4a36', topAmt: 0.5 }, 1), S('tombstone', {}, 2)], // (1.9.24) solid now
    decor: [S('fern', { color: ['#22301e', '#3e5030'] }, 2)], decorDensity: 0.035,
    edge: { kind: 'wall', species: [S('ruinWall', { seed: 30 })], towers: true },
  },
  frost: {
    trees: [S('pine', { snow: 0.6, needles: ['#173228', '#2e5a40'], tiers: 5 }, 3), S('pine', { snow: 0.45, seed: 8, tiers: 4 }, 2), S('iceSpikes', {}, 1)],
    rocks: [S('iceRock', {}, 3), S('boulder', { stone: '#7a8a98', top: '#f4faff', topAmt: 1 }, 1)],
    decor: [S('smallCrystals', { color: '#bfe8ff' }, 1)], decorDensity: 0.008,
    pools: { kind: 'ice', count: 4, size: [5, 10], edge: [S('snowDrift', {}, 1)] },
    edge: { kind: 'cliff', species: [S('iceRock', { seed: 40 }), S('boulder', { stone: '#8aa0b0', top: '#ffffff', topAmt: 1, flat: 1.2, seed: 41 })], also: [S('pine', { snow: 1, seed: 42 })] },
  },
  desert: {
    trees: [S('saguaro', {}, 3), S('saguaro', { skin: '#5a7a42', seed: 3 }, 2), S('dead', { bark: '#8a6a4a', seed: 6, tall: 0.8 }, 1)],
    rocks: [S('mesa', {}, 3), S('boulder', { stone: '#a87850', top: '#e0c088', topAmt: 0.7 }, 1)],
    decor: [S('bones', {}, 1), S('pottery', {}, 0.5)], decorDensity: 0.012,
    edge: { kind: 'cliff', species: [S('mesa', { seed: 50 }), S('mesa', { seed: 51, bands: ['#a06a40', '#b8844e', '#8a5432'] })] },
  },
  fungal: {
    trees: [S('mushroom', {}, 3), S('mushroom', { cap: '#2a447a', gills: '#6ad8f0', seed: 4, h: 2.4, w: 1.5 }, 2), S('mushroom', { cap: '#6a2a6a', gills: '#ff8ae8', seed: 9, h: 3.8, w: 2.2 }, 1)],
    rocks: [S('fungusRock', {}, 3), S('fungusRock', { cap: '#5ad8ff', seed: 3 }, 1)],
    decor: [S('sporeCaps', {}, 3), S('sporeCaps', { cap: '#7ae8ff', seed: 5 }, 2)], decorDensity: 0.05,
    pools: { kind: 'glow', count: 6, size: [3, 6], edge: [S('sporeCaps', {}, 1)] },
    edge: { kind: 'trees', species: [S('mushroom', { seed: 60, h: 4.6, w: 2.6 }, 2), S('mushroom', { cap: '#2a447a', gills: '#6ad8f0', seed: 61, h: 4, w: 2.2 }, 1)] },
  },
  storm: {
    trees: [S('basalt', {}, 3), S('basalt', { seed: 4, tall: 1.3 }, 1)],
    rocks: [S('windRock', {}, 2), S('boulder', { stone: '#4e5664', top: '#7a8494', topAmt: 0.5 }, 1)],
    decor: [S('fern', { color: ['#2e3a36', '#5a6e64'] }, 1)], decorDensity: 0.02,
    edge: { kind: 'cliff', species: [S('basalt', { seed: 70, tall: 1.6 })], also: [S('windRock', { seed: 71 })] },
  },
  volcano: {
    trees: [S('obsidian', {}, 3), S('dead', { bark: '#141010', ember: '#ff5a14', seed: 7 }, 1)],
    rocks: [S('lavaRock', {}, 3)],
    decor: [S('embers', {}, 3)], decorDensity: 0.03,
    edge: { kind: 'lava', species: [S('obsidian', { seed: 80 }), S('lavaRock', { seed: 81 })] },
  },
  astral: {
    trees: [S('crystal', {}, 3), S('crystal', { color: '#c8a8ff', core: '#f4ecff', seed: 4 }, 1)],
    rocks: [S('floating', {}, 3), S('boulder', { stone: '#3a3a7a', top: '#8a8aff', topAmt: 0.4 }, 1)],
    decor: [S('smallCrystals', {}, 3), S('smallCrystals', { color: '#c8a8ff', seed: 3 }, 1)], decorDensity: 0.03,
    pools: { kind: 'void', count: 5, size: [3, 7], edge: [S('smallCrystals', {}, 1)] },
    edge: { kind: 'void', species: [S('floating', { seed: 90 })] },
  },
  glass: {
    trees: [S('glassSpire', {}, 3), S('palm', {}, 2)],
    rocks: [S('cityRubble', {}, 3)],
    decor: [S('pottery', {}, 2), S('smallCrystals', { color: '#ffd890', seed: 4 }, 1)], decorDensity: 0.015,
    edge: { kind: 'wall', species: [S('ruinWall', { stone: '#b8986a', mortar: '#6a4a2a', moss: '#d8c090', seed: 31 })] },
  },
  // The Deep (0.54): the Primordials' domains
  deepash: {
    trees: [S('dead', { bark: '#100a08', ember: '#ff4a0a', seed: 3, tall: 1.3 }, 3), S('obsidian', {}, 1)],
    rocks: [S('lavaRock', {}, 2), S('boulder', { stone: '#2a2220', top: '#8a807a', topAmt: 0.9 }, 2)],
    decor: [S('ashPile', {}, 3), S('embers', {}, 3)], decorDensity: 0.04,
    edge: { kind: 'cliff', species: [S('boulder', { stone: '#1e1816', top: '#6a605a', topAmt: 0.9, flat: 1.2, seed: 100 })], also: [S('dead', { bark: '#100a08', ember: '#ff4a0a', seed: 101 })] },
  },
  drowned: {
    trees: [S('pillar', {}, 2), S('willow', { leaves: ['#0e2224', '#22403a'], seed: 6 }, 2), S('dead', { bark: '#1a2a2a', seed: 9 }, 1)],
    rocks: [S('ruinWall', { stone: '#3a5050', mortar: '#1a2a2a', moss: '#2a5a4a', seed: 7 }, 3), S('boulder', { stone: '#2a3a3c', top: '#3a5a4a', topAmt: 0.9 }, 1)],
    decor: [S('reeds', {}, 3), S('lilypads', {}, 0)], decorDensity: 0.04,
    pools: { kind: 'water', count: 12, size: [5, 11], edge: [S('reeds', {}, 3), S('lilypads', {}, 2)] },
    edge: { kind: 'wall', species: [S('ruinWall', { stone: '#2a4040', mortar: '#122020', moss: '#2a5a4a', seed: 102 })] },
  },
  rootdeep: {
    trees: [S('dead', { bark: '#2a1e12', seed: 11, tall: 1.6 }, 3), S('mushroom', { cap: '#3a4a1a', gills: '#9ad04a', seed: 12, h: 3.2, w: 2 }, 1)],
    rocks: [S('stump', { bark: '#2a1e12', wood: '#5a4428' }, 2), S('boulder', { stone: '#3a3426', top: '#4a6a2a', topAmt: 1 }, 2), S('log', {}, 1)], // (1.9.24) solid now
    decor: [S('fern', { color: ['#1e2a12', '#4a6a24'] }, 3), S('sporeCaps', { cap: '#9ad04a', seed: 13 }, 2)], decorDensity: 0.07,
    pools: { kind: 'glow', count: 4, size: [3, 6], edge: [S('fern', { color: ['#1e2a12', '#4a6a24'] }, 1)] },
    edge: { kind: 'trees', species: [S('dead', { bark: '#22180e', seed: 103, tall: 2 }, 2), S('mushroom', { cap: '#3a4a1a', gills: '#9ad04a', seed: 104, h: 4.4, w: 2.6 }, 1)] },
  },
  choir: {
    trees: [S('glassSpire', {}, 3), S('crystal', { color: '#cfe4ff', core: '#ffffff', seed: 5 }, 2)],
    rocks: [S('cityRubble', {}, 2), S('iceRock', {}, 1)],
    decor: [S('smallCrystals', { color: '#cfe4ff' }, 3)], decorDensity: 0.03,
    edge: { kind: 'cliff', species: [S('crystal', { color: '#a8c8f0', seed: 105 }), S('iceRock', { seed: 106 })] },
  },
  // (1.10) the Pale Keep: Votum's white stone, coming apart into thread
  // (1.11) the Seam: Votum's last day held still. Pale stone, brass, and fire caught mid-flicker.
  seam: {
    trees: [S('pillar', { stone: '#e2d8c6', moss: '#d8a24a', seed: 41 }, 3), S('dead', { bark: '#3a2c22', ember: '#ffb04a', seed: 42, tall: 1.0 }, 2)],
    rocks: [S('ruinWall', { stone: '#ddd2bc', mortar: '#d8a24a', moss: '#efe6d4', seed: 43 }, 3), S('boulder', { stone: '#cfc6b4', top: '#f2e8d4', topAmt: 0.6, flat: 0.62, seed: 44 }, 1)],
    decor: [S('embers', {}, 2), S('ashPile', {}, 1), S('smallCrystals', { color: '#ffd890' }, 1)], decorDensity: 0.03,
    edge: { kind: 'void', species: [S('floating', { stone: '#ddd2bc', crystal: '#ffc870', seed: 110 })] },
  },
  pale: {
    trees: [S('pillar', { stone: '#ece6ee', moss: '#b08aff', seed: 31 }, 3), S('glassSpire', { glass: '#e6d4ff', stone: '#ece6ee', seed: 32 }, 1)],
    rocks: [S('ruinWall', { stone: '#eee8ec', mortar: '#b08aff', moss: '#f8f4f8', seed: 33 }, 3), S('boulder', { stone: '#f0ecf0', top: '#ffffff', topAmt: 0.7, flat: 0.62, seed: 34 }, 1)],
    decor: [S('smallCrystals', { color: '#d8c0ff' }, 2), S('flowers', { colors: ['#ffffff', '#e0d0ff'] }, 1)], decorDensity: 0.025,
    edge: { kind: 'void', species: [S('floating', { stone: '#ece6ee', crystal: '#c8a6ff', seed: 109 })] },
  },
  caelum: {
    trees: [S('glassSpire', { glass: '#ffe8b0', stone: '#e8dcc0', seed: 21 }, 3), S('pillar', { stone: '#e8e2d4', moss: '#d8b25a', seed: 22 }, 2)],
    rocks: [S('boulder', { stone: '#f0ece2', top: '#ffffff', topAmt: 0.8, flat: 0.62, seed: 23 }, 3), S('ruinWall', { stone: '#e8e0cc', mortar: '#c8a050', moss: '#f4efe4', seed: 24 }, 1)],
    decor: [S('smallCrystals', { color: '#ffe2a0' }, 2)], decorDensity: 0.02,
    edge: { kind: 'void', species: [S('floating', { stone: '#e8e2d4', crystal: '#ffd870', seed: 108 })] },
  },
  quiet: {
    trees: [S('dead', { bark: '#1a181e', seed: 14, tall: 1.1 }, 1)],
    rocks: [S('boulder', { stone: '#2a2830', top: '#3a3842', topAmt: 0.4 }, 2), S('tombstone', {}, 1)],
    decor: [S('bones', {}, 1)], decorDensity: 0.004,
    edge: { kind: 'void', species: [S('floating', { seed: 107 })] },
  },
  // --- (1.22) Lacuna, each map its own -----------------------------------------------------------------------
  // The Tear Glade: silver birches gone gold at first light, white flowers in the dew, shards of the tear in the moss
  dawnglade: {
    trees: [S('birch', { leaves: ['#b8a040', '#f0e08a'] }, 3), S('birch', { leaves: ['#c89050', '#f8d8a0'], seed: 8 }, 2), S('willow', { leaves: ['#8a9a4a', '#d8d890'], seed: 4 }, 1)],
    rocks: [S('boulder', { stone: '#9a96a0', top: '#9ab04a', topAmt: 0.8 }, 2), S('stump', { bark: '#d8d0c4', wood: '#b8a080' }, 1)],
    decor: [S('flowers', { colors: ['#ffffff', '#fff4d0', '#f8d8e8'] }, 4), S('fern', { color: ['#5a7a30', '#c8d070'] }, 2), S('smallCrystals', { color: '#f8d8f0' }, 0.8)], decorDensity: 0.08,
    edge: { kind: 'trees', species: [S('birch', { seed: 201, leaves: ['#b8a040', '#f0e08a'] }, 3), S('birch', { seed: 202, leaves: ['#c89050', '#f8d8a0'] }, 1)] },
  },
  // Brightwater Road: farmland in high summer: wheat to the hedges, poppies, haystacks, the river bright
  farmland: {
    trees: [S('broadleaf', { leaves: ['#2c5222', '#5c8238'], seed: 3 }, 2), S('broadleaf', { leaves: ['#3c6424', '#74943c'], seed: 9, size: 0.8 }, 1)],
    rocks: [S('haystack', {}, 3), S('boulder', { stone: '#8a8478', top: '#8a9a3a', topAmt: 0.6 }, 1)],
    decor: [S('wheat', {}, 6), S('flowers', { colors: ['#e8301e', '#ff4a2a', '#ffffff'] }, 2), S('bush', { leaves: ['#2c5222', '#5c8238'], berries: '#d8304a' }, 1)], decorDensity: 0.16,
    pools: { kind: 'water', count: 6, size: [4, 8], edge: [S('reeds', {}, 3), S('lilypads', {}, 2)] },
    edge: { kind: 'trees', species: [S('broadleaf', { seed: 211, leaves: ['#2c5222', '#5c8238'] }, 2), S('bush', { seed: 212 }, 3)] },
  },
  // Cairnfold Hills: a heather moor under cloud: cairns and standing stones, yellow gorse, a few wind-bent pines
  moor: {
    trees: [S('pine', { needles: ['#1e3a2a', '#3e5a3a'], seed: 21, tiers: 3 }, 2), S('dead', { bark: '#4a4238', seed: 22, tall: 0.8 }, 1)],
    rocks: [S('cairn', {}, 3), S('standingStone', { stone: '#7a7468', rune: '#9ad0ff', seed: 23 }, 2), S('boulder', { stone: '#7a766c', top: '#6a5a7a', topAmt: 0.7 }, 1)],
    decor: [S('heather', {}, 6), S('bush', { leaves: ['#4a5a1e', '#c8b02a'], seed: 24 }, 2), S('fern', { color: ['#4a4a2a', '#8a7a4a'] }, 1)], decorDensity: 0.1,
    edge: { kind: 'cliff', species: [S('boulder', { stone: '#6a665e', top: '#6a5a7a', topAmt: 0.8, flat: 1.1, seed: 221 })], also: [S('cairn', { seed: 222 })] },
  },
  // The North Watchtower: the ridge in late autumn, a clear cold evening: gold and amber maples, birches, dark pines between them, leaves in drifts, the ash-wards' runes lit.
  // (2.87.1) Ko Ko: "the red color of the north watchtower map feels really bad"
  autumn: {
    trees: [S('broadleaf', { leaves: ['#8a6a1c', '#e0b440'], bark: '#4a3828', seed: 31 }, 3), S('pine', { needles: ['#22382e', '#4a6a50'], seed: 36, tiers: 4 }, 2), S('birch', { leaves: ['#a8942e', '#eedc7a'], seed: 33 }, 2), S('broadleaf', { leaves: ['#8a4a1a', '#cc8434'], bark: '#4a3828', seed: 32 }, 1)],
    rocks: [S('standingStone', { stone: '#6c7078', rune: '#6ab8ff', seed: 34 }, 2), S('boulder', { stone: '#74787c', top: '#8c8c5c', topAmt: 0.7 }, 2), S('log', { bark: '#4a3828' }, 0.6)],
    decor: [S('leafPile', { colors: ['#8a6a24', '#d8b04c'] }, 2), S('fern', { color: ['#5a6230', '#b8a850'] }, 3), S('heather', {}, 1.4), S('bush', { leaves: ['#4e5a2c', '#a89c44'], seed: 35 }, 1)], decorDensity: 0.08,
    edge: { kind: 'trees', species: [S('pine', { seed: 233, needles: ['#1c3028', '#3e5c46'], tiers: 4 }, 2), S('broadleaf', { seed: 232, leaves: ['#8a6a1c', '#e0b440'], bark: '#4a3828' }, 2), S('birch', { seed: 231, leaves: ['#a8942e', '#eedc7a'] }, 1)] },
  },
  // The Tear: woods remembered rather than grown: pale blue trees, glass shards hanging in the air, pools that glow
  bluehour: {
    trees: [S('birch', { leaves: ['#4a6aa0', '#a8d0f8'], seed: 41 }, 3), S('willow', { leaves: ['#3a5a8a', '#9ac8f0'], seed: 42 }, 2), S('crystal', { color: '#a8d8ff', core: '#ffffff', seed: 43, tall: 0.8 }, 1)],
    rocks: [S('floating', { stone: '#3a4a6a', crystal: '#bfe8ff', seed: 44 }, 3), S('boulder', { stone: '#4a5a7a', top: '#8ab8e8', topAmt: 0.5 }, 1)],
    decor: [S('smallCrystals', { color: '#bfe8ff' }, 3), S('fern', { color: ['#2a3a6a', '#8ab0e0'] }, 2), S('flowers', { colors: ['#bfe8ff', '#ffffff'] }, 1)], decorDensity: 0.06,
    pools: { kind: 'glow', count: 6, size: [3, 6], edge: [S('smallCrystals', { color: '#bfe8ff' }, 1)] },
    edge: { kind: 'trees', species: [S('birch', { seed: 241, leaves: ['#3a5a90', '#98c0f0'] }, 2), S('willow', { seed: 242, leaves: ['#2a4a7a', '#8ab8e8'] }, 1)] },
  },
  // The Ash Den: the hollow burnt black where the grey wolves were whelped, and fireweed already coming up through it
  regrowth: {
    trees: [S('dead', { bark: '#141210', seed: 51, tall: 1.2 }, 3), S('birch', { leaves: ['#2a4a1a', '#6a9a3a'], seed: 52 }, 0.5)],
    rocks: [S('boulder', { stone: '#4e4a46', top: '#6a8a3a', topAmt: 0.5 }, 2), S('stump', { bark: '#141210', wood: '#2a2420' }, 2), S('log', { bark: '#141210', wood: '#3a2a20' }, 1)],
    decor: [S('flowers', { colors: ['#d8308a', '#f04aa8', '#c8208a'] }, 4), S('fern', { color: ['#3a5a1e', '#7ab040'] }, 2), S('bones', {}, 1), S('ashPile', {}, 1)], decorDensity: 0.08,
    edge: { kind: 'trees', species: [S('dead', { bark: '#141210', seed: 251, tall: 1.5 }, 3), S('dead', { bark: '#1e1a16', seed: 252 }, 1)] },
  },
  // The Ash Court: the Unbound's camp on the north ridge in the first snow: hide tents, war totems, dark pines
  wintercamp: {
    trees: [S('pine', { snow: 0.35, needles: ['#10241c', '#24402e'], seed: 61, tiers: 5 }, 3), S('totem', {}, 1)],
    rocks: [S('tent', {}, 3), S('boulder', { stone: '#5a5e66', top: '#eef2f8', topAmt: 0.9 }, 1), S('log', { bark: '#2a221a' }, 1)],
    decor: [S('snowDrift', {}, 2), S('embers', {}, 1), S('bones', {}, 0.5)], decorDensity: 0.03,
    edge: { kind: 'trees', species: [S('pine', { snow: 0.5, seed: 261, needles: ['#0e201a', '#203a2a'], tiers: 5 }, 3), S('totem', { seed: 262 }, 0.4)] },
  },
  // The Broken Circle: a crater ringed with broken standing stones, rocks lifted off the ground, teal light in the cracks
  aurora: {
    trees: [S('standingStone', { stone: '#3a4448', rune: '#3affc8', seed: 71, tall: 1.4, lean: 0.25 }, 3), S('basalt', { stone: '#2a3436', top: '#4a7a6a', seed: 72 }, 1)],
    rocks: [S('floating', { stone: '#2a3436', crystal: '#5affd0', seed: 73 }, 3), S('standingStone', { stone: '#3a4448', rune: '#3affc8', seed: 74, tall: 0.6, lean: 0.5 }, 2)],
    decor: [S('smallCrystals', { color: '#5affd0' }, 2), S('fern', { color: ['#1a2a2a', '#4a7a6a'] }, 1)], decorDensity: 0.03,
    edge: { kind: 'cliff', species: [S('standingStone', { stone: '#2a3436', rune: '#3affc8', seed: 271, tall: 1.8, lean: 0.3 })], also: [S('floating', { stone: '#2a3436', crystal: '#5affd0', seed: 272 })] },
  },
  // The Unspun Throne: the Pale Keep turned inside out: plum marble, gold in the joints, violet banners on their poles
  velvet: {
    trees: [S('pillar', { stone: '#4a2a48', moss: '#c8a050', seed: 81 }, 3), S('totem', { wood: '#2a1428', cloth: '#6a3a8a', sash: '#c8a050', bone: '#e8d8a0', seed: 82 }, 1)],
    rocks: [S('ruinWall', { stone: '#4a2a48', mortar: '#c8a050', moss: '#6a3a60', seed: 83 }, 3), S('boulder', { stone: '#5a3456', top: '#c8a050', topAmt: 0.4, flat: 0.62, seed: 84 }, 1)],
    decor: [S('smallCrystals', { color: '#e8c070' }, 2), S('smallCrystals', { color: '#c8a0ff', seed: 85 }, 1)], decorDensity: 0.02,
    edge: { kind: 'void', species: [S('floating', { stone: '#4a2a48', crystal: '#e8c070', seed: 281 })] },
  },
  // The Drowned Archive: the Crown's library on the lake floor: shelves fallen half over, kelp, pages, pillars of green stone
  sunkenlib: {
    trees: [S('pillar', { stone: '#4a6a62', moss: '#2a6a4a', seed: 91 }, 2), S('willow', { leaves: ['#0e3a2e', '#2a7a5a'], seed: 92 }, 1)],
    rocks: [S('shelf', {}, 3), S('ruinWall', { stone: '#3a5a54', mortar: '#1a3a34', moss: '#3a8a6a', seed: 93 }, 2), S('boulder', { stone: '#3a5a54', top: '#5aa080', topAmt: 0.8 }, 1)],
    decor: [S('kelp', {}, 3), S('pages', {}, 2), S('reeds', { color: ['#1a4a3a', '#5aa070'] }, 1)], decorDensity: 0.06,
    pools: { kind: 'water', count: 10, size: [4, 9], edge: [S('kelp', {}, 2), S('reeds', {}, 1)] },
    edge: { kind: 'wall', species: [S('shelf', { seed: 291 }), S('ruinWall', { stone: '#2a4a44', mortar: '#123a34', moss: '#2a7a5a', seed: 292 })] },
  },
  // The Last Moment: the last held moment, its colour gone: cream stone, wheels of brass, drops of water hung in the air
  sepia: {
    trees: [S('pillar', { stone: '#e8dcc4', moss: '#c8a050', seed: 101 }, 3), S('crystal', { color: '#fff8e8', core: '#ffffff', seed: 102, tall: 0.6 }, 1)],
    rocks: [S('gearRing', {}, 3), S('ruinWall', { stone: '#e2d6be', mortar: '#c8a050', moss: '#f2ead8', seed: 103 }, 2)],
    decor: [S('smallCrystals', { color: '#ffffff' }, 3)], decorDensity: 0.025,
    edge: { kind: 'void', species: [S('floating', { stone: '#e2d6be', crystal: '#fff4d8', seed: 301 })] },
  },
  // The Loosening: the Seam starting to move: the fire caught again, red in every crack, ash coming down
  loosen: {
    trees: [S('dead', { bark: '#2a1c14', ember: '#ff4a1a', seed: 111, tall: 1.1 }, 3), S('pillar', { stone: '#8a6a52', moss: '#c83a1a', seed: 112 }, 1)],
    rocks: [S('ruinWall', { stone: '#8a6a52', mortar: '#ff5a1a', moss: '#6a4a3a', seed: 113 }, 3), S('lavaRock', { stone: '#3a2a22', vein: '#ff4a1a', seed: 114 }, 1)],
    decor: [S('embers', {}, 3), S('ashPile', {}, 2)], decorDensity: 0.04,
    edge: { kind: 'void', species: [S('floating', { stone: '#6a5446', crystal: '#ff6a2a', seed: 311 })] },
  },
  // Where She Holds: night, and a wall of white-gold light made of someone: spires of it, shards of it in the air
  radiance: {
    trees: [S('crystal', { color: '#ffe8a0', core: '#ffffff', seed: 121, tall: 1.4 }, 3), S('glassSpire', { glass: '#fff0c0', stone: '#c8b48a', seed: 122 }, 1)],
    rocks: [S('floating', { stone: '#4a4232', crystal: '#ffe8a0', seed: 123 }, 3), S('boulder', { stone: '#3a3428', top: '#ffe8a0', topAmt: 0.5, flat: 0.62 }, 1)],
    decor: [S('smallCrystals', { color: '#ffe8a0' }, 3)], decorDensity: 0.03,
    edge: { kind: 'void', species: [S('floating', { stone: '#3a3428', crystal: '#fff0c0', seed: 321 })] },
  },
  // The Shattered Wilds: each region keeps the plants of the land it broke from.
  shattered: {
    shards: {
      verdant: { trees: [S('broadleaf', {}, 2), S('pine', {}, 1)], rocks: [S('boulder', { stone: '#5e626a', top: '#4a7a30', topAmt: 0.85 })], decor: [S('fern', {}, 2), S('bush', {}, 1)] },
      frozen: { trees: [S('pine', { snow: 0.6 }, 2), S('iceSpikes', {}, 1)], rocks: [S('iceRock', {})], decor: [S('smallCrystals', { color: '#bfe8ff' }, 1)] },
      sands: { trees: [S('saguaro', {}, 2), S('dead', { bark: '#8a6a4a', tall: 0.8 }, 1)], rocks: [S('mesa', {})], decor: [S('bones', {}, 1)] },
      ember: { trees: [S('obsidian', {}, 1), S('dead', { bark: '#1e1a18', ember: '#ff6a1a' }, 2)], rocks: [S('lavaRock', {})], decor: [S('embers', {}, 2), S('ashPile', {}, 1)] },
    },
    decorDensity: 0.035,
    edge: { kind: 'cliff', species: [S('boulder', { stone: '#3a3444', top: '#8a6aff', topAmt: 0.3, flat: 1.1 }), S('crystal', { color: '#b090ff', seed: 95 })] },
  },
};
Object.assign(BIOMES, FAR_BIOMES); // (level 200) the Far Lands (farlook.js)

// --- The Wilds' regions ----------------------------------------------------------------
/** A few big Voronoi cells over the map, each one piece of a land. Seeded by the map. */
export function shardField(map) {
  const rnd = makeRnd(map.id.length * 7717 + Math.round(map.radius) * 13);
  const R = map.radius;
  const pts = [];
  const n = 11;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rnd() * 0.5, d = (i === 0 ? 0 : 0.35 + rnd() * 0.6) * R;
    pts.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, k: i % 4 });
  }
  // the middle and the entrance are verdant: the Wilds begin somewhere familiar
  pts[0].k = 0;
  const at = (x, z) => {
    let b = 0, d1 = Infinity, d2 = Infinity;
    for (let i = 0; i < pts.length; i++) {
      // a little wobble so the borders are not straight lines
      const d = (pts[i].x - x) ** 2 + (pts[i].z - z) ** 2;
      if (d < d1) { d2 = d1; d1 = d; b = i; } else if (d < d2) d2 = d;
    }
    return { k: pts[b].k, seam: Math.sqrt(d2) - Math.sqrt(d1) };
  };
  return { pts, at };
}

// --- Building ----------------------------------------------------------------------------
function pick(list, r) {
  const total = list.reduce((s, x) => s + x.w, 0);
  let roll = r * total;
  for (const x of list) if ((roll -= x.w) <= 0) return x;
  return list[list.length - 1];
}

/**
 * Builds the scenery for a map. Returns { group, update(dt, t), pools } where pools are the
 * still water / ice / void patches (for the ground to paint), in world units.
 */
export function buildBiome(map, { quality, mats, fishing = [] }) {
  const look = lookOf(map);
  const B = BIOMES[look] || BIOMES.forest;
  const group = new THREE.Group();
  const R = map.radius;
  const rnd = makeRnd(map.id.length * 104729 + Math.round(R) * 31 + 5);
  const field = look === 'shattered' ? shardField(map) : null;
  const listsAt = (x, z) => (field ? B.shards[SHARDS[field.at(x, z).k]] : B);

  // Instances by species (one draw call per species and material).
  const buckets = new Map();
  const cache = new Map();
  const geoOf = (sp) => {
    const key = sp.name + JSON.stringify(sp.opts);
    if (!cache.has(key)) {
      // (1.64) the nature kit's model of this species where it has one (naturekit.js), else the drawn one
      const fn = TREES[sp.name] || ROCKS[sp.name] || DECOR[sp.name];
      cache.set(key, (mats.kit && kitSpecies(sp.name, sp.opts)) || fn(sp.opts));
    }
    return { key, geo: cache.get(key) };
  };
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
  // Instances are grouped by sector as well as by species, so whatever is off-screen is
  // skipped whole (one map-wide mesh would always be drawn, and drawn again for shadows).
  const SECTOR = 22;
  const place = (sp, x, y, z, turn, sx, sy = sx, sz = sx, shade = 1, { shadow = true, tilt = 0 } = {}) => {
    const { key: sk, geo } = geoOf(sp);
    const key = `${sk}|${Math.floor(x / SECTOR)},${Math.floor(z / SECTOR)}|${shadow}`;
    if (!buckets.has(key)) buckets.set(key, { geo, list: [], shadow });
    e.set(tilt, turn, 0);
    const fit = geo.fit || 1, fitY = geo.fitY || fit; // (1.64) a kit model is one unit tall (or wide): to the drawn one's size
    m.compose(v.set(x, y, z), q.setFromEuler(e), s.set(sx * fit, sy * fitY, sz * fit));
    buckets.get(key).list.push([m.clone(), shade]);
  };

  // Solid things: the simulation's trees and rocks, as this land's species.
  map.obstacles.forEach((o, i) => {
    if (o.kind !== 'tree' && o.kind !== 'rock') return;
    const L = listsAt(o.x, o.z);
    const r = ((i * 0.6180339 + 0.13) % 1);
    const sp = pick(o.kind === 'tree' ? L.trees : L.rocks, r);
    const shade = 0.86 + ((i * 0.37) % 1) * 0.28;
    if (o.kind === 'tree') place(sp, o.x, 0, o.z, o.turn, o.scale, o.scale, o.scale, shade);
    else place(sp, o.x, 0, o.z, o.turn * 2, o.r * 1.05, o.r * (0.85 + ((i * 0.29) % 1) * 0.3), o.r * 1.05, shade);
  });

  // (2.4.2) Brush (sim/maps.js BRUSH): a thicket of this land's own bushes, chest high, that a hero walks into and hides in.
  // A land with no bushes of its own gets a dry one.
  const blooms = []; // (2.72.0) the flowers a hidewish wears
  map.obstacles.forEach((o, i) => {
    if (o.kind !== 'brush') return;
    const L = listsAt(o.x, o.z);
    const own = [...(L.decor || []), ...((L.edge && L.edge.species) || [])].find((sp) => sp.name === 'bush');
    const leaves = BRUSH_LEAVES[look]; // (2.15.2) a land with no bush of its own: one in its own colours (it was always olive)
    const sp = own || S('bush', { leaves: leaves || ['#4a4a24', '#9a9048'], seed: 7 + (i % 3) });
    const br = makeRnd(i * 7919 + 17);
    const N = Math.round(o.r * o.r * 2.6);
    for (let k = 0; k < N; k++) {
      // golden-angle rings fill the disc evenly, each bush a little off its spot; the outer ones lower, so it reads as a mound
      const f = Math.sqrt((k + 0.5) / N), a = k * 2.39996 + br() * 0.5, rr = f * (o.r - 0.35);
      const sc = (2.3 - f * 0.6) * (0.85 + br() * 0.3);
      place(own ? { ...sp, opts: { ...sp.opts, seed: (sp.opts.seed || 1) + (k % 3) } } : sp, o.x + Math.cos(a) * rr, 0, o.z + Math.sin(a) * rr, br() * 6.28, sc * 1.15, sc, sc * 1.15, (1.1 - 0.5 * f * f) * (0.62 + br() * 0.5)); // (2.51.2) each its own shade, darker toward the rim: seen from above it was one flat disc of straw
      // (2.72.0) pale eyes of flowers over it, and here and there a strip of cloth somebody tied on: a thicket like this hides you because someone once wished not to be found (story: ui/lore.js)
      if (k % 2 === 0) blooms.push({ x: o.x + Math.cos(a) * rr * 1.02, z: o.z + Math.sin(a) * rr * 1.02, y: sc * HIDE_TOP * (1 - 0.1 * f), s: 0.55 + br() * 0.4, a: br() * 6.28, t: (br() - 0.5) * 0.7, tag: k % 12 === 0 });
    }
  });

  if (blooms.length) group.add(hidewishBlooms(blooms));

  // Pools: water, ice, glowing spore-water or holes into the stars. Not solid: shallow.
  const pools = [];
  // (1.69) fishing pools (sim/fishing.js) are the land's own water: painted into the ground, dug into the hills, waded
  // in and dressed at the shore like any other pool here. A land with no water of its own gets plain water for them.
  // (1.70.1) and its shore is dressed as that land would dress it: palms and dry reeds round an oasis, black rock round a
  // hot spring, wind-worn stone on the Cliffs (a ring of green reeds in the Dunes looked like nothing that grows there)
  const SHORE = {
    desert: [S('palm', {}, 2), S('reeds', { color: ['#6a6a34', '#c8b870'] }, 3), S('boulder', { stone: '#a87850', top: '#e0c088', topAmt: 0.7 }, 1)],
    volcano: [S('lavaRock', {}, 3), S('boulder', { stone: '#2a1e1c', top: '#4a3430', topAmt: 0.4 }, 2)],
    ash: [S('boulder', { stone: '#4a4440', top: '#9a948e', topAmt: 0.5 }, 2), S('reeds', { color: ['#3a302a', '#8a7a60'] }, 3)],
    storm: [S('windRock', {}, 1), S('boulder', { stone: '#4e5664', top: '#7a8494', topAmt: 0.5 }, 2), S('reeds', { color: ['#3a4448', '#7a8a88'] }, 2)],
  };
  const PB = B.pools || (fishing.length ? { kind: 'water', count: 0, size: [4, 6], edge: SHORE[look] || [S('reeds', {}, 3), S('lilypads', {}, 2)] } : null);
  if (PB) {
    // (1.85) laid out by the game (sim/landwater.js), so chests and the like keep off them; dressed here
    for (const p of landPools(map).pools) pools.push(p);
    // ground cover around the shores
    for (const p of pools) {
      const n = Math.round(p.r * 2.2);
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + rnd() * 0.4, d = poolRadius(p, a) * (0.85 + rnd() * 0.25);
        const sp = pick(PB.edge, rnd());
        const inside = sp.name === 'lilypads';
        const dd = inside ? d * 0.55 : d;
        place(sp, p.x + Math.cos(a) * dd, inside ? 0.02 : 0, p.z + Math.sin(a) * dd, rnd() * 6.28, 0.8 + rnd() * 0.6, undefined, undefined, 1, { shadow: false });
      }
    }
  }

  // Ground cover: walk-through plants and odds and ends.
  const area = Math.PI * R * R;
  const density = (B.decorDensity ?? 0.03) * (quality === 'low' || quality === 'lowest' ? 0.35 : quality === 'medium' ? 0.75 : 1);
  const nDecor = Math.min(1600, Math.round(area * density));
  if (nDecor) {
    const spots = scatterSpots(map, nDecor, map.id.length * 7919 + 17, { minGap: 0.6 });
    for (const [x, z, a, b] of spots) {
      if (pools.some((p) => Math.hypot(p.x - x, p.z - z) < p.r * 1.05)) continue;
      if (map.dun && !(dunWalk(map.dun, x + 0.7, z + 0.7) && dunWalk(map.dun, x - 0.7, z - 0.7))) continue; // (2.107.0) not in the walls of a floor
      const SL = map.dress && map.dress.slip; if (SL && (Math.abs(x) < SL.w / 2 + 1 || (Math.abs(x) < 12 && a > 0.3))) continue; // (2.123.0) nothing grows on a slipway
      const L = listsAt(x, z);
      if (!L.decor || !L.decor.length) continue;
      const sp = pick(L.decor, a);
      if (sp.w === 0 || (map.dream && (sp.name === 'heather' || Math.hypot(x, z) < 11))) continue; // (2.94.0: a street people live in is swept)
      place(sp, x, 0, z, b * 6.28, 0.75 + b * 0.6, undefined, undefined, 0.85 + a * 0.3, { shadow: false });
    }
  }

  // The edge of the map.
  const E = B.edge;
  if (map.dun) { // (2.107.0) a floor's rooms (render/dungeonfx.js): the land's own stones and bushes along the walls, instead of a ring round the map
    const low = quality === 'low' || quality === 'lowest', own = [...(B.rocks || []), ...((E && E.kind !== 'trees' && E.species) || []), ...(B.decor || []), ...((E && E.also) || [])].filter((sp) => sp && sp.w !== 0 && WALL_GROWTH.has(sp.name));
    if (own.length) for (const o of dungeonEdge(map.dun, rnd)) { if (low && rnd() < 0.6) continue; const sp = pick(own, rnd()), rock = !!ROCKS[sp.name], k = rock ? o.s : o.s * 1.5; place(sp, o.x, o.y, o.z, o.turn, k, k, k, o.shade, { shadow: false }); }
  } else if (E) {
    const ring = (rr, n, list, scale, jitter = 0.5) => {
      for (let i = 0; i < n; i++) {
        const a = ((i + rnd() * jitter) / n) * Math.PI * 2;
        const d = rr + rnd() * 2.2;
        const sp = pick(list, rnd());
        const sc = scale[0] + rnd() * (scale[1] - scale[0]);
        const isRock = !!ROCKS[sp.name];
        place(sp, Math.cos(a) * d, isRock ? -0.2 : 0, Math.sin(a) * d, rnd() * 6.28, sc, sc * (isRock ? 0.9 + rnd() * 0.8 : 1), sc, 0.75 + rnd() * 0.3);
      }
    };
    const circ = Math.PI * 2 * R;
    // the far rings are mostly hidden by the near ones: fewer of them on lower settings
    const far = quality === 'low' || quality === 'lowest' ? 0 : quality === 'medium' ? 0.6 : 1;
    if (E.kind === 'trees') {
      ring(R + 1.8, Math.round(circ / 2.5), E.species, [1.1, 1.7]);
      if (far) ring(R + 5.5, Math.round((circ / 3.4) * far), E.species, [1.4, 2.1]);
    } else if (E.kind === 'cliff' || E.kind === 'lava') {
      ring(R + 1.9, Math.round(circ / 2.3), E.species, [1.4, 2.3]);
      if (far) ring(R + 5.5, Math.round((circ / 3.2) * far), E.species, [2.0, 3.2]);
      if (E.also) ring(R + 3.6, Math.round(circ / 7), E.also, [1.2, 1.7]);
    } else if (E.kind === 'wall') {
      // ruined walls along the rim: courses of stone, with gaps
      const n = Math.round(circ / 2.1);
      for (let i = 0; i < n; i++) {
        if (rnd() < 0.12) continue;
        const a = (i / n) * Math.PI * 2;
        const sp = pick(E.species, rnd());
        place(sp, Math.cos(a) * (R + 2.2), 0, Math.sin(a) * (R + 2.2), -a - Math.PI / 2 + (rnd() - 0.5) * 0.15, 1.0, 1.1 + rnd() * 0.9, 1.0, 0.8 + rnd() * 0.25);
      }
      ring(R + 5.5, Math.round(circ / 3), [S('boulder', { stone: '#4e4e58', top: '#3a4a30', topAmt: 0.4 })], [1.4, 2.4]);
    } else if (E.kind === 'void') {
      // floating stones drifting off into the dark
      for (let i = 0; i < Math.round(circ / 6); i++) {
        const a = rnd() * Math.PI * 2, d = R + 3 + rnd() * 14;
        const sp = pick(E.species, rnd());
        const sc = 0.8 + rnd() * 1.8;
        place(sp, Math.cos(a) * d, -1 + rnd() * 3, Math.sin(a) * d, rnd() * 6.28, sc, sc, sc, 0.8);
      }
    }
  }

  // Turn the buckets into instanced meshes.
  for (const { geo, list, shadow } of buckets.values()) {
    for (const kind of ['solid', 'gloss', 'glow']) {
      if (!geo[kind]) continue;
      const mesh = new THREE.InstancedMesh(geo[kind], mats[kind], list.length);
      const c = new THREE.Color();
      list.forEach(([mm, shade], n) => {
        mesh.setMatrixAt(n, mm);
        if (kind !== 'glow') mesh.setColorAt(n, c.setScalar(shade));
      });
      mesh.castShadow = shadow && kind !== 'glow';
      mesh.receiveShadow = kind !== 'glow';
      mesh.computeBoundingSphere();
      group.add(mesh);
    }
    // (1.64) a kit model: one mesh for each of its materials (bark, leaves)
    for (const L of geo.layers || []) {
      const mat = mats.kit && mats.kit[L.mat];
      if (!mat) continue;
      const mesh = new THREE.InstancedMesh(L.geo, mat, list.length);
      const c = new THREE.Color();
      list.forEach(([mm, shade], n) => { mesh.setMatrixAt(n, mm); mesh.setColorAt(n, c.setScalar(shade)); });
      mesh.castShadow = shadow;
      mesh.receiveShadow = !KIT_LEAFY.has(L.mat); // a crown shadowing its own leaves goes black inside: leaves take light, and give shade
      mesh.computeBoundingSphere();
      group.add(mesh);
    }
  }
  group.userData.kit = !!mats.kit;
  return { group, pools, field, look };
}

const HIDE_TOP = 1.02;
/** (2.72.0) What marks a hidewish out from any other bush, near or far: small flowers with a light of their own, shut like eyes, and wish-strips tied among them. One mesh to a land. */
export const HIDEWISH = { value: 0 }; // 0 to 1: how open they are (somebody is hidden: renderer.js)
let hideMat = null;
function hidewishBlooms(list) {
  const pos = [], col = [], idx = [], tri = (pts, c0, c1) => { const n = pos.length / 3; pts.forEach((p, i) => { pos.push(...p); const c = i === 0 ? c0 : c1; col.push(...c); }); for (let i = 1; i < pts.length - 1; i++) idx.push(n, n + i, n + i + 1); };
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, d = 0.34, r = 0.13, c = Math.cos(a), s = Math.sin(a); tri([[0, 0, 0], [c * d * 0.6 - s * r, 0.1, s * d * 0.6 + c * r], [c * d, 0.05, s * d], [c * d * 0.6 + s * r, 0.1, s * d * 0.6 - c * r]], [1.0, 0.9, 0.5], i % 2 ? [0.3, 0.72, 0.95] : [0.5, 0.56, 0.98]); }
  const flower = new THREE.BufferGeometry(); flower.setAttribute('position', new THREE.Float32BufferAttribute(pos.slice(), 3)); flower.setAttribute('color', new THREE.Float32BufferAttribute(col.slice(), 3)); flower.setIndex(idx.slice());
  pos.length = col.length = idx.length = 0;
  for (let i = 0; i < 5; i++) { const y0 = -i * 0.17, y1 = y0 - 0.17, z0 = Math.sin(i * 1.1) * 0.09, z1 = Math.sin((i + 1) * 1.1) * 0.09, w = 0.055; tri([[-w, y0, z0], [w, y0, z0], [w, y1, z1], [-w, y1, z1]], [0.93, 0.88, 0.76], i === 4 ? [0.75, 0.62, 0.42] : [0.96, 0.92, 0.82]); }
  const strip = new THREE.BufferGeometry(); strip.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); strip.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); strip.setIndex(idx);
  if (!hideMat) {
    hideMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
    hideMat.onBeforeCompile = (sh) => { sh.uniforms.uOpen = HIDEWISH; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uOpen;').replace('#include <opaque_fragment>', 'outgoingLight *= 0.34 + 0.16 * uOpen;\n#include <opaque_fragment>'); };
    hideMat.customProgramCacheKey = () => 'awHidewish';
  }
  const g = new THREE.Group(), O = new THREE.Object3D();
  for (const [geo, L, up] of [[flower, list, 0.05], [strip, list.filter((b) => b.tag), -0.02]]) {
    if (!L.length) continue;
    const m = new THREE.InstancedMesh(geo, hideMat, L.length);
    L.forEach((b, i) => { O.position.set(b.x, b.y + up, b.z); O.rotation.set(geo === strip ? 0 : b.t, b.a, geo === strip ? b.t * 0.4 : b.t * 0.6); O.scale.setScalar(geo === strip ? 1.1 : b.s); O.updateMatrix(); m.setMatrixAt(i, O.matrix); });
    m.computeBoundingSphere(); g.add(m);
  }
  return g;
}

/** The radius of a pool at angle a (an irregular, wobbly blob). */
/** (1.69) What this land's pools are made of (plain water where it has none of its own but a fishing pool). */
export const poolKind = (B, pools) => (B && B.pools && B.pools.kind) || (pools && pools.length ? 'water' : undefined);
export { poolRadius } from '../sim/landwater.js'; // (1.85)

/** Materials shared by every species on a map. */
/**
 * (1.9.6) See-through: what stands between the camera and the hero (a tree's crown, a tall rock) dissolves in a
 * soft dither around them, so you never lose your hero under the canopy. The renderer sets these each frame.
 *   awHero: the hero's feet (world)   awCamDir: from the hero towards the camera (unit)   awSee: radius in m (0 = off)
 */
export const SEE = { awHero: { value: new THREE.Vector3() }, awCamDir: { value: new THREE.Vector3(0, 1, 0) }, awSee: { value: 0 } };
export function seeThrough(mat) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, SEE);
    sh.vertexShader = 'varying vec3 awSeeW;\n' + sh.vertexShader.replace(
      '#include <project_vertex>',
      `#include <project_vertex>
  {
    vec4 awS = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
    awS = instanceMatrix * awS;
#endif
    awS = modelMatrix * awS;
#if defined(AW_TERRAIN) && !defined(AW_NOLIFT)
    awS.y += awLift(awS.xz);
#endif
    awSeeW = awS.xyz;
  }`,
    );
    sh.fragmentShader = 'varying vec3 awSeeW;\nuniform vec3 awHero;\nuniform vec3 awCamDir;\nuniform float awSee;\n' + sh.fragmentShader.replace(
      '#include <clipping_planes_fragment>',
      `#include <clipping_planes_fragment>
  if (awSee > 0.0 && awSeeW.y > awHero.y + 0.8) {
    // where the line from the hero up to the camera is, at this height; near it, thin the leaves out
    vec2 awQ = awHero.xz + awCamDir.xz * ((awSeeW.y - awHero.y) / max(awCamDir.y, 0.05));
    float awIn = 1.0 - smoothstep(awSee * 0.82, awSee, length(awSeeW.xz - awQ));
    awIn *= smoothstep(0.8, 2.2, awSeeW.y - awHero.y);
    float awN = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    if (awIn * 0.9 > awN) discard;
  }`,
    );
  };
  mat.customProgramCacheKey = () => 'awSee';
  return mat;
}

/** (1.64) Leaves and fronds are flat cards seen from both sides: lit by the normal they were given (the crown's own
 * roundness, naturekit.js), never turned over for the back face, which would light half of every crown inside out. */
function leafLit(mat) {
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    if (prev) prev(sh, r);
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'));
  };
  mat.customProgramCacheKey = () => 'awSee|leaf';
  return mat;
}

export function biomeMaterials(quality = 'high') {
  // (1.64) the nature kit's materials, once it is in: the game's colours (per vertex) over the pack's grain or cut-out.
  // Not on the lowest setting, which is for machines that need every triangle back: there the drawn species stay.
  let kit = null;
  if (kitReady() && quality !== 'lowest') {
    kit = {};
    for (const name of Object.keys(KIT_TEX)) {
      const leafy = KIT_LEAFY.has(name);
      const m = seeThrough(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: leafy ? 0.82 : 0.92, metalness: 0, map: kitTexture(name), ...(leafy ? { alphaTest: 0.42, side: THREE.DoubleSide } : {}) }));
      if (MADE_GLOW[name] && m.map) { m.emissive = new THREE.Color(0xffffff); m.emissiveMap = m.map; m.emissiveIntensity = MADE_GLOW[name]; } // (1.69) crystal and ice hold a light of their own
      if (name === 'Made_mushroom') {
        // (1.71.5) Ko Ko: "The gloomcap hallow map's mushrooms do not fit the surrounding". The model's own painting is a red
        // toadstool in daylight; in the Hollow's violet dark it stood out like a sign. Its painting is read here in grey only
        // (the land's own cap colour, given as vertex colour, does the colouring), and what was white on it (the spots, the
        // gills) glows a cold cyan, as the Hollow's small fungi do.
        m.emissive = new THREE.Color(0x5af0e0); m.emissiveMap = m.map; m.emissiveIntensity = 0.55;
        m.onBeforeCompile = (sh) => {
          sh.fragmentShader = sh.fragmentShader
            .replace('#include <map_fragment>', `#ifdef USE_MAP
  vec4 sampledDiffuseColor = texture2D( map, vMapUv );
  float lum = dot( sampledDiffuseColor.rgb, vec3( 0.3, 0.59, 0.11 ) );
  diffuseColor.rgb *= vec3( lum * 1.35 );
#endif`)
            .replace('#include <emissivemap_fragment>', `#ifdef USE_EMISSIVEMAP
  vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
  float glowLum = smoothstep( 0.55, 0.85, dot( emissiveColor.rgb, vec3( 0.3, 0.59, 0.11 ) ) );
  totalEmissiveRadiance *= glowLum;
#endif`);
        };
        m.customProgramCacheKey = () => 'made-mushroom-grey';
      }
      kit[name] = leafy ? leafLit(m) : m;
    }
  }
  return {
    solid: seeThrough(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0, side: THREE.DoubleSide })),
    gloss: seeThrough(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, metalness: 0.15 })),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
    kit,
  };
}
