// Playable classes. Each class is its own character: its own level, gear,
// ability ranks and save. A class is three things:
//   stats      multipliers on the base hero stats (plus flat crit / haste)
//   basic      how the basic attack works (melee reach, or a ranged shot)
//   abilities  the Q W E R kit
//
// Abilities are built from a small set of `type`s that sim/world.js knows how
// to run, so a new ability is usually just numbers:
//   cone    hit everything in a cone toward the cursor      (range, angle)
//   nova    hit everything around the hero                  (radius)
//   dash    move fast toward the cursor, untouchable        (range, duration)
//   leap    jump to the cursor and land with an area hit    (range, radius)
//   line    instant shot that pierces everything in a line  (range, width)
//   bolt    a projectile that bursts on the first enemy     (range, speed, splash)
//   strike  one heavy hit on the enemy nearest the cursor   (range; gap = jump to it)
//   zone    an area at the cursor that keeps hurting        (range, radius, duration)
//   meteor  a delayed blast at the cursor                   (range, radius, delay)
//   orb     drifts to the cursor hurting what it passes, then shatters (range, speed, radius, burst)
//   smoulder  a fire burst at the cursor that sets enemies burning and makes burns hurt more (Pyromancer)
//   wall    a wall of ice that blocks enemies and sends their shots back (Frostbinder)
// A dash can also loose homing motes when it ends (motes: { count, range, speed }).
// Optional extras on any ability: slow, bleed, stun, knockback, empower.
import { ABILITIES } from './defs.js';
import { MENDER_CLASS } from './mender.js';
import { CONFIG } from '../config.js';
import { CLASS_SKILLS } from './classskills.js'; // (1.32) two more skills for every hero, on Z and C

for (const [slot, type] of [['q', 'cone'], ['w', 'nova'], ['e', 'dash'], ['r', 'leap']]) {
  ABILITIES[slot].type = type;
  ABILITIES[slot].icon = ABILITIES[slot].icon || slot; // (1.3) its own icon (defs.js), else the slot's
}

export const CLASSES = {
  warrior: {
    name: 'Warrior',
    role: 'Melee · durable',
    blurb: 'Fights up close with wide swings and a leaping finisher. The toughest class, and the more enemies around it the faster its abilities come back.',
    stats: { hp: 1.05, ad: 1.45, as: 1.2, armor: 1, ms: 1.12, crit: 0, haste: 10 },
    basic: { range: 2.1, mult: 1 },
    passive: { name: 'Battle Rhythm', desc: 'Every enemy hit by Cleave or Whirlwind takes 0.3 seconds off your other cooldowns (up to 1.5 seconds per swing). Momentum: Cleave and Whirlwind deal 6% more for every enemy they hit after the first (up to 48% more). Wade into a crowd and Skyfall comes round again.', rhythm: 0.3, rhythmMax: 1.5, momentum: 0.06, momentumMax: 0.48 },
    abilities: Object.assign({}, ABILITIES, CLASS_SKILLS.warrior), // (1.32) and its class skills (Z, C)
  },

  archer: {
    name: 'Archer',
    role: 'Ranged · basic attacks',
    blurb: 'Shoots from range and attacks fast. Every third shot is a guaranteed crit, and crit chance over 100% becomes extra crit damage.',
    stats: { hp: 0.85, ad: 1.2, as: 1.32, armor: 0.7, ms: 1.05, crit: 0, haste: 0 }, // (gear rework) no free crit: only the Rogue has its own (Ko Ko, 14 Dec)
    basic: { range: 9.5, mult: 1, shot: 'arrow', speed: 32 },
    passive: { name: 'Steady Aim', desc: 'Every third basic attack gets +100% crit chance: it always crits, and any crit chance over 100% becomes extra crit damage on that shot.' },
    abilities: {
      q: {
        key: 'Q', name: 'Piercing Shot', type: 'line', icon: 'pierce', unlock: 1, cd: 5, range: 15, width: 1.4,
        dmg: (s, lvl) => 1.5 * s.ad + 12 + 5 * lvl,
        desc: 'Loose an arrow that pierces every enemy in a line.',
      },
      w: {
        key: 'W', name: 'Barrage', type: 'barrage', icon: 'barrage', unlock: 15, cd: 8, range: 11, count: 5, gap: 0.09,
        dmg: (s, lvl) => 0.55 * s.ad + 2 + 1 * lvl, // per arrow
        desc: 'Loose 5 arrows at one target in quick succession. Each arrow counts as a basic attack: it advances Steady Aim and can be its guaranteed crit.',
      },
      e: {
        key: 'E', name: 'Evasive Roll', type: 'dash', icon: 'roll', unlock: 3, cd: 9, range: 5.5, minRange: 3, duration: 0.3, width: 0,
        rush: { as: 0.5, time: 4 },
        dmg: () => 0,
        desc: 'Roll toward your cursor, then attack 50% faster for 4 seconds. Nothing can hit you mid-roll.',
      },
      r: {
        key: 'R', name: 'Arrow Storm', type: 'zone', icon: 'storm', unlock: 6, cd: 40, range: 12, radius: 5, duration: 3, tick: 0.5, slow: 0.3, slowDur: 1, channel: 1, channelSlow: 0.6, opening: 0.5, pin: 1.2, cage: true, // (2.13.4) a ring of arrows round the storm (sim/archerkit.js CAGE) // (0.51) drawn for 1 s (slowed 60%), then Skyfall: half the storm lands at once and pins
        dmg: (s, lvl) => 3.0 * s.ad + 60 + 14 * lvl,
        desc: 'Draw for 1 second (you can walk, slowly), then loose high into the sky. Skyfall: the first arrows land together for half the storm\'s damage again and pin everything inside (90% slower for 1.2 s), then arrows rain on the area for 3 seconds, slowing everything inside A ring of arrows stands round the storm while it lasts: an enemy caught inside that tries to leave is tripped (stunned 0.8 s), struck and thrown back in.',

      },
    },
  },

  rogue: {
    name: 'Rogue',
    role: 'Melee · burst and mobility',
    blurb: 'Fast and fragile. Gets behind enemies, or stuns them with a parry, then bursts them down.',
    stats: { hp: 0.85, ad: 1.05, as: 1.2, armor: 0.75, ms: 1.15, crit: 15, haste: 0 },
    basic: { range: 2.1, mult: 1 },
    passive: { name: 'Opportunist', loot: 0.35, desc: '+15% crit chance. Mercy Stroke hits far harder from behind or on a stunned enemy. Treasure Sense (0.94): you, and everyone in your party, find gear 35% more often (several Rogues do not add up).' },
    abilities: {
      q: {
        key: 'Q', name: 'Mercy Stroke', type: 'strike', icon: 'stab', unlock: 1, cd: 3.5, range: 3.4, behind: 0.6,
        dmg: (s, lvl) => 1.9 * s.ad + 12 + 5 * lvl,
        desc: 'Stab the enemy nearest your cursor. 60% more damage from behind or against a stunned enemy.',
      },
      w: {
        // (2.13.2) the knives stay in what they hit: press again to rip them back (sim/roguekit.js RIP)
        key: 'W', name: 'Fan of Knives', type: 'nova', icon: 'knives', unlock: 15, cd: 8, radius: 4.5, knockback: 0, bleed: 0.8, rip: true,
        dmg: (s, lvl) => 0.9 * s.ad + 10 + 4 * lvl,
        desc: 'Throw knives all around you: enemies hit bleed for 80% attack damage over 3 seconds, and the knives stay in them. Press again within 3 seconds to rip every knife back to you: each enemy holding one is struck again for 60% and dragged 2.5 m toward you.',
      },
      e: {
        key: 'E', name: 'Nightstep', type: 'dash', icon: 'blink', unlock: 3, cd: 6, range: 8.5, minRange: 2, duration: 0.1, width: 0,
        empower: { mult: 1.35, time: 3 },
        dmg: () => 0,
        desc: 'Blink a long way toward your cursor. The next ability you use within 3 seconds deals 35% more.',
      },
      r: {
        // (2.13.2) a kill readies it again at once: a chain of executions through a weakened pack
        // (2.15.0) Ko Ko: "rogue's last rite ability is quite bad". An execution now: harder the more the enemy has lost,
        // and a kill carries you on by itself to the next (up to four more), each leap a little lighter. 40 s became 28.
        key: 'R', name: 'Last Rites', type: 'strike', icon: 'rites', unlock: 6, cd: 28, range: 10, gap: true, behind: 0, rites: { missing: 1, bossMissing: 0.5, chain: 4, reach: 9, fade: 0.8 },
        dmg: (s, lvl) => 3.6 * s.ad + 70 + 16 * lvl,
        desc: 'Leap to the enemy nearest your cursor and give it the death the mountain denied it: harder the more health it has lost (up to twice as hard; a boss, half as much again). If it dies you leap on by yourself to the next enemy within 9 m, and on again for each kill: up to four more, each 80% as hard as the last.',
      },
    },
  },

  mage: {
    name: 'Mage',
    role: 'Ranged · abilities',
    blurb: 'Weak basic attacks, strong spells on short cooldowns. Keep your distance and aim.',
    stats: { hp: 0.82, ad: 1.32, as: 0.85, armor: 0.65, ms: 1.06, crit: 0, haste: 25 },
    basic: { range: 10, mult: 0.6, shot: 'spark', speed: 42 }, // (1.14) faster // (0.56.3) reach 8.5 -> 10
    passive: { name: 'Attunement', desc: '2.5% chance that a skill has no cooldown. Basic attacks deal 60% damage (125% up to level 10, easing to 60% by level 30). Arcane Ward: a barrier worth 15% of your health takes damage before you do, and comes back 5 seconds after you were last hurt.', ward: 0.15 },
    abilities: {
      q: {
        key: 'Q', name: 'Fire Bolt', type: 'bolt', icon: 'firebolt', unlock: 1, cd: 3, range: 16, speed: 50, splash: 3.4, splashMult: 0.6,
        dmg: (s, lvl) => 1.7 * s.ad + 18 + 6 * lvl,
        desc: 'Hurl a bolt at your cursor. It bursts on the first enemy and scorches others nearby for 60%.',
      },
      w: {
        key: 'W', name: 'Frozen Orb', type: 'orb', icon: 'frostorb', unlock: 15, cd: 9, range: 16, minRange: 2.5, speed: 15, radius: 3.9, burst: 6.4, // (1.14) faster and much bigger
       
        tick: 0.25, shard: 0.16, chill: 0.3, slow: 0.5, slowDur: 3,
        dmg: (s, lvl) => 1.05 * s.ad + 14 + 5 * lvl,
        desc: 'Send a slow orb of ice drifting to your cursor. Everything it passes is cut by shards and chilled, then it shatters for heavy damage, slowing by 50% and interrupting normal enemies. Press W again to shatter it early.',
      },
      e: {
        key: 'E', name: 'Starwake', type: 'dash', icon: 'starwake', unlock: 3, cd: 8, range: 8.5, minRange: 2, duration: 0.08, width: 0,
        motes: { count: 3, range: 14, speed: 34 },
        dmg: (s, lvl) => 0.65 * s.ad + 10 + 4 * lvl, // per mote
        desc: 'Blink toward your cursor and loose 3 motes of starlight that seek out the nearest enemies (a different one each, when there are three). They cannot be parried or sent back.',
      },
      r: {
        // (2.13.3) and it breaks: four burning fragments roll out from where it lands (sim/magekit.js FRAG)
        key: 'R', name: 'Meteor', type: 'meteor', icon: 'meteor', unlock: 6, cd: 40, range: 16, radius: 7.4, delay: 0.6, stun: 1, frags: true,
        dmg: (s, lvl) => 3.8 * s.ad + 80 + 18 * lvl,
        desc: 'Call a meteor onto your cursor. It lands after a moment for heavy damage and a stun, and breaks into four burning fragments that roll outward 8 m, striking everything they pass for 40%.',
      },
    },
  },
};
if (CONFIG.MENDER) CLASSES.mender = MENDER_CLASS; // (docs/design/mender.md; the rest of its tables: menderopen.js, menderpaths.js)
export const CLASS_IDS = Object.keys(CLASSES);
for (const id of CLASS_IDS) CLASSES[id].id = id;
// (1.32) every class's own skills on Z and C (sim/classskills.js)
for (const cls of ['archer', 'rogue', 'mage']) Object.assign(CLASSES[cls].abilities, CLASS_SKILLS[cls]);
