// Forms (1.14, docs/design/kits-2.md): every subclass has a bossing mode, a form with its own model and its own
// Q W E R for a while. FORMS[spec] is the form; its kit lays over the subclass's (D and F, the borrowed skills,
// stay, so a borrowed shade keeps copying, form skills included). Also here: the new kinds of skill the 1.14 kits
// are made of (`castKit2`), mixed into World (see the bottom of world.js).
//
// New skill types:
//   arc       a sweep in front of you (range, angle); fx names its look; may deflect shots, knock back, freeze, burn
//   shot      one heavy homing shot at the enemy nearest the cursor
//   fan       several shots in a fan toward the cursor (feathers, kunai, arrows)
//   blinkTo   appear toward the cursor at once; may leave fire, or an ice double that bursts
//   stream    held: pours shots at the enemy nearest the cursor until let go (or it runs out)
//   draw      held: draw a line on the ground with the mouse; let go and it burns
//   chain     auto-aimed: leaps from enemy to enemy, burning ones first
//   feed      the Berserker's Bloodletter: a cleave that feeds Whirlwind
//   nova2     a great burst round you (or at the cursor: at); a form's last skill (finale) ends the form
//   boomerang thrown out and back, hitting on both ways
//   lance     a fast piercing line that gives Hoarfrost
//   combo     a string of steps, each press the next one
//   riposte   a counter stance: what meets it is answered
//   requiem   the Assassin's R: vanish, strike the marked enemy up to 5 times, then the Reaper
//   verdict   the Shadowdancer's R: hide in the shadow, kunai pour on their own until the mark bursts
//   shadowcast throw your shadow; again to swap with it
//   transform enter the form
//   cyclone   a storm at the cursor that pulls and cuts; a finale
import { on, M_FORMS } from './menderpaths.js';
import { DANCE } from './shadowkit.js';
import { dAtan2, dCos, dSin, dHypot } from './dmath.js';
import { CONFIG } from '../config.js';
import { rankDmg } from './defs.js'; // (1.28)
import { NEW_FORMS } from './newkits.js'; // (1.31)

const TAU = Math.PI * 2;
const dist = (ax, az, bx, bz) => dHypot(ax - bx, az - bz);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ad = (k, flat = 0, lvl = 0) => (s, l) => k * s.ad + flat + lvl * l;
const angGap = (a, b) => {
  let d = (a - b) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return Math.abs(d);
};

/** How long forms last, and the wait before a form's own R can go (so the press that opened it cannot end it). */
// rest: after a form ends, the seconds before its R (or its marks, or the Gale) can bring it back; fixed, haste does
// not shorten it, so a form is a part of the fight (about a third of it), not all of it
/**
 * (1.74.36) Ko Ko: "samurai ulti in bossing form should do way more damage and % missing health damage but end the bossing
 * form (this should be consistent for all subclasses as they should not be trapped in bossing form, and not have to manage
 * an extra skill to click off cooldown to maintain max dps)". Every form's R is its finale: one press, `finaleMult` times
 * its damage (more the longer you have been in the form, up to `grow` again at the end), and each enemy it strikes takes
 * a share of the health it is missing besides (`missing`, a boss `missingBoss`), and the form ends. If the form runs out
 * first the finale goes off by itself at the nearest enemy (`reach`), so waiting costs nothing. `win`: how long its blows
 * count as the finale's (Whiteout's cuts take a few seconds).
 */
// (1.74.37) Ko Ko: "any % hp dmg on bosses is too strong, especially with raid bosses planned for the future. Could keep it
// just for mobs and elites": a boss loses no share of its missing health (missingBoss 0), as with every other such skill
export const FINALE = { grow: 0.5, missing: 0.12, missingBoss: 0, win: 6, reach: 30 };
export const FORM = { dur: 12, rWait: 1.2, wyrmMarks: 3, wyrmTime: 20, galeMax: 150, calmGrace: 3, rest: 0, restMin: 0 }; // (1.14.2) no rest after a form: R's own cooldown is the only wait (spam it)

/** (1.21.3) The Sharpshooter's dragon guard: it takes one blow that would fell her, or take a fifth of her life or
 *  more, whole; back 10 seconds after she was last hit, or at once as she breaks one of a hundred-bar boss's bars.
 *  (2.78.0) `sight`, `sightBig`: in Dragonsight it takes a tenth or more and is back 6 seconds after its last bite. She fights bosses from that form nine minutes in ten, with only Q and W, so none of
 *  what keeps the others up is hers: she fell 8 times in the fights a Windrunner fell once in (tools/bossttk.mjs), and the guard, asking for ten seconds without a scratch, never came back. */
export const DRAGON_GUARD = { big: 0.2, regen: 10, bite: 2.5, sight: 6, sightBig: 0.1 }; // (1.35.2) bite: what it deals to whoever struck her, as a share of her attack damage (and a Wyrmmark)

export const FORMS = {
  // ------------------------------------------------------------------ Warrior
  berserker: {
    name: 'Crimson Fiend', look: 'form_berserker', dur: 12, // (2.81.0) thirty seconds with the cycle's eighteen (rotation.js), and no switch: Ko Ko, "his t skill being toggle takes away the fun of the bossing mode"
    blurb: 'Crimson Oath wakes the demon in the blood: horns, embers under the skin, and three skills made for tearing.',
    kit: {
      // (1.65) Ko Ko, of the crescent: "Just weird to have it on his q". The cleave no longer throws one; what the crescent
      // dealt to whatever stood in the cleave (60% of it, again) is in the cleave itself now, so a boss takes what it took.
      // (2.15.4) Ko Ko: "his crimson form has too big range, make it chain every x attacks with that size rather than every
      // attack with different animations for each chain (q1 a little bigger than base form -> q2 bigger -> q3 biggest)".
      // Three blows, Q after Q: only the third reaches the old 6.5 m. The three together deal what three old cleaves did.
      q: { key: 'Q', name: 'Hellcleave', type: 'combo', icon: 'hellcleave', unlock: 1, cd: 3.5, step: 0.3, reset: 2, feeds: true,
        steps: [{ range: 4.6, angle: 2.3, fx: 'hellcleave1', mult: 0.8 }, { range: 5.6, angle: 2.6, fx: 'hellcleave2', mult: 1 }, { range: 6.8, angle: 2.9, fx: 'hellcleave3', mult: 1.3 }],
        dmg: ad(3.36, 38.4, 11.2),
        desc: 'Three cleaves of hellfire, Q after Q, each wider than the last: a rising cut (4.6 m), a backhand (5.6 m, harder), then an overhead blow that splits the ground (6.8 m, harder still). Each feeds a Whirlwind that is spinning, as Bloodletter does.' },
      w: { key: 'W', name: 'Inferno', type: 'spin', icon: 'inferno', fx2: 'inferno', unlock: 2, cd: 8, radius: 5.6, duration: 4, tick: 0.5, tickMult: 0.25, interrupt: true, crescents: true, dmg: ad(1.2, 16, 5),
        desc: 'A Whirlwind of fire, 5.6 m, for 4 seconds, that you can run with; every beat throws a red crescent at the nearest enemy.' },
      e: { key: 'E', name: 'Hellrush', type: 'dash', icon: 'hellrush', fx2: 'hellrush', unlock: 3, cd: 4, range: 11, minRange: 3, duration: 0.24, width: 3.2, stunAll: 0.4, dmg: ad(2.2, 28, 8),
        desc: 'Run 11 m straight through them, axe down, fire behind you: everything in the way is struck and staggered. Nothing can hit you on the way.' },
    },
  },
  bulwark: {
    name: 'Aegis', look: 'form_bulwark', dur: 12,
    blurb: 'Hold the Line raises the Aegis for 12 seconds: radiant plate, three great blows on Q, every skill of yours in its combination without waiting for Q (Dawn Wheel, Dawnquake, Falling Dawn, Orbit, Dawn\'s Grip), a charge that stuns even bosses, and Judgment to end it.',
    kit: {
      q: { key: 'Q', name: 'Dawnbreaker', type: 'combo', icon: 'dawnbreaker', unlock: 1, cd: 4.5, step: 0.34, reset: 2.2, stun: 0.5, thirds: true,
        steps: [{ range: 10.5, angle: 2.4, fx: 'aegis1' }, { range: 11.5, angle: 1.9, fx: 'aegis2', mult: 1.35 }, { range: 13.5, angle: 1.05, fx: 'aegis3', mult: 2.1 }], // (1.16.2) further than the Cleave's 9 m
        sweet: { from: 0.65, mult: 0.6 },
        dmg: ad(3.0, 36, 11),
        desc: 'Three blows, Q after Q, each reaching further than Cleave: a rising sweep (10.5 m), a shield-edge cut (11.5 m), then a great overhead blow that lands far ahead (13.5 m); the last two hit 35% and 110% harder. Each strikes harder at the end of its reach: enemies in the outer third take 60% more (the sweet spot, shown in gold on the ground while you are the Aegis), and only there does it stun for a moment (bosses stagger). The cooldown runs from the first blow; each next blow is ready a third of the way through it.' },
      e: { key: 'E', name: 'Aegis Charge', type: 'dash', icon: 'aegis_charge', fx2: 'aegischarge', unlock: 3, cd: 1, range: 9, minRange: 3, duration: 0.26, width: 2.6, stunAll: 1, dmg: ad(1.9, 24, 7),
        desc: 'Charge 9 m behind your shield, hitting everything you run through and stunning it for 1 second, bosses too. Nothing can hit you mid-charge. 1 second cooldown.' },
      r: { key: 'R', name: 'Judgment', type: 'nova2', icon: 'judgment', fx: 'judgment', unlock: 6, cd: 1, radius: 8.5, stun: 1.2, finale: true, finaleMult: 1, dmg: ad(6.5, 90, 22),
        desc: 'Bring the Aegis down: a column of light hits everything within 8.5 m and stuns it for 1.2 s (bosses stagger hard). Ends the Aegis.' },
    },
  },
  // ------------------------------------------------------------------- Archer
  sharpshooter: {
    // (1.16.18) remade for the sniper's fantasy: one huge dragon shot at a time, drawn and loosed, across the whole field
    // (28 Dec) and it is her companion that grows, never she who changes (Ko Ko: "I don't want the player to become a dragon ... it should be a companion"): no body of its own (rigged.js heroLook). R calls it when its Hunger is full (dragonkit.js)
    name: 'Dragonsight', look: 'spec_sharpshooter', dur: 12, viaR: false, rReady: true, refreshOnHit: true, renewMost: 2, rest: 8, // (2.37.0) renewed twice at the most, then a rest: renewed by every shot, the dragon never left, and she pressed four of her thirteen skills a fight (tools/kitaudit.mjs). (28 Dec) 8 seconds of it, not 14: its Hunger has to fill again after
    // ((1.21.3) every Wyrmshot that strikes renews it in full, and a draw still held when it runs out keeps it until the shot is loosed)
    blurb: 'Your dragon has eaten its fill. Press R and it grows to its full size and fights beside you: its bites reach 5 m and hit far harder. Q sends it across the whole field in fire, for a crowd. R is the great shot, for a boss: hold it to draw through five stages, a second each, and let go to loose one dragon of light straight through everything on a 46 m line (5 times a tap at the first stage, 25 at the fifth). Let go in the bright moment just after a stage and it is Perfect: twice that. Twice, a Wyrmshot that strikes as Dragonsight wanes renews it in full; then the dragon rests. A draw still held when it runs out keeps it until you let go. Dragon\'s Gaze (W) fixes its eye on one enemy, which takes more from every Wyrmshot after.',
    kit: {
      // (28 Dec) Q was a ricochet of light through six enemies: it is the dragon itself now, and the key for a pack
      q: { key: 'Q', name: 'Fire Across the Field', type: 'sig', sig: 'firepass', icon: 'wyrmfang', unlock: 1, cd: 4, range: 38, free: true, lock: 0, ownWait: true,
        kindle: { n: 1, mult: 1.35, splash: 5 }, dmg: ad(14, 160, 50), // (more than D's own line of fire, and well over the bite or two it misses while it is away)
        desc: 'Your dragon, full grown, flies across the whole field through where you aim, breathing fire: everything within 4.5 m of its path is burned, from 15 m behind you to 38 m ahead. It loads the dragonfire too: your next Wyrmshot hits 35% harder and bursts 5 m round everything it strikes. Works while you draw.' },
      w: { key: 'W', name: "Dragon's Gaze", type: 'gaze', icon: 'dragon_gaze', unlock: 2, cd: 10, range: 46, gaze: { dur: 8, per: 0.12, max: 5, start: 1 }, darts: { n: 3, speed: 50, gap: 0.12 }, dmg: ad(1.0, 11, 3.6),
        desc: "Fix the dragon's eye on the enemy nearest your cursor (46 m) for 8 seconds, and three small dragons fly at it at once. It starts with a stack already: every Wyrmshot that strikes it makes it take 12% more from the next (from 12%, up to 60%), and the Perfect moment is longer while you aim at it. Works while you draw." },
      e: { key: 'E', name: 'Wyrmstep', type: 'blinkTo', icon: 'wyrmstep', fx: 'wyrmstep', unlock: 3, cd: 3.5, range: 7, minRange: 2,
        dmg: () => 0,
        desc: 'Blink 7 m toward your cursor in a flash of scales. A Wyrmshot being drawn stays drawn.' },
      r: { key: 'R', name: 'Wyrmshot', type: 'wyrmshot', icon: 'dragonfire', fx: 'wyrmshot', hold: true, free: true, unlock: 6, cd: 0.6, range: 46, width: 2.6, slow: 0.35,
        charge: { maxT: 5, step: 1, stages: 5, mult: 0, r1: 1, perfect: 0.25, perfectMult: 1, perStage: 5, perfectPer: 10 }, seek: 5, // (1.16.19) five stages, a second each; (1.19.5) each stage reached is five times a tap's damage: 5x, 10x ... 25x at the fifth; (1.21.3) Perfect, ten times a stage: up to 50x
        dmg: ad(1.74, 20.3, 6.4), // (2.44.0) half as hard again: loosing it was worth no more than leaving R alone and pressing Q and W (tools/kitaudit.mjs) // (a tap; (1.19.5) each stage reached is 5x this: 25x at the fifth; (1.21.3) Perfect, 10x a stage: 50x at the fifth)
        desc: 'Hold R to draw (you walk slowly), let go to loose a dragon straight through everything on a 46 m line, at the enemy by your cursor. The draw climbs through five stages, one a second, and each stage multiplies the shot: 5 times a tap at the first, 10 at the second, up to 25 times at the fifth. A tap is light; from the first stage on it always crits, and let go in the bright moment just after a stage (a quarter second) for a Perfect shot: ten times a tap a stage instead of five (50 times at the fifth). Twice, a Wyrmshot that strikes as Dragonsight wanes renews it in full. Held on past its last stage (0.6 s more) it is the finale: it ends Dragonsight. If your dragon is already biting what this hits, it roars: everything within 6 m takes 70% of the hit, and up to 6 of them catch dragonfire, which burns them twice a second for 4 seconds.' },
    },
  },
  windrunner: {
    name: 'Stormborne', look: 'form_windrunner', dur: 12, ms: 0.25,
    // (1.16) she becomes the wind: untouchable, no skills, and arrows fall on everything near (wind below)
    wind: { every: 0.1, range: 38, targets: 6, dmg: ad(0.95, 11, 3.6) }, // (1.16.3) well above what she does on foot
    blurb: 'Every arrow that lands fills the Gale. Full, R and she becomes the wind for 12 seconds: nothing can touch her, arrows rain on every enemy within 38 m, ten volleys a second (harder the faster she shoots). As the wind she passes over trees, rocks and houses. R again steps out of the wind, but not in its first 3 seconds. Her Q, W and E change with her: Downburst brings the wind down on a spot, Eye of the Storm draws foes in and calls the rain there, and Gale Rush carries her through them as a gust.',
    kit: {
      // (1.30) the wind's own Q, W and E: as the wind she still has hands (they were three silent slots)
      q: { key: 'Q', name: 'Downburst', type: 'meteor', icon: 'downburst', unlock: 1, cd: 4, range: 24, radius: 5.5, delay: 0.3, stun: 0.5, windy: true,
        dmg: (s, l) => (0.5 * s.ad + 5.5 + 1.8 * l) * Math.max(0.5, (s.as || 1) / 2),
        desc: 'Bring the wind down on a spot near your cursor (24 m): a column of air slams 5.5 m round it a moment later and knocks down what it hits (0.5 s; bosses stagger). Harder the faster you shoot, like the rain.' },
      w: { key: 'W', name: 'Eye of the Storm', type: 'cyclone', icon: 'storm_eye', unlock: 1, cd: 10, range: 24, radius: 6, duration: 4, tick: 0.25, pull: 2.5, eye: 0.2,
        dmg: (s, l) => (0.07 * s.ad + 0.8 + 0.25 * l) * Math.max(0.5, (s.as || 1) / 2),
        desc: 'Open the eye of the storm near your cursor (24 m) for 4 seconds: it draws in everything within 6 m, cuts it four times a second, and the rain falls there first, 20% harder. Harder the faster you shoot.' },
      e: { key: 'E', name: 'Gale Rush', type: 'dash', icon: 'gale_rush', unlock: 1, cd: 3, range: 10, minRange: 10, duration: 0.22, width: 2.5,
        dmg: (s, l) => (0.16 * s.ad + 1.8 + 0.6 * l) * Math.max(0.5, (s.as || 1) / 2),
        desc: 'Rush 10 m toward your cursor as a gust, over anything in the way, cutting everything you pass through. Harder the faster you shoot.' },
      r: { key: 'R', name: 'Stormborne', type: 'calm', icon: 'stormborne', unlock: 1, cd: 0, dmg: () => 0, desc: 'Nothing can touch you, and arrows fall on every enemy within 38 m, ten volleys a second (six enemies a volley, nearest first), harder the faster you shoot. Press R to step out of the wind early and take back your bow (not in its first 3 seconds, so a double press cannot end it): stepping out is the finale, a last downpour on every enemy within 38 m.' },
    },
  },
  // -------------------------------------------------------------------- Rogue
  assassin: {
    name: 'Reaper', look: 'form_assassin', dur: 12, weapon: 'scythe', basic: { range: 7.5, mult: 1.35, sweep: 2.2 }, // (1.16.23) the scythe reaches as far as Reaping Arc
    blurb: 'After Requiem he comes out of the shadow with a scythe: every blow reaches as far as Reaping Arc (7.5 m) and cuts wide, and half of all he deals is stored on each enemy, to be reaped at once by Final Harvest when the Reaper ends (or sooner, with R).',
    kit: {
      q: { key: 'Q', name: 'Reaping Arc', type: 'arc', icon: 'reaping_arc', fx: 'reap', unlock: 1, cd: 3, range: 7.5, angle: 3.7, twice: 0.2, dmg: ad(3.6, 40, 13),
        desc: 'Sweep the scythe round in a great arc, 7.5 m, then back the other way: two cuts. A kill brings it back at once (Clean Kill).' },
      w: { key: 'W', name: 'Scythe Throw', type: 'boomerang', icon: 'scythe_throw', fx: 'scythe', unlock: 2, cd: 6, range: 20, speed: 34, radius: 2.2, seek: 7, dmg: ad(2.4, 28, 9),
        desc: 'Throw the scythe spinning 20 m at the enemy nearest your cursor (or toward your cursor); it cuts everything on the way out and again on the way back.' },
      e: { key: 'E', name: "Death's Stride", type: 'dash', icon: 'death_stride', fx2: 'deathstride', unlock: 3, cd: 5, range: 8, minRange: 2, duration: 0.18, width: 2.2, hide: 0.7, dmg: ad(1.6, 20, 6),
        desc: 'Stride 8 m through the shadow, cutting what you pass; you stay in it a moment longer, untouchable (0.7 s).' },
      r: { key: 'R', name: 'Final Harvest', type: 'harvest', icon: 'final_harvest', fx: 'harvest', unlock: 6, cd: 1, radius: 20, finale: true, finaleMult: 1.6, dmg: () => 0,
        desc: 'As the Reaper, half of all the damage you deal is stored, enemy by enemy. Final Harvest reaps it: every enemy within 20 m takes all that was stored on it at once. It comes by itself when the Reaper ends; press R to reap it now (and end the Reaper).' },
    },
  },
  shadowdancer: {
    name: 'Umbral', look: 'form_shadowdancer', dur: 10, weapon: 'katana',
    // (1.23) out of the Verdict he lands with a katana, not a handful of kunai: one straight cut that every shadow makes
    // with him, shadows called behind the enemies nearest him, and a blink that sharpens the next cut
    blurb: 'Out of the Verdict he lands with a katana drawn: Shadow Cut is one straight blow worth five kunai, and every shadow cuts with him; Gathering Dark calls a shadow behind each of the three enemies nearest you; Umbral Blink takes you there in an instant, and your next skill strikes twice as hard.',
    kit: {
      q: { key: 'Q', name: 'Shadow Cut', type: 'umbralcut', icon: 'shadow_cut', fx: 'umbralcut', unlock: 1, cd: 1.6, range: 13, width: 4.2, seek: 10, shadows: true, dmg: ad(3.0, 35, 12.5), // five of the Kunai Storm's kunai, in two blows; (1.24) longer and wider
        desc: 'Two quick, wide cuts 13 m ahead toward the enemy nearest your cursor, one each way, together worth five kunai; every shadow of yours makes the same cuts at the same enemy (60%).' },
      w: { key: 'W', name: 'Gathering Dark', type: 'umbralshadows', icon: 'gathering_dark', fx: 'umbralshadows', unlock: 2, cd: 7, range: 18, seek: 8, count: 3, behind: 1.3, dmg: () => 0,
        desc: 'Call three shadows out of the dark round the enemy nearest your cursor (18 m): one behind it and one on each side, facing it. They stay as your shadows do and copy your cuts; they cannot be traded places with.' },
      e: { key: 'E', name: 'Umbral Blink', type: 'blinkTo', icon: 'nightstep', fx: 'umbralblink', unlock: 3, cd: 4, range: 9, minRange: 1.5, empower: 1, dmg: () => 0,
        desc: 'Blink to your cursor in an instant (up to 9 m), and your next skill deals 100% more.' },
      r: { key: 'R', name: 'Eclipse', type: 'nova2', icon: 'eclipse', fx: 'eclipse', unlock: 6, cd: 1, radius: 5.5, finale: true, finaleMult: 1.25, fromShadows: true, dmg: ad(4.2, 60, 15),
        desc: 'You and every shadow burst at once, hitting everything within 5.5 m of each. Ends the Umbral.' },
    },
  },
  // --------------------------------------------------------------------- Mage
  pyromancer: {
    name: 'Phoenix', look: 'form_pyromancer', dur: 12, ms: 0.3,
    // (1.16.5) as she flies, burning feathers leave her wings for the enemies near, two every half second
    feathers: { every: 0.5, n: 2, range: 18, dmg: ad(0.55, 7, 2.2), fires: 5, lit: 2 }, // (2.44.0) fires: how many of her fires on the ground send up a feather of their own each second, twice as hot
    blurb: 'Reborn as the Phoenix: you fly (over trees, rocks and houses), 30% faster, burning feathers seek out the enemies near you on their own, every fire you have on the ground sends up more, and four skills set the world alight.',
    kit: {
      q: { key: 'Q', name: 'Sunwave', type: 'waves', icon: 'sunfeathers', fx: 'sunwave', unlock: 1, cd: 2.5, range: 22, count: 3, gap: 0.2, speed: 24, radius: 3, burn: 2, dmg: ad(1.6, 20, 6), // each wave
        desc: 'Three great waves of fire roll out toward your cursor one after another, 22 m, each 6 m wide: everything they pass through is hit and gets 2 burns, by every wave.' },
      w: { key: 'W', name: 'Skyfall Dive', type: 'leap', icon: 'phoenix_dive', fx2: 'phoenixdive', unlock: 2, cd: 5, range: 22, radius: 6, duration: 0.5 /* 1.16.8: was 0.95 */, burnLand: 4, dmg: ad(3.2, 40, 12),
        desc: 'Beat your wings and climb, then dive up to 22 m onto your cursor and explode on landing: everything within 6 m is hit and gets 4 burns.' },
      e: { key: 'E', name: 'Wingbeat', type: 'blinkTo', icon: 'wingbeat', fx: 'wingbeat2', unlock: 3, cd: 3, range: 8, minRange: 4, wingBurst: { radius: 6, knock: 8, burn: 3 }, trailFire: { life: 3, width: 1.8, burn: 2 }, dmg: ad(2.0, 24, 7.5),
        desc: 'One great beat of your wings carries you 8 m toward your cursor in a sheet of flame, leaving fire where you flew (3 s). Where you land, the wind of your wings blasts everything within 6 m away and sets 3 burns.' },
      r: { key: 'R', name: 'Rebirth Nova', type: 'nova2', icon: 'rebirth_nova', fx: 'rebirth', unlock: 6, cd: 1, radius: 9.5, finale: true, finaleMult: 1.25, detonate: 1.5, dmg: ad(5, 70, 18),
        desc: 'Burst into a nova 9.5 m round you, and every burn on everything it hits goes off at once, for 150% of what it had left to burn. Ends the Phoenix.' },
    },
  },
  frostbinder: {
    name: 'Frostblade', look: 'form_frostbinder', dur: 15, weapon: 'icesword', basic: { range: 3.2, mult: 1.7, deflect: 3.4 },
    // (1.16.13) her guard is on Space (in place of the parry), and every blow she lands fills Whiteout (R)
    guard: { stance: 1.5, cd: 4, radius: 5, frost: 3, gap: 0.25, dmg: ad(4.2, 50, 15), name: 'Moonlit Riposte',
      desc: 'On Space, in place of the parry: take a guard for 1.5 seconds. Every blow that meets it, red ones that cannot be parried too, does you no harm and is answered by a freezing counter-slash round you (5 m, 3 Hoarfrost), and starts the guard over; shots that meet it fly back. 4 second cooldown.' },
    whiteout: { max: 100, basic: 5, skill: 10, rate: 25, slashes: 16, gap: 0.28, reach: 16, len: 18, width: 3, lead: 0.35 }, // (1.16.17) quicker, more, longer: Iai cuts through; (1.23) reach: from where she began, not from each cut's end
    blurb: 'Winter in the hand: a sword of ice, a dance of slashes that reach far, ice doubles that dance with you, a guard on Space that answers every blow (red ones too), and when Whiteout is full, sixteen drawing cuts through everything in their way to end it.',
    kit: {
      q: { key: 'Q', name: 'Rime Slash', type: 'combo', icon: 'rime_slash', unlock: 1, cd: 3, step: 0.3, reset: 2, frost: 1, deflect: true,
        steps: [{ range: 9, angle: 2.6, fx: 'rime1' }, { range: 10, angle: 2.2, fx: 'rime2', mult: 1.2 }, { range: 15, angle: 0.9, fx: 'rime3', mult: 1.8 }], // (1.16.6) far longer and wider, each its own
        autoAim: true, dmg: ad(1.0, 12, 4),
        desc: 'A string of three, Q after Q, each aimed for you at the enemy by your cursor (or the nearest in reach): a wide crescent (9 m), a rising cross-cut (10 m, 20% more), then a lunge that drives a road of ice spikes 15 m ahead (80% more). Every slash gives 1 Hoarfrost and turns back the shots it touches.' },
      // (1.16.13) Absolute Zero moved down from R: quicker (0.2 s) and closer (12 m), and the form goes on after it
      w: { key: 'W', name: 'Absolute Zero', type: 'zero', icon: 'absolute_zero', fx: 'zero2', unlock: 2, cd: 8, radius: 12, delay: 0.2, shatter: true, frost: 3, dmg: ad(3.4, 40, 12),
        desc: 'Raise the sword and call winter down: a breath (0.2 s), then everything within 12 m is struck by ice from the sky, gets 3 Hoarfrost and Shatters at once.' },
      e: { key: 'E', name: 'Snowfall Waltz', type: 'dash', icon: 'snow_waltz', fx2: 'waltz', unlock: 3, cd: 5, range: 14, minRange: 3, duration: 0.26, width: 3.4, frost: 2, deflect: true, doubles: { n: 2, spread: 0.45 }, dmg: ad(2.3, 26, 8),
        desc: 'A spinning dash 14 m through your enemies, cutting all you pass (2 Hoarfrost) and turning back every shot on the way; two ice doubles of you dance out beside you and do the same.' },
      r: { key: 'R', name: 'Whiteout', type: 'whiteout', icon: 'whiteout', fx: 'whiteout', unlock: 6, cd: 1, finale: true, finaleMult: 1.25, dmg: ad(11, 130, 36),
        desc: 'Every blow you land as the Frostblade fills Whiteout. Full, R: you vanish into the snow and cut sixteen times in under 5 seconds, each a drawing cut 18 m long that you pass right through, laid where it runs through the most enemies (bosses first; round to a new side when it is the same one). Each hits very hard. Nothing touches you meanwhile. Ends the Frostblade.' },
    },
  },
  ...on(M_FORMS), // (the Mender: menderpaths.js, only while it is open)
};

Object.assign(FORMS, NEW_FORMS); // (1.31) the Sword Saint, the Elder Treant, the Ley Ascendant, the Ghost Captain

/** The form a hero is in now (null if none). */
export const formOf = (p) => (p && p.form && FORMS[p.form.id] ? FORMS[p.form.id] : null);

export const formMethods = {
  /** Enter the subclass's form (keep the base cooldowns aside, the form's skills ready). */
  enterForm(spec, { rCd = 0 } = {}) {
    const p = this.player;
    const F = FORMS[spec];
    if (!F || p.dead || this.trial === 'locked') return false;
    if (p.form) return false;
    if (p.formRestT > 0 && F.dur !== Infinity) return false; // (resting after the last one)
    const dur = F.dur + (F.dur === Infinity ? 0 : this.mods.formTime || 0); // (Chain Kill, Second Sun, Heart of Frostfall)
    p.form = { id: spec, t: dur, dur, saved: { ...p.cd }, at: this.time, rCd };
    // the form's skills come back where they were left (less the time since), so going in and out gains nothing
    const kept = (p.formCd && p.formCd[spec]) || null;
    const since = kept ? this.time - kept.at : 0;
    for (const k of ['q', 'w', 'e', 'r']) if (F.kit[k]) p.cd[k] = Math.max(k === 'r' && !F.rReady ? FORM.rWait : 0, kept ? (kept[k] || 0) - since : 0);
    if (F.rReady) p.cd.r = 0; // (1.16.16) Dragonsight: Dragonfire is ready the moment the dragon wakes
    this.recalcMods();
    this.recalcStats();
    this.emit('formOn', { spec, x: p.x, z: p.z, name: F.name, dur: dur === Infinity ? 0 : dur });
    if (this.awakenForm) this.awakenForm(spec); // (1.76) its Awakening, as the form begins
    return true;
  },
  /** (1.74.36) The form's time is up: its finale goes off by itself at the nearest enemy (if it has not yet), else it ends. */
  formRunsOut() {
    const p = this.player, F = p.form && FORMS[p.form.id];
    if (!F) return;
    if (p.form.finaleFired || p.form.ending) return; // the finale is landing: it ends the form itself
    const def = F.kit && F.kit.r;
    if (def && (def.finale || p.form.id === 'windrunner') && def.type !== 'wyrmshot' && !p.dead) {
      let best = null, bd = FINALE.reach;
      for (const e of this.enemies) { if (e.dead || e.state === 'spawn') continue; const d = dist(e.x, e.z, p.x, p.z); if (d < bd) { bd = d; best = e; } }
      if (best) {
        p.form.ending = true;
        p.cd.r = 0; p.castLock = 0; p.hold = null;
        const seq = this.castSeq || 0;
        if (p.form.id === 'windrunner') this.stormFinale(); else this.castAbility('r', best.x, best.z);
        if ((this.castSeq || 0) > seq || !p.form || p.casting) { if (p.form) this.delayed.push({ t: 6, kind: 'formEnd', pid: this.cur.pid }); return; } // (a cast time: it lands, then the form ends; a safety: it always ends)
      }
    }
    this.leaveForm('time');
  },
  /**
   * (2.85.0) Ko Ko: "if he dies in bossing form, they should at least get the damage from the t2 finisher". Falling in a Limit Break lets its finisher go, there and then, and a 5th Job skill
   * that was being called is called. (Before `dead` is set: a fallen hero casts nothing.)
   */
  fallFinale(p) {
    if (p.falling || this.mode !== 'explore' || this.trial) return;
    p.falling = true;
    const now = () => { if (p.casting) { p.casting.t = 0; this.castTick(p, 0); } };
    try {
      if (p.casting && p.casting.slot === 'fifth') now(); else p.casting = null;
      if (p.form && !p.form.finaleFired && !p.form.ending) {
        p.castLock = 0; p.dash = null; p.leap = null; p.heldT = 0;
        if (p.frenzyOn) this.oathEnd(); else this.formRunsOut();
        now(); p.fellAt = this.time;
        for (let i = 0; i < 60 && p.whiteout; i++) { p.whiteout.next = 0; this.stepWhiteout(0); } // (the Whiteout's cuts, all at once)
      }
    } finally { p.falling = false; }
  },
  /** (1.74.36) Stormborne's finale: stepping out of the wind, one last downpour on every enemy within its reach. */
  stormFinale() {
    const p = this.player, F = FORMS.windrunner, q = F.kit.q;
    if (!p.form || p.form.id !== 'windrunner') return;
    const R = 38;
    let base = 0;
    try { base = this.abilityDamage('q'); } catch { base = typeof q.dmg === 'function' ? q.dmg(p.stats, p.level) : 0; } // Downburst's blow, as it is now
    this.finaleStart(F.kit.r, 1.5); // half as much again (more the longer the storm blew), on every enemy in reach
    const pts = [];
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn' || dist(e.x, e.z, p.x, p.z) > R + e.radius) continue;
      this.hitEnemy(e, base, { source: 'r' });
      if (pts.length < 40) pts.push([Math.round(e.x * 10) / 10, Math.round(e.z * 10) / 10]);
    }
    this.emit('cast', { slot: 'r', fx: 'stormFinale', x: p.x, z: p.z, radius: R, pts, noMove: true });
    this.leaveForm('finale');
  },
  /** (1.74.36) From now until FINALE.win seconds pass, the hero's R blows are the finale's (hitEnemy reads p.finaleHit). */
  finaleStart(def, mult) {
    const p = this.player;
    const inForm = p.form ? Math.min(1, (this.time - p.form.at) / Math.max(1, p.form.dur === Infinity ? 1 : p.form.dur)) : 1;
    p.finaleHit = { until: this.time + FINALE.win, ids: new Set(), mult: (mult || def.finaleMult || 1) * (1 + FINALE.grow * inForm) };
    if (p.form) p.form.finaleFired = true;
  },
  /** Leave the form: the base cooldowns come back, less the time that passed (the R that opened it starts now). */
  /** (1.16.10) Final Harvest: every enemy within reach takes all that was stored on it while you were the Reaper. */
  reapHarvest() {
    const p = this.player, pid = this.cur.pid;
    if (p.harvested) return;
    p.harvested = true;
    const R = FORMS.assassin.kit.r.radius * (this.mods.rRadius || 1);
    const pts = [];
    for (const e of this.enemies) {
      const st = e.harvest && e.harvest[pid];
      if (!(st > 0)) continue;
      delete e.harvest[pid];
      if (e.dead || dist(e.x, e.z, p.x, p.z) > R + e.radius) continue;
      this.hitEnemy(e, st, { raw: true, canCrit: false, source: 'r', harvest: true });
      pts.push([Math.round(e.x * 10) / 10, Math.round(e.z * 10) / 10]);
    }
    this.emit('cast', { slot: 'r', fx: 'harvest', x: p.x, z: p.z, radius: R, pts: pts.slice(0, 40) });
  },
  leaveForm(why = 'time') {
    const p = this.player;
    if (!p.form) return;
    if (p.finaleHit && !(why === 'fell' && this.time - (p.fellAt ?? -99) < 1)) p.finaleHit.until = Math.min(p.finaleHit.until, this.time + 0.05); // (1.74.36) the finale's blows end with the form
    p.empowerNext = 0; // (1.23) an Umbral Blink's edge goes with the form
    if (p.form.id === 'assassin' && !p.harvested && why !== 'respec') this.reapHarvest(); // (1.16.10) it comes by itself as the Reaper ends
    if (p.form.id === 'grovekeeper' && why !== 'respec' && this.mechBoom) this.mechBoom(); // (1.31) the Elder Treant bursts into thorns
    p.harvested = false;
    const F = FORMS[p.form.id];
    const gone = this.time - p.form.at;
    const sv = p.form.saved || {};
    const spec = p.form.id;
    // the form's own cooldowns are kept for next time (see enterForm)
    (p.formCd || (p.formCd = {}))[spec] = { at: this.time, q: 0, w: 0, e: 0, r: 0 };
    for (const k of ['q', 'w', 'e', 'r']) if (F && F.kit[k]) p.formCd[spec][k] = p.cd[k] || 0;
    for (const k of ['q', 'w', 'e', 'r']) {
      if (!F || !F.kit[k]) continue; // a skill the form left alone kept its own cooldown
      p.cd[k] = Math.max(0, (sv[k] || 0) - gone);
    }
    if (p.form.rCd > 0) p.cd.r = Math.max(p.cd.r || 0, p.form.rCd);
    if (F && F.dur !== Infinity) {
      // the rest: R (what opens most forms) waits, and nothing else can open it meanwhile
      // (1.14.2) and ability haste shortens it too (it ignored haste, so R sat at 22 s on a 1 s cooldown), never below 8 s
      const hf = 100 / (100 + Math.max(0, p.stats.haste || 0));
      const rest = Math.max(Math.min(FORM.restMin, F.rest ?? FORM.rest), ((F.rest ?? FORM.rest) - (this.mods.formRest || 0)) * hf);
      p.formRestT = rest;
      if (F.viaR !== false) p.cd.r = Math.max(p.cd.r || 0, rest);
    }
    p.form = null;
    p.combo = null;
    p.hold = null;
    p.whiteout = null; // (1.16.13)
    if (p.guard && p.guard.renew) { p.guard = null; p.guardT = 0; } // (the Space guard is the Frostblade's alone)
    if (spec === 'frostbinder') p.parryCd = Math.min(p.parryCd || 0, this.parry.cooldown); // (and the parry is back at once)
    this.recalcMods();
    this.recalcStats();
    this.emit('formOff', { spec, x: p.x, z: p.z, why });
  },
  /** Every step: the form's clock, held skills, the Assassin's and Shadowdancer's shadow sequences. */
  stepForm(dt) {
    const p = this.player;
    if (p.hideT > 0) p.hideT = Math.max(0, p.hideT - dt);
    if (p.primeT > 0) p.primeT = Math.max(0, p.primeT - dt);
    if (p.formRestT > 0) p.formRestT = Math.max(0, p.formRestT - dt);
    if (p.spec === 'shadowdancer') p.veilT = Math.max(p.veilT || 0, 0.1); // (1.14) the shadows always copy you (Veilstep is gone)
    if (p.spec === 'berserker') {
      // the Crimson Fiend is Crimson Oath: on with it, off with it
      if (p.frenzyOn && !p.form) this.enterForm('berserker');
      else if (p.frenzyOn && p.form && p.form.id === 'berserker' && p.form.t <= dt * 1.5) { this.oathEnd(); this.leaveForm('oath'); } // (2.81.0) its time is up: out it goes, in the wave (sim/redwork.js)
      else if (!p.frenzyOn && p.form && p.form.id === 'berserker') this.leaveForm('oath');
    } else if (p.form && p.form.id !== p.spec) this.leaveForm('respec');
    if (p.guardT > 0) {
      p.guardT = Math.max(0, p.guardT - dt);
      if (p.guardT > 0) { p.frostSpinT = Math.max(p.frostSpinT || 0, 0.05); p.frostSpinR = Math.max(p.frostSpinR || 0, 2.4); }
    }
    if (p.combo && this.time > p.combo.until) {
      // a combo let lapse: (1.16.2) Dawnbreaker's whole cooldown still counts from its first blow
      const c = p.combo;
      p.combo = null;
      if (c.full > 0) p.cd[c.slot] = Math.max(p.cd[c.slot] || 0, c.full - (this.time - c.start));
    }
    if (p.form) {
      if (p.dead) this.leaveForm('fell');
      else if (p.form.t !== Infinity) {
        p.form.t -= dt;
        // (1.21.3) Dragonsight with a Wyrmshot still drawn: kept until the shot is loosed
        if (p.form.t <= 0 && !p.whiteout && !(FORMS[p.form.id] && FORMS[p.form.id].refreshOnHit && p.hold && p.hold.slot === 'r')) this.formRunsOut();
      }
    }
    if (this.stepKits3) this.stepKits3(dt); // (1.31) spirits, ley circle, dice, the Treant, the ghost ship
    if (p.form && p.form.id === 'windrunner') this.stepWind(dt);
    if (p.form && p.form.id === 'pyromancer') this.stepFeathers(dt);
    if (p.form && p.form.id === 'frostbinder') p.form.wBudget = Math.min(FORMS.frostbinder.whiteout.rate, (p.form.wBudget ?? FORMS.frostbinder.whiteout.rate) + FORMS.frostbinder.whiteout.rate * dt); // (1.16.13) Whiteout fills no faster than this
    if (p.whiteout) this.stepWhiteout(dt);
    if (p.hold) this.stepHold(dt);
    if (p.requiem) this.stepRequiem(dt);
    if (p.verdict) this.stepVerdict(dt);
  },

  /** (1.16.5) The Phoenix: burning feathers leave the wings for the enemies near, on their own. */
  stepFeathers(dt) {
    const p = this.player;
    const Fd = FORMS.pyromancer.feathers;
    p.featherT = (p.featherT || 0) + dt;
    if (p.featherT < Fd.every) return;
    p.featherT -= Fd.every;
    p.featherN = ((p.featherN || 0) + 1) % 2;
    if (p.featherN) this.fireFeathers(Fd);
    const near = this.enemies.filter((e) => !e.dead && e.state !== 'spawn' && !e.def.dummy && dist(e.x, e.z, p.x, p.z) <= Fd.range + e.radius).sort((a, b) => dist(a.x, a.z, p.x, p.z) - dist(b.x, b.z, p.x, p.z));
    if (!near.length) return;
    const rank = p.ranks.r || 1;
    const d = Fd.dmg(p.stats, p.level) * rankDmg(rank) * (this.mods.rDmg ?? 1);
    for (let i = 0; i < Fd.n; i++) {
      const t = near[i % near.length];
      const side = i % 2 ? 1 : -1;
      this.shot2(p, (p.facing || 0) + side * 1.6, { speed: 26, range: Fd.range, radius: 0.6, fx: 'feathers', burn: 1 }, d, 'r', { targetId: t.id, curve: 0.12, life: 1.6 });
    }
  },

  /** (2.44.0) Each of her fires on the ground gives the Phoenix a feather a second: what she lit before she rose, and lights as she flies, is worth keeping lit. */
  fireFeathers(Fd) {
    const p = this.player, d = Fd.dmg(p.stats, p.level) * Fd.lit * rankDmg(p.ranks.r || 1) * (this.mods.rDmg ?? 1);
    const pid = this.cur.pid, at = [];
    for (const z of this.zones) if (z.pid === pid && (z.fire || z.burn) && z.left > 0.05 && Number.isFinite(z.x)) at.push(z.segs && z.segs.length ? { x: (z.segs[0][0] + z.segs[0][2]) / 2, z: (z.segs[0][1] + z.segs[0][3]) / 2 } : z);
    for (const pr of this.projectiles) if (!pr.dead && pr.kind === 'sig' && pr.pid === pid && (pr.sig === 'mine' || (pr.sig === 'fan' && pr.el === 'fire'))) at.push(pr);
    let n = 0;
    for (const z of at) {
      if (n >= Fd.fires) break;
      const t = this.enemyNear(z.x, z.z, Fd.range, 999);
      if (!t) continue;
      n++;
      this.shot2(z, dAtan2(t.z - z.z, t.x - z.x) + (n % 2 ? 0.9 : -0.9), { speed: 26, range: Fd.range, radius: 0.6, fx: 'feathers', burn: 1 }, d, 'r', { targetId: t.id, curve: 0.12, life: 1.6 });
    }
  },

  /** (1.16) The Stormborne: she is the wind (untouchable, no attacks of her own), and arrows fall on all near. */
  stepWind(dt) {
    const p = this.player;
    const W = FORMS.windrunner.wind;
    p.hideT = Math.max(p.hideT || 0, 0.15);
    p.attackCd = Math.max(p.attackCd, 0.2);
    p.windT = (p.windT || 0) + dt;
    if (p.windT < W.every) return;
    p.windT -= W.every;
    // (1.30) with the Eye of the Storm open, what's in it first (and harder)
    const eye = p.form.eye && this.time < p.form.eye.until ? p.form.eye : null;
    const inEye = (e) => !!eye && dist(e.x, e.z, eye.x, eye.z) <= eye.r + e.radius;
    const near = this.enemies.filter((e) => !e.dead && e.state !== 'spawn' && dist(e.x, e.z, p.x, p.z) <= W.range + e.radius)
      .sort((a, b) => (inEye(b) - inEye(a)) || dist(a.x, a.z, p.x, p.z) - dist(b.x, b.z, p.x, p.z)).slice(0, W.targets);
    if (!near.length) return;
    const m = this.mods;
    // an arrow's weight: the wind's own, with the R's ranks, as fast as she shoots (two attacks a second is the measure)
    const rank = p.ranks.r || 1;
    const d = W.dmg(p.stats, p.level) * rankDmg(rank) * Math.max(0.5, p.stats.as / 2) * (m.rDmg ?? 1);
    for (const e of near) this.hitEnemy(e, d * (inEye(e) ? eye.mult : 1), { source: 'r' });
    this.emit('galeRain', { pts: near.map((e) => [Math.round(e.x * 10) / 10, Math.round(e.z * 10) / 10, 1]), wind: true });
  },

  /** The hits of a sweep in front of a point: everything within range and angle. */
  sweepHit(x, z, a, range, angle, dmg, slot, def, opts = {}) {
    const hit = [];
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn') continue;
      const d = dist(e.x, e.z, x, z);
      if (d > range + e.radius) continue;
      if (angle < TAU - 0.01 && d > e.radius + 0.6 && angGap(dAtan2(e.z - z, e.x - x), a) > angle / 2) continue;
      hit.push(e);
    }
    for (const e of hit) {
      // (1.16) a sweet spot: the outer part of the swing hits harder. (1.74.21) Ko Ko: "register as hitting sweet spot as
      // long as the enemy sits in that range for even a little bit": any part of its body in the outer band counts
      // (it was its middle, less half its width)
      const sweet = def.sweet && dist(e.x, e.z, x, z) + e.radius >= range * def.sweet.from;
      if (sweet) this.emit('sweetSpot', { id: e.id, x: e.x, z: e.z });
      // (1.16.13) a skill with a sweet spot stuns (bosses stagger) only with it
      const hd = def.sweet && def.stun > 0 && !sweet ? Object.assign({}, def, { stun: 0 }) : def;
      this.applyHit2(e, dmg * (opts.mult || 1) * (sweet ? 1 + def.sweet.mult : 1), slot, hd, x, z);
    }
    return hit;
  },
  /** One of the 1.14 skills lands on an enemy: damage, then what the skill adds (burns, frost, stun, push). */
  applyHit2(e, dmg, slot, def, fx, fz) {
    const p = this.player;
    let d = dmg;
    if (def.missing > 0) d *= 1 + def.missing * clamp(1 - e.hp / Math.max(1, e.maxHp), 0, 1);
    if (def.shatter && e.frostStacks > 0 && e.frostT > 0 && this.mods.frostMax > 0) {
      this.hitEnemy(e, d, { source: slot });
      if (!e.dead) this.shatterFrost(e);
      return;
    }
    if (def.detonate > 0 && e.burnT > 0 && e.burnStacks > 0) {
      const left = e.burnDps * Math.min(e.burnStacks, 400) * e.burnT * 0.25 * def.detonate; // what it had left to burn (roughly)
      this.hitEnemy(e, d + left, { source: slot });
      e.burnT = 0;
      e.burnStacks = 0;
    } else this.hitEnemy(e, d, { source: slot, forceCrit: !!def.sureCrit });
    if (e.dead) return;
    if (def.mark > 0 && !e.dead) {
      // (1.14.2) a Long Kunai's Mark, in a form too
      e.vulnT = Math.max(e.vulnT || 0, 5);
      e.vuln = Math.max(e.vuln || 0, def.mark);
      this.emit('mark', { id: e.id, x: e.x, z: e.z });
    }
    if (def.burn > 0) this.addBurn(e, def.burn, true); // (burn: exact stacks)
    if (def.frost > 0) this.addFrost(e, def.frost);
    if (def.stun > 0) {
      if (e.def.boss || e.def.heavy) this.addPosture(e, e.def.boss ? 2 : 1, false);
      else this.stun(e, def.stun);
    }
    if (def.knock > 0 && !e.def.boss && !e.def.heavy) {
      const de = Math.max(0.4, dist(e.x, e.z, fx, fz));
      e.kx = ((e.x - fx) / de) * def.knock;
      e.kz = ((e.z - fz) / de) * def.knock;
    }
  },
  /** Enemy shots near a point turn back as the hero's (Frostblade slashes, a Riposte). */
  deflectAround(x, z, r, a = null, angle = TAU) {
    const p = this.player;
    let n = 0;
    for (const pr of this.projectiles) {
      if (pr.dead || pr.owner !== 'enemy' || pr.reflected) continue;
      const d = dist(pr.x, pr.z, x, z);
      if (d > r + (pr.radius || 0.3)) continue;
      if (a != null && angle < TAU - 0.01 && d > 1 && angGap(dAtan2(pr.z - z, pr.x - x), a) > angle / 2) continue;
      const oa = dAtan2(pr.z - z, pr.x - x);
      const sp = Math.max(pr.speed || 12, dHypot(pr.vx, pr.vz)) * 1.6;
      pr.vx = dCos(oa) * sp;
      pr.vz = dSin(oa) * sp;
      pr.owner = 'player';
      pr.reflected = true;
      pr.pid = this.cur.pid;
      pr.life = 3;
      pr.seek = 0;
      pr.dmg = pr.dmg * 2.5 + p.stats.ad;
      this.emit('reflect', { x: pr.x, z: pr.z });
      n++;
    }
    return n;
  },
  /** A homing or straight shot of the 1.14 kits (kind 'shot2', see stepShot2). */
  shot2(from, a, def, dmg, slot, extra = {}) {
    const sp = def.speed || 40;
    const c = dCos(a), s = dSin(a);
    this.projectiles.push(Object.assign({
      id: this.nextId++, owner: 'player', kind: 'shot2', slot, pid: this.cur.pid, fx: def.fx || 'shot',
      x: from.x + c * 0.6, z: from.z + s * 0.6, px: from.x, pz: from.z, vx: c * sp, vz: s * sp, speed: sp,
      radius: def.radius || 0.6, dmg, def, pierce: def.pierce || 1, struck: new Set(), life: ((def.range || 14) / sp) * 1.4, parryable: false, reflected: false, dead: false,
    }, extra));
  },
  stepShot2(pr, dt) {
    pr.px = pr.x;
    pr.pz = pr.z;
    if (pr.back) {
      // a scythe on its way home
      const h = this.heroByPid(pr.pid);
      const hp = h ? h.player : this.player;
      const d = dist(hp.x, hp.z, pr.x, pr.z);
      if (d < 1) { pr.dead = true; return; }
      pr.vx = ((hp.x - pr.x) / d) * pr.speed;
      pr.vz = ((hp.z - pr.z) / d) * pr.speed;
    } else if (pr.targetId != null) {
      const t = this.enemyById(pr.targetId);
      if (t && !t.dead) {
        const d = dist(t.x, t.z, pr.x, pr.z);
        if (pr.curve > 0) {
          // (1.16) it flies out on its own line first, then turns onto its enemy (a feather's curve)
          pr.curveT = (pr.curveT || 0) + dt;
          if (pr.curveT > pr.curve && d > 0.05) {
            const want = dAtan2(t.z - pr.z, t.x - pr.x), cur = dAtan2(pr.vz, pr.vx);
            let df = want - cur;
            df = dAtan2(dSin(df), dCos(df));
            const step = Math.sign(df) * Math.min(Math.abs(df), 11 * dt + (pr.curveT > pr.curve + 0.5 ? 1 : 0));
            pr.vx = dCos(cur + step) * pr.speed;
            pr.vz = dSin(cur + step) * pr.speed;
          }
        } else if (d > 0.05) {
          pr.vx = ((t.x - pr.x) / d) * pr.speed;
          pr.vz = ((t.z - pr.z) / d) * pr.speed;
        }
      } else pr.targetId = null;
    }
    pr.x += pr.vx * dt;
    pr.z += pr.vz * dt;
    pr.life -= dt;
    if (pr.trailZone) {
      // (1.16.5) a Flamestep trail: the ground burns behind it
      pr.trailAcc += dt;
      if (pr.trailAcc >= 0.12) {
        pr.trailAcc = 0;
        pr.trailZone.segs.push([pr.lastX, pr.lastZ, pr.x, pr.z]);
        this.emit('fireLine', { pts: [{ x: pr.lastX, z: pr.lastZ }, { x: pr.x, z: pr.z }], life: Math.max(1, pr.trailZone.left), width: pr.trailZone.width });
        pr.lastX = pr.x;
        pr.lastZ = pr.z;
      }
    }
    if (pr.boomerang && !pr.back && (pr.life <= pr.turnAt || dHypot(pr.x, pr.z) > this.radius + 2)) {
      pr.back = true;
      pr.struck = new Set();
      pr.life = 3;
      this.emit('shotTurn', { id: pr.id, x: pr.x, z: pr.z });
    }
    if (pr.life <= 0 || (!pr.boomerang && dHypot(pr.x, pr.z) > this.radius + 4)) {
      pr.dead = true;
      return;
    }
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn' || pr.struck.has(e.id)) continue;
      if (dist(pr.x, pr.z, e.x, e.z) > pr.radius + e.radius) continue;
      pr.struck.add(e.id);
      let hd = pr.dmg;
      if (pr.def.type === 'stream' && e.gazeT > 0) {
        // (1.16.4) Dragon's Gaze: every dragon that strikes it, it takes more from the next
        hd *= 1 + (e.gazeN || 0) * (e.gazePer || 0.06);
        e.gazeN = Math.min(e.gazeMax || 10, (e.gazeN || 0) + 1);
      }
      this.applyHit2(e, hd, pr.slot, pr.def, pr.x - pr.vx * 0.05, pr.z - pr.vz * 0.05);
      if (pr.kindled > 0) {
        for (const o of this.enemies) if (o !== e && !o.dead && o.state !== 'spawn' && dist(o.x, o.z, e.x, e.z) <= pr.kindled + o.radius) this.applyHit2(o, hd * 0.6, pr.slot, pr.def, e.x, e.z);
        this.emit('kindleBurst', { x: e.x, z: e.z, radius: pr.kindled });
      }
      if (pr.def.splash > 0) {
        // (1.16) Sunfeathers: each bursts on what it hits
        const sd = Object.assign({}, pr.def, { splash: 0 });
        for (const o of this.enemies) if (o !== e && !o.dead && o.state !== 'spawn' && dist(o.x, o.z, e.x, e.z) <= pr.def.splash + o.radius) this.applyHit2(o, pr.dmg * (pr.def.splashMult || 0.5), pr.slot, sd, e.x, e.z);
        this.emit('featherBurst', { x: e.x, z: e.z, radius: pr.def.splash });
      }
      if (pr.onHit) this.shotHit(pr, e);
      if (!pr.boomerang && pr.struck.size >= pr.pierce) {
        pr.dead = true;
        this.emit('shotHit', { fx: pr.fx, x: pr.x, z: pr.z });
        return;
      }
    }
  },
  shotHit(pr, e) {
    if (pr.onHit === 'wyrm' && !e.dead) this.addWyrmmark(e, 1);
    if (pr.onHit === 'dragon' && !pr.renewed) {
      // (1.16.16) Dragonsight: every 3 dragons that strike renew it in full (once a dragon, however many it burns)
      pr.renewed = true;
      const p = this.player, F = p.form, D = F && FORMS[F.id];
      if (D && D.renew > 0) {
        F.dragons = (F.dragons || 0) + 1;
        if (F.dragons >= D.renew) {
          F.dragons = 0;
          F.t = F.dur;
          this.emit('formRenew', { spec: F.id, x: p.x, z: p.z });
        }
      }
    }
  },
  /** (1.16.16) What Dragonfire pours at with nothing by the cursor: anything in its reach, a boss first, then the nearest. */
  streamPick(range) {
    const p = this.player;
    let best = null, bs = Infinity;
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn') continue;
      const d = dist(e.x, e.z, p.x, p.z) - e.radius;
      if (d > range) continue;
      const score = d - (e.def.boss ? 1000 : 0);
      if (score < bs) { bs = score; best = e; }
    }
    return best;
  },

  /** (Sharpshooter) a Wyrmmark on an enemy, three at the most: her dragon bites the marked harder, and her great shots spend them. (28 Dec) Three on one enemy woke Dragonsight; its Hunger does now (dragonkit.js). */
  addWyrmmark(e, n) {
    const p = this.player;
    if (p.spec !== 'sharpshooter' || e.dead) return;
    const pid = this.cur.pid;
    const w = e.wyrm && e.wyrm.pid === pid && e.wyrm.t > this.time ? e.wyrm : { pid, n: 0, t: 0 };
    w.n = Math.min(FORM.wyrmMarks, w.n + n);
    w.t = this.time + FORM.wyrmTime;
    e.wyrm = w;
    this.emit('wyrmmark', { id: e.id, x: e.x, z: e.z, n: w.n });
  },

  /** Held skills: Dragonfire pours, Line of Fire is drawn. */
  stepHold(dt) {
    const p = this.player;
    const h = p.hold;
    const def = this.kit[h.slot];
    if (!def || (h.type === 'charge' ? !def.charge : def.type !== h.type) || p.dead) { this.endHold(false); return; }
    h.t += dt;
    p.attackCd = Math.max(p.attackCd, 0.15);
    if (h.t - (h.lastAim || 0) > 0.6) { this.endHold(true); return; } // nobody holding the key any more (a tap, a bot, a dropped connection): it lets go
    if (h.type === 'charge') {
      // (1.16) winding up: full at maxT; held well past it, it goes by itself
      const C = def.charge || { maxT: 1 };
      if (h.t >= C.maxT + 1.2) this.endHold(true);
      return;
    }
    if (h.type === 'stream') {
      h.next -= dt;
      const aim = h.aim;
      // (1.16.16) the one by the cursor; else anything in its whole reach, a boss first
      const t = this.enemyNear(aim.x, aim.z, 4, def.range) || this.streamPick(def.range);
      const a = t ? dAtan2(t.z - p.z, t.x - p.x) : dAtan2(aim.z - p.z, aim.x - p.x);
      if (Number.isFinite(a)) p.facing = a;
      while (h.next <= 0) {
        h.next += def.every;
        // (1.16.4) Kindle: a great dragon; Dragon's Gaze: it goes for the gazed enemy first
        const k = p.kindle && p.kindle.n > 0 ? p.kindle : null;
        if (k) k.n--;
        const gz = p.gazeId != null ? this.enemyById(p.gazeId) : null;
        const tt = gz && !gz.dead && gz.gazeT > 0 && dist(gz.x, gz.z, p.x, p.z) <= def.range + 4 ? gz : t;
        if (tt) p.facing = dAtan2(tt.z - p.z, tt.x - p.x);
        this.shot2(p, p.facing, def, h.dmg * (k ? k.mult : 1), h.slot, { targetId: tt ? tt.id : null, fx: k ? 'wyrmburst2' : 'wyrmburst', kindled: k ? k.splash : 0, radius: k ? 1.1 : 0.8, onHit: 'dragon' });
        this.emit('dragonRoar', { x: p.x, z: p.z, big: !!k });
        h.target = tt ? tt.id : null;
      }
      if (h.t >= def.maxT) this.endHold(true);
    } else if (h.type === 'draw') {
      const last = h.pts[h.pts.length - 1];
      const aim = this.clampToArena(h.aim.x, h.aim.z, 0.5);
      if (dist(aim.x, aim.z, p.x, p.z) <= def.range) {
        const d = dist(aim.x, aim.z, last.x, last.z);
        if (d >= 0.7 && h.len < def.maxLen) {
          const take = Math.min(d, def.maxLen - h.len);
          const nx = last.x + ((aim.x - last.x) / d) * take, nz = last.z + ((aim.z - last.z) / d) * take;
          h.pts.push({ x: nx, z: nz });
          h.len += take;
          this.emit('drawLine', { pts: h.pts.slice(-2), live: true });
        }
      }
      if (h.len >= def.maxLen - 0.01 || h.t >= def.maxT) this.endHold(true);
    }
  },
  endHold(fire = true) {
    const p = this.player;
    const h = p.hold;
    if (!h) return;
    p.hold = null;
    const def = this.kit[h.slot];
    if (h.type === 'stream') this.emit('streamEnd', { x: p.x, z: p.z });
    if (h.type === 'charge' && def && def.charge && fire) {
      // (1.16) let go: the wound-up Whirlwind, as big and as hard as the wind-up
      const k = clamp(h.t / def.charge.maxT, 0, 1);
      this.charging = { mult: 1 + def.charge.mult * k, scale: 1 + (def.charge.r1 - 1) * k, k, t: h.t };
      try { this.castAbility(h.slot, h.aim.x, h.aim.z); } finally { this.charging = null; }
      return;
    }
    if (h.type === 'draw' && def && h.pts.length < 2) {
      // a quick tap draws a straight line from you toward the cursor
      const a = dAtan2(h.aim.z - p.z, h.aim.x - p.x);
      const len = Math.min(def.maxLen, Math.max(4, dist(h.aim.x, h.aim.z, p.x, p.z)));
      if (Number.isFinite(a)) h.pts = [{ x: p.x + dCos(a) * 1.2, z: p.z + dSin(a) * 1.2 }, this.clampToArena(p.x + dCos(a) * len, p.z + dSin(a) * len, 0.5)];
    }
    if (h.type === 'draw' && def && h.pts.length > 1) {
      // the line burns: a row of small fire zones along it, each adding burns
      const segs = [];
      for (let i = 1; i < h.pts.length; i++) segs.push([h.pts[i - 1].x, h.pts[i - 1].z, h.pts[i].x, h.pts[i].z]);
      this.zones = this.zones.filter((z) => !(z.line && z.slot === h.slot && (z.pid ?? this.cur.pid) === this.cur.pid)); // one line of yours burns at a time
      this.zones.push({ x: h.pts[0].x, z: h.pts[0].z, radius: 0, segs, width: h.width || def.width, left: def.life, dur: def.life, next: 0, tick: def.tick, dmg: h.dmg, burn: def.burn, exact: true, slow: 0.25, slowDur: 1, slot: h.slot, fire: true, line: true });
      this.emit('fireLine', { pts: h.pts, life: def.life, width: h.width || def.width });
      if (this.troveOn) this.troveFire(h.pts); // (1.74) does it ring the cold brazier?
    }
  },

  /** (Assassin) Requiem: vanish and strike the marked enemy until it falls or has been struck 5 times. */
  stepRequiem(dt) {
    const p = this.player;
    const r = p.requiem;
    r.next -= dt;
    p.hideT = Math.max(p.hideT || 0, 0.3);
    p.attackCd = Math.max(p.attackCd, 0.2);
    // (1.16.13) no longer held still: she can move and reposition in the shadow
    const t = this.enemyById(r.id);
    if ((!t || t.dead) && r.n < r.max && this.mods.requiemChain) {
      // (1.74.38) Chain Kill: on to the nearest enemy, with the strikes left
      const at = t || { x: r.lx ?? p.x, z: r.lz ?? p.z };
      const nx = this.enemies.filter((o) => !o.dead && o.state !== 'spawn' && dHypot(o.x - at.x, o.z - at.z) <= 8 + o.radius).sort((u, v) => dHypot(u.x - at.x, u.z - at.z) - dHypot(v.x - at.x, v.z - at.z) || u.id - v.id)[0];
      if (nx) {
        r.id = nx.id; r.a0 = dAtan2(p.z - nx.z, p.x - nx.x); r.next = Math.min(r.next, 0.12);
        this.emit('chain', { spec: 'assassin', slot: 'tal', name: 'Chain Kill', x: nx.x, z: nx.z, n: 1 });
        return;
      }
    }
    if (!t || t.dead || r.n >= r.max) {
      if (r.next > 0 && r.n < r.max && t && !t.dead) return;
      return this.endRequiem();
    }
    if (r.next > 0) return;
    r.next = r.gap;
    // from a new side each time, round the target
    const a = r.a0 + r.n * 2.4;
    const stand = t.radius + p.radius + 0.5;
    const to = this.clampToArena(t.x + dCos(a) * stand, t.z + dSin(a) * stand, p.radius);
    const fx = p.x, fz = p.z;
    p.x = p.px = to.x;
    p.z = p.pz = to.z;
    p.facing = dAtan2(t.z - p.z, t.x - p.x);
    r.n++;
    r.lx = t.x; r.lz = t.z; // (where it was last struck: Chain Kill goes on from there)
    this.emit('requiemCut', { id: t.id, x: t.x, z: t.z, fx, fz, tx: to.x, tz: to.z, n: r.n, last: r.n >= r.max });
    this.hitEnemy(t, r.dmg, { source: 'r', forceCrit: r.n === r.max });
    if (t.dead) r.next = Math.min(r.next, 0.12);
  },
  endRequiem() {
    const p = this.player;
    const rq = p.requiem;
    if (rq && rq.dealt > 0 && this.mods.job === 'assassin') {
      // (1.24) Nightreaper: Last Verse, a Death Mark left by the last strike, bursting for 40% of what Requiem dealt
      this.delayed.push({ t: 0.9, kind: 'jobVerse', pid: this.cur.pid, id: rq.id, dmg: rq.dealt * 0.4 });
      const t = this.enemyById(rq.id);
      if (t) this.emit('jobFx', { kind: 'deathMark', x: t.x, z: t.z, id: t.id, hero: this.cur.pid });
      // (1.74.38) Swift Requiem: the Death Mark on every enemy within 6 m of it too, each for 25% of what Requiem dealt
      if (t) for (const o of this.job3Near(t.x, t.z, 6, t)) {
        this.delayed.push({ t: 0.9, kind: 'jobVerse', pid: this.cur.pid, id: o.id, dmg: rq.dealt * 0.25 });
        this.emit('jobFx', { kind: 'deathMark', x: o.x, z: o.z, id: o.id, hero: this.cur.pid });
      }
    }
    p.requiem = null;
    p.hideT = 0.35;
    this.emit('shadowRise', { x: p.x, z: p.z, kind: 'assassin' });
    this.enterForm('assassin');
  },
  /** (Shadowdancer) Night's Verdict: hidden, kunai pour at the marked enemy from you and every shadow. */
  stepVerdict(dt) {
    const p = this.player;
    const v = p.verdict;
    v.t -= dt;
    v.next -= dt;
    p.hideT = Math.max(p.hideT || 0, 0.3);
    p.attackCd = Math.max(p.attackCd, 0.2);
    // (1.16.13) no longer held still: she can move and reposition in the shadow
    const t = this.enemyById(v.id);
    if (!t || t.dead || v.t <= 0) return this.endVerdict(t);
    if (v.next > 0) return;
    v.next = v.qEvery || 0.3;
    // (1.16.8) from the shadow she throws her own Q at it, again and again (Starglass Kunai, or the Long Kunai if she
    // has it; her shadows throw with her as always), its cooldown set aside while the Verdict lasts
    const saveCd = p.cd.q, lock = p.castLock;
    p.cd.q = 0;
    p.castLock = 0;
    this.verdictCast = v.qMult || 1;
    try { this.castAbility('q', t.x, t.z); } finally { this.verdictCast = false; }
    p.cd.q = saveCd;
    p.castLock = lock;
  },
  endVerdict(t) {
    const p = this.player;
    const v = p.verdict;
    p.verdict = null;
    p.hideT = 0.35;
    if (this.mods.verdictCrowd && t && !t.dead) {
      // (1.74.38) Crowd of One: as it ends, every shadow of yours throws at its target
      const d = this.abilityDamage('q') * 0.6;
      for (const sh of this.shadows) {
        if (sh.pid !== this.cur.pid || t.dead) continue;
        this.hitEnemy(t, d, { source: 'q' });
        this.emit('jobFx', { kind: 'kunaiThrow', x: sh.x, z: sh.z, ex: t.x, ez: t.z, hero: this.cur.pid });
      }
    }
    if (t && !t.dead && t.markPid === this.cur.pid && t.markT > 0) this.popMark(t);
    this.emit('shadowRise', { x: p.x, z: p.z, kind: 'shadowdancer' });
    this.enterForm('shadowdancer');
  },
  /** (1.16.19) What the subclass's own skill in `slot` would deal now (Deadeye, under the form), if it is of `type`. */
  baseSkillDamage(slot, type) {
    const base = this.spine || this.kit;
    if (!base[slot] || (type && base[slot].type !== type)) return 0;
    const keep = this.kit, ch = this.charging;
    this.kit = base;
    this.charging = null;
    try { return this.abilityDamage(slot); } finally { this.kit = keep; this.charging = ch; }
  },
  rawCooldownOf(slot) {
    // the base kit's cooldown for this slot (the form's is not what comes after it)
    const keep = this.kit;
    if (this.spine) this.kit = this.spine;
    try { return this.abilityCooldown(slot); } finally { this.kit = keep; }
  },

  /**
   * The 1.14 skill types. Returns true if it handled the cast. `c` carries what castAbility worked out:
   * a (angle), d (distance), range, radius, dmg, aimPoint().
   */
  /** (1.24) One stroke of Shadow Cut (n: 1 clockwise, 2 back the other way), from you and from each of your shadows. */
  umbralCut(def, slot, dmg, ta, seekId, n) {
    const p = this.player;
    const seek = seekId != null ? this.enemyById(seekId) : null;
    const range = def.range;
    const from = [{ x: p.x, z: p.z, self: true }];
    if (def.shadows) for (const sh of this.shadows) if (sh.pid === this.cur.pid) { from.push(sh); sh.throwT = 0.16; sh.cut = n; } // (over before the second stroke, so it plays its own)
    for (const f of from) {
      const fa = f.self ? ta : seek && !seek.dead ? dAtan2(seek.z - f.z, seek.x - f.x) : ta;
      if (!f.self) f.facing = fa;
      const cs = dCos(fa), sn = dSin(fa);
      for (const e of this.enemies) {
        if (e.dead || e.state === 'spawn') continue;
        const rx = e.x - f.x, rz = e.z - f.z;
        const along = rx * cs + rz * sn;
        if (along < -e.radius || along > range + e.radius) continue;
        if (Math.abs(rz * cs - rx * sn) > def.width / 2 + e.radius) continue;
        this.applyHit2(e, f.self ? dmg : dmg * 0.6, slot, def, e.x, e.z);
      }
      this.emit('cast', { slot, fx: n === 2 ? 'umbralcut2' : def.fx, x: f.x, z: f.z, dir: fa, range, width: def.width, echo: !f.self || undefined, shade: !f.self ? f.id : undefined });
    }
  },

  castKit2(def, slot, x, z, c) {
    const p = this.player;
    const m = this.mods;
    const { a, range } = c;
    let dmg = c.dmg;
    if (p.empowerNext > 0 && !def.empower && !this.recasting) {
      // (1.23) Umbral Blink: the next skill strikes harder (and only the next)
      if (typeof dmg === 'number') dmg *= 1 + p.empowerNext;
      p.empowerNext = 0;
      this.emit('empowerSpent', { x: p.x, z: p.z });
    }
    switch (def.type) {
      case 'umbralcut': {
        // (1.23) cuts toward the enemy nearest the cursor, and every shadow of yours cuts at it too; (1.24) two of them,
        // a clockwise stroke and an anticlockwise one back, each half the blow
        const seek = def.seek ? this.enemyNear(x, z, def.seek, range + 2) : null;
        const ta = seek ? dAtan2(seek.z - p.z, seek.x - p.x) : a;
        p.facing = ta;
        p.castLock = 0.3;
        this.umbralCut(def, slot, dmg * 0.5, ta, seek ? seek.id : null, 1);
        this.delayed.push({ t: 0.2, kind: 'umbral2', pid: this.cur.pid, slot, dmg: dmg * 0.5, a: ta, seek: seek ? seek.id : null });
        return true;
      }
      case 'umbralshadows': {
        // (1.24) three shadows round the one enemy nearest the cursor: behind it (from you) and a third of a turn each
        // side, all facing it, so every cut comes at it from three sides
        const t = this.foeFor(x, z, def.seek || 8, range, range, range);
        p.castLock = 0.12;
        if (!t) { this.emit('noTarget', { slot, x: p.x, z: p.z }); p.cd[slot] = 0; return true; }
        const ea = dAtan2(t.z - p.z, t.x - p.x), r = t.radius + def.behind;
        const pts = [];
        for (let i = 0; i < def.count; i++) {
          const ga = ea + (i === 0 ? 0 : i === 1 ? 2.1 : -2.1);
          const at = this.clampToArena(t.x + dCos(ga) * r, t.z + dSin(ga) * r, 0.5);
          this.addShadow(`umbral${i}`, at.x, at.z, dAtan2(t.z - at.z, t.x - at.x));
          const sh = this.shadows[this.shadows.length - 1];
          sh.umbral = true;
          pts.push([Math.round(at.x * 10) / 10, Math.round(at.z * 10) / 10]);
        }
        this.emit('cast', { slot, fx: def.fx, x: p.x, z: p.z, pts, noMove: true });
        return true;
      }
      case 'arc': {
        p.facing = a;
        p.castLock = 0.18;
        const angle = def.angle * (m[slot + 'Angle'] || 1);
        const hit = this.sweepHit(p.x, p.z, a, range, angle, dmg, slot, def);
        if (def.twice > 0) this.delayed.push({ t: def.twice, kind: 'arc2', pid: this.cur.pid, a, range, angle, dmg, slot }); // (1.16.10) and back the other way
        if (def.deflect) this.deflectAround(p.x, p.z, range, a, angle + 0.4);
        if (def.crescent > 0) this.shot2(p, a, { speed: 34, radius: 1.6, range: def.crescent, fx: 'crescent', pierce: 99 }, dmg * 0.6, slot);
        if (def.feeds && !this.recasting) this.feedSpin(def);
        this.emit('cast', { slot, fx: def.fx || 'arc', x: p.x, z: p.z, dir: a, range, angle, hits: hit.length });
        if (def.finale && !this.recasting) this.delayed.push({ t: 0.35, kind: 'formEnd', pid: this.cur.pid });
        return true;
      }
      case 'shot': {
        if (this.player.coin && this.coinShot(slot, dmg)) return true; // (2.83.0) Coin Toss: this one is for the coin (sim/powderwork.js)
        const t = this.foeFor(x, z, 4, range, range + 2, range);
        if (!t) { this.emit('noTarget', { slot, x: p.x, z: p.z }); p.cd[slot] = 0; return true; }
        if (this.pistolStep(slot, def, dmg, x, z, t)) return true; // (2.83.0) From the Hip, Blunderbuss
        const ta = dAtan2(t.z - p.z, t.x - p.x);
        p.facing = ta;
        p.castLock = 0.16;
        this.shot2(p, ta, def, dmg, slot, { targetId: t.id });
        if (slot === 'q' && this.mods.qTwice && !this.recasting) this.shot2(p, ta + 0.06, def, dmg, slot, { targetId: t.id }); // (1.31) Dread Captain: Loaded Chamber
        this.emit('cast', { slot, fx: def.fx || 'shot', x: p.x, z: p.z, dir: ta, tx: t.x, tz: t.z, id: t.id });
        return true;
      }
      case 'fan': {
        if (this.player.coin && this.coinShot(slot, dmg)) return true; // (2.83.0)
        let ta = a;
        const seek = def.seek ? this.enemyNear(x, z, def.seek, range) : null;
        if (seek) ta = dAtan2(seek.z - p.z, seek.x - p.x);
        p.facing = ta;
        p.castLock = 0.14;
        const from = [{ x: p.x, z: p.z, self: true }];
        if (def.shadows) for (const s of this.shadows) if (s.pid === this.cur.pid) { from.push(s); s.throwT = 0.25; }
        for (const f of from) {
          const fa = f.self ? ta : seek ? dAtan2(seek.z - f.z, seek.x - f.x) : ta;
          if (!f.self) f.facing = fa;
          // (1.16) seekEach: the feathers fan out, then each turns onto a different enemy near the cursor
          const picks = def.seekEach ? this.enemies.filter((o) => !o.dead && o.state !== 'spawn' && dist(o.x, o.z, x, z) <= def.seekEach && dist(o.x, o.z, p.x, p.z) <= range + 2).sort((u, v) => dist(u.x, u.z, x, z) - dist(v.x, v.z, x, z)) : [];
          for (let i = 0; i < def.count; i++) {
            const k = def.count > 1 ? i / (def.count - 1) - 0.5 : 0;
            const tgt = picks.length ? picks[i % picks.length] : null;
            this.shot2(f, fa + k * def.spread, def, f.self ? dmg : dmg * 0.6, slot, { targetId: tgt ? tgt.id : seek && Math.abs(k) < 0.01 ? seek.id : null, curve: def.seekEach ? 0.16 : 0, ...(def.seekEach ? { life: (range / (def.speed || 40)) * 2.4 } : {}) });
          }
        }
        if (def.grove && this.turrets) { // (2.44.0) Thorn Volley: her spirits with her
          for (const t of this.turrets) {
            if (t.pid !== this.cur.pid || t.dead) continue;
            const o = this.enemyNear(t.x, t.z, range, range);
            if (!o) continue;
            t.facing = dAtan2(o.z - t.z, o.x - t.x); t.shotT = 0.2;
            for (let i = 0; i < def.grove.n; i++) this.shot2(t, t.facing + (i - (def.grove.n - 1) / 2) * 0.4, def, dmg * def.grove.share, slot, { targetId: o.id, curve: 0.16, life: 1.6 });
          }
        }
        if (def.strikes > 0) {
          // (1.16.11) the Umbral: a hand of kunai out of the dark into each of the nearest enemies in range, as if a
          // shadow had thrown them from beside it (the same kunai: a Long Kunai's Mark too)
          const near = this.enemies.filter((o) => !o.dead && o.state !== 'spawn' && dist(o.x, o.z, p.x, p.z) <= range + o.radius)
            .sort((u, v) => dist(u.x, u.z, p.x, p.z) - dist(v.x, v.z, p.x, p.z)).slice(0, def.strikes);
          for (const o of near) this.applyHit2(o, dmg * 0.6 * def.count, slot, def, o.x, o.z);
          if (near.length) this.emit('kunaiRain', { pts: near.map((o) => [Math.round(o.x * 10) / 10, Math.round(o.z * 10) / 10, def.count]), long: !!def.longKunai });
        }
        this.emit('cast', { slot, fx: def.fx || 'fan', x: p.x, z: p.z, dir: ta, count: def.count, spread: def.spread, range });
        return true;
      }
      case 'blinkTo': {
        const len = clamp(c.d, def.minRange || 0, range);
        const to = this.clampToArena(p.x + dCos(a) * len, p.z + dSin(a) * len, p.radius);
        const fx = p.x, fz = p.z;
        p.x = p.px = to.x;
        p.z = p.pz = to.z;
        p.facing = a;
        p.moveTarget = null;
        p.hideT = Math.max(p.hideT || 0, 0.15);
        if (def.trailFire) {
          this.zones = this.zones.filter((zz) => !(zz.line && zz.slot === slot && (zz.pid ?? this.cur.pid) === this.cur.pid)); // one trail at a time
          this.zones.push({ x: fx, z: fz, radius: 0, segs: [[fx, fz, to.x, to.z]], width: def.trailFire.width || 1.6, left: def.trailFire.life, dur: def.trailFire.life, next: 0, tick: 0.5, dmg: dmg, burn: def.trailFire.burn || 2, exact: true, slow: 0, slowDur: 0, slot, fire: true, line: true });
          this.emit('fireLine', { pts: [{ x: fx, z: fz }, { x: to.x, z: to.z }], life: def.trailFire.life, width: def.trailFire.width || 1.6 });
        }
        if (def.seekers) {
          // (1.16.5) Flamestep: two trails of fire run on, each after an enemy, burning the ground behind them
          const S = def.seekers;
          const near = this.enemies.filter((e) => !e.dead && e.state !== 'spawn' && dist(e.x, e.z, to.x, to.z) <= S.range).sort((u, v) => dist(u.x, u.z, to.x, to.z) - dist(v.x, v.z, to.x, to.z));
          for (let i = 0; i < Math.min(S.n, near.length); i++) { // (1.16.8) only when there is someone to chase
            const t = near[i];
            const ang = dAtan2(t.z - to.z, t.x - to.x);
            const zone = { x: to.x, z: to.z, radius: 0, segs: [], width: S.width, left: S.life + (def.trailFire ? def.trailFire.life : 3), dur: S.life + 3, next: 0, tick: 0.5, dmg, burn: 2, exact: true, slow: 0, slowDur: 0, slot, fire: true, line: true, seeker: true };
            this.zones.push(zone);
            this.shot2({ x: to.x, z: to.z }, ang + (i ? 0.35 : -0.35), { speed: S.speed, range: S.speed * S.life, radius: 0.8, pierce: 99, fx: 'firetrail', burn: 2 }, dmg, slot, { targetId: t.id, curve: 0.12, life: S.life, trailZone: zone, lastX: to.x, lastZ: to.z, trailAcc: 0 });
          }
        }
        if (def.wingBurst) {
          // (1.16) Wingbeat: where you land, the wind of your wings throws them back, burning
          const B = def.wingBurst;
          const hitDef = Object.assign({}, def, { knock: B.knock, burn: B.burn });
          for (const e of this.enemies) if (!e.dead && e.state !== 'spawn' && dist(e.x, e.z, to.x, to.z) <= B.radius + e.radius) this.applyHit2(e, dmg, slot, hitDef, to.x, to.z);
          this.emit('wingBurst', { x: to.x, z: to.z, radius: B.radius, dir: a });
        }
        if (def.decoy) {
          const fr = (def.decoy.frost || 0) + Math.max(0, (m.moteFrost || 1) - 1); // (Frostwalkers)
          this.delayed.push({ t: def.decoy.delay, kind: 'decoyBurst', pid: this.cur.pid, x: fx, z: fz, r: def.decoy.radius, dmg, slot, frost: fr });
          this.emit('fissure', { x: fx, z: fz, delay: def.decoy.delay, radius: def.decoy.radius });
          if (def.decoy.under > 0) {
            // (1.16.6) and a fissure under the enemies nearest where you land (1.16.7: the two nearest; every one was too
            // many effects at once in a crowd): they all burst together
            const near = this.enemies.filter((e) => !e.dead && e.state !== 'spawn' && dist(e.x, e.z, to.x, to.z) <= def.decoy.under + e.radius)
              .sort((u, v) => dist(u.x, u.z, to.x, to.z) - dist(v.x, v.z, to.x, to.z)).slice(0, def.decoy.n || 2);
            for (const e of near) {
              this.delayed.push({ t: def.decoy.delay, kind: 'decoyBurst', pid: this.cur.pid, x: e.x, z: e.z, r: def.decoy.radius * 0.8, dmg: dmg * 0.8, slot, frost: fr });
              this.emit('fissure', { x: e.x, z: e.z, delay: def.decoy.delay, radius: def.decoy.radius * 0.8 });
            }
          }
        }
        if (def.empower) p.empowerNext = def.empower; // (1.23) Umbral Blink: the next skill strikes harder
        this.emit('cast', { slot, fx: def.fx || 'blink', x: fx, z: fz, ex: to.x, ez: to.z, dir: a, noMove: true });
        return true;
      }
      case 'harvest': {
        // (1.16.10) Final Harvest: reap what was stored, then the Reaper ends
        this.reapHarvest();
        p.castLock = 0.3;
        if (!this.recasting) this.delayed.push({ t: 0.35, kind: 'formEnd', pid: this.cur.pid });
        return true;
      }
      case 'whiteout': {
        // (1.16.13) Whiteout: only when full; then ten cuts from enemy to enemy (stepWhiteout), and the form ends
        const F = p.form, W = FORMS.frostbinder.whiteout;
        // (1.74.36) the finale goes at any fill (nobody is held in the form waiting for it): a cut for each sixteenth filled,
        // never under four; full, all of them
        if (!F) { p.cd[slot] = 0; return true; }
        const fill = Math.min(1, (F.meter || 0) / W.max), cuts = Math.max(4, Math.round(W.slashes * fill));
        F.meter = 0;
        // (1.23) it stays where she began: every cut is at an enemy within reach of that spot (not of the last cut's end,
        // which walked her across the map while farming), the enemy she was fighting first, and she comes back to it
        const focus = this.foeFor(x, z, 6, W.reach, W.reach, W.reach);
        p.whiteout = { n: 0, max: cuts, next: 0.15, dmg, ox: p.x, oz: p.z, focus: focus ? focus.id : null };
        p.hideT = Math.max(p.hideT || 0, 0.4);
        p.guardT = 0;
        p.guard = null;
        this.emit('cast', { slot, fx: def.fx || 'whiteout', x: p.x, z: p.z, noMove: true });
        return true;
      }
      case 'zero': {
        // (1.16.6) Absolute Zero: a held breath, then ice from the sky on everything near
        p.castLock = def.delay + 0.2;
        p.hideT = Math.max(p.hideT || 0, def.delay + 0.2); // (nothing touches her while she calls it)
        this.delayed.push({ t: def.delay, kind: 'zeroFall', pid: this.cur.pid, x: p.x, z: p.z, r: def.radius, dmg, slot });
        this.emit('cast', { slot, fx: 'zero2', x: p.x, z: p.z, radius: def.radius, delay: def.delay, noMove: true });
        return true;
      }
      case 'waves': {
        // (1.16.5) Sunwave: great waves of fire, one after another
        p.facing = a;
        p.castLock = 0.12;
        for (let i = 0; i < def.count; i++) {
          if (i === 0) this.shot2(p, a, def, dmg, slot, { pierce: 999, fx: 'sunwave' });
          else this.delayed.push({ t: def.gap * i, kind: 'wave', pid: this.cur.pid, a, dmg, slot });
        }
        this.emit('cast', { slot, fx: 'sunwave', x: p.x, z: p.z, dir: a, range, count: def.count });
        return true;
      }
      case 'wyrmshot': {
        // (1.16.18) Wyrmshot: one dragon straight through everything on its line
        const C = def.charge;
        const k = this.charging ? this.charging.k : 0, held = this.charging ? this.charging.t : 0;
        // (1.16.19) five stages, one a second: a shot from the first stage on is drawn (it always crits), and let go in
        // the bright moment just after any stage it is Perfect
        const stage = Math.min(C.stages || 1, Math.floor(held / (C.step || C.maxT) + 1e-6));
        const full = stage >= 1;
        // (1.74.36) held on past its last stage (an overdraw, 0.6 s more: never by accident, since the last stage is let go
        // in its own bright moment), the Wyrmshot is Dragonsight's finale: the missing-health share, and the form ends
        const wFinale = !!(p.form && p.form.id === 'sharpshooter' && held >= C.maxT + 0.6 && !this.recasting);
        if (wFinale) { this.finaleStart(def, def.finaleMult || 1); this.delayed.push({ t: 0.3, kind: 'formEnd', pid: this.cur.pid }); }
        const gz0 = p.gazeId != null ? this.enemyById(p.gazeId) : null;
        const t = this.enemyNear(x, z, def.seek || 5, range + 2);
        let sa = t ? dAtan2(t.z - p.z, t.x - p.x) : a;
        if (!Number.isFinite(sa)) sa = p.facing;
        const window = C.perfect + (gz0 && gz0.gazeT > 0 && t === gz0 ? 0.15 : 0);
        const perfect = full && held - stage * (C.step || C.maxT) <= window;
        // (1.16.24) how the timing went, for the player to learn it: Perfect, or how early or late it was let go
        const stepT = C.step || C.maxT, since = held - stage * stepT, toNext = stage < (C.stages || 1) ? (stage + 1) * stepT - held : Infinity;
        const timing = !full ? 'tap' : perfect ? 'perfect' : toNext < since - window ? 'early' : 'late';
        const off = timing === 'early' ? toNext : timing === 'late' ? since - window : 0;
        const kin = p.kindle && p.kindle.n > 0 ? p.kindle : null;
        if (kin) { kin.n--; if (kin.n <= 0) p.kindle = null; }
        // (1.16.19) every second of draw adds perSecond of her Deadeyes (1.16.21: five), up to five seconds: one enormous shot
        const drawn = Math.min(held, C.maxT);
        // (1.16.24) a Deadeye's weight before her attack speed multiplies it (so the draw grows the same through the game)
        const more = drawn > 0 && C.perSecond > 0 ? (this.baseSkillDamage('r', 'deadeye') / Math.max(1, p.stats.as || 1)) * C.perSecond * drawn : 0;
        // (1.19.5) each stage reached multiplies the shot: five times a tap at the first stage, twenty-five at the fifth
        const staged = C.perStage && stage >= 1 ? (perfect && C.perfectPer ? C.perfectPer : C.perStage) * stage : 1; // (1.21.3) Perfect: ten times a stage
        let hd = (dmg * staged + more) * (perfect ? C.perfectMult : 1) * (kin ? kin.mult : 1);
        const width = def.width * (m[slot + 'Radius'] || 1) * (full ? 1.25 : 1);
        const cs = dCos(sa), sn = dSin(sa);
        p.facing = sa;
        p.castLock = 0.18;
        let struck = 0;
        const pts = [];
        for (const e of this.enemies) {
          if (e.dead || e.state === 'spawn') continue;
          const rx = e.x - p.x, rz = e.z - p.z;
          const along = rx * cs + rz * sn;
          if (along < -e.radius || along > range + e.radius) continue;
          if (Math.abs(rz * cs - rx * sn) > width / 2 + e.radius) continue;
          let d = hd;
          if (e.gazeT > 0 && e.id === p.gazeId) { d *= 1 + (e.gazeN || 0) * (e.gazePer || 0.12); e.gazeN = Math.min(e.gazeMax || 5, (e.gazeN || 0) + 1); }
          this.hitEnemy(e, d, { source: slot, forceCrit: full, heavy: true });
          struck++;
          pts.push([Math.round(e.x * 10) / 10, Math.round(e.z * 10) / 10]);
          if (kin && kin.splash > 0) {
            for (const o of this.enemies) if (o !== e && !o.dead && o.state !== 'spawn' && dist(o.x, o.z, e.x, e.z) <= kin.splash + o.radius) this.hitEnemy(o, d * 0.6, { source: slot });
          }
        }
        if (kin) for (const q of pts) this.emit('kindleBurst', { x: q[0], z: q[1], radius: kin.splash });
        let leaveAfter = false;
        {
          // (1.21.3) Dragonsight: every Wyrmshot that strikes renews it in full; a draw held past its end keeps it only
          // until the shot is loosed (a shot that strikes renews it, one that misses lets it go)
          const F = p.form, D = F && FORMS[F.id];
          if (D && D.refreshOnHit && struck > 0 && (F.renews || 0) < (D.renewMost ?? Infinity) && F.t < F.dur * 0.6) {
            const was = F.t;
            F.t = F.dur; F.renews = (F.renews || 0) + 1;
            if (was < F.dur - 1) this.emit('formRenew', { spec: F.id, x: p.x, z: p.z });
          } else if (D && D.refreshOnHit && F.t <= 0) leaveAfter = true;
        }
        const ex = p.x + cs * range, ez = p.z + sn * range;
        this.emit('cast', { slot, fx: 'wyrmshot', x: p.x, z: p.z, dir: sa, range, ex: Math.round(ex * 10) / 10, ez: Math.round(ez * 10) / 10, k: Math.round(k * 100) / 100, stage, perfect, full, timing, off: Math.round(off * 100) / 100, kindled: !!kin, width, hits: pts.slice(0, 20) });
        if (leaveAfter) this.leaveForm('time'); // (its time ran out while the shot was drawn, and it missed)
        return true;
      }
      case 'kindle': {
        // (1.16.4) Kindle: the next dragons are great ones
        p.kindle = { n: def.kindle.n, mult: def.kindle.mult, splash: def.kindle.splash };
        this.emit('cast', { slot, fx: 'kindle', x: p.x, z: p.z, noMove: true });
        return true;
      }
      case 'gaze': {
        // (1.16.4) Dragon's Gaze: the dragon's eye on one enemy
        const t = this.foeFor(x, z, 6, range, range, range);
        if (!t) { this.emit('noTarget', { slot, x: p.x, z: p.z }); p.cd[slot] = 0; return true; }
        t.gazeT = def.gaze.dur; t.gazeN = def.gaze.start || 0; t.gazePer = def.gaze.per; t.gazeMax = def.gaze.max;
        p.gazeId = t.id;
        this.emit('cast', { slot, fx: 'gaze', x: p.x, z: p.z, tx: t.x, tz: t.z, id: t.id, noMove: true });
        if (def.darts && dmg > 0) {
          // (1.30) three dragonlings at it as the eye lands
          const D = def.darts, fly = dist(p.x, p.z, t.x, t.z) / D.speed;
          for (let i = 0; i < D.n; i++) this.delayed.push({ t: fly + i * D.gap, kind: 'ricochet', id: t.id, dmg, crit: false, sunder: 0, slot });
          this.emit('cast', { slot, fx: 'ricochet', x: p.x, z: p.z, pts: [[p.x, p.z], [t.x, t.z]], speed: D.speed, n: D.n, gap: D.gap, big: true, noMove: true });
        }
        this.emit('mark', { id: t.id, x: t.x, z: t.z, kind: 'gaze', dur: def.gaze.dur });
        return true;
      }
      case 'stream':
      case 'draw': {
        p.hold = { slot, type: def.type, t: 0, lastAim: 0, next: 0, dmg, aim: { x, z }, pts: [{ x: p.x, z: p.z }], len: 0, width: (def.width || 1) * (m[slot + 'Radius'] || 1) };
        if (def.type === 'draw') {
          const s = this.clampToArena(clamp(x, -1e6, 1e6), z, 0.5);
          p.hold.pts = [dist(s.x, s.z, p.x, p.z) <= def.range ? s : { x: p.x, z: p.z }];
        }
        p.facing = a;
        this.emit('cast', { slot, fx: def.fx || def.type, x: p.x, z: p.z, dir: a, hold: true, noMove: def.type === 'draw' });
        return true;
      }
      case 'chain': {
        // burning enemies first, then the nearest; auto-aimed from you
        const pick = (fx, fz, reach, skip) => {
          let best = null, bs = 1e9;
          for (const e of this.enemies) {
            if (e.dead || e.state === 'spawn' || skip.has(e.id)) continue;
            const d = dist(e.x, e.z, fx, fz) - e.radius;
            if (d > reach) continue;
            const s = d - (e.burnT > 0 ? 100 : 0) - (e.def.boss ? 20 : 0);
            if (s < bs) { bs = s; best = e; }
          }
          return best;
        };
        const skip = new Set();
        const oath = this.perkOf && this.perkOf(); // (1.16.13: the Blood Pact's too)
        const bounces = def.bounces + (m.qBounces || 0) + (oath && oath.chain ? oath.chain : 0);
        const cdmg = dmg * (oath && oath.chain ? oath.mult : 1);
        const burn = Math.max(def.burn || 0, (m.chainBurn || 0) - 2); // (Everything Burns already sets 2; Second Sun and its kin set more)
        if (this.lashStep(slot, def, cdmg, burn)) return true; // (2.83.0) sim/emberwork.js
        if (def.all) {
          // (1.16.5) every enemy within reach, at once
          const all = this.enemies.filter((e) => !e.dead && e.state !== 'spawn' && dist(e.x, e.z, p.x, p.z) - e.radius <= range);
          if (!all.length) { this.emit('noTarget', { slot, x: p.x, z: p.z }); p.cd[slot] = 0; return true; }
          const pts = [];
          all.forEach((e, i) => {
            const hot = 1 + (def.perStack || 0) * Math.min(e.burnT > 0 ? e.burnStacks || 0 : 0, 60);
            this.delayed.push({ t: 0.04 + 0.01 * (i % 6), kind: 'chainHit', pid: this.cur.pid, id: e.id, dmg: cdmg * hot, slot, burn });
            pts.push([p.x, p.z], [e.x, e.z]);
          });
          p.castLock = 0.12;
          this.emit('cast', { slot, fx: def.fx || 'chain', x: p.x, z: p.z, pts, gap: 0, star: true, range });
          return true;
        }
        let t = this.enemyNear(x, z, 4, range) || (this.enemyNear(x, z, 4, Infinity) ? null : pick(p.x, p.z, range, skip)); // (1.74.15) the one you point at first
        if (!t) { this.emit('noTarget', { slot, x: p.x, z: p.z }); p.cd[slot] = 0; return true; }
        const pts = [[p.x, p.z]];
        p.facing = dAtan2(t.z - p.z, t.x - p.x);
        p.castLock = 0.14;
        for (let i = 0; i <= bounces && t; i++) {
          skip.add(t.id);
          pts.push([t.x, t.z]);
          const hot = 1 + (def.perStack || 0) * Math.min(t.burnT > 0 ? t.burnStacks || 0 : 0, 60);
          this.delayed.push({ t: 0.06 * (i + 1), kind: 'chainHit', pid: this.cur.pid, id: t.id, dmg: cdmg * hot, slot, burn });
          t = pick(t.x, t.z, def.bounceRange, skip);
        }
        this.emit('cast', { slot, fx: def.fx || 'chain', x: p.x, z: p.z, pts, gap: 0.06 });
        return true;
      }
      case 'feed': {
        // Bloodletter: a red cleave that feeds a spinning Whirlwind, or primes the next one
        p.facing = a;
        p.castLock = 0.16;
        const hit = this.sweepHit(p.x, p.z, a, range, def.angle * (m[slot + 'Angle'] || 1), dmg, slot, def);
        if (!this.recasting) this.feedSpin(def);
        this.emit('cast', { slot, fx: 'bloodletter', x: p.x, z: p.z, dir: a, range, angle: def.angle, spin: !!p.spin, hits: hit.length });
        return true;
      }
      case 'nova2': {
        const at = def.at ? c.aimPoint() : { x: p.x, z: p.z };
        const centres = [at];
        if (def.fromShadows) for (const s of this.shadows) if (s.pid === this.cur.pid) centres.push({ x: s.x, z: s.z });
        const struck = new Set();
        p.castLock = 0.3;
        for (const cc of centres) {
          for (const e of this.enemies) {
            if (e.dead || e.state === 'spawn' || struck.has(e.id) || dist(e.x, e.z, cc.x, cc.z) > c.radius + e.radius) continue;
            struck.add(e.id);
            this.applyHit2(e, dmg, slot, def, cc.x, cc.z);
          }
        }
        this.emit('cast', { slot, fx: def.fx || 'nova2', x: at.x, z: at.z, radius: c.radius, centres: centres.length > 1 ? centres : undefined, ...((def.whaleTo || def.fx === 'allcannons') && this.menderPts ? { pts: this.menderPts(this.enemies.filter((e) => struck.has(e.id))) } : {}) });
        if (def.finale && !this.recasting) this.delayed.push({ t: 0.4, kind: 'formEnd', pid: this.cur.pid });
        return true;
      }
      case 'boomerang': {
        let ba = a;
        if (def.seek) {
          // (1.16.10) it flies at the enemy nearest your cursor
          const t = this.enemyNear(x, z, def.seek, range + 2);
          if (t) ba = dAtan2(t.z - p.z, t.x - p.x);
        }
        p.facing = ba;
        p.castLock = 0.16;
        const life = (range / def.speed) * 2.2;
        this.shot2(p, ba, def, dmg, slot, { boomerang: true, turnAt: life - range / def.speed, life, pierce: 999 });
        this.emit('cast', { slot, fx: def.fx || 'boomerang', x: p.x, z: p.z, dir: ba, range });
        return true;
      }
      case 'lance': {
        p.facing = a;
        p.castLock = 0.12;
        const oath = this.perkOf && this.perkOf(); // (1.16.13: the Blood Pact's too)
        const lw = def.width * (m[slot + 'Radius'] || 1) * (oath && oath.lanceW ? oath.lanceW : 1);
        const ldmg = dmg * (oath && oath.lanceW ? oath.mult : 1);
        const ldef = (m.qFrost || 0) > (def.frost || 0) ? Object.assign({}, def, { frost: m.qFrost }) : def; // (Rimecaller)
        if (this.lanceStep(slot, def, a, range, lw, ldmg, ldef)) return true; // (2.83.0) sim/prismwork.js
        const cs = dCos(a), sn = dSin(a);
        for (const e of this.enemies) {
          if (e.dead || e.state === 'spawn') continue;
          const rx = e.x - p.x, rz = e.z - p.z;
          const along = rx * cs + rz * sn;
          if (along < -e.radius || along > range + e.radius) continue;
          if (Math.abs(rz * cs - rx * sn) > lw / 2 + e.radius) continue;
          this.applyHit2(e, ldmg, slot, ldef, p.x, p.z);
        }
        this.emit('cast', { slot, fx: def.fx || 'lance', x: p.x, z: p.z, dir: a, range, width: lw });
        return true;
      }
      case 'combo': {
        const n = p.combo && p.combo.slot === slot ? p.combo.n : 0;
        if (def.feeds && !this.recasting) this.feedSpin(def); // (2.15.4) Hellcleave, each blow
        const st = def.steps[n];
        let a = c.a;
        if (def.autoAim) {
          // (1.16.17) Rime Slash finds its own mark: the enemy by the cursor, else the nearest in reach
          const sr0 = st.range * (m[slot + 'Range'] || 1);
          const t = this.foeFor(x, z, 5, sr0 + 2, sr0 + 2, sr0 + 2);
          if (t) a = dAtan2(t.z - p.z, t.x - p.x);
        }
        p.facing = a;
        p.castLock = 0.16;
        const sr = st.range * (m[slot + 'Range'] || 1);
        this.sweepHit(p.x, p.z, a, sr, st.angle, dmg, slot, def, { mult: st.mult || 1 });
        if (def.deflect) this.deflectAround(p.x, p.z, sr, a, st.angle + 0.5);
        if (st.angle < 1) {
          // the thrust carries you a little way forward
          const to = this.clampToArena(p.x + dCos(a) * 1.6, p.z + dSin(a) * 1.6, p.radius);
          p.x = p.px = to.x;
          p.z = p.pz = to.z;
        }
        if (!this.recasting) {
          if (def.thirds) {
            // (1.16.2) Dawnbreaker: the whole cooldown runs from the first blow; each next blow comes a third of it later
            const full = this.abilityCooldown(slot);
            const start = n === 0 ? this.time : (p.combo && p.combo.start) || this.time;
            if (n + 1 < def.steps.length) {
              p.combo = { slot, n: n + 1, start, full, until: this.time + full / 3 + def.reset };
              p.cd[slot] = full / 3;
            } else {
              p.combo = null;
              p.cd[slot] = Math.max(0, full - (this.time - start));
            }
          } else if (n + 1 < def.steps.length) {
            p.combo = { slot, n: n + 1, until: this.time + def.reset };
            p.cd[slot] = def.step; // the next step comes quickly
          } else p.combo = null; // the full cooldown, set by castAbility, stands
        }
        this.emit('cast', { slot, fx: st.fx, x: p.x, z: p.z, dir: a, range: sr, angle: st.angle, step: n, sweet: def.sweet ? def.sweet.from : 0 }); // (1.74.21) where the sweet spot begins, to light it
        return true;
      }
      case 'riposte': {
        p.guardT = def.stance;
        p.guard = { slot, dmg, radius: def.radius, frost: def.frost || 0, def };
        p.castLock = 0.1;
        this.deflectAround(p.x, p.z, 3);
        this.emit('cast', { slot, fx: def.fx || 'riposte', x: p.x, z: p.z, dir: p.facing, dur: def.stance });
        return true;
      }
      case 'requiem': {
        const t = this.foeFor(x, z, 4, range, range + 2, range);
        if (!t) { this.emit('noTarget', { slot, x: p.x, z: p.z }); p.cd[slot] = 0; return true; }
        const strikes = def.strikes + (m.rStrikes || 0);
        p.requiem = { id: t.id, n: 0, max: strikes, gap: def.gap, next: def.sink, dmg, a0: dAtan2(p.z - t.z, p.x - t.x) };
        p.hideT = def.sink + def.gap * strikes + 0.5;
        p.moveTarget = null;
        this.emit('cast', { slot, fx: 'requiem', x: p.x, z: p.z, tx: t.x, tz: t.z, id: t.id, sink: def.sink, noMove: true });
        this.emit('shadowSink', { x: p.x, z: p.z, kind: 'assassin', dur: def.sink });
        return true;
      }
      case 'verdict': {
        const t = this.foeFor(x, z, 4, range, range + 2, range);
        if (!t) { this.emit('noTarget', { slot, x: p.x, z: p.z }); p.cd[slot] = 0; return true; }
        const back = dAtan2(p.z - t.z, p.x - t.x);
        const stand = t.radius + p.radius + 2.2;
        const to = this.clampToArena(t.x + dCos(back) * stand, t.z + dSin(back) * stand, p.radius);
        const fx = p.x, fz = p.z;
        p.x = p.px = to.x;
        p.z = p.pz = to.z;
        p.facing = dAtan2(t.z - p.z, t.x - p.x);
        p.moveTarget = null;
        const hide = def.hide + (m.verdictTime || 0);
        if (m.rShadow) this.addShadow('verdict', fx, fz, p.facing); // (Crowd of One)
        p.verdict = { id: t.id, t: hide, every: def.every, qEvery: def.qEvery || 0.3, qMult: def.qMult || 1, next: 0.25, dmg };
        p.hideT = hide + 0.4;
        // the Shadowmark: a share of everything it takes meanwhile bursts when the Verdict ends
        t.markT = hide + 0.5;
        t.markPid = this.cur.pid;
        t.markAcc = 0;
        t.markPct = def.pop + (m.verdictPop || 0);
        this.emit('mark', { id: t.id, x: t.x, z: t.z, kind: 'shadowmark' });
        this.emit('cast', { slot, fx: 'verdict', x: fx, z: fz, ex: to.x, ez: to.z, id: t.id, dur: hide, noMove: true });
        this.emit('shadowSink', { x: to.x, z: to.z, kind: 'shadowdancer', dur: 0.2 });
        return true;
      }
      case 'shadowcast': {
        // W again: trade places with it
        const mine = this.shadows.find((s) => s.pid === this.cur.pid && s.src === 'cast');
        const len = clamp(c.d, 2, range);
        const to = this.clampToArena(p.x + dCos(a) * len, p.z + dSin(a) * len, 0.5);
        this.addShadow('cast', to.x, to.z, a);
        const sh = this.shadows[this.shadows.length - 1];
        sh.t = sh.dur = this.player.spec === 'shadowdancer' ? DANCE.cast + Math.max(0, (m.shadowDur || 6) - 6) : def.dur;
        sh.swappable = true;
        if (this.player.spec === 'shadowdancer') this.trimShadows(); // (2.42.0) three at once
        p.facing = a;
        this.emit('cast', { slot, fx: 'castShadow', x: p.x, z: p.z, ex: to.x, ez: to.z, dir: a, noMove: true, again: !!mine });
        return true;
      }
      case 'transform': {
        if (this.recasting) return true;
        const spec = this.player.spec;
        p.castLock = 0.35;
        this.emit('cast', { slot, fx: 'transform', spec, x: p.x, z: p.z, noMove: true });
        if (def.stun > 0 || def.burst) {
          const R = def.burstR || 5;
          for (const e of this.enemies) if (!e.dead && e.state !== 'spawn' && dist(e.x, e.z, p.x, p.z) <= R + e.radius) this.applyHit2(e, dmg, slot, def, p.x, p.z);
        }
        this.enterForm(spec);
        return true;
      }
      case 'pact': {
        // (1.14) the Crimson Pact (borrowed from the Berserker): blood for your own form, now
        const floor = p.stats.maxHp * 0.5;
        if (p.hp > floor) {
          this.emit('bloodCost', { x: p.x, z: p.z, amount: Math.round(p.hp - floor) });
          p.hp = floor;
        }
        p.castLock = 0.2;
        const spec = p.spec && FORMS[p.spec] && FORMS[p.spec].dur !== Infinity ? p.spec : null;
        if (p.form && p.form.t !== Infinity) {
          p.form.t += 4;
          p.form.dur += 4;
        } else if (spec && !p.form) {
          p.formRestT = 0;
          if (this.enterForm(spec)) { p.form.t = Math.min(p.form.t, 9); p.form.dur = p.form.t; p.form.pact = true; }
        } else this.addSurge(0.25, 1, 9);
        this.emit('cast', { slot, fx: 'frenzy', x: p.x, z: p.z, radius: 3, noMove: true });
        this.emit('formOn', { spec: 'berserker', x: p.x, z: p.z, name: 'Crimson Pact', dur: 0, pact: true });
        return true;
      }
      case 'cyclone': {
        const at = c.aimPoint();
        const tele = { id: this.nextId++, kind: 'circle', friendly: true, x: at.x, z: at.z, dir: 0, radius: c.radius, t: 0, dur: def.duration, parryable: false };
        this.telegraphs.push(tele);
        this.zones.push({ x: at.x, z: at.z, radius: c.radius, left: def.duration, dur: def.duration, next: 0, tick: def.tick, dmg, slow: def.eye ? 0 : 0.4, slowDur: 0.5, slot, tele, pull: def.pull, storm: true });
        if (def.eye && p.form) p.form.eye = { x: at.x, z: at.z, r: c.radius + 2, until: this.time + def.duration, mult: 1 + def.eye }; // (1.30) the rain falls there first
        this.emit('cast', { slot, fx: 'cyclone', x: at.x, z: at.z, radius: c.radius, dur: def.duration });
        if (def.finale && !this.recasting) this.delayed.push({ t: 0.5, kind: 'formEnd', pid: this.cur.pid });
        return true;
      }
    }
    return this.castKit3 ? this.castKit3(def, slot, x, z, c) : false; // (1.31) newkits.js
  },
  /** Bloodletter and Hellcleave feed a spin under way, or prime the next. */
  feedSpin(def) {
    const p = this.player;
    const F = def.feed || { add: 1.5, max: 6, mult: 0.5 };
    if (p.spin) {
      const room = Math.max(0, F.max - (p.spin.fed || 0));
      const add = Math.min(F.add * (this.mods.feedMore || 1), room);
      p.spin.left += add;
      p.spin.fed = (p.spin.fed || 0) + add;
      p.spin.dmg *= p.spin.fedMult ? 1 : 1 + F.mult;
      p.spin.fedMult = true;
      p.spin.crescents = true;
      this.emit('spinFed', { x: p.x, z: p.z, add });
    } else {
      p.primeT = 4;
      p.prime = F;
      this.emit('spinPrimed', { x: p.x, z: p.z });
    }
  },
  /** (1.16.13) The Frostblade's guard, on Space in place of the parry: 1.5 s, answering every blow. */
  formGuard() {
    const p = this.player;
    const G = FORMS.frostbinder.guard;
    if (p.whiteout || p.castLock > 0.15) return;
    if (p.parryCd > 0) { this.emit('parryNotReady'); return; }
    const rank = p.ranks.e || 1;
    const dmg = G.dmg(p.stats, p.level) * (this.mods.eDmg ?? 1) * rankDmg(rank);
    p.guardT = G.stance;
    p.guard = { slot: 'e', dmg, radius: G.radius, frost: G.frost, renew: G.stance, gap: G.gap, def: { frost: G.frost } };
    p.parryCd = G.cd;
    p.castLock = 0.1;
    this.deflectAround(p.x, p.z, 3);
    this.emit('cast', { slot: 'e', fx: 'riposte', x: p.x, z: p.z, dir: p.facing, dur: G.stance, guard: true });
  },
  /** (1.16.13) A blow landed as the Frostblade: Whiteout fills (once a swing or a skill, however many it hits). */
  whiteoutGain(src) {
    const p = this.player;
    const F = p.form;
    if (!F || F.id !== 'frostbinder' || p.whiteout) return;
    const W = FORMS.frostbinder.whiteout;
    const key = this.ticks + ':' + src;
    if (F.wKey === key) return;
    F.wKey = key;
    const add = Math.min(src === 'basic' ? W.basic : W.skill, F.wBudget ?? W.rate);
    if (!(add > 0)) return;
    F.wBudget = (F.wBudget ?? W.rate) - add;
    const was = F.meter || 0;
    F.meter = Math.min(W.max, was + add);
    if (was < W.max && F.meter >= W.max) this.emit('whiteoutFull', { x: p.x, z: p.z });
  },
  /**
   * (1.16.17) A drawing cut's line through `t`: 18 m, `t` a third of the way along, laid the way that runs through the
   * most of them (a boss counts thrice), and round to a new side when it is `t` again. She stands at its start and
   * comes out at its end.
   */
  whiteoutLine(t, W, lastId, lastA) {
    // (1.24) any way through it at random, unless some ways cut more enemies (then one of those, at random): never the
    // same two angles taking turns. The 16 ways turn by a random amount each cut.
    let best = null, ties = [];
    const turn = this.rng() * (TAU / 16);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU + turn;
      if (t.id === lastId && lastA != null && angGap(a, lastA) < Math.PI / 2) continue;
      const c = dCos(a), sn = dSin(a);
      const sx = t.x - c * W.len * W.lead, sz = t.z - sn * W.len * W.lead;
      let n = 0;
      for (const e of this.enemies) {
        if (e.dead || e.state === 'spawn') continue;
        const rx = e.x - sx, rz = e.z - sz;
        const along = rx * c + rz * sn;
        if (along < -e.radius || along > W.len + e.radius) continue;
        if (Math.abs(rz * c - rx * sn) > W.width / 2 + e.radius) continue;
        n += e.def.boss ? 3 : 1;
      }
      if (!best || n > best.n) { best = { a, sx, sz, n }; ties = [best]; } else if (n === best.n) ties.push({ a, sx, sz, n });
    }
    return ties.length ? ties[Math.floor(this.rng() * ties.length) % ties.length] : best;
  },
  stepWhiteout(dt) {
    const p = this.player;
    const v = p.whiteout;
    const W = FORMS.frostbinder.whiteout;
    v.next -= dt;
    p.hideT = Math.max(p.hideT || 0, 0.3);
    p.attackCd = Math.max(p.attackCd, 0.2);
    p.castLock = Math.max(p.castLock, 0.2);
    p.moveTarget = null;
    if (p.form) p.form.t = Math.max(p.form.t, 1); // (the form waits for the last cut)
    if (v.next > 0) return;
    if (v.n >= v.max || p.dead) return this.endWhiteout();
    v.next = W.gap;
    const ox = v.ox ?? p.x, oz = v.oz ?? p.z;
    const live = this.enemies.filter((e) => !e.dead && e.state !== 'spawn' && dist(e.x, e.z, ox, oz) <= W.reach + e.radius);
    if (!live.length) {
      v.idle = (v.idle || 0) + W.gap;
      if (v.idle >= 1) return this.endWhiteout();
      return;
    }
    v.idle = 0;
    // bosses first; then the enemy she was fighting (1.23); otherwise the one whose cut runs through the most
    const bosses = live.filter((e) => e.def.boss);
    const focus = live.filter((e) => e.id === v.focus);
    let pick = null;
    for (const t of bosses.length ? bosses : focus.length ? focus : live) {
      const l = this.whiteoutLine(t, W, v.lastId, v.lastA);
      if (l && (!pick || l.n > pick.l.n || (l.n === pick.l.n && t.id !== v.lastId && pick.t.id === v.lastId))) pick = { t, l };
    }
    if (!pick) return;
    const { t, l } = pick;
    const c = dCos(l.a), sn = dSin(l.a);
    const from = this.clampToArena(l.sx, l.sz, p.radius);
    const end = this.clampToArena(from.x + c * W.len, from.z + sn * W.len, p.radius);
    v.n++;
    v.lastId = t.id;
    v.lastA = l.a;
    const def = Object.assign({}, this.kit.r, { frost: 2 });
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn') continue;
      const rx = e.x - from.x, rz = e.z - from.z;
      const along = rx * c + rz * sn;
      if (along < -e.radius || along > W.len + e.radius) continue;
      if (Math.abs(rz * c - rx * sn) > W.width / 2 + e.radius) continue;
      if (this.mods.frostMax > 0) this.addFrost(e, 2);
      this.applyHit2(e, v.dmg, 'r', def, from.x, from.z);
    }
    // through it: she comes out at the far end
    p.x = p.px = end.x;
    p.z = p.pz = end.z;
    p.facing = l.a;
    this.emit('whiteoutCut', { x: Math.round(from.x * 10) / 10, z: Math.round(from.z * 10) / 10, ex: Math.round(end.x * 10) / 10, ez: Math.round(end.z * 10) / 10, dir: l.a, len: W.len, n: v.n, last: v.n >= v.max });
  },
  endWhiteout() {
    const p = this.player;
    const v = p.whiteout;
    p.whiteout = null;
    if (v && v.ox != null && !p.dead && dist(p.x, p.z, v.ox, v.oz) > 1) {
      // (1.23) back out of the snow where she went in
      const to = this.clampToArena(v.ox, v.oz, p.radius);
      this.emit('cast', { slot: 'r', fx: 'rimestep', x: p.x, z: p.z, ex: to.x, ez: to.z, noMove: true });
      p.x = p.px = to.x;
      p.z = p.pz = to.z;
    }
    p.hideT = 0.35;
    p.castLock = 0;
    if (p.form) this.leaveForm('finale');
  },
  /** A blow aimed at a guarding Frostblade: answered. */
  riposteAnswer() {
    const p = this.player;
    const g = p.guard;
    if (!g || !(p.guardT > 0)) return false;
    if (g.renew) {
      // (1.16.13) the Space guard holds: each blow it meets starts it over, and blows in a flurry are turned aside
      // without a fresh counter for each
      p.guardT = g.renew;
      if (this.time - (g.at ?? -9) < g.gap) return true;
      g.at = this.time;
    } else {
      p.guardT = 0;
      p.guard = null;
      p.hideT = Math.max(p.hideT || 0, 0.4);
    }
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn' || dist(e.x, e.z, p.x, p.z) > g.radius + e.radius) continue;
      this.applyHit2(e, g.dmg, g.slot, g.def, p.x, p.z);
    }
    this.emit('riposte', { x: p.x, z: p.z, radius: g.radius });
    return true;
  },
};

/** Delayed actions of the 1.14 kits (stepDelayed hands them here). */
export function runDelayed2(w, d) {
  const p = w.player;
  if (typeof d.kind === 'string' && d.kind.startsWith('job')) return w.runJobDelayed(d); // (1.24) Job Advancement's
  if (d.kind === 'formEnd') {
    if (p.form) w.leaveForm('finale');
    return true;
  }
  if (d.kind === 'umbral2') {
    // (1.24) Shadow Cut's second stroke, back the other way
    const def = w.kit[d.slot];
    if (def && def.type === 'umbralcut' && !p.dead) {
      p.facing = d.a;
      w.umbralCut(def, d.slot, d.dmg, d.a, d.seek, 2);
    }
    return true;
  }
  if (d.kind === 'arc2') {
    // (1.16.10) Reaping Arc's second cut, back the other way
    const def = w.kit[d.slot];
    if (def && !p.dead) {
      w.sweepHit(p.x, p.z, d.a, d.range, d.angle, d.dmg, d.slot, def);
      w.emit('cast', { slot: d.slot, fx: 'reapBack', x: p.x, z: p.z, dir: d.a, range: d.range, angle: d.angle });
    }
    return true;
  }
  if (d.kind === 'zeroFall') {
    // (1.16.6) the ice falls: 3 Hoarfrost and a Shatter on everything within reach, then the form ends
    const def = w.kit[d.slot] && w.kit[d.slot].type === 'zero' ? w.kit[d.slot] : FORMS.frostbinder.kit.r;
    const hit = [];
    for (const e of w.enemies) {
      if (e.dead || e.state === 'spawn' || dist(e.x, e.z, d.x, d.z) > d.r + e.radius) continue;
      if (w.mods.frostMax > 0) w.addFrost(e, def.frost || 3);
      w.applyHit2(e, d.dmg, d.slot, def, d.x, d.z);
      hit.push([Math.round(e.x * 10) / 10, Math.round(e.z * 10) / 10]);
    }
    w.emit('zeroFall', { x: d.x, z: d.z, radius: d.r, pts: hit.slice(0, 40) });
    if (p.form && def.finale) w.leaveForm('finale'); // (1.16.13: not as a W)
    return true;
  }
  if (d.kind === 'wave') {
    // (1.16.5) the next of Sunwave's waves, from where she is now
    const def = w.kit[d.slot];
    if (def && def.type === 'waves' && !p.dead) w.shot2(p, d.a, def, d.dmg, d.slot, { pierce: 999, fx: 'sunwave' });
    return true;
  }
  if (d.kind === 'chainHit') {
    const t = w.enemyById(d.id);
    if (t && !t.dead) {
      w.hitEnemy(t, d.dmg, { source: d.slot });
      if (d.burn > 0 && !t.dead) w.addBurn(t, d.burn, true);
    }
    return true;
  }
  if (d.kind === 'decoyBurst') {
    for (const e of w.enemies) {
      if (e.dead || e.state === 'spawn' || dist(e.x, e.z, d.x, d.z) > d.r + e.radius) continue;
      w.hitEnemy(e, d.dmg, { source: d.slot });
      if (d.frost > 0 && !e.dead) w.addFrost(e, d.frost);
    }
    w.emit('decoyBurst', { x: d.x, z: d.z, radius: d.r });
    return true;
  }
  return false;
}
