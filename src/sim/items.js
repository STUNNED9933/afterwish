import { dExp, dLog2 } from './dmath.js'; // (level 200)
import { CLASS_STATS, mainStats } from './apstats.js'; // (level 200)
import { makePiece, pieceStats, setEffects, tierFor, tierOfOld, convertOld, STARTER_TIER, refresh, fitFlames, atkKey } from './gear.js'; // (gear rework)
import { ORE_MISC } from './gearsources.js'; // (gear rework, stage 4) each tier's Ore
// Gear: slots, rarities, stat rolls, upgrades, scrap, loot caches.

export const SLOTS = ['weapon', 'helm', 'chest', 'boots', 'ring'];
export const SLOT_NAMES = { weapon: 'Weapon', helm: 'Helm', chest: 'Armor', boots: 'Boots', ring: 'Ring' };

// base:   value on an item-level 1 common item when this is the main stat
// growth: extra fraction per item level
// weight: how much one point is worth when scoring an item (used for the upgrade arrow)
export const STATS = {
  ad: { label: 'Attack', base: 9, growth: 0.17, weight: 3 }, // (level 200) MapleStory's Attack (it was Attack Damage)
  sp: { label: 'Magic Attack', base: 9, growth: 0.17, weight: 3 }, // and Magic Attack (it was Spell Power) // only on staves; powers the Mage like Attack Damage
  hp: { label: 'Health', base: 38, growth: 0.17, weight: 0.33 },
  armor: { label: 'Armor', base: 7, growth: 0.14, weight: 1.4 },
  as: { label: 'Attack Speed', base: 6, growth: 0.04, weight: 1.1, pct: true },
  ms: { label: 'Move Speed', base: 4, growth: 0.03, weight: 1.3, pct: true },
  // (level 200) Ko Ko, 13 December 2026: "i would like the gears are quite strong right now and i wanted to lower the number
  // of multipliers from things like crit rate or crit damage ... players need spaces to push their damage to the limit
  // (with good rotations rather than brute force stat check with gear)" and "ability haste should also be reduced in the
  // game as abilites reach 1 sec cd too easily". Crit lines are 30% of what they were (base 5: Level 100 Immortal gear about 50% crit, not 115%), haste 62.5% (base 8).
  haste: { label: 'Cooldown Reset', base: 5, growth: 0.05, weight: 1 },
  crit: { label: 'Crit Chance', base: 1.5, growth: 0.03, weight: 1.3, pct: true },
  // (level 200) MapleStory's stats (sim/apstats.js): a piece rolls its class's main stat from Uncommon, and the
  // secondary from Epic. About 37 of the main stat on a level 100 Immortal piece.
  str: { label: 'STR', base: 2, growth: 0.1, weight: 1.2 },
  dex: { label: 'DEX', base: 2, growth: 0.1, weight: 1.2 },
  int: { label: 'INT', base: 2, growth: 0.1, weight: 1.2 },
  luk: { label: 'LUK', base: 2, growth: 0.1, weight: 1.2 },
  // (gear rework, sim/gear.js) what flames and set effects give: never rolled as an old line
  allStat: { label: 'All Stats', base: 0, growth: 0, weight: 4 },
  allPct: { label: 'All Stats', base: 0, growth: 0, weight: 30, pct: true },
  boss: { label: 'Boss Damage', base: 0, growth: 0, weight: 12.5, pct: true }, // (2.12.2) bosses only: half of Damage's worth (as Combat Power counts it)
  dmg: { label: 'Damage', base: 0, growth: 0, weight: 25, pct: true },
  ied: { label: 'Armor Penetration', base: 0, growth: 0, weight: 15, pct: true },
  hpPct: { label: 'Health', base: 0, growth: 0, weight: 8, pct: true },
};
// (1.104) Lifesteal is gone. Ko Ko, 13 December 2026: "i would like to delete the lifesteal stat completely as it is
// too strong. Instead, classes will have certain skills that has a small chance to restore a small percentage of their
// max hp (like maplestory)" (sim/mend.js). Nothing rolls it now; a piece that carries it has that line made into
// another stat at the same quality of roll (migrateItem, below), by its slot.
const OLD_LIFESTEAL = { base: 2, growth: 0.01 };
/** What a Lifesteal line becomes, by slot: the stat that took its place in that slot's order. */
export const LIFESTEAL_TO = { weapon: 'hp', helm: 'as', chest: 'crit', boots: 'armor', ring: 'hp' };
export const STAT_KEYS = Object.keys(STATS);

const MAIN_STAT = { weapon: 'ad', helm: 'hp', chest: 'armor', boots: 'ms', ring: 'haste' };

// Every slot has one main stat and a fixed order of bonus stats. A rarity with
// n bonus stats gets the first n of them, so a higher rarity has everything the
// rarity below has, plus more.
export const BONUS_STATS = {
  weapon: ['as', 'crit', 'hp', 'haste'], // (1.104) each 'lifesteal' here became the stat LIFESTEAL_TO names
  helm: ['armor', 'haste', 'crit', 'as'],
  chest: ['hp', 'crit', 'haste', 'as'],
  boots: ['as', 'hp', 'armor', 'crit'],
  ring: ['crit', 'hp', 'ad', 'as'],
};

// How rarity works:
//   mult     multiplies every stat on the item. Rolls only vary by +/-ROLL_SPREAD,
//            and the gaps between multipliers are wider than that, so at the same
//            item level and slot a higher rarity is never worse in ANY stat.
//   affixes  number of bonus stats on top of the main stat.
//   prefix   goes in front of the item name.
//   weight   drop chance relative to the others.
// There are no negative stats on any item.
// (0.43: +/-8%, up from 6%, so rerolling a line for a better number is worth doing. The narrowest
// gap between two rarities is 21%, and 1.08 / 0.92 is under 1.18, so the rule above still holds,
// whole-number rounding included.)
export const ROLL_SPREAD = 0.08;
export const RARITIES = [
  { key: 'common', prefix: '', name: 'Common', color: '#b9bdc7', mult: 1, affixes: 0, weight: 50 },
  { key: 'uncommon', prefix: 'Fine', name: 'Uncommon', color: '#58c98b', mult: 1.25, affixes: 1, weight: 28 },
  { key: 'rare', prefix: 'Superior', name: 'Rare', color: '#5aa2ff', mult: 1.55, affixes: 2, weight: 14 },
  { key: 'epic', prefix: 'Exalted', name: 'Epic', color: '#b97aff', mult: 1.9, affixes: 3, weight: 5.5 },
  // (0.30: Ancient, the old Legendary, moved above Mythic, just below Immortal: see migrateItem)
  { key: 'mythic', prefix: 'Mythic', name: 'Mythic', color: '#ef6bd6', /* (2.6.8) pink, not red: red reads as a minus */ mult: 2.3, affixes: 3, weight: 1.8 },
  { key: 'ancient', prefix: 'Ancient', name: 'Ancient', color: '#ffa53a', mult: 2.8, affixes: 4, weight: 0.5 },
  // weight 0: since 0.32 an Immortal never comes from an ordinary roll, only from the endgame sources that ask for one
  // (The Unmade, Remnants, the Warden's Cache, radiant chests on tier IV and up).
  // (0.43: radiant gold, not the old pale teal, which was too easy to mistake for Common; the gear screen also gives it a moving border)
  { key: 'immortal', prefix: '', name: 'Immortal', color: '#ffd24a', mult: 3.4, affixes: 4, weight: 0, effect: true },
  // (0.71) Eternal: only from the Granted, in Caelum, and never from a roll (see eternal.js). White and red.
  { key: 'eternal', prefix: '', name: 'Eternal', color: '#ff3d4f', mult: 4.4, affixes: 4, weight: 0, eternal: true },
];
export const IMMORTAL = 6;
export const ETERNAL_RARITY = 7;

// Special effects. Every Immortal item carries the effect for its slot, and the
// effect plays to the class wearing it: a bow's storm rides on basic attacks,
// daggers and staves reward abilities, and so on. `byClass` overrides the plain
// name, item name and text for one class. The game logic lives in sim/world.js
// (search for `mods.<key>`); effectFor() below picks the right text.
const ESCAPE = { warrior: 'Breakthrough', archer: 'Evasive Roll', rogue: 'Nightstep', mage: 'Starwake' };
export const EFFECTS = {
  stormcaller: {
    slot: 'weapon',
    name: 'Stormcaller',
    itemName: 'Stormcaller',
    desc: 'Every 4th basic attack calls lightning for [150%] attack damage on your target and enemies near it.',
    byClass: {
      warrior: { name: 'Stormcaller', itemName: 'Stormcaller', desc: 'Cleave and Whirlwind call lightning down on every enemy they hit (up to 6), for [60%] attack damage each. The bigger the crowd, the bigger the storm.' },
      archer: { name: 'Stormstring', itemName: 'Stormstring', desc: 'Every 4th basic attack calls lightning for [150%] attack damage on your target and enemies near it. Barrage arrows count.' },
      rogue: { name: 'Nightfang', itemName: 'Nightfang', desc: 'Your abilities deal [40%] more when they crit, and every ability crit takes 1 second off Nightstep.' },
      mage: { name: 'Wishfall', itemName: 'Wishfall', desc: 'Every third ability you cast calls a shard of the fallen star down on your cursor a moment later, for [160%] spell power around it.' },
    },
  },
  undying: {
    slot: 'helm',
    name: 'Undying',
    itemName: 'Crown of the Undying',
    // (0.61.5) was a cheat-death; every Immortal is about damage now (defence only where it turns into damage)
    desc: 'Every enemy that falls within 8 m of you makes you deal [4%] more damage for 6 seconds, up to 10 times ([4%*10]).',
  },
  retribution: {
    slot: 'chest',
    name: 'Retribution',
    itemName: 'Aegis of Retribution',
    desc: 'Every parry releases a shockwave for [120%] attack damage around you. Perfect parries deal [200%].',
    byClass: {
      archer: { desc: 'Every parry looses a bolt of starlight at the nearest enemy within 12 m, for [150%] attack damage ([250%] on a perfect parry).' },
      mage: { desc: 'Every parry looses a bolt of starlight at the nearest enemy within 12 m, for [150%] spell power ([250%] on a perfect parry).' },
    },
  },
  slipstream: {
    slot: 'boots',
    name: 'Slipstream',
    itemName: 'Slipstream Treads',
    desc: 'A perfect parry or perfect dodge gives +[40%] move speed and +[30%] attack speed for 4 seconds.',
    byClass: {
      rogue: { desc: 'A perfect parry or perfect dodge gives +[40%] move speed for 4 seconds, and your ability cooldowns run [60%] faster meanwhile.' },
      mage: { desc: 'A perfect parry or perfect dodge gives +[40%] move speed for 4 seconds, and your ability cooldowns run [60%] faster meanwhile.' },
    },
  },
  // Unique Immortals (0.31): one from each Remnant, never from anywhere else. Any class can wear them.
  oathsignet: {
    slot: 'ring', unique: 'boss',
    name: "Oathbreaker's Signet",
    itemName: "Oathbreaker's Signet",
    desc: 'A perfect parry calls the broken oath down: a spectral blade strikes every enemy within 6 m for [250%] attack damage.',
  },
  sporeheart: {
    slot: 'chest', unique: 'boss2',
    name: 'Sporeheart',
    itemName: 'Sporeheart',
    desc: 'Every 4 seconds, spores burst from you: every enemy within 6 m takes [120%] of your attack damage or spell power (whichever is higher) and takes [10%] more damage for 4 seconds.',
  },
  unwished: {
    slot: 'helm', unique: 'boss3',
    name: 'The Unwished Crown',
    itemName: 'The Unwished Crown',
    desc: 'You deal [12%] more damage to bosses. Each Doom aimed at you that you avoid makes you deal a further [25%] for 6 seconds.',
  },
  // Edric's Colours (0.47): the reward from Bram, never a drop. The blade for a warrior, the ring for anyone else.
  edric: {
    slot: 'weapon', unique: 'quest',
    name: 'Blue Trim',
    itemName: "Edric's Sword",
    byClass: { archer: { itemName: "Edric's Bow" }, rogue: { itemName: "Edric's Daggers" }, mage: { itemName: "Edric's Staff" }, mender: { itemName: "Edric's Bell" } }, // (2.77.2) Bram makes his sword over for whoever you are
    desc: 'Bram made it; Edric kept it. Every perfect parry adds [12%] damage for 8 seconds (up to 3 times), and strikes the enemy you parried for [150%] attack damage.',
  },
  bluetrim: {
    slot: 'ring', unique: 'quest',
    name: 'Keep the Gate',
    itemName: "Edric's Colours",
    desc: 'A ring of blue cloth and steel. While above 70% health you deal [18%] more damage.',
  },
  timekeeper: {
    slot: 'ring',
    name: 'Timekeeper',
    itemName: 'The Timekeeper',
    desc: 'Slowed time lasts [60%] longer. Every kill takes [s0.5] second{s} off your ability cooldowns, and so does every 4% of a boss\'s health you take away.',
  },
};

// --- Subclass Immortals (0.32) ---------------------------------------------
// From level 15, an Immortal's effect is the one for the subclass you play, made to fit how it fights
// (before that, the class effect above). The item keeps its slot and name; only the effect follows you.
export const SPEC_IMMORTALS = {
  berserker: {
    weapon: { name: 'Bloodreaver', desc: 'While Bloodied, Bloodletter and Whirlwind deal [25%] more, and Bloodletter comes back twice as fast.', apply: (m) => { m.bloodQW += 0.25; m.bloodQcd = true; } },
    helm: { name: 'Crown of the Last Breath', desc: "You deal [3%] more damage for every 10% of health you are missing (up to [3%*9]), and Blood Rage's last breath gives you [s3] seconds of Crimson Oath.", apply: (m) => { m.missingDmg = Math.max(m.missingDmg, 0.03); m.lastBreathOath = 3; } },
    chest: { name: 'Scarred Hauberk', desc: 'While Bloodied, you deal a further [15%] damage.', apply: (m) => { m.lowHpDmg += 0.15; } },
    boots: { name: 'Red Stride', desc: 'While Bloodied, Bloodletter and Whirlwind deal [15%] more, and Whirlwind spins [s1] second{s} longer.', apply: (m) => { m.bloodQW += 0.15; m.wSpinTime += 1; } },
    ring: { name: 'Oathblood Signet', desc: 'While Crimson Oath is on, you deal [15%] more damage, and its roar (each time you turn it on) deals [100%] more.', apply: (m) => { m.oathDmg += 0.15; m.oathRoar += 1; } }, // (0.71.2) for the toggle
  },
  bulwark: {
    weapon: { name: 'Wardbreaker', desc: 'Cleave strikes a second time for [60%], and enemies you have taunted take [20%] more damage from everyone.', apply: (m) => { m.qEcho = Math.max(m.qEcho, 0.6); m.tauntVuln += 0.2; } },
    helm: { name: 'Crown of the Iron Answer', desc: 'Blocking a red attack with Iron Answer gives [1+n2] Reckoning stacks, and the enemy you Broke takes [20+15%] more damage instead of 20%.', apply: (m) => { m.blockReckon += 2; m.brokenVuln = Math.max(m.brokenVuln, 0.15); } },
    chest: { name: 'Bastion Plate', desc: 'Hold the Line lasts [s3] seconds longer, and while it holds, Weight of Iron counts your armor [60%] more toward your damage.', apply: (m) => { m.bastionIron = Math.max(m.bastionIron, 0.6); m.rDuration += 3; } },
    boots: { name: 'Unyielding Greaves', desc: 'Parrying no longer slows you, and every parry or block takes [s1] second{s} off Whirlwind.', apply: (m) => { m.parryFree = true; m.parryCdrW += 1; } },
    ring: { name: "Warden's Seal", desc: 'Reckoning gains a stack for every [/10:5%] of your health lost (instead of 10%) and holds [n2] more.', apply: (m) => { m.reckonHp = 0.05; m.reckonMaxAdd += 2; } },
  },
  sharpshooter: {
    weapon: { name: 'Farstring', desc: 'Long Watch goes up to [40+30%] more damage (instead of 40%).', apply: (m) => { m.farShotMax += 0.3; } },
    helm: { name: "Hawk's Hood", desc: 'Deadeye comes back [-35%] sooner and deals [15%] more.', apply: (m) => { m.rCd *= 0.65; m.rDmg *= 1.15; } },
    chest: { name: "Rangekeeper's Coat", desc: 'While no enemy is within 6 m of you, you deal [15%] more damage.', apply: (m) => { m.farDmg += 0.15; } },
    boots: { name: 'Quickstep Boots', desc: "Evasive Roll comes back [-30%] sooner, and for as long as its attack speed lasts you deal [20%] more damage.", apply: (m) => { m.eCd *= 0.7; m.rushDmg += 0.2; } },
    ring: { name: 'Bullseye Loop', desc: 'Ricochet always crits and deals [30%] more to enemies more than 10 m from you.', apply: (m) => { m.qCrit = true; m.qFar += 0.3; } },
  },
  windrunner: {
    weapon: { name: 'Galestring', desc: "Tailwind's on-hit damage is [50%] higher.", apply: (m) => { m.tailwind *= 1.5; } },
    helm: { name: 'Eye of the Gale', desc: 'Hurricane looses [n1] more arrow{s}, and its arrows deal [25%] more.', apply: (m) => { m.hurricaneExtra += 1; m.hurricaneDmg *= 1.25; } },
    chest: { name: 'Windwoven Vest', desc: "+[12%] attack speed, and Hurricane's arrows deal [15%] more.", apply: (m) => { m.asMult *= 1.12; m.hurricaneDmg *= 1.15; } },
    boots: { name: 'Zephyr Treads', desc: "Tailwind's on-hit damage is [25%] higher, and every basic attack with Tailwind takes [0.3+s0.2] seconds off Evasive Roll (instead of 0.3).", apply: (m) => { m.tailwind *= 1.25; m.tailwindCdr = Math.max(m.tailwindCdr, 0.5); } },
    ring: { name: 'Storm Sigil', desc: 'Barrage looses [n3] more arrows.', apply: (m) => { m.wExtra += 3; } },
  },
  assassin: {
    weapon: { name: 'Nightfang', desc: "Shadowstrike's double damage works below [30+10%] health (instead of 30%), and your crits deal a further [25%].", apply: (m) => { m.qExecute += 0.1; m.critMult += 0.25; } },
    helm: { name: 'Mask of the Unseen', desc: "Ambush's empowered ability deals [75+50%] more (instead of 75%).", apply: (m) => { m.eEmpower += 0.5; } },
    chest: { name: 'Shroud of Last Rites', desc: 'Every Clean Kill makes you deal [8%] more damage for 6 seconds, up to 5 times ([8%*5]).', apply: (m) => { m.killSurge = Math.max(m.killSurge, 0.08); } },
    boots: { name: 'Silent Step', desc: 'Shadowstrike leaps [50%] further and deals [20%] more, and Ambush comes back [-30%] sooner.', apply: (m) => { m.qRange *= 1.5; m.qDmg *= 1.2; m.eCd *= 0.7; } },
    ring: { name: 'Contract Seal', desc: 'Every Clean Kill also takes [s8] seconds off Requiem.', apply: (m) => { m.killResetR += 8; } },
  },
  shadowdancer: {
    weapon: { name: 'Starglass Edge', desc: 'Starglass Kunai deal [40%] more, and each shadow throws two.', apply: (m) => { m.veilKunai += 0.4; m.kunaiTwice = true; } },
    helm: { name: 'Mirror Veil', desc: 'Shadows last [s3] seconds longer, and a shadow of yours bursts into starglass as it fades: everything within 3 m takes 100% of a Starglass Kunai.', apply: (m) => { m.shadowDur += 3; m.shadowFade = true; /* (1.74.38) was: Night's Verdict [s1] second longer (autopilot) */ } },
    chest: { name: 'Shadowweave', desc: 'You deal [20%] more damage while a shadow of yours stands.', apply: (m) => { m.veilDmg += 0.2; } },
    boots: { name: 'Twinstep', desc: 'Cast Shadow comes back [-40%] sooner.', apply: (m) => { m.wCd *= 0.6; } },
    ring: { name: 'Loop of the Second Death', desc: "The Shadowmark bursts for a further [25%], and Night's Verdict comes back [-25%] sooner.", apply: (m) => { m.rMark += 0.25; m.rCd *= 0.75; } },
  },
  pyromancer: {
    weapon: { name: 'Emberheart', desc: 'Burns stack [n30] higher, and every stack burns [20%] more.', apply: (m) => { m.burnMax += 3; m.burnMult *= 1.2; } },
    helm: { name: 'Crown of Cinders', desc: 'Line of Fire burns [50%] wider, and Searing Chain sets [2+n2] burns instead of 2.', apply: (m) => { m.wRadius *= 1.5; m.chainBurn = Math.max(m.chainBurn || 0, 4); } },
    chest: { name: 'Ashen Robe', desc: 'For each burning enemy within 8 m, you deal [4%] more damage (up to [4%*6]).', apply: (m) => { m.burnRage += 0.04; } },
    boots: { name: 'Cinderwalk', desc: 'Searing Chain comes back [-30%] sooner and deals [25%] more.', apply: (m) => { m.qCd *= 0.7; m.qDmg *= 1.25; } },
    ring: { name: 'Seal of the Second Sun', desc: 'The Phoenix comes back [-40%] sooner, and Rebirth Nova deals [70%] more.', apply: (m) => { m.rCd *= 0.6; m.rDmg *= 1.7; } },
  },
  frostbinder: {
    weapon: { name: 'Rimecaller', desc: 'Frost Lance gives [n3] Hoarfrost instead of 2, and Shatter deals [30%] more.', apply: (m) => { m.qFrost = Math.max(m.qFrost, 3); m.frostDmg *= 1.3; } },
    helm: { name: 'Glacial Crown', desc: 'Frozen enemies stay frozen [50%] longer, and Brittle bosses take [15+10%] more (instead of 15%).', apply: (m) => { m.frostFreeze *= 1.5; m.brittle = Math.max(m.brittle, 0.25); } },
    chest: { name: 'Rimeguard Mantle', desc: 'Every Shatter makes you deal [4%] more damage for 6 seconds, up to 5 times ([4%*5]).', apply: (m) => { m.shatterSurge = Math.max(m.shatterSurge, 0.04); } },
    boots: { name: 'Frostwalkers', desc: "Rimestep's ice double gives [n2] more Hoarfrost, and Rimestep comes back [-30%] sooner.", apply: (m) => { m.moteFrost = Math.max(m.moteFrost, 2); m.eCd *= 0.7; } },
    ring: { name: "Winter's Loop", desc: "Frozen Orb comes back [-30%] sooner, and its shattering burst gives [n3] Hoarfrost.", apply: (m) => { m.wCd *= 0.7; m.orbBurstFrost = Math.max(m.orbBurstFrost, 3); } },
  },
};

/**
 * The effect as the given class (and subclass, from level 15) gets it: { key, slot, name, itemName, desc }.
 * Unique Immortals (a Remnant's own) are the same for everyone.
 */
export function effectFor(key, cls, spec = null, k = 1, html = false) {
  const e = EFFECTS[key];
  if (!e) return null;
  const base = Object.assign({ key, slot: e.slot, name: e.name, itemName: e.itemName, desc: e.desc }, (e.byClass && e.byClass[cls]) || {});
  const s = !e.unique && spec && SPEC_IMMORTALS[spec] && SPEC_IMMORTALS[spec][e.slot];
  const out = s ? Object.assign(base, { name: s.name, desc: s.desc, spec }) : base;
  out.desc = passiveText(out.desc, k, html); // (0.67) its numbers worked out for the item's stars
  return out;
}

/**
 * (0.67) A passive's text with its numbers worked out for potency `k` (1 to 2: see starPotency). The
 * written text marks each number the stars grow, in brackets, by how it grows, the same way applyPotent
 * and world.js pot() grow the real values:
 *   [25%]     a share: 25% at 1x, 50% at 2x            [20+15%]  20% plus a share that grows: 35%, then 50%
 *   [-40%]    a cut (a cooldown 40% shorter), grown as speed so it never reaches 100%: 57% at 2x
 *   [n3]      a count, kept whole: 3, then 6           [4+n2]    4 plus a count that grows: 6, then 8
 *   [s3]      seconds: 3, then 6                       [0.3+s0.2] 0.3 s plus seconds that grow: 0.5, then 0.7
 *   [/10:5%]  "every 5% (instead of 10%)", grown as how often: 3.3% at 2x
 *   [3%*9]    a share times a fixed count (3% a step, up to 9 steps: 27%, then 54%)
 * `{s}` after a number makes the next word plural unless that number is 1. With `html`, a number the stars
 * have grown is wrapped in <b class="pot"> (gold in the tooltip).
 */
export function passiveText(desc, k = 1, html = false) {
  if (!desc) return desc;
  const fmt = (v) => `${+v.toFixed(v % 1 ? 1 : 0)}`;
  let last = 2;
  const out = desc.replace(/\[([^\]]+)\]|\{s\}/g, (all, t) => {
    if (!t) return last === 1 ? '' : 's';
    let m, v, v1, unit = '%';
    const calc = (kk) => {
      if ((m = t.match(/^(-?)(\d+(?:\.\d+)?)%$/))) {
        const x = Number(m[2]) / 100;
        return m[1] ? (1 - 1 / (1 + (1 / (1 - x) - 1) * kk)) * 100 : x * kk * 100;
      }
      if ((m = t.match(/^(\d+(?:\.\d+)?)\+(\d+(?:\.\d+)?)%$/))) return Number(m[1]) + Number(m[2]) * kk;
      if ((m = t.match(/^(\d+(?:\.\d+)?)%\*(\d+)$/))) return Number(m[1]) * kk * Number(m[2]);
      if ((m = t.match(/^\/(\d+(?:\.\d+)?):(\d+(?:\.\d+)?)%$/))) { const d = Number(m[1]), a = Number(m[2]); return d / (1 + (d / a - 1) * kk); }
      if ((m = t.match(/^(?:(\d+(?:\.\d+)?)\+)?n(\d+)$/))) { unit = ''; return Number(m[1] || 0) + Math.round(Number(m[2]) * kk); }
      if ((m = t.match(/^(?:(\d+(?:\.\d+)?)\+)?s(\d+(?:\.\d+)?)$/))) { unit = ''; return Number(m[1] || 0) + Number(m[2]) * kk; }
      return null;
    };
    v1 = calc(1);
    v = calc(k);
    if (v == null) return all;
    last = v;
    const text = `${fmt(v)}${unit}`;
    return html && k > 1 && Math.abs(v - v1) > 1e-9 ? `<b class="pot">${text}</b>` : text;
  });
  return out;
}
/** Classes whose Slipstream speeds up cooldowns instead of attacks. */
export const CASTER_CLASSES = new Set(['rogue', 'mage']);
const EFFECT_FOR_SLOT = {};
for (const key in EFFECTS) if (!EFFECTS[key].unique) EFFECT_FOR_SLOT[EFFECTS[key].slot] = key;
/** The unique Immortal a Remnant drops: { boss: 'oathsignet', ... }. */
export const REMNANT_UNIQUE = Object.fromEntries(Object.entries(EFFECTS).filter(([, e]) => e.unique).map(([k, e]) => [e.unique, k]));

// --- Ascending Immortals (0.31) ---------------------------------------------
// Feed a duplicate Immortal (same effect) into one you wear: it gains a star, up to 5, and
// every star adds 10% to all its stats (on top of blacksmith upgrades), and (0.65) 20% to the potency of
// its passive: twice as strong at 5 stars. See starPotency and applyPotent.
export const MAX_STARS = 5;
export const STAR_BONUS = 0.1;
export const STAR_POTENCY = 0.2;
/** How strong an Immortal's passive is for its stars: 1 with none, 2 at 5 stars (0.65). */
export const starPotency = (item) => 1 + STAR_POTENCY * Math.min(MAX_STARS, (item && item.stars) || 0);
/**
 * Apply a passive (a mods function) at `k` times its potency (0.65). Every number it changes moves k times
 * as far: a share added (+15% damage) becomes +30%; a multiplier above 1 (25% more) adds k times its
 * share; a multiplier below 1 (40% shorter cooldown) is read as speed, so twice the potency is a cooldown
 * running 2 x 0.67 = 1.33 faster, never zero. Counts stay whole numbers. Yes/no effects are what they are.
 * `base` holds each modifier's starting value (augments.js defaultMods): 1 marks a multiplier.
 */
export function applyPotent(m, fn, k, base) {
  if (!(k > 1)) return fn(m);
  const before = Object.assign({}, m);
  fn(m);
  for (const key in m) {
    const b = before[key], a = m[key];
    if (typeof a !== 'number' || typeof b !== 'number' || a === b) continue;
    if (key === 'reckonHp') {
      // a threshold: a stack for every 10% lost by default, lower is better. Read as how often.
      const was = b || 0.1;
      m[key] = was / (1 + (was / a - 1) * k);
    } else if (base[key] === 1 && b > 0) {
      const r = a / b;
      m[key] = b * (r < 1 ? 1 / (1 + (1 / r - 1) * k) : 1 + (r - 1) * k);
    } else {
      const v = b + (a - b) * k;
      m[key] = Number.isInteger(a) && Number.isInteger(b) ? Math.round(v) : v;
    }
  }
}

// Each class has its own weapon type. Only that class can equip it, and weapon
// drops are always for the class you are playing, so nothing you find is useless.
//   main   the weapon's main stat
//   bonus  its bonus stats in order; the first one is on EVERY weapon of the type,
//          even a Common one (bows are fast, daggers crit, staves cast more often)
export const WEAPONS = {
  warrior: { type: 'Sword', main: 'ad', bonus: ['as', 'crit', 'hp', 'haste'], starter: 'Training Sword',
    names: ['Rusted Blade', 'Iron Sword', 'Steel Saber', 'Runed Longsword', 'Frostbrand', 'Sunscar Scimitar', 'Gloomthorn Blade', 'Stormcleaver', 'Obsidian Greatsword', 'Starforged Edge'] },
  archer: { type: 'Bow', main: 'ad', bonus: ['as', 'crit', 'haste', 'hp'], starter: 'Training Bow',
    names: ['Bent Shortbow', 'Hunter Bow', 'Recurve Bow', 'Runed Longbow', 'Frostwood Bow', 'Sunscar Greatbow', 'Gloomthorn Bow', 'Stormcall Bow', 'Obsidian Warbow', 'Starstring Bow'] },
  rogue: { type: 'Daggers', main: 'ad', bonus: ['crit', 'as', 'hp', 'haste'], starter: 'Training Daggers',
    names: ['Rusted Shivs', 'Iron Daggers', 'Steel Stilettos', 'Runed Fangs', 'Frostbite Knives', 'Sunscar Kris', 'Gloomthorn Needles', 'Stormcut Blades', 'Obsidian Claws', 'Starforged Fangs'] },
  mage: { type: 'Staff', main: 'sp', bonus: ['haste', 'crit', 'hp', 'as'], starter: 'Training Staff',
    names: ['Cracked Wand', 'Oak Staff', 'Iron-shod Staff', 'Runed Staff', 'Rimewood Staff', 'Sunscar Rod', 'Gloomcap Staff', 'Stormcall Staff', 'Obsidian Scepter', 'Starcall Staff'] },
};

/** "Bow", "Staff" ... for weapons; the slot name for everything else. */
export function itemTypeName(item) {
  if (item.slot === 'weapon') return WEAPONS[item.cls || 'warrior'].type;
  return SLOT_NAMES[item.slot];
}

export const BASE_NAMES = {
  weapon: ['Rusted Blade', 'Iron Sword', 'Steel Saber', 'Runed Longsword', 'Starforged Edge'],
  helm: ['Leather Cap', 'Iron Helm', 'Visored Helm', 'Duelist Mask', 'Rimeguard Helm', 'Dune Veil', 'Gloomcap Hood', 'Stormcrest Helm', 'Obsidian Visage', 'Crown of Dusk'],
  chest: ['Padded Vest', 'Chain Hauberk', 'Plate Cuirass', 'Runed Aegis', 'Rimeguard Plate', 'Dune Wraps', 'Gloomweave Coat', 'Stormplate', 'Obsidian Cuirass', 'Titan Carapace'],
  boots: ['Worn Boots', 'Traveler Boots', 'Striders', 'Windrunners', 'Frostwalkers', 'Dune Sandals', 'Gloomstep Boots', 'Stormstriders', 'Obsidian Greaves', 'Phase Treads'],
  ring: ['Copper Band', 'Silver Ring', 'Signet', 'Arcane Loop', 'Rime Band', 'Sunscar Seal', 'Gloom Ring', 'Storm Loop', 'Obsidian Band', 'Eternity Band'],
};
export function statValue(key, ilvl, mult, rng) {
  const s = STATS[key];
  const v = s.base * (1 + s.growth * (ilvl - 1)) * mult * (1 - ROLL_SPREAD + 2 * ROLL_SPREAD * rng());
  return Math.max(1, Math.round(v));
}

let itemCounter = 1;
/** (gear rework) The old way of rolling, for the tools that convert saves and their tests only. */
export const LEGACY_ROLL = { on: false };

/**
 * Roll a random item.
 * @param {function} rng
 * @param {number} ilvl             item level (the level of the enemy that dropped it)
 * @param {object} [o]
 * @param {number} [o.minRarity]    index into RARITIES (bosses pass 2 = rare)
 * @param {number[]} [o.weights]    explicit rarity odds (loot caches use this)
 * @param {string} [o.slot]
 */
export function rollItem(rng, ilvl, { minRarity = 0, weights = null, slot = null, cls = null } = {}) {
  // Higher waves nudge the odds toward better rarities.
  const w = weights || RARITIES.map((r, i) => (i < minRarity ? 0 : r.weight * (1 + Math.min(ilvl, 30) * 0.035 * i))); // the nudge stops at level 30, so rare gear stays rare at level 100
  let roll = rng() * w.reduce((a, b) => a + b, 0);
  let ri = minRarity;
  for (let i = 0; i < w.length; i++) {
    roll -= w[i];
    if (roll <= 0) {
      ri = i;
      break;
    }
  }
  const rarity = RARITIES[ri];
  slot = slot || SLOTS[Math.floor(rng() * SLOTS.length)];
  // (gear rework) every piece is of the new model now: the tier the item level reaches, its class's if it is bound to
  // one; what was asked for as Ancient or better is boss gear (four flame lines, two tiers up). The colour comes from
  // its flames. An Eternal is the 200 set, at level 1.
  if (!LEGACY_ROLL.on) {
    const piece = makePiece(rng, { slot, tier: rarity.eternal ? 200 : ilvl < 10 ? STARTER_TIER : tierFor(ilvl), cls: cls || 'warrior', boss: ri >= 5 });
    if (rarity.eternal) { Object.assign(piece, { eternal: true, level: 1, xp: 0 }); return refresh(piece); }
    return fitFlames(rng, piece, ri, cls); // the colour asked for, by its flames (for this hero's class)
  }
  const weapon = slot === 'weapon' ? WEAPONS[cls] || WEAPONS.warrior : null;
  const main = weapon ? weapon.main : MAIN_STAT[slot];
  const bonus = weapon ? weapon.bonus : BONUS_STATS[slot];
  const stats = { [main]: statValue(main, ilvl, rarity.mult, rng) };

  // Weapons carry one more bonus stat than other slots: their class's signature stat.
  const count = Math.min(bonus.length, rarity.affixes + (weapon ? 1 : 0));
  for (let i = 0; i < count; i++) {
    const k = bonus[i];
    stats[k] = statValue(k, ilvl, rarity.mult * 0.5, rng);
  }

  // (level 200) the class's main stat from Uncommon, its secondary from Epic: at the middle of their range (no roll of
  // the dice, so every other roll after this one is as it was)
  classStatLines(stats, cls, ri, ilvl);
  // One name per ten levels, so gear from each map sounds like it came from there.
  const tier = Math.min(9, Math.floor((ilvl - 1) / 10));
  const item = { id: 'i' + Date.now().toString(36) + '-' + itemCounter++, name: '', slot, rarity: ri, ilvl, stats, plus: 0, rv: 4 };
  if (rarity.effect) {
    item.effect = EFFECT_FOR_SLOT[slot];
    item.name = effectFor(item.effect, weapon ? cls : null).itemName;
  } else {
    item.name = (rarity.prefix ? rarity.prefix + ' ' : '') + (weapon ? weapon.names : BASE_NAMES[slot])[tier];
  }
  if (weapon && cls) item.cls = cls;
  if (rarity.eternal) Object.assign(item, { eternal: true, level: 1, xp: 0, passives: [] }); // (0.71) never rolled in play (see eternal.js)
  return item;
}

export function starterWeapon(cls = 'warrior') {
  const w = WEAPONS[cls] || WEAPONS.warrior;
  if (LEGACY_ROLL.on) return { id: 'starter', name: w.starter, slot: 'weapon', cls, rarity: 0, ilvl: 1, stats: { [w.main]: 5, [w.bonus[0]]: 3 }, plus: 0, rv: 4 };
  // (gear rework) a level 1 piece of the new model, with no flames
  return refresh({ id: 'starter', rv: 5, slot: 'weapon', tier: STARTER_TIER, ilvl: STARTER_TIER, cls, boss: false, plus: 0, stars: 0, flames: [], starter: true, name: w.starter });
}

/**
 * Items saved before 0.30, when the order was ... Epic, Legendary ("Ancient ..."), Mythic, Immortal.
 * Now it is ... Epic, Mythic, Ancient, Immortal, so a rarity number keeps its strength and only its
 * name moves: the old Legendary (4) is a Mythic now and the old Mythic (5) is Ancient. Set pieces were
 * Legendary and are Ancient now, so they move up a step (and their stats with them). Safe to run twice.
 */
/** (level 200) What a crit or haste line keeps of itself, on a piece made before the tone-down (STATS above). */
export const TONE_DOWN = { crit: 0.3, haste: 0.625 };
/** (level 200) A piece made before the tone-down: its crit and haste lines scaled as the stats were (the same roll quality). */
export function toneDown(item) {
  if (!item || !item.stats || item.rv >= 4) return item;
  for (const k in TONE_DOWN) if (item.stats[k] > 0) item.stats[k] = Math.max(1, Math.round(item.stats[k] * TONE_DOWN[k]));
  if (item.qv) for (const k in TONE_DOWN) if (item.qv[k] != null && item.stats[k] != null) item.qv[k] = item.stats[k];
  item.rv = 4;
  return item;
}
export function migrateItem(item, cls = null) {
  if (!item) return item;
  if (item.rv === 5) return item;
  if (!LEGACY_ROLL.on) { migrateOld(item); return convertOld(item, cls); } // (gear rework) made into a piece of the new model
  return migrateOld(item);
}
function migrateOld(item) {
  if (item.rv >= 3) return toneDown(item);
  if (item.rv !== 2) {
    if (item.set && item.rarity === 4) {
      const k = RARITIES[5].mult / RARITIES[4].mult;
      for (const s in item.stats) item.stats[s] = Math.max(1, Math.round(item.stats[s] * k));
      item.rarity = 5;
    } else if (item.rarity === 4 && typeof item.name === 'string' && item.name.startsWith('Ancient ')) {
      item.name = 'Mythic ' + item.name.slice(8);
    } else if (item.rarity === 5 && typeof item.name === 'string' && item.name.startsWith('Mythic ')) {
      item.name = 'Ancient ' + item.name.slice(7);
    }
  }
  unLifesteal(item); // (1.104)
  item.rv = 3;
  return toneDown(item);
}
/** The stat a Lifesteal line on this piece (or Imprint) becomes: its slot's, or the first it does not already have. */
function lifestealTo(slot, has) {
  return [LIFESTEAL_TO[slot], 'hp', 'armor', 'crit', 'as', 'haste', 'ms', 'ad'].find((k) => k && !has(k)) || 'hp';
}
/**
 * (1.104) A piece's Lifesteal line made into another stat, as good a roll as it was: the same place in its lines, the
 * same quality (how far between the lowest and highest it could have rolled), at the new stat's numbers. A reforge to
 * Lifesteal goes with it. What the line was is kept on the piece (`ls104`), so this can be undone. Safe to run twice.
 */
export function unLifesteal(item) {
  if (!item || !item.stats || item.stats.lifesteal == null) return item;
  const was = item.stats.lifesteal;
  // how good the old roll was (as rollQuality reads any line, with the old stat's own numbers)
  let q = item.q && item.qv && item.q.lifesteal != null && item.qv.lifesteal === was ? item.q.lifesteal : null;
  if (q == null) {
    const mult = item.eternal ? eternalLineMult() : RARITIES[item.rarity].mult * (Object.keys(item.stats)[0] === 'lifesteal' ? 1 : 0.5);
    const n = OLD_LIFESTEAL.base * (1 + OLD_LIFESTEAL.growth * ((item.ilvl || 1) - 1)) * mult;
    const lo = Math.max(1, Math.round(n * (1 - ROLL_SPREAD))), hi = Math.max(1, Math.round(n * (1 + ROLL_SPREAD)));
    q = hi <= lo ? 0.5 : Math.max(0, Math.min(1, (was - lo) / (hi - lo))); // (the old ranges were a point or two wide: a line on its only value counts as the middle)
  }
  const to = lifestealTo(item.slot, (k) => k in item.stats);
  const stats = {};
  for (const k in item.stats) stats[k === 'lifesteal' ? to : k] = item.stats[k];
  item.stats = stats;
  const { lo, hi } = statRange(item, to);
  item.stats[to] = Math.max(1, Math.round(lo + q * (hi - lo)));
  if (item.q) { delete item.q.lifesteal; item.q[to] = q; }
  if (item.qv) { delete item.qv.lifesteal; item.qv[to] = item.stats[to]; }
  if (item.enchantKey === 'lifesteal') item.enchantKey = to;
  item.ls104 = was;
  return item;
}
/** (1.104) An Imprint's Lifesteal line, the same way (its line keeps its quality: the stat's name changes). */
export function unLifestealImprint(imp) {
  if (!imp || !Array.isArray(imp.lines) || !imp.lines.some((l) => l && l[0] === 'lifesteal')) return imp;
  const to = lifestealTo(imp.slot, (k) => imp.lines.some((l) => l && l[0] === k));
  imp.lines = imp.lines.map((l) => (l && l[0] === 'lifesteal' ? [to, l[1]] : l));
  if (imp.enchantKey === 'lifesteal') imp.enchantKey = to;
  return imp;
}

// --- Sets (0.29) -------------------------------------------------------------
// One set per subclass. Set pieces are Ancient items (just below Immortal) of the set's class with a set
// name; two pieces worn give the first bonus, four give the second as well. They drop
// from Remnant bosses (always), Rare enemies (sometimes) and radiant chests (now and then).
export const SETS = {
  bloodbound: { name: 'Bloodbound', cls: 'warrior', spec: 'berserker',
    two: { desc: 'While Bloodied, deal a further 10% damage.', apply: (m) => { m.lowHpDmg += 0.1; } },
    four: { desc: 'Whirlwind spins 1 second longer, and nothing can drop you below 1 health while it spins.', apply: (m) => { m.wSpinTime += 1; m.spinGuard = true; } } },
  wardstone: { name: 'Wardstone', cls: 'warrior', spec: 'bulwark',
    two: { desc: '+15% armor.', apply: (m) => { m.armorPct += 0.15; } },
    four: { desc: 'Reckoning holds up to 8 stacks, and a Shield Stomp with 5 or more Breaks everything it hits, like Iron Answer.', apply: (m) => { m.reckonMax = Math.max(m.reckonMax, 8); m.reckonBreak = true; } } },
  farsight: { name: 'Farsight', cls: 'archer', spec: 'sharpshooter',
    two: { desc: 'Crits deal a further 15% damage.', apply: (m) => { m.critMult += 0.15; } },
    four: { desc: "Steady Aim's guaranteed crits pierce, hitting every enemy in their path.", apply: (m) => { m.steadyPierce = true; } } },
  galeborn: { name: 'Galeborn', cls: 'archer', spec: 'windrunner',
    two: { desc: '+8% attack speed.', apply: (m) => { m.asMult *= 1.08; } },
    four: { desc: 'Rolling through an attack (a perfect dodge) whips up a 3-second gale: 40% faster attacks, and Tailwind the whole time.', apply: (m) => { m.galeHurricane = Math.max(m.galeHurricane, 3); } } },
  nightcut: { name: 'Nightcut', cls: 'rogue', spec: 'assassin',
    two: { desc: 'Shadowstrike deals 15% more.', apply: (m) => { m.qDmg *= 1.15; } },
    four: { desc: 'After a Clean Kill, your next Shadowstrike within 3 seconds also cuts every enemy within 3 m of its target.', apply: (m) => { m.nightcutChain = true; } } },
  veilweave: { name: 'Veilweave', cls: 'rogue', spec: 'shadowdancer',
    two: { desc: 'Veil lasts 1 second longer.', apply: (m) => { m.veilTime += 1; } },
    four: { desc: 'Trading places with your shadow (Cast Shadow, W again) brings Cast Shadow straight back.', apply: (m) => { m.swapVeil = true; } } },
  ashen: { name: 'Ashen', cls: 'mage', spec: 'pyromancer',
    two: { desc: 'Burns deal 15% more.', apply: (m) => { m.burnMult *= 1.15; } },
    four: { desc: 'A burning enemy that dies bursts: everything within 5 m catches its burn, every stack of it.', apply: (m) => { m.burnSpread = Math.max(m.burnSpread, 99); m.ashBurst = true; } } },
  rimeheart: { name: 'Rimeheart', cls: 'mage', spec: 'frostbinder',
    two: { desc: 'Shatter deals 20% more.', apply: (m) => { m.frostDmg *= 1.2; } },
    four: { desc: 'Shatter chains: each one also Shatters the nearest other enemy within 6 m.', apply: (m) => { m.shatterChain = true; } } },
};
// (1.9.5) Tearwoven: cloth from a sealed Breach, for any class. Only from Breaches (level 10 and up) and their exchange.
SETS.tearwoven = { name: 'Tearwoven', cls: null, any: true,
  two: { desc: '+8% attack damage, and crits deal a further 10% damage.', apply: (m) => { m.adPct += 0.08; m.critMult += 0.1; } },
  four: { desc: 'Unbound Bane: 20% more damage to elites, bosses and anything that came through a Breach.', apply: (m) => { m.tearBane += 0.2; } } };
export const SET_IDS = Object.keys(SETS);
const TEAR_PIECE = { helm: 'Hood', chest: 'Coat', boots: 'Boots', ring: 'Band' };
/** (1.9.5) A Tearwoven piece: Ancient, any slot; a weapon is the wearer's class's. */
export function rollTearwoven(rng, ilvl, cls) {
  const slot = SLOTS[Math.floor(rng() * SLOTS.length)];
  const item = rollItem(rng, ilvl, { weights: RARITIES.map((_, i) => (i === SET_RARITY ? 1 : 0)), slot, cls });
  if (item.rv === 5) return item; // (gear rework) set effects are the tiers' own: a piece of its tier, boss gear
  item.set = 'tearwoven';
  if (slot === 'weapon') item.cls = cls;
  item.name = `Tearwoven ${slot === 'weapon' ? SET_WEAPON[cls] : TEAR_PIECE[slot]}`;
  return item;
}
const SET_PIECE = { helm: 'Crown', chest: 'Mantle', boots: 'Treads', ring: 'Seal' };
const SET_WEAPON = { warrior: 'Blade', archer: 'Longbow', rogue: 'Fangs', mage: 'Staff' };
export const SET_RARITY = 5; // Ancient

/** A set piece for a class: usually of its current subclass's set, sometimes the other one. */
export function rollSetPiece(rng, ilvl, cls, spec = null) {
  const mine = SET_IDS.filter((id) => SETS[id].cls === cls && !SETS[id].any);
  if (!mine.length) return null;
  const pick = spec && mine.some((id) => SETS[id].spec === spec) && rng() < 0.7 ? mine.find((id) => SETS[id].spec === spec) : mine[Math.floor(rng() * mine.length)];
  const slot = SLOTS[Math.floor(rng() * SLOTS.length)];
  const weights = RARITIES.map((_, i) => (i === SET_RARITY ? 1 : 0));
  const item = rollItem(rng, ilvl, { weights, slot, cls });
  if (item.rv === 5) return item; // (gear rework) the subclass sets' effects are gone (stats only): a piece of its tier, boss gear
  item.set = pick;
  item.cls = cls; // a set is for one class
  item.name = `${SETS[pick].name} ${slot === 'weapon' ? SET_WEAPON[cls] : SET_PIECE[slot]}`;
  return item;
}

/** How many pieces of each set are worn. */
export function setCounts(equipped) {
  const n = {};
  for (const slot of SLOTS) {
    const it = equipped[slot];
    if (it && it.set) n[it.set] = (n[it.set] || 0) + 1;
  }
  return n;
}

// --- Misc items (0.32): stackable things kept in the pouch, not the bag -------------
export const MISC = {
  glass: { name: 'Unwishing Glass', desc: 'Every Summit Stat point back, to spend again, for no gold (Skills, Stats, Summit Stats). From level 101.', color: '#c9a6ff' },
  fragment: { name: 'Immortal Fragment', desc: 'From the daily bosses (the Boss Hall). Crake, in Haven, trades gear, Wishglass and Starfire for them.', color: '#ffd24a' },
  eternalFragment: { name: 'Eternal Fragment', desc: 'From the weekly bosses (the Boss Hall). Crake, in Haven, trades an Eternal piece for 20; more of them raise its level (the Eternal tab). Bound to this hero: it cannot be traded, sold, stored or passed to another hero, even one of your own.', color: '#ff3d4f', bound: true }, // (level 200); (2.16.8) Ko Ko: "not tradable not even between characters of same account"
  scarf: { name: 'Red Scarf', desc: "Knitted by Pip's mother, twice round the neck. A keepsake (Red Scarf, Part Two).", color: '#d0402a' },
  apScroll: { name: 'Stat Reset Scroll', desc: 'Every stat point back, to place again, for no gold. Used from Skills, Stats (Reset). The festival\'s stall has one, and Liesl brews them.', color: '#b8f0c8' }, // (2.19.0)
  lantern: { name: 'Frostlight Lantern', desc: 'Handed out during the Frostlight Festival. Spend them at the festival stall (the Festival button).', color: '#9fd8ff' }, // (1.9.4)
  tearglass: { name: 'Tearglass', desc: 'What is left of a sealed Unbound Breach. Spend it at the exchange in Ex Voto (Breaches and Tearglass).', color: '#ff8a3a' }, // (1.9.1)
  jobToken: { name: 'Job Change Token', desc: 'Change your subclass to another of your class, at your instructor by the well in Haven. Bought from your instructor for gold.', color: '#e0b040' }, // (14 Dec)
  sand: { name: 'Recasting Sand', desc: "Rolls a piece's flames again (the Anvil, Flames): more for higher tiers. From elites, Storied enemies, bosses, danger maps and sealed Breaches.", color: '#e8c98a' }, // (1.90); (gear rework) it rolls flames now
  starfire: { name: 'Starfire', desc: "Rolls a piece's flames again, better than Sand: tiers 2 to 7 (boss gear two up), now and then the top tier. From Hard bosses, the Sleeping Blade past depth 3, and Crake in Haven.", color: '#ff9a4a' }, // (gear rework)
  ward: { name: 'Anvil Ward', desc: 'Stops one break on the Anvil (tempering past +10). It is used up only when it saves the piece.', color: '#8fd0ff' }, // (1.90)
  sigil: { name: 'Lucky Star', desc: '50% more drops for 30 minutes.', more: 'Bosses\' rare drops too. The time runs only outside towns, and up to two hours can be stored up.', color: '#a64bff' },
  coin: { name: 'Boss Coin', desc: 'From the Boss Hall and the bosses of the Deep and Caelum. Crake, in Haven, trades Emberdeep and Heavenwrought gear for them.', color: '#ffcf6a' }, // (gear rework, stage 4)
  ...ORE_MISC, // (gear rework, stage 4)
};
export const MISC_IDS = Object.keys(MISC);

// --- Rerolling and reforging (0.43; enchanting since 0.29) -------------------
// Reroll: any line on an item (the main stat too) gets a fresh number for the same stat. As often as
// you like, for gold and scrap, at the same price every time. Each line shows how good its roll is,
// in the rarity colours: Common for a low roll up to Immortal for the very best.
// Reforge: turn one bonus line into a stat you choose (never at random), for gold and Wishdust. Once an
// item is reforged only that line can be reforged again, and each time costs more.
export const ENCHANT_POOL = ['as', 'crit', 'haste', 'armor', 'hp'];
const itemLv = (item) => 1 + 0.1 * ((item.ilvl || 1) - 1);
/** Price of one reroll of one line: the same every time. */
export function rerollCost(item) {
  const lv = itemLv(item);
  return { gold: Math.round(60 * (1 + item.rarity) * lv), scrap: Math.round(4 * (1 + item.rarity) * lv) };
}
/** Price of a reforge: more each time. */
export function enchantCost(item) {
  const n = item.enchants || 0;
  return { gold: Math.round(120 * (1 + item.rarity) * itemLv(item) * (1 + n)), dust: 1 + item.rarity + n };
}
/** Which of an item's bonus stats can be reforged right now. */
export function enchantable(item) {
  if (!item || item.eternal) return []; // (0.75) an Eternal has every stat already: reroll, never reforge
  const keys = Object.keys(item.stats).slice(1); // the first is the main stat
  if (item.enchantKey && keys.includes(item.enchantKey)) return [item.enchantKey];
  return keys;
}
/** The stats a bonus line could be reforged into. */
export function reforgeChoices(item) {
  return item ? ENCHANT_POOL.filter((k) => !(k in item.stats)) : [];
}
/** Is this the item's main stat (the first line)? */
export function isMainStat(item, key) {
  return Object.keys(item.stats)[0] === key;
}
/** The value a line would have at an average roll, before upgrades. */
function nominalStat(item, key) {
  const s = STATS[key];
  if (!s || !RARITIES[item.rarity]) return 0; // (14 Dec) a line from an old version the game no longer knows: no range (it is kept as it is)
  // (0.75) an Eternal's every line is a main stat at ETERNAL_LINE times an Immortal's (eternalLineMult)
  const mult = item.eternal ? eternalLineMult() : RARITIES[item.rarity].mult * (isMainStat(item, key) ? 1 : 0.5);
  return s.base * (1 + s.growth * ((item.ilvl || 1) - 1)) * mult;
}
/**
 * (0.75) Eternal lines: even the lowest roll is ETERNAL_LINE (10) times the best a fully made Immortal
 * line can be (the top of its roll, +10 at the blacksmith and five stars). The best roll is about 11.7 times.
 */
export const ETERNAL_LINE = 0.45; // (level 200) it was 10: an Eternal 30 set carries about 1.6x an Immortal +10 set's attack (passives and its level do the rest)
export function eternalLineMult() {
  // (1.90) measured against an Immortal at +10, as it always was: the Anvil going on to +20 does not remake Eternal gear
  const maxedTop = RARITIES[IMMORTAL].mult * (1 + ROLL_SPREAD) * (1 + PLUS_BONUS * 10) * (1 + STAR_BONUS * MAX_STARS);
  return (ETERNAL_LINE * maxedTop) / (1 - ROLL_SPREAD);
}
/** Lowest and highest whole number a line can roll. */
export function statRange(item, key) {
  const n = nominalStat(item, key);
  return { lo: Math.max(1, Math.round(n * (1 - ROLL_SPREAD))), hi: Math.max(1, Math.round(n * (1 + ROLL_SPREAD))) };
}
/** How good a line's roll is, 0 (the lowest it can be) to 1 (the highest). */
export function rollQuality(item, key) {
  // (0.62) a piece made again for another level keeps the quality it was rolled with (item.q), as long as the
  // line still holds the number that quality was made into (item.qv): a reroll since then counts as it is
  if (item.q && item.qv && item.q[key] != null && item.qv[key] === item.stats[key]) return item.q[key];
  if (!STATS[key]) return 1; // (14 Dec) a line the game no longer knows
  const { lo, hi } = statRange(item, key);
  if (hi <= lo) return 1;
  return Math.max(0, Math.min(1, (item.stats[key] - lo) / (hi - lo)));
}
/**
 * An item made again for another level (0.53: Edric's Colours in the keepsake slot, heirlooms, recalled
 * pieces): every line keeps how good its roll was, at the new level's numbers. +levels, stars, enchants
 * and its effect stay as they were.
 */
export function relevelItem(item, ilvl) {
  if (item && item.rv === 5) {
    // (gear rework) a piece has a fixed level; only the keepsake (Edric's Colours) follows yours, tier by tier
    if (item.keepsake) { const t = ilvl < 10 ? STARTER_TIER : tierFor(ilvl); if (item.tier !== t) { item.tier = item.ilvl = t; refresh(item); } }
    return item;
  }
  if (!item || item.ilvl === ilvl) return item;
  // (0.62) The quality is worked out once and kept (item.q), not read back from the rounded numbers each
  // time: at low levels the ranges are a few points wide, and rounding used to wear Immortal-tier rolls down.
  const q = {};
  for (const k in item.stats) q[k] = rollQuality(item, k);
  item.ilvl = ilvl;
  item.q = q;
  item.qv = {};
  for (const k in item.stats) {
    if (!STATS[k]) continue; // (14 Dec) a line the game no longer knows: left as it was (gear.js convertOld reads what it can)
    const { lo, hi } = statRange(item, k);
    item.stats[k] = Math.max(1, Math.round(lo + q[k] * (hi - lo)));
    item.qv[k] = item.stats[k];
  }
  return item;
}
/** Roll quality as a rarity index, Common (0) to Immortal (6): Immortal is the very top of the range. */
export const ROLL_TIER_AT = [0.3, 0.5, 0.68, 0.82, 0.92, 0.98];
export function rollTier(q, eternal = false) {
  let t = 0;
  while (t < ROLL_TIER_AT.length && q >= ROLL_TIER_AT[t] - 1e-9) t++;
  if (eternal === true && t === ROLL_TIER_AT.length && q >= ETERNAL_TIER_AT - 1e-9) t = ETERNAL_RARITY; // (0.75.3)
  return t;
}
/** (0.75.3) On Eternal gear a line can roll past Immortal: the best 1% of its range is an Eternal-tier line. */
export const ETERNAL_TIER_AT = 0.99;
/** The best tier a line on this item can reach (Immortal, or Eternal on Eternal gear). */
export const topTier = (item) => (item && item.eternal ? ETERNAL_RARITY : ROLL_TIER_AT.length);
/** The tier of one line of an item. */
export const lineTier = (item, key) => rollTier(rollQuality(item, key), !!(item && item.eternal));
/** A fresh roll for one line of an item (main or bonus), as rerolling and reforging give. */
export function rollLine(key, item, rng, main = isMainStat(item, key)) {
  if (item.eternal) {
    const { lo, hi } = statRange(item, key); // (0.75) anywhere in an Eternal line's own range
    return Math.max(1, Math.round(lo + rng() * (hi - lo)));
  }
  return statValue(key, item.ilvl, RARITIES[item.rarity].mult * (main ? 1 : 0.5), rng);
}
/**
 * (0.62) Reroll pity: an item rerolled this many times without landing an Immortal-tier line (the best 2% of
 * its range) gets one on the next reroll. The count is the item's own and starts over whenever one lands.
 */
export const REROLL_PITY = 30;
/** A roll for one line in its Immortal tier (the top of ROLL_TIER_AT), for the pity. */
export function immortalLine(key, item, rng) {
  const { lo, hi } = statRange(item, key);
  const at = item.eternal ? ETERNAL_TIER_AT : ROLL_TIER_AT[ROLL_TIER_AT.length - 1]; // (0.75.3) the pity on Eternal gear: an Eternal-tier line
  const min = Math.min(hi, Math.ceil(lo + at * (hi - lo)));
  return min + Math.floor(rng() * (hi - min + 1));
}
/** (0.29 name) A fresh bonus-stat roll. */
export function rollBonusStat(key, item, rng) {
  return rollLine(key, item, rng, false);
}
/** Wishdust from scrapping an item (Mythic and better only). */
export function dustValue(item) {
  return item.eternal ? 0 : item.rarity >= 6 ? 4 : item.rarity === 5 ? 2 : item.rarity === 4 ? 1 : 0;
}

// --- Blacksmith upgrades ---------------------------------------------------
export const MAX_PLUS = 20; // (1.90) it was 10: past +10 a pass is tempering (TEMPER), which can fail and now and then breaks the piece
export const PLUS_BONUS = 0.08; // each +1 adds 8% to every stat on the item, to +10
/**
 * (2.4) How far a piece's + can go, by its level, as MapleStory's Star Force (Ko Ko, 15 Dec 2026: "We can treat our
 * blacksmith system just like the maple star force system where non-boss drops are weaker and have lower cap to their
 * blacksmith level. Black smithing costs will also be lower for lower cost gear"): to level 90, +5; to 100, +8; to 120,
 * +10; to 140, +15; past, +20. Gear dropped by ordinary monsters (`field`) stops FIELD_CAP_LESS sooner. A piece already
 * past its cap keeps what it has: nothing is taken away, it only goes no further.
 */
export const PLUS_CAP = [[90, 5], [100, 8], [120, 10], [140, 15], [Infinity, 20]];
export const FIELD_CAP_LESS = 3;
export function plusCap(item) {
  if (!item) return 0;
  if (item.eternal) return MAX_PLUS;
  const lv = item.tier || item.ilvl || 1;
  let cap = MAX_PLUS;
  for (const [upTo, c] of PLUS_CAP) if (lv <= upTo) { cap = c; break; }
  if (item.field) cap = Math.max(2, cap - FIELD_CAP_LESS);
  return Math.min(MAX_PLUS, Math.max(cap, item.plus || 0));
}

/**
 * (1.90) Tempering: the Anvil past +10. Ko Ko, 12 December 2026: "I also want the +10 blacksmith system to become like
 * starforce from maplestory, with the chance of breaking the item into dust [dust maintains stat rerolled and some
 * stars but needs another gear to place the stats]. This will become a worthy goal for players to try and max their
 * gear which can be quite rng heavy (add some pity)". And: "we should have a fixed checkpoint instead of a constant -5
 * level on failure (lv 12 break -> dust returns to lv 10 ... lv 17 break -> lv 15)", "Eternal can't break but the plus
 * rating will still fall", "we should return the star level too", and the break chances below are his word.
 *
 * To +10 a pass always lands, as it did. From +11 it has a chance (`chance`, by the level tried for); a pass that fails
 * usually leaves the piece as it was, and now and then (`breaks`) breaks it: the piece is gone and an Imprint is left
 * (makeImprint), at the last checkpoint. Every failure at a level adds `pity` to the next try at that level. An Anvil
 * Ward stops one break. An Eternal never breaks: it falls back to its checkpoint instead.
 */
export const TEMPER = {
  safe: 10, // to here every pass lands
  step: [0.08, 0.1, 0.12], // what each + adds to every stat: +1 to +10, +11 to +15, +16 to +20
  chance: [0.7, 0.65, 0.6, 0.55, 0.5, 0.4, 0.35, 0.3, 0.25, 0.2], // a pass to +11 ... +20 lands this often
  breaks: [0.01, 0.015, 0.02, 0.025, 0.03, 0.03, 0.0475, 0.065, 0.0825, 0.1], // a FAILED pass to +11 ... +20 breaks the piece this often
  checkpoints: [10, 15], // a break leaves the highest of these the piece had reached
  pity: 0.1, // the Anvil's patience: each failure at a level adds this to the next try at it
  costUp: 0.35, // each level past +10 costs this much more again, on top of the old rise
};
/** What a piece's + level multiplies its every stat by: 8% a level to +10, 10% to +15, 12% to +20 (+20: 2.9 times). */
export function plusMult(plus) {
  const n = Math.max(0, Math.min(MAX_PLUS, plus || 0)), [a, b, c] = TEMPER.step;
  return 1 + a * Math.min(n, 10) + b * Math.max(0, Math.min(n, 15) - 10) + c * Math.max(0, n - 15);
}
/** The chance a pass to `target` lands, after `fails` failures at that level. */
export function temperChance(target, fails = 0) {
  if (target <= TEMPER.safe) return 1;
  return Math.min(1, TEMPER.chance[Math.min(TEMPER.chance.length, target - TEMPER.safe) - 1] + TEMPER.pity * Math.max(0, fails || 0));
}
/** The chance a failed pass to `target` breaks the piece. */
export function temperBreak(target) {
  return target <= TEMPER.safe ? 0 : TEMPER.breaks[Math.min(TEMPER.breaks.length, target - TEMPER.safe) - 1];
}
/** The checkpoint under a piece at this + level: what a break (or an Eternal's fall) leaves. */
export function checkpointOf(plus) {
  let c = 0;
  for (const k of TEMPER.checkpoints) if ((plus || 0) >= k) c = k;
  return c;
}

/**
 * (1.90) Recasting Sand: what a line reroll takes besides its gold and scrap, more for rarer gear. Ko Ko: "I was
 * planning on making stat reroll a lot more rare (on top of the scrap and gold needed, extra reroll cubes [call it a
 * different name] will be needed, more of which is needed to reroll higher tier gear)".
 */
export const SAND_COST = [1, 1, 1, 2, 4, 6, 8]; // by rarity, Common to Immortal
export const SAND_ETERNAL = 10;
export const sandCost = (item) => (item && item.eternal ? SAND_ETERNAL : SAND_COST[Math.max(0, Math.min(SAND_COST.length - 1, (item && item.rarity) || 0))]);
/**
 * Where Sand comes from: elites, Storied enemies, bosses, anything on a danger map now and then, and a sealed Breach;
 * more of it from stronger enemies and more perilous places. Never sold for money.
 */
export const SAND = { elite: 0.35, storied: 2, boss: 3, danger: 0.04, breach: [4, 0.5], imprint: 5 };
/** (1.90) Anvil Wards: from a Nightmare boss, a sealed Breach (a Warlord's more often), and the Breach's exchange. */
export const WARD = { nightmare: 0.25, breach: 0.06, warlord: 0.5 };
/** Sand one such kill is worth: 1 to level 33, 2 to 67, 3 above, and one more for each Peril past the first. */
export const sandFor = (level, peril = 1) => 1 + Math.floor(Math.max(1, level || 1) / 34) + Math.max(0, Math.min(5, peril || 1) - 1);

/**
 * (1.90) An Imprint: what a broken piece leaves. It keeps the piece's lines exactly as good as they were rolled (each
 * line's stat and the quality of its roll), its reforge, its Bonus Lines, its stars, and its + level at the checkpoint.
 * Pressed onto another piece of the same slot and main stat, of at least the same rarity (never an Eternal: its lines
 * are its own), that piece takes all of those and keeps its own rarity, level, set and effect.
 */
export function makeImprint(item, plus) {
  const lines = Object.keys(item.stats).map((k) => [k, Math.round(rollQuality(item, k) * 10000) / 10000]);
  const o = { slot: item.slot, rarity: item.rarity, ilvl: item.ilvl || 1, from: item.effect && item.cls ? effectFor(item.effect, item.cls).itemName : item.name, lines, plus: Math.max(0, plus || 0), stars: item.stars || 0 };
  if (item.enchants) o.enchants = item.enchants;
  if (item.enchantKey) o.enchantKey = item.enchantKey;
  if (item.pot) o.pot = JSON.parse(JSON.stringify(item.pot));
  return o;
}
/** Why this Imprint cannot go onto this piece, in words (or '' when it can). */
export function imprintWhyNot(imp, item) {
  if (!imp || !item) return 'Nothing worn there.';
  if (item.slot !== imp.slot) return 'A different slot.';
  if (item.eternal) return "An Eternal's lines are its own.";
  if (item.rarity < imp.rarity) return `Needs a piece that is ${RARITIES[imp.rarity].name} or better.`;
  if (Object.keys(item.stats)[0] !== imp.lines[0][0]) return 'Its main stat is a different one.';
  return '';
}
/** Press an Imprint onto a piece (imprintWhyNot says whether it may): the piece takes its lines, reforge, Potential, + and stars. */
export function pressImprint(imp, item) {
  const stats = {};
  for (const [k] of imp.lines) stats[k] = 1;
  item.stats = stats;
  item.q = {};
  item.qv = {};
  for (const [k, q] of imp.lines) {
    const { lo, hi } = statRange(item, k);
    item.stats[k] = Math.max(1, Math.round(lo + q * (hi - lo)));
    item.q[k] = q;
    item.qv[k] = item.stats[k];
  }
  item.plus = imp.plus || 0;
  item.stars = imp.stars || 0;
  if (imp.enchants) item.enchants = imp.enchants; else delete item.enchants;
  if (imp.enchantKey) item.enchantKey = imp.enchantKey; else delete item.enchantKey;
  if (imp.pot) item.pot = JSON.parse(JSON.stringify(imp.pot)); else delete item.pot;
  delete item.tf;
  delete item.pity;
  return item;
}
/** Sand for scrapping an Imprint unused: more for a rarer piece's, and for each star on it. */
export const imprintSand = (imp) => SAND.imprint * SAND_COST[Math.max(0, Math.min(SAND_COST.length - 1, imp.rarity || 0))] * (1 + (imp.stars || 0));

/** The stats an item actually gives, including its blacksmith upgrades. */
/** (level 200) Lines that upgrades leave as rolled. */
export const FLAT_LINES = { crit: true, haste: true };
/** (level 200) ...and what they gave crit and haste goes to the attack line instead: it grows by the square of the upgrade
 * (+10 and five stars: 2.7x on health and armor, 5.2x on attack: UPGRADE_POWER). A median subclass on the bench (Immortal +10, an average
 * player) hits 0.63x of before, crit about 50 to 80%, haste about 270 (it was 1,150). */
export const POWER_LINES = { ad: true, sp: true };
/** (level 200) How steeply upgrades raise the attack line: to this power (+0 to +10 about as much of a gain as it was before). */
export const UPGRADE_POWER = 1.65;
const upPower = (up) => (up === 1 ? 1 : dExp(0.6931471805599453 * dLog2(up) * UPGRADE_POWER));
export function itemStats(item, wearer = null) {
  if (item && item.rv === 5) return pieceStats(item, wearer, (n) => plusMult(n) * (1 + STAR_BONUS * (item.stars || 0)), upPower); // (gear rework)
  const plus = item.plus || 0;
  const stars = item.stars || 0;
  const grown = item.eternal ? 1 + 0.02 * ((item.level || 1) - 1) : 1; // (0.71) an Eternal grows with its level (ETERNAL.statPerLevel, 0.73.1)
  if (!plus && !stars && grown === 1) return item.stats;
  const out = {};
  // (level 200) +levels, stars and an Eternal's growth make attack, health and armor stronger, never Crit Chance or
  // Ability Haste (as in MapleStory, where Star Force adds attack, not crit): those stay as rolled, so 100% crit is rare
  const up = plusMult(plus) * (1 + STAR_BONUS * stars) * grown;
  for (const k in item.stats) out[k] = FLAT_LINES[k] ? item.stats[k] : Math.round(item.stats[k] * (POWER_LINES[k] ? upPower(up) : up));
  return out;
}

/** A unique Immortal (a Remnant's own drop). */
export function rollUnique(rng, ilvl, key, cls) {
  const e = EFFECTS[key];
  if (!e) return null;
  const item = rollItem(rng, ilvl, { weights: RARITIES.map((_, i) => (i === IMMORTAL ? 1 : 0)), slot: e.slot, cls });
  if (item.rv === 5) { item.fixedName = effectFor(key, cls).itemName; item.unique = key; return refresh(item); } // (gear rework) the name stays; its effect is gone (stats only)
  item.effect = key;
  item.name = e.itemName;
  return item;
}

export function itemName(item) {
  // An Immortal weapon is named for its class (an old Stormcaller dagger is Nightfang now).
  const name = item.effect && item.cls ? effectFor(item.effect, item.cls).itemName : item.name;
  const stars = item.stars ? ' ' + '★'.repeat(item.stars) : '';
  return (item.struck ? '✦ ' : '') + (item.plus ? `${name} +${item.plus}` : name) + stars; // (1.32) ✦: a Wishstruck piece
}

const SCRAP_BY_RARITY = [1, 2, 4, 7, 12, 20, 35, 0];
/** (0.62.1) Scrap and Wishdust are kept through a rebirth now, so a little less of each comes in: three quarters. */
export const KEPT_RATE = 0.75;

/** Scrap you get for breaking an item down. */
export function scrapValue(item) {
  if (item && item.kindled) return 0; // (2.16.8) Kindled gear: lent by the Burning, worth nothing scrapped
  return Math.round((3 + item.ilvl) * SCRAP_BY_RARITY[item.rarity] * (1 + 0.25 * (item.plus || 0)) * KEPT_RATE);
}

/** Cost of taking an item from +n to +n+1. */
export function upgradeCost(item) {
  const n = (item.plus || 0) + 1;
  // better gear costs more to work on, in step with what enemies of that level pay; (2.4) below level 100 it falls away
  // faster (as Star Force's cost does with the item's level): a level 10 piece costs a sixth of what it did
  const t = item.tier || item.ilvl || 1;
  const lv = t >= 100 ? 1 + 0.1 * (t - 1) : Math.max(0.25, 10.9 * (t / 100) * Math.sqrt(t / 100));
  const steep = n > TEMPER.safe ? 1 + TEMPER.costUp * (n - TEMPER.safe) : 1; // (1.90) tempering costs more again
  return { scrap: Math.round(6 * n * (1 + item.rarity * 0.5) * lv * steep), gold: Math.round(25 * n * n * (1 + item.rarity * 0.25) * lv * steep) };
}

/**
 * (2.12.2) A piece's gear score. Ko Ko, 20 December 2026: "i don't think stats like dex are being used for dmg
 * calculations. also it seems wrong for a weapon with perfect flame to be not considered an upgrade." DEX is used (an
 * Archer's DEX is worth about an Attack a point), but the score counted every stat alike: INT and LUK on an Archer's bow
 * scored as much as its DEX, so a bow with weaker DEX and stray INT could outscore a perfectly flamed one. For a wearer
 * (`cls`, `spec`; or the piece's own class), STR, DEX, INT and LUK now count as the damage formula uses them
 * (apstats.js: 4 x main + secondary): the main stat as much as an Attack, the secondary a quarter of that, the others
 * nothing. Without a wearer, all alike (as before). Whether a piece is an upgrade for a hero is decided by the hero's
 * real power with it (World.gearGain, sim/gearworth.js); the score is the quick, readable stand-in.
 */
const SCORE_STATS = new Set(['str', 'dex', 'int', 'luk']);
export function itemScore(item, cls = null, spec = null) {
  if (!item) return 0;
  const who = cls || item.cls || null;
  const [main, sec] = who ? mainStats(who, spec) : [null, null];
  const stats = itemStats(item);
  let s = 0;
  for (const k in stats) {
    if (!STATS[k]) continue; // (1.104) a stat the game no longer has counts for nothing
    const w = who && SCORE_STATS.has(k) ? (k === main ? STATS.ad.weight : k === sec ? STATS.ad.weight / 4 : 0) : STATS[k].weight;
    s += stats[k] * w;
  }
  if (item.effect) s *= 1.15;
  if (item.eternal) s *= 1.3;
  return s;
}

export function sumGearStats(equipped, cls = null) {
  const total = {};
  for (const k of STAT_KEYS) total[k] = 0;
  for (const slot of [...SLOTS, 'keepsake']) {
    const it = equipped[slot];
    if (!it) continue;
    const stats = itemStats(it, cls);
    for (const k in stats) if (k in total) total[k] += stats[k];
  }
  // (gear rework) set effects: pieces of one tier, worn together
  const S = setEffects(equipped).stats;
  for (const k in S) {
    if (k === 'atk') total[atkKey(cls)] += S[k];
    else if (k in total) total[k] += S[k];
  }
  return total;
}

export function formatStat(key, value) {
  if (key === 'haste') return `${value > 0 ? '+' : ''}${Math.round(value) / 10}% Cooldown Reset`; // (2.56.0) what it has been since cooldowns stopped shrinking (CONFIG.CD_RESET)
  const s = STATS[key] || { label: key };
  return `${value > 0 ? '+' : ''}${value}${s.pct ? '%' : ''} ${s.label}`;
}

// --- Loot caches (opened in town) -----------------------------------------
// `odds` lines up with RARITIES. They are shown to the player as percentages.
// Caches are bought with gold earned in the arena, or with a key from a boss.
export const CACHES = {
  // (1.28) pity: at most `pity` openings without a piece of `floor` rarity or better (the next one is sure to be)
  iron: { name: 'Iron Cache', cost: { gold: 150 }, odds: [0, 50, 32, 13, 4, 1, 0], pity: 5, floor: 3 },
  gilded: { name: 'Gilded Cache', cost: { gold: 600 }, odds: [0, 0, 45, 33, 15, 7, 0], pity: 5, floor: 4 },
  warden: { name: "Warden's Cache", cost: { keys: 1 }, odds: [0, 0, 0, 50, 32, 18, 0] /* (2.56.0) it said 1% Immortal and never gave one */, pity: 4, floor: 5 },
};
/**
 * (1.28) The caches for a hero on the way up: below `below`, gold prices are `discount` of the usual; every `every`
 * levels up to `upTo` Bram cracks an Iron Cache on the house (a token); and a cache's piece goes `weakSlot` of the time
 * to the slot where what you wear is weakest, so it is more often an upgrade.
 */
export const CACHE_EARLY = { below: 40, discount: 0.6, every: 5, upTo: 40, weakSlot: 0.6 };

/**
 * Treasure chests out in the world (world.js openChest). Gold is (12 + 3 per level) times `gold`.
 * Each entry in `items` is one piece of gear: at least rarity `min`, or rolled on `weights`
 * (one weight per rarity, Common to Immortal). A radiant chest (0.49) holds Immortal Fragments too, and
 * its first piece is an Immortal 1.5% of the time (4% on world tier IV and up).
 */
export const CHEST_TIERS = {
  wooden: { name: 'Chest', gold: 1, items: [{ min: 1 }] },
  gilded: { name: 'Gilded chest', gold: 3, potions: true, items: [{ min: 3 }, { min: 2 }] },
  radiant: { name: 'Radiant chest', gold: 10, tickets: 2, potions: true, dust: true, items: [{ weights: [0, 0, 0, 0, 40, 60, 0], immortal: 1.5, immortalFromTier: 4, immortalHigh: 4 }, { min: 4 }, { min: 3 }] },
};

/**
 * (0.61.9) What "Equip every upgrade" would put on: for each slot, the bag index of the best item that
 * outscores what is worn (the green arrow). Never another class's weapon, never something on offer in a
 * trade, and never an ordinary item over an Immortal or a set piece. Returns { slot: bagIndex }.
 */
/** (1.92) "Wear upgrades" takes an Immortal or a set piece off for a plain piece once that piece is half again as strong. */
export const OUTGROWN = 1.5;
// (2.12.2) `spec` scores the stats as the hero's subclass uses them; `gain(item)` (World.gearGain), when given, decides
// by the hero's real power with the piece on (0 for what is worn): only pieces whose score is near the worn one's or
// above are measured, so a full bag costs a few measurements, not forty.
export function bestUpgrades(equipped, bag, cls, skip = new Set(), spec = null, gain = null) {
  const out = {};
  for (const slot of SLOTS) {
    const worn = equipped[slot];
    let best = -1;
    const wornScore = itemScore(worn, cls, spec);
    let bestScore = gain ? 0 : wornScore;
    bag.forEach((it, i) => {
      if (!it || it.slot !== slot || skip.has(it.id) || (it.cls && it.cls !== cls)) return;
      if (worn && worn.eternal) return; // (0.71) an Eternal never comes off for anything
      const raw = itemScore(it, cls, spec);
      if (gain && worn && raw < wornScore * 0.8) return; // (far behind on paper: not worth measuring)
      const sc = gain ? gain(it) : raw;
      // an Immortal stays on, and so does a set piece: (1.92) until it is outgrown. The story bot reached level 97 in
      // a level 18 set chest with twelve better chests in a full bag, because "Wear upgrades" never took it off
      const outgrown = raw >= wornScore * OUTGROWN;
      if (worn && worn.effect && !it.effect && !outgrown) return;
      if (worn && worn.set && !it.set && !it.effect && !outgrown) return;
      if (sc > bestScore) { best = i; bestScore = sc; }
    });
    if (best >= 0) out[slot] = best;
  }
  return out;
}

/**
 * (level 200) The class's main stat from Uncommon, its secondary from Epic, at the middle of their range (rollItem; and
 * convert200 gives them to gear dropped before stats existed, so a piece from before is not worse than one from after).
 */
export function classStatLines(stats, cls, ri, ilvl) {
  if (!cls || !CLASS_STATS[cls]) return stats;
  const [m, s2] = CLASS_STATS[cls], rarity = RARITIES[ri] || RARITIES[0];
  const mid = (k, mult) => { const S = STATS[k]; return Math.max(1, Math.round(S.base * (1 + S.growth * (ilvl - 1)) * mult)); };
  if (ri >= 1) stats[m] = mid(m, rarity.mult * 0.5);
  if (ri >= 3) stats[s2] = mid(s2, rarity.mult * 0.25);
  return stats;
}
