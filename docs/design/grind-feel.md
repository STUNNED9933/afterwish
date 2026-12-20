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

## After (2.14.0, same bot, same seeds)

| | Kills a minute at 15 | at 40 | Levels in 3 min at 40 |
|---|---|---|---|
| Warrior | 61 | 33 | 0.67 (was 0.32) |
| Archer | 54 | 44 | 0.71 |
| Rogue | 71 | 88 | 1.39 |
| Mage | 60 | 45 | 0.67 |

Enemies within 10 m went from 0.1 to 0.8 to 1.2 to 2.1; time with no enemy near from 44 to 91% to 19 to 57%.

## Still open
- The Rogue at 40 clears fastest by far (88 a minute; its W kills in one hit). The Warrior is slowest. Raise the
  Warrior (a pack tool), do not cut the Rogue.
- Co-op updates are about 2.1 KB each at world tier III with packs (was 1.5). Fine for now; trimming far enemies
  from a friend's updates would bring it back down.
