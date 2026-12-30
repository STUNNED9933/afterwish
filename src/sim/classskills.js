import { GALE, ELDER } from './galework.js'; // (2.87.0)
import { VAULT } from './shieldwork.js';
import { RED } from './redwork.js';
import { WYRMWORK } from './wyrmwork.js'; // (2.86.0)
import { SKY, GROVE } from './skywork.js'; // (2.84.0)
import { PRISM } from './prismwork.js'; // (2.83.0)
import { WELL } from './wellwork.js'; // (2.83.0)
import { EMBERS } from './emberwork.js'; // (2.83.0)
import { RIME } from './rimework.js'; // (2.89.0)
import { STARS } from './starwork.js'; // (2.90.0)
import { POWDER } from './powderwork.js'; // (2.83.0)
import { STILL } from './stillwork.js';
import { DARKS } from './darkwork.js';
import { VEIL } from './veilwork.js'; // (2.81.0)
import { on, M_CLASS_SKILLS } from './menderpaths.js';
import { dHypot } from './dmath.js';
// Class skills: skills every hero of a class has beyond the four of the kit, the same for each of its subclasses and
// kept through a form. (1.32) two of them; (1.33) three, and on the keys Ko Ko chose: the quick ones on the resting
// keys beside Q and E, the bigger one on the row below (src/ui/skillkeys.js says which key each slot is on).
//
// Ko Ko, 8 December 2026: "the game could use more skills rather than just 4 skills like mobas, with more simple lower
// cooldown basic skills ... and the constant goal to unlock more skills". And, the same evening: "Lower cooldown
// skills should be on the resting buttons for the fingers (q w e r) ... I plan to have many skills (think maplestory)."
//
// They sit on the bar from level 1, locked, so there is always a next skill in sight: the kit's at 1, 2, 3 and 6, then
// slot z at 10, slot x at 15, slot c at 18, the subclass at 20 ((1.84) now row by row: see SLOT_LEVELS below) ((1.74.28) Ko Ko: "subclasses should be unlocked after all
// the basic class skills are already learnt": c came at 30, after the subclass; now it is the last before it).
//
// Each is made of a skill type the game already has (a line, a bolt, a cone, a nova), so its hit, its effect and its
// sound are the engine's own. They take no skill points: each grows with the rank of a kit skill (`rankOf`), as a
// borrowed skill grows with Q.
//
// (1.84) Ko Ko, 12 December 2026: "Can you unlock skills down the column before going to the next row? Now its like q
// then a then something. The skill placements can still be the same". He chose row by row: the bar fills as it reads,
// Q W E R, then A S D F, then Z X C V. The skills stay on their keys; the levels move with the key (SLOT_LEVELS), for
// every class, subclass and form (World.recalcMods): Q 1, W 2, E 3, R 10, A 15, S 18, then the subclass's D F Z at 26,
// 46, 66. T (the kit's big skill) stays at 6.
export const CLASS_SLOTS = ['z', 'x', 'c'];
export const CLASS_SKILL_LEVELS = { z: 2, x: 10, c: 18 };
/** (1.84) The level each slot opens at, whatever skill stands in it (keys: q Q, z W, e E, x R, w A, c S, r T). */
export const SLOT_LEVELS = { q: 1, z: 2, e: 3, r: 10, x: 10, w: 10, c: 10 }; // (1.91) R, A, S and T together, at the First Job

/**
 * (1.91) Job advancements: skills arrive in batches. Ko Ko, 12 December 2026: "rather than unlock 1 skill at a time, i
 * would like job advancements to unlock many skill at once, then players can feel it is worth while to pursure these
 * skill checkpoints ... like maplestory job advancements". He agreed the levels: 10, 30, 60 and 100.
 *
 *   Beginner      level 1    Q, W, E, taught in the opening lessons (levels 1, 2, 3)
 *   First Job     level 10   your class: R, A, S and the ultimate T, all four at once (they came at 10, 15, 18 and 6).
 *                            Elder Wren sends you to your class's instructor by the well, who sets a short test.
 *   Second Job    level 30   your subclass (CONFIG.SPEC_LEVEL; it was 20): its remade kit and its three book skills
 *                            D, F, Z at once (skillbook.js BOOK_LEVELS; they came at 26, 46 and 66)
 *   Third Job     level 60   Enlightenment (enlight.js): X and C together, once the Warden has fallen (X came at 40,
 *                            C at 70 with the Mycelord)
 *   Fourth Job    level 100  Mastery: the Job Advancement (jobs.js), as it was
 *
 * A hero from before keeps every skill they had.
 */
export const JOB1 = { level: 10, slots: ['x', 'w', 'c', 'r'], kills: 12, map: 'greenwood' };
export const JOB_LEVELS = [10, 30, 60, 100];
export const JOB_NAMES = ['First Job', 'Second Job', 'Third Job', 'Fourth Job'];

export const CLASS_SKILLS = {
  warrior: {
    z: {
      // (2.13.0) a thrust you go with: the first foe it meets is carried to the end and thrown up (sim/juggle.js). It
      // was a line that left you where you stood.
      name: 'Lunge', type: 'dash', icon: 'lunge', unlock: 2, cd: 3, range: 6.5, minRange: 2.5, duration: 0.2, width: 1.5, carry: { air: 0.9 }, noRefund: true, rankOf: 'q',
      dmg: (s, lvl) => 0.85 * s.ad + 8 + 3 * lvl,
      desc: 'Thrust toward your cursor, going with the blade up to 6.5 m: everything on the way is struck, and the first enemy it meets is carried to the end and thrown into the air. A boss or a heavy enemy is only struck. Quick to come back.',
    },
    // (2.9.0) Rising Cut and Groundbreaker were a cone and a ring; Flail Swing is a thing a Warrior does with his weight now
    // (sim/warriorkit.js), on the same keys, damage and cooldowns.
    x: {
      name: 'Faultline', type: 'sig', sig: 'fault', icon: 'rising_cut', unlock: 10, cd: 5, range: 13, rankOf: 'e', // (2.68.0) sim/rkeys.js (it was Earthsplitter, a fissure carved as he walked)
      dmg: (s, lvl) => 1.15 * s.ad + 14 + 5 * lvl,
      desc: 'Drive your blade down: a crack races off along the ground, 13 m, striking and stunning what it passes under. Press again and you ride it: out you burst where it has got to, throwing everything within 3.4 m into the air. Left alone, it bursts at its end.',
    },
    c: {
      name: 'Flail Swing', type: 'sig', sig: 'flail', icon: 'groundbreaker', unlock: 18, cd: 12, range: 4, rankOf: 'w',
      dmg: (s, lvl) => 1.6 * s.ad + 30 + 8 * lvl,
      desc: 'Seize the enemy nearest where you aim (within 4 m) and swing it round you: whatever it strikes is struck and knocked away. Press again (or after a moment) and it is thrown where you aim, through whatever is in its way. A boss or a heavy foe is too much to lift: it takes one great heaving blow instead.',
    },
  },
  archer: {
    z: {
      // (2.13.4) it punishes the helpless: a sure crit on what cannot move (tripped, stunned, pinned or in the air)
      name: 'Snap Shot', type: 'bolt', icon: 'snap_shot', unlock: 2, cd: 2.5, range: 12, speed: 46, rankOf: 'q', opportunist: true,
      dmg: (s, lvl) => 0.9 * s.ad + 8 + 3 * lvl,
      desc: 'A quick arrow from the hip at the first enemy toward your cursor. On an enemy that cannot move (tripped by Tripline, stunned, pinned or in the air) it is a sure critical hit. Quick to come back.',
    },
    // (2.7.1) Pinning Shot and Scatter Shot were a line and a cone; Ko Ko: "scatter shot ... is very weak", "some skills
    // should be able to cause unique effects". Their places, damage and cooldowns, each a moment of its own (sim/archerkit.js).
    x: {
      name: 'Tripline', type: 'sig', sig: 'tripline', icon: 'pinning_shot', unlock: 10, cd: 5.5, range: 13, rankOf: 'e',
      dmg: (s, lvl) => 1.1 * s.ad + 14 + 5 * lvl,
      desc: 'An arrow trailing a rope. It sticks in the first enemy it meets, or in a tree, a rock or the ground at its reach (13 m). For 5 seconds the rope between you and the arrow is a tripwire: any enemy it sweeps through is struck for half and tripped (stunned a moment; a boss is slowed), once each. Press again to snap it back: an enemy on the arrow is yanked to your feet (something too heavy to move pulls you to it), an arrow in the ground pulls you to it. Stretched past 18 m, the rope snaps.',
    },
    c: {
      name: 'Bank Shot', type: 'sig', sig: 'bank', icon: 'scatter_shot', unlock: 18, cd: 10, range: 26, rankOf: 'w',
      dmg: (s, lvl) => 1.5 * s.ad + 25 + 7 * lvl,
      desc: 'An arrow that goes through every enemy in its way and rebounds off trees, rocks, walls and the edge of the map, up to 3 times, a third harder after each rebound (an enemy is struck at most twice). Its aim shows the path it will take: find the angle that brings it back through them.',
    },
  },
  rogue: {
    z: {
      // (2.13.2) it marks: your next Q on the marked enemy is a sure crit (sim/roguekit.js MARK)
      name: 'Flying Dagger', type: 'bolt', icon: 'flying_dagger', unlock: 2, cd: 3, range: 11, speed: 40, rankOf: 'q', daggerMark: true,
      dmg: (s, lvl) => 0.85 * s.ad + 8 + 3 * lvl,
      desc: 'Throw a dagger at the first enemy toward your cursor, up to 11 m away: it is marked for 4 seconds, and your next Q on it is a sure critical hit. Quick to come back.',
    },
    // (2.10.0) Whirl of Blades and Twin Fangs were a ring and a cone; each a thief's trick now (sim/roguekit.js), on the
    // same keys, damage and cooldowns. The Assassin keeps her Whirl (WHIRL below): her rhythm is built on it.
    x: {
      name: 'Pickpocket', type: 'sig', sig: 'pick', icon: 'veil', unlock: 10, cd: 5, range: 7, rankOf: 'e',
      dmg: (s, lvl) => 1.15 * s.ad + 14 + 5 * lvl,
      desc: 'Slip past the enemy nearest where you aim (within 7 m), cutting it, and come up behind it. Catch it in the middle of a wind-up and you lift the blow out of its hands: its attack comes to nothing (a boss\'s still lands), and for 6 seconds you hold it. Press again to throw it at the enemy nearest where you aim, more than twice as hard as the cut (a red blow, three times).',
    },
    c: {
      name: 'Shadow Swap', type: 'sig', sig: 'swap', icon: 'shadow_swap', unlock: 18, cd: 8, range: 11, rankOf: 'w',
      dmg: (s, lvl) => 1.7 * s.ad + 28 + 8 * lvl,
      desc: 'Throw a dagger: it sticks in the first enemy it meets, or in what stops it, or the ground at 11 m. For 4 seconds, press again to trade places with it: with an enemy, you stand where it stood and it stands where you stood, turned away from you and dazed, so your next blow is from behind; with the dagger in the ground, you are there. A boss is too heavy to move: you step to its back. Slip (Assassin): for 0.45 s as you swap, no blow reaches you.',
    },
  },
  mage: {
    z: {
      // (2.13.3) and from the first it strikes, a spark leaps on (sim/magekit.js SPARK); each subclass's lance keeps it
      name: 'Spark Lance', type: 'line', icon: 'spark_lance', unlock: 2, cd: 3, range: 14, width: 1.2, rankOf: 'q', spark: true,
      dmg: (s, lvl) => 0.9 * s.ad + 8 + 3 * lvl,
      desc: 'A thin lance of light that passes through every enemy in a line 14 m long. From the first it strikes, a spark leaps to the two nearest enemies within 5 m that the lance missed, for 60%. Quick to come back.',
    },
    x: {
      name: 'Flame Fan', type: 'sig', sig: 'fan', icon: 'flame_fan', unlock: 10, cd: 5.5, range: 7.5, angle: 1.3, rankOf: 'e', // (1.45) five tongues and their fires (sim/signature2.js)
      dmg: (s, lvl) => 1.1 * s.ad + 14 + 5 * lvl,
      desc: 'Sweep your open hand: five tongues of fire fan out one after another, 7.5 m long, the other way each time. Each burns what is on its line (up close, an enemy stands in two or three of them) and leaves a small fire where it ends for 3 seconds. A Pyromancer can call those fires in with Backdraft.',
    },
    // (2.11.0) Frost Ring (and the subclasses' Cinder and Ley Rings) was a ring round her; Threefold Sigil now
    // (sim/magekit.js), on the same key, damage and cooldown, in each subclass's element.
    c: {
      name: 'Threefold Sigil', type: 'sig', sig: 'sigil', icon: 'threefold_sigil', unlock: 18, cd: 12, range: 0, rankOf: 'w',
      dmg: (s, lvl) => 1.3 * s.ad + 25 + 7 * lvl,
      desc: 'Each press sets a sigil where you aim (within 9 m; it pulses where it lands), three within 6 seconds. The first two are joined by a line that strikes what crosses it; the third closes the triangle: everything inside erupts, and its edges burn for 3 seconds. Draw it round them to close them in (three on one spot burst there).',
    },
  },
};

// ---- (1.51) Class skills in the subclass's own element. Ko Ko, 9 December 2026: "skills should be in theme with all
// subclasses (e.g ice mage having fire fan, should be icicle fan or so)". The Mage's three were one of each element
// for every Mage: a spark, a fan of fire, a ring of frost. Each Mage subclass now has them in its own: the same
// buttons, reach and damage, its own name and look, and each feeds its kit's rule (`element`: a hit from it sets a
// burn for the Pyromancer, a Hoarfrost for the Frostbinder; the Ley Mage's are ley light). The Warrior's, Archer's
// and Rogue's class skills are steel and arrows, which suit all their subclasses as they are.
const M = CLASS_SKILLS.mage;
// (1.70) Ko Ko: "all the w skills look the same, can you mix up the w skill which usually starts the chain effects". The
// first class skill (the W key) was one skill for a whole class: a Lunge for every Warrior, a Snap Shot for every
// Archer, a Flying Dagger for every Rogue, a lance for every Mage. Each subclass has its own now: its own name, reach
// and shape, and a look of its own (render/skillfx.js, the `z_` effects). All are a blow down a line toward the cursor
// (so every kit's chain starts the same honest way), but a Bulwark's is short and wide and shoves, a Samurai's long
// and thin, a Corsair's kicks him back; the same damage as before.
const W = CLASS_SKILLS.warrior, A = CLASS_SKILLS.archer, G = CLASS_SKILLS.rogue;
/** (2.10.0) The Rogue's Whirl of Blades as it was: the Assassin keeps it (her Bloodwheel and her W, R, W, Q rhythm stand on it). */
const WHIRL = {
  name: 'Whirl of Blades', type: 'nova', icon: 'whirl_of_blades', unlock: 10, cd: 5, radius: 3.4, knockback: 0, rankOf: 'e',
  dmg: (s, lvl) => 1.15 * s.ad + 14 + 5 * lvl,
  desc: 'Spin once with both blades out: everything within 3.4 m of you is cut.',
};
// (2.15.0) Ko Ko: "the basic characters have much better skills now ... the standard for the subclasses have gone up as
// much so that players will not feel bad to give up the base class". A subclass's own skill on Z keeps what the class's
// did (Lunge's throw into the air, Snap Shot's sure crit on an enemy that cannot move, Flying Dagger's mark) and adds
// its own, and strikes SWAP_UP times as hard as the class's (unless it has numbers of its own). Learnt with a point on
// the 2nd Job's tab (sim/skilltree.js SWAP_SLOTS); until then the class's stays.
export const SWAP_UP = 1.3;
const KEEPS = {
  launch: 'The first enemy it strikes is thrown into the air (a boss or a heavy enemy is only struck).',
  opportunist: 'On an enemy that cannot move (tripped, stunned, pinned or in the air) it is a sure critical hit.',
  daggerMark: 'Each enemy it strikes is marked for 4 seconds: your next Q on one is a sure critical hit.',
};
const line = (base, o) => {
  const d = { ...base, type: 'line', ...o };
  if (!o.dmg && typeof base.dmg === 'function') d.dmg = (s, lvl) => SWAP_UP * base.dmg(s, lvl);
  if (base.carry && base.carry.air) d.launch = base.carry.air; // a Warrior's thrust still throws what it meets
  const keep = ['launch', 'opportunist', 'daggerMark'].filter((k) => d[k]).map((k) => KEEPS[k]);
  if (keep.length && d.desc) d.desc = `${d.desc.replace(/ Quick to come back\.$/, '')} ${keep.join(' ')} Quick to come back.`;
  return d;
};
/** (1.71.10) How much harder the Assassin's Black Needle (z) and Whirl of Blades (x) strike than the Rogue's (set on the bench). */
export const ASSASSIN_QUICK = { z: 2.4, x: 2.4, needleRange: 14, whirlRadius: 4.4 }; // (1.72.2) Ko Ko: "the assassin's skills which has little damage and range": 1.8 to 2.4 each, and reach (11 m to 14, 3.4 m to 4.4): 9.32M to 9.83M on the bench, Requiem as it was // (bench, an average player, five fights: 8.76M to 9.57M a second, Requiem a fifth lighter to pay for it; Black Needle 1% to 4%, Whirl 2% to 6%)
export const SPEC_CLASS_SKILLS = {
  berserker: {
    // (2.81.0) sim/redwork.js. Ko Ko: "w as it is too short range is not fun to use", "r skill is a little lame"
    z: { ...W.z, name: 'Rend', type: 'sig', sig: 'rend', icon: 'reap', range: RED.rend.len, width: RED.rend.width, minRange: undefined, duration: undefined, carry: undefined, launch: 0.9,
      dmg: (s, lvl) => SWAP_UP * W.z.dmg(s, lvl), desc: 'Three claws of red steel tear through everything in a line 14 m long, and the first they meet is thrown into the air. Press again within 2.6 seconds and they are torn back, for three quarters as much: what they caught is dragged up to 7 m to you, and what is too heavy to drag is torn deeper. Rend leaves an Open Wound for 6 seconds: your blows on it have a chance to mend you.' },
    x: { ...W.x, name: 'Chain Axe', sig: 'axe', icon: 'blood_pact', range: RED.axe.reach, desc: 'Throw a chained axe up to 14 m. As it lands its chain drags in everything within 7.5 m. It stands there spinning for 3.6 seconds, cutting everything within 3.4 m; in a boss, it goes where the boss goes. Press again and its chain hauls you to it, through everything between, and you tear it out: everything within 5 m is struck and thrown into the air, and the ground stays red for 5 seconds. Left alone, it bursts where it is, half as hard.' },
  },
  bulwark: { c: { ...W.c, sig: undefined, ...VAULT }, z: line(W.z, { name: 'Shield Bash', icon: 'shield_bash', range: 8, width: 3.4, stride: 5, shove: 0.4, castFx: 'z_bash', dmg: (s, lvl) => 1.1 * s.ad + 10 + 4 * lvl, desc: 'Drive your shield through everything 8 m in front of you, wide as a door, and shove it back. You go in behind it, up to 5 m. Quick to come back.' }), // (1.74.17) Ko Ko: "extremely low range, make it more powerful or just extend its range": both (4.5 m and 0.85 AD before)
    x: { ...W.x, name: 'Shield Ride', sig: 'shield', icon: 'shield_ride', range: 9, desc: 'Ride your shield for 2.3 seconds, far faster than you run, steering toward your cursor. Whatever you ram is struck, thrown aside and counted as a Reckoning, and you take half damage on the way. Press again (or run into something too heavy to ram) and you kick the shield on: 9 m through everything ahead, and the ground it crossed is held for 5 seconds: you and friends on it take 25% less damage.' },
  },
  samurai: {
    // (2.82.0) sim/stillwork.js
    z: { ...W.z, name: 'Hanging Cut', type: 'sig', sig: 'hang', icon: 'flash_draw', range: STILL.hang.len, width: STILL.hang.width, minRange: undefined, duration: undefined, carry: undefined, launch: undefined, desc: 'One cut through everything in a line 14 m long, and it stays there, hanging in the air, for 5 seconds (two at most). Dash through it (Q, E, D or C) and it falls: everything along it is struck again and wounded, and Iai Slash is ready in half the time. Go along it and it falls at three quarters; go across it and it is half as hard again, and throws them into the air.' },
    c: { ...W.c, name: 'Moon on Water', sig: 'moon', icon: 'moon_arc', cd: 10, range: STILL.moon.len, desc: 'Dodge the next attack and counter from behind. For up to 1.1 seconds you wait for a hit (you can still walk). The first attack that would hit you does no damage: you blink behind the attacker and cut everything within 4.2 m, always a critical hit on the attacker, leaving three Open Wounds on it. Iai Slash is then ready at once, and this skill comes back in half the time. If nothing hits you, or you press again, you make a weaker cut 7 m ahead instead.' },
    x: { ...W.x, name: 'One Breath', sig: 'breath', icon: 'one_breath', range: 11, desc: 'Be still: a ring closes on you. Press again just as it closes and you cut 11 m through everything ahead, twice as hard, always a critical hit, opening two wounds on each, and Iai Slash is ready. Too soon and the cut is half of that. You can walk while you wait.' },
  },
  sharpshooter: { // (2.86.0) sim/wyrmwork.js
    z: { ...A.z, name: 'Flush', type: 'sig', sig: 'flush', icon: 'wyrm_flush', range: WYRMWORK.flush.reach, radius: WYRMWORK.flush.r, width: undefined, dmg: (s, lvl) => 1.5 * A.z.dmg(s, lvl), desc: 'Your dragon dives where you aim, up to 14 m off, raking what it passes. Everything within 4.2 m of where it lands is struck, Wyrmmarked and thrown into the air. Press again within 2.4 seconds and you shoot them down: an arrow for each (at least three, nine at most), always a critical hit, and it keeps whoever is still in the air up there.' },
    x: { ...A.x, name: 'Dragonline', sig: 'dline', icon: 'dragonline', range: WYRMWORK.line.len, radius: undefined, dmg: (s, lvl) => 1.6 * A.x.dmg(s, lvl), desc: 'Loose an arrow on a chain through everything in a wide lane, 16 m long and 7 m across: up to nine enemies are struck, Wyrmmarked and held on it. Press again within 3 seconds and your dragon hauls them all to where you point (up to 16 m) and slams them together: everything within 4 m is struck, harder for each one on the chain. What is too heavy to move takes the slam where it stands.' },
  },
  windrunner: { // (2.84.0) sim/skywork.js
    z: { ...A.z, name: 'Updraft', type: 'sig', sig: 'updraft', icon: 'updraft', range: SKY.up.reach, dmg: (s, lvl) => 1.15 * A.z.dmg(s, lvl), radius: SKY.up.r, width: undefined, desc: 'Call up a column of wind where you aim, up to 12 m, 3.4 m round: everything in it is struck and thrown into the air. It stands for 4.5 seconds. An arrow of your Q that passes through it throws up whatever is in it again, for 60% of the arrow. Stand in it yourself and you run 35% faster, and blows find you 30% less.' },
    c: { ...A.c, name: 'Homeward Arrow', sig: 'home', icon: 'homeward_arrow', range: SKY.home.len, dmg: (s, lvl) => 2.8 * A.c.dmg(s, lvl), desc: 'An arrow that goes 14 m out, then turns for wherever you are by now and comes back in a curve, through everything both ways. Be there when it lands and you catch it: it is ready again at once, and 30% harder. Three catches, and the fourth throw is the great one, nearly twice as wide. Stand still and it comes back to you.' },
    x: { ...A.x, name: 'Windfall', sig: 'slip', icon: 'slipstream', range: GALE.slip.len, radius: undefined, dmg: (s, lvl) => 1.5 * A.x.dmg(s, lvl), desc: 'An arrow so quick that the air shuts behind it. It flies to where you aim, up to 20 m, and everything along the way is struck and swept after it, into one heap where it stops. Press again within 3 seconds and the wind takes you there too: nothing can touch you on the way, you come down in a gust that throws them all into the air, and Evasive Roll is ready. What is too heavy to move is struck where it stands.' }, // (2.87.0) sim/galework.js
  },
  grovekeeper: { // (2.84.0) sim/skywork.js
    z: { ...A.z, name: 'Briar Wall', type: 'sig', sig: 'briar', icon: 'briar_wall', range: GROVE.wall.reach, width: undefined, desc: 'Grow a hedge of briars across the way where you aim, up to 11 m off, 9 m long, for 5 seconds. It holds what it catches for 0.7 seconds, and whatever stands in it is torn and slowed by 45%. Press again and it closes on its middle: everything within 6.5 m is dragged there, and what is near the hedge is struck. It closes by itself at the end.' },
    c: { ...A.c, name: 'Seed Pod', sig: 'pod', icon: 'seed_pod', range: GROVE.pod.reach, radius: GROVE.pod.r, desc: 'Throw a seed pod up to 12 m. For 4 seconds it drinks from your blows: every Q of yours swells it, wherever you strike, and so does every thorn your Sentinels loose. Full, it bursts, 4.8 m round, up to three times as hard, and a Sentinel takes root there if you have room for one. Press again to burst it sooner.' },
    x: { ...A.x, name: 'Wake the Elder', sig: 'elder', icon: 'elder', range: ELDER.reach, radius: ELDER.riseR, dmg: (s, lvl) => 1.5 * A.x.dmg(s, lvl), desc: 'The oldest tree of the grove gets up where you aim, up to 12 m off, throwing everything within 4 m into the air. For 10 seconds he walks to whoever is near and stamps on them (3.6 m round, slowed). Press again and he charges where you point, up to 16 m, carrying what he meets, and throws it all up at the end. Where he goes back into the ground, a Sentinel takes root, if you have room.' }, // (2.87.0) sim/galework.js
  },
  // (1.71.10) Ko Ko, 10 December 2026: "assassin's w needs more power budget. Maybe add extra unique chain interactions for
  // the class", and "assassin's r also need more power". His W and R (the keys) are Black Needle and Whirl of Blades: each
  // 2% of his damage on the bench, the quick skills nobody pressed for what they did. Now each has a job in his chain of
  // openings (sim/chains.js REACTIONS.assassin): the needle lays Exposed on all it passes through (Shadowstrike's opening
  // and the 15% he deals more), and the whirl, on an opening, draws in and cuts everything round it and gives the needle
  // back, so W, R, W, Q is a rhythm. And each strikes 80% harder (ASSASSIN_QUICK), and Requiem a fifth lighter, so the budget moves to them.
  assassin: {
    z: { ...G.z, name: 'Black Needle', type: 'sig', sig: 'needles', icon: 'black_needle', range: DARKS.needle.len, width: DARKS.needle.width, minRange: undefined, duration: undefined, dmg: (s, lvl) => ASSASSIN_QUICK.z * G.z.dmg(s, lvl), desc: 'Three needles too thin to see, side by side, 14 m through everything. Far off one of them finds somebody; up close all three do, and they stay in for 6 seconds. Press again and they are torn out, all of them at once: each hurts as it comes, and everybody they were in is Exposed for 3 seconds (15% more from you, and Shadowstrike finds its back).' },
    x: { ...WHIRL, radius: ASSASSIN_QUICK.whirlRadius, dmg: (s, lvl) => ASSASSIN_QUICK.x * WHIRL.dmg(s, lvl), desc: 'Spin once with both blades out: everything within 4.4 m of you is cut, and everything within 8.5 m is drawn in to you. On an Exposed enemy it draws in everything round it (Bloodwheel), and Black Needle is ready again. Press again within 2 seconds: you are behind the enemy nearest your cursor (within 9 m), and round you go once more.', again: 'flick' },
  },
  shadowdancer: {
    // (2.82.0) sim/veilwork.js
    z: { ...G.z, name: 'Twin Fangs', type: 'sig', sig: 'scissor', icon: 'twin_fangs', range: VEIL.cross.reach, width: undefined, minRange: undefined, duration: undefined, desc: 'Two blades thrown out to either side of you: they cut what they pass, and cross where you aim, up to 13 m away, for twice as much. Every shadow of yours throws a pair of its own, and they all cross in the same place: the more of them stand, the harder it lands.' },
    c: { ...G.c, name: 'Pirouette', sig: 'pirouette', icon: 'pirouette', cd: 12, range: VEIL.spin.r, desc: 'Spin for 1.4 seconds, moving as you like and faster than you run, and take 30% less: everything within 4 m is cut five times a second. You leave a shadow where you begin, and every shadow of yours spins where it stands, for half. It ends in one wide turn (5.4 m); press again to end it sooner.' },
    x: { ...G.x, name: 'Curtain Call', sig: 'curtain', icon: 'curtain_call', range: 10, desc: 'Cut through the enemy nearest your cursor (within 10 m) and out the other side. Every shadow you have standing goes with you, each from where it stands, each cutting everything on its way for nearly half. A shadow stays where you set out from.' },
  },
  corsair: {
    // (2.83.0) sim/powderwork.js
    z: { ...G.z, name: 'Powder Line', type: 'sig', sig: 'powder', icon: 'powder_line', range: POWDER.line.len, dmg: (s, lvl) => 1.2 * G.z.dmg(s, lvl), width: POWDER.line.width, minRange: undefined, duration: undefined, desc: 'Pour a line of black powder along the ground where you aim, 12 m long. Enemies on it are slowed by 30% for 2 seconds. A shot, a cask or a cannonball near it lights it, or press again; left alone it lights by itself after 2 seconds. The fire runs along it, burns everything on it and sets off every cask beside it.' },
    c: { ...G.c, name: 'Deck Gun', sig: 'gun', icon: 'deck_gun', cd: 12, range: POWDER.gun.reach, desc: 'Set a ship\'s gun down where you stand and it fires where you aim, up to 16 m, striking everything within 3.4 m. Press again for the second round and the third, each where you aim then. The last is twice as hard and 4.2 m round. A ball sets off casks and powder where it lands. Leave it alone and it fires by itself, slowly, at whoever is nearest.' },
  },
  pyromancer: {
    z: { ...M.z, name: 'Fire Whirl', type: 'sig', sig: 'whirl', icon: 'fire_whirl', element: 'fire', range: EMBERS.whirl.reach, width: undefined, radius: EMBERS.whirl.r, desc: 'A whirlwind of fire that goes where you point for 6 seconds, dragging in and burning everything it reaches. Each other skill of yours that strikes something inside it makes it a size bigger, up to three. Flamestep through it and Flamestep is back at once. Press again and it bursts, throwing everything into the air: the bigger, the harder. It bursts by itself at the end.' },
    x: { ...M.x, name: 'Fire Torrent', sig: 'torrent', icon: 'fire_torrent', element: 'fire', range: EMBERS.torrent.len, angle: undefined, dmg: (s, lvl) => 1.5 * M.x.dmg(s, lvl), desc: 'Fire pours out of both your hands for 2.2 seconds, 9.5 m long, wherever you point. You can walk, and use your other skills, while it burns. Press again and what is left of it goes at once: a blast that throws everything before you away, and you 6.5 m back. Left alone it ends in the blast, and you stay where you are.' },
    c: { ...M.c, name: 'Combustion', sig: 'snap', icon: 'cinder_bloom', element: 'fire', range: EMBERS.snap.reach, radius: EMBERS.snap.r, noAim: true, desc: 'Snap your fingers. Everything burning within 18 m of you goes up where it stands, up to 60% harder the more it burns, and whoever is within 3 m of it is burnt too (35%). No aiming. With nothing burning, nothing happens and it is ready again.' },
  },
  frostbinder: {
    z: { ...M.z, name: 'Flash Freeze', type: 'sig', sig: 'flash', icon: 'icicle_fan', element: 'ice', range: RIME.flash.len, angle: RIME.flash.arc, width: undefined, desc: 'Everything before you, 8.5 m out, freezes solid, and a great stone of ice stands there. Press again within 2.4 seconds and you send the lot where you point: the stone, and everyone frozen near you. What slides knocks the next one on ahead of it, frozen too, and breaks (2.9 m). A boss cannot be frozen; the stone breaks on it.' },
    x: { ...M.x, name: 'Skate', sig: 'ice', icon: 'skate', element: 'ice', range: 0, desc: 'Away over your own ice for 2.4 seconds, twice as fast as you run, steering toward your cursor. What you brush past is cut and takes Hoarfrost. Skate a ring round somebody and everything inside it freezes solid. Press again, or let it run out, and the whole track shatters: everything on it is struck, stunned and takes 2 Hoarfrost.' },
    c: { ...M.c, name: 'Great Icicle', sig: 'prism', icon: 'rime_prism', element: 'ice', range: PRISM.reach, radius: PRISM.r, desc: 'An icicle as big as a tower comes down where you aim, up to 13 m, on everything within 3.2 m, and stands for 10 seconds. A lance of yours that meets it goes on as three, each at an enemy of its own. The Glacier Spear, your third Q, breaks it: 4.4 m round. Press again and it topples where you point, 9 m long, and freezes what it falls on solid.' },
  },
  leymage: {
    z: { ...M.z, name: 'Ley Well', type: 'sig', sig: 'well', icon: 'ley_well', element: 'ley', range: WELL.reach, width: undefined, radius: WELL.r, desc: 'Open a well in the ley where you aim, up to 14 m. It draws in everything within 5.5 m and leaves your Ley Mark on it for 8 seconds: your other skills strike a marked enemy 15% harder, and each sets off its own chain reaction on it. For 4 seconds every bolt of yours that passes near bends into the well and bursts there, twice. Press again to shut it, or it shuts by itself: a blow that is harder for each bolt it drank.', short: 'Draws them in and Marks them. Your bolts bend into it and burst there twice. Press again to shut it: harder for each bolt it drank.' },
    x: { ...M.x, name: 'Starfall', sig: 'stars', icon: 'orrery', element: 'ley', range: STARS.fall.reach, angle: undefined, dmg: (s, lvl) => 1.5 * M.x.dmg(s, lvl), desc: 'Every star round you is thrown, one after another, at the enemies near your cursor (2.5 m round each). With five or more, the last is a great one: 5 m, three times as hard, and it throws them into the air. With none, two come for it. Until you throw them they circle you, and strike what they touch.' },
    c: { ...M.c, name: 'Upfall', sig: 'upfall', icon: 'upfall', element: 'ley', range: STARS.up.reach, radius: STARS.up.r, desc: 'The ground lets go of everything within 5 m of where you aim, up to 14 m off. Up they fall, hang there for a second, and come down hard. Press again and they come down at once, a fifth harder. (A boss is too heavy to lift: it is struck harder instead.)' },
  },
  ...on(M_CLASS_SKILLS), // (the Mender: menderpaths.js, only while it is open)
};

/**
 * (2.54.0) Ko Ko: "all z x c skills need to be powerful for both mobbing and bossing". Measured on a pack of eight, several of them struck one, two or four of it. Those
 * break where they land now: whatever the skill strikes, everything within `r` metres of it takes `share` of the blow, each enemy once a cast. (A lone boss: no more.)
 */
export const BREAK = {
  warrior: { x: { r: 3.2, share: 0.6 } },
  archer: { z: { r: 3, share: 0.6 }, c: { r: 3, share: 0.6 } },
  rogue: { z: { r: 3.2, share: 0.6 }, x: { r: 3.4, share: 0.6 }, c: { r: 3.6, share: 0.6 } },
};
export const breakMethods = {
  skillBreak(e, base, opts, B) {
    const p = this.player, all = p.brk || (p.brk = {});
    let S = all[opts.source];
    if (!S || this.time - S.at > 1.2) S = all[opts.source] = { at: this.time, seen: {} };
    S.seen[e.id] = 1;
    let n = 0;
    for (const o of this.enemies.slice()) {
      if (o === e || o.dead || o.state === 'spawn' || o.ally || S.seen[o.id] || dHypot(o.x - e.x, o.z - e.z) > B.r + (o.radius || 0)) continue;
      S.seen[o.id] = 1; n++;
      this.hitEnemy(o, base * B.share, { source: opts.source, broke: true, chainEcho: true, canCrit: opts.canCrit }); // (an echo, as chains.js's are: it sets nothing else off)
    }
    if (n) this.emit('skillBreak', { x: e.x, z: e.z, r: B.r, slot: opts.source, spec: p.spec, hero: this.cur ? this.cur.pid : 0 });
  },
};
/** The kit with it said on each skill that breaks. */
export function withBreaks(kit, cls) {
  const T = BREAK[cls]; if (!T) return kit;
  const out = Object.assign({}, kit);
  for (const k in T) if (out[k] && out[k].desc) out[k] = Object.assign({}, out[k], { desc: `${out[k].desc} It breaks where it lands: everything within ${T[k].r} m of what it strikes takes ${Math.round(T[k].share * 100)}% of the blow.` });
  return out;
}
