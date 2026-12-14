# The Far Lands (levels 100 to 160)

Built 14 December 2026 on the `level200` branch, from Ko Ko's message that morning:

> I want lacuna to be level 200+ content (not the focus now, need to expand voltum first). I don't want players to be
> stuck in 1 region for too long with the same scenery so could you add more maps and ensure that are multiple options
> for players of certain level range to level and quests to do? Think maple story where there is no fixed 1 route to
> reach level 200, but one they hit the arcane river the main stories start to become almost the same.

He chose all eight of the regions offered. He also asked for more mystic maps, for each region to have its own lore,
and for free assets ahead of Tripo credits.

## The climb now

| Levels | Where | How many routes |
| --- | --- | --- |
| 1 to 99 | The mountain road: Greenwood to the Starfall | one road |
| 100 to 120 | Saltmere Coast, The Amberwood, Veilmoor | any of three |
| 120 to 140 | Ironroot Mines, Mirrorlake, The Gilded Ruin | any of three |
| 140 to 160 | Highcloud Terraces, The Bonefields | either of two |
| 160 to 180 | The Deep (Depths VI to X) | everyone's story meets here |
| 180 to 200 | Caelum | and goes on here |
| 200 and up | Lacuna (Chapter 2), its four acts asking more strength, not more level | |

The Boss Hall's dailies (100, 125, 150, 175) and weeklies (160, 190) run alongside all of it.

## How a hero finds them

- **Wren's letters.** At the start of each band, Wren in Haven has a letter from each of its regions, and each letter
  is a quest to reach that region's town.
- **The Waygate.** It opens every Far Lands town to a hero of its region's level, even one who has never walked there.
  The Votum map has a second page, The Far Lands, laid out in its three bands.
- **The guide.** It trains heroes on the Far Lands' maps from 100 on.
- **The way on.** Each region's last quest names the next band's regions.

## Each region

Each region has:
- a town (safe, with a Waygate and four people, one of whom sells supplies)
- four lands, five levels apart, each spanning four levels
- a boss in a room of its own, through a door on the last land
- eight quests: Wren's letter, a main line of six ending at the boss, and a side quest
- two things written in the world

Every boss is a wish that went on too long. Each is fitted to ask about 0.6 of the Combat Power expected of a hero at
its level.

| Region | Town | Lands | The wish, and the boss |
| --- | --- | --- | --- |
| Saltmere Coast | Brinemark | Tidewrack Shore, The Wreck Shallows, Gullcry Cliffs, The Lamp Isle | The lightkeeper's widow wished him home. The lighthouse lit itself, and everyone the sea ever took walks home along its light. **The Light That Calls.** |
| The Amberwood | Sapwell | Copperleaf Glade, The Resin Falls, The Hall of Held Breath, The Heartwood | The trees catch wishes in amber. Cutters cut into the oldest one and let out the first wish ever made: "let this last". **Old Sap, the Heartwood.** |
| Veilmoor | Bellhollow | The Grey Fen, The Standing Stones, The Whispering Bog, The Sunken Barrow | A queen wished to hear her dead king's voice once more. The fog speaks in everyone's voices, still looking for his. The town's bell is the one voice it cannot copy. **The One Who Calls Your Name.** |
| Ironroot Mines | Lampshaft | The Slag Terraces, The Rail Tunnels, The Glittering Vein, The Old Star | The miners dug up a star far older than Votum's. It wished to shine again, and it eats light trying to. **The Star-Eater.** |
| Mirrorlake | Stiltwater | Glassreed Shore, The Still Water, The Isle of Herons, Beneath the Reflection | Every reflection the lake keeps wished to be real. The strongest of them is yours. **The One You Did Not Become.** |
| The Gilded Ruin | Tarnish | The Gold Shallows, The Flooded Vaults, The Hall of Coins, The Drowned Throne | A king wished that nothing he loved would ever be lost. His whole court went to gold, and the sea took it. **King Aurel, Who Wished for Gold.** |
| Highcloud Terraces | Mistcup | The Lower Terraces, The Thousand Steps, Kite-Wind Ridge, The Cloudgate | The first abbot wished that only the worthy would reach the top of the Stair, and in six hundred years no one has. The Stair leads toward the sky, a hint of Caelum. **The Warden of the Last Step.** |
| The Bonefields | Ribcamp | The Grass Sea, The Spine Ridge, The Skull Hollow, The Marrow Pits | A beast wished to be bigger than the world, grew until it fell, and the grass grew over its bones. The star woke the want. **The Old Want.** |

## Enemies and looks

There are 40 enemies, five in each region. Each one reuses one of the game's existing models, tinted in its land's
colours, with its own name and attacks. The bosses reuse the Primordial, Granted and Boss Hall models in the same way.
This is the cheap first batch: Ko Ko wants more enemy variety, and that is the next batch, from free assets first.

Each region has its own ground colours and its own scenery (`render/farlook.js`):
- **Saltmere Coast:** kelp
- **The Amberwood:** glowing amber
- **Veilmoor:** standing stones and fog
- **Ironroot Mines:** gear rings and lamp-glow
- **Mirrorlake:** ice and crystal
- **The Gilded Ruin:** sunken gold ruin walls
- **Highcloud Terraces:** red trees and tea rows
- **The Bonefields:** bones and wheat-grass

Each region has its own town square and buildings. Music and loading paintings are borrowed from the road's for now.

## Balance

Measured with the farming bot at the expected gear:

| Band | Minutes a level |
| --- | --- |
| Far Lands | about 25 at 100, rising to about 35 at 155 |
| The Deep (160 to 180) | about 35 to 40 |
| Caelum (180 to 200) | about 40 to 45 |

A hero loses 0.3 to 0.9 health bars a minute, with no knock-outs.

Each boss waits in a room of its own. Its health comes from its own numbers, not the region's, and it hits at 0.4 of its level (BOSS_DMG.far). On-curve heroes of all four classes beat all eight in 49 to 97 seconds with no knock-outs. Warriors take the most damage.

Each boss drops a hoard (story.js BOSS_LOOT):
- 100: Mythic and Ancient pieces.
- 120: more Ancients.
- 140: Ancients only.
- Never Immortals, which come only from the daily bosses.

Beating a boss counts for its quest and its region's log.

Every region has ten glimmers: two in its town and two on each land. Each log pays a title. Finishing all eight pays one more, Walker of the Far Lands.

## Next batch (Ko Ko's)

- More maps and more enemy variety, with free models first.
- Each region's own loading painting and music.
- Region names and stories are Ko Ko's to change.
