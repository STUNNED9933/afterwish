// All the numbers you are most likely to want to tune live here.
// Change a value, run `npm run build`, refresh the page.

export const CONFIG = {
  // (2.5.0) Nightmare is gone (Ko Ko: "i think the nightmare bosses have become obsolete can we remove them?"): World Tier VI,
  // its bosses, hunts, Board, Techniques, and the titles, stickers and looks only it gave. What a save earned is kept, and
  // so is what it remembers (tierMax 6, Nightmare wins): true brings it all back as it was.
  NIGHTMARE_ON: false,
  ENLIGHTEN_ON: false,
  // (2.5.2) Mastery Books (Ko Ko: "sell mastery books for certain skills to give players more goals"), MapleStory's: one
  // for each 3rd and 4th Job skill of a subclass, sold by the Bookseller in Haven for gold, read at once. It raises the
  // skill's top by `levels` and brings the points for them (so a full tree still ends at 0 points). Each level past the
  // old top: `step` more damage from that skill.
  // (2.5.3) The Auction House (src/net/auction.js): listings stay up 12, 24 or 48 hours; the house keeps `cut` of a sale;
  // `perAccount` listings at once; a page of `page` results.
  // (2.6.0) Burning (MapleStory's Hyper Burning). Ko Ko: "Making new characters for link skills can also be painful,
  // could add burning event right now and more occasionally to level faster". A hero made while a window is open burns:
  // each level gained below `until` brings `extra` more with it (three at a time). Add a window to hold another.
  // Dates are the server's (UTC), from the start of `from` to the end of `to`.
  BURNING: { windows: [{ name: 'Winter Burning', from: '2026-12-16', to: '2027-01-31' }], extra: 2, until: 150, carried: 5 /* (2.38.0) six levels at a time to where the hero whose flame was carried over stood */ },
  // (2.6.2) Where a hero below level 100 wakes up, by class (Ko Ko: new characters woke in the Wishkeep, "which could
  // be an issue if we want to spawn different characters in different towns for different early game story"). Every
  // class in Haven for now; a hero of 100 and up whose account has the Wishkeep open starts there, as before.
  START_TOWN: { warrior: 'town', archer: 'town', rogue: 'town', mage: 'town' },
  BOUNTIES_ON: false, // (2.6.1) the bounty board is gone (Ko Ko: "bounty board is weird, and not a fun gameplay loop"): Expeditions are the loop now
  AUCTION: { hours: [12, 24, 48], cut: 0.05, perAccount: 10, minPrice: 1, maxPrice: 2000000000, page: 60,
    // (2.5.3) Ko Ko: "place some auction items placed by bot accounts just for testing purposes": test sellers keep about
    // this many listings up (gear of every class and level band, and cubes), each marked "(test)". 0: none.
    bots: 16 },
  MASTERY_BOOK: { levels: 10, step: 0.015, price: { j3: 50000, j4: 200000 } }, // (2.5.2) Enlightenment gone: X and C are learnt with points like the rest (sim/enlight.js enlightOf) // (2.5.1: it was NIGHTMARE, which the Nightmare tuning key further down overwrote, so 2.5.0 left it on)
  SYSTEM_TUTORIALS: true, // (16 Dec) guides for cubes, flames, links, sigils and Hyper Stats (by ChatGPT; on: Ko Ko wants every system guided)
  BOSS_14: { hp: 1.6, dmg: 1.12 }, // (1.14.2: 1.3 -> 1.6, with the damage talents)
  // (1.25) The road's bosses on World Tier I (the first time through, Greenwood to the Unmade): this many times the
  // health of the map's ordinary enemies of the same level (by the map's mix of them), instead of BOSS_14's 1.6 (which
  // left them at 6 to 16 times, gone in a few seconds). Gear now shows: see test/boss-ttk.mjs
  ROAD_BOSS: { boss: 100, boss2: 150, boss3: 170 },
  // (1.27) ...on every world tier below the Nightmare (each tier's bosses that many times its own enemies), but never a
  // longer fight than about a minute: no more health than a hero in the gear the stage expects deals in `secs` of
  // standing and hitting (the middle of the four classes, test/boss-cp.mjs's ladder): on World Tier I by level (Rare at
  // 40, Epic at 70 and 100), then about what a hero has arriving on each tier: Epic on II, Legendary to Mythic on III,
  // Mythic on IV, Immortal on V (so Tier V's road bosses stay about the size of the Deep's first Primordial, which comes
  // after). And a bigger pile for it.
  // (1.35.3) Raised by what heroes gained since: three class skills, the book's three and three passives (1.32 to
  // 1.35). An average player who presses the whole bar deals 1.13 times what the same hero did at level 20, 1.27 at 40,
  // 1.29 at 70, 1.44 at 100 in Epic gear, 1.47 in Mythic, 1.37 in Immortals (test/bench-dps.mjs, AVG=1, the middle
  // subclass, against BOOK=0 PASSIVES=0), so the road's bosses had become that much shorter a fight. Each figure below
  // is the old one times its ratio (it was 3000, 8400, 49000, 164000; tiers 164000, 240000, 400000, 640000).
  ROAD_BOSS_CAP: { secs: 45, tier1: [[1, 600], [20, 3400], [40, 10700], [70, 63000], [100, 236000]], tiers: [0, 0, 236000, 350000, 560000, 880000], remnant: 1.5 },
  ROAD_BOSS_LOOT: { items: 1.5, better: 1 }, // (the Unmade: about 200 times the Sanctum's enemies as they come, which run a few levels below it)
  MOB_14: { hp: [[1, 1.5], [6, 1.8], [15, 2.0]] }, // (1.14.2) the road's ordinary enemies: more health by level (see spawnEnemy, test/ttk.mjs)
  // (1.27) ...and from level 20 they grow faster than the levels alone make them, so a hero who keeps the same gear falls
  // behind and better gear is worth chasing: health up to 3 times as much by level 95 (1.5 by 45, 2.4 by 75), damage up
  // to 1.5 times; on every world tier (all level 100 past the first), not the Deep, Caelum or the Lacuna. The road's
  // bosses keep their ROAD_BOSS share of it (test/ttk.mjs, test/boss-ttk.mjs)
  MOB_GROWTH: { from: 20, to: 95, hp: 2, dmg: 0.5, pow: 1.25 },
  // (1.91) the subclass moved from level 20 to 30 (the Second Job), so a hero of 20 to 29 fights without its kit, its
  // passives and its first talents. The road's ordinary enemies of those levels are eased to match, so an average
  // player dies there no more than before (test/contract/journey.mjs, four classes).
  MOB_PRESPEC: { from: 20, to: 29, hp: 0.8, dmg: 0.75 },
  // (14 Dec 2026) Ko Ko: "tutorial mobs feel too weak, should make it harder (3x the hp) at first so players will appreciate
  // the feeling of getting stronger": the first enemies (Bram's Yard, the Greenwood) have `hp` times the health up to
  // level `full`, easing back to their own by level `none`
  // (15 Dec) Ko Ko: "the early game feels too weak to retain players": 1.5 times, no longer 3 (a first kill took about
  // 7 seconds of basic attacks, a mage's about 19); the level-up burst (LEVEL_BURST) is the moment of getting stronger
  MOB_EARLY: { hp: 1.5, full: 5, none: 15 },
  // (15 Dec) Ko Ko: "Maplestory had this level up animation that would explode and kill all nearby enemies, which felt
  // very rewarding and satisfying": a level-up bursts out `r` m from the hero, in the field. Ordinary enemies in it fall
  // (their EXP and drops as any kill); an elite loses `elite` of its health; a boss is not touched. The hero is healed
  // to full. (15 Dec, later) Ko Ko: "the explosion dmg should be screen wide not a small radius (screen wide while zoomed
  // out fully which most players will have)": the ground a 16:9 screen shows at the widest zoom (measured: 20 m north
  // of the hero, 15 m south, 19 m to each side at the bottom edge widening to 32 m at the top), not a 7 m circle.
  LEVEL_BURST: { north: 20, south: 15, sideS: 19, sideN: 32, elite: 0.4 },
  // (15 Dec) Ko Ko: "we can just follow mapelstory's lead": a MapleStory magician is not weak at first (a cheap spell to
  // spam). The mage's basic attack hits for `mult` of her attack up to level `full`, easing to her own 60% by `none`,
  // when her spells carry her (a same-level kill with basic attacks took about 9 s, the others 3-4)
  EARLY_BASIC: { mage: { mult: 1.25, full: 10, none: 30 } },
  // (0.61) Sharing a map: for each hero beyond the first in the same copy, enemies come back this much
  // faster (so each can farm a stretch of it), and a boss has this much more health and poise (still
  // faster to kill together: two heroes deal twice as much against 1.7 times the health)
  PARTY_RESPAWN: 0.9,
  PARTY_BOSS_HP: 0.7,
  PARTY_BOSS_POISE: 0.5,
  // (0.60.2) Crimson Reach (Berserker): by level (0 none, 1 Bloodied, 2 Crimson Oath)
  GALE_FORCE_CAP: 20, // (0.81.4) Gale Force counts attack speed up to this many attacks a second
  CRESCENT: {
    reach: [0, 6, 9.5], // a swing reaches this far as a red crescent
    width: [0, 0.8, 1.3], // how wide the crescent cuts
    behind: [0, 0.6, 0.8], // what it deals to those behind a target struck at arm's length
    speed: 26,
    grow: [1, 1.35, 1.75], // Cleave's reach and Whirlwind's spin grow this much
    wide: [1, 1.2, 1.4], // and Cleave's arc this much
    close: [0, 0.3, 0.5], // (0.60.3) Red Embrace: basic attacks, Cleave and Whirlwind deal this much more...
    closeAt: 3, // ...to enemies within this far (from their edge)
  },
  TICK: 1 / 60, // the simulation always advances in fixed 1/60s steps
  ARENA_RADIUS: 24,
  // Arena enemies are close to the hero's own level, so the arena stays worth
  // fighting in at any level. What makes later waves harder is this extra
  // health and damage per wave. Arena EXP is reduced: it is the place to farm
  // gold, and exploration is the place to level.
  // (0.25: arena runs are shorter and harder: they ramp about twice as fast as before.)
  ARENA_WAVE_HP: 0.22,
  ARENA_WAVE_DMG: 0.14,
  ARENA_EXP: 0.5,
  // Melee enemies that are close but cannot catch you speed up, so ranged
  // classes cannot kite them forever. Delay in seconds, then +RATE per second up to +MAX.
  CHASE_RAMP_DELAY: 3,
  CHASE_RAMP_RATE: 0.25,
  CHASE_RAMP_MAX: 0.9,

  // --- Parry -----------------------------------------------------------
  // window:   seconds after pressing parry during which a hit is deflected
  // perfect:  hits landing this soon after the press count as a PERFECT parry
  // cooldown: seconds before you can parry again after a MISSED parry
  //           (a successful parry refunds the cooldown completely)
  PARRY_PRESETS: {
    relaxed: { label: 'Relaxed', window: 0.42, perfect: 0.16, cooldown: 0.95 },
    standard: { label: 'Standard', window: 0.3, perfect: 0.11, cooldown: 1.25 },
    strict: { label: 'Strict', window: 0.18, perfect: 0.07, cooldown: 1.6 },
  },
  DEFAULT_PARRY_PRESET: 'standard', // (0.61) everyone parries on Standard; the choice is gone
  PARRY_CUE_LEAD: 0.33, // enemies flash this long before their hit lands
  PARRY_BUFFER: 0.2, // pressing parry slightly early (during cooldown) still counts
  PARRY_MOVE_MULT: 0.45, // movement speed while the parry stance is up
  // Mind-Locked (0.64): the Granted's stun. You cannot move, attack or cast; Animus shortens it. A lock
  // "cracks" now and then (first after `first` seconds, then every `every`), for `crack` seconds: press
  // parry inside a crack and you break free. Outside one, it holds `miss` seconds longer. Locks that come
  // close together (within `chain` seconds of the last one ending) are shorter (`dr`), and after one ends
  // you cannot be locked for `immune` seconds, unless you are short of the map's Animus: then nothing
  // stops the next one but your own timing.
  MIND_LOCK: { first: 0.45, every: 0.75, crack: 0.1, miss: 0.3, chain: 3, dr: [1, 0.6, 0.35, 0.2], immune: 2.5 },
  // Dominion (0.64): the Granted's great attacks. With the Animus a map asks, they are parried on the
  // perfect window only, and land for little (plus a short lock). Short of it, only on `frame` seconds
  // after the press (two ticks), and if one lands it takes `short` of your max health, nothing reduces
  // it, rolling through it does not help, and the lock is long.
  DOMINION: { frame: 0.034, short: 0.9, lock: 0.8, lockShort: 4 },
  // The Will (0.68; 0.69): what filters out those short of the Animus. While you are short of it and
  // within `range` of anything that asks for it (Caelum, the Echo Ring from wave 50), an amber ring follows
  // you every `every` seconds (`first` after it notices you) and strikes twice: after `windup`, then `gap`
  // later. Each strike is a Dominion that only a perfect parry turns (the ordinary perfect window); rolling
  // does not help. Fail one and it takes 90% of your health and Mind-Locks you (and the second does not
  // come). While it is on you, until `grace` after it ends, everything else hits you `guard` as hard: the
  // test is the parries, not surviving the crowd meanwhile. Those with the Animus are never asked.
  WILL: { range: 24, first: 3, every: [6, 8], windup: 1.3, gap: 0.8, strikes: 2, radius: 2.2, dmg: 10, guard: 0.01, grace: 0.5 },
  PERFECT_HEAL: 0.04, // fraction of max HP restored by a perfect parry
  // 0.28: warrior and mage
  RECKON_PER: 0.25, // Reckoning (Bulwark): Whirlwind deals this much more per stack
  RECKON_MAX: 5,
  RECKON_HP: 0.1, // a stack for every this much of your max health taken
  WARD_DELAY: 5, // Arcane Ward (Mage): seconds without being hurt before it comes back
  WARD_REFILL: 1, // ...and how long it takes to fill
  // 0.28: rewards for the fight in front of you, not the one you have outgrown
  BOSS_FALLOFF: 0.1, // a boss pays this much less for every level you are above it
  BOSS_FALLOFF_MIN: 0.1, // ...down to this
  STREAK_MAX: 5, // tier bosses in a row without being knocked out
  STREAK_LOOT: 0.1, // more loot per streak, on tier II and up
  IDLE_NO_REWARD: 30, // out in the world, after this many seconds with no input your kills pay nothing
  PERFECT_CD_REFUND: 1.0, // seconds shaved off ability cooldowns by a perfect parry
  STUN_DAMAGE_BONUS: 1.5, // damage multiplier against stunned enemies

  // --- Perfect parry slows time ---------------------------------------
  // Enemies and their projectiles slow down; you keep moving at full speed.
  PERFECT_SLOW: 1.2, // seconds the slow lasts
  SLOW_FACTOR: 0.3, // slowed things move at 30% speed

  // --- Perfect dodge ---------------------------------------------------
  // Dodging an attack with Breakthrough (E) drops its cooldown to this many seconds.
  DODGE_REFUND_CD: 0.5,

  // --- Ability ranks and augments --------------------------------------
  // (1.28) Five ranks a skill, each worth about five of the old twenty (the same power at rank 5 as at 20, and at 10 as
  // at 45): fewer points to spend, each one felt. A point is made of five shards (a level, a Ring boss, a quest's share);
  // see sim/defs.js rankDmg/rankCd/rankBuff
  MAX_RANK: 5,
  SKILL_SHARDS: 5,
  // (1.8) Beyond: levels 101 to 200, earned in Lacuna once Chapter 2's Act I is done. Each is a Beyond point
  // (a skill rank past 20, up to 20 + ranks) and more power: mostly damage, a little health. Lacuna's foes rise
  // with them, a little slower, so you outgrow what you were.
  // (1.8) Dimension Step (V), the limit break: time stops, strings to every foe near you, you step between them,
  // and every blow lands at once when time starts again. Opens when Vesper tears the rift open (l_vesper); the gauge fills by
  // hitting things (share of your power per hit) and by parries.
  // Fills mostly with time spent fighting (perSec while you have hit something in the last `combat` s), the
  // same for every class, plus a little with every hit and more with parries.
  LIMIT: { radius: 14, max: 12, chainMax: 120, minHops: 4, finale: 0.45, dur: 2.4, hop: 0.2, cuts: 7, cut: 3, bossSecs: 30, mobSecs: 8, every: 40, perSec: 2.2, combat: 3, perHit: 0.08, hitCap: 0.5, parry: 6, boss: 1 }, // (1.9.41) bossSecs/mobSecs: Dimension Step deals that many seconds of your measured damage; every: about how often its gauge fills in a boss fight
  // (1.8.6) Lacuna's foes follow your power past the hero it was tuned for (Eternal level 10 in every slot, no
  // talents or Wishborne: about this much damage and health), `follow` of the way (world.js lacunaFoeScale)
  LACUNA_REF: { ad: 67000, hp: 447000, follow: 0.9 },
  // (1.9.11) Breaches rise with the strongest hero there, past what a hero on World Tier II is expected to have
  // (scaled up with each tier's enemies), so a fully geared hero still has to climb; gear still helps (follow < 1).
  // A hero's damage grows faster than its attack (crits, ranks and Eternal effects multiply), so health follows
  // attack more steeply (hpExp) than damage follows health.
  BREACH_REF: { ad: 2500, hp: 18000, follow: 0.85 }, // health: (attack / reference) to the 2.25 (world.js breachMatch)
  // (1.9) Nightmare bosses (the Waygate's switch): health and damage times these, far dirtier fighting (cunning
  // added), and loot times `loot`; the first Nightmare kill of each boss is its sticker
  NIGHTMARE: { hp: 5, dmg: 1.7, cunning: 0.4, loot: 2 }, // (1.9.12 health 2.6 to 5, on top of endgame strength and the power match)
  BEYOND: { max: 100, ranks: 5, ad: 0.02, hp: 0.01, foeHp: 0.012, foeDmg: 0.01 }, // (1.28: 5 Beyond ranks, a Beyond point every 5 Beyond levels)
  RANK_DAMAGE: 0.285, // (1.28) +28.5% ability damage per rank above 1 (rank 5: x2.14, as rank 20 was at 6% a rank)
  RANK_DAMAGE_BEYOND: 0.3, // ...and +30% for each Beyond rank (rank 10: x3.64, as rank 45 was)
  RANK_BUFF: 0.1425, // (1.13.8) a skill that deals no damage itself (Evasive Roll, Nightstep, Ambush...): its effect per rank above 1 (1.28: x5 the old 3%)
  RANK_BUFF_BEYOND: 0.15,
  // Quest EXP (0.57.5): each quest pays its share of a level, measured at your own level (never below the quest's, and
  // no more than QUEST_EXP_LATE above it), so a quest handed in late still moves the bar.
  // (1.92) half, where it was 4 ("its share of a level 4 times over"). At 4 a quest gave two to five levels: the test
  // bot that follows the story reached level 100 in 36 minutes on 452 kills, and thirty quests paid for every level of
  // the road, so nobody stayed on a map long enough to meet anyone on it (what 1.87 and 1.88 were built for; the
  // steadier climb of 1.88 only slowed the kills). At 1 quests were still half the levels and each region went by in a
  // burst (its quests) and then a crawl. At a half, with the climb timed again (defs.js LEVEL_PACE), quests are 28 of
  // the levels and kills 70, and the story bot takes a little over four hours: about six for a player.
  QUEST_EXP: 0.5,
  QUEST_EXP_LATE: 10,
  QUEST_LEAD: 2, // (1.92) how many levels before its own a quest is offered (it was 4; the first ten levels' side quests: 1)
  // Pyromancer burns (0.56.3): ten times the stacks, each a fifth as hot, and gaining heat as they pile up
  // (roar: at a full burn every stack burns this much more, in a straight line from none). Applications add
  // ADD times the stacks they name; caps and haste stacks are CAP times theirs.
  BURN: { cap: 10, add: 2, dmg: 0.2, roar: 1 },
  RANK_COOLDOWN: 0.07125, // -7.1% cooldown per rank above 1 (1.28: rank 5 is the old rank 20's -28.5%); not past rank 5
  AUGMENT_REROLLS: 1, // free rerolls of an augment offer per run
  TOME_BASE_COST: 1500, // gold for the first extra skill point at the trainer (1.28: a point is five of the old)
  TOME_COST_GROWTH: 1000, // each tome costs this much more than the last

  // --- Player ----------------------------------------------------------
  ATTACK_RANGE: 2.1, // measured from the edge of the enemy
  ACQUIRE_RANGE: 6.5, // idle hero auto-targets enemies this close
  CRIT_MULT: 1.35, // (level 200) MapleStory's: a crit adds 20 to 50% (35% on average), and Crit Damage on top (it was 1.75)
  // (1.48) Ko Ko, 9 December 2026: "Excess movement speed makes the game uninteresting. Crit-rate and crit damage should
  // be rarer. Crit rate should not reach 100% so quickly. Overflow crit rate should not become a key source of power
  // (makes it give less crit dmg per 1% of crit rate excess)".
  // Crit chance from gear, talents and class counts in full up to CRIT_SOFT.full; past it each point counts for
  // CRIT_SOFT.rate (so 100% takes 150% on paper, where it took 100). What is still over 100% after that becomes crit
  // damage at CRIT_OVERFLOW a point: a quarter of a percent for each point on paper, where it was a whole one.
  // (1.52) The boss guard of 1.49 (no blow past 12%, no faster than 4% a second) is gone. Ko Ko: "we should not use hard
  // guards. I will trust your calculations that the characters are already balanced."
  // (level 200) every point counts in full now, up to 100%, and nothing past it becomes crit damage: with crit 45% as
  // common on gear, 100% is rare (Ko Ko: crit rate "way more valuable, excess crit rate is not converted to crit dmg")
  CRIT_SOFT: { full: 100, rate: 1 },
  CRIT_OVERFLOW: 0,
  // Move speed from gear and talents counts in full up to +25%; past it each point counts for 0.3; never past +45%.
  MS_SOFT: { full: 0.25, rate: 0.3, cap: 0.45 },
  // (gear rework) ability haste is gone: what gave it gives a chance that a cooldown does not start, a tenth of a percent
  // a point that was haste, to a quarter at most (MapleStory's cooldown-skip chances are a few percent each)
  CD_RESET: { per: 0.1, cap: 25 },
  CD_BASE: 0.5, // (gear rework, round 4) every skill but an ultimate comes back in this share of its kit's cooldown (world.js cdBase)
  CD_BASE_MOVE: 0.3, // ...and the E (the dodge: a dash, a roll, a blink) in this share: a 9 s Breakthrough is back in 2.7 s
  CD_FLOOR: 1, // (0.50) no ability cooldown goes below this; haste past it makes the ability stronger (world.js overflowMult)
  // (1.32) ...and no skill goes below this share of its OWN cooldown (after its ranks and talents, before haste). Late
  // gear brought haste past 1,000, so every skill sat at 1 s: four buttons at the same beat, an ultimate every two
  // seconds. Haste now takes at most 60% off; the rest still becomes damage, so damage per second is unchanged, and a
  // quick skill stays quick (about 1 s) while a 36 s ultimate comes back in about 10, hitting five times as hard.
  CD_SHARE: 0.4,

  // --- Level gap (like MapleStory) ---
  // Enemies above your level hit harder and shrug off more of your damage;
  // enemies below it hit softer and take more. gap = enemy level - hero level.
  ENEMY_DMG: 1.2, // every enemy hits this much harder than before 0.10 (1.3 until 0.17, 1.5 until 1.104: lifesteal is gone, and what it carried with it)
  // Damage taken from an enemy above you: +7% per level, plus a part that grows with the
  // square of the gap, so a few levels is a nudge and twenty levels is deadly:
  // about 1.4x at +5, 2x at +10, 3.8x at +20 (most hits take half your health,
  // a heavy one all of it), and at most 5x from about +25.
  GAP_DMG_TAKEN_UP: 0.07,
  GAP_DMG_TAKEN_UP2: 0.0035,
  GAP_DMG_TAKEN_UP_MAX: 4,
  GAP_DMG_TAKEN_DOWN: 0.04, // -4% per level it is below you...
  GAP_DMG_TAKEN_DOWN_MIN: 0.4, // ...down to 40% of normal
  GAP_DMG_DEALT_UP: 0.05, // you deal -5% per level an enemy is above you...
  GAP_DMG_DEALT_UP_MIN: 0.2, // ...down to 20%: a level 1 hero cannot farm level 30s
  GAP_DMG_DEALT_DOWN: 0.02, // +2% per level it is below you...
  GAP_DMG_DEALT_DOWN_MAX: 1.3, // ...up to +30%
  // (1.104) Lifesteal is gone: a skill's chance to mend (sim/mend.js) and an Oath's drain (sim/borrowed.js) took its place.
  // (0.75) Eternal lines are ten times a made Immortal's, too much for the speeds: with Eternal gear worn, these
  // gear totals stop here (or at what the rest of your gear gives, if that is more). A full set of made
  // Immortals comes to about 300% attack speed, 80% move speed, 590 haste and 190% crit.
  ETERNAL_GEAR_CAP: { as: 400, ms: 100, haste: 250, crit: 60 }, // (level 200) haste 700 and crit 250 before the tone-down
  MAX_LEVEL: 200, // (level 200) the true cap: Wishborne and Beyond levels became real levels 101 to 200
  ENDGAME_LEVEL: 100, // the end of the road to 100: where the places past The Unmade, the gates and the old tier places stand
  SPEC_LEVEL: 30, // level at which you choose a subclass: the Second Job ((1.91) it was 20; 1.31.2: was 15; Elder Wren's A Path of Your Own sends you to choose)
  TALENT_LEVEL: 16, // first talent point; then one more every TALENT_EVERY levels
  TALENT_EVERY: 4,
  RESPEC_GOLD: 40, // gold per hero level to reset talents and choose again
  JOB_TOKEN_GOLD: 2500, // (14 Dec) a Job Change Token: this much gold per hero level (500,000 at 200), as MapleStory's Explorer job change
  BOSS_GOLD: 6, // bosses out in the world pay this many times their normal gold
  BOSS_EXP: 2.5, // ... and this many times their normal EXP
  INTERACT_RANGE: 2.4,
  PARTY_SHARE_RANGE: 30, // party members this close to a kill share its rewards
  PARTY_EXP: 0.75, // ... each getting this much of its EXP (a party of two earns 150% between them)
  PARTY_MAX: 4, // how close you must stand to talk to someone or read a sign
  EXP_PACE: 4, // 2 = levelling takes twice as many kills, 0.5 = half as many (4 since 0.49: kills pay 2x to 10x by level band)
  // (1.32) A first life climbs at half that pace: every level to 100 takes twice the EXP for a hero whose account has
  // never been reborn. A bot following the quest trail reached level 10 in under a minute and level 100 in about
  // twenty: a level meant nothing, and a new skill was old before it had been used. Later lives (after any rebirth on
  // the account) climb as fast as ever; Wishborne and Beyond levels are untouched. 1 = as it was.
  FIRST_LIFE_EXP: 1, // (1.33) what a first character's experience is multiplied by below level 100. 1 = the pace as it was. Measured: bots following the trail reach level 100 in about 20 minutes of play at 1 and about 36 at 0.5; the pace is Ko Ko's to set
  // (1.92) the Waygate and the waystones reach towns only (World.wayReaches). (15 Dec) Ko Ko: "it has also become a major
  // pain to traverse the map to get to where players need to go, could let players teleport to non-towns": off, so they
  // reach every map the hero has walked into (a map not yet walked into is still walked to)
  WAY_TOWNS: false,
  BAG_SIZE: 48, // (1.99) it was 24: the gear tab starts at 48 and grows to 256 with Bag Expansion Tokens (sim/consumables.js BAG)
  MAX_POTIONS: 3,
  POTION_HEAL: 0.35,
  POTION_COOLDOWN: 8,
  POTION_COOLDOWN_BOSS: 15, // (1.100) with a boss awake: potions are drunk from the bag now, with no limit of three, so the wait is what a boss fight is balanced on. (1.104: 30 until lifesteal went; one drink for every Doom now)

  // --- Exploration mode -------------------------------------------------
  TOWN_HEAL: 0.08, // fraction of max health restored per second in town
  AGGRO_RANGE: 11, // enemies notice you this close
  LEASH_RANGE: 30, // ... and give up at once this far from where they live
  PATIENCE_RANGE: 12, // past this far from home, an enemy starts losing patience...
  PATIENCE_TIME: 5, // ...and gives up after this many seconds out there (it heals on the walk home)
  PATIENCE_RANGE_BOSS: 22, // bosses fight over more ground (Doom keeps you moving, 0.28)...
  PATIENCE_TIME_BOSS: 8, // ...and give it longer
  LEASH_RANGE_BOSS: 45, // a boss's hard leash
  RESPAWN_TIME: 25, // seconds before a killed enemy returns
  // (2.14.0) Packs. Ko Ko, 20 December 2026: "there's something wrong with the skills that make them not feel right, like
  // the players will not enjoy grinding the game. Something feels missing". Measured (docs/design/grind-feel.md): a
  // farming hero had no enemy within 10 m for 44 to 91% of the time, and 0.1 to 0.8 near on average: one enemy at a time,
  // then a walk. Every skill that strikes an area struck one. Now each ordinary spawn on a levelling map is a pack of
  // three round its spot (MapleStory's platforms full of mobs, our way), each a little lighter and worth a little less,
  // and a pack comes back sooner. `lead`: the first of a pack, the only one that may be an elite or a Rare.
  // (2.14.5) exp 0.6 -> 0.45 and loot 0.5: a pack paid about twice the EXP a minute of a lone spot (2.4 times in the Far
  // Lands), which ran the climb past the story; now about one and a half times, while the kills a minute stay doubled.
  // maxLevel 100 -> 180: the Far Lands and the Deep come in packs too (no more downs, measured at 110, 130 and 150).
  // (2.14.6) Multi Kill (MapleStory's): felled within `window` seconds of each other, the third on pay `per` more of
  // their EXP for each past the second (third +10%, fourth +20%...), up to `cap`. `on: false` turns it off.
  SPIN_PULL: { reach: 3, step: 0.9 }, // (2.14.21) Whirlwind draws in what stands within 3 m of its edge, 0.9 m a beat
  MULTI_KILL: { on: true, window: 0.35, per: 0.1, cap: 0.5 },
  // (2.15.2) Ko Ko: "make monsters drop exp orbs at every 50x monster kill streak with changing orb as the streak go higher
  // (very very similar to maple exp orbs)". A kill within `window` seconds of the last keeps the streak; every `every`th
  // drops an orb worth `worth` kills' EXP (that kill's), a richer one as the streak climbs; it waits `lasts` seconds.
  COMBO: { on: true, window: 10, every: 50, lasts: 25, reach: 1.6, tiers: [{ at: 0, id: 'blue', worth: 5 }, { at: 300, id: 'violet', worth: 8 }, { at: 800, id: 'red', worth: 12 }, { at: 2000, id: 'gold', worth: 18 }] },
  // (2.14.19) dmg, rest: the lead's two strike for 70% and wait half as long again between blows: a player who never parries was knocked out on the Fen and the Ridge
  // with packs (warrior 1, rogue 3 in three minutes each) and never without; three at once is the point, not a wall
  HEARD: { range: 26, hold: 9, from: 10, idle: 3, hp: 0.4 }, // (2.51.1) the next pack hears a fight end and comes (world.js heardOf)
  PACK: { n: 3, spread: 2.4, hp: 0.75, exp: 0.45, loot: 0.5, dmg: 0.7, rest: 1.5, respawn: 14, maxLevel: 180, same: 0.5, gentle: 20 },
  PORTAL_TIME: 0.9, // seconds you must stand in a portal before it takes you
  WANDER_RANGE: 4, // idle enemies drift this far from their spot
  EXPLORE_RESPAWN_DELAY: 60, // seconds knocked out before you wake up in town (level 200: a minute, as in MapleStory; Return sooner)
  REVIVE: { range: 2.5, time: 3, hp: 0.3 }, // (level 200) a friend standing this close this long raises you, with this much health
  TICKET_CHANCE: 0.06, // chance a kill in the wilds drops an arena ticket (big enemies always do)
  START_TICKETS: 0, // a new account starts with no shards: the road first, the Echo Ring once you have found some

  // --- Waves -----------------------------------------------------------
  FIRST_WAVE_DELAY: 3.5,
  INTERMISSION: 5,
  // Skill bonuses for a cleared floor: Flawless (no damage taken) and Swift (under par time).
  // Par is PAR_BASE seconds plus PAR_PER_ENEMY for each enemy on the floor (bosses: PAR_BOSS).
  PAR_BASE: 10,
  PAR_PER_ENEMY: 1.6,
  PAR_BOSS: 40,
  BOSS_EVERY: 5,
  MAX_ATTACKERS: 2, // how many normal enemies may wind up an attack at once
  ATTACK_STAGGER: 0.4, // minimum gap between two enemies starting an attack
  WAVE_CLEAR_HEAL: 0.2,

  // --- Treasure chests out in the world (0.23) --------------------------
  CHESTS_PER_MAP: 2, // plus one more half the time
  CHEST_GILDED: 0.24, // chance a chest is gilded
  CHEST_RADIANT: 0.015, // chance a chest is radiant (0.49: rarer, and richer: Immortal Fragments, Mythic or Ancient gear, a small chance of an Immortal)
  CHEST_RESPAWN: 150, // seconds before an opened chest comes back somewhere else on the map
};

/** (1.21.1) The level a hero is shown at, from a save or a hero: 100 and their Beyond levels past it (a save stores 100). */
export const shownLevel = (s) => {
  const lv = Math.max(1, Math.floor(Number(s && s.level) || 1));
  // (level 200) a level past 100 is a real level now; only a save from before (at 100, with Beyond levels) adds them
  return lv + (lv === CONFIG.ENDGAME_LEVEL ? Math.max(0, Math.floor(Number(s && s.beyond) || 0)) : 0);
};

/** (1.48) Crit chance as it counts, from crit chance on paper (CONFIG.CRIT_SOFT). */
export function critCurve(raw) {
  const S = CONFIG.CRIT_SOFT;
  return raw <= S.full ? raw : S.full + (raw - S.full) * S.rate;
}
/** (1.48) A move speed bonus as it counts (0.3 is +30%), from the bonus on paper (CONFIG.MS_SOFT). A slow passes as it is. */
export function msCurve(bonus) {
  const S = CONFIG.MS_SOFT;
  return bonus <= S.full ? bonus : Math.min(S.cap, S.full + (bonus - S.full) * S.rate);
}
