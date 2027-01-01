// Rigged enemies, bosses and Haven's people (0.44), made with Tripo (tools/models/roster.json:
// the b_*, e_* and n_* entries). Each loads when first seen; until then, or if it cannot load,
// the hand-built body from models.js stays. Nothing about the game depends on these.
//
// A creature's clips are found by what they are (Tripo names them after its presets): idle,
// walk, slash, chop, cast, fire, hurt, fall, and a few gestures. Every attack in an enemy's kit
// plays one of them, timed so the blow lands when the game resolves it: the wind-up runs the clip
// up to its strike, and the follow-through plays out after.
import { DANCES } from '../sim/bossdances.js';
import { BITE, BOSS_CLIPS, clipTime, lendBoss } from './bossclips.js'; // (2.39.0)
import { FAR_CREATURES } from './farlook.js'; // (level 200)
import { DEEP } from '../sim/endgame.js';
import { SPECS } from '../sim/talents.js';
import * as THREE from 'three';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { RIGGED, loadRigged, loadWeapon } from './rigged.js';
import { makeRecoil } from './recoil.js';
import { makeTumble } from './tumble.js';
import { addRim } from './environment.js';
import { reHue } from './rehue.js'; // (2.17.0) a recycled body's cloth in another colour

/**
 * Which model each enemy type uses (types that share a body share a model). height: metres
 * in game (the hand-built body's height times its scale). strike: how far into each kind of
 * clip the blow falls (0..1). kinds: attack name -> clip kind, past the default by shape.
 */
export const CREATURES = {
  // bosses
  boss: { model: 'b_warden', height: 3.5, weapon: { cls: 'warrior', size: 2.3 } }, // Tripo left out his greatsword: he carries the warrior's blade, made huge
  boss2: { model: 'b_mycelord', height: 3.8 },
  boss3: { model: 'b_unmade', height: 4.3, kinds: { weep: 'sob', people: 'angry', cradle: 'cast', lullaby: 'cast' } },
  herald: { model: 'b_herald', height: 3.7, kinds: { present: 'bow', proclaim: 'cast', decree: 'cast' } },
  asker: { model: 'b_asker', height: 4.1, glow: [0.35, 0.27, 0.1], kinds: { granted: 'greet' } },
  // the Primordials (0.54)
  cinder: { model: 'b_cinder', height: 4.6 },
  undertow: { model: 'b_undertow', height: 4.4 },
  rootmother: { model: 'b_rootmother', height: 5.0 },
  choir: { model: 'b_choir', height: 4.2, glow: [0.18, 0.26, 0.36] },
  stillness: { model: 'b_stillness', height: 4.8 },
  // enemies
  grunt: { model: 'e_husk', height: 1.85 },
  spitter: { model: 'e_spitter', height: 1.9 },
  brute: { model: 'e_crusher', height: 2.7 },
  stalker: { model: 'e_stalker', height: 1.3, beast: true },
  wolf: { model: 'e_wolf', height: 1.3, beast: true },
  scarab: { model: 'e_scarab', height: 1.5, beast: true },
  imp: { model: 'e_imp', height: 1.25, walkMax: 8 }, // (1.13.8) small and quick, with no run of its own: its walk is played fast enough to keep its feet planted (a scurry), not slid
  knight: { model: 'e_knight', height: 2.3 },
  oathshade: { model: 'e_oathshade', height: 2.3 }, // the Warden's men, called back as shades (0.53: their own)
  heraldguard: { model: 'e_heraldguard', height: 2.4 }, // the Herald's honour guard (0.53: their own)
  wishthief: { model: 'e_wishthief', height: 1.3 }, // (0.53)
  wishling: { model: 'p_wishling', height: 1.0, float: 0.9 }, // (0.53) a floating light: a prop, bobbing
  wishstar: { model: 'p_wishstar', height: 1.9, float: 1.0, spin: 0.6 }, // (0.53) the Unmade's wish-stars
  stormfetch: { model: 'e_wraith', height: 2.3, float: 0.75, tint: 0x8fa0d8 }, // (2.119.0)
  wardrum: { model: 'p_wardrum', height: 2.9, yaw: Math.PI }, // (2.117.0) a drum of the Keep's (tools/models/props.py wardrum), struck by nobody
  trove_ice: { model: 't_icespire', height: 3.2, tint: 0xd8f2ff }, // (1.74) a glacier blade's ice (sim/troves.js)
  edric: { model: 'e_edric', height: 2.4 }, // (0.53) Edric of the Blue Trim (a knight, by name)
  courtguard: { model: 'e_courtguard', height: 2.4 },
  shaman: { model: 'e_shaman', height: 2.2 },
  golem: { model: 'e_golem', height: 3.3 },
  fencebreaker: { model: 'e_crusher', height: 3.9, kinds: { slam: 'chop', stomp: 'chop' } }, // (2.50.0) the opening's last fight
  spar: { model: 'e_golem', height: 2.5, tint: 0xd8a870, kinds: { tap: 'chop', stomp: 'chop' } }, // (1.73) Bram's practice golem (the opening), in bronze
  sporecap: { model: 'e_sporecap', height: 2.0 },
  wraith: { model: 'e_wraith', height: 2.5 },
  glassbound: { model: 'e_glassbound', height: 2.1 },
  // the Deep's own (0.54)
  ashwalker: { model: 'e_ashwalker', height: 2.0 },
  unnamed: { model: 'e_unnamed', height: 2.1 },
  rootbound: { model: 'e_rootbound', height: 2.3 },
  echo: { model: 'e_echo', height: 1.9 },
  hush: { model: 'e_hush', height: 2.2 },
  // the Tide's stranger children (0.84)
  thief: { model: 't_thief', height: 1.35 },
  cinderling: { model: 't_cinderling', height: 0.95, glow: [0.35, 0.14, 0.02] },
  veilbearer: { model: 't_veilbearer', height: 2.6 },
  gatebreaker: { model: 't_gatebreaker', height: 3.7, kinds: { attack: 'chop' } },
  mourner: { model: 't_mourner', height: 2.3 },
  tidecaller: { model: 't_tidecaller', height: 4.4, glow: [0.1, 0.1, 0.3] },
  // (0.92) the deep Nights' own, in bodies the game already has (tinted)
  oathbreaker: { model: 'e_oathshade', height: 2.7, tint: 0xa03050 },
  gloamwing: { model: 'e_wraith', height: 2.0, tint: 0x3a5aff, float: 0.6 },
  rotmother: { model: 'e_sporecap', height: 3.0, tint: 0x7aa030 },
  rotling: { model: 'e_sporecap', height: 1.3, tint: 0x7aa030 },
  // the Granted (0.64)
  answered: { model: 'e_answered', height: 2.4 },
  cantor: { model: 'e_cantor', height: 2.2 },
  thurifer: { model: 'e_thurifer', height: 2.3, kinds: { censer: 'cast' } }, // no slash of its own: the censer swings in its cast
  colossus: { model: 'e_colossus', height: 3.4 },
  veiled: { model: 'e_veiled', height: 2.0 },
  wishmote: { model: 'p_wishmote', height: 1.0, float: 0.9 },
  ianitor: { model: 'b_ianitor', height: 4.6 },
  arbiter: { model: 'b_arbiter', height: 4.4 },
  desiderium: { model: 'b_desiderium', height: 4.5, glow: [0.3, 0.24, 0.12] },
  fiat: { model: 'b_fiat', height: 4.9, glow: [0.4, 0.36, 0.24] },
  // Chapter 2 (1.7): Lacuna's beasts and the Unbound, in bodies made for Lacuna and the game's own (tinted)
  ashwolf: { model: 'e_wolf', height: 1.4, beast: true, tint: 0x5a4a44 },
  thornhog: { model: 'e_thornhog', height: 1.45, beast: true },
  cairn: { model: 'e_golem', height: 2.9, tint: 0x7f9070 },
  thrall: { model: 'e_husk', height: 1.9, tint: 0x6a5e58 },
  acolyte: { model: 'e_shaman', height: 2.2, tint: 0x4a3a62 },
  breachcaptain: { model: 'e_crusher', height: 3.3, tint: 0x5a4a40 }, // (1.9.1)
  breachlord: { model: 'bk_breachlord', height: 3.6, kinds: { combo1: 'cast', combo2: 'cast', combo3: 'cast', slam: 'cast', grasp: 'cast', lunge: 'cast', leap: 'cast', lattice: 'cast', cohort: 'cast' } }, // (1.9.11)
  vesper: { model: 'l_vesper', height: 2.15, kinds: { combo1: 'cast', combo2: 'cast', combo3: 'cast', slam: 'cast', grasp: 'cast', lunge: 'cast', leap: 'cast', tear: 'cast', pack: 'cast' } },
  // (2.77.5) bodies of their own, made out of the ones we have (tools/models/kitbash.mjs). Ko Ko: "make sure all bosses have a different models and especially unique silhouettes"
  cairnlord: { model: 'bk_cairnlord', height: 5.2 },
  circlekeeper: { model: 'bk_circlekeeper', height: 5.2 },
  // (1.8) Beyond's bosses
  ashmother: { model: 'bk_ashmother', height: 4.4, beast: true },
  ondra: { model: 'bk_ondra', height: 3.9, kinds: { combo1: 'cast', combo2: 'cast', combo3: 'cast', slam: 'cast', grasp: 'cast', lunge: 'cast', leap: 'cast', lattice: 'cast', cohort: 'cast' } },
  lookback: { model: 'bk_lookback', height: 7.4 },
  // (1.10) Act II: the Pale Keep's court in white thread, the Unbound's Spindle Knights, the Drowned Archive's ink
  unwoven: { model: 'e_glassbound', height: 2.2, tint: 0xe8e0f4, glow: [0.2, 0.14, 0.32] },
  courtier: { model: 'p_wishling', height: 1.1, float: 0.9, tint: 0xe0d0ff, glow: [0.24, 0.18, 0.4] },
  spindle: { model: 'e_courtguard', height: 2.5, tint: 0x3a3048, glow: [0.16, 0.06, 0.3] },
  inkwraith: { model: 'e_wraith', height: 2.6, tint: 0x1a3a40, glow: [0.02, 0.24, 0.22] },
  clerk: { model: 'e_husk', height: 2.0, tint: 0x3a5a60, glow: [0.02, 0.1, 0.1] },
  // the Seneschal: Votum's steward in white thread (the Herald was Maren's chamberlain: the same court)
  seneschal: { model: 'bk_seneschal', height: 4.9, kinds: { whoasks: 'cast', unravel: 'cast', doors: 'cast', court: 'bow' } },
  // Maelis, the Regent of Ash: her own model (Tripo run 46752137537, Vesper's clips copied onto her rig)
  regent: { model: 'l_maelis', height: 2.25, glow: [0.12, 0.05, 0.01], kinds: { combo1: 'cast', combo2: 'cast', combo3: 'cast', slam: 'cast', due: 'cast', leash: 'cast', unspun: 'cast', fivefold: 'cast', ashfall: 'cast', knights: 'cast', lunge: 'cast', leap: 'cast' } },
  // (1.11) Act III: the Seam. Votum's court held still, its sentinels, the Clockless, and Maelis with the stolen thread
  stilled: { model: 'e_husk', height: 1.95, tint: 0xd8cfc0, glow: [0.22, 0.16, 0.06] },
  hourglass: { model: 'e_hourglass', height: 2.7, dark: 0.8, kinds: { sand: 'cast' } }, // its own model (Tripo run 46856455673)
  clockless: { model: 'b_clockless', height: 4.4, dark: 0.75, kinds: { around: 'cast', line: 'cast', scatter: 'cast', stillring: 'cast', held: 'cast', sweep: 'slash' } }, // its own model (Tripo run 46856455673)
  // (Act IV, act-iv branch) stand-ins until their own models
  remembered: { model: 'e_husk', height: 1.95, tint: 0xe8e0f0, glow: [0.2, 0.14, 0.32] },
  uncalled: { model: 'e_veiled', height: 2.2, tint: 0x1a1420, glow: [0.3, 0.22, 0.04] },
  weight: { model: 'b_weight', height: 5.0, dark: 0.85, kinds: { hold: 'cast', press: 'cast', unmake: 'cast', again: 'cast', through: 'cast' } }, // its own model (Tripo run 46889929869)
  orison: { model: 'b_orison', height: 4.0, dark: 0.62, kinds: { again: 'cast', amen: 'cast', kneel: 'cast', remember: 'cast' } }, // its own model (Tripo run 46889929869)
  // (level 200) the Boss Hall's six: their own models (Tripo run 49125705730, rig only; the Weight's clips copied onto each)
  bh_lantern: { model: 'b_lantern', height: 4.6, dark: 0.8, glow: [0.04, 0.22, 0.2], kinds: { combo1: 'slash', combo2: 'slash', combo3: 'chop', slam: 'chop', fan: 'cast', lunge: 'slash', leap: 'chop', beacon: 'cast', undertow: 'cast', squall: 'cast' } },
  bh_grindstone: { model: 'b_grindstone', height: 5.2, dark: 0.85, kinds: { combo1: 'slash', combo2: 'slash', combo3: 'chop', slam: 'chop', fan: 'cast', lunge: 'slash', leap: 'chop', quarryfall: 'cast', millturn: 'cast', faultline: 'cast' } },
  bh_hollowmaw: { model: 'b_hollowmaw', height: 4.8, dark: 0.8, glow: [0.06, 0.12, 0.02], kinds: { combo1: 'slash', combo2: 'slash', combo3: 'chop', slam: 'chop', fan: 'cast', lunge: 'slash', leap: 'chop', swallow: 'cast', bogspit: 'cast', sinkhole: 'cast' } },
  bh_sablewing: { model: 'b_sablewing', height: 4.6, dark: 0.8, kinds: { combo1: 'slash', combo2: 'slash', combo3: 'chop', slam: 'chop', fan: 'cast', lunge: 'slash', leap: 'chop', eyespots: 'cast', dustfall: 'cast', wingbeat: 'cast' } },
  bh_hollowcrown: { model: 'b_hollowcrown', height: 5.4, dark: 0.75, glow: [0.24, 0.16, 0.02], kinds: { combo1: 'slash', combo2: 'slash', combo3: 'chop', slam: 'chop', fan: 'cast', lunge: 'slash', leap: 'chop', edict: 'cast', tithe: 'cast', coronation: 'cast', yoke: 'cast' } },
  // Vaelmor's own model did not pass the rigging check (the run above): the Clockless's, darkened, until it has one
  bh_vaelmor: { model: 'b_clockless', height: 4.8, dark: 0.55, tint: 0x8a90a8, glow: [0.1, 0.12, 0.2], kinds: { combo1: 'slash', combo2: 'slash', combo3: 'chop', slam: 'chop', fan: 'cast', lunge: 'slash', leap: 'chop', longwatch: 'cast', oath: 'cast', reveille: 'cast' } },
  threadbearer: { model: 'l_maelis', height: 2.25, glow: [0.22, 0.14, 0.02], kinds: { combo1: 'cast', combo2: 'cast', combo3: 'cast', slam: 'cast', fan: 'cast', stolen: 'cast', due: 'cast', leash: 'cast', fivefold: 'cast', ashfall: 'cast', lunge: 'cast', leap: 'cast' } },
};
/** Haven's people. */
export const PEOPLE = {
  // (0.88) the Wishkeep's villagers (each one drawn a little differently: height, and a tint to their clothes)
  v_farmer_m: { model: 'v_farmer_m', height: 1.82 },
  v_farmer_f: { model: 'v_farmer_f', height: 1.7 },
  v_elder_m: { model: 'v_elder_m', height: 1.72 },
  v_elder_f: { model: 'v_elder_f', height: 1.62 },
  v_miner_m: { model: 'v_miner_m', height: 1.8 },
  v_child: { model: 'v_child', height: 1.25, quick: true }, // (2.101.0) a blue smock now (tools/models/childcloth.py), so that `hue` can give each child their own
  // (0.91) the keep's settlers, in the villagers' bodies, each tinted for their trade
  ysolde: { model: 'p_ysolde', height: 1.62 },
  maren: { model: 'p_mira', height: 1.72 },
  bastian: { model: 'r_gate_guard', height: 1.88, hue: 0.1, sat: 0.45 },
  liesl: { model: 'p_liesl', height: 1.7 },
  corwin: { model: 'v_child', height: 1.45 },
  hesper: { model: 'r_marigold_juni', height: 1.68, idle: 'standing_relax' },
  wren: { model: 'n_wren', height: 1.7 },
  bram: { model: 'n_bram', height: 1.95 },
  odile: { model: 'n_odile', height: 1.75 },
  pip: { model: 'n_pip', height: 1.25 },
  neve: { model: 'n_neve', height: 2.2, yaw: 2.9, idle: 'neve_idle', clips: { greet: 'neve_greet', look: 'neve_lean', relax: 'neve_shh', agree: 'neve_cheeks' } }, // (2.50.0) hands behind her back; her own ways of standing (tools/mascot/neve/pose.py). (2.42.0) the snow rabbit, on a townswoman's own body (tools/mascot/neve): the height is to the tips of her ears
  tomashusk: { model: 'e_husk', height: 1.85, tint: 0x8a3a30 }, // (0.47) Pip's father on the road, the scarf gone to colour
  lark: { model: 'n_lark', height: 1.62 }, // Odile's apprentice (0.53: her own)
  tomas: { model: 'n_tomas', height: 1.85, yaw: 1.4 }, // (0.53) Pip's father, home
  merchant: { model: 'n_merchant', height: 1.8 }, // (0.53) the travelling merchant
  // Chapter 2 (1.7): Lacuna's people, in the models made for the over-the-shoulder Lacuna (Tripo, 0.99.19+)
  rowan: { model: 'l_rowan', height: 1.88, weapon: { cls: 'warrior', size: 1.1 } },
  ilse: { model: 'l_ilse', height: 1.7 },
  juni: { model: 'l_juni', height: 1.66 },
  sorrel: { model: 'l_sorrel', height: 1.92 },
  corve: { model: 'l_odile', height: 1.68 },
  linnet: { model: 'l_wren', height: 1.68 },
  dace: { model: 'l_dace', height: 1.84 },
  thessaly: { model: 'l_thessaly', height: 1.74 },
  benno: { model: 'v_elder_m', height: 1.74, vary: 0x3a4a6a, varyK: 0.35 },
  hesta: { model: 'r_marigold_ilse', height: 1.7, idle: 'standing_relax' },
  tam: { model: 'v_child', height: 1.3, hue: 0.42, sat: 1 },
  elsie: { model: 'v_child', height: 1.18, hue: -0.24, sat: 0.8 },
  // (1.30) the masters of Job Advancement, by Haven's well (Tripo, run 47584096410; idles from Bram's and Lark's rigs);
  // (1.31) one for each class
  m_warrior: { model: 'n_master_warrior', height: 1.78 },
  m_archer: { model: 'n_master_archer', height: 1.84 },
  m_rogue: { model: 'n_master_rogue', height: 1.74 },
  m_mage: { model: 'n_master_mage', height: 1.92 },
  // (1.106) the towns' people (Tripo, runs 49094860674, 49094862988, 49096168748 and 49096170807; idles from Lark's and Bram's rigs)
  cw_hesta: { model: 'n_cw_hesta', height: 1.7 },
  cw_marta: { model: 'n_cw_marta', height: 1.74 },
  hs_ingrid: { model: 'n_hs_ingrid', height: 1.76 },
  hs_sunna: { model: 'n_hs_sunna', height: 1.68 },
  la_ansel: { model: 'n_la_ansel', height: 1.74 },
  la_ilse: { model: 'n_la_ilse', height: 1.72 },
  sg_sefa: { model: 'n_sg_sefa', height: 1.72 },
  wb_brisa: { model: 'n_wb_brisa', height: 1.76 },
  lr_osk: { model: 'n_lr_osk', height: 1.8 },
  lr_pell: { model: 'n_lr_pell', height: 1.66 },
  sg_tavi: { model: 'n_sg_tavi', height: 1.76 },
  wb_marlo: { model: 'n_wb_marlo', height: 1.82 },
  lr_hush: { model: 'n_lr_hush', height: 1.8 },
  hs_tove: { model: 'n_hs_tove', height: 1.68 },
  la_wend: { model: 'n_la_wend', height: 1.76 },
  lr_mirren: { model: 'n_lr_mirren', height: 1.66 },
  sg_dalia: { model: 'n_sg_dalia', height: 1.78 },
  cw_bran: { model: 'n_cw_bran', height: 1.88 },
  cw_odo: { model: 'n_cw_odo', height: 1.74 },
  hs_arne: { model: 'n_hs_arne', height: 1.76 },
  la_corin: { model: 'n_la_corin', height: 1.74 },
  sg_nilo: { model: 'n_sg_nilo', height: 1.76 },
  wb_corrin: { model: 'n_wb_corrin', height: 1.84 },
  wb_tam: { model: 'n_wb_tam', height: 1.78 },
  // (23 Dec) Ko Ko: "can you also make sure there are no more npc models in the game. you can ask opus 5.6 to generate
  // these models and with our own rating, check if they do look good or not." Each of the eleven p_* people
  // (here and above) was built for the one they are (tools/models/kit/folk.py), and five more wear retired bodies back
  // from the archive (r_marigold_*, r_seer, r_gate_guard); all rated in docs/design/model-rating.md. Until then six
  // people were the same farmer's wife, four the same old woman and three the same old man. idle: the clip they stand in.
  // (2.17.0) Ko Ko, 22 December 2026: "many models are missing. esp for the extra towns. i wonder if you can make these
  // models without tripo or recycle unused models". The fifty-one people who had none (three in Haven, sixteen out on
  // the roads, the four of each Far Lands town) stood as hand-built figures. Each now wears a body the game already
  // has: the towns' people and the villagers, and thirteen retired ones back from assets/models/archive (r_*: the first
  // adult heroes as travellers, three old masters, the keep's two scholars, three early subclass bodies, the hooded
  // agent). vary washes the body toward the colour its look names; hue turns its cloth (render/rehue.js), so a body
  // met twice is not the same person twice. Chosen and checked on a sheet of all fifty-one (tools: /tmp/work/npc).
  // (2.51.0) the opening's teachers (sim/story.js tr_*)
  tr_berserker: { model: 'r_elder_berserker', height: 1.9, vary: 0x6a5a3a, varyK: 0.35 },
  tr_bulwark: { model: 'r_traveller_warrior', height: 1.94, vary: 0xc8ccd8, varyK: 0.2, hue: 0.16 },
  tr_samurai: { model: 'r_wayfarer_samurai', height: 1.82, vary: 0x5a6a8a, varyK: 0.35, hue: -0.4 },
  tr_sharpshooter: { model: 'r_traveller_archer', height: 1.74, vary: 0x8a8a9a, varyK: 0.35, hue: 0.5 },
  tr_windrunner: { model: 'n_wb_brisa', height: 1.78, vary: 0x5a9a8a, varyK: 0.35 },
  tr_grovekeeper: { model: 'r_wayfarer_grovekeeper', height: 1.72, vary: 0x5a7a4a, varyK: 0.3 },
  tr_assassin: { model: 'r_elder_assassin', height: 1.86, vary: 0x4a4a5a, varyK: 0.35 },
  tr_shadowdancer: { model: 'r_traveller_rogue', height: 1.8, vary: 0x7a3a6a, varyK: 0.35, hue: 0.55 },
  tr_corsair: { model: 'r_wayfarer_corsair', height: 1.86, vary: 0x8a6a4a, varyK: 0.3 },
  tr_pyromancer: { model: 'r_elder_pyromancer', height: 1.52 },
  tr_frostbinder: { model: 'r_traveller_mage', height: 1.76, hue: -0.08 },
  // the Mender's (sim/menderstory.js), in borrowed clothes until they have their own
  m_mender: { model: 'r_seer', height: 1.7, vary: 0xd8d0b8, varyK: 0.45, hue: 0.3 },
  tr_whalesinger: { model: 'r_traveller_mage', height: 1.72, vary: 0x3a7a9a, varyK: 0.4 },
  tr_soulstitcher: { model: 'r_elder_pyromancer', height: 1.66, vary: 0x8a3a4a, varyK: 0.4 },
  tr_dawnwing: { model: 'r_traveller_warrior', height: 1.9, vary: 0xd8b060, varyK: 0.35, hue: 0.08 },
  tr_leymage: { model: 'r_seer', height: 1.74, vary: 0x5a5a8a, varyK: 0.2 },
  // (2.77.2) the Locketts (sim/keepers.js): brothers and sisters, meant to look alike
  ...Object.fromEntries(['town', 'hearthstead', 'lanternrest', 'lastlight', 'sapwell', 'lampshaft', 'tarnish', 'ribcamp'].map((t) => ['sk_' + t, { model: 'n_la_corin', height: 1.78, hue: 0.47 }])),
  ...Object.fromEntries(['charwick', 'saltgate', 'windbreak', 'brinemark', 'bellhollow', 'stiltwater', 'mistcup', 'sunmere'].map((t) => ['sk_' + t, { model: 'v_farmer_f', height: 1.68, hue: 0.22 }])),
  merrow: { model: 'r_elder_pyromancer', height: 1.5, vary: 0x7a3a4a, varyK: 0.2 },
  aldo: { model: 'r_scholar_m', height: 1.8, vary: 0x2a3a5a, varyK: 0.3, hue: -0.108, sat: 0.8 },
  crake: { model: 'r_traveller_rogue', height: 1.78, vary: 0x5a4a34, varyK: 0.4, hue: 0.08, sat: 0.7 }, // (2.56.0)
  registrar: { model: 'r_scholar_f', height: 1.64, vary: 0x2f4a6a, varyK: 0.3, hue: -0.118, sat: 0.8 },
  gw_hobb: { model: 'p_hobb', height: 1.78 },
  th_wenna: { model: 'p_wenna', height: 1.72 },
  fn_mabry: { model: 'n_wb_marlo', height: 1.88, vary: 0x5a6a4a, varyK: 0.3, hue: -0.347, sat: 0.8 },
  rd_corwin: { model: 'n_wb_tam', height: 1.64, vary: 0x3a3430, varyK: 0.3 },
  ch_hale: { model: 'n_sg_sefa', height: 1.68, vary: 0xd8d0c0, varyK: 0.25, hue: 0.375, sat: 0.8 },
  og_fennick: { model: 'r_traveller_warrior', height: 1.94, vary: 0x3a5030, varyK: 0.3, hue: -0.205, sat: 0.8 },
  fr_tamsin: { model: 'r_traveller_archer', height: 1.72, vary: 0x7a3a2a, varyK: 0.3, hue: -0.147, sat: 0.8 },
  tn_ide: { model: 'p_ide', height: 1.62 },
  dn_rasha: { model: 'r_traveller_rogue', height: 1.8, vary: 0xd8b070, varyK: 0.3 },
  gf_vell: { model: 'n_cw_marta', height: 1.66, vary: 0x5a3a5a, varyK: 0.3 },
  ln_dorrit: { model: 'n_wb_corrin', height: 1.76, vary: 0x2a2a3a, varyK: 0.3 },
  sp_wynn: { model: 'n_hs_arne', height: 1.82, vary: 0x4a5a7a, varyK: 0.3 },
  tt_brask: { model: 'r_elder_berserker', height: 1.92, vary: 0x3a3a4a, varyK: 0.3 },
  mw_ilka: { model: 'p_ilka', height: 1.84 },
  gl_senna: { model: 'n_la_ilse', height: 1.66, vary: 0x4a5a5a, varyK: 0.3 },
  ds_callum: { model: 'n_sg_tavi', height: 1.8, vary: 0x2a4a5a, varyK: 0.3 },
  bm_harl: { model: 'r_wayfarer_corsair', height: 1.86, vary: 0x2a3a4a, varyK: 0.3, hue: 0.431, sat: 0.8 },
  bm_ysolde: { model: 'v_elder_f', height: 1.58, vary: 0x3a3a4a, varyK: 0.3 },
  bm_corra: { model: 'p_corra', height: 1.68 },
  bm_gannet: { model: 'n_merchant', height: 1.8, vary: 0x4a3a2a, varyK: 0.25 },
  sw_alder: { model: 'n_cw_odo', height: 1.82, vary: 0x6a4a2a, varyK: 0.3 },
  sw_tilde: { model: 'r_seer', height: 1.72, hue: 0.09, sat: 0.7 },
  sw_brock: { model: 'r_marigold_rowan', height: 1.92, idle: 'standing_relax', vary: 0x2a4a2a, varyK: 0.2 },
  sw_fern: { model: 'v_farmer_f', height: 1.66, vary: 0x5a6a3a, varyK: 0.3, hue: 0.069, sat: 0.8 },
  bh_maud: { model: 'r_elder_pyromancer', height: 1.48, vary: 0x3a3a4a, varyK: 0.3 },
  bh_oswin: { model: 'n_lr_pell', height: 1.72, vary: 0x4a4a3a, varyK: 0.3 },
  bh_nell: { model: 'r_wayfarer_grovekeeper', height: 1.68, vary: 0x5a3a3a, varyK: 0.3, hue: -0.236, sat: 0.8 },
  bh_cob: { model: 'n_lr_osk', height: 1.86, vary: 0x3a4a3a, varyK: 0.3, hue: -0.264, sat: 0.5 },
  ls_greta: { model: 'n_wb_brisa', height: 1.84, vary: 0x4a3a2a, varyK: 0.3 },
  ls_peck: { model: 'v_elder_m', height: 1.66, vary: 0x3a3a3a, varyK: 0.3, hue: 0.403, sat: 0.8 },
  ls_wick: { model: 'v_miner_m', height: 1.78, vary: 0x2a2a3a, varyK: 0.3 },
  ls_hob: { model: 'v_farmer_m', height: 1.92, vary: 0x4a3a2a, varyK: 0.3 },
  st_ilka: { model: 'r_traveller_mage', height: 1.7, vary: 0x2a3a5a, varyK: 0.2 },
  st_jory: { model: 'n_wb_marlo', height: 1.84, vary: 0x3a4a3a, varyK: 0.3, hue: -0.264, sat: 0.7 },
  st_vesna: { model: 'n_cw_hesta', height: 1.7, vary: 0x5a3a5a, varyK: 0.3 },
  st_tam: { model: 'n_la_corin', height: 1.76, vary: 0x3a3a4a, varyK: 0.3 },
  tn_marek: { model: 'r_elder_assassin', height: 1.86, vary: 0x5a4a2a, varyK: 0.3, hue: 0.319, sat: 0.8 },
  tn_sabine: { model: 'p_sabine', height: 1.68 },
  tn_bastian: { model: 'n_sg_nilo', height: 1.82, vary: 0x2a4a5a, varyK: 0.3 },
  tn_pira: { model: 'n_la_wend', height: 1.72, vary: 0x4a3a2a, varyK: 0.3 },
  mc_ren: { model: 'r_scholar_m', height: 1.74, vary: 0x8a2a1a, varyK: 0.3, hue: 0.302, sat: 0.8 },
  mc_suki: { model: 'n_hs_sunna', height: 1.66, vary: 0xd84a2a, varyK: 0.2 },
  mc_daro: { model: 'p_daro', height: 1.8 },
  mc_yun: { model: 'n_hs_tove', height: 1.68, vary: 0x3a6a3a, varyK: 0.3, hue: -0.208, sat: 0.7 },
  rc_kesh: { model: 'p_kesh', height: 1.66 },
  rc_tor: { model: 'r_wayfarer_samurai', height: 1.88, vary: 0x5a3a2a, varyK: 0.3, hue: 0.431, sat: 0.8 },
  rc_ama: { model: 'r_hooded_agent', height: 1.7, vary: 0xe8dcc0, varyK: 0.3 },
  rc_gall: { model: 'n_sg_tavi', height: 1.82, vary: 0x6a4a2a, varyK: 0.3 },
};

// The models that ship (assets/models/<id>.glb). A type whose model is not here yet keeps its
// hand-built body, without asking the server for a file that is not there.
Object.assign(CREATURES, FAR_CREATURES); // (level 200) the Far Lands' people (farlook.js)
export const SHIPPED = new Set(['p_wardrum', 'bk_lookback', 'bk_cairnlord', 'bk_circlekeeper', 'bk_ashmother', 'bk_ondra', 'bk_breachlord', 'bk_seneschal', 'bk_lampcalls', 'bk_heartwood', 'bk_namecaller', 'bk_stareater', 'bk_aurel', 'bk_stairwarden', 'bk_oldwant', 'n_neve', 'p_mira', 'p_liesl', 'p_ysolde', 'p_hobb', 'p_wenna', 'p_ide', 'p_kesh', 'p_ilka', 'p_sabine', 'p_corra', 'p_daro', 'r_marigold_ilse', 'r_marigold_juni', 'r_marigold_rowan', 'r_seer', 'r_gate_guard', 'r_elder_assassin', 'r_elder_berserker', 'r_elder_pyromancer', 'r_hooded_agent', 'r_scholar_f', 'r_scholar_m', 'r_traveller_archer', 'r_traveller_mage', 'r_traveller_rogue', 'r_traveller_warrior', 'r_wayfarer_corsair', 'r_wayfarer_grovekeeper', 'r_wayfarer_samurai', 'b_lantern', 'b_grindstone', 'b_hollowmaw', 'b_sablewing', 'b_hollowcrown', 'n_hs_tove', 'n_la_wend', 'n_lr_mirren', 'n_sg_dalia', 'n_cw_bran', 'n_cw_odo', 'n_hs_arne', 'n_la_corin', 'n_sg_nilo', 'n_wb_corrin', 'n_wb_tam', 'n_cw_hesta', 'n_cw_marta', 'n_hs_ingrid', 'n_hs_sunna', 'n_la_ansel', 'n_la_ilse', 'n_sg_sefa', 'n_wb_brisa', 'n_lr_osk', 'n_lr_pell', 'n_sg_tavi', 'n_wb_marlo', 'n_lr_hush', 'b_warden', 'b_mycelord', 'b_unmade', 'b_herald', 'b_asker', 'n_wren', 'n_bram', 'n_odile', 'n_pip', 'e_husk', 'e_knight', 'e_wraith', 'e_golem', 'e_imp', 'e_shaman', 'e_sporecap', 'e_crusher', 'e_spitter', 'e_courtguard', 'e_glassbound', 'e_wolf', 'e_stalker', 'e_scarab', 'e_wishthief', 'e_oathshade', 'e_heraldguard', 'e_edric', 'p_wishling', 'p_wishstar', 'n_lark', 'n_tomas', 'n_merchant', 'b_cinder', 'b_undertow', 'b_rootmother', 'b_choir', 'b_stillness', 'e_ashwalker', 'e_unnamed', 'e_rootbound', 'e_echo', 'e_hush', 'e_answered', 'e_cantor', 'e_thurifer', 'e_colossus', 'e_veiled', 'p_wishmote', 'b_ianitor', 'b_arbiter', 'b_desiderium', 'b_fiat', 't_thief', 't_cinderling', 't_veilbearer', 't_gatebreaker', 't_tidecaller', 't_mourner', 'v_farmer_m', 'v_farmer_f', 'v_elder_m', 'v_elder_f', 'v_miner_m', 'v_child', 'e_thornhog', 'l_vesper', 'l_rowan', 'l_ilse', 'l_juni', 'l_sorrel', 'l_odile', 'l_wren', 'l_dace', 'l_thessaly', 'l_maelis', 'b_clockless', 'e_hourglass', 'b_orison', 'b_weight', 'n_master_warrior', 'n_master_archer', 'n_master_rogue', 'n_master_mage']); // (1.10) Maelis; (1.11) the Clockless, the Hourglass Sentinel
for (const t of [CREATURES, PEOPLE]) for (const k in t) if (!SHIPPED.has(t[k].model)) delete t[k];
/** (0.88) The villagers' models (the keep's walkers). */
export const VILLAGER_PEOPLE = Object.keys(PEOPLE).filter((k) => k.startsWith('v_'));
// Every model is a RIGGED entry (rigged.js loads and caches it); clips are matched by name below.
const ALL_MODELS = new Set([...Object.values(CREATURES), ...Object.values(PEOPLE)].map((c) => c.model));
for (const id of ALL_MODELS) {
  RIGGED[id] = { url: `models/${id}.glb`, height: 1, turn: -Math.PI / 2, recentre: '*', rootBones: ['Hip', 'Root', 'BoneRoot', 'Pelvis', 'Hips'] };
}

/** Which clip in a loaded model plays each kind of thing (by Tripo's preset names). */
const CLIP_WORDS = {
  idle: ['idle', 'standing_relax', 'wait'],
  walk: ['walk', 'march', 'run'],
  slash: ['slash', 'chop', 'box', 'kick', 'stab', 'cleave', 'attack', 'shot'],
  chop: ['chop', 'smash', 'slash', 'lift_heavy', 'cleave', 'attack'],
  cast: ['cast', 'fire', 'shoot', 'power', 'volley', 'slash', 'attack'],
  fire: ['fire', 'shoot', 'shot', 'cast', 'slash', 'attack'],
  hurt: ['hit_to_body', 'hurt', 'hit'],
  fall: ['fall', 'defeat', 'death'],
  sob: ['sob', 'cry', 'depressed', 'cast'],
  angry: ['angry', 'cast', 'chop'],
  bow: ['bow', 'chop', 'cast'],
  greet: ['greet', 'cast'],
  look: ['look_around', 'idle'],
  agree: ['agree', 'idle'],
  relax: ['standing_relax', 'fold_arms', 'idle'],
};
function findClip(clips, kind) {
  const names = Object.keys(clips);
  for (const w of CLIP_WORDS[kind] || [kind]) {
    const hit = names.find((n) => n.toLowerCase().includes(w));
    if (hit) return clips[hit];
  }
  return null;
}
/** Where the blow falls in each kind of clip (share of its length). */
const STRIKE_AT = { slash: 0.42, chop: 0.5, cast: 0.55, fire: 0.45, sob: 0.4, angry: 0.5, bow: 0.5, greet: 0.5 };

/** The kind of clip an attack plays: by name (a creature's own), then by its shape. */
export function attackKind(type, atk) {
  const c = CREATURES[type];
  if (c && c.kinds && c.kinds[atk.name]) return c.kinds[atk.name];
  if (atk.shape === 'call') return 'angry';
  if (atk.shape === 'shot') return atk.around ? 'cast' : 'fire';
  if (atk.shape === 'rain' || atk.shape === 'beam') return 'cast';
  if (atk.shape === 'ring' || (atk.shape === 'circle' && !atk.leap)) return 'chop';
  return 'slash';
}

/**
 * (2.77.5) "The One You Did Not Become. Your reflection, walking." It was the Herald in pale blue. It is the hero looking at it now, as the path they did not take, at the height of its power, in the
 * glass of the lake. Each player of a party sees their own. (renderer.js sets it from the hero played.)
 */
export const REFLECTION = { model: null, height: 3.9, tint: 0xbcd4ff, glow: [0.1, 0.16, 0.3] };
export function reflect(cls, spec) { const all = Object.keys(SPECS).filter((s) => SPECS[s].cls === cls && RIGGED['hero_form_' + s]), i = all.indexOf(spec), other = all[(i + 1) % Math.max(1, all.length)]; REFLECTION.model = other && other !== spec ? 'hero_form_' + other : 'hero_' + cls; return REFLECTION.model; }

const DEEP_OWN = new Set(['ashwalker', 'unnamed', 'rootbound', 'echo', 'hush']); // the Deep's own enemies keep their colours
export function creatureSpec(type, e = null) {
  // New Game+ (0.45): the Unmade wears your old hero's face, huge and gone violet
  if (type === 'far_otherself' && REFLECTION.model) return REFLECTION; // (2.77.5) The One You Did Not Become
  if (e && e.oldCls) return { model: 'hero_' + e.oldCls, height: 4.0, tint: 0x8a6ad8 };
  if (e && e.named && CREATURES[e.named]) return CREATURES[e.named]; // (0.53) Edric has his own body
  const c0 = CREATURES[type] || null, c = c0 && !c0.dances && DANCES[type] ? (CREATURES[type] = { ...c0, dances: true }) : c0; // (2.39.0) it will need the heroes' moves
  if (c && e && e.ember > 0 && !(e.def && e.def.primordial) && !DEEP_OWN.has(type)) {
    // (0.54) the mountain's own, changed by the Deep: darkened, in the Depth's colour
    const D = Object.values(DEEP.depths).find((d) => d.ember === e.ember);
    if (D) return { ...c, tint: D.color, dark: 0.55 };
  }
  return c;
}

/** Load the model for an enemy type or a person (null if there is none, or it cannot load). */
export function loadCreature(spec) {
  if (!spec) return Promise.resolve(null);
  return loadRigged(spec.model);
}

/**
 * (23 Dec) A person's model; if theirs cannot be had, one of the villagers' (so nobody met in the game is ever a figure
 * drawn in code while any model at all can be loaded).
 */
export function loadPerson(spec) {
  return loadCreature(spec).then((tpl) => tpl || loadRigged('v_farmer_f')).then((tpl) => tpl || loadRigged('v_farmer_m'));
}

/** (0.56.2) The models a map's enemies, boss and people need, to start loading ahead of time. */
export function modelsFor(types) {
  const out = new Set();
  for (const t of types) {
    const c = CREATURES[t] || PEOPLE[t];
    if (c) out.add(c.model);
  }
  return [...out];
}

/**
 * A copy of a loaded creature with its own animation player. Call update(dt, state) every frame:
 * { dead, stunned, moving, speed, windup: { kind, k } (k = 0..1 of the wind-up), strike (seconds
 * since the blow fell, or -1), hurt (seconds since it was hit), gesture (a kind to play once) }.
 */
export function makeCreature(tpl, spec) {
  const root = SkeletonUtils.clone(tpl.scene);
  const mats = [];
  root.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox();
    const s = g.boundingBox.getSize(new THREE.Vector3()), light = { glow: spec.glow || null, veins: spec.veins ?? !!spec.tint, size: 2 / Math.max(1e-6, s.x, s.y, s.z) };
    o.material = addRim(o.material.clone(), spec.tint || 0x9fb8ff, spec.tint ? 0.6 : 0.3, light); // (2.50.1) a light of its own (the Asker), in its seams or at its edges
    if (spec.tint) o.material.color.lerp(new THREE.Color(spec.tint), 0.45);
    if (spec.dark) o.material.color.multiplyScalar(spec.dark); // (0.54) darkened in the Deep
    if (spec.vary) o.material.color.lerp(new THREE.Color(spec.vary), spec.varyK || 0.15); // (0.88) a villager's own colours
    if (spec.hue) reHue(o.material, spec.hue, spec.sat ?? 1); // (2.17.0) its cloth in another colour (render/rehue.js)
    o.material.userData.cue = 0.4; // flashes and warnings, softer on a painted body than on a flat one
    mats.push(o.material);
  });
  const holder = new THREE.Group();
  holder.rotation.y = -Math.PI / 2 + (spec.yaw || 0); // (23 Dec) yaw: a body whose clips stand it turned (Tomas stood side-on to everyone)
  holder.scale.setScalar(tpl.scale * spec.height);
  holder.add(root);
  // A blade in the right hand (the Warden's: Tripo left his out). It is not parented to the hand
  // bone, whose scale changes with the pose and the rig's units, but placed by the hand each frame
  // in the creature's own space, at a fixed size, as the heroes hold theirs.
  let blade = null;
  if (spec.weapon) {
    loadWeapon(spec.weapon.cls, 1).then((w) => {
      if (!w || !root.getObjectByName('R_Hand')) return;
      blade = { w, hand: root.getObjectByName('R_Hand'), grip: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 4) };
      w.scale.setScalar(spec.weapon.size / holder.scale.x);
      holder.add(w);
      for (const m of w.userData.mats || []) mats.push(m);
    });
  }
  const tmpM = new THREE.Matrix4(), tmpP = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), tmpS = new THREE.Vector3();
  const placeBlade = () => {
    if (!blade) return;
    holder.updateMatrixWorld(true);
    tmpM.copy(holder.matrixWorld).invert().multiply(blade.hand.matrixWorld);
    tmpM.decompose(tmpP, tmpQ, tmpS);
    blade.w.position.copy(tmpP);
    blade.w.quaternion.copy(tmpQ).multiply(blade.grip);
  };
  const mixer = new THREE.AnimationMixer(root);
  const cache = {};
  const action = (kind, once) => {
    if (cache[kind] !== undefined) return cache[kind];
    const clip = (kind === 'idle' && tpl.clips[spec.idle]) || (spec.clips && tpl.clips[spec.clips[kind]]) || findClip(tpl.clips, kind);
    let a = null;
    if (clip) {
      a = mixer.clipAction(clip);
      if (once) {
        a.setLoop(THREE.LoopOnce, 1);
        a.clampWhenFinished = true;
      }
    }
    return (cache[kind] = a);
  };
  let current = null;
  let posed = null; // an attack being posed by hand (its time set each frame)
  let dance = null; // (2.39.0) a boss's dance: { name, t, lands, a }
  if (spec.boss || spec.dances || /^b_/.test(spec.model)) lendBoss(tpl); // (2.39.0) the heroes' moves, for its dances
  const fadeTo = (a, fade = 0.18) => {
    if (!a || a === current) return;
    a.reset().play();
    if (current) a.crossFadeFrom(current, fade, false);
    current = a;
  };
  fadeTo(action('idle'), 0);
  let follow = 0; // seconds of follow-through left after a blow
  let slain = null, tumbling = null;
  const recoil = makeRecoil(root, holder, spec.height); // its body taking a blow (recoil.js)
  let bob = Math.random() * 6, beaten = null;
  let gestureLeft = 0;
  return {
    group: holder,
    mats,
    /** A blow that lands on it, pushing along (dx, dz) in the world. weight: 1 an ordinary one, 2 a heavy or a critical one. */
    struck: (dx, dz, weight, boss) => recoil.struck(dx, dz, weight, boss),
    /** (2.39.0) A move of its dance: the clip `name` (bossclips.js), its stroke landing in `lands` seconds. */
    dance(name, lands) {
      const own = BOSS_CLIPS[name] && !tpl.clips[BOSS_CLIPS[name][1]] && tpl.clips.attack_bite ? BITE : null; // (on four legs: every blow is its teeth)
      const C = own || BOSS_CLIPS[name], clip = C && tpl.clips[C[1]];
      if (!clip) return false;
      const key = 'dance:' + name;
      if (cache[key] === undefined) { const a = mixer.clipAction(clip.clone()); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; cache[key] = a; }
      dance = { name, t: 0, lands: Math.max(0.12, lands), a: cache[key], C };
      return true;
    },
    danceStop() { dance = null; },
    /** (2.117.0) A thing that is struck and sounds (a war drum): it gives and comes back. */
    beat(k) { beaten = { t: 0, k }; },
    /** How it goes down: 'back', 'spin', 'front' or 'drop' (tools/models/fall-moves.js). A body without them has its one fall. */
    slain(how, side = 1) {
      if (spec.beast && spec.height < 3) { recoil.still(); tumbling = { side: side < 0 ? -1 : 1, go: null }; return false; } // (2.27) over on its side (tumble.js)
      slain = how === 'boss' ? 'boss_fall' : `knockback_${how}`; return !!action(slain, true);
    },
    /** (1.11.9) whether it has a fall of its own (if not, the renderer tips it over as it dies) */
    get hasDeath() {
      return !!tumbling || !!action('fall', true);
    },
    /** Wind-ups, strikes and the rest. */
    update(dt, s) {
      recoil.before();
      this.pose(dt, s);
      if (!tumbling) recoil.after(dt, !!s.telling || !!s.windup, !!s.boss); // (going over, the tumble has the whole body)
      placeBlade();
      if (beaten) { beaten.t += dt; const q = beaten.t > 0.45 ? 0 : Math.exp(-beaten.t * 9) * Math.cos(beaten.t * 30) * beaten.k; root.scale.set(1 + q * 0.05, 1 - q * 0.03, 1 + q * 0.05); if (beaten.t > 0.45) beaten = null; }
      if (spec.float != null) {
        // (0.53) a floating light: it bobs, and some turn slowly
        bob += dt;
        root.position.y = (spec.float + 0.12 * Math.sin(bob * 2.2)) / holder.scale.y;
        if (spec.spin) root.rotation.y += spec.spin * dt;
      }
    },
    pose(dt, s) {
      if (s.dead && tumbling) {
        if (!tumbling.go) tumbling.go = makeTumble(root, holder, { side: tumbling.side, over: spec.model === 'e_scarab' });
        tumbling.go(dt);
        return;
      }
      if (s.dead) {
        const own = slain && action(slain, true), a = own || action('fall', true);
        if (a && current !== a) {
          a.timeScale = own ? 1 : 1.3;
          fadeTo(a, own ? 0.06 : 0.12);
        }
        mixer.update(dt);
        return;
      }
      if (dance && !s.stunned) {
        dance.t += dt;
        const at = clipTime(dance.C, dance.t, dance.lands);
        if (at == null) dance = null;
        else {
          if (posed !== dance.a) { fadeTo(dance.a, 0.09); posed = dance.a; }
          dance.a.paused = false; dance.a.timeScale = 0; dance.a.time = at; follow = 0;
          mixer.update(dt);
          return;
        }
      }
      if (s.windup) {
        // The wind-up runs the clip up to its strike; the blow lands with the game's.
        const a = action(s.windup.kind, true) || action('slash', true);
        if (a) {
          if (posed !== a) {
            fadeTo(a, 0.1);
            posed = a;
          }
          const len = a.getClip().duration;
          a.paused = false;
          a.timeScale = 0;
          a.time = len * (STRIKE_AT[s.windup.kind] || 0.45) * Math.min(1, s.windup.k);
          follow = 0.5;
        }
        mixer.update(dt);
        return;
      }
      if (posed && follow > 0) {
        // after the blow: the rest of the swing, at its own pace
        follow -= dt;
        posed.timeScale = 1.2;
        if (follow <= 0) posed = null;
        mixer.update(dt);
        return;
      }
      // (1.1.2) a blow that has just fallen (Lacuna's beasts strike on the sim's word, with no wind-up to show): the
      // swing from just before its strike to its follow-through, quickly, whatever the clip's own length
      // attack: { kind, from, strike, to } (shares of the clip), attackK: 0..0.5 the wind-up, 0.5..1 the follow-through
      if (s.attack && s.attackK >= 0) {
        const A = s.attack, a = action(A.kind, true) || action('slash', true);
        if (a) {
          if (posed !== a) { fadeTo(a, 0.08); posed = a; }
          const len = a.getClip().duration, k = s.attackK;
          a.paused = false;
          a.timeScale = 0;
          a.time = len * (k < 0.5 ? A.from + (A.strike - A.from) * (k / 0.5) : A.strike + (A.to - A.strike) * ((k - 0.5) / 0.5));
          follow = 0;
          mixer.update(dt);
          return;
        }
      }
      posed = null;
      if (s.gesture && gestureLeft <= 0) {
        const g = action(s.gesture, true);
        if (g) {
          fadeTo(g, 0.25);
          gestureLeft = g.getClip().duration;
        }
      }
      if (gestureLeft > 0) {
        gestureLeft -= dt;
        mixer.update(dt);
        return;
      }
      if (s.stunned) {
        const h = action('hurt');
        if (h) {
          fadeTo(h, 0.12);
          h.timeScale = 0.35;
        }
      } else if (s.moving) {
        if (tpl.gait && !s.walkKind) {
          // (1.1.4) a generated gait: a walk, or a trot when faster, played so the planted feet keep pace with the ground
          const k = holder.scale.x * (s.scale || 1), sp = s.speed || 3;
          const kind = action('trot') && sp > tpl.gait.walk * k * 1.7 ? 'trot' : 'walk';
          const w = action(kind);
          if (w) {
            fadeTo(w, 0.25);
            w.timeScale = Math.max(0.25, Math.min(3, sp / Math.max(1e-3, tpl.gait[kind] * k)));
          }
          mixer.update(dt);
          return;
        }
        const kk = holder.scale.x * (s.scale || 1), fast = !s.walkKind && tpl.runStep > 0.02 && (s.speed || 3) > tpl.step * kk * 1.8;
        const w = fast ? action('run') : action(s.walkKind || 'walk') || action('walk'); // (0.91) a jog, or a walk with a load; (1.1.5) a run when fast
        if (w && fast) { fadeTo(w, 0.2); w.timeScale = Math.max(0.5, Math.min(3.4, (s.speed || 3) / (tpl.runStep * kk))); mixer.update(dt); return; }
        if (w) {
          fadeTo(w, 0.2);
          // (1.1.4) played so its planted feet keep pace with the ground (its own step speed, measured when it loaded);
          // a floating thing, or one whose step could not be measured, keeps the old rule
          const k = holder.scale.x * (s.scale || 1);
          w.timeScale = tpl.step > 0.02 && spec.float == null && !s.walkKind ? Math.max(0.45, Math.min(spec.walkMax || 3.6, (s.speed || 3) / (tpl.step * k))) : Math.max(0.6, Math.min(2.2, (s.speed || 3) / (spec.beast ? 4 : 2.6)));
        }
      } else {
        const idle = (s.idleKind && action(s.idleKind)) || action('idle'); // (0.91) a villager's work, a seat, a chat
        if (idle) fadeTo(idle, 0.25);
        else if (current) current.timeScale = 0.12; // a beast with only a walk: nearly still, breathing
      }
      mixer.update(dt);
    },
  };
}
