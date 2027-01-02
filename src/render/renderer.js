// Draws the World with Three.js. It only reads simulation state and reacts to
// events; it never changes the game. Everything visual (camera, models,
// attack telegraphs, particles) lives here.
import { buildRune, runeTaken, runeFx } from './runefx.js'; // (2.77.4)
import { RUNES } from '../sim/runes.js';
import { syncStill } from './stillfx.js';
import { FAR_THEMES, FAR_BIOMES } from './farlook.js'; // (level 200)
import * as THREE from 'three';
import { ProxyLight, LightPool } from './lightpool.js'; // (1.53)
import { loadKit } from './naturekit.js'; // (1.64)
import { WYRM_BY_ID, WYRM } from '../sim/wyrms.js'; // (1.61)
import { aimCircleMat, aimBandMat, aimSectorMat, aimColour } from './aimfx.js'; // (1.71.5) the skill indicators
import { poolsOf, pullPos, FISHES } from '../sim/fishing.js'; // (1.69) fishing pools are the land's own water; (1.71.4) and the fish in them
import { fishSvg } from '../ui/fishart.js'; // (1.71.4) a fish's outline for its shadow
// (1.70) a lake's colour in a land with no water of its own (the Wishkeep's came out black): by the water it holds
const LAKE = { meadow: ['#3d84b0', '#16405e'], marsh: ['#2f5a50', '#0c2a24'], ash: ['#56464c', '#3a160a'], keep: ['#33485a', '#0c1a28'], cold: ['#9fd0e8', '#3a6a88'], sand: ['#1f8f8a', '#06302e'], star: ['#3a3a98', '#3a6aff'] };
import { buildTierInfo, TRAINING } from '../sim/wishkeep.js'; // (1.9.33); (1.71.1) the training yard
import { CONFIG } from '../config.js';
import { RARITIES } from '../sim/items.js';
import { buildVillager, VILLAGER_KINDS } from './keepmodels.js'; // (0.81.1)
import { benchSpots, villagerRole, stepVillager, heroDay } from './village.js'; // (0.91)
import { buildHero, buildEnemy, buildNpc, buildSign, buildGlimmer, buildBoard, buildAnvil, buildAltar } from './models.js';
import { makeActor } from './acting.js'; // (2.77.2)
import { Mounts, MOUNT_LOOKS } from './mounts.js'; // (2.103.0)
import { RIDE, mountOf } from '../sim/mounts.js';
import { dressDream, dropGlove } from './dreamset.js'; // (2.94.0)
import { creatureSpec, reflect, loadCreature, loadPerson, makeCreature, attackKind, PEOPLE, modelsFor, VILLAGER_PEOPLE } from './creatures.js';
import { MAPS, OPENING_PLACES, BRUSH } from '../sim/maps.js';
import { SIG, BIND as SIG_BIND } from '../sim/signature.js'; // (1.36); (2.34.0) and Undertow's growth, for the ring that shows its reach
import { sigShotView, sigShotStep, sigEvent, sigAim, sigMarks } from './sigfx.js'; // (1.36) how the signature skills look
import { dancerFx } from './dancerfx.js'; // (2.42.0)
import { syncShips } from './ghostship.js'; // (2.44.0)
import { syncGroves } from './greatgrove.js'; // (2.45.0)
import { breathFx } from './breathfx.js'; // (2.47.0)
import { pathFx } from './pathfx.js'; // (2.42.0)
import { ENEMIES } from '../sim/defs.js';
import { AFFIXES, CAELUM } from '../sim/endgame.js';
import { GLOWS, outfitShown } from '../sim/cosmetics.js';
import { rankOf, RANK_BY_ID } from '../sim/ranks.js'; // (1.21)

// (1.19.5) the Eternal trail's white-gold; (1.21) and the ranks' own (each in its rank's colour)
const TRAIL_ETERNAL = { head: [1, 0.93, 0.7], tail: [1, 0.68, 0.25], width: 0.24, life: 0.55, mote: [0xffcf6a, 0xfff6d8], every: 0.12, rest: 2 };
const rgb = (c) => [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255];
/** A rank's trail (or null): Peak, a ribbon in its colour; Supreme, wider and longer, with three lights; Unrivaled, a prism. */
export function rankTrailLook(R) {
  if (!R || !R.trail) return null;
  const c = rgb(R.color);
  if (R.trail === 'unrivaled') return { head: [1, 1, 1], tail: [1, 1, 1], width: 0.34, life: 0.8, mote: [0xffffff, 0xffffff], every: 0.05, rest: 4, prism: true };
  if (R.trail === 'supreme') return { head: [1, 1, 1].map((v, i) => 0.5 * v + 0.5 * c[i]), tail: c.map((v) => v * 0.8), width: 0.3, life: 0.75, mote: [R.color, 0xffffff], every: 0.07, rest: 3 };
  return { head: c.map((v) => Math.min(1, v * 1.25)), tail: c.map((v) => v * 0.95), width: 0.26, life: 0.65, mote: [R.color, 0xffffff], every: 0.1, rest: 2 };
}
import { NPCS, SIGNS } from '../sim/story.js';
import { buildBiome, biomeMaterials, lookOf, BIOMES, poolRadius, poolKind, SEE, HIDEWISH } from './biomes.js';
import { QUALITY, GROUND, MOODS, THEME_MOOD, groundMaterial, groundMask, buildRain, pebbleGeometry, tuftGeometry, swayMaterial, scatterSpots, buildMotes, buildButterflies, addRim, GLOW_T, LIFT_K } from './environment.js';
import { PostFX } from './postfx.js';
import { eternalForm } from '../sim/eternal.js';
import { FORMS } from '../sim/forms.js'; // (what a friend is casting: kitDefOf)
import { BOOK } from '../sim/skillbook.js';
import { ENL_SKILLS } from '../sim/enlight.js';
import { CLASS_SKILLS, SPEC_CLASS_SKILLS } from '../sim/classskills.js';
import { SPECS } from '../sim/talents.js';
import { CLASSES } from '../sim/classes.js';
import { setWarmer, trimModels } from './rigged.js';
import { makeWarmer, compileSafe, keepFirstShaders } from './warm.js';
import { readyGhost, ghostLook } from './ghost.js'; // (2.72.0)
import { hideEye, hideRing, lostMark } from './hidemark.js'; // (2.72.0)
keepFirstShaders(THREE); // (2.51.3)
import { dressHero } from './appearance.js';
import { reCloth } from './rehue.js'; // (2.114.0)
import { bandOf, BATTLES } from '../sim/battles.js'; import { PATROLS } from '../sim/patrols.js'; import { castNet, flyArrow } from './netfall.js'; import { makeKneel } from './kneel.js';
import { makeSpent } from './spent.js'; // (2.127.1)
import { paceOf, legSpeed } from './pace.js'; // (2.126.1)
import { upgradeHero, lookReady, heroLook, troopLook, loadRigged, loadWeapon, WEAPON_MODELS, instantiate, RIGGED, SIG_MOVE, SIG_BEAT, windMove, fxMove, hideWhileLoading, preload } from './rigged.js';
// (1.23) each bossing form's colour, for the ring of its time round your feet (as the skill bar's --form-c)
const FORM_CLOCK_COLOR = { berserker: 0xff4a3a, bulwark: 0xffe08a, sharpshooter: 0xffc23a, windrunner: 0x9affd8, assassin: 0xd080ff, shadowdancer: 0xff3a4a, pyromancer: 0xffa030, frostbinder: 0xbfeeff, samurai: 0xe8eeff, grovekeeper: 0x9ad870, whalesinger: 0x6ad8f0, soulstitcher: 0xe05a7a, dawnwing: 0xffd070, leymage: 0xa890ff, corsair: 0x5ad8b0 };
/** (2.27) How far the camera gives, in metres, the way a heavy blow of yours went, back within a quarter of a second. 0: not at all. For Ko Ko to judge. */
const CAM_KICK = 0.22;
/** How long the picture holds on your blows, as a share of what they ask for (hitPause: 2 to 5 pictures). 0: never. */
const HIT_HOLD = 1;
/** How far your body goes on through a heavy blow that landed (rigged.js landed). 0: not at all. */
const BLOW_DRIVE = 1;
/** How bright what you kill flashes as it is thrown (2.14.0), a share of what it was given then. 1: as released, solid white for about 0.3 s, which hides much of how it falls. For Ko Ko to judge. */
const SLAIN_FLASH = 1;
// (2.54.0) what a slain enemy burns away in: whoever felled it
const slainCol = (hex, k = 1.05) => { const c = new THREE.Color(hex); return { hex, rgb: [c.r * k, c.g * k, c.b * k] }; };
const SLAIN_COL = Object.fromEntries(Object.entries({ berserker: 0xff5a38, bulwark: 0xffcf6a, samurai: 0xb4ccff, sharpshooter: 0xffb84a, windrunner: 0x86ffd8, grovekeeper: 0x9cf070, assassin: 0xc07aff, shadowdancer: 0xb070ff, corsair: 0x5ae0c0, pyromancer: 0xff8a30, frostbinder: 0x9adcff, whalesinger: 0x6ad8f0, soulstitcher: 0xff8aa4, dawnwing: 0xffd070, leymage: 0xa890ff }).map(([k, h]) => [k, slainCol(h)]));
const WHITE_C = new THREE.Color(0xffffff);
import { propInstances, PROPS, loadProp } from './props.js';
import { glimmerStand } from './glimmerprops.js'; // (2.112.1)
import { loadProps, SNOW, LITE } from './buildings.js'; // (1.67) the barrel, for the Corsair's casks
import { buildChampion, buildCrown } from './champion.js'; // (1.9.35; 1.9.36 the Royal Mantle)
import { buildBeacon, animBeacon, buildWayDown, buildWayUp, buildCrack } from './gates.js'; // (1.0)
import { buildWays } from './ways.js'; // (2.77.4)
import { instanceBuilding, placeBuilding, measureBuilding, TOWN_SET, KEEP_HOMES, KEEP_HALLS, CITY_SET } from './buildings.js'; // (0.99.3); (1.85) measureBuilding: tooling
import * as SkeletonUtilsR from 'three/examples/jsm/utils/SkeletonUtils.js'; // (1.8) Dimension Step's afterimages
import { ANSWERS, EMOTE_BY_ID, STICKER_TIME } from '../sim/emotes.js'; // (1.9)
import { COMPANION_BY_ID, companionOf, bondOf, BOND_MAX } from '../sim/companions.js'; // (1.9.8); (1.18) bonds
import { STANCES as KIN_STANCES } from '../sim/kin.js'; // (1.84) the Wishkin's stance, shown on it
import { buildPet } from './pets.js';
import { stickerCanvas } from '../ui/stickers.js';
import { isChibi, chibiLook, chibiPicture, CHIBI_SIZE } from '../ui/chibi/index.js'; // (23 Dec) the moving ones
import { landBlow, landLine } from './hitfx.js';
import { bossBlow, bossGather, STUFF } from './bossfx.js'; // (2.39.0) the bosses' dances
import { SOFT } from './vfx.js'; // (2.38.0)
import { buildDungeon } from './dungeonfx.js'; // (2.107.0)
import { RKeyView } from './rkeyfx.js';
import { caskBoom } from './powderfx.js'; // (2.83.0)
import { ChainView } from './redfx.js'; // (2.81.0) the Berserker's chains
import { OrbitFx, slamFx } from './shieldfx.js'; // (2.80.0) the Bulwark's circling shield
import { menderBells, menderFx } from './menderfx.js';
import { warmFifth } from './fifthpaint.js';
import { MenderPathView, menderPathEv, PATH_CAST } from './menderpathfx.js';
import { RKEY } from '../sim/rkeys.js';
import { PingLights } from './pingfx.js'; // (2.66.0)
import { lootGlow, lootStep } from './lootfx.js'; // (2.87.0) what is round a drop
import { Vfx, F as VF, skillIce, UP as VUP, windMat, wellMat, softBeam } from './vfx.js'; // (1.14) real skill effects
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'; // (2.45.0)
import { syncSentinels } from './sentinels.js'; // (2.93.0)
import { growPlant } from './groveplants.js';
import { syncHands } from './handfx.js'; // (2.92.0)
import { PhoenixBody, phoenixAct, syncFlock } from './phoenix.js'; // (1.16) the Phoenix form, a bird of fire
import { skillFx, skillEvent, shotFx, formAura } from './skillfx.js';
import { createTroveFx } from './trovefx.js'; // (1.74)
import { SIGIL_COL } from './sigfx.js'; // (2.11.0)
const SIGIL_FX = { [SIGIL_COL.fire]: { f: VF.FLAME, s: 1, up: 2.4 }, [SIGIL_COL.ice]: { f: VF.SHARD, s: 0.55, up: 1.6 }, [SIGIL_COL.ley]: { f: VF.STAR, s: 0.5, up: 1.8 }, [SIGIL_COL.arcane]: { f: VF.STAR, s: 0.5, up: 1.8 } }; // (2.77.2) what each element's edges throw off
import { installTerrain, shapeTerrain, heightAt, heightAround, groundGeometry, setHills, hillsOn, heightTex, T_HALF, T_SIZE, anchorLift } from './terrain.js'; // (1.8) hills, drawn only
installTerrain();
// (1.53) The game's own effect shaders (a warning on the ground, an arc, a shockwave, a trail) are compiled once a
// session. three frees a custom shader when the last material using it is disposed, and compiles it again for the
// next: every effect ended, so its next use compiled anew, mid-fight (measured: tools/perf/enter.py). The first
// material of each kind to be disposed is now simply kept (never drawn again; a few bytes), and with it its shader.
{
  const keptShaders = new Set();
  THREE.ShaderMaterial.awKept = keptShaders; // (for tools/perf)
  THREE.ShaderMaterial.prototype.dispose = function () {
    const key = this.vertexShader + '\u0000' + this.fragmentShader + '\u0000' + (this.defines ? JSON.stringify(this.defines) : '');
    if (!keptShaders.has(key)) { keptShaders.add(key); return; }
    THREE.Material.prototype.dispose.call(this);
  };
}
import { townStyle, PLAZAS, pickTownBuildings, plazaTexture, lantern, fountain, bunting, flowerBeds, townProps, festLights } from './towns.js';
import { festivalOn, festivalAt } from '../sim/festival.js'; // (1.9.4) // (1.8) each town its own look
import { SlashTrail } from './slash.js';
import { PAIRS, PAIR_SPECS } from '../sim/pairs.js'; // (2.15.2) skill pairs: their marks' colours

const R = CONFIG.ARENA_RADIUS;
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const SET_COLOR = 0x6fe08a; // set pieces (0.29)
/** What an enemy's attack is made of (0.44): its trail, its pool, its burst. */
const FX_COLOR = { fever: 0x9cff4a, spore: 0xc07aff, ember: 0xff7a2a, frost: 0x9fe6ff, storm: 0xbfd8ff, star: 0x7ff5e1, gold: 0xffd27a, tears: 0x8fd0ff, iron: 0xc9c4b0, glass: 0xffe0a0, rot: 0x7a8a3a, oath: 0xa98bff, sand: 0xe0c070, ash: 0x8a6a5a, hush: 0x2a2440, ink: 0x3ad8c8, thread: 0xe8d8ff };

const COLORS = {
  parry: 0x9fe8ff,
  parryable: 0xffe2a0, // attacks you can parry are drawn in pale gold
  cue: 0xffffff, // ... and turn white at the moment to press parry
  danger: 0xff3b4a, // attacks you must avoid are red
  doom: 0xa64bff, // Doom: a share of your health that nothing reduces (0.28)
  dominion: 0xff6a00, // (0.64) the Granted's Dominions: deep amber, drawn heavier, white at the moment to press
  friendly: 0x7fd8ff,
  ember: 0xff8a3a,
  immortal: 0xffd24a, // matches the Immortal rarity colour (radiant gold since 0.43)
};

// Colours for each kind of exploration map (see sim/maps.js).
const MAP_THEMES = {
  town: { deep: 0.6, ground: '#33483a', hue: 130, sky: 0x0e1620, tree: 0x2a5a3e, trunk: 0x3b2c22, rock: 0x5a5d68, edge: 0x1c2420 },
  forest: { deep: 0.62, ground: '#2c4a34', hue: 125, sky: 0x0c1814, tree: 0x1f5133, trunk: 0x3b2c22, rock: 0x4a4d5a, edge: 0x16201a },
  swamp: { ground: '#223c3e', hue: 178, sky: 0x08141a, tree: 0x2a5560, trunk: 0x24262c, rock: 0x3a4a4c, edge: 0x101c1e },
  ash: { ground: '#4a3c36', hue: 16, sky: 0x1a100e, tree: 0x6a4230, trunk: 0x2a1c18, rock: 0x6a5850, edge: 0x1c1412 },
  keep: { ground: '#32323e', hue: 238, sky: 0x0a0a12, tree: 0x34344a, trunk: 0x1c1c26, rock: 0x585b6a, edge: 0x12121a },
  // crown: the shape on top of each "tree". glow: rocks or crowns that give off light.
  frost: { ground: '#6f8799', hue: 205, light: 42, sky: 0x1a2a3a, tree: 0xdcecf5, trunk: 0x4a4038, rock: 0x9ad4f0, edge: 0x3a5060, rockGlow: 0x2a6a9a, glossGlow: 0x1a3a5a },
  desert: { deep: 0.85, ground: '#b08a52', hue: 36, light: 48, sky: 0x2a1c14, tree: 0x5a8a4a, trunk: 0x4a7a40, rock: 0xb07a4a, edge: 0x5a4028, crown: 'cactus' },
  fungal: { ground: '#2a2238', hue: 280, sky: 0x0c0814, tree: 0xb44a9a, trunk: 0xd8cfc0, rock: 0x4a3a5a, edge: 0x140c1c, crown: 'cap', crownGlow: 0x5a1a4a },
  storm: { ground: '#3a4250', hue: 215, sky: 0x10141e, tree: 0x4a5a6a, trunk: 0x2a2e38, rock: 0x6a7484, edge: 0x1a1e28, crown: 'spike' },
  volcano: { ground: '#241a1a', hue: 8, sky: 0x180806, tree: 0x1a1414, trunk: 0x100c0c, rock: 0x2a1a18, edge: 0x100808, crown: 'spike', rockGlow: 0xc23a0c },
  astral: { ground: '#1c1a3a', hue: 250, sky: 0x06061a, tree: 0x8fe8ff, trunk: 0x2a2a5a, rock: 0x3a3a7a, edge: 0x0c0c24, crown: 'crystal', crownGlow: 0x2a8aa8, rockGlow: 0x2a2a8a, glossGlow: 0x1a5a8a },
  // Asterfell (0.39): sandstone, and spires of gold star-glass where trees would be.
  glass: { ground: '#988266', hue: 36, light: 44, sky: 0x2a1a0c, tree: 0xffe2a0, trunk: 0xc8a060, rock: 0xd8b070, edge: 0x6a4a28, crown: 'crystal', crownGlow: 0xc89030, rockGlow: 0x8a6020, glossGlow: 0x8a5a14 },
  // The Deep (0.54): each Primordial's domain
  deepash: { ground: '#1e1612', hue: 14, sky: 0x0a0504, tree: 0x2a1a14, trunk: 0x140c0a, rock: 0x3a2620, edge: 0x0a0606, crown: 'spike', rockGlow: 0xff5a1a, glossGlow: 0x6a1a08 },
  drowned: { ground: '#14262a', hue: 188, sky: 0x040c10, tree: 0x1a3a40, trunk: 0x0c1a1c, rock: 0x2a4a50, edge: 0x060e10, rockGlow: 0x1a6a6a, glossGlow: 0x0a3a3a },
  rootdeep: { ground: '#1e1a10', hue: 70, sky: 0x080804, tree: 0x3a4a1a, trunk: 0x2a1e12, rock: 0x3a3420, edge: 0x0a0806, crown: 'cap', crownGlow: 0x6aa04a },
  choir: { ground: '#2a3038', hue: 205, light: 40, sky: 0x0c1018, tree: 0xd8eaff, trunk: 0x8aa0b8, rock: 0xa8c0d8, edge: 0x141a22, crown: 'crystal', crownGlow: 0x6a9ac8, glossGlow: 0x3a5a7a },
  quiet: { ground: '#18161e', hue: 260, sky: 0x020204, tree: 0x2a2830, trunk: 0x14121a, rock: 0x2a2832, edge: 0x040406, crown: 'spike', glossGlow: 0x14102a },
  // Caelum (0.64): white stone and gold above the clouds; 'rocks' are cloud banks, 'trees' gold spires
  // (1.10) the Pale Keep: white stone at dusk, threads of violet and gold
  seam: { ground: '#a8a094', hue: 38, light: 46, sky: 0x2e2218, tree: 0xe8dcc4, trunk: 0xd8ccb4, rock: 0xd8d0c0, edge: 0x3a3028, crown: 'crystal', crownGlow: 0xffb04a, glossGlow: 0x8a5a20 }, // (1.11) the Seam
  pale: { ground: '#b8b0b4', hue: 280, light: 50, sky: 0x2a2238, tree: 0xf0e8f4, trunk: 0xe0d8e4, rock: 0xf2eef0, edge: 0x4a4258, crown: 'crystal', crownGlow: 0xb08aff, glossGlow: 0x6a4aa0 },
  caelum: { ground: '#bdb6a6', hue: 42, light: 58, sky: 0x8a96aa, tree: 0xffe8b0, trunk: 0xe8dcc0, rock: 0xf4f0ea, edge: 0x9aa4b8, crown: 'crystal', crownGlow: 0xc8a050, glossGlow: 0x8a7040 },
  // (1.22) Lacuna, each map its own (biomes.js LACUNA_LOOK)
  dawnglade: { deep: 0.7, ground: '#5e7a3a', hue: 70, sky: 0x2a1e2a, tree: 0xe8d870, trunk: 0xe8e4dc, rock: 0xc8c0d0, edge: 0x2a2a20, glossGlow: 0x6a4a5a },
  farmland: { deep: 0.82, ground: '#7a8a3a', hue: 60, light: 46, sky: 0x2a3a4a, tree: 0x5a8a3a, trunk: 0x4a3626, rock: 0x9a9488, edge: 0x2a3018 },
  moor: { deep: 0.72, ground: '#5a5a3a', hue: 40, sky: 0x2a2c34, tree: 0x3a4a2e, trunk: 0x3a3028, rock: 0x8a8478, edge: 0x24241c },
  autumn: { deep: 0.75, ground: '#66683f', hue: 66, sky: 0x1a2436, tree: 0xd0a03a, trunk: 0x4a3a2a, rock: 0x7c8086, edge: 0x161c22, rockGlow: 0x2a6a9a }, // (2.87.1) Ko Ko: "the red color of the north watchtower map feels really bad": it was red leaves on red ground under a red sun
  bluehour: { ground: '#22304a', hue: 215, sky: 0x08101e, tree: 0xa8c8f0, trunk: 0xd8e4f0, rock: 0x8aa8d8, edge: 0x0a1020, crown: 'crystal', crownGlow: 0x2a6aa8, glossGlow: 0x2a5a9a },
  regrowth: { ground: '#4a4640', hue: 25, sky: 0x1a1412, tree: 0x1a1614, trunk: 0x141010, rock: 0x6a625a, edge: 0x141210 },
  wintercamp: { ground: '#5a6270', hue: 215, light: 44, sky: 0x0c101a, tree: 0x1e3a30, trunk: 0x2a241e, rock: 0x7a7a80, edge: 0x10141c },
  aurora: { ground: '#1a2428', hue: 170, sky: 0x041010, tree: 0x2a3a3a, trunk: 0x1a2424, rock: 0x3a4a4c, edge: 0x060c0c, crown: 'crystal', crownGlow: 0x2ac8a0, rockGlow: 0x1a8a6a, glossGlow: 0x1a6a5a },
  velvet: { ground: '#3a2238', hue: 300, sky: 0x140810, tree: 0x4a2a48, trunk: 0x2a1428, rock: 0x5a3456, edge: 0x0e060c, crown: 'crystal', crownGlow: 0xc8a050, glossGlow: 0x6a4a1a },
  sunkenlib: { ground: '#2a5a50', hue: 170, sky: 0x062020, tree: 0x2a6a5a, trunk: 0x1a3a34, rock: 0x4a7a70, edge: 0x061a18, rockGlow: 0x1a8a7a, glossGlow: 0x0a4a4a },
  sepia: { ground: '#c8bca4', hue: 40, light: 56, sky: 0x8a7a64, tree: 0xf0e6d0, trunk: 0xddd2bc, rock: 0xe8dcc4, edge: 0x6a5a48, crown: 'crystal', crownGlow: 0xc8a050, glossGlow: 0x8a6a2a },
  loosen: { ground: '#6a5446', hue: 18, sky: 0x2a120a, tree: 0x3a2a22, trunk: 0x2a1c14, rock: 0x8a6a52, edge: 0x1a0c08, crown: 'spike', rockGlow: 0xc83a1a, glossGlow: 0x6a1a0a },
  radiance: { ground: '#4a4232', hue: 45, sky: 0x06060c, tree: 0xfff0c8, trunk: 0xe8d8a8, rock: 0xc8b48a, edge: 0x08080c, crown: 'crystal', crownGlow: 0xffd870, glossGlow: 0x8a6a20 },
  // The Shattered Wilds (0.41): pieces of four lands, with violet light in the seams between them.
  shattered: { ground: '#3a3a30', hue: 270, sky: 0x120c1c, tree: 0x3a5a2a, trunk: 0x3a2c22, rock: 0x5a5466, edge: 0x140c1c, glossGlow: 0x3a1a6a },
};
Object.assign(MAP_THEMES, FAR_THEMES); // (level 200) the Far Lands (farlook.js)
/** Split scattered spots ([x, z, ...]) into square sectors of `size` metres. */
function bySector(spots, size) {
  const m = new Map();
  for (const sp of spots) {
    const k = Math.floor(sp[0] / size) * 4096 + Math.floor(sp[1] / size);
    if (!m.has(k)) m.set(k, []);
    m.get(k).push(sp);
  }
  return [...m.values()];
}
function makeSeeded(seed) {
  let s = seed % 2147483647 || 1;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

/** (0.83) How often each of the keep's heroes strikes (their basic swing is timed to it). */
const dCosR = Math.cos, dSinR = Math.sin; // (0.85) (rendering only: Math is fine outside the sim)
/** (0.84) Which clip each of the Tide's own plays when it strikes. */
const TIDE_KIND = { veilbearer: 'cast', mourner: 'cast', gatebreaker: 'chop', echo: 'fire', tidecaller: 'slash', rotmother: 'chop' };
const TROOP_AS = { warrior: 1, archer: 1 / 0.9, mage: 1 / 1.3, rogue: 1 / 0.55 };


/** (1.12.10) Each weapon glow's kind of aura (see Renderer.makeGlowFx). */
const GLOW_STYLE = {
  ember: 'fire', tearlight: 'fire', hearth: 'fire', dawn: 'fire', primordial: 'fire', wishkeep: 'fire',
  spore: 'spore', gloomcap: 'spore',
  void: 'void', evermore: 'void',
  rift: 'frost', thrice: 'frost', frostlight: 'frost', echoed: 'frost', edricblue: 'frost',
  gold: 'glitter', star: 'glitter', eternal: 'glitter', afterlight: 'glitter', crownlight: 'glitter',
};

/**
 * (1.14) An enemy's warning on the ground: a bright rim, faint running bands inside, and a sweep that fills toward
 * the rim (or along the line) as the blow comes; white-hot while it can be parried (the cue). shape 0: round or a
 * cone (the unit disc or sector it is drawn on), 1: a line (the unit rectangle, 0..1 along x).
 */
/**
 * (1.59) A straight-bodied creature made bendable. From the prop (its geometry lies along its longest axis): every
 * vertex is remembered as how far it is behind the nose and where it sits across the body; `wyrmBend` then lays the
 * body along a path each frame. The nose is the end with more of the model's detail (a head has more in it than a tail).
 */
/** (1.62) The winged looks (sim/wyrms.js ids): `turn` if its nose was read as its tail, `roll` if it lies on its back. */
const WING_LOOKS = { nightplume: {}, dawnsail: {}, jadeplume: {}, trine: { roll: true }, starveil: {}, evenstar: { len: 2.3 } };
/**
 * (2.81.0) The Sharpshooter's own dragon. Ko Ko, 28 December 2026: "dragon looks like a worm", and of the drawing this model was made from, "yes! d looks good. it may be a challenge to make it work in game though". A serpent can be laid
 * along its path like a rope; a beast with a chest, legs and shoulders cannot. `stiff`: from here to here along it nothing bends (shares of its length); the neck and the tail follow the path from there. It leans into its turns, and glides
 * between runs of wing-beats. axes: its length, its up, its side, and which end is its head.
 */
const TAU_ = Math.PI * 2;
const STAR_BODY = { len: 2.55, axes: [0, 1, 2], hinge: 0.052, stiff: [0.13, 0.52], rest: -0.1, sweep: 0.5, rate: 4.4, lean: 1.5, seat: 0.265, saddle: 0.075, legs: { from: 0.15, to: 0.24 } };
function wyrmBody(P, length = 2.3, wing = null) {
  const src = P.geometry, pos = src.attributes.position, nor = src.attributes.normal;
  if (!pos || !nor) return null;
  src.computeBoundingBox();
  const b = src.boundingBox, size = [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z];
  const get = (attr, i, k) => (k === 0 ? attr.getX(i) : k === 1 ? attr.getY(i) : attr.getZ(i));
  let L = size.indexOf(Math.max(...size)), wUp = -1, wSide = -1;
  if (wing && wing.axes) [L, wUp, wSide] = wing.axes; // (2.81.0) known, not read from its shape
  else if (wing) {
    // (1.62) a winged wyrm lies flat with its wings spread: up is its thinnest way, and of the other two the one it is
    // the same on both sides of (left wing, right wing) is across it; the other is its length, whichever is longer
    wUp = size.indexOf(Math.min(...size));
    const [a1, a2] = [0, 1, 2].filter((q) => q !== wUp);
    const lop = (ax) => { const h = new Float32Array(24); for (let i = 0; i < pos.count; i++) h[Math.min(23, (((get(pos, i, ax) - b.min.getComponent(ax)) / (size[ax] || 1)) * 24) | 0)]++; let d = 0; for (let k = 0; k < 12; k++) d += Math.abs(h[k] - h[23 - k]); return d / pos.count; };
    wSide = lop(a1) < lop(a2) ? a1 : a2; L = wSide === a1 ? a2 : a1;
  }
  const A = (L + 1) % 3;
  const lo = b.min.getComponent(L), span = size[L] || 1;
  let front = 0, back = 0;
  for (let i = 0; i < pos.count; i++) { const t = (get(pos, i, L) - lo) / span; if (t < 0.18) front++; else if (t > 0.82) back++; }
  let noseAtLo = front >= back;
  const k = length / span;
  // across the body: 'up' is the model's own up (y) when the body lies along x or z
  const upAxis = wing ? wUp : L === 1 ? A : 1, sideAxis = wing ? wSide : [0, 1, 2].find((q) => q !== L && q !== upAxis);
  if (wing) {
    // which end is its head: these are made standing, head up (the high end of their length). Two things that do not
    // tell: where the wings sit (swept back, they reach past the middle), and which end is thicker (a tufted tail is
    // thicker than a neck). Both were tried on all six and each got two or three wrong (1.62); `turn` is for one that
    // was made the other way up.
    noseAtLo = false;
    if (wing.turn) noseAtLo = !noseAtLo;
  }
  const cUp = (b.min.getComponent(upAxis) + b.max.getComponent(upAxis)) / 2, cSide = (b.min.getComponent(sideAxis) + b.max.getComponent(sideAxis)) / 2;
  const n = pos.count, along = new Float32Array(n), up = new Float32Array(n), side = new Float32Array(n), nrm = new Float32Array(n * 3);
  // along: 0 at the nose, growing toward the tail. The body's own frame (forward, up, side) must turn the same way as
  // the one it is laid on (wyrmBend), or it comes out mirrored and inside out: so its side is flipped when it does not.
  const levi = (L - upAxis) * (upAxis - sideAxis) * (sideAxis - L) / 2; // +1 or -1: the turn of (long, up, side)
  const roll = wing && wing.roll ? -1 : 1; // (1.62) a model lying on its back: turned over about its length
  const sgn = (noseAtLo ? 1 : -1) * (levi > 0 ? -1 : 1) * roll;
  for (let i = 0; i < n; i++) {
    along[i] = (noseAtLo ? get(pos, i, L) - lo : b.max.getComponent(L) - get(pos, i, L)) * k;
    up[i] = (get(pos, i, upAxis) - cUp) * k * roll;
    side[i] = (get(pos, i, sideAxis) - cSide) * k * sgn;
    nrm[i * 3] = get(nor, i, L) * (noseAtLo ? -1 : 1); // along the body, toward the nose (the body's forward)
    nrm[i * 3 + 1] = get(nor, i, upAxis) * roll;
    nrm[i * 3 + 2] = get(nor, i, sideAxis) * sgn;
  }
  // (1.62) the wings: everything out past the body's own width hangs on a hinge down each side. How far out each
  // point is (its lever), how much it is wing (0 by the body, 1 well out), and where along the body the wings join.
  let W2 = null;
  if (wing) {
    const tail = [];
    for (let i = 0; i < n; i++) if (along[i] > length * 0.62) tail.push(Math.abs(side[i]));
    tail.sort((p, q) => p - q);
    const hinge = wing.hinge ? wing.hinge * length : Math.max(length * 0.04, Math.min(length * 0.085, (tail[(tail.length * 0.85) | 0] || 0) * 1.3));
    const lever = new Float32Array(n), amt = new Float32Array(n), out = new Float32Array(n);
    let reach = 0;
    for (let i = 0; i < n; i++) { lever[i] = Math.max(0, Math.abs(side[i]) - hinge); if (lever[i] > reach) reach = lever[i]; }
    // where along the body the wings are: the longest unbroken stretch that has points well out to the side. (A tail
    // that curls out sideways is not a wing: one model's does, and its tuft beat with the wings until this.)
    const BINS = 24, far = new Float32Array(BINS);
    for (let i = 0; i < n; i++) if (lever[i] > reach * 0.3) far[Math.min(BINS - 1, ((along[i] / length) * BINS) | 0)]++;
    let b0 = 0, b1 = BINS - 1, best = 0;
    for (let i = 0; i < BINS; i++) { if (!far[i]) continue; let j = i, sum = 0; while (j < BINS && far[j]) sum += far[j++]; if (sum > best) { best = sum; b0 = i; b1 = j - 1; } i = j; }
    const a0 = ((b0 - 0.5) / BINS) * length, a1 = ((b1 + 1.5) / BINS) * length;
    let sh = 0, shN = 0;
    for (let i = 0; i < n; i++) {
      const q = along[i] < a0 || along[i] > a1 ? 0 : Math.max(0, Math.min(1, lever[i] / (hinge * 1.5)));
      amt[i] = q * q * (3 - 2 * q); out[i] = reach > 0 ? lever[i] / reach : 0;
      if (q > 0 && lever[i] > reach * 0.3) { sh += along[i]; shN++; }
    }
    W2 = { hinge, lever, amt, out, shoulder: shN ? sh / shN : length * 0.3, reach };
  }
  let leg = null; // (2.105.0) how much of each point is leg (what hangs well under the trunk), and which leg it is of
  if (wing && wing.legs) { leg = new Float32Array(n); for (let i = 0; i < n; i++) { const q = along[i] / length; if (q < 0.13 || q > 0.5 || (W2 && W2.amt[i] > 0.4)) continue; const w = Math.max(0, Math.min(1, (-up[i] - wing.legs.from) / (wing.legs.to - wing.legs.from))); leg[i] = (w * w * (3 - 2 * w)) * (q < 0.3 ? 1 : 2) + (w > 0 && side[i] < 0 ? 4 : 0); } }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
  if (src.attributes.uv) geo.setAttribute('uv', src.attributes.uv);
  if (src.index) geo.setIndex(src.index);
  const mesh = new THREE.Mesh(geo, P.material);
  mesh.frustumCulled = false; mesh.castShadow = true;
  const K = 40;
  return { mesh, geo, n, leg, at: new Float32Array(9), along, up, side, nrm, len: length, look: wing && wing.stiff ? wing : null, lean: 0, K, c: new Float32Array(K * 3), t: new Float32Array(K * 3), s: new Float32Array(K * 3), u: new Float32Array(K * 3), wings: W2, axes: [L, upAxis, sideAxis, noseAtLo ? 1 : 0] };
}
/** (2.81.0) The beat of a dragon's wings: `b` where in the stroke they are, `a` how much of one it is (it beats a few times, then glides). */
function starBeat(time, fast) { if (fast === 2) { const g = 0.5 + 0.5 * Math.sin(time * 1.1); return { b: time * 5.4, a: 0.4 + 0.6 * Math.min(1, g * 1.6) }; } /* (2.105.0) with somebody on its back: great slow strokes, and a glide between them */ if (fast) return { b: time * 9.5, a: 0.85 }; const g = 0.5 + 0.5 * Math.sin(time * 0.75); return { b: time * STAR_BODY.rate, a: 0.22 + 0.78 * Math.min(1, g * 1.5) }; }
/** (1.59) Lay a wyrm's body along `trail` (points from the head back, metres apart by distance), swimming. */
function wyrmBend(W, trail, time, fast) {
  const { K, len, c, t, s, u } = W;
  // K points down the body: where the path is at that distance behind the nose
  let seg = 1, acc = 0;
  for (let i = 0; i < K; i++) {
    const d = (i / (K - 1)) * len;
    while (seg < trail.length - 1) { const a = trail[seg - 1], b = trail[seg], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); if (acc + l >= d) break; acc += l; seg++; }
    const a = trail[Math.min(seg - 1, trail.length - 1)], b = trail[Math.min(seg, trail.length - 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1e-6, q = Math.max(0, Math.min(1.5, (d - acc) / l));
    c[i * 3] = a[0] + (b[0] - a[0]) * q; c[i * 3 + 1] = a[1] + (b[1] - a[1]) * q; c[i * 3 + 2] = a[2] + (b[2] - a[2]) * q;
  }
  const Bd = W.look; let ln = 0, lk = 1;
  if (Bd) {
    // (2.81.0) the trunk is one piece: it lies along the line from its hips to its neck, and the neck and tail go on from its two ends, turning toward the path bit by bit
    const i0 = Math.round(Bd.stiff[0] * (K - 1)), i1 = Math.round(Bd.stiff[1] * (K - 1)), st = len / (K - 1), P0 = (i, o) => c[i * 3 + o];
    let dx = P0(i0, 0) - P0(i1, 0), dy = P0(i0, 1) - P0(i1, 1), dz = P0(i0, 2) - P0(i1, 2); const dl = Math.hypot(dx, dy, dz) || 1; dx /= dl; dy /= dl; dz /= dl;
    // (2.105.0) Ko Ko, 30 December 2026: "the sharpshooter dragon does not look convincing, only its wings are moving". The whole of it flies now: the trunk is lifted by each downstroke and tips with it; the neck stands in a curve, keeps
    // the head still while the body heaves under it, and looks about and into its turns; the tail answers every stroke a moment later, down its length and from side to side; the legs hang back and paddle.
    const Bt = starBeat(time, fast), hv = Math.cos(Bt.b) * Bt.a, big = fast === 2 ? 0.75 : fast ? 0.5 : 1;
    dy += 0.13 * Math.sin(Bt.b - 0.5) * Bt.a * big; { const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l; }
    const m = (i0 + i1) >> 1, mx = (P0(i0, 0) + P0(i1, 0)) / 2, my = (P0(i0, 1) + P0(i1, 1)) / 2 + 0.1 * hv * big, mz = (P0(i0, 2) + P0(i1, 2)) / 2, tan = [];
    for (let i = 0; i < K; i++) { const a = Math.max(0, i - 1), b = Math.min(K - 1, i + 1), x = P0(a, 0) - P0(b, 0), y = P0(a, 1) - P0(b, 1), z = P0(a, 2) - P0(b, 2), l = Math.hypot(x, y, z) || 1; tan.push([x / l, y / l, z / l]); }
    { const a = tan[0], b = tan[i1], turn = Math.atan2(b[0] * a[2] - b[2] * a[0], b[0] * a[0] + b[2] * a[2]); W.lean += (Math.max(-0.85, Math.min(0.85, turn * Bd.lean * 0.5)) - W.lean) * 0.12; ln = Math.sin(W.lean); lk = Math.cos(W.lean); }
    for (let i = i0; i <= i1; i++) { const d = (m - i) * st; c[i * 3] = mx + dx * d; c[i * 3 + 1] = my + dy * d; c[i * 3 + 2] = mz + dz * d; }
    const on = (i, sg, w) => { const T0 = tan[i], j = i + sg; let x = dx + (T0[0] - dx) * w, y = dy + (T0[1] - dy) * w, z = dz + (T0[2] - dz) * w;
      if (sg > 0) { const q = (i0 - i) / i0, f = (0.24 * Math.sin(time * 0.83) + 0.13 * Math.sin(time * 2.1 + 1)) * q * big + W.lean * 0.45 * q; y += 0.62 * Math.cos(q * 2.75) * (0.4 + 0.6 * Math.min(1, q * 3)) - 0.34 * hv * big; x += -dz * f; z += dx * f; }
      else { const q = (i - i1) / (K - 1 - i1), f = (0.75 * Math.sin(time * (fast ? 3.4 : 2.1) - q * 4.2) * q + 0.2 * Math.sin(time * 1.1 - q * 2) * q) * (0.6 + 0.4 * big); y += 0.42 * q * Math.cos(Bt.b - 1.1 - q * 3) * Bt.a + 0.12 * (1 - q); x += -dz * f; z += dx * f; }
      const l = Math.hypot(x, y, z) || 1; c[i * 3 + 1] = c[j * 3 + 1] + sg * (y / l) * st; c[i * 3 + 2] = c[j * 3 + 2] + sg * (z / l) * st; c[i * 3] = c[j * 3] + sg * (x / l) * st; };
    for (let i = i0 - 1; i >= 0; i--) on(i, 1, 0.65 * (i0 - i) / i0);
    for (let i = i1 + 1; i < K; i++) on(i, -1, 0.9 * (i - i1) / (K - 1 - i1));
  }
  for (let i = 0; i < K; i++) {
    // forward (toward the nose), then the body's own side and up; a wave runs down it, wider toward the tail
    const i0 = Math.max(0, i - 1), i1 = Math.min(K - 1, i + 1);
    let fx = c[i0 * 3] - c[i1 * 3], fy = c[i0 * 3 + 1] - c[i1 * 3 + 1], fz = c[i0 * 3 + 2] - c[i1 * 3 + 2];
    const fl = Math.hypot(fx, fy, fz) || 1; fx /= fl; fy /= fl; fz /= fl;
    let sx = -fz, sz = fx; const sl = Math.hypot(sx, sz) || 1; sx /= sl; sz /= sl; // side = up x forward, flat
    const ux = -fy * sz, uy = fx * sz - fz * sx, uz = fy * sx; // up = side x forward
    t[i * 3] = fx; t[i * 3 + 1] = fy; t[i * 3 + 2] = fz; s[i * 3] = sx; s[i * 3 + 1] = 0; s[i * 3 + 2] = sz;
    const ul = Math.hypot(ux, uy, uz) || 1; u[i * 3] = ux / ul; u[i * 3 + 1] = uy / ul; u[i * 3 + 2] = uz / ul;
    if (Bd) { // it leans into its turn, all of a piece, and only its tail sways
      const o = i * 3, ax = s[o], az = s[o + 2], bx = u[o], by = u[o + 1], bz = u[o + 2]; s[o] = ax * lk + bx * ln; s[o + 1] = by * ln; s[o + 2] = az * lk + bz * ln; u[o] = bx * lk - ax * ln; u[o + 1] = by * lk; u[o + 2] = bz * lk - az * ln;
      continue;
    }
    const k = i / (K - 1), wave = Math.sin(k * 7.5 - time * (fast ? 16 : 7)) * (0.02 + 0.11 * k) * (fast ? 0.4 : 1) * (W.wings ? 0.55 : 1), heave = Math.sin(k * 5 - time * 4.2 + 1) * 0.05 * k;
    c[i * 3] += sx * wave; c[i * 3 + 2] += sz * wave; c[i * 3 + 1] += heave + (W.wings ? Math.cos(time * (fast ? 13 : 5.2)) * 0.07 * (1 - k * 0.6) : 0); // (a winged one rides its own beat: up as the wings come down)
  }
  const P = W.geo.attributes.position.array, N = W.geo.attributes.normal.array, step = len / (K - 1);
  if (Bd) { const f = Bd.seat * (K - 1), j = f | 0, q = f - j, a = j * 3, b = a + 3, S = W.at; for (let o = 0; o < 3; o++) { const up = u[a + o] + (u[b + o] - u[a + o]) * q; S[o] = c[a + o] + (c[b + o] - c[a + o]) * q + up * Bd.saddle; S[3 + o] = t[a + o]; S[6 + o] = up; } } // (2.105.0) where somebody would sit: the place, the way it faces, and its up
  // (1.62) the wing-beat: each wing turns on its hinge (root), and bends again toward the tip a little later, so the
  // tip trails the root on every stroke. Slow while it circles, quick when it darts. A wing is carried whole by the
  // body where it joins (the shoulder), not bent along the path with it: a wing sheared round a tight turn folds.
  const G = W.wings, beat = time * (fast ? 13 : 5.2);
  let root = G ? 0.1 + 0.52 * Math.sin(beat) : 0, tip = G ? 0.6 * Math.sin(beat - 1.15) : 0, hsy = 0;
  if (Bd) { const B = starBeat(time, fast); root = Bd.rest + 0.14 * (1 - B.a) + Bd.sweep * B.a * Math.sin(B.b); tip = 0.42 * B.a * Math.sin(B.b - 1.05) - 0.05; }
  let hx = 0, hy = 0, hz = 0, hsx = 0, hsz = 0, hux = 0, huy = 0, huz = 0, htx = 0, hty = 0, htz = 0;
  if (G) {
    const f = Math.max(0, Math.min(K - 1.001, G.shoulder / step)), j = f | 0, q = f - j, a = j * 3, b = a + 3;
    hx = c[a] + (c[b] - c[a]) * q; hy = c[a + 1] + (c[b + 1] - c[a + 1]) * q; hz = c[a + 2] + (c[b + 2] - c[a + 2]) * q;
    hsx = s[a]; hsy = s[a + 1]; hsz = s[a + 2]; hux = u[a]; huy = u[a + 1]; huz = u[a + 2]; htx = t[a]; hty = t[a + 1]; htz = t[a + 2];
  }
  for (let i = 0; i < W.n; i++) {
    const f = Math.max(0, Math.min(K - 1.001, W.along[i] / step)), j = f | 0, q = f - j, a = j * 3, b = a + 3, o = i * 3;
    const cx = c[a] + (c[b] - c[a]) * q, cy = c[a + 1] + (c[b + 1] - c[a + 1]) * q, cz = c[a + 2] + (c[b + 2] - c[a + 2]) * q;
    const sx = s[a] + (s[b] - s[a]) * q, sy = s[a + 1] + (s[b + 1] - s[a + 1]) * q, sz = s[a + 2] + (s[b + 2] - s[a + 2]) * q; // (sy: 0 for a serpent, which never leans)
    const ux = u[a] + (u[b] - u[a]) * q, uy = u[a + 1] + (u[b + 1] - u[a + 1]) * q, uz = u[a + 2] + (u[b + 2] - u[a + 2]) * q;
    const tx = t[a] + (t[b] - t[a]) * q, ty = t[a + 1] + (t[b + 1] - t[a + 1]) * q, tz = t[a + 2] + (t[b + 2] - t[a + 2]) * q;
    let vs = W.side[i], vu = W.up[i], nu = W.nrm[o + 1], ns = W.nrm[o + 2], vf = 0;
    const nf = W.nrm[o];
    if (W.leg && W.leg[i] > 0) { const L = W.leg[i], left = L >= 4, g = left ? L - 4 : L, hind = i < 0 ? 0 : W.along[i] > len * 0.3, w = hind ? g / 2 : g, sw = Math.sin(time * (fast ? 5.4 : 3.3) + (left ? 1.5 : 0) + (hind ? 2.4 : 0)); vf = w * (-0.085 + 0.06 * sw); vu += w * (0.03 + 0.022 * Math.sin(time * 2.7 + (hind ? 1.7 : 0))); } // (its legs hang back, and paddle a little)
    if (G && G.amt[i] > 0) {
      const w = G.amt[i], sg = vs < 0 ? -1 : 1, phi = (root + G.out[i] * tip) * w, cs = Math.cos(phi), sn = Math.sin(phi), lev = G.lever[i];
      vs = sg * (G.hinge + lev * cs); vu += lev * sn;
      const n1 = nu * cs + sg * ns * sn, n2 = ns * cs - sg * nu * sn; nu = n1; ns = n2;
      // bent with the body by the hinge, carried whole by the shoulder further out
      const d = G.shoulder - W.along[i];
      const bx = cx + sx * vs + ux * vu, by = cy + uy * vu + sy * vs, bz = cz + sz * vs + uz * vu;
      const rx = hx + htx * d + hsx * vs + hux * vu, ry = hy + hty * d + huy * vu + hsy * vs, rz = hz + htz * d + hsz * vs + huz * vu;
      P[o] = bx + (rx - bx) * w; P[o + 1] = by + (ry - by) * w; P[o + 2] = bz + (rz - bz) * w;
    } else { P[o] = cx + sx * vs + ux * vu + tx * vf; P[o + 1] = cy + uy * vu + sy * vs + ty * vf; P[o + 2] = cz + sz * vs + uz * vu + tz * vf; }
    N[o] = tx * nf + ux * nu + sx * ns; N[o + 1] = ty * nf + uy * nu + sy * ns; N[o + 2] = tz * nf + uz * nu + sz * ns;
  }
  W.geo.attributes.position.needsUpdate = true; W.geo.attributes.normal.needsUpdate = true;
}

/** (2.45.0) A thrown crescent: a hot line along the front, light torn back from it in streaks. */
function crescentMat(col, seed) {
  return new THREE.ShaderMaterial({
            uniforms: { uCol: { value: new THREE.Color(col) }, uSeed: { value: seed }, awHeight: { value: heightTex } }, vertexShader: `${VUP}\nvarying vec2 vP; void main() { vP = vec2(position.x, position.z); vec4 w = modelMatrix * vec4(position, 1.0); w.y += awUp(modelMatrix[3].xz); gl_Position = projectionMatrix * viewMatrix * w; }`,
            fragmentShader: `uniform vec3 uCol; uniform float uSeed; varying vec2 vP;
              float h(float n) { return fract(sin(n * 127.1) * 43758.5); } float ns(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h(i), h(i + 1.0), f); }
              void main() {
                float r = length(vP), a = atan(vP.y, vP.x) / 1.2, t = abs(a); if (t > 1.0 || vP.x < -0.2) discard;
                float horn = pow(1.0 - t * t, 0.75), d = 1.0 - r, streak = 0.35 + 0.9 * ns(a * 11.0 + uSeed) * ns(a * 27.0 - uSeed), k = d / max(0.02, (0.22 + 0.55 * streak) * horn);
                float edge = smoothstep(-0.012, 0.012, d) * exp(-max(0.0, d) * 26.0 / (0.35 + horn)) * smoothstep(1.0, 0.82, t), body = d > 0.0 && k < 1.0 ? pow(1.0 - k, 1.6) * horn : 0.0, halo = d <= 0.0 ? exp(d * 22.0) * horn * 0.5 : 0.0;
                vec3 c = vec3(1.0, 0.93, 0.86) * edge * 1.7 + uCol * (body * 0.85 + halo * 0.8);
                gl_FragColor = vec4(c, clamp(body * 0.75 + edge, 0.0, 1.0));
              }`, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
}

function teleMaterial(shape, inner) {
  return new THREE.ShaderMaterial({
    uniforms: { uCol: { value: new THREE.Color(0xff3030) }, uK: { value: 0 }, uT: { value: 0 }, uOp: { value: 0.24 }, uCue: { value: 0 }, uKill: { value: 0 }, uSize: { value: 3 }, uLen: { value: 3 }, uShape: { value: shape }, uInner: { value: inner }, uAng: { value: 0 }, awHeight: { value: heightTex } },
    // (1.16.11) lifted onto the hills like everything else (it was drawn at sea level, so on high ground the land hid it)
    vertexShader: `uniform sampler2D awHeight; varying vec2 vL;
      void main() {
        vL = position.xz;
        vec4 w = modelMatrix * vec4(position, 1.0);
        w.y += texture2D(awHeight, (w.xz + ${T_HALF.toFixed(1)}) / ${T_SIZE.toFixed(1)}).r;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `uniform vec3 uCol; uniform float uKill; uniform float uK; uniform float uT; uniform float uOp; uniform float uCue; uniform float uSize; uniform float uLen; uniform float uShape; uniform float uInner; uniform float uAng;
      varying vec2 vL;
      float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }
      void main() {
        // (2.50.0) a warning is an edge, a glow inside it and something moving: it was an evenly filled plate, and at the moment of the blow a white one that
        // hid the boss, the hero and the ground. In metres (m: how far in from the nearest edge), so a long lane and a small circle have the same line.
        float d, m, front, inside; vec2 q;
        if (uShape < 0.5) {
          float r = length(vL); d = (r - uInner) / max(0.05, 1.0 - uInner); m = (1.0 - r) * uSize; if (uInner > 0.01) m = min(m, (r - uInner) * uSize);
          if (uAng > 0.0) m = min(m, r * uSize * sin(clamp(uAng * 0.5 - abs(atan(vL.y, vL.x)), 0.0, 1.5)));
          q = vL * uSize * 0.55;
        } else { d = vL.x; m = min((0.5 - abs(vL.y)) * uSize, (1.0 - vL.x) * uLen); q = vec2(vL.x * uLen * 0.35, vL.y * uSize) ; }
        inside = step(d, uK);
        front = smoothstep(uK - 0.07, uK, d) * (1.0 - smoothstep(uK, uK + 0.012, d)) * step(0.02, uK);
        float rim = 1.0 - smoothstep(0.05, 0.13, m), glow = exp(-max(m, 0.0) * (1.2 + 4.5 / uSize)), flow = n2(q * vec2(1.0, 2.2) - vec2(uT * 1.6, 0.0)) * 0.65 + n2(q * 3.1 + uT * 0.7) * 0.35;
        vec3 col = mix(uCol, vec3(1.0), clamp(rim * (0.25 + 0.6 * uCue) + front * 0.55 + uCue * glow * 0.35, 0.0, 0.9));
        float pale = mix(1.0, 0.24, smoothstep(0.25, 0.8, dot(col, vec3(0.3, 0.59, 0.11)))); // (light adds up before the picture is toned: a pale plate at 13% looked like one at 40%)
        float a = pale * (uOp * (0.25 + 0.5 * flow) + inside * (0.05 + 0.17 * flow * (0.4 + uK))) + mix(pale, 1.0, 0.45) * glow * (0.26 + 0.24 * uK + 0.3 * uCue) + rim * 0.95 + front * 0.6; // (a lane two metres wide keeps its middle clear)
        if (uKill > 0.5) { // (2.67.0) a killing blow (sim/dance.js): the ground under it goes dark, its edge is thick and white-hot, and lines of its colour close in on the middle
          float w = clamp(uSize * 0.045, 0.16, 0.34), edge = 1.0 - smoothstep(w, w * 1.7, m), b = fract(m * 0.62 - uT * (0.7 + 1.1 * uK)), line = smoothstep(0.62, 0.95, b) * (1.0 - smoothstep(0.97, 1.0, b)) * exp(-m * 0.16);
          float crack = smoothstep(0.52, 0.6, flow) * (0.25 + 0.75 * inside);
          col = mix(vec3(0.025, 0.012, 0.02), uCol, clamp(line * 0.9 + crack * 0.5 + front + glow * 0.35, 0.0, 1.0)); col = mix(col, vec3(1.0, 0.95, 0.86), clamp(edge * 0.8 + front * 0.6 + uCue * 0.3, 0.0, 1.0));
          a = max(0.62 + 0.16 * uK, max(edge, line * 0.85));
        }
        gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
  });
}

// (1.74.29) what is drawn of each small clickable thing, for picking (renderer.pickInteractable): its body from lo to hi
// metres up, w metres to either side, and the ring at its foot (foot metres)
// (1.81.2) Ko Ko: "clicking on the track near the black tree opens the field (similar everywhere else). can we greatly
// improve all the movement command inputs". The keep's works were picked as a post 6 m tall and 3 m round at their
// centre: flat on the ground, a field still caught every click on the ground drawn above it on screen (the track past
// it). Now a work is picked by its own ground (its plot, in its own turned frame, as drawn below) and, for the mine, its
// mound; a hall's building by a real cylinder the building's size, not a post with round ends larger than it.
const WORKS_FOOT = { mine: { x: 4.2, z0: -6.9, z1: 2.1, mound: { z: -2.8, r: 3.4, h: 3.2 } }, fields: { x: 3.6, z0: -4.1, z1: 1.4 } };
/** Does the ray pass through an upright cylinder (centre cx, cz; radius r; from y0 up to y1)? */
function rayCylinder(ray, cx, cz, r, y0, y1) {
  const ox = ray.origin.x - cx, oz = ray.origin.z - cz, dx = ray.direction.x, dz = ray.direction.z, dy = ray.direction.y;
  const a = dx * dx + dz * dz, b = 2 * (ox * dx + oz * dz), c = ox * ox + oz * oz - r * r;
  const yAt = (t) => ray.origin.y + dy * t;
  if (a < 1e-9) return c <= 0; // looking straight down: inside its circle
  const disc = b * b - 4 * a * c;
  if (disc < 0) return false;
  const q = Math.sqrt(disc), t0 = (-b - q) / (2 * a), t1 = (-b + q) / (2 * a);
  // inside the infinite cylinder between t0 and t1: it is hit if any of that span is between y0 and y1
  const ya = yAt(t0), yb = yAt(t1), lo = Math.min(ya, yb), hi = Math.max(ya, yb);
  return t1 > 0 && hi >= y0 && lo <= y1;
}
const PICK_SHAPE = {
  sign: { lo: 0.75, hi: 2.0, w: 0.35, foot: 0.95 }, // a glimmer: the crystal floats at 1.35, its halo reaches 0.9 m
  npc: { lo: 0, hi: 1.95, w: 0.42, foot: 0.55 },
  merchant: { lo: 0, hi: 1.95, w: 0.45, foot: 0.6 },
  other: { lo: 0.1, hi: 1.7, w: null, foot: 0 },
};

// (2.6.5) The guide's screen-edge arrow shows an icon, not words (its words are the tooltip). Ko Ko: "there should be
// icons like a sword icon rather than words like fight here on the guide".
const GI = (d) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const GUIDE_ICONS = {
  fight: GI('<path d="M14.5 3.5 20 3.5 20 9 9 20 4 15z"/><path d="M5.5 13.5 10.5 18.5"/><path d="M3.5 20.5 6 18"/>'), // a sword
  talk: GI('<path d="M4 5h16v11H11l-5 4v-4H4z"/>'), // a speech bubble
  gate: GI('<path d="M5 21V10a7 7 0 0 1 14 0v11"/><path d="M9 21v-8a3 3 0 0 1 6 0v8"/>'), // an arch
  go: GI('<path d="M6 21V4"/><path d="M6 4h11l-3 4 3 4H6"/>'), // a flag
};
/** (2.15.2) The EXP orbs' colours by the streak's tier (as MapleStory's: blue, then violet, red and gold). */
const ORB_COLOURS = { blue: { core: 0x7cc4ff, glow: 0x2f8cff }, violet: { core: 0xc89cff, glow: 0x9a4cff }, red: { core: 0xff8a7a, glow: 0xff3a2a }, gold: { core: 0xffe07a, glow: 0xffb020 } };

/** A friend's skill in a slot, as far as their body needs to know it (its kind): from their form, book, Enlightenment, subclass or class. */
const kitDefOf = (a, slot) => {
  const K = [a.form && FORMS[a.form] && FORMS[a.form].kit, BOOK[a.spec], ENL_SKILLS[a.spec], SPEC_CLASS_SKILLS[a.spec], SPECS[a.spec] && SPECS[a.spec].kit, CLASS_SKILLS[a.cls], CLASSES[a.cls] && CLASSES[a.cls].abilities];
  for (const k of K) if (k && k[slot]) return k[slot];
  return slot === 'fifth' ? { type: 'fifth' } : null;
};

export class Renderer {
  constructor(canvas) {
    loadKit().then((ok) => { if (ok) this.refreshBiome(); }); // (1.64) the nature kit, fetched as the page opens
    this.canvas = canvas;
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }));
    r.awAsync = true; // (2.69.0) a shader not ready yet is waited for off to the side (build.mjs threeAsync), never in a frame
    r.debug.checkShaderErrors = !/(^|\.)(stunnedgames\.net|github\.io)$/i.test(location.hostname); // (2.69.0) asking whether a shader is right also waits for it; the checks here still ask
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.25;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0a0d16);
    this.scene.fog = new THREE.Fog(0x0a0d16, 42, 90);

    this.camera = new THREE.PerspectiveCamera(40, 1, 0.5, 220);
    setWarmer((this.warm = makeWarmer(this.renderer, () => this.scene, () => this.camera, () => this.drawInto()))); // (1.5) models warmed before their first frame
    this.camOffset = new THREE.Vector3(0, 23, 15.5);
    this.southLead = 2.5; // (1.52) metres the view sits south of the hero (Settings: View south)
    this.camTarget = new THREE.Vector3();
    this.zoom = 1;
    this.tryOn = null; // (1.10) a cosmetic tried on from the Cosmetics tab: { kind, id, until } (seen only by you)
    this.frameHero = false; // (1.10) the camera closes in on the hero while the Cosmetics tab is open
    this.frameK = 0;
    this.shake = 0;
    this.raycaster = new THREE.Raycaster();
    this.groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.tmpV = new THREE.Vector3();
    this.tmpV2 = new THREE.Vector3();
    this.ndc = new THREE.Vector2();

    this.views = new Map(); // enemy id -> view
    this.projViews = new Map();
    this.lootViews = new Map();
    this.teleViews = new Map();
    this.corpses = [];
    this.flashes = [];
    this.geoCache = new Map();
    this.time = 0;
    this.quality = 'high'; // graphics quality (0.34): low | medium | high, see environment.js
    this.windClock = { value: 0 }; // shared by everything that sways
    this.post = null;
    this.hoverId = null;

    this.buildLights();
    this.buildArena();
    this.buildHero();
    this.buildParticles();
    this.vfx = new Vfx(this.scene, this.camera); // (1.14)
    this.fxColorOf = (fx) => (fx && FX_COLOR[fx]) || null;
    this.buildMarkers();
    this.resize();
  }

  // -------------------------------------------------------------------------
  // Scene setup
  // -------------------------------------------------------------------------
  buildLights() {
    this.hemi = new THREE.HemisphereLight(0x9db4ff, 0x241a20, 1.15);
    this.scene.add(this.hemi);
    // A warm light carried by the hero (0.34): the world is darker, and lit around you.
    this.heroLight = new THREE.PointLight(0xffc890, 0, 30, 1.4);
    this.lightPool = new LightPool(this.scene); // (1.53) and three more, for good: the number of lights never changes (lightpool.js)
    this.scene.add(this.heroLight);
    const sun = (this.sun = new THREE.DirectionalLight(0xffe6c4, 2.6));
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const c = sun.shadow.camera;
    c.left = -24;
    c.right = 24;
    c.top = 24;
    c.bottom = -24;
    c.near = 1;
    c.far = 90;
    sun.shadow.bias = -0.0015;
    sun.shadow.normalBias = 0.04;
    this.scene.add(sun, sun.target);
  }

  /**
   * Graphics quality (0.34): shadows, ground detail, grass, bloom and resolution.
   * Rebuilds the current map's scenery so the change shows at once. Drawing only.
   */
  /**
   * (0.54.9) Is the browser drawing without the graphics chip (hardware acceleration off, or the chip
   * blocked)? Then everything is drawn by the processor, many times slower. Returns its name, or ''.
   */
  /** (2.74.0) What the browser is drawing with, by name (ui/gpu.js reads it). */
  gpuName() {
    try { const gl = this.renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info'); return String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)); } catch { return ''; }
  }
  softwareGPU() {
    try {
      const gl = this.renderer.getContext();
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const name = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
      return /swiftshader|llvmpipe|softpipe|basic render|software/i.test(name) ? name : '';
    } catch (err) {
      return '';
    }
  }

  /**
   * (2.74.0) A level taken off in the middle of play, by Automatic. The full change (setQuality) turns off the shadows and the picture's last pass, and every shader in the game
   * is another one without them: over a hundred to make, there and then, with everything they draw missing until they are done. On Ko Ko's laptop that was a grey page with four
   * lamps on it. So in play only what needs no new shader is given up; the rest waits for the next loading screen (`settle`, which main.js calls as one opens).
   */
  easeQuality(q) {
    if (!QUALITY[q] || q === this.quality) { this.eased = null; return; }
    const Q = QUALITY[q];
    this.eased = q;
    if (this.vfx) this.vfx.setQuality(q);
    const S = this.sun.shadow, size = Math.min(S.mapSize.x, q === 'medium' ? 1536 : 1024);
    if (S.mapSize.x !== size) { S.mapSize.set(size, size); if (S.map) { S.map.dispose(); S.map = null; } }
    if (this.post && this.post.ease) this.post.ease(!Q.post);
    this.resize();
  }
  /** The level eased to, taken in full (behind a loading screen). True if there was one. */
  settle() {
    const q = this.eased; if (!q) return false;
    this.eased = null; this.setQuality(q); return true;
  }
  setQuality(q) {
    this.eased = null;
    if (!QUALITY[q]) q = 'high';
    const Q = QUALITY[q];
    const changed = q !== this.quality;
    this.quality = q;
    if (this.vfx) this.vfx.setQuality(q); // (1.14) fewer particles on a slow machine
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, Q.pixelRatio));
    this.sun.shadow.mapSize.set(Q.shadowMap, Q.shadowMap);
    if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; }
    this.setShadows(Q.shadows);
    if (Q.post && !this.post) {
      this.post = new PostFX(this.renderer, this.scene, this.camera);
      this.applyGrade();
    }
    else if (!Q.post && this.post) { this.post.dispose(); this.post = null; }
    this.resize();
    if (changed && this.mapRef && this.exploreGroup && this.exploreGroup.visible) this.setMap(this.mapRef);
  }

  /**
   * (2.49.0) The land's light turned for a moment (a 5th Job skill: fifthfx.js SKY): in over a quarter of a second, held, and
   * back over the last third. `k`: how far (a friend's is seen, not felt). The map's own light is put back as it was.
   */
  skyTurn([sky, skyK, sun, sunK], secs = 2.4, k = 1) {
    if (!this.exploreGroup || !this.exploreGroup.visible) return;
    if (!this.skyT) this.skyT = { base: { hc: this.hemi.color.clone(), hi: this.hemi.intensity, sc: this.sun.color.clone(), si: this.sun.intensity, fc: this.scene.fog.color.clone() } };
    Object.assign(this.skyT, { t: 0, dur: secs, k, hc: new THREE.Color(sky), hk: skyK, sc: new THREE.Color(sun), sk: sunK });
  }
  stepSky(dt) {
    const S = this.skyT; if (!S) return;
    S.t += dt; const B = S.base, m = S.t >= S.dur ? 0 : S.k * Math.min(1, S.t / 0.25) * Math.min(1, (S.dur - S.t) / (S.dur * 0.35)), e = m * m * (3 - 2 * m);
    this.hemi.color.copy(B.hc).lerp(S.hc, e * 0.85); this.hemi.intensity = B.hi * (1 + (S.hk - 1) * e);
    this.sun.color.copy(B.sc).lerp(S.sc, e * 0.85); this.sun.intensity = B.si * (1 + (S.sk - 1) * e);
    this.scene.fog.color.copy(B.fc).lerp(S.hc, e * 0.35);
    if (S.t >= S.dur) this.skyT = null;
  }

  /** The High setting's vignette and glow, by the map's mood. */
  /** (tests) */ liftSet(v) { LIFT_K.value = v; }
  applyGrade() {
    if (!this.post) return;
    const M = this.mood || MOODS.night;
    this.post.grade.uniforms.uVignette.value = M.vignette;
    this.post.bloom.strength = M.bloom;
  }

  setShadows(on) {
    this.renderer.shadowMap.enabled = on;
    this.sun.castShadow = on;
    this.scene.traverse((o) => {
      if (o.material) o.material.needsUpdate = true;
    });
  }

  groundTexture() {
    const S = 1024;
    const cv = document.createElement('canvas');
    cv.width = cv.height = S;
    const g = cv.getContext('2d');
    g.fillStyle = '#2b2e3b';
    g.fillRect(0, 0, S, S);
    const c = S / 2;
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    // Rings of flagstones, each stone a slightly different shade.
    const rings = 11;
    for (let i = rings; i >= 1; i--) {
      const r1 = (i / rings) * c;
      const r0 = ((i - 1) / rings) * c;
      const n = Math.max(6, Math.round(i * 5.5));
      const off = rnd() * Math.PI;
      for (let k = 0; k < n; k++) {
        const a0 = off + (k / n) * Math.PI * 2;
        const a1 = off + ((k + 1) / n) * Math.PI * 2;
        const l = 17 + rnd() * 7;
        g.fillStyle = `hsl(228, 13%, ${l}%)`;
        g.beginPath();
        g.arc(c, c, r1, a0, a1);
        g.arc(c, c, r0, a1, a0, true);
        g.closePath();
        g.fill();
        g.strokeStyle = 'rgba(8,9,14,0.75)';
        g.lineWidth = 3;
        g.stroke();
      }
    }
    // Speckle
    for (let i = 0; i < 5000; i++) {
      g.fillStyle = `rgba(${rnd() < 0.5 ? '255,255,255' : '0,0,0'},${0.03 + rnd() * 0.05})`;
      g.fillRect(rnd() * S, rnd() * S, 2, 2);
    }
    // Duelling circle inlay in the centre and a boundary line near the rim.
    g.strokeStyle = 'rgba(217,201,163,0.5)';
    g.lineWidth = 5;
    g.beginPath();
    g.arc(c, c, c * 0.3, 0, Math.PI * 2);
    g.stroke();
    g.lineWidth = 2;
    g.beginPath();
    g.arc(c, c, c * 0.33, 0, Math.PI * 2);
    g.stroke();
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
      g.beginPath();
      g.moveTo(c + Math.cos(a) * c * 0.06, c + Math.sin(a) * c * 0.06);
      g.lineTo(c + Math.cos(a) * c * 0.3, c + Math.sin(a) * c * 0.3);
      g.stroke();
    }
    g.strokeStyle = 'rgba(217,201,163,0.35)';
    g.lineWidth = 6;
    g.setLineDash([26, 18]);
    g.beginPath();
    g.arc(c, c, c * 0.955, 0, Math.PI * 2);
    g.stroke();
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }

  buildArena() {
    const g = (this.arenaGroup = new THREE.Group());
    this.scene.add(g);
    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(R, 80).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ map: this.groundTexture(), roughness: 0.95, metalness: 0 })
    );
    ground.receiveShadow = true;
    g.add(ground);

    const stone = new THREE.MeshStandardMaterial({ color: 0x23252f, roughness: 0.9, flatShading: true });
    const rim = new THREE.Mesh(new THREE.TorusGeometry(R + 0.35, 0.55, 5, 80).rotateX(Math.PI / 2), stone);
    rim.position.y = 0.1;
    rim.receiveShadow = true;
    g.add(rim);
    const cliff = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.8, R + 5, 14, 48, 1, true), stone);
    cliff.position.y = -7;
    g.add(cliff);
    const abyss = new THREE.Mesh(new THREE.CircleGeometry(160, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x06080e }));
    abyss.position.y = -14;
    g.add(abyss);

    // Standing stones with braziers around the rim.
    this.braziers = [];
    const fire = new THREE.MeshBasicMaterial({ color: COLORS.ember });
    const N = 10;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2 + 0.3;
      const x = Math.cos(a) * (R + 2.4);
      const z = Math.sin(a) * (R + 2.4);
      const h = 4.5 + (i % 3) * 1.2;
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.5, h, 1.5), stone);
      pillar.position.set(x, h / 2 - 0.5, z);
      pillar.rotation.y = -a + 0.2 * (i % 2 ? 1 : -1);
      pillar.castShadow = true;
      g.add(pillar);
      const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.42), fire);
      flame.position.set(x, h + 0.25, z);
      g.add(flame);
      this.braziers.push(flame);
      if (i % 2 === 0) {
        const light = new ProxyLight(COLORS.ember, 260, 34, 1.8);
        light.position.set(x * 0.93, h + 0.8, z * 0.93);
        g.add(light);
      }
    }
  }

  /**
   * Build the scenery for an exploration map. Everything solid comes from
   * map.obstacles, the same list the simulation uses to stop you walking through it.
   */
  setMap(map) {
    this.clearOrbs(); // (2.15.2) a new map: no orbs from the last
    if (this.vfx) { this.vfx.reset(); this.holdMark = this.holdRing = this.windRing = null; } // (1.14.2) no effect follows you to the next map
    this.villageCtx = null; // (0.91) the day's life of the keep (benches, who is where)
    this.heroLife = new Map();
    for (const b of this.benchViews || []) this.disposeGroup(b);
    this.benchViews = [];
    this.keepFlames = []; // (0.80)
    this.hearthFire = null; // (1.71.2) set again when the Hearth model is in
    this.townFires = []; // (2.41.0) the towns' baskets of fire
    this.worksViews = []; // (0.82.1)
    this.tierViews = [];
    for (const w of this.walkers || []) this.disposeGroup(w.g);
    this.walkers = [];
    this.chimneys = []; // (1.8) Haven's smoke stays in Haven
    this.fountains = [];
    if (this.wardViews) for (const v of this.wardViews.values()) this.scene.remove(v);
    this.wardViews = new Map();
    if (map.id === 'wishkeep' || map.id === 'sunmere') {
      // (0.81) people walking about the keep: more as it grows; (1.8) and Sunmere's market crowd
      const sun = map.id === 'sunmere';
      const tier = sun ? 1 : (this.keepTier && this.keepTier()) || 1;
      const stage = sun ? 0 : (this.keepStage && this.keepStage()) || 0; // (0.82.1) more people as the keep grows
      // (0.81.1) the keep's own folk, each with a trade: farmers, a baker, elders, children at play ...
      for (let i = 0; i < (sun ? 8 : 3 + 3 * tier + 2 * stage); i++) {
        const m = buildVillager(VILLAGER_KINDS[i % VILLAGER_KINDS.length], i + 1);
        const g = m.group;
        const a = Math.random() * Math.PI * 2, r = 4 + Math.random() * 6;
        g.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
        this.scene.add(g);
        const w = { g, m, tx: g.position.x, tz: g.position.z, wait: Math.random() * 2, reach: 9 + 2 * tier + 2 * stage, rig: null };
        this.walkers.push(w);
        // (0.88) a villager of their own (Tripo): one of the six, a little taller or shorter, their clothes a
        // little bluer or redder; the hand-built one only until it has loaded
        if (VILLAGER_PEOPLE.length) {
          const base = PEOPLE[VILLAGER_PEOPLE[i % VILLAGER_PEOPLE.length]];
          w.role = villagerRole(base.model); // (0.91) farmer, miner, elder, child
          const tints = sun ? [0xe8c050, 0x3a6ac8, 0xf0e8d8, 0xd85a3a, 0x5aa86a, 0xe8a040] : [0xc86a4a, 0x4a7ac8, 0x6aa84a, 0xc8a84a, 0x8a5ab8, 0x4ab8a8, 0xd8d0c0, 0x6a4a3a]; // (1.8) Sunmere dresses bright
          const spec = { ...base, height: base.height * (0.92 + Math.random() * 0.14), vary: tints[(i * 5 + 3) % tints.length], varyK: 0.08 + Math.random() * 0.14 };
          w.speed = base.quick ? 1.35 : 0.85 + Math.random() * 0.3;
          hideWhileLoading([...g.children], loadPerson(spec), () => !!g.parent && !w.rig, 60);
          loadPerson(spec).then((tpl) => {
            if (!tpl || !g.parent) return;
            for (const ch of g.children) ch.visible = false;
            w.rig = makeCreature(tpl, spec);
            g.add(w.rig.group);
          });
        }
      }
    }
    this.ringViews = []; // (0.61) the Echo Ring's stones, animated each frame
    if (this.seraphView) this.seraphView.dead = true;
    this.seraphView = null; // (0.92) the Seraph's plinth, when this is a keep
    if (this.exploreGroup) this.disposeGroup(this.exploreGroup);
    this.people = []; // Haven's people on the last map are gone with it
    this.mapNpcs = []; // (0.85) the map's people, as drawn (the keep's go indoors for the night)
    this.glimmers = []; // (0.56.4) and its glimmers
    this.preloadMap(map);
    clearTimeout(this.trimT); this.trimT = setTimeout(() => { try { this.trimGpu(); } catch (err) { console.warn('trim', err); } }, 9000); // (2.74.0)
    this.nmBoardFx = []; // (1.9.35) the Nightmare Board's glow, if this map has it
    const g = (this.exploreGroup = new THREE.Group());
    this.scene.add(g);
    this.mapId = map.id;
    const look = lookOf(map); // the Wilds have their own look (0.41)
    const T = (this.mapTheme = MAP_THEMES[look] || MAP_THEMES.forest);
    const R = map.radius;
    let seed = 11;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const flat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, flatShading: true, ...o });
    const d = new THREE.Object3D();

    // Ground (0.34): painted per pixel from world position (see environment.js), lit and shadowed.
    LITE.on = this.quality === 'low' || this.quality === 'lowest';
    const Q = QUALITY[this.quality] || QUALITY.high;
    const GP = GROUND[look] || GROUND.forest;
    this.mapRef = map;
    this.look = look;
    // The land first (0.41): its pools and regions shape how the ground is painted.
    const biome = buildBiome(map, { quality: this.quality, mats: this.biomeMats(look), fishing: poolsOf(map, map.radius) });
    this.biome = biome;
    if (this.wades) this.wades.clear(); // (1.9.22) nobody is still mid-pond on a new map
    const B = BIOMES[look] || BIOMES.forest;
    const mask = groundMask(map, { pools: biome.pools, field: biome.field, poolRadius, paths: !map.safe || true });
    this.groundMask = mask;
    // (1.8) hills: this map's land shaped (terrain.js), and a ground fine enough to follow it
    this.terrainArgs = [map, look, biome.pools || []];
    if (this.terrainExplore !== false) shapeTerrain(map, look, biome.pools || []); // (not under the arena while it is up)
    const gmat = groundMaterial(look, R, this.quality, { mask, shards: mask.shards, clock: this.windClock, snow: map.theme === 'town' && (!map.dream || look === 'frost') ? SNOW : null, pool: poolKind(B, biome.pools), poolColor: LAKE[map.theme === 'keep' ? 'keep' : (poolsOf(map, map.radius)[0] || {}).water] });
    gmat.defines = Object.assign({}, gmat.defines, { AW_GROUND: '' });
    const ground = new THREE.Mesh(groundGeometry(R + 45, hillsOn() ? 1.25 : 6), gmat); // (flat: a coarse ground is plenty)
    ground.receiveShadow = true;
    ground.castShadow = hillsOn(); // (1.8) a hill shades the land behind it from the sun
    g.add(ground);
    // The land itself (0.41): this map's own trees, rocks, ground cover and edge.
    g.add(biome.group);
    if (map.dun) g.add(buildDungeon(map, look)); // (2.107.0) a floor of the Sleeping Blade: rooms cut out of the rock

    if (map.theme === 'town') {
      // (2.41.0) Ko Ko: "town brick tiles also do not look great". Each town's square is painted stone by stone (tools/models/plaza.py), its rim broken into
      // the grass. Opened as a file (no server), a picture cannot be a texture: the drawn stones are for that.
      const P = (townStyle(map) || {}).plaza; // (1.8, 1.21.1) each town its own square
      const shape = P && P.shape, size = (P && P.size) || 9.5;
      const pgeo = shape === 'octagon' && map.id === 'wishkeep' ? new THREE.CircleGeometry(size, 8, Math.PI / 8).rotateX(-Math.PI / 2) : new THREE.PlaneGeometry(size * 2, size * 2).rotateX(-Math.PI / 2);
      const plaza = new THREE.Mesh(pgeo, new THREE.MeshStandardMaterial({ roughness: 0.95 }));
      if (map.id !== 'wishkeep') {
        this.plazaTexs = this.plazaTexs || {};
        const key = PLAZAS.has(map.id) ? map.id : 'town';
        if (!this.plazaTexs[key]) {
          const t = this.plazaTexs[key] = location.protocol === 'file:' ? (P ? plazaTexture(P) : this.groundTexture()) : new THREE.TextureLoader().load(`art/plaza/${key}.webp`);
          t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData.keep = true;
        }
        Object.assign(plaza.material, { map: this.plazaTexs[key], transparent: true, depthWrite: false }); plaza.material.color.setScalar(0.7);
        plaza.renderOrder = -1; // (under every mark on the ground)
      } else plaza.material.color.set(0x2c2f3a);
      if (map.id === 'wishkeep') {
        // (1.71.2) Ko Ko: "there is still drawn shapes for the hearth structure": the courtyard round the Hearth is painted
        // (assets/art/keep_plaza.webp, round flagstones), laid on a round floor; the drawn star and border until it loads
        new THREE.TextureLoader().load('art/keep_plaza.webp', (t) => {
          if (!plaza.parent) { t.dispose(); return; }
          t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
          plaza.geometry.dispose(); plaza.geometry = new THREE.CircleGeometry(size * 1.02, 72).rotateX(-Math.PI / 2);
          plaza.material.map = t; plaza.material.color.setScalar(0.58); plaza.material.roughness = 0.95; plaza.material.needsUpdate = true; // (a pale painting under the Hearth's light: toned down to sit with the grass)
        }, undefined, () => {});
      }
      plaza.position.y = 0.03;
      plaza.receiveShadow = true;
      g.add(plaza);
    }

    // Solid things
    const wall = new THREE.MeshStandardMaterial({ color: 0x8c7c66, roughness: 0.95 });
    const roof = new THREE.MeshStandardMaterial({ color: 0x5e2622, roughness: 0.85, flatShading: true });
    const timber = new THREE.MeshStandardMaterial({ color: 0x3a281c, roughness: 0.9 });
    const glow = new THREE.MeshBasicMaterial({ color: 0xffd28a });
    const fire = new THREE.MeshBasicMaterial({ color: COLORS.ember });
    const dark = flat(0x2b2d3a);
    // (1.71.1) the Wishkeep's training yard (sim/wishkeep.js TRAINING): packed earth, a ring of stone lanterns, archery
    // targets, a weapon rack, barrels and crates, a banner; its three dummies are the game's own (enemies)
    if (map.id === 'wishkeep') {
      const yard = new THREE.Group(); yard.position.set(TRAINING.x, 0, TRAINING.z); g.add(yard);
      // (1.71.5) Ko Ko: "the training ground in wishkeep still has that poor flooring". Its floor is hand-painted packed earth
      // (Cethiel's Tileable Dirt Textures, CC0: ASSETS.md), tiled with its own relief, fading into the grass at its edge
      const earthMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, depthWrite: false });
      const fade = document.createElement('canvas'); fade.width = fade.height = 128;
      { const fg = fade.getContext('2d'), gr = fg.createRadialGradient(64, 64, 40, 64, 64, 64); gr.addColorStop(0, '#fff'); gr.addColorStop(0.75, '#fff'); gr.addColorStop(1, '#000'); fg.fillStyle = gr; fg.fillRect(0, 0, 128, 128); }
      earthMat.alphaMap = new THREE.CanvasTexture(fade);
      const TL = new THREE.TextureLoader();
      TL.load('art/yard_dirt.webp', (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4.4, 4.4); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; earthMat.map = t; earthMat.needsUpdate = true; }, undefined, () => {});
      TL.load('art/yard_dirt_n.webp', (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4.4, 4.4); earthMat.normalMap = t; earthMat.normalScale = new THREE.Vector2(0.9, 0.9); earthMat.needsUpdate = true; }, undefined, () => {});
      const earthGeo = new THREE.CircleGeometry(7.2, 48).rotateX(-Math.PI / 2);
      const earth = new THREE.Mesh(earthGeo, earthMat);
      earth.position.y = 0.04; earth.receiveShadow = true; earth.renderOrder = -1; yard.add(earth); // (1.71.9) drawn before every see-through thing: at 1 it was laid over the skills' marks on the ground and hid them (Ko Ko: "hidden under ground ... same for many skills")
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + Math.PI / 6; const toPlaza = Math.atan2(-TRAINING.z, -TRAINING.x), off = Math.atan2(Math.sin(a - toPlaza), Math.cos(a - toPlaza)); if (Math.abs(off) < 0.6) continue; /* the way in, open */ this.placeProp('lantern', yard, { x: Math.cos(a) * 6.4, z: Math.sin(a) * 6.4, h: 2.2, glow: 0.45, glowColor: 0xffb060 }); }
      this.placeProp('banner', yard, { x: -1.2, z: -4.6, h: 3.6, tint: 0xc8463a, tintBy: 0.7 });
      loadProps().then((P) => {
        if (!P || !yard.parent) return;
        const put = (name, x, z, h, rot = 0) => { const src = P[name]; if (!src) return; src.geometry.computeBoundingBox(); const b = src.geometry.boundingBox, sc = h / Math.max(0.01, b.max.y - b.min.y); const m = new THREE.Mesh(src.geometry, src.material); m.scale.setScalar(sc); m.position.set(x, -b.min.y * sc, z); m.rotation.y = rot; m.castShadow = true; yard.add(m); };
        put('target', -4.6, -3.2, 1.7, 0.4); put('target', 4.6, -3.2, 1.7, -0.4); put('rack', 1.6, -4.4, 1.6, 0);
        put('barrel', -5.2, 1.8, 0.9); put('barrel', -4.6, 2.6, 0.9, 1); put('crate', 5.0, 2.2, 0.8, 0.3); put('crate_s', 5.6, 1.4, 0.5, 1.2); put('arrows', 4.4, 2.9, 0.7);
      }).catch(() => {});
    }
    // Houses (0.41): Tripo-made cottages in Haven and sandstone houses in Asterfell, drawn as
    // instances once they arrive; the hand-built ones stand in until then.
    const houseFallback = new THREE.Group();
    const houseList = [];
    const drowned = look === 'drowned'; // (0.54) the first Asterfell, under the water
    const sandstone = look === 'glass' || drowned;
    if (sandstone) {
      wall.color.set(0xc8a878);
      roof.color.set(0xb89868);
      timber.color.set(0x8a6a48);
    }
    g.add(houseFallback);
    // (1.81.2) what is drawn for each of the keep's works and halls, by its id: picked by what is drawn (pickInteractable)
    this.pickGroups = new Map();
    const addToMap = g.add.bind(g);
    let pickId = null;
    g.add = (...objs) => { if (pickId) for (const ob of objs) if (ob && ob.isObject3D) this.pickGroups.set(pickId, (this.pickGroups.get(pickId) || []).concat(ob)); return addToMap(...objs); };
    for (const o of map.obstacles) {
      pickId = o.kind === 'works' || o.kind === 'hall' ? o.id : null;
      if (o.kind === 'house') {
        houseList.push({ x: o.x, z: o.z, rot: -o.rot, sx: o.fw || o.hw * 2 + 0.3, sz: o.fd || o.hd * 2 + 0.3, o }); // (1.85) fitted into its old box (fw, fd); solid as its walls (hw, hd)
        const house = new THREE.Group();
        const base = new THREE.Mesh(new THREE.BoxGeometry(o.hw * 2, o.height, o.hd * 2), wall);
        base.position.y = o.height / 2;
        base.castShadow = true;
        const top = sandstone
          ? new THREE.Mesh(new THREE.BoxGeometry(o.hw * 2 + 0.4, 0.4, o.hd * 2 + 0.4), roof)
          : new THREE.Mesh(new THREE.ConeGeometry(Math.hypot(o.hw, o.hd) + 0.5, 2.6, 4).rotateY(Math.PI / 4), roof);
        if (!sandstone) top.scale.set(1, 1, o.hd / o.hw + 0.12);
        top.position.y = sandstone ? o.height + 0.2 : o.height + 1.3;
        top.castShadow = true;
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.1), glow);
        win.position.set(0, o.height * 0.55, -o.hd - 0.02);
        const door = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.7, 0.1), dark);
        door.position.set(1.3, 0.85, -o.hd - 0.02);
        house.add(base, top, win, door);
        // Timber frame and a chimney (0.34): corner posts, a beam under the eaves.
        for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, o.height, 0.28), timber);
          post.position.set(sx * (o.hw - 0.1), o.height / 2, sz * (o.hd - 0.1));
          house.add(post);
        }
        const beam = new THREE.Mesh(new THREE.BoxGeometry(o.hw * 2 + 0.1, 0.24, o.hd * 2 + 0.1), timber);
        beam.position.y = o.height - 0.1;
        const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.6, 2.2, 0.6), dark);
        chimney.position.set(o.hw * 0.45, o.height + 1.5, o.hd * 0.3);
        chimney.castShadow = true;
        house.add(beam, chimney);
        if (sandstone) chimney.visible = false;
        house.position.set(o.x, 0, o.z);
        house.rotation.y = -o.rot; // the simulation turns the same box by `rot`
        houseFallback.add(house);
      } else if (o.kind === 'brazier' && townStyle(map) && townStyle(map).lights === 'lantern') {
        const L = lantern(o.x, o.z, o.lit); g.add(L); // (1.8) Sunmere: lanterns on posts, where Haven burns fire-baskets
        this.placeProp('lamp', L, { x: 0.24, h: 3.05, hide: L.children.filter((c) => c.isMesh) }).then((m) => { if (m) this.glowIn(L, 0.72, 2.3, 0, 0.13, 1.5); }); // (2.41.0) a lamp on a post
      } else if (o.kind === 'brazier') {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, 2.2, 6), dark);
        post.position.set(o.x, 1.1, o.z);
        post.castShadow = true;
        const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.38), fire);
        flame.position.set(o.x, 2.6, o.z);
        g.add(post, flame);
        this.placeProp('firepit', g, { x: o.x, z: o.z, h: 2.4, hide: [post, flame] }).then((m) => { if (m && this.exploreGroup === g) this.townFires.push({ x: o.x, y: 2.12, z: o.z, t: Math.random() * 0.1 }); }); // (1.71) Ko Ko: "the random pillars"; (2.41.0) an iron basket of fire on a stone
        if (o.lit) {
          const light = new ProxyLight(COLORS.ember, 170, 30, 1.8);
          light.position.set(o.x * 0.8, 3.4, o.z * 0.8);
          g.add(light);
        }
      } else if (o.kind === 'npc') {
        const npc = buildNpc(NPCS[o.id].look);
        (this.mapNpcs = this.mapNpcs || []).push(npc);
        (this.npcGroups = this.npcGroups || new Map()).set(o.id, npc); // (1.85) picked by its drawn height (pickInteractable)
        npc.position.set(o.x, 0, o.z);
        npc.rotation.y = Math.atan2(-o.x, -o.z); // face the middle of the plaza
        if (map.wishkeep) {
          // (1.21.1) the keep's settlers stand in pairs, talking: each faces the other
          const mate = map.obstacles.filter((n) => n.kind === 'npc' && n !== o).sort((a, b) => Math.hypot(a.x - o.x, a.z - o.z) - Math.hypot(b.x - o.x, b.z - o.z))[0];
          if (mate && Math.hypot(mate.x - o.x, mate.z - o.z) < 3) npc.rotation.y = Math.atan2(mate.x - o.x, mate.z - o.z);
        }
        g.add(npc);
        // Haven's people, rigged (0.44): they idle, look about, and greet you when you come near.
        const ps = PEOPLE[o.id];
        if (ps) {
          const person = { id: o.id, npc, rest: npc.rotation.y, x: o.x, z: o.z, rig: null, next: 3 + Math.random() * 6, greeted: 0 };
          (this.people = this.people || []).push(person);
          hideWhileLoading([...npc.children], loadPerson(ps), () => !!npc.parent && !person.rig, 60);
          loadPerson(ps).then((tpl) => {
            if (!tpl || !npc.parent) return;
            for (const ch of npc.children) ch.visible = false;
            const rig = makeCreature(tpl, ps);
            npc.add(rig.group);
            person.rig = rig;
          });
        }
      } else if (o.kind === 'decor') {
        // Haven grows (0.47): what each finished side story leaves behind
        const wood = new THREE.MeshStandardMaterial({ color: 0x5a4030, roughness: 0.9 });
        const d = new THREE.Group();
        d.position.set(o.x, 0, o.z);
        if (o.what === 'lantern') {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 2.4, 6), wood);
          post.position.y = 1.2;
          const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.4, 0.32), new THREE.MeshStandardMaterial({ color: 0xffd08a, emissive: 0xffa040, emissiveIntensity: 1.6 }));
          lamp.position.y = 2.45;
          const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.04, 6, 12), new THREE.MeshStandardMaterial({ color: 0xc0302a }));
          scarf.position.y = 1.9;
          scarf.rotation.x = Math.PI / 2;
          const light = new ProxyLight(0xffb060, 1.4, 7);
          light.position.y = 2.4;
          d.add(post, lamp, scarf, light);
          this.placeProp('lantern', d, { h: 2.5, glow: 0.5, glowColor: 0xffb060, hide: [post, lamp, scarf] }); // (1.71)
        } else if (o.what === 'banner') {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.4, 6), wood);
          pole.position.y = 1.7;
          const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.5), new THREE.MeshStandardMaterial({ color: 0x2a4aa8, side: THREE.DoubleSide, roughness: 0.8 }));
          cloth.position.set(0.48, 2.5, 0);
          const trim = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.12), new THREE.MeshStandardMaterial({ color: 0xd8c070, side: THREE.DoubleSide }));
          trim.position.set(0.48, 1.8, 0.01);
          d.add(pole, cloth, trim);
          this.placeProp('banner', d, { h: 3.6, tint: 0x2a4aa8, tintBy: 0.75, hide: [pole, cloth, trim] }); // (1.71)
        } else if (o.what === 'stall') {
          const drawn = []; // (1.71.7) only shown if the model cannot load
          const top = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.12, 1.0), wood);
          top.position.y = 0.9;
          for (const [x, z] of [[-0.9, -0.42], [0.9, -0.42], [-0.9, 0.42], [0.9, 0.42]]) {
            const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, 0.08), wood);
            leg.position.set(x, 0.45, z);
            d.add(leg);
            drawn.push(leg);
          }
          const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.06, 1.3), new THREE.MeshStandardMaterial({ color: 0x5a8a5a, roughness: 0.9 }));
          canopy.position.y = 2.1;
          canopy.rotation.x = 0.18;
          for (let i = 0; i < 6; i++) {
            const herb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 4), new THREE.MeshStandardMaterial({ color: [0x6a9a4a, 0xb98aff, 0xd8c070][i % 3] }));
            herb.position.set(-0.75 + i * 0.3, 1.02, (i % 2) * 0.2 - 0.1);
            d.add(herb);
            drawn.push(herb);
          }
          d.add(top, canopy);
          // (1.71.7) Ko Ko: "Lark's stall in haven is still drawn. Please give it a real model": a market stall with a red
          // awning from Quaternius's Fantasy Props MegaKit (CC0), stocked from the same kit: a crate of carrots, tinctures
          // and bottles, a pot, a sack and a crate of apples at its foot
          this.placeProp('herbstall', d, { w: 2.7, hide: [top, canopy, ...drawn] });
        }
        g.add(d);
      } else if (o.kind === 'delve') {
        // The palace stair (0.46): a dark doorway of starglass going down
        const door = buildAltar();
        door.position.set(o.x, 0, o.z);
        door.scale.setScalar(1.35);
        door.traverse((m) => { if (m.material && m.material.color) m.material = m.material.clone(), m.material.color.lerp(new THREE.Color(0xffd27a), 0.5); });
        const glow = new THREE.Mesh(this.ringGeo(), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.8, depthWrite: false }));
        glow.scale.setScalar(2.4);
        glow.position.set(o.x, 0.06, o.z);
        g.add(door, glow);
      } else if (o.kind === 'ring') {
        // (0.61) The Echo Ring: seven standing stones, star-glass on each, round a swirling gate you walk into
        const ring = new THREE.Group();
        const R = o.r || 2.3;
        const floor = new THREE.Mesh(new THREE.CircleGeometry(R + 0.5, 28).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x3a3f4c, roughness: 0.95 }));
        floor.position.y = 0.03;
        floor.receiveShadow = true;
        const stoneMat = new THREE.MeshStandardMaterial({ color: 0x6b7180, roughness: 0.85 });
        const glassMat = new THREE.MeshBasicMaterial({ color: 0x9fe7ff });
        const shards = [];
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * Math.PI * 2 + 0.2;
          const st = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2 + (i % 3) * 0.25, 0.38), stoneMat);
          st.position.set(Math.cos(a) * R, 1 + (i % 3) * 0.12, Math.sin(a) * R);
          st.rotation.y = -a;
          st.rotation.z = 0.08 * (i % 2 ? 1 : -1);
          st.castShadow = true;
          const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.17, 0), glassMat);
          shard.position.set(Math.cos(a) * R, 2.45 + (i % 3) * 0.25, Math.sin(a) * R);
          shard.scale.y = 1.7;
          shards.push(shard);
          ring.add(st, shard);
          // (1.71.8) Ko Ko: "no more drawn models": a weathered standing stone of our own in place of the box, and a shard
          // of our crystal (each made with Tripo, ASSETS.md) glowing in place of the octahedron, still turning
          this.placeProp('standingstone', ring, { x: st.position.x, z: st.position.z, rot: Math.PI / 2 - a + (i % 2 ? 0.12 : -0.12), h: 2.15 + (i % 3) * 0.3, tint: 0x8a93a8, tintBy: 0.35, hide: [st] });
          this.placeProp('crystal', shard, { y: -0.12, h: 0.32, glow: 0.9, glowColor: 0x7fdcff }).then((m) => { if (m) glassMat.visible = false; });
        }
        const add = (geo, color, opacity) => new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
        const swirlA = add(new THREE.RingGeometry(0.4, R * 0.78, 28, 1, 0, Math.PI * 1.3).rotateX(-Math.PI / 2), 0x6fc8ff, 0.42);
        const swirlB = add(new THREE.RingGeometry(0.2, R * 0.55, 24, 1, 0, Math.PI * 1.1).rotateX(-Math.PI / 2), 0xc8f0ff, 0.5);
        swirlA.position.y = 0.08;
        swirlB.position.y = 0.1;
        const glow = add(new THREE.CircleGeometry(R * 0.85, 28).rotateX(-Math.PI / 2), 0x3aa9ff, 0.22);
        glow.position.y = 0.06;
        const column = add(new THREE.CylinderGeometry(R * 0.5, R * 0.75, 4.5, 20, 1, true), 0x7fd0ff, 0.12);
        column.position.y = 2.25;
        ring.add(floor, glow, swirlA, swirlB, column);
        loadProp('standingstone').then((P) => { if (P) floor.visible = false; }); // (1.71.8) the stones stand on the meadow, not a drawn disc
        ring.position.set(o.x, 0, o.z);
        g.add(ring);
        this.ringViews.push({ swirlA, swirlB, column, glow, shards });
      } else if (o.kind === 'statue') {
        // (0.92) the Seraph's plinth: white stone and candles; the angel stands on it once raised
        const plinth = new THREE.Group();
        const stoneM = new THREE.MeshStandardMaterial({ color: 0xece6da, roughness: 0.8 });
        const base = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.2, 0.3, 24), stoneM);
        base.position.y = 0.15;
        const top = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 0.28, 24), stoneM);
        top.position.y = 0.43;
        base.castShadow = top.castShadow = true;
        base.receiveShadow = top.receiveShadow = true;
        plinth.add(base, top);
        const wax = new THREE.MeshStandardMaterial({ color: 0xf4ecd8, roughness: 0.6 });
        const flameM = new THREE.MeshBasicMaterial({ color: 0xffc860 });
        for (let i = 0; i < 5; i++) {
          const a = 0.6 + (i / 5) * Math.PI * 2;
          const c = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.16 + 0.06 * (i % 2), 8), wax);
          c.position.set(Math.cos(a) * 1.08, 0.38, Math.sin(a) * 1.08);
          const f = new THREE.Mesh(new THREE.OctahedronGeometry(0.04), flameM);
          f.position.set(c.position.x, 0.5 + 0.03 * (i % 2), c.position.z);
          f.scale.y = 1.6;
          plinth.add(c, f);
        }
        // (1.71.8) Ko Ko: "no more drawn models": a stone plinth ringed with candles, joined from Quaternius's CC0 kits
        // (tools/assets/compose.py) and washed white; the stone and candles above only show if it cannot load. Each
        // candle keeps a small flame (where they stand in tools/assets/composed.json: q_plinth)
        const drawnParts = plinth.children.slice();
        this.placeProp('plinth', plinth, { tint: 0xf6f1e8, tintBy: 0.5, hide: drawnParts }).then((pm) => {
          if (!pm) return;
          for (const [x, z, y] of [[-0.82, -0.82, 0.95], [-0.66, -0.84, 0.78], [0.83, -0.8, 0.92], [0.82, 0.82, 0.78], [0.66, 0.84, 0.95], [-0.83, 0.8, 0.97], [-1.2, 0.4, 0.43], [-1.22, 0.18, 0.24], [1.2, -0.35, 0.4], [1.24, -0.12, 0.22]]) {
            const f = new THREE.Mesh(new THREE.OctahedronGeometry(0.035), flameM);
            f.position.set(x, y + 0.03, z);
            f.scale.y = 1.7;
            plinth.add(f);
          }
        });
        const glowRing = new THREE.Mesh(this.ringGeo(), new THREE.MeshBasicMaterial({ color: 0xffe9b0, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending }));
        glowRing.scale.setScalar(1.5);
        glowRing.position.y = 0.6;
        plinth.add(glowRing);
        plinth.position.set(o.x, 0, o.z);
        g.add(plinth);
        // it faces the Hearth
        this.seraphView = { group: plinth, glow: glowRing, model: null, loading: false, face: Math.PI / 2 - Math.atan2(-o.z, -o.x), rest: false, mats: [] };
      } else if (o.kind === 'keepaltar') {
        // (0.80) the Wishkeep's Hearth: a white-and-crimson altar with a fire that never goes out
        const altar = buildAltar(0xf2ece4);
        altar.position.set(o.x, 0, o.z);
        altar.scale.setScalar(1.25);
        const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.55), new THREE.MeshBasicMaterial({ color: 0xff5a4a }));
        flame.position.set(o.x, 2.9, o.z);
        flame.scale.y = 1.6;
        const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.3), new THREE.MeshBasicMaterial({ color: 0xfff2e0 }));
        core.position.set(o.x, 2.9, o.z);
        core.scale.y = 1.5;
        const light = new ProxyLight(0xff7a5a, 150, 22, 1.8);
        light.position.set(o.x, 3.4, o.z);
        const ring = new THREE.Mesh(this.ringGeo(), new THREE.MeshBasicMaterial({ color: 0xff3d4f, transparent: true, opacity: 0.6, depthWrite: false }));
        ring.scale.setScalar(2.6);
        ring.position.set(o.x, 0.06, o.z);
        g.add(altar, flame, core, light, ring);
        (this.keepFlames = this.keepFlames || []).push(flame, core);
        // (1.71.2) Ko Ko: "there is still drawn shapes for the hearth structure". Our own Hearth (models/t_hearth.glb): a stepped
        // white-and-crimson plinth with a bowl of embers; its fire is flame and ember particles rising from the bowl, the
        // drawn altar, flames and ring hidden once it is in
        this.placeProp('hearth', g, { x: o.x, z: o.z, h: 2.5, glow: 0.12, glowColor: 0xff7a4a, hide: [altar, flame, core, ring] }).then((m) => {
          if (!m) return;
          m.geometry.computeBoundingBox();
          this.hearthFire = { x: o.x, z: o.z, y: m.geometry.boundingBox.max.y * m.scale.y + 0.05, t: 0 };
        });
      } else if (o.kind === 'works') {
        // (0.82.1) the keep's works: the Mine (a mouth in the rock, timbered, star-glass glinting) and the Fields
        const d = new THREE.Group();
        d.position.set(o.x, 0, o.z);
        d.rotation.y = Math.atan2(-o.x, -o.z); // facing the Hearth
        const lit = [];
        if ((o.work || o.id) === 'mine') {
          const rock = new THREE.MeshStandardMaterial({ color: 0x6a6270, roughness: 0.95, flatShading: true });
          const mound = new THREE.Mesh(new THREE.DodecahedronGeometry(3.2, 0), rock);
          mound.scale.set(1.3, 0.75, 1);
          mound.position.set(0, 1.2, -2.2);
          mound.castShadow = mound.receiveShadow = true;
          const mouth = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.2, 1.2), new THREE.MeshBasicMaterial({ color: 0x0a0808 }));
          mouth.position.set(0, 1.1, 0.2);
          const timber = new THREE.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 0.9 });
          const pL = new THREE.Mesh(new THREE.BoxGeometry(0.25, 2.6, 0.25), timber), pR = pL.clone(), lin = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.3, 0.3), timber);
          pL.position.set(-1.05, 1.3, 0.85);
          pR.position.set(1.05, 1.3, 0.85);
          lin.position.set(0, 2.6, 0.85);
          const cart = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.6, 0.8), timber);
          cart.position.set(1.9, 0.5, 1.6);
          const prim = new THREE.Group();
          prim.add(mound, mouth, pL, pR, lin, cart);
          d.add(prim);
          // (0.99.3) the mine itself (KayKit, CC0): rock, timbers, rails; its body is solid (maps.js)
          // (1.71) Ko Ko: "remove all the drawn objects remaining ... The mines, fields": a mine of our own (models/t_mine.glb)
          // in place of the grey kit block and the drawn mound; its cart of star-glass comes with it
          const glints = [];
          this.placeProp('mine', d, { z: -2.8, w: 8.2, rot: 0, hide: [prim] }).then((m) => { if (m) for (const c of glints) c.visible = false; });
          const glass = new THREE.MeshStandardMaterial({ color: 0x9fe6ff, emissive: 0x4ab8ff, emissiveIntensity: 1.6 });
          for (let i = 0; i < 6; i++) {
            const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), glass);
            c.position.set(-1.8 + i * 0.7, 1.4 + (i % 3) * 0.6, -0.3 - (i % 2) * 0.8);
            c.scale.y = 1.8;
            d.add(c);
            lit.push(c);
            glints.push(c);
          }
          const cargo = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), glass);
          cargo.position.set(1.9, 0.95, 1.6);
          d.add(cargo);
          lit.push(cargo);
          glints.push(cargo);
        } else {
          const soil = new THREE.Mesh(new THREE.BoxGeometry(7, 0.12, 5), new THREE.MeshStandardMaterial({ color: 0x5a3e26, roughness: 1 }));
          soil.position.set(0, 0.06, -1.5);
          soil.receiveShadow = true;
          d.add(soil);
          const grain = new THREE.MeshStandardMaterial({ color: { fields2: 0xb8c05a, fields4: 0xe0c070 }[o.id] || 0xd8b05a, roughness: 0.8 });
          if (o.id === 'fields3') {
            // (0.88) the Orchard: apple trees in rows, and beehives
            const bark = new THREE.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 0.9 });
            const leaf = new THREE.MeshStandardMaterial({ color: 0x4a8a3a, roughness: 0.8, flatShading: true });
            const apple = new THREE.MeshStandardMaterial({ color: 0xd84a3a, roughness: 0.5 });
            const drawnTrees = [];
            // (1.70) the apple trees are a model of our own (models/t_fruittree.glb); the drawn ones stand in until it has loaded
            loadProp('fruittree').then((P) => {
              if (!P || !d.parent) return;
              const sc = 2.7 / Math.max(0.01, P.size.y); P.geometry.computeBoundingBox(); const b = P.geometry.boundingBox;
              for (let i = 0; i < 6; i++) {
                const m = new THREE.Mesh(P.geometry, P.material);
                m.scale.setScalar(sc * (0.92 + (i % 3) * 0.07)); m.rotation.y = i * 1.3;
                m.position.set(-2.4 + (i % 3) * 2.4, -b.min.y * sc, -3 + Math.floor(i / 3) * 2.4); m.castShadow = true;
                d.add(m);
              }
              for (const o of drawnTrees) o.visible = false;
            }).catch(() => {});
            for (let i = 0; i < 6; i++) {
              const tx = -2.4 + (i % 3) * 2.4, tz = -3 + Math.floor(i / 3) * 2.4;
              const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.2, 6), bark);
              trunk.position.set(tx, 0.6, tz);
              const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(0.95, 0), leaf);
              crown.position.set(tx, 1.7, tz);
              crown.castShadow = true;
              d.add(trunk, crown);
              drawnTrees.push(trunk, crown);
              lit.push(crown);
              for (let j = 0; j < 3; j++) {
                const ap = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 4), apple);
                ap.position.set(Math.cos(j * 2.1 + i) * 0.8, -0.2 + (j % 2) * 0.4, Math.sin(j * 2.1 + i) * 0.8); // (on its tree: they come with it)
                crown.add(ap);
              }
            }
            const hiveMat = new THREE.MeshStandardMaterial({ color: 0xd8a84a, roughness: 0.8 });
            for (let i = 0; i < 2; i++) {
              const hive = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 0.7, 8), hiveMat);
              hive.position.set(-1 + i * 2, 0.35, 0.9);
              d.add(hive);
              this.placeProp('beehive', d, { x: -1 + i * 2, z: 0.9, rot: i * 2.1, h: 0.95, hide: [hive] }); // (1.71)
            }
          } else {
            const rows = new THREE.Group();
            for (let r = 0; r < 5; r++) {
              const row = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.7, 0.45), grain);
              row.position.set(0, 0.45, -3.4 + r * 0.95);
              row.castShadow = true;
              rows.add(row);
            }
            d.add(rows);
            // (0.99.3) a field of standing grain (KayKit) in place of the rows
            // (1.71) Ko Ko: "The mines, fields": rows of standing wheat of our own (models/t_wheat.glb), many clumps as one draw,
            // on the tilled soil, in place of the flat kit patch and the drawn rows. Shown once the field is worked.
            loadProp('wheat').then((P) => {
              if (!P || !d.parent) return;
              const N = 5 * 9, sc = 1.0 / Math.max(0.01, P.size.y), im = new THREE.InstancedMesh(P.geometry, P.material, N), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), V = new THREE.Vector3();
              let i = 0;
              for (let r = 0; r < 5; r++) for (let c = 0; c < 9; c++) {
                const j = Math.sin(r * 12.9 + c * 78.2) * 43758.5, fr = j - Math.floor(j);
                V.set(-3.0 + c * 0.75 + (fr - 0.5) * 0.25, 0, -3.4 + r * 0.95 + (fr - 0.5) * 0.2); Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), fr * 6.28); S.setScalar(sc * (0.85 + fr * 0.3));
                im.setMatrixAt(i++, M.compose(V, Q, S));
              }
              im.castShadow = true; im.receiveShadow = true; im.visible = rows.visible;
              d.add(im);
              lit.push(im); rows.visible = false;
              const k = lit.indexOf(rows); if (k >= 0) lit.splice(k, 1);
            }).catch(() => {});
          }
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.2, 5), new THREE.MeshStandardMaterial({ color: 0x6b4a2e }));
          pole.position.set(2.9, 1.1, 0.9);
          const hat = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.35, 8), grain);
          hat.position.set(2.9, 2.3, 0.9);
          const arms = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.08), new THREE.MeshStandardMaterial({ color: 0x8a5a3a }));
          arms.position.set(2.9, 1.8, 0.9);
          d.add(pole, hat, arms);
          this.placeProp('scarecrow', d, { x: 2.9, z: 0.9, rot: Math.PI, h: 2.3, hide: [pole, hat, arms] }); // (1.71)
        }
        g.add(d);
        (this.worksViews = this.worksViews || []).push({ id: o.id, lit });
      } else if (o.kind === 'hall') {
        // (0.80) a class's hall in the Wishkeep: a banner in its colour before the door
        const color = { warrior: 0xc8463a, archer: 0x4a9a4a, mage: 0x4a6ad8, rogue: 0x8a4ac8 }[o.cls] || 0xd8c070;
        const wood = new THREE.MeshStandardMaterial({ color: 0x5a4030, roughness: 0.9 });
        const d = new THREE.Group();
        d.position.set(o.x, 0, o.z);
        d.rotation.y = Math.atan2(-o.x, -o.z);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 3.8, 6), wood);
        pole.position.y = 1.9;
        const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.8), new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide, roughness: 0.8 }));
        cloth.position.set(0, 2.6, 0.1);
        const trim = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.14), new THREE.MeshStandardMaterial({ color: 0xf2ece4, side: THREE.DoubleSide }));
        trim.position.set(0, 1.72, 0.11);
        const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), new THREE.MeshBasicMaterial({ color: 0xff3d4f }));
        cap.position.y = 3.9;
        d.add(pole, cloth, trim, cap);
        this.placeProp('banner', d, { h: 4.1, tint: color, tintBy: 0.8, hide: [pole, cloth, trim, cap] }); // (1.71) the hall's banner, our own model in its colour
        g.add(d);
        // (0.82.1) its tier: the cap and a ring at the hall's foot take the tier's colour
        const tierRing = new THREE.Mesh(this.ringGeo(), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
        tierRing.position.set(o.x * (17 / 12.4), 0.07, o.z * (17 / 12.4));
        tierRing.visible = false; // (1.71.3) Ko Ko: "remove the drawn circle around the lodge and 3 other building"
        tierRing.scale.setScalar(5);
        g.add(tierRing);
        (this.tierViews = this.tierViews || []).push({ id: o.cls, cap, ring: tierRing, tier: -1 });
      } else if (o.kind === 'tellingglass') {
        // (1.7) the Guild's Telling Glass: a stone plinth, a tall glass of pale sand, and in the sand a thin black
        // line of grains that stands upright and will not fall
        const tg = new THREE.Group();
        tg.position.set(o.x, 0, o.z);
        const stone = flat(0x8a8478);
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.82, 0.55, 10), stone);
        base.position.y = 0.275;
        const lip = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.66, 0.12, 10), stone);
        lip.position.y = 0.61;
        const sand = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.95, 16), new THREE.MeshStandardMaterial({ color: 0xe8d8b0, roughness: 0.95 }));
        sand.position.y = 0.67 + 0.475;
        const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 2.3, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0xcfe8ff, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false }));
        glass.position.y = 0.67 + 1.15;
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.035, 6, 20).rotateX(Math.PI / 2), flat(0xd8c07a));
        rim.position.y = 0.67 + 2.3;
        const line = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.7, 0.035), new THREE.MeshBasicMaterial({ color: 0x0a0810 }));
        line.position.set(0.08, 0.67 + 0.95 + 0.35, 0.05);
        for (const m of [base, lip, sand, rim]) m.castShadow = true;
        tg.add(base, lip, sand, glass, rim, line);
        g.add(tg);
        this.placeProp('glassbase', tg, { tint: 0xb8b0a0, tintBy: 0.25, hide: [base, lip] }); // (1.71.8) a stone foot from Quaternius's CC0 village kit
      } else if (o.kind === 'tower') {
        // (1.7) the crown's old watchtower on Lacuna's north ridge (KayKit)
        placeBuilding('tower_a_yellow', { x: o.x, z: o.z, rot: Math.atan2(-o.x, -o.z), fw: o.r * 2.3, fd: o.r * 2.3, turn: 0 }).then((b) => {
          if (b && this.exploreGroup === g) g.add(b);
        });
      } else if (o.kind === 'crack') {
        // (1.0) the Verge's crack in the air: a jagged tear of light, taller than a door, shards turning round it
        g.add((this.crackView = buildCrack(o)).group);
        if (o.id === 'echorift') for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2 + 0.2; this.placeProp('standingstone', g, { x: o.x + Math.cos(a) * 2.3, z: o.z + Math.sin(a) * 2.3, rot: Math.PI / 2 - a + (i % 2 ? 0.12 : -0.12), h: 1.7 + (i % 3) * 0.35, tint: 0x8a93a8, tintBy: 0.35 }); } // (2.68.0) Haven's old ring of stones
      } else if (o.kind === 'board') {
        const board = o.id === 'anvil' ? buildAnvil() : buildBoard({ dark: o.id === 'nightmares' }); // (1.71.8) its model darkens itself; (2.5.2) the anvil
        board.position.set(o.x, 0, o.z);
        board.rotation.y = Math.atan2(-o.x, -o.z);
        if (o.id === 'nightmares') {
          // (1.9.35) the Nightmare Board: black stone, a crimson glow, a sigil at its foot
          board.traverse((m) => {
            if (m.material && m.material.color) {
              m.material = m.material.clone();
              m.material.color.multiplyScalar(0.35);
              if (m.material.emissive) {
                m.material.emissive.set(0x8a1030);
                m.material.emissiveIntensity = 0.35;
              }
            }
          });
          // (1.13.8) a beacon instead of the pulsing ring: a crimson shaft of light you can see across town, a sigil of
          // gold and crimson rings turning over the board with shards circling it, and embers rising
          const fx = this.buildNmBeacon();
          board.add(fx.group);
          fx.x = o.x; fx.z = o.z;
          (this.nmBoardFx = this.nmBoardFx || []).push(fx);
        }
        g.add(board);
      } else if (o.kind === 'sign') {
        if (SIGNS[o.id] && SIGNS[o.id].rabbit) { this.placeProp('rabbit' + SIGNS[o.id].rabbit, g, { x: o.x, z: o.z, h: SIGNS[o.id].rabbit === 2 ? 0.72 : 0.95, rot: o.x > 0 ? -0.55 : 0.55 }); continue; } // (2.42.0) a snow rabbit: no light over it, so it is only found by looking
        // (0.56.4) a glimmer where the sign stood
        const gl = buildGlimmer();
        gl.position.set(o.x, 0, o.z);
        g.add(gl);
        const entry = { id: o.id, x: o.x, z: o.z, group: gl, parts: gl.userData.glimmer, phase: (o.x * 7.3 + o.z * 3.1) % 6.28, lit: 1, top: 1.35 };
        this.glimmers.push(entry);
        const S = glimmerStand(o.id); // (2.112.1) it stands as what it says it is, and the star's shard is a small light over it
        if (S) this.placeProp(S.p, gl, { h: S.h || 0, w: S.w || 0, rot: S.name === 'prints' ? (o.x * 1.7) % 6.28 : ((o.x * 0.37 + o.z * 0.61) % 0.7) - 0.35, tint: S.tint ?? null, tintBy: S.tintBy ?? 0.5, glow: S.glow || 0, glowColor: S.glowColor ?? null }).then((m) => { if (!m) return; entry.top = (S.h || 0.1) + 0.6; const P = entry.parts; P.shard.scale.setScalar(0.34); P.glow.scale.setScalar(0.5); });
      } else if (o.kind === 'well' && townStyle(map) && townStyle(map).well === 'fountain') {
        const f = fountain(o.x, o.z, o.r); // (1.8) Sunmere's fountain
        g.add(f);
        this.placeProp('fountain', f, { w: o.r * 2.24, hide: f.children.filter((c) => c.isMesh && c.material.isMeshStandardMaterial && !c.material.transparent) }); // (2.41.0) of laid stone; its water stays
        (this.fountains = this.fountains || []).push(f);
      } else if (o.kind === 'well') {
        const ring = new THREE.Mesh(new THREE.CylinderGeometry(o.r, o.r, 0.9, 10), flat(0x6a6d78));
        ring.position.set(o.x, 0.45, o.z);
        ring.castShadow = true;
        const water = new THREE.Mesh(new THREE.CircleGeometry(o.r * 0.78, 12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x3f8fb0 }));
        water.position.set(o.x, 0.92, o.z);
        g.add(ring, water);
        // (0.99.3) a proper well: stone, a roof, a bucket (KayKit)
        placeBuilding((townStyle(map) && townStyle(map).well) || 'well_blue', { x: o.x, z: o.z, rot: Math.atan2(-o.x, -o.z), fw: o.r * 2.3, fd: o.r * 2.3, turn: 0 }).then((b) => { // (1.8) Haven's is red-roofed
          if (!b || this.exploreGroup !== g) return;
          g.add(b);
          ring.visible = water.visible = false;
        });
      }
    }
    pickId = null;
    g.add = addToMap; // (1.81.2)

    if (houseList.length) {
      // (0.99.3) each house its own building (KayKit, CC0): Haven's tavern, chapel and mill, Bram's forge, the
      // keep's halls each their own, a buried city of many shapes (washed to sandstone). Until they arrive (or
      // if they cannot), the old ones.
      const oldProp = (list) =>
        propInstances(sandstone ? 'asterhouse' : 'cottage', list).then((mesh) => {
          if (!mesh || this.exploreGroup !== g) return false;
          if (drowned) {
            mesh.material = mesh.material.clone(); // its own copy: Asterfell above keeps its gold
            mesh.material.color.set(0x5a7a78);
          }
          g.add(mesh);
          return true;
        });
      const bram = map.id === 'town' ? NPCS.bram && NPCS.bram.at : OPENING_PLACES[map.id] ? OPENING_PLACES[map.id].bram : null; // (1.74.27) and in his yard; (2.33.0) and each class's teacher in theirs
      const smithy = bram ? houseList.reduce((b, h) => (!b || Math.hypot(h.x - bram[0], h.z - bram[1]) < Math.hypot(b.x - bram[0], b.z - bram[1]) ? h : b), null) : null;
      let home = 0, town = 0;
      const TS = townStyle(map); // (1.8) each town its own buildings
      const homes = (TS && TS.homes) || KEEP_HOMES;
      const townPick = TS && TS.set ? pickTownBuildings(TS, houseList.map((h) => ({ x: h.x, z: h.z })), bram || null) : null;
      const pick = houseList.map((h, i) => {
        if (h.o.building !== undefined) return h.o.building; // (1.85) the game chose it (sim/housefoot.js), so the walls are what it made solid
        if (h.o.hall) return KEEP_HALLS[h.o.hall] || null;
        if (h.o.castle) return 'castle_red'; // (1.9.33) a kingdom's castle
        if (h.o.cottage) return homes[home++ % homes.length];
        if (townPick) return townPick[i];
        if (sandstone) return CITY_SET[(i * 5) % CITY_SET.length]; // (no two the same side by side)
        if (h === smithy) return 'blacksmith_red';
        return TOWN_SET[town++ % TOWN_SET.length];
      });
      if (map.id === 'town' && festivalOn(Date.now(), this.festForce)) {
        // (1.9.4) the Frostlight Festival: lights strung round Haven's square and up to its middle
        const posts = map.obstacles.filter((o) => o.kind === 'brazier').sort((a, b) => Math.atan2(a.z, a.x) - Math.atan2(b.z, b.x));
        if (posts.length > 1) {
          const segs = posts.map((p, i) => { const q = posts[(i + 1) % posts.length]; return { a: [p.x, 3.0, p.z], b: [q.x, 3.0, q.z], sag: 0.7 }; });
          g.add(festLights(segs));
        }
      }
      if (TS && TS.set) {
        // (1.8) what hangs over the square and stands by the doors: bunting and flower beds (Sunmere), props
        const ring = houseList.map((h) => ({ x: h.x, z: h.z, hw: h.o.hw, hd: h.o.hd })).sort((a, b) => Math.atan2(a.z, a.x) - Math.atan2(b.z, b.x));
        if (TS.bunting) {
          // from lantern to lantern round the square, and from each lantern up to a pole over the fountain
          const posts = map.obstacles.filter((o) => o.kind === 'brazier').sort((a, b) => Math.atan2(a.z, a.x) - Math.atan2(b.z, b.x));
          const well = map.obstacles.find((o) => o.kind === 'well');
          const segs = posts.map((p, i) => { const q = posts[(i + 1) % posts.length]; return { a: [p.x, 3.1, p.z], b: [q.x, 3.1, q.z], sag: 0.8 }; });
          if (well) for (const p of posts) segs.push({ a: [p.x, 3.1, p.z], b: [well.x, 4.6, well.z], sag: 0.5 });
          g.add(bunting(segs, TS.bunting));
          if (well) {
            const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.6, 6), new THREE.MeshStandardMaterial({ color: 0xc8a050, roughness: 0.5, metalness: 0.5 }));
            pole.position.set(well.x, 3.4, well.z);
            g.add(pole);
          }
        }
        if (TS.flowers) g.add(flowerBeds(9.6, TS.flowers, map.portals.map((pt) => Math.atan2(pt.z, pt.x))));
        townProps(g, map.id, houseList.map((h) => h.o), bram || null, () => this.exploreGroup === g); // (1.9.24) laid out in sim/townprops.js
      }
      const tint = drowned ? 0x6a8a86 : sandstone ? 0xd8c098 : null;
      const mine = houseList.map((h, i) => (pick[i] ? placeBuilding(pick[i], { x: h.x, z: h.z, rot: h.rot, fw: h.sx, fd: h.sz, tint }) : Promise.resolve(null)));
      this.chimneys = [];
      Promise.all(mine).then((built) => {
        if (this.exploreGroup !== g) return;
        // (1.8) Haven's hearths: smoke from every other roof
        if (TS && TS.smoke) this.chimneys = built.filter((b, i) => b && (b.userData.flue ? i % 3 !== 1 : i % 2 === 0)).map((b) => ({ ...(b.userData.flue || { x: b.position.x, z: b.position.z, y: (b.userData.height || 5) * 0.92 }), t: Math.random() }));
        if (built.some((b, i) => pick[i] && !b)) return oldProp(houseList).then((ok) => ok && (houseFallback.visible = false)); // the pack did not come: the old ones
        built.forEach((b) => b && g.add(b));
        // (1.81.2) a hall's building, so a click on it (and only on it) opens the hall: pickInteractable
        built.forEach((b, i) => { if (b && houseList[i].o.hall && this.pickGroups) this.pickGroups.set('hallb_' + houseList[i].o.hall, [b]); });
        const rest = houseList.filter((h, i) => !pick[i]);
        if (!rest.length) return (houseFallback.visible = false);
        return oldProp(rest).then((ok) => ok && (houseFallback.visible = false));
      });
    }
    if (map.kingdom) {
      // (1.9.33) a kingdom's wall: stone all round its edge, open where each portal goes out, a tower either side
      const gaps = map.portals.map((pt) => Math.atan2(pt.z, pt.x));
      const RW = R + 1.6, seg = 4.2, n = Math.round((2 * Math.PI * RW) / seg), walls = [], towers = [];
      const gapAt = (a) => gaps.some((b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) < 6 / RW);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        if (gapAt(a)) continue;
        walls.push({ x: Math.cos(a) * RW, z: Math.sin(a) * RW, rot: -(a + Math.PI / 2), len: seg * 1.04 });
      }
      for (const b of gaps) for (const sd of [-1, 1]) {
        const a = b + sd * (7.5 / RW);
        towers.push({ x: Math.cos(a) * RW, z: Math.sin(a) * RW, rot: -a, len: 4.4 });
      }
      instanceBuilding('wall_straight', walls).then((w) => w && this.exploreGroup === g && g.add(w));
      instanceBuilding('wall_tower', towers).then((t) => t && this.exploreGroup === g && g.add(t));
    }
    // The Deep (0.54): each domain's own landmark, in a ring beyond its edge
    const DEEP_PROP = { deepash: 'ashspire', drowned: 'drownedarch', rootdeep: 'rootheart', choir: 'glasspillar', quiet: 'stillstone' };
    const SKY_PROP = { skyroad: 'skygate', answers: 'courtpillar', wants: 'wantaltar', zenith: 'zenithspire' }; // (0.64) Caelum's, by map
    if (SKY_PROP[map.id] && PROPS[SKY_PROP[map.id]]) DEEP_PROP[look] = SKY_PROP[map.id];
    if (DEEP_PROP[look] && PROPS[DEEP_PROP[look]]) {
      const ring = [];
      const n = 9;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + 0.2;
        const big = 5 + (i % 3) * 1.5;
        ring.push({ x: Math.cos(a) * (R + 5), z: Math.sin(a) * (R + 5), rot: -a, sx: big, sz: big }); // height follows the model's own shape
      }
      propInstances(DEEP_PROP[look], ring).then((mesh) => {
        if (mesh && this.exploreGroup === g) g.add(mesh);
      });
    }
    // The Keep's ruined towers stand along its walls (0.41).
    if (look === 'keep') {
      const towers = [];
      const n = 7;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + 0.35;
        towers.push({ x: Math.cos(a) * (R + 4.5), z: Math.sin(a) * (R + 4.5), rot: -a, sx: 6.2, sz: 6.2, sy: 10 + (i % 3) * 1.6 });
      }
      propInstances('tower', towers).then((mesh) => {
        if (mesh && this.exploreGroup === g) g.add(mesh);
      });
    }

    // The altar under each boss (0.33): its Remnant is called here while the boss is down ((2.53.0) once a day, for nothing).
    this.altarRunes = [];
    for (const sp of map.spawns || []) {
      if (!ENEMIES[sp.type] || !ENEMIES[sp.type].boss || map.id === 'rift') continue;
      const altar = buildAltar(look === 'caelum' ? 0xd8c494 : undefined, true); // (0.64) gold-white stone in Caelum; (1.9.38) low
      altar.position.set(sp.x, 0, sp.z);
      g.add(altar);
      this.altarRunes.push(altar.userData.rune);
    }

    // Portals to the neighbouring maps. (1.0) A beacon, as in MapleStory: a ring on the ground and a column of
    // light with rings rising up it, not a stone gate standing alone in a field. The old arch is the Way Down now.
    if (!(map.obstacles || []).some((o) => o.kind === 'crack')) this.crackView = null;
    this.hiddenWays = map.ways && map.ways.length ? buildWays(map.ways) : null; if (this.hiddenWays) g.add(this.hiddenWays.group); // (2.77.4)
    this.portalViews = [];
    this.worldCracks = [];
    for (const gate of map.portals) {
      // (1.8) between the worlds (Lacuna and the Verge): a violet beacon, with the tear itself standing in it
      const other = !!(MAPS[map.id] && MAPS[gate.to] && !!MAPS[map.id].lacuna !== !!MAPS[gate.to].lacuna);
      const v = buildBeacon(this.ringGeo(), other);
      v.group.position.set(gate.x, 0, gate.z);
      g.add(v.group);
      this.portalViews.push({ ...v, gate });
      if (other) {
        const d = Math.hypot(gate.x, gate.z) || 1;
        const cv = buildCrack({ x: gate.x + (gate.x / d) * 1.6, z: gate.z + (gate.z / d) * 1.6 });
        cv.setOpen(false); // (the void side: what lies beyond is the old world)
        g.add(cv.group);
        this.worldCracks.push(cv);
      }
    }
    // (1.0) The Verge's crossings: the Way Down (the old stone arch, a dark veil) and the Way Up (a white stair
    // to a ring of gold)
    this.crossViews = [];
    for (const c of map.crossings || []) {
      const v = c.kind === 'deep' ? buildWayDown(this.ringGeo(), (mesh) => this.exploreGroup === g && mesh) : buildWayUp(this.ringGeo());
      v.group.position.set(c.x, 0, c.z);
      v.group.rotation.y = Math.atan2(c.x, c.z) + Math.PI; // facing the middle of the map
      g.add(v.group);
      this.crossViews.push({ ...v, gate: c });
    }
    // The Waygate in town (0.61): a round dais, four gold-veined obelisks, and a ring of light that turns
    // above it (faster, lower and brighter while it carries you off).
    this.wayView = null;
    if (map.waygate) {
      const wg = map.waygate;
      const gate = new THREE.Group();
      const gold = new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.85, depthWrite: false });
      const pad = new THREE.Mesh(this.ringGeo(), gold);
      pad.scale.setScalar(wg.r);
      pad.position.y = 0.2;
      const dais = new THREE.Mesh(new THREE.CylinderGeometry(wg.r + 0.5, wg.r + 0.75, 0.18, 32), new THREE.MeshStandardMaterial({ color: 0x4f4a44, roughness: 0.95 }));
      dais.position.y = 0.09;
      dais.receiveShadow = true;
      const disc = new THREE.Mesh(new THREE.CircleGeometry(wg.r * 0.85, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffb84a, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false }));
      disc.position.y = 0.19;
      gate.add(dais, disc, pad);
      const obeliskMat = new THREE.MeshStandardMaterial({ color: 0x5d564c, roughness: 0.8, emissive: 0xffb84a, emissiveIntensity: 0.12 });
      const caps = [];
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const ob = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.3, 2.6, 4), obeliskMat);
        ob.position.set(Math.cos(a) * (wg.r + 0.35), 1.48, Math.sin(a) * (wg.r + 0.35));
        ob.castShadow = true;
        const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), new THREE.MeshBasicMaterial({ color: 0xffe2a0 }));
        cap.position.set(ob.position.x, 3.0, ob.position.z);
        caps.push(cap);
        gate.add(ob, cap);
        ob.userData.drawn = cap.userData.drawn = true;
      }
      // (1.70) Ko Ko: "removing drawn terrains. the most obvious are the wishkeep objects like the orchard and the waygate".
      // The gate is the stone arch made for it (models/env_waygate.glb), standing over the pad; the four drawn obelisks
      // and their caps go once it is in. The gold pad stays: it is what shrinks as the gate carries you.
      // (1.71) Ko Ko: "the waygate looks ugly, can you make an actual magic teleportation circle". The arch is retired: a
      // circle of carved stone set into the ground (models/t_tpcircle.glb), its runes lit from within and breathing,
      // light motes rising off it, and a column of light when it carries you. The turning rings over it are gone.
      dais.userData.drawn = true;
      this.wayCircle = null;
      this.placeProp('tpcircle', gate, { y: 0.02, w: 2 * wg.r + 2.4, glow: 0.3, glowColor: 0x4aa8ff, hide: gate.children.filter((o) => o.userData.drawn) }).then((m) => {
        if (!m) return;
        this.wayCircle = m;
        m.scale.y *= 0.35; // set into the ground: you stand in the circle, not on a drum
        halo.visible = halo2.visible = false;
        pad.material.color.set(0x9fe6ff); disc.material.color.set(0x5ab8ff);
      });
      const halo = new THREE.Mesh(new THREE.TorusGeometry(wg.r * 0.7, 0.07, 8, 40), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
      halo.rotation.x = Math.PI / 2;
      halo.position.y = 2.2;
      const halo2 = new THREE.Mesh(new THREE.TorusGeometry(wg.r * 0.45, 0.05, 8, 32), halo.material);
      halo2.rotation.x = Math.PI / 2;
      halo2.position.y = 2.6;
      gate.add(halo, halo2);
      gate.position.set(wg.x, 0, wg.z);
      g.add(gate);
      this.wayView = { gate, pad, disc, wg, halo, halo2, caps };
    }
    // Waystones out in the world (0.61): a carved pillar with a turning crystal over it and a band of
    // runes that breathes; the pad shrinks as it carries you.
    this.stoneViews = [];
    for (const ws of map.waystones || []) {
      const stone = new THREE.Group();
      const pad = new THREE.Mesh(this.ringGeo(), new THREE.MeshBasicMaterial({ color: 0x9fe6ff, transparent: true, opacity: 0.75, depthWrite: false }));
      pad.scale.setScalar(ws.r);
      pad.position.y = 0.06;
      const disc = new THREE.Mesh(new THREE.CircleGeometry(ws.r * 0.85, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x7fd8ff, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false }));
      disc.position.y = 0.05;
      const px = (ws.side || 1) * (ws.r + 0.55); // (1.9.38) the side the game made solid
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 0.3, 8), new THREE.MeshStandardMaterial({ color: 0x4d5562, roughness: 0.9 }));
      base.position.set(px, 0.15, 0);
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 2.3, 6), new THREE.MeshStandardMaterial({ color: 0x5c6a7a, roughness: 0.8, emissive: 0x3aa9ff, emissiveIntensity: 0.2 }));
      pillar.position.set(px, 1.45, 0);
      pillar.castShadow = true;
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.05, 6, 20), new THREE.MeshBasicMaterial({ color: 0x9fe7ff, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
      band.rotation.x = Math.PI / 2;
      band.position.set(px, 1.7, 0);
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), new THREE.MeshBasicMaterial({ color: 0xbff2ff }));
      crystal.scale.y = 1.6;
      crystal.position.set(px, 3.05, 0);
      stone.add(pad, disc, base, pillar, band, crystal);
      // (1.71) Ko Ko: "way stones also should have proper model instead of drawn": a carved standing stone of our own
      this.placeProp('waystone', stone, { x: px, h: 3.3, rot: -Math.PI / 2 * (ws.side || 1), glow: 0.6, glowColor: 0x7fd0ff, hide: [base, pillar, band, crystal] });
      stone.position.set(ws.x, 0, ws.z);
      g.add(stone);
      this.stoneViews.push({ ws, pad, disc, band, crystal });
    }

    // Ground cover (0.34): grass tufts that sway, and pebbles or rubble. One draw call each.
    const area = Math.PI * R * R;
    const nGrass = Math.min(9000, Math.round((area / 3.2) * Q.grass * (GP.sparse ?? 1)));
    if (nGrass > 0) {
      const spots = scatterSpots(map, nGrass, map.id.length * 7919 + 3).filter(([x, z]) => {
        const k = mask.sample(x, z);
        return k.pool < 0.3 && k.path < 0.55;
      });
      // in sectors, so the tufts off-screen are skipped whole (0.41)
      const tuftGeo = tuftGeometry(look);
      const tuftMat = swayMaterial(this.windClock, GP.caps ? { emissive: new THREE.Color(GP.grass[1]).multiplyScalar(0.05) } : {});
      // Ground cover writes no depth, so attack telegraphs on the ground always show through it.
      tuftMat.depthWrite = false;
      const tint = new THREE.Color();
      for (const part of bySector(spots, 22)) {
        const tufts = new THREE.InstancedMesh(tuftGeo, tuftMat, part.length);
        part.forEach(([x, z, a, b], n) => {
          d.position.set(x, 0, z);
          d.rotation.set(0, a * 6.28, 0);
          d.scale.setScalar(0.7 + b * 0.9);
          d.updateMatrix();
          tufts.setMatrixAt(n, d.matrix);
          const v = 0.75 + a * 0.4;
          tufts.setColorAt(n, tint.setRGB(v, v, v * (0.9 + b * 0.2)));
        });
        tufts.receiveShadow = true;
        tufts.computeBoundingSphere();
        g.add(tufts);
      }
    }
    const nPebbles = Math.min(2600, Math.round((area / 14) * Q.pebbles * (GP.pebbles ?? 1)));
    if (nPebbles > 0) {
      const spots = scatterSpots(map, nPebbles, map.id.length * 104729 + 11, { minGap: 0.1 }).filter(([x, z]) => mask.sample(x, z).pool < 0.3);
      const pebGeo = pebbleGeometry(look, T.rock);
      const pebMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
      pebMat.depthWrite = false; // (see the grass)
      for (const part of bySector(spots, 22)) {
        const pm = new THREE.InstancedMesh(pebGeo, pebMat, part.length);
        part.forEach(([x, z, a, b], n) => {
          const sz = (GP.debris === 'rubble' ? 0.14 : 0.08) + a * a * 0.28;
          d.position.set(x, sz * 0.15, z);
          d.rotation.set(b * 0.6, a * 6.28, 0);
          d.scale.set(sz, sz, sz * (0.8 + b * 0.5));
          d.updateMatrix();
          pm.setMatrixAt(n, d.matrix);
        });
        pm.receiveShadow = true;
        pm.computeBoundingSphere();
        g.add(pm);
      }
    }
    // Drifting motes: pollen, embers, snow, spores.
    this.motes = buildMotes(look, Q.motes);
    g.add(this.motes.points);
    this.flutter = map.battle ? null /* (2.118.0) one sat on Ned as he lay there */ : buildButterflies(look, this.quality); // (2.14.13) butterflies over the day's woods and meadows
    if (this.flutter) g.add(this.flutter.mesh);
    // (1.9.4) snow over the towns while the Frostlight Festival is on
    this.festSnow = map.theme === 'town' && !map.dream && look !== 'frost' && festivalOn(Date.now(), this.festForce) && (this.festForce != null || festivalAt(Date.now()).snow) ? buildMotes('snowfall', Math.round(Q.motes * 2)) : null;
    if (this.festSnow && this.flutter) { g.remove(this.flutter.mesh); this.flutter.mesh.dispose(); this.flutter = null; } // (2.42.0) no butterflies in the snow
    SNOW.value = this.festSnow || look === 'frost' ? 1 : 0; // (2.40.0) and lying on the roofs
    if (this.festSnow) g.add(this.festSnow.points);
    // Weather (0.41): rain and lightning over Stormspire.
    this.rain = look === 'storm' ? buildRain(Math.round(Q.motes * 2.5)) : null;
    if (this.rain) g.add(this.rain.lines);
    this.lightning = look === 'storm' ? { t: 4, flash: 0 } : null;
    this.setEnvironment('explore');
    this.keepShaders(); // (1.50) nothing compiles in the middle of a fight
    if (map.dress) this.dressDream(map.dress); // (2.114.0) a battle's gate and wall (sim/battles.js)
  }

  /**
   * (1.50) Ko Ko: "there are lag spikes when players first kill enemies when entering a new map ... No lagging should
   * occur at all after loading the map". Measured (the first kill on a fresh map): one shader program compiled in that
   * frame, and thrown away again once the loot was gone, so the next first drop compiled it afresh. Three.js keeps a
   * program only while some material uses it, and loot, flashes and rings make their materials when they appear.
   * So: one tiny mesh for each kind of such material lives under the ground for good (it is never drawn), and the whole
   * scene's programs are compiled here, while the map is still loading.
   */
  /**
   * (1.52) Draw the whole scene once, small and unseen, with nothing left out for being off screen: every mesh's
   * buffers and every picture go to the graphics card now, behind the loading screen, instead of in the frame an
   * enemy or a tree first comes into view (which was a hitch each time).
   */
  /**
   * (1.71) Stand one of our models (props.js) in `parent`: scaled to a height `h` or a width `w`, its foot on the ground
   * at (x, y, z), turned by `rot`; `tint` lerps its colour; `hide` are the drawn parts it replaces (hidden once it is in).
   * `alive()` false: the place was rebuilt meanwhile, nothing is added. Resolves with the mesh (or null).
   */
  /** (2.41.0) A lamp's light: a small bright heart and the glow about it. */
  glowIn(g, x, y, z, r, halo, color = 0xffc070) {
    const core = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.8) }));
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color, opacity: 0.55 }));
    core.position.set(x, y, z); s.position.set(x, y, z); s.scale.setScalar(halo);
    g.add(core, s);
  }
  placeProp(name, parent, { x = 0, y = 0, z = 0, rot = 0, h = 0, w = 0, tint = null, tintBy = 0.5, glow = 0, glowColor = null, hide = [], ice = false, alive = () => !!parent.parent } = {}) {
    return loadProp(name).then((P) => {
      if (!P || !alive()) return null;
      const sc = h ? h / Math.max(0.01, P.size.y) : w ? w / Math.max(0.01, P.size.x, P.size.z) : 1;
      let mat = P.material;
      if (tint != null || glow) {
        mat = P.material.clone();
        if (tint != null) mat.color = (mat.color || new THREE.Color(1, 1, 1)).clone().lerp(new THREE.Color(tint), tintBy);
        if (glow && mat.emissive) { mat.emissive.set(glowColor != null ? glowColor : 0xffffff); mat.emissiveIntensity = glow; if (mat.map && !mat.emissiveMap) mat.emissiveMap = mat.map; }
      }
      if (ice) mat = skillIce(P); // (2.21.0) a skill's ice: pale and lit from inside (render/vfx.js)
      const m = new THREE.Mesh(P.geometry, mat);
      m.scale.setScalar(sc); m.position.set(x, y, z); m.rotation.y = rot;
      m.castShadow = true; m.receiveShadow = true;
      parent.add(m);
      for (const o of hide) if (o) o.visible = false;
      return m;
    }).catch(() => null);
  }

  /**
   * (1.71.4) A fish's shadow under the water: the outline of its own picture (ui/fishart.js), dark and soft-edged, as a
   * texture (made once a kind). Its nose is at the left of the texture.
   */
  fishShadowTex(id) {
    const C = (this.fishShadows = this.fishShadows || new Map());
    if (C.has(id)) return C.get(id);
    const cv = document.createElement('canvas'); cv.width = 240; cv.height = 140;
    const tex = new THREE.CanvasTexture(cv); tex.userData.keep = true;
    C.set(id, tex);
    try {
      const svg = fishSvg(id).replace(/<rect width="240" height="140"[^>]*\/>/, '').replace(/<path d="M30 0L70 0[^>]*\/>/, '').replace(/<circle[^>]*stroke="#cfe8ff"[^>]*\/>/g, '');
      const img = new Image();
      img.onload = () => {
        const g = cv.getContext('2d'), tmp = document.createElement('canvas'); tmp.width = 240; tmp.height = 140;
        const t2 = tmp.getContext('2d'); t2.drawImage(img, 0, 0, 240, 140); t2.globalCompositeOperation = 'source-in'; t2.fillStyle = '#04101a'; t2.fillRect(0, 0, 240, 140);
        g.clearRect(0, 0, 240, 140); g.filter = 'blur(3px)'; g.drawImage(tmp, 0, 0); g.filter = 'none';
        tex.needsUpdate = true;
      };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    } catch { /* no shadow picture: an empty one */ }
    return tex;
  }

  /** (1.70.2) What the scene is really drawn into: a render target with post-processing on (High), the canvas without. Programs differ between the two. */
  drawInto() {
    return this.post ? this.warmRT || (this.warmRT = new THREE.WebGLRenderTarget(64, 64)) : null;
  }

  warmDraw() {
    const changed = [];
    try {
      const rt = this.warmRT || (this.warmRT = new THREE.WebGLRenderTarget(64, 64));
      this.scene.traverse((o) => { if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.frustumCulled) { o.frustumCulled = false; changed.push(o); } });
      const prev = this.renderer.getRenderTarget();
      this.renderer.setRenderTarget(rt);
      this.renderer.render(this.scene, this.camera);
      this.renderer.setRenderTarget(prev);
    } catch { /* a lost context: frames will send things as they always did */ }
    for (const o of changed) o.frustumCulled = true;
  }

  keepShaders() {
    if (!this.keepers) {
      const g = (this.keepers = new THREE.Group());
      g.name = 'shader-keepers';
      g.position.y = -500;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.01, 0, 0, 0, 0.01, 0], 3));
      geo.userData.keep = true;
      const keep = (m) => { m.userData.shared = true; const mesh = new THREE.Mesh(geo, m); g.add(mesh); };
      for (const side of [THREE.FrontSide, THREE.DoubleSide]) {
        keep(new THREE.MeshBasicMaterial({ color: 0xffffff, side })); // a loot gem
        keep(new THREE.MeshBasicMaterial({ color: 0xffffff, side, transparent: true, opacity: 0.5, depthWrite: false })); // a ring on the ground
        keep(new THREE.MeshBasicMaterial({ color: 0xffffff, side, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })); // a beam, a flash
      }
      const cv = document.createElement('canvas'); cv.width = cv.height = 2;
      const tex = new THREE.CanvasTexture(cv); tex.userData.keep = true;
      for (const side of [THREE.FrontSide, THREE.DoubleSide]) keep(new THREE.MeshBasicMaterial({ map: tex, side, transparent: true, depthWrite: false })); // a painted mark
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })); sp.material.userData.shared = true; sp.scale.setScalar(0.01); g.add(sp); // a number, a name
      // (1.53) the game's own effect shaders, once, far under the ground and behind the first loading screen: an enemy's
      // warning on the ground, a sword's arc, a slash, a shockwave, a mark, a dome. Measured (tools/perf/enter.py): these
      // were compiled in the middle of the first fight on every map, each a hitch.
      keep(crescentMat(0xff2418, 0)); keep(windMat()); keep(wellMat()); // (2.46.0)
      keep(teleMaterial(0, 0)); keep(teleMaterial(1, 0));
      const V = this.vfx, far = { x: 0, z: 0, y: -500, dur: 0.05 };
      for (const fire of [() => V.arc(far), () => V.slash({ x0: 0, z0: 0, x1: 1, z1: 0, y: -500, dur: 0.05 }), () => V.ring(far), () => V.ring({ ...far, flat: false }), () => V.decal({ x: 0, z: 0, size: 0.01, dur: 0.05 }), () => V.dome({ x: 0, z: 0, radius: 0.01, dur: 0.05 }), () => V.seam({ x0: 0, z0: 0, x1: 0.3, z1: 0, width: 0.01, dur: 0.05, alpha: 0 }), () => V.patch({ x: 0, z: 0, radius: 0.01, dur: 0.05, alpha: 0 }), () => { const rb = V.ribbon({ n: 2 }); if (rb && rb.mesh) rb.mesh.position.y = -500; if (rb && rb.dispose) setTimeout(() => rb.dispose(), 400); }]) { try { fire(); } catch (err) { (this.warmErrs || (this.warmErrs = [])).push(String(err)); /* an effect that will not start here compiles when it is first used, as before */ } }
    }
    if (this.keepers.parent !== this.scene) this.scene.add(this.keepers);
    try { if (this.renderer && this.renderer.compile && this.camera) { const prev = this.renderer.getRenderTarget(), into = this.drawInto(); if (into !== prev) this.renderer.setRenderTarget(into); try { this.renderer.compile(this.scene, this.camera); } finally { if (into !== prev) this.renderer.setRenderTarget(prev); } } } catch { /* a lost context: the frame will compile as it always did */ }
    this.pinPrograms();
  }

  /**
   * (1.56) Ley Walk, seen. Ko Ko: "laywalk should sink into the ground (actually change the model, like shadowdancer
   * ulti)". The hero's body sinks out of sight in a quarter of a second; what travels is a pool of ley light on the
   * ground (a dark heart, a bright rim that turns, motes rising from it), and at the end the body rises out of it.
   */
  leyPool(world, dt) {
    const S = this.leySunk, H = this.hero && this.hero.group;
    if (!S || !H) { if (this.leyPoolG) this.leyPoolG.visible = false; if (this.leyReachG) this.leyReachG.visible = false; return; }
    if (!this.leyPoolG) {
      const g = (this.leyPoolG = new THREE.Group());
      const hm = wellMat(), heart = new THREE.Mesh(new THREE.PlaneGeometry(3, 3, 16, 16).rotateX(-Math.PI / 2), hm);
      heart.position.y = 0.08; heart.renderOrder = 3; hm.userData.shared = true; heart.onBeforeRender = () => { hm.uniforms.uT.value = this.time; };
      g.add(heart); g.userData = { heart };
      this.scene.add(g);
      // (2.34.0) Undertow: where the Breach will reach if she came up now, growing as she stays under (Ko Ko: "her lay
      // spells should be easy to see and have good QoLs"): a bright edge and a faint floor, its own size (not the pool's)
      const reach = (this.leyReachG = new THREE.Group());
      // (2.46.0) the current running round under the ground, bright at its rim: it was a white hoop round a grey plate
      const wm = windMat(0xb088ff, 0x5a2ad8), edge = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.1, 24, 24).rotateX(-Math.PI / 2), wm);
      edge.position.y = 0.07; edge.renderOrder = 2; wm.userData.shared = true; edge.onBeforeRender = () => { wm.uniforms.uT.value = this.time * 1.6; };
      reach.add(edge); reach.userData = { edge }; reach.visible = false;
      this.scene.add(reach);
    }
    const G = this.leyPoolG, U = G.userData, p = world.player;
    S.t += dt;
    if (S.up > 0) S.up += dt;
    if (!S.up && (S.t > S.dur + 0.6 || p.dead)) S.up = 0.001; // (the end's own event was missed: surface anyway)
    const down = Math.min(1, S.t / 0.25), rise = S.up > 0 ? Math.min(1, S.up / 0.22) : 0;
    const under = down * (1 - rise); // 0: standing, 1: wholly under
    H.visible = H.visible && under < 0.98;
    H.scale.y = Math.max(0.02, 1 - under);
    H.position.y -= under * 0.25;
    G.visible = under > 0.02;
    G.position.set(H.position.x, 0, H.position.z);
    const r = 1.15 * (0.35 + 0.65 * under) * (1 + 0.05 * Math.sin(S.t * 9));
    G.scale.set(r, 1, r);
    U.heart.material.uniforms.uA.value = under;
    if (under > 0.5 && (S.mote = (S.mote || 0) - dt) <= 0) { S.mote = 0.05; this.vfx.emit({ x: H.position.x + (Math.random() - 0.5) * 1.6, y: 0.15, z: H.position.z + (Math.random() - 0.5) * 1.6, n: 1, frame: 8, color: 0xffffff, color2: 0xb48cff, size: 0.14, life: 0.7, up: 2.2, speed: 0.2 }); }
    { // (2.34.0) the Breach's reach now, from the game's own numbers (p.sigWalk: its radius, and how long she has been under)
      const W = p.sigWalk, RG = this.leyReachG;
      RG.visible = !!W && under > 0.5;
      if (RG.visible) {
        const dur = W.dur || S.dur, k = Math.max(0, Math.min(1, (dur - Math.max(0, W.t)) / dur));
        const rr = W.radius * (1 + (SIG.leywalk.grow - 1) * k) * (p.inLey ? SIG_BIND.leyErupt : 1);
        RG.position.set(H.position.x, 0, H.position.z);
        RG.scale.set(rr, 1, rr);
        RG.userData.edge.material.uniforms.uA.value = 0.55 + 0.4 * k + 0.06 * Math.sin(S.t * 10);
      }
    }
    if (rise >= 1) { H.scale.y = 1; G.visible = false; this.leyReachG.visible = false; this.leySunk = null; }
  }

  /** (1.55) A chain reaction's light: rings where it bursts, a small dragon of light to each enemy it leaps to. */
  chainFx(ev) {
    const TONE = { pyromancer: [0xff8a2a, 0xff3a10], frostbinder: [0x9fe0ff, 0xeaffff], whalesinger: [0xd0f8ff, 0x3aa8d8], soulstitcher: [0xffb0c0, 0xc03058], dawnwing: [0xfff0b8, 0xffa830], leymage: [0xc8a4ff, 0x7a4ae0], berserker: [0xff4a4a, 0xa01020], windrunner: [0xbfffe6, 0x5ad0b0], samurai: [0xdfe8ff, 0x8fa8ff], bulwark: [0xffe9a8, 0xffb84a], grovekeeper: [0x9fe39a, 0x3fa860], assassin: [0xd8b8ff, 0x6a3ab0], shadowdancer: [0xb9c8ff, 0x5a6aff], corsair: [0xffd98a, 0xff9a3a] }[ev.spec] || [0xffc23a, 0xff7a2a]; // (1.56) each kit's own light
    const V = this.vfx, gold = TONE[0], hot = TONE[1];
    try {
      V.ring({ x: ev.x, z: ev.z, r0: 0.3, r1: ev.radius || 2.2, color: ev.big ? hot : gold, dur: ev.big ? 0.55 : 0.35, thick: ev.big ? 0.16 : 0.1 });
      if (ev.big) { V.ring({ x: ev.x, z: ev.z, r0: 0.6, r1: (ev.radius || 5) * 0.6, color: 0xfff1c4, dur: 0.4, thick: 0.08 }); this.burst(ev.x, 1.2, ev.z, { count: 26, color: hot, speed: 9, up: 4, life: 0.6, size: 0.7 }); }
      else this.burst(ev.x, 1.2, ev.z, { count: 8, color: gold, speed: 4, up: 3, life: 0.4, size: 0.5 });
      // (1.70) Ko Ko: "I would like more interesting and unique chain effects". Every reaction had the same ring and
      // burst in its kit's colour. Each kit's reactions now also leave something only that kit leaves.
      { const x = ev.x, z = ev.z, R0 = ev.radius || 2.4, big = !!ev.big;
        switch (ev.spec) {
          case 'pyromancer': V.impact({ x, z, radius: R0 * (big ? 1 : 0.7), color: gold, color2: hot, kind: 'scorch', dust: false }); if (big) V.meteor({ x, z, delay: 0.05, radius: R0 * 0.8, color: gold, color2: hot, scale: 0.6 }); break;
          case 'frostbinder': V.iceSpikes({ x, z, radius: Math.min(4, R0 * 0.8), n: big ? 12 : 6, dur: 1.0 }); V.decal({ x, z, kind: 'frost', size: R0 * 1.6, color: 0xdff6ff, dur: 1.4 }); break;
          case 'leymage': V.decal({ x, z, kind: 'rune', size: R0 * (ev.big ? 1.5 : 1.05), color: 0x9a7cff, dur: ev.big ? 0.9 : 0.45, spin: 2.5, alpha: ev.big ? 0.8 : 0.4 }); if (ev.big) V.decal({ x, z, kind: 'sigil', size: R0 * 0.9, color: 0xd8c8ff, dur: 0.6, spin: -3, alpha: 0.6 }); break; // (2.90.0) violet and quieter: white rings on every foe hid the fight
          case 'berserker': for (let i = 0; i < (big ? 5 : 3); i++) { const a = (i / (big ? 5 : 3)) * Math.PI * 2 + (ev.x + ev.z); V.slash({ x0: x, z0: z, x1: x + Math.cos(a) * R0, z1: z + Math.sin(a) * R0, y: 0.9, width: 0.7, color: 0xffd0c0, color2: 0xc01a10, dur: 0.35, draw: 0.1 }); } V.decal({ x, z, kind: 'crack', size: R0 * 1.3, color: 0xff3a1a, dur: 1.2 }); break;
          case 'windrunner': V.cyclone({ x, z, radius: Math.min(4.5, R0), dur: big ? 1.4 : 0.8, color: 0xc8ffe8 }); break;
          case 'samurai': for (const a of [0.6, -0.6, 2.2, -2.2].slice(0, big ? 4 : 2)) V.slash({ x0: x - Math.cos(a) * R0 * 0.8, z0: z - Math.sin(a) * R0 * 0.8, x1: x + Math.cos(a) * R0 * 0.8, z1: z + Math.sin(a) * R0 * 0.8, y: 1.1, width: 0.5, color: 0xffffff, color2: 0x8fa8ff, dur: 0.3, draw: 0.05 }); break;
          case 'bulwark': V.dome({ x, z, radius: Math.min(4, R0 * 0.8), dur: big ? 1.1 : 0.6, color: 0xffe9a8 }); V.decal({ x, z, kind: 'sun', size: R0 * 1.5, color: 0xffd24a, dur: 0.9, spin: 0.8 }); break;
          case 'sharpshooter': V.decal({ x, z, kind: 'sigil', size: R0 * 1.2, color: gold, dur: 0.7, spin: 2 }); break;
          case 'grovekeeper': V.decal({ x, z, kind: 'crack', size: R0 * 1.4, color: 0x7ac04a, dur: 1.3 }); V.emit({ x, y: 0.6, z, n: big ? 26 : 12, frame: 11, color: 0x9ad04a, size: 0.3, life: 0.9, speed: 5, up: 4, drag: 2 }); break;
          case 'assassin': V.inkPool({ x, z, dur: big ? 1.4 : 0.9, radius: Math.min(3, R0 * 0.7) }); break;
          case 'shadowdancer': V.inkPool({ x, z, dur: 0.8, radius: Math.min(2.4, R0 * 0.5) }); for (const a of [0.8, -0.8]) V.slash({ x0: x - Math.cos(a) * R0 * 0.7, z0: z - Math.sin(a) * R0 * 0.7, x1: x + Math.cos(a) * R0 * 0.7, z1: z + Math.sin(a) * R0 * 0.7, y: 1.2, width: 0.5, color: 0xf0d8ff, color2: 0x8a3ad0, dur: 0.3, draw: 0.06 }); break;
          case 'corsair': V.impact({ x, z, radius: R0 * 0.7, color: 0xffc04a, color2: 0xff5a1a, kind: 'scorch', dust: true }); V.emit({ x, y: 1, z, n: big ? 24 : 12, frame: 1, color: 0xffd08a, size: 0.22, life: 0.5, speed: 9, up: 4, drag: 3 }); break;
          default: break;
        } }
      for (const [tx, tz] of ev.to || []) { if (ev.spec === 'sharpshooter') V.dragon({ x: ev.x, z: ev.z, tx, tz, y: 1.4, color: gold, color2: hot, speed: 46, scale: 0.45, len: 12 }); else { V.slash({ x0: ev.x, z0: ev.z, x1: tx, z1: tz, y: 1.2, width: 0.5, color: 0xffffff, color2: gold, dur: 0.35 }); V.ring({ x: tx, z: tz, r0: 0.2, r1: 1.6, color: gold, dur: 0.3 }); } }
    } catch { /* an effect is never worth a frame */ }
  }

  /**
   * (1.53) Ko Ko: "game still lags a little when entering new maps." Measured: three's renderer throws a shader program
   * away when the last material using it is disposed (an effect ends, an old map is cleared), and compiles it again
   * the next time one is made: in the first fight on each new map, and again and again within one. Every program is
   * now kept once made (one more use counted, so its count never reaches nothing): each is compiled once a session.
   */
  pinPrograms() {
    const list = this.renderer && this.renderer.info && this.renderer.info.programs;
    if (!list) return;
    for (let i = 0; i < list.length; i++) { const q = list[i]; if (!q.awPinned) { q.awPinned = true; q.usedTimes++; } }
  }

  /**
   * (1.64) The nature kit has arrived after this map's land was built from the drawn species: build the land again
   * with the models. (The kit is fetched as the page opens, so this is for a first map entered within a second or two.)
   */
  refreshBiome() {
    const old = this.biome && this.biome.group;
    if (!old || !old.parent || !this.mapRef || old.userData.kit || this.quality === 'lowest') return;
    const nb = buildBiome(this.mapRef, { quality: this.quality, mats: this.biomeMats(this.look), fishing: poolsOf(this.mapRef, this.mapRef.radius) });
    old.parent.add(nb.group);
    old.parent.remove(old);
    old.traverse((o) => { if (o.isInstancedMesh) { o.geometry.dispose(); o.dispose(); } });
    this.biome.group = nb.group;
  }

  /** The shared materials for a land's plants and stones (0.41): crystals and spores give off light. */
  biomeMats(look) {
    const m = biomeMaterials(this.quality);
    const T = MAP_THEMES[look] || MAP_THEMES.forest;
    // bright daylight washes leaves out: the sunny lands' plants are painted a little deeper
    if (T.deep) { m.solid.color.setScalar(T.deep); if (m.kit) for (const k in m.kit) m.kit[k].color.setScalar(T.deep); }
    if (T.glossGlow) {
      m.gloss.emissive.set(T.glossGlow);
      m.gloss.emissiveIntensity = 0.55;
    }
    return m;
  }

  /**
   * (0.56.2) Start loading the models this map needs (its enemies, boss and people), then those of
   * the maps its portals lead to, so they are ready before anything appears.
   */
  preloadMap(map) {
    const types = (m) => (m ? [...Object.keys(m.roster || {}), m.boss, ...(m.obstacles || []).filter((o) => o.kind === 'npc').map((o) => o.id)].filter(Boolean) : []);
    preload(modelsFor([...types(map), ...types(MAPS[map.id])]));
    if (map.battle && BATTLES[map.battle]) { const B = BATTLES[map.battle]; this.bodiesIn = false; Promise.all([...modelsFor([...B.foes, B.big.type, B.other && B.other.type, B.drums && 'wardrum'].filter(Boolean)).map((id) => loadRigged(id)), ...B.band.map((b) => loadRigged(`hero_${b.body || troopLook(b.cls, b.gender, b.rar)}`))]).then(() => { this.bodiesIn = true; }, () => { this.bodiesIn = true; }); } // (2.118.0) everybody in it, both sides, before the scene begins (on a slow line it began with the blocks that stand in for a body)
    if (map.id === 'town') preload(modelsFor(Object.keys(PEOPLE)));
    // (1.9.37) the Unbound, wherever a Breach can open: loaded and their shaders built on arrival, not mid-fight
    if (!map.safe && !(MAPS[map.id] && MAPS[map.id].safe)) preload(modelsFor(['thrall', 'acolyte', 'ashwolf', 'cairn', 'breachcaptain', 'breachlord']));
    for (const p of (MAPS[map.id] && MAPS[map.id].portals) || []) preload(modelsFor(types(MAPS[p.to])));
  }

  /**
   * The heroes worth having before they are needed: the four classes (the select screen), and with a subclass its own
   * look, its ultimate's form and its earned look (so the first R never waits on a model). (2.5.3) Ko Ko: "even after
   * loading the game has lag spikes for the first few seconds" and "lags when using skills for the first time": this
   * loaded every one of the 44 hero looks in the background (every subclass, form, Wishkeep settler and recruit), each
   * unpacked and sent to the graphics card mid-play over the first half minute. Anyone else's look loads when they appear.
   */
  preloadHeroes(cls = null, spec = null) {
    const ids = ['hero_warrior', 'hero_archer', 'hero_rogue', 'hero_mage'];
    if (spec) ids.unshift(`hero_spec_${spec}`, `hero_form_${spec}`, `hero_spec_${spec}_u`);
    void cls;
    if (spec === 'grovekeeper') { growPlant('elder'); growPlant('spitter'); } // (2.110.0) her plants (groveplants.js): there before she calls them
    preload(ids.filter((id) => RIGGED[id]));
  }

  /** (2.74.0) A while after arriving somewhere: what only other lands needed leaves the graphics card (rigged.js trimModels). */
  trimGpu(force = 0) {
    const P = this.renderer.properties, mb = force || { high: 420, medium: 300, low: 200, lowest: 140 }[this.quality] || 300;
    return (this.trimmed = trimModels(this.scene, mb * 1048576, (t) => { const q = P.get(t); return !!(q && q.__webglTexture); }));
  }

  /** (2.73.0) The opening's dream (sim/opening.js dreamFoes): its enemies, and the hero's own shape and form, behind the loading screen before it. */
  preloadDream(cls, spec) { preload(modelsFor(['grunt', 'brute'])); this.preloadHeroes(cls, spec); }

  /** The Echo Ring's enemies (and its bosses), before a run's first wave. */
  preloadArena() {
    preload(modelsFor(['grunt', 'spitter', 'brute', 'stalker', 'imp', 'wolf', 'knight', 'shaman', 'scarab', 'wraith', 'sporecap', 'golem', 'boss', 'boss2', 'boss3']));
  }

  /** Switch between the arena ring and the exploration scenery. */
  /** (1.8) Settings: hills on or off, now (the land reshaped under you). */
  setHills(v) {
    setHills(v);
    if (hillsOn() && this.terrainArgs && this.terrainExplore !== false) shapeTerrain(...this.terrainArgs);
  }

  setEnvironment(mode) {
    const explore = mode === 'explore' && !!this.exploreGroup;
    if (explore !== this.terrainExplore) {
      // (1.8) the arena is flat; the map's hills come back with it
      this.terrainExplore = explore;
      if (explore && this.terrainArgs) shapeTerrain(...this.terrainArgs);
      else shapeTerrain(null, 'quiet');
    }
    this.arenaGroup.visible = !explore;
    if (this.exploreGroup) this.exploreGroup.visible = explore;
    // (1.74.34) Ko Ko: "going to the practice yard from haven leaves the NPCs walking around": the keep's and Sunmere's
    // walkers and benches stand in the scene itself, not the map's group, so the arena (the Echo Ring, the Practice Yard)
    // kept them. They go with the map now.
    for (const w of this.walkers || []) if (w.g) w.g.visible = explore;
    for (const b of this.benchViews || []) if (b) b.visible = explore;
    if (this.villageCtx && this.villageCtx.benches) for (const b of this.villageCtx.benches) if (b && b.visible !== undefined) b.visible = explore;
    this.skyT = null; // (2.49.0) the new land's light, not the old one's put back
    const theme = this.mapRef && this.look;
    const M = explore ? MOODS[(this.mapRef && this.mapRef.mood) || THEME_MOOD[theme] || 'day'] : null;
    const sky = explore ? new THREE.Color(this.mapTheme.sky).lerp(new THREE.Color(M.haze), M.hazeMix).getHex() : 0x0a0d16;
    this.scene.background.set(sky);
    this.scene.fog.color.set(sky);
    this.scene.fog.near = explore ? M.near : 42;
    this.scene.fog.far = explore ? M.far : 90;
    this.mood = M;
    LIFT_K.value = M ? Math.min(1, M.hero / 60) : 0.4; // (2.51.2) in a dark land people and monsters are lifted off the ground
    this.applyGrade();
    // Light by the map's mood (0.34.1): daylight for cheerful maps, dusk or night for the rest.
    const GP = explore ? GROUND[theme] || GROUND.forest : null;
    if (explore) {
      this.hemi.color.copy(new THREE.Color(this.mapTheme.sky)).lerp(new THREE.Color(M.skyTint), 0.7);
      this.hemi.groundColor.set(M.bounce);
      const k = GP.bright || 1; // pale maps (snow, sand) need less light to read
      this.hemi.intensity = M.sky * k;
      this.sun.color.set(M.sunColor).lerp(new THREE.Color(GP.light), 0.25);
      this.sun.intensity = M.sun * k;
      this.heroLight.color.set(GP.light);
      this.heroLight.intensity = M.hero * k;
    } else {
      this.hemi.color.set(0x9db4ff);
      this.hemi.groundColor.set(0x241a20);
      this.hemi.intensity = 1.15;
      this.sun.color.set(0xffe6c4);
      this.sun.intensity = 2.6;
      this.heroLight.intensity = 0;
    }
  }

  /**
   * (1.70.1) Ko Ko: "when i enter a new map, the early fights are laggy". What a fight needs and the land does not
   * was compiled in the fight: the first drop of each slot (a model and its picture since 1.68), and, once a session,
   * each kind of effect the first time it was drawn. Both are made ready here, behind the loading screen: every
   * drop's model is loaded and warmed against this map's lights, and (once) one of every effect is set off far
   * outside the map, so warmScene compiles its program with the rest.
   */
  fightWarm(world) {
    try {
      const cls = world && world.cls, done = (this.dropWarm = this.dropWarm || new Map());
      const key = (n) => `${n}|${this.look}`;
      const hold = (obj, mats) => { for (const m of mats) if (m.emissive) { m.emissive.set(0xffffff); m.emissiveIntensity = 0.22; if (m.map && !m.emissiveMap) m.emissiveMap = m.map; } if (this.warm) this.warm(obj); return obj; };
      for (const n of ['item_helm', 'item_chest', 'item_boots', 'item_ring', ...(cls === 'archer' ? ['item_bow'] : [])]) {
        if (done.has(key(n))) continue;
        const k = key(n); // the look now: the map may have changed by the time it loads
        done.set(k, true);
        loadProp(n).then((P) => { if (P) { const m = new THREE.Mesh(P.geometry, P.material.clone()); done.set(k, hold(m, [m.material])); } }).catch(() => {});
      }
      if (cls && cls !== 'archer') for (const look of [null, 'fine', 'ancient', 'immortal']) {
        const n = `w|${cls}|${look}`;
        if (done.has(key(n))) continue;
        const k = key(n);
        done.set(k, true);
        loadWeapon(cls, 1, look).then((g) => { if (g) done.set(k, hold(g, g.userData.mats || [])); }).catch(() => {});
      }
      if (!this.fxWarmed && this.vfx && this.quality !== 'lowest') {
        this.fxWarmed = true;
        const V = this.vfx, x = 3000, z = 3000, c = 0xffffff;
        const each = [
          () => V.ring({ x, z, r0: 1, r1: 2, color: c, dur: 1.5 }), () => V.disc({ x, z, r0: 1, r1: 2, color: c, dur: 1.5 }),
          ...['rune', 'sun', 'sigil', 'crack', 'frost', 'scorch', 'ink'].map((kind) => () => V.decal({ x, z, kind, size: 2, color: c, dur: 1.5 })),
          () => V.slash({ x0: x, z0: z, x1: x + 2, z1: z, color: c, color2: c, dur: 1.5 }), () => V.impact({ x, z, radius: 2, color: c, color2: c, kind: 'crack', dust: true }), () => V.impact({ x, z, radius: 2, color: c, color2: c, kind: 'scorch', dust: false }),
          () => V.cyclone({ x, z, radius: 2, dur: 1.5, color: c }), () => V.dome({ x, z, radius: 2, dur: 1.5, color: c }), () => V.iceSpikes({ x, z, radius: 2, n: 3, dur: 1.5 }), () => V.thorns({ x, z, radius: 2, n: 3, dur: 1.5 }), () => V.inkPool({ x, z, dur: 1.5, radius: 1 }),
          () => V.arc({ x, z, range: 2, angle: 1, color: c, color2: c, dur: 1.5 }), () => V.fireLine({ pts: [[x, z], [x + 2, z]], life: 1.5, width: 0.6 }), () => V.dragon({ x, z, tx: x + 4, tz: z, color: c, color2: c, speed: 4, scale: 0.3, len: 6 }),
        ];
        for (const fn of each) { try { fn(); } catch { /* one that will not warm is drawn as before */ } }
        // (1.70.2) and their pictures sent to the graphics card now: set off outside the map they are never drawn, so a
        // measured first fight still uploaded two (a 512 effect texture and a 256 sprite) when the first real one appeared
        try {
          const K = ['map', 'alphaMap', 'emissiveMap', 'normalMap'], seen = new Set();
          const send = (t) => { if (t && t.isTexture && !seen.has(t)) { seen.add(t); this.renderer.initTexture(t); } };
          this.scene.traverse((o) => { const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []; for (const m of ms) { for (const k of K) send(m[k]); if (m.uniforms) for (const u of Object.values(m.uniforms)) send(u && u.value); } });
        } catch { /* sent at first draw, as before */ }
      }
    } catch { /* warming is never worth a failure */ }
  }

  /**
   * (1.9.21) Compile every shader the scene now needs, in the background (KHR_parallel_shader_compile), before the
   * loading screen lets go. Models were warmed one by one (warm.js), but the land, its lights and the town were not:
   * arriving in Haven from the title compiled some 30 programs on the first frames after it closed, a freeze of
   * seconds on many PCs (Windows above all), with the hero standing stuck. sceneWarm.pending: still at it.
   */
  warmScene() {
    const job = (this.sceneWarm = { pending: true });
    const done = () => { job.pending = false; };
    try {
      this.scene.updateMatrixWorld(true);
      compileSafe(this.renderer, this.scene, this.camera, null, this.drawInto(), 120000).then(done, done); // (1.10.3) guarded; (1.70.2) for the target the scene is drawn into
    } catch {
      done();
    }
    return job;
  }

  /** (1.9.14) Start loading a class's outfit models (the emote wheel is open: one may be picked). (1.21.3) No Sworn now: the subclass's earned look. */
  prefetchLooks(cls, spec) {
    void cls;
    if (spec && RIGGED[`hero_spec_${spec}_u`]) loadRigged(`hero_spec_${spec}_u`).catch(() => {});
  }

  /** Swap the hero model when a different class is played. */
  setHeroClass(cls, spec = null, eternal = false, outfit = null, form = null) {
    const look = heroLook(cls, spec, eternal, outfit, form);
    if (cls === this.heroCls && look === this.heroLook) return;
    if (cls === this.heroCls && this.hero.rig && !lookReady(cls, look)) return; // (2.102.0) they stay as they are until the new body has come: a path chosen at 30 was a figure of blocks for a while on a slow computer (asked again each frame)
    const ascended = look.endsWith('_eternal') && this.heroLook && !this.heroLook.endsWith('_eternal') && cls === this.heroCls;
    this.formRise = !!form && cls === this.heroCls && String(look).startsWith('form_'); // (a bossing form comes in on its feet, with a move of its own: it stood there)
    this.heroCls = cls;
    this.heroLook = look;
    this.hero.disposed = true;
    this.disposeGroup(this.hero.group);
    this.hero = buildHero(cls);
    upgradeHero(this.hero, cls, look); // the rigged model, when there is one (0.35; the ninja, 0.42)
    this.scene.add(this.hero.group);
    if (ascended && this.lastHeroPos) {
      // (0.76) the moment of becoming Eternal: a white-and-crimson burst where the hero stands
      const { x, z } = this.lastHeroPos;
      this.burst(x, 1.2, z, { count: 60, color: 0xffffff, speed: 7, up: 5, life: 0.9 });
      this.burst(x, 1.0, z, { count: 50, color: 0xff3d4f, speed: 5, up: 6, life: 1.1 });
    }
  }

  buildHero() {
    this.heroCls = 'warrior';
    this.heroLook = 'warrior';
    this.hero = buildHero();
    upgradeHero(this.hero, 'warrior');
    this.scene.add(this.hero.group);
    this.heroAnim = { swing: 1, swingDur: 0.2, spin: 0, walk: 0, deadT: 0 };
  }

  /** (2.45.0) A thrown kunai is a kunai: a leaf-shaped steel blade, a wrapped grip and its ring, tip toward +z. It was the shared ball of every shot, stretched: a plain white lozenge. */
  asKunai(m) {
    if (!this.kunaiGeo) {
      const paint = (g, f) => { g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals(); const N = g.attributes.normal, P = g.attributes.position, c = new Float32Array(N.count * 3); for (let i = 0; i < N.count; i++) c.set(f(N.getX(i), N.getY(i), P.getZ(i)), i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv'); return g; };
      const steel = (nx, ny) => { const k = 0.34 + 0.5 * Math.max(0, ny) + 0.28 * Math.max(0, nx); return [k * 0.92, k * 0.94, k * 1.12]; };
      const blade = new THREE.OctahedronGeometry(1, 0).scale(0.13, 0.045, 0.40); { const P = blade.attributes.position; for (let i = 0; i < P.count; i++) if (Math.abs(P.getX(i)) > 0.05) P.setZ(i, -0.14); }
      this.kunaiGeo = mergeGeometries([paint(blade.translate(0, 0, 0.30), steel), paint(new THREE.CylinderGeometry(0.030, 0.026, 0.26, 6).rotateX(Math.PI / 2).translate(0, 0, -0.18), (x, y) => { const k = 0.7 + 0.5 * Math.max(0, y); return [0.20 * k, 0.09 * k, 0.24 * k]; }), paint(new THREE.TorusGeometry(0.062, 0.017, 5, 12).rotateX(Math.PI / 2).translate(0, 0, -0.37), steel)]);
      this.kunaiGeo.userData.keep = true;
      this.kunaiMat = new THREE.MeshBasicMaterial({ vertexColors: true }); this.kunaiMat.userData.shared = true; this.kunaiMat.userData.color = -1;
    }
    m.geometry = this.kunaiGeo; m.material = this.kunaiMat; m.scale.setScalar(1.55);
  }

  buildParticles() {
    const N = (this.pMax = 420);
    const mat = new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    const inst = (this.pMesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.12), mat, N));
    inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    inst.frustumCulled = false;
    this.particles = [];
    const col = new THREE.Color(0);
    for (let i = 0; i < N; i++) {
      this.particles.push({ life: 0 });
      inst.setColorAt(i, col);
    }
    this.pNext = 0;
    this.pDummy = new THREE.Object3D();
    this.pColor = new THREE.Color();
    this.scene.add(inst);
  }

  buildMarkers() {
    const ring = (color) => {
      const m = new THREE.Mesh(
        new THREE.RingGeometry(0.88, 1, 40).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, depthWrite: false })
      );
      m.position.y = 0.05;
      m.visible = false;
      this.scene.add(m);
      return m;
    };
    this.hoverRing = ring(0xff6b6b);
    this.targetRing = ring(0xffd27a);
  }

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    // (1.74.29) Ko Ko: "when i zoom the website to 25% the page seems to break": a zoom out after the page loaded left the
    // pixel ratio where it was while the page grew four times wider and taller, so the world was drawn at sixteen times
    // the pixels (past what the graphics card takes: black). The ratio follows the browser's now, every resize (a zoom is
    // one), and is held inside the card's limits and about a 4K screen's worth of pixels.
    {
      const Q = QUALITY[this.eased || this.quality] || QUALITY.high, gl = this.renderer.getContext();
      if (!this.maxDim) { let a = 8192; try { const vp = gl.getParameter(gl.MAX_VIEWPORT_DIMS); a = Math.min(a, gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) || a, vp ? vp[0] : a, vp ? vp[1] : a); } catch { /* the default */ } this.maxDim = a; }
      let pr = Math.min(window.devicePixelRatio || 1, Q.pixelRatio);
      pr = Math.min(pr, this.maxDim / Math.max(1, w), this.maxDim / Math.max(1, h), Math.sqrt(8.3e6 / Math.max(1, w * h)));
      pr = Math.max(0.1, pr * (this.sharp || 1)); // (2.69.1) `sharp`: Automatic graphics, a step less in a heavy fight (ui/steady.js)
      if (Math.abs(pr - this.renderer.getPixelRatio()) > 0.005) this.renderer.setPixelRatio(pr);
    }
    this.renderer.setSize(w, h, false);
    if (this.post) this.post.setSize(w, h, this.renderer.getPixelRatio());
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.width = w;
    this.height = h;
  }

  // -------------------------------------------------------------------------
  // Mouse picking
  // -------------------------------------------------------------------------
  /** (2.69.0) Where the canvas is on the page: asked for once a second or when the window changes, not several times a frame (each asking lays the page out). */
  canvasBox() {
    const now = performance.now(), B = this.boxKept;
    if (B && now - B.at < 1000 && B.w === innerWidth && B.h === innerHeight) return B.rect;
    this.boxKept = { at: now, w: innerWidth, h: innerHeight, rect: this.canvas.getBoundingClientRect() };
    return this.boxKept.rect;
  }

  setRay(clientX, clientY) {
    const rect = this.canvasBox();
    this.ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(this.ndc, this.camera);
    return this.raycaster.ray;
  }

  /** World position on the arena floor under the mouse. */
  screenToGround(clientX, clientY) {
    const ray = this.setRay(clientX, clientY);
    let hit = ray.intersectPlane(this.groundPlane, this.tmpV);
    if (!hit) return null;
    // (1.8) on the hills: where the ray meets the drawn land (a few steps closer each time)
    for (let k = 0; k < 4; k++) {
      this.groundPlane.constant = -heightAt(hit.x, hit.z);
      const h2 = ray.intersectPlane(this.groundPlane, this.tmpV);
      if (!h2) break;
      hit = h2;
    }
    this.groundPlane.constant = 0;
    return { x: hit.x, z: hit.z };
  }

  /** The enemy under the mouse, if any. Generous so targets are easy to click. */
  /** The person or sign under the mouse, if any (exploration only). */
  /**
   * The person, sign or thing under the pointer, or null. (1.74.26) Ko Ko: "sometimes when i am trying to input movement
   * commands, it opens up the npc dialogs or interact with objects accidentally": the pick was a 0.95 m tube from the
   * feet to 1.8 m (and a 3.6 m one round a hall), far wider than the body on screen. Now 80% of that, from the knees to
   * the head, and a building's 70%; `tight` (the player steering with clicks) halves it again and leaves the water out.
   */
  /**
   * (1.81.2) How squarely a click is on one of the keep's works (under 1: on it; Infinity: not), by what is drawn of it:
   * the ground inside the box round its drawn pieces (in its own turned frame, so a field turned to face the Hearth is
   * its own rectangle, not a wider one), and a ray through a drawn piece standing up.
   */
  worksPick(o, ray, ground, tight) {
    const parts = this.pickGroups && this.pickGroups.get(o.id);
    const root = parts && parts.find((x) => x.isGroup);
    if (!root) return Infinity;
    const now = performance.now();
    if (!root.userData.pickBox || now - root.userData.pickAt > 2000) {
      // the box round its drawn (visible) pieces, in its own frame; again every 2 s (its models load after it)
      root.updateMatrixWorld(true);
      const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), box = new THREE.Box3(), tmp = new THREE.Box3();
      root.traverse((m) => {
        if (!m.isMesh || !m.geometry) return;
        for (let a = m; a && a !== root; a = a.parent) if (!a.visible) return;
        if (m.isInstancedMesh) { if (!m.boundingBox) m.computeBoundingBox(); tmp.copy(m.boundingBox); } // (all its copies: the rows of wheat)
        else { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); tmp.copy(m.geometry.boundingBox); }
        tmp.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld));
        box.union(tmp);
      });
      root.userData.pickBox = box.isEmpty() ? null : box;
      root.userData.pickAt = now;
    }
    const box = root.userData.pickBox;
    if (!box) return Infinity;
    if (ground) {
      const l = root.worldToLocal(this.tmpV.set(ground.x, 0, ground.z));
      const m = tight ? 0.4 : 0;
      if (l.x >= box.min.x + m && l.x <= box.max.x - m && l.z >= box.min.z + m && l.z <= box.max.z - m) return 0.5;
    }
    // standing up: the ray through one of its drawn pieces taller than a hand (the mound, the scarecrow, the timbers)
    if (box.max.y > 0.8) {
      const hits = this.raycaster.intersectObject(root, true);
      for (const h of hits) {
        let shown = true;
        for (let a = h.object; a; a = a.parent) if (!a.visible) { shown = false; break; }
        if (shown && h.point.y > 0.3) return 0.6;
      }
    }
    return Infinity;
  }

  pickInteractable(clientX, clientY, world, tight = false) {
    if (world.mode !== 'explore' || !world.interactables) return null;
    const ray = this.setRay(clientX, clientY);
    let best = null;
    let bestD = Infinity;
    // (1.74.29) Ko Ko: "its hard to interact with everything currently as you have to click so precisely" (and before it,
    // "it opens up the npc dialogs ... accidentally"). A small thing is picked by what is drawn of it, measured on the
    // screen: its body (a person head to foot, a glimmer's crystal up where it floats), the ring on the ground at its
    // foot (a glimmer's halo), and its name tag over it. A plain click also takes a margin round that, and never less than
    // a fingertip; a click made while steering takes the drawn thing itself, margin-free (input.js: or one the pointer has
    // rested on). Before, it was a thin post from 0.45 to 1.7 m: a glimmer's crystal floats above that and its halo is
    // 0.9 m out, so clicks on either walked.
    const rect = this.canvasBox(), cam = this.camera;
    const P = this.pickP || (this.pickP = new THREE.Vector3()), right = this.pickRight || (this.pickRight = new THREE.Vector3());
    right.setFromMatrixColumn(cam.matrixWorld, 0); right.y = 0; right.normalize();
    const toPx = (x, y, z) => { P.set(x, y, z).project(cam); return [((P.x + 1) / 2) * rect.width + rect.left, ((1 - P.y) / 2) * rect.height + rect.top]; };
    const segPx = (a, b) => { const vx = b[0] - a[0], vy = b[1] - a[1], L = vx * vx + vy * vy; let t = L > 0 ? ((clientX - a[0]) * vx + (clientY - a[1]) * vy) / L : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(clientX - (a[0] + vx * t), clientY - (a[1] + vy * t)); };
    let ground = null;
    if (ray.direction.y < -0.01) { const t = -ray.origin.y / ray.direction.y; ground = { x: ray.origin.x + ray.direction.x * t, z: ray.origin.z + ray.direction.z * t }; }
    const tagId = this.labelAt ? this.labelAt(clientX, clientY) : null; // its name tag (hud.labelAt)
    // The same list the G key uses, so anything you can interact with can be right-clicked too.
    let pool = null;
    for (const o of world.interactables()) {
      // (1.71) a pool is picked by the water under the pointer (anywhere on it, never on the bridge), below
      if (o.kind === 'pool') { pool = pool || o; continue; }
      if (tagId != null && o.id === tagId) { best = o; bestD = -1; continue; } // on its tag: that's meant
      const oh = heightAt(o.x, o.z); // (1.8) on the hills
      if (o.kind === 'works') {
        // (1.81.2) its own ground (the plot as drawn: the box round what is drawn of it, in its own turned frame) and
        // what is drawn of it standing up (the mine's mound, a scarecrow); nothing above it on the screen
        const k = this.worksPick(o, ray, ground, tight);
        if (k < bestD) { bestD = k; best = o; }
        continue;
      }
      // (1.74.27) Ko Ko: "now when i am clicking on the fields on the edge, it does not do the proper interact": what is big
      // (the keep's fields and mines, a hall, the Echo Ring, a crack, anything picked wide) keeps its whole reach
      const big = o.kind === 'works' || o.kind === 'hall' || o.kind === 'ring' || (o.pickR || 0) >= 1.8;
      if (big) {
        // (1.81.2) its ground (within its reach of its foot) or close to what stands there: not the round-ended post as wide
        // as its reach, whose top caught clicks on the ground drawn beyond it on the screen
        const R = (o.pickR || 0.95) * (tight ? 0.85 : 1);
        this.tmpV.set(o.x, 0.45 + oh, o.z);
        this.tmpV2.set(o.x, (o.kind === 'hall' ? 4 : 2.2) + oh, o.z);
        const post = Math.sqrt(Math.max(0, ray.distanceSqToSegment(this.tmpV, this.tmpV2))) / (0.55 * R);
        const foot = ground ? Math.hypot(ground.x - o.x, ground.z - o.z) / R : Infinity;
        const k = Math.min(post, foot);
        if (k < 1 && k < bestD) { bestD = k; best = o; }
      } else {
        let S = PICK_SHAPE[o.kind] || PICK_SHAPE.other;
        // (1.85) Ko Ko: "when i tried to click the face of the job advancement npc it doesn't work and i have to click on
        // the legs": a person is picked by how tall they are drawn (the instructors stand taller than 1.95 m)
        if ((o.kind === 'npc' || o.kind === 'merchant') && this.npcGroups && this.npcGroups.get(o.id)) {
          const tall = this.npcHeight(o.id);
          if (tall > S.hi - 0.05) S = Object.assign({}, S, { hi: tall + 0.1, w: Math.max(S.w || 0, Math.min(0.8, tall * 0.2)) });
        }
        const a = toPx(o.x, oh + S.lo, o.z), b = toPx(o.x, oh + S.hi, o.z), c = toPx(o.x + right.x, oh + S.lo, o.z + right.z);
        const ppm = Math.hypot(c[0] - a[0], c[1] - a[1]); // screen pixels to a metre, there
        const w = S.w != null ? S.w : (o.pickR || 0.95) * 0.6;
        const rPx = Math.max(w * ppm, tight ? 12 : 18) + (tight ? 0 : 10);
        // (14 Dec) a person behind the camera (walking the keep, over the shoulder) is not on the screen at all: what
        // projecting them gives is mirrored, and it took clicks meant for the ground ahead
        const behind = P.set(o.x, oh + S.lo, o.z).project(cam).z >= 1;
        const d = behind ? Infinity : segPx(a, b) / rPx; // under 1: on it
        const foot = Math.max(S.foot || 0, o.r || 0) * (tight ? 1 : 1.2);
        const g = ground ? Math.hypot(ground.x - o.x, ground.z - o.z) / Math.max(0.01, foot) : Infinity; // under 1: on its ring
        const k = Math.min(d, g);
        if (k < 1 && k < bestD) { bestD = k; best = o; }
      }
      // (1.71) Ko Ko: "click the lodge and the 3 other structures do not open their UI (only can click on the flag)":
      // a hall's (or a work's) building answers for it too
      if (o.kind === 'hall') {
        // the hall's building stands a third further out than its banner (as the tier ring at its foot does)
        // (1.81.2) the building as drawn: a click on it (once its model is in), else a cylinder its size, not a post with
        // round ends larger than it
        const bld = this.pickGroups && this.pickGroups.get('hallb_' + o.cls);
        let on = false;
        if (bld && bld[0]) {
          for (const h of this.raycaster.intersectObject(bld[0], true)) {
            let shown = true;
            for (let a = h.object; a; a = a.parent) if (!a.visible) { shown = false; break; }
            if (shown) { on = true; break; }
          }
        } else {
          const at = { x: o.x * (17 / 12.4), z: o.z * (17 / 12.4) }, rr = 3.2 * (tight ? 0.85 : 1);
          const hh = heightAt(at.x, at.z);
          on = rayCylinder(ray, at.x, at.z, rr, hh, hh + 5.5);
        }
        if (on && 0.7 < bestD) { bestD = 0.7; best = o; }
      }
    }
    if (!best && pool && ray.direction.y < -0.01) { // (1.74.27) the water counts while steering too: nobody walks on it (Ko Ko: "clicking on the lake doesn't start fishing")
      let t = -ray.origin.y / ray.direction.y, gx = ray.origin.x + ray.direction.x * t, gz = ray.origin.z + ray.direction.z * t;
      { const h = Math.max(0, heightAt(gx, gz)); t = (h - ray.origin.y) / ray.direction.y; gx = ray.origin.x + ray.direction.x * t; gz = ray.origin.z + ray.direction.z * t; } // (1.73) on a hill, the water is up there
      // (1.73) Ko Ko: "Hovering mouse over a lake still does not have a unique cursor". The water the biome draws was the
      // only test, and many fishing pools are not that water: now anywhere on a fishing pool's own water counts too
      // (never on the Wishkeep's bridge, whose deck reads as a negative depth)
      const depth = this.waterDepth(gx, gz), pools = world.interactables().filter((o) => o.kind === 'pool');
      // (1.74.32) Ko Ko: "clicking on the left pond makes me path to the right pond and start fishing" / "many ponds force
      // the player to path to a different pond". Any water used to count for the nearest fishing pool on the map. Now
      // only a pool's own water does: the click is inside it, or the water runs unbroken from the click to it. Water
      // with no pool of its own is ground to walk to. And in a fight (or 2 s after) water is never a pool: a click
      // there is a move (Ko Ko: "disable fishing but allow players to input movement command into water").
      let busy = false;
      try { busy = !!(world.fishBusy && world.player && world.fishBusy(world.player)); } catch { busy = false; }
      const joined = (o) => {
        const d = Math.hypot(o.x - gx, o.z - gz);
        if (d <= (o.r || 0) * 0.98) return true;
        if (!(depth > 0)) return false;
        const n = Math.max(4, Math.ceil(d / 0.8));
        for (let i = 1; i < n; i++) { const k = i / n, x = gx + (o.x - gx) * k, z = gz + (o.z - gz) * k; if (Math.hypot(o.x - x, o.z - z) <= (o.r || 0) * 0.98) return true; if (!(this.waterDepth(x, z) > 0)) return false; }
        return true;
      };
      const on = !busy && depth >= 0 && pools.filter(joined);
      if (on && on.length) best = on.reduce((a, b) => (!a || Math.hypot(b.x - gx, b.z - gz) < Math.hypot(a.x - gx, a.z - gz) ? b : a), null);
    }
    return best;
  }

  /** (1.85) How tall a person of the map is drawn (its rig once it is in), looked at again every 2 s. */
  npcHeight(id) {
    const g = this.npcGroups && this.npcGroups.get(id);
    if (!g || !g.parent) return 0;
    this.npcTall = this.npcTall || new Map();
    const now = this.time || 0, c = this.npcTall.get(id);
    if (c && c.g === g && now - c.at < 2) return c.h;
    g.updateMatrixWorld(true);
    let top = 0;
    const v = this.npcV || (this.npcV = new THREE.Vector3());
    g.traverse((m) => {
      if (!m.isMesh || !m.visible || !m.geometry) return;
      for (let a = m; a && a !== g; a = a.parent) if (!a.visible) return;
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      const bb = m.geometry.boundingBox;
      for (const y of [bb.min.y, bb.max.y]) { v.set((bb.min.x + bb.max.x) / 2, y, (bb.min.z + bb.max.z) / 2).applyMatrix4(m.matrixWorld); top = Math.max(top, v.y - g.position.y); }
    });
    const h = Math.min(6, top);
    this.npcTall.set(id, { g, h, at: now });
    return h;
  }

  pickEnemy(clientX, clientY, world) {
    const ray = this.setRay(clientX, clientY);
    let best = null;
    let bestD = Infinity;
    for (const e of world.enemies) {
      if (e.dead) continue;
      const v = this.views.get(e.id);
      if (!v) continue;
      const pos = v.model.group.position;
      const eh = heightAt(pos.x, pos.z); // (1.8)
      this.tmpV.set(pos.x, 0.1 + eh, pos.z);
      this.tmpV2.set(pos.x, e.def.height + eh, pos.z);
      const d = Math.sqrt(Math.max(0, ray.distanceSqToSegment(this.tmpV, this.tmpV2)));
      if (d < e.radius * 1.35 + 0.35 && d < bestD) {
        bestD = d;
        best = e;
      }
    }
    return best;
  }

  /** World point -> screen pixels (for health bars and floating text). */
  /** (1.12.10) Where your own hero is drawn (smoothed), for your name tag. */
  heroGroup() {
    return this.hero && this.hero.group && this.hero.group.visible ? this.hero.group.position : null;
  }

  project(x, y, z) {
    const v = this.tmpV.set(x, y + heightAt(x, z), z).project(this.camera); // (1.8) over the hills
    return { x: (v.x * 0.5 + 0.5) * this.width, y: (-v.y * 0.5 + 0.5) * this.height, visible: v.z < 1 };
  }

  // -------------------------------------------------------------------------
  // Effects
  // -------------------------------------------------------------------------
  burst(x, y, z, { count = 12, color = 0xffffff, speed = 6, up = 3, size = 1, life = 0.5, gravity = 14, spread = 1 } = {}) {
    // (1.74) Ko Ko: "upgrade them all to have good effects": a burst was a spray of little drawn diamonds. It is painted
    // sparks now, stretched along their flight and fading from white into the colour, with a soft glow or two among them
    // (2.112.2) and only so many in one moment: a big skill staggers and throws a whole pack at once, each with sixteen white sparks and a glow, and together they were one white cloud with nobody in it to be seen. Past forty sparks in a sixth of a second each burst is smaller.
    { const L = this.burstLoad || (this.burstLoad = { at: 0, n: 0 }), dt = Math.max(0, this.time - L.at); L.n = L.n * Math.exp(-dt / 0.16); L.at = this.time; const k = 1 / (1 + Math.max(0, L.n - 24) / 24); L.n += count; if (k < 1) { count = Math.max(1, Math.round(count * k)); size *= 0.6 + 0.4 * k; } }
    if (this.vfx && this.quality !== 'lowest') {
      try {
        this.vfx.emit({ x, y, z, n: count, frame: 1, color: 0xffffff, color2: color, size: 0.3 * size, size1: 0.05 * size, life, speed: speed * spread, up, grav: gravity * 0.8, stretch: 1.3, drag: 1.2 });
        if (count >= 6) this.vfx.emit({ x, y, z, n: Math.max(1, Math.round(count / 7)), frame: 0, color, size: 0.9 * size, size1: 0.3 * size, life: life * 0.7, speed: speed * 0.3 * spread, up: up * 0.3 });
        return;
      } catch { /* the drawn one below */ }
    }
    this.pColor.set(color);
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.pNext];
      this.pNext = (this.pNext + 1) % this.pMax;
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.35 + Math.random() * 0.65) * spread;
      p.x = x;
      p.y = y;
      p.z = z;
      p.vx = Math.cos(a) * s;
      p.vz = Math.sin(a) * s;
      p.vy = up * (0.3 + Math.random());
      p.life = p.max = life * (0.6 + Math.random() * 0.6);
      p.size = size * (0.6 + Math.random() * 0.8);
      p.gravity = gravity;
      p.r = this.pColor.r;
      p.g = this.pColor.g;
      p.b = this.pColor.b;
    }
  }

  /**
   * (2.14.9) A kill's gold, drawn: a few coins pop up out of it, hang, then fly to the hero and are gone, as MapleStory's
   * mesos are picked up (the gold itself was always added at once; now you see it come). Two to six by the amount.
   */
  coinsFrom(x, z, gold, world) {
    if (this.quality === 'lowest' && (this.coins || []).length > 24) return;
    if (!this.coinGeo) {
      this.coinGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.04, 12);
      this.coinMat = new THREE.MeshBasicMaterial({ color: 0xffcf4a });
    }
    this.coins = this.coins || [];
    const n = Math.max(2, Math.min(6, 1 + Math.round(Math.log10(Math.max(1, gold)) * 1.2)));
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(this.coinGeo, this.coinMat);
      const a = Math.random() * Math.PI * 2, sp = 1.2 + Math.random() * 1.8;
      m.position.set(x, 1, z);
      this.scene.add(m);
      this.coins.push({ m, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, vy: 4 + Math.random() * 2, t: 0, wait: 0.38 + i * 0.05, world });
    }
  }
  stepCoins(dt, world) {
    if (!this.coins || !this.coins.length) return;
    const p = world && world.player;
    for (const c of this.coins) {
      c.t += dt;
      const m = c.m.position;
      c.m.rotation.x += dt * 9; c.m.rotation.z += dt * 5;
      if (c.t < c.wait || !p) {
        c.vy -= 16 * dt; m.x += c.vx * dt; m.z += c.vz * dt; m.y = Math.max(0.25, m.y + c.vy * dt);
        if (m.y <= 0.25) { c.vy = Math.abs(c.vy) * 0.35; c.vx *= 0.6; c.vz *= 0.6; }
        continue;
      }
      // home on the hero, faster and faster
      const tx = p.x, ty = 1.3, tz = p.z, dx = tx - m.x, dy = ty - m.y, dz = tz - m.z, d = Math.hypot(dx, dy, dz);
      const sp = 6 + (c.t - c.wait) * 30;
      if (d < 0.35 || c.t > 2.5) { c.done = true; continue; }
      const k = Math.min(1, (sp * dt) / d);
      m.x += dx * k; m.y += dy * k; m.z += dz * k;
    }
    for (const c of this.coins) if (c.done) this.scene.remove(c.m);
    this.coins = this.coins.filter((c) => !c.done);
  }
  /**
   * (2.15.2) Ko Ko: "a hidden indicator: translucent hero or an icon over the model". Hidden in the brush, the hero is
   * drawn see-through (every material of the model, put back as it was when you step out) and a closed eye floats over
   * the head, so you know at a glance that enemies cannot see you. Fades in and out over a fifth of a second.
   */
  hiddenLook(h, on, x, y, z, dt, spotted = false) {
    // (2.15.4) Ko Ko: "the eye icon is too big, could be something more subtle like mobile legends brushes (eyes closed
    // icon is fine, and eyes open when player is spotted). Hard to tell that the player is translucent, was thinking it
    // could be more obvious like in league". A small eye over the name: closed while hidden, open (amber) when the brush
    // has given you away; hidden, the hero is drawn faint and cool-tinted, over the leaves.
    // (2.72.0) Ko Ko: "Hiding in the bush always causes my screen to freeze", "the hiding icon needs improvement, and also better indicators": render/ghost.js (nothing is rebuilt as you go in), an eye
    // drawn as a thing of the thicket's own, and its edge lit on the ground while you are in it, so you can see where the hiding ends.
    this.hidT = (this.hidT || 0) + dt;
    if (this.hidT > 0.5 && this.brushNear && !this.hidK) { this.hidT = 0; readyGhost(h.group, this.warm); if (!this.hidEyes) this.hideMarks(); }
    const k0 = this.hidK || 0, k = (this.hidK = Math.max(0, Math.min(1, k0 + (on ? dt : -dt) * 5)));
    if (k > 0 || k0 > 0) ghostLook(h.group, k, this.time);
    const show = on || spotted;
    if (!this.hidEyes) this.hideMarks();
    const E = this.hidEyes, by = y + 4.5 + Math.sin(this.time * 2.5) * 0.05;
    E.shut.visible = on; E.open.visible = !on && spotted;
    for (const sp of [E.shut, E.open]) if (sp.visible) { sp.position.set(x, by, z); sp.material.opacity = on ? Math.max(0.3, k) : 1; const z1 = 1.25 * (on ? 0.9 + 0.1 * k : 1 + 0.08 * Math.sin(this.time * 14)); sp.scale.set(z1, z1, 1); }
    if (!show) { E.shut.visible = E.open.visible = false; }
    const at = this.brushOn; // (the thicket stood in: syncHero says which)
    if (at) { E.ring.position.set(at.x, heightAt(at.x, at.z) + 0.12, at.z); const d = (at.r - BRUSH.inside) * 2 * 1.16; E.ring.scale.set(d, d, 1); }
    E.ring.visible = k > 0.01 || (spotted && !!at);
    E.ring.material.color.setHex(spotted ? 0xffa040 : 0x8fe8ff); E.ring.material.opacity = (spotted ? 0.55 : 0.8 * k) * (0.85 + 0.15 * Math.sin(this.time * 2)); E.ring.rotation.z = this.time * 0.12;
    HIDEWISH.value = k;
  }
  /** (2.72.0) The eye, the lit edge and the marks over searchers: drawn and sent to the graphics card on arriving in a land with a hidewish, not in the frame you step into one. */
  hideMarks() {
    const sprite = (open) => {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: hideEye(open), transparent: true, depthTest: false, depthWrite: false }));
      sp.renderOrder = 999; sp.scale.set(1.25, 1.25, 1); sp.visible = false; this.scene.add(sp);
      return sp;
    };
    const ring = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: hideRing(), transparent: true, opacity: 0, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    ring.rotation.x = -Math.PI / 2; ring.renderOrder = 58; ring.visible = false; this.scene.add(ring);
    this.hidEyes = { shut: sprite(false), open: sprite(true), ring };
    this.lostPool = this.lostPool || { all: [], tex: [lostMark(false), lostMark(true)] };
    for (const t of [this.hidEyes.shut.material.map, this.hidEyes.open.material.map, this.hidEyes.ring.material.map, ...this.lostPool.tex]) this.renderer.initTexture(t);
  }
  /** (2.72.0) One line of your blow landing: the way that skill strikes (hitfx.js STYLE), in your path's colours. A pack struck together shares the room: the first few whole, the rest a spark. */
  strikeLine(ev, style, i, n) {
    if (!this.vfx) return;
    const L = this.lineLog || (this.lineLog = []), now = this.time; while (L.length && now - L[0] > 0.1) L.shift();
    if (L.length >= 7) return;
    const p = this.lastHero || { x: ev.x - 1, z: ev.z }, dir = Math.atan2(ev.z - p.z, ev.x - p.x); L.push(now);
    // (2.112.2) light adds up: a dozen struck together were one white cloud with nobody in it to be seen (up to 14% of the whole picture, tools/art/clips/white.py). The more lines of the last quarter second are still burning, the fainter and smaller each is.
    const B = this.lineBurn || (this.lineBurn = []); while (B.length && now - B[0] > 0.25) B.shift(); B.push(now);
    landLine(this.vfx.dimmed(1 / (1 + 0.2 * Math.max(0, B.length - 2))), this.heroPath, this.heroClass, style, { x: ev.x, y: 1.15, z: ev.z, dir, crit: !!ev.crit, heavy: !!ev.heavy, basic: !!ev.basic, room: L.length < 4 }, i, n);
  }
  /** (2.72.0) The marks over enemies looking for somebody a hidewish has hidden. */
  lostMarks(dt) {
    const M = this.lostOver;
    if (!M || (!M.size && !this.lostPool)) return;
    const P = this.lostPool = this.lostPool || { all: [], tex: [lostMark(false), lostMark(true)] };
    let n = 0;
    for (const [id, L] of M) {
      L.t += dt; L.left -= dt;
      const v = this.views.get(id), vg = v && v.model && v.model.group;
      if (L.left <= 0 || !vg || !vg.visible) { if (L.left <= 0 || !v) M.delete(id); continue; }
      const sp = P.all[n] || (P.all[n] = this.scene.add(new THREE.Sprite(new THREE.SpriteMaterial({ map: P.tex[0], transparent: true, depthTest: false, depthWrite: false }))) && this.scene.children[this.scene.children.length - 1]);
      n++;
      sp.material.map = P.tex[L.found ? 1 : 0]; sp.renderOrder = 998; sp.visible = true;
      const pop = Math.min(1, L.t / 0.16), s = 1.15 * (pop < 1 ? pop * (1.6 - 0.6 * pop) : 1);
      sp.position.set(vg.position.x + (L.found ? 0 : Math.sin(L.t * 3) * 0.12), vg.position.y + (v.height || (v.def && v.def.height) || 2) + 1.15 + Math.abs(Math.sin(L.t * 4)) * 0.12, vg.position.z);
      sp.scale.set(s, s, 1); sp.material.rotation = L.found ? 0 : Math.sin(L.t * 3) * 0.18; sp.material.opacity = Math.min(1, L.left * 4);
    }
    for (let i = n; i < P.all.length; i++) P.all[i].visible = false;
  }


  /**
   * (2.15.2) A kill streak's EXP orb: a glowing ball of its tier's colour, a halo and a slow ring under it, bobbing
   * where the 50th kill fell until the hero walks over it (it flies in) or its time runs out (it fades).
   */
  orbDrop(ev) {
    // (2.15.4) Ko Ko: "Combo orbs (x50 combo etc) could look much better". A cut gem of light (a faceted heart in a clear
    // glowing shell) that turns, two motes circling it, a soft column under it and the combo it was paid for over it
    const col = ORB_COLOURS[ev.tier] || ORB_COLOURS.blue;
    this.orbs = this.orbs || new Map();
    const g = new THREE.Group();
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), new THREE.MeshStandardMaterial({ color: col.core, emissive: col.glow, emissiveIntensity: 1.4, metalness: 0.2, roughness: 0.15, flatShading: true }));
    const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(0.56, 1), new THREE.MeshBasicMaterial({ color: col.glow, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending, wireframe: false }));
    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.95, 18, 14), new THREE.MeshBasicMaterial({ color: col.glow, transparent: true, opacity: 0.14, depthWrite: false, blending: THREE.AdditiveBlending }));
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.6, 0.78, 40), new THREE.MeshBasicMaterial({ color: col.glow, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = -1.0;
    const column = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.5, 2.2, 14, 1, true), new THREE.MeshBasicMaterial({ color: col.glow, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    column.position.y = -0.1;
    const motes = [0, 1].map(() => new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff })));
    g.add(core, shell, halo, ring, column, ...motes);
    if (ev.n) {
      const c = document.createElement('canvas'); c.width = 128; c.height = 64;
      const x2 = c.getContext('2d'); x2.font = 'bold 40px system-ui, sans-serif'; x2.textAlign = 'center'; x2.textBaseline = 'middle';
      x2.lineWidth = 6; x2.strokeStyle = 'rgba(0,0,0,0.8)'; x2.strokeText(`${ev.n}`, 64, 34); x2.fillStyle = '#ffffff'; x2.fillText(`${ev.n}`, 64, 34);
      const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
      label.scale.set(1.1, 0.55, 1); label.position.y = 1.05; g.add(label);
    }
    g.position.set(ev.x, 1.1, ev.z);
    this.scene.add(g);
    this.orbs.set(ev.id, { g, core, halo: shell, ring, motes, column, t: 0, col, x: ev.x, z: ev.z });
    this.flash(this.ringGeo(), { x: ev.x, z: ev.z, color: col.glow, from: 0.3, to: 2.6, dur: 0.5, opacity: 0.9 });
    this.burst(ev.x, 1.2, ev.z, { count: 30, color: col.glow, speed: 4.5, up: 7, gravity: 6, life: 0.8 });
  }
  orbEnd(id, got) {
    const o = this.orbs && this.orbs.get(id);
    if (!o) return;
    if (got) o.fly = 0; else o.fade = 0;
  }
  stepOrbs(dt, world) {
    if (!this.orbs || !this.orbs.size) return;
    const p = world && world.player;
    for (const [id, o] of this.orbs) {
      o.t += dt;
      const m = o.g.position;
      if (o.fly != null && p) {
        o.fly += dt;
        const dx = p.x - m.x, dy = 1.3 - m.y, dz = p.z - m.z, d = Math.hypot(dx, dy, dz), k = Math.min(1, ((8 + o.fly * 40) * dt) / Math.max(d, 0.01));
        m.x += dx * k; m.y += dy * k; m.z += dz * k;
        if (d < 0.4 || o.fly > 1.5) { this.burst(p.x, 1.3, p.z, { count: 22, color: o.col.glow, speed: 3, up: 4, gravity: 0, life: 0.5 }); this.scene.remove(o.g); this.orbs.delete(id); }
        continue;
      }
      if (o.fade != null) { o.fade += dt; const a = Math.max(0, 1 - o.fade / 0.6); o.halo.material.opacity = 0.32 * a; o.ring.material.opacity = 0.55 * a; o.g.scale.setScalar(Math.max(0.01, a)); if (a <= 0) { this.scene.remove(o.g); this.orbs.delete(id); } continue; }
      m.y = 1.1 + Math.sin(o.t * 3) * 0.18;
      o.halo.scale.setScalar(1 + Math.sin(o.t * 5) * 0.12);
      if (o.core) { o.core.rotation.y += dt * 2.2; o.core.rotation.x = Math.sin(o.t * 1.3) * 0.4; }
      if (o.motes) o.motes.forEach((q, k) => { const a = o.t * 3.4 + k * Math.PI; q.position.set(Math.cos(a) * 0.8, Math.sin(o.t * 2 + k) * 0.25, Math.sin(a) * 0.8); });
      o.ring.rotation.z += dt * 1.5;
      o.ring.position.y = -0.95 - Math.sin(o.t * 3) * 0.18;
      if (Math.random() < dt * 6) this.burst(m.x, m.y, m.z, { count: 1, color: o.col.glow, speed: 0.6, up: 1.5, gravity: 0, life: 0.6 });
    }
  }
  clearOrbs() {
    if (!this.orbs) return;
    for (const o of this.orbs.values()) this.scene.remove(o.g);
    this.orbs.clear();
  }
  updateParticles(dt) {
    const d = this.pDummy;
    const c = this.pColor;
    for (let i = 0; i < this.pMax; i++) {
      const p = this.particles[i];
      if (p.life > 0) {
        p.life -= dt;
        p.vy -= p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        if (p.y < 0.06) {
          p.y = 0.06;
          p.vy *= -0.3;
          p.vx *= 0.6;
          p.vz *= 0.6;
        }
        const k = Math.max(0, p.life / p.max);
        d.position.set(p.x, p.y, p.z);
        d.scale.setScalar(p.size * (0.3 + k));
        d.rotation.set(p.life * 9, p.life * 7, 0);
        d.updateMatrix();
        this.pMesh.setMatrixAt(i, d.matrix);
        this.pMesh.setColorAt(i, c.setRGB(p.r * k, p.g * k, p.b * k));
      } else if (!p.hidden) {
        d.position.set(0, -50, 0);
        d.scale.setScalar(0);
        d.updateMatrix();
        this.pMesh.setMatrixAt(i, d.matrix);
        p.hidden = true;
        continue;
      }
      if (p.life > 0) p.hidden = false;
    }
    this.pMesh.instanceMatrix.needsUpdate = true;
    if (this.pMesh.instanceColor) this.pMesh.instanceColor.needsUpdate = true;
  }

  /** (1.16.11) The drawn land's height at (x, z) (for tests and the console). */
  landHeight(x, z) {
    return heightAt(x, z);
  }

  geo(key, make) {
    let g = this.geoCache.get(key);
    if (!g) {
      g = make();
      this.geoCache.set(key, g);
    }
    return g;
  }
  ringGeo() {
    return (this._ringGeoRef = this.geo('ring', () => new THREE.RingGeometry(0.86, 1, 48).rotateX(-Math.PI / 2)));
  }
  // (1.8) ground shapes with rings of points inside them, not only round the edge, so on the hills they lie
  // over the land instead of cutting through it
  discGeo() {
    return (this._discGeoRef = this.geo('disc', () => new THREE.RingGeometry(0.0001, 1, 64, 20).rotateX(-Math.PI / 2)));
  }
  sectorGeo(angle, inner = 0) {
    const a = Math.round(angle * 100) / 100;
    const g = this.geo(`sector:${a}:${inner}`, () => new THREE.RingGeometry(inner > 0 ? inner : 0.0001, 1, 40, inner > 0 ? 6 : 16, -a / 2, a).rotateX(-Math.PI / 2));
    g.userData.sector = { angle: a, inner }; // (2.21.0) so a flash of it can be the effect system's fan of light
    return g;
  }
  rectGeo() {
    // Unit rectangle starting at the origin and extending along +X.
    return (this._rectGeoRef = this.geo('rect', () => new THREE.PlaneGeometry(1, 1, 48, 6).rotateX(-Math.PI / 2).translate(0.5, 0, 0)));
  }

  /** A flat shape on the ground that grows and fades (slashes, shockwaves, click markers). */
  flash(geometry, { x, z, y = 0.07, dir = 0, color = 0xffffff, from = 1, to = 1, sx = 1, sz = 1, dur = 0.25, opacity = 0.9, additive = true }) {
    // (1.69) Ko Ko: "no more drawn effects for all skills in the game (like a circle ring in berserker battle trance)".
    // A hundred and fifty effects drew a hard, flat-coloured ring or disc through here. They are the effect system's
    // soft shockwave and its mottled disc of light now, wherever they were lights (additive) of an even shape.
    if (additive && sx === 1 && sz === 1 && this.vfx && this.quality !== 'lowest' && (geometry === this._ringGeoRef || geometry === this._discGeoRef)) {
      try {
        const c = new THREE.Color(color).multiplyScalar(Math.min(1.4, 0.55 + opacity * 0.75));
        if (geometry === this._ringGeoRef) this.vfx.ring({ x, z, y: Math.max(0.1, y), r0: from, r1: to, color: c, dur: Math.max(0.2, dur * 1.15), thick: 0.1 });
        else this.vfx.disc({ x, z, y: Math.max(0.08, y), r0: from, r1: to, color: c, dur: Math.max(0.2, dur * 1.1), alpha: Math.min(1, 0.35 + opacity) * (dur > 1 ? 0.4 : 0.8) }); // (2.21.0) quieter, and a pool that stays a while much quieter: it is ground, not a lamp
        return null;
      } catch { /* fall through to the drawn one */ }
    }
    // (2.21.0) Ko Ko, 23 December 2026, of a frame from the trailer: "these are some of the effects i am not a big fan off".
    // The wedge was the last flat shape: a cone skill's reach and a cleave's landing, an evenly lit slice with a hard
    // white edge. It is the effect system's fan of light now (a bright front, soft sides, thinning toward the caster). A
    // thin outer band (the old "its edge") is the fan's own front already, so it is not drawn a second time.
    if (additive && sx === 1 && sz === 1 && geometry.userData && geometry.userData.sector && this.vfx && this.quality !== 'lowest') {
      try {
        const S = geometry.userData.sector;
        if (S.inner >= 0.9) return null;
        const c = new THREE.Color(color).multiplyScalar(Math.min(1.3, 0.5 + opacity * 0.7));
        this.vfx.fan({ x, z, y: Math.max(0.1, Math.min(y, 0.3)), dir, angle: S.angle, inner: S.inner, r0: from, r1: to, color: c, dur: Math.max(0.2, dur * 1.1), alpha: Math.min(0.95, 0.4 + opacity * 0.55) });
        return null;
      } catch { /* fall through to the drawn one */ }
    }
    // (1.74) Ko Ko: "many of the subclasses skill still have drawn effects, please upgrade them all to have good effects".
    // The last flat shapes were the lanes and streaks: a flat-coloured rectangle on the ground or in the air (Death's
    // Cross's X, every signature skill's line, a heavy blow's lane). Each is the effect system's slash now: light that
    // draws along its length, bright at the edge and soft behind, and one in the air throws sparks along it.
    if (additive && geometry === this._rectGeoRef && this.vfx && this.quality !== 'lowest' && sx > 0.05) {
      try {
        const c = new THREE.Color(color).multiplyScalar(Math.min(1.4, 0.55 + opacity * 0.75)), hi = c.clone().lerp(new THREE.Color(0xffffff), 0.55);
        const air = y >= 0.4, x1 = x + Math.cos(dir) * sx, z1 = z + Math.sin(dir) * sx;
        // in the air, a narrow blade of light; on the ground, a bright line down the middle and a soft mist of light over
        // the lane's width (a lane is read as where the blow lands: never a flat slab)
        this.vfx.slash({ x0: x, z0: z, x1, z1, y: Math.max(0.12, y), width: air ? Math.min(0.9, Math.max(0.2, sz * 1.5)) : Math.min(0.42, Math.max(0.16, sz * 0.55)), color: hi, color2: c, dur: Math.max(0.2, dur * 1.15), draw: air ? 0.3 : dur > 0.6 ? 0.08 : 0.15 });
        if (!air && sz > 0.25) {
          const n = Math.min(24, Math.max(2, Math.round(sx / Math.max(0.5, sz * 0.7))));
          for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, px = x + (x1 - x) * k, pz = z + (z1 - z) * k; this.vfx.emit({ x: px, y: 0.15, z: pz, n: 1, frame: 0, color: c, size: sz * 1.25, size1: sz * 1.1, life: Math.max(0.25, dur * 1.1), alpha: Math.min(0.5, 0.18 + opacity * 0.3), fadeIn: 0.12, fadePow: 1.2, always: true }); }
        }
        if (air && sx > 1.2) {
          const n = Math.min(12, Math.round(sx * 1.4));
          for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, px = x + (x1 - x) * k, pz = z + (z1 - z) * k; this.vfx.emit({ x: px, y, z: pz, n: 1, frame: 1, color: 0xffffff, color2: c, size: 0.22, size1: 0.04, life: 0.35, speed: 2.5, up: 1.5, dir: dir + (i % 2 ? 1.57 : -1.57), cone: 0.5, stretch: 1.4, drag: 2, grav: 4 }); }
        }
        return null;
      } catch { /* fall through to the drawn one */ }
    }
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    if (additive && geometry.type === 'CylinderGeometry') softBeam(mat); // (2.49.0) a pillar of light has no edges
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.position.set(x, y, z);
    mesh.rotation.y = -dir;
    this.scene.add(mesh);
    this.flashes.push({ mesh, mat, t: 0, dur, from, to, sx, sz, opacity });
    return mesh;
  }

  /** Run fn after `t` seconds of drawing (effects that play out in steps, like Ricochet's legs). */
  later(t, fn) {
    if (t <= 0) return fn();
    (this.laters = this.laters || []).push({ t, fn });
  }

  /**
   * (1.9.22) Wading: how far a body standing at (x, z) sits down into a pond, in metres (0 on land). Ponds and the
   * glowing pools only: ice holds you up, and the void pools are only a sheen. Drawn only, like the hills: the
   * game's ground is the same flat field, so nothing about moving or fighting changes. The water's own ground hides
   * the legs, and each body leaves rings as it moves.
   */
  waterDepth(x, z) {
    // (1.71) on the Wishkeep's bridge: a negative depth, so whoever stands there is lifted onto its deck
    for (const D of this.decks || []) {
      const dx = x - D.x, dz = z - D.z, along = dx * Math.cos(D.a) + dz * Math.sin(D.a), across = -dx * Math.sin(D.a) + dz * Math.cos(D.a);
      if (Math.abs(across) > D.half || Math.abs(along) > D.len / 2) continue;
      const f = ((along + D.len / 2) / D.len) * (D.prof.length - 1), i = Math.max(0, Math.min(D.prof.length - 2, Math.floor(f))), t = f - i;
      const y0 = D.prof[i], y1 = D.prof[i + 1];
      if (y0 == null || y1 == null) continue;
      return Math.min(0, heightAt(x, z) - (y0 + (y1 - y0) * t));
    }
    const B = BIOMES[this.look];
    const pools = this.biome && this.biome.pools;
    const kind = poolKind(B, pools);
    if ((kind !== 'water' && kind !== 'glow') || !pools || !pools.length || this.terrainExplore === false) return 0;
    let k = 0;
    for (const p of pools) {
      const dx = x - p.x, dz = z - p.z;
      const d = Math.hypot(dx, dz);
      if (d > p.r * 1.3) continue;
      const into = poolRadius(p, Math.atan2(dz, dx)) - d; // metres in from the shore
      if (into > 0) k = Math.max(k, Math.min(1, into / 2.2));
    }
    return k * (kind === 'glow' ? 0.45 : 0.8);
  }

  /** (1.13.8) The Nightmare Board's beacon (see where it is built). update(dt) turns it and sends up embers. */
  buildNmBeacon() {
    const g = new THREE.Group();
    const add = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    // the shaft: two open cylinders, a bright core and a soft sheath, fading upward (vertex alpha by height)
    const shaft = (r, h, c, o) => {
      const geo = new THREE.CylinderGeometry(r * 0.7, r, h, 20, 6, true);
      const pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
      const base = new THREE.Color(c);
      for (let i = 0; i < pos.count; i++) { const k = 1 - (pos.getY(i) + h / 2) / h; col[i * 3] = base.r * k; col[i * 3 + 1] = base.g * k; col[i * 3 + 2] = base.b * k; }
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
      m.position.y = h / 2 + 0.1;
      return m;
    };
    const core = shaft(0.28, 9, 0xff4a5e, 0.55), sheath = shaft(0.85, 7, 0xb01838, 0.3);
    const sig = new THREE.Group();
    sig.position.y = 3.1;
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.035, 8, 48), add(0xffd27a, 0.95));
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 8, 40), add(0xff3a52, 0.9));
    const r3 = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.02, 6, 56), add(0xffb0c0, 0.55));
    // a crescent: a disc with a darker disc taken out of it (drawn as two discs, the cut one in front)
    const moon = new THREE.Mesh(new THREE.CircleGeometry(0.32, 28), add(0xfff1cf, 0.95));
    const cut = new THREE.Mesh(new THREE.CircleGeometry(0.28, 28), new THREE.MeshBasicMaterial({ color: 0x1a0610, transparent: true, opacity: 0.92, depthWrite: false, side: THREE.DoubleSide }));
    cut.position.set(0.13, 0.06, 0.01);
    const face = new THREE.Group();
    face.add(moon, cut);
    sig.add(r1, r2, r3, face);
    const shards = [];
    for (let i = 0; i < 6; i++) {
      const sh = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), add(i % 2 ? 0xffd27a : 0xff4a5e, 0.95));
      sh.scale.set(0.7, 1.6, 0.7);
      sig.add(sh);
      shards.push(sh);
    }
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex(), color: 0xff3a52, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
    halo.scale.set(3.2, 3.2, 1);
    sig.add(halo);
    const floor = new THREE.Mesh(this.ringGeo(), add(0xff3a52, 0.35));
    floor.rotation.x = 0; floor.position.y = 0.06; floor.scale.setScalar(1.5);
    g.add(core, sheath, sig, floor);
    let t = Math.random() * 6, ember = 0;
    const fq = new THREE.Quaternion();
    const fx = {
      group: g,
      update: (dt) => {
        t += dt;
        sig.position.y = 3.1 + Math.sin(t * 1.3) * 0.12;
        r1.rotation.set(Math.PI / 2 + Math.sin(t * 0.7) * 0.35, t * 0.9, 0);
        r2.rotation.set(Math.PI / 2 + Math.cos(t * 0.8) * 0.4, -t * 1.4, 0.3);
        r3.rotation.set(Math.PI / 2, 0, t * 0.35);
        face.parent.getWorldQuaternion(fq).invert(); face.quaternion.copy(fq.multiply(this.camera.quaternion)); // the crescent always faces you
        shards.forEach((sh, i) => { const a = t * 1.1 + (i / shards.length) * Math.PI * 2; sh.position.set(Math.cos(a) * 1.0, Math.sin(a * 2 + i) * 0.18, Math.sin(a) * 1.0); sh.rotation.y = a * 2; });
        halo.material.opacity = 0.45 + 0.15 * Math.sin(t * 2.1);
        core.material.opacity = 0.45 + 0.12 * Math.sin(t * 1.7);
        ember -= dt;
        if (ember <= 0 && fx.x != null) {
          ember = 0.14;
          const a = Math.random() * Math.PI * 2, rr = 0.3 + Math.random() * 0.9;
          this.burst(fx.x + Math.cos(a) * rr, 0.3, fx.z + Math.sin(a) * rr, { count: 1, color: Math.random() < 0.6 ? 0xff4a5e : 0xffd27a, speed: 0.2, up: 2.6, gravity: -0.4, life: 1.6, size: 0.55 });
        }
      },
    };
    return fx;
  }

  /** (1.9.22) One body's wading, eased in and out, with rings on the water while it moves. Returns how far to sink. */
  wade(key, x, z, dt, moving) {
    const W = (this.wades ||= new Map());
    let w = W.get(key);
    if (!w) W.set(key, (w = { d: 0, ring: 0 }));
    const want = this.waterDepth(x, z);
    if (want > 0.25 && w.d < 0.1) this.burst(x, 0.3, z, { count: 6, color: 0xdff4ff, speed: 2, up: 3, size: 0.6, life: 0.45 });
    w.d += (want - w.d) * (1 - Math.exp(-7 * dt));
    if (w.d > 0.12) {
      w.ring -= dt;
      if (w.ring <= 0) {
        w.ring = moving ? 0.32 : 1.4;
        this.flash(this.ringGeo(), { x, z, y: 0.06, color: 0xeaf8ff, from: 0.45, to: moving ? 1.5 : 1.1, dur: moving ? 0.7 : 1.3, opacity: 0.32 });
      }
    } else w.ring = 0;
    return Math.abs(w.d) < 0.005 ? 0 : w.d; // (1.71) below zero: up on a bridge
  }

  /** (0.93) The Seraph's hover: a slow bob, higher and leaning forward while it glides. Returns the height. */
  /**
   * (1.74.24) A blade has slid home: a glint at the scabbard's mouth (light and sparks, nothing drawn). (1.74.26) Quiet
   * Sheath's ('face'), as Ko Ko's picture has it: a long thin shine across the guard, a short one crossing it, a star.
   */
  sheathGlint(c, style = 'walk') {
    const V = this.vfx;
    if (!V) return;
    if (style !== 'face') {
      V.emit({ x: c.x, y: c.y, z: c.z, n: 1, frame: 8, color: 0xffffff, color2: 0xcfe0ff, size: 0.5, size1: 0.1, life: 0.26, spin: 0, always: true });
      V.emit({ x: c.x, y: c.y, z: c.z, n: 4, frame: 1, color: 0xffffff, color2: 0xb9c8ff, size: 0.07, life: 0.18, speed: 3.5, up: 1, drag: 6, stretch: 3, always: true });
      return;
    }
    const at = { x: c.x, y: c.y, z: c.z, spin: 0, always: true, speed: 0, up: 0 };
    V.emit({ ...at, n: 1, frame: 0, color: 0xffffff, color2: 0x9fd0ff, size: 0.085, size1: 0.07, life: 0.3, vx: 0.3, vy: 0.27, stretch: 26, fadePow: 3 }); // the long shine
    V.emit({ ...at, n: 1, frame: 0, color: 0xffffff, color2: 0x9fd0ff, size: 0.085, size1: 0.07, life: 0.3, vx: -0.3, vy: -0.27, stretch: 26, fadePow: 3 }); // and its other half
    V.emit({ ...at, n: 1, frame: 0, color: 0xe8f4ff, color2: 0x7aa8ff, size: 0.06, size1: 0.05, life: 0.22, vx: -0.25, vy: 0.3, stretch: 9, fadePow: 3 });
    V.emit({ ...at, n: 1, frame: 0, color: 0xe8f4ff, color2: 0x7aa8ff, size: 0.06, size1: 0.05, life: 0.22, vx: 0.25, vy: -0.3, stretch: 9, fadePow: 3 });
    V.emit({ ...at, n: 1, frame: 8, color: 0xffffff, color2: 0xbfe0ff, size: 1.0, size1: 0.2, life: 0.32 }); // the star at its heart
    V.emit({ ...at, n: 1, frame: 0, color: 0xdff0ff, color2: 0x5a7cff, size: 2.0, size1: 0.6, alpha: 0.6, life: 0.4, fadePow: 2 });
    V.emit({ x: c.x, y: c.y, z: c.z, n: 6, frame: 1, color: 0xffffff, color2: 0xb9c8ff, size: 0.08, life: 0.2, speed: 4, up: 1.2, drag: 6, stretch: 3, always: true });
  }
  /**
   * (0.93) An eye of the kind in the sky over the Seraph. (0.95) Drawn with more care: a soft gold glow round
   * it, a white rim (as if cut from the sky), a pearl-white eye, an amber iris with streaks, a deep pupil and two
   * points of light.
   */
  eyeTex() {
    if (this._eyeTex) return this._eyeTex;
    const W = 512, H = 256;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d');
    const cx = W / 2, cy = H / 2;
    const almond = (k = 1) => {
      g.beginPath();
      g.moveTo(cx - 210 * k, cy);
      g.bezierCurveTo(cx - 120 * k, cy - 112 * k, cx + 120 * k, cy - 112 * k, cx + 210 * k, cy);
      g.bezierCurveTo(cx + 120 * k, cy + 104 * k, cx - 120 * k, cy + 104 * k, cx - 210 * k, cy);
      g.closePath();
    };
    // the glow, and the white rim
    g.save();
    g.shadowColor = 'rgba(255, 214, 120, 0.95)';
    g.shadowBlur = 34;
    almond(1.06);
    g.fillStyle = '#fffaf0';
    g.fill();
    g.restore();
    // the white of the eye
    almond();
    const sc = g.createRadialGradient(cx, cy, 20, cx, cy, 220);
    sc.addColorStop(0, '#ffffff');
    sc.addColorStop(0.7, '#f6efe0');
    sc.addColorStop(1, '#d9c79c');
    g.fillStyle = sc;
    g.fill();
    g.save();
    almond();
    g.clip();
    // the iris: amber to deep gold, with fine streaks
    const R = 66;
    const ir = g.createRadialGradient(cx, cy, 8, cx, cy, R);
    ir.addColorStop(0, '#fff2b0');
    ir.addColorStop(0.35, '#f3b83c');
    ir.addColorStop(0.8, '#a8640c');
    ir.addColorStop(1, '#3a2204');
    g.fillStyle = ir;
    g.beginPath();
    g.arc(cx, cy, R, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgba(255, 236, 170, 0.35)';
    g.lineWidth = 2;
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * 24, cy + Math.sin(a) * 24);
      g.lineTo(cx + Math.cos(a) * (R - 6), cy + Math.sin(a) * (R - 6));
      g.stroke();
    }
    // the pupil, and the lights in it
    g.fillStyle = '#0c0804';
    g.beginPath();
    g.arc(cx, cy, 25, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(cx - 20, cy - 22, 11, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.arc(cx + 14, cy + 16, 5, 0, Math.PI * 2);
    g.fill();
    // the lid's shadow along the top
    const lid = g.createLinearGradient(0, cy - 100, 0, cy - 30);
    lid.addColorStop(0, 'rgba(60, 40, 10, 0.55)');
    lid.addColorStop(1, 'rgba(60, 40, 10, 0)');
    g.fillStyle = lid;
    g.fillRect(0, 0, W, cy);
    g.restore();
    // the line of the lids: heavier above
    almond();
    g.lineWidth = 7;
    g.strokeStyle = '#2a1c08';
    g.stroke();
    g.beginPath();
    g.moveTo(cx - 210, cy);
    g.bezierCurveTo(cx - 120, cy - 112, cx + 120, cy - 112, cx + 210, cy);
    g.lineWidth = 12;
    g.stroke();
    this._eyeTex = new THREE.CanvasTexture(c);
    this._eyeTex.colorSpace = THREE.SRGBColorSpace;
    return this._eyeTex;
  }
  /** (0.95) A soft round glow (for the Seraph's shots and its light). */
  /**
   * (1.67) The Samurai's Afterimage: a still, pale double of him where Sheathed Cut began (his own model for his own
   * image; a ring of light for an ally's). And the Corsair's Powder Casks: a barrel with a lit fuse at each spot.
   */
  afterimageFx(ev, world, mine) {
    this.images = this.images || new Map();
    const key = ev.pid || 0, old = this.images.get(key);
    if (old) { if (old.v) this.dropGhost(old.v); this.scene.remove(old.ring); old.ring.material.dispose(); this.images.delete(key); if (ev.gone) this.burst(old.x, 1.1, old.z, { count: 18, color: 0xdfe8ff, speed: 6, up: 2, life: 0.45, size: 0.6 }); }
    if (ev.gone) return;
    const y = 0;
    const ring = new THREE.Mesh(this.ringGeo(), new THREE.MeshBasicMaterial({ color: 0xcfdcff, transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide }));
    ring.position.set(ev.x, 0.08, ev.z); ring.scale.setScalar(0.9); this.scene.add(ring); // (1.103.1) above the land only: the ground's shader lifts it (the land's height was added twice)
    let v = null;
    if (mine && world) {
      v = this.makeGhost(world.cls, this.heroLook || world.cls, new THREE.MeshBasicMaterial({ color: 0xbfd0ff, transparent: true, opacity: 0.42, depthWrite: false }));
      v.group.position.set(ev.x, 0, ev.z); v.group.rotation.y = Math.PI / 2 - (ev.facing || 0); // (1.103.1) above the land only: the ground's shader lifts it (the land's height was added twice)
      this.scene.add(v.group);
    }
    this.images.set(key, { v, ring, x: ev.x, z: ev.z, t: 0, secs: ev.secs || 5 });
  }
  caskFx(ev) {
    this.caskViews = this.caskViews || new Map();
    const C = this.caskViews.get(ev.id);
    if (ev.k === 'plant') {
      const g = new THREE.Group(), y = 0;
      g.position.set(ev.x, 0, ev.z); this.scene.add(g); // (1.103.1) above the land only: the ground's shader lifts it (the land's height was added twice)
      const V = { g, t: 0, secs: ev.secs || 9, x: ev.x, z: ev.z, y, spark: 0 };
      this.caskViews.set(ev.id, V);
      loadProps().then((meshes) => { // the town's own barrel, a little smaller
        const src = meshes && meshes.barrel;
        if (!src || this.caskViews.get(ev.id) !== V) return;
        const m = new THREE.Mesh(src.geometry, src.material);
        src.geometry.computeBoundingBox(); const box = src.geometry.boundingBox, h = Math.max(0.01, box.max.y - box.min.y), sc = 0.85 / h;
        m.scale.setScalar(sc); m.position.y = -box.min.y * sc; m.castShadow = true; g.add(m);
      }).catch(() => {});
      this.burst(ev.x, y + 0.3, ev.z, { count: 6, color: 0x8a6a3a, speed: 2.5, up: 2, life: 0.35, size: 0.5 });
    } else if (C) {
      this.scene.remove(C.g); this.caskViews.delete(ev.id);
      if (ev.k === 'boom') {
        try {
          caskBoom(this, ev); // (2.83.0) powderfx.js
        } catch { /* never worth a frame */ }
      }
    }
  }
  reworkStep(dt) {
    for (const [key, I] of this.images || []) {
      I.t += dt;
      I.ring.rotation.y += dt * 1.5; I.ring.material.opacity = 0.35 + 0.3 * Math.sin(I.t * 5);
      if (I.v) I.v.mat.opacity = 0.42 * Math.min(1, (I.secs - I.t) / 0.6 + 0.2);
      if (I.v && I.v.rig) I.v.rig.update(dt, { moving: false }); // (1.70) Ko Ko: "leaves an t pose model behind". The image stands as he stands, not as the model was made
      if (I.t >= I.secs) { if (I.v) this.dropGhost(I.v); this.scene.remove(I.ring); I.ring.material.dispose(); this.images.delete(key); }
    }
    for (const [id, C] of this.caskViews || []) {
      C.t += dt;
      if ((C.spark -= dt) <= 0) { C.spark = 0.08; this.vfx.emit({ x: C.x, y: C.y + 0.95, z: C.z, n: 1, frame: 8, color: 0xffffff, color2: 0xffa23a, size: 0.13, life: 0.3, up: 1.2, speed: 0.5 }); }
      if (C.t > C.secs + 6) { this.scene.remove(C.g); this.caskViews.delete(id); }
    }
  }
  /**
   * (1.66) Fishing pools (sim/fishing.js poolsOf): water lying on the ground, a wet bank round it, ripples, and two
   * shadows that swim. Built when the map changes. And the floats of whoever is fishing: `fishRigs`, by hero.
   */
  poolsStep(world, dt) {
    const id = world && world.map && world.mode === 'explore' ? world.map.id : null;
    if (this.poolMap !== id) {
      this.poolMap = id;
      if (this.poolGroup) { this.scene.remove(this.poolGroup); this.poolGroup.traverse((o) => { if (o.geometry && !o.geometry.userData.keep && o.geometry !== this.ringGeo()) o.geometry.dispose(); if (o.material && !o.material.userData.keep) o.material.dispose(); }); }
      this.poolGroup = null; this.poolList = []; this.decks = [];
      for (const R of this.fishRigs ? this.fishRigs.values() : []) this.scene.remove(R.g);
      if (this.fishRigs) this.fishRigs.clear();
      const P = id && world.pools ? world.pools() : [];
      if (P.length) {
        const TINT = { meadow: [0x2f7fc8, 0x7fd0e8], marsh: [0x3f6a52, 0x8fc09a], ash: [0x4a5a78, 0xc09a80], cold: [0x7fc8ea, 0xeaffff], sand: [0x2fb0a8, 0xb8f0d8], star: [0x3a2f98, 0xc8b8ff] };
        const g = new THREE.Group();
        for (const q of P) {
          const pale = (TINT[q.water] || TINT.meadow)[1];
          const rips = [0, 1].map((k) => { const m = new THREE.Mesh(this.ringGeo(), new THREE.MeshBasicMaterial({ color: pale, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide })); m.renderOrder = 4; m.userData.off = k * 1.3; g.add(m); return m; });
          // (1.71.4) Ko Ko: "the shadows of fishes in the lake need to be better than just a oval shape, with unique variations".
          // Each shadow is the outline of a fish that lives in this water (its own shape from the journal: a pike's long nose,
          // a ribbon tail, an eel), soft-edged, its size by kind; each swims its own way (wider or tighter, either way round,
          // its own pace, now and then a dart), its tail beating as it goes. The bigger lake holds more of them.
          const kinds = FISHES.filter((x) => (x.water === q.water || x.water === null) && (!x.map || x.map === id));
          const nF = q.r > 6 ? 6 : 3, fins = [];
          for (let k = 0; k < nF && kinds.length; k++) {
            const K = kinds[(k * 7 + id.length) % kinds.length], tex = this.fishShadowTex(K.id);
            const len = (1.2 + 0.35 * (K.rarity || 0)) * (q.r > 6 ? 1.3 : 1) * (0.85 + Math.random() * 0.3);
            const m = new THREE.Mesh(this.fishShadowGeo || (this.fishShadowGeo = Object.assign(new THREE.PlaneGeometry(1, 140 / 240).rotateX(-Math.PI / 2), { userData: { keep: true } })), new THREE.MeshBasicMaterial({ map: tex, color: 0xffffff, transparent: true, opacity: 0.45 + Math.random() * 0.15, depthWrite: false }));
            m.scale.set(len, 1, len * 0.6); m.renderOrder = 3;
            m.userData = { off: Math.random() * 6.28, dir: Math.random() < 0.5 ? 1 : -1, sp: 0.35 + Math.random() * 0.45, ring: 0.3 + Math.random() * 0.4, wob: 0.08 + Math.random() * 0.14, beat: 6 + Math.random() * 5, len, dart: 0, a: 0 };
            m.userData.a = m.userData.off;
            g.add(m); fins.push(m);
          }
          const L = { q, y: 0, rips, fins, glint: Math.random() * 2 };
          // (1.71) Ko Ko: "other fishing ponds found in exploration maps no need a miniature bridge, just let players fish on from
          // the side of the pond"; and the Wishkeep's lake, bigger now, has "an actual bridge" right across it, which you
          // walk over (waterDepth lifts you onto its deck instead of into the water).
          // (1.71.3) Ko Ko: "the bridge is still awful sadly (players phase through the bridge). I don't think we need it ...
          // you can remove it": no bridge, and no pier on any pool; you fish from the bank
          this.poolList.push(L);
        }
        this.poolGroup = g; this.scene.add(g);
      }
    }
    for (const L of this.poolList || []) {
      const q = L.q, t = this.time;
      for (const m of L.rips) { const k = ((t + m.userData.off) % 2.6) / 2.6; m.position.set(q.x + Math.sin(m.userData.off * 7) * q.r * 0.3, L.y + 0.13, q.z + Math.cos(m.userData.off * 5) * q.r * 0.3); m.scale.setScalar(0.15 + k * q.r * 0.55); m.material.opacity = 0.55 * (1 - k); }
      for (const m of L.fins) {
        // (1.71.4) each its own swim: round the lake its own way, wandering in and out, darting now and then, tail beating
        const U = m.userData;
        if (U.dart > 0) U.dart -= dt; else if (Math.random() < dt * 0.12) U.dart = 0.5 + Math.random() * 0.4;
        U.a += U.dir * U.sp * (U.dart > 0 ? 3.2 : 1) * dt * (6 / Math.max(3, q.r));
        const a = U.a, rr = q.r * (U.ring + U.wob * Math.sin(t * 0.37 + U.off) + 0.05 * Math.sin(t * 1.3 + U.off * 2));
        const nx = q.x + Math.cos(a) * rr, nz = q.z + Math.sin(a) * rr, vx = nx - m.position.x, vz = nz - m.position.z;
        if (vx * vx + vz * vz > 1e-8) m.rotation.y = Math.atan2(vz, -vx);
        m.rotation.y += Math.sin(t * U.beat * (U.dart > 0 ? 2 : 1) + U.off) * 0.12; // the tail
        m.position.set(nx, L.y + 0.11, nz);
      }
      if ((L.glint -= dt) <= 0) { L.glint = 0.5 + Math.random() * 0.9; const a = Math.random() * Math.PI * 2, rr = Math.random() * q.r * 0.8; this.vfx.emit({ x: q.x + Math.cos(a) * rr, y: L.y + 0.2, z: q.z + Math.sin(a) * rr, n: 1, frame: 8, color: 0xffffff, color2: 0xbfe8ff, size: 0.16, life: 0.7, up: 0.25, speed: 0 }); }
    }
    for (const R of this.fishRigs ? this.fishRigs.values() : []) {
      R.t += dt;
      const dip = R.bite > 0 ? -0.16 + 0.05 * Math.sin(R.t * 34) : 0.03 * Math.sin(R.t * 2.4);
      R.bob.position.set(R.bx, R.y + 0.2 + dip, R.bz);
      const h = R.mine && world.player ? world.player : R; // the line runs from her hand (an ally's float has none)
      if (R.line) { const a = R.line.geometry.attributes.position, hx = h.x ?? R.hx, hz = h.z ?? R.hz, hy = 1.5; for (let i = 0; i <= 8; i++) { const k = i / 8; a.setXYZ(i, hx + (R.bx - hx) * k, hy + (R.y + 0.3 - hy) * k + Math.sin(k * Math.PI) * 0.55, hz + (R.bz - hz) * k); } a.needsUpdate = true; }
      if (R.bite > 0) {
        R.bite -= dt;
        const left = Math.max(0, R.bite), k = left / R.secs, pos = pullPos(R.kind, 1 - k), hot = pos >= R.zone[0] && pos <= R.zone[1]; // gold while a press would be in the sweet spot
        R.ring.visible = true; R.ring.position.set(R.bx, R.y + 0.16, R.bz); R.ring.scale.setScalar(hot ? 0.95 + 0.25 * Math.sin(R.t * 30) : 0.6 + 1.6 * Math.abs(pos - (R.zone[0] + R.zone[1]) / 2)); R.ring.material.color.set(hot ? 0xffd24a : 0xffffff); R.ring.material.opacity = hot ? 1 : 0.8;
        R.core.visible = true; R.core.position.set(R.bx, R.y + 0.15, R.bz); R.core.scale.setScalar(0.6);
        if ((R.spl = (R.spl || 0) - dt) <= 0) { R.spl = 0.07; this.vfx.emit({ x: R.bx, y: R.y + 0.2, z: R.bz, n: 2, always: true, frame: 8, color: 0xffffff, color2: 0x9fd8ff, size: 0.14, life: 0.4, up: 2.2, speed: 1.2 }); }
      } else if (R.ring.visible) { R.ring.visible = false; R.core.visible = false; }
    }
  }
  /** A cast: the float out on the water, and (for her own) the line to it. */
  fishCast(ev, mine) {
    this.fishEnd(ev);
    (this.fishRigs || (this.fishRigs = new Map()));
    const g = new THREE.Group(), y = 0;
    const bob = new THREE.Group();
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff4a3a }));
    const low = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.3, 5), new THREE.MeshBasicMaterial({ color: 0x2a2218 })); pin.position.y = 0.2;
    bob.add(top, low, pin); g.add(bob);
    const ring = new THREE.Mesh(this.ringGeo(), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, depthWrite: false, depthTest: false, side: THREE.DoubleSide })); ring.visible = false; ring.renderOrder = 7;
    const core = new THREE.Mesh(this.ringGeo(), new THREE.MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0.55, depthWrite: false, depthTest: false, side: THREE.DoubleSide })); core.visible = false; core.renderOrder = 6;
    g.add(ring, core);
    let line = null;
    if (mine) { const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(27), 3)); line = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: 0xf2ead8, transparent: true, opacity: 0.8 })); line.frustumCulled = false; g.add(line); }
    this.scene.add(g);
    this.fishRigs.set(ev.pid || 0, { g, bob, ring, core, line, mine, bx: ev.bx, bz: ev.bz, hx: ev.x, hz: ev.z, y, t: 0, bite: 0, secs: 1, perfect: 0.3 });
    try { this.vfx.ring({ x: ev.bx, z: ev.bz, r0: 0.1, r1: 0.9, color: 0xdff4ff, dur: 0.5, thick: 0.06 }); this.burst(ev.bx, y + 0.2, ev.bz, { count: 8, color: 0xbfe8ff, speed: 2.5, up: 3, life: 0.4, size: 0.35 }); } catch { /* never worth a frame */ }
  }
  fishBite(ev) {
    const R = this.fishRigs && this.fishRigs.get(ev.pid || 0);
    if (R) { R.bite = ev.secs; R.secs = ev.secs; R.zone = ev.zone || [0.7, 1]; R.kind = ev.kind || 0; }
  }
  /** The float comes in. `caught`: with a splash in this colour. */
  fishEnd(ev, caught = null) {
    const R = this.fishRigs && this.fishRigs.get(ev.pid || 0);
    if (!R) return;
    this.scene.remove(R.g);
    R.g.traverse((o) => { if (o.geometry && !o.geometry.userData.keep && o.geometry !== this.ringGeo()) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    this.fishRigs.delete(ev.pid || 0);
  }
  fishSplash(ev, color = 0xbfe8ff, big = false) {
    const y = 0;
    try {
      this.vfx.ring({ x: ev.x, z: ev.z, r0: 0.2, r1: big ? 3.2 : 1.6, color, dur: 0.5, thick: big ? 0.14 : 0.08 });
      this.burst(ev.x, y + 0.3, ev.z, { count: big ? 34 : 16, color: 0xdff4ff, speed: big ? 6 : 4, up: big ? 7 : 5, life: 0.7, size: 0.5 });
      if (big) this.burst(ev.x, y + 0.8, ev.z, { count: 26, color, speed: 5, up: 8, life: 1.1, size: 0.7 });
    } catch { /* never worth a frame */ }
  }
  /** (1.65) The mark over a sign-bearer: a wyrm's eye, amber with a slit pupil, in a dark diamond. */
  signTex() {
    if (this._signTex) return this._signTex;
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    g.translate(64, 64);
    g.beginPath(); g.moveTo(0, -58); g.lineTo(46, 0); g.lineTo(0, 58); g.lineTo(-46, 0); g.closePath();
    g.fillStyle = 'rgba(24,12,4,0.88)'; g.fill(); g.lineWidth = 6; g.strokeStyle = '#ffb04a'; g.stroke();
    const eye = g.createRadialGradient(0, 0, 2, 0, 0, 30); eye.addColorStop(0, '#fff2b8'); eye.addColorStop(0.55, '#ff9a2a'); eye.addColorStop(1, '#b8440c');
    g.beginPath(); g.ellipse(0, 0, 30, 19, 0, 0, Math.PI * 2); g.fillStyle = eye; g.fill();
    g.beginPath(); g.ellipse(0, 0, 5, 17, 0, 0, Math.PI * 2); g.fillStyle = '#140804'; g.fill();
    this._signTex = new THREE.CanvasTexture(c); this._signTex.colorSpace = THREE.SRGBColorSpace;
    return this._signTex;
  }
  /**
   * (1.65) A wild wyrm on its way. Ko Ko: "a big announcement in the map that a dragon is spawning soon before actually
   * spawning". A ring closes on the spot it will land on, its shadow circles lower and lower, embers fall.
   */
  wyrmOmen(ev) {
    this.wyrmOmenEnd();
    const color = ev.color || 0xffb04a, g = new THREE.Group();
    const ring = new THREE.Mesh(this.ringGeo(), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide }));
    const spot = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.12, depthWrite: false }));
    const shade = new THREE.Mesh(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.42, depthWrite: false }));
    g.add(spot, ring, shade); g.position.set(ev.x, 0.1, ev.z); // (1.103.1) above the land: the ground's shader lifts it (the land's height was added twice: it hung in the air on a hill)
    this.scene.add(g);
    this.omen = { g, ring, spot, shade, t: 0, secs: ev.secs || 6, x: ev.x, z: ev.z, color, ember: 0 };
  }
  wyrmOmenEnd() {
    const O = this.omen; if (!O) return;
    this.scene.remove(O.g); O.spot.geometry.dispose(); O.shade.geometry.dispose(); for (const m of [O.ring, O.spot, O.shade]) m.material.dispose();
    this.omen = null;
  }
  wyrmOmenStep(dt) {
    const O = this.omen; if (!O) return;
    O.t += dt; const k = Math.min(1, O.t / O.secs), land = 4.4;
    if (O.t > O.secs + 0.6) return this.wyrmOmenEnd();
    O.ring.scale.setScalar(land + (1 - k) * 9); O.ring.material.opacity = 0.35 + 0.6 * k;
    O.spot.scale.setScalar(land); O.spot.material.opacity = 0.08 + 0.22 * k * (0.7 + 0.3 * Math.sin(O.t * (6 + 10 * k)));
    // (2.15.4) Ko Ko: "spinning drawn oval before landing is weird, could be better before the dragon descends". No
    // circling oval: its shadow grows where it will land as it comes straight down, and its wingbeats (faster as it
    // nears) blow rings of dust out across the ground and shake the air
    const sz = 0.6 + 3.6 * k * k;
    O.shade.position.set(0, 0.02, 0); O.shade.rotation.y = 0; O.shade.scale.set(sz, 1, sz); O.shade.material.opacity = 0.1 + 0.45 * k;
    O.beat = (O.beat ?? 0.6) - dt;
    if (O.beat <= 0 && O.t < O.secs) {
      O.beat = 0.85 - 0.5 * k;
      const yy = 0;
      this.vfx.ring({ x: O.x, z: O.z, r0: 1.2 + 2 * k, r1: 6 + 4 * k, color: 0xd8d0c0, dur: 0.55, thick: 0.08 });
      this.vfx.emit({ x: O.x, y: yy + 0.3, z: O.z, n: Math.round(8 + 14 * k), frame: VF.SMOKE, color: 0xb8ac98, color2: 0x6a6050, size: 0.8, size1: 1.8, life: 0.8, speed: 6 + 5 * k, up: 0.4, spread: 1.5 });
      this.shake = Math.max(this.shake || 0, 0.08 + 0.22 * k);
    }
    if ((O.ember -= dt) <= 0) { O.ember = 0.09 - 0.05 * k; const b = Math.random() * Math.PI * 2, d = Math.random() * land; this.vfx.emit({ x: O.x + Math.cos(b) * d, y: 7 + Math.random() * 3, z: O.z + Math.sin(b) * d, n: 1, always: true, frame: 8, color: 0xffffff, color2: O.color, size: 0.22, life: 1.1, up: -6.5, speed: 0.3 }); }
  }
  /** (1.65) It lands: the ground rings out. */
  wyrmLand(ev) {
    this.wyrmOmenEnd();
    const y = 0, color = ev.color || 0xffb04a;
    try {
      this.vfx.ring({ x: ev.x, z: ev.z, r0: 0.6, r1: 8, color, dur: 0.6, thick: 0.22 });
      this.vfx.ring({ x: ev.x, z: ev.z, r0: 0.4, r1: 5, color: 0xfff1c4, dur: 0.4, thick: 0.1 });
      this.burst(ev.x, y + 0.6, ev.z, { count: 40, color, speed: 11, up: 5, life: 0.8, size: 0.8 });
      this.burst(ev.x, y + 0.4, ev.z, { count: 26, color: 0x8a7a5a, speed: 7, up: 2, life: 0.9, size: 0.9 });
    } catch { /* an effect is never worth a frame */ }
  }
  /** (1.65) Caught: its wild body begins its last flight (wyrmCheer ends it). `ev.eid` is the wild wyrm's enemy id. */
  wyrmCaughtFx(ev) {
    const D = this.guardDragons && this.guardDragons.get('wild' + ev.eid), C = { t: 0, dur: 1.25, x: ev.x, z: ev.z, color: ev.color || 0xffd98a };
    if (D) D.caught = C; else this.wyrmCheer(C);
    try { this.vfx.ring({ x: ev.x, z: ev.z, r0: 6, r1: 0.5, color: C.color, dur: 1.1, thick: 0.18 }); } catch { /* never worth a frame */ }
  }
  /** (1.65) The cheer when a wyrm is caught: light going up, and three bursts in its rarity's colour, gold and white. */
  wyrmCheer(C) {
    const y = 0;
    try {
      this.vfx.ring({ x: C.x, z: C.z, r0: 0.4, r1: 7, color: C.color, dur: 0.7, thick: 0.2 });
      this.vfx.ring({ x: C.x, z: C.z, r0: 0.3, r1: 4.2, color: 0xffffff, dur: 0.45, thick: 0.1 });
      this.burst(C.x, y + 4.5, C.z, { count: 48, color: C.color, speed: 9, up: 6, life: 1.3, size: 0.8 });
      this.burst(C.x, y + 4.0, C.z, { count: 34, color: 0xffd98a, speed: 6.5, up: 8, life: 1.5, size: 0.65 });
      this.burst(C.x, y + 5.0, C.z, { count: 26, color: 0xffffff, speed: 12, up: 4, life: 1.0, size: 0.5 });
      for (let i = 0; i < 26; i++) this.vfx.emit({ x: C.x + (Math.random() - 0.5) * 1.2, y: y + 0.3 + i * 0.28, z: C.z + (Math.random() - 0.5) * 1.2, n: 2, always: true, frame: 8, color: 0xffffff, color2: C.color, size: 0.34, life: 1.2, up: 3.2, speed: 0.6 });
    } catch { /* an effect is never worth a frame */ }
  }

  glowTex() {
    if (this._glowTex) return this._glowTex;
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255, 255, 255, 1)');
    r.addColorStop(0.25, 'rgba(255, 236, 180, 0.85)');
    r.addColorStop(0.6, 'rgba(255, 200, 110, 0.25)');
    r.addColorStop(1, 'rgba(255, 190, 90, 0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
    this._glowTex = new THREE.CanvasTexture(c);
    return this._glowTex;
  }
  /** (0.93) A thing that plays out over `dur` seconds: up(k, dt) each frame, then it is taken away. */
  fxBit(obj, dur, up) {
    this.scene.add(obj);
    (this.fxBits = this.fxBits || []).push({ obj, t: 0, dur, up });
    return obj;
  }
  /** (0.93) An eye that opens (a blink in reverse), stares, and closes: at (x, y, z), `size` wide. */
  skyEye(x, y, z, size, dur, delay = 0) {
    // (0.95) it opens wide with a little spring, a glow swells behind it, it holds with a slow breath of light,
    // and closes quickly (a blink), the glow lingering a moment after
    const g = new THREE.Group();
    const mat = new THREE.SpriteMaterial({ map: this.eyeTex(), transparent: true, depthWrite: false, opacity: 0 });
    const s = new THREE.Sprite(mat);
    const gm = new THREE.SpriteMaterial({ map: this.glowTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffd98a, opacity: 0 });
    const glow = new THREE.Sprite(gm);
    glow.scale.set(size * 1.6, size * 1.1, 1);
    g.add(glow, s);
    g.position.set(x, y, z);
    s.scale.set(size, 0.01, 1);
    const back = (u) => 1 + 2.4 * Math.pow(u - 1, 3) + 1.4 * Math.pow(u - 1, 2); // ease out, overshooting
    return this.fxBit(g, dur + delay + 0.2, (k, t) => {
      const u = Math.max(0, t - delay) / dur;
      const open = u <= 0 ? 0 : u < 0.22 ? back(u / 0.22) : u > 0.9 ? Math.max(0, (1 - u) / 0.1) : 1;
      const breath = 1 + 0.04 * Math.sin(t * 6);
      s.scale.set(size * (0.85 + 0.15 * Math.min(1, open)) * breath, Math.max(0.01, size * 0.5 * open), 1);
      mat.opacity = Math.min(1, open * 1.6);
      gm.opacity = u <= 0 ? 0 : u < 1 ? 0.55 * Math.min(1, u * 4) * breath : Math.max(0, 0.55 * (1 - (t - delay - dur) / 0.2));
    });
  }
  /** (0.93) A cloud: a cluster of soft white puffs that swells in and thins away. */
  skyCloud(x, y, z, size, dur, { grow = 0.4, drift = 0 } = {}) {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x9aa4b8, emissiveIntensity: 0.55, roughness: 1, transparent: true, opacity: 0, depthWrite: false });
    const geo = this._puffGeo || (this._puffGeo = new THREE.IcosahedronGeometry(1, 2));
    for (let i = 0; i < 9; i++) {
      const m = new THREE.Mesh(geo, mat);
      const a = (i / 9) * Math.PI * 2;
      const r = i === 0 ? 0 : 0.55 + 0.25 * ((i * 7) % 3);
      m.position.set(Math.cos(a) * r * size, (i % 3) * 0.12 * size, Math.sin(a) * r * 0.6 * size);
      m.scale.setScalar(size * (i === 0 ? 0.6 : 0.36 + 0.08 * (i % 3)));
      g.add(m);
    }
    g.position.set(x, y, z);
    return this.fxBit(g, dur, (k) => {
      const s = 1 - grow + grow * Math.min(1, k * 3);
      g.scale.setScalar(s);
      g.position.y = y + drift * k;
      mat.opacity = Math.min(0.92, k * 6) * (k > 0.7 ? (1 - k) / 0.3 : 1);
    });
  }

  updateFlashes(dt) {
    if (this.fxBits && this.fxBits.length) {
      // (0.93) the Seraph's eyes, clouds and light
      for (const b of this.fxBits) {
        b.t += dt;
        const k = Math.min(1, b.t / b.dur);
        b.up(k, b.t);
        if (b.up2) b.up2(k);
        if (k >= 1) {
          this.scene.remove(b.obj);
          b.obj.traverse((o) => { if (o.material && o.material.dispose) o.material.dispose(); if (o.geometry && o.geometry !== this._puffGeo && o.geometry.dispose) o.geometry.dispose(); });
          b.done = true;
        }
      }
      this.fxBits = this.fxBits.filter((b) => !b.done);
    }
    if (this.laters && this.laters.length) {
      const due = [];
      this.laters = this.laters.filter((l) => ((l.t -= dt) > 0 ? true : (due.push(l), false)));
      for (const l of due) l.fn();
    }
    for (const f of this.flashes) {
      f.t += dt;
      const k = Math.min(1, f.t / f.dur);
      const s = lerp(f.from, f.to, easeOut(k));
      f.mesh.scale.set(s * f.sx, 1, s * f.sz);
      f.mat.opacity = f.opacity * (1 - k);
      if (k >= 1) {
        this.scene.remove(f.mesh);
        f.mat.dispose();
        f.done = true;
      }
    }
    this.flashes = this.flashes.filter((f) => !f.done);
  }

  moveMarker(x, z, attack) {
    this.flash(this.ringGeo(), { x, z, color: attack ? 0xff6b6b : 0x8dffb0, from: 1.1, to: 0.25, dur: 0.35, opacity: 0.9, additive: false });
  }

  /** (2.65.0) Where someone pinged: two rings going out over the ground, in the ping's colour. */
  pingLights() { return (this.pingFx ||= new PingLights(this.scene, () => 0)); }

  /** React to a simulation event with visuals. */
  /**
   * (1.8) Dimension Step's strings: thin bright lines, a pale core and a violet glow, held still while time is
   * stopped, then snapping and fading when every cut lands. Each is { line, glow, t, hold, fade }.
   */
  addString(ax, az, bx, bz, y = 1.1, y2 = y) {
    this.strings = this.strings || [];
    const pts = [new THREE.Vector3(ax, y, az), new THREE.Vector3(bx, y2, bz)];
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const core = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xf6eeff, transparent: true, opacity: 0.95, depthTest: false }));
    // the glow: the same line, a hair above and below, in violet, added on
    const gpts = [new THREE.Vector3(ax, y + 0.04, az), new THREE.Vector3(bx, y2 + 0.04, bz), new THREE.Vector3(bx, y2 - 0.04, bz), new THREE.Vector3(ax, y - 0.04, az)];
    const glow = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(gpts), new THREE.LineBasicMaterial({ color: 0xb07aff, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthTest: false }));
    core.renderOrder = glow.renderOrder = 30;
    this.scene.add(core, glow);
    const s = { core, glow, t: 0, age: 0, hold: true, fade: 0.45 };
    this.strings.push(s);
    return s;
  }

  stepStrings(dt) {
    if (!this.strings || !this.strings.length) return;
    this.strings = this.strings.filter((s) => {
      s.age += dt;
      if (s.hold && s.age > 3.5) s.hold = false; // never left hanging (a Step cut short by a map change)
      if (s.hold) return true;
      s.t += dt;
      const k = Math.max(0, 1 - s.t / s.fade);
      s.core.material.opacity = 0.95 * k;
      s.glow.material.opacity = 0.9 * k * (s.t < 0.08 ? 1.6 : 1);
      if (k > 0) return true;
      this.scene.remove(s.core, s.glow);
      s.core.geometry.dispose(); s.core.material.dispose(); s.glow.geometry.dispose(); s.glow.material.dispose();
      return false;
    });
  }

  /**
   * (1.9) What an emote looks like this frame on a rig: the clip, played once or looped, restarted when a new emote
   * begins (keyed by when it began); Sit settles into its loop.
   */
  emoteState(holder, id, at, now) {
    const E = id && EMOTE_BY_ID[id];
    if (!E) {
      holder.emoteKey = null;
      return {};
    }
    const key = id + '@' + at;
    const start = holder.emoteKey !== key;
    holder.emoteKey = key;
    const el = (now || 0) - (at || 0);
    if (E.then && el >= (E.thenAt || 1.2)) return { emote: E.then };
    return { emote: E.clip, emoteOnce: !!(E.once || E.then), emoteStart: start };
  }

  /**
   * (1.9) Stickers over heads: a sprite that pops up, bobs and fades, for the hero and every other player near.
   * list: [{ key, id, at, x, z, h }] (h: how tall the one under it is).
   */
  syncStickers(list, now, dt) {
    this.stickerViews = this.stickerViews || new Map();
    const seen = new Set();
    for (const s of list) {
      const k = s.key + ':' + s.id + '@' + s.at;
      seen.add(k);
      let v = this.stickerViews.get(k);
      if (!v) {
        this.texCache = this.texCache || new Map();
        const tk = 'sticker:' + s.id + '|' + (s.look || ''); // (1.71.10) in the sender's own face
        const chibi = isChibi(s.id); // (23 Dec) a loop: its picture changes, so each has a small texture of its own
        let tex = chibi ? null : this.texCache.get(tk);
        if (chibi) {
          const cv = document.createElement('canvas');
          cv.width = cv.height = CHIBI_SIZE;
          tex = new THREE.CanvasTexture(cv);
          tex.colorSpace = THREE.SRGBColorSpace;
        }
        if (!tex) {
          const holder = {};
          tex = new THREE.CanvasTexture(stickerCanvas(s.id, s.look || null, () => { if (holder.tex) holder.tex.needsUpdate = true; }));
          holder.tex = tex;
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.userData.keep = true;
          this.texCache.set(tk, tex);
        }
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, ...(chibi ? { toneMapped: false, fog: false } : {}) }));
        sp.renderOrder = 40;
        this.scene.add(sp);
        v = { sp, t: 0, chibi: chibi ? { cv: tex.image, look: chibiLook(s.look, s.cls), shown: null } : null };
        this.stickerViews.set(k, v);
      }
      v.t += dt;
      const age = Math.max(0, (now || 0) - (s.at || 0));
      if (v.chibi) {
        const C = v.chibi, pic = chibiPicture(s.id, C.look, v.t);
        if (pic && pic !== C.shown) { // a new picture about twelve times a second: only then is anything sent to the card
          const g = C.cv.getContext('2d');
          g.clearRect(0, 0, CHIBI_SIZE, CHIBI_SIZE);
          g.drawImage(pic, 0, 0);
          v.sp.material.map.needsUpdate = true;
          C.shown = pic;
        }
        v.sp.visible = !!C.shown;
      }
      const pop = age < 0.25 ? 0.4 + 0.75 * (age / 0.25) : age < 0.4 ? 1.15 - (age - 0.25) * 1 : 1; // a bounce in
      const left = STICKER_TIME - age;
      v.sp.material.opacity = Math.max(0, Math.min(1, left / 0.4));
      v.sp.scale.setScalar((v.chibi ? 2.6 : 1.7) * pop); // (23 Dec) a chibi is a whole figure: larger, and it moves by itself, so it does not bob
      v.sp.position.set(s.x, (s.h || 2) + (v.chibi ? 1.75 : 1.35 + 0.08 * Math.sin(age * 5)) + heightAt(s.x, s.z), s.z);
    }
    for (const [k, v] of this.stickerViews) {
      if (seen.has(k)) continue;
      this.scene.remove(v.sp);
      if (v.chibi) v.sp.material.map.dispose();
      v.sp.material.dispose();
      this.stickerViews.delete(k);
    }
  }

  /**
   * (1.19.5) The Eternal trail, for a hero in a full set of Eternal gear: a smooth ribbon of white-gold light streaming
   * behind them at the waist as they move, tapering and fading towards its tail, with now and then a drifting mote; at
   * rest it fades away and two small lights circle slowly about them. (It replaced 1.19.1's footprint sigils.)
   */
  /**
   * (1.21.3) The Sharpshooter's dragon guard, while it is up: a little golden dragon flying round her.
   * (1.35.2) Drawn as a dragon, not a string of beads (Ko Ko, 9 December 2026: "can you also make the rotating dragon
   * ... look better"): one tapering body that bends through the air after its head (a tube rebuilt each frame from
   * where the head has been), a row of fins down its back, a horned head with a jaw and bright eyes, and two wings
   * that beat. About half as big again, so it reads from the game's camera. Nothing lit. When it takes a blow for her
   * it darts at whoever struck (`lunge`) and bursts there.
   */
  /** (1.71.9) A dragon whose owner is gone (a Circling Wyrm's flight over): its body and the map entry go. */
  dropDragon(key) {
    const D = this.guardDragons && this.guardDragons.get(key);
    if (!D) return;
    this.scene.remove(D.g);
    for (const W of [D.baseWyrm, ...Object.values(D.looks || {})]) if (W) { W.geo.dispose(); if (W.ownMat) W.ownMat.dispose(); }
    this.guardDragons.delete(key);
  }
  /** (2.105.0) The seat on hero `key`'s dragon while they ride it, or null. */
  onDragon(key) { const D = this.guardDragons && this.guardDragons.get(key); return (D && D.on && D.seat) || null; }
  /** After the rig is posed: the hips where the saddle would be, facing as it faces. `h`: the hero's model. */
  sitDragon(key, g, h) {
    const S = this.onDragon(key); if (!S) return; g.rotation.y = Math.PI / 2 - S.a; const hip = this.hipOf(h); this.sitV = this.sitV || new THREE.Vector3(); g.updateMatrixWorld(true);
    if (hip) hip.getWorldPosition(this.sitV); else this.sitV.set(g.position.x, g.position.y + 0.95, g.position.z);
    g.position.set(S.p[0] - (this.sitV.x - g.position.x), S.p[1] + 0.1 - (this.sitV.y - g.position.y), S.p[2] - (this.sitV.z - g.position.z));
  }
  /** (28 Dec) Where hero `pid`'s dragon is drawn (its owner at x, z): { x, z, circle, size, run }, or null when it is only at the shoulder. */
  dragonAt(world, pid, x, z, dt) {
    const pr = (world.projectiles || []).find((q) => q.fx === 'dragon' && !q.dead && q.pid === pid);
    if (!pr) return null;
    this.dragonSeen = this.dragonSeen || new Map();
    let V = this.dragonSeen.get(pid);
    if (!V) { V = { x: pr.x, z: pr.z, size: 1, out: 0, run: null }; this.dragonSeen.set(pid, V); }
    const big = (pr.radius || 0) >= 4.6, near = Math.hypot(pr.x - x, pr.z - z) < 1.2, a = 1 - Math.exp(-dt * 18);
    if (V.run && (V.run.t += dt) > V.run.secs) V.run = null;
    if (Math.hypot(pr.x - V.x, pr.z - V.z) > 45) { V.x = pr.x; V.z = pr.z; } else { V.x += (pr.x - V.x) * a; V.z += (pr.z - V.z) * a; }
    V.size += ((big ? 2.7 : 1.25) - V.size) * (1 - Math.exp(-dt * 3.5)); // (it grows, and it is seen to)
    V.out += ((near && !big ? 0 : 1) - V.out) * (1 - Math.exp(-dt * 7));
    return { x: V.x, z: V.z, size: V.size, circle: V.out < 0.08 ? 0 : 1.25 + V.out * (big ? 0.15 : 0.65), run: V.run };
  }
  guardDragon(key, x, z, on, dt, opt = null) {
    this.guardDragons = this.guardDragons || new Map();
    let D = this.guardDragons.get(key);
    if (!on && !(D && D.lunge)) {
      if (D) { D.g.visible = false; D.on = false; }
      return;
    }
    const RINGS = 22, SIDES = 6;
    if (!D) {
      if (!this.dragonParts) {
        const gold = new THREE.MeshBasicMaterial({ color: 0xffc227 });
        const deep = new THREE.MeshBasicMaterial({ color: 0xe8590c });
        const wing = new THREE.BufferGeometry();
        wing.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0.08, 0.5, 0.12, -0.1, 0.16, 0, -0.36, 0, 0, 0.08, 0.16, 0, -0.36, 0, 0, -0.22]), 3));
        this.dragonParts = {
          head: new THREE.ConeGeometry(0.15, 0.46, 7).rotateX(Math.PI / 2), jaw: new THREE.ConeGeometry(0.1, 0.34, 6).rotateX(Math.PI / 2),
          horn: new THREE.ConeGeometry(0.035, 0.3, 4), eye: new THREE.SphereGeometry(0.035, 6, 5), wing, gold, deep,
          body: new THREE.MeshBasicMaterial({ vertexColors: true }),
          fin: new THREE.MeshBasicMaterial({ color: 0xff8a1e, side: THREE.DoubleSide }),
          eyeMat: new THREE.MeshBasicMaterial({ color: 0xffffff }),
          wingMat: new THREE.MeshBasicMaterial({ color: 0xffa62a, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }),
          glow: new THREE.SpriteMaterial({ map: this.glowTex(), color: 0xffcf5a, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false }),
        };
        for (const k of ['head', 'jaw', 'horn', 'eye', 'wing']) this.dragonParts[k].userData.keep = true;
      }
      const P = this.dragonParts, g = new THREE.Group();
      // the body: RINGS rings of SIDES points, gold at the neck deepening to amber at the tail
      const bodyGeo = new THREE.BufferGeometry();
      const pos = new Float32Array(RINGS * SIDES * 3), col = new Float32Array(RINGS * SIDES * 3), idx = [];
      const c0 = new THREE.Color(0xffc227), c1 = new THREE.Color(0xf2600c), c = new THREE.Color();
      for (let i = 0; i < RINGS; i++) for (let k = 0; k < SIDES; k++) {
        c.copy(c0).lerp(c1, i / (RINGS - 1)).multiplyScalar(k === 0 ? 0.62 : k === 1 || k === SIDES - 1 ? 0.8 : k === (SIDES >> 1) ? 1.25 : 1); // (a darker back, a paler belly)
        col.set([Math.min(1, c.r), Math.min(1, c.g), Math.min(1, c.b)], (i * SIDES + k) * 3);
        if (i < RINGS - 1) { const a = i * SIDES + k, b = i * SIDES + ((k + 1) % SIDES), d = a + SIDES, e = b + SIDES; idx.push(a, d, b, b, d, e); }
      }
      bodyGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      bodyGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      bodyGeo.setIndex(idx);
      const body = new THREE.Mesh(bodyGeo, P.body);
      body.frustumCulled = false;
      g.add(body);
      // the fins down its back: a small triangle between every other pair of rings
      const finGeo = new THREE.BufferGeometry();
      finGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((RINGS - 1) * 9), 3));
      const fins = new THREE.Mesh(finGeo, P.fin);
      fins.frustumCulled = false;
      g.add(fins);
      const head = new THREE.Group();
      head.add(new THREE.Mesh(P.head, P.gold));
      const jaw = new THREE.Mesh(P.jaw, P.deep);
      jaw.position.set(0, -0.07, 0.03);
      head.add(jaw);
      for (const sx of [-1, 1]) {
        const h = new THREE.Mesh(P.horn, P.deep); h.position.set(sx * 0.075, 0.12, -0.2); h.rotation.x = -1.05; h.rotation.z = -sx * 0.25; head.add(h);
        const e = new THREE.Mesh(P.eye, P.eyeMat); e.position.set(sx * 0.085, 0.06, 0.02); head.add(e);
      }
      const wings = [];
      for (const sx of [-1, 1]) { const w = new THREE.Mesh(P.wing, P.wingMat); w.scale.x = sx; w.position.set(sx * 0.08, 0.04, -0.42); head.add(w); wings.push(w); }
      g.add(head);
      if (P.glow.map) { const sp = new THREE.Sprite(P.glow); sp.scale.setScalar(1.7); head.add(sp); }
      this.scene.add(g);
      D = { g, body, fins, head, jaw, wings, t: Math.random() * 6, trail: [], on: false, lunge: null };
      this.guardDragons.set(key, D);
      // (1.36.2) a real model (assets/models/p_guard_dragon.glb, made with Tripo: Ko Ko, 9 December 2026: "needs a real
      // model rather than being made of simple shapes"). The shapes above are what flies until it has loaded (and
      // where it cannot load); then they are hidden and the model flies the same path.
      // (1.59) Ko Ko, 9 December 2026: "the dragon floating around the sharpshooter still doesn't have a proper model",
      // and of the catch-and-raise plan: "i am worried if the pokemon like system can be implemented properly without
      // good animations". No found animation is needed for a serpent: this model is the dragon laid out straight
      // (assets/models/p_wyrm_straight.glb, Tripo), and every frame its body is bent along the path its head has
      // flown (wyrmBend), with a swimming wave down its length. The statue above is what flies until this has loaded.
      loadProp('dragonStar').then((P) => {
        if (!P || !this.guardDragons || this.guardDragons.get(key) !== D) return;
        const W = wyrmBody(P, STAR_BODY.len, STAR_BODY);
        if (!W) return;
        D.baseWyrm = W;
        if (!D.wyrm) D.wyrm = W; else W.mesh.visible = false;
        g.add(W.mesh);
        if (D.model) D.model.visible = false;
        for (const o of [body, fins, head]) o.visible = false;
      });
      loadProp('guardDragon').then((P) => {
        if (!P || !this.guardDragons || this.guardDragons.get(key) !== D) return;
        const m = new THREE.Mesh(P.geometry, P.material);
        const s = 1.55 / Math.max(0.01, P.size.y); // about a metre and a half from claw to horn
        m.scale.setScalar(s);
        m.userData.half = (P.size.y * s) / 2;
        m.frustumCulled = false;
        D.model = m;
        m.visible = !D.wyrm;
        g.add(m);
        for (const o of [body, fins, head]) o.visible = false;
      });
    }
    if (!D.on) { D.on = true; D.g.visible = true; if (!D.lunge) D.trail.length = 0; }
    if (opt) { D.look = opt.look; D.wild = opt.wild; D.catchK = opt.k || 0; D.circle = opt.circle || 0; D.big = opt.size || 1; D.run = opt.run || null; D.perch = !!opt.perch; } // (1.71.9) circle: the ring it flies round a foe (a Circling Wyrm) // (1.62) a wild wyrm: the look it has, and whether it is spent (2); (1.65) or caught (3: its last flight, k from 0 to 1)
    { // (1.65) Ko Ko: "Wild dragons should be much bigger (boss size)". Everything in its group is placed in the world's
      // own coordinates, so the whole group is scaled about the spot it circles: body, wings, ring and height together.
      const S = D.wild === 3 ? WYRM.size * (1 - D.catchK) * (1 - D.catchK) + 0.05 : D.wild ? WYRM.size : D.big || 1;
      if (D.sizeNow !== S) { D.sizeNow = S; D.g.scale.setScalar(S); }
      if (D.wild) { if (S !== 1) D.g.position.set(x * (1 - S), 0, z * (1 - S)); else D.g.position.set(0, 0, 0); D.home = null; }
      else {
        // (28 Dec) hers moves, and grows: its group stands where it is, and the path its body lies along is measured from there. Moved or grown, the path is measured afresh, so the body stays where it was in the world.
        const H = D.home || [0, 0, 1];
        for (const q of D.trail) { q[0] = (q[0] * H[2] + H[0] - x) / S; q[1] = (q[1] * H[2]) / S; q[2] = (q[2] * H[2] + H[1] - z) / S; }
        D.home = [x, z, S]; D.g.position.set(x, 0, z);
      }
    }
    D.t += dt;
    const base = 0; // (2.45.0) above the land: its shader lifts it
    let hx, hy, hz;
    const Hm = D.home, ox = Hm ? Hm[0] : 0, oz = Hm ? Hm[1] : 0, os = Hm ? Hm[2] : 1, land = (X, Y, Z) => [X * os + ox, Y * os, Z * os + oz]; // from its own measure to the world's
    if (Hm) { x = 0; z = 0; }
    if (D.lunge) {
      // it has taken a blow for her: straight at whoever struck, faster as it goes, and gone in a burst of gold
      const L = D.lunge;
      if (Hm) { D.run = null; } const f0 = Hm ? (L.from[0] - ox) / os : L.from[0], f1 = Hm ? L.from[1] / os : L.from[1], f2 = Hm ? (L.from[2] - oz) / os : L.from[2], t0 = Hm ? (L.to[0] - ox) / os : L.to[0], t1 = Hm ? L.to[1] / os : L.to[1], t2 = Hm ? (L.to[2] - oz) / os : L.to[2];
      L.t += dt;
      const k = Math.min(1, L.t / L.dur), e = k * k;
      hx = f0 + (t0 - f0) * e; hy = f1 + (t1 - f1) * e + Math.sin(k * Math.PI) * 0.5; hz = f2 + (t2 - f2) * e;
      if (k >= 1) {
        this.burst(L.to[0], L.to[1], L.to[2], { count: 26, color: 0xffd25a, speed: 7, up: 3, life: 0.5 });
        this.flash(this.ringGeo(), { x: L.to[0], z: L.to[2], y: 0.3, color: 0xffcf5a, from: 0.3, to: 2.2, dur: 0.35, opacity: 0.9 });
        D.lunge = null; D.g.visible = false; D.on = false; D.trail.length = 0;
        return;
      }
    } else if (D.run) {
      // (28 Dec) sent down a line: straight and low, its head where the fire is
      hx = 0; hz = 0; hy = 1.05 + 0.1 * Math.sin(D.t * 9);
      if (D.run.ride != null) {
        // (2.105.0) somebody is on its back. Ko Ko: "the z skill does not really ride a dragon for the sharpshooter, it just shows her flying awkwardly in the air": its body lay along where its head had been, and she stood wherever the
        // rules had her. The place she sits is over the rules' own spot now, always: the neck goes on from there the way it is turning, and the tail lies along the ways it has lately faced
        const want = D.run.ride; if (D.yaw == null) { D.yaw = want; D.up = 0; D.was = []; } let dq = want - D.yaw; while (dq > Math.PI) dq -= TAU_; while (dq < -Math.PI) dq += TAU_; D.yaw += dq * (1 - Math.exp(-dt * 7)); D.up += ((D.run.down ? 0 : 1) - D.up) * (1 - Math.exp(-dt * (D.run.down ? 9 : 6)));
        D.was.unshift([D.t, D.yaw]); while (D.was.length > 90) D.was.pop();
        const L = D.wyrm ? D.wyrm.len : 2.55, fore = L * STAR_BODY.seat, y = (0.75 + 1.55 * D.up) / os, T = [], n = 6; let X = 0, Zz = 0; const front = []; for (let i = 0; i < n; i++) { const b = D.yaw + dq * 0.55 * ((i + 1) / n); X += (Math.cos(b) * fore) / n; Zz += (Math.sin(b) * fore) / n; front.push([X, y, Zz]); }
        for (let i = n - 1; i >= 0; i--) T.push(front[i]); T.push([0, y, 0]); X = Zz = 0; let k = 0; for (let i = 1; i <= 14; i++) { const d = (L - fore + 0.3) / 14, ago = D.t - i * d * 0.16; while (k < D.was.length - 1 && D.was[k][0] > ago) k++; const b = D.was[k][1]; X -= Math.cos(b) * d; Zz -= Math.sin(b) * d; T.push([X, y, Zz]); }
        D.trail = T; [hx, hy, hz] = T[0];
      } else D.yaw = null;
    } else {
      // its head: round her, rising and falling, a little faster at times
      // (1.62) a winged one flies a wider ring, above her head: its wings are not to pass through her
      // a wild one wheels fast and low over its own ground; spent, it sinks and barely turns
      const wide = !!(D.wyrm && D.wyrm.wings), wild = D.wild || 0;
      const a = D.t * (D.circle ? 2.4 : wild === 3 ? 6.5 : wild === 2 ? 0.45 : wild ? 1.5 : wide ? 1.25 : 1.7), r = (D.circle || (wild === 3 ? 1.3 : wild === 2 ? 0.8 : wild ? 1.15 : wide ? 2.0 : 1.25)) * (D.perch ? 0.5 : 1) + (D.perch ? 0.05 : 0.18) * Math.sin(D.t * 1.3); // (2.86.0) `perch`: in a town, close round her head and high. Ko Ko: "the sharpshooter dragon model often clips into buildings in towns"
      hx = x + Math.cos(a) * r; hz = z + Math.sin(a) * r; hy = base + (wild === 3 ? 1.2 + 26 * D.catchK * D.catchK : wild === 2 ? 0.6 : wild ? 1.5 : wide ? 2.5 : 1.45) + (wild === 2 ? 0.08 : 0.3) * Math.sin(D.t * 2.6);
      // (1.62) hers, winged: its ring lies behind her (away from the camera, which looks from the south and above), so
      // it turns over her shoulders and never across her: from in front, a body that wide hid her once a lap (seen)
      if (D.perch) hy += wide ? 0.7 : 1.2; // (2.86.0)
      else if (wide && !wild && !D.circle) hz = z - 1.25 + Math.sin(a) * 1.1;
    }
    D.at = land(hx, hy, hz);
    if (D.wyrm) {
      // where its head has been, by distance (the same dragon at 30 frames a second and at 144), a little longer than its body
      const T = D.trail, Wy = D.wyrm;
      if (D.run && D.run.ride != null) { /* (its path is laid already) */ } else if (!T.length || Math.hypot(T[0][0] - hx, T[0][1] - hy, T[0][2] - hz) > 0.03) T.unshift([hx, hy, hz]); else T[0] = [hx, hy, hz];
      if (!(D.run && D.run.ride != null)) { let d = 0, n = 1; for (; n < T.length && d < Wy.len + 0.5; n++) d += Math.hypot(T[n][0] - T[n - 1][0], T[n][1] - T[n - 1][1], T[n][2] - T[n - 1][2]); T.length = n; }
      // (1.61) the look she wears; (1.62) six of them have bodies of their own (winged), the rest tint the base one
      const look = key === 'me' ? this.wyrmTint : D.look || null;
      if (D.lookId !== look && D.baseWyrm) {
        D.lookId = look;
        const show = (W) => { for (const o of [D.baseWyrm, ...Object.values(D.looks || {})]) if (o) o.mesh.visible = o === W; D.wyrm = W; };
        if (look && WING_LOOKS[look]) {
          D.looks = D.looks || {};
          if (D.looks[look]) show(D.looks[look]);
          else loadProp('wyrm_' + look).then((P) => {
            if (!P || !this.guardDragons || this.guardDragons.get(key) !== D) return;
            const W = D.looks[look] || wyrmBody(P, WING_LOOKS[look].len || 2.1, WING_LOOKS[look]);
            if (!W) return;
            if (!D.looks[look]) { D.looks[look] = W; W.mesh.visible = false; D.g.add(W.mesh); }
            if (D.lookId === look) show(W);
          });
        } else {
          const B = D.baseWyrm, W0 = WYRM_BY_ID[look];
          if (!B.ownMat) { B.ownMat = B.mesh.material.clone(); B.mesh.material = B.ownMat; }
          B.ownMat.color.set(W0 && W0.tint ? W0.tint : 0xffffff);
          show(B);
        }
      }
      wyrmBend(D.wyrm, T, D.t, D.run && D.run.ride != null ? 2 : !!D.lunge || !!D.run);
      { const S = D.wyrm.at; D.seat = D.run && D.run.ride != null && D.wyrm.look ? { p: land(S[0], S[1], S[2]), a: Math.atan2(S[5], S[3]), pitch: Math.asin(Math.max(-1, Math.min(1, S[4]))), roll: D.wyrm.lean } : null; } // (2.105.0)
      if ((D.mote = (D.mote || 0) - dt) <= 0) { D.mote = D.lunge ? 0.03 : 0.12; this.vfx.emit({ x: D.at[0], y: D.at[1], z: D.at[2], n: 1, frame: 8, color: 0xffffff, color2: 0xffcf5a, size: 0.14, life: 0.5, speed: 0.1 }); }
      return;
    }
    if (D.model) {
      // the model: it rides the same path, turned the way it flies, rising and dipping, leaning into its turn
      const px = D.mx ?? hx, pz = D.mz ?? hz;
      if (Math.hypot(hx - px, hz - pz) > 1e-4) D.ma = Math.atan2(hz - pz, hx - px);
      D.mx = hx; D.mz = hz;
      D.model.position.set(hx, hy - D.model.userData.half, hz);
      D.model.rotation.set(Math.sin(D.t * 2.1) * 0.12, -(D.ma || 0), D.lunge ? -0.5 : 0.1 + Math.sin(D.t * 2.6) * 0.1);
      if ((D.mote = (D.mote || 0) - dt) <= 0) { D.mote = D.lunge ? 0.03 : 0.1; this.vfx.emit({ x: D.at[0], y: D.at[1], z: D.at[2], n: 1, frame: 8, color: 0xffffff, color2: 0xffcf5a, size: 0.16, life: 0.6, speed: 0.1 }); }
      return;
    }
    // where its head has been, by distance and not by frame (so it is the same dragon at 30 frames a second and at 144)
    const T = D.trail;
    if (!T.length || Math.hypot(T[0][0] - hx, T[0][1] - hy, T[0][2] - hz) > 0.03) T.unshift([hx, hy, hz]);
    else T[0] = [hx, hy, hz];
    const LEN = 1.9;
    { let d = 0, n = 1; for (; n < T.length && d < LEN + 0.4; n++) d += Math.hypot(T[n][0] - T[n - 1][0], T[n][1] - T[n - 1][1], T[n][2] - T[n - 1][2]); T.length = n; }
    /** The point `dist` metres back along the trail from the head (past its end: the end). */
    const at = (dist) => {
      let d = Math.max(0, dist);
      for (let n = 1; n < T.length; n++) {
        const a = T[n - 1], b = T[n], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
        if (d <= l) { const k = l > 1e-6 ? d / l : 0; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
        d -= l;
      }
      return T[T.length - 1];
    };
    D.head.position.set(hx, hy, hz);
    const nx = at(0.12);
    if (T.length > 1) D.head.lookAt(hx + (hx - nx[0]), hy + (hy - nx[1]), hz + (hz - nx[2]));
    // the body: a ring at every few steps of where the head has been (about 1.9 m of dragon), thickest behind the neck
    const pos = D.body.geometry.attributes.position.array, fin = D.fins.geometry.attributes.position.array;
    const step = LEN / (RINGS - 1), tops = [];
    let px = 0, py = 1, pz = 0;
    for (let i = 0; i < RINGS; i++) {
      const p0 = at(0.1 + i * step), pa = at(0.1 + (i - 1) * step), pb = at(0.1 + (i + 1) * step);
      let tx = pa[0] - pb[0], ty = pa[1] - pb[1], tz = pa[2] - pb[2];
      const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
      // a frame across the body: "side" level with the ground, "up" square to both
      let sx = tz, sy = 0, sz = -tx; const sl = Math.hypot(sx, sz) || 1; sx /= sl; sz /= sl;
      const ux = sy * tz - sz * ty, uy = sz * tx - sx * tz, uz = sx * ty - sy * tx;
      const u = i / (RINGS - 1);
      const rad = (0.065 + 0.085 * Math.sin(Math.min(1, u * 4.5) * Math.PI * 0.5)) * (1 - u * u) + 0.008; // neck, shoulders, a long taper
      for (let k = 0; k < SIDES; k++) {
        const a = (k / SIDES) * Math.PI * 2 + Math.PI / 2, ca = Math.cos(a) * rad, sa = Math.sin(a) * rad * 0.82; // (a little flat: a belly, not a pipe)
        pos.set([p0[0] + sx * ca + ux * sa, p0[1] + sy * ca + uy * sa, p0[2] + sz * ca + uz * sa], (i * SIDES + k) * 3);
      }
      const top = [p0[0] + ux * rad * 0.8, p0[1] + uy * rad * 0.8, p0[2] + uz * rad * 0.8];
      if (i > 0) {
        const o = (i - 1) * 9, h = i % 2 ? rad * 1.5 : 0; // every other one stands; the rest lie flat (no triangle to see)
        fin.set([px, py, pz, top[0], top[1], top[2], (px + top[0]) / 2 + ux * h, (py + top[1]) / 2 + uy * h, (pz + top[2]) / 2 + uz * h], o);
      }
      [px, py, pz] = top; tops.push(top);
    }
    D.body.geometry.attributes.position.needsUpdate = true;
    D.fins.geometry.attributes.position.needsUpdate = true;
    if ((D.mote = (D.mote || 0) - dt) <= 0) { D.mote = D.lunge ? 0.03 : 0.12; this.vfx.emit({ x: D.at[0], y: D.at[1], z: D.at[2], n: 1, frame: 8, color: 0xffffff, color2: 0xffcf5a, size: 0.16, life: 0.6, speed: 0.1 }); } // a glint of gold behind it
    const flap = Math.sin(D.t * (D.lunge ? 26 : 11)) * 0.75;
    D.wings[0].rotation.z = 0.25 + flap;
    D.wings[1].rotation.z = -0.25 - flap;
    D.jaw.rotation.x = D.lunge ? 0.5 : 0.08 + 0.06 * Math.sin(D.t * 3); // its mouth, open as it strikes
  }

  /**
   * (1.33) The Eternal's aura: a ring of white-gold light on the ground under the hero, breathing slowly, and lights
   * rising through it. With the trail and the flourish on every skill this is the whole of the Eternal look: Ko Ko,
   * 8 December 2026, "we can remove the special model (too many variations to make, not worth it) for eternal gear,
   * and instead just have a special aura, trail and attack particles".
   */
  eternalAura(key, x, z, on, dt) {
    this.auraAt = this.auraAt || new Map();
    let A = this.auraAt.get(key);
    if (!on) {
      if (A) { this.scene.remove(A.g); A.ring.geometry.dispose(); A.ring.material.dispose(); A.disc.geometry.dispose(); A.disc.material.dispose(); this.auraAt.delete(key); }
      return;
    }
    if (!A) {
      const mk = (geo, color, opacity) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.renderOrder = 7; return m; };
      A = { g: new THREE.Group(), ring: mk(new THREE.RingGeometry(0.78, 0.92, 48), 0xffe2a0, 0.55), disc: mk(new THREE.CircleGeometry(0.8, 40), 0xffc860, 0.1), t: Math.random() * 6, mote: 0 };
      A.g.add(A.disc, A.ring);
      this.scene.add(A.g);
      this.auraAt.set(key, A);
    }
    A.t += dt;
    const breath = 0.5 + 0.5 * Math.sin(A.t * 2.2);
    A.g.position.set(x, 0.07, z); // (1.103.1) above the land only: the ground's shader lifts it (the land's height was added twice)
    A.ring.scale.setScalar(1 + breath * 0.08);
    A.ring.material.opacity = 0.5 + breath * 0.3;
    A.disc.material.opacity = 0.07 + breath * 0.07;
    if (this.vfx && (A.mote -= dt) <= 0) {
      A.mote = 0.11;
      const a = Math.random() * Math.PI * 2, r = 0.35 + Math.random() * 0.5;
      this.vfx.emit({ x: x + Math.cos(a) * r, y: 0.15, z: z + Math.sin(a) * r, n: 1, frame: 8, color: 0xfff6d8, color2: 0xffcf6a, size: 0.13, life: 1.1, up: 1.5, speed: 0.05 });
    }
  }

  eternalTrail(key, x, z, on, dt, look = null) {
    // (1.21) look: a rank's trail instead ({ head, tail: [r, g, b], width, life, mote: [colour, colour2], every, rest: lights
    // circling at rest, prism: its colour turns through the rainbow}); none: the Eternal's white-gold
    const L = look || TRAIL_ETERNAL;
    this.trailAt = this.trailAt || new Map();
    let T = this.trailAt.get(key);
    if (!on) {
      if (T) { this.scene.remove(T.mesh); T.mesh.geometry.dispose(); this.trailAt.delete(key); }
      return;
    }
    const N = 28;
    if (!T) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 2 * 3), 3));
      geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 2 * 4), 4));
      const idx = [];
      for (let i = 0; i < N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      geo.setIndex(idx);
      this.trailMat = this.trailMat || new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(geo, this.trailMat);
      mesh.frustumCulled = false;
      mesh.renderOrder = 8;
      this.scene.add(mesh);
      T = { mesh, pts: [], t: 0, mote: 0 };
      this.trailAt.set(key, T);
    }
    T.t += dt;
    const base = 0; // (2.45.0) above the land: its shader lifts it
    const last = T.pts[0];
    const d = last ? Math.hypot(x - last.x, z - last.z) : 99;
    if (d > 6) T.pts.length = 0; // (a blink or a warp: no streak across the map)
    if (!last || d > 0.12) T.pts.unshift({ x, z, y: base, age: 0 });
    else { last.x = x; last.z = z; last.y = base; }
    for (const p of T.pts) p.age += dt;
    while (T.pts.length > N || (T.pts.length && T.pts[T.pts.length - 1].age > L.life)) T.pts.pop();
    let H = L.head, Tl = L.tail;
    if (L.prism) {
      // the Unrivaled: its light turns slowly through every colour, white at its heart
      const c = new THREE.Color().setHSL((T.t * 0.12) % 1, 0.9, 0.72);
      H = [1, 1, 1]; Tl = [c.r, c.g, c.b];
    }
    const pos = T.mesh.geometry.attributes.position.array, col = T.mesh.geometry.attributes.color.array;
    const n = T.pts.length;
    for (let i = 0; i < N; i++) {
      const p = T.pts[Math.min(i, Math.max(0, n - 1))] || { x, z, y: base, age: 1 };
      const k = n > 1 ? Math.min(i, n - 1) / (n - 1) : 1; // 0 at the hero, 1 at the tail
      const life = Math.max(0, 1 - p.age / L.life);
      const wave = Math.sin(T.t * 5 - i * 0.5) * 0.06 * k;
      // the ribbon lies across the path (seen from above, as the camera mostly is), tilted up a little to its sides
      const q = T.pts[Math.min(i + 1, n - 1)] || p, r = T.pts[Math.max(0, i - 1)] || p;
      let dx = r.x - q.x, dz = r.z - q.z;
      const dl = Math.hypot(dx, dz) || 1;
      dx /= dl; dz /= dl;
      const sx = -dz, sz = dx;
      const mid = p.y + 0.75 + wave, half = L.width * (1 - k) * life + 0.01;
      pos.set([p.x - sx * half, mid - half * 0.35, p.z - sz * half, p.x + sx * half, mid + half * 0.35, p.z + sz * half], i * 6);
      const a = (1 - k) * life * (i < n ? 1 : 0) * 0.85;
      const cr = H[0] + (Tl[0] - H[0]) * k, cg = H[1] + (Tl[1] - H[1]) * k, cb = H[2] + (Tl[2] - H[2]) * k;
      col.set([cr, cg, cb, a, Math.min(1, cr + 0.1), Math.min(1, cg + 0.08), Math.min(1, cb + 0.1), a], i * 8);
    }
    T.mesh.geometry.attributes.position.needsUpdate = true;
    T.mesh.geometry.attributes.color.needsUpdate = true;
    if (!this.vfx) return;
    T.mote -= dt;
    const m1 = L.prism ? new THREE.Color().setHSL((T.t * 0.12 + 0.5) % 1, 0.9, 0.7).getHex() : L.mote[0];
    if (d > 0.01 && T.mote <= 0) {
      T.mote = L.every;
      this.vfx.emit({ x, y: base + 0.9 + (Math.random() - 0.5) * 0.4, z, n: 1, frame: 8, color: 0xffffff, color2: m1, size: 0.16, life: 0.9, up: 0.5, speed: 0.2 });
    } else if (d <= 0.01 && T.mote <= 0) {
      // at rest: small lights circling slowly about them (two; a Supreme's three; the Unrivaled's four)
      T.mote = 0.07;
      for (let j = 0; j < L.rest; j++) {
        const off = (j / L.rest) * Math.PI * 2, a = T.t * 1.4 + off;
        this.vfx.emit({ x: x + Math.cos(a) * 0.55, y: base + 0.8 + Math.sin(T.t * 2 + off) * 0.25, z: z + Math.sin(a) * 0.55, n: 1, frame: 8, color: L.mote[1], color2: m1, size: 0.14, life: 0.45, speed: 0 });
      }
    }
  }

  /**
   * (1.19.3) Crying, cartoon-style: from each eye a waterfall of tears arcs out and down to the floor, splashing where it
   * lands. fx: { tears: [left eye, right eye] (world), right, fwd, s, ground } from the rig's posed emote.
   */
  tears(fx, dt, lift = 0) {
    if (fx && fx.steam && this.vfx) { // (1.71.10) Angry: steam puffing from the head, a burst with each stamp and shake
      this.steamAcc = (this.steamAcc || 0) + dt * (fx.puff ? 40 : 9);
      for (; this.steamAcc >= 1; this.steamAcc--) fx.steam.forEach((e, k) => {
        const side = k ? 1 : -1, s = fx.s || 1;
        this.vfx.emit({ x: e.x + fx.right.x * side * 0.04 * s, y: e.y + lift, z: e.z + fx.right.z * side * 0.04 * s, n: 1, always: true, smoke: true, color: 0xf4f4f4, color2: 0xb8b8c0, alpha: 0.75, size: 0.16 * s, size1: 0.42 * s, life: 0.7, vx: fx.right.x * side * 0.9 * s, vz: fx.right.z * side * 0.9 * s, vy: 1.6 * s, grav: -0.6, spread: 0.08 });
      });
      return;
    }
    if (!fx || !fx.tears || !this.vfx) return;
    // (1.71.10) Ko Ko: "tears start correctly in the eyes, but then suddenly changes to come from the legs". The body is
    // drawn lifted onto the hills (terrain.js anchorLift) but its bones are not, and the tears came from the bones: on a
    // slope they fell from below the face. They are lifted by the same height as the body now.
    if (lift) fx = { ...fx, tears: fx.tears.map((e) => ({ x: e.x, y: e.y + lift, z: e.z })), ground: (fx.ground || 0) + lift };
    this.tearAcc = (this.tearAcc || 0) + dt * 90;
    const n = Math.floor(this.tearAcc);
    if (n < 1) return;
    this.tearAcc -= n;
    for (let i = 0; i < Math.min(10, n); i++) {
      fx.tears.forEach((e, k) => {
        const side = k ? 1 : -1, sp = 1.5 * fx.s;
        const vx = fx.right.x * side * sp + fx.fwd.x * 0.5 * fx.s, vz = fx.right.z * side * sp + fx.fwd.z * 0.5 * fx.s;
        this.vfx.emit({ x: e.x, y: e.y, z: e.z, n: 1, always: true, smoke: true, color: 0x6ec4ff, color2: 0x2f86e8, size: 0.2 * fx.s, size1: 0.17 * fx.s, life: 0.62, vx, vz, vy: 1.1 * fx.s, grav: 9, spread: 0.02, alpha: 0.95, fadePow: 4, stretch: 2.5 });
        if (i % 2 === 0) this.vfx.emit({ x: e.x, y: e.y, z: e.z, n: 1, always: true, frame: 8, color: 0xffffff, color2: 0xbfe8ff, size: 0.12 * fx.s, size1: 0.08 * fx.s, life: 0.55, vx, vz, vy: 1.1 * fx.s, grav: 9, spread: 0.02 });
        if (Math.random() < 0.25) {
          // where it lands: about an arm's length out to the side
          const t = 0.55, gx = e.x + vx * t, gz = e.z + vz * t;
          this.vfx.emit({ x: gx, y: (fx.ground || 0) + 0.06, z: gz, n: 3, always: true, smoke: true, color: 0x9ad8ff, color2: 0x3f95ee, size: 0.14 * fx.s, life: 0.4, up: 1.8, speed: 1.1, grav: 7, fadePow: 3 });
        }
      });
    }
  }

  /** (1.18) A small bubble over your own companion: a heart, a cheer, "look!", a potion, a gift. */
  petReact(kind, key = 'me') {
    const v = this.petViews && this.petViews.get(key);
    if (!v) return;
    const now = this.petClock || 0;
    if (v.react && v.react.kind === kind && now - v.react.at < 1.2) return; // (no stutter of the same one)
    const glyph = { heart: '❤', love: '❤', cheer: '✦', spot: '!', potion: '✚', gift: '★', worry: '?' }[kind] || '❤';
    const col = { heart: '#ff6a8a', love: '#ff6a8a', cheer: '#ffd860', spot: '#ffe08a', potion: '#7aff9a', gift: '#ffd860', worry: '#9fd0ff' }[kind] || '#fff';
    this.texCache = this.texCache || new Map();
    const tk = 'petreact:' + kind;
    let tex = this.texCache.get(tk);
    if (!tex) {
      const c = document.createElement('canvas'); c.width = c.height = 96;
      const g = c.getContext('2d');
      g.fillStyle = 'rgba(20,16,30,0.82)'; g.beginPath(); g.arc(48, 44, 34, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.moveTo(38, 74); g.lineTo(48, 92); g.lineTo(58, 74); g.fill();
      g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); g.arc(48, 44, 34, 0, Math.PI * 2); g.stroke();
      g.fillStyle = col; g.font = 'bold 44px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(glyph, 48, 46);
      tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.userData.keep = true;
      this.texCache.set(tk, tex);
    }
    if (v.react && v.react.sp) { this.scene.remove(v.react.sp); v.react.sp.material.dispose(); }
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false }));
    sp.renderOrder = 41;
    sp.scale.set(0.7, 0.7, 1);
    this.scene.add(sp);
    v.react = { sp, at: now, kind, t: 0 };
  }

  /** (1.84) Ko Ko: "the wishkin also doesn't have good ai, and is always stuck with the player". Out of a fight it has a
   *  mind of its own (only the picture: nothing here touches the game). Walking, it keeps near you but sways from side
   *  to side, and now and then scouts ahead of you and comes back. Standing still, after a moment it wanders off to
   *  nose about within a few metres (round anything it may not float over), stops to look round, and comes back to you.
   *  Returns where it wants to be now. */
  petWander(s, tx, tz, dt) {
    this.petMind = this.petMind || new Map();
    this.petLook = this.petLook || new Map();
    let M = this.petMind.get(s.key);
    const now = this.petClock || 0;
    if (!M) { M = { still: 0, at: null, next: now + 1.5, scout: now + 9 + Math.random() * 6, scoutTill: 0, look: null }; this.petMind.set(s.key, M); }
    const f = s.facing;
    if (s.moving) {
      M.still = 0; M.at = null; this.petLook.delete(s.key);
      if (now > M.scout && !M.scoutTill) { M.scoutTill = now + 1.6; M.scout = now + 10 + Math.random() * 8; }
      if (M.scoutTill && now < M.scoutTill) { const ahead = 5.5, side = 1.4 * Math.sin(now * 2.2); /* (1.100) further: it kept too close */ return [s.x + Math.sin(f) * ahead + Math.cos(f) * side, s.z + Math.cos(f) * ahead - Math.sin(f) * side, 5]; }
      M.scoutTill = 0;
      const sway = 1.3 * Math.sin(now * 0.9 + (s.key === 'me' ? 0 : 1.3)); // (1.100) it was 0.55
      return [tx + Math.cos(f) * sway, tz - Math.sin(f) * sway];
    }
    M.still += dt;
    if (M.still < 1.5) return [tx, tz];
    if (!M.at || now > M.next) {
      // somewhere near you to nose about (or, one time in three, back at your side)
      if (M.at && Math.random() < 0.34) { M.at = null; M.next = now + 2 + Math.random() * 2; this.petLook.delete(s.key); return [tx, tz]; }
      const a = Math.random() * Math.PI * 2, r = 3 + Math.random() * 5; // (1.100) it was 1.6 to 4 m
      let x = s.x + Math.cos(a) * r, z = s.z + Math.sin(a) * r;
      if (this.petAvoid) for (const o of this.petAvoid) { const dx = x - o.x, dz = z - o.z, dd = Math.hypot(dx, dz), need = (o.r || 0.5) + 1.6; if (dd < need) { const ux = dd > 0.01 ? dx / dd : 1, uz = dd > 0.01 ? dz / dd : 0; x = o.x + ux * need; z = o.z + uz * need; } }
      M.at = { x, z };
      M.next = now + 2.5 + Math.random() * 3;
      M.look = null;
    }
    if (!M.at) return [tx, tz];
    // there: it looks this way and that
    const v = this.petViews && this.petViews.get(s.key);
    if (v && Math.hypot(v.pet.group.position.x - M.at.x, v.pet.group.position.z - M.at.z) < 0.4) {
      if (M.look == null || Math.random() < dt * 0.8) M.look = Math.random() * Math.PI * 2;
      this.petLook.set(s.key, M.look);
    } else this.petLook.delete(s.key);
    return [M.at.x, M.at.z, 1.6]; // (an amble, not a dash)
  }

  /** (1.84) The Wishkin's stance, plain to see: a round badge with the stance's icon over it, a ring of its colour on
   *  the ground under it and a soft glow round it (Attack red, Heal green, Guard blue). Nothing while it rests. */
  petStance(v, st, p, top, fly, walk) {
    const S = st && KIN_STANCES[st];
    if (!S) { if (v.st) this.petStanceDrop(v); return; }
    if (!v.st || v.st.id !== st) {
      this.petStanceDrop(v);
      const badge = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.stanceTex(st), transparent: true, depthTest: false, depthWrite: false }));
      badge.renderOrder = 40;
      const ring = new THREE.Mesh(this.ringGeo(), new THREE.MeshBasicMaterial({ color: S.color, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide }));
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex(), color: S.color, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending }));
      glow.position.y = walk ? 0.4 : 0;
      this.scene.add(badge); this.scene.add(ring); v.pet.group.add(glow);
      v.st = { id: st, badge, ring, glow, at: this.petClock || 0 };
    }
    const T = v.st, t = (this.petClock || 0) + v.phase, born = Math.min(1, ((this.petClock || 0) - T.at) / 0.25);
    if (T.badge.parent !== this.scene) this.scene.add(T.badge);
    if (T.ring.parent !== this.scene) this.scene.add(T.ring);
    T.badge.position.set(p.x, top + (v.label ? 0.62 : 0.38) + 0.05 * Math.sin(t * 2.4), p.z);
    T.badge.scale.setScalar(0.62 * (0.6 + 0.4 * born));
    T.ring.position.set(p.x, p.y - fly + 0.06, p.z);
    T.ring.scale.setScalar(0.62 + 0.05 * Math.sin(t * 3));
    T.ring.material.opacity = 0.5 + 0.15 * Math.sin(t * 3);
    T.glow.scale.setScalar(1.25 + 0.12 * Math.sin(t * 2));
    T.glow.material.opacity = 0.32 + 0.1 * Math.sin(t * 2);
  }
  petStanceDrop(v) {
    if (!v || !v.st) return;
    this.scene.remove(v.st.badge); v.st.badge.material.dispose();
    this.scene.remove(v.st.ring); v.st.ring.material.dispose();
    if (v.st.glow.parent) v.st.glow.parent.remove(v.st.glow);
    v.st.glow.material.dispose();
    v.st = null;
  }
  /** (1.84) A stance's badge: its icon (the same path as on the chip) in its colour, on a dark disc ringed in it. */
  stanceTex(st) {
    this.texCache = this.texCache || new Map();
    const tk = 'kinst:' + st;
    let tex = this.texCache.get(tk);
    if (tex) return tex;
    const S = KIN_STANCES[st];
    const c = document.createElement('canvas'); c.width = c.height = 96;
    const g = c.getContext('2d');
    g.fillStyle = 'rgba(14, 12, 22, 0.88)'; g.beginPath(); g.arc(48, 48, 40, 0, Math.PI * 2); g.fill();
    g.strokeStyle = S.css; g.lineWidth = 5; g.beginPath(); g.arc(48, 48, 40, 0, Math.PI * 2); g.stroke();
    g.save(); g.translate(48 - 26, 48 - 26); g.scale(52 / 24, 52 / 24);
    g.fillStyle = S.css;
    try { g.fill(new Path2D(S.path)); } catch { g.font = 'bold 20px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(S.icon, 12, 13); }
    g.restore();
    tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.userData.keep = true;
    this.texCache.set(tk, tex);
    return tex;
  }

  /** (1.85) Tooling (tools/measure-buildings.py): a building's size and wall footprint, for sim/housefoot.js. */
  measureBuilding(id) { return measureBuilding(id); }

  /** (1.18) A companion's name, as a small sprite. */
  petNameSprite(text, kindred) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 48;
    const g = c.getContext('2d');
    g.font = '600 26px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 5; g.strokeStyle = 'rgba(10,8,18,0.85)'; g.strokeText(text, 128, 25);
    g.fillStyle = kindred ? '#ffe9a8' : '#e8f0ff'; g.fillText(text, 128, 25);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false }));
    sp.renderOrder = 39;
    sp.scale.set(3.0, 0.56, 1);
    return sp;
  }

  /**
   * (1.87) Echoes: heroes on this map in another channel or on another tier (the server's 'echoes'), drawn faint and
   * pale, gliding to where the server last saw them. They take no part in anything here; right-click one to invite.
   * `this.echoList` / `this.echoMap` are set by main.js.
   */
  syncEchoes(world, dt) {
    this.echoViews = this.echoViews || new Map();
    const list = world.mode === 'explore' && world.map && this.echoMap === world.map.id ? this.echoList || [] : [];
    const seen = new Set();
    const ghost = (v) => {
      v.model.group.traverse((o) => {
        if (!o.isMesh || !o.material || (o.userData && o.userData.ghost)) return;
        // (a part already see-through, or hidden until used, such as a swing's arc, stays as faint as it was, times the echo's)
        const one = (m) => { const c = m.clone(); c.opacity = (m.transparent ? m.opacity : 1) * 0.3; c.transparent = true; c.depthWrite = false; if (c.emissive) { c.emissive.setHex(0x6f8cff); c.emissiveIntensity = 0.35; } return c; };
        o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material);
        o.castShadow = false;
        o.userData.ghost = true;
      });
    };
    for (const e of list) {
      seen.add(e.pid);
      let v = this.echoViews.get(e.pid);
      if (v && v.cls !== e.cls) { this.disposeGroup(v.model.group); this.echoViews.delete(e.pid); v = null; }
      if (!v) {
        const model = buildHero(e.cls);
        upgradeHero(model, e.cls, heroLook(e.cls, null, false, null, null));
        this.scene.add(model.group);
        v = { model, cls: e.cls, x: e.x, z: e.z, f: e.f, ghosted: false, meshes: -1 };
        this.echoViews.set(e.pid, v);
      }
      // a rigged model arrives later: ghost what is there whenever its meshes change
      let n = 0;
      v.model.group.traverse((o) => { if (o.isMesh) n++; });
      if (n !== v.meshes) { v.meshes = n; ghost(v); }
      const k = 1 - Math.exp(-dt * 3);
      v.x += (e.x - v.x) * k;
      v.z += (e.z - v.z) * k;
      const moving = !!e.m || Math.hypot(e.x - v.x, e.z - v.z) > 0.2;
      const g = v.model.group;
      g.visible = true;
      g.position.set(v.x, 0, v.z);
      g.rotation.y = Math.PI / 2 - e.f;
      if (v.model.rig) v.model.rig.update(dt, { moving, dead: false });
    }
    for (const [pid, v] of this.echoViews) {
      if (seen.has(pid)) continue;
      v.model.disposed = true;
      this.disposeGroup(v.model.group);
      this.echoViews.delete(pid);
    }
  }

  /**
   * (1.87) Under the cursor: another player's hero (right-click: wave, invite, inspect), squarely on its body, so a
   * click meant to walk past someone stays a walk. `echoes` too: someone on this map in another channel (seen faint).
   */
  pickAlly(clientX, clientY) {
    const ray = this.setRay(clientX, clientY);
    let best = null, bestD = 0.5;
    const look = (views, echo) => {
      for (const [pid, v] of views || []) {
        if (typeof pid !== 'number' || !v.model || !v.model.group.visible) continue;
        const P = v.model.group.position;
        this.tmpV.set(P.x, P.y + 0.2, P.z);
        this.tmpV2.set(P.x, P.y + 1.8, P.z);
        const d = Math.sqrt(Math.max(0, ray.distanceSqToSegment(this.tmpV, this.tmpV2)));
        if (d < bestD) { bestD = d; best = { pid, x: P.x, z: P.z, echo }; }
      }
    };
    look(this.allyViews, false);
    look(this.echoViews, true);
    return best;
  }

  /** Under the cursor: your own companion, or one resting in the Wishkeep (right-click to pat). (1.18) */
  pickPet(clientX, clientY) {
    if (!this.petViews) return null;
    const ray = this.setRay(clientX, clientY);
    let best = null, bestD = 0.55; // (1.85) on its body (it was 0.9 m out from it: clicks to walk past it patted it)
    for (const [k, v] of this.petViews) {
      if (k !== 'me' && !String(k).startsWith('keep:')) continue;
      const P = v.pet.group.position;
      this.tmpV.set(P.x, P.y - 0.3, P.z);
      this.tmpV2.set(P.x, P.y + 0.6, P.z);
      const d = Math.sqrt(Math.max(0, ray.distanceSqToSegment(this.tmpV, this.tmpV2)));
      if (d < bestD) { bestD = d; best = { key: k, id: v.id, x: P.x, z: P.z }; }
    }
    return best;
  }

  /** (1.9.8) Companions float beside their hero, a step behind and to one side, and catch up when left. */
  syncPets(list, dt) {
    this.petViews = this.petViews || new Map();
    const seen = new Set();
    this.petClock = (this.petClock || 0) + dt;
    for (const s of list) {
      const C = COMPANION_BY_ID[s.id];
      if (!C) continue;
      seen.add(s.key);
      let v = this.petViews.get(s.key);
      if (v && v.id !== s.id) {
        // (1.20) the Wishkin changes shape: a puff of light where it stood, and the new shape there
        const gp = v.pet.group.position;
        this.burst(gp.x, gp.y + 0.3, gp.z, { count: 16, color: 0xffd6ec, speed: 3, up: 2, size: 0.8, life: 0.6, gravity: 2 });
        if (v.pet.group.userData.petGone) v.pet.group.userData.petGone();
        if (v.label) { this.scene.remove(v.label); v.label.material.map.dispose(); v.label.material.dispose(); }
        this.petStanceDrop(v);
        this.disposeGroup(v.pet.group);
        this.petViews.delete(s.key);
        v = null;
      }
      // where it wants to be: behind the hero's left shoulder (a walker: at the heel, on the ground)
      const f = s.facing, walk = !!C.look.walk;
      const bk = walk ? -1.0 : -0.8, sd = walk ? 0.55 : 0.75;
      let tx = s.x + Math.sin(f) * bk + Math.cos(f) * sd, tz = s.z + Math.cos(f) * bk - Math.sin(f) * sd;
      if (this.petLead && s.key === 'me') { tx = this.petLead.x; tz = this.petLead.z; } // (1.73) the opening: the little light goes ahead, and waits there
      const guard = s.gx != null; // (1.83) in a fight: where the sim says it stands (Guard: out in front; (1.84) Attack: at its foe; Heal: by the hurt)
      if (guard) { tx = s.gx; tz = s.gz; }
      let amble = 0;
      if (!guard && (!this.petLead || s.key !== 'me')) { const W = this.petWander(s, tx, tz, dt); tx = W[0]; tz = W[1]; amble = W[2] || 0; } // (1.84) out of a fight: a mind of its own
      // (1.74.30) Ko Ko: "companion sometimes get in the way of interactable like NPCs": its spot is pushed out of the way of
      // anyone or anything that can be clicked (1.6 m clear of them), and it never floats over them on the screen
      if (this.petAvoid) for (const o of this.petAvoid) {
        const dx = tx - o.x, dz = tz - o.z, dd = Math.hypot(dx, dz), need = (o.r || 0.5) + 1.6;
        if (dd < need) { const ux = dd > 0.01 ? dx / dd : 1, uz = dd > 0.01 ? dz / dd : 0; tx = o.x + ux * need; tz = o.z + uz * need; }
      }
      const fly = (walk ? 0 : C.look.hover != null ? C.look.hover : 1.4) * (guard ? 0.7 : 1); // (1.20) the spirit fox floats low; (1.83) lower, on guard
      if (!v) {
        const pet = buildPet(C.look);
        pet.group.position.set(tx, fly, tz); // (1.103.1) above the land: the ground's shader lifts it (see below)
        this.scene.add(pet.group);
        v = { id: s.id, pet, phase: this.petViews.size * 1.7, liftAt: { value: new THREE.Vector2(tx, tz) }, liftN: 0 };
        this.petViews.set(s.key, v);
      }
      if (v.pet.group.parent !== this.scene) this.scene.add(v.pet.group); // (a new map's scene)
      const p = v.pet.group.position;
      const far = Math.hypot(tx - p.x, tz - p.z);
      if (far > 12) p.set(tx, p.y, tz); // left far behind (a portal, a dash): there at once
      const k = 1 - Math.exp(-dt * (guard ? 10 : amble || (far > 3 ? 6 : 3.5)));
      const ox = p.x, oz = p.z;
      p.x += (tx - p.x) * k;
      p.z += (tz - p.z) * k;
      // (1.103.1) Ko Ko: "rabbit is still floating". The land's height was added here AND by the ground's shader, which
      // lifts every model by the land under it (render/terrain.js): on any hill the Wishkin stood that hill's height in
      // the air, its shadow far off (flat Haven hid it). Its height here is now above the land only, as a hero's is. It
      // rides as one piece (anchorLift, at its feet), and what the shader does not lift (its glows: sprites) is lifted here.
      const land = heightAt(p.x, p.z);
      p.y += (fly - p.y) * (walk ? 1 : k);
      v.liftAt.value.set(p.x, p.z);
      if (v.liftN++ % 20 === 0 || v.liftN < 4) anchorLift(v.pet.group, v.liftAt); // (its model comes later than its stand-in)
      v.pet.group.traverse((o) => { if (!o.isSprite) return; if (o.userData.y0 == null) o.userData.y0 = o.position.y; o.position.y = o.userData.y0 + land; });
      // it looks where it is going, and where the hero looks when still
      const mv = Math.hypot(p.x - ox, p.z - oz);
      const look = this.petLook && this.petLook.get(s.key);
      const want = guard && s.fx != null ? Math.atan2(s.fx - p.x, s.fz - p.z) : guard ? Math.atan2(s.gx - s.x, s.gz - s.z) : mv > dt * 0.6 ? Math.atan2(p.x - ox, p.z - oz) : look != null ? look : f; // (1.83) in a fight it faces its foe (or whoever it mends); (1.84) at rest it looks about
      let d = want - v.pet.group.rotation.y;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      v.pet.group.rotation.y += d * Math.min(1, dt * 6);
      v.pet.update(dt, this.petClock + v.phase, dt > 0 ? mv / dt : 0);
      // (1.18) its name over it (yours; a Kindred one's to others too), a light of its own when Kindred, its reactions
      const label = s.name || '';
      if (label !== (v.labelText || '') || !!s.kindred !== !!v.labelKin) {
        if (v.label) { this.scene.remove(v.label); v.label.material.map.dispose(); v.label.material.dispose(); v.label = null; }
        v.labelText = label; v.labelKin = !!s.kindred;
        if (label) { v.label = this.petNameSprite(label, s.kindred); this.scene.add(v.label); }
      }
      const top = p.y + land + (C.look.model ? (walk ? 0.3 : 0.1) + C.look.model.height : walk ? 1.05 : 0.75); // (1.20) over a model's head ((1.103.1) its name and badge are sprites: the land is added for them)
      if (v.label) { if (v.label.parent !== this.scene) this.scene.add(v.label); v.label.position.set(p.x, top + 0.05, p.z); }
      if (s.kindred && !v.halo) {
        v.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex(), color: 0xffe2a0, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
        v.halo.scale.set(1.6, 1.6, 1);
        v.pet.group.add(v.halo);
        v.halo.position.y = walk ? 0.4 : 0;
      }
      if (v.halo) { v.halo.visible = !!s.kindred; v.halo.material.opacity = 0.35 + 0.15 * Math.sin(this.petClock * 2 + v.phase); }
      this.petStance(v, s.st, p, top, fly, walk); // (1.84) its stance: a badge over it, an aura under it, in the role's colour
      if (v.react) {
        v.react.t += dt;
        const k2 = v.react.t / 1.8;
        if (v.react.sp.parent !== this.scene) this.scene.add(v.react.sp);
        v.react.sp.position.set(p.x, top + (v.label ? 0.55 : 0.35) + 0.3 * Math.min(1, k2 * 3), p.z);
        v.react.sp.material.opacity = k2 < 0.75 ? 1 : Math.max(0, (1 - k2) / 0.25);
        const pop = k2 < 0.1 ? 0.5 + 2 * k2 * 2.5 : 1;
        v.react.sp.scale.set(0.7 * Math.min(1, pop), 0.7 * Math.min(1, pop), 1);
        if (k2 >= 1) { this.scene.remove(v.react.sp); v.react.sp.material.dispose(); v.react = null; }
      }
    }
    for (const [k, v] of this.petViews) {
      if (seen.has(k)) continue;
      if (v.label) { this.scene.remove(v.label); v.label.material.map.dispose(); v.label.material.dispose(); }
      if (v.react) { this.scene.remove(v.react.sp); v.react.sp.material.dispose(); }
      this.petStanceDrop(v);
      if (v.pet.group.userData.petGone) v.pet.group.userData.petGone();
      this.disposeGroup(v.pet.group);
      this.petViews.delete(k);
    }
  }

  /** (1.8) An afterimage of the hero, where they just were: their pose, in violet light, fading. */
  afterimage(x, z, facing) {
    if (!this.hero || !this.hero.group) return;
    this.ghosts = this.ghosts || [];
    if (this.ghosts.length >= 10) return;
    if (!this.ghostMat) this.ghostMat = new THREE.MeshBasicMaterial({ color: 0xc89aff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
    let g;
    try {
      g = SkeletonUtilsR.clone(this.hero.group);
    } catch {
      return;
    }
    const mat = this.ghostMat.clone();
    g.traverse((o) => {
      if (o.isMesh || o.isSkinnedMesh) { o.material = mat; o.castShadow = false; o.receiveShadow = false; }
      else if (o.isLight || o.isSprite || o.isPoints || o.isLine) o.visible = false;
    });
    g.position.set(x, this.hero.group.position.y, z);
    if (facing != null) g.rotation.y = this.hero.group.rotation.y;
    this.scene.add(g);
    this.ghosts.push({ g, mat, t: 0 });
  }

  stepGhosts(dt) {
    if (!this.ghosts || !this.ghosts.length) return;
    this.ghosts = this.ghosts.filter((gh) => {
      gh.t += dt;
      gh.mat.opacity = 0.55 * Math.max(0, 1 - gh.t / 0.5);
      if (gh.t < 0.5) return true;
      this.scene.remove(gh.g);
      gh.mat.dispose(); // (the geometry is the hero's own: kept)
      return false;
    });
  }

  /** (1.8) let every held string go: it flares, then fades */
  releaseStrings() {
    for (const s of this.strings || []) { s.hold = false; s.t = 0; }
  }

  /**
   * (1.8) A skill ranked past 20 shows it: violet rings where it lands, sparks climbing, and with more Beyond ranks
   * gold in the violet, a second and third ring, and at 25 a column of light. Drawing only, never the sim.
   */
  beyondFlourish(ev, b) {
    const x = ev.tx ?? ev.x, z = ev.tz ?? ev.z;
    if (!Number.isFinite(x) || !Number.isFinite(z)) return;
    const tier = b >= 5 ? 4 : b >= 3 ? 3 : b >= 2 ? 2 : 1; // (1.28: Beyond ranks 1 to 5)
    const r = ev.radius || 2.2;
    this.flash(this.ringGeo(), { x, z, y: 0.14, color: 0xb07aff, from: 0.4, to: r * (1.2 + 0.2 * tier), dur: 0.55, opacity: 0.9 });
    if (tier >= 2) this.flash(this.ringGeo(), { x, z, y: 0.16, color: 0xffe2a0, from: 0.2, to: r * (0.8 + 0.15 * tier), dur: 0.45, opacity: 0.7 });
    if (tier >= 3) this.flash(this.ringGeo(), { x, z, y: 0.18, color: 0xe8d6ff, from: r * 1.6, to: 0.3, dur: 0.5, opacity: 0.6 });
    this.burst(x, 0.5, z, { count: 10 + 8 * tier, color: tier >= 3 ? 0xffe8c0 : 0xc89aff, speed: 2 + tier, up: 6 + 2 * tier, gravity: 4, life: 0.7, size: 0.8 + 0.15 * tier });
    if (tier >= 4) this.burst(x, 0.2, z, { count: 24, color: 0xb07aff, speed: 0.6, up: 18, gravity: 0, life: 0.8, size: 1.4 });
  }

  /**
   * (1.13.8) The Eternal forms' skills carry their own mark: a white and crimson sigil opens under the hero, embers of
   * crimson and white-gold rise from it, and where the skill lands (a leap, a meteor, a zone) a second ring answers.
   * The ultimate (R) is grander: a column of light and a ring that sweeps wide.
   */
  eternalFlourish(ev, small = false) {
    const x = ev.x, z = ev.z;
    if (!Number.isFinite(x) || !Number.isFinite(z)) return;
    if (small) return void this.burst(x, 0.6, z, { count: 8, color: 0xfff0c8, speed: 1.2, up: 6, gravity: 0.8, life: 0.7, size: 0.5 }); // (1.33) a class skill: a breath of gold, no rings
    const big = ev.slot === 'r';
    const g = 0; // (2.45.0) every height an effect is given is above the land
    this.flash(this.ringGeo(), { x, z, y: g + 0.12, color: 0xfff4e6, from: 0.3, to: big ? 4.2 : 2.6, dur: big ? 0.85 : 0.6, opacity: 0.85 });
    this.flash(this.ringGeo(), { x, z, y: g + 0.14, color: 0xd8203c, from: big ? 3.4 : 2.0, to: 0.4, dur: big ? 0.75 : 0.52, opacity: 0.8 });
    this.burst(x, g + 0.4, z, { count: big ? 30 : 16, color: 0xff3048, speed: 1.6, up: big ? 9 : 6, gravity: 1.5, life: big ? 1.1 : 0.8, size: 0.7 });
    this.burst(x, g + 0.6, z, { count: big ? 22 : 10, color: 0xfff0c8, speed: 1.1, up: big ? 11 : 7, gravity: 0.5, life: big ? 1.2 : 0.9, size: 0.55 });
    if (big) {
      this.burst(x, g + 0.2, z, { count: 26, color: 0xfff6ea, speed: 0.35, up: 20, gravity: 0, life: 0.85, size: 1.3 });
      this.shake = Math.max(this.shake, 0.18);
    }
    const tx = ev.tx ?? ev.ex, tz = ev.tz ?? ev.ez;
    if (Number.isFinite(tx) && Number.isFinite(tz) && Math.hypot(tx - x, tz - z) > 1.5) {
      const r = ev.radius || 2.4, tg = 0;
      this.flash(this.ringGeo(), { x: tx, z: tz, y: tg + 0.13, color: 0xd8203c, from: 0.3, to: r * 1.25, dur: 0.55, opacity: 0.8 });
      this.flash(this.ringGeo(), { x: tx, z: tz, y: tg + 0.15, color: 0xfff4e6, from: r * 1.5, to: 0.3, dur: 0.5, opacity: 0.6 });
      this.burst(tx, tg + 0.4, tz, { count: 14, color: 0xff3048, speed: 2.4, up: 6, gravity: 3, life: 0.7, size: 0.65 });
      // a trail of embers along the way (a dash, a shot, a leap)
      for (let i = 1; i < 6; i++) this.burst(x + ((tx - x) * i) / 6, 0.9, z + ((tz - z) * i) / 6, { count: 2, color: i % 2 ? 0xfff0c8 : 0xff3048, speed: 0.6, up: 2.5, gravity: 0.5, life: 0.6, size: 0.5 });
    }
  }

  /** (1.74.31) whose event this is, so a stroke drawn for it leaves that kit's own wake (vfx.js SPEC_WAKE); one drawn
   *  later, out of the event, or for an enemy, goes by its colour */
  onEvent(ev, world) {
    if (ev.type === 'searching') { (this.lostOver = this.lostOver || new Map()).set(ev.id, { left: ev.found ? 0.9 : ev.secs, t: 0, found: !!ev.found }); } // (2.72.0) a mark over one that has lost you (or found you again)
    if (!this.vfx) return this.drawEvent(ev, world);
    let who = ev.spec || null;
    if (!who && world && world.player && !ev.enemy && !/^(boss|trial|mirror|remnant|doom|breach|thief|enemy|spawn|death|seraph|asker|lacuna|stolen|feint|meteor|wall|cage)/.test(ev.type || '')) {
      if (ev.ally) { const a = world.allies && world.allies().find((x) => x.pid === ev.hero); who = a ? a.spec || a.cls : null; }
      else who = world.player.spec || world.cls;
    }
    const was = this.vfx.wakeOf;
    this.vfx.wakeOf = who;
    try { return this.drawEvent(ev, world); } finally { this.vfx.wakeOf = was; }
  }
  drawEvent(ev, world) {
    if (ev.ally && !ev.inner) {
      // A friend's attack or skill (0.41.1): its effects show, but only this player's own shake the camera.
      const shake = this.shake;
      this.drawEvent(Object.assign({}, ev, { inner: true }), world);
      this.shake = shake;
      return;
    }
    const p = world.player;
    if (!ev.ally && !ev.inner && (ev.type === 'petReact' || ev.type === 'petSpots' || ev.type === 'petPocket' || ev.type === 'petGift' || ev.type === 'bondUp')) {
      // (1.18) your companion's small reactions, over its head
      const kind = ev.type === 'petReact' ? ev.kind : ev.type === 'petSpots' ? 'spot' : ev.type === 'petPocket' ? 'potion' : ev.type === 'petGift' ? 'gift' : 'love';
      this.petReact(kind);
      if (ev.type === 'petSpots' && this.vfx) this.vfx.ring({ x: ev.x, z: ev.z, r0: 0.4, r1: 2.2, color: 0xffe08a, dur: 0.8 });
    }
    if (ev.type === 'castStart') {
      if (!ev.ally && (ev.secs || 0) >= 0.35) this.bigUntil = this.time + ev.secs + 0.3; // (the blow that ends it is a big one: 'damage')
      // a friend begins to cast (net/sync.js passes it on): the move it will ask of them, from the skill in that slot of theirs
      const v = ev.ally ? this.allyViews.get(ev.hero) : null, a = v && world.allies ? world.allies().find((x) => x.pid === ev.hero) : null;
      const mv = a ? windMove(kitDefOf(a, ev.slot)) : null;
      if (mv) this.allyAnim(ev.hero).wind = [mv, ev.secs || 0.3];
      return;
    }
    if (ev.type !== 'cast' && this.vfx && skillEvent(this, ev, world)) return; // (1.14) the new kits' events, drawn
    switch (ev.type) {
      case 'swing': {
        // (a friend's swing animates their model, not this player's: 0.41.1)
        const an = ev.ally ? this.allyAnim(ev.hero) : this.heroAnim;
        phoenixAct(this, ev, 'spit');
        an.swing = 0;
        const melee = (ev.ally ? an.cls : this.heroCls) !== 'archer' && ((ev.ally ? an.cls : this.heroCls) !== 'mage' || (!ev.ally && p.form && p.form.id === 'frostbinder'));
        // (1.31.2) a melee swing's blade meets the enemy as the blow lands (the end of the wind-up), not after it
        an.swingDur = Math.max(0.12, ev.dur * (melee ? 1.15 : 1.5));
        an.landIn = melee ? Math.max(0.06, ev.dur) : 0; // when the rules land it (the picture's swing is never shorter than 0.12 s; the blade must not be later)
        // the swipe only for melee swings (0.37: the Archer's draw showed a sword arc in front of her)
        if (melee) {
          // (1.14) a real slash, in the hero's colours (a Frostblade's in ice)
          const sp = ev.ally ? null : p.form ? p.form.id : p.spec;
          const col = { berserker: [0xff5a4a, 0x6a0810], frostbinder: [0xeaffff, 0x5ab8ff], assassin: [0xd080ff, 0x400020], bulwark: [0xffe9a0, 0xc08020] }[sp] || [0xe8f4ff, 0x7ab8ff];
          // (1.31.2) the crescent's sweep ends on the blow (it used to finish before the damage), and it stays a
          // moment as it fades
          const flip = (this.swingFlip = !this.swingFlip), rng = sp === 'assassin' && p.form ? 3.8 : 2.6, sweep = 0.11;
          if (this.vfx) this.vfx.later(Math.max(0, (ev.dur || 0) - sweep), () => this.vfx.arc({ x: ev.x, z: ev.z, dir: ev.dir, range: rng, angle: 2.3, color: col[0], color2: col[1], dur: sweep / 0.55, width: 0.35, flip, glowParts: false, hold: true, tail: 1 }));
          else this.flash(this.sectorGeo(2.4, 0.55), { x: ev.x, z: ev.z, y: 1.0, dir: ev.dir, color: 0xdff4ff, from: 2.4, to: 3.0, dur: 0.2, opacity: 0.5 });
        }
        break;
      }
      case 'kunaiRain':
        // (1.16.11) the Umbral: a hand of kunai out of the dark into each of the nearest
        for (const [x, z, n] of ev.pts || []) {
          this.rainArrows(x, z, Math.min(5, n), 'kunai');
          this.burst(x, 0.5, z, { count: 4, color: 0x7a3cff, speed: 1.4, up: 2, life: 0.4, size: 0.6 });
        }
        break;
      case 'galeRain':
        // (0.96) the wind's arrows fall on them (instanced: a handful each, however many land)
        for (const [x, z, n] of ev.pts || []) this.rainArrows(x, z, Math.min(3, n));
        break;
      case 'shadowSpin':
        // (0.95) a beat of the shade's Whirlwind
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.3, color: 0x7a3cff, from: ev.radius * 0.6, to: ev.radius, dur: 0.25, opacity: 0.55 });
        break;
      case 'cast': {
        const an = ev.ally ? this.allyAnim(ev.hero) : this.heroAnim;
        if (!ev.ally && !ev.auto && !ev.echo && (ev.slot === 'r' || ev.slot === 'fifth')) { // (2.27) a big blow (hitPause); its first damage comes before this word of it
          this.bigUntil = this.time + 0.25;
          if (this.blowWant && this.blowWant.secs) { this.blowWant.secs = Math.max(this.blowWant.secs, 0.066); this.blowWant.big = true; }
        }
        if (!ev.ally && ev.slot && 'qwer'.includes(ev.slot) && p.ranks && p.ranks[ev.slot] > CONFIG.MAX_RANK) this.beyondFlourish(ev, p.ranks[ev.slot] - CONFIG.MAX_RANK); // (1.8) flashier with every Beyond rank
        if (ev.slot && this.eformOn && this.eformOn.has(ev.ally ? ev.hero : 'me')) this.eternalFlourish(ev, !'qwer'.includes(ev.slot)); // (1.13.8) the Eternal's mark on a skill; (1.33) by the gear worn, not by a model, and a small one on the quick class skills
        // Warrior abilities send no fx name, so fall back on the slot.
        const fx = ev.fx || { q: 'cone', w: 'nova', e: 'dash', r: 'leap' }[ev.slot];
        if (ev.move && !ev.noMove && !ev.echo && !ev.auto) an.move = ev.move; // (1.35: nor a mastery that cast itself: the hero's hands stay their own) (1.34) a shaped skill names its own move
        else if (['leycircle', 'zero2', 'castShadow', 'turret', 'flamestep', 'rimestep', 'wyrmstep', 'umbralblink', 'wingbeat2'].includes(fx) && !ev.echo && !ev.auto) an.move = fxMove(fx); // (they send noMove, and the hero stood still for them)
        else if (fx !== 'cone' && !ev.noMove && !ev.echo && !ev.auto) an.move = fx; // a skill with its own animation (0.96: a shade's copy moves the shade, not you) (rigged.js moves; noMove: the shot that ends a channel, already animated)
        phoenixAct(this, ev, fx); // (1.16; 2.91.0: each key its own movement, a friend's too)
        if (this.vfx && skillFx(this, ev, world, an, fx)) break; // (1.14) drawn with real effects
        if (fx === 'cone') {
          if (!ev.auto) { an.swing = 0; an.swingDur = 0.2; }
          if (!ev.echo && !ev.auto) an.move = 'cone';
          // One shape, flat on the ground, exactly the area that is hit (0.36.1: a raised copy
          // and a wider ground sweep made it unclear where the hit really was).
          if (ev.fire) {
            // (0.72) Dragon's Breath: a cone of flame, embers thrown along it, the ground left glowing
            this.flash(this.sectorGeo(ev.angle, 0.02), { x: ev.x, z: ev.z, y: 0.1, dir: ev.dir, color: 0xff7a2a, from: ev.range * 0.3, to: ev.range, dur: 0.45, opacity: 0.75 });
            this.flash(this.sectorGeo(ev.angle * 0.7, 0.02), { x: ev.x, z: ev.z, y: 0.12, dir: ev.dir, color: 0xffd36a, from: ev.range * 0.2, to: ev.range * 0.8, dur: 0.35, opacity: 0.8 });
            for (let i = 0; i < 9; i++) {
              const a = ev.dir + (i / 8 - 0.5) * ev.angle * 0.9;
              const r = ev.range * (0.35 + (i % 3) * 0.22);
              this.burst(ev.x + Math.cos(a) * r, 0.9, ev.z + Math.sin(a) * r, { count: 7, color: i % 2 ? 0xff5a1f : 0xffc24a, speed: 5, up: 5, life: 0.6 });
            }
            this.shake = Math.max(this.shake, 0.3);
            break;
          }
          this.flash(this.sectorGeo(ev.angle, 0.12), { x: ev.x, z: ev.z, y: 0.08, dir: ev.dir, color: ev.echo ? 0xffe2a0 : 0xd8f2ff, from: ev.range * 0.85, to: ev.range, dur: 0.32, opacity: 0.7 });
          this.flash(this.sectorGeo(ev.angle, 0.93), { x: ev.x, z: ev.z, y: 0.09, dir: ev.dir, color: 0xffffff, from: ev.range, to: ev.range, dur: 0.32, opacity: 0.9 }); // its edge
          // sparks thrown off along the arc
          for (let i = -2; i <= 2; i++) {
            const a = ev.dir + (i / 2) * ev.angle * 0.45;
            this.burst(ev.x + Math.cos(a) * ev.range * 0.65, 1, ev.z + Math.sin(a) * ev.range * 0.65, { count: 5, color: ev.echo ? 0xffe2a0 : 0xe8f6ff, speed: 7, up: 3, life: 0.35 });
          }
          this.shake = Math.max(this.shake, 0.22);
        } else if (fx === 'barrage') {
          an.swing = 0;
          an.swingDur = 0.12;
        } else if (fx === 'nova' && ev.pull) {
          // (0.72) a drag inwards: violet rings closing, dust pulled to the middle
          this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.15, color: 0xb99cff, from: ev.radius * 1.1, to: 0.6, dur: 0.38, opacity: 0.9 });
          this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.6, color: 0xffffff, from: ev.radius * 0.8, to: 0.4, dur: 0.3, opacity: 0.6 });
          this.flash(this.discGeo(), { x: ev.x, z: ev.z, color: 0x6a4ad0, from: ev.radius, to: 1, dur: 0.4, opacity: 0.25 });
          for (let i = 0; i < 10; i++) {
            const a = (i / 10) * Math.PI * 2;
            this.burst(ev.x + Math.cos(a) * ev.radius * 0.9, 0.5, ev.z + Math.sin(a) * ev.radius * 0.9, { count: 3, color: 0xd2c2ff, speed: 2, up: 1, life: 0.35 });
          }
          this.shake = Math.max(this.shake, 0.28);
        } else if (fx === 'nova') {
          an.spin = 1;
          this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.9, color: 0xbfeaff, from: ev.pull ? ev.radius : 1, to: ev.pull ? 1 : ev.radius, dur: 0.32, opacity: 0.9 });
          this.flash(this.discGeo(), { x: ev.x, z: ev.z, color: 0x7fd8ff, from: ev.radius, to: ev.radius, dur: 0.3, opacity: 0.22 });
          // a second, ground-level ring and dust kicked out by the spin
          this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.12, color: 0xffffff, from: 0.6, to: ev.radius * 1.12, dur: 0.42, opacity: 0.7 });
          this.burst(ev.x, 0.4, ev.z, { count: 22, color: 0xd6e9f5, speed: 9, up: 2, life: 0.45 });
          this.shake = Math.max(this.shake, 0.26);
        } else if (fx === 'dash') {
          const len = Math.hypot(ev.ex - ev.x, ev.ez - ev.z);
          this.flash(this.rectGeo(), { x: ev.x, z: ev.z, y: 0.5, dir: ev.dir, color: 0x9fe8ff, sx: len, sz: 1.3, dur: 0.35, opacity: 0.7 });
          // a bright core to the streak, dust at the start and a burst where it ends
          this.flash(this.rectGeo(), { x: ev.x, z: ev.z, y: 0.15, dir: ev.dir, color: 0xffffff, sx: len, sz: 0.45, dur: 0.3, opacity: 0.6 });
          this.burst(ev.x, 0.3, ev.z, { count: 10, color: 0xc9dbe6, speed: 5, up: 2, life: 0.4 });
          this.burst(ev.ex, 1, ev.ez, { count: 16, color: 0xe8f6ff, speed: 8, up: 3, life: 0.35 });
          this.shake = Math.max(this.shake, 0.2);
        } else if (fx === 'leap') {
          this.burst(ev.x, 0.3, ev.z, { count: 14, color: 0x9fe8ff, speed: 5, up: 6 });
          this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.12, color: 0xffffff, from: 0.4, to: 2.6, dur: 0.3, opacity: 0.6 });
        } else if (fx === 'aim') {
          // (0.51) Deadeye being drawn: a thin gold sightline for as long as she aims
          this.flash(this.rectGeo(), { x: ev.x, z: ev.z, y: 1.1, dir: ev.dir, color: 0xffd27a, sx: ev.range, sz: 0.12, dur: ev.channel || 1, opacity: 0.45 });
        } else if (fx === 'deadeye') {
          // One shot across the map (0.42): a white-hot core in a gold streak, a flash at the bow
          // and a burst where it lands.
          an.swing = 0;
          an.swingDur = 0.32;
          this.flash(this.rectGeo(), { x: ev.x, z: ev.z, y: 1.1, dir: ev.dir, color: 0xffc860, sx: ev.range, sz: ev.width * 0.9, dur: 0.7, opacity: 0.95 });
          this.flash(this.rectGeo(), { x: ev.x, z: ev.z, y: 1.12, dir: ev.dir, color: 0xfffbea, sx: ev.range, sz: ev.width * 0.32, dur: 0.5, opacity: 1, additive: false });
          this.flash(this.ringGeo(), { x: ev.x + Math.cos(ev.dir) * 0.8, z: ev.z + Math.sin(ev.dir) * 0.8, y: 1.1, color: 0xfff0c0, from: 0.3, to: 2.6, dur: 0.3, opacity: 0.9 });
          this.burst(ev.x + Math.cos(ev.dir) * 0.9, 1.1, ev.z + Math.sin(ev.dir) * 0.9, { count: 14, color: 0xfff2c8, speed: 9, up: 1, life: 0.3 });
          if (ev.hit) {
            this.flash(this.ringGeo(), { x: ev.tx, z: ev.tz, y: 0.6, color: 0xffd27a, from: 0.4, to: 4.2, dur: 0.45, opacity: 1 });
            this.flash(this.discGeo(), { x: ev.tx, z: ev.tz, color: 0xffe2a0, from: 0.5, to: 3, dur: 0.35, opacity: 0.4 });
            this.burst(ev.tx, 1.2, ev.tz, { count: 36, color: 0xffd890, speed: 12, up: 4, life: 0.55 });
          }
          this.shake = Math.max(this.shake, 0.5);
        } else if (fx === 'flare') {
          // (2.15.0) Steady Breath's spotting flare: a streak up and over, a white star bursting, gold rings where it lights
          const d = Math.hypot(ev.tx - ev.x, ev.tz - ev.z), a = Math.atan2(ev.tz - ev.z, ev.tx - ev.x);
          for (let i = 1; i <= 6; i++) { const f = i / 6; this.burst(ev.x + Math.cos(a) * d * f, 1.4 + Math.sin(f * Math.PI) * 2.2, ev.z + Math.sin(a) * d * f, { count: 3, color: 0xfff6d8, speed: 0.6, up: 0.3, gravity: 0, life: 0.25 + f * 0.15 }); }
          this.flash(this.ringGeo(), { x: ev.tx, z: ev.tz, y: 0.15, color: 0xffffff, from: 0.4, to: ev.radius, dur: 0.4, opacity: 0.9 });
          this.flash(this.discGeo(), { x: ev.tx, z: ev.tz, color: 0xffe2a0, from: ev.radius * 0.4, to: ev.radius, dur: 0.6, opacity: 0.35 });
          this.burst(ev.tx, 2.4, ev.tz, { count: 40, color: 0xffeebb, speed: 6, up: 3, gravity: 4, life: 0.8 });
        } else if (fx === 'focus') {
          // Steady Breath (0.42): a slow gold ring closing in, and motes drawn into the hero.
          this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.15, color: 0xffe2a0, from: 3.2, to: 0.6, dur: 0.6, opacity: 0.8 });
          this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 1.3, color: 0xfff2c8, from: 2.2, to: 0.4, dur: 0.5, opacity: 0.6 });
          this.burst(ev.x, 1.4, ev.z, { count: 12, color: 0xffe9b0, speed: -3, up: 0.5, gravity: 0, life: 0.5 });
        } else if (fx === 'ricochet') {
          // Ricochet (0.42): the arrow glances from enemy to enemy, one streak per leg as it flies.
          an.swing = 0;
          an.swingDur = 0.18;
          let t = 0;
          for (let i = 1; i < ev.pts.length; i++) {
            const [x0, z0] = ev.pts[i - 1], [x1, z1] = ev.pts[i];
            const len = Math.hypot(x1 - x0, z1 - z0);
            const dir = Math.atan2(z1 - z0, x1 - x0);
            this.later(t, () => {
              this.flash(this.rectGeo(), { x: x0, z: z0, y: 1.0, dir, color: 0xffd27a, sx: len, sz: 0.5, dur: 0.3, opacity: 0.8 });
              this.flash(this.rectGeo(), { x: x0, z: z0, y: 1.02, dir, color: 0xfffbea, sx: len, sz: 0.16, dur: 0.24, opacity: 1, additive: false });
            });
            t += len / (ev.speed || 40);
            this.later(t, () => this.burst(x1, 1.0, z1, { count: 8, color: 0xfff2c8, speed: 6, up: 2, life: 0.3 }));
          }
        } else if (fx === 'hurricane') {
          this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.4, color: 0xd9fff1, from: 0.5, to: 6, dur: 0.5, opacity: 0.9 });
          this.burst(ev.x, 1, ev.z, { count: 40, color: 0xe6fff6, speed: 10, up: 3, gravity: 0, life: 0.7 });
        } else if (fx === 'frenzy') {
          this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.4, color: 0xff3b3b, from: 0.6, to: ev.radius, dur: 0.4, opacity: 1 });
          this.flash(this.discGeo(), { x: ev.x, z: ev.z, color: 0xa80f1e, from: 0.5, to: ev.radius, dur: 0.35, opacity: 0.55 });
          this.burst(ev.x, 1.2, ev.z, { count: 30, color: 0xff4a4a, speed: 7, up: 5, life: 0.6 });
          this.shake = Math.max(this.shake, 0.3);
        } else if (fx === 'bastion') {
          an.spin = 1;
          this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.3, color: 0xffd27a, from: ev.radius, to: 0.8, dur: 0.45, opacity: 1 });
          this.flash(this.discGeo(), { x: ev.x, z: ev.z, color: 0xffe2a0, from: 0.5, to: ev.radius, dur: 0.4, opacity: 0.35 });
          this.shake = Math.max(this.shake, 0.35);
        } else if (fx === 'line') {
          an.swing = 0;
          an.swingDur = 0.2;
          this.flash(this.rectGeo(), { x: ev.x, z: ev.z, y: 1.0, dir: ev.dir, color: 0xfff0b0, sx: ev.range, sz: ev.width, dur: 0.3, opacity: 0.9 });
        } else if (fx === 'strike') {
          an.swing = 0;
          an.swingDur = 0.14;
          this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 1.0, color: ev.execute ? 0xff4a5c : ev.exposed ? 0xffe27a : 0xdff4ff, from: ev.execute ? 3 : 2.2, to: 0.4, dur: 0.22, opacity: 1 });
          if (ev.execute) this.burst(ev.x, 1.2, ev.z, { count: 18, color: 0xff4a5c, speed: 9, up: 4, life: 0.4 });
          this.burst(ev.x, 1.2, ev.z, { count: ev.exposed ? 22 : 10, color: ev.exposed ? 0xffe27a : 0xdff4ff, speed: 8, up: 4, life: 0.4 });
          if (ev.exposed) this.shake = Math.max(this.shake, 0.3);
        } else if (fx === 'bolt' || fx === 'zone' || fx === 'meteor' || fx === 'orb' || fx === 'kunai') {
          an.swing = 0;
          an.swingDur = 0.22;
        }
        const caster = ev.ally ? this.allyViews && [...this.allyViews.entries()].find(([pid]) => pid === ev.hero) : null;
        const isMage = ev.ally ? !!(caster && caster[1].cls === 'mage') : this.heroCls === 'mage';
        if (isMage && (fx === 'bolt' || fx === 'orb' || fx === 'meteor')) {
          // (0.56.3) A Mage's spells have weight: a flare at the hands as each one leaves.
          const ice = !ev.ally && world.mods && world.mods.frostMax > 0;
          const col = fx === 'orb' || ice ? 0xbff2ff : 0xffa040;
          const hx = ev.ally && caster ? caster[1].model.group.position.x : this.hero.group.position.x;
          const hz = ev.ally && caster ? caster[1].model.group.position.z : this.hero.group.position.z;
          this.flash(this.ringGeo(), { x: hx, z: hz, y: 1.3, color: col, from: 0.4, to: 1.9, dur: 0.22, opacity: 0.9 });
          this.burst(hx, 1.4, hz, { count: 8, color: col, speed: 5, up: 2, life: 0.3, gravity: 0 });
          if (fx === 'meteor') {
            // a star falling onto the mark, landing as it hits
            const tint = ice ? 0xbff2ff : 0xffb060;
            this.later(0.45, () => {
              const col2 = this.flash(this.geo('bolt', () => new THREE.CylinderGeometry(0.25, 0.1, 16, 5, 1, true).translate(0, 8, 0)), { x: ev.x, z: ev.z, y: 0, color: tint, from: 2.2, to: 0.6, dur: 0.45, opacity: 0.9 });
              col2.scale.y = 1;
              this.burst(ev.x, 9, ev.z, { count: 16, color: tint, speed: 2, up: -12, gravity: 10, life: 0.45, size: 1.4 });
            });
          }
        }

        break;
      }
      case 'mirrorCrack':
        this.burst(ev.x, 1.4, ev.z, { count: 8, color: 0xf4f2ec, speed: 5, up: 2, life: 0.3 });
        break;
      case 'mirrorBreak':
        // A Reflective elite's mirror shatters (0.42)
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 1.0, color: 0xffffff, from: 0.6, to: 3.4, dur: 0.4, opacity: 1 });
        this.burst(ev.x, 1.4, ev.z, { count: 30, color: 0xeef6ff, speed: 10, up: 5, life: 0.6 });
        break;
      case 'burst':
        this.flash(this.discGeo(), { x: ev.x, z: ev.z, color: ev.color || (ev.ice ? 0x9fe6ff : 0xff9a3a), from: 0.4, to: ev.radius, dur: 0.3, opacity: 0.7 });
        // (0.56.3) a ring that outruns the blast, and more of it flying
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.4, color: ev.color || (ev.ice ? 0xe6fbff : 0xffd08a), from: ev.radius * 0.4, to: ev.radius * 1.25, dur: 0.3, opacity: 0.9 });
        this.burst(ev.x, 1, ev.z, { count: 26, color: ev.color || (ev.ice ? 0xd8f6ff : 0xffb060), speed: 9, up: 5, life: 0.5, size: 1.2 });
        this.shake = Math.max(this.shake, 0.12);
        break;
      case 'frostShatter':
        // Hoarfrost Shatter: a ring of ice and a spray of shards.
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.3, color: 0xbff2ff, from: 0.6, to: ev.radius, dur: 0.35, opacity: 0.95 });
        // (2.21.0) no disc of light under each one: ten enemies shattering together were ten white balls
        this.burst(ev.x, 1.3, ev.z, { count: 26, color: 0xe6fbff, speed: 10, up: 5, life: 0.5, size: 1.2 });
        this.shake = Math.max(this.shake, 0.15);
        break;
      case 'orbTick':
        for (let n = 0; n < 5; n++) {
          const a = Math.random() * 6.283;
          const r = Math.sqrt(Math.random()) * ev.radius;
          this.burst(ev.x + Math.cos(a) * r, 0.4, ev.z + Math.sin(a) * r, { count: 2, color: 0xbfeaff, speed: 3, up: 3, life: 0.35 });
        }
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.15, color: 0x9fe8ff, from: ev.radius * 0.8, to: ev.radius, dur: 0.25, opacity: 0.35 });
        break;
      case 'mark':
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 1.0, color: 0xb07cff, from: 3, to: 0.8, dur: 0.35, opacity: 1 });
        break;
      case 'markPop':
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.6, color: 0xffffff, from: 0.5, to: 4.5, dur: 0.4, opacity: 1 });
        this.flash(this.discGeo(), { x: ev.x, z: ev.z, color: 0x7a3cff, from: 3, to: 3, dur: 0.5, opacity: 0.4 });
        this.burst(ev.x, 1.4, ev.z, { count: 44, color: 0xb07cff, speed: 12, up: 7, size: 1.4, life: 0.6 });
        this.shake = Math.max(this.shake, 0.55);
        break;
      case 'breath': breathFx(this, ev); break; // (2.47.0) what some monsters leave behind (breathfx.js)
      case 'path': pathFx(this, ev); break; // (2.42.0) what each path makes of its class's own skills (pathfx.js)
      case 'dancer': // (2.42.0) the Shadowdancer's shadows: their cuts, and Eclipse (dancerfx.js)
        dancerFx(this, ev);
        if (ev.k === 'eclipse') { const an = ev.ally ? this.allyAnim(ev.hero) : this.heroAnim; if (an) an.move = 'dash'; }
        if (ev.k === 'run' && this.shadowViews) { // the figure that stood there is the one that runs
          let v = null, best = 1.5;
          for (const o of this.shadowViews.values()) { const g = o.model.group.position, d = Math.hypot(g.x - ev.x, g.z - ev.z); if (!o.run && d < best) { best = d; v = o; } }
          if (v) v.run = { t: 0, dur: 0.16, x: ev.x, z: ev.z, x1: ev.x + Math.cos(ev.dir) * ev.len, z1: ev.z + Math.sin(ev.dir) * ev.len, dir: ev.dir };
        }
        break;
      case 'shadowSwap':
        this.burst(ev.fx, 1, ev.fz, { count: 18, color: 0x7a3cff, speed: 5, up: 3, life: 0.4 });
        this.burst(ev.x, 1, ev.z, { count: 18, color: 0xd7b8ff, speed: 5, up: 3, life: 0.4 });
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.5, color: 0xb07cff, from: 2.5, to: 0.6, dur: 0.3, opacity: 1 });
        break;
      case 'shadowSlash': {
        const dir = Math.atan2(ev.tz - ev.z, ev.tx - ev.x);
        const len = Math.hypot(ev.tx - ev.x, ev.tz - ev.z);
        // Veiled knives are thin and quick (they come with every basic attack); a Mirrored Cut is broad.
        this.flash(this.rectGeo(), { x: ev.x, z: ev.z, y: 1.0, dir, color: 0xb07cff, sx: Math.max(1, len), sz: ev.veil ? 0.18 : 0.5, dur: ev.veil ? 0.14 : 0.25, opacity: 0.9 });
        this.burst(ev.tx, 1.2, ev.tz, { count: ev.veil ? 4 : 10, color: 0xd7b8ff, speed: 7, up: 3, life: 0.3 });
        break;
      }
      case 'oathBlade':
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.8, color: 0xc8b8ff, from: 0.6, to: ev.radius, dur: 0.3, opacity: 1 });
        this.burst(ev.x, 1.2, ev.z, { count: 26, color: 0xc8b8ff, speed: 11, up: 3, life: 0.4 });
        break;
      case 'sporeHeal':
        // (0.61.5) Sporeheart bursts: a ring of spores out to 6 m
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.5, color: 0x9fe07a, from: 0.8, to: 6, dur: 0.45, opacity: 0.8 });
        this.burst(ev.x, 1, ev.z, { count: 14 + ev.n * 2, color: 0x9fe07a, speed: 9, up: 3, life: 0.6 });
        break;
      case 'starFeeds':
        this.burst(ev.x, 1.4, ev.z, { count: 18, color: 0x7ff5e1, speed: 6, up: 5, life: 0.5 });
        this.burst(ev.bx, 2.4, ev.bz, { count: 24, color: 0x7ff5e1, speed: 8, up: 4, life: 0.5 });
        break;
      case 'meteorLands':
        this.flash(this.discGeo(), { x: ev.x, z: ev.z, color: 0xff8a3a, from: 1, to: 8, dur: 0.5, opacity: 0.6 });
        this.burst(ev.x, 1, ev.z, { count: 60, color: 0xffb060, speed: 14, up: 9, size: 1.5, life: 0.8 });
        this.shake = Math.max(this.shake, 0.7);
        break;
      case 'nightcut':
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 1, color: 0xff4a5c, from: 0.5, to: ev.radius + 0.5, dur: 0.25, opacity: 1 });
        break;
      case 'galeburst':
        this.burst(ev.x, 1.2, ev.z, { count: 20, color: 0xbff2ff, speed: 9, up: 3, life: 0.4 });
        break;
      case 'thiefCoins':
        this.burst(ev.x, 1.2, ev.z, { count: 8, color: 0xffd27a, speed: 6, up: 6, life: 0.6 });
        break;
      case 'questTwist': // (1.80) a quest's leader or thief arrives, or the thief gets away
        if (ev.what === 'leader' || ev.what === 'thief') {
          this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.2, color: 0xffd27a, from: 3.4, to: 0.6, dur: 0.6, opacity: 1 });
          this.burst(ev.x, 1.2, ev.z, { count: 20, color: 0xfff2c0, speed: 4, up: 4, life: 0.6 });
        } else if (ev.what === 'escaped') {
          this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.5, color: 0xffd27a, from: 0.4, to: 3, dur: 0.4, opacity: 1 });
          this.burst(ev.x, 1, ev.z, { count: 24, color: 0xfff2c0, speed: 7, up: 5, life: 0.5 });
        }
        break;
      case 'thiefEscape':
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.5, color: 0xffd27a, from: 0.4, to: 3, dur: 0.4, opacity: 1 });
        this.burst(ev.x, 1, ev.z, { count: 24, color: 0xfff2c0, speed: 7, up: 5, life: 0.5 });
        break;
      case 'remnantCast':
        this.burst(ev.x, 1.4, ev.z, { count: 14, color: 0xa64bff, speed: 5, up: 4, life: 0.5 });
        break;
      case 'doomImpact':
        this.flash(this.discGeo(), { x: ev.x, z: ev.z, color: COLORS.doom, from: ev.radius, to: ev.radius * 1.3, dur: 0.4, opacity: 0.7 });
        this.burst(ev.x, 1, ev.z, { count: 30, color: 0xd2a0ff, speed: 9, up: 7, size: 1.3, life: 0.6 });
        this.shake = Math.max(this.shake, 0.4);
        break;
      case 'spinTick':
        // Whirlwind (Berserker): a beat of the spin.
        this.heroAnim.spin = 1;
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.6, color: ev.first ? 0xff6a6a : 0xffb0a0, from: ev.radius * 0.5, to: ev.radius, dur: 0.3, opacity: 0.8 });
        this.burst(ev.x, 1, ev.z, { count: 10, color: 0xff7a7a, speed: 9, up: 2, life: 0.3 });
        break;
      case 'reckoning':
        // Reckoning (Bulwark): the stored blows come back.
        this.flash(this.discGeo(), { x: ev.x, z: ev.z, color: 0xffd27a, from: 1, to: 5 + ev.stacks * 0.4, dur: 0.35, opacity: 0.45 });
        this.burst(ev.x, 1.2, ev.z, { count: 10 + ev.stacks * 6, color: 0xffd27a, speed: 10, up: 4, life: 0.45 });
        this.shake = Math.max(this.shake, 0.15 + ev.stacks * 0.05);
        break;
      case 'wardBreak':
        this.burst(ev.x, 1.3, ev.z, { count: 16, color: 0xaadcff, speed: 7, up: 3, life: 0.4 });
        break;
      case 'mender': menderFx(this, ev); menderPathEv(this, ev); break; // sim/mender.js, sim/menderkit.js
      case 'sig': {
        // (1.56) Ley Walk: the body goes under (leyPool, each frame) and comes up where the ground breaks
        if (ev.sig === 'leywalk' && !ev.ally) { if (ev.k === 'sink') this.leySunk = { t: 0, dur: ev.dur || 3, up: 0 }; else if (ev.k === 'erupt' && this.leySunk) this.leySunk.up = 0.001; }
        if (SIG_BEAT[`${ev.sig}:${ev.k}`]) { const an = ev.ally ? this.allyAnim(ev.hero) : this.heroAnim; if (an) an.move = SIG_BEAT[`${ev.sig}:${ev.k}`]; }
        // (1.36) the hero's body plays the cast (the move nearest to it), and render/sigfx.js draws the rest
        if (ev.k === 'cast' || ev.k === 'mark' || ev.k === 'sink' || ev.k === 'gift' || ev.k === 'wind' || (ev.k === 'strike' && (ev.sig === 'anchor' || ev.sig === 'brace' || ev.sig === 'draw' || ev.sig === 'eclipse'))) {
          const an = ev.ally ? this.allyAnim(ev.hero) : this.heroAnim;
          const mv = SIG_MOVE[ev.sig];
          if (an && mv) { an.move = mv; if (mv === 'cone') { an.swing = 0; an.swingDur = 0.2; } }
          // (1.74.24) Quiet Sheath: a flick of the blade to shake it clean (a quick slash), then the hand carries it home
          // to the left hip (rigged.js: stowed while sheatheT lasts) as the wounds wait to open; it stays put away
          // until his next blow draws it
          // (1.74.26) Ko Ko: "sheath Infront his face, with a short light shine when the damage goes out": no flick now; the
          // blade comes up before his face at once and clicks home as the wounds open (rigged.js SAMURAI_HIP paths.face)
          if (an && ev.sig === 'wounds' && ev.k === 'cast') { if (ev.ally) an.move = 'iaiA'; else { an.move = null; an.sheathe = 'on'; an.faceT = 0.4; an.sheatheHold = 1.05; } }
        }
        sigEvent(this, ev, SIG);
        break;
      }
      case 'dragonGuard': {
        // (1.21.3) the dragon takes the blow: a burst of gold and a ring where it caught it
        this.burst(ev.x, 1.3, ev.z, { count: 28, color: 0xffd25a, speed: 8, up: 4, life: 0.6 });
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.5, color: 0xffcf5a, from: 0.6, to: 3.2, dur: 0.45, opacity: 0.95 });
        // (1.35.2) and darts at whoever struck her
        const GD = this.guardDragons && this.guardDragons.get(ev.ally ? ev.hero : 'me');
        if (GD && ev.tx != null) GD.lunge = { t: 0, dur: 0.38, from: GD.at || [ev.x, 1.4, ev.z], to: [ev.tx, 1.1, ev.tz] };
        break;
      }
      case 'closeCall': // (2.78.0) a coin's worth of gold, or the shadow that was struck
        if (ev.kind === 'coin') this.burst(ev.x, 1.5, ev.z, { count: 16, color: 0xffd25a, speed: 6, up: 3, life: 0.45 });
        else { this.burst(ev.sx, 1, ev.sz, { count: 22, color: 0x7a3cff, speed: 6, up: 3, life: 0.5 }); this.burst(ev.x, 1, ev.z, { count: 10, color: 0xd7b8ff, speed: 4, up: 2, life: 0.35 }); }
        break;
      case 'dragonGuardBack':
        this.burst(ev.x, 1.4, ev.z, { count: 12, color: 0xffe08a, speed: 2.5, up: 2.5, life: 0.6 }); // (1.21.3) back
      case 'veil':
        // Veilstep: a swirl of violet as you come out of it.
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.4, color: 0xb07cff, from: 0.5, to: 2.4, dur: 0.35, opacity: 0.9 });
        this.burst(ev.x, 1.1, ev.z, { count: 16, color: 0xd7b8ff, speed: 5, up: 3, life: 0.45 });
        break;
      case 'ambush':
        // Ambush: arriving at its back.
        this.burst(ev.x, 1.1, ev.z, { count: 14, color: 0x2a1840, speed: 6, up: 2, life: 0.4 });
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.3, color: 0xffe27a, from: 1.8, to: 0.5, dur: 0.25, opacity: 0.9 });
        break;
      case 'shatter':
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.9, color: 0xffffff, from: 0.6, to: ev.radius * 1.1, dur: 0.35, opacity: 1 });
        this.flash(this.discGeo(), { x: ev.x, z: ev.z, color: 0x7fd8ff, from: ev.radius, to: ev.radius, dur: 0.45, opacity: 0.35 });
        this.burst(ev.x, 1, ev.z, { count: 40, color: 0xc8f0ff, speed: 11, up: 6, size: 1.4, life: 0.6 });
        this.shake = Math.max(this.shake, 0.35);
        break;
      case 'cloneStrike':
        // (0.81.3) an Ember Clone's blow
        this.flash(this.discGeo(), { x: ev.tx, z: ev.tz, color: 0xff8a2a, from: 0.3, to: ev.last ? 2.6 : 1.3, dur: 0.25, opacity: 0.6 });
        this.burst(ev.tx, 1, ev.tz, { count: ev.last ? 26 : 10, color: 0xffa040, speed: ev.last ? 7 : 4, up: 4, life: 0.45 });
        break;
      case 'iceGuard':
        // (0.72) Glacier Spin: a shell of ice snaps up round you
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.6, color: 0xdff6ff, from: 0.8, to: ev.radius, dur: 0.3, opacity: 1 });
        this.burst(ev.x, 1.1, ev.z, { count: 26, color: 0xc8f0ff, speed: 7, up: 4, life: 0.5 });
        break;
      case 'bloodOath':
      case 'bloodCost':
        // (0.72) an Oath taken: a red burst and a ring of blood at your feet
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.1, color: 0xff2a3a, from: 0.6, to: 4.2, dur: 0.5, opacity: 0.95 });
        this.burst(ev.x, 1.2, ev.z, { count: 34, color: 0xff2a3a, speed: 8, up: 6, life: 0.6, size: 1.2 });
        this.shake = Math.max(this.shake, 0.3);
        break;
      case 'deathMark': {
        // (0.72) Death Mark (Eternal): a black-red ring snaps shut on the boss
        const tgt = world.enemies.find((e) => e.id === ev.id);
        const r = tgt ? tgt.def.radius || 1.5 : 1.5;
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 1.2, color: 0xff1030, from: r * 3, to: r * 0.8, dur: 0.3, opacity: 1 });
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.1, color: 0xffffff, from: r, to: r * 2.6, dur: 0.4, opacity: 0.8 });
        this.burst(ev.x, 1.6, ev.z, { count: 26, color: 0xff3d4f, speed: 10, up: 5, life: 0.5 });
        this.shake = Math.max(this.shake, 0.4);
        break;
      }
      case 'eternalDrop':
        // (0.72) an Eternal: a pillar of white and red light where the Granted fell
        this.flash(this.discGeo(), { x: ev.x, z: ev.z, color: 0xffffff, from: 0.5, to: 6, dur: 0.9, opacity: 0.85 });
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.2, color: 0xff3d4f, from: 1, to: 9, dur: 1.2, opacity: 1 });
        for (let i = 0; i < 6; i++) this.later(i * 0.12, () => this.burst(ev.x, 1 + i * 1.4, ev.z, { count: 24, color: i % 2 ? 0xff3d4f : 0xffffff, speed: 4, up: 14, life: 0.9, size: 1.5 }));
        this.shake = Math.max(this.shake, 0.6);
        break;
      case 'bloodied':
        if (ev.on) this.burst(ev.x, 1.2, ev.z, { count: 26, color: 0xff3344, speed: 6, up: 5, life: 0.5 });
        break;
      case 'zoneLoose':
        // (0.50) Arrow Storm leaves the string: a sheaf of arrows climbs from the archer;
        // (0.51) Skyfall: the first of them land together, a ring of light where they pin
        this.burst(ev.x, 2.2, ev.z, { count: 16, color: 0xfff0b0, speed: 3, up: 22, life: 0.5 });
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 1.0, color: 0xfff0b0, from: 0.6, to: 2.2, dur: 0.25, opacity: 0.8 });
        if (ev.tx != null) {
          this.flash(this.discGeo(), { x: ev.tx, z: ev.tz, color: 0xffe3a0, from: 0.5, to: ev.radius || 5, dur: 0.35, opacity: 0.6 });
          this.burst(ev.tx, 1.2, ev.tz, { count: 30, color: 0xfff0b0, speed: 7, up: 3, life: 0.45 });
          this.shake = Math.max(this.shake, 0.25);
        }
        break;
      case 'zoneTick':
        for (let n = 0; n < 7; n++) {
          const a = Math.random() * 6.283;
          const r = Math.sqrt(Math.random()) * ev.radius;
          this.burst(ev.x + Math.cos(a) * r, 0.2, ev.z + Math.sin(a) * r, { count: 3, color: 0xfff0b0, speed: 2, up: 5, life: 0.35 });
        }
        break;
      case 'air': { // (2.13.0) launched (dust kicked up) or slammed down (a ring where it lands): sim/juggle.js
        if (ev.thud) { this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.1, color: 0xe8d6b0, from: 0.6, to: 2.8, dur: 0.35, opacity: 0.85 }); this.burst(ev.x, 0.3, ev.z, { count: 16, color: 0xcbb994, speed: 7, up: 4, size: 1.3, life: 0.5 }); this.shake = Math.max(this.shake || 0, 0.35); }
        else if (ev.launch) this.burst(ev.x, 0.2, ev.z, { count: 10, color: 0xcbb994, speed: 3, up: 9, size: 1.1, life: 0.45 });
        break;
      }
      case 'impact': {
        // Skyfall lands hard; its aftershock and the Retribution shockwave are lighter.
        if (ev.kind === 'alight') { PATH_CAST.alight(this, ev); this.shake = Math.max(this.shake || 0, 0.2); break; }
        if (ev.kind === 'shieldslam') { slamFx(this, ev); break; } // (2.80.0) shieldfx.js
        const big = ev.kind === 'skyfall';
        const tint = ev.kind === 'retribution' ? COLORS.immortal : ev.kind === 'aftershock' ? 0xffe2a0 : ev.kind === 'starfall' ? 0xfff0a0 : ev.kind === 'leyfall' ? 0xa98cff : ev.kind === 'cinderfall' ? 0xff7a2a : 0x7fd8ff;
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, color: 0xffffff, from: 1, to: ev.radius * 1.15, dur: 0.45, opacity: 1 });
        this.flash(this.discGeo(), { x: ev.x, z: ev.z, color: tint, from: ev.radius, to: ev.radius, dur: 0.5, opacity: big ? 0.45 : 0.3 });
        this.burst(ev.x, 0.3, ev.z, { count: big ? 46 : 24, color: tint, speed: big ? 13 : 9, up: big ? 9 : 6, size: 1.5, life: 0.7 });
        if (ev.kind === 'retribution' || ev.kind === 'aftershock' || ev.kind === 'starfall' || ev.kind === 'leyfall' || ev.kind === 'cinderfall') {
          // (1.68) Ko Ko: "immortal gear should have more non-drawn effects". The painted marks and the effect system's
          // own impact, in the gear's light: a sun burnt into the ground, cracked stone, scorched earth.
          try {
            const k = ev.kind;
            this.vfx.decal({ x: ev.x, z: ev.z, kind: k === 'cinderfall' ? 'scorch' : k === 'aftershock' ? 'crack' : k === 'leyfall' ? 'rune' : 'sun', size: ev.radius * 2.3, color: tint, dur: 1.4, spin: k === 'starfall' || k === 'retribution' ? 0.7 : 0 });
            this.vfx.impact({ x: ev.x, z: ev.z, radius: ev.radius, color: tint, color2: k === 'cinderfall' ? 0xff3a10 : k === 'leyfall' ? 0x5a2aff : 0xffffff, kind: k === 'cinderfall' ? 'scorch' : 'crack', dust: k !== 'starfall' });
          } catch { /* an effect is never worth a frame */ }
        }
        if (big) {
          // the slam: a wide, slower shockwave along the ground and a column of light
          this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.1, color: tint, from: ev.radius * 0.5, to: ev.radius * 1.7, dur: 0.7, opacity: 0.6 });
          this.burst(ev.x, 0.5, ev.z, { count: 20, color: 0xffffff, speed: 3, up: 14, size: 1.2, life: 0.55, gravity: 0 });
        }
        this.shake = Math.max(this.shake, big ? 0.7 : 0.4);
        break;
      }
      case 'slowStart':
        this.flash(this.ringGeo(), { x: p.x, z: p.z, y: 0.1, color: COLORS.parry, from: 2, to: 26, dur: 0.9, opacity: 0.7 });
        break;
      case 'perfectDodge':
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 1.0, color: COLORS.parry, from: 0.5, to: 3.2, dur: 0.3, opacity: 1 });
        this.burst(ev.x, 1, ev.z, { count: 20, color: COLORS.parry, speed: 8, up: 4, life: 0.45 });
        break;
      case 'smoulder':
        this.flash(this.discGeo(), { x: ev.x, z: ev.z, color: 0xff6a1a, from: 0.5, to: ev.radius, dur: 0.35, opacity: 0.7 });
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.3, color: 0xffb060, from: ev.radius * 0.6, to: ev.radius * 1.1, dur: 0.4, opacity: 0.9 });
        this.burst(ev.x, 0.6, ev.z, { count: 30, color: 0xff8a3a, speed: 7, up: 6, life: 0.6 });
        this.shake = Math.max(this.shake, 0.2);
        break;
      case 'emberTick':
        for (let n = 0; n < 8; n++) {
          const a = Math.random() * 6.283;
          const r = Math.sqrt(Math.random()) * ev.radius;
          this.burst(ev.x + Math.cos(a) * r, 0.2, ev.z + Math.sin(a) * r, { count: 2, color: Math.random() < 0.5 ? 0xff7a2a : 0xffc060, speed: 1.5, up: 4, gravity: -2, life: 0.6 });
        }
        break;
      case 'proclaim':
        // The Herald reads a line: a ring of light from the court (0.40)
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.2, color: 0xffe2a0, from: 1, to: 9, dur: 0.8, opacity: 0.8 });
        this.burst(ev.x, 3, ev.z, { count: 20, color: 0xfff2c0, speed: 4, up: 6, life: 0.8 });
        break;
      case 'askerOffer':
        // The Asker stops and asks (0.40)
        this.flash(this.discGeo(), { x: ev.x, z: ev.z, color: 0xffd27a, from: 2, to: 12, dur: 1.2, opacity: 0.35 });
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.15, color: 0xfff2c0, from: 12, to: 2, dur: 1.0, opacity: 0.9 });
        this.burst(ev.x, 3.5, ev.z, { count: 40, color: 0xfff2c0, speed: 6, up: 4, life: 1.0, gravity: 0 });
        break;
      case 'askerGranted':
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.2, color: 0xffd27a, from: 3, to: 0.6, dur: 0.6, opacity: 1 });
        this.burst(ev.x, 1.4, ev.z, { count: 24, color: 0xffd27a, speed: 3, up: 6, life: 0.8 });
        break;
      case 'askerLast':
        this.flash(this.discGeo(), { x: ev.x, z: ev.z, color: ev.grown ? 0xffa040 : 0xfff2c0, from: 1, to: 16, dur: 1.0, opacity: 0.4 });
        this.shake = Math.max(this.shake, 0.5);
        break;
      case 'wished': {
        // A Wishling gives an enemy what it wants (0.39): a thread of gold, a ring round the one it chose.
        const dir = Math.atan2(ev.tz - ev.z, ev.tx - ev.x);
        this.flash(this.rectGeo(), { x: ev.x, z: ev.z, y: 1.1, dir, color: 0xffd27a, sx: Math.hypot(ev.tx - ev.x, ev.tz - ev.z), sz: 0.22, dur: 0.45, opacity: 0.9 });
        this.flash(this.ringGeo(), { x: ev.tx, z: ev.tz, y: 0.2, color: 0xffd27a, from: 0.6, to: 1.8, dur: 0.6, opacity: 0.9 });
        this.burst(ev.tx, 1.4, ev.tz, { count: 14, color: 0xffe8a8, speed: 4, up: 5, life: 0.6 });
        break;
      }
      case 'burnSpread': {
        const dir = Math.atan2(ev.tz - ev.z, ev.tx - ev.x);
        this.flash(this.rectGeo(), { x: ev.x, z: ev.z, y: 1.0, dir, color: 0xff7a2a, sx: Math.hypot(ev.tx - ev.x, ev.tz - ev.z), sz: 0.35, dur: 0.3, opacity: 0.9 });
        this.burst(ev.tx, 1.2, ev.tz, { count: 12, color: 0xff8a3a, speed: 5, up: 4, life: 0.45 });
        break;
      }
      case 'wallRise':
        // (0.56.3) it erupts out of the ground: a hard line of ice, spray along its length
        this.flash(this.rectGeo(), { x: ev.x - Math.cos(ev.rot) * ev.hw, z: ev.z - Math.sin(ev.rot) * ev.hw, y: 0.1, dir: ev.rot, color: 0xbff2ff, sx: ev.hw * 2, sz: 3.2, dur: 0.35, opacity: 0.7 });
        for (let n = -4; n <= 4; n++) {
          const k = (n / 4) * ev.hw;
          this.burst(ev.x + Math.cos(ev.rot) * k, 0.3, ev.z + Math.sin(ev.rot) * k, { count: 7, color: n % 2 ? 0xdff6ff : 0x9fe6ff, speed: 5, up: 9, life: 0.6, size: 1.3 });
        }
        this.shake = Math.max(this.shake, 0.45);
        break;
      case 'wallShatter':
        for (let n = -4; n <= 4; n++) {
          const k = (n / 4) * ev.hw;
          this.burst(ev.x + Math.cos(ev.rot) * k, 1, ev.z + Math.sin(ev.rot) * k, { count: 10, color: 0xc8f0ff, speed: 9, up: 6, size: 1.3, life: 0.6 });
        }
        this.shake = Math.max(this.shake, 0.4);
        break;
      case 'motes':
        this.burst(ev.x, 1.2, ev.z, { count: 20, color: 0xfff3b0, speed: 6, up: 3, life: 0.4 });
        break;
      case 'cageRise': {
        // (1.10.3) a ring of stone bursting up round you: shards with a glow at the foot, rising fast, a shake
        const col = FX_COLOR[ev.fx] || 0xd8c8a8;
        const g = new THREE.Group();
        const stone = new THREE.MeshStandardMaterial({ color: 0x3a3540, roughness: 0.8, emissive: col, emissiveIntensity: 0.25, flatShading: true });
        const geo = new THREE.ConeGeometry(0.62, 3.2, 5);
        for (let i = 0; i < ev.n; i++) {
          const a = (i / ev.n) * Math.PI * 2;
          const m = new THREE.Mesh(geo, stone);
          m.position.set(ev.x + Math.cos(a) * ev.r, -1.6, ev.z + Math.sin(a) * ev.r);
          m.rotation.set((Math.random() - 0.5) * 0.25, Math.random() * 6, (Math.random() - 0.5) * 0.25);
          m.castShadow = true;
          m.userData.h = 1.2 + Math.random() * 0.5;
          g.add(m);
        }
        const rim = new THREE.Mesh(this.ringGeo(), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending }));
        rim.position.set(ev.x, 0.06, ev.z);
        rim.scale.setScalar(ev.r);
        g.add(rim);
        this.scene.add(g);
        (this.cageViews || (this.cageViews = [])).push({ g, t: 0, hold: ev.hold || 2.4, fall: false, x: ev.x, z: ev.z });
        for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; this.burst(ev.x + Math.cos(a) * ev.r, 0.3, ev.z + Math.sin(a) * ev.r, { count: 5, color: col, speed: 4, up: 8, life: 0.5 }); }
        this.shake = Math.max(this.shake, 0.55);
        break;
      }
      case 'cageFall':
        for (const cv of this.cageViews || []) if (Math.hypot(cv.x - ev.x, cv.z - ev.z) < 0.5) cv.fall = true;
        break;
      case 'starBolt': {
        const dir = Math.atan2(ev.tz - ev.z, ev.tx - ev.x);
        this.flash(this.rectGeo(), { x: ev.x, z: ev.z, y: 1.2, dir, color: COLORS.immortal, sx: Math.hypot(ev.tx - ev.x, ev.tz - ev.z), sz: 0.45, dur: 0.3, opacity: 1 });
        this.burst(ev.tx, 1.2, ev.tz, { count: 18, color: COLORS.immortal, speed: 8, up: 4, life: 0.4 });
        try { // (1.68) a painted streak of starlight, and a sun where it strikes
          this.vfx.slash({ x0: ev.x, z0: ev.z, x1: ev.tx, z1: ev.tz, y: 1.2, width: 0.7, color: 0xffffff, color2: COLORS.immortal, dur: 0.35, draw: 0.12 });
          this.vfx.decal({ x: ev.tx, z: ev.tz, kind: 'sun', size: 2.6, color: COLORS.immortal, dur: 0.8, spin: 1.2 });
        } catch { /* never worth a frame */ }
        break;
      }
      case 'empowered':
        this.burst(ev.x, 1.2, ev.z, { count: 12, color: 0xffd27a, speed: 4, up: 3, life: 0.35 });
        break;
      case 'qStep': // (2.7.0) Q's string (sim/qstring.js): the finisher is next, a glint in the hand that says so
        if (ev.next === 3 && !ev.ally) this.burst(ev.x, 1.4, ev.z, { count: 8, color: 0xfff0c0, speed: 2.4, up: 2.6, life: 0.3, size: 0.8 });
        break;
      case 'lightning': {
        if (ev.small) {
          // Stormcaller (Warrior): one bolt per enemy hit, so keep each light.
          const b = this.flash(this.geo('bolt', () => new THREE.CylinderGeometry(0.25, 0.1, 16, 5, 1, true).translate(0, 8, 0)), { x: ev.x, z: ev.z, y: 0, color: COLORS.immortal, dur: 0.22, opacity: 0.9 });
          b.rotation.y = Math.random() * 3;
          this.burst(ev.x, 0.5, ev.z, { count: 8, color: COLORS.immortal, speed: 6, up: 5, life: 0.35 });
          this.shake = Math.max(this.shake, 0.15);
          break;
        }
        const bolt = this.flash(this.geo('bolt', () => new THREE.CylinderGeometry(0.25, 0.1, 16, 5, 1, true).translate(0, 8, 0)), { x: ev.x, z: ev.z, y: 0, color: COLORS.immortal, dur: 0.28, opacity: 1 });
        bolt.rotation.y = Math.random() * 3;
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, color: COLORS.immortal, from: 0.5, to: 3.3, dur: 0.35, opacity: 1 });
        try { this.vfx.decal({ x: ev.x, z: ev.z, kind: 'crack', size: 5.5, color: COLORS.immortal, dur: 1.6 }); this.vfx.impact({ x: ev.x, z: ev.z, radius: 3.3, color: COLORS.immortal, color2: 0xffffff, kind: 'crack', dust: true }); } catch { /* (1.68) the ground it struck, cracked and lit */ }
        this.burst(ev.x, 0.5, ev.z, { count: 26, color: COLORS.immortal, speed: 10, up: 8, life: 0.5 });
        this.shake = Math.max(this.shake, 0.35);
        break;
      }
      case 'undying':
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, color: COLORS.immortal, from: 0.5, to: 7, dur: 0.8, opacity: 1 });
        try { this.vfx.dome({ x: ev.x, z: ev.z, radius: 4.5, dur: 1.6, color: COLORS.immortal }); this.vfx.decal({ x: ev.x, z: ev.z, kind: 'sun', size: 10, color: COLORS.immortal, dur: 2.2, spin: 0.5 }); } catch { /* (1.68) Undying: a dome of gold over a turning sun */ }
        this.burst(ev.x, 0.5, ev.z, { count: 50, color: COLORS.immortal, speed: 5, up: 12, gravity: 5, life: 1 });
        break;
      case 'rankUp':
      case 'augmentTaken':
        this.flash(this.ringGeo(), { x: p.x, z: p.z, color: 0xffe2a0, from: 0.5, to: 4, dur: 0.6, opacity: 0.9 });
        this.burst(p.x, 0.4, p.z, { count: 24, color: 0xffe2a0, speed: 3, up: 10, gravity: 6, life: 0.8 });
        break;
      case 'damage':
        if (ev.who === 'player' && !ev.ally && !ev.dot && ev.amount > 0) this.heroBlow = Math.max(this.heroBlow || 0, 1 + Math.min(1, (ev.amount / Math.max(1, (p.stats && p.stats.maxHp) || 1)) / 0.15));
        if (ev.who === 'enemy' && !ev.dot && !ev.ally && !ev.troop && (!ev.basic || ev.crit)) {
          // (2.7.0) every blow of yours has weight. (2.27) It is held when it arrives, as drawn, not when the rules deal it (landBlows);
          // and a big skill (one with a long cast, or R) is held a frame longer than a quick one's crit.
          const big = !ev.basic && !p.casting && this.time < (this.bigUntil || 0), want = ev.heavy ? 0.075 : big ? 0.066 : ev.crit ? 0.05 : 0.032;
          const B = this.blowWant || (this.blowWant = { secs: 0, big: false, x: 0, z: 0, n: 0, kill: false });
          B.secs = Math.max(B.secs, want); B.big = B.big || !!(ev.heavy || ev.crit || big); B.x += ev.x - p.x; B.z += ev.z - p.z; B.n++;
          const hitE = world.enemies.find((e) => e.id === ev.id); if (!hitE || hitE.dead || hitE.hp <= 0) B.kill = true;
        }
        if (ev.who === 'enemy') {
          // (2.21.0) a pack struck together: the first blows of each moment throw their sparks and flash; the rest a spark
          // or two (a Whirlwind through ten enemies was several hundred pale sparks a second: a white cloud over the fight)
          const hitNow = this.time, hitLog = this.hitLog || (this.hitLog = []);
          while (hitLog.length && hitNow - hitLog[0] > 0.12) hitLog.shift();
          const hitRoom = hitLog.length < 2;
          { const struck = this.views.get(ev.id); // how hard, for its body (syncEnemies): the hardest blow of the moment; a burn's tick is none
            if (struck) { struck.by = ev.ally ? this.allyAt(ev.hero) : null; if (ev.dot) struck.blowDot = true; else { struck.blowDot = false; struck.blow = Math.max(struck.blow || 0, ev.heavy || (!ev.basic && !ev.ally && this.time < (this.bigUntil || 0)) ? 2 : ev.crit ? 1.75 : ev.basic ? 1 : 1.25); } } }
          if (ev.dot || ev.stunned || !this.vfx) this.burst(ev.x, 1.1, ev.z, { count: hitRoom && !ev.dot ? (ev.crit ? 12 : 6) : 2, color: ev.stunned ? 0xffe27a : 0xffb3a0, speed: 5, up: 3 });
          // (2.21.0) Ko Ko, 23 December 2026: "there is no hit effects and the mobs seem to just die from nothing". The six
          // small sparks above cannot be seen from the game's camera: a blow now flashes where it lands (white into the
          // blow's own colour: warm for steel, pale blue for a spell), with a star turning in it and sparks thrown off a
          // skill's. Not for damage over time (a burn ticking is not a blow).
          if (!ev.dot && this.vfx) {
            // (a pack struck together: the first few blows of each moment flash; the rest keep their sparks. Ten stars
            // on ten enemies at once was one white blot.)
            if (hitRoom && ev.ally) { // (your own: strikeLine, line by line)
              hitLog.push(hitNow);
              // (2.38.0) and each path's blow in its own way (hitfx.js), thrown on from where it came
              const from = ev.ally ? this.allyAt(ev.hero) : p, dir = from ? Math.atan2(ev.z - from.z, ev.x - from.x) : 0, F0 = p.form && p.form.id;
              const who = ev.ally ? (from && from.spec) || null : F0 === 'shadowdancer' || F0 === 'frostbinder' ? (F0 === 'shadowdancer' ? 'samurai' : F0) : p.spec;
              landBlow(this.vfx, who, ev.ally ? null : world.cls, { x: ev.x, y: 1.15, z: ev.z, dir, crit: !!ev.crit, heavy: !!ev.heavy, basic: !!ev.basic, room: hitLog.length < 2 });
            }
          }
          if (!ev.dot && this.eformOn && this.eformOn.has(ev.ally ? ev.hero : 'me')) this.burst(ev.x, 1.2, ev.z, { count: ev.crit ? 7 : 4, color: 0xffe9a8, speed: 2.2, up: 5, gravity: 0.6, life: 0.55, size: 0.45 }); // (1.33) the Eternal's gold in every hit
          if (ev.crit && !ev.dot) {
            // (0.72) a crit lands: a quick white ring where it hit. (0.72.1) Not on a boss: in a long
            // fight the rings and shakes piled up over its own warnings.
            const tgt = world.enemies.find((e) => e.id === ev.id);
            if (!(tgt && tgt.def.boss)) {
              // (2.21.0) the ring is gone: at level 200 most blows are crits, and a pack struck together wore a hoop
              // each. The blow's own flash above is larger for a crit; the shake stays.
              this.shake = Math.max(this.shake, 0.15);
            }
          }
        } else {
          this.burst(ev.x, 1.2, ev.z, { count: 10, color: 0xff4a55, speed: 6, up: 4 });
          this.shake = Math.max(this.shake, 0.3);
        }
        break;
      case 'parryStart':
        this.flash(this.ringGeo(), { x: p.x, z: p.z, color: COLORS.parry, from: 1.6, to: 1.2, dur: 0.2, opacity: 0.5 });
        if (this.heroAnim && !p.dash && !p.leap) this.heroAnim.move = 'guard'; // (1.79) a sword body raises its guard (UAL2's Sword_Block)
        if (this.phoenixOn && this.phoenix) {
          // (1.16.8) the Phoenix guards too, where you can see it: its wings flare and a ring of light round it
          const g = this.phoenix.group.position;
          this.phoenix.act('guard'); // (2.91.0) wings shut in front of it
          this.flash(this.ringGeo(), { x: g.x, z: g.z, y: g.y, color: COLORS.parry, from: 3.6, to: 2.6, dur: 0.3, opacity: 0.8 });
        }
        break;
      case 'parry': {
        const big = ev.perfect;
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 1.0, color: 0xffffff, from: 0.6, to: big ? 5.5 : 3.6, dur: big ? 0.45 : 0.32, opacity: 1 });
        if (big) this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.1, color: COLORS.parry, from: 1, to: 8, dur: 0.6, opacity: 0.8 });
        this.burst(ev.x + Math.cos(p.facing) * 0.9, 1.3, ev.z + Math.sin(p.facing) * 0.9, { count: big ? 40 : 22, color: big ? 0xffffff : COLORS.parry, speed: big ? 13 : 9, up: 5, size: 1.2, life: 0.45 });
        this.shake = Math.max(this.shake, big ? 0.45 : 0.25);
        this.hero.parts.guardMat.opacity = 1;
        if (this.phoenixOn && this.phoenix) {
          const g = this.phoenix.group.position;
          this.flash(this.ringGeo(), { x: g.x, z: g.z, y: g.y, color: 0xffffff, from: 1, to: big ? 7 : 5, dur: big ? 0.45 : 0.32, opacity: 1 });
          this.phoenix.flap(1.4);
        }
        break;
      }
      case 'stagger':
        this.burst(ev.x, 1.6, ev.z, { count: 16, color: 0xffe27a, speed: 6, up: 6 });
        break;
      case 'way': // (2.77.4) in at one end, out at the other
        for (const [x, z] of [[ev.fx, ev.fz], [ev.x, ev.z]]) { this.vfx.ring({ x, z, y: 0.3, r0: 0.3, r1: 2.4, color: 0xd8fbff, dur: 0.35, thick: 0.14 }); this.vfx.emit({ x, y: 0.4, z, n: 18, frame: 2, color: 0xffffff, color2: 0x8fe0f0, size: 0.5, life: 0.6, speed: 2, up: 6, stretch: 1.6 }); }
        break;
      case 'dodge':
        if (ev.guard && this.vfx) { // (2.77.3) X is up: the blow breaks on the shell, on the side it came from
          const a = ev.sx != null ? Math.atan2(ev.sz - ev.z, ev.sx - ev.x) : Math.random() * 6.28, x = ev.x + Math.cos(a) * 1.7, z = ev.z + Math.sin(a) * 1.7, V = this.vfx;
          V.ring({ x: ev.x, z: ev.z, y: 1.1, r0: 1.7, r1: 2.5, color: 0xffffff, dur: 0.22, thick: 0.12 }); V.fan({ x: ev.x, z: ev.z, y: 1.1, dir: a, angle: 1.5, inner: 0.82, r0: 1.7, r1: 2.3, color: 0xffffff, dur: 0.25, alpha: 0.9 });
          this.burst(x, 1.2, z, { count: 9, color: 0xffffff, speed: 7, up: 3 }); break;
        }
        this.burst(ev.x, 1, ev.z, { count: 6, color: 0x9fe8ff, speed: 3, up: 2 });
        break;
      case 'starImpact':
        this.flash(this.discGeo(), { x: ev.x, z: ev.z, color: FX_COLOR[ev.fx] || 0xbff2ff, from: 0.4, to: ev.radius, dur: 0.3, opacity: 0.85 });
        this.burst(ev.x, 0.6, ev.z, { count: 22, color: FX_COLOR[ev.fx] || 0xe6fbff, speed: 9, up: 7, life: 0.55 });
        this.shake = Math.max(this.shake, 0.25);
        break;
      case 'blink': {
        // a Storm Wraith steps through the air
        this.burst(ev.x, 1.2, ev.z, { count: 14, color: FX_COLOR[ev.fx] || FX_COLOR.storm, speed: 4, up: 3, life: 0.4 });
        this.burst(ev.tx, 1.2, ev.tz, { count: 14, color: FX_COLOR[ev.fx] || FX_COLOR.storm, speed: 4, up: 3, life: 0.4 });
        const v = this.views.get(ev.id);
        if (v) v.model.group.position.set(ev.tx, v.model.group.position.y, ev.tz);
        break;
      }
      case 'enemyHeal':
        this.burst(ev.x, 1.5, ev.z, { count: 20, color: 0x9fe07a, speed: 2, up: 6, gravity: 2, life: 0.9 });
        break;
      case 'bossLeap':
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.3, color: 0xffe8c0, from: 0.8, to: ev.radius * 1.4, dur: 0.4, opacity: 0.9 });
        this.burst(ev.x, 0.4, ev.z, { count: 30, color: 0xb8a68a, speed: 8, up: 4, life: 0.6 });
        this.shake = Math.max(this.shake, 0.45);
        break;
      // (2.16.0) Bossing 2.0: a Break shatters its guard (gold shards, a ring breaking outward); a mechanic's start and end
      case 'bossFall':
        // (2.16.0) the last blow on a boss: the world holds its breath a moment longer than any hit (on screen only)
        if (!this.calmHits) this.hitStop = Math.max(this.hitStop || 0, 0.55);
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.6, color: 0xfff2c0, from: 1, to: 18, dur: 1.1, opacity: 1 });
        this.burst(ev.x, 3, ev.z, { count: 120, color: 0xffe08a, speed: 14, up: 9, gravity: 9, life: 1.6 });
        this.shake = Math.max(this.shake, 1.0);
        break;
      case 'bossBreak':
        this.hitPause(0.12, true);
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.6, color: 0xffd24a, from: 1.5, to: 9, dur: 0.6, opacity: 1 });
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.4, color: 0xfff2b0, from: 0.5, to: 5, dur: 0.45, opacity: 0.9 });
        this.burst(ev.x, 3, ev.z, { count: 70, color: 0xffd24a, speed: 11, up: 7, gravity: 14, life: 1.0 });
        this.burst(ev.x, 2, ev.z, { count: 30, color: 0xffffff, speed: 7, up: 5, gravity: 10, life: 0.7 });
        this.shake = Math.max(this.shake, 0.7);
        break;
      case 'mechStart':
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.5, color: ev.kind === 'haven' ? 0xbfe2ff : ev.kind === 'ward' ? 0xffe9a8 : 0xff8a5a, from: 1, to: 12, dur: 0.9, opacity: 0.9 });
        if (ev.kind === 'haven') this.burst(ev.sx, 2.5, ev.sz, { count: 50, color: 0xe6f4ff, speed: 3, up: 8, gravity: -2, life: 1.6 });
        this.shake = Math.max(this.shake, 0.4);
        break;
      case 'mechEnd':
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.5, color: ev.ok ? 0xffd24a : 0xff3a3a, from: 2, to: ev.ok ? 10 : 22, dur: 0.7, opacity: 1 });
        if (!ev.ok) this.shake = Math.max(this.shake, 1.1);
        break;
      case 'bossShift': { // (2.16.8) a boss stops to change: a ring gathers in, a column of light, the ground shakes
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.4, color: 0xffe3a0, from: 14, to: 2, dur: 1.2, opacity: 0.9 });
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.6, color: 0xffffff, from: 9, to: 1, dur: 2.2, opacity: 0.6 });
        this.burst(ev.x, 1.5, ev.z, { count: 50, color: 0xffe3a0, speed: 4, up: 9, gravity: -2, life: 2.4 });
        this.shake = Math.max(this.shake, 0.35);
        this.hitStop = Math.max(this.hitStop || 0, 0.12);
        break;
      }
      case 'bossPhase2':
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.5, color: ev.skipped > 0 ? 0xffd24a : 0xff7a4a, from: 1, to: 16, dur: 0.8, opacity: 1 });
        this.burst(ev.x, 2.5, ev.z, { count: ev.skipped > 0 ? 90 : 50, color: ev.skipped > 0 ? 0xffe9a8 : 0xffb08a, speed: 12, up: 6, gravity: 0, life: 0.9 });
        this.shake = Math.max(this.shake, ev.skipped > 0 ? 0.8 : 0.5);
        break;
      case 'bossPhase':
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.5, color: 0x7ff5e1, from: 1, to: 16, dur: 0.8, opacity: 1 });
        this.burst(ev.x, 2.5, ev.z, { count: 60, color: 0xbff2ff, speed: 12, up: 6, gravity: 0, life: 0.9 });
        this.shake = Math.max(this.shake, 0.6);
        break;
      // (2.39.0) the bosses' dances (sim/dance.js): the body, what lands, and the after-images
      case 'danceMove': {
        const v = this.views.get(ev.id);
        if (v) {
          if (v.rig && v.rig.dance) v.rig.dance(ev.clip, ev.lands);
          v.hop = ev.high > 0 ? { h: ev.high, begin: Math.max(0, ev.lands - ev.over), over: ev.over, t: 0 } : v.hop;
          if (ev.lands > 0.6 && v.model) bossGather(this, v.model.group.position.x, v.model.group.position.z, ev.fx, ev.lands);
          if (ev.ghost) this.danceTrail = { id: ev.id, clip: ev.clip, fx: ev.fx };
        }
        break;
      }
      case 'danceBlow': {
        const v = this.views.get(ev.id);
        bossBlow(this, ev, () => { const o = this.views.get(ev.id); return o && o.model ? { x: o.model.group.position.x, z: o.model.group.position.z } : null; });
        if (v) v.strikeT = 0.25;
        break;
      }
      case 'danceGhost': this.bossGhost(ev, world); break;
      case 'danceEnd': { const v = this.views.get(ev.id); if (v) { v.hop = null; if (ev.broken && v.rig && v.rig.danceStop) v.rig.danceStop(); } break; }
      case 'strike': {
        const v = this.views.get(ev.id);
        if (v) v.strikeT = 0.25;
        const color = ev.parryable ? 0xffe8c0 : COLORS.danger;
        const tint = FX_COLOR[ev.fx];
        if (ev.shape === 'arc') this.flash(this.sectorGeo(ev.angle, 0.3), { x: ev.x, z: ev.z, y: 0.8, dir: ev.dir, color: tint && !ev.parryable ? tint : color, from: ev.range * 0.75, to: ev.range, dur: 0.22, opacity: 0.7 });
        else if (ev.shape === 'ring') {
          // a ring that breaks outward, safe in its middle (0.44)
          this.flash(this.sectorGeo(6.283, Math.max(0.05, ev.inner / ev.radius)), { x: ev.x, z: ev.z, y: 0.1, color: tint || color, from: ev.radius, to: ev.radius * 1.04, dur: 0.35, opacity: 0.75 });
          this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.3, color: tint || color, from: ev.inner, to: ev.radius * 1.15, dur: 0.4, opacity: 0.9 });
          for (let i = 0; i < 18; i++) {
            const a = (i / 18) * Math.PI * 2, r = (ev.inner + ev.radius) / 2;
            this.burst(ev.x + Math.cos(a) * r, 0.4, ev.z + Math.sin(a) * r, { count: 2, color: tint || 0xc9b9a0, speed: 3, up: 4, life: 0.5 });
          }
          this.shake = Math.max(this.shake, 0.35);
        } else if (ev.shape === 'beam') {
          // a still line of force: the Warden's gate, the Herald's decree, the Unmade's cross
          this.flash(this.rectGeo(), { x: ev.x, z: ev.z, y: 0.12, dir: ev.dir, color: tint || color, sx: ev.length, sz: ev.width, from: 1, to: 1, dur: 0.35, opacity: 0.8 });
          this.flash(this.rectGeo(), { x: ev.x, z: ev.z, y: 0.5, dir: ev.dir, color: 0xffffff, sx: ev.length, sz: ev.width * 0.35, from: 1, to: 1, dur: 0.18, opacity: 0.7 });
          for (let i = 0; i < 10; i++) {
            const k = (i + 0.5) / 10 * ev.length;
            this.burst(ev.x + Math.cos(ev.dir) * k, 0.4, ev.z + Math.sin(ev.dir) * k, { count: 2, color: tint || 0xffe8c0, speed: 2.5, up: 5, life: 0.45 });
          }
          this.shake = Math.max(this.shake, 0.3);
        }
        else if (ev.shape === 'circle') {
          this.flash(this.discGeo(), { x: ev.x, z: ev.z, color, from: ev.radius, to: ev.radius, dur: 0.3, opacity: 0.55 });
          this.flash(this.ringGeo(), { x: ev.x, z: ev.z, color, from: ev.radius * 0.5, to: ev.radius * 1.1, dur: 0.35, opacity: 0.9 });
          this.burst(ev.x, 0.2, ev.z, { count: 18, color: 0xc9b9a0, speed: ev.radius * 2, up: 5, life: 0.6 });
          this.shake = Math.max(this.shake, ev.radius > 5 ? 0.6 : 0.3);
        }
        break;
      }
      case 'spawn':
        // (2.48.0) a hole of turning light, not a black plate in a purple hoop; only near enough to be seen
        if (this.vfx) { const who = world.enemies.find((e) => e.id === ev.id), big = !!(who && who.def.boss); if (!this.hero || Math.hypot(ev.x - this.hero.group.position.x, ev.z - this.hero.group.position.z) < 34) { this.vfx.well({ x: ev.x, z: ev.z, radius: big ? 3.4 : 1.5, dur: big ? 1.5 : 1 }); this.vfx.emit({ x: ev.x, y: 0.2, z: ev.z, n: big ? 16 : 5, frame: VF.STAR, color: 0xffffff, color2: 0x9a6aff, size: 0.24, life: 0.8, up: 2.4, speed: 0.6, spread: big ? 1.6 : 0.7 }); } }
        else { this.flash(this.discGeo(), { x: ev.x, z: ev.z, color: 0x0a0a12, from: 0.3, to: 1.8, dur: 1.0, opacity: 0.9, additive: false }); this.flash(this.ringGeo(), { x: ev.x, z: ev.z, color: 0xb44aff, from: 0.3, to: 1.9, dur: 1.0, opacity: 0.9 }); }
        break;
      case 'death':
        if (ev.gold > 0 && !ev.ally && !ev.boss && (ev.hero === undefined || ev.hero === (this.mePid ?? 0))) this.coinsFrom(ev.x, ev.z, ev.gold, world); // (2.14.9) its gold flies to you (your own kills)
        this.burst(ev.x, 1, ev.z, { count: ev.boss ? 60 : 16, color: ev.boss ? COLORS.ember : 0xb99aa5, speed: ev.boss ? 12 : 6, up: ev.boss ? 9 : 4, size: ev.boss ? 1.6 : 1, life: ev.boss ? 1 : 0.5 });
        // (2.21.0) an enemy's end is seen: a burst of light where it stood and its dust, not only the body going down
        if (!ev.boss && this.vfx) {
          this.vfx.emit({ x: ev.x, y: 0.9, z: ev.z, n: 1, frame: VF.GLOW, color: 0xffcf98, size: 1.2, size1: 2, life: 0.13, alpha: 0.5 });
          this.vfx.emit({ x: ev.x, y: 0.8, z: ev.z, n: 6, frame: VF.STAR, color: 0xfff0d0, color2: 0xffb060, size: 0.34, life: 0.5, speed: 6, up: 5, drag: 3, grav: 6 });
          this.vfx.emit({ x: ev.x, y: 0.5, z: ev.z, n: 5, frame: VF.SMOKE, smoke: true, color: 0x9a8f88, alpha: 0.45, size: 0.9, size1: 2, life: 0.7, speed: 1.6, up: 1.2, drag: 2 });
        }
        if (ev.boss) this.shake = 0.8;
        break;
      // (1.9.9) Unbound Breaches: what pours out, the Captain coming through, the tear sealed shut
      case 'snowball': {
        // (1.9.18) a snowball, lobbed
        const ball = new THREE.Mesh(this.snowGeo || (this.snowGeo = new THREE.SphereGeometry(0.16, 10, 8)), this.snowMat || (this.snowMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x9fd8ff, emissiveIntensity: 0.3, roughness: 0.6 })));
        this.scene.add(ball);
        (this.snowballs = this.snowballs || []).push({ ball, x: ev.x, z: ev.z, tx: ev.tx, tz: ev.tz, t: 0, dur: 0.25 + Math.hypot(ev.tx - ev.x, ev.tz - ev.z) * 0.05 });
        break;
      }
      case 'breachWave':
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.15, color: 0xff7a2a, from: 0.6, to: 4.5, dur: 0.45, opacity: 0.9 });
        this.burst(ev.x, 2.6, ev.z, { count: 26, color: 0xff8a3a, speed: 6, up: 4, gravity: 6, life: 0.7, size: 1.2 });
        break;
      case 'breachCaptain':
        for (let k = 0; k < 2; k++) this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.2, color: k ? 0xffe0a0 : 0xff5a1a, from: 0.5, to: 6 + 3 * k, dur: 0.5 + 0.25 * k, opacity: 1 });
        this.burst(ev.x, 1.5, ev.z, { count: 60, color: 0xff6a1a, speed: 9, up: 9, gravity: 6, life: 1.0, size: 1.5 });
        this.shake = Math.max(this.shake, 0.9);
        break;
      case 'breachStart':
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.2, color: 0xff7a2a, from: 0.5, to: 7, dur: 0.6, opacity: 1 });
        this.shake = Math.max(this.shake, 0.4);
        break;
      case 'eventDone':
        if (ev.kind === 'breach') {
          // sealed: the light pulls in, then a clean white burst
          this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.2, color: 0xff8a3a, from: 9, to: 0.4, dur: 0.35, opacity: 1 });
          for (let k = 0; k < 3; k++) this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.25, color: k === 1 ? 0xffd27a : 0xfff6e0, from: 0.5, to: 8 + 5 * k, dur: 0.5 + 0.25 * k, opacity: 1 });
          this.burst(ev.x, 2.8, ev.z, { count: 90, color: 0xfff0c8, speed: 11, up: 10, gravity: 5, life: 1.1, size: 1.5 });
          this.burst(ev.x, 2.8, ev.z, { count: 40, color: 0xff8a3a, speed: 6, up: 12, gravity: 3, life: 1.4, size: 1.3 });
          this.shake = Math.max(this.shake, 0.8);
        }
        break;
      case 'lacunaSurge': // (1.8.6) the tear ripped open
        if (ev.cx != null) {
          for (let k = 0; k < 3; k++) this.flash(this.ringGeo(), { x: ev.cx, z: ev.cz, y: 0.2, color: k === 1 ? 0xffe2a0 : 0xb07aff, from: 0.5, to: 10 + 6 * k, dur: 0.6 + 0.3 * k, opacity: 1 });
          this.burst(ev.cx, 1.5, ev.cz, { count: 80, color: 0xb07aff, speed: 10, up: 8, gravity: 4, life: 1.2, size: 1.4 });
        }
        this.shake = Math.max(this.shake, 1.2);
        break;
      case 'feint': { // (1.8.6) it broke off: a flick of light where it stands
        const fe = this.enemyMeshes && this.enemyMeshes.get ? this.enemyMeshes.get(ev.id) : null;
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.15, color: 0xffffff, from: 2.2, to: 0.6, dur: 0.22, opacity: 0.9 });
        if (fe) fe.hitFlash = 0.25;
        break;
      }
      // (1.8) Dimension Step
      case 'tick': {
        // (1.11) the Clockless's tick: a hard ring of gold off it, and everything it held lands
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.2, color: 0xd8a24a, from: 1.5, to: ev.rewind ? 11 : 4.5, dur: 0.4, opacity: ev.rewind ? 0.4 : 0.3 }); // (1.11.3) softer: it comes every few seconds (a Sentinel's, smaller)
        if (ev.rewind) (this.tickHands || (this.tickHands = new Map())).set(ev.id, { age: 0, every: ev.next, mesh: (this.tickHands.get(ev.id) || {}).mesh || null }); // (1.11.3) its hand starts round again
        this.shake = Math.max(this.shake, 0.12);
        break;
      }
      case 'lightOpen': // (1.11.8) a pool of white-gold light, and a ring that fills as a hero stands in it
      case 'lightStep':
        this.flash(this.discGeo(), { x: ev.x, z: ev.z, y: 0.1, color: 0xfff2cc, from: ev.r || 2.6, to: ev.r || 2.6, dur: 0.6, opacity: ev.type === 'lightOpen' ? 0.7 : 0.35 + 0.4 * (ev.k || 0) });
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.12, color: 0xffe2a0, from: (ev.r || 2.6) * (ev.type === 'lightOpen' ? 2 : 1), to: ev.r || 2.6, dur: 0.6, opacity: 0.9 });
        if (ev.type === 'lightOpen') {
          this.burst(ev.x, 2, ev.z, { count: 30, color: 0xfff2cc, speed: 2, up: 7, gravity: 1, life: 1.2 });
          (this.lightPools || (this.lightPools = new Map())).set(ev.id, { x: ev.x, z: ev.z, r: ev.r || 2.6, k: 0, mesh: null });
        } else if (this.lightPools && this.lightPools.get(ev.id)) this.lightPools.get(ev.id).k = ev.k || 0;
        break;
      case 'lightBreak':
        if (this.lightPools && this.lightPools.get(ev.id)) this.lightPools.get(ev.id).gone = true;
        this.burst(ev.x, 1, ev.z, { count: 40, color: 0xfff2cc, speed: 8, up: 6, life: 0.6 });
        this.burst(ev.ex, 1.5, ev.ez, { count: 40, color: 0xffe2a0, speed: 9, up: 5, life: 0.6 });
        this.shake = Math.max(this.shake, 0.3);
        break;
      case 'stolenStart':
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.14, color: 0xffb04a, from: 12, to: 0.6, dur: 0.4, opacity: 0.9 });
        break;
      case 'stolenBroken':
        this.burst(ev.x, 1.2, ev.z, { count: 40, color: 0xf6e2b0, speed: 10, up: 6, life: 0.6, size: 1.3 });
        break;
      case 'limitStart':
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.14, color: 0xe8d6ff, from: 14, to: 0.5, dur: 0.35, opacity: 0.9 });
        // (1.13.8) no strings yet: each is left behind by a step as you take it (they were all drawn at once, first)
        if (!ev.quick) for (const m of ev.marks) this.flash(this.ringGeo(), { x: m.x, z: m.z, y: 0.14, color: 0xb07aff, from: 0.3, to: 1.6, dur: 0.3, opacity: 0.6 });
        else for (const m of ev.marks) this.addString(ev.x, ev.z, m.x, m.z); // (the event's Surge: no steps, so its strings at once)
        break;
      case 'stillCall': // (2.54.0) one step out of time: the moment you left stays behind
        if (!ev.ally) this.afterimage(ev.x, ev.z, true);
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.14, color: 0xe8d6ff, from: 9, to: 0.4, dur: 0.4, opacity: 0.9 });
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 0.16, color: 0xffe2a0, from: 0.4, to: 6, dur: 0.5, opacity: 0.6 });
        this.burst(ev.x, 1.4, ev.z, { count: 22, color: 0xd8bfff, speed: 1.2, up: 5, gravity: 0, life: 0.7, size: 0.9 });
        break;
      case 'limitEnd':
        this.releaseStrings();
        for (const [n, h] of ev.hits.entries()) {
          // every cut at once: a fan of slashes through each foe
          for (let k = 0; k < 6; k++) this.flash(this.rectGeo(), { x: h.x - Math.cos(k * 1.07 + n) * 1.6, z: h.z - Math.sin(k * 1.07 + n) * 1.6, y: 1.1 + (k % 3) * 0.3, dir: k * 1.07 + n, color: k % 2 ? 0xf6eeff : 0xc89aff, from: 3.2, to: 3.6, sz: 0.06, dur: 0.3 + k * 0.03, opacity: 1 });
          this.flash(this.ringGeo(), { x: h.x, z: h.z, y: 0.15, color: 0xb07aff, from: 0.5, to: 4.5, dur: 0.5, opacity: 1 });
          this.burst(h.x, 1.2, h.z, { count: 36, color: 0xf6eeff, speed: 9, up: 6, gravity: 8, life: 0.6, size: 1.2 });
          this.burst(h.x, 1.2, h.z, { count: 20, color: 0xb07aff, speed: 5, up: 9, gravity: 4, life: 0.8, size: 1.4 });
        }
        this.shake = Math.max(this.shake, 0.9);
        break;
      case 'beyondUp': // (1.8) violet, twice
        this.flash(this.ringGeo(), { x: p.x, z: p.z, color: 0xb07aff, from: 0.5, to: 8, dur: 0.9, opacity: 1 });
        this.flash(this.ringGeo(), { x: p.x, z: p.z, color: 0xffe2a0, from: 0.3, to: 5, dur: 0.7, opacity: 0.8 });
        this.burst(p.x, 0.4, p.z, { count: 60, color: 0xc89aff, speed: 5, up: 14, gravity: 6, life: 1.1 });
        break;
      case 'levelUp':
        this.flash(this.ringGeo(), { x: p.x, z: p.z, color: 0xffe2a0, from: 0.5, to: 6, dur: 0.8, opacity: 1 });
        this.burst(p.x, 0.4, p.z, { count: 40, color: 0xffe2a0, speed: 4, up: 12, gravity: 6, life: 0.9 });
        break;
      case 'levelBurst': { // (15 Dec) the level-up burst (sim/world.js levelBurst): a column of light, then a wave out to its edge
        const x = ev.x ?? p.x, z = ev.z ?? p.z, R = 26, V = this.vfx; // (the screen at the widest zoom: sim/world.js inLevelBurst)
        this.flash(this.ringGeo(), { x, z, color: 0xfff4c8, from: 0.4, to: R * 1.05, dur: 0.45, opacity: 1 });
        this.flash(this.ringGeo(), { x, z, color: 0xffc860, from: 0.2, to: R * 0.8, dur: 0.7, opacity: 0.8 });
        this.burst(x, 0.3, z, { count: 140, color: 0xfff0b0, speed: R * 1.4, up: 6, gravity: 5, life: 0.9 });
        this.burst(x, 1.2, z, { count: 50, color: 0xffd060, speed: 2, up: 22, gravity: 4, life: 1.2 });
        if (V) {
          V.disc({ x, z, y: 0.09, r0: 0.5, r1: R, color: 0xffd870, dur: 0.55, alpha: 0.75 }); // (a full disc of light: the rune decal was cut off at a terrain edge)
          V.ring({ x, z, r0: 0.3, r1: R, color: 0xffffff, dur: 0.35, thick: 0.22 });
        }
        this.shake = Math.max(this.shake || 0, ev.killed ? 0.45 : 0.25);
        break;
      }
      case 'woundHeal': // (2.15.4) blood drawn from the Open Wound back into the Berserker
        this.burst(ev.x, 1.2, ev.z, { count: 10, color: 0xff3040, speed: 2, up: 3, gravity: 4, life: 0.5 });
        this.burst(ev.hx, 1.4, ev.hz, { count: 14, color: 0x7aff8a, speed: 1.5, up: 2.5, gravity: 0, life: 0.6 });
        break;
      case 'pair': // (2.15.2) a skill pair goes off: its kit's chain light, big, in its own colour; its blow after, smaller
        this.chainFx(Object.assign({}, ev, { big: !ev.again, radius: ev.radius || (ev.again ? 2.4 : 2.8) }));
        if (!ev.again) this.flash(this.ringGeo(), { x: ev.x, z: ev.z, color: ev.colour, from: 0.4, to: 3.2, dur: 0.4, opacity: 0.95 });
        break;
      case 'pairMark': { const P = PAIRS[ev.spec]; if (P) this.flash(this.ringGeo(), { x: ev.x, z: ev.z, color: P.colour, from: 2.4, to: 0.8, dur: 0.3, opacity: 0.8 }); break; }
      case 'orbDrop': if (ev.hero === undefined || ev.hero === (this.mePid ?? 0)) this.orbDrop(ev); break; // (2.15.2) EXP orbs: the streak's own
      case 'orbGot': this.orbEnd(ev.id, true); break;
      case 'orbGone': this.orbEnd(ev.id, false); break;
      case 'providence': { // (2.15.0) Divine Providence: a column of white-gold light, a wave to its edge, and each one struck lit up and gone
        const x = ev.x, z = ev.z, R = ev.r || 11, V = this.vfx;
        this.flash(this.ringGeo(), { x, z, color: 0xffffff, from: 0.4, to: R, dur: 0.5, opacity: 1 });
        this.flash(this.ringGeo(), { x, z, color: 0xffe9a8, from: 0.2, to: R * 0.75, dur: 0.8, opacity: 0.8 });
        this.burst(x, 1.4, z, { count: 70, color: 0xfff6d8, speed: 2.5, up: 26, gravity: 3, life: 1.4 });
        this.burst(x, 0.3, z, { count: 90, color: 0xffe6a0, speed: R * 1.3, up: 5, gravity: 5, life: 0.8 });
        if (V) {
          V.disc({ x, z, y: 0.09, r0: 0.5, r1: R, color: 0xfff0c0, dur: 0.7, alpha: 0.6 });
          V.ring({ x, z, r0: 0.3, r1: R, color: 0xffffff, dur: 0.4, thick: 0.25 });
        }
        for (const s of ev.struck || []) { // a bolt of light on each
          this.flash(this.ringGeo(), { x: s.x, z: s.z, color: 0xffffff, from: 1.6, to: 0.2, dur: 0.45, opacity: 1 });
          this.burst(s.x, 0.4, s.z, { count: 16, color: 0xfff4c8, speed: 1.5, up: 18, gravity: 2, life: 0.7 });
        }
        this.shake = Math.max(this.shake || 0, 0.25);
        break;
      }
      case 'heal':
        this.burst(ev.x, 0.5, ev.z, { count: 8, color: 0x7dffa8, speed: 1.5, up: 5, gravity: 2, life: 0.7 });
        break;
      case 'pickup':
        this.burst(p.x, 1, p.z, { count: 10, color: RARITIES[ev.item.rarity].color, speed: 3, up: 6, gravity: 8 });
        break;
      case 'reflect':
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, y: 1, color: COLORS.parry, from: 0.3, to: 2, dur: 0.25, opacity: 1 });
        break;
      case 'playerDeath':
        this.shake = 0.9;
        this.burst(p.x, 1, p.z, { count: 40, color: 0xff4a55, speed: 8, up: 7, life: 0.9 });
        break;
    }
  }

  // -------------------------------------------------------------------------
  // Per-frame sync with the simulation
  // -------------------------------------------------------------------------
  setEmissive(mats, r, g, b) {
    for (const m of mats) {
      const gl = m.userData.glow;
      const k = m.userData.cue || 1;
      if (gl) m.emissive.setRGB(r * k + gl[0], g * k + gl[1], b * k + gl[2]);
      else m.emissive.setRGB(r * k, g * k, b * k);
    }
  }

  /**
   * (1.9.41) The model's size in its own space, without what we hang on it: { height, top, back, width }. Worked out
   * again when the model changes (it loads, a look swaps in, the Seraph is possessed), and now and then besides.
   */
  modelFit(model) {
    const g = model.group;
    const key = `${(model.rig && model.rig.uuid) || 'hand'}:${g.children.length}:${model.weaponLook || ''}`;
    const now = performance.now();
    if (model.fitKey === key && model.fit && now - (model.fitAt || 0) < 3000) return model.fit;
    const skip = new Set([model.champion && model.champion.group, model.mantle && model.mantle.group, model.glowRing].filter(Boolean));
    const pos = g.position.clone(), rot = g.rotation.clone(), scl = g.scale.clone();
    g.position.set(0, 0, 0);
    g.rotation.set(0, 0, 0);
    g.scale.set(1, 1, 1);
    g.updateMatrixWorld(true);
    const box = new THREE.Box3(), body = new THREE.Box3(), tmp = new THREE.Box3(); // (body: the skinned body alone, no weapon)
    const walk = (o) => {
      if (!o.visible || skip.has(o)) return;
      if (o.isMesh && o.geometry && !(o.material && o.material.transparent && o.material.opacity < 0.5)) {
        if (o.isSkinnedMesh) {
          if (o.skeleton) o.skeleton.update(); // (its bones as they are now, at the origin: last frame's had the world in them)
          o.computeBoundingBox(); // (posed by its bones, in its own space: the geometry's own box is the bind pose)
          tmp.copy(o.boundingBox).applyMatrix4(o.matrixWorld);
          body.union(tmp);
        } else {
          if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
          tmp.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
        }
        box.union(tmp);
      }
      for (const c of o.children) walk(c);
    };
    walk(g);
    g.position.copy(pos);
    g.rotation.copy(rot);
    g.scale.copy(scl);
    g.updateMatrixWorld(true);
    g.traverse((o) => { if (o.isSkinnedMesh && o.skeleton) o.skeleton.update(); });
    // the body when there is one (a weapon or a quiver would push the wings off its back), else everything
    const B = !body.isEmpty() && body.max.y > 0.5 ? body : box;
    const ok = !B.isEmpty() && B.max.y > 0.5 && B.max.y < 12;
    // its back at shoulder height: the body's middle depth less half its depth (a T-posed or wide model's box is deep)
    const depth = Math.min(B.max.z - B.min.z, 0.6 * (B.max.y - Math.max(0, B.min.y)));
    model.fit = ok ? { height: B.max.y - Math.max(0, B.min.y), top: B.max.y, back: (B.max.z + B.min.z) / 2 - depth / 2, width: Math.min(B.max.x - B.min.x, B.max.z - B.min.z) } : { height: 1.9, top: 1.95, back: -0.25, width: 0.8 };
    model.fitKey = key;
    model.fitAt = now;
    model.fitDone = false;
    return model.fit;
  }

  /**
   * (1.9.43) Where the model's head and chest are now, in its group's space (null without such bones). The bones
   * are found once per model; their places are read each frame (an idle lean, a run's bob).
   */
  modelBones(model) {
    const g = model.group;
    const key = (model.rig && model.rig.uuid) || g.children.length;
    if (model.boneKey !== key) {
      model.boneKey = key;
      let head = null, chest = null, spine = null;
      g.traverse((o) => {
        if (!o.isBone) return;
        const n = o.name.toLowerCase();
        if (!head && /head/.test(n) && !/end|top/.test(n)) head = o;
        if (!chest && /(chest|spine2|upperchest|spine_02|spine02)/.test(n)) chest = o;
        if (!spine && /spine/.test(n)) spine = o;
      });
      model.bones = { head, chest: chest || spine };
    }
    const B = model.bones, v = this._bv || (this._bv = new THREE.Vector3());
    const at = (bone) => {
      if (!bone) return null;
      bone.getWorldPosition(v);
      g.worldToLocal(v);
      return { x: v.x, y: v.y, z: v.z };
    };
    return [at(B.head), at(B.chest)];
  }

  /** (1.9.36) The Royal Mantle on a hero, or not; (1.19.5) now the Royal Crown, floating over the head. */
  syncMantle(model, on, dt) {
    if (!on) {
      if (model.mantle) {
        model.mantle.dispose();
        model.mantle = null;
      }
      return;
    }
    if (!model.mantle) {
      model.mantle = buildCrown();
      model.group.add(model.mantle.group);
      model.mantleFit = null;
    }
    const f = this.modelFit(model);
    if (model.mantleFit !== f) { model.mantle.fit(f); model.mantleFit = f; }
    model.mantle.anchor(this.modelBones(model)[0]);
    model.mantle.update(dt);
  }

  /** (1.9.35) A Nightmare Champion's look on a hero (place 1..3), or none (0). */
  syncChampion(key, model, rank, dt, moving, x, z, ownWings = false) {
    let c = model.champion;
    if (c && c.rank !== rank) {
      c.dispose();
      c = model.champion = null;
    }
    if (!rank) return;
    if (!c) {
      c = model.champion = buildChampion(rank, this.quality === 'low');
      model.group.add(c.group);
      this.scene.add(c.trail);
    }
    c.group.visible = model.group.visible;
    const f = this.modelFit(model);
    if (c.fitted !== f) { c.fit(f); c.fitted = f; } // (1.9.41) to whatever model it is on
    c.anchor(...this.modelBones(model)); // (1.9.43) and on its head and back, as it moves
    c.ownWings(ownWings); // (1.9.50) the Seraph has wings of its own: the Champion's would only cut through them
    c.update(dt, moving, x, z);
  }

  /**
   * (1.10) A thread from a boss to the hero while it holds them (world.player.tether): a thin bright line that thins
   * and reddens as it is stretched toward its snapping point.
   */
  syncTether(world) {
    const p = world.player, T = p && p.tether;
    const src = T && world.enemyById ? world.enemyById(T.src) : null;
    if (!T || !src || !this.hero) {
      if (this.tetherLine) this.tetherLine.visible = false;
      return;
    }
    if (!this.tetherLine) {
      const geo = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5);
      this.tetherLine = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xe8d8ff, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }));
      this.tetherLine.frustumCulled = false;
      this.scene.add(this.tetherLine);
    }
    const hp = this.hero.group.position;
    const ax = src.x, az = src.z, ay = (src.def && src.def.height ? src.def.height * 0.55 : 1.6);
    const bx = hp.x, bz = hp.z, by = hp.y + 1.1;
    const d = Math.hypot(bx - ax, by - ay, bz - az) || 1;
    const stretch = Math.min(1, Math.hypot(bx - ax, bz - az) / (T.snap || 15));
    const L = this.tetherLine;
    L.visible = true;
    L.position.set(ax, ay, az);
    L.lookAt(bx, by, bz);
    const w = 0.07 * (1 - 0.6 * stretch) + 0.015 * Math.sin(this.time * 18);
    L.scale.set(w, w, d);
    L.material.color.setHex(stretch > 0.75 ? 0xff7a8a : T.fx === 'ember' ? 0xffb070 : 0xe8d8ff);
    L.material.opacity = 0.65 + 0.3 * Math.sin(this.time * 9);
  }

  /**
   * (2.7.1) Tripline's rope (sim/archerkit.js, player.snare): a taut cord from the hero's hand to the arrow (in its
   * enemy, or where it stuck), a little stake where it is in the ground. Gold while it may still trip someone; it pales
   * as its time runs out. Yours and your friends'.
   */
  syncSnare(world) {
    const list = [];
    for (const h of world.heroes || [{ player: world.player }]) if (h.player && h.player.snare) list.push(h.player);
    if (!list.length && world.player && world.player.snare) list.push(world.player);
    this.snareMeshes = this.snareMeshes || [];
    while (this.snareMeshes.length < list.length) {
      const geo = new THREE.CylinderGeometry(1, 1, 1, 5, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5);
      const cord = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xf0d890, transparent: true, opacity: 0.95, depthWrite: false }));
      const stake = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.9, 5).translate(0, 0.45, 0), new THREE.MeshBasicMaterial({ color: 0xe8d8b0 }));
      cord.frustumCulled = stake.frustumCulled = false;
      this.scene.add(cord); this.scene.add(stake);
      this.snareMeshes.push({ cord, stake });
    }
    this.snareMeshes.forEach((m, i) => {
      const p = list[i], S = p && p.snare;
      m.cord.visible = m.stake.visible = !!S;
      if (!S) return;
      const me = p === world.player && this.hero;
      const hx = me ? this.hero.group.position.x : p.x, hz = me ? this.hero.group.position.z : p.z, hy = (me ? this.hero.group.position.y : 0) + 1.15;
      const e = S.eid != null && world.enemyById ? world.enemyById(S.eid) : null;
      const ax = e ? e.x : S.x, az = e ? e.z : S.z, ay = e ? (e.def && e.def.height ? e.def.height * 0.5 : 1) : 0.35;
      const d = Math.hypot(hx - ax, hy - ay, hz - az) || 1;
      m.cord.position.set(hx, hy, hz); m.cord.lookAt(ax, ay, az);
      const left = world.time != null ? Math.max(0, Math.min(1, (S.until - world.time) / 5)) : 1;
      m.cord.scale.set(0.075, 0.075, d);
      m.cord.material.color.setHex(left > 0.3 ? 0xf0d890 : 0xd8d0c0);
      m.cord.material.opacity = 0.5 + 0.45 * left;
      m.stake.visible = !e;
      if (!e) { m.stake.position.set(ax, 0, az); m.stake.rotation.set(0, 0, 0.5); }
    });
  }

  /** (2.11.0) Threefold Sigil (sim/magekit.js, player.sigil and sigilWalls): a glowing stone at each corner, the line between the first two, the three edges while they burn. */
  syncSigils(world) {
    const stones = [], lines = [];
    const heroes = world.heroes && world.heroes.length ? world.heroes.map((h) => h.player) : [world.player];
    for (const p of heroes) {
      if (!p) continue;
      const S = p.sigil, W = p.sigilWalls;
      if (S) { const c = SIGIL_COL[S.el] || SIGIL_COL.arcane; for (const q of S.pts) stones.push([q[0], q[1], c]); if (S.pts.length === 2) lines.push([S.pts[0], S.pts[1], c, 1]); }
      if (W) { const c = SIGIL_COL[W.el] || SIGIL_COL.arcane, left = world.time != null ? Math.max(0, Math.min(1, (W.until - world.time) / 1.5)) : 1; const [A, B, C] = W.pts; for (const q of W.pts) stones.push([q[0], q[1], c]); for (const [u, v] of [[A, B], [B, C], [C, A]]) lines.push([u, v, c, left]); }
    }
    // (2.77.2) painted seals at the corners and edges that burn like what they are made of (they were a white eight-sided stone and flat white bars: Ko Ko's picture of 28 December)
    const V = this.vfx; if (!V) return;
    const ST = this.sigilSt || (this.sigilSt = { seals: new Map(), edges: new Map(), at: this.time }), dt = Math.min(0.1, Math.max(0, this.time - ST.at)); ST.at = this.time;
    const keyOf = (...q) => q.map((n) => (typeof n === 'number' ? n.toFixed(2) : n)).join();
    const now = new Set();
    for (const [x, z, c] of stones) {
      const k = 's' + keyOf(x, z); now.add(k);
      if (!ST.seals.has(k)) { const y = V.h ? V.h(x, z) : 0; ST.seals.set(k, V.decal({ x, z, kind: 'sigil', size: 2.7, color: c, dur: 9999, spin: 1.3, alpha: 0.95 })); V.emit({ x, y: y + 0.2, z, n: 8, frame: SIGIL_FX[c] ? SIGIL_FX[c].f : 0, color: 0xffffff, color2: c, size: 0.5, size1: 0.1, life: 0.5, up: 3, speed: 1.6, grav: -1 }); }
      if (Math.random() < dt * 9) V.emit({ x: x + (Math.random() - 0.5) * 0.9, y: 0.15, z: z + (Math.random() - 0.5) * 0.9, n: 1, frame: SIGIL_FX[c] ? SIGIL_FX[c].f : 0, color: 0xffffff, color2: c, size: 0.32, size1: 0.05, life: 0.9, up: 1.6, speed: 0.2, grav: -0.8 });
    }
    for (const [u, v, c, left] of lines) {
      const k = 'l' + keyOf(u[0], u[1], v[0], v[1]); now.add(k);
      const L = Math.hypot(v[0] - u[0], v[1] - u[1]) || 0.01; let R = ST.edges.get(k);
      if (!R) { const n = Math.max(3, Math.min(24, Math.ceil(L * 1.5))); R = { r: V.ribbon({ n, width: 0.42, color: 0xffffff, color2: c, alpha: 1, flat: true, taper: false }), t: 0 }; for (let i = n - 1; i >= 0; i--) { const q = i / (n - 1), x = u[0] + (v[0] - u[0]) * q, z = u[1] + (v[1] - u[1]) * q; R.r.push(x, (V.h ? V.h(x, z) : 0) + 0.1, z); } ST.edges.set(k, R); }
      R.t += dt; R.r.mat.uniforms.uA.value = (0.35 + 0.75 * left) * Math.min(1, R.t * 6); R.r.draw(this.time);
      const hot = lines.length >= 3, F0 = SIGIL_FX[c] || { f: 0, s: 0.6, up: 1.6 };
      for (let i = L * (hot ? 5 : 1.5) * dt * (V.quality ?? 1); i > Math.random(); i--) { const q = Math.random(); V.emit({ x: u[0] + (v[0] - u[0]) * q, y: 0.2, z: u[1] + (v[1] - u[1]) * q, n: 1, frame: F0.f, color: 0xffffff, color2: c, size: F0.s * (hot ? 1 : 0.6), size1: 0.08, life: 0.6, up: F0.up, speed: 0.3, grav: -1 }); }
    }
    for (const [k, d] of ST.seals) if (!now.has(k)) { d.end(); ST.seals.delete(k); }
    for (const [k, R] of ST.edges) if (!now.has(k)) { R.r.dispose(); ST.edges.delete(k); }
  }

  /** (2.10.0) Shadow Swap's dagger (sim/roguekit.js, player.dagger): a small violet blade standing where it stuck, over its enemy's head or in the ground. */
  syncDaggers(world) {
    const list = [];
    const heroes = world.heroes && world.heroes.length ? world.heroes.map((h) => h.player) : [world.player];
    for (const p of heroes) if (p && p.dagger) list.push(p.dagger);
    this.daggerMeshes = this.daggerMeshes || [];
    while (this.daggerMeshes.length < list.length) {
      const m = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.8, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: 0xc0b0ff, transparent: true, opacity: 0.95, depthWrite: false }));
      m.frustumCulled = false; this.scene.add(m); this.daggerMeshes.push(m);
    }
    this.daggerMeshes.forEach((m, i) => {
      const D = list[i];
      m.visible = !!D;
      if (!D) return;
      const e = D.eid != null && world.enemyById ? world.enemyById(D.eid) : null;
      const x = e ? e.x : D.x, z = e ? e.z : D.z, y = (e ? (e.def && e.def.height ? e.def.height : 1.6) + 0.6 + 0.15 * Math.sin(this.time * 5) : 0.4);
      m.position.set(x, y, z); m.rotation.y = this.time * 2;
    });
  }

  /** (2.8.0) Two Stakes (sim/archerkit.js, player.traps): a cord strung at knee height between two stakes, for as long as it stands. */
  syncTraps(world) {
    const lines = [];
    const heroes = world.heroes && world.heroes.length ? world.heroes.map((h) => h.player) : [world.player];
    for (const p of heroes) if (p && p.traps) for (const L of p.traps) lines.push(L);
    this.trapMeshes = this.trapMeshes || [];
    while (this.trapMeshes.length < lines.length) {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 5, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5), new THREE.MeshBasicMaterial({ color: 0xf0d890, transparent: true, opacity: 0.95, depthWrite: false }));
      const mk = () => new THREE.Mesh(new THREE.ConeGeometry(0.1, 1, 5).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: 0xe8d8b0 }));
      const a = mk(), b = mk();
      for (const m of [cord, a, b]) { m.frustumCulled = false; this.scene.add(m); }
      this.trapMeshes.push({ cord, a, b });
    }
    this.trapMeshes.forEach((m, i) => {
      const L = lines[i];
      m.cord.visible = m.a.visible = m.b.visible = !!L;
      if (!L) return;
      const ya = 0.55, yb = 0.55;
      m.a.position.set(L.ax, 0, L.az); m.b.position.set(L.bx, 0, L.bz);
      m.cord.position.set(L.ax, ya, L.az); m.cord.lookAt(L.bx, yb, L.bz);
      m.cord.scale.set(0.07, 0.07, Math.hypot(L.bx - L.ax, yb - ya, L.bz - L.az) || 0.01);
      const left = world.time != null ? Math.max(0, Math.min(1, (L.until - world.time) / 2)) : 1;
      m.cord.material.opacity = 0.35 + 0.6 * left;
    });
  }

  /** (1.10.3) The cages' stone: bursting up, standing, sinking away when they fall (or when their time is long past). */
  /**
   * (1.11.3) The Clockless has no hands on its face: its hand is on the floor. A long gold hand sweeps round it once
   * between ticks, so you can count without counting. Known from its first tick (the client has no clock of its own).
   */
  syncTickHands(world, dt) {
    if (!this.tickHands || !this.tickHands.size) return;
    for (const [id, h] of this.tickHands) {
      const e = world.enemies.find((x) => x.id === id);
      if (!e || e.dead) {
        if (h.mesh) { this.scene.remove(h.mesh); h.mesh.geometry.dispose(); h.mesh.material.dispose(); }
        this.tickHands.delete(id);
        continue;
      }
      if (!h.mesh) {
        const geo = new THREE.PlaneGeometry(7, 0.16);
        geo.translate(3.5, 0, 0); // turns about its end, at the Clockless's feet
        geo.rotateX(-Math.PI / 2);
        const mat = new THREE.MeshBasicMaterial({ color: 0xf2d68a, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending });
        h.mesh = new THREE.Mesh(geo, mat);
        h.mesh.renderOrder = 3;
        this.scene.add(h.mesh);
      }
      h.age += dt;
      const f = Math.min(1, h.age / (h.every || 5));
      h.mesh.position.set(e.px ?? e.x, 0.12, e.pz ?? e.z);
      h.mesh.rotation.y = Math.PI / 2 - f * Math.PI * 2; // from twelve o'clock, clockwise
      h.mesh.material.opacity = 0.45 + 0.5 * f * f; // brighter as the tick comes
    }
  }

  /** (1.11.8) Her light: a soft pool and a column of light where it opened, until the shield breaks or the boss falls. */
  syncLightPools(world, dt) {
    if (!this.lightPools || !this.lightPools.size) return;
    for (const [id, L] of this.lightPools) {
      const e = world.enemies.find((x) => x.id === id);
      if (L.gone || !e || e.dead) {
        if (L.mesh) { this.scene.remove(L.mesh); L.mesh.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); }
        this.lightPools.delete(id);
        continue;
      }
      if (!L.mesh) {
        const g = new THREE.Group();
        const disc = new THREE.Mesh(new THREE.CircleGeometry(L.r, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd770, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
        disc.position.y = 0.09;
        // (on pale ground white light vanishes: a dark edge under it, and a bright gold ring on it)
        const edge = new THREE.Mesh(new THREE.RingGeometry(L.r, L.r + 0.55, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x1a1008, transparent: true, opacity: 0.45, depthWrite: false }));
        edge.position.y = 0.08;
        const ring = new THREE.Mesh(new THREE.RingGeometry(L.r - 0.22, L.r, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffc040, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending }));
        ring.position.y = 0.11;
        const col = new THREE.Mesh(new THREE.CylinderGeometry(L.r * 0.8, L.r, 12, 32, 1, true), softBeam(new THREE.MeshBasicMaterial({ color: 0xffd770, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })));
        col.position.y = 6;
        g.add(disc, col, edge, ring);
        g.position.set(L.x, 0, L.z);
        L.mesh = g;
        this.scene.add(g);
      }
      L.t = (L.t || 0) + dt;
      L.mesh.children[0].material.opacity = 0.42 + 0.12 * Math.sin(L.t * 3) + 0.4 * L.k;
      L.mesh.children[3].scale.setScalar(1 + 0.06 * Math.sin(L.t * 4)); // the ring breathes
    }
  }

  stepCageViews(dt) {
    if (!this.cageViews || !this.cageViews.length) return;
    for (const cv of this.cageViews) {
      cv.t += dt;
      if (cv.t > cv.hold + 0.4) cv.fall = true;
      for (const m of cv.g.children) {
        if (m.userData.h == null) continue;
        const want = cv.fall ? -1.8 : m.userData.h;
        m.position.y += (want - m.position.y) * Math.min(1, dt * (cv.fall ? 6 : 18));
      }
      if (cv.fall) cv.gone = (cv.gone || 0) + dt;
      if (cv.gone > 0.5) {
        this.scene.remove(cv.g);
        const keep = this.ringGeo(); // (the ring is shared: never disposed)
        cv.g.traverse((o) => { if (o.geometry && o.geometry !== keep) o.geometry.dispose(); });
        cv.done = true;
      }
    }
    this.cageViews = this.cageViews.filter((cv) => !cv.done);
  }

  /** (1.10) The cosmetic being tried on, if it is of this kind and still on. */
  tried(kind) {
    const t = this.tryOn;
    if (!t || t.kind !== kind) return undefined;
    if (performance.now() > t.until) { this.tryOn = null; return undefined; }
    return t.id;
  }

  /** Weapon glows (0.31): the weapon shines in the glow's colour, with a faint ring at the feet. */
  applyGlow(model, id) {
    const steel = model.parts && model.parts.steel;
    const g = id && (GLOWS[id] || (id === 'edricblue' ? { color: 0x4a7aff } : null)); // Edric's Sword keeps his blue (0.47)
    if (steel) {
      steel.emissive.set(g ? g.color : 0x7fd8ff);
      steel.emissiveIntensity = g ? 1.6 : 0.25;
    }
    // a weapon model (0.38.1) glows in the chosen colour, and not at all without one; (1.12.10) much brighter, and
    // with a living aura of its own kind (glowFx below)
    const radiant = !g && model.weaponLook === 'immortal'; // an Immortal weapon has a light of its own (0.48)
    for (const m of (model.parts && model.parts.weaponMats) || []) {
      if (!m.emissive) continue;
      const own = m.userData.own; // (23 Dec) the Fiend's blade, the ice sword and the Ley staff keep their own light
      m.emissive.set(g ? g.color : radiant ? 0xffc860 : own ? own[0] : 0x000000);
      m.emissiveIntensity = g ? 1.3 : radiant ? 0.35 : own ? own[1] : 0;
    }
    if (model.glowFx && model.glowFx.id !== id) {
      this.dropGlowFx(model.glowFx);
      model.glowFx = null;
    }
    if (g && !model.glowFx && !model.keep) model.glowFx = this.makeGlowFx(model, id, g.color);
    // (the weapon model may arrive after the glow was set: apply it again then)
    if (model.parts) model.applyGlowAgain = () => this.applyGlow(model, model.glowId);
    if (!model.glowRing) {
      model.glowRing = new THREE.Mesh(this.ringGeo(), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45, depthWrite: false }));
      model.glowRing.scale.setScalar(0.9);
      model.glowRing.position.y = 0.04;
      model.group.add(model.glowRing);
    }
    model.glowRing.visible = !!g;
    if (g) model.glowRing.material.color.set(g.color);
    model.glowId = id || null;
  }

  /**
   * (1.12.10) A weapon glow's aura: particles of its own kind streaming off the blade (or the bow hand), so each glow
   * reads at a glance and none look alike: fire sparks rise, spores drift, void wisps spiral in, frost glints fall,
   * starlight twinkles. A few dozen points, one draw each, updated in stepGlowFx.
   */
  makeGlowFx(model, id, color) {
    const style = GLOW_STYLE[id] || 'glitter';
    const n = this.quality === 'low' ? 12 : this.quality === 'medium' ? 20 : 28;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    if (!this.glowDot) {
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const x = c.getContext('2d');
      const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(255,255,255,1)');
      gr.addColorStop(0.25, 'rgba(255,255,255,0.8)');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = gr;
      x.fillRect(0, 0, 64, 64);
      this.glowDot = new THREE.CanvasTexture(c);
    }
    const size = { fire: 0.46, spore: 0.44, void: 0.5, frost: 0.4, glitter: 0.42 }[style];
    const mat = new THREE.PointsMaterial({ size, map: this.glowDot, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    this.scene.add(pts);
    const fx = { id, model, style, pts, geo, pos, col, n, base: new THREE.Color(color), life: new Float32Array(n), max: new Float32Array(n), vel: new Float32Array(n * 3), ang: new Float32Array(n), t: 0, a: new THREE.Vector3(), b: new THREE.Vector3() };
    for (let i = 0; i < n; i++) fx.life[i] = -Math.random(); // start staggered
    // the ring at the feet breathes with it
    (this.glowFxs || (this.glowFxs = new Set())).add(fx);
    return fx;
  }

  dropGlowFx(fx) {
    if (!fx) return;
    this.scene.remove(fx.pts);
    fx.geo.dispose();
    fx.pts.material.dispose();
    if (this.glowFxs) this.glowFxs.delete(fx);
  }

  stepGlowFx(dt) {
    if (!this.glowFxs || !this.glowFxs.size) return;
    for (const fx of [...this.glowFxs]) {
      const m = fx.model;
      if (m.disposed || !m.group.parent) { this.dropGlowFx(fx); m.glowFx = null; continue; }
      const vis = m.group.visible;
      fx.pts.visible = vis;
      if (!vis) continue;
      fx.t += dt;
      // where it streams from: along the blade, or the bow hand
      const A = fx.a, B = fx.b;
      if (!(m.rig && m.rig.blade && m.rig.blade(A, B))) {
        m.group.updateMatrixWorld();
        A.set(0.25, 1.1, 0.35).applyMatrix4(m.group.matrixWorld);
        B.set(0.25, 1.6, 0.55).applyMatrix4(m.group.matrixWorld);
      }
      if (m.glowRing && m.glowRing.visible) m.glowRing.material.opacity = 0.38 + 0.2 * Math.sin(fx.t * 3);
      const { pos, col, vel, life, max, ang, n, base, style } = fx;
      for (let i = 0; i < n; i++) {
        const j = i * 3;
        life[i] -= dt;
        if (life[i] <= 0) {
          // born somewhere along the weapon
          const k = Math.random();
          pos[j] = A.x + (B.x - A.x) * k + (Math.random() - 0.5) * 0.12;
          pos[j + 1] = A.y + (B.y - A.y) * k + (Math.random() - 0.5) * 0.12;
          pos[j + 2] = A.z + (B.z - A.z) * k + (Math.random() - 0.5) * 0.12;
          const r = () => Math.random() - 0.5;
          max[i] = life[i] = style === 'spore' ? 1.4 + Math.random() : style === 'void' ? 0.9 + Math.random() * 0.4 : 0.5 + Math.random() * 0.5;
          ang[i] = Math.random() * 6.283;
          if (style === 'fire') { vel[j] = r() * 0.6; vel[j + 1] = 1.4 + Math.random() * 1.2; vel[j + 2] = r() * 0.6; }
          else if (style === 'spore') { vel[j] = r() * 0.5; vel[j + 1] = 0.25 + Math.random() * 0.3; vel[j + 2] = r() * 0.5; }
          else if (style === 'frost') { vel[j] = r() * 0.4; vel[j + 1] = -0.6 - Math.random() * 0.6; vel[j + 2] = r() * 0.4; }
          else if (style === 'void') { vel[j] = 0; vel[j + 1] = 0.15; vel[j + 2] = 0; }
          else { vel[j] = r() * 0.15; vel[j + 1] = r() * 0.15; vel[j + 2] = r() * 0.15; }
          continue;
        }
        if (style === 'void') {
          // a wisp circling the blade, drawn in as it fades
          ang[i] += dt * 5;
          const rad = 0.35 * (life[i] / max[i]);
          pos[j] += Math.cos(ang[i]) * rad * dt * 6;
          pos[j + 2] += Math.sin(ang[i]) * rad * dt * 6;
          pos[j + 1] += vel[j + 1] * dt;
        } else if (style === 'spore') {
          ang[i] += dt * 2;
          pos[j] += (vel[j] + Math.cos(ang[i]) * 0.3) * dt;
          pos[j + 1] += vel[j + 1] * dt;
          pos[j + 2] += (vel[j + 2] + Math.sin(ang[i]) * 0.3) * dt;
        } else {
          pos[j] += vel[j] * dt;
          pos[j + 1] += vel[j + 1] * dt;
          pos[j + 2] += vel[j + 2] * dt;
        }
        // brightness: a fade in and out (glitter flickers, a star's twinkle)
        const f = life[i] / max[i];
        let k = Math.sin(Math.PI * f);
        if (style === 'glitter') k *= 0.45 + 0.55 * Math.abs(Math.sin(fx.t * 14 + i * 1.7));
        if (style === 'fire') k *= 0.6 + 0.4 * f; // hotter near the blade
        col[j] = base.r * k;
        col[j + 1] = base.g * k;
        col[j + 2] = base.b * k;
      }
      fx.geo.attributes.position.needsUpdate = true;
      fx.geo.attributes.color.needsUpdate = true;
    }
  }

  /**
   * (1.17) The cursed Wishglass chest: a dark chest bound in violet light, cracks glowing, a thin beam over it so it can
   * be found; carried, it floats over its bearer's head, flickering, shedding motes.
   */
  syncGlassChest(world, dt) {
    const C = world.mode === 'explore' ? world.glassChest : null;
    if (!C) { if (this.chestView) this.chestView.visible = false; return; }
    if (!this.chestView) {
      const g = new THREE.Group();
      const wood = new THREE.MeshStandardMaterial({ color: 0x2a1a3a, roughness: 0.7, metalness: 0.2, emissive: 0x2a0a4a, emissiveIntensity: 0.5 });
      const metal = new THREE.MeshStandardMaterial({ color: 0x8a7aa8, roughness: 0.35, metalness: 0.9, emissive: 0x6a3aff, emissiveIntensity: 0.6 });
      const glow = new THREE.MeshBasicMaterial({ color: 0xc79bff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.55, 0.7), wood); body.position.y = 0.3;
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 1.0, 12, 1, false, 0, Math.PI), wood); lid.rotation.z = Math.PI / 2; lid.rotation.y = Math.PI / 2; lid.position.y = 0.58;
      const band1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, 0.74), metal); band1.position.set(-0.3, 0.45, 0);
      const band2 = band1.clone(); band2.position.x = 0.3;
      const seam = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.05, 0.72), glow); seam.position.y = 0.58;
      const lock = new THREE.Mesh(new THREE.OctahedronGeometry(0.12), glow); lock.position.set(0, 0.45, 0.37);
      const beamMat = softBeam(new THREE.MeshBasicMaterial({ color: 0xb07aff, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false }));
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.3, 9, 10, 1, true), beamMat); beam.position.y = 4.8;
      const light = new ProxyLight(0xb07aff, 2.2, 7);
      light.position.y = 1;
      g.add(body, lid, band1, band2, seam, lock, beam, light);
      g.userData = { beam, seam, lock, beamMat };
      this.scene.add(g);
      this.chestView = g;
      // (1.74.8) Ko Ko: "no more drawn models". Our own chest (t_chest, as the loot chests are) in the curse's dark violet,
      // glowing from within; the drawn box, lid, bands and seam show only until it has come. The beam and motes stay.
      this.placeProp('chest', g, { w: 1.15, tint: 0x3a2258, tintBy: 0.7, glow: 0.55, glowColor: 0x8a4aff, hide: [body, lid, band1, band2, seam, lock] }).then((m) => { if (m) g.userData.model = m; });
    }
    const g = this.chestView, U = g.userData;
    g.visible = true;
    this.chestT = (this.chestT || 0) + dt;
    const carried = C.carried != null;
    // carried: over its bearer (the server moves it with them; here, follow our own hero smoothly if it is ours)
    const mine = carried && (C.carried === (world.selfPid != null ? world.selfPid : world.cur ? world.cur.pid : 0));
    const at = mine && this.hero ? this.hero.group.position : { x: C.x, z: C.z };
    const base = 0;
    g.position.set(at.x, carried ? 2.9 + Math.sin(this.chestT * 4) * 0.08 : 0, at.z); // (1.103.1) above the land only: the ground's shader lifts it (the land's height was added twice)
    g.scale.setScalar(carried ? 0.6 : 1);
    g.rotation.y += dt * (carried ? 2 : 0.4);
    U.beam.visible = !carried;
    const fl = 0.6 + 0.4 * Math.sin(this.chestT * (carried ? 11 : 3));
    U.seam.material.opacity = 0.5 + 0.45 * fl;
    if (U.model) U.model.material.emissiveIntensity = 0.35 + 0.4 * fl; // (1.74.8) its glow flickers as the seam did
    U.beamMat.opacity = 0.18 + 0.1 * fl;
    if (this.vfx && Math.random() < (carried ? 0.5 : 0.25)) this.vfx.emit({ x: at.x + (Math.random() - 0.5) * 0.8, y: base + (carried ? 3 : 0.8), z: at.z + (Math.random() - 0.5) * 0.8, n: 1, frame: 8, color: 0xe0c8ff, color2: 0x7a3aff, size: 0.22, life: 0.8, up: 1.2, speed: 0.3 });
  }

  /** The travelling merchant and world events (0.31): a figure, a ring, a pillar of light. */
  syncExtras(world, dt) {
    if (this.nmBoardFx) for (const fx of this.nmBoardFx) if (fx.group.parent) fx.update(dt); // (1.9.35); (1.13.8) its beacon
    if (this.altarRunes && this.altarRunes.length) {
      // The rune wakes when the boss is down and no altar has answered this hero today.
      const ready = world.bossAltar && world.bossAltar() && world.player.remDay !== Math.floor(Date.now() / 86400000);
      this.altarT = (this.altarT || 0) + dt;
      for (const rune of this.altarRunes) rune.material.opacity = ready ? 0.6 + 0.35 * Math.sin(this.altarT * 3) : 0.18;
    }
    this.syncGlassChest(world, dt); // (1.17)
    const mc = world.mode === 'explore' ? world.merchant : null;
    if (mc && !this.merchantView) {
      const g = buildNpc({ robe: 0x7a5a2a, trim: 0xffd27a, hair: 0x3a2a1a, scale: 1 });
      const pack = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.7, 0.4), new THREE.MeshStandardMaterial({ color: 0x8a5a2a }));
      pack.position.set(0, 1.0, -0.38);
      g.add(pack);
      this.scene.add(g);
      this.merchantView = g;
      if (PEOPLE.merchant) {
        // (0.53) his own model, once it has loaded
        hideWhileLoading([...g.children], loadPerson(PEOPLE.merchant), () => this.merchantView === g && !this.merchantRig, 60);
        loadPerson(PEOPLE.merchant).then((tpl) => {
          if (!tpl || this.merchantView !== g) return;
          for (const ch of g.children) ch.visible = false;
          this.merchantRig = makeCreature(tpl, PEOPLE.merchant);
          g.add(this.merchantRig.group);
        });
      }
    }
    if (this.merchantRig && this.merchantView) this.merchantRig.update(dt, {});
    if (this.merchantView) {
      if (!mc) {
        this.disposeGroup(this.merchantView);
        this.merchantView = null;
        this.merchantRig = null;
      } else this.merchantView.position.set(mc.x, 0, mc.z);
    }
    const ev = world.mode === 'explore' ? world.happening : null;
    const key = ev ? `${ev.kind}:${ev.x}:${ev.z}` : '';
    if (key !== this.eventKey) {
      if (this.eventView) this.disposeGroup(this.eventView);
      this.eventView = null;
      this.eventKey = key;
      if (ev) {
        const color = ev.kind === 'shrine' ? 0xffd27a : ev.kind === 'breach' ? 0xff5a2a : ev.kind === 'rune' ? 0x7dffb0 : ev.kind === 'hunt' ? 0x6ab4ff : 0xff8a3a; // (gear rework, stage 5) a rune green, a Bounty Hunt blue
        const g = new THREE.Group();
        const ring = new THREE.Mesh(this.ringGeo(), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, depthWrite: false }));
        ring.scale.setScalar(ev.r);
        ring.position.y = 0.06;
        const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.6, 14, 16, 1, true), softBeam(new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false })));
        beam.position.y = 7;
        g.add(ring, beam);
        if (ev.kind === 'breach') {
          // (1.9.1) the tear itself: a ragged black slit with burning edges, turned to the camera, and a seal ring
          const tex = this.tearTexture || (this.tearTexture = makeTearTexture());
          tex.userData.keep = true;
          const tear = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 5.2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
          tear.position.y = 2.9;
          const glow = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 7.5), new THREE.MeshBasicMaterial({ map: tex, color: 0xff6a2a, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
          glow.position.y = 2.9;
          const seal = new THREE.Mesh(new THREE.RingGeometry(ev.r - 0.35, ev.r, 64, 1, 0, 0.001).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide }));
          seal.position.y = 0.08;
          const light = new ProxyLight(0xff6a2a, 40, 14, 1.8);
          light.position.y = 3;
          g.add(tear, glow, seal, light);
          g.userData.tear = tear;
          g.userData.glow = glow;
          g.userData.seal = seal;
          g.userData.sealAt = 0;
          beam.scale.set(0.6, 1, 0.6);
        }
        if (ev.kind === 'rune') {
          const B = buildRune(this, ev); g.add(B.group); g.userData.rune = B; ring.visible = false; beam.material.color.setHex((RUNES[ev.rune] || RUNES.might).color); // (2.77.4) render/runefx.js: our standing stone, in its rune's colour, and the ring that fills
        }
        if (ev.kind === 'hunt') {
          // a Bounty Hunt portal: a standing ring of blue light
          const gate = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.14, 10, 40), new THREE.MeshBasicMaterial({ color: 0x9fd0ff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
          gate.position.y = 1.6;
          const veil = new THREE.Mesh(new THREE.CircleGeometry(1.2, 32), new THREE.MeshBasicMaterial({ color: 0x3a78d8, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
          veil.position.y = 1.6;
          g.add(gate, veil);
          g.userData.face = [gate, veil];
        }
        if (ev.kind === 'shrine') {
          const stone = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.8, 2.2, 6), new THREE.MeshStandardMaterial({ color: 0x9a8f7a, emissive: 0xffd27a, emissiveIntensity: 0.3 }));
          stone.position.y = 1.1;
          g.add(stone);
          // (1.74.8) "no more drawn models": the shrine is our weathered standing stone, lit gold; the drawn one until it comes
          this.placeProp('standingstone', g, { h: 2.4, tint: 0xe8d8b0, tintBy: 0.35, glow: 0.3, glowColor: 0xffd27a, hide: [stone] });
        }
        g.position.set(ev.x, 0, ev.z);
        this.scene.add(g);
        this.eventView = g;
        g.userData.ring = ring;
        g.userData.beam = beam;
      }
    }
    if (this.eventView && ev && ev.kind === 'breach') {
      const u = this.eventView.userData;
      const yaw = Math.atan2(this.camera.position.x - ev.x, this.camera.position.z - ev.z);
      u.tear.rotation.y = u.glow.rotation.y = yaw;
      const pulse = 0.5 + 0.5 * Math.sin(this.time * 5.3) * Math.sin(this.time * 2.1);
      u.glow.material.opacity = 0.25 + 0.25 * pulse;
      const sealK = Math.max(0, Math.min(1, ev.seal || 0));
      u.tear.scale.set(1 - 0.75 * sealK, 1 - 0.35 * sealK, 1); // it narrows as it is sealed
      if (Math.abs(sealK - u.sealAt) > 0.004) {
        u.sealAt = sealK;
        u.seal.geometry.dispose();
        u.seal.geometry = new THREE.RingGeometry(ev.r - 0.35, ev.r, 64, 1, Math.PI / 2, -Math.max(0.001, sealK * Math.PI * 2)).rotateX(-Math.PI / 2);
      }
    }
    if (this.eventView && ev && this.eventView.userData.rune) this.eventView.userData.rune.anim(this.time, ev.k);
    if (this.eventView && ev && this.eventView.userData.face) { const yaw = Math.atan2(this.camera.position.x - ev.x, this.camera.position.z - ev.z); for (const m of this.eventView.userData.face) m.rotation.y = yaw; } // the portal faces you
    if (this.eventView && ev) {
      const live = ev.state === 'hold' || ev.state === 'fight';
      this.eventView.userData.ring.material.opacity = live ? 0.95 : 0.55;
      this.eventView.userData.ring.rotation.y += dt * (live ? 1.2 : 0.4);
    }
  }

  /**
   * (0.72) Rings under the hero while something lasts: a slow red pulse while an Oath is on, an icy
   * turning ring while Glacier Spin turns shots back. Drawn from the state itself, never left behind.
   */
  runeTaken(ev) { if (this.vfx) runeTaken(this, ev); } // (2.77.4)
  runeFx(ev) { if (this.vfx) runeFx(this, ev); }
  syncAuras(p, x, z, dt) {
    const make = (color) => {
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
      const m = new THREE.Mesh(this.ringGeo(), mat);
      m.visible = false;
      this.scene.add(m);
      return m;
    };
    if (!this.auraOath) {
      this.auraOath = make(0xff2a3a);
      this.auraIce = make(0xbfeaff);
      this.auraT = 0;
    }
    for (const m of [this.auraOath, this.auraIce]) if (m.parent !== this.scene) this.scene.add(m); // (a new map's scene)
    this.auraT += dt;
    const mine = !!p.frenzyOn && !!this.vfx && this.quality !== 'lowest'; // (2.51.3) Crimson Oath burns at his feet
    if (mine) this.vfx.oathBurn(x, this.hero ? this.hero.group.position.y : 0, z, this.time, dt);
    const oath = !mine && !!(p.frenzyOn || p.oathOn || p.oathT > 0);
    const ice = p.frostSpinT > 0;
    const o = this.auraOath, i = this.auraIce;
    o.visible = oath;
    if (oath) {
      const k = 0.5 + 0.5 * Math.sin(this.auraT * 5);
      o.position.set(x, 0.08, z);
      o.scale.setScalar(1.3 + 0.25 * k);
      o.material.opacity = 0.45 + 0.35 * k;
    }
    i.visible = ice;
    if (ice) {
      i.position.set(x, 0.5, z);
      i.rotation.y = this.auraT * 3;
      i.scale.setScalar(p.frostSpinR || 3.5);
      i.material.opacity = 0.35 + 0.2 * Math.sin(this.auraT * 9);
    }
  }

  /** (1.24) An advanced ally's mark (as skillfx jobAura draws yours): motes of its job's colour, and a Blood Moon. */
  jobMotes(g, spec, bloodied) {
    const V = this.vfx, c = FORM_CLOCK_COLOR[spec] || 0xffffff, t = this.time;
    for (let i = 0; i < 2; i++) {
      const a = t * 1.6 + i * Math.PI;
      V.emit({ x: g.x + Math.cos(a) * 0.75, y: g.y + 1.5, z: g.z + Math.sin(a) * 0.75, n: 1, frame: VF.GLOW, color: c, size: 0.35, life: 0.06, always: true });
    }
    if (spec === 'berserker' && bloodied) V.emit({ x: g.x, y: g.y + 3.3, z: g.z, n: 1, frame: VF.GLOW, color: 0xff2a1a, size: 1.6, life: 0.06, always: true });
  }

  /**
   * (1.23) A burn you can see piling up: flames licking up the enemy, taller, wider and thicker with every stack, a
   * ring of fire on the ground round it that spreads with them, and at the cap a roaring column with white at its
   * heart. A boss on fifty burns should look like it is being burnt alive (it is: most of the damage is the burn).
   */
  burnBlaze(e, v, k, dt, world) {
    const V = this.vfx;
    if (!V) return;
    if (this.blazeAt !== this.time) {
      // (many burning at once, farming: the flames shared out, so a field on fire costs what six do)
      this.blazeAt = this.time;
      let n = 0;
      for (const o of world.enemies) if (o.burnT > 0 && !o.dead) n++;
      this.blazeShare = Math.min(1, 6 / Math.max(1, n));
    }
    const R = (e.def.radius || 0.7) * (v.scale || 1);
    const H = v.height || 2;
    const full = k >= 0.999;
    v.blazeAcc = (v.blazeAcc || 0) + dt * (6 + 34 * k) * (this.blazeShare || 1); // flames a second: 6 at one stack, 40 at the cap
    while (v.blazeAcc >= 1) {
      v.blazeAcc -= 1;
      const a = Math.random() * 6.283, r = R * (0.3 + 0.7 * Math.random()) * (0.7 + 0.5 * k);
      V.emit({ x: e.x + Math.cos(a) * r, y: 0.2 + Math.random() * H * (0.3 + 0.6 * k), z: e.z + Math.sin(a) * r, n: 1, frame: VF.FLAME, color: full ? 0xfff0b0 : 0xffd060, color2: 0xff2a08,
        size: (0.5 + 1.3 * k) * Math.max(0.8, R), size1: 0.15, life: 0.35 + 0.25 * k, up: 1 + 1.6 * k, speed: 0.4, always: true }); // (licking up the body, not floating off it)
    }
    // the ground ring of fire, spreading with the stacks
    if (!v.blazeRing) {
      v.blazeRing = new THREE.Mesh(this.ringGeo(), new THREE.MeshBasicMaterial({ color: 0xff6a1a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
      v.blazeRing.position.y = 0.07;
      v.blazeRing.renderOrder = 2;
      this.scene.add(v.blazeRing);
    }
    v.blazeOn = 0.3;
    const ring = v.blazeRing;
    ring.visible = true;
    ring.position.set(e.x, (v.group ? v.group.position.y : 0) + 0.07, e.z);
    ring.scale.setScalar(R * (1.2 + 1.3 * k) * (1 + 0.05 * Math.sin(this.time * 11)));
    ring.material.opacity = 0.25 + 0.55 * k;
    ring.material.color.setHex(full ? 0xffe08a : 0xff6a1a);
    if (full && Math.random() < dt * 8) V.emit({ x: e.x, y: H * 0.5, z: e.z, n: 1, frame: VF.GLOW, color: 0xffe8a0, size: H * 1.4, life: 0.25, always: true });
  }

  /**
   * (1.23) A bossing form's time, on the ground round your feet: a ring in the form's colour that drains clockwise
   * as the form runs out, over a faint full one, and in the last three seconds pulses brighter and quicker, so the
   * end never comes as a surprise.
   */
  formClock(p, h, dt) {
    const F = p.form;
    const timed = F && F.dur > 0 && F.dur !== Infinity;
    if (!this.formRing) {
      if (!timed) return;
      const SEG = 72;
      const grp = new THREE.Group();
      const bg = new THREE.Mesh(new THREE.RingGeometry(1.3, 1.44, SEG).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide }));
      const geo = new THREE.RingGeometry(1.3, 1.44, SEG, 1, Math.PI / 2, -Math.PI * 2).rotateX(-Math.PI / 2); // from the top, clockwise as seen from above
      const fg = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
      const tip = new THREE.Mesh(new THREE.CircleGeometry(0.13, 12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending }));
      for (const m of [bg, fg, tip]) { m.renderOrder = 3; grp.add(m); }
      bg.position.y = 0.04; fg.position.y = 0.05; tip.position.y = 0.06;
      this.scene.add(grp);
      this.formRing = { grp, fg, tip, seg: SEG, show: 0 };
    }
    const R = this.formRing;
    R.show = Math.max(0, Math.min(1, R.show + (timed ? dt * 4 : -dt * 4)));
    R.grp.visible = R.show > 0.01;
    if (!R.grp.visible) return;
    if (timed) {
      R.k = Math.max(0, Math.min(1, F.t / F.dur));
      R.left = F.t;
      R.color = FORM_CLOCK_COLOR[F.id] || 0xffffff;
    }
    const pos = h.group.position;
    R.grp.position.set(pos.x, pos.y, pos.z);
    const n = Math.max(0, Math.round(R.k * R.seg));
    R.fg.geometry.setDrawRange(0, n * 6);
    const end = Math.PI / 2 - R.k * Math.PI * 2;
    R.tip.position.set(Math.cos(end) * 1.37, 0.06, -Math.sin(end) * 1.37);
    R.tip.visible = n > 0;
    const last = R.left < 3;
    const pulse = last ? 0.5 + 0.5 * Math.sin(this.time * (8 + (3 - R.left) * 4)) : 0;
    R.fg.material.color.setHex(R.color).lerp(WHITE_C, pulse * 0.6);
    R.fg.material.opacity = (0.75 + 0.25 * pulse) * R.show;
    R.tip.material.opacity = R.show;
    R.tip.scale.setScalar(1 + pulse * 0.6);
  }

  syncHero(world, alpha, dt) {
    const p = world.player;
    const h = this.hero;
    const triedGlow = this.tried('glow');
    const wantGlow = triedGlow !== undefined ? triedGlow : p.plain ? null : p.glow || (p.equipped && p.equipped.weapon && p.equipped.weapon.effect === 'edric' ? 'edricblue' : null);
    if ((wantGlow || null) !== (h.glowId ?? null)) this.applyGlow(h, wantGlow);
    dressHero(h, world.cls, p.appearance, null, p.equipped, p.plain);
    { // (1.105.2) no weapon worn: empty hands (a form holds its own)
      const armed = !!(p.equipped && p.equipped.weapon) || !!p.form;
      if (h.rig && h.rig.setArmed) h.rig.setArmed(armed);
      if (h.parts) for (const k of ['heldWeapon', 'heldOff']) if (h.parts[k] && h.parts[k].visible !== armed) h.parts[k].visible = armed;
    }
    this.formClock(p, h, dt); // (1.23)
    const an = this.heroAnim;
    const g = h.group;
    const attackStart = an.swing === 0; // an attack or cast began since the last frame
    const pr = p.predicted; // a friend's own walk, drawn ahead of the host's word (0.41.1)
    const x = lerp(p.px, p.x, alpha) + (pr ? pr.dx : 0);
    const z = lerp(p.pz, p.z, alpha) + (pr ? pr.dz : 0);
    let y = 0;
    if (p.leap) y = Math.sin(Math.PI * Math.min(1, p.leap.t / p.leap.dur)) * 5.5;
    if (p.ride && p.ride.k === 'shield') y += 0.16; else if (p.ride && p.ride.k === 'whale') y += 0.95; else if (p.ride && p.ride.k === 'dragon') { y += 1.25; this.backDive = 0; } /* (2.86.0) */ else if (this.backDive > 0) { this.backDive -= dt; y += Math.max(0, 1.25 * Math.min(1, this.backDive / 0.2)); /* (the dive: down with it) */ } // (2.68.0) on her shield; on her whale
    if (!p.leap) y -= this.wade('me', x, z, dt, !!p.moving); // (1.9.22) into the water, not on it
    g.position.set(x, y, z);
    { // (2.72.0) a thicket on this land: the look for it is made ready; and which one he stands in
      if (this.brushOf !== world.obstacles) { this.brushOf = world.obstacles; this.brushNear = (world.obstacles || []).some((o) => o.kind === 'brush'); }
      const at = this.brushNear && world.brushAt ? world.brushAt(p.x, p.z) : null; if (at) this.brushOn = at;
    }
    this.lastHero = p; this.heroPath = p.spec; this.heroClass = world.cls; // (2.72.0) strikeLine
    this.lostMarks(dt);
    this.hiddenLook(h, !!p.hidden && !p.dead, x, y, z, dt, !p.hidden && !p.dead && p.revealT > 0 && !!(world.brushAt && world.brushAt(p.x, p.z))); // (2.15.2) hidden in the brush: see-through, an eye over you; (2.15.4) open when spotted
    // (1.19) a full set of Eternal gear: an Eternal trail at the hero's feet (no longer a whole new model)
    // (1.21) your rank's trail, worn (or tried on), comes before the Eternal's
    const trTried = this.tried('rankTrail'); // (a rank's id: any trail can be tried on, as other looks can)
    const myRankTrail = trTried !== undefined ? (trTried ? rankTrailLook(RANK_BY_ID[trTried]) : null) : p.rankTrail && !p.plain && this.rankFor ? rankTrailLook(rankOf(this.rankFor('me').ess)) : null;
    const myEform = this.tried('eform') !== undefined ? !!this.tried('eform') : eternalForm(p);
    this.eformOn = this.eformOn || new Set();
    if (myEform) this.eformOn.add('me'); else this.eformOn.delete('me');
    this.eternalTrail('me', x, z, !!myRankTrail || myEform, dt, myRankTrail);
    this.eternalAura('me', x, z, myEform && !p.dead, dt); // (1.33)
    { const WS = p.spec === 'sharpshooter' && p.shop && p.shop.wyrms ? p.shop.wyrms : null; this.wyrmTint = WS ? WS.look : null; } // (1.61) the look she wears (a tint of the base body until each wyrm has its own)
    { // (28 Dec) one dragon, a companion (sim/dragonkit.js): at her shoulder while it has nothing to do, on whatever she struck when it has, and full grown in Dragonsight. (It was two: the guard here, and a wyrm that came and went.)
      this.dragonMe = world.selfPid != null ? world.selfPid : world.cur ? world.cur.pid : 0;
      const onIt = !p.dead && ((p.ride && p.ride.k === 'dragon') || this.backDive > 0), Dg = p.spec === 'sharpshooter' && !p.dead && !onIt ? this.dragonAt(world, this.dragonMe, x, z, dt) : null; // (2.86.0) under her while she rides it
      this.guardDragon('me', Dg ? Dg.x : x, Dg ? Dg.z : z, !!Dg || (p.spec === 'sharpshooter' && p.dguard !== false && !p.dead && !(world.map && world.map.alone)), dt, { look: this.wyrmTint, wild: 0, circle: Dg ? Dg.circle : 0, size: onIt ? 2.9 : Dg ? Dg.size : 1, run: onIt ? { ride: p.ride && p.ride.k === 'dragon' ? p.ride.a : p.facing, down: !(p.ride && p.ride.k === 'dragon') } : Dg ? Dg.run : null, perch: !Dg && !onIt && !!(world.map && world.map.safe) });
    }
    g.rotation.y = Math.PI / 2 - (pr ? pr.facing : p.facing);
    this.syncChampion('me', h, this.tried('champ') !== undefined ? this.tried('champ') : world.champs && !p.plain && !p.champOff ? world.champs.get(world.selfPid != null ? world.selfPid : world.cur ? world.cur.pid : 0) || 0 : 0, dt, !!p.moving, x, z, this.heroCls === 'statue'); // (1.9.35)
    this.syncMantle(h, (this.tried('regalia') !== undefined ? !!this.tried('regalia') : !!p.regalia && !p.plain) && this.heroCls !== 'statue', dt, !!p.moving); // (1.9.36)
    this.syncAuras(p, x, z, dt); // (0.72)
    const gait = paceOf(h, x, z, dt, p.walkPace ? 1.8 : p.stats && p.stats.ms), walking = (p.moving || !!(pr && Math.hypot(pr.dx, pr.dz) > 0.05)) && gait.going; // (2.126.1) against a wall they stand: render/pace.js

    // Legs + bob
    if (walking && !p.dash && !p.leap) an.walk += dt * 13;
    const sw = walking ? Math.sin(an.walk) * 0.7 : 0;
    h.parts.legL.rotation.x = lerp(h.parts.legL.rotation.x, sw, 0.3);
    h.parts.legR.rotation.x = lerp(h.parts.legR.rotation.x, -sw, 0.3);
    h.parts.body.position.y = walking ? Math.abs(Math.sin(an.walk)) * 0.06 : 0;
    h.parts.body.rotation.x = lerp(h.parts.body.rotation.x, p.dash ? 0.55 : p.leap ? -0.3 : 0, 0.3);

    // Whirlwind spin
    if (an.spin > 0) {
      an.spin = Math.max(0, an.spin - dt / 0.32);
      h.parts.body.rotation.y = (1 - an.spin) * Math.PI * 2;
    } else h.parts.body.rotation.y = 0;

    // Sword arm
    const arm = h.parts.arm;
    const parrying = p.parryT > 0;
    if (an.swing < 1) {
      an.swing = Math.min(1, an.swing + dt / an.swingDur);
      arm.rotation.y = lerp(1.7, -1.7, easeOut(an.swing));
      arm.rotation.x = -0.05;
    } else {
      const ty = parrying ? -1.15 : 0.3;
      const tx = parrying ? -0.5 : -0.8;
      const k = 1 - Math.exp(-22 * dt);
      arm.rotation.y = lerp(arm.rotation.y, ty, k);
      arm.rotation.x = lerp(arm.rotation.x, tx, k);
    }

    // Parry guard glow
    const gm = h.parts.guardMat;
    const targetOpacity = parrying ? 0.42 + Math.sin(this.time * 40) * 0.08 : 0;
    gm.opacity = gm.opacity > targetOpacity ? Math.max(targetOpacity, gm.opacity - dt * 4) : targetOpacity;
    h.parts.guard.visible = gm.opacity > 0.01;
    h.parts.steel.emissiveIntensity = parrying ? 2.2 : 0.25;

    if (p.hurtT > 0) this.setEmissive(h.mats, 0.9, 0.08, 0.1);
    else this.setEmissive(h.mats, 0, 0, 0);

    if (h.rig) {
      // The rigged model plays its own clips (0.35). Spin attacks turn it smoothly for as long as
      // they last (Whirlwind: the whole channel), then finish the turn instead of snapping back.
      const spinning = !!p.spin || an.spin > 0;
      const TAU = Math.PI * 2;
      an.spinAngle = an.spinAngle || 0;
      if (spinning || an.spinAngle > 0) {
        const step = dt * TAU * 2.4;
        if (!spinning && an.spinAngle + step >= Math.ceil(an.spinAngle / TAU) * TAU) an.spinAngle = 0;
        else an.spinAngle += step;
      }
      const lag = this.turnLag(h, g.rotation.y, dt, attackStart || an.swing < 1 || !!p.casting || !!p.dash || !!p.leap);
      h.rig.group.rotation.y = h.rig.baseTurn + an.spinAngle + lag;
      const hitStart = p.hurtT > 0 && !(h.prevHurt > 0);
      if (this.heroBlow && !p.dead && h.rig.struck) {
        // the blow taken with the body: pushed away from the nearest enemy, harder the more it took (seen in 'damage')
        let near = null, nd = 14; for (const e of world.enemies) if (!e.dead) { const d = Math.hypot(e.x - p.x, e.z - p.z); if (d < nd) { nd = d; near = e; } }
        h.rig.struck(near ? p.x - near.x : -Math.cos(p.facing), near ? p.z - near.z : -Math.sin(p.facing), this.heroBlow);
      }
      this.heroBlow = 0;
      h.prevHurt = p.hurtT;
      // Skills with their own animation (0.36): Cleave from its cast; dashes and leaps when they start.
      let move = an.move || null;
      let moveDur = 0;
      // (a strike that closes the gap with a dash keeps its own animation)
      if (p.dash && !h.prevDash && (!move || move === 'dash')) [move, moveDur] = ['dash', p.dash.dur];
      if (p.leap && !h.prevLeap && (!move || move === 'leap')) [move, moveDur] = ['leap', p.leap.dur];
      if (this.formRise) { if (!move) move = 'nova'; this.formRise = false; }
      if (p.ride && p.ride.k !== 'dragon' && !h.prevRide) [move, moveDur] = ['dash', RKEY[p.ride.k].secs]; h.prevRide = !!p.ride; // (2.68.0) low over the shield, or the ice
      h.prevDash = !!p.dash;
      h.prevLeap = !!p.leap;
      an.move = null;
      // a skill being cast (sim/casttime.js): the body winds up for it over the cast time; broken off, it lets the move go
      const casting = p.casting || null, castNew = casting && casting !== h.prevCasting, castGone = !casting && h.prevCasting && !move && (p.dead || p.heldT > 0);
      h.prevCasting = casting;
      if (this.mountPre !== world.map && world.map) { this.mountPre = world.map; const id = mountOf(p); if (id) loadCreature((MOUNT_LOOKS[id] || MOUNT_LOOKS.hog).spec); } // (2.103.0) ready before it is called
      const act = p.mnt || (this.mounts && this.mounts.all.has('me')) ? (this.mounts || (this.mounts = new Mounts(this))).act('me', p.mnt, walking, dt) : null, ridden = act ? { emote: act, emoteStart: false, moving: false, speed: 0, sheathe: true, sheatheStyle: 'walk' } : this.onDragon('me') ? { emote: 'posed:gallop', emoteStart: false, moving: false, speed: 0, move: null } : null; // (2.103.0) render/mounts.js; (2.105.0) on the dragon's back
      h.rig.update(dt, { bank: lag, wind: castNew && !p.dead ? windMove(world.kit && world.kit[casting.slot]) : null, windSecs: castNew ? casting.t : 0, cancelMove: castGone, dead: p.dead, attackStart: attackStart && !p.dead && !p.spin, attackDur: an.swingDur, attackLand: an.landIn || 0, moving: walking && !p.dash && !p.leap, walk: !!p.walkPace, speed: p.walkPace ? 1.8 : legSpeed(gait, p.stats && p.stats.ms), spinning, hitStart, move: p.dead ? null : move, moveDur, period: p.stats && p.stats.as > 0 ? 1 / p.stats.as : 0,
        sheathe: an.sheathe === 'on', sheatheStyle: an.faceT > 0 ? 'face' : 'walk', ...this.emoteState(h, p.emote && p.emote.id, p.emote ? p.emote.at : 0, world.time), ...ridden }); // (1.9); (1.74.24) sheathe
      this.sitDragon('me', g, h);
      if (this.mounts && this.mounts.all.has('me')) this.mounts.place('me', { g, hip: this.hipOf(h), x: g.position.x, z: g.position.z, ry: g.rotation.y, moving: walking, speed: p.stats.ms * RIDE.speed * (p.mnt && p.mnt.gal > world.time ? RIDE.gallop : 1) }, dt); // (2.103.0)
      // (1.74.24) after Quiet Sheath the blade stays home until his next blow, skill or run draws it; (1.74.26) the
      // sheathe before his face is not cut short by running (it is the skill's moment), only by a blow or a skill
      if (an.faceT > 0) an.faceT = Math.max(0, an.faceT - dt);
      if (an.sheatheHold > 0) an.sheatheHold = Math.max(0, an.sheatheHold - dt);
      if (an.sheathe === 'on' && (move || attackStart || (walking && !p.walkPace && !(an.sheatheHold > 0)) || p.dead)) an.sheathe = null;
      { const c = h.rig.takeSheathClick && h.rig.takeSheathClick(); if (c) this.sheathGlint(c.pos, c.style); }
      this.tears(h.rig.emoteFx, dt, 0); // (1.19.3) crying: two waterfalls
      g.rotation.z = 0; if (this.onDragon('me')) { const S = this.onDragon('me'); g.rotation.z = S.roll * 0.8; }
      // The blade's glowing trail.
      if (!this.heroTrail) {
        this.heroTrail = new SlashTrail(0x9fd8ff);
        this.trailB = new THREE.Vector3();
        this.trailT = new THREE.Vector3();
        this.scene.add(this.heroTrail.mesh);
      }
      g.updateMatrixWorld(true);
      const sl = p.spec === 'dawnwing' ? 0 : h.rig.slash; // (2.77.5) her cuts are painted: no plain trail beside them
      if (sl > 0 && h.rig.blade(this.trailB, this.trailT)) this.heroTrail.update(dt, sl, this.trailB, this.trailT, g.position);
      else this.heroTrail.update(dt, 0);
    } else if (p.dead) {
      an.deadT = Math.min(1, an.deadT + dt * 2.5);
      g.rotation.z = easeOut(an.deadT) * 1.5;
    } else {
      an.deadT = 0;
      g.rotation.z = 0;
    }
    return g.position;
  }

  /**
   * How far a hero's drawn body is still behind the way they face (radians, 0 most of the time): a turn swings round over a few pictures instead of
   * flipping in one. Drawn only: they move and aim at once. quick: a blow, a cast or a dash turns the body faster.
   */
  turnLag(h, yaw, dt, quick) {
    const d = h.lagYaw == null ? 0 : Math.atan2(Math.sin(yaw - h.lagYaw), Math.cos(yaw - h.lagYaw));
    h.lagYaw = yaw;
    let lag = Math.atan2(Math.sin((h.lag || 0) - d), Math.cos((h.lag || 0) - d));
    lag *= Math.exp(-dt * (quick ? 48 : 21));
    return (h.lag = Math.abs(lag) < 0.002 ? 0 : lag);
  }

  syncEnemies(world, alpha, dt) {
    const seen = new Set();
    // (1.56) Ko Ko: "Big lag spikes when breach enemies spawn, especially when there could be multiple players to increase
    // the spawn numbers." Every enemy's body was built in the frame it appeared: about a millisecond each here, and thirty
    // arriving together were one long frame. At most four are built a frame now (while the loading screen is up: all of
    // them); the rest follow in the next frames, nearest the hero first. An enemy is rising out of the ground for longer
    // than that takes, so nothing is fought unseen.
    let made = 0; const budget = this.loadingUp ? 1e9 : 4, hp = world.player;
    let fresh = 0; for (const e of world.enemies) if (!e.dead && !this.views.has(e.id)) fresh++;
    const order = fresh > budget ? world.enemies.filter((e) => !e.dead && !this.views.has(e.id)).sort((a, b) => Math.hypot(a.x - hp.x, a.z - hp.z) - Math.hypot(b.x - hp.x, b.z - hp.z)).slice(0, budget).map((e) => e.id) : null;
    for (const e of world.enemies) {
      if (e.dead) continue;
      seen.add(e.id);
      if (e.wyrmId) { // (1.62) a wild wyrm flies in its own body (its look, winged if it has one); the stand-in under it is hidden
        const key = 'wild' + e.id;
        (this.wildSeen || (this.wildSeen = new Set())).add(key);
        this.guardDragon(key, e.x, e.z, true, dt, { look: e.wyrmId, wild: e.state === 'stunned' ? 2 : 1 });
      }
      let v = this.views.get(e.id);
      if (!v) {
        if (order ? !order.includes(e.id) : made >= budget) continue;
        made++;
        v = { id: e.id, type: e.type, shape: e.def.model || e.type, model: buildEnemy(e.type), strikeT: 0, walk: Math.random() * 6, height: e.def.height, size: e.troveSize || (e.rare ? 1.4 : e.remnant ? 1.12 : e.elite ? 1.22 : 1) }; // (1.74) a Challenger stands taller
        if (e.elite || e.def.thief || e.remnant || e.banner) {
          // Elites: bigger, with a glowing ring in their first modifier's colour (a Rare's and the Wishthief's is gold; a Remnant's violet).
          const ringColor = e.rare || e.def.thief || e.banner /* (30 Dec) a floor's bannerman */ ? 0xffd27a : e.remnant ? 0xa64bff : AFFIXES[e.elite[0]].color;
          const aura = new THREE.Mesh(this.ringGeo(), new THREE.MeshBasicMaterial({ color: ringColor, transparent: true, opacity: 0.85, depthWrite: false }));
          aura.scale.setScalar(e.def.radius * 1.6);
          aura.position.y = 0.05;
          v.model.group.add(aura);
          v.aura = aura;
        }
        if (e.type === 'veilbearer') {
          // (0.84) its shroud: the Unmade inside take half damage
          v.veil = new THREE.Mesh(this.ringGeo(), new THREE.MeshBasicMaterial({ color: 0x8a6aff, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide }));
          v.veil.scale.setScalar(5.5);
          v.veil.position.y = 0.06;
          v.model.group.add(v.veil);
        }
        if (e.type === 'thief') {
          // (0.84) the Faith it carries off, glowing over its head
          v.loot = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffc060, transparent: true, opacity: 0.95 }));
          v.loot.position.y = 2.0;
          v.loot.visible = false;
          v.model.group.add(v.loot);
        }
        v.boss = !!e.def.boss; // (2.14.0) a boss is not thrown about
        this.scene.add(v.model.group);
        this.views.set(e.id, v);
        if (e.type === 'far_otherself') reflect(world.cls, world.player && world.player.spec); // (2.77.5) whoever looks at it sees their own
        this.upgradeCreature(v, creatureSpec(e.type, e));
      }
      const { group, parts, mats } = v.model;
      if (e.wyrmId) { const GD = this.guardDragons && this.guardDragons.get('wild' + e.id); group.visible = !(GD && GD.wyrm); }
      if (v.tSwing > 0) v.tSwing -= dt;
      // (2.14.20) far from the camera (well off the screen) a body's animation is stepped every third frame with the
      // time saved up: with packs there are three times the bodies, and the ones out of sight need not pose every frame
      const gait = paceOf(v, lerp(e.px, e.x, alpha), lerp(e.pz, e.z, alpha), dt, e.def.speed); // (2.126.1) render/pace.js
      let rigDt = dt;
      if (v.rig && !e.def.boss && this.camTarget) {
        const far = Math.abs(e.x - this.camTarget.x) > 30 || Math.abs(e.z - this.camTarget.z) > 24;
        v.rigSave = (v.rigSave || 0) + dt;
        if (far && (v.rigSkip = ((v.rigSkip || 0) + 1) % 3) !== 0) rigDt = -1;
        else { rigDt = v.rigSave; v.rigSave = 0; }
      }
      if (v.rig && rigDt >= 0) {
        // a rigged body (0.44): its own clips for the wind-up, the walk, the stagger
        v.rig.update(rigDt, {
          moving: (e.moving || e.state === 'charge') && gait.going,
          speed: legSpeed(gait, e.def.speed),
          stunned: e.state === 'stunned',
          telling: e.state === 'windup' || e.state === 'charge' || e.state === 'dance' || !!e.cue || v.tSwing > 0, boss: !!e.def.boss, // (telling: no blow bends the body then; render/recoil.js)
          windup: e.state === 'windup' && e.atk ? { kind: attackKind(e.type, e.atk), k: e.t / Math.max(0.01, e.dur) } : v.tSwing > 0 ? { kind: v.tKind, k: 1 - v.tSwing / v.tDur } : null, // (0.84) a Tide foe's blow, from its hit
        });
      }
      group.position.set(lerp(e.px, e.x, alpha), 0, lerp(e.pz, e.z, alpha));
      if (v.wades == null) { const cs = creatureSpec(e.type, e); v.wades = !(cs && (cs.float != null || cs.fly)); } // (1.13.8) floaters stay up
      if (v.wades) group.position.y = -this.wade('e' + e.id, group.position.x, group.position.z, dt, !!e.moving) * Math.min(1, 1.9 / Math.max(1, e.def.height || 1.9)); // (1.13.8) beasts wade too (big ones less deep)
      group.rotation.y = Math.PI / 2 - e.facing;
      if (v.hop) { // (2.39.0) a leap in its dance
        v.hop.t += dt; const k = (v.hop.t - v.hop.begin) / Math.max(0.05, v.hop.over);
        if (k > 0 && k < 1) group.position.y += v.hop.h * 4 * k * (1 - k); else if (k >= 1) v.hop = null;
      }
      // (2.13.0) launched (sim/juggle.js): up fast, hanging while it is kept up, down with a drop; tipped back as it flies
      {
        const up = e.airT > 0 && e.state === 'stunned' && !e.dead;
        const want = up ? (this.upfell && this.upfell.get(e.id) > this.time ? 4.4 : Math.min(2.6, 1.3 + e.airT * 0.7)) : 0; // (2.90.0) an Upfall takes them right up (starfx.js)
        v.air = (v.air || 0) + (want - (v.air || 0)) * Math.min(1, dt * (up ? (want > (v.air || 0) ? 16 : 5) : 14));
        if (v.air > 0.01) { group.position.y += v.air; group.rotation.z = -Math.min(0.9, v.air * 0.4); }
        else if (group.rotation.z) group.rotation.z = 0;
      }
      // (2.14.0) a flinch: each fresh blow knocks it back a hand's width from the hero, then it
      // springs back (drawn only: where it really is does not move). A boss barely rocks. Ko Ko: "something feels
      // missing" about the grind; blows that land with nothing to show for it were part of it.
      {
        const fresh = e.hitFlash > (v.lastFlash || 0) + 0.01 && !e.dead;
        v.lastFlash = e.hitFlash;
        if (fresh) {
          const hp = v.by || world.player, dx = e.x - hp.x, dz = e.z - hp.z, d = Math.hypot(dx, dz) || 1; // (2.27) away from whoever struck it, a friend too
          v.flinchX = dx / d; v.flinchZ = dz / d;
          if (!(v.meetT > 0)) v.meetT = this.meetIn > 0 && !v.by ? this.meetIn : 1e-6; // (2.27) when the blow arrives, as drawn (landBlows)
        }
        if (v.meetT > 0 && (v.meetT -= dt) <= 0) {
          v.meetT = 0; v.flinchT = 0.16;
          // and takes it with its body (render/recoil.js), never while it is showing an attack
          if (v.rig && v.rig.struck && e.state !== 'windup' && e.state !== 'charge' && !e.cue && !(v.tSwing > 0)) v.rig.struck(v.flinchX, v.flinchZ, v.blow || 1, !!e.def.boss);
          v.blow = 0;
        }
        if (v.flinchT > 0) {
          v.flinchT -= dt;
          const k = Math.max(0, v.flinchT) / 0.16, push = Math.sin(k * Math.PI) * (e.def.boss ? 0.05 : 0.22);
          group.position.x += v.flinchX * push; group.position.z += v.flinchZ * push;
        }
      }

      // Spawn-in
      const s = (e.state === 'spawn' ? Math.max(0.01, easeOut(1 - e.t / 0.9)) : 1) * (v.size || 1);
      group.scale.setScalar(s);
      if (v.veil) v.veil.rotation.y -= dt * 0.6;
      if (v.loot) {
        v.loot.visible = !!e.loot;
        v.loot.position.y = 2.0 + Math.sin(this.time * 6) * 0.12;
      }
      if (v.aura) {
        v.aura.rotation.y += dt * 1.5;
        // a Reflective elite with its mirror shattered: the ring goes dim and cracked (0.42)
        v.aura.material.opacity = e.mirrorT > 0 ? 0.2 + 0.15 * Math.sin(this.time * 12) : 0.85;
      }

      // Walk cycle
      if (e.moving) v.walk += dt * (6 + e.def.speed * 1.6);
      const sw = e.moving ? Math.sin(v.walk) * 0.6 : 0;
      if (parts.legL) {
        parts.legL.rotation.x = lerp(parts.legL.rotation.x, sw, 0.3);
        parts.legR.rotation.x = lerp(parts.legR.rotation.x, -sw, 0.3);
      }
      const body = parts.body;
      if (parts.wheels || parts.wings) {
        // (0.98) the trial's eyes hang in the air: they bob, their wheels and wings turn
        const base = parts.wheels ? 3.4 : 1.5;
        body.position.y = base + Math.sin(this.time * (parts.wheels ? 1.3 : 6) + e.id) * (parts.wheels ? 0.35 : 0.12);
        if (parts.wheels) parts.wheels.forEach((w, i) => (w.rotation.z += dt * (i ? -0.5 : 0.7) * (e.raged ? 1.8 : 1)));
        if (parts.halo) parts.halo.rotation.z += dt * 2;
        if (parts.wings) parts.wings.forEach((w, i) => (parts.wings.halves ? (w.rotation.z = (i ? -1 : 1) * (0.15 + Math.sin(this.time * 14 + e.id) * 0.45)) : (w.rotation.x = Math.sin(this.time * 18 + i) * 0.6))); // (1.74.9) real wings beat on their hinges
        if (parts.stars) parts.stars.visible = e.state === 'stunned' || e.stunT > 0;
        continue;
      }
      body.position.y = e.moving ? Math.abs(Math.sin(v.walk)) * 0.07 : 0;

      // Attack pose
      let armX = -0.25;
      let lean = 0;
      let tilt = 0;
      const stunned = e.state === 'stunned';
      if (e.state === 'windup') {
        const k = easeOut(Math.min(1, e.t / e.dur));
        armX = lerp(-0.25, -2.2, k);
        lean = -0.22 * k;
        if (parts.orb) parts.orb.scale.setScalar(1 + k * 1.4);
        if (v.shape === 'stalker') body.position.z = -0.5 * k;
        if (e.atk && e.atk.name === 'slam' && e.def.boss) body.position.y = k * 0.9;
      } else {
        if (parts.orb) parts.orb.scale.setScalar(1);
        if (v.shape === 'stalker') body.position.z = 0;
      }
      if (v.strikeT > 0) {
        v.strikeT -= dt;
        const k = 1 - Math.max(0, v.strikeT) / 0.25;
        armX = lerp(-2.2, 0.55, easeOut(k));
        lean = 0.3 * (1 - k);
      }
      if (e.state === 'charge') lean = 0.3;
      if (stunned) {
        tilt = 0.22 + Math.sin(this.time * 9) * 0.1;
        lean = 0.25;
        armX = 0.6;
      }
      if (parts.arm) parts.arm.rotation.x = lerp(parts.arm.rotation.x, armX, 0.45);
      body.rotation.x = lerp(body.rotation.x, lean, 0.35);
      body.rotation.z = lerp(body.rotation.z, tilt, 0.3);
      if (parts.stars) {
        parts.stars.visible = stunned;
        parts.stars.rotation.y = this.time * 5;
      }

      // Colour cues: white flash = parry now, red = cannot be parried.
      // (2.21.1) The white of a blow landing no longer covers them. It used to win over everything for 0.12 s after
      // every hit, so an enemy struck five times a second stayed solid white: a boss under a full party was a white
      // shape whose wind-up colours never showed (seen filming the Spirit Realm's heart). Now a wind-up or a parry
      // cue always shows; one blow is a short white flash as before; and under steady blows the white comes as a
      // quick blink three times a second, with the enemy's own colours (burning, frozen, bleeding) between blinks.
      const lit = e.def.boss ? 0.3 : 1; // (2.48.0) a boss burning, chilled or slowed is lit by it, not painted: it stood solid blue or orange through most of a fight
      const struck = e.hitFlash > 0;
      v.whiteT = struck ? Math.min(1, (v.whiteT || 0) + dt) : 0;
      const telling = e.state === 'windup' || e.cue || e.state === 'dance';
      let red = false; if (e.state === 'dance') for (const t of world.telegraphs) if (t.dance && t.owner === e.id && !t.parryable && t.dur - t.t < 0.55) red = true; // (2.39.0) the next to land cannot be turned
      if (struck && !telling && (v.whiteT < 0.1 || (this.time * 3 + e.id * 0.37) % 1 < 0.2)) { const w = (e.def.boss ? 0.15 : (e.radius || 0.7) > 1.1 ? 0.32 : 0.5) * (this.lineBurn && this.lineBurn.length > 5 && this.time - this.lineBurn[this.lineBurn.length - 1] < 0.3 ? 0.45 : 1) /* (2.112.2) a whole pack struck: each lit less, so you see who they are */; this.setEmissive(mats, w * 1.06, w, w * 0.92); } // (2.45.0) lit by the blow, not painted over: at 0.8 a boss was a blank white shape in two frames of five (tools: a film of each ultimate)
      else if (e.state === 'windup' && !e.atk.parryable) {
        const pulse = 0.35 + 0.25 * Math.sin(this.time * 22);
        this.setEmissive(mats, pulse * 1.6, 0.02, 0.05);
      } else if (red) this.setEmissive(mats, 0.13 + 0.07 * Math.sin(this.time * 22), 0, 0.01); // (a breath of red: the ground says it, and the body is what you read)
      else if (e.cue && e.def.boss) this.setEmissive(mats, 0.1, 0.085, 0.045); // (2.39.0) a boss lit, not a white shape: how it stands is what you read
      else if (e.cue) this.setEmissive(mats, 1.3, 1.25, 1.05);
      else if (e.state === 'windup') {
        const k = e.t / e.dur;
        this.setEmissive(mats, 0.25 * k, 0.2 * k, 0.08 * k);
      } else if (e.vulnT > 0) this.setEmissive(mats, 0.2 * lit, 0.03 * lit, 0.28 * lit); // Sunder: purple
      else if (e.iceT > 0 || (e.state === 'stunned' && e.frostLock > 0.3)) this.setEmissive(mats, 0.38 * lit, 0.66 * lit, 0.92 * lit); // frozen solid; (2.21.0) and held in Deep Freeze's ice: the enemy itself is what is frozen
      else if (e.burnT > 0) {
        const k = Math.min(1, (e.burnStacks || 1) / (e.burnCap || 50)); // (0.56.3) hotter as the burn piles up
        this.setEmissive(mats, (0.38 + 0.35 * k + 0.08 * Math.sin(this.time * 14)) * lit, (0.13 + 0.12 * k) * lit, 0.0); // burning: orange flicker
        this.burnBlaze(e, v, k, dt, world); // (1.23) and the fire on it grows with every stack
        if (Math.random() < 0.2 + 0.8 * k) {
          const a = Math.random() * 6.283, r = (e.def.radius || 0.7) * 0.8;
          this.burst(e.x + Math.cos(a) * r, 0.5 + Math.random() * (v.height || 2) * 0.8, e.z + Math.sin(a) * r, { count: k > 0.66 ? 2 : 1, color: Math.random() < 0.5 ? 0xff6a1a : 0xffc060, speed: 0.6, up: 3 + 3 * k, gravity: -2, life: 0.5, size: 1 + k });
        }
      }
      else if (e.frostT > 0 && e.frostStacks > 0) {
        const k = e.frostStacks / (world.mods.frostMax || 6); // whiter the closer it is to shattering
        this.setEmissive(mats, (0.06 + 0.25 * k) * lit, (0.15 + 0.35 * k) * lit, (0.3 + 0.4 * k) * lit);
      }
      else if (e.bleedT > 0) this.setEmissive(mats, 0.28 * lit, 0.02 * lit, 0.04 * lit); // bleeding: dark red
      else if (e.slowT > 0 || world.slowT > 0) this.setEmissive(mats, 0.02 * lit, 0.08 * lit, 0.17 * lit); // slowed: cold blue
      else if (e.enraged) this.setEmissive(mats, 0.22, 0.03, 0.02);
      else if (world.map && world.map.realm && !world.map.battle) this.setEmissive(mats, 0.05, 0.13 + 0.03 * Math.sin(this.time * 2 + e.id), 0.24); // (2.21.0) in the Spirit Realm: what the blade has cut, lit a faint cold blue from inside
      else this.setEmissive(mats, 0, 0, 0);

      if (v.blazeRing && (v.blazeOn -= dt) <= 0) v.blazeRing.visible = false; // (1.23) the burn's ring, gone with the burn
      if (e.wyrmSign) { // (1.65) a sign-bearer: an amber wyrm's eye over it and a ring under it (worth ten kills of sign, and an Ember Plum)
        if (!v.signMark) {
          v.signMark = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.signTex(), transparent: true, depthWrite: false, depthTest: false }));
          v.signMark.renderOrder = 6; group.add(v.signMark);
          v.signRing = new THREE.Mesh(this.ringGeo(), new THREE.MeshBasicMaterial({ color: 0xffa23a, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }));
          v.signRing.position.y = 0.09; group.add(v.signRing);
        }
        const bob = Math.sin(this.time * 3 + e.id) * 0.12, inv = 1 / (group.scale.x || 1);
        v.signMark.visible = v.signRing.visible = true;
        v.signMark.position.y = ((e.def.height || 2) + 1.0 + bob) * inv; v.signMark.scale.setScalar(1.15 * inv);
        v.signRing.scale.setScalar((e.radius + 0.55 + 0.08 * Math.sin(this.time * 5)) * inv);
      } else if (v.signMark && v.signMark.visible) v.signMark.visible = v.signRing.visible = false;
      // (1.85) a running thief: a gold ring under it, closing as its time to get away runs out
      if (e.thiefK != null && !e.dead) {
        const k = Math.max(0.02, Math.min(1, e.thiefK));
        if (!v.thiefRing || v.thiefRingK == null || Math.abs(v.thiefRingK - k) > 0.02) {
          if (v.thiefRing) { group.remove(v.thiefRing); v.thiefRing.geometry.dispose(); }
          else v.thiefMat = new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide });
          v.thiefRing = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 40, 1, Math.PI / 2, k * Math.PI * 2).rotateX(-Math.PI / 2), v.thiefMat);
          v.thiefRing.position.y = 0.09;
          v.thiefRingK = k;
          group.add(v.thiefRing);
        }
        v.thiefRing.visible = true;
        v.thiefRing.scale.setScalar(e.radius + 0.75);
      } else if (v.thiefRing && v.thiefRing.visible) v.thiefRing.visible = false;
      // (1.83) held by a Guarding Wishkin: a rose ring, turning, under it
      if (e.kinOn != null && !e.dead) {
        if (!v.kinRing) {
          v.kinRing = new THREE.Mesh(this.sectorGeo(4.4, 0.92), new THREE.MeshBasicMaterial({ color: 0xff9ad0, transparent: true, opacity: 0.65, depthWrite: false, side: THREE.DoubleSide }));
          v.kinRing.position.y = 0.07;
          group.add(v.kinRing);
        }
        v.kinRing.visible = true;
        v.kinRing.rotation.y = -this.time * 2.5;
        v.kinRing.scale.setScalar(e.radius + 0.45);
      } else if (v.kinRing && v.kinRing.visible) v.kinRing.visible = false;
      // Second Death (on Last Rites): a broken purple ring that closes in until it goes off.
      if (e.markT > 0) {
        if (!v.markRing) {
          v.markRing = new THREE.Mesh(this.sectorGeo(5.2, 0.92), new THREE.MeshBasicMaterial({ color: 0xb07cff, transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide }));
          v.markRing.position.y = 0.08;
          group.add(v.markRing);
        }
        v.markRing.visible = true;
        v.markRing.rotation.y = this.time * 4;
        v.markRing.scale.setScalar((e.radius + 0.6) * (0.55 + 0.5 * Math.min(1, e.markT / 3)));
      } else if (v.markRing) v.markRing.visible = false;
      // (2.15.2) a skill pair's mark (sim/pairs.js): a ring of the subclass's colour, ticking round, that thins as it runs out
      if (e.pairT > 0 && !e.dead) {
        const P = PAIRS[PAIR_SPECS[e.pairK]];
        if (!v.pairRing) {
          v.pairRing = new THREE.Mesh(this.sectorGeo(6.0, 0.93) /* (2.21.0) a thin arc: it was a band a quarter of its radius wide, bright on every enemy of a pack (Ko Ko: "not a big fan") */, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
          v.pairRing.position.y = 0.1;
          group.add(v.pairRing);
        }
        if (P) v.pairRing.material.color.setHex(P.colour);
        v.pairRing.visible = true;
        v.pairRing.rotation.y = -this.time * 3;
        v.pairRing.material.opacity = 0.22 + 0.33 * Math.min(1, e.pairT / 2) * (0.75 + 0.25 * Math.sin(this.time * 10));
        v.pairRing.scale.setScalar(e.radius + 0.9);
      } else if (v.pairRing) v.pairRing.visible = false;
    }
    this.wyrmOmenStep(dt); // (1.65)
    this.poolsStep(world, dt); // (1.66)
    this.reworkStep(dt); // (1.67)
    if (this.guardDragons && this.guardDragons.size) { // (1.62) a wild wyrm caught, fled or left behind: its body goes
      for (const [key, D] of this.guardDragons) {
        if (typeof key === 'number') { // (28 Dec) a friend's own is kept under their number, and a number has no startsWith: with a friend's dragon and one of its brood in the air this threw every frame, and nothing after it was drawn
          if (!this.allyViews || !this.allyViews.has(key)) { this.dropDragon(key); this.dragonSeen && this.dragonSeen.delete(key); } // (they have left: it goes with them)
          continue;
        }
        if (!key.startsWith('wild') || (this.wildSeen && this.wildSeen.has(key))) continue;
        if (D.caught && (D.caught.t += dt) < D.caught.dur) { // (1.65) caught: it spins up into the light, smaller and smaller
          const C = D.caught, k = C.t / C.dur;
          this.guardDragon(key, C.x, C.z, true, dt, { look: D.look, wild: 3, k });
          if ((C.spark = (C.spark || 0) - dt) <= 0) { C.spark = 0.03; const a = C.t * 9, rr = 3.2 * (1 - k) + 0.4; this.vfx.emit({ x: C.x + Math.cos(a) * rr, y: 0.6 + 4.5 * k, z: C.z + Math.sin(a) * rr, n: 2, always: true, frame: 8, color: 0xffffff, color2: C.color, size: 0.3, life: 0.8, up: 2.2, speed: 0.4 }); }
          continue;
        }
        if (D.caught) this.wyrmCheer(D.caught);
        this.scene.remove(D.g);
        for (const W of [D.baseWyrm, ...Object.values(D.looks || {})]) if (W) { W.geo.dispose(); if (W.ownMat) W.ownMat.dispose(); }
        this.guardDragons.delete(key);
      }
      if (this.wildSeen) this.wildSeen.clear();
    }
    sigMarks(this, world); // (1.36.3) a Rime Brand's snowflake, a Chain Shot's chain
    for (const [id, v] of this.views) {
      if (!seen.has(id)) {
        this.views.delete(id);
        if (v.blazeRing) { this.scene.remove(v.blazeRing); v.blazeRing.material.dispose(); v.blazeRing = null; } // (1.23)
        if (this.wades) this.wades.delete("e" + id); // (1.13.8)
        v.deathT = 0;
        { // (2.14.0) the killing blow throws it back from the hero, up and away, before it falls (not a boss)
          const hp = v.by || world.player, g = v.model.group, dx = g.position.x - hp.x, dz = g.position.z - hp.z, d = Math.hypot(dx, dz) || 1;
          v.throwX = dx / d; v.throwZ = dz / d; v.throwT = v.boss ? 0 : 0.32; v.throwY0 = g.position.y;
          if (!v.boss) { // (2.54.0) Ko Ko: "the mob death animations need to be better, now they just jump into the floor": a hop on the spot, straight down. A body is knocked through the air now, further the harder the blow and the smaller it is, lands in its dust, skids, and lets go in the colour of what killed it
            const hard = (v.blow || 1) > 1.5 && !v.blowDot, H = v.height || 1.9, big = Math.max(0.35, Math.min(1.15, 1.9 / H));
            v.flyV = (v.blowDot ? 0.9 : hard ? 6.6 : 4.8) * big * (0.85 + Math.random() * 0.3); v.flyUp = (v.blowDot ? 0 : hard ? 6.4 : 4.7) * big * (0.85 + Math.random() * 0.3); v.flyY = 0; v.landed = 0;
            const byWho = v.by ? v.by.spec : world.player.spec; v.goneCol = SLAIN_COL[byWho] || null;
          }
          v.wait = v.boss || v.by ? 0 : this.meetIn || 0; // (2.27) it goes as the blow arrives
          v.airV = 0; v.air = v.boss ? 0 : v.air || 0; // killed in the air, it falls from there (it was on the ground in one picture)
          if (v.boss && v.rig && v.rig.slain) v.slow = v.rig.slain('boss') ? 2.7 : 0; // (2.27) to its knees, and over them where it knelt: a little longer before the ground takes it
          if (v.rig && v.rig.slain && !v.boss) {
            // which way it goes down: from the blow, and from which side it came (tools/models/fall-moves.js)
            const f = Math.PI / 2 - g.rotation.y, along = Math.cos(f) * v.throwX + Math.sin(f) * v.throwZ, r = Math.random(), hard = (v.blow || 1) > 1.5;
            const how = v.blowDot ? 'drop' : along > 0.35 ? 'front' : r < (hard ? 0.62 : 0.45) ? 'back' : r < (hard ? 1 : 0.78) ? 'spin' : 'drop';
            if (v.rig.slain(how, Math.sin(f) * v.throwX - Math.cos(f) * v.throwZ) && how !== 'drop') {
              const want = Math.PI / 2 - Math.atan2(v.throwZ, v.throwX) + (how === 'front' ? 0 : Math.PI) + (Math.random() - 0.5) * 0.5;
              v.slainTurn = Math.atan2(Math.sin(want - g.rotation.y), Math.cos(want - g.rotation.y)); // turned to fall the way it was sent
            }
            if (how === 'drop') v.throwSoft = 0.35;
          }
        }
        if (!(v.wait > 0)) this.setEmissive(v.model.mats, 1.4 * SLAIN_FLASH, 1.35 * SLAIN_FLASH, 1.2 * SLAIN_FLASH); // (2.14.0) a white flash as it goes (was 0.6)
        if (v.model.parts.stars) v.model.parts.stars.visible = false;
        if (v.markRing) v.markRing.visible = false;
        if (v.pairRing) v.pairRing.visible = false; // (2.15.2)
        this.corpses.push(v);
      }
    }
    for (const c of this.corpses) {
      if (c.wait > 0) { if ((c.wait -= dt) > 0) continue; this.setEmissive(c.model.mats, 1.4 * SLAIN_FLASH, 1.35 * SLAIN_FLASH, 1.2 * SLAIN_FLASH); }
      if (c.flyV != null) {
        // (2.54.0) through the air, down in its dust, a low bounce, and a skid to rest
        const G = c.model.group;
        c.flyUp -= 25 * dt; c.flyY += c.flyUp * dt;
        if (c.flyY <= 0) {
          const down = -c.flyUp; c.flyY = 0;
          if (!c.landed) { c.landed = 1; if (this.vfx && down > 1.5) this.vfx.emit({ x: G.position.x, y: 0.15, z: G.position.z, n: 7, frame: VF.SMOKE, smoke: true, color: 0xb8a890, size: 0.5, size1: 1.3, life: 0.5, speed: 2.4, up: 0.6, drag: 3, alpha: 0.34 }); c.flyUp = down > 3 ? down * 0.3 : 0; c.flyV *= 0.5; } else c.flyUp = 0;
          c.flyV *= Math.exp(-dt * 7);
        }
        G.position.x += c.throwX * c.flyV * dt; G.position.z += c.throwZ * c.flyV * dt;
      }
      if (c.throwT > 0) {
        // (2.14.0) thrown: 3.5 m a second back from the hero, slowing, in a little hop
        const k0 = c.throwT / 0.32, step = dt * 3.5 * k0 * 1.6;
        c.throwT -= dt;
        if (c.flyV == null) { c.model.group.position.x += c.throwX * step * (c.throwSoft || 1); c.model.group.position.z += c.throwZ * step * (c.throwSoft || 1); }
        c.hop = c.flyV != null ? c.flyY : Math.sin((1 - Math.max(0, c.throwT) / 0.32) * Math.PI) * 0.55 * (c.throwSoft || 1);
        if (c.slainTurn) { const part = Math.min(1, (dt / 0.32) * 2.5); c.model.group.rotation.y += c.slainTurn * part; c.slainTurn *= 1 - part; }
        const fl = Math.max(0.25, (1.4 - (0.32 - Math.max(0, c.throwT)) * 3.6) * SLAIN_FLASH); // (the flash fades over the throw)
        this.setEmissive(c.model.mats, fl, fl * 0.96, fl * 0.86);
      } else { c.hop = c.flyV != null ? c.flyY : 0; if (!c.dimmed) { c.dimmed = true; this.setEmissive(c.model.mats, 0.05, 0.05, 0.05); } }
      if (c.air > 0) { c.airV += 26 * dt; c.air = Math.max(0, c.air - c.airV * dt); c.hop += c.air; c.model.group.rotation.z *= Math.exp(-dt * 12); }
      if (c.rig) {
        // a rigged body falls the way it should, then sinks away
        c.rig.update(dt, { dead: true });
        c.deathT += dt / (c.slow || 1.8);
        const k = Math.min(1, c.deathT);
        const burn = c.model.mats.some((m) => m.userData.gone), gone = Math.max(0, (k - 0.36) / 0.64);
        if (burn && c.goneCol && !c.coloured) { c.coloured = true; for (const m of c.model.mats) if (m.userData.goneC) m.userData.goneC.value.set(...c.goneCol.rgb); }
        if (burn) for (const m of c.model.mats) if (m.userData.gone) m.userData.gone.value = gone;
        if (burn && gone > 0.42 && !c.unshaded) { c.unshaded = true; c.model.group.traverse((o) => { if (o.isMesh) o.castShadow = false; }); }
        c.model.group.position.y = -(burn ? 0 : Math.max(0, k - 0.65) * 2.2) + (c.hop || 0); // ((2.54.0) one that burns away stays where it lies)
        if (burn && gone > 0 && this.vfx && (c.mote = (c.mote || 0) - dt) <= 0 && this.corpses.length < 40) { // what it was goes up
          c.mote = c.boss ? 0.03 : 0.09; const w = c.boss ? 1.6 : 0.55, P = c.model.group.position;
          this.vfx.emit({ x: P.x + (Math.random() - 0.5) * w, y: 0.2 + Math.random() * w * 0.5, z: P.z + (Math.random() - 0.5) * w, n: 1, frame: 1, color: 0xfff0c8, color2: c.goneCol ? c.goneCol.hex : 0xffa850, size: 0.24, size1: 0.05, life: 0.9, speed: 0.3, up: 2.2, drag: 0.6 });
        }
        if (burn && gone > 0.45 && !c.let && !c.boss && this.vfx && this.corpses.length < 24) { // (2.54.0) and the wish that held it goes up, one small star
          c.let = true; const P = c.model.group.position; this.vfx.emit({ x: P.x, y: 0.4, z: P.z, n: 1, frame: VF.STAR, color: 0xffffff, color2: c.goneCol ? c.goneCol.hex : 0xffc060, size: 0.75, size1: 0.15, life: 1.1, speed: 0, up: 3.4, spin: 3, drag: 0.8 });
        }
        // (1.11.9) no fall of its own (the Stalker and the Frost Wolf): it goes over onto its side, then sinks away,
        // instead of standing there until the ground takes it
        if (c.rig.hasDeath === false) c.model.group.rotation.z = 1.35 * easeOut(Math.min(1, k / 0.35));
        if (k >= 1) {
          this.disposeGroup(c.model.group);
          c.done = true;
        }
        continue;
      }
      c.deathT += dt / 0.45;
      const k = Math.min(1, c.deathT);
      c.model.group.scale.setScalar(1 - easeOut(k) * 0.95);
      c.model.group.position.y = -k * 0.4 + (c.hop || 0);
      c.model.group.rotation.y += dt * 8;
      if (k >= 1) {
        this.disposeGroup(c.model.group);
        c.done = true;
      }
    }
    this.corpses = this.corpses.filter((c) => !c.done);
  }

  /** Haven's people (0.44): idle, a look about now and then, a greeting when you come close. */
  /** (0.56.4) Glimmers turn and bob; an unread one shines and sparkles, a read one is a faint glow. */
  syncGlimmers(world, dt) {
    if (!this.glimmers || !this.glimmers.length) return;
    const read = world.player.signs || [];
    const px = world.player.x, pz = world.player.z;
    for (const gl of this.glimmers) {
      const want = read.includes(gl.id) ? 0.25 : 1;
      gl.lit += (want - gl.lit) * Math.min(1, dt * 2);
      const t = this.time + gl.phase;
      const P = gl.parts;
      P.shard.rotation.y += dt * (0.4 + 0.8 * gl.lit);
      P.shard.position.y = gl.top + Math.sin(t * 1.6) * 0.12;
      P.glow.position.y = P.shard.position.y;
      P.shardMat.emissiveIntensity = 0.35 + 1.4 * gl.lit + 0.25 * gl.lit * Math.sin(t * 3);
      P.shardMat.opacity = 0.5 + 0.45 * gl.lit;
      P.coreMat.opacity = 0.2 + 0.7 * gl.lit;
      P.haloMat.opacity = (0.1 + 0.3 * gl.lit) * (0.8 + 0.2 * Math.sin(t * 2));
      P.glowMat.opacity = 0.05 + 0.16 * gl.lit;
      P.halo.scale.setScalar(1 + 0.08 * Math.sin(t * 2));
      // a few sparks drifting up from an unread one, only when you are near enough to see them
      if (gl.lit > 0.6 && Math.abs(gl.x - px) + Math.abs(gl.z - pz) < 40 && Math.random() < dt * 6) {
        const a = Math.random() * 6.283;
        this.burst(gl.x + Math.cos(a) * 0.5, 0.6 + Math.random() * 1.2, gl.z + Math.sin(a) * 0.5, { count: 1, color: Math.random() < 0.5 ? 0xffe2a0 : 0xfff8e8, speed: 0.3, up: 1.4, gravity: -0.6, life: 1.2, size: 0.9 });
      }
    }
  }

  /**
   * (2.77.2) A scene's direction for one person: { do: an act of render/acting.js, turn: 'you' | 'away' | 'rest' | an angle, carry: a weapon's
   * class, or null to put it down }. actEnd: the scene is over, and they go back to standing about.
   */
  act(id, how = {}) {
    const n = (this.people || []).find((q) => q.id === id);
    if (!n || !n.rig) return false;
    if (!n.actor) n.actor = makeActor(n.npc, n.rig);
    n.scene = { turn: how.turn || (n.scene && !n.scene.over ? n.scene.turn : 'you') };
    n.actor.play(how.do || 'listen');
    if (how.carry !== undefined) {
      n.actor.carry(null);
      if (how.carry) loadWeapon(how.carry.split(':')[0], 1, how.carry.split(':')[1] || null).then((w) => { if (!w || !n.scene || n.scene.over) return; const g = new THREE.Group(); w.rotation.z = -Math.PI / 2; g.add(w); g.scale.setScalar(how.size || 1); n.actor.carry(g); });
    }
    return true;
  }
  /** (2.94.0) Somebody goes and stands somewhere else (a dream's people: ui/dream.js): there at once, between two scenes. */
  preloadBodies(types) { preload(modelsFor(types)); }
  dreamShow(name, on) { const m = this.exploreGroup && this.exploreGroup.getObjectByName('dream-' + name); if (m) m.visible = on; }
  /** (2.118.0) A battle's fires (sim/battles.js): each as high as it burns, the ground warm round it as far as it warms; out, a thread of smoke and a cold ring to stand in. */
  battleFires(at, now, r, dt) {
    if (this.bFires && this.bFires.g !== this.exploreGroup) this.bFires = null; const g = this.exploreGroup; if (!g) return;
    if (!this.bFires) this.bFires = { g, list: at.map(([x, z]) => { const disc = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: this.glowTex(), color: 0xff7a24, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); disc.rotation.x = -Math.PI / 2; disc.position.set(x, 0.07, z); const ring = new THREE.Mesh(this.ringGeo(), new THREE.MeshBasicMaterial({ color: 0xffc080, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); ring.position.set(x, 0.08, z); ring.scale.setScalar(r); g.add(disc, ring); return { x, z, k: 0, t: 0, disc, ring }; }) };
    this.bFires.list.forEach((F, i) => {
      const v = now[i] || 0; F.k += (v - F.k) * Math.min(1, dt * 4); const q = 0.35 + 0.65 * F.k, flick = 1 + 0.07 * Math.sin(this.time * 11 + i * 2) + 0.05 * Math.sin(this.time * 17.3 + i); F.disc.scale.setScalar(r * 1.75 * q * flick); F.disc.material.opacity = v > 0 ? 0.6 * q * flick : F.k * 0.4; F.ring.material.color.setHex(v > 0 ? 0xffb060 : 0x9ac4ff); F.ring.material.opacity = v > 0 ? 0.16 : 0.34 + 0.14 * Math.sin(this.time * 4);
      if ((F.t -= dt) > 0) return; F.t = 0.05;
      if (v > 0) { this.vfx.emit({ x: F.x + (Math.random() - 0.5) * 0.5, y: 1.55, z: F.z + (Math.random() - 0.5) * 0.5, n: 1, frame: 3, color: 0xffd28a, color2: 0xff5a20, size: 1.15 * q, size1: 0.2, life: 0.65, up: 2.6 * q, speed: 0.2, always: true }); if (Math.random() < 0.2) this.vfx.emit({ x: F.x, y: 1.9, z: F.z, n: 1, frame: 10, color: 0xffb060, size: 0.12, life: 1.6, up: 2.2, speed: 0.6, drag: 0.5 }); }
      else if (Math.random() < 0.3) this.vfx.emit({ x: F.x, y: 1.5, z: F.z, n: 1, frame: 2, color: 0x8a94a8, color2: 0x404858, size: 0.5, size1: 1.1, life: 1.8, up: 1.1, speed: 0.15, always: true });
    });
  }
  /** (2.124.0) The tear, sewn up to `v` (0 to 1), and the thread from the one who sews it. */
  battleTear(v, f, dt) { const T = this.warTear; if (T && T.parent && T.userData.sew) T.userData.sew(v, dt, f ? (this.sewFrom = this.sewFrom || new THREE.Vector3()).set(f.x, 1.35, f.z) : null); }
  dreamFire(x, y, z, k = 1) { (this.townFires = this.townFires || []).push({ x, y, z, k, t: Math.random() * 0.1 }); }
  dressDream(D) { this.dreamStill = false; dressDream(this, D); } // (2.94.0)
  dreamGlove(x, z) { dropGlove(this, x, z); } // (2.111.0)
  /** (2.103.0) The Hip bone of a hero's model, looked up once. */
  hipOf(v) { const g = v && v.group; if (!g) return null; if (v.hipB && v.hipB.parent && v.hipOf === (v.rig || v.lookId)) return v.hipB; let H = null; g.traverse((o) => { if (!H && o.name === 'Hip') H = o; }); v.hipB = H; v.hipOf = v.rig || v.lookId; return H; }
  movePerson(id, x, z) { const g = this.npcGroups && this.npcGroups.get(id), n = (this.people || []).find((q) => q.id === id); if (g) g.position.set(x, 0, z); if (n) { n.x = x; n.z = z; } }
  actEnd() { for (const n of this.people || []) if (n.scene) { n.scene.over = true; n.scene.turn = 'rest'; n.actor.rest(); n.actor.carry(null); } this.sceneView = null; }

  syncPeople(world, dt) {
    if (!this.people || !this.people.length) return;
    const p = world.player;
    if (p.emote && p.emote.at !== this.emoteSeen) { // (2.48.0) they answer: the three nearest, one after the other, by turning to you and moving. (2.62.0) No bubble: it stood beside them, clear of their names, and seemed to come from nowhere. Bubbles are the players'
      this.emoteSeen = p.emote.at;
      const A = ANSWERS[p.emote.id];
      if (A) this.people.filter((n) => n.rig && Math.hypot(p.x - n.x, p.z - n.z) < 6.5).sort((a, b) => Math.hypot(p.x - a.x, p.z - a.z) - Math.hypot(p.x - b.x, p.z - b.z)).slice(0, 3).forEach((n, i) => { n.answer = { in: 0.6 + i * 0.35, how: A[0] }; });
    }
    for (const n of this.people) {
      if (!n.rig || (this.dreamStill && String(n.id || '').startsWith('lx_'))) continue; // (2.111.0) a dream may stop everybody where they are
      let gesture = null;
      if (n.scene) { // (2.77.2) in a scene (render/acting.js): turned where it says, doing what it says
        const T = n.scene.turn, want = T === 'away' ? Math.atan2(n.x - p.x, n.z - p.z) + 0.5 : T === 'rest' ? n.rest : typeof T === 'number' ? T : Math.atan2(p.x - n.x, p.z - n.z), d = Math.atan2(Math.sin(want - n.npc.rotation.y), Math.cos(want - n.npc.rotation.y));
        n.npc.rotation.y += d * Math.min(1, dt * 4); n.off = true; n.greeted = 20;
        n.rig.update(dt, {}); n.actor.tick(dt);
        if (n.scene.over && n.actor.done) n.scene = null;
        continue;
      }
      const near = Math.hypot(p.x - n.x, p.z - n.z) < 4.5;
      if (n.answer && (n.answer.in -= dt) <= 0) { gesture = n.answer.how; n.turned = 4; n.greeted = 20; n.answer = null; n.rig.update(dt, { gesture }); continue; }
      if (n.turned > 0 || n.off) { // turned to you while they answer, and back again
        n.turned -= dt;
        const want = n.turned > 0 ? Math.atan2(p.x - n.x, p.z - n.z) : n.rest, d = Math.atan2(Math.sin(want - n.npc.rotation.y), Math.cos(want - n.npc.rotation.y));
        n.npc.rotation.y += d * Math.min(1, dt * 6); n.off = n.turned > 0 || Math.abs(d) > 0.01;
      }
      if (near && n.greeted <= 0) {
        gesture = 'greet';
        n.greeted = 20;
      } else if ((n.next -= dt) <= 0) {
        n.next = 7 + Math.random() * 9;
        gesture = Math.random() < 0.5 ? 'look' : Math.random() < 0.5 ? 'agree' : 'relax';
      }
      if (!near && n.greeted > 0) n.greeted -= dt;
      n.rig.update(dt, { gesture });
    }
  }

  /**
   * Swap a hand-built body for its rigged model once that has loaded (0.44). The aura, marks and
   * everything else on the view stay; the body's own pieces are hidden.
   */
  upgradeCreature(v, spec) {
    if (!spec) return;
    // (0.56.2) its hand-built body stays hidden while the model loads (the aura and marks stay)
    const keep = (ch) => ch === v.aura || ch === v.markRing || ch === v.pairRing || ch === v.veil || ch === v.loot || ch === v.judge; // (0.84) the shroud and the stolen Faith stay too
    hideWhileLoading(v.model.group.children.filter((ch) => !keep(ch)), loadCreature(spec), () => !!v.model.group.parent && !v.rig);
    loadCreature(spec).then((tpl) => {
      if (!tpl || v.deathT !== undefined || !v.model.group.parent) return;
      const rig = makeCreature(tpl, spec);
      for (const ch of v.model.group.children) if (!keep(ch)) ch.visible = false;
      v.model.group.add(rig.group);
      v.rig = rig;
      v.model.mats = rig.mats;
    });
  }

  disposeGroup(group) {
    this.scene.remove(group);
    const shared = new Set(this.geoCache.values());
    // (1.9.21) every texture a material holds, not just its colour map: the ground's own (its paths and lands, kept
    // in its shader's uniforms) were left on the graphics card at every map change, and memory grew until the
    // browser froze. Shared and kept ones stay.
    const freeTex = (t) => { if (t && t.isTexture && !(t.userData && t.userData.keep)) t.dispose(); };
    const freeMat = (m) => {
      if (!m || !m.isMaterial) return;
      for (const k of DISPOSE_TEX) freeTex(m[k]);
      const u = (m.userData && m.userData.uniforms) || m.uniforms;
      if (u) for (const k in u) freeTex(u[k] && u[k].value);
      if (!m.userData.keep && !m.userData.shared) m.dispose(); // (0.81.1) the keep's people share theirs
    };
    group.traverse((o) => {
      if (o.isSkinnedMesh && o.skeleton) o.skeleton.dispose(); // (1.5) a rig's copy of its bones (a texture each): a Shadowdancer's every shadow left one
      if (o.geometry && !shared.has(o.geometry) && !o.geometry.userData.keep) o.geometry.dispose();
      if (Array.isArray(o.material)) o.material.forEach(freeMat);
      else freeMat(o.material);
    });
  }

  /** (0.95) One material for every shot of a colour (a fresh one per mote was a Windrunner borrower's lag). */
  shotMat(color) {
    this.shotMats = this.shotMats || new Map();
    let m = this.shotMats.get(color);
    if (!m) {
      m = new THREE.MeshBasicMaterial({ color });
      m.userData.shared = true;
      m.userData.color = color;
      this.shotMats.set(color, m);
    }
    return m;
  }
  syncProjectiles(world, alpha) {
    const seen = new Set();
    for (const pr of world.projectiles) {
      seen.add(pr.id);
      let m = this.projViews.get(pr.id);
      if (!m) {
        if (pr.kind === 'sig') m = sigShotView(this, pr); // (1.36) a signature skill's own shape
        else if (pr.kind === 'crescent' || (pr.kind === 'shot2' && (pr.fx === 'crescent' || pr.fx === 'moon'))) {
          // (0.60.2) Crimson Reach: a flat red arc, bowed the way it flies; (1.31.1) the Samurai's Crescent Moon, in steel
          // (1.60) Ko Ko: "berserker's small crescent slashes drawn look quite bad ... make them bigger and drawn nicely."
          // It was a thin bent tube. It is a blade of light now: a crescent thick at its middle and drawn to a point at
          // each horn, a white-hot edge on its leading side, a darker wake behind; one shape shared by every crescent.
          // (2.45.0) one plane and a shader: a hot line along the front, red light torn back from it in streaks. It was three flat shapes one on
          // another, a salmon wedge with a white rim: a slice of fruit on sand.
          this.crescentGeo ||= Object.assign(new THREE.PlaneGeometry(1.7, 2.3).rotateX(-Math.PI / 2).translate(0.35, 0, 0), { userData: { keep: true } });
          m = new THREE.Mesh(this.crescentGeo, crescentMat(pr.fx === 'moon' ? 0x5a86ff : 0xff2418, (pr.id * 0.37) % 20));
          m.material.color = new THREE.Color(); // (the shots' colour is set on it; the shader has its own)
          m.userData.lit = m.userData.glow = true; m.renderOrder = 9;
        } else {
          // (0.81.5) one shared shape for every shot (a fresh one per arrow was most of a Windrunner's lag)
          if (!this.shotGeo) {
            this.shotGeo = new THREE.IcosahedronGeometry(0.32, 1);
            this.shotGeo.userData.keep = true;
          }
          m = new THREE.Mesh(this.shotGeo, this.shotMat(0xd78bff)); // (0.95) a material shared by every shot of a colour
        }
        this.scene.add(m);
        this.projViews.set(pr.id, m);
      }
      if (pr.kind === 'sig') { sigShotStep(this, pr, m, alpha, SIG); continue; } // (1.36)
      if (pr.volley > 0) m.userData.volley = pr.volley; // (0.81.5) arrows folded into this one
      m.userData.kind = pr.kind;
      const own = pr.ice ? 0x9fe6ff : pr.fx === 'ley' ? 0xb48cff : { arrow: 0xfff0b0, spark: 0x8fd0ff, bolt: 0xff9a3a, orb: 0xc8f0ff, kunai: 0xe4d6ff, mote: 0xfff3b0, crescent: 0xff3a3a, lance: 0xfff0c0, eye: 0xffffff, holy: 0xfff4d8, shot2: pr.fx === 'crescent' ? 0xff3a3a : pr.fx === 'moon' ? 0xe8f0ff : 0xe4d6ff }[pr.kind]; // the hero's own shots (0.94: the Seraph's lance and eyes)
      m.userData.color = own || 0xd78bff;
      const want = own || (pr.reflected ? 0xbff2ff : pr.parryable ? 0xe7a8ff : COLORS.danger);
      if (m.material.userData.shared) {
        if (m.material.userData.color !== want) m.material = this.shotMat(want);
      } else m.material.color.set(want);
      m.position.set(lerp(pr.px, pr.x, alpha), 1.2, lerp(pr.pz, pr.z, alpha));
      m.scale.setScalar(pr.kind === 'orb' ? 2.5 : pr.kind === 'bolt' ? 1.7 : pr.kind === 'spark' ? 0.75 : pr.kind ? 0.55 : pr.reflected ? 1.3 : 1);
      m.userData.want = want; // (1.14) the shot's colour, for its look (red: cannot be parried; violet: can)
      m.userData.trailCol = !pr.kind && pr.fx && FX_COLOR[pr.fx] ? FX_COLOR[pr.fx] : null;
      if (pr.fx === 'kunaistorm' || pr.fx === 'kunai') this.asKunai(m);
      if (this.vfx && shotFx(this, pr, m)) {
        m.visible = false; // (1.14) drawn as what it is (vfx), not a ball
        continue;
      }
      if (pr.kind === 'bolt' || pr.kind === 'spark') {
        // (0.56.3) a Mage's bolts burn a trail behind them
        const big = pr.kind === 'bolt';
        this.burst(m.position.x, 1.2, m.position.z, { count: big ? 2 : 1, color: own, speed: big ? 1.4 : 0.8, up: 0.6, gravity: big && !pr.ice ? -1.5 : 0, life: big ? 0.5 : 0.3, size: big ? 1.5 : 1 });
      }
      if (!pr.kind && pr.fx && FX_COLOR[pr.fx] && Math.random() < 0.7) {
        // an enemy's shot leaves a trail of what it is made of (bile, spores, embers, frost, tears)
        this.burst(m.position.x, 1.2, m.position.z, { count: 1, color: FX_COLOR[pr.fx], speed: 0.5, up: 0.4, gravity: 0.5, life: 0.45, size: 1.2 });
      }
      if (pr.kind === 'mote') {
        m.scale.setScalar(0.8); // (0.95) a lighter wake: many of them fly at once
        if (Math.random() < 0.3) this.burst(m.position.x, 1.2, m.position.z, { count: 1, color: 0xfff3b0, speed: 0.4, up: 0.3, gravity: 0, life: 0.35, size: 1 });
      }
      if (pr.kind === 'crescent' || (pr.kind === 'shot2' && (pr.fx === 'crescent' || pr.fx === 'moon'))) {
        const a = Math.atan2(pr.z - pr.pz, pr.x - pr.px);
        const moon = pr.fx === 'moon';
        const w = Math.max(1.0, (pr.radius || 0.8) * 1.75); // (1.60) bigger: it is the blow, not a mark of it
        m.scale.set(w, 1, w);
        if (pr.x !== pr.px || pr.z !== pr.pz) m.rotation.set(0, -a, 0);
        m.position.set(m.position.x - Math.cos(a) * w * 0.7, 1.0, m.position.z - Math.sin(a) * w * 0.7);
        if (Math.random() < 0.8) this.burst(m.position.x + Math.cos(a) * w * 0.7, 1.0, m.position.z + Math.sin(a) * w * 0.7, { count: moon ? 2 : 1, color: moon ? 0xc8d8ff : 0xff5050, speed: 0.6, up: 0.3, gravity: 0, life: 0.3, size: 1.1 });
        if (moon) {
          // (1.31.1) the Crescent Moon: a broad white crescent with a blue glow under it, shedding sparks
          
          m.scale.set(w * 1.6, 1, w * 1.6);
          if (!m.userData.glow) {
            const g = new THREE.Mesh(m.geometry, new THREE.MeshBasicMaterial({ color: 0x5a7aff, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false }));
            g.scale.set(1.08, 4, 1.08);
            m.add(g);
            m.userData.glow = g;
          }
          if (Math.random() < 0.9) this.burst(m.position.x + Math.cos(a) * w, 1.0, m.position.z + Math.sin(a) * w, { count: 2, color: 0xffffff, speed: 1.2, up: 0.4, gravity: 0, life: 0.35, size: 1.2 });
        }
      }
      if (pr.kind === 'kunai') {
        // A thin blade pointing where it flies.
        this.asKunai(m);
        if (pr.x !== pr.px || pr.z !== pr.pz) m.rotation.set(0, Math.atan2(pr.x - pr.px, pr.z - pr.pz), pr.star ? this.time * 22 : 0);
        if (pr.star) { m.scale.setScalar(2.7); if (this.vfx) this.vfx.emit({ x: m.position.x, y: 1.2, z: m.position.z, n: 2, frame: VF.WISP, color: 0xffffff, color2: 0xb488ff, size: 0.7, size1: 0.1, life: 0.28, speed: 1.2 }); } // (2.82.0) every third throw
      }
      if (pr.kind === 'orb') {
        m.rotation.y += 0.12;
        m.rotation.x += 0.07;
        if (Math.random() < 0.8) this.burst(m.position.x, 1.2, m.position.z, { count: 2, color: 0xe8fbff, speed: 2.5, up: 1, gravity: 0, life: 0.5, size: 1.1 });
      }
      if (pr.kind !== 'mote' && Math.random() < (pr.kind === 'arrow' ? 0.3 : 0.6)) this.burst(m.position.x, 1.2, m.position.z, { count: 1, color: own || (pr.reflected ? 0x9fe8ff : 0xb44aff), speed: 0.6, up: 0.4, gravity: 0, life: 0.35, size: 0.9 });
    }
    for (const [id, m] of this.projViews) {
      if (!seen.has(id)) {
        this.burst(m.position.x, 1.2, m.position.z, { count: m.userData.kind === 'arrow' ? 4 : m.userData.kind === 'mote' ? 3 : 8, color: m.userData.color || 0xd78bff, speed: 4, up: 2 });
        if (m.userData.volley > 0) this.rainArrows(m.position.x, m.position.z, m.userData.volley);
        this.scene.remove(m);
        if (!m.geometry.userData.keep) m.geometry.dispose();
        if (!m.material.userData.shared) m.material.dispose();
        this.projViews.delete(id);
        if (m.userData.sig === 'wyrm') this.dropDragon('hound' + id); // (1.71.9) its real wyrm goes with it
      }
    }
    this.stepRain();
  }

  /**
   * (0.81.5) Arrows raining down where a Windrunner's volley lands: drawn only (the damage came with the
   * arrow that carried them), all in one instanced mesh, so a sky full of them costs one draw.
   */
  rainArrows(x, z, n, kind = 'arrow') {
    // (1.16.11) a second kind: the Umbral's kunai out of the dark (violet, short, broad blades)
    const key = kind === 'kunai' ? 'kunaiRain' : 'arrowRain';
    if (!this[key]) {
      const N = 256;
      const kunai = kind === 'kunai';
      const geo = kunai ? new THREE.ConeGeometry(0.13, 0.95, 4).rotateX(-Math.PI / 2).translate(0, 0, -0.47) : new THREE.BoxGeometry(0.09, 0.09, 1.6);
      if (!kunai) geo.translate(0, 0, -0.8); // the tip at the origin, the shaft trailing behind
      const mat = new THREE.MeshBasicMaterial({ color: kunai ? 0xc79bff : 0xfff0b0, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
      const mesh = new THREE.InstancedMesh(geo, mat, N);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.frustumCulled = false;
      this[key] = { mesh, live: [], N, next: 0, spark: kunai ? 0x9a5cff : 0xfff0b0, m: new THREE.Matrix4(), q: new THREE.Quaternion(), v: new THREE.Vector3(), d: new THREE.Vector3(), s: new THREE.Vector3(1, 1, 1), z: new THREE.Vector3(0, 0, 1) };
      const zero = new THREE.Matrix4().makeScale(0, 0, 0);
      for (let i = 0; i < N; i++) mesh.setMatrixAt(i, zero);
    }
    const R = this[key];
    if (R.mesh.parent !== this.scene) this.scene.add(R.mesh);
    const shown = Math.min(6, Math.max(1, Math.round(n)));
    for (let i = 0; i < shown; i++) {
      const a = Math.random() * Math.PI * 2, r = 0.3 + Math.random() * 1.1;
      const ex = x + Math.cos(a) * r, ez = z + Math.sin(a) * r;
      const from = Math.random() * Math.PI * 2;
      R.live.push({ slot: R.next, t: -i * 0.035, dur: 0.2, sx: ex + Math.cos(from) * 2.2, sy: 7.5, sz: ez + Math.sin(from) * 2.2, ex, ez });
      R.next = (R.next + 1) % R.N;
    }
    if (R.live.length > R.N) R.live.splice(0, R.live.length - R.N);
  }
  stepRain() {
    this.stepRainOf(this.arrowRain);
    this.stepRainOf(this.kunaiRain);
  }
  stepRainOf(R) {
    if (!R || !R.live.length) return;
    const dt = this.lastDt || 1 / 60;
    const zero = R.m.clone().makeScale(0, 0, 0);
    R.live = R.live.filter((a) => {
      a.t += dt;
      if (a.t < 0) {
        R.mesh.setMatrixAt(a.slot, zero);
        return true;
      }
      if (a.t >= a.dur) {
        R.mesh.setMatrixAt(a.slot, zero);
        if (Math.random() < 0.5) this.burst(a.ex, 0.2, a.ez, { count: 1, color: R.spark, speed: 1.5, up: 1.2, life: 0.25 });
        return false;
      }
      const k = a.t / a.dur;
      R.v.set(a.sx + (a.ex - a.sx) * k, a.sy * (1 - k) + 0.1, a.sz + (a.ez - a.sz) * k);
      R.d.set(a.ex - a.sx, -a.sy, a.ez - a.sz).normalize();
      R.q.setFromUnitVectors(R.z, R.d);
      R.m.compose(R.v, R.q, R.s);
      R.mesh.setMatrixAt(a.slot, R.m);
      return true;
    });
    R.mesh.instanceMatrix.needsUpdate = true;
  }

  /**
   * (1.68) Ko Ko: "Item drops should have better model (not drawn, but still easy to differentiate)". A drop shows
   * what it is: a weapon is its own class's weapon, in the look its rarity gives it, hanging point-down; a helm, a
   * cuirass and boots are models of their own; a ring is a band with a stone. Its rarity is the light, the
   * sparks and the fire round it (lootfx.js, 2.87.0), and a light of that colour on the thing itself. The gem stays until the
   * model has loaded, and for anything without one (a bow, for now).
   */
  lootModel(v, item, color) {
    const done = (obj, y, mats) => {
      if (!v.group.parent) return; // picked up before it loaded
      const T = v.glow ? v.glow.T : 0; v.lit = [];
      for (const m of mats) { if (m.emissive) { m.emissive.copy(T >= 7 ? new THREE.Color(0xff8a94) : color); m.emissiveIntensity = 0.18 + T * 0.05; v.lit.push(m); if (m.map && !m.emissiveMap) m.emissiveMap = m.map; } }
      const hold = new THREE.Group(); hold.add(obj); hold.position.y = y;
      // (1.70.1) compiled and its picture sent to the card before it is shown: the first drop of each kind on a map hitched the fight
      const show = () => { if (!v.group.parent) return; v.model = hold; v.modelY = y; v.gem.visible = false; v.group.add(hold); };
      if (this.warm) this.warm(hold).then(show, show); else show();
      if (v.glow) hold.scale.setScalar(v.glow.L.size);
    };
    const prop = (name, size, y) => loadProp(name).then((P) => {
      if (!P) return false;
      const m = new THREE.Mesh(P.geometry, P.material.clone());
      const sc = size / Math.max(P.size.x, P.size.y, P.size.z, 0.01);
      m.scale.setScalar(sc); m.castShadow = true;
      P.geometry.computeBoundingBox(); const b = P.geometry.boundingBox;
      m.position.set(-((b.min.x + b.max.x) / 2) * sc, -((b.min.y + b.max.y) / 2) * sc, -((b.min.z + b.max.z) / 2) * sc);
      done(m, y, [m.material]);
      return true;
    }).catch((e) => { console.warn('lootModel', e && e.message); return false; });
    if (item.slot === 'weapon' && item.cls === 'archer') prop('item_bow', 1.5, 0.95); // (1.70) a bow of our own making
    else if (item.slot === 'weapon') {
      const look = item.rarity >= 6 ? 'immortal' : item.rarity >= 4 ? 'ancient' : item.rarity >= 2 ? 'fine' : null;
      loadWeapon(item.cls, 1, look).then((g) => {
        if (!g) return;
        const W = WEAPON_MODELS[look && WEAPON_MODELS[`${item.cls}_${look}`] ? `${item.cls}_${look}` : item.cls], len = Math.max(1.1, Math.min(1.8, W.length * 1.25));
        g.scale.multiplyScalar(len / W.length);
        // shown to the camera, which looks down from above: the weapon lies in the plane the camera sees flat, its
        // point up the screen (a blade hung straight down showed only its pommel from up there). `face` turns it.
        g.rotation.x = -2.53;
        const mid = (0.5 - W.grip) * len; g.position.set(0, -0.57 * mid, 0.82 * mid);
        v.face = true;
        done(g, 1.0, g.userData.mats || []);
      }).catch((e) => console.warn('lootModel', e && e.message));
    } else if (PROPS['item_' + item.slot]) prop('item_' + item.slot, item.slot === 'ring' ? 0.7 : 1.05, 0.8);
  }
  syncLoot(world) {
    const seen = new Set();
    const me = world.cur ? world.cur.pid : undefined;
    for (const l of world.loot) {
      if (l.owner !== undefined && me !== undefined && l.owner !== me) continue; // a party friend's drop: only they see it
      seen.add(l.id);
      let v = this.lootViews.get(l.id);
      if (!v) {
        const color = new THREE.Color(l.item.set ? SET_COLOR : RARITIES[l.item.rarity].color); // set pieces glow green (0.29)
        const group = new THREE.Group();
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.32), new THREE.MeshBasicMaterial({ color }));
        group.add(gem); const glow = lootGlow(l.item, color); group.add(glow.group); this.scene.add(group);
        v = { group, gem, glow };
        this.lootModel(v, l.item, color); // (1.68) the thing itself, not a gem: a blade, a helm, a cuirass, boots, a ring
        v.born = (l.age || 0) < 0.3 ? this.time : -9; // (2.14.0) a fresh drop pops up out of the fallen and lands (one already lying there does not)
        this.lootViews.set(l.id, v);
      }
      v.group.position.set(l.x, 0, l.z);
      const L = v.glow.L, age = this.time - v.born, fresh = v.born > -9; let up = 0, turn = 0;
      if (fresh && age < L.air + 0.24) {
        // (2.14.0, 2.87.0) thrown up out of the fallen, turning, the higher the better it is; it comes down, gives a little, and lies there
        if (age < L.air) { const t = age / L.air; up = Math.sin(t * Math.PI) * L.high; turn = (1 - t) * (5 + L.high * 1.6); } else up = Math.sin(((age - L.air) / 0.24) * Math.PI) * 0.22;
      }
      if (!v.model) v.gem.visible = age > 2 && v.born > -9 || (v.gemT = (v.gemT || 0) + 1) > 240; // (only if the thing itself never comes)
      v.gem.position.y = 0.7 + up + Math.sin(this.time * 3 + l.id) * 0.15;
      v.gem.rotation.y = this.time * 2 + turn;
      const lie = (v.modelY || 0.85) * (L.size > 1 ? 0.5 + L.size * 0.5 : 1) + Math.sin(this.time * 2.2 + l.id) * 0.1;
      if (v.model) { v.model.position.y = lie + up; v.model.rotation.y = (v.face ? Math.atan2(this.camera.position.x - l.x, this.camera.position.z - l.z) + Math.sin(this.time * 1.4 + l.id) * 0.3 : this.time * 1.3 + l.id) + turn; }
      if (v.lit && L.breathe) { const b = 0.18 + v.glow.T * 0.05 + L.breathe * (0.5 + 0.5 * Math.sin(this.time * 2.4 + l.id)); for (const m of v.lit) m.emissiveIntensity = b; }
      const hp = this.hero && this.hero.group.position, away = hp ? Math.hypot(hp.x - l.x, hp.z - l.z) : 0;
      if (away < 34) lootStep(this, v.glow, l.x, l.z, lie, fresh ? up : -1 * (v.glow.landed ? 0 : 1) || 0, !fresh || age >= L.air, this.lastDt || 1 / 60, l.id, away > 24 ? 0.4 : world.loot.length > 14 ? 0.5 : 1);
    }
    for (const [id, v] of this.lootViews) {
      if (!seen.has(id)) {
        this.disposeGroup(v.group);
        this.lootViews.delete(id);
      }
    }
  }

  syncTelegraphs(world) {
    const seen = new Set();
    const now = performance.now() / 1000;
    for (const t of world.telegraphs) {
      if (t.quiet) continue; // (2.90.0) hers has its own rune on the ground: no plate under it
      seen.add(t.id);
      let v = this.teleViews.get(t.id);
      if (!v) {
        let geo;
        if (t.kind === 'arc') geo = this.sectorGeo(t.angle);
        else if (t.kind === 'ring') geo = this.sectorGeo(6.283, Math.max(0.05, Math.min(0.95, (t.inner || 0) / Math.max(0.1, t.radius))));
        else if (t.kind === 'circle') geo = this.discGeo();
        else geo = this.rectGeo();
        const mk = (opacity) => new THREE.MeshBasicMaterial({ transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });
        const base = new THREE.Mesh(geo, teleMaterial(t.kind === 'rect' ? 1 : 0, t.kind === 'ring' ? Math.max(0.05, Math.min(0.95, (t.inner || 0) / Math.max(0.1, t.radius))) : 0)); // (1.14) a warning that reads: rim, filling sweep, running bands
        const fill = new THREE.Mesh(geo, mk(0.4));
        fill.visible = false;
        base.position.y = 0.06;
        fill.position.y = 0.075;
        const group = new THREE.Group();
        group.add(base, fill);
        this.scene.add(group);
        v = { group, base, fill };
        this.teleViews.set(t.id, v);
      }
      const k = Math.min(1, t.t / t.dur);
      v.k = k;
      v.group.position.set(t.x, 0, t.z);
      v.group.rotation.y = -t.dir;
      if (t.dance === 3 && !v.safe) { v.safe = new THREE.Mesh(this.discGeo(), teleMaterial(0, 0)); v.safe.position.y = 0.09; v.safe.scale.set(t.inner, 1, t.inner); v.group.add(v.safe); } // (2.39.0) the one safe place, lit
      if (v.safe) { const Q = v.safe.material.uniforms; Q.uCol.value.set(0x9dffd8); Q.uK.value = 0; Q.uT.value = now; Q.uOp.value = 0.34; Q.uSize.value = t.inner; }
      const color = t.dance === 2 ? 0x9fc4ff : t.friendly ? COLORS.friendly : t.doom ? COLORS.doom : t.pool ? FX_COLOR[t.poolKind] || 0x9cff4a : !t.parryable ? COLORS.danger : t.cue ? COLORS.cue : t.dominion != null ? COLORS.dominion : COLORS.parryable;
      {
        v.group.visible = !t.soft;
        v.base.material.opacity = t.dominion != null ? 0.42 : 0.24;
      }
      const U = v.base.material.uniforms;
      U.uCol.value.set(color);
      U.uK.value = k;
      U.uT.value = now + t.id * 0.13;
      U.uOp.value = v.base.material.opacity;
      U.uAng.value = t.kind === 'arc' && t.angle < 6.1 ? t.angle : 0;
      U.uKill.value = t.killing ? 1 : 0;
      U.uCue.value = t.cue && t.parryable ? (t.dance ? 0.4 : 1) : 0;
      U.uSize.value = t.kind === 'rect' ? Math.max(1, t.width || 1) : Math.max(1, t.kind === 'arc' ? t.range : t.radius);
      v.fill.material.color.set(color);
      v.fill.visible = !t.killing;
      v.fill.material.opacity = t.doom || t.pool ? 0.6 : t.cue && t.parryable ? (t.dance ? 0.36 : 0.7) : t.dominion != null ? 0.62 : 0.4;
      if (t.kind === 'rect') {
        v.base.scale.set(t.length, 1, t.width);
        U.uLen.value = Math.max(1, t.length || 1);
        v.fill.scale.set(t.length * k, 1, t.width);
      } else {
        const size = t.kind === 'arc' ? t.range : t.radius;
        v.base.scale.set(size, 1, size);
        v.fill.scale.set(size * k, 1, size * k);
      }
    }
    for (const [id, v] of this.teleViews) {
      if (!seen.has(id)) {
        this.scene.remove(v.group);
        v.base.material.dispose();
        v.fill.material.dispose();
        if (v.safe) v.safe.material.dispose();
        this.teleViews.delete(id);
        if (this.vfx && v.k > 0.97 && v.group.visible) this.vfx.emit({ x: v.group.position.x, y: 0.3, z: v.group.position.z, n: 6, frame: 1, color: v.base.material.uniforms.uCol.value.getHex(), size: 0.3, life: 0.3, speed: 4, up: 2, stretch: 1.5 }); // (1.14) a spark where it went off
      }
    }
  }

  /**
   * (0.99.4) A held skill: a thin ring at its range round the hero, and the ground it will cover (a circle where
   * it lands, its line or dash path, its cone, or a circle round you). `this.skillAim` comes from src/ui/aim.js
   * (skillPreview) every frame, or null. Cool blue, so it never reads as Deadeye's gold; a miracle's is gold.
   */
  syncSkillAim() {
    const a = this.skillAim;
    // (1.36) a signature skill's indicator is made of parts of its own (render/sigfx.js)
    if (a && a.shape === 'sig') { if (this.skView) this.skView.group.visible = false; if (this.ambSweet) this.ambSweet.visible = false; sigAim(this, a, 0.09); return; }
    sigAim(this, null);
    if (!a) {
      if (this.skView) this.skView.group.visible = false;
      if (this.ambSweet) this.ambSweet.visible = false;
      return;
    }
    if (!this.skView) {
      // (drawn just over the ground and pulled toward the eye: over the shoulder the view grazes the ground, and a
      // shape lying on it would lose to it)
      const mat = (opacity) => new THREE.MeshBasicMaterial({ color: 0x8fd8ff, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
      const thin = this.geo('thinring', () => new THREE.RingGeometry(0.975, 1, 96).rotateX(-Math.PI / 2));
      const group = new THREE.Group();
      const range = new THREE.Mesh(thin, mat(0.5));
      const fill = new THREE.Mesh(this.discGeo(), mat(0.16));
      const edge = new THREE.Mesh(thin, mat(0.85));
      const band = new THREE.Mesh(this.rectGeo(), mat(0.16));
      const sideL = new THREE.Mesh(this.rectGeo(), mat(0.7));
      const sideR = new THREE.Mesh(this.rectGeo(), mat(0.7));
      const tip = new THREE.Mesh(thin, mat(0.85));
      const cone = new THREE.Mesh(this.sectorGeo(1.6), mat(0.18));
      // over the shoulder, a low wall of light round where it lands: a flat ring seen from eye height is a thread
      const wallGeo = this.geo('aimwall', () => {
        const g = new THREE.CylinderGeometry(1, 1, 1, 64, 1, true).translate(0, 0.5, 0);
        const col = [];
        const pos = g.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const k = 1 - pos.getY(i); // bright at its foot, gone at its top
          col.push(k, k, k);
        }
        g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
        return g;
      });
      const wallMat = mat(0.55);
      wallMat.vertexColors = true;
      const wall = new THREE.Mesh(wallGeo, wallMat);
      const lock = new THREE.Mesh(thin, mat(0.95)); // (1.4.1) a ring on the enemy a kunai will chase
      for (const m of [range, fill, edge, band, sideL, sideR, tip, cone, wall, lock]) m.renderOrder = 3;
      group.add(range, fill, edge, band, sideL, sideR, tip, cone, wall, lock);
      this.scene.add(group);
      this.skView = { group, range, fill, edge, band, sideL, sideR, tip, cone, wall, lock, mats: [range, fill, edge, band, sideL, sideR, tip, cone, wall, lock].map((m) => m.material), free: null };
      // (1.71.5) Ko Ko: "All the skill indicators look to basic please fix all" ... "make it like league (Do not copy
      // exactly)": the reach, the circle where it lands, the line and the cone are drawn by shaders of our own
      // (render/aimfx.js): a crisp ivory edge with a glow inside, a fill that grows toward the far end, a fine second line
      // and diamond notches, a star at a circle's heart, an arrowhead where a shot ends. The old flat pieces stay hidden.
      const disc = this.discGeo();
      range.geometry = disc; range.material = aimCircleMat({ fill: 0, ticks: 0, star: 0, line: 0.035, glow: 0.12 }); // (1.71.6) the reach: a fine line, no fill
      fill.material = aimCircleMat({ fill: 0.13, ticks: 1, star: 1, glow: 0.3 });
      band.material = aimBandMat({ arrow: 1 });
      tip.geometry = disc; tip.material = aimCircleMat({ fill: 0.12, ticks: 0, star: 1 });
      cone.material = aimSectorMat();
      lock.geometry = disc; lock.material = aimCircleMat({ fill: 0.05, ticks: 0, star: 0, line: 0.05 });
      edge.visible = sideL.visible = sideR.visible = false;
      this.skView.aimMats = [range.material, fill.material, band.material, tip.material, cone.material, lock.material];
      this.skView.mats = [edge.material, sideL.material, sideR.material, wall.material];
    }
    const v = this.skView, y = 0.09;
    v.group.visible = true;
    if (v.free !== !!a.free) {
      v.free = !!a.free;
      for (const m of v.mats) m.color.setHex(a.free ? 0xffd27a : 0x9fd8ff);
      aimColour(v.aimMats, !!a.free);
    }
    const pulse = 0.9 + 0.1 * Math.sin(this.time * 5);
    for (const m of v.aimMats) { m.uniforms.uT.value = this.time; m.uniforms.uOp.value = pulse; }
    // the reach, round the hero
    v.range.visible = a.range > 0 && a.shape !== 'self' && a.shape !== 'line' && a.shape !== 'cone';
    if (v.range.visible) {
      v.range.position.set(a.hx, y, a.hz);
      v.range.scale.setScalar(a.range);
      v.range.material.uniforms.uR.value = a.range;
    }
    const circ = a.shape === 'circle' || a.shape === 'target' || a.shape === 'self' || a.shape === 'swap'; // (1.4.1) the swap: a ring on the afterimage
    v.fill.visible = circ; v.edge.visible = false;
    if (circ) {
      const r = a.shape === 'target' ? 0.9 : Math.max(0.6, a.radius);
      v.fill.position.set(a.tx, y + 0.005, a.tz);
      v.fill.scale.setScalar(r);
      v.fill.material.uniforms.uR.value = r;
      v.fill.material.uniforms.uTicks.value = a.shape === 'target' ? 0 : 1;
    }
    v.wall.visible = false;
    if (v.wall.visible) {
      v.wall.position.set(a.tx, 0, a.tz);
      v.wall.scale.set(v.fill.scale.x, 0.9 * pulse, v.fill.scale.x);
    }
    const lined = a.shape === 'line' || a.shape === 'path' || a.shape === 'swap';
    v.lock.visible = !!a.lock;
    if (a.lock) {
      v.lock.position.set(a.lock.x, y + 0.01, a.lock.z);
      v.lock.scale.setScalar(a.lock.r * (0.9 + 0.12 * Math.sin(this.time * 9)));
      v.lock.material.uniforms.uR.value = v.lock.scale.x;
    }
    v.band.visible = lined; v.sideL.visible = v.sideR.visible = false;
    v.tip.visible = a.shape === 'path';
    if (lined) {
      const len = Math.max(0.5, a.len || a.range), w = Math.max(0.6, a.width || 1.2);
      const c = Math.cos(a.dir), sn = Math.sin(a.dir), nx = -sn, nz = c;
      v.band.position.set(a.hx, y, a.hz);
      v.band.rotation.y = -a.dir;
      v.band.scale.set(len, 1, w);
      v.band.material.uniforms.uLen.value = len; v.band.material.uniforms.uW.value = w;
      v.band.material.uniforms.uArrow.value = a.shape === 'path' ? 0 : 1; // (a dash ends in the circle where you land)
      for (const [m, k] of [[v.sideL, 1], [v.sideR, -1]]) {
        m.position.set(a.hx + nx * (w / 2) * k, y + 0.004, a.hz + nz * (w / 2) * k);
        m.rotation.y = -a.dir;
        m.scale.set(len, 1, 0.07);
      }
      if (v.tip.visible) {
        v.tip.position.set(a.hx + c * len, y + 0.005, a.hz + sn * len);
        v.tip.scale.setScalar(0.9);
        v.tip.material.uniforms.uR.value = 0.9;
      }
    }
    // (1.16.13) shown on its own all the while (Dawnbreaker's sweet spot as the Aegis): no blue cone, only a soft gold
    // crescent where the sweet spot lies, brightest at its outer edge, fading at its sides, turning smoothly after the cursor
    if (a.ambient) {
      for (const m of [v.range, v.fill, v.edge, v.band, v.sideL, v.sideR, v.tip, v.cone, v.wall, v.lock, v.sweet]) if (m) m.visible = false;
      this.syncAmbientSweet(a, y);
      return;
    }
    if (this.ambSweet) this.ambSweet.visible = false;
    v.cone.visible = a.shape === 'cone';
    if (v.cone.visible) {
      const g = this.sectorGeo(a.angle);
      if (v.cone.geometry !== g) v.cone.geometry = g;
      v.cone.position.set(a.hx, y, a.hz);
      v.cone.rotation.y = -a.dir;
      v.cone.scale.setScalar(Math.max(0.5, a.len || a.range));
      v.cone.material.uniforms.uR.value = v.cone.scale.x; v.cone.material.uniforms.uHalf.value = a.angle / 2;
    }
    // (1.16.2) the sweet spot: the outer part of the swing in gold (Dawnbreaker)
    if (!v.sweet) {
      v.sweet = new THREE.Mesh(this.sectorGeo(1.6, 0.65), new THREE.MeshBasicMaterial({ color: 0xffc23a, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -7 }));
      v.sweet.renderOrder = 4;
      v.group.add(v.sweet);
    }
    v.sweet.visible = a.shape === 'cone' && a.sweet > 0;
    if (v.sweet.visible) {
      const g = this.sectorGeo(a.angle, a.sweet);
      if (v.sweet.geometry !== g) v.sweet.geometry = g;
      v.sweet.position.set(a.hx, y + 0.006, a.hz);
      v.sweet.rotation.y = -a.dir;
      v.sweet.scale.setScalar(Math.max(0.5, a.len || a.range));
      v.sweet.material.opacity = 0.26 + 0.1 * Math.sin(performance.now() / 180);
    }
  }

  /** (1.16.13) The sweet spot shown on its own (see syncSkillAim): a soft gold crescent, lifted onto the hills. */
  syncAmbientSweet(a, y) {
    if (!this.ambSweet) {
      const mat = new THREE.ShaderMaterial({
        uniforms: { uIn: { value: 0.65 }, uHalf: { value: 0.8 }, uOp: { value: 0.3 }, uT: { value: 0 }, awHeight: { value: heightTex } },
        vertexShader: `uniform sampler2D awHeight; varying vec2 vL;
          void main() {
            vL = vec2(position.x, -position.z);
            vec4 w = modelMatrix * vec4(position, 1.0);
            w.y += texture2D(awHeight, (w.xz + ${T_HALF.toFixed(1)}) / ${T_SIZE.toFixed(1)}).r;
            gl_Position = projectionMatrix * viewMatrix * w;
          }`,
        fragmentShader: `uniform float uIn; uniform float uHalf; uniform float uOp; uniform float uT; varying vec2 vL;
          void main() {
            float r = length(vL);
            float t = clamp((r - uIn) / max(0.01, 1.0 - uIn), 0.0, 1.0);
            float ang = abs(atan(vL.y, vL.x));
            float side = 1.0 - smoothstep(uHalf * 0.72, uHalf, ang);
            float body = smoothstep(0.0, 0.35, t) * (0.25 + 0.55 * t);
            float rim = smoothstep(0.9, 0.985, r) * (1.0 - smoothstep(0.985, 1.0, r));
            float inner = smoothstep(uIn - 0.02, uIn + 0.01, r) * (1.0 - smoothstep(uIn + 0.01, uIn + 0.04, r));
            float shimmer = 0.85 + 0.15 * sin(uT * 3.0 + r * 9.0);
            vec3 col = mix(vec3(1.0, 0.66, 0.2), vec3(1.0, 0.93, 0.7), rim);
            gl_FragColor = vec4(col, uOp * side * shimmer * (body + rim * 1.6 + inner * 0.5));
          }`,
        transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -7,
      });
      this.ambSweet = new THREE.Mesh(this.sectorGeo(1.6, 0.55), mat);
      this.ambSweet.renderOrder = 4;
      this.scene.add(this.ambSweet);
      this.ambDir = a.dir;
    }
    const m = this.ambSweet, U = m.material.uniforms;
    if (!Number.isFinite(this.ambDir)) this.ambDir = a.dir;
    let d = a.dir - this.ambDir;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    this.ambDir += d * Math.min(1, (this.lastDt || 1 / 60) * 14); // (turns after the cursor, never snaps)
    const inner = Math.max(0.05, Math.min(0.95, a.sweet - 0.08));
    const g = this.sectorGeo(a.angle, inner);
    if (m.geometry !== g) m.geometry = g;
    U.uIn.value = a.sweet;
    U.uHalf.value = a.angle / 2;
    U.uT.value = this.time;
    m.position.set(a.hx, y + 0.01, a.hz);
    m.rotation.y = -this.ambDir;
    m.scale.setScalar(Math.max(0.5, a.len || a.range));
    m.visible = true;
  }

  /**
   * (0.61.2) A held skill shot (Deadeye): its whole line on the ground, gold sparks running down it, a
   * sight at the far end, and a mark on each enemy it would hit, brightest on the first. `this.aim` is set
   * by main.js every frame from src/ui/aim.js, or null.
   */
  syncAim(world, heroPos) {
    const aim = this.aim;
    if (!aim) {
      if (this.aimView) this.aimView.group.visible = false;
      return;
    }
    if (!this.aimView) {
      const mat = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
      const group = new THREE.Group();
      const line = new THREE.Group(); // turns with the aim; +X runs down the shot
      const band = new THREE.Mesh(this.rectGeo(), mat(0xffc860, 0.14));
      const edgeL = new THREE.Mesh(this.rectGeo(), mat(0xffc860, 0.55));
      const edgeR = new THREE.Mesh(this.rectGeo(), mat(0xffc860, 0.55));
      const core = new THREE.Mesh(this.rectGeo(), mat(0xfff2c8, 0.35));
      const sparks = [];
      for (let i = 0; i < 9; i++) {
        const m = new THREE.Mesh(this.rectGeo(), mat(0xfff6dc, 0.8));
        line.add(m);
        sparks.push(m);
      }
      const sight = new THREE.Mesh(this.ringGeo(), mat(0xffe2a0, 0.9));
      const sightDot = new THREE.Mesh(this.discGeo(), mat(0xffd27a, 0.35));
      line.add(band, edgeL, edgeR, core, sight, sightDot);
      group.add(line);
      const marks = [];
      for (let i = 0; i < 4; i++) {
        const ring = new THREE.Mesh(this.ringGeo(), mat(i === 0 ? 0xffd27a : 0xffe9b8, i === 0 ? 1 : 0.6));
        const disc = new THREE.Mesh(this.discGeo(), mat(0xffc860, i === 0 ? 0.3 : 0.14));
        group.add(ring, disc);
        marks.push({ ring, disc });
      }
      this.scene.add(group);
      this.aimView = { group, line, band, edgeL, edgeR, core, sparks, sight, sightDot, marks };
    }
    const v = this.aimView;
    v.group.visible = true;
    // (0.62) the whole line turns red the moment an enemy is on it: locked on, no need to check the minimap
    const locked = aim.hits.length > 0;
    if (v.locked !== locked) {
      v.locked = locked;
      const set = (m, gold, red) => m.material.color.setHex(locked ? red : gold);
      set(v.band, 0xffc860, 0xff3a3a);
      set(v.edgeL, 0xffc860, 0xff5050);
      set(v.edgeR, 0xffc860, 0xff5050);
      set(v.core, 0xfff2c8, 0xffb0a0);
      set(v.sight, 0xffe2a0, 0xff7060);
      set(v.sightDot, 0xffd27a, 0xff4a3a);
      for (const sp of v.sparks) set(sp, 0xfff6dc, 0xffd0c0);
      v.band.material.opacity = locked ? 0.22 : 0.14;
      v.marks.forEach((mk, i) => {
        mk.ring.material.color.setHex(i === 0 ? 0xff3a3a : 0xff8070);
        mk.disc.material.color.setHex(0xff3a3a);
      });
    }
    const hx = heroPos ? heroPos.x : aim.x, hz = heroPos ? heroPos.z : aim.z;
    const w = aim.width, R = aim.range;
    v.line.position.set(hx, 0, hz);
    v.line.rotation.y = -aim.dir;
    v.band.position.set(0, 0.09, 0);
    v.band.scale.set(R, 1, w);
    v.edgeL.position.set(0, 0.1, -w / 2);
    v.edgeL.scale.set(R, 1, 0.09);
    v.edgeR.position.set(0, 0.1, w / 2);
    v.edgeR.scale.set(R, 1, 0.09);
    v.core.position.set(0, 0.1, 0);
    v.core.scale.set(R, 1, 0.12);
    // sparks run down the line, so it reads as a shot about to be loosed, not a drawing on the floor
    const n = v.sparks.length;
    for (let i = 0; i < n; i++) {
      const f = (i / n + this.time * 0.55) % 1;
      const m = v.sparks[i];
      m.position.set(f * R, 0.11, 0);
      m.scale.set(0.45, 1, w * 0.8);
      m.material.opacity = 0.7 * Math.sin(f * Math.PI);
    }
    const pulse = 1 + Math.sin(this.time * 8) * 0.08;
    v.sight.position.set(R, 0.12, 0);
    v.sight.scale.setScalar(1.1 * pulse);
    v.sightDot.position.set(R, 0.1, 0);
    v.sightDot.scale.setScalar(0.5);
    for (let i = 0; i < v.marks.length; i++) {
      const h = aim.hits[i];
      const mk = v.marks[i];
      mk.ring.visible = mk.disc.visible = !!h;
      if (!h) continue;
      const r = (h.e.radius || 0.6) + (i === 0 ? 0.7 : 0.45);
      mk.ring.position.set(h.e.x, 0.14, h.e.z);
      mk.ring.scale.setScalar(r * (i === 0 ? pulse : 1));
      mk.disc.position.set(h.e.x, 0.12, h.e.z);
      mk.disc.scale.setScalar(r);
    }
  }

  syncMarkers(world) {
    const p = world.player;
    const place = (ring, id, pulse) => {
      const e = id != null ? world.enemyById(id) : null;
      const v = e && this.views.get(e.id);
      ring.visible = !!v;
      if (v) {
        ring.position.x = v.model.group.position.x;
        ring.position.z = v.model.group.position.z;
        ring.scale.setScalar(e.radius * 1.5 + (pulse ? Math.sin(this.time * 6) * 0.05 : 0));
      }
    };
    place(this.targetRing, p.targetId, true);
    place(this.hoverRing, this.hoverId !== p.targetId && !(world.delve && world.delve.battle && world.delve.state === 'watch') ? this.hoverId : null, false); // (2.117.0) not in a scene: it stood round whoever was in the middle of the picture
  }

  /**
   * (1.26) The quest trail's walk ([{ x, z }], from the hero; null: none) and its colour. (1.29) Two can be drawn at
   * once: slot 0, and slot 1 (the side quest pinned for you, beside the main quest's).
   */
  setTrail(pts, color, slot = 0) {
    this.trails = this.trails || [{}, {}];
    const S = this.trails[slot ? 1 : 0];
    S.pts = pts && pts.length > 1 ? pts : null;
    if (color != null) S.col = color;
  }

  /**
   * (1.26) The quest trail, drawn: small soft lights on the ground a stride and a half apart, from just ahead of you
   * along the way the quest wants (round trees, rocks and walls), up to 26 m of it. They drift slowly toward where it
   * leads, a brighter swell passing along them now and then; faint near your feet, fading out at the far end.
   * (1.29) The second one runs half a stride out of step and a little to the side, so where both go the same way they
   * read as two lines, not one muddled one.
   */
  stepQuestTrail(dt) {
    const WHITE_C = (this.whiteC = this.whiteC || new THREE.Color(1, 1, 1));
    // (2.6.3) Ko Ko: "The subtle dotted line can easily be missed early on, and sometimes the trail can be hard to see on
    // certain background (should make it moving colors)". The soft dots are arrows now, larger and closer together, each
    // pointing the way, on a dark ground of their own; the first trail runs through moving colours (a band of hues
    // drifting along it toward where it leads), the second keeps its own colour with a pulse. Where it leads: a beacon
    // (stepBeacon), and an arrow at the screen's edge while that is out of sight.
    const N = 26, GAP = 1.2, REACH = 30;
    this.trails = this.trails || [{}, {}];
    if (!this.qTrailMat) {
      const cv = document.createElement('canvas');
      cv.width = cv.height = 64;
      const cx = cv.getContext('2d');
      // a chevron pointing +x, with a soft glow round it
      cx.lineCap = 'round'; cx.lineJoin = 'round';
      cx.strokeStyle = 'rgba(255,255,255,0.35)'; cx.lineWidth = 20;
      cx.beginPath(); cx.moveTo(22, 12); cx.lineTo(44, 32); cx.lineTo(22, 52); cx.stroke();
      cx.strokeStyle = 'rgba(255,255,255,1)'; cx.lineWidth = 10;
      cx.beginPath(); cx.moveTo(22, 12); cx.lineTo(44, 32); cx.lineTo(22, 52); cx.stroke();
      this.qTrailGeo = new THREE.PlaneGeometry(0.8, 0.8); // (2.6.5) a little smaller, and dimmer below
      this.qTrailGeo.rotateX(-Math.PI / 2);
      const tex = new THREE.CanvasTexture(cv);
      this.qTrailMat = new THREE.MeshBasicMaterial({ color: 0xffffff, map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
      // under each arrow a soft dark ground: light on pale ground (Lacuna's tiles, snow, sand) still shows
      const cu = document.createElement('canvas');
      cu.width = cu.height = 32;
      const ux = cu.getContext('2d'), gr = ux.createRadialGradient(16, 16, 0, 16, 16, 16);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      ux.fillStyle = gr; ux.fillRect(0, 0, 32, 32);
      this.qTrailUnderGeo = new THREE.PlaneGeometry(1.5, 1.5);
      this.qTrailUnderGeo.rotateX(-Math.PI / 2);
      this.qTrailUnderMat = new THREE.MeshBasicMaterial({ color: 0x05070d, map: new THREE.CanvasTexture(cu), transparent: true, opacity: 0.45, depthWrite: false, toneMapped: false });
      this.qTrailRot = new THREE.Matrix4();
    }
    const hp = this.hero && this.hero.group ? this.hero.group.position : null;
    const hsl = { h: 0, s: 0, l: 0 };
    for (let slot = 0; slot < 2; slot++) {
      const S = this.trails[slot], pts = S.pts;
      if (!S.T) {
        if (!pts) continue;
        const mesh = new THREE.InstancedMesh(this.qTrailGeo, this.qTrailMat, N);
        mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3);
        mesh.frustumCulled = false;
        mesh.renderOrder = 2;
        this.scene.add(mesh);
        const under = new THREE.InstancedMesh(this.qTrailUnderGeo, this.qTrailUnderMat, N);
        under.frustumCulled = false;
        under.renderOrder = 1;
        this.scene.add(under);
        S.T = { mesh, under, flow: 0, m: new THREE.Matrix4(), c: new THREE.Color(), base: new THREE.Color(), hue: new THREE.Color() };
      }
      const T = S.T;
      if (!pts) { T.mesh.visible = T.under.visible = false; continue; }
      T.mesh.visible = T.under.visible = true;
      T.flow = (T.flow + dt * 1.6) % GAP; // drifting along, toward it
      const way = hp ? [{ x: hp.x, z: hp.z }, ...pts.slice(1)] : pts;
      const lens = [];
      let total = 0;
      for (let i = 1; i < way.length; i++) { const l = Math.hypot(way[i].x - way[i - 1].x, way[i].z - way[i - 1].z); lens.push(l); total += l; }
      const end = Math.min(total - 0.6, REACH);
      T.base.setHex(S.col || 0xffd88a);
      T.base.getHSL(hsl);
      const side = slot ? 0.45 : 0, lag = slot ? GAP / 2 : 0;
      let n = 0, seg = 0, segStart = 0;
      for (let d = 1.2 + ((T.flow + lag) % GAP); d < end && n < N; d += GAP) {
        while (seg < lens.length - 1 && d > segStart + lens[seg]) { segStart += lens[seg]; seg++; }
        const L = lens[seg], k = L > 0 ? (d - segStart) / L : 0;
        const dx = way[seg + 1].x - way[seg].x, dz = way[seg + 1].z - way[seg].z;
        let x = way[seg].x + dx * k, z = way[seg].z + dz * k;
        if (side && L > 0) { x += (-dz / L) * side; z += (dx / L) * side; }
        const near = Math.min(1, (d - 1.0) / 1.6), far = Math.min(1, (end - d) / 3);
        const fade = Math.max(0, near) * Math.max(0, far);
        const swell = 0.5 + 0.5 * Math.max(0, Math.cos((d - this.time * 7) * 0.4)) ** 4;
        if (slot === 0) {
          // moving colours: a band of hues flowing toward where it leads, kept near the trail's own colour
          const h = (hsl.h + 0.1 * Math.sin(d * 0.32 - this.time * 3.2) + 0.05 * Math.sin(this.time * 0.9)) % 1;
          T.hue.setHSL((h + 1) % 1, 0.75, 0.6);
          T.c.copy(T.base).lerp(T.hue, 0.55).lerp(WHITE_C, 0.15 * swell).multiplyScalar(fade * (0.6 + 0.3 * swell));
        } else T.c.copy(T.base).multiplyScalar(fade * (0.5 + 0.35 * swell));
        T.qRot = Math.atan2(-dz, dx);
        T.m.makeRotationY(T.qRot).setPosition(x, 0.06, z); // (the built-in shaders lift it onto the hills, like everything on the ground)
        T.mesh.setMatrixAt(n, T.m);
        T.mesh.setColorAt(n, T.c);
        const ks = Math.sqrt(Math.max(0.0001, fade));
        T.m.makeScale(ks, 1, ks).setPosition(x, 0.045, z);
        T.under.setMatrixAt(n, T.m);
        n++;
      }
      T.mesh.count = T.under.count = n;
      T.mesh.instanceMatrix.needsUpdate = true;
      T.under.instanceMatrix.needsUpdate = true;
      T.mesh.instanceColor.needsUpdate = true;
    }
    this.stepBeacon(dt);
  }

  /**
   * (2.6.3) Where the guide leads, marked: `b` { x, z, col, npc (over someone's head), label } or null. Ko Ko: "special
   * indicators to highlight where they need to go".
   */
  setBeacon(b) {
    this.beacon = b && Number.isFinite(b.x) && Number.isFinite(b.z) ? b : null;
  }

  /** (2.6.3) The beacon: a pillar of light and a ring on the ground (an arrow over a head), and the screen-edge arrow. */
  stepBeacon(dt) {
    const B = this.beacon, WHITE_C = (this.whiteC = this.whiteC || new THREE.Color(1, 1, 1));
    if (!this.bcn) {
      if (!B) return;
      const cv = document.createElement('canvas');
      cv.width = 8; cv.height = 64;
      const cx = cv.getContext('2d'), gr = cx.createLinearGradient(0, 0, 0, 64);
      gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0.9)');
      cx.fillStyle = gr; cx.fillRect(0, 0, 8, 64);
      const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide };
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 5, 20, 1, true), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), ...add }));
      const ringGeo = new THREE.RingGeometry(0.95, 1.18, 40); ringGeo.rotateX(-Math.PI / 2);
      const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ ...add }));
      const ring2 = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ ...add }));
      const coneGeo = new THREE.ConeGeometry(0.26, 0.48, 4); coneGeo.rotateX(Math.PI);
      const arrow = new THREE.Mesh(coneGeo, new THREE.MeshBasicMaterial({ toneMapped: false }));
      const g = new THREE.Group();
      g.add(pillar, ring, ring2, arrow);
      for (const o of [pillar, ring, ring2, arrow]) { o.frustumCulled = false; o.renderOrder = 3; }
      this.scene.add(g);
      const edge = document.createElement('div');
      edge.id = 'guide-edge';
      edge.innerHTML = '<i></i><span></span>'; // (2.6.5) the span holds an icon (GUIDE_ICONS), its words in the tooltip
      document.body.appendChild(edge);
      this.bcn = { g, pillar, ring, ring2, arrow, edge, c: new THREE.Color(), t: 0 };
    }
    const K = this.bcn;
    const on = !!B && this.trailsShown !== false;
    K.g.visible = on;
    if (!on) { K.edge.classList.remove('on'); return; }
    K.t += dt;
    const base = (K.base = K.base || new THREE.Color()).setHex(B.col || (this.trails && this.trails[0] && this.trails[0].col) || 0xffd88a);
    const hsl = { h: 0, s: 0, l: 0 };
    base.getHSL(hsl);
    // (2.6.5) Ko Ko: "tone down the visuals just a little bit where the guide is bringing the player": thinner, shorter
    // and dimmer than 2.6.3's, with a gentler colour swing and one softer ring at a time
    K.c.setHSL((hsl.h + 0.08 * Math.sin(this.time * 2.2) + 1) % 1, 0.75, 0.62).lerp(base, 0.5);
    const y0 = heightAt(B.x, B.z);
    K.g.position.set(B.x, 0, B.z); // (the built-in shaders lift it onto the hills, as the trail)
    K.pillar.position.y = 2.5;
    K.pillar.material.color.copy(K.c).multiplyScalar(B.npc ? 0.3 : 0.5);
    K.pillar.visible = !B.npc || !B.close;
    const p1 = (K.t * 0.8) % 1, p2 = (K.t * 0.8 + 0.5) % 1;
    for (const [r, p] of [[K.ring, p1], [K.ring2, p2]]) {
      r.position.y = 0.07;
      r.scale.setScalar(0.6 + 0.9 * p);
      r.material.color.copy(K.c).multiplyScalar((1 - p) * 0.55);
    }
    K.arrow.position.y = (B.npc ? 3.5 : 2.2) + 0.15 * Math.sin(K.t * 3);
    K.arrow.rotation.y = K.t * 1.6;
    K.arrow.material.color.copy(K.c).lerp(WHITE_C, 0.1).multiplyScalar(0.85);
    // the screen-edge arrow, while it is out of sight
    const v = this.tmpV.set(B.x, y0 + 1.2, B.z).project(this.camera);
    let sx = v.x, sy = v.y;
    const behind = v.z > 1;
    if (behind) { sx = -sx; sy = -sy; }
    const inside = !behind && Math.abs(sx) < 0.92 && Math.abs(sy) < 0.88;
    K.edge.classList.toggle('on', !inside);
    if (!inside) {
      const W = this.width, H = this.height;
      const k = Math.max(Math.abs(sx), Math.abs(sy)) || 1;
      const ex = sx / k, ey = sy / k;
      // (kept clear of the HUD: the bar along the bottom and the tracker on the right)
      // (2.6.9) the tracker is 250 wide now, and as tall as its rows: the arrow stays left of it while beside it (it was
      // drawn over the quest rows, its icon on their words)
      const qt = typeof document !== 'undefined' && document.getElementById('quest-track');
      const qr = qt && qt.offsetParent ? qt.getBoundingClientRect() : null;
      const py = Math.min(H - 200, Math.max(70, (-ey * 0.5 + 0.5) * H));
      const clearX = qr && py < qr.bottom + 40 ? qr.left - 56 : py < 440 ? W - 290 : W - 50;
      const px = Math.min(clearX, Math.max(50, (ex * 0.5 + 0.5) * W));
      const ang = Math.atan2(-ey, ex);
      K.edge.style.transform = `translate(${Math.round(px)}px, ${Math.round(py)}px)`;
      K.edge.querySelector('i').style.transform = `translate(-50%, -50%) rotate(${ang}rad)`;
      K.edge.style.setProperty('--gc', `#${K.c.getHexString()}`);
      const lb = K.edge.querySelector('span'), ik = GUIDE_ICONS[B.icon] ? B.icon : 'go';
      if (lb.dataset.icon !== ik) { lb.dataset.icon = ik; lb.innerHTML = GUIDE_ICONS[ik]; }
      if (K.edge.title !== (B.label || '')) { K.edge.title = B.label || ''; lb.setAttribute('aria-label', B.label || ''); }
    }
  }

  /**
   * (2.7.0) Hitstop for your own blows (docs/design/kits-8-strings-evolve.md, "Weight"): the picture holds for a frame or
   * a few (a skill's hit about 2 at 60 a second, a crit 3, a finisher 4 and a nudge of the camera), as fighting games
   * do. On screen only: the simulation never waits. At most one every 0.3 s, so a flurry never stutters, but a heavier
   * blow may always deepen the one under way. Off for players who ask their system for less motion.
   */
  hitPause(secs, big) {
    if (this.calm()) return false;
    // (2.27) At most 0.085 s of it in any 0.3 s, however many blows land: a skill that strikes twice held the picture twice over, and it stuck.
    // (A Break, longer than any blow, has its own.)
    const have = Math.max(0, this.hitStop || 0), fresh = this.time >= (this.hitPauseNext || 0);
    if (!fresh && !big) return false;
    if (fresh) this.hitPauseSpent = 0;
    const more = Math.min(secs - have, secs > 0.1 ? secs : 0.085 - this.hitPauseSpent);
    if (more < 0.01) return false;
    this.hitStop = have + more; this.hitPauseSpent += more;
    if (fresh) this.hitPauseNext = this.time + 0.3;
    if (secs >= 0.07) this.shake = Math.max(this.shake, 0.22);
    return true;
  }

  /**
   * (2.27) The blows you have just struck, answered when they arrive as drawn: the picture holds on the contact (never on the raised
   * blade), your weight goes on through it, and the camera gives. A blow that has arrived already (an arrow, a spell, a skill whose
   * cast began the swing) is answered at once. Drawn only: numbers, sparks and the rules do not wait.
   */
  landBlows(p, dt) {
    const rig = this.hero && this.hero.rig, B = this.blowWant;
    this.meetIn = rig ? Math.min(0.1, rig.strikeIn || 0) : 0; // (what is struck now answers then: syncEnemies)
    if (B && B.secs) {
      const L = this.landing || (this.landing = { t: 0, secs: 0, big: false, x: 0, z: 0, kill: false, on: false });
      if (!L.on) { L.on = true; L.t = this.meetIn; L.secs = 0; L.big = false; L.x = L.z = 0; L.kill = false; }
      L.secs = Math.max(L.secs, B.secs); L.big = L.big || B.big; L.kill = L.kill || B.kill; L.x += B.x; L.z += B.z;
      B.secs = 0; B.big = false; B.kill = false; B.x = B.z = 0; B.n = 0;
    }
    const L = this.landing;
    if (!L || !L.on) return;
    if (L.t > 0) { L.t -= dt; if (L.t > 0) return; }
    L.on = false;
    if (HIT_HOLD > 0) { if (!this.hitPause(L.secs * HIT_HOLD, L.big)) return; this.holdOwn = true; } else if (this.calm()) return;
    const d = Math.hypot(L.x, L.z) || 1, k = Math.min(1, (L.secs - 0.03) / 0.045) * (L.kill ? 1 : 0.6);
    if (rig && rig.landed) rig.landed(L.x / d, L.z / d, L.big ? k * BLOW_DRIVE : 0);
    if (CAM_KICK > 0 && L.big && L.secs >= 0.06) { const c = this.camKick || (this.camKick = { x: 0, z: 0 }); c.x = (L.x / d) * CAM_KICK * (L.kill ? 1.3 : 1); c.z = (L.z / d) * CAM_KICK * (L.kill ? 1.3 : 1); }
  }

  /** The player asks their system for less motion: no holds, no nudges. */
  calm() {
    if (this.calmHits == null) this.calmHits = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    return this.calmHits;
  }

  /** Something new asked of the hero: the hold on his last blow ends there and then, so no press is ever drawn late for it. */
  acted(p) {
    const h = this.hero, an = this.heroAnim; if (!h || !an) return false;
    const walking = !!p.moveTo || !!p.moveTarget || Math.hypot((p.x || 0) - (p.px ?? p.x), (p.z || 0) - (p.pz ?? p.z)) > 0.002;
    const now = !!an.move || an.swing === 0 || (!!p.casting && p.casting !== h.prevCasting) || (!!p.dash && !h.prevDash) || (!!p.leap && !h.prevLeap) || (walking && !this.wasWalking) || p.parryT > 0;
    this.wasWalking = walking;
    return now;
  }

  render(world, alpha, dt) {
    if (this.acted(world.player) && this.holdOwn && this.hitStop > 0) this.hitStop = 0;
    if (!(this.hitStop > 0)) this.holdOwn = false;
    if (this.hitStop > 0) { this.hitStop -= dt; dt *= 0.12; } // (1.78) a riposte lands: the world holds its breath (on screen only)
    this.lastDt = dt; // (0.81.5) for the arrow rain
    this._world = world; // (0.98) for effects that follow the sim (a Hand of Heaven over its foe)
    this.time += dt;
    this.stepQuestTrail(dt); // (1.26)
    if (!this.troveFx) this.troveFx = createTroveFx(this.scene); // (1.74) a subclass collection's meetings, in the world
    this.troveFx.update(world, dt);
    this.stepStrings(dt); // (1.8) Dimension Step's strings
    this.stepGhosts(dt); // ...and afterimages
    this.stepGlowFx(dt); // (1.12.10) weapon glows' auras
    for (const c of this.chimneys || []) {
      // (1.8) Haven's hearths
      c.t -= dt;
      if (c.t > 0) continue;
      c.t = 0.5 + Math.random() * 0.4;
      this.burst(c.x + (Math.random() - 0.5) * 0.6, c.y, c.z + (Math.random() - 0.5) * 0.6, { count: 1, color: 0x9a948c, speed: 0.25, up: 1.4, life: 3.2, gravity: -0.15, size: 2.2 });
    }
    const eform = this.tried('eform') !== undefined ? !!this.tried('eform') : eternalForm(world.player); // (0.76); (1.10) or tried on
    const outfit = this.tried('outfit') !== undefined ? this.tried('outfit') : (!world.player.plain && outfitShown(world.player)) || null; // (1.9.14); (1.20.1) an earned look only while earned; (1.10) not while plain, or tried on
    const form = (world.player.form && world.player.form.id) || null; // (1.14) a bossing form: its own model
    const formKey = `${world.player.spec}|${outfit === 'u' ? 'u' : ''}`;
    if (world.player.spec && this.formReady !== formKey && RIGGED[`hero_form_${world.player.spec}`]) {
      // ready before it is needed, with its weapon, so the change is instant (1.21.3: the earned look's own, if it has one)
      this.formReady = formKey;
      const fid = outfit === 'u' && RIGGED[`hero_form_${world.player.spec}_u`] ? `hero_form_${world.player.spec}_u` : `hero_form_${world.player.spec}`;
      loadRigged(fid).catch(() => {});
      loadWeapon(world.cls, RIGGED[fid].weaponScale || 1, RIGGED[fid].weaponLook || null).catch(() => {});
    }
    if (world.cls === this.heroCls && heroLook(world.cls, world.player.spec, eform, outfit, form) !== this.heroLook) this.setHeroClass(world.cls, world.player.spec, eform, outfit, form);
    this.lastHeroPos = { x: world.player.x, z: world.player.z };
    this.heroSpec = world.player.form ? world.player.form.id : world.player.spec; // (1.14) whose colours the skills wear
    const heroPos = this.syncHero(world, alpha, dt);
    this.landBlows(world.player, dt);
    {
      // (1.16) the Phoenix: the hero becomes the bird (once its model has come)
      const pf = !!(world.player.form && world.player.form.id === 'pyromancer' && !world.player.dead);
      if (pf && !this.phoenix) this.phoenix = new PhoenixBody(this.scene);
      if (this.phoenix && pf && this.hero && this.exploreGroup) {
        // (1.16.8) it flies over what it passes over: what stands under it (a tower, a tree, a hill), felt for a few
        // times a second straight down, lifts it clear
        this.phoenixTick = (this.phoenixTick || 0) + 1;
        if (this.phoenixTick % 5 === 0) {
          const hp = this.hero.group.position;
          this.phoenixRay = this.phoenixRay || new THREE.Raycaster();
          this.phoenixRay.set(new THREE.Vector3(hp.x, 60, hp.z), new THREE.Vector3(0, -1, 0));
          this.phoenixRay.far = 80;
          this.phoenixRay.camera = this.camera; // (sprites in the map need it)
          try {
            const hit = this.phoenixRay.intersectObject(this.exploreGroup, true).find((h) => h.object.visible !== false && !h.object.isSprite && !(h.object.material && h.object.material.transparent && h.object.material.opacity < 0.5));
            this.phoenixFloor = hit ? hit.point.y : null;
          } catch {
            this.phoenixFloor = null;
          }
        }
      }
      if (this.phoenix) this.phoenix.update(dt, pf, this.hero && this.hero.group.position, this.hero && this.hero.group.rotation.y, !!world.player.moving, this.phoenixFloor);
      this.phoenixOn = pf && !!(this.phoenix && this.phoenix.ready);
    }
    if (this.hero && this.hero.group) this.hero.group.visible = !(world.player.requiem || world.player.verdict || (world.player.form && world.player.form.id === 'windrunner') || this.phoenixOn);
    this.leyPool(world, dt); // (1.56) // (1.14) melted into the shadow; (1.16) or become the wind, or the Phoenix
    this.syncAllies(world, alpha, dt); syncFlock(this, world, dt, alpha); syncHands(this, world, dt); // (2.92.0) handfx.js; (2.91.0) friends who are the Phoenix, and the birds of fire thrown (phoenix.js)
    this.syncEchoes(world, dt); // (1.87)
    {
      // (1.9) stickers over heads: yours and every other player's here
      const st = [];
      const me = world.player;
      if (me && me.sticker && !me.dead) st.push({ key: 'me', id: me.sticker.id, at: me.sticker.at, x: me.x, z: me.z, h: 2, look: me.spec || world.cls || null, cls: world.cls }); // (1.71.10) look: whose face
      if (world.mode === 'explore' && world.allies) for (const a of world.allies()) if (a.sticker && !a.dead) st.push({ key: a.pid, id: a.sticker, at: a.stickerAt, x: a.x, z: a.z, h: 2, look: a.spec || a.cls || null, cls: a.cls });
      this.syncStickers(st, world.time, dt);
      // (1.9.8) companions: yours, and those of everyone with you
      const pets = [];
      if (world.mode === 'explore' && me && !me.dead) {
        const id = this.tried('pet') !== undefined ? this.tried('pet') : companionOf(me); // (1.10) or tried on
        const hp = this.hero && this.hero.group ? this.hero.group.position : me;
        const B = id && me.wishkin ? bondOf(me, id) : null; // (1.20) one bond and name, in any shape (tried on too)
        if (id) pets.push({ key: 'me', id, x: hp.x, z: hp.z, facing: me.facing || 0, name: B ? B.name : '', kindred: !!B && B.lv >= BOND_MAX, gx: me.kinX != null ? me.kinX : null, gz: me.kinZ, fx: me.kinFX, fz: me.kinFZ, st: (me.wishkin && me.kin && me.kin.stance) || null, moving: !!me.moving });
        // (1.20) one Wishkin now, so nothing rests round the Hearth: it is always with you
      }
      if (world.mode === 'explore' && world.allies) for (const a of world.allies()) {
        if (!a.pet || a.dead || a.troop || a.build) continue;
        const v = this.allyViews && this.allyViews.get(a.pid);
        const at = v && v.model && v.model.group && v.model.group.visible ? v.model.group.position : a;
        pets.push({ key: a.pid, id: a.pet, x: at.x, z: at.z, facing: a.facing || 0, name: a.petName || '', kindred: !!a.petName, gx: a.kx != null ? a.kx : null, gz: a.kz, fx: a.kfx, fz: a.kfz, st: a.kst || null, moving: !!a.moving });
      }
      // (1.74.30) the people and things here a companion keeps clear of (so a click on them is never caught by it)
      this.petAvoid = world.mode === 'explore' && world.interactables ? world.interactables().filter((o) => o.kind === 'npc' || o.kind === 'merchant' || o.kind === 'sign' || o.kind === 'glasschest') : null;
      this.syncPets(pets, dt);
      // (1.9.18) snowballs in the air
      if (this.snowballs && this.snowballs.length) {
        for (const s of this.snowballs) {
          s.t += dt;
          const k = Math.min(1, s.t / s.dur);
          const x = s.x + (s.tx - s.x) * k, z = s.z + (s.tz - s.z) * k;
          s.ball.position.set(x, 1.4 + Math.sin(k * Math.PI) * 1.6 - 0.3 * k, z); // (1.103.1) above the land only: the ground's shader lifts it (the land's height was added twice)
          if (k >= 1) {
            s.done = true;
            this.scene.remove(s.ball);
            this.burst(s.tx, 1.2, s.tz, { count: 18, color: 0xffffff, speed: 4, up: 3, gravity: 9, life: 0.5, size: 1.2 });
            this.flash(this.ringGeo(), { x: s.tx, z: s.tz, y: 0.1, color: 0xdff4ff, from: 0.3, to: 1.4, dur: 0.25, opacity: 0.8 });
          }
        }
        this.snowballs = this.snowballs.filter((s) => !s.done);
      }
    }
    this.updateKeep(world, dt); // (0.81)
    this.syncExtras(world, dt);
    this.syncShadows(world, dt);
    syncShips(this, world, dt); // (2.44.0) the Ghost Captain's ship
    syncGroves(this, world, dt); // (2.45.0) the Spirit of the Grove's tree
    this.syncSpirits(world, dt);
    syncStill(this, world, dt); // (2.54.0) Dimension Step's still points (render/stillfx.js) // (1.31) the Grovekeeper's Sylvan Spirits
    this.syncLey(world); // (1.31) the Ley Mage's circle
    if (this.hero && this.hero.group) { const p = world.player, tr = !!(p && p.form && p.form.id === 'grovekeeper' && !RIGGED.hero_form_grovekeeper); const k = tr ? 1.4 : 1; if (this.hero.group.scale.x !== k) this.hero.group.scale.setScalar(k); } // (1.31) the Elder Treant, till it has a model of its own
    this.syncShades(world, alpha, dt); // (0.81.3) Umbra Gemina, Ember Clones, Rime Halo
    this.syncWalls(world);
    this.syncEnemies(world, alpha, dt);
    GLOW_T.value += dt;
    this.syncPeople(world, dt);
    this.syncGlimmers(world, dt);
    this.syncProjectiles(world, alpha);
    this.syncLoot(world);
    this.syncChests(world);
    this.syncTelegraphs(world);
    this.syncMarkers(world);
    this.syncAim(world, heroPos);
    this.syncSkillAim(); // (0.99.4)
    this.syncMiracles(world, dt); // (0.87)
    this.syncTether(world); // (1.10)
    this.syncSnare(world); // (2.7.1) the Archer's Tripline
    this.syncTraps(world); // (2.8.0) Two Stakes' trap lines
    menderBells(this); // sim/mender.js
    if (world.player && world.player.spec && this.warm5 !== world.player.spec /* (2.82.0) at any level: the reworked skills are drawn with them too */) warmFifth(this.warm5 = world.player.spec); // (2.77.5) the pictures of their largest skill, asked for before it is pressed
    (this.menderPaths || (this.menderPaths = new MenderPathView(this))).update(world, this.lastDt || 1 / 60); // sim/menderkit.js
    (this.chainView || (this.chainView = new ChainView(this))).update(world, dt);
    (this.orbitView || (this.orbitView = new OrbitFx(this))).update(world, dt);
    (this.rkView || (this.rkView = new RKeyView(this))).update(world, dt); // (2.68.0) the R key's (rkeyfx.js)
    this.syncDaggers(world); // (2.10.0) Shadow Swap's dagger, while it waits
    this.syncSigils(world); // (2.11.0) Threefold Sigil: its stones, its line, its burning edges
    this.stepCageViews(this.lastDt || 1 / 60); // (1.10.3)
    this.syncTickHands(world, this.lastDt || 1 / 60); // (1.11.3)
    this.syncLightPools(world, this.lastDt || 1 / 60); // (1.11.8)
    this.updateParticles(dt);
    this.stepCoins(dt, world); // (2.14.9)
    this.stepOrbs(dt, world); // (2.15.2)
    this.updateFlashes(dt); if (this.netsUp && this.netsUp.length) this.netsUp = this.netsUp.filter((f) => f(dt)); // (2.123.0) render/netfall.js
    { // (2.39.0) a boss near you is showing a blow: your own effects stand back until it has landed (vfx.js SOFT; the setting Effects in boss fights)
      const me = world.player, near = me && world.enemies.some((e) => e.def.boss && !e.dead && (e.state === 'dance' || e.state === 'windup') && Math.hypot(e.x - me.x, e.z - me.z) < 20);
      // (2.121.0) and in a crowd, a little, the thicker it is: what you are hitting has to be seen. All there as it lands; what hangs about after goes sooner (SOFT.brief)
      let n = 0; if (me && this.crowdFade !== 0) for (const e of world.enemies) if (!e.dead && Math.abs(e.x - me.x) < 13 && Math.abs(e.z - me.z) < 11) n++; const thick = Math.max(0, Math.min(1, (n - 4) / 9)); SOFT.brief += (thick - SOFT.brief) * Math.min(1, dt * 3);
      const to = near ? 1 - Math.max(0, Math.min(0.9, this.bossFade ?? 0.55)) : 1 - (this.crowdFade ?? 0.38) * thick;
      SOFT.u.value += (to - SOFT.u.value) * Math.min(1, dt * (near ? 9 : 3));
    }
    if (this.vfx) { formAura(this, world, dt); this.vfx.update(dt * (this.fxSlow || 1)); } // (1.14) (fxSlow: slowed to look at, in tests)
    if (this.portalViews && this.exploreGroup && this.exploreGroup.visible) {
      for (const pv of this.portalViews) {
        const active = world.portalOn === pv.gate && world.portalArmed;
        animBeacon(pv, dt, this.time, active ? Math.min(1, world.portalT / 0.9) : 0);
      }
      const pp = world.player;
      for (const cv of this.crossViews || []) {
        const on = !!pp && Math.hypot(pp.x - cv.gate.x, pp.z - cv.gate.z) < cv.gate.r && world.gateArmed;
        cv.anim(dt, this.time, on ? Math.min(1, (world.gateT || 0) / 0.9) : 0);
      }
      if (this.hiddenWays) this.hiddenWays.anim(this.time);
      if (this.crackView && this.crackView.group.parent) { this.crackView.setOpen(!!this.crackOpen); this.crackView.anim(dt, this.time); } // (1.5) open: main sets crackOpen
      for (const cv of this.worldCracks || []) if (cv.group.parent) cv.anim(dt, this.time); // (1.8) the way back through the tear
    }
    if (this.hearthFire && this.exploreGroup && this.exploreGroup.visible && this.mapRef && this.mapRef.id === 'wishkeep') {
      // (1.71.2) the Hearth's fire: flames licking up from its bowl, and embers drifting off
      const H = this.hearthFire;
      if ((H.t -= dt) <= 0) {
        H.t = 0.05;
        this.vfx.emit({ x: H.x + (Math.random() - 0.5) * 0.6, y: H.y, z: H.z + (Math.random() - 0.5) * 0.6, n: 1, frame: 3, color: 0xffd28a, color2: 0xff3d2a, size: 0.9, size1: 0.2, life: 0.7, up: 2.6, speed: 0.2, always: true });
        if (Math.random() < 0.3) this.vfx.emit({ x: H.x, y: H.y + 0.4, z: H.z, n: 1, frame: 10, color: 0xffb060, size: 0.12, life: 1.6, up: 2.2, speed: 0.6, drag: 0.5 });
      }
    }
    if (this.townFires && this.townFires.length && this.exploreGroup && this.exploreGroup.visible) {
      for (const F of this.townFires) {
        if ((F.t -= dt) > 0 || Math.abs(F.x - this.camTarget.x) > 30 || Math.abs(F.z - this.camTarget.z) > 30) continue;
        F.t = 0.08;
        const q = F.k || 1; this.vfx.emit({ x: F.x + (Math.random() - 0.5) * 0.4 * q, y: F.y, z: F.z + (Math.random() - 0.5) * 0.4 * q, n: 1, frame: 3, color: 0xffd28a, color2: 0xff5a20, size: 0.75 * q, size1: 0.15, life: 0.6, up: 2.0, speed: 0.15, always: true });
        if (Math.random() < 0.12) this.vfx.emit({ x: F.x, y: F.y + 0.3, z: F.z, n: 1, frame: 10, color: 0xffb060, size: 0.1, life: 1.4, up: 1.9, speed: 0.5, drag: 0.5 });
      }
    }
    if (this.wayView && this.exploreGroup && this.exploreGroup.visible) {
      // (0.61) the Waygate's rings turn; faster, lower and brighter while it carries you off
      const v = this.wayView;
      const on = world.wayArmed && world.wayT > 0;
      const k = on ? Math.min(1, world.wayT / 0.9) : 0;
      v.halo.rotation.z += dt * (0.6 + 4 * k);
      v.halo2.rotation.z -= dt * (0.9 + 5 * k);
      v.halo.position.y = 2.2 - 1.4 * k + Math.sin(this.time * 1.6) * 0.08;
      v.halo2.position.y = 2.6 - 1.8 * k + Math.sin(this.time * 1.6 + 1) * 0.08;
      v.halo.material.opacity = 0.6 + 0.4 * k + Math.sin(this.time * 3) * 0.1;
      v.caps.forEach((c, i) => { c.position.y = 3.0 + Math.sin(this.time * 2 + i * 1.6) * 0.12; c.rotation.y += dt * 1.2; });
      v.disc.material.opacity = on ? 0.55 : 0.14 + Math.sin(this.time * 2) * 0.05;
      v.pad.scale.setScalar(v.wg.r * (on ? 1 - 0.5 * k : 1));
      if (this.wayCircle) {
        // (1.71) the circle's runes breathe; motes rise off it, many and fast while it carries you
        this.wayCircle.material.emissiveIntensity = 0.28 + 0.14 * Math.sin(this.time * 1.7) + 1.2 * k;
        v.mote = (v.mote || 0) - dt;
        if (v.mote <= 0) {
          v.mote = on ? 0.02 : 0.16;
          const a = Math.random() * Math.PI * 2, rr = v.wg.r * (0.35 + Math.random() * 0.75);
          this.vfx.emit({ x: v.wg.x + Math.cos(a) * rr, y: 0.25, z: v.wg.z + Math.sin(a) * rr, n: 1, frame: 8, color: 0xffffff, color2: 0x7fd0ff, size: on ? 0.32 : 0.22, life: on ? 0.9 : 1.6, up: on ? 6 : 1.6, speed: 0.1 });
        }
      }
    }
    if (this.stoneViews && this.exploreGroup && this.exploreGroup.visible) {
      for (let i = 0; i < this.stoneViews.length; i++) {
        const v = this.stoneViews[i];
        const on = world.stoneArmed && world.stoneT > 0 && world.stoneOn === v.ws;
        const k = on ? Math.min(1, world.stoneT / 0.9) : 0;
        v.crystal.rotation.y += dt * (1 + 6 * k);
        v.crystal.position.y = 3.05 + Math.sin(this.time * 1.8 + i) * 0.15;
        v.band.position.y = 0.6 + ((this.time * 0.6 + i * 0.3) % 1) * 2.0; // a band of runes that rises up the pillar
        v.band.material.opacity = 0.85 * (1 - ((this.time * 0.6 + i * 0.3) % 1)) + 0.15;
        v.disc.material.opacity = on ? 0.55 : 0.16 + Math.sin(this.time * 2 + i) * 0.05;
        v.pad.scale.setScalar(v.ws.r * (on ? 1 - 0.5 * k : 1));
      }
    }
    for (let i = 0; i < (this.ringViews || []).length; i++) {
      // (0.61) the Echo Ring's gate swirls, its column breathes, the star-glass bobs
      const v = this.ringViews[i];
      v.swirlA.rotation.y += dt * 1.1;
      v.swirlB.rotation.y -= dt * 1.7;
      v.column.material.opacity = 0.1 + Math.sin(this.time * 2.2) * 0.05;
      v.glow.material.opacity = 0.2 + Math.sin(this.time * 1.5) * 0.06;
      v.shards.forEach((sh, j) => { sh.position.y += Math.sin(this.time * 2 + j) * 0.002; sh.rotation.y += dt * 1.5; });
    }
    for (let i = 0; i < this.braziers.length; i++) {
      const b = this.braziers[i];
      b.rotation.y = this.time * 1.5 + i;
      b.scale.setScalar(1 + Math.sin(this.time * 7 + i * 2) * 0.15);
    }

    // Camera follows the hero with a little lag, plus screen shake.
    const follow = 1 - Math.exp(-7 * dt);
    // (1.4.1) or, while the Shadowdancer holds E with an afterimage out, on the afterimage (as League's F1 to F5 do)
    const focus = this.camFocus || heroPos;
    this.camTarget.x = lerp(this.camTarget.x, focus.x, this.camFocus ? 1 - Math.exp(-12 * dt) : follow);
    this.camTarget.z = lerp(this.camTarget.z, focus.z * 0.92, this.camFocus ? 1 - Math.exp(-12 * dt) : follow);
    // (1.8.5) up and over the hills, slowly and only part of the way: the camera follows the lie of the land round
    // you (heightAround), not the bump under your feet, so walking never bobs the whole picture
    this.camTarget.y = lerp(this.camTarget.y, heightAround(focus.x, focus.z) * 0.55, 1 - Math.exp(-1.5 * dt));
    this.shake = Math.max(0, this.shake - dt * 2.2);
    const sh = this.shake * this.shake * 0.9;
    const ck = this.camKick; if (ck) { const f = Math.exp(-11 * dt); ck.x *= f; ck.z *= f; } // (2.27) a nudge the way a heavy blow went (CAM_KICK)
    const ox = (Math.random() - 0.5) * sh + (ck ? ck.x : 0);
    const oz = (Math.random() - 0.5) * sh + (ck ? ck.z : 0);
    const cn = this.cine; // (1.83) a boss fight's lean and breath (ui/bosscine.js), already eased
    const tx = this.camTarget.x + (cn ? cn.ox : 0);
    const tz = this.camTarget.z + (cn ? cn.oz : 0);
    this.frameK += ((this.frameHero ? 1 : 0) - this.frameK) * Math.min(1, (this.lastDt || 0.016) * 5); // (1.10)
    this.dreamK = (this.dreamK || 0) + ((this.dreamNear || 0) - (this.dreamK || 0)) * Math.min(1, (this.lastDt || 0.016) * 1.2); // (2.73.0) the opening's dream: in close, then slowly out as the star comes down
    // (2.77.2) an acted scene: in close and lower, on a point between the two who talk (main.js nextMoment)
    const V = this.sceneView, SN = this.sceneNow || (this.sceneNow = { k: 0, x: 0, z: 0, zoom: 1, low: 0, y: 0 }), sk = 1 - Math.exp(-2.6 * (this.lastDt || 0.016));
    if (V) { if (SN.k < 0.01) { SN.x = V.x; SN.z = V.z; } SN.x += (V.x - SN.x) * sk; SN.z += (V.z - SN.z) * sk; SN.zoom += (V.zoom - SN.zoom) * sk; SN.low += (V.low - SN.low) * sk; SN.y += ((V.y || 0) - SN.y) * sk; }
    SN.k += ((V ? 1 : 0) - SN.k) * sk; if (!V && SN.k < 0.003) { SN.k = 0; SN.zoom = 1; SN.low = 0; }
    const zoom = this.zoom * (1 - 0.42 * this.frameK) * (1 - this.dreamK) * (cn ? cn.zoom : 1);
    const cy = this.camTarget.y || 0; // (1.8)
    this.southPeekNow = lerp(this.southPeekNow || 0, this.southPeek || 0, 1 - Math.exp(-8 * (this.lastDt || 0.016))); // (Ctrl with the mouse at the bottom edge: a longer look south)
    const south = ((this.southLead || 0) + this.southPeekNow) * zoom; // (1.52) the hero stands above the middle of the screen: more of the south shows over the skill bar
    const top = { x: tx + ox, y: this.camOffset.y * zoom + cy, z: tz + this.camOffset.z * zoom + oz + south, lx: tx + ox, ly: 0.8 + cy, lz: tz + oz + south };
    if (SN.k > 0) { const f = SN.k, z = SN.zoom, m = (u, w) => u + (w - u) * f; top.x = m(top.x, SN.x + ox); top.y = m(top.y, this.camOffset.y * z * (1 - SN.low) + cy + SN.y); top.z = m(top.z, SN.z + this.camOffset.z * z * (1 + SN.low * 0.35)); top.lx = m(top.lx, SN.x + ox); top.ly = m(top.ly, SN.y + cy); top.lz = m(top.lz, SN.z); }
    this.camera.position.set(top.x, top.y, top.z);
    this.camera.lookAt(top.lx, top.ly, top.lz);
    // (1.10) the Cosmetics tab: the view slides so the hero stands in the open left half, beside the gear window
    {
      const el = this.renderer && this.renderer.domElement;
      const W = (el && el.clientWidth) || innerWidth, Hh = (el && el.clientHeight) || innerHeight;
      if (this.frameK > 0.01) {
        this.camera.setViewOffset(W, Hh, W * 0.25 * this.frameK, 0, W, Hh);
        this.viewShifted = true;
      } else if (this.viewShifted) {
        this.camera.clearViewOffset();
        this.viewShifted = false;
      }
    }
    this.camera.updateMatrixWorld();
    {
      // (1.9.6) see-through: thin out whatever stands between the camera and the hero (biomes.js SEE)
      const on = !!(this.exploreGroup && this.exploreGroup.visible && this.seeThrough !== false);
      SEE.awSee.value = on ? 2.6 : 0;
      if (on) {
        SEE.awHero.value.set(heroPos.x, heroPos.y || 0, heroPos.z);
        SEE.awCamDir.value.copy(this.camera.position).sub(SEE.awHero.value).normalize();
      }
    }

    this.sun.position.set(this.camTarget.x + 14, 30, this.camTarget.z + 9);
    this.sun.target.position.set(this.camTarget.x, this.camTarget.y || 0, this.camTarget.z);
    this.heroLight.position.set(heroPos.x, 7.5, heroPos.z + 2.5);
    this.lightPool.update(this.lastDt || 0.016, this.camTarget); // (1.53) the nearest glows, through the fixed lights
    this.windClock.value = this.time;
    if (this.motes && this.exploreGroup && this.exploreGroup.visible) this.motes.update(Math.min(dt, 0.1), this.camTarget.x, this.camTarget.z, this.time);
    if (this.flutter && this.exploreGroup && this.exploreGroup.visible) this.flutter.update(Math.min(dt, 0.1), this.camTarget.x, this.camTarget.z, this.time); // (2.14.13)
    if (this.festSnow && this.exploreGroup && this.exploreGroup.visible) this.festSnow.update(Math.min(dt, 0.1), this.camTarget.x, this.camTarget.z, this.time);
    if (this.rain && this.exploreGroup && this.exploreGroup.visible) this.rain.update(Math.min(dt, 0.1), this.camTarget.x, this.camTarget.z);
    if (this.lightning && this.exploreGroup && this.exploreGroup.visible && this.mood) {
      // Now and then the sky lights up: a double flash, then the dark again.
      const L = this.lightning;
      L.t -= dt;
      if (L.t <= 0) { L.flash = 0.45; L.t = 7 + Math.random() * 9; }
      if (L.flash > 0) L.flash = Math.max(0, L.flash - dt);
      const f = L.flash > 0.3 ? 1 : L.flash > 0.22 ? 0.2 : L.flash > 0.12 ? 0.8 : L.flash > 0 ? L.flash * 4 : 0;
      this.hemi.intensity = this.mood.sky * (1 + f * 2.2);
    }

    this.stepSky(Math.min(dt, 0.1));
    this.renderer.awLate = 0;
    if (this.post) this.post.render();
    else this.renderer.render(this.scene, this.camera);
    // (1.103) a picture of this frame, asked for by the Feedback window: read here, while the frame is still in the canvas
    if (this.shotAsk) { const ask = this.shotAsk; this.shotAsk = null; try { this.renderer.domElement.toBlob((b) => ask(b), 'image/jpeg', 0.9); } catch (err) { ask(null); } }
    this.pinPrograms(); // (1.53) whatever this frame compiled stays compiled
  }

  /** (1.103) The next frame as a JPEG (the 3D view: the HUD is the page's, not the canvas's). Resolves null if it cannot. */
  shot() {
    return new Promise((res) => { this.shotAsk = res; setTimeout(() => { if (this.shotAsk === res) { this.shotAsk = null; res(null); } }, 1500); });
  }

  /** Remove every enemy / projectile / loot view (used when a new run starts). */
  /** Party members: their hero model, walking or lying down. */
  /** Frostbinder Rimewalls: a row of ice blocks that sinks as it runs out. */
  /** Treasure chests: a box and a lid, tinted by how good the chest is; radiant ones glow. */
  syncChests(world) {
    if (!this.chestViews) this.chestViews = new Map();
    const seen = new Set();
    for (const c of world.chests || []) {
      seen.add(c.id);
      let v = this.chestViews.get(c.id);
      if (!v) {
        const look = { wooden: [0x8a5a2b, 0x5b3a1c, 0], gilded: [0xd9a441, 0x8a5a2b, 0.25], radiant: [0x7ff5e1, 0x3b6f8f, 0.9] }[c.tier] || [0x8a5a2b, 0x5b3a1c, 0];
        const vNew = {};
        const group = new THREE.Group();
        const body = new THREE.MeshStandardMaterial({ color: look[1], roughness: 0.7, emissive: look[0], emissiveIntensity: look[2] * 0.3 });
        const trim = new THREE.MeshStandardMaterial({ color: look[0], roughness: 0.4, metalness: 0.5, emissive: look[0], emissiveIntensity: look[2] });
        const base = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.6, 0.75), body);
        base.position.y = 0.3;
        const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.375, 0.375, 1.1, 10, 1, false, 0, Math.PI), trim);
        lid.rotation.z = Math.PI / 2;
        lid.position.y = 0.6;
        const band = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.64, 0.78), trim);
        band.position.y = 0.31;
        base.castShadow = lid.castShadow = true;
        group.add(base, lid, band);
        // (1.71) a chest (models/kk_chest.glb since 2.15.4, KayKit's), tinted and lit by how good it is
        this.placeProp('chest', group, { w: 1.2, tint: c.tier === 'wooden' ? null : look[0], tintBy: c.tier === 'radiant' ? 0.6 : 0.45, glow: look[2] * 0.6, glowColor: look[0], hide: [base, lid, band], alive: () => this.chestViews.get(c.id) === vNew && !!group.parent });
        if (c.tier !== 'wooden') {
          const color = new THREE.Color(look[0]);
          const h = c.tier === 'radiant' ? 7 : 3.5;
          const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.3, h, 14, 1, true), softBeam(new THREE.MeshBasicMaterial({ color, transparent: true, opacity: c.tier === 'radiant' ? 0.5 : 0.25, blending: THREE.AdditiveBlending, depthWrite: false })));
          beam.position.y = h / 2;
          group.add(beam);
        }
        group.position.set(c.x, 0, c.z);
        group.rotation.y = (c.id * 1.7) % 6.28;
        this.scene.add(group);
        v = vNew; v.group = group; v.tier = c.tier;
        this.chestViews.set(c.id, v);
      }
      if (v.tier === 'radiant' && Math.random() < 0.25) this.burst(c.x, 1 + Math.random(), c.z, { count: 1, color: 0x7ff5e1, speed: 0.6, up: 1.2, gravity: 0, life: 0.9, size: 1 });
    }
    for (const [id, v] of this.chestViews) {
      if (!seen.has(id)) {
        this.disposeGroup(v.group);
        this.chestViews.delete(id);
      }
    }
  }

  syncWalls(world) {
    if (!this.wallViews) this.wallViews = new Map();
    const seen = new Set();
    for (const wl of world.walls || []) {
      seen.add(wl.id);
      let v = this.wallViews.get(wl.id);
      if (!v) {
        const group = new THREE.Group();
        const mat = new THREE.MeshStandardMaterial({ color: 0xbfeeff, emissive: 0x3a8fc0, emissiveIntensity: 0.5, transparent: true, opacity: 0.82, roughness: 0.2 });
        const n = Math.max(2, Math.round((wl.hw * 2) / 1.1));
        for (let i = 0; i < n; i++) {
          const h = 1.5 + ((i * 37) % 7) * 0.12;
          const b = new THREE.Mesh(new THREE.BoxGeometry((wl.hw * 2) / n - 0.06, h, wl.hd * 2), mat);
          b.position.set(-wl.hw + (wl.hw * 2 * (i + 0.5)) / n, h / 2, 0);
          b.rotation.z = (((i * 13) % 5) - 2) * 0.03;
          b.castShadow = true;
          group.add(b);
          // (1.74.8) "no more drawn models": Mirror Ice is a row of the frost woods' ice spires, as the Glacier is; each
          // drawn slab of ice only until its spire has come
          this.placeProp('icespire', group, { x: b.position.x, h: h * 1.3, rot: i * 1.7, ice: true, alive: () => !!group.parent, hide: [b] });
        }
        group.position.set(wl.x, 0, wl.z);
        group.rotation.y = -wl.rot;
        this.scene.add(group);
        v = { group, mat };
        this.wallViews.set(wl.id, v);
      }
      const rise = Math.min(1, (wl.dur - wl.t) / 0.2);
      const sink = Math.min(1, wl.t / 0.4);
      v.group.scale.y = Math.max(0.05, Math.min(rise, sink));
    }
    for (const [id, v] of this.wallViews) {
      if (seen.has(id)) continue;
      this.disposeGroup(v.group);
      this.wallViews.delete(id);
    }
  }

  /**
   * (0.81.3) A see-through copy of a hero in one material: the hand-built figure at once, then their own
   * rigged model (whatever look they wear: Eternal forms and the ninja too) once it has loaded.
   */
  makeGhost(cls, look, mat) {
    const group = new THREE.Group();
    const stand = buildHero(cls);
    stand.group.traverse((o) => { if (o.isMesh) { o.material = mat; o.castShadow = false; } });
    group.add(stand.group);
    const v = { group, rig: null, mat, alive: true };
    const id = 'hero_' + look;
    if (RIGGED[id]) {
      Promise.all([loadRigged(id), loadWeapon(cls, RIGGED[id].weaponScale || 1)]).then(([tpl, made]) => {
        if (!tpl || !v.alive) return;
        const rig = instantiate(tpl);
        if (tpl.spec.bow) rig.holdBow(mat, mat, false);
        else if (made) {
          const wpn = new THREE.Group();
          wpn.add(made.clone());
          rig.holdWeapon(wpn);
          if (tpl.spec.offhand) rig.holdOffhand(wpn.clone(), tpl.spec.offhand);
        }
        rig.group.traverse((o) => { if (o.isMesh) { o.material = mat; o.castShadow = false; } });
        stand.group.visible = false;
        group.add(rig.group);
        rig.baseTurn = rig.group.rotation.y;
        v.rig = rig;
      });
    }
    this.scene.add(group);
    return v;
  }
  dropGhost(v) {
    v.alive = false;
    this.disposeGroup(v.group);
  }

  /** (0.81.3) Umbra Gemina's twin shadow at a hero's shoulder, Ember Clones in flight, and Rime Halo's rings. */
  syncShades(world, alpha, dt) {
    if (!this.shadeViews) this.shadeViews = new Map();
    if (!this.rimeViews) this.rimeViews = [];
    const p = world.player;
    const me = world.cur ? world.cur.pid : 0;
    const who = [];
    if (p && !p.dead) who.push({ pid: me, cls: world.cls, look: this.heroLook || world.cls, shade: p.shadeAt, clones: p.fireClones, rime: p.rimeT > 0 ? p.rimeR : 0, x: p.x, z: p.z });
    for (const a of world.mode === 'explore' && world.allies ? world.allies() : []) {
      if (a.dead) continue;
      who.push({ pid: a.pid, cls: a.cls, look: heroLook(a.cls, a.spec, !!a.eform, a.outfit, a.form), shade: a.shade, clones: a.clones, rime: a.rime || 0, x: a.x, z: a.z });
    }
    const seen = new Set();
    const rings = [];
    for (const h of who) {
      // the twin shadow
      if (h.shade) {
        const key = `shade:${h.pid}`;
        seen.add(key);
        let v = this.shadeViews.get(key);
        if (v && v.look !== h.look) {
          this.dropGhost(v);
          v = null;
        }
        if (!v) {
          const mat = new THREE.MeshBasicMaterial({ color: 0x3a2470, transparent: true, opacity: 0.5, depthWrite: false });
          v = this.makeGhost(h.cls, h.look, mat);
          v.look = h.look;
          v.atk = h.shade.atk || 0;
          v.group.position.set(h.shade.x, 0, h.shade.z);
          this.burst(h.shade.x, 1, h.shade.z, { count: 16, color: 0x7a3cff, speed: 3, up: 3, life: 0.5 });
          this.shadeViews.set(key, v);
        }
        const g = v.group;
        const k = 1 - Math.exp(-14 * dt); // (smoothed: it trails you like a shadow)
        g.position.x += (h.shade.x - g.position.x) * k;
        g.position.z += (h.shade.z - g.position.z) * k;
        // (0.95) the shade's own Whirlwind: it turns with it; (0.96) and every move of yours, played on its own body
        const spinning = h.shade.spinT > 0;
        v.spin = spinning ? (v.spin || 0) + dt * Math.PI * 2 * 2.4 : 0;
        g.rotation.y = Math.PI / 2 - (h.shade.facing || 0);
        if (v.rig) v.rig.group.rotation.y = (v.rig.baseTurn || 0) + v.spin;
        g.position.y = h.shade.y || 0;
        const attackStart = (h.shade.atk || 0) !== v.atk;
        v.atk = h.shade.atk || 0;
        const mv = h.shade.move;
        let move = null, moveDur = 0;
        if (mv && mv.n !== v.moveN) {
          v.moveN = mv.n;
          [move, moveDur] = [mv.fx, mv.dur || 0];
        }
        if (v.rig) v.rig.update(dt, { moving: !!h.shade.moving && !(h.shade.act), attackStart, attackDur: 0.25, move, moveDur, spinning });
        v.mat.opacity = 0.42 + 0.1 * Math.sin(this.time * 4 + h.pid);
        if (Math.random() < 0.15) this.burst(g.position.x, 0.3 + Math.random() * 1.5, g.position.z, { count: 1, color: 0x5a2aa0, speed: 0.4, up: 1, gravity: 0, life: 0.6 });
      }
      // the clones of fire
      for (const c of h.clones || []) {
        const key = `clone:${c.id}`;
        seen.add(key);
        let v = this.shadeViews.get(key);
        if (!v) {
          const mat = new THREE.MeshBasicMaterial({ color: 0xff7a2a, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending });
          v = this.makeGhost(h.cls, h.look, mat);
          v.clone = true;
          v.hit = 0;
          v.group.scale.setScalar(0.85);
          this.burst(c.x, 1, c.z, { count: 12, color: 0xffb060, speed: 4, up: 3, life: 0.4 });
          this.shadeViews.set(key, v);
        }
        const g = v.group;
        g.position.set(lerp(c.px ?? c.x, c.x, alpha), 0.25, lerp(c.pz ?? c.z, c.z, alpha));
        g.rotation.y = Math.PI / 2 - c.facing;
        const striking = c.hitT > 0.2;
        if (v.rig) v.rig.update(dt, { moving: !striking, attackStart: striking && !v.wasHit, attackDur: 0.22 });
        v.wasHit = striking;
        v.mat.opacity = 0.65 + 0.2 * Math.sin(this.time * 20 + c.id);
        if (Math.random() < 0.6) this.burst(g.position.x, 0.5 + Math.random() * 1.4, g.position.z, { count: 1, color: Math.random() < 0.5 ? 0xff6a1a : 0xffc060, speed: 0.6, up: 2.2, gravity: 0, life: 0.45 });
      }
      // the rime rings: round the hero and their Shadows
      if (h.rime > 0) {
        rings.push({ x: h.pid === me ? this.hero.group.position.x : h.x, z: h.pid === me ? this.hero.group.position.z : h.z, r: h.rime });
        for (const sh of world.shadows || []) if (sh.pid === h.pid) rings.push({ x: sh.x, z: sh.z, r: h.rime });
      }
    }
    for (const [key, v] of this.shadeViews) {
      if (seen.has(key)) continue;
      const pos = v.group.position;
      this.burst(pos.x, 1, pos.z, { count: 14, color: v.clone ? 0xff8a3a : 0x7a3cff, speed: 3, up: 3, life: 0.45 });
      this.dropGhost(v);
      this.shadeViews.delete(key);
    }
    // rings, reused from a small pool
    while (this.rimeViews.length < rings.length) {
      const grp = new THREE.Group();
      // (2.21.0) Ko Ko, 23 December 2026: "these are some of the effects i am not a big fan off". The rime ring was a
      // flat bright band with a tinted disc inside and twelve drawn splinters turning on it; with a Shadow or ten out,
      // ten thick white hoops. It is rime now: the painted frost flower lying under the hero (and each Shadow), faint
      // and slowly turning, with a hair-thin line where its reach ends.
      const ringMat = new THREE.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.975, 1, 64), ringMat);
      ring.rotation.x = -Math.PI / 2;
      const frostTex = this.vfx && this.vfx.painted && this.vfx.painted.frost;
      const discMat = new THREE.MeshBasicMaterial({ color: 0x6ab8f0, map: frostTex || null, transparent: true, opacity: frostTex ? 0.34 : 0.08, depthWrite: false, side: THREE.DoubleSide, blending: frostTex ? THREE.AdditiveBlending : THREE.NormalBlending });
      const disc = new THREE.Mesh(frostTex ? new THREE.PlaneGeometry(2.1, 2.1) : new THREE.CircleGeometry(1, 48), discMat);
      disc.rotation.x = -Math.PI / 2;
      disc.position.y = -0.01;
      grp.add(ring, disc);
      const shards = disc; // (what turns)
      grp.userData = { ringMat, discMat, shards };
      this.scene.add(grp);
      this.rimeViews.push(grp);
    }
    this.rimeViews.forEach((grp, i) => {
      const r = rings[i];
      grp.visible = !!r;
      if (!r) return;
      if (grp.parent !== this.scene) this.scene.add(grp);
      grp.position.set(r.x, 0.06, r.z);
      grp.scale.set(r.r, 1, r.r);
      grp.userData.shards.rotation.z = this.time * 0.25;
      grp.userData.ringMat.opacity = 0.24 + 0.08 * Math.sin(this.time * 3 + i);
    });
  }

  /** Shadowdancer Shadows: dark, see-through copies of the hero that fade as they run out. (0.42:
   * the hero's own rigged model, blades and all, and they throw when the hero throws.) */
  syncShadows(world, dt) {
    if (!this.shadowViews) this.shadowViews = new Map();
    const seen = new Set(), P = world.player && world.player.enlPuppet, left = P ? P.until - world.time : 0; // (2.48.0) Shadow Puppet stands there as a figure of her: it was a smudge of ink
    if (this.puppetThrow) this.puppetThrow.t -= dt;
    const list = left > 0 && world.time < P.until ? [...(world.shadows || []), { id: 'puppet', x: P.x, z: P.z, facing: this.puppetThrow ? this.puppetThrow.dir : world.player.facing || 0, cls: 'rogue', t: left, dur: 8, throwT: this.puppetThrow && this.puppetThrow.t > 0 ? 1 : 0 }] : world.shadows || [];
    for (const s of list) {
      seen.add(s.id);
      let v = this.shadowViews.get(s.id);
      if (!v) {
        const group = new THREE.Group();
        const mat = new THREE.MeshBasicMaterial({ color: 0x4a2a88, transparent: true, opacity: 0.7, depthWrite: false });
        const ringMat = new THREE.MeshBasicMaterial({ color: 0x9a6cff, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide });
        const ring = new THREE.Mesh(this.ringGeo(), ringMat);
        ring.position.y = 0.05;
        group.add(ring);
        // the hand-built figure stands in until the rigged one is ready
        const stand = buildHero(s.cls);
        stand.group.traverse((o) => { if (o.isMesh) { o.material = mat; o.castShadow = false; } });
        group.add(stand.group);
        this.scene.add(group);
        v = { model: { group }, mat, ring, ringMat, rig: null, throwSeen: 0 };
        this.shadowViews.set(s.id, v);
        const look = s.umbral ? 'form_shadowdancer' : heroLook(s.cls, 'shadowdancer'); // (1.23) Gathering Dark's are the Umbral's own, katana and all
        const id = 'hero_' + look;
        if (RIGGED[id]) {
          Promise.all([loadRigged(id), loadWeapon(s.cls, RIGGED[id].weaponScale || 1, RIGGED[id].weaponLook || null)]).then(([tpl, made]) => {
            if (!tpl || !this.shadowViews.has(s.id)) return;
            const rig = instantiate(tpl);
            if (made) {
              const wpn = new THREE.Group();
              wpn.add(made.clone());
              rig.holdWeapon(wpn);
              if (tpl.spec.offhand) rig.holdOffhand(wpn.clone(), tpl.spec.offhand);
            }
            rig.group.traverse((o) => { if (o.isMesh) { o.material = mat; o.castShadow = false; } });
            stand.group.visible = false;
            group.add(rig.group);
            rig.baseTurn = rig.group.rotation.y;
            v.rig = rig;
          });
        }
        this.burst(s.x, 1, s.z, { count: 16, color: 0x7a3cff, speed: 4, up: 3, life: 0.5 });
      }
      const g = v.model.group;
      g.position.set(s.x, 0, s.z);
      g.rotation.y = Math.PI / 2 - s.facing;
      if (v.rig) {
        // a fresh throw (or copied cut): play the kunai throw once
        const throwing = s.throwT > 0;
        const start = throwing && !v.wasThrowing;
        v.wasThrowing = throwing;
        v.rig.update(dt, { moving: false, move: start ? (s.cut ? (s.cut === 2 ? 'umbralcut2' : 'umbralcut') : 'kunai') : null, moveDur: 0 }); // (1.23) or the Umbral's cut (1.24: two, one each way)
      } else g.position.y = s.throwT > 0 ? 0.15 : 0;
      const fade = Math.min(1, s.t / 0.8);
      v.mat.opacity = (0.55 + 0.12 * Math.sin(this.time * 5)) * fade;
      v.ringMat.opacity = 0.55 * fade;
      v.ring.scale.setScalar(0.9 + 0.5 * (s.t / s.dur));
      if (Math.random() < 0.25) this.burst(s.x, 0.4 + Math.random() * 1.4, s.z, { count: 1, color: 0x5a2aa0, speed: 0.6, up: 1.2, gravity: 0, life: 0.6 });
    }
    for (const [id, v] of this.shadowViews) {
      if (seen.has(id)) continue;
      const pos = v.model.group.position;
      if (v.run && v.run.t < v.run.dur) { // (2.42.0) Eclipse: it runs through, and is gone at the end of it
        const u = v.run; if (v.rig) v.rig.update(dt, { moving: true, move: u.t === 0 ? 'dash' : null, moveDur: 0 });
        u.t += dt; const k = Math.min(1, u.t / u.dur);
        pos.set(u.x + (u.x1 - u.x) * k, 0, u.z + (u.z1 - u.z) * k); v.model.group.rotation.y = Math.PI / 2 - u.dir;
        v.mat.opacity = 0.85; v.ringMat.opacity = 0;
        continue;
      }
      this.burst(pos.x, 1, pos.z, { count: 14, color: 0x7a3cff, speed: 3, up: 3, life: 0.45 });
      this.disposeGroup(v.model.group);
      this.shadowViews.delete(id);
    }
  }


  /**
   * (1.31) The Grovekeeper's Sylvan Spirits: archers of light, green and see-through, standing in a ring round her (the
   * archer's own model, ghosted); they turn to what they shoot, run as they follow, and fade as they are hurt.
   */
  syncSpirits(world, dt) { syncSentinels(this, world, dt); } // (2.93.0) sentinels.js: two tree-archers as tall as a house (they were saplings; before that, ghostly copies of her)

  /** (1.31) The Ley Mage's circle, under her while it lasts: a slow-turning ring of violet light. */
  syncLey(world) {
    const L = world.player && world.player.ley;
    if (!L) { if (this.leyRing) this.leyRing.visible = false; return; }
    if (!this.leyRing) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xb09cff, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide });
      this.leyRing = new THREE.Group();
      const outer = new THREE.Mesh(new THREE.RingGeometry(0.975, 1, 64).rotateX(-Math.PI / 2), mat);
      // (2.21.0) Ko Ko, 23 December 2026: "these are some of the effects i am not a big fan off" (flat see-through plates).
      // The circle was a tinted disc with a drawn hexagon in it: a grey plate on the grass. It is the painted sigil now,
      // faint and slowly turning, inside the same thin ring; the drawn shapes stand in only until the picture has come.
      const sig = this.vfx && this.vfx.painted && (this.vfx.painted.sigil || this.vfx.painted.rune);
      if (sig) {
        const pic = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: sig, color: 0x8f70ff, transparent: true, opacity: 0.4, depthWrite: false }));
        this.leyRing.add(outer, pic);
        this.leyPic = pic.material;
      } else {
        const inner = new THREE.Mesh(new THREE.RingGeometry(0.6, 0.63, 6).rotateX(-Math.PI / 2), mat);
        const fill = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x6a50ff, transparent: true, opacity: 0.08, depthWrite: false }));
        this.leyRing.add(outer, inner, fill);
      }
      this.leyRing.renderOrder = 2;
      this.scene.add(this.leyRing);
      this.leyMat = mat;
    }
    this.leyRing.visible = true;
    { const g = this.hero && this.hero.group ? this.hero.group.position : L; this.leyRing.position.set(g.x, 0.06, g.z); } // (2.90.0) under her, wherever she goes
    this.leyRing.scale.setScalar(L.r);
    this.leyRing.rotation.y = this.time * 0.3;
    this.leyMat.opacity = (world.player.inLey ? 0.65 : 0.4) * Math.min(1, L.t / 1.5) + 0.05 * Math.sin(this.time * 3);
    if (this.leyPic) this.leyPic.opacity = (world.player.inLey ? 0.62 : 0.38) * Math.min(1, L.t / 1.5); // (brighter while she stands in it)
  }

  /** Where a friend stands as drawn (whose blow it was: the struck give way from them), or null. */
  /** (2.39.0) A boss's after-image: its own body, in its own light, doing again what it did, and gone. */
  bossGhost(ev, world) {
    const e = world.enemies.find((o) => o.id === ev.id); if (!e) return;
    const spec = creatureSpec(e.type, e); if (!spec) return;
    loadCreature(spec).then((tpl) => {
      if (!tpl) return;
      const rig = makeCreature(tpl, { ...spec, weapon: null }), S = STUFF[ev.fx] || STUFF.void, last = this.danceTrail;
      for (const m of rig.mats) { m.transparent = true; m.depthWrite = false; m.opacity = 0; m.color.set(S.d); if (m.emissive) { m.emissive.set(S.d); m.emissiveIntensity = 0.8; m.emissiveMap = null; } m.map = null; m.blending = THREE.AdditiveBlending; m.needsUpdate = true; }
      const g = new THREE.Group(); g.add(rig.group); g.position.set(ev.x, this.vfx ? this.vfx.h(ev.x, ev.z) : 0, ev.z); g.rotation.y = Math.PI / 2 - ev.dir; this.scene.add(g);
      rig.dance(ev.clip || (last && last.id === ev.id && last.clip) || 'thrust', ev.lands);
      let t = 0; const end = ev.lands + 0.45;
      this.vfx.items.push({ update: (dt) => { t += dt; rig.update(dt, { moving: false }); const o = 0.5 * Math.min(1, t / 0.15) * Math.min(1, (end - t) / 0.35); for (const m of rig.mats) m.opacity = Math.max(0, o); if (t < end) return true; this.scene.remove(g); return false; } });
    });
  }

  /** (2.38.0) For checks: a path's blow, landed where asked. */
  showBlow(who, hit) { landBlow(this.vfx, who, null, hit); }
  allyAt(pid) { const v = this.allyViews && this.allyViews.get(pid), g = v && v.model && v.model.group; return g ? { x: g.position.x, z: g.position.z } : null; }

  /** A friend's animation state (0.41.1): their swings and skills, fed by their events. */
  allyAnim(pid) {
    if (!this.allyAnims) this.allyAnims = new Map();
    let an = this.allyAnims.get(pid);
    if (!an) {
      an = { swing: 1, swingDur: 0.2, spin: 0, move: null, cls: null };
      this.allyAnims.set(pid, an);
    }
    return an;
  }

  /** (2.127.1) Seconds until this one of the locals has their breath back (render/spent.js). */
  breathOf(id) { const v = this.allyViews && this.allyViews.get('troop:b_' + id); return v && v.spent ? v.spent.breathLeft : 0; }
  /** (2.116.0) What one of the locals does besides fighting: { id: { emote, at, till, turn } } (ui/battle.js). Cut short by a blow, a step or a fall. */
  bandActs(f, world) {
    const A = this.bandDo && this.bandDo.get(f.id); if (!A || world.time > A.till || world.time < A.at || f.down) return {}; const busy = f.moving || f.tid || f.guard, p = world.player;
    return { ...(A.emote && !busy ? { emote: A.emote, emoteAt: A.at } : {}), ...(A.talk && !busy ? { sheathed: true } : {}), ...(A.turn && !f.moving ? { facing: Math.atan2(p.z - f.z, p.x - f.x) } : {}) };
  }
  syncAllies(world, alpha, dt) {
    if (!this.allyViews) this.allyViews = new Map();
    const list = world.mode === 'explore' && world.allies ? world.allies().slice() : [];
    // (0.81) the Wishkeep's heroes, drawn like other players' heroes (with the keep's crimson on their blades)
    const day = !(world.tide && world.tide.state === 'on');
    if ((!day || !(world.map && world.map.id === 'wishkeep')) && this.heroLife && this.heroLife.size) this.heroLife.clear(); // (the night: to their posts, as the game has them; 0.99.1: and nothing kept from a visit before)
    for (const t of world.troops || []) {
      const it = { pid: 'troop:' + t.id, cls: t.cls, x: t.x, z: t.z, px: t.px, pz: t.pz, facing: t.facing, moving: !!t.moving && !t.dead, dead: false, hurt: !!t.dead /* (2.125.0) the Wishkeep's heroes too: spent for tonight, on one knee, and back tomorrow */, as: TROOP_AS[t.cls] || 1, troop: t.id, rar: t.rar || 0, hp: t.hp, maxHp: t.maxHp, shield: t.shield > 0, gender: t.gender || 'm' };
      if (day && !t.dead && world.map && world.map.id === 'wishkeep') {
        // (0.91) between nights: about their hall, and practising now and then (only drawn)
        const L = heroDay((this.heroLife = this.heroLife || new Map()), t, world, dt);
        [it.x, it.z, it.px, it.pz, it.facing, it.moving] = [L.x, L.z, L.x, L.z, L.facing, L.moving];
        if (L.swing) {
          const an = this.allyAnim(it.pid);
          an.swing = 0;
          an.swingDur = 0.35;
        }
      }
      list.push(it);
    }
    for (const f of (this.townBand && world.map && world.map.id === 'town' ? this.townBand : bandOf(world))) list.push({ pid: 'troop:b_' + f.id, cls: f.cls, x: f.x, z: f.z, px: f.px, pz: f.pz, facing: f.facing, moving: !!f.moving, dead: false, hurt: !!f.down /* (2.125.0) on one knee, never fallen (render/kneel.js) */, as: TROOP_AS[f.cls] || 1, troop: 'b_' + f.id, rar: f.rar || 0, body: f.body, hp: f.hp, maxHp: f.maxHp, gender: f.gender || 'm', band: f.lead ? 2 : 1, guard: !!(f.tid || f.guard), fighting: !!(f.tid || f.guard), ...this.bandActs(f, world) }); // (2.114.0) the locals in a battle (sim/battles.js)
    const seen = new Set();
    for (const a of list) {
      let v = this.allyViews.get(a.pid);
      const look = a.troop ? `${a.body || troopLook(a.cls, a.gender, a.rar)}:${a.rar || 0}` : heroLook(a.cls, a.spec, !!a.eform, a.outfit, a.form); // (0.92) a keeper in their Seraph; (1.9.14) their outfit
      if (v && (v.cls !== a.cls || v.look !== look)) {
        v.model.disposed = true;
        this.disposeGroup(v.model.group);
        v = null;
      }
      if (!v && a.troop) {
        // (0.81.1) the keep's heroes are its own sworn, not copies of a player's hero; (0.83) a man or a woman
        // of their class in the keep's colours, animated like the party (the hand-built one only until it loads)
        const model = buildHero(a.cls);
        upgradeHero(model, a.cls, a.body || troopLook(a.cls, a.gender, a.rar)); // (1.33) a Common recruit may be a young adventurer
        if (a.rar >= 3 && !a.band) {
          // (0.82) Epic and rarer: a ring of their rarity's colour at their feet
          const ring = new THREE.Mesh(this.ringGeo(), new THREE.MeshBasicMaterial({ color: RARITIES[a.rar].color, transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
          ring.position.y = 0.05;
          ring.scale.setScalar(a.rar >= 6 ? 1.1 : 0.85);
          model.group.add(ring);
        }
        this.scene.add(model.group);
        v = { model, cls: a.cls, look, walk: 0 };
        this.allyViews.set(a.pid, v); if (a.spec) warmFifth(a.spec);
      }
      if (!v) {
        const model = buildHero(a.cls);
        upgradeHero(model, a.cls, look);
        this.scene.add(model.group);
        v = { model, cls: a.cls, look, walk: 0 };
        this.allyViews.set(a.pid, v); if (a.spec) warmFifth(a.spec);
      }
      if (!a.troop && a.gear) dressHero(v.model, a.cls, a.appearance, a.gear, null, a.plain);
      if (!v.model.keep && (a.glow || null) !== (v.model.glowId ?? null)) this.applyGlow(v.model, a.glow);
      seen.add(a.pid);
      if (!a.troop) this.syncChampion(a.pid, v.model, world.champs && !a.champOff ? world.champs.get(a.pid) || 0 : 0, dt, !!a.moving, a.x, a.z, v.look === 'statue'); // (1.9.35)
      if (!a.troop) this.syncMantle(v.model, !!a.regalia && v.look !== 'statue', dt, !!a.moving); // (1.9.36)
      if (a.band && v.model.rig && !v.blue && (!a.body || a.body === 'f_pol')) { v.blue = true; v.model.rig.group.traverse((o) => { if (o.isMesh && o.material && o.material.map && !o.material.userData.cloth) { const was = o.material; o.material = was.clone(); o.material.onBeforeCompile = was.onBeforeCompile; o.material.customProgramCacheKey = was.customProgramCacheKey; /* (2.126.0) a copy leaves these behind, and with them went the light along the edges that every hero has: the whole watch stood there darker than anybody else */ reCloth(o.material, world.map && world.map.battle && BATTLES[world.map.battle] && BATTLES[world.map.battle].cloth !== undefined ? BATTLES[world.map.battle].cloth : world.map && PATROLS[world.map.id] && PATROLS[world.map.id].cloth !== undefined ? PATROLS[world.map.id].cloth : 0.6); } }); } // (2.114.0) the watch wears blue (Bram: "that's his blue")
      const g = v.model.group;
      g.visible = true;
      g.rotation.order = 'YXZ';
      g.rotation.y = Math.PI / 2 - a.facing;
      const x = lerp(a.px ?? a.x, a.x, alpha);
      const z = lerp(a.pz ?? a.z, a.z, alpha);
      const an = this.allyAnim(a.pid);
      an.cls = a.cls;
      const attackStart = an.swing === 0;
      if (an.swing < 1) an.swing = Math.min(1, an.swing + dt / an.swingDur);
      if (an.spin > 0) an.spin = Math.max(0, an.spin - dt / 0.32);
      if (a.troop) {
        // (0.83) a Barrier: a pale bubble while it holds
        if (a.shield && !a.dead && !v.bubble) {
          v.bubble = new THREE.Mesh(new THREE.SphereGeometry(1.15, 18, 12), new THREE.MeshBasicMaterial({ color: 0x8ac8ff, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending }));
          v.bubble.position.y = 1.0;
          g.add(v.bubble);
        }
        if (v.bubble) v.bubble.visible = !!a.shield && !a.dead;
      }
      const gait = paceOf(v, x, z, dt), goes = !!a.moving && gait.going; // (2.126.1) render/pace.js
      if (v.model.keep) {
        g.position.set(x, 0, z);
        v.model.anim(dt, { moving: goes, dead: a.dead, swing: an.swing });
      } else if (v.model.rig) {
        g.rotation.order = 'YXZ';
        g.rotation.x = 0;
        g.position.set(x, -(a.leap ? 0 : this.wade(a.pid, x, z, dt, !!a.moving)), z); // (1.9.22) wading
        const theirRankTrail = !a.troop && this.trailFor && this.trailFor(a.pid) && this.rankFor ? rankTrailLook(rankOf(this.rankFor(a.pid).ess)) : null; // (1.21)
        const theirEform = !!a.eform && !a.troop;
        this.eformOn = this.eformOn || new Set();
        if (theirEform) this.eformOn.add(a.pid); else this.eformOn.delete(a.pid);
        this.eternalTrail(a.pid, x, z, !!theirRankTrail || theirEform, dt, theirRankTrail); // (1.19) their Eternal trail; (1.21) or their rank's
        this.eternalAura(a.pid, x, z, theirEform && !a.dead, dt); // (1.33)
        { const on = a.dr != null && !a.dead, Dg = a.spec === 'sharpshooter' && !a.dead && !a.troop && !on ? this.dragonAt(world, a.pid, x, z, dt) : null; // (28 Dec) a friend's, as she sees it herself
          this.guardDragon(a.pid, Dg ? Dg.x : x, Dg ? Dg.z : z, on || !!Dg || (!!a.dguard && !a.troop), dt, { look: a.wlook || null, wild: 0, circle: Dg ? Dg.circle : 0, size: on ? 2.9 : Dg ? Dg.size : 1, run: on ? { ride: a.dr } : Dg ? Dg.run : null }); } // (1.21.3); (1.63.1) in the look she wears
        // their attacks, skills, rolls and leaps, like this player's own (0.41.1)
        const wound = an.wind || null; // (a skill they have begun to cast: their body winds up for it too)
        an.wind = null;
        let move = an.move;
        let moveDur = 0;
        if (a.dash && !v.prevDash && (!move || move === 'dash')) [move, moveDur] = ['dash', a.dash];
        if (a.leap && !v.prevLeap && (!move || move === 'leap')) [move, moveDur] = ['leap', a.leap];
        v.prevDash = !!a.dash;
        v.prevLeap = !!a.leap;
        an.move = null;
        const spinning = !!a.spin || an.spin > 0;
        if (spinning) v.spinAngle = (v.spinAngle || 0) + dt * Math.PI * 2 * 2.4;
        else v.spinAngle = 0;
        // (2.27) a friend struck gives with the body too: read from their health (a drop of a sixtieth or more at once: a blow, not a burn), from the
        // nearest enemy, as the hero's own is
        const hpNow = a.hp, hpMax = a.maxHp || 0;
        if (hpMax > 0 && v.hpWas != null && !a.dead && v.model.rig.struck && v.hpWas - hpNow > hpMax / 60) {
          let near = null, nd = 14; for (const e of world.enemies) if (!e.dead) { const d = Math.hypot(e.x - x, e.z - z); if (d < nd) { nd = d; near = e; } }
          v.model.rig.struck(near ? x - near.x : -Math.cos(a.facing), near ? z - near.z : -Math.sin(a.facing), 1 + Math.min(1, (v.hpWas - hpNow) / hpMax / 0.15));
        }
        v.hpWas = hpNow;
        const lag = this.turnLag(v, g.rotation.y, dt, attackStart || !!a.dash || !!a.leap);
        v.model.rig.group.rotation.y = (v.model.rig.baseTurn || 0) + v.spinAngle + lag;
        const act = a.mnt || (this.mounts && this.mounts.all.has(a.pid)) ? (this.mounts || (this.mounts = new Mounts(this))).act(a.pid, a.mnt, goes, dt) : null, ridden = act ? { emote: act, emoteStart: false, moving: false, speed: 0, sheathe: true, sheatheStyle: 'walk' } : this.onDragon(a.pid) ? { emote: 'posed:gallop', emoteStart: false, moving: false, speed: 0, move: null } : null; // (2.103.0); (2.105.0)
        v.model.rig.update(dt, { bank: lag, wind: wound && !a.dead ? wound[0] : null, windSecs: wound ? wound[1] : 0, dead: a.dead, moving: (a.troop ? gait.going : goes) && !a.dash && !a.leap, walk: !!a.walk, speed: a.walk ? 1.8 : legSpeed(gait, 0), attackStart: attackStart && !a.dead && !a.spin, guard: !!a.guard, ...(a.sheathed ? { sheathe: true } : {}), attackDur: an.swingDur, attackLand: an.landIn || 0, spinning, move: a.dead ? null : move, moveDur, period: a.as > 0 ? 1 / a.as : 0,
          ...this.emoteState(v, a.emote, a.emoteAt, world.time), ...(ridden || {}) }); // (1.9)
        if (a.band) { // (2.127.1) what the fight took out of them (render/spent.js)
          let fr = null, fd = 1e9; for (const o of list) if (o.band && o !== a) { const d = Math.hypot(o.x - x, o.z - z); if (d < fd && d > 0.3) { fd = d; fr = o; } }
          (v.spent || (v.spent = makeSpent(v.model.rig.group, [...a.pid].reduce((n, c) => n + c.charCodeAt(0), 0)))).tick(dt, { busy: !!a.hurt || !!a.fighting || an.swing < 1, swing: attackStart || !!move || !!wound, run: gait.going, acting: !!a.emote, friend: fr && fd < 14 ? [fr.x, fr.z] : null, x, z, facing: a.facing });
        }
        if (a.hurt || (v.kneel && v.kneel.k > 0)) (v.kneel || (v.kneel = makeKneel(v.model.rig.group, x))).tick(dt, !!a.hurt);
        this.sitDragon(a.pid, g, v.model); // (2.105.0)
        if (this.mounts && this.mounts.all.has(a.pid)) this.mounts.place(a.pid, { g, hip: this.hipOf(v.model), x: g.position.x, z: g.position.z, ry: g.rotation.y, moving: goes, speed: 6.6 * RIDE.speed * (a.mnt && a.mnt.gal ? RIDE.gallop : 1) }, dt);
        this.tears(v.model.rig.emoteFx, dt, 0); // (1.19.3)
      } else if (a.dead) {
        g.rotation.x = -Math.PI / 2 + 0.15;
        g.position.set(x, 0.3, z);
      } else {
        g.rotation.x = 0;
        if (a.moving) v.walk += dt * 11;
        g.position.set(x, a.moving ? Math.abs(Math.sin(v.walk)) * 0.12 : 0, z);
      }
    }
    for (const [pid, v] of this.allyViews) {
      if (seen.has(pid)) continue;
      if (v.model.champion) {
        v.model.champion.dispose();
        v.model.champion = null;
      }
      if (v.model.mantle) {
        v.model.mantle.dispose();
        v.model.mantle = null;
      }
      this.disposeGroup(v.model.group);
      this.allyViews.delete(pid); if (this.mounts) this.mounts.drop(pid); // (2.103.0)
      this.eternalTrail(pid, 0, 0, false, 0); // (1.19.5) and their trail
      this.eternalAura(pid, 0, 0, false, 0); if (this.eformOn) this.eformOn.delete(pid); // (1.33)
      if (this.allyAnims) this.allyAnims.delete(pid);
    }
  }


  /** (0.91) Benches round the keep's plaza, for the old folk to sit and talk (only drawn: not solid to the game's eye here). */
  buildBenches(world) {
    const spots = benchSpots(world);
    const wood = new THREE.MeshStandardMaterial({ color: 0x7a5434, roughness: 0.9 });
    for (const b of spots) {
      const g = new THREE.Group();
      const seat = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 0.45), wood);
      seat.position.y = 0.46;
      const back = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.45, 0.08), wood);
      back.position.set(0, 0.78, -0.22);
      g.add(seat, back);
      for (const sx of [-0.65, 0.65]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.46, 0.4), wood);
        leg.position.set(sx, 0.23, 0);
        g.add(leg);
      }
      for (const m of g.children) {
        m.castShadow = true;
        m.receiveShadow = true;
      }
      g.position.set(b.x, 0, b.z);
      g.rotation.y = Math.PI / 2 - b.face;
      this.scene.add(g);
      this.benchViews.push(g);
      // (1.71.8) Ko Ko: "no more drawn models": a plank bench from Quaternius's Fantasy Props MegaKit (CC0), made the
      // plaza's 1.6 m long (tools/assets/compose.py); the boxes above only show if it cannot load
      this.placeProp('bench', g, { w: 1.6, hide: [...g.children] });
    }
    return spots;
  }

  /** (0.84) A Tide foe's swing, played from the moment it hits (its wind-up runs this long). */
  tideSwing(id, kind, dur) {
    const v = this.views.get(id);
    if (!v) return;
    [v.tSwing, v.tDur, v.tKind] = [dur, dur, kind];
  }

  /** (0.81) The Wishkeep's events: its heroes' blows and skills, the Tide's blows, wards and wrecks, the god's miracles. */
  /**
   * (0.92) The Seraph on its plinth: there once raised, its light on the keep's heroes. (A visitor sees their friend's, from the snapshot.)
   */
  syncSeraph(world, dt) {
    const v = this.seraphView;
    if (!v) return;
    const inKeep = world.map && world.map.id === 'wishkeep';
    const st = !inKeep ? null : world.keepVisit ? world.keepStatueShown : world.player && world.player.keep && world.player.keep.statue;
    if (st && !v.model && !v.loading) {
      v.loading = true;
      loadRigged('hero_statue').then((tpl) => {
        if (!tpl || v.dead) return;
        const rig = instantiate(tpl);
        rig.group.rotation.y = (rig.group.rotation.y || 0) + v.face;
        rig.group.position.y = 0.55;
        v.group.add(rig.group);
        v.model = rig;
        v.mats = [];
        rig.group.traverse((o) => { if (o.isMesh) v.mats.push(o.material); });
      });
    }
    if (v.model) {
      v.model.group.visible = !!st;
    }
    v.glow.visible = !!st;
    if (v.glow.visible) v.glow.material.opacity = 0.35 + 0.15 * Math.sin(this.time * 2.2);
  }
  keepFx(ev) {
    const streak = (x, z, tx, tz, color, w = 0.12, dur = 0.18) => {
      const len = Math.hypot(tx - x, tz - z) || 0.1;
      this.flash(this.rectGeo(), { x, z, y: 1.2, dir: Math.atan2(tz - z, tx - x), color, from: len, to: len, sz: w / len, dur, opacity: 0.85 });
    };
    if (ev.type === 'troopHit') {
      const an = this.allyAnim('troop:' + ev.id);
      an.cls = ev.cls;
      if (ev.move) an.move = ev.move; /* (2.116.0) a blow of their own, wound up for (sim/battles.js FORMS) */ else { an.swing = 0; an.swingDur = 0.22; }
      if (String(ev.id).startsWith('b_') && this.vfx) { // (2.126.0) the locals: a blade that is seen to go round, and somebody struck by it (it was a faint wedge of light); an arrow that flies
        const c = ev.cls === 'mage' ? [0xd8c8ff, 0x8a6cff] : ev.cls === 'archer' ? [0xfff6dc, 0xe8b860] : [0xffffff, 0xa8c4e0], all = ev.move === 'moonSpin' || ev.move === 'nova', big = ev.move === 'cone';
        if (ev.ranged && ev.cls === 'archer') flyArrow(this, ev); else if (ev.ranged) { this.vfx.slash({ x0: ev.x, z0: ev.z, x1: ev.tx, z1: ev.tz, y: 1.25, width: ev.cls === 'mage' ? 0.42 : 0.2, color: c[0], color2: c[1], dur: 0.26, draw: 0.1 }); }
        else this.vfx.arc({ x: ev.x, z: ev.z, y: big ? 1.25 : 1, dir: ev.dir, range: all ? 3.1 : big ? 3 : 2.6, angle: all ? 6.1 : big ? 2.1 : 2.5, color: c[0], color2: c[1], dur: all ? 0.36 : 0.28, width: 0.34, flip: ev.move === 'iaiB', tilt: big ? 0.5 : ev.move === 'iaiA' ? 0.16 : ev.move === 'iaiB' ? -0.16 : 0, glowParts: false });
        this.burst(ev.tx, 1.15, ev.tz, { count: big || all ? 12 : 7, color: c[0], speed: big ? 7 : 5, up: 2.4, life: 0.28 }); if (big) this.shake = Math.max(this.shake || 0, 0.05);
      } else if (ev.ranged) streak(ev.x, ev.z, ev.tx, ev.tz, ev.cls === 'mage' ? 0xb48cff : 0xfff0c0);
      else this.flash(this.sectorGeo(2.2, 0.55), { x: ev.x, z: ev.z, y: 1.0, dir: ev.dir, color: 0xffd8dc, from: 2.0, to: 2.6, dur: 0.18, opacity: 0.45 });
    } else if (ev.type === 'troopSkill') {
      // (0.83) sixteen skills, each with its own mark, and a move of the hero's own where their class has one
      const an = this.allyAnim('troop:' + ev.id);
      an.swing = 0;
      an.swingDur = 0.3;
      const MOVE = { cleave: 'cone', bash: 'strike', pierce: 'line', volley: 'barrage', lunge: 'dash', fireball: 'bolt', frostnova: 'orb', chain: 'bolt', meteor: 'meteor' };
      if (ev.skill === 'whirlwind') an.spin = 1;
      else if (MOVE[ev.skill]) an.move = MOVE[ev.skill];
      const C = { cleave: 0xffd8a0, bash: 0xffe6b0, pierce: 0xfff0c0, volley: 0xfff0c0, warcry: 0xff9a3a, taunt: 0xff5a4a, lunge: 0xff9a7a, whirlwind: 0xffd8a0, fireball: 0xff6a2a, frostnova: 0x9ae0ff, mend: 0x7fe0a0, chain: 0xb8a8ff, barrier: 0x8ac8ff, meteor: 0xff7a2a, ward: 0x8ac8ff, radiance: 0xfff2a0 };
      const color = C[ev.skill] || 0xffffff;
      const ring = (x, z, from, to, dur = 0.4, opacity = 0.8) => this.flash(this.ringGeo(), { x, z, color, from, to, dur, opacity });
      const disc = (x, z, to, dur = 0.3, opacity = 0.5) => this.flash(this.discGeo(), { x, z, color, from: 0.5, to, dur, opacity });
      const sk = ev.skill;
      if (sk === 'cleave' || sk === 'whirlwind') {
        disc(ev.x, ev.z, ev.r || 2.8);
        if (sk === 'whirlwind') ring(ev.x, ev.z, 1, ev.r || 3.5, 0.5);
      } else if (sk === 'warcry' || sk === 'taunt' || sk === 'radiance') {
        ring(ev.x, ev.z, 0.6, ev.r || 7, 0.6, 0.7);
        disc(ev.x, ev.z, 2, 0.4, 0.35);
        if (sk === 'radiance') this.burst(ev.x, 1.5, ev.z, { count: 24, color, speed: 4, up: 5, life: 0.8 });
        if (sk === 'taunt') this.shake = Math.max(this.shake, 0.15);
      } else if (sk === 'chain' && ev.pts) {
        for (let i = 1; i < ev.pts.length; i++) {
          streak(ev.pts[i - 1][0], ev.pts[i - 1][1], ev.pts[i][0], ev.pts[i][1], color, 0.18, 0.28);
          this.burst(ev.pts[i][0], 1, ev.pts[i][1], { count: 6, color, speed: 3, up: 3, life: 0.3 });
        }
      } else if (sk === 'meteor') {
        // the warning: a ring that tightens until it lands
        this.flash(this.ringGeo(), { x: ev.tx, z: ev.tz, color: 0xff5a2a, from: ev.r * 1.6, to: ev.r, dur: ev.delay || 0.8, opacity: 0.9 });
      } else if (sk === 'pierce') {
        streak(ev.x, ev.z, ev.tx, ev.tz, color, 0.3, 0.3);
      } else if (sk === 'bash') {
        ring(ev.tx, ev.tz, 0.3, 1.4, 0.3);
        this.burst(ev.tx, 1.4, ev.tz, { count: 10, color, speed: 4, up: 3, life: 0.4 });
      } else {
        streak(ev.x, ev.z, ev.tx, ev.tz, color, 0.25, 0.3);
        ring(ev.tx, ev.tz, 0.4, ev.r || 1.6);
        this.burst(ev.tx, 1, ev.tz, { count: 14, color, speed: 5, up: 4, life: 0.5 });
      }
    } else if (ev.type === 'troopHeal') {
      // (0.83) a healer's strike: a thread of green light
      const an = this.allyAnim('troop:' + ev.id);
      an.swing = 0;
      an.swingDur = 0.25;
      streak(ev.x, ev.z, ev.tx, ev.tz, 0x7fe0a0, 0.1, 0.25);
      this.burst(ev.tx, 1.2, ev.tz, { count: 5, color: 0x9affb8, speed: 1.5, up: 3, life: 0.5 });
    } else if (ev.type === 'troopMeteor') {
      this.flash(this.discGeo(), { x: ev.x, z: ev.z, color: 0xff7a2a, from: 0.5, to: ev.r, dur: 0.45, opacity: 0.7 });
      this.burst(ev.x, 1.5, ev.z, { count: 30, color: 0xff8a3a, speed: 7, up: 7, life: 0.8 });
      this.shake = Math.max(this.shake, 0.3);
    } else if (ev.type === 'troopRaised') {
      this.burst(ev.x, 1, ev.z, { count: 20, color: 0xfff2a0, speed: 2, up: 6, life: 0.9 });
    } else if (ev.type === 'troopDodge') {
      this.burst(ev.x, 1.2, ev.z, { count: 3, color: 0xdddddd, speed: 3, up: 1, life: 0.25 });
    } else if (ev.type === 'tideSlamWarn' || ev.type === 'starWarn') {
      if (ev.id != null) this.tideSwing(ev.id, 'chop', ev.t);
      // (0.84) a ring that tightens until it lands
      const c = ev.type === 'starWarn' ? 0xffe08a : 0x8a6aff;
      this.flash(this.ringGeo(), { x: ev.x, z: ev.z, color: c, from: ev.r * 1.5, to: ev.r, dur: ev.t || 0.8, opacity: 0.9 });
      this.flash(this.discGeo(), { x: ev.x, z: ev.z, color: c, from: ev.r, to: ev.r, dur: ev.t || 0.8, opacity: 0.18 });
    } else if (ev.type === 'tideSlam' || ev.type === 'starFall') {
      const c = ev.type === 'starFall' ? 0xffd070 : 0x8a6aff;
      this.flash(this.discGeo(), { x: ev.x, z: ev.z, color: c, from: 0.5, to: ev.r, dur: 0.4, opacity: 0.6 });
      this.burst(ev.x, 1.2, ev.z, { count: 26, color: c, speed: 7, up: 6, life: 0.7 });
      this.shake = Math.max(this.shake, ev.type === 'tideSlam' ? 0.45 : 0.2);
    } else if (ev.type === 'possessFx') {
      // (0.92) into the Seraph or out: a column of pale gold
      this.flash(this.discGeo(), { x: ev.x, z: ev.z, color: 0xffe9b0, from: 0.4, to: 3.2, dur: 0.5, opacity: 0.6 });
      this.burst(ev.x, 1.4, ev.z, { count: 40, color: 0xfff4d8, speed: 4, up: 7, life: 0.9 });
    } else if (ev.type === 'rotSplit') {
      this.flash(this.discGeo(), { x: ev.x, z: ev.z, color: 0x9ac040, from: 0.3, to: 2.5, dur: 0.3, opacity: 0.55 });
      this.burst(ev.x, 0.8, ev.z, { count: 16, color: 0xb0d060, speed: 6, up: 4, life: 0.5 });
    } else if (ev.type === 'cinderBurst') {
      this.flash(this.discGeo(), { x: ev.x, z: ev.z, color: 0xff7a2a, from: 0.3, to: ev.r, dur: 0.3, opacity: 0.55 });
      this.burst(ev.x, 0.8, ev.z, { count: 16, color: 0xffa040, speed: 6, up: 4, life: 0.5 });
    } else if (ev.type === 'mournerRaise') {
      this.tideSwing(ev.id, 'cast', 0.5);
      streak(ev.x, ev.z, ev.tx, ev.tz, 0xb08aff, 0.12, 0.5);
      this.burst(ev.tx, 0.5, ev.tz, { count: 18, color: 0xb08aff, speed: 2, up: 5, life: 0.9 });
    } else if (ev.type === 'tideCall') {
      this.flash(this.ringGeo(), { x: ev.x, z: ev.z, color: 0x8a6aff, from: 0.5, to: 3.5, dur: 0.6, opacity: 0.8 });
    } else if (ev.type === 'tideBossRage' || ev.type === 'tideBossDown') {
      this.burst(ev.x, 2.5, ev.z, { count: 40, color: ev.type === 'tideBossDown' ? 0xfff2a0 : 0xff3d6a, speed: 6, up: 8, life: 1.1 });
      this.shake = Math.max(this.shake, 0.5);
    } else if (ev.type === 'thiefStole' || ev.type === 'thiefCaught' || ev.type === 'thiefEscaped') {
      this.burst(ev.x, 1.2, ev.z, { count: ev.type === 'thiefCaught' ? 22 : 10, color: ev.type === 'thiefEscaped' ? 0x5a4a6a : 0xffc060, speed: 3, up: 4, life: 0.7 });
    } else if (ev.type === 'bandWind') { this.allyAnim('troop:' + ev.id).wind = [ev.move, ev.secs]; // (2.116.0)
    } else if (ev.type === 'foeWind') { const fv = this.views.get(ev.id); if (fv) { const A = (ENEMIES[fv.type] || {}).attacks; this.tideSwing(ev.id, A && A[0] ? attackKind(fv.type, A[0]) : 'slash', ev.secs); } // (2.116.0) drawn back before it lands
    } else if (ev.type === 'foeHit') {
      if (!ev.wound) this.tideSwing(ev.id, TIDE_KIND[(this.views.get(ev.id) || {}).type] || (ev.ranged ? 'fire' : 'slash'), 0.2);
      if (ev.ranged) streak(ev.x, ev.z, ev.tx, ev.tz, 0x9a6aff, 0.1, 0.2);
      this.burst(ev.tx, 1, ev.tz, { count: 3, color: 0x9a6aff, speed: 2, up: 2, life: 0.3 });
    } else if (ev.type === 'buildHit') {
      this.burst(ev.fx, 1.2, ev.fz, { count: 4, color: 0xd8b080, speed: 3, up: 3, life: 0.4 });
    } else if (ev.type === 'buildWrecked') {
      this.burst(ev.x, 2, ev.z, { count: 40, color: 0x5a4a3a, speed: 6, up: 7, life: 1.2 });
      this.burst(ev.x, 1.5, ev.z, { count: 20, color: 0xff7a3a, speed: 5, up: 5, life: 0.8 });
      this.shake = Math.max(this.shake, 0.5);
    } else if (ev.type === 'drumBeat') { // (2.117.0) a drum with nobody at it: it jumps, and the dust goes out from it
      const v = this.views.get(ev.id); if (v && v.rig && v.rig.beat) v.rig.beat(ev.hard ? 1.6 : 1);
      this.flash(this.ringGeo(), { x: ev.x, z: ev.z, color: 0xd8b890, from: 1.2, to: ev.hard ? 6 : 3.6, dur: ev.hard ? 0.7 : 0.5, opacity: ev.hard ? 0.34 : 0.18 });
    } else if (ev.type === 'fireOut') { this.burst(ev.x, 1.6, ev.z, { count: 16, color: 0x9ab0d0, speed: 2, up: 3, life: 1.1 });
    } else if (ev.type === 'fireLit') { this.burst(ev.x, 1.6, ev.z, { count: 26, color: 0xffa040, speed: 3, up: 6, life: 0.9 }); this.flash(this.ringGeo(), { x: ev.x, z: ev.z, color: 0xffb060, from: 0.6, to: 4.5, dur: 0.6, opacity: 0.6 });
    } else if (ev.type === 'fireBreath') { this.flash(this.ringGeo(), { x: ev.x, z: ev.z, color: 0xa8c8ff, from: 1, to: 24, dur: 1.3, opacity: 0.55 }); this.flash(this.ringGeo(), { x: ev.x, z: ev.z, color: 0xdde8ff, from: 1, to: 15, dur: 1.1, opacity: 0.4 });
    } else if (ev.type === 'bandHeal') { this.burst(ev.x, 1.2, ev.z, { count: 10, color: 0x9affb0, speed: 1.2, up: 4, life: 0.8 }); this.flash(this.ringGeo(), { x: ev.x, z: ev.z, color: 0xa8ffc0, from: 0.4, to: 1.5, dur: 0.5, opacity: 0.5 });
    } else if (ev.type === 'netFall') { castNet(this, ev); // (2.123.0) render/netfall.js
    } else if (ev.type === 'drumBreak') {
      this.burst(ev.x, 1.4, ev.z, { count: 30, color: 0x7a4a30, speed: 6, up: 7, life: 1.1 }); this.burst(ev.x, 1.2, ev.z, { count: 16, color: 0xd8c09a, speed: 4, up: 4, life: 0.9 });
      this.flash(this.ringGeo(), { x: ev.x, z: ev.z, color: 0xf0e0c0, from: 1, to: 11, dur: 0.8, opacity: 0.5 });
    } else if (ev.type === 'bandKneel' || ev.type === 'troopFall') { // (2.125.0) a knee on the ground: dust, and nothing red
      this.burst(ev.x, 0.3, ev.z, { count: 10, color: 0xb8aa90, speed: 2.2, up: 1.4, life: 0.5 });
    } else if (ev.type === 'miracle') {
      // (0.87) Judgement, Benediction, Hallowed Ground
      if (ev.id === 'judge') {
        for (let i = 0; i < 3; i++) streak(ev.x + (i - 1) * 0.4, ev.z - 0.01, ev.x, ev.z, 0xffffff, 0.3, 0.3);
        this.flash(this.discGeo(), { x: ev.x, z: ev.z, color: 0xffe08a, from: 0.4, to: ev.r, dur: 0.45, opacity: 0.8 });
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, color: 0xffc040, from: ev.r * 0.6, to: ev.r * 1.15, dur: 0.5, opacity: 0.9 });
        this.burst(ev.x, 1.5, ev.z, { count: 40, color: 0xfff2c8, speed: 8, up: 8, life: 0.7 });
        this.shake = Math.max(this.shake, 0.35);
      } else if (ev.id === 'bless') {
        this.flash(this.discGeo(), { x: ev.x, z: ev.z, color: 0x7fe0a0, from: 0.5, to: ev.r, dur: 0.6, opacity: 0.45 });
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, color: 0xb8ffd0, from: ev.r * 0.4, to: ev.r, dur: 0.7, opacity: 0.8 });
        this.burst(ev.x, 1, ev.z, { count: 40, color: 0xb8ffd0, speed: 4, up: 6, life: 1 });
      } else {
        this.flash(this.ringGeo(), { x: ev.x, z: ev.z, color: 0xfff2c8, from: 0.5, to: ev.r, dur: 0.5, opacity: 0.9 });
        this.burst(ev.x, 0.3, ev.z, { count: 30, color: 0xfff2c8, speed: 5, up: 3, life: 0.7 });
      }
    }
  }

  /** (0.87) While they last: Hallowed Ground on the ground, and a mark of light over the Judged. */
  syncMiracles(world, dt) {
    const zones = (world.tide && world.tide.state === 'on' && world.tide.zones) || [];
    this.zoneViews = this.zoneViews || [];
    while (this.zoneViews.length < zones.length) {
      const g = new THREE.Group();
      const disc = new THREE.Mesh(this.discGeo(), new THREE.MeshBasicMaterial({ color: 0xfff2c8, transparent: true, opacity: 0.16, depthWrite: false }));
      const ring = new THREE.Mesh(this.ringGeo(), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }));
      const inner = new THREE.Mesh(this.ringGeo(), new THREE.MeshBasicMaterial({ color: 0xfff6d8, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide }));
      disc.position.y = 0.04;
      ring.position.y = inner.position.y = 0.06;
      g.add(disc, ring, inner);
      this.scene.add(g);
      this.zoneViews.push({ g, disc, ring, inner });
    }
    this.zoneViews.forEach((v, i) => {
      const zo = zones[i];
      v.g.visible = !!zo;
      if (!zo) return;
      const fade = Math.min(1, zo.t / 1.2);
      v.g.position.set(zo.x, 0, zo.z);
      v.disc.scale.setScalar(zo.r);
      v.ring.scale.setScalar(zo.r);
      v.inner.scale.setScalar(zo.r * (0.55 + 0.1 * Math.sin(this.time * 2)));
      v.ring.rotation.y += dt * 0.6;
      v.disc.material.opacity = 0.16 * fade;
      v.ring.material.opacity = 0.8 * fade;
      v.inner.material.opacity = 0.4 * fade;
      if (Math.random() < dt * 8) this.burst(zo.x + (Math.random() - 0.5) * zo.r * 1.6, 0.1, zo.z + (Math.random() - 0.5) * zo.r * 1.6, { count: 1, color: 0xfff2c8, speed: 0.3, up: 2.5, life: 1, gravity: -1 });
    });
    for (const e of world.enemies) {
      const v = this.views.get(e.id);
      if (!v) continue;
      const on = e.judgedT > 0 && !e.dead;
      if (on && !v.judge) {
        v.judge = new THREE.Mesh(this.ringGeo(), new THREE.MeshBasicMaterial({ color: 0xffd040, transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide }));
        v.judge.position.y = 0.07;
        v.model.group.add(v.judge);
      }
      if (v.judge) {
        v.judge.visible = on;
        if (on) {
          v.judge.scale.setScalar((e.def.radius || 0.8) * 1.5 + Math.sin(this.time * 6) * 0.08);
          v.judge.rotation.y -= dt * 2;
        }
      }
    }
  }

  /** (0.81) Per frame in the Wishkeep: wards shining, wrecks smoking, and the people walking about. */
  updateKeep(world, dt) {
    const builds = world.keepBuilds || [];
    const kp = world.player && world.player.keep;
    this.syncSeraph(world, dt); // (0.92)
    if (kp) {
      // (0.82.1) the works show their level; the halls their tier
      for (const v of this.worksViews || []) {
        const lvl = (kp.works && kp.works[v.id]) || 0;
        v.lit.forEach((m, i) => (m.visible = lvl > 0 && i < 1 + lvl));
      }
      for (const v of this.tierViews || []) {
        const t = (kp.btier && kp.btier[v.id]) || 0;
        if (t === v.tier) continue;
        v.tier = t;
        const c = t ? buildTierInfo(t).color : '#ff3d4f'; // (1.9.33) past Immortal too
        v.cap.material.color.set(c);
        v.ring.material.color.set(c);
        v.ring.material.opacity = t ? Math.min(0.95, 0.35 + 0.08 * t) : 0;
      }
    }
    this.wardViews = this.wardViews || new Map();
    for (const b of builds) {
      let v = this.wardViews.get(b.id);
      if (b.wardT > 0 && !v) {
        v = new THREE.Mesh(new THREE.SphereGeometry(b.r + 1.2, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x8ac8ff, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
        v.position.set(b.x, 0, b.z);
        this.scene.add(v);
        this.wardViews.set(b.id, v);
      } else if (!(b.wardT > 0) && v) {
        this.scene.remove(v);
        v.geometry.dispose();
        v.material.dispose();
        this.wardViews.delete(b.id);
      }
      if (b.hp <= 0) {
        b.smokeT = (b.smokeT || 0) - dt;
        if (b.smokeT <= 0) {
          b.smokeT = 0.35;
          this.burst(b.x + (Math.random() - 0.5) * b.r, 2.5, b.z + (Math.random() - 0.5) * b.r, { count: 3, color: 0x4a4440, speed: 0.6, up: 2.5, life: 1.6, gravity: -1 });
        }
      }
    }
    // (0.85) in the night the keep's people shelter indoors (and keep out of the god's view, over the shoulder)
    const night = !!(world.tide && world.tide.state === 'on');
    for (const n of this.mapNpcs || []) n.visible = !night;
    for (const w of this.walkers || []) {
      w.g.visible = !night;
      if (night) continue;
      // (0.91) the keep's people at their day's work, walking paths round the buildings (only drawn, never
      // part of the game): see village.js
      if (!this.villageCtx) this.villageCtx = { benches: world.map && world.map.id === 'wishkeep' ? this.buildBenches(world) : [], walkers: this.walkers }; // (1.8) Sunmere's crowd stands
      w.speed = w.speed || 1;
      const s = stepVillager(w, world, this.villageCtx, dt);
      // (0.99.3) they make way for you (and for other heroes): nobody walks through them
      const sat = w.task && w.task.then && w.task.then.sit && w.task.then.started;
      if (!sat) {
        const gp = w.g.position;
        const ws = (this.hero && this.hero.group ? [this.hero.group.position] : []).concat([...(this.allyViews ? this.allyViews.values() : [])].map((v) => v.model && v.model.group && v.model.group.position).filter(Boolean));
        for (const h of ws) {
          const dx = gp.x - h.x, dz = gp.z - h.z, d = Math.hypot(dx, dz), room = 0.95;
          if (d < room) {
            const k = d > 1e-3 ? (room - d) / d : 0;
            const nx = gp.x + (d > 1e-3 ? dx * k : room), nz = gp.z + (d > 1e-3 ? dz * k : 0);
            if (!world.navFree || world.navFree(nx, nz)) [gp.x, gp.z] = [nx, nz];
          }
        }
      }
      if (w.rig) w.rig.update(dt, s);
      else w.m.anim(dt, { moving: s.moving, swing: 1 });
    }
  }

  reset() {
    // (1.56) Ko Ko: "lay circle is still visable when changing map". Marks on the ground that last (a Second Circle, a
    // brand, a zone's ring) belong to the map they were drawn on: they end with it (their next step removes them).
    for (const f of this.flashes) f.t = f.dur;
    for (const v of this.views.values()) this.disposeGroup(v.model.group);
    this.views.clear();
    for (const c of this.corpses) this.disposeGroup(c.model.group);
    this.corpses = [];
    for (const m of this.projViews.values()) this.scene.remove(m);
    this.projViews.clear();
    if (this.shadowViews) {
      for (const v of this.shadowViews.values()) this.disposeGroup(v.model.group);
      this.shadowViews.clear();
    }
    if (this.wallViews) {
      for (const v of this.wallViews.values()) this.disposeGroup(v.group);
      this.wallViews.clear();
    }
    for (const v of this.lootViews.values()) this.disposeGroup(v.group);
    this.lootViews.clear();
    if (this.chestViews) {
      for (const v of this.chestViews.values()) this.disposeGroup(v.group);
      this.chestViews.clear();
    }
    for (const v of this.teleViews.values()) this.scene.remove(v.group);
    this.teleViews.clear();
    this.camTarget.set(0, 0, 0);
    this.hoverId = null;
  }
}


/** (1.9.21) The texture slots disposeGroup frees. */
const DISPOSE_TEX = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap', 'alphaMap', 'specularMap', 'bumpMap', 'lightMap', 'displacementMap'];

/** (1.9.1) A Breach: a ragged slit, black at the heart, with burning orange edges. Made once. */
function makeTearTexture() {
  const cv = document.createElement('canvas');
  cv.width = 128;
  cv.height = 256;
  const g = cv.getContext('2d');
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const left = [], right = [];
  for (let i = 0; i <= 16; i++) {
    const y = 12 + (i / 16) * 232;
    const w = Math.sin((i / 16) * Math.PI) * 30 + 2;
    const j = (rnd() - 0.5) * 16;
    left.push([64 - w + j, y]);
    right.push([64 + w + j * 0.6 + (rnd() - 0.5) * 8, y]);
  }
  const path = () => {
    g.beginPath();
    g.moveTo(left[0][0], left[0][1]);
    for (const [x, y] of left) g.lineTo(x, y);
    for (let i = right.length - 1; i >= 0; i--) g.lineTo(right[i][0], right[i][1]);
    g.closePath();
  };
  g.shadowColor = '#ff6a1a';
  g.shadowBlur = 18;
  path();
  g.lineWidth = 7;
  g.strokeStyle = '#ff8a2a';
  g.stroke();
  g.shadowBlur = 0;
  const grad = g.createLinearGradient(30, 0, 98, 0);
  grad.addColorStop(0, '#2a0a10');
  grad.addColorStop(0.5, '#050208');
  grad.addColorStop(1, '#2a0a10');
  path();
  g.fillStyle = grad;
  g.fill();
  path();
  g.lineWidth = 2.5;
  g.strokeStyle = '#ffe0a0';
  g.stroke();
  // a few far lights inside: the ranks waiting
  for (let i = 0; i < 9; i++) {
    g.fillStyle = `rgba(255, ${120 + Math.floor(rnd() * 80)}, 40, ${0.5 + rnd() * 0.4})`;
    g.fillRect(56 + (rnd() - 0.5) * 24, 60 + rnd() * 140, 2, 2);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
