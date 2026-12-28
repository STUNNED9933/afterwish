# A collection for every subclass (1.74)

Ko Ko, 10 December 2026, 14:39: "build the roost, but designed for every other sub-class with no overlapping design. If
a player is on windrunner, the button that would open the roost page would be replaced with another button that opens a
UI for windrunner specific collectable, same for every remaining sub-classes. The core idea is to have chances for
players to find goodies while they play the game, and gambles on getting rare spawns. However I do not want the classes'
collectables to overlap or have too similar themes or methods of collection, and should fit the subclass. Make sure in
the UIs there are proper images rather than just words for players to visualize their collection. When tracking a
collection item, it should be pinned into the focus tab like any quest (showing players what the dotted guide is
bringing them and to be certain what they are following). It should also be robust and handle cases like if players
switch sub-class half way (drop the pin on focus). The roost and other similar collection button should be much more
visable to players."

## What they share (as the Roost does)

- Eight things, Common, Common, Rare, Rare, Epic, Epic, Mythic, Immortal (the Immortal only on World Tier III and up).
- Met on any map, at a base rate per kill (Common 1 in 240 to Immortal 1 in 2,200), five times it on the thing's own
  maps. A thing already found can come again (1 in 1,100): it pays, and nothing new.
- **Tracking**: one thing is tracked (the one you pin, else the next not found). Every kill is sign of it; a full meter
  (240 kills' worth for a Common to 5,200 for an Immortal; five times on its own maps) brings it for certain.
- **A find always pays**: a chest where it was found (wooden, gilded, radiant by rarity), gold (60 to 1,200) and Wishdust
  (2 to 24). The first of each kind also joins the collection for good.
- **Lasting power**: each kind in the collection adds a little of one stat, only while you are that subclass (half an
  owned look's worth; the Immortal a whole one): about +9% at most for a whole collection.
- **The account's**, in its shop record beside the wyrms; a rebirth does not take them.
- **A title** for finding all eight (1.74.3): Trophy-Taker, Keeper of Crests, First to Draw, Featherfall, The Ledger Closed,
  Starglass Keeper, Keeper of Old Flames, Icebreaker, Gardener of the Old Wood, Ley-Dowser, Treasure-Finder.
- **One meeting at a time**; it is the hero's who met it. It ends if that hero changes subclass or leaves the map (a seed
  planted and a map's X wait for you instead). Its clock runs on world time, even while the hero is held or down.

## Each its own: the theme, and how it is won

| Subclass | Collection | What | How it is won |
| --- | --- | --- | --- |
| Berserker | The Trophy Wall | trophies of great beasts | a Challenger comes for you; its trophy is yours only if it falls while you are below half your health |
| Bulwark | The Crest Hall | crests of old houses | a herald knight no blow can harm; parry its blows (2 to 5) and it yields its crest |
| Samurai | The Duel Scrolls | scrolls of sword arts | a wandering master waits; at "NOW" draw first with any skill, inside the moment (0.75 s for a Common to 0.4 s); too soon or too late and they walk on |
| Windrunner | The Sky Feathers | feathers of the high birds | a gust trail of 5 to 8 rings: through each before it fades (rolling through gives a little time back) |
| Assassin | The Quiet Ledger | names of wanted swindlers | a mark hides among ordinary foes (a red thread up close); once struck, finish it in 6 to 3.5 s or it slips away |
| Shadowdancer | The Starglass Case | shards of fallen stars | hidden where it fell; only your shadow shows it (throw it to search); trade places with the shadow on it |
| Pyromancer | The Lamplight Shelf | old flames, each its colour | a cold brazier: ring it all the way round with your Line of Fire |
| Frostbinder | The Glacier Blades | blades lost in old ice | a block of ice that blows only chip: pile on Hoarfrost and Shatter it, 1 to 4 times |
| Grovekeeper | The Seed Satchel | blooms of the old forest | a wild seed: plant it on its patch, grow it with fights within 18 m (your spirits beside it double it), pick it; one in five blooms one rarer |
| Ley Mage | The Ley Stones | stones of the ley lines | a node stirs unseen: in your Ley Circle a needle points to it and hums faster as you near; draw the circle on it |
| Corsair | The Doubloon Chest | coins of far ports | torn map pieces from kills; three make a map with an X; dig there, and two dice decide the coin's rarity (doubles, one rarer) |
| Whalesinger (2.78.4, closed with the Mender) | The Shell Shelf | shells with a song in them | a calf of light surfaces alone: keep it between you and your whale (3 to 7 s in all) |
| Soulstitcher (2.78.4) | The Mending Basket | keepsakes that came apart | 2 to 5 enemies carry a scrap: sew all of them at once |
| Dawnwing (2.78.4) | The Quiet Bells | bells nobody rings any more | an old bell stands: come down on it with your wings open, 1 to 3 times |

## On screen

- **The button**: big, above the HUD's buttons, with the collection's picture, how many are found, and what is
  happening ("Here now!" glows). U opens it too. For a Sharpshooter it is the Roost. The Menu's row opens the same page.
- **The page**: every thing as a picture rendered from the game's own models (a dark silhouette until found), its
  rarity, where, the odds, and Track (pin to Focus). The lasting power so far, the sign meter, and the map pieces or the
  seed.
- **The tracker**: the collection's row in All; tracked (★), pinned in Focus like a quest. Clicking it follows its trail;
  the guide says what it is leading to ("The Trophy Wall: Old Tusk's tusk"). The pin's key carries the subclass, so
  after a change of subclass the old pin and trail fall away by themselves. The Roost's wyrm hunt is the same row now.
- **The guide line**: a meeting on this map comes first (except the hidden ones: the starglass and the ley node are
  for you to find); the row you follow next; pinned, it takes the place of "fight what is near" (to its own maps).
- **In the world**: a pillar of light over a meeting's foe; the gust's hoops; the cold brazier and its ring; the
  starglass where the shadow shows it; the ley needle in her circle; a red thread over a mark up close; the seed growing
  on its patch; the X and the dig.
- **The prompt**: one line above the tip line says what to do now, with its keys.

## Built

- `src/sim/troves.js` (the tables, the ways, tracking, finds, lasting power; hooks in world.js, forms.js, newkits.js),
  `src/ui/troves.js`, `src/render/trovefx.js`, `src/main.js` and `src/ui/hud.js` (button, page, tracker, guide, events).
- Pictures: `tools/models/trovejobs.mjs` with `tools/models/gearicons.html` (it now poses rigged models and picks one
  model of a kit); `assets/icons/trove/`.
- Tests: `test/troves.test.mjs` (every way won, and lost; switching subclass; tracking; the record; the power).
