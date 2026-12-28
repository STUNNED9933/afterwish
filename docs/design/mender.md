# The Mender: a fifth class, with three paths

Ko Ko, 26 December 2026: "please add the heal class with their 3 sub classes. they should be unique and fun to play, even solo."
Status: the class and its three paths are built to level 200 and **closed**: no save, server or page knows them until `AW_MENDER=1` (a build: `AW_MENDER=1 npm run build`; a script or a test:
the same variable, or `test/helpers/mender.mjs` imported first). Pictures of skills (`ui/phicon.js`), bodies and first sounds are stand-ins. The three portraits are done (28 December 2026, `pt4_*`): the bodies are to be made from them.

Where it is: the class `sim/mender.js`; the paths' data, one part for every table, `sim/menderpaths.js` (each table takes its part with `...on(...)`); what their skills do `sim/menderkit.js`; her
people, quests and first map `sim/menderstory.js`; how it looks `render/menderfx.js`, `render/menderpathfx.js`, `render/whale.js`, `render/bellstaff.js`; tests `test/mender.test.mjs`,
`test/menderpaths.test.mjs`. The whole suite is run both ways before a release: as it is, and with `AW_MENDER=1`.

To open it: pictures (tools/art/skills), films, three bodies and three forms, a recording for each path (`tools/sound/pathpicks.py`), then `CONFIG.MENDER` true everywhere, its own Burning.

## What makes it fun alone

The trouble with a healer alone is that half its keys do nothing at full health, and with friends that it watches bars
instead of the fight. So a Mender has no key that only heals.

- **Grace.** Whatever a Mender heals beyond full health is kept as Grace (up to 30% of its most health; it fades ten
  seconds after the last mend). The next Q spends it as damage, and a gold ring round the health globe shows how much there is.
  Alone and unhurt, every mend is a harder blow. Hurt, the same key keeps you up.
- **Mends come from hitting.** Every skill that heals does it because it struck something, or crossed something. No skill
  is aimed at a health bar.
- **Friends need no aiming.** A mend goes to whoever near is hurt most, by share of health, the Mender included.
- **No dead weight in a party of Menders**: the same mend lands on one hero at most once every half second from each
  Mender, and heals from several do not stack past 8% of most health a second (sim/mend.js has the old measure: a busy
  hero mends 1 to 2% a second by itself).

A Mender's own damage is fitted like every path's (`tools/ledger.mjs --fit`), with Grace as it comes to a bot that is
struck as an average player is. What it heals is extra, so its defence is a mage's.

## The class, levels 1 to 29

Weapon: a **bell-staff**, a tall crook with a bronze bell hung in it. Spell power, like a mage. Haven's instructor keeps
the infirmary. Colour: warm white and gold; each path has its own.

| Key | Skill | What it does |
|---|---|---|
| Q | Peal | Three swings of the bell: two waves of sound in front, 6.5 m, then a great ring all round, 7.5 m, three times as hard. Spends Grace. |
| W (2) | Lantern Seed | A light set down for 6 s. It strikes what comes near once a second, and mends whoever stands in it. |
| E (3) | Lift | A gliding step of 7 m. Crossing an enemy mends you; crossing a friend mends them. Cuts any skill short, as every E does. |
| A (10) | Kindly Light | A beam through everything in a line. It comes back the way it went: out it strikes, back it mends for part of what it dealt. |
| S (10) | Second Wind | A burst round you. Enemies are thrown back; each one struck gives everyone near a small shield. |
| R (10) | Farbell | The bell is thrown up to 11 m and rings where it lands. Press again and she is where it is: it rings again, harder, stuns and mends. (Each path has its own R from 30.) |
| T (10) | Evensong | The bell is hung in the air for 6 s and tolls once a second, 7 m round: it strikes, slows and mends. |

## The three paths

Ko Ko, 26 December 2026: "bellringer is not great, healers should be considered easier classes", "or less apm heavy", "not too simple though, should still have interesting
mechanics, just lower skill floor". So, for all three:

- **The floor.** Pressing keys near enemies does well (at least 85% of what the test bot of another path does). No window to hit, nothing to count, no key that is wrong to press.
- **Few presses.** Skills that go on working: 4 to 8 seconds from one press. About half the presses a minute of an Assassin.
- **The ceiling is where things are, not when keys are pressed.** Each path has one thing standing in the world that a player learns to place: the whale, the seams, the trails.

### 1. Whalesinger: the whale (area, a companion)

*It has followed her since she was small. It has not been small for a long time.*

**The Whale.** A great whale of light swims through the air near her. Left alone it goes for what she fights, strikes with its tail every two seconds, and mends whoever is hurt most
beneath it. It cannot be killed or lost.
**The Echo** (the depth). She and the whale hear each other: whatever stands *between* them when either strikes is struck twice. Her keys can send it, and it stays where it was sent for six
seconds, so a good player always has the pack between the two. A thread of light on the ground shows the line, and it brightens when somebody is on it.

- Q **Fluke**: the whale's tail sweeps through what she points at. Three sizes in a row, the third the largest, and its splash spends Grace.
- W **Whalesong**: a low call from both of them at once: enemies near either are slowed, friends near either are mended. Where the two calls meet, enemies sleep a moment.
- E **Slipstream**: she glides; if the whale is that way, twice as far.
- R **Ride**: up on its back, through everything for two seconds, steering; press again to leap off and it goes on without her.
- D **Deep Call**: it dives where she points and stays under: a turning pool that draws enemies in for five seconds, then it comes up through them.
- F **Bubble**: a friend (or she) is wrapped in one: it takes the next blow whole and bursts on whoever gave it.
- T **Breach**: becomes the Tide for 12 s: the whale is twice the size and breaches on every third strike by itself.

### 2. Soulstitcher: the thread (control, setups)

*She sews. What is sewn together falls together.*

**Stitches.** Her skills leave threads. Up to six enemies can be sewn to one another: a quarter of what one takes, each
other sewn one takes too. A thread to a friend carries a quarter of her mends to them wherever they are.

- Every strike of hers sews what it touches (the floor: no choosing). The depth is *whom*: a heavy blow on the smallest thing sewn to a boss is a blow on the boss.
- Q **Needlework**: the needle flies through up to three enemies and sews them; the third throw goes through six.
- W **Pull Tight**: every sewn enemy is yanked to the middle of them all. (Bosses are not moved: the others are, to them.)
- E **Slip Stitch**: she slides along her own thread to whoever is at its end, friend or enemy.
- R **Cat's Cradle**: four pins around the cursor, and a web between them that enemies cannot cross; press again to close it.
- D **Backstitch**: the last three seconds of blows on a sewn enemy land again, at a third.
- F **Patchwork**: she cuts a thread: its enemies bleed light, and what it held comes to her and the nearest friend as a shield.
- T **The Great Loom**: becomes the Weaver for 12 s: every blow sews, and there is no limit of six.

### 3. Dawnwing: Lift (melee) — made again in 2.77.5

Ko Ko, 28 December 2026: "I want it to be a melee variant within the mender class. I think her entire kit needs improving." The roads of light are gone.

*A spear, a pair of wings, and no patience for standing at the back.*

**Lift.** Every skill she lands at arm's length opens her wings a step (three at most, seen on her back). Coming down (Alight, Snatch, Noonfall) spends all of it: harder, wider, and a shield
for her and every friend near. No window to hit and no count to keep: strike, strike, strike, come down where it is worst. The skill is in choosing where.

- Q **Dawn Lance**: a thrust, a wide cut, and up from the ground, throwing them into the air.
- A **Sunflash**: the sun off the blade, a cone in front; they are Dazzled.
- W **Alight** (spends), R **Snatch** (spends), G **Noonfall** (spends; a spear of light follows for each step).
- E **Wingbeat**: 8 m through them, sooner back for each enemy passed.
- D **Sunwheel**: the spear wheels round her; each time she spends Lift it turns a second longer.
- F **Lark's Rise**: up with everything round her, and through them four times before they land. Lift full.
- S **Under My Wing**: the shield, across the room.
- T **First Light**: the Morning for 12 s: she flies, and her Lift is always full.

Every picture is painted (`assets/fx/dw_*.webp`, `src/render/paintfx.js`); the spear is `src/render/pathweapons.js`.

## What the built paths do differently from the sketch above

The names and numbers are `sim/menderpaths.js`'s. Changed in the making: a sewn enemy feels a fifth of a blow, not a quarter; Slip Stitch goes where it is pointed; Cat's Cradle is one web; Patchwork
cuts every thread at once; Snatch is the Dawnwing's R for friend and foe alike; Sunwheel turns for six seconds, up to nine.
Pointed past an enemy, a Fluke goes past it (that is the Echo, with nothing to learn); pointed at nothing, it finds an enemy itself.

Measured (an average player, `tools/ledger.mjs`, `tools/fieldfit.mjs`): bosses within 1% of the middle of the twelve at every level; three packs in about the middle's time.

## The art

The other twelve paths have paintings and painted icons made with Tripo's image credits, which are used no more. Either
the Mender's are rendered here from the game's own models (free, and they will not match), or about 70 paintings are
made as the others were (about 350 credits). Ko Ko's to say.
