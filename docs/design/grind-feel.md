# The grind's feel (2.14, 20 December 2026)

Ko Ko, 06:55: "there's something wrong with the skills that make then not feel right, like the players will not enjoy
grinding the game. Something feels missing but i don't know exactly ... keep improving the game recursively and test
the game for the next 10+ hours until the game is 10x better." Then: monsters "lack a death sound for immersion
(... think maplestory mob death sounds)", "more places for immersion", and "pre boss fights also have no built up
quests for players to care about [think zakum pre quest]"; "guides/ tutorials that auto move players should not allow
movement inputs temp and do almost everything for the player to avoid bugs".

## What was measured (before)

`/tmp/work/grind.mjs`: the farm bot (test/balance.mjs) on each class's levelling map, three minutes, with the world
watched each step.

| | Level 15 | Level 40 |
|---|---|---|
| Kills a minute | 26 to 32 | 12 to 32 |
| No enemy within 10 m | 44% to 91% of the time | |
| Enemies within 10 m, on average | 0.1 to 0.8 | |
| Time to kill (median) | 0.2 to 0.5 s | 1.5 to 1.9 s (5 to 10 hits) |
| Basic attacks' share of damage | 1% to 17% | |
| Levels in 3 minutes at 40 | | 0.32 (Warrior) to 0.92 |

What that says: most of a grind was walking between single enemies. The skills that hit crowds (and most of the kits
are built to hit crowds) had one enemy to hit. That is the "something missing": MapleStory's maps are full, and a
skill that sweeps a platform clears five at once.

The rest of the gap was presentation: a death was a small burst and a shrink with no sound of its own; a blow that
did not kill showed nothing but a number; the maps had music and nothing else; EXP went into the bar unseen.

## What changed

### 2.14.0
- **Packs** (config.js `PACK`): every ordinary spot on a levelling map (up to level 100) holds three, a lead and two
  2.4 m out, each 75% health and 60% EXP. Only the lead may be an elite or a Rare, so a map has as many of those as
  before. Respawn 14 s.
- **Last Rites** (Rogue): its full refund on a kill chains three times, then gives back 60%. With packs it was being
  cast 300 times in three minutes (an ultimate on a loop).
- **Death cries** (src/deathvoice.js): every enemy kind has a voice set (beast, shade, slime, big, bug, stone, glass,
  pop) and a pitch for its size; quieter further off; never the same take twice running; at most one every 80 ms.
- **Crit thumps**: a recorded thud under the synth's snap.
- **Ambience**: a forest bed or a cave bed under the music, by the map's theme; none in towns or boss fights.
- **Flinch and throw**: each fresh blow knocks the enemy back a hand's width (drawn only); the killing blow throws it
  3.5 m a second back from the hero in a white flash before it falls.
- **Boss Hall roads** (sim/hallquests.js): three quests before each Boss Hall boss's first fight, from someone in a
  town who knows it: a sign to read, a hunt with a twist, then its herald (a leader). The window shows who to see.
  Heroes who have beaten the boss already keep it open.
- **Guided walks**: a tutorial's walk holds movement and skill keys until it arrives (a banner says where; Esc takes
  over), and a walk that stands still a second and a half is sent on again.

### 2.14.1
- **Footsteps** for the hero.
- **EXP as you earn it**: a short line at the lower left for each kill's worth, as MapleStory's corner log.

### 2.14.2
- **Twelve side quests in the Deep and on the Sky Road** (sim/deepside.js), levels 158 to 185, where there was one
  quest a Depth (14 quests across levels 160 to 189, where every other band has 11 to 15 a ten).
- **Drops pop** out of the fallen and bounce.

### 2.14.3
- **Recorded swooshes and slams** under the synth's.
- **The fishing tutorial's walk** holds the keys too.
- **Test Realm entries** for the night's additions.

### 2.14.4
- **Mixed packs**: each of a lead's two is its own kind half the time, else one of the map's kinds by its share.
- **The Test Realm's "Q free"**: Q never waits (mana still paid), to feel a MapleStory mobbing attack.

### 2.14.5
- **Walk there**: the guide's line walked for you, map to map (portals, the Waygate, waystones), ending in the
  conversation or where the quest's work is. Measured in the browser: Haven to the Spitter Fen's glimmers in 54 s, the
  Fen to Pip in Haven in 8 s, each leg holding the keys.
- **Packs to level 180** (the Far Lands and the Deep). Farm runs at 110, 130 and 150: kills 2 to 3 times, no downs.
- **A pack's pay**: 45% EXP and gold and half the drops for each of three (was 60% and full drops), so a pack's minute
  pays about 1.5 times a lone spot's, not 2 to 2.4.

### 2.14.6
- **Multi Kill**, as MapleStory's: three or more felled within 0.35 s pay +10% for the third, +20% the fourth and so on
  (up to +50%), with a count over the fight and a chime that climbs. `CONFIG.MULTI_KILL.on` turns it off.

### 2.14.7 to 2.14.13
- **Struck monsters cry out** (the first moment of their kind's voice, higher and quieter, throttled).
- **A kill's gold flies to the hero** as coins, with a clink (own kills only, online).
- **Birdsong in towns**, **butterflies** over the day's maps.
- **Walk there** pointed out once; it stops if the way goes round in a circle; in a town with nothing to follow,
  the line leads to the training map for the hero's level (it sent a level 170 hero to the level 1 Greenwood).
- **The end of a Boss Hall road** is announced, and the giver has a last word at the boss's door.
- Fixed: Wren's first scene timed its walk by the clock (on a slow machine her lines began five metres off);
  four browser checks brought back up to date.

### 2.14.19
- **A pack's two strike for 70% and rest half as long again between blows** (the lead in full). A player who never
  parries or dodges (the farm bot with parry and dodge at 0) was knocked out at the Fen and the Ridge with packs and
  never without (Rogue at 10: one or two downs in every three minutes, all five seeds; most of it from Stalkers'
  pounces and charges, which cannot be parried). With a quarter of the skill (0.25) there are no downs, packs or not,
  and kills a minute are 2.4 times. At zero skill it still happens; that is a player who stands in every red circle.

### 2.14.20
- **Portals and the Waygate have a sound** (a slow rush and a chime).
- Bodies far off the screen pose every third frame (the time saved up). Frame on the software renderer with packs:
  275 ms against 243 without (it was 15% over; now 13%).
- Checked online (a local server, test door code): Walk there opens the giver's talk, and after the quest is
  taken it is "You are there" in Haven (The Road Out's goal is the Greenwood's first monsters; its portal is the line).

### 2.14.21
- **Whirlwind draws enemies in** (3 m past its edge, 0.9 m a beat; never a boss). Farming at 40 (the Frostpass, Rare
  gear, three seeds, three minutes), kills a minute by subclass before it:

  | Berserker | Sharpshooter | Bulwark | Corsair | Shadowdancer | Samurai | Pyromancer | Windrunner | Grovekeeper | Frostbinder | Leymage | Assassin |
  |---|---|---|---|---|---|---|---|---|---|---|---|
  | 24 | 37 | 39 | 39 | 39 | 41 | 42 | 42 | 52 | 60 | 61 | 87 |

  The Berserker's spin caught 1.4 enemies a beat. With the pull: 34 (17/26/30 became 34/29/40). At 62 (the Hollow):
  40, with the Samurai and Bulwark at 44.

### 2.14.22
- **Rain on the storm maps** (eight of them had rain falling and no sound of it): a CC0 loop by Ylmir.

### 2.14.23
- **Below level 20 a pack's two are never all-unparryable kinds** (the Fen's Stalkers). A Rogue in common gear who
  never parries or dodges, three seeds of three minutes at the Fen (10): downs 4 to 3, kills 28 to 38 a minute. What
  still hurts him there, in health bars over nine minutes: a Stalker leader's charge 2.8, Spitters' bolts 3.8, Grunts'
  swipes 1.8, a Stalker leader's pounce 1.1. A Warrior the same way: no downs at the Fen or the Ridge.

### 2.14.24
- **A recorded knock under every non-crit hit** (three CC0 takes from rubberduck's set, 0.2 s, pitched 0.78 to 1.08,
  one per 50 ms). The hit sound was a 90 ms burst of noise and a 140 Hz blip, the same for every blow: in a grind it
  is the sound heard most, hundreds of times a minute. Magic hits keep the synth alone.
- **Fixed: clips cut short never played.** `clip(..., { dur })` called `stop()` before `start()`, which Web Audio
  refuses; the coins (2.14.9) and hurt cries (2.14.7) were silent. Found by logging every clip in a browser fight.
  test/sfxclip.test.mjs now plays one on a stand-in context that throws as a browser does.

### 2.14.25
- **Recorded swooshes under sweeping, spinning and dashing skills** (the three CC0 takes the basic swing uses,
  pitched per kind). A Warrior's half-minute in the Greenwood went from 14 recorded swooshes to 34.

### 2.14.26 and 2.14.27
- A Test Realm entry for the Whirlwind, the knocks and the swooshes.
- **A Storied enemy's arrival is an event**: a horn and the gold banner (it was a click and a feed line). A Rare is
  worth about seventy kills' EXP and good gear; a grinder should hear it come.

### 2.14.28
- Recorded layers under thrown blades (Kenney's knife slices, CC0) and shots (a quick high swoosh).

### 2.14.29
- **The parry clangs** (two CC0 metal hits from rubberduck's set under the synth's ring) and **a blow taken thumps**
  (the crit thumps, pitched down). The parry is the game's own move; it rang like a bell with nothing struck.

## Measured, not changed
- **Responsiveness**: every class's skills land 17 to 83 ms after the press (one or two steps) and free the hero in
  133 to 167 ms. Not where the "something missing" was.
- **Waiting on cooldowns**: the share of time with an enemy within 10 m and Q, W, R, Z, X and C all cooling down
  (three minutes' farming, 2.14.24):

  | | 15 | 40 | 75 |
  |---|---|---|---|
  | Warrior | 31% | 1% | 0% |
  | Archer | 21% | 52% | 29% |
  | Rogue | 28% | 0% | 0% |
  | Mage | 28% | 51% | 38% |

  At 40 an Archer or a Mage spends half the fight with nothing to press but the basic attack. This is the strongest
  number behind a spammable main attack (Still open).
- **Multi Kill, how often** (2.14.30, three minutes): Warrior 5.7 / 2.7 a minute at 15 / 40, Archer 1.3 / 11.3,
  Rogue 10 / 14 (six or seven at a time), Mage 4 / 1.7. Often enough to be part of the rhythm, rare enough to notice.
- **Mana**: no class ran short farming at 40 (92 to 100% on average).
- **Server cost**: a map's step went from 0.15 to 0.35 ms with packs (54 to 66 enemies). Copies only run with a
  player in them.
- **Single-target damage at 40**: my quick dummy script (the numbers under Still open first had the Sharpshooter at 2.8k) never pressed E or
  R, and on a dummy of a billion health the Assassin's Culling Edge (a share of the foe's health) read as 34 million
  a second. Both were the script's. The game's own boss bench (`AVG=1 MID=1 LEVEL=40 RARITY=2 node test/bench-dps.mjs`)
  gives 7.1k (Windrunner) to 13.1k (Assassin); the middle is about 8.7k. At 60: 17k (Grovekeeper) to 29k (Assassin,
  Frostbinder 28k). At 20 (no subclass yet) the Mage deals 1.75k and the other three 1.2 to 1.35k. The fitted
  levels are 75 and up (test/power-fit.mjs); below 75 EARLY_POWER lifts the weakest. Left for Ko Ko: the Assassin at
  40 to 60 is the outlier on single targets as well as on packs.
- **Drawing**: on the test machine's software renderer a frame took 15% longer with packs (triangles 230k to 371k,
  draw calls 62 to 75). Worth a look on a slow laptop.

## After (2.14.0, same bot, same seeds)

| | Kills a minute at 15 | at 40 | Levels in 3 min at 40 |
|---|---|---|---|
| Warrior | 61 | 33 | 0.67 (was 0.32) |
| Archer | 54 | 44 | 0.71 |
| Rogue | 71 | 88 | 1.39 |
| Mage | 60 | 45 | 0.67 |

Enemies within 10 m went from 0.1 to 0.8 to 1.2 to 2.1; time with no enemy near from 44 to 91% to 19 to 57%.

## Still open
- The Rogue at 40 clears fastest by far (88 a minute; its blows kill in one). The Warrior is slowest (33 to the others'
  44). Tried: Cleave giving back 1.5 s when it catches three (more Q casts, 17 to 43 in two minutes, but fewer kills:
  29.9 to 33.3 a minute over four seeds), so taken out. On one target (the game's boss bench, an average player, level 40 in Rares) the Warrior's three are 7.9k to 9.4k,
  the middle of the twelve about 8.7k, the Assassin 13.1k (see Measured, not changed). The farm bot walks a melee hero
  into range late; part of the Warrior's farming gap is the bot's.
- A spammable main attack (MapleStory's way) is the biggest open question about the skills' feel. Try it in the Test
  Realm ("Q free") and decide. Measured (the farm bot pressing every other skill first and Q last, three minutes):

  | | Q as now | Q never waits |
  |---|---|---|
  | Warrior 15 / 40 | 62 / 25 kills a minute | 69 / 30 |
  | Archer 15 / 40 | 62 / 49 | 70 / 99 |
  | Rogue 15 / 40 | 67 / 95 | 75 / 95 |
  | Mage 15 / 40 | 63 / 43 | 90 / 50 |

  About a tenth to a third faster, and the Archer at 40 twice (its Q there is Ricochet). If it goes in for real, Q's
  mana and damage would want looking at with it.

  With Q at 60% of its damage as well (so that pressing it more is not simply more damage), same bot and seeds,
  2.14.28, kills a minute at 15 / 40:

  | | Q as now | Q never waits | Q never waits, 60% damage |
  |---|---|---|---|
  | Warrior | 62 / 34 | 71 / 39 | 66 / 39 |
  | Archer | 58 / 73 | 79 / 96 | 65 / 83 |
  | Rogue | 74 / 95 | 78 / 95 | 76 / 95 |
  | Mage | 64 / 44 | 84 / 50 | 78 / 48 |

  So a spammable Q at 60% still farms up to a fifth faster and leaves nothing to wait on; a boss fight would want
  its own measure. On the boss bench (an average player, level 40, Rare gear; `/tmp/work/benchq.mjs` caps Q's wait
  around test/bench-dps.mjs), one target, damage a second:

  | | Q as now | Q never waits | ... at 60% damage |
  |---|---|---|---|
  | Warrior / Archer / Rogue / Mage (no subclass) | 2855 / 3047 / 3109 / 4286 | 3173 / 3561 / 3981 / 4706 | 2807 / 3048 / 3009 / 4087 |
  | Berserker / Bulwark / Samurai | 7930 / 8876 / 9438 | 9335 / 10045 / 9634 | 7998 / 8917 / 8311 |
  | Sharpshooter / Windrunner / Grovekeeper | 8419 / 7055 / 7272 | 9078 / 7573 / 7072 | 8697 / 7140 / 5509 |
  | Assassin / Shadowdancer / Corsair | 13128 / 11253 / 8676 | 26685 / 11445 / 9385 | 18837 / 9274 / 7345 |
  | Pyromancer / Frostbinder / Leymage | 7516 / 10148 / 8995 | 8047 / 11022 / 9613 | 7781 / 10583 / 9125 |

  At 60% most land where they were. Three would need their own number: the Assassin (her Q is Shadowstrike on a
  5.4 s wait, never meant to be pressed freely: it doubles her), and the Grovekeeper and Corsair, whose Q is already
  quick and would lose a fifth.
- Co-op updates are about 2.1 KB each at world tier III with packs (was 1.5). Fine for now; trimming far enemies
  from a friend's updates would bring it back down.
