// (1.31) Four new subclasses, one more for each class: the Samurai (Warrior), the Grovekeeper (Archer), the Ley Mage
// (Mage) and the Corsair (Rogue). Their subclass kits (NEW_SPECS, merged into talents.js SPECS), their bossing forms
// (NEW_FORMS, into forms.js FORMS), their Job Advancements (NEW_JOBS, into jobs.js JOBS), and the new kinds of skill and
// the per-step machinery they need (kitMethods, mixed into World like forms.js's formMethods):
//
//   iai         (Samurai) a near-instant cut through the enemy nearest the cursor (or nearest you): one cut, a cross
//               after Crescent Moon, five as the Sword Saint
//   iaiwhirl    (Samurai) a ring of cuts round you; the next Iai Slash cuts twice, in a cross
//   bladerise   (Samurai, Sword Saint) swords rise under up to five enemies near you; bosses are struck three times
//   screenslash (Samurai, Sword Saint) a cut across the whole field: everything near and far
//   turret      (Grovekeeper) call a Sylvan Spirit, a spirit archer of the grove: it appears by the cursor, then keeps
//               near her and shoots on its own, bosses first; up to four at once (a fifth sends the oldest home), and
//               enemies' blows can banish them
//   overclock   (Grovekeeper) Spirit Song: every spirit shoots twice as fast for a while, and is mended
//   leycircle   (Ley Mage) a ley circle at your feet, that goes where you go (sim/starwork.js)
//   leystep     (Ley Mage) blink toward the cursor; again, back
//   cataclysm   (Ley Mage) a star at the cursor a moment later; it wakes the Ley Ascendant
//   dice        (Corsair) roll for a buff: speed, a keen eye, a heavy hand, or all three
//   grapple     (Corsair) hook the enemy nearest the cursor and pull yourself to it; the next shot is a sure crit
//   broadside   (Corsair, Ghost Captain) a line of cannon shot walking toward the cursor
//
// Every number is a placeholder to be tuned on the benches (balance.js POWER and ETERNAL_POWER carry the rest).
import { STARS } from './starwork.js'; // (2.90.0)
import { BOLTS } from './wellwork.js'; // (2.83.0)
import { PISTOLS, DICE } from './powderwork.js'; // (2.83.0)
import { DRAWS, STILL } from './stillwork.js'; // (2.82.0)
import { CLOSE_CALL } from './closecall.js';
import { dAtan2, dCos, dSin, dHypot } from './dmath.js';
import { rankDmg } from './defs.js';

const TAU = Math.PI * 2;
const dist = (ax, az, bx, bz) => dHypot(ax - bx, az - bz);
const ad = (k, flat = 0, lvl = 0) => (s, l) => k * s.ad + flat + lvl * l;
/** A skill that grows with attack speed, as the Windrunner's wind does (two attacks a second is the measure). */
const adAs = (k, flat = 0, lvl = 0) => (s, l) => (k * s.ad + flat + lvl * l) * Math.max(0.5, (s.as || 1) / 2);

/** The Grovekeeper's Sylvan Spirits (turrets, in the code): how many, their reach, shots, health, and their follow. */
export const TURRET = { max: 4, range: 16, every: 0.7, hp: 0.6, burst: 2.5, overclock: 2, ring: 2.6, speed: 7 };
/** The Ley Mage's circle, and how many stars she holds. */
export const LEY = { max: 5 }; // (2.90.0: it made her cast faster and hit harder; now it strikes for her)
/** The Corsair's dice: what each face gives for 10 seconds (a 6 gives all three). */
export { DICE }; // (2.83.0) sim/powderwork.js holds it now

// ------------------------------------------------------------------------------------------------- subclasses
export const NEW_SPECS = {
  samurai: {
    cls: 'warrior', name: 'Samurai',
    blurb: 'The blade is out and back in its sheath before the enemy knows it moved. He dashes through his foes from far off, throws crescents of steel, and chains cut into cut without ever stopping.',
    perk: {
      name: 'Iaijutsu',
      desc: 'Your critical hits deal 20% more, and every Iai Slash that lands takes 0.4 seconds off Swift Step. Nothing can touch you while Iai Slash or Turning Cut carries you through them.',
      apply: (m) => { m.critMult += 0.2; m.iaiStep = Math.max(m.iaiStep || 0, 0.4); },
    },
    // (1.31.1) reworked: fast and fluid, with reach. Iai Slash is a dash-cut through its target from 11 m (a hit gives
    // back part of its cooldown, so cuts chain), Crescent Moon throws a wave 16 m, Swift Step draws the sword again
    kit: {
      q: { key: 'Q', name: 'Iai Slash', type: 'iaidash', icon: 'iai', qNames: DRAWS.names, qSteps: DRAWS.steps, unlock: 1, cd: 2.2, range: 11, past: 2.5, width: 2.2, duration: 0.14, refund: 0.35, gap: 0.09,
        dmg: ad(1.8, 18, 6.5),
        desc: 'Three draws. The first two take you through the enemy nearest your cursor (from up to 11 m away), cutting everything on your path; a cut that lands gives back a third of the cooldown, and after Crescent Moon a second one crosses it on your target.' },
      w: { key: 'W', name: 'Crescent Moon', type: 'iaimoon', icon: 'iai_whirl', unlock: 2, cd: 7, radius: 4, prime: 5, wave: { speed: 34, range: 16, radius: 1.6 },
        dmg: ad(1.3, 14, 5),
        desc: 'A spinning cut all round you (4 m) that looses a crescent of steel toward your cursor, cutting everything in its 16 m path. Your next Iai Slash within 5 seconds cuts twice, crossing on its target.' },
      e: { key: 'E', name: 'Swift Step', type: 'dash', icon: 'swift_step', unlock: 3, cd: 7, range: 9, minRange: 3, duration: 0.16, width: 2.2, critBuff: { pct: 30, dur: 4 }, qReset: true,
        dmg: ad(1.0, 10, 4),
        desc: 'Step 9 m in a blur, cutting what you pass. Iai Slash is ready again at once, and your eye sharpens: +30% critical strike chance for 4 seconds.' },
      r: { key: 'R', name: 'Way of the Sword', type: 'transform', icon: 'way_sword', unlock: 6, cd: 40, burst: true, burstR: 6,
        dmg: ad(2.0, 30, 9),
        desc: 'Cut everything within 6 m and become the Sword Saint for 12 seconds: Iai Slash cuts five times, Field of Blades raises swords under your enemies, and Heaven Splitter cuts the whole field.' },
    },
    talents: [
      { id: 'sm_edge', row: 'minor', name: 'Keen Edge', max: 5, desc: (r) => `+${3 * r}% critical strike chance.`, apply: (m, r) => { m.crit += 3 * r; } },
      { id: 'sm_arm', row: 'minor', name: 'Steady Arm', max: 5, desc: (r) => `+${4 * r}% attack damage.`, apply: (m, r) => { m.adPct += 0.04 * r; } },
      { id: 'sm_iai', row: 'minor', name: 'Clean Draw', max: 5, desc: (r) => `Iai Slash deals ${8 * r}% more.`, apply: (m, r) => { m.qDmg *= 1 + 0.08 * r; } },
      { id: 'sm_whirl', row: 'major', name: 'Full Moon', max: 3, desc: (r) => `Crescent Moon deals ${15 * r}% more and comes back ${6 * r}% sooner.`, apply: (m, r) => { m.wDmg *= 1 + 0.15 * r; m.wCd *= 1 - 0.06 * r; } },
      { id: 'sm_saint', row: 'major', name: 'Sword Saint', max: 3, desc: (r) => `As the Sword Saint you deal ${10 * r}% more, and it lasts ${r} second${r > 1 ? 's' : ''} longer.`, apply: (m, r) => { m.formDmg += 0.1 * r; m.formTime = (m.formTime || 0) + r; } },
      { id: 'sm_cap', row: 'capstone', name: 'Mind Like Water', max: 1, desc: () => 'Iai Slash deals 10% more, and its crossing cuts a further 20%.', apply: (m) => { m.qDmg *= 1.1; m.iaiCross = (m.iaiCross || 0) + 0.2; } },
    ],
  },
  grovekeeper: {
    cls: 'archer', name: 'Grovekeeper',
    blurb: 'The grove answers when she calls. Sylvan Spirits, little archers of the old forest, take root where she plants them and shoot on their own, the biggest foe first. Plant them where the fight will be, sing them faster, and when it is big enough, become a Spirit of the Grove.',
    perk: {
      name: 'Living Grove',
      desc: `Up to ${TURRET.max} Sylvan Spirits answer you at once (a fifth sends the oldest home). They take root where you call them and shoot on their own at the enemies within ${TURRET.range} m, bosses first, faster the faster you shoot, for damage that grows with Call Spirit's rank. Each has ${Math.round(TURRET.hp * 100)}% of your health and your armour, and enemies' blows that reach it can banish it; banished, it bursts into thorns.`,
      apply: (m) => { m.turretMax = Math.max(m.turretMax || 0, TURRET.max); },
    },
    kit: {
      q: { key: 'Q', name: 'Call Spirit', type: 'turret', icon: 'call_spirit', unlock: 1, cd: 2.5, range: 10,
        dmg: ad(0.6, 6, 2.2),
        desc: `Plant a Sylvan Spirit by your cursor (10 m). It takes root there and shoots on its own, bosses first, until it is banished. Up to ${TURRET.max} at once.` },
      w: { key: 'W', name: 'Spirit Song', type: 'overclock', icon: 'spirit_song', unlock: 2, cd: 12, duration: 6, repair: 0.3,
        dmg: () => 0,
        desc: 'Sing to your spirits: they shoot twice as fast for 6 seconds, and each is mended for 30% of its health. With none planted, one takes root beside you first.' },
      e: { key: 'E', name: 'Leaf on the Wind', type: 'dash', icon: 'leaf_wind', unlock: 3, cd: 8, range: 8, minRange: 3, duration: 0.2, turretBuff: { dur: 6, dmg: 0.5, as: 0.3 },
        dmg: () => 0,
        desc: 'Bound 8 m toward your cursor on a gust of leaves. For 6 seconds your spirits deal 50% more and you attack 30% faster.' },
      r: { key: 'R', name: 'Heart of the Grove', type: 'transform', icon: 'heart_grove', unlock: 6, cd: 40,
        dmg: () => 0,
        desc: 'Become a Spirit of the Grove for 12 seconds. Living bark (twice your health) takes every blow in your place, and thorns fly from you on their own at the enemies near, bosses first. When the time is up, or the bark breaks, it bursts into a storm of thorns: everything within 9 m takes a great deal.' },
    },
    talents: [
      { id: 'gk_draw', row: 'minor', name: 'Quick Draw', max: 5, desc: (r) => `+${4 * r}% attack speed.`, apply: (m, r) => { m.asMult *= 1 + 0.04 * r; } },
      { id: 'gk_thorn', row: 'minor', name: 'Hardened Thorns', max: 5, desc: (r) => `+${4 * r}% attack damage.`, apply: (m, r) => { m.adPct += 0.04 * r; } },
      { id: 'gk_roots', row: 'minor', name: 'Old Kinship', max: 5, desc: (r) => `Your Sylvan Spirits deal ${8 * r}% more.`, apply: (m, r) => { m.turretDmg = (m.turretDmg || 1) * (1 + 0.08 * r); } },
      { id: 'gk_bloom', row: 'major', name: 'Long Song', max: 3, desc: (r) => `Spirit Song lasts ${r} second${r > 1 ? 's' : ''} longer and comes back ${8 * r}% sooner.`, apply: (m, r) => { m.wDuration = (m.wDuration || 0) + r; m.wCd *= 1 - 0.08 * r; } },
      { id: 'gk_treant', row: 'major', name: 'Old Growth', max: 3, desc: (r) => `As a Spirit of the Grove you deal ${10 * r}% more, and it lasts ${r} second${r > 1 ? 's' : ''} longer.`, apply: (m, r) => { m.formDmg += 0.1 * r; m.formTime = (m.formTime || 0) + r; } },
      { id: 'gk_cap', row: 'capstone', name: 'Fifth Spirit', max: 1, desc: () => 'One more Sylvan Spirit answers at once, and every spirit has 50% more health.', apply: (m) => { m.turretMax = (m.turretMax || TURRET.max) + 1; m.turretHp = (m.turretHp || 1) * 1.5; } },
    ],
  },
  leymage: {
    cls: 'mage', name: 'Ley Mage',
    blurb: 'Power runs in lines under the world, and the stars hang on them. Every spell you land pulls one down into orbit round you. Keep them, and they fight beside you. Throw them, and the sky falls in.',
    perk: {
      name: 'Falling Stars',
      desc: `Every skill you land puts a star in orbit round you, up to ${LEY.max}. They go where you go and strike whatever they touch. Starfall (R) throws them all. While your Ley Circle is up, every skill you land is answered by three lances of ley.`,
      apply: (m) => { m.leyLines = 1; },
    },
    kit: {
      q: { key: 'Q', name: 'Ley Bolt', type: 'bolt', icon: 'ley_bolt', qNames: BOLTS.names, qSteps: BOLTS.steps, unlock: 1, cd: 1.6, range: 24, speed: 46, splash: 1.6, splashMult: 0.5,
        dmg: ad(1.2, 12, 4.5),
        desc: 'A quick bolt of raw ley toward your cursor, bursting a little round what it hits.' },
      w: { key: 'W', name: 'Ley Circle', type: 'leycircle', icon: 'ley_circle', unlock: 2, cd: 15, radius: 5, duration: 10,
        dmg: ad(2.6, 26, 9),
        desc: `A circle of ley turns under your feet for 10 seconds and goes where you go (5 m). It pulses every second, striking everything on it. While it turns, every skill you land is answered: three lances of ley fly out of its edge at whoever you hit. Press again and it opens out, 8.5 m, and throws everything it passes into the air, harder the more of its time was left. It does that by itself at the end.` },
      e: { key: 'E', name: 'Ley Step', type: 'leystep', icon: 'ley_step', unlock: 3, cd: 5, range: 9,
        dmg: () => 0,
        desc: 'Blink 9 m toward your cursor. Press again within 3 seconds and you are back where you left.' },
      r: { key: 'R', name: 'Cataclysm', type: 'cataclysm', icon: 'cataclysm', unlock: 6, cd: 9, range: 20, radius: 6, delay: 0.45, per: 0, wakes: true,
        dmg: ad(4.5, 50, 16),
        desc: 'A star the size of a house falls where you aim (6 m), and you wake as the Ley Ascendant for 12 seconds: a star comes to you nearly every second by itself, the ley answers every skill you land with three lances, circle or no circle, and Annihilation ends it.' },
    },
    talents: [
      { id: 'lm_flow', row: 'minor', name: 'Deep Flow', max: 5, desc: (r) => `+${4 * r}% spell power.`, apply: (m, r) => { m.adPct += 0.04 * r; } },
      { id: 'lm_focus', row: 'minor', name: 'Focus', max: 5, desc: (r) => `+${3 * r}% critical strike chance.`, apply: (m, r) => { m.crit += 3 * r; } },
      { id: 'lm_bolt', row: 'minor', name: 'Charged Bolt', max: 5, desc: (r) => `Ley Bolt deals ${8 * r}% more.`, apply: (m, r) => { m.qDmg *= 1 + 0.08 * r; } },
      { id: 'lm_circle', row: 'major', name: 'Wide Lines', max: 3, desc: (r) => `Your Ley Circle is ${10 * r}% wider and lasts ${2 * r} seconds longer.`, apply: (m, r) => { m.wRadius *= 1 + 0.1 * r; m.wDuration = (m.wDuration || 0) + 2 * r; } },
      { id: 'lm_ascend', row: 'major', name: 'Ascendance', max: 3, desc: (r) => `As the Ley Ascendant you deal ${10 * r}% more, and it lasts ${r} second${r > 1 ? 's' : ''} longer.`, apply: (m, r) => { m.formDmg += 0.1 * r; m.formTime = (m.formTime || 0) + r; } },
      { id: 'lm_cap', row: 'capstone', name: 'Convergence', max: 1, desc: () => 'You can hold seven stars (from five).', apply: (m) => { m.leyMax = Math.max(m.leyMax || 0, 7); } },
    ],
  },
  corsair: {
    cls: 'rogue', name: 'Corsair',
    blurb: 'A cutlass in one hand, a flintlock in the other, and luck in the pocket. Shoot, hook in, roll the dice, and every so often the dice come up sixes.',
    perk: {
      name: 'Lady Luck',
      desc: 'Every skill you cast rolls a die. On a six it is a Jackpot: it deals twice as much, mends 2.5% of your life, and is ready again at once. A one, two or three is a Close Call: the next blow to land on you glances off for half (two can wait).',
      apply: (m) => { m.luck = Math.max(m.luck || 0, 6); },
    },
    kit: {
      q: { key: 'Q', name: 'Flintlock Shot', type: 'shot', icon: 'flintlock', fx: 'shot', qNames: PISTOLS.names, qSteps: PISTOLS.steps, unlock: 1, cd: 2.2, range: 14, speed: 60, radius: 0.5,
        dmg: ad(2.0, 20, 7),
        desc: 'A pistol shot at the enemy nearest your cursor (14 m). It leaves a powder cask at the feet of what it strikes, for 9 seconds (five at most: a sixth sets off the first). The third press is the blunderbuss: it sets off every cask it reaches, 3 m round each, and a cask going off sets off your others within 6.5 m.' },
      w: { key: 'W', name: 'Loaded Dice', type: 'dice', icon: 'loaded_dice', unlock: 2, cd: 14,
        dmg: () => 0,
        desc: `Roll for luck, 10 seconds of it: one or two, ${Math.round(DICE.as * 100)}% faster attacks; three or four, +${DICE.crit}% critical strike chance; five, ${Math.round(DICE.dmg * 100)}% more damage; six, all three. Not what you wanted? Press again within 2 seconds and roll once more; that one stays.` },
      e: { key: 'E', name: 'Grapple Hook', type: 'grapple', icon: 'grapple', unlock: 3, cd: 6, range: 12,
        dmg: ad(1.2, 12, 4),
        desc: 'Hook the enemy nearest your cursor (12 m) and haul yourself to it, cutting it on arrival; your next skill hits 30% harder and always crits. With no one to hook, swing 8 m toward your cursor.' },
      r: { key: 'R', name: 'Ghost Tide', type: 'transform', icon: 'ghost_tide', unlock: 6, cd: 40,
        dmg: () => 0,
        desc: 'Call your ghost ship for 12 seconds: its cannons fire on their own, and the die each Q, W, E or R of yours rolls loads the rest: that many guns fire, all six on a Jackpot. Q W R become Fan the Hammer, Broadside and Fire All Cannons.' },
    },
    talents: [
      { id: 'cs_quick', row: 'minor', name: 'Quick Hands', max: 5, desc: (r) => `+${4 * r}% attack speed.`, apply: (m, r) => { m.asMult *= 1 + 0.04 * r; } },
      { id: 'cs_steel', row: 'minor', name: 'Cutlass Steel', max: 5, desc: (r) => `+${4 * r}% attack damage.`, apply: (m, r) => { m.adPct += 0.04 * r; } },
      { id: 'cs_powder', row: 'minor', name: 'Dry Powder', max: 5, desc: (r) => `Flintlock Shot deals ${8 * r}% more.`, apply: (m, r) => { m.qDmg *= 1 + 0.08 * r; } },
      { id: 'cs_dice', row: 'major', name: 'Weighted Dice', max: 3, desc: (r) => `Loaded Dice lasts ${2 * r} seconds longer and comes back ${8 * r}% sooner.`, apply: (m, r) => { m.wDuration = (m.wDuration || 0) + 2 * r; m.wCd *= 1 - 0.08 * r; } },
      { id: 'cs_ghost', row: 'major', name: 'Phantom Crew', max: 3, desc: (r) => `As the Ghost Captain you deal ${10 * r}% more, and the ship stays ${r} second${r > 1 ? 's' : ''} longer.`, apply: (m, r) => { m.formDmg += 0.1 * r; m.formTime = (m.formTime || 0) + r; } },
      { id: 'cs_cap', row: 'capstone', name: 'Fortune Favours', max: 1, desc: () => 'Jackpots come on a five or a six.', apply: (m) => { m.luck = Math.min(m.luck || 6, 5); } },
    ],
  },
};

// ------------------------------------------------------------------------------------------------- forms
export const NEW_FORMS = {
  samurai: {
    name: 'Sword Saint', look: 'form_samurai', dur: 12,
    blurb: 'Way of the Sword makes him the Sword Saint: Iai Slash cuts five times from every angle, swords rise under his enemies, and Heaven Splitter cuts the whole field.',
    kit: {
      q: { key: 'Q', name: 'Thousand Cuts', type: 'iaidash', icon: 'thousand_cuts', unlock: 1, cd: 2, range: 13, past: 2, width: 2.4, duration: 0.12, refund: 0.3, cuts: 5, gap: 0.07,
        qs3: [{ name: 'Passing Cut', mult: 0.34, cuts: 3, says: 'through them, three cuts' }, { name: 'Crossing Moon', mult: 1.15, type: 'qwave', range: 18, radius: 3.4, speed: 36, fx: 'moon', castFx: 'saintmoon', cuts: 0, refund: 0, says: 'a crescent of steel, thrown' }, { name: 'Thousand Cuts', mult: 0.4, cuts: 9, gap: 0.05, range: 19, past: 4, width: 6, saint: 1, says: 'through all of them, nine cuts' }], dmg: ad(3.05, 30.47, 11.08),
        desc: 'Three blows, no two alike. Through the enemy nearest your cursor, and three cuts on it as you pass; a crescent of steel thrown 18 m through everything; then through all of them, up to 19 m away and 6 m wide, and nine cuts fall behind you. Each dash that lands gives back 30% of the wait.' },
      w: { key: 'W', name: 'Field of Blades', type: 'bladerise', icon: 'field_blades', unlock: 2, cd: 6, radius: 14, n: 6, bossHits: 3, delay: 0.25,
        dmg: ad(2.4, 26, 9),
        desc: 'Drive your sword into the ground: swords rise under up to 6 enemies within 14 m. A boss is struck three times.' },
      e: { key: 'E', name: 'Swift Step', type: 'dash', icon: 'swift_step', unlock: 3, cd: 5, range: 10, minRange: 3, duration: 0.16, width: 2.4, critBuff: { pct: 30, dur: 4 }, qReset: true,
        dmg: ad(1.6, 16, 6),
        desc: 'Step 10 m in a blur, cutting what you pass. Thousand Cuts is ready again at once: +30% critical strike chance for 4 seconds.' },
      r: { key: 'R', name: 'Heaven Splitter', type: 'screenslash', icon: 'heaven_splitter', unlock: 6, cd: 12, radius: 30, delay: 0.35, finale: true, finaleMult: 4.5, // (1.74.36) the form's finale
        dmg: ad(9, 100, 30),
        desc: 'Sheathe the sword, and a moment later the air itself is cut: every enemy within 30 m takes a great deal.' },
    },
  },
  grovekeeper: {
    name: 'Spirit of the Grove', look: 'form_grovekeeper', dur: 12, // (1.31.3) she becomes the grove's spirit (it was the Elder Treant, slower; its model is kept for an enemy)
    mech: { hp: 2, every: 0.2, targets: 2, range: 18, dmg: adAs(1.1, 12, 4), boom: { radius: 9, dmg: ad(16, 160, 50) } },
    blurb: 'Heart of the Grove makes her a Spirit of the Grove: living bark (twice her health) that takes every blow, thorns loosed on their own, spirits that loose theirs with hers, roots that strangle, and a last storm of thorns when it is done.',
    kit: {
      q: { key: 'Q', name: 'Thorn Volley', type: 'fan', icon: 'thorn_volley', unlock: 1, cd: 3, range: 20, count: 6, spread: 0.9, speed: 30, seekEach: 8, radius: 0.6, fx: 'thorndart',
        qs3: [{ mult: 0.36, says: 'six thorns, each at somebody else' }, { name: 'Bramble Row', mult: 2.4, type: 'line', range: 20, width: 5.5, castFx: 'bramblerow', grove: undefined, seekEach: 0, says: 'briars break out in a row, 20 m' }, { name: 'Heartwood', mult: 7.1, type: 'meteor', range: 23, radius: 7.5, delay: 0.34, stun: 0.6, fx2: 'heartwood', grove: undefined, seekEach: 0, says: 'a whole tree comes up under them' }], dmg: ad(1.24, 13.64, 4.96),
        grove: { n: 2, share: 0.6 }, // (2.44.0) every spirit she has standing looses with her
        desc: 'Three blows. Six great thorns, each turning onto a different enemy near your cursor (and two more from every Sylvan Spirit standing); a row of briars breaking out of the ground, 20 m; then a whole tree comes up where you aim, 7.5 m round, and stuns what it strikes for 0.6 seconds.' },
      w: { key: 'W', name: 'Spring Rain', type: 'overclock', icon: 'spring_rain', unlock: 2, cd: 8, duration: 6, repair: 0.5,
        dmg: () => 0,
        desc: 'Rain on the grove: your spirits shoot twice as fast for 6 seconds and are mended for half their health. With none planted, one takes root beside you first.' },
      e: { key: 'E', name: 'Root Stride', type: 'dash', icon: 'root_stride', unlock: 3, cd: 4, range: 9, minRange: 3, duration: 0.25,
        dmg: () => 0,
        desc: 'Stride 9 m toward your cursor, roots tearing up behind you.' },
      r: { key: 'R', name: 'Strangling Roots', type: 'nova2', fx: 'roots', icon: 'strangling_roots', unlock: 6, cd: 8, radius: 6, at: true, range: 20, finale: true, finaleMult: 4, // (1.74.36) the form's finale
        dmg: ad(5, 55, 17),
        desc: 'Roots burst up by your cursor (20 m) and crush everything within 6 m.' },
    },
  },
  leymage: {
    name: 'Ley Ascendant', look: 'form_leymage', dur: 12,
    blurb: 'Cataclysm wakes the Ley Ascendant: every line under the world is hers, and the stars come to her by themselves.',
    kit: {
      q: { key: 'Q', name: 'Ley Lance', type: 'line', icon: 'ley_lance', unlock: 1, cd: 1.6, range: 26, width: 2,
        qs3: [{ mult: 1, says: 'a lance through everything in a line' }, { name: 'Split Light', mult: 0.7, most: 2, type: 'fan', count: 5, spread: 0.62, speed: 58, range: 24, radius: 0.9, seek: 8, pierce: 99, fx: 'ley', says: 'five lances, opened like a hand' }, { name: 'Ley Cannon', mult: 3.8, range: 36, width: 7, castFx: 'leycannon', heavy: true, says: 'the whole line at once, 36 m' }], dmg: ad(0.58, 5.76, 2.16),
        desc: 'Three blows. A lance of raw ley through everything in a 26 m line; five of them, opened like a hand; then the whole ley line at once, 36 m long and 7 m wide, more than three times as hard.' },
      w: { key: 'W', name: 'Ley Fracture', type: 'nova2', fx: 'leyfracture', icon: 'ley_fracture', unlock: 2, cd: 5, radius: 5, at: true, range: 18,
        dmg: ad(3, 32, 11),
        desc: 'The ground by your cursor breaks open along its lines (18 m): everything within 5 m is struck.' },
      e: { key: 'E', name: 'Ley Step', type: 'leystep', icon: 'ley_step', unlock: 3, cd: 4, range: 9,
        dmg: () => 0,
        desc: 'Blink 9 m toward your cursor.' },
      r: { key: 'R', name: 'Annihilation', type: 'cataclysm', icon: 'annihilation', unlock: 6, cd: 7, range: 22, radius: 8, delay: 0.5, per: 0, finale: true, finaleMult: 4.5, // (1.74.36) the form's finale
        dmg: ad(9, 100, 30),
        desc: 'A greater star falls by your cursor a moment later: everything within 8 m takes a great deal.' },
    },
  },
  corsair: {
    name: 'Ghost Captain', look: 'form_corsair', dur: 12,
    cannons: { every: 0.5, targets: 2, range: 20, radius: 2.5, dmg: ad(2.2, 24, 8), gap: 0.09, ball: 0.8 }, // (2.44.0) ball: what each gun his dice load deals, of a cannonball
    blurb: 'Ghost Tide calls the Ghost Captain\'s ship: its cannons fire on their own, and his dice load the rest: every skill rolls its die, and that many guns fire at the enemy nearest him, six on a Jackpot.',
    kit: {
      q: { key: 'Q', name: 'Fan the Hammer', type: 'fan', icon: 'fan_hammer', unlock: 1, cd: 2.2, range: 14, count: 5, spread: 0.5, speed: 60, seek: 6, radius: 0.5,
        qs3: [{ mult: 0.4, says: 'five shots, one pistol' }, { name: 'Both Pistols', mult: 0.42, count: 9, spread: 0.85, range: 15, says: 'nine, from both hands' }, { name: 'Ghost Cannon', mult: 6.5, type: 'broadside', n: 1, gap: 0, range: 20, radius: 6.5, seek: 0, says: 'the ship answers: one great ball' }], dmg: ad(1.09, 10.9, 3.82),
        desc: 'Three blows. Five shots in a quick fan (14 m); nine more from both hands, wider; then you point, and your ship answers with one great cannonball, up to 20 m off, 6.5 m round.' },
      w: { key: 'W', name: 'Broadside', type: 'broadside', icon: 'broadside', unlock: 2, cd: 6, range: 18, n: 6, radius: 2.6, gap: 0.12,
        dmg: ad(2.4, 26, 9),
        desc: 'The ship fires a broadside: six cannonballs land one after another along the line toward your cursor (18 m), each 2.6 m.' },
      r: { key: 'R', name: 'Fire All Cannons', type: 'nova2', fx: 'allcannons', icon: 'all_cannons', unlock: 6, cd: 9, radius: 9, at: true, range: 20, finale: true, finaleMult: 4.5, // (1.74.36) the form's finale
        dmg: ad(8, 90, 26),
        desc: 'Every gun on the ship at once, on the spot by your cursor (20 m): everything within 9 m takes a great deal.' },
    },
  },
};

// ------------------------------------------------------------------------------------------------- Job Advancement
export const NEW_JOBS = {
  samurai: {
    name: 'Kensei', master: 'm_warrior', color: 0xe8e8f4,
    blurb: 'There is no gap between the thought and the cut.',
    perks: [
      { name: 'Crossing Edge', key: 'Q', text: 'Iai Slash always cuts in a cross; after Crescent Moon, three ways.' }, // (1.74.28) Ko Ko: "i can't find whirling blade skill that was mentioned": it was renamed Crescent Moon
      { name: 'Still Water', key: 'passive', text: 'Your critical hits deal a further 25% more.' },
    ],
    dmg: 1.26,
    apply: (m) => { m.iaiExtra = (m.iaiExtra || 0) + 1; }, // (1.74.38) Still Water replaced (sim/jobs3.js)
  },
  grovekeeper: {
    name: 'Wildwarden', master: 'm_archer', color: 0x7ad860,
    blurb: 'Wherever you stand, something grows.',
    perks: [
      { name: 'Twin Arrows', key: 'Q', text: 'Every Sylvan Spirit looses two arrows at a time.' },
      { name: 'Wild Kin', key: 'passive', text: 'One more Sylvan Spirit answers at once.' },
    ],
    dmg: 1.0,
    apply: (m) => { m.turretTwin = 1; }, // (1.74.38) Wild Kin replaced
  },
  leymage: {
    name: 'Ley Sovereign', master: 'm_mage', color: 0x9a8aff,
    blurb: 'Where you stand, the lines meet.',
    perks: [
      { name: 'Wide Lines', key: 'W', text: 'Your Ley Circle is 40% wider.' },
      { name: 'Overflow', key: 'R', text: 'You can hold up to seven stars.' },
    ],
    dmg: 1.35,
    apply: () => {}, // (1.74.38) Wide Lines and Overflow replaced
  },
  corsair: {
    name: 'Dread Captain', master: 'm_rogue', color: 0x5ad8b0,
    blurb: 'The sea owes you, and the dice know it.',
    perks: [
      { name: 'Weighted Dice', key: 'passive', text: 'Jackpots come one face sooner (on a five or a six; with Fortune Favours, a four or better).' },
      { name: 'Loaded Chamber', key: 'Q', text: 'Flintlock Shot fires twice.' },
    ],
    dmg: 1.07,
    apply: (m) => { m.qTwice = 1; }, // (1.74.38) Weighted Dice replaced
  },
};

// ------------------------------------------------------------------------------------------------- the machinery
export const kitMethods = {
  /** The enemy a "nearest your cursor, else nearest you" skill goes for (or null). */
  kitTarget(x, z, range) {
    const p = this.player;
    return this.foeFor(x, z, 3.5, range, range, range);
  },

  /** (1.31) The new skill types. Returns true when it handled the cast. */
  castKit3(def, slot, x, z, c) {
    const p = this.player, m = this.mods;
    const { a, range } = c;
    let dmg = c.dmg;
    switch (def.type) {
      case 'iaidash': {
        // (1.31.1) the Samurai's dash-cut: through the target (or toward the cursor), cutting the whole path as he passes;
        // the cuts land as he goes by. Crossing cuts (after Crescent Moon, Kensei) and the Saint's five fall on the target.
        const t = this.kitTarget(x, z, range);
        let ang, len;
        if (t) {
          ang = dAtan2(t.z - p.z, t.x - p.x);
          len = Math.min(range + def.past, dist(p.x, p.z, t.x, t.z) + def.past);
        } else {
          ang = a;
          len = Math.min(c.d ?? 7, 7);
        }
        const end = this.clampToArena(p.x + dCos(ang) * len, p.z + dSin(ang) * len, p.radius);
        if (!def.cuts) p.hideT = Math.max(p.hideT || 0, def.duration + STILL.past); // (2.82.0) nothing touches him as he goes through them (he fell most of the twelve: tools/bossttk.mjs)
        const sx = p.x, sz = p.z;
        const L = dist(sx, sz, end.x, end.z), cs = dCos(ang), sn = dSin(ang);
        p.facing = ang;
        p.castLock = 0.04;
        p.moveTarget = null;
        p.dash = { t: 0, dur: def.duration, sx, sz, ex: end.x, ez: end.z, hit: new Set(), dmg: 0, refunded: true, slot, frost: 0, deflect: false, width: 0, empower: null, rush: null, motes: null, veil: 0, faceId: null, quick: null, stunAll: 0 };
        // how many cuts on the target: one, crossed after Crescent Moon (Kensei: always, and three ways primed), the Saint's five
        let n = def.cuts || 1;
        const primed = p.iaiPrime > 0;
        if (n === 1) n = 1 + (m.iaiExtra || 0) + (primed ? 1 : 0);
        if (primed) p.iaiPrime = 0;
        const crossMult = n > 1 && (def.cuts || 1) === 1 ? 1 + (m.iaiCross || 0) : 1;
        let landed = 0;
        const tx = t ? t.x : sx + cs * L * 0.6, tz = t ? t.z : sz + sn * L * 0.6;
        for (const e of this.enemies) {
          if (e.dead || e.state === 'spawn') continue;
          const rx = e.x - sx, rz = e.z - sz;
          const along = rx * cs + rz * sn;
          if (along < -e.radius || along > L + e.radius) continue;
          if (Math.abs(rz * cs - rx * sn) > def.width / 2 + e.radius) continue;
          const at = Math.max(0, Math.min(1, along / Math.max(0.1, L))) * def.duration;
          this.delayed.push({ t: at + 0.02, kind: 'kitHit', id: e.id, dmg, slot });
          landed++;
        }
        // the crossing cuts, on the target and what stands right by it
        for (let i = 1; i < n; i++) {
          for (const e of this.enemies) {
            if (e.dead || e.state === 'spawn' || dist(e.x, e.z, tx, tz) > 2.2 + e.radius) continue;
            this.delayed.push({ t: def.duration + i * def.gap, kind: 'kitHit', id: e.id, dmg: dmg * crossMult, slot });
          }
        }
        if (landed) {
          if (def.refund > 0) p.cd[slot] = Math.max(0, (p.cd[slot] || 0) * (1 - def.refund)); // a share of it back
          if (m.iaiStep > 0 && p.cd.e > 0) this.cdShave('e', m.iaiStep);
        }
        const r1 = (v) => Math.round(v * 10) / 10;
        this.emit('cast', { slot, fx: 'iaidash', x: sx, z: sz, ex: r1(end.x), ez: r1(end.z), tx: r1(tx), tz: r1(tz), cuts: n, gap: def.gap, dur: def.duration, saint: (def.cuts || 1) > 1 || undefined, hit: landed > 0 || undefined });
        return true;
      }
      case 'iaimoon': {
        // (1.31.1) Crescent Moon: a spinning cut round him, and a crescent of steel thrown toward the cursor
        p.castLock = 0.12;
        p.facing = a;
        const hits = this.novaHit(slot, def, dmg, c.radius, true, false);
        const W = def.wave;
        this.shot2(p, a, { speed: W.speed, range: W.range, radius: W.radius, pierce: 999, fx: 'moon' }, dmg, slot, {});
        p.iaiPrime = def.prime;
        this.emit('cast', { slot, fx: 'iaimoon', x: p.x, z: p.z, radius: c.radius, dir: Math.round(a * 100) / 100 });
        if (this.battleRhythm) this.battleRhythm(slot, hits);
        return true;
      }
      case 'iai': {
        // the cut's centre: the enemy by the cursor or the nearest one, else the point the cursor gives (within reach)
        const t = this.kitTarget(x, z, range);
        const at = t ? { x: t.x, z: t.z } : c.aimPoint();
        const base = dAtan2(at.z - p.z, at.x - p.x);
        if (Number.isFinite(base) && !p.hold) p.facing = base;
        p.castLock = 0.06; // almost none: it should flow
        let n = def.cuts || 1;
        const primed = p.iaiPrime > 0;
        if (n === 1) n = 1 + (m.iaiExtra || 0) + (primed ? 1 : 0); // a cross after Crescent Moon (Kensei: always, and three ways primed)
        if (primed) p.iaiPrime = 0;
        const mult = n > 1 && (def.cuts || 1) === 1 ? 1 + (m.iaiCross || 0) : 1;
        const cuts = [];
        for (let i = 0; i < n; i++) {
          // one cut leans across the line to it; a cross is two at right angles; more spread evenly round it
          const ang = (Number.isFinite(base) ? base : p.facing) + (n === 1 ? 0.55 : n === 2 ? (i ? -Math.PI / 4 : Math.PI / 4) : (i * Math.PI) / n + 0.3);
          cuts.push({ x: Math.round(at.x * 10) / 10, z: Math.round(at.z * 10) / 10, a: Math.round(ang * 100) / 100, len: def.len, at: i * 0.05 });
          const cs = dCos(ang), sn = dSin(ang);
          let landed = 0;
          for (const e of this.enemies) {
            if (e.dead || e.state === 'spawn') continue;
            const rx = e.x - at.x, rz = e.z - at.z;
            const along = rx * cs + rz * sn;
            if (Math.abs(along) > def.len / 2 + e.radius) continue;
            if (Math.abs(rz * cs - rx * sn) > def.width / 2 + e.radius) continue;
            this.hitEnemy(e, dmg * mult, { source: slot });
            landed++;
          }
          if (landed && m.iaiStep > 0 && p.cd.e > 0) this.cdShave('e', m.iaiStep);
        }
        this.emit('cast', { slot, fx: 'iai', x: p.x, z: p.z, cuts, saint: (def.cuts || 1) > 1 || undefined });
        return true;
      }
      case 'iaiwhirl': {
        p.castLock = 0.1;
        const hits = this.novaHit(slot, def, dmg, c.radius, true, false);
        p.iaiPrime = def.prime;
        this.emit('cast', { slot, fx: 'nova', x: p.x, z: p.z, radius: c.radius, iai: true });
        this.emit('buff', { name: 'Cross ready', x: p.x, z: p.z });
        if (this.battleRhythm) this.battleRhythm(slot, hits);
        return true;
      }
      case 'bladerise': {
        p.castLock = 0.2;
        const near = this.enemies.filter((e) => !e.dead && e.state !== 'spawn' && dist(e.x, e.z, p.x, p.z) <= c.radius + e.radius)
          .sort((u, v) => (v.def.boss ? 1 : 0) - (u.def.boss ? 1 : 0) || dist(u.x, u.z, p.x, p.z) - dist(v.x, v.z, p.x, p.z)).slice(0, def.n);
        const pts = [];
        for (const e of near) {
          const times = e.def.boss ? def.bossHits : 1;
          for (let k = 0; k < times; k++) this.delayed.push({ t: def.delay + k * 0.14, kind: 'kitHit', id: e.id, dmg, slot });
          pts.push([Math.round(e.x * 10) / 10, Math.round(e.z * 10) / 10, times]);
        }
        this.emit('cast', { slot, fx: 'bladerise', x: p.x, z: p.z, pts, delay: def.delay });
        return true;
      }
      case 'screenslash': {
        p.castLock = 0.3;
        const pts = [];
        for (const e of this.enemies) {
          if (e.dead || e.state === 'spawn' || dist(e.x, e.z, p.x, p.z) > c.radius + e.radius) continue;
          this.delayed.push({ t: def.delay, kind: 'kitHit', id: e.id, dmg, slot });
          if (pts.length < 30) pts.push([Math.round(e.x * 10) / 10, Math.round(e.z * 10) / 10]);
        }
        this.emit('cast', { slot, fx: 'screenslash', x: p.x, z: p.z, radius: c.radius, delay: def.delay, pts });
        if (def.finale && p.form && !this.recasting) this.delayed.push({ t: def.delay + 0.15, kind: 'formEnd', pid: this.cur.pid }); // (1.74.36) the finale
        return true;
      }
      case 'turret': {
        const at = c.aimPoint();
        p.castLock = 0.15;
        this.groveVolley(slot, x, z); // (2.84.0) sim/skywork.js
        this.placeTurret(at.x, at.z);
        this.emit('cast', { slot, fx: 'turret', x: at.x, z: at.z, noMove: true });
        return true;
      }
      case 'overclock': {
        p.castLock = 0.1;
        const dur = def.duration + (m.wDuration || 0);
        // (1.31.4) never a wasted song: with no spirit standing, one takes root beside her first (it used to spend
        // its whole cooldown on nothing, and in her form, where she cannot plant, it was a dead key)
        if (!this.turrets.some((t) => t.pid === this.cur.pid)) {
          const fa = p.facing || 0;
          const at = this.clampToArena(p.x + dCos(fa) * 1.6, p.z + dSin(fa) * 1.6, 0.5);
          this.placeTurret(at.x, at.z);
          this.emit('cast', { slot, fx: 'turret', x: at.x, z: at.z, noMove: true });
        }
        for (const t of this.turrets) {
          if (t.pid !== this.cur.pid) continue;
          t.fast = dur;
          t.hp = Math.min(t.maxHp, t.hp + t.maxHp * def.repair);
        }
        this.emit('cast', { slot, fx: 'overclock', x: p.x, z: p.z, noMove: true, pts: this.turrets.filter((t) => t.pid === this.cur.pid).map((t) => [Math.round(t.x * 10) / 10, Math.round(t.z * 10) / 10]) });
        return true;
      }
      case 'leycircle': {
        p.castLock = 0.15;
        const r = c.radius;
        p.ley = { x: Math.round(p.x * 100) / 100, z: Math.round(p.z * 100) / 100, r, t: def.duration + (m.wDuration || 0), dmg, next: 0.6 }; p.sigRe = { slot, until: this.time + p.ley.t, ring: true }; // (2.90.0) it goes where she goes: sim/starwork.js
        if (this.troveOn) this.troveLey(p.ley.x, p.ley.z); // (1.74) drawn on the ley node?
        this.emit('cast', { slot, fx: 'leycircle', x: p.x, z: p.z, radius: r, dur: p.ley.t, noMove: true });
        return true;
      }
      case 'leystep': {
        const len = Math.min(c.d ?? range, range), to = this.clampToArena(p.x + dCos(a) * len, p.z + dSin(a) * len, p.radius);
        const fx = p.x, fz = p.z;
        p.x = p.px = to.x;
        p.z = p.pz = to.z;
        p.moveTarget = null;
        p.castLock = 0.08;
        if (!this.recasting) { p.leyBack = { x: Math.round(fx * 100) / 100, z: Math.round(fz * 100) / 100, until: this.time + STARS.back.secs }; p.sigRe = { slot, until: p.leyBack.until, back: true }; } // (2.90.0) again: back
        this.emit('cast', { slot, fx: 'blink', x: fx, z: fz, ex: to.x, ez: to.z, ley: true });
        return true;
      }
      case 'cataclysm': {
        const at = c.aimPoint();
        p.facing = a;
        p.castLock = 0.2;
        const tele = { id: this.nextId++, kind: 'circle', friendly: true, quiet: 1, x: at.x, z: at.z, dir: 0, radius: c.radius, t: 0, dur: def.delay, parryable: false };
        this.telegraphs.push(tele);
        this.delayed.push({ t: def.delay, kind: 'quake', x: at.x, z: at.z, radius: c.radius, dmg, tele, stun: 0, slot, fx: 'leyfall', big: true }); // (2.46.0) a violet star (it landed as anybody's gold one)
        this.emit('cast', { slot, fx: 'meteor', x: at.x, z: at.z, radius: c.radius, delay: def.delay, tele: tele.id, ley: true, big: true });
        if (def.wakes && !p.form && !this.recasting) this.delayed.push({ t: def.delay + 0.05, kind: 'kitForm', pid: this.cur.pid, spec: 'leymage' });
        if (def.finale && p.form && !this.recasting) this.delayed.push({ t: def.delay + 0.15, kind: 'formEnd', pid: this.cur.pid }); // (1.74.36) the finale
        return true;
      }
      case 'dice': {
        p.castLock = 0.1;
        return this.rollDice(slot); // (2.83.0) sim/powderwork.js
      }
      case 'grapple': {
        const t = this.kitTarget(x, z, range);
        let to;
        if (t) {
          const ta = dAtan2(t.z - p.z, t.x - p.x);
          const stand = t.radius + p.radius + 0.4;
          to = this.clampToArena(t.x - dCos(ta) * stand, t.z - dSin(ta) * stand, p.radius);
          p.facing = ta;
        } else {
          const len = Math.min(c.d ?? 8, 8);
          to = this.clampToArena(p.x + dCos(a) * len, p.z + dSin(a) * len, p.radius);
          p.facing = a;
        }
        const len = dist(p.x, p.z, to.x, to.z);
        const dur = Math.max(0.12, len / 40);
        p.dash = { t: 0, dur, sx: p.x, sz: p.z, ex: to.x, ez: to.z, hit: new Set(), dmg: 0, refunded: false, slot, frost: 0, deflect: false, width: 0, empower: null, rush: null, motes: null, veil: 0, faceId: t ? t.id : null, quick: null, stunAll: 0 };
        if (t && dmg > 0) this.delayed.push({ t: dur, kind: 'kitHit', id: t.id, dmg, slot });
        p.empowerT = 4;
        p.empowerMult = 1.3;
        p.empowerCrit = true;
        p.moveTarget = null;
        this.emit('cast', { slot, fx: 'grapple', x: p.x, z: p.z, ex: to.x, ez: to.z, id: t ? t.id : null });
        return true;
      }
      case 'broadside': {
        const len = Math.min(c.d ?? range, range);
        p.facing = a;
        p.castLock = 0.15;
        const pts = [];
        for (let i = 0; i < def.n; i++) {
          const u = def.n > 1 ? (i + 1) / def.n : 1;
          const at = this.clampToArena(p.x + dCos(a) * len * u, p.z + dSin(a) * len * u, 0.5);
          const tele = { id: this.nextId++, kind: 'circle', friendly: true, x: at.x, z: at.z, dir: 0, radius: def.radius, t: 0, dur: 0.25 + i * def.gap, parryable: false };
          this.telegraphs.push(tele);
          this.delayed.push({ t: 0.25 + i * def.gap, kind: 'quake', x: at.x, z: at.z, radius: def.radius, dmg, tele, stun: 0, slot, fx: 'cannon' });
          pts.push([Math.round(at.x * 10) / 10, Math.round(at.z * 10) / 10]);
        }
        this.emit('cast', { slot, fx: 'broadside', x: p.x, z: p.z, dir: a, pts, gap: def.gap, radius: def.radius });
        return true;
      }
    }
    return false;
  },

  /** (1.31) The Grovekeeper's Sylvan Spirit: called here (a fifth sends the oldest home). */
  placeTurret(x, z) {
    const p = this.player, m = this.mods;
    const mine = this.turrets.filter((t) => t.pid === this.cur.pid);
    const max = m.turretMax || TURRET.max;
    while (mine.length >= max) {
      const old = mine.shift();
      this.turrets = this.turrets.filter((t) => t !== old);
      this.emit('turretDown', { id: old.id, x: old.x, z: old.z, quiet: true });
    }
    const hp = p.stats.maxHp * TURRET.hp * (m.turretHp || 1);
    const used = new Set(mine.map((t) => t.slot));
    let slot = 0;
    while (used.has(slot)) slot++;
    this.turrets.push({ id: this.nextId++, pid: this.cur.pid, slot, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, hp, maxHp: hp, next: 0.2, fast: 0, facing: p.facing || 0, shotT: 0 });
  },

  /** (1.31) A blow that reached one of the Grovekeeper's spirits. */
  hurtTurret(t, raw, src) {
    const h = this.heroByPid ? this.heroByPid(t.pid) : null;
    const armor = h ? h.player.stats.armor || 0 : 0;
    t.hp -= Math.max(1, raw * (100 / (100 + armor)));
    t.hurtT = 0.2;
    if (t.hp <= 0) this.breakTurret(t);
  },
  breakTurret(t) {
    if (t.dead) return;
    t.dead = true;
    this.turrets = this.turrets.filter((o) => o !== t);
    // broken, it bursts (its owner's blow)
    const h = this.heroByPid ? this.heroByPid(t.pid) : null;
    if (h) this.as(h, () => {
      const p = this.player;
      const d = (0.6 * p.stats.ad + 6 + 2.2 * p.level) * TURRET.burst;
      for (const e of this.enemies) if (!e.dead && e.state !== 'spawn' && dist(e.x, e.z, t.x, t.z) <= 3 + e.radius) this.hitEnemy(e, d, { source: 'q' });
    });
    this.emit('turretDown', { id: t.id, x: t.x, z: t.z });
  },

  /** (1.31) Enemies' arcs and circles reach the spirits standing in them too. */
  turretsInBlow(e, atk) {
    if (!this.turrets || !this.turrets.length) return;
    const a = e.aim;
    for (const t of [...this.turrets]) {
      let hit = false;
      if (atk.shape === 'arc') {
        const d = dist(t.x, t.z, e.x, e.z);
        let g = (dAtan2(t.z - e.z, t.x - e.x) - a) % TAU;
        if (g > Math.PI) g -= TAU;
        if (g < -Math.PI) g += TAU;
        hit = d <= atk.range + 0.5 && (d < e.radius + 0.8 || Math.abs(g) <= atk.angle / 2 + 0.15);
      } else if (atk.shape === 'circle') hit = dist(t.x, t.z, e.x + dCos(a) * (atk.offset || 0), e.z + dSin(a) * (atk.offset || 0)) <= atk.radius + 0.5;
      else if (atk.shape === 'ring') { const d = dist(t.x, t.z, e.x, e.z); hit = d > atk.inner - 0.3 && d <= atk.radius + 0.3; }
      if (hit) this.hurtTurret(t, atk.dmg * e.dmgMult, e);
    }
  },

  /** (1.31) Every step, for the hero being stepped: their spirits, ley circle, buffs, Elder Treant and ghost ship. */
  stepKits3(dt) {
    const p = this.player, m = this.mods;
    if (p.critBuffT > 0) p.critBuffT = Math.max(0, p.critBuffT - dt);
    if (p.dmgBuffT > 0) p.dmgBuffT = Math.max(0, p.dmgBuffT - dt);
    if (p.diceT > 0) { p.diceT = Math.max(0, p.diceT - dt); if (p.diceT <= 0) { p.diceCrit = 0; p.diceDmg = 0; } }
    if (p.iaiPrime > 0) p.iaiPrime = Math.max(0, p.iaiPrime - dt);
    if (p.turretBuffT > 0) p.turretBuffT = Math.max(0, p.turretBuffT - dt);
    // the ley circle: where it is, and whether she stands in it
    if (p.ley) {
      p.ley.t -= dt; p.ley.x = Math.round(p.x * 100) / 100; p.ley.z = Math.round(p.z * 100) / 100; // (2.90.0) under her, wherever she goes
      if (this.troveOn && this.troveOn.kind === 'dowse' && !p.dead) this.troveLey(p.ley.x, p.ley.z, true);
      if ((p.ley.next -= dt) <= 0) { p.ley.next += STARS.ring.every; this.ringPulse(); }
      if (p.spec !== 'leymage') p.ley = null; else if (p.ley.t <= 0) this.ringOpen();
    }
    const inLey = p.spec === 'leymage' && ((p.form && p.form.id === 'leymage') || p.ley);
    if (!!inLey !== !!p.inLey) { p.inLey = !!inLey; this.recalcStats(); }
    if (this.turrets && this.turrets.length) this.stepTurrets(dt);
    const F = p.form;
    if (F && F.id === 'grovekeeper') this.stepMech(dt);
    if (F && F.id === 'corsair') this.stepCannons(dt);
  },

  stepTurrets(dt) {
    const p = this.player, m = this.mods, pid = this.cur.pid;
    const qRank = (p.ranks && p.ranks.q) || 1;
    const kq = (this.spine && this.spine.q && this.spine.q.type === 'turret') ? this.spine.q : NEW_SPECS.grovekeeper.kit.q;
    const each = kq.dmg(p.stats, p.level) * rankDmg(qRank) * (m.qDmg ?? 1) * (m.turretDmg || 1) * (p.turretBuffT > 0 ? 1 + (p.turretBuffD || 0) : 1);
    const rate = Math.max(0.12, Math.min(0.9, TURRET.every / Math.max(0.5, (p.stats.as || 1) / 1.5)));
    for (const t of this.turrets) {
      if (t.pid !== pid || t.dead) continue;
      if (t.fast > 0) t.fast = Math.max(0, t.fast - dt);
      // (1.31.3) a spirit stays rooted where she called it (they used to follow her about, like copies of her)
      t.moving = false;
      if (t.hurtT > 0) t.hurtT -= dt;
      if (t.shotT > 0) t.shotT -= dt;
      t.next -= dt * (t.fast > 0 ? TURRET.overclock : 1) * (p.form && p.form.id === 'grovekeeper' && t.linked ? 1 : 1);
      if (t.next > 0) continue;
      t.next += rate;
      // bosses first, then the nearest
      let best = null, bd = Infinity;
      for (const e of this.enemies) {
        if (e.dead || e.state === 'spawn' || e.ally) continue;
        const d = dist(e.x, e.z, t.x, t.z) - e.radius;
        if (d > TURRET.range) continue;
        const score = d - (e.def.boss ? 1000 : 0);
        if (score < bd) { bd = score; best = e; }
      }
      if (!best) { t.next = Math.max(t.next, 0.2); continue; }
      t.facing = dAtan2(best.z - t.z, best.x - t.x);
      t.shotT = 0.12;
      const shots = m.turretTwin ? 2 : 1;
      for (let i = 0; i < shots; i++) this.hitEnemy(best, each, { source: 'q', turret: true });
      this.emit('turretShot', { id: t.id, x: t.x, z: t.z, tx: Math.round(best.x * 10) / 10, tz: Math.round(best.z * 10) / 10 });
    }
  },

  /** (1.31) The Elder Treant: its thorns, and its bark (see absorbMech). */
  stepMech(dt) {
    const p = this.player, F = p.form, M = NEW_FORMS.grovekeeper.mech;
    if (!F.mech) F.mech = { hp: p.stats.maxHp * M.hp, max: p.stats.maxHp * M.hp, next: 0 };
    F.mech.next -= dt;
    if (F.mech.next > 0) return;
    F.mech.next += M.every;
    const near = this.enemies.filter((e) => !e.dead && e.state !== 'spawn' && dist(e.x, e.z, p.x, p.z) <= M.range + e.radius)
      .sort((u, v) => (v.def.boss ? 1 : 0) - (u.def.boss ? 1 : 0) || dist(u.x, u.z, p.x, p.z) - dist(v.x, v.z, p.x, p.z)).slice(0, M.targets);
    if (!near.length) return;
    const rank = (p.ranks && p.ranks.r) || 1;
    const d = M.dmg(p.stats, p.level) * rankDmg(rank) * (this.mods.rDmg ?? 1);
    for (const e of near) this.hitEnemy(e, d, { source: 'r' });
    this.emit('mechFire', { x: p.x, z: p.z, pts: near.map((e) => [Math.round(e.x * 10) / 10, Math.round(e.z * 10) / 10]) });
  },
  /** (1.31) A blow on the Elder Treant: its bark takes it (true when it took all of it). */
  absorbMech(dmg) {
    const p = this.player, F = p.form;
    if (!F || F.id !== 'grovekeeper' || !(dmg > 0)) return false;
    if (!F.mech) F.mech = { hp: p.stats.maxHp * NEW_FORMS.grovekeeper.mech.hp, max: p.stats.maxHp * NEW_FORMS.grovekeeper.mech.hp, next: 0 };
    F.mech.hp -= dmg;
    this.emit('mechHit', { x: p.x, z: p.z, amount: Math.round(dmg), left: Math.max(0, Math.round(F.mech.hp)) });
    if (F.mech.hp <= 0) this.delayed.push({ t: 0, kind: 'kitFormEnd', pid: this.cur.pid, why: 'broken' });
    return true;
  },
  /** (1.31) The Elder Treant bursts into a storm of thorns as it ends. */
  mechBoom() {
    const p = this.player, B = NEW_FORMS.grovekeeper.mech.boom;
    const rank = (p.ranks && p.ranks.r) || 1;
    const d = B.dmg(p.stats, p.level) * rankDmg(rank) * (this.mods.rDmg ?? 1);
    for (const e of this.enemies) if (!e.dead && e.state !== 'spawn' && dist(e.x, e.z, p.x, p.z) <= B.radius + e.radius) this.hitEnemy(e, d, { source: 'r' });
    this.emit('cast', { slot: 'r', fx: 'thornstorm', x: p.x, z: p.z, radius: B.radius, noMove: true });
  },

  /** (1.31) The Ghost Captain's ship: cannonballs on the nearest enemies, on their own. */
  stepCannons(dt) {
    const p = this.player, F = p.form, C = NEW_FORMS.corsair.cannons;
    F.cannonT = (F.cannonT || 0) + dt;
    if (F.cannonT < C.every) return;
    F.cannonT -= C.every;
    const near = this.enemies.filter((e) => !e.dead && e.state !== 'spawn' && dist(e.x, e.z, p.x, p.z) <= C.range + e.radius)
      .sort((u, v) => (v.def.boss ? 1 : 0) - (u.def.boss ? 1 : 0) || dist(u.x, u.z, p.x, p.z) - dist(v.x, v.z, p.x, p.z)).slice(0, C.targets);
    if (!near.length) return;
    const rank = (p.ranks && p.ranks.r) || 1;
    const d = C.dmg(p.stats, p.level) * rankDmg(rank) * (this.mods.rDmg ?? 1);
    for (const t of near) {
      for (const e of this.enemies) if (!e.dead && e.state !== 'spawn' && dist(e.x, e.z, t.x, t.z) <= C.radius + e.radius) this.hitEnemy(e, d, { source: 'r' });
    }
    this.emit('cannons', { pts: near.map((e) => [Math.round(e.x * 10) / 10, Math.round(e.z * 10) / 10]), radius: C.radius });
  },

  /** (2.44.0) The die a Ghost Captain rolls loads his ship: that many guns fire one after another. His ultimate dealt less than the hero did without it (tools/kitaudit.mjs). */
  loadGuns(n) {
    const C = NEW_FORMS.corsair.cannons;
    for (let i = 0; i < n; i++) this.delayed.push({ t: 0.15 + i * C.gap, kind: 'gunBall', pid: this.cur.pid, i });
    this.emit('path', { k: 'guns', spec: 'corsair', x: Math.round(this.player.x * 10) / 10, z: Math.round(this.player.z * 10) / 10, n });
  },
  gunBall(d) {
    const p = this.player, C = NEW_FORMS.corsair.cannons;
    if (p.dead) return;
    const near = this.enemies.filter((e) => !e.dead && e.state !== 'spawn' && dist(e.x, e.z, p.x, p.z) <= C.range + e.radius)
      .sort((u, v) => (v.def.boss ? 1 : 0) - (u.def.boss ? 1 : 0) || dist(u.x, u.z, p.x, p.z) - dist(v.x, v.z, p.x, p.z));
    if (!near.length) return;
    const t = near[0].def.boss ? near[0] : near[d.i % Math.min(3, near.length)];
    const dmg = C.dmg(p.stats, p.level) * C.ball * rankDmg((p.ranks && p.ranks.r) || 1) * (this.mods.rDmg ?? 1);
    for (const e of this.enemies) if (!e.dead && e.state !== 'spawn' && dist(e.x, e.z, t.x, t.z) <= C.radius + e.radius) this.hitEnemy(e, dmg, { source: 'r' });
    this.emit('cannons', { pts: [[Math.round(t.x * 10) / 10, Math.round(t.z * 10) / 10]], radius: C.radius });
  },

  /** (1.31) The delayed parts of the new skills (stepDelayed hands them here). Returns true when it handled it. */
  landKit3(d) {
    if (d.kind === 'gunBall') { this.gunBall(d); return true; }
    if (d.kind === 'kitHit') {
      const e = this.enemyById(d.id);
      if (e && !e.dead) this.hitEnemy(e, d.dmg, { source: d.slot || 'q' });
      return true;
    }
    if (d.kind === 'kitForm') {
      if (!this.player.form) this.enterForm(d.spec);
      return true;
    }
    if (d.kind === 'kitFormEnd') {
      if (this.player.form) this.leaveForm(d.why || 'time');
      return true;
    }
    return false;
  },

  /** (1.31) A skill was cast: the Corsair's die. Returns a damage factor. */
  castLuck(slot) {
    const p = this.player, m = this.mods;
    if (!['q', 'w', 'e', 'r'].includes(slot) || this.recasting) return 1;
    if (m.luck > 0) {
      let roll = 1 + Math.floor(this.rng() * 6);
      if (p.sureSix) { p.sureSix = undefined; roll = 6; } // (2.42.0) Stolen Luck (sim/pathkit.js)
      if (p.form && p.form.id === 'corsair') this.loadGuns(roll >= m.luck ? 6 : roll);
      if (p.spec === 'corsair') this.luckTurns(roll); // (2.78.0)
      if (roll >= m.luck) {
        if (p.spec === 'corsair') this.healPlayer(p.stats.maxHp * CLOSE_CALL.mend); // (2.78.0)
        p.cd[slot] = 0;
        this.emit('jackpot', { x: p.x, z: p.z, slot, roll });
        this.emit('buff', { name: 'Jackpot!', x: p.x, z: p.z });
        return 2;
      }
    }
    return 1;
  },
};
