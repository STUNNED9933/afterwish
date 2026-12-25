// After The Unmade (0.26): world tiers, elite enemies, Echo Rifts and Wishborne levels.
// Only data and small pure helpers live here; the World (world.js) uses them.

import { CONFIG } from '../config.js';
import { expToNext, levelPace, LEVEL_PACE_188 } from './defs.js';

/**
 * World tiers. Beating The Unmade on a tier unlocks the next. From tier II every map out in
 * the world is level 100, and the tier multiplies enemy health and damage, EXP and loot.
 *   elite:  chance a camp enemy spawns as an elite      affixes: how many modifiers it gets
 *   minRarity: the least rarity any gear drop can be      loot: drop chance multiplier
 */
export const TIERS = [
  null,
  // doom: how much of your max health a boss's Doom takes (0.28); none on tier I, except on someone idle
  // (0.65) pace: wind-ups take this long (never under 0.3 s, so the parry flash still comes in time);
  // tempo: the rest between attacks; move: how fast they close in. Loot rose with them (II 1.5 to 1.75,
  // III 2 to 2.45, IV 2.6 to 3.2, V 3.2 to 4).
  // (gear rework, round 4) II to IV are the level-100 places past The Unmade (Asterfell, the Starwell, the Wilds): their
  // health and damage were 2.2/1.5, 3.6/1.9 and 6/2.5, sized for a level 100 hero in Immortals +8, which hit four times
  // as hard as one in plain gear. Gear by level is closer together (the best at 100 about one and a half times the
  // plain), so they are 1.5/1.25, 2/1.45 and 2.6/1.7. V (the Deep, Caelum, Lacuna: levels 160 to 200) is as it was.
  { n: 1, numeral: 'I', name: 'The Road', hp: 1, dmg: 1, exp: 1, loot: 1, elite: 0.03, affixes: 1, minRarity: 0, doom: 0, pace: 1, tempo: 1, move: 1 },
  { n: 2, numeral: 'II', name: 'The Unwished', hp: 1.5, dmg: 1.25, exp: 1.6, loot: 1.75, elite: 0.1, affixes: 1, minRarity: 1, doom: 0.25, pace: 0.92, tempo: 0.85, move: 1.08 },
  { n: 3, numeral: 'III', name: 'Hollow Stars', hp: 2, dmg: 1.45, exp: 2.4, loot: 2.45, elite: 0.14, affixes: 2, minRarity: 2, doom: 0.35, pace: 0.88, tempo: 0.78, move: 1.12 },
  { n: 4, numeral: 'IV', name: 'The Unmaking', hp: 2.6, dmg: 1.7, exp: 3.4, loot: 3.2, elite: 0.18, affixes: 2, minRarity: 3, doom: 0.45, pace: 0.84, tempo: 0.72, move: 1.16 },
  { n: 5, numeral: 'V', name: 'Afterwish', hp: 9.5, dmg: 3.2, exp: 4.6, loot: 4, elite: 0.22, affixes: 3, minRarity: 3, doom: 0.6, pace: 0.8, tempo: 0.66, move: 1.2 },
  // (1.9.25) Nightmare, World Tier VI (it was a switch for bosses): every enemy five times tier V's health and
  // damage, every boss fighting dirty, matched to the strongest hero there and leaving its sticker; paid for it:
  // four times tier V's EXP and gold, twice its drops, nothing under Mythic, and a better Immortal from a hoard.
  // The Deep and Caelum are built on tier V, and on Nightmare they are built on this.
  { n: 6, numeral: 'VI', name: 'Nightmare', nightmare: true, hp: 47.5, dmg: 16, exp: 18.4, loot: 8, elite: 0.3, affixes: 3, minRarity: 4, doom: 0.75, pace: 0.76, tempo: 0.6, move: 1.24 },
];
/** The top of the regular tiers (V): what the Deep and Caelum are built on, and what the Cinder opens at once. */
export const MAX_TIER = 5;
/** (1.9.25) Nightmare: World Tier VI, opened by beating The Unmade on tier V. */
export const NIGHTMARE_TIER = 6;
/** (1.13.8) How a tier is named on screen: "World Tier III", and Nightmare simply "Nightmare" (never "VI"). */
// (1.89) World Tiers are no longer chosen: a tier is how strong a place is, shown as its Peril ("Peril IV")
export const tierLabel = (t) => (t === NIGHTMARE_TIER ? 'Nightmare' : TIERS[t] ? `Peril ${TIERS[t].numeral}` : `Peril ${t}`);
/**
 * (1.89) How far past The Unmade a hero has come, 1 to 5: what "reach World Tier N" used to ask (rarer wild wyrms and
 * troves, some companions and a title, Come Home's rewards). 2: The Unmade has fallen; 3: The Herald (Asterfell);
 * 4: The Asker (the Starwell); 5: The Cinder (the Deep) or one of Caelum's Granted. A hero from before keeps the
 * tier they had reached.
 */
export function reachOf(p) {
  const k = (p && p.bossKills) || {};
  const now = k.cinder > 0 || k.ianitor > 0 || k.arbiter > 0 || k.desiderium > 0 || k.fiat > 0 ? 5 : k.asker > 0 ? 4 : k.herald > 0 ? 3 : k.boss3 > 0 ? 2 : 1;
  return Math.max(now, Math.min(MAX_TIER, (p && p.tierMax) || 1));
}
/** What each step of reachOf asks, in words. */
export const REACH_HOW = ['', '', 'once The Unmade has fallen', 'once The Herald has fallen (Asterfell)', 'once The Asker has fallen (the Starwell)', "once The Cinder or one of Caelum's Granted has fallen"];
/** (1.89) Where each strength is met: for the pages that list what each pays. */
export const TIER_PLACES = ['', 'The road, to level 99', 'Asterfell', 'The Starwell', 'The Shattered Wilds', 'Caelum, the Deep and Lacuna', 'Nightmare'];
/** ...and short, for a row or a bracket: "III", or "Nightmare". */
export const tierShort = (t) => (t === NIGHTMARE_TIER ? 'Nightmare' : TIERS[t] ? TIERS[t].numeral : String(t));
export const TOP_TIER = TIERS.length - 1;
/** (1.9.25) Nightmare's boss hoards: this much more (percentage points) Immortal chance for the best piece. */
export const NIGHTMARE_IMMORTAL = 4;
/**
 * (1.9.28) On Nightmare an enemy's blow is a threat whatever your gear: at least this share of your max health (before
 * armor, which still reduces it), by how long it is wound up: 20% for a quick one (0.5 s or less) to 50% for a long,
 * telegraphed one (1.5 s or more). A volley shares it between its shots.
 */
// (1.9.49) After armour now (before it, endgame armour let only an eighth of the 50% through). Armour still softens it
// by up to `soften` (a quarter), and in Nightmare no one hit takes more than `cap` of max health: two of the big ones
// and a mistake, not one.
// (1.13.8) a blow's share of max health is now true damage on top of the blow itself (no armour, no damage reduction),
// so tanks feel it too; still never more than 60% of max health in one hit, so a hero at full health is never one-shot
export const NIGHTMARE_BLOW = { min: 0.12, max: 0.45, from: 0.5, to: 1.5, cap: 0.6 };
export const nightmareBlow = (windup) => {
  const B = NIGHTMARE_BLOW, k = Math.max(0, Math.min(1, ((windup || 0) - B.from) / (B.to - B.from)));
  return B.min + (B.max - B.min) * k;
};
/**
 * (1.9.31) Nightmare, sized to you. Eternal passives make a hero's damage on a boss many times what it is on anything
 * else (Sunder and Focus stack to 30 there), so no one number fits every class and every gear. The game measures two
 * things as you fight (World.noteDamage): your damage a second on bosses, and on everything else. Then:
 * - a boss lasts its fight (seconds) at your boss damage: 5 minutes for a boss, 7 for The Unmade or The Asker, 8 for
 *   a Primordial, 10 for one of the Granted; never measured on bosses yet, it takes your measure for `calib` seconds
 *   of fighting first, and sets its health from that;
 * - anything else takes at least `mob` seconds of your damage (`elite` for an elite): never a one-shot.
 * A boss pays Eternity Essence for the damage it took, as that damage would on the Zenith: the stronger you are, the
 * more you earn a minute.
 */
/** (1.9.35) How many on each class's Nightmare board are its Champions (and wear the Champion's look). */
export const NM_CHAMPIONS = 3;
/** (1.9.35) The Champion's look by place: its colours, and what it is called. */
export const CHAMPION_LOOKS = {
  1: { name: 'Nightmare Champion', main: 0xffe3a0, edge: 0xfff8e8, motes: 70 }, // (1.9.40) radiant gold and white
  2: { name: 'Nightmare Champion', main: 0xd6e6ff, edge: 0x9cc4ff, motes: 56 }, // silver and pale blue
  3: { name: 'Nightmare Champion', main: 0xffc8a8, edge: 0xffa0b8, motes: 48 }, // rose gold
}
export const NIGHTMARE_FIGHT = { boss: 180, final: 180, primordial: 180, granted: 210, bars: 100, calib: 30, warm: 10, mob: 3, elite: 7, fromBoss: 0.6, expCap: 50 }; // (1.9.37) fromBoss: share of the boss measure a lesser enemy's size never falls under; expCap: most times its EXP (1.9.39: the square root of its health multiple, at most 50) // (calib: watched this long, judged from `warm` on, past the ramp-up)
/** (1.9.30) The Primordials' bars on any tier (their health in one bar barely moved). */
export const PRIMORDIAL_BARS = 100;


/**
 * Doom (0.28): a violet circle under a hero's feet that takes a share of max health, which
 * no armor, parry or block reduces; only walking out or dashing through avoids it. Every boss
 * out in the world casts one now and then from tier II (The Unmade casts two in a row), and
 * any boss casts one on a hero who has stood idle near it for a few seconds, on every tier.
 */
export const DOOM = {
  radius: 3, // m
  warn: 1.6, // seconds from the circle appearing to the hit
  first: 8, // seconds into a fight before the first one
  every: 14, // seconds between them (The Unmade: 11)
  finalEvery: 11,
  second: 0.9, // The Unmade's second circle, at wherever you went
  idle: 4, // seconds without any input near a boss before it Dooms you
  idleAgain: 2.5, // ...and again while you stay idle
  idlePct: 0.15, // the least an idle Doom takes, even on tier I
  idleStep: 0.15, // ...and each idle Doom in a row takes this much more
  range: 26, // a boss only Dooms heroes this close
  rift: (tier) => Math.min(0.6, 0.3 + 0.02 * Math.max(0, tier - 34)), // rift guardians
};
/** Elites only start showing up on tier I from this map level (the first maps stay gentle). */
export const ELITE_FROM_LEVEL = 20;

/**
 * Elite modifiers. An elite has more health, hits a little harder, is bigger, and pays three
 * times the EXP and gold plus an extra piece of gear. Each modifier changes how you fight it.
 */
export const AFFIXES = {
  vampiric: { name: 'Vampiric', color: 0xd0303a, desc: 'Heals 4% of its health each time it hits you.' },
  frostbound: { name: 'Frostbound', color: 0x9fe6ff, desc: 'Its hits chill you: 35% slower for 2 seconds.' },
  reflective: { name: 'Reflective', color: 0xe8e4dc, desc: 'Sends 20% of your basic attack damage back at you. Crack its mirror: two ability hits (or a Windrunner\'s gusts) shatter it for 6 seconds, and parrying it shatters it at once. While shattered it reflects nothing and takes 20% more damage.' },
  swift: { name: 'Swift', color: 0x7ff5a0, desc: 'Moves 40% faster and winds up its attacks 25% faster.' },
  shielded: { name: 'Shielded', color: 0xf0c45a, desc: 'A shield worth 40% of its health takes damage first. Parry one of its attacks to shatter it at once.' },
  volatile: { name: 'Volatile', color: 0xff8a3a, desc: 'Bursts a moment after it dies. Step out of the circle.' },
};
export const AFFIX_IDS = Object.keys(AFFIXES);
export const ELITE = { hp: 2.6, dmg: 1.25, scale: 1.22, reward: 3 };

/** Echo Rifts: a timed run through a random map. Each tier is tougher than the last. */
export const RIFT = {
  time: 360, // seconds to beat the guardian
  need: 0.7, // share of the rift's enemies (elites count 3) to call the guardian
  guardians: ['boss', 'boss2', 'boss3'],
  themes: ['greenwood', 'fen', 'ridge', 'keep', 'frost', 'dunes', 'hollow', 'spire', 'maw', 'sanctum'],
};
/**
 * (2.58.0) Ko Ko, 25 December 2026: "no enemies scaled to the player". A rift was as strong as whoever led it; each tier has a level of its own now, five apart, 35 to 200, and
 * past the last each is a sixth tougher than the one before, for as far as anyone can go. The tiers up to a hero's own level are open to them; the rest are opened one by one, as before.
 */
export const RIFT_LEVELS = { from: 35, step: 5, top: 34 };
export const riftLevel = (t) => Math.min(200, RIFT_LEVELS.from + RIFT_LEVELS.step * (Math.max(1, t) - 1));
export const riftOwn = (level) => Math.max(1, Math.min(RIFT_LEVELS.top, 1 + Math.floor(((level || 1) - RIFT_LEVELS.from) / RIFT_LEVELS.step)));
/** The highest tier this hero may choose. */
export const riftTop = (p) => Math.max(p.riftMax || 1, riftOwn(p.level));
// how much sturdier than the road's own a rift's enemies are, at a tier of each kind: a hero of its level in ordinary gear, alone, takes about four of the six minutes
// (written by tools/riftfit.mjs --fit)
export const RIFT_TOUGH = [[1, 21], [4, 13], [8, 20], [11, 55], [15, 157], [22, 307], [29, 304], [32, 212.51], [34, 559]];
/** Health and damage multipliers for rift tier r, on top of its level. */
export function riftScale(r) {
  const t = Math.min(RIFT_LEVELS.top, Math.max(1, r)), K = RIFT_TOUGH;
  let i = 1;
  while (i < K.length - 1 && t > K[i][0]) i++;
  let hp = K[i - 1][1] + ((K[i][1] - K[i - 1][1]) * (t - K[i - 1][0])) / (K[i][0] - K[i - 1][0]), dmg = 1.4;
  // Repeated multiplication rather than Math.pow, which browsers may round differently.
  for (let n = RIFT_LEVELS.top; n < r; n++) {
    hp *= 1.17;
    dmg *= 1.075;
  }
  return { hp, dmg };
}

/**
 * Wishborne: past level 100, EXP keeps filling endless Wishborne levels. Each one is a Wish
 * point to put into a small, uncapped bonus.
 */
export const WISH_STATS = {
  // (0.61.8) Might is adaptive: it raises whatever your damage comes from. That is attack damage, or spell
  // power for a Mage (one stat inside the game), and for a Bulwark armor too, which Weight of Iron turns into damage.
  might: {
    name: 'Might', each: 0.6, unit: '% attack damage',
    unitFor: (cls, spec) => (cls === 'mage' ? '% spell power' : spec === 'bulwark' ? '% attack damage and armor' : '% attack damage'),
    apply: (m, n, cls, spec) => { m.adPct += 0.006 * n; if (spec === 'bulwark') m.armorPct += 0.006 * n; },
  },
  vigor: { name: 'Vigor', each: 0.8, unit: '% health', apply: (m, n) => { m.hpPct += 0.008 * n; } },
  swift: { name: 'Swiftness', each: 0.4, unit: '% attack speed', apply: (m, n) => { m.asPct += 0.004 * n; } },
  focus: { name: 'Focus', each: 0.1, unit: '% chance a skill has no cooldown', apply: (m, n) => { m.haste += n; } },
  keen: { name: 'Keen Eye', each: 0.3, unit: '% crit chance', apply: (m, n) => { m.crit += 0.3 * n; } },
};
export const WISH_IDS = Object.keys(WISH_STATS);
/** EXP for the next Wishborne level (a little more each time). */
/** (1.8) EXP for the next Beyond level (levels 101 to 200, earned in Lacuna). */
export function beyondNeed(b) {
  return Math.round(capExp() * 10 * (1 + 0.04 * b)); // about 4 minutes of Lacuna for 101, 20 for 200
}

export function wishNeed(w) {
  return Math.round(capExp() * 0.6 * (1 + 0.03 * w));
}

/**
 * (1.94.1) What the last level before the cap needed before the climb to 100 was timed again in 1.92. Wishborne and
 * Beyond levels are priced in it, and 1.92 was about the road to 100: without this every level past 100 (and so the
 * Fourth Job, which waits on 1,000 Wishborne levels) took 4.4 times as long as the day before, which nobody asked for.
 */
export function capExp() {
  const L = CONFIG.ENDGAME_LEVEL - 1;
  return (expToNext(L) * levelPace(L, LEVEL_PACE_188)) / levelPace(L);
}

/**
 * The Deep (0.54, Act III; docs: the Act III design doc). Five Depths, VI to X, under the world tiers:
 * an optional extreme mode for heroes past tier V. Choosing a Depth changes every map out in the world,
 * as a world tier does (level 100, tier V's numbers times the Depth's own), and gives every enemy an Ember
 * requirement; each Depth also has its Primordial's own domain, reached from the crack under the Starwell.
 *
 * Ember is what a hero has learned from ending: +10 for every rebirth, and up to +5 a Depth from Kindling
 * found there, all kept through rebirth. Your Ember against an enemy's requirement scales what you deal
 * and take (EMBER_CURVE); below half of it every hit you land is 1.
 */
export const DEEP = {
  // Ember from a rebirth (0.54.1; 0.58.2) follows everything you give up: the gear you wear (not the
  // Heirloom, which you keep) and everything in your bag, by its Echo value (rarity, +levels, stars).
  // Square root: a first life's gear (~400) gives about 15, so with The Breath Below's 8 the first
  // rebirth clears Depth VI comfortably; a built set gives 25 to 30, a maxed one up to the cap, so a
  // new Depth opens every rebirth or two.
  emberK: 0.8, // Ember = emberK x sqrt(what you give up)...
  emberMax: 80, // ...up to this from one rebirth (1.81: was 45)...
  emberFloor: 75, // ...and never less (1.81): two rebirths and the story's 8 are the 155 the deepest Depth asks
  kindlingMax: 5, // Ember from each Depth's Kindling
  kindling: { normal: 0.004, elite: 0.06, boss: 1 }, // chance a kill there finds one (a Primordial: always)
  level: 100, // the least level to go down
  depths: {
    6: { n: 6, numeral: 'VI', name: 'The Ashen Deep', map: 'deep6', ember: 30, /* (14 Dec) Resonance asked (sim/sigils.js): was 15 Ember */ hp: 1.5, dmg: 1.3, exp: 1.3, loot: 1.2, pace: 0.97, color: 0xff6a2a, primordial: 'cinder', title: 'Ending' },
    7: { n: 7, numeral: 'VII', name: 'The Drowned Court', map: 'deep7', ember: 70, /* (14 Dec) Resonance asked (sim/sigils.js): was 50 Ember */ hp: 2.2, dmg: 1.6, exp: 1.6, loot: 1.4, pace: 0.95, color: 0x3ac0c0, primordial: 'undertow', title: 'Forgetting' },
    8: { n: 8, numeral: 'VIII', name: 'The Undergrowth', map: 'deep8', ember: 120, /* (14 Dec) Resonance asked (sim/sigils.js): was 85 Ember */ hp: 3.2, dmg: 2.0, exp: 2.0, loot: 1.6, pace: 0.93, color: 0x9ad06a, primordial: 'rootmother', title: 'Growing' },
    9: { n: 9, numeral: 'IX', name: 'The Glass Choir', map: 'deep9', ember: 180, /* (14 Dec) Resonance asked (sim/sigils.js): was 120 Ember */ hp: 4.5, dmg: 2.5, exp: 2.4, loot: 1.8, pace: 0.91, color: 0xc8e8ff, primordial: 'choir', title: 'Remembering' },
    10: { n: 10, numeral: 'X', name: 'The Quiet', map: 'deep10', ember: 250, /* (14 Dec) Resonance asked (sim/sigils.js): was 155 Ember */ hp: 6.5, dmg: 3.0, exp: 3.0, loot: 2.0, pace: 0.9, color: 0xb8b0d8, primordial: 'stillness', title: 'Enough' },
  },
};
export const DEPTH_IDS = [6, 7, 8, 9, 10];
// [your Ember / needed, damage you deal, damage you take], straight lines between; below the last, 1 a hit.
export const EMBER_CURVE = [[1.3, 1.25, 0.8], [1, 1, 1], [0.9, 0.7, 1.3], [0.75, 0.35, 1.7], [0.6, 0.1, 2.2], [0.5, 0.04, 3]];

/** Ember a rebirth gives for gear worth `value` (Echo Essence, see rebirth.js essenceFor). */
export function emberForGear(value) {
  return Math.min(DEEP.emberMax, Math.max(DEEP.emberFloor, Math.floor(DEEP.emberK * Math.sqrt(Math.max(0, value || 0)))));
}

/**
 * Mastery (0.63, docs/design/mastery.md): every Primordial beaten on a class is a point of Mastery for the whole
 * account (5 a class, 20 in all), read from what each class's save keeps through rebirth (rebirth.act3).
 */
// Caelum (0.64, docs/design/mastery.md): where the Granted live, above the Starwell. Four maps, walked in
// order by their portals (the first by the Waygate, once Wren's The Sky Road is taken). Built on tier V
// like the Deep, but there is no Ember: each map asks for an Animus instead (what Mastery gives), and
// its Dominion attacks are how it asks. Short of it you may still try; see world.js hitPlayer.
export const CAELUM = {
  maps: {
    skyroad: { pace: 0.95, n: 1, numeral: 'I', name: 'The Sky Road', animus: 0.25, points: 5, hp: 6.5, dmg: 3.0, exp: 3.0, loot: 2.0, boss: 'ianitor', color: 0xf2e6c0 },
    answers: { pace: 0.93, n: 2, numeral: 'II', name: 'The Court of Answers', animus: 0.5, points: 10, hp: 7.5, dmg: 3.2, exp: 3.3, loot: 2.2, boss: 'arbiter', color: 0xe8d8a8 },
    wants: { pace: 0.91, n: 3, numeral: 'III', name: 'The Hall of Wants', animus: 0.75, points: 15, hp: 8.5, dmg: 3.4, exp: 3.6, loot: 2.4, boss: 'desiderium', color: 0xf0c890 },
    zenith: { pace: 0.9, n: 4, numeral: 'IV', name: 'The Zenith', animus: 1, points: 20, hp: 10, dmg: 3.6, exp: 4.0, loot: 2.6, boss: 'fiat', color: 0xffffff },
  },
  ids: ['skyroad', 'answers', 'wants', 'zenith'],
  hard: { hp: 1.5, dmg: 1.2 }, // (0.70) every map, on top of its own: the borrowed skills (beat the Quiet first) came with a price
  // (level 200) every enemy in Caelum at a twelfth of the health: it was sized for Eternal gear about a thousand times an
  // Immortal +10 set; now a set at level 30 is 2.5 times one. The first Granted asks about what an Immortal +10 hero has,
  // the Zenith's what a full Eternal 30 set does. (Essence for damage counts against the Zenith as it is now: zenithHp.)
  tone: 1 / 12,
  toneDmg: 1 / 25, // and its blows a twenty-fifth: an Eternal hero has about a twenty-fifth of the health it had
  bossHp: 50, // (0.71) the Granted themselves: a hundred bars (they let Eternal gear fall); (0.74) halved, 50 times the health
  bossBars: 100,
  // (2.16.8) Ko Ko: "caelum bosses are end game but they need to be able to be beaten before eternity gear". An average
  // level-200 hero in Immortal +10 fell to the Granted in under a minute and a half (they won only by bursting them down
  // in seconds): their blows at this share, their health set for 1.5 to 3 minute fights (levels200.js BOSS_FIT).
  grantedDmg: 0.3, // (2.17.0) 0.35 while they stood at 184 to 199: all four are level 201 now, a level over the hero at the cap, and hit that much harder
  // (0.71.1) ...and paid for it: 20x the gold, twice the hoard, a better best piece, a sure Immortal, 3x keys and shards
  bossLoot: { gold: 20, items: 2, top: [0, 0, 0, 0, 10, 50, 40], immortal: 1, keys: 3 },
  quest: 'sky1', // Wren's first Caelum quest opens the Sky Road on the Waygate
};
/** Is this hero short of what a Caelum map asks (0.64)? A tiny margin so 0.15 from 5 points always counts. */
export const animusShort = (have, need) => need > 0 && (have || 0) + 1e-6 < need;

// (0.66) Each world (tiers I to V, then Depths VI to X) adds a quarter of a percent to a boss hoard's chance
// of an Immortal: the Unmade's 5% is 6% on tier V; the Stillness's 12% is 14.25% at Depth X.
export const IMMORTAL_PER_WORLD = 0.25;
/** A hoard's best-piece weights (out of 100) on world `n` (1 to 10). */
export const hoardTop = (top, n, nightmare = false) => {
  if (!(n > 1 && top[6] > 0)) return top;
  const more = IMMORTAL_PER_WORLD * (n - 1) + (nightmare ? NIGHTMARE_IMMORTAL : 0); // (1.9.25) and more on Nightmare
  return top.map((w, i) => (i === 6 ? w + more : i === 5 ? Math.max(0, w - more) : w));
};

export const MASTERY = {
  quests: { deep2: 6, deep3: 7, deep4: 8, deep5: 9, deep6q: 10 }, // the Primordial quests, and their Depths
  classes: ['warrior', 'archer', 'rogue', 'mage'],
  animus: 0.05, // (0.71.1) Animus: 5% for each point (25% a class mastered)...
  animusMax: 1, // ...up to 100% (all 20). Where you have what is asked, Mind-Lock cannot touch you; at 100%, nowhere can
  headStart: 0.5, // an alt starts with half the best Ember among the account's other classes
  exp: 0.25, // (0.70.4) +25% EXP for every hero for each class mastered (its Quiet beaten)...
  expMax: 0.75, // ...up to +75%
  quest: 'lives', // The Other Lives: the quest that opens it
};
/** The Depths (6 to 10) whose Primordial this rebirth record has beaten. */
export function primordialsOf(rb) {
  const out = [];
  if (rb && rb.act3) for (const id in MASTERY.quests) if (rb.act3[id]) out.push(MASTERY.quests[id]);
  return out.sort((a, b) => a - b);
}
/**
 * What the account's other lives give one hero. `lives` is { cls: { prim: [depths], ember } } for the
 * account's classes (main.js offline, the server online); the hero's own class is read live from `cls`/`rb`.
 */
export function masteryFor(lives, cls, rb) {
  const by = {};
  for (const c of MASTERY.classes) by[c] = c === cls ? primordialsOf(rb) : (lives && lives[c] && Array.isArray(lives[c].prim) ? lives[c].prim.filter((d) => d >= 6 && d <= 10) : []);
  const points = MASTERY.classes.reduce((n, c) => n + new Set(by[c]).size, 0);
  const mastered = MASTERY.classes.filter((c) => by[c].includes(10));
  let best = 0;
  for (const c of MASTERY.classes) if (c !== cls && lives && lives[c]) best = Math.max(best, Math.floor(lives[c].ember || 0));
  const open = !!(rb && rb.act3 && rb.act3[MASTERY.quest]) || MASTERY.classes.some((c) => c !== cls && lives && lives[c] && lives[c].open);
  return { by, points, mastered, open, animus: Math.min(MASTERY.animusMax, MASTERY.animus * points), headStart: Math.floor(best * MASTERY.headStart) };
}

/** A hero's Ember: what each rebirth gave, and Kindling from each Depth (kept in the rebirth record). */
export function emberOf(rb) {
  if (!rb) return 0;
  let n = rb.ember || 0;
  for (const d of DEPTH_IDS) n += Math.min(DEEP.kindlingMax, (rb.kindling && rb.kindling[d]) || 0);
  return n;
}

/** What your Ember does against a requirement: { dealt, taken, one } (one: every hit you land is 1). */
export function emberScale(ember, need) {
  if (!(need > 0)) return { dealt: 1, taken: 1, one: false };
  const r = ember / need;
  const C = EMBER_CURVE;
  if (r >= C[0][0]) return { dealt: C[0][1], taken: C[0][2], one: false };
  const last = C[C.length - 1];
  if (r < last[0]) return { dealt: 0, taken: last[2], one: true };
  for (let i = 1; i < C.length; i++) {
    const [r0, d0, t0] = C[i - 1], [r1, d1, t1] = C[i];
    if (r >= r1) {
      const k = (r - r1) / (r0 - r1);
      return { dealt: d1 + (d0 - d1) * k, taken: t1 + (t0 - t1) * k, one: false };
    }
  }
  return { dealt: last[1], taken: last[2], one: false };
}
