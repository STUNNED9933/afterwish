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

## (1.69) After Ko Ko's first try

"need better controls, UI for fishing and fishing journal. Would like images of fishes to make it more immersive.
Better fishing locations. Custom cursor for fishing hover." What changed: pools are the land's own water, the first
by the way in; Space or any click hooks, and Space casts again after a catch; a bite bar with the perfect hook marked;
a catch card; a picture of every fish (drawn by the game for now: `src/ui/fishart.js`); a hook cursor; a jetty.
Still wanted: painted fish (Tripo's image model, about 5 credits each), a casting pose for the hero.

## (1.70) The catch has pulls

Ko Ko: "there needs to be variety when it is time to catch the fish, instead of always having a sweet spot at the end,
or only level (could have multiple quick time events)". One to three pulls a catch (`FISH.pulls` by rarity); each
pull's sweet spot is somewhere new and its marker moves one of three ways (`pullPos`). The bite hooks anywhere; a
fighting fish must be pulled in the gold. Also: lakes (radius 4), one fish that lives on a single map for each of the
twelve road maps, a pier instead of the jetty, and paintings of the fish.
