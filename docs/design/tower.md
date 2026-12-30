# The Sleeping Blade: a dungeon of floors (built in 2.107.0, 30 December 2026)

Ko Ko, 30 December: "echo rift is completely different from what i wanted, so is sword ... focus on the dungeon aspect, pay attention to the map and how enemies spawn in clumps as the player enter new rooms,
trying to fill the gauge to reach 100% to enter the boss room. Also they were supposed to be the same idea, so you can merge them, while removing the entry requirement ... a solo mode as there will be a leaderboard of
who can reach the highest floor that players will strive for." Before it: "there is a time limit to clear for max stars for many different floors ... walls ... every 10 levels (big wall) or 5 levels (small wall)."

It takes the place of the Sleeping Blade's halls and of the Echo Rift. Nothing earned in either is carried over (Ko Ko: "no need to carry over, no one has played it yet").

## A floor (`src/sim/floors.js`)

- A map of rooms joined by passages (`floorPlan(n)`). It is the same for everybody, every time: a floor can be learnt, and the leaderboard is fair. Walls, looks and edges: `src/render/dungeonfx.js`.
- A room is empty until it is walked into; then its enemies come up in clumps, and another lot when the first is nearly gone. A red skull on the small map is a room with a strong one in it.
- Every enemy that falls fills the gauge, a strong one six times as much. There is a third more than is needed, so a room or two can be left out.
- At 100% the blade carries the hero to the boss. The clock is one, five minutes, from the first room to the boss's fall. Done with 3:45 left is three stars, with 2:30 left two, in time one.
- Always alone. Three lives. From level 10, with nothing to do first.
- 100 floors. Level 10 at floor 1 to 200 at floor 60; past that each is 7% tougher than the last. Every fifth has a tougher boss, every tenth a much tougher one (`WALL`).
- Between walls each floor has one twist (`TWISTS`): they burst, one carries a banner, they are fast, there are more strong ones, they come with shields.

## Pay

The first three clears a day pay in full, by stars; after that a third. The board: highest floor, then the fastest clear of it (Rankings, "Highest floor"). Stars add up to prizes, which are looks and things to spend, never power that cannot be had elsewhere (`PRIZES`).

## Balance (`tools/floorfit.mjs`)

An average player of each of seven paths walks and fights every floor at its own level, in the gear such a player has. Each floor's enemies and boss are fitted so that the middle one fills the gauge in about 130 s and
beats the boss in about 45 (a small wall 75 or so, a big wall 160). The crowd is always a share of the same boss's health, so a floor is not harder on the way for who waits at its end. If one path is slow on a floor,
the floor is changed, not the path.

`test/floors.test.mjs`: every floor can be walked end to end, no room is met before it is entered, the gauge can always be filled, the clock loses it, and what is cleared is kept.
