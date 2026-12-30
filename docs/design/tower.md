# The floors (a design, not built: 30 December 2026)

Ko Ko: "i wanted to make a dungeon type system where there is a time limit to clear for max stars for many different floors like my heroes sea with a leaderboard." And: "it is fine for players to crush the
early ones, that is their reward for playing the game and getting stronger. However the difficulty should not be too easy to crush easily so that it stays a worthy goal, and top players can distinguish
themselves by clearing higher level stages. i want there to be walls for players to hit and strive to overcome. likely every 10 levels (big wall) or 5 levels (small wall)."

## What is there already

The Sleeping Blade (2.21.0, `src/sim/spirit.js`): five halls in five minutes, a grade by the clock, 20 depths of fixed level, a board by depth and then time, three paid clears a day. It is most of this.
A second one beside it would split the players of both, and every hero would have two clocks, two boards and two lessons for one idea.

**Proposed: the floors are the Sleeping Blade, grown.** One entrance, one board. What anybody has earned is kept: a depth cleared opens the floors up to its level.

## A floor

- One floor is one to three minutes, not five halls: in, done, next. A run can stop after any floor.
- Three stars: cleared; under the time; under the hard time. The two times are written on the door before going in.
- A floor's strength is its own and never moves with the hero (2.56.0's rule). Nobody is scaled down.
- 50 floors at first. The first 10 are for Ko Ko to try before the rest are made.

| Floors | What stands there |
| --- | --- |
| 1 to 4, 6 to 9 | packs, each floor with one twist of its own (an enemy that shields the rest, a floor that shrinks, a pack that must fall together) |
| every 5th | **small wall**: a boss, about a quarter stronger than the slope says |
| every 10th | **big wall**: a boss with a second bar and a rule to learn, about half as strong again as the slope says |

## What makes a wall fair

- It is a wall for strength **or** for skill: somebody who parries well gets through about five levels sooner than somebody who does not. That is measured with two bots, one of each.
- Just after a wall the slope drops back, so that breaking one is followed by a run of floors that fall fast.
- The door of a wall says what it asks for (Power, and which attack to learn), and what would help most (P5: one clear next goal).

## Balance

Every floor is measured with all fifteen paths (`tools/bossttk.mjs`'s player, who plays as an average person does: `tools/spiritfit.mjs`'s simple one shows the Corsair at half her strength). Aim: at a wall's own level the
middle path clears it with two stars; the slowest path takes at most a third longer than the middle one, or the floor is changed, not the class.

## Pay

Stars pay once each, in looks: a mount at a big wall, a title, a frame for the board. Clearing pays Recasting Sand as the depths do now, three times a day, so nobody has to run it all evening. Never power that cannot be got elsewhere.

## The board

Stars first, then total time. For everybody, and one for each class. Each floor also keeps its best time and who holds it.

## Measured (30 December 2026, `tools/floorfit.mjs`, all fifteen paths, one run each, an average player's hands)

- **What the Sleeping Blade is today:** at a depth's own level the middle path is through in about a minute of the five, and nobody falls. It has no walls.
- **A few enemies with a great deal of health break the classes apart** (a floor ended in a fifth of the middle time by the Assassin). Many ordinary ones do not. So ordinary floors are waves (`WAVES`), and only walls are one strong enemy.
- **Floors 1 to 40, at the floor's own level:** nearly every path clears every ordinary floor, most with two stars. Small walls stop about half. Big walls stop twelve to fifteen of fifteen.
- **Six levels on, with the gear that comes with them,** floors 5 and 10 are cleared by all fifteen; twelve levels on, with three stars.
- **Floors 41 to 50** stay at level 200 and only grow harder. Nobody in ordinary gear clears 45 or 50.
- **Good hands are the other way through a wall** (`FLOORS.wall`: a parry fills the Break twice as fast there, and a Broken boss takes 1.9 times the damage). The first reading, that parrying hardly helped, was the test's own fault: its player only answered half of a boss's patterns however good it was told to be (`avgbot.mjs _hands`).
- **At level 200** the Grovekeeper and the Whalesinger are the slowest on many floors, the Assassin, Berserker and Bulwark the fastest: to be looked at before the floors open.
