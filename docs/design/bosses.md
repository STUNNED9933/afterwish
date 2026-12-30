# The Bosses window, and four difficulties (2.107.0, 30 December 2026)

Ko Ko: "we should have a dedicated boss UI to bring players to the boss map, just like in maplestory. Also we don't have an appropriate boss difficutly setting (easy, normal, hard, nightmare). The difficulty structure can follow maple."

K, or More then Bosses, from level 25 (`src/ui/bosses.js`, `src/sim/bossdiff.js`). Shelves of one to six stars; a boss nobody has found is a dark shape and the name of its land. The button takes a hero straight to
its room, where the boss waits until the room can be seen, and four seconds more. The door stone in the room (for whoever walked) asks the same four.

| | Health | Damage | Made for | Opens | Pays |
| --- | --- | --- | --- | --- | --- |
| Easy | x0.3 | x0.5 | 4 levels below | with the boss | the smaller half of the day's reward |
| Normal | x1 | x1 | its own level | with the boss | the day's reward (Easy's half does not use it up) |
| Hard | x3 | x1.6, and its hardest attacks | 12 above (7 before level 95) | after Normal | its own each day, with a Sealed Prism; Starfire the first each week |
| Nightmare | x9 | x2.3 | 25 above (15 before level 95) | after Hard | its own each week: two pieces, three Sealed Prisms, three Starfire, an Anvil Ward |

The Boss Hall's six follow the same four with their own pay (`src/sim/bosshall.js`). Beating any difficulty counts for the story.

Measured with `tools/bossdiff.mjs` (an average player at the level it is made for): Easy half a minute to a minute and a half, Normal about two minutes, Hard about four, Nightmare seven or more with a life or two lost.
The last bosses on Nightmare are past anybody in ordinary gear at 200: they are for the best gear, or for friends together. That is on purpose, so there is always something left to beat.
