# The climb's order: Lacuna before Caelum (2.17.0, 22 December 2026)

Ko Ko: "can you fix the progression? I think having more content before caelum would be good, pushing back the unlock
conditions. perhaps lacuna can come before caelum and the story can work around it."

## What it was, and what was wrong with it

| Levels | Before |
| --- | --- |
| 100 to 160 | the Far Lands: eight regions, forty hunting maps |
| 160 to 180 | the Deep: five Depths |
| 180 to 200 | Caelum: four maps (the slowest twenty levels of the climb) |
| 200 | Lacuna: eight hunting maps and twelve bosses, every one at level 200, its four acts asking 1, 1.8, 3.2 and 5.5 times the strength of the hero expected at 200 (Eternal gear by Act IV, which comes from Caelum's Granted) |

So the last twenty levels had four maps, the biggest piece of story sat behind a gear grind, and its quests paid no EXP
(there was no level left to earn). Measured on 21 December with a level-200 hero in Immortal +10: Act I beatable, Act II
mostly not, Acts III and IV not at all.

## What it is now

| Levels | Now |
| --- | --- |
| 100 to 160 | the Far Lands (unchanged) |
| 160 to 176 | the Deep (unchanged) |
| 176 to 183 | Lacuna, Act I: the Tear Glade 176, the Brightwater Road 177, Cairnfold Hills 179, the Tear (Vesper) 180, the North Watchtower 181 |
| 183 to 189 | Act II: the Pale Keep 183, the Drowned Archive 186, the Unspun Throne (the Regent) 188; the Ash Den 184 |
| 189 to 194 | Act III: the Seam 189, the Last Moment 193; the Ash Court 190 |
| 195 to 200 | Act IV: the Loosening 195, Where She Holds (the Weight) 199; the Broken Circle 199 |
| 200 | Caelum, the endgame: all four maps at 200, each a little stronger (`CAELUM_STEP`); the Granted drop Eternal Fragments |

- An act asks nothing on top of its level (`ACT_POWER` is all ones). Lacuna's people hit a fifth softer than they did
  at 200 (`AREA_TUNE.lacuna.dmg` 12, was 15) and the Unwoven's burst is 1.0 of its blow (was 1.6).
- Gates: the crack asks level 176 (was 200); the Sky Road 198 (was 180). A hero who already had The Sky Road keeps the
  old gate (`CAELUM_GATE_WAS`).
- The crack on the Verge opens once any class of the account has beaten the Stillness (`World.lacunaOpen`; it was all
  four Granted). An account whose Granted have all fallen, and any hero already in Lacuna, keeps it.
- Quests: every Lacuna quest sits at its place's level (174 to 198, never below the one before it) and pays EXP (0.4 of
  a level's share for a boss, 0.2 otherwise: about five and a half of the twenty-four levels). The Deep's story quests
  pay too. Quest EXP is measured at the level it is done at all the way to 199 (it stopped at level 99's bar, so a quest
  at 150 paid a sixth of its share).
- Thessaly's unwritten contracts open by their room's level (184, 190, 199) where they asked for Beyond 50, 75 and 100.

## The story

Nothing in Lacuna's own telling leaned on the Granted, so the words changed are Wren's:

1. *The Other Lives* (after the Stillness) ends by naming the Granted and putting them off: "Not today, love. There's a
   nearer thing wants looking at first."
2. *The Crack in the Air* follows it: "Not the sky. You'd go up there today if nobody stopped you, and they'd hold you
   still on the first step." The crack has been humming since the night the Deep went quiet.
3. Lacuna, all four acts, as written. It ends with Maelis's unfinished warning (behind the wall is "not a god but a
   question") and Sorrel's page ("who answers it first?").
4. *The Sky Road* follows *Letting Go*, and answers that: the one at the top of the sky has answered everything that
   ever reached it and never once said no. "If that question of yours gets up there before you do, it'll have its yes."
5. *Let It Be Done*: you told it no, so there is nobody left above to say yes. That is where the story stands.

The journal's Story so far follows the same order.

## Measured (22 December)

Hunting, the farming bot, four subclasses, six minutes each, in the gear of the level (Ancient +7 to 179, Immortal +7
to 189, Immortal +10 from 190). Before: the Deep X 110 kills a minute and 8 minutes a level; the Sky Road to the Zenith
51 to 55 kills and 9 to 17 minutes a level, 2 to 4 runs in 8 with a knock-out.

| Map | Level | Kills a minute | Minutes a level | Runs with a knock-out (of 8) |
| --- | --- | --- | --- | --- |
| The Tear Glade | 177 | 103 | 8 | 4 |
| Cairnfold Hills | 180 | 90 | 7 | 3 |
| The North Watchtower | 182 | 38 | 15 | 1 |
| The Pale Keep | 184 | 33 | 21 | (the Unwoven's bursts: a bot never steps out of them) |
| The Drowned Archive | 187 | 41 | 15 | 1 |
| The Seam | 191 | 40 | 15 | 1 |
| The Loosening | 197 | 39 | 15 | 2 |

Bosses, an average hero three levels under each, six subclasses (tools: `/tmp/work/reorder/lfit.mjs`, health in
`BOSS_FIT`, blows in `BOSS_TUNE`): Vesper 128 s, the Walking Cairn 109, the circle's keeper 140, the Ash-Mother 151, the
Seneschal 117, the Regent 163, Ondra 216, the Clockless 139, the Threadbearer 162, Orison 130, the Weight 199, the one
that looks back 154; about one life in five spent on each. The four Granted at 200 in Immortal +10 with no Eternal
piece: 56 fights won of 64 (eight subclasses, two seeds), 76 to 132 seconds in the middle.

Two things the measuring found that are not fixed here: the Sharpshooter's second Enlightenment skill takes 70 to 80%
of a two-minute boss's health in one blow (she ends most of these fights in two seconds), and the Samurai takes two to
three times as long as the middle.
