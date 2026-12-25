// (level 200) How the Far Lands look (sim/farlands.js): each region's colours (renderer.js MAP_THEMES) and what grows
// there (biomes.js BIOMES). Ko Ko asked for "more mystic maps": glowing pools, standing stones, crystal, fog-pale
// ground, gold in the water. Drawing only.
const S = (name, opts = {}, w = 1) => ({ name, opts, w });

export const FAR_THEMES = {
  // Saltmere Coast: black sand and pale foam, sea-grey sky
  coast: { deep: 0.7, ground: '#3a4648', hue: 190, light: 40, sky: 0x10181e, tree: 0x4a6a5a, trunk: 0x6a5a48, rock: 0x4a5258, edge: 0x141c20, glossGlow: 0x1a4a5a },
  // The Amberwood: copper leaves, amber glowing in the trunks
  amber: { deep: 0.72, ground: '#6a4424', hue: 28, light: 42, sky: 0x2a1408, tree: 0xd8782a, trunk: 0x4a2a14, rock: 0x8a6a4a, edge: 0x2a160a, crownGlow: 0xffa020, rockGlow: 0xffb030, glossGlow: 0x8a5010 },
  // Veilmoor: grey-green moor, pale fog, stones that glow faintly
  veil: { deep: 0.66, ground: '#3e4638', hue: 95, light: 38, sky: 0x141a18, tree: 0x4a5a44, trunk: 0x2e2a24, rock: 0x7a8278, edge: 0x10140f, rockGlow: 0x3ac890, glossGlow: 0x1a5a40 },
  // Ironroot Mines: slag and iron, lamps in the dark
  mine: { ground: '#2a2420', hue: 22, sky: 0x0a0806, tree: 0x3a2e26, trunk: 0x1e1814, rock: 0x4a4038, edge: 0x0c0a08, crown: 'spike', rockGlow: 0xff8a2a, glossGlow: 0x6a3010 },
  // Mirrorlake: white ice, still silver water, pale blue light
  mirror: { ground: '#8a98a8', hue: 210, light: 52, sky: 0x1a2232, tree: 0xd8e8f8, trunk: 0x9aa8b8, rock: 0xc8d8e8, edge: 0x2a3444, crown: 'crystal', crownGlow: 0x6ab0ff, glossGlow: 0x3a6a9a },
  // The Gilded Ruin: sunken marble and gold, green sea over it
  gilded: { ground: '#5a6a5a', hue: 48, light: 44, sky: 0x10201c, tree: 0xffd24a, trunk: 0xd8c8a0, rock: 0xc8b890, edge: 0x14201c, crown: 'crystal', crownGlow: 0xffb820, rockGlow: 0xc89020, glossGlow: 0x8a6a10 },
  // Highcloud Terraces: green tea rows, red shrines, cloud
  terrace: { deep: 0.78, ground: '#4a6a3a', hue: 100, light: 50, sky: 0x8a9aaa, tree: 0xc84a3a, trunk: 0x3a2a22, rock: 0xb8b0a4, edge: 0x6a7a8a, glossGlow: 0x4a6a8a },
  // The Bonefields: pale gold grass, white bone, dust
  bone: { deep: 0.82, ground: '#8a7a4a', hue: 45, light: 50, sky: 0x2a2014, tree: 0xe8dcc0, trunk: 0xc8b898, rock: 0xd8ccb0, edge: 0x3a2c18 },
};

export const FAR_BIOMES = {
  coast: {
    trees: [S('pine', { needles: ['#1e3a30', '#3a5a48'], seed: 3, tiers: 4 }, 2), S('dead', { bark: '#5a5048', seed: 5 }, 1), S('palm', {}, 0.5)],
    rocks: [S('boulder', { stone: '#3e464c', top: '#8a9a98', topAmt: 0.5 }, 3), S('windRock', { seed: 4 }, 1)],
    decor: [S('kelp', {}, 3), S('reeds', {}, 1), S('bones', {}, 0.3)], decorDensity: 0.04,
    pools: { kind: 'water', count: 9, size: [5, 10], edge: [S('kelp', {}, 3), S('reeds', {}, 1)] },
    edge: { kind: 'cliff', species: [S('boulder', { stone: '#2e3438', top: '#6a7470', topAmt: 0.6, flat: 1.2, seed: 120 })], also: [S('windRock', { seed: 121 })] },
  },
  amber: {
    trees: [S('broadleaf', { leaves: ['#a8481a', '#e8902a'] }, 3), S('broadleaf', { leaves: ['#c86a1a', '#ffc040'], seed: 7 }, 2), S('crystal', { color: '#ffa820', core: '#fff0c0', seed: 3 }, 0.7)],
    rocks: [S('boulder', { stone: '#6a5040', top: '#c8782a', topAmt: 0.6 }, 2), S('stump', { bark: '#4a2a14', wood: '#c88a40' }, 1)],
    decor: [S('leafPile', {}, 4), S('flowers', { colors: ['#ffb020', '#e85a1a', '#ffe0a0'] }, 1), S('smallCrystals', { color: '#ffb030', seed: 2 }, 1)], decorDensity: 0.07,
    pools: { kind: 'glow', count: 4, size: [3, 6], edge: [S('smallCrystals', { color: '#ffb030' }, 2)] },
    edge: { kind: 'trees', species: [S('broadleaf', { leaves: ['#a8481a', '#e8902a'], seed: 130 }, 2), S('broadleaf', { leaves: ['#c86a1a', '#ffc040'], seed: 131 }, 1)] },
  },
  veil: {
    trees: [S('dead', { bark: '#3a3a34', seed: 4 }, 2), S('willow', { leaves: ['#2a3a2a', '#4a5a44'], seed: 9 }, 2), S('birch', { seed: 5 }, 1)],
    rocks: [S('standingStone', {}, 3), S('boulder', { stone: '#5a625a', top: '#6a8a5a', topAmt: 0.8 }, 1), S('cairn', {}, 1)],
    decor: [S('heather', {}, 3), S('reeds', {}, 2), S('tombstone', {}, 0.4)], decorDensity: 0.05,
    pools: { kind: 'water', count: 8, size: [4, 9], edge: [S('reeds', {}, 3)] },
    edge: { kind: 'trees', species: [S('dead', { bark: '#2e2e2a', seed: 140 }, 2), S('willow', { leaves: ['#24301f', '#3e4a36'], seed: 141 }, 1)] },
  },
  mine: {
    trees: [S('basalt', { seed: 2 }, 2), S('dead', { bark: '#1a1410', ember: '#ff8a2a', seed: 6 }, 1)],
    rocks: [S('lavaRock', { seed: 3 }, 1), S('boulder', { stone: '#3a3430', top: '#6a5a4a', topAmt: 0.4 }, 2), S('gearRing', {}, 0.6), S('shelf', {}, 0.4)],
    decor: [S('smallCrystals', { color: '#ff9a3a', seed: 5 }, 2), S('ashPile', {}, 1)], decorDensity: 0.03,
    pools: { kind: 'glow', count: 4, size: [3, 5], edge: [S('smallCrystals', { color: '#ffb040' }, 2)] },
    edge: { kind: 'cliff', species: [S('boulder', { stone: '#24201c', top: '#4a4038', topAmt: 0.5, flat: 1.2, seed: 150 })], also: [S('basalt', { seed: 151 })] },
  },
  mirror: {
    trees: [S('iceSpikes', {}, 2), S('crystal', { color: '#cce4ff', core: '#ffffff', seed: 6 }, 2), S('birch', { seed: 7 }, 1)],
    rocks: [S('iceRock', {}, 3), S('boulder', { stone: '#9aa8b8', top: '#ffffff', topAmt: 0.8 }, 1)],
    decor: [S('reeds', {}, 2), S('smallCrystals', { color: '#d8ecff' }, 2), S('snowDrift', {}, 1)], decorDensity: 0.04,
    pools: { kind: 'ice', count: 7, size: [6, 12], edge: [S('reeds', {}, 2)] },
    edge: { kind: 'trees', species: [S('birch', { seed: 160 }, 2), S('iceSpikes', { seed: 161 }, 1)] },
  },
  gilded: {
    trees: [S('pillar', {}, 2), S('glassSpire', { seed: 4 }, 1), S('palm', { seed: 2 }, 1)],
    rocks: [S('cityRubble', {}, 3), S('ruinWall', { stone: '#c8b890', mortar: '#8a7a50', moss: '#ffd24a', seed: 5 }, 1)],
    decor: [S('kelp', {}, 2), S('pottery', {}, 1), S('smallCrystals', { color: '#ffd24a', seed: 3 }, 2)], decorDensity: 0.04,
    pools: { kind: 'water', count: 10, size: [5, 11], edge: [S('kelp', {}, 2)] },
    edge: { kind: 'wall', species: [S('ruinWall', { stone: '#c8b890', mortar: '#7a6a40', moss: '#ffd24a', seed: 170 })] },
  },
  terrace: {
    trees: [S('pine', { needles: ['#1e3a24', '#3a5a34'], seed: 6, tiers: 4 }, 2), S('broadleaf', { leaves: ['#a82a1a', '#e85a3a'], seed: 4 }, 1), S('totem', {}, 0.5)],
    rocks: [S('boulder', { stone: '#9a948a', top: '#5a8a3a', topAmt: 0.6 }, 2), S('windRock', { seed: 6 }, 1), S('standingStone', { seed: 3 }, 0.5)],
    decor: [S('wheat', {}, 2), S('bush', { berries: '#3a6a2a' }, 2), S('flowers', { colors: ['#e83a2a', '#ffffff'] }, 1)], decorDensity: 0.07,
    edge: { kind: 'cliff', species: [S('boulder', { stone: '#8a8478', top: '#c8d0d8', topAmt: 0.9, flat: 1.2, seed: 180 })], also: [S('pine', { seed: 181 })] },
  },
  bone: {
    trees: [S('dead', { bark: '#d8ccb0', seed: 3, tall: 1.4 }, 2), S('totem', { seed: 2 }, 0.6), S('saguaro', { skin: '#8a8a4a', seed: 5 }, 0.4)],
    rocks: [S('mesa', { seed: 6, bands: ['#c8b890', '#d8ccb0', '#b8a880'] }, 1), S('boulder', { stone: '#c8bca0', top: '#e8e0c8', topAmt: 0.8 }, 2), S('tent', {}, 0.3)],
    decor: [S('wheat', {}, 4), S('bones', {}, 3), S('heather', {}, 1)], decorDensity: 0.08,
    edge: { kind: 'cliff', species: [S('mesa', { seed: 190, bands: ['#c8b890', '#d8ccb0', '#b8a880'] })], also: [S('dead', { bark: '#d8ccb0', seed: 191 })] },
  },
};

/** The Far Lands' people in the game's models, each in its own colours (creatures.js CREATURES). */
export const FAR_CREATURES = {
  reefclaw: { model: 'e_scarab', height: 1.4, beast: true, tint: 0xd0583a },
  brineborn: { model: 'e_husk', height: 1.9, tint: 0x4a8a80 },
  gullwing: { model: 'e_wraith', height: 1.6, tint: 0xe8eef0, float: 0.6 },
  wrackhound: { model: 'e_wolf', height: 1.4, beast: true, tint: 0x4a5a3a },
  tidewife: { model: 'e_shaman', height: 2.1, tint: 0x4a7ab0 },
  sapwasp: { model: 'e_imp', height: 1.1, tint: 0xffb020, float: 0.5, walkMax: 8 },
  barkman: { model: 'e_rootbound', height: 2.4, tint: 0xa86a2a },
  giltstag: { model: 'e_stalker', height: 1.8, beast: true, tint: 0xe8b040, glow: [0.2, 0.12, 0.02] },
  resinbloom: { model: 'e_sporecap', height: 1.9, tint: 0xd88a20, glow: [0.2, 0.1, 0.0] },
  ambercutter: { model: 'e_wishthief', height: 1.75, tint: 0x8a6a3a },
  wisp: { model: 'p_wishmote', height: 1.1, float: 0.9, tint: 0x9ae0b0, glow: [0.1, 0.3, 0.2] },
  boghound: { model: 'e_wolf', height: 1.45, beast: true, tint: 0x4a4a32, dark: 0.8 },
  mistwalker: { model: 'e_veiled', height: 2.2, tint: 0xa8b0b8 },
  stonesleeper: { model: 'e_golem', height: 3.0, tint: 0x6a7a60 },
  barrowknight: { model: 'e_oathshade', height: 2.3, tint: 0x6a7a8a, glow: [0.04, 0.2, 0.12] },
  orecrawler: { model: 'e_scarab', height: 1.4, beast: true, tint: 0x6a6a72 },
  railgolem: { model: 'e_crusher', height: 3.0, tint: 0x6a4a30 },
  lampthief: { model: 'e_wishthief', height: 1.5, tint: 0x3a3a44, dark: 0.8 },
  tunnelbat: { model: 'e_wraith', height: 1.3, tint: 0x5a2a3a, float: 0.7 },
  slagborn: { model: 'e_ashwalker', height: 2.0, tint: 0xff6a1a, glow: [0.3, 0.1, 0.0] },
  reflection: { model: 'e_echo', height: 1.9, tint: 0xc8d8f0 },
  heron: { model: 'e_wraith', height: 2.3, tint: 0xf0f4f8, float: 0.4 },
  iceglass: { model: 'e_glassbound', height: 2.0, tint: 0xa8e0ff },
  strider: { model: 'e_stalker', height: 1.5, beast: true, tint: 0xb0b8c8 },
  reedwife: { model: 'e_shaman', height: 2.1, tint: 0x5a7a5a },
  giltknight: { model: 'e_knight', height: 2.4, tint: 0xe8c050 },
  coinback: { model: 'e_scarab', height: 1.4, beast: true, tint: 0xffd24a, glow: [0.2, 0.16, 0.02] },
  courtier: { model: 'e_courtguard', height: 2.0, tint: 0x3a6a7a },
  goldleech: { model: 'e_sporecap', height: 1.7, tint: 0xc8a030 },
  vaultgolem: { model: 'e_colossus', height: 3.2, tint: 0xc8a860 },
  kitehawk: { model: 'e_wraith', height: 1.6, tint: 0xd84a2a, float: 0.7 },
  stonelion: { model: 'e_thornhog', height: 1.7, beast: true, tint: 0x9a9488 },
  stepsentinel: { model: 'e_heraldguard', height: 2.4, tint: 0xb83a2a },
  cloudwisp: { model: 'p_wishling', height: 1.2, float: 1.0, tint: 0xf0f4ff },
  pilgrim: { model: 'e_unnamed', height: 1.9, tint: 0xd8c8a0 },
  dustrider: { model: 'e_knight', height: 2.3, tint: 0xb08a5a },
  bonebeetle: { model: 'e_scarab', height: 1.5, beast: true, tint: 0xe8dcc0 },
  grassstalker: { model: 'e_wolf', height: 1.45, beast: true, tint: 0xc8b060 },
  marrowwight: { model: 'e_hush', height: 2.3, tint: 0xe8e0d0 },
  carrion: { model: 'e_wraith', height: 1.5, tint: 0x2a2420, float: 0.7 },
  // the bosses
  far_lampcalls: { model: 'b_undertow', height: 4.6, tint: 0x8ac0d0, glow: [0.3, 0.26, 0.1] },
  far_heartwood: { model: 'b_rootmother', height: 5.2, tint: 0xd88a2a, glow: [0.3, 0.16, 0.02] },
  far_namecaller: { model: 'b_stillness', height: 4.8, tint: 0x8a9aa0, glow: [0.1, 0.24, 0.18] },
  far_stareater: { model: 'b_cinder', height: 4.8, tint: 0x2a2a34, glow: [0.34, 0.14, 0.02] },
  far_otherself: { model: 'b_herald', height: 4.0, tint: 0xc8d8f8, glow: [0.12, 0.18, 0.3] },
  far_aurel: { model: 'b_hollowcrown', height: 5.0, tint: 0xffd24a, glow: [0.34, 0.26, 0.04] },
  far_stairwarden: { model: 'b_warden', height: 4.2, tint: 0xb83a2a, weapon: { cls: 'warrior', size: 2.5 } },
  far_oldwant: { model: 'e_colossus', height: 5.8, tint: 0xe8dcc0, glow: [0.24, 0.06, 0.04] },
};

// (2.57.0) What is underfoot. The eight had no ground of their own since they were made: every one of them stood on the Greenwood's grass, in its daylight.
export const FAR_GROUND = {
  coast: { path: '#6a6a62', poolColor: '#1c4a58', poolGlow: '#0e2e3a', a: '#4a5454', b: '#2c3638', c: '#7a7a6c', top: '#9aaaa4', wet: 0.8, bright: 0.6, grass: ['#3e5a4a', '#8aa07a'], sparse: 0.4, debris: 'pebble', light: 0xd8e8f0 }, // black sand, wet from the tide
  amber: { path: '#6e5238', poolColor: '#7a4410', poolGlow: '#4a2606', a: '#6a4c30', b: '#42301f', c: '#80603c', top: '#c0803a', grass: ['#7e5628', '#cfa050'], debris: 'pebble', light: 0xffc880 }, // copper leaves, years deep
  veil: { path: '#5c5c4e', poolColor: '#2c4a44', poolGlow: '#16302c', a: '#4a5444', b: '#2e382e', c: '#666a58', top: '#7e947a', wet: 0.7, grass: ['#46584a', '#8ea084'], tall: 1.5, debris: 'rubble', light: 0xd0f0e0 }, // grey moor under pale mist
  mine: { path: '#4a3a30', poolColor: '#c8580e', poolGlow: '#6a2606', crackKind: 2, a: '#453830', b: '#2a211c', c: '#64503f', top: '#7a6450', crack: ['#ff9a3a', 0.8], grass: ['#3a2e26', '#6a5440'], dry: true, sparse: 0.2, debris: 'rubble', light: 0xffc890 }, // slag and iron
  mirror: { pebbles: 0.3, path: '#8a9cb2', a: '#98abc0', b: '#667c94', c: '#d8e4f0', top: '#f2f8ff', wet: 0.6, bright: 0.55, grass: ['#90a8bc', '#e0ecf8'], shards: true, sparse: 0.5, debris: 'pebble', light: 0xdcecff }, // white shore, still silver water
  gilded: { path: '#a8946a', poolColor: '#1c6a62', poolGlow: '#0e3e3a', a: '#7c7a5c', b: '#4c5440', c: '#b8a478', top: '#d8c48a', crack: ['#ffc83a', 0.7], stones: true, wet: 0.4, bright: 0.6, grass: ['#5a7a5a', '#a8b070'], sparse: 0.35, debris: 'rubble', light: 0xffe8b8 }, // sunken marble, gold in the joints
  terrace: { path: '#8a8070', poolColor: '#3a6a8a', poolGlow: '#1a3a50', a: '#5a7e3e', b: '#36542a', c: '#7e8450', top: '#8ab05a', wet: 0.3, grass: ['#4e7a34', '#a8cc62'], debris: 'pebble', light: 0xfff0dc }, // tea rows in cloud light
  bone: { path: '#b09a68', a: '#a08c54', b: '#74623a', c: '#c8b480', top: '#e4d8b4', bright: 0.7, grass: ['#a08a42', '#dcc878'], tall: 1.5, dry: true, debris: 'pebble', light: 0xffe8c0 }, // pale gold grass to the edge of sight
};
export const FAR_MOOD = { coast: 'overcast', amber: 'amber', veil: 'fenmist', mine: 'dusk', mirror: 'dawn', gilded: 'amber', terrace: 'day', bone: 'summer' };

// (2.57.0) The Starlit lands (sim/starlit.js), one a region: the same land by night, under a light that falls without a sky to fall from. Its ground goes dark and blue, every
// stone and crown keeps an ember of starlight, and pale crystals stand where the grass was.
const night = (hex, to, k) => { const m = (sh) => Math.round(((hex >> sh) & 255) * (1 - k) + ((to >> sh) & 255) * k); return (m(16) << 16) | (m(8) << 8) | m(0); };
const STAR_GLOW = { coast: 0x7fd8ff, amber: 0xffc860, veil: 0x8affc8, mine: 0xff9ad8, mirror: 0xa8c8ff, gilded: 0xffe08a, terrace: 0xc8b0ff, bone: 0xffe8b8 };
const STAR_GROUND = { coast: '#1a2a3c', amber: '#3a2430', veil: '#1c2e30', mine: '#241c2c', mirror: '#42527a', gilded: '#24383c', terrace: '#263a44', bone: '#3c3648' };
for (const k of Object.keys(STAR_GLOW)) {
  const T = FAR_THEMES[k], g = STAR_GLOW[k];
  FAR_THEMES['star_' + k] = { ...T, deep: Math.max(T.deep || 0, 0.7), ground: STAR_GROUND[k], sky: 0x070a1c, tree: night(T.tree, 0x26305a, 0.45), trunk: night(T.trunk, 0x1a2040, 0.4), rock: night(T.rock, 0x2a3464, 0.45), edge: 0x080b18, crownGlow: g, rockGlow: g, glossGlow: night(g, 0x101830, 0.55) };
  const css = '#' + g.toString(16).padStart(6, '0'), B = FAR_BIOMES[k], G = FAR_GROUND[k], dim = (h, k2) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(h.slice(i, i + 2), 16) * k2).toString(16).padStart(2, '0')).join(''), dark = (h, k2) => '#' + night(parseInt(h.slice(1), 16), 0x141c40, k2).toString(16).padStart(6, '0');
  FAR_GROUND['star_' + k] = { ...G, path: dark(G.path, 0.5), poolColor: dim(css, 0.16), poolGlow: dim(css, 0.36), a: dark(G.a, 0.6), b: dark(G.b, 0.65), c: dark(G.c, 0.5), top: dark(G.top, 0.3), crack: [css, 1.1], crackKind: 2, wet: Math.max(G.wet || 0, 0.35), bright: undefined, grass: [dark(G.grass[0], 0.55), css], sparse: 0.35, shards: true, light: g };
  FAR_MOOD['star_' + k] = 'starlit';
  FAR_BIOMES['star_' + k] = { ...B, decor: [...B.decor, S('smallCrystals', { color: css, seed: 21 }, 3)], decorDensity: (B.decorDensity || 0.04) + 0.02,
    trees: [...B.trees, S('crystal', { color: css, core: '#ffffff', seed: 22 }, 0.8)], pools: { kind: 'glow', count: 6, size: [3, 7], edge: [S('smallCrystals', { color: css }, 2)] } };
}
