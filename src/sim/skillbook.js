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
export const BOOK_LEVELS = { b1: 26, b2: 46, b3: 66 };

const d1 = (s, lvl) => 1.5 * s.ad + 20 + 6 * lvl;
const d2 = (s, lvl) => 2.1 * s.ad + 30 + 9 * lvl;
const d3 = (s, lvl) => 3.0 * s.ad + 45 + 12 * lvl;
const TAU = Math.PI * 2;
/** n parts spread evenly round a circle (or across `arc` radians, centred on the aim). */
const spread = (n, part, arc = TAU) => Array.from({ length: n }, (_, i) => ({ ...part, turn: arc >= TAU - 1e-6 ? (i * TAU) / n : (i - (n - 1) / 2) * (arc / Math.max(1, n - 1)) }));
const skill = (slot, o) => ({ type: 'shape', unlock: BOOK_LEVELS[slot], rankOf: { b1: 'q', b2: 'w', b3: 'r' }[slot], dmg: { b1: d1, b2: d2, b3: d3 }[slot], book: true, ...o });

export const BOOK = {
  // ---- the Warrior's paths
  berserker: {
    b1: skill('b1', { name: 'Blood Cross', icon: 'blood_cross', cd: 9, range: 6, move: 'moonSpin',
      parts: spread(4, { kind: 'line', range: 6, width: 1.6, share: 0.6 }),
      desc: 'Two great cuts at right angles: four lines, each 6 m long, out from you like a cross.' }),
    b2: skill('b2', { name: "Butcher's Wheel", icon: 'butchers_wheel', cd: 13, range: 5, move: 'moonSpin',
      parts: [{ kind: 'cone', range: 5, angle: 2.2, share: 0.4 }, { kind: 'cone', range: 5, angle: 2.2, turn: 2.09, delay: 0.16, share: 0.4 }, { kind: 'cone', range: 5, angle: 2.2, turn: 4.19, delay: 0.32, share: 0.4 }],
      desc: 'Three wide cuts, one after another, turning a third of the way round each time: everything about you is cut, most of it twice.' }),
    b3: skill('b3', { name: 'Red Comet', icon: 'red_comet', cd: 20, range: 10, move: 'bladeStab',
      parts: [{ kind: 'ring', from: 'aim', radius: 3.5, share: 0.7 }, { kind: 'ring', from: 'aim', radius: 7, inner: 3.5, delay: 0.35, share: 0.5, slow: 0.4, slowDur: 2 }],
      desc: 'Hurl your fury at a spot up to 10 m away: it bursts within 3.5 m, then a second ring breaks outward to 7 m and slows what it catches by 40%.' }),
  },
  bulwark: {
    b1: skill('b1', { name: 'Shield Line', icon: 'shield_line', cd: 9, range: 5, move: 'iaiA',
      parts: [{ kind: 'line', range: 4.5, width: 5, slow: 0.45, slowDur: 2 }],
      desc: 'Drive forward behind your shield: a wall of force 5 m wide and 4.5 m deep hits and slows by 45% for 2 seconds.' }),
    b2: skill('b2', { name: 'Dawn Ring', icon: 'dawn_ring', cd: 14, range: 8, move: 'bladeStab',
      parts: [{ kind: 'ring', radius: 8, inner: 3 }],
      desc: 'Light breaks outward in a ring: it passes over what stands close to you and strikes everything between 3 and 8 m away.' }),
    b3: skill('b3', { name: 'Pillars of Dawn', icon: 'pillars_of_dawn', cd: 20, range: 13, move: 'bladeStab',
      parts: [{ kind: 'ring', ahead: 3.5, radius: 2.6, share: 0.7 }, { kind: 'ring', ahead: 7.5, radius: 2.6, delay: 0.2, share: 0.7 }, { kind: 'ring', ahead: 11.5, radius: 2.6, delay: 0.4, share: 0.7 }],
      desc: 'Three pillars of light come down in a row away from you, one after another, each 2.6 m across, out to 14 m.' }),
  },
  samurai: {
    b1: skill('b1', { name: 'Paired Crescents', icon: 'paired_crescents', cd: 8, range: 5, move: 'iaiB',
      parts: [{ kind: 'cone', range: 5, angle: 1.3, turn: -0.5, share: 0.6 }, { kind: 'cone', range: 5, angle: 1.3, turn: 0.5, delay: 0.12, share: 0.6 }],
      desc: 'A cut to the left and a cut to the right, each a crescent 5 m deep: what stands in the middle is cut by both.' }),
    b2: skill('b2', { name: 'Thread the Needle', icon: 'thread_the_needle', cd: 12, range: 16, move: 'iai',
      parts: [{ kind: 'line', range: 16, width: 0.9 }],
      desc: 'One thrust, thin as a thread and 16 m long, through everything on its line.' }),
    b3: skill('b3', { name: 'Falling Petals', icon: 'falling_petals', cd: 20, range: 10, move: 'moonSpin',
      parts: [{ kind: 'ring', from: 'aim', radius: 2.2, share: 0.5 }, ...spread(5, { kind: 'ring', from: 'aim', ahead: 3.4, radius: 2.0, delay: 0.25, share: 0.45 })],
      desc: 'A cut lands on a spot up to 10 m away, and five more fall round it like petals a moment later.' }),
  },
  // ---- the Archer's paths
  sharpshooter: {
    b1: skill('b1', { name: 'Split Arrow', icon: 'split_arrow', cd: 8, range: 16,
      parts: spread(3, { kind: 'bolt', range: 16, speed: 46, share: 0.55 }, 0.44),
      desc: 'One arrow splits into three as it leaves the string, fanning out to 16 m.' }),
    b2: skill('b2', { name: 'Flare', icon: 'flare', cd: 14, range: 14,
      parts: [{ kind: 'ring', from: 'aim', radius: 4.2, slow: 0.4, slowDur: 3 }],
      desc: 'An arrow that bursts into light on a spot up to 14 m away: everything within 4.2 m is hit and slowed by 40% for 3 seconds.' }),
    b3: skill('b3', { name: "Dragon's Tooth", icon: 'dragons_tooth', cd: 20, range: 24,
      parts: [{ kind: 'line', range: 24, width: 1.4, share: 0.7 }, { kind: 'ring', ahead: 24, radius: 4, delay: 0.3, share: 0.6 }],
      desc: 'A heavy arrow through everything in a line 24 m long; where it lands, the ground breaks open 4 m round.' }),
  },
  windrunner: {
    b1: skill('b1', { name: 'Feather Fan', icon: 'feather_fan', cd: 8, range: 12,
      parts: spread(5, { kind: 'bolt', range: 12, speed: 42, share: 0.4 }, 1.3),
      desc: 'Five arrows at once in a wide fan, out to 12 m.' }),
    b2: skill('b2', { name: 'Crosswind', icon: 'crosswind', cd: 13, range: 14,
      parts: [{ kind: 'line', range: 14, width: 1.3, turn: -0.3, share: 0.65 }, { kind: 'line', range: 14, width: 1.3, turn: 0.3, delay: 0.12, share: 0.65 }],
      desc: 'Two arrows on the wind, one to each side of your aim, each through everything on its line for 14 m: a narrow V.' }),
    b3: skill('b3', { name: 'Eye of the Storm', icon: 'eye_of_the_storm', cd: 20, range: 9,
      parts: [{ kind: 'ring', radius: 9, inner: 2.5, share: 0.6 }, { kind: 'ring', radius: 9, inner: 2.5, delay: 0.5, share: 0.6, slow: 0.35, slowDur: 2 }],
      desc: 'The wind turns round you twice: calm within 2.5 m, and a storm out to 9 m that hits twice and slows by 35%.' }),
  },
  grovekeeper: {
    b1: skill('b1', { name: 'Thornline', icon: 'thornline', cd: 9, range: 14,
      parts: [{ kind: 'line', range: 14, width: 1.6, slow: 0.5, slowDur: 2.5 }],
      desc: 'A line of thorns tears up out of the ground for 14 m: what it catches is hit and slowed by 50% for 2.5 seconds.' }),
    b2: skill('b2', { name: 'Briar Ring', icon: 'briar_ring', cd: 14, range: 13,
      parts: [{ kind: 'ring', from: 'aim', radius: 5.5, inner: 2.2, slow: 0.5, slowDur: 3, share: 0.8 }, { kind: 'ring', from: 'aim', radius: 2.2, delay: 0.35, share: 0.6 }],
      desc: 'A ring of briars closes on a spot up to 13 m away: what stands on the ring (2.2 to 5.5 m out) is hit hard and slowed by 50%, and a moment later the briars meet in the middle.' }),
    b3: skill('b3', { name: 'Antlers', icon: 'antlers', cd: 20, range: 13,
      parts: spread(5, { kind: 'line', range: 13, width: 1.2, share: 0.5 }, 1.4),
      desc: 'The stag lowers his head: five lines of green light branch out from you like antlers, each 13 m long.' }),
  },
  // ---- the Rogue's paths
  assassin: {
    b1: skill('b1', { name: 'Scissor', icon: 'scissor', cd: 8, range: 4.6,
      parts: [{ kind: 'cone', range: 4.6, angle: 1.0, turn: -0.45, share: 0.6 }, { kind: 'cone', range: 4.6, angle: 1.0, turn: 0.45, share: 0.6 }],
      desc: 'Both hooks close like a pair of shears: two cuts that cross in front of you, 4.6 m deep.' }),
    b2: skill('b2', { name: 'There and Back', icon: 'there_and_back', cd: 12, range: 11,
      parts: [{ kind: 'line', range: 11, width: 1.2, share: 0.6 }, { kind: 'line', range: 11, width: 1.2, delay: 0.3, share: 0.6 }],
      desc: 'A blade thrown through everything in a line 11 m long, that comes back the same way.' }),
    b3: skill('b3', { name: 'Black Blossom', icon: 'black_blossom', cd: 20, range: 7,
      parts: [{ kind: 'ring', radius: 3.2, share: 0.6 }, { kind: 'ring', radius: 5.2, inner: 3.2, delay: 0.18, share: 0.5 }, { kind: 'ring', radius: 7.2, inner: 5.2, delay: 0.36, share: 0.5 }],
      desc: 'Death opens outward from you in three rings, one after another: 3 m, then 5, then 7.' }),
  },
  shadowdancer: {
    b1: skill('b1', { name: 'Kunai Fan', icon: 'kunai_fan', cd: 8, range: 13,
      parts: spread(5, { kind: 'bolt', range: 13, speed: 44, share: 0.4 }, 0.9),
      desc: 'Five kunai from one hand in a fan, out to 13 m.' }),
    b2: skill('b2', { name: 'Moon Arc', icon: 'moon_arc', cd: 12, range: 5.5,
      parts: [{ kind: 'cone', range: 5.5, angle: 3.6 }],
      desc: 'One sweeping cut more than half way round you, 5.5 m deep.' }),
    b3: skill('b3', { name: 'Eight Directions', icon: 'eight_directions', cd: 20, range: 12,
      parts: spread(8, { kind: 'bolt', range: 12, speed: 40, share: 0.5 }),
      desc: 'Eight kunai, one to every point of the compass, each flying 12 m.' }),
  },
  corsair: {
    b1: skill('b1', { name: 'Broadside', icon: 'broadside', cd: 9, range: 13,
      parts: [{ kind: 'line', range: 13, width: 1.0, side: -1.7, share: 0.5 }, { kind: 'line', range: 13, width: 1.0, share: 0.5, delay: 0.08 }, { kind: 'line', range: 13, width: 1.0, side: 1.7, share: 0.5, delay: 0.16 }],
      desc: 'Three shots side by side, a stride apart, each through everything on its line for 13 m.' }),
    b2: skill('b2', { name: 'Powder Keg', icon: 'powder_keg', cd: 14, range: 12,
      parts: [{ kind: 'ring', from: 'aim', radius: 1.2, share: 0.15 }, { kind: 'ring', from: 'aim', radius: 4.6, delay: 0.7, share: 1.0 }],
      desc: 'Roll a keg to a spot up to 12 m away. A moment later it goes up, 4.6 m round.' }),
    b3: skill('b3', { name: 'Grapeshot', icon: 'grapeshot', cd: 20, range: 11,
      parts: spread(9, { kind: 'bolt', range: 11, speed: 50, share: 0.34 }, 0.9),
      desc: 'Nine balls from one barrel in a tight spread, out to 11 m: murderous up close.' }),
  },
  // ---- the Mage's paths
  pyromancer: {
    b1: skill('b1', { name: 'Flame Pillars', icon: 'flame_pillars', cd: 9, range: 13,
      parts: [{ kind: 'ring', ahead: 4, radius: 2.4, share: 0.6 }, { kind: 'ring', ahead: 8, radius: 2.4, delay: 0.18, share: 0.6 }, { kind: 'ring', ahead: 12, radius: 2.4, delay: 0.36, share: 0.6 }],
      desc: 'Three pillars of fire rise in a row away from you, each 2.4 m across, out to 14 m.' }),
    b2: skill('b2', { name: 'Cinder Bloom', icon: 'cinder_bloom', cd: 14, range: 13,
      parts: [{ kind: 'ring', from: 'aim', radius: 3, share: 0.6 }, { kind: 'ring', from: 'aim', radius: 6, inner: 3, delay: 0.3, share: 0.6 }],
      desc: 'A flower of fire opens on a spot up to 13 m away: its heart burns 3 m round, then its petals out to 6 m.' }),
    b3: skill('b3', { name: 'Sun Wheel', icon: 'sun_wheel', cd: 20, range: 8,
      parts: spread(8, { kind: 'line', range: 8, width: 1.1, share: 0.55 }),
      desc: 'Eight spokes of fire burst from you, each 8 m long, like a wheel.' }),
  },
  frostbinder: {
    b1: skill('b1', { name: 'Icicle Volley', icon: 'icicle_volley', cd: 8, range: 15,
      parts: spread(3, { kind: 'bolt', range: 15, speed: 40, share: 0.55, ice: true }, 0.36),
      desc: 'Three icicles in a narrow fan, out to 15 m.' }),
    b2: skill('b2', { name: 'Frozen Cross', icon: 'frozen_cross', cd: 13, range: 12,
      parts: spread(4, { kind: 'line', from: 'aim', range: 5.5, width: 1.4, share: 0.6, slow: 0.4, slowDur: 2.5 }),
      desc: 'A cross of ice breaks out of the ground at a spot up to 12 m away, each arm 5.5 m long: it hits and slows by 40%.' }),
    b3: skill('b3', { name: 'Glacier Wall', icon: 'glacier_wall', cd: 20, range: 8,
      parts: [{ kind: 'line', ahead: 5, range: 2.6, width: 9, slow: 0.6, slowDur: 3 }, { kind: 'line', ahead: 5, range: 2.6, width: 9, delay: 0.5, share: 0.5 }],
      desc: 'A wall of ice 9 m wide rises 5 m in front of you and then shatters: what stands in it is hit twice and slowed by 60%.' }),
  },
  leymage: {
    b1: skill('b1', { name: 'Ley Lance', icon: 'ley_lance', cd: 8, range: 18,
      parts: [{ kind: 'line', range: 18, width: 1.0 }],
      desc: 'A straight lance of ley light, 18 m long, through everything on its line.' }),
    b2: skill('b2', { name: 'Trine', icon: 'trine', cd: 14, range: 13,
      parts: spread(3, { kind: 'ring', from: 'aim', ahead: 3.2, radius: 2.6, share: 0.6 }),
      desc: 'Three circles of light at the points of a triangle round a spot up to 13 m away, each 2.6 m across.' }),
    b3: skill('b3', { name: 'Convergence', icon: 'convergence', cd: 20, range: 13,
      parts: [{ kind: 'ring', from: 'aim', radius: 7, inner: 4.5, share: 0.45 }, { kind: 'ring', from: 'aim', radius: 4.5, inner: 2, delay: 0.25, share: 0.45 }, { kind: 'ring', from: 'aim', radius: 2.4, delay: 0.5, share: 0.7 }],
      desc: 'The lines close on a spot up to 13 m away: a ring 7 m out, then 4.5, then the middle, each harder than the last.' }),
  },
};

// ---- (1.35) Three passives of its own for every subclass, from levels 32, 52 and 72: always on, nothing to press.
// Ko Ko, 9 December 2026: "need 3 more skills each sub-class (can be passives if hard to think of) to make the UI
// complete". They sit on the bar's upper row beside Q W E R.
export const PASSIVE_SLOTS = ['p1', 'p2', 'p3'];
export const PASSIVE_LEVELS = { p1: 32, p2: 52, p3: 72 };
const pc = (x) => Math.round(x * 100);
const KIND = {
  might: (x) => ({ icon: 'passive_might', apply: (m) => { m.bookPct = (m.bookPct || 0) + x; }, text: `Every hit you deal is ${pc(x)}% harder.` }),
  keen: (x) => ({ icon: 'passive_keen', apply: (m) => { m.critMult += x; }, text: `Your critical hits deal a further ${pc(x)}% damage.` }),
  swift: (n) => ({ icon: 'passive_swift', apply: (m) => { m.haste += n; }, text: `+${n} haste: every cooldown comes back sooner.` }),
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
for (const [spec, list] of Object.entries(PASSIVES)) {
  list.forEach(([name, kind, x], i) => {
    const slot = PASSIVE_SLOTS[i], k = KIND[kind](x);
    BOOK[spec][slot] = { name, passive: true, book: true, bookPassive: true, unlock: PASSIVE_LEVELS[slot], cd: 0, icon: k.icon, apply: k.apply, desc: `${k.text} A passive of your subclass: always on, nothing to press.` };
  });
}
