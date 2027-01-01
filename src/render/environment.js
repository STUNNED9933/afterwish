// The look of the world (0.34): painted ground, smoother rocks and trees, grass and
// pebbles, drifting motes, and the materials that make it all feel like one place.
// Drawing only: nothing here changes the game, and all of it is made from code at load
// (no texture files), so the download stays small. Seeded, so a map looks the same every time.
import { FAR_GROUND, FAR_MOOD } from './farlook.js'; // (2.57.0)
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// --- Quality --------------------------------------------------------------------------
// low: no shadows, no grass, simple ground. medium: shadows, grass, full ground.
// high: everything, plus bloom and colour grading.
export const QUALITY = {
  low: { shadows: false, grass: 0, pebbles: 0.4, bump: false, octaves: 3, post: false, pixelRatio: 1, motes: 80, shadowMap: 1024 },
  medium: { shadows: true, grass: 0.55, pebbles: 0.8, bump: true, octaves: 4, post: false, pixelRatio: 1.25, motes: 160, shadowMap: 1536 },
  // (0.54.9) for a weak or software-only graphics chip: Low, drawn at a lower resolution and scaled up
  lowest: { shadows: false, grass: 0, pebbles: 0.2, bump: false, octaves: 2, post: false, pixelRatio: 0.6, motes: 0, shadowMap: 512 },
  high: { shadows: true, grass: 1, pebbles: 1, bump: true, octaves: 5, post: true, pixelRatio: 1.75, motes: 260, shadowMap: 2048 },
};

// --- Ground palettes by theme ---------------------------------------------------------
// a: the main ground, b: darker patches, c: worn / dirt patches, top: what settles on rocks
// (moss, ash, snow), crack: veins that glow (with strength), wet: puddles, stones: flagstones.
export const GROUND = {
  town: { path: '#7a6448', a: '#4a6236', b: '#2e3e24', c: '#6a5940', top: '#5a7a3a', grass: ['#4a6a2e', '#86a848'], debris: 'pebble', light: 0xffc890 },
  forest: { path: '#6a5438', a: '#3e5e30', b: '#26381f', c: '#5a4a32', top: '#4a7a36', grass: ['#3a5a26', '#7aa840'], debris: 'pebble', light: 0xffc890 },
  // (1.7) Lacuna's Brightwater: a bright meadow with clear ponds along the river
  meadow: { path: '#7a6444', poolColor: '#3d84b0', poolGlow: '#16405e', a: '#4f7a36', b: '#2e4a24', c: '#6a5a3a', top: '#5a8a3a', wet: 0.25, grass: ['#4a7a2e', '#9ac852'], debris: 'pebble', light: 0xfff0c8 },
  // (2.43.0) the fen's ground came out near black, and what crossed it could not be seen: peat and moss under a pale mist now
  swamp: { path: '#6a5c40', poolColor: '#35625a', poolGlow: '#174640', a: '#46634e', b: '#2c443a', c: '#615c40', top: '#5a7e4a', wet: 0.75, grass: ['#3e6448', '#93b066'], tall: 1.8, debris: 'pebble', light: 0xc8ffd8 },
  ash: { path: '#2e2622', a: '#4a4440', b: '#2a2624', c: '#6e6862', top: '#9a948e', grass: ['#3a302a', '#6a5a48'], dry: true, debris: 'pebble', light: 0xffb070 },
  keep: { path: '#5e5c66', a: '#46464f', b: '#2a2a32', c: '#5a5862', top: '#6a6b74', stones: true, grass: ['#2e3a2a', '#4a5a3a'], sparse: 0.35, debris: 'rubble', light: 0xd8e4ff },
  frost: { pebbles: 0.25, path: '#7890a4', a: '#8fa6b8', b: '#5c7486', c: '#d6e4ee', top: '#eef6fc', wet: 0.45, bright: 0.55, grass: ['#9ab8c8', '#e0f0f8'], shards: true, sparse: 0.5, debris: 'pebble', light: 0xd8ecff },
  desert: { path: '#8e6a3c', a: '#a8824c', b: '#7e5f36', c: '#c7a46a', top: '#c8a870', ripple: true, bright: 0.7, grass: ['#8a7a3a', '#c4a85a'], dry: true, sparse: 0.25, debris: 'pebble', light: 0xffd8a0 },
  fungal: { path: '#5c4a70', poolColor: '#12061c', poolGlow: '#3a1066', crackKind: 2, a: '#4a3c68', b: '#2c2140', c: '#64507a', top: '#6a4a7a', crack: ['#c04aff', 0.7], grass: ['#3a2a4a', '#9a5ac0'], caps: true, sparse: 0.3, debris: 'pebble', light: 0xe0b0ff },
  storm: { path: '#5a5e66', a: '#38404c', b: '#20252e', c: '#56606e', top: '#6a7484', grass: ['#3a4448', '#6a7a78'], dry: true, sparse: 0.5, debris: 'rubble', light: 0xc8dcff },
  volcano: { lavaEdge: true, a: '#3a2a26', b: '#1c1210', c: '#4c3630', top: '#5a4038', crack: ['#ff5a14', 2.2], grass: ['#2a1c18', '#4a2a20'], dry: true, sparse: 0.3, debris: 'rubble', light: 0xffa060 },
  astral: { voidEdge: true, path: '#4e4a86', poolGlow: '#3a6aff', a: '#38356c', b: '#1f1d46', c: '#4a4788', top: '#5a5aa8', crack: ['#6aa8ff', 1.0], grass: ['#3a3a7a', '#8fd8ff'], shards: true, sparse: 0.6, debris: 'pebble', light: 0xb8c8ff },
  // The Deep (0.54): each Primordial's domain, darker than anything above it
  deepash: { path: '#1a1210', a: '#221a16', b: '#0e0a08', c: '#3a2e28', top: '#6a605a', crack: ['#ff4a0a', 2.6], grass: ['#1a1210', '#3a2418'], dry: true, sparse: 0.2, debris: 'rubble', light: 0xff8a50 },
  drowned: { path: '#1a2a2a', poolColor: '#0a2a2e', poolGlow: '#0a4a4a', a: '#16282a', b: '#0a1416', c: '#2a3a36', top: '#3a5a52', wet: 0.95, stones: true, grass: ['#1a3430', '#3a5a4a'], tall: 1.6, sparse: 0.4, debris: 'rubble', light: 0x9ae8e0 },
  rootdeep: { path: '#24180e', poolColor: '#141a08', poolGlow: '#2a4a10', crackKind: 2, a: '#241c12', b: '#120c06', c: '#3a2a18', top: '#4a5a2a', crack: ['#8ad04a', 0.9], grass: ['#2a3418', '#5a7a2a'], tall: 2, debris: 'pebble', light: 0xd8ffa0 },
  choir: { path: '#5a6878', a: '#3a4452', b: '#202832', c: '#6a7a8c', top: '#c8dcf0', crack: ['#9ad0ff', 1.2], grass: ['#5a6a7a', '#c8e0f8'], shards: true, sparse: 0.3, debris: 'rubble', light: 0xd8ecff },
  // Caelum (0.64): pale stone paving above the clouds, gold in the joints
  seam: { voidEdge: true, path: '#ded4c2', a: '#a49a88', b: '#7a7062', c: '#c4b9a4', top: '#efe6d4', crack: ['#ffb04a', 0.9], grass: ['#bdb29c', '#e4d8c0'], stones: true, sparse: 0.15, debris: 'rubble', light: 0xffe2b0 }, // (1.11)
  pale: { voidEdge: true, path: '#e4dee6', a: '#aaa2ac', b: '#7e7684', c: '#ccc4cc', top: '#f4f0f4', crack: ['#b08aff', 0.8], grass: ['#c8c0cc', '#ece4f0'], stones: true, sparse: 0.2, debris: 'rubble', light: 0xf0e4ff },
  caelum: { voidEdge: true, path: '#e8e0cc', a: '#b8b0a0', b: '#8a8478', c: '#d0c8b8', top: '#f4efe4', crack: ['#e8b850', 0.8], grass: ['#c8c0a8', '#f0e8d0'], stones: true, sparse: 0.25, debris: 'rubble', light: 0xfff2d8 },
  quiet: { voidEdge: true, a: '#16141a', b: '#08070a', c: '#222028', top: '#3a3842', grass: ['#18161c', '#2a2830'], dry: true, sparse: 0.1, debris: 'pebble', light: 0x8a84a0 },
  // Asterfell (0.39): paved streets of the Queen's city, star-glass glowing gold in the cracks.
  // The Shattered Wilds (0.41): drawn per region (see biomes.js shardField); these are the verdant pieces.
  shattered: { path: '#5a4a3a', a: '#3e5a30', b: '#26381f', c: '#5a4a32', top: '#4a7a36', grass: ['#3a5a26', '#7aa840'], sparse: 0.5, debris: 'rubble', light: 0xd8c8ff },
  // (1.22) Lacuna, each map its own (biomes.js LACUNA_LOOK): none of them Votum's
  dawnglade: { path: '#8a7452', a: '#5e7a3a', b: '#3a5228', c: '#8a7a4e', top: '#9ab04a', wet: 0.3, grass: ['#6a8a3a', '#d8d070'], debris: 'pebble', light: 0xffd8c0 }, // the Tear Glade: moss at first light, dew
  farmland: { path: '#8a6a3e', poolColor: '#3a92c0', poolGlow: '#1a4a6a', a: '#94793a', b: '#5f662c', c: '#b0934e', top: '#a08a3a', wet: 0.1, bright: 0.7, grass: ['#8a7a32', '#d8bc5c'], debris: 'pebble', light: 0xfff0c0 }, // Brightwater: high summer, the fields ripe
  moor: { path: '#6a5a44', a: '#5a5a3a', b: '#3a3a2a', c: '#7a6a4e', top: '#7a6a8a', grass: ['#5a5a3a', '#9a8a6a'], sparse: 0.55, debris: 'rubble', light: 0xe0e4f0 }, // Cairnfold: heather moor under cloud
  autumn: { path: '#7c6c52', a: '#646a42', b: '#434c36', c: '#80774e', top: '#8c8c5c', grass: ['#6e7640', '#c6b868'], debris: 'pebble', light: 0xffe2b4 }, // the North Watchtower: late autumn on the ridge, straw and olive, a clear cold evening (2.87.1)
  bluehour: { path: '#3a4a6a', poolColor: '#0a2a4a', poolGlow: '#3ab8ff', crackKind: 2, a: '#22304a', b: '#141c30', c: '#34466a', top: '#8ab8e8', crack: ['#7ad8ff', 0.9], grass: ['#3a4a6a', '#a8d0f0'], sparse: 0.4, debris: 'pebble', light: 0xb8d8ff }, // the Tear: woods out of a memory
  regrowth: { path: '#3a3430', a: '#4a4640', b: '#2a2624', c: '#5e5a52', top: '#6a8a3a', grass: ['#4a6a2a', '#8ab04a'], sparse: 0.45, debris: 'pebble', light: 0xffd0b0 }, // the Ash Den: burnt, and green coming through
  wintercamp: { path: '#5a5048', a: '#c4ccd8', b: '#8a94a6', c: '#eef2f8', top: '#f4f8fc', wet: 0.2, bright: 0.6, grass: ['#6a7484', '#c8d0dc'], sparse: 0.5, debris: 'rubble', light: 0xd8e4ff }, // the Ash Court: first snow, campfires
  aurora: { path: '#2a3438', a: '#1a2428', b: '#0c1214', c: '#2a3a3e', top: '#4ab8a0', crack: ['#3affc8', 1.4], crackKind: 2, grass: ['#1a2a2a', '#4a7a6a'], sparse: 0.3, debris: 'rubble', light: 0x9affd8 }, // the Broken Circle: under the aurora
  velvet: { path: '#4a2a4a', a: '#3a2238', b: '#1e1020', c: '#5a3456', top: '#c8a050', crack: ['#e8b850', 1.0], stones: true, grass: ['#3a2238', '#6a3a60'], sparse: 0.15, debris: 'rubble', light: 0xe8c8ff }, // the Unspun Throne: plum marble, gold in the joints
  sunkenlib: { path: '#2a5050', poolColor: '#0a4a4a', poolGlow: '#2ad8c8', a: '#2a5a50', b: '#163a36', c: '#3a6a5a', top: '#5aa080', wet: 0.85, stones: true, grass: ['#1a4a3a', '#5aa070'], tall: 1.4, sparse: 0.4, debris: 'rubble', light: 0x9affea }, // the Drowned Archive: the lake's floor, light from above
  sepia: { voidEdge: true, path: '#e8dcc4', a: '#c8bca4', b: '#a89c84', c: '#ddd2bc', top: '#f6efe0', crack: ['#c8a050', 0.5], stones: true, grass: ['#d8ccb4', '#f2e8d4'], sparse: 0.1, debris: 'rubble', light: 0xfff4e0, bright: 0.7 }, // the Last Moment: everything still, the colour gone out of it
  loosen: { voidEdge: true, path: '#8a7058', a: '#6a5446', b: '#3e2e26', c: '#8a6a52', top: '#c8a080', crack: ['#ff4a1a', 1.8], stones: true, grass: ['#6a5040', '#a08060'], sparse: 0.15, debris: 'rubble', light: 0xffa070 }, // the Loosening: the Seam moving, cracks running red
  radiance: { voidEdge: true, path: '#c8b48a', a: '#4a4232', b: '#221e16', c: '#6a5c40', top: '#ffe8a0', crack: ['#ffd870', 2.0], stones: true, grass: ['#5a4e36', '#c8a860'], sparse: 0.12, debris: 'rubble', light: 0xffe8b0 }, // Where She Holds: a wall of white-gold light, at night
  glass: { paving: true, crackKind: 3, a: '#988266', b: '#6a5844', c: '#b49c7c', top: '#c4ae8c', stones: true, crack: ['#ffd27a', 0.8], grass: ['#a08a4a', '#e0c070'], shards: true, sparse: 0.2, debris: 'rubble', light: 0xffd8a0 },
};

// Each map's mood (0.34.1): bright daylight for the cheerful places, dusk for the uneasy ones,
// night only where it belongs. sky/sun/hero: light strengths; haze: how far the fog sits;
// vignette and bloom: the High setting's grade.
export const MOODS = {
  day: { sky: 1.85, skyTint: 0xd0e2ff, bounce: 0x6a5a3e, sun: 3.5, sunColor: 0xfff2dc, hero: 6, haze: 0xa9bfcc, hazeMix: 0.8, near: 50, far: 140, vignette: 0.14, bloom: 0.3 },
  dusk: { sky: 1.0, skyTint: 0xb4c4ff, bounce: 0x3a2a24, sun: 2.5, sunColor: 0xffd8b0, hero: 34, haze: 0x6a6070, hazeMix: 0.35, near: 40, far: 110, vignette: 0.24, bloom: 0.45 },
  fenmist: { sky: 1.4, skyTint: 0xcdeede, bounce: 0x39453a, sun: 2.7, sunColor: 0xfff0cc, hero: 20, haze: 0x86a698, hazeMix: 0.55, near: 36, far: 108, vignette: 0.2, bloom: 0.42 }, // (2.43.0)
  // Asterfell: warm light through the sand overhead, a city on its happiest day.
  amber: { sky: 1.2, skyTint: 0xf2e0c8, bounce: 0x5a4632, sun: 2.6, sunColor: 0xffdcaa, hero: 14, haze: 0xb49a7a, hazeMix: 0.55, near: 46, far: 130, vignette: 0.2, bloom: 0.42 },
  // The Wilds (0.41): a torn violet dusk.
  rift: { sky: 1.05, skyTint: 0xc8b4ff, bounce: 0x2a2030, sun: 2.4, sunColor: 0xffe2d0, hero: 30, haze: 0x4a3a66, hazeMix: 0.45, near: 44, far: 120, vignette: 0.24, bloom: 0.5 },
  // Warden's Keep (0.41): cold moonlight over the ruins, so the stones read.
  moon: { sky: 1.35, skyTint: 0xa8bcff, bounce: 0x22222c, sun: 2.4, sunColor: 0xc8d8ff, hero: 30, haze: 0x3a4258, hazeMix: 0.5, near: 40, far: 112, vignette: 0.26, bloom: 0.4 },
  eventide: { sky: 1.5, skyTint: 0xc4c8f4, bounce: 0x4a3a34, sun: 2.9, sunColor: 0xffbe86, hero: 26, haze: 0xb07a62, hazeMix: 0.72, near: 34, far: 112, vignette: 0.26, bloom: 0.5 }, // (2.114.0) the sun going down behind the road to the Keep
  snownight: { sky: 0.86, skyTint: 0x8fa8f0, bounce: 0x1c2640, sun: 1.25, sunColor: 0xa8c0ff, hero: 46, haze: 0x141c34, hazeMix: 0.6, near: 28, far: 92, vignette: 0.34, bloom: 0.62 }, // (2.118.0) the White Pass after dark: four fires and nothing else
  laststair: { sky: 1.25, skyTint: 0xa8b4f4, bounce: 0x34324a, sun: 1.9, sunColor: 0xd4d4ff, hero: 42, haze: 0x2c2e54, hazeMix: 0.55, near: 34, far: 108, vignette: 0.28, bloom: 0.55 }, // (2.120.0)
  stormlight: { sky: 1.95, skyTint: 0xb0b8e4, bounce: 0x4a4658, sun: 3.3, sunColor: 0xdcdcff, hero: 48, haze: 0x3c4460, hazeMix: 0.65, near: 30, far: 96, vignette: 0.32, bloom: 0.5 }, // (2.119.0) on the cliffs, in the middle of the weather
  torchlight: { sky: 1.9, skyTint: 0xb4b8e6, bounce: 0x5a4030, sun: 3.3, sunColor: 0xffc890, hero: 44, haze: 0x5a4a58, hazeMix: 0.5, near: 38, far: 116, vignette: 0.24, bloom: 0.5 }, // (2.117.0) the Keep's yard with every fire lit
  night: { sky: 1.35, skyTint: 0xa8baff, bounce: 0x241e2a, sun: 2.5, sunColor: 0xffe0c0, hero: 70, haze: 0x000000, hazeMix: 0, near: 34, far: 92, vignette: 0.32, bloom: 0.55 },
  // (1.22) Lacuna's own skies
  dawn: { sky: 1.5, skyTint: 0xffd8d0, bounce: 0x6a4a3a, sun: 3.0, sunColor: 0xffc8a0, hero: 10, haze: 0xe8c0b8, hazeMix: 0.7, near: 36, far: 120, vignette: 0.16, bloom: 0.45 },
  summer: { sky: 2.0, skyTint: 0xe0ecff, bounce: 0x7a6a3a, sun: 3.8, sunColor: 0xfff6d8, hero: 4, haze: 0xb8d0e0, hazeMix: 0.85, near: 60, far: 160, vignette: 0.1, bloom: 0.28 },
  overcast: { sky: 1.7, skyTint: 0xc8ccd8, bounce: 0x4a4440, sun: 1.6, sunColor: 0xe0e4f0, hero: 12, haze: 0x9aa0ac, hazeMix: 0.8, near: 30, far: 110, vignette: 0.2, bloom: 0.2 },
  autumn: { sky: 1.3, skyTint: 0xc4d2ee, bounce: 0x3c4438, sun: 2.7, sunColor: 0xffdca8, hero: 22, haze: 0x7c8aa4, hazeMix: 0.45, near: 42, far: 118, vignette: 0.2, bloom: 0.5 },
  bluehour: { sky: 1.1, skyTint: 0x9ac0ff, bounce: 0x1a2440, sun: 1.8, sunColor: 0xb8d0ff, hero: 34, haze: 0x2a3a66, hazeMix: 0.55, near: 34, far: 105, vignette: 0.28, bloom: 0.6 },
  smoke: { sky: 1.1, skyTint: 0xd8c8b8, bounce: 0x3a3028, sun: 2.0, sunColor: 0xffc8a0, hero: 24, haze: 0x6a605a, hazeMix: 0.6, near: 26, far: 95, vignette: 0.26, bloom: 0.4 },
  campnight: { sky: 1.0, skyTint: 0x9ab0e0, bounce: 0x2a3448, sun: 1.6, sunColor: 0xc8d4ff, hero: 60, haze: 0x1a2030, hazeMix: 0.4, near: 32, far: 98, vignette: 0.3, bloom: 0.55 }, // (1.22) the Ash Court: moonlight on new snow, the fires the only warm thing
  aurora: { sky: 1.0, skyTint: 0x8affd8, bounce: 0x102020, sun: 1.9, sunColor: 0xa8ffe0, hero: 46, haze: 0x0a2a2a, hazeMix: 0.45, near: 34, far: 100, vignette: 0.3, bloom: 0.62 },
  velvet: { sky: 1.05, skyTint: 0xd8b0ff, bounce: 0x2a1424, sun: 2.2, sunColor: 0xffd8a0, hero: 34, haze: 0x2a1430, hazeMix: 0.45, near: 36, far: 100, vignette: 0.3, bloom: 0.5 },
  underwater: { sky: 1.3, skyTint: 0x9affe8, bounce: 0x0a2a28, sun: 2.4, sunColor: 0xc8fff0, hero: 24, haze: 0x0e4a48, hazeMix: 0.7, near: 22, far: 85, vignette: 0.3, bloom: 0.5 },
  sepia: { sky: 1.6, skyTint: 0xf2e8d4, bounce: 0x6a5a44, sun: 2.4, sunColor: 0xfff2dc, hero: 10, haze: 0xd8ccb4, hazeMix: 0.85, near: 40, far: 130, vignette: 0.22, bloom: 0.35 },
  ember: { sky: 0.95, skyTint: 0xff9a70, bounce: 0x3a1a10, sun: 2.3, sunColor: 0xff8a50, hero: 40, haze: 0x4a1e14, hazeMix: 0.5, near: 30, far: 100, vignette: 0.3, bloom: 0.6 },
  radiant: { sky: 0.85, skyTint: 0xffe8b0, bounce: 0x2a2010, sun: 2.0, sunColor: 0xfff0c8, hero: 56, haze: 0x0e0c14, hazeMix: 0.3, near: 34, far: 96, vignette: 0.32, bloom: 0.75 },
};
export const THEME_MOOD = { shattered: 'rift', town: 'day', forest: 'day', meadow: 'day', swamp: 'fenmist', ash: 'dusk', keep: 'moon', frost: 'day', desert: 'day', fungal: 'night', storm: 'dusk', volcano: 'night', astral: 'night', glass: 'amber', deepash: 'night', drowned: 'night', rootdeep: 'night', choir: 'moon', quiet: 'night', caelum: 'amber', pale: 'dusk', seam: 'amber', dawnglade: 'dawn', farmland: 'summer', moor: 'overcast', autumn: 'autumn', bluehour: 'bluehour', regrowth: 'smoke', wintercamp: 'campnight', aurora: 'aurora', velvet: 'velvet', sunkenlib: 'underwater', sepia: 'sepia', loosen: 'ember', radiance: 'radiant' }; // (1.22) Lacuna's

MOODS.starlit = { sky: 1.15, skyTint: 0xa8c4ff, bounce: 0x1a2240, sun: 2.1, sunColor: 0xc8dcff, hero: 44, haze: 0x141c3c, hazeMix: 0.5, near: 36, far: 108, vignette: 0.28, bloom: 0.6 }; // (2.57.0) the Starlit maps
Object.assign(GROUND, FAR_GROUND); Object.assign(THEME_MOOD, FAR_MOOD); // (2.57.0)

// --- Shared GLSL ----------------------------------------------------------------------
const NOISE_GLSL = /* glsl */ `
float awHash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
// (2.44.0) stars: round points with a soft glow, a few in each size (they were whole lit squares of a grid)
float awStars(vec2 p, float rare, float t) {
  vec2 c = floor(p); float h = awHash(c);
  if (h < rare) return 0.0;
  vec2 o = vec2(awHash(c + 11.3), awHash(c + 27.9)) * 0.5 + 0.25;
  float d = length(fract(p) - o), big = 0.5 + 0.5 * awHash(c + 5.1);
  return (smoothstep(0.13 * big, 0.03 * big, d) + 0.22 * smoothstep(0.25, 0.0, d) * big) * (0.65 + 0.35 * sin(t + h * 300.0));
}
float awNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(awHash(i), awHash(i + vec2(1.0, 0.0)), u.x), mix(awHash(i + vec2(0.0, 1.0)), awHash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float awFbm(vec2 p) {
  float a = 0.5, s = 0.0;
  for (int i = 0; i < AW_OCT; i++) { s += a * awNoise(p); p = p * 2.03 + 17.1; a *= 0.5; }
  return s;
}
// Distance to the nearest cell edge of a jittered grid: flagstones and cracked earth.
float awCells(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  float d1 = 8.0, d2 = 8.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(float(x), float(y));
    vec2 o = vec2(awHash(i + g), awHash(i + g + 31.7)) * 0.8 + 0.1;
    float d = length(g + o - f);
    if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
  }
  return d2 - d1;
}
`;

const col = (hex) => new THREE.Color(hex);

/**
 * The ground: one big disc whose colour, grain, bumps, puddles and glowing cracks are all
 * worked out per pixel from world position. Lit and shadowed like everything else.
 * extra (0.41): mask (paths, pools, seams; see groundMask), shards (the Wilds' regions),
 * clock (shared time, for water and lava).
 */
export function groundMaterial(theme, radius, quality, extra = {}) {
  const P = GROUND[theme] || GROUND.forest;
  const Q = QUALITY[quality] || QUALITY.high;
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 });
  const crack = P.crack ? col(P.crack[0]).multiplyScalar(P.crack[1]) : new THREE.Color(0, 0, 0);
  const mask = extra.mask || null;
  const POOL = { water: 1, ice: 2, glow: 3, void: 4 }[extra.pool] || 0;
  const SH = extra.shards ? 1 : 0;
  const pal = (k) => (GROUND[k] ? [col(GROUND[k].a), col(GROUND[k].b), col(GROUND[k].c)] : [col(0), col(0), col(0)]);
  const uniforms = {
    uA: { value: col(P.a) }, uB: { value: col(P.b) }, uC: { value: col(P.c) },
    uCrack: { value: crack }, uWet: { value: P.wet || 0 }, uR: { value: radius },
    uStones: { value: P.stones ? 1 : 0 }, uRipple: { value: P.ripple ? 1 : 0 },
    uMask: { value: mask ? mask.texture : null }, uExt: { value: mask ? mask.ext : 1 },
    uShards: { value: extra.shards ? extra.shards.texture : null },
    uPath: { value: col(P.path || P.c) }, uPathAmt: { value: P.path ? 1 : 0 },
    uPoolCol: { value: col(P.poolColor || (extra.poolColor && extra.poolColor[0]) || '#0e2224') }, uPoolGlow: { value: col(P.poolGlow || (extra.poolColor && extra.poolColor[1]) || '#000000') }, // (1.70) a fishing lake in a land with no water of its own
    uTime: extra.clock || { value: 0 }, uSnow: extra.snow || { value: 0 }, // (2.40.0) snow lying, while the Frostlight Festival is on
    uFz: { value: pal('frost') }, uSd: { value: pal('desert') }, uEm: { value: pal('ash') },
    uSeam: { value: col('#b07aff').multiplyScalar(1.6) },
  };
  m.userData.uniforms = uniforms;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.defines = Object.assign(sh.defines || {}, {
      AW_OCT: Q.octaves, AW_BUMP: Q.bump ? 1 : 0, AW_CRACK: P.crack ? P.crackKind || 1 : 0, AW_STONES: P.stones ? (P.paving ? 2 : 1) : 0,
      AW_MASK: mask ? 1 : 0, AW_POOL: POOL, AW_SHARDS: SH, AW_LAVA: P.lavaEdge ? 1 : 0, AW_VOIDEDGE: P.voidEdge ? 1 : 0,
    });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vAwPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAwPos = (modelMatrix * vec4(transformed, 1.0)).xz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec2 vAwPos;
uniform vec3 uA, uB, uC, uCrack, uPath, uPoolCol, uPoolGlow, uSeam;
uniform vec3 uFz[3], uSd[3], uEm[3];
uniform float uWet, uR, uStones, uRipple, uExt, uPathAmt, uTime, uSnow;
uniform sampler2D uMask, uShards;
${NOISE_GLSL}
float awWet, awPool, awDeep, awRough, awSeam, awStoneEdge;
vec3 awEmit;`)
      .replace('#include <map_fragment>', `
  vec2 wp = vAwPos;
  awEmit = vec3(0.0); awPool = 0.0; awDeep = 0.0; awRough = -1.0; awSeam = 0.0; awStoneEdge = 1.0;
  float n1 = awFbm(wp * 0.035);
  float n2 = awFbm(wp * 0.17 + 13.0);
  float grain = awNoise(wp * 2.3) * 0.6 + awNoise(wp * 7.1) * 0.4;
  vec3 pA = uA, pB = uB, pC = uC;
#if AW_SHARDS == 1
  {
    // The Wilds: pieces of four lands; the shard texture holds how much of each is here.
    vec3 w = texture2D(uShards, wp / (2.0 * uExt) + 0.5).rgb;
    float w0 = clamp(1.0 - w.r - w.g - w.b, 0.0, 1.0);
    pA = uA * w0 + uFz[0] * w.r + uSd[0] * w.g + uEm[0] * w.b;
    pB = uB * w0 + uFz[1] * w.r + uSd[1] * w.g + uEm[1] * w.b;
    pC = uC * w0 + uFz[2] * w.r + uSd[2] * w.g + uEm[2] * w.b;
  }
#endif
  vec3 gcol = mix(pA, pB, smoothstep(0.38, 0.72, n1));
  gcol = mix(gcol, pC, smoothstep(0.56, 0.78, n2) * 0.85);
  gcol *= 0.78 + 0.36 * grain;
#if AW_STONES == 1
  {
    // flagstones: irregular cells
    float e = awCells(wp * 0.55);
    awStoneEdge = e;
    gcol *= mix(0.45, 1.0, smoothstep(0.02, 0.09, e));
    gcol *= 0.85 + 0.3 * awHash(floor(wp * 0.55));
  }
#elif AW_STONES == 2
  {
    // paving (2.41.0: laid by hand): rows of long and short stones, never quite straight, each its own shade, its top edge lit; sand drifts over them
    vec2 sp = (wp + vec2(awNoise(wp * 0.7), awNoise(wp * 0.7 + 19.0)) * 0.22 + (awNoise(wp * 3.1) - 0.5) * 0.07) * vec2(0.46, 0.80);
    float row = floor(sp.y), rh = awHash(vec2(row, 7.0));
    sp.x = sp.x * (0.86 + 0.34 * rh) + rh * 9.0;
    float cx = floor(sp.x), cut = 0.30 + 0.40 * awHash(vec2(cx, row)); // (each length of a row is one stone, or two)
    float two = step(0.42, awHash(vec2(cx + 3.0, row + 5.0)));
    float fx = fract(sp.x), hf = two * step(cut, fx), x0 = hf * cut, x1 = two > 0.5 && hf < 0.5 ? cut : 1.0;
    float ex = min(fx - x0, x1 - fx) / 0.46, fy = fract(sp.y), ey = min(fy, 1.0 - fy) / 0.80;
    float rad = 0.10, e = min(ex, ey);
    e -= max(0.0, length(max(vec2(0.0), vec2(rad) - vec2(ex, ey))) - rad * 0.72);
    awStoneEdge = max(e, 0.0);
    float id = awHash(vec2(cx * 2.0 + hf, row)), id2 = awHash(vec2(row + 11.0, cx * 2.0 + hf));
    float sand = smoothstep(0.46, 0.74, awNoise(wp * 0.33 + 5.0) * 0.7 + awNoise(wp * 1.9) * 0.3);
    vec3 st = gcol * (0.74 + 0.44 * id) * mix(vec3(1.05, 0.98, 0.88), vec3(0.93, 0.99, 1.06), id2);
    float ang = id * 3.1, sk = awNoise(vec2(dot(wp, vec2(cos(ang), sin(ang))) * 1.6, dot(wp, vec2(-sin(ang), cos(ang))) * 9.0) + id * 40.0);
    st *= 0.86 + 0.28 * sk; // (brush strokes, each stone's its own way)
    st *= 1.0 + 0.26 * smoothstep(0.12, 0.03, fy / 0.80) * step(0.02, fy) - 0.22 * smoothstep(0.14, 0.03, (1.0 - fy) / 0.80);
    vec3 jt = gcol * 0.42;
    st = mix(jt, st, smoothstep(0.012, 0.055, e));
    gcol = mix(st, gcol * (0.96 + 0.10 * sk), sand * 0.80);
  }
#endif
  if (uRipple > 0.5) gcol *= 0.9 + 0.12 * sin(wp.x * 2.2 + wp.y * 0.9 + n1 * 14.0);
  float awTrod = 0.0;
  awWet = uWet * smoothstep(0.62, 0.7, n1);
  gcol = mix(gcol, gcol * 0.45, awWet);
#if AW_MASK == 1
  {
    vec4 mk = texture2D(uMask, wp / (2.0 * uExt) + 0.5);
    // Paths (0.41): worn ground from each way in toward the heart of the map.
    float path = smoothstep(0.28, 0.7, mk.r + (awNoise(wp * 0.8) - 0.5) * 0.45) * uPathAmt;
    gcol = mix(gcol, uPath * (0.82 + 0.3 * grain), path * 0.9);
    awTrod = path;
    // Pools: still water, ice, glowing spore-water or holes into the stars.
    awPool = smoothstep(0.42, 0.62, mk.g + (awNoise(wp * 1.1) - 0.5) * 0.18);
    awDeep = smoothstep(0.7, 0.985, mk.g + (awNoise(wp * 0.7 + 3.0) - 0.5) * 0.1); // (2.51.2) how deep: the shallows show the ground, the middle goes dark
    float shore = smoothstep(0.18, 0.45, mk.g) * (1.0 - awPool);
    gcol = mix(gcol, gcol * 0.55, shore);
    awSeam = mk.b;
  }
#endif
  if (uSnow > 0.0) {
    // drifts, thin where people walk and gone where they walk most
    float dr = awFbm(wp * 0.13 + 31.0) * 0.72 + awNoise(wp * 1.7) * 0.2 + awNoise(wp * 5.0) * 0.08;
    float sn = smoothstep(0.40, 0.52, dr - awTrod * 0.16) * (1.0 - awPool) * uSnow;
    gcol = mix(gcol, vec3(0.43, 0.49, 0.61) * (0.84 + 0.26 * grain), sn * 0.94);
  }
  float rr = length(wp) / uR;
#if AW_LAVA == 1
  {
    // A sea of lava beyond the edge (the Maw).
    float lv = smoothstep(1.06, 1.14, rr + (awNoise(wp * 0.3) - 0.5) * 0.06);
    float flow = awFbm(wp * 0.12 + vec2(uTime * 0.05, uTime * 0.031));
    float crust = smoothstep(0.42, 0.58, flow);
    vec3 hot = mix(vec3(1.0, 0.25, 0.03), vec3(1.0, 0.75, 0.25), smoothstep(0.55, 0.85, flow));
    gcol = mix(gcol * mix(1.0, 0.3, smoothstep(0.97, 1.06, rr)), vec3(0.05, 0.02, 0.02), lv * (1.0 - crust));
    awEmit += hot * 2.4 * lv * crust;
    awPool = max(awPool, lv);
  }
#elif AW_VOIDEDGE == 1
  {
    // The ground simply ends: beyond it, stars (the Sanctum).
    float ed = rr + (awNoise(wp * 0.4) - 0.5) * 0.05 + (awNoise(wp * 1.7) - 0.5) * 0.012, vd = smoothstep(1.03, 1.06, ed);
    gcol = mix(gcol * mix(1.0, 0.4, smoothstep(0.96, 1.03, rr)), vec3(0.01, 0.01, 0.03), vd);
    float neb = awNoise(wp * 0.045 + 3.0) * awNoise(wp * 0.11 + uTime * 0.01);
    awEmit += (vec3(0.012, 0.016, 0.06) + mix(vec3(0.05, 0.09, 0.32), vec3(0.2, 0.07, 0.3), awNoise(wp * 0.06 + 9.0)) * neb * neb * 2.2) * vd * 0.5;
    awEmit += vec3(0.75, 0.84, 1.0) * (awStars(wp * 0.55, 0.55, uTime * 1.6) * 1.3 + awStars(wp * 1.3 + 40.0, 0.7, uTime * 2.3) * 0.7) * vd;
    awEmit += vec3(0.3, 0.45, 1.0) * smoothstep(1.018, 1.034, ed) * (1.0 - smoothstep(1.034, 1.046, ed)) * 0.4; // the broken lip: a thin line of light along the last of the ground
  }
#else
  gcol *= mix(1.0, 0.28, smoothstep(0.97, 1.08, rr));
#endif
#if AW_POOL == 1
  {
    // water: dark, a little green, taking the sky
    // (2.51.2) it was one flat colour, like felt laid on the ground: now the shallows let the ground through, the middle is deep, a thin line of foam laps at the shore
    // and light moves over the top (two sheets of ripples; where they cross, it glints)
    vec3 wc = uPoolCol * (0.85 + 0.2 * awNoise(wp * 0.5 + uTime * 0.05)) * mix(1.3, 0.5, awDeep);
    wc = mix(wc, gcol * 0.6 + uPoolCol * 0.35, (1.0 - awDeep) * 0.45);
    gcol = mix(gcol, wc, awPool);
    vec2 wq = wp + 0.35 * vec2(awNoise(wp * 0.9 + uTime * 0.22), awNoise(wp * 0.9 + 7.0 - uTime * 0.19));
    float ga = awNoise(wq * 1.15 + vec2(uTime * 0.16, 0.0)), gb = awNoise(wq * 1.15 + vec2(11.0, uTime * 0.14));
    float net = pow(1.0 - smoothstep(0.0, 0.1, abs(ga - gb)), 1.6), foam = smoothstep(0.2, 0.5, awPool) * (1.0 - smoothstep(0.7, 1.0, awPool)) * (0.55 + 0.45 * awNoise(wp * 1.7 + uTime * 0.25));
    vec3 lit = mix(uPoolCol, vec3(0.75, 0.88, 1.0), 0.45);
    awEmit += uPoolGlow * awPool * mix(1.0, 0.45, awDeep) + lit * awPool * net * mix(0.2, 0.1, awDeep);
    gcol = mix(gcol, mix(lit, vec3(0.9), 0.4), foam * 0.45);
  }
#elif AW_POOL == 2
  {
    // ice: pale and smooth, with white fractures
    float e = awCells(wp * 0.7 + 5.0);
    vec3 ic = mix(vec3(0.62, 0.8, 0.9), vec3(0.85, 0.94, 1.0), awNoise(wp * 0.4)) * mix(1.25, 1.0, smoothstep(0.0, 0.05, e));
    gcol = mix(gcol, ic, awPool);
  }
#elif AW_POOL == 3
  {
    // glowing spore-water
    float pulse = 0.65 + 0.35 * sin(uTime * 1.3 + awNoise(wp * 0.6) * 6.0);
    gcol = mix(gcol, uPoolCol, awPool);
    awEmit += uPoolGlow * awPool * pulse * (0.7 + 0.5 * awNoise(wp * 2.0 + uTime * 0.2));
  }
#elif AW_POOL == 4
  {
    // (2.61.1) a still, shallow pool with the stars in it. It was a black hole as dark as the sky past the edge, and heroes and golems stood on nothing: the ground shows
    // through, rings of light go slowly over it, and the stars are small and few, as in water
    vec3 deep = gcol * 0.55 + vec3(0.008, 0.03, 0.085);
    gcol = mix(gcol, deep, awPool);
    vec2 wq = wp + 0.35 * vec2(awNoise(wp * 0.9 + uTime * 0.16), awNoise(wp * 0.9 + 7.0 - uTime * 0.14));
    float ga = awNoise(wq * 1.05 + vec2(uTime * 0.12, 0.0)), gb = awNoise(wq * 1.05 + vec2(11.0, uTime * 0.1));
    float net = pow(1.0 - smoothstep(0.0, 0.1, abs(ga - gb)), 1.6);
    awEmit += vec3(0.35, 0.6, 1.0) * net * awPool * 0.13;
    awEmit += vec3(0.75, 0.85, 1.0) * awStars(wp * 1.9, 0.6, uTime * 1.8) * awPool * 0.55;
    awEmit += uPoolGlow * (smoothstep(0.2, 0.5, awPool) - smoothstep(0.6, 1.0, awPool)) * 0.9;
  }
#endif
  diffuseColor.rgb *= gcol;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
  roughnessFactor = mix(roughnessFactor, 0.18, awWet);
#if AW_POOL == 1 || AW_POOL == 2 || AW_POOL == 3
  roughnessFactor = mix(roughnessFactor, (AW_POOL == 2 ? 0.14 : 0.2), awPool);
#endif`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
#if AW_BUMP == 1
  {
    float h0 = awNoise(vAwPos * 1.3) + 0.5 * awNoise(vAwPos * 4.1);
    float hx = awNoise((vAwPos + vec2(0.06, 0.0)) * 1.3) + 0.5 * awNoise((vAwPos + vec2(0.06, 0.0)) * 4.1);
    float hz = awNoise((vAwPos + vec2(0.0, 0.06)) * 1.3) + 0.5 * awNoise((vAwPos + vec2(0.0, 0.06)) * 4.1);
    float k = 2.2 * (1.0 - awWet) * (1.0 - awPool);
    vec3 nw = normalize(vec3(-(hx - h0) / 0.06 * k * 0.08, 1.0, -(hz - h0) / 0.06 * k * 0.08));
#if AW_POOL == 1 || AW_POOL == 3
    // ripples on still water
    vec2 rp = vAwPos * 1.7 + vec2(uTime * 0.35, uTime * 0.21);
    vec2 rq = vAwPos * 2.9 - vec2(uTime * 0.27, -uTime * 0.31);
    vec2 rip = vec2(awNoise(rp) - awNoise(rp + vec2(0.3, 0.0)), awNoise(rp) - awNoise(rp + vec2(0.0, 0.3))) + 0.6 * vec2(awNoise(rq) - awNoise(rq + vec2(0.3, 0.0)), awNoise(rq) - awNoise(rq + vec2(0.0, 0.3)));
    nw = normalize(mix(nw, normalize(vec3(rip.x * 0.9, 1.0, rip.y * 0.9)), awPool));
#endif
    normal = normalize((viewMatrix * vec4(nw, 0.0)).xyz);
  }
#endif`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  totalEmissiveRadiance += awEmit;
#if AW_SHARDS == 1
  // the seams where the lands broke apart glow violet, flickering
  totalEmissiveRadiance += uSeam * smoothstep(0.35, 0.9, awSeam) * (0.6 + 0.4 * sin(uTime * 1.7 + vAwPos.x * 0.2 + vAwPos.y * 0.13));
#endif
#if AW_CRACK == 1
  {
    // Cracked earth: thin glowing seams along cell edges, only in some patches (the Maw, the Sanctum).
    vec2 cp = vAwPos * 0.3 + 7.0 + vec2(awNoise(vAwPos * 0.21), awNoise(vAwPos * 0.21 + 9.0)) * 1.6;
    float e = awCells(cp);
    float width = 0.012 + 0.04 * awNoise(vAwPos * 0.4 + 3.0);
    float line = 1.0 - smoothstep(0.0, width, e);
    float mask = smoothstep(0.56, 0.68, awFbm(vAwPos * 0.045 + 23.0));
    float pulse = 0.7 + 0.3 * awNoise(vAwPos * 0.6 + uTime * 0.15);
    totalEmissiveRadiance += uCrack * line * mask * pulse * smoothstep(1.02, 0.95, length(vAwPos) / uR) * (1.0 - awPool);
  }
#elif AW_CRACK == 2
  {
    // Mycelium: thin glowing threads wandering through the soil (Gloomcap).
    float t = abs(awNoise(vAwPos * 0.45 + vec2(awNoise(vAwPos * 0.13) * 3.0)) - 0.5);
    float line = 1.0 - smoothstep(0.0, 0.025, t);
    float mask = smoothstep(0.45, 0.7, awFbm(vAwPos * 0.05 + 4.0));
    totalEmissiveRadiance += uCrack * line * mask * (0.6 + 0.4 * sin(uTime * 0.9 + vAwPos.x * 0.3)) * (1.0 - awPool);
  }
#elif AW_CRACK == 3
  {
    // Star-glass in the joints between paving stones (Asterfell), brighter in some streets.
    float line = 1.0 - smoothstep(0.0, 0.05, awStoneEdge);
    float mask = smoothstep(0.5, 0.7, awFbm(vAwPos * 0.06 + 11.0));
    totalEmissiveRadiance += uCrack * line * mask * (0.75 + 0.25 * sin(uTime * 0.8 + awHash(floor(vAwPos)) * 6.0));
  }
#endif`);
  };
  m.customProgramCacheKey = () => `aw-ground-${Q.octaves}-${Q.bump}-${P.crack ? P.crackKind || 1 : 0}-${P.stones ? (P.paving ? 2 : 1) : 0}-${!!mask}-${POOL}-${SH}-${!!P.lavaEdge}-${!!P.voidEdge}`;
  return m;
}

/**
 * The ground's mask (0.41), painted once per map: R = paths, G = pools, B = the Wilds' seams.
 * shards (the Wilds only): a second texture, R/G/B = frozen / sands / ember (verdant is the rest).
 */
export function groundMask(map, { pools = [], field = null, poolRadius = null, paths = true } = {}) {
  const N = map.radius > 70 ? 1024 : 512;
  const ext = map.radius + 45;
  const cv = document.createElement('canvas');
  cv.width = cv.height = N;
  const g = cv.getContext('2d');
  g.fillStyle = '#000';
  g.fillRect(0, 0, N, N);
  const px = (v) => ((v / ext) * 0.5 + 0.5) * N;
  const sc = N / (2 * ext);
  g.globalCompositeOperation = 'lighter';
  if (paths && map.portals && (map.portals.length || map.road)) {
    const rnd = makeRnd(map.id.length * 59 + 7);
    const stroke = (pts, w) => {
      for (const [k, a] of [[1.5, 0.25], [1.0, 0.45], [0.6, 0.6]]) {
        g.strokeStyle = `rgba(255,0,0,${a})`;
        g.lineWidth = w * k * sc;
        g.lineCap = 'round';
        g.lineJoin = 'round';
        g.beginPath();
        pts.forEach(([x, z], i) => (i ? g.lineTo(px(x), px(z)) : g.moveTo(px(x), px(z))));
        g.stroke();
      }
    };
    const wander = (x0, z0, x1, z1, w) => {
      const pts = [];
      const len = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / len, nz = (x1 - x0) / len;
      const ph = rnd() * 6, amp = Math.min(5, len * 0.12);
      for (let i = 0; i <= 24; i++) {
        const t = i / 24, side = Math.sin(t * Math.PI * 1.6 + ph) * amp * Math.sin(t * Math.PI);
        pts.push([x0 + (x1 - x0) * t + nx * side, z0 + (z1 - z0) * t + nz * side]);
      }
      stroke(pts, w);
    };
    const hub = map.safe ? 9 : 0;
    if (map.road) {
      // (0.64) a laid road from the way in to the far end, and narrower side paths off it
      stroke(map.road, 4.4);
      for (const sp of map.sidePaths || []) stroke(sp, 2.6);
    }
    for (const p of map.road ? [] : map.portals) {
      const d = Math.hypot(p.x, p.z) || 1;
      const endD = map.safe ? hub : 4;
      wander(p.x, p.z, (p.x / d) * endD, (p.z / d) * endD, map.safe ? 2.6 : 3.2);
    }
    for (const w of map.waystones || []) {
      const d = Math.hypot(w.x, w.z) || 1;
      if (d > 12) wander(w.x, w.z, (w.x / d) * 6, (w.z / d) * 6, 2.2);
    }
  }
  // pools: soft blobs in green
  for (const p of pools) {
    for (const [k, a] of [[1.12, 0.35], [1.0, 0.5], [0.85, 0.6], [0.72, 0.35], [0.58, 0.45], [0.42, 0.6]]) {
      g.fillStyle = `rgba(0,255,0,${a})`;
      g.beginPath();
      for (let i = 0; i <= 40; i++) {
        const ang = (i / 40) * Math.PI * 2, r = poolRadius(p, ang) * k;
        const x = px(p.x + Math.cos(ang) * r), z = px(p.z + Math.sin(ang) * r);
        i ? g.lineTo(x, z) : g.moveTo(x, z);
      }
      g.fill();
    }
  }
  let shards = null;
  if (field) {
    // per texel: which land, and how close to a seam
    const img = g.getImageData(0, 0, N, N);
    const sv = document.createElement('canvas');
    const S = 256;
    sv.width = sv.height = S;
    const sg = sv.getContext('2d');
    const simg = sg.createImageData(S, S);
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const x = ((i + 0.5) / S - 0.5) * 2 * ext, z = ((j + 0.5) / S - 0.5) * 2 * ext;
      const { k } = field.at(x, z);
      const o = (j * S + i) * 4;
      simg.data[o] = k === 1 ? 255 : 0;
      simg.data[o + 1] = k === 2 ? 255 : 0;
      simg.data[o + 2] = k === 3 ? 255 : 0;
      simg.data[o + 3] = 255;
    }
    sg.putImageData(simg, 0, 0);
    // soften the borders between lands
    const sv2 = document.createElement('canvas');
    sv2.width = sv2.height = S;
    const sg2 = sv2.getContext('2d');
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      sg2.globalAlpha = 1 / (dy * dy + dx * dx + 1) / 6;
      sg2.globalCompositeOperation = 'lighter';
      sg2.drawImage(sv, dx, dy);
    }
    const tex = new THREE.CanvasTexture(sv2);
    tex.flipY = false;
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    shards = { texture: tex };
    // the seams, in blue on the mask
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = ((i + 0.5) / N - 0.5) * 2 * ext, z = ((j + 0.5) / N - 0.5) * 2 * ext;
      if (x * x + z * z > (map.radius + 3) ** 2) continue;
      const { seam } = field.at(x, z);
      const v = Math.max(0, 1 - seam / 1.4);
      img.data[(j * N + i) * 4 + 2] = Math.round(v * v * 255);
    }
    g.putImageData(img, 0, 0);
  }
  const texture = new THREE.CanvasTexture(cv);
  texture.flipY = false;
  texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping;
  // read back once, so ground cover can stay off the paths and out of the pools
  const data = g.getImageData(0, 0, N, N).data;
  const sample = (x, z) => {
    const i = Math.min(N - 1, Math.max(0, Math.floor(px(x)))), j = Math.min(N - 1, Math.max(0, Math.floor(px(z))));
    const o = (j * N + i) * 4;
    return { path: data[o] / 255, pool: data[o + 1] / 255 };
  };
  return { texture, ext, shards, sample };
}

// --- Small seeded noise for shaping meshes --------------------------------------------
export function makeRnd(seed) {
  let s = seed % 2147483647 || 1;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}
export function noise3(x, y, z) {
  // Cheap smooth 3D noise from a few sines; plenty for bumping rocks and leaves.
  return (Math.sin(x * 1.7 + y * 2.3) * Math.cos(z * 1.9 - x * 0.7) + Math.sin(y * 3.1 + z * 2.7) * 0.5 + Math.sin(x * 4.3 - z * 3.9 + y) * 0.25) / 1.75;
}

/** A smooth, lumpy geometry: welded, pushed out along its normals by noise, then re-shaded. */
export function lumpy(geo, amount, freq, seed = 0) {
  geo.deleteAttribute('uv');
  geo.deleteAttribute('normal');
  geo = mergeVertices(geo);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const len = v.length() || 1;
    const n = noise3(v.x * freq + seed, v.y * freq + seed * 0.7, v.z * freq - seed);
    v.multiplyScalar(1 + (n * amount) / len);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Vertex colours: dark at the base (fake ambient occlusion), a tint on top (moss, snow, ash). */
export function paint(geo, base, top, { aoFrom = null, aoTo = null, topAmt = 0.65, ao = 0.45 } = {}) {
  const pos = geo.attributes.position;
  const nor = geo.attributes.normal;
  geo.computeBoundingBox();
  const y0 = aoFrom ?? geo.boundingBox.min.y, y1 = aoTo ?? geo.boundingBox.max.y;
  const c = new THREE.Color(), b = col(base), t = top ? col(top) : null;
  const arr = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const h = Math.min(1, Math.max(0, (pos.getY(i) - y0) / (y1 - y0 || 1)));
    c.copy(b);
    if (t) c.lerp(t, Math.max(0, nor.getY(i) - 0.35) * topAmt * 1.5);
    c.multiplyScalar(1 - ao + ao * Math.sqrt(h));
    arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return geo;
}

// --- Rocks ----------------------------------------------------------------------------
/** A few rock shapes for one theme, each a lumpy smooth boulder with a tinted top. */
export function rockGeometries(theme, baseColor, detail = 2) {
  const P = GROUND[theme] || GROUND.forest;
  const out = [];
  for (let k = 0; k < 3; k++) {
    let g = new THREE.IcosahedronGeometry(1, detail);
    g.scale(1, 0.78, 1);
    g = lumpy(g, 0.22, 1.6 + k * 0.4, k * 3.1 + 1);
    // flatten the base so it sits on the ground
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) < -0.35) p.setY(i, -0.35 + (p.getY(i) + 0.35) * 0.25);
    g.computeVertexNormals();
    out.push(paint(g, baseColor, P.top, { topAmt: P.stones ? 0.25 : 0.6, ao: 0.55 }));
  }
  return out;
}

/** Small stones and rubble scattered over the ground. */
export function pebbleGeometry(theme, baseColor) {
  const P = GROUND[theme] || GROUND.forest;
  let g = new THREE.IcosahedronGeometry(1, 0);
  g.scale(1, P.debris === 'rubble' ? 0.7 : 0.5, P.debris === 'rubble' ? 0.8 : 1);
  g = lumpy(g, 0.25, 2.2, 7);
  return paint(g, baseColor, P.top, { ao: 0.4 });
}

// --- Trees ----------------------------------------------------------------------------
/**
 * Smooth trees by theme: layered pines, mushroom caps, dead spires, crystal clusters,
 * cacti. Returns { trunk, crown } geometries with vertex colours, sized like the old ones
 * (the simulation's collision does not change).
 */
export function treeGeometries(kind, trunkColor, crownColor) {
  let trunk = new THREE.CylinderGeometry(0.22, 0.48, 1.9, 9, 3).translate(0, 0.95, 0);
  // roots: three small flared wedges at the base
  const roots = [0, 1, 2].map((i) => new THREE.ConeGeometry(0.2, 0.7, 5).rotateZ(Math.PI / 2.6).translate(0.35, 0.18, 0).rotateY((i / 3) * Math.PI * 2 + 0.4));
  trunk = lumpy(mergeGeometries([trunk, ...roots].map((g) => g.toNonIndexed())), 0.05, 3.1, 2);
  paint(trunk, trunkColor, null, { ao: 0.5 });
  let crown;
  if (kind === 'cap') {
    const cap = new THREE.SphereGeometry(1.9, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.72, 1).translate(0, 1.6, 0);
    const under = new THREE.CircleGeometry(1.88, 18).rotateX(Math.PI / 2).translate(0, 1.6, 0);
    crown = lumpy(mergeGeometries([cap, under].map((g) => g.toNonIndexed())), 0.12, 1.4, 5);
    paint(crown, crownColor, '#ffffff', { topAmt: 0.12, ao: 0.6, aoFrom: 1.55 });
  } else if (kind === 'spike') {
    crown = lumpy(new THREE.ConeGeometry(0.75, 4.6, 8, 6).translate(0, 2.6, 0), 0.16, 2.4, 9);
    paint(crown, crownColor, null, { ao: 0.5 });
  } else if (kind === 'crystal') {
    const parts = [
      new THREE.OctahedronGeometry(1.25, 0).scale(0.72, 1.9, 0.72).translate(0, 3.3, 0),
      new THREE.OctahedronGeometry(0.7, 0).scale(0.6, 1.6, 0.6).rotateZ(0.45).translate(0.75, 2.3, 0.2),
      new THREE.OctahedronGeometry(0.55, 0).scale(0.6, 1.6, 0.6).rotateZ(-0.5).translate(-0.6, 2.1, -0.3),
    ];
    crown = mergeGeometries(parts.map((g) => g.toNonIndexed()));
    crown.computeVertexNormals();
    paint(crown, crownColor, '#ffffff', { topAmt: 0.25, ao: 0.35 });
  } else if (kind === 'cactus') {
    const parts = [
      new THREE.CylinderGeometry(0.42, 0.5, 2.8, 10, 4).translate(0, 2.4, 0),
      new THREE.CapsuleGeometry(0.26, 0.9, 3, 8).translate(0.62, 2.7, 0),
      new THREE.CapsuleGeometry(0.22, 0.7, 3, 8).translate(-0.58, 2.2, 0),
    ];
    crown = lumpy(mergeGeometries(parts.map((g) => { g.deleteAttribute('uv'); return g.toNonIndexed(); })), 0.03, 4, 3);
    paint(crown, crownColor, null, { ao: 0.45 });
  } else {
    // A pine: three tiers of drooping, lumpy cones.
    const tiers = [[1.75, 2.0, 2.0], [1.35, 1.8, 3.1], [0.9, 1.7, 4.1]].map(([r, h, y], i) =>
      new THREE.ConeGeometry(r, h, 12, 3, true).translate(0, y, 0).rotateY(i * 0.7));
    crown = lumpy(mergeGeometries(tiers.map((g) => g.toNonIndexed())), 0.16, 1.9, 4);
    paint(crown, crownColor, null, { ao: 0.6, aoFrom: 1.0 });
  }
  return { trunk, crown };
}

// --- Grass and ground cover -----------------------------------------------------------
/** One tuft: a few thin blades fanned out, darker at the root. */
export function tuftGeometry(theme) {
  const P = GROUND[theme] || GROUND.forest;
  const blades = P.caps ? 0 : P.shards ? 3 : 7;
  const pos = [], cols = [];
  const lo = col(P.grass[0]), hi = col(P.grass[1]);
  const rnd = makeRnd(theme.length * 97 + 5);
  const tall = (P.tall || 1) * (P.dry ? 0.8 : 1);
  if (P.caps) {
    // tiny glowing mushrooms
    const g = mergeGeometries([
      new THREE.CylinderGeometry(0.03, 0.04, 0.18, 5).translate(0, 0.09, 0),
      new THREE.SphereGeometry(0.11, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 0.17, 0),
      new THREE.CylinderGeometry(0.02, 0.03, 0.12, 5).translate(0.14, 0.06, 0.05),
      new THREE.SphereGeometry(0.07, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2).translate(0.14, 0.11, 0.05),
    ].map((x) => { x.deleteAttribute('uv'); return x.toNonIndexed(); }));
    return paint(g, P.grass[0], P.grass[1], { ao: 0.5, topAmt: 0.5 });
  }
  for (let i = 0; i < blades; i++) {
    const a = (i / blades) * Math.PI * 2 + rnd() * 0.6;
    const r = 0.05 + rnd() * 0.12;
    const h = (P.shards ? 0.22 : 0.28) * tall * (0.6 + rnd() * 0.7);
    const w = P.shards ? 0.06 : 0.035;
    const bx = Math.cos(a) * r, bz = Math.sin(a) * r;
    const lean = P.shards ? 0.05 : 0.18;
    const tx = bx + Math.cos(a) * lean * h, tz = bz + Math.sin(a) * lean * h;
    const px = -Math.sin(a) * w, pz = Math.cos(a) * w;
    pos.push(bx - px, 0, bz - pz, bx + px, 0, bz + pz, tx, h, tz);
    const tip = lo.clone().lerp(hi, 0.4 + rnd() * 0.6);
    const root = lo.clone().multiplyScalar(0.85);
    cols.push(root.r, root.g, root.b, root.r, root.g, root.b, tip.r, tip.g, tip.b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  g.computeVertexNormals();
  // Light grass from above, not by its thin blade normals (avoids black blades).
  const n = g.attributes.normal;
  for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
  return g;
}

/** A material that sways in the wind (by height above the ground) and shares one clock. */
export function swayMaterial(clock, opts = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide, ...opts });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = clock;
    // Light every blade from above, both faces (a back face would otherwise be lit from below: black).
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
  normal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
  nonPerturbedNormal = normal;`);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  #ifdef USE_INSTANCING
    vec2 ip = instanceMatrix[3].xz;
  #else
    vec2 ip = vec2(0.0);
  #endif
  float sway = sin(uTime * 1.7 + ip.x * 0.35 + ip.y * 0.27) * 0.6 + sin(uTime * 3.1 + ip.x * 0.9) * 0.25;
  transformed.x += sway * transformed.y * 0.35;
  transformed.z += sway * transformed.y * 0.18;`);
  };
  m.customProgramCacheKey = () => 'aw-sway';
  return m;
}

// (1.85) scatterSpots lives in sim/landwater.js now (the game lays the land's water out with it)
export { scatterSpots } from '../sim/scatter.js';

// --- Motes ----------------------------------------------------------------------------
const MOTE = {
  forest: { color: 0xd8ffb0, size: 0.09, rise: 0.15, glow: 0.7 }, town: { color: 0xffe0a0, size: 0.08, rise: 0.12, glow: 0.6 },
  swamp: { color: 0xb8ffd0, size: 0.1, rise: 0.08, glow: 0.9 }, ash: { color: 0x9a948e, size: 0.1, rise: -0.45, glow: 0.55, wind: 0.8, normal: true },
  keep: { color: 0xc8c8d8, size: 0.06, rise: 0.05, glow: 0.4 }, frost: { color: 0xffffff, size: 0.11, rise: -0.9, glow: 0.8, wind: 0.6 },
  snowfall: { color: 0xffffff, size: 0.22, rise: -1.1, glow: 1, wind: 0.5, normal: true }, // (1.9.4) the festival's snow
  desert: { color: 0xe8c890, size: 0.05, rise: 0.05, glow: 0.45, wind: 5 }, fungal: { color: 0xd890ff, size: 0.1, rise: 0.2, glow: 1 },
  storm: { color: 0xa8d8ff, size: 0.07, rise: 0.1, glow: 0.7 }, volcano: { color: 0xff6a20, size: 0.1, rise: 0.9, glow: 1.2 },
  astral: { color: 0x9fd0ff, size: 0.1, rise: 0.25, glow: 1.1 },
  glass: { color: 0xffe8a8, size: 0.07, rise: 0.05, glow: 1.1 },
  shattered: { color: 0xc8a8ff, size: 0.08, rise: 0.3, glow: 1.1 },
  // (1.22) Lacuna's: dandelion seed, pollen, drizzle-fine seeds, falling leaves, rising sparks, ash, snow, aurora motes,
  // gold thread, drifting bubbles, still dust, falling ash, rising light
  dawnglade: { color: 0xfff8f0, size: 0.1, rise: 0.12, glow: 0.8, wind: 0.5 }, farmland: { color: 0xffe890, size: 0.06, rise: 0.08, glow: 0.6, wind: 1.2 },
  moor: { color: 0xe8e4f0, size: 0.07, rise: -0.15, glow: 0.4, wind: 2.2, normal: true }, autumn: { color: 0xe0b048, size: 0.15, rise: -0.5, glow: 0.5, wind: 1.4, normal: true },
  bluehour: { color: 0x9adcff, size: 0.09, rise: 0.35, glow: 1.2 }, regrowth: { color: 0xb0a8a0, size: 0.11, rise: -0.25, glow: 0.4, wind: 0.6, normal: true },
  wintercamp: { color: 0xffffff, size: 0.14, rise: -0.8, glow: 0.8, wind: 0.7, normal: true }, aurora: { color: 0x7affd0, size: 0.1, rise: 0.3, glow: 1.2 },
  velvet: { color: 0xffd878, size: 0.06, rise: 0.06, glow: 1.0 }, sunkenlib: { color: 0xd8fff4, size: 0.09, rise: 0.4, glow: 0.7, wind: 0.2 },
  sepia: { color: 0xfff2dc, size: 0.08, rise: 0.0, glow: 0.6, wind: 0.0 }, loosen: { color: 0x6a5a50, size: 0.16, rise: -0.7, glow: 0.4, wind: 1.6, normal: true },
  radiance: { color: 0xffe8a0, size: 0.12, rise: 0.55, glow: 1.4 },
  seam: { color: 0x5a524a, size: 0.17, rise: 0.012, glow: 0.3, wind: 0.04, normal: true }, // (1.11.3) ash held in the air: it barely moves
};
/** Drifting specks around the camera: pollen, embers, snow, spores. Returns { points, update }. */
let dotTex = null;
/** (1.9.4) a soft round dot for drifting motes and snow (points are square without one) */
export function softDot() {
  if (dotTex || typeof document === 'undefined') return dotTex; // (2.44.0) no page (the tests build a gate too): no picture
  const cv = document.createElement('canvas');
  cv.width = cv.height = 32;
  const g = cv.getContext('2d');
  const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0.85)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 32, 32);
  dotTex = new THREE.CanvasTexture(cv);
  dotTex.userData.keep = true;
  return dotTex;
}

export function buildMotes(theme, count) {
  const M = MOTE[theme] || MOTE.forest;
  const rnd = makeRnd(theme.length * 31 + 7);
  const pos = new Float32Array(count * 3), seed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (rnd() - 0.5) * 50; pos[i * 3 + 1] = rnd() * 6; pos[i * 3 + 2] = (rnd() - 0.5) * 40;
    seed[i] = rnd() * 100;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const c = new THREE.Color(M.color).multiplyScalar(M.glow);
  // (falling ash is grey, not glowing: drawn normally rather than added as light)
  const mat = new THREE.PointsMaterial({ map: softDot(), color: c, size: M.size * 1.6, sizeAttenuation: true, transparent: true, opacity: 0.85, depthWrite: false, blending: M.normal ? THREE.NormalBlending : THREE.AdditiveBlending, fog: true });
  const points = new THREE.Points(g, mat);
  points.frustumCulled = false;
  const update = (dt, cx, cz, t) => {
    for (let i = 0; i < count; i++) {
      const s = seed[i];
      let x = pos[i * 3] + Math.sin(t * 0.4 + s) * dt * 0.4 + (M.wind || 0) * dt * (0.7 + (s % 0.6)), y = pos[i * 3 + 1] + M.rise * dt * (0.6 + (s % 1)), z = pos[i * 3 + 2] + Math.cos(t * 0.3 + s) * dt * 0.4;
      // keep them in a box around the camera's target
      if (x - cx > 25) x -= 50; else if (x - cx < -25) x += 50;
      if (z - cz > 20) z -= 40; else if (z - cz < -20) z += 40;
      if (y > 6) y -= 6; else if (y < 0) y += 6;
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
    }
    g.attributes.position.needsUpdate = true;
  };
  return { points, update };
}

// --- Butterflies (2.14.13) -----------------------------------------------------------
/**
 * Ko Ko: "more places for immersion". Butterflies over the day's woods and meadows: two little wings each (one
 * instanced mesh of quads), flapping, wandering in loops round a spot of their own, kept in a box round the camera as
 * the motes are. Returns { mesh, update } or null where there are none.
 */
export const FLUTTER = { forest: 24, meadow: 30, amber: 20, terrace: 16, glade: 24, town: 12 };
export function buildButterflies(theme, quality = 'high') {
  const n = Math.round((FLUTTER[theme] || 0) * (quality === 'lowest' ? 0.6 : quality === 'low' ? 0.8 : 1));
  if (!n) return null;
  const rnd = makeRnd(theme.length * 17 + 3);
  const cols = [0xfff1a8, 0xffb86b, 0xa8d8ff, 0xf3a8ff, 0xffffff, 0xc8ff9a];
  // (2.42.0) wings, not cards: a forewing and a hindwing with a dark hem and pale spots, painted once in greys and coloured by each one
  const wing = new THREE.PlaneGeometry(0.30, 0.36).rotateX(-Math.PI / 2);
  wing.translate(0.15, 0, 0); // hinged at the body, which points along z
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 76;
  const q = cv.getContext('2d');
  const lobe = (pts) => { q.beginPath(); q.moveTo(0, pts[0]); q.bezierCurveTo(...pts.slice(1, 7)); q.bezierCurveTo(...pts.slice(7)); q.closePath(); };
  const fore = [42, 6, 14, 34, 0, 58, 6, 66, 14, 52, 38, 0, 44], hind = [40, 22, 40, 50, 42, 48, 60, 44, 76, 14, 78, 0, 52];
  for (const L of [hind, fore]) { lobe(L); q.fillStyle = '#ffffff'; q.fill(); q.save(); q.clip(); q.lineWidth = 9; q.strokeStyle = 'rgba(28,20,24,0.92)'; lobe(L); q.stroke(); q.lineWidth = 1.3; q.strokeStyle = 'rgba(40,28,30,0.45)'; for (let i = 0; i < 4; i++) { q.beginPath(); q.moveTo(0, 42); q.lineTo(62, L === fore ? 4 + i * 11 : 48 + i * 9); q.stroke(); } q.restore(); }
  q.fillStyle = 'rgba(255,255,255,0.95)'; for (const [x, y] of [[51, 9], [55, 15], [51, 22], [42, 55], [38, 62]]) { q.beginPath(); q.arc(x, y, 1.7, 0, 7); q.fill(); }
  q.fillStyle = '#1c1418'; q.fillRect(0, 26, 2.6, 34);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, transparent: true, alphaTest: 0.35, depthWrite: false });
  const mesh = new THREE.InstancedMesh(wing, mat, n * 2);
  mesh.frustumCulled = false;
  const b = [];
  const c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    b.push({ hx: (rnd() - 0.5) * 50, hz: (rnd() - 0.5) * 40, r: 1 + rnd() * 2.5, sp: 0.5 + rnd() * 0.6, ph: rnd() * 100, flap: 9 + rnd() * 5, h: 0.8 + rnd() * 1.6 });
    c.set(cols[Math.floor(rnd() * cols.length)]);
    mesh.setColorAt(i * 2, c); mesh.setColorAt(i * 2 + 1, c);
  }
  const d = new THREE.Object3D();
  const update = (dt, cx, cz, t) => {
    for (let i = 0; i < n; i++) {
      const o = b[i];
      if (o.hx - cx > 25) o.hx -= 50; else if (o.hx - cx < -25) o.hx += 50;
      if (o.hz - cz > 20) o.hz -= 40; else if (o.hz - cz < -20) o.hz += 40;
      const a = t * o.sp + o.ph;
      const x = o.hx + Math.cos(a) * o.r + Math.sin(a * 2.3) * 0.4, z = o.hz + Math.sin(a * 1.3) * o.r, y = o.h + Math.sin(t * 2.1 + o.ph) * 0.25;
      const head = Math.atan2(-Math.sin(a), Math.cos(a * 1.3) * 1.3); // the way it is going
      const f = Math.sin(t * o.flap + o.ph) * 1.1;
      const f0 = 0.35 + f * 0.85; // up past the back, down a little below flat
      for (let k = 0; k < 2; k++) {
        d.position.set(x, y, z);
        d.rotation.set(0, head, 0);
        d.scale.set(k ? -1 : 1, 1, 1);
        d.rotateZ(k ? -f0 : f0);
        d.updateMatrix();
        mesh.setMatrixAt(i * 2 + k, d.matrix);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
  return { mesh, update };
}

// --- Rain --------------------------------------------------------------------------
/** Slanting rain around the camera (Stormspire, 0.41). Returns { lines, update }. */
export function buildRain(count) {
  const rnd = makeRnd(4242);
  const pos = new Float32Array(count * 6);
  const head = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) { head[i * 3] = (rnd() - 0.5) * 50; head[i * 3 + 1] = rnd() * 14; head[i * 3 + 2] = (rnd() - 0.5) * 40; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.LineBasicMaterial({ color: 0x9ab4d0, transparent: true, opacity: 0.35, depthWrite: false, fog: true });
  const lines = new THREE.LineSegments(g, mat);
  lines.frustumCulled = false;
  const fall = 26, drift = 6;
  const update = (dt, cx, cz) => {
    for (let i = 0; i < count; i++) {
      let x = head[i * 3] + drift * dt, y = head[i * 3 + 1] - fall * dt, z = head[i * 3 + 2];
      if (y < 0) { y += 14; x = cx + (Math.random() - 0.5) * 50; z = cz + (Math.random() - 0.5) * 40; }
      if (x - cx > 25) x -= 50; else if (x - cx < -25) x += 50;
      if (z - cz > 20) z -= 40; else if (z - cz < -20) z += 40;
      head[i * 3] = x; head[i * 3 + 1] = y; head[i * 3 + 2] = z;
      const o = i * 6;
      pos[o] = x; pos[o + 1] = y; pos[o + 2] = z;
      pos[o + 3] = x - drift * 0.03; pos[o + 4] = y + fall * 0.03; pos[o + 5] = z;
    }
    g.attributes.position.needsUpdate = true;
  };
  return { lines, update };
}

// --- Rim light for characters ---------------------------------------------------------
/** Adds a soft edge light to a character material so heroes and enemies read on dark ground. */
/** (2.50.1) The clock of every creature's own light, turned by the renderer. */
export const GLOW_T = { value: 0 };
/** (2.51.2) How much everyone is lifted out of a dark land's ground, 0 by day to 1 at night: a stronger edge, and a little of their own colour kept in shadow. */
export const LIFT_K = { value: 0 };
export function addRim(material, color = 0x9fb8ff, strength = 0.35, light = null) {
  if (material.userData.rim) return material;
  // (2.50.1) `light`: { glow: [r, g, b], veins, size }: a creature's own light. It was one even glow over the whole body, which flattened it: the Ash Mother was an orange
  // cut-out of a wolf. Now it runs in seams through the body (veins), or gathers at its edges, and the body between keeps its shade. Seams move slowly, as embers do.
  material.userData.rim = true;
  if (light) material.userData.goneC = { value: new THREE.Vector3(...(light.glow ? light.glow.map((x) => x * 2.6) : [1.0, 0.5, 0.17])) }; // ...in what colour ((2.54.0) whoever felled it: renderer.js)
  if (light) material.userData.gone = { value: 0 }; // how far it has burnt away (a corpse: renderer.js)
  const c = new THREE.Color(color).multiplyScalar(strength);
  const prev = material.onBeforeCompile;
  material.onBeforeCompile = (sh, r) => {
    if (prev) prev(sh, r);
    sh.uniforms.uRim = { value: c }; sh.uniforms.uLift = LIFT_K;
    if (light) {
      const g = light.glow;
      Object.assign(sh.uniforms, { uGlow: { value: new THREE.Vector3(...(g || [0, 0, 0])) }, uSeam: { value: light.size }, uGt: GLOW_T, uGone: material.userData.gone, uGoneC: material.userData.goneC });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSeam; uniform float uSeam;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vSeam = position * uSeam;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vSeam; uniform vec3 uGlow, uGoneC; uniform float uGt, uGone;
        float gh(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
        float gn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(gh(i), gh(i + vec3(1, 0, 0)), f.x), mix(gh(i + vec3(0, 1, 0)), gh(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(gh(i + vec3(0, 0, 1)), gh(i + vec3(1, 0, 1)), f.x), mix(gh(i + vec3(0, 1, 1)), gh(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        ${!g ? '' : `{ float f = 1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);
          ${light.veins ? `vec3 q = vSeam * 4.6; q += (gn(q * 0.9 + 3.0) - 0.5) * 1.3; float a = 1.0 - abs(2.0 * gn(q) - 1.0), b = 1.0 - abs(2.0 * gn(q * 2.3 + 7.0) - 1.0), live = 0.55 + 0.45 * sin(uGt * 1.7 + gn(q * 0.5) * 9.0);
          float seam = pow(a, 18.0) + 0.4 * pow(b, 20.0) * smoothstep(0.35, 0.75, gn(q * 0.7 + 11.0)), warm = pow(a, 4.0);
          totalEmissiveRadiance += uGlow * (seam * (3.4 + 2.6 * live) + warm * 0.5 * live + pow(f, 2.5) * 1.5);` : 'totalEmissiveRadiance += uGlow * (0.4 + pow(f, 2.2) * 2.2);'} }`}
        if (uGone > 0.0) { // (2.50.1) the wish lets it go: it burns away along its own seams (it lay there one flat grey and sank into the ground)
          float n = gn(vSeam * 6.5) * 0.62 + gn(vSeam * 15.0 + 5.0) * 0.38, at = n - (uGone * 0.86 + 0.06); if (at < 0.0) discard;
          diffuseColor.rgb *= 1.0 - 0.72 * min(1.0, uGone * 2.2); totalEmissiveRadiance = totalEmissiveRadiance * (1.0 - min(1.0, uGone * 3.0)) + uGoneC * (smoothstep(0.10, 0.0, at) * 0.42 + smoothstep(0.034, 0.0, at) * 1.35);
        }`);
    }
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uRim; uniform float uLift;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  { float f = 1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0); totalEmissiveRadiance += uRim * pow(f, 3.0) * (1.0 + 0.9 * uLift) + diffuseColor.rgb * 0.24 * uLift; }`);
  };
  material.customProgramCacheKey = () => (light ? `aw-rim-${!light.glow ? 'body' : light.veins ? 'veins' : 'edge'}2` : 'aw-rim2');
  return material;
}
