// Lacuna (Chapter 2): the test land, its own page (lacuna.html), apart from the game.
//
// Walk and fight on the land round Sunmere over the shoulder, alone (everything runs here) or together on the
// server world (the server runs the land, its beasts and every blow: see room.js).
// Keys: WASD move, mouse look (click to capture), left click attack (hold), Q E R skills, right click (hold)
// scope (Sharpshooter), (1.3) Shift dodge (held: sprint), left click held: a heavy blow, Ctrl walk, wheel zoom, 1-2 swap class, L try other Eternal levels
// (alone), Enter chat (together), B add a test player (alone), F3 overlay.
import { levelOf, QUEST_XP, TRICK_XP, STORY_BEAST, pointsAt } from './levels.js';
import { WebUI } from './webui.js';
import { WEB, pathTo } from './tree.js'; // (1.5.1) the web's goal
import { LandSound } from './sound.js';
import { Music } from '../music/player.js';
import { GearUI, BAG_MOST, isUpgrade, wear as wearItem } from './gearui.js';
import { gradeOf, itemName, salvageValue, UNIQUE, RIFT, RIFT_AT, BOSSES, rollItem } from './loot.js';
import { makeRng } from '../sim/rng.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { LandWorld, TICK, WAKE, KITS, LACUNA_CLASSES, LINK_SLOTS, linkFrom, linkPower, linkMult, JUMP, DODGE, PERFECT_HEAVY, PHASE } from './sim.js';
import { LandView, DRAW } from './view.js';
import { Crowd } from './crowd.js';
import { Fx } from './fx.js';
import { CombatFx, HUES } from './combatfx.js';
import { glyph, LACUNA_GLYPH, CLASS_HUE } from '../ui/skillglyphs.js';
import { groundAt, heightAt, BEASTS, CRYSTAL, TRAINING, WELL, WATCHTOWER, TOWN, WATER, inLake, topAt } from './land.js';
import { placeBuilding, loadBuilding } from '../render/buildings.js';
import { shapeOf } from './shapes-build.js';
import { loadRigged, loadWeapon, instantiate, RIGGED, preload, loadStats } from '../render/rigged.js';
import { Loading } from '../ui/loading.js';
import { MEMORIES, MEMORY_MAX, memoryOf, memoryShare } from './memory.js';
import { Interest, SEND_HZ, apply, decode, PLAYER_ID } from './net.js';
import { LACUNA_NET } from './room.js';
import { SERVERS } from '../net/servers.js';
import { Cutscene } from './cutscene.js';
import { Actor, CAST } from './actor.js';
import { beastGeometry } from './view.js';
import { Coach, LESSONS } from './coach.js';
import { limbsOf, keepHandsOut, check as limbCheck, GUARD as LIMB_GUARD, probe as limbProbe, reachArm } from './limbs.js';
import { STAGE_ORDER, STAGE_AT_LEAST } from './story.js';
import { chatterFor } from './chatter.js';
import { Ambient } from './ambient.js';
import { LORE, LORE_XP } from './lore.js';
import { MapUI } from './mapui.js';
import { TALES, TALE_IDS, ILSE_STONE, SASH_DOOR, OLD_ROWAN, KITE_AT, CAIRN, THESSALY_AT, HESTA_AT, GOAT_HOME, DUCHESS_AT, BENNO_AT, PELL_AT, FROST_MEET, FROST_AT, CLOVER_AT } from './tales.js';
import { MARKS, markOfDay, offerLines, DONE_LINES, unwrittenXp } from './unwritten.js';
import { openingPull, openingWolves, openingTear, TEAR, KEEPSAKE, GLADE_EDGE, HOME, WOODPILE, WELL_AT, HERBS, RUN_ROUTE, HOME_SPOTS, VIGOUR, DAY_FOG, DAYS, lessonScene, nightScene, yearScene, vesperScene, deathScene, afterScene, thessalyScene, askingScene, springScene, reportScene, CONTRACTS, letterScene, towerScene, circleScene, WARDS, FOES, MAIN_STORY, SIDE_QUESTS, BOUNTIES, bountyXp, follow, ASHEN_AT, VESPER, VESPER_FROM, walkToTown, loadStory, saveStory, QUESTS, ROAD_IN, atGuild, crystalScene, atTraining, trainingScene, TRIALS , GUILD_DOOR, ODILE_OUT, BOARD_SPOT } from './story.js';
import { buildCrack } from '../render/gates.js';
import { buildTellingGlass, buildGuildInterior } from './guild.js';
import { EMOTES, EMOTICONS, EMOTICON_NAMES, emoteClip, drawEmoticon } from './emotes.js';

const $ = (id) => document.getElementById(id);
const canvas = $('land');
const params = new URLSearchParams(location.search);
const TIMESCALE = Math.max(0.25, Math.min(4, Number(params.get('timescale')) || 1)); // (tests on slow machines: ?timescale=3)
const world = new LandWorld();

// ---- the Dimension Link: your Eternal gear in this browser's saves (every class), or a level to try (L)
const SAVE_KEY = 'stunned-arena-save-v1';
function localSaves() {
  const out = [];
  for (const cls of ['warrior', 'archer', 'mage', 'rogue']) {
    try { const s = JSON.parse(localStorage.getItem(cls === 'warrior' ? SAVE_KEY : `${SAVE_KEY}-${cls}`) || 'null'); if (s) out.push(s); } catch (err) { /* unreadable: skip */ }
  }
  return out;
}
const ownLink = linkFrom(localSaves());
const TRY = [null, 0, 10, 20, 30]; // L cycles: your own, then every slot at these levels
let tryAt = 0;
const linkNow = () => (TRY[tryAt] === null ? ownLink : Object.fromEntries(LINK_SLOTS.map((s) => [s, TRY[tryAt]])));
// (0.99.23) he starts with his fists; a weapon once Rowan hands him one (the trial), then the path he chose
const saved = loadStory();
// (1.4.2) a hero already past the fight with Vesper (from before 1.3.2, when the Phasewalk came): the Link has been
// open since then. Give it to them, rather than asking them to play the story again from the start
if (saved.vesper === 'dead' && !saved.phase) { saved.phase = true; saved.phaseGift = true; saveStory(saved); }
const ownCls = saved.path || (saved.trial === 'warrior' || saved.trial === 'archer' ? saved.trial : 'novice');
const startCls = LACUNA_CLASSES.includes(params.get('cls')) ? params.get('cls') : ownCls;
// (0.99.22) the Link sleeps until the story wakes it (?link=1 wakes it early, for testing)
let linkAwake = params.get('link') === '1' || !!saved.linked;
// (0.99.24) how strong he has grown: weak through the tear, stronger each day with the Hounds
const startVig = ['new', 'stumble', 'rescued', 'waking'].includes(saved.stage || 'new') ? VIGOUR[0] : saved.stage === 'days' ? VIGOUR[Math.min(VIGOUR.length - 1, saved.day || 0)] : 1;
// (0.99.36) experience and level: from the story so far, for a save made before there were levels
// (1.5.1) STAGE_ORDER is the story's own now (tales open by how far it has come)
if (saved.xp === undefined) {
  const at = STAGE_ORDER.indexOf(saved.stage || 'new');
  saved.xpq = {};
  saved.xp = 0;
  for (const st of STAGE_ORDER.slice(0, Math.max(0, at))) if (QUEST_XP[st]) { saved.xp += QUEST_XP[st]; saved.xpq[st] = true; }
  saved.xp += Object.keys(saved.tricks || {}).length * TRICK_XP;
}
// (1.5) the Link's Memories: how much of who he was is back (from the story, his level and how deep he has gone in the rift)
const memoryFrom = (s, level) => memoryOf({ stage: s.stage, vesper: s.vesper, phase: s.phase, level, rift: (s.gear && s.gear.rift) || 0 });
const me = world.addPlayer(1, undefined, { cls: startCls, link: linkNow(), linked: linkAwake, vigour: startVig, level: levelOf(saved.xp).level, phaseOn: !!saved.phase, memory: memoryFrom(saved, levelOf(saved.xp).level) });
// (1.2) sound: music, effects, ambience (sound.js); audio starts at the first click or key
const sound = new LandSound();
for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => sound.unlock(), true);
{
  const drawMute = () => { $('mute').textContent = sound.muted ? '🔇' : '🔊'; };
  $('vol-sfx').value = sound.vol; $('vol-music').value = sound.musicVol; drawMute();
  $('vol-sfx').addEventListener('input', (e) => { sound.setVolume(+e.target.value); sound.play('ui'); });
  $('vol-music').addEventListener('input', (e) => sound.setMusic(+e.target.value));
  $('mute').addEventListener('click', () => { sound.toggleMute(); drawMute(); });
  addEventListener('keydown', (e) => { if (e.code === 'KeyM' && (e.ctrlKey || e.metaKey) && !(document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName))) { e.preventDefault(); const m = sound.toggleMute(); drawMute(); note(m ? 'Sound off (Ctrl+M)' : 'Sound on (Ctrl+M)'); } }); // (1.5.3) M alone is the map
}
const view = new LandView(canvas, world);
// (1.5) the loading screen (in the page from the first moment): filled by the models loading and warming and the land
// round you being built, then let go. Tips while it fills
const LACUNA_TIPS = [
  'Shift dodges. Dodge just as a blow is about to land for a perfect dodge: the world slows, and your next blow is a counter.',
  'Click again and again for a string of four blows; the fourth hits hardest. Hold the button for a heavy blow, and let go as the ring fills.',
  'Every blow that lands and every dodge fills your Phasewalk. Full, press V: time stops round you.',
  'I opens your gear, P the technique web, J the journal. New finds wait in the gear box.',
  'Beasts give up the chase when they lose patience: the bar under their health shows how much they have left.',
  'Ctrl walks and runs again. Space jumps; jump twice in the air, and from walls.',
  'Hold Alt to use the mouse on the screen without turning the camera.',
  'H shows how to play: every key, and the lessons you have learned.',
  'A beast about to strike shows a diamond with a ring closing on it. Dodge as they meet.',
];
const loading = new Loading(LACUNA_TIPS);
loading.until(() => {
  const models = loadStats.started ? loadStats.done / loadStats.started : 0;
  const land = Math.min(1, view.stats.built / 9);
  const warm = view.warm && view.warm.stats.pending === 0 ? 1 : 0;
  return models >= 1 && land >= 1 && warm ? 1 : 0.1 + 0.45 * models + 0.35 * land + 0.1 * warm;
}, { min: 700, max: 20000, title: 'Opening the land' });
const crowd = new Crowd(view.scene, 150);
const ambient = new Ambient(view.scene, heightAt); // (1.5.1) a little life in the land
const fx = new Fx(view.scene, $('fxlayer'));
const cfx = new CombatFx(view.scene); // (1.3) the look of a fight: cuts, sparks, shockwaves, afterimages
fx.onFly = (from, to, a) => cfx.streak(from, to, a.big ? 0xffe9a0 : a.kind === 'heavy' || a.kind === 'pierce' ? 0xbff4ff : HUES.archer, a.big ? 0.14 : a.kind === 'heavy' ? 0.1 : 0.045);
// (alone) what a server would send you: made here 10 times a second and measured
const wire = new Interest(1), mirror = new Map();
let wireTick = 0, wireBytes = 0, wireRate = 0;
let linkFromLabel = TRY[tryAt] === null ? 'your Eternal gear on this browser' : '';

// ---- heroes: yours, and (together) everyone else's, each in their class's real model
const NAMES = { novice: 'Unarmed', warrior: 'Berserker', archer: 'Sharpshooter' }; // (working names)
const HERO_H = 1.0; // (0.99.23) he is a small boy: about a metre tall
const standGeo = new THREE.CapsuleGeometry(0.2, 0.55, 4, 8).translate(0, 0.48, 0);
function makeHero(colour = 0xd8c8a8) {
  const h = { group: new THREE.Group(), body: new THREE.Group(), rig: null, cls: null, token: 0, stand: new THREE.Mesh(standGeo, new THREE.MeshLambertMaterial({ color: colour })), anim: { start: false, move: null, moveDur: 0, spinT: 0, hit: false, period: 0, jumpT: -1 } };
  h.stand.castShadow = true;
  h.group.add(h.body);
  h.body.add(h.stand);
  view.scene.add(h.group);
  return h;
}
function dress(h, cls) {
  if (h.cls === cls) return;
  h.cls = cls;
  const token = ++h.token;
  const id = 'kid_' + cls; // (0.99.23) everyone in Lacuna is the small hero in rags, for now
  if (!RIGGED[id]) return;
  Promise.all([loadRigged(id), loadWeapon(cls, RIGGED[id].weaponScale || 1)]).then(([tpl, made]) => {
    if (!tpl || token !== h.token || h.gone) return;
    const rig = instantiate(tpl);
    h.clipNames = Object.keys(tpl.clips);
    h.clipLen = (n) => (tpl.clips[n] ? tpl.clips[n].duration : 1);
    if (tpl.spec.bow) rig.holdBow(new THREE.MeshStandardMaterial({ color: 0x7a5232 }), new THREE.MeshStandardMaterial({ color: 0xdddddd }));
    else if (made) {
      const w = new THREE.Group();
      w.add(made.clone());
      rig.holdWeapon(w);
      if (tpl.spec.offhand) rig.holdOffhand(w.clone(), tpl.spec.offhand);
    }
    rig.group.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    if (h.rig) h.body.remove(h.rig.group);
    h.rig = rig;
    h.stand.visible = false;
    h.body.add(rig.group);
  });
}
/** A blow or skill seen (yours, or someone else's from the server): what the model does. */
function animate(h, ev) {
  const a = h.anim;
  // (1.3) each blow of a string is its own move (the Sharpshooter's first two are her Shot, timed to her pace)
  if (ev.skill === 'basic') {
    const n = ev.n ?? 0;
    if (h.cls === 'archer' && n < 2) { a.start = true; a.period = ev.every || 0.6; } else { a.move = `c${n}`; a.moveDur = 0; }
  } else if (ev.skill === 'charge') { a.move = 'charge'; a.moveDur = 0; }
  else if (ev.skill === 'chargeEnd') a.cancel = true;
  else if (ev.skill === 'heavy') { a.move = 'heavy'; a.moveDur = 0; }
  else if (ev.skill === 'counter') { a.move = 'counter'; a.moveDur = ev.dur || 0; }
  else if (ev.skill === 'plunge') { a.move = 'plunge'; a.moveDur = 0; a.plunging = true; }
  else if (ev.skill === 'dodge') { a.move = 'dodge'; a.moveDur = ev.dur; }
  else if (ev.skill === 'leap') { a.move = 'leap'; a.moveDur = ev.dur; }
  else if (ev.skill === 'whirl') a.spinT = ev.dur;
  else if (ev.skill === 'whirlEnd') a.spinT = 0;
  else if (ev.skill === 'roll') { a.move = 'dash'; a.moveDur = ev.dur; }
  else if (ev.skill === 'ricochet') { a.start = true; a.period = 0.6; }
  else if (ev.skill === 'deadeye') a.move = 'aimHold';
  else if (ev.skill === 'loose') a.move = 'loose';
  else if (ev.skill === 'oath') a.move = 'cone';
  else if (ev.skill === 'jump') { a.jumpT = 0; a.move = 'hop'; }
  // (0.99.35) moving well: each push off the air is a hop again; the slide crouches low for its length
  else if (ev.skill === 'jump2' || ev.skill === 'kick' || ev.skill === 'bounce' || ev.skill === 'recoil' || ev.skill === 'slideJump') { a.jumpT = 0; a.move = 'hop'; }
  else if (ev.skill === 'slide') { a.move = 'slide'; a.moveDur = ev.dur; }
}
/** Height of a hop, t seconds after it began (the sim's own arc, for other players: the server sends no height). */
function hopAt(t) {
  const y = JUMP.up * t - 0.5 * JUMP.gravity * t * t;
  return y > 0 ? y : 0;
}
function pose(h, dt, s) {
  const a = h.anim;
  // in the air: a little forward lean (no jump clip in these models yet)
  if (a.jumpT >= 0) { a.jumpT += dt; if (a.jumpT > (2 * JUMP.up) / JUMP.gravity) a.jumpT = -1; }
  // (the opening) lying in the grass, once the model is in. (0.99.34) Kept so: laid down again on any new model
  // (leaving a server world re-dresses him as he was there), and nothing else (a landing, a hop) gets him up
  // before the scene says 'rise'
  if (a.lie) {
    if (h.rig && a.lieRig !== h.rig) { a.move = 'lie'; a.lieRig = h.rig; }
    else if (a.move && a.move !== 'lie') a.move = null;
  } else a.lieRig = null;
  const air = a.lie ? 0 : s.y !== undefined ? s.y : a.jumpT >= 0 ? hopAt(a.jumpT) : 0;
  h.body.position.y = air;
  if (a.air > 0.05 && air <= 0.001 && (!a.move || a.plunging)) { a.move = a.plunging ? 'plungeLand' : 'land'; a.plunging = false; } // touching down ((1.3) a plunge lands hard)
  a.air = air;
  if (a.spinT > 0) { a.spinT -= dt; h.body.rotation.y += dt * 16; } else h.body.rotation.y = 0;
  if (!h.rig) return;
  // an emote: until it ends, or the hero moves, attacks or casts
  let emote = null, emoteOnce = false, emoteStart = false;
  if (a.em) {
    const e = a.em;
    if (s.moving || a.start || a.move || a.spinT > 0 || s.dead) a.em = null;
    else {
      if (!e.clip) { e.clip = emoteClip(h.clipNames, e.def.clip); e.len = e.def.len || (e.clip ? h.clipLen(e.clip) : 0); e.once = !!e.def.once || !!e.def.then; e.start = true; }
      if (!e.clip) a.em = null;
      else {
        e.t += dt;
        if (e.t >= e.len && e.once) {
          const next = e.def.then && emoteClip(h.clipNames, e.def.then);
          if (next) { e.clip = next; e.once = false; e.start = true; e.t = 0; e.len = Infinity; } else a.em = null;
        }
        if (a.em) { emote = e.clip; emoteOnce = e.once; emoteStart = e.start; e.start = false; }
      }
    }
  }
  const emDef = a.em && a.em.def;
  h.rig.update(dt, { ...s, emote, emoteOnce, emoteStart, walkAs: a.carry ? 'ual_Walk_Carry_Loop' : null, attackStart: a.start, attackDur: Math.min(0.4, a.period * 0.6), period: h.cls === 'archer' ? a.period : 0, move: a.move, moveDur: a.moveDur, spinning: a.spinT > 0, hitStart: a.hit, cancelMove: a.cancel });
  emoteFix(h, emDef ? a.em : null, dt); // (1.5.1) clap, sit and the slump, set right on top of their clips
  // (1.5.1) an empty hand inside the chest is reached out (the hands holding something are placed with what they hold)
  if (h.limbs === undefined) h.limbs = limbsOf(h.rig.group);
  if (h.limbs && (!emDef || emDef.id !== 'clap')) keepHandsOut(h.limbs, dt, h.cls === 'warrior' ? 'R' : h.cls === 'archer' ? 'both' : null);
  a.start = false;
  a.cancel = false;
  a.move = null;
  a.hit = false;
}
/**
 * (1.5.1) Emotes, corrected on top of their clips (the clips were made for grown-ups: on the boy, the hands of a clap
 * never met, and the sit was a chair's, in the air):
 *   clap  the hands drawn together as they come in, so they meet
 *   sit   on the ground: the knees straightened (legs out in front) and the body lowered till the hips rest on it
 *   sigh  the head drops, the shoulders sag and the back rounds, with one slow breath out
 */
const _ef = { a: new THREE.Vector3(), b: new THREE.Vector3(), c: new THREE.Vector3(), d: new THREE.Vector3(), m: new THREE.Vector3(), q: new THREE.Quaternion(), pq: new THREE.Quaternion(), id: new THREE.Quaternion() };
function boneOf(h, name) { h.bones = h.bones || {}; if (!(name in h.bones)) h.bones[name] = h.rig.group.getObjectByName(name) || null; return h.bones[name]; }
/** Turn `bone` (in the world) by `q`, as much as `w` of it. */
function turnBone(bone, q, w) {
  bone.parent.getWorldQuaternion(_ef.pq);
  const local = _ef.pq.clone().invert().multiply(q).multiply(_ef.pq);
  bone.quaternion.premultiply(_ef.id.clone().slerp(local, w));
  bone.updateMatrixWorld(true);
}
/** Turn `bone` so `end` (a bone further down) moves toward `target`, as much as `w`. */
function aimBone(bone, end, target, w) {
  const at = bone.getWorldPosition(_ef.a), e = end.getWorldPosition(_ef.b);
  const from = e.sub(at).normalize(), to = _ef.c.copy(target).sub(at).normalize();
  turnBone(bone, _ef.q.setFromUnitVectors(from, to), w);
}
function emoteFix(h, em, dt) {
  if (!h.rig) return;
  const id = em && em.def.id;
  const g = h.rig.group;
  // the sit's lowering eases out when it is over
  if (id !== 'sit' && g.position.y !== 0) { g.position.y = Math.abs(g.position.y) < 0.01 ? 0 : g.position.y * Math.max(0, 1 - dt * 10); }
  if (!id) return;
  em.fx = em.fx || { t: 0 };
  em.fx.t += dt;
  h.rig.group.updateMatrixWorld(true);
  if (id === 'clap') {
    const lh = boneOf(h, 'L_Hand'), rh = boneOf(h, 'R_Hand');
    if (!lh || !rh) return;
    const L = lh.getWorldPosition(new THREE.Vector3()), R = rh.getWorldPosition(new THREE.Vector3());
    const gap = L.distanceTo(R);
    em.fx.min = Math.min(em.fx.min ?? gap, gap); // how near the clip ever brings them: that much nearer, they touch
    const want = Math.max(0.035, gap - Math.max(0, em.fx.min - 0.035));
    if (gap <= want + 0.005) return;
    const mid = _ef.m.copy(L).add(R).multiplyScalar(0.5);
    for (const [side, hand, at] of [['L', lh, L], ['R', rh, R]]) {
      const target = mid.clone().add(at.clone().sub(mid).multiplyScalar(want / gap));
      const up = boneOf(h, side + '_Upperarm'), fore = boneOf(h, side + '_Forearm');
      if (up) aimBone(up, hand, target, 0.8);
      if (fore) aimBone(fore, hand, target, 0.8);
    }
  } else if (id === 'sit') {
    // legs out: the knees as they were standing (straight), more so as the sit settles
    if (!em.fx.knees) em.fx.knees = ['L_Calf', 'R_Calf'].map((n) => { const b = boneOf(h, n); return b ? [b, b.quaternion.clone()] : null; }).filter(Boolean);
    const w = Math.min(1, em.fx.t / 0.6);
    for (const [b, q] of em.fx.knees) b.quaternion.slerp(q, w);
    // down till the hips are on the ground
    g.updateMatrixWorld(true);
    const pelvis = boneOf(h, 'Pelvis');
    if (pelvis) {
      // in the units of the body the rig hangs from (the model is scaled): the hips' height there, less any lowering
      const hip = g.parent.worldToLocal(pelvis.getWorldPosition(_ef.d)).y - g.position.y;
      const unit = g.parent.getWorldScale(_ef.c).y || 1;
      const want = -Math.max(0, hip - 0.09 / unit) * w;
      g.position.y += (want - g.position.y) * Math.min(1, dt * 8);
    }
  } else if (id === 'sigh') {
    const t = em.fx.t, len = em.len || 2.8;
    const k = Math.min(1, t / 0.5) * Math.min(1, Math.max(0, (len - t) / 0.45)); // in, held, out
    const breath = Math.sin(Math.min(1, Math.max(0, (t - 0.9) / 1.3)) * Math.PI); // one slow breath out
    const lc = boneOf(h, 'L_Clavicle'), rc = boneOf(h, 'R_Clavicle');
    if (!lc || !rc) return;
    const right = lc.getWorldPosition(new THREE.Vector3()).sub(rc.getWorldPosition(new THREE.Vector3())).setY(0).normalize().negate(); // (the boy's right)
    const fwd = new THREE.Vector3(0, 1, 0).cross(right).normalize();
    const bend = (name, ang) => { const b = boneOf(h, name); if (b) turnBone(b, _ef.q.setFromAxisAngle(right, -ang), 1); }; // (forward: about his right, this way round)
    bend('Spine01', 0.1 * k + 0.05 * breath * k);
    bend('Spine02', 0.12 * k);
    bend('Head', 0.42 * k);
    // the shoulders drop and come forward a little
    for (const [b, s] of [[lc, -1], [rc, 1]]) turnBone(b, _ef.q.setFromAxisAngle(fwd, s * 0.12 * k), 1);
  } else if (id === 'think' || id === 'salute' || id === 'point') {
    // (1.5.2) the free hand (not the sword's, not the bow's) to the chin, to the brow, or out where you look
    if (h.limbs === undefined) h.limbs = limbsOf(h.rig.group);
    const L = h.limbs, head = boneOf(h, 'Head'), lc = boneOf(h, 'L_Clavicle'), rc = boneOf(h, 'R_Clavicle');
    if (!L || !head || !lc || !rc) return;
    const side = h.cls === 'warrior' ? 'L' : 'R', sgn = side === 'R' ? 1 : -1;
    const t = em.fx.t, len = em.len || 3;
    const e = Math.min(1, t / 0.45), k = e * e * (3 - 2 * e) * Math.min(1, Math.max(0, (len - t) / 0.4));
    const right = lc.getWorldPosition(new THREE.Vector3()).sub(rc.getWorldPosition(new THREE.Vector3())).setY(0).normalize().negate();
    const fwd = new THREE.Vector3(0, 1, 0).cross(right).normalize(), up = new THREE.Vector3(0, 1, 0);
    const H = head.getWorldPosition(new THREE.Vector3()), size = h.group.getWorldScale(_ef.c).y || 1;
    let target;
    if (id === 'think') target = H.clone().addScaledVector(fwd, 0.1 * size).addScaledVector(up, -0.03 * size).addScaledVector(right, sgn * 0.03 * size);
    else if (id === 'salute') target = H.clone().addScaledVector(fwd, 0.09 * size).addScaledVector(up, 0.12 * size).addScaledVector(right, sgn * 0.07 * size);
    else {
      const arm = L.arm[side], S = arm.upper.getWorldPosition(new THREE.Vector3());
      const reach = S.distanceTo(arm.fore.getWorldPosition(new THREE.Vector3())) + arm.fore.getWorldPosition(new THREE.Vector3()).distanceTo(arm.hand.getWorldPosition(new THREE.Vector3()));
      const dir = view.camera.getWorldDirection(new THREE.Vector3()); dir.y = Math.max(-0.2, Math.min(0.5, dir.y + 0.12)); dir.normalize();
      if (dir.dot(fwd) < 0.2) dir.copy(fwd); // (behind him: he points ahead instead)
      target = S.addScaledVector(dir, reach * 0.98);
    }
    reachArm(L.arm[side], target, k);
    if (id === 'think') { turnBone(head, _ef.q.setFromAxisAngle(right, -0.18 * k), 1); turnBone(head, _ef.q.setFromAxisAngle(fwd, sgn * 0.12 * k), 1); }
  }
}
const hero = makeHero();
function wear(cls, force = false) {
  if (trial && !force) return note('Finish the trial first (your teacher has handed you the weapon).');
  if (!force && !story.path && cls !== 'novice') return note('You have no weapon yet. (The Iron Hounds will see to that.)');
  if (!KITS[cls]) return note('Pyromancer, Assassin and the other classes come later: the opening has the Berserker and the Sharpshooter.');
  if (hero.cls === cls) return;
  dress(hero, cls);
  world.setClass(1, cls);
  if (net && net.ready) net.send({ t: 'cls', cls });
  applyWeb(); // (0.99.37) that path's talents
  drawSkills();
  note(`Now a ${NAMES[cls]} (working name). ${KITS[cls].passive}`);
}

// ---- test players (alone): walk about the land, so beasts wake in several places at once
const bots = [];
const botMesh = new THREE.InstancedMesh(standGeo, new THREE.MeshLambertMaterial({ color: 0x8fb8ff }), 8);
botMesh.count = 0;
botMesh.castShadow = true;
botMesh.frustumCulled = false;
view.scene.add(botMesh);
function addBot() {
  if (net) return note('Test players are for walking alone.');
  if (bots.length >= 8) return note('Eight test players is the most.');
  const k = bots.length;
  const a = (k / 8) * Math.PI * 2 + 0.4, r = 120 + (k % 3) * 40;
  const pid = 100 + k;
  world.addPlayer(pid, { x: Math.cos(a) * r, z: Math.sin(a) * r });
  world.players.get(pid).guard = 1e9; // test players cannot be hurt (they would only lie down)
  bots.push({ pid, a: Math.random() * 6.28, t: 0 });
  botMesh.count = bots.length;
  note(`Test player ${bots.length} is wandering near (${Math.round(Math.cos(a) * r)}, ${Math.round(Math.sin(a) * r)}).`);
}

// ---- together: the server world's land (room.js)
let net = null;
const others = new Map(); // pid -> { hero, name, label }
const seen = new Map(); // id -> what the server says is in sight, eased between its updates
const SETTINGS_KEY = 'stunned-arena-settings-v1'; // the game's own settings: its server passcode, if typed there
function savedPass() {
  try { return (JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') || {}).serverPass || ''; } catch (err) { return ''; }
}
function savedName() {
  // (1.5.14) none typed here yet: the name you play under in the first world (it was 'Traveller 2' on the server
  // world here while it was STUNNED there)
  try { return localStorage.getItem('lacuna-name') || ((JSON.parse(localStorage.getItem('stunned-arena-settings-v1') || '{}') || {}).name || '').trim().slice(0, 16); } catch (err) { return ''; }
}
function serverBase() {
  return (params.get('server') || (SERVERS[0] && SERVERS[0].url) || '').replace(/\/+$/, '');
}
/** Your sign-in on the server world, if you have one in this browser: the server reads your own Eternal gear. */
function session() {
  try { return (JSON.parse(localStorage.getItem('stunned-online-v1') || '{}') || {})[serverBase().replace(/^ws(s?):\/\//, 'http$1://')] || ''; } catch (err) { return ''; }
}
$('mp-name').value = savedName();
// (1.5.15) a saved passcode is not put back in the box: filled and then hidden as you join again (after each
// played-alone part), Chrome took it for a login and offered to save a password. Empty, it is used from the save.
if (savedPass()) $('mp-pass').placeholder = 'Passcode saved (type to change it)';
function joinServer() {
  if (net) return;
  if (cutscene.active) return mpStatus('After the scene.');
  // (1.5.1) a part of the story with foes of its own: played here; you go on the server world as soon as it is done
  if (storyFoesOut()) { soloRejoin = true; return mpStatus('This part of the story is played on your own: you join the server world as soon as it is done.'); }
  const name = $('mp-name').value.trim(), pass = $('mp-pass').value.trim() || savedPass();
  $('mp-pass').value = ''; // (never left filled in: see above)
  if (!pass) return mpStatus('Type the server world\'s passcode (the one friends use for Haven).');
  try { localStorage.setItem('lacuna-name', name); } catch (err) { /* private window */ }
  mpStatus('Connecting…');
  let ws;
  try { ws = new WebSocket(serverBase() + '/lacuna'); } catch (err) { return mpStatus('That server address does not look right.'); }
  ws.binaryType = 'arraybuffer';
  net = { ws, ready: false, pid: 0, bytes: 0, ping: 0, sentAt: 0, pingAt: 0, send: (m) => ws.readyState === 1 && ws.send(JSON.stringify(m)) };
  ws.onopen = () => net.send({ t: 'hello', v: LACUNA_NET, pass, name, at: { x: me.x, z: me.z } /* (1.5.1) join where you are */, cls: hero.cls, session: session(), link: linkNow(), linked: linkAwake, phaseOn: !!me.phaseOn, memory: me.memory || 0, vigour: me.vigour, level: me.level, web: webOf(), worn: gear().worn });
  ws.onmessage = (e) => {
    if (!net) return;
    if (typeof e.data !== 'string') {
      net.bytes += e.data.byteLength + 6;
      const now = performance.now() / 1000;
      const { ups, gone } = decode(e.data);
      for (const u of ups) {
        if (u.id === PLAYER_ID + net.pid) continue; // you: your own browser knows where you are
        let s = seen.get(u.id);
        if (!s) seen.set(u.id, (s = { x: u.x, z: u.z }));
        s.fx = s.x; s.fz = s.z; s.tx = u.x; s.tz = u.z; s.t0 = now;
        if (u.dead && !s.dead) { s.x = s.fx = u.x; s.z = s.fz = u.z; }
        Object.assign(s, { id: u.id, facing: u.facing, moving: u.moving, type: u.type, player: u.player, state: u.state, dead: u.dead, hp: u.hp, pat: u.pat, held: u.held, r: u.type ? BEASTS[u.type].r : 0.4, tall: u.type === 'golem' ? 2.9 : 1.8 });
        if (!s.marked && !u.player) { s.marked = true; Object.assign(s, marks.get(u.id) || NO_MARK); }
      }
      for (const id of gone) seen.delete(id);
      return;
    }
    let msg;
    try { msg = JSON.parse(e.data); } catch (err) { return; }
    if (msg.t === 'welcome') {
      net.ready = true;
      net.pid = msg.pid;
      world.noBeasts = true; // the server's beasts from now on
      for (const b of bots) world.removePlayer(b.pid);
      bots.length = 0;
      botMesh.count = 0;
      me.x = prev.x = msg.at.x; me.z = prev.z = msg.at.z;
      try {
        localStorage.setItem('lacuna-online', '1'); // (1.5.1) next time, straight back in, with the passcode that worked
        const st = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') || {};
        if (st.serverPass !== pass) { st.serverPass = pass; localStorage.setItem(SETTINGS_KEY, JSON.stringify(st)); }
      } catch (err) { /* private window */ }
      world.setLink(1, msg.link);
      linkFromLabel = msg.linkFrom === 'account' ? 'your account\'s Eternal gear' : TRY[tryAt] === null ? 'your Eternal gear on this browser' : '';
      drawLink();
      $('mp').classList.add('joined');
      mpStatus(`On the server world's land as ${msg.name}. Enter to chat.`);
      sendProgress(); // (0.99.38) kept with your account, if you are signed in
      note('You are on the shared land. Friends who join appear here, at the south gate.');
    } else if (msg.t === 'reject') mpStatus(msg.reason);
    else if (msg.t === 'roster') roster(msg.players);
    else if (msg.t === 'snap') { me.x = prev.x = msg.x; me.z = prev.z = msg.z; }
    else if (msg.t === 'me') {
      // the server's word on your health, mana and cooldowns (your page guessed them a moment early)
      const [hp, maxHp, mp, maxMp, q, e, r, oath, down, mult, phase] = msg.v;
      Object.assign(me, { hp, maxHp, mp, maxMp, oath: !!oath, mult });
      // (1.4.2) the Phasewalk gauge fills from blows that land on the server's beasts: its word, and when it fills
      if (phase !== undefined && me.phaseOn && !(me.phaseT > 0)) {
        if (me.phase < PHASE.max && phase >= PHASE.max) { note('Phasewalk is full: V.'); sound.play('phaseFull', me.x, me.z); }
        me.phase = phase;
      }
      for (const [k, v] of [['Q', q], ['E', e], ['R', r]]) if (Math.abs(me.cd[k] - v) > 0.35) me.cd[k] = v;
      if (down && !me.dead) { me.dead = true; me.downT = down; me.leap = me.roll = me.whirl = me.draw = null; }
      if (!down && me.dead) me.dead = false;
    } else if (msg.t === 'evs') for (const ev of msg.list) onEvent(ev);
    else if (msg.t === 'progress') takeProgress(msg); // (0.99.38) your account's (further on than this browser)
    else if (msg.t === 'marks') { // (1.1) which beasts in sight are elites, named, bosses or a rift's foes
      marks.clear();
      for (const [id, rank, name, look, size, lv] of msg.m || []) marks.set(id, { rank, name, look, size, lv });
      for (const [id, s] of seen) if (!s.player) Object.assign(s, marks.get(id) || NO_MARK);
    } else if (msg.t === 'riftNo') toast('The rift will not open', 'Someone\'s rift is already open here, or you are not in the circle');
    else if (msg.t === 'air') for (const [pid, y] of msg.a) airOf.set(pid, { y: y / 100, at: performance.now() }); // (0.99.35) who is off the ground, how high
    else if (msg.t === 'chat') say(msg.name ? `${msg.name}: ${msg.text}` : msg.text, !msg.name);
    else if (msg.t === 'pong') net.ping = performance.now() - msg.at;
  };
  ws.onclose = (e) => {
    const was = net && net.ready;
    net = null;
    world.noBeasts = false;
    world.setLink(1, linkNow());
    me.dead = false;
    for (const o of others.values()) drop(o);
    others.clear();
    seen.clear();
    $('mp').classList.remove('joined');
    mpStatus(was ? (soloRejoin ? `${e.reason || 'This part is played alone'}: back on the server world as soon as it is done.` : `Left the server world (${e.reason || 'the connection closed'}). Walking alone again.`) : e.reason || 'Could not reach the server world.');
  };
}
// (1.5.1) the story's own moments (its scenes, the fights it makes) are played on this page alone; once they are over,
// straight back onto the server world, without being asked (it used to leave you off it after every scene)
let soloRejoin = false;
function goSolo(why) {
  if (!net) return;
  soloRejoin = true;
  net.ws.close(1000, why);
}
/** (1.5.1) The story's own foes are out (a contract's, the wards', Vesper): made on this page, so played on it alone. */
function storyFoesOut() {
  // (1.5.15) a fight of the story's under way (Vesper, a contract, the ashen wolves, the wards), or one of its foes
  // near: not any story beast anywhere (one left standing far off kept you off the server world for good)
  if (boss || job || (hunt && !hunt.done) || (wards && wards.some((w) => !w.broken))) return true;
  return world.beasts.some((b) => b.story && !b.dead && b.type !== 'dummy' && Math.hypot(b.x - me.x, b.z - me.z) < 120);
}
setInterval(() => {
  // online while the story has foes of its own out: the server's world has none of them (the marker pointed at a wolf
  // nobody could see), so this part is played alone, whatever the distance
  if (net && net.ready && !cutscene.active && storyFoesOut()) {
    goSolo('This part of the story is played alone');
    toast('A moment alone', 'This part is played on your own; you go back on the server world when it is done');
    return;
  }
  if (!soloRejoin || net || cutscene.active || storyFoesOut()) return;
  soloRejoin = false;
  joinServer();
}, 1500);
function roster(players) {
  const here = new Set();
  for (const p of players) {
    if (p.pid === net.pid) continue;
    here.add(p.pid);
    let o = others.get(p.pid);
    if (!o) {
      const label = document.createElement('div');
      label.className = 'name';
      $('labels').appendChild(label);
      others.set(p.pid, (o = { hero: makeHero(0x9fc0ff), label }));
    }
    o.name = p.name;
    o.label.textContent = p.name;
    dress(o.hero, p.cls);
  }
  for (const [pid, o] of others) if (!here.has(pid)) { drop(o); others.delete(pid); }
  $('mp-who').textContent = players.length > 1 ? `${players.length} here: ${players.map((p) => p.name).join(', ')}` : 'Only you here so far.';
}
function drop(o) {
  o.hero.gone = true;
  view.scene.remove(o.hero.group);
  o.label.remove();
}
function mpStatus(text) {
  $('mp-status').textContent = text;
}
$('mp-join').addEventListener('click', joinServer);
$('mp-leave').addEventListener('click', () => {
  try { localStorage.setItem('lacuna-online', '0'); } catch (err) { /* private window */ } // (1.5.1) left on purpose: stay out next time
  if (net) net.ws.close(1000, 'You left');
});
// (1.5.1) someone who was on the server world (or came through the crack from it) goes straight back on: once the
// page is ready and no scene is playing, with the passcode this browser already knows
{
  let wanted = false;
  try { wanted = localStorage.getItem('lacuna-online') === '1' || (params.get('from') === 'crack' && localStorage.getItem('afterwish-crack-from') === 'online'); } catch (err) { /* private window */ }
  if (wanted && savedPass() && !params.has('timescale')) {
    const tryJoin = () => {
      if (net) return;
      if (cutscene.active || story.stage === 'new' || !$('gate').classList.contains('hidden')) return setTimeout(tryJoin, 2000);
      joinServer();
    };
    setTimeout(tryJoin, 2500);
  }
}

// ---- what happens: blows, shots, hits, falls (alone from the sim here; together from the server)
function heroOf(pid) {
  if (pid === 1 && !net) return hero;
  if (net && pid === net.pid) return hero;
  const o = others.get(pid);
  return o ? o.hero : null;
}
const isMe = (pid) => (net ? pid === net.pid : pid === 1);
const phasers = new Map(); // (1.4.2) pid -> until when (s): who is Phasewalking, their dome drawn round them
// ---- (1.3) the feel of a fight: hit-stop (a blow that lands holds every body still for a few hundredths of a second),
// the camera shaken and pushed, the world slowed a moment after a perfect dodge (only alone: together, nobody can slow
// the server's world), and the screen tinted
let hitStopT = 0, shakeA = 0, fovKick = 0, slowT = 0, animTime = 0;
// (1.4.2) the Phasewalk's screen: the Link's gold cracking in from the corners and edges (drawn once, an SVG)
(function drawCracks() {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const paths = [];
  const crack = (x, y, a, len, w, depth) => {
    let d = `M${x.toFixed(0)} ${y.toFixed(0)}`;
    for (let i = 0; i < len; i++) {
      a += (rnd() - 0.5) * 0.9;
      const step = 18 + rnd() * 26;
      x += Math.cos(a) * step; y += Math.sin(a) * step;
      d += ` L${x.toFixed(0)} ${y.toFixed(0)}`;
      if (depth < 2 && rnd() < 0.22) crack(x, y, a + (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 0.6), Math.floor(len * 0.5), w * 0.6, depth + 1);
    }
    paths.push(`<path d="${d}" stroke-width="${w.toFixed(1)}"/>`);
  };
  const starts = [[0, 0, 0.6], [1600, 0, 2.5], [0, 900, -0.6], [1600, 900, -2.5], [800, 0, 1.57], [0, 450, 0], [1600, 450, 3.14], [800, 900, -1.57], [360, 0, 1.3], [1240, 900, -1.8]];
  for (const [x, y, a] of starts) crack(x, y, a, 7 + Math.floor(rnd() * 5), 2.6, 0);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="none"><defs><filter id="g"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g fill="none" stroke="#ffd36a" stroke-linecap="round" stroke-linejoin="round" opacity="0.85" filter="url(#g)">${paths.join('')}</g></svg>`;
  document.documentElement.style.setProperty('--cracks', `url("data:image/svg+xml,${encodeURIComponent(svg)}")`);
})();
function hitStop(t) { hitStopT = Math.max(hitStopT, t); }
function shake(a) { shakeA = Math.min(0.5, Math.max(shakeA, a)); }
function screenFx(kind, ms = 600) {
  const el = $('screenfx');
  el.classList.remove(kind);
  void el.offsetWidth; // (to start it again)
  el.classList.add(kind);
  clearTimeout(screenFx[kind]);
  screenFx[kind] = setTimeout(() => el.classList.remove(kind), ms);
}
function heroHue(h) { return !h ? HUES.warrior : h.cls === 'archer' ? HUES.archer : h.cls === 'novice' ? HUES.novice : h === hero && me.oath ? HUES.oath : HUES.warrior; }
function heroAt(h) { return { x: h.group.position.x, y: h.group.position.y + h.body.position.y, z: h.group.position.z }; }
function combatEvent(ev) {
  const mine = isMe(ev.pid);
  if (ev.type === 'cast') {
    const h = heroOf(ev.pid);
    if (!h) return;
    const melee = h.cls !== 'archer', hue = heroHue(h), at = heroAt(h), small = h.cls === 'novice' ? 0.7 : 1;
    switch (ev.skill) {
      case 'basic':
        if (melee) cfx.slash(ev.x, at.y + 0.52, ev.z, ev.f, ev.r || 2.6, ev.n ?? 0, hue, small);
        if (mine && ev.n === 3) shake(0.06);
        break;
      case 'charge': cfx.charge(ev.pid, ev.x, ev.z, ev.full || 0.9, undefined, PERFECT_HEAVY.perfect); break;
      case 'chargeEnd': cfx.chargeEnd(ev.pid); break;
      case 'heavy':
        cfx.chargeEnd(ev.pid);
        if (melee) setTimeout(() => { const p = heroAt(h); cfx.slash(p.x, p.y + 0.55, p.z, ev.f, (ev.r || 3) * 1.05, 'heavy', HUES.heavy, 1.2 * small); cfx.shock(p.x + Math.cos(ev.f) * 1.6, p.z + Math.sin(ev.f) * 1.6, 2.6 * small, HUES.heavy, 0.4); }, 160);
        else cfx.impact(at.x + Math.cos(ev.f) * 0.6, at.y + 0.62, at.z + Math.sin(ev.f) * 0.6, HUES.archer, true);
        if (mine) { shake(0.12 + 0.18 * (ev.k || 0)); fovKick = Math.max(fovKick, 3 + 3 * (ev.k || 0)); }
        if (ev.perfect) {
          // (1.3.2) a perfect release: a golden burst, the world held a moment longer, and it says so
          setTimeout(() => { const p = heroAt(h); cfx.shock(p.x + Math.cos(ev.f) * 1.6, p.z + Math.sin(ev.f) * 1.6, 3.6 * small, 0xfff1b0, 0.5); cfx.impact(p.x + Math.cos(ev.f) * 1.4, p.y + 0.6, p.z + Math.sin(ev.f) * 1.4, 0xfff1b0, true); }, 170);
          if (mine) { hitStop(0.14); shake(0.38); fovKick = Math.max(fovKick, 8); screenFx('gold', 380); fx.number(ev.x, ev.z, 'PERFECT', 'perfect gold'); }
        }
        break;
      case 'counter':
        cfx.ghost(h.rig && h.rig.group, HUES.perfect, 0.45, 0.5);
        setTimeout(() => { const p = heroAt(h); if (melee) cfx.slash(p.x, p.y + 0.55, p.z, ev.f, (ev.r || 3) * 1.05, 'counter', HUES.perfect, 1.3 * small); else cfx.impact(p.x, p.y + 0.62, p.z, HUES.perfect, true); }, (ev.dur || 0) * 1000);
        if (mine) { fovKick = Math.max(fovKick, 7); shake(0.16); screenFx('flash', 220); }
        break;
      case 'dodge':
        cfx.ghost(h.rig && h.rig.group, ev.perfect ? HUES.perfect : 0xffffff, ev.perfect ? 0.6 : 0.3, ev.perfect ? 0.6 : 0.22);
        if (ev.perfect) {
          cfx.shock(ev.x, ev.z, 3.2, HUES.perfect, 0.55);
          cfx.pillar(ev.x, ev.z, HUES.perfect, 2.2 * small, 0.5);
          if (mine) { if (!net) slowT = 0.55; screenFx('perfect', 900); fx.number(ev.x, ev.z, 'PERFECT', 'perfect'); }
        }
        break;
      case 'oath':
        cfx.pillar(ev.x, ev.z, HUES.oath, 2.6, 0.7);
        cfx.shock(ev.x, ev.z, 3.6, HUES.oath, 0.55);
        if (mine) { shake(0.25); screenFx('oath', 700); }
        break;
      case 'loose':
        { const f = Math.PI / 2 - h.group.rotation.y; cfx.impact(at.x + Math.cos(f) * 0.5, at.y + 0.62, at.z + Math.sin(f) * 0.5, 0xffe9a0, true); }
        if (mine) { shake(0.1 + Math.min(0.25, (ev.poured || 0) / 200)); fovKick = Math.max(fovKick, 5); }
        break;
      case 'leap': if (mine) fovKick = Math.max(fovKick, 4); break;
      case 'phase':
        // (1.4.2) the Link pulls tight: a ring of gold, a thin gold column, and the thread begins
        cfx.shock(ev.x, ev.z, 4, 0xffd36a, 0.5); cfx.pillar(ev.x, ev.z, 0xfff3cf, 2.6, 0.45); cfx.impact(at.x, at.y + 1, at.z, 0xffd36a, true);
        phasers.set(ev.pid, performance.now() / 1000 + (ev.t || PHASE.time) + 0.3); // (1.4.2) everyone sees its dome
        if (mine) { fovKick = Math.max(fovKick, 6); screenFx('flash', 200); }
        else if (Math.hypot(ev.x - me.x, ev.z - me.z) < 40) sound.play('phaseIn', ev.x, ev.z);
        break;
      case 'phaseEnd': phasers.delete(ev.pid); cfx.bubbleEnd(ev.pid); cfx.trailEnd(ev.pid); break;
      case 'rend': {
        // (1.4.2) the Berserker's Rift Rend: a tear opened straight through the other side, along his facing
        const fx0 = Math.cos(ev.f), fz0 = Math.sin(ev.f), V = THREE.Vector3;
        for (let i = 0; i < 4; i++) {
          const j = (i - 1.5) * 0.22;
          cfx.streak(new V(ev.x - fz0 * j, heightAt(ev.x, ev.z) + 0.9 + i * 0.18, ev.z + fx0 * j), new V(ev.x + fx0 * ev.len - fz0 * j, heightAt(ev.x + fx0 * ev.len, ev.z + fz0 * ev.len) + 0.9 + i * 0.18, ev.z + fz0 * ev.len + fx0 * j), i % 2 ? 0xfff3cf : 0xffc23a, 0.22 - i * 0.03);
        }
        for (let k = 1; k <= 5; k++) setTimeout(() => cfx.shock(ev.x + fx0 * ev.len * k / 5, ev.z + fz0 * ev.len * k / 5, ev.w * 0.8, k % 2 ? 0xffd36a : 0xfff3cf, 0.4), k * 40);
        cfx.slash(at.x, at.y + 0.6, at.z, ev.f, 4.2, 'heavy', 0xffe7a0, 1.5);
        if (mine) { shake(0.45); hitStop(0.12); fovKick = Math.max(fovKick, 9); screenFx('flash', 260); }
        break;
      }
      case 'tears': {
        // (1.4.2) the Sharpshooter's Falling Tears: arrows out of rifts in the air, onto everything held
        const V = THREE.Vector3;
        for (const id of ev.ids || []) {
          const b = net ? seen.get(id) : world.beasts[id - 1];
          if (!b) continue;
          const ox = b.x + (Math.random() - 0.5) * 3, oz = b.z + (Math.random() - 0.5) * 3;
          cfx.streak(new V(ox, heightAt(ox, oz) + 10, oz), new V(b.x, heightAt(b.x, b.z) + 0.8, b.z), (ev.n + id) % 2 ? 0xffd36a : 0xfff3cf, 0.09);
          cfx.impact(b.x, heightAt(b.x, b.z) + 0.9, b.z, 0xffe7a0, false);
          if (ev.n === 1) cfx.shock(ox, oz, 0.9, 0xffd36a, 0.5);
        }
        if (mine) { shake(0.08); if (ev.n === 1) screenFx('flash', 160); }
        break;
      }
      case 'shatter': cfx.shock(ev.x, ev.z, ev.r, 0xffd36a, 0.5); cfx.pillar(ev.x, ev.z, 0xfff3cf, 2.4, 0.5); if (mine) shake(0.3); break;
      case 'phaseFull': if (mine) note('Phasewalk is full: V.'); break;
    }
  } else if (ev.type === 'slam') {
    cfx.shock(ev.x, ev.z, ev.r, ev.kind === 'plunge' ? HUES.heavy : 0xffb347, 0.5);
    cfx.impact(ev.x, heightAt(ev.x, ev.z) + 0.3, ev.z, ev.kind === 'plunge' ? HUES.heavy : 0xffb347, true);
    if (mine) { shake(0.32); hitStop(0.07); }
  } else if (ev.type === 'hit') {
    const h = heroOf(ev.pid);
    const big = !!ev.crit || ev.dmg >= 150;
    cfx.impact(ev.x, heightAt(ev.x, ev.z) + 0.75, ev.z, ev.shot ? (big ? 0xffe9a0 : HUES.archer) : heroHue(h), big);
    if (mine && !ev.shot) { hitStop(big ? 0.09 : 0.05); shake(big ? 0.12 : 0.05); } else if (mine && big) shake(0.06);
    if (mine) countHit();
    if (ev.id) view.struck(ev.id); // (1.5) the body struck flashes
  } else if (ev.type === 'die') cfx.shock(ev.x, ev.z, 1.8, 0xd8d2c4, 0.45);
  else if (ev.type === 'swipe' && mine && ev.dmg) shake(0.14);
  else if (ev.type === 'crash') cfx.shock(ev.x, ev.z, ev.r, 0xff5a3a, 0.6);
  // (1.5.1) slammed into something solid; pinned against it
  else if (ev.type === 'wallSlam') { cfx.shock(ev.x, ev.z, 1.6, 0xffd27a, 0.5); fx.puff(ev.x, ev.z, 0xbfae92); if (mine) { shake(0.22); hitStop(0.08); floatWord(ev.x, ev.z, 'Slam!'); learnt('slam'); } }
  else if (ev.type === 'glance') { cfx.shock(ev.x, ev.z, 0.6, 0xfff0b0, 0.25); if (mine) learnt('slam'); } // (1.5.1) a Ricochet banked off a tree
  else if (ev.type === 'pin') { cfx.shock(ev.x, ev.z, 1.1, 0x9fd8ff, 0.4); if (mine) { floatWord(ev.x, ev.z, 'Pinned!'); learnt('slam'); } }
}
/** (1.5.1) A word over the fight (Slam!, Pinned!): up and gone in a moment. */
function floatWord(x, z, text) {
  const el = document.createElement('div');
  el.className = 'floatword';
  el.textContent = text;
  document.body.appendChild(el);
  const v = new THREE.Vector3(x, heightAt(x, z) + 2.0, z).project(view.camera);
  el.style.left = `${((v.x + 1) / 2) * innerWidth}px`;
  el.style.top = `${((1 - v.y) / 2) * innerHeight}px`;
  setTimeout(() => el.remove(), 900);
}
/** (1.5.1) In the water: rings spread from him as he swims, a splash going in, and once, what swimming allows. */
let rippleT = 0;
function swimTick(dt) {
  document.body.classList.toggle('swimming', !!me.swim);
  if (!me.swim) return;
  if ((rippleT -= dt) > 0) return;
  rippleT = me.moving ? 0.32 : 0.9;
  fx.ring(me.x, me.z, me.moving ? 0.9 : 0.6, 0xd8f2ff, 0.8, WATER.y + 0.02);
}
function swimEvent(ev) {
  if (ev.type !== 'swim') return;
  fx.ring(ev.x, ev.z, 1.6, 0xeaf8ff, 0.6, WATER.y + 0.02);
  fx.puff(ev.x, ev.z, 0xeaf6ff);
  if (isMe(ev.pid)) {
    sound.play(ev.on ? 'land' : 'step', ev.x, ev.z);
    if (ev.on && !story.swam) { story.swam = true; saveStory(story); note('Swimming: slower, and no fighting in the water. Shift dashes ahead.'); }
  }
}
function onEvent(ev) {
  soundEvent(ev);
  swimEvent(ev);
  combatEvent(ev);
  coachEvent(ev);
  if (trial) trialEvent(ev);
  huntEvent(ev);
  trickEvent(ev);
  bountyEvent(ev);
  taleEvent(ev); // (1.5.1)
  drillEvent(ev); // (1.5.3)
  gearEvent(ev);
  if (ev.type === 'die' && ev.story === 'unbound') showQuest(); // (1.0) a ward's guard down
  vesperEvent(ev);
  contractEvent(ev);
  if (ev.type === 'shot') {
    // (0.99.27) from his bow, jumping or not; (0.99.28) yours climb onto the crosshair's line
    const h = heroOf(ev.pid);
    let ray = null;
    if (isMe(ev.pid) && !cutscene.active) { view.camera.getWorldDirection(aimDir); const c = view.camera.position; ray = { x: c.x, y: c.y, z: c.z, dx: aimDir.x, dy: aimDir.y, dz: aimDir.z }; }
    fx.shot(h ? { ...ev, y: heroAt(h).y + 0.62, ray } : ev); // (1.5) from the hand, wherever the hill has him
  }
  else if (ev.type === 'cast') { const h = heroOf(ev.pid); if (h) animate(h, ev); if (ev.arc) fx.arc(ev.x, ev.z, ev.f, ev.r, ev.arc); }
  else if (ev.type === 'emote') { const h = heroOf(ev.pid); if (h) startEmote(h, ev.id); }
  else if (ev.type === 'face') { const h = heroOf(ev.pid); if (h) showFace(h, ev.id); }
  else if (ev.type === 'slam') fx.ring(ev.x, ev.z, ev.r, 0xffb347, 0.5);
  else if (ev.type === 'hit' && ev.stored) fx.number(ev.x, ev.z, String(ev.dmg), 'stored'); // (1.4.2) kept by time, not felt yet
  else if (ev.type === 'rupture') {
    // (1.4.2) time lets go: everything kept lands at once
    fx.number(ev.x, ev.z, `${ev.dmg}`, 'rupture');
    cfx.impact(ev.x, heightAt(ev.x, ev.z) + 1, ev.z, 0xfff3cf, true);
    cfx.shock(ev.x, ev.z, 2.6, 0xffd36a, 0.45);
    if (isMe(ev.pid)) { shake(0.18); hitStop(0.05); }
  }
  else if (ev.type === 'hit' && ev.shot) { fx.landed(ev.x, ev.z); fx.number(ev.x, ev.z, ev.crit ? `${ev.dmg}!` : String(ev.dmg), isMe(ev.pid) && (ev.crit || ev.dmg > 300) ? 'big' : 'dealt'); }
  else if (ev.type === 'hit') fx.number(ev.x, ev.z, ev.crit ? `${ev.dmg}!` : String(ev.dmg), isMe(ev.pid) && (ev.crit || (ev.shot && ev.dmg > 300)) ? 'big' : 'dealt');
  else if (ev.type === 'blood' && isMe(ev.pid)) fx.number(heroX, heroZ, `-${ev.n}`, 'taken'); // (0.99.21) a Berserker's blood price
  else if (ev.type === 'die') { fx.puff(ev.x, ev.z); if (isMe(ev.pid)) { note(`${BEASTS[ev.kind] ? BEASTS[ev.kind].name : 'It'} falls.`); gainXp((ev.xp || 0) * (ev.story ? STORY_BEAST : 1)); } } // (0.99.36) and its experience
  else if (ev.type === 'aggro' && isMe(ev.pid)) { const t = net ? seen.get(ev.id) : world.beasts[ev.id - 1]; note(`A ${t && t.type ? BEASTS[t.type].name : 'beast'} is coming for you.`); }
  // (1.5.2) a Thornhog about to charge: the lane it will run, marked on the ground, and its body drawing back
  else if (ev.type === 'howl' && !cutscene.active && Math.hypot(ev.x - me.x, ev.z - me.z) < 30) note(`A wolf howls. ${ev.n === 1 ? 'Another answers' : 'Two more answer'}.`);
  else if (ev.type === 'lane') { fx.lane(ev.x, ev.z, ev.f, ev.len, ev.w, ev.warn); view.winding(ev.id, net ? seen.get(ev.id) : null); }
  else if (ev.type === 'wind') {
    view.winding(ev.id, net ? seen.get(ev.id) : null); // (1.1.2) a blow coming
    // (1.5) at you (near enough to be): its tell, the ring that closes as it lands
    if (!me.dead && Math.hypot(ev.x - me.x, ev.z - me.z) < 6.5) { fx.tell(ev.id, ev.t || 0.4); lessonSeen('wind'); }
  }
  else if (ev.type === 'swipe') {
    if (ev.id) view.swiped(ev.id, net ? seen.get(ev.id) : null); // (0.99.29) a beast with a body swings it
    if (ev.ally) { // (1.5.16) at one of the Hounds: they take it (a flinch, a spark), and are not hurt
      const a = company[ev.ally];
      if (a && !a.once && !cutscene.active) { a.play('flinch', { speed: 1.4, fade: 0.1 }); cfx.impact(a.x, heightAt(a.x, a.z) + 0.9, a.z, 0xd8d2c4, false); }
      return;
    }
    const h = heroOf(ev.pid);
    if (h) h.anim.hit = true;
    if (isMe(ev.pid)) { if (ev.dmg) { hurtT = 0.35; fx.number(heroX, heroZ, `-${ev.dmg}`, 'taken'); } else fx.number(heroX, heroZ, 'dodged', 'heal'); }
  } else if (ev.type === 'down' && isMe(ev.pid)) note('You are down. You will get up at Sunmere\'s gate.');
  else if (ev.type === 'up' && isMe(ev.pid)) { prev.x = me.x; prev.z = me.z; note('Back on your feet at the gate.'); }
}

// ---- chat (together)
const chatLines = [];
function say(text, quiet) {
  chatLines.push({ text, t: 12, quiet });
  if (chatLines.length > 7) chatLines.shift();
  drawChat();
}
function drawChat() {
  $('chat-log').innerHTML = '';
  for (const l of chatLines) {
    const d = document.createElement('div');
    d.textContent = l.text;
    if (l.quiet) d.className = 'quiet';
    d.style.opacity = String(Math.min(1, l.t / 2));
    $('chat-log').appendChild(d);
  }
}
$('chat-in').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    const t = $('chat-in').value.trim();
    if (t && net && net.ready) net.send({ t: 'chat', text: t });
    $('chat-in').value = '';
    $('chat-in').classList.add('hidden');
    $('chat-in').blur();
    relock(); // back to looking round (Enter is a key press: allowed)
  } else if (e.key === 'Escape') { $('chat-in').classList.add('hidden'); $('chat-in').blur(); drawLookHint(); }
  e.stopPropagation();
});

// ---- the battle display: health, mana, skills, the Link
/**
 * (1.3) The skill bar: a lit round tile for each, with its icon (src/ui/skillglyphs.js), its key below, its mana cost
 * in a chip, and its cooldown as a sweep that unwinds. The blow (left click, a ring round it while a heavy blow
 * charges, and COUNTER over it after a perfect dodge), the dodge (Shift), then Q, E and R (the biggest).
 */
// (1.5) Phasewalk, the Link's own: the largest, last, its border filling as the gauge does (as an ultimate's does)
const SKILL_SLOTS = [['basic', 'LMB', 'small'], ['D', 'Shift', 'small'], ['Q', 'Q', ''], ['E', 'E', ''], ['R', 'R', 'big'], ['V', 'V', 'ult phase']];
const slotWas = {};
function drawSkills() {
  const kit = KITS[me.cls];
  const icons = LACUNA_GLYPH[me.cls] || LACUNA_GLYPH.novice;
  $('skills').innerHTML = '';
  for (const [k, key, size] of SKILL_SLOTS) {
    const s = k === 'basic' ? kit.basic : k === 'D' ? { name: 'Dodge' } : k === 'V' ? (me.phaseOn ? { name: 'Phasewalk' } : null) : kit[k];
    if (!s) continue; // (unarmed: no skills yet; (1.3.2) the Phasewalk once the Link has opened it)
    const d = document.createElement('div');
    d.className = `sk ${size}`;
    d.id = 'sk-' + k;
    d.style.setProperty('--hue', CLASS_HUE[me.cls] || CLASS_HUE.warrior);
    const cost = k === 'basic' || k === 'D' || k === 'V' ? '' : s.manaText ? (s.mana ? `${s.mana}+` : '') : String(s.mana);
    d.innerHTML = `${k === 'V' ? '<div class="charge"></div>' : ''}<div class="skill-ic">${k === 'basic' ? '<div class="charge"></div>' : ''}${glyph(icons[k])}<div class="cd"></div><div class="n"></div></div><span class="m">${cost}</span><span class="k">${key}</span>`;
    $('skills').appendChild(d);
    slotWas[k] = 0;
  }
}
/** (1.3) Hits in a row (yours), shown big at the right while they keep coming. */
let comboHits = 0, comboUntil = 0;
function countHit() {
  comboHits++;
  comboUntil = performance.now() + 2400;
  const el = $('combo');
  el.firstChild.textContent = comboHits;
  el.classList.toggle('hidden', comboHits < 2);
  el.classList.remove('pop');
  void el.offsetWidth;
  el.classList.add('pop');
}
function drawLink() {
  if (!linkAwake) { $('link').textContent = 'Dimension Link: asleep · something is missing'; return; }
  const L = net && net.ready ? me.link : linkNow();
  const peak = linkPower(L), share = memoryShare(me.memory || 0);
  const from = TRY[tryAt] !== null && !(net && net.ready && linkFromLabel) ? `trying level ${TRY[tryAt]} in every slot (L)` : linkFromLabel || 'your Eternal gear';
  // (1.5) what he remembers of who he was, and what that lends him now
  $('link').textContent = `Dimension Link ×${linkMult(peak * share).toFixed(2)} · Memories ${me.memory || 0} / ${MEMORY_MAX} (${Math.round(share * 100)}% of ×${linkMult(peak).toFixed(2)}) · ${from} · J for more`;
}
/** (1.5) Memories come back as he lives here: applied (here and on the server) and told, once each. */
function checkMemory() {
  const m = memoryFrom(story, me.level || 1);
  if (m === (me.memory || 0)) return;
  const was = me.memory || 0;
  world.setMemory(1, m);
  if (net && net.ready) net.send({ t: 'memory', m });
  drawLink();
  if (m > was && m > (story.memSeen || 0)) {
    story.memSeen = m;
    saveStory(story);
    const M2 = MEMORIES[m];
    toast(`A memory returns: ${M2.name}`, `${Math.round(M2.share * 100)}% of who you were · ${M2.perk}`);
    sound.play('phaseFull', me.x, me.z);
    screenFx('gold', 600);
  }
}
function drawHud() {
  const kit = KITS[me.cls];
  const hpK = Math.max(0, me.hp / me.maxHp);
  $('hp').querySelector('.v').style.width = `${hpK * 100}%`;
  $('hp').querySelector('.lag').style.width = `${hpK * 100}%`; // (1.3) a pale trail behind a loss, catching up a moment later
  $('hp').lastChild.textContent = `${Math.ceil(me.hp)} / ${me.maxHp}`;
  $('mpb').querySelector('.v').style.width = `${(me.mp / me.maxMp) * 100}%`;
  $('mpb').lastChild.textContent = `${Math.floor(me.mp)} / ${me.maxMp}`;
  const lv = levelOf(story.xp || 0);
  $('xpb').querySelector('.v').style.width = `${lv.need ? (lv.into / lv.need) * 100 : 100}%`;
  $('lvl-n').textContent = lv.level;
  $('lvl').title = lv.need ? `Level ${lv.level} · ${lv.into} / ${lv.need} xp` : `Level ${lv.level} (the most there is)`;
  for (const [k] of SKILL_SLOTS) {
    const el = $('sk-' + k);
    if (!el) continue;
    if (k === 'V') {
      // (1.3.2) the Phasewalk gauge: a ring that fills; full, it glows; in one, the seconds left
      el.querySelector('.charge').style.setProperty('--ch', (me.phaseT > 0 ? me.phaseT / (PHASE.time + ((me.mem && me.mem.phaseTime) || 0)) : me.phase / PHASE.max).toFixed(3));
      el.classList.toggle('full', me.phase >= PHASE.max && !(me.phaseT > 0));
      el.classList.toggle('on', me.phaseT > 0);
      el.querySelector('.n').textContent = me.phaseT > 0 ? Math.ceil(me.phaseT) : me.phase >= PHASE.max ? '' : `${Math.floor(me.phase)}%`;
      continue;
    }
    const s = k === 'basic' ? kit.basic : k === 'D' ? null : kit[k];
    const left = k === 'basic' ? Math.max(0, me.basicT) : k === 'D' ? Math.max(0, me.dodgeCd || 0) : Math.max(0, me.cd[k]);
    const full = k === 'basic' ? kit.basic.every : k === 'D' ? DODGE.cd : s.cd;
    el.style.setProperty('--cd', Math.min(1, left / full).toFixed(3));
    // (0.99.21) a Deadeye being drawn shows the mana poured in; a skill only blood can pay for shows red
    const pouring = k === 'R' && me.draw;
    el.querySelector('.n').textContent = pouring ? `+${Math.round(me.draw.poured)}` : left > 0.95 && k !== 'basic' ? Math.ceil(left) : '';
    el.classList.toggle('cooling', left > 0.05 && k !== 'basic');
    // (1.3) a flash as it comes ready again
    if (slotWas[k] > 0.3 && left <= 0) { el.classList.remove('ready'); void el.offsetWidth; el.classList.add('ready'); }
    slotWas[k] = left;
    if (s && k !== 'basic') {
      const short = me.mp < s.mana;
      el.classList.toggle('dry', short && !world.canPay(me, s.mana));
      el.classList.toggle('blood', short && world.canPay(me, s.mana));
    }
    el.classList.toggle('on', (k === 'E' && !!me.whirl) || (k === 'R' && (!!me.oath || !!me.draw)));
    if (k === 'R') {
      el.classList.toggle('oath', !!me.oath); // (1.4.2) Crimson Oath on: a red line running round it, and the screen's edge
      $('oathedge').classList.toggle('on', !!me.oath);
    }
    if (k === 'basic') {
      el.classList.toggle('counter', (me.counterT || 0) > 0);
      const H = kit.heavy, ch = me.charge && H ? Math.min(1, me.charge.t / H.full) : 0;
      // (1.3.2) full: the moment to let go (bright, pulsing); held past it, the moment has gone (dim)
      const over = !!(me.charge && H && me.charge.t > H.full + H.perfect);
      el.querySelector('.charge').style.setProperty('--ch', ch.toFixed(3));
      $('chargering').style.display = me.charge ? 'block' : 'none';
      $('chargering').style.setProperty('--ch', ch.toFixed(3));
      $('chargering').classList.toggle('full', ch >= 1 && !over);
      $('chargering').classList.toggle('over', over);
    }
  }
  if (comboHits && performance.now() > comboUntil) { comboHits = 0; $('combo').classList.add('hidden'); }
  $('hp').classList.toggle('bloodied', world.bloodied(me));
  $('down').style.display = me.dead ? 'flex' : 'none';
  if (me.dead) $('down-t').textContent = `Getting up at Sunmere's gate in ${Math.max(0, Math.ceil(me.downT))} s`;
}

// ---- input
const keys = new Set();
let yaw = -Math.PI / 2, pitch = 0.26, dist = 3.3, overlay = false, firing = false, scoped = false;
let walking = false; // Ctrl (or C) toggles walking: held, Ctrl sets off the browser's own shortcuts
let altFree = false; // Alt held: the mouse is yours (hover for descriptions); let go and it looks around again
const typing = (e) => e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA');
const locked = () => document.pointerLockElement === canvas;
const chatOpen = () => !$('chat-in').classList.contains('hidden');
/** Take the mouse back for looking (needs a key or a click: browsers only allow it then). */
function relock() {
  // (1.4.3) never in a scene: the mouse stays yours while it plays (a key to advance the lines used to take it back)
  if (locked() || cutscene.active || altFree || chatOpen() || webUI.open || ['journal', 'board', 'gear', 'riftpick', 'howto'].some((id) => !$(id).classList.contains('hidden')) || !canvas.requestPointerLock) return;
  try {
    const r = canvas.requestPointerLock();
    if (r && r.catch) r.catch(() => {});
  } catch (err) {
    /* refused (too soon after Esc): the next key or click tries again */
  }
}
addEventListener('keydown', (e) => {
  if (typing(e)) return;
  // (1.5.14) B: report a bug, anywhere, in a scene or not (B for bug, next to V; test players moved to Shift+B)
  if (e.code === 'KeyB' && !e.shiftKey && !e.repeat) { e.preventDefault(); openBugReport(); return; }
  if (cutscene.active) {
    // a scene is playing: Space/E/Enter for its lines and prompts, Esc to skip; nothing else
    if (!e.repeat) cutscene.key(e.code);
    if (e.code !== 'F12') e.preventDefault();
    return;
  }
  if (e.key === 'Alt') {
    e.preventDefault(); // (Alt alone would open the browser's menu)
    if (!altFree) { altFree = true; firing = false; scoped = false; if (locked()) document.exitPointerLock(); drawLookHint(); }
    return;
  }
  // back from another tab or window: any game key takes the mouse again (Esc and the F keys do not)
  if (!locked() && e.code !== 'Escape' && !panelKey(e) && e.code !== 'KeyH' && $('howto').classList.contains('hidden') && !webUI.open && !/^F\d+$/.test(e.code)) relock(); // ((0.99.37) not for the talent web: it wants the mouse)
  if (e.repeat && (e.code === 'ControlLeft' || e.code === 'ControlRight' || e.code === 'KeyC')) return;
  keys.add(e.code);
  // (0.99.35) C, running: a slide (and Space out of it, a long leap). Otherwise C (or Ctrl) walks, or runs again.
  if (e.code === 'KeyC' && !walking && me.moving && !cutscene.active && world.slide(1)) { if (net && net.ready) net.send({ t: 'slide' }); }
  else if (e.code === 'ControlLeft' || e.code === 'ControlRight' || e.code === 'KeyC') { walking = !walking; note(walking ? 'Walking (Ctrl or C to run again).' : 'Running.'); }
  if (e.code === 'F3') { overlay = !overlay; $('stats').classList.toggle('hidden', !overlay); e.preventDefault(); }
  if (e.code === 'KeyB' && e.shiftKey && overlay) addBot(); // (1.5.3) test players: only with the test numbers up (F3); (1.5.14) Shift+B (B reports a bug)
  if (e.code === 'KeyH') toggleHowto(); // (1.5) how to play (the tricks among it)
  // (1.5.1) the panels on keys by the left hand (Tab gear, G web, Z journal); the old ones (I, P, J) still work
  if (panelKey(e) === 'web') { e.preventDefault(); toggleWeb(); }
  if (panelKey(e) === 'journal') { e.preventDefault(); toggleJournal(); }
  if (panelKey(e) === 'gear') { e.preventDefault(); toggleGear(); }
  if (panelKey(e) === 'map') { e.preventDefault(); toggleMap(); }
  else if (e.code === 'Escape' && !$('map').classList.contains('hidden')) toggleMap();
  if (e.code === 'KeyF') { const u = nearestUse(); if (u) u.fn(); }
  if (e.code === 'KeyL') {
    if (!linkAwake) note('The Link is asleep. Something was torn out of you on the way here. (Testing: add ?link=1 to the address to wake it.)');
    else if (net && net.ready) note('Together, the server decides your Link (your account\'s Eternal gear if you are signed in).');
    else { tryAt = (tryAt + 1) % TRY.length; world.setLink(1, linkNow()); linkFromLabel = TRY[tryAt] === null ? 'your Eternal gear on this browser' : ''; drawLink(); note(TRY[tryAt] === null ? 'Your own Eternal gear again.' : `Trying Eternal level ${TRY[tryAt]} in every slot (beasts are tuned for 10).`); }
  }
  if ((e.code === 'KeyT' || e.code === 'KeyY') && !e.repeat && !wheel) { openWheel(e.code === 'KeyT' ? 'emote' : 'face'); return; }
  if (wheel) {
    const d = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0'].indexOf(e.code);
    if (d >= 0 && d < wheel.items.length) { pick(d); closeWheel(true); }
    return;
  }
  if ((e.code === 'KeyQ' || e.code === 'KeyE' || e.code === 'KeyR') && !e.repeat) act(e.code.slice(3));
  if (e.code === 'Enter' && net && net.ready) {
    keys.clear();
    if (locked()) document.exitPointerLock();
    $('chat-in').classList.remove('hidden');
    $('chat-in').focus();
    e.preventDefault();
  }
  const n = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code);
  if (n >= 0) wear(['warrior', 'archer', 'mage', 'rogue'][n]);
  if (e.code === 'Space' && !e.repeat && world.jump(1) && net && net.ready) net.send({ t: 'jump' });
  // (1.3.2) V: the Phasewalk, when its gauge is full
  if (e.code === 'KeyV' && !e.repeat && !cutscene.active && !me.dead) phasewalk();
  // (1.3) Shift: a dodge as it goes down (held, you sprint on after it)
  if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight') && !e.repeat && !cutscene.active && !me.dead) dodge();
  if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
});
addEventListener('keyup', (e) => {
  keys.delete(e.code);
  if (e.code === 'KeyE' || e.code === 'KeyR') letGo(e.code.slice(3)); // (0.99.21) a held Whirlwind or Deadeye
  if ((e.code === 'KeyT' && wheel && wheel.kind === 'emote') || (e.code === 'KeyY' && wheel && wheel.kind === 'face')) closeWheel(true);
  if (e.key === 'Alt') {
    e.preventDefault();
    altFree = false;
    hideTip();
    relock(); // (browsers allow it for a few seconds after a key press; held longer, the next key or click does it)
    drawLookHint();
  }
});
addEventListener('blur', () => { keys.clear(); firing = false; scoped = false; altFree = false; hideTip(); closeWheel(false); letGo('E'); letGo('R'); });
function drawLookHint() {
  $('look-hint').textContent = altFree ? 'Hover for descriptions · let go of Alt to look around' : 'Click, or press any key, to look around · hold Alt to use the mouse';
  $('look-hint').classList.toggle('hidden', locked() || chatOpen());
}
document.addEventListener('pointerlockchange', () => {
  if (webUI.open && locked()) { document.exitPointerLock(); return; } // (0.99.37) the talent web keeps the mouse
  if (!locked()) { firing = false; scoped = false; }
  drawLookHint();
});
canvas.addEventListener('mousedown', (e) => {
  if (cutscene.active) { cutscene.key('Click'); return; }
  if (!locked()) {
    if (!altFree) relock(); // a click takes the mouse back (it does not also shoot: you were not aiming); with Alt held, clicks are yours
    return;
  }
  if (e.button === 0) { firing = true; heldFor = 0; if (!me.dead) act('basic'); } // (1.3) a blow as it goes down; held, a heavy blow
  if (e.button === 2 && me.cls === 'archer' && !scoped) setScoped(true);
});
addEventListener('mouseup', (e) => {
  if (e.button === 0) { firing = false; if (me.charge) letGo('H'); }
  if (e.button === 2 && scoped) setScoped(false);
});
/**
 * (1.5.1) Into the scope and out of it, aimed at the same thing. The camera moves (over the shoulder to the eyes and
 * back), so the same heading pointed somewhere else: what was under the crosshair is found first (a beast, the
 * ground, or far off), and the view turned so the new camera looks straight at it.
 */
function setScoped(on) {
  const P = sightPoint();
  scoped = on;
  const hx = me.x, hz = me.z, hy = me.y || 0;
  for (let it = 0; it < 4; it++) {
    // where the camera will be with this heading (as the frame puts it), and the heading from there to P
    let cx, cy, cz;
    if (on) { cx = hx + Math.cos(yaw) * 0.2; cy = HERO_H * 0.9 + hy; cz = hz + Math.sin(yaw) * 0.2; }
    else {
      const under = world.land.groundAt(hx, hz, hy + 0.1);
      cx = hx - Math.sin(yaw) * 0.5; cy = HERO_H * 1.05 + under + Math.max(0, hy - under) * 0.6; cz = hz + Math.cos(yaw) * 0.5; // (the shoulder the ray passes over)
    }
    const dx = P.x - cx, dy = P.y - cy, dz = P.z - cz, d = Math.hypot(dx, dy, dz) || 1;
    yaw = Math.atan2(dz, dx);
    pitch = Math.max(-0.6, Math.min(1.2, -Math.asin(dy / d))); // (the same limits as the mouse)
  }
  if (!on) camGround = null; // (the shoulder camera starts again from where he stands)
}
/** (1.5.1) The point under the crosshair now: the first beast the line of sight meets, else the ground, else far ahead. */
function sightPoint() {
  view.camera.getWorldDirection(aimDir);
  const c = view.camera.position;
  let best = null, bt = 90;
  for (const b of net ? seenBeasts : nearBeasts) {
    if (b.dead) continue;
    const tall = (b.tall || 1.9) * (b.size || 1), mid = heightAt(b.x, b.z) + tall * 0.55;
    const t = (b.x - c.x) * aimDir.x + (mid - c.y) * aimDir.y + (b.z - c.z) * aimDir.z;
    if (t < 1 || t > bt) continue;
    const px = c.x + aimDir.x * t, py = c.y + aimDir.y * t, pz = c.z + aimDir.z * t;
    if (Math.hypot(px - b.x, pz - b.z) < (b.r || 0.6) * 1.2 && Math.abs(py - mid) < tall * 0.6) { bt = t; best = { x: px, y: py, z: pz }; }
  }
  if (best) return best;
  for (let t = 0.5; t < 90; t += 0.5) {
    const x = c.x + aimDir.x * t, y = c.y + aimDir.y * t, z = c.z + aimDir.z * t;
    if (y <= world.land.heightAt(x, z)) return { x, y, z };
  }
  return { x: c.x + aimDir.x * 90, y: c.y + aimDir.y * 90, z: c.z + aimDir.z * 90 };
}
addEventListener('mousemove', (e) => {
  if (wheel && locked()) { wheelMove(e.movementX, e.movementY); return; } // pointing at the wheel, not looking round
  if (!locked()) { if (altFree) hoverAt(e.clientX, e.clientY); return; }
  const k = scoped ? 0.35 : 1;
  yaw += e.movementX * 0.0032 * k;
  pitch = Math.max(-0.6, Math.min(1.2, pitch + e.movementY * 0.0028 * k));
});
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

// ---- hover descriptions (hold Alt): skills, and beasts in the world
function showTip(html, x, y) {
  const t = $('tip');
  t.innerHTML = html;
  t.classList.remove('hidden');
  t.style.left = `${Math.min(innerWidth - t.offsetWidth - 8, x + 14)}px`;
  t.style.top = `${Math.max(8, y - t.offsetHeight - 10)}px`;
}
function hideTip() {
  $('tip').classList.add('hidden');
}
const tipV = new THREE.Vector3();
function hoverAt(x, y) {
  if (document.elementFromPoint(x, y) !== canvas) return; // over the HUD: its own descriptions
  const list = net ? seenBeasts : nearBeasts;
  let best = null, bd = 34 * 34;
  for (const b of list) {
    if (b.dead || (b.x - me.x) ** 2 + (b.z - me.z) ** 2 > 60 * 60) continue;
    tipV.set(b.x, heightAt(b.x, b.z) + (b.tall || 1.8) * 0.55, b.z).project(view.camera);
    if (tipV.z > 1) continue;
    const sx = ((tipV.x + 1) / 2) * innerWidth, sy = ((1 - tipV.y) / 2) * innerHeight;
    const d = (sx - x) ** 2 + (sy - y) ** 2;
    if (d < bd) { bd = d; best = b; }
  }
  if (!best) return hideTip();
  const type = best.type || (world.beasts[best.id - 1] && world.beasts[best.id - 1].type);
  const def = BEASTS[type];
  if (!def) return hideTip();
  const hp = Math.round((best.hp ?? 1) * def.hp);
  showTip(`<b>${def.name}</b><br>${hp.toLocaleString()} / ${def.hp.toLocaleString()} health<br><span>Hits for ${def.dmg}, every ${def.every} s · fights within ${def.aggro} m of you</span>`, x, y);
}
$('skills').addEventListener('mouseover', (e) => {
  const sk = e.target.closest && e.target.closest('.sk');
  if (!sk) return;
  const k = sk.id.slice(3), kit = KITS[me.cls];
  const r = sk.getBoundingClientRect();
  if (k === 'V') return showTip(`<b>Phasewalk</b> <span>V</span><br>Through the Link, half a step into the other side, where time stands still: for ${PHASE.time} seconds every beast in sight is held (a great one only slowed), for you and anyone fighting beside you. Your path strikes through the other side (${(PHASE.strike[me.cls] || PHASE.strike.novice).name}), and every blow dealt to what is held is kept, then lands at once, ${PHASE.burst} times over, when time lets go.<br>It fills as you fight: every blow that lands and every dodge, and far more for a perfect dodge, a counter, a perfect release, the last blow of a full string.<br><span>${Math.floor(me.phase)} / ${PHASE.max}</span>`, r.left - 160, r.top);
  if (k === 'D') return showTip(`<b>Dodge</b> <span>Shift</span><br>A quick dash the way you are moving (or back): nothing touches you while it lasts. Hold Shift after it to sprint.<br><b>Perfect dodge:</b> just before a blow lands, the attacker staggers, time slows (alone), and your next blow is a <b>counter</b>.<br><span>every ${DODGE.cd} s</span>`, r.left - 160, r.top);
  const s = k === 'basic' ? kit.basic : kit[k];
  // (1.3) the blow's tip says how it fights now: a string of four, held for a heavy blow, the counter, the plunge
  const what = k === 'basic' ? `${me.cls === 'warrior' ? 'Cut in front of you' : me.cls === 'novice' ? 'Punch in front of you (small fists; better than nothing)' : 'Shoot where the crosshair is'}. Click again and again: a <b>string of four</b>, the last the hardest.${kit.heavy ? `<br>Hold: <b>${kit.heavy.name}</b> (stronger the longer you hold, up to ${kit.heavy.full} s).${me.cls === 'archer' ? ' Fully drawn, it <b>pins</b> a beast standing by a tree, a rock or a wall.' : ' It knocks beasts back (so does the last blow of a string): knocked into a tree, a rock, a wall or a barrel, a beast is <b>slammed</b>, hurt again and stunned.'}` : ''}${kit.counter ? `<br>After a perfect dodge: <b>${kit.counter.name}</b>.` : ''}${kit.plunge ? `<br>In the air: <b>${kit.plunge.name}</b>, straight down.` : ''}` : s.text;
  showTip(`<b>${s.name}</b> <span>${k === 'basic' ? 'left click' : k}</span><br>${what}<br><span>${k === 'basic' ? 'no mana' : `${s.manaText || `${s.mana} mana`} · ${s.cd} s cooldown`}</span>${k === 'basic' ? `<br><em>${kit.passive}</em>` : ''}`, r.left - 160, r.top);
});
$('skills').addEventListener('mouseout', hideTip);
$('stats').classList.toggle('hidden', !overlay); // (1.3) the numbers for testing: F3
$('mp-head').addEventListener('click', () => $('mp').classList.toggle('folded')); // (1.3) walk together and sound: folded until wanted
addEventListener('wheel', (e) => { dist = Math.max(1.6, Math.min(10, dist * (e.deltaY > 0 ? 1.1 : 0.9))); }, { passive: true });

/** Where the crosshair points, on the ground (looking up: straight ahead, 45 m off). */
let camGround = null; // (1.5) the ground under the hero, as the camera follows it
const aimDir = new THREE.Vector3();
function aimPoint() {
  view.camera.getWorldDirection(aimDir);
  const c = view.camera.position;
  // (1.5) where the look meets the hills: marched along the ray (half-metre steps, then refined)
  if (aimDir.y < 0.25) {
    let prev = 0;
    for (let t = 0.5; t < 80; t += 0.5) {
      const x = c.x + aimDir.x * t, y = c.y + aimDir.y * t, z = c.z + aimDir.z * t;
      if (y <= world.land.heightAt(x, z)) {
        let lo = prev, hi = t;
        for (let k = 0; k < 6; k++) { const m = (lo + hi) / 2; if (c.y + aimDir.y * m <= world.land.heightAt(c.x + aimDir.x * m, c.z + aimDir.z * m)) hi = m; else lo = m; }
        const hx2 = c.x + aimDir.x * hi, hz2 = c.z + aimDir.z * hi;
        if ((hx2 - me.x) ** 2 + (hz2 - me.z) ** 2 < 70 * 70) return { x: hx2, z: hz2 };
        break;
      }
      prev = t;
    }
  }
  const h = Math.hypot(aimDir.x, aimDir.z) || 1;
  return { x: me.x + (aimDir.x / h) * 45, z: me.z + (aimDir.z / h) * 45 };
}
/**
 * (0.99.27) Where an attack goes: where the crosshair points, but never behind the hero or at his feet. (Looking
 * down from close behind him, the crosshair met the ground between him and the camera: his cut swung ahead and
 * landed on whatever was at his back.) Too near or behind, it is straight ahead along the camera's look instead.
 */
function attackPoint() {
  const a = aimPoint();
  view.camera.getWorldDirection(aimDir);
  const h = Math.hypot(aimDir.x, aimDir.z) || 1, fx0 = aimDir.x / h, fz0 = aimDir.z / h;
  if ((a.x - me.x) * fx0 + (a.z - me.z) * fz0 < 2) return { x: me.x + fx0 * 45, z: me.z + fz0 * 45 };
  return a;
}
/**
 * (1.4.2) Where a Skyfall lands. It used to take the attack's point, which, looking down at a beast close by,
 * turned into "straight ahead, 45 m off": he leapt his whole reach past it. Now: the beast nearest the crosshair
 * on screen (within reach) if there is one, else the ground under the crosshair, never further than it.
 */
function leapPoint(range) {
  const list = net ? seenBeasts : nearBeasts;
  const cx = innerWidth / 2, cy = innerHeight / 2;
  let best = null, bd = (Math.min(innerWidth, innerHeight) * 0.16) ** 2;
  for (const b of list) {
    if (b.dead || Math.hypot(b.x - me.x, b.z - me.z) > range + 2) continue;
    tipV.set(b.x, heightAt(b.x, b.z) + (b.tall || 1.8) * 0.5, b.z).project(view.camera);
    if (tipV.z > 1) continue;
    const d = (((tipV.x + 1) / 2) * innerWidth - cx) ** 2 + (((1 - tipV.y) / 2) * innerHeight - cy) ** 2;
    if (d < bd) { bd = d; best = b; }
  }
  if (best) return { x: best.x, z: best.z };
  const a = aimPoint();
  view.camera.getWorldDirection(aimDir);
  const h = Math.hypot(aimDir.x, aimDir.z) || 1, fx0 = aimDir.x / h, fz0 = aimDir.z / h;
  const ahead = (a.x - me.x) * fx0 + (a.z - me.z) * fz0;
  if (ahead < 0.5) return { x: me.x + fx0 * 0.5, z: me.z + fz0 * 0.5 }; // at his feet or behind: a hop in place
  return a;
}
/** A held skill let go (Whirlwind stops, Deadeye looses, (1.3) a heavy blow strikes). */
function letGo(k) {
  if (!(k === 'E' && me.whirl) && !(k === 'R' && me.draw) && !(k === 'H' && me.charge)) return;
  const a = attackPoint(); // (0.99.25) a Deadeye flies where you point when you let go (scoped or not)
  world.act(1, k, a.x, a.z, true);
  if (net && net.ready) net.send({ t: 'act', k, ax: +a.x.toFixed(2), az: +a.z.toFixed(2), up: true });
}
// while a Deadeye is drawn, it follows the aim (ten times a second to the server)
let aimSent = 0;
function followAim(dt) {
  if (!me.draw && !me.charge) return;
  const a = attackPoint();
  if (me.draw) world.aim(1, a.x, a.z);
  else world.aimCharge(me, a.x, a.z); // (1.3) a heavy blow being charged turns with you
  aimSent -= dt;
  if (net && net.ready && aimSent <= 0) { aimSent = 0.1; net.send({ t: 'aim', ax: +a.x.toFixed(2), az: +a.z.toFixed(2) }); }
}
const HOLD_HEAVY = 0.28; // (1.3) seconds the button is held before it becomes a heavy blow
let heldFor = 0;
/** (1.3.2) V: the Phasewalk (see PHASE in sim.js). */
function phasewalk() {
  if (!world.ready(me, 'V')) { if (me.phaseOn && !(me.phaseT > 0)) note(`Phasewalk is not full yet (${Math.floor(me.phase)} / ${PHASE.max}): every blow that lands and every dodge fill it, perfect ones far more.`); return; }
  world.act(1, 'V', me.x, me.z);
  if (net && net.ready) net.send({ t: 'act', k: 'V', ax: +me.x.toFixed(2), az: +me.z.toFixed(2) });
}
/** (1.3) Shift: the dodge (see DODGE in sim.js). */
function dodge() {
  if (hero.anim.carry) return; // (1.4.2) not with a full bucket or an armful of wood (he walks it over)
  if (!world.ready(me, 'D')) return;
  hero.anim.em = null;
  world.act(1, 'D', me.x, me.z);
  if (net && net.ready) net.send({ t: 'act', k: 'D', ax: +me.x.toFixed(2), az: +me.z.toFixed(2) });
}
function act(k) {
  // the Oath is a toggle: pressed again, it ends (no mana, nothing to aim)
  if (k === 'R' && me.oath) {
    if (me.cd.R > 0) return;
    world.act(1, k, me.x, me.z);
    if (net && net.ready) net.send({ t: 'act', k, ax: +me.x.toFixed(2), az: +me.z.toFixed(2) });
    return;
  }
  if (!world.ready(me, k)) return;
  hero.anim.em = null;
  const qk = KITS[me.cls] && KITS[me.cls].Q;
  const a = k === 'Q' && qk && qk.id === 'skyfall' ? leapPoint(qk.range) : attackPoint();
  // (0.99.35) a Shot aimed down from the air: the recoil
  const down = k === 'basic' && me.y > me.g + 0.3 && pitch > 0.45;
  world.act(1, k, a.x, a.z, false, down); // here at once (together, a guess the server confirms)
  if (net && net.ready) net.send({ t: 'act', k, ax: +a.x.toFixed(2), az: +a.z.toFixed(2), ...(down ? { down: true } : {}) });
}

let botMove = null; // (1.1.4) a playtest bot's stick
function wish() {
  if (cutscene.active) return { mx: 0, mz: 0, pace: 'run' };
  if (botMove) {
    const dx = botMove.x - me.x, dz = botMove.z - me.z, d = Math.hypot(dx, dz);
    if (d < botMove.near) return { mx: 0, mz: 0, pace: 'run' };
    yaw += Math.atan2(Math.sin(Math.atan2(dz, dx) - yaw), Math.cos(Math.atan2(dz, dx) - yaw)) * 0.2;
    return { mx: dx / d, mz: dz / d, pace: story.stage === 'stumble' || hero.anim.carry ? 'walk' : 'run' };
  }
  const f = (k) => (keys.has(k) ? 1 : 0);
  const fwd = f('KeyW') + f('ArrowUp') - f('KeyS') - f('ArrowDown');
  const side = f('KeyD') + f('ArrowRight') - f('KeyA') - f('ArrowLeft');
  const fx = Math.cos(yaw), fz = Math.sin(yaw), rx = -Math.sin(yaw), rz = Math.cos(yaw);
  let mx = fx * fwd + rx * side, mz = fz * fwd + rz * side;
  const len = Math.hypot(mx, mz);
  if (len > 1) { mx /= len; mz /= len; }
  const pace = keys.has('ShiftLeft') || keys.has('ShiftRight') ? 'sprint' : walking ? 'walk' : 'run';
  if (story.stage === 'stumble' || hero.anim.carry) return { mx, mz, pace: 'walk' }; // (0.99.22) just through the tear he can barely walk; (0.99.24) nor run carrying
  return { mx, mz, pace: scoped ? 'walk' : pace };
}

// ---- messages
let noteT = 0;
const escHtml = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
/** A line at the bottom of the screen. (1.4.2) html: already-escaped markup (a coloured item name), not text. */
function note(text, html = false) {
  if (html) $('note').innerHTML = text;
  else $('note').textContent = text;
  $('note').classList.remove('hidden');
  noteT = 4;
  document.body.style.setProperty('--noteH', `${$('note').offsetHeight + 8}px`); // (1.5) a companion's line stands above it
}
let hurtT = 0;
dress(hero, startCls);
drawSkills();
drawLink();

// ---- emotes and emoticons (hold T / Y for their wheels)
function startEmote(h, id) {
  const def = EMOTES.find((e) => e.id === id);
  if (def) h.anim.em = { def, t: 0, clip: null };
}
const faceTex = {};
const bubbles = [];
function faceTexture(id) {
  if (!faceTex[id]) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    drawEmoticon(c.getContext('2d'), id, 128);
    faceTex[id] = new THREE.CanvasTexture(c);
    faceTex[id].colorSpace = THREE.SRGBColorSpace;
  }
  return faceTex[id];
}
function showFace(h, id) {
  if (!EMOTICONS.includes(id)) return;
  for (const b of bubbles) if (b.h === h) b.t = 99; // one at a time over each head
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: faceTexture(id), transparent: true, depthWrite: false }));
  sp.position.set(0.35, 2.55, 0);
  sp.renderOrder = 10;
  h.group.add(sp);
  bubbles.push({ h, sp, t: 0 });
}
function updateBubbles(dt) {
  for (let i = bubbles.length - 1; i >= 0; i--) {
    const b = bubbles[i];
    b.t += dt;
    const pop = b.t < 0.18 ? b.t / 0.18 : 1;
    const k = 0.75 * (pop < 1 ? 0.4 + 0.75 * pop : 1 + Math.sin(b.t * 5) * 0.03);
    b.sp.scale.set(k, k, k);
    b.sp.position.y = 2.55 + Math.min(b.t, 0.3) * 0.4;
    b.sp.material.opacity = b.t > 2.7 ? Math.max(0, 1 - (b.t - 2.7) / 0.3) : 1;
    if (b.t >= 3 || !b.h.group.parent) { b.h.group.remove(b.sp); b.sp.material.dispose(); bubbles.splice(i, 1); }
  }
}
function doEmote(id) {
  if (me.dead || cutscene.active) return;
  const def = EMOTES.find((e) => e.id === id);
  if (!def || !emoteClip(hero.clipNames, def.clip)) return note(`${def ? def.name : 'That'} comes with the next update (its animation is still being made).`);
  startEmote(hero, id);
  if (net && net.ready) net.send({ t: 'emote', id });
}
function doFace(id) {
  if (me.dead || cutscene.active) return;
  showFace(hero, id);
  if (net && net.ready) net.send({ t: 'face', id });
}
// the wheel: items round a circle; point with the mouse (or press a number), let go of the key to choose
let wheel = null;
function openWheel(kind) {
  const items = kind === 'emote' ? EMOTES.map((e) => ({ id: e.id, label: e.name, ok: !!emoteClip(hero.clipNames, e.clip) })) : EMOTICONS.map((id) => ({ id, label: EMOTICON_NAMES[id], icon: true, ok: true }));
  const el = $('wheel');
  el.innerHTML = `<div class="hub" id="wheel-hub">${kind === 'emote' ? 'Emotes' : 'Emoticons'}</div>`;
  items.forEach((it, i) => {
    const a = (i / items.length) * Math.PI * 2 - Math.PI / 2;
    const d = document.createElement('div');
    d.className = 'slot' + (it.ok ? '' : ' off');
    d.style.left = `${50 + Math.cos(a) * 38}%`;
    d.style.top = `${50 + Math.sin(a) * 38}%`;
    if (it.icon) {
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      drawEmoticon(c.getContext('2d'), it.id, 64);
      d.appendChild(c);
    }
    d.appendChild(Object.assign(document.createElement('span'), { textContent: `${(i + 1) % 10} ${it.label}` }));
    d.addEventListener('mouseenter', () => pick(i));
    d.addEventListener('mousedown', (e) => { e.preventDefault(); pick(i); closeWheel(true); });
    el.appendChild(d);
  });
  el.classList.remove('hidden');
  wheel = { kind, items, sel: -1, vx: 0, vy: 0 };
}
function pick(i) {
  if (!wheel) return;
  wheel.sel = i;
  [...$('wheel').querySelectorAll('.slot')].forEach((d, k) => d.classList.toggle('on', k === i));
  $('wheel-hub').textContent = wheel.items[i] ? wheel.items[i].label : '';
}
function closeWheel(choose) {
  if (!wheel) return;
  const w = wheel;
  wheel = null;
  $('wheel').classList.add('hidden');
  if (!choose || w.sel < 0) return;
  const it = w.items[w.sel];
  if (w.kind === 'emote') doEmote(it.id);
  else doFace(it.id);
}
function wheelMove(dx, dy) {
  if (!wheel) return;
  wheel.vx = Math.max(-120, Math.min(120, wheel.vx + dx));
  wheel.vy = Math.max(-120, Math.min(120, wheel.vy + dy));
  if (Math.hypot(wheel.vx, wheel.vy) < 25) return;
  const a = Math.atan2(wheel.vy, wheel.vx) + Math.PI / 2;
  const n = wheel.items.length;
  pick(((Math.round((a / (Math.PI * 2)) * n) % n) + n) % n);
}

// ---- the story (Act I): the opening, then the Iron Hounds walking you to Sunmere
// (0.99.20) the Guild's reading crystal, in its yard north of the plaza
const DOOR = { x: GUILD_DOOR[0], z: GUILD_DOOR[1] }; // (1.5.1) the Guild hall's door (the Glass is inside)
const debugActors = []; let debugCam = null; // (tests)
const crystal = buildTellingGlass(CRYSTAL); // (0.99.22) the Telling Glass (where the crystal stood)
view.scene.add(crystal.group);
// (1.5.1) the Glass stands inside the Guild hall now: its scenes are played in the hall (built round it for them), and
// outside there is the yard, the hall's door, Odile by it and the board on its wall
let interior = null;
function setIndoors(on) {
  if (on && !interior) { interior = buildGuildInterior(CRYSTAL); view.scene.add(interior); }
  if (interior) interior.visible = on;
  view.indoors = on;
  if (view.guildHall) view.guildHall.visible = !on;
  crystal.group.visible = on;
  // the townsfolk keep out of the hall (the far ones are not drawn at all while inside)
  const c = { x: CRYSTAL.x - Math.cos(CRYSTAL.a) * 5.4, z: CRYSTAL.z - Math.sin(CRYSTAL.a) * 5.4 };
  if (on) crowd.keepOut = { x: c.x, z: c.z, r: 11 };
  for (const m of [crowd.bodies, crowd.heads]) if (m) m.visible = !on;
  crowd.statues.visible = !on;
}
crystal.group.visible = false;
const cutscene = new Cutscene({
  view, fx, $, me, hero, land: world.land, crystal, rift: null, indoors: (on) => setIndoors(on), props: () => (view.indoors ? [{ x: CRYSTAL.x, z: CRYSTAL.z }] : []),
  gift: (who, weapon) => giveGift(who, weapon), // (1.5.1) a weapon given in a tale (Sorrel's staff)
  cairnLit: (on) => cairnLit(on), // (1.5.1) the carved cairn's mark, burning or spent
  // (1.5.1) the beasts and posts nearby, for 'is anyone in the way of the shot'
  beasts: () => (net ? [...seen.values()].filter((b) => !b.player) : world.beasts).filter((b) => !b.dead && !b.hidden && Math.hypot(b.x - me.x, b.z - me.z) < 40), fog: (l, d) => setFog(l, d), flash: (t, h) => memoryFlash(t, h),
  beastMesh: (type) => { const m = new THREE.Mesh(beastGeometry(type), view.mats.beast); m.castShadow = true; return m; },
  snapHero: () => { prev.x = me.x; prev.z = me.z; },
  hurt: () => { hurtT = 0.5; },
  heal: () => { me.hp = me.maxHp; },
  onEnd(fn) { cutscene.endFn = fn; },
});
let story = params.get('story') === 'new' ? { stage: 'new' } : loadStory();
if (story.xp === undefined) { story.xp = saved.xp || 0; story.xpq = saved.xpq || {}; } // (0.99.36) filled in from the story so far
setTimeout(() => applyWeb(), 0); // (0.99.37) your talents
let questRun = null;
const company = {};
// ---- (1.0) quest kinds, the journal (J), the Guild's board and its bounties
const KIND = {
  main: { name: 'Main Story', icon: '✦', note: 'Follow these to see what happens next.' },
  feature: { name: 'New Content', icon: '✚', note: 'Something new to learn or use. Worth doing once.' },
  side: { name: 'Side Quest', icon: '!', note: 'Experience and rewards. Safe to skip.' },
  repeat: { name: 'Repeatable', icon: '↻', note: 'Can be done again and again, for experience.' },
};
const many = (t) => ({ wolf: 'Mossback Wolves', hog: 'Thornhogs', golem: 'Cairn Golems' })[t] || `${BEASTS[t].name}s`;
const kindTag = (k) => `<i class="qk ${k}">${KIND[k].icon}</i>`;
function showQuest() {
  showMain();
  showSide();
  if (!$('journal').classList.contains('hidden')) drawJournal();
}
/** The side tracker: a bounty in hand (and how far along). */
function showSide() {
  if (ashRift) {
    $('side-quest').classList.toggle('hidden', cutscene.active);
    $('side-quest').innerHTML = `<b>${kindTag('repeat')} The Ash Rift · tier ${ashRift.tier}</b>${ashRift.wave ? `Wave ${ashRift.wave} of ${RIFT.waves}: ${ashRift.left} left` : 'It opens...'} · ${Math.floor(ashRift.time / 60)}:${String(Math.floor(ashRift.time % 60)).padStart(2, '0')}<br><small>Stay within ${RIFT.reach} m of the circle</small>`;
    return;
  }
  const b = story.bounty;
  const parts = [];
  // (1.5.1) the tale in hand (a side quest), then the bounty
  const tid = taleTracked();
  if (tid) parts.push(`<b>${kindTag('side')} ${TALES[tid].name}</b>${taleGoal(tid)}`);
  { const U = unw(); if (U) { const m = MARKS.find((q) => q.id === U.id); parts.push(`<b>${kindTag('repeat')} Unwritten: ${m.name}</b>${U.at === 0 ? `Settle the restless ${many(m.type)} round it (${m.where}): ${U.n || 0}/${m.n}` : `Break the mark (${m.where})`}`); } }
  if (b) parts.push(`<b>${kindTag('repeat')} ${b.name}</b>${b.got >= b.n ? 'Done: back to the Guild\'s board for your reward' : `${many(b.type)} ${b.where}: ${b.got}/${b.n}`}`);
  $('side-quest').classList.toggle('hidden', !parts.length || cutscene.active);
  if (!parts.length) return;
  $('side-quest').innerHTML = parts.join('<hr class="sq">');
}
function showMain() {
  const q = QUESTS[story.stage] || null;
  $('quest').classList.toggle('hidden', !q);
  if (!q) return;
  $('quest-name').innerHTML = `${kindTag('main')}${q.name}`;
  if (story.stage === 'hunt' && hunt) {
    $('quest-goal').innerHTML = hunt.done ? 'Sorrel says something is wrong at the glade' : `Hunt the ashen wolves near the glade (${hunt.wolves.length - hunt.left}/${hunt.wolves.length})`;
    return;
  }
  if (story.stage === 'wards' && wards) {
    $('quest-goal').innerHTML = wards.map((W, k) => { const left = W.foes.filter((b) => !b.dead && b.story === 'unbound').length; return `<span class="step ${W.broken ? 'done' : 'now'}">${W.broken ? '✓' : '·'} The ${['west', 'east', 'north'][k]} ward${W.broken ? '' : left ? ` (${left} guarding it)` : ' (unguarded: F to break it)'}</span>`; }).join('');
    return;
  }
  if (story.stage === 'contracts' && job) {
    // (0.99.29) the three contracts, ticked off as they are done
    const done = new Set(story.done || []);
    $('quest-goal').innerHTML = CONTRACTS.map((c) => { const j = job.list.find((q) => q.c.id === c.id); const ok = done.has(c.id); return `<span class="step ${ok ? 'done' : 'now'}">${ok ? '✓' : '·'} ${c.title}, ${c.where}${!ok && j && j.foes.length > 1 ? ` (${j.foes.length - j.left}/${j.foes.length})` : ''}</span>`; }).join('');
    return;
  }
  if (story.stage === 'days' && day) {
    // (0.99.24) the day's chores, ticked off as you go
    const D = DAYS[day.n];
    $('quest-goal').innerHTML = `<span class="step now">${D.title}</span>` + D.tasks.map((t, i) => `<span class="step ${i < day.at ? 'done' : i === day.at ? 'now' : ''}">${i < day.at ? '✓' : '·'} ${t.text}${i === day.at && (t.need > 1 || t.kind === 'gather') ? ` (${day.n2 || 0}/${t.need || 3})` : ''}</span>`).join('');
    return;
  }
  if (trial) {
    // (0.99.21) a trial's steps, ticked off as you go
    const T = TRIALS[trial.cls];
    $('quest-goal').innerHTML = `<span class="step now">${T.title}</span>` + T.steps.map((st, i) => `<span class="step ${i < trial.at ? 'done' : i === trial.at ? 'now' : ''}">${i < trial.at ? '✓' : '·'} ${st.text}${i === trial.at && st.need > 1 ? ` (${trial.n}/${st.need})` : ''}</span>`).join('');
  } else $('quest-goal').textContent = story.trial === 'choose' ? 'Choose your path' : q.goal;
}
let toastT = 0;
function toast(title, sub) {
  if (/^Quest complete|^Bounty done|^A ward broken/.test(title)) sound.play(/^A ward/.test(title) ? 'ward' : 'quest');
  $('toast').innerHTML = `${title}${sub ? `<small>${sub}</small>` : ''}`;
  $('toast').classList.remove('hidden');
  toastT = 4;
}
const barks = [];
let barkT = 0;
function bark(lines) {
  barks.push(...lines);
  if (barkT <= 0) nextBark();
}
function nextBark() {
  const l = barks.shift();
  if (!l) { $('bark').classList.add('hidden'); barkT = 0; return; }
  const [who, text] = l;
  const name = who ? who[0].toUpperCase() + who.slice(1) : '';
  $('bark').innerHTML = name ? `<b>${name}</b>` : '';
  $('bark').appendChild(document.createTextNode(text));
  $('bark').classList.toggle('thought', !who);
  $('bark').classList.remove('hidden');
  barkT = 2.4 + text.length / 22;
}
function companyAt(spots) {
  for (const who of ['rowan', 'ilse', 'juni', 'sorrel']) {
    if (!company[who]) company[who] = new Actor(view.scene, who, { beastMesh: () => new THREE.Group() });
    const [x, z] = spots[who];
    company[who].place(x, z);
  }
}
function startWalk() {
  setStage('waking');
  questRun = walkToTown(company, bark, () => {
    toast('Quest complete: Waking Up', 'New quest: Someone Must Be Looking');
    playAsking();
  }, { x: me.x, z: me.z }, world.land);
}
/** (0.99.27) A few days of asking after his family, before the Hounds take him in; then the chores. */
async function playAsking() {
  setStage('asking');
  companyHome();
  crowd.keepOut = { x: HOME.door.x, z: HOME.door.z, r: 9 }; // (the townsfolk give the Hounds' step a wide berth)
  await runScene(askingScene);
  crowd.keepOut = null;
  story.day = 0;
  setStage('days');
  toast('Days with the Hounds', 'Nobody came. You\'re one of them now');
  startDay(0);
}
/** A scene: the HUD away, the Company handed in (and back after), the skip button. */
const SCENE_SONG = new Map([[vesperScene, 'l_vesper'], [deathScene, 'l_glade'], [afterScene, 'l_glade'], [yearScene, 'l_hounds'], [springScene, 'l_hounds'], [nightScene, 'l_hounds'], [lessonScene, 'l_hounds'], [letterScene, 'l_hounds'], [askingScene, 'l_sunmere'], [reportScene, 'l_sunmere'], [thessalyScene, 'l_tower'], [towerScene, 'l_tower'], [circleScene, 'l_act1']]); // (1.2)
let sceneSong = null;
async function runScene(script, ...args) {
  if (cutscene.active) return;
  sceneSong = SCENE_SONG.get(script) || null;
  // (1.1.4) a scene never starts with the hero down: up where he fell, whole (else he got up at Sunmere's gate in the
  // middle of it, and the end of Act I played in the town square: the story bot found it)
  if (me.dead) { me.dead = false; me.downT = 0; me.hp = me.maxHp; me.mp = me.maxMp; me.y = me.vy = 0; }
  me.spared = true; // and nothing hurts him while it plays (a beast left awake nearby took him down mid-scene)
  // (1.5.15) a scene moves the hero where it needs him; the server world pulled him back to where it had him (the boy
  // missing from his own scenes, online). So a scene is played alone too; you go back on as soon as it ends, where
  // it left you
  if (net && net.ready) goSolo('Scenes are played alone');
  // and whatever the walk's lines were saying stops (Rowan's 'Keep up' showed under the scene's own lines)
  barks.length = 0; barkT = 0; $('bark').classList.add('hidden');
  questRun = null;
  if (locked()) document.exitPointerLock();
  document.body.classList.add('scene');
  $('cs-skip').classList.remove('hidden');
  closeWheel(false);
  hero.anim.em = null;
  cutscene.adopt(company);
  cutscene.adopt(taleCast); // (1.5.1) whoever a tale has standing about
  try {
    await cutscene.run((a) => script(a, ...args));
  } finally {
    if (cutscene.endFn) { cutscene.endFn(); cutscene.endFn = null; }
    me.spared = false;
    sceneSong = null;
    hero.anim.lie = false;
    document.body.classList.remove('scene');
    $('cs-skip').classList.add('hidden');
  }
  for (const who of ['rowan', 'ilse', 'juni', 'sorrel', 'odile', 'vesper']) { const k = cutscene.keep(who); if (k) company[who] = k; }
  for (const who of Object.keys(taleCast)) { const k = cutscene.keep(who); if (k) taleCast[who] = k; else delete taleCast[who]; }
  cutscene.clear();
  setTimeout(taleRefresh, 0); // (1.5.1) a tale's people back where the tale has them (a scene may have moved them)
  $('fade').style.transition = 'opacity 0.8s';
  $('fade').style.opacity = '0';
}

// ---- (0.99.22) the white fog at the edge of sight (the crossing's price: it thins as the days go by), and memories
const fog = { now: 0, want: 0, speed: 1 };
function setFog(level, dur = 1) {
  fog.want = Math.max(0, Math.min(1, level));
  fog.speed = dur > 0 ? Math.abs(fog.want - fog.now) / dur : 1e9;
}
function drawFog(dt, t) {
  const d = fog.want - fog.now;
  fog.now += Math.sign(d) * Math.min(Math.abs(d), fog.speed * dt);
  const l = Math.max(0, fog.now + (fog.now > 0.05 ? Math.sin(t * 0.9) * 0.04 : 0)); // it breathes
  $('fog').style.opacity = l > 0.005 ? '1' : '0';
  if (l > 0.005) $('fog').style.background = `radial-gradient(ellipse at center, rgba(236,239,245,0) ${Math.round(72 - 58 * l)}%, rgba(236,239,245,${(0.5 + 0.45 * l).toFixed(2)}) 100%)`;
}
/** How thick the fog is out of the scenes, by how far the story has come. */
const FOG_AT = { new: 0.7, stumble: 0.7, rescued: 0.5, waking: 0.38, days: 0.34, crystal: 0.1, path: 0.06, ambush: 0.04, hunt: 0.04, mourning: 0 };
let flashT = null;
function memoryFlash(text, hold = 2.8) {
  $('flash-text').textContent = text;
  $('flash').style.opacity = '1';
  clearTimeout(flashT);
  flashT = setTimeout(() => { $('flash').style.opacity = '0'; }, hold * 1000);
}

// ---- (0.99.22) the tear in the glade: open when he comes through, then a sliver that never quite closes
const rift = buildCrack(TEAR);
view.scene.add(rift.group);
let riftT = 0, riftClosing = 1;
let riftStir = false;
cutscene.ctx.rift = { open: () => { riftClosing = 0; }, close: () => { riftClosing = Math.max(riftClosing, 0.01); }, stir: (on) => { riftStir = !!on; } };
function drawRift(dt) {
  riftT += dt;
  if (riftClosing > 0 && riftClosing < 0.93) riftClosing = Math.min(0.93, riftClosing + dt * 1.5);
  // (0.99.26) stirring: the sliver opens part way, and breathes
  const k = riftStir && riftClosing >= 0.93 ? 0.62 + Math.sin(riftT * 2.2) * 0.06 : Math.min(riftClosing, 0.93);
  rift.group.scale.set(1.25 * (1 - k), 1.25 * (1 - k * 0.35), 1.25 * (1 - k));
  if (Math.hypot(TEAR.x - me.x, TEAR.z - me.z) < 120) rift.anim(dt, riftT);
}

// ---- the opening, in three scenes with walking between
async function playOpening() {
  if (cutscene.active) return;
  for (const who of Object.keys(company)) { company[who].remove(); delete company[who]; }
  questRun = null;
  crystal.mark(false);
  goSolo('The opening is played alone');
  hero.anim.lie = true; hero.anim.lieRig = null;
  setVigour(VIGOUR[0]);
  if (hero.cls !== 'novice') { story.path = null; wear('novice', true); }
  setStage('new');
  await runScene(openingPull);
  hero.anim.move = cutscene.skipping ? 'land' : null;
  yaw = Math.atan2(GLADE_EDGE.z - me.z, GLADE_EDGE.x - me.x); pitch = 0.22;
  setStage('stumble');
  startStumble();
}
/** (0.99.36) Experience: the bar fills; a new level is a little more health and might, and a talent point. */
/** (1.2) What each thing that happens sounds like. */
function soundEvent(ev) {
  const beast = (id) => (net ? seen.get(id) : world.beasts[id - 1]) || {};
  const mine = isMe(ev.pid);
  switch (ev.type) {
    case 'cast': {
      const k = ev.skill;
      if (k === 'basic') sound.play(ev.n === 3 ? 'finisher' : 'swing', ev.x, ev.z, { n: ev.n || 0 }); // (1.3) each blow of a string a little higher; the fourth heavier
      else if (k === 'charge') sound.play('charge', ev.x, ev.z, { t: ev.full });
      else if (k === 'heavy') sound.play(ev.perfect ? 'heavyPerfect' : 'heavy', ev.x, ev.z, { k: ev.k });
      else if (k === 'counter') sound.play('counter', ev.x, ev.z);
      else if (k === 'plunge') sound.play('leap', ev.x, ev.z);
      else if (k === 'dodge') sound.play(ev.perfect ? 'perfect' : 'dodge', ev.x, ev.z);
      else if (k === 'rend' || k === 'shatter') { sound.play('heavyPerfect', ev.x, ev.z, { k: 1 }); sound.play('counter', ev.x, ev.z); } // (1.4.2)
      else if (k === 'tears') sound.play(ev.n === 1 ? 'counter' : 'swing', ev.x, ev.z, { n: ev.n % 4 });
      else if (k === 'phase' || k === 'phaseEnd' || k === 'phaseFull') { if (isMe(ev.pid)) sound.play(k === 'phase' ? 'phaseIn' : k === 'phaseEnd' ? 'phaseOut' : 'phaseFull', ev.x, ev.z); }
      else if (k === 'jump') sound.play('jump', ev.x, ev.z);
      else if (k === 'jump2') sound.play('jump2', ev.x, ev.z);
      else if (k === 'kick' || k === 'recoil') sound.play('kick', ev.x, ev.z);
      else if (k === 'slide') sound.play('slide', ev.x, ev.z);
      else if (k === 'leap') sound.play('leap', ev.x, ev.z);
      else if (k === 'whirl') sound.play('whirl', ev.x, ev.z);
      else if (k === 'oath') sound.play('oath', ev.x, ev.z);
      else if (k === 'roll') sound.play('dodge', ev.x, ev.z);
      else if (k === 'deadeye') sound.play('draw', ev.x, ev.z);
      else if (k === 'loose') sound.play('loose', ev.x, ev.z);
      else if (k === 'ricochet') { sound.play('shot', ev.x, ev.z); setTimeout(() => sound.play('shot', ev.x, ev.z), 110); }
      break;
    }
    case 'shot': sound.play('shot', ev.x, ev.z); break;
    case 'hit': { const b = beast(ev.id); sound.play(b.type === 'golem' || b.type === 'dummy' ? 'stone' : 'hit', ev.x, ev.z, { crit: ev.crit && mine }); break; }
    case 'slam': sound.play('slam', ev.x, ev.z); break;
    case 'wind': { const b = beast(ev.id); sound.play(b.type === 'golem' ? 'grind' : b.type === 'hog' ? 'snort' : 'growl', ev.x, ev.z); break; }
    case 'swipe': if (mine) sound.play(ev.dmg ? 'hurt' : 'dodge'); else sound.play('bite', ev.x, ev.z); break;
    case 'die': sound.play('fall', ev.x, ev.z); break;
    case 'blood': if (mine) sound.play('blood'); break;
    case 'down': if (mine) sound.play('down'); break;
    case 'loot': if (mine && ev.item) sound.play('loot', null, null, { r: ev.item.r }); break;
    case 'tele': sound.play('tele', ev.x, ev.z, { warn: ev.warn, range: 50 }); break;
    case 'crash': sound.play('crash', ev.x, ev.z, { range: 60 }); break;
    case 'wallSlam': sound.play('crash', ev.x, ev.z, { range: 30 }); break; // (1.5.1; its own name since 1.12.1, so this is heard)
    case 'lane': sound.play('tele', ev.x, ev.z, { warn: ev.warn, range: 40 }); break; // (1.5.2) a charge coming
    case 'howl': sound.play('bite', ev.x, ev.z); break; // (1.5.2) the pack answering
    case 'boss': if (!cutscene.active && story.path) sound.play('boss'); break; // (1.3.2) as its message
    case 'rift': if (mine) sound.play(ev.wave ? 'wave' : 'rift'); break;
    case 'riftEnd': if (mine) sound.play(ev.ok ? 'riftWon' : 'riftLost'); break;
  }
}

function gainXp(n, why = '') {
  if (!(n > 0)) return;
  const was = levelOf(story.xp || 0).level;
  story.xp = (story.xp || 0) + Math.round(n);
  saveStory(story);
  const now = levelOf(story.xp).level;
  if (why) note(`+${Math.round(n)} xp · ${why}`);
  clearTimeout(gainXp.sync); gainXp.sync = setTimeout(sendProgress, 4000); // (0.99.38) to your account, now and then
  if (now > was) {
    world.setLevel(1, now);
    if (net && net.ready) net.send({ t: 'lvl', L: now });
    fx.ring(me.x, me.z, 2.4, 0xffd24a, 0.7);
    fx.ring(me.x, me.z, 1.2, 0xfff0b0, 0.5);
    sound.play('levelup');
    $('lvlup').innerHTML = `Level ${now}<small>A little stronger, and a technique point: press G</small>`;
    if (spendTowardGoal() === 0 && farmOpen()) coach.offer('web'); // (1.5); (1.5.1) or the point goes toward your goal
    if (webUI.open) webUI.draw();
    $('lvlup').style.opacity = '1';
    clearTimeout(gainXp.t);
    gainXp.t = setTimeout(() => { $('lvlup').style.opacity = '0'; }, 2600);
  }
}
// ---- (1.5) the coach: each core move taught once, in the moment it first matters (coach.js)
const coach = new Coach({ get learned() { return story.learned; }, set learned(v) { story.learned = v; } }, (html) => {
  const el = $('coach');
  if (html) { el.innerHTML = html; el.classList.remove('hidden'); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
  else el.classList.add('hidden');
}, () => saveStory(story));
const PATH_SKILLS = new Set(['leap', 'whirl', 'oath', 'ricochet', 'roll', 'deadeye']);
let coachHeavyAt = 0; // (the heavy blow waits until the string has settled in)
/** What you did and what came at you: the moment for a lesson, or the lesson done. */
function coachEvent(ev) {
  if (ev.type === 'hit' && isMe(ev.pid) && !ev.stored) {
    const b = world.beasts[ev.id - 1];
    if (!b || b.type === 'dummy') return;
    coach.offer('combo');
    if (coach.learned('combo') && coach.time > coachHeavyAt) coach.offer('heavy');
    if (farmOpen() && !trial) coach.offer('skills');
    return;
  }
  if (ev.type !== 'cast' || !isMe(ev.pid)) return;
  const k = ev.skill;
  if (k === 'basic' && ev.n === 3) { if (coach.done('combo')) coachHeavyAt = coach.time + 25; }
  else if (k === 'dodge') { coach.done('dodge'); if (ev.perfect) { coach.done('perfect'); coach.offer('counter', true); } } // (the counter's moment will not wait)
  else if (k === 'counter') coach.done('counter');
  else if (k === 'heavy') coach.done('heavy');
  else if (PATH_SKILLS.has(k)) coach.done('skills');
  else if (k === 'phase') coach.done('phase');
  else if (k === 'phaseFull' && story.phase) coach.offer('phase');
}
/** (1.5) How to play (H): every control, the lessons (ticked once learned) and the tricks. */
function toggleHowto(open = $('howto').classList.contains('hidden')) {
  sound.play('ui');
  $('howto').classList.toggle('hidden', !open);
  if (!open) { relock(); return; }
  document.exitPointerLock();
  showTricks();
  $('howto-lessons').innerHTML = LESSONS.map((L) => `<div class="les ${coach.learned(L.id) ? 'done' : ''}"><span class="tick">${coach.learned(L.id) ? '✓' : '·'}</span><span class="txt"><kbd>${L.key}</kbd> ${L.text}</span></div>`).join('');
  $('howto-count').textContent = `${coach.count} of ${LESSONS.length} lessons learned`;
}
$('howto-close').addEventListener('click', () => toggleHowto(false));
/** A blow coming at you (its tell is up): dodge it, or, once you can, dodge it perfectly. */
function lessonSeen(what) {
  if (what !== 'wind') return;
  if (!coach.learned('dodge')) coach.offer('dodge');
  else coach.offer('perfect');
}

/** (1.5.1) Which panel a key opens: by the left hand (Tab, G, Z), or the old keys (I, P, J). */
const PANEL_KEYS = { Tab: 'gear', KeyI: 'gear', KeyG: 'web', KeyP: 'web', KeyZ: 'journal', KeyJ: 'journal', KeyM: 'map' };
function panelKey(e) { return (!e.ctrlKey && !e.metaKey && !e.altKey && !(document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName)) && PANEL_KEYS[e.code]) || null; }
// ---- (0.99.37) the talent web: what you have taken, per path; G (or P) opens it
function webOf(cls = me.cls) { return ((story.web || {})[cls] || []).slice(); }
function applyWeb() {
  const ok = world.setWeb(1, webOf());
  if (!ok && webOf().length) { story.web[me.cls] = []; saveStory(story); world.setWeb(1, []); } // (a set the web no longer allows: given back)
  if (net && net.ready) net.send({ t: 'web', ids: webOf() });
}
const hasPath = () => me.cls === 'warrior' || me.cls === 'archer';
const webUI = new WebUI($('web'), {
  cls: () => (hasPath() ? me.cls : 'warrior'),
  look: () => !hasPath(), // (1.5.14) only to look at: no path yet
  have: () => webOf(),
  points: () => pointsAt(me.level || 1),
  set(ids) { story.web = story.web || {}; story.web[me.cls] = ids; saveStory(story); applyWeb(); featureCheck(); clearTimeout(gainXp.sync); gainXp.sync = setTimeout(sendProgress, 2000); },
  // (1.5.1) a node to head for: the points to come follow the way to it
  goal: () => (story.webGoal && story.webGoal[me.cls]) ?? null,
  setGoal(id) { story.webGoal = story.webGoal || {}; if (id == null) delete story.webGoal[me.cls]; else story.webGoal[me.cls] = id; saveStory(story); },
});
/** (1.5.1) New points go along the way to your goal in the web, by themselves (it is cleared once reached). */
function spendTowardGoal() {
  const g = webUI.h.goal();
  if (g == null) return 0;
  const have = webOf(), left = pointsAt(me.level || 1) - have.length;
  const way = pathTo(have, me.cls, g);
  if (!way) { webUI.h.setGoal(null); return 0; }
  if (!way.length) { webUI.h.setGoal(null); return 0; }
  if (left <= 0) return 0;
  const take = way.slice(0, left);
  webUI.h.set([...have, ...take]);
  const done = take.length === way.length;
  if (done) webUI.h.setGoal(null);
  const N = WEB.nodes[g];
  toast(done ? 'Technique goal reached' : 'Toward your goal', `${N.name || 'A technique'}${done ? '' : `: ${way.length - take.length} more to go`}`);
  if (webUI.open) webUI.draw();
  return take.length;
}
function toggleWeb() {
  sound.play('ui');
  if (webUI.open) { webUI.hide(); relock(); return; }
  if (cutscene.active) return;
  // (1.5.14) before a path: the whole web to look at (nothing to take yet), your points waiting
  document.exitPointerLock();
  $('web-reset').style.display = hasPath() ? '' : 'none';
  webUI.show();
  coach.done('web'); // (1.5)
}
$('web-close').addEventListener('click', () => toggleWeb());
$('web-reset').addEventListener('click', () => { if (webOf().length && confirmReset()) { story.web[me.cls] = []; saveStory(story); applyWeb(); webUI.draw(); } });
function confirmReset() { const b = $('web-reset'); if (b.dataset.sure) { delete b.dataset.sure; b.textContent = 'Give all back'; return true; } b.dataset.sure = '1'; b.textContent = 'Sure? Click again'; setTimeout(() => { delete b.dataset.sure; b.textContent = 'Give all back'; }, 2500); return false; }

/** (0.99.38) Your progress (experience, talent webs, tricks) to the server, to keep with your account. */
function sendProgress() {
  if (net && net.ready) net.send({ t: 'progress', xp: story.xp || 0, web: story.web || {}, tricks: story.tricks || {}, gear: story.gear, memory: me.memory || 0 }); // (1.5) the Memories too, for the echo
}
/** (0.99.38) The account's progress, when it is further on than this browser's: taken. */
function takeProgress(msg) {
  if (!(msg.xp > (story.xp || 0))) return;
  story.xp = msg.xp;
  if (msg.web && typeof msg.web === 'object') story.web = msg.web;
  story.tricks = { ...(story.tricks || {}), ...(msg.tricks || {}) };
  if (msg.gear && typeof msg.gear === 'object') story.gear = { worn: msg.gear.worn || {}, bag: msg.gear.bag || [], shards: msg.gear.shards || 0, rift: msg.gear.rift || 0 }; // (1.1) and your gear
  saveStory(story);
  applyGear();
  const L = levelOf(story.xp).level;
  world.setLevel(1, L);
  net.send({ t: 'lvl', L });
  applyWeb();
  toast('Progress from your account', `Level ${L}, and your techniques`);
}

/** The tricks, the web: done once you have learned every trick, or spent a point. */
const featureDone = { tricks: () => Object.keys(story.tricks || {}).length >= TRICKS.length, web: () => Object.values(story.web || {}).some((l) => l.length) };
/** (1.0) New Content done: a reward, once (Moving Well when every trick is learned; the web at its first point). */
const FEATURE_XP = { tricks: 200, web: 120 };
function featureCheck() {
  story.featXp = story.featXp || {};
  for (const id of Object.keys(FEATURE_XP)) {
    if (story.featXp[id] || !SIDE_QUESTS[id].opens(story) || !featureDone[id]()) continue;
    story.featXp[id] = true;
    saveStory(story);
    gainXp(FEATURE_XP[id], SIDE_QUESTS[id].name);
    toast(`Quest complete: ${SIDE_QUESTS[id].name}`, `New Content · +${FEATURE_XP[id]} xp`);
  }
  showQuest();
}
function drawJournal() {
  const q = QUESTS[story.stage];
  const hand = [];
  if (q) hand.push(`<div class="jq main"><span class="qkind qk main">${KIND.main.icon} Main Story</span><b>${q.name}</b><span>${$('quest-goal').textContent || q.goal}</span></div>`);
  if (story.bounty) { const b = story.bounty; hand.push(`<div class="jq repeat"><span class="qkind qk repeat">${KIND.repeat.icon} Repeatable</span><b>${b.name}</b><span>${b.got >= b.n ? 'Done: back to the Guild\'s board for your reward' : `${many(b.type)} ${b.where}: ${b.got}/${b.n}`}</span></div>`); }
  for (const [id, sq] of Object.entries(SIDE_QUESTS)) if (sq.cat === 'feature' && sq.opens(story) && !featureDone[id]()) hand.push(`<div class="jq feature"><span class="qkind qk feature">${KIND.feature.icon} New Content</span><b>${sq.name}</b><span>${sq.goal}</span><small>${sq.where}</small></div>`);
  for (const id of TALE_IDS) if (taleAt(id) !== null) hand.push(`<div class="jq side"><span class="qkind qk side">${KIND.side.icon} Side Quest</span><b>${TALES[id].name}</b><span>${taleGoal(id)}</span></div>`);
  $('j-hand').innerHTML = hand.join('') || '<div class="jq">Nothing in hand.</div>';
  const av = [];
  // the main story: where it goes on
  av.push(`<div class="jgroup qk main">${KIND.main.icon} Main Story<small>${KIND.main.note}</small></div>`);
  av.push(q ? `<div class="jq main"><b>${q.name}</b><span>${q.goal}</span></div>` : '<div class="jq">The story begins in the glade.</div>');
  const feats = Object.entries(SIDE_QUESTS).filter(([id, sq]) => sq.cat === 'feature');
  av.push(`<div class="jgroup qk feature">${KIND.feature.icon} New Content<small>${KIND.feature.note}</small></div>`);
  for (const [id, sq] of feats) av.push(sq.opens(story) ? `<div class="jq feature ${featureDone[id]() ? 'done' : ''}"><b>${sq.name}${featureDone[id]() ? ' ✓' : ''}</b><span>${sq.goal}</span><small>${sq.where} · reward: ${FEATURE_XP[id]} experience</small></div>` : `<div class="jq feature done"><b>${sq.name}</b><span>Opens once you have chosen a path (Quest 3)</span></div>`);
  // (1.5.1) the tales: side quests, by who asks
  av.push(`<div class="jgroup qk side">${KIND.side.icon} Side Quests<small>${KIND.side.note} ${TALE_IDS.filter(taleDone).length} of ${TALE_IDS.length} done.</small></div>`);
  // (1.5.4) on offer first, then in hand, then later in the story, and the done ones last
  const rank = (id) => (taleDone(id) ? 3 : !TALES[id].opens(story) ? 2 : taleAt(id) !== null ? 1 : 0);
  for (const id of [...TALE_IDS].sort((p, q) => rank(p) - rank(q))) {
    const T = TALES[id], done = story.talesDone && story.talesDone[id], open = T.opens(story);
    av.push(`<div class="jq side ${done || !open ? 'done' : ''}"><b>${T.name}${done ? ' ✓' : ''}</b><span>${done ? 'Done.' : !open ? 'Not yet: later in the story.' : taleAt(id) !== null ? taleGoal(id) : `${CAST[T.giver].name} has something to ask you.`}</span><small>${T.where} · reward: ${T.xp} experience and a keepsake</small></div>`);
  }
  av.push(`<div class="jgroup qk repeat">${KIND.repeat.icon} Repeatable<small>${KIND.repeat.note}</small></div>`);
  const bq = SIDE_QUESTS.bounty;
  av.push(bq.opens(story) ? `<div class="jq repeat"><b>${bq.name}</b><span>${bq.goal}</span><small>${bq.where} · ${story.bountiesDone || 0} done so far</small></div>` : `<div class="jq repeat done"><b>${bq.name}</b><span>Opens once you have chosen a path (Quest 3)</span></div>`);
  // (1.5.2) the unwritten contracts
  av.push(`<div class="jq repeat ${taleDone('cairn') ? '' : 'done'}"><b>Unwritten contracts</b><span>${taleDone('cairn') ? `One a day from Thessaly, by the tavern: a mark of the Unbound cut into something out in the land. Settle the beasts round it, break it, and the Ninth Hand pays in kind (something Keen or better).${unw() ? ` Today's: ${MARKS.find((q) => q.id === unw().id).name}.` : ''}` : 'Open after Thessaly\'s first unwritten contract (a side quest, after Act I).'}</span><small>${story.unwDone || 0} done so far</small></div>`);
  // (1.1) farming: none of it needs the story past choosing a path
  const farm = farmOpen();
  av.push(`<div class="jgroup qk repeat">${KIND.repeat.icon} Hunting for gear<small>Repeatable. For gear and experience; none of it needs the story. <kbd>Tab</kbd> opens your gear.</small></div>`);
  av.push(`<div class="jq repeat ${farm ? '' : 'done'}"><b>The Ash Rift</b><span>Five waves of the Unbound at the circle under the old watchtower (north), then a chest for all who stood in it. Higher tiers, better chests.</span><small>${farm ? `The watchtower's circle · best cleared: tier ${gear().rift || 0} · next: tier ${(gear().rift || 0) + 1}` : 'Opens once you have chosen a path (Quest 3)'}</small></div>`);
  av.push(`<div class="jq repeat"><b>World bosses</b><span>${Object.values(BOSSES).map((B) => B.name).join(', ')}: one in each wild corner of the land, back every twelve minutes or so. Mind the red circles: get out of them, roll, or jump.</span><small>Ashmaw in the far Wakewood (south-west) · Old Gorge in the far meadows (south-east) · the Cairn King on the far stony ground (north-east)</small></div>`);
  av.push(`<div class="jq repeat"><b>Elites and rare beasts</b><span>Ash-touched beasts (ember-glowing, bigger) always drop gear. Rarer still, named beasts (violet) drop the best of it, and now and then a unique.</span><small>Anywhere wild: the further from Sunmere, the more beasts there are</small></div>`);
  // (1.5.2) things read round the land ((1.5.4) at the end, the ones still to find as one line, not nineteen)
  {
    const got = story.lore || {}, n = Object.keys(got).length;
    av.push(`<div class="jgroup qk feature">✎ Things you have read<small>${n} of ${LORE.length}. Signs, plaques and scratches round the land (press F by one to read it).</small></div>`);
    for (const L of LORE) if (got[L.id]) av.push(`<div class="jq feature"><b>${L.title}</b><span>${loreText(L)}</span></div>`);
    if (n < LORE.length) av.push(`<div class="jq feature done"><b>${LORE.length - n} still to find</b><span>${n ? 'Out in the land: by roads, in the woods and on the far stones. The map (M) marks the ones you have read.' : 'Start in Sunmere: the well, the plaza and the Guild each have something to read.'}</span></div>`);
  }
  // (1.5) the Dimension Link: who he was, and how much of it is back
  const peak = linkPower(net && net.ready ? me.link : linkNow()), mem = me.memory || 0;
  av.push(`<div class="jgroup qk feature">◈ The Dimension Link: Memories<small>Who you were in the other world (your Eternal gear there: Link ×${linkMult(peak).toFixed(2)} at your peak). Each Memory returns more of it, and a perk. What you become here strengthens every hero of yours there: +${Math.round(((me.level || 1) * 0.005 + mem * 0.02) * 100)}% health and power now.</small></div>`);
  for (const [i, M2] of MEMORIES.entries()) {
    const back = i <= mem;
    av.push(`<div class="jq feature ${back ? '' : 'done'}"><b>${back ? '◆' : '◇'} ${M2.name}${back ? '' : ' (not yet)'}</b><span>${Math.round(M2.share * 100)}% of who you were · ${M2.perk}</span>${back ? '' : `<small>${MEMORY_HINTS[i] || ''}</small>`}</div>`);
  }
  $('j-avail').innerHTML = av.join('');
}
/** (1.5) Back to the other world: saved here first, then the loading screen while the Verge opens. */
function backThroughTear() {
  saveStory(story);
  try { sendProgress(); } catch { /* not signed in: nothing to send */ }
  sound.play('phaseIn', me.x, me.z);
  if (net) net.ws.close(1000, 'Back through the tear');
  loading.show('A flashback: before the crack'); // (1.5.1) what came before, remembered: not a second life
  setTimeout(() => { location.href = 'index.html?from=lacuna'; }, 700);
}
/** (1.5) Stepping into the crack: light, then nothing, then the glade. */
async function crackIntro(a) {
  a.bars(true);
  await a.fade(1, 0);
  await a.card([
    'You step into the crack on the Verge.',
    'There is light, and a sound like a great many doors closing, and then there is nothing at all.',
    'When there is something again, you do not know your own name.',
  ], { hold: 3 });
}
// (1.5) how each Memory comes back, said plainly in the journal
const MEMORY_HINTS = ['', 'In the fight with Vesper, when the Link wakes.', 'Report to the Guild after the three contracts.', 'At the end of Act I, at the circle under the watchtower.', 'At level 30.', 'At level 45, with the Ash Rift beaten at tier 10.', 'At level 60, with the Ash Rift beaten at tier 20.'];
function toggleJournal() {
  sound.play('ui');
  const open = $('journal').classList.contains('hidden');
  $('journal').classList.toggle('hidden', !open);
  if (open) { if (locked()) document.exitPointerLock(); drawJournal(); } else relock();
}
/** Today's three bounties (the same for everyone on a given day). */
function todaysBounties() {
  const day = Math.floor(Date.now() / 86400000);
  return [0, 1, 2].map((k) => BOUNTIES[(day + k * 2) % BOUNTIES.length]);
}
function openBoard() {
  sound.play('ui');
  if (locked()) document.exitPointerLock();
  const L = me.level || 1, b = story.bounty;
  let html;
  if (b && b.got >= b.n) {
    const xp = bountyXp(b, L);
    story.bounty = null;
    story.bountiesDone = (story.bountiesDone || 0) + 1;
    saveStory(story);
    gainXp(xp, `bounty: ${b.name}`);
    toast('Bounty done', `${b.name} · +${xp} xp`);
    showQuest();
    html = `<div class="jq repeat"><b>${b.name} ✓</b><span>Odile's clerk counts your tokens and pays out: ${xp} experience.</span></div>`;
  } else if (b) {
    html = `<div class="jq repeat"><b>${b.name}</b><span>${many(b.type)} ${b.where}: ${b.got}/${b.n}</span><small>One at a time. Press <kbd>X</kbd> to give it up.</small></div>`;
  } else html = '';
  if (!story.bounty) html += todaysBounties().map((q, k) => `<div class="jq repeat pick" data-k="${k}"><b><kbd>${k + 1}</kbd> ${q.name}</b><span>${q.n} ${many(q.type)}, ${q.where}</span><small>Reward: ${bountyXp(q, L)} experience · a fresh board each day</small></div>`).join('');
  $('board-list').innerHTML = html;
  $('board').classList.remove('hidden');
  for (const el of $('board-list').querySelectorAll('.pick')) el.addEventListener('click', () => takeBounty(+el.dataset.k));
}
function takeBounty(k) {
  if (story.bounty) return;
  const q = todaysBounties()[k];
  if (!q) return;
  story.bounty = { id: q.id, type: q.type, n: q.n, got: 0, name: q.name, where: q.where };
  saveStory(story);
  closeBoard();
  toast('Bounty taken', `${q.name}: ${q.n} ${many(q.type)} ${q.where}`);
  showQuest();
}
function closeBoard() { $('board').classList.add('hidden'); relock(); }
/** A beast of the bounty's kind falls to you: counted. */
function bountyEvent(ev) {
  const b = story.bounty;
  if (!b || ev.type !== 'die' || !isMe(ev.pid) || ev.kind !== b.type || ev.story || b.got >= b.n) return;
  b.got++;
  saveStory(story);
  if (b.got >= b.n) toast('Bounty done', 'Back to the Guild\'s board (by the hall\'s door) for your reward');
  showQuest();
}
const BOARD_AT = { x: BOARD_SPOT[0], z: BOARD_SPOT[1] }; // (1.5.1) on the hall's wall, by its door

// ---- (1.1) gear: drops, the gear screen (I), world bosses, the Ash Rift
const marks = new Map(); // (online) id -> { rank, name, look, size, lv }
const NO_MARK = { rank: 0, name: '', look: '', size: 1, lv: 0 };
const lootRng = makeRng((Date.now() ^ 0x5eed) >>> 0); // for rerolls (your own; the server checks what results)
function gear() {
  if (!story.gear || typeof story.gear !== 'object') story.gear = { worn: {}, bag: [], shards: 0, rift: 0 };
  const g = story.gear;
  g.worn = g.worn || {}; g.bag = g.bag || []; g.shards = g.shards || 0; g.rift = g.rift || 0;
  return g;
}
/** What you wear, to the sim (and the server, which checks it). */
function applyGear() {
  const worn = gear().worn;
  world.setGear(1, worn);
  if (net && net.ready) net.send({ t: 'gear', worn });
}
function gearChanged() {
  saveStory(story);
  applyGear();
  clearTimeout(gainXp.sync);
  gainXp.sync = setTimeout(sendProgress, 2000);
}
const farmOpen = () => ['warrior', 'archer'].includes(story.path);
/** (1.4.3) Gear, the technique web and the journal, as buttons by the skills (each with its key). New gear waiting: it glows. */
function drawMenuKeys() {
  const el = $('menukeys');
  if (!el) return;
  const g = gear(), fresh = Math.max(0, g.bag.length - (g.seen || 0));
  el.querySelector('[data-k="gear"]').classList.toggle('new', fresh > 0);
  el.querySelector('[data-k="gear"] i').textContent = fresh > 0 ? String(fresh) : '';
  el.querySelector('[data-k="web"]').style.display = ''; // (1.5.14) always: before a path it opens as a look at what is to come
}
let menuKeysT = 0;
for (const b of document.querySelectorAll('#menukeys button')) b.addEventListener('click', () => { const k = b.dataset.k; if (k === 'bug') openBugReport(); else if (k === 'gear') toggleGear(); else if (k === 'web') toggleWeb(); else if (k === 'howto') toggleHowto(); else if (k === 'map') toggleMap(); else toggleJournal(); });
const gearUI = new GearUI($('gear'), { gear, level: () => me.level || 1, cls: () => me.cls, rng: lootRng, changed: gearChanged, toast });
function toggleGear() {
  sound.play('ui');
  const open = $('gear').classList.contains('hidden');
  if (open) { gear().seen = gear().bag.length; saveStory(story); drawMenuKeys(); } // (1.4.3) nothing new waiting now
  $('gear').classList.toggle('hidden', !open);
  gearUI.open = open;
  if (open) { if (locked()) document.exitPointerLock(); gearUI.draw(); } else relock();
}
let ashRift = null; // { tier, wave, left, time } while yours is open
let riftRing = null;
{
  // the circle at the tower's foot: it never quite closed (it glows violet, brighter while a rift is open)
  const m = new THREE.Mesh(new THREE.RingGeometry(2.2, 3.4, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x8a3ac0, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false }));
  m.position.set(RIFT_AT.x, heightAt(RIFT_AT.x, RIFT_AT.z) + 0.06, RIFT_AT.z); // (1.5.1) on the hill
  view.scene.add(m);
  riftRing = m;
}
function openRiftPick() {
  sound.play('ui');
  if (locked()) document.exitPointerLock();
  const best = gear().rift || 0;
  $('riftpick-list').innerHTML = Array.from({ length: Math.min(RIFT.most, best + 1) }, (_, k) => k + 1).slice(-10).map((t) => `<button data-t="${t}"><b>Tier ${t}</b><small>${t <= best ? 'cleared' : 'new'} · chest: ${2 + Math.floor(t / 2)} items${t >= 3 ? `, ${['rare', 'rare', 'epic', 'epic', 'epic'][Math.min(4, Math.floor(t / 3) - 1)]} or better` : ''}</small></button>`).join('');
  for (const b of $('riftpick-list').querySelectorAll('button')) b.addEventListener('click', () => startRift(+b.dataset.t));
  $('riftpick').classList.remove('hidden');
}
function closeRiftPick() { $('riftpick').classList.add('hidden'); relock(); }
function startRift(tier) {
  closeRiftPick();
  if (net && net.ready) net.send({ t: 'rift', tier });
  else if (!world.openRift(1, tier)) toast('The rift will not open', 'Stand in the circle');
}
/** (1.2) Which theme fits now, and how much of a fight it is. */
let fightUntil = 0;
function songNow(hx, hz) {
  const st = story.stage;
  const inTown = Math.hypot(hx - TOWN.x, hz - TOWN.z) < TOWN.r;
  const list = net ? [...seen.values()].filter((b) => !b.player) : world.beasts;
  const close = list.some((b) => !b.dead && b.type !== 'dummy' && b.state === 'chase' && (net || b.target === 1) && Math.hypot(b.x - hx, b.z - hz) < 24);
  if (close || (boss && boss.stage)) fightUntil = time + 6;
  const fight = time < fightUntil;
  if (cutscene.active && sceneSong) return { song: sceneSong, fight: 0.3 };
  if (['new', 'stumble', 'rescued'].includes(st)) return { song: 'l_glade', fight: fight ? 0.6 : 0.1 };
  if (boss && boss.stage) return { song: 'l_vesper', fight: 1 };
  if (ashRift) return { song: 'l_rift', fight: 1 };
  if (list.some((b) => b.rank === 3 && !b.dead && b.state === 'chase' && Math.hypot(b.x - hx, b.z - hz) < 45)) return { song: 'l_rift', fight: 1 };
  if (Math.hypot(hx - WATCHTOWER.x, hz - WATCHTOWER.z) < 60 && ['tower', 'wards'].includes(st)) return { song: fight ? 'l_fight' : 'l_tower', fight: fight ? 1 : 0.3 };
  if (fight) return { song: 'l_fight', fight: 1 };
  if (inTown) return { song: ['days', 'waking', 'asking'].includes(st) ? 'l_hounds' : 'l_sunmere', fight: 0.3 };
  return { song: 'l_wakewood', fight: 0.2 };
}
function soundFrame(dt, hx, hz) {
  const s = songNow(hx, hz), inTown = Math.hypot(hx - TOWN.x, hz - TOWN.z) < TOWN.r;
  sound.frame(dt, {
    x: hx, z: hz, yaw, onGround: me.y - (me.g || 0) < 0.08 && !me.dead, moving: !!me.moving && !cutscene.active, speed: Math.hypot(me.vx || 0, me.vz || 0) || (me.moving ? 4 : 0), road: inTown, vy: me.vy,
    song: s.song, fight: s.fight, wild: !inTown && !cutscene.active && !['new', 'stumble', 'rescued', 'tower', 'wards'].includes(story.stage),
    wind: Math.hypot(hx - WATCHTOWER.x, hz - WATCHTOWER.z) < 70 || ['new', 'stumble', 'rescued'].includes(story.stage),
  });
}

function drawBossBar(list, hx, hz) {
  let B = null;
  for (const b of list || []) if (b.rank === 3 && !b.dead && (b.x - hx) ** 2 + (b.z - hz) ** 2 < 50 * 50 && (b.hp < 0.999 || b.state === 'chase')) B = b;
  $('bossbar').classList.toggle('hidden', !B || cutscene.active);
  if (!B) return;
  $('bossbar').firstChild.textContent = `${B.name || 'A world boss'}${B.lv ? ` · level ${B.lv}` : ''}`;
  $('bossbar').lastChild.firstChild.style.width = `${Math.max(0, B.hp) * 100}%`;
}
function lootLine(it) { const g = gradeOf(it); return `<span class="lootnote" style="color:${escHtml(g.color)}">${escHtml(itemName(it))}</span>`; }
function gearEvent(ev) {
  if (ev.type === 'loot' && isMe(ev.pid)) {
    const g = gear(), it = ev.item;
    if (!it || !it.slot) return;
    if (it.r === UNIQUE && it.u) { g.named = g.named || {}; g.named[it.u] = true; }
    if (g.bag.length >= BAG_MOST) {
      // a full bag: the least of it is salvaged to make room (never a unique or a starred piece)
      const worst = g.bag.filter((i) => i.r !== UNIQUE && !(i.stars > 0)).sort((p, q) => p.r - q.r)[0];
      if (!worst || worst.r > it.r) { g.shards += salvageValue(it); toast('Bag full', `${itemName(it)} salvaged (+${salvageValue(it)} shards)`); saveStory(story); return; }
      g.bag = g.bag.filter((i) => i !== worst);
      g.shards += salvageValue(worst);
    }
    // (1.5) as the first world does: an upgrade for your path is worn as it drops (if you want that), and a find no
    // better than the grade you chose is salvaged at once (never a unique, never an upgrade)
    const A = (g.auto = g.auto || { wear: true, salvage: 0, sort: 'grade' });
    const up = isUpgrade(it, g.worn, me.level || 1, me.cls);
    if (!up && A.salvage && it.r !== UNIQUE && it.r < A.salvage) {
      g.shards += salvageValue(it);
      saveStory(story);
      note(`Salvaged: ${lootLine(it)} <span class="lootsalv">(+${salvageValue(it)} shards, auto-salvage)</span>`, true);
      if (gearUI.open) gearUI.draw();
      return;
    }
    g.bag.push(it);
    let wore = false;
    if (up && A.wear && !cutscene.active) { wearItem(g, it); wore = true; gearChanged(); }
    saveStory(story);
    clearTimeout(gainXp.sync);
    gainXp.sync = setTimeout(sendProgress, 2000);
    note(wore ? `Wearing: ${lootLine(it)} <span class="lootup">▲ an upgrade</span>` : `Found: ${lootLine(it)}${ev.from ? ` (${escHtml(ev.from)})` : ''}${up ? ' <span class="lootup">▲ an upgrade</span>' : ''} · <b>I</b> to see your gear`, true); // (1.4.2) was shown as raw markup
    // (1.4.3) where gear is kept was not said anywhere: the first find says so plainly, and the Gear key glows while new
    // things wait in the bag
    if (!story.gearTold) { story.gearTold = true; saveStory(story); toast('Gear', 'Press I (or the Gear button by your skills) to wear what you find, and to compare it'); }
    drawMenuKeys();
    if (it.r >= 3) { toast(it.r === UNIQUE ? 'A unique!' : `${gradeOf(it).name} find`, itemName(it)); fx.ring(ev.x, ev.z, 1.6, parseInt(gradeOf(it).color.slice(1), 16), 1.2); }
    if (gearUI.open) gearUI.draw();
  } else if (ev.type === 'boss') {
    // (1.3.2) not in a story scene, nor before your path is chosen (it popped up in the middle of the opening)
    if (!cutscene.active && story.path) { toast('A world boss has risen', `${ev.name}${ev.at ? ` (${compass(ev.at)})` : ''}`); note(`${ev.name} has risen.`); }
  }
  else if (ev.type === 'tele') fx.warn(ev.x, ev.z, ev.r, ev.warn);
  else if (ev.type === 'crash') { fx.ring(ev.x, ev.z, ev.r, 0xff5a3a, 0.6); fx.puff(ev.x, ev.z, 0x6a5a4a); }
  else if (ev.type === 'fade') fx.puff(ev.x, ev.z, 0x3a2a4a);
  else if (ev.type === 'rift' && isMe(ev.pid)) { ashRift = { tier: ev.tier, wave: ev.wave, left: ev.left, time: ev.time, at: performance.now() }; if (ev.wave) toast(`Wave ${ev.wave} of ${RIFT.waves}`, ev.wave === RIFT.waves ? 'The Rift Warden comes through' : `${ev.left} of the Unbound`); showQuest(); }
  else if (ev.type === 'riftEnd' && isMe(ev.pid)) {
    ashRift = null;
    if (ev.ok) { gear().rift = Math.max(gear().rift || 0, ev.tier); saveStory(story); toast(`Ash Rift, tier ${ev.tier}: cleared`, 'The chest is yours (and everyone\'s who stood in it)'); }
    else toast('The rift closes', 'On nothing. (You fell, walked away, or ran out of time.)');
    showQuest();
  } else if (ev.type === 'die' && ashRift && ev.rift) { ashRift.left = Math.max(0, ashRift.left - 1); showQuest(); }
}
/** Which way something is from Sunmere, in words. */
function compass(at) {
  const dx = at.x - CRYSTAL.x, dz = at.z - CRYSTAL.z;
  return `${dz < -60 ? 'far north' : dz > 60 ? 'far south' : ''}${Math.abs(dz) > 60 && Math.abs(dx) > 60 ? '-' : ''}${dx < -60 ? 'west' : dx > 60 ? 'east' : ''}` || 'near Sunmere';
}
setInterval(() => { if (ashRift && ashRift.time > 0) { ashRift.time = Math.max(0, ashRift.time - 1); if (!cutscene.active) showSide(); } }, 1000);
addEventListener('keydown', (e) => {
  if (!$('riftpick').classList.contains('hidden')) {
    const n = /^Digit([1-9])$/.exec(e.code);
    const btns = [...$('riftpick-list').querySelectorAll('button')];
    if (n && btns[+n[1] - 1]) startRift(+btns[+n[1] - 1].dataset.t);
    else if (e.code === 'Escape' || e.code === 'KeyF') closeRiftPick();
    e.preventDefault(); e.stopImmediatePropagation();
  } else if (!$('howto').classList.contains('hidden') && e.code === 'Escape') {
    toggleHowto(false); // (1.5)
  } else if (!$('gear').classList.contains('hidden') && (e.code === 'Escape' || panelKey(e) === 'gear')) {
    toggleGear();
    e.preventDefault(); e.stopImmediatePropagation();
  }
}, true);
// the board and the journal have the keys while open (numbers pick, not change your path)
addEventListener('keydown', (e) => {
  if (!$('board').classList.contains('hidden')) {
    const k = { Digit1: 0, Digit2: 1, Digit3: 2, Numpad1: 0, Numpad2: 1, Numpad3: 2 }[e.code];
    if (k !== undefined) takeBounty(k);
    else if (e.code === 'KeyX' && story.bounty) { story.bounty = null; saveStory(story); showQuest(); openBoard(); }
    else if (e.code === 'Escape' || e.code === 'KeyF') closeBoard();
    e.preventDefault(); e.stopImmediatePropagation();
  } else if (!$('journal').classList.contains('hidden') && (e.code === 'Escape' || panelKey(e) === 'journal')) {
    toggleJournal();
    e.preventDefault(); e.stopImmediatePropagation();
  }
}, true);

function setStage(stage) {
  // (0.99.36) leaving a part of the story: its experience, once
  const from = story.stage;
  story.xpq = story.xpq || {};
  if (from && from !== stage && QUEST_XP[from] && !story.xpq[from]) { story.xpq[from] = true; gainXp(QUEST_XP[from], 'the story'); }
  story.stage = stage;
  saveStory(story);
  setTimeout(taleRefresh, 0); // (1.5.1) a tale may open (or its people move) with the story
  showSkip();
  setFog(FOG_AT[stage] ?? 0, 1.5);
  showQuest();
}
// stumbling out of the glade: slow (he can only walk), memories coming and going, something in the grass
let stumbleFlash = false;
function startStumble() {
  bark([['', 'Somewhere past the fog: trees, and maybe a way out.']]);
  questRun = {
    update() {
      const d = Math.hypot(me.x - TEAR.x, me.z - TEAR.z);
      if (!stumbleFlash && d > 5) { stumbleFlash = true; memoryFlash('A hand on your shoulder. "Not yet. You\'re not ready yet."', 2.6); }
      if (Math.hypot(me.x - GLADE_EDGE.x, me.z - GLADE_EDGE.z) < 3 || d > 11) playWolves();
    },
  };
}
async function playWolves() {
  await runScene(openingWolves, { x: me.x, z: me.z });
  setStage('rescued');
  startRescued();
}
// rescued: the Company round you; Sorrel by the tear, studying it
function startRescued() {
  const near = { rowan: [me.x + 1.6, me.z - 1.2], ilse: [me.x - 0.6, me.z - 1.3], juni: [me.x + 2.2, me.z + 1.4] };
  for (const who of ['rowan', 'ilse', 'juni', 'sorrel']) if (!company[who]) company[who] = new Actor(view.scene, who, { beastMesh: () => new THREE.Group() });
  for (const [who, at] of Object.entries(near)) if (Math.hypot(company[who].x - me.x, company[who].z - me.z) > 6) company[who].place(at[0], at[1]);
  company.sorrel.place(TEAR.x + 1.1, TEAR.z + 0.9).face(TEAR.x, TEAR.z);
  company.sorrel.loop('look');
  for (const who of ['rowan', 'ilse', 'juni']) company[who].face(me.x, me.z).loop('idle');
  bark([['juni', 'He\'s staring at it again. Sorrel stares at everything.'], ['ilse', 'Take your time. Get your legs back.']]);
  questRun = {
    update(dt) {
      for (const a of Object.values(company)) a.update(dt);
      if (Math.hypot(me.x - TEAR.x, me.z - TEAR.z) < 3.4) playTear();
    },
  };
}
async function playTear() {
  await runScene(openingTear);
  yaw = Math.atan2(ROAD_IN.z - me.z, ROAD_IN.x - me.x); pitch = 0.28;
  toast('New quest: Waking Up', QUESTS.waking.goal);
  startWalk();
}
// the keepsake: something in the grass where he woke (a mystery for later)
let keepsakeMesh = null;
if (!story.keepsake) {
  // a glint in the grass: a small four-pointed spark
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 30);
  r.addColorStop(0, 'rgba(255,250,230,1)'); r.addColorStop(0.25, 'rgba(255,230,160,0.6)'); r.addColorStop(1, 'rgba(255,220,140,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  g.fillStyle = 'rgba(255,255,240,0.95)';
  g.beginPath(); g.moveTo(32, 2); g.lineTo(35, 29); g.lineTo(62, 32); g.lineTo(35, 35); g.lineTo(32, 62); g.lineTo(29, 35); g.lineTo(2, 32); g.lineTo(29, 29); g.closePath(); g.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  keepsakeMesh = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  keepsakeMesh.scale.setScalar(0.35);
  keepsakeMesh.position.set(KEEPSAKE.x, heightAt(KEEPSAKE.x, KEEPSAKE.z) + 0.12, KEEPSAKE.z); // (1.5.1) on the ground
  view.scene.add(keepsakeMesh);
}
function nearKeepsake() {
  return keepsakeMesh && !cutscene.active && Math.hypot(me.x - KEEPSAKE.x, me.z - KEEPSAKE.z) < 1.8;
}
function takeKeepsake() {
  if (!nearKeepsake()) return false;
  view.scene.remove(keepsakeMesh);
  keepsakeMesh = null;
  story.keepsake = true;
  saveStory(story);
  memoryFlash('A white sleeve, a gold thread, a laugh. Then nothing.', 2.2);
  toast('A scrap of white cloth', 'Threaded with gold, burned at one edge. You don\'t know whose it was. You keep it.');
  return true;
}
$('cs-skip').addEventListener('click', () => cutscene.skip());
for (const id of ['cs-box', 'cs-card']) $(id).addEventListener('mousedown', () => cutscene.key('Click'));
// (1.1) what is yours, not the story's: kept when the opening is played again (experience, talents, tricks, gear)
const EARLY = () => STAGE_ORDER.slice(0, STAGE_ORDER.indexOf('path'));
const KEEP = ['xp', 'xpq', 'web', 'tricks', 'gear', 'featXp', 'bounty', 'bountiesDone', 'learned']; // (1.5) lessons learned stay learned
const kept = () => Object.fromEntries(KEEP.filter((k) => story[k] !== undefined).map((k) => [k, story[k]]));
$('replay').addEventListener('click', () => { story = { stage: 'new', ...kept() }; trial = null; $('choose').classList.add('hidden'); saveStory(story); playOpening(); });
// (1.1) here to hunt: a minute's read of the story so far, then straight to choosing a path
function showSkip() { $('skipstory').classList.toggle('hidden', !EARLY().includes(story.stage)); }
showSkip();
$('skipstory').addEventListener('click', () => { if (locked()) document.exitPointerLock(); $('recap').classList.remove('hidden'); });
$('recap-back').addEventListener('click', () => { $('recap').classList.add('hidden'); relock(); });
$('recap-go').addEventListener('click', () => {
  if (!EARLY().includes(story.stage)) return;
  story.xpq = story.xpq || {};
  let xp = 0;
  for (const st of EARLY()) if (QUEST_XP[st] && !story.xpq[st]) { story.xpq[st] = true; xp += QUEST_XP[st]; }
  story.xp = (story.xp || 0) + xp;
  story.stage = 'path';
  story.trial = 'choose';
  story.keepsake = true;
  story.skipped = true;
  saveStory(story);
  location.reload(); // (the page sets itself up at the training ground, the choice open)
});
const markV = new THREE.Vector3();
/** Where the quest leads now (a place or someone), or null. */
function questLead() {
  return story.stage === 'invitation' ? HOME.door : story.stage === 'tower' ? WATCHTOWER : story.stage === 'wards' && wards ? nextWard() : story.stage === 'contracts' && job ? nearestFoe() : story.stage === 'report' ? DOOR : story.stage === 'mourning' ? company.rowan : story.stage === 'hunt' && hunt ? (hunt.done ? TEAR : hunt.wolves.filter((w) => !w.dead && w.story === 'ashen').sort((p, q) => Math.hypot(p.x - me.x, p.z - me.z) - Math.hypot(q.x - me.x, q.z - me.z))[0]) : story.stage === 'ambush' ? company.rowan : story.stage === 'days' && day && day.marker ? day.marker() : story.stage === 'stumble' ? GLADE_EDGE : story.stage === 'rescued' ? TEAR : story.stage === 'waking' ? questRun && questRun.leader : story.stage === 'crystal' ? DOOR : story.stage === 'path' && story.trial !== 'choose' ? (trial && trial.cls === 'archer' ? TRAINING.line : TRAINING.ring) : null;
}
// (1.2.1) the compass: north is -z (the ridge and the watchtower), east +x (the training ground)
const COMPASS = [];
{
  const el = $('compass');
  const names = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
  for (let deg = 0; deg < 360; deg += 15) {
    const sp = document.createElement('span');
    if (names[deg]) { sp.textContent = names[deg]; sp.className = deg % 90 ? '' : deg ? 'c' : 'c n'; } else sp.className = 't';
    el.appendChild(sp);
    COMPASS.push({ sp, a: (deg / 180) * Math.PI });
  }
  const q = document.createElement('span');
  q.className = 'q';
  el.appendChild(q);
  COMPASS.q = q;
  const q2 = document.createElement('span'); // (1.5.1) the tracked tale's place, in blue
  q2.className = 'q tale';
  el.appendChild(q2);
  COMPASS.q2 = q2;
}
const camDir = new THREE.Vector3();
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** Where the camera faces, as a bearing (0 north, clockwise, radians). */
function facing() { view.camera.getWorldDirection(camDir); return Math.atan2(camDir.x, -camDir.z); }
function drawCompass(lead, d) {
  const el = $('compass');
  const w = el.clientWidth || 440, per = w / Math.PI; // half a turn across the strip
  const f = facing();
  for (const c of COMPASS) {
    const rel = wrapA(c.a - f);
    const show = Math.abs(rel) < Math.PI / 2 - 0.05;
    c.sp.style.display = show ? '' : 'none';
    if (show) c.sp.style.left = `${w / 2 + rel * per}px`;
  }
  const q = COMPASS.q;
  if (!lead) { q.style.display = 'none'; return; }
  const rel = wrapA(Math.atan2(lead.x - me.x, -(lead.z - me.z)) - f);
  const edge = Math.PI / 2 - 0.12, out = Math.abs(rel) > edge; // behind you: held at the end it is nearer to
  q.style.display = '';
  q.style.left = out ? (rel < 0 ? '4px' : `${w - 4}px`) : `${w / 2 + rel * per}px`;
  q.style.transform = out ? (rel < 0 ? 'none' : 'translateX(-100%)') : ''; // (held inside the strip at its ends)
  q.textContent = out ? (rel < 0 ? `◀ ◆ ${Math.round(d)} m` : `◆ ${Math.round(d)} m ▶`) : `◆ ${Math.round(d)} m`;
}
function drawMarker() {
  const lead = questLead();
  $('compass').classList.toggle('hidden', cutscene.active);
  if (!cutscene.active) drawCompass(lead, lead ? Math.hypot(lead.x - me.x, lead.z - me.z) : 0);
  if (!lead || cutscene.active) { $('marker').classList.add('hidden'); return; }
  const d = Math.hypot(lead.x - me.x, lead.z - me.z);
  // (1.2.1) past how far the game draws (the far plane), a point projects as if it were behind you: the marker for a
  // far place went to the bottom of the screen ("under the ground"). It is placed along the same line, nearer.
  const cp = view.camera.position, ex = lead.x - cp.x, ey = heightAt(lead.x, lead.z) + 2.3 - cp.y, ez = lead.z - cp.z, el = Math.hypot(ex, ey, ez) || 1, near = Math.min(el, 60) / el;
  markV.set(cp.x + ex * near, cp.y + ey * near, cp.z + ez * near).project(view.camera);
  let x = ((markV.x + 1) / 2) * innerWidth, y = ((1 - markV.y) / 2) * innerHeight;
  const m = 24;
  // (1.2.1) off the screen (behind you, or past an edge): it used to be mirrored to the bottom of the screen, where it
  // looked as if it were under the ground. Now it is held at the side it is nearer to, with an arrow, at eye height
  const rel = wrapA(Math.atan2(lead.x - me.x, -(lead.z - me.z)) - facing());
  const off = markV.z > 1 || x < m + 30 || x > innerWidth - m - 30 || y < m + 20 || y > innerHeight - 180;
  if (off) {
    x = rel < 0 ? m + 60 : innerWidth - m - 60;
    y = innerHeight * 0.42;
  }
  x = Math.max(m + 30, Math.min(innerWidth - m - 30, x));
  y = Math.max(m + 46, Math.min(innerHeight - 180, y));
  const behind = off;
  const what = story.stage === 'invitation' ? 'The lodging' : story.stage === 'tower' ? 'The watchtower' : story.stage === 'wards' ? 'An ash-ward' : story.stage === 'contracts' ? (lead.def && lead.def.name) || 'The quarry' : story.stage === 'report' ? 'The Guild' : story.stage === 'mourning' ? 'Rowan' : story.stage === 'hunt' ? (hunt && hunt.done ? 'The glade' : 'Ashen wolf') : story.stage === 'ambush' ? 'Rowan' : story.stage === 'days' ? (DAYS[day ? day.n : 0].tasks[day ? day.at : 0] || {}).text || '' : story.stage === 'stumble' ? 'Out of the glade' : story.stage === 'rescued' ? 'Sorrel' : story.stage === 'crystal' ? 'The Guild' : story.stage === 'path' ? (trial && trial.cls === 'archer' ? 'The line' : trial ? 'The ring' : 'Training ground') : 'Rowan';
  $('marker').textContent = off ? (rel < 0 ? `◀ ${what} · ${Math.round(d)} m` : `${what} · ${Math.round(d)} m ▶`) : `◆ ${what} · ${Math.round(d)} m`;
  $('marker').style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
  $('marker').classList.toggle('hidden', d < 6 && !behind);
}
// (0.99.20) Quest 2: the Company and Magistra Odile wait in the Guild's yard; walk up to the crystal
function toGuild(walk = false) {
  if (!company.odile) company.odile = new Actor(view.scene, 'odile', { beastMesh: () => new THREE.Group() });
  for (const who of ['rowan', 'ilse', 'juni', 'sorrel']) if (!company[who] && !(who === 'ilse' && story.ilse === 'gone')) company[who] = new Actor(view.scene, who, { beastMesh: () => new THREE.Group() });
  questRun = atGuild(company, { walk });
}
async function playCrystal() {
  if (cutscene.active) return;
  questRun = null;
  if (locked()) document.exitPointerLock();
  document.body.classList.add('scene');
  $('cs-skip').classList.remove('hidden');
  closeWheel(false);
  hero.anim.em = null;
  cutscene.adopt(company);
  crowd.keepOut = { x: CRYSTAL.x, z: CRYSTAL.z, r: 7.5 }; // nobody wanders through the shots (the onlookers stay round the edge)
  try {
    await cutscene.run(crystalScene);
  } finally {
    crowd.keepOut = null;
    if (cutscene.endFn) { cutscene.endFn(); cutscene.endFn = null; }
    document.body.classList.remove('scene');
    $('cs-skip').classList.add('hidden');
  }
  for (const who of ['rowan', 'ilse', 'juni', 'sorrel', 'odile']) company[who] = cutscene.keep(who) || company[who];
  cutscene.clear();
  crystal.rest();
  crystal.mark(true); // the sand stays spent, the glass cracked
  setStage('path');
  questRun = atTraining(company); // (they go on ahead while the screen is dark)
  bark([['rowan', 'Training ground, outside the east gate. We\'ll be waiting.']]);
  yaw = CRYSTAL.a + Math.PI; pitch = 0.2;
  $('fade').style.transition = 'opacity 0.8s';
  $('fade').style.opacity = '0';
  toast('Quest complete: The Telling Glass', 'New quest: Choosing a Path');
  showQuest();
}
// ---- (0.99.21) Quest 3, Choosing a Path: the trials at the training ground, then the choice
let trial = null; // { cls, at (step), n (count), slamT, ricoT, ricoHit, looseT }
const posts = world.beasts.filter((b) => b.type === 'dummy');
const ringIds = new Set(posts.filter((b) => b.ring).map((b) => b.id));
const targetIds = posts.filter((b) => !b.ring).map((b) => b.id);
async function playTraining() {
  if (cutscene.active) return;
  questRun = null;
  if (locked()) document.exitPointerLock();
  document.body.classList.add('scene');
  $('cs-skip').classList.remove('hidden');
  closeWheel(false);
  hero.anim.em = null;
  cutscene.adopt({ rowan: company.rowan, ilse: company.ilse, juni: company.juni, sorrel: company.sorrel });
  try {
    await cutscene.run(trainingScene);
  } finally {
    if (cutscene.endFn) { cutscene.endFn(); cutscene.endFn = null; }
    document.body.classList.remove('scene');
    $('cs-skip').classList.add('hidden');
  }
  for (const who of ['rowan', 'ilse', 'juni', 'sorrel']) company[who] = cutscene.keep(who) || company[who];
  cutscene.clear();
  questRun = atTraining(company);
  me.x = TRAINING.ring.x - 3.5; me.z = TRAINING.ring.z - 3.5; prev.x = me.x; prev.z = me.z;
  yaw = Math.atan2(TRAINING.ring.z - me.z, TRAINING.ring.x - me.x); pitch = 0.25;
  $('fade').style.transition = 'opacity 0.8s';
  $('fade').style.opacity = '0';
  startTrial('warrior');
}
function startTrial(cls) {
  trial = { cls, at: 0, n: 0, slamT: null, ricoT: -99, ricoHit: new Set(), looseT: -99 };
  story.trial = cls;
  saveStory(story);
  wear(cls, true);
  me.mp = me.maxMp;
  bark(TRIALS[cls].start);
  // (1.5.1) the teacher shows each step before you try it (they said "watch": now there is something to watch)
  setTimeout(() => demoStep(cls, TRIALS[cls].steps[0].id), 2200);
  showQuest();
}
function stepDone() {
  const T = TRIALS[trial.cls];
  const st = T.steps[trial.at];
  bark([[T.teacher, st.done]]);
  trial.at++;
  trial.n = 0;
  if (trial.at < T.steps.length) { const c = trial.cls, id = T.steps[trial.at].id; setTimeout(() => { if (trial && trial.cls === c) demoStep(c, id); }, 3200); return showQuest(); }
  // the trial is over
  bark(T.end);
  const was = trial.cls;
  trial = null;
  if (was === 'warrior') return setTimeout(() => { startTrial('archer'); toast('Juni\'s trial', 'Go to the shooting line'); }, 3500);
  story.trial = 'choose';
  saveStory(story);
  showQuest();
  setTimeout(showChoose, 3000);
}
/**
 * (1.5.1) The teacher shows a step once, on the real posts and targets, before you try it: Rowan cuts, leaps into the
 * ring and spins on blood; Juni shoots the far target, skips an arrow off the ground through all three, and draws a
 * Deadeye. Drawn with the fight's own effects, so it looks like what you are about to do.
 */
const arrowGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.9, 5).rotateZ(Math.PI / 2), arrowMat = new THREE.MeshBasicMaterial({ color: 0xfff4d8 });
function flyArrow(from, to, dur, { glow = false } = {}) {
  return new Promise((done) => {
    const m = new THREE.Mesh(arrowGeo, arrowMat);
    if (glow) m.scale.set(1.4, 2.2, 2.2);
    view.scene.add(m);
    const y0 = heightAt(from.x, from.z) + 1.25, y1 = heightAt(to.x, to.z) + (to.y ?? 1.2);
    const t0 = performance.now();
    m.rotation.y = -Math.atan2(to.z - from.z, to.x - from.x);
    const step = () => {
      const k = Math.min(1, (performance.now() - t0) / (dur * 1000));
      m.position.set(from.x + (to.x - from.x) * k, y0 + (y1 - y0) * k, from.z + (to.z - from.z) * k);
      if (k < 1) requestAnimationFrame(step); else { view.scene.remove(m); done(); }
    };
    step();
  });
}
const wait = (s) => new Promise((r) => setTimeout(r, s * 1000));
async function demoStep(cls, id) {
  const T = TRIALS[cls], t = company[T.teacher];
  if (!trial || trial.cls !== cls || !t || !t.alive) return;
  const ringPosts = posts.filter((b) => b.ring), tg = TRAINING.targets;
  const near = (list) => list.slice().sort((a, b) => Math.hypot(a.x - t.x, a.z - t.z) - Math.hypot(b.x - t.x, b.z - t.z))[0];
  const hitAt = (p, colour = 0xfff0c0) => { fx.ring(p.x, p.z, 0.9, colour, 0.4); cfx.impact && cfx.impact(p.x, heightAt(p.x, p.z) + 1.1, p.z, 0xfff0c0); sound.play('hit', p.x, p.z); };
  // where you can see it: Juni on the shooting line beside you; Rowan at the ring's edge, between you and the posts
  if (cls === 'archer') await t.walkTo(TRAINING.line.x - 0.4, TRAINING.line.z - 2.2, { run: true });
  else if (Math.hypot(t.x - TRAINING.ring.x, t.z - TRAINING.ring.z) > 5) await t.walkTo(TRAINING.ring.x + 3.2, TRAINING.ring.z - 2.2, { run: true });
  if (!trial || trial.cls !== cls) return;
  // (1.5.15) the line now (not queued behind the last), and a beat before the demonstration: Juni shot before saying it
  barks.length = 0; barkT = 0;
  bark([[T.teacher, cls === 'warrior' ? 'Watch.' : 'Watch this one.']]);
  await wait(1.1);
  if (!trial || trial.cls !== cls) return;
  const home = { x: t.x, z: t.z };
  if (id === 'cleave') {
    const p = near(ringPosts), dp = Math.hypot(t.x - p.x, t.z - p.z) || 1;
    await t.walkTo(p.x + ((t.x - p.x) / dp) * 1.6, p.z + ((t.z - p.z) / dp) * 1.6); // (a sword's length off the post, not on top of it)
    t.face(p.x, p.z);
    for (let k = 0; k < 2; k++) {
      t.play('slash', { speed: 1.2 });
      await wait(0.32);
      fx.arc(t.x, t.z, Math.atan2(p.z - t.z, p.x - t.x), 2.4, 1.6);
      hitAt(p);
      await wait(0.45);
    }
  } else if (id === 'skyfall') {
    const R = TRAINING.ring, from = { x: t.x, z: t.z };
    t.face(R.x, R.z);
    t.play('jump');
    sound.play('leap', t.x, t.z);
    const t0 = performance.now();
    await new Promise((done) => {
      const step = () => {
        const k = Math.min(1, (performance.now() - t0) / 800);
        t.place(from.x + (R.x - from.x) * k, from.z + (R.z - from.z) * k);
        t.group.position.y += Math.sin(k * Math.PI) * 3.2;
        if (k < 1) requestAnimationFrame(step); else done();
      };
      step();
    });
    fx.ring(R.x, R.z, 3.2, 0xffc860, 0.6); fx.puff(R.x, R.z); sound.play('slam', R.x, R.z);
    for (const p of ringPosts) if (Math.hypot(p.x - R.x, p.z - R.z) < 3.4) hitAt(p);
    await wait(0.8);
    t.walkTo(from.x, from.z);
  } else if (id === 'blood') {
    const p = near(ringPosts);
    t.face(p.x, p.z);
    // (1.5.16) the blade swept out at arm's length and the whole of him turning behind it, trailing the Whirl's arcs
    // (it was his standing pose, spun round stiff as a post)
    if (!t.armed) { t.draw(); await wait(0.5); }
    t.want = null; // (a turn still easing toward the post would fight the spin)
    t.freeze('ual_SlashB', 0.55); // (his arm out to the side at chest height, the blade level)
    sound.play('whirl', t.x, t.z);
    const t0 = performance.now(), f0 = t.facing;
    let arc = 0;
    await new Promise((done) => {
      const step = () => {
        const k = Math.min(1, (performance.now() - t0) / 1600);
        t.facing = f0 + (k < 0.1 ? k * k * 5 : k - 0.05) * 22; t.sync(); // (eases in)
        arc -= 1;
        if (arc <= 0) { arc = 4; cfx.slash(t.x, heightAt(t.x, t.z) + 0.95, t.z, Math.random() * Math.PI * 2, 3.0, 'spin', k > 0.5 ? 0xd0283a : 0x8ad0ff, 1); } // (mana, then blood)
        if (Math.random() < 0.08) fx.ring(t.x, t.z, 1.8, k > 0.5 ? 0xd0283a : 0x8ad0ff, 0.3);
        if (k < 1) requestAnimationFrame(step); else done();
      };
      step();
    });
    t.loop('idle');
    t.face(p.x, p.z);
  } else if (id === 'far') {
    const to = tg[2];
    t.face(to.x, to.z); t.play('shoot');
    await wait(0.45);
    sound.play('loose', t.x, t.z);
    await flyArrow(t, to, 0.5);
    hitAt(to);
  } else if (id === 'ricochet') {
    const first = tg[0], bounce = { x: t.x + (first.x - t.x) * 0.55, z: t.z + (first.z - t.z) * 0.55, y: 0.05 };
    t.face(first.x, first.z); t.play('shoot');
    await wait(0.45);
    sound.play('loose', t.x, t.z);
    await flyArrow(t, bounce, 0.18);
    fx.ring(bounce.x, bounce.z, 0.6, 0xfff4d8, 0.3); sound.play('stone', bounce.x, bounce.z);
    let at = bounce;
    for (const to of tg) { await flyArrow(at, to, 0.16); hitAt(to); at = { x: to.x, z: to.z, y: 1.2 }; }
  } else if (id === 'deadeye') {
    const to = tg[1];
    t.face(to.x, to.z); t.play('shoot', { hold: true });
    for (let k = 0; k < 5; k++) { fx.ring(t.x, t.z, 0.6 + k * 0.25, 0xffd24a, 0.35); await wait(0.28); } // (pouring mana in)
    sound.play('loose', t.x, t.z);
    await flyArrow(t, to, 0.22, { glow: true });
    fx.ring(to.x, to.z, 2.2, 0xffd24a, 0.6); hitAt(to); sound.play('crash', to.x, to.z);
    t.loop('idle');
  }
  // (1.5.15) and back where you can see them, out of the way of your own blows (Rowan stood on the post you were to hit)
  if (cls === 'warrior' && Math.hypot(t.x - home.x, t.z - home.z) > 0.5) t.walkTo(home.x, home.z);
  if (trial && trial.cls === cls) bark([[T.teacher, cls === 'warrior' ? 'Now you.' : 'Your turn.']]);
}
/** What happened, for the trial (hits on the posts, a Skyfall, blood paid, a Ricochet, a Deadeye loosed). */
function trialEvent(ev) {
  if (!trial || !isMe(ev.pid)) return;
  const id = TRIALS[trial.cls].steps[trial.at].id;
  const now = performance.now() / 1000;
  if (id === 'cleave' && ev.type === 'hit' && !ev.shot && ringIds.has(ev.id)) { if (++trial.n >= 6) stepDone(); else showQuest(); }
  else if (id === 'skyfall') {
    if (ev.type === 'slam') { trial.slamT = ev.t; trial.slamHit = new Set(); }
    else if (ev.type === 'hit' && ev.t === trial.slamT && ringIds.has(ev.id)) { trial.slamHit.add(ev.id); if (trial.slamHit.size >= 2) stepDone(); }
  } else if (id === 'blood' && ev.type === 'blood') stepDone();
  else if (id === 'far' && ev.type === 'hit' && ev.shot && ev.id === targetIds[2] && me.x < TRAINING.line.x + 3) stepDone();
  else if (id === 'ricochet') {
    if (ev.type === 'cast' && ev.skill === 'ricochet') { trial.ricoT = now; trial.ricoHit = new Set(); }
    else if (ev.type === 'hit' && ev.shot && now - trial.ricoT < 3 && targetIds.includes(ev.id)) { trial.ricoHit.add(ev.id); if (trial.ricoHit.size >= 3) stepDone(); }
  } else if (id === 'deadeye') {
    if (ev.type === 'cast' && ev.skill === 'loose') trial.looseT = ev.poured >= 30 ? now : -99;
    else if (ev.type === 'hit' && ev.shot && now - trial.looseT < 2.5 && targetIds.includes(ev.id)) stepDone();
  }
}
function showChoose() {
  if (story.trial !== 'choose') return;
  if (locked()) document.exitPointerLock();
  $('choose').classList.remove('hidden');
}
function choosePath(cls) {
  $('choose').classList.add('hidden');
  story.trial = null;
  story.path = cls;
  setStage('ambush');
  setTimeout(startAmbush, 2500);
  wear(cls, true);
  bark(cls === 'warrior' ? [['rowan', 'Ha! Knew it. Blood and iron, then.'], ['juni', 'Your loss. Come and shoot with me some time.']] : [['juni', 'Yes! Another one for the bow.'], ['rowan', 'Fine. Someone has to stand behind me.']]);
  toast('Quest complete: Choosing a Path', 'New quest: When It Counts');
  setTimeout(() => note('New: tricks for moving well (bunny hops, slides, wall kicks...). Press H to see them. All optional.'), 9000);
  showQuest();
  relock();
}
$('choose-warrior').addEventListener('click', () => choosePath('warrior'));
$('choose-archer').addEventListener('click', () => choosePath('archer'));
// (0.99.29) and from the keyboard (the mouse is the camera's until Alt is held: not everyone knows)
addEventListener('keydown', (e) => {
  if ($('choose').classList.contains('hidden')) return;
  if (e.code === 'Digit1' || e.code === 'Numpad1') { e.preventDefault(); e.stopImmediatePropagation(); choosePath('warrior'); }
  else if (e.code === 'Digit2' || e.code === 'Numpad2') { e.preventDefault(); e.stopImmediatePropagation(); choosePath('archer'); }
}, true);
// ---- (0.99.24) things you can do with F (the keepsake, the chores): the nearest in reach is shown
const uses = new Set();
function nearestUse() {
  if (cutscene.active || me.dead) return null;
  let best = null, bd = Infinity;
  if (nearKeepsake()) return { label: 'Pick it up', fn: takeKeepsake };
  // (1.0) the Guild's board, once its bounties are open (unless a scene here wants the glass)
  if (SIDE_QUESTS.bounty.opens(story) && story.stage !== 'crystal' && Math.hypot(me.x - BOARD_AT.x, me.z - BOARD_AT.z) < 3) best = { label: story.bounty && story.bounty.got >= story.bounty.n ? 'Hand in your bounty' : 'The Guild\'s board (bounties)', fn: openBoard }, bd = Math.hypot(me.x - BOARD_AT.x, me.z - BOARD_AT.z);
  // (1.1) the Ash Rift
  if (farmOpen() && !ashRift && !['tower', 'wards'].includes(story.stage)) { const d = Math.hypot(me.x - RIFT_AT.x, me.z - RIFT_AT.z); if (d < 4 && d < bd) { best = { label: 'Open the Ash Rift', fn: openRiftPick }; bd = d; } }
  // (1.5) the tear the hero came through: once he has a path (and not while Vesper waits there), the way back to the
  // Verge in the other world
  if (farmOpen() && !['hunt', 'tower', 'wards'].includes(story.stage) && Math.hypot(me.x - TEAR.x, me.z - TEAR.z) < 3.4) best = { label: 'Remember: before the crack (a flashback)', fn: backThroughTear };
  // (1.5.9) of what is in reach, what you are looking at wins: the Hounds stand close together, and the nearest was
  // often not the one you faced (F by Juni talked to Sorrel). Each in reach counts its distance and, a metre and a
  // bit per radian, how far it is off the way the camera looks.
  const look = facing();
  for (const u of [...uses, ...taleUses(), ...loreUses, ...drillUse(), ...runUse(), ...shrineUse()]) {
    const at = typeof u.at === 'function' ? u.at() : u.at;
    if (!at) continue;
    const d = Math.hypot(me.x - at.x, me.z - at.z);
    if (d >= (u.r || 2.2) || (u.when && !u.when())) continue;
    const off = d < 0.4 ? 0 : Math.abs(wrapA(Math.atan2(at.x - me.x, -(at.z - me.z)) - look));
    const score = d + off * 1.2;
    if (score < bd) { bd = score; best = u; }
  }
  return best;
}

Actor.land = world.land; // (0.99.25) people in the story keep out of houses, walls and trees
Actor.eye = view.camera.position; // (1.5.2) far from it, no shadow

// ---- (1.5.1) Tales: Lacuna's side quests (tales.js says what they are; here they are run). One tale is tracked at a
// time (the last one started): its goal in the side tracker, its place on the compass in blue. Givers with a tale for
// you wear a ! over their heads.
const taleCast = {}; // people only a tale has about (Dace, Wren): made and put away here
const taleGlints = new Map(); // `${id}:${k}` -> the glint of a thing to pick
function taleAt(id) { const t = story.tales && story.tales[id]; return t ? t.at : null; }
function taleDone(id) { return !!(story.talesDone && story.talesDone[id]); }
/** A tale on offer: open in the story, not begun, not done, and its giver about. */
function taleOffered(id) { return taleAt(id) === null && !taleDone(id) && TALES[id].opens(story) && !!taleWho(TALES[id].giver); }
function taleTracked() { const id = story.taleTrack; return id && TALES[id] && taleAt(id) !== null ? id : TALE_IDS.find((k) => taleAt(k) !== null) || null; }
/** Whoever is called `who`: one of the Company, or one a tale has standing about. */
function taleWho(who) { return company[who] || taleCast[who] || null; }
function taleGoal(id) {
  const T = TALES[id], st = story.tales[id], step = T.steps[st.at];
  if (!step) return '';
  return step.kind === 'gather' ? `${step.text}: ${(st.got || []).length}/${step.n}` : step.kind === 'hunt' ? `${step.text}: ${st.n || 0}/${step.n}` : step.text;
}
/** Where a tale's people stand now (by its step), and who is needed: the rest are put away. */
function taleRefresh() {
  const want = new Set();
  for (const id of TALE_IDS) {
    if (taleDone(id) || !TALES[id].opens(story)) continue;
    const T = TALES[id], k = taleAt(id) ?? 0;
    for (const [who, spots] of Object.entries(T.cast || {})) {
      const sp = spots.find((c) => k >= c.from && k <= c.to);
      if (!sp) continue;
      want.add(who);
      let a = company[who] || taleCast[who];
      if (!a) a = taleCast[who] = new Actor(view.scene, who, { beastMesh: () => new THREE.Group() });
      if (company[who]) a.away = true; // (the Company's own: held there, not following)
      a.place(sp.x, sp.z);
      if (sp.face === 'out') a.face(sp.x + Math.cos(SASH_DOOR.a), sp.z + Math.sin(SASH_DOOR.a));
      else if (sp.face === 'stone') a.face(ILSE_STONE.x, ILSE_STONE.z);
      else if (sp.face === 'roof') a.face(KITE_AT.x, KITE_AT.z);
      else if (sp.face === 'plaza') a.face(TOWN.x, TOWN.z);
      else if (sp.face === 'shrine') a.face(136, 89);
      a.loop(sp.loop || 'idle');
    }
  }
  // (1.5.2) after her first contract, Thessaly keeps her place by the tavern: the unwritten contracts are hers
  if (taleDone('cairn') && STAGE_AT_LEAST(story, 'act2') && !want.has('thessaly')) {
    want.add('thessaly');
    let a = taleCast.thessaly;
    if (!a) { a = taleCast.thessaly = new Actor(view.scene, 'thessaly', { beastMesh: () => new THREE.Group() }); }
    a.place(THESSALY_AT.x, THESSALY_AT.z); a.face(TOWN.x, TOWN.z); a.loop('idle');
  }
  // (1.5.4) and after a tale, its people stay where it left them (Benno at his gate, Hesta at her shrine, Pell by
  // the cooper's), unless another tale has them elsewhere
  for (const id of TALE_IDS) {
    if (!taleDone(id)) continue;
    for (const [who, sp] of Object.entries(TALES[id].after || {})) {
      if (want.has(who) || company[who]) continue;
      want.add(who);
      let a = taleCast[who];
      if (!a) a = taleCast[who] = new Actor(view.scene, who, { beastMesh: () => new THREE.Group() });
      a.place(sp.x, sp.z);
      if (sp.face === 'plaza') a.face(TOWN.x, TOWN.z); else if (sp.face === 'shrine') a.face(136, 89); else if (sp.face === 'out') a.face(sp.x + Math.cos(SASH_DOOR.a), sp.z + Math.sin(SASH_DOOR.a));
      a.loop(sp.loop || 'idle');
    }
  }
  for (const who of Object.keys(taleCast)) if (!want.has(who)) { taleCast[who].remove(); delete taleCast[who]; }
  for (const who of Object.keys(company)) if (company[who] && company[who].away && !want.has(who)) company[who].away = false;
  // the glints of what there is to pick, for the tales at a gathering step
  const glints = new Set();
  for (const id of TALE_IDS) {
    const k = taleAt(id);
    const step = k !== null && TALES[id].steps[k];
    if (!step || step.kind !== 'gather') continue;
    const got = new Set(story.tales[id].got || []);
    step.spots.forEach((p, i) => { if (got.has(i)) return; const key = `${id}:${i}`; glints.add(key); if (!taleGlints.has(key)) taleGlints.set(key, glint(p.x, p.z, 0.36, step.look)); });
  }
  for (const [key, m] of taleGlints) if (!glints.has(key)) { view.scene.remove(m); taleGlints.delete(key); }
  stoneShow();
  kiteShow();
  duchessShow();
  frostShow();
  cairnLit(!taleDone('cairn') && (taleAt('cairn') ?? 0) <= 2); // (spent once touched)
  showQuest();
}
// ---- (1.5.4) Duchess, Old Benno's goat (the tale 'Will Not Come When Called'): out in the east meadow, eating, until
// she is shown purple clover and led home; then by his gate for good, tied to a stake (and still eating). Built here
// from boxes, as the props are: grey, one horn chipped, a beard. She follows at her own pace: she stops to nibble now
// and then, and if you run too far ahead she finds something to eat and waits for you to come back.
let goat = null, goatStake = null;
const BY_BENNO = { x: BENNO_AT.x + 1.3, z: BENNO_AT.z - 0.9 };
function goatMake() {
  const M = (c) => new THREE.MeshLambertMaterial({ color: c, flatShading: true });
  const coat = M(0xd2cdc2), dark = M(0x8c867c), horn = M(0x6a5a46), hoof = M(0x3a342e), black = M(0x161616);
  const box = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; return o; };
  const g = new THREE.Group(), body = new THREE.Group();
  g.add(body);
  body.add(box(0.34, 0.36, 0.76, coat, 0, 0.56, 0));
  body.add(box(0.3, 0.1, 0.6, dark, 0, 0.39, 0)); // (her belly, darker)
  const tail = box(0.06, 0.14, 0.05, coat, 0, 0.76, -0.39); tail.rotation.x = -0.6; body.add(tail);
  // the head on its neck, turned at the neck's foot (down to graze)
  const neck = new THREE.Group();
  neck.position.set(0, 0.66, 0.3);
  const n1 = box(0.15, 0.32, 0.15, coat, 0, 0.13, 0.05); n1.rotation.x = 0.35; neck.add(n1);
  neck.add(box(0.2, 0.2, 0.28, coat, 0, 0.3, 0.17));
  neck.add(box(0.15, 0.13, 0.12, dark, 0, 0.26, 0.34));
  for (const sd of [-1, 1]) {
    const hn = new THREE.Mesh(new THREE.ConeGeometry(0.035, sd < 0 ? 0.12 : 0.22, 5), horn); // (the left one chipped)
    hn.position.set(sd * 0.06, sd < 0 ? 0.44 : 0.48, 0.1); hn.rotation.x = -0.75; neck.add(hn);
    const ear = box(0.13, 0.035, 0.07, coat, sd * 0.14, 0.33, 0.12); ear.rotation.z = sd * 0.45; neck.add(ear);
    neck.add(box(0.03, 0.03, 0.02, black, sd * 0.1, 0.33, 0.25));
  }
  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.13, 4), dark);
  beard.position.set(0, 0.13, 0.33); beard.rotation.x = Math.PI; neck.add(beard);
  body.add(neck);
  // the legs, each swung from the hip
  const legs = [];
  for (const [lx, lz] of [[-0.11, 0.27], [0.11, 0.27], [-0.11, -0.27], [0.11, -0.27]]) {
    const L = new THREE.Group();
    L.position.set(lx, 0.42, lz);
    L.add(box(0.08, 0.38, 0.08, coat, 0, -0.19, 0));
    L.add(box(0.09, 0.05, 0.1, hoof, 0, -0.395, 0.005));
    body.add(L);
    legs.push(L);
  }
  return { g, body, neck, legs, x: 0, z: 0, a: 0, phase: 0, amp: 0, graze: 0, nib: 8, wan: 0, wx: 0, wz: 0, follow: false, wait: false };
}
function duchessShow() {
  const k = taleAt('duchess');
  const want = taleDone('duchess') || k !== null || TALES.duchess.opens(story);
  if (!want) { if (goat) { view.scene.remove(goat.g); goat = null; } return; }
  if (!goat) {
    goat = goatMake();
    const p = taleDone('duchess') || k === 3 ? GOAT_HOME : DUCHESS_AT;
    goat.x = p.x; goat.z = p.z; goat.wx = p.x; goat.wz = p.z; goat.a = Math.PI * 0.7;
    view.scene.add(goat.g);
  }
  if (k !== 2) goat.follow = false;
  // home: the stake she is tied to (and a rope to her)
  const home = taleDone('duchess') || k === 3;
  if (home && !goatStake) {
    goatStake = new THREE.Group();
    const wood = new THREE.MeshLambertMaterial({ color: 0x6a4a30, flatShading: true });
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.75, 6), wood);
    post.position.y = 0.37; post.castShadow = true; goatStake.add(post);
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 4).translate(0, 0.5, 0).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0xb8a070 }));
    goatStake.userData.rope = rope;
    view.scene.add(rope);
    goatStake.position.set(GOAT_HOME.x, heightAt(GOAT_HOME.x, GOAT_HOME.z), GOAT_HOME.z);
    view.scene.add(goatStake);
  }
}
function goatSnub() {
  sound.play('bleat', goat.x, goat.z, { n: 1 });
  goat.a += Math.PI; // (she turns her back)
  goat.graze = 2.5;
  note(taleAt('duchess') === null ? 'The goat looks at you for a long moment, then turns round and goes on eating.' : 'Duchess will not come when called. (It says so on the sign.)');
}
function goatLead() {
  sound.play('bleat', goat.x, goat.z);
  goat.follow = true; goat.wait = false; goat.graze = 0; goat.nib = 9;
  note('Duchess sniffs the clover, considers you for a long moment, and follows. At her own pace.');
  showQuest();
}
function duchessTick(dt) {
  if (!goat) return;
  const k = taleAt('duchess');
  let tx = null, tz = null, speed = 0;
  if (goat.follow && !cutscene.active) {
    const d = Math.hypot(me.x - goat.x, me.z - goat.z);
    if (goat.wait) { if (d < 9) goat.wait = false; }
    else if (d > 24) { goat.wait = true; note('Duchess has found something to eat. Go back for her.'); }
    if (!goat.wait) {
      if ((goat.nib -= dt) <= 0 && d < 14) { goat.graze = 2.2; goat.nib = 12 + Math.random() * 14; floatWord(goat.x, goat.z, 'munch'); if (Math.random() < 0.4) sound.play('bleat', goat.x, goat.z, { n: 1 }); }
      if (goat.graze <= 0 && d > 2.4) { tx = me.x; tz = me.z; speed = Math.min(9.5, 1.4 + (d - 2.4) * 1.3); }
    }
    if (Math.hypot(goat.x - GOAT_HOME.x, goat.z - GOAT_HOME.z) < TALES.duchess.steps[2].r) {
      goat.follow = false; goat.wan = 0;
      note('Duchess is home. She is already eating something.');
      taleNext('duchess');
      return;
    }
  } else if (!goat.follow) {
    // where she is, wandering a little and grazing mostly
    // (home but not yet told: by Benno, eating his coat, in the shot as he speaks)
    const home = taleDone('duchess') ? GOAT_HOME : k === 3 ? BY_BENNO : DUCHESS_AT, tied = home !== DUCHESS_AT;
    if (Math.hypot(goat.x - home.x, goat.z - home.z) > 30) { goat.x = home.x; goat.z = home.z; } // (a reload mid-lead: back to her place)
    if ((goat.wan -= dt) <= 0) {
      goat.wan = 4 + Math.random() * 7;
      const r = tied ? 0.5 + Math.random() * 0.7 : Math.random() * 4, a = Math.random() * Math.PI * 2;
      goat.wx = home.x + Math.cos(a) * r; goat.wz = home.z + Math.sin(a) * r;
      goat.graze = Math.random() < 0.65 ? 2.5 + Math.random() * 3.5 : 0;
    }
    // (1.5.12) at home, tied, she knows you: come near and she comes to the end of her rope, and says so (once a visit)
    const dm = Math.hypot(me.x - home.x, me.z - home.z);
    if (taleDone('duchess') && home === GOAT_HOME && dm < 6 && !cutscene.active) {
      const reach = Math.min(1.3, dm - 0.8), a = Math.atan2(me.z - home.z, me.x - home.x);
      if (reach > 0.2) { goat.wx = home.x + Math.cos(a) * reach; goat.wz = home.z + Math.sin(a) * reach; goat.graze = Math.min(goat.graze, 0); goat.wan = 2; }
      if (!goat.greeted) { goat.greeted = true; sound.play('bleat', goat.x, goat.z); floatWord(goat.x, goat.z, 'meh!'); }
    } else if (dm > 14) goat.greeted = false;
    if (goat.graze <= 0 && Math.hypot(goat.wx - goat.x, goat.wz - goat.z) > 0.25) { tx = goat.wx; tz = goat.wz; speed = 1.0; }
  }
  goat.graze -= dt;
  if (tx !== null) {
    goat.a += wrapA(Math.atan2(tx - goat.x, tz - goat.z) - goat.a) * Math.min(1, dt * 6);
    goat.x += Math.sin(goat.a) * speed * dt;
    goat.z += Math.cos(goat.a) * speed * dt;
    world.land.pushOut(goat, 0.4);
  }
  // how she looks: legs swung in diagonal pairs as she walks, the head down to graze, a little bob
  const y = heightAt(goat.x, goat.z);
  goat.g.position.set(goat.x, y, goat.z);
  goat.g.rotation.y = goat.a;
  goat.amp += ((speed > 0 ? Math.min(0.65, 0.3 + speed * 0.06) : 0) - goat.amp) * Math.min(1, dt * 8);
  goat.phase += dt * (3 + speed * 1.9);
  goat.legs.forEach((L, i) => { L.rotation.x = Math.sin(goat.phase + (i === 0 || i === 3 ? 0 : Math.PI)) * goat.amp; });
  goat.body.position.y = Math.abs(Math.sin(goat.phase)) * goat.amp * 0.05;
  const head = goat.graze > 0 && speed === 0 ? 1.05 + Math.sin(goat.phase * 2.2) * 0.06 : speed > 3 ? 0.18 : 0;
  goat.neck.rotation.x += (head - goat.neck.rotation.x) * Math.min(1, dt * 5);
  if (goatStake) {
    const rope = goatStake.userData.rope, tied = taleDone('duchess') && Math.hypot(goat.x - GOAT_HOME.x, goat.z - GOAT_HOME.z) < 2.2;
    rope.visible = tied && !goat.follow;
    if (rope.visible) {
      const sx = GOAT_HOME.x, sz = GOAT_HOME.z, sy = heightAt(sx, sz) + 0.62, nx = goat.x + Math.sin(goat.a) * 0.32, nz = goat.z + Math.cos(goat.a) * 0.32, ny = y + 0.66;
      rope.position.set(sx, sy, sz);
      rope.lookAt(nx, ny, nz);
      rope.scale.z = Math.hypot(nx - sx, ny - sy, nz - sz);
    }
  }
}
// (1.5.7) the frostbells themselves, growing where the tales say (they were only ever glints): little pale bells on
// thin stems in clumps round the hollow; rimed white once Wren has let her frost go there
let frostbells = null;
{
  // a stem that bends over at the top, a bell hanging from the bend, two leaves at its foot
  const stem = new THREE.CylinderGeometry(0.016, 0.02, 0.32, 4).translate(0, 0.16, 0);
  const bend = new THREE.CylinderGeometry(0.014, 0.016, 0.14, 4).translate(0, 0.07, 0).rotateZ(-1.1).translate(0, 0.31, 0);
  const bell = new THREE.ConeGeometry(0.085, 0.12, 7, 1, true).translate(0, -0.02, 0).translate(0.12, 0.31, 0);
  const leaf = new THREE.BoxGeometry(0.05, 0.16, 0.008).translate(0, 0.08, 0);
  const stemM = new THREE.MeshLambertMaterial({ color: 0x4f7a5a, flatShading: true });
  const bellM = new THREE.MeshLambertMaterial({ color: 0xcfe6fa, flatShading: true, side: THREE.DoubleSide, emissive: 0x283848 });
  const g = new THREE.Group(), greens = [], bells = [];
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const clumps = [...FROST_AT, { x: FROST_MEET.x + 2.5, z: FROST_MEET.z + 1.5 }, { x: FROST_MEET.x - 2.6, z: FROST_MEET.z + 2.2 }, { x: FROST_MEET.x + 0.5, z: FROST_MEET.z - 3 }];
  for (const c of clumps) {
    for (let i = 0; i < 9; i++) {
      const a = rnd() * 6.283, r = 0.2 + rnd() * 1.1, x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r;
      if (world.land.near(x, z, 0.4).some((o) => o.kind !== 'water' && Math.hypot(o.x - x, o.z - z) < (o.r || 0.5) + 0.2)) continue;
      // (merged into two meshes, green and bells: fifty-odd flowers of five parts each were 270 draws)
      const m = new THREE.Matrix4().compose(new THREE.Vector3(x, heightAt(x, z), z), new THREE.Quaternion().setFromEuler(new THREE.Euler((rnd() - 0.5) * 0.4, rnd() * 6.283, (rnd() - 0.5) * 0.4)), new THREE.Vector3().setScalar(0.8 + rnd() * 0.6));
      greens.push(stem.clone().applyMatrix4(m), bend.clone().applyMatrix4(m));
      for (const sd of [-1, 1]) greens.push(leaf.clone().applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, sd * 0.6, sd * 0.5))).applyMatrix4(m));
      bells.push(bell.clone().applyMatrix4(m));
    }
  }
  g.add(new THREE.Mesh(mergeGeometries(greens), stemM), new THREE.Mesh(mergeGeometries(bells), bellM));
  view.scene.add(g);
  frostbells = { g, bellM };
}
// (1.5.7) a patch of something growing: `per` plants round each spot (off anything solid), each made of parts
// [geometry, material key], all merged into one mesh per material
function plantPatch(spots, per, spread, mats, plant, seed0) {
  let seed = seed0;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const geos = {};
  for (const c of spots) for (let i = 0; i < per; i++) {
    const a = rnd() * 6.283, r = 0.15 + rnd() * spread, x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r;
    if (world.land.near(x, z, 0.4).some((o) => o.kind !== 'water' && Math.hypot(o.x - x, o.z - z) < (o.r || 0.5) + 0.2)) continue;
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, heightAt(x, z), z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rnd() * 6.283, 0)), new THREE.Vector3().setScalar(0.8 + rnd() * 0.5));
    for (const [geo, k] of plant(rnd)) (geos[k] || (geos[k] = [])).push(geo.applyMatrix4(m));
  }
  const g = new THREE.Group();
  for (const [k, list] of Object.entries(geos)) g.add(new THREE.Mesh(mergeGeometries(list), mats[k]));
  view.scene.add(g);
  return g;
}
// silverleaf past the north gate (Ilse's herb: one for the cut, one for the fever, one for luck): low rosettes of
// pale, silvery leaves
plantPatch(HERBS, 5, 0.9, { leaf: new THREE.MeshLambertMaterial({ color: 0xb4c8b8, flatShading: true, side: THREE.DoubleSide, emissive: 0x1a2420 }) }, (rnd) => {
  const out = [];
  for (let k = 0; k < 6; k++) out.push([new THREE.PlaneGeometry(0.07, 0.22).translate(0, 0.11, 0).rotateX(-0.9 - rnd() * 0.3).rotateY((k / 6) * 6.283), 'leaf']);
  return out;
}, 11);
// Benno's purple clover, past his wall: low leaves and round purple heads
plantPatch(CLOVER_AT, 10, 1.4, { leaf: new THREE.MeshLambertMaterial({ color: 0x4f8a4a, flatShading: true }), head: new THREE.MeshLambertMaterial({ color: 0xa35ad0, flatShading: true, emissive: 0x2a1036 }) }, (rnd) => {
  const out = [];
  for (let k = 0; k < 3; k++) out.push([new THREE.CircleGeometry(0.05, 5).rotateX(-Math.PI / 2).translate(Math.cos(k * 2.1) * 0.06, 0.06 + rnd() * 0.03, Math.sin(k * 2.1) * 0.06), 'leaf']);
  out.push([new THREE.CylinderGeometry(0.008, 0.008, 0.16, 3).translate(0, 0.08, 0), 'leaf']);
  out.push([new THREE.IcosahedronGeometry(0.045, 0).translate(0, 0.18, 0), 'head']);
  return out;
}, 23);
// (1.5.6) where Wren let her frost go (Cold Hands): the hollow white with it, in curling lines, from then on
let frostPatch = null;
function frostShow() {
  const want = taleDone('frost') || (taleAt('frost') ?? 0) >= 2;
  if (want && !frostPatch) {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    const r = g.createRadialGradient(128, 128, 10, 128, 128, 126);
    r.addColorStop(0, 'rgba(240,248,255,0.85)'); r.addColorStop(0.6, 'rgba(225,240,255,0.55)'); r.addColorStop(1, 'rgba(225,240,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 256, 256);
    // the frost's feathers: curling lines out from the middle
    g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 2;
    for (let k = 0; k < 14; k++) {
      let a = (k / 14) * Math.PI * 2, x = 128, y = 128;
      g.beginPath(); g.moveTo(x, y);
      for (let i = 0; i < 18; i++) { a += Math.sin(k * 1.7 + i * 0.5) * 0.22; x += Math.cos(a) * 6; y += Math.sin(a) * 6; g.lineTo(x, y); if (i % 4 === 2) { g.moveTo(x, y); g.lineTo(x + Math.cos(a + 0.9) * 8, y + Math.sin(a + 0.9) * 8); g.moveTo(x, y); } }
      g.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    frostPatch = new THREE.Mesh(new THREE.CircleGeometry(5, 40).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    // laid over the ground's rise and fall (a flat disc floats over hollows and sinks into humps)
    const pos = frostPatch.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setY(i, heightAt(FROST_MEET.x + pos.getX(i), FROST_MEET.z + pos.getZ(i)) - heightAt(FROST_MEET.x, FROST_MEET.z) + 0.04);
    frostPatch.position.set(FROST_MEET.x, heightAt(FROST_MEET.x, FROST_MEET.z), FROST_MEET.z);
    view.scene.add(frostPatch);
  }
  if (!want && frostPatch) { view.scene.remove(frostPatch); frostPatch = null; }
  if (frostbells) { frostbells.bellM.color.setHex(want ? 0xf4faff : 0xcfe6fa); frostbells.bellM.emissive.setHex(want ? 0x405868 : 0x283848); }
}
// (1.5.1) Pell's kite, caught on the cooper's roof (until it is freed): a red and yellow diamond and its tail
let kite = null;
function kiteMesh() {
  const g = new THREE.Group();
  const sail = new THREE.Shape([new THREE.Vector2(0, 0.55), new THREE.Vector2(0.36, 0), new THREE.Vector2(0, -0.75), new THREE.Vector2(-0.36, 0)]);
  g.add(new THREE.Mesh(new THREE.ShapeGeometry(sail), new THREE.MeshLambertMaterial({ color: 0xd8473a, side: THREE.DoubleSide })));
  const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 1.3), new THREE.MeshLambertMaterial({ color: 0xf2c94c, side: THREE.DoubleSide }));
  stripe.position.y = -0.1; stripe.position.z = 0.005; g.add(stripe);
  const tail = [];
  for (let i = 0; i < 5; i++) { const bow = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.08), new THREE.MeshLambertMaterial({ color: i % 2 ? 0xf2c94c : 0x3a7ad8, side: THREE.DoubleSide })); bow.position.set(0.05 * Math.sin(i * 1.7), -0.85 - i * 0.2, 0.01); g.add(bow); tail.push(bow); }
  g.userData.tail = tail;
  return g;
}
// (1.5.4) and once it is his again, Pell flies it: high over the street toward the plaza, on a long string
let kiteUp = null;
function kiteUpTick(dt) {
  const p = taleDone('kite') ? taleCast.pell : null;
  if (!p || !p.group) { if (kiteUp) kiteUp.g.visible = kiteUp.line.visible = false; return; }
  if (!kiteUp) {
    const g = kiteMesh(), geo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(10 * 3), 3));
    const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xf4f0e6 }));
    line.frustumCulled = false;
    view.scene.add(g, line);
    kiteUp = { g, line, t: Math.random() * 10 };
  }
  const K = kiteUp, t = (K.t += dt);
  K.g.visible = K.line.visible = Math.hypot(p.x - me.x, p.z - me.z) < 90;
  if (!K.g.visible) return;
  const a = Math.atan2(TOWN.z - p.z, TOWN.x - p.x), gy = heightAt(p.x, p.z);
  const sway = Math.sin(t * 0.6) * 1.4 + Math.sin(t * 1.7) * 0.3;
  const kx = p.x + Math.cos(a) * 6.5 - Math.sin(a) * sway, kz = p.z + Math.sin(a) * 6.5 + Math.cos(a) * sway, ky = gy + 8 + Math.sin(t * 1.1) * 0.6;
  K.g.position.set(kx, ky, kz);
  K.g.lookAt(p.x, gy + 0.8, p.z);
  K.g.rotateZ(Math.sin(t * 2.1) * 0.25);
  K.g.userData.tail.forEach((b, i) => { b.position.x = Math.sin(t * 4 - i * 0.9) * 0.06 * (i + 1); });
  // the string, sagging a little from his hands to it
  const hx = p.x + Math.cos(a) * 0.25, hz = p.z + Math.sin(a) * 0.25, hy = gy + 0.75, arr = K.line.geometry.attributes.position.array;
  for (let i = 0; i < 10; i++) {
    const u = i / 9;
    arr[i * 3] = hx + (kx - hx) * u; arr[i * 3 + 1] = hy + (ky - hy) * u - Math.sin(u * Math.PI) * 0.9; arr[i * 3 + 2] = hz + (kz - hz) * u;
  }
  K.line.geometry.attributes.position.needsUpdate = true;
}
function kiteShow() {
  const want = !taleDone('kite') && TALES.kite.opens(story) && (taleAt('kite') ?? 0) <= 1;
  if (want && !kite) {
    kite = kiteMesh();
    const H = world.land.houses.find((h) => Math.hypot(h.x - KITE_AT.x, h.z - KITE_AT.z) < 0.1) || KITE_AT.house; // (the land's own: it has the roof's real shape)
    const y = (topAt(H, H.x, H.z) ?? 3.5) + 0.15;
    kite.position.set(H.x, y, H.z);
    kite.rotation.set(-1.05, H.rot, 0.3); // tipped over the ridge
    view.scene.add(kite);
  }
  if (!want && kite) { view.scene.remove(kite); kite = null; }
}
/** The kite, freed: off it goes on the wind, round and down to Pell. */
function kiteFly() {
  if (!kite) return;
  const k = kite, from = k.position.clone(), p = taleWho('pell'), to = p ? new THREE.Vector3(p.x, heightAt(p.x, p.z) + 1.6, p.z) : from;
  kite = null;
  let t = 0;
  const step = () => {
    t += 1 / 60;
    const u = Math.min(1, t / 1.6);
    k.position.lerpVectors(from, to, u).add(new THREE.Vector3(0, Math.sin(u * Math.PI) * 3, 0));
    k.rotation.z = Math.sin(t * 7) * 0.4;
    if (u < 1) requestAnimationFrame(step); else view.scene.remove(k);
  };
  step();
  toast('Got it!', 'Now take it back to Pell');
}
/** What a tale lets you do here (for nearestUse): talk to someone, pick something. */
function taleUses() {
  const out = [];
  if (cutscene.active) return out;
  // (1.5.2) the unwritten contracts: Thessaly's offer, and the mark itself once its beasts are settled
  if (taleDone('cairn') && taleCast.thessaly) { const th = taleCast.thessaly; out.push({ at: () => th, r: 2.6, label: unw() ? 'Thessaly (the contract)' : 'Talk to Thessaly (an unwritten contract)', fn: unwrittenTalk }); }
  const U = unw();
  if (U && U.at === 1) { const m = MARKS.find((q) => q.id === U.id); out.push({ at: m.at, r: 2.6, label: 'Break the mark', fn: unwrittenBreak }); }
  // (1.5.4) the people a tale left behind: a word, in turn (some only once another tale is done)
  const asked = new Set();
  for (const id of TALE_IDS) {
    if (!taleDone(id)) continue;
    for (const [who, sp] of Object.entries(TALES[id].after || {})) {
      const a = taleWho(who); // (the tale's own, or one of the story's people already standing there: Odile at her door)
      if (!a || asked.has(who)) continue;
      asked.add(who);
      out.push({ at: () => a, r: 2.4, label: `Talk to ${CAST[who].name}`, fn: () => afterWord(who, sp.lines), when: () => !taleNeeds(who) });
    }
  }
  // (1.5.4) Duchess before anyone has asked you to fetch her: she does what the sign says
  if (goat && !goat.follow && taleAt('duchess') === null && !taleDone('duchess')) out.push({ at: () => goat, r: 2.8, label: 'Call the goat', fn: goatSnub });
  // (1.5.4) someone a begun tale needs now: that comes first, and a tale of their own waits until it is done
  const busy = new Set();
  for (const id of TALE_IDS) { const k = taleAt(id); const st = k !== null && !taleDone(id) && TALES[id].steps[k]; if (st && st.kind === 'talk') busy.add(st.who); }
  for (const id of TALE_IDS) {
    const T = TALES[id];
    if (taleDone(id)) continue;
    const k = taleAt(id);
    if (k === null) {
      if (!taleOffered(id) || busy.has(T.giver)) continue;
      const g = taleWho(T.giver);
      out.push({ at: () => g, r: 2.6, label: T.steps[0].label || `Talk to ${CAST[T.giver].name}`, fn: () => taleStep(id) });
      continue;
    }
    const step = T.steps[k];
    if (step.kind === 'talk') { const a = taleWho(step.who); if (a) out.push({ at: () => a, r: 2.6, label: step.label, fn: () => taleStep(id) }); }
    // (1.5.4) Duchess: show her the clover and she follows (until then, calling her does what the sign says)
    if (id === 'duchess' && goat && !goat.follow && (step.kind === 'lead' || step.kind === 'gather')) out.push({ at: () => goat, r: 2.8, label: step.kind === 'lead' ? step.label : 'Call Duchess', fn: step.kind === 'lead' ? goatLead : goatSnub });
    // (up on a roof, by the thing to reach: high enough off the ground there)
    if (step.kind === 'reach' && Math.hypot(me.x - step.at.x, me.z - step.at.z) < step.r && me.y - heightAt(me.x, me.z) >= step.up) out.push({ at: me, r: 99, label: step.label, fn: () => { kiteFly(); taleNext(id); } });
    if (step.kind === 'gather') {
      const got = new Set(story.tales[id].got || []);
      step.spots.forEach((p, i) => { if (!got.has(i)) out.push({ at: p, r: 1.9, label: step.label, fn: () => taleGather(id, i) }); });
    }
  }
  return out;
}
/** Whether a tale on offer or under way wants `who` for its next word (then that comes first). */
function taleNeeds(who) {
  return TALE_IDS.some((id) => { const k = taleAt(id); if (taleDone(id)) return false; if (k === null) return taleOffered(id) && TALES[id].giver === who; const st = TALES[id].steps[k]; return st && st.kind === 'talk' && st.who === who; });
}
const afterSaid = {};
function afterWord(who, lines) {
  const can = lines.map((l) => (Array.isArray(l) ? l : taleDone(l.tale) ? l.say : null)).filter(Boolean);
  // the newest thing they have to say first (once), then round the rest
  const fresh = lines.filter((l) => !Array.isArray(l) && taleDone(l.tale)).map((l) => l.say);
  const n = afterSaid[who] = (afterSaid[who] ?? -1) + 1;
  const say = n === 0 && fresh.length ? fresh[fresh.length - 1] : can[n % can.length];
  sound.play('ui');
  const a = taleWho(who);
  if (a) a.face(me.x, me.z);
  barks.length = 0; barkT = 0; // (a word to them: now, not after whatever was being said)
  bark(say);
}
// ---- (1.5.14) Bug reports (B). The moment something looks wrong: the frame as it is (taken first, before anything
// moves), a note if you like, and everything needed to see it again: the scene and its line, where everyone stands
// and what they are doing, the camera, the last errors, your save. One file, saved to your Downloads.
const errLog = [];
addEventListener('error', (e) => { errLog.push(`${new Date().toISOString().slice(11, 19)} ${e.message} @ ${(e.filename || '').split('/').pop()}:${e.lineno}`); if (errLog.length > 20) errLog.shift(); });
addEventListener('unhandledrejection', (e) => { errLog.push(`${new Date().toISOString().slice(11, 19)} (promise) ${e.reason && (e.reason.message || e.reason)}`); if (errLog.length > 20) errLog.shift(); });
let bugDraft = null;
function bugSnapshot() {
  view.render();
  const shot = view.renderer.domElement.toDataURL('image/jpeg', 0.82); // (right after a render: the frame as drawn)
  const r2 = (v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v);
  const who = (id, a) => a && { id, x: r2(a.x), z: r2(a.z), facing: r2(a.facing), visible: a.group ? a.group.visible !== false : null, loop: a.loopName || a.cur || null, away: !!a.away };
  const cast = [];
  for (const [id, a] of cutscene.actors || []) cast.push(who(id, a));
  const cam = view.camera.position, dir = new THREE.Vector3(); view.camera.getWorldDirection(dir);
  const txt = (id) => { const el = $(id); return el && !el.classList.contains('hidden') ? el.textContent.trim() : ''; };
  return {
    version: typeof __VERSION__ !== 'undefined' ? __VERSION__ : '', at: new Date().toISOString(), screen: [innerWidth, innerHeight],
    shot,
    where: { x: r2(me.x), z: r2(me.z), y: r2(me.y), ground: r2(heightAt(me.x, me.z)), facing: r2(me.facing), cls: me.cls, level: me.level, hp: r2(me.hp), dead: !!me.dead, move: hero.anim && hero.anim.move, lie: !!(hero.anim && hero.anim.lie) },
    camera: { at: [r2(cam.x), r2(cam.y), r2(cam.z)], dir: [r2(dir.x), r2(dir.y), r2(dir.z)], overGround: r2(cam.y - heightAt(cam.x, cam.z)) },
    scene: cutscene.active ? { line: txt('cs-text'), speaker: txt('cs-name'), talk: cutscene.talk || null, cast } : null,
    stage: story.stage, quest: txt('quest'), side: txt('side-quest'), bark: txt('bark'), note: txt('note'), toast: txt('toast'), use: (() => { const u = nearestUse(); return u ? u.label : null; })(),
    company: Object.entries(company).map(([id, a]) => who(id, a)),
    taleCast: Object.entries(taleCast).map(([id, a]) => who(id, a)),
    beasts: world.beasts.filter((b) => !b.dead && Math.hypot(b.x - me.x, b.z - me.z) < 25).slice(0, 20).map((b) => ({ id: b.id, type: b.type, x: r2(b.x), z: r2(b.z), state: b.state })),
    net: net && net.ready ? { server: true, name: net.name || null } : null,
    errors: errLog.slice(),
    save: JSON.parse(JSON.stringify(story)),
  };
}
function openBugReport() {
  if (bugDraft) return;
  bugDraft = bugSnapshot();
  if (locked()) document.exitPointerLock();
  $('bug-shot').src = bugDraft.shot;
  $('bug-note').value = '';
  $('bug').classList.remove('hidden');
  setTimeout(() => $('bug-note').focus(), 0);
}
function closeBugReport(save) {
  if (!bugDraft) return;
  if (save) {
    bugDraft.report = $('bug-note').value.trim();
    const name = `afterwish-bug-${bugDraft.at.replace(/[:.]/g, '-').slice(0, 19)}.json`;
    const url = URL.createObjectURL(new Blob([JSON.stringify(bugDraft, null, 1)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    toast('Bug saved', `${name} (in your Downloads)`);
  }
  bugDraft = null;
  $('bug').classList.add('hidden');
  relock();
}
$('bug-save').addEventListener('click', () => closeBugReport(true));
$('bug-cancel').addEventListener('click', () => closeBugReport(false));
$('bug-note').addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); closeBugReport(true); } if (e.key === 'Escape') { e.preventDefault(); closeBugReport(false); } });
/** A step's scene, then on to the next (or the end). */
async function taleStep(id) {
  const T = TALES[id];
  story.tales = story.tales || {};
  const fresh = taleAt(id) === null;
  if (fresh) story.tales[id] = { at: 0 };
  story.taleTrack = id;
  const st = story.tales[id], step = T.steps[st.at];
  if (step.scene) {
    const at = step.kind === 'meet' ? step.at : me;
    crowd.keepOut = { x: at.x, z: at.z, r: 11 }; // (nobody wanders through the shot)
    // a scene puts the story's own running aside (questRun): a tale's must hand it back, or the main quest stalls
    // (the bot took Juni's tale on the way to the Guild, and Odile's report never began)
    const keep = questRun;
    try { await runScene(step.scene); } finally { crowd.keepOut = null; if (!questRun) questRun = keep; }
  }
  if (fresh) toast(`Side quest: ${T.name}`, 'In your journal (Z)');
  taleNext(id);
}
function taleNext(id) {
  const T = TALES[id], st = story.tales[id];
  st.at++;
  st.got = [];
  st.n = 0;
  if (st.at >= T.steps.length) { taleFinish(id); return; }
  saveStory(story);
  sound.play('ui');
  taleRefresh();
}
function taleGather(id, i) {
  const st = story.tales[id], step = TALES[id].steps[st.at];
  st.got = st.got || [];
  if (st.got.includes(i)) return;
  st.got.push(i);
  sound.play('ui');
  saveStory(story);
  if (st.got.length >= step.n) taleNext(id); else taleRefresh();
}
function taleFinish(id) {
  const T = TALES[id];
  delete story.tales[id];
  story.talesDone = story.talesDone || {};
  story.talesDone[id] = true;
  if (story.taleTrack === id) story.taleTrack = null;
  saveStory(story);
  gainXp(T.xp, T.name);
  toast(`Quest complete: ${T.name}`, `Side Quest · +${T.xp} xp`);
  // the keepsake: a unique of its own, at your level (it grows with stars, as any)
  if (T.keepsake) gearEvent({ type: 'loot', pid: net ? net.pid : 1, item: rollItem(lootRng, { ilvl: me.level || 1, unique: T.keepsake }), x: me.x, z: me.z, from: T.name });
  for (const [who, w] of Object.entries(T.gift || {})) giveGift(who, w); // (and kept, after: see taleGifts)
  taleRefresh();
}
// ---- (1.5.2) unwritten contracts (unwritten.js): Thessaly's, one a day, after her first
const today = () => Math.floor(Date.now() / 86400000);
/** The contract in hand: { id, day, at (0 hunting, 1 the mark), n }, or null. */
function unw() { return story.unw && !story.unw.done ? story.unw : null; }
function unwrittenTalk() {
  const d = today(), U = story.unw;
  if (U && !U.done) { const m = MARKS.find((q) => q.id === U.id); bark([['thessaly', U.at === 0 ? `${m.name}. ${m.where[0].toUpperCase() + m.where.slice(1)}. The ${many(m.type).toLowerCase()} first.` : `${m.name}. Break it, and we're done for today.`]]); return; }
  if (U && U.done && U.day === d) { bark([DONE_LINES[d % DONE_LINES.length]]); return; }
  const m = markOfDay(d);
  story.unw = { id: m.id, day: d, at: 0, n: 0 };
  saveStory(story);
  bark(offerLines(m, d));
  toast(`Unwritten: ${m.name}`, `${m.where}`);
  markShow();
  showQuest();
}
function unwrittenBreak() {
  const U = unw();
  if (!U) return;
  const m = MARKS.find((q) => q.id === U.id);
  U.done = true;
  story.unwDone = (story.unwDone || 0) + 1;
  saveStory(story);
  const xp = unwrittenXp(me.level || 1);
  gainXp(xp, `unwritten: ${m.name}`);
  sound.play('ward');
  fx.ring(m.at.x, m.at.z, 2.2, 0xffd27a, 1.0);
  toast('The mark is broken', `${m.name} · +${xp} xp`);
  // the Ninth Hand pays in kind: something good, at your level
  gearEvent({ type: 'loot', pid: net ? net.pid : 1, item: rollItem(lootRng, { ilvl: me.level || 1, floor: 2, luck: 1.6 }), x: me.x, z: me.z, from: 'the Ninth Hand' });
  markShow();
  showQuest();
}
// the day's mark: a weathered stone with the ring and the line cut in it, glowing like embers (only while it is yours)
let markMesh = null;
function markShow() {
  const U = unw();
  if (markMesh && (!U || markMesh.userData.id !== U.id)) { view.scene.remove(markMesh); markMesh = null; }
  if (!U || markMesh) return;
  const m = MARKS.find((q) => q.id === U.id);
  const g = new THREE.Group();
  const stoneM = new THREE.MeshLambertMaterial({ color: 0x7e7c74, flatShading: true });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.55, 1.9, 6), stoneM);
  body.position.y = 0.95; body.castShadow = true; g.add(body);
  const runeM = new THREE.MeshBasicMaterial({ color: 0xff8a3a });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.022, 6, 18), runeM), bar = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.44, 0.02), runeM);
  bar.rotation.z = 0.5;
  const rune = new THREE.Group(); rune.add(ring, bar); rune.position.set(0, 1.2, 0.42); g.add(rune);
  g.position.set(m.at.x, heightAt(m.at.x, m.at.z), m.at.z);
  g.rotation.y = Math.atan2(TOWN.x - m.at.x, TOWN.z - m.at.z);
  g.userData.id = U.id;
  view.scene.add(g);
  markMesh = g;
}
setTimeout(markShow, 800);
/** (1.5.1) A beast falls: a tale's hunt counts it (of its kind, near its place, by your hand). */
function taleEvent(ev) {
  if (ev.type !== 'die' || !isMe(ev.pid) || ev.story) return;
  const U = unw();
  if (U && U.at === 0) {
    const m = MARKS.find((q) => q.id === U.id);
    if (ev.kind === m.type && Math.hypot(ev.x - m.at.x, ev.z - m.at.z) < 30) { U.n = (U.n || 0) + 1; if (U.n >= m.n) { U.at = 1; toast(m.name, 'Settled. Now break the mark'); markShow(); } saveStory(story); showQuest(); }
  }
  for (const id of TALE_IDS) {
    const k = taleAt(id), step = k !== null && TALES[id].steps[k];
    if (!step || step.kind !== 'hunt' || ev.kind !== step.type || Math.hypot(ev.x - step.at.x, ev.z - step.at.z) > step.r) continue;
    const st = story.tales[id];
    st.n = (st.n || 0) + 1;
    saveStory(story);
    if (st.n >= step.n) { toast(TALES[id].name, 'Done: on to the next part'); taleNext(id); } else showQuest();
  }
}
/** A weapon a tale gave someone: theirs from now on (Sorrel's staff). */
function giveGift(who, w) {
  Actor.gifts[who] = w;
  const a = company[who] || taleCast[who] || (cutscene.actors && cutscene.actors.get(who));
  if (a && a.arm && !(a.spec.weapon && a.spec.weapon.cls === w.cls)) a.arm(w);
}
function taleGifts() { for (const id of TALE_IDS) if (taleDone(id)) for (const [who, w] of Object.entries(TALES[id].gift || {})) giveGift(who, w); }
// the old rowan in the heart of the Wakewood: a great tree, older than Sunmere
{
  const g = new THREE.Group();
  const bark = new THREE.MeshLambertMaterial({ color: 0x5a4434, flatShading: true });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.95, 5.2, 8), bark);
  trunk.position.y = 2.6; trunk.castShadow = true; g.add(trunk);
  for (const [x, y, z, r, c] of [[0, 6.4, 0, 2.6, 0x6f9a4f], [1.6, 5.4, 0.9, 1.7, 0x7aa65a], [-1.5, 5.6, -0.6, 1.8, 0x668f48], [0.4, 7.7, -0.5, 1.6, 0x7fae60]]) {
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), new THREE.MeshLambertMaterial({ color: c, flatShading: true }));
    crown.position.set(x, y, z); crown.castShadow = true; g.add(crown);
  }
  // its berries: rowan red, a few clusters in the green
  const berry = new THREE.MeshLambertMaterial({ color: 0xc8342a, flatShading: true });
  for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 0), berry); const a = i * 0.7; b.position.set(Math.cos(a) * 2.2, 5.2 + (i % 3) * 0.6, Math.sin(a) * 2.2); g.add(b); }
  for (const a of [0.4, 2.3, 4.4]) { const root = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.3, 1.8, 5).rotateZ(1.15), bark); root.position.set(Math.cos(a) * 0.9, 0.25, Math.sin(a) * 0.9); root.rotation.y = -a; g.add(root); }
  g.position.set(OLD_ROWAN.x, heightAt(OLD_ROWAN.x, OLD_ROWAN.z), OLD_ROWAN.z);
  view.scene.add(g);
}
// ---- (1.5.1) the town talking: now and then someone near you says something (chatter.js has what), over their head
let chatT = 5, chat = null;
const chatSaid = [];
const _cv = new THREE.Vector3();
$('opt-chatter').checked = !story.quietTown;
$('opt-chatter').addEventListener('change', (e) => { story.quietTown = !e.target.checked; saveStory(story); if (story.quietTown) { chat = null; $('chat-line').classList.add('hidden'); } });
function chatterTick(dt) {
  const el = $('chat-line');
  if (story.quietTown) return; // (1.5.2) turned off (Walk together · Sound)
  if (cutscene.active || me.dead || !crowd.people) { if (chat) { chat = null; el.classList.add('hidden'); } return; }
  if (chat) {
    chat.t -= dt;
    if (chat.t <= 0) {
      chat.i++;
      if (chat.i >= chat.c.lines.length) { chat = null; el.classList.add('hidden'); chatT = 9 + Math.random() * 8; return; }
      chat.t = 2.4 + chat.c.lines[chat.i].length / 26;
    }
    const p = chat.who[chat.i % chat.who.length];
    if (!p.shown || Math.hypot(p.x - me.x, p.z - me.z) > 22) { chat = null; el.classList.add('hidden'); chatT = 6; return; }
    _cv.set(p.x, 2.05 * p.h, p.z).project(view.camera);
    if (_cv.z > 1) { el.classList.add('hidden'); return; }
    el.textContent = chat.c.lines[chat.i];
    el.style.transform = `translate(${((_cv.x + 1) / 2) * innerWidth}px, ${((1 - _cv.y) / 2) * innerHeight}px) translate(-50%, -100%)`;
    el.classList.remove('hidden');
    return;
  }
  if ((chatT -= dt) > 0) return;
  chatT = 4;
  const near = crowd.people.filter((p) => p.shown && !p.child && Math.hypot(p.x - me.x, p.z - me.z) > 3.5 && Math.hypot(p.x - me.x, p.z - me.z) < 14);
  if (!near.length) return;
  const a = near[Math.floor(Math.random() * near.length)];
  const b = crowd.people.find((q) => q !== a && q.shown && !q.child && Math.hypot(q.x - a.x, q.z - a.z) < 3.5);
  const pool = chatterFor(story).filter((c) => !chatSaid.includes(c) && (c.lines.length === 1 || b) && (!c.greet || Math.hypot(a.x - me.x, a.z - me.z) < 8));
  if (!pool.length) { chatSaid.length = 0; return; }
  const c = pool[Math.floor(Math.random() * pool.length)];
  chatSaid.push(c);
  if (chatSaid.length > 8) chatSaid.shift();
  chat = { c, i: 0, t: 2.4 + c.lines[0].length / 26, who: c.lines.length > 1 ? [a, b] : [a] };
}
// (1.5.1) the shepherds' cairn on the north stones, and the Unbound's mark cut into it (it glows like embers till it is
// broken)
let cairnRune = null;
{
  const g = new THREE.Group();
  const stoneM = new THREE.MeshLambertMaterial({ color: 0x8c8a82, flatShading: true });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.72, 2.6, 7), stoneM);
  body.position.y = 1.3; body.castShadow = true; g.add(body);
  const capM = new THREE.Mesh(new THREE.DodecahedronGeometry(0.5, 0), stoneM);
  capM.position.y = 2.7; capM.scale.set(1, 0.6, 1); g.add(capM);
  for (const [a, r] of [[0.3, 0.45], [2.2, 0.38], [4.1, 0.5]]) { const rk = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), stoneM); rk.position.set(Math.cos(a) * 0.95, r * 0.4, Math.sin(a) * 0.95); g.add(rk); }
  const lichen = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.6, 0.9, 7, 1, true), new THREE.MeshLambertMaterial({ color: 0x9aa86a, flatShading: true }));
  lichen.position.y = 0.75; lichen.scale.set(1.02, 1, 1.02); g.add(lichen);
  // the mark: a ring with a line through it, on the face toward Sunmere
  const rune = new THREE.Group();
  const runeM = new THREE.MeshBasicMaterial({ color: 0xff8a3a });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 6, 20), runeM);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.56, 0.02), runeM);
  bar.rotation.z = 0.5;
  rune.add(ring, bar);
  const toTownA = Math.atan2(TOWN.z - CAIRN.z, TOWN.x - CAIRN.x);
  rune.position.set(Math.cos(toTownA) * 0.53, 1.6, Math.sin(toTownA) * 0.53);
  rune.rotation.y = Math.PI / 2 - toTownA;
  g.add(rune);
  cairnRune = { group: rune, mat: runeM };
  g.position.set(CAIRN.x, heightAt(CAIRN.x, CAIRN.z), CAIRN.z);
  view.scene.add(g);
}
function cairnLit(on) { if (cairnRune) cairnRune.mat.color.setHex(on ? 0xff8a3a : 0x3a3430); }
// ---- (1.5.3) the map (M)
const mapUI = new MapUI(world.land);
let mapT = 0;
function toggleMap() {
  sound.play('ui');
  const open = $('map').classList.contains('hidden');
  $('map').classList.toggle('hidden', !open);
  if (open) { if (locked()) document.exitPointerLock(); drawMap(); } else relock();
}
function drawMap() {
  const c = $('map-c'), ctx = c.getContext('2d');
  const lead = questLead(), tl = taleLead();
  const givers = [];
  for (const id of TALE_IDS) { if (!taleOffered(id)) continue; const a = taleWho(TALES[id].giver); if (a) givers.push({ x: a.x, z: a.z }); }
  if (taleCast.thessaly && taleDone('cairn') && !(story.unw && story.unw.day === today())) givers.push({ x: taleCast.thessaly.x, z: taleCast.thessaly.z, repeat: true });
  const U = unw(), m = U && MARKS.find((q) => q.id === U.id);
  mapUI.draw(ctx, c.width, {
    me: { x: me.x, z: me.z, facing: Math.atan2(Math.sin(facing() - Math.PI / 2), Math.cos(facing() - Math.PI / 2)) },
    lead: lead ? { x: lead.x, z: lead.z, name: (QUESTS[story.stage] || {}).name || '' } : null,
    tale: tl && (!m || tl.name !== m.name) ? tl : null,
    givers,
    mark: m ? { x: m.at.x, z: m.at.z, name: m.name } : null,
    lore: LORE.filter((L) => story.lore && story.lore[L.id]).map((L) => L.at),
    // (alone: the world bosses that are up, where they are; and the Ash Rift, once it is open)
    bosses: net ? [] : world.bosses.filter((b) => !b.dead).map((b) => ({ x: b.x, z: b.z, name: BOSSES[b.type].name.split(',')[0] })),
    rift: farmOpen() ? RIFT_AT : null,
  });
}
function mapTick(dt) { if ($('map').classList.contains('hidden')) return; if ((mapT -= dt) <= 0) { mapT = 0.25; drawMap(); } }
$('map').addEventListener('click', (e) => { if (e.target.id === 'map') toggleMap(); });
// ---- (1.5.3) practice at the training ground: Juni's targets (the Sharpshooter), Rowan's drill (the Berserker). One
// post lit at a time: strike it (or shoot it) before it moves on. 40 seconds; quick hits in a row build a combo; your
// best is kept, and bronze, silver and gold are each worth experience once.
const DRILLS = {
  archer: { name: 'Juni\'s target practice', who: 'juni', posts: () => world.beasts.filter((b) => b.type === 'dummy' && b.x > TRAINING.ring.x + 8), stay: 2.2, tiers: [8, 16, 24], start: 'Juni: "Three targets. One lights up. Hit it before it goes out. Go!"' },
  warrior: { name: 'Rowan\'s drill', who: 'rowan', posts: () => world.beasts.filter((b) => b.type === 'dummy' && Math.hypot(b.x - TRAINING.ring.x, b.z - TRAINING.ring.z) < 4), stay: 2.4, tiers: [10, 20, 30], start: 'Rowan: "One post at a time. The lit one. Move your feet. Go!"' },
};
const DRILL_LEN = 40, TIER_NAMES = ['bronze', 'silver', 'gold'], TIER_XP = [80, 160, 300];
let drill = null; // { cls, posts, lit, litT, t, score, combo, lastHit }
const DRILL_AT = { x: TRAINING.line.x - 2.2, z: TRAINING.line.z + 3.2 };
{
  // a slate on a post, where the practice is started (chalk tallies on it)
  const g = new THREE.Group();
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.4, 0.12), new THREE.MeshLambertMaterial({ color: 0x6a4a30, flatShading: true }));
  post.position.y = 0.7; post.castShadow = true; g.add(post);
  const slate = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.55, 0.05), new THREE.MeshLambertMaterial({ color: 0x3a4048, flatShading: true }));
  slate.position.set(0, 1.2, 0.06); g.add(slate);
  for (let i = 0; i < 6; i++) { const mark = new THREE.Mesh(new THREE.PlaneGeometry(0.02, 0.18), new THREE.MeshBasicMaterial({ color: 0xe8e4da })); mark.position.set(-0.3 + i * 0.08, 1.22, 0.09); mark.rotation.z = i === 4 ? 1.1 : 0; g.add(mark); }
  g.position.set(DRILL_AT.x, heightAt(DRILL_AT.x, DRILL_AT.z), DRILL_AT.z);
  g.rotation.y = Math.atan2(TRAINING.ring.x - DRILL_AT.x, TRAINING.ring.z - DRILL_AT.z);
  view.scene.add(g);
  world.land.insert({ kind: 'stone', shape: 'circle', x: DRILL_AT.x, z: DRILL_AT.z, r: 0.22 }); // (1.5.15) solid: you walked through its post
}
// the lit post: a gold diamond bobbing over it (the ring on the ground is lost behind the posts from most angles)
const drillGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.22), new THREE.MeshBasicMaterial({ color: 0xffd24a }));
drillGem.scale.y = 1.6; drillGem.visible = false; view.scene.add(drillGem);
function drillUse() {
  const D = DRILLS[me.cls];
  if (!D || drill || !story.path || !STAGE_AT_LEAST(story, 'ambush') || ['hunt', 'tower', 'wards'].includes(story.stage)) return [];
  const best = (story.drills || {})[me.cls] || 0;
  return [{ at: DRILL_AT, r: 2.4, label: `${D.name}${best ? ` (best ${best})` : ''}`, fn: startDrill }];
}
function startDrill() {
  const D = DRILLS[me.cls];
  drill = { cls: me.cls, posts: D.posts(), lit: null, litT: 0, t: DRILL_LEN, score: 0, combo: 0, lastHit: -9, ring: 0 };
  note(D.start);
  sound.play('ui');
  nextPost();
}
function nextPost() {
  const P = drill.posts.filter((b) => b !== drill.lit);
  drill.lit = P[Math.floor(Math.random() * P.length)];
  drill.litT = DRILLS[drill.cls].stay;
}
function drillEvent(ev) {
  if (!drill || ev.type !== 'hit' || !isMe(ev.pid) || !drill.lit || ev.id !== drill.lit.id) return;
  const now = DRILL_LEN - drill.t;
  drill.combo = now - drill.lastHit < 2.5 ? drill.combo + 1 : 1;
  drill.lastHit = now;
  const pts = drill.combo >= 5 ? 2 : 1;
  drill.score += pts;
  fx.ring(drill.lit.x, drill.lit.z, 1.2, 0x8fdca0, 0.5);
  if (pts > 1) floatWord(drill.lit.x, drill.lit.z, `+${pts}`);
  sound.play('ui');
  nextPost();
}
function drillTick(dt) {
  const el = $('drill');
  if (!drill) { if (!run) { el.classList.add('hidden'); drillGem.visible = false; } return; }
  if (cutscene.active || me.dead || Math.hypot(me.x - TRAINING.ring.x, me.z - TRAINING.ring.z) > 45) { drill = null; note('Practice stopped.'); return; }
  drill.t -= dt;
  drill.litT -= dt;
  if (drill.litT <= 0) { drill.combo = 0; nextPost(); }
  // the lit post: a gold ring round it, again and again
  if ((drill.ring -= dt) <= 0 && drill.lit) { drill.ring = 0.35; fx.ring(drill.lit.x, drill.lit.z, 1.0, 0xffd24a, 0.4); }
  if (drill.lit) {
    drillGem.visible = true;
    drillGem.position.set(drill.lit.x, heightAt(drill.lit.x, drill.lit.z) + 2.9 + Math.sin(drill.t * 6) * 0.12, drill.lit.z);
    drillGem.rotation.y += dt * 3;
  }
  el.classList.remove('hidden');
  el.innerHTML = `<b>${DRILLS[drill.cls].name}</b><span>${Math.ceil(drill.t)} s · ${drill.score} point${drill.score === 1 ? '' : 's'}${drill.combo >= 5 ? ' · combo ×2' : drill.combo > 1 ? ` · ${drill.combo} in a row` : ''}</span>`;
  if (drill.t <= 0) endDrill();
}
function endDrill() {
  const D = DRILLS[drill.cls], score = drill.score, cls = drill.cls;
  drill = null;
  story.drills = story.drills || {};
  const was = story.drills[cls] || 0;
  if (score > was) story.drills[cls] = score;
  story.drillTiers = story.drillTiers || {};
  let won = '';
  D.tiers.forEach((need, i) => { const key = `${cls}${i}`; if (score >= need && !story.drillTiers[key]) { story.drillTiers[key] = true; gainXp(TIER_XP[i], `${D.name}: ${TIER_NAMES[i]}`); won = TIER_NAMES[i]; } });
  saveStory(story);
  toast(`${D.name}: ${score}`, `${score > was ? 'A new best! ' : `Best ${Math.max(was, score)}. `}${won ? `${won[0].toUpperCase() + won.slice(1)}!` : D.tiers.map((n, i) => `${TIER_NAMES[i]} ${n}`).join(' · ')}`);
  const who = D.who;
  bark([[who, score >= D.tiers[2] ? (who === 'juni' ? 'That\'s... that\'s better than me. Don\'t tell anyone.' : 'Ha! Good. Now do it again, tired.') : score >= D.tiers[0] ? (who === 'juni' ? 'Not bad. Again?' : 'Better. Feet, Sprout. Feet.') : (who === 'juni' ? 'Breathe first. Then shoot.' : 'Slower is faster. Again.')]]);
}
// ---- (1.5.4) Pell's run: once his kite is back, the route he would take if he were allowed on roofs. From the
// chalk line by him: up onto the cooper's roof, down across the plaza to the well, the tavern's sign, the chalk Hounds
// and back to Pell, through a gold hoop at each. Timed; your best is kept, and bronze, silver and gold are each worth
// experience once (as the drills are).
// (3 m off toward the plaza: nearer, it took the F meant for Pell himself)
const RUN_START = (() => { const a = Math.atan2(TOWN.z - PELL_AT.z, TOWN.x - PELL_AT.x); return { x: PELL_AT.x + Math.cos(a) * 3.2 + Math.cos(a + Math.PI / 2) * 1.0, z: PELL_AT.z + Math.sin(a) * 3.2 + Math.sin(a + Math.PI / 2) * 1.0 }; })();
const RUN_POINTS = [
  { x: KITE_AT.x, z: KITE_AT.z, up: 1.8, r: 3.0, name: 'the cooper\'s roof' },
  { x: 7.4, z: 3.4, r: 2.2, name: 'the well' },
  { x: 13.0, z: 9.0, r: 2.2, name: 'the tavern\'s sign' },
  { x: -3.4, z: -3.2, r: 2.2, name: 'the chalk Hounds' },
  { x: RUN_START.x, z: RUN_START.z, r: 2.2, name: 'Pell' },
];
const RUN_TIERS = [30, 22, 17]; // seconds: bronze, silver, gold
let run = null, runRoof = null; // { t, k }
const runHoop = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.07, 8, 28), new THREE.MeshBasicMaterial({ color: 0xffd24a }));
const runHoopNext = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.04, 6, 24), new THREE.MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0.35 }));
// (and a tall column of light at the next one, seen over crowds and chimneys from anywhere on the route)
const runBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 14, 10, 1, true).translate(0, 7, 0), new THREE.MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }));
runHoop.visible = runHoopNext.visible = runBeam.visible = false;
view.scene.add(runHoop, runHoopNext, runBeam);
let runChalk = null;
function runUse() {
  if (run || drill || !taleDone('kite') || !taleCast.pell || ['hunt', 'tower', 'wards'].includes(story.stage)) {
    if (runChalk) runChalk.visible = !!(taleDone('kite') && taleCast.pell);
    return [];
  }
  if (!runChalk) {
    // a chalk line on the ground, and a little arrow (Pell's)
    runChalk = new THREE.Group();
    const chalk = new THREE.MeshBasicMaterial({ color: 0xf4f1e8, transparent: true, opacity: 0.6, depthWrite: false });
    const line = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.08).rotateX(-Math.PI / 2), chalk); runChalk.add(line);
    const arrow = new THREE.Mesh(new THREE.CircleGeometry(0.18, 3).rotateX(-Math.PI / 2), chalk); arrow.position.z = -0.35; runChalk.add(arrow);
    runChalk.position.set(RUN_START.x, heightAt(RUN_START.x, RUN_START.z) + 0.02, RUN_START.z);
    runChalk.rotation.y = Math.atan2(KITE_AT.x - RUN_START.x, KITE_AT.z - RUN_START.z) + Math.PI;
    view.scene.add(runChalk);
  }
  runChalk.visible = true;
  const best = (story.runs || {}).pell;
  return [{ at: RUN_START, r: 1.4, label: `Pell's run${best ? ` (best ${best.toFixed(1)} s)` : ''}`, fn: startRun }];
}
function startRun() {
  run = { t: 0, k: 0 };
  sound.play('ui');
  barks.length = 0; barkT = 0;
  bark([['pell', story.runs && story.runs.pell ? 'Again! Faster!' : 'Up the barrels, over the roof, round the well, past the tavern, the chalk Hounds, and back to me! Go!']]);
}
function runTick(dt) {
  if (!run) { runHoop.visible = runHoopNext.visible = runBeam.visible = false; if (!drill) drillGem.visible = false; return; }
  const el = $('drill');
  if (cutscene.active || me.dead || run.t > 90 || Math.hypot(me.x - TOWN.x, me.z - TOWN.z) > 70) { run = null; note('Run abandoned.'); el.classList.add('hidden'); return; }
  run.t += dt;
  const P = RUN_POINTS[run.k], N = RUN_POINTS[run.k + 1];
  const H = runRoof || (runRoof = world.land.houses.find((h) => Math.hypot(h.x - KITE_AT.x, h.z - KITE_AT.z) < 0.1) || KITE_AT.house);
  const gy = (p) => (p.up ? (topAt(H, H.x, H.z) ?? 3.9) + 1.0 : heightAt(p.x, p.z) + 1.15);
  const place = (m, p, q) => { m.visible = true; m.position.set(p.x, gy(p), p.z); m.rotation.set(0, q ? Math.atan2(q.x - p.x, q.z - p.z) : 0, 0); };
  place(runHoop, P, N || P);
  runHoop.rotation.y += Math.sin(run.t * 2) * 0.1;
  if (N) place(runHoopNext, N, RUN_POINTS[run.k + 2] || N); else runHoopNext.visible = false;
  runBeam.visible = true;
  runBeam.position.set(P.x, gy(P) - (P.up ? 1.0 : 1.15), P.z);
  drillGem.visible = true;
  drillGem.position.set(P.x, gy(P) + 1.6 + Math.sin(run.t * 6) * 0.12, P.z);
  drillGem.rotation.y += dt * 3;
  const high = !P.up || me.y - heightAt(me.x, me.z) >= P.up;
  if (Math.hypot(me.x - P.x, me.z - P.z) < P.r && high) {
    run.k++;
    sound.play('ui');
    fx.ring(me.x, me.z, 1.3, 0xffd24a, 0.5);
    if (run.k >= RUN_POINTS.length) { endRun(); el.classList.add('hidden'); return; }
  }
  el.classList.remove('hidden');
  el.innerHTML = `<b>Pell's run</b><span>${run.t.toFixed(1)} s · ${run.k} of ${RUN_POINTS.length} · next: ${RUN_POINTS[run.k].name}</span>`;
}
function endRun() {
  const t = Math.round(run.t * 10) / 10;
  run = null;
  story.runs = story.runs || {};
  const was = story.runs.pell || 0;
  if (!was || t < was) story.runs.pell = t;
  story.drillTiers = story.drillTiers || {};
  let won = '';
  RUN_TIERS.forEach((need, i) => { const key = `run${i}`; if (t <= need && !story.drillTiers[key]) { story.drillTiers[key] = true; gainXp(TIER_XP[i], `Pell's run: ${TIER_NAMES[i]}`); won = TIER_NAMES[i]; } });
  saveStory(story);
  toast(`Pell's run: ${t.toFixed(1)} s`, `${!was || t < was ? 'A new best! ' : `Best ${was.toFixed(1)} s. `}${won ? `${won[0].toUpperCase() + won.slice(1)}!` : RUN_TIERS.map((n, i) => `${TIER_NAMES[i]} ${n} s`).join(' · ')}`);
  barks.length = 0; barkT = 0;
  bark([['pell', t <= RUN_TIERS[2] ? 'That was SO fast. I\'m telling everyone. I\'m telling Mum. ...No, I\'m not telling Mum.' : t <= RUN_TIERS[0] ? 'Faster than the cooper\'s dog! Nearly.' : 'You stopped to look at things. You can\'t stop to look at things.']]);
}
// ---- (1.5.12) Brightwater's shrine: people leave a river stone on it for luck (Hesta said: take one if you like).
// Once a day you can too; yours make a little pile beside it, a stone a day, that stays.
const SHRINE_PILE = { x: 137.2, z: 88.0 };
let shrinePile = null;
function shrinePileShow() {
  const n = Math.min(14, (story.stones && story.stones.n) || 0);
  if (shrinePile && shrinePile.userData.n === n) return;
  if (shrinePile) view.scene.remove(shrinePile);
  if (!n) { shrinePile = null; return; }
  shrinePile = new THREE.Group();
  shrinePile.userData.n = n;
  const m = new THREE.MeshLambertMaterial({ color: 0x8a8f94, flatShading: true });
  let seed = 31; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < n; i++) {
    // a low pile: the first few on the ground in a ring, the rest on top of them
    const layer = i < 6 ? 0 : i < 11 ? 1 : 2, a = rnd() * 6.283, r = layer === 0 ? 0.14 + rnd() * 0.1 : layer === 1 ? 0.08 + rnd() * 0.06 : rnd() * 0.04;
    const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.07, 0), m);
    st.scale.set(1.2, 0.55, 1);
    st.position.set(Math.cos(a) * r, 0.04 + layer * 0.07, Math.sin(a) * r);
    st.rotation.y = rnd() * 6.283;
    shrinePile.add(st);
  }
  shrinePile.position.set(SHRINE_PILE.x, heightAt(SHRINE_PILE.x, SHRINE_PILE.z), SHRINE_PILE.z);
  view.scene.add(shrinePile);
}
function shrineUse() {
  if (!shrinePile && story.stones) shrinePileShow();
  const S = story.stones || {};
  if (S.day === today()) return [];
  return [{ at: SHRINE_PILE, r: 1.8, label: 'Leave a river stone on the shrine', fn: leaveStone }];
}
function leaveStone() {
  story.stones = { n: ((story.stones && story.stones.n) || 0) + 1, day: today() };
  saveStory(story);
  sound.play('stone', SHRINE_PILE.x, SHRINE_PILE.z);
  shrinePileShow();
  const n = story.stones.n;
  note(n === 1 ? 'You leave a smooth grey stone by the shrine, with all the others. For luck.' : `Another stone for the shrine (${n} of yours now). It is very slightly luckier here.`);
}
// ---- (1.5.2) things to read round the land (lore.js): a signpost, a stone plaque or chalk on the ground; F to read
const loreUses = [];
{
  const wood = new THREE.MeshLambertMaterial({ color: 0x7a5a3a, flatShading: true }), board = new THREE.MeshLambertMaterial({ color: 0xb08a5a, flatShading: true });
  const stoneM = new THREE.MeshLambertMaterial({ color: 0x9a978e, flatShading: true }), chalk = new THREE.MeshBasicMaterial({ color: 0xf4f1e8, transparent: true, opacity: 0.55, depthWrite: false });
  for (const L of LORE) {
    const g = new THREE.Group();
    if (L.look === 'sign') {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.5, 0.12), wood); post.position.y = 0.75; post.castShadow = true; g.add(post);
      const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 0.06), board); b2.position.set(0, 1.25, 0.07); b2.castShadow = true; g.add(b2);
    } else if (L.look === 'plaque') {
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.55, 0.22), stoneM); st.position.y = 0.27; st.rotation.x = -0.25; st.castShadow = true; g.add(st);
    } else {
      // the chalk: a few white strokes on the flagstones (four tall figures and a small one)
      for (let i = 0; i < 5; i++) { const h = i === 4 ? 0.35 : 0.7; const f = new THREE.Mesh(new THREE.PlaneGeometry(0.06, h).rotateX(-Math.PI / 2), chalk); f.position.set(-0.6 + i * 0.3, 0.02, i === 4 ? 0.3 : 0); g.add(f); const head = new THREE.Mesh(new THREE.CircleGeometry(0.07, 8).rotateX(-Math.PI / 2), chalk); head.position.set(-0.6 + i * 0.3, 0.02, (i === 4 ? 0.3 : 0) - h / 2 - 0.08); g.add(head); }
    }
    g.position.set(L.at.x, heightAt(L.at.x, L.at.z), L.at.z);
    g.rotation.y = Math.atan2(TOWN.x - L.at.x, TOWN.z - L.at.z); // facing the way into town (where you come from)
    view.scene.add(g);
    loreUses.push({ at: L.at, r: L.look === 'chalk' ? 1.8 : 2.0, label: `Read: ${L.title}`, fn: () => readLore(L) });
  }
}
/** (1.5.7) What it says now: and what a tale has added to it since. */
function loreText(L) { return L.text + [].concat(L.after || []).filter((x) => taleDone(x.tale)).map((x) => x.text).join(''); }
function readLore(L) {
  sound.play('ui');
  $('lore-title').textContent = L.title;
  $('lore-text').textContent = loreText(L);
  $('lore').classList.remove('hidden');
  story.lore = story.lore || {};
  if (!story.lore[L.id]) {
    story.lore[L.id] = true;
    saveStory(story);
    gainXp(LORE_XP, 'something read');
    const n = Object.keys(story.lore).length;
    $('lore-count').textContent = `Read ${n} of ${LORE.length}`;
    toast('Something to read', `${n} of ${LORE.length} found · +${LORE_XP} xp`);
  } else $('lore-count').textContent = `Read ${Object.keys(story.lore).length} of ${LORE.length}`;
  loreOpen = { x: me.x, z: me.z };
}
let loreOpen = null;
function loreTick() {
  // the card goes as you walk off (or press F, Esc, or click it)
  if (loreOpen && Math.hypot(me.x - loreOpen.x, me.z - loreOpen.z) > 2.5) closeLore();
}
function closeLore() { loreOpen = null; $('lore').classList.add('hidden'); }
$('lore').addEventListener('click', closeLore);
addEventListener('keydown', (e) => { if (loreOpen && (e.code === 'Escape' || (e.code === 'KeyF' && !e.repeat && performance.now() - (closeLore.t || 0) > 300))) { if (e.code === 'KeyF') { e.stopImmediatePropagation(); } closeLore(); } }, true);
// Ilse's stone: by the training ground, from the spring after she died (a grey stone, a young tree, a little silverleaf)
let stone = null;
function stoneShow() {
  const on = STAGE_AT_LEAST(story, 'mourning');
  if (on && !stone) {
    stone = new THREE.Group();
    const grey = new THREE.MeshLambertMaterial({ color: 0x9a9a96, flatShading: true });
    const slab = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.78, 0.16), grey);
    slab.position.y = 0.39; slab.castShadow = true; stone.add(slab);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.16, 10, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), grey);
    cap.position.y = 0.78; stone.add(cap);
    // the young tree: behind the stone (away from the training ground), a little to one side
    const out = Math.atan2(TRAINING.ring.z - ILSE_STONE.z, TRAINING.ring.x - ILSE_STONE.x);
    const tx = ILSE_STONE.x - Math.cos(out) * 1.1 - Math.sin(out) * 0.8, tz = ILSE_STONE.z - Math.sin(out) * 1.1 + Math.cos(out) * 0.8;
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 1.6, 6), new THREE.MeshLambertMaterial({ color: 0x6b4a32, flatShading: true }));
    trunk.position.y = 0.8; trunk.castShadow = true; tree.add(trunk);
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(0.75, 0), new THREE.MeshLambertMaterial({ color: 0x7fb069, flatShading: true }));
    crown.position.y = 1.9; crown.castShadow = true; tree.add(crown);
    tree.position.set(tx, heightAt(tx, tz), tz);
    view.scene.add(tree);
    world.land.insert({ kind: 'tree', shape: 'circle', x: tx, z: tz, r: 0.25 });
    const leaf = new THREE.MeshLambertMaterial({ color: 0xd8e6d0, flatShading: true });
    for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.22, 4).rotateX(Math.PI / 2), leaf); l.position.set(-0.12 + i * 0.12, 0.04, 0.22); l.rotation.y = (i - 1) * 0.4; l.visible = !!taleDone('stone'); l.userData.leaf = true; stone.add(l); }
    stone.position.set(ILSE_STONE.x, heightAt(ILSE_STONE.x, ILSE_STONE.z), ILSE_STONE.z);
    stone.rotation.y = Math.PI / 2 - Math.atan2(TRAINING.ring.z - ILSE_STONE.z, TRAINING.ring.x - ILSE_STONE.x);
    view.scene.add(stone);
    world.land.insert({ kind: 'stone', shape: 'circle', x: ILSE_STONE.x, z: ILSE_STONE.z, r: 0.42 });
  }
  if (stone) for (const o of stone.children) if (o.userData.leaf) o.visible = !!taleDone('stone');
}
// the ! over a giver's head, and the tracked tale's place (in blue) on the compass and the screen
const taleMarks = new Map();
const _tm = new THREE.Vector3();
function taleFrame(dt) {
  for (const a of Object.values(taleCast)) a.update(dt);
  // a meeting place: walk up to it
  if (!cutscene.active && !me.dead) for (const id of TALE_IDS) {
    const k = taleAt(id), step = k !== null && TALES[id].steps[k];
    if (step && step.kind === 'meet' && Math.hypot(me.x - step.at.x, me.z - step.at.z) < (step.r || 3)) { taleStep(id); break; }
  }
  const seen = new Set();
  if (!cutscene.active) for (const id of TALE_IDS) {
    const k = taleAt(id), T = TALES[id];
    const who = k === null ? (taleOffered(id) ? T.giver : null) : T.steps[k].kind === 'talk' ? T.steps[k].who : null;
    const a = who && taleWho(who);
    if (!a || !a.group || Math.hypot(a.x - me.x, a.z - me.z) > 40) continue;
    _tm.set(a.x, heightAt(a.x, a.z) + (CAST[who].height || 1.7) + 0.45, a.z).project(view.camera);
    if (_tm.z > 1) continue;
    let el = taleMarks.get(who);
    if (!el) { el = document.createElement('div'); el.className = 'talemark'; document.body.appendChild(el); taleMarks.set(who, el); }
    el.textContent = '!';
    el.classList.remove('repeat');
    el.classList.toggle('next', k !== null);
    el.style.transform = `translate(${((_tm.x + 1) / 2) * innerWidth}px, ${((1 - _tm.y) / 2) * innerHeight}px) translate(-50%, -100%)`;
    el.style.display = '';
    seen.add(who);
  }
  // (1.5.2) Thessaly, with today's unwritten contract still to give: a ↻ (a repeatable) over her
  if (!cutscene.active && taleCast.thessaly && taleDone('cairn') && !(story.unw && story.unw.day === today()) && !seen.has('thessaly')) {
    const a = taleCast.thessaly;
    if (Math.hypot(a.x - me.x, a.z - me.z) < 40) {
      _tm.set(a.x, heightAt(a.x, a.z) + CAST.thessaly.height + 0.45, a.z).project(view.camera);
      if (_tm.z < 1) {
        let el = taleMarks.get('thessaly');
        if (!el) { el = document.createElement('div'); el.className = 'talemark'; document.body.appendChild(el); taleMarks.set('thessaly', el); }
        el.textContent = '↻';
        el.classList.add('repeat');
        el.style.transform = `translate(${((_tm.x + 1) / 2) * innerWidth}px, ${((1 - _tm.y) / 2) * innerHeight}px) translate(-50%, -100%)`;
        el.style.display = '';
        seen.add('thessaly');
      }
    }
  }
  for (const [who, el] of taleMarks) if (!seen.has(who)) el.style.display = 'none';
  drawTaleLead();
}
function taleLead() {
  const id = taleTracked();
  if (!id) { const U = unw(); if (!U) return null; const m = MARKS.find((q) => q.id === U.id); return { x: m.at.x, z: m.at.z, name: m.name }; }
  const T = TALES[id], st = story.tales[id], step = T.steps[st.at];
  if (!step) return null;
  if (step.kind === 'talk') { const a = taleWho(step.who); return a ? { x: a.x, z: a.z, name: CAST[step.who].name } : null; }
  if (step.kind === 'meet' || step.kind === 'hunt' || step.kind === 'reach') return { x: step.at.x, z: step.at.z, name: step.lead };
  if (step.kind === 'lead') return goat && goat.follow ? { x: step.home.x, z: step.home.z, name: step.homeLead } : goat ? { x: goat.x, z: goat.z, name: step.lead } : { x: step.at.x, z: step.at.z, name: step.lead };
  const got = new Set(st.got || []);
  let best = null;
  step.spots.forEach((p, i) => { if (!got.has(i) && (!best || Math.hypot(p.x - me.x, p.z - me.z) < Math.hypot(best.x - me.x, best.z - me.z))) best = { ...p, name: step.lead }; });
  return best;
}
function drawTaleLead() {
  const el = $('marker2'), q = COMPASS.q2;
  const L = cutscene.active ? null : taleLead();
  if (!L) { el.classList.add('hidden'); if (q) q.style.display = 'none'; return; }
  const d = Math.hypot(L.x - me.x, L.z - me.z);
  const rel = wrapA(Math.atan2(L.x - me.x, -(L.z - me.z)) - facing());
  // the compass: as the main mark is, in blue
  const w = $('compass').clientWidth || 360, per = w / Math.PI;
  if (q) {
    const out = Math.abs(rel) > Math.PI / 2 - 0.12;
    q.style.display = '';
    q.style.left = out ? (rel < 0 ? '4px' : `${w - 4}px`) : `${w / 2 + rel * per}px`;
    q.style.transform = out ? (rel < 0 ? 'none' : 'translateX(-100%)') : '';
    q.textContent = out ? (rel < 0 ? `◀ ! ${Math.round(d)} m` : `! ${Math.round(d)} m ▶`) : `! ${Math.round(d)} m`;
  }
  const cp = view.camera.position, ex = L.x - cp.x, ey = heightAt(L.x, L.z) + 2.3 - cp.y, ez = L.z - cp.z, el2 = Math.hypot(ex, ey, ez) || 1, near = Math.min(el2, 60) / el2;
  _tm.set(cp.x + ex * near, cp.y + ey * near, cp.z + ez * near).project(view.camera);
  let x = ((_tm.x + 1) / 2) * innerWidth, y = ((1 - _tm.y) / 2) * innerHeight;
  const m = 24, off = _tm.z > 1 || x < m + 30 || x > innerWidth - m - 30 || y < m + 20 || y > innerHeight - 180;
  if (off) { x = rel < 0 ? m + 60 : innerWidth - m - 60; y = innerHeight * 0.48; }
  x = Math.max(m + 30, Math.min(innerWidth - m - 30, x));
  y = Math.max(m + 46, Math.min(innerHeight - 180, y));
  el.textContent = off ? (rel < 0 ? `◀ ${L.name} · ${Math.round(d)} m` : `${L.name} · ${Math.round(d)} m ▶`) : `! ${L.name} · ${Math.round(d)} m`;
  el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
  el.classList.toggle('hidden', d < 5 && !off);
}

// ---- (0.99.24) Days with the Hounds: chores while they look after him; stronger and less fogged each day
const well = placeBuilding('well_blue', { x: WELL.x, z: WELL.z, fw: 1.9, fd: 1.9 });
well.then((b) => b && view.scene.add(b));
{
  // the woodpile by the lodging: a few split logs stacked
  const g = new THREE.Group();
  const bark = new THREE.MeshLambertMaterial({ color: 0x6a4a2e, flatShading: true }), cut = new THREE.MeshLambertMaterial({ color: 0xc9a46a, flatShading: true });
  for (let i = 0; i < 9; i++) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.9, 6), [bark, cut, cut]);
    log.rotation.z = Math.PI / 2;
    log.position.set(0, 0.12 + Math.floor(i / 3) * 0.2, (i % 3) * 0.23 - 0.23 + (Math.floor(i / 3) % 2) * 0.1);
    log.castShadow = true;
    g.add(log);
  }
  g.position.set(WOODPILE.x, heightAt(WOODPILE.x, WOODPILE.z), WOODPILE.z);
  view.scene.add(g);
  // (1.5.1) solid: you go round it (or jump up onto it), not through it
  world.land.insert({ kind: 'pile', shape: 'box', x: WOODPILE.x, z: WOODPILE.z + 0.05, hw: 0.5, hd: 0.44, rot: 0, r: 0.7, eave: 0.66, ridge: 0.66, base: heightAt(WOODPILE.x, WOODPILE.z) });
}
// (1.3.2) Things to carry for the chores: a wooden bucket (water in it once filled) and an armful of split logs. A bucket
// waits by the well; what he carries sits in his arms (the carrying walk holds them out in front).
function makeBucket(full) {
  const g = new THREE.Group();
  const wood = new THREE.MeshLambertMaterial({ color: 0x8a6238, flatShading: true }), iron = new THREE.MeshLambertMaterial({ color: 0x4a4a50 });
  const tub = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.22, 12, 1, true), wood);
  tub.material.side = THREE.DoubleSide;
  tub.position.y = 0.11;
  const floor = new THREE.Mesh(new THREE.CircleGeometry(0.12, 12).rotateX(-Math.PI / 2), wood);
  floor.position.y = 0.005;
  g.add(tub, floor);
  for (const y of [0.04, 0.18]) { const band = new THREE.Mesh(new THREE.TorusGeometry(y < 0.1 ? 0.127 : 0.145, 0.008, 4, 16).rotateX(Math.PI / 2), iron); band.position.y = y; g.add(band); }
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.007, 4, 16, Math.PI), iron);
  handle.position.y = 0.22;
  g.add(handle);
  if (full) {
    const water = new THREE.Mesh(new THREE.CircleGeometry(0.14, 14).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x4f8fbf, emissive: 0x10283a }));
    water.position.y = 0.19;
    g.add(water);
  }
  for (const m of g.children) m.castShadow = true;
  return g;
}
function makeArmful() {
  const g = new THREE.Group();
  const bark = new THREE.MeshLambertMaterial({ color: 0x6a4a2e, flatShading: true }), cut = new THREE.MeshLambertMaterial({ color: 0xc9a46a, flatShading: true });
  for (const [x, y] of [[-0.07, 0], [0.07, 0], [0, 0.1]]) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.48, 6), [bark, cut, cut]);
    log.rotation.z = Math.PI / 2;
    log.rotation.y = 0.15;
    log.position.set(0, y, x);
    log.castShadow = true;
    g.add(log);
  }
  return g;
}
const wellBucket = makeBucket(false);
wellBucket.position.set(WELL_AT.x + 0.35, heightAt(WELL_AT.x + 0.35, WELL_AT.z - 0.55), WELL_AT.z - 0.55);
wellBucket.rotation.y = 0.6;
view.scene.add(wellBucket);
let carried = null;
/** (1.3.2) What he has in his arms (null: nothing). */
function carry(what) {
  if (carried) { hero.group.remove(carried); carried = null; }
  hero.anim.carry = !!what;
  wellBucket.visible = what !== 'water';
  if (!what) return;
  carried = what === 'water' ? makeBucket(true) : makeArmful();
  carried.position.set(0, what === 'water' ? 0.36 : 0.5, 0.24); // held out in front, at his arms (he is about a metre tall)
  hero.group.add(carried);
}
function setVigour(v) {
  world.setVigour(1, v);
  if (net && net.ready) net.send({ t: 'vig', v });
}
let day = null; // { n, at (task), task state }
const herbMeshes = [];
function glint(x, z, size = 0.32, look = 'leaf') {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 30);
  const tone = look === 'frost' ? '190,225,255' : look === 'clover' ? '215,170,255' : '190,240,190'; // (1.5.1) a frostbell's glint is ice-blue; (1.5.4) clover, purple
  r.addColorStop(0, 'rgba(240,250,255,1)'); r.addColorStop(0.3, `rgba(${tone},0.55)`); r.addColorStop(1, `rgba(${tone},0)`);
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  sp.scale.setScalar(size);
  sp.position.set(x, heightAt(x, z) + 0.25, z); // (1.5.1) on the ground where it grows (it floated over hollows)
  view.scene.add(sp);
  return sp;
}
function companyHome() {
  if (company.rowan) company.rowan.sheathe(true); // (0.99.25) in town his sword stays at his hip
  for (const who of ['rowan', 'ilse', 'juni', 'sorrel']) {
    if (!company[who]) company[who] = new Actor(view.scene, who, { beastMesh: () => new THREE.Group() });
    const [x, z] = HOME_SPOTS[who];
    company[who].place(x, z).face(HOME.door.x, HOME.door.z);
    company[who].loop(who === 'rowan' ? 'arms' : who === 'sorrel' ? 'look' : 'idle');
  }
  if (company.odile) company.odile.place(...atGuildOdile());
}
const atGuildOdile = () => ODILE_OUT; // (1.5.1) by the hall's door (the Glass is inside)
async function startDay(n, first = false) {
  day = { n, at: 0 };
  story.day = n;
  saveStory(story);
  setVigour(VIGOUR[n]);
  setFog(DAY_FOG[n], 2);
  companyHome();
  questRun = { update(dt) { for (const a of Object.values(company)) a.update(dt); if (day && day.tick) day.tick(dt); } };
  if (!first) { me.x = HOME.door.x + 1.5; me.z = HOME.door.z; prev.x = me.x; prev.z = me.z; }
  showQuest();
  startTask();
}
function startTask() {
  uses.clear();
  for (const m of herbMeshes.splice(0)) view.scene.remove(m);
  carry(null);
  const D = DAYS[day.n], T = D.tasks[day.at];
  day.tick = null;
  if (T.start) bark(T.start);
  showQuest();
  const finish = () => { if (T.done) bark(T.done); day.at++; startTask(); };
  if (T.kind === 'fetch') {
    let n = 0, carrying = false;
    const from = T.from === 'well' ? WELL_AT : WOODPILE;
    uses.add({ at: from, r: 2.4, label: T.from === 'well' ? 'Fill the bucket' : 'Pick up firewood', when: () => !carrying, fn: () => { carrying = true; carry(T.from === 'well' ? 'water' : 'wood'); if (n === 0 && T.got) bark(T.got); } });
    uses.add({ at: () => company[T.to], r: 2.4, label: 'Hand it over', when: () => carrying, fn: () => {
      carrying = false; carry(null); n++; day.n2 = n;
      if (n >= T.need) finish(); else { if (T.each && T.each[n - 1]) bark(T.each.slice(n - 1, n + (n === 1 ? 1 : 0))); showQuest(); }
    } });
    day.marker = () => (carrying ? company[T.to] : from);
  } else if (T.kind === 'follow') {
    // Rowan runs the route; he waits (and calls) if you fall behind
    const r = company.rowan;
    let i = 0, waitT = 0, waits = 0, going = false;
    day.marker = () => r;
    day.tick = (dt) => {
      if (going) return;
      const d = Math.hypot(me.x - r.x, me.z - r.z);
      if (d > 9) { waitT -= dt; if (waitT <= 0) { bark([T.wait[waits++ % T.wait.length]]); waitT = 6; } r.loop('idle'); return; }
      if (i >= RUN_ROUTE.length) { day.tick = null; r.loop('arms'); return finish(); }
      const p = RUN_ROUTE[i++];
      going = true;
      r.walkTo(p.x, p.z, { run: true, speed: 3.4 + VIGOUR[day.n] }).then(() => { going = false; });
    };
  } else if (T.kind === 'gather') {
    let n = 0;
    const ilse = company.ilse;
    // out through the plaza and up the north road (not through the houses), to the meadow
    ilse.walkPath([{ x: -6, z: 2 }, { x: 2, z: -6 }, { x: 2.2, z: -16 }, { x: 1.8, z: -30 }, { x: 0.5, z: -44 }, { x: HERBS[0].x - 2, z: HERBS[0].z + 2 }], { run: true }).then(() => ilse.loop('crouch')); // ((1.5.14) at a run: walking, a player reached the meadow long before her)
    for (const [k, h] of HERBS.entries()) {
      const m = glint(h.x, h.z);
      herbMeshes.push(m);
      const u = { at: h, r: 1.9, label: 'Pick the silverleaf', fn: () => { view.scene.remove(m); uses.delete(u); n++; day.n2 = n; if (n >= HERBS.length) { ilse.loop('idle'); finish(); } else { if (T.each && T.each[n - 1]) bark([T.each[n - 1]]); showQuest(); } } };
      uses.add(u);
      void k;
    }
    day.marker = () => HERBS.find((h, k) => herbMeshes[k] && herbMeshes[k].parent) || HERBS[0];
  } else if (T.kind === 'lesson') {
    const s2 = company.sorrel;
    s2.place(...HOME_SPOTS.sorrel).face(WELL.x, WELL.z);
    uses.add({ at: () => s2, r: 2.6, label: 'Sit with Sorrel', fn: async () => { uses.clear(); await runScene(lessonScene); questRun = { update(dt) { for (const a of Object.values(company)) a.update(dt); } }; finish(); } });
    day.marker = () => s2;
  } else if (T.kind === 'sleep') {
    companyHome(); // everyone home for the night (Ilse back from the meadow)
    uses.add({ at: HOME.door, r: 2.4, label: 'Sleep', fn: () => sleep() });
    day.marker = () => HOME.door;
  }
}
async function sleep() {
  uses.clear();
  const D = DAYS[day.n], next = day.n + 1;
  const last = next >= DAYS.length;
  await runScene(nightScene, D.night, last ? ['The morning of the Telling.', 'Rowan is at the door before the sun is up.'] : DAYS[next].morning);
  if (!last) return startDay(next);
  // the days are done: to the Guild
  day = null;
  setVigour(1);
  me.x = HOME.door.x + 1.5; me.z = HOME.door.z; prev.x = me.x; prev.z = me.z;
  setStage('crystal');
  toast('Quest complete: Days with the Hounds', 'New quest: The Telling Glass');
  companyHome();
  bark([['rowan', 'Today\'s the day. The Guild hall\'s the stone one with the red banners, north of the plaza. We\'ll walk you over.']]);
  toGuild(true);
}

// ---- (0.99.26) Quest 4, When It Counts: a year on; the ashen wolves; Vesper; Ilse; the Link wakes
function startAmbush() {
  uses.clear();
  bark([['rowan', 'Sprout. A word, when you have one.']]);
  uses.add({ at: () => company.rowan, r: 2.6, label: 'Talk to Rowan', fn: playYear });
}
async function playYear() {
  uses.clear();
  goSolo('This part of the story is played alone');
  await runScene(yearScene);
  setStage('hunt');
  startHunt();
}
let hunt = null; // { wolves, left }
const airOf = new Map(); // (0.99.35) pid -> { y, at }: others' height off the ground (from the server)

// ---- (0.99.35) Moving well: the tricks, learned by doing them (H shows the list; none of it is needed)
const TRICKS = [
  { id: 'bhop', text: 'Bunny hop: <span class="k">Space</span> again the moment you land, three times running', need: 3 },
  { id: 'slideJump', text: 'Slide: <span class="k">C</span> while running, then <span class="k">Space</span> out of it for a long leap' },
  { id: 'jump2', text: 'Double jump: <span class="k">Space</span> again in the air' },
  { id: 'kick', text: 'Wall kick: in the air beside a tree, a rock or a wall, <span class="k">Space</span> (it gives your double jump back)' },
  { id: 'rock', text: 'Stand on top of a rock or a roof taller than you' },
  { id: 'launch', text: 'Berserker: <span class="k">Space</span> as Skyfall lands (a bounce). Sharpshooter: look down in mid-air and shoot (a recoil)' },
  // (1.3) fighting well
  { id: 'finisher', text: 'A full string: click four times in a row, and the fourth blow is the big one' },
  { id: 'fullHeavy', text: 'Perfect release: hold <span class="k">left click</span> and let go just as the ring fills (not after)' },
  { id: 'perfect', text: 'Perfect dodge: <span class="k">Shift</span> as the ring closes on the diamond over a beast (its blow landing)' },
  { id: 'counter', text: 'Counter: strike straight after a perfect dodge' },
  { id: 'plunge', text: 'With a sword or fists: jump, and strike in the air to plunge onto what is below' },
  // (1.5.1) using the land
  { id: 'slam', text: 'Berserker (or fists): knock a beast into a tree, a rock, a wall or a barrel with a heavy blow or a string\'s last: a slam. Sharpshooter: pin one against something solid with a full Charged Shot, or bank a Ricochet off a tree' },
];
let hopRun = 0;
function showTricks() {
  const got = story.tricks || {};
  $('tricks-list').innerHTML = TRICKS.map((t) => `<span class="step ${got[t.id] ? 'done' : ''}">${got[t.id] ? '✓' : '·'} ${t.text}${t.need && !got[t.id] ? ` (${Math.min(hopRun, t.need)}/${t.need})` : ''}</span>`).join('');
}
function learnt(id) {
  story.tricks = story.tricks || {};
  if (story.tricks[id]) return;
  story.tricks[id] = true;
  saveStory(story);
  gainXp(TRICK_XP, 'a trick learned');
  const t = TRICKS.find((q) => q.id === id);
  const left = TRICKS.filter((q) => !story.tricks[q.id]).length;
  toast(left ? 'Trick learned' : 'Every trick learned', left ? t.text.replace(/<[^>]+>/g, '') : 'You move like Juni now. She will be furious.');
  showTricks();
  featureCheck();
}
/** Your own moves, as the sim reports them: which tricks they were. */
function trickEvent(ev) {
  if (ev.type !== 'cast' || !isMe(ev.pid)) return;
  if (ev.skill === 'jump') { hopRun = ev.bhop ? hopRun + 1 : 0; if (hopRun >= 3) learnt('bhop'); else if (!$('howto').classList.contains('hidden')) showTricks(); }
  else if (ev.skill === 'slideJump') learnt('slideJump');
  else if (ev.skill === 'jump2') learnt('jump2');
  else if (ev.skill === 'kick') learnt('kick');
  else if (ev.skill === 'bounce' || ev.skill === 'recoil') learnt('launch');
  else if (ev.skill === 'basic' && ev.n === 3) learnt('finisher');
  else if (ev.skill === 'heavy' && ev.perfect) learnt('fullHeavy');
  else if (ev.skill === 'dodge' && ev.perfect) learnt('perfect');
  else if (ev.skill === 'counter') learnt('counter');
  else if (ev.skill === 'plunge') learnt('plunge');
}
/**
 * (0.99.29) The Hounds fight alongside you on a hunt: `foes()` the beasts being hunted. Rowan cuts, Juni shoots,
 * Sorrel burns; their blows are smaller than yours (the kills are meant to be yours), and Rowan says so once.
 */
const HOUND_HIT = { rowan: 10, juni: 8, sorrel: 9 };
function houndsFight(foes) {
  return {
    foes,
    call: () => bark([['rowan', 'We\'ll hold the flanks. The kill\'s yours, Sprout: that\'s how you learn.']]),
    strike(who, b, a) {
      if (b.dead || !world.players.get(1)) return;
      if (who === 'juni') { const d = Math.hypot(b.x - a.x, b.z - a.z) || 1; fx.shot({ x: a.x, z: a.z, dx: (b.x - a.x) / d, dz: (b.z - a.z) / d, speed: 45, range: Math.max(0, d - 0.6), kind: 'arrow', y: heightAt(a.x, a.z) + 1.3 }); }
      if (who === 'sorrel') fx.ring(b.x, b.z, 1.2, 0xff8a3a, 0.4);
      world.hurt(b, world.players.get(1), HOUND_HIT[who]);
      world.drawn(b, who); // (1.5.16) it may turn on whoever struck it
    },
    allies: (who, a) => world.setAlly(who, a.x, a.z),
  };
}
function startHunt() {
  // set out along the west road, the Hounds behind you
  me.x = ROAD_IN.x + 16; me.z = ROAD_IN.z + 2; prev.x = me.x; prev.z = me.z;
  yaw = Math.PI; pitch = 0.2;
  for (const who of ['rowan', 'ilse', 'juni', 'sorrel']) {
    if (!company[who]) company[who] = new Actor(view.scene, who, { beastMesh: () => new THREE.Group() });
    company[who].place(me.x + 3 + Math.random() * 2, me.z + (Math.random() - 0.5) * 4);
  }
  company.rowan.draw(true);
  setVigour(1);
  const wolves = ASHEN_AT.map((p) => world.borrowBeast('wolf', p.x, p.z, { story: 'ashen' })).filter(Boolean);
  hunt = { wolves, left: wolves.length, done: false };
  const f = follow(company, world.land, houndsFight(() => hunt.wolves.filter((b) => b.story === 'ashen')));
  questRun = { update(dt) { f.update(dt, me); } };
  toast('When It Counts', 'Four ashen wolves, near the glade');
  bark([['juni', 'Ash in the air. Smell that? Like a cold fireplace.'], ['rowan', 'Spread out. Not too far. Sprout, with me.']]);
  showQuest();
}
function huntEvent(ev) {
  if (!hunt || ev.type !== 'die' || ev.story !== 'ashen') return;
  hunt.left--;
  showQuest();
  if (hunt.left === 2) bark([['juni', 'Two more! They\'re not running. Wolves always run.']]);
  if (hunt.left > 0) return;
  hunt.done = true;
  showQuest(); // (1.1.4) the tracker moves on too ('Sorrel says something is wrong at the glade'): the bot found it stuck on 4/4
  bark([['rowan', 'That\'s all of them.'], ['sorrel', 'Rowan. The glade. Something\'s wrong at the glade.']]);
  const f = follow(company, world.land);
  questRun = { update(dt) { f.update(dt, me); if (Math.hypot(me.x - TEAR.x, me.z - TEAR.z) < 13) playVesper(); } };
}
// the fights: Vesper is one of the land's golems with his own numbers, drawn as a man
let boss = null; // { b (sim), stage: 1 or 2, t, healT }
function syncVesper(dt) {
  const v = company.vesper, b = boss && boss.b;
  if (!v || !b) return;
  // (1.2.1) eased after the sim, not set to it: the sim moves him 30 times a second, so on a faster screen he stood
  // still one frame and jumped the next (the jitter, worst in close-up), and he turned in a single frame
  const d = Math.hypot(b.x - v.x, b.z - v.z);
  if (d > 3 || !(dt > 0)) v.place(b.x, b.z, b.facing);
  else {
    const k = Math.min(1, dt * 14), turn = Math.atan2(Math.sin(b.facing - v.facing), Math.cos(b.facing - v.facing));
    v.place(v.x + (b.x - v.x) * k, v.z + (b.z - v.z) * k, v.facing + turn * Math.min(1, dt * 10));
  }
  if (v.looping !== 'idle' && !v.once && !v.held) v.loop('idle'); // (0.99.27) walking or running: his own feet decide
}
const fightRun = { update(dt) { for (const [who, a] of Object.entries(company)) if (who !== 'vesper') a.update(dt); if (company.vesper) company.vesper.update(dt); syncVesper(dt); fightTick(dt); } };
async function playVesper() {
  questRun = null;
  await runScene(vesperScene);
  const b = world.borrowBeast('golem', VESPER_FROM.x, VESPER_FROM.z, { story: 'vesper', def: VESPER, ward: 0.02, hidden: true });
  b.state = 'chase'; b.target = 1;
  boss = { b, stage: 1, t: 0, healT: 4 };
  for (const who of ['rowan', 'juni', 'sorrel']) company[who].loop('idle');
  bark([['vesper', 'Go on. Hit me. I\'d like to see what you\'ve got.']]);
  questRun = fightRun;
}
function fightTick(dt) {
  if (!boss || cutscene.active) return;
  boss.t += dt;
  // (1.5.1) the Hounds stand where the scene left them: whoever he walks into steps aside (he walked through Ilse)
  for (const [who, a] of Object.entries(company)) {
    if (who === 'vesper' || !a || boss.b.dead) continue;
    const dx = a.x - boss.b.x, dz = a.z - boss.b.z, d = Math.hypot(dx, dz), want = 1.15;
    if (d < want) { const k = d > 0.01 ? want / d : 0; a.x = d > 0.01 ? boss.b.x + dx * k : boss.b.x + want; a.z = d > 0.01 ? boss.b.z + dz * k : boss.b.z; if (world.land) world.land.pushOut(a, 0.35); a.sync(); }
  }
  vesperSpells(dt); // (1.5.1) his magic, from range and close
  if (boss.stage === 1) {
    // Ilse keeps him on his feet; he cannot touch Vesper; it ends when it must
    boss.healT -= dt;
    const ilse = company.ilse;
    if (boss.t > 2.5 && ilse && ilse.looping !== 'idle' && !ilse.once) ilse.loop('idle');
    if (boss.healT <= 0 && ilse) {
      boss.healT = 6;
      ilse.face(me.x, me.z);
      ilse.play('cast');
      fx.ring(me.x, me.z, 1.3, 0x8fff9a, 1.0);
      me.hp = Math.min(me.maxHp, me.hp + me.maxHp * 0.22);
      if (boss.t < 9) bark([['ilse', 'I\'ve got you, Sprout! Keep moving!']]);
    }
    if ((boss.t > 7 || boss.hits >= 3) && !boss.warned) { boss.warned = true; bark([['', 'Nothing you do so much as marks him.']]); }
    // (0.99.30) it ends when he has had enough of being hit (an archer keeping her distance is never hurt), or he of you
    if (boss.t > 20 || (boss.hits || 0) >= 8 || me.hp < me.maxHp * 0.35) { boss.stage = 0; playDeath(); }
  } else if (boss.stage === 2) {
    if (me.hp < me.maxHp * 0.25) me.hp = me.maxHp * 0.25; // the Link holds him up
    // (1.3.2) the Phasewalk, the first time: as his next blow comes, the Link pulls you between moments, and teaches
    // you the perfect dodge and the counter in slowed time (see phaseLesson)
    boss.t2 = (boss.t2 || 0) + dt;
    const b = boss.b;
    if (!boss.lesson && !story.phase && boss.t2 > 2 && b.wind && b.swipeT < 0.45 && Math.hypot(b.x - me.x, b.z - me.z) < 4.5) phaseLesson('start');
    if (boss.lesson) phaseLesson('tick', null, dt);
    if (boss.b.hp < boss.b.maxHp * 0.1) { boss.stage = 0; playAfter(); }
    else if (boss.b.hp < boss.b.maxHp * 0.4 && !boss.said2) { boss.said2 = true; bark([['vesper', 'Stop. That\'s... enough. I said that\'s enough!']]); }
    else if (boss.b.hp < boss.b.maxHp * 0.75 && !boss.said) { boss.said = true; bark([['vesper', 'Ha! A scratch. Do it again. I want to see how.']]); }
  }
}
/**
 * (1.5.1) Vesper's magic: he is not a brute who only walks at you. Every few seconds, by how far off you are:
 *   Ash Bolts   (far)   three bolts thrown where you stand, each marked on the ground before it lands
 *   Tear Lance  (far)   a lane torn straight through you, marked, then struck end to end
 *   Ashfall     (near)  a ring of marks round you and one under you, falling one after another
 *   Rift Step   (near)  gone in a breath of ash, and behind you, his blow already coming
 * Every mark can be read and dodged; a dodge through it takes nothing. Not while a scene plays, during the Phasewalk
 * lesson, or while time holds him.
 */
const VESPER_MAGIC = { first: 3.0, every: [3.2, 4.4], bolt: { n: 3, gap: 0.35, warn: 0.95, r: 1.4, dmg: 16 }, lance: { len: 16, w: 2.2, warn: 1.1, dmg: 34 }, fall: { n: 5, around: 3.2, gap: 0.16, warn: 1.25, r: 1.8, dmg: 22 }, step: { after: 0.45, behind: 2.2 } };
const boltGeo = new THREE.SphereGeometry(0.22, 10, 8), boltMat = new THREE.MeshBasicMaterial({ color: 0xc27aff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
/** (1.5.1) A scene cuts in: whatever he had thrown is gone. */
function vesperClear() {
  for (const P of (boss && boss.pending) || []) if (P.bolt) view.scene.remove(P.bolt);
  if (boss) { boss.pending = []; boss.castAt = undefined; }
}
function vesperSpells(dt) {
  const b = boss && boss.b, v = company.vesper;
  if (!b || b.dead || boss.lesson || boss.stage === 0) return;
  boss.clock = (boss.clock || 0) + dt;
  // what is on its way: marks waiting to land, bolts in flight
  for (let i = (boss.pending || []).length - 1; i >= 0; i--) {
    const P = boss.pending[i];
    if (P.bolt) {
      const k = Math.min(1, (boss.clock - P.from) / (P.at - P.from));
      P.bolt.position.set(P.sx + (P.x - P.sx) * k, P.sy + (heightAt(P.x, P.z) + 0.3 - P.sy) * k + Math.sin(k * Math.PI) * 1.6, P.sz + (P.z - P.sz) * k);
    }
    if (boss.clock < P.at) continue;
    boss.pending.splice(i, 1);
    if (P.bolt) view.scene.remove(P.bolt);
    P.land();
  }
  if (b.held || b.stunUntil > world.time) return;
  if (boss.castAt === undefined) boss.castAt = boss.clock + VESPER_MAGIC.first;
  if (boss.clock < boss.castAt) return;
  const [lo, hi] = VESPER_MAGIC.every;
  boss.castAt = boss.clock + lo + Math.random() * (hi - lo);
  const d = Math.hypot(me.x - b.x, me.z - b.z);
  const pick = d > 6 ? (Math.random() < 0.6 ? 'bolt' : 'lance') : boss.stage === 2 && Math.random() < 0.45 ? 'step' : 'fall';
  boss.used = boss.used || {};
  const firstTime = !boss.used[pick];
  boss.used[pick] = true;
  if (v) { v.face(me.x, me.z); v.play('cast', { speed: 1.1, fade: 0.15 }); }
  b.facing = Math.atan2(me.z - b.z, me.x - b.x);
  const later = (after, land, extra = {}) => { (boss.pending = boss.pending || []).push({ at: boss.clock + after, land, ...extra }); };
  // a blow that lands where it was marked: on you if you are in it and not mid-dodge
  const strike = (x, z, r, dmg) => {
    fx.ring(x, z, r, 0xb46aff, 0.5);
    fx.puff(x, z, 0x6a4a8a);
    sound.play('slam', x, z);
    if (!me.dead && Math.hypot(me.x - x, me.z - z) < r + 0.25 && !(me.guard > 0) && !(me.phaseT > 0)) world.harm(me, dmg, b);
  };
  if (pick === 'bolt') {
    const B = VESPER_MAGIC.bolt;
    if (firstTime) bark([['vesper', 'You run well. Run from this.']]);
    for (let i = 0; i < B.n; i++) {
      const lead = i === 0 ? 0 : 1.6;
      const tx = me.x + (Math.random() - 0.5) * lead * 2, tz = me.z + (Math.random() - 0.5) * lead * 2;
      later(i * B.gap, () => {
        fx.warn(tx, tz, B.r, B.warn);
        const bolt = new THREE.Mesh(boltGeo, boltMat);
        bolt.position.set(b.x, heightAt(b.x, b.z) + 1.6, b.z);
        view.scene.add(bolt);
        later(B.warn, () => strike(tx, tz, B.r, B.dmg), { bolt, from: boss.clock, sx: b.x, sy: heightAt(b.x, b.z) + 1.6, sz: b.z, x: tx, z: tz });
      });
    }
  } else if (pick === 'lance') {
    const L = VESPER_MAGIC.lance, f = b.facing;
    if (firstTime) bark([['vesper', 'Straight through. Like the tear.']]);
    fx.lane(b.x, b.z, f, L.len, L.w, L.warn);
    const x0 = b.x, z0 = b.z, cx = Math.cos(f), cz = Math.sin(f);
    later(L.warn, () => {
      for (let s = 2; s < L.len; s += 3) fx.ring(x0 + cx * s, z0 + cz * s, 1.2, 0xd8a0ff, 0.4);
      sound.play('crash', x0 + cx * 6, z0 + cz * 6);
      const along = (me.x - x0) * cx + (me.z - z0) * cz, across = Math.abs(-(me.x - x0) * cz + (me.z - z0) * cx);
      if (!me.dead && along > 0 && along < L.len && across < L.w / 2 + 0.25 && !(me.guard > 0) && !(me.phaseT > 0)) world.harm(me, L.dmg, b);
    });
  } else if (pick === 'fall') {
    const F = VESPER_MAGIC.fall;
    if (firstTime) bark([['vesper', 'Ash falls. It always falls.']]);
    const a0 = Math.random() * Math.PI * 2;
    const spots = [[me.x, me.z]];
    for (let i = 1; i < F.n; i++) { const a = a0 + (i / (F.n - 1)) * Math.PI * 2; spots.push([me.x + Math.cos(a) * F.around, me.z + Math.sin(a) * F.around]); }
    spots.forEach(([x, z], i) => { fx.warn(x, z, F.r, F.warn + i * F.gap); later(F.warn + i * F.gap, () => strike(x, z, F.r, F.dmg)); });
  } else {
    const S = VESPER_MAGIC.step;
    if (firstTime) bark([['vesper', 'Behind you.']]);
    fx.puff(b.x, b.z, 0x2a1a3a); fx.ring(b.x, b.z, 1.6, 0x6a3a9a, 0.4);
    sound.play('phaseIn', b.x, b.z);
    later(S.after, () => {
      if (b.dead) return;
      const away = Math.atan2(me.z - b.z, me.x - b.x); // he comes out on your far side
      let nx = me.x + Math.cos(away) * S.behind, nz = me.z + Math.sin(away) * S.behind;
      const o = { x: nx, z: nz };
      world.land.pushOut(o, 0.6);
      b.x = o.x; b.z = o.z;
      b.facing = Math.atan2(me.z - b.z, me.x - b.x);
      b.swipeT = 0; // his blow comes at once (wound up: you see it)
      fx.puff(b.x, b.z, 0x2a1a3a); fx.ring(b.x, b.z, 1.6, 0x6a3a9a, 0.4);
      sound.play('phaseOut', b.x, b.z);
    });
  }
}
/**
 * (1.3.2) The Phasewalk lesson, in the fight with Vesper, just after the Link wakes. His blow is held (it lands only
 * when you move): Shift, a perfect dodge; then a click, the counter; then the gauge is yours, full, and V tries it.
 */
function phaseLesson(what, ev, dt = 0) {
  const L = boss && boss.lesson, b = boss && boss.b;
  const show = (html) => { $('lesson').innerHTML = html; $('lesson').classList.toggle('hidden', !html); };
  if (what === 'start') {
    boss.lesson = { step: 'dodge' };
    if (b) b.ward = 0.02; // (he will not be hurt until you have learned it: the lesson is the way through)
    world.openPhase(1);
    if (net && net.ready) net.send({ t: 'phaseOn' });
    if (!net) me.phaseT = 99; // (held until the lesson is done; alone only: together the server would not let him be that fast unasked)
    sound.play('phaseIn', me.x, me.z);
    screenFx('flash', 200);
    show('The Link pulls you between moments. <b>Shift</b> step out of his blow, as it comes');
    return;
  }
  if (!L) return;
  if (what === 'tick') {
    if (L.step === 'dodge' && b && !b.dead) { b.wind = true; b.swipeT = 0.25; b.target = 1; } // his blow waits on you
    if (L.step === 'counter') me.counterT = Math.max(me.counterT || 0, 0.6);
    if (L.step === 'done' && (L.t -= dt) <= 0) { show(''); boss.lesson = null; }
    return;
  }
  if (what === 'cast' && isMe(ev.pid)) {
    if (L.step === 'dodge' && ev.skill === 'dodge') {
      if (ev.perfect) { L.step = 'counter'; show('Perfect. Now <b>left click</b> strike back: a counter'); }
      else show('Closer. Wait for his hand to come down, then <b>Shift</b>');
    } else if (L.step === 'counter' && ev.skill === 'counter') {
      L.step = 'done';
      if (b) b.ward = null; // (the counter itself lands in full)
      L.t = 6;
      if (!net) me.phaseT = 0.5;
      story.phase = true;
      saveStory(story);
      world.openPhase(1, true); // full, to try at once
      drawSkills();
      toast('Phasewalk', 'Half a step into the other side, where time stands still: the beasts round you are held (even Vesper slows), your path strikes through the other side, and every blow kept lands at once when time lets go. It fills when you fight well (perfect dodges, counters, perfect releases, full strings). V when it is full.');
      show('<b>V</b> Phasewalk: it is full. Use it');
      bark([['vesper', '...What did you just do?']]);
    } else if (L.step === 'done' && ev.skill === 'phase') { show(''); boss.lesson = null; } // tried it: the lesson is over
  }
}
function vesperEvent(ev) {
  if (ev.type === 'cast' && boss && boss.lesson) phaseLesson('cast', ev);
  if (!boss || ev.id !== boss.b.id) return;
  if (ev.type === 'hit' && boss.stage === 1) boss.hits = (boss.hits || 0) + 1;
  if (ev.type === 'swipe' && company.vesper) { company.vesper.play('cast', { speed: 0.9, fade: 0.2 }); fx.ring(boss.b.x, boss.b.z, 2.2, 0x2a0a3a, 0.35); } // (0.99.30) unhurried, blended in (it snapped)
}
async function playDeath() {
  vesperClear();
  boss.b.state = 'idle';
  boss.b.target = 0;
  boss.b.stunUntil = world.time + 1e6; // still while the scene plays
  await runScene(deathScene);
  boss.b.stunUntil = 0;
  boss.b.ward = null;
  boss.b.state = 'chase'; boss.b.target = 1;
  boss.stage = 2;
  questRun = fightRun; // (a scene clears the quest's own running: back to the fight)
  bark([['vesper', 'Show me.']]);
}
function wakeLink() {
  story.linked = true;
  saveStory(story);
  linkAwake = true;
  me.linked = true;
  me.surge = 3; // (the first waking: far stronger than he will be again for a long while)
  world.refit(me, true);
  drawLink();
  toast('The Dimension Link wakes', 'Your Eternal gear lends you its strength in Lacuna now');
}
cutscene.ctx.wakeLink = wakeLink;
cutscene.ctx.heroStrike = () => { hero.anim.start = true; hero.anim.period = 0.5; }; // (0.99.27) a blow, in a scene
async function playAfter() {
  vesperClear();
  boss.b.state = 'idle'; boss.b.target = 0; boss.b.stunUntil = world.time + 1e6;
  boss.b.hp = Math.max(1, boss.b.hp); // (he does not fall to a stray hit while the scene plays: the hero ends it)
  await runScene(afterScene);
  // done: Vesper is dead, by the hero's hand; Ilse is gone
  boss.b.dead = true; boss.b.diedAt = 1e12; boss.b.hidden = false;
  story.vesper = 'dead';
  boss = null;
  me.surge = 0;
  if (company.vesper) { company.vesper.remove(); delete company.vesper; }
  if (company.ilse) { company.ilse.remove(); delete company.ilse; }
  story.ilse = 'gone';
  setStage('mourning');
  toast('Quest complete: When It Counts', 'New quest: Word Gets Around');
  toMourning();
  playThessaly();
}
/** (0.99.27) Weeks later: Thessaly of the Ninth Hand, at the training ground. */
async function playThessaly() {
  if (story.thessaly) return startSpring();
  await runScene(thessalyScene);
  story.thessaly = true;
  saveStory(story);
  toMourning();
  showQuest();
  startSpring();
}

// ---- (0.99.29) Quest 5, Word Gets Around: three contracts across the land, then the Guild
function startSpring() {
  uses.clear();
  setTimeout(() => bark([['rowan', 'Sprout. When you\'re ready. The Guild\'s been asking for us.']]), 2500);
  uses.add({ at: () => company.rowan, r: 2.6, label: 'Talk to Rowan', fn: playSpring });
}
async function playSpring() {
  uses.clear();
  goSolo('This part of the story is played alone');
  await runScene(springScene);
  story.done = [];
  setStage('contracts');
  startContracts();
}
let job = null; // { c (the contract), foes, left }
function startContracts() {
  for (const who of ['rowan', 'juni', 'sorrel']) {
    if (!company[who]) company[who] = new Actor(view.scene, who, { beastMesh: () => new THREE.Group() });
    if (Math.hypot(company[who].x - me.x, company[who].z - me.z) > 8) company[who].place(me.x + 2 + Math.random() * 2, me.z + (Math.random() - 0.5) * 3);
  }
  company.rowan.draw(true);
  setVigour(1);
  const done = new Set(story.done || []);
  const left = CONTRACTS.filter((c) => !done.has(c.id));
  if (!left.length) return toReport();
  job = { list: left.map((c) => ({ c, foes: c.at.map((p) => world.borrowBeast(c.type, p.x, p.z, { story: 'ashen', job: c.id, def: c.def })).filter(Boolean), said: false })) };
  for (const j of job.list) j.left = j.foes.length;
  const f = follow(company, world.land, houndsFight(() => job.list.filter((q) => q.left > 0).flatMap((q) => q.foes).filter((b) => b.story === 'ashen')));
  questRun = { update(dt) {
    f.update(dt, me);
    // (1.4.2) a contract's foes are the story's, made on this page: on the shared land they could not be seen or
    // struck (the marker pointed at nothing). Near one, the land is walked alone, as the other story parts are
    // (1.5.1) online, the contract is played alone at once (see storyFoesOut): its foes are this page's
    for (const j of job.list) if (!j.said && j.left > 0 && j.foes.some((b) => !b.dead && b.story === 'ashen' && Math.hypot(b.x - me.x, b.z - me.z) < 22)) { j.said = true; bark(j.c.near); }
  } };
  toast('Word Gets Around', left.map((c) => c.title).join(' · '));
  showQuest();
}
function contractEvent(ev) {
  if (!job || ev.type !== 'die' || ev.story !== 'ashen') return;
  const j = job.list.find((q) => q.foes.some((b) => b.id === ev.id));
  if (!j || j.left <= 0) return;
  j.left--;
  if (j.left > 0) return showQuest();
  story.done = [...(story.done || []), j.c.id];
  saveStory(story);
  bark(j.c.done);
  toast('Contract done', j.c.title);
  if (job.list.every((q) => q.left <= 0)) setTimeout(toReport, 4000);
  showQuest();
}
function toReport() {
  job = null;
  setStage('report');
  toast('Word Gets Around', 'Report to Magistra Odile at the Guild');
  bark([['rowan', 'That\'s all three. Back to the Guild, and Sorrel can tell Odile what he\'s been muttering about.']]);
  const f = follow(company, world.land);
  questRun = { update(dt) { f.update(dt, me); if (Math.hypot(me.x - DOOR.x, me.z - DOOR.z) < 6) playReport(); /* (1.5.1) in at the hall's door */ } };
  showQuest();
}
async function playReport() {
  questRun = null;
  if (!company.odile) company.odile = new Actor(view.scene, 'odile', { beastMesh: () => new THREE.Group() });
  crowd.keepOut = { x: CRYSTAL.x, z: CRYSTAL.z, r: 7.5 };
  await runScene(reportScene);
  crowd.keepOut = null;
  story.rank = 'E';
  setStage('invitation');
  toast('Quest complete: Word Gets Around', 'Guild rank E (provisional)');
  for (const who of ['rowan', 'juni', 'sorrel', 'odile']) if (company[who]) company[who] = cutscene.keep(who) || company[who];
  if (company.dace) { company.dace.remove(); delete company.dace; }
  questRun = atGuild(company);
  showQuest();
  startInvitation();
}

// ---- (1.0) Quest 6, An Invitation: the letter, the watchtower, the wards, the circle (the end of Act I)
function hounds() {
  // (1.1.2) new ones (a page loaded mid-quest) stand by the hero, not wherever an actor starts
  ['rowan', 'juni', 'sorrel'].forEach((who, k) => { if (!company[who]) company[who] = new Actor(view.scene, who, { beastMesh: () => new THREE.Group() }).place(me.x + 2 * Math.cos(k * 2.1), me.z + 2 * Math.sin(k * 2.1)); });
  if (company.ilse) { company.ilse.remove(); delete company.ilse; }
}
function startInvitation() {
  uses.add({ at: HOME.door, r: 2.6, label: 'Pick up the letter', fn: playLetter });
  setTimeout(() => bark([['juni', 'Sprout! There\'s a letter under the door. It says Sprout on it. In ink!']]), 4000);
}
async function playLetter() {
  uses.clear();
  goSolo('This part of the story is played alone');
  hounds();
  await runScene(letterScene);
  setStage('tower');
  startTower();
}
function startTower() {
  hounds();
  company.rowan.draw(true);
  const f = follow(company, world.land);
  questRun = { update(dt) { f.update(dt, me); if (Math.hypot(me.x - WATCHTOWER.x, me.z - WATCHTOWER.z) < 16) playTower(); } };
  toast('An Invitation', 'The old watchtower on the north ridge');
  showQuest();
}
async function playTower() {
  questRun = null;
  goSolo('This part of the story is played alone');
  await runScene(towerScene);
  setStage('wards');
  startWards();
}
const wardMeshes = [];
let wards = null; // [{ w, foes, broken }]
function startWards() {
  hounds();
  company.rowan.draw(true);
  story.wardsDone = story.wardsDone || [];
  wards = WARDS.map((w, i) => {
    const broken = story.wardsDone.includes(i);
    const foes = [];
    if (!broken) for (const [kind, n] of w.foes) for (let k = 0; k < n; k++) {
      const F = FOES[kind], a = (k / n) * Math.PI * 2;
      const b = world.borrowBeast(F.type, w.x + Math.cos(a) * 2.6, w.z + Math.sin(a) * 2.6, { story: 'unbound', look: F.look, def: F.def });
      if (b) foes.push(b);
    }
    if (!broken && !wardMeshes[i]) {
      // a ward: a black standing stone, a violet glow round its foot
      const g = new THREE.Group();
      const stone = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 2.2, 6), new THREE.MeshStandardMaterial({ color: 0x15121a, roughness: 0.9, emissive: 0x2a0a40, emissiveIntensity: 0.6 }));
      stone.position.y = 1.1;
      const glow = new THREE.Mesh(new THREE.RingGeometry(0.6, 1.3, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x8a3ac0, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
      glow.position.y = 0.06;
      g.add(stone, glow);
      g.position.set(w.x, heightAt(w.x, w.z), w.z);
      view.scene.add(g);
      wardMeshes[i] = g;
    }
    return { w, i, foes, broken };
  });
  uses.clear();
  wards.forEach((W) => uses.add({ at: W.w, r: 2.4, label: 'Break the ward', when: () => !W.broken && W.foes.every((b) => b.dead || b.story !== 'unbound'), fn: () => breakWard(W) }));
  const f = follow(company, world.land, houndsFight(() => wards.flatMap((W) => W.foes).filter((b) => !b.dead && b.story === 'unbound')));
  let said = false;
  questRun = { update(dt) {
    f.update(dt, me);
    for (const m of wardMeshes) if (m) m.children[1].material.opacity = 0.35 + 0.2 * Math.sin(performance.now() / 300);
    if (!said && wards.some((W) => W.foes.some((b) => !b.dead && Math.hypot(b.x - me.x, b.z - me.z) < 18))) { said = true; bark([['sorrel', 'Those aren\'t beasts. Those were people, once. Ash all the way through.'], ['rowan', 'Then we put them down kindly. The kill\'s yours where you can, Sprout.']]); }
  } };
  showQuest();
}
function breakWard(W) {
  W.broken = true;
  story.wardsDone = [...(story.wardsDone || []), W.i];
  saveStory(story);
  fx.ring(W.w.x, W.w.z, 3, 0xffd24a, 0.6);
  fx.puff(W.w.x, W.w.z, 0x3a2a4a);
  if (wardMeshes[W.i]) { view.scene.remove(wardMeshes[W.i]); wardMeshes[W.i] = null; }
  const left = wards.filter((q) => !q.broken).length;
  toast('A ward broken', left ? `${left} left` : 'The last of them');
  if (!left) setTimeout(playCircle, 1500);
  else bark([[['juni', 'sorrel', 'rowan'][W.i % 3], ['One down. Two to go.', 'That\'s two. The last one\'s on the far side.', 'Last one. Stay close.'][3 - left - 1] || 'Next.']]);
  showQuest();
}
async function playCircle() {
  questRun = null;
  uses.clear();
  await runScene(circleScene);
  story.ninth = true;
  setStage('act2');
  toast('Quest complete: An Invitation', 'The End of Act I · you have joined the Ninth Hand');
  hounds();
  const f = follow(company, world.land);
  questRun = { update(dt) { f.update(dt, me); } };
  showQuest();
}

function toMourning() {
  for (const who of ['rowan', 'juni', 'sorrel']) if (!company[who]) company[who] = new Actor(view.scene, who, { beastMesh: () => new THREE.Group() });
  if (company.ilse) { company.ilse.remove(); delete company.ilse; }
  me.x = TRAINING.line.x - 4; me.z = TRAINING.line.z + 4; prev.x = me.x; prev.z = me.z;
  questRun = atTraining(company);
  company.rowan.sheathe(true);
  company.rowan.loop('idle');
}

// (0.99.29) the townsfolk's and the beasts' bodies start loading now, a couple at a time (they appear close up)
setTimeout(() => preload(['e_wolf', 'e_thornhog', 'v_farmer_m', 'v_farmer_f', 'v_elder_m', 'v_elder_f', 'v_miner_m', 'v_child', 'e_golem']), 1500);

/** (1.0) The nearest ward still standing. */
function nextWard() {
  const left = wards.filter((W) => !W.broken).sort((p, q) => Math.hypot(p.w.x - me.x, p.w.z - me.z) - Math.hypot(q.w.x - me.x, q.w.z - me.z));
  return left.length ? left[0].w : null;
}

/** (0.99.29) The nearest beast still to be hunted for a contract. */
function nearestFoe() {
  let best = null, bd = Infinity;
  for (const j of job.list) if (j.left > 0) for (const b of j.foes) if (!b.dead && b.story === 'ashen') { const d = Math.hypot(b.x - me.x, b.z - me.z); if (d < bd) { bd = d; best = b; } }
  return best;
}

// where the story stands when the page opens
drawMenuKeys(); // (1.4.3)
if (story.phaseGift) { delete story.phaseGift; saveStory(story); setTimeout(() => toast('Phasewalk is yours', 'The Link has been open since the fight with Vesper: fight (blows, dodges, perfect ones most) to fill it; V when full'), 4500); } // (1.4.2)
// (1.5) come through the crack on the Verge (the other world): a moment of falling first, then the opening
setTimeout(() => { taleGifts(); taleRefresh(); }, 600); // (1.5.1) the tales' people, wherever the story has them (and what they were given)
const fromCrack = params.get('from') === 'crack';
// (1.5) the way in is the crack: a story not yet begun opens only through it (or for a hero this browser knows has
// beaten the four Granted). A story already under way goes on as it was. (?timescale and ?story are for testing.)
function grantedHere() {
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !k.startsWith('stunned-arena-save-')) continue;
      const s = JSON.parse(localStorage.getItem(k) || 'null');
      if (!s) continue;
      if (['ianitor', 'arbiter', 'desiderium', 'fiat'].every((t) => s.bossKills && s.bossKills[t] > 0)) return true;
      if (s.acctLives && Object.values(s.acctLives).some((l) => l && l.caelum)) return true;
    }
  } catch { /* private window: no saves to read */ }
  return false;
}
const gated = story.stage === 'new' && !fromCrack && !params.has('timescale') && !params.has('story') && !grantedHere();
if (gated) $('gate').classList.remove('hidden');
else if (story.stage === 'new') setTimeout(() => (fromCrack ? runScene(crackIntro).then(playOpening) : playOpening()), 300);
else if (fromCrack) setTimeout(() => toast('Through the crack', 'The other side, as you left it'), 1500);
else if (story.stage === 'stumble') {
  me.x = TEAR.x + 1.5; me.z = TEAR.z + 3.5;
  riftClosing = 0.93;
  setFog(FOG_AT.stumble, 0);
  startStumble();
  showQuest();
} else if (story.stage === 'rescued') {
  me.x = GLADE_EDGE.x; me.z = GLADE_EDGE.z;
  setFog(FOG_AT.rescued, 0);
  startRescued();
  showQuest();
} else if (story.stage === 'waking') {
  me.x = ROAD_IN.x - 2; me.z = ROAD_IN.z + 3;
  companyAt({ juni: [ROAD_IN.x + 3, ROAD_IN.z], rowan: [ROAD_IN.x, ROAD_IN.z], ilse: [ROAD_IN.x - 2, ROAD_IN.z + 1], sorrel: [ROAD_IN.x - 3, ROAD_IN.z - 1] });
  yaw = 0;
  startWalk();
} else if (story.stage === 'days') {
  toGuild();
  setTimeout(() => startDay(story.day || 0), 0); // (after the page has finished setting up)
} else if (story.stage === 'crystal') {
  toGuild();
  showQuest();
} else if (story.stage === 'hunt') {
  toGuild();
  setTimeout(startHunt, 0);
} else if (story.stage === 'asking') {
  toGuild();
  setTimeout(playAsking, 300);
} else if (story.stage === 'mourning') {
  setTimeout(() => { toMourning(); playThessaly(); }, 0);
} else if (story.stage === 'contracts') {
  setTimeout(() => { toMourning(); startContracts(); }, 0);
} else if (story.stage === 'report') {
  setTimeout(() => { toMourning(); toReport(); }, 0);
} else if (story.stage === 'invitation') {
  toGuild();
  crystal.mark(true);
  showQuest();
  startInvitation();
} else if (story.stage === 'tower') {
  setTimeout(startTower, 0);
} else if (story.stage === 'wards') {
  me.x = WATCHTOWER.x - 2; me.z = WATCHTOWER.z + 16;
  setTimeout(startWards, 0);
} else if (story.stage === 'act2') {
  toGuild();
  crystal.mark(true);
  showQuest();
} else if (story.stage === 'path' || story.stage === 'ambush') {
  // (1.4.3) where the choice is made, and where Rowan waits after it: the training ground (a skip used to leave him
  // wherever the land starts you)
  if (Math.hypot(me.x - TRAINING.ring.x, me.z - TRAINING.ring.z) > 30) { me.x = TRAINING.ring.x - 3.5; me.z = TRAINING.ring.z - 3.5; /* (prev starts from here: it is made below) */ yaw = Math.atan2(TRAINING.ring.z - me.z, TRAINING.ring.x - me.x); }
  toGuild();
  questRun = atTraining(company);
  crystal.mark(true);
  if (story.stage === 'ambush') setTimeout(startAmbush, 0);
  if (story.stage === 'path' && (story.trial === 'warrior' || story.trial === 'archer')) startTrial(story.trial);
  else if (story.stage === 'path' && story.trial === 'choose') setTimeout(showChoose, 600);
  showQuest();
}

if (story.stage !== 'new') riftClosing = 0.93; // what is left of the tear
setFog(FOG_AT[story.stage] ?? 0, 0);

// ---- the loop
function resize() {
  view.resize(innerWidth, innerHeight);
}
addEventListener('resize', resize);
resize();
let last = performance.now(), acc = 0, time = 0, heroX = me.x, heroZ = me.z, heroY = 0, prevY = 0, fov = 62;
const prev = { x: me.x, z: me.z };
const perf = { frames: 0, t: 0, fps: 0, worst: 0, worstNow: 0, simMs: 0, simN: 0, simShown: 0 };
const camTarget = new THREE.Vector3(), camPos = new THREE.Vector3(), proj = new THREE.Vector3();
const seenBeasts = [], nearBeasts = [];
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000) * TIMESCALE;
  last = now;
  time += dt;
  perf.worstNow = Math.max(perf.worstNow, dt * 1000);
  // (1.3) after a perfect dodge (alone), the world runs slow a moment; a landed blow holds the bodies still a moment
  // (1.3.2) a Phasewalk: he runs `haste` times as fast in the sim, so his body animates that much faster
  const phasing = me.phaseT > 0;
  // (1.4.2) a Phasewalk no longer slows the page: the beasts round you are held still in the sim itself (for everyone)
  const slow = net ? 1 : slowT > 0 ? 0.28 : 1;
  if (slowT > 0) slowT -= dt;
  acc += dt * slow;
  const adt = hitStopT > 0 ? dt * 0.06 : dt * slow;
  if (hitStopT > 0) hitStopT -= dt;
  animTime += adt;
  // (1.3) the button held: past a moment it becomes a heavy blow's charge (let go to strike). It no longer fires on
  // its own while held: blows are pressed one by one, a string of four
  if (firing && !me.dead && !cutscene.active) {
    heldFor += dt;
    if (heldFor >= HOLD_HEAVY && !me.charge && KITS[me.cls] && KITS[me.cls].heavy && world.ready(me, 'H')) {
      const a = attackPoint();
      world.act(1, 'H', a.x, a.z, false, true);
      if (net && net.ready) net.send({ t: 'act', k: 'H', ax: +a.x.toFixed(2), az: +a.z.toFixed(2), down: true });
    }
    if (me.charge) followAim(dt);
  }
  if (me.cls !== 'archer') scoped = false;
  const w = wish();
  const s0 = performance.now();
  while (acc >= TICK) {
    prev.x = me.x; prev.z = me.z; prevY = me.y;
    world.input(1, w);
    for (const b of bots) {
      b.t -= TICK;
      if (b.t <= 0) { b.a += (Math.random() - 0.5) * 2; b.t = 2 + Math.random() * 4; }
      world.input(b.pid, { mx: Math.cos(b.a), mz: Math.sin(b.a), pace: 'run' });
    }
    world.step(TICK);
    if (!net && ++wireTick % Math.round(1 / TICK / SEND_HZ) === 0) { const msg = wire.delta(world); if (msg) { wireBytes += msg.byteLength + 6; apply(msg, mirror); } } // +6: a WebSocket frame's own header
    acc -= TICK;
    perf.simN++;
  }
  perf.simMs += performance.now() - s0;
  const alpha = acc / TICK;
  if (me.g >= 1 && me.y <= me.g + 0.01 && !(story.tricks && story.tricks.rock)) learnt('rock'); // (0.99.35) up on a tall rock
  heroX = prev.x + (me.x - prev.x) * alpha;
  heroZ = prev.z + (me.z - prev.z) * alpha;
  const hx = heroX, hz = heroZ;
  // together: say where you are, ten times a second (and see how long the server takes to answer, now and then)
  if (net && net.ready && now - net.sentAt >= 1000 / SEND_HZ) {
    net.sentAt = now;
    net.send({ t: 'pos', x: +me.x.toFixed(3), z: +me.z.toFixed(3), y: +Math.max(0, me.y - world.land.heightAt(me.x, me.z)).toFixed(2), f: +me.facing.toFixed(3), m: me.moving ? 1 : 0, p: me.pace }); // (1.5) y: above the hill
    if (now - net.pingAt > 2000) { net.pingAt = now; net.send({ t: 'ping', at: now }); }
  }
  // what happened here (together, only your own shots and blows: the server tells you the rest)
  for (const ev of world.events.splice(0)) {
    if (net && !((ev.type === 'shot' || ev.type === 'cast') && ev.pid === 1)) continue;
    if (net && ev.pid === 1) ev.pid = net.pid;
    if (bots.some((b) => b.pid === ev.pid)) continue;
    onEvent(ev);
  }
  // your hero (hidden down the scope)
  hero.group.position.set(hx, 0, hz);
  hero.group.rotation.y = Math.PI / 2 - me.facing;
  hero.group.visible = !scoped;
  heroY = prevY + (me.y - prevY) * alpha;
  if (cutscene.active) cutscene.beforePose();
  // (1.5.4) in a conversation, the small hero's sword or bow is put away (he has nowhere to sheathe it: it was held
  // out at whoever he spoke to, a boy of eight among them); back the moment the talking stops or a blow is struck
  const away = cutscene.active && !!cutscene.talkCam && !hero.anim.move && !hero.anim.start;
  if (hero.rig && hero.rig.putAway && (hero.awayNow !== away || hero.awayRig !== hero.rig)) { hero.rig.putAway(away); hero.awayNow = away; hero.awayRig = hero.rig; }
  pose(hero, phasing ? adt * PHASE.haste : adt, { moving: me.moving || !!hero.anim.sceneWalk, speed: hero.anim.sceneWalk ? 1.6 : me.speed, walk: (me.pace === 'walk' && me.moving) || !!hero.anim.sceneWalk, dead: me.dead, y: heroY });
  // the camera: over the right shoulder (or, scoped, through the hero's eyes), kept above the ground
  const lx = Math.cos(yaw) * Math.cos(pitch), ly = -Math.sin(pitch), lz = Math.sin(yaw) * Math.cos(pitch);
  const rx = -Math.sin(yaw), rz = Math.cos(yaw);
  if (cutscene.active) cutscene.update(dt);
  else if (scoped) {
    camPos.set(hx + Math.cos(yaw) * 0.2, HERO_H * 0.9 + heroY, hz + Math.sin(yaw) * 0.2);
    view.camera.position.copy(camPos);
    view.camera.lookAt(camPos.x + lx * 10, camPos.y + ly * 10, camPos.z + lz * 10);
  } else {
    // (1.5) on the hills: the ground under him followed smoothly, a hop above it only a little (less bobbing)
    const under = world.land.groundAt(hx, hz, heroY + 0.1);
    camGround = camGround === null || Math.abs(camGround - under) > 6 ? under : camGround + (under - camGround) * Math.min(1, dt * 8);
    camTarget.set(hx + rx * 0.5, HERO_H * 1.05 + camGround + Math.max(0, heroY - camGround) * 0.6, hz + rz * 0.5);
    camPos.set(camTarget.x - lx * dist, camTarget.y - ly * dist, camTarget.z - lz * dist);
    { const floor = Math.max(world.land.heightAt(camPos.x, camPos.z), inLake(camPos.x, camPos.z) ? WATER.y + 0.2 : -99) + 0.35; if (camPos.y < floor) camPos.y = floor; } // never inside a hill ((1.5.1) nor under the water)
    view.camera.position.copy(camPos);
    view.camera.lookAt(camTarget.x + lx * 10, camTarget.y + ly * 10, camTarget.z + lz * 10);
  }
  // (1.3) shaken (it dies away quickly), and pushed out a little for a big blow
  if (shakeA > 0.002 && !cutscene.active) {
    const a = shakeA * 0.35;
    view.camera.position.x += (Math.random() - 0.5) * a;
    view.camera.position.y += (Math.random() - 0.5) * a;
    view.camera.position.z += (Math.random() - 0.5) * a;
  }
  shakeA *= Math.exp(-dt * 14);
  fovKick *= Math.exp(-dt * 7);
  fov += ((scoped ? 26 : 62) + (cutscene.active ? 0 : fovKick) - fov) * Math.min(1, dt * 12);
  if (Math.abs(view.camera.fov - fov) > 0.05) { view.camera.fov = fov; view.camera.updateProjectionMatrix(); }
  $('scope').style.display = scoped ? 'block' : 'none';
  $('cross').classList.toggle('scoped', scoped);
  // the land round you, its beasts, its people, the other players
  view.stream(hx, hz);
  view.followSun(hx, hz);
  view.clearView(hx, hz, view.camera.position.x, view.camera.position.z);
  let fxBeasts;
  if (net) {
    // eased between the server's updates (a tenth of a second apart)
    const t = now / 1000;
    seenBeasts.length = 0;
    for (const s of seen.values()) {
      const k = Math.min(1, (t - s.t0) * SEND_HZ);
      s.x = s.fx + (s.tx - s.fx) * k;
      s.z = s.fz + (s.tz - s.fz) * k;
      if (!s.player) seenBeasts.push(s);
    }
    view.drawSeen(seenBeasts, animTime, hx, hz);
    fxBeasts = seenBeasts;
    for (const [pid, o] of others) {
      const s = seen.get(PLAYER_ID + pid);
      o.hero.group.visible = !!s;
      if (!s) { o.label.style.display = 'none'; continue; }
      o.hero.group.position.set(s.x, world.land.heightAt(s.x, s.z), s.z); // (1.5) on the hill there (their height above it: below)
      o.hero.group.rotation.y = Math.PI / 2 - s.facing;
      // (0.99.35) their height, as the server last told it (a rock's top, a double jump), fading if it stops
      const ay = airOf.get(pid);
      const y = ay && performance.now() - ay.at < 400 ? ay.y : undefined;
      pose(o.hero, adt, { moving: s.moving, speed: 5.6, dead: s.dead, y });
      proj.set(s.x, heightAt(s.x, s.z) + 2.35 + (ay && performance.now() - ay.at < 400 ? ay.y : 0), s.z).project(view.camera);
      const off = proj.z > 1 || Math.hypot(s.x - hx, s.z - hz) > 60;
      o.label.style.display = off ? 'none' : '';
      if (!off) o.label.style.transform = `translate(${((proj.x + 1) / 2) * innerWidth}px, ${((1 - proj.y) / 2) * innerHeight}px) translate(-50%, -100%)`;
    }
  } else {
    view.drawBeasts(hx, hz, alpha, animTime);
    nearBeasts.length = 0;
    for (const b of world.beasts) if (!b.dead && (b.x - hx) ** 2 + (b.z - hz) ** 2 < 60 * 60) nearBeasts.push({ id: b.id, x: b.x, z: b.z, r: (b.def && b.def.r) || BEASTS[b.type].r, hp: b.hp / b.maxHp, dead: b.dead, tall: b.type === 'golem' ? 2.9 : 1.8, rank: b.rank || 0, name: b.name, size: b.size, lv: b.lv, state: b.state, pat: b.state === 'chase' ? b.pat ?? 1 : 1, held: !!b.held });
    fxBeasts = nearBeasts;
  }
  fx.update(dt * slow, fxBeasts, view.camera, innerWidth, innerHeight, !!me.oath, hx, hz);
  cfx.update(dt * slow);
  swimTick(dt); // (1.5.1)
  coach.tick(dt, cutscene.active || !!trial || !!(boss && boss.lesson) || me.dead || webUI.open || !$('howto').classList.contains('hidden')); // (1.5)
  // (1.3.2) a Phasewalk: the world drained and slowed (alone), the music muffled, and a trail of coloured echoes
  $('screenfx').classList.toggle('phase', phasing);
  // (1.4.2) the other side: the world drains to ink (its gold, the Link's threads, still glows through)
  if (!cutscene.active) { const f = phasing ? 'saturate(0.3) contrast(1.15) brightness(0.9)' : ''; if (view.renderer.domElement.style.filter !== f) view.renderer.domElement.style.filter = f; }
  sound.music.setDucked(phasing);
  if (cutscene.active && locked()) document.exitPointerLock(); // (1.4.3) the mouse is shown through every scene
  // (1.4.2) in a scene, the land's beasts leave him be (the server too)
  if (!!me.scene !== cutscene.active) { me.scene = cutscene.active; if (net && net.ready) net.send({ t: 'scene', on: me.scene }); }
  // (1.4.2) every Phasewalker's dome, and the trail of colours behind the others too; the beasts held still in it
  {
    const nowS = performance.now() / 1000;
    let holdFrom = null;
    for (const [pid, until] of phasers) {
      const h = heroOf(pid);
      if (!h || nowS > until) { phasers.delete(pid); cfx.bubbleEnd(pid); cfx.trailEnd(pid); continue; }
      const p = heroAt(h);
      cfx.bubble(pid, p.x, p.z, 6); // (1.4.3) the hold is everything in sight: the circle is only the seam round the walker
      cfx.trail(pid, p.x, p.y + 1.0, p.z); // (the Link's thread, drawn out behind him)
      if (!holdFrom) holdFrom = { x: p.x, y: p.y + 1.1, z: p.z };
    }
    cfx.held(fxBeasts.filter((b) => b.held && !b.dead), holdFrom);
  }
  if (me.charge) cfx.chargeAt(net ? net.pid : 1, hx, hz);
  // (1.3) a Whirlwind's cuts, round and round
  for (const h of [hero, ...[...others.values()].map((o) => o.hero)]) {
    if (!(h.anim.spinT > 0)) continue;
    h.spinFx = (h.spinFx || 0) - dt;
    if (h.spinFx <= 0) { h.spinFx = 0.12; const p = heroAt(h); cfx.slash(p.x, p.y + 0.45, p.z, Math.random() * Math.PI * 2, 3.0, 'spin', heroHue(h), 1); }
  }
  drawBossBar(fxBeasts, hx, hz);
  soundFrame(dt, hx, hz);
  if (riftRing) riftRing.material.opacity = (ashRift ? 0.75 : 0.32) + 0.12 * Math.sin(performance.now() / 260);
  if (questRun && !cutscene.active) questRun.update(dt, me);
  crystal.update(dt);
  if (story.stage === 'crystal' && !cutscene.active && questRun && Math.hypot(me.x - DOOR.x, me.z - DOOR.z) < 6) playCrystal();
  if (story.stage === 'path' && !story.trial && !trial && !cutscene.active && questRun && Math.hypot(me.x - TRAINING.ring.x, me.z - TRAINING.ring.z) < 12) playTraining();
  updateBubbles(dt);
  followAim(dt);
  drawFog(dt, performance.now() / 1000);
  drawRift(dt);
  if (keepsakeMesh) { const tw = 0.28 + Math.abs(Math.sin(performance.now() / 380)) * 0.18; keepsakeMesh.scale.setScalar(tw); } // it twinkles
  const near = nearestUse();
  $('hint').classList.toggle('hidden', !near);
  if (near) $('hint').innerHTML = `<b>F</b>${near.label}`;
  drawMarker();
  taleFrame(dt); // (1.5.1) the tales: their people, their glints, their markers
  duchessTick(dt); // (1.5.4) Benno's goat
  kiteUpTick(dt); // (1.5.4) and Pell's kite, flying
  runTick(dt); // (1.5.4) Pell's run
  chatterTick(dt); // (1.5.1) the town talking
  loreTick();
  mapTick(dt);
  drillTick(dt);
  ambient.update(dt, me, performance.now() / 1000, !!view.indoors); // (1.5.1) butterflies, birds, dragonflies
  if (barkT > 0 && (barkT -= dt) <= 0) nextBark();
  if (toastT > 0 && (toastT -= dt) <= 0) $('toast').classList.add('hidden');
  crowd.update(dt, hx, hz, time);
  const m = new THREE.Matrix4();
  bots.forEach((b, i) => { const p = world.players.get(b.pid); botMesh.setMatrixAt(i, m.makeTranslation(p.x, 0, p.z)); });
  botMesh.instanceMatrix.needsUpdate = true;
  // (tests) actors kept by the bot, a camera held by it
  for (const x of debugActors) x.update(dt);
  if (debugCam) { view.camera.position.set(...debugCam.at); view.camera.lookAt(...debugCam.look); }
  view.render();
  drawHud();
  // notes, chat fading, overlay twice a second
  if (noteT > 0 && (noteT -= dt) <= 0) { $('note').classList.add('hidden'); document.body.style.setProperty('--noteH', '0px'); }
  // (1.4.2) walking stays on until Ctrl or C again: say so for as long as it is on (the note goes in 4 s, and
  // players were left walking without knowing how to run)
  if ((menuKeysT -= dt) <= 0) { menuKeysT = 1; drawMenuKeys(); if (!cutscene.active) checkMemory(); } // (1.4.3) the web's key appears once a path is chosen; (1.5) a Memory back?
  $('walkchip').classList.toggle('hidden', !walking || cutscene.active || !!hero.anim.carry);
  $('hurt').style.opacity = hurtT > 0 ? String((hurtT -= dt) / 0.35) : '0';
  if (chatLines.length) {
    for (const l of chatLines) l.t -= dt;
    while (chatLines.length && chatLines[0].t <= 0) chatLines.shift();
    if (Math.floor(time * 4) !== Math.floor((time - dt) * 4)) drawChat();
  }
  perf.frames++;
  perf.t += dt;
  if (perf.t >= 0.5) {
    perf.fps = perf.frames / perf.t;
    perf.worst = perf.worstNow;
    perf.simShown = perf.simN ? perf.simMs / perf.simN : 0;
    const got = net ? net.bytes : wireBytes;
    wireRate = wireRate ? wireRate * 0.6 + (got / perf.t) * 0.4 : got / perf.t;
    wireBytes = 0;
    if (net) net.bytes = 0;
    perf.frames = 0; perf.t = 0; perf.worstNow = 0; perf.simMs = 0; perf.simN = 0;
    if (overlay) {
      const info = view.renderer.info.render;
      const st = world.stats, cs = crowd.stats, vs = view.stats;
      const on = net && net.ready;
      $('stats').innerHTML = [
        `<b>${perf.fps.toFixed(0)} fps</b> · slowest frame ${perf.worst.toFixed(1)} ms`,
        `draws ${info.calls} · triangles ${(info.triangles / 1000).toFixed(0)}k`,
        `chunks drawn ${vs.built} / 64${vs.waiting ? ` (${vs.waiting} to build)` : ''} · view ${DRAW} m`,
        on ? `<b class="on">together</b> · ${others.size + 1} here · ping ${net.ping.toFixed(0)} ms` : `alone · sim ${perf.simShown.toFixed(3)} ms a step · players ${world.players.size}`,
        on ? `sync ${(wireRate / 1024).toFixed(2)} KB/s from the server (${seen.size} things in sight) · goal under 20` : `sync ${(wireRate / 1024).toFixed(2)} KB/s if online (${SEND_HZ}/s, ${mirror.size} things in sight) · goal under 20`,
        on ? `beasts: the server's (${seenBeasts.length} in sight)` : `beasts ${world.beasts.length}: ${st.awake} awake, ${st.looked} looked at, rest asleep (wake ${WAKE} m)`,
        `townsfolk ${crowd.people.length}: ${cs.near} near, ${cs.mid} mid, ${cs.far} hidden · ${cs.moved} moved this frame`,
        `at ${me.x.toFixed(0)}, ${me.z.toFixed(0)} · ${groundAt(me.x, me.z)} · ${NAMES[me.cls]}`,
      ].join('<br>');
    }
  }
}
requestAnimationFrame(frame);
note('Click to look around. Left click to attack, Shift to dodge, Space to jump. H shows how to play.');
setTimeout(featureCheck, 3000); // (1.0) New Content already done in an older save: its reward, once
applyGear(); // (1.1) what you wear
// (1.1.4) for the playtest bots (tools/playtest): what a player would see, and a few ways to act
const BOT = {
  state() {
    const L = questLead();
    const u = nearestUse();
    return {
      stage: story.stage, trial: story.trial || null, path: story.path || null,
      me: { x: me.x, z: me.z, y: me.y, hp: me.hp, maxHp: me.maxHp, dead: me.dead, level: me.level },
      lead: L && Number.isFinite(L.x) ? { x: L.x, z: L.z } : null,
      use: u ? u.label : null,
      quest: [$('quest-name').textContent, $('quest-goal').textContent],
      scene: cutscene.active ? { who: cutscene.talk && !$('cs-box').classList.contains('thought') ? cutscene.talk.who : null, name: $('cs-name').textContent, text: cutscene.line ? cutscene.line.text : null, shown: !$('cs-box').classList.contains('hidden'), thought: $('cs-box').classList.contains('thought'), prompt: cutscene.prompt ? cutscene.prompt.key : null, card: !$('cs-card').classList.contains('hidden') } : null,
      choose: !$('choose').classList.contains('hidden'),
      overlays: ['journal', 'board', 'gear', 'riftpick', 'recap'].filter((id) => !$(id).classList.contains('hidden')),
    };
  },
  /** Actors on screen now: the company and the townsfolk near, for the checks (overlaps, trees, weapons). */
  actors() {
    const out = [];
    for (const [who, a] of Object.entries(company)) if (a && a.group && a.group.visible !== false) out.push({ who, x: a.x, z: a.z, moving: !!a.moving });
    return out;
  },
  /** Solid things near (trees, rocks, houses), for 'walked into a tree'. */
  solids(x, z, r) {
    const out = [];
    for (const c of world.land.chunks) for (const o of c.solid) if (Math.hypot(o.x - x, o.z - z) < r + (o.r || 1)) out.push({ kind: o.kind, x: o.x, z: o.z, r: o.r || 1, hw: o.hw, hd: o.hd });
    return out;
  },
  foes() {
    const list = net ? [...seen.values()].filter((b) => !b.player && !b.dead) : world.beasts.filter((b) => !b.dead && b.type !== 'dummy');
    return list.filter((b) => Math.hypot(b.x - me.x, b.z - me.z) < 30).map((b) => ({ id: b.id, x: b.x, z: b.z, story: b.story || '', type: b.type, chase: b.state === 'chase' })).sort((p, q) => Math.hypot(p.x - me.x, p.z - me.z) - Math.hypot(q.x - me.x, q.z - me.z));
  },
  /**
   * Where the one speaking is in the shot: on screen or not, hidden behind something solid, or the camera itself
   * inside something (a house, a tree).
   */
  view() {
    if (!cutscene.active || !cutscene.talk || !cutscene.talk.who || $('cs-box').classList.contains('thought')) return null;
    const who = cutscene.talk.who, at = cutscene.where(who) || (who === 'hero' ? { x: me.x, z: me.z } : null);
    if (!at) return { who, missing: true };
    const head = new THREE.Vector3(at.x, heightAt(at.x, at.z) + (who === 'hero' ? 1.0 : 1.55), at.z); // (1.5.1) above the ground there (on the ridge it was underground)
    const cam = view.camera.position;
    const ndc = head.clone().project(view.camera);
    const onscreen = ndc.z < 1 && Math.abs(ndc.x) < 0.97 && Math.abs(ndc.y) < 0.97;
    let hidden = null, camIn = null;
    const segD = (ox, oz) => { const dx = head.x - cam.x, dz = head.z - cam.z, L2 = dx * dx + dz * dz || 1; const t = Math.max(0, Math.min(1, ((ox - cam.x) * dx + (oz - cam.z) * dz) / L2)); return { d: Math.hypot(cam.x + dx * t - ox, cam.z + dz * t - oz), t }; };
    for (const c of world.land.chunks) for (const o of c.solid) {
      if (Math.hypot(o.x - cam.x, o.z - cam.z) > 60) continue;
      if (o.guild && view.indoors) continue; // (1.5.1) a scene inside the hall is meant to be in it
      const r = o.hw ? Math.max(o.hw, o.hd) * 0.9 : (o.r || 1) * 0.75;
      const inside = o.hw ? (() => { const c = Math.cos(-(o.rot || 0)), sn = Math.sin(-(o.rot || 0)), lx = (cam.x - o.x) * c - (cam.z - o.z) * sn, lz = (cam.x - o.x) * sn + (cam.z - o.z) * c; return Math.abs(lx) < o.hw * 0.95 && Math.abs(lz) < o.hd * 0.95; })() : Math.hypot(o.x - cam.x, o.z - cam.z) < (o.r || 1) * 0.6;
      if (inside && cam.y < (o.kind === 'tree' ? 6 : o.height || 4)) camIn = o.kind;
      const s2 = segD(o.x, o.z);
      if (s2.t > 0.05 && s2.t < 0.92 && s2.d < r * 0.8 && Math.hypot(o.x - head.x, o.z - head.z) > r + 0.3 && cam.y < (o.kind === 'tree' ? 5 : 3.5)) hidden = o.kind;
    }
    return { who, onscreen, ndc: [+ndc.x.toFixed(2), +ndc.y.toFixed(2)], hidden, camIn, under: cam.y < heightAt(cam.x, cam.z) + 0.3 };
  },
  /** (1.5.8) In a scene, the camera's height over the ground under it (any line, spoken or told: under 0.3, it is under the land). */
  camGround() { if (!cutscene.active) return null; const c = view.camera.position; return +(c.y - heightAt(c.x, c.z)).toFixed(2); },
  /**
   * (1.5.1) Feet on the ground: for each person in sight, the lowest point of their body as it is posed now, against
   * the ground under them (floating if well above, sunk if well below). And the props players pick up.
   */
  grounding() {
    const out = [], V = new THREE.Vector3();
    const people = new Map();
    for (const [who, a] of Object.entries(company)) if (a && a.group) people.set(who, a);
    for (const [who, a] of cutscene.actors) if (a && a.group) people.set(who, a);
    people.set('hero', { group: hero.group, x: me.x, z: me.z });
    for (const [who, a] of people) {
      const g = a.group;
      if (!g.visible || !g.parent || Math.hypot(a.x - me.x, a.z - me.z) > 40) continue;
      g.updateWorldMatrix(true, true);
      let lo = Infinity;
      g.traverse((o) => {
        if (!o.isSkinnedMesh || !o.visible) return;
        const pos = o.geometry.attributes.position;
        for (let i = 0; i < pos.count; i += 5) { o.getVertexPosition(i, V); V.applyMatrix4(o.matrixWorld); if (V.y < lo) lo = V.y; }
      });
      if (lo === Infinity) continue;
      const ground = who === 'hero' ? (me.g ?? heightAt(me.x, me.z)) : heightAt(a.x, a.z);
      out.push({ who, gap: +(lo - ground).toFixed(2), air: who === 'hero' ? me.y - (me.g || 0) > 0.08 : !!a.air });
    }
    for (const m of herbMeshes) if (m.parent) out.push({ who: 'silverleaf', gap: +(m.position.y - 0.25 - heightAt(m.position.x, m.position.z)).toFixed(2), prop: true });
    return out;
  },
  /** (1.5.1) Hands in chests, blades through bodies: everyone in sight, as posed now. */
  limbGuard(on) { LIMB_GUARD.on = on; },
  /** (1.5.1) The tales: which are offered, in hand (at which step), done; and where the next thing to do is. */
  tales() { return { offered: TALE_IDS.filter(taleOffered), at: Object.fromEntries(TALE_IDS.map((id) => [id, taleAt(id)])), done: { ...(story.talesDone || {}) }, lead: taleLead(), side: $('side-quest').textContent, marks: [...document.querySelectorAll('.talemark')].filter((e) => e.style.display !== 'none').length }; },
  taleWho(who) { const a = taleWho(who); return a ? { x: a.x, z: a.z } : null; },
  taleTalk(id) { return taleStep(id); },
  /** (1.5.8) A tale's steps, as the tale sweep needs them (lacuna_tales.py). */
  taleSteps(id) { return TALES[id] && TALES[id].steps.map((st) => ({ kind: st.kind, who: st.who || null, at: st.at || null, home: st.home || null, spots: st.spots || null, type: st.type || null, n: st.n || 0, r: st.r || 0, up: st.up || 0 })); },
  taleIds() { return TALE_IDS.slice(); },
  /** (1.5.13) Who a tale leaves standing, to talk to after it (the tale sweep has a word with each). */
  taleAfter(id) { return TALES[id] ? Object.keys(TALES[id].after || {}) : []; },
  goat() { return goat && { x: goat.x, z: goat.z, a: goat.a, follow: goat.follow, wait: goat.wait, graze: goat.graze }; },
  drillLit() { return drill && drill.lit ? drill.lit.id : null; },
  drillFinish() { if (drill) drill.t = 0.01; },
  keepActor(a) { debugActors.push(a); },
  camHold(at, look) { debugCam = at ? { at, look } : null; },
  newActor(id) { const a = new Actor(view.scene, id, {}); a.place(me.x + 200, me.z + 200, 0); return a; },
  probeOf(a) { return limbProbe(a.limbs); },
  /**
   * (1.5.1) Every cast member through every clip they are given, frame by frame: the worst moment of each (a hand
   * deepest in the chest: k under 1 is inside; a blade through the body), with the guard on or off.
   */
  async clipSweep(who = null, guard = true) {
    LIMB_GUARD.on = guard;
    const out = [];
    for (const id of who || Object.keys(CAST)) {
      const a = new Actor(view.scene, id, {});
      a.place(me.x + 200, me.z + 200, 0);
      await a.ready;
      for (let i = 0; i < 60 && a.spec.weapon && !a.blade; i++) await new Promise((r) => setTimeout(r, 50));
      if (!a.limbs) { a.remove(); continue; }
      for (const what of ['idle', 'talk', 'arms', 'wave', 'yes', 'no', 'look', 'slash', 'cast', 'laugh', 'cheer', 'clap', 'bow', 'knock', 'flinch', 'kneel', 'walk', 'run']) {
        if (a.spec.weapon && what !== 'arms') a.draw(true); else if (a.spec.weapon) a.sheathe(true);
        a.loop(what, 0);
        let worst = 9, at = 0, blade = 0, frames = 0;
        for (let f = 0; f < 75; f++) {
          a.update(1 / 30);
          const p = limbProbe(a.limbs);
          for (const s of ['L', 'R']) if (p[s].h > 0 && p[s].h < 0.95 && p[s].k < worst) { worst = p[s].k; at = f; }
          if (a.clipping().includes('blade through body')) blade++;
          frames++;
        }
        if (worst < 1 || blade) out.push({ who: id, what, hand: +worst.toFixed(2), frame: at, blade });
      }
      a.remove();
    }
    LIMB_GUARD.on = true;
    return out;
  },
  limbProbe() { const o = {}; for (const [w, a] of cutscene.actors) if (a.limbs) o[w] = limbProbe(a.limbs); for (const [w, a] of Object.entries(company)) if (a && a.limbs) o[w] = limbProbe(a.limbs); if (hero.limbs) o.hero = limbProbe(hero.limbs); return o; },
  clipping() {
    const out = [];
    const people = new Map();
    for (const [who, a] of Object.entries(company)) if (a && a.group && a.clipping) people.set(who, a);
    for (const [who, a] of cutscene.actors) if (a && a.group && a.clipping) people.set(who, a);
    for (const [who, a] of people) {
      if (!a.group.visible || !a.group.parent || Math.hypot(a.x - me.x, a.z - me.z) > 30) continue;
      for (const what of a.clipping()) out.push({ who, what });
    }
    if (hero.limbs && hero.group.visible) for (const what of limbCheck(hero.limbs)) out.push({ who: 'hero', what });
    return out;
  },
  /** (1.5.1) Who stands between the camera and the one speaking (people, not only trees and walls). */
  blocker() {
    if (!cutscene.active || !cutscene.talk || !cutscene.talk.who || $('cs-box').classList.contains('thought')) return null;
    const c = view.camera.position;
    return cutscene.blockedSight([c.x, c.y, c.z], cutscene.talk.who, cutscene.talk.to); // (the game's own test)
  },
  dummies() { return world.beasts.filter((b) => b.type === 'dummy').map((b) => ({ id: b.id, x: b.x, z: b.z, ring: !!b.ring })); },
  /** Walk toward (x, z) for a moment (the real controls: blocked by what blocks a player). */
  /** Walk to (x, z), steered every frame, stopping within `near` metres (the stick held toward it, the camera behind). */
  walk(x, z, near = 1.6) { botMove = { x, z, near }; },
  stop() { botMove = null; },
  /** A skill or a blow aimed at (x, z). */
  act(k, x, z) { if (!world.ready(me, k)) return false; world.act(1, k, x, z); if (net && net.ready) net.send({ t: 'act', k, ax: +x.toFixed(2), az: +z.toFixed(2) }); return true; },
  key(code) { dispatchEvent(new KeyboardEvent('keydown', { code, key: code })); dispatchEvent(new KeyboardEvent('keyup', { code, key: code })); },
};
window.land = { THREE_V: THREE.Vector3, __emote: (id) => doEmote(id), __tree: { WEB, pathTo }, __gain: (n) => gainXp(n, "a test"), __ground: (x, z) => heightAt(x, z), __look: (y, p, d) => { if (y !== undefined) { yaw = y; pitch = p; } if (d !== undefined) dist = d; return { yaw, pitch, dist }; }, __scope: (on) => setScoped(on), __shape: (id, fw, fd, debug) => loadBuilding(id).then((b) => b && shapeOf(b.scene, b.size, Math.min(fw / b.size.x, fd / b.size.z), debug)), Music, sound, LandSound, __song: () => ({ ...songNow(heroX, heroZ), time, fightUntil }), __bot: BOT, world, view, crowd, me, fx, hero, get __web() { return webUI; }, __load: (id) => loadRigged(id).then((t) => !!t, (e) => String(e)), __company: company, __target: () => { const t = day && day.marker && day.marker(); return t ? { x: t.x, z: t.z } : null; }, __use: () => { const u = nearestUse(); return u ? u.label : null; }, __home: HOME.door, __board: BOARD_AT, __ward: () => wards && nextWard(), __clip: async (id, word) => { const t = await loadRigged(id); if (!t) return null; const name = Object.keys(t.clips).find((n) => n.toLowerCase().includes(word)); const clip = t.clips[name]; const mx = new THREE.AnimationMixer(t.scene); const act = mx.clipAction(clip); act.play(); const hands = []; t.scene.traverse((o) => { if (o.isBone && /hand/i.test(o.name)) hands.push(o); }); const out = []; const v = new THREE.Vector3(); for (let k = 0; k <= 40; k++) { act.time = clip.duration * k / 40; mx.update(0); t.scene.updateMatrixWorld(true); out.push([+(k / 40).toFixed(3), ...hands.slice(0, 2).map((h) => { h.getWorldPosition(v); return [+v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(2)]; })]); } act.stop(); return { name, dur: clip.duration, hands: hands.map((h) => h.name), out }; }, setYaw: (y) => (yaw = y), __carry: (w) => carry(w), __boss: () => boss && { stage: boss.stage, lesson: boss.lesson && boss.lesson.step, ward: boss.b.ward, wind: boss.b.wind, sw: +boss.b.swipeT.toFixed(2), hp: Math.round(boss.b.hp), d: +Math.hypot(boss.b.x - me.x, boss.b.z - me.z).toFixed(1), les: $('lesson').textContent }, setPitch: (p) => (pitch = p), addBot, wear, joinServer, act, aimPoint, others, seen, get net() { return net; } }; // (tests)
