// (1.74) The pictures for every subclass's collection (src/sim/troves.js), rendered from the game's own models and the
// Fantasy Props kit (CC0, staged by tools/assets/fetch.sh) with tools/models/gearicons.html: each thing its model,
// turned to show itself, coloured, and given its light. No drawn pictures.
//   node tools/models/trovejobs.mjs > /tmp/trovejobs.json && ICON_OUT=assets/icons/trove python3 tools/models/gearicons.py /tmp/trovejobs.json 160
import { TROVES } from '../../src/sim/troves.js';

const S = (n) => `/stage/${n}.gltf`; // a Fantasy Props kit piece, as fetched
const halo = (c, k = 0.55, r = 1.1) => ({ type: 'halo', c, k, r });
const rays = (c, k = 0.45, r = 1.5, n = 14) => ({ type: 'rays', c, k, r, n });
const motes = (c, n = 14) => ({ type: 'motes', c, n, box: [1.1, 1.1], size: 0.03 });
const glint = (c, t = [0.32, 0.36, 0.4], r = 0.32) => ({ type: 'glint', c, t, r });
const gem = (c, t = [0, 0, 0.3], r = 0.09) => ({ type: 'gem', c, t, r });
const ring = (c, r = 0.42, o = {}) => ({ type: 'ring', c, r, w: 0.01, k: 0.5, ...o });
const streaks = (c, n = 5) => ({ type: 'streaks', c, n, len: 0.7, spread: 0.6, dir: [-1, 0.25] });
// the light a rarity adds on top of each thing's own
const RARE_FX = [[], [], [halo('#b07aff', 0.35, 0.95)], [halo('#ff8a3a', 0.5, 1.05), motes('#ffd9a0', 10)], [rays('#ff6a5c', 0.5, 1.6), halo('#ff4a5c', 0.55, 1.1), motes('#ffc0b0', 16)]];
const flame = (c, t, r = 0.3, k = 0.95) => [halo(c, k, r), { ...halo('#ffffff', 0.7, r * 0.35), t: [t[0], t[1], t[2] + 0.05] }].map((f, i) => (i === 0 ? { ...f, t } : f));
const beast = (m, o = {}) => ({ m, pose: { clip: 'idle', t: 0.5 }, yaw: -0.65, pitch: 0.08, zoom: 1.0, ...o });
const person = (m, o = {}) => ({ m, pose: { clip: 'idle', t: 0.4 }, yaw: -0.3, zoom: 0.36, at: [0, 0.31], tint: '#c8a070', by: 0.45, fx: [gem('#c02a2a', [0.13, 0.17, 0.4], 0.035)], ...o }); // a wanted portrait, sealed in red

const RECIPES = {
  berserker: {
    oldtusk: beast('e_thornhog', { tint: '#8a5a3a', by: 0.25 }),
    greymane: beast('e_wolf', { tint: '#9aa0a8', by: 0.5 }),
    scuttleking: beast('e_scarab', { tint: '#c8b040', by: 0.5, fx: [glint('#fff2a0')] }),
    stonejaw: beast('e_golem', { tint: '#8a8070', by: 0.35 }),
    palestalker: beast('e_stalker', { tint: '#e8e4dc', by: 0.55 }),
    ashhide: beast('e_wolf', { tint: '#4a3a34', by: 0.6, glow: '#ff6a2a', glowK: 0.25, fx: [motes('#ff9a4a', 18)] }),
    mountainback: beast('e_colossus', { tint: '#7a8a6a', by: 0.3 }),
    gatebreaker: beast('t_gatebreaker', { pose: null, tint: '#5a4a6a', by: 0.35 }),
  },
  bulwark: {
    thornfield: { m: S('Shield_Wooden'), tint: '#4a8a3a', by: 0.55, yaw: 0.25, fx: [gem('#ffd24a')] },
    ashby: { m: S('Shield_Wooden'), tint: '#8a5a32', by: 0.5, yaw: 0.25, fx: [gem('#6ad04a')] },
    merrow: { m: S('Shield_Wooden'), tint: '#3a6ac8', by: 0.6, yaw: 0.25, fx: [gem('#e8f8ff'), ring('#8fd8ff', 0.18)] },
    coldharbour: { m: S('Shield_Wooden'), tint: '#a8b0bc', by: 0.6, yaw: 0.25, fx: [gem('#ffffff'), glint('#ffffff', [0.05, 0.2, 0.4])] },
    vael: { m: S('Shield_Wooden'), tint: '#6a3ab0', by: 0.6, yaw: 0.25, fx: [gem('#ffcf5a'), halo('#ffb84a', 0.3, 0.5)] },
    oriel: { m: S('Shield_Wooden'), tint: '#d8a830', by: 0.6, yaw: 0.25, fx: [rays('#ffe08a', 0.4, 1.2), gem('#fff4c0')] },
    starling: { m: S('Shield_Wooden'), tint: '#1c2a6a', by: 0.65, yaw: 0.25, fx: [gem('#e8ecff'), motes('#e8ecff', 7), ring('#c8d8ff', 0.2, { ticks: 7 })] },
    firstshield: { m: S('Shield_Wooden'), tint: '#f0e8d0', by: 0.55, yaw: 0.25, glow: '#ffd88a', glowK: 0.2, fx: [ring('#ffd88a', 0.5)] },
  },
  samurai: {
    stillwater: { m: S('Scroll_1'), tint: '#e8dcc0', by: 0.3, diag: true, fx: [gem('#3a7ad0', [0.12, -0.05, 0.3], 0.06)] },
    fallingpetal: { m: S('Scroll_2'), tint: '#f0d8d8', by: 0.35, diag: true, fx: [gem('#ff8aa8', [0.1, -0.08, 0.3], 0.06), motes('#ffc0d0', 8)] },
    thunder: { m: S('Scroll_1'), tint: '#d0d8e8', by: 0.35, diag: true, fx: [{ type: 'bolt', c: '#bfe0ff', a: [-0.45, 0.4], b: [0.1, -0.1], seed: 4 }, gem('#bfe0ff', [0.12, -0.05, 0.3], 0.06)] },
    crane: { m: S('Scroll_2'), tint: '#f4f0e8', by: 0.3, diag: true, fx: [gem('#d02a2a', [0.1, -0.08, 0.3], 0.07), streaks('#ffffff', 4)] },
    emptysheath: { m: S('Scroll_1'), tint: '#2a2a30', by: 0.55, diag: true, fx: [gem('#d8d8e0', [0.12, -0.05, 0.3], 0.06), streaks('#e8e8f0', 3)] },
    moonblade: { m: S('Scroll_2'), tint: '#a8b8e0', by: 0.45, diag: true, fx: [ring('#e8f0ff', 0.32, { arc: 4.4, rz: 0.6 }), gem('#e8f0ff', [0.1, -0.08, 0.3], 0.06)] },
    hundredth: { m: S('Scroll_1'), tint: '#f0e0b0', by: 0.4, diag: true, fx: [rays('#ffd88a', 0.35, 1.3), gem('#d02a2a', [0.12, -0.05, 0.3], 0.07)] },
    onebreath: { m: S('Scroll_2'), tint: '#fff8ec', by: 0.35, diag: true, glow: '#ffffff', glowK: 0.15, fx: [streaks('#ffffff', 7), gem('#d02a2a', [0.1, -0.08, 0.3], 0.08)] },
  },
  windrunner: {
    sparrowhawk: { m: 'fx_wings', tint: '#9a7a52', by: 0.55, ry: 0, yaw: Math.PI / 2, pitch: 0.2, fx: [streaks('#e8f4ff', 3)] },
    kestrel: { m: 'fx_wings', tint: '#c89a6a', by: 0.5, yaw: Math.PI / 2, pitch: 0.2, fx: [motes('#fff6e0', 10)] },
    stormpetrel: { m: 'fx_wings', tint: '#3a4a5a', by: 0.6, yaw: Math.PI / 2, pitch: 0.2, fx: [{ type: 'bolt', c: '#bfe0ff', a: [0.45, 0.45], b: [-0.05, -0.1], seed: 7 }] },
    heron: { m: 'fx_wings', tint: '#c8d0d8', by: 0.55, yaw: Math.PI / 2, pitch: 0.2, fx: [streaks('#ffffff', 4)] },
    thunderbird: { m: 'fx_wings', tint: '#d8b030', by: 0.55, yaw: Math.PI / 2, pitch: 0.2, glow: '#ffe060', glowK: 0.2, fx: [{ type: 'bolt', c: '#fff08a', a: [-0.45, 0.45], b: [0.2, -0.2], seed: 2 }] },
    cloudowl: { m: 'fx_wings', tint: '#eceef2', by: 0.6, yaw: Math.PI / 2, pitch: 0.2, fx: [halo('#e8f0ff', 0.4, 0.9)] },
    sunwing: { m: 'fx_wings', tint: '#ffb040', by: 0.6, yaw: Math.PI / 2, pitch: 0.2, glow: '#ff9a2a', glowK: 0.3 },
    northwind: { m: 'fx_wings', tint: '#d8f0ff', by: 0.6, yaw: Math.PI / 2, pitch: 0.2, glow: '#bfe8ff', glowK: 0.3, fx: [streaks('#ffffff', 6)] },
  },
  assassin: {
    nettle: person('e_wishthief'),
    grubb: person('e_shaman'),
    lanternthief: person('e_thurifer'),
    mallow: person('e_veiled'),
    factor: person('e_courtguard'),
    coil: person('e_hush'),
    cantor: person('e_cantor'),
    noname: person('e_unnamed', { tint: '#40343a', by: 0.6 }),
  },
  shadowdancer: {
    dusk: { m: 't_crystal', tint: '#c88aa8', by: 0.7, glow: '#ff9ac0', glowK: 0.3, fx: [glint('#ffffff')] },
    embermote: { m: 't_crystal', tint: '#ff9a4a', by: 0.7, glow: '#ff7a2a', glowK: 0.4, fx: [motes('#ffc08a', 10)] },
    tidelight: { m: 't_crystal', tint: '#4ad0c8', by: 0.7, glow: '#4af0e0', glowK: 0.35, fx: [glint('#e0ffff')] },
    owlseye: { m: 't_crystal', tint: '#e8d060', by: 0.7, glow: '#ffe880', glowK: 0.35, fx: [glint('#ffffff', [-0.1, 0.1, 0.45], 0.4)] },
    moonwell: { m: 't_crystal', tint: '#a8c0ff', by: 0.7, glow: '#c8d8ff', glowK: 0.45, fx: [ring('#e8f0ff', 0.48, { arc: 4.6, rz: 1 })] },
    cometstear: { m: 't_crystal', tint: '#6a8aff', by: 0.7, glow: '#8ab0ff', glowK: 0.45, fx: [streaks('#c8d8ff', 5)] },
    polestar: { m: 't_crystal', tint: '#ffffff', by: 0.6, glow: '#e8f0ff', glowK: 0.5, fx: [glint('#ffffff', [0, 0.45, 0.4], 0.5)] },
    fallenheart: { m: 't_crystal', tint: '#d04aff', by: 0.7, glow: '#e080ff', glowK: 0.6 },
  },
  pyromancer: {
    hearth: { m: 't_lantern', glow: '#ff9a3a', glowK: 0.2, fx: flame('#ff9a3a', [0, 0.28, 0.3], 0.34) },
    candle: { m: S('Candle_2'), glow: '#ffb050', glowK: 0.1, fx: flame('#ffc060', [0, 0.42, 0.3], 0.28) },
    bluefire: { m: 't_lantern', tint: '#4a5a7a', by: 0.4, glow: '#4a8aff', glowK: 0.25, fx: flame('#4a8aff', [0, 0.28, 0.3], 0.36) },
    greenflame: { m: 't_lantern', tint: '#3a5a3a', by: 0.4, glow: '#6aff8a', glowK: 0.25, fx: flame('#6aff8a', [0, 0.28, 0.3], 0.36) },
    violet: { m: S('Torch_Metal'), tint: '#3a3040', by: 0.4, glow: '#c06aff', glowK: 0.2, fx: flame('#c06aff', [0, 0.4, 0.3], 0.34) },
    whitegold: { m: S('CandleStick_Triple'), glow: '#fff0b0', glowK: 0.1, fx: [...flame('#fff0c0', [0, 0.32, 0.3], 0.22), ...flame('#fff0c0', [-0.32, 0.2, 0.3], 0.18), ...flame('#fff0c0', [0.32, 0.2, 0.3], 0.18)] },
    phoenixfeather: { m: 't_lantern', tint: '#a86a3a', by: 0.3, glow: '#ff6a2a', glowK: 0.3, fx: flame('#ff7a2a', [0, 0.28, 0.3], 0.4), add: [{ m: 'fx_phoenix', s: 0.5, t: [0.3, 0.3, 0.2], tint: '#ff8a3a', by: 0.4, glow: '#ff6a2a', glowK: 0.5 }] },
    firstfire: { m: S('Cauldron'), tint: '#2a2224', by: 0.4, glow: '#ff3a1a', glowK: 0.2, fx: [rays('#ff6a2a', 0.45, 1.3), ...flame('#ff4a1a', [0, 0.25, 0.3], 0.5)] },
  },
  frostbinder: Object.fromEntries(TROVES.frostbinder.items.map((I) => [I.id, { m: I.model || 'w_sword', diag: true, tint: '#c8ecff', by: 0.45, glow: '#a8e0ff', glowK: 0.2, fx: [motes('#e8f8ff', 10), glint('#ffffff', [0.3, 0.3, 0.4], 0.28)], add: [{ m: 't_crystal', s: 0.42, t: [-0.3, -0.3, -0.1], tint: '#bfe8ff', by: 0.7, glow: '#bfe8ff', glowK: 0.3 }] }])),
  grovekeeper: {
    clover: { m: 'nature_kit', node: 'Clover_1', pitch: 0.5, tint: '#4ab04a', by: 0.7 },
    fern: { m: 'nature_kit', node: 'Fern_1', pitch: 0.3, tint: '#5aa04a', by: 0.7 },
    bellcap: { m: 'nature_kit', node: 'Mushroom_Common', pitch: 0.25, tint: '#a070c0', by: 0.75, fx: [motes('#f0e0ff', 8)] },
    dunebloom: { m: 'nature_kit', node: 'Flower_3_Group', pitch: 0.3, tint: '#f0c04a', by: 0.7 },
    emberroot: { m: 'nature_kit', node: 'Mushroom_Laetiporus', pitch: 0.25, tint: '#ff7a3a', by: 0.7, glow: '#ff6a2a', glowK: 0.2 },
    starpetal: { m: 'nature_kit', node: 'Flower_4_Group', pitch: 0.3, tint: '#b08aff', by: 0.7, fx: [glint('#ffffff')] },
    mothertree: { m: 'nature_kit', node: 'CommonTree_3', pitch: 0.1, tint: '#4aa04a', by: 0.75 },
    worldbloom: { m: 'nature_kit', node: 'Bush_Common_Flowers', pitch: 0.25, tint: '#ff9ad8', by: 0.7, glow: '#ffc0e8', glowK: 0.2 },
  },
  leymage: {
    hearthstone: { m: 't_cairn', tint: '#8a8478', by: 0.3, fx: [ring('#c07aff', 0.36, { rx: 1.3, t: [0, -0.42, 0] })] },
    milestone: { m: 't_waystone', tint: '#9a9488', by: 0.3, fx: [glint('#e0b0ff', [0.1, 0.2, 0.4])] },
    frostrune: { m: 't_standingstone', tint: '#a8c8e0', by: 0.45, glow: '#8ad0ff', glowK: 0.25 },
    sandglass: { m: 't_basalt', tint: '#d8b878', by: 0.45, glow: '#ffd88a', glowK: 0.2 },
    cairnheart: { m: 't_cairn', tint: '#6a5a7a', by: 0.45, glow: '#c07aff', glowK: 0.35, fx: [ring('#c07aff', 0.4, { rx: 1.3, t: [0, -0.4, 0], ticks: 9 })] },
    obsidian: { m: 't_obsidian', tint: '#2a2030', by: 0.5, glow: '#a04aff', glowK: 0.35, fx: [glint('#e0b0ff')] },
    standing: { m: 't_standingstone', tint: '#8a8090', by: 0.35, glow: '#d08aff', glowK: 0.4, fx: [ring('#d08aff', 0.45, { rx: 1.3, t: [0, -0.45, 0], ticks: 7 })] },
    worldnode: { m: 'env_stillstone', tint: '#c8a0ff', by: 0.45, glow: '#e0b8ff', glowK: 0.5, fx: [ring('#ffffff', 0.5, { ticks: 12 })] },
  },
  corsair: {
    copper: { m: S('Coin'), tint: '#d08050', by: 0.8, pitch: 0.6 },
    silverpenny: { m: S('Coin'), tint: '#e8ecf4', by: 0.85, glow: '#ffffff', glowK: 0.08, pitch: 0.6, fx: [glint('#ffffff', [0.2, 0.25, 0.4], 0.22)] },
    dunedrake: { m: S('Coin'), tint: '#ffd040', by: 0.85, glow: '#ffc030', glowK: 0.12, pitch: 0.6, fx: [gem('#d02a2a', [0, 0, 0.3], 0.07)] },
    frostmark: { m: S('Coin'), tint: '#d8f0ff', by: 0.85, pitch: 0.6, glow: '#bfe8ff', glowK: 0.2 },
    blackdoubloon: { m: S('Coin'), tint: '#2a2428', by: 0.7, pitch: 0.6, fx: [gem('#ff3a4a', [0, 0, 0.3], 0.07)] },
    mooncrown: { m: S('Coin'), tint: '#eef2ff', by: 0.85, pitch: 0.6, glow: '#c8d8ff', glowK: 0.3, fx: [ring('#e8f0ff', 0.4, { arc: 4.6, rz: 0.4 })] },
    stargold: { m: S('Coin_Pile'), tint: '#f0c84a', by: 0.5, pitch: 0.35, fx: [glint('#ffffff', [0.2, 0.3, 0.4], 0.3)] },
    luckycoin: { m: S('Coin'), tint: '#ffe060', by: 0.85, pitch: 0.6, glow: '#ffe08a', glowK: 0.35, fx: [glint('#ffffff', [0.25, 0.3, 0.4], 0.35)] },
  },
};

const jobs = [];
for (const [spec, T] of Object.entries(TROVES)) {
  for (const I of T.items) {
    const R = RECIPES[spec] && RECIPES[spec][I.id];
    if (!R) throw new Error(`no picture recipe for ${spec} ${I.id}`);
    const { m, ...o } = R;
    if (o.pose === null) delete o.pose;
    o.fx = [...(RARE_FX[I.rarity] || []), ...(o.fx || [])];
    jobs.push([`${spec}_${I.id}`, m, o]);
  }
}
const only = process.argv.slice(2);
process.stdout.write(JSON.stringify(only.length ? jobs.filter((j) => only.some((p) => j[0].startsWith(p))) : jobs));
