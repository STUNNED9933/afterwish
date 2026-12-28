import { on, M_BOOK, M_LINKS, M_PASSIVES } from './menderpaths.js';
import { LUST, RULES, PR } from './chains.js'; // (1.57)
// (1.34) The skill book: three more skills of its own for every subclass, on Z, X and C, from levels 26, 46 and 66.
//
// Ko Ko, 8 December 2026: "More variations of attacks will be good, with unique shapes and animations ... More skills
// and skill slots needed", and earlier: "more personal unlocked skills (e.g. sharpshooter itself can have 16~ skills
// and passives to unlock)". docs/design/skill-book.md is the whole plan; this is its first three pages for all twelve
// subclasses, so nobody waits for theirs.
//
// Every skill here is a SHAPE: a list of parts the engine strikes with (World.shapePart): a line, a cone, a ring or a
// bolt, each turned from the aim (`turn`, radians), started from the hero or from the cursor's spot (`from: 'aim'`),
// set ahead or aside (metres), delayed (seconds) and given a share of the skill's damage. So the shapes differ: a
// cross, a row of pillars, a triangle, a fan, a closing ring, a broadside. `move` names the hero's own animation for
// it where the class has one that fits; otherwise the first part's kind chooses (a line, a ring, a cone, a bolt).
//
// They take no skill points: the first grows with Q's rank, the second with W's, the third with the ultimate's
// (`rankOf`). The three are the same size for every subclass (the same damage and cooldowns, in different shapes), so
// they raise everyone alike. TO DO: the benches (test/bench-dps.mjs, test/boss-cp.mjs) press only Q W E R; they should
// play the book too, and the class power tables be measured again with it.

export const BOOK_SLOTS = ['b1', 'b2', 'b3'];
export const BOOK_LEVELS = { b1: 30, b2: 30, b3: 30 }; // (1.91) all three with the subclass, at the Second Job (they came at 26, 46 and 66)

const d1 = (s, lvl) => 1.5 * s.ad + 20 + 6 * lvl;
const d2 = (s, lvl) => 2.1 * s.ad + 30 + 9 * lvl;
const d3 = (s, lvl) => 3.0 * s.ad + 45 + 12 * lvl;
const TAU = Math.PI * 2;
/** n parts spread evenly round a circle (or across `arc` radians, centred on the aim). */
const spread = (n, part, arc = TAU) => Array.from({ length: n }, (_, i) => ({ ...part, turn: arc >= TAU - 1e-6 ? (i * TAU) / n : (i - (n - 1) / 2) * (arc / Math.max(1, n - 1)) }));
function skill(slot, o) { return { type: 'shape', unlock: BOOK_LEVELS[slot], rankOf: { b1: 'q', b2: 'w', b3: 'r' }[slot], dmg: { b1: d1, b2: d2, b3: d3 }[slot], book: true, ...o }; }
/** (1.36) A signature skill: a mechanic of its own (sim/signature.js) in that slot, with the slot's damage. */
// (1.42) `rule`: one sentence, at the end of its text, saying how it serves its kit's rule (skills-4-league-study.md)
const HEAVY_TEXT = (h) => `A heavy blow: you wind up for ${h.wind} s before it goes and recover for ${h.recover} s after. Any other skill pressed in the recovery cuts it short and hits 20% harder; your dash or blink (E) pressed in the wind-up calls the blow off and gives back most of its cooldown.`;
const RECOIL_TEXT = (m) => `It throws you ${m} m back, away from where you aim: aim behind you and it carries you forward.`;
const sig = (slot, kind, o) => ({ ...skill(slot, o), type: 'sig', sig: kind, desc: [o.desc, o.heavy ? HEAVY_TEXT(o.heavy) : '', o.recoil ? RECOIL_TEXT(o.recoil) : '', o.rule || ''].filter(Boolean).join(' ') });

export const BOOK = {
  // ---- the Warrior's paths
  berserker: {
    // (2.81.0) Ko Ko: "d skill is just a dash could be on e"; "perhaps we can stick to leaping as a skill that does dmg in an aoe": the leap is here now, and the ground is his running
    b1: sig('b1', 'comet', { name: 'Red Comet', icon: 'demon_leap', cd: 9, range: 12, radius: 5.4,
      rule: 'Blood: while you are Bloodied, every enemy under you gives back 3% of your health.',
      desc: 'Leap up to 12 m to where you aim and come down on all of it: everything within 5.4 m is struck and thrown into the air. Nothing touches you on the way. Press again within 2 seconds of landing and the crater erupts: everything within 8.5 m of it is struck again, half as hard, and thrown back.' }),
    b2: sig('b2', 'trance', { name: 'Blood Frenzy', icon: 'butchers_wheel', cd: 14, range: 9, radius: 5.2,
      rule: 'Blood: the frenzy takes you down into the red, where your other skills feed you. What it takes from you is a Blood Debt: Send Off pays it.',
      desc: "A blood frenzy for up to 6 seconds, woken with a roar that strikes everything within 4.6 m: every blow you land costs 2% of your health (never below 12%) and is a stack, up to 12. Press again to end it with Reaver's Fall: you leap up to 9 m to where you aim and come down on everything within 5.2 m, 20% harder for each stack, and a quarter of the health the frenzy took comes back for each enemy struck. Left to run out, it falls where you stand." }),
    b3: sig('b3', 'kick', { name: 'Send Off', heavy: { wind: 0.4, recover: 0.45, mult: 1.5 }, recoil: 3.5, icon: 'red_comet', cd: 18, range: 9,
      rule: 'Blood: while you are Bloodied, every crash gives back 3% of your health. Blood Debt: for 10 seconds after Blood Frenzy, this kick is 1.5% harder for each 1% of your health the frenzy took (its cost and every blow that landed on you in it), up to +90%.',
      desc: 'Kick the enemy in front of you the way you aim. It flies 9 m: every enemy it crashes into is struck and thrown down for 1 second, and each crash hurts the one flying a quarter as much again. (A boss stands its ground: the blow goes down the lane instead.)' }),
  },
  bulwark: {
    b1: sig('b1', 'bounce', { name: 'Shield Toss', icon: 'shield_line', cd: 9, range: 18, // (1.74.17) Ko Ko: "needs to move much faster and with longer range" (12 m, and 20 m a second, before)
      rule: 'The wall: everything the shield strikes must look at you for 2 seconds.',
      desc: 'Throw your shield up to 18 m, fast. It strikes the first enemy it meets, leaps to as many as three more nearby (a fifth weaker each time), and flies back to your arm, striking everything in its way home once more.' }),
    b2: sig('b2', 'gather', { name: "Dawn's Call", icon: 'dawn_ring', cd: 14, range: 11,
      rule: 'The wall: everything it gathers must look at you for 3 seconds.',
      desc: 'Call the light down on a spot up to 11 m away. Half a second later everything within 6 m of it is struck and drawn to its middle, held for 0.8 seconds: a pack made into one target. (A boss is struck and stands.)' }),
    b3: sig('b3', 'brace', { name: 'Brace', icon: 'pillars_of_dawn', cd: 20, range: 7.5,
      rule: 'The wall: everything the shove strikes must look at you for 3 seconds.',
      desc: 'Set your shield the way you aim for up to 2.4 seconds. Every shot that reaches it is stopped, for you and everyone behind you, and so is every blow at you from that side; whatever reaches you from elsewhere is 40% less while it is up. Behind it, Q is a shove: up to three, each further than the last, a quarter harder for each thing the shield stopped (up to eight), and the third throws them back and ends it. Press again (or wait) for one great shove at once.' }),
  },
  // (2.15.4) Ko Ko: "z skill is also way too long cd for samurai for what it does. can replace the f skill with the z skill
  // as it isn't great, then please make another skill worthy of the 60 second cooldown for z. i think skill pair
  // severance is lacking luster anyways, i think the quiet sheath is already a good enough skill pair". Quiet Sheath is
  // on F now (Sheathed Cut is gone), and Z is Hundred Moons, a minute's wait for a storm of cuts.
  samurai: {
    b1: sig('b1', 'anchor', { name: 'Waiting Blade', icon: 'paired_crescents', cd: 9, range: 12,
      rule: 'Iaijutsu: a cut to the blade that finds someone readies Iai Slash at once. Afterimage: a still image of you stays where the cut to the blade began for 5 seconds; your next skill that strikes is cut again by the image, from where it stands, through everything between, for half as much.',
      desc: 'Throw your short blade into the ground up to 12 m away: a small cut where it lands. For 4 seconds, press again: you are at the blade in one cut, everything between struck in full, and the ground round the blade bursts.' }),
    b2: sig('b2', 'wounds', { name: 'Quiet Sheath', icon: 'falling_petals', cd: 12, range: 0, radius: 20,
      rule: 'Iaijutsu: if any wound opens, Iai Slash is ready again at once.',
      desc: 'Once you know this, every cut of yours leaves an Open Wound on what it strikes (up to five on one enemy, lasting 8 seconds). Wounds do nothing by themselves. Press, and half a second later the blade is home: every wound within 20 m opens at once, and an enemy carrying five is stunned for 1.2 seconds. With no wounded enemy within 20 m it does not cast. The lower a foe\'s health (not a boss\'s), the deeper its wounds open: up to 2.5 times at the last sliver.' }),
    b3: sig('b3', 'moons', { name: 'Hundred Moons', icon: 'thread_the_needle', cd: 60, range: 0, radius: 9,
      rule: 'Iaijutsu: as the blade goes home Iai Slash is ready again, and every Open Wound in reach opens with it.',
      desc: 'Vanish into the cut: for 1.2 seconds nothing can touch you while crescents of steel cross everything within 9 m eight times over. The last cut sheathes the blade: everything still standing is stunned for 1 second (a boss staggers), and every wound of yours in reach opens at once. With no enemy within 9 m it does not cast.' }),
  },

  // ---- the Archer's paths
  sharpshooter: {
    // (28 Dec) her dragon is always there now (sim/dragonkit.js); D is the order she gives it. It was Circling Wyrm: a small wyrm for 6 seconds in 10
    b1: sig('b1', 'hound', { name: 'Strafing Fire', icon: 'split_arrow', cd: 8, range: 18,
      rule: 'Hunger: everything your dragon strikes feeds it. When it is full, press R and it grows to its full size (Dragonsight).',
      desc: 'Your dragon flies with you. It circles whatever you struck last, bites it and everything within 3 m twice a second (12% harder for each Wyrmmark on them), and every third bite leaves a Wyrmmark. Press this and it flies 18 m the way you aim, breathing fire: everything on its path, 4.6 m wide, is burned and takes a Wyrmmark. Then it goes for the last one it burned.' }),
    b2: sig('b2', 'skyfall', { name: 'Skyfall', icon: 'flare', cd: 12, range: 16,
      rule: 'Steady Breath: breathe first and the arrow lands at once and crits (the breath is spent).',
      desc: 'Loose an arrow into the sky. A moment later it lands where you aimed (up to 16 m), 4 m wide: whoever stands in its bullseye takes double and is pinned for 0.8 seconds. Then it breaks into a rain of six arrows round it, each striking what is under it for a third as much.' }),
    b3: sig('b3', 'draw', { name: 'Long Draw', icon: 'dragons_tooth', cd: 20, range: 26,
      rule: 'Wyrmmarks: 12% harder for each one on what it strikes, and it leaves them there.',
      desc: 'Draw the bow and hold it on your cursor: while it is drawn you loose a quick arrow at it five times a second (through three enemies), and you can walk, slowly. Over 2 seconds its reach grows from 10 m to 26 m. Press again to loose the great shot, through everything on the line, up to more than three times as hard (at the full draw, a sure crit); left drawn, it goes by itself after 3.5 seconds. The bow throws you back as it looses, 1.5 m to 6 m by the draw: aim behind you and it carries you forward.' }),
  },
  windrunner: {
    // (2.37.0) Ko Ko, 24 Dec: "windrunner skill that leaves a wind trail to slow enemies very underwhleming. so is his skill that buff his
    // next e". Slipstream (armed the next roll, a current on the ground) and Crosswind (a lane on the ground) were two of FOUR strips of
    // wind on the ground in one kit. The one is his body in the air now, the other a twister that takes them with it.
    b1: sig('b1', 'stream', { name: 'Kestrel', icon: 'feather_fan', cd: 12, range: 9,
      rule: 'The Gale: every arrow of it that strikes fills it.',
      desc: 'Leap up on the wind to where you aim (up to 9 m), out of reach of everything, loosing ten arrows at the enemies below. You land in a burst of air that throws everything within 4 m up off its feet.' }),
    b2: sig('b2', 'lane', { name: 'Crosswind', icon: 'crosswind', cd: 13, range: 14,
      rule: 'The Gale: every enemy the twister cuts fills it.',
      desc: 'A twister 14 m the way you aim. It lifts what it meets off the ground and whirls it round, cutting it all the way, then bursts and flings everything out. Enemies too heavy to lift hold it where they stand for a moment, and are cut the more.' }),
    b3: sig('b3', 'gyre', { name: 'Turning Wind', icon: 'turning_wind', cd: 20, range: 13,
      rule: 'The Gale: every shot it turns back fills it.',
      desc: 'A turning wind 5 m round, on a spot up to 13 m away, for 4.5 seconds. Every enemy shot that enters it is turned back on whoever loosed it; enemies in it are cut and slowed by 30%.' }),
  },
  grovekeeper: {
    b1: sig('b1', 'totem', { name: 'Heartwood', icon: 'thornline', cd: 14, range: 12,
      rule: 'Your spirits: those in its reach shoot faster and are mended with the heroes.',
      desc: 'Plant a sapling up to 12 m away. For 8 seconds, every second, it mends every hero within 6 m by 2.5% of their health and lashes every enemy there; its roots hold each enemy fast for 1.2 seconds, once.' }),
    b2: sig('b2', 'lifegift', { name: 'Sap Gift', icon: 'briar_ring', cd: 13, range: 12,
      rule: 'Your spirits: those within 5 m of you are mended by 30%.',
      desc: 'The briars round you lash everything within 5 m. And the ally nearest where you aim (within 12 m) is given 12% of your health, doubled: you pay for it yourself.' }),
    b3: sig('b3', 'uproot', { name: 'Uproot', icon: 'antlers', cd: 20, range: 14,
      rule: 'Your spirits: it is how the grove moves with the fight. Each is mended by a quarter as it lands.',
      desc: 'Every spirit you have planted tears itself up, leaps to where you aim (up to 14 m) and roots again: each strikes everything within 3.2 m of where it lands, so four spirits landing together strike four times.' }),
  },
  // ---- the Rogue's paths
  assassin: {
    b1: sig('b1', 'hush', { name: 'Hush', icon: 'scissor', cd: 11, range: 12, radius: 5,
      rule: 'Openings: everything in the dark is Exposed for as long as it is in it.',
      desc: 'Throw down the dark, up to 12 m to where you aim: everything within 5 m is struck, and whatever it was doing is cut short (1 second; a boss keeps its feet). It stays for 4.5 seconds. Enemies in it are slowed by 30%, and while you stand in it blows find you 40% less.' }),
    b2: sig('b2', 'phantom', { name: 'There and Back', icon: 'there_and_back', cd: 12, range: 7,
      rule: 'Openings: everything the phantom passes is Exposed for 4 seconds.',
      desc: 'Dash 7 m through everything in your way. A moment later your phantom runs from where you began to wherever you are by then: everything between is cut again and stunned for 1 second. Step aside after the dash and it sweeps a new line. Slip (Assassin): for 0.45 s as you blink, no blow reaches you.' }),
    b3: sig('b3', 'xmark', { name: "Death's Cross", icon: 'black_blossom', cd: 20, range: 9,
      rule: 'Openings: an Exposed enemy dies to it from 35% of its health.',
      desc: 'Mark the ground with an X (two cuts, 9 m long) that falls after half a second. An enemy below a quarter of its health dies to it (a boss takes half as much again). If it kills, it is ready again at once.' }),
  },
  shadowdancer: {
    b1: sig('b1', 'returning', { name: 'Hanging Blades', icon: 'kunai_fan', cd: 9, range: 7.5,
      rule: 'Your shadow: it throws a fan of its own, at half strength, and they all come home to you.',
      desc: 'Five blades fly out in a fan, 7.5 m, hang in the air for a moment, then come home to you wherever you have gone. Each blade cuts on its own, on the way out and harder on the way back: far off one may find an enemy, up close all five do.' }),
    b2: sig('b2', 'crescent', { name: 'Moon Arc', icon: 'moon_arc', cd: 11, range: 11,
      rule: 'Your shadow: it throws a crescent of its own, bowed the other way, so the two cross.',
      desc: 'A crescent of moonlight thrown on a curve to where you aim (up to 11 m), cutting everything along its arc and bursting where it lands. It bows to the other side each time.' }),
    b3: sig('b3', 'eclipse', { name: 'Eclipse', icon: 'eight_directions', cd: 16, range: 14,
      rule: 'Your shadows: every one standing is spent. Step to make them, fight from them, then call them in.',
      desc: 'Call your shadows in. Each one rushes from where it stands through the enemy you aim at, cutting everything on the way (75% each), and is gone. With three, they meet in a burst (125%, 4.5 m) that stuns for 0.8 seconds. Nothing can touch you while they run (0.7 seconds). With no shadow standing, the one at your feet goes.' }),
  },
  corsair: {
    b1: sig('b1', 'coin', { name: 'Coin Toss', icon: 'coin_toss', cd: 9, range: 10,
      rule: 'Luck: shoot the coin and Loaded Dice comes back 3 seconds sooner.',
      desc: 'Toss a coin into the air where you aim, up to 10 m. For 3 seconds your next Q goes to the coin and rings off it to every enemy within 9 m of it (seven at most), always a critical hit; the coin\'s own blow lands with it. Heads, and it rings twice. Tails, and the coin is back in half the time. The harder the Q, the harder it rings: the blunderbuss is worth the wait.' }),
    b2: sig('b2', 'chain', { name: 'Chain Shot', recoil: 4.5, icon: 'chain_shot', cd: 13, range: 13,
      rule: 'Luck: a chain that binds brings Loaded Dice back 3 seconds sooner.',
      desc: 'Two balls on a chain, 13 m. The first enemy struck and up to four more within 6 m of it are chained together for 5 seconds and slowed by 30%: of whatever one of them takes, the others each take 35% too. If one of them dies, the rest are dragged down for 1 second.' }),
    b3: sig('b3', 'double', { name: 'Double or Nothing', icon: 'double_nothing', cd: 20, range: 0,
      rule: 'Luck: a die is thrown for it, and only a one turns it down.',
      desc: 'For 6 seconds, the next skill you use is cast a second time, free, a moment after the first. Unless the die shows a one: then it is cast only once, and comes back in half the time.' }),
  },
  // ---- the Mage's paths
  pyromancer: {
    b1: sig('b1', 'mine', { name: 'Cinder Chain', icon: 'flame_pillars', cd: 9, range: 12,
      rule: 'Burns: every cinder sets 2 on all it catches.',
      desc: 'Lay four cinders in a row away from you, 3 m apart. The first enemy to step on one sets it off, 2.6 m round, and each one that goes off lights the next. Any left after 8 seconds go off by themselves.' }),
    b2: sig('b2', 'backdraft', { name: 'Backdraft', icon: 'cinder_bloom', cd: 14, range: 14,
      rule: 'Burns: 2 on everything it catches, and 1 more for each fire it drew.',
      desc: 'Call every fire you have on the ground to one spot up to 14 m away: burning ground, cinders not yet set off, a Sun Wheel still rolling. Half a second later it all goes up there, 4.2 m round: a third harder and a tenth wider for each fire that came (up to six).' }),
    b3: sig('b3', 'wheel', { name: 'Sun Wheel', heavy: { wind: 0.5, recover: 0.4, mult: 1.4 }, recoil: 3, icon: 'sun_wheel', cd: 20, range: 14,
      rule: 'Burns: 1 for every beat it rolls over an enemy, 2 more from its burst.',
      desc: 'A wheel of fire rolls 14 m the way you aim, burning what it rolls over, and bursts at the end of its road. Press again to burst it where it is.' }),
  },
  frostbinder: {
    b1: sig('b1', 'freeze', { name: 'Deep Freeze', icon: 'icicle_volley', cd: 12, range: 14,
      rule: 'Hoarfrost: it is spent to make the ice, 0.4 seconds longer for each one on the enemy.',
      desc: 'Freeze the enemy nearest where you aim into a block of ice for 1.4 seconds or more (a boss is only encased for half as long, and fights on). While it stands, each of your hits on it glances off into the nearest other enemy for half, and the ice keeps half of all it takes. When it breaks, everything within 4.4 m takes what it kept (never more than a fifth of its health). The same enemy cannot be frozen again for 8 seconds.' }),
    b2: sig('b2', 'brand', { name: 'Rime Brand', icon: 'frozen_cross', cd: 13, range: 13,
      rule: 'Hoarfrost: 1 from the brand, 2 more from its burst.',
      desc: 'Icicles stand in a ring 3.6 m round, up to 13 m away, and fly into each other: where they meet, everything in the circle is hit, slowed by 40% and branded with rime for 6 seconds. Your next hit on a branded enemy shatters its brand: a burst of ice 3.2 m round it, and everything caught is frozen for 1.2 seconds.' }),
    b3: sig('b3', 'plough', { name: 'Glacier', heavy: { wind: 0.5, recover: 0.45, mult: 1.4 }, icon: 'glacier_wall', cd: 20, range: 12,
      rule: "Hoarfrost: 1 from the wall's touch, 2 more where it shatters.",
      desc: 'A wall of ice 7 m wide slides 12 m away from you, carrying everything in front of it. Where it stops it shatters: what it carried, and whatever stands there, is hit again and frozen for 1.5 seconds. (A boss is too heavy to carry: the ice breaks over it.)' }),
  },
  leymage: {
    b1: sig('b1', 'circle2', { name: 'Second Circle', icon: 'second_circle', cd: 12, range: 14,
      rule: 'The Circle: stand in either and you are in your Ley Circle.',
      desc: 'A second, smaller circle (3 m) on a spot up to 14 m away, for 8 seconds. A line of ley runs between your two circles and burns what stands on it twice a second. With no first circle drawn, the line runs from the circle to you, and moves as you move.' }),
    b2: sig('b2', 'tether', { name: 'Ley Tether', icon: 'trine', cd: 14, range: 13,
      rule: 'Resonance: cast from inside your Ley Circle, it builds one for each enemy bound.',
      desc: 'Bind the enemy nearest where you aim (up to 13 m) to the enemy nearest it (within 9 m) with a ley line: both are struck, pulled into each other and held for 1 second, and where they meet the ground bursts, 3 m round. An enemy with no one near is struck and held for 1.5 seconds. (A boss is not moved: the other is pulled to it.)' }),
    // (2.34.0) Undertow (it was Ley Walk). Ko Ko, 24 Dec 2026: "she should sink into another dimension while the skill is
    // held, and come out dealing massive damage". Held now, and the Breach grows with the time under (SIG.leywalk).
    b3: sig('b3', 'leywalk', { name: 'Undertow', icon: 'convergence', cd: 20, range: 0, radius: 4.8,
      rule: 'The Circle: breach inside it and the tear is a third wider and harder.',
      desc: 'Hold to sink under the world: for up to 3 seconds nothing can touch you, you move much faster, and you pass under trees, rocks and walls. Let go to breach: the ground tears open where you come up. The longer you stayed under, the bigger the breach: from 4.8 m wide at a touch to 7.2 m and six times as hard after the full 3 seconds. You cast nothing while under. A quick tap stays under; press again to come up.' }),
  },
  ...on(M_BOOK), // (the Mender: menderpaths.js, only while it is open)
};

// ---- (1.44) Chains: a skill that flows into another. Ko Ko, 9 December 2026: "I would also like skills that chain
// into another skill, with fluidity". Pressed within 3 seconds of the first, the second goes off at once (it cuts
// through the first's pause and recovery, and skips its own wind-up). (2.56.0) Nothing more: it no longer comes back sooner, and no tooltip asks for it.
export const LINKS = {
  berserker: [['b1', 'b3'], ['b2', 'b1']], // Red Road into Send Off; Blood Frenzy into Red Road
  bulwark: [['b2', 'b1'], ['b1', 'b3']], // Dawn's Call into Shield Toss; Shield Toss into Brace
  samurai: [['b1', 'b2'], ['b2', 'b3']], // Waiting Blade into Sheathed Cut into Quiet Sheath
  sharpshooter: [['b1', 'b2'], ['b2', 'b3']], // Strafing Fire into Skyfall into Long Draw
  windrunner: [['b3', 'b2'], ['b2', 'b1']], // Turning Wind into Crosswind into Slipstream
  grovekeeper: [['b1', 'b3'], ['b3', 'b2']], // Heartwood into Uproot into Sap Gift
  assassin: [['b1', 'b2'], ['b2', 'b3']], // Hush into There and Back into Death's Cross
  shadowdancer: [['b1', 'b3'], ['b3', 'b2']], // Hanging Blades into Eclipse into Moon Arc
  corsair: [['b1', 'b2'], ['b3', 'b1']], // Coin Toss into Chain Shot; Double or Nothing into Coin Toss
  pyromancer: [['b1', 'b2'], ['b3', 'b2']], // Cinder Chain into Backdraft; Sun Wheel into Backdraft
  frostbinder: [['b2', 'b3'], ['b1', 'b2']], // Rime Brand into Glacier; Deep Freeze into Rime Brand
  leymage: [['b1', 'b2'], ['b2', 'b3']], // Second Circle into Ley Tether into Undertow
  ...on(M_LINKS), // (the Mender: menderpaths.js, only while it is open)
};
for (const [spec, list] of Object.entries(LINKS)) for (const [from, to] of list) {
  const A = BOOK[spec][from], B = BOOK[spec][to];
  B.linkFrom = [...(B.linkFrom || []), from];
  A.linkTo = [...(A.linkTo || []), to];
}

// ---- (1.35) Three passives of its own for every subclass, from levels 32, 52 and 72: always on, nothing to press.
// Ko Ko, 9 December 2026: "need 3 more skills each sub-class (can be passives if hard to think of) to make the UI
// complete". They sit on the bar's upper row beside Q W E R.
export const PASSIVE_SLOTS = ['p1', 'p2', 'p3'];
export const PASSIVE_LEVELS = { p1: 32, p2: 52, p3: 72 };
const pc = (x) => Math.round(x * 100);
const KIND = {
  might: (x) => ({ icon: 'passive_might', apply: (m) => { m.bookPct = (m.bookPct || 0) + x; }, text: `Every hit you deal is ${pc(x)}% harder.` }),
  keen: (x) => ({ icon: 'passive_keen', apply: (m) => { m.critMult += x; }, text: `Your critical hits deal a further ${pc(x)}% damage.` }),
  swift: (n) => ({ icon: 'passive_swift', apply: (m) => { m.haste += n; }, text: `${Math.round(n) / 10}% more chance that a skill has no cooldown.` }),
  flurry: (x) => ({ icon: 'passive_flurry', apply: (m) => { m.asMult *= 1 + x; }, text: `You attack ${pc(x)}% faster.` }),
  heart: (x) => ({ icon: 'passive_heart', apply: (m) => { m.bookPct = (m.bookPct || 0) + x; }, text: `Every hit you deal is ${pc(x)}% harder.` }), // the last page's: might again, with its own picture
};
const PASSIVES = {
  berserker: [['Red Mist', 'might', 0.06], ['Bloodlust', 'flurry', 0.1], ['No Mercy', 'heart', 0.08]],
  bulwark: [['Oathkeeper', 'might', 0.06], ['Steady Hand', 'swift', 10], ["Dawn's Weight", 'keen', 0.2]],
  samurai: [['Stillness', 'keen', 0.2], ['Flowing Water', 'swift', 10], ['One Cut', 'heart', 0.08]],
  sharpshooter: [["Hunter's Eye", 'keen', 0.2], ['Measured Breath', 'swift', 10], ["Dragon's Blood", 'heart', 0.08]],
  windrunner: [['Fleet Fingers', 'flurry', 0.1], ['Tailwind', 'swift', 10], ['Gale Heart', 'heart', 0.08]],
  grovekeeper: [['Deep Roots', 'might', 0.06], ['Green Patience', 'swift', 10], ['Old Growth', 'keen', 0.2]],
  assassin: [['Keen Edge', 'keen', 0.2], ['Quick Hands', 'flurry', 0.1], ['Coup de Grace', 'heart', 0.08]],
  shadowdancer: [['Twin Shadows', 'might', 0.06], ['Light Feet', 'swift', 10], ['Moonlit Edge', 'keen', 0.2]],
  corsair: [['Sea Legs', 'swift', 10], ['Loaded Barrels', 'might', 0.06], ["Gambler's Nerve", 'keen', 0.2]],
  pyromancer: [['Kindling', 'might', 0.06], ['Fever', 'swift', 10], ['Phoenix Heart', 'heart', 0.08]],
  frostbinder: [['Cold Focus', 'keen', 0.2], ['Rime', 'swift', 10], ["Winter's Heart", 'heart', 0.08]],
  leymage: [['Attunement', 'swift', 10], ['Clear Sight', 'keen', 0.2], ['Ley Heart', 'heart', 0.08]],
};
// (1.57) Ko Ko, 9 December 2026: "bloodlust: 10% atk speed is too small to take up a full passive slot. Make sure every
// passive is unique and as meaningful as a full active skill (add unique chain effects)." The first of them rebuilt
// (a rule of its own, after the on-death spread and kill-chain entries of his skill atlas, ranks 68 and 144): the
// numbers are in sim/chains.js LUST. The other eleven subclasses' passives follow (docs/design/skills-7-atlas-picks.md).
export const RULE_PASSIVES = {
  corsair: { p1: { name: 'Loaded', icon: 'pv_corsair_p1', apply: (m, f = 1) => { m.pRule = 'corsair'; m.pRuleLv = f; }, desc: `Every ${RULES.corsair.every === 4 ? 'fourth' : RULES.corsair.every + 'th'} skill hit is Loaded: ${Math.round(RULES.corsair.more * 100)}% harder, and it skips on to the nearest other enemy within ${RULES.corsair.reach} m for ${Math.round(RULES.corsair.skip * 100)}% of the hit. Both are slowed by ${Math.round(RULES.corsair.slow * 100)}% for ${RULES.corsair.secs} seconds. Count your shots.` } },
  pyromancer: { p2: { name: 'Living Ember', icon: 'pv_pyromancer_p2', apply: (m, f = 1) => { m.pRule = 'pyromancer'; m.pRuleLv = f; }, desc: `When a burning enemy dies, half its burns pass to the nearest enemy within ${RULES.pyromancer.reach} m. A fire you start does not go out with what it burned: it moves on, already hot enough for your chain reactions.` } },
  frostbinder: { p2: { name: 'Brittle', icon: 'pv_frostbinder_p2', apply: (m, f = 1) => { m.pRule = 'frostbinder'; m.pRuleLv = f; }, desc: `A skill striking an enemy held in ice, or with ${RULES.frostbinder.frost} or more Hoarfrost, staggers it for ${RULES.frostbinder.stun} seconds (once every ${RULES.frostbinder.icd} seconds an enemy; a boss loses posture instead). What is cold enough cannot answer.` } },
  leymage: { p1: { name: 'Twin Quarry', icon: 'pv_leymage_p1', apply: (m, f = 1) => { m.pRule = 'leymage'; m.pRuleLv = f; }, desc: `A skill striking an enemy that bears your Ley Mark copies ${Math.round(RULES.leymage.share * 100)}% of the hit to every other marked enemy within ${RULES.leymage.reach} m (once a skill each second). Mark many with the Lance, then strike one.` } },
  sharpshooter: { p2: { name: 'Patient Needles', icon: 'pv_sharpshooter_p2', apply: (m, f = 1) => { m.pRule = 'sharpshooter'; m.pRuleLv = f; }, desc: `Each skill hit in a row on the same enemy is ${Math.round(RULES.sharpshooter.per * 100)}% harder than the last, up to ${Math.round(RULES.sharpshooter.per * RULES.sharpshooter.max * 100)}%. Striking another enemy starts the count over. One quarry at a time.` } },
  grovekeeper: { p2: { name: 'Fallen Bloom', icon: 'pv_grovekeeper_p2', apply: (m, f = 1) => { m.pRule = 'grovekeeper'; m.pRuleLv = f; }, desc: `Where an enemy you kill falls, a bloom opens: every other enemy within ${RULES.grovekeeper.radius} m is slowed by ${Math.round(RULES.grovekeeper.slow * 100)}% for ${RULES.grovekeeper.secs} seconds, and you are mended ${Math.round(RULES.grovekeeper.heal * 100)}% of your health. Each one that falls makes the next easier.` } },
  assassin: { p2: { name: 'Debt', icon: 'pv_assassin_p2', apply: (m, f = 1) => { m.pRule = 'assassin'; m.pRuleLv = f; }, desc: `A skill of yours opens a Debt on what it strikes: for ${RULES.assassin.secs} seconds, ${Math.round(RULES.assassin.share * 100)}% of everything you deal to it is written down, and paid in one blow when the time is up. Open it, then spend everything you have.` } },
  shadowdancer: { p2: { name: 'Ring of Blades', icon: 'pv_shadowdancer_p2', apply: (m, f = 1) => { m.pRule = 'shadowdancer'; m.pRuleLv = f; }, desc: `Every ${RULES.shadowdancer.hits} skill hits, blades sweep ${RULES.shadowdancer.radius} m round you: everything caught is slowed by ${Math.round(RULES.shadowdancer.slow * 100)}% for ${RULES.shadowdancer.secs} seconds, and Hanging Blades comes back ${RULES.shadowdancer.back} second sooner for each enemy caught (up to ${RULES.shadowdancer.most}).` } },
  windrunner: { p1: { name: 'Running Draw', icon: 'pv_windrunner_p1', apply: (m, f = 1) => { m.pRule = 'windrunner'; m.pRuleLv = f; m.asMult *= 1 + 0.1 * f; }, desc: `You attack 10% faster (as Fleet Fingers did). Every ${RULES.windrunner.run} m you run loads a charge, up to ${RULES.windrunner.max}. Your next skill to land spends them: ${Math.round(RULES.windrunner.per * 100)}% harder for each, and Evasive Roll comes back ${RULES.windrunner.roll} seconds sooner for each. Run, roll, loose.` } },
  samurai: { p2: { name: 'Flowing Water', icon: 'pv_samurai_p2', apply: (m, f = 1) => { m.pRule = 'samurai'; m.pRuleLv = f; }, desc: `Land three different skills in a row, each within ${RULES.samurai.window} seconds of the last, and the third strikes again a beat later for ${Math.round(RULES.samurai.share * 100)}%. The same skill twice starts the count over: never the same cut twice.` } },
  bulwark: { p2: { name: 'Oathline', icon: 'pv_bulwark_p2', apply: (m, f = 1) => { m.pRule = 'bulwark'; m.pRuleLv = f; }, desc: `When a skill of yours strikes an enemy you have taunted, the nearest other enemy within ${RULES.bulwark.reach} m is dragged to it and taunted too (every ${RULES.bulwark.icd} seconds; bosses hold their ground). Where one stands, the rest are brought.` } },
  berserker: { p2: { name: 'Bloodlust', icon: 'pv_berserker_p2', apply: (m, f = 1) => { m.pBloodlust = f; }, desc: `A kill quickens you: ${Math.round(LUST.as * 100)}% faster attacks for ${LUST.lasts} seconds, up to ${LUST.max} times over (each kill starts the count again). Chain: the blood leaps from the fallen to the nearest enemy within ${LUST.reach} m, for ${Math.round(LUST.leap * 100)}% of the blow that killed.` } },
};
// (1.62) The other twenty-four: every passive of every subclass now has a rule of its own (sim/chains.js PR).
const pr = (name) => (m, f = 1) => { (m.pr || (m.pr = {}))[name] = f; }; // (skills rework) f: its level's share of its strength
const pct = (x) => Math.round(x * 1000) / 10;
const MORE_PASSIVES = {
  berserker: {
    p1: { name: 'Red Mist', icon: 'pv_berserker_p1', apply: pr('redMist'), desc: `The less health you have, the harder you hit: 1% for every ${PR.redMist.per}% of your health that is missing, up to ${pct(PR.redMist.max)}%. Under the Crimson Oath you are always in it.` },
    p3: { name: 'No Mercy', icon: 'pv_berserker_p3', apply: pr('noMercy'), desc: `An enemy your Rend has Gashed takes ${pct(PR.noMercy.amp)}% more from you, and when one dies Rend is ready again at once. Mark it, then give it nothing.` },
  },
  bulwark: {
    p1: { name: 'Oathkeeper', icon: 'pv_bulwark_p1', apply: pr('resolve'), desc: `Each skill that strikes an enemy you have taunted gives you Resolve for ${PR.resolve.lasts} seconds, up to ${PR.resolve.max}: for each, you hit ${pct(PR.resolve.per)}% harder and take ${pct(PR.resolve.per)}% less. Hold their eyes and you grow harder to move.` },
    p3: { name: "Dawn's Weight", icon: 'pv_bulwark_p3', apply: pr('bastion'), desc: `Half of what your armour turns aside is stored in your shield (it is full at ${pct(PR.bastion.cap)}% of your health). Your next skill lets it go: up to ${pct(PR.bastion.most)}% harder. Your critical hits also deal a further ${pct(PR.bastion.crit)}% damage.` },
  },
  samurai: {
    p1: { name: 'Stillness', icon: 'pv_samurai_p1', apply: pr('stillness'), desc: `Your critical hits on an enemy carrying ${PR.stillness.wounds === 5 ? 'five' : PR.stillness.wounds} Open Wounds deal a further ${pct(PR.stillness.crit)}% damage. Quiet Sheath closes them and you begin again: hold, or spend.` },
    p3: { name: 'One Cut', icon: 'pv_samurai_p3', apply: pr('oneCut'), desc: `Each of your other skills still coming back makes a skill ${pct(PR.oneCut.per)}% harder, up to ${pct(PR.oneCut.per * PR.oneCut.max)}%. Empty the scabbard before you fill it again.` },
  },
  windrunner: {
    p2: { name: 'Tailwind', icon: 'pv_windrunner_p2', apply: pr('tailwind'), desc: `Headwind takes ${PR.tailwind.back} seconds off your other cooldowns for each enemy it blows through (up to ${PR.tailwind.most}). The wind you send out comes back to you.` },
    p3: { name: 'Gale Heart', icon: 'pv_windrunner_p3', apply: pr('galeHeart'), desc: `Every ${PR.galeHeart.every === 5 ? 'fifth' : PR.galeHeart.every + 'th'} arrow you loose (basic attacks, Barrage and Hurricane's too) is a gale arrow: ${pct(PR.galeHeart.more)}% harder, and what it strikes is Windswept. Your bow lays the mark without Headwind.` },
  },
  assassin: {
    p1: { name: 'Keen Edge', icon: 'pv_assassin_p1', apply: pr('keenEdge'), desc: `Your critical hits deal a further ${pct(PR.keenEdge.base)}% damage, and ${pct(PR.keenEdge.base + PR.keenEdge.crit)}% on an enemy with no other enemy within ${PR.keenEdge.alone} m of it. Alone, it has no one to hide behind.` },
    p3: { name: 'Coup de Grace', icon: 'pv_assassin_p3', apply: pr('coup'), desc: `An enemy below ${pct(PR.coup.below)}% of its health takes ${pct(PR.coup.amp)}% more from you, and each kill takes ${PR.coup.back} seconds off Hush, There and Back and Death's Cross. The end comes quickly.` },
  },
  shadowdancer: {
    p1: { name: 'Twin Shadows', icon: 'pv_shadowdancer_p1', apply: pr('twinShadows'), desc: `An enemy within ${PR.twinShadows.reach} m of a shadow of yours takes ${pct(PR.twinShadows.amp)}% more from you. Throw your shadow onto what you mean to kill.` },
    p3: { name: 'Moonlit Edge', icon: 'pv_shadowdancer_p3', apply: pr('moonlit'), desc: `Your critical hits on a Bladed enemy (one Hanging Blades has cut in the last 5 seconds) deal a further ${pct(PR.moonlit.crit)}% damage.` },
  },
  corsair: {
    p2: { name: 'Loaded Barrels', icon: 'pv_corsair_p2', apply: pr('barrels'), desc: `While Loaded Dice's luck is on you, every hit you deal is ${pct(PR.barrels.amp)}% harder, whatever the dice showed. Roll first, then shoot.` },
    p3: { name: "Gambler's Nerve", icon: 'pv_corsair_p3', apply: pr('nerve'), desc: `Each critical hit in a row deals a further ${pct(PR.nerve.per)}% critical damage than the last, up to ${pct(PR.nerve.per * PR.nerve.max)}%. A hit that does not crit starts the streak over. Ride it.` },
  },
  pyromancer: {
    p1: { name: 'Kindling', icon: 'pv_pyromancer_p1', apply: pr('kindling'), desc: `Your blows strike an enemy ${pct(PR.kindling.per)}% harder for each burn on it, up to ${PR.kindling.max} burns (the burns themselves are as they were). Build the fire, then feed it.` },
    p3: { name: 'Phoenix Heart', icon: 'pv_pyromancer_p3', apply: pr('phoenix'), desc: `Each chain reaction you set off stokes you for ${PR.phoenix.lasts} seconds, up to ${PR.phoenix.max} times: ${pct(PR.phoenix.per)}% harder hits for each. The fire you spread comes back as heat.` },
  },
  frostbinder: {
    p1: { name: 'Cold Focus', icon: 'pv_frostbinder_p1', apply: pr('coldFocus'), desc: `Once every ${PR.coldFocus.icd} seconds, a skill that strikes an enemy with ${PR.coldFocus.frost} or more Hoarfrost is a sure critical hit, ${pct(PR.coldFocus.more)}% harder. Let the cold settle, then choose the shot.` },
    p3: { name: "Winter's Heart", icon: 'pv_frostbinder_p3', apply: pr('winter'), desc: `The cold round you lays 1 Hoarfrost on every enemy within ${PR.winter.reach} m every ${PR.winter.every} seconds, and an enemy with Hoarfrost on it takes ${pct(PR.winter.amp)}% more from you. Whatever comes close is already cold.` },
  },
  leymage: {
    p2: { name: 'Clear Sight', icon: 'pv_leymage_p2', apply: pr('clearSight'), desc: `The longer your Ley Mark has stood on an enemy, the more it gives: ${pct(PR.clearSight.per)}% more for each second, up to ${pct(PR.clearSight.max)}% (on top of the mark's own). Keep the Lance on it and the mark never lapses.` },
    p3: { name: 'Ley Heart', icon: 'pv_leymage_p3', apply: pr('leyHeart'), desc: `An enemy standing in your Ley Circle takes ${pct(PR.leyHeart.amp)}% more from everything you do. Draw the circle where the fight will be.` },
  },
  sharpshooter: {
    p1: { name: "Hunter's Eye", icon: 'pv_sharpshooter_p1', apply: pr('huntersEye'), desc: `Your critical hits on an enemy within your dragon\'s reach deal a further ${pct(PR.huntersEye.crit)}% damage. It shows you where to shoot.` },
    p3: { name: "Dragon's Blood", icon: 'pv_sharpshooter_p3', apply: pr('dragonBlood'), desc: `Each bite of your dragon warms your blood for ${PR.dragonBlood.lasts} seconds, up to ${PR.dragonBlood.max} times: ${pct(PR.dragonBlood.per)}% harder hits for each. While it hunts, so do you.` },
  },
  grovekeeper: {
    p1: { name: 'Deep Roots', icon: 'pv_grovekeeper_p1', apply: pr('deepRoots'), desc: `Within ${PR.deepRoots.reach} m of one of your spirits, every hit you deal is ${pct(PR.deepRoots.amp)}% harder. Stand in your grove.` },
    p3: { name: 'Old Growth', icon: 'pv_grovekeeper_p3', apply: pr('oldGrowth'), desc: `Every ${PR.oldGrowth.every} seconds of a fight you grow: ${pct(PR.oldGrowth.per)}% harder hits, up to ${pct(PR.oldGrowth.per * PR.oldGrowth.max)}%. ${PR.oldGrowth.rest} seconds without striking anything and it is gone. The long fight is yours.` },
  },
  ...on(M_PASSIVES), // (the Mender: menderpaths.js, only while it is open)
};
for (const sp in M_PASSIVES) if (BOOK[sp]) PASSIVES[sp] = PASSIVE_SLOTS.map((k) => [M_PASSIVES[sp][k].name, 'might', 0]); // (the Mender's: each has a rule of its own, above)
for (const sp in MORE_PASSIVES) Object.assign(RULE_PASSIVES[sp] || (RULE_PASSIVES[sp] = {}), MORE_PASSIVES[sp]);
for (const [spec, list] of Object.entries(PASSIVES)) {
  list.forEach(([name, kind, x], i) => {
    const slot = PASSIVE_SLOTS[i], k = KIND[kind](x);
    const own = RULE_PASSIVES[spec] && RULE_PASSIVES[spec][slot];
    BOOK[spec][slot] = own ? { name: own.name, passive: true, book: true, bookPassive: true, ruled: true, unlock: PASSIVE_LEVELS[slot], cd: 0, icon: own.icon, apply: own.apply, desc: own.desc } : { name, passive: true, book: true, bookPassive: true, unlock: PASSIVE_LEVELS[slot], cd: 0, icon: k.icon, apply: k.apply, desc: `${k.text} A passive of your subclass: always on, nothing to press.` };
  });
}
