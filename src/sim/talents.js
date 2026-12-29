// Subclasses and their talent trees.
//
// At level 20 (1.31.2; 15 before) a hero picks a subclass for its class. From level 16
// it earns a talent point every 4 levels (22 by level 100), which is exactly
// enough to fill the subclass's tree; the two earned before the choice wait for it.
//
// A tree has three rows:
//   minor     three talents, 5 ranks each. Small, steady stat gains.
//   major     two talents, 3 ranks each. They change how an ability plays.
//             Open after 5 points are spent.
//   capstone  one talent, 1 rank. The thing the subclass is known for.
//             Opens after 12 points are spent.
//
// Like augments, a talent only changes numbers in `mods` (see sim/augments.js).
// Balance rule of thumb: a full tree is worth roughly a third more power, and
// the two trees of a class get the same budget, one leaning into damage and
// the other into staying alive or controlling the fight.

import { BLADE, STOMP } from './shieldwork.js';
import { GLANCES } from './skywork.js'; // (2.84.0)
import { GLASS } from './veilwork.js'; // (2.85.0)
import { LANCES } from './prismwork.js'; // (2.83.0)
import { LASHES, EMBERS } from './emberwork.js'; // (2.88.0)
import { RIME } from './rimework.js'; // (2.89.0)
import { CLAWS } from './redwork.js';
import { BLADES, DARKS } from './darkwork.js'; // (2.82.0) // (2.81.0)
import { on, M_SPECS } from './menderpaths.js';
import { CONFIG } from '../config.js';
import { ABILITIES } from './defs.js';
import { CLASSES } from './classes.js';
import { NEW_SPECS } from './newkits.js'; // (1.31) the Samurai, Grovekeeper, Ley Mage and Corsair

const pct = (n) => Math.round(n * 100);
/** (0.60.2) Hurricane (Windrunner, passive): what each extra arrow deals, and how much more per rank after the first. */
export const HURRICANE = { mult: 0.3, rank: 0.03 };
export const GALE_FORCE = 0.06; // (0.81.4) each arrow +6% damage for every attack a second (see world.js galeForce)

export const SPECS = {
  // ------------------------------------------------------------------ Warrior
  berserker: {
    cls: 'warrior', name: 'Berserker',
    blurb: 'The longer he fights, the worse it gets for them. His Rage climbs with every blow he lands: stay on them, and do not let it go out.',
    perk: {
      name: 'Blood Rage',
      desc: 'The longer you fight, the stronger you are. While your blows keep landing your Rage climbs, from 0 to 10 in about 13 seconds, and at full it gives +15% damage, +20% attack speed and 15% less damage taken (a tenth of each for every step). It waits 5 seconds after your last blow before it starts to fade. From 5 Rage you are Enraged: once every 30 seconds a blow that would kill you leaves you at 1 health instead. Red Tempo: Whirlwind becomes a spin you can run with that keeps time with your hands, one beat for every basic attack you could make (from 2 to 10 beats a second), so attack speed makes it spin faster. Crimson Reach: while Enraged, every swing flies on as a red crescent up to 6 m, cutting everything in its path (within reach of your arm the swing lands as ever and the crescent cuts those behind for 60%), Cleave reaches 35% further and 20% wider, and Whirlwind spins 35% wider. Red Embrace: but up close is where it pays. While Enraged, your basic attacks, Cleave and Whirlwind deal 30% more to enemies within 3 m. Cleave becomes Bloodletter, which feeds Whirlwind: press it while you spin and the spin lasts longer, hits harder and throws crescents (or press it first, and the next spin starts that way). Skyfall becomes Crimson Oath, and the Oath wakes the Crimson Fiend: horns, embers, and three new skills (Hellcleave, Inferno, Demon Leap) for as long as it burns.',
      apply: (m) => { m.spinTempo = true; m.bloodRage = true; m.lowHpDmg += 0.15; m.bloodAs += 0.2; m.bloodGuard = Math.max(m.bloodGuard, 0.15); m.bloodCap = true; m.bloodSave = Math.max(m.bloodSave, 30); },
    },
    kit: {
      q: {
        key: 'Q', name: 'Bloodletter', type: 'cone', icon: 'bloodletter', unlock: 1, cd: 4, range: 5.5, angle: 2.6, qNames: CLAWS.names, qSteps: CLAWS.steps, feed: { add: 1.5, max: 6, mult: 0.5 },
        dmg: (s, lvl) => 1.9 * s.ad + 16 + 6 * lvl,
        desc: 'Three red blows, and each feeds Whirlwind. Pressed while you spin: the spin lasts 1.5 seconds longer (up to 6 more in all), deals 50% more, and throws a red crescent at the nearest enemy on every beat. Pressed first: the next Whirlwind within 4 seconds starts that way. Two presses a spin, no more.',
      },
      w: {
        key: 'W', name: 'Whirlwind', type: 'spin', icon: 'red_whirl', unlock: 2, cd: 9, radius: 4.2, duration: 3, tick: 0.5, tickMult: 0.22, interrupt: true,
        dmg: (s, lvl) => 1.1 * s.ad + 15 + 5 * lvl,
        desc: 'Spin for 3 seconds while you keep moving, hitting everything around you for 22% on every beat. Red Tempo sets the beat: one for each basic attack you could make in that time. The first hit interrupts normal enemies. Bloodletter feeds it.',
      },
      r: {
        key: 'R', name: 'Crimson Oath', type: 'frenzy', icon: 'oath', unlock: 6, cd: 120, timed: true, radius: 6, duration: 30,
        dmg: (s, lvl) => 1.4 * s.ad + 25 + 7 * lvl,
        desc: 'Your Limit Break, for 30 seconds. The Crimson Fiend wakes with a roar that strikes everything near you: Q, A and E change, and all of them reach further. Your Rage is full at once and stays full while it lasts. Every blow on an enemy Rend has opened has a 35% chance to mend 3% of your health (20% without it), and Red Embrace rises to 50% more up close. When it ends, or when you press it again, it goes out in a great wave ahead of you: the longer it burned, the harder.',
      },
    },
    talents: [
      { id: 'bz_haste', row: 'minor', name: 'Red Haze', max: 5, desc: (r) => `+${4 * r}% attack speed.`, apply: (m, r) => { m.asMult *= 1 + 0.04 * r; } },
      { id: 'bz_might', row: 'minor', name: 'Ash Fever', max: 5, desc: (r) => `+${4 * r}% attack damage.`, apply: (m, r) => { m.adPct += 0.04 * r; } },
      { id: 'bz_leech', row: 'minor', name: 'Red Harvest', max: 5, desc: (r) => `Bloodletter deals ${8 * r}% more.`, apply: (m, r) => { m.qDmg *= 1 + 0.08 * r; } },
      { id: 'bz_whirl', row: 'major', name: 'Rampage', max: 3, desc: (r) => `Whirlwind deals ${15 * r}% more and comes back ${6 * r}% sooner.`, apply: (m, r) => { m.wDmg *= 1 + 0.15 * r; m.wCd *= 1 - 0.06 * r; } },
      { id: 'bz_reckless', row: 'major', name: 'Reckless', max: 3, desc: (r) => `As the Crimson Fiend you deal ${10 * r}% more; at full Rage, a further ${6 * r}% (Fiend or not).`, apply: (m, r) => { m.formDmg += 0.1 * r; m.lowHpDmg += 0.06 * r; } },
      { id: 'bz_cap', row: 'capstone', name: "Executioner's Rhythm", max: 1, desc: () => 'Bloodletter deals 20% more and feeds twice as much time into a spin.', apply: (m) => { m.qDmg *= 1.2; m.feedMore = Math.max(m.feedMore || 1, 2); } },
    ],
  },
  bulwark: {
    cls: 'warrior', name: 'Bulwark',
    blurb: 'The wall the party stands behind. Drags enemies into one place for the others to hit, makes them look only at you, and parries for the whole group.',
    perk: {
      name: "The Warden's Call",
      desc: 'Sword, then shield: a skill pressed just after Q comes out as something more, at once, and raises your guard (5% of your health, up to 20%). Shield Stomp drags enemies to you and makes them fight you. Iron Answer: your parry also blocks red attacks no one else can parry. A blocked red attack does no harm, and whoever threw it is Broken: stunned for 1.5 seconds (bosses take two posture hits) and 20% more damage taken for 4 seconds. Reckoning: every attack you parry or block, and every 10% of your health you lose, is a stack (up to 5); your next combination (or Shield Stomp) deals 25% more per stack. Weight of Iron: 70% of your armor counts as attack damage for your abilities. Skyfall becomes Hold the Line.',
      apply: (m) => { m.ironWeight = Math.max(m.ironWeight, 0.7); m.wPull = true; m.wStun = Math.max(m.wStun, 0.35); m.wTaunt = Math.max(m.wTaunt, 3); m.blockRed = true; m.reckoning = true; },
    },
    kit: {
      // (1.16) the Bulwark's Cleave reaches nearly twice as far; Whirlwind is wound up while held
      q: Object.assign({}, ABILITIES.q, { type: 'cone', range: 9, angle: 2.3, qNames: BLADE.names, qSteps: BLADE.steps, desc: 'Sword and shield, three blows, each its own. The moment one lands your other skills light up: pressed then, each comes out as something more, at once, and this is ready again right behind it.' }), // (2.80.0) sim/shieldwork.js
      w: Object.assign({}, ABILITIES.w, STOMP), // (2.80.0) it was the Whirlwind, held for 1.2 seconds, every 30
      r: {
        key: 'R', name: 'Hold the Line', type: 'bastion', icon: 'hold_line', unlock: 6, cd: 40, radius: 8, duration: 5, dr: 0.35, taunt: 4, stun: 0.75,
        dmg: (s, lvl) => 1.4 * s.ad + 30 + 8 * lvl,
        desc: 'Slam your shield down: everything within 8 m is dragged right up to you (a boss a fifth of the way), stunned for a moment (not bosses) and must fight you for 4 seconds. For 5 seconds you and every friend within 8 m of you take 35% less damage. Then the Aegis rises for 12 seconds: Q becomes Dawnbreaker (a three-blow combo with a sweet spot), your other skills come out as their combinations without waiting for Q, Aegis Charge stuns even bosses (1 s cooldown), and Judgment ends it. The golden dome round you is the 35% less damage: stand in it.',
      },
    },
    talents: [
      { id: 'bw_armor', row: 'minor', name: 'Heavy Hand', max: 5, desc: (r) => `+${4 * r}% attack damage.`, apply: (m, r) => { m.adPct += 0.04 * r; } },
      { id: 'bw_vigor', row: 'minor', name: 'Shield Edge', max: 5, desc: (r) => `Cleave deals ${8 * r}% more.`, apply: (m, r) => { m.qDmg *= 1 + 0.08 * r; } },
      { id: 'bw_guard', row: 'minor', name: 'Iron Turn', max: 5, desc: (r) => `Shield Stomp deals ${8 * r}% more.`, apply: (m, r) => { m.wDmg *= 1 + 0.08 * r; } },
      { id: 'bw_tide', row: 'major', name: 'Gravity Well', max: 3, desc: (r) => `Shield Stomp deals ${10 * r}% more, reaches ${10 * r}% further and stuns ${(0.1 * r).toFixed(1)} seconds longer. It drags and stuns heavy enemies too (never bosses).`, apply: (m, r) => { m.wDmg *= 1 + 0.1 * r; m.wRadius *= 1 + 0.1 * r; m.wStun += 0.1 * r; m.wPullHeavy = true; } },
      { id: 'bw_wall', row: 'major', name: 'Shield Wall', max: 3, desc: (r) => `In the Aegis you deal ${10 * r}% more, and it lasts ${r} second${r > 1 ? 's' : ''} longer. Your parry also catches attacks aimed at friends within ${2 + r} m, and a parried melee hit strikes back for ${50 * r}% attack damage.`, apply: (m, r) => { m.formDmg += 0.1 * r; m.formTime = (m.formTime || 0) + r; m.guardRange = Math.max(m.guardRange, 2 + r); m.riposte = Math.max(m.riposte, 0.5 * r); } },
      { id: 'bw_cap', row: 'capstone', name: 'Bastion', max: 1, desc: () => 'Take 12% less damage and deal 15% more with everything. A perfect parry heals you and every friend within 8 m for 5% of their maximum health.', apply: (m) => { m.dmgTaken += 0.12; m.adPct += 0.15; m.parryHeal += 0.05; m.allyParryHeal = Math.max(m.allyParryHeal, 0.05); } },
    ],
  },

  // ------------------------------------------------------------------- Archer
  sharpshooter: {
    cls: 'archer', name: 'Sharpshooter',
    blurb: 'One arrow, one problem solved. Built for the big fights: breathe, take aim, and put a single shot through a boss from across the map. Ricochet keeps the small fry honest on the way there.',
    perk: {
      name: 'Long Watch',
      desc: 'Your hits deal 4% more for every metre between you and the target past the first 2, up to 40% more (about 30% at your normal range). Damage numbers turn gold at long range. Piercing Shot becomes Ricochet, Barrage becomes Steady Breath, and Arrow Storm becomes Dragonsight: 12 seconds with your dragon full grown, its fire for a main attack, and Deadeye to end it. Wyrmmarks: Flush, Dragonline, the flare and the dragon itself leave them (they last 20 s), and your dragon bites whatever is marked harder. All it strikes feeds its Hunger, and when that is full, the next Strafing Fire crosses the whole field. Dragon guard: it watches over you too. A blow that would fell you, or take a fifth of your life, it takes instead, and it darts at whoever struck: a bite for 250% of your attack damage and a Wyrmmark. It returns 10 seconds after you were last hit. In Dragonsight it is awake: it takes any blow for a tenth of your life, and is back in 6 seconds whether you are hit or not.',
      apply: (m) => { m.farShot = Math.max(m.farShot, 0.04); m.farShotMax = Math.max(m.farShotMax, 0.4); },
    },
    kit: {
      q: {
        key: 'Q', name: 'Ricochet', type: 'ricochet', qNames: GLANCES.names, qSteps: GLANCES.steps, icon: 'ricochet', unlock: 1, cd: 6, range: 11, bounces: 3, speed: 42,
        dmg: (s, lvl) => 0.55 * s.ad + 5 + 2 * lvl,
        desc: 'Loose an arrow at the enemy nearest your cursor (up to 11 m). It glances off to the next enemy within 11 m of the last one, and the next, hitting up to 4 different enemies for full damage. Enough to clear a road.',
      },
      w: {
        // (2.15.0) Ko Ko: "sharpshooter a and d skills are too basic now". The breath looses a spotting flare too: a
        // blow where she aims and a Wyrmmark on everything round it, for her dragon.
        key: 'W', name: 'Steady Breath', type: 'focus', icon: 'passive_keen', unlock: 2, cd: 12, time: 6, mult: 1.6, range: 18, flare: { radius: 5, marks: 1 },
        dmg: (s, lvl) => 0.9 * s.ad + 20 + 6 * lvl,
        desc: 'Slow your breathing and loose a spotting flare where you aim (up to 18 m): it strikes everything within 5 m and leaves a Wyrmmark on each. The next skill you press within 6 seconds (not Ricochet or your roll) deals 60% more and always crits, and your next basic attack is a Steady Aim crit. Breathe before Flush, Dragonline or Skyfall.',
      },
      r: {
key: 'R', name: 'Dragonsight', type: 'transform', icon: 'dragonsight', unlock: 6, cd: 40, burst: true, burstR: 7,
        dmg: (s, lvl) => 2.0 * s.ad + 30 + 9 * lvl,
        desc: 'Your dragon grows to its full size with a roar that strikes everything within 7 m, and fights beside you for 12 seconds: its bites reach 5 m and hit far harder. Q is its fire, in three; A fixes its eye on one enemy; E is a blink in a flash of scales. Press T again and you loose Deadeye, one dragon of light across the whole map, and Dragonsight ends with it (it goes by itself when the time is up).',
      },
    },
    talents: [
      { id: 'ss_eye', row: 'minor', name: 'Keen Eye', max: 5, desc: (r) => `+${3 * r}% crit chance.`, apply: (m, r) => { m.crit += 3 * r; } },
      { id: 'ss_draw', row: 'minor', name: 'Heavy Draw', max: 5, desc: (r) => `+${4 * r}% attack damage.`, apply: (m, r) => { m.adPct += 0.04 * r; } },
      { id: 'ss_deadly', row: 'minor', name: 'Deadly Aim', max: 5, desc: (r) => `Crits deal a further ${8 * r}% damage.`, apply: (m, r) => { m.critMult += 0.08 * r; } },
      { id: 'ss_pierce', row: 'major', name: 'Glancing Blow', max: 3, desc: (r) => `Ricochet deals ${15 * r}% more and glances off ${r} more enem${r > 1 ? 'ies' : 'y'}.`, apply: (m, r) => { m.qDmg *= 1 + 0.15 * r; m.qBounces += r; } },
      { id: 'ss_mark', row: 'major', name: "Dragon's Patience", max: 3, desc: (r) => `In Dragonsight you deal ${10 * r}% more, and it lasts ${r} second${r > 1 ? 's' : ''} longer.`, apply: (m, r) => { m.formDmg += 0.1 * r; m.formTime = (m.formTime || 0) + r; } },
      { id: 'ss_cap', row: 'capstone', name: 'One Shot', max: 1, desc: () => 'Deadeye deals 25% more, and every Steady Breath takes 5 seconds off Dragonsight.', apply: (m) => { m.rDmg *= 1.25; m.focusRcd = Math.max(m.focusRcd, 5); } },
    ],
  },
  windrunner: {
    cls: 'archer', name: 'Windrunner',
    blurb: 'Never where the blow lands. Roll, and the wind is at your back: every arrow hits harder and brings the next roll sooner, and the faster he shoots, the harder every arrow lands. Hurricane, always with him, turns every shot into three.',
    perk: {
      name: 'Tailwind',
      desc: "Skirmisher: every basic attack is a gust, for 30% more: it blows through every enemy in its path and Reflective enemies cannot turn it back. After Evasive Roll, for as long as its attack speed bonus lasts, you have Tailwind: every basic attack (Four Winds' arrows aside) deals extra damage on hit equal to 30% attack damage plus 2 per level, and takes 0.3 seconds off Evasive Roll's cooldown. The faster you attack, the more it adds up. Crosswind: your basic attacks loose extra arrows at the same target for 65% damage, and more the faster you shoot: half an extra arrow per shot at 4 attacks a second, 2 at 8, 4 and a half at 12 (up to 6). Gale Force: every arrow she looses deals 6% more for each attack a second (up to 20 a second: +120%), so attack speed counts twice over, in more arrows and in harder ones. Piercing Shot becomes Skirmish Step and Arrow Storm becomes Hurricane. The Gale: every arrow that lands fills it; full, press R to become Stormborne for 12 seconds: Gale Hop, Tempest Volley, and Cyclone to end it.",
      apply: (m) => { m.crosswind = Math.max(m.crosswind, 0.65); m.tailwind = Math.max(m.tailwind, 0.3); m.tailwindCdr = Math.max(m.tailwindCdr, 0.3); m.galeForce = Math.max(m.galeForce || 0, GALE_FORCE); m.alwaysGust = Math.max(m.alwaysGust || 0, 1.3); },
    },
    kit: {
      q: {
        // (1.53) Ko Ko: "q skill should not be a passive as it is a premium slot for active skills (easy to press, hands
        // already rested on the key ...) (e.g windrunner's q but check all characters)". Skirmisher (every basic attack a
        // gust) stays, as part of her Tailwind perk where its rule always lived (alwaysGust); Q is a skill to press:
        // a gust that shoves what it hits and kicks her the other way.
        key: 'Q', name: 'Headwind', type: 'line', icon: 'skirmish', unlock: 1, cd: 6, range: 13, width: 2.2, shove: 3,
        // (2.37.0) Ko Ko, 24 Dec: "not every q should knock him back as it gets annoying, maybe only 3rd q": the shove and the kick are
        // the string's end alone (sim/qstring.js `last`), and what it deals is a main attack's share (it was 1% of all he dealt: tools/kitaudit.mjs)
        last: ['shove'], // (2.72.0) and she is not thrown back by her own Q any more (qstring.js)
        castFx: 'headwind',
        dmg: (s, lvl) => 1.0 * s.ad + 10 + 4 * lvl,
        desc: 'Two arrows of wind, quick, through every enemy in a line. Then the headwind itself: a wall of air twice as wide that shoves enemies back 3 m (bosses hold their ground) and kicks you 3 m the other way. Aim the third behind you to leap forward.',
      },
      // (2.87.0) Ko Ko: "his a skill is also really bad for a 30 sec cd and really unsatisfying should rework to different skill": it was the class's Barrage (sim/galework.js)
      w: { key: 'W', name: 'Four Winds', type: 'sig', sig: 'winds', icon: 'four_winds', unlock: 15, cd: 14, range: 7.5, dmg: (s, lvl) => 2.6 * s.ad + 26 + 9 * lvl,
        desc: 'Go with the wind: a dart of up to 7.5 m where you aim, with five arrows loosed at whoever is within 12 m as you pass. Nothing can touch you on the way. Press again, and again, up to four in a row, each within 1.6 seconds of the last. The fourth comes down in a gust: everything within 5 m is struck and thrown into the air. The Gale: every arrow of it that strikes fills it.' },
      e: Object.assign({}, CLASSES.archer.abilities.e, { cd: 4.5, cdFloor: 0.5, desc: 'Roll toward your cursor, then attack 50% faster for 4 seconds. Nothing can hit you mid-roll. The Windrunner rolls twice as often.' }),
      r: {
        key: 'R', name: 'Hurricane', type: 'passive', passive: true, icon: 'hurricane', unlock: 6, cd: 0, extra: 2, extraMult: HURRICANE.mult, rankMult: HURRICANE.rank, tailwind: true,
        dmg: () => 0,
        desc: `Passive (0.60.2): the gale is always with you. Tailwind never leaves you (no roll needed), and every basic attack also looses 2 arrows that sweep out wide and curve in, at other enemies nearby, or at your target if there are none, for ${pct(HURRICANE.mult)}% damage (+${pct(HURRICANE.rank)}% for every rank after the first). They count as basic attacks, but Tailwind does not add to them. Nothing to press until the Gale is full: then it calls the storm (Stormborne).`,
      },
    },
    talents: [
      { id: 'wr_fleet', row: 'minor', name: 'Fletching', max: 5, desc: (r) => `+${4 * r}% attack damage.`, apply: (m, r) => { m.adPct += 0.04 * r; } },
      { id: 'wr_hands', row: 'minor', name: 'Quick Hands', max: 5, desc: (r) => `+${4 * r}% attack speed.`, apply: (m, r) => { m.asMult *= 1 + 0.04 * r; } },
      { id: 'wr_roll', row: 'minor', name: 'Gale Arrows', max: 5, desc: (r) => `Four Winds deals ${8 * r}% more.`, apply: (m, r) => { m.wDmg *= 1 + 0.08 * r; } },
      { id: 'wr_volley', row: 'major', name: 'Fuller Quiver', max: 3, desc: (r) => `Each dart of Four Winds looses ${r} more arrow${r > 1 ? 's' : ''}, and each deals ${8 * r}% more.`, apply: (m, r) => { m.wExtra += r; m.wDmg *= 1 + 0.08 * r; } },
      { id: 'wr_shot', row: 'major', name: 'Ride the Storm', max: 3, desc: (r) => `As the Stormborne you deal ${10 * r}% more, and it lasts ${r} second${r > 1 ? 's' : ''} longer.`, apply: (m, r) => { m.formDmg += 0.1 * r; m.formTime = (m.formTime || 0) + r; } },
      { id: 'wr_cap', row: 'capstone', name: 'Eye of the Storm', max: 1, desc: () => "Hurricane's arrows deal 30% more, and Tailwind adds a further 10% attack damage on hit.", apply: (m) => { m.hurricaneDmg *= 1.3; m.tailwind += 0.1; } },
    ],
  },

  // -------------------------------------------------------------------- Rogue
  assassin: {
    cls: 'rogue', name: 'Assassin',
    blurb: 'Clears the road one throat at a time. His blows are slow to come back and land like an executioner\'s, and every kill brings Q, W and E straight back, so you jump from enemy to enemy faster than they can turn round.',
    perk: {
      name: 'Clean Kill',
      desc: 'Killing an enemy resets Shadowstrike, Death Lotus and Ambush (not Last Rites). Culling Edge: every ability hit also deals a share of the enemy\'s maximum health: 10% on enemies 10 or more levels below you, 6% at your level, down to 2% on enemies 10 or more levels above (bosses, Storied enemies and Remnants: at most 3 times your attack damage a hit). Mercy Stroke becomes Shadowstrike, Fan of Knives becomes Death Lotus, Nightstep becomes Ambush, and Last Rites becomes Requiem: melt into the shadow, untouchable, and strike one enemy 5 times. Out of it comes the Reaper: 12 seconds with a scythe (Reaping Arc, Scythe Throw, Death\'s Stride, and Final Harvest to end it).',
      apply: (m) => { m.killReset = true; m.pctHp = { max: 0.1, min: 0.02, span: 10, cap: 3 }; }, // (0.51) Culling Edge
    },
    kit: {
      q: {
        key: 'Q', name: 'Shadowstrike', type: 'strike', icon: 'shadowstrike', qNames: BLADES.names, qSteps: BLADES.steps, unlock: 1, cd: 15, range: 7.5, gap: true, behind: 0.6, execute: 0.3,
        // (0.42: cooldown 2.5x, damage 2.4x; 0.43: cooldown 1.5x again, damage 1.9x: rarer, heavier, and a kill still brings it back at once)
        dmg: (s, lvl) => 8 * s.ad + 52 + 21 * lvl,
        desc: 'Leap to the enemy nearest your cursor and stab it. 60% more damage from behind, on a stunned enemy or on one Death Lotus has Exposed, and double damage on an enemy below 30% health (not bosses).',
      },
      w: {
        key: 'W', name: 'Death Lotus', type: 'nova', icon: 'lotus', unlock: 2, cd: 20, range: DARKS.lotus.reach, thrown: true, radius: 5.5, knockback: 0, bleed: 3, expose: 4,
        dmg: (s, lvl) => 3.6 * s.ad + 36 + 15 * lvl,
        desc: 'Throw a lotus of knives up to 9 m to where you aim. It opens, everything within 5.5 m is cut, and as it closes they are drawn to its middle. Everything hit bleeds for 300% attack damage over 3 seconds and is Exposed for 4 seconds: it takes 15% more damage from you, and every side of it counts as its back (bosses keep their guard: only the 15%).',
      },
      e: {
        key: 'E', name: 'Ambush', type: 'dash', icon: 'ambush', unlock: 3, cd: 16, range: 9, minRange: 2, duration: 0.16, width: 0, ambush: true,
        empower: { mult: 2.2, time: 3 },
        dmg: () => 0,
        desc: 'Blink behind the enemy nearest your cursor (or toward your cursor, with no one there), facing its back. The next ability you use within 3 seconds deals 120% more. Slip (Assassin): for 0.45 s as you blink, no blow reaches you.',
      },
      r: {
        key: 'R', name: 'Requiem', type: 'requiem', icon: 'requiem', unlock: 6, cd: 40, range: 10, strikes: 5, gap: 0.24, sink: 0.35,
        dmg: (s, lvl) => 2.72 * s.ad + 32 + 10.4 * lvl, // each strike; (1.71.10) a fifth lighter (3.4 AD + 40 + 13 a level), its weight moved to Black Needle and Whirl of Blades
        desc: 'Mark the enemy nearest your cursor and melt into the shadow: untouchable, you strike it 5 times from every side, each one heavy, the last a sure crit. It ends early if it falls. Then you rise as the Reaper for 12 seconds (Reaping Arc, Scythe Throw, Death\'s Stride, Final Harvest).',
      },
    },
    talents: [
      { id: 'as_eye', row: 'minor', name: 'Find the Gap', max: 5, desc: (r) => `+${3 * r}% crit chance.`, apply: (m, r) => { m.crit += 3 * r; } },
      { id: 'as_deadly', row: 'minor', name: 'Twist the Knife', max: 5, desc: (r) => `Crits deal a further ${8 * r}% damage.`, apply: (m, r) => { m.critMult += 0.08 * r; } },
      { id: 'as_might', row: 'minor', name: 'Honed Edge', max: 5, desc: (r) => `+${4 * r}% attack damage.`, apply: (m, r) => { m.adPct += 0.04 * r; } },
      { id: 'as_back', row: 'major', name: 'Cheap Shot', max: 3, desc: (r) => `Shadowstrike deals ${10 * r}% more, and a further ${20 * r}% from behind, on a stunned enemy or on an Exposed one.`, apply: (m, r) => { m.qDmg *= 1 + 0.1 * r; m.qBehind += 0.2 * r; } },
      { id: 'as_mark', row: 'major', name: 'Contract', max: 3, desc: (r) => `Requiem deals ${12 * r}% more and comes back ${8 * r}% sooner, and as the Reaper you deal ${8 * r}% more.`, apply: (m, r) => { m.rDmg *= 1 + 0.12 * r; m.rCd *= 1 - 0.08 * r; m.formDmg += 0.08 * r; } },
      // (1.74.38) Ko Ko: talents that only lengthen an autopilot stretch become an effect of their own ("Assassin actually
      // doesnt want requiem to last too long"): it was two more strikes (7)
      { id: 'as_cap', row: 'capstone', name: 'Chain Kill', max: 1, desc: () => "When Requiem's target falls, Requiem goes on to the nearest enemy within 8 m with the strikes it has left, and the Reaper lasts 3 seconds longer.", apply: (m) => { m.requiemChain = true; m.formTime = (m.formTime || 0) + 3; } },
    ],
  },
  shadowdancer: {
    cls: 'rogue', name: 'Shadowdancer',
    blurb: 'Every step leaves a shadow, and up to three of them fight beside you: they throw your kunai, cut with your fangs, and rush in together when you call. Always moving, best against one big enemy.',
    perk: {
      name: 'Afterimage',
      desc: 'Every step leaves a shadow. Nightstep, Curtain Call and Pirouette each leave one where you stood (9 seconds), and Cast Shadow puts one where you aim (15 seconds; press W again to trade places with it). Three stand at once; a fourth sends the oldest away. Every shadow throws Starglass Kunai with you at the same enemy, copies your basic attacks, and throws its own Twin Fangs across yours. Eclipse calls them all in. Mercy Stroke becomes Starglass Kunai, Fan of Knives becomes Cast Shadow, and Last Rites becomes Night\'s Verdict: blink to an enemy, sink into the shadow (untouchable) and let the kunai fly on their own, then come out as the Umbral for 10 seconds. A blow that would fell you, or take 15% of your life, cuts one of your shadows instead, once in 14 seconds.',
      apply: (m) => { m.shadowDur = Math.max(m.shadowDur, 6); m.veilCopy = Math.max(m.veilCopy, 0.5); },
    },
    kit: {
      q: {
        key: 'Q', name: 'Starglass Kunai', type: 'kunai', qNames: GLASS.names, qSteps: GLASS.steps, icon: 'kunai', unlock: 1, cd: 3.5, range: 16, speed: 38, width: 1.1, repeat: 0.6, seek: 7,
        dmg: (s, lvl) => 1.5 * s.ad + 13 + 5 * lvl,
        desc: 'Throw a kunai of starglass at the enemy nearest your cursor (up to 16 m away); it follows its target and stops in the first enemy it hits. Every shadow throws one too, at the same enemy: a second kunai on it deals 60%. The second press throws three in a fan, and the third is a great star that flies through everything and comes back, striking both ways.',
      },
      w: {
        key: 'W', name: 'Cast Shadow', type: 'shadowcast', icon: 'cast_shadow', unlock: 2, cd: 9, range: 8.5, dur: 6,
        dmg: () => 0,
        desc: 'Throw your shadow up to 8.5 m toward your cursor, where it stays for 15 seconds, throwing your kunai and copying your attacks. While it stands, W trades places with it (cooldown or not); once you have traded, the next W throws a new shadow.',
      },
      r: {
        key: 'R', name: "Night's Verdict", type: 'verdict', icon: 'verdict', unlock: 6, cd: 36, range: 12, hide: 3, every: 0.14, qEvery: 0.3, qMult: 1.8, pop: 0.7, // (1.16.9) much harder: each Q 80% more, the mark bursts for 70%
        dmg: (s, lvl) => 0.8 * s.ad + 9 + 3 * lvl, // each kunai
        desc: 'Blink to the enemy nearest your cursor and sink into the shadow for 3 seconds: untouchable, you throw your Q at it on your own, three times a second whatever its cooldown and 80% harder (Starglass Kunai, or the Long Kunai if you carry it), and every shadow throws with you. It carries a Shadowmark: when the Verdict ends, it takes 70% of everything it took meanwhile, again. Then you are the Umbral for 10 seconds (Kunai Storm, and Eclipse to end it).',
      },
    },
    talents: [
      { id: 'sd_fleet', row: 'minor', name: 'Sharpened Glass', max: 5, desc: (r) => `Starglass Kunai (and Kunai Storm) deal ${8 * r}% more.`, apply: (m, r) => { m.qDmg *= 1 + 0.08 * r; } },
      { id: 'sd_hands', row: 'minor', name: 'Flurry', max: 5, desc: (r) => `+${4 * r}% attack speed.`, apply: (m, r) => { m.asMult *= 1 + 0.04 * r; } },
      { id: 'sd_leech', row: 'minor', name: 'Slow to Fade', max: 5, desc: (r) => `+${4 * r}% attack damage, and your shadows last ${(0.3 * r).toFixed(1)} seconds longer.`, apply: (m, r) => { m.adPct += 0.04 * r; m.shadowDur += 0.3 * r; } },
      { id: 'sd_fan', row: 'major', name: 'Mirrored Cut', max: 3, desc: (r) => `Your shadows' copied attacks deal a further ${15 * r}%, and Cast Shadow comes back ${8 * r}% sooner.`, apply: (m, r) => { m.veilCopy += 0.15 * r; m.wCd *= 1 - 0.08 * r; } },
      { id: 'sd_bleed', row: 'major', name: 'Second Death', max: 3, desc: (r) => `Nothing here stays down, so make it fall twice. The Shadowmark bursts for a further ${10 * r + 5}% of what it took, and in the Umbral you deal ${8 * r}% more.`, apply: (m, r) => { m.verdictPop = (m.verdictPop || 0) + 0.1 * r + 0.05; m.formDmg += 0.08 * r; } },
      { id: 'sd_cap', row: 'capstone', name: 'Crowd of One', max: 1, desc: () => "Night's Verdict leaves a shadow where you blinked from, and as it ends every shadow of yours throws a kunai at its target (60% of Starglass Kunai); the Shadowmark bursts for a further 15%, and Nightstep comes back 20% sooner.", apply: (m) => { m.verdictCrowd = true; m.rShadow = true; /* (1.74.38) was: Night's Verdict lasts 1 second longer (autopilot) */ m.verdictPop = (m.verdictPop || 0) + 0.15; m.eCd *= 0.8; } },
    ],
  },

  // --------------------------------------------------------------------- Mage
  pyromancer: {
    cls: 'mage', name: 'Pyromancer',
    blurb: 'Everything burns, and keeps burning. Steer a whirlwind of fire, throw everything you have into it, and when it is time, become the Phoenix.',
    perk: {
      name: 'Everything Burns',
      desc: "Fire Bolt and your basic attacks set their target burning, 2 stacks a hit. Burns stack up to 50 times and last 4 seconds; a new stack renews them all. Each stack burns for 3% spell power plus 0.3 per level every second, growing with Fire Bolt's rank. Roaring: a burn gets hotter as it piles up; at a full burn every stack burns twice as hot. When a burning enemy dies, its burn jumps to the nearest enemy within 5 m, every stack of it. Searing: your burns can crit, and an enemy can carry more stacks from level 75, and more again from 100. Fire Bolt becomes Firebrand, Frozen Orb becomes Volcano, Starwake becomes Flamestep, and Meteor becomes Phoenix: 12 seconds reborn in fire, 30% faster, with Sunfeathers, Skyfall Dive, Wingbeat, and Rebirth Nova to end it.",
      apply: (m) => { m.burnCrit = true; m.burnHaste = Math.max(m.burnHaste, 120); m.burnSpread = Math.max(m.burnSpread, 1); m.qBurn = Math.max(m.qBurn, 1); m.basicBurn = 1; m.burnPerStack = Math.max(m.burnPerStack, 0.15); m.burnPerLevel = Math.max(m.burnPerLevel, 1.5); m.burnMax = Math.max(m.burnMax, 5); m.burnTime = Math.max(m.burnTime, 4); m.smoulderAmp = Math.max(m.smoulderAmp, 0.5); },
    },
    kit: {
      q: {
        key: 'Q', name: 'Firebrand', type: 'chain', brand: true, qNames: LASHES.names, qSteps: LASHES.steps, noAim: true, icon: 'firebrand', unlock: 1, cd: 3.2, range: 14, bounces: 0, bounceRange: 8, perStack: 0.006, // (its 2 burns: Everything Burns, as Fire Bolt's were)
        dmg: (s, lvl) => 1.35 * s.ad + 14 + 5 * lvl,
        desc: 'Three presses, thrown for you at the enemy nearest your cursor. A ball of fire that bursts, 3 m round; two more, one from each hand, that meet there; then a comet, 18 m long, through everything on its way, that bursts at the end of it. Each hit sets 2 burns, and deals 0.6% more for every burn already on the one you threw it at (up to 36% more).',
      },
      w: {
        key: 'W', name: 'Volcano', type: 'sig', sig: 'volcano', icon: 'volcano', unlock: 2, cd: 14, range: EMBERS.volcano.reach, radius: EMBERS.volcano.r,
        dmg: (s, lvl) => 2.6 * s.ad + 26 + 9 * lvl,
        desc: 'A volcano breaks out of the ground where you aim, up to 13 m, and throws everything on it into the air. For 8 seconds it throws lava at whoever is within 12 m of it, twice a second, and the ground round it burns. Press again and it blows its top, 6.6 m round: all it still had in it, at once. It does that by itself at the end.',
      },
      e: {
        key: 'E', name: 'Flamestep', type: 'blinkTo', icon: 'flamestep', fx: 'flamestep', unlock: 3, cd: 7, range: 8.5, minRange: 2, trailFire: { life: 4, width: 1.6, burn: 2 }, wingBurst: { radius: 3.2, knock: 0, burn: 1, quiet: true },
        dmg: (s, lvl) => 0.4 * s.ad + 5 + 2 * lvl,
        desc: 'Go out like a flame and light again where you point, 8.5 m at most. The way you went burns for 4 seconds (2 burns every half second), and where you land everything within 3 m is burnt. Through your Fire Whirl, it makes the whirl a size bigger and is ready again at once.',
      },
      r: {
        key: 'R', name: 'Phoenix', type: 'transform', icon: 'phoenix', unlock: 6, cd: 40, burst: true, burstR: 6,
        dmg: (s, lvl) => 2.4 * s.ad + 40 + 10 * lvl,
        desc: 'Burst into flame (everything within 6 m is hit) and be reborn as the Phoenix for 12 seconds: 30% faster, with Sunfeathers, Skyfall Dive, Wingbeat, and Rebirth Nova to end it.',
      },
    },
    talents: [
      { id: 'py_power', row: 'minor', name: 'Kindling', max: 5, desc: (r) => `+${4 * r}% spell power.`, apply: (m, r) => { m.adPct += 0.04 * r; } },
      { id: 'py_crit', row: 'minor', name: 'Slow Burn', max: 5, desc: (r) => `Burns deal ${8 * r}% more and last ${(0.3 * r).toFixed(1)} seconds longer.`, apply: (m, r) => { m.burnTime += 0.3 * r; m.burnMult *= 1 + 0.08 * r; } },
      { id: 'py_haste', row: 'minor', name: 'Hot Ground', max: 5, desc: (r) => `Volcano burns ${10 * r}% hotter.`, apply: (m, r) => { m.wDmg *= 1 + 0.1 * r; } },
      { id: 'py_ball', row: 'major', name: 'Chainfire', max: 3, desc: (r) => `Firebrand deals ${15 * r}% more, and throws sparks at ${r} more enem${r > 1 ? 'ies' : 'y'} (40%).`, apply: (m, r) => { m.qDmg *= 1 + 0.15 * r; m.qBounces += r; } },
      { id: 'py_burn', row: 'major', name: 'Wildfire', max: 3, desc: (r) => `A dying enemy's burn jumps to ${r} more enem${r > 1 ? 'ies' : 'y'} (${r + 1} in all), and as the Phoenix you deal ${8 * r}% more.`, apply: (m, r) => { m.burnSpread += r; m.formDmg += 0.08 * r; } },
      { id: 'py_cap', row: 'capstone', name: 'Second Sun', max: 1, desc: () => 'The Phoenix lasts 4 seconds longer, Rebirth Nova is 15% wider, and Firebrand sets 4 burns instead of 2.', apply: (m) => { m.formTime = (m.formTime || 0) + 4; m.rRadius *= 1.15; m.chainBurn = 4; m.qBurn = Math.max(m.qBurn, 2); } },
    ],
  },
  frostbinder: {
    cls: 'mage', name: 'Frostbinder',
    blurb: 'Freeze them solid, then send the ice sliding into the rest of them. When it is time, draw a sword of ice and dance: every slash cuts, freezes, and turns their shots back on them.',
    perk: {
      name: 'Hoarfrost',
      desc: "Your skills and your basic attacks build Hoarfrost on enemies. At 6 stacks the enemy Shatters: it takes heavy damage that grows with Ice Bolt's rank, freezes solid for 1 second (heavy enemies 0.4 s; bosses turn Brittle instead and take 15% more damage for 4 s), and the shards give 2 Hoarfrost to enemies within 3 m (half a metre further for each rank of Ice Bolt past the first). Frozen Orb comes back 20% sooner. Deep Winter: after a Shatter an enemy normally waits 1.5 seconds before it can gather Hoarfrost again; yours wait 0.6. The freeze itself still comes at most once every few seconds. Fire Bolt becomes Frost Lance, Starwake becomes Rimestep, and Meteor becomes Winter's Edge: a sword of ice for 15 seconds (Rime Slash, Snowfall Waltz, Moonlit Riposte, and Absolute Zero to end it), every slash turning enemy shots back.",
      apply: (m) => { m.frostHaste = true; m.frostMax = 6; m.basicFrost = 1; m.qFrost = Math.max(m.qFrost, 2); m.orbFrost = 1; m.moteFrost = 1; m.wCd *= 0.8; },
    },
    kit: {
      w: {
        key: 'W', name: 'Frozen Orb', type: 'sig', sig: 'forb', icon: 'frostorb', unlock: 2, cd: 14, range: RIME.orb.throw, radius: RIME.orb.r, noAim: true,
        dmg: (s, lvl) => 2.6 * s.ad + 26 + 9 * lvl,
        desc: 'An orb of ice turns over your head for 8 seconds and goes where you go, shooting shards at whoever is within 10 m, two at a time. Press again and you throw it where you point, up to 16 m: it cuts through what is on its way and shatters, 5.4 m round, with all the shards it still had in it, and freezes what it catches solid. Left alone it falls on the nearest enemy at the end.',
      },
      q: {
        key: 'Q', name: 'Frost Lance', type: 'lance', qNames: LANCES.names, qSteps: LANCES.steps, icon: 'frost_lance', fx: 'frostlance', unlock: 1, cd: 2.8, range: 26, width: 3.2, frost: 2, // (1.16.6: further and wider)
        dmg: (s, lvl) => 1.55 * s.ad + 16 + 6 * lvl,
        desc: 'A lance of ice, there at once, through everything in a 26 m line 3 m wide: each enemy takes 2 Hoarfrost.',
      },
      e: {
        key: 'E', name: 'Rimestep', type: 'blinkTo', icon: 'rimestep', fx: 'rimestep', unlock: 3, cd: 8, range: 8.5, minRange: 2, decoy: { delay: 1.1, radius: 3.8, frost: 3, under: 12, n: 2 }, // (1.16.6: and fissures under the enemies near; 1.16.7: the two nearest)
        dmg: (s, lvl) => 1.3 * s.ad + 14 + 5 * lvl,
        desc: 'Blink toward your cursor: a fissure of ice opens where you stood, and under the two enemies nearest where you land (within 12 m). A second later they all burst, hitting everything within 3.8 m and giving it 3 Hoarfrost.',
      },
      r: {
        key: 'R', name: "Winter's Edge", type: 'transform', icon: 'winters_edge', unlock: 6, cd: 36, burst: true, burstR: 5, frost: 3,
        dmg: (s, lvl) => 2 * s.ad + 34 + 9 * lvl,
        desc: 'Draw a sword of ice out of the air (everything within 5 m is cut and takes 3 Hoarfrost) and fight with it for 15 seconds: your attacks are slashes that turn enemy shots back, and Q W E R become Rime Slash, Snowfall Waltz, Moonlit Riposte and Absolute Zero.',
      },
    },
    talents: [
      { id: 'fb_vigor', row: 'minor', name: 'Bitter Cold', max: 5, desc: (r) => `Shatter deals ${10 * r}% more.`, apply: (m, r) => { m.frostDmg *= 1 + 0.1 * r; } },
      { id: 'fb_armor', row: 'minor', name: 'Biting Wind', max: 5, desc: (r) => `+${4 * r}% spell power.`, apply: (m, r) => { m.adPct += 0.04 * r; } },
      { id: 'fb_haste', row: 'minor', name: 'Lancer', max: 5, desc: (r) => `Frost Lance (and Rime Slash) deal ${8 * r}% more.`, apply: (m, r) => { m.qDmg *= 1 + 0.08 * r; } },
      { id: 'fb_nova', row: 'major', name: 'Wide Winter', max: 3, desc: (r) => `Frozen Orb deals ${15 * r}% more, reaches ${8 * r}% further and comes back ${8 * r}% sooner.`, apply: (m, r) => { m.wDmg *= 1 + 0.15 * r; m.wRadius *= 1 + 0.08 * r; m.wCd *= 1 - 0.08 * r; } },
      { id: 'fb_freeze', row: 'major', name: 'Splintering Cold', max: 3, desc: (r) => `Shatter freezes ${15 * r}% longer and its shards reach ${(0.5 * r).toFixed(1)} m further, and with the Frostblade you deal ${8 * r}% more.`, apply: (m, r) => { m.frostFreeze *= 1 + 0.15 * r; m.frostReach += 0.5 * r; m.formDmg += 0.08 * r; } },
      { id: 'fb_cap', row: 'capstone', name: 'Heart of Frostfall', max: 1, desc: () => 'Enemies Shatter at 5 Hoarfrost instead of 6, and the Frostblade lasts 4 seconds longer.', apply: (m) => { m.frostMax = Math.min(m.frostMax || 5, 5); m.formTime = (m.formTime || 0) + 4; } },
    ],
  },
  ...on(M_SPECS), // (the Mender: menderpaths.js, only while it is open)
};
Object.assign(SPECS, NEW_SPECS);
for (const id in SPECS) SPECS[id].id = id;
export const SPEC_IDS = Object.keys(SPECS);
/** Points that must already be spent in the tree before a row opens. */
export const ROW_NEED = { minor: 0, major: 5, capstone: 12 };

/** The subclasses a class can choose between (three since 1.31). */
export const specsFor = (cls) => SPEC_IDS.filter((id) => SPECS[id].cls === cls);

/** Talent points a hero of this level has earned in total. */
export function talentPointsAt(level) {
  return level >= CONFIG.TALENT_LEVEL ? Math.floor((level - CONFIG.TALENT_LEVEL) / CONFIG.TALENT_EVERY) + 1 : 0;
}
/**
 * (skills rework, 14 December 2026) The subclass's passives are levelled with the same points (the skill page's
 * Subclass tab): one more point every PASSIVE_POINTS.every levels from PASSIVE_POINTS.from, enough to fill all three
 * (PASSIVE_MAX levels each) by level 88. Ko Ko: "I want the passive to be leveled rather than spawning in with it".
 */
export const PASSIVE_POINTS = { from: 32, every: 4, most: 15 };
export function passivePointsAt(level) {
  return level >= PASSIVE_POINTS.from ? Math.min(PASSIVE_POINTS.most, Math.floor((level - PASSIVE_POINTS.from) / PASSIVE_POINTS.every) + 1) : 0;
}
/**
 * The subclass points a hero of this level has earned in all (one pool, as a MapleStory job's): (skills rework) a point
 * a level from the subclass's (31 on), SUBCLASS_POINTS in all by level 87: the tree's 22, the passives' 15, and four
 * levels each for the three signatures and X and C (20).
 */
export const SUBCLASS_POINTS = 22 + 15 + 20;
export const subclassPointsAt = (level) => Math.max(0, Math.min(SUBCLASS_POINTS, Math.floor(level || 1) - CONFIG.SPEC_LEVEL));
export { pct };
