import { reHue } from './rehue.js';
import { animateFace, animateDigits, turnWrists, fitCopy, gripPoint, gripShape, shaftOf, SHAPES, solesOf } from './articulation.js';
import { makeStander, standPose, ACTS } from './stances.js';
import { calm } from './life.js';
import { makeLife } from './life.js';
// Rigged, animated character models (0.35), made with the Tripo API (tools/models).
// Each model is loaded once, when first needed (or ahead of time: preload), and copied for every
// character that uses it. (0.56.2) While one is on its way, the hand-built model from models.js is
// hidden, so the old block shapes never flash up; it is only shown if the model cannot load here
// (opening the game from a file, no network) or takes longer than SLOW seconds.
import { bellStaff } from './bellstaff.js'; // the Mender's
import { dawnSpear, greatNeedle, SPEAR, NEEDLE } from './pathweapons.js'; // (2.77.5) and two of her paths'
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { addRim } from './environment.js';
import { loadAvatars } from './sculpt.js';
import { anchorLift } from './terrain.js'; // (1.52.1) a body rides the land as one piece
import { lendClips } from './lend.js';
import { EMOTE_CLIPS, EMOTE_SPEED } from '../sim/emotes.js';
import { makeEmotePoser } from './emotepose.js'; // (1.19.3)
import { makePoser } from './bodypose.js';
import { EMOTE_MOVES } from './emotemoves.js';
import { makeRecoil } from './recoil.js';
import { bodyOf, depthAll, depthIn, axisPoint, nextFrame, clearing } from './bodyvol.js'; // (1.23)
import { track } from './track.js';

/**
 * What each model is and how its clips map to what the character is doing.
 * height: metres in game; turn: rotation so the model faces +Z like the hand-built ones;
 * hand: the bone a weapon is held by (the blade along the bone's +Z);
 * attack: the part of a clip that is the swing itself (seconds), played fast for each attack.
 */
// (0.97.4) the mage running: tuned against her run, frame by frame, so the staff clears her legs and body
const RUN_AT = [0.42, 0.24, 0.38], RUN_DIR = [0.5, 0.84, 0.05], RUN_HOLD = 0.56, RUN_SWING = { fwd: 0.15, bob: 0.05, tilt: 14, phase: 0 };
// (0.99.17) A hop and its landing, from the Universal Animation Library (retargeted onto the heroes): the push-off
// and the tuck in the air (Jump_Start from 0.12 s), then the knees taking the landing (Jump_Land, lightly).
const HOP = {
  hop: { clip: 'ual_Jump_Start', keys: [[0, 0.12], [0.12, 0.32], [0.6, 1.25]], fade: 0.06 },
  land: { clip: 'ual_Jump_Land', keys: [[0, 0.06], [0.1, 0.17], [0.4, 0.62]], fade: 0.25 },
  rise: { clip: 'ual_LayToIdle', keys: [[0, 0], [1.6, 1.53]], fade: 0.3 }, // (the opening) getting up off the ground
  lie: { clip: 'ual_LayToIdle', keys: [[0, 0], [600, 0]], fade: 0.01 }, // (the opening) lying in the grass, until told to rise
  slide: { clip: 'ual_Crouch_Idle_Loop', keys: [[0, 0.3], [0.7, 0.3]], fade: 0.06 }, // (0.99.35) a slide: low, held
};
/**
 * (1.20.1) Every hero model is a man's or a woman's (gender: 'm' or 'f'), and every model of a class and gender stands
 * the same way: these are the little somethings it does standing a while (clip, seconds, weapon put away meanwhile).
 * A model can still set its own (fidgets), as the Reaper's and the Frostblade's do.
 */
/**
 * (1.24) Two cuts, one each way (the Reaper's Reaping Arc, the Umbral's Shadow Cut): ual_SlashB sweeps the hand from
 * his left across the front to his right (clockwise, seen from above), ual_SlashA back from right to left
 * (anticlockwise). Traced from the clips (the right hand's angle round the hips: SlashB -104° to 52°, SlashA 123° to
 * -67°, both struck between 0.20 and 0.27 s of clip time). The first is quick, done in time for the second 0.2 s on.
 */
const TWO_CUTS = (a, b) => ({
  [a]: { clip: 'ual_SlashB', keys: [[0, 0.12], [0.05, 0.2], [0.11, 0.27], [0.19, 0.31]], slash: [0.02, 0.13], fade: 0.08 },
  [b]: { clip: 'ual_SlashA', keys: [[0, 0.13], [0.05, 0.2], [0.11, 0.27], [0.4, 0.43]], stop: [0.11, 0.04], slash: [0.03, 0.14], fade: 0.25 },
});
const SWORD = { clip: 'idl_Sword_Idle', t: 3.4 }, YES = { clip: 'idl_Yes', t: 2.4 };
const SPELL = { clip: 'idl_Spell_Simple_Idle_Loop', t: 3.6 }; // (15 Dec: the Archer's own crossed-leg stance, HIP, is no fidget any more)
// (1.23) the folded arms are gone from the heroes: on our bodies the forearms sank into the chest
export const IDLE_SETS = {
  m: { warrior: [SWORD, YES], rogue: [SWORD, YES], archer: [YES], mage: [SPELL, YES] },
  f: { warrior: [SWORD, YES], rogue: [SWORD, YES], archer: [YES], mage: [SPELL, YES] }, // (15 Dec) Ko Ko: "make sure the archer in game also doesn't have that pose": HIP (her crossed legs) is no longer one
};
/** A model's man or woman ('m' or 'f'). */
export const genderOf = (spec) => (spec && (spec.gender === 'f' || spec.female) ? 'f' : 'm');
/** What a model does standing a while: its own, or its class's and gender's. */
export const fidgetsOf = (spec) => (spec && spec.fidgets) || ((spec && IDLE_SETS[genderOf(spec)][spec.anim]) || []);

/** (1.33.1) Two blades crossed at the small of the back, hilts out to each side: y, how high on the waist; dy, how far the blades dip. */
// (1.74.24) Ko Ko: "the samurai's z skill doesn't have a nice sheath animation ... The weapon should sheath in a way that
// looks stylish." The Samurai's katana is put away at his left hip, edge up, the blade sloping back and a little down,
// as it would sit in its scabbard; his right hand reaches across to the scabbard's mouth to slide it home (in front of
// the left hip). Fast: the whole sheathe in 0.4 s. ([forward, up, right] from the bone, in metres of the model.)
// noto: the left hand comes to the scabbard's mouth (at, metres along the blade from the grip) and the blade slides home
// through it, as it is done in iaido; at the moment it is home the rig reports a click (takeSheathClick) for a glint.
// (1.74.26) paths: how the blade travels home, as keyed poses (f: share of the path's time; at/dir/flat as for a stow,
// from `bone`; home: the stow itself; click: the glint). Ko Ko sent a reference (a "Yasuo Sheathing Reference
// Video"): the blade is brought up level across the body at the shoulder, held there a beat, then slid down and home
// in one long draw; and for Quiet Sheath, "sheath Infront his face, with a short light shine when the damage goes
// out": upright before his face, pushed home with a click as the wounds open.
const SAMURAI_HIP = {
  main: {
    bone: 'Pelvis', at: [0.1, 0.04, -0.17], dir: [-0.96, -0.14, -0.16], flat: [0, 1, 0], slide: 0.55, noto: { hand: 'L_Hand', at: 0.16 }, // (1.74.26) flatter, so the saya's end clears the ground
    paths: {
      walk: { time: 0.85, noto: 'hip', keys: [
        { f: 0.3, bone: 'Spine02', at: [0.3, 0.1, 0.06], dir: [-0.5, 0.03, -0.87], flat: [0, 1, 0] },
        { f: 0.5, bone: 'Spine02', at: [0.3, 0.08, 0.02], dir: [-0.55, 0.0, -0.84], flat: [0, 1, 0] },
        { f: 0.78, home: true, click: true },
      ] },
      // (1.74.27) Ko Ko: "the samurai z skill doesn't sheath nicely. Maybe can sheath horizontally rather then vertically
      // (still infront of his chest). also make sure the sword is returned to his hip nicely": level across his chest,
      // edge up, the point to his left where his left hand holds the scabbard's mouth still; the right hand drives it
      // home, the click and the shine as the wounds open; then down to the hip by way of his left side, point back
      face: { time: 1.0, noto: 'click', along: 0.3, shine: 0.34, keys: [
        { f: 0.24, bone: 'Spine02', at: [0.4, 0.04, 0.3], dir: [0.06, 0.02, -1], flat: [0, 1, 0] },
        { f: 0.44, bone: 'Spine02', at: [0.4, 0.04, 0.22], dir: [0.06, 0.02, -1], flat: [0, 1, 0] },
        { f: 0.49, bone: 'Spine02', at: [0.4, 0.04, 0.06], dir: [0.06, 0.02, -1], flat: [0, 1, 0], click: true },
        { f: 0.62, bone: 'Spine02', at: [0.4, 0.04, 0.06], dir: [0.06, 0.02, -1], flat: [0, 1, 0] },
        { f: 0.72, bone: 'Spine02', at: [0.32, -0.1, 0.0], dir: [-0.5, -0.05, -0.86], flat: [0, 1, 0] }, // (as the ordinary sheathe sets out from: the same road home)
        { f: 0.86, home: true },
      ] },
    },
  },
  time: 0.4,
  sheathLook: 'saya', // (1.74.26) his saya (warrior_saya) stays at the hip; the blade goes into it
};
const backCross = (y = 0, dy = -0.16, flat = [-1, 0, 0]) => ({ main: { bone: 'Waist', at: [-0.2, y, 0.19], dir: [-0.05, dy, -0.98], flat }, off: { bone: 'Waist', at: [-0.2, y - 0.05, -0.19], dir: [-0.05, dy, 0.98], flat }, sheath: true, time: 0.55 }); // flat: a blade's flat lies against the back, so a curved one (the Assassin's, a cutlass) curves along it, not out from it
/** (1.33.1) The rogue models made before 1.33 have only their old run. */
const OLD_ROGUE_GAIT = { run: 'rog_run', runRef: 6.0 };
/** (1.36) The move the body plays for each signature skill as it is cast (the nearest to it). */
export const SIG_MOVE = { stars: 'sky', upfall: 'heavyCut', wide: 'nova', tie: 'cone', /* (2.90.0) */ flash: 'cone', forb: 'nova', /* (2.89.0) */ whirl: 'cone', torrent: 'bolt', volcano: 'meteor', snap: 'sky', blastjump: 'nova', /* (2.88.0) */ winds: 'bolt', slip: 'bolt', elder: 'nova', /* (2.87.0) */ flush: 'cone', dline: 'bolt', dback: 'nova', wyrmfire: 'bolt', /* (2.86.0) */ updraft: 'heavyCut', home: 'bolt', briar: 'nova', pod: 'cone', prism: 'heavyCut', well: 'meteor', powder: 'cone', gun: 'meteor', coin: 'cone', /* (2.83.0) */ whalesong: 'sky', spout: 'meteor', whaleride: 'dash', deepcall: 'meteor', bubble: 'line', tide: 'heavyCut', tight: 'heavyCut', pin: 'meteor', cradle: 'cone', backstitch: 'nova', patchwork: 'nova', ripper: 'line', snatch: 'dash', sunwheel: 'moonSpin', sunflash: 'cone', larksrise: 'heavyCut', noon: 'leap', /* sim/menderkit.js */ lantern: 'meteor', farbell: 'heavyCut', kindly: 'line', secondwind: 'nova', evensong: 'sky', peal: 'cone', /* sim/mender.js */ fault: 'heavyCut', hang: 'iaiB', moon: 'nova', rend: 'rendCut', axe: 'discus', comet: 'leap', shield: 'dash', ice: 'dash', curtain: 'dash', orrery: 'nova', /* (2.68.0) sim/rkeys.js */ flail: 'heavyCut', moons: 'moonSpin', kick: 'cone', bounce: 'discus', sheathe: 'dash', phantom: 'dash', xmark: 'cone', returning: 'cone', crescent: 'cone', maw: 'nova', wheel: 'line', lane: 'line', skyfall: 'line', leywalk: 'nova', brand: 'line', plough: 'nova', hook: 'line', chain: 'line', gather: 'nova', anchor: 'cone', hound: 'line', gyre: 'line', totem: 'nova', mine: 'line', tether: 'line', trance: 'nova', brace: 'cone', wounds: 'nova', draw: 'line', sigil: 'line', tripline: 'nova', bank: 'line', swap: 'kunai', uproot: 'nova', scissor: 'cone', pirouette: 'moonSpin', hush: 'nova', needles: 'line', eclipse: 'dash', backdraft: 'nova', freeze: 'line', circle2: 'line', fan: 'cone' };
/** And what a later beat of one asks (sig:k): the blade torn up out of the fissure, a foe heaved over, a purse cut. */
export const SIG_BEAT = { 'gun:fire': 'order', 'lance:thrust': 'lunge', 'lance:sweep': 'rendCut', 'lance:rise': 'heavyCut', 'noon:land': 'bladeStab', 'larksrise:run': 'iaiB', /* the Dawnwing's */ 'fault:ride': 'dash', 'fault:burst': 'nova', 'needles:tear': 'cone', 'moon:answer': 'iaiB', 'moon:out': 'iaiB', 'rend:back': 'heavyCut', 'comet:erupt': 'heavyCut', 'axe:haul': 'dash', 'axe:burst': 'heavyCut', 'shield:kick': 'shieldBash', 'ice:shatter': 'nova', 'breath:cut': 'iaiB', 'breath:perfect': 'iaiB', 'orrery:fall': 'meteor', 'flail:grab': 'heavyCut', 'flail:heave': 'heavyCut', 'flail:throw': 'cone', 'flail:miss': 'heavyCut', 'pick:steal': 'strike', 'tripline:volley': 'sky', 'tripline:trap': 'nova' };
/** What a skill's effect (fx) asks of the body, where it is not the name of a move itself: until now these stood still. */
const FX_MOVE = {
  flamestep: 'blink', rimestep: 'blink', wyrmstep: 'dash', wingbeat2: 'blink', umbralblink: 'dash',
  leycircle: 'nova', zero2: 'nova', whiteout: 'nova', rebirth: 'nova', nova2: 'nova', transform: 'nova', fifth: 'sky', cataclysm: 'meteor',
  sunwave: 'cone', castShadow: 'line', turret: 'nova', broadside: 'order', allcannons: 'order', verdict: 'line',
  z_sun: 'line', z_stitch: 'line', flukeback: 'heavyCut', wholesea: 'sky', thousand: 'sky', widenoon: 'nova', noonspear: 'sky', flukefall: 'meteor', whalefall: 'sky', unravel: 'nova', highmorning: 'sky',
  z_ember: 'line', z_ley: 'line', z_needle: 'line', z_fangs: 'line', z_pierce: 'bolt', z_gale: 'bolt', z_pistol: 'shot', z_rend: 'rendCut', z_bash: 'shieldBash', z_draw: 'line', z_thorn: 'line',
  feed: 'heavyCut', requiem: 'line', // (they were cast standing still: no move goes by these names)
  iaimoon: 'moonSpin', bladerise: 'bladeStab', screenslash: 'iaiB', frenzy: 'nova', bastion: 'nova', judgment: 'leap', hurricane: 'sky', cyclone: 'sky', frostlance: 'bolt', chain: 'bolt', draw: 'cone',
};
export const fxMove = (fx) => FX_MOVE[fx] || null;
/** The move a skill (its def in the kit) will ask the body for when it goes off, so its wind-up can be played while it is cast. */
export const windMove = (def) => {
  if (!def) return null;
  if (def.move) return def.move; // (Enlightenment's skills name theirs)
  if (def.type === 'sig') return SIG_MOVE[def.sig] || null;
  const k = def.castFx || def.fx || def.type;
  return FX_MOVE[k] || FX_MOVE[def.type] || k || null;
};
/**
 * (1.41.1) The moves a skill may ask a hero's body for (the renderer names them: a line, a bolt, a cone, a ring or nova
 * round you, a zone called down), and for each the moves to borrow, in order, when the body has no clip of its own.
 */
export const MOVE_FALLBACK = {
  line: ['bolt', 'kunai', 'iaiA', 'cone', 'strike'],
  bolt: ['line', 'kunai', 'iaiA', 'cone', 'strike'],
  cone: ['strike', 'ricochet', 'orb', 'line', 'bolt'],
  nova: ['bladeStab', 'meteor', 'barrage', 'strike', 'cone'],
  ring: ['nova', 'bladeStab', 'meteor', 'barrage', 'strike'],
  shot: ['bolt', 'line', 'kunai', 'iaiA', 'cone', 'strike'],
  blink: ['dash'],
  discus: ['line', 'bolt', 'kunai', 'iaiB', 'cone', 'strike'],
  sky: ['nova', 'meteor', 'bladeStab', 'zone'],
  order: ['nova', 'meteor', 'cone', 'strike'],
  fan: ['cone', 'line', 'bolt'],
  toss: ['line', 'kunai', 'bolt', 'cone', 'strike'],
  orb: ['cone', 'strike', 'zone', 'line'],
  meteor: ['nova', 'bladeStab', 'zone', 'strike', 'cone', 'line'],
  kunai: ['line', 'bolt', 'iaiA', 'cone', 'strike'],
  zone: ['meteor', 'barrage', 'bladeStab', 'line', 'bolt', 'kunai'],
};
/** The move a rig would play for `name` (its own, or the one it borrows), or null. */
export const moveFor = (spec, name) => { const M = (spec && spec.moves) || {}; if (M[name]) return M[name]; const to = (MOVE_FALLBACK[name] || []).find((n) => M[n]); return to ? M[to] : null; };
export const RIGGED = {
  hero_warrior: {
    url: 'models/warrior_p.glb', // (1.33) a grown man, built from his portrait (the youth of 1.0 is in the archive)
    height: 2.05, // (1.33) grown again (1.0's youth stood 1.9)
    turn: -Math.PI / 2,
    hand: 'R_Hand',
    weaponScale: 0.82,
    // The blade runs between the hand bone's +Y and +Z: lowered at rest, overhead in the
    // wind-up, forward and down at the strike. While running it trails back and low instead
    // (the pumping arm would flip it up and down). trail: blade direction in model space.
    gripTilt: -Math.PI / 4,
    trail: [-0.55, -0.83, 0.1],
    // (0.96.2) Walking, the swinging arm would sweep the blade through his legs: it is carried forward and
    // low instead, as he holds it standing, and still sways a little with the hand (w: how firmly it is held
    // so). Worked out against the walk, frame by frame (tools/gait/README.md): it clears the body by as much
    // as the hand itself does.
    walkCarry: { main: [0.8, -0.6, 0.05], w: 0.8 },
    // (1.23) walking, the sword goes across his back, its hilt over his right shoulder (as the Archer slings her bow): no
    // scabbard, and the hand reaches up and back over the shoulder for it, never across the body (at: where the grip
    // sits, metres from the bone in the bind pose, model space +X forward +Y up +Z his right; dir: the blade)
    stow: { main: { bone: 'Spine02', at: [-0.2, 0.2, 0.13], dir: [-0.04, -0.86, -0.5], flat: [-1, 0, 0], reach: { bone: 'R_Upperarm', at: [-0.12, 0.24, 0.04] } }, time: 0.75 },
    // (1.19.2) a calm, planted idle (UAL Idle_Loop, CC0, retargeted): Tripo's own swayed the legs under a still torso.
    // Standing a while, now and then a little something (fidgets: clip, seconds, weapon put away while it plays)
    idle: 'idl_Idle_Loop',
    ready: 'war_ready',
    anim: 'warrior', gender: 'm', // (1.20.1) its idle's little somethings come from IDLE_SETS, by class and by man or woman
    run: 'run',
    calmRun: 0.55, // (1.74.30) a little over half the arms' swing taken out of the run (Ko Ko: it flailed)
    death: 'ual_Death',
    deathFrom: 0.45, // skip the stagger at the start: he drops when the blow lands
    hit: 'hit',
    attack: { clip: 'attack', from: 1.6, to: 2.7 },
    // 0.37.3: basic attacks alternate two slashes that flow into each other (up and across, then
    // down and back), from the same library as the skills; after a pause it starts again.
    attacks: [
      // lands: how far through it the blade arrives (measured, as `strike` below)
      { clip: 'ual_SlashA', from: 0.08, to: 0.43, lands: 0.5 },
      { clip: 'ual_SlashB', from: 0.08, to: 0.45, lands: 0.38 },
    ],
    // Skills (0.36): sword moves from Quaternius' Universal Animation Library (CC0), moved onto
    // this skeleton by tools/models/retarget.js. Those clips hold the blade along the hand's +Z.
    // keys: [seconds since the cast, clip time] (the clip is played through these, so a move can
    // wind up quickly, strike on time and recover slowly). land: the key that must line up with
    // the end of a dash or leap (keys up to it stretch with its duration). stop: a short freeze
    // at the moment of impact. slash: when the blade leaves a glowing trail.
    // strike: how long after the release the blow arrives (measured: the tip at its fastest, then furthest in front). A skill
    // with a cast time begins its swing that much before the cast ends, so the blade is there as the rules deal the damage.
    // meet: a blow struck with the body itself; cast at once, what it strikes answers as it arrives (strikeIn), not as it starts.
    libraryGrip: /^(ual2?|war)_/, // (1.79) UAL2's clips hold the blade the same way
    moves: {
      cone: { clip: 'ual_Cleave', wind: [0.95, 1.08], windIn: 0.5, release: [[0, 1.08], [0.05, 1.16], [0.13, 1.3], [0.42, 1.45]], strike: 0.08, meet: true, keys: [[0, 0.93], [0.07, 1.1], [0.15, 1.3], [0.43, 1.45]], stop: [0.13, 0.05], slash: [0.03, 0.23], fade: 0.3 },
      // (1.79) Breakthrough, Swift Step and every sword dash: UAL2's Sword_Dash (kept in place: the game moves him), a
      // draw-cut out of a low crouch and the dash held low; a body without it lunges as before (or: the move it borrows)
      dash: { clip: 'ual2_Sword_Dash_RM', wind: [0.02, 0.15], windIn: 0.4, release: [[0, 0.15], [0.06, 0.24], [0.12, 0.34], [0.3, 0.95], [0.6, 1.4]], keys: [[0, 0.1], [0.06, 0.2], [0.12, 0.34], [0.3, 0.95], [0.6, 1.4]], land: 3, slash: [0.06, 0.16], fade: 0.3, or: 'lunge' },
      lunge: { clip: 'ual_Lunge', wind: [0.02, 0.28], windIn: 0.3, release: [[0, 0.28], [0.08, 0.42], [0.38, 0.95], [0.68, 1.42]], keys: [[0, 0.02], [0.12, 0.27], [0.2, 0.42], [0.5, 0.95], [0.8, 1.42]], land: 2, slash: [0.1, 0.3], fade: 0.3 },
      // (1.79) Sword moves from Quaternius' Universal Animation Library 2 (CC0), retargeted (tools/models/retarget.js):
      // the parry's guard (Space) and the riposte cut out of it; the Berserker's Bloodletter (a spinning step into an
      // overhead cut driven down) and Rend (a rising cut); the Bulwark's Shield Bash (the off arm driven out). The guard and
      // the riposte have no stand-in: a body without them (a bow, a staff) keeps its own hands.
      guard: { clip: 'ual2_Sword_Block', wind: [0.02, 0.16], windIn: 0.3, release: [[0, 0.16], [0.26, 0.5], [0.44, 0.84]], keys: [[0, 0.05], [0.06, 0.16], [0.32, 0.5], [0.5, 0.84]], fade: 0.15 },
      riposteCut: { clip: 'ual2_Sword_Regular_B', wind: [0.02, 0.19], windIn: 0.45, release: [[0, 0.19], [0.06, 0.27], [0.3, 0.53]], strike: 0.05, meet: true, keys: [[0, 0.08], [0.05, 0.16], [0.1, 0.26], [0.3, 0.53]], stop: [0.1, 0.05], slash: [0.04, 0.12], fade: 0.2 },
      heavyCut: { clip: 'ual2_Sword_Regular_C', wind: [0.42, 0.72], windIn: 0.45, release: [[0, 0.72], [0.07, 0.82], [0.36, 1.25]], strike: 0.07, meet: true, keys: [[0, 0.56], [0.05, 0.68], [0.12, 0.82], [0.41, 1.25]], stop: [0.12, 0.06], slash: [0.04, 0.14], fade: 0.3, or: 'cone' },
      rendCut: { clip: 'ual2_Sword_Regular_A', wind: [0.05, 0.18], windIn: 0.4, release: [[0, 0.18], [0.06, 0.28], [0.3, 0.43]], strike: 0.03, meet: true, keys: [[0, 0.08], [0.06, 0.18], [0.12, 0.28], [0.35, 0.43]], stop: [0.12, 0.04], slash: [0.06, 0.14], fade: 0.25, or: 'line' },
      // (Shield Bash and Shield Toss: tools/models/war-moves.js; the library's bash hardly moved him)
      shieldBash: { clip: 'war_bash', wind: [0, 0.4], windIn: 0.2, release: [[0, 0.4], [0.06, 0.46], [0.11, 0.51], [0.32, 0.74], [0.68, 1.09]], strike: 0.07, meet: true, keys: [[0, 0.3], [0.05, 0.4], [0.11, 0.46], [0.16, 0.51], [0.37, 0.74], [0.73, 1.09]], sway: 0.11, free: 0.25, fade: 0.22, or: 'shieldBashOld' },
      discus: { clip: 'war_toss', wind: [0, 0.4], windIn: 0.2, release: [[0, 0.4], [0.08, 0.48], [0.14, 0.54], [0.34, 0.74], [0.7, 1.09]], strike: 0.08, keys: [[0, 0.3], [0.05, 0.4], [0.12, 0.48], [0.18, 0.54], [0.38, 0.74], [0.74, 1.09]], sway: 0.12, free: 0.25, fade: 0.22, or: 'iaiB' },
      shieldBashOld: { clip: 'ual2_Shield_OneShot', wind: [0, 0.45], windIn: 0.3, release: [[0, 0.45], [0.06, 0.66], [0.32, 0.83]], keys: [[0, 0.2], [0.08, 0.45], [0.14, 0.66], [0.4, 0.83]], stop: [0.14, 0.06], fade: 0.2, or: 'line' },
      leap: { clip: 'ual_Smash', wind: [1.8, 2.1], windIn: 0.3, release: [[0, 2.1], [0.42, 2.5], [0.5, 2.64], [0.85, 3.2], [1.3, 3.98]], keys: [[0, 2.1], [0.42, 2.5], [0.5, 2.64], [0.85, 3.2], [1.3, 3.98]], land: 2, stop: [0.5, 0.08], slash: [0.36, 0.62], fade: 0.35 },
      // (1.31.1) the Samurai's: a low quick lunge through the target (the cut lands as the dash ends), two quick slashes
      // that answer each other for the crossing cuts, a spinning cut, a sword driven into the ground, a sheathing draw
      iai: { clip: 'ual_Lunge', wind: [0.02, 0.2], windIn: 0.3, release: [[0, 0.2], [0.05, 0.3], [0.14, 0.44], [0.32, 0.9], [0.55, 1.42]], keys: [[0, 0.12], [0.06, 0.3], [0.14, 0.44], [0.32, 0.9], [0.55, 1.42]], land: 2, slash: [0.02, 0.22], fade: 0.2 },
      iaiA: { clip: 'ual_SlashA', wind: [0.08, 0.18], windIn: 0.4, release: [[0, 0.18], [0.06, 0.3], [0.24, 0.43]], strike: 0.04, meet: true, keys: [[0, 0.06], [0.05, 0.2], [0.1, 0.3], [0.24, 0.43]], slash: [0.02, 0.12], fade: 0.12 },
      iaiB: { clip: 'ual_SlashB', wind: [0, 0.17], windIn: 0.3, release: [[0, 0.17], [0.06, 0.34], [0.24, 0.53]], strike: 0.03, meet: true, keys: [[0, 0.06], [0.05, 0.22], [0.1, 0.34], [0.26, 0.53]], slash: [0.02, 0.12], fade: 0.12 },
      moonSpin: { clip: 'ual_Spin', wind: [0, 0.06], windIn: 0.6, release: [[0, 0.06], [0.1, 0.3], [0.24, 0.6]], strike: 0.08, meet: true, keys: [[0, 0], [0.12, 0.3], [0.24, 0.6]], slash: [0, 0.24], fade: 0.15 },
      bladeStab: { clip: 'ual_Smash', wind: [1.95, 2.46], windIn: 0.35, release: [[0, 2.46], [0.08, 2.64], [0.45, 3.2], [0.8, 3.98]], strike: 0.08, meet: true, keys: [[0, 2.42], [0.07, 2.56], [0.13, 2.64], [0.48, 3.2], [0.83, 3.98]], stop: [0.13, 0.1], slash: [0.02, 0.15], fade: 0.3 },
      ...HOP, // (0.99.17) Lacuna's jump
    },
    // Whirlwind: crouched, blade held out flat, while the game turns the whole model.
    spin: { clip: 'ual_Spin', at: 0.57 },
    rootBones: ['Hip', 'Root', 'BoneRoot', 'Pelvis'],
  },
  // The Archer (0.37): her idle, run and flinch are Tripo's; every shot, the skills, the roll and
  // the fall are our own, posed in code (tools/models/archer-moves.js). She holds a bow made here,
  // whose string follows her drawing hand.
  hero_archer: {
    url: 'models/archer_p.glb', // (1.33) a grown woman, built from her portrait (the girl of 1.0 is in the archive)
    gender: 'f', // (1.19.3) her own laugh, and kneeling to cry; (1.20.1) and a woman's idle
    anim: 'archer',
    height: 1.92, // (1.33) grown again (1.0's girl stood 1.79)
    turn: -Math.PI / 2,
    hand: 'L_Hand',
    bow: { drawHand: 'R_Hand', shoulder: 'L_Upperarm' },
    // (0.97) walking, the bow is slung across her back, over her left shoulder, crossing the quiver (dir: up the
    // bow; flat: the way its belly faces, out from her back)
    stow: { main: { bone: 'Spine02', at: [-0.24, -0.06, 0.0], dir: [0.0, 0.86, -0.5], flat: [-1, 0, 0], bow: true, reach: { bone: 'L_Upperarm', at: [-0.16, 0.2, 0.06] } }, time: 0.75 },
    idle: 'idl_Idle_Loop', // (1.19.2) planted; her old crossed-leg stance is now a fidget
    ready: 'arc_ready',
    run: 'arc_run', // her own (Tripo's sprint leaned too hard for a bow)
    runRef: 5.6, // the speed it is played at its own pace (quicker, shorter strides)
    death: 'arc_death',
    hit: 'hit',
    // a whole draw-and-loose cycle, played over the time between two shots (the arrow leaves
    // 30% of the way in, when the game fires it)
    attack: { clip: 'arc_shot', cycle: true, fadeIn: 0.14, pace: 2.2 }, // (dropping to the kneel takes a moment)
    // two shots in turn, tall and low, acted with the whole body (tools/models/bow-moves.js); a body without them kneels as before
    attacks: [
      { clip: 'arc_looseA', from: 0, to: 1 },
      { clip: 'arc_looseB', from: 0, to: 1 },
    ],
    aiming: /^arc_(shot|power|barrage|volley|storm|deadeye|loose[AB]|drive|sky|rapid)$/,
    moves: {
      line: { clip: 'arc_drive', wind: [0, 0.4], release: [[0, 0.4], [0.06, 0.46], [0.15, 0.55], [0.36, 0.76], [0.78, 1.19]], keys: [[0, 0.39], [0.06, 0.46], [0.15, 0.55], [0.36, 0.76], [0.78, 1.19]], sway: 0.14, free: 0.25, fade: 0.25, or: 'lineOld' },
      lineOld: { clip: 'arc_power', keys: [[0, 0], [0.9, 0.9]], fade: 0.25 },
      // (2.72.0) Q's three: a flick from where he stands, two in a breath, and the bow drawn hard and let go with the whole back
      shotA: { clip: 'arc_looseA', keys: [[0, 0.27], [0.04, 0.32], [0.12, 0.5], [0.34, 0.95]], sway: 0.1, free: 0.18, fade: 0.14, or: 'line' },
      shotB: { clip: 'arc_rapid', keys: [[0, 0.36], [0.08, 0.46], [0.2, 0.6], [0.32, 0.74], [0.6, 1.1]], sway: 0.12, free: 0.24, fade: 0.18, or: 'line' },
      shotC: { clip: 'arc_drive', keys: [[0, 0.33], [0.04, 0.4], [0.08, 0.46], [0.17, 0.55], [0.44, 0.76], [0.92, 1.19]], sway: 0.2, free: 0.3, fade: 0.16, or: 'line' },
      deadeye: { clip: 'arc_drive', wind: [0, 0.4], release: [[0, 0.4], [0.06, 0.46], [0.15, 0.55], [0.36, 0.76], [0.78, 1.19]], keys: [[0, 0.39], [0.06, 0.46], [0.15, 0.55], [0.36, 0.76], [0.78, 1.19]], sway: 0.14, free: 0.25, fade: 0.25, or: 'deadeyeOld' },
      deadeyeOld: { clip: 'arc_power', keys: [[0, 0], [0.9, 0.9]], fade: 0.25 },
      aim: { clip: 'arc_drive', keys: [[0, 0.12], [0.3, 0.33], [0.5, 0.41], [0.55, 0.46], [0.65, 0.55], [0.85, 0.76], [1.2, 1.19]], sway: 0.14, fade: 0.3, or: 'aimOld' },
      aimOld: { clip: 'arc_deadeye', keys: [[0, 0.5], [0.5, 1.0], [0.95, 1.45]], fade: 0.35 },
      aimHold: { clip: 'arc_drive', keys: [[0, 0.12], [0.3, 0.33], [0.5, 0.39], [2.2, 0.405]], strain: true, sway: 0.14, fade: 0.35, or: 'aimHoldOld' },
      aimHoldOld: { clip: 'arc_deadeye', keys: [[0, 0.5], [0.5, 1.0], [2.2, 1.0]], fade: 0.35 }, // (0.99.21) Lacuna's Deadeye: held drawn while mana pours in
      drawHold: { clip: 'arc_drive', keys: [[0, 0.12], [0.45, 0.3], [0.9, 0.385], [6.6, 0.405]], strain: true, sway: 0.14, fade: 0.2, or: 'drawHoldOld' },
      drawHoldOld: { clip: 'arc_deadeye', keys: [[0, 0.5], [0.9, 1.0], [6.6, 1.0]], fade: 0.2 }, // (1.16.19) Wyrmshot: drawn slowly to the full, and held there
      loose: { clip: 'arc_drive', keys: [[0, 0.41], [0.05, 0.46], [0.15, 0.55], [0.36, 0.76], [0.78, 1.19]], sway: 0.14, free: 0.25, fade: 0.2, or: 'looseOld' },
      looseOld: { clip: 'arc_deadeye', keys: [[0, 1.0], [0.45, 1.45]], fade: 0.04 }, // (0.52) Deadeye: from the nock (the arrow is already in hand), drawn in half a second, loosed at 0.5 s
      ricochet: { clip: 'arc_drive', wind: [0, 0.4], release: [[0, 0.4], [0.06, 0.46], [0.15, 0.55], [0.36, 0.76], [0.78, 1.19]], keys: [[0, 0.37], [0.03, 0.41], [0.08, 0.47], [0.16, 0.55], [0.3, 0.74], [0.66, 1.15]], sway: 0.14, free: 0.2, fade: 0.2, or: 'ricochetOld' },
      ricochetOld: { clip: 'arc_power', keys: [[0, 0.2], [0.6, 0.85]], fade: 0.2 },
      barrage: { clip: 'arc_rapid', wind: [0, 0.4], release: [[0, 0.4], [0.9, 1.3]], keys: [[0, 0.39], [0.92, 1.3]], sway: 0.12, free: 0.5, fade: 0.25, or: 'barrageOld' },
      barrageOld: { clip: 'arc_barrage', keys: [[0, 0], [0.85, 0.85]], fade: 0.25 },
      zone: { clip: 'arc_sky', wind: [0, 0.4], release: [[0, 0.41], [0.06, 0.47], [0.4, 0.85], [0.85, 1.29]], keys: [[0, 0.02], [0.24, 0.13], [0.6, 0.31], [1.0, 0.41], [1.06, 0.47], [1.4, 0.85], [1.85, 1.29]], sway: 0.12, fade: 0.3, or: 'zoneOld' }, // (loosed at 1 s with Arrow Storm's shot)
      sky: { clip: 'arc_sky', wind: [0, 0.4], release: [[0, 0.41], [0.06, 0.47], [0.4, 0.85], [0.85, 1.29]], keys: [[0, 0.38], [0.08, 0.47], [0.4, 0.85], [0.85, 1.29]], sway: 0.12, free: 0.3, fade: 0.3, or: 'zoneOld' },
      nova: { clip: 'arc_ground', wind: [0, 0.4], release: [[0, 0.4], [0.1, 0.5], [0.15, 0.55], [0.42, 0.85], [0.8, 1.24]], strike: 0.07, keys: [[0, 0.3], [0.05, 0.4], [0.14, 0.5], [0.19, 0.55], [0.46, 0.85], [0.84, 1.24]], sway: 0.1, free: 0.35, fade: 0.25, or: 'barrageOld' },
      focus: { clip: 'arc_breath', wind: [0, 0.4], release: [[0, 0.4], [0.68, 1.08]], keys: [[0, 0.1], [0.98, 1.08]], sway: 0.1, free: 0.2, fade: 0.25, or: 'zoneOld' },
      zoneOld: { clip: 'arc_storm', keys: [[0, 0], [1.45, 1.45]], fade: 0.35 }, // (0.51) drawn for a second, loosed at 1 s with the game's shot
      dash: { clip: 'arc_roll', keys: [[0, 0], [0.36, 0.36], [0.55, 0.55]], land: 1, fade: 0.2 },
      ...HOP, // (0.99.17) Lacuna's jump
    },
    recentre: ['idle', 'run', 'hit'],
    recentreMin: 0.04,
    rootBones: ['Hip', 'Root', 'BoneRoot', 'Pelvis'],
  },
  // The Rogue (0.37.3): Tripo's idle and flinch; jab and cross stabs from the library, one per
  // hand, alternating; his run, Mercy Stroke / Last Rites, Fan of Knives, Nightstep and the fall
  // are our own (tools/models/rogue-moves.js). A dagger in each hand.
  hero_rogue: {
    url: 'models/rogue_p.glb', // (1.33) a grown man, built from his portrait (the youth of 1.0 is in the archive)
    height: 2.0, // (1.33) grown again (1.0's youth stood 1.86)
    turn: -Math.PI / 2,
    hand: 'R_Hand',
    offhand: 'L_Hand',
    weaponScale: 0.82,
    walkCarry: { main: [-0.61, -0.61, 0.51], off: [-0.61, -0.61, -0.51], w: 0.7 }, // (0.96.2) walking, both daggers held reversed along the forearms, clear of the body
    // (0.97) walking, both daggers go into sheaths on his belt, one on each hip, hilts up
    stow: backCross(), // (1.33.1) crossed at the small of the back, hilts out to each side: at the hips they either sat in the grown thighs or hung out in the air (Ko Ko: "the sheath for rogue is incorrect")
    idle: 'idl_Idle_Loop', // (1.19.2)
    ready: 'rog_ready',
    anim: 'rogue', gender: 'm', // (1.20.1)
    // (1.41.1) he runs as a swordsman runs: the Warrior's run, copied onto the Rogue's bodies (tools/models/copy-clips.mjs).
    // Ko Ko, 9 December 2026: "thief all running animation is also wrong": since 1.33.1 it was the Archer's run, both arms
    // held out in front as she carries her bow, which is no way to run with a blade in each hand. (rog_run, his first, is a
    // low crouch made for the old ninja; the older rogue models keep it: OLD_ROGUE_GAIT.)
    run: 'run',
    runRef: 6.2,
    death: 'rog_death',
    hit: 'hit',
    attack: { clip: 'ual_Punch_Cross', from: 0.05, to: 0.75 },
    attacks: [
      { clip: 'ual_Punch_Jab', from: 0.0, to: 0.6 }, // the left blade
      { clip: 'ual_Punch_Cross', from: 0.05, to: 0.75 }, // the right
    ],
    // three cuts that run into one another (tools/models/blade-moves.js), for a body that has them; hit: the moment each
    // lands, lined up with the end of the swing's wind-up
    cuts: [
      { clip: 'rog_cutA', from: 0, to: 0.62, hit: 0.15 },
      { clip: 'rog_cutB', from: 0, to: 0.62, hit: 0.15 },
      { clip: 'rog_cutC', from: 0, to: 0.7, hit: 0.15 },
    ],
    moves: {
      // (wind, release, keys: as the Mage's)
      strike: { clip: 'rog_scissor', wind: [0, 0.4], release: [[0, 0.4], [0.07, 0.48], [0.13, 0.55], [0.33, 0.74], [0.65, 1.04]], strike: 0.05, meet: true, keys: [[0, 0.39], [0.065, 0.48], [0.12, 0.55], [0.33, 0.74], [0.65, 1.04]], slash: [0.03, 0.08], sway: 0.12, free: 0.2, fade: 0.25, or: 'strikeOld' },
      nova: { clip: 'rog_whirl', wind: [0, 0.4], release: [[0, 0.4], [0.08, 0.48], [0.3, 0.6], [0.42, 0.7], [0.62, 0.88], [0.9, 1.14]], strike: 0.05, meet: true, keys: [[0, 0.39], [0.08, 0.48], [0.3, 0.6], [0.42, 0.7], [0.62, 0.88], [0.9, 1.14]], sway: 0.12, free: 0.44, fade: 0.25, or: 'strikeOld' },
      line: { clip: 'rog_needle', wind: [0, 0.4], release: [[0, 0.4], [0.08, 0.48], [0.14, 0.54], [0.31, 0.7], [0.58, 0.94]], strike: 0.05, keys: [[0, 0.39], [0.07, 0.48], [0.13, 0.54], [0.31, 0.7], [0.58, 0.94]], sway: 0.12, free: 0.2, fade: 0.2, or: 'kunaiOld' },
      strikeOld: { clip: 'rog_stab', keys: [[0, 0], [0.7, 0.7]], stop: [0.13, 0.04], slash: [0.04, 0.22], fade: 0.25 },
      dash: { clip: 'rog_dash', wind: [0, 0.05], windIn: 0.5, release: [[0, 0.05], [0.13, 0.13], [0.6, 0.6]], keys: [[0, 0], [0.13, 0.13], [0.6, 0.6]], land: 1, slash: [0.02, 0.14], fade: 0.15 },
      kunai: { clip: 'rog_needle', wind: [0, 0.4], release: [[0, 0.4], [0.08, 0.48], [0.14, 0.54], [0.31, 0.7], [0.58, 0.94]], strike: 0.05, keys: [[0, 0.39], [0.07, 0.48], [0.13, 0.54], [0.31, 0.7], [0.58, 0.94]], sway: 0.12, free: 0.2, fade: 0.2, alt: 'flick', or: 'kunaiOld' },
      flick: { clip: 'rog_flick', keys: [[0, 0.03], [0.1, 0.14], [0.27, 0.3], [0.5, 0.54]], sway: 0.12, free: 0.2, fade: 0.2, alt: 'kunai', or: 'kunaiOld' }, // (thrown one after another, the hands take turns)
      shot: { clip: 'rog_shot', wind: [0, 0.4], release: [[0, 0.4], [0.05, 0.45], [0.25, 0.64], [0.6, 0.99]], keys: [[0, 0.39], [0.05, 0.45], [0.25, 0.64], [0.6, 0.99]], sway: 0.12, free: 0.2, fade: 0.2, or: 'kunaiOld' },
      fan: { clip: 'rog_fan', keys: [[0, 0.2], [0.05, 0.3], [0.75, 1.02], [0.98, 1.25]], sway: 0.12, fade: 0.2, or: 'kunaiOld' },
      order: { clip: 'rog_order', wind: [0, 0.4], release: [[0, 0.4], [0.09, 0.49], [0.14, 0.54], [0.4, 0.8], [0.75, 1.19]], strike: 0.09, keys: [[0, 0.3], [0.06, 0.4], [0.15, 0.49], [0.2, 0.54], [0.46, 0.8], [0.8, 1.19]], sway: 0.12, free: 0.3, fade: 0.25, or: 'strikeOld' },
      toss: { clip: 'rog_toss', keys: [[0, 0.06], [0.88, 0.94]], sway: 0.1, free: 0.4, fade: 0.2, or: 'kunaiOld' },
      kunaiOld: { clip: 'rog_throw', keys: [[0, 0], [0.55, 0.55]], fade: 0.12 }, // (0.42) Starglass Kunai
    },
    spin: { clip: 'rog_spin', at: 0.05 },
    recentre: ['idle', 'run', 'hit'], // (1.63) his run too: it was the Warrior's clip copied over (1.41.1) and was never centred on him, so he ran a step off his own ground ring (Ko Ko: "rogue running animation is going out of the circle")
    recentreMin: 0.04,
    rootBones: ['Hip', 'Root', 'BoneRoot', 'Pelvis'],
  },
  // The rogue once he has chosen Assassin or Shadowdancer (0.42): a hooded ninja in a steel mask,
  // the same moves (tools/models/rogue-moves.js baked onto his own rig).
  get hero_ninja() {
    return { ...RIGGED.hero_rogue, ...OLD_ROGUE_GAIT, url: 'models/ninja.glb', height: 2.0 };
  },
  // (0.76) The Eternal forms: each hero ascended, in white and crimson, worn with a full set of Eternal
  // gear. Their own Tripo idle and flinch (and the Warrior's swing and run); every other move is the
  // hero's own, copied onto the new rig by tools/models/copy-clips.mjs.
  // (0.83) The Wishkeep's own heroes, a man and a woman of each class in the keep's crimson, white and gold
  // (Tripo, tools/models/roster.json keep_*): their own idle and flinch, every other move their class's.
  // (defined below, after RIGGED)
  // (1.33) the Eternal's own models are retired (assets/models/archive/*_eternal.glb): wearing the Eternal is an aura,
  // a trail and a flourish on every skill now (src/render/renderer.js eternalAura, eternalTrail, eternalFlourish)
  // (1.14) The bossing forms: one androgynous model each (Tripo, tools/models/roster.json form_*), every move their
  // class's (tools/models/copy-clips.mjs); the Reaper and the Frostblade fight with a sword's swings (the Warrior's,
  // copied across) and hold their own weapon, as does the Crimson Fiend.
  get hero_form_berserker() { return { ...RIGGED.hero_warrior, url: 'models/form_berserker_p.glb', weaponLook: 'demon' }; },
  get hero_form_bulwark() { return { ...RIGGED.hero_warrior, url: 'models/form_bulwark_p.glb', weaponLook: 'immortal', gender: 'f' }; },
  get hero_form_sharpshooter() { return { ...RIGGED.hero_archer, url: 'models/form_sharpshooter_p.glb', weaponLook: 'dragonbow', gender: 'f' }; },
  get hero_form_windrunner() { return { ...RIGGED.hero_archer, url: 'models/form_windrunner_p.glb', weaponLook: 'windbow', gender: 'm' }; },
  get hero_form_assassin() { return { ...RIGGED.hero_warrior, url: 'models/form_assassin_v3.glb', gender: 'm', /* (1.63) he runs upright, as a man with a scythe runs: the Warrior's run, copied onto this body. rog_run is a low ninja's crouch (Ko Ko: "the bossing form running does not look good with the scythe") */ death: 'rog_death', weaponLook: 'scythe', weaponScale: 1, offhand: null, stow: null, fidgets: [{ clip: 'idl_Sword_Idle', t: 3.4 }, { clip: 'idl_Yes', t: 2.4 }], moves: { ...RIGGED.hero_warrior.moves, ...TWO_CUTS('reap1', 'reap2') } }; }, // (1.21.3) a wraith shrouded in shadow (the armoured one is in the archive)
  // (1.23) the Umbral: a hooded shadow ninja with a katana, on the sword's clips (one blade, as the Reaper holds his
  // scythe); Shadow Cut is a quick straight lunge (form_shadowdancer_v3, the creature of ink, is in the archive)
  get hero_form_shadowdancer() { return { ...RIGGED.hero_warrior, url: 'models/form_shadowdancer_p.glb', gender: 'f', /* (1.63) the Warrior's run here too, as on her other bodies since 1.41.1 */ death: 'rog_death', weaponLook: 'katana', weaponScale: 1, offhand: null, stow: null, fidgets: [{ clip: 'idl_Sword_Idle', t: 3.4 }, { clip: 'idl_Yes', t: 2.4 }],
    moves: { ...RIGGED.hero_warrior.moves, ...TWO_CUTS('umbralcut', 'umbralcut2') } }; },
  get hero_form_pyromancer() { return { ...RIGGED.hero_mage, url: 'models/form_pyromancer_p.glb', weaponLook: 'firestaff', gender: 'f' }; },
  // (1.21.3) her clips are the mage's (her run is mag_run: with the warrior's 'run', missing, she slid along unmoving)
  get hero_form_frostbinder() { return this.hero_spec_frostbinder; }, // (2.92.0) she stays herself: the hands are beside her (handfx.js). It was a swordsman
  // (1.33) The heroes are adults, and each subclass is the person in its portrait (a man or a woman: `gender`): the
  // models marked _p were built from a T-pose drawing made from the portrait (tools/models/roster.json m2_*), with the
  // class's moves copied across. The models they replace are in assets/models/archive.
  // (1.16.12) the Mage's subclasses wear their own clothes and staff (Tripo, roster spec_*, w_*staff), every move the Mage's
  // (copied across with tools/models/copy-clips.mjs); a chosen outfit or an Eternal form still comes first
  get hero_spec_pyromancer() { return { ...RIGGED.hero_mage, url: 'models/spec_pyromancer.glb', weaponLook: 'firestaff' }; },
  get hero_spec_frostbinder() { return { ...RIGGED.hero_mage, url: 'models/spec_frostbinder_p.glb', height: 2.0, weaponLook: 'froststaff', gender: 'm' }; }, // (1.21.3) loose sleeves: a bent elbow keeps its shape
  // (1.19) and so does every other subclass (Tripo, roster spec_*, w_beraxe/w_bulsword/w_asdagger/w_kunai), every move
  // its class's; the archers keep their bow, in their own colours
  // (1.21.3) the Berserker is a youth by default (his bossing form, form_berserker, grows from him); the grown man
  // (1.19's model) is his earned look, "Grown" (all four of Caelum's Granted), with his own bossing form
  // (1.23) the Berserker: the boy his bossing form grows from (the same spiky hair), with the form's sword: one blade for
  // both, and the axe saved for when its swings are made (the grown man and his form are benched, in the archive)
  get hero_spec_berserker() { return { ...RIGGED.hero_warrior, url: 'models/spec_berserker_p.glb', weaponLook: 'demon' }; }, // (1.24.2) a fuller chest (v1 in the archive), and a head shorter than the form he grows into
  // (1.23) the Bulwark: the squire his radiant bossing form grows from (the same face and hair), with the form's sword
  get hero_spec_bulwark() { return { ...RIGGED.hero_warrior, url: 'models/spec_bulwark_p.glb', height: 1.95, weaponLook: 'immortal', gender: 'f' }; },
  get hero_spec_sharpshooter() { return { ...RIGGED.hero_archer, url: 'models/spec_sharpshooter.glb', weaponLook: 'dragonbow' }; },
  get hero_spec_windrunner() { return { ...RIGGED.hero_archer, url: 'models/spec_windrunner_p.glb', height: 2.0, weaponLook: 'windbow', gender: 'm' }; },
  // (1.20.1) the Assassin and the Shadowdancer are masked men by default; their 1.19 looks, faces showing, are
  // "Unmasked" outfits, each earned from one Nightmare boss (src/sim/cosmetics.js SPEC_LOOKS)
  get hero_spec_assassin() { return { ...RIGGED.hero_rogue, url: 'models/spec_assassin_p.glb', weaponLook: 'asdagger', gender: 'm', stow: { ...backCross(0, -0.16, [0, 1, 0]), sheath: false } } /* (1.33.1) his blades are hooked like sickles: they hang bare at his back, hooks in the plane of it (a straight scabbard was drawn where no blade was) */; },
  // (1.31) the four new subclasses (Tripo, roster spec_* and form_*, run 47590638729), every move their class's (copied
  // across with tools/models/copy-clips.mjs). The Samurai carries the Umbral's katana; the Elder Treant fights unarmed.
  get hero_spec_samurai() { return { ...RIGGED.hero_warrior, url: 'models/spec_samurai_p.glb', ready: null, weaponLook: 'katana', gender: 'm', stow: SAMURAI_HIP }; }, // (1.74.24) the katana goes home at the left hip, as a samurai's does
  get hero_form_samurai() { return { ...RIGGED.hero_warrior, url: 'models/form_samurai_p.glb', ready: null, weaponLook: 'katana', gender: 'm', stow: SAMURAI_HIP }; }, // (1.31.3) the Samurai himself, transformed (the first, who read as a girl, is n_swordsaint_f: kept for an instructor)
  get hero_spec_grovekeeper() { return { ...RIGGED.hero_archer, url: 'models/spec_grovekeeper_p.glb', weaponLook: 'grovebow', gender: 'f' }; },
  get hero_form_grovekeeper() { return { ...RIGGED.hero_archer, url: 'models/form_grovekeeper_v3.glb', weaponLook: 'grovebow', gender: 'f' }; }, // (1.31.3) the Grovekeeper herself, a spirit of the grove (the Elder Treant is e_elder_treant: kept for an enemy)
  get hero_spec_leymage() { return { ...RIGGED.hero_mage, url: 'models/spec_leymage.glb', weaponLook: 'leystaff' }; },
  get hero_form_leymage() { return { ...RIGGED.hero_mage, url: 'models/form_leymage_p.glb', gender: 'f', weaponLook: 'leystaff' }; },
  get hero_spec_corsair() { return { ...RIGGED.hero_rogue, url: 'models/spec_corsair_p.glb', height: 1.92, weaponLook: 'cutlass', offLook: 'pistol', gender: 'f', stow: backCross(0.1, -0.05) }; },
  get hero_form_corsair() { return { ...RIGGED.hero_rogue, url: 'models/form_corsair_p.glb', gender: 'f', weaponLook: 'cutlass', offLook: 'pistol', stow: backCross(0.1, -0.05) }; }, // (1.33.1) the cutlass is long: carried higher and flatter
  get hero_spec_shadowdancer() { return { ...RIGGED.hero_rogue, url: 'models/spec_shadowdancer_p.glb', height: 1.9, weaponLook: 'kunai', gender: 'f' }; },
  get hero_spec_assassin_u() { return { ...RIGGED.hero_rogue, ...OLD_ROGUE_GAIT, url: 'models/spec_assassin.glb', weaponLook: 'asdagger', gender: 'm' }; },
  get hero_spec_shadowdancer_u() { return { ...RIGGED.hero_rogue, ...OLD_ROGUE_GAIT, url: 'models/spec_shadowdancer.glb', weaponLook: 'kunai', gender: 'm' }; },
  // The Mage (0.37.3): Tripo's idle and flinch; Frozen Orb is an overhand throw from the
  // library; her run, sparks, Fire Bolt, Starwake, Meteor and the fall are our own
  // (tools/models/mage-moves.js). Her staff stays upright, leaning with her forearm.
  // (0.92) The Seraph: the keep's angel of stone (Tripo, roster k_statue), its own idle, run, slash, cast and
  // flinch; no weapon (light from its hands). Its skills play the slash and the cast at their strongest part.
  hero_statue: {
    url: 'models/k_statue.glb',
    height: 2.4,
    turn: -Math.PI / 2,
    hand: 'R_Hand',
    noWeapon: true,
    idle: 'idle',
    run: 'run',
    runRef: 6.5,
    death: 'hit_to_body_01',
    hit: 'hit_to_body_01',
    attack: { clip: 'seraph_pray', from: 0, to: 0.9 }, // (0.98) hands together in prayer, then thrust out: the light leaves them (tools/seraph)
    moves: {
      line: { clip: 'cast_a_spell', keys: [[0, 2.1], [0.2, 2.6], [0.5, 3.4], [0.75, 4.3]], fade: 0.25 },
      nova: { clip: 'cast_a_spell', keys: [[0, 0.9], [0.15, 1.2], [0.45, 1.6], [0.7, 2.2]], fade: 0.25 },
      dash: { clip: 'seraph_glide', keys: [[0, 0.1], [0.15, 0.35], [0.3, 0.6], [0.55, 0.95]], land: 2, fade: 0.18 }, // (0.98) wings spread, leaning into the flight
      leap: { clip: 'slash', keys: [[0, 1.6], [0.45, 1.85], [0.55, 2.05], [0.95, 2.8]], land: 2, stop: [0.55, 0.12], fade: 0.3 },
      // (0.93) gathering light before a skill: arms drawn back and up, held
      wind_q: { clip: 'cast_a_spell', keys: [[0, 1.3], [0.3, 2.0], [0.45, 2.2], [1.2, 2.25]], fade: 0.2 },
      wind_w: { clip: 'cast_a_spell', keys: [[0, 0.5], [0.3, 0.9], [1.0, 0.95]], fade: 0.15 },
      wind_r: { clip: 'slash', keys: [[0, 0.9], [0.7, 1.55], [0.9, 1.65], [1.6, 1.7]], fade: 0.2 },
    },
    float: 0.45, // (0.93) it never touches the ground: it hovers, and glides rather than runs
    rootBones: ['Hip', 'Root', 'BoneRoot', 'Pelvis'],
  },
  hero_mage: {
    url: 'models/mage_p.glb', // (1.33) a grown woman, built from her portrait (the girl of 1.0 is in the archive)
    gender: 'f', // (1.19.3); (1.20.1)
    anim: 'mage',
    height: 1.9, // (1.33) grown again (1.0's girl stood 1.77)
    turn: -Math.PI / 2,
    hand: 'R_Hand',
    staff: true,
    weaponScale: 0.82,
    // (0.97.2) Standing, she holds the staff upright at her side, its foot on the ground by her right foot, her
    // left hand on her hip; running, she carries it out ahead of her, head high, held above its middle. at: where her right hand is
    // (metres from the bone, bind pose, model space +X forward +Y up +Z her right); dir: the staff, foot to head.
    staffPose: {
      idle: { bone: 'Pelvis', at: [0.15, 0.06, 0.3], dir: [0.08, 1, -0.03], hang: true, ground: true },
      run: { bone: 'Pelvis', at: RUN_AT, dir: RUN_DIR, hang: true, hold: RUN_HOLD, swing: RUN_SWING }, // (0.97.3) carried ahead of her, head high and forward, its foot back past her legs
      hip: { bone: 'Pelvis', at: [0.03, 0.06, -0.2], hang: true, hand: 'L_Hand', pole: [-0.35, -0.25, -1] },
    },
    // (0.97) walking, the staff is slung across her back, its head over her right shoulder
    stow: { main: { bone: 'Spine02', at: [-0.24, -0.02, 0.02], dir: [-0.1, 0.84, 0.53], reach: { bone: 'R_Upperarm', at: [-0.16, 0.2, -0.06] } }, time: 0.75 },
    idle: 'idl_Idle_Loop', // (1.19.2)
    ready: 'mag_ready',
    run: 'arc_run', // (1.74) Ko Ko: "actually all the mages have bad running": the Archer's upright run, copied onto every mage body (tools/models/copy-clips.mjs), in place of Tripo's mag_run, a forward-leaning lunge with the staff thrust out ahead (the old models: assets/models/archive/*_magerun.glb)
    runRef: 5.6,
    death: 'mag_death',
    hit: 'hit',
    attack: { clip: 'mag_cast', cycle: true, fadeIn: 0.1, pace: 2.2 },
    // two casts in turn, each acted with the whole body (tools/models/caster-moves.js): the palm, then the staff. A body
    // without them keeps mag_cast. Each is a whole cycle, the spark leaving 30% in.
    attacks: [
      { clip: 'mag_sparkA', from: 0, to: 1 },
      { clip: 'mag_sparkB', from: 0, to: 1 },
    ],
    // which way the staff points through those casts, foot to head, in her own frame [forward, up, right]
    staffDir: {
      mag_sparkA: [[0, [0.1, 1, 0.08]], [0.17, [0.38, 1, -0.05]], [0.31, [-0.36, 1, -0.14]], [0.56, [-0.34, 1, -0.14]], [0.85, [0, 1, 0]], [1, [0, 1, 0.12]]],
      mag_sparkB: [[0, [0, 1, 0.12]], [0.1, [-0.45, 0.95, 0.2]], [0.17, [-0.8, 0.75, 0.15]], [0.24, [0.05, 1, 0.05]], [0.3, [0.92, 0.42, -0.16]], [0.36, [1, 0.12, -0.2]], [0.56, [1, 0.16, -0.2]], [0.7, [0.8, 0.6, -0.4]], [0.85, [0.35, 1, -0.15]], [1, [0.1, 1, 0.08]]],
      mag_ready: [[0, [0.3, 1, -0.02]], [1.4, [0.26, 1, 0.0]], [2.8, [0.3, 1, -0.02]]],
      mag_arrive: [[0, [0.5, 0.5, -0.7]], [0.1, [0.5, 0.6, -0.55]], [0.34, [0.25, 1, 0.05]], [0.62, [0.1, 1, 0.08]]],
      mag_lance: [[0, [0.1, 1, 0]], [0.14, [0.6, 0.85, -0.3]], [0.28, [1, 0.1, -0.12]], [0.4, [1, 0.06, -0.14]], [0.5, [1, 0.1, -0.1]], [0.76, [1, 0.12, -0.12]], [0.95, [0.7, 0.8, -0.42]], [1.05, [0.35, 1, -0.2]], [1.15, [0.12, 1, 0.08]]],
      mag_sweep: [[0, [0.1, 1, 0]], [0.16, [-0.45, 0.9, 0.05]], [0.28, [-0.75, 0.12, 0.75]], [0.4, [-0.9, 0.08, 0.6]], [0.44, [-0.7, 0.05, 0.75]], [0.47, [-0.2, 0.04, 1]], [0.495, [0.6, 0.04, 0.8]], [0.52, [1, 0.06, 0]], [0.56, [0.75, 0.15, -0.7]], [0.62, [0.35, 0.3, -0.95]], [0.8, [0.35, 0.34, -0.95]], [1.0, [0.45, 1, -0.2]], [1.2, [0.12, 1, 0.08]]],
      mag_call: [[0, [0.1, 1, 0]], [0.12, [0.25, 1, -0.1]], [0.3, [-0.2, 1, 0.1]], [0.4, [-0.25, 1, 0.1]], [0.48, [0.04, 1, 0.06]], [0.85, [0.04, 1, 0.06]], [1.3, [0.1, 1, 0.08]]],
    },
    moves: {
      // the whole-body casts (tools/models/caster-moves.js): wind, the part of the clip played while the skill is being cast;
      // release, from there, when it goes; keys, for one cast at once. A body without them has the older move (or).
      bolt: { clip: 'mag_lance', wind: [0, 0.4], release: [[0, 0.4], [0.07, 0.48], [0.12, 0.53], [0.32, 0.74], [0.72, 1.14]], strike: 0.06, keys: [[0, 0.39], [0.065, 0.48], [0.11, 0.53], [0.32, 0.74], [0.72, 1.14]], sway: 0.12, free: 0.25, fade: 0.25, or: 'boltOld' },
      cone: { clip: 'mag_sweep', wind: [0, 0.4], release: [[0, 0.4], [0.08, 0.5], [0.16, 0.6], [0.36, 0.8], [0.76, 1.19]], strike: 0.07, keys: [[0, 0.39], [0.08, 0.5], [0.16, 0.6], [0.36, 0.8], [0.76, 1.19]], sway: 0.12, free: 0.25, fade: 0.25, or: 'orbOld' },
      nova: { clip: 'mag_call', wind: [0, 0.4], release: [[0, 0.4], [0.07, 0.48], [0.12, 0.54], [0.4, 0.85], [0.85, 1.29]], strike: 0.07, keys: [[0, 0.38], [0.075, 0.48], [0.12, 0.54], [0.4, 0.85], [0.85, 1.29]], sway: 0.1, free: 0.25, fade: 0.3, or: 'meteor' },
      boltOld: { clip: 'mag_bolt', keys: [[0, 0], [0.8, 0.8]], fade: 0.25 },
      orb: { clip: 'mag_sparkB', wind: [0, 0.17], release: [[0, 0.17], [0.09, 0.31], [0.14, 0.37], [0.36, 0.57], [0.75, 0.99]], strike: 0.07, keys: [[0, 0.16], [0.09, 0.31], [0.14, 0.37], [0.36, 0.57], [0.75, 0.99]], sway: 0.12, free: 0.25, fade: 0.25, or: 'orbOld' },
      orbOld: { clip: 'ual_OverhandThrow', keys: [[0, 0.15], [0.16, 0.38], [0.7, 1.0], [0.9, 1.3]], fade: 0.25 },
      dash: { clip: 'mag_blink', keys: [[0, 0], [0.08, 0.08], [0.55, 0.55]], land: 1, fade: 0.2 },
      // a step through space (Flamestep, Rimestep, Ley Step): she is there already, landing low out of a turn
      blink: { clip: 'mag_arrive', keys: [[0, 0], [0.55, 0.62]], fadeIn: 0.001, sway: 0.1, free: 0.12, fade: 0.2, or: 'dash' },
      // (the staff comes down as the meteor does, 0.6 s after it is called)
      meteor: { clip: 'mag_call', wind: [0, 0.3], release: [[0, 0.3], [0.44, 0.41], [0.55, 0.48], [0.6, 0.54], [0.9, 0.85], [1.35, 1.29]], keys: [[0, 0], [0.24, 0.3], [0.44, 0.41], [0.55, 0.48], [0.6, 0.54], [0.9, 0.85], [1.35, 1.29]], sway: 0.1, fade: 0.3, or: 'meteorOld' },
      meteorOld: { clip: 'mag_meteor', keys: [[0, 0], [1.2, 1.2]], fade: 0.3 },
    },
    recentre: ['idle', 'hit'],
    recentreMin: 0.04,
    rootBones: ['Hip', 'Root', 'BoneRoot', 'Pelvis'],
  },
};

/**
 * Weapon models (0.38.1), made with the Tripo API as props. Each is measured once in its own
 * file (tools/models: the long axis and its ends); here it is turned so the blade (or the
 * staff's head) points along +Z from the grip at the origin, as the hand-built weapons did,
 * and sized in the same units (metres / weaponScale). side: the file's axis the guard runs along.
 */
export const WEAPON_MODELS = {
  warrior: { url: 'models/w_sword.glb', tip: [0, -0.5, 0], butt: [0, 0.5, 0], grip: 0.13, length: 1.15, side: [0, 0, 1] },
  rogue: { url: 'models/w_dagger.glb', tip: [0.158, -0.5, 0.424], butt: [-0.116, 0.479, -0.404], grip: 0.2, length: 0.55 },
  mage: { url: 'models/w_staff.glb', tip: [-0.004, 0.5, -0.014], butt: [0.001, -0.5, 0.007], grip: 0.4, length: 1.72 },
  // Weapon looks by rarity (0.48), made with Tripo; tip, butt and guard measured by tools/models/calib.mjs
  warrior_edric: { url: 'models/w_edric.glb', tip: [-0.03, -0.433, 0.493], butt: [0.02, 0.399, -0.501], grip: 0.13, length: 1.2, side: [-0.647, 0.6, 0.47] },
  warrior_fine: { url: 'models/w_sword_fine.glb', tip: [0, -0.5, 0], butt: [0, 0.5, 0], grip: 0.13, length: 1.15, side: [0, 0, 1] },
  warrior_ancient: { url: 'models/w_sword_ancient.glb', tip: [-0.189, 0.487, -0.497], butt: [0.175, -0.496, 0.491], grip: 0.13, length: 1.15, side: [-0.471, 0.532, 0.704] },
  warrior_immortal: { url: 'models/w_sword_immortal.glb', tip: [-0.313, 0.494, -0.493], butt: [0.29, -0.491, 0.488], grip: 0.13, length: 1.2, side: [-0.391, 0.519, 0.76] },
  rogue_fine: { url: 'models/w_dagger_fine.glb', tip: [0.252, -0.507, 0.445], butt: [-0.234, 0.487, -0.436], grip: 0.2, length: 0.55, side: [-0.321, 0.535, 0.781] },
  rogue_ancient: { url: 'models/w_dagger_ancient.glb', tip: [-0.065, 0.477, -0.504], butt: [0.035, -0.493, 0.468], grip: 0.2, length: 0.55, side: [-0.288, 0.663, 0.691] },
  rogue_immortal: { url: 'models/w_dagger_immortal.glb', tip: [0.415, -0.542, 0.32], butt: [-0.387, 0.48, -0.382], grip: 0.2, length: 0.58, side: [-0.209, 0.437, 0.875] },
  mender: { url: 'models/w_staff.glb', tip: [-0.004, 0.5, -0.014], butt: [0.001, -0.5, 0.007], grip: 0.4, length: 1.72, bell: true }, // the crook until it has a model of its own
  mender_spear: { url: 'models/w_staff.glb', make: dawnSpear, tip: [0, 0.5, 0], butt: [0, -0.5, 0], grip: SPEAR.grip, length: SPEAR.length }, mender_needle: { url: 'models/w_staff.glb', make: greatNeedle, tip: [0, 0.5, 0], butt: [0, -0.5, 0], grip: NEEDLE.grip, length: NEEDLE.length }, // (render/pathweapons.js)
  mage_fine: { url: 'models/w_staff_fine.glb', tip: [-0.001, 0.5, 0.003], butt: [0.001, -0.5, -0.001], grip: 0.4, length: 1.72 },
  mage_ancient: { url: 'models/w_staff_ancient.glb', tip: [0.001, 0.498, -0.005], butt: [0.001, -0.5, 0.012], grip: 0.4, length: 1.72 },
  mage_immortal: { url: 'models/w_staff_immortal.glb', tip: [-0.028, 0.486, -0.407], butt: [0.077, -0.509, 0.401], grip: 0.4, length: 1.72 },
  // (1.14) the forms' own weapons (Tripo, tools/models/roster.json w_*; measured by tools/models/calib.mjs)
  warrior_demon: { url: 'models/w_demonblade.glb', tip: [0.082, -0.493, -0.407], butt: [-0.063, 0.502, 0.394], grip: 0.12, length: 1.3, side: [-0.131, 0.61, -0.781], tint: 0xff2a1a },
  rogue_scythe: { url: 'models/w_scythe.glb', tip: [-0.004, 0.481, -0.235], butt: [0.003, -0.505, 0.131], grip: 0.3, length: 2.2, side: [0.004, 0.348, 0.937] }, // (1.16.11) the darker of the two remade scythes
  mage_firestaff: { url: 'models/w_firestaff.glb', tip: [-0.001, 0.488, -0.444], butt: [0, -0.509, 0.434], grip: 0.4, length: 1.72, side: [-0.906, 0.28, 0.319] }, // (1.16.12) the Pyromancer's own
  mage_froststaff: { url: 'models/w_froststaff.glb', tip: [0.006, 0.478, -0.517], butt: [0.008, -0.496, 0.487], grip: 0.4, length: 1.72 }, // (1.16.12) the Frostbinder's own
  // (1.19) the subclasses' own (Tripo, roster w_*; measured by tools/models/calib.mjs)
  warrior_beraxe: { url: 'models/w_beraxe.glb', tip: [-0.007, 0.568, -0.078], butt: [0.017, -0.488, 0.157], grip: 0.16, length: 1.05, side: [-0.005, 0.217, 0.976] },
  warrior_bulsword: { url: 'models/w_bulsword.glb', tip: [-0.498, 0.005, -0.257], butt: [0.499, -0.015, 0.218], grip: 0.13, length: 1.25, side: [-0.429, 0.037, 0.903] },
  rogue_asdagger: { url: 'models/w_asdagger.glb', tip: [0.345, -0.083, 0.436], butt: [-0.253, 0.489, -0.289], grip: 0.22, length: 0.62, side: [0.265, 0.851, 0.453] }, // (1.20.1) tip and butt were swapped: he held it by the blade
  rogue_katana: { url: 'models/w_katana.glb', tip: [-0.501, 0.047, 0.024], butt: [0.499, -0.029, -0.009], grip: 0.15, length: 1.4, side: [0.078, 0.992, 0.095] }, // (1.23) the Shadowdancer's, after his bossing form
  rogue_kunai: { url: 'models/w_kunai.glb', tip: [-0.118, 0.468, -0.532], butt: [0.122, -0.472, 0.473], grip: 0.2, length: 0.55, side: [-0.378, 0.629, 0.679] },
  // (1.31) the new subclasses' (Tripo, roster w_cutlass and w_leystaff; measured by tools/models/calib.mjs); the Samurai's katana is the Umbral's
  // (1.74.26) Ko Ko: "we really should improve the katana model for the samurai". Clint Bellanger's katana (CC0,
  // opengameart.org/content/katana): a curved blade, a slim grip, a round tsuba; and its saya, which sits at his hip
  // (SAMURAI_HIP sheathLook), made in the same frame so the stowed blade lies inside it. Converted by
  // tools/models/katana-cb.py. (The Umbral keeps the first katana, rogue_katana.)
  warrior_katana: { url: 'models/w_katana_cb.glb', tip: [0.5, 0, 0.068], butt: [-0.5, 0, 0.05], grip: 0.17, length: 1.3, side: [0, 0, -1] },
  warrior_saya: { url: 'models/w_saya_cb.glb', tip: [0.5, 0, 0.068], butt: [-0.5, 0, 0.05], grip: 0.17, length: 1.3, side: [0, 0, -1] },
  warrior_cutlass: { url: 'models/w_cutlass.glb', tip: [0.298, -0.562, -0.365], butt: [-0.307, 0.423, 0.423], grip: 0.16, length: 1.05, side: [0.35, 0.707, -0.614] }, // (2.126.0) Skipper Bess's, and it is a big one
  rogue_cutlass: { url: 'models/w_cutlass.glb', tip: [0.298, -0.562, -0.365], butt: [-0.307, 0.423, 0.423], grip: 0.16, length: 0.66, side: [0.35, 0.707, -0.614] }, // (1.41.1) tip and butt were the wrong way round: she held it by the blade. test/weapons.test.mjs reads every weapon's shape now, so this cannot ship again
  rogue_pistol: { url: 'models/w_pistol.glb', tip: [0.36, 0, 0], butt: [-0.06, 0, 0], grip: 0.143, length: 0.46, side: [0, 1, 0] }, // (23 Dec) the Corsair's flintlock, for her other hand: laid across the fist, the barrel along the forearm (tools/models/kit/bows.py)
  mage_leystaff: { url: 'models/w_leystaff.glb', tip: [0, 0.469, 0.4], butt: [-0.001, -0.502, -0.441], grip: 0.3, /* (1.31.3) held lower: its foot swept the thigh lifting it for Annihilation */ length: 1.72, glow: 0x9a7aff },
  mage_icesword: { url: 'models/w_icesword.glb', tip: [0.013, -0.501, 0.493], butt: [0.003, 0.467, -0.488], grip: 0.12, length: 1.2, side: [-0.357, 0.663, 0.657], glow: 0x8fdcff },
};
/**
 * (23 Dec) The bows, each a model of its own (tools/models/kit/bows.py), in place of one bent tube in seven colours. Bow
 * space, in metres: +X towards the target, +Y up, the grip at the origin; the string (makeBow) runs between (-0.19, ±0.62).
 */
export const BOW_MODELS = {
  null: 'models/w_bow.glb', edric: 'models/w_bow.glb', fine: 'models/w_bow_fine.glb', ancient: 'models/w_bow_ancient.glb', immortal: 'models/w_bow_immortal.glb',
  dragonbow: 'models/w_bow_dragon.glb', windbow: 'models/w_bow_wind.glb', grovebow: 'models/w_bow_grove.glb',
};
const weaponCache = new Map();
/** A weapon painted corner by corner (no picture): its glow lights that painting, not a flat colour over it. */
function glowOwnColours(m) {
  if (!m.vertexColors || m.map || Object.hasOwn(m, 'onBeforeCompile')) return m; // (a cloned material does not carry it over)
  m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance *= vColor.rgb;'); };
  m.customProgramCacheKey = () => 'aw-glow-own';
  return m;
}
/** A fresh copy of a bow's model (its own materials), or null. */
export function loadBow(look = null) {
  const url = BOW_MODELS[look] || BOW_MODELS.null;
  if (typeof location !== 'undefined' && location.protocol === 'file:') return Promise.resolve(null);
  if (!weaponCache.has(url)) weaponCache.set(url, trackLoad(loader.loadAsync(url), 'bow ' + (look || 'plain')).then((gltf) => warmed(gltf.scene), () => null));
  return weaponCache.get(url).then((scene) => {
    if (!scene) return null;
    const g = scene.clone(), mats = [];
    g.traverse((o) => { if (!o.isMesh) return; o.material = glowOwnColours(o.material.clone()); o.castShadow = true; mats.push(o.material); });
    g.userData.mats = mats;
    return g;
  });
}

/**
 * Weapon looks by rarity (0.48): Common to Rare carry the plain weapon; Epic and Mythic a finer one;
 * Ancient an old royal one; Immortal a radiant one of starglass. Edric's Sword is its own.
 */
export function weaponLook(item) {
  if (!item) return null;
  if (item.effect === 'edric') return 'edric';
  if (item.rarity >= 6) return 'immortal';
  if (item.rarity >= 5) return 'ancient';
  if (item.rarity >= 3) return 'fine';
  return null;
}

/** A fresh copy of a class's weapon model (its own materials, so its glow is its own), or null. */
/**
 * Where a held thing sits (0.48.1): the middle of the palm, a little past the wrist, as a point in the
 * hand bone's own space. The rigs have no finger bones, so the palm is found along the forearm's line,
 * a share of the forearm's length past the wrist (read in the bind pose, before any clip plays).
 */
export const PALM = 0.42;
export function palmOf(hand, share = PALM) {
  if (!hand) return new THREE.Vector3();
  return hand.position.clone().applyQuaternion(hand.quaternion.clone().invert()).multiplyScalar(share);
}

export function loadWeapon(cls, weaponScale = 1, look = null) {
  const key = look && WEAPON_MODELS[`${cls}_${look}`] ? `${cls}_${look}` : cls;
  const w = WEAPON_MODELS[key];
  if (!w) return Promise.resolve(null);
  if (w.bell) return Promise.resolve(bellStaff(weaponScale));
  if (w.make) return Promise.resolve(w.make(weaponScale));
  if (typeof location !== 'undefined' && location.protocol === 'file:') return Promise.resolve(null);
  if (!weaponCache.has(key)) {
    weaponCache.set(
      key,
      trackLoad(loader.loadAsync(w.url), 'weapon ' + key).then( // (1.106) held for by the loading screen
        (gltf) => warmed(gltf.scene),
        () => null,
      ),
    );
  }
  return weaponCache.get(key).then((scene) => {
    if (!scene) return null;
    const inner = scene.clone();
    const mats = [];
    inner.traverse((o) => {
      if (!o.isMesh) return;
      o.material = glowOwnColours(o.material.clone());
      o.castShadow = true;
      // (1.16.13) a weapon glow lights the weapon's own painting, not a flat colour over it (the dark scythe came
      // out a white cut-out under a pale glow)
      if (o.material.emissive && o.material.map && !o.material.emissiveMap) o.material.emissiveMap = o.material.map;
      if ((w.tint || w.glow) && o.material.emissive) {
        // (1.14) the Fiend's blade glows red through its cracks, the ice sword with its own cold light
        o.material.emissive.set(w.tint || w.glow);
        o.material.emissiveIntensity = w.tint ? 0.55 : 0.35;
        if (o.material.emissiveMap === null && o.material.map) o.material.emissiveMap = o.material.map;
        o.material.userData.own = [w.tint || w.glow, o.material.emissiveIntensity]; // (23 Dec) its own light, kept when no weapon glow is worn (renderer.js applyGlow put it out)
      }
      mats.push(o.material);
    });
    const tip = new THREE.Vector3(...w.tip), butt = new THREE.Vector3(...w.butt);
    const along = tip.clone().sub(butt);
    const grip = butt.clone().addScaledVector(along, w.grip);
    const dir = along.clone().normalize();
    const turn = new THREE.Quaternion().setFromUnitVectors(dir, new THREE.Vector3(0, 0, 1));
    if (w.side) {
      // twist about the blade so the guard lies along +X
      const side = new THREE.Vector3(...w.side).applyQuaternion(turn);
      side.z = 0;
      if (side.lengthSq() > 1e-6) turn.premultiply(new THREE.Quaternion().setFromUnitVectors(side.normalize(), new THREE.Vector3(1, 0, 0)));
    }
    inner.position.copy(grip).negate();
    const pivot = new THREE.Group();
    pivot.quaternion.copy(turn);
    pivot.scale.setScalar(w.length / weaponScale / along.length());
    pivot.add(inner);
    const group = new THREE.Group();
    group.add(pivot);
    group.userData.mats = mats;
    return group;
  });
}

/** Seconds to wait for a model before showing the hand-built one instead (a very slow connection). */
export const SLOW = 10;
/** Can rigged models load here at all? (Browsers block loading files from file://.) */
export const canLoad = () => !(typeof location !== 'undefined' && location.protocol === 'file:');

/**
 * Hide `parts` (hand-built pieces) while `promise` (a model) loads; show them again only if it comes
 * back empty, or is still not here after `slow` seconds (people: a minute, so the drawn figure is not seen). `alive()` says the view still exists.
 */
export function hideWhileLoading(parts, promise, alive = () => true, slow = SLOW) {
  if (!canLoad()) return;
  let done = false;
  for (const o of parts) o.visible = false;
  const reveal = () => {
    if (!alive()) return;
    for (const o of parts) o.visible = true;
  };
  promise.then((ok) => {
    done = true;
    if (!ok) reveal();
  });
  setTimeout(() => {
    if (!done) reveal(); // (the model, if it does turn up later, hides them again as it swaps in)
  }, slow * 1000);
}

/** Start loading models before they are needed, a few at a time (ids are RIGGED keys). */
const preloadQueue = [];
let preloading = 0, preloadWait = null, preloadLast = 0;
/**
 * (1.70.2) Ko Ko: "when i enter a new map, the early fights are laggy". Measured: the models loaded ahead of need (every
 * hero look, for friends who join) were still arriving in the first fights, each unpacked (20 to 45 ms) and its
 * pictures sent to the graphics card in the middle of a fight. Ahead-of-need loading now waits while a fight is on
 * (`calm` is set by the game); behind a loading screen it goes on as before. Models needed NOW are never held.
 */
export const preloadGate = { calm: () => true, shownAt: 0 }; // shownAt: when the last loading screen lifted (the game sets it)
export function preload(ids) {
  if (!canLoad()) return;
  for (const id of ids) if (RIGGED[id] && !cache.has(id) && !preloadQueue.includes(id)) preloadQueue.push(id);
  pump();
}
function pump() {
  // (1.106) and while anything needed now is still loading (the town's people, its buildings), so the ahead-of-need
  // models do not take the line from them (the loading screen waits for those, not for these)
  // (2.5.3) in play (no loading screen), one at a time, not in the first 10 s after a loading screen, and 1.5 s apart:
  // each is a hitch (unpacked, its pictures sent to the graphics card), so they come rarely and singly, never in a burst
  const quiet = unpackGate.rush || (performance.now() - (preloadGate.shownAt || 0) > 10000 && performance.now() - preloadLast > 1500);
  if (preloadQueue.length && ((!unpackGate.rush && (!preloadGate.calm() || !quiet)) || loadStats.started > loadStats.done)) {
    if (!preloadWait) preloadWait = setTimeout(() => { preloadWait = null; pump(); }, 700);
    return;
  }
  while (preloading < (unpackGate.rush ? 2 : 1) && preloadQueue.length) {
    const id = preloadQueue.shift();
    if (cache.has(id)) continue;
    preloading++;
    loadRigged(id, true).finally(() => {
      preloading--;
      preloadLast = performance.now();
      pump();
    });
  }
}

const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);
const cache = new Map(); // id -> Promise<template | null>
/** (2.74.0) every model that is in, and when one of it was last made: what may leave the graphics card first (trimModels). */
export const loadedModels = new Set();
const mapsOf = (m) => { const out = []; for (const k in m) { const v = m[k]; if (v && v.isTexture) out.push(v); } return out; };
const bytesOf = (t) => { const i = t.image; return i && i.width ? i.width * i.height * 4 * (t.generateMipmaps === false ? 1 : 1.33) : 0; };
/**
 * (2.74.0) The pictures and shapes of models nobody in `scene` wears, let go from the graphics card, those unused longest first, until what is left is under `budget` bytes. They stay in ordinary memory
 * and are sent again when somebody needs them. Every land visited used to stay on the card until the page was closed: half a gigabyte after five of them, and more with each. `held(texture)`: is it there?
 */
export function trimModels(scene, budget, held) {
  const inUse = new Set(), shapes = new Set(); let total = 0, freed = 0;
  scene.traverse((o) => { if (!o.isMesh && !o.isPoints) return; shapes.add(o.geometry); for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m) for (const t of mapsOf(m)) inUse.add(t); });
  const rows = [];
  for (const tpl of loadedModels) {
    const tex = new Set(), geo = new Set(); let size = 0, busy = /^hero_/.test(tpl.id);
    tpl.scene.traverse((o) => { if (!o.isMesh) return; geo.add(o.geometry); if (shapes.has(o.geometry)) busy = true; for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m) for (const t of mapsOf(m)) tex.add(t); });
    for (const t of tex) { if (inUse.has(t)) busy = true; if (held(t)) size += bytesOf(t); }
    if (size) { total += size; rows.push({ tpl, tex, geo, size, busy }); }
  }
  const had = total;
  for (const r of rows.filter((x) => !x.busy).sort((a, b) => a.tpl.usedAt - b.tpl.usedAt)) { if (total <= budget) break; for (const t of r.tex) t.dispose(); for (const g of r.geo) g.dispose(); total -= r.size; freed++; }
  return { had, now: total, freed };
}
// (1.5) the renderer's warmer (render/warm.js): a model is handed out only once its textures are up and its shaders
// built, so its first frame costs nothing. And a count of loads, for the loading screens.
let warmer = null;
export function setWarmer(fn) { warmer = fn; }
import { loadStats, trackLoad } from './loadstats.js'; // (1.106) shared with the scenery's loaders
export { loadStats };
const warmed = (obj) => (warmer && obj ? warmer(obj).then(() => obj, () => obj) : Promise.resolve(obj));

/**
 * (1.58) Unpacking a model (its clips, its gait, its body's measure) takes 20 to 110 ms of the page's one thread.
 * Several arriving together were unpacked back to back: Ko Ko's lag report showed half-second frames with the game's
 * own frame code idle. Each now waits its turn: one a frame, so a frame is drawn between any two. (`rushUnpack`: set
 * while a loading screen is up, when nobody is watching the frames and sooner is better.)
 */
let unpackChain = Promise.resolve();
export const unpackGate = { rush: false };
function unpackTurn() {
  const frame = () => new Promise((r) => (unpackGate.rush || typeof requestAnimationFrame !== 'function' ? setTimeout(r, 0) : requestAnimationFrame(() => setTimeout(r, 0))));
  const turn = unpackChain.then(frame);
  unpackChain = turn.catch(() => {});
  return turn;
}

/** Load a model once (null if it cannot be loaded here). */
export function loadRigged(id, ahead = false) { // (1.106) `ahead`: loaded before it is needed; the loading screen does not wait for it
  const spec = RIGGED[id];
  if (!spec) return Promise.resolve(null);
  if (typeof location !== 'undefined' && location.protocol === 'file:') return Promise.resolve(null); // browsers block loading files from file://
  if (!cache.has(id)) {
    const counted = (p) => (ahead ? p : trackLoad(p, id));
    cache.set(
      id,
      counted(loader
        .loadAsync(spec.url)
        .then((gltf) => unpackTurn().then(() => gltf)) // (1.58) one model unpacked a frame, never several in a row
        .then((gltf) => {
          // (1.5) how long each model holds the page (for the loading screen and the perf overlay)
          const t = typeof performance !== 'undefined' ? performance.now() : 0;
          const tpl = prepare(spec, gltf);
          if (typeof window !== 'undefined') (window.__modelMs = window.__modelMs || []).push([id, Math.round(performance.now() - t)]);
          if (tpl && /^hero_(archer|mage|rogue|ninja)$/.test(id) && !tpl.clips.greet_02 && tpl.scene.getObjectByName('Hip') && tpl.scene.getObjectByName('L_Upperarm')) {
            // (1.9) a hero model made without the emote clips borrows the warrior's, once both are here
            loadRigged('hero_warrior').then((donor) => {
              try {
                if (donor) lendClips(donor, tpl, EMOTE_CLIPS);
              } catch (err) {
                console.warn('Could not lend emote clips to', id, err && err.message);
              }
            });
          }
          if (tpl) { tpl.id = id; tpl.usedAt = typeof performance !== 'undefined' ? performance.now() : 0; loadedModels.add(tpl); }
          return warmed(tpl && tpl.scene).then(() => tpl);
        })
        .catch((err) => {
          console.warn(`Model ${id} did not load; keeping the hand-built one.`, err && err.message);
          return null;
        })),
    );
  }
  return cache.get(id);
}

/**
 * Close a hand around what it holds (0.48.1). The hero rigs have no finger bones, so the fingers
 * cannot be curled by a clip; instead the part of the hand mesh past the knuckles is bent once, at
 * load, around a cylinder under the palm (where the handle runs), the way a fist wraps a grip.
 * Done in the bind pose: the palm faces down there, so "down" is the side the fingers close to.
 */
const FIST = { knuckle: 0.42, radius: 0.3, most: 2.9 }; // knuckles at 42% of the hand; curl radius 30% of it; at most ~165°
const IDENTITY_Q = new THREE.Quaternion();
const FIST_AT = new Map(); // model url -> { hand bone name: [x, y, z] }, the middle of the fist in the bone's own space
/** (1.5.1) The middle of a closed fist (in the hand bone's own space), once its model is loaded: or null. */
export function fistOf(url, hand) { const f = FIST_AT.get(url); return f && f[hand] ? new THREE.Vector3(...f[hand].at) : null; }
function closeHands(scene, names, url) {
  const at = {};
  FIST_AT.set(url, at);
  scene.updateMatrixWorld(true);
  const v = new THREE.Vector3(), q = new THREE.Quaternion();
  scene.traverse((o) => {
    if (!o.isSkinnedMesh || !o.skeleton || !o.geometry.attributes.skinIndex) return;
    const g = o.geometry;
    if (g.userData.fists) return;
    g.userData.fists = true;
    const pos = g.attributes.position, nor = g.attributes.normal, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
    const bones = o.skeleton.bones;
    const bindInv = o.bindMatrixInverse;
    for (const name of names) {
      const bi = bones.findIndex((b) => b.name === name);
      const fi = bi < 0 ? -1 : bones.indexOf(bones[bi].parent);
      if (fi < 0) continue;
      const H = new THREE.Vector3().setFromMatrixPosition(o.skeleton.boneInverses[bi].clone().invert());
      const F = new THREE.Vector3().setFromMatrixPosition(o.skeleton.boneInverses[fi].clone().invert());
      const d = H.clone().sub(F).normalize(); // along the hand, toward the fingertips
      const list = [];
      for (let i = 0; i < pos.count; i++) {
        let w = 0;
        for (let k = 0; k < 4; k++) if (si.getComponent(i, k) === bi) w += sw.getComponent(i, k);
        if (w < 0.5) continue;
        v.fromBufferAttribute(pos, i).applyMatrix4(o.bindMatrix).sub(H);
        if (v.dot(d) > 0) list.push(i);
      }
      if (list.length < 12) continue;
      // the hand's length, and the back of the hand: up, across the hand from the palm
      let L = 0;
      for (const i of list) L = Math.max(L, v.fromBufferAttribute(pos, i).applyMatrix4(o.bindMatrix).sub(H).dot(d));
      const up = new THREE.Vector3(0, 1, 0).addScaledVector(d, -d.y).normalize();
      const axis = new THREE.Vector3().crossVectors(up, d).normalize(); // turning about it takes the fingers from d toward -up
      const t0 = L * FIST.knuckle, R = L * FIST.radius;
      const C = H.clone().addScaledVector(d, t0).addScaledVector(up, -R);
      const toBone = o.skeleton.boneInverses[bi];
      at[name] = {
        at: C.clone().applyMatrix4(toBone).toArray(), // what is held goes through here
        hole: axis.clone().transformDirection(toBone).toArray(), // ...and runs this way through the fist
        along: d.clone().transformDirection(toBone).toArray(), // the hand's own line, from the wrist
      };
      for (const i of list) {
        const p = v.fromBufferAttribute(pos, i).applyMatrix4(o.bindMatrix).sub(H);
        const t = p.dot(d);
        if (t <= t0) continue;
        const y = p.dot(up);
        const side = p.clone().addScaledVector(d, -t).addScaledVector(up, -y);
        const th = Math.min(FIST.most, (t - t0) / R);
        const rho = R + y;
        const out = C.clone().add(side).addScaledVector(d, rho * Math.sin(th)).addScaledVector(up, rho * Math.cos(th)).applyMatrix4(bindInv);
        pos.setXYZ(i, out.x, out.y, out.z);
        if (nor) {
          q.setFromAxisAngle(axis, th);
          const n = new THREE.Vector3().fromBufferAttribute(nor, i).transformDirection(o.bindMatrix).applyQuaternion(q).transformDirection(bindInv);
          nor.setXYZ(i, n.x, n.y, n.z);
        }
      }
      pos.needsUpdate = true;
      if (nor) nor.needsUpdate = true;
    }
    g.computeBoundingBox();
    g.computeBoundingSphere();
  });
}

/** One-time work on a loaded model: size, clips cut and cleaned, shared things marked. */
function prepare(spec, gltf) {
  const scene = gltf.scene;
  const grips = [spec.hand, spec.offhand, spec.bow && spec.bow.drawHand].filter(Boolean);
  if (spec.fists !== false && grips.length) closeHands(scene, grips, spec.url); // hands close around what they hold
  const box = new THREE.Box3().setFromObject(scene);
  const scale = spec.height / Math.max(0.01, box.max.y - box.min.y);
  scene.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
      // (1.5.1) skinned bounds do not follow the animation, so they were never culled: every body was drawn (and drawn
      // again into the shadows) wherever it was, behind you or a field away. Now each has a sphere from its rest pose,
      // made twice as wide (room for a swing, a crouch, a fall), and is culled like anything else. Copies share it.
      if (o.isSkinnedMesh) {
        o.computeBoundingSphere();
        o.boundingSphere.radius *= 2;
        o.frustumCulled = true;
      } else o.frustumCulled = false;
      o.geometry.userData.keep = true; // shared by every copy
      const m = o.material;
      if (m && m.map) m.map.userData.keep = true;
    }
  });
  const clips = {};
  for (const c of gltf.animations) clips[c.name] = c;
  const h = box.max.y - box.min.y;
  if (clips[spec.run]) stripDrift(clips[spec.run], spec.rootBones);
  if (clips[spec.walk || 'gait_Walk']) stripDrift(clips[spec.walk || 'gait_Walk'], spec.rootBones); // (0.95) the walk stays where the body is
  if (spec.recentre === '*') {
    // (0.54.7) creatures: any clip that walks itself away (a Tripo walk with its travel left in) is put back
    // in place, so the body stays on its hitbox. A fall keeps its own stagger back.
    for (const name in clips) {
      if (name === 'fall' || /Death|Knockback|LayToIdle/.test(name)) continue; // (0.99.26) falling down keeps its own drop to the ground
      if (travel(clips[name], spec.rootBones, scene) > 0.1 * h) stripDrift(clips[name], spec.rootBones);
      recentre(clips[name], spec.rootBones, scene, spec.recentreMin ?? 0.15, h);
    }
  } else for (const name of spec.recentre || [spec.run]) if (clips[name]) recentre(clips[name], spec.rootBones, scene, spec.recentreMin ?? 0.15, h);
  // (2.15.4) Ko Ko: "berserker's q displaces the model from the hitbox (the circle ring), which it should never do". A hero's
  // skill and attack clips (Bloodletter's spinning step into the overhead cut, and the like) carried the hips away across
  // the ground; the game moves the hero itself. Every one of them is held over its own ground ring now.
  if (spec.hand && spec.moves) {
    const pinned = new Set();
    for (const k in spec.moves) { const c = spec.moves[k] && spec.moves[k].clip; if (c && clips[c] && !pinned.has(c)) { pinned.add(c); pinRoot(clips[c], spec.rootBones, scene, (spec.moves[k].sway || 0) * h); } }
    const at = spec.attack && spec.attack.clip;
    if (at && clips[at] && !pinned.has(at)) pinRoot(clips[at], spec.rootBones, scene);
  }
  const cuts = spec.cuts && spec.cuts.every((a) => clips[a.clip]) ? spec.cuts : null; // (a body with the newer cuts)
  (cuts || spec.attacks || []).forEach((a, i) => {
    if (clips[a.clip]) clips[`__attack${i}`] = THREE.AnimationUtils.subclip(clips[a.clip], a.clip, Math.round(a.from * 30), Math.round(a.to * 30), 30);
  });
  // (1.1.4) clips that stand their feet in the ground (Tripo's often do, by a few per cent of the body): lifted so the
  // lowest foot over the clip is on the ground (falls, rolls and the like go down on purpose and are left)
  // (creatures stand with their model's origin on the ground; the rest on their rest pose's lowest point)
  for (const name in clips) if (!/fall|death|defeat|die|lay|roll|knock|kneel|sit|crouch|dodge|slide|lunge|land|jump/i.test(name)) groundClip(scene, clips[name], h, spec.recentre === '*' ? 0 : box.min.y);
    // (1.1.4) a generated gait (tools/models/gait.mjs): how fast each one's planted feet go back, so it is played at
  // exactly the speed the body moves (nothing slides)
  const gait = {};
  for (const name of ['walk', 'trot']) if (clips[name] && clips.trot) gait[name] = stepSpeed(scene, clips[name]);
  // (1.1.4) any other creature's walk: its own step speed too (a walk played too slowly glides; too fast, skids)
  const walkName = Object.keys(clips).find((n) => /^walk|^gait_walk|^run$/i.test(n));
  const step = !gait.walk && spec.recentre === '*' && walkName ? stepSpeed(scene, clips[walkName]) : 0;
  // (1.1.5) and its run, if it has one besides (played instead of the walk when it goes fast)
  const runStep = !gait.walk && spec.recentre === '*' && walkName && !/^run$/i.test(walkName) && clips.run ? stepSpeed(scene, clips.run) : 0;
  if (spec.attack && spec.attack.cycle && clips[spec.attack.clip]) clips.__attack = clips[spec.attack.clip];
  else if (spec.attack && clips[spec.attack.clip]) {
    const src = clips[spec.attack.clip];
    const fps = 30;
    clips.__attack = THREE.AnimationUtils.subclip(src, 'attack', Math.round(spec.attack.from * fps), Math.round(spec.attack.to * fps), fps);
  }
  return { cuts, spec, scene, scale, clips, gait: gait.walk ? gait : null, step, runStep };
}

/** (1.1.4) The leaf bones of legs and feet (by their names), which touch the ground. */
function feetOf(scene) {
  const feet = [];
  scene.traverse((o) => { if (o.isBone && !o.children.some((c) => c.isBone) && /(leg|limb|foot|toe|ankle|calf|shin)/i.test(o.name) && !/arm|hand|finger|0_(left|right)_limb/i.test(o.name)) feet.push(o); });
  // (a four-legged rig's front legs are its 0_ limbs: counted when there are no others)
  if (!feet.length) scene.traverse((o) => { if (o.isBone && !o.children.some((c) => c.isBone) && /limb/i.test(o.name)) feet.push(o); });
  return feet;
}

/**
 * (1.1.4) Keep a clip's feet out of the ground: at each key of the hips' (or root's) position track, the lowest
 * foot is found, and where it is below `ground` the body is raised by that much at that key (in its parent's space).
 * A clip that never goes below is left exactly as it was. Only when it sinks by more than 1.5% of the height `h`.
 */
function groundClip(scene, clip, h, ground = 0) {
  const feet = feetOf(scene);
  if (!feet.length) return;
  // the highest bone that moves the whole body (the first with a position track, from the top down)
  let carrier = null;
  const tracks = new Map(clip.tracks.filter((t) => t.name.endsWith('.position')).map((t) => [t.name.slice(0, -9), t]));
  scene.traverse((o) => { if (!carrier && o.isBone && tracks.has(o.name) && feet.some((f) => isAbove(o, f))) carrier = o; });
  if (!carrier) return;
  const track = tracks.get(carrier.name);
  const saved = [];
  scene.traverse((o) => { if (o.isBone) saved.push([o, o.position.clone(), o.quaternion.clone(), o.scale.clone()]); });
  const mixer = new THREE.AnimationMixer(scene);
  const act = mixer.clipAction(clip);
  act.play();
  const v = new THREE.Vector3(), pw = new THREE.Vector3(), pq = new THREE.Quaternion(), ps = new THREE.Vector3();
  const lifts = [];
  let worst = 0;
  for (let k = 0; k < track.times.length; k++) {
    act.time = Math.min(clip.duration - 1e-4, track.times[k]);
    mixer.update(0);
    scene.updateMatrixWorld(true);
    let low = Infinity;
    for (const f of feet) low = Math.min(low, f.getWorldPosition(v).y);
    const sink = ground - low;
    worst = Math.max(worst, sink);
    if (sink > 0.004 * h) {
      carrier.parent.matrixWorld.decompose(pw, pq, ps);
      lifts.push([k, new THREE.Vector3(0, sink, 0).applyQuaternion(pq.invert()).divide(ps)]);
    }
  }
  act.stop();
  mixer.uncacheRoot(scene);
  for (const [o, p, q, sc] of saved) { o.position.copy(p); o.quaternion.copy(q); o.scale.copy(sc); }
  scene.updateMatrixWorld(true);
  if (!(worst > 0.015 * h)) return;
  const val = track.values;
  for (const [k, d] of lifts) { val[k * 3] += d.x; val[k * 3 + 1] += d.y; val[k * 3 + 2] += d.z; }
}
const isAbove = (a, b) => { for (let p = b.parent; p; p = p.parent) if (p === a) return true; return false; };

/**
 * (1.1.4) How fast a walk's planted feet move back under the body (scene units a second): at each moment the lowest
 * foot (a leaf bone of a leg) is the one on the ground, and its speed along the ground is the walk's own speed. The
 * median over the cycle (a foot changing over is not counted). The scene is left as it was.
 */
export function stepSpeed(scene, clip) {
  const feet = [], saved = [];
  scene.traverse((o) => {
    if (!o.isBone) return;
    saved.push([o, o.position.clone(), o.quaternion.clone(), o.scale.clone()]);
    if (!o.children.some((c) => c.isBone) && !/head|tail|jaw|ear|eye/i.test(o.name)) feet.push(o);
  });
  if (!feet.length) return 0;
  const mixer = new THREE.AnimationMixer(scene);
  const act = mixer.clipAction(clip);
  act.play();
  const n = 60, dt = clip.duration / n, v = new THREE.Vector3(), speeds = [];
  let last = null;
  for (let i = 0; i <= n; i++) {
    act.time = i * dt;
    mixer.update(0);
    scene.updateMatrixWorld(true);
    let low = null, lowY = Infinity;
    for (const f of feet) { f.getWorldPosition(v); if (v.y < lowY) { lowY = v.y; low = { f, x: v.x, z: v.z }; } }
    if (last && last.f === low.f) speeds.push(Math.hypot(low.x - last.x, low.z - last.z) / dt);
    last = low;
  }
  act.stop();
  mixer.uncacheRoot(scene);
  for (const [o, p, q, s] of saved) { o.position.copy(p); o.quaternion.copy(q); o.scale.copy(s); }
  scene.updateMatrixWorld(true);
  speeds.sort((a, b) => a - b);
  return speeds.length ? speeds[Math.floor(speeds.length / 2)] : 0;
}

/** How far a clip's root bone travels across the ground from its first frame to its last, in world units. */
function travel(clip, rootBones, scene) {
  scene.updateMatrixWorld(true);
  let most = 0;
  for (const t of clip.tracks) {
    const [bone, prop] = t.name.split('.');
    if (prop !== 'position' || !rootBones.includes(bone)) continue;
    const node = scene.getObjectByName(bone);
    if (!node) continue;
    const pm = node.parent.matrixWorld;
    const v = t.values, n = v.length / 3;
    const a = new THREE.Vector3().fromArray(v, 0).applyMatrix4(pm), b = new THREE.Vector3().fromArray(v, (n - 1) * 3).applyMatrix4(pm);
    most = Math.max(most, Math.hypot(b.x - a.x, b.z - a.z));
  }
  return most;
}

/** Remove forward travel from a run cycle, keeping its bob and sway (the game moves the character). */
function stripDrift(clip, rootBones) {
  for (const t of clip.tracks) {
    const [bone, prop] = t.name.split('.');
    if (prop !== 'position' || !rootBones.includes(bone)) continue;
    const v = t.values;
    const n = v.length / 3;
    if (n < 2) continue;
    const dx = v[(n - 1) * 3] - v[0], dy = v[(n - 1) * 3 + 1] - v[1], dz = v[(n - 1) * 3 + 2] - v[2];
    const len = Math.hypot(dx, dy, dz);
    if (len < 1e-4) continue;
    const ux = dx / len, uy = dy / len, uz = dz / len;
    for (let i = 0; i < n; i++) {
      const ox = v[i * 3] - v[0], oy = v[i * 3 + 1] - v[1], oz = v[i * 3 + 2] - v[2];
      const along = ox * ux + oy * uy + oz * uz;
      v[i * 3] -= along * ux;
      v[i * 3 + 1] -= along * uy;
      v[i * 3 + 2] -= along * uz;
    }
  }
}

/**
 * Some "in place" clips sit off to one side of where the character stands (a Tripo run had its
 * hips over half a body-height forward, the Archer's idle stands a step to her left). Move the
 * hips back over the rest pose's spot, across the ground only (the bob and a lower stance stay),
 * when they are more than minFrac of the model's height away from it.
 */
/** (2.15.4) Hold a clip's root over its rest place: the hips may rise, fall and turn, never travel across the ground. */
function pinRoot(clip, rootBones, scene, slack = 0) { // slack: how far (scene units) the weight may still shift over planted feet
  scene.updateMatrixWorld(true);
  for (const t of clip.tracks) {
    const [bone, prop] = t.name.split('.');
    if (prop !== 'position' || !rootBones.includes(bone)) continue;
    const node = scene.getObjectByName(bone);
    if (!node) continue;
    const pm = node.parent.matrixWorld, pmInv = pm.clone().invert();
    const rest = node.position.clone().applyMatrix4(pm);
    const v = t.values, n = v.length / 3, p = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      p.fromArray(v, i * 3).applyMatrix4(pm);
      const ox = p.x - rest.x, oz = p.z - rest.z, off = Math.hypot(ox, oz), k = slack > 0 && off > 1e-9 ? Math.min(1, slack / off) : 0;
      p.x = rest.x + ox * k; p.z = rest.z + oz * k;
      p.applyMatrix4(pmInv).toArray(v, i * 3);
    }
  }
}

function recentre(clip, rootBones, scene, minFrac = 0.15, height = 1) {
  scene.updateMatrixWorld(true);
  for (const t of clip.tracks) {
    const [bone, prop] = t.name.split('.');
    if (prop !== 'position' || !rootBones.includes(bone)) continue;
    const node = scene.getObjectByName(bone);
    if (!node) continue;
    const pm = node.parent.matrixWorld;
    const pmInv = pm.clone().invert();
    const rest = node.position.clone().applyMatrix4(pm);
    const v = t.values;
    const n = v.length / 3;
    const p = new THREE.Vector3();
    const mean = new THREE.Vector3();
    for (let i = 0; i < n; i++) mean.add(p.fromArray(v, i * 3).applyMatrix4(pm).divideScalar(n));
    const dx = rest.x - mean.x, dz = rest.z - mean.z;
    if (Math.hypot(dx, dz) < minFrac * height) continue;
    for (let i = 0; i < n; i++) {
      p.fromArray(v, i * 3).applyMatrix4(pm);
      p.x += dx;
      p.z += dz;
      p.applyMatrix4(pmInv).toArray(v, i * 3);
    }
  }
}

const READY_FOR = 3.5; // seconds a hero stays on guard after his last blow, standing

/**
 * A copy of a loaded model with its own animation player. state() picks the clip each frame:
 * { dead, attackStart (true on the frame an attack begins), attackDur, moving, speed }.
 */
export function instantiate(tpl) {
  const { spec, clips } = tpl;
  tpl.usedAt = typeof performance !== 'undefined' ? performance.now() : 0; // (2.74.0)
  const root = SkeletonUtils.clone(tpl.scene);
  const mats = [];
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.material = addRim(o.material.clone(), 0x9fb8ff, 0.3);
    mats.push(o.material);
  });
  const holder = new THREE.Group();
  holder.rotation.y = spec.turn || 0;
  holder.scale.setScalar(tpl.scale);
  holder.add(root);
  const mixer = new THREE.AnimationMixer(root);
  const act = (name, once) => {
    const c = clips[name];
    if (!c) return null;
    const a = mixer.clipAction(c);
    if (once) {
      a.setLoop(THREE.LoopOnce, 1);
      a.clampWhenFinished = true;
    }
    return a;
  };
  const actions = { idle: act(spec.idle) || act('idle'), run: act(clips.gait_Run ? 'gait_Run' : spec.run) /* (2.126.2) one made for this body, whose feet hold the ground (tools/gait) */, walk: act(spec.walk || 'gait_Walk'), attack: act('__attack', true), death: act(spec.death, true), hit: act(spec.hit, true) }; // (0.96.1) a walk made for each model: feet planted by IK, arms from its own idle; a man's and a woman's gait (tools/gait)
  actions.ready = spec.ready ? act(spec.ready) : null; // on guard, a few seconds after a blow (tools/models/ready-moves.js); a body without it goes straight to its idle
  let sinceBlow = 99;
  // alternating basic attacks (spec.attacks), in place of the single one
  const cuts = tpl.cuts || null;
  const combo = (cuts || spec.attacks || []).map((_, i) => act(`__attack${i}`, true)).filter(Boolean);
  let comboAt = 0;
  let sinceAttack = 99;
  if (combo.length) actions.attack = combo[0];
  // Skill moves and the spin pose are posed by hand each frame (time set, not played).
  const moves = {};
  for (const [k, m] of Object.entries(spec.moves || {})) {
    const a = act(m.clip, true);
    if (a) moves[k] = { ...m, action: a };
  }
  // (1.41.1) a skill whose move this body has no clip for borrows the nearest it has (MOVE_FALLBACK): until now it
  // simply stood still (Ko Ko: "many skills no animation"): a Mage had no 'line' or 'nova', a Rogue no 'line' or 'cone'
  for (const [k, m] of Object.entries(spec.moves || {})) if (!moves[k] && m.or && moves[m.or]) moves[k] = moves[m.or]; // (first its own stand-in, so a body without a new clip keeps its old move)
  for (const k of Object.keys(MOVE_FALLBACK)) if (!moves[k]) { const to = MOVE_FALLBACK[k].find((n) => moves[n]); if (to) moves[k] = moves[to]; }
  // (1.79) a move whose clip this body lacks borrows the one it names (or), so a newer move never leaves an older body still
  for (const [k, m] of Object.entries(spec.moves || {})) if (!moves[k] && m.or && moves[m.or]) moves[k] = moves[m.or];
  if (spec.spin) {
    actions.spin = act(spec.spin.clip);
    if (actions.spin) actions.spin.timeScale = 0;
  }
  const library = Object.values(actions).concat(Object.values(moves).map((m) => m.action), combo).filter((a) => a && spec.libraryGrip && spec.libraryGrip.test(a.getClip().name));
  /** A held thing's ends along its own length, measured once (again for another look). */
  const spanOf = (h) => {
    const key = h.obj.children[0] && h.obj.children[0].uuid;
    if (!h.span || h.span.key !== key) {
      const bb = new THREE.Box3(), invO = h.obj.updateMatrixWorld(true) || new THREE.Matrix4().copy(h.obj.matrixWorld).invert();
      h.obj.traverse((o) => { if (o.isMesh) { o.geometry.computeBoundingBox(); bb.union(o.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(invO, o.matrixWorld))); } });
      h.span = { key, z0: bb.min.z, z1: bb.max.z };
    }
    return h.span;
  };
  const fellDir = new THREE.Vector3();
  const staffLed = spec.staffDir ? [...new Set(Object.values(moves).map((m) => m.action).concat(combo, actions.ready || []))].filter((a) => spec.staffDir[a.getClip().name]).map((a) => [a, spec.staffDir[a.getClip().name]]) : [], ledDir = new THREE.Vector3();
  const liftAt = { value: new THREE.Vector2() }; let liftTick = 0; // (1.52.1)
  let move = null; // { def, t, keys, stop, end }
  let endFade = 0; // how slowly to leave the move that just ended
  let current = null;
  let attackLeft = 0;
  let attackLen = 0;
  let freeAt = -1; // walking off may cut an attack's follow-through short once this much of it is left
  let hitLeft = 0;
  let slash = 0; // how strongly the blade trails light (0..1)
  // (2.27) Does this clip still shape the pose? A move is posed by hand, its clip at no speed, which three.js calls not running: the moment it
  // ended, its grip was dropped whole while its pose was still fading, and the sword jumped a quarter turn in one picture (every Cleave).
  const playing = (a) => a === current || (a.enabled && a.isScheduled());
  let weapon = null;
  let bladeLen = 1;
  let buttLen = 0; // (1.16.11) how far the weapon reaches behind the hand (a scythe's long shaft)
  const clrA = new THREE.Vector3(), clrB = new THREE.Vector3(), clrD = new THREE.Vector3(), clrQ = new THREE.Quaternion();
  const held = []; // other things in hand: { obj, hand, mode: 'blade' | 'staff', grip }
  // The grip that points a blade (+Z) forward from a fist, for a hand: worked out from the bind
  // pose (a T-pose: the thumb up, so a held blade points forward). Library clips assume it.
  root.updateMatrixWorld(true);
  const rootInv0 = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const forwardGrip = (h) => {
    const q = new THREE.Quaternion();
    new THREE.Matrix4().multiplyMatrices(rootInv0, h.matrixWorld).decompose(new THREE.Vector3(), q, new THREE.Vector3());
    return new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0).applyQuaternion(q.invert()).normalize());
  };
  const tmpM = new THREE.Matrix4(), tmpP = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), tmpS = new THREE.Vector3();
  const xAxis = new THREE.Vector3(1, 0, 0);
  const zAxis = new THREE.Vector3(0, 0, 1);
  const staffA = new THREE.Vector3(), staffB = new THREE.Vector3(), staffUp = new THREE.Vector3();
  const tripoGrip = new THREE.Quaternion().setFromAxisAngle(xAxis, spec.gripTilt || 0);
  const libraryGrip = spec.hand && root.getObjectByName(spec.hand) ? forwardGrip(root.getObjectByName(spec.hand)) : new THREE.Quaternion();
  const gripQ = new THREE.Quaternion();
  const trailQ = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...(spec.trail || [0, -1, 0])).normalize());
  const carry = (v) => (v ? new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...v).normalize()) : null);
  const pointQ = spec.weaponLook === 'spear' ? new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0.04, 0.02).normalize()) : null; // (2.112.0) straight ahead
  const walkMainQ = spec.walkCarry ? carry(spec.walkCarry.main) : null, walkOffQ = spec.walkCarry ? carry(spec.walkCarry.off) : null;
  // (0.97) Put away while walking (spec.stow): each place as a bone and a pose in that bone's own space, read
  // from the bind pose, so it rides the hips or the back as they move.
  const fistAt = FIST_AT.get(spec.url) || {};
  const gripAt = (h) => (fistAt[h.name] ? new THREE.Vector3(...fistAt[h.name].at) : palmOf(h, spec.palm)); // in the fist (or the palm)
  const stows = {};
  for (const [k, def] of Object.entries(spec.stow || {})) {
    if (!def || !def.bone) continue;
    const bone = root.getObjectByName(def.bone);
    if (!bone) continue;
    const bp = new THREE.Vector3(), bq = new THREE.Quaternion();
    new THREE.Matrix4().multiplyMatrices(rootInv0, bone.matrixWorld).decompose(bp, bq, new THREE.Vector3());
    const bqi = bq.clone().invert();
    const along = new THREE.Vector3(...def.dir).normalize();
    const flat = new THREE.Vector3(...(def.flat || [1, 0, 0]));
    flat.addScaledVector(along, -flat.dot(along)).normalize();
    const basis = new THREE.Matrix4();
    // a blade or staff runs along its +Z (guard along +X); the bow along its +Y, its belly to +X
    if (def.bow) basis.makeBasis(flat, along, new THREE.Vector3().crossVectors(flat, along));
    else basis.makeBasis(flat, new THREE.Vector3().crossVectors(along, flat), along);
    const q = new THREE.Quaternion().setFromRotationMatrix(basis);
    const atM = new THREE.Vector3(...def.at).multiplyScalar(1 / tpl.scale);
    const handBone = root.getObjectByName(k === 'off' ? spec.offhand : spec.hand);
    let reach = null; // a back carry is reached over the shoulder, not at the grip
    if (def.reach) {
      const rb = root.getObjectByName(def.reach.bone);
      if (rb) {
        const rq = new THREE.Quaternion();
        new THREE.Matrix4().multiplyMatrices(rootInv0, rb.matrixWorld).decompose(new THREE.Vector3(), rq, new THREE.Vector3());
        reach = { bone: rb, at: new THREE.Vector3(...def.reach.at).multiplyScalar(1 / tpl.scale).applyQuaternion(rq.invert()), pos: new THREE.Vector3() };
      }
    }
    // (1.74.26) the keyed paths home, each pose taken from its own bone as the stow is
    const paths = {};
    for (const [pn, P] of Object.entries(def.paths || {})) {
      const keys = [];
      for (const K of P.keys) {
        if (K.home) { keys.push({ f: K.f, home: true, click: !!K.click, pos: new THREE.Vector3(), quat: new THREE.Quaternion() }); continue; }
        const kb = root.getObjectByName(K.bone);
        if (!kb) { keys.length = 0; break; }
        const kq0 = new THREE.Quaternion();
        new THREE.Matrix4().multiplyMatrices(rootInv0, kb.matrixWorld).decompose(new THREE.Vector3(), kq0, new THREE.Vector3());
        const kqi = kq0.clone().invert();
        const kAlong = new THREE.Vector3(...K.dir).normalize(), kFlat = new THREE.Vector3(...(K.flat || [1, 0, 0]));
        kFlat.addScaledVector(kAlong, -kFlat.dot(kAlong)).normalize();
        const kq = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(kFlat, new THREE.Vector3().crossVectors(kAlong, kFlat), kAlong));
        keys.push({ f: K.f, bone: kb, at: new THREE.Vector3(...K.at).multiplyScalar(1 / tpl.scale).applyQuaternion(kqi), q: kqi.clone().multiply(kq), click: !!K.click, pos: new THREE.Vector3(), quat: new THREE.Quaternion() });
      }
      if (keys.length && keys[keys.length - 1].home) paths[pn] = { time: P.time, noto: P.noto || 'hip', along: P.along != null ? P.along / tpl.scale : null, shine: P.shine != null ? P.shine / tpl.scale : null, keys, homeF: keys[keys.length - 1].f };
    }
    const notoHand = def.noto && root.getObjectByName(def.noto.hand);
    const noto = notoHand ? { hand: notoHand, palm: gripAt(notoHand), along: def.noto.at / tpl.scale } : null; // (1.74.24)
    stows[k] = { bone, hang: !!def.hang, bqi, atM, qM: q, at: atM.clone().applyQuaternion(bqi), q: bqi.clone().multiply(q), pos: new THREE.Vector3(), quat: new THREE.Quaternion(), hand: handBone, palm: handBone ? gripAt(handBone) : null, slide: (def.slide || 0.3) / tpl.scale, reach, noto, paths, path: null, pathP: new THREE.Vector3(), pathQ: new THREE.Quaternion() };
  }
  const stowM = new THREE.Matrix4(), stowP = new THREE.Vector3(), stowQ = new THREE.Quaternion(), stowS = new THREE.Vector3(), stowF = new THREE.Vector3(), stowY = new THREE.Quaternion();
  const Y_AXIS = new THREE.Vector3(0, 1, 0);
  const placeStows = (inv) => {
    for (const st of Object.values(stows)) {
      if (st.reach) {
        stowM.multiplyMatrices(inv, st.reach.bone.matrixWorld).decompose(stowP, stowQ, stowS);
        st.reach.pos.copy(st.reach.at).applyQuaternion(stowQ).add(stowP);
      }
      stowM.multiplyMatrices(inv, st.bone.matrixWorld).decompose(stowP, stowQ, stowS);
      if (st.hang) {
        // on a belt it hangs: it turns with the hips, but does not lean or tip with them
        stowF.set(1, 0, 0).applyQuaternion(stowQ.multiply(st.bqi));
        stowY.setFromAxisAngle(Y_AXIS, Math.atan2(-stowF.z, stowF.x));
        st.pos.copy(st.atM).applyQuaternion(stowY).add(stowP);
        st.quat.copy(stowY).multiply(st.qM);
        continue;
      }
      st.pos.copy(st.at).applyQuaternion(stowQ).add(stowP);
      st.quat.copy(stowQ).multiply(st.q);
    }
  };
  // a scabbard fitted to whatever is in it (made again when the weapon's look changes)
  const sheaths = {};
  const sheathFor = (k, obj) => {
    if (spec.stow && spec.stow.sheathLook && stows[k] && k === 'main') {
      // (1.74.26) a scabbard that is a model of its own (the Samurai's saya), in the weapon's own frame, always at the hip
      const sh = sheaths[k];
      if (sh) return sh.group;
      if (!sheathLoading) {
        sheathLoading = true;
        loadWeapon(spec.weaponCls || 'warrior', (spec.weaponScale || 1), spec.stow.sheathLook).then((made) => {
          if (!made) return;
          const group = new THREE.Group();
          group.add(made); // (sized as the blade is: sheathFor's caller gives it the weapon's own scale each frame)
          root.add(group);
          sheaths[k] = { key: 'model', group };
        });
      }
      return null;
    }
    if (!spec.stow || !spec.stow.sheath || !stows[k] || !obj || (k === 'off' && spec.offLook)) return null; // (a pistol goes through the belt, not into a sheath)
    let first = null;
    obj.traverse((o) => { if (!first && o.isMesh) first = o; });
    if (!first) return null;
    const sh = sheaths[k];
    if (sh && sh.key === first.uuid) return sh.group;
    if (sh) { root.remove(sh.group); sh.group.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); }
    const group = makeSheath(obj);
    if (!group) return null;
    root.add(group);
    sheaths[k] = { key: first.uuid, group };
    return group;
  };
  const putAway = (obj, k) => {
    obj.position.copy(stows[k].pos);
    obj.quaternion.copy(stows[k].quat);
  };
  // (0.97.1) Sheathing: after a blow or a skill, walking, the hand takes the weapon to its place. It turns
  // the weapon to the scabbard's line on the way (or lifts it over the shoulder), slides it home, lets go,
  // and the arm goes back to the walk. Drawing is instant (the blow needs it).
  const SH_TURN = 0.4, SH_HOME = 0.66; // shares of the time: turned by, home by
  const sheathing = {}; // stow key -> seconds since it began
  // (1.13.8) and drawing: the same, run backwards (the hand goes to the scabbard, draws, and comes back): it was instant
  const drawing = {}; // stow key -> seconds since it began
  let drawT = 0.4;
  let wasStowed = null;
  const ikRest = [];
  const shSmooth = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  const ikS = new THREE.Vector3(), ikE = new THREE.Vector3(), ikW = new THREE.Vector3(), ikT = new THREE.Vector3(), ikP = new THREE.Vector3(), ikD = new THREE.Vector3(), ikE2 = new THREE.Vector3();
  const ikQ = new THREE.Quaternion(), ikPW = new THREE.Quaternion(), ikBW = new THREE.Quaternion();
  const turnBone = (bone, from, to, w) => {
    // turn a bone (in the world) so the direction `from` lies along `to`, by share w
    ikQ.setFromUnitVectors(from.normalize(), to.normalize());
    bone.getWorldQuaternion(ikBW);
    bone.parent.getWorldQuaternion(ikPW);
    ikBW.premultiply(ikQ).premultiply(ikPW.invert());
    bone.quaternion.slerp(ikBW, w);
    bone.updateWorldMatrix(false, true);
  };
  // two-bone reach: the palm to targetW (world), the elbow staying on the side the walk had it
  const reachArm = (st, targetW, w, poleW = null) => {
    const hand = st.hand, fore = hand && hand.parent, upper = fore && fore.parent;
    if (!upper || w <= 0.001) return;
    ikRest.push([upper, upper.quaternion.clone()], [fore, fore.quaternion.clone()]);
    upper.updateWorldMatrix(true, true);
    upper.getWorldPosition(ikS); fore.getWorldPosition(ikE); hand.getWorldPosition(ikW);
    ikP.copy(st.palm).applyMatrix4(hand.matrixWorld).sub(ikW); // palm from wrist, as it is now
    ikT.copy(targetW).sub(ikP);
    const a = ikE.distanceTo(ikS), b = ikW.distanceTo(ikE);
    ikD.copy(ikT).sub(ikS);
    const d = Math.min(Math.max(ikD.length(), 1e-4), (a + b) * 0.999);
    ikD.normalize();
    const pole = poleW ? poleW.clone() : ikE.clone().sub(ikS);
    pole.addScaledVector(ikD, -pole.dot(ikD));
    if (pole.lengthSq() < 1e-8) pole.set(0, -1, 0);
    pole.normalize();
    const cosA = Math.min(1, Math.max(-1, (a * a + d * d - b * b) / (2 * a * d)));
    ikE2.copy(ikS).addScaledVector(ikD, a * cosA).addScaledVector(pole, a * Math.sqrt(1 - cosA * cosA));
    turnBone(upper, ikE.clone().sub(ikS), ikE2.clone().sub(ikS), w);
    fore.getWorldPosition(ikE); hand.getWorldPosition(ikW);
    turnBone(fore, ikW.clone().sub(ikE), ikT.clone().sub(ikE), w);
  };
  // The emotes acted with the whole body (emotemoves.js), posed on this body's own skeleton as they are first played, thirty pictures a
  // second, and kept for every copy of it: at most one pose worked out a frame, none once it has gone round.
  const EMO_FPS = 30, emoBones = [], emoRest = [], emoNow = new Map(), emoFrom = new Map(), emoHip = new THREE.Vector3(), emoHipFrom = new THREE.Vector3(), emoHipRest = new THREE.Vector3(), emoQ = new THREE.Quaternion(), emoQ2 = new THREE.Quaternion(), emoP = new THREE.Vector3();
  let emoId = null, emoT = 0, emoW = 0, emoK = 1, emoSaved = false;
  const emoteOf = (name) => { const id = name === 'ual_Dance_Loop' ? 'dance' : name && name.startsWith('posed:') ? name.slice(6) : null; return id && EMOTE_MOVES[id] && tpl.emo !== false ? id : null; };
  // (2.66.0) on the lengths of the body it wears (articulation.js fitSkeleton): a clap worked out for shorter arms missed its own hands
  let worn = null; const fitted = () => (worn && worn.userData.fit ? worn : null); // the body worn, once there is one
  const emoOf = () => {
    const body = fitted(), sex = body ? body.userData.fitted : genderOf(spec) === 'f' ? 'f' : 'm', k = body ? 'worn ' + sex : sex, all = tpl.emos || (tpl.emos = {});
    if (!all[k]) {
      const scene = SkeletonUtils.clone(tpl.scene);
      if (body) fitCopy(scene, body.userData.fit);
      const P = makePoser(scene, Object.values(clips));
      for (const n of ['Hip', 'Waist', 'Spine01', 'Spine02', 'NeckTwist01', 'Head', 'L_Clavicle', 'R_Clavicle', 'L_ToeBase', 'R_ToeBase', 'L_Hand', 'R_Hand', 'L_Calf', 'R_Calf']) P.bone(n);
      all[k] = { P, female: sex === 'f', names: P.bones.map((b) => b.name), at: new Map() };
    }
    return all[k];
  };
  // (2.66.0) What hangs from something else gets there after it: each of these bones is taken from a moment ago, further back the further out it is (`loose`, by the emote)
  const EMO_LAG = { Waist: 0.4, Spine01: 0.9, Spine02: 1.4, L_Clavicle: 1.5, R_Clavicle: 1.5, NeckTwist01: 2, NeckTwist02: 2, Head: 2.8, L_Upperarm: 1.0, R_Upperarm: 1.0, L_Forearm: 1.7, R_Forearm: 1.7, L_Hand: 2.8, R_Hand: 2.8 };
  const emoRaw = (E, id, i) => {
    const key = id + i; let F = E.at.get(key);
    if (!F) {
      const says = EMOTE_MOVES[id].pose(E.P, i / EMO_FPS, E.female), q = new Float32Array(E.P.bones.length * 4);
      E.P.bones.forEach((b, k) => b.quaternion.toArray(q, k * 4));
      E.at.set(key, F = { q, hip: E.P.bone('Hip').position.toArray(), says: says || null });
    }
    return F;
  };
  const emoFrame = (id, i) => {
    let E;
    try { E = emoOf(); } catch { tpl.emo = false; return null; } // (a skeleton of another kind keeps the older emotes)
    tpl.emo = E;
    const M = EMOTE_MOVES[id], loose = M.loose || 0, F = emoRaw(E, id, i);
    if (!loose || F.soft) return F;
    if (F.easy) return F.easy;
    const n = Math.round(M.duration * EMO_FPS), q = F.q.slice(), A = new THREE.Quaternion(), B = new THREE.Quaternion();
    E.lag ||= E.names.map((x) => EMO_LAG[x] || 0);
    E.lag.forEach((l, k) => {
      if (!l) return;
      const x = i - l * loose, j = Math.floor(x), back = (v) => (M.from ? Math.max(0, v) : ((v % n) + n) % n);
      A.fromArray(emoRaw(E, id, back(j)).q, k * 4).slerp(B.fromArray(emoRaw(E, id, back(j + 1)).q, k * 4), x - j).toArray(q, k * 4);
    });
    return (F.easy = { q, hip: F.hip, says: F.says });
  };
  /** Where an emote's tears fall from or its steam puffs (as emotepose.js gave them), from where the head has got to. */
  const emoteSays = (says) => {
    if (!says.tears && !says.steam) return null;
    const head = byName('Head').getWorldPosition(new THREE.Vector3()), L = byName('L_Clavicle').getWorldPosition(new THREE.Vector3()), R = byName('R_Clavicle').getWorldPosition(new THREE.Vector3());
    const right = R.sub(L).setY(0).normalize(), up = new THREE.Vector3(0, 1, 0), fwd = up.clone().cross(right).normalize();
    const e = root.matrixWorld.elements, unit = Math.hypot(e[4], e[5], e[6]), ground = groundY * unit + e[13], size = Math.max(0.5, (spec.height || 1.9) * 0.53);
    const pt = (x, y, z) => head.clone().addScaledVector(right, x * size).addScaledVector(up, y * size).addScaledVector(fwd, z * size);
    if (says.tears) return { tears: [pt(-0.06, 0.06, 0.09), pt(0.06, 0.06, 0.09)], right, fwd, s: size, ground };
    return { steam: [pt(-0.1, 0.12, 0), pt(0.1, 0.12, 0)], puff: says.puff, up, right, s: size };
  };
  const emoRestore = () => { if (!emoSaved) return; for (const [b, q] of emoRest) b.quaternion.copy(q); emoRest.length = 0; const hip = byName('Hip'); if (hip) hip.position.copy(emoHipRest); emoSaved = false; };
  /** Lay the emote over whatever the clips have posed. Returns what it wants drawn, if anything. */
  const emotePose = (dt, want, start) => {
    if (want && (start || want !== emoId)) {
      if (emoW > 0.02) { for (const [n, q] of emoNow) emoFrom.set(n, (emoFrom.get(n) || new THREE.Quaternion()).copy(q)); emoHipFrom.copy(emoHip); emoK = 0; } else emoK = 1;
      emoId = want; emoT = 0;
    }
    emoW = want ? Math.min(1, emoW + dt / 0.28) : Math.max(0, emoW - dt / 0.16);
    if (!emoId || emoW <= 0) { emoId = null; return null; }
    const M = EMOTE_MOVES[emoId], from = M.from || 0, last = Math.round(M.duration * EMO_FPS);
    emoT += dt;
    emoK = Math.min(1, emoK + dt / 0.25);
    const u = emoT < M.duration ? emoT : from + ((emoT - from) % (M.duration - from));
    const x = u * EMO_FPS, i = Math.floor(x) % last, j = i + 1 >= last ? Math.round(from * EMO_FPS) : i + 1;
    const A = emoFrame(emoId, i), C = A && emoFrame(emoId, j);
    if (!A || !C) { emoId = null; emoW = 0; return null; }
    if (!emoBones.length) for (const n of tpl.emo.names) emoBones.push(byName(n));
    const w = shSmooth(emoW), kk = shSmooth(emoK), hip = byName('Hip');
    emoSaved = true; emoHipRest.copy(hip.position);
    emoBones.forEach((b, k) => {
      if (!b) return;
      emoRest.push([b, b.quaternion.clone()]);
      emoQ.fromArray(A.q, k * 4).slerp(emoQ2.fromArray(C.q, k * 4), x - Math.floor(x));
      if (kk < 1 && emoFrom.has(b.name)) emoQ.copy(emoQ2.copy(emoFrom.get(b.name)).slerp(emoQ, kk));
      if (!emoNow.has(b.name)) emoNow.set(b.name, new THREE.Quaternion());
      emoNow.get(b.name).copy(emoQ);
      b.quaternion.slerp(emoQ, w);
    });
    emoP.fromArray(A.hip).lerp(emoHip.fromArray(C.hip), x - Math.floor(x));
    if (kk < 1) emoP.lerpVectors(emoHipFrom, emoP, kk);
    emoHip.copy(emoP);
    hip.position.lerp(emoP, w);
    root.updateMatrixWorld(true);
    return emoW > 0.6 ? A.says : null;
  };
  const AHEAD = new THREE.Vector3(1, 0, 0);
  let stand = null; // (24 Dec) the select screen's stance, made when first asked for
  const sdF = new THREE.Vector3(), sdP = new THREE.Vector3(), sdD = new THREE.Vector3(), sdE = new THREE.Vector3(), sdC = new THREE.Vector3(), sdS = new THREE.Vector3(), sdQ = new THREE.Quaternion(), sdM = new THREE.Matrix4(), sdB = new THREE.Matrix4();
  const gripsOf = {}, forwardGripOf = (h) => gripsOf[h.name]; // (from the bind pose, so worked out now)
  for (const n of ['L_Hand', 'R_Hand']) { const h = root.getObjectByName(n); if (h) gripsOf[n] = forwardGrip(h); }
  let poser = null; // (1.19.3) the posed emotes (emotepose.js), made once the posing helpers are here
  // (0.97.2) the mage's own ways of holding her staff (spec.staffPose), each an anchor riding the hips
  const anchors = {};
  for (const [k, def] of Object.entries(spec.staffPose || {})) {
    const bone = root.getObjectByName(def.bone);
    const handBone = root.getObjectByName(def.hand || spec.hand);
    if (!bone || !handBone) continue;
    const bp = new THREE.Vector3(), bq = new THREE.Quaternion();
    new THREE.Matrix4().multiplyMatrices(rootInv0, bone.matrixWorld).decompose(bp, bq, new THREE.Vector3());
    anchors[k] = { def, bone, hand: handBone, palm: gripAt(handBone), bqi: bq.clone().invert(), atM: new THREE.Vector3(...def.at).multiplyScalar(1 / tpl.scale), dirM: def.dir ? new THREE.Vector3(...def.dir).normalize() : null, poleM: def.pole ? new THREE.Vector3(...def.pole).normalize() : null, pos: new THREE.Vector3(), dir: new THREE.Vector3(), yaw: new THREE.Quaternion(), w: 0 };
  }
  // (24 Dec) What is held sits in the hand that is drawn. The palms were measured on the class model's own mitten; the fitted body has fingers, and
  // its palm lies elsewhere. Seated again when the body comes and when another weapon is taken up, by how thick its handle is.
  const seat = { key: null, r: { L: 0.014, R: 0.014 }, grip: { L: null, R: null } };
  const uuidOf = (o) => { let u = null; o && o.traverse((x) => { if (!u && x.isMesh && x.visible) u = x.uuid; }); return u; };
  const seatHands = (skeleton) => {
    const key = [weapon, ...held.map((h) => h.obj)].map(uuidOf).join() + (bow ? uuidOf(bow.group) : '');
    if (seat.key === key) return;
    seat.key = key;
    const main = hand && hand.name[0], put = (name, r) => { const k = name[0]; seat.r[k] = r; seat.grip[k] = gripShape(r * tpl.scale); };
    if (weapon) put(hand.name, shaftOf(weapon).at(0).r * weapon.scale.x);
    if (bow) put(hand.name, Math.min(0.016, shaftOf(bow.group, 'y').at(0).r) * bow.group.scale.x);
    for (const h of held) put(h.hand.name, shaftOf(h.obj).at(0).r * h.obj.scale.x);
    const reseat = (h, v) => { if (!h || !v) return; const at = gripPoint(skeleton, h.name, seat.r[h.name[0]]); if (at) v.copy(at); };
    reseat(hand, palm);
    for (const h of held) reseat(h.hand, h.palm);
    for (const an of Object.values(anchors)) reseat(an.hand, an.palm);
    for (const st of Object.values(stows)) reseat(st.hand, st.palm);
    void main;
  };
  /**
   * The fist closed on what is held, last of all: the wrist turned, no further than a wrist goes, until the handle runs through the fist, and the handle's own middle
   * laid in the palm (the old clips held a blade at a slant to the hand, and some staves bend away from their own line). The weapon keeps the way it points.
   */
  const ffM = new THREE.Matrix4(), ffP = new THREE.Vector3(), ffQ = new THREE.Quaternion(), ffS = new THREE.Vector3(), ffH = new THREE.Vector3(), ffW = new THREE.Vector3(), ffT = new THREE.Quaternion(), ffI = new THREE.Matrix4();
  const closeFist = (h, obj, at, axis = 'z', along = 0) => {
    if (!h || !gripsOf[h.name]) return;
    ffI.copy(root.matrixWorld).invert(); h.updateWorldMatrix(true, false);
    ffM.multiplyMatrices(ffI, h.matrixWorld).decompose(ffP, ffQ, ffS);
    ffH.set(0, 0, 1).applyQuaternion(gripsOf[h.name]).applyQuaternion(ffQ);
    ffW.set(0, axis === 'y' ? 1 : 0, axis === 'y' ? 0 : 1).applyQuaternion(obj.quaternion);
    if (ffH.dot(ffW) < 0) ffW.negate();
    const ang = ffH.angleTo(ffW);
    if (ang > 0.01) {
      ffT.setFromUnitVectors(ffH, ffW); if (ang > 0.95) ffT.slerp(IDENTITY_Q, 1 - 0.95 / ang);
      ffT.premultiply(ffQ.clone().invert()).multiply(ffQ);
      ikRest.push([h, h.quaternion.clone()]);
      h.quaternion.multiply(ffT); h.updateMatrixWorld(true);
      ffM.multiplyMatrices(ffI, h.matrixWorld);
    }
    const c = shaftOf(obj, axis).at(along / obj.scale.x), k = obj.scale.x;
    ffP.copy(at).applyMatrix4(ffM);
    ffS.set(c.a * k, axis === 'y' ? along : c.b * k, axis === 'y' ? c.b * k : along).applyQuaternion(obj.quaternion);
    obj.position.copy(ffP).sub(ffS);
  };
  /** The shape each hand is in, in play: closed round what it holds, on the string, a fist, open to a spell, or easy. */
  const handShapes = { L: SHAPES.relaxed, R: SHAPES.relaxed };
  const shapeHands = (emote, attacking, holding) => {
    for (const k of ['L', 'R']) {
      const name = `${k}_Hand`, grips = holding && ((hand && hand.name === name) || held.some((h) => h.hand.name === name));
      let S = SHAPES.relaxed;
      if (grips) S = seat.grip[k] || SHAPES.fist;
      else if (bow && holding && attacking && spec.bow.drawHand === name) S = SHAPES.string;
      else if (attacking) S = spec.staff ? SHAPES.cast : SHAPES.fist;
      if (emote) {
        if (emote === 'clap') S = SHAPES.flat;
        else if (emote === 'wave' && k === 'R') S = SHAPES.flat;
        else if (emote === 'nod' && k === 'R') S = SHAPES.up;
        else if (emote === 'angry' || emote === 'proud') S = SHAPES.fist;
        else S = SHAPES.soft;
      }
      handShapes[k] = S;
    }
    return handShapes;
  };
  const groundY = new THREE.Box3().setFromObject(root).min.y; // the floor, in the model's own space
  const SIDE_AXIS = new THREE.Vector3(0, 0, 1);
  const placeAnchors = (inv, phase = null) => {
    for (const an of Object.values(anchors)) {
      stowM.multiplyMatrices(inv, an.bone.matrixWorld).decompose(stowP, stowQ, stowS);
      stowF.set(1, 0, 0).applyQuaternion(stowQ.multiply(an.bqi));
      an.yaw.setFromAxisAngle(Y_AXIS, Math.atan2(-stowF.z, stowF.x));
      an.pos.copy(an.atM);
      if (an.dirM) an.dir.copy(an.dirM);
      const sw = an.def.swing;
      if (sw && phase != null) {
        // (0.97.4) the arm keeps time with the run: a little forward and back with each stride, a bob with each step
        const c = Math.sin(2 * Math.PI * (phase + (sw.phase || 0))), b = Math.cos(4 * Math.PI * (phase + (sw.phase || 0)));
        an.pos.x += (sw.fwd * c) / tpl.scale;
        an.pos.y += (sw.bob * b) / tpl.scale;
        if (an.dirM) an.dir.applyAxisAngle(SIDE_AXIS, (sw.tilt * c * Math.PI) / 180);
      }
      an.pos.applyQuaternion(an.yaw).add(stowP);
      if (an.dirM) an.dir.applyQuaternion(an.yaw);
    }
  };
  let staffSpan = null; // the staff's own ends (its local z), measured once
  // (2.4) Ko Ko: "The characters still pull their weapons through their body when sheathing their weapons ... obvious in
  // the character select screen". The blade turned to its sheath's way while still in front of the body, and slid to the
  // sheath through it. Now the hand first takes it out to the side (over the shoulder, for one carried on the back),
  // its tip turned up and clear; only there does it turn to the sheath's way, and then slide home along its own length.
  // Drawing is the same, backwards. (Keyed paths, as the Samurai's, are their own.)
  const SW_OUT = 0.34, SW_TURN = 0.58, SW_HOME = 0.74; // shares of the time: out at the side by, turned by, home by
  const swOut = new THREE.Vector3(), swUp = new THREE.Vector3(), swDir = new THREE.Vector3(), swQ = new THREE.Quaternion();
  const ZF = new THREE.Vector3(0, 0, 1), YU = new THREE.Vector3(0, 1, 0);
  /** Where the hand takes the weapon first, out from the body (model space): beside and above the shoulder it reaches for, or out from the scabbard's mouth. */
  const waypoint = (st, to) => {
    const from = st.reach ? st.reach.pos : swUp.set(0, 0, -st.slide).applyQuaternion(st.quat).add(st.pos);
    swOut.set(from.x, 0, from.z);
    if (swOut.lengthSq() < 1e-8) swOut.set(1, 0, 0);
    swOut.normalize();
    return to.copy(from).addScaledVector(swOut, (st.reach ? 0.24 : 0.2) / tpl.scale).add(swUp.set(0, (st.reach ? 0.22 : 0.06) / tpl.scale, 0));
  };
  /** (2.4) Where the hand is at share f of a sheathe (model space): out to the waypoint, then to the shoulder or the mouth, then with the blade home. */
  const swWay = new THREE.Vector3();
  const handPath = (st, f, out) => {
    waypoint(st, swWay);
    const at = st.reach ? st.reach.pos : swUp.set(0, 0, -st.slide).applyQuaternion(st.quat).add(st.pos);
    if (f < SW_OUT) return out.copy(swWay);
    if (f < SW_TURN) return out.copy(swWay).lerp(at, shSmooth((f - SW_OUT) / (SW_TURN - SW_OUT)));
    out.copy(at);
    if (!st.reach) out.lerp(st.pos, shSmooth((f - SW_TURN) / (SW_HOME - SW_TURN)));
    return out;
  };
  /** The weapon as held, but turned so its length points up (the tip clear of the body). */
  const tipUp = (quat, out) => { swDir.copy(ZF).applyQuaternion(quat); swQ.setFromUnitVectors(swDir, YU); return out.copy(swQ).multiply(quat); };
  const swTip = new THREE.Quaternion();
  // where the weapon is while it is being sheathed (in hand at palmPos / inHandQ to begin with)
  const sheathPose = (k, pos, quat) => {
    const st = stows[k];
    if (sheathing[k] != null && st.path) {
      // (1.74.26) a keyed path: the blade turns to the first pose as the hand brings it, then rides the path in the hand
      const P = st.path, fp = sheathing[k] / P.time;
      if (fp >= P.homeF) { pos.copy(st.pos); quat.copy(st.quat); return; }
      if (fp < P.keys[0].f) quat.slerp(st.pathQ, shSmooth(fp / P.keys[0].f));
      else quat.copy(st.pathQ);
      return;
    }
    const f = sheathing[k] != null ? sheathing[k] / ((spec.stow && spec.stow.time) || 0.7) : 1 - drawing[k] / drawT; // (1.13.8) drawing: backwards
    if (f >= SW_HOME) { pos.copy(st.pos); quat.copy(st.quat); return; }
    // (2.4) out to the side, tip turning up; then turned to the sheath's way; then slid home along its length
    if (f < SW_OUT) { quat.slerp(tipUp(quat, swTip), shSmooth(f / SW_OUT)); return; }
    if (f < SW_TURN) { tipUp(quat, swTip); quat.copy(swTip).slerp(st.quat, shSmooth((f - SW_OUT) / (SW_TURN - SW_OUT))); return; }
    quat.copy(st.quat);
    pos.lerp(st.pos, shSmooth((f - SW_TURN) / (SW_HOME - SW_TURN)));
  };
  // Walking off out of a blow: the legs take up the run at once, and from the waist up the follow-through is carried on into it and let go
  // over a few steps (it used to be cut off with the legs).
  // A blow taken (recoil.js, as the enemies take theirs), whatever he is doing; and his own weight: he leans into setting off, rocks on over his feet as he
  // stops, and banks into a turn.
  const recoil = makeRecoil(root, holder, spec.height || 1.9, { save: (b) => ikRest.push([b, b.quaternion.clone()]), rock: false, strength: 0.8 });
  const sway = { x: 0, v: 0 };
  let wasMoving = false, rising = 0, riseId = null, riseT = 0, riseReady = false;
  const RISE = 1.05; // seconds to get up
  const weigh = (dt, s) => {
    const going = !!s.moving && !s.dead;
    if (going !== wasMoving) { if (!move && attackLeft <= 0 && !s.dead) sway.v += going ? 2.1 : 2.6; wasMoving = going; }
    for (let left = Math.min(dt, 0.1); left > 1e-5; left -= 1 / 90) { const h = Math.min(left, 1 / 90); sway.v += (-121 * sway.x - 9.5 * sway.v) * h; sway.x += sway.v * h; }
    const bank = going && !move && attackLeft <= 0 ? Math.max(-0.2, Math.min(0.2, (s.bank || 0) * 0.32)) : 0;
    if ((Math.abs(sway.x) < 0.003 && Math.abs(bank) < 0.003) || !waistB || !thighL || !thighR || s.dead) return;
    root.updateMatrixWorld(true);
    thighL.getWorldPosition(stA); thighR.getWorldPosition(stB);
    stRight.subVectors(stB, stA).normalize();
    if (!s.emote) bendBone(waistB, stRight, -sway.x);
    if (Math.abs(bank) > 0.003) { stF.set(stRight.z, 0, -stRight.x).normalize(); bendBone(waistB, stF, bank); }
    root.updateMatrixWorld(true);
  };
  const TAU2 = Math.PI * 2, CARRY = 0.42, carried = ['Waist', 'Spine01', 'Spine02', 'L_Clavicle', 'L_Upperarm', 'L_Forearm', 'L_Hand', 'R_Clavicle', 'R_Upperarm', 'R_Forearm', 'R_Hand'].map((n) => [root.getObjectByName(n), new THREE.Quaternion()]).filter(([b]) => b);
  let carryT = 9;
  const carryOn = () => { for (const [b, q] of carried) q.copy(b.quaternion); carryT = 0; };
  const carryPose = (dt, on) => {
    if (carryT >= CARRY) return;
    carryT = on ? carryT + dt : 9;
    if (carryT >= CARRY) return;
    const x = carryT / CARRY, w = 1 - x * x * (3 - 2 * x);
    for (const [b, q] of carried) { ikRest.push([b, b.quaternion.clone()]); b.quaternion.slerp(q, w); }
    root.updateMatrixWorld(true);
  };
  // Cross-fade to an action (restart: play it again from the start if it is already on).
  const fadeTo = (a, fade = 0.15, restart = false) => {
    if (!a) return;
    if (a === current) {
      if (restart) a.reset().play();
      return;
    }
    a.reset().play();
    if (current) a.crossFadeFrom(current, fade, false);
    current = a;
  };
  fadeTo(actions.idle, 0);
  const emotes = {}; // (0.99.19) emote clips, made when first played
  // (1.19.2) fidgets: the model's own little somethings while it stands (each its clip's action, looped and cut short)
  const fidgets = fidgetsOf(spec).map((f) => ({ ...f, action: act(f.clip) })).filter((f) => f.action); // (1.20.1) by class and gender
  let fidget = null;
  let idleFor = 0;
  let nextFidget = 5 + Math.random() * 6;
  // (1.13.8) the bones the code-posed emotes move
  const byName = (n) => root.getObjectByName(n) || null;
  const thighL = byName('L_Thigh'), thighR = byName('R_Thigh'), footLb = byName('L_Foot'), footRb = byName('R_Foot'); // (1.19.4) the stride
  // (1.74.30) calmer arms on the run (spec.calmRun): the arm bones, and where they hung when he last stood
  const calmBones = spec.calmRun ? ['L_Clavicle', 'L_Upperarm', 'L_Forearm', 'R_Clavicle', 'R_Upperarm', 'R_Forearm'].map(byName).filter(Boolean) : null;
  const calmRef = calmBones ? calmBones.map(() => new THREE.Quaternion()) : null;
  let calmHave = false;
  const waistB = byName('Waist'), trunkTop = byName('NeckTwist01') || byName('Head'); // (1.33.1) the trunk, for standing straight
  const upV = new THREE.Vector3(), upF = new THREE.Vector3();
  const stA = new THREE.Vector3(), stB = new THREE.Vector3(), stRight = new THREE.Vector3(), stMid = new THREE.Vector3(), stF = new THREE.Vector3(), stT = new THREE.Vector3();
  const lh = byName('L_Hand'), rh = byName('R_Hand');
  const handL = lh ? { hand: lh, palm: gripAt(lh) } : null, handR = rh ? { hand: rh, palm: gripAt(rh) } : null;
  const clavL = byName('L_Clavicle'), clavR = byName('R_Clavicle'), spine1 = byName('Spine01'), spine2 = byName('Spine02'), neckB = byName('NeckTwist01'), headB = byName('Head');
  let posedAt = 0;
  let faceTime = 0;
  let emoteFx = null; // (1.19.3) what the posed emote wants drawn (tears)
  let sheathLoading = false; // (1.74.26) a scabbard model on its way
  let sheathClick = null; // (1.74.24) where a blade has just gone home (world), for the renderer's glint; read once
  const pathInv = new THREE.Matrix4(); // (1.74.26)
  /** (1.74.26) Where a keyed path has the blade at f (root space): into st.pathP / st.pathQ. */
  const pathPose = (st, P, f) => {
    pathInv.copy(root.matrixWorld).invert();
    for (const K of P.keys) {
      if (K.home) { K.pos.copy(st.pos); K.quat.copy(st.quat); continue; }
      stowM.multiplyMatrices(pathInv, K.bone.matrixWorld).decompose(stowP, stowQ, stowS);
      K.pos.copy(K.at).applyQuaternion(stowQ).add(stowP);
      K.quat.copy(stowQ).multiply(K.q);
    }
    const ks = P.keys;
    if (f <= ks[0].f) { st.pathP.copy(ks[0].pos); st.pathQ.copy(ks[0].quat); return; }
    for (let i = 0; i < ks.length - 1; i++) {
      if (f < ks[i + 1].f) {
        const t = shSmooth((f - ks[i].f) / Math.max(1e-6, ks[i + 1].f - ks[i].f));
        st.pathP.lerpVectors(ks[i].pos, ks[i + 1].pos, t);
        st.pathQ.slerpQuaternions(ks[i].quat, ks[i + 1].quat, t);
        return;
      }
    }
    st.pathP.copy(ks[ks.length - 1].pos); st.pathQ.copy(ks[ks.length - 1].quat);
  };
  const bendQ = new THREE.Quaternion(), bendW = new THREE.Quaternion(), bendP = new THREE.Quaternion();
  const bendBone = (bone, axisW, ang) => {
    // turn a bone about a world axis (kept to be put back before the clips pose it again)
    if (!bone || !bone.parent || Math.abs(ang) < 1e-5) return;
    ikRest.push([bone, bone.quaternion.clone()]);
    bendQ.setFromAxisAngle(axisW, ang);
    bone.getWorldQuaternion(bendW);
    bone.parent.getWorldQuaternion(bendP);
    bendW.premultiply(bendQ).premultiply(bendP.invert());
    bone.quaternion.copy(bendW);
    bone.updateWorldMatrix(false, true);
  };
  const hand = spec.hand ? root.getObjectByName(spec.hand) : null;
  // (1.23) Nothing through the body: the torso and thighs as volumes (bodyvol.js), and each frame the arms swung out of
  // them (the upper arm turned out from the side about the body's forward line, just enough) and the blades turned
  // out of them about the grip, eased in and out so it never jumps. The clips stay as made; this is the last word.
  const body = spec.noClear || spec.noWeapon ? [] : bodyOf(tpl.scene, root);
  const clearArms = body.length
    ? ['L', 'R'].map((sd) => { const h = byName(`${sd}_Hand`), up = byName(`${sd}_Upperarm`); return h && up && h.parent ? { hand: h, fore: h.parent, upper: up, ang: 0, sign: 0 } : null; }).filter(Boolean)
    : [];
  const clA = new THREE.Vector3(), clB = new THREE.Vector3(), clP = new THREE.Vector3(), clF = new THREE.Vector3(), clC = new THREE.Vector3(), clQ0 = new THREE.Quaternion(), clQ = new THREE.Quaternion();
  let CLEAR = 1.06; // a little outside the skin; (23 Dec) further out over a breastplate (girth)
  const armDepth = (A) => {
    A.fore.getWorldPosition(clA);
    A.hand.getWorldPosition(clB);
    let d = Infinity;
    for (const k of [0.4, 0.7, 1]) d = Math.min(d, depthAll(body, clP.lerpVectors(clA, clB, k)));
    return d;
  };
  const turnUpper = (A, ang) => {
    A.upper.quaternion.copy(clQ0);
    if (ang) {
      // about the body's forward line, in the world, as bendBone does (but trial turns are not kept)
      A.upper.getWorldQuaternion(clQ);
      const pw = A.upper.parent.getWorldQuaternion(new THREE.Quaternion());
      clQ.premultiply(new THREE.Quaternion().setFromAxisAngle(clF, ang)).premultiply(pw.invert());
      A.upper.quaternion.copy(clQ);
    }
    A.upper.updateWorldMatrix(false, true);
  };
  const clearTheArms = (dt) => {
    if (!clearArms.length || !clearing.on) return;
    nextFrame();
    root.updateMatrixWorld(true);
    clF.set(1, 0, 0).transformDirection(root.matrixWorld); // forward (the model's +X)
    const pelvis = byName('Pelvis') || byName('Hip');
    for (const A of clearArms) {
      let target = 0;
      if (armDepth(A) < CLEAR) {
        clQ0.copy(A.upper.quaternion);
        if (!A.sign && pelvis) {
          // which way is out: the turn that takes the hand away from the hips' line
          pelvis.getWorldPosition(clC);
          A.hand.getWorldPosition(clB);
          const before = Math.hypot(clB.x - clC.x, clB.z - clC.z);
          turnUpper(A, 0.15);
          A.hand.getWorldPosition(clB);
          A.sign = Math.hypot(clB.x - clC.x, clB.z - clC.z) > before ? 1 : -1;
        }
        const sg = A.sign || 1;
        target = 0.8;
        for (let a = 0.06; a <= 0.8; a += 0.06) {
          turnUpper(A, sg * a);
          if (armDepth(A) >= CLEAR) { target = a; break; }
        }
        turnUpper(A, 0);
      }
      A.ang += (target - A.ang) * Math.min(1, dt * (target > A.ang ? 22 : 8)); // out quickly, back slowly
      if (A.ang > 0.004) bendBone(A.upper, clF, (A.sign || 1) * A.ang);
    }
  };
  // a blade (obj, in the model's space, its blade along +Z from z0 to z1): turned about its grip out of the body
  const clrRootInv = new THREE.Matrix4(), clAx = new THREE.Vector3(), clD = new THREE.Vector3(), clG = new THREE.Vector3();
  const clGrip = new THREE.Vector3();
  const bladeDepth = (obj, z0, z1, deepest = null) => {
    obj.updateMatrixWorld(true);
    clGrip.setFromMatrixPosition(obj.matrixWorld);
    // (1.24.2) a point every 6 cm or so along it: nine points along the Umbral's long katana were 20 cm apart, and a
    // thigh slipped between them (so the blade, which looked clear, went straight through it)
    const n = Math.max(8, Math.min(28, Math.ceil((obj.matrixWorld.getMaxScaleOnAxis() * (z1 - z0)) / 0.06)));
    let d = Infinity;
    for (let k = 0; k <= n; k++) {
      clP.set(0, 0, z0 + ((z1 - z0) * k) / n).applyMatrix4(obj.matrixWorld);
      if (clP.distanceTo(clGrip) < 0.14) continue; // (in the fist: the hand is there, and it sits at the hip)
      for (const v of body) {
        const x = depthIn(v, clP);
        if (x < d) { d = x; if (deepest) { deepest.p.copy(clP); deepest.vol = v; } }
      }
    }
    return d;
  };
  const clAxes = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const clearBlade = (obj, st, z0, z1, dt) => {
    if (!body.length || !clearing.on) return;
    const deep = { p: new THREE.Vector3(), vol: null };
    let target = 0;
    if (bladeDepth(obj, z0, z1, deep) < CLEAR && deep.vol) {
      // turn it about its grip, out of the body: the smallest turn that clears it, about whichever of a few axes does it
      // soonest (straight out from the part it is in; out from the hips' line; forward or back; and the other way)
      obj.getWorldPosition(clG);
      clrRootInv.copy(root.matrixWorld).invert();
      const toTip = clP.copy(deep.p).sub(clG);
      axisPoint(deep.vol, deep.p, clC);
      clD.copy(deep.p).sub(clC).normalize();
      clAxes[0].copy(toTip).cross(clD);
      const pelvis = byName('Pelvis') || byName('Hip');
      if (pelvis) { pelvis.getWorldPosition(clC); clD.copy(deep.p).sub(clC); clD.y = 0; clAxes[1].copy(toTip).cross(clD.normalize()); } else clAxes[1].set(0, 0, 0);
      clAxes[2].set(1, 0, 0).transformDirection(root.matrixWorld).cross(new THREE.Vector3(0, 1, 0)); // about his side-to-side line: forward or back
      clAxes[3].copy(clAxes[0]).negate();
      clQ0.copy(obj.quaternion);
      let best = null, most = null;
      // (1.24.2) the way it already turned comes first, and is kept unless another is much shorter: a blade swept past
      // the legs (the Umbral's long katana, stopping from a run) goes on round the same side instead of flipping
      // through. Up to 2.2 rad now (it was 1.3, and a turn that big was given up: the blade then went straight through);
      // and if nothing clears it, the turn that takes it furthest out.
      const tries = st.axis ? [st.axis.clone(), ...clAxes.map((a) => a.clone().transformDirection(clrRootInv))] : clAxes.map((a) => a.clone().transformDirection(clrRootInv));
      tries.forEach((ax, i) => {
        if (ax.lengthSq() < 1e-8) return;
        ax.normalize();
        for (const sg of i === 0 && st.axis ? [1] : [1, -1]) {
          for (let a = 0.08; a <= (best ? best.a - (best.kept ? 0.35 : 0.04) : 2.2); a += 0.08) {
            obj.quaternion.copy(clQ0).premultiply(clQ.setFromAxisAngle(ax, sg * a));
            const d = bladeDepth(obj, z0, z1);
            if (d >= CLEAR) { best = { a, axis: ax.clone().multiplyScalar(sg), kept: i === 0 && !!st.axis }; break; }
            if (!most || d > most.d + 0.02) most = { d, a, axis: ax.clone().multiplyScalar(sg) };
          }
        }
      });
      obj.quaternion.copy(clQ0);
      target = best || (most && most.d > bladeDepth(obj, z0, z1) + 0.05 ? most : 0);
      if (target) st.axis = target.axis.clone();
    } else st.axis = null;
    // eased from the turn it had to the turn it needs (a turn, not an angle: so changing axis never jumps); out fast
    if (!st.q) st.q = new THREE.Quaternion();
    const want = target ? clQ.setFromAxisAngle(target.axis, target.a) : clQ.identity();
    st.q.slerp(want, Math.min(1, dt * (target ? 30 : 8)));
    if (1 - Math.abs(st.q.w) > 1e-6) obj.quaternion.premultiply(st.q);
  };
  const mainClear = {};
  const fistHole = hand && fistAt[hand.name] ? new THREE.Vector3(...fistAt[hand.name].hole) : null;
  const handRest = new THREE.Quaternion(); // the wrist as the clips left it, before the staff bend
  let handBent = null;
  const holeW = new THREE.Vector3(), wantW = new THREE.Vector3(), twistQ = new THREE.Quaternion();
  const palm = hand ? gripAt(hand) : new THREE.Vector3(); // weapons sit in the hand, not at the wrist joint
  const aiming = [...new Set(Object.values(actions).concat(Object.values(moves).map((m) => m.action), combo))].filter((a) => a && spec.aiming && spec.aiming.test(a.getClip().name));
  let bow = null, bowAsk = null;
  return {
    /** (0.95) the clip playing now (tests) */
    /** A blow taken, pushing along (dx, dz) in the world; weight 1 to 2. */
    struck: (dx, dz, weight) => recoil.struck(dx, dz, weight),
    /** Seconds until the blow now being struck arrives, as drawn (0: it has, or it is no body blow). What it strikes answers then. */
    get strikeIn() { return move && !move.winding && move.lands ? Math.max(0, move.lands - move.t) : 0; },
    /** The picture holds on the blow (renderer.hitPause): the move's own little stop is not added to it; and his weight goes on
     * through it, along (dx, dz), k 0 to 1: more the heavier the blow, most when it kills. */
    landed(dx, dz, k) { if (move && move.stop && move.t <= move.stop[0] + move.stop[1]) { move.end -= move.stop[1]; move.stop = null; } if (k > 0 && (!move || move.def.meet)) recoil.drive(dx, dz, k); },
    get clipName() {
      return current ? current.getClip().name : null;
    },
    hasDeath: !!actions.death, // (1.11.9) a body with no fall of its own is toppled by the renderer instead
    group: holder,
    mats,
    hand,
    /** Hold a weapon (an Object3D whose blade runs along +Z from its grip at the origin). */
    holdWeapon(w) {
      if (!hand) return;
      weapon = w;
      if (spec.staff) {
        held.push({ obj: w, hand, mode: 'staff', grip: null, palm });
        weapon = null; // a staff is not a blade (no swing trail, no warrior grips)
        w.scale.setScalar((spec.weaponScale || 1) / tpl.scale);
        root.add(w);
        return;
      }
      { const bb = new THREE.Box3().setFromObject(w); bladeLen = Math.max(0.5, bb.max.z || 1); buttLen = Math.max(0, -bb.min.z || 0); } // (not yet scaled or placed)
      weapon.scale.setScalar((spec.weaponScale || 1) / tpl.scale); // the model is scaled by tpl.scale
      root.add(weapon); // placed at the hand every frame (see update)
    },
    /** (1.5.4) Weapons out of sight (or back), for one with nowhere on him to stow them: the small hero, talking. */
    putAway(on) {
      if (weapon) weapon.visible = !on;
      for (const h of held) h.obj.visible = !on;
      if (bow && bow.group) bow.group.visible = !on;
    },
    /** A second weapon, in another hand (the Rogue's off-hand dagger), held like a blade. */
    holdOffhand(w, handName) {
      const h = root.getObjectByName(handName);
      if (!h) return;
      w.scale.setScalar((spec.weaponScale || 1) / tpl.scale);
      const bb = new THREE.Box3().setFromObject(w), sc = w.scale.x || 1; // (1.23) its span along the blade (unscaled), to keep out of the body
      let grip = forwardGrip(h);
      if (spec.offLook === 'pistol') {
        // (24 Dec) its barrel goes the way the fingers point: it lay across the hand, and she fired it over her own shoulder
        const q = new THREE.Quaternion(); new THREE.Matrix4().multiplyMatrices(rootInv0, h.matrixWorld).decompose(new THREE.Vector3(), q, new THREE.Vector3());
        const along = new THREE.Vector3(0, 0, handName[0] === 'L' ? -1 : 1), hole = new THREE.Vector3(1, 0, 0);
        grip = q.invert().multiply(new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(along, new THREE.Vector3().crossVectors(hole, along), hole)));
      }
      held.push({ obj: w, hand: h, mode: 'blade', grip, palm: gripAt(h), z0: Math.min(0, bb.min.z / sc), z1: Math.max(0.3 / sc, bb.max.z / sc) });
      root.add(w);
    },
    /** (1.105.2) No weapon worn: nothing in the hands (the bow, and every held blade or staff, hidden); worn again: shown. */
    setArmed(on) {
      on = !!on;
      if (this.armed === on) return;
      this.armed = on;
      if (weapon) weapon.visible = on;
      if (bow && bow.group) bow.group.visible = on;
      for (const h of held) if (h.obj) h.obj.visible = on;
    },
    /** Hold a bow made here (spec.bow): wood for the limbs, the string glows like a blade. */
    holdBow(wood, string, look = null) { // look: false for the plain tube (a figure cut from one stuff)
      if (!hand || !spec.bow) return;
      bow = makeBow(wood, string, tpl.scale / (spec.bowScale || 1), root, hand, palm, root.getObjectByName(spec.bow.drawHand), root.getObjectByName(spec.bow.shoulder), root.getObjectByName('Hip'));
      mats.push(wood);
      return this.bowLook(look);
    },
    /** (23 Dec) Another bow's model in the hand (BOW_MODELS). Resolves to its materials, or null if a newer look came first. */
    bowLook(look) {
      if (!bow || look === false) return Promise.resolve(null);
      const mine = (bowAsk = {});
      return loadBow(look).then((g) => {
        if (!g || bowAsk !== mine) return null;
        bow.setModel(g);
        return g.userData.mats;
      });
    },
    /** (1.19.3) What the posed emote wants drawn this frame (two waterfalls of tears), or null. */
    get emoteFx() {
      return emoteFx;
    },
    /** (2.4) Whether this model has an animation clip of this name (the select screen's stances). */
    hasClip(name) { return !!clips[name]; },
    /** (1.74.24) Where a blade has just slid home (world), once; then null. */
    takeSheathClick() {
      const c = sheathClick;
      sheathClick = null;
      return c;
    },
    /** How strongly the blade should trail light this frame (0 = not at all). */
    get slash() {
      return weapon ? slash : 0;
    },
    /** (23 Dec) Wearing plates over the body (render/armour.js): the arms and the blades are kept that much further out of it. */
    set girth(k) { CLEAR = 1.06 * (k || 1); },
    /** The blade's world position: a point part-way up it, and its tip. */
    blade(base, tip) {
      if (!weapon) return false;
      weapon.updateMatrixWorld(true);
      base.set(0, 0, bladeLen * 0.6).applyMatrix4(weapon.matrixWorld);
      tip.set(0, 0, bladeLen * 1.08).applyMatrix4(weapon.matrixWorld);
      return true;
    },
    update(dt, s) {
      slash = 0;
      // (1.52.1) the land under its feet, for everything it is made of and holds (anchorLift): looked over again now
      // and then, for a weapon or a sheath put on since
      { if (liftTick < 4) holder.updateWorldMatrix(true, false); const e = holder.matrixWorld.elements; liftAt.value.set(e[12], e[14]); if (liftTick++ % 20 === 0 || liftTick < 4) anchorLift(holder, liftAt); }
      if (s.dead) {
        move = null;
        rising = 0;
        if (actions.death && current !== actions.death) {
          fadeTo(actions.death, 0.1);
          actions.death.time = spec.deathFrom || 0;
        } else fadeTo(actions.death || actions.idle, 0.1);
        if (!riseReady && actions.death && actions.death.time > 0.9) { riseReady = true; emoFrame('rise_front', 0); } // (the poser is made while he lies there, not as he is raised: the first is a few hundredths of a second's work)
      } else {
        // Up again: hands to the ground, a foot under him, and up (emotemoves.js rise_front, rise_back, by the way he lies); a body those cannot
        // pose has its fall run back. Anything else he does, or a step, cuts it short: it never holds the player.
        if (current === actions.death && actions.death && !rising) {
          rising = actions.death.getClip().duration; actions.death.paused = false; actions.death.enabled = true; actions.death.timeScale = 0;
          const L = byName('L_Clavicle'), R = byName('R_Clavicle'), H = byName('Head'), hp = byName('Hip');
          if (L && R && H && hp && actions.death.time > 0.5 * rising && emoFrame('rise_front', 0)) {
            const w = (b) => b.getWorldPosition(new THREE.Vector3());
            root.updateMatrixWorld(true);
            riseId = w(H).sub(w(hp)).cross(w(R).sub(w(L))).y > 0 ? 'rise_back' : 'rise_front'; riseT = 0;
          } else riseId = null;
        }
        if (rising > 0) {
          let up;
          if (riseId) { riseT += dt; up = riseT >= RISE; } else { rising -= dt * 1.7; up = rising <= (spec.deathFrom || 0) + 0.12; }
          if (up || s.moving || s.move || s.wind || s.attackStart || s.spinning || s.emote) { rising = 0; riseId = null; endFade = up ? 0.3 : 0.14; if (current === actions.death) fadeTo(actions.idle, 0.14); }
          else if (!riseId) actions.death.time = rising;
          else if (riseT > 0.32 && current === actions.death) fadeTo(actions.idle, 0.2); // (under the move, which has the whole body by now)
        }
        if (s.cancelMove && move) { endFade = 0.15; move = null; } // (1.3) a held move let go with nothing after it (a heavy blow let go too soon)
        if (s.wind && !s.move && moves[s.wind] && moves[s.wind].wind) {
          // A skill being cast (sim/casttime.js): until now the hero stood idle through it and then snapped into the blow. The
          // move's own wind-up is played over the cast time: most of the way back early, then gathering, until it goes.
          const def = moves[s.wind], [w0, w1] = def.wind, T = s.windSecs || 0.3, E = def.release ? Math.min(def.strike || 0, T * 0.35) : 0, G = T - E; // (E: the blow begun early, to land as the cast ends)
          // (then the release, a moment later, for a skill that goes off without asking the body for anything)
          const gap = E ? 0 : 0.03, after = (def.release || []).slice(1).map(([t, c]) => [G + gap + t, c]);
          move = { def, t: 0, keys: [[0, w0], [G * 0.62, w0 + (w1 - w0) * 0.86], [G, w1], ...(gap ? [[G + gap, w1]] : []), ...after], stop: null, end: after.length ? after[after.length - 1][0] : T + 0.2, winding: true, windFor: T, early: E };
          def.action.timeScale = 0;
          attackLeft = 0;
          hitLeft = 0;
          fadeTo(def.action, def.windIn ? Math.min(0.24, T * def.windIn) : 0.08, true);
        }
        if (s.move && !moves[s.move] && FX_MOVE[s.move] && moves[FX_MOVE[s.move]]) s.move = FX_MOVE[s.move];
        // (2.27) The blow this cast wound up for is already being struck (it began before the cast ended, to land with it): a skill whose hit
        // asks for some other move at that same moment does not start again from a raised arm. Its later beats play as ever.
        if (s.move && moves[s.move] && move && move.winding && move.early && Math.abs(move.t - move.windFor) < 0.09) s.move = Object.keys(moves).find((n) => moves[n] === move.def) || s.move;
        if (s.move && moves[s.move]) {
          // A skill: its keys, stretched so the strike lands as the dash or leap ends.
          const def = move && moves[s.move].alt && (move.def === moves[s.move]) && moves[moves[s.move].alt] && !move.winding ? moves[moves[s.move].alt] : moves[s.move];
          let keys = (def.release && move && move.winding && move.def === def ? def.release : def.keys).map((k) => k.slice()); // (wound up already: straight from there)
          if (def.land != null && s.moveDur > 0) {
            const at = keys[def.land][0];
            const shift = s.moveDur - at;
            keys = keys.map(([t, c], i) => [i <= def.land ? (t * s.moveDur) / at : t + shift, c]);
          }
          const wound = def.release && move && move.winding && move.def === def;
          const stop = def.stop && !wound ? [def.stop[0] + (def.land != null && s.moveDur > 0 ? s.moveDur - def.keys[def.land][0] : 0), def.stop[1]] : null;
          // (begun before the cast ended: it goes on from where it is)
          const early = wound ? Math.min(move.early || 0, Math.max(0, move.t - (move.windFor - (move.early || 0)))) : 0;
          // when the blow arrives, for a body blow: the clip's moment of it, found in the keys it is played by
          let lands = 0;
          if (def.meet && def.land == null) { const at = warp(def.release, def.strike); if (wound) lands = def.strike; else while (lands < 0.3 && warp(keys, lands) < at) lands += 1 / 120; }
          move = { def, t: early, keys, stop, lands, end: keys[keys.length - 1][0] + (stop ? stop[1] : 0) };
          def.action.timeScale = 0;
          attackLeft = 0;
          hitLeft = 0;
          fadeTo(def.action, def.fadeIn ?? 0.05, true);
        }
        if (move) {
          move.t += dt;
          if (move.t >= move.end) {
            endFade = move.def.fade || 0.25;
            move = null;
          }
        }
        sinceAttack += dt;
        if (s.attackStart && actions.attack && !move && !s.move) {
          if (combo.length) {
            // the next slash of the combo; a fresh combo after a pause
            comboAt = sinceAttack > 1.2 ? 0 : (comboAt + 1) % combo.length;
            actions.attack = combo[comboAt];
          }
          sinceAttack = 0;
          const len = actions.attack.getClip().duration;
          const cycle = spec.attack.cycle && s.period > 0;
          attackLeft = cycle ? Math.max(0.2, s.period) : Math.max(0.35, s.attackDur * 1.8);
          attackLen = attackLeft;
          actions.attack.timeScale = len / attackLeft;
          // several shots a second: a whole-body cast squeezed into a quarter of a second is a blur. No faster than `pace`: it
          // begins part of the way into the wind-up instead (where the last one left the body), its strike still 30% in, and
          // the next takes over from its follow-through.
          const pace = cycle && combo.length ? spec.attack.pace || 0 : 0, late = pace && actions.attack.timeScale > pace ? Math.max(0, 0.3 * (len - attackLeft * pace)) : 0;
          if (late) { actions.attack.timeScale = pace; attackLen = attackLeft = (len - late) / pace; }
          if (cycle) attackLeft *= 1.2; // hold the end a moment, so steady shooting flows on
          fadeTo(actions.attack, current === actions.attack ? 0.06 : spec.attack.fadeIn || 0.06, true); // from the start, even if already swinging
          if (late) actions.attack.time = late;
          freeAt = pace ? attackLeft - (0.3 * s.period + 0.12) : -1;
          const cut = cuts && combo.length ? cuts[comboAt] : null;
          // (2.28) a slash begun as far into its wind-up as it must be to land with the blow, as the rogues' cuts are. Struck five times a second, the
          // blade came a twelfth of a second after its own blow, and its trail lit up the follow-through behind his back.
          const lands = !cut && !cycle && combo.length && spec.attacks && spec.attacks[comboAt] ? spec.attacks[comboAt].lands : 0;
          if (lands) {
            const at = lands * attackLen, skip = Math.max(0, at - (s.attackLand || s.attackDur / 1.15));
            actions.attack.time = skip * actions.attack.timeScale; attackLeft -= skip;
          }
          if (cut) {
            // a cut at its own pace, begun as far into its wind-up as it must be to land with the blow
            const land = Math.min(cut.hit, s.attackLand || s.attackDur / 1.15), start = cut.hit - land;
            actions.attack.timeScale = 1;
            actions.attack.time = start;
            attackLen = attackLeft = len - start;
            freeAt = attackLeft - land - 0.1;
          }
        }
        if (s.hitStart && actions.hit && attackLeft <= 0 && !move && !s.spinning && !s.moving) {
          // A flinch, when standing (running and attacking carry on).
          hitLeft = 0.55;
          actions.hit.timeScale = actions.hit.getClip().duration / 0.75;
          fadeTo(actions.hit, 0.06, true);
        }
        if (hitLeft > 0) hitLeft -= dt;
        let idling = false; // (1.19.2)
        const flinching = hitLeft > 0 && !s.moving;
        if (attackLeft > 0) attackLeft -= dt;
        if (attackLeft > 0 && s.moving && attackLeft < freeAt) { attackLeft = 0; carryOn(); } // its blow landed and he is off again: the run takes over from the follow-through
        if (move && !move.winding && move.def.free && s.moving && move.t > move.def.free) { endFade = 0.14; move = null; carryOn(); }
        if (move) {
          // Pose the move at its clip time (held still for a moment at the impact).
          const m = move;
          let t = m.t;
          if (m.stop) t = t < m.stop[0] ? t : t < m.stop[0] + m.stop[1] ? m.stop[0] : t - m.stop[1];
          m.def.action.time = warp(m.keys, t);
          const [a, b] = m.def.slash || [0, 0];
          const sh = m.def.land != null && s.moveDur > 0 ? m.keys[m.def.land][0] - m.def.keys[m.def.land][0] : 0;
          const ts = m.winding ? (m.early ? m.t - (m.windFor - m.early) : -1) : m.t; // (a blow begun before its cast ends leaves its trail as ever)
          if (ts >= a + sh && ts <= b + sh && b > 0) slash = 1;
        } else if (s.spinning && actions.spin) {
          actions.spin.time = spec.spin.at;
          fadeTo(actions.spin, 0.08);
          slash = 1;
        } else if (attackLeft > 0) {
          const k = 1 - attackLeft / attackLen;
          if (k > 0.3 && k < 0.7) slash = 0.55;
        } else if (rising > 0) {
          // getting up
        } else if (flinching) {
          // let the flinch play out
        } else if (s.moving && s.walkAs && clips[s.walkAs]) {
          // (0.99.24) walking some other way (carrying a bucket or an armful of wood, in Lacuna)
          const wa = emotes[s.walkAs] || (emotes[s.walkAs] = act(s.walkAs));
          wa.timeScale = Math.max(0.7, Math.min(1.6, (s.speed || 1.4) / 1.4));
          fadeTo(wa, endFade || 0.25);
        } else if (s.emote && (s.emote.startsWith('posed:') || emoteOf(s.emote)) && !s.moving) {
          // (1.19.3) a posed emote: the calm idle, posed over below (emotepose.js)
          if (s.emoteStart) posedAt = 0;
          fadeTo(actions.idle, endFade || 0.25);
        } else if (s.emote && !s.moving && clips[s.emote]) {
          // (0.99.19) an emote (Lacuna): a clip by name, looped or once, until the player moves or acts
          const key = s.emote + (s.emoteOnce ? '#1' : '');
          const ea = emotes[key] || (emotes[key] = act(s.emote, !!s.emoteOnce));
          ea.timeScale = EMOTE_SPEED[s.emote] || 1; // (1.13.8) with more snap
          fadeTo(ea, endFade || 0.25, !!s.emoteStart);
        } else if (s.moving && actions.walk && (s.walk || (s.speed || 6) < (spec.walkBelow || 4.2))) {
          // (0.95) walking (Ctrl or Caps Lock, or simply slow): a walk, not a slowed run
          actions.walk.timeScale = Math.max(0.7, Math.min(1.8, (s.speed || 1.8) / (spec.walkRef || 1.8))); // (0.96.1) the walk is made to cover 1.8 m a second at its own pace: matched, so the feet hold the ground
          fadeTo(actions.walk, endFade || 0.25);
        } else if (s.moving && actions.run) {
          actions.run.timeScale = Math.max(0.6, Math.min(1.8, (s.speed || 6) / (clips.gait_Run ? 6 : spec.runRef || 6.5)));
          fadeTo(actions.run, endFade || 0.2);
        } else {
          // (1.19.2) standing still: the idle, and after a while now and then a fidget (a stretch of something else, then back)
          idling = true;
          const onGuard = actions.ready && (sinceBlow < READY_FOR || s.guard) && !s.emote && !s.walk && !s.sheathe && !(s.sheatheStyle === 'face' && s.sheathe);
          if (onGuard) idleFor = 0;
          idleFor += dt;
          if (fidget) {
            fidget.left -= dt;
            if (fidget.left <= 0) { fidget = null; idleFor = 0; }
          } else if (fidgets.length && idleFor > nextFidget) {
            const f = fidgets[Math.floor(Math.random() * fidgets.length)];
            fidget = { ...f, left: f.t };
            fidget.action.time = 0;
            nextFidget = 6 + Math.random() * 7;
          }
          fadeTo(onGuard ? actions.ready : fidget ? fidget.action : actions.idle, endFade || (current === actions.ready && !onGuard ? 0.55 : fidget || current === (fidgets.find((f) => f.action === current) || {}).action ? 0.5 : current === actions.run || current === actions.walk ? 0.35 : current === actions.spin ? 0.2 : 0.25)); // ease into a stop
        }
        sinceBlow = move || attackLeft > 0 || s.spinning ? 0 : sinceBlow + dt;
        if (!idling) { fidget = null; idleFor = 0; }
        if (!move) endFade = 0;
      }
      // (0.50) put back the wrist the clips posed before they pose it again: while clips fade in and out
      // they blend from the bone's current turn, so a bend left in place built up frame on frame
      if (handBent) {
        handBent.quaternion.copy(handRest);
        handBent = null;
      }
      // (0.97.1) the sheathing reach, put back before the clips pose the arm again. (1.71.13) Last saved first: a bone
      // turned twice in a frame (an emote bends the head down, then shakes it) was saved twice, and put back in the
      // order saved it kept the first turn, so a bend crept in frame on frame (Ko Ko: "the waving and disappointed emotes
      // look bugged")
      for (let i = ikRest.length - 1; i >= 0; i--) ikRest[i][0].quaternion.copy(ikRest[i][1]);
      if (poser) poser.restore(); // (1.19.3) and the hips a posed emote lowered
      emoRestore();
      ikRest.length = 0;
      recoil.before(); // (the hips it lowered)
      mixer.update(dt);
      // (1.74.30) Ko Ko: "warrior running arms flail a too desperately, which is funny but it takes away the seriousness of
      // the character": his run's arms are drawn part of the way (spec.calmRun) toward how they hang when he stands, by as
      // much as the run is playing. The stride is untouched; the arms swing less and stay nearer the body.
      if (calmBones) {
        const ew = (a) => (a && (a.isRunning() || a === current) ? a.getEffectiveWeight() : 0);
        const rw = Math.min(1, ew(actions.run)), iw = ew(actions.idle);
        if (rw < 0.02 && iw > 0.95 && attackLeft <= 0) { calmBones.forEach((b, i) => calmRef[i].copy(b.quaternion)); calmHave = true; }
        else if (calmHave && rw > 0.01) { const k = clips.gait_Run ? 0 : spec.calmRun * rw; calmBones.forEach((b, i) => b.quaternion.slerp(calmRef[i], k)); }
      }
      carryPose(dt, s.moving && !s.dead && !move && attackLeft <= 0);
      // held at the top of a wind-up (a long cast) or of a draw, he is never still: he goes on coiling, and it begins to shake in his arms
      if (move && (move.winding || move.def.strain) && !s.dead && spine2 && thighL && thighR) {
        const T = move.winding ? move.windFor : 1.6, x = Math.min(1, move.t / T), p2 = Math.max(0, (x - 0.35) / 0.65), k = move.winding && move.t > T ? 0 : p2 * p2 * (3 - 2 * p2);
        if (k > 0.001) {
          root.updateMatrixWorld(true);
          thighL.getWorldPosition(stA); thighR.getWorldPosition(stB);
          stRight.subVectors(stB, stA).normalize();
          const tr = Math.sin(move.t * TAU2 * 8.5) * k, slow = Math.min(1, T / 0.6) * k;
          bendBone(waistB, stRight, -0.05 * slow + 0.006 * tr);
          bendBone(spine2, stRight, -0.035 * slow - 0.008 * tr);
          bendBone(byName('L_Upperarm'), stRight, 0.018 * tr);
          bendBone(byName('R_Upperarm'), stRight, -0.022 * tr);
          root.updateMatrixWorld(true);
        }
      }
      // (1.19.4) walking or running, no foot crosses the line under the hips: the copied gaits were made for other
      // bodies, and on some (the Sharpshooter's above all) the feet stepped across each other. Each thigh is turned
      // out just enough to keep its foot on its own side.
      {
        const gw = (a) => (a && (a.isRunning() || a === current) ? a.getEffectiveWeight() : 0);
        const w = Math.min(1, gw(actions.run) + gw(actions.walk));
        if (w > 0.01 && thighL && thighR && footLb && footRb) {
          root.updateMatrixWorld(true);
          thighL.getWorldPosition(stA); thighR.getWorldPosition(stB);
          const half = stA.distanceTo(stB) / 2;
          stRight.subVectors(stB, stA); stRight.y = 0;
          if (half > 1e-4 && stRight.lengthSq() > 1e-8) {
            stRight.normalize();
            stMid.addVectors(stA, stB).multiplyScalar(0.5);
            for (const [thigh, foot, side] of [[thighL, footLb, -1], [thighR, footRb, 1]]) {
              foot.getWorldPosition(stF);
              const lateral = stF.clone().sub(stMid).dot(stRight) * side; // how far out on its own side
              const want = half * (clips.gait_Run && gw(actions.run) > 0.5 ? 0.1 : spec.strideHalf || 0.55);
              if (lateral >= want) continue;
              thigh.getWorldPosition(stT);
              const from = stF.clone().sub(stT), to = from.clone().addScaledVector(stRight, side * (want - lateral));
              ikRest.push([thigh, thigh.quaternion.clone()]);
              turnBone(thigh, from, to, w);
              root.updateMatrixWorld(true);
            }
          }
        }
      }
      // (1.33.1) Upright. The copied gaits put the trunk where another body's balance was: walking, the heroes leaned
      // back from the hips; running, they bent far over (Ko Ko: "no inefficiencies like hunching while running").
      // Each frame the trunk's lean (waist to neck, against the way the body faces) is measured and turned at the waist
      // to a walker's or a runner's: a few degrees forward at a walk, a sprinter's lean at a run.
      {
        const gw2 = (a) => (a && (a.isRunning() || a === current) ? a.getEffectiveWeight() : 0);
        const wr = gw2(actions.run), ww = gw2(actions.walk), w2 = Math.min(1, wr + ww);
        if (w2 > 0.01 && waistB && trunkTop && thighL && thighR && spec.upright !== false && !(clips.gait_Run && wr > ww) /* (2.127.1) a real runner's back is never at one angle */) {
          root.updateMatrixWorld(true);
          thighL.getWorldPosition(stA); thighR.getWorldPosition(stB);
          stRight.subVectors(stB, stA); stRight.y = 0;
          stMid.addVectors(stA, stB).multiplyScalar(0.5); // between the hip joints
          trunkTop.getWorldPosition(stT);
          upV.subVectors(stT, stMid); // the whole upper body, hips to neck (a pelvis tipped back counts)
          if (stRight.lengthSq() > 1e-8 && upV.lengthSq() > 1e-8) {
            stRight.normalize();
            upF.set(stRight.z, 0, -stRight.x); // the way the body faces (up × right)
            const lean = Math.atan2(upV.dot(upF), upV.y); // forward is positive
            const want = (wr * (spec.runLean ?? 0.2) + ww * (spec.walkLean ?? 0.05)) / Math.max(1e-6, wr + ww);
            const turn = Math.max(-0.7, Math.min(0.7, (want - lean) * w2));
            if (Math.abs(turn) > 0.004) { bendBone(waistB, stRight, -turn); root.updateMatrixWorld(true); }
          }
        }
      }
      weigh(dt, s);
      if (recoil.live) { recoil.after(dt, false, false); root.updateMatrixWorld(true); }
      // (0.97) walking (Ctrl), weapons are put away: on the hip or across the back, until a blow or a skill
      if (s.sheatheStyle === 'face' && !move && attackLeft > 0 && wasStowed === false) attackLeft = 0; // (1.74.26) Quiet Sheath: now, not after the swing
      // the emotes, before anything is hung on the body: what is put away on the back goes where the back has gone
      worn = this.avatarBody || null;
      const acted = riseId && rising > 0 && !s.dead ? riseId : s.emote && !s.moving && !s.dead && !move && attackLeft <= 0 ? emoteOf(s.emote) : null;
      let actedFx = null;
      if (acted || emoW > 0) {
        const says = emotePose(dt, acted, !!s.emoteStart);
        if (says && acted) actedFx = emoteSays(says);
      }
      const stowed = (!!s.walk || !!s.sheathe || (!!s.emote && !s.moving && !s.armed) || (!!fidget && !!fidget.stow)) && !s.dead && !s.spinning && !move && attackLeft <= 0; // (1.74.24) s.sheathe: Quiet Sheath puts the blade home as it is cast // (1.13.8) emoting puts the weapon away too (drawn into its place, unless already there)
      if (spec.stow) {
        root.updateMatrixWorld(true);
        placeStows(tmpM.copy(root.matrixWorld).invert());
        // (an emote needs both hands from the first beat: put away at once, not swept past the body by arms that are already dancing)
        if (stowed && wasStowed === false && !acted) for (const k of Object.keys(stows)) if (stows[k].hand) { sheathing[k] = 0; stows[k].path = stows[k].paths[s.sheatheStyle || 'walk'] || null; } // (1.74.26) and which way home
        if (!stowed) for (const k of Object.keys(sheathing)) delete sheathing[k];
        if (!stowed && wasStowed === true) {
          // (1.13.8) drawn: quickly for a blow (it needs the weapon now), unhurried when you simply start to run
          drawT = move || attackLeft > 0 ? 0.16 : 0.42 * (spec.stow.time || 0.7) / 0.7;
          for (const k of Object.keys(stows)) if (stows[k].hand) drawing[k] = 0;
        }
        if (stowed) for (const k of Object.keys(drawing)) delete drawing[k];
        wasStowed = stowed;
        const T = spec.stow.time || 0.7;
        for (const k of Object.keys(drawing)) {
          drawing[k] += dt;
          const f = 1 - drawing[k] / drawT;
          if (f <= 0) { delete drawing[k]; continue; }
          const st = stows[k];
          const w = f < 0.25 ? shSmooth(f / 0.25) : f < SW_HOME ? 1 : 1 - shSmooth((f - SW_HOME) / (1 - SW_HOME));
          reachArm(st, root.localToWorld(handPath(st, f, tmpP).clone()), w);
        }
        for (const k of Object.keys(sheathing)) {
          const st = stows[k], P = st.path, TT = P ? P.time : T;
          const f0 = sheathing[k] / TT;
          sheathing[k] += dt;
          const f = sheathing[k] / TT;
          if (f >= 1) { delete sheathing[k]; continue; }
          if (P) {
            // (1.74.26) a keyed path: the right hand carries the grip along it; the left holds the scabbard's mouth at
            // the hip (noto 'hip') or rides the blade just above the guard (noto 'blade', upright before the face)
            pathPose(st, P, f);
            const k0 = P.keys[0].f;
            const w = f < k0 ? shSmooth(f / k0) : f < P.homeF ? 1 : 1 - shSmooth((f - P.homeF) / (1 - P.homeF));
            const along = P.along != null ? P.along : st.noto ? st.noto.along : 0;
            if (st.noto) {
              const wl = f < k0 * 0.8 ? shSmooth(f / (k0 * 0.8)) : f < P.homeF + 0.06 ? 1 : 1 - shSmooth((f - P.homeF - 0.06) / Math.max(0.05, 0.94 - P.homeF));
              const ck = P.noto === 'click' ? P.keys.find((K) => K.click) : null;
              const mouth = ck && f < P.keys[P.keys.length - 2].f ? tmpP.set(0, 0, along).applyQuaternion(ck.quat).add(ck.pos) // (1.74.27) held still where the push ends
                : P.noto === 'blade' && f < P.homeF ? tmpP.set(0, 0, along).applyQuaternion(st.pathQ).add(st.pathP) : tmpP.set(0, 0, st.noto.along).applyQuaternion(st.quat).add(st.pos);
              reachArm(st.noto, root.localToWorld(mouth.clone()), Math.max(0, Math.min(1, wl)));
            }
            reachArm(st, root.localToWorld(st.pathP.clone()), w);
            for (const K of P.keys) {
              if (!K.click || !(f0 < K.f && f >= K.f)) continue;
              const at = K.home ? tmpP.set(0, 0, along).applyQuaternion(st.quat).add(st.pos) : tmpP.set(0, 0, P.shine != null ? P.shine : along * 0.5).applyQuaternion(st.pathQ).add(st.pathP); // (1.74.26) the shine at the guard
              sheathClick = { pos: root.localToWorld(at.clone()), style: Object.keys(st.paths).find((n) => st.paths[n] === P) || 'walk' };
            }
            continue;
          }
          if (st.noto) {
            // (1.74.24) the left hand at the scabbard's mouth first, the blade drawn back across and slid home through it
            const wl = f < 0.22 ? shSmooth(f / 0.22) : f < 0.84 ? 1 : 1 - shSmooth((f - 0.84) / 0.16);
            const mouth = tmpP.set(0, 0, st.noto.along).applyQuaternion(st.quat).add(st.pos);
            reachArm(st.noto, root.localToWorld(mouth.clone()), wl);
            if (f0 < SH_HOME && f >= SH_HOME) sheathClick = { pos: root.localToWorld(mouth.clone()), style: 'walk' };
          }
          const w = f < 0.25 ? shSmooth(f / 0.25) : f < SW_HOME ? 1 : 1 - shSmooth((f - SW_HOME) / (1 - SW_HOME));
          // the hand: out to the side first (2.4), then to the scabbard's mouth (or over the shoulder), then home
          reachArm(st, root.localToWorld(handPath(st, f, tmpP).clone()), w);
        }
        if (Object.keys(sheathing).length || Object.keys(drawing).length) root.updateMatrixWorld(true);
      }
      emoteFx = null;
      if (acted || emoW > 0) emoteFx = actedFx;
      else if (s.emote && s.emote.startsWith('posed:') && !s.moving && !s.dead) {
        // (1.19.3) the posed emotes: eased in over a moment, held until they move
        if (!poser) poser = makeEmotePoser({ root, byName, reachArm, bendBone, turnBone: (bone, from, to, w) => { ikRest.push([bone, bone.quaternion.clone()]); turnBone(bone, from, to, w); }, handL, handR }); // (1.71.13) the hand it turns is put back too
        posedAt += dt;
        const env = Math.min(1, posedAt / 0.4);
        emoteFx = poser.pose(s.emote.slice(6), posedAt, env * env * (3 - 2 * env), genderOf(spec) === 'f');
        root.updateMatrixWorld(true);
      }
      if (this.avatarBody) {
        faceTime+=dt;
        const emote=(!s.dead && !s.moving && s.emote?.startsWith('posed:')) ? s.emote.slice(6) : '';
        const attacking=!s.dead && (attackLeft>0 || !!move || s.spinning || s.attackStart);
        seatHands(this.avatarBody.skeleton);
        animateDigits(this.avatarBody.skeleton,dt,shapeHands(emote,attacking,this.armed !== false && !stowed && !s.dead),faceTime,emote,attacking);
        (this.life ||= makeLife(this.avatarBody)).update(dt,{ moving:s.moving, busy:attacking || hitLeft>0, emote, dead:s.dead, look:s.look || null },ikRest);
        animateFace(this.avatarBody,dt,faceTime,emote,attacking,s.dead,this.life.lid,this.life.gaze);
      }
      if (anchors.idle || anchors.run) {
        // (0.97.2) how much she stands or runs (and nothing else moves her arms): the staff held her own way
        const free = !s.dead && !s.spinning && !stowed; // (as a cast begins it fades with the stance it belongs to, 0.1 s: let go at once, her arms jumped in one picture)
        const wOf = (a) => (free && a && (a.isRunning() || a === current) ? a.getEffectiveWeight() : 0);
        const idleW = wOf(actions.idle), runW = wOf(actions.run);
        root.updateMatrixWorld(true);
        const inv = tmpM.copy(root.matrixWorld).invert();
        placeAnchors(inv, actions.run && runW > 0.01 ? actions.run.time / actions.run.getClip().duration : null);
        if (anchors.idle) anchors.idle.w = idleW;
        if (anchors.run) anchors.run.w = runW;
        if (anchors.hip) anchors.hip.w = idleW;
        for (const an of Object.values(anchors)) {
          if (an.w < 0.01) continue;
          const pole = an.poleM ? an.poleM.clone().applyQuaternion(an.yaw).transformDirection(root.matrixWorld) : null;
          reachArm(an, root.localToWorld(an.pos.clone()), an.w, pole);
        }
        root.updateMatrixWorld(true);
      }
      if (bow) {
        let aimW = 0;
        for (const a of aiming) if (playing(a)) aimW += a.getEffectiveWeight();
        const slung = (!!s.walk || (!!s.emote && !s.moving)) && !s.dead && !move && attackLeft <= 0 && aimW < 0.05 && stows.main;
        const gripped = this.avatarBody && !s.dead && !slung && sheathing.main == null && drawing.main == null;
        bow.update(s.dead ? 0 : Math.min(1, aimW), slung && sheathing.main == null ? stows.main : null, (slung && sheathing.main != null) || (!slung && drawing.main != null && stows.main) ? (p, q) => sheathPose('main', p, q) : null, gripped ? () => closeFist(hand, bow.group, palm, 'y') : null); // (1.13.8) drawn from her back too
      }
      if (!s.dead && s.clearArms !== false) clearTheArms(dt); // (1.23) the arms out of the body; select screen opts out to keep slung hands stable
      // (0.96.2) how much the walk is playing (and nothing else is moving the arms): weapons are carried clear of the legs
      const walkW = actions.walk && (actions.walk.isRunning() || actions.walk === current) && !s.dead && !s.spinning && !move && attackLeft <= 0 ? actions.walk.getEffectiveWeight() : 0;
      if (stand && weapon) weapon.visible = this.armed !== false;
      for (const k in sheaths) sheaths[k].group.visible = true; // (24 Dec) (the select screen hides an empty one)
      if (weapon) {
        // In the hand, at the grip angle, blending to the trailing pose while the run plays.
        root.updateMatrixWorld(true);
        tmpM.copy(root.matrixWorld).invert().multiply(hand.matrixWorld).decompose(tmpP, tmpQ, tmpS);
        weapon.position.copy(palm).applyMatrix4(tmpM);
        // The two clip sets hold the blade differently; blend by how much each is playing.
        // (an action that has never played still reports full weight, so ask if it is running)
        let libW = 0;
        for (const a of library) if (playing(a)) libW += a.getEffectiveWeight();
        if (spec.gripTilt != null) gripQ.copy(tripoGrip).slerp(libraryGrip, Math.min(1, libW));
        else gripQ.copy(libraryGrip); // every clip of this character holds the blade forward
        weapon.quaternion.copy(tmpQ).multiply(gripQ);
        const runW = actions.run && actions.run.isRunning() && !s.dead && !s.spinning && !move && attackLeft <= 0 ? actions.run.getEffectiveWeight() : 0;
        if (spec.trail && runW > 0.01) weapon.quaternion.slerp(trailQ, runW);
        if (walkMainQ && walkW > 0.01) weapon.quaternion.slerp(walkMainQ, walkW * spec.walkCarry.w);
        // (2.112.0) a spear thrust goes in point first: the sword's lunge it is played on begins with the blade behind the shoulder, so the light went out ahead of her while the spear pointed back
        if (pointQ && move && !move.winding && (move.def === moves.lunge || move.def === moves.dash)) { const u = Math.min(1, move.t / 0.07), v = Math.max(0, Math.min(1, (move.t - 0.36) / 0.2)); weapon.quaternion.slerp(pointQ, u * u * (3 - 2 * u) * (1 - v * v * (3 - 2 * v))); }
        // (1.16.11) never into the ground: a long weapon (the Reaper's scythe) swung low by a sword's moves is tilted
        // about the hand just enough that neither end goes under the feet
        if (!stowed) {
          weapon.updateMatrix();
          clrA.set(0, 0, bladeLen).applyMatrix4(weapon.matrix);
          clrB.set(0, 0, -buttLen).applyMatrix4(weapon.matrix);
          const reach = clrA.distanceTo(weapon.position), back = clrB.distanceTo(weapon.position);
          const floor = 0.04 * (reach + back);
          if (reach > 1e-4 && (clrA.y < floor || (back > 1e-4 && clrB.y < floor))) {
            clrD.copy(clrA).sub(weapon.position).divideScalar(reach);
            const lo = (floor - weapon.position.y) / reach;
            const hi = back > 1e-4 ? (weapon.position.y - floor) / back : 1;
            const want = THREE.MathUtils.clamp(lo <= hi ? THREE.MathUtils.clamp(clrD.y, lo, hi) : (lo + hi) / 2, -0.98, 0.98);
            if (Math.abs(want - clrD.y) > 1e-3) {
              const flat = Math.hypot(clrD.x, clrD.z) || 1, k = Math.sqrt(1 - want * want) / flat;
              clrQ.setFromUnitVectors(clrD, clrB.set(clrD.x * k, want, clrD.z * k).normalize());
              weapon.quaternion.premultiply(clrQ);
            }
          }
        }
        if (!s.dead && !(stowed && stows.main) && sheathing.main == null && drawing.main == null) clearBlade(weapon, mainClear, -buttLen, bladeLen, dt); // (1.23) and the blade
        if (this.avatarBody && !s.dead && !(stowed && stows.main) && sheathing.main == null && drawing.main == null) closeFist(hand, weapon, palm);
        const sh = sheathFor('main', weapon);
        if (sh) { putAway(sh, 'main'); sh.scale.copy(weapon.scale); }
        if (stowed && stows.main) {
          if (sheathing.main != null) sheathPose('main', weapon.position, weapon.quaternion);
          else putAway(weapon, 'main');
        } else if (drawing.main != null && stows.main) sheathPose('main', weapon.position, weapon.quaternion); // (1.13.8)
      }
      if (held.length) {
        root.updateMatrixWorld(true);
        const inv = tmpM.copy(root.matrixWorld).invert();
        for (const h of held) {
          if (h.mode === 'blade') {
            const hm = new THREE.Matrix4().multiplyMatrices(inv, h.hand.matrixWorld);
            hm.decompose(tmpP, tmpQ, tmpS);
            h.obj.position.copy(h.palm).applyMatrix4(hm);
            h.obj.quaternion.copy(tmpQ).multiply(h.grip);
            if (walkOffQ && walkW > 0.01 && h.hand.name === spec.offhand) h.obj.quaternion.slerp(walkOffQ, walkW * spec.walkCarry.w);
            if (!s.dead && !(stowed && stows.off) && sheathing.off == null && drawing.off == null) clearBlade(h.obj, h.clear || (h.clear = {}), h.z0, h.z1, dt); // (1.23)
            if (this.avatarBody && !s.dead && !(stowed && stows.off) && sheathing.off == null && drawing.off == null) closeFist(h.hand, h.obj, h.palm);
            if (h.hand.name === spec.offhand && stows.off) {
              const sh = sheathFor('off', h.obj);
              if (sh) { putAway(sh, 'off'); sh.scale.copy(h.obj.scale); }
              if (stowed) {
                if (sheathing.off != null) sheathPose('off', h.obj.position, h.obj.quaternion);
                else putAway(h.obj, 'off');
              } else if (drawing.off != null) sheathPose('off', h.obj.position, h.obj.quaternion); // (1.13.8)
            }
          } else {
            // a staff stays upright, leaning the way the forearm points (forward when casting)
            const fore = h.hand.parent;
            fore.getWorldPosition(staffA);
            h.hand.getWorldPosition(staffB);
            staffB.sub(staffA).transformDirection(inv);
            staffUp.set(0, 1, 0).addScaledVector(staffB, 0.35).normalize();
            // (0.97.2) upright at her side standing, trailing behind her running
            let slideW = 0, slideAn = null;
            for (const an of [anchors.idle, anchors.run]) {
              if (!an || an.w < 0.01) continue;
              staffUp.lerp(an.dir, an.w).normalize();
              if (an.w > slideW) { slideW = an.w; slideAn = an; }
            }
            // a cast that swings the staff says which way it points at each moment (spec.staffDir), as much as it is playing
            for (const [a, keys] of staffLed) {
              if (!(playing(a))) continue;
              const w = a.getEffectiveWeight();
              if (w > 0.01) staffUp.lerp(ledDir.fromArray(track(keys, a.time)).normalize(), Math.min(1, w)).normalize();
            }
            // fallen, it goes down with her and lies out beside her hand (it stood on by itself, straight up through her)
            const fell = riseId && rising > 0 ? 1 - Math.min(1, riseT / 0.62) : current === actions.death && actions.death ? Math.min(1, Math.max(0, (actions.death.time - 0.04) / 0.75)) : 0, // (up with her as she rises)
              down = fell * fell * (3 - 2 * fell);
            if (down > 0) staffUp.lerp(fellDir.set(0.5, 0.02, 0.86), down).normalize();
            h.obj.quaternion.setFromUnitVectors(zAxis, staffUp);
            if (fistHole && !(stowed && stows.main)) {
              // bend the wrist so the fist closes round the staff, knuckles along it, as a hand holds a
              // walking stick (0.48.1): the smallest turn of the hand that lines its fist up with the staff
              const hm0 = new THREE.Matrix4().multiplyMatrices(inv, h.hand.matrixWorld);
              hm0.decompose(tmpP, tmpQ, tmpS);
              holeW.copy(fistHole).applyQuaternion(tmpQ);
              wantW.copy(staffUp);
              if (holeW.dot(wantW) < 0) wantW.negate(); // the hole runs both ways: turn the short way
              twistQ.setFromUnitVectors(holeW, wantW); // in the model's space...
              const ang = holeW.angleTo(wantW);
              if (ang > 1.4) twistQ.slerp(IDENTITY_Q, 1 - 1.4 / ang); // at most ~80°: a wrist bends only so far
              twistQ.premultiply(tmpQ.clone().invert()).multiply(tmpQ); // ...as a turn of the hand itself
              handRest.copy(h.hand.quaternion);
              handBent = h.hand;
              h.hand.quaternion.multiply(twistQ);
              h.hand.updateMatrixWorld(true);
            }
            const hm = new THREE.Matrix4().multiplyMatrices(inv, h.hand.matrixWorld);
            h.obj.position.copy(h.palm).applyMatrix4(hm);
            if (slideAn) {
              // slide it through her hand: its foot on the ground (standing), or held near its foot (running)
              let firstMesh = null;
              h.obj.traverse((o) => { if (!firstMesh && o.isMesh) firstMesh = o; });
              if (!staffSpan || staffSpan.key !== (firstMesh && firstMesh.uuid)) {
                const bb = new THREE.Box3();
                h.obj.updateMatrixWorld(true);
                const invO = new THREE.Matrix4().copy(h.obj.matrixWorld).invert();
                h.obj.traverse((o) => { if (o.isMesh) { o.geometry.computeBoundingBox(); bb.union(o.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(invO, o.matrixWorld))); } });
                staffSpan = [bb.min.z, bb.max.z];
                staffSpan.key = firstMesh && firstMesh.uuid; // (a new look is measured again)
              }
              const sc = h.obj.scale.x, axis = staffUp;
              let t;
              if (slideAn.def.ground) t = axis.y > 0.2 ? (groundY + 0.01 - (h.obj.position.y + axis.y * staffSpan[0] * sc)) / axis.y : 0;
              else t = -(staffSpan[0] + (slideAn.def.hold || 0.2) * (staffSpan[1] - staffSpan[0])) * sc;
              h.obj.position.addScaledVector(axis, t * slideW);
              if (this.avatarBody && !(stowed && stows.main)) { // (24 Dec) the shaft itself in her fist, where it bends
                const c = shaftOf(h.obj).at(-t * slideW / sc);
                h.obj.position.sub(ffS.set(c.a * sc, c.b * sc, 0).applyQuaternion(h.obj.quaternion));
              }
            }
            if (down > 0) {
              const S = spanOf(h);
              h.obj.position.addScaledVector(staffUp, -S.z0 * h.obj.scale.x * 0.85 * down); // held by its foot, as it were: none of it back across her
              const off = 0.16 * Math.min(1, fell * 6) / tpl.scale; // her grip opens and it tips away from her: clear of her knees as they fold
              h.obj.position.x += 0.5 * off; h.obj.position.z += 0.86 * off;
              h.obj.position.y = Math.max(h.obj.position.y + ((groundY + 0.05 / tpl.scale) - h.obj.position.y) * down, groundY + 0.03 / tpl.scale);
            }
            // a cast swings it past the body: turned out of it as a blade is (its ends measured, so any staff will do)
            const settling = anchors.idle && !s.moving && anchors.idle.w < 0.98; // (and on the way back to her side)
            const casting = !!move || attackLeft > 0 || settling || (h.clear && h.clear.q && h.clear.q.w < 0.99999);
            // (falling, only once it is well on its way down: any sooner and it was flicked back over her shoulder first)
            const dying = !!actions.death && (current === actions.death || (!!riseId && rising > 0));
            if ((dying ? down > 0.25 && down < 0.95 : casting) && !stowed) {
              spanOf(h);
              clearBlade(h.obj, h.clear || (h.clear = {}), h.span.z0, h.span.z1, dt);
            }
            if (stowed && stows.main) {
              // (0.97) across her back
              if (sheathing.main != null) sheathPose('main', h.obj.position, h.obj.quaternion);
              else putAway(h.obj, 'main');
            } else if (drawing.main != null && stows.main) sheathPose('main', h.obj.position, h.obj.quaternion); // (1.13.8)
          }
        }
      }
      if (this.avatarBody) turnWrists(this.avatarBody.skeleton);
    },
    /**
     * (24 Dec) Standing to be looked at: the select screen and the character creator (stances.js), in place of update(). stance: one of STANCES; look:
     * { yaw, pitch } or null. Returns { spark, at }: a mage's light above the palm, how bright and where (world), or null.
     */
    stand(dt, { stance, look = null }) {
      const fit = this.avatarBody ? this.avatarBody.userData.fit : null;
      if (stand && stand.fit !== fit) stand = null; // (2.66.0) another body: other lengths
      if (!stand) {
        const copy = SkeletonUtils.clone(tpl.scene);
        if (fit) fitCopy(copy, fit);
        stand = { fit, P: makePoser(copy, []), pairs: null, stander: null, res: { main: {}, off: {} }, hold: {}, palms: {}, fx: { spark: 0, at: new THREE.Vector3() } };
        stand.pairs = stand.P.bones.map((b) => [byName(b.name), b]).filter(([a]) => a);
      }
      if (!stand.stander || stand.stander.stance !== stance) stand.stander = makeStander(stance, (this.avatarBody ? this.avatarBody.id : 1) % 97);
      if (handBent) { handBent.quaternion.copy(handRest); handBent = null; }
      for (let i = ikRest.length - 1; i >= 0; i--) ikRest[i][0].quaternion.copy(ikRest[i][1]);
      ikRest.length = 0;
      faceTime += dt;
      const skel = this.avatarBody && this.avatarBody.skeleton, o = stand.stander.step(dt, { look, still: calm.still }), P = stand.P, armed = this.armed !== false;
      if (skel) seatHands(skel);
      if (this.avatarBody && stand.solesOf !== this.avatarBody.geometry) { stand.solesOf = this.avatarBody.geometry; P.soles = solesOf(this.avatarBody); } // (2.37.0) the soles it stands on
      // what is in the hands, measured
      const H = stand.hold, has = (key, obj, h, kind) => {
        if (!obj || !h || !armed || (stance[key] && stance[key].sheathed) || !stance[key]) { H[key] = null; return; }
        const id = uuidOf(obj);
        if (H[key] && H[key].id === id) return;
        const k = obj.scale.x, Z = kind === 'bow' ? 'y' : 'z', S = kind === 'bow' ? bow.span() : spanOf(H[`${key}S`] = { obj });
        H[key] = { id, obj, kind, side: h.name[0], unit: tpl.scale, z0: (kind === 'bow' ? S.min[Z] : S.z0) * k, z1: (kind === 'bow' ? S.max[Z] : S.z1) * k };
      };
      const staff = held.find((h) => h.mode === 'staff'), off = held.find((h) => h.mode === 'blade');
      has('main', weapon || (staff && staff.obj) || (bow && bow.group), hand, bow ? 'bow' : staff ? 'staff' : 'blade');
      has('off', off && off.obj, off && off.hand, 'blade');
      for (const k of ['L', 'R']) stand.palms[k] = (skel && gripPoint(skel, `${k}_Hand`, seat.r[k], stand.palms[k])) || palm;
      stand.res.unit = tpl.scale; stand.res.stow = null;
      if (stance.lHilt && armed && stows.main) {
        if (!stand.hilt) { stand.hilt = { pos: new THREE.Vector3(), dir: new THREE.Vector3() }; standPose(P, stance, o, H, stand.palms, stand.res); }
        // (where the hip has it, in this very pose: the poser's own hip, not last frame's)
        const st = stows.main; stowP.setFromMatrixPosition(P.bone('Hip').matrixWorld);
        stowF.copy(P.axis('Hip', AHEAD)); stowY.setFromAxisAngle(Y_AXIS, Math.atan2(-stowF.z, stowF.x));
        stand.hilt.pos.copy(st.atM).applyQuaternion(stowY).add(stowP); stand.hilt.dir.set(0, 0, 1).applyQuaternion(st.qM).applyQuaternion(stowY);
        stand.res.stow = stand.hilt;
      }
      standPose(P, stance, o, H, stand.palms, stand.res);
      for (const [a, b] of stand.pairs) { a.quaternion.copy(b.quaternion); if (a.name === 'Hip') a.position.copy(b.position); }
      root.updateMatrixWorld(true);
      if (skel) {
        const A = o.act && ACTS[o.act];
        for (const k of ['L', 'R']) {
          const holds = (H.main && H.main.side === k) || (H.off && H.off.side === k);
          let S = holds ? seat.grip[k] || SHAPES.fist : SHAPES[stance[k === 'L' ? 'lShape' : 'rShape']] || SHAPES.relaxed;
          if (!holds && k === 'L' && A && A.left && o.k > 0.4) S = SHAPES[A.left];
          if (!holds && k === 'L' && A && A.spark && o.k > 0.3) S = SHAPES.cast;
          if (stance.lHilt && k === 'L' && !armed) S = SHAPES.relaxed;
          if (holds && A && A.grip === 'open' && k === 'R' && o.u > 0.42 && o.u < 0.58) S = SHAPES.soft; // the grip let go a little, and taken again
          handShapes[k] = S;
        }
        animateDigits(skel, dt, handShapes, faceTime, '', false);
        (this.life ||= makeLife(this.avatarBody)).update(dt, { standing: true, look }, ikRest);
        animateFace(this.avatarBody, dt, faceTime, '', false, false, this.life.lid, this.life.gaze);
        root.updateMatrixWorld(true);
        turnWrists(skel);
      }
      root.updateMatrixWorld(true);
      const inv = tmpM.copy(root.matrixWorld).invert();
      placeStows(inv);
      const place = (key, obj, q0) => {
        const r = stand.res[key], h = H[key];
        if (!h || !r.on) return;
        const hb = r.side === 'L' ? byName('L_Hand') : byName('R_Hand');
        sdF.copy(stand.palms[r.side]).applyMatrix4(hb.matrixWorld).applyMatrix4(inv); // the middle of the fist
        const hm = sdM.multiplyMatrices(inv, hb.matrixWorld);
        hm.decompose(sdP, sdQ, sdS);
        if (r.tip) sdD.copy(sdF).sub(r.tip).normalize().multiplyScalar(r.foot > r.along ? -1 : 1); // stood on the ground: from its foot through the fist
        else { sdD.set(0, 0, 1).applyQuaternion(q0).applyQuaternion(sdQ); if (r.flip) sdD.negate(); } // along the fist
        const e = r.edge ? sdE.copy(r.edge) : sdE.set(1, 0, 0).applyQuaternion(q0).applyQuaternion(sdQ);
        e.addScaledVector(sdD, -e.dot(sdD)).normalize();
        if (h.kind === 'bow') sdB.makeBasis(e, sdD, sdC.crossVectors(e, sdD)); else sdB.makeBasis(e, sdC.crossVectors(sdD, e), sdD);
        sdQ.setFromRotationMatrix(sdB);
        sdP.copy(r.tip ? r.tip : sdF).addScaledVector(sdD, r.tip ? -r.foot : -r.along);
        { // the handle's own middle in the palm
          const sc = h.obj.scale.x, c = shaftOf(h.obj, h.kind === 'bow' ? 'y' : 'z').at(r.along / sc);
          sdP.sub(ffS.set(c.a * sc, h.kind === 'bow' ? 0 : c.b * sc, h.kind === 'bow' ? c.b * sc : 0).applyQuaternion(sdQ));
        }
        if (h.kind === 'bow') bow.update(0, { pos: sdP, quat: sdQ }); else { obj.position.copy(sdP); obj.quaternion.copy(sdQ); }
      };
      if (weapon) {
        const sh = sheathFor('main', weapon);
        if (sh) { sh.visible = armed && !!(stance.main && stance.main.sheathed || spec.stow.sheathLook); putAway(sh, 'main'); sh.scale.copy(weapon.scale); }
        if (stance.main && stance.main.sheathed && stows.main) { putAway(weapon, 'main'); weapon.visible = armed && (!!sh || !spec.stow.sheathLook); } else place('main', weapon, libraryGrip); // (never a bare blade while its scabbard is on the way)
      } else if (staff) place('main', staff.obj, forwardGripOf(staff.hand));
      else if (bow) place('main', bow.group, forwardGripOf(hand));
      if (off) {
        const sh = sheathFor('off', off.obj);
        if (sh) { sh.visible = false; putAway(sh, 'off'); }
        if (stance.off) place('off', off.obj, off.grip); else if (stows.off) putAway(off.obj, 'off');
      }
      const F = stand.fx, lh = byName('L_Hand');
      F.spark = o.spark || 0;
      if (F.spark > 0 && lh) { F.unit = P.H * root.getWorldScale(sdS).y; F.at.copy(stand.palms.L).applyMatrix4(lh.matrixWorld); F.at.y += 0.045 * F.unit; }
      return F;
    },
    /** (tests) The stander, to ask for one of the small things. */
    get stander() { return stand && stand.stander; },
  };
}

/**
 * A scabbard (0.97) fitted to a blade: measured from the weapon itself (grip at the origin, blade along +Z),
 * from just past the guard (the widest part near the grip) to the tip, a little wider than the blade.
 * Leather, with a metal throat and chape. Built in the weapon's own units; it takes the weapon's scale.
 */
const SHEATH_LEATHER = new THREE.MeshStandardMaterial({ color: 0x3a2416, roughness: 0.75, metalness: 0.05 });
const SHEATH_METAL = new THREE.MeshStandardMaterial({ color: 0xb39255, roughness: 0.35, metalness: 0.8 });
export function makeSheath(obj) {
  obj.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(obj.matrixWorld).invert();
  const pts = [];
  const v = new THREE.Vector3(), m = new THREE.Matrix4();
  obj.traverse((o) => {
    if (!o.isMesh || !o.geometry.attributes.position) return;
    m.multiplyMatrices(inv, o.matrixWorld);
    const p = o.geometry.attributes.position;
    const step = Math.max(1, Math.floor(p.count / 4000));
    for (let i = 0; i < p.count; i += step) { v.fromBufferAttribute(p, i).applyMatrix4(m); pts.push(v.x, v.y, v.z); }
  });
  if (!pts.length) return null;
  let tip = -Infinity;
  for (let i = 2; i < pts.length; i += 3) tip = Math.max(tip, pts[i]);
  if (!(tip > 0)) return null;
  // the guard: the widest part near the grip (in any direction across the blade)
  const N = 40, rad = new Array(N).fill(0);
  for (let i = 0; i < pts.length; i += 3) {
    const z = pts[i + 2];
    if (z < 0) continue;
    const b = Math.min(N - 1, Math.floor((z / tip) * N));
    rad[b] = Math.max(rad[b], Math.hypot(pts[i], pts[i + 1]));
  }
  let guard = 0;
  for (let b = 0; b < N * 0.45; b++) if (rad[b] > rad[guard]) guard = b;
  const from = ((guard + 1.5) / N) * tip;
  // the blade's cross-section, along its own flat (a blade need not lie square to the file's axes)
  let sx = 0, sy = 0, n = 0;
  const bp = [];
  for (let i = 0; i < pts.length; i += 3) {
    const z = pts[i + 2];
    if (z < ((guard + 2) / N) * tip || z > 0.97 * tip) continue;
    bp.push(pts[i], pts[i + 1], z); sx += pts[i]; sy += pts[i + 1]; n++;
  }
  if (n < 10) return null;
  const mx = sx / n, my = sy / n;
  let cxx = 0, cyy = 0, cxy = 0;
  for (let i = 0; i < bp.length; i += 3) { const dx = bp[i] - mx, dy = bp[i + 1] - my; cxx += dx * dx; cyy += dy * dy; cxy += dx * dy; }
  const th = 0.5 * Math.atan2(2 * cxy, cxx - cyy), c = Math.cos(th), sn = Math.sin(th);
  const lo = new Array(N).fill(Infinity), hi = new Array(N).fill(-Infinity), loY = new Array(N).fill(Infinity), hiY = new Array(N).fill(-Infinity);
  for (let i = 0; i < bp.length; i += 3) {
    const dx = bp[i] - mx, dy = bp[i + 1] - my, u = dx * c + dy * sn, w = -dx * sn + dy * c;
    const b = Math.min(N - 1, Math.floor((bp[i + 2] / tip) * N));
    lo[b] = Math.min(lo[b], u); hi[b] = Math.max(hi[b], u); loY[b] = Math.min(loY[b], w); hiY[b] = Math.max(hiY[b], w);
  }
  const ws = [], ts = [];
  for (let b = 0; b < N; b++) if (hi[b] > lo[b]) { ws.push(hi[b] - lo[b]); ts.push(hiY[b] - loY[b]); }
  if (ws.length < 3) return null;
  const pct = (a, f) => a.slice().sort((p, q) => p - q)[Math.min(a.length - 1, Math.floor(a.length * f))];
  const bw = pct(ws, 0.8), bt = pct(ts, 0.8);
  const x0 = -bw / 2, x1 = bw / 2, y0 = -bt / 2, y1 = bt / 2;
  const len = tip * 1.03 - from, cx = mx, cy = my;
  const hw = (x1 - x0) * 0.56 + tip * 0.005, ht = (y1 - y0) * 0.56 + tip * 0.007; // flat like the blade, a little over it
  const body = new THREE.CylinderGeometry(0.62, 1, len, 16).rotateX(Math.PI / 2).scale(hw, ht, 1).rotateZ(th).translate(cx, cy, from + len / 2);
  const throat = new THREE.CylinderGeometry(1.08, 1.08, tip * 0.05, 16).rotateX(Math.PI / 2).scale(hw, ht, 1).rotateZ(th).translate(cx, cy, from + tip * 0.025);
  const chape = new THREE.CylinderGeometry(0.12, 0.66, tip * 0.09, 16).rotateX(Math.PI / 2).scale(hw, ht, 1).rotateZ(th).translate(cx, cy, from + len - tip * 0.045);
  const group = new THREE.Group();
  for (const [g, mat] of [[body, SHEATH_LEATHER], [throat, SHEATH_METAL], [chape, SHEATH_METAL]]) {
    const mesh = new THREE.Mesh(g, mat);
    mesh.castShadow = true;
    mesh.userData.keepMat = true;
    group.add(mesh);
  }
  return group;
}

/**
 * A bow in the left hand, made here so its string can be drawn: the string runs from the limb
 * tips to the drawing hand while that hand is pulled back behind the bow, with an arrow on it,
 * and snaps straight when the hand lets go. While shooting, the bow points down the bow arm and
 * stands upright; otherwise it is carried upright, turned with her hips.
 */
function makeBow(wood, stringMat, scale, root, hand, palm, drawHand, shoulder, hip) {
  const group = new THREE.Group(); // bow space, in metres: +X toward the target, +Y up the bow
  group.scale.setScalar(1 / scale);
  const L = 0.62;
  const pts = [[-0.19, L], [-0.08, L * 0.78], [-0.015, L * 0.42], [0, 0], [-0.015, -L * 0.42], [-0.08, -L * 0.78], [-0.19, -L]].map(([x, y]) => new THREE.Vector3(x, y, 0));
  const limbs = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, 0.02, 6), wood);
  const leather = new THREE.MeshStandardMaterial({ color: 0x3a2618, roughness: 0.8 });
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 8), leather);
  const top = pts[0], bottom = pts[6];
  const segGeo = new THREE.CylinderGeometry(0.006, 0.006, 1, 4).translate(0, 0.5, 0);
  const upper = new THREE.Mesh(segGeo, stringMat);
  const lower = new THREE.Mesh(segGeo, stringMat);
  const arrow = new THREE.Group();
  const shaftMat = new THREE.MeshStandardMaterial({ color: 0xc9b48a, roughness: 0.7 });
  arrow.add(new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.78, 5).rotateZ(-Math.PI / 2).translate(0.39, 0, 0), shaftMat));
  arrow.add(new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.08, 5).rotateZ(-Math.PI / 2).translate(0.8, 0, 0), stringMat));
  const fl = new THREE.MeshStandardMaterial({ color: 0xd8d0c0, roughness: 0.9, side: THREE.DoubleSide });
  for (const r of [0, Math.PI / 2]) arrow.add(new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.035).translate(0.08, 0, 0).rotateX(r), fl));
  group.add(limbs, grip, upper, lower, arrow);
  group.traverse((o) => {
    if (o.isMesh) o.castShadow = true;
  });
  root.add(group);
  let model = null;
  const inv = new THREE.Matrix4(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), qa = new THREE.Quaternion(), qc = new THREE.Quaternion();
  const hp = new THREE.Vector3(), sp = new THREE.Vector3(), dp = new THREE.Vector3(), tmp = new THREE.Vector3(), sc = new THREE.Vector3();
  const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3();
  const hipBind = new THREE.Quaternion();
  root.updateMatrixWorld(true);
  inv.copy(root.matrixWorld).invert();
  m.multiplyMatrices(inv, hip.matrixWorld).decompose(tmp, hipBind, sc);
  hipBind.invert();
  const tilt = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -0.85); // carried slanting forward, not upright over her shoulder
  const local = (bone, out) => out.setFromMatrixPosition(m.multiplyMatrices(inv, bone.matrixWorld));
  const seg = (mesh, a, b) => {
    mesh.position.copy(a);
    tmp.subVectors(b, a);
    mesh.scale.set(1, tmp.length(), 1);
    mesh.quaternion.setFromUnitVectors(Y.set(0, 1, 0), tmp.normalize());
  };
  const rest = new THREE.Vector3(-0.19, 0, 0);
  const nock = new THREE.Vector3();
  return {
    group,
    /** Its ends, along itself. */
    span() { const bb = new THREE.Box3(), i = new THREE.Matrix4().copy(group.matrixWorld).invert(); (model || limbs).traverse((o) => { if (o.isMesh) { o.geometry.computeBoundingBox(); bb.union(o.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(i, o.matrixWorld))); } }); return bb; },
    /** (23 Dec) The bow's own model in place of the bent tube, or a new one when the look changes. */
    setModel(g) {
      if (model) group.remove(model);
      model = g;
      group.add(g);
      limbs.visible = grip.visible = false;
    },
    update(aimW, stow = null, adjust = null, grip = null) {
      root.updateMatrixWorld(true);
      inv.copy(root.matrixWorld).invert();
      hp.copy(palm).applyMatrix4(m.multiplyMatrices(inv, hand.matrixWorld)); // the grip, in her palm
      local(shoulder, sp);
      local(drawHand, dp);
      // aiming: down the bow arm, upright
      X.subVectors(hp, sp).normalize();
      Y.set(0, 1, 0).addScaledVector(X, -X.y).normalize();
      Z.crossVectors(X, Y);
      qa.setFromRotationMatrix(m.makeBasis(X, Y, Z));
      // carried: upright, turned with the hips, leaning forward
      m.multiplyMatrices(inv, hip.matrixWorld).decompose(tmp, qc, sc);
      qc.multiply(hipBind);
      qc.multiply(tilt);
      q.copy(qc).slerp(qa, aimW);
      group.quaternion.copy(q);
      group.position.copy(hp);
      if (stow) {
        // (0.97) slung across her back, the string slack
        group.quaternion.copy(stow.quat);
        group.position.copy(stow.pos);
      }
      if (adjust) adjust(group.position, group.quaternion); // (0.97.1) on its way there
      if (grip) grip();
      group.updateMatrix();
      // the string: to the drawing hand while it is pulled back behind the bow
      tmp.copy(dp).applyMatrix4(m.copy(group.matrix).invert());
      // (0.52: the arrow shows again whenever the hand is drawing, as before 0.50: it is the next arrow
      // coming from the quiver to the string, which is what she is doing)
      const drawn = !stow && !adjust && aimW > 0.4 && tmp.x < -0.24 && tmp.x > -0.72 && Math.abs(tmp.y) < 0.3 && Math.abs(tmp.z) < 0.25;
      nock.copy(drawn ? tmp.set(tmp.x, 0, 0) : rest);
      seg(upper, nock, top);
      seg(lower, nock, bottom);
      arrow.visible = drawn;
      arrow.position.copy(nock);
    },
  };
}

/** Clip time at time t along keys [[t, clipTime], ...] (straight lines between keys). */
function warp(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [t1, c1] = keys[i];
    if (t <= t1) {
      const [t0, c0] = keys[i - 1];
      const k = (t - t0) / Math.max(1e-6, t1 - t0);
      return c0 + (c1 - c0) * k;
    }
  }
  return keys[keys.length - 1][1];
}

/**
 * Swap a hand-built hero's look for its rigged model once that has loaded. The hand-built
 * model's group stays (so position, facing, glow and the parry guard work as before); its body
 * is hidden and its weapon moves into the rigged model's hand.
 */
/** Which model a hero wears (0.42): a rogue with a subclass becomes the ninja. */
// (2.119.0) the masters as fighters: their own bodies, with the keep's moves (tools/models/copy-clips.mjs)
for (const [k, c, g] of [['ysolde', 'warrior', 'f'], ['sable', 'rogue', 'f'], ['halvard', 'mage', 'm'], ['seer', 'mage', 'f']]) Object.defineProperty(RIGGED, `hero_f_${k}`, { get: () => ({ ...RIGGED[`hero_${c}`], ...(c === 'rogue' ? OLD_ROGUE_GAIT : null), url: `models/f_${k}.glb`, gender: g, ...(k === 'seer' ? { hue: 0.3, sat: 1 } : null) /* (Matron Bellamy's coat is red: creatures.js m_mender) */ }), enumerable: true, configurable: true }); // (2.120.0)
Object.defineProperty(RIGGED, 'hero_f_kestrel', { get: () => ({ ...RIGGED.hero_archer, url: 'models/f_kestrel.glb', gender: 'm' }), enumerable: true, configurable: true });
// (2.126.0) Ko Ko, 2 January 2027, of the boats of Brinemark: they "don't look like good fighters": "there's a maid", "and others". They had villagers' bodies. Whoever fights beside the hero looks like somebody one would follow: leather and steel, and a weapon that can be seen
const FIGHTERS = { rowan: ['m', 'warrior', { weaponLook: 'ancient' }], juni: ['f', 'archer', { weaponLook: 'fine' }], ilse: ['f', 'mage', {}], sorrel: ['m', 'mage', { weaponLook: 'fine' }], bess: ['f', 'warrior', { weaponLook: 'cutlass', height: 2 }], pol: ['m', 'warrior', { weaponLook: 'beraxe', height: 2.3, calmRun: 0.8 }], jem: ['m', 'rogue', { weaponLook: 'fine', height: 2.08 }], wat: ['m', 'archer', { weaponLook: 'fine', height: 2 }] };
for (const [k, [g, c, o]] of Object.entries(FIGHTERS)) Object.defineProperty(RIGGED, `hero_f_${k}`, { get: () => ({ ...RIGGED[`hero_${c}`], ...(c === 'rogue' ? OLD_ROGUE_GAIT : null), url: `models/f_${k}.glb`, gender: g, ...o }), enumerable: true, configurable: true });
for (const c of ['warrior', 'archer', 'mage', 'rogue']) {
  for (const g of ['m', 'f']) {
    Object.defineProperty(RIGGED, `hero_keep_${c}_${g}`, { get: () => ({ ...RIGGED[`hero_${c}`], ...(c === 'rogue' ? OLD_ROGUE_GAIT : null), url: `models/keep_${c}_${g}.glb`, gender: g }), enumerable: true, configurable: true });
  }
}

/**
 * (1.33) The keep's newest recruits are young adventurers. The heroes of 1.0 (teenagers; the players' heroes are grown
 * now) are the look of a Common recruit of the class and gender each was made as: a boy with a sword, a girl with a
 * bow, a boy with knives, a girl with a staff. A recruit of the other gender, or of any higher rarity, wears the
 * keep's colours as before, so the young ones are a part of a garrison, never all of it. (Ko Ko, 8 December 2026: "I
 * still want to use the teen models as maybe heroes in wishkeep ... please make sure they don't overlap too much.")
 */
export const YOUNG_RECRUIT = { warrior: 'm', archer: 'f', rogue: 'm', mage: 'f' };
const YOUNG_HEIGHT = { warrior: 1.9, archer: 1.79, rogue: 1.86, mage: 1.77 };
for (const c of Object.keys(YOUNG_RECRUIT)) {
  Object.defineProperty(RIGGED, `hero_young_${c}`, { get: () => ({ ...RIGGED[`hero_${c}`], ...(c === 'rogue' ? OLD_ROGUE_GAIT : null), url: `models/young_${c}.glb`, height: YOUNG_HEIGHT[c], gender: YOUNG_RECRUIT[c] }), enumerable: true, configurable: true });
}
// (sim/mender.js: until she and her paths have bodies of their own, the Mage's, her coat in another colour)
for (const [k, hue, sat] of [['mender', -0.16, 0.8], ['spec_whalesinger', -0.09, 1.1], ['form_whalesinger', -0.05, 1.2], ['spec_soulstitcher', 0.36, 1], ['form_soulstitcher', 0.39, 1.15], ['spec_dawnwing', 0.55, 1.05], ['form_dawnwing', 0.53, 1.25]]) Object.defineProperty(RIGGED, `hero_${k}`, { get: () => (/dawnwing/.test(k) ? { ...RIGGED.hero_warrior, url: 'models/spec_bulwark_p.glb', height: 1.95, gender: 'f', trail: [0.84, 0.5, 0.12], walkCarry: { main: [0.42, 0.9, 0.08], w: 0.85 }, /* (2.112.0) Ko Ko: "dawn wing's weapon is backwards": a sword trails behind a runner, point down, and hers was carried the same way. A spear goes first, its head up and ahead */ weaponLook: 'spear', stow: { main: { bone: 'Spine02', at: [-0.26, -0.1, 0.02], dir: [-0.1, 0.84, 0.53], flat: [-1, 0, 0], reach: { bone: 'R_Upperarm', at: [-0.16, 0.2, -0.06] } }, time: 0.75 } /* (2.103.0) across her back, as a staff is: she rode with it in her fist */, hue: 0.001, sat: 0.16, lift: /form/.test(k) ? 2.9 : 2.3 } /* (2.77.5) a fighter in white and gold, on a fighter's moves: armour for a coat, until she has a body of her own */ : { ...RIGGED.hero_mage, hue, sat, ...(/soulstitcher/.test(k) ? { weaponLook: 'needle' } : null) }), enumerable: false, configurable: true });
export const troopLook = (cls, gender, rar = 0) => (YOUNG_RECRUIT[cls] === gender && !(rar > 0) ? `young_${cls}` : `keep_${cls}_${gender}`);

export function heroLook(cls, spec, eternal = false, outfit = null, form = null) {
  if (form === 'sharpshooter') form = null; // (28 Dec) her dragon grows, never she: "I don't want the player to become a dragon"
  if (form && outfit === 'u' && RIGGED[`hero_form_${form}_u`]) return `form_${form}_u`; // (1.21.3) an earned look's own bossing form (the grown Berserker's)
  if (form && RIGGED[`hero_form_${form}`]) return `form_${form}`; // (1.14) a bossing form comes before everything
  void eternal; // (0.76) the Eternal form came first; (1.19) it is a trail at the feet now, and the hero keeps their own look
  if ((outfit === 'm' || outfit === 'f') && RIGGED[`hero_keep_${cls}_${outfit}`]) return `keep_${cls}_${outfit}`; // (1.9.14) a chosen outfit
  if (outfit === 'u' && spec && RIGGED[`hero_spec_${spec}_u`]) return `spec_${spec}_u`; // (1.20.1) Unmasked, earned
  if (spec && RIGGED[`hero_spec_${spec}`]) return `spec_${spec}`; // (1.16.12) the Mage's; (1.19) every subclass's
  return cls === 'rogue' && spec ? 'ninja' : cls;
}

const lookParts = (cls, id) => Promise.all([loadRigged(id), loadWeapon(cls, RIGGED[id].weaponScale || 1, RIGGED[id].weaponLook || null), loadAvatars()]);
const looksIn = new Map();
/** (2.102.0) Is this look here, so that a hero can change into it at once? Asked for the first time, it is sent for; until it has come (or failed, or a quarter of a minute has gone) whoever asks keeps what they have on. */
export function lookReady(cls, look) {
  const id = `hero_${look}`; if (!RIGGED[id] || !canLoad()) return true; const k = cls + ':' + look; let L = looksIn.get(k);
  if (!L) { L = { ok: false, at: performance.now() }; looksIn.set(k, L); lookParts(cls, id).then(() => { L.ok = true; }, () => { L.ok = true; }); }
  return L.ok || performance.now() - L.at > 15000;
}
export function upgradeHero(model, cls, look = cls) {
  const id = `hero_${look}`;
  model.lookId = look;
  if (!RIGGED[id]) return;
  const both = lookParts(cls, id);
  hideWhileLoading([model.parts.body], both.then(([tpl]) => !!tpl), () => !model.disposed && !model.rig, 60 /* (2.102.0) after four seconds the old figure of blocks stood there, on a slow computer: only when there is truly no model now */); // (0.56.2) no blocky hero first
  both.then(([tpl, made]) => {
    if (!tpl || model.disposed || model.rig) return;
    const rig = instantiate(tpl);
    if (tpl.spec.hue) rig.group.traverse((o) => { if (o.isMesh && o.material && o.material.map) { o.material = o.material.clone(); reHue(o.material, tpl.spec.hue, tpl.spec.sat ?? 1, tpl.spec.lift ?? 1); } });
    const arm = model.parts.arm;
    if (tpl.spec.noWeapon) {
      // (0.92) the Seraph holds nothing; (0.93) its stone glows a little from within, pale gold
      if (tpl.spec.float) rig.group.traverse((o) => { if (o.isMesh && o.material && o.material.emissive) { o.material = o.material.clone(); o.material.emissive.set(0x6a6250); o.material.emissiveIntensity = 0.55; } });
      model.parts.body.visible = false;
      model.group.add(rig.group);
      model.mats.push(...rig.mats);
      rig.baseTurn = rig.group.rotation.y;
      model.rig = rig;
      return;
    }
    if (tpl.spec.bow) {
      // her own bow (the hand-built one stays with the hidden hand-built body)
      model.parts.bowWood = new THREE.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 0.65 });
      const bowLook = tpl.spec.weaponLook || model.weaponLook || null;
      model.weaponLook = bowLook;
      rig.holdBow(model.parts.bowWood, model.parts.steel, bowLook).then((mats) => {
        if (!mats || model.disposed) return;
        model.parts.weaponMats = mats;
        if (model.applyGlowAgain) model.applyGlowAgain();
      });
      model.parts.body.visible = false;
      model.group.add(rig.group);
      model.mats.push(...rig.mats);
      rig.baseTurn = rig.group.rotation.y;
      model.rig = rig;
      return;
    }
    const weapon = new THREE.Group();
    // The arm's first child is the sleeve; the rest is the weapon, held along +Z from z≈0.6.
    if (made) {
      // the weapon model; its metal takes the weapon glow (see renderer applyGlow)
      weapon.add(made);
      model.parts.weaponMats = made.userData.mats;
    } else {
      for (const c of arm.children.slice(1)) weapon.add(c);
      weapon.children.forEach((c) => (c.position.z -= 0.6));
    }
    rig.holdWeapon(weapon);
    model.parts.heldWeapon = weapon;
    model.weaponLook = null;
    if (tpl.spec.offhand) {
      // the Rogue's second dagger (its own materials, glowing with the first)
      const off = weapon.clone();
      off.traverse((o) => {
        if (o.isMesh && made) {
          o.material = glowOwnColours(o.material.clone());
          model.parts.weaponMats.push(o.material);
        }
      });
      // (1.21.3) turned half round its own blade, so a pair of curved blades face each other (as the hands do), not
      // both the same way
      if (off.children[0]) off.children[0].quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI));
      rig.holdOffhand(off, tpl.spec.offhand);
      model.parts.heldOff = off;
    }
    if (model.glowId !== undefined && model.applyGlowAgain) model.applyGlowAgain();
    model.parts.body.visible = false;
    model.group.add(rig.group);
    model.mats.push(...rig.mats);
    rig.baseTurn = rig.group.rotation.y;
    model.rig = rig;
  });
}

/**
 * Put a new look in a hero's hands (0.48) when their weapon's rarity changes: the held weapon
 * (and the Rogue's second dagger, and the bow) gets the new model.
 */
export function setWeaponLook(model, cls, look) {
  const own = RIGGED[`hero_${model.lookId || cls}`];
  if (own && own.weaponLook) look = own.weaponLook; // (1.14) a form holds its own weapon, whatever is worn
  if (!model.rig || model.weaponLook === look) return;
  model.weaponLook = look;
  if (model.parts.bowWood) {
    model.rig.bowLook(look).then((mats) => {
      if (!mats || model.disposed || model.weaponLook !== look) return;
      model.parts.weaponMats = mats;
      if (model.applyGlowAgain) model.applyGlowAgain();
    });
    return;
  }
  const held = model.parts.heldWeapon;
  if (!held) return;
  const id = `hero_${model.lookId || cls}`;
  const K = (RIGGED[id] && RIGGED[id].weaponScale) || 1, other = RIGGED[id] && RIGGED[id].offLook; // (23 Dec) other: a different weapon in the other hand (the Corsair's flintlock)
  Promise.all([loadWeapon(cls, K, look), other ? loadWeapon(cls, K, other) : null]).then(([made, second]) => {
    if (!made || model.disposed || model.weaponLook !== look) return;
    held.clear();
    held.add(made);
    model.parts.weaponMats = made.userData.mats.slice();
    if (model.parts.heldOff) {
      const c = second || made.clone();
      c.traverse((o) => {
        if (o.isMesh) {
          o.material = glowOwnColours(o.material.clone());
          model.parts.weaponMats.push(o.material);
        }
      });
      // (1.23) turned half round its blade, as upgradeHero turns it: the new look lost the turn, so both curved blades
      // pointed the same way again (to his left) the moment the look was put in hand
      if (!second) c.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI));
      model.parts.heldOff.clear();
      model.parts.heldOff.add(c);
    }
    if (model.applyGlowAgain) model.applyGlowAgain();
  });
}


// (0.99.23) Lacuna's hero as he arrives: a small boy in rags (about a metre tall), one model with three ways of
// fighting: his fists (until Rowan hands him a blade), then the Berserker's sword or the Sharpshooter's bow, each
// the heroes' own clips moved onto him (tools/models/copy-clips.mjs). Smaller blade and bow; nothing stowed on
// his back or hip (those were placed on the grown heroes' bodies).
const KID = { url: 'models/l_hero.glb', height: 1.0, idle: 'ual_Idle_Loop', walk: 'ual_Walk_Loop', walkRef: 1.25, runRef: 4.6, hit: 'ual_Hit_Chest', rootBones: ['Hip', 'Root', 'BoneRoot', 'Pelvis'] };
// (1.3) The fighting moves every kid has (Lacuna's new fighting): the dodge (a quick roll), and a plunge's fall and landing.
// keys: [seconds since it began, clip time]; stop: a held frame at the impact (the hit-stop); slash: the blade's trail.
const KID_MOVES = {
  dodge: { clip: 'arc_roll', keys: [[0, 0.02], [0.26, 0.45], [0.42, 0.55]], land: 1, fade: 0.12 },
  plunge: { clip: 'ual_Smash', keys: [[0, 2.3], [0.14, 2.5], [0.3, 2.58], [2, 2.6]], fade: 0.06 },
  plungeLand: { clip: 'ual_Smash', keys: [[0, 2.62], [0.06, 2.72], [0.55, 3.5]], stop: [0.04, 0.09], slash: [0, 0.1], fade: 0.3 },
};
RIGGED.kid_novice = {
  ...KID,
  turn: -Math.PI / 2,
  run: 'ual_Jog_Fwd_Loop',
  death: 'ual_Death01',
  // a jab and a cross, alternating
  attack: { clip: 'ual_Punch_Jab', from: 0.1, to: 0.5 },
  attacks: [
    { clip: 'ual_Punch_Jab', from: 0.12, to: 0.5 },
    { clip: 'ual_Punch_Cross', from: 0.15, to: 0.6 },
  ],
  moves: {
    ...HOP,
    ...KID_MOVES,
    // (1.3) the string: jab, cross, jab, hook; the haymaker (wound up while held); the counter (a lunge)
    c0: { clip: 'ual_Punch_Jab', keys: [[0, 0.12], [0.1, 0.3], [0.38, 0.6]], stop: [0.1, 0.04], fade: 0.15 },
    c1: { clip: 'ual_Punch_Cross', keys: [[0, 0.15], [0.12, 0.38], [0.42, 0.7]], stop: [0.12, 0.04], fade: 0.15 },
    c2: { clip: 'ual_Punch_Jab', keys: [[0, 0.12], [0.1, 0.3], [0.38, 0.6]], stop: [0.1, 0.04], fade: 0.15 },
    c3: { clip: 'ual_Punch_Cross', keys: [[0, 0.1], [0.16, 0.42], [0.6, 0.95]], stop: [0.16, 0.08], fade: 0.25 },
    charge: { clip: 'ual_Punch_Cross', keys: [[0, 0.05], [0.3, 0.2], [4, 0.22]], fade: 0.12 },
    heavy: { clip: 'ual_Punch_Cross', keys: [[0, 0.22], [0.1, 0.42], [0.55, 0.95]], stop: [0.1, 0.1], fade: 0.25 },
    counter: { clip: 'ual_Lunge', keys: [[0, 0.4], [0.2, 0.9], [0.4, 1.05], [0.7, 1.43]], land: 1, stop: [0.2, 0.08], fade: 0.25 },
  },
};
// (0.99.28) trail: running, his blade is carried back and only a little down (a grown man's angle put a boy's tip in the dirt)
RIGGED.kid_warrior = {
  ...RIGGED.hero_warrior, ...KID, run: 'ual_Jog_Fwd_Loop', death: 'ual_Death', weaponScale: 0.55, trail: [-0.86, -0.18, 0.3], attack: { clip: 'ual_SlashA', from: 0.08, to: 0.43 }, stow: undefined, walkCarry: undefined,
  moves: {
    ...RIGGED.hero_warrior.moves,
    ...KID_MOVES,
    // (1.3) the string: across, back, a thrust that steps in, and a wide spinning finisher
    c0: { clip: 'ual_SlashA', keys: [[0, 0.06], [0.07, 0.16], [0.15, 0.3], [0.4, 0.43]], stop: [0.11, 0.04], slash: [0.04, 0.2], fade: 0.12 },
    c1: { clip: 'ual_SlashB', keys: [[0, 0.1], [0.09, 0.24], [0.17, 0.4], [0.45, 0.53]], stop: [0.13, 0.04], slash: [0.05, 0.22], fade: 0.12 },
    c2: { clip: 'ual_Lunge', keys: [[0, 0.32], [0.08, 0.5], [0.16, 0.8], [0.32, 0.95], [0.6, 1.43]], stop: [0.14, 0.05], slash: [0.06, 0.2], fade: 0.2 },
    c3: { clip: 'ual_Cleave', keys: [[0, 0.75], [0.16, 0.98], [0.28, 1.3], [0.7, 1.5]], stop: [0.26, 0.09], slash: [0.12, 0.34], fade: 0.3 },
    // the heavy blow: crouched and wound up while held, then up and down onto them
    charge: { clip: 'ual_Smash', keys: [[0, 1.2], [0.3, 1.9], [4, 2.05]], fade: 0.14 },
    heavy: { clip: 'ual_Smash', keys: [[0, 2.2], [0.1, 2.5], [0.18, 2.64], [0.7, 3.5]], stop: [0.18, 0.11], slash: [0.06, 0.24], fade: 0.3 },
    // the counter: a dash in, and a cut at the end of it
    counter: { clip: 'ual_Lunge', keys: [[0, 0.4], [0.2, 0.88], [0.32, 1.05], [0.65, 1.43]], land: 1, stop: [0.2, 0.09], slash: [0.05, 0.3], fade: 0.25 },
  },
};
RIGGED.kid_archer = {
  ...RIGGED.hero_archer, ...KID, run: 'arc_run', runRef: 4.0, bowScale: 0.62, stow: undefined, recentre: ['ual_Idle_Loop', 'arc_run', 'ual_Hit_Chest'],
  moves: {
    ...RIGGED.hero_archer.moves,
    ...KID_MOVES,
    // (1.3) her string: the third a quick pair, the fourth a full draw that flies on through; the charged shot (held
    // drawn, then loosed); the counter (a fan of arrows)
    c2: { clip: 'arc_barrage', keys: [[0, 0.1], [0.35, 0.55], [0.6, 0.85]], fade: 0.12 },
    c3: { clip: 'arc_power', keys: [[0, 0.25], [0.3, 0.6], [0.6, 0.9]], fade: 0.15 },
    charge: { clip: 'arc_deadeye', keys: [[0, 0.5], [0.4, 1.0], [4, 1.0]], fade: 0.2 },
    heavy: { clip: 'arc_deadeye', keys: [[0, 1.0], [0.45, 1.45]], fade: 0.04 },
    counter: { clip: 'arc_barrage', keys: [[0, 0.2], [0.2, 0.55], [0.5, 0.85]], fade: 0.1 },
  },
};
