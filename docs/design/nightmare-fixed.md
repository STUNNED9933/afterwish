# Nightmare at fixed difficulty: the plan and the numbers (9 December 2026)

Ko Ko: "i want to remove the nightmare bosses scaling with players, instead we should have a good idea of how much
damage players can do on every subclass and determine the right difficulty."

**Nothing in this document is built.** Nightmare's bosses, its Board and everyone's records are as they were. This
is what would change, with the numbers, and the two things only Ko Ko can decide.

## How it works today

- A Nightmare boss has no health of its own. It is sized from the hero: `health = the hero's measured damage a
  second on bosses x the fight's length` (180 seconds; 210 for a Granted), in a hundred bars. A hero it has never
  seen is watched for 30 seconds first (`nmCalibrate`, `src/sim/world.js`).
- Its blows follow the hero's health: 12% to 45% of it by how long the wind-up is (`NIGHTMARE_BLOW`).
- A hero may wager 0 to 30 ranks above their own measure: each rank is 26% more health (ten ranks: ten times) and 3%
  harder blows. Wishglass and the Job Advancement trial (3 ranks) hang on the wager.
- The Board ranks heroes by the health they brought down, counted in multiples of the boss's tier V health.

So today every class and every strength of hero has the same three-minute fight. That is exactly the scaling Ko Ko
wants gone.

## What every subclass does (measured)

`AVG=1 node test/bench-burst.mjs`: an average player (not a perfect one), level 100, Immortal gear +10 with 5 stars,
120 Wish, on a boss that stands still, damage a second over one minute. Version 1.51.

| Subclass | Damage a second | Against the middle |
|---|---|---|
| Sharpshooter | 2.46M | 0.55x |
| Grovekeeper | 3.67M | 0.82x |
| Assassin | 3.74M | 0.84x |
| Ley Mage | 4.14M | 0.93x |
| Corsair | 4.16M | 0.93x |
| Frostbinder | 4.43M | 0.99x |
| Samurai | 4.49M | 1.01x |
| Pyromancer | 5.21M | 1.17x |
| Bulwark | 5.49M | 1.23x |
| Windrunner | 5.63M | 1.26x |
| Berserker | 15.05M | 3.4x |
| Shadowdancer | 59.62M | 13.4x |

The middle of the twelve is **4.46M a second**. Ten subclasses sit within about half and a quarter of it either way.
Two do not: the Berserker (3.4 times) and the Shadowdancer (13.4 times), both from their own base kits at this gear
(Whirlwind and Bloodletter; the Death Mark and the kunai), not from the new skills. Every hero here has about
15,300 health.

**This is the catch.** Today's scaling hides those two gaps: every class gets its three minutes. With one fixed
health for all, a Shadowdancer would finish in 13 seconds what takes a Sharpshooter five and a half minutes. So fixed
difficulty and the balance of those two subclasses are one job, not two.

## The proposal

1. **A boss's health is a table, not a measure.** Rank 0 is three minutes for the middle hero above:
   `4.46M x 180 s = 803M` (a Granted: 937M). Each rank up is 26% more, as a wagered rank is today:

   | Rank | Health | The damage a second that makes it three minutes |
   |---|---|---|
   | 0 | 803M | 4.5M |
   | 5 | 2.5B | 14M |
   | 10 | 8.0B | 45M |
   | 20 | 80B | 446M |
   | 30 | 803B | 4.5B |
   | 40 | 8.0T | 45B |

   The hero chooses the rank on the Nightmare board (the wager's slider, now counted from zero instead of from their
   own measure). Stronger gear means a higher rank, not the same fight again. The top would rise from 30 to 40 or
   more so the strongest heroes still have somewhere to go (Eternal gear does about 120 billion a second for an
   average player: rank 44).
2. **Its blows are a table too.** Today 12% to 45% of the hero's own health. Fixed: the same shares of 15,300 (the
   health of the hero the table is built on) at rank 0, so 1,800 to 6,900 a blow, and 3% more a rank as now. A hero
   with more health and armour then really is safer, which today they are not.
3. **No watching.** The 30 seconds of being measured, and the boss that cannot fall meanwhile, go away.
4. **The two outliers are brought to the others first** (or the table is meaningless for them): the Shadowdancer's
   Death Mark and the Berserker's Whirlwind and Bloodletter at this gear. How far is Ko Ko's call; to the top of the
   pack (about 5.6M) would be cutting them to a tenth and to a third.
5. **The Job Advancement trial** becomes "beat a Nightmare boss at rank 3 or higher": the same number, now the same
   for everyone.

## What only Ko Ko can decide

1. **The Board's records.** They are in multiples of a boss's tier V health, so they stay true as numbers. But they
   were earned under the old rule, where a wager of 30 over a huge measure is a height the new table may put out of
   reach or make trivial. Keep them as they stand (marked "before fixed ranks"), or start the Board fresh for
   everyone? Nothing is touched until he says.
2. **The two outliers:** cut them (how far), or leave them and accept that one table cannot fit all twelve.

## What it would touch

`src/sim/world.js` (where a Nightmare boss is made, `nmCalibrate`, the wager), `src/sim/endgame.js`
(`NIGHTMARE_FIGHT`, `NIGHTMARE_BLOW`, a new table), the Nightmare board's page in `src/main.js`, the Job Advancement
trial's text, and the tests that fight Nightmare bosses. About a day, after the two answers.
