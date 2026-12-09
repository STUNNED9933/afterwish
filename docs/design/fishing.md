# Fishing

Ko Ko (9 December 2026, 23:29): "I also want to add fishing in the game with worth while rewards."

## What it is for

A quiet thing to do between fights that still moves the hero forward: a few minutes by a pool is a complete session
(P9), it has one clear goal at a time (the next kind in the journal, P5), and it pays in things the rest of the game
already wants (gold, Ember Plums for the wyrms, chests, Wish Tokens, a sliver of stats) without ever being a better
way to gear than fighting.

## Rules (the numbers are `FISH` in `src/sim/fishing.js`)

- Pools: two on each road map, one in Haven and one in the Wishkeep, placed by the map's own name (the same on
  every machine), clear of everything solid and of the ways out. Walkable: a pool is shallow.
- Cast: right-click a pool from its bank. The bite comes after 2.4 to 5.6 seconds. Walking more than half a metre or
  losing health ends it; a second right-click before the bite reels in.
- Hook: the bite lasts 1.3 seconds and a ring closes on the float. Any hook in that time is a catch; one in the last
  0.36 seconds is perfect (rarer outcomes 1.6 times as likely, the fish longer). After it, the fish is gone.
- What comes up, in 100 casts: 60 Common, 25 Rare, 9.6 Epic, 4 a chest, 1.2 Mythic, 0.2 Immortal.
- Pay: gold (12 + 3 a level, times 0.5 / 1.5 / 4 / 12 / 40); Ember Plums 0 / 1 / 2 / 5 / 12; a first catch gives
  Wish Tokens 1 / 2 / 4 / 10 / 25 and its stat for good (the table an owned cosmetic uses).
- The journal is the hero's (saved with it); Ember Plums and Wish Tokens are the account's.

## Not built yet

- A casting pose for the hero, and stones and reeds round the pools as models (with the rest of the terrain).
- A second use for fish beyond the catch itself (cooking was considered and left out: one more thing to keep up).
