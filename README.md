# Afterwish

*What falls here does not stay down.*

A 3D action RPG by STUNNED Games that runs in the browser. League-style controls
(right-click to move, QWER aimed at the cursor), a parry at the heart of the
combat, and MMO-style progression: EXP, levels and randomised gear that carry
over between runs.

It runs in a web browser. There is nothing to install and no `.exe`, so
Windows never shows a SmartScreen or antivirus warning.

## Play

Double-click `dist/index.html`. It opens in your browser and works offline.

| Key | Action |
| --- | --- |
| Right-click | Move. Right-click an enemy to attack it (left-click on an enemy works too) |
| Space | Parry. Press it when an enemy flashes white |
| Q W E R | Cleave, Whirlwind (level 2), Breakthrough (level 3), Skyfall (level 6) |
| Ctrl or Shift + Q/W/E/R | Spend a skill point to rank that ability up (or click the + above it) |
| 1 2 3 | Pick an augment when three are offered |
| 1 | Health potion |
| D F | Borrowed skills, once another class has beaten the Quiet (choose them in Talents, under Mastery) |
| Tab (or I) | Gear and stats. The fight pauses while it is open |
| Esc (or P) | Pause, settings (including parry timing), return to town |
| S / Enter / M | Stop / start the next wave now / mute |

Pale gold attacks can be parried. Red attacks cannot: walk out or dash through
with E. A parried enemy is stunned and takes 50% more damage. The boss on every
fifth wave needs three parries to break its guard (a perfect parry counts as
two). Dying keeps your level, gear, gold and scrap.

### Exploration (levels 1 to 100 since 0.8)

**Explore** on the title screen starts you in Haven, a safe town. A blue
portal leads out. Beyond it is a chain of ten maps, each ten levels tougher
than the last, each with its own look, music and enemies:

| Map | Enemy levels | Who lives there |
| --- | --- | --- |
| Haven | none | Safe. Heals you and refills potions. Home of the Waygate |
| Greenwood Trail | 1 to 9 | Husks, a few Spitters |
| Spitter Fen | 10 to 19 | Spitters, Stalkers |
| Ashen Ridge | 20 to 29 | Cinder Imps, Husks, Crushers, Stalkers |
| Warden's Keep | 30 to 39 | Oathbound Knights, Crushers. **The Warden** (40) in the middle |
| Frostfall Pass | 40 to 49 | Frost Wolves, Rime Callers |
| Sunscar Dunes | 50 to 59 | Dune Scarabs, Stone Colossi, Cinder Imps |
| Gloomcap Hollow | 60 to 69 | Sporecaps, Frost Wolves. **The Mycelord** (70) in the middle |
| Stormspire Cliffs | 70 to 79 | Storm Wraiths, Oathbound Knights |
| Obsidian Maw | 80 to 89 | Cinder Imps, Stone Colossi, Knights, Wraiths |
| Starfall Sanctum | 90 to 99 | A mix of the worst. **The Unmade** (100) in the middle |

The eight enemies added in 0.8:

| Enemy | What it does | How to deal with it |
| --- | --- | --- |
| Cinder Imp | Small, fast, weak claw | Parry or just kill it |
| Oathbound Knight | Two cuts in a row | Parry both; two parries stagger it |
| Frost Wolf | Fast bite with a short wind-up | Parry early |
| Rime Caller | Fan of three ice shards | Parry one back or sidestep |
| Dune Scarab | Long red charge | Cannot be parried: step aside |
| Stone Colossus | Huge red ground slam | Cannot be parried: walk out of the circle |
| Sporecap | Slow red spore | Cannot be parried: sidestep |
| Storm Wraith | Very fast bolt | Parry on reaction, or keep moving |

- **Levels.** The cap is 100. Inside a map, enemies near the entrance are at
  the bottom of its range and those by the far portal at the top. A kill pays
  **10x EXP** when the enemy is within 3 levels of you, sliding down to **2x**
  at 10 or more levels apart (above or below), never less (0.49,
  `levelBandMult` in `src/sim/defs.js`). `EXP_PACE` in `src/config.js` (4 since
  0.49) makes the whole climb longer or shorter.
- **Enemy strength** is one formula, `enemyScale` in `src/sim/defs.js`. It
  keeps pace with a hero in ordinary gear of the same level, then adds a ramp:
  by level 100 an enemy takes about three times as long to kill and hits about
  twice as hard as at level 1, which is what gear upgrades, ability ranks and
  parrying are for.
- **The Waygate** is the gold ring in Haven. Stand on it to jump to the
  entrance of any map you have already walked into.
- **Ability ranks** now go to 20 (+6% damage and 1.5% shorter cooldown each).
- Gear names change every ten levels, and caches hold gear of your own level
  (and cost more gold as you level).
- Stand in a portal for a moment to travel. You arrive beside the portal that
  leads back.
- Enemies are spread over the whole map. They wander near their own spot,
  ignore you until you come close, give up if dragged too far, and return 25
  seconds after you kill them (The Warden takes two minutes).
- Houses, trees, rocks, braziers and the well are solid. You and the enemies
  walk around them; a move order to a spot you cannot reach is dropped.
  Arrows and spells still fly over them.
- Being knocked out only sends you back to Haven. You lose nothing.
- **The arena is the Echo Ring** (since 0.13): a ring of standing stones on the
  hill behind Haven, set with star-glass, that calls up echoes of what the
  mountain remembers. In the code it is still called the arena, and shards are
  still called tickets. Sister Odile has two quests there. You fight there with
  the same character. Waking the Ring costs one starglass shard; enemies out here drop them (always from Crushers
  and bosses).
- The arena follows your level: its enemies are about as strong as you are,
  and each wave adds health and damage on top. It pays half the EXP of
  exploration, so level up outside and come to the arena for gold, keys and
  augment runs. Its boss waves rotate through the three bosses, and enemies
  from the later maps join from wave 6.
- The minimap shows the map you are on: enemies in red, portals in blue.

Maps live in `MAPS` in `src/sim/maps.js`. A map is a handful of numbers (size,
enemy level, which enemies and how many, how many trees and rocks, where its
portals go); the layout is generated from its name, the same every time. To
add a map, add an entry and point a portal at it from a neighbour. Map colours
and tree shapes are in `MAP_THEMES` in `src/render/renderer.js`.

### Multiplayer: co-op exploration (added in 0.11)

*(2.3) Private rooms are gone (Ko Ko, 15 December: "you can remove private rooms, i don't see much potential for them
either"): friends play together on the server world. What follows is how they worked; `src/net/room.js` stays, as
Lacuna still uses it.*

Up to 4 players explore together. On the title screen choose **Play with
friends**:

- **Host a room** and you get a five-letter code (it also sits under the
  minimap; click it to copy). Your browser runs the game for everyone, so keep
  the tab open. It keeps running if you switch to another window.
- Friends type the code and press **Join**. Each brings their own character
  (whichever class they have selected) and it saves in their own browser.

How it plays:

- The party shares one map. When anyone takes a portal or the Waygate,
  everyone travels.
- Every party member within 30 steps of a kill gets their own gold, their own
  loot roll (only they can see and pick it up), quest credit and 75% of the
  EXP. Bosses give each of you a full hoard.
- Enemies go for whoever is closest, and a swing or slam hits everyone
  standing in it. Each of you can parry.
- Knocked out in a party, you get back up at the map's entrance. If everyone
  falls, the party wakes up in Haven.
- Friends see what the host's game sends, about 20 times a second, so their
  own movement lags by their connection's delay.

How it connects: players find each other through PeerJS's free public
matchmaking server, then the browsers connect directly (WebRTC). Nobody runs a
server. Some school and work networks block direct connections; home internet
and phone hotspots usually work. To test on one computer, run your own
matchmaker (`npm install peer`, then a two-line PeerServer script on port
9000) and open the game with `?peer=127.0.0.1:9000` at the end of the
address. `test/coop.py` does this with two browsers.

The code: `src/net/room.js` (rooms and codes), `src/net/sync.js` (what is
sent), and the party parts of `src/sim/world.js` (`heroes`, `use`, `addHero`).

### Moving saves to another browser

Saves live in the browser you play in. On the title screen, **Move saves to
another browser** lets you download a save file (or copy a save code), then
load it in another browser. It carries every character, the shared gold and
tickets, and your settings, and replaces whatever was there.

### Smooth movement for friends (0.54.11)

A friend's own hero is drawn a little ahead of the host's word while it walks, so it answers at once.
That lead used to jump: turning, stopping or the host catching up moved the hero up to a body-length in a
single frame, a few times a second. It now eases into place. Measured on a test room: the friend's walk
went from 120% speed wobble with a jump in 1 frame of 36, to 20% and almost none. Each update's glide
also keeps its own beat instead of the frame that noticed it.

### The logo no longer sits on the Log in card on a short window (2.28.1)

- Found while checking 2.28.0's sign-in order: on a short window (a laptop at 1366x768 or 1280x720) the "drawing
  without your graphics card" warning pushed the logo down onto the Log in card, with the motto across its heading.
  The logo now also answers to the window's height, and with that warning up on a short window it is smaller and
  the motto steps aside. Without the warning nothing changes at 1080p; at 768 the logo is a twentieth smaller.
- A gap between the Discord and Steam buttons on the website (2.28.0 left them touching).

### Settings in tabs with Graphics first, Change character, Google first on the website (2.28.0)

Five things Ko Ko asked for on 23 Dec, all in the interface; nothing in the rules of play changed.

- **Settings are easier to read, and Graphics is easy to find.** "the graphics button in the setting may be hard to
  find", "the settings could use more readability". The settings were one long list with Graphics in the middle of
  Display. They are now six tabs (Graphics, Sound, Display, Combat, Echo Ring, Keys) showing one section at a time,
  Graphics first, with Hills and Boss fights beside it. Each setting is a row: its name in plain bright letters (they
  were small spaced capitals in grey), its control at the right, and what it does underneath in lines short enough to
  read. The Esc menu's Settings row now says "Graphics, sound, display and controls". Every setting is the same one
  as before, with the same id and the same saved value. Checked by `test/settings-browser.mjs`.
- **Change character** in the Esc menu, on the server world: "can there be a dedicated button to just return to change
  character without going back to the start menu?" It leaves the same way Return to start menu does (the server's
  last save first) and opens the character list of the world you were in. Not shown in an Echo Ring run, the Test
  Realm or the Practice Yard, which have their own way out.
- **On the website, Google and Discord come first and Steam second.** "it may be hard for players to login with steam
  compared to logging in with google account ... could the default login method differ depending on if the game is
  from itch io or from steam or from the website?" Since 2.6.8 Steam was the big button everywhere. The desktop app
  (Steam's and itch.io's are the same app) is unchanged: Steam only, because Google refuses to sign in inside an
  app's window. A way in through the player's own browser for the itch.io build is not built: it is a new sign-in
  route on the server, and waits for Ko Ko's word.
- **The select screen no longer flashes a painting before the model.** "there is this split frame where instead of
  the player model there is this ugly portrait when selecting characters". The painting stood in until the model had
  loaded. It now waits unseen and shows only if the model has not come in 2.5 seconds (a slow connection, or a model
  that failed to load).
- **No square border when you drag to rotate a character.** "a weird bug of showing a square border when trying to
  rotate the character sometimes". The stage takes focus when you drag it, and the browser drew the keyboard's focus
  ring whenever the last thing you had done was press a key (choosing a hero with the arrows, say). A drag no longer
  draws it; the ring is still there when you rotate with the arrow keys. The wardrobe's stage had the same fault and
  has the same fix. Both checked in `test/character-select-browser.mjs`.

### Basic cuts land with their blow at any attack speed; blade trails are arcs (2.27.2)

- **Warriors' and rogues' basic cuts at high attack speed.** At five attacks a second the rules land the hit 0.06 s
  after the swing begins, but the warrior's blade arrived at 0.17 s, so its trail lit up behind his back. The swing
  now begins part of the way in: the blade arrives at 0.05 to 0.10 s. Nothing you would see at normal speed.
- **Blade trails are arcs.** A fast blade covers up to 3 m between two pictures, and the trail joined those points
  with straight lines, so it drew a polygon round the hero (seen on the Samurai's Q, Flail Swing and basic cuts, and
  on the Berserker). For Ko Ko's eye: on the Berserker's basic attacks at full speed the pale blue trail is now a
  smooth loop round him and easier to see than the old fragments.
- `SLAIN_FLASH` at the top of `src/render/renderer.js`: the white flash of a killed enemy, which hides much of the new
  falls for a third of a second. It is 1, exactly as released; lower shortens or fades it. Not changed without a word.
- Drawn only; nothing in the rules of play changed. By the Opus 5.6 animation agent; released by Claude.

### Armour sits closer: plates turn with the limb under them (2.27.1)

- 2.26.0's armour let the body through at raised shoulders by up to 15 cm. Plates over an arm or shin now turn with
  it, the skin and a costume's stiff cape move with the plates that cover them, and the back rim of a helm eases onto
  the neck. No shape was made smaller. Measured again on both versions the same way (8 heroes, 13 poses each), by the
  Opus 5.6 agent that made them: the mean of each pose's worst point goes from 4.4 to 5.7 cm down to 2.5 to 2.7 cm;
  the worst point of all from 11.6 to 14.9 cm down to 4.5 to 7.0 cm; poses with any point over 5 cm from 40 to 52 of
  104 down to 0 to 2; a helm into its collar from 6.4 to 8.2 cm down to 2.2 to 2.7 cm.
- The aim was a mean under 2 cm and nothing over 5 cm: not reached. Hands and weapons against the hips are as they
  were. The first measurement left out some covered points, so 2.26.0's note flattered it; these figures are both
  versions measured the new way.

### The blow lands when the blade does (2.27.0)

Ko Ko, 23 December 2026: "convincing attacks that feel like there is weight and power". Found, fixed and checked by an
Opus 5.6 agent; looked over and released by Claude.

- **What was wrong.** The game already held the picture for a few frames on a heavy blow, but it held when the rules
  dealt the damage. The drawn weapon arrived 0.05 to 0.21 seconds later, so the picture froze on a raised sword and
  the enemy flinched before it was touched.
- **Now a skill swings into the end of its cast**, and the hold, the enemy's flinch and its throw all happen on
  contact. After a heavy blow that landed, the body goes on through it. The hold is at most 0.085 s in any 0.3 s,
  however many blows land (a skill that strikes twice held twice over, and it stuck).
- **New, for Ko Ko's verdict: the camera gives 22 cm the way a heavy blow went** and is back within a quarter of a
  second (30% more on a kill). Three constants at the top of `src/render/renderer.js` turn each part off at 0:
  `HIT_HOLD`, `CAM_KICK`, `BLOW_DRIVE`. None of it happens for a player whose system asks for reduced motion.
- **No delay added**: in the real game the body moves on the same picture as the key press, before and after
  (measured mid-hold). The rules' clock, cooldowns and input never wait for a held picture.
- **Beasts and bosses fall too**: the wolf, scarab, thornhog and stalker have deaths of their own, and 22 bosses a
  restrained fall. Enemies bend away from whoever struck them, not always from your hero; friends are shown being
  struck; getting up is a move of its own, not the fall run backwards.
- **Frost Lance** no longer draws one frame of a flat white slab on its first frame.
- A new check, `test/impact.test.mjs` (131 checks), holds the timing. Drawn only: nothing in the rules of play
  changed. The clip shows the Berserker; the Samurai, Assassin, Pyromancer and Sharpshooter were measured in the
  viewer, not filmed in the game. Not yet tried with two real players or on a real graphics card.
- `tools/progress/report.py` and `docs/progress/observatory-page.html`: the observatory's tables and its charts page.

### Armour you can see: a helm, chest and boots of its own for every class at every level (2.26.0)

Ko Ko, 23 December 2026: "please let opus 5.6 handle all art, modeling and animations from now on" and "This game is
still far from my ideal of a perfect mmo game". The art agent's own finding: "All worn armour is one shape in twelve
colours. A level 1 helm and a level 200 one are the same band with leaves ... getting better gear hardly shows."
Modelled, measured and rated by an Opus 5.6 agent; looked over and released by Claude.

- **Four families of modelled armour**, each with its own headpiece and chest for every class and boots, on both
  bodies: levels 10 to 50, 70 to 100, 120 and 140, and 160 to 200, with more on them at each level within a family
  (a boss's piece has it all). Wizard hats, hoods, antlers, horned helms and crowns in place of the same drawn band.
  The pieces bend with the body under them and follow the build and waist sliders. "Hide helm" works as before.
- **Nothing is saved differently**: the look follows from a piece's level, so gear you already own simply looks
  better. Level 1 gear keeps the old bands, and so does any family that fails to load (four files of 470 to 580 KB
  each, 560 to 700 KB from 2.27.1, fetched when someone wearing that family is drawn; an earlier wording of this
  note said 70 to 80 KB, which was wrong).
- By the agent's own rating (`docs/design/model-rating.md`, pass at 3.5; the old bands score 3.0) the suits score 3.7
  to 4.2. **The weakest line is clipping**: at the worst point of a pose the body comes through by 4 to 5 cm on
  average and up to 15 cm where a raised upper arm passes a shoulder piece; a level 200 warrior's helm meets his
  collar in one deep lunge. Not yet fixed.
- **The Corsair holds a flintlock in her other hand** (a new model; it was a second cutlass), and fires that.
- For Ko Ko's verdict: the new headgear; the archer at levels 10 to 50, who reads darker from the game camera than
  before; the mage's circlets from level 70, which stand a little off short hair at the back.
- `tools/progress/observe.mjs` can try a rule the game does not have (`WHATIF=transfer`: the Anvil's + passes to a new
  level's piece), for the observatory's charts. It changes nothing in the game.

### The amber arrow says when a new piece passes the old one (2.25.1)

- The amber arrow's tooltip (2.24.1) gave the price of working a new level's piece all the way to the + of the one
  you wear. Late in the game that is more gold than a hero carries: a level 160 sword against a level 140 one at +10
  asks 203,328 gold to reach +10, and a level 160 hero has about 92,000. The observatory's Berserker, following the
  arrow, wore level 140 gear by level 140 (the hero who trusts "Equip every upgrade" never did) and was 36% stronger
  at two hours and 16% at six, but then stayed in it to the end, waiting to afford the whole work, and finished 19%
  weaker than the hero who had simply waited for level 160 gear.
- The new piece is the better one long before that. The tooltip now leads with it: "It passes the one you wear at
  +7: the Anvil asks 73,938 gold and 4,258 scrap to there. At +10, as the one you wear is: Combat Power +23.2%
  (203,328 gold and 8,365 scrap in all)." (`World.gearWorked` returns it as `even`.) No rule or price changed.
- The observatory's hero who follows the arrow now changes over as soon as it can pay to that +.

### Blows land: enemies take them with their bodies, and fall four ways (2.25.0)

Ko Ko, 23 December 2026: "many areas to improve on especially art and animations (smooth animations, convincing
attacks that feel like there is weight and power)". The heroes moved with their whole bodies from 2.24.0; what they
hit did not answer. Posed and checked by an Opus 5.6 agent; looked over and released by Claude.

- **An enemy struck gives way.** Chest, head, arms and knees bend from the blow, away from the hero, more on a heavy
  or critical hit (`src/render/recoil.js`). **Never during a wind-up**: while an enemy readies an attack its pose is
  left exactly as it was, so every attack reads as before (a new check in `test/recoil.test.mjs` holds this). Bosses
  give only a little.
- **Thirty-one humanoid enemies fall four ways** when killed: on the back, spun round, on the face, or a plain drop.
  Before, they stood about a second and sank. One killed in the air falls from where it was.
- **Heroes**: a blow shows while running too; a turn is drawn over about a tenth of a second with a lean into it (the
  rules turn at once, as before; `turnLag` in `src/render/renderer.js` if it should go); setting off and stopping rock
  the body a little; a hero gets up off the ground instead of popping upright; a fallen mage's staff goes down beside
  her instead of standing through her body.
- Drawn only: no enemy's place, timing or health changed, and nothing in the rules of play. With forty enemies all
  struck ten times a second the bodies cost about 0.3 ms a frame more on the test machine.
- Still as they were: the wolf's, scarab's, thornhog's, stalker's and bosses' deaths. The bend is always away from
  your own hero, even when a friend struck. Not yet tried with two real players or on a real graphics card.
- **"Equip every upgrade" never goes round in circles.** It picked for every slot against the hero as they stood
  and put all the picks on together. With two levels' sets in the bag (a helm of one, a chest of the other) each was
  better changed given the other, both were changed, and the next press changed both back, a little weaker each time.
  The observatory's Berserker, following the amber arrow at level 90, swapped a cap and a vest every half second for
  ten minutes. Of 400 such bags on 2.24.1, a later press still changed something in 70 and lowered Combat Power in 2
  (by up to 2.5%). Now it wears one piece at a time, the best first, each measured with the earlier ones on: no press
  lowers Combat Power, and a second press finds nothing to do (`test/gearworth.test.mjs`).
- **The journey bot casts only at what a skill can reach** (`test/contract/journey.mjs`). The observatory's Windrunner
  took nine hours over levels 39 to 52: on Frostfall she threw every skill at enemies thirty metres off, and Step
  Shot hops back as it looses, so she backed away as fast as she walked up. With the change she is level 68 at two
  hours instead of 41. A warrior and a mage play as before (69 and 62 at one hour; they were 69 and 59).
- `tools/progress/report.py` turns the observatory's runs into the tables its charts page reads.

### A new level's gear is worth what the Anvil makes of it (2.24.1)

Ko Ko, 23 December 2026: "the highly dark area such as game progression (gear acquired at what time, lucky drops that
feel good but not make the game trivial, sparking curiosity and wanting to learn the game) which i have not figured
out how to test (it is the most important part of these types of games)". Found by the progression observatory
(`tools/progress`), which plays heroes for ten hours and writes down every piece they come by.

- **What it found.** A Berserker wore a level 70 sword at +5 from level 70 to level 120, two hours of play, having
  made six level 100 swords at the Anvil on the way. In ten hours it made 58 pieces and wore one. A new level's piece
  comes out at +0, and +5 is worth two fifths more of every stat, so as it stands the new sword is the weaker one:
  "Equip every upgrade" passed it over, no arrow showed, and **the Scrap button took it as junk**, while its tooltip
  said "The best level you can wear". Worked to the same +5 it is the stronger sword, for a price the hero could pay.
- **The amber arrow.** In the bag, the best piece for each slot that is of a higher level than the one you wear and
  would be the better one once worked as far (never past +10, where a pass stops being sure, nor past its own limit)
  shows an amber arrow in place of the green one. Its tooltip says what it would be worth at that + and what the Anvil
  asks. For a level 100 sword against a level 70 one at +5: "Worth working at the Anvil. At +5, as the one you wear
  is: Combat Power +9.9%. The Anvil asks 18,736 gold and 1,471 scrap for it." (As it stands that sword is 12% the
  weaker.) Where one piece alone would break a set of five, it says so instead of promising a gain.
- **The Scrap button and auto-scrap leave that piece alone** (one a slot: the rest of a bag full of them is junk as
  before). "Equip every upgrade" still wears only what is better as it stands, and says how many pieces wait for the
  Anvil: "No upgrades as they stand (1 for the Anvil)".
- **Once you wear it, "Equip every upgrade" does not take it off again** for the old piece, and the old piece shows no
  green arrow; its tooltip says the one you wear will pass it. The Scrap button keeps the old piece until then.
- The Anvil's lesson has one more step for it. No rule of the Anvil, no price, no drop and no save changed.
- A hero who follows the amber arrow, in the observatory's own run of 2.4 hours: Combat Power at two hours 428,000
  against 174,000, two deaths against six, four pieces made and all four worn against 23 made and one worn. (One
  hero, one seed, a bot.)

### Every hero fights with the whole body, new emotes, and fifteen townsfolk of their own (2.24.0)

Ko Ko, 23 December 2026, on the Pyromancer and Assassin trial: "yes! much better now. please do so for every class
and subclass. please let opus 5.6 handle all art, modeling and animations from now on." And: "small things matter,
such as the emotes ... the dance emotes are especially bad right now", and "can you also make sure there are no more
npc models in the game". Posed, built and checked by two Opus 5.6 agents; looked over and released by Claude.

- **Every class, subclass, bossing form, base class and outfit now moves with the whole body.** Feet stay planted,
  hips shift and turn, the chest winds against them and the head stays on the target. Mages thrust, lash and sweep
  the staff; rogues cut, scissor, whirl and throw; archers take two different shots in turn, a heavy shot with recoil,
  a shot at the sky and a five-arrow burst instead of shooting from one kneel; the Corsair has a duellist's pistol
  shot, Fan the Hammer and a raised-blade order for her cannons; the Bulwark has her own Shield Bash and Shield Toss.
  The Samurai's cuts are as they were (Ko Ko: "the samurai one looks pretty good already"); he only gained wind-ups.
- **The body winds up over a skill's cast time.** Before, a hero stood in his idle through the cast and snapped into
  the blow. Long casts keep coiling. Skills that had no body movement at all (the steps through space, sigils, Ley
  Circle, Absolute Zero, Earthsplitter, Flail Swing, Crimson Oath, Hold the Line, the fifth-job skills) have one.
  Your friends' heroes wind up on your screen too (one word in `src/net/sync.js`; the server world updates with this).
- **Walking off no longer cuts a blow dead**: the legs run at once and the upper body carries the follow-through.
- **On guard.** For 3.5 seconds after a blow a hero keeps his knees bent and weapon up before relaxing (not the
  Samurai). This one is new and nobody asked for it: `READY_FOR` in `src/render/rigged.js` set to 0 removes it.
- **All thirteen emotes are new, with three original dances** (a side step with sweeping arms; heel digs, a turn and
  a stamp; a low rock with a ripple through the arms). In the old ones the legs never moved. They are posed on each
  hero's own skeleton, so hands and feet fit every body, and the weapon is put away first.
- **Fifteen townsfolk have a body of their own.** Every story person already had a model, but one farmer's wife was
  six named people, one old woman four and one old man three. Eleven were built for who they are (Mira, Liesl, Old
  Ysolde, Hobb, Wenna, Ide, Kesh, Ilka, Sabine, Corra, Daro) and five wear retired hero bodies (Hesta, Hesper, Brock,
  Tilde, Bastian), covered up where a fighter's outfit was not a villager's. Sixteen talk portraits redone; five
  people who had none have one. Tomas faces you. If a person's model fails to load, a villager stands in instead of
  the old hand-built figure. The rating used is in `docs/design/model-rating.md`.
- **Worn armour sits better**: shoulders are three lapped plates instead of a ball as wide as the head, and greaves
  are shaped to the shin.
- Blade trails: off on the rogues' new whirl (it drew a polygon round him) and shorter on their strike. No other
  effect, colour, camera or rule changed; nothing in the rules of play changed and no save changed.
- Not yet tried: two real players watching each other's wind-ups, and a real graphics card. The Corsair fires with
  her cutlass in hand, because she has no pistol model yet. Coats and skirts do not follow the new moves.

### Chibi stickers: your own hero, twenty-four ways (2.23.0)

Ko Ko, 23 December 2026: "you can also ask opus to draw emotes that are afterwish themed but make in cute chibi style
... to express emotions", and "these emotes can also be part of the trailer as players would love social aspects of
these types of games". (And on 10 December: stickers with "the sub-classes face features", "a cute chibi version".)
Drawn by an Opus 5.6 agent; every character is the game's own.

- **Twenty-four animated stickers, free for everyone, and it is your own hero in them.** All four classes and all
  twelve subclasses have the whole set, drawn from their paintings as chibis: Hello, Thank you, Laugh, Cry, Angry,
  Love, Shocked, Confused, Sleepy (the Wishkin asleep in their lap), Good game, Sorry, Thinking, Proud, Scared, OK,
  Wow, Pout, Goodbye, and six for what players say here: Parry!, Help!, Dance, Let's go, Back soon and Join me?
- **The wheel (Shift+X) has two sticker pages**, "Chibi" and "Faces and earned". The arrows move, Enter sends, Page Up
  and Page Down change page, Esc closes; 1 to 0 still pick emotes. The stickers you had are untouched.
- Over your head they are larger than the old ones and move (eight or twelve pictures, twelve a second; one still
  picture if your device asks for less motion). While a sticker is up, your name and titles sit above it, not across it.
- They are drawn by the game itself (59 KB for all sixteen heroes; as pictures they came to 1.4 MB a hero), each made
  only when first needed.
- No save changed: nothing is stored for a free sticker, and every sticker id from before still exists.
- Not yet tried: two real browsers looking at each other (a test has one player on the server world send a chibi and
  another be told of it), phones, Safari and Firefox.

### Slimmer staffs and swords, real bows, and "Wear upgrades" that cannot swap two pieces forever (2.22.1)

Ko Ko, 23 December 2026: "i think the mage staff look too big and clunky, could you ask opus to fix all the weapon
models?" The weapons are an Opus 5.6 agent's work; the upgrade fix came out of a new tool that plays heroes from level
1 and writes down how growing stronger goes (below).

- **The seven staffs** are slim enough to hold, with heads of a sensible size (the plain, fine, ancient and immortal
  staffs, and the Pyromancer's, Frostbinder's and Ley Mage's). The same designs and colours, re-proportioned.
- **Swords, the Reaper's scythe, the Umbral's katana, the ice sword and the daggers** are slimmer in the blade and
  smaller in the guard. The Fiend's blade is its designed black iron with crimson cracks (it had come out green).
- **The Archer's seven bows are real models** (a recurve with its own limbs and grip for each look), where every bow
  was one bent tube drawn in code. **The Corsair's cutlass** no longer has a scabbard fused to its blade.
- Inventory icons for the changed weapons were drawn again. The models as they were are in `assets/models/archive`.
- **"Wear upgrades" could swap two pieces back and forth on every press**, and both showed the green arrow. The
  judgement added Might's change and Resolve's change as plain fractions, which can call each of two pieces the
  better one when one hits harder and the other is tougher (a plain chest with strong flames against the same chest
  at +5: 12 of 300 such pairs at level 45). A test hero did it 153 times in two minutes and lost 7% of Combat Power
  on every other press. A piece is now an upgrade exactly when Combat Power is higher with it on.
- **New for the studio: the progression observatory** (`tools/progress/observe.mjs`). It plays a hero from level 1 the
  way the quest tracker says to, and writes down every gear change and what it was worth, every drop, every new
  thing met, how long enemies take to fell, and where the trail goes quiet. Ko Ko: "game progression ... which i
  have not figured out how to test (it is the most important part of these types of games)". The first findings come
  with the next notes.

### The Pyromancer and the Assassin move with their whole bodies (2.22.0)

Ko Ko, 23 December 2026, of a clip of another game: "i felt that this was the type of animations we should aim for in
this game"; of a first attempt that changed the slash effects instead: "well this is pretty bad i think, the current one
is better ... i think the animations for other sub classes needs the improvements"; and of this one: "yes! much better
now. please do so for every class and subclass." The work is an Opus 5.6 agent's, at his request ("please let opus 5.6
handle all art, modeling and animations from now on"). The first two subclasses; the rest follow.

- **The Pyromancer** only moved her arms: her feet, hips and chest never did. Her basic attack is now a palm thrust and
  a lash of the staff, in turn; Searing Chain and Ember Lance draw the staff back like a spear and thrust with the
  whole body; Line of Fire winds the staff right round her and sweeps it across; Backdraft rises and drives the
  staff's foot into the ground. On her Phoenix form too.
- **The Assassin's** basic attacks were a boxer's jab and cross with sickles in his fists. They are three cuts now (a
  flat cut, a rising hook, both blades torn down); Shadowstrike sinks with the blades back and crosses them like
  scissors; Death Lotus and Whirl of Blades coil and fling the arms wide through the turn; Black Needle is cocked
  behind the head and thrown with the whole side.
- **The wind-up shows.** A skill with a cast time (up to 0.6 s) used to leave the hero standing idle until the blow;
  for these two the body now winds up over the cast, and a basic cut lands on the moment the rules say it does.
  Nothing about timing, damage or reach changed: this is drawn only.
- Eleven new clips, posed in code with the tools the heroes' other movements were made with
  (`tools/models/fullbody.js`, `caster-moves.js`, `blade-moves.js`); the blades were measured against his body frame
  by frame (never inside it), the staff against hers (it grazes for three frames in two moves).
- Seen while doing it: the glowing blade trail drew a polygon round the new whirl, so it is off there and shorter on
  Shadowstrike. The Sigil skills and Shadow Swap had no body movement at all and now borrow the nearest one.
- Known limits: at level 200 the Assassin strikes five times a second, so his cuts read as a flurry; from the game's
  camera his own slash effects hide much of it. Other players see the new strikes but not yet the wind-ups.

### A third trailer with the Spirit Realm in it, and a struck boss you can still read (2.21.1)

Ko Ko, 23 December 2026, of the second trailer: "the video UI looks a little bland. i keep seeing the same gold color
fonts which can be boring", pointing at a trailer he liked better.

- **The trailer on the game's page** (`/about/`) is cut again, 47 seconds on 'Fate and Fortune'. Each class now comes
  in on its own card: its painting, and its name in heavy slanted capitals in the class's own colour (ice blue, ember
  orange, blood red and so on), where every caption used to be the same gold serif. Eight classes each end a field
  with one cast, filmed again on this version so the hit flashes, the falling enemies and the new Multi Kill badge
  are in it. The Spirit Realm has the middle: a hall with its clock running, the heart of the blade, and a clear
  that comes up Grade S. Then two bosses, the boards, and the four heroes at their campfire to close.
- **A boss under steady blows no longer turns into a white shape.** The white flash of a blow landing used to win
  over every other colour for an eighth of a second after each hit, so anything struck five times a second stayed
  solid white, and its wind-up colours (red for "cannot be parried", the bright flash for "parry now") never showed
  on its body while a party was on it. Found filming the realm's heart. Now a wind-up or a parry cue always shows
  through; one blow is the same short flash as before; and under steady blows the white is a quick blink three
  times a second, with the enemy's own colours (burning, frozen, bleeding) between blinks. Drawn only: nothing about
  the fight itself changed.

### The Spirit Realm, new boards, and every skill's effects looked at again (2.21.0)

Ko Ko, 22 and 23 December 2026: "i like the idea of a cursed sword that pulls players to another dimension (call it
something like spirit realm or so) ... dungeons [finished] within a time limit for rewards ... a fun and simple gameplay
loop that players could enjoy and also get to feel their strength"; "the boards should measure how strong players are
compared to everyone else"; of the trailer, "there is no hit effects and the mobs seem to just die from nothing"; of a
frame from it, "these are some of the effects i am not a big fan off"; "perhaps you can look at all the skill effects
again to make sure they are satisfying to look at".

- **The Sleeping Blade and the Spirit Realm** (`sim/spirit.js`). From level 30 every hero carries the Sleeping Blade (the
  **Blade** button; Elder Wren's quest "The Sleeping Blade" hands it over and starts its guide, which can be skipped).
  Drawn in a town or on the road, out of a fight, it takes the hero and the party members beside them into five halls
  at their own level: three of packs, one with three elite keepers, one boss. Five minutes for all of it, on a clock
  everyone in the run sees, and three lives each. Twenty depths, each half again as tough; a clear opens one more, an A
  two, an S three. It pays Recasting Sand, Starfire from depth 4, an Anvil Ward the first time a depth falls and a
  chest; full pay for the first three clears a day, a third after. Its enemies give a third of the field's experience,
  so the fields are still where a hero levels. Nothing is sold for it and nothing in it is chance bought with money.
  On the server a run is a delve's copy with a clock (the palace stair's own machinery), so parties and copies work as
  they did. Old saves load: the record is a new field with defaults.
- **Rankings: four boards**, Combat Power first: Combat Power, Spirit Realm (deepest depth, then fastest clear of it),
  Boss clears (the strongest Boss Hall boss beaten, by its level, a Hard clear above the Normal one of the same boss,
  then the fastest time) and Level. In the game and on the website.
- **Hits are seen.** Every blow flashes where it lands, in the blow's colour, and an enemy's end is a burst of light and
  dust. A pack struck together shows the first blows of each moment in full and the rest as a spark or two, so a crowd
  never goes white.
- **The 5th Job skills strike every enemy visibly**, each subclass its own way (a meteor on each for Sunfall, ice out of
  the ground for Long Winter, arrows out of the sky, a line cut through each, roots, a cannon shell ...), rippling out
  from the hero, after a great circle, a column of light and a wave across the field.
- **The pieces most skills share were redrawn**, which changes nearly every kit at once: the ground ring is a thin
  shockwave that fades (it was a wide flat hoop with a hard edge); the cone's flat wedge is a soft fan of light; the
  disc of light has no rim; large glows are fainter the larger they are; a skill that hits ten enemies standing together
  draws one ring, one pool and one ground picture where it asked for ten (or a hundred).
- **Ice.** The dark blue clumps of spikes are gone. A frost skill opens the painted frost flower on the ground, throws
  shards, and stands a few tall pale crystals in a crown that shatter when they go. The Glacier and Mirror Ice walls and
  Deep Freeze use the same pale, lit ice; a frozen enemy is itself turned pale blue with a low crown at its feet, where
  six spires buried it. The rime ring, the cinders' and the fans' patches are painted marks, where flat rings were.
- **Marks and zones are quieter.** The mark a skill pair leaves on each enemy, an Assassin's mark and the kin ring are
  thin arcs (they were bands a quarter of their radius wide, on every enemy of a pack); the Ley Circle is the painted
  sigil turning under her, where a tinted plate with a drawn hexagon lay; a dome is light on glass with a faint rim; a
  cast's own circle under the caster is a little fainter.
- **Pop-up text has a style of its own** (Ko Ko, 23 December: "the multi kill and other text pop ups are not very good.
  looks too plain. please make sure any text has a nice style and maybe even some icons"). Multi Kill is a badge: the
  words on a slanted band with crossed blades, the count large, outlined and filled with light over a turning burst of
  rays, the bonus in a pill with an orb; its colour climbs with the count (gold, amber from 6, crimson from 12, violet
  from 24). The combo chip has its flame and the same lettering. The words over a fight (Parry, Perfect, Stunned ...)
  are thick outlined lettering, a little tilted. A banner's second line sits between two fine rules with diamonds.
- A wiki page for the Spirit Realm, written from the game's own numbers.

Checked: `test/spirit.test.mjs` (the record, who may draw it, a whole run, the day's pay, the clock, lives, leaving, and
a party of two on the server world); the boards in `test/ladder.test.mjs`; every skill of all twelve paths cast into a
packed crowd and looked at on a sheet (the tool is described in `docs/ops/effects-sheet.md`).

### A new gameplay trailer: fields gathered and ended in one cast (2.20.5)

Ko Ko, 22 December 2026, of the first trailer: "the video is not good enough. I want you to show off the fun parts of
the game play", "players love watching huge aoe and satisfying farming of mobs".

- **The trailer on the game's page** (`/about/`) is recut, 37 seconds on 'Fate and Fortune': eight level-200 heroes
  each pull a field together and end it with their 5th Job skill and the rest of their kit (Multi Kill ×54, ×96,
  ×168 on the Wilds), with three boss moments in the middle. All of it is the game itself, played by the test bot
  through the game's own commands in the Test Realm; the interface is hidden except the cast bar, the combo and the
  Multi Kill line.
- Nothing in the game changed.

### A new character creation page, the choosing sound fixed, and a website led by the game's paintings (2.20.4)

Ko Ko, 22 December 2026: "can you please fix the sound for choosing during character selection. also the character
creation UI could look much better rather than it is currently" (with MapleStory's class pages beside it), and "the
website still looks pretty bad and bland" (the wiki's first page on a 2560-wide monitor).

- **The choosing sound.** Measured as the game played it (`node tools/sound/pickmix.mjs`): each pick stacked four or
  five recordings, the Mage's came out 7 dB quieter than the Rogue's, the Archer's and the Rogue's reached full
  scale (about 30 dB over every other button), a second pick played over the first, the first pick of a visit fell
  back to the old made-up tones while its recordings loaded, and the plain click could land on top. Now each class
  has one recording of its own over one soft chord (a blade drawn; a bow bent and its arrow home; two knives; a page
  and a bell), all four at one loudness with their peaks well under full scale, started at once; a new pick fades
  the one before it out; and each of a class's three paths has its own pitch. `test/classpick.test.mjs` holds all
  of it (the loudness part needs ffmpeg and skips without it).
- **Character creation.** The path's painting fills the right of the page and melts into it (it was a hard-edged
  rectangle); the card carries the class in a ribbon, the path's name, five ratings as pips (Area is new beside
  Damage, Defence, Mobility and Difficulty) and its first three skills; the twelve stand along the whole foot of
  the page under their classes; the three steps (Path, Look, Name) are marked at the top; the left and right keys
  step through the twelve. Everything is sized from the window, so the page fills a 2560-wide monitor as it fills a
  laptop (it was a 380-pixel card in a corner). Checked at 1280, 1366, 1920 and 2560 wide: every path's card fits.
- **The website** (`/about/`, `/wiki/`, `/rankings/`, `/studio/`): every page opens on one of the game's paintings;
  the type and the page's width follow the window; the wiki has its sections down the side; the classes are shown
  by their portraits with their ratings, and each subclass page by its large painting; tables and skills sit in
  panels; the lettering is the game's own (Cormorant Garamond and Barlow Semi Condensed). Same pages, same facts.
- `stunnedgames.net` now runs on Cloudflare's nameservers (runbook 4c, steps 0 to 4 done on 22 December), and the
  bare address sends visitors to the studio's page.

### Boss trophies, and titles for the World Boss (2.20.3)

Ko Ko chose "Collections" from the list of what to add. The game already kept every hero's best grade and time on
each boss (since 2.16.0), but showed them one at a time, on the boss's own card.

- **Boss trophies** (Journal, the Collection tab): all 36 bosses with rooms of their own in one grid, each with your
  best grade and time and how often you have beaten it. A boss not beaten yet is a "???": none is named ahead.
- **Four titles:** Boss Hunter (10 different bosses) and Keeper of Trophies (25); A Hand in It (take the chest of a
  felled World Boss) and Worldbreaker (open 10 World Boss chests of your own). The World Boss's record keeps two
  counts for them, through every week; a save from 2.20.0 loads with both at nothing.
- A test for the World Boss's pool on the server (the sum over accounts, the roster, every copy of the world, and
  the felled chest judged by it), which had none.

### The real server, measured; and updates that slow down before the world does (2.20.2)

Ko Ko, 22 December 2026: "i am a little worried about not being able to accommodate many players in our servers
currently". He was right to be. With `MEASURE=1` (2.20.1) the server measured itself: one core of an AMD EPYC-Rome,
nobody online, 1% taken by other tenants. **A step with 8 active players took 19.8 ms, with 24 players 28.6 ms and
with 40 players 37.1 ms. A step has 16.7 ms.** That is two and a half times slower than the test machine, and it is
after 2.20.1 halved the work: before it, the world will have run slow with about four players fighting at once.

- **Updates go out less often before the world would slow down.** More than half of a step is making the updates
  each player is sent. The server already sends 30 a second (not 60) with more than 8 players on, and 20 with more
  than 16. It now also steps down by the time a step takes, however few are on: every second step when the average
  passes 10 ms, every third past 13, and back up only when it is well under (6.5 and 9.5), so it does not flutter.
  Measured with 8 simulated players: 9.0 ms a step at 60 updates a second, 7.1 at 30, 5.9 at 20. Twenty updates a
  second is what a full server has always sent; a world in slow motion is far worse. `/health` shows `updates`.
- **The door shuts later, and for smaller groups too.** Newcomers are refused while the average step is past 14 ms
  (it was 9) with at least 4 players on (it was 8): only when even the slower updates are not enough.
- `tools/perf/serverbench.mjs` measures with the same rule (its lines show `updates`); `AS_IF_MS=20` shows what each
  rate saves, `ADAPT=0` measures as before.
- What would hold more: the runbook (section 2) has the figures and the three ways (a faster plan, a second server,
  enemies far from every player resting), with what each costs.

### A server that holds twice as many, trailers on the game's page, and "This week" in the Guide (2.20.1)

Ko Ko, 22 December 2026: "i am a little worried about not being able to accommodate many players in our servers
currently", and "I think this game could use a trailer video, to build hype for the game".

- **The server's step takes less than half the time, and does exactly what it did.** Measured with simulated players
  (`tools/perf/serverbench.mjs`, the same machine before and after): 8 players 13.0 ms a step to **7.0**, 24 players
  20.5 to **9.1**, 40 players 25.1 to **15.3** (a step has 16.7 ms). Two things were wasteful: every update, each
  enemy was copied whole and every one of its fields turned to text twice to see whether it had changed (now plain
  values are compared as they are); and every enemy on a map was checked against every tree and rock on every step,
  moving or not (a body that has not moved, with nothing solid changed, is now skipped). Checked two ways: 10,800
  updates from four fights were the same text, byte for byte, as the old code's; and eight fights of 150 seconds
  each, run in the old and the new simulation side by side, had every body in the same place on all 72,000 steps.
  The runbook's older figures (2.9 ms at 24 players) were measured in 1.86; the game has grown since.
- **The server can measure itself.** `MEASURE=1` in `game-server/deploy/server-settings.env`: after the next update
  the server runs the same measurement on its own machine for about a minute (lowest priority; nothing is changed)
  and prints the step times in the update's log, so `MAX_PLAYERS` can be set from the real machine, not a guess.
- **Trailers.** Filmed from the game itself, frame by frame on a stepped clock, and cut on the music's bars: a
  gameplay trailer (65 s), a boss reel and a class reel are on the game's page (`/about/`), with a 30-second teaser
  and a vertical one for phones beside them for YouTube and Instagram. Music by Scott Buckley (CC-BY 4.0), credited
  on the page and in `ASSETS.md`.
- **The Guide (H) has "This week":** the World Boss (strikes left today, your points), the Echo Gauntlet (your best
  this week) and the Rankings, one row each with a button, and a link to the wiki at the foot.
- The title screen's "Happening now" names the week's World Boss, and its "New" line no longer names what was new in
  2.14.

### The World Boss, Rankings, a wiki and a website, and a Gauntlet that can be won below level 100 (2.20.0)

Ko Ko, 22 December 2026, before a night's work: "players also want hireachy, so a ranking leaderboard feels necessary
and being able to inspect other players' power", "could also have guides and set up wiki", "can you also set up a
dedicated page? also https://stunnedgames.net/ is empty", "i like the maple's version of gear better overall anyways
including the way potential lines are dispalyed", "i am a little worried about not being able to accommodate many
players in our servers".

- **Rankings.** A new window (the Rankings button): every hero on the server world by Level or by Combat Power, for
  everyone or one class, twenty to a page, with your own place and a button to jump to it. A hero who is online has an
  Inspect button on its row. A hero is listed when the server world saves it; a suspended account is not listed. The
  first 50 are also on the website. A short lesson plays the first time (skippable).
- **A website beside the game**, written from the game's own data at every build, so it cannot go out of date:
  the game's own page (`/about/`), the studio's page (`/studio/`), the Rankings (`/rankings/`) and a **wiki**
  (`/wiki/`): Start here, all 12 subclasses with every skill and its icon, how boss fights work, the 15 regions, gear,
  and every system in one line. The story's own bosses are not named, and later bosses sit behind a fold. The title
  screen and Help link to it.
- **Gear tooltips, laid out as MapleStory's are** (the layout only; names, numbers and art are ours): stars in a row on
  top, the Potential's grade under the name, each stat as `INT : +64 (14 +36 +14)` (the piece itself, then its flames,
  then its upgrades, each in its own colour), and the Potential's three lines in a block of their own, which the
  tooltip did not show at all before.
- **The bottom bar fits a narrower window.** At 1280 wide its buttons ran off the right edge and the level badge off
  the left. It now shrinks by itself below 1380 wide, and follows the window as it is resized.
- **A server out of time lets nobody new in.** When the average step runs past 9 ms of its 16.7 (with at least 8
  players on), newcomers are told the server is busy and to try again in a minute; everyone inside keeps their frame
  rate, and a player reconnecting is always let back. `/health` says `busy` while it lasts (`BUSY_MS`, `BUSY_MIN`).
- **The World Boss** (at the Echo Ring in Haven, from level 30). Ko Ko chose it from a list of what to add ("Weekly
  world boss"). Each week the Ring remembers one boss greater than it ever was, the same for everyone. It is never
  beaten in one fight: a **strike** is two and a half minutes at your own level with five lives, and every bar you
  break is 100 points, whatever your level (a bar is fitted to what a hero of each level can do, so level 40 and level
  200 count alike). Three strikes a day count. Your week's points open three chests of your own (300, 900 and 1,800:
  starglass shards and prisms). On the server world everyone's points fill **one pool**; its goal is 1,200 for each
  player who has struck, so two friends can fell it and so can two hundred. When it is full, everyone who gave at
  least 100 points takes the felled chest. Playing alone, the pool is your own. Nothing is sold and nothing is a
  chance box. A lesson plays the first time (skippable).
- **The Echo Gauntlet can be won below level 100.** It opens at level 30, but its bosses' health had only ever been
  fitted at levels 100 and 170. Measured tonight with the bench's average player: at levels 30 to 80 the median floor
  was **not won in ten minutes**. Below 100 a floor's health is now its own (`G_LOW` in `sim/gauntlet.js`, fitted by
  `tools/glow.mjs`): the median floor takes 90 to 100 seconds at every level from 30 to 90, and none of the measured
  fights is lost. At level 100 and above nothing is changed.
- For checks and filming only (never on the live site): `game.realmMake` makes a Test Realm hero on any map.

### Stats that mean what they say: Auto Assign, the Corsair, and a scroll to start over (2.19.0)

Ko Ko, 22 December 2026, on finding that Auto Assign was not the best build: "maple also auto assigns to main stat, it
should be the only correct way. my account may have already invested points inefficiently, so could add some ways to
refund the points (maybe limited event item)"; and "gear should work like maple in terms of stat. a set should be
equal strength of all classes."

- **Auto Assign puts every point in your main stat.** It gave one point a level to the secondary, which made the
  button about 9% weaker at level 100 than placing everything in the main stat by hand (the main stat counts four
  times, the secondary once). Nothing placed by hand beats the button now. Your secondary stat comes from gear.
- **Heroes from before are brought over once, and lose nothing.** A build the old button made has its secondary
  points moved to the main stat as it loads, and is exactly as strong as before. A build placed by hand is left
  exactly as it is. Either way the hero is told once and finds an **AP Reset Scroll** in the pouch.
- **AP Reset Scroll:** every Ability Point back to place again, for no gold (Reset AP uses a scroll before it asks
  for gold). One for every hero from before; one a run from the festival's stall, 60 lanterns.
- **The Corsair is LUK and DEX, like the other rogues.** It was DEX and STR while wearing rogue gear, whose stats are
  LUK and DEX: the LUK did nothing for it and it found no STR anywhere, so its gear's stats were worth 0.54 where
  everyone else's were worth 0.89 (level 100). A set is now worth the same to all twelve subclasses. A Corsair's
  points move to LUK as it loads. Its attack rises by about a quarter and the ledger takes the same off its skills,
  so it deals what it did; what changes is that every gear upgrade now gives it as much as it gives anyone.
- For the other eleven subclasses an auto-assigned hero's attack is unchanged to the last digit (measured at levels
  30, 100 and 200): gear's stats and the Sigils' keep the measure they were sized against.
- A hero who had already put everything in the main stat by hand was about 9% above the line the game is balanced
  on, and is now on it: the one case that is weaker than yesterday.

### Open to everyone (2.18.4)

Ko Ko, 22 December 2026: "it's weird that the random players will need the server password to play", and, asked when:
"you can open it if you think its ready".

- **The server world no longer asks for a passcode.** Anyone who signs in with Steam, Google or Discord can play
  (`AFTERWISH_PUBLIC=1` in `game-server/deploy/server-settings.env`; `0` there closes it again).
- Why now: everything the game itself needs is in place (the chat filter, Mute and Report with the automatic mute, the
  owner's commands, suspensions that delete nothing, the Rules and Privacy pages, backups). What is not: Cloudflare in
  front of the server, which is under way (DNSSEC was turned off today; the nameservers move once that has spread).
  Until then the risk is the server being knocked offline for a while, not anyone's heroes.

### The owner's account, and the Cloudflare lock from the repository (2.18.3)

- The owner's account id is set (`server-settings.env`), so `/reports`, `/mute`, `/ban` and `/stats` work for Ko Ko.
- `CLOUDFLARE_LOCK=play.stunnedgames.net` in the same file makes each update lock the web ports to Cloudflare's
  addresses, with the lock script's own checks: no signing in to the server for that step either. It waits up to half
  a minute for the game to answer again before deciding the lock worked.

### No passcode anywhere on a public server, and a switch the owner can flip from GitHub (2.18.2)

Ko Ko, 22 December 2026: "it's weird that the random players will need the server password to play, can we fix this".

- **The Log in card no longer asks for a passcode when the server is open to everyone.** 2.18.0's switch took the
  passcode off the online window only: the title screen's Log in card, Play online, and coming back after an update
  still stopped anyone without one. All of them now ask the server first.
- **Opening the server is one line in the repository.** `game-server/deploy/server-settings.env` holds three settings
  with nothing secret in them (public or not, the owner's account id, the player limit); the next update of the
  server writes them into its own settings and restarts. No signing in to the server. Only those three names are
  ever written, each only with a value of the right shape. It ships empty: nothing changes until the owner says so.

### A second home for the players' data, and a contact address (2.18.1)

Ko Ko, 22 December 2026: "i like the idea of redundant data bases to add a layer of protection for users' data".

- **A daily copy to Google Drive.** Every copy of the players' data lived with one company (the server's disk, and
  that company's backups of it). A fresh copy of the accounts and heroes now also goes to the studio's Google Drive
  every day, kept 90 days and never fewer than the newest 30. Each upload is checked in Drive's own listing before
  anything old is removed, so a server that stops sending never empties its archive. One command sets it up
  (`game-server/deploy/offsite-setup.sh`; the runbook's 4f has the steps); the sign-in is the owner's and stays on
  the server.
- **`/health` shows it**: `"offsite":{"ok":true,"hours":7,"copies":31}`, hours since the last good copy, so it can be
  checked from a phone.
- **The Rules and Privacy pages have a contact address**, and the Privacy page says the daily copy exists.
- The runbook's older note on copying feedback pictures to Drive is corrected (rclone's shared Google client stopped
  working in 2026; the setup script asks for your own).

### Ready to open, built to run by itself, and no boss that falls in seconds (2.18.0)

Ko Ko, 22 December 2026: "do whatever you think will bring the most fun but also not eat content too quickly", "can
you fix all the publishing issues for me automatically?", and then: "this game is only fun to grind if it is live
service but i plan to going on a hiatus until i finish my 2nd sem in uni ... i will be stopping development mostly".
So this release does three things: everything a public server needs that lives in the code, a game that keeps
turning with nobody releasing it, and the last bosses that could be ended in one opening.

**The game runs by itself**
- **Lantern Nights.** The festival comes back by the calendar: the first ten days of every month from February 2027,
  its stall four days more. The same bar, jobs, lanterns and stall; each month is an event of its own, so the stall's
  limits start again, keepsakes bought once stay bought, and lanterns left over are kept. Frostlight ends on 5 January
  as planned. (Without this, nothing would have happened after it until the next release; and the stall's Bag
  Expansion Tokens were always meant to take several events.) Snow falls only in winter's runs.
- The runbook has a page for a break from development (`docs/ops/server-runbook.md`, 4e): what turns by itself, the
  five-minute check once a month, what to do if the server goes down.
- The whole test suite was run a second time with the clock set to 12 March 2027, so a check that passes today only
  because of the date is found now and not during the break.

**Ready to open to everyone (the switch stays off)**
- **Chat filter**, on the server: listed words are starred out, links removed, the same line a third time in half a
  minute dropped. Five filtered lines in an hour close the chat to that player for ten minutes. Hero names and the
  name shown in Haven keep the same list.
- **Mute and Report** on every player's card (click a player). Mute hides them for you. Report tells the owner, with
  the last lines that player said; three different accounts reporting the same one within a day mute it for a day, at
  once. A short guide plays the first time you open a card.
- **The owner's commands**, typed in chat: `/reports`, `/mute`, `/unmute`, `/kick`, `/ban`, `/unban`, `/stats`, `/say`
  (and `/myid` for anyone). A suspension deletes nothing, and says so to the player with the date it ends.
- **`/stats`**: how many accounts came back after a day, a week and a month. The number a soft launch is judged by.
- **Rules** and **What we keep about you** pages, linked from the title screen and the online window.
- **`AFTERWISH_PUBLIC=1`**: no passcode asked (only when sign-in is required). Off until the owner sets it.
- **Cloudflare:** `game-server/deploy/cloudflare-lock.sh` locks the web ports to Cloudflare's addresses after the DNS
  move, checks itself, and undoes itself if the game stops answering. Before, the server believed a visitor-address
  header anyone could send; it is believed now only once that lock is on.
- **itch.io:** the page's text, a cover, three screenshots and the steps are in `docs/publish/`; "Upload to itch.io"
  on the Actions tab builds the Windows app and uploads it (only when run by hand, and only once the owner has added
  the key).
- What is left needs the owner's own accounts: the runbook's section 4 lists the five steps in order.

**No boss falls in seconds**
- **The Sharpshooter's Sky Lance** was 62% of everything she dealt in three minutes, in one cast two seconds into a
  fight: ten of Lacuna's twelve bosses fell to her in 2 to 8 seconds. It keeps two fifths of that; her kit deals the
  same in all (the ledger is fitted again), with the rest in her arrows and her dragon. On Lacuna's bosses she now
  takes 56 to 247 seconds where the middle of six subclasses takes 99 to 206.
- **The Frostbinder's Absolute Cold** and **the Corsair's burst skill** the same way: one cast was 38% and 57% of the
  first Granted's health. The Frostbinder ended each of the four Granted in 4 to 7 seconds; now about 40 in most
  fights. The Corsair's 4 and 8 seconds on two of Lacuna's bosses are 66 and 80.
- **The 5th Job is the same share of every subclass's fight**: about 14% of two minutes. The kits had moved under the old
  numbers, so it was 37% of a Sharpshooter's two minutes and 4% of a Windrunner's. Windrunner, Assassin, Grovekeeper,
  Samurai, Pyromancer and Leymage gain; Sharpshooter, Frostbinder, Corsair, Bulwark and Shadowdancer give some back,
  and get it in the rest of their kit.
- **Nightmare Essence** is measured against a fixed yardstick again (it had moved with the Zenith's new strength in
  2.17.0, which would have changed what a Board record means).
- Not changed, and why: **early levels are not slowed.** A bot reaches level 98 in just under two hours, but quests
  carry 54% of those levels, so asking more EXP a level would only add grinding between quests.
- Still open: one Frostbinder fight in four against the first and third Granted still ends in 5 seconds, the Corsair
  can still end the third in 7, the Bulwark ends four of Lacuna's bosses in 30, and the Samurai takes about twice as
  long as the middle everywhere.

### The climb in a new order, a model for everyone, a calmer start (2.17.0)

- **Lacuna comes before Caelum.** Lacuna (Chapter 2) is the climb from 176 to 200 now: Act I 176 to 183, Act II to 189,
  Act III to 194, Act IV to 200, its people and bosses as strong as their level, for the gear a hero has by then. It
  was all level 200 and asked for Eternal gear by Act IV. Caelum is the endgame: all four maps at level 200, the Granted
  within reach of Immortal +10 (56 fights won of 64 by an average player's bot with no Eternal piece).
- **The story follows.** After the Deep, Wren names the Granted and puts them off, and sends you through the crack. You
  come back from Lacuna with a question nobody has answered, and climb the sky last. The crack opens once the Stillness
  has fallen (it was all four Granted); the Sky Road asks level 198 (it was 180).
- **Nobody loses anything.** Quests done stay done. A hero who already had The Sky Road keeps the gate it had. What is
  up there is level 200 now, so a hero under 198 will want Lacuna's levels first.
- **Quests past level 100 pay.** A quest's EXP was measured against level 99's bar however high you were, so one at 150
  paid a sixth of its share. It is measured at your level now. Lacuna's and the Deep's story quests, which paid none,
  pay too.
- **Milestones to 200.** A gift at every tenth level from 110 to 200 (they stopped at 100): Ancient gear for your
  weakest slot, an Immortal at 150 and from 180, Recasting Sand, gold, an Anvil Ward at 150 and 200, a title at 200. A
  hero already past some of them is given their Sand, gold and Wards once.
- **Everyone has a model.** Fifty-one people stood as hand-built figures: three in Haven, sixteen out on the roads and
  the four of each Far Lands town. Each now wears a body the game already had (the towns' people, the villagers, and
  thirteen retired models back from the archive), in colours of their own, with a portrait in the talk panel. No new
  models were bought or downloaded.
- **A calmer start.** No Wishthief, travelling merchant, named Rare or world event on the first two maps (they begin at
  the Fen, level 10). The festival starts for a hero at level 10. The HUD's buttons arrive one at a time: Ex Voto at 5,
  emotes and the Cash Shop at 10, the Auction House at 30, each said once. Kindled gear waits until the opening is over.
- The Unwoven's burst is gentler, and Lacuna's people hit a fifth softer than they did at 200.

### Boss phases, Kindled gear, Slip and Find your main (2.16.8)

- **Boss health bars, one a phase.** A boss with phases (the Unmade: three; a boss with a mechanic: two) shows one bar
  a phase, with pills for the phases. When a bar falls under 20% the boss stops for 4 s to change, says a line, and the
  next bar starts. Break that 20% before the change ends and the phase is skipped ("Phase skipped!", in gold). The bar
  is nicer to watch: a pale chunk trails each hit and then drains away, a mark shows 20%, the bar shakes when hit and
  shows its percentage, and the screen's edges darken during a change. Between phases, the boss's line is typed out
  as dialogue.
- **Kindled gear (Burning).** A hero made in a Burning window wears a Kindled set (weapon, helm, chest, boots, ring),
  forged again at its level each time it levels: Rare, then Epic from 30, Mythic from 60, Ancient from 100, at +5 from
  20 and +7 from 100. It can't be traded, stored or auctioned, and scraps for nothing. It fades at level 150 when the
  Burning ends, and the best of the bag goes on in its place (a warning comes 10 levels ahead). There's a short,
  skippable guide.
- **The gear players have, measured.** A simulated playtest (the journey bot playing a new hero by the quest tracker,
  to level 98) wore gear 10 to 25 levels behind its own: Epic to Ancient from about 60, at +5 from about 20. At 98
  that was about 8% under what the balance expects, and above it at 60. The Test Realm's "Like a player" gear now
  matches it (it was about 40% short).
- **Assassins: Slip.** For 0.45 s after a dash, Phantom or Shadow Swap, blows and missiles pass through them. Measured
  on the Gauntlet at level 100: floors cleared went from 1 in 6 to 2 to 5 in 6.
- **The Caelum's Granted can be beaten without Eternal gear.** Their hits are a third as hard, and their health was
  set again from fights at level 200 in Immortal +10: 19 of 24 won, in 30 s to 3 minutes.
- **Eternal Fragments and Essence are bound to their hero.** They can't be traded, sold, stored or passed to another
  hero, even one of your own (they never could be; the Auction now refuses them by name, and it's in their
  description).
- **The Windrunner's Tailwind Trail** (was Tailwind Road): a 6 m gust-dash that hits along its path, then a trail of
  wind follows him for 8 s. Keep moving and his hits are stronger. It no longer leaves a fixed strip of ground.
- **Find your main.** On the creation page, "Not sure? Find your main": four plain questions, then the path that fits
  and a runner-up, with their ratings, a button to choose it and one to try it at level 60 in the Test Realm. Every
  path is someone's match, and how close you like to fight always counts most.
- Boss rooms on open maps keep their door shut while a hurt boss is near, as closed rooms do.

### The Gauntlet's tutorial (2.16.7)

- Its guide now tells of Echo Depth (choosing a depth, what opens it) and that the door stays shut while you choose a
  boon.

### The Gauntlet's door between floors (2.16.6)

- **Fixed: the Gauntlet's door ended runs by accident.** A floor's boss that fell by the door left its heroes there,
  reading the three boons, and after 0.9 s of standing the door took them home: run over. Between floors (the boons,
  the rest) the door is shut now; during a floor it asks 3 s, as a boss's room does. Measured with whole runs of
  every subclass: before, 2 of 24 deep runs ended that way; now none.
- Fixed: a swing whose target died before it landed never finished, and a hero "still swinging" was never still enough
  for a door to take them (they had to step off and on).
- A run that ended out of lives while being carried home was called "left the run": it says out of lives now.
- Measured, whole Gauntlet runs as the average player (all six floors, boons, lives): depth 1 is cleared by every
  subclass (11 min at level 100, 6 at 170); depth 5 by 7 of 12 at level 100; depth 10 by 3 of 12 at level 170.

### Merging an account that is in the game (2.16.5)

- Fixed: merging two accounts while one of them was in the game. The game saves its hero as it signs it out, but the
  merge had already decided which heroes to bring over, so a hero saved only then (one made in that session) stayed on
  the merged-from account's kept file instead of coming over. The merge now decides after the sign-out. A check covers
  it.

### Every boss room checked (2.16.4)

- **A check of every boss room** (`test/bossrooms.test.mjs`, in `npm test`): each of the twelve subclasses against
  each of the 23 bosses with a fitted fight, as the average player. Each fight must end with the boss down or the
  hero's lives spent, never stuck at the time limit and never with the hero walked out alive (it catches the door bug
  fixed in 2.16.1). Over three seeds: about 98% won, the rest out of lives, nothing stuck.
- **Two friends in the Gauntlet, online**: a server check of a party's run (one copy, the boss scaled for two, a boon
  for each, both records kept).
- The Rootmother's Gauntlet floor ran 115 s after the door fix (the target is 75): her health there set to match.
  Every other Gauntlet boss measured again: within its target.
- `tools/bossttk.mjs`: `--check` (one measuring pass) and `CAST=1` (with cast times, as the game plays: about the
  same lengths). Its Gauntlet fit could not run after 2.16.2: fixed.

### Test Realm: Echo Depth (2.16.3)

- **Try what's new: Echo Depth.** A level-120 Frostbinder who has cleared depth 4 goes straight into this week's
  Gauntlet at depth 5 (three modifiers, bosses 60% tougher). Walk out to see the depth picker at the Echo Ring.

### Echo Depth (2.16.2)

- **The Echo Gauntlet goes deeper.** Clearing all six opens the next depth, down to 10, and you pick which to enter in
  the Gauntlet's window. Each depth below the first: bosses 15% tougher and 8% fiercer, shards a quarter more; at
  depths 3, 6 and 9 another modifier joins the week's two (the same for everyone that week). The weekly board ranks
  depth first, then floors, then time. A hero who already cleared all six has depth 2 open. Title: Deep Echo (all six
  at depth 5 or deeper).
- Fixed: offline, walking into the Gauntlet again after leaving it took up the old run (its floor, its boss). Each
  entry is a run of its own.
- **Test Realm gear: "As the balance is fitted"**, a full set at the gear the balance assumes for that level (Rare at
  60, Epic +5 at 100, Legendary +5 at 150). The Bossing 2.0 and Gauntlet entries use it, so they show the fights as
  fitted. With the realm's "like a player" gear (random drops, no enhancement) the same bosses take 1.3 to 3 times as
  long: which is closer to real players is Ko Ko's call (docs/design/bossing-2.md).

### A boss's door holds mid-fight, and what knocked you out (2.16.1)

- **Fixed: walking out of a boss fight by accident.** A boss that fought by its room's door (the Mycelord did) could
  take a hero out of the room, alive, the boss at half: standing on the door for 0.9 s while waiting out a wind-up was
  enough. In a boss's room with its boss hurt, the door now waits while you are in the fight (struck or struck at in
  the last 3 s) and asks 3 s of standing otherwise. Before the fight, doors work as before.
- A boss's wards and its circle of light are placed clear of the doors.
- **What knocked you out**: falling in a boss's room shows its last blows for a few seconds: who, what it looked like
  (a red circle, a parryable cone, its mechanic), how hard, and a word on reading it next time (roll out of red ones;
  parry a parryable one; read the line under its health).
- Every boss's fight length measured again after the fix (`node tools/bossttk.mjs --check`): all within their
  targets.

### Bossing 2.0, the Echo Gauntlet, and every subclass evened (2.16.0)

- **Every boss with a room of its own** (the road, the Far Lands, the Deep, the Boss Hall):
  - **Five lives a try.** A fall costs one: up again by the door in 3 s, the boss keeping what it lost. Hearts by its
    name show how many are left.
  - **The Break.** A bar under its health that your blows fill, a parry far more. Full: Broken for 6 s, down and taking
    30% more. Each Break needs a little more. Gold shards and a ring show it.
  - **A signature mechanic**, at 75% and 35% health, named and explained under its health as it happens: **wards** to
    break (it takes a quarter while one stands; all broken, it is Broken), a **circle of light** to reach before the dark
    lands (60% of your health outside it), or a **great blow** it gathers for 6 s (hurt it enough and it is Broken;
    otherwise 55% of everyone's health, and it hits harder after).
  - **A second phase** at half health: its own line, 10% more damage.
  - **A title card** as its room opens, and **a result** when it falls: time, first clear or new best, lives used,
    Breaks, parries, heavy blows taken, your skills' shares, and a grade S to D for how cleanly you fought (never gear).
  - **Your records** in the Boss Hall window: best time and grade on every boss. Titles: Untouched (an S), Flawless
    (S on 10 bosses).
- **Boss fight lengths, measured and set.** Measured with an average player of the boss's level in the gear such a
  player usually has, bosses ran from under a second (the Boss Hall's dailies, the Herald) to over ten minutes. Each is
  set now (`BOSS_TUNE`, fitted by `node tools/bossttk.mjs --fit`): the road's 2 minutes, the Far Lands' 2.5, the
  Deep's 3, the Boss Hall's dailies 2.5 and weeklies 6 (MapleStory's lengths, as the Boss Hall's notes asked).
- **The Echo Gauntlet** replaces the Echo Ring's waves (the Ring's stones in Haven): six bosses a week, the same for
  everyone, one after another at your own level, each a little tougher; two of the week's modifiers on all of them;
  after each floor, one boon of three for the run; five lives for the run, thirty minutes; starglass shards by the
  floor; your best this week on the server's board by subclass. Title: Echo-Breaker (all six).
- **Every subclass evened** (`src/sim/ledger.js`, `node tools/ledger.mjs`, `docs/ledger.md`): measured on the boss bench
  as an average player at levels 30, 60, 100, 150 and 200, the subclasses ran from a third to three times the middle
  (the Assassin far above, the Grovekeeper and Corsair well below). One factor per subclass per level now brings each to
  the middle; `test/ledger.test.mjs` fails the day a change tips one out of its band. Nobody's skills changed shape.
- **The Berserker's Bloodletter** costs its health a press shared over how often Q comes back (with Q free he bled out
  on his own Q: 11% of his health a second).
- **Accounts**: a Steam account with heroes of its own can now be merged with a Google or Discord account that has
  heroes too (and the other way): the website shows what will happen, every hero is kept (a second hero of a subclass
  you already have gets a slot of its own), gold, tokens, prizes, dragons and storage are added together, two
  Wishkeeps keep the further one (the other kept safe), and nothing is deleted (the merged-from account is set aside).
- **The day's Boss Bounty**: one boss a day for your level band, named in the Boss Hall window and on its title card.
  Beat it with grade A or better for 3 starglass shards and gold, once a day.
- **The Gauntlet's end card**: floors cleared, each boss and its time, the boons you took, shards and your bests.
- **Fixed: Boss Hall runs online.** The server moves a hero to a fresh copy of the world for a boss's room, and the
  run (which boss, which difficulty, the thirty minutes) did not go with them: online, a Boss Hall fight had no time
  limit, no difficulty and paid nothing. It goes with them now, the clock counted on the new copy; so do an Echo
  Gauntlet run and your lives. A server check covers both.
- **The damage audit** (`node tools/dmgaudit.mjs`, `docs/damage-audit.md`, part of `npm test`): every blow each
  subclass lands on a real boss at four levels, checked: a number above zero, under half the boss's health, not far
  past its skill's usual blow, no one skill over 90% of the damage. A planted 40x blow is caught. All twelve pass.
- **Test Realm**: Bossing 2.0 at the Warden, the Mycelord and the Unmade; the Echo Gauntlet; Q lunges in.

### One Google account, one Steam account (2.15.7)

- A Google (or Discord) sign-in and a Steam account, once on the same Afterwish account, are paired for good: removing
  one and adding a different one later is refused, on either side, with a message saying so. Pairs already on
  accounts are recorded when the server starts. Nothing else about signing in changes.

### Q lunges in (2.15.6)

- A melee Q pressed at an enemy up to 4 m beyond its reach lunges you in (a quick dash), and the Q goes off where you
  land, at that enemy. Nothing is spent until the Q itself goes off; never through a rock or a wall. A Q that already
  reaches 6 m or more (the Bulwark's cleave, the Assassin's Shadowstrike) and one that moves you already (Iai Slash)
  are left as they are. The Q tooltip says so, and a one-step tutorial plays the first time you lunge.
- Measured with the farm bot pressing from lunge range (2 minutes, 3 seeds, levels 40 / 75): the Berserker went from
  39 / 53 kills a minute to 59 / 66.

### Free Q for everyone (2.15.5)

- Q comes back in 0.35 s at most, for every hero everywhere (it was the Test Realm's "Q free"). Its tooltips say so.
- A hero chasing a target goes round trees and rocks on a path instead of standing wedged against them. Melee heroes
  stood still half the time with an enemy a few metres off.
- A foe launched by a Falling Slam (or any launch) rests on the ground 3 s before it can be launched again (was 1 s).
  With Q free a pack was kept helpless in the air two thirds of the time, spread out and never walking into the cut.
- Measured (bot farm, 2 minutes, 3 seeds, kills a minute at levels 40 / 75): Sharpshooter 76 / 96, Assassin 87 / 78,
  Frostbinder 82 / 84, Ley Mage 78 / 74, Corsair 76 / 72, Shadowdancer 62 / 66, Windrunner 56 / 66, Grovekeeper 60 / 66,
  Samurai 55 / 57, Pyromancer 49 / 61, Berserker 39 / 53, Bulwark 27 / 30. In packs placed next to the hero every
  melee subclass clears as fast as the Sharpshooter or faster (2.0 to 3.2 s for 8 foes against her 3.8 to 4.7): the gap
  is reach, not damage. More damage moved the slow ones very little (and the Bulwark up or down at random), so none was
  added; see the release message for the choices.
- Bosses fall a little sooner with Q free (Old Mossback to a level 9 Mage in Epic gear: 9 s; the check's floor is 8 s).

### Ko Ko's 21 December list, first batch (2.15.4)

**Playing**
- The world waits behind the loading screen: no auto-attack killing things before you can see the map.
- Divine Providence holds you fully still while you read (a walk already set and auto-attack stop too); a step that
  asks you to do something lets you move. It works in town too (no light there). Tabbing out to the pause menu hides
  the tutorial and brings it back as it was.
- Tutorials have a **Back** button; going back reopens the window that step was on, and a step gone back to is read,
  not redone. Two-skill tutorials are one per skill now (Tripline, Bank Shot, Earthsplitter, Flail Swing, Pickpocket,
  Shadow Swap).
- Drink for me is a box at the top of the Use tab in your Inventory (it was in Settings).
- Collection foes with a great health pool (the Berserker's Challenger beasts), Rares and elites show a boss's bar
  while you fight them, in bars for the big ones.

**Berserker**
- No life steal: Rend (W) leaves an Open Wound, and blows on a wound have a chance to mend 4% of your health (35% of
  blows under Crimson Oath, 20% without). Whirlwind (A) drags wounded enemies in a little each beat (it pulled them all
  at once). Earthsplitter (R) makes you 15% faster (it slowed you). Flail Swing (S) says "press again to throw".
- Crimson Fiend's Hellcleave is three blows, each wider, each its own swing (it was one huge cleave every press).
- Hero skill animations no longer carry the body off its ground ring.

**Bulwark**: Shield Toss's mark is "Staggered". Rebound (Q's Awakening) comes back over the same ground in front of
her (it went behind). Whirlwind winds up at full pace.

**Samurai**: Quiet Sheath is on F (Sheathed Cut is gone). Z is new: **Hundred Moons**, every minute: you vanish while
crescents cross everything within 9 m eight times, then it is stunned and your wounds open. Waiting Blade leaves the
Afterimage now. The duel collection clears the ground round you while you stand before the master, and its clock no
longer stops for good during a world event. Severance (the Samurai's skill pair) is gone: Quiet Sheath is his pair.

**Sharpshooter**: Bank Shot finds the rebound round a rock or tree for you when the enemy by your cursor is blocked.
Steady Breath comes every 12 seconds (30) and its empower goes to the next skill you press that is not Ricochet or your
roll, as its text says (it went to Ricochet), and that skill always crits. Skyfall lands sooner, pins its bullseye and
breaks into a rain of six arrows. Long Draw lets you walk at three quarters pace (it was under half).

**Looks**: a small eye over your name in the brush (shut while hidden, open and amber once you are spotted), and the
hero drawn faint and cool-tinted. New loot chests (KayKit, CC0). Combo orbs are cut gems of light with the combo's
number over them. A wild wyrm's arrival: its shadow grows where it will land and its wingbeats blow dust out (no more
circling oval).

**Sounds**: every hit is a recorded impact (Kenney, CC0), each class its own (steel, an arrow into wood, a blade,
glass for magic), heavy takes for crits; the white-noise "brush" is gone. New class-pick accents, a brighter level-up
and Divine Providence's own sound.

**Maps**: roads drawn as roads, the ways to the next region as signposts, and a note on a region's page while its
town is still to be found.

### Test Realm: what to try stays on screen (2.15.3)

- Going in from a Test Realm entry, its note (what to try) stays at the top left while you play, under the bar. The ×
  hides it; **What to try** on the bar brings it back. Continuing a kept test hero shows its entry's note again.

### Each collection arrives its own way; Inferno burns (2.15.2)

- **A collection find arrives in its subclass's own style**: a summoning circle in its colours, its theme gathering
  in it (embers, petals, snow, smoke, falling starglass, gold glints...) and its own burst as it comes (cracked ground,
  a dome of light, two cuts, ice, a sigil...). It was the same closing ring for everyone. The circles are Kenney's
  Particle Pack (CC0). The Sharpshooter's wyrms keep their own landing.
- **The Crimson Fiend's Inferno** is a whirl of fire that runs with you: a burning ring at its edge, flames streaming
  round and up, embers flung off. It was one ring as it began.
- **docs/design/class-animations.md** lists every animation and effect a new class needs, its collection's arrival
  included.

### Maps: bigger, right-click to zoom out, every hunting map shown (2.15.2)

- **The world map (M) and the Waygate's map** fill most of the screen now, with bigger dots, names and medallions.
- **Right-click on the map zooms out**: from a region to Votum (or from the Far Lands back to the road); on Votum it
  closes the map.
- **Every hunting map is shown**, with its name and levels, found or not.
- **The Waygate and the waystones reach every hunting map of a region whose town you have walked into**, walked to
  before or not. Story gates, boss rooms, the Deep and Caelum keep their own ways in.
- **The minimap** is bigger (190 px, was 150) and a click on it opens the map.

### The brush, and a portal fix (2.15.2)

- **Hidden in the brush**, you are drawn see-through and in front of the leaves, with a closed eye over your head.
- **Brush in each land's colours**: lands without a bush of their own had an olive one everywhere; each now has its
  own (straw-dry in Warden's Keep, snow-laden in the cold, charred by the volcano). Same mound shape, so it still
  reads as a place to hide.
- **A brush tutorial** plays the first time you step in (it was a one-line hint).
- **Portals**: a recoil that slid you onto a portal disarmed it until you stepped off; standing still on it now arms
  it again after a second and a half (the journey bot stood on the Fen's portal for good).

### Skill pairs: one per subclass (2.15.2)

One skill marks what it strikes (a ring in the subclass's colour for 6 seconds); another does something new to a
marked enemy and spends the mark. Bosses take the damage but are never stunned, thrown or lifted. Each skill's
tooltip names its pair; a short tutorial plays the first time a mark is laid; each has a Test Realm entry.

| Subclass | First | Then | What happens |
|---|---|---|---|
| Berserker | Rend (W) | Whirlwind (A) | **Tear Open**: Rend leaves an Open Wound; Whirlwind tears each one open (60% harder), drags it in to you and heals you 2% of your health for each. |
| Bulwark | Shield Toss (D) | Shield Bash (W) | **Ram**: Shield Toss dents what it strikes; Shield Bash on a dented enemy throws it 5 m (50% harder, stunned 1.4 s), and whatever it is thrown into is stunned too. |
| Samurai | Flash Draw (W) | Sheathed Cut (F) | **Severance**: Flash Draw leaves a line on what it cuts; Sheathed Cut on it is a sure crit, 40% harder, and the line opens again a moment later for 60% more. |
| Sharpshooter | Tripline (R) | Piercing Shot (W) | **Pinned**: Tripline trips what crosses it; Piercing Shot through a tripped enemy pins it to the ground (1.5 s, 60% harder) and comes back half its cooldown. |
| Windrunner | Crosswind (F) | Gale Arrow (W) | **Updraft**: Crosswind buffets what it strikes; Gale Arrow on a buffeted enemy throws it up into the air (40% harder) and the gust carries on to the two nearest. |
| Grovekeeper | Thorn Lash (W) | Heartwood (D) | **Overgrowth**: Thorn Lash leaves thorns; Heartwood roots a thorned enemy fast (1.6 s, 50% harder) and the thorns burst into everything within 3.5 m. |
| Assassin | Black Needle (W) | Death's Cross (Z) | **Venom Bloom**: Black Needle envenoms; Death's Cross on an envenomed enemy is 80% harder and the venom bursts into everything within 3 m. |
| Shadowdancer | Hanging Blades (D) | Twin Fangs (W) | **Cut the Cord**: Hanging Blades leaves a blade over what it strikes; Twin Fangs cuts the cord: it falls a moment later for 70% more, and they are slowed by half for 2 s. |
| Corsair | Boarding Hook (D) | Quick Draw (W) | **Point Blank**: Boarding Hook hooks what it catches; Quick Draw on a hooked enemy fires point blank (60% harder), blows it 3 m back, stuns it 0.8 s and comes back half the hook's cooldown. |
| Pyromancer | Ember Lance (W) | Backdraft (F) | **Flashover**: Ember Lance kindles what it strikes; Backdraft on a kindled enemy explodes: 80% of the blow to everything within 4 m. |
| Frostbinder | Rime Lance (W) | Deep Freeze (D) | **Flash Freeze**: Rime Lance chills; Deep Freeze on a chilled enemy freezes it solid at once (1.8 s, 50% harder) and shards fly into everything within 3 m. |
| Leymage | Ley Tether (F) | Ley Lance (W) | **Ley Arc**: Ley Tether ties what it strikes; Ley Lance on a tethered enemy arcs on to the three nearest (60% each) and gives back half its mana. |

### Combo and EXP orbs (2.15.2)

- Each kill within 10 seconds of the last adds to your **combo**, counted at the right of the screen with a bar
  to the next 50. Bosses don't count, and the combo waits while a tutorial is read.
- Every 50th kill drops an **EXP orb** where it fell, worth that kill's EXP five times over. It turns violet from
  300 (8 times), red from 800 (12 times) and gold from 2000 (18 times). Walk over it (or let your companion fetch
  it) within 25 seconds; it flies into you.
- A short tutorial plays the first time an orb falls. Test Realm: "Combo and EXP orbs".

### Skills reworked: aim, Long Draw, Last Rites, Crimson Oath, the Sharpshooter (2.15.1)

- **Skills you place aim by hand by default**: Tripline, Bank Shot, Wyrm Snare, Seedfall, Sunwall, Mirror Ice,
  Turning Wind, Tailwind Road, Send Off, Crimson Rush, Hundred Blossoms, Shadow Swap and Eclipse Gate. Settings,
  "Aim skill-shots for me", lets you tick any of them back on.
- **Long Draw** (Sharpshooter, Z): while drawn it looses quick arrows at your cursor, five a second, following it
  as you turn; you can walk, slowly. Only Z again looses the great shot (or it goes by itself at 3.5 s).
- **Steady Breath** (A) looses a spotting flare: a blow round where you aim and a Wyrmmark on each enemy there.
  **Circling Wyrm** (D) pressed again dives: a burst on what it circles, a pin, and 40% of its wait back.
- **Last Rites** (Rogue, T): harder the more health the enemy has lost, and a kill leaps you on by yourself to the
  next enemy within 9 m, up to four more. Its wait is 28 s (was 40).
- **Crimson Oath** heals less: two fifths of a basic attack's damage (was half), at most 7% of your health a second.
  Ten levels over his head a Berserker mended 5.4 health bars a minute, now 3.4; on his own level he kills as fast.
- **A subclass's own skill on Z, X or C waits for its point.** At the 2nd Job your class's skills stay on their
  keys until you put a point into the subclass's (on the 2nd Job tab; one point learns it). Heroes who already have
  them keep them. And those skills now keep what the class's did (Lunge's throw into the air, Snap Shot's sure crit,
  Flying Dagger's mark) and strike 30% harder.
- Test Realm: two new entries for the Sharpshooter and Last Rites.

### Tutorials that wait for you, quests you can do (2.15.0)

- **Divine Providence.** When a tutorial starts out in the world, a light strikes the monsters near you away and
  holds you still and safe until it ends, so you can read. In a boss fight a tutorial waits instead, with a Start
  button for when you are ready.
- **Tutorials no longer vanish.** Close their window or change its tab and a tutorial waits on a small card ("open
  Inventory, Potential, to carry on") until you go back or press Skip. Hints and toasts hush while one plays.
- **No tutorial points at a button you cannot press**: the skill points tutorial lights the job tab that has points
  first. Every tutorial is on the Tutorials page, now also from the Guide (H).
- **Drink for me** stays off by default; the first time your health runs low (from level 8), a tutorial offers it.
- **Quests only when you can go there.** A quest whose map is still sealed (Stalkers in the Choir and the Glass
  Choir) is not offered until it opens; one already taken says which story quest opens its map.
- **Outgrown errands** (side quests 12 levels under you that lead nowhere and pay only experience and gold) lose
  their "!" and the guide's line; in talk they come last, faded.
- **Follow in the Guide** walks you there at once, says so ("Auto-walking to ... Esc stops it") the whole way, and
  opens the talk on arrival.
- **Test Realm**: what you have tried is folded away under "Tried already"; new entries come first, each with
  "Mark as tried". The old Echo Ring test is gone.

### The title's news brought up to date (2.14.30)

- The title screen's "Happening now" names the day's later additions too: the hits, swings and parries, the
  Whirlwind's pull, the Storied enemy's horn and the rain.

### A parry that clangs (2.14.29)

- **A parry** now has a recorded clang of metal on metal under its ring (brighter for a perfect one).
- **A blow the hero takes** lands with a low recorded thump.

### Knives and arrows you can hear (2.14.28)

- **Thrown blades** (the Rogue's kunai) have a recorded slice under their sound, and **shots** (arrows, lines and
  ricochets) a quick high swoosh.

### A Storied enemy arrives (2.14.27)

- **When a Storied enemy (a Rare) appears**, a low horn sounds and a gold banner names it, as MapleStory's elite
  monsters do. It was a click and a line in the feed. Settings can send it back to the feed ("A Storied enemy
  appearing", under the gold banner choices).

### Try the Whirlwind (2.14.26)

- **Test Realm:** a new entry sets up a level 40 Berserker to try Whirlwind's pull, the hit knocks and the swooshes.

### Skills that swoosh (2.14.25)

- **Sweeping blades** (Cleave and the other wide swings), **spins** and **dashes** have a recorded swoosh under their
  sound, pitched for each (low and wide for a sweep, two turns for a spin, quick for a dash).

### Hits you can feel (2.14.24)

- **Every blow lands with a short recorded knock** under the old synthesised snap (pitched a little each time, one at
  a time when a crowd is struck at once; a crit keeps its heavier thump). Magic keeps its own sound.
- Fixed: **the coins' clink and a struck monster's cry never played** (since 2.14.7 and 2.14.9). A sound cut short was
  told to stop before it had started, which the browser refuses.
- What's new keeps up to 40 releases (it was 24, and today's first, 2.14.0, would have dropped off).

### Gentler packs on the first maps (2.14.23)

- **Below level 20** (the Greenwood, the Fen, the Ridge's start), a pack's two followers are never a kind whose every
  blow is unparryable, such as the Fen's Stalkers with their charge and pounce; the leader stays as it was. A new
  Rogue who never parries or dodges, in common gear, was knocked out four times in nine minutes at the Fen; now three,
  and kills 28 to 38 a minute.

### Rain you can hear (2.14.22)

- **The storm maps** (the Stormspire Cliffs, Thunderhead Shelf, the Drowned Stair and the others with rain) now have
  the sound of rain under the music: Rain (loopable) by Ylmir, CC0, credited on the Credits page.

### Whirlwind draws them in (2.14.21)

- **The Berserker's Whirlwind** (and the Crimson Fiend's Inferno) pulls in what stands within 3 m of its edge, 0.9 m a
  beat, never closer than arm's length. Never a boss. Farming at 40 the Berserker killed 24 a minute where the middle of
  the twelve subclasses killed 41; now 34. At 62, 40 to the other Warriors' 44.

### Portals you can hear (2.14.20)

- **Going through a portal or the Waygate** has its sound: a slow rush and a bright chime.
- Bodies far off the screen pose every third frame (with the time saved up), as there are three times as many now.

### A pack's two strike softer (2.14.19)

- **The two beside a pack's lead strike for 70% and rest longer between blows** (the lead strikes in full). Measured
  with a hero who never parries or dodges: packs knocked a level 10 Rogue out at the Spitter Fen once or twice every
  three minutes (mostly Stalkers' pounces, which cannot be parried). With even a little parrying and dodging there are
  no knock-outs, and kills a minute are 2.4 times what they were without packs.

### Walk there through a crowd (2.14.18)

- **Walk there keeps going past a graze**: with packs on every map a walk was stopped by the first blow on the way. It
  stops now when you are in a real fight (struck three times, or under 60% health).

### What's new, in the game (2.14.17)

- **What's new**: the newest releases' notes in a page of their own, from the title screen and the pause menu (the
  title's button wears a dot while there are notes you have not opened). Made from these notes when the game is built.
- The title screen's "Happening now" says what 2.14 brought.

### The EXP bar's share; bosses sigh (2.14.16)

- **The EXP bar shows its share** too, as MapleStory's does ("184 / 41,685 EXP (0.44%)").
- **Bosses fall with a long sigh** (most of them are a wish given a shape), and the drowned court's people, pilgrims
  and the Answered cry as ghosts do; the Spindle Knight as a knight.

### The sea and the wind (2.14.15)

- **The sea** breaks under the music on the coasts, the lakes and the flooded ruins; **the wind** blows on the
  heights, the ice, the sands, the ash and the sky (CC0: jasinski's waves, IgnasD's wind, laid into loops).

### Drink for me (2.14.14)

- **Drink for me** (Settings, off until you turn it on): a health potion when health falls under 40% and a mana
  potion under 25% of mana, as a MapleStory pet drinks them, from your own potions and by the keys' own cooldowns.
  It rests a while when there is nothing left to drink.

### Butterflies (2.14.13)

- **Butterflies** over the day's woods, meadows and towns, flapping and wandering in loops (fewer on the lowest
  graphics setting).
- The Test Realm's bar fits on one line again with its new button.

### The end of a Boss Hall road (2.14.12)

- **Finishing a boss's road says so**: a banner names the boss now waiting in the Boss Hall.
- **A last word at the door**: the first time into its room after the road, whoever sent you says one line (Corra:
  "Tell her the ships are all in. She'll believe it from you.").

### Your own coins only (2.14.11)

- Online, a kill's coins fly only to the hero who made it (another player's gold was drawn flying to you too).

### Birds in town; Walk there said once (2.14.10)

- **Towns have birdsong** under their music, softer than the woods'.
- **Walk there is pointed out once**, the first time it shows after the first level (a line at the bottom of the screen).

### Gold you can see coming (2.14.9)

- **A kill's gold flies to you**: a few coins pop up out of the fallen, hang a moment, and fly into your hero with a
  light clink (CC0, artisticdude), as MapleStory's mesos are picked up. The gold was always added at once; now you
  see it come.
- The killing blow's white flash now fades over the throw (the fallen stayed pale while they sank).

### The line in town leads where you should train (2.14.8)

- **In a town with nothing to follow**, the guide's line (and Walk there) leads to the map that suits the hero's level
  (a level 170 hero in Haven was sent "On to Greenwood Trail", level 1, the only portal).
- **Walk there stops if the way goes round in a circle** (a map it already walked through on this walk), and says so.
- **The Glass Choir's two quests are Wren's** (they were Tomas's, who comes home once and then is gone: the line led
  to Haven for them, and from Haven, finding nobody, away again).

### Monsters flinch out loud; Wren's walk on a slow machine (2.14.7)

- **Struck monsters cry out** too, as MapleStory's do: the first moment of their kind's voice, higher and quieter, each
  at most every 0.6 s and one at a time across the field.
- Fixed: Wren's first scene in Haven, on a slow machine, started her lines with the hero still five metres off (the
  walk was timed by the clock, not the world). It waits for the hero now.
- Fixed three browser checks that had drifted from the game (the skill keys' letters, a story line over a window, a
  shot still playing out) and made a fourth wait for its scene. (test/ring-online.py still checks the Echo Ring,
  removed in 2.3.1: it can go when you agree.)

### Multi Kill (2.14.6)

- **Multi Kill**, as MapleStory's: fell three or more within a moment of each other (one sweep through a pack) and
  each past the second pays more EXP: +10% for the third, +20% the fourth, up to +50%. The count and the bonus show
  over the fight, with a chime that climbs.

### Walk there; packs in the Far Lands and the Deep (2.14.5)

- **Walk there**: a button beside the guide's line walks it for you, as MapleStory's auto-path: through portals, the
  Waygate and waystones, map after map, to whoever the quest wants (the conversation opens) or to where its work is.
  The keys wait while it walks (a banner says where to; Esc or the button stops it), and it stops if you are struck.
- **The Far Lands and the Deep come in packs** too (levels 100 to 180). No more downs in the farm runs at 110, 130 and
  150, and kills a minute two to three times what they were.
- **Packs pay a fairer share**: each of three is worth 45% of a lone one's EXP and gold (was 60%) and drops half as
  often, so a pack's minute pays about one and a half times a lone spot's (it was twice, and nearly two and a half
  in the Far Lands, which ran the climb ahead of the story), while the kills a minute stay doubled.

### Mixed packs; try a spammable Q (2.14.4)

- **Packs are mixed** now and then, as a MapleStory map's crowd is: each of a lead's two is its own kind half the time,
  else another of the map's kinds by its share (a Spitter behind two Husks, a Rime Caller among wolves). The same map
  is always laid out the same way.
- **The Test Realm's "Q free"** (Cooldowns): Q never waits (mana still paid) and the rest do, so a MapleStory-style
  main mobbing attack can be felt before deciding on it for real.

### Swords that swoosh; every guided walk holds the keys (2.14.3)

- **Swings and slams sound like it**: a recorded swoosh under each swing and the ground answering a slam (CC0,
  artisticdude and rubberduck), with the old synth sounds quieter beneath.
- **The fishing tutorial's walk to the water** now holds the keys the way the walks to people do (banner, Esc takes
  over, sent on again if it sticks).
- **The Test Realm** has tonight's three to try: packs and cries, the Boss Hall roads, and the Deep's side quests.

### Things to do in the Deep (2.14.2)

- **Twelve side quests from 158 to 185**, where there was one quest a Depth: Haven's people each want something from
  the bottom of the mountain. Bram wants to know who taught the Ashwalkers to swing like smiths; Ines wants any name
  the Drowned Court's glass still holds; Lark wants to know what the Undergrowth's spores are for; Wren would like to
  hear the Glass Choir once, and asks after the one Unnamed that kept its name. A hunt with a twist and a piece of
  writing to find, a Depth at a time, opening as the main story gets there; two more on the Sky Road.
- **Drops pop**: a fresh drop flies up out of the fallen, turning, and bounces where it lands.

### Footsteps and EXP as you earn it (2.14.1)

- **Your hero's footsteps**, quietly, at a walk or a run (Kenney's RPG Audio, CC0).
- **EXP as you earn it**: each kill's worth shows as a short line at the lower left ("+108 EXP (0.26%)"), as
  MapleStory says it, fading after a few seconds.
- Fixed: the "New tricks" line after choosing a subclass never showed (a second handler for the same event).

### Packs, monster cries, and a road to every Boss Hall boss (2.14.0)

- **Monsters come in packs** on the levelling maps (up to level 100): each spot holds three, a lead and two at its
  side, each a little lighter (75% health) and worth a little less (60% EXP). A skill that hits a crowd now has a crowd
  to hit. Measured over three minutes: kills a minute about doubled at levels 15 and 40, and EXP a minute with them.
  The lead is the one that can be an elite or a Rare, so a map has as many of those as before.
- **Every monster cries out as it falls**: its own kind of voice (beasts, ghosts, slimes, giants, bugs, stone, glass,
  little wisps), pitched for its size, never the same take twice running. Crits land with a thump.
- **The places sound like places**: birds and leaves in the woods, wind and drips underground, under the music.
- **Hits you can see**: each blow knocks the enemy back a hand's width and it springs back; the killing blow throws
  it away from you in a white flash.
- **A road to each Boss Hall boss**, as Zakum has its pre-quest: three quests from someone in the world who knows it
  (Corra in Brinemark for the Lantern Matron, Old Peck in Lampshaft for Old Grindstone, Ama in Ribcamp for Hollowmaw,
  Abbot Ren in Mistcup for Vaelmor, Suki in Mistcup for the Sablewing Matriarch, Sabine in Tarnish for the Hollow
  Crown). A sign to find, a hunt, and the boss's herald. The Boss Hall shows who to see. A hero who has beaten a boss
  already keeps it open.
- **Guided walks take you there**: when a tutorial walks you to someone, your keys wait until you arrive (a banner
  says where to; Esc takes over), and a walk caught on a corner sets off again by itself.
- **Last Rites** (Rogue) is ready again after a kill three times in a row; the fourth kill gives back 60% of its wait.

### Awakenings come with the jobs; your path, once (2.13.4)

- **Awakenings without feats** (Ko Ko: "annoying to meet the requirements"): Q's and W's Awakenings come with the 3rd
  Job (level 60), E's and your form's with the 4th (level 100), like the job upgrades. A hero who already earned one
  keeps it. The tooltip says which job brings it (what it becomes stays a surprise); the feat bars on the keys are gone.
- **Your path, chosen once**: a hero made for a path (the character creation's choice) is not asked again at the 2nd
  Job. The instructor makes you that path ("Become a Windrunner"); another path is still a Job Change Token away.
- **The pause menu's portrait** shows the Windrunner's face (the crop cut it off), and the Berserker's.
- **After a job advancement**, one short line names the new tricks (what each does is in the skill's tooltip).
- Fixed: Rebound (the Bulwark's Q Awakening) is a struck cone again, not a second cast (it turned the hero round and
  ate the Q string's step); a shield's blocked damage now counts toward the Bulwark's Reckoning.

### The Mage's spark and meteor, the Archer's cage and snap (2.13.3)

- **Spark Lance** (the Mage's W, and each subclass's lance): from the first enemy it strikes, a spark leaps to the two
  nearest it missed within 5 m, for 60%.
- **Meteor** (T) breaks where it lands into four burning fragments that roll outward 8 m, striking all they pass for 40%.
- **The Mage's job upgrades** (Flame Fan in every element, Threefold Sigil in every element): the fan's small fires
  creep toward the nearest enemy (Wildfire, 2nd Job), then the five tongues sweep there and back (Firestorm, 3rd Job).
  The sigil's eruption holds what it strikes for 1.5 seconds (Binding, 2nd Job), then the closed triangle stays 3
  seconds, pulsing (Living Glyph, 3rd Job).
- **Snap Shot** (the Archer's W): a sure crit on an enemy that cannot move: tripped by Tripline, stunned, pinned or in
  the air. Trip, then snap.
- **Arrow Storm** (T) stands a ring of arrows round itself: an enemy caught inside that tries to leave is tripped,
  struck and thrown back in.
- In the Test Realm: "The Mage's spark and meteor", "The Archer's cage and snap".

### The Rogue's marks and rips (2.13.2)

- **Flying Dagger** (W) marks what it strikes for 4 seconds: your next Q on it is a sure critical hit.
- **Fan of Knives** (A): the knives stay in what they hit. Press again within 3 seconds to rip them all back: each
  enemy holding one is struck again (60%) and dragged 2.5 m toward you.
- **Last Rites** (T): a kill readies it again at once (it gave back 60%): leap from one execution to the next.
- **Job upgrades**: Pickpocket's thrown blow cuts everything on its way (Sleight of Hand, 2nd Job), then bursts round
  the one it strikes (Shatter, 3rd Job). Shadow Swap lets you swap back home within 2 seconds (Swap Back, 2nd Job), then
  marks the enemy you traded places with: your next three blows on it are sure crits (Shadow Mark, 3rd Job).
- In the Test Realm: "The Rogue's marks and rips". Checks: `test/kits9.test.mjs`.

### Damage numbers, drawn (2.13.1)

- **New faces**: every hit's number is drawn MapleStory-style: a round heavy face, a thick dark outer edge, a light
  inner edge, a top-to-bottom gradient and a gloss. **Crits** have a face of their own (slanted, comic), are bigger,
  and carry a burst before the digits.
- **The colour says the kind of damage**: physical warm gold, magic violet-blue (the Mage), true white-pink (damage
  that ignores everything, such as a form's finale).
- Every damage skin has its own colours for the three kinds and its own crit; the Cash Shop shows a hit of each kind
  and a crit for each skin.
- The faces are Lilita One and Bangers (Google Fonts, SIL Open Font Licence, credited). Until they have loaded, the
  plain numbers stand in.

### The Warrior's weight: launch and juggle (2.13.0)

- **Launch**: what the Warrior hits hard leaves the ground. A launched enemy hangs in the air, helpless; every blow that
  lands on it keeps it up a little longer and lands 15% harder (up to 2.4 seconds from the launch); a heavy blow slams
  it down with a thud that strikes what is round it. Bosses, heavy foes and the dummy are never lifted. Its bar says
  "in the air".
- **Q's Falling Slam** (the third press) launches what it lands on; **Skyfall** (T) launches the whole pack.
- **Lunge** (W) is a thrust you go with (6.5 m): the first enemy it meets is carried to the end and thrown up.
- **Job upgrades**: Earthsplitter erupts again a moment later (Aftershock, 2nd Job), then its eruption launches
  (Upheaval, 3rd Job). Flail Swing draws the pack in while you swing (Gathering Swing, 2nd Job), then its throw bursts
  where it lands, launching what is there (Crash Landing, 3rd Job).
- In the Test Realm: "The Warrior's launch and juggle". Design: `docs/design/kits-9-warrior.md`.

### Bolder damage numbers, and damage skins (2.12.4)

- **Your hits read better**: heavy outlined numbers that pop in; crits bigger, gold and marked; a Q finisher's hit
  bigger still. Hits on one enemy in quick succession stack upward in a column instead of piling up.
- **Damage skins** in the Cash Shop, free for now: Afterwish (the default), Ember, Frostglass, Ink and Brush,
  Sugarloaf, Starlight and Arcade. Each shows a hit and a crit in its look; Use wears it at once. Only your own hits
  wear your skin; a look only, never power. Kept with the hero (`sim/dmgskins.js`).

### Job upgrades take the place of Evolutions (2.12.3)

- **No more picking**: Ko Ko found Evolutions confusing, and players would only look up the best pick. Now each Job
  Advancement gives a signature skill its next trick on its own, for good.
- **The Archer's**: Tripline learns Through and Into at the 2nd Job (one shot trips a whole line) and Snap Volley at the
  3rd (an arrow at every enemy it tripped). Bank Shot learns Splinters at the 2nd, Off the Armour at the 3rd (bosses
  become walls) and Echo Path at the 4th. The other classes get theirs as their skills are reworked.
- **You hear about it**: a banner and a line in the feed when a skill learns a trick. Its tooltip lists the tricks it
  has, and for the next one only says "At the 3rd Job: this skill learns a new trick" (no spoilers).
- The Evolutions window, its button, its tutorial and its nudges are gone. A 2.8 hero's picks stay in the save, unused.

### Upgrades by real power, short cooldowns in the Test Realm (2.12.2)

- **Is it an upgrade?** The green arrow, the Gear button's count, "Equip every upgrade" and the chests in town now decide
  by your hero's real power with the piece on (Combat Power, worked out by the rules themselves), not the gear score.
  The comparison in a tooltip shows that power change.
- **STR, DEX, INT and LUK** always counted in damage (an Archer's DEX is worth about an Attack a point at level 60), but
  the gear score counted every one of them alike for everyone: INT on an Archer's bow scored as much as its DEX. The
  score now counts them as your class uses them (main stat like Attack, secondary a quarter, the others nothing), and
  Boss Damage at half of Damage (it only works on bosses). A perfectly flamed bow is no longer passed over for one with
  stray stats.
- **Test Realm**: cooldowns Normal, Short (a quarter) or None, on the bar. The power panel says when the numbers are not
  a player's.
- **Walked to someone, the conversation opens**: the job advancement guide's walk to your instructor ends in their
  window, as a right-click does.

### The Test Realm, for testing as a player (2.12.0)

- **Test Realm** (on the title of a copy of the game: never the live site, never online): a test hero of any class,
  subclass and level 1 to 200, built the way a player of that level has one. The levels are earned one by one
  (milestones, points and caches as they come), the jobs of the level passed, the main story caught up, the skill
  points spent as Auto spends them, and the gear a player keeps from drops (or the balance tests' Uncommon set, or any
  rarity). It plays in the real world: real enemies, drops, EXP and tutorials (a new account's: every one comes again).
- **Kept apart**: its hero and account go to a store of their own, never the real heroes, the Hall of Echoes, the
  expedition camp or the server (the save is marked a test hero, which the server refuses anyway). Continue the same
  test hero next time to follow its progression.
- **A bar at the top**: EXP ×1, ×2, ×5 or ×10; Level +1 or +5 (earned, so milestones come); gear for my level; heal.
- **Power panel (F7)**: kills a minute, damage a second, damage taken, EXP an hour, time to the next level, falls, and
  every level reached with the play time it took and what that is for a player at ×1.
- **Try what's new**: a click sets up each recent addition at the level a player meets it, with what to look for.
  Each release that adds something to try adds a line (`src/ui/realm.js`; `test/realm.test.mjs` checks each one).
- How to test, all the tools in one place: `docs/ops/testing.md`.
- (2.12.1) **One double-click**: `Update and play Test Realm.bat` updates, builds and opens the Test Realm's page
  (`?realm` on the address; `?realm=magekit` and the like go straight in with a "Try what's new" set-up).

### The Mage's Threefold Sigil (2.11.0)

- **Threefold Sigil** (S) takes the Mage's ring's place (Cinder Sigil, Rime Sigil, Ley Sigil in each subclass's element): each press sets a sigil where you aim (within 9 m; it pulses where it lands), three within 6 seconds. A line joins the first two and strikes what crosses it; the third closes the triangle: everything inside erupts (with your element), and the edges burn for 3 seconds. Draw it round a pack. Three on one spot burst there. The reactions on S keep their effects (Ember Seal, Hard Frost, Seal Resonance).
- **Flail Swing** is quicker (0.8 s), and the enemy you swing is your weapon: your other blows pass it by until it is thrown, so the throw always comes.
- **The balance bot now presses second presses** (it never had: every recast comes while the skill waits), for the class skills of 2.7 to 2.11. Measured with it, kills a minute at 15 and 40 against before the kit work: Archer 28.5 and 22.7 (28.1, 21.2), Assassin 30.0 and 32.0 (29.4, 32.8), Shadowdancer 30.0 and 27.4 (29.4, 28.4), Mage 27.9 and 18.8 (26.0, 18.5), Warrior 23.9 and 15.3 (30.0, 15.3): only the Warrior at 15 is behind, where packs die before a fissure is carved.

### The Rogue's Pickpocket and Shadow Swap (2.10.0)

- **Pickpocket** (R) takes Whirl of Blades' place for the Shadowdancer and the Corsair: slip past the enemy nearest where you aim and come up behind it, cutting it. Do it while it winds up an attack (its aim ring turns gold) and you steal the blow: it comes to nothing (a boss's still lands), and pressing again throws it at anyone within 12 m, more than twice as hard as the cut (a red blow, three times). No wind-up: a slip past a blow must be at once. The Assassin keeps her Whirl of Blades (her rhythm is built on it).
- **Shadow Swap** (S) takes Twin Fangs' place: throw a dagger; press again within 4 s to trade places with it. With an enemy: it stands where you stood, turned away from you and dazed (your next blow is from behind). In the ground: you are there. A boss: you step to its back.
- The reactions on those keys keep their effects under fitting names (Light Fingers, Shadow Ring, Through the Opening); a short tutorial on first use.
- Measured: Shadowdancer and Assassin kills a minute as before (within 3%).

### The Warrior's Earthsplitter and Flail Swing (2.9.0)

- **Earthsplitter** (R) takes Rising Cut's place: the blade goes into the ground (everything within 4 m struck for half) and you walk with it, carving a fissure that snares what it passes. Press again (or after 2.2 s) and the whole fissure erupts, end to end: everything on it struck and thrown down. Walk it through a pack, or round one; standing still, it bursts round you.
- **Flail Swing** (S) takes Groundbreaker's place: seize the enemy nearest where you aim and swing it round you, a club that knocks away whatever it strikes; press again to throw it where you aim, through whatever is in its way. A boss is too heavy: one great heaving blow instead.
- The Archer's Tripline and Bank Shot keep the short wind-up (and what it pays back) of the skills they replaced; so do the Warrior's two.
- A short tutorial on first use. Measured: Warrior kills a minute 15.8 at 40 (15.3 before), and at 15 about 10% fewer than 2.7 (25 a minute, with the Mage), where small packs die before a fissure is carved.

### Evolutions (2.8.0)

Ko Ko: "Job advancements should lead to better skills and skill evolutions". Each Job Advancement opens a tier for some skills: I with the 2nd Job, II with the 3rd (III with the 4th, to come). In each tier pick one of two; each changes what the skill does. Change picks freely out of a fight (Skills, then **Evolutions**; a badge counts the tiers waiting, and a nudge says when one opens). Saved with the hero; an old save has none. The Archer's first:
- **Tripline I:** *Two Stakes* (press again to loose a second arrow: the rope becomes a trap line between them for 6 s, tripping whoever crosses it) or *Through and Into* (through every enemy on its line, tripping each; it sticks only in wood or stone, 20 m).
- **Tripline II:** *Drag Line* (the snap back drags every tripped enemy in too) or *Snap Volley* (an arrow at each one tripped).
- **Bank Shot I:** *Splinters* (wood and stone it strikes burst, 3 m) or *Homecoming* (it flies back to you, striking again; 2.5 s back).
- **Bank Shot II:** *Off the Armour* (it rebounds off bosses and heavy enemies too) or *Echo Path* (a second arrow runs the path backwards).
- Each option's aim shows what it will do (the trap line, the longer reach, the splinters, the way home, the rebounds off big enemies).
- Nudges no longer float over an open pop-up.

### The Archer's Tripline and Bank Shot (2.7.1)

- **Tripline** (R) takes Pinning Shot's place: an arrow trailing a rope, stuck in the first enemy or in a tree, a rock or the ground. While it holds, the rope is a tripwire you carry: any enemy it sweeps through is struck and tripped (a boss slowed), once each. Press again to snap it back: an enemy on it is yanked to your feet, an arrow in the ground pulls you to it. Stretched past 18 m it snaps.
- **Bank Shot** (S) takes Scatter Shot's place: an arrow through every enemy in its way that rebounds off trees, rocks, walls and the edge of the map, up to three times, a third harder after each. Hold the key: the aim draws the whole path.
- Two short tutorials, each once and skippable: Q strings (on your first Q) and these two (on the first use).
- Measured: Archer kills a minute about the same at 15 and higher at 40, with fewer knock-outs.

### Q strings and hits with weight (2.7.0)

The first round of the kit work (docs/design/kits-8-strings-evolve.md: how the ideas were found and scored, and what comes next).
- **Q is a string of three.** Press again within 2.5 s to go on; the third is a finisher, and then the full wait (stop early and Q waits a share of it). The Archer's: Quick Shot, Step Shot (you hop back), Heartseeker (wide, harder the further it flies, knocks back). The Warrior's: Cut, Back-Cut, Falling Slam (a leap where you stand and a slam all round you, as far as your cut reaches, that stuns). The Rogue's: Stab, Stab, Through the Shadow (you strike your target's back). The Mage's: Bolt, Bolt, Heavy Bolt (twice the burst). Three pips on the Q key; gold when the finisher is next.
- Every class's Q before the Second Job, and after it the Bulwark, Windrunner, Assassin and Ley Mage (whose Q is still a plain shape). A subclass Q with a rhythm of its own (Bloodletter, Ricochet, the kunai, Searing Chain, Frost Lance, Iai Slash, Call Spirit, the Flintlock) keeps it.
- Your dash cuts a Q step's recovery short, and a dash or a parry calls off Falling Slam in the air: a string never costs you the escape or the guard.
- **Weight:** your skills' hits hold the picture for a frame or two (crits a little more, a finisher more and a nudge of the camera), on screen only. Off when your system asks for reduced motion.
- Measured (farming bot, four seeds, 3 minutes): kills a minute within a few percent of before for every class at 15 and 40, except the Warrior at 15 (30.0 to about 28: still above the Archer and the Mage there). Vesper at level 200: the Bulwark brings her down in the same time or a little sooner.

### Collections that pay (2.6.10)

- Every subclass collection and the Roost come sooner: odds 1 in 240 / 480 / 900 / 1,400 / 2,400 kills by rarity (were 300 to 2,500 for the Roost, 360 to 7,800 for the others), and the sign meter that guarantees the tracked one fills in about half the kills (150 to 3,600).
- A find now gives EXP: the first of each a share of a level (5% for a Common up to 60% for an Immortal), repeats half. Gold scales with your level.
- Four found adds an Epic's worth of the collection's stat on top, all eight a Mythic's: a whole collection is about a fifth of its stat (was 14%). The page shows both milestones and what's lit.
- A meter that adds up to full now counts as full (a sum of fractions could stop a hair short).
- Tip bubbles no longer float over a full page such as the Trophy Wall; the guide's edge arrow keeps further from the tracker.

### Fair job trials, a clearer tracker, and nudges where to click (2.6.9)

- **Job trial leaders** are a test of about half a minute now, not a wall: Old Quickfoot and the Dark Between Lamps
  are no longer Swift (they closed in and wound up faster than anyone could read), every trial foe has half the
  health or less, and they hit as hard as their kind (test/trials-duel.mjs measures each).
- **The tracker** is wider and quieter: the "Suggested. Pin what you want here" line is gone (the Focus tab's tooltip
  says it), the guide's target is shown in full, and the Guide row is one line. The arrow at the screen's edge stays
  clear of the tracker.
- **Nudges**: a glowing border on what to click, and one line beside it: better gear in your bag (Inventory, then
  Equip every upgrade), skill points or stat points to spend (Skills, then Auto Assign), and a potion when your health
  runs low in a fight. Each shows a few times; × puts one away for good.
- **Esc during a tutorial** (with no window open) no longer opens the menu behind it: press it twice to skip.
- The Inventory badge counts only gear you can wear now.
- The Playtest robot no longer marks every push as failed (no more emails); its findings stay in the run's summary
  and the nightly report.

### Steam first, clearer gear, and job trials on the right (2.6.8)

- **Sign in with Steam** is the main way in, on the website and in the new **desktop app**, which ships the game and
  plays online. A Steam account new to Afterwish is asked first: start as a new player, or **bring your heroes** from
  the Google or Discord account you played on (a one-time code, finished on the website). Nothing is merged or deleted.
  Google and Discord still sign in on the website. The app has **Quit Afterwish** in its menu.
- **Job trials** in hand head Focus, with every step (the 2nd Job's eight in the Keep, then its leader). The 2nd and
  3rd Jobs' trials are listed as Job Advancement, not side quests.
- **Gear says what it is**: a piece leads with its level ("Level 30 bow"), its flames are six stars with a word
  (Good to Perfect) instead of "Immortal", and it says what it means for you ("The best level you can wear", "Level 50
  gear is open to you: this is below it"). Each level's set shows how many you wear and what each step gives. The
  equipment panel has **What to chase**: the level of gear open to you and what is still below it, the set, and your
  weakest flames. No names ahead of where you are.
- **No more red bonuses**: flame tier 5 and Mythic are pink, so a bonus never looks like a minus.

### One trail, red for bosses, and the next job in the tracker (2.6.7)

- **One guide trail**, in one colour, to the first quest in Focus (or the one you click there). The second trail and
  its second colour are gone. It no longer blinks off and on when you fight at the edge of a quest's area: once you
  arrive, it stays arrived until you walk clear.
- **Red attacks are for bosses.** Ordinary enemies' red blows can be parried now. Bosses (field bosses and elders
  too) keep theirs, and so do the big, tough enemies' slow blows (golems' quakes, cairns, the Breach captain). Bram's
  lesson in the opening stays red. The bestiary says which.
- **Job advancement in the tracker**: before you take a job's trial, its row says what the trial asks (defeat 12 in
  Greenwood Trail, parry 3 blows). Between jobs, a **Next job** row says at what level and how far along you are.

### The Cash Shop, and a quieter guide (2.6.6)

- **Cash Shop** (button from level 10, and from Inventory → Cosmetics): looks and conveniences, never power. Nothing is
  sold yet. The Appearance Voucher is free for now, one held at a time; **Change my look** opens the wardrobe. A short
  tour plays the first time, and it is on the Tutorials page.
- **The guide's marker** is quieter: a thinner, dimmer beam, one soft ring, gentler colours, and smaller arrows on the
  ground. The arrow at the screen's edge shows an **icon** (a sword to fight, a speech bubble to talk, an arch for a
  gate, a flag otherwise) instead of words.

### Your hero's own look, and one window per account (2.6.5)

Built by ChatGPT (Codex), merged and checked by Claude.

- **Appearance** is step 2 of making a hero: six starting looks, then body, face and colours, with a turning
  preview. Hair styles, faces and outfits come from a new model pack (`models/avatars.bin`, loaded once; if it
  cannot load, heroes wear the old outfit). Fingers bend and faces change expression.
- **Character select** shows each hero in their look and gear; parties and other players see it too.
- **Changing your look later** takes an Appearance Voucher (no way to get one yet).
- **One window per account**: signing in again, on any computer or tab, saves the hero in the older window and
  signs it out. The live site is online only. A copy opened from a file or on this computer can still play
  offline.
- **Steam**: the account server can link a Steam login to an Afterwish account, but it stays off unless turned on.

### The anvil's own station, and one word for the parry (2.6.4)

- **The Anvil quest** leads to the anvil by the forge (its own station since 2.5.2), not to Bram.
- **The opening's parry hint** says what the rest of the game says: press Space when it flashes white (a pale gold
  attack).

### The first minutes: a clear way, one lesson at a time, and skills that show their damage (2.6.3)

- **The guide line** is arrows now, larger, in moving colours on a dark backing; a **beam of light** stands where it
  ends (over the person to talk to), and an **arrow at the screen's edge** points there while it is off screen.
- **It leads where the tracker says**: a quest not taken yet leads to whoever gives it (the next job's instructor,
  not its trial's map); Follow on the Guide page works for quests not taken yet; the quest or trial in hand heads
  Focus (it was empty right after taking The Road Out).
- **Wren's scene**: Esc skips it (it opened the pause menu, and the scene froze); her window still opens after.
- **Fishing's guide** works from any map: it names where the water is, the line leads there, and you are walked to
  the bank. **Job advancement's guide** leads the line to your instructor and lights the card with its button.
- **Tutorials recover**: a step whose window was closed says how to open it again; a window's tour ends with its
  window. **New lessons**, each when first needed and never within a minute of another: taking a quest (and the
  tracker, arrows and Guide), stat points, better gear, skill points.
- **A Tutorials page** (Help, or the pause menu): every tutorial, ticked when seen, with Replay.
- **Skills show their damage**: every damaging skill (Z, X, C and the 5th Job's included) shows it, with a one-line
  formula, a clear table with Shift, and the damage its next level brings. Levels read "Level 3 of 10".
- **Job advancements** get a card: the job, each new skill and its key, Power before and after, the points to spend
  (the 4th Job at 100 had no word at all, and the advancement at 200's banner failed).
- **A lighter HUD early**: the Expedition button from level 100 (or any hero of the account there), the Auction's
  from 10, the Festival's from 5.

### The Expedition's guide, job advancement first, names without spaces (2.6.2)

- **Out on Expedition**: Elder Wren's quest at level 100, and its guide (as fishing's): the button, who is out there,
  the chest (collect it: the quest is done), the stores, growing the camp. Collect can always be pressed (an empty chest
  says so).
- **Job advancement first**: the Guide's next step and the tracker's suggestion put a job advancement's quest (the
  First, Second and Third Jobs' trials, the subclass, the call by the well) before the story and everything else.
- **Names have no spaces** (as MapleStory's): letters and digits, with _ between. A character with a space in its name
  gets _ in its place as it next comes in (a digit at the end if another has that), online and in this browser.
- **Heroes below 100 wake in their class's town** (Haven for every class now: `CONFIG.START_TOWN`), not the Wishkeep;
  100 and up with the keep open, in it as before.
- **Immortal Fragments on the Auction House**, sold as cubes are.
- The skill bar's + badges and level bars are gone (skills are levelled in the Skills window).
- Character creation is opaque from its first frame (the game and its HUD showed through while its painting loaded).

### Expeditions, in the bounty board's place (2.6.1)

- **Expeditions** (the HUD's Expedition button; MapleStory's Legion raid), from level 100: your account's heroes (each
  of level 60 or more adds strength, the higher the more) are out on their own, and Expedition Seals fill a chest by the
  clock, played or not, until it holds 12 hours' worth (one hero at 120: about 30 an hour; four, about 85). Collect,
  then spend at the camp's stores: EXP vouchers (a quarter of a level), Immortal Fragments (at most 250 a week, one
  Immortal piece: the only door besides the daily bosses), Anvil Scrap and Wards, Prism Cubes and Wishglass, gold; each
  so many a week. Or grow the camp: 8% faster and an hour more in the chest a level, to 20. Every 600 Seals ever earned
  they push on to a new stage, 1% faster each. Online the server keeps each account's camp (`expeditions.json` beside
  the accounts, in the backups); offline this browser does. `src/net/expedition.js`, `test/expedition.test.mjs`,
  `test/expedition.py`.
- **The bounty board is gone** (`CONFIG.BOUNTIES_ON`).

### A faster climb past 100, Burning, softer Deep and Caelum (2.6.0)

- **The climb, measured and refitted** (the farming bot in each stage's gear, all four classes; the story bot from 1).
  1 to 98 with the story: 2.6 to 3.7 hours (unchanged). Past 90 the level bar is shorter and the Far Lands pay a quarter
  more a kill: minutes a level now about 9 at 90, 13 at 100 (was 22: the wall), 15 at 120, 20 at 140, 22 at 150,
  33 to 37 in the Deep and the Court of Answers, 50 at 195 (was 60 to 145): about 47 hours of kills from 100 to 200
  (was about 70), before quests, dailies and Expeditions. Each level still needs more than the last.
- **The Deep and Caelum hit less**: heroes in the gear of the stage were going down twice a run and to 0% health.
- **Dune Scarabs** (the Dunes, 48 to 50): their charge can be parried, and it and the burrow hit lighter. The story
  bot's Archer went down 25 times on the road to 98, 17 of them there; now 9 in all.
- **Burning** (MapleStory's Hyper Burning), now until 31 January: a hero made in a Burning window gains 3 levels for
  every level earned, until level 150, each with its points. The level badge glows while it burns; character creation
  says so. More windows: `CONFIG.BURNING.windows`.

### Smoother first seconds; music waits for the loading screen (2.5.4)

- **Fewer hitches after loading and on first skills.** The game loaded every one of the 44 hero looks in the background
  (every subclass, ultimate form, Wishkeep settler and recruit) plus the old Echo Ring's enemies, each unpacked and sent
  to the graphics card in the first half minute of play. Now only the four classes, and your own subclass's look and
  ultimate form (behind the loading screen, so the first R never waits). Anything else loading ahead of need waits 10 s
  after a loading screen, then comes one at a time, 1.5 s apart.
- **The music stays until the loading screen lifts**, then changes to the new place's.
- The level-up line and hint no longer talk about holding Shift to rank skills: they say how many skill points are
  unused and where to spend them (Skills, L, or Auto Assign).

### The Auction House (2.5.3)

- **The Auction House**, MapleStory's: the HUD's **Auction** button opens it in any town (no NPC). Buy and sell between
  players on the server world. Sell a piece from your bag (anything but an Eternal, upgraded or not) or some cubes, at your
  price, for 12, 24 or 48 hours; it leaves you at once. Anyone else buys it outright. Your gold (less the house's 5%)
  and anything unsold or taken back waits in your account's box, collected at the Auction House by any of your heroes.
  Up to 10 listings an account. A seller who is online is told when something sells.
- The server keeps it all (`src/net/auction.js`, `shards.js auctionOp`), in `/var/lib/afterwish/auction.json` beside
  the accounts (so the deploy's backup takes it). Writes are ordered so a crash can only ever leave a copy, never lose
  anything. `test/auction.test.mjs`, `test/auction.py`.
- **Test sellers** (for testing, as Ko Ko asked): about 16 listings from bot accounts named "(test)", gear of every class
  and level band (Rare to Ancient, some upgraded) and cubes, restocked every minute. `CONFIG.AUCTION.bots: 0` turns them off.

### Shops of their own, the Anvil's window, Mastery Books, no Enlightenment (2.5.2)

- **Nightmare is really off now.** 2.5.0's switch was called `NIGHTMARE`, and the Nightmare tuning key further down the
  config overwrote it, so it stayed on. It is `CONFIG.NIGHTMARE_ON` now. Saves are as they were (nothing was cut).
- **Enlightenment is gone** (`CONFIG.ENLIGHTEN_ON`): X and C are learnt with points like every other skill of their job
  (3rd and 4th). What a save earned is kept.
- **Mastery Books**, sold by Aldo Vane (Bookseller, Haven) for gold: one for each 3rd and 4th Job skill of the subclass
  (50,000 and 200,000 gold). Read at once: the skill's top goes up 10 levels, with the 10 points to fill them (so a
  full tree still ends at 0), each level past the old top 1.5% more damage from that skill.
- **Shops are their own people**: Merrow's Potion Shop in Haven (Odile's stall is hers now; Odile keeps her quests), Aldo's
  books, and the four Far Lands provisioners' one quest each moved to a neighbour.
- **The Anvil has its own station and window** (by Bram's forge, or Bram's "Use the anvil"): your pieces down the side;
  the chosen one with its + as a row of stars to its limit, what the next pass does, success / fail / break odds, the
  cost and what you have, one button, and how it went. Imprints and the Warden's caches under it. The anvil tutorial
  walks through the window.

### The Guide, quieter quests, towns by the Waygate, no spare skill points (2.5.1)

- **The Guide (H)**, MapleStory's: the one next step (the story, else the best quest for your level, else the best map
  to level on), your next job and how far, three places to level, three bosses to beat (unbeaten first: the first win
  pays most), and up to five quests for your level. Go takes the Waygate there, or to the map's town; Follow puts the
  quest's trail on. `ui/guidepage.js`, `test/guidepage.test.mjs`, `test/guidepage.py`.
- **The tracker is quieter**: suggested Focus is the one next step, what is ready to hand in, and a dark Hearth (not
  every main quest in hand, not the keep's repairs); five rows at most; the Job Advancement and next-goal rows are one
  "Guide" row now.
- **Every road town opens to the Waygate and the waystones at its region's level**, walked into or not (Charwick 20,
  Hearthstead 40, Saltgate 50, Lanternrest 60, Windbreak 70, Last Light 80), as the Far Lands towns already did.
- **No spare skill points**: each job's tab now gives exactly what it takes to fill it for your subclass (it gave the
  most any subclass needed, so most had 1 to 21 left over). Spread over the job's levels, rounded up so the first levels
  get theirs early, never more than before at any level. X and C still wait on the Enlightenments.

### Nightmare retired; Job Advancement joins the 5th Job (2.5.0)

- **Nightmare is switched off** (`CONFIG.NIGHTMARE`): World Tier VI, its bosses, the weekly hunts, the Nightmare Board,
  Techniques, and the goals, titles, stickers, Wishkin shape and unmasked looks only it gave. Anything a hero already
  earned is kept and still shown; the save keeps what it remembers (tierMax 6, Nightmare wins, ranks), so turning the
  switch back on restores it as it was. (Ko Ko's call: new systems and what resets are his.)
- **Job Advancement comes with the 5th Job at level 200**, with no trial: reaching 200 advances the hero with its moment;
  a hero already 200 or more has it as it loads; heroes advanced before keep it. The level 100 trial quests are retired.
- **Afterstrike** (new with the advancement, Ko Ko's design): each subclass's signature effect is set off by *any* of its
  blows that lands, once every 2 to 3 seconds, on the enemy hit and those close by. Pillars of Dawn, Twin Fang and
  Starfall moved there from their one skill; the other nine got one of their own (Red Crescent, Dawn Ring, Petal Storm,
  Cutting Gust, Thornwake, Sea Cannon, Wildfire, Rime Shatter, Ley Burst). Each is fitted on `test/bench-dps.mjs`
  (AVG, JOB) to add about 7% on a boss for an average player (P2: an earned upgrade you notice).
- The job advancement tutorial no longer darkens the tracker it points at while the instructor's window is open.

### No glimpse of Haven before the loading screen (2.4.10)

- Joining a channel raises the loading screen before the game is shown (two frames of Haven showed first).
  `test/joinflash.py` watches every frame of it.

### No opening for heroes you already have (2.4.9)

- **An account with any hero past level 1 never gets the opening.** It looked only at the heroes saved in the browser,
  so a browser that had forgotten it was seen played the level 1 opening before joining as a level 118 hero. The hero's
  save was never at risk: the server always uses the one it keeps.

### Five more systems guided (2.4.8)

- **Guided tutorials for cubes, flames, Link Skills, Sigils and Hyper Stats** (by ChatGPT): each starts the first time
  you open that system, lights up what to look at, can be skipped, and is remembered for the account.

### ChatGPT's first fixes (2.4.7)

The first pull requests from ChatGPT (Codex), reviewed and tested together:

- **The Sharpshooter's T** (Deadeye) fires the moment her draw ends: it paid a second, generic cast time on top of its
  own. Its damage is unchanged.
- **The Archer's right hand** no longer twitches on the select screen.
- **The EXP bar** runs the full width of the bottom edge, as in MapleStory.
- **Help** lists the keys as they are now.
- **Windows fit the screen at larger Text sizes**: the map, the Skills window (it scrolls inside), Ex Voto and the
  pause menu. Subclass names on the creation page no longer clip.
- **Clearer quest text** in Haven, the Greenwood and the Ashen Ridge (what a twist asks of you, in plain words).

### Teleport to fields, a guided job advancement (2.4.6)

- **The Waygate and waystones reach every map you have walked into** again, not only towns. A map never visited is
  still walked to.
- **The first job advancement is guided**: what it is, back to Haven if you are out, walked to your instructor, and what
  their card means (once for the account; Skip as ever).
- **Logging out leaves your party**, as in MapleStory. Everyone on a channel sees each other anyway.
- **The Esc menu** no longer has "Play as another class": characters are chosen on the select screen.
- **The Skills window** keeps one size on every tab. **The Journal** fits the screen at any Text size (it scrolled the
  whole page at larger sizes), and its tabs read on one line each.
- **The Archer** no longer drops into her crossed-leg stance while standing, in game or on the select screen.

### A screen-wide level-up, every name its own (2.4.5)

- **The level-up burst reaches the whole screen** at the widest zoom (20 m north, 15 m south, 19 to 32 m to the
  sides), and the screen flashes gold. A new, happier level-up fanfare (our own): a harp run into "ta-DA" over horns.
- **Husks**: their lurch (the red charge) is parryable now, and comes from up to 9 m, so a hero who keeps their
  distance can finish the first quest's parries. Charges marked parryable (the thrusts too) really can be parried.
- **Every character's name is its own**: the creation page says at once when a name is taken (the server keeps every
  name; capitals don't matter), and a name taken in the meantime is refused on joining. Class names can't be taken.
- **Name Change Token**: a hero still called by its class has one. Ines, Keeper of the Rolls (in Haven), writes the
  name of its own, once; the server checks it is free.
- **The Archer** stands calmly on the select screen, her bow on her back.

### The Warrior recoloured, a stronger first mage (2.4.4)

- **The Warrior's new colours**, made by Ko Ko with ChatGPT: a brighter turquoise coat, lighter steel and clearer skin,
  so he stands out from the grass at the gameplay camera. Only the texture changed; his model and animations are the
  same. The old one is in `assets/models/archive`.
- **The mage's basic attack** hits for 125% of her attack up to level 10, easing to her usual 60% by level 30, as a
  MapleStory magician is not weak at first. A same-level kill with basic attacks: about 4.5 s, was 9.
- **A level-up fills your mana** as well as your health.

### The level-up burst, a lighter start (2.4.3)

- **Level-up burst**: levelling up in the field bursts out 7 m around you, as in MapleStory. Ordinary enemies in it
  fall (their EXP and drops as any kill), an elite loses 40% of its health, a boss is untouched. Once per level-up,
  however many levels at once.
- **A level-up heals you to full** (it was 15%).
- **The first enemies** have 1.5 times their health up to level 5, fading back by level 15 (it was 3 times): a first
  kill with basic attacks takes about 3-4 seconds, not 7. Kills a minute in the Greenwood: about 11 before, 14-17 now.

### Brush to hide in, a guarded fishing tutorial (2.4.2)

- **Brush instead of lookouts**: three thickets beside the road on every map out in the world. Walk in and you are
  hidden: enemies don't notice you, those chasing you lose the trail (bosses aren't fooled). You don't auto-attack from
  it; strike from it and you are seen for 2 seconds.
- **The fishing tutorial** walks you to the nearest pool, and while it plays you are "in a tutorial": no enemy attacks
  you (only with Hobb's quest in hand, four minutes at most).
- **Quest goals** for fishing and gathering read properly (no more "Defeat undefined enemies").

### Class stances, clean sheathing, the sound balance (2.4.1)

- **The select screen**: each class stands its own way (Warrior blade ready, Mage spell in hand, Rogue arms folded,
  Archer bow in hand).
- **Weapons put away cleanly**: out to the side, tip up and clear, then home; never drawn through the body.
- **Sound**: music 3 dB louder at the same setting, every effect 4 dB lower, the click lower again.

### Guided tutorials, the Star Force anvil, field gear and the roads' people (2.4.0)

Ko Ko, 15 December: "Severe lack of quests to level up, and lack of early game gear"; the blacksmith "just like the
maple star force system"; the companion and fishing "unexplained"; "Every system in the game should have a quest to
guide players through", on screen, skippable, seen ones remembered.

- **Guided tutorials**: the screen darkened round what to click, ringed in gold, with Skip; seen ones remembered for
  the account (Settings: Skip tutorials I've seen). The anvil, the Wishkin's stances and fishing have theirs.
- **The anvil from level 10** (Bram's The Anvil), capped by the gear's level as Star Force: +5 to 90, +8 at 100,
  +10 at 120, +15 at 140, +20 past; gear dropped by ordinary monsters 3 lower. Cheaper on low gear. Nothing above a
  cap is taken away.
- **Field gear**: monsters drop their area's gear now and then (a line fewer, Epic at best).
- **Sixteen people on the roads** from level 1 to 97, with 47 quests between them: quests are now about half the
  climb to 100.
- **Fishing** comes with Hobb's quest on the Greenwood road; the **Wishkin's stances** are shown when it comes.
- Also: the login page redone, the Echo Ring retired (its quests can be handed in as they stand), calmer menu music,
  and the Husk in the opening arrives with Bram's shout.

### Login, worlds, channels and the character stage (2.3.0)

Ko Ko, 15 December: "a login page, first, then select a server, then select their character. Finally ... choose a
channel to join and they will get into the game (very much like maple)."

- **A login page** in place of the class page (a class is chosen when a character is made). Then **a world**, with how
  many are playing; **the characters**, each standing as its own model on a lit stone, the chosen one posing; and
  **a channel**, with how full each is. A new character plays the opening, and Bram's gate leads into Haven in that channel.
- **Channels, as MapleStory's**: four, sixteen players each; a hero stays in their channel in Haven, the towns and on the
  roads; Change channel is in the Esc menu. Party members in other channels are not pulled across.
- **Offline play and private rooms are gone** from the live site (a copy of the game elsewhere keeps offline play, for
  testing).

### Characters, scenes, lookouts and the way online (2.2.0)

Ko Ko, 15 December. Saves load as they did: each hero from before becomes a character. The server's player data is
copied before every update now (game-server/deploy/backup.sh; the newest 20 kept in /var/lib/afterwish-backups).

- **Character select and creation**, as MapleStory's: twelve slots, the subclass chosen at creation, a fixed name, the
  characters breathing on the select screen. The level 30 trial makes a character the subclass it was made for. Link
  Skills come from any of your other characters.
- **Online as MapleStory**: Play online signs you in first, then the characters, then the opening; Bram's gate leads
  straight into Haven, with no window in the way.
- **The opening ends at Bram's gate**; in Haven, Pip calls out and Wren's scene follows.
- **Dialog scenes**: nearby monsters cleared, the hero walks to the speaker and stays put until the last line; a
  quest's closing scene plays when it is handed in.
- **Subclass at the instructor**, and a **Job Change Token** (2,500 gold a level) to switch path within your class.
- **Lookouts**: three small towers on every field map, out of reach of monsters, to read and level skills.

### Points by job, Link Skills, cubes and Sigils (2.1.0)

Ko Ko, 14 December, the evening after 2.0.0 went live. Saves convert as they load: checked on heroes of every class at
levels 12 to 200 made by 2.0.0.

- **Skill points by job**, as MapleStory's: each job's tab has its own (the 1st Job 6 a level, the 2nd 4, the 3rd and
  4th 2), and its own Auto Assign. A hero who had spent more on a job than it has gets its points spent again job by job.
- **AP Auto Assign** is a button; **Hyper Stats** a small pop-up; the talents window split into Skills, Stats and
  Techniques, with larger text.
- **Link Skills** in Mastery's place: a link per subclass (levels at 60, 100 and 200 of a hero of it on the account),
  twelve slots, from the skill window. Skills borrowed onto D and F are gone.
- **Potential** on every piece Rare and up, five grades to Eternal, rolled with four cubes, each reaching its own grade
  (the two past Mythic only from weekly bosses). No more per-line rerolls: **flames** are rolled whole, Recasting Sand
  on gear of 150 and below, Starfire on any, shown as a coloured +.
- **Sigils and Resonance** in Ember's and Animus's place: one Sigil for each Depth and for Caelum, grown by a daily
  mission in its area. Heroes from before get the Sigils their level had already earned.

### Level 200, MapleStory's skills and gear (2.0.0)

Ko Ko, 14 December: the end goal is MapleStory with MOBA-like controls; this is its base. Built on the `level200`,
`gear-rework` and `skills-rework` branches, every test passing; saves convert as they load (docs/design/golive-dryrun.md,
seen by Ko Ko on the real server's heroes before it went live).

- **Levels to 200.** Rebirth goes; Wishborne and Beyond levels become real levels 101 to 200, with Hyper Stats.
- **The skill page by job**, in MapleStory's skill window: tabs for the 1st to 5th Job, every skill and passive
  learnt with points (three a level, 10 to 149), skill levels 10 to 30, Auto Assign. Every hero's points given back
  once. Starglass Kunai I, II and III.
- **The 2-minute cycle** for all twelve subclasses (Khali-style): a filler, short skills, minute skills, the burst on
  C and the ultimate on T. Every subclass within a few per cent of the middle one at levels 40 to 200.
- **The 5th Job** at 200: a map-wide skill for each subclass, every six minutes, on 3.
- **Gear by level**: eleven tier sets, flames decide the colour, the Anvil to +20; crit hard to come by; ability haste
  gone (a chance to reset a cooldown instead).
- **Where gear comes from**: bosses (once a day; Hard once a week), quests, crafting from Ore at the Forge, the Boss
  Coin shop; fields give EXP and Ore. Account storage for your heroes. Runes and Bounty Hunt portals in place of
  meteors and shrines. Normal or Hard in every boss room. The Boss Hall's thirty minutes.
- **The Eternal weapon** can be woken (a quest line) for a skill of its own, on 4.
- Fixed on the way: the Wishkeep's click, the loading screen, and a gear line from an old version stopping a hero
  loading (found by the dry run).

### The towns' people, and a painting for every passive (1.106.0)

Ko Ko, 13 December: **"1,005.00 credits have been topped up to tripo, please make the remaining NPCs and icons (like
passive icons) not yet made."** Made with Tripo on his account (runs 49094858330, 49094860674, 49094862988, 49096168748,
49096170807), each checked by eye before it went in:

- **All 24 people of the six towns** (Charwick, Hearthstead, Saltgate, Lanternrest, Windbreak, Last Light) stand in
  their own models now, each dressed for their trade and their town, with a portrait in the talk panel. They had the
  plain robed figure. Every person in the game now has a model of their own.
- **51 painted icons:** each of the 36 subclass passives its own picture (they shared five: Living Ember and Kindling,
  say, were both a generic one), the ten Hyper Stats (for the level-200 build), the Traits star, and the four
  borrowed skills still drawn as lines (Frenzy, Strike, Veil, Line). Every icon the game uses is painted now.
- About 1,570 credits in all (the NPCs about 55 each, the icons 5 each).

Checks: all 68 commands clean; a town and the passive strip looked at in a browser; server world 21 PASS; UI overlap
none.

### Every right-click a move, and no more training weapons (1.105.2)

Ko Ko, 13 December:

- **"When i was doing this movement exercise of bobbing back and forth, some of the inputs don't register ... even in
  maps with no NPCs".** A banner (the place's name as you arrive, a level-up, a collection's notice) faded out but
  stayed on the page, and its words are clickable while it shows (to pop it away, since 1.71.4). Invisible, it still
  caught every click over the middle of the screen, above the hero, until the next banner. The pop-up code meant to
  let a click "go on" through a faded one, but the game listens on its canvas and never heard it. Now a banner is
  gone when it has faded; a click through any faded pop-up is handed to the game; and a right-click on one still
  showing pops it and walks you there, so a move is never eaten by a notice. Reproduced first: 28 of 30 quick
  right-clicks over Haven were lost; now 0 of 30, there and on the Greenwood Trail (tools/playtest/move_clicks.py).
- **"players can duplicate the training staff easily ... make it so there is no weapon equipped when the weapon is
  double clicked to unequip".** Taking a weapon off put a training weapon in its place, and putting the weapon back on
  sent that one to the bag: one more each time. Now a weapon taken off (an Eternal too) leaves the slot empty. With no
  weapon worn the hands are empty, the skills are greyed and do not cast (a line says why), and basic attacks are
  bare-handed. The parry still works. A save from before that never had a weapon (or none at all) still starts with
  the training weapon. Training weapons already copied stay in bags; they scrap like any other piece.

Checks: bags.test (70: off and on five times copies nothing; no weapon, no skill, but a basic attack lands); all 68
commands clean; an unarmed warrior and archer in a browser, no page errors; server world 21 PASS; UI overlap none.

### Stats that are easier to read (1.105.1)

Ko Ko, 13 December: **"I would like the stats looks better, making it easier to look at each stat row."** The stats
in the Inventory stand in groups now (You; Health and mana; Offense; Defense and movement; and Other, in Detailed),
each row a band of its own, every other one shaded and the one under the pointer lit, the name on the left in a
lighter grey and the number on the right in bold, lined up. Armor's "(n% less damage)" is set lighter than the number.

### Tester tools, offline (1.105.0)

Ko Ko, 13 December: **"I would like to make a better testing environment for myself and maybe testers for this game.
Currently i keep deleting offline characters and starting over from fresh to view the opening. I also need to do every
quest many times which i feel is time inefficient."** He chose: just him, offline; all four kinds of tool.

- **F8 in offline play** opens Tester tools (never online, in a Weekly Echo, the Practice Yard or a party).
- **Story & quests.** *Replay the opening* plays it as a new player sees it; nothing of it is kept, and when it ends
  (or F8, or leaving to the title) you are back with the hero you left. *Jump in the main story* marks every story
  quest before the one picked done (no rewards) and that one and the rest not taken. *Any quest*, found by name or
  giver: Take, Ready (its conditions met: hand it in at its giver for the reward as usual), Done (no reward), Reset.
- **Hero.** Set the level (going up earns the EXP, so milestones and skill points come as they would; down only
  sets it), pass the jobs of that level and pick the subclass, a full set of gear of any rarity at that level,
  +100,000 gold, 50 potions of each kind for that level, spend skill points, full health, mana and cooldowns.
- **Snapshots.** Save the hero as it is (with the account's gold and Wishkeep), restore it to try the same thing
  again, copy one as a code and paste it back.
- **A test hero stays a test hero.** Anything the tools change marks the hero (`testHero`, shown in the panel), and
  the server refuses such a save. It is a mark of its own: the 1.86 Playtester title is untouched.
- The mana bar's hover text named the Mana Shield's old rate; it points to Traits now. (Ko Ko's missing mana bar in the
  Wishkeep is as meant: skills cost nothing there, so the bar hides.)

Checks: test/tester.test.mjs (21, new); all 68 commands clean; the panel, a snapshot restored and the opening replayed
in a browser with no page errors; server world 21 PASS; feedback files 15 PASS; UI overlap none.

### Lifesteal gone, skills that mend, a gentler Mana Shield, Traits, and quest steps (1.104.0)

Ko Ko, 13 December:

- **"i would like to delete the lifesteal stat completely as it is too strong. Instead, classes will have certain
  skills that has a small chance to restore a small percentage of their max hp (like maplestory). Some mastery skills
  can also have version of these."** and **"mages should have chances to restore percentage of max mana on top of
  certain skills".** Lifesteal is gone: from gear, enchants, the stats page, Combat Power and the hit itself. In its
  place (sim/mend.js), every class has one or two skills, and every subclass its own, that restore a share of your
  most health each time they land, by chance: 12 to 25%, for 2 to 4%, rolled at most once every 0.6 s. Every mage
  has quick spells that restore mana that way (Fire Bolt; Searing Chain, Frost Lance, Ley Bolt), and Frozen Orb
  restores both. Job Advancement (the mastery) makes your subclass's own mends land 10 points more often and restore
  1% more. A mend shows a small green (health) or blue (mana) number. Rolls come from a stream of their own, so they
  move nothing else in a fight.
- **Old gear keeps its worth.** Every Lifesteal line (worn, in the bag, stored Eternals, Imprints, the keepsake)
  becomes its slot's next stat at the same roll quality, in the same place: weapon and ring Health, helm Attack
  Speed, chest Crit, boots Armor (another if the piece already has that one). A reforge to Lifesteal goes with it.
  What it was is kept on the piece, so this can be undone.
- **Crimson Oath and the Blood Pact** never needed the stat: they now drain a set share of what you deal (the Oath half
  of a basic attack, the Pact a fifth; abilities a third of that), exactly what their old floors gave. They play as
  before; gear simply no longer stacks on them. The augment **Bloodthirst** (+8% lifesteal) is **Second Wind** now:
  every mend chance 5 points better. The Barrage text no longer says its arrows steal life.
- **What the loss of lifesteal cost, and what was given back.** Measured with the bots: enemy damage had been raised
  to 1.5x over time while lifesteal grew, and a level-55 warrior lost about 11% of their health a second to the Dunes'
  golems with nothing to answer it. Enemy damage is 1.2x now (it was 1.3 until 0.17, then 1.5). A boss fight's
  potion wait is 15 s (it was 30), one drink for every Doom. Late bosses now ask for Elixirs and for stepping out
  of Doom, where lifesteal used to fill you back up. The farm bots carry the potions a player of their level buys (they had
  15 Small ones at any level), and dash out of Doom as often as they parry; a map one seed misses is played twice
  more and passes if two of three do. Every map passes; Vesper falls to the Eternal-10 test hero in 91 to 101 s (it
  was 106).
- **"In the first place mana shouldn't drop so quickly from damage, please improve the calculation for mana spent to
  block dmg."** The Mana Shield still takes half of every blow, but a point of mana is now worth what the hero is:
  1% of your mana pays for 1.5% of your health (it was a flat 2 damage a point, so a late hero's 1,700 mana went in
  one boss blow), and one blow can take no more than a tenth of your mana.
- **"Add transparency (write them in a new passives skill slot, with good readability) for the mana shield passive
  ... and other hidden passives afterwards on all sub classes (archer also has the block 1 hit dragon passive not
  clearly explained)."** A **Traits** slot (the gold star) is always first in the Passive strip. Hover for the names;
  click for a window with every one in full, grouped: your class's passive, your subclass's (and the Sharpshooter's
  Dragon Guard: what it blocks, what it bites for, when it comes back, and whether it is with you now), your
  advancement's, and Recovery (the Mana Shield with your own numbers, each mend, an Oath's drain). Esc closes it.
- **"quests with multiple conditions (even the first one where player has to kill 6 hucks and parry 2 times) should
  list them clearly with good readability. Currently they are indexed different for each condition".** Every
  condition is its own line now, the same way everywhere (the tracker, the Journal, the quest offer, the instructor's
  tests): a box that ticks when it is done, what to do, and "3 / 6" at the right. Anything else (where a leader is,
  your best streak so far) is a small note under the line.

Checks: test/mend.test.mjs (51, new); mana.test (52), questtwist (44), sim.test; all 67 commands clean; server world
21 PASS; feedback files 15 PASS; UI overlap none; story bots to level 98 in 3.5 to 3.9 h, 0 or 1 deaths each.

### The rabbit on the ground, the opening left behind, and a smaller banner (1.103.1)

Ko Ko, 13 December:

- **"rabbit is still floating".** The fix in 1.102 was not the cause. The ground's shader lifts every model by the
  land under it; the Wishkin's own code added the land's height as well, so on any hill it stood that hill's height in
  the air (a metre where measured; nothing in flat Haven, where it was tested). It now stands above the land only, as a
  hero does, anchored at its feet, with its glows lifted by hand (the shader does not lift sprites). The same double
  lift is taken out of the Eternal aura, the wild wyrm's omen ring, an afterimage's ring and ghost, the powder cask,
  snowballs, the Sylvan Spirits and the cursed chest.
- **"i realized i could join online without logging in to google account".** That was the opening, which a brand-new
  browser plays on its own computer before the sign-in page; nothing was stored on the server, and a server that
  requires accounts refuses a join with no sign-in. The opening now says so under its Skip button when it was
  started from Play online.
- **"When i left the room right after, i could still see skip the opening button, and when i clicked skip opening,
  it tries to log me in but the background is off".** Leaving to the title now ends the opening (nothing given,
  nothing kept: it starts again next time). The Play online and Move saves pages have a solid background: the arena
  world, its bars and "Wave 1 starts in 4s" showed through as a ghost.
- **After the opening online, the minimap threw an error every frame** until the server's world arrived: the yard's
  map was swapped for its bare description. It keeps its built map now.
- **"I feel this notification is still not great, and it obstructs the player's view".** The gold-framed banner (a
  rare find, a codex, a held rare spawn) was a box up to 900px wide over the hero for seven seconds, its second line
  in spaced capitals. It is a compact card at the top under the map's name, the second line in plain sentence case,
  five and a half seconds; the rare-spawn steps sit under it, never over it.

### Pictures and clips with feedback (1.103)

Ko Ko, 13 December: "can you also allow player feedbacks to include photos or screen recoding? maybe we can use my
workspace account that i am paying for as storage (let me know if it is not helpful and there are better
alternatives)".

- **The Send feedback window takes up to four files**: a screenshot of the game as it is (one click), a picture or
  clip picked from the computer or pasted (Ctrl+V), and a recording of up to 20 seconds. For a recording the window
  steps aside so the game can be played, a bar shows the time with Stop, and the window comes back with the clip
  and the words as they were. The recording is of this tab (the browser asks first, and never offers a whole
  screen); where a browser cannot share a tab, the game view alone is recorded.
- **Made small before it is sent.** A picture is brought down to 1920 on its long side as a JPEG under 3 MB. A clip
  is 16 MB at most.
- **Where they go.** The game server's own disk, next to the feedback's words (`feedback-files/`), named by the
  server, listed in the feedback's line and in the playtest report. Only PNG, JPEG, WebP, WebM and MP4 are kept,
  told by their first bytes. A file can only be sent by someone playing (a ticket over the game's connection: four
  files, fifteen minutes, six tickets an hour). The server never sends a file back out. The folder is capped
  (1500 MB, oldest first), nothing is written with under 1 GB of disk free, and `FEEDBACK_FILES=off` turns it off.
- **Google Workspace.** The server cannot write to a Drive by itself without holding a Google key, and a service
  account has no Drive storage of its own. The runbook has four lines that copy new files from the server to a
  Drive folder with `rclone`, signed in as Ko Ko: the files open in the browser and sit in Workspace's storage, and
  the game server still holds no Google key.

Checks: uploads 29 (new), playtest 10; `test/feedback-files.py` (new): a browser joins a local server, attaches a
screenshot, a picked picture and a recording, sends, and the three files are in the server's folder: 15 pass.
Not checked by a machine: the recording of the whole tab (a headless browser cannot grant it); its fallback is.

### The map on M, portals where the map shows them, and steps for a rare spawn (1.102)

Ko Ko, 13 December, over a morning of playing:

- **"the rabbit shadow makes it look like it's floating in the air".** The Wishkin's bunny model took the drawn
  hare's place wherever the hare's hop happened to be, and stayed that high; its run adds a hop of its own. Its lowest
  point is now measured every frame and kept on the ground (a hop still leaves it).
- **"also hard to read the small notifications on the bottom right".** The feed lines were 15px on a see-through
  strip, gone in five seconds, and the lowest ones sat under the HUD's bottom shade, which greyed them. They are 17px
  on a near-solid panel with a gold rim, stay eight seconds, and sit above the shade.
- **"can you also make a map button with m to see the map? Mute can be placed somewhere else maybe as a button in
  pause setting".** A Map button (M) opens the region map anywhere in the open world, to look at: nothing travels
  from it. Mute is a button under Sound in Settings.
- **"the map says the portal to old woodgrowth from greenwood trail should be at the top, please make sure they are
  accurate to the portal location on the map."** 69 of the world's 89 portals stood on a different side of their map
  from the one the region map shows. Every portal now stands toward its destination's dot (or toward where the road
  leaves the page), and a test holds them to it. Six town dots, one side map's and six road exits moved a little on
  the region maps so that no two portals crowd each other and a town's roads leave between its houses. Not held to
  it: a boss's room (its door is in the middle of its map) and the far places' own way back to Haven.
- **Each kind of enemy gets its share of a map.** Moving the portals redrew the maps, and Greenwood Trail came out
  with one place for spitters: "Scrap for the Forge" asks for six. Kinds were drawn by chance for each place; they
  are now shared out by the roster's weights, never fewer than two places for a kind.
- **"make the guide temporarily lead to important events on the map like collection rare spawns".** The Guide
  already took its line to a collection meeting and a wild wyrm; it now says "Rare spawn: here now". A world event
  on the map (a Breach, a meteor, a shrine) takes the line too while it lasts, and the quest's way stays as the
  second line.
- **"make sure the instruction are clear when it is time to collect the rare spawns without confusion".** A meeting's
  steps are listed in order under the map's name: the one to do now large and marked, those done ticked, the clock
  beside the name. The long tip at the bottom, which said the same thing a third way, is gone. A wild wyrm has the
  same card.
- **"let players unequip their equipped gear by double clicking (so they can have empty slot)".** A double-click on a
  worn piece puts it in the bag and leaves the slot empty (the weapon slot takes the training weapon; an Eternal goes
  to its own place). With a full bag it stays on and says so.

Three sim checks stood on the old lie of Greenwood Trail (which enemy was first, what stood near a Breach). Their
set-ups now say what they mean; no threshold changed.

Checks: regions 80 (two new: every portal against the map), bags 68 (six new: unequip), collections 110, wyrms 49.

### Collections that are hard to fail, and the count badges (1.101)

Ko Ko, 13 December: "the duel scrolls system is too harsh, as it is very easy to miss capturing the rare spawn, which
feels really bad. Can you make it more forgiving and easier to pass? Can you make sure all the collection system on
every sub-class is hard to fail? You can balance it by making it rarer, but also make the collection more worth while.
The highest drop chance is probably during breaches (world event) with a lot of enemies, which can make it harder to
pass so please take care. (either spawn the rare spawn at the end or give a meaningful warning). The notification
bubbles do not really look great right now, could you please improve it?"

- **A missed meeting comes back.** Whatever the collection, one that gets away (time ran out, the mark slipped, the
  master walked on) comes again after 12 more enemies, and easier each time: half again as long on the clock and one
  fewer parry, ring or shatter asked, up to three times. Leaving the map or being knocked out does not lose it either.
  It is no longer counted as gone until it has been found.
- **Never in a crowd.** A meeting that falls due while a Breach, a meteor, a shrine or a boss is on does not start. A
  banner says who has seen you and that it is waiting; it comes when the crowd is over. The Sharpshooter's wild wyrms
  wait the same way.
- **The Duel Scrolls.** Drawing too soon or too late no longer ends the duel: the master waits and gives the moment
  again, a quarter longer each time, for two minutes. The moment itself is longer (1.2 seconds on a Common scroll down
  to 0.8 on an Immortal one; it was 0.75 down to 0.4).
- **The others.** The Berserker's Challenger cannot fall while the hero is above half health (it holds at its last
  breath and says so) and a party member's blow cannot take the kill. The Assassin's mark gives 10 to 6 seconds once
  struck, and nobody else can finish it. The Windrunner's rings stay longer and are wider. The herald knight, the
  starglass, the brazier, the ice and the ley node all give two minutes or more. A spent wyrm lies 30 seconds (it was
  14) and one that flies off comes back after 12 enemies.
- **Rarer, and worth more.** A meeting is half again as rare (one in 360 kills for a Common, up to 3,300 for an
  Immortal, five times likelier on its own maps). Each thing found gives 1.6 times the stat it gave, three times the
  gold, twice the Wishdust, a better chest, and now Recasting Sand (1, 2, 3, 5, 8 by rarity). The wyrms' odds and worth are
  unchanged: they were already the rarest and the easiest to pass.
- **The count badges** on Inventory, Talents, Ex Voto and Festival are small dark coins with a gold rim and gold
  numerals, in the window frames' colours, in place of the flat green pill. One that asks for a choice ("!") is the
  coin turned over, gold, and it breathes. Counts over 99 read "99+".

Checks: collections 110, wyrms 49; every other suite unchanged.

### Mana, potions drunk from the bag, and the Wishkin (1.100)

Ko Ko, 13 December: "I would like to add mana into the game. This will also add mana potions. Also there should only
be 1 number on the potion use slot to avoid confusion (it should be the number of potions available, which can be
changed if player wants to use a different potion). We will need 2 to be the mana potion. early game potions should
restore fixed amount of health and mana, with late game crafted potions healing percentages (up to 100%). We should
also have mana as a new stat, using it as resource for defense for mages". Asked three things, he chose: every skill
costs mana; potions are drunk straight from the bag with no limit of three; the mages' shield is always on.
- **Mana.** A blue bar under health, and a line in your stats. A hero's most is 60 at level 1 and 9 more a level; an
  archer and a rogue have a tenth more than a warrior, a mage 1.8 times as much. It comes back at 1% a second in a
  fight, 6% a second out of one, and in three seconds in a town.
- **Every skill costs mana**; basic attacks and the parry are free. A skill's cost comes from its cooldown, so the
  skills that come back sooner cost less each time, and its tooltip says the number. A skill your kit hands straight
  back (a reset) is free until its own cooldown would have ended, so no class pays twice for one wait. Not enough
  mana: the skill is not cast, its slot and the bar flash blue.
- **How much it bites.** Measured for all twelve subclasses at level 100, casting every skill the moment it is back
  against something that will not fall: none runs dry in the first 35 seconds, most of those who are not mages do
  within a minute and a half, and no mage does. Below the First Job (three skills) mana never runs out. The story
  bot, which casts without pause for four hours, drank about one Mana Potion every 80 seconds and reached level 98 in
  the same time as before (3.5 to 3.9 hours).
- **The mages' shield.** Every mage from the First Job: half of every blow is paid from mana, two damage a point,
  while there is any. Nothing to press. Doom is never softened by it.
- **Potions are drunk from the bag.** The belt of three is gone. Key 1 drinks a health potion and key 2 a mana
  potion, straight from the Use tab, and each slot shows one number: how many of its kind you carry. Each key takes
  the largest size you carry; click another kind in the Use tab to put it on the key instead (right-click an elixir
  for key 2). A key rests 8 seconds, or 30 with a boss awake: with no limit of three, that rest is what a boss fight
  is balanced on. The story bosses were beaten first try by all four classes as before.
- **The potions.** Sold by every provisioner and carried by enemies, in the size for their level: Small, plain, Large
  and Grand Health Potions (150, 450, 1,000 and 2,000 health; from levels 1, 20, 45 and 70; 15 to 240 gold) and the
  same four Mana Potions (80, 220, 420 and 700 mana). Brewed from Wishbloom: the Wishbloom Elixir (half of your
  health and mana, one Wishbloom, from level 40) and the Wishing Elixir (all of both, three Wishbloom, from level
  80). A hundred to a slot.
- **Nobody loses anything.** Each Health Potion a hero carried becomes the Health Potion for its level, and each
  Greater one a Wishbloom Elixir. A hero from before is also given three health potions (the belt it always had) and
  eight mana potions, and told once. A new hero starts with fifteen and ten of the small ones. A town still heals
  you for nothing, and now restores your mana.
- **In the Ring and a Weekly Echo run** there is no bag: a run still has its three draughts, which now restore 35%
  of mana as well as health. Skills cost mana there too. In the Practice Yard they cost nothing.
- **The Wishkin.** Its Heal stance restores mana with every mend (0.4 of the share of health it mends), and with
  nobody hurt it mends mana alone once yours is below nine tenths. Its stance changes only five seconds out of a
  fight (in a town, at once). Its leash is 18 m (it was 12), Heal hovers further from you, and out of a fight it
  wanders and scouts about twice as far. It fetches loot from 16 m (it was 7), about as far as you can see.
- **The Gear tab is called Items**, now that it holds more than gear.
- Key 2 is the Mana Potion's, so a skill can no longer be bound to it.
- Mine to change: every number above, and the names Wishbloom Elixir and Wishing Elixir. Not done here: mana on
  gear (it is a stat of the hero, by class and level, for now).
- `test/mana.test.mjs` (49), `test/use.test.mjs` (67).

### The bags as MapleStory has them, and an event shop with limits (1.99)

Ko Ko, 13 December: "i would like the bag system to be just like maplestory ... Bag expand tokens found in use. Use tab
same as gear tab but need more bag expand tokens to expand. (48 default slots in both gears and use tab, up to 256).
Bag expand tokens to be rarely, mostly from limited time events (not the world events) ... world events can just be
for materials to do alchemy and craft potions or resources for gear stat reroll". Then: "each class will always start
with 48 ... slots shared by class not account ... the limited events should have a limit to how many tokens they can
buy ... The event currency can be earned by filling resource bars (via killing mobs in level range and bosses, with
more from daily bosses) up to a cap every day". And: "please follow maplestory's current example if there are any
doubts".
- **Both tabs start at 48 slots and grow to 256.** The gear tab was 24 (48 at most), the Use tab 4 (12 at most). Both
  are drawn the same way now: a grid eight slots wide, the next two rows crossed out, and under it the count, your
  tokens and an Add 8 slots button.
- **One Bag Expansion Token**, an item in the Use tab. Eight more gear slots cost one, eight more Use slots cost two:
  26 tokens fill the gear tab, 52 the Use tab.
- **Each class's hero has its own bags and its own tokens.** They are in that class's save, so a new class starts at
  48 whatever another has.
- **Where tokens come from.** The event shop: 10 a hero in one event, 30 lanterns each, counted for each class
  apart, so a second class can buy its ten after the first has bought out. And one with each of the Second, Third
  and Fourth Job (MapleStory gives bag slots on job advancement). World events give none now. So the gear tab takes
  three events to fill and both tabs eight.
- **The event shop has limits.** Beside the token: 5 Recasting Sand (40 lanterns, 20 an event), an Anvil Ward (150,
  3 an event) and 5 Wishbloom (15, 20 an event). The token is the cheapest of them. The keepsakes are bought once, as
  before; Tearglass, Immortal Fragments and Wishdust have no limit.
- **Lanterns come from a bar now**, not from chance (it was 6% a kill, one an elite, five a boss, with no cap). An
  enemy within 20 levels of you, above or below, fills it by 1; an elite by 5; a Storied enemy by 10; a boss by 25;
  the first time you beat each boss in a day, by 100. Each time it reaches 100 it pays 10 lanterns, up to 100 lanterns
  a day. The day's four small jobs still pay their 36. The Festival window shows the bar and what is left to buy.
- **World events give Wishbloom and Recasting Sand**: four Wishbloom and as much Sand as a boss of your level, for
  a hero fully part of it. Wishbloom is a herb in the Use tab. A provisioner brews one into two Health Potions, or one
  with two Health Potions into a Greater. Brewing no longer takes scrap.
- **Nobody loses anything.** A hero from before has 48 in both tabs, which is at least what it had. Every Bag Token
  and Use Token it had spent comes back as a Bag Expansion Token, with one more for each of the Second and Third Job
  it has already taken; it is told once. The festival's two old tokens are off the stall.
- **A bug this found, from 1.94.** Loading a hero kept only the first 24 pieces in the gear tab, whatever a Bag Token
  had added: pieces past the 24th were lost on the next load. Every slot is kept now.
- **Where I followed MapleStory, and where I chose.** From MapleStory: slots a class's own; eight slots a coupon; a
  shop limit on each item; currency from monsters within 20 levels and from bosses, with a daily cap. Mine to change:
  the numbers (10 tokens an event, 30 lanterns, the bar's 100 a day), the name Wishbloom, one token type for both
  tabs as you asked (MapleStory has one coupon a tab), and the three job tokens.
- `test/bags.test.mjs` (62), `test/use.test.mjs` (60).

### A trial for the Second Job and the Third (1.98)

The plan Ko Ko agreed on 12 December: "Each advancement is a visit to a master, a short trial, and then every skill
of that job lights up at once." The First Job had its trial since 1.91. The Second was only a choice at the
instructor, and the Third arrived by itself at level 60.
- **The Second Job, at level 30.** Elder Wren still sends the hero to their instructor (A Path of Your Own). The
  instructor now sets a trial before showing the three paths: eight enemies on the Warden's Keep, where a level 30
  hero already is, and then something of the instructor's own comes for them. Dame Ysolde's old Gate-Sergeant
  (Shielded: parry him to break his guard). Kestrel Vane's Old Quickfoot, which she missed three times (Swift).
  Sable's Bailiff, the only thing that ever caught her (Vampiric: do not get hit). Halvard's Glass Sentry, a
  student's work he regrets (Reflective: plain blows come back; two skills crack the mirror). Each trait is that
  class's lesson. Hand the trial in and the paths open; choose, and the subclass's skills come at once as before.
- **The Third Job, at level 60.** Hush, in Lanternrest (Gloomcap's town), sets it: ten in the Hollow, and then The
  Dark Between Lamps, a Swift wraith. Handed in, with the Warden beaten, X and C come together. The level 60 banner
  says where to go, and so do the locks on X and C and the goal under Grow.
- **The fights.** A trial's foe is level 30 (or 60) whatever the map's top level, drawn half again as tall, with its
  own health. Measured with a hero of that level in plain gear: 47 to 62 seconds for the four Second Job foes, 25
  to 77 seconds for the Third across eight subclasses, nobody knocked out. On a shared road anyone there can help.
- **Who is not asked.** A hero who already has a subclass or is past level 30 is not asked for the Second; one who
  has X and C or is past level 60 is not asked for the Third. A new life meets the Second again, as it does the
  First; X and C are kept through rebirth as they were.
- **The story bot** takes both trials in its stride: all four classes still reach level 98 in 3.5 to 3.9 hours.
- Small things: the talents window no longer offers a subclass before the trial (it says who to see); a person
  with a quest in hand can say something other than their offer (the new quests do).
- Claude decided: the foes, their names, kinds, traits and numbers, and the words. `test/jobtrials.test.mjs` (81).

### An elder on every danger map (1.97)

Ko Ko: "Do what you think will give the most fun content (in worthy goals to pursue)."
- **Why.** Each region has a danger map twenty to thirty levels above the rest of it, and nothing was on one to come
  back for but its enemies. Their own words already said something lived there ("Something there likes it that
  way"). Now it does.
- **Six elders**, one at the far end of each danger map, at the top of its levels: The Heartwood (the Old Growth,
  38), The Unquenched (the Smoulder, 58), The Long Watcher (the Long Night, 68), The Voice in the Glass (the Singing
  Sands, 78), The First Cap (the Mother Bed, 88) and The Drowned Captain (the Drowned Stair, 98). Each is a kind of
  enemy that lives on that map, made great, with one of the elite traits. The names are mine and yours to change.
- **A fight of about two minutes** for a hero of its level in plain gear, measured for every one (91 to 130
  seconds; none knocked the test hero out, three took potions). An elder hits less hard than a field boss for its
  level (1.3 times an ordinary enemy, a field boss 1.35) because the fight is twice as long. Each has its own
  health, since a golem starts with five times a wraith's. No damage by a share of health, as everywhere.
- **What it gives**: a sure Ancient piece of its level, Recasting Sand, a Greater Health Potion, and 40 times an
  ordinary enemy's EXP and gold. It comes back for you after 60 more enemies, like a field boss.
- **The region log has a line for it**, after "Set foot on its danger map": six of the seven logs are now seven
  or eight lines, and the last is the one a hero comes back for. A log already paid stays paid.
- **All six: the title Came Back Stronger.** A goal under Explore counts them and names the next. The line on
  beating one says how many of six.
- **Fixed on the way**: a long line in the feed (bottom right) ran left across the hint in the middle of the
  screen; it wraps in its own corner now. The playtest's overlap check failed on 1.95.0 for a reason of its own (it
  waited for the page after a click on a slow runner): it no longer waits there.
- Claude decided: the elders, their kinds, traits and numbers, the log line and the title. `test/fieldboss.test.mjs`
  (45), `test/lookforward.test.mjs` (60).

### One load a region, then no loading screen between maps (1.96)

Ko Ko: "Can you make teleporting across various maps instant without a loading time every map players change? Maybe 1
big load going to each region. I want moving across maps to be instant just like maplestory".
- **What the wait was.** Building a map's scenery takes about a tenth of a second. The rest, a second or more on
  every map change (even back to the map just left), was the loading screen holding until every model was in, every
  shader compiled and the graphics card had gone quiet. That hold was added in 1.52 and 1.58 because without it a
  new map hitched while those arrived.
- **Now that is done once a region.** Arriving in a region not yet loaded this visit, one loading screen (titled
  with the region) stays up while the scenery of every map in the region is built once behind it: the town, the
  roads, the side map and the danger map. That asks for their enemies' and people's models and compiles their
  shaders. It takes at most 6 seconds on top of the usual load (a hero just arrived is safe for 8); on a slow
  machine whatever was not reached is taken in by the region's next loading screen.
- **After that, a map already loaded is shown at once, with no screen**: its scenery is built in the same frame.
  That covers every map of a loaded region, Haven once it has been stood in, and going back to any earlier region.
- Places outside the seven regions (the Wishkeep, the Deep, Lacuna, rifts) load one at a time as before, and are
  then also shown at once when come back to.
- The same on the server world (test/server-world.py, 21 checks: the Greenwood loads once; walking back into it
  shows no loading screen).
- Measured here on a slow test machine with no graphics card: the Frostfall region's one load, then 7 map changes
  in a row with no screen, each a 30 to 100 ms scenery build. Before, each of those was a loading screen.
- Not changed: how long the first load of the game takes.

### A field boss for each region that had no boss (1.95)

The road to 100 has three bosses (the Warden at 38, the Gardener at 68, The Unmade at 98) and four regions with
none. MapleStory's maps have an area boss walking them that anyone there can join in on.
- **Four field bosses (sim/fieldboss.js)**, each at the far end of its region's side map, at the top of that map's
  levels: **Old Mossback** on Thistledown Meadow (level 13), **The White Howl** on Stillwater Tarn (49, Frostbound),
  **The Glass Mother** on the Glass Flats (59, Shielded), **Stormcrown** on Thunderhead Shelf (79, Swift).
- A field boss is an ordinary enemy of its kind made great: 16 times the health, 1.35 times the damage, drawn 1.75
  times as tall, with a name, a gold ring on the map and a Storied enemy's spoils. It is not a boss as the game
  counts bosses: no room, no Nightmare, no cinematic, and nothing about the story's bosses changes. A hero of its
  map's levels in plain Epic gear beats one alone in 15 seconds (Old Mossback) to a minute and a half (The Glass
  Mother); on a shared road anyone there can join in.
- **Its spoils:** a sure Mythic piece of its level, three times a Storied enemy's Recasting Sand, 25 times an
  ordinary enemy's EXP and gold (about a fifth of a level).
- **It comes back for a hero once that hero has beaten 60 more enemies**, so it cannot be farmed by walking out and
  in. On a shared road it is there when anyone present is owed it; a hero who beat it too lately gets its ordinary
  spoils only.
- **The region logs count it**: the Greenwood, Frostfall, Sunscar and Stormspire logs have a line "Beat ..." now, so
  every region's log has a boss of one kind or the other. The map's tooltip on the Waygate's map names it.
- For Ko Ko to decide: the four names and what they are (a great Husk, wolf, scarab and wraith) are mine.
- Tests: test/fieldboss.test.mjs (28).

### Past level 100, levels cost what they did (1.94.1)

My mistake in 1.92.0, found while planning levels 101 to 200. Wishborne and Beyond levels are priced as a share of
what level 99 needs. 1.92.0 re-timed the road to 100, which raised that number 4.4 times, so from 1.92.0 to 1.94.0
every level past 100 took 4.4 times as long as the day before. The Fourth Job waits on 1,000 Wishborne levels, so it
was 4.4 times further away too. Nobody asked for that and nobody was online to meet it.
- **Wishborne and Beyond levels need what they needed before 1.92.0 (endgame.js capExp).** Nothing a hero had is
  changed: their bars were never converted, so they are where they were.
- Quests handed in at level 100 pay about half the Wishborne EXP they did before 1.92.0 (a quest is half a level's
  share now, where it was four). Left as it is: say if you want it back.
- Tests: test/pace.test.mjs (37).
- **Also here, and used by nothing: the plan for the one conversion** (rebirth removed, Wishborne and Beyond levels
  become real levels 101 to 200). `src/sim/convert200.js` is the redesign doc's conversion table as code;
  `tools/convert/dryrun.mjs` runs it over saves and reports what each hero would keep and lose, with Combat Power
  before and after; `docs/design/convert-200-dryrun.md` is the report for six example heroes. No save is touched:
  the game and the server do not import it (test/convert200.test.mjs, 27, checks that too). Ko Ko reads the report
  first.

### Potions you carry, a provisioner in every town, and tokens that make the bags bigger (1.94)

Ko Ko: "bag size can be unlocked from events just like maple (bag size increase token) I also want health potions to
be consumables that players can pick up or craft (new tab in inventory). this tab will be like the use tab in
maplestory, which will also need tokens to expand the bag size."
- **The bag has two tabs: Gear and Use.** Gear is what the bag was. Use holds potions: a kind to a slot, 20 to a
  stack, 4 slots to start.
- **Two potions (sim/consumables.js).** The Health Potion heals 35%, as the belt's always did. The Greater Health
  Potion heals 55%.
- **The belt is still three, eight seconds apart**, so every boss is the fight it was. What changes is where it is
  filled from. In any town it is filled for nothing, as before: nobody is worse off. Out in the world it now fills
  itself from the Use tab, one draught every 1.5 seconds, once 5 seconds have passed since a blow was struck or
  taken. Never with a boss awake, or in a trial. So potions carried are how long you can stay out, not how many you
  can drink in one fight. The potion button shows how many you carry behind the belt.
- **Picked up.** An ordinary enemy near your level carries a Health Potion 3% of the time, an elite 25%, a Storied
  enemy always (and a Greater one a quarter of the time), a boss two and a Greater one. A gilded chest holds one; a
  radiant chest two and a Greater one. A new hero, and a hero from before, starts with five.
- **Bought.** Every town has a provisioner: Sister Odile's stall in Haven (Lark, when she has gone), and Hesta
  Ashby, Sunna, Tavi, Osk, Marlo and Ilse in the six towns, each in their town's way of talking. A Health Potion
  costs 20 gold and 3 a level (170 at level 50).
- **Crafted.** The provisioner brews a Greater Health Potion from two Health Potions and a little scrap (14 at
  level 46). Click a Greater one in the Use tab and the belt takes those first; one on the belt is drunk first.
- **Tokens.** A Bag Token adds four slots to the gear bag (24 now, 48 at most: six tokens). A Use Token adds two
  slots to the Use tab (12 at most: four tokens). A token is used the moment it is got. They come from world
  events seen through (a meteor, a shrine, a Breach): the first one a hero sees through always gives a token, after
  that 15% of the time; and the Frostlight stall sells one of each, once (60 and 45 lanterns). Never bought with
  money.
- For Ko Ko to decide: the numbers above are mine (prices, drop chances, 15%, the caps). Milestones and region logs
  could give tokens too; they do not yet, because you said events.
- Tests: test/use.test.mjs (64).

### Something at every tenth level, and a log for every region (1.93)

Ko Ko, going to bed: "please make sure the game progression is good, player have worth while goals, and you may take
reference to other games (can mainly be maplestory) to ensure players look forward to playing the game." With the
climb at about six hours (1.92), ten levels are 15 to 50 minutes of play, and six of the ten tens had nothing at
their end. A region had a town, roads, a side map, a danger map, glimmers, quests and sometimes a boss, and nothing
said how much of it you had done.
- **Level milestones (sim/milestones.js).** Every tenth level gives a gift, once a hero: a piece of gear of your
  level for your weakest slot (Mythic at 10 and 20; Ancient at 40, 50, 70, 80, 90; an Immortal at 30, 60 and 100,
  the job levels), Recasting Sand (2 at level 10, rising to 20 at 100: 110 in all), gold (600 a ten levels), an
  Anvil Ward at 50 and at 100, and a title at 30, 60 and 100: Roadworn, Far-Travelled, Hundredfold. It is said
  beforehand: from five levels out the level-up banner counts down to it and says what it gives, and the Journal's
  Goals page lists the next one. When it comes it has the middle of the screen, then a line says what the next is.
- **A hero from before** is given the Sand, gold and Wards of the milestones its level is already past, once, with a
  notice (not the gear: a level 20 piece is no gift at level 80).
- **Region logs (sim/regionlog.js).** Each of the seven regions has a log: find its town, walk its road and side
  maps, finish its townsfolk's quests, read its glimmers, beat its boss (the Marches, Gloomcap and the Starfall
  have one) and set foot on its danger map. The danger map is ten to thirty levels above the rest, so a log is
  finished by coming back stronger. The log is on the region's page of the Waygate's map, each line counted, with
  what is still to do; the world page shows "log 3/5" under each region; the Journal's Goals page has a new
  group, Explore, with all seven (pin one to put it on the tracker).
- **Finishing a log** pays once (6 to 20 Sand, 1,500 to 8,000 gold) and gives a title other players see:
  Greenwood Wayfarer, Charwick's Own, Hearth-Guest, Of Good Account, Wick-Blessed, Fair-Winded, Watch-Keeper.
  All seven: Wayfarer of Votum, and an Anvil Ward.
- Both are kept through a rebirth (once a hero, not once a life). Nothing here is bought.
- For Ko Ko to decide: the titles' names are mine; say if any should change. Bag tokens can join the milestones
  when bags grow by token (next).
- Tests: test/lookforward.test.mjs (56).

### A town for every region, and the climb to 100 timed with a hero that plays (1.92)

Ko Ko, in the world map redesign doc: "full towns would be good", and to "the Waygate reaches only towns once every
region has one, so the rest is walked and players cross each other's paths": "Yes that is fine".
- **Six new towns (sim/maps.js TOWNS).** Charwick (the Ashen Marches), Hearthstead (Frostfall), Saltgate (Sunscar),
  Lanternrest (Gloomcap), Windbreak (Stormspire) and Last Light (the Starfall). Each is safe, has a Waygate, stands
  on its region's land with its own buildings and stones underfoot, and plays its region's song. A town stands
  between two of its region's maps, off the road (the road's own portals are as they were), with a way in from each.
- **Their people (sim/story.js).** Three in each town, eighteen in all, each town with its own way of talking:
  Charwick's fire-trade plainness, Hearthstead's welcome, Saltgate's courtesy and counting, Lanternrest's hush,
  Windbreak's shouted shorthand, Last Light's vigil. None of them asked the star for anything: each town is still
  there because of something its people kept doing.
- **Their quests.** Eighteen: in each town a job on the region's road (with its twist), a look at its side map, and,
  for a much stronger hero, its danger map (told so, at the danger map's own level). Twelve new glimmers, two a town.
- **The Waygate and the waystones reach towns only (World.wayReaches).** Haven always; a region's town once you
  have walked into it. Everything else is walked to. The region map says so on each dot, the guide's trail leads by
  town (the Waygate to the nearest town, then on foot), and a world-event call offers the region's town.
  A party member can still be gone to wherever they are (the server sends you; a player cannot ask for it).
- **Knocked out, a hero wakes in the town of the region they fell in** (it was always Haven).
- **On the server world every town is a shared hub**, as Haven is.
- For Ko Ko to know: the towns have no shops, anvil or boards yet (Haven keeps those). Potions and a provisioner in
  each town come with the Use tab, next.
- **A second job on each side map.** Whoever sends you to look at their region's side map has work for you there
  afterwards, late in the region's levels (27, 46, 56, 66, 76, 87), each with its own twist: six more quests,
  twenty-four in the towns in all.
- Tests: test/towns.test.mjs (59). Older checks that travel straight to a field keep the old rule through
  test/helpers/waygate.mjs.

**The climb to 100, timed again.** Ko Ko, going to bed: "please make sure the game progression is good, player have
worth while goals". The pace of 1.88 was set with the farming bot (plain Rare gear, no subclass, one map). Played
through by the story bot (test/contract/journey.mjs: follows the quests, wears what it finds, takes its jobs), the
live game reached level 100 in **36 to 45 minutes**: quests paid four levels' worth each and thirty of them carried
a hero the whole way on 450 kills. Nothing can be looked forward to at that speed, and nobody is on a map long enough
to meet anyone. The "about six hours" in the redesign doc was the farming bot's figure, and wrong for a player.
- **Quest EXP is a half share of a level (CONFIG.QUEST_EXP 0.5; it was 4).** A full-share quest pays half a level.
  Quests are now 28 of the levels to 98 and kills 70.
- **The pace (defs.js LEVEL_PACE), set from the story bot's minutes.** All four classes finish the story at level 98
  in 3.8 to 4.2 hours of play (about 6,900 kills, 65 quests, 0 to 2 knock-outs). Minutes for each ten levels:
  5, 13, 16, 22, 25, 25, 27, 33, 32. Level 10 (First Job) at about 5 minutes, 30 (Second) at 35, 60 (Third) at
  1 hour 50. A person, who reads and looks about, should take about half as long again: 6 hours to 100. A save from
  before keeps how far along its bar it was.
- **A quest is offered two levels before its own (CONFIG.QUEST_LEAD; it was four)**, in one place for the world, the
  trail and the Journal (story.js questOpensAt). With levels taking minutes, four levels early meant a quarter of an
  hour on a map above you. The main story reaches the Keep at level 28 (it was 26).
- **The trail never sends a hero to grow on a map above them (guide.js trainMap; it was: up to two levels above).**
  New heroes were led into the Fen at level 8 and died there, three classes of four.
- **A region's side map takes over three levels into its range**, so the second half of a region is spent somewhere
  new (the Pass from 40, Stillwater Tarn from 46, the Dunes at 50).
- **Twists a map can support.** Cinders asked for three imps caught by one skill, three times, on a map that holds
  three imps: now three ripostes. A Fair Measure (scarabs keep their distance): three in a row. Trim the Wick: a
  leader, the Lamp-Leaner. Star Dust and The Wood That Glows: three at once (four). A Long Way From the City: four
  golems and two ripostes (six and three; one or two golems walk the Hollow).
- **"Wear upgrades" lets go of an outgrown Immortal or set piece (items.js OUTGROWN).** They stayed on for good: the
  story bot reached level 97 in a level 18 set chest with twelve better chests in a full bag. Now they come off for a
  plain piece half again as strong.
- The story bot learned three things a player does: put a side quest down after eight minutes without progress,
  gather enemies for a "catch K at once" twist, and parry a trove's Herald instead of cutting at it (the warrior
  spent most of ten hours doing that, which is what made it look four times slower than the other classes). It also
  reports how many levels came from quests and from kills.
- Tests: test/pace.test.mjs (34).

### Job advancements: skills arrive in batches, at levels 10, 30, 60 and 100 (1.91)

Ko Ko: "rather than unlock 1 skill at a time, i would like job advancements to unlock many skill at once, then players
can feel it is worth while to pursure these skill checkpoints ... like maplestory job advancements". He agreed the
levels from the redesign doc's table.
- **Beginner, level 1:** Q, W and E in the first three levels, as before.
- **First Job, level 10: your class.** R, A, S and the ultimate T, all four at once (they came at 10, 15, 18 and 6).
  Elder Wren's new quest, Someone by the Well, sends you to your class's instructor, who has stood by Haven's well
  from level 10 (it was 20). The instructor sets a test in their own words: a dozen enemies on the Greenwood Trail
  with what you have, and one thing more (the Warrior parries three blows, the Archer drops three in a row, the Rogue
  finishes two on the riposte, the Mage parries two). Hand it in and the four skills light up together, with a banner.
  Until then the bar shows them as "Job".
- **Second Job, level 30: your subclass** (it was 20). A Path of Your Own opens at 30, and the subclass's three book
  skills D, F and Z all come with it (they came at 26, 46 and 66). The Locked Gate no longer waits on it, so the
  story still reaches the Keep from level 26.
- **Third Job, level 60: Enlightenment.** X and C together, once the Warden has fallen (X came at 40; C at 70 with
  the Mycelord).
- **Fourth Job, level 100: Mastery.** The Job Advancement as it was.
- **Existing heroes keep every skill they had.** A hero from before has the First Job already; a subclass chosen
  before 30 stays, and its whole book opens now; X already earned stays, and C comes at 60.
- **What the test bots showed, and what was changed for it.** Four average-skill bots play a new hero of each class
  to the Keep (test/contract/journey.mjs). With the test set in the Fen they died there with three skills, so it moved
  to the Trail. With the subclass at 30 they died on the Ashen Ridge (the rogue five times, against once before), so
  the road's ordinary enemies of levels 20 to 29 have 20% less health and deal 25% less (CONFIG.MOB_PRESPEC); the
  bots now die no more than before and reach the Keep in about the same time (9 to 10 minutes of bot play).
- **Not built yet:** trials as fights of their own, and the Third Job's visit to Gloomcap's town (the towns come
  first). The Third Job arrives by itself at level 60 with the Warden beaten.
- Tests: test/jobs.test.mjs (67); test/helpers/jobs.mjs gives older checks' heroes the First Job.

### The Anvil past +10: tempering, Imprints, Anvil Wards, and Recasting Sand (1.90)

Ko Ko: "I was planning on making stat reroll a lot more rare (on top of the scrap and gold needed, extra reroll cubes
[call it a different name] will be needed, more of which is needed to reroll higher tier gear). I also want the +10
blacksmith system to become like starforce from maplestory, with the chance of breaking the item into dust [dust
maintains stat rerolled and some stars but needs another gear to place the stats]. This will become a worthy goal for
players to try and max their gear which can be quite rng heavy (add some pity)". And his answers in the redesign doc:
checkpoints, not a fixed five levels down; Eternal gear cannot break but still falls; a break gives the stars back;
breaks 1% to 3% from +11 to +15. Built first so that removing rebirth has somewhere to send Starborn.
- **Tempering: +11 to +20 (sim/items.js TEMPER).** To +10 a pass always lands, as it did, at the same price. Past it
  each pass adds more (10% to every stat to +15, 12% to +20: a +20 piece has 2.9 times its stats, a +10 piece 1.8) and
  may fail: it lands 70% of the time at +11 down to 50% at +15, then 40% down to 20% at +20. The scrap and gold are
  spent either way, and tempering costs more again each level.
- **The Anvil's patience.** Every failure at a level adds 10 points to the next try at that level, until it lands.
  +20 never takes more than nine tries; about three on average.
- **Breaks.** A failed pass usually leaves the piece as it was. Now and then it breaks it: 1% of failures at +11
  rising to 3% at +15, then 3% rising to 10% at +20. Each row at Bram's anvil says its chance to land and its chance
  to break before you click.
- **Imprints.** A broken piece is gone and leaves an Imprint: every line exactly as good as it was rolled, its
  reforge, its Potential, its stars, and its + level at the last checkpoint (+10; +15 for a piece that had reached
  it). Press it onto a worn piece of the same slot and main stat, of the same rarity or better (never an Eternal),
  and that piece takes all of it and keeps its own rarity, level, set and effect. The broken piece's own effect is
  lost. Imprints wait at Bram's anvil, are saved with the hero, and can be scrapped for Sand.
- **Anvil Wards** stop one break and are used up only when they do. From Nightmare bosses (1 in 4), sealed Breaches
  (6%; a Warlord's, half), and the Breach's exchange (45 Tearglass, after a level 10 seal).
- **An Eternal never breaks:** where another piece would, it falls back to its checkpoint and stays worn.
- **Recasting Sand.** Every line reroll now takes Sand as well as its gold and scrap (or Essence): 1 for Common to
  Rare, 2 Epic, 4 Mythic, 6 Ancient, 8 Immortal, 10 Eternal. The 30-roll pity stays; the auto-roller stops when the
  Sand runs out. Sand comes from elites (35%), Storied enemies and bosses (always), ordinary kills on a danger map
  (4%), sealed Breaches, the Breach's exchange and scrapped Imprints; stronger enemies and more perilous places
  leave more (1 to 3 by level, one more for each Peril past the first). Reforging and Potentials are unchanged.
- **For existing heroes:** nothing worn changes. Rerolls need Sand from now on, so a hero starts with none and
  finds it in play. The Echo recall still restores a piece to +10 at most.
- Not built yet (they need boss modes): Wards from bosses on Hard. Names (Recasting Sand, Anvil Ward, Imprint) are
  still Ko Ko's to change.
- Tests: test/anvil.test.mjs (37). The older reroll checks get Sand to spare through test/helpers/sand.mjs.

### World Tiers are gone: a place is as hard as it is, for everyone (1.89)

Ko Ko: "i don't believe in the world tier system anymore, as it gets in the way of natural interaction between player
(world 5 players may not be in the same map as world 1). feel free to delete that system". The second release of the
world map redesign.
- **Nothing to choose.** The Waygate's World Tier I to V buttons are gone, and with them the copies of every road
  map on every tier. A place is as strong as it is (sim/maps.js `mapTier`), the same for everyone who walks into it:
  the road to level 99 as it always was, then **Asterfell Peril II**, **the Starwell Peril III**, **the Shattered
  Wilds Peril IV**, and **Caelum, the Deep and Lacuna Peril V**. The strengths themselves (health, damage, Doom,
  pace, elites, loot) are the old tiers' numbers, unchanged, and are called Peril I to V.
- **Everyone not on Nightmare shares the road.** A shared road no longer splits by tier (net/shards.js `fieldBand`),
  so a veteran and a new hero in the Greenwood see each other. Asterfell and the Wilds are shared roads too.
- **The Unmade's fall opens what lies past her** (it opened World Tier II): Asterfell, the Wilds, the Starwell, and
  Breaches, which open in those places at the place's own strength. A banner says so once. A way into such a place
  says "Lv 100 · Peril IV", the region map says it on hover, and the first time a hero walks into one more perilous
  than anything they have beaten, a line says what that means.
- **Nightmare stays, as the one thing chosen**: at the Waygate, Standard or Nightmare. Fought alone, everywhere, as
  before. It opens once The Unmade and The Quiet have both fallen (it also asked for The Unmade on World Tier V).
  With someone else on the map, the place is as it is for everyone.
- **What asked for a higher World Tier asks how far past The Unmade a hero has come** (sim/endgame.js `reachOf`):
  The Unmade, The Herald, The Asker, then The Cinder or one of Caelum's Granted. That gates the rarer wild dragons
  and troves, the Starling, Ember Fox and Frost Hare, the Afterwish title, and what Come Home pays (once at each
  step, where it was once on each tier). The Journal's "World Tier V" goal is "The way past The Unmade".
- **The palace stair** under Asterfell keeps its five strengths: each one cleared opens the next, and it pays as the
  strength it was entered at.
- **Existing heroes keep everything.** A save's old tier choice is let go on loading; what it had opened stays open
  (a hero who had reached tier IV counts as having come that far). Nothing is reset.
- **What this changes at level 100, plainly.** The road no longer scales up to level 100 on a higher tier. Past The
  Unmade the places to fight are Asterfell, the Starwell, the Wilds, Caelum and the Deep (and the whole road again,
  alone, on Nightmare). That is fewer places than before until the regions above level 100 are built.
- Ex Voto shows a thing's drops for where it lives (or on Nightmare); its events page lists what each Peril pays
  and where that Peril is met.
- Tests: test/tiers.test.mjs (33); the older checks that say "on tier III" ask for that strength through
  test/helpers/tiers.mjs, which the game itself never uses.

### The world as a web: regions, a map in the Waygate, thirteen new maps, and a steadier climb (1.88)

Ko Ko: "we should make a map system, rather than our super linear world so that the mmo feel can work ... more
difficult maps that players can stumble into and see other players, just like maple", and "I would like the waystone
to have a region with dots that represents each map showing the mob levels when hovered plus the map name". The first
release of the world map redesign (the plan: the claude.ai doc "Afterwish world map redesign").
- **Seven regions, each one land (sim/regions.js).** The Greenwood (levels 1 to 19), the Ashen Marches (20 to 39),
  Frostfall (40 to 49), Sunscar (50 to 59), Gloomcap (60 to 69), Stormspire (70 to 79) and the Starfall (80 to 99).
  The ten road maps keep their places and levels. Every boss's room, Asterfell and the Wilds sit in their region.
- **Thirteen new maps (sim/maps.js WEB).** Each region gains a **side map** at its own levels, and all but the last a
  **danger map** ten levels or more above it, walked into from inside the region:
  - The Greenwood: Thistledown Meadow (5 to 13, between the Trail and the Fen), The Old Growth (32 to 38).
  - The Ashen Marches: Cinder Hollow (24 to 33, a back way from the Ridge to the Keep), The Smoulder (52 to 58).
  - Frostfall: Stillwater Tarn (43 to 49), The Long Night (62 to 68).
  - Sunscar: The Glass Flats (53 to 59), The Singing Sands (72 to 78).
  - Gloomcap: Sporefall Grotto (63 to 69), The Mother Bed (82 to 88).
  - Stormspire: Thunderhead Shelf (73 to 79), The Drowned Stair (92 to 98).
  - The Starfall: The Black Glass Fields (84 to 92, a second way from the Maw to the Sanctum).
  - Each has its own enemy mix, waystones and two glimmers to read (26 new ones, in the story's voice). A map can be
    drawn as another land than its theme's (`look`): the danger maps borrow the Deep's lands, as places where
    something from below has started to come up. All are shared roads on a server (1.87).
- **The Waygate and the waystones open on a map (main.js renderAtlas).** Votum's page is first the seven regions as
  painted medallions along the road, then a region's own map over its painting: a dot for every map, joined as
  their portals join them.
  - **Pointing at a dot** gives its name, what kind of map it is, its enemies and their levels, how that sits with
    your level, your quests there and (on a server) how many other players are there.
  - **Icons:** a town, a boss's room, a danger map (red), a side map (small), a road. Your place is marked; so is
    every map a quest needs (◆); a map not found yet is a dashed dot that says where to walk in from.
  - **A click travels**, by the old rule: to any map you have walked into. (Towns-only travel waits for the regions'
    own towns: next release.)
- **Every portal says where it leads and at what levels**; a danger map's is marked in red. Arriving anywhere more
  than five levels above you says so once, with what it means.
- **A steadier climb (defs.js LEVEL_PACE, LEVEL_BAND).** "With our current level pacing, please take care of how fast
  players have to switch maps."
  - **Measured before:** a farming bot (three classes, Rare gear of its level) gained a level every 14 to 40
    seconds all the way to 49, outgrew each of the first five maps in 4 to 8 minutes, and reached 100 in 4.4 hours.
  - **Now:** levels need more EXP, most of all early on (4.5 to 7 times up to level 40, easing to 1.2 to 1.6 from
    80). The same bot spends 7, 14, 24, 25, 30, 41, 52, 47, 60 and 65 minutes on the ten road maps: 6.1 hours to 100.
    A person, with quests, towns and bosses, takes about twice that.
  - **Full EXP within 5 levels of you** (it was 3), sliding to the least at 12 apart (it was 10): the good ground on
    a map no longer moves every level or two.
  - Nobody loses a level; a save keeps how far along its bar it was. Quest EXP is a share of a level, so quests
    keep their weight.
- The trail (the guiding line) keeps to the road: it never sends you to a side or danger map to grow.
- A map's own hills (Cairnfold's, Brightwater's, and the new maps') are drawn now: the setting never reached the land.

### Shared roads: meet strangers out in the world, and invite them on the spot (1.87)

Ko Ko: "for an mmo, there is very little opportunity for players to see others online with only the haven" and
"accidental meetings and sending party requests to those you meet is what makes the game fun".
- **The roads are shared (net/shards.js).** Until now only Haven and the Verge were shared; every other map was a
  private copy for each party or lone hero. Now everyone on the same road map, World Tier and New Game+ is in one copy,
  a channel of up to 8. A newcomer joins the fullest channel with room, so people meet rather than spread out, and a
  party is always kept together.
  - **Still a party's own:** bosses' rooms, Caelum's arenas, rifts, delves, the Deep, the Echo Ring, the Wishkeep, and
    Nightmare (fought alone).
  - **Different World Tiers** are separate copies (a foe has one health, so it can't be Tier I for one hero and III for
    another). You still see each other as echoes (below). A party plays together whatever its tiers, in the copy of
    whoever arrived first, as before.
- **Strangers stay strangers.** What a party shares now reaches only your own party on a shared road: a kill's
  rewards, Shield Wall, Hold the Line, Bastion's parry heal, a Guardian Wishkin, the shared Limit gauge, Treasure Sense
  and the Eternal odds. Loot was already each hero's own.
  - **Nobody's kill is stolen:** a stranger who struck a foe is paid for it as a party member would be. One who only
    stood by gets nothing.
  - **Knocked out:** you get up at the map's entrance while someone of your own party still stands; on your own (or
    with your whole party down), you wake in Haven, whoever else is on the map.
- **Meeting someone.** When a stranger arrives you're told ("Wes, a level 12 Warrior, is on this road too"), with a
  one-time tip. Strangers' name tags have no health bar; your party's do.
  - **Right-click another hero** (squarely, never while steering): their name, class, level and title, and **Wave**,
    **Invite to a party** (or **Ask to join** theirs) and **Inspect**.
  - **An invite is answered where you are:** a small card with **Join** or **No**, no need to open the players list.
- **Looking for a party.** In the players list (O): what for (levelling, quests, a Breach, a wild dragon, a boss,
  anything) and where (a road you know). It shows over your head and in everyone's list for 15 minutes, or until your
  party is full. The choices are fixed, with no free text, since there is no moderation yet.
- **Echoes.** Heroes on the same map in another channel or on another World Tier are drawn faint and pale, named
  "channel 2" or "World Tier 3", so a road never looks emptier than it is. Right-click one to invite them; once in
  your party, **Go to them** takes you into their channel.
- **World events.** A wild dragon about to land, or a Breach opening, on a shared road is told to everyone who could
  walk into it (same tier, at most once every two minutes), with **Go there**. For a minute and a half, travellers to
  that map arrive in that channel first.
- The players list shows each player's channel.
- **Measured** (tools/perf/serverbench.mjs, 24 players): 9 copies instead of 16, 5.0 ms a step on average (5.2
  before), 12.5 ms at the worst 1% (the same), 962 KB/s sent (880 before).

### Ready for a playtest: a Feedback button, a quiet log, a Playtester title, and fresh starts online (1.86)

Ko Ko: "i need feedback on where we could improve ... from other real players". Not a public launch: a small,
invited playtest on the server world, with its passcode shared only with testers.
- **Send feedback (top left, on a playtest server).** Pick what it is (a bug, something confusing, an idea, or
  something you loved) and write a few words. The server adds who sent it, where they were, their class and level;
  the game adds its frame rate, the screen size, the graphics setting and the quest being followed, so "it lagged
  here" or "I got lost" comes with the place and the machine. One every 20 seconds, up to 1,200 characters. The
  dialog stays open until the server has it, and says why if it could not send.
- **A quiet log of each visit (server).** When a tester leaves, one line: how long they stayed, the levels from and
  to, the places they went, where they stopped, what felled them, the quests and bosses finished, and the quests
  still open. Nothing else is recorded. Both go next to the accounts, as feedback.jsonl and sessions.jsonl.
- **tools/playtest-report.mjs** turns the two into a short report: visits and testers, median visit length, how far
  testers got, where visits ended, the quests open when they stopped (the likeliest walls), what felled them, the
  classes played, and everything testers wrote, grouped by kind.
- **The Playtester title.** Every hero who joins while the server is a playtest earns it, and keeps it afterwards.
  The game says so a few seconds after arriving.
- **Online characters start fresh.** Bringing a character over from a browser save is closed (as Ko Ko chose), so
  every tester starts level. The server can open it again with IMPORT=on; a playtest ends with PLAYTEST=off. Both are
  in the runbook (section 4b).
- **How many players.** Measured with tools/perf/serverbench.mjs on a slow test machine: 24 players take 5.2 ms of a
  50 ms step on average (12.5 ms at the worst 1%); 40 take 9.5 ms (25.6 ms, with worst steps of 44 ms) and send
  1.4 MB/s. 24 stays the limit: plenty for a playtest, and going past about 32 needs work on the server first.
- A space typed in a text box near a fishing pool no longer casts the line.

### Clicks that land, chests on dry ground, thieves that turn, and subclass cards worth framing (1.85)

Ko Ko's notes from this afternoon.
- **Houses are only as solid as their walls (sim/housefoot.js).** "many buildings have still invisible boxes that get
  in the way of many movement commands".
  - **The cause:** a house's solid box was the box its building is fitted into. The building is scaled evenly to fit,
    so it filled one side of the box and fell short of the other. Haven's cottages stood 3.6 to 4.3 m wide in boxes
    5.2 m wide: up to 0.8 m of nothing on each side that you could not walk into.
  - **The fix:** the game now works out which building stands on each house (the same choice the picture makes) and
    makes its walls the solid box. Each building's size and wall footprint was measured from its model by
    tools/measure-buildings.py. Haven alone loses over 5 square metres of invisible wall.
  - Every town, Asterfell, the Wishkeep's cottages and halls, and Bram's yard work this way.
- **Clicks on something solid, and walks beside it (World.freeNear, lineFree).**
  - **A right-click on a house, the well or a rock** walks you to the free spot nearest it, on your side if that is as
    near. Before, the target was a spot inside it, and the hero walked round and round.
  - **Whether the way is straight** is now decided by the real shapes, not the walking grid. The grid is a metre a cell
    and padded 0.6 m, so it called the ground a metre and more from every wall blocked. A hero by a house, or walking to
    a spot beside one, went the long way round or paced. The grid's paths also cut any corner the real shapes allow.
  - **The Wishkin no longer takes your clicks.** A right-click only pats it if it lands squarely on it, and never while
    you are steering. Since 1.84 it wanders around you, so clicks meant as moves were patting it.
- **People are picked by how tall they are drawn.** "when i tried to click the face of the job advancement npc it
  doesn't work". A person's click area stopped at 1.95 m. It now reaches their drawn height; Bram is 2.15 m.
- **The land's water is known to the game (sim/landwater.js).** "I also see chests spawning on lakes". The ponds, ice,
  glowing pools and holes into the stars were laid out by the picture alone. The layout now lives in the game, the
  picture draws the same pools, and a chest never lands within 1.2 m of one.
- **Thieves read as thieves, and turn when cornered.** "the wire-gut from the early side quest and some elites only
  runs away (a bit weird not sure if its a bug)". It is the quest's thief twist (1.80): the thief runs with what it
  took, and you catch it.
  - **Now it says so:** its bar reads "Thief · catch it", a gold ring under it closes as its time to get away runs
    out, it shouts "Stop, thief!" as it bolts, and the first one explains itself.
  - **Cornered:** once it has lost half its health, a quest's thief stops running and turns to fight for what it took.
  - A Wishthief has no blows, so it keeps running and spilling gold.
- **A chime when a quest is ready to hand in.** "can you play a pleasant sound when quests are completed? (before turned
  in for rewards)". The old two soft harp notes went unheard in a fight. Now a bright rising harp run plays, with a
  celesta and glockenspiel over it and a soft bell to close.
- **The subclass cards are framed.** "the sub-class frames could look much better".
  - **The frame:** each card is framed in its path's own colour, the colour of its skills and form, with a fine inner
    frame and corner marks.
  - **The portrait** runs to the card's edges and fades into it. The name sits over its foot, glowing that colour.
  - **The ratings** are bars in that colour. The button is in sentence case.
  - **Hovered or picked,** the frame lights and the portrait leans in.

Checked in test/land.test.mjs (23).
- **Houses:** every house in four maps knows its building and is as solid as its walls, and the picture and the game
  choose the same buildings.
- **Chests and water:** no chest out of more than 60 lies in water, and the water is the same on every machine.
- **Clicks and walks:** a click on the well walks to its near side at once, and a walk a hand from a house's wall goes
  straight.
- **Thieves:** a thief shows its time, is cornered at half health and fights. A Wishthief keeps running.

Principles: P1, P8, P11, P13.

### The bar opens row by row; a Wishkin you can read, with a mind of its own; shots that lead (1.84)

Four of Ko Ko's notes from this morning.
- **The skill bar opens row by row (sim/classskills.js SLOT_LEVELS).** Ko Ko: "Can you unlock skills down the column
  before going to the next row? Now its like q then a then something". He chose row by row. The bar now opens in
  reading order: Q at 1, W at 2, E at 3, R at 10, then A at 15 and S at 18, then the subclass's D, F and Z at 26, 46
  and 66. T stays at 6. Every skill stays on its key; only the levels move.
  - The same order holds for every class, subclass and form, set where the kit is built, so no data can disagree.
  - For a warrior, Lunge now comes at 2, Rising Cut at 10 and Whirlwind at 15. Each class's escape on E stays at 3.
  - A hero below 15 who had put points into A gets them back to spend.
  - X and C still open with their Enlightenments, as Ko Ko chose.
- **You can see the Wishkin's stance (sim/kin.js STANCES).** Ko Ko: "can u add visual clearity to show what mode the
  wishkin is in? (dps, heal or tank)". Each stance has the colour its role has in other games: Attack red with a
  sword, Heal green with a plus, Guard blue with a shield.
  - **On the Wishkin itself:** a round badge over it, a ring under it and a soft glow round it. Friends see yours
    too.
  - **On its chip:** the same icon, filled in the stance's colour.
  - **In its tab:** each stance button and column carries the colour and its role (damage, healer, tank).
  - **Changing stance:** the stance's name rises over the Wishkin in its colour, with a burst of that light.
- **The Wishkin goes where the fight is.** Ko Ko: "the wishkin also doesn't have good ai, and is always stuck with the
  player".
  - **Attack:** it runs to its foe (at 11 m/s), circles it facing it, and strikes once it is close.
  - **Heal:** it flies to whoever it looks after and hovers on their far side from the nearest foe.
  - **Guard:** it steps out in front of you, as in 1.83.
  - It never strays more than 12 m from you.
  - **Out of a fight:** while you walk it sways from side to side and now and then scouts ahead of you. When you stand
    still it wanders off a few metres to look about, then comes back. This part only changes the picture.
- **Auto-aimed shots lead a moving target (sim/aim.js leadAt).** Ko Ko: "the skill-shot skills (with auto aim) would
  miss targets that are running around quickly".
  - **What leads:** any skill that takes time to arrive. That covers bolts, kunai, orbs, ricochets, flintlock shots,
    thrown and rolled signature skills, and meteors and anything else that lands after a wait.
  - **How:** it aims where the foe will be when the shot gets there, worked out from the foe's last step: at most
    1.2 s or 6 m ahead.
  - **What doesn't lead:** a foe that blinked or was flung. Instant swings, thrusts and strikes also aim where the foe
    stands, as before.

Checked in test/skillkeys.test.mjs, test/kin.test.mjs and test/aim.test.mjs.
- **Skill keys:** every class and all twelve subclasses open row by row, and the A refund works.
- **The Wishkin (8 new checks):** Attack runs to its foe, strikes, circles it, faces it, keeps to its leash and comes
  home after. Heal hovers beside you, away from the foe.
- **Aim (6 new checks):** a shot leads a running foe, an instant skill and a flung foe don't, and the led shot hits a
  foe running across your line where one aimed at its old spot misses.

Principles: P1, P2, P5, P8, P11.

### Foes chase the Wishkin; boss fights like a film (1.83)

Ko Ko said yes to foes really chasing the Wishkin in Guard, and asked: "can you make boss fights more cinematic (like in
combat)".
- **Guard now draws foes (sim/kin.js).** In a fight, a Guarding Wishkin steps out up to 2.2 m in front of you, toward the
  nearest foe. Every ordinary foe, elite or Storied foe within 7 m of it turns on it. They chase it, wind up at it and
  strike its Ward instead of you.
  - **The Ward:** each blow takes the full hit, softened by your armour (and Nightmare's share where it applies). Shots
    aimed at it hit it, and so do blows brought down on it from above.
  - **You can still be hit.** If you stand where a swing or a charge lands, it hits you too (P8).
  - **When the Ward breaks,** the Wishkin comes back to your side and the foes it held come for you again. After 10 s
    it is back out, drawing them again.
  - **Where to see it:** a rose ring turns under every foe it holds, and its call sends a rose ring out from it.
  - **Bosses keep their eyes on you.** Their fights are built around you: cages, tethers, marks that follow you. Against
    them, Guard still takes its share of every blow. Camps that aren't fighting are never woken by it.
- **Boss fights are cinematic while you fight (ui/bosscine.js).** None of it takes control, pauses or slows the game
  (P1, P13).
  - **Its entrance:** the first time you meet a boss, black bars slide in. The view swings toward it and pulls back so
    you both show, and its name and title come up in the lower left over drums and horns. Meeting one of its kind again
    shows only its name, quickly.
  - **The fight:** the view leans a little toward the boss, more the farther away it is (at most 3.5 m). It pulls back
    and darkens at the edges while the boss winds up a blow of 1.2 s or longer, so the whole danger shows.
  - **Its turns:** a new phase, its rage or half its health gone brings a flash, a quick push in and a chord.
  - **A stagger:** a gold rim and bells.
  - **Its fall:** bars, a flash, the view swinging onto where it fell, then its name and "falls".
  - **Settings:** a new choice under Display. **Boss fights: Cinematic or Calm.** Calm keeps only the name and the
    music. It is the default when your system asks for less motion.

Checked in test/kin.test.mjs (19 new checks) and test/bosscine.test.mjs (18).
- **The Wishkin (19 checks):** it steps out between you and the foe, holds the foe, and is chased while you stand
  aside. Blows land on its Ward and not on you; you're struck too only standing in the swing. Shots hit it. A broken
  Ward lets everything go, then it holds them again. It never holds a boss, never stays out of a fight, lets go on a new
  stance and wakes no sleeping camp.
- **The boss moments (18 checks):** the entrance plays once, then the short one; the lean stays within its limit, and
  it pulls back and darkens for big blows. The turn, stagger and fall play, and the view settles back. A far or waiting
  boss is not your fight. Calm never moves the camera.

Principles: P1, P3, P8, P11, P13.

### The Wishkin fights beside you (1.82)

Ko Ko: "i would like the wishkin to do something rather than just cosmetic, maybe different modes where it can heal, deal
damage or tank (like ffxiv chocobo) that can be leveled and geared". He chose stances on one key, each acting on its own;
its own levels; three gear slots of its own; and that it fights everywhere. All of it is in sim/kin.js.
- **Three stances.** U (or the new chip beside your health) goes round Resting, Heal, Attack and Guard. A stance only
  works while the Wishkin is out and you are in a fight.
  - **Heal:** every few seconds it mends whoever near you is hurt most, you or a friend: 2% of their health at level 1,
    7% at level 20. When you fall below a third, it gives a big mend of three times that (every 20 s).
  - **Attack:** it strikes your target, or the nearest foe within 9 m of you, every 1.4 s. Each strike is 28% of your
    attack damage at level 1 and 85% at level 20. A strike is never a skill, so it sets off no chain reactions or
    signatures.
  - **Guard:** it takes a share of every blow aimed at you into its Ward: 16% at level 1, 30% at level 20. The Ward
    holds 55% to 150% of your health. When it breaks, the Wishkin catches its breath for 10 s. The chip shows the Ward.
    This is how "tanking" works in a game where enemies only go for heroes. If you want foes to really chase it, that's
    a bigger change, and it's yours to decide.
- **Its own levels, 1 to 20.** It earns EXP from the foes it sees you down (a boss is 40 EXP, an elite 5, a foe 1).
  That's about 14,800 EXP in all, a few evenings of play. At levels 5, 10, 15 and 20 each stance gets a choice of two,
  such as Deep Mend or Quick Mend, Pounce or Harry, Thorns or Bell, and Last Stand or Guardian. You can change them out
  of a fight, for free.
- **A collar, a charm and a bell.** Bosses drop one about one time in four, Storied foes sometimes, and elites now and
  then. Each piece has one to three small lines: Bite (Attack damage), Warmth (mending), Fur (Ward), Pace (acts more
  often) and Shelter (Guard's share). Pieces you don't want can be let go for a little Wishdust.
- **The Wishkin tab** in the Inventory shows its level, its stance, what each stance does in real numbers, its choices,
  its gear and what it has found. Its progress stays through rebirth.

Checked in test/kin.test.mjs (40 checks: the stance key goes round; Heal mends only in a fight and only the hurt, with
the big mend below a third; Attack goes for your target first and never a far foe; Guard takes its share until its Ward
breaks, then nothing while it recovers, then it is back; the level curve, and EXP only while it is out; the choices
lock by level, can't change in a fight, and work (Deep Mend, Thick Fur, Heavy Paws, Last Stand, Thorns, Answer,
Harry); its gear rolls, can be worn, taken off and let go; drops; it is saved and kept through rebirth).
Principles: P1, P2, P3, P6, P11.

### Clicks that walk, a steady opening, a plainer last card (1.81.2)

- **Ko Ko: "clicking on the track near the black tree opens the field (similar everywhere else). can we greatly improve
  all the movement command inputs".** The keep's fields and mine were picked as an invisible post 6 m tall and 3 m round.
  A field lies flat, but the post stood up over it on the screen and caught clicks on the ground drawn behind it, like
  the track past it. Now:
  - A field or mine is picked by its own ground (the box round what is drawn of it, in its own turned frame) and by what
    is drawn of it standing up.
  - A hall is picked by its building as drawn, not by a cylinder wider than the building.
  - Anything else picked wide (the Hearth, the Seraph, the boards, the Echo Ring, the cracks) is picked by its own
    ground or close to what stands there, not by a round-ended post as wide as its reach.
  - I checked a grid of clicks over the keep in a browser: the track beside a field walks, and clicks on the field
    itself still open it.
- **Ko Ko: "bram message keeps moving as the tips appears or disappears which is hard to read".** Bram's line was
  stacked on the opening's tip, so it dropped when a tip went and rose when one came. Now the tip's place is kept free
  while the opening runs. The panel holds one width and height, and each new line fades in where the last one was.
- **The opening's last card** (Ko Ko: "just keep it simple like uncovering the mystery of this world or finding where
  the world has gone"): "Nobody remembers where the rest of the world went. Someone has to find out."

### The Wishkin stays put (1.81.1)

Ko Ko: "the rabbit png can be dragged". A click that moved a little could pick up the title's Wishkin as a picture and
drag it across the page. It can no longer be dragged; clicks still make it hop.

### Two rebirths max everything (1.81)

Ko Ko: "improve the rebirth compensations greatly (make it at most 2 rebirth to max everything)". Everything rebirth
grows is now full by the second:
- **Starmarks:** a rebirth gives at least 193, half of what every perk costs at its cap (386). Two rebirths buy every
  perk to the top, however short the lives were. Wishborne levels and the gear you give up still add more. (It was 10,
  plus about 10 to 35 from Wishborne levels and gear.)
- **The account's EXP:** +25% for every hero on the account a rebirth, full (+50%) at the second. (It was 5% a rebirth,
  full at the tenth.)
- **Ember:** at least 75 a rebirth, up to 80 for a great deal of gear given up. Two rebirths and The Breath Below's 8 are
  the 155 that the deepest Depth, The Quiet, asks for. (It was up to 45, usually about 25.)
- **The Wishkeep's faith from rebirths:** 100 a rebirth, full (200) at the second. (It was 20, full at the tenth.)
- **Weapon glows:** Second Dawn and Twice Wished (it was Thrice Wished) at the first rebirth; Evermore and The Star
  Remembers at the second. (They were at 1, 3, 5 and 10.)
- **Heroes already reborn** are topped up the first time they load. Their first two lives get the new Starmarks and
  Ember, less what those lives gave, and any glows they are owed. Perks already bought are kept. A banner says what came.
- Fixed: a hero with no rebirth record at all could have its Ember come out as not-a-number after its first rebirth.

Checked in test/rebirthfull.test.mjs (19 checks: two rebirths from nothing buy every perk to its cap, with all four
glows and the deepest Depth's Ember; the account's EXP and faith are full at the second; a hero reborn three times
before is made up to two lives' worth exactly once and keeps its perks; one reborn once is made up to one life; one
never reborn, or already past it, is left alone). Principles: P2, P9, P11.

### Quests with a twist (1.80)

Ko Ko: "can we make the quests feel fun rather than a chore". 41 of the quests were "kill N of X", with counts up to
25, and almost none used the combat. He chose fewer kills and a twist on every one of them, the main story's included.
- **Fewer kills:** about 40% fewer. Twenty-five is fifteen now, ten is six, and no kill quest asks for more than 15.
- **One twist on each** (sim/questtwist.js), written into the quest with a line at the end of the offer, in its giver's
  voice:
  - **A leader** (10 quests). Partway through, their leader comes for you: a named one with one elite trick, such as
    Greymuzzle (Swift), the Foreman (Shielded), the Precentor (Reflective) or Maelis's Second (Vampiric). It drops what a
    Storied enemy drops.
  - **A thief** (7). One of them carries something and bolts, such as the Belled Hog, the Wire-Gut or the Page-Eater.
    Catch it before it gets away. If it does get away, it comes back a little later.
  - **Parries** (7). Turn N of their blows aside. The Road Out asks for two, the way Bram taught.
  - **Ripostes** (3). Finish N of them with the parry's riposte.
  - **Several with one skill** (7). Catch K of them with one cast, N times.
  - **A streak** (7). K in a row, each within six seconds of the last.
- **A quest is ready when its kills and its twist are both done.** The tracker, the Journal and the quest's offer show
  the twist and how far along it is. Each step pops up with the rest of the quest's progress. The quest arrow leads to a
  leader or thief while it is on the map.
- **Old saves:** a quest already taken keeps its kills and waits for its twist. One already done or ready stays as it
  is.
- The journey bot (test/contract/journey.mjs) now parries as a blow is about to land, and holds its attacks to let one
  swing when a quest still wants parries.

Checked in test/questtwist.test.mjs (43 checks: every kill quest has a full twist; no count over 15; parry and riposte
twists only on enemies whose blows can be parried; each kind counts only for the right enemy on the right map; a
leader comes once, at the right point, named and with its trick; a thief bolts, gets away, comes back and is caught; a
streak resets after a pause; the quest is ready only with both parts; old saves). Principles: P1, P2, P5, P8, P9, P11.

### A last opening card with a question in it (1.79.2)

Ko Ko on 1.79.1's last card: it "lacks mystery to arouse player's curiosity". It now reads "Up on the mountain, a
whole city is still waiting to hear your name." The story pays it off later without the card giving anything away:
Asterfell is held in glass on the Queen's child's naming day, and its herald has never finished reading the
proclamation.

Also: the Wishkin on the title takes no click while it is in the air (Ko Ko: "only let players click the rabbit after
it lands from a jump so it won't spazz out"). A run of hops now counts from each landing.

### A hopping Wishkin, a plainer opening, Techniques when they matter (1.79.1)

Three notes from Ko Ko:
- **"Can you make the rabbit jump when clicked on, and make a cute sound? It would be good to have small easter eggs."**
  Click the Wishkin beside the title: it squashes, hops and lands, with a springy squeak (made in the browser, no sound
  file). Each hop in a quick run is pitched a little higher, and every fifth is a backflip with a sparkle run up the
  scale. With reduced motion on, it only squeaks.
- **"Nineteen years later in the opening scene seems random."** It was a number nothing before it explained. The last
  card is now about you: "You grew up there, and a little light grew up with you." A minute later, the opening has you
  name that light.
- **"Techniques module should not be shown too early to avoid overloading the players at lv 20."** The Techniques panel
  in the Talents window stays hidden until you clear your first Nightmare rank, which is when your first point arrives
  and the game announces it. Until then the Goals page (from the Nightmare tier) says how to earn one. The riposte and
  Momentum work from the start as before, and the parry key's tooltip explains them.

### Sword moves of their own (1.79)

From the list Ko Ko agreed on: the sword animations from Quaternius' Universal Animation Library 2 (CC0). Six of its
clips, moved onto the seven sword bodies (the Warrior, and the Berserker's, Bulwark's and Samurai's subclass and form
bodies) with tools/models/retarget.js, so skills that all looked like the same Cleave now move differently:
- **The parry raises a guard** (Sword_Block) the moment Space is pressed, and **the riposte cuts out of it**
  (Sword_Regular_B). Bodies with a bow, a staff or daggers keep their own hands.
- **Every sword dash** (Breakthrough, Swift Step, Crimson Rush) is a draw-cut out of a low crouch, held low through the
  dash (Sword_Dash). The clip travels two metres on its own; it is kept in place, since the game already moves the hero.
- **Bloodletter** (Berserker, Q): a spinning step into an overhead cut driven down (Sword_Regular_C).
- **Rend** (Berserker, Z): a rising cut (Sword_Regular_A).
- **Shield Bash** (Bulwark, Z): the off arm driven out (Shield_OneShot).
- **Mirror Stance** (Samurai, X) takes the guard too.
- Any body without one of these clips falls back to the move it had before (a new `or` in the move table), so nothing
  stands still. Each body grew by 38 to 77 KB.

Checked in test/weapons.test.mjs: each sword body carries its UAL2 moves, and every move with a fallback ends on a clip
the body has. Credited in ASSETS.md and on the Credits page. Principles: P1, P8, P11, P14.

### The Frostblade's guard drawn again (1.78.1)

- **Fixed:** 1.78's riposte used the same event name as the Frostblade's guard ("riposte"), so her guard's ring of ice
  spikes was drawn as the new parry's slash. The parry's is now its own ("parryRiposte").
- A check in test/technique.test.mjs now fails if the renderer handles any event name twice. Principle: P11.

### The parry, made worth it, and Techniques (1.78)

From the list Ko Ko agreed on: parrying "is not very satisfying or fun right now, and is usually ignored by players",
and "Techniques: one per Nightmare rank cleared, on a tree that can't be filled".
- **Every parry strikes back (the riposte):** 150% of your Q at whoever struck, at once; a perfect parry, 250% and a
  sure crit. The world on screen holds for a few hundredths of a second as it lands (the simulation never pauses).
- **Momentum:** each parry gives a stack (a perfect one gives two): your skills strike 8% harder for each, up to 3,
  for 6 seconds. The stacks show on the parry key. A skill's own damage only: basic attacks, damage over time and
  chain reactions are not raised.
- **A parry breaks a boss's guard one parry sooner** than before.
- **Techniques (sim/technique.js):** a point for every Nightmare rank you clear (each rank once, whatever the boss),
  spent in the Talents window. Eight tiers of two; tier N opens at N points; one technique in each tier, so the tree
  can never be filled (P4). Changing them is free, out of a fight. The sixteen: Riposte Chain or Iron Riposte; Momentum
  Mastery (up to 5) or Long Momentum (12 s); Deflection or Arrow Catch; Shadow Step (rolling through a blow counts as a
  parry for Momentum) or Tempo; Breaker or Exploit; Wide Guard or Precise Guard; Retaliation or Executioner; Release
  (at full Momentum the next skill spends it all to strike 60% harder) or Second Wind.
- **No share of a boss's health anywhere** (Ko Ko's rule): every riposte and technique is a multiple of your own
  damage.
- **The Goals page** lists Techniques with the next step. The parry key's tooltip says what the riposte and Momentum
  do and lists the techniques taken. They stay through rebirth.

Checked in test/technique.test.mjs (35 checks: the riposte, a perfect one harder, Momentum's stacks, cap, raise and
end, guards broken sooner, points once per rank, the tier rule, one technique a tier, no change in a fight, rebirth,
and each of the sixteen). Principles: P1, P2, P4, P8, P11.

### The Chain Codex (1.77)

From the list Ko Ko agreed on: "Chain Codex: hidden chain reactions between pairs of a subclass's own skills, with
hint pages and a title for finding them all."
- **Four hidden pairs for every subclass (48 in all, sim/codex.js):** one skill, then another within 2.5 seconds, and
  something happens that neither does alone. Examples: Bloodletter then Breakthrough bursts the blood where you land;
  Spirit Song then Call Spirit makes every spirit loose at once; Shadowstrike then Ambush brings Shadowstrike back sooner.
- **Nothing on the skills says which pairs they are.** They are never a follow-up's pair or the job's combo, so each
  is something new to find. The pairs are Q then E, W then Q, E then W, and Z then E, each with its own effect.
- **The Journal has a Chain Codex page.** Each pair not yet found shows a hint; a found one shows its name, its two
  skills and what it does. The page also counts how far along the class's other subclasses are.
- **The first time a pair goes off it is found and announced,** and it stays found through rebirth.
- **Titles:** all four of a subclass's give its title (Bloodscribe, Dawnscribe, Bladescribe, Wyrmscribe, Windscribe,
  Leafscribe, Shadescribe, Starscribe, Powderscribe, Flamescribe, Rimescribe, Leyscribe). All 48 give
  **Keeper of the Codex**.
- **The Goals page** now lists Enlightenment, Skill Awakenings and the Chain Codex, each with its next step (for the
  Codex, the next hint).
- **The Practice Yard** sets pairs off but does not count them as found.

Checked in test/codex.test.mjs (125 checks: every pair goes off and is found once, none is a follow-up's pair, too
long between the two does nothing, the titles, rebirth). Principles: P3, P5, P11.

### Skill Awakenings (1.76)

From the list Ko Ko agreed on: "Skill Awakenings: each skill awakens after a tracked feat, changing what it does".
Every subclass has four (sim/awaken.js): Q, W, E, and its form (R) as it begins.
- **The feats are counted as you play:** Q by 600 enemies struck, W by 400, E by 150 uses, R by 30 forms taken.
- **On the bar,** a thin bar under the skill fills as the feat counts.
- **The tooltip** names the Awakening and the feat, but not what it becomes.
- **At the count, the skill awakens for good.** It is announced, marked on the bar, and kept through rebirth.
- **Awakened skills do something new:** leap on to more enemies, pull them in, leave a trail or a field, shield you,
  open an enemy up for your next blow, give themselves back on a kill, burst again a moment later, or burst as the
  form begins. Most change what a skill is for (packs, setting up, staying alive) more than its damage on a lone boss.
- **The Practice Yard** has a switch for all of them at once ("All awakened") to try.

| Subclass | Q | W | E | Form (R) |
|---|---|---|---|---|
| Berserker | Exsanguinate | Maelstrom | Bloodrush | Red Dawn |
| Bulwark | Rebound | Sanctuary | Shield Rush | Aegis Dawn |
| Samurai | Flowing Draw | Full Moon | Wind Step | Saint's Entrance |
| Sharpshooter | Wyrmbound Arrow | Hunter's Calm | Caltrops | Wyrm's Welcome |
| Windrunner | Gust Front | Arrow Rain | Featherstep | The Eye Opens |
| Grovekeeper | Ironbark | Chorus of Thorns | Leafstorm | The Grove Wakes |
| Assassin | Executioner | Lotus Draw | Shade Step | Reaper's Toll |
| Shadowdancer | Ricochet Glass | Deep Shadow | Night Cut | Eclipse Rising |
| Corsair | Scattershot | Lucky Streak | Boarding Party | Ghost Broadside |
| Pyromancer | Wildfire Chain | Fire Wall | Ember Step | Rebirth Flame |
| Frostbinder | Splinter | Glacial Path | Cold Snap | Winter Wakes |
| Ley Mage | Arc Bolt | Circle of Binding | Phase Step | Ascension |

Measured on the average-player bench with all four (test/bench-dps.mjs AVG=1 AWK=1): from 0% to +11% on a boss, by
subclass (the Corsair's Lucky Streak was cut to half a shot to bring it there). They are sideways more than upward
(P3). Two things found and fixed while measuring:
- **Casks were worth too little.** A powder cask set down by Jackpot Volley (1.74.38) carried the skill's base
  number instead of what the shot dealt, so it pushed real casks out early. Both Jackpot Volley and Lucky Streak now
  carry what the shot dealt.
- **Assassin killing blows.** A killing blow is checked before the enemy is marked fallen, so Black Flower (1.74.38)
  could never go off. It now can.

Checked in test/awaken.test.mjs (105 checks: every one of the 48 does what it says once awakened and nothing before,
the feats, saving, rebirth). Principles: P3, P5 (the next goal on every skill), P11.

### Enlightenment: the X and C skills (1.75)

Ko Ko: "I would like these 2 skills on every subclass to be extra special with even more unique effects and chaining,
to make it worth while to chase and unlock." And on 9 December he decided how they open: "Enlightenment can be a
condition to unlock new skills, met from reaching certain levels and beating difficult bosses", and "unlocked skills
will not be lost from rebirth". So, in sim/enlight.js:
- **The First Enlightenment** (level 40 and the Warden beaten) opens **X**. **The Second** (level 70 and the Mycelord
  beaten, after the First) opens **C**. Each is earned once, announced, and kept for good: a rebirth keeps both, and
  any subclass of the class has its own X and C. A hero who already meets the terms gets them the moment the game loads.
- Until then the X and C places on the bar show only what opens them (level and boss, each marked done or not), and
  nothing of the skill, so nothing is spoiled.
- **How each pair works:**
  - **X sets something up and primes enemies** for the subclass's own chain reaction.
  - **C pays it off.** Cast while X's work still stands, C does more (its "with X" line), and the bar lights C to
    say so.
  - **Both set off chain reactions of their own** on primed enemies, like every other skill of the kit (24 more
    reactions in sim/chains.js).
- **The Practice Yard** opens X and C to try before they are earned.

| Subclass | X | C | C with X |
|---|---|---|---|
| Berserker | **Blood Tether**: Bind three enemies in blood: a quarter of every blow on one falls on the others. | **Crimson Rush**: Rush and carry them with you, then slam: Gashed enemies take half again. | With Blood Tether: every bound enemy is dragged to the slam too, and takes it twice. |
| Bulwark | **Sunwall**: A wall of light: shots turned back, and whoever crosses it is Taunted. | **Judgment Bell**: Toll a bell of light round you: stuns, and Taunted enemies hear it twice. | With Sunwall standing: the wall tolls too, then rolls 6 m forward as a wave of light. |
| Samurai | **Mirror Stance**: Counter stance: turn a blow aside and cut everything round its striker. | **Hundred Blossoms**: A drawing dash that wounds; petals then fall on every wounded enemy. | Within 4 seconds of a Mirror Stance counter: you cut the path twice, there and back. |
| Sharpshooter | **Wyrm Snare**: A dragon-bone snare: holds and strikes the first enemy near it. | **Sky Lance**: A 30 m lance of dragonfire; Wyrmmarked enemies on it erupt. | Through an enemy held by Wyrm Snare: the lance splits there into two more, fanning out 15 m. |
| Windrunner | **Tailwind Road**: A road of wind: on it every arrow looses another, and the Gale fills twice as fast. | **Eye of Heaven**: A storm that strikes three times a second and draws Windswept enemies in. | Over Tailwind Road: the storm is half as wide again and strikes half as often again. |
| Grovekeeper | **Seedfall**: Five seeds that burst into rooting thorns when enemies come near. | **Worldroot**: A great root drags them in and holds them; your spirits all fire at it. | With Seedfall lying: every unsprouted seed within 12 m is drawn in and sprouts at once. |
| Assassin | **Blackbrand**: Brand an enemy: Exposed, and a quarter of your damage to it bursts out when the brand ends. | **Shadow Waltz**: Flicker through five enemies, striking each; Exposed ones critically. | With Blackbrand: the branded enemy is struck last, twice, and its brand bursts at once. |
| Shadowdancer | **Shadow Puppet**: A puppet that answers your next four skills with a kunai each. | **Eclipse Gate**: Step through a gate with all your shadows; each cuts its way there and throws. | With the puppet out: it steps through too, and its answers that are left are thrown two at a time. |
| Corsair | **Powder Keg**: A great keg: shoot near it, or set a cask off by it, for a 6 m blast. | **Kraken's Call**: Tentacles seize and slam five enemies; Rigged ones twice. | With kegs or casks lying near: the tentacles seize them too and hurl them at the enemies, each going off where it lands. |
| Pyromancer | **Fire Seed**: A seed of fire: each skill on it flares, and the third erupts. | **Sunfall**: A sun falls: 6 burns, and the ground burns for 4 seconds. | On a Fire Seed: the seed erupts at once, and the ground burns twice as long. |
| Frostbinder | **Mirror Ice**: A dome of ice: shots turned back, and Hoarfrost on everything inside. | **Absolute Cold**: Freeze everything near you; harder for each Hoarfrost it carries. | Inside Mirror Ice: the dome shatters with it, everything in the dome is frozen too, and shards fly at up to six enemies beyond. |
| Ley Mage | **Ley Anchor**: Set an anchor; press again to blink back, pulsing where you left and where you land. | **Ley Convergence**: Three ley beams converge where you aim and burst there. | With Ley Anchor standing: a fourth beam fires from the anchor. |

Measured on the average-player bench (test/bench-dps.mjs AVG=1 ENL=2, the bot pressing X and C as they come back):
with both, every subclass deals about 9% to 18% more on a boss. That is a noticeable gain for something chased this
far (P2), and no more. No part of it takes a share of any enemy's health.

What is not finished: the 24 skills borrow painted icons that other classes' skills or kits already use (Tripo is out
of credits). New icons are a batch for when there are credits again.

Checked in test/enlight.test.mjs (71 checks: what opens them, rebirth, every X and every C, every "with X") and the
chain reaction tests (every new reaction goes off on a primed enemy and not on a bare one). Principles: P3 (a skill
and a choice, not more power alone), P5 (one clear next goal: the bar says what opens it), P11.

### No talent or gear lengthens autopilot (1.74.39)

Ko Ko: talents that only make an autopilot stretch longer should become "unique effects rather than a just more
stats" ("Assassin actually doesnt want requiem to last too long"). Four lines did that. Each now does something else:
- **Chain Kill** (Assassin capstone): it was two more Requiem strikes. Now, when Requiem's target falls, Requiem goes
  on to the nearest enemy within 8 m with the strikes it has left. The Reaper's 3 seconds more stay.
- **Crowd of One** (Shadowdancer capstone): it was one second more of Night's Verdict. Now, as the Verdict ends, every
  shadow of yours throws a kunai at its target (60% of Starglass Kunai). The rest of it stays.
- **Deeper Shadow** (Shadowdancer augment): it was one second more of the Verdict. Now half of the Shadowmark's burst
  leaps to the enemy nearest. The 30% on Starglass Kunai stays.
- **Mirror Veil** (Shadowdancer set helm): it was one second more of the Verdict. Now a shadow of yours bursts into
  starglass as it fades (everything within 3 m takes 100% of a Starglass Kunai). The 3 seconds more for shadows stay.

Measured (average-player bench): the Assassin is up 11% on a boss (4.44M to 4.93M), because the Reaper comes sooner,
as Ko Ko said it would. The Shadowdancer is up 27% (33.7M to 42.7M), mostly from reaching her form sooner. She was the
bench's outlier already; the balance pass after Ko Ko's notes looks at her. Checked in test/job3.test.mjs (4 more
checks). Principles: P1 and P3.

### Job Advancement, remade (1.74.38)

Ko Ko: "job advancement should additionally buff the ultimate and add even more chain effects and combo rotations",
and his rules for it: nothing that lengthens autopilot, nothing that plays itself, and every change must change how
the subclass plays. Built as docs/design/jobs-2.md (version 3), in sim/jobs3.js. Advancing now gives every subclass:
- **An awakened ultimate** (on R; its tooltip says what changed once you have advanced).
- **A chain reaction of its own**: one of its skills striking an enemy its kit has primed. Its name goes up over the
  enemy like every other chain reaction.
- **A combo**: three or four keys in order, each within 3 seconds of the last, end in a finisher. Once a combo has
  begun, the bar lights its next key. Another key, or a pause, starts it again.
- The passives of version 1 (more damage while Bloodied, one more arrow, more burns, crits a quarter harder...) are
  gone. In their place, each is a change to one of the subclass's keys.

| Subclass | Awakened ultimate | Chain | Combo: finisher | New key perks |
|---|---|---|---|---|
| Berserker | Oathbreaker: turning Crimson Oath off is a crimson wave, half to three times Bloodletter, harder the longer it burned (a red moon over you grows with it) | Blood Pool | Rend, Bloodletter, Whirlwind: Red Requiem (bursts every Gash within 9 m) | Blood Tide (E) |
| Bulwark | Bastion: Hold the Line's ring stands 3 s longer; a parry in it strikes back round you | Dawn Mark | Shield Bash, Cleave, Whirlwind: Dawnfall (light, stun, a shield for you and friends near) | |
| Samurai | Saint's Memory: the Sword Saint lasts 4 s longer; its finale cuts again for each Iai Slash drawn in it | Steel Petals | Iai Slash, Crescent Moon, Swift Step, Iai Slash: Thousand Cuts | Echo Step (E) |
| Sharpshooter | Twin Wyrms: a second dragon crosses the first | Dragonfire Darts | Steady Breath, Ricochet, Evasive Roll, Deadeye: Wyrm's Wrath | Parting Shot (E) |
| Windrunner | Gale Step: R is pressable; a third of the Gale buys a 7 m dash, and 3 s of arrows that curve to two more enemies | Windpinned | Evasive Roll, Headwind, Barrage: Eye of the Gale | Wind Lane (Q), Gale Ring (W) |
| Grovekeeper | Old Growth: the Spirit of the Grove lasts 4 s longer; saplings where you walk wake as spirits at its finale | Thornburst | Call Spirit, Spirit Song, Leaf on the Wind: Wild Hunt | Rooting Song (W) |
| Assassin | Swift Requiem: Requiem twice as fast, the Reaper 4 s longer, Last Verse on every enemy near | Black Flower | Ambush, Shadowstrike, Death Lotus: Night Blossom | |
| Shadowdancer | Early Rise: R again ends Night's Verdict when you choose; you rise where you point with a fan of kunai | Shard Mark | Cast Shadow, trade places, Starglass Kunai: Mirror Dance | Crossfire (W) |
| Corsair | Helm of the Dead: the ghost ship 4 s longer, Fire All Cannons twice | Powder Trail | Grapple Hook, Flintlock Shot, Loaded Dice: Broadside Luck (a four at least; a six brings the hook back) | Jackpot Volley (W) |
| Pyromancer | Undying Flame: the Phoenix 4 s longer; its finale leaves a small sun | Fire Pillar | Flamestep, Line of Fire, Searing Chain: Firestorm | Marching Fire (W), Leaping Flame (E) |
| Frostbinder | Mirror of Winter: Winter's Edge 3 s longer; every Rime Slash leaves a mirror that slashes again at the finale | Deep Freeze | Rimestep, Frozen Orb, Frost Lance: Glacier | Shattering Orb (W), Frozen Lane (E) |
| Ley Mage | Twin Stars: at full Resonance a second star; the Ascendant 4 s longer | Split Bolt | Ley Circle, Ley Step, Ley Bolt: Ley Storm | Pulsing Circle (W), Ley Line (E) |

Where it differs from the design: Bastion parries only blows aimed at you (not at friends in the ring). Helm of the
Dead fires twice instead of sailing where you point. Twin Wyrms needs no longer draw. The Sharpshooter's chain uses any
Wyrmmark, because three wake the dragon at once. Each of these was the simpler build of the same idea; say if one
should go the full way.

No share of any enemy's health anywhere in it, boss or not (1.74.37). A chain's burst spares the enemy it went off on,
as the other chain reactions do. Measured on the average-player bench (test/bench-dps.mjs AVG=1 JOB=1; the bot now
plays the combo): every subclass lands between +28% and +35% on a boss from advancing, where version 1 ran from +11%
(Corsair) to +51% (Pyromancer). The general step up (`dmg`) was set again for each, from what its own effects add alone
(JOBDMG=1). The Grovekeeper's and the Bulwark's own effects add more than a third already, so their general step is
just under 1. Principles: P3 (sideways before upward), P1 (each finisher is pressed, none plays itself), P11
(test/job3.test.mjs, 88 checks, in npm test), P2 (the step stays near a third).

### No boss loses a share of its missing health (1.74.37)

"i think any % hp dmg on bosses is too strong, especially with raid bosses planned for the future. Could keep it just
for mobs and elites". A form's finale now takes its 12% of missing health from ordinary enemies and elites only
(the special ones too, such as Reflective); a boss takes the finale's great blow and nothing more. That is how every
other missing-health skill already worked, and it holds for the raid bosses to come. Principle P2 (numbers stay small)
and P12 (nothing that multiplies power without a very strong case).

### Form finales (1.74.36)

"samurai ulti in bossing form should do way more damage and % missing health damage but end the bossing form (this
should be consistent for all subclasses as they should not be trapped in bossing form, and not have to manage an extra
skill to click off cooldown to maintain max dps)". Every bossing form's R is now its finale (sim/forms.js `FINALE`):
- One press, harder than before, and up to half as hard again by the form's last moment.
- Every enemy it strikes also loses 12% of the health it is missing (4% from a boss).
- The form ends.
- If the form runs out first, the finale goes off by itself at the nearest enemy within 30 m, so waiting costs
  nothing.
- Its tooltip says all this while you are in the form.

The forms:
- **Samurai, Grovekeeper, Ley Mage, Corsair:** Heaven Splitter, Strangling Roots, Annihilation and Fire All Cannons
  were R skills on a cooldown, cast again and again. Each is now a single finale, 4.5 times as hard (Strangling Roots
  4 times).
- **Bulwark, Assassin, Shadowdancer, Pyromancer:** Judgment, Final Harvest, Eclipse and Rebirth Nova already ended
  their forms; they gain the missing-health share (Final Harvest is also 1.6 times as hard).
- **Frostbinder:** Whiteout now goes at any fill, with a cut for each sixteenth filled, never under four.
- **Windrunner:** stepping out of Stormborne is a last downpour on every enemy within 38 m.
- **Sharpshooter:** a Wyrmshot held on 0.6 s past its last stage is the finale. Drawn to any stage and let go, it is
  the Wyrmshot it always was, so the three-shot renewal of Dragonsight still works.
- **Berserker:** the Crimson Fiend comes and goes with Crimson Oath, which has no R of its own.

A new test (test/finale.test.mjs) covers each form: its R ends it and takes the share, it goes off by itself when the
form runs out, and a boss loses the smaller share.

The bench bot now keeps a form's finale for its last moment, as a player would. Before, it pressed Judgment, Final
Harvest and Eclipse the moment they were ready, ending those forms at once. Average player, boss damage a second,
compared with 1.74.35:
- Up: Bulwark 4.8M to 8.4M (the Aegis is now kept to its end), Windrunner 5.7M to 7.2M, Pyromancer 5.3M to 5.8M.
- Down: Samurai 6.0M to 4.6M, Corsair 5.8M to 4.7M, Assassin 5.7M to 4.9M, Ley Mage 5.1M to 4.6M, Grovekeeper 6.1M
  to 5.4M.
- Shadowdancer 72M to 36M.

Ko Ko is testing them by hand; a balance pass follows his notes.

### Cooldown give-backs as a share of the cooldown (1.74.35)

"skills should give percentage max cooldown reduction rather than fixed second reduced to prevent cases where the skill
becomes effectively 0 seconds (this happens very easily with shadowdancer's d skill)". Every give-back now goes through
one rule (world.js `cdShave`). A give-back written as seconds is that share of the skill's own cooldown at its own
pace, taken from its full cooldown as it stands now. Hanging Blades (9 s) given back 2 s loses 22% of its cooldown:
0.7 s once haste has it at 3 s, where before it lost 2 of its 3. This covers the follow-ups, the chain reactions,
Battle Rhythm, Tailwind, Nightfang, the Timekeeper, the perfect parry, the Corsair's luck, the Samurai's Iai into Swift
Step and the rest. Skills readied outright (a kill resetting one) are unchanged.

What it does to strength, average player on the bench (boss damage a second): most subclasses lose 0 to 4%; the
Bulwark 12% and the Windrunner 8%. Farming at level 75, a Warrior with no subclass kills 21 in 3 minutes where he
killed 28, and the Berserker 39 where he killed 59.

The Job Advancement proposal is now version 3 (docs/design/jobs-2.md), written to Ko Ko's rules, for him to check.

### Trails you can see on their cards, Hanging Blades up close, and an empty Practice Yard (1.74.34)

**Trail cards show the trail.** "remove the try on button for trails and replace the icon with the visuals of the
trail (shown nicely)". Each trail's card now has the trail moving across its top: a ribbon of light in its colours
with a bright head, a soft glow behind it and motes shed as it goes. A grander rank's trail carries a second ribbon
and more motes. Trails have no Try on.

**Hanging Blades cut blade by blade.** "each blade as one damage instance, making it feel good to hit at very close
range". Each of the five blades now cuts on its own, out and home, at half the skill's damage. Far off, one or two
find an enemy; point-blank, all five do (2.5 times the old single cut). A shadow's fan still cuts each enemy once each
way: blade by blade, four or five shadows would make twenty-five cuts each way. A new test compares point-blank with
far off.

**No villagers in the Practice Yard.** "going to the practice yard from haven leaves the NPCs walking around". The
Wishkeep's and Sunmere's walkers and benches stood in the scene itself, not the map, so the arena (the Echo Ring, the
Practice Yard) kept them. They now come and go with the map.

### Trails to walk in, a new mark you can see, and no phantom bubbles (1.74.33)

**Try on a trail, then walk about.** "trails can't have a try on button as they need to exit to test the trail". A tried-on trail
(the Eternal trail, your rank's trail) now goes on for 20 seconds after the window closes, so you can see it moving.
Anything else tried on still ends with the window.

**The new-cosmetics mark on the Cosmetics tab** sat above the tab, where the scrolling tab strip cut it off. It now sits
in the line after the name and shows how many are new, and that tab isn't dimmed while it has something new.

**No phantom bubbles.** "clicking in the space where notifications happens, can dismiss notification bubbles that were
not even there". A faded-out bubble was still in the page, caught the click and popped back into view as it went.
Now only a bubble you can see pops, and a click through a faded one goes on as usual.

### Each pond is its own (1.74.32)

"clicking on the left pond makes me path to the right pond and start fishing" / "many ponds force the player to path
to a different pond ... especially if it is during combat". A click on any water used to count for the nearest fishing
pool on the map, wherever it was. Now a pool only answers for its own water: the click is inside it, or the water runs
unbroken from the click to it. Water with no pool of its own is ground to walk to. In a fight, or within 2 s of one,
water is never a fishing pool: a click there is a move, and the cursor stays a pointer. A browser check clicked every
patch of water near the Greenwood's and the Fen's pools and was never sent to another pool.

### No more lines of light, ratings for every subclass, and no job spoilers (1.74.31)

**Every thin line of light is gone.** "i don't really like these lines as skill effect. can you replace all similar line
effects on all classes ... (the replacement should not all be the same)". Each stroke that drew a straight line of
light now leaves a wake along its path, in its subclass's own style:
- Berserker: the ground split open in short red cracks, with embers rising.
- Bulwark: ripples of gold light, one after another.
- Samurai: short crescent blade-wakes turning one way and then the other, with sparks.
- Sharpshooter and Pyromancer: scorched ground and low flames.
- Windrunner: a gust of wind streaks and feathers.
- Grovekeeper: leaves blown along over a green glow.
- Assassin: ink splashed along it, with dark petals and shards.
- Shadowdancer: glittering starglass and stars.
- Corsair: powder smoke and sparks.
- Frostbinder: frost on the ground, snow and ice shards.
- Ley Mage: turning runes.

These strokes came from the chain reactions, the class skills on Z, the lanes of heavy blows and signature skills,
the Samurai's draws and Heaven Splitter, the Assassin's Requiem and the Berserker's leap. Where the stroke's owner is
unknown, the colour picks the style.

**Six ratings on every subclass card.** "have uniform stat ratings like damage, defence, mobility, difficulty". Each
card shows Damage, Area, Defence, Mobility, Control and Difficulty, out of five stars in halves. They replace the tags.

**Job Advancement effects stay hidden until you advance.** "keep the job advancement effect hidden to prevent spoilers".
A skill's tooltip shows what the job does to it only once you have it, or the Practice Yard's switch is on.

**Text fixes.** No Mercy said "Lunge is ready again". The Berserker's Z is Rend, so it says Rend now. Crimson Oath said
Cleave reaches further; for the Berserker that's Bloodletter.

### Nothing on top of anything, a steadier warrior, and Bram answers a miss (1.74.30)

Ko Ko's notes from his run through the opening.

**No UI on top of UI.** "Please make sure there is never any UI overlap in the game." What floats near the bottom of
the screen is placed above whatever part of the HUD is under it, ten times a second, one item above the next:
the opening's tip and Bram's line, prompts, hints, the combo and the feed. The HUD includes the skill bar, an event's
Surge bar, the hero box and the buttons. Under the minimap, the room badge, the Guide switch and the quest list stack
the same way. The Guide switch used to sit on the minimap's round bottom. All of it uses sizes as drawn, so Interface
size, Text size and browser zoom are included. A new playtest check, `tools/playtest/ui_overlap.py`, runs on every
push. It plays the opening, Haven and a world event at three window sizes and interface sizes, and fails on any
overlap. (P8 readable, P11 code checks it.)

**Bram answers a red hit.** Each time the stomp lands, he says something new, and the latest line replaces any still
waiting. His praise comes only after the clean dodge. If it took a few tries, his words say so.

**No world events in the tutorial.** None in Bram's Yard, during or after the lessons.

**Into Haven at its edge.** Coming from the yard, you walk in at the town's edge, as far from its portals as it
can be, instead of appearing in the middle of the square.

**The warrior runs like he means it.** "arms flail a too desperately". His run's arms are now drawn about halfway
toward how they hang when he stands. The stride is the same; the arms swing less and stay near the body.

**The companion keeps out of the way.** A right-click picks a person or thing under the pointer before the
companion. The companion itself keeps 1.6 m clear of anyone or anything that can be clicked.

**Other People's Words** already counted glimmers read before it was taken. Its offer now says so too ("2/4
already: the ones you have read count").

### Easier clicks, bigger text, a quieter start, and the opening's pace (1.74.29)

Ko Ko's notes from playing this morning.

**Clicking things.** "its hard to interact with everything currently as you have to click so precisely." People and
glimmers are now picked by what is drawn of them on screen: the body, the ring at the foot and the name tag. A
glimmer's floating crystal and its halo count now; before, both were outside a thin post, so clicks on them walked.
A plain click also gets a small margin, never less than a fingertip. While you steer (moving clicks), only the thing
itself counts, unless the pointer has rested on it for a quarter of a second. The hand cursor shows exactly what the
click will do.

**Fewer quests at the start.** "too many quests at low level" and "we don't need quests that just ask players to
visit a map just to return". The Road Out is now one trip: walk the Greenwood road and put down ten Husks. They Get
Back Up is folded into it and no longer offered. Side quests up to level 10 are offered one level before their own, not four,
so at level 1 there is only Wren's road. (P5: one clear next goal.)

**The opening.**
- Bram's praise stays up until it can be read. A line said meanwhile waits its turn.
- The first Husk comes over the fence nearest you, in view, and straight at you.
- Your little light has been with you since you were small. Only its name is new.
- Nothing from the opening shows over the loading screen.

**Settings > Display: Interface size and Text size.** "I like that 150% zoom for the page makes the skill UI and npc
text bigger." Interface size sets the skill bar, health, buttons, map and quest list. It grows only as far as the window
has room. Text size sets what people say, the windows you read, tooltips and name tags. Help mentions both, and so
does a one-time hint soon after you set out.

**Auto-aim, skill by skill.** Under "Aim skill-shots for me", each of your skills that aims itself has its own switch.

**Subclass cards** start simple: one line and three plain facts. "Show details", or holding Shift, adds the story, the
trait set out a part to a line, and the talents.

**No fishing in a fight**, or within 2 seconds of a blow either way, or with a roused enemy within 12 m. It says so.

**World events on the minimap** are a pulsing beacon over everything else, with a line from you to it.

**Browser zoom.** At 25% the world went black: a zoom after loading left the drawing at 16 times the pixels. The
drawing now follows the zoom, within the graphics card's limits. This also helps the lag below 100% zoom.

### The class skill at 18, subclasses in one line, and a steady parry key (1.74.28)

Ko Ko's answers and notes this morning.

**The third class skill (S, or 3) opens at level 18**, not 30: Groundbreaker, Scatter Shot, Twin Fangs and Frost Ring.
So every basic class skill is learnt and tried before the subclass is chosen at 20. (P5: one clear next goal.)

**Each subclass has one line saying how it plays**, in bold over its longer story when you choose, for example
"Up close and reckless: the lower your health, the harder you hit." There is no try-out, as asked: swapping is cheap.

**The parry key no longer flickers.** Outside the Frostblade form, the bar's check for "is Space lit" came out as
*undefined*, and the browser reads that as "flip it", so a faint glow switched on and off every frame. It is a plain
true or false now (and the same slip on the party tags' "down" mark is fixed). (P8: readable.)

**D, F and Z before a subclass have their own mark**: a dark kept place, like X and C, with a forked road and the
level the skill opens at. They used to show a greyed, borrowed skill picture.

**The opening's companion is a Wisp.** It gave every new hero the Frostlight Festival's bunny.

**Kensei's Crossing Edge** named "Whirling Blades", a skill the Samurai no longer has: it says Crescent Moon now.

### Bram's yard, a level Quiet Sheath, fishing, and the opening's words (1.74.27)

Ko Ko, this morning: "please make a dedicated tutorial map rather than doing it in haven where players might walk away",
and a run of notes as he played the opening.

**The opening happens in Bram's Yard now**, a small map of its own behind Haven:
- It has his cottage and forge, his golem and a fence all round.
- Its one gate to Haven stays shut through the lessons. Standing in it says "Not yet: Bram isn't done with you".
- When the lessons are done, the gate opens and the light leads through it to Elder Wren for the first quest.
- Skipping the opening offline takes you to Haven.
- The yard is never offered as a place to go (no Waygate, no bounties, no road lists).

**Bram, as he would talk to someone he has trained for years.** Ko Ko: "it also doesn't make sense that bram is teaching
the players during the tutorial for the first time. The player should be decently strong, so they should also be
praised". His lines are now a morning spar with a capable hero. A new sword he made for you. The golem "tuned up a
notch, as ever". "Clean as anything." "Not a scratch on you. Better than I was at your age, and don't go telling
anyone." "Nicely done." The tutorial's hints stay plain.

**No spoilers, no riddles.** The Husk's rise no longer says they were farmers once. The fourth painting no longer says
someone ran down to Haven and told no one. It reads: "Below it, the village of Haven carried on as best it could."

**Quiet Sheath (Z)**: Ko Ko: "Maybe can sheath horizontally rather then vertically (still infront of his chest). also make
sure the sword is returned to his hip nicely".
- The blade lies level across his chest, the point to his left, where his left hand holds the scabbard's mouth still.
- The right hand drives it home, with the click and the shine as the wounds open.
- It then goes down to the hip in one smooth move (a jump near the end is gone).

**Fishing**
- The fishing cursor never showed: its CSS ended in "undefined", which the browser throws away whole. Now the hook
  shows over the water.
- A click on the water fishes even while you are steering (1.74.26 had left it out then).

**Clicks**: fields, mines, halls and the Echo Ring get their whole click area back (Ko Ko: "clicking on the fields on
the edge, it does not do the proper interact"). Only people and small things keep the tighter pick.

Why:
- P8 (readable): the gate says why it is shut.
- P15 (wholesome) and the story's own rule: no spoilers in the first minutes.
- P11: tests for the yard, its gate, and the road and sign checks, which leave the yard out.

### The Samurai's sheathe, a better katana, the Practice Yard's panel, and fixes (1.74.26)

Ko Ko sent a reference (a Yasuo sheathing video) and a picture, then a run of fixes during the morning.

**The Samurai**
- **Ordinary sheathing** (walking with Ctrl, and after Quiet Sheath) follows the video. He raises the blade level
  across his body at the shoulder, holds it a beat, then slides it down and home at his left hip in one long draw. His
  left hand holds the scabbard's mouth.
- **Quiet Sheath (Z)** sheathes upright in front of his face, as in the picture. As it clicks home, the moment the
  wounds open, a short light shines across the guard: a long thin streak of light, a shorter one crossing it, and a
  star.
- **Quiet Sheath only casts with a wounded enemy in reach.** With no enemy of his carrying a wound within 20 m, it
  does not cast and says "No wounded enemy in reach". The cooldown is not spent.
- **A new katana and its saya**, from Clint Bellanger's "Katana" (CC0, opengameart.org/content/katana): a curved blade,
  a slim grip, a round tsuba. Its scabbard now hangs at his hip all the time, and the blade goes into it. Converted
  here (`w_katana_cb.glb`, `w_saya_cb.glb`); credited in ASSETS.md and on the Credits page. The Umbral keeps the
  first katana.

**The Practice Yard**
- A **Skills and class** button opens a panel with:
  - any class and subclass;
  - Job Advancement on or off, with what it changes;
  - the form;
  - Dimension Step (V), opened here on request with its gauge full;
  - every skill's rank at 1, 3 or the most;
  - every skill listed;
  - a place for Skill Awakenings when they come.
- **N** puts a training dummy where your cursor is (never outside the yard), and so does the bar's Dummy button. It
  used to walk back to a fixed spot on the east side.
- Going to the yard from the menu while on the server warns first that it takes you off the server.

**Everywhere**
- **Skills that Job Advancement remakes** are marked in the job's colour on the bar (once advanced). Their tooltip says
  what changes: before advancing as "At Job Advancement", after advancing in full.
- **Movement clicks no longer open people or things by accident.** While you are steering with clicks, a click only
  talks or uses something if it lands squarely on it; otherwise it is a move. The pick areas are smaller anyway: from
  the knees to the head, and smaller round the halls. Any other order drops a walk-to-talk you clicked earlier.
- The menu's leave buttons say **Return to start menu**.
- The start menu's **Sign out** works. It signed out of a server the title wasn't showing and never redrew.
- **Start fresh** shows the opening again.

**The opening**
- The parry lesson's golem waited for you to come to it, and nothing said so. Now it comes to you, the light leads you
  to it, and the hint says to walk up.
- The golem comes straight back if it vanishes in either lesson. Walking away used to leave the dodge lesson stuck.
- The tutorial's speech and hints are larger and plainer, and a new hint flashes so it is seen.
- **Skip the opening** is easy to see.
- Talking to anyone but Wren during the opening says "After the opening" instead of nothing.
- The shooting star's tail streams behind it. It used to run ahead.

Why:
- P1 (feel) and P8 (readable): the sheathe is the skill's tell, and the shine lands with the damage.
- P14: a licensed, credited model.
- P11: tests for the yard (dummy at a point, ranks, Dimension Step), Quiet Sheath's refusal, and the opening.

### Goals (1.74.25)

Ko Ko: "there is still a lack of worthy goals for players to chase in the game. At least after hitting lv 100 ...
hard for players to track and chase completion". This is the first of the four steps agreed that morning: the Goals
page, then Skill Awakenings, then a Chain Codex and Techniques.

- **Journal → Goals** (the first tab, J) lists every long chase in three groups. Each has its count, a bar and the next
  step in one sentence:
  - **Grow**: the skill book, Job Advancement, World Tier V, Nightmare.
  - **Hunt**: this week's Nightmare hunts (the ones left are named), bosses beaten on Nightmare, and the next Breach
    Warlord.
  - **Collect**: your subclass's collection (the Roost for a Sharpshooter), titles, stickers, weapon glows, Wishkin
    shapes and the fishing journal.
  - A goal you can't work on yet is greyed, and says what opens it.
- **One next goal on the tracker**, under the quests, from level 100: the first unfinished goal in that order
  (Job Advancement keeps its own row). Pin any goal with ☆ to put it there instead, one at a time. Clicking the row
  opens Goals.
- The page only reads the save; it never changes it.

Why: P5 (one clear next goal at all times). Everything is counted by code and checked in test/goals.test.mjs
(20 checks, P11).

### A sharper shield, and Quiet Sheath put home (1.74.24)

Ko Ko: "I think the shield looks bad so maybe can look more sharp and with more details", and "the samurai's z skill
doesn't have a nice sheath animation (only does a downward slash). The weapon should sheath in a way that looks stylish."

- **The Bulwark's thrown shield** (Shield Toss) is now an engraved heater shield: Lucian Pavel's CC0 "Kite Shield 1",
  its steel darkened, its rim and knotwork gilded. The plain KayKit shield went to `assets/models/archive`. Credited
  in ASSETS.md and on the Credits page.
- **Quiet Sheath (the Samurai's Z)** now ends with the blade put away. He raises it and brings it down to shake it clean,
  and his left hand goes to the scabbard's mouth at his left hip. His right hand draws the blade back across his body
  and slides it home through his left hand. It clicks home just as the wounds open (0.5 s), with a glint of light and
  sparks at the hip and a soft hiss and click in the sound.
- He keeps the blade at his hip, edge up, until his next blow, skill or run draws it again. Walking (Ctrl) puts the
  Samurai's blade there too now, instead of across his back.

Why: P1 (feel) and P8 (readable): the sheathe is the skill's tell, so the click and the wounds opening land together.
Nothing is drawn: the glint is particles and light, and the shield is a real model (P14: licensed, credited).

### The Practice Yard (1.74.23)

Ko Ko: "its really hard for me to try out all the unlockable skills/ awakened skills to review. I also don't want to
cheat my account as i love playing this game and trying out the new stuff. However i still need ways to check if the
new skills are good or not".

**Practice Yard**: on the title screen, and in the pause menu (which saves and goes to the title first). You choose a
class and a subclass, and your own hero, with your gear, walks into the Echo Ring's empty floor:

- At level 100 or more, so every skill is open, each at least rank one. No waves come.
- A bar along the top brings things in when you ask: the training dummy, five foes, an elite, or any boss (28 of them,
  from the Warden to Fiat).
- Clear empties the floor.
- Switch to any subclass of the class for free, turn its job advancement on or off, and enter its form.
- No damage is on by default; turn it off and a fallen hero is back up at once. No cooldowns is a switch.

**Nothing in the yard counts.** It is a world of its own, made from a copy of the save (sim/practice.js). While it is
open, the game writes neither the save nor the account. On leaving, the account in memory is put back exactly as it
was, and your hero's own world is made again from the save.

Checked in practice.test.mjs (11 checks) and in the browser: a level-37 hero with 1,234 gold entered, fought, switched
subclass and had 999,999 gold set inside. After leaving, the hero was still level 37 with 1,234 gold, and the saves
in storage were byte for byte the same.

### Every streak shows; sharp Bulwark slashes; Quiet Sheath cuts deeper (1.74.22)

Ko Ko: "the bulwark q still doesn't look sharp (still got the round balls). Her r also doesn't look sharp enough" /
"Sheath should also deal missing health damage (only on non-boss enemies)".

- **A bug that hid every streak in the game.** Particles stretched along their motion (sparks, slivers, falling
  ice, the thrown-off edges of every swing) were drawn as a mirrored quad. Its back faced the camera, so it was culled
  and never drawn. Only the round glows were ever seen, which is why so much read as "balls". The quad now faces the
  camera (vfx.js, one line). Checked with the game's own particle shader, before and after: the stretched cases were
  missing before and drawn after.
- **Sharp Bulwark slashes.** The blade trail is now built from streaks: blade-shaped slivers laid along the edge of
  the swing, each stretched the way the blade moves, so they join into one sharp line, with a thin glow round it and
  sparks thrown off. This covers Cleave (Q), Rising Cut (R, standing on its edge), the Dawnwarden wave, the Aegis's
  Dawnbreaker and the bash.
- **Quiet Sheath (the Samurai's Z):** the lower a foe's health, the deeper its wounds open, up to 2.5 times at the
  last sliver. Bosses and dummies are not affected. Checked in signature2.test.mjs.

### The Bulwark's blades, made of light (1.74.21)

Ko Ko: "the channel time feels a little bad for bulwark. Also the channeling tip overlaps the dimension step resource
bar (harms visibility)" / "her q still has the ball trail rather than a slashing trail (bossing form q)" / "the shield
throw still does not look too great (d skill)" / "make the bulwark bossing form leave a trail on the sweet spots (and
also register as hitting sweet spot as long as the enemy sits in that range for even a little bit)" / "the slashing is
super slow now which feels weak. There can be channel time but the slashing speed has to remain fast" / "leave a ground
slashing trail at the sweet spot (fades quickly after a while)" / "please make sure nothing is drawn, with proper
effects".

- **Shorter wind-ups.** The wind-ups are now Cleave 0.2 s, Shield Bash 0.12 s, Rising Cut 0.2 s, Whirlwind 0.25 s,
  Groundbreaker 0.3 s, Shield Toss 0.25 s, Dawn's Call 0.35 s and Hold the Line 0.45 s (1.74.17 had 0.3 to 0.75 s).
  Each is paid back at 2.2× its length in damage (was 1.6×).
- **The blade crosses in 0.08 s**, however long the wind-up was; only its trail lingers.
- **Blade trails made of light, not drawn.** One shared `bladeTrail` (skillfx.js) lays soft glows along the edge of
  the swing, in the order the blade crosses it, packed close enough to run into a single stroke: a white edge over a
  gold body, with sparks thrown off it. There are no crescents, no rings or fans on the ground, and no strings of
  glowing balls (the old dotted `sweepFx` now uses the same trail). It is used for:
  - Cleave;
  - Rising Cut (stood on its edge, rising out of the ground, with stones and dust thrown up; no painted crack);
  - the Dawnwarden's Sunder Wave;
  - the Aegis's Dawnbreaker, all three blows;
  - the bash.
- **Dawnbreaker's sweet spot:**
  - It leaves a gash of light along the ground through the middle of the outer band, laid as the blade crosses. It
    stays whole for most of a second and then fades quickly, with embers lifting off it.
  - Any part of an enemy's body inside the band now counts as a sweet-spot hit (before, its middle had to be well in).
    Checked in sim.test.mjs.
- **Shield Toss:**
  - The shield leans towards the camera, so its face shows and not its edge.
  - The glowing ball beside it is gone; it leaves a line of light behind it instead.
  - Each enemy it strikes gives a clang of white sparks and a short flash, and it glints as it comes back to her arm.
    The flat rings on the ground are gone.
- **The cast bar** sits above the Dimension Step line and its number, and above a tip when one is showing.

### Voices, part two: Lacuna (1.74.20)

The rest of Ko Ko's "everyone basically", in the light dialects he chose (docs/design/voices.md).

- **Sunmere** speaks dry desert-frontier talk (*water first, sun's mercy, find some shade*). This covers the Hounds,
  Magistra Corve, Thessaly, Captain Harrow, Linnet and Dace: every greeting, every line that changes with the story,
  every Lacuna quest from Act I to the end of Chapter 2, and the speech in Lacuna's story moments.
  - Juni: "Hey! One good dust-devil'd knock you flat. Meant kindly. Hungry? Got a biscuit. Bit squashed."
- **Brightwater** is soft lake speech (*love, see, proper*). Elsie: "Water went grey, see, so I followed it to where the
  grey come from."
- **Cairnfold Hills** gets a touch of Scots. Tam: "No' going back out there while it's looking."
- **The Wishkeep's wishes and its Teller** are in Haven's voice ("Our kid went off to {map} and never came back.").
- Across story.js, the word "I" now appears 260 times, down from 607.
- Not changed: lacuna.html, the frozen Chapter 2 prototype, which the game no longer uses.

### Voices, part one: the old powers and Votum (1.74.19)

Ko Ko: "can you make all the primordials speak in archaic (but still understandable) to give them a personality. I
think all NPC dialogs also need an dialect unique to their region for immersion. same for the granted. everyone
basically." He chose light dialects (word choice and sayings, almost no odd spellings), and added that too much "I"
and "my" makes lines sound machine-written. The voice guide is docs/design/voices.md.

- **The Primordials** speak the oldest speech (thee, thou, -eth, naught, ere), each in its own nature: the Asker
  invites, Ending is warm and hungry, Forgetting loses the thread, Growing mothers, Remembering is always "we", Enough
  is tender. ("Sit, child. More deaths hast thou had than any soul alive.")
- **The Granted** speak high courtly archaic with the royal "we" ("Never have we said nay. Teach us not now.").
- **Haven** talks like a village under a mountain: *aye, love, reckon, yon, nowt, summat, happen*. This covers Wren,
  Bram, Odile, Pip, Lark, Tomas, the Wishkeep's settlers and every Haven quest. The class masters each have their own
  manner: Dame Ysolde is a proper knight, Kestrel Vane a laconic woodsman, Sable dry, and Halvard of the White Pass slow
  and formal.
- **Asterfell's court** (the Warden, the Herald, Tobin) is stiff and proper ("Ring every bell in Asterfell!").
- Across all of these, fewer lines start with "I", and neat closing morals are gone ("Some things you keep." is now
  "Then lit it again, didn't I.").
- Lacuna's people (Sunmere, Brightwater, Cairnfold) come next.

### Every collection meeting says what to do (1.74.18)

Ko Ko: "the crest hall random spawn also doesn't say what to do which is extremely confusing and feels bad when it
escapes" / "no tip like the dragon catching for the sharpshooter".

- **A tip as each meeting begins**, the same way the wyrm catch is explained (`troveTip` in ui/troves.js). It covers
  all ten collections that have a meeting: what to do, which key, how many times, and how long you have. The Crest
  Hall's tip: "It cannot be harmed, so do not attack it. When it flashes white, press SPACE to parry: 2 parries within
  60 seconds and it yields its crest."
- **Time left on the meeting's line** for every meeting with a clock: the Challenger, the herald knight, starglass, the
  brazier, the blade in the ice, the ley node. The count turns to a warning under 10 s. The herald's line now also says
  when to parry ("when it flashes white").
- **When a meeting is lost to time**, the message says what to do next time ("press Space as it flashes white...")
  instead of only "It is gone."
- **The herald knight waits 60 s** (was 40), so there is time to learn the white flash. (P5, P8, P9)
- Checked in troves.test.mjs: every collection's tip, its time, the Crest Hall's line and its lost message.

### The Bulwark, heavier (1.74.17)

Ko Ko: "The bulwark attacks can be slower (more channel time) but do more damage. Also I think her q slashes' effect
are not good enough (currently only dotted spheres, same with her r). her w is also not great as it has extremely low
range, make it more powerful or just extend its range. Her z shield should also reduce damage. her d skill needs to
move much faster and with longer range." Then: "make sure it add hit correction for bulwark's q (like the sharpshooter
ultimate where it still hits the enemy even if they dash away, just like any long cast time skill)" and "the bulwark d
skill looks like captain america's shield could you change that".

- **Heavier blows.** Every Bulwark blade skill now has a wind-up (Cleave 0.35 s, Rising Cut 0.35 s, Shield Bash 0.3 s,
  Whirlwind 0.45 s, Groundbreaker 0.5 s, Shield Toss 0.45 s, Dawn's Call 0.6 s, Hold the Line 0.75 s; her dash and Brace
  are still instant). Each one pays back 1.6x its cast time in damage, where other kits get the normal rate
  (`HEAVY` in sim/casttime.js). (P1, P8: the wind-up is visible; the hit is bigger.)
- **Hit correction for every cast-time area skill.** Any enemy that stands in a cone, line or circle at any moment of
  the wind-up is hit when the skill lands, even if it has dashed out (`castTrack` / `castCaught`). Skills aimed at an
  enemy already followed it. This covers every class, not only the Bulwark. Checked in casttime.test.mjs, including a
  check that fails with the correction switched off. (P1, P11)
- **Cleave and Rising Cut** no longer use dotted glows. Cleave is a broad crescent of gold light at blade height with
  a darker one under it, sparks thrown off the edge, and dust where it passes. Rising Cut is a crescent stood on its
  edge, rising out of a crack it tears in the ground, with stones and sparks thrown up. Both stay drawn while they fade
  (`hold`), so a heavy blow reads.
- **Shield Bash (W)** reaches 8 m (was 4.5), is 3.4 m wide (was 3), and hits harder (1.1x attack + 10 + 4 per level).
- **Brace (Z)** also cuts any damage from elsewhere by 40% while it is up.
- **Shield Toss (D)** flies at 34 m/s (was 20), reaches 18 m (was 12), and leaps up to 8 m between enemies (was 6.5).
- **An original shield for Shield Toss.** The round shield, spun flat with a star at its middle, was too close to a
  famous comic hero's. She now throws the tall heater shield from her portrait, in dark steel with a gold rim. It turns
  end over end as it flies, with a sun-gold light at its heart. The model is KayKit's `shield_badge` (Kay Lousberg, CC0),
  recoloured and credited. The old model is in the archive. (P14)

### A Glossary (1.74.16)

Ko Ko: "can you also make a page where players can understand all the terms again if they forget or return to the game
after a while? things like tempo and their class debuffs etc. Maybe also their class passives in a concise manner."

**Glossary**, in the pause menu (and linked from Help): the game's words in a line each, with the whole of any line
opening under it, and a box to find a word.

- **Your hero** first: your class passive, your subclass passive, your skill book's three passives (with the levels they
  come at), and your mark on enemies, with what each of your skills sets off on it.
- **In a fight**: Tempo, combo chains, cancels, feints, marks and chain reactions, parrying, red attacks, Stunned,
  recoil, auto-aim, cast bars, Dimension Step, Mind-Locked.
- **Words over an enemy's health bar**: STUNNED, FROZEN, SUNDERED, BRITTLE, EXPOSED, BURNING, HOARFROST, BLEEDING,
  SLOWED, each in its own colour and in a line.
- **Every class**: each class's passive, and each subclass's passives and mark, folded by class.

It is read from the game's own data (classes, subclasses, the skill book, the chain table) and the simulation's
numbers, so it stays true when a skill changes; `test/glossary.test.mjs` (109 checks) makes sure every class and
subclass is on it. The Help panel says what Tempo is and links here; it also no longer lists C for the inventory.
Client only: the server world was not restarted.

### Auto-aim: the enemy at your cursor first (1.74.15)

Ko Ko: "skills' auto aim prioritize enemy closest to player first. It should be enemies near cursor first, then enemies
near the player if no enemies near cursor." An enemy under the cursor only counted if it was already in the skill's
reach; pointing at one a little too far away passed it over for the enemy nearest you. Now:

- **Skill-shots** go at the enemy near your cursor, in reach or not (beyond reach, the shot still flies its way); only
  when no enemy is near the cursor at all do they go at the enemy nearest you (`sim/aim.js`).
- **Targeted skills** (a strike that leaps to an enemy, Deep Freeze, the bossing forms' locks) use the same rule through
  one shared picker, `World.foeFor` (13 places that each had their own copy): the enemy at the cursor if in reach; if the
  enemy you point at is out of reach, they say "no enemy in reach" before any cast bar, rather than taking someone else.

The aim preview shows the same choice (it asks the same rule). `test/aim.test.mjs` adds 8 checks; the server world
checked locally, 19 of 19.

Also in 1.74.15, from Ko Ko the same night:

- **C no longer opens the inventory** ("unbind c to open inventory"): C is a skill key (Z X C V). Tab and I open it.
- **Tempo is explained** ("the game doesn't really explain what tempo"): for your first few chains a line under the
  diamonds says what it is; the Help page has it for good. Its number now shows what your next skill gets (+3% a beat,
  up to +15% at five; it showed one beat less). And while a tip is up, Tempo sits just above it instead of under it.

### Waystones and crossings follow the same rule (1.74.14)

A waystone opens its travel window, and a crossing its prompt, after the same 0.9 s of standing on it; a recoil onto
one in a fight would pop a window open over the fight. Portals, waystones and crossings now share one rule
(`World.standOn`): the moment counts only while you stand there (not dashing, casting or swinging), and a recoil that
slides you on disarms it until you step off and back on. The Waygate is left as it was (it stands in town, where nobody
fights). `test/portal.test.mjs` adds the waystone's three cases; the server world checked locally, 19 of 19.

### A recoil into a portal does not count as walking in (1.74.13)

Checked in the game after 1.74.12: a Corsair whose Chain Shot slid her back into the portal, then simply stood there,
was still taken to Haven 0.9 s later. A slide you did not choose is not walking in: a **recoil** that carries you into a
portal now disarms it until you step out and back in (the same way a portal will not send you straight back when you
arrive). A dash you aim yourself still takes you once you stand, and walking in is as before. `test/portal.test.mjs`
covers all three.

### A portal takes you only while you stand in it (1.74.12)

Found while playtesting: heroes arrive a few steps from the portal they came in by, and the fight comes to them. A
recoil (Chain Shot, Send Off) or a dash would carry the hero back into that portal, and a cast or a few swings there
sent them to the last map in the middle of the fight. A portal's moment (0.9 s) now counts only while you **stand** in
it: not while you are sliding, dashing, casting or swinging (`World.portalBusy`). Walking in to get away still takes
you exactly as before. The test is `test/portal.test.mjs` (P11). This is a rule of the world, checked against the
server world locally (19 of 19) and pushed with no one online.

Also: Chain Shot's chain between the enemies it binds is lit steel, as the shot is, not a flat grey bar.

### Wind, brand and ice (1.74.11)

A second look at every subclass's signature skills in the game found three that still looked drawn:

- **Crosswind** (Windrunner) laid a flat teal strip with hard edges. It is a breath of air now: a faint fill and softer
  edges (where the wind blows must still be plain), with wisps of wind streaming down it the way it pushes.
- **Rime Brand** (Frostbinder) put a white ring with three crossed bars under each branded enemy. The mark is the
  painted frost sigil the frost bursts already use, turning under them.
- **Deep Freeze** (Frostbinder) shut the enemy in a pale box with wire edges. Six see-through ice spires close round
  them from every side instead, leaning in over the one held; the box only until the spires have come.

Render only.

### "Nothing yet" (1.74.10)

A collection with nothing found said its lasting power was "+0% critical chance", which read like a broken stat. Until
the first find it says **nothing yet**, and what each find will add ("each scroll found adds a little critical chance;
rarer, more"); from the first find on, the number as before. Also checked tonight: every subclass and every bossing
form cast all their skills in the browser (16 bodies, 12 forms) with no page errors, and the HUD and collection page at
a 1366 × 768 laptop size.

### The Omnividens made of real things (1.74.9)

The trial of the Unblinking was the last enemy drawn entirely in code (spheres and cones). No free model fits a wheel
of eyes (the ones found were cartoon monsters or share-alike), so it is built from the game's own models instead:

- **Omnividens**: its "crown of gold blades" is ten real swords (the fine sword's model, gilded and glowing), hilts
  toward the great eye and points outward; the two turning wheels are rings of gold light carrying their eyes.
- **Eyelets** fly on real feathered wings (the Champion's wings model, split so each beats on its own hinge) instead of
  two gold cones.

The eyes themselves stay eyes. The drawn parts show only until the models have come. Render only.

### Three more drawn things made real (1.74.8)

"No more drawn models", continued:

- **Mirror Ice** (the Frostbinder's borrowed wall) was a row of see-through boxes; it is a row of the frost woods' ice
  spires now, as Glacier is, rising and sinking as before.
- **The cursed Wishglass chest** was a box, a half-cylinder lid and two bands; it is our own chest (the loot chests'
  model) in the curse's dark violet, its glow flickering as the drawn seam did, with its beam and motes as before.
- **A shrine** (the world event) was a six-sided post; it is our weathered standing stone, lit gold, in its pillar of light.

Under it: a model now serves every place it stands without being freed with any one of them (render/props.js marks its
shape and pictures kept; renderer.disposeGroup already honours that), so a shrine fading or a thrown shield landing can
no longer strip the model from the next use. Render only.

### Glimmers are crystals (1.74.7)

The glimmers on every map (the lore you read by walking up) were a drawn octahedron. Each is the world's own crystal
now (`t_crystal`, the one in the frost and glass lands), carved and painted, lit gold from within, still turning and
bobbing over its ring; a glimmer you have read still dims to a faint glow (render/models.js `buildGlimmer`). The drawn
shard only shows if the model cannot load ("no more drawn models"). Render only.

### Swords and roots out of the ground (1.74.6)

Two more of the skills' drawn shapes, the same request as 1.74.5:

- **Field of Blades** raised boxes of light. It raises swords now: the fine sword's own model (`w_sword_fine`, as the
  heroes carry it), bursting point-first out of the cracked earth with its hilt kept under it, a flash of light and
  sparks along the blade, each leaning a little its own way.
- **Strangling Roots** (the Grovekeeper's form) pushed up brown cones. Its roots are the nature kit's bare trees now
  (Quaternius's CC0 Stylized Nature MegaKit, already in the game), painted dark and sunk so only their clawing tops show,
  leaning out from where they break the ground; they hold a little longer (1.2 s) so you can see who they caught.

A new effect, `vfx.riseFrom`, lifts any model out of the ground and draws it back down; on the lowest graphics setting
(no nature kit) the roots stay as they were. Render only.

### Skills throw real things (1.74.5)

Ko Ko: "many of the subclasses skill still have drawn effects, please upgrade them all to have good effects". 1.74.1
turned the lanes, streaks and bursts into light; this turns the *things* skills throw or raise into the game's own models
(render/sigfx.js `modelIn`, render/props.js), each sized as its old shape was and moving exactly as before:

- **Shield Toss** (Bulwark) throws a round wooden shield with an iron boss (`q_shield`, made for this from Quaternius's
  CC0 Fantasy Props kit, credited in ASSETS.md), spinning flat as it hops from foe to foe.
- **Hanging Blades** (Shadowdancer) are three kunai turning point-outward; **Hush** is a real knife in its violet wake.
- **Glacier** (Frostbinder) is a wall of the frost woods' ice spires, the flat pane gone; and every frost skill's
  bursting ice (render/vfx.js `iceSpikes`, a dozen skills) is those spires too instead of five-sided cones.
- **Heartwood** (Grovekeeper) raises a young fruit tree; the frost and arcane Flame Fan's lingering patches are
  shards of crystal.
- **Sun Wheel** (Pyromancer) is a wheel of fire: its rim is the flames it sheds, round a bright heart; the cinders of
  **Cinder Chain** smoulder; **Turning Wind** turns with wind and its drawn arcs are faint; **Moon Arc** leaves moonlight
  behind.
- The Corsair's Boarding Hook and Chain Shot are lit steel rather than flat colour.

The models are fetched a moment after the game opens, so the first cast already has them (P1: a shield that is still
a cylinder for its first flight reads as a bug). Render only: nothing in the simulation changed.

### Clearer collection pictures; U in Help (1.74.4)

The Windrunner's feathers are seen side-on now, so each reads as one long feather and not a pair of wings (the dark
ones darker); two of the Samurai's scrolls are books (a night-blue book for Moon on the Blade, a stack of practice books
for The Hundredth Morning), so the eight are told apart at a glance. The Help page lists **U**: your subclass's
collection.

### A title for every finished collection (1.74.3)

Finding all eight of a subclass's collection earns its own title (P3: a look, not more power), worn like any other from
the emote wheel: **Trophy-Taker** (Berserker), **Keeper of Crests** (Bulwark), **First to Draw** (Samurai),
**Featherfall** (Windrunner), **The Ledger Closed** (Assassin), **Starglass Keeper** (Shadowdancer), **Keeper of Old
Flames** (Pyromancer), **Icebreaker** (Frostbinder), **Gardener of the Old Wood** (Grovekeeper), **Ley-Dowser** (Ley
Mage), **Treasure-Finder** (Corsair). The page says which, and the eighth find says it is yours. Also: the tracker's
collection row sits right after the main story in All (it was last, below the fold), and the Roost's button shows a
winged wyrm.

### The collections online (1.74.2)

On the server world (and in a friend's room) a collection's meeting is now sent to its hero: what to do now, the
button's "Here now!", and what the world shows (the gust's rings, the brazier, the needle, the X, the dig) all appear
for an online player as they do offline. And a map shared by several heroes is fair: only the hero who met a thing can
end it (by leaving or changing subclass), and only their own blow, Shatter or dig wins it; another hero's killing blow
on a Challenger or a mark ends it ("it is not yours this time"), with the fight's chest still left. Tested with two
heroes in `test/troves.test.mjs`.

### Death's Cross, and the last drawn shapes, as light; the collections, polished (1.74.1)

**Death's Cross falls as light** (Ko Ko: "the assassin death cross skill animation could look much better than the
drawn shape"). Marked: two thin red lanes over a red sigil turning under them, and the ring closing as it comes. Then
two blades of light cross it, one and then the other, each throwing sparks; the ground cracks under the crossing and red
embers rise; a kill below a quarter of its health is a white ring and wisps going up.

**No more drawn shapes in skills** (Ko Ko: "many of the subclasses skill still have drawn effects, please upgrade them
all to have good effects"). The rings and discs became light in 1.69; what was left were the flat rectangles (every
signature skill's lanes and streaks, a heavy blow's lane) and the little drawn diamonds of every burst. Now:
- a streak in the air is a narrow blade of light that draws along its length and throws sparks;
- a lane on the ground is a bright line down its middle with a soft mist of light over its width (still read as where the
  blow lands, never a flat slab);
- every burst is painted sparks, stretched along their flight and fading from white into the skill's colour, with a
  soft glow among them.
All in one place each (`src/render/renderer.js` `flash` and `burst`), so every skill that drew them changes together.

**The collections, polished.** What to do now sits at the top of the screen, under the map's name (it overlapped a
two-line tip at the bottom); the marks on the ground (the brazier's ring, the seed's patch, the X) are drawn over the
ground, so they never sink into it; the seed grows bigger and brighter as it grows.

### A collection for every subclass; every mage runs upright (1.74.0)

**Every subclass has a collection of its own**, as the Sharpshooter has the Roost (Ko Ko, 10 December 2026: "build the
roost, but designed for every other sub-class with no overlapping design ... chances for players to find goodies while
they play the game, and gambles on getting rare spawns ... the classes' collectables [must not] overlap or have too
similar themes or methods of collection, and should fit the subclass"). The whole plan: `docs/design/collections.md`.
- Eleven collections, each eight things (Common to Immortal), each won its own way, from the subclass's own play (P3:
  sideways goals, not only power):
  - **Berserker, The Trophy Wall**: a Challenger beast; its trophy only if it falls while you are below half health.
  - **Bulwark, The Crest Hall**: a herald knight no blow can harm; parry its blows and it yields its house's crest.
  - **Samurai, The Duel Scrolls**: a wandering master waits; at "NOW", draw first, inside the moment.
  - **Windrunner, The Sky Feathers**: a gust trail of rings; through each before it fades.
  - **Assassin, The Quiet Ledger**: a mark hides among ordinary foes; once struck, finish it before it slips away.
  - **Shadowdancer, The Starglass Case**: hidden where it fell; only your shadow shows it; trade places onto it.
  - **Pyromancer, The Lamplight Shelf**: ring a cold brazier all the way round with your Line of Fire.
  - **Frostbinder, The Glacier Blades**: ice that blows only chip; Shatter it until the blade comes free.
  - **Grovekeeper, The Seed Satchel**: plant a wild seed, grow it with fights nearby, pick what blooms (sometimes rarer).
  - **Ley Mage, The Ley Stones**: a hidden node; your Ley Circle's needle points to it; draw the circle on it.
  - **Corsair, The Doubloon Chest**: three torn map pieces make a map; dig at the X; two dice decide the coin.
- As with the wyrms: met on any map by chance per kill, five times as often on their own maps; one tracked, its sign
  filling with every kill until it comes for certain. A find always pays (a chest, gold, Wishdust); the first of each
  kind joins the collection and adds a little lasting power while you are that subclass (P2: small, but felt).
- **Pictures, not words** (Ko Ko: "proper images rather than just words"): all 88 rendered from the game's own models
  and the CC0 Fantasy Props kit (beasts posed as they stand, wanted portraits sealed in red, crests on shields, scrolls,
  wings, starglass, lanterns lit in their colours, frozen blades, blooms, rune stones, coins); a dark silhouette until
  found. No drawn pictures.
- **Tracked like a quest** (Ko Ko: "pinned into the focus tab like any quest (showing players what the dotted guide is
  bringing them ...)"): pin one and it sits in Focus; click its row to follow its trail; the guide says what it leads to.
  The pin belongs to its subclass: change subclass and it falls away by itself, and a meeting in progress ends (Ko Ko:
  "robust and handle cases like if players switch sub-class half way"). The Roost's wyrm hunt is pinned the same way now.
- **Easy to find** (Ko Ko: "The roost and other similar collection button should be much more visable"): a big button
  above the HUD's buttons, with the collection's picture, how far along, and what is happening (it glows "Here now!");
  **U** opens it; the Menu's row opens the same page (the Roost for a Sharpshooter).
- While a meeting is on, one line says what to do, with its keys; the world shows it (a pillar of light, the gust's
  hoops, the brazier and its ring, a red thread over a mark, the ley needle, the seed on its patch, the X).
- Tests: `test/troves.test.mjs` (every way won and lost in the simulation, switching subclass, tracking, the record,
  the power).

**Every mage runs upright** (Ko Ko: "the frostbinder's base form running is bad too", then "actually all the mages have
bad running"). The Mage, the Pyromancer, the Frostbinder, the Ley Mage, the Pyromancer's and Ley Mage's forms, the young Mage and the Wishkeep's mages ran on
Tripo's own sprint: bent far forward in a lunge, the staff thrust out ahead. The Archer's upright run is copied onto every
mage body (`tools/models/copy-clips.mjs`; the old models are in `assets/models/archive/*_magerun.glb`), and the staff is
carried at the ready (P1: a hero that looks wrong moving feels wrong).

**The automated playtests run behind the opening.** They start in a fresh browser, as a brand-new player does, so
the opening played for them: its cold open took their Esc (the Waygate's window "would not close") and it came before
the sign-in they test. A browser driven by automation now skips it unless its address asks for it (`?opening`, as the
opening's own replay does). Real players are unaffected.

### An opening scene; skill-shots aim themselves; Deep Freeze on dummies; a calmer Frostblade (1.73.0)

**The opening** (Ko Ko, 10 December 2026: "making an short opening scene for the game (think aqw) to get players
introduced to common key mechanics / tutorial for fresh players"; "You can do what you think will be best. The opening
goal is just to help new players get into the game easier"). A brand-new player's first Explore plays it once; a
returning player never sees it, and **Skip the opening** (top left) ends it at any time.
- A short cold open (four paintings: Asterfell, the Sanctum's star, the Husks, Haven in frost; "Nineteen years later.").
- Then Haven, nine small steps, each with who is speaking, one tip with its keys, and a step counter: walk to Bram;
  equip his gift (a Fine weapon named for him: "Bram's Sword", "Bram's Bow"...); parry his practice golem's pale blows
  (Space); walk out of its red one; fight a Husk through the fence (right-click, then Q, and a potion when hurt); watch it
  get back up where it fell (the world's rule, from Wren, not a lecture: it stands calm and is let go); name the Wishkin;
  take Wren's first quest, and follow the glowing trail out.
- Built from what Adventure Quest Worlds' opening is liked for: it teaches only moving, fighting, using an item and
  where to go next, stays short, shows the quest arrow, and pulls the player out into the world (P5, P9).
- The fighting happens in a copy of Haven (the real Haven stays a safe town). What it gives (the Wishkin, its name and
  Bram's weapon) is given in the real world by one command that works once, and only for a hero of level 5 or less, so
  it cannot be used to fetch a weapon later. Online, the gift is given on the server world when you arrive.
- Pip's new side quest, **Shapes in the Grass** (level 4), is for heroes who have the Wishkin.
- Tests: `test/opening.test.mjs` (each step can be done in the simulation; the gift once; Pip's quest needs the Wishkin).

**Skill-shots aim themselves** (Ko Ko: "all skill-shot skills should auto aim by default unless otherwise stated" /
"nearest enemy to player or cursor"). A skill you throw, shoot, swing or drop on enemies goes at the enemy nearest your
cursor (within 4 m of it, and in the skill's reach); with none there, at the enemy nearest you in its reach; with none at
all, where you point, as before. It is the rule targeted skills already used, now for every aimed skill (P8: what you
meant is what happens). A skill with a cast bar keeps its enemy and goes off where that enemy has got to.
- Otherwise stated: skills that move you (dashes, blinks, leaps, charges, Grapple, There and Back, Waiting Blade,
  Eclipse, Slipstream), skills that put something down (circles, a turret, a sapling, cinders, your shadow, Line of
  Fire, Crosswind) and Sap Gift (an ally's) go exactly where you point; their tooltips say so. A shot aimed while held
  (Deadeye) goes where it was aimed. So does a second press inside a skill's window (Reaver's Fall leaps where you point), and a
  skill that throws you back (Chain Shot, Send Off, Sun Wheel, Headwind) pointed away from the enemy: aiming behind you
  to be carried forward still works.
- Held previews show where the skill will really land. **Settings: Aim skill-shots for me** turns it off (on by default).
- The aim is worked out in the simulation, so the server world aims the same way. Tests: `test/aim.test.mjs`.

**Targeted skills say there is nobody in reach before their cast bar** (Ko Ko: "frostbinder's d skill only says no
enemy in reach after the channel bar is completed. please make sure all targeted skill that require an enemy says no
enemy in range/ targeted before the channeling"). Every skill that must find an enemy (strikes, barrages, ricochets,
blinks, Requiem, Night's Verdict, shots, Dragon's Gaze, the fire clones, Deep Freeze, Uproot's turrets) checks first; with
nobody there it says so at once and costs nothing (P8).

**Deep Freeze freezes training dummies** (Ko Ko: "the skill itself is bugged as it currently does nothing when i tested
on training dummies"). It turned dummies away as if nobody were there; it freezes them now like anything else.

**Big pop-ups wait a second before they can be dismissed** (Ko Ko: "the big pop ups should also be able to be dismissed
only 1 second after to prevent accidentally dismissing them"). For its first second a big pop-up (the banners, the catch
card, the wyrm's prompt, a boss's line, each story line, the augment picks) lets clicks through to the game under it,
and the augment keys wait (P1: a click meant for the fight does not throw away a reward). `test/popguard.test.mjs`.

**The Frostblade walks upright and runs like a swordsman** (Ko Ko: "the frostbinder's bossing form does not have a
good running animation" and "walking is also a little hunched"). The form borrowed the Mage's staff run and a walk that
pushed his head forward; the Warrior's sword run and walk are copied onto his body (`tools/models/copy-clips.mjs`; the
old model is in `assets/models/archive/form_frostbinder_p_magerun.glb`).

**A lake has its fishing cursor everywhere on its water** (Ko Ko: "Hovering mouse over a lake still does not have a
unique cursor"). Only water the land itself draws counted; many fishing pools are not that water. Anywhere on a fishing
pool's own water now shows the fishing cursor (never on the Wishkeep's bridge), on hills too.

### The Wishkin is the mascot (1.72.3)

Ko Ko, 10 December 2026: he wants a mascot that is "cute and well liked ... well established during the main quest";
of the options he chose the Wishkin. The Wishling it replaces is an enemy in the game (the light that gives other
enemies what they want), which players never come to like.
- The title screen's mascot is now the Wishkin: the little white wish-spirit bunny every hero meets through Pip's quest
  at level 4. It sits at the end of "wish", glowing pink and white the way it does at your heel. It is rendered from its
  own model (`assets/art/mascot_wishkin.webp`); the Wishling's picture is gone.
- How the Wishkin enters the main story is part of the opening scene, which is being planned with Ko Ko (his call:
  story beats). Ko Ko decided.

### The Assassin's Black Needle and Whirl of Blades: harder and further (1.72.2)

Ko Ko, 10 December 2026, 13:05: "I remember it was the assassin's skills which has little damage and range which
seemed weak" (his W and R keys: Black Needle and Whirl of Blades; 1.71.10 had raised their damage only).
- **Further:** Black Needle flies 14 m (was 11) and is a little wider (1.1 m, was 0.9), so it is easier to land. Whirl
  of Blades cuts everything within 4.4 m (was 3.4). The Rogue's own Whirl and the other subclasses' are as they were.
- **Harder:** each now strikes 2.4 times as hard as the Rogue's (was 1.8).
- On the bench (five fights, one boss): 9.32M to 9.83M. Black Needle went from 4% of his damage to 5%, the Whirl from 7%
  to 9%. Requiem is as it was. Claude decided (P1, P2).

### The last drawn scenery given models (1.72.1)

From the morning's check ("anything still drawn in code"), and Ko Ko, 9 December 2026: "Please replace all drawn objects".
Twelve kinds of scenery in the lands were still shapes the game drew in code. Each now uses models: the nature kit's,
the Tripo models made for this world, and three new ones joined from Quaternius's free Fantasy Props kit (credited in
ASSETS.md).
- **New models:** pottery (two vases, a pot and broken shards: the Dunes, the Glass); a bookshelf filled with books, and
  fallen books and scrolls (the Drowned Archive).
- **Combined from existing models:**
  - **Mesas:** the kit's rock, banded in the sandstone's colours.
  - **The Sanctum's floating rocks:** a rock hanging upside down over a stub of stone, with a crystal on top.
  - **The Hollow's fungus rocks and spore caps:** the kit's rock with the Hollow's own glowing mushrooms growing on it,
    and clusters of them.
  - **Lava rocks:** a dark boulder split by shards of black glass with fire in their seams.
  - **The city's rubble:** a sandstone block and a fallen column.
  - **Kelp, wheat and heather:** the kit's tall grass and flowering bush, in their own colours.
- **The kit pieces' own colours** (the Fantasy kit paints its pieces on their points, over a grey trim texture) are now
  kept under the land's tint. Before this fix the first pottery came out white.
- **Still drawn in code** (there is no model for them yet): bones, embers, ash piles, snow drifts, leaf piles, the tent,
  the haystack and the gear ring.
- **Follow-ups on the main bar:** 1.72.0 lit the open follow-up only on the class and book skills. The main four (Q, W, E,
  R) now light in blue too.
- Checked: pictures of the Dunes, the Maw, the Hollow, the Sanctum and the Drowned Archive. `npm test` passes. Claude
  decided (P10, P14).

### Follow-ups, and a chain reaction on every skill (1.72)

Ko Ko, 10 December 2026, 11:16: "I still want more combination (or chain) skills in this game. Every skill in each
subclass should feel well inter-twined and important with unique twists." The whole design, with every kit's loop, is in
`docs/design/skills-8-follow-ups.md`.
- **Follow-ups (new).** Every skill has a twist of its own when used within 3 seconds of one particular other skill of
  its kit. There are 119 in all. In each kit the pairs run as one loop through every skill, so each skill sets one up
  and pays one off. Examples:
  - **Pinned Shadow:** the Assassin's Black Needle right after Shadowstrike pins what it passes through (stunned, and
    Exposed).
  - **Uppercut:** the Berserker's Rising Cut out of Whirlwind lifts them off their feet.
  - **Lance Pair:** the Frostbinder's Frost Lance after a Rime Lance strikes 20% harder.
  - **Riding the Gyre:** the Windrunner's Slipstream after Turning Wind readies Evasive Roll at once.
  A twist can hit harder or surely crit; stun, slow, pull or push; lay the kit's own primer so the next skill reacts;
  burst, leap or strike again; or give cooldowns back and mend.
- **Easy to see:** the skill whose follow-up is open is lit on the bar in blue, and its name rises over you in blue as
  it goes off. Each tooltip names the skill it follows and the follow-up it opens.
- **A chain reaction on every skill that strikes:** 41 new ones (Faultline, Shake the Ground, Broken Earth, Wyrm Swarm,
  Squall, Thornburst, Fang and Fang, Blade Ring, Ricochet Round, Wildfire, Hard Frost, Ring Resonance and the rest).
  Every skill now sets off something of its own on its kit's primer. The only skills without one strike nothing
  (Steady Breath, Loaded Dice, Spirit Song, Cast Shadow, Slipstream, Double or Nothing, Brace), prime by themselves
  (Death Lotus), or are basic attacks (Barrage). The Berserker's Crimson Oath, a toggle, has none either.
- **Balance** (five fights each on the bench): the two kits far above the rest, the Berserker and the Shadowdancer,
  got no damage from their twists, only control and tempo. The weakest got the most: the Grovekeeper +28% (6.0M to
  7.7M, now near the middle) and the Corsair +18%. Every other kit moved by under 7%.
- Checked: `test/follows.test.mjs`. In every kit, each skill has exactly one follow-up and they form one loop. All 119
  go off when their skill follows the one they name, and not after another skill or too late. A boss keeps its feet.
  A cooldown twist and a harder-hit twist are measured. Every skill that strikes has a reaction. The Chain Shot test
  now uses Loaded Dice as its "skill with no reaction" (P11).
- **Ko Ko decided** (he asked for it): a new combat mechanic. Claude chose each twist inside the kits (P1, P2, P3).

### Every Immortal and Eternal its own picture (1.71.15)

Ko Ko, 10 December 2026, 11:11: "yes please make the eternal gear and immoral more unique" and "and look cooler".
- **Each of the 13 Immortals and 8 Eternals now has touches of its own** around its model: other models of the game's
  set and light, drawn in the same render (`tools/models/gearjobs.mjs` SPECIAL, `tools/models/gearicons.html` FX).
  - **Stormcaller:** lightning running up the blade. **Stormstring:** a lightning arrow across the bow.
  - **Nightfang:** a violet crescent moon over the crossed fangs. **Wishfall:** a falling star with its tail.
  - **Edric's Sword:** a blue light. **Crown of the Undying:** the golden laurel round it and a halo above.
  - **Unwished Crown:** a broken halo, the crown coming apart into motes. **Aegis of Retribution:** red rays.
  - **Sporeheart:** a green heart glowing in the breastplate, spores about it.
  - **Slipstream Treads:** golden wings and wind. **Oathbreaker's Signet:** a dagger through it and a red crack.
  - **Edric's Colours:** a blue stone. **Timekeeper:** a clock face of light round it.
- **The Eternals are white and red, all with red light from behind and red motes:**
  - **Everblade:** a winged guard. **Everstring:** an arrow of light. **Everfangs:** a red star where they cross and a
    ring of light. **Everflame Staff:** the phoenix on its head. **Crown Without End:** a ring of light above that
    never closes. **Mantle of Always:** great wings behind it and a red clasp. **Unending Stride:** white wings.
    **The Last Ring:** a red star stone.
- **In the bag their pictures breathe**, a slow swell of light (still for players who ask for less motion). They have
  no drop shadow, which would have darkened their light.
- Nothing new to credit: the laurel, wings, phoenix and star stone are the game's own Tripo models (ASSETS.md).
  Claude decided (P14: our own models only; P15).

### Gear icons from the models, not drawn (1.71.14)

Ko Ko, 10 December 2026, 10:44: "can we get non-drawn icons for all the gear?"
- **Every piece of gear now shows a picture rendered from a 3D model**: weapons of every class and tier, every
  armour slot and tier, starter weapons, set pieces, Immortals and Eternals. That is 145 pictures in
  `assets/icons/gear` (128 px, about 830 KB in all, loaded only when shown). The rarity tile and frame are still painted
  round each one, with the Immortal badge and the Eternal's turning light.
- **Where the models come from:** our own Tripo models (the ones the heroes hold, and the gear models), so nothing new
  to credit and no credits spent. `tools/models/gearjobs.mjs` lists each picture and `tools/models/gearicons.py`
  renders them.
- **A weapon by its name:** Frostbrand is the ice blade, the Sunscar Scimitar the curved one, the Gloomthorn Blade the
  jagged one, the Obsidian Greatsword the broad one. Rimewood and Sunscar staves are the frost and fire staves.
  Daggers come as a crossed pair. Each set's weapon is its subclass's own (Bloodbound the Berserker's axe, Ashen the
  Pyromancer's staff).
- **What it is made of:** each picture keeps its model's light and shade, recoloured toward its material (rust, iron,
  steel, runed, frost, sunscar, gloom, storm, obsidian, star). A plain tint barely showed: ten helms came out in one
  brown. The finer the tier, the more its accent glows. Immortals are gold, each its own gold so two Immortal rings
  can be told apart. Eternals are white with red.
- **Laid the way the drawn ones were:** a blade runs from the bottom left to the top right, point up, flat side
  facing us. It is placed using the tip, butt and guard the game already measured for holding it.
- **What is the same:** armour has one model per slot (helm, chest, boots, ring), so its ten tiers differ by
  material, not shape. The drawn pictures had ten shapes each. If a slot needs more variety, it needs more models.
- Checked: a Rogue's and a Mage's bag in a test game, and every icon on contact sheets. `test/gearicons.test.mjs`
  checks that every item of every class, slot, level and rarity, every set piece and every Eternal has a picture,
  and that every picture listed was made (P11). Claude decided (P3: a look, not power).

### The wave and disappointed emotes fixed properly (1.71.13)

Ko Ko, 10 December 2026, 10:46, with a recording: "the waving and disappointed emotes look bugged to me".
- **What was wrong, underneath:** an emote that turns the same bone twice in one frame (the head bent down and then
  shaken, the chest leaned and turned) saved that bone twice, and putting them back in the order saved kept the first
  turn. During the clips' blending, a bend crept in frame on frame. Bones are now put back last saved first. A hand the
  emote straightens is saved and put back too (P13).
- **Wave:** in the recording, on the Assassin's narrow shoulders, the hand swung across over his head, so the whole arm
  flailed. The hand now stays well out to the side of the head, close enough to the shoulder that the elbow bends. The
  elbow is held out and down, so the forearm stands up and swings from it.
- **Disappointed:** the head hangs less (seen from above, the deeper hang lost it in the shoulders), and the hands hang
  clear of the thighs.
- Checked: frames of a Rogue waving and disappointed. `npm test` passes. Claude decided (P1, P8).

### The default stickers back, and Exposed and Debt said plainly (1.71.12)

Ko Ko, 10 December 2026, 10:33: "the stickers are not right, I would like a cute chibi version in the stickers not the actual
character portrait ... Let me know if this isn't possible without tripo credits so we can go back to the default ones", and
10:34: "assassin's exposed debuff is also hard to understand. My current understanding is that it is a debuff that applys
damage but just delayed (I could be wrong). Could phrase it better".
- **Stickers:** a chibi needs new art. I tried our own hero models with the head made bigger and the limbs shorter, and it
  came out as the hero with a swollen head, not a chibi: a realistic face with no expression. So the faces cut from the
  portraits (1.71.11) are gone, and every sticker is the default again. The code that puts a face in the bubble stays,
  empty, for chibi faces if they are ever drawn.
- **Exposed and Debt:** any skill whose text uses one now has a short note under its tooltip, both the plain line and the
  Shift detail, saying what it does and what it doesn't:
  - Exposed: an opening for a few seconds. It takes 15% more from you, every side of it counts as its back, and your other
    skills set off their chain reactions on it. It deals no damage of its own and nothing is delayed; a boss takes only
    the 15%.
  - Debt: the delayed blow, from his passive of that name. A fifth of what you deal over 3 seconds is written down and
    dealt again in one blow. The Berserker's Blood Debt doesn't pick up this note.
- `npm test` passes. Claude decided (P8: readable).

### Stickers in your own face, a mascot, and a new Afterwish wordmark (1.71.11)

Ko Ko, 10 December 2026, 10:04: "can you also make the stickers using the sub-classes face features rather than the generic
ones. Our game also needs an mascot. Try to make the After Wish Logo looks better and unique".
- **Face stickers:** the ten face stickers (happy, laugh, love, wow, sad, angry, phew, ?, !, la la) now show the sender's own
  face, cut from their subclass's (or class's) painted portrait (`assets/stickers/face_<id>.webp`, 16 faces). The face is
  ringed in the feeling's colour (love is pink, angry red with a glow, sad blue and dimmed), and the feeling's old cartoon
  sits as a small badge at its side, so it still reads at a glance. Over heads, every player's sticker is their own face; on
  the wheel, yours. The bosses' badges are as they were.
- **A mascot: the Wishling.** The hooded little spirit of the wishes already wanders the game (made with Tripo, ASSETS.md)
  and is the weakest thing you meet, the way the oldest game mascots are. It now waves from beside the name on the title
  screen (`assets/art/mascot_wishling.webp`, rendered from its model).
- **The wordmark:** AFTER in small, spaced gold capitals over a great italic "wish" in ivory turning to ice blue. Its i is
  dotted with a four-point wish-star that falls in once along a thin trail and then breathes, and the Wishling pops up
  beside it. That is the one moment of motion, played once. It doesn't move for players who ask for less motion.
- Checked: pictures of the sticker wheel as an Assassin, a sticker over his head, and the title screen. `npm test` passes.
  Claude decided the look; whether the Wishling is the mascot is Ko Ko's call.

### The Assassin's W and R pull their weight, no cast without a target, emotes fixed, a clearer Wishkeep line (1.71.10)

Ko Ko, 10 December 2026, 09:48 to 10:02: "assassin's w needs more power budget. Maybe add extra unique chain interactions
for the class", "assassin's q also should not have a cast time if there are no targets", "assassin's r also need more
power", "wave emote is broken, laugh emote can be slower to look genuine (too sporadic), anger needs to be changed to
express anger more", "disappointed the head is glitching", "archer tears start correctly in the eyes, but then suddenly
changes to come from the legs" ("for all classes"), and the Wishkeep's "[ or ] to change" (09:48).
- **The Assassin's W and R** are Black Needle and Whirl of Blades, on the W and R keys. On the bench each was 1 to 2% of his
  damage. Now each has a part in his chain of openings:
  - **Black Needle** leaves every enemy it passes through Exposed for a second, so Shadowstrike finds its back and he deals
    15% more to it.
  - **Needlework:** a needle on an opening now also cuts it and everything within 2.5 m for 30% of the hit, as well as
    holding the opening and giving Hush back.
  - **Bloodwheel** (new): Whirl of Blades on an opening draws in everything within 4.5 m, cuts it for 35% of the hit, and
    makes Black Needle ready again. So W, R, W, Q is a rhythm.
  - Both strike 80% harder. To pay for that, Requiem is a fifth lighter (each strike 2.72 attack damage + 32 + 10.4 a level,
    from 3.4 + 40 + 13).
  - Bench (an average player, five fights): 8.76M a second becomes 9.57M. Black Needle goes from 1% to 4% of his damage,
    and Whirl of Blades from 2% to 6%. Tried first and turned down: both twice as hard with no change to Requiem, which
    came to 11.7M, past every kit but the two outliers. (P2: each upgrade felt; P12: no new multiplier stacked on the
    others.)
- **No cast without a target:** a skill that strikes one enemy (Shadowstrike, Mercy Stroke, a barrage, a ricochet) with
  nobody in its reach now says "no target" at once and isn't spent. Before, it stood through its whole cast time first
  (P1: feel).
- **Emotes:**
  - Wave: the hand is up beside the head and the forearm swings from the elbow. Before, the arm was held straight out with
    the hand moving 8 cm, which read as frozen.
  - Laugh: the shoulders shake about two and a half times a second, in bursts that come and go, instead of six. His laugh's
    whole cycle is longer.
  - Angry: hunched and leaning in, shoulders up, both fists up and shaken hard, a stamp every second or so, and steam
    puffing from the head.
  - Disappointed: the hand used to sit on the forehead while the head shook under it, so they passed through each other.
    Now the shoulders slump, the head hangs and shakes slowly, the hands hang in front, and a long sigh lifts the chest.
  - Cry: the body is drawn lifted onto the hills but its bones are not, and the tears came from the bones, so on a slope
    they fell from the legs. They're lifted with the body now (P13).
- **The Wishkeep's line** reads "next siege: Night 42 · press [ for an easier night, ] for a harder one", and the Wishstone
  count has its comma (P8). It waited for this release because it changes the game world.
- New tests: the needle's opening, Needlework and Bloodwheel (chains), and a strike with nobody in reach (cast time).
  Pictures of the wave, angry and disappointed emotes and the cry on a slope. `npm test` passes.
- Claude decided the numbers and the poses. The new reaction (Bloodwheel) and the needle's opening are the chain
  interactions Ko Ko asked for: P1, P2, P8.

### Skills no longer vanish under the training yard, and a real wyrm for Circling Wyrm (1.71.9)

Ko Ko, 10 December 2026, 09:48: "confusing tip at the top UI in wishkeep '[or] to change'", "D skill of sharpshooter hidden
under ground (same for many skills). need actual dragon animation for the d skill rather than the drawn shape of dragon."
- **Skills hidden under the yard:** the training yard's painted earth (1.71.5) is see-through at its edge, so it is drawn
  with the see-through things. It was drawn after them, over every mark a skill leaves on the ground. It is now drawn first,
  so every ring, burst and mark shows on top (P8: readable; P13: a bug).
- **Circling Wyrm** is now the game's own wyrm model, the one that guards the Sharpshooter. Its body bends along the ring it
  flies round the foe, in whatever look she wears. The drawn curl only flies until the model has loaded, and the model is
  removed when the skill ends.
- **The Wishkeep's line** is reworded in the next release, not this one. That line comes from the game world, and changing
  it restarts the server world; someone was playing, so it waits.
- Checked: a picture of the wyrm circling the middle dummy in the yard, with its ring showing over the earth. `npm test`
  passes. Claude decided (P1, P8, P13).

### Benches, notice boards, the Echo Ring, altars, the Seraph's plinth and the Telling Glass made real (1.71.8)

Ko Ko, 10 December 2026, 09:10: "yes please carry on" (the next things still drawn in code: "no more drawn models please").
- **The Wishkeep plaza's benches** are plank benches from Quaternius's Fantasy Props MegaKit (CC0), shortened to fit the
  plaza's 1.6 m spots so they stay inside their solid footprint (nothing passes through).
- **Haven's Bounty Board, the Nightmare Board and the Wishes** are now one roofed notice board. Its two beam posts, plank face
  and lean-to roof come from Quaternius's Medieval Village MegaKit (CC0), with rolled bounties from the Props kit pinned on it.
  From above, the old board showed only a thin beam; now its roof shows. The Nightmare Board's copy is black wood with a
  crimson glow, as before. The wood is weathered a little to sit with the town.
- **The Echo Ring's seven stones** are our weathered standing stone, turned and sized one by one, with a shard of our
  crystal glowing and turning on each. The drawn disc under them is gone, so the ring stands on the meadow.
- **A boss's altar and the palace stair:** their box stones are now the same standing stone, washed in the altar's colour.
  A boss's are still ankle-high, so they stay out of the fight's way.
- **The Seraph's plinth** is a brick-sided stone plinth with ten candles, washed white. Each candle has its own small flame,
  and the statue stands on top as before.
- **The Telling Glass** stands on a stone foot from the village kit. The glass, its sand and the black line that won't fall
  are kept as they were.
- `tools/assets/compose.py` now joins pieces from both kits into one model. Each texture sheet is a band across the whole
  atlas, so the kits' planks and trims can still repeat sideways. The pieces of each model are listed in
  `tools/assets/composed.json`.
- Credited in ASSETS.md and on the Credits page. A drawn version only shows if a model can't load (a page opened from disk).
- Checked: pictures of the plaza benches, both of Haven's boards, the Echo Ring, the Seraph's plinth, the Wishes board and the
  Telling Glass. I couldn't get a probe to a boss altar, so the altar stones weren't photographed; they use the same code as
  the Echo Ring's stones, which were. `npm test` passes. Claude decided (P3, P14).

### Real models for the training dummies and Lark's herb stall (1.71.7)

Ko Ko, 10 December 2026: "the training ground ... needs proper models, especially ... training dummies", "Lark's stall in
haven is still drawn. Please give it a real model", "use free online licensing non-problematic models and credit them",
then (08:09) "is there any better models for the dummy and stand?".
- **The training dummies** are now a sack-headed straw dummy on a post with a cross foot, and **Lark's herb stall** is a market
  stall with a red awning, stocked with a crate of carrots, tinctures and bottles, a pot, a sack and a crate of apples.
  Both come from Quaternius's *Fantasy Props MegaKit* (CC0, checked in the pack's own licence file). Its textures are hand-made,
  so it suits the painted look better than the flat low-poly dummy and stand first found. Poly Pizza refused automated downloads,
  so our free-asset fetcher took the pack from OpenGameArt instead. Credited in ASSETS.md and on the Credits page (P14).
- `tools/assets/compose.py` joins a model's pieces into one mesh with one material on an atlas of the pack's four texture
  sheets, because the game's prop loader draws one mesh with one material. The pack's iron relied on a metal finish, which
  our props turn off, so its iron sheet is darkened instead.
- A dummy stands inside its own body, so it rocks on its foot when struck or stunned, and it flashes on a hit like before.
  The drawn straw man is kept only as a fallback for when the model can't load (a page opened from disk).
- **A bug in the prop loader** (render/props.js): a packed model stores its positions as small whole numbers scaled by its
  node. Moving it into place clipped anything more than 1 m from its middle, so a model over 2 m tall broke into spikes.
  Positions and normals are now unpacked first. The Tripo models were all small enough not to be clipped, so they don't
  change (P13).
- Checked: pictures of the yard's three dummies, Lark's stall beside her, and the Wishkeep's plaza and lake. `npm test` passes.
  Claude decided (models inside the yard and the stall we already had; free assets Ko Ko approved; P3, P14).

### Skill indicators lie on the land again, and read cleaner (1.71.6)

Ko Ko, 10 December 2026, 08:10: "the skill indicators still do not look great, also they get caught in the ground" (a
picture of a fan of fire shots: ten flat sticks running under a slope and into a tree's foot).
- **Caught in the ground (a bug from 1.71.5):** the drawn hills lift every built-in material, but the new indicator shaders
  were our own and were not lifted, so on a slope the land rose over them. Each one now reads the same height field the
  ground is drawn from and lies a little over it, on any hill (P13: a bug, fixed; P8: readable).
- **The fan's lanes** were each a faint band plus two thin edge bands, which drew as flat sticks. A fan now draws its shots
  as soft beams: a bright thread down each with light running out along it, a fill strongest at its heart, light that adds
  where beams cross near the hand, melting into the patch where each lands. Every other lane is now one band whose own
  shader draws its edges (P8).
- **Flatter, crisper shapes:** the reach round you is a fine line with no fill (the old glow made it read as a glass dome);
  a landing circle has a sharp edge, a glow only a hand's width inside and an even fill; a cone's fill is lighter; the
  sky blue is a little clearer. Rings at a signature skill's end get a faint fill and notches; a large ring stays a line.
- A short piece of a curved indicator no longer fades at its start, so a curve's pieces join without gaps.
- Checked: pictures of a landing circle, a line, a cone, a fan, three thin returning lines and a path, and a line and a
  circle laid over a raised test ridge. `npm test` passes. Claude decided (render-only; P1, P8, P13).

### Skill indicators remade, the Hollow's mushrooms at home, a painted yard floor, the Ley Mage's circle put away (1.71.5)

Ko Ko, 10 December 2026, 07:41 to 07:44.
- **Every skill indicator is remade** ("too basic ... make it like league, do not copy exactly"): the reach, the circle
  where a skill lands, a shot's line, a cone, a dash and every signature skill's parts are drawn by shaders of our own
  (render/aimfx.js): a crisp pale edge with a soft glow inside it, a faint fill that grows toward where the skill
  reaches (and flows outward along a line), a second fine line and small diamond notches along a cone's arc and a
  circle's rim, a four-point star at a circle's heart, a double arrowhead where a shot ends. Pale sky blue; gold for a
  miracle. Each line keeps its width in metres at any size.
- **Gloomcap Hollow's great mushrooms belong there now**: the model's red daylight toadstool is read in grey and
  coloured by the Hollow's own violets and blues, its white spots and gills glowing a cold cyan like the small fungi.
- **The training yard's floor is hand-painted earth** (Cethiel's Tileable Dirt Textures, CC0, credited), tiled with its
  own relief and fading into the grass.
- **The Ley Mage can put her circle away**: press Ley Circle again while it is coming back, and Ley Step blinks where
  you aim again.
- **A portal no longer says "sealed" once its map is open** (a quest finished on the server did not refresh the label).
- A fetcher for free models and textures (`.github/workflows/assets.yml`, `tools/assets/`): every source with its
  author and licence, fetched as is, never run.

### The lake out past everything, fish that look like fish, the grade you can't miss, and pop-ups you can pop (1.71.4)

Ko Ko, 10 December 2026, 07:06 and 07:07.
- **The Wishkeep is wider again** (64 m out from the Hearth, and still growing with the keep), and **its lake lies far
  out east**, past every work the keep can ever build (the East Fields stood in it). Checked at every stage of the keep:
  nothing stands in or by the water.
- **Fish shadows are fish**: each is the outline of a kind that lives in that water (a pike's long nose, a ribbon
  tail, an eel), soft-edged and sized by kind, and each swims its own way: wider or tighter, either way round, its own
  pace, a dart now and then, its tail beating.
- **Every fishing press throws its grade up big** over the bar (Perfect!, Good!, Bad) with a burst and a sound, so you
  know it registered; **the catch card wears the catch's grade** (Perfect, Good or Rough catch: its worst press).
- **Every pop-up can be clicked away**, and bursts like a bubble: the catch card, the grade, the big banner (the rare
  one too), the hint, speech bubbles, a boss's line, the wyrm's catch prompt. The click goes no further.
- **The halls and the Hearth wear painted icons** on their labels: a shield for the Bastion, an arrow in the wood for
  the Lodge, stars for the Observatory, dice for the Market, a bloom of fire for the Hearth.

### Fishing graded Bad, Good and Perfect, wyrm icons in the Roost, the Wishkeep's buildings labelled, the bridge gone (1.71.3)

Ko Ko, 10 December 2026, 06:42 to 06:46.
- **Fishing grades every press**: the gold band on the bar is Good, the white band in its middle Perfect, off it Bad,
  and the grade is said the moment you press (under the bar and over the water, with its own sound). The bite: any
  press hooks, a better grade a better fish (Good 1.2 times, Perfect 1.6 times as likely to bring up something
  rare). A fish that fights: one Bad pull only slackens the line, a second throws the hook. A catch is Perfect only if
  every press was.
- **The Roost shows every wyrm's picture** (each rendered from its model), and one shadowed wyrm with a question mark
  for every wyrm not caught yet.
- **The bridge is gone** (you walked through it), and the lake lies further east, well clear of the mine and the halls.
- **The four halls and the Hearth wear a gold label** with a pointing hand, their name and "Click", over the building
  itself; the drawn tier rings round the halls are gone.
- **A fishing cursor of its own**: a fish leaping at a hook, over any water you can fish.
- **Walk the keep (K) and Possess the Seraph (Y)** moved to the right, above the menu buttons, clear of the skill bar.
- **The Bulwark's slashes are light, not shapes**: Cleave, the bashes and the Aegis's three Dawnbreaker blows are a
  sweep of glow and painted sparks streaming along the blade's path at blade height, heavier with each Aegis blow; the
  ringed sun mark under Shield Bash, the last Dawnbreaker blow and Judgment is gone (cracked ground and rising light).

### Skills you can read at a glance, the Hearth made, the Bulwark's blows painted (1.71.2)

Ko Ko, 10 December 2026, 06:03 and 06:04.
- **Every skill has a plain one-line explanation**, shown by default: what it does and why you'd press it (about 240
  skills, `src/ui/skillshort.js`). **Hold Shift for the full description**, now laid out for reading: the first
  sentence as a lead, then one point per line, and each named rule (Iaijutsu, Chain, The wall, Passive while slotted
  and so on) in a box of its own with its name in bold. The same on the Mastery cards (the global Shift peek).
- **The Hearth is a model of our own** (a stepped white-and-crimson plinth with a bowl of embers), its fire flames and
  embers rising off the bowl; **the courtyard round it is painted** (round flagstones with a gold star and a crimson
  ring) in place of the star and border drawn in code.
- **The Bulwark's blows no longer look drawn**: Shield Bash is a burst of gold sparks and dust with a cracked painted
  ground; the Aegis's three Dawnbreaker blows are sweeps of gold light and sparks along the swing, not drawn crescents;
  Judgment is a soft swell of light, the painted sun, and a column of light rising. And no impact in the game spreads
  the two crisp rings any more: a soft swell of light and a ring of dust thrown outward instead.
- **Credits** moved out of the pause menu's list to a small link at its foot, by the lag report.
- Tripo: one model and one painting, 40 credits; 5 left.

### A wider Wishkeep, a bridge that reaches the shore, a training yard, credits, map badges, and Dimension Step capped (1.71.1)

Ko Ko, 10 December 2026, 05:25 to 05:38.
- **The Wishkeep is half again as wide** (48 m across its middle, from 32; it still grows with the keep), with a wood as
  thick on the wider land. Its lake is bigger and lies east of the plaza.
- **The bridge runs from the shore facing the plaza straight across to the far shore**, both ends well up on the
  banks, its deck level (two lengths of our pier, end to end). You walk onto it from the grass.
- **Clicking on the bridge walks you there** instead of starting to fish: a pool is picked by the water under the
  pointer, never by the bridge over it. And **the fishing hook cursor shows anywhere over the water**, not only over
  the middle of the lake.
- **The four halls answer to a click on the building** itself, not only on the banner in front of it.
- **A training yard** south-west of the plaza: three dummies in a row (a single skill on one, or a sweep on all
  three), packed earth, archery targets, a weapon rack, lanterns. The lone dummy by the mine is gone.
- **Every map in the Waygate and waystone lists has its own round painted badge** (the map's oil painting from the
  loading screen), so a map can be found by its picture alone.
- **A waystone in any Depth of the Deep opens the whole stair**: from the Quiet you can go down (or up) to any other
  Primordial whose Depth is open.
- **Dimension Step never does more than 30 seconds of your boss damage** ("way too strong"). It was 30 s at level 0
  and 480 s at level 50. Now 12 s at level 0, 21 at 50, 30 at 100; Kindle and Twice bring you to the cap sooner, not
  past it. A Nightmare boss's extra health for a Step-holder follows the Step's real length (P2: the Loom's levels
  still show, P7).
- **Credits**: a button on the opening page and in the pause menu opens a page crediting STUNNED Games, Claude, every
  piece of music (Scott Buckley), the soundfont and sounds, the free model and animation packs, and the tools and
  typefaces. To add one, add a line to `src/ui/credits.js`.

### A teleportation circle, a lake with a bridge, and our own models for the last drawn things you walk past (1.71)

- **The Waygate is a magic teleportation circle** (Ko Ko: "the waygate looks ugly, can you make an actual magic
  teleportation circle"): a disc of carved stone set into the ground, its rings of runes lit from within and breathing,
  motes of light rising off it, a storm of them while it carries you. The stone arch and the turning rings are retired.
- **The Wishkeep's lake is nearly twice as wide, with a real bridge across it** that you walk over (you stand on its
  planks, not in the water under it). It always lies in the same place, east of the plaza, and nothing grows in it.
- **Ponds out in the world have no pier**: you fish from the bank, as Ko Ko asked.
- **Our own models (P14) in place of shapes drawn in code or kit pieces:** the mine (a timbered tunnel in a rock face,
  with its cart of star-glass), the fields (rows of standing wheat and a scarecrow), the orchard's beehives, every
  waystone (a carved standing stone with glowing runes), every treasure chest (tinted gold or star-blue by how good
  it is), the fire-baskets and lantern posts of Haven, Sunmere and the Wishkeep, and the halls' banners (in their
  class's colour).
- Ten models made with Tripo for this (ASSETS.md), 300 credits; 45 left.

### The first fights on a new map, measured this time (1.70.2)

- Measured in a test browser by counting, during the first fight on a fresh map (casting every skill, ten drops
  falling), what was compiled, unpacked and sent to the graphics card. Before: 6 shaders and 3 programs compiled, 17
  pictures uploaded, and four to six hero models unpacked (20 to 80 ms each) in that fight. After: no shaders, no
  programs, no models; 3 or 4 small uploads. Three causes, three fixes:
  - **The warm-up compiled for the wrong target** on High. The scene is drawn into the post-processing target there,
    and three.js makes a different program for that; every model warmed ahead of time was compiled for the canvas, and
    the program it really needed was compiled in the frame it appeared. Warming now uses the target the scene is
    really drawn into (P13).
  - **Models loaded ahead of need** (every hero look, so a friend who joins appears at once) were still arriving in the
    first fights. That loading now waits while an enemy is near; behind a loading screen it goes on as before.
  - **Effects' pictures** are sent to the graphics card behind the loading screen, not when the first effect is drawn.
- What I cannot measure here: real frame times on a real graphics card (my browser draws in software at about 2 frames
  a second). A server update also restarts the world, which can feel like lag if it lands mid-fight.

### The first fights on a new map, all 38 fish painted, a stun breaks a cast (1.70.1)

- **"when i enter a new map, the early fights are laggy"** (Ko Ko, 10 December 2026, 03:09). Two things a fight needs
  were being compiled in the fight. Since 1.68 a drop is a model with its own picture, and the first drop of each
  slot on a map was loaded, uploaded and compiled the moment it fell. And each kind of effect was compiled the first
  time it was drawn, which since 1.69 and 1.70 is many more kinds (the soft discs, each kit's chain flourish, the new
  W skills). Both are made ready behind the loading screen now (`renderer.fightWarm`): every drop's model is loaded
  and warmed against the map's lights, a drop's model is warmed before it is shown, and once a session one of every
  effect is set off outside the map so its program is compiled with the scene's. I cannot measure a real graphics
  card here (my test browser draws in software), so this is the cause I can see in the code, not a measured fix.
- **All 38 fish are oil paintings** now (the twelve map fish, and the Cometail again).
- **A stun breaks a cast** (a hero held by an enemy): the cast ends, nothing goes off, and the skill is not spent.
- **Lakes in lands with no water of their own** are dressed as that land would dress them: palms and dry reeds round
  an oasis in the Dunes, black rock round a hot spring in the Maw, wind-worn stone on the Cliffs; and the oasis and the
  ash water are deeper in colour.

### Cast time, a W skill for every subclass, fishing that fights back, painted fish, more models (1.70)

Ko Ko (10 December 2026, 02:00 to 02:03), each line below answering one of his.

- **Cast time on every skill** ("Take into account how much damage the skill does, and how frequently the skill is
  used"). The rule (`src/sim/casttime.js`): seconds = 0.13 x the square root of the skill's own damage (as a multiple
  of attack damage, at rank 1) + 0.012 x its cooldown as the hero has it, to the nearest 0.05, 0.6 at most, and none
  at all under 0.2. A skill whose own cooldown is under 3.5 seconds, or which the hero has back within 1.5, has
  none: those are the ones a rotation is cancelled with. Never cast-timed: dashes, blinks, leaps, toggles,
  transformations, a second press, spins, and the heavy skills that already wind up. While it is cast the hero stands
  and the cast bar fills; then it goes off where it was aimed. A cast skill deals 1.1 times its cast time more, and
  each kit is paid back what casting costs it over a fight, measured on the bench with and without (Bulwark +16.5%,
  Samurai +7.5%, Windrunner +5.5%, Grovekeeper +10.5%, Assassin +25%, Shadowdancer +17.5%, Corsair +23.5%, Pyromancer
  +21.5%, Frostbinder +4%, Ley Mage +1.5%; Berserker and Sharpshooter lost nothing). With late-game haste few skills
  keep a cast time; on the road most mid and great skills take 0.2 to 0.6 seconds. Not done: nothing interrupts a
  cast yet but death.
- **"all the w skills look the same"**: each subclass has its own first class skill now, with a name, reach, shape
  and look of its own: Rend (Berserker: three red claws, short and wide), Shield Bash (Bulwark: wide, shoves, cracks
  the ground), Flash Draw (Samurai: 9 m, thin), Piercing Shot (Sharpshooter: a gold wyrm down the line), Gale Arrow
  (Windrunner: blows back), Thorn Lash (Grovekeeper), Black Needle (Assassin: leaves ink), Twin Fangs (Shadowdancer:
  crossing blades), Quick Draw (Corsair: muzzle flash, kicks him back), and the three Mage lances in fire, ice and
  ley. The same damage as before; all pass through what is in their line (the Archers' and Rogues' hit one enemy
  before).
- **"more interesting and unique chain effects"**: every kit's chain reactions leave something only that kit leaves:
  scorched ground and a small meteor, ice spikes and frost, turning runes, red slashes on cracked ground, a cyclone,
  crossing cuts, a dome over a sun, a sigil, green cracks and leaves, a pool of ink, ink and violet cuts, a powder
  burst.
- **The Samurai's image stood in a T-pose** (his F, Sheathed Cut): the image is posed as he stands now.
- **Overlapping pop-ups**: the catch card is the pop-up; the gold banner no longer comes up behind it.
- **Fishing**
  - **Variety at the catch**: each catch is one to three pulls. A marker crosses a bar one of three ways (straight,
    there and back, slow then fast) with the gold sweet spot somewhere different every time. The bite hooks anywhere
    (in the gold: a perfect hook, rarer fish 1.6 times as often). Rare and Epic fish then fight for one more pull,
    Mythic and Immortal for two, and each of those must be pressed in the gold or the fish throws the hook.
  - **Lakes**, half as wide again as the pools were, and **a fish of its own on each of the twelve road maps** (38
    kinds now).
  - **The Wishkeep's water was black**: a land with no water of its own had no water colour. Lakes take the colour of
    the water they hold.
  - **A proper dock**: the square jetty read as a table. It is retired (assets/models/archive) for a long pier that
    starts on the bank and runs out over the water.
  - **Painted fish**: 25 of the first 26 are oil paintings now (Tripo's image model); the Cometail's failed and the
    twelve map fish are being painted: those show the game's own drawing meanwhile.
- **Drawn terrain**: the Wishkeep's Waygate is the stone arch made for it (the model existed and was not used) and
  its orchard is six apple trees of our own; cacti, palms, pillars, totems, tombstones and cairns are models; a
  dropped ring and a dropped bow are models.
- **Tripo**: ten models this release (470 credits: their price has gone up to 40 to 60 each) and the paintings (about
  10 to 50 each); about 175 credits are left of the 1,025.

Checked by `test/casttime.test.mjs` (9), `test/fishing.test.mjs` (33), and the rest of `npm test`.

### Fishing in real water, a cast bar, Blood Frenzy, no drawn rings, nine terrain models (1.69)

Ko Ko (10 December 2026, 00:54): "please complete everything not done. You have my permission to generate everything
you need with tripo ... could add channel time and a channel bar all skills ... no more drawn effects for all skills in
the game (like a circle ring in berserker battle trance [i also don't really like this skill can be replaced]) ...
need better controls, UI for fishing and fishing journal. Would like images of fishes ... Better fishing locations.
Custom cursor for fishing hover."

**Fishing**
- **Better places.** A fishing pool is now the land's own water: painted into the ground, dug into the hills, waded
  in, with the land's reeds and lily pads at its shore (ice in the Pass, glowing water in the Hollow) and a wooden
  jetty of our own making beside it. The first pool on every map is a short walk from the way in; the second is deep
  in the map. The flat blue disc is gone.
- **Better controls.** While the float is out, **Space** or **any click** hooks: no need to find the pool with the
  pointer. For 12 seconds after a catch, Space casts again. Right-click on the pool still starts it.
- **A bite bar.** A bar shows the bite running, with the perfect hook as its gold end; before the bite it shows the
  wait. The old one-line prompt steps aside while you fish.
- **A catch card**: the fish's picture, its name in its rarity's colour, its length, "New in the journal", "Perfect
  hook", "Your longest", and what it paid.
- **Pictures of all 26 fish**, in the journal (a dark shape until caught) and on the card. They are drawn by the game
  from each kind's own colours and shape (`src/ui/fishart.js`). Painted pictures were tried from a free generator
  first and thrown out: watermarked, framed and mostly the same blue fish. Painted ones need about 130 Tripo credits;
  25 are left (see below).
- **A hook for a cursor** over a pool.

**Skills**
- **A cast bar** over the skill bar: a heavy skill's wind-up fills it; a channel drains it (Blood Frenzy, Brace,
  Long Draw, a Whirlwind); a skill that holds you for more than 0.3 seconds shows for as long as it holds. Skills that
  cancel into each other show nothing. No skill's timing was changed in this release: adding cast time to every
  skill changes how every kit plays and every number balanced on it, so I will do it one kit at a time with Ko Ko
  trying the first.
- **No drawn rings or discs.** About 155 effects drew a hard flat ring or disc on the ground. Every one of them is
  now the effect system's soft shockwave or a mottled disc of light (one change, in `renderer.flash`); on the lowest
  graphics setting the plain ones stay.
- **Blood Frenzy replaces Battle Trance** (Berserker). The trance stood and ticked a ring. The frenzy wakes with a roar (a blow 4.6 m round); in it every blow
  you land costs 2% of your health and is a stack (12 at most); pressed again you leap up to 9 m to where you aim and
  come down on everything within 5.2 m, 20% harder a stack, getting a quarter of what it cost back for each enemy
  struck (Reaver's Fall). About the damage the trance dealt in six seconds, as one blow where you choose. Blood Debt
  still follows it. Bench: 14.8M to 14.7M (no change). No ring: a red sigil as it wakes, blood off what you strike,
  cracked and scorched ground where you land.

**Terrain**: nine models of our own replace drawn shapes: crystal clusters (and the small crystals), great
mushrooms, ruin walls, standing stones, basalt columns, obsidian shards, stumps, logs, ice spikes (and the glass
spires). Each carries its own painting and takes the land's colour over it. Gloomcap Hollow draws 3.1M triangles a
frame with them (1.6M before; the Greenwood is at 2.9M).

**Also**: the wyrm hunt's guiding line can be switched off in the Roost ("Lead me to it").

**Tripo**: this release made ten models (the nine above and the jetty), 300 credits; with the three item models of
1.68 that is 390. The account showed 415 before them and shows **25 now**.

Still drawn: cacti, palms, pillars, totems, tombstones, pottery, bones, cairns, mesas, the floating rocks. Still to
build: the six reworked skills left in `docs/design/skills-7-atlas-picks.md`.

### Drops you can read, Immortal effects, more of the terrain (1.68)

Ko Ko (9 December 2026, 23:29): "Item drops should have better model (not drawn, but still easy to differentiate)",
"immortal gear should have more non-drawn effects", "please carry on with the rest of the terrain".

- **A drop shows what it is.** A weapon on the ground is its own class's weapon model, in the look its rarity gives
  it (plain, fine, ancient, Immortal), turned to face the camera so its whole length shows. A helm, a cuirass and
  boots are new models of our own (made with Tripo, 30 credits each, 90 in all: within what I may spend without
  asking; 325 credits are left). A ring is a gold band with a stone in its rarity's colour. Rarity is still the
  colour of the beam and the ring on the ground, and now a light of that colour on the thing itself. The gem stays
  for a bow (no bow model yet) and until a model has loaded.
- **Immortal gear's effects** (Retribution, Aftershock, Starfall, Cinderfall, the star bolt, the lightning strike,
  Undying) now use the painted marks and the effect system's own impacts on top of what they had: a sun burnt into
  the ground, cracked stone, scorched earth, a streak of starlight, a dome of gold.
- **Terrain**: reeds are the nature pack's tall grass and lily pads its clover (the Fen, the meadows' pools); the
  wind-worn rocks of the Cliffs and the ice-crusted rocks of the Pass are the pack's boulders in their own colours.
  The Fen draws about 0.35M more triangles a frame for its reeds (4.1M with the pack's wispier grass too, which I
  took back out: P13).
- **Tried and left drawn**: the Hollow's great mushrooms. The pack's mushroom grown to a tree's size came out pale
  and lost the coloured caps and glowing gills that make the Hollow what it is.
- **What is still drawn, and why**: crystals, basalt columns, obsidian shards, ice and glass spires, great
  mushrooms, ruin walls, pillars, standing stones, stumps and logs, cacti and palms. Each has a shape of its own that
  a free pack does not have (I looked: 1.64.1), so each wants a model made for this world, 30 credits apiece. That is
  more than I may spend without Ko Ko's word.
- No rule of the game changed in this release (drawing only), so the server world was not restarted.

### Three reworked skills: Blood Debt, Afterimage, Powder Casks (1.67)

Ko Ko (9 December 2026, 23:29): "you can begin on the reworked skill too". The first three of the nine picks still
open in `docs/design/skills-7-atlas-picks.md`, each built into a skill the kit already has, so no key is added
(`src/sim/reworks.js`; 18 checks in `test/reworks.test.mjs`).

- **Blood Debt (Berserker).** What Battle Trance takes from you, by its own burn and by every blow that lands in
  it, is banked (up to 60% of your health) and shown as it ends ("Blood Debt 36%"). For 10 seconds Send Off pays it:
  the kick is 1.5% harder for each 1% banked, up to +90%. A reason to stay in the red and to follow the trance with
  the kick (P4: it costs health to load).
- **Afterimage (Samurai).** Sheathed Cut leaves a still, pale image of him where the cut began, for 5 seconds. His
  next skill that strikes is cut again by the image from where it stands, through everything between it and the
  target, for half as much. Where you start the cut now matters (P3).
- **Powder Casks (Corsair).** Flintlock Shot (and Fan the Hammer) leaves a cask at the feet of what it strikes, one
  every 0.8 seconds, lasting 9. The third cask sets off the first: 3 m round for 80% of the shot, and a cask going
  off sets off his others within 6.5 m. Shoot a pack three times and the ground goes up under it; spread the shots
  and it does not.
- Bench (three fights, middle one): Corsair 4.54M to 4.77M (+5%; he was the lowest melee-range kit, and house rule
  is to raise the weak), Samurai 5.69M to 5.82M (+2%), Berserker unchanged within noise (the kick is 9% of his
  damage). Echoes never crit a second time and are an exact share of the hit that caused them.
- The casks are the town's barrel model, not a drawn shape.
- Still to build, in order: Folded Lines (Ley Mage), Echo and Exchange (Shadowdancer), Living Stakes (Grovekeeper),
  Winter Perch (Frostbinder), False Shadows (Assassin), Dragon Prism and Wyrm Lens (Sharpshooter).

### Fishing, and a little from every look you own (1.66)

Ko Ko (9 December 2026, 23:29): "I also want to add fishing in the game with worth while rewards. All cosmetics should
have stat bonuses even if very small like 1% atk, to make players feel happy to collect more, even common."

**Fishing** (new system, his call; the rules are `src/sim/fishing.js`, the plan `docs/design/fishing.md`):

- **Pools** on the twelve road maps (two each), in Haven and in the Wishkeep (one each): blue dots on the minimap.
- **How**: stand by a pool and right-click it to cast. After 2.4 to 5.6 seconds the float dips and a ring closes on
  it for 1.3 seconds: right-click again to hook. In the last 0.36 seconds it is a **perfect hook** (everything but a
  Common comes 1.6 times as often, and the fish is longer); left too long, it is gone. Walking off or being struck
  brings the line in. No rod, no bait, no daily limit (P9).
- **Twenty-six kinds of fish** in six waters (Meadow, Marsh, Ash, Cold, Sand springs, Star): two Common, a Rare and
  an Epic in each, and two that come up anywhere, a Mythic and an Immortal.
- **What it pays**: gold for every fish; Ember Plums from Rare and better (1, 2, 5, 12), so any class can feed the
  account's wyrms; 4 casts in 100 bring a waterlogged chest instead (a quarter of them Gilded); the Mythic brings a
  Gilded chest and the Immortal a Radiant one. Each kind's **first catch** gives Wish Tokens (1, 2, 4, 10, 25) and a
  sliver of a stat for good; the whole journal is about +11% attack and a little of everything else.
- **The Fishing journal** (pause menu): every kind, where it lives, its odds, your count and longest catch.
- My calls: the numbers; timing the hook late rather than fast, so it is a choice and not a reflex test (P1, P8: the
  ring shows exactly when); fishing never drops gear directly, so it is not a better way to gear than fighting; the
  hero has no casting animation yet (the float, the line and the ring carry it).

**Every look you own gives a little** (`src/sim/shop.js` `ownStat`): on top of what the worn glow and title give,
each weapon glow, title, earned sticker and cursor colour you HAVE gives one small stat, of the kind it gives when
worn (filler for the rest): 1% for a Common prize or a plain deed, 1.5% Rare, 2% Epic or a hard deed, 3% for the
Legendary (crit chance 0.5 to 2 points, ability haste 1 to 4). The tooltips say "Owned: +1% health · Worn: +4%
health", and the gear window sums it ("Collection: 23 looks · ..."). Everything there is to own comes to about +30%
attack, which is one Legendary glow's worth, spread over the whole game. Nothing in it can be bought: Wish Tokens are
only earned by playing. A "new fish" pop-up kind joins the Big pop-ups setting.

Checked by `test/fishing.test.mjs` (26 checks) and `test/collection.test.mjs` (7), both in `npm test` (P11).

### The wyrm hunt, made a hunt (1.65)

Ko Ko (9 December 2026, 23:29): "Farming for dragon is boring right now. The grind for them must be fun, with the
dragon reward as a side bonus." Every line below answers a line of that message.

- **A base rate everywhere, five times it at home.** Any wyrm of your World Tier can now be drawn out on any map:
  Common 1 in 300 kills, Rare 1 in 600, Epic 1 in 1,000, Mythic 1 in 1,500, Immortal 1 in 2,500. On a wyrm's own
  maps the chance is five times that (Common 1 in 60 ... Immortal 1 in 500). The Roost's cards say it that way: the
  base rate first, then the better deal.
- **Sign, so it is never only luck.** She tracks one wyrm (her choice in the Roost, else the first she has not
  caught). Every kill is sign of it, five times as much on its own maps; a full meter brings it for certain
  (Common 300 kills' worth, Rare 700, Epic 1,500, Mythic 3,000, Immortal 6,000). The meter is in the quest tracker
  ("Wyrm hunt: Nightplume · Sign 42% · 5× here") and in the Roost. If it flies off uncaught the sign is kept (P5, P9).
- **Sign-bearers: enemies to hunt.** Up to three enemies on the map carry an amber wyrm's eye. Each is worth ten
  kills of sign and drops an Ember Plum. The guiding line leads to the nearest one; away from the tracked wyrm's
  maps it leads to the nearest of them instead; with a wyrm on the map it leads to the wyrm.
- **A warning before it lands.** Six seconds before a wild wyrm arrives the whole map is told: a gold banner, a ring
  closing on the spot, its shadow circling lower, embers falling. Then it lands with a slam.
- **Boss size, with a boss's attacks.** A wild wyrm is 2.6 times the size of hers, has a boss's bar, and fights with
  five attacks that each show their wind-up (P8): a snap, a tail lash, a dive from the air, a line of breath, and
  below half health a rain of embers. Its health and its blows are measured against the ordinary enemies of the map
  as they stand there (25 of them, more for a rarer wyrm), so it is a real fight on every World Tier.
- **The catch.** When it is spent a prompt names the key ("D · Catch the Nightplume") with its time running out.
  Caught, it spins up into the light and bursts in its rarity's colour, gold and white, with a fanfare.
- **It always pays.** Every wild wyrm leaves a chest (Radiant for a first Immortal) and Ember Plums. One you already
  fly can come back now and then (1 in 1,200 kills): calmed, it pays the same. So the fights go on after the last
  catch.
- **Feeding is feeding.** "80 scrap, 8 dust sounds like you are trying to scrap the dragon": a wyrm eats **Ember
  Plums** now (1 a level at first, 6 near the end, 104 for all thirty). Scrap and Wishdust are no longer asked for;
  levels already bought are kept.
- **Flying one wears its look.** Equipping a wyrm now puts its look on; "Wear its look" still picks another after.
- **The Crimson Fiend's Q throws no crescent** ("Just weird to have it on his q"). What the crescent dealt to
  whatever stood in the cleave is in the cleave itself, so a boss takes what it took; only the 2.5 m tail beyond
  the cleave is gone. Inferno still throws them.
- **The wrong face in a dialog, fixed.** The picture kept the last speaker's face until the new file arrived; it is
  hidden now until its own picture has loaded.
- **Big pop-ups are yours to choose.** Settings has "Big pop-ups": seven kinds of find (Radiant chests with only
  fragments, Immortal gear, Wishstruck gear, Eternity Essence, wild wyrms, wyrms you already fly, stickers and
  glows). An unticked kind is still told, as a line in the feed. Once-only moments always get the banner.

My calls, and why: the numbers above (P2: small, and each step felt); a sign meter over pure chance (P5 one clear
next goal, P9 respect time); the wyrm measured against the map's own enemies rather than a table of its own (P12: no
new scaling to keep up); it is not a map boss in the code, so it can still be stunned and has no hoard. Checked by
`test/wyrms.test.mjs` (42 checks): the rates, the meter, the warning before the landing, the chest and plums, the
calmed one, sign-bearers, tracking, feeding in plums, the look following the wyrm, the size of the fight (P11).

### Mushrooms underfoot; three more packs tried and left out (1.64.1)

Going on with "replace all drawn objects" (Ko Ko, 9 December 2026).

- **Small mushrooms** from the same pack now grow in clusters in the Greenwood and the Fen (painted models; the
  drawn stand-in on the lowest setting).
- **Tried and not used**, each built into the game and looked at beside what it would replace:
  - Cacti and palms from Quaternius's Low Poly Desert Assets (CC0): 80 to 130 triangles each, squat and plain. The
    drawn saguaro (tall, ribbed, with arms) is the better cactus. Left as drawn.
  - A stump and a log by Aredon (CC0): smaller and plainer than the drawn stump with its roots and rings. Left as
    drawn.
  - The pack's own pebbles: 136 triangles each where the drawn pebble has 20, for stones 8 to 36 cm across seen
    from 25 m, 2,600 to a map. No visible gain for seven times the triangles (P12, P13). Left as drawn.
  Nothing from those two packs is in the game, so nothing is owed in ASSETS.md for them.
- What is still drawn in code is now mostly what a nature pack does not have: crystals, basalt, obsidian, ice and
  glass spires, giant mushrooms, ruin walls, standing stones. Those want models made for this world (Tripo), which
  is Ko Ko's call.
- `tools/models/nature-kit.sh` rebuilds the kit from the pack in one step; run again, it gives the same file.

### The pause menu rebuilt; trees, rocks and plants are models (1.64)

Ko Ko, 9 December 2026 (22:05): "pause Ui can be greatly improved", and "Can you find and use free tree and other
terrain models from online. Please replace all drawn objects. Make the maps feel well modeled".

**The pause menu.** It was five buttons squeezed into one row, their words breaking over three lines.

- Left: who you are playing (the subclass's portrait, the hero's name, level and subclass, where they are).
- Right: Resume, then each place the menu leads as a row with a line saying what is there now ("50 Wish Tokens to
  spend", "1 of 14 wyrms caught").
- The other classes as faces, each with its level; the one being played marked.
- What is rarely wanted is small at the foot: leaving, and "Lag? Copy a report".
- Online it says **Menu**, not Paused, and that the world does not stop while it is open (it never did: a menu over
  a live server is not a pause, and saying "Paused" there gets people killed).
- Narrow screens: one column, the portrait as a strip.

**Trees, rocks and plants are models.** The land's species were shapes built in code (lumpy spheres on a cylinder).
Nine of them, the ones nearly every green, cold, wet and burnt land uses, are now models from a free pack:

| Drawn species | Model now |
| --- | --- |
| broadleaf, birch | five broadleaf trees (birch: the two slender ones, pale bark) |
| pine | five pines (snow on the upper boughs where the land has snow) |
| willow | five twisted trees |
| dead | five dead trees (the ash lands' still smoulder at the tips) |
| boulder | three rocks (moss, snow or ash on top by land) |
| bush, fern, flowers | bushes (with blossom where they had berries), ferns and broad plants, flowers |

- **The pack**: Stylized Nature MegaKit by Quaternius, CC0 (free for commercial use), from OpenGameArt; credited in
  ASSETS.md. One download, 104 MB; what the game ships is 1.3 MB of models and 0.7 MB of pictures.
- **Still the game's own colours.** A model arrives as shape only. Bark and stone bring their grain as light and
  dark, leaves their cut-out outline, and the colour is painted on per land from the same options the drawn species
  took: so the Greenwood is green, the Ridge's trees are charred, Frostfall's pines carry snow, with no second set of
  models. (`src/render/naturekit.js`.)
- **Same places, same sizes, same collision.** Only what is drawn changed; the simulation's trees and rocks are
  where they were.
- **Leaves** are lit as one soft crown (not card by card), drawn from both sides, cast shade and do not shade
  themselves; a crown between you and your hero still thins out as before.
- **Cost, measured** (triangles a frame on High, shadows included): Greenwood 1.36M → 3.1M, Spitter Fen 1.57M →
  3.0M, Frostfall 0.71M → 0.94M; draw calls 640 → 1,040 in the Greenwood. The trunks were thinned to about a third of
  their triangles to get there (first try: 4.7M). I cannot measure a real graphics card from here: on the lowest
  graphics setting the drawn species stay, and the lag report is the check.
- The kit is fetched as the page opens. A map entered before it arrives is built from the drawn species and
  rebuilt when it lands.
- **Not replaced yet** (still drawn in code): giant mushrooms and spore caps, cacti and palms, crystals, basalt and
  obsidian, ice and glass spires, ruin walls, standing stones, stumps and logs, reeds and lilies, grass tufts and
  pebbles, and the waystones and gates. The towns' buildings and props were models already (KayKit).

### Others see the wyrm you wear; a wild wyrm has its name (1.63.1)

- **The look worn is seen by everyone.** Other players saw a Sharpshooter's wyrm as the base body whatever she wore;
  the look now goes with her to the rest of the party (one word a hero, only when it is not the base).
- **A wild wyrm's bar says what it is**: "Wild Starveil", in its rarity's colour. It had a level and nothing else.
- **Nobody lowered, checked over three fights each** (the middle of three, 1.61 → now; one fight had said so in
  1.62, and one fight is not enough for a kit whose minute hangs on one shot): Berserker 15.05M → 15.03M, Bulwark
  5.45 → 5.48, Samurai 5.63 → 5.69, Windrunner 5.69 → 5.67, Shadowdancer 57.0 → 57.9, Pyromancer 5.17 → 5.24, Ley
  Mage 4.68 → 4.76; raised: **Corsair 4.04 → 4.54, Grovekeeper 4.48 → 4.83, Assassin 5.28 → 5.53**. Two came out a
  little under and were raised to level: the Sharpshooter (3.12M → 3.04M; Hunter's Eye 65 → 75 points, Dragon's
  Blood 6% → 7% a bite: now 3.11M) and the Frostbinder (4.44M → 4.39M; Winter's Heart 17% → 20%: now 4.44M).
- **The Playtest run on 1.63 failed, on one finding of mine**: the animation check called the Umbral's new run bad
  (a toe 133° from its rest pose, where its line is 132°). Looked at frame by frame it is the trailing foot of an
  ordinary run kicked up behind her; the same clip on the six other Rogue bodies sits just under the line. Recorded
  in `tools/animcheck/known.json` with that reason, not hidden. I should have run that check on the models I touched
  before 1.63 went out, and do now.

### Move orders find their way; the Rogue runs on his own spot (1.63)

Two of Ko Ko's notes from 9 December 2026 (11:10).

- **"auto pathing for right click movement also needs to improve, character keep getting suck between objects and
  forced to dash out."** A move order walked straight at its spot and slid along whatever it met, which wedges in
  any corner two things make. Now, when the straight way is not clear, the hero follows the same path the enemies and
  companions already find, worked out again when the spot moves or every 0.6 s. With a clear way, or no way at all,
  he walks straight as before. Measured on five layouts against 1.62: a cup of rocks with the spot behind it (gave
  up 7.3 m short → arrives in 2.6 s), a long wall (gave up 6.3 m short → 2.2 s), one rock (1.7 s → 1.5 s), open
  ground (the same), a spot inside a rock (given up on after 2.8 s, as it should be). `test/nav.test.mjs`.
- **"rogue running animation is going out of the circle."** His run was the Warrior's clip, copied onto his bodies
  in 1.41.1, and was never centred on him: measured, his hips sat **1.15 to 1.23 m** off his own ground spot while
  he ran, on all three subclasses (the Warrior: 0.06 m). Centred now: 0.03 to 0.08 m.
- **"the bossing form running does not look good with the scythe."** The Reaper and the Umbral still ran with the
  old ninja's low crouch, the only run on those two bodies. The Warrior's upright run is copied onto both
  (`tools/models/copy-clips.mjs`), as on the other Rogue bodies; hips 0.09 and 0.12 m off the spot.
- I cannot see these runs in motion at speed here (my browser draws two frames a second): the numbers say where the
  body is, not whether the run looks right to you.

### Every kit chains, every passive is a rule, and the wyrms have wings (1.62)

Ko Ko, 9 December 2026: "please keep going until all the changes are completed, including new skills", "every
non-ultimate skill (active or passive) should feel equally valuable but unique at the same time. No fluff skills",
and of the dragon (12:16): "for the tamed dragons, please make them more mythical (wings and other features)";
(12:35) "yes" to the 180 credits, and "will there be proper wings flapping animation?"

**Chain reactions for the seven kits that had none** (`src/sim/chains.js`; all twelve have them now). In each, the
kit's plainest skill is the key: it lays the mark, or its reaction is control and not damage.

| Kit | Primed when | Reactions |
| --- | --- | --- |
| Berserker | **Gashed**: Lunge struck it (5 s) | Bloodletter → *Bloodspray* (leaps to 3, Gashes them); Whirlwind → *Undertow* (drags the rest in); Battle Trance → *Fever* (health back against the trance); Send Off → *Red Harvest* (the biggest: 70% round it, stun, health for each) |
| Bulwark | **Taunted** | Cleave → *Rebuke* (leaps to 2, taunts them); Whirlwind → *Steadfast* (others struck, he is mended); Lunge → *Pin* (stun, taunt 2 s longer); R → *Sunder the Line* |
| Samurai | **3 or more Open Wounds** | Iai Slash → *Passing Rain*; Crescent Moon → *Moonshadow* (slow); Lunge → *Needle* (2 more wounds at once: five is Quiet Sheath's stun); Sheathed Cut → *Second Opening* (stun); R → *Falling Leaves* |
| Windrunner | **Windswept**: Headwind struck it (5 s) | Snap Shot → *Cutting Gust* (leaps, Windswept too); Pinning Shot → *Nailed Down* (stun); Crosswind → *Updraft* (draws them in); Turning Wind → *Eye of the Storm* |
| Assassin | **Exposed** | Shadowstrike → *Open Vein*; Flying Dagger → *Needlework* (Exposed longer, Hush sooner); There and Back → *Twice Cut* (leaps, Exposes); Death's Cross → *Last Word*; R → *Dirge* |
| Shadowdancer | **Bladed**: Hanging Blades cut it (5 s) | Kunai → *Glint*; Whirl of Blades → *Pinwheel* (slow); Moon Arc → *Moonfall* (stun); Eclipse → *Total Eclipse* (Hanging Blades sooner) |
| Corsair | **Rigged**: Boarding Hook or Chain Shot caught it (6 s) | Flintlock Shot → *Powder Flash* (it takes the shot again); Grapple Hook → *Keelhaul* (stun, drags the rest to it); Twin Fangs → *Cut the Line*; R → *Broadside* |

- A mark laid afresh says its name over the enemy and rings in the kit's own colour, so the primer is seen (P8).
- Spared, as before: the kits at or above the middle on a lone boss (and the two far above it) spread the fight and
  leave their boss damage as it was (bench, before → after: Berserker 15.05M → 15.00M, Bulwark 5.45 → 5.48, Samurai
  5.58 → 5.61, Windrunner 5.70 → 5.67, Shadowdancer 57.0 → 57.9). The two below the middle are raised: **Assassin
  4.66M → 5.21M, Corsair 4.37M → 4.78M** ("raise weak classes, don't lower others").
- What a reaction strikes is no longer shared along Chain Shot's chain a second time.

**The other twenty-four passives** (`PR` in `src/sim/chains.js`; `test/passives.test.mjs`, 94 checks). All thirty-six
are rules now; none is "+6% damage". Each leans on its own kit's mark or signature state:

- Berserker: *Red Mist* (1% harder for every 8% of health missing), *No Mercy* (a Gashed enemy takes 10% more; one
  that dies readies Lunge).
- Bulwark: *Oathkeeper* (skills on a taunted enemy stack Resolve: harder hits and lighter blows), *Dawn's Weight*
  (half of what his armour turns aside is stored, and the next skill lets it go).
- Samurai: *Stillness* (crits on five Open Wounds: hold them, or spend them with Quiet Sheath), *One Cut* (harder
  for each other skill still coming back).
- Windrunner: *Tailwind* (Headwind gives time back for each enemy it blows through), *Gale Heart* (every fifth
  arrow is a gale arrow and leaves its target Windswept: the bow lays the mark).
- Assassin: *Keen Edge* (crits, and more on an enemy with nobody near it), *Coup de Grace* (below 40% it takes a
  fifth more; a kill takes 3 s off his three signature skills).
- Shadowdancer: *Twin Shadows* (an enemy near her shadow takes more: throw it onto the target), *Moonlit Edge*
  (crits on a Bladed enemy).
- Corsair: *Loaded Barrels* (while the dice's luck is on him), *Gambler's Nerve* (each crit in a row is worth more;
  a miss starts over).
- Pyromancer: *Kindling* (harder for each burn on it), *Phoenix Heart* (each chain reaction stokes her).
- Frostbinder: *Cold Focus* (a sure, heavier crit on the cold every 2 s), *Winter's Heart* (the cold round her lays
  Hoarfrost; the frosted take more).
- Ley Mage: *Clear Sight* (the mark gives more the longer it has stood), *Ley Heart* (an enemy in her circle).
- Sharpshooter: *Hunter's Eye* (crits on the one her wyrm circles), *Dragon's Blood* (each bite warms her).
- Grovekeeper: *Deep Roots* (near one of her spirits), *Old Growth* (grows with the length of the fight).
- Set on the bench so nobody was lowered (after reactions → after passives): Pyromancer 5.25 → 5.32, Frostbinder
  4.44 → 4.44, Ley Mage 4.68 → 4.76, Sharpshooter 5.17 → 5.27 (her minute hangs on one shot: over three fights
  3.12 → 3.01), **Grovekeeper 4.10 → 4.40**, Corsair → 4.78, the rest within 1%. Two things the bench cannot see:
  Coup de Grace (its boss never loses health) and Dawn's Weight (its boss never hits back); both give more in play
  than they measure.
- Two first drafts were already in the game under another name and were changed: a talent (Shadowweave) pays for a
  shadow standing, and a talent (Long Watch) for distance. A kill already readies the Assassin's Q, W and E.

**The wyrms have wings** (`src/render/renderer.js` wyrmBody, wyrmBend; `docs/design/wyrms.md`):

- Six winged bodies, ours, made with Tripo (models.yml run 48229728470, 180 credits, Ko Ko's yes at 12:35): the five
  Immortal wyrms and The Evenstar Drake. Each was made straight with its wings spread flat, as the base body was.
- **The wing-beat is the game's own**: everything out past the body's width hangs on a hinge down each side; each
  wing turns at the root and bends again toward the tip a beat later, so the tip trails the root on every stroke
  (slow while it circles, quick when it darts), and the body rides up as the wings come down. A wing is carried
  whole by the shoulder, not bent along the path with the body. Two joints a wing, not a hand-made skeleton.
- A winged one flies a wider ring above her head, so its wings do not pass through her.
- Wearing a look in the Roost now changes the body, not only its colour; the other eight tint the base body.
- **A wild wyrm is drawn as itself** (its own body, wheeling low over its ground; spent, it sinks and barely turns),
  in place of the stand-in.
- Which end is a model's head and which side its back was read wrong by two guesses (where the wings sit; which end
  is thicker) and is now taken from how the models are made, checked on all six by plotting them.

### The wyrms: met, worn down, caught, raised and worn (1.61)

Ko Ko, 9 December 2026 (08:49 to 12:17): "I would also like sharpshooter to have her dragon to do more, like a
pokemon ... catching different rarity dragons as well to equip", and his decisions since, set in order in
`docs/design/wyrms.md`. The rules and the page are built; the looks are not yet.

- **Fourteen wyrms** in six rarities (`src/sim/wyrms.js`): Goldling (hers from the start), seven to find from Common
  to Mythic, five Immortal ones that live only on World Tier III and up, and The Evenstar Drake (Eternal), which comes
  by itself when all five Immortal wyrms are caught. Each changes what her dragon skills do: harder bites, a longer
  flight, Wyrmfire to more enemies, a wider Roar, more Wyrmmarks, reactions that slow.
- **Meeting one.** On a wyrm's maps, each enemy a Sharpshooter kills has a small chance to draw it out (Common 1 in
  60 kills to Immortal 1 in 1,500, shared between the wyrms of that rarity there; never two on a map; never one
  already caught). It arrives with the framed banner, so it is never missed.
- **"players may accidentally 1 shot and kill the wyrm ... let it live on 10% and become stunned instead."** A wild
  wyrm cannot die. At a tenth of its health it is spent for 12 seconds; no blow harms it further. Cast **Circling
  Wyrm** on it then, and it is caught. Left too long, it flies off and can be met again.
- **The Roost** (Menu): the wyrm flying now, then every wyrm as a card in its rarity's colour. One not caught says
  where it lives and the odds there ("let players know where to find the drop table"); one caught can be flown, fed,
  or have its look worn. **The look is chosen apart from the wyrm flown** ("player can transmorg the dragons ... while
  benefitting for eternal dragon stats").
- **Power**: attack damage by rarity, half at level 1 and all at level 30 (fed with scrap and Wishdust): Common 3%,
  Rare 6%, Epic 10%, Mythic 15%, Immortal 22%, Eternal 30%. My reading of "the power budget of a weapon of their
  rarity"; his to tune.
- **Account-tied, kept through rebirth**: the wyrms live inside the account's Wishing Shop record, which every path
  (this browser, a friend's room, the server world) already carries.
- **Not yet**: the looks. The base dragon is tinted for the wyrm worn; the six winged, mythical designs (ours, written
  out in the design document and the model roster) wait for his word on 180 Tripo credits. A wild wyrm is drawn with
  a stand-in body for now. Online, the page reads the account's record as the shop does.
- Tests: `test/wyrms.test.mjs` (23): the table, a blow fifty times its health leaves it spent at a tenth, the catch,
  flying off, stats and effects on equipping, the look apart from the wyrm, feeding to 30, the Eternal with the
  fifth Immortal, nobody else meets one.

### Every subclass has a passive with a rule; the Grovekeeper's reactions; the Waygate; crescents redrawn (1.60)

Ko Ko, 9 December 2026 (12:09): "please keep going until all the changes are completed, including new skills."

- **The Grovekeeper's chain reactions** (five kits have them now). Her spirits' arrows leave an enemy **Thorned** for
  4 seconds; on a Thorned enemy Heartwood sets off **Splinter** (60% to everything within 4 m), Sap Gift **Sapbloom**
  (60% within 5 m, and she is mended 4%), Strangling Roots **Overgrowth** (80% within 6 m and held half a second;
  the big one). Nothing spared: she was the weakest on a lone boss. Bench: 3.66M to 4.10M.
- **Five more passives with rules, from the Skill Atlas** (13 of 36 now; every subclass has at least one):
  - **Corsair, Loaded** [atlas 157, 144]: every fourth skill hit is 25% harder and skips on to the nearest other
    enemy within 7 m for half; both are slowed. 4.16M to 4.37M.
  - **Pyromancer, Living Ember** [17, 68]: when a burning enemy dies, half its burns pass to the nearest enemy
    within 7 m (already hot enough for her reactions).
  - **Frostbinder, Brittle** [20]: a skill striking an enemy held in ice, or with 3 or more Hoarfrost, staggers it
    for 0.3 seconds (every 2 seconds an enemy; a boss loses posture instead).
  - **Ley Mage, Twin Quarry** [3]: a skill striking a marked enemy copies 25% of the hit to every other marked
    enemy within 12 m.
  - **Sharpshooter, Patient Needles** [105]: each skill hit in a row on the same enemy is 6% harder than the last,
    up to 30%; another target starts the count over. 4.10M to 5.17M.
  On the average-player bench the ten ordinary kits now stand between 4.1M and 5.7M a second on a boss (they were
  2.5M to 5.6M this morning); the Berserker (15M) and Shadowdancer (57M) are still far above, from their base kits.
- **"UI for way gate and the 'your quest lead to...' can be greatly improved."** What your quest asks of the gate is
  first, under the title, as the window's one loud thing with a Go button. The list keeps what your quests need and
  what fits your level; maps you have outgrown are one line each under a fold ("Maps you have outgrown 6"), which
  remembers whether you left it open. Checked by picture.
- **"berserker's small crescent slashes drawn look quite bad ... make them bigger and drawn nicely."** They were a
  thin bent tube. Each is a blade of light now: thick at its middle and drawn to a point at each horn, a white-hot
  leading edge, a dark wake; 40% bigger. (The Samurai's Crescent Moon uses the same blade in steel.) His Q itself
  draws one broad arc and throws no crescents that I can find: a screenshot would tell me which effect is meant.

### A dragon that bends as it flies; Fallen Bloom, Debt, Ring of Blades (1.59)

Ko Ko, 9 December 2026 (11:14, 11:43, 12:01).

- **"the dragon floating around the sharpshooter still doesn't have a proper model. i am worried if the pokemon like
  system can be implemented properly without good animations."** A serpent needs no found animation. The dragon was
  made again laid out straight (`p_wyrm_straight`, Tripo, 30 credits on his yes), and every frame the game lays its
  body along the path its head has flown, with a swimming wave down its length (`wyrmBody`, `wyrmBend` in
  `src/render/renderer.js`: every vertex remembers how far it is behind the nose and where it sits across the body).
  It curls round her as it circles and straightens as it strikes. The same code will fly every wyrm of the
  catch-and-raise plan: a new look is a new straight body, never a new animation. Checked by picture at four moments;
  Ko Ko judges whether it reads as alive.
- **His second lag report (12:01)**: every long frame now falls behind the loading screen, and "the lag has stopped
  mostly".
- **Three more passives with rules** (eight of 36 now):
  - **Grovekeeper, Fallen Bloom** [atlas 67]: where an enemy she kills falls, every other enemy within 3.5 m is
    slowed by 40% for 3 seconds and she is mended 3% of her health.
  - **Assassin, Debt** [171]: a skill opens a Debt on what it strikes; for 3 seconds a fifth of everything he deals
    to it is written down, and paid in one blow at the end. Bench: 3.74M to 4.66M (he was third weakest).
  - **Shadowdancer, Ring of Blades** [56]: every 6 skill hits, blades sweep 4.5 m round her: a 40% slow for 2
    seconds, and a second of Hanging Blades back for each enemy caught (to 3). No damage: she is the strongest by far.
  The Grovekeeper is now the weakest on a lone boss (3.66M); her reactions are next, and they will not spare.

### Aimed at the lag report; three more passives with rules of their own (1.58)

Ko Ko, 9 December 2026 (11:43), with the first lag report from his own machine (RTX 3070, on the server, entering the
Wishkeep): ten long frames, five of them 250 to 567 ms, and in every one the game's own frame code took about 10 ms.
So the time was not in the frame: it was the page being busy between frames, or the graphics card catching up. Two
were plain: the loading screen lifted at 0.8 s while meshes and pictures were still arriving (a 517 ms frame at 1.5 s
with 6 new meshes and 6 pictures; a 567 ms frame at 6.5 s with 71 meshes and 10 pictures).

- **The loading screen waits for quiet**: it stays until nothing new has gone to the graphics card and no model has
  started loading for 0.7 seconds (and redraws the whole scene unseen as things arrive).
- **Models are unpacked one a frame during play.** Unpacking a model (its clips, its gait) holds the page for 20 to
  110 ms (measured here); several arriving together were unpacked back to back, with no frame between. Each now
  waits its turn; behind a loading screen they still go as fast as they come.
- **The lag report says more**: for each long frame, how long the page was busy outside the frame (the browser's own
  long-task record), how many megapixels of pictures and how many mesh buffers were sent to the graphics card, which
  models were unpacked, and how long server messages took. A long frame with none of those is the graphics card
  itself; the next report will tell which it is.
- **Passives from the Skill Atlas** (after Bloodlust in 1.57; `docs/design/skills-7-atlas-picks.md`):
  - **Windrunner, Running Draw** [atlas 129]: every 8 m she runs loads a charge (up to 3); her next skill to land is
    15% harder for each and gives back half a second of Evasive Roll for each. (She keeps Fleet Fingers' 10% attack
    speed inside it, so standing still she loses nothing.)
  - **Samurai, Flowing Water** [9]: three different skills landed in a row, each within 4 seconds of the last, and
    the third strikes again a beat later for 35%. The same skill twice starts the count over. Bench: 4.49M to 5.58M
    (at 50% it was 6.07M: past everyone but the two outliers, so 35%).
  - **Bulwark, Oathline** [15]: a skill striking an enemy he has taunted drags the nearest other enemy within 7 m to
    it and taunts that one too (every 3 seconds; bosses hold their ground).
  Five of the 36 passives now have a rule of their own; each shows its name over the fight when it goes off.
- The straight-bodied wyrm (`p_wyrm_straight`, 30 Tripo credits) is being made: Ko Ko said yes at 11:43.

### The Skill Atlas read and mapped; the Ley Mark; Bloodlust rebuilt (1.57)

Ko Ko, 9 December 2026 (11:10, 11:22): the Skill Atlas (220 skills from other games), and "implement the best ones
for every subclass ... all skills in a sub-class have good synergy or chain effects". What is taken for each of the
twelve, by atlas rank, and the order of work: `docs/design/skills-7-atlas-picks.md`. Built in this release:

- **The Ley Mark** ("laylance can mark enemies for chain effect as it does less raw damage compared to q ... all of
  leymage's skills seems to do too little damage compared to q"). Ley Lance leaves a mark for 8 seconds; her other
  skills strike a marked enemy 15% harder, and each sets off a reaction on it: Ley Fan, **Prism**; Second Circle,
  **Resonance**; Ley Tether, **Crosscurrent**; Cataclysm, **Convergence** (the big one, and it marks all it
  strikes). Bench: 4.14M a second on a boss before, 4.72M now (she was second weakest). Her bursts spare the marked
  enemy: unspared, Convergence fed Cataclysm's own resonance and took her to 10.6M (measured, and not shipped).
- **Bloodlust** ("10% atk speed is too small to take up a full passive slot"). A kill quickens the Berserker 8% for
  6 seconds, five times over, and the blood leaps from the fallen to the nearest enemy within 7 m for 30% of the
  killing blow. Nothing on a lone boss (15.05M as before: he is the strongest already); a great deal in a crowd.
- Reactions now exist for four kits (Sharpshooter, Pyromancer, Frostbinder, Ley Mage). The other 35 passives are
  still numbers; they are next, a subclass at a time.

### A lag report the game writes itself, reactions for two more kits, Ley Walk under the ground, long casts that connect (1.56)

Ko Ko, 9 December 2026 (11:10, 11:14).

- **"still big lag spikes when entering new map ... still lag spike when first enemy is killed in new map (i am always
  playing in the server)."** Two rounds of fixes measured clean in this workspace, which has no graphics card. So the
  game now measures itself on the player's machine: every frame over 50 ms while playing is written down with where
  its time went (rules or network, drawing, HUD), what the graphics card was newly asked for (shaders, meshes,
  pictures), how many enemy models were built in it, and what happened in the game in that frame. **Menu > Copy lag
  report** puts the last 80 on the clipboard. With that pasted back, the next fix is aimed, not guessed.
- **"Big lag spikes when breach enemies spawn."** Every enemy's body was built in the frame it appeared (about a
  millisecond each here; thirty together were one long frame). At most four are built a frame now, nearest the hero
  first; behind a loading screen, all at once. Measured: 12 arriving together took one 11.9 ms call before, three
  calls of 2.5 to 3.9 ms now.
- **The Unmade's ask.** "my quest tracker leads me to a different map assuming im too weak for the unmade, but i still
  was able to kill her very easily." It was the level, not the power: a reborn hero in Eternal gear is level 66 and
  many times strong enough, and the rule also asked for level 97. Twice the Combat Power a boss asks for is now ready
  at any level; the tracker says so ("Recommended level 100, or Combat Power 162,000").
- **Chain reactions for the Pyromancer and the Frostbinder** (rails made data-driven). Pyromancer, on an enemy with 3
  or more burns: Cinder Chain sets off Flashover, Backdraft Firestorm, Sun Wheel Second Sun, her R Pyre. Frostbinder,
  on 2 or more Hoarfrost or held in ice: Deep Freeze sets off Flash Freeze, Rime Brand Shardburst, Glacier Avalanche,
  her R Shatterpoint. These two kits are already strong on one target, so their reactions spare the enemy that set
  them off: they spread the fight and its burns or frost, and leave damage on a lone boss as it was (bench: 5.28M and
  4.45M, as before). One reaction per skill each second (it was per enemy: one cast into five primed enemies set off
  five bursts onto each other).
- **"laywalk should sink into the ground (actually change the model ...), last longer, pass through terrains, and can
  be recast early."** 3 seconds (was 1.5); under the ground the hero passes trees, rocks and walls and is set clear on
  surfacing; the body sinks out of sight and a pool of ley light travels in its place; pressing again surfaces early
  (as before).
- **"skills with longer casting time ... should still connect even if the enemy dashes out of it."** Deadeye strikes
  whoever stood on its line at any moment while it was drawn; Cataclysm (and Annihilation) whoever stood in the
  circle while it fell. Tested. Other delayed skills are unchanged; say which else should.
- **Small things.** The locked V cell is a locked cell like the others (grey, a padlock; still no picture of what it
  is). Chain sentences in a full description each have their own line. A form's banner, the tip above it and the
  bars under it each have their own row ("too much overlapping UI"). Lasting ground marks end with the map ("lay
  circle is still visable when changing map"). A travel cursor over portals, waystones and the Waygate.
- A straight-bodied wyrm is in the model roster (`p_wyrm_straight`) so the game can bend it along its flight; making
  it costs 30 Tripo credits and waits for Ko Ko's word.

### Chain reactions (the Sharpshooter first), and short descriptions with Shift for the rest (1.55)

Ko Ko, 9 December 2026: "i am heavily invested in chain effect skills ... Please do research into making creative
chain reaction between skills", and from the 08:46 list: "can use chain effects (seperate the chain effect in the
description [e.g when enemy has circling wrym around them, hitting with another ability makes chain reaction, with
bigger effects when the skill is deadeye.)" and "skill descriptions are too long make shorter ... make holding shift
give longer description, with detailed damage calculation". The study and the whole plan (reactions for all twelve,
the wyrms to catch and raise, one such collection for every subclass): `docs/design/skills-6-chain-reactions.md`.

- **Chain reactions** (`src/sim/chains.js`): one skill of a kit primes an enemy; each other skill, striking it, sets
  off its own reaction. A reaction's damage is a share of the hit that set it off; one per skill each
  second; what a reaction strikes sets off nothing; the biggest skill has the biggest. Its name appears over the
  enemy, with its own light and sound.
- **The Sharpshooter's four**, on the enemy her Circling Wyrm circles: Ricochet sets off **Wyrmfire** (the wyrm spits
  at up to 3 others, 50% each); Skyfall, **Dragonfall** (60% to everything within 4 m, stunned 0.6 s); Long Draw,
  **Wyrmbrand** (2 Wyrmmarks at once, the wyrm stays 2 s longer); Deadeye, **Wyrm's Roar** (70% to everything within
  6 m, and each enemy struck gets a wyrm of its own for 4 s). My numbers. Measured on the average-player bench: she
  was the weakest of twelve at 2.46M a second on a boss and is now mid-table at 4.10M (principle: raise the weak).
- **Tooltips**: a skill now shows one or two sentences, its damage, and its chain reaction in a block of its own;
  holding Shift gives every word, the chain route and the sums. Circling Wyrm's tooltip lists what each other skill
  sets off. (Hand-written short lines per skill can replace the first-sentence rule when the skills are final.)

### Mastery switches that work, the next-wave key, square portraits, an honest "not ready" (1.54)

Ko Ko, 9 December 2026 (the rest of the 08:46 list's second batch).

- **"can't toggle off dragon's breath mastery skill (check all toggles work, passive skills that auto attack should
  all be able to be toggled off, mastery that have downside like blood path should also be a toggle)."** The switch
  itself was never accepted online: its command was sent from the keys (`input.js`), was missing from the list a
  server accepts, and the test that guards that list only read `main.js` (it reads the keys and the HUD now). Also:
  - the switch is kept in the save and sent to the page online (it was forgotten on every map);
  - a **passive** mastery's key is a switch too (Gale Motes, Umbra Gemina, Gravity Anchor, and a **Blood Pact**, whose
    price and gift both go while it is off); the tooltip says "Always on. G switches it off and on";
  - a mastery switched off is dimmed with OFF across it, so it is not mistaken for one on rest.
  Masteries that move you are still cast by hand, and Blood Oath is a switch already. Subclass passives (the P cells)
  do not attack by themselves; say if one you meant is missed.
- **"echo next page key ... can take prio when option to start next wave is available."** A skill on the same key
  always won, so the next-wave key did nothing. Between waves (and when the Ring asks whether to push on) the key now
  starts the wave; in a fight it casts the skill. The setting says so, and names the skill that shares the key.
- **"character portraits not placed properly in game talent page."** The window was wide and short on a tall
  painting, set at one height for all twelve: hair and horns were cut. It is square, and each painting is set by
  where its face is. Checked by picture, all twelve.
- **"when disconnected due to game updates, it says server is ready right away but still doesn't work."** It said so
  as soon as anything answered, and the old server, still closing, answered. Ready now means three things: a server
  that started after you were let go, open, and the website's newest page on the same version as that server (the
  site's `version.json` and the server's `/health` both carry it now). Until then the line reads "Not ready yet:"
  with which part it waits on, and the button is grey (after four minutes it can be pressed anyway).

### The hitch on new maps found and removed; the guide says what it is doing; the Windrunner's Q is a skill (1.53)

Ko Ko, 9 December 2026 (09:07 to 10:20).

- **"game still lags a little when entering new maps."** Found by measurement this time (`tools/perf/enter.py` counts
  every shader the graphics card is asked to compile after the loading screen lifts; `tools/perf/lights.py` counts
  lights). Three causes, all fixed:
  1. **The number of lights changed during play.** three.js builds every shader for an exact number of lights. A road
     map had one point light (the hero's); a champion carries one, a chest one, a tear one. Each time a champion
     walked in or died, every lit material on the map was compiled again in that frame. The scene now always holds
     the same four point lights; every other glow is a proxy that the nearest three are shone through, eased in and
     out (`src/render/lightpool.js`). Every map measures 4, always.
  2. **Effect shaders were thrown away and compiled again.** A warning on the ground, a sword's arc, a shockwave, a
     trail: each was compiled at its first use, freed when the effect ended, and compiled again at the next. One
     material of each kind is now kept, and every compiled program is kept for the session.
  3. **Their first use was in the first fight.** The commonest are now compiled behind the first loading screen.
  Result, 35 seconds of walking and fighting after arriving on Spitter Fen: 4 to 6 shader compiles before, 0 now (and 0
  arriving on Sunscar Dunes, measured after only).
  Cost: three extra (often dark) point lights in the lighting sums on road maps. Not measured on a real graphics
  card: my check is the count of compiles, which is what a hitch is made of.
- **"the echo ring should only mention a quest that requires going into the echo ring."** The Ring's label (and the
  Verge's crossings) shared the Waygate's class and so its "your quest: travel to ..." note. The Ring now speaks only
  for a quest that asks for a wave in it ("your quest: reach wave 10").
- **"let her rest guide brings players to the wrong map, and does not say where to teleport in the waygate."** With a
  quest whose boss the hero is not ready for, the trail leads to a map to grow on instead; the label called that
  "your quest", and the Waygate's window said nothing. The label now says "to grow stronger: travel to ...", and the
  window offers that map with the reason ("Let Her Rest waits: it asks for Combat Power 81,000 (you have ...)"). A
  quest's leg that stops short of its map says where it goes on ("then on foot to The Cradle").
- **"under the sand main quest does not guide players to change the world difficulty."** The trail did lead to
  Haven's Waygate for the tier and then said nothing there. The label now reads "your quest: choose World Tier II
  here", and the window offers it in one click ("Asterfell only opens on it").
- **"q skill should not be a passive ... (e.g windrunner's q but check all characters)."** Checked all twelve: only
  the Windrunner's was. Her Q is now **Headwind**: a gust through every enemy in a line that shoves them back 3 m
  and kicks her 3 m the other way (aim behind to leap forward); 6 s. Skirmisher (every basic attack a gust) stays,
  as part of her Tailwind perk, where its rule always lived. A test holds every subclass to this. Her R (Hurricane)
  is still a passive until the Gale is full; say if you want that moved too.
- Grovekeeper killing bosses at once: Ko Ko found it was his Eternal gear. Nothing changed.

### Bodies no longer stretch on slopes; a rebirth no longer shuts the crack (1.52.1)

Ko Ko, 9 December 2026 (08:56, 09:01).

- **"bug with enemy models (become stretched) when walking on elevated ground."** The hills are drawn by lifting
  every vertex by the land under that vertex, so a body standing across a steep edge was pulled apart (its uphill
  side raised, its downhill side dropped). Every rigged body (heroes, enemies, townsfolk), with what it holds and
  wears, is now lifted as one piece by the land under its feet (`anchorLift`, `src/render/terrain.js`). Checked by
  picture on Frostfall Pass's steepest edge, before and after. Shadows still follow the old way (a small mismatch on
  cliffs only).
- **"this account already beat all 4 caelum bosses but i think the count reset after i rebirth my archer."** It did:
  a rebirth starts a hero's count of bosses again, and both the crack and Caelum's open maps read only that count.
  They now also read the record of Granted beaten once (kept through every rebirth since 0.73), so an account that
  beat the four stays open, including accounts whose hero was reborn before this fix. Checked in
  `test/gates.test.mjs`.

### No boss guard, greyed cells explained, the game's cursor everywhere, every door's conditions, loading on every map, the south in view (1.52)

Ko Ko, 9 December 2026 (08:46). The first six of that message's fourteen.

- **"we should not use hard guards. I will trust your calculations that the characters are already balanced."** The
  boss guard of 1.49 (no blow past 12%, no faster than 4% a second) is removed entirely.
- **"gray-ed skills hovered gives no description."** A hero with no subclass yet has greyed cells on D, F and Z with
  no skill behind them, so the tooltip had nothing to say. They now say what will stand there and when ("Opens at
  level 26, once you have a subclass. You choose your subclass at level 20 from your instructor in Haven"); the
  passives' cells likewise. (Locked skills that exist already said their level since 1.50.)
- **"cursor is not the game cursor in main menu or in pause page."** The game's pointer is used on every page and
  over every button; only the game's own canvas changes it by what is under it; text boxes keep their bar. With the
  plain cursor chosen, the browser's stays.
- **"unlock conditions for locked maps should always be stated, even if the conditions are not met, with a gray
  button ... (e.g the crack in the air). Caelum unlock conditions need to add combat power and level requirements
  (it is even harder than the deep's final boss)."** Before the Granted fall, the crack's window now lists what
  opens it (all four Granted beaten by any hero of the account, with this hero's count; level 100; Combat Power
  1,900,000), each marked, over a grey "The crack is shut" button. Caelum from below now asks every hero for level
  100 and Combat Power 8,500,000 (half of what its first Granted asks for: my number, his to change); the stair's
  page lists both with the hero's own numbers, and the rows say what is missing. A hero already in Caelum may move
  about it.
- **"it still lags on entering new map. please add loading screen even when swapping 1 map."** Every change of map
  now goes behind the loading screen (it was skipped when the map had been built before), for at least 0.6 seconds,
  and it does not lift until the whole scene has been drawn once, unseen, with nothing left out for being off
  screen: every mesh and picture reaches the graphics card then, not in the frame it first comes into view
  (`warmDraw`, `src/render/renderer.js`). Still not measured on a real graphics card.
- **"moving/ seeing south also has become a challenge due to larger skill hud ... make sure players are aware of
  it."** The view now sits 2.5 m south of the hero, so the hero stands above the middle of the screen and the ground
  to the south shows over the skill bar (Settings, **View south**: 0 to 6 m; 0 is as before). Holding Ctrl with the
  mouse at the bottom of the screen looks further south while held. A tip says all this once, in play.

### Job Advancement in sight, the Mage's class skills in each subclass's element, Tempo and a chain route (1.51)

Ko Ko, 9 December 2026 (07:34 and 07:42).

- **"job advancement quest reward not worthy for players to set as their goal. Nor is it very visible. Job
  advancements are one of the cores of this game and why players want to stick around, due to their curiosity of
  what good changes lie after."** What advancing gives was only told by the instructor in Haven, at the cap. Now,
  from the day a subclass is chosen, the quest tracker ends with a row in the job's colour: "Job Advancement:
  Rimewarden", how far off it is (a thin bar), and "click to see what changes". The card it opens shows the three
  steps (each marked met or not, with the hero's own number), the skills that are remade, and everything else it
  gives: the new name, about a third more damage, the Wishborne cap from 1,000 to 2,000 with the banked levels paid,
  and now **100 Wish Tokens** too. The advancement banner is one of the framed rare ones (1.48). **For Ko Ko:** the
  perks themselves are as they were (two remade skills for each job). If the reward should be bigger, the natural
  one is a new skill on X for each job: twelve skills, his call.
- **"skills should be in theme with all subclasses (e.g ice mage having fire fan, should be icicle fan or so)."**
  The Mage's three class skills were one of each element for every Mage. Each Mage subclass now has them in its own
  (`SPEC_CLASS_SKILLS`, `src/sim/classskills.js`): the Pyromancer's Ember Lance, Flame Fan and Cinder Ring set
  burns; the Frostbinder's Rime Lance, **Icicle Fan** and Frost Ring leave Hoarfrost (the fan's patches are rime that
  keeps adding it, drawn in ice); the Ley Mage's Ley Lance, Ley Fan and Ley Ring are ley light. Same buttons, reach
  and damage. The Warrior's, Archer's and Rogue's class skills are steel and arrows and suit their subclasses as
  they are. Not yet: the lance and the ring keep their old pictures for the Pyromancer and the Ley Mage (the names,
  the rule and the fan are right; the Frostbinder's lance is drawn as frost).
- **"Overall the skills do not have much synergy with each other ... fluid chain-ing of skills together ... Think
  maplestory khali combos as one (see more maplestory characters to learn about chaining combos)."** The study is
  `docs/design/skills-5-maple-combos.md` (Khali, Cadena, Blaster, Aran: what makes their chains flow, in our own
  words). Two things built from it:
  - **Tempo.** Each different skill used within 4 seconds of the last adds a beat, up to five; every beat makes
    skills 3% stronger (12% at five). The same skill twice running adds nothing. Shown as small diamonds over the
    skill bar. It pays for using the whole kit in turn.
  - **A chain route through every kit.** E chains into Q, Q into the first book skill (D), W into the second (F),
    and from there the book's own chains go on (1.44). The tooltips say so, and the next link's cell glows.
- Checks: `test/flow.test.mjs` (17), `test/signature2.test.mjs` (29).

### No shader compiles mid-fight, a slim Dimension Step bar, locked skills say what opens them (1.50)

Ko Ko, 9 December 2026 (07:57 to 08:00).

- **"there are lag spikes when players first kill enemies when entering a new map ... feel free to extend the
  loading time ... No lagging should occur at all after loading the map (even in servers)."** Measured
  (`tools/perf/first-kill.py`): at the first kill one shader program was compiled in that frame (the loot's), and
  thrown away once the loot was gone, so the next first drop compiled it again; seventeen more of the map's programs
  had not been compiled when the map opened and waited for the first time each thing came into view. Now a tiny
  hidden mesh for each kind of short-lived material (loot gems, beams, rings, flashes, painted marks, numbers) keeps
  its program for good, and every program of the scene is compiled while the map loads (`keepShaders`,
  `src/render/renderer.js`). After: no program is compiled at the first kill, and the first-kill frame is no longer
  than the ones around it in the probe. This is the drawing side, the same on a server world. **Not verified:** a
  real graphics card (the probe runs on a software one), and sound (the probe is muted); if a hitch remains, a
  screen recording or the browser's Performance trace of it would show which.
- **"dimension step charging bar UI is too big, make it look nice and subtle, but also not too hard to see."** A
  slim line over the skills (8 px, where it was 22), its percentage and key small above its right end. Ready, it
  glows as before and names itself.
- **"Skills that are locked should say their unlock condition (job advancement, level, quest etc) ... x and c and v
  skill especially."** A locked skill's tooltip now leads with "Locked: reach level N (you are level M)". V says it
  opens in the story, in Chapter 2 beyond the crack (without naming it). X and C say they open with the subclass's
  first and second Enlightenment (a level reached and a hard boss beaten) and, honestly, that the skills for them are
  still being made, so nothing opens them today.

### Bosses keep a guard, looks carry their own stats, the story's two turning points, V kept secret (1.49)

Ko Ko, 9 December 2026 (07:40 to 07:55).

- **"bosses are still getting 1 shot too easily" / "when i mean 1 hit, i also mean they are getting killed too
  quickly overall, within seconds or less."** Measured first (`test/boss-ttk.mjs`): a hero of a boss's own level in
  fitting gear takes 28 to 95 seconds on the road's three bosses, so the kits are not what ends them in seconds. What
  does is a hero far above the boss: a reborn account's Wish, Mastery, Favour and gear on a tier I boss. So every
  boss out in the world now **keeps a guard** (`CONFIG.BOSS_GUARD`): no single blow takes more than 12% of its
  health, and its health cannot fall faster than 4% a second. No boss falls in under about 22 seconds, however strong
  the hero; a hero of its own level never reaches the guard. Not for bosses kept in bars (Caelum, Nightmare), nor in
  the Echo Ring, rifts, delves, the Weekly Echo or the Wishkeep's trials. A gold ring shows when the guard holds, and
  the first time a tip says why.
- **Found while measuring, and fixed:** Deep Freeze (new in 1.43) gave back what the ice had kept through every
  bonus a second time; at Eternal gear the Frostbinder's damage ran away without end. What the ice kept is now given
  back as it was taken, never more than a fifth of the enemy's health, and the same enemy cannot be frozen again for
  8 seconds.
- **Not changed, for Ko Ko to choose from the numbers** (`test/bench-burst.mjs`, a perfect player at Immortal +10
  gear, damage a second on a boss): Shadowdancer 55.7M and Berserker 17.0M against 4.2M to 8.7M for the other ten
  (both from their own base kits, not the new skills); the Sharpshooter's Deadeye is 28 seconds of her whole damage
  in one shot at Eternal gear. Cutting those re-balances three classes: his call which and by how much.
- **"power from cosmetics can include other stats ... common cosmetics can give filler stats like hp, atk speed,
  ability haste etc to add flavour. rarer or harder to obtain cosmetics should give strong stats like atk, crit rate
  crit dmg etc."** Every glow and title now has its own line (`LOOK_STATS`, `src/sim/shop.js`), written where it is
  chosen (the shop's cards, the gear screen's glows, the title list). Common: +4% health, +4% attack speed or +8
  ability haste. Rare: +5% attack, +4% crit chance or +10% crit damage. Epic: +10% attack, +8% crit chance or +20%
  crit damage. The Legendary glow: +25% attack; the Legendary title: +10% crit chance and +30% crit damage. Glows and
  titles earned by deeds are placed by how hard the deed is (ten rebirths, the Deep's bottom, a Weekly Echo win:
  Epic lines). One glow and one title are worn at a time. No look gives move speed.
- **"please improve the story's world building. Why was saying no to the primordials so difficult, make it more
  emotional. Why was breaking the sand of significance, add some impact. The sand making a black line is not very
  interesting ... update the ex voto's the story so far as well."**
  - *Enough (the Deep).* The six do not hate the hero: they are made of what Votum wanted, and each offers what the
    hero wants most, and none lies. Forgetting: every death remembered, gone. Remembering: the mother's voice as it
    was. Growing: the childhood the wish took. The Stillness: to lie down and not be woken in Haven again, offered
    to the one person who has died more often than anyone alive. "Enough" is hard because part of the hero means
    yes. Wren's words before and after, the Stillness's own lines, and a new moment when it falls all say so.
  - *The Telling Glass (Lacuna).* What the glass says is law for life in Solenne: trade, rank, whose table you sit
    at; it has read everyone for four hundred years and never been wrong. Under the hero's hands the sand reads
    three with no colour; then every grain turns black and turns toward them, holds the shape of a door for a
    breath, and the glass splits from foot to lip. Corve says what that means (either the glass was wrong about
    everyone, or the hero is something it has no sand for, and people would kill over either) and hides it. A new
    moment plays it; the sign, Corve's later line about the Crown's men, and the black grains left standing (the
    trail later quests follow) agree with it.
  - *The story so far* (Ex Voto) has both parts rewritten to match.
  - Only these two turning points are deepened here. "Among many key points": a list from Ko Ko of the next ones
    would be the quickest way to the rest.
- **"v skill should be hidden until unlocked as well to prevent spoilers."** Until Dimension Step is yours, V's cell
  is a kept place like X and C: no picture, no name.

### Speed and crit count for less past a point; worn looks give a little; rare events stay (1.48)

Ko Ko, 9 December 2026 (07:34 and 07:40).

- **"Excess movement speed makes the game uninteresting. Crit-rate and crit damage should be rarer. Crit rate should
  not reach 100% so quickly. Overflow crit rate should not become a key source of power (makes it give less crit dmg
  per 1% of crit rate excess)."** Three rules, in `src/config.js` (`CRIT_SOFT`, `CRIT_OVERFLOW`, `MS_SOFT`):
  - Crit chance counts in full up to 50%; past that each point counts half. 100% now takes 150% on paper.
  - Crit chance still over 100% after that becomes crit damage at half a percent a point: a quarter of a percent
    for each point on paper, where it was a whole one. A hero with 190% on paper went from +90% crit damage to +10%.
  - Move speed from gear and talents counts in full up to +25%; past that each point counts for 0.3; never past
    +45%. (+80% on paper is now +41.5%.) A skill's own short burst of speed is not touched.
  - The stat sheet shows both numbers (as it counts, and on paper) and says why.
  - Not changed: how often gear rolls crit. Gear's lines come in a fixed order for each slot, so "rarer" there means
    re-ordering every slot's lines, which would change what existing pieces mean: a decision for Ko Ko.
- **"players should get small amount of power from unlocking cosmetics to motivate players to push for them (+5%
  atk, +25% atk for legendary cosmetics, 5% crit rate)."** A look that is worn gives a little (`LOOK_POWER`,
  `src/sim/shop.js`): any weapon glow +5% attack, any title +5% crit chance, a Legendary +25% attack. One glow and
  one title are worn, and attack from the two does not add up, so looks never give more than +25% attack and +5%
  crit chance. Glows and titles earned by deeds count the same as the shop's ordinary ones. Not in a Weekly Echo.
  The shop's cards say what each gives. **My reading, to confirm:** worn, not owned (owning all 22 at +5% each would
  be +90% attack, which is not small).
- **"wish struck notifications and other rare events should linger longer for players to appreciate, with special
  borders."** Eighteen rare banners (Wishstruck, Eternal and Immortal drops, a new glow, a sticker, job advancement,
  subclass chosen, rank up, world tiers and Nightmare opening, a keepsake, rebirth, mastery) now come in a gold
  framed plaque with a sheen crossing it and stay 7 seconds where they stayed 2.4; an ordinary banner does not push
  one off the screen.

### Cursors that say what a click will do, tips that do not overlap, doors that say they are locked (1.47)

Ko Ko, 9 December 2026 (07:34).

- **"i would like the cursor to change as it hovers different things, like an special arrow as default, talk icon
  when over NPC, blinking eyes icon when over signs, bounty board, glimmer, special attack cursor when over enemies,
  current scope cursor when aiming skills (with the indicator)."** Six pictures (`src/ui/cursor.js`): an arrow (the
  pointer, now the default shape), the scope while a skill is held and aimed, a red sword over an enemy, a speech
  bubble over someone to talk to, and an eye that blinks over anything to look at (signs, boards, glimmers, the
  crack). Size and colour still apply to all of them; the shape setting chooses the pointer. What is under the
  pointer is looked up about eleven times a second, not every frame (P13).
- **"tip messages overlap with normal messages in many different places, especially wishkeep (see example in the
  verge)."** A tip, the right-click prompt and the hit counter all stood on the same spot above the skill bar. Now a
  tip stands above the prompt while both show, and the hit counter steps aside from a tip. This is the shared place
  those three use on every map, the Wishkeep included; if another pair still collides, a screenshot will find it.
- **"If players do not meet requirement, say so at the start (make the button clearly not ready)."** The crack's
  prompt goes grey and names what is missing before any click; its window lists what the door asks, each line marked
  met or not with the hero's own number, and its button is greyed and reads "This hero cannot go through yet". On
  the Waygate, Lacuna's and Caelum's rows are disabled with the same reason. (The rule itself is unchanged from
  1.45.)

### The Wishing Shop (1.46)

Ko Ko, 9 December 2026: "Have a gacha shop in pause menu. tokens for shop earned in game (shared throughout account)
(dedicated page for the shop, think cash shop from maplestory)".

- **Where:** the pause menu, "The Wishing Shop": a page of its own (Esc goes back). A well to wish at on the left
  (one wish, or ten), the shelf on the right with tabs (everything, weapon glows, titles, cursors, odds and rules),
  what you own marked on every card, and your count for each tab.
- **Wish Tokens** belong to the account and come only from playing: 2 for a boss beaten, 5 for a boss of level 100
  and beyond, 5 for every tenth level a hero reaches. **There is no way to buy them and no real money anywhere in
  it.** A wish costs 10; ten cost 90.
- **Prizes are looks only** (22 to begin with): 14 weapon glows, 4 titles, 4 cursor colours. Nothing in the shop
  makes a hero stronger. They belong to the account: a glow won reaches every hero's gear screen, a title every
  hero's list, a cursor colour the Cursor setting.
- **Fair by rule, and the page says so:** Common 60%, Rare 30%, Epic 9%, Legendary 1%, printed at the foot of the
  page and in full under "Odds and rules". An Epic or better is certain within 20 wishes (the count is kept between
  visits). A prize already owned gives tokens back (3, 5, 10, 30), so no wish is worth nothing.
- **How it is kept:** `player.shop` ({ tokens, owned, pity, pulls }), carried with the account like the Wishkeep:
  offline in the browser's account record, online in the server's (`game-server/accounts.mjs`, `shopOf`/`setShop`;
  an account from before simply starts empty: nothing existing is changed). Rules and prizes: `src/sim/shop.js`.
- **My calls, for Ko Ko to overrule:** looks only (no power from chance); these token amounts and prices (first
  guesses); no direct purchase yet (every prize comes from a wish); stickers and pets are not in it yet (they need
  art).
- Checked by `test/shop.test.mjs` (17: the odds add up and come out as printed over 20,000 wishes, the certain Epic,
  refunds, tokens only from play, every prize real, the record safe however it arrives, the server's store).

### Ko Ko's list of 06:59: no self-harm, steadier portraits, gates, safe arrival, two effects, music, a cursor (1.45)

Ko Ko, 9 December 2026. Each line is his words, then what changed and why.

- **"can you remove elements of self harm ... (e.g open vein) ... can allow fantasy theme like using magic to remove
  pain at the cost of hp."** The Berserker's new skill is now **Battle Trance**: a trance whose magic takes his pain
  and burns his health for it (same mechanic, new picture). Older wording went with it: his path's blurb ("An old
  oath takes your pain away and takes its price in health"), Crimson Oath's text (it no longer says he cuts
  himself), and the talent Open Veins is **Red Harvest**. The health cost stays: it is the Berserker's rule.
- **"character portrait too jumpy, only change portraits when players click subclass rather than just hovering."**
  Pointing at a path no longer changes the painting; a click does (and a second click lets it go).
- **"crack in the air ... should not allow players to walk through unless they are strong enough (level 100, enough
  combat power) even if other characters in the account are strong enough ... Make this a consistent rule for all
  unlockable maps."** The rule (`src/sim/gates.js`): the account's progress shows a hero the door; the hero's own
  strength takes them through. Lacuna (by the crack or the Waygate): level 100 and Combat Power 1,900,000, which is
  half of what Lacuna's first boss asks for. Caelum, where the account alone opened it: level 100. The message says
  what is missing and how much the hero has. A hero already inside Lacuna can still move about in it. The Deep
  already asked each hero for their own tier and Ember. The Wishkeep and the Verge stay open to every hero: they are
  the account's home and its crossroads.
- **"there is a moment when players enter lacuna where it will lag and may die during that lag."** On every map that
  fights, a hero who has just arrived cannot be hurt or chosen as a target: for 2 seconds whatever they do, then
  until their first move or skill, 8 seconds at most (a pale ring shows it). This does not remove the pause itself.
- **"fire fan not great."** Flame Fan was one flat cone. Now five tongues of fire sweep out one after another (the
  other way each time), each burning its line and leaving a small fire where it ends for 3 seconds; up close an
  enemy stands in two or three. A Pyromancer's Backdraft calls those fires in.
- **"rime brand could have better effects (icicles surrounding then flying into each other to deal dmg in
  circle)."** Twelve icicles stand on the rim of the circle for 0.4 seconds, then fly into each other: the hit, the
  slow and the brand land when they meet.
- **"music volumes unbalanced in different maps."** The pieces had been matched by plain signal level, which is not
  how loud they sound: measured as the ear weighs it (EBU R128) they were spread over 4.5 LU. Each piece now carries
  its measured loudness and all are played at one level (within 0.6 LU). Six pieces that swung up to 18 LU between
  their quiet and loud passages were evened to about 9. `tools/audio/loudness.sh` measures them. (Claude cannot
  hear: this is by measurement.)
- **"would like a better in game cursor, default hard to see. allow cursor customizations."** The game has its own
  cursor: a bright shape with a dark edge, so it shows on grass, stone and fire, and it turns red over an enemy.
  Settings has shape (ring, crosshair, arrow, blade, or the old plain one), four sizes and seven colours, with a
  patch showing the choice on three grounds. It is one small picture: nothing is drawn each frame (P13).
- Checked by `test/gates.test.mjs` (13: the gates, the arrival, music loudness, every cursor choice).

### Flow: skills that throw you back, heavy blows you can cancel, and chains (1.44)

Ko Ko, 9 December 2026: "Can you make some skills that push players back to unleash an attack (extra mobility tool
if used correctly), or power skills with long animations that allow animation cancels?" and "I would also like
skills that chain into another skill, with fluidity".

Three properties any book skill can now carry, each one line in `src/sim/skillbook.js` (numbers in `FLOW`,
`src/sim/signature.js`), so more skills can take them as we see how they play:

- **Recoil (`recoil: metres`).** The blow throws you back, away from where you aim. Aim at the enemy and it makes
  room; aim behind you and it carries you forward, over a gap in the fight. On: the Corsair's **Chain Shot** (4.5 m),
  the Sharpshooter's **Long Draw** (1.5 m to 6 m by how far it was drawn), the Berserker's **Send Off** (3.5 m: he
  springs off the kick), the Pyromancer's **Sun Wheel** (3 m).
- **Heavy blows (`heavy: { wind, recover, mult }`).** A wind-up everyone can see (a closing ring and the line it
  will take), the blow at 1.4 to 1.5 times its old strength, then a recovery. Two cancels:
  any other skill pressed in the recovery cuts it short and hits 20% harder; your own E (dash or blink) pressed in
  the wind-up calls the blow off and gives back 70% of its cooldown. Another skill pressed in the wind-up does
  nothing: you are committed. On: **Send Off**, **Sun Wheel**, **Glacier**.
- **Chains (`LINKS`).** Every subclass has two. Pressed within 3 seconds of the first skill, the second goes off at
  once: it cuts through the first's pause and recovery, skips its own wind-up, and comes back 30% sooner. Its cell
  glows on the bar while the chain is open, and both texts say so ("Chains into ...").
  Red Road into Send Off; Open Vein into Red Road; Dawn's Call into Shield Toss into Brace; Waiting Blade into
  Sheathed Cut into Quiet Sheath; Circling Wyrm into Skyfall into Long Draw; Turning Wind into Crosswind into
  Slipstream; Heartwood into Uproot into Sap Gift; Hush into There and Back into Death's Cross; Hanging Blades into
  Eclipse into Moon Arc; Boarding Hook into Chain Shot; Double or Nothing into Boarding Hook; Cinder Chain or Sun
  Wheel into Backdraft; Deep Freeze into Rime Brand into Glacier; Second Circle into Ley Tether into Ley Walk.
- **Why this way:** the cancel is always better than waiting and costs only timing, so it is something to get good
  at and nothing a new player must know (the study's rule of a low floor and a high ceiling). The wind-up is the
  enemy's and your friends' warning, and yours to feint with.
- Checked by `test/flow.test.mjs` (12 checks: wind-up, commitment, the cancel and its 20%, the feint, recoil both
  ways, chains opening and closing, a chain skipping a wind-up, every subclass's chains in its texts).
- **Not yet:** only three skills are heavy and four recoil: a first set to feel, not the last word. The base Q W E R
  do not chain yet (they change in step 4). A recoil can carry you into a portal like any dash.

### Step 2 of the rebuild: twelve new skills, and no skill of the book is only a shape any more (1.43)

The last twelve book skills that were only shapes (three cuts in a turn, five arrows in a fan, eight knives to the
compass) are replaced, one for each subclass. Each is built on its kit's own rule and has two halves: something to
set up, and a moment to cash it in (`docs/design/skills-4-league-study.md`, section 4, rules 1 to 3). Code:
`src/sim/signature2.js`; looks in `src/render/sigfx.js`; aim previews in `src/ui/aim.js`.

| Subclass | Out | In | What it is |
|---|---|---|---|
| Berserker | Butcher's Wheel | **Open Vein** | He bleeds himself on purpose (3% twice a second, never below 12%) and everything round him is struck. Press again: a closing blow, and a quarter of the blood back for each enemy it strikes. It carries him into the red, where his other skills feed him. |
| Bulwark | Pillars of Dawn | **Brace** | A wall held the way he aims: shots that reach it are stopped for everyone behind, and blows at him from that side. Let go and he shoves with all of it, a quarter harder for each thing stopped. |
| Samurai | Falling Petals | **Quiet Sheath** | Every cut leaves an Open Wound (up to five, shown over the enemy) that does nothing until the blade goes home: then all of them open at once. Five on one enemy stuns it. |
| Sharpshooter | Dragon's Tooth | **Long Draw** | Hold the bow drawn: 10 m to 26 m and nearly five times the damage over 2 seconds. Press again to loose; a step looses it too. Harder for each Wyrmmark, which it leaves in place. |
| Windrunner | Feather Fan | **Slipstream** | His next Evasive Roll leaves a current of wind. A roll begun in the current is free and looses three arrows. |
| Grovekeeper | Antlers | **Uproot** | Every spirit leaps to where she aims and roots again, each striking where it lands. The grove moves with the fight. |
| Assassin | Scissor | **Hush** | A thrown knife: it cuts short what its mark was doing and lays it Open. If the mark dies while Open, Hush is ready again. |
| Shadowdancer | Eight Directions | **Eclipse** | He and his shadow trade places and the line between them is cut. With no shadow, he steps and leaves one. |
| Corsair | Grapeshot | **Double or Nothing** | Her next skill is cast twice. On a one, once, and it comes back in half the time. |
| Pyromancer | Cinder Bloom | **Backdraft** | Every fire of hers on the ground (burning ground, cinders, a rolling Sun Wheel) rushes to one spot and goes up, stronger and wider for each. |
| Frostbinder | Icicle Volley | **Deep Freeze** | A block of ice round one enemy, longer for its Hoarfrost. Her hits glance off it into the next enemy, it keeps half of what it takes, and breaks for all of it. |
| Ley Mage | Ley Lance | **Second Circle** | A second, smaller circle, and a line of ley between the two that burns what stands on it. With no first circle the line runs to her and moves with her. |

- **Why these and not more shapes** (P3 sideways before upward, in Ko Ko's words "More creative"): a shape is the
  same press every time. Each of these asks a question the player answers differently each fight: how long to bleed,
  when to let the wall go, how many wounds before the sheath, how long to hold the draw.
- **Where this differs from the study's draft** (my call, inside the concepts already agreed): the Berserker's new
  skill is Open Vein (the draft's Last Breath is a passive and belongs to step 3); the Bulwark's Brace is in the book
  for now, not yet on W (step 4 moves the base buttons); the Samurai's Sheath rule arrives as Quiet Sheath.
- **Checks:** `test/signature2.test.mjs` (24: each skill does what its text says), the book's count (36 signature
  skills, none a bare shape), and the kit contract, where three are listed in `test/contract/known.json` with the
  reason (Uproot needs a spirit planted first; Slipstream and Double or Nothing do their damage through the next
  roll and the next skill).
- **Not yet:** these twelve use borrowed body moves and their old skills' icons (steps 6 and after); a friend's
  screen shows the effects but not the aim preview's finer points (a draw's length, the current) because those hero
  fields are not sent yet. Numbers are first guesses: balance is parked.

### The League study, and the first step of the rebuild: every signature skill obeys its kit's rule (1.42)

Ko Ko, 9 December 2026: "Every skill still needs to be better. More creative. Study all league skills first, learn
why these skills work and players love the champions and their fantasy enough to become one tricks for thousands of
games. Use that knowledge to rebuild all the skills."

- **The study is `docs/design/skills-4-league-study.md`:** what Riot says it designs for (mastery, a complexity budget
  matched to the theme, counterplay in proportion, clarity, a fantasy moment), the eleven things the most-played kits
  share (one rule the whole kit obeys; set up then cash in; buttons with two halves; resets; things left in the world;
  movement that depends on the fight; a rhythm with the basic attack; power for risk; an ultimate the kit enables; a
  low floor and a high ceiling; one picture), an audit of our kits against them, eight rules every rebuilt skill must
  pass, a first draft of all twelve kits, and the order of work.
- **What the audit found:** the base kits mostly have a rule (Hoarfrost, burns, the Ley Circle, spirits, the shadow,
  dice, blood). The 24 signature skills did not obey it: they were good tricks bolted on.
- **Step 1, in this release: each of the 24 feeds or spends its kit's rule,** and says so in the last sentence of
  its text (`rule` in `src/sim/skillbook.js`; numbers in `BIND`, `src/sim/signature.js`):
  - Berserker: Bloodied, Red Road and Send Off give health back for every enemy struck.
  - Bulwark: what Shield Toss strikes and Dawn's Call gathers must look at him.
  - Samurai: Sheathed Cut's wound and Waiting Blade's cut ready Iai Slash at once.
  - Sharpshooter: Circling Wyrm leaves Wyrmmarks for Deadeye; Skyfall under Steady Breath lands at once and crits.
  - Windrunner: Crosswind and Turning Wind fill the Gale (the wind by every shot it turns back).
  - Grovekeeper: Heartwood quickens and mends her spirits; Sap Gift mends those beside her.
  - Assassin: the phantom leaves Openings (Exposed); Death's Cross kills the Exposed from 35%.
  - Shadowdancer: his shadow throws its own Hanging Blades and its own Moon Arc, bowed the other way.
  - Corsair: a hook that catches or a chain that binds brings Loaded Dice back sooner.
  - Pyromancer: Cinder Chain and Sun Wheel set burns.
  - Frostbinder: Rime Brand and Glacier add Hoarfrost at every touch.
  - Ley Mage: Ley Tether from the Circle builds Resonance; Ley Walk surfacing in it breaks the ground wider.
- Checked by `test/kitbind.test.mjs` (19 checks, one or two for each subclass, and that every text ends with its rule).
- Next, in the study's order: twelve new skills in place of the last shape skills; passives that bend the rule in
  place of the 36 number passives; the shared class skills out and no two subclasses sharing a button; forms changing
  every button; a move of its own for each skill.

### Ko Ko's list of 05:29: grip, run, animations, F, the phantom, the highlight, quieter quests (1.41.1)

Ko Ko, 9 December 2026: "No need for the words kept up when selecting, just special highlight effects is enough (more
than just glowing border). quest sounds too loud. corsair holding weapon wrong, hold by handle not blade (this can't
keep happening). thief all running animation is also wrong. many skills no animation. assassin's there and back should
return to him not where his dash ends. F should hold a skill, not the interact button that is obsolete."

- **The Corsair holds her cutlass by its hilt.** Its two ends were the wrong way round in the weapon table: the tool
  that measured them took the point furthest from the long axis for the hilt, and on a curved blade that is the
  blade's own belly (the Assassin's dagger went wrong the same way in 1.20.1). **It cannot ship again:**
  `test/weapons.test.mjs` now reads every weapon's own file and checks by its shape that the guard is at the butt end
  and the hand behind it (26 weapons; it failed on the cutlass and on nothing else). The measuring tool
  (`tools/models/calib.mjs`) uses the same measure now.
- **The Rogue runs as a swordsman runs.** Since 1.33.1 every Rogue body had the Archer's run: both forearms held up
  in front as she carries her bow. The Warrior's run (arms swinging) is copied onto the five Rogue bodies
  (`tools/models/copy-clips.mjs`). Seen clip by clip with a new tool, `tools/models/clipsheet.py` (a row of six
  moments of any clip on any model).
- **Every skill moves the body.** A skill asks the hero's body for a move by name (a line, a bolt, a cone, a ring, a
  zone); a body with no clip of that name stood still and nothing said so: a Mage had no 'line' or 'nova', a Rogue
  no 'line' or 'cone', a Warrior no 'line'. Each now borrows the nearest move it has (`MOVE_FALLBACK` in
  `src/render/rigged.js`), and the same test reads every hero model's file and checks it carries a clip for every
  kind of move, and a run (45 bodies). These are borrowed moves: skills with animations made for them are part of the
  rebuild below.
- **There and Back:** the phantom runs from where the Assassin began to wherever he is by then (not to where the
  dash ended), cutting and stunning everything between. Step aside after the dash and it sweeps a new line.
- **F holds a skill.** The bar is Q W E R / A S D F / Z X C V with the subclass's three on D, F and Z; the "use"
  place is gone (right-click talks, trades and reads, as it always did; prompts say so). X and C are places kept.
  Saved key layouts go back to the defaults once.
- **Opening page:** no words on the chosen path. Its card grows, its painting brightens while the other two dim, a
  band of light crosses it, a gold marker sits on it and its name turns gold on a gold-ruled plate.
- **Quest sounds** (progress, ready, handed in) are half as loud.
- Still to come from the same message: "Every skill still needs to be better. More creative. Study all league skills
  first ... Use that knowledge to rebuild all the skills." That study and the rebuild plan are
  `docs/design/skills-4-league-study.md` (next).

### Rooms for the Deep's five (1.41)

The five Primordials now wait alone in a room at the bottom of their Depth, through a door in the middle of its map
(1.38 did this for nine bosses; rule: Ko Ko, "bosses to have their own boss room without trash mobs interrupting"):
the Cinder **Where the Fever Ends** (the Ashen Deep), the Undertow **Beneath the Court** (the Drowned Court), the
Rootmother at **The Taproot** (the Undergrowth), the Choir in **The Third Row** (the Glass Choir), the Stillness in
**What Is Left** (the Quiet). Each room is at its map's Depth: the same Ember asked, level 100, tier V, a hundred
bars, Kindling, the story's kills counted as before (checked). A wish that asks for one says where: "Beneath the
Court (through The Drowned Court, Depth VII, by the Waygate)". Fourteen of the eighteen bosses that shared a map are
moved; Caelum's four Granted are left (they stand in an arena at the end of a road, and their maps carry Caelum's
own rules by name: next).

### Every subclass has two signature skills (1.40)

Four more mechanics, for the four subclasses that had one. Twenty-four now, and no bar has two of a kind (checked).

- **Turning Wind** (Windrunner, in place of Eye of the Storm): a wind 5 m round on a spot up to 13 m away, for
  4.5 seconds. Every enemy shot that enters it is turned back on whoever loosed it; enemies in it are cut and slowed.
- **Heartwood** (Grovekeeper, in place of Thornline): a sapling planted up to 12 m away. For 8 seconds, every
  second, it mends every hero within 6 m by 2.5% of their health and lashes every enemy there; its roots hold each
  enemy for 1.2 seconds, once. With Sap Gift she has two different ways to keep a friend up: a gift paid in her own
  health, and a place to stand.
- **Cinder Chain** (Pyromancer, in place of Flame Pillars): four cinders in a row. The first enemy to step on one
  sets it off, and each one that goes off lights the next; any left after 8 seconds go off by themselves.
- **Ley Tether** (Ley Mage, in place of Trine): the enemy nearest where you aim is bound to the enemy nearest it:
  both are struck, pulled into each other and held, and the ground bursts where they meet. One alone is held where
  it stands; a boss is not moved (the other is pulled to it).
- Indicators: arrows going round for the wind; the sapling's reach with the heroes it would mend ringed; each
  cinder's trigger and burst with the fuse between; the two enemies a tether would bind and where they would meet.
- `src/sim/signature.js` (`gyre`, `totem`, `mine`, `tether`), `test/signature.test.mjs` (88 checks), seen in a
  headless browser. Numbers parked.

### Four more mechanics: a carrying charge, a call that gathers, a blade that waits, a wyrm that follows (1.39)

Ko Ko, 9 December 2026: "Please complete the rest of the not built yet list, on top of making every skill much better
and unique." Twenty signature skills now; every subclass has at least one, and eight have two.

- **Red Road** (Berserker, in place of Blood Cross): charge 11 m; the first enemy you meet is carried in front of you
  and thrown down where you stop, stunned, with everything within 2.8 m struck too. Driven into the edge of the map
  it takes half as much again (the indicator's landing ring turns white when the charge would end on the edge). A
  boss cannot be carried: the charge ends on it.
- **Dawn's Call** (Bulwark, in place of Dawn Ring): a spot up to 11 m away; half a second later everything within
  6 m is struck and drawn to its middle, held for 0.8 seconds. A pack made into one target, for you or for a friend.
- **Waiting Blade** (Samurai, in place of Paired Crescents): throw a blade into the ground up to 12 m away. For
  4 seconds a second press takes you to it in one cut: everything between is struck in full and the ground round the
  blade bursts.
- **Circling Wyrm** (Sharpshooter, in place of Split Arrow): a small wyrm for the enemy nearest where you aim. For
  6 seconds it circles whatever you struck last, biting it and everything within 3 m twice a second, and flies to
  each new enemy you strike.
- Each with its own indicator (the charge's lane, whom it would carry and where it lands; inward arrows and who
  would be drawn in; the blade's spot and, faintly, the cut the second press will make; the wyrm's ring on its
  target). `src/sim/signature.js` (`carry`, `gather`, `anchor`, `hound`), `test/signature.test.mjs` (72 checks),
  seen in a headless browser. Numbers parked: each uses its slot's damage.
- Rule they rest on: sideways before upward (a new thing to do, not more power), and every attack readable.

### A room of its own for nine bosses (1.38)

Ko Ko, 9 December 2026: "I also want bosses to have their own boss room without trash mobs interrupting (make a new
room for them)."

- **Nine bosses that shared a map with other enemies now wait in a room of their own**, reached through a door that
  stands where the boss used to stand (the middle of its old map); the way out leads back to that door. Nothing else
  is in the room: no other enemies, no Wishthief, no world events. The rooms: the Warden in **The Barred Gate** (off
  Warden's Keep), the Mycelord in **The Quiet Garden** (Gloomcap Hollow), the Unmade in **The Cradle** (Starfall
  Sanctum), the Herald in **The Frozen Court** (Asterfell), the Walking Cairn at **The Top of the Fold** (Cairnfold
  Hills), the Circle's Keeper in **The Circle** (the North Watchtower), the Seneschal behind **The Closed Doors** (the
  Pale Keep), the Clockless in **The Held Second** (the Seam), Orison **Where the Floor Bows** (the Loosening).
- **The boss is exactly the boss it was**: the room has its old map's level, tier rules and strength; a road boss's
  health is still measured against the enemies of the map its room opens off; loot, respawn, Remnants (the altar is
  in the room), Nightmare hunts and party scaling are unchanged. It greets you as you walk in (1.37's lines).
- The old maps keep their layout to the stone (the middle stays clear for the door) and all their enemies.
- A boss's room is walked into: it is on no Waygate's list, the Waygate command refuses it, and the guiding line
  leads to the door (from Haven: the Waygate to the old map, then the door). Bounty jobs are never set in a room
  (and no longer in the older boss-only maps either, where there was nobody to kill for them). Sister Odile waits
  beside the door in the Hollow.
- `src/sim/maps.js`, `LAIRS` (old map -> room; `lair`, `lairBoss` on the old map, `lairOf` on the room, `door` on
  the portal). A room looks like the map it opens off (`render/biomes.js`).
- Checked: `test/guide.test.mjs` (walk in, walk out to the door and not back in; the guide's route; the Waygate
  refusing), `test/sim.test.mjs` (the three road bosses alone in their rooms; loot; health against the old map's
  enemies on every tier), `test/shards.test.mjs` (on the server two heroes walk in and the boss grows for the party),
  and seen in a headless browser (the door on the Keep; the Warden alone in the Barred Gate, greeting).
- *Still sharing their maps:* the Deep's five (the Cinder, the Undertow, the Rootmother, the Choir, the Stillness)
  and Caelum's four Granted, whose maps have rules of their own (Depths; the hundred-bar fights at the end of a
  road). They are next.

### Recorded music everywhere, bosses that speak, a guide that never leaves you (1.37)

Ko Ko, 9 December 2026: "New menu music is good and can be kept. Game music throughout the game should follow this
quality, current ones do not cut it (without licensing issues). the current code generated music is not good enough";
"Have unique boss speech before or during most/ every boss fight in the game to make the fight feel alive"; "at all
times, players should have a guiding line to tell them what they can do next (focusing on main quest), unless they
disable the guiding lines through an option (ensure there is a easy way for players to toggle off)".

- **Every map and every boss fight plays a recording** (`src/music/recorded.js`, `assets/music`): 25 more pieces by
  Scott Buckley, the composer of the opening page's 'Chronicle', all released under CC BY 4.0, so the game sounds like
  one game. A few minutes of each, faded at both ends, levelled to one another by measurement. One piece fades out as
  the next fades in; a boss fight brings its own. They stream when wanted (nothing is added to the first load; 71 MB
  in all on the site). Every song the game can choose has a recording (checked); if a file fails to load, the old
  tune plays. Credits: the credits screen names every piece; ASSETS.md has each one's page, part and licence.
  *I cannot hear audio: the pieces were chosen from the composer's own descriptions and cut by measured loudness.
  Which piece plays where is one table (`RECORDED`), easy to change.*
- **Nothing a boss said was ever shown.** The lines have been in the game since 0.44, but the event that carried
  them overwrote its own name (its `type` field was the boss's kind), so the screen never received one. Fixed: and
  what a boss says now appears under its health bar, its name above the line, as well as over its head.
- **Every boss greets you before the fight and speaks again at 60% of its health**, in its own voice: 28 greetings
  and 27 mid-fight lines, and a low-health and a last line for the three that had none (Omnividens, the Walking
  Cairn, the Unbound Warlord). Bosses that do not talk (the Ash Mother, What Looks Back, the Clockless, Orison, the
  Weight, the Cairn) are told instead of quoted. With the lines already written, each boss has 7 to 12 things to say.
- **The guiding line is never absent.** With no quest to walk to (waiting for a level, or already on the right map),
  it leads to the nearest enemy to fight, and where nothing is left, to the way on. A switch under the minimap says
  where the line leads ("Guide · The Road Out") and turns the lines off or on with one click; Options has the same
  setting ("Guiding line"). It is the browser's setting, so a rebirth does not touch it.
- Checked by `test/guide.test.mjs` (14 checks: the fallback, the music tables and files, the credits, the boss lines
  arriving as `bossLine`), and looked at in a headless browser (the Warden's greeting; the title, Haven, the Keep and
  the Warden's fight each playing their own piece).
- *Not in this release:* a room of its own for each boss (17 bosses share a map with other enemies; moving them
  touches quests, travel, tiers and the server's rooms, so it is its own release, next); Enlightenment; forms changing
  every skill; the Warrior paths' W and R.

### Four new mechanics, and a path's painting that stays up (1.36.3)

Ko Ko, 9 December 2026: "every skill has to be worthwhile especially unlocked skills"; "In menu, subclass portraits
should stick when click on to let players inspect better."

The Frostbinder and the Corsair had no signature skill. Each has two now, each a mechanic nobody else has
(`src/sim/signature.js`; rule: sideways before upward, a new thing to do before more power):

- **Rime Brand** (Frostbinder, in place of Frozen Cross): brands everything in a circle up to 13 m away for 6 seconds.
  Your next hit on a branded enemy shatters its brand: a burst 3.2 m round it, and everything caught is frozen for
  1.2 seconds. One burst does not set off the next brand, so a pack is a row of bursts to set off one by one.
- **Glacier** (Frostbinder, in place of Glacier Wall): a wall of ice 7 m wide slides 12 m away from you, carrying
  everything in front of it, and shatters where it stops (hit again, frozen 1.5 seconds). A boss is not moved.
- **Boarding Hook** (Corsair, in place of Broadside): a hook on a rope, 14 m. The first enemy caught is hauled to your
  feet, stunned. A boss is too heavy: the rope pulls you to it instead.
- **Chain Shot** (Corsair, in place of Powder Keg): the enemy struck and up to four within 6 m are chained together
  for 5 seconds, slowed: of whatever one takes, the others each take 35% too. If one dies the rest are dragged down.
- Each has its own indicator: the brand shows whom it would mark and how far the nearest one's brand would burst;
  the wall shows where it rises, whom it would carry and where it shatters; the hook's arrows point the way the rope
  will haul (to you, or you to a boss); the chain shows whom it would bind. A brand is a turning snowflake under its
  bearer and a chain is drawn from enemy to enemy, on a server too (three new values sent with each enemy).
- **On the opening page a click on a path keeps its painting up** (and shows its whole description) until you click
  it again or choose another class; pointing at another path still looks at it and returns to the one kept.
- Checked by `test/signature.test.mjs` (55 checks) and seen in a headless browser. Numbers are parked, as Ko Ko said:
  the four use their slot's damage like the rest.

### A real dragon, and a kick that truly throws (1.36.2)

Ko Ko, 9 December 2026: "sharpshooter's passive dragon needs a real model rather than being made of simple shapes";
"Send off needs to actually send the enemy flying back and damaging collided units along the way."

- **The Sharpshooter's guard dragon is a model** (`assets/models/p_guard_dragon.glb`, made with Tripo): a small golden
  dragon reared in an S, flying the same circle, turned the way it flies, rising and dipping, and darting at whoever
  struck her. The dragon drawn from shapes in 1.35.2 is what flies until the model has loaded.
- **Send Off throws the enemy as a body**: it flies its 9 m step by step (24 m a second), and every enemy it crashes
  into is struck and thrown down when it reaches them, not before; each crash hurts the one flying a quarter as much
  again; it stops at the end of its flight or against a wall. A boss still stands its ground (the blow goes down the
  lane). Checked: it flies its 9 m; the one behind is untouched until it arrives; the crash hurts both.
- The bar is a little smaller on screens under 820 px high, so the hints above it stay off the hero.
- *Not done yet, from the same hour:* skills for the two open places on the bar (F is "use" and C is kept, with the
  subclass's three on D, Z, X); the forms changing every skill, not only Q W E R; a guiding line at all times with an
  easy switch; the Warrior paths' W and R too alike. They are next, in `docs/design/skills-3.md`.

### Recorded music and sounds, a bar that reads as the keyboard, a shield that cuts on its way home (1.36.1)

Ko Ko, 9 December 2026, 03:06 to 03:13: "The main page music has not changed, I think this current one sounds a
little buggy and not pleasant"; "the sound effects of selecting a class also should be different ... currently too
blocky"; "please also organize the skill hud better. qwer asdf zxcv gh t should be grouped together and make it easy
for players to remember"; "the returning skills such as bulwark's z skill needs to deal damage to enemies it hit on
its way back (that's the point of the returning)". (Free recordings were approved at 02:16: "you have my approval to
download and credit".)

- **The opening page plays a recording**: 'Chronicle' by Scott Buckley (CC BY 4.0), from 0:56 to 3:50 of the piece
  (its first minute is almost silent: measured, since it cannot be heard from here), faded in and out and looped. It
  follows the music volume and the mute; if the file is missing the old tune plays. Credited on the page itself, in
  the credits and in ASSETS.md.
- **Picking a class is recorded sound**: a blade drawn (Warrior), a bow bent and an arrow home (Archer), two knives
  (Rogue), a book opened and its pages (Mage); buttons are a small latch. From Kenney's RPG Audio (CC0), played
  through `Sfx.clip`. The made-up tones remain only until a browser has loaded the recordings.
- **How they are fetched:** `.github/workflows/audio.yml` reads `tools/audio/sources.json` (who, licence, where from),
  downloads on GitHub's machine, converts to mp3 and commits to the `tripo-models` branch under `audio/<run>/`.
  Also fetched and not used yet (there for the maps): 'World of Magic' (Scott Buckley); 'Virtutes Instrumenti',
  'Enchanted Valley', 'Arcadia', 'Ossuary 6 - Air' (Kevin MacLeod, CC BY 4.0).
- **The bar reads as the keyboard does**: Q W E R, A S D F, Z X C V in three rows set as the keys are, T beside them,
  then Passive (three, nothing to press) and Mastery (G H) in boxes of their own. Every one of those keys has its
  place: F is "use" and lights when something is in reach; V is Dimension Step and lights when ready; C is kept for
  the subclass's next skill. For that, **the subclass's three are on D, Z and X** (they were Z X C), and keys saved
  under an older layout go back to the defaults once.
- **Shield Toss strikes what is in its way home** (everyone once, those it struck going out included), with a check.
- *Honest notes.* The music was chosen by its composer's description and its measured loudness, not by ear: say if
  it is wrong and another is one line to change (`assets/music/title.mp3`). Only the opening page has a recording;
  every map still plays the sampled tunes. C on the bar is empty. Two sound packs did not download (Kenney's
  Interface and Impact sounds: the page's link was not found).

### Twelve skills with a mechanic of their own, and indicators that say what they will do (1.36)

Ko Ko, 9 December 2026: "now the skills are not unique enough. More variations in skills will be good, with different
indicators (add details to indicators like league skills)", with a list of ideas to draw on, not to copy. Looked at
in a browser first: of twelve of the Z X C skills cast, most showed a faint line or ring. Plan and what is next:
`docs/design/skills-3.md`.

- **Twelve of the subclasses' Z X C skills are replaced, each by a mechanic no other skill has** (`src/sim/signature.js`):
  the Berserker **kicks one enemy through the rest** (Send Off); the Bulwark's **shield leaps from foe to foe and flies
  home** (Shield Toss); the Samurai cuts through a line and **the wound opens when the blade is sheathed**; the
  Sharpshooter's arrow **falls from the sky a second later, double in the bullseye** (Skyfall); the Windrunner lays
  **a lane of wind that carries enemies along it** (Crosswind); the Grovekeeper **gives an ally her own health,
  doubled** (Sap Gift); the Assassin dashes and **her phantom follows, stunning** (There and Back), and marks **an X
  that executes, ready again on a kill** (Death's Cross); the Shadowdancer throws **blades that hang in the air and
  come home** and **a crescent that flies on a curve** (Moon Arc); the Pyromancer rolls **a wheel of fire she can
  burst with a second press** (Sun Wheel); the Ley Mage **sinks under the ground, untouchable and fast, and breaks it
  open** (Ley Walk).
- **Each has an indicator of its own, made of parts** (hold the key; `sigParts` in `src/ui/aim.js`): lanes with edges,
  rings, discs and arrows that show what will happen. The kick's shows whom it will take and where they will fly;
  the X rings whoever would die to it; the shield's shows whom it strikes first and how far it can leap from there;
  the phantom's shows where the phantom starts; Skyfall's shows the bullseye; Moon Arc's shows the curve it will fly.
- **A skill waiting for a second press glows** on the bar (the wheel, the walk).
- Each has effects of its own and something of its own in the air (a crescent, spinning blades, a shield, a burning
  wheel, a lane of wind), a telegraph where it lands later (the X and the arrow have a ring that closes as the blow
  comes), and the sounds nearest to it.
- Checked: `test/signature.test.mjs` (35 checks: the kicked enemy flies and those behind are struck; the shield
  strikes three, each weaker, and comes home; most of the Sheathed Cut lands after; double in the bullseye and nothing
  outside; the phantom stuns; the X kills the low and is ready again; the blades cut harder coming home; the crescent
  bows round the straight line; a second press bursts the wheel where it is; nothing touches the walker); the kit
  contract; looked at in a browser, indicator and effect, all twelve.
- *Honest notes.* The Frostbinder and the Corsair have none yet; 24 of the 36 Z X C skills and the class skills are
  still shapes. The bodies borrow the nearest existing move. Eight are renamed and keep the old skill's icon. Their
  damage is the old skill's (numbers are parked, as Ko Ko said). Online, the glow for a second press does not show
  yet (the press itself works). Sap Gift's heal has no automated check (it needs a second hero).

### Nothing cut off on the opening page (1.35.4)

Ko Ko, 9 December 2026: "happening now and ley mage text is cut off (keep shorter or have a dedicated pop-up). UI is
better, can still be much better. word may be hard to read."

- **"Happening now" is three short headlines** that fit, and the whole of it opens in a window of its own (click it,
  or Enter; Esc closes).
- **The three paths have room for their names** (three pictures, not four; point at one to see it large, move away and
  the class is back).
- **Easier to read:** the small text is a size larger, brighter and a weight heavier, and the page is darker at its
  sides, under the words.
- A check in a real browser at seven sizes, signed in and out, that no text is clipped and nothing leaves the window.
- Over the shoulder, the book's three skills are on **5, 6 and 7** (they had no keys there).
- The fit of 1.35.1 is redone on the middle of five fights each (see its corrected table).

### The road's bosses grown to match (1.35.3)

Since 1.32 every hero has gained three class skills, three skills of the book and three passives, and the road's
bosses were still sized for a hero without them. Measured for an average player who presses the whole bar, against
the same hero with none of it (`AVG=1 node test/bench-dps.mjs` against `BOOK=0 PASSIVES=0`, the middle subclass):

| Hero | deals now |
|---|---|
| Level 20, Uncommon | 1.13 times |
| Level 40, Rare | 1.27 times |
| Level 70, Epic | 1.29 times |
| Level 100, Epic | 1.44 times |
| Level 100, Mythic | 1.47 times |
| Level 100, Immortal (+0, +5, +10) | 1.37, 1.38, 1.36 times |

- **A road boss's size (`ROAD_BOSS_CAP`, what the stage's expected hero deals in 45 seconds) is raised by exactly
  those ratios**: by level on World Tier I, then tier by tier. A fight is as long as it was for a hero who uses what
  they have learnt; nobody's hero is lowered. Standing and hitting with Q W E R only (`node test/boss-ttk.mjs`), the
  three road bosses now take 37 to 86 seconds; with the whole bar, about a fifth less.
- **The Combat Power each quest boss asks for is worked out again** (`node test/boss-cp.mjs --write`; its hero presses
  the whole bar now, as the damage bench does). The road's bosses ask a little more on the higher tiers (1.1 to 1.3
  times); the Deep, the Sky and Lacuna ask about a fifth less, because those bosses are as they were and heroes are
  stronger.
- *Honest notes.* Only the road's bosses are resized. Everything else (the road's ordinary enemies, the Deep, the
  Sky, Lacuna, Nightmare bosses) falls a quarter to a third faster than a week ago: growth a player can feel, and one
  for Ko Ko to say if the endgame should follow. A player who never presses Z X C or A S fights the road's bosses
  about a fifth longer than before.

### The opening page takes its light from the painting; a dragon that looks like one (1.35.2)

Ko Ko, 9 December 2026, on 1.35's page: "the main page UI still looks awkward. The background does not fit the
character portraits, words and buttons do not seem right ... Players may also not realise they can select a class".

- **The painting is the page.** The chosen portrait stands in the middle at the window's full height with no frame,
  its edges melting into its own colours: the same picture, blurred and dark, is the backdrop (`#title-bg`), so the
  Mage's page is blue, the Pyromancer's ember, the Rogue's moonlit. It crossfades as you choose.
- **The choice is asked as a question.** "Who will you be?", then a line saying there are four classes, a hero of your
  own in each, and that you can come back and play the others. Each class is a row with its face, name, role and
  **the hero you have there** ("Level 63", or "New hero"). As the page opens the four rows light up once, one after
  another. Arrows beside the portrait and the arrow keys step through the classes.
- **Choose, then play: the button is under the choice** and names it ("Play as Mage, level 63", "Begin as an Archer").
  One gold button; everything else is a plain link. The news, your name in Haven, who is signed in and the small
  links sit at the lower left. Fewer words; no capital-letter labels; "Start fresh" is a quiet link that turns red
  when you reach for it. (The gold button's flourishes no longer run over its words.)
- Measured at 1280x720, 1366x768, 1536x864, 1920x1080, 2560x1300, 1280x620 and 1100x640, signed in and out: nothing
  scrolls and nothing sticks out of the window.
- **The Sharpshooter's dragon guard is drawn as a dragon** (`Renderer.guardDragon`): one tapering body that bends
  through the air after its head (the same length at any frame rate), fins down its back, a horned head with a jaw and
  eyes, wings that beat. It was a string of fourteen beads.
- **And it bites back.** When it takes a blow for her it darts at whoever struck: 250% of her attack damage and a
  Wyrmmark (`DRAGON_GUARD.bite`). Her text explains the guard now (it never did). *Why not "more damage while it is
  up", as suggested:* on the boss bench she is already the strongest subclass at level 75 and in Eternals (1.35.1's
  notes), so a standing bonus would widen that; this answers a blow instead, and its mark is a third of the way to
  her own dragon. `test/book.test.mjs` checks it (the blow taken whole, the bite and the mark, once, and nobody to
  bite when a trap struck).
- *Not done:* the music and the sounds ("could be much better"): that needs a direction from Ko Ko first (asked).

### Every button worth pressing, for every subclass alike (1.35.1)

The benches pressed only Q W E R. With the whole bar pressed (`test/bench-dps.mjs` now does; `BOOK=0` for the old
way), an average player's damage on a boss moved by anything from **0.41 times to 6.6 times**, depending on the
subclass and the gear. Three causes, each fixed at its root; nobody is lowered below where they stood on Q W E R.

- **A class skill used up the next-ability bonus.** Ambush gives the next ability +120%, Steady Breath +60% and a sure
  crit. A Flying Dagger (3 s cooldown) thrown in between took the bonus meant for Requiem: pressing the new skills
  cost a top-geared Assassin 59% of her damage. Now only the kit's own four take that bonus; a class skill, a skill of
  the book or a mastery (which casts itself) neither takes it nor uses it up.
- **A class skill's slow switched on Guardbreaker.** The Eternal passive pays 50 to 80% more on a stunned or slowed
  enemy. Rising Cut, Groundbreaker, Pinning Shot, Scatter Shot and Frost Ring all slow, so every Warrior, Archer and
  Mage had it always on, and the three Rogue paths never: in the bench's Eternal gear a Berserker dealt 4.1 times what
  he did without Rising Cut, a Samurai 6.6 times. Those slows are light ones now (`World.lightSlow`): they still hold
  an enemy back, and Guardbreaker does not count them (its text says so). Any other slow laid over one counts in full.
- **The same skill was worth six times as much to one subclass as to another.** Class power exists to even out twelve
  different kits (0.37 for a Corsair to 2.2 for a Bulwark on the road; up to 27.9 in Eternals), and it multiplied the
  class skills and the book too. They take a power of their own now (`BOOK_POWER`, `src/sim/balance.js`), fitted by
  `node test/book-fit.mjs` so that **pressing the whole bar is worth a fifth more than Q W E R alone, for every
  subclass**, at five rungs of gear:

  | Whole bar against Q W E R | before | now (the middle of five fights) |
  |---|---|---|
  | Level 40, Rare | 0.96 to 1.57 | 1.19 to 1.21 (the Sharpshooter 1.88: below) |
  | Level 75, Epic | 0.95 to 1.49 | 1.19 to 1.22 |
  | Level 100, Epic | (not measured) | 1.20 to 1.22 |
  | Level 100, Immortals +10 | 0.41 to 1.61 | 1.17 to 1.21 |
  | Five level 30 Eternals | 0.81 to 6.63 | 1.18 to 1.20 (the Sharpshooter 1.02) |

  *Corrected in 1.35.4.* The first table was fitted on one fight for each subclass and read "1.20 for all"; measured
  over five fights it was 0.81 to 1.61. It is fitted on the middle of five now (`SEEDS=5`), which is what the figures
  above are. At stages the fit never saw (level 55 and 88, level 100 in Mythic, Immortals +0 and +5) the one-fight
  reading was 1.00 to 1.48.
- `test/book.test.mjs` checks all three (a dagger after Ambush leaves the bonus; Rising Cut's slow is light and another
  slow over it is not; a hit from Z is scaled by the book's power and one from Q by the kit's; the power never jumps
  with a few points of haste).
- *Honest notes.*
  - The bench is one fight of a minute with one roll of the dice. For the Sharpshooter at level 25 to 40 that roll
    decides everything: in the Q W E R run her one aimed shot in five that goes wide was the Deadeye after Steady
    Breath, her dragon woke half a minute late, and so "the whole bar" reads 2.2 times better there. No power can fit
    luck; she has the middle of the others. The bench should average several fights; it does not yet.
  - It measures one boss. The class skills and the book are mostly area skills, so on packs their worth differs from
    subclass to subclass more than this shows.
  - **Found on the way, older than tonight, not changed:** with Q W E R alone (the bench as it has been since 1.16.24)
    the subclasses are not even everywhere. The Sharpshooter deals 2.8 times the middle at level 75 and 3.8 times in
    Eternals; the Shadowdancer 11 times at level 100 in Immortals +10; the Berserker 3.1 times there. The same figures
    come out of the 1.32.0 release. Evening them means lowering three or raising nine, with the bosses to follow:
    Ko Ko's call.
  - Enemies are not re-fitted: with the passives (about +14%) and the whole bar (+20%) a hero past level 72 deals about
    1.37 times what the road's bosses were sized for; at level 40, about 1.27 times.

### One screen to open on, a full bar, and masteries that mind themselves (1.35)

Ko Ko, 9 December 2026: "The game opening page has a scroll, which looks weird. the character portraits should also be
the main focus of the page. Main page UI needs improvement. Mastery skill can be moved to be separate from the main
skill (G, H). Make mastery skills passives or toggle so they are not needed to be pressed often, let players focus on
their class"; then "need 3 more skills each sub-class (can be passives if hard to think of) to make the UI complete"
and "make sure the mastery skills are separate from the normal skills".

- **The opening page is one screen, with nothing to scroll.** The chosen class's portrait stands in the middle at the
  full height of the window; on its left the name and the way in, on its right the choice: each class by its face,
  name and role, then its three paths (hover one and the big portrait becomes it), then "Happening now" (one line
  each; the whole of it on hover, over the page instead of pushing it down). The controls are a window now (the
  **Controls** button; Esc, the cross or a click outside closes it). Measured at 1280x720, 1366x768, 1536x864,
  1920x1080, 2560x1080 and 1280x620, signed in and out: the page never scrolls. A narrow window (under 1040 px wide)
  or a very short one (under 520 px) falls back to the old stacked page, which may scroll.
- The centrepiece is drawn from the full painting (1024x1536, `assets/portraits/class/large/`; the small one shows
  until it has loaded), so it stays sharp on a 1080p or 1440p screen. No new generation: exported from the originals.
- **Three passives of its own for every subclass**, from levels 32, 52 and 72 (`PASSIVE_SLOTS`, `src/sim/skillbook.js`):
  always on, nothing to press. They fill the bar: Q W E R and two passives above; A S, Z X C and the third below; T
  beside them. Five kinds, each with one picture so a glance tells you what it is: harder hits (6%), a harder last
  page (8%), critical damage (+20%), haste (+10), attack speed (+10%). Names are the subclass's own (the Samurai's
  Stillness, Flowing Water, One Cut).
- **Masteries stand apart, on G and H**, in a box of their own beside the bar with "Mastery" over it. D and F are free.
  **F** now uses whatever is nearby (talk, trade, read): G was that key. (G still does it while no mastery is on it.)
- **A mastery casts itself.** One that is ready goes off at the nearest enemy in its reach (`World.masteryCast`); its
  key switches that off and on (an AUTO tag shows which; a line in the feed says so). It fires from you without
  taking your hands: no turn, no pause, no break in your combo, and your hero plays no cast of their own. *Why that
  matters:* the first version stopped a walking hero for 7 to 12 frames at every cast (measured); that is exactly the
  kind of thing that makes combat feel worse, so it does not ship.
- **Three masteries are still yours to cast**, because they move you (the Assassin's: Shadow Lunge, Shadow Shot,
  Blink Strike). A hero is never thrown behind an enemy unasked. Their tooltip says so. *A choice for Ko Ko:* they
  could become passives like most of the others (24 of the 36 masteries already are; 9 cast themselves; these 3 are by hand).
- The Windrunner's blurb says "he" (he has been a man since 1.33).
- Checked: `test/book.test.mjs` (every subclass has three skills and three passives with six different names; a
  passive is nothing before its level and 6% after; a mastery casts itself at an enemy in reach, waits when switched
  off, and one that moves you never does), the key tests, the kit contract (it presses the masteries itself, so what
  one cast does is still measured), and the page measured in a real browser at six sizes.
- *Honest notes.* The passives add power for every subclass alike (6% to 14% more damage by level 72, and crit damage, haste or
  attack speed besides), and the enemies have not been re-fitted to it yet: the "subclass against no subclass"
  bound in the tests went from 4x to 4.5x for that reason (the Samurai reads 4.3x). The passives are plain numbers:
  ones with their own mechanics belong to the skill book's later pages. Their five icons are painted (run 48109288343, 25
  Tripo credits): one picture for each kind, shared by every subclass.

### The skill book, first pages: three more skills for every subclass (1.34)

Ko Ko, 8 December 2026: "More variations of attacks will be good, with unique shapes and animations ... More skills
and skill slots needed." Plan: `docs/design/skill-book.md`. These are its first pages, for all twelve subclasses at
once so nobody waits.

- **Three more skills of your subclass's own, on Z, X and C**, from levels 26, 46 and 66 (they sit beside the lower
  row on the bar, locked, from the day you choose a path). They take no skill points: the first grows with Q's rank,
  the second with the stronger skill's, the third with the ultimate's.
- **Every one is a different shape**, made of lines, cones, rings and bolts the engine strikes with one after another
  (`type: 'shape'`, `World.shapePart`, data in `src/sim/skillbook.js`): the Berserker's Blood Cross, the Bulwark's
  Pillars of Dawn (three in a row), the Samurai's Falling Petals (five round one), the Sharpshooter's Split Arrow and
  Dragon's Tooth, the Windrunner's Eye of the Storm (calm in the middle), the Grovekeeper's Antlers, the Assassin's
  Black Blossom (three rings opening), the Shadowdancer's Eight Directions, the Corsair's Broadside (three abreast)
  and Powder Keg (a fuse), the Pyromancer's Sun Wheel, the Frostbinder's Frozen Cross and Glacier Wall, the Ley
  Mage's Trine (a triangle) and Convergence (rings closing). The Warrior's paths play their own sword moves for them.
- C is a skill's key once that page opens (Tab and I open the inventory, as always); the Echo Ring's push-on key is
  2 by default (it was X).
- Checked: the kit contract casts all 36 at a target and requires the damage their numbers promise (it caught two
  shapes with a blind spot straight ahead, fixed); the skills bot presses all of them in a real browser with no
  errors (194 skills in all now); looked at in play.
- *Honest notes.* They add damage for every subclass alike (the same sizes and cooldowns); the benches do not press
  them yet, so the class power tables are as they were. Over the shoulder they have no keys yet. The engine's own
  effects draw them (a line, a ring, a cone, a bolt): effects made for each are still to come.
- **Two models again, so no two paths look alike:** the Assassin wears his hood (he was the Rogue's twin), and the
  Grovekeeper is the dark-haired woman of her portrait (three of the Archer's four were red-haired).

### Every mastery carries a passive (1.33.2)

- Ko Ko: "Ensure all mastery skills have percentage damage increase passives." Every mastery (a skill borrowed from
  another class's subclass, on D or F) now says and does this besides its own effect: *Passive while slotted: every
  hit you deal is 12% harder.* Two masteries, twice. (The four placeholder masteries were already a 50% passive and
  nothing else.) `MASTERY_PASSIVE` in `src/sim/borrowed.js`; checked for all 36 by `test/mastery.test.mjs`, and in
  play: the same blow with and without one slotted.

### Standing straight, blades where they belong, and the way on from a waystone (1.33.1)

Ko Ko, 8 December 2026: "the swords are resting incorrectly when walking. The sheath for rogue is incorrect ... Check
that every walk and run animation looks natural ... No inefficiencies like hunching while running ... The dotted line
guides do not help after bringing the players to the waystone."

- **The waystone says where to go.** When the trail ends on a waystone or the Waygate, its label reads "Waystone ·
  your quest: travel to Haven", and the travel window opens with one gold button on top: "Your quest leads to
  Haven · click to travel there now". *(Nobody lost; checked in a browser: the label, the button, and the click.)*
- **Upright.** Walking, every hero leaned back from the hips; running, they bent far over (the gaits were copied from
  other bodies). Each frame the lean of the upper body, hips to neck, is measured and turned at the waist to a
  walker's (a few degrees forward) or a runner's (about eleven): for every hero model, old and new, at once
  (`runLean`, `walkLean` in `src/render/rigged.js`). Looked at for all sixteen, walking and running, from the side.
- **The sword lies along the back** when it is put away (it stood out behind like a tail), for the Warrior and his
  three paths and their forms.
- **A rogue's blades are crossed at the small of the back**, hilts out to each side, in their sheaths. At the hips
  they either sat inside the grown thighs or hung out in the air. The Corsair's long cutlass rides a little higher.
- The body checker passes on every hero model with these (`tools/bodycheck`); three momentary grazes while a weapon
  is being put away are written down with their reasons.
- **The Rogue line walks and runs as a person does.** Their own walk lifted the knee to the hip and their run was a
  low crouch (clips made for the old ninja). The five grown models (the Rogue, the Assassin, the Shadowdancer, the
  Corsair and her form) take the Archer's walk and run, copied on; the older rogue models keep theirs.
- **Hooked blades hang bare.** The Assassin's daggers are hooked like sickles: a straight scabbard was drawn where no
  blade was. They hang at his back without one, hooks in the plane of his back. Every other weapon was looked at put
  away, from the side and from behind (swords and the katana across the back, bows slung, staves across the back).

### Skills under your fingers (1.33)

Ko Ko, 8 December 2026: "the skills are not right, just 2 smaller skills with inconvenient key binds. Lower cooldown
skills should be on the resting buttons for the fingers (q w e r), higher cd skills can be played around the resting
keys, move the shortcuts like emote and talents if they are in the way of the skills, I plan to have many skills
(think maplestory)." He chose this layout from two drawn for him:

```
[Q][W][E][R]   quick skills (back within 6 seconds)          [T] the ultimate
[A][S][D][F]   stronger skills (8 to 20 seconds)
[Z][X][C]      kept for the skills to come      [V] Dimension Step   [1] potion   [Space] parry
```

- **The keys.** Q is the kit's first skill as before; W is the quick class skill (Lunge, Snap Shot, Flying Dagger,
  Spark Lance); E is the dash as before; R is a new quick skill (below). A and S are the two stronger ones (what was
  on W, and the big class skill); D and F are the borrowed skills as before; T is the ultimate (what was on R). The
  bar shows them in two rows, as the keys lie.
- **A fourth quick skill for every class, from level 15:** the Warrior's Rising Cut, the Archer's Pinning Shot, the
  Rogue's Whirl of Blades, the Mage's Flame Fan (5 to 5.5 seconds; each grows with the dash's rank). So there is a
  skill to earn at levels 1, 2, 3, 6, 10, 15, 20 (the subclass) and 30. *(Sideways before upward: a skill before more
  power.)*
- **Every skill's key can be changed** in the pause menu (Skill keys): click a skill, press a key. A key another
  skill is on trades places with it; keys the game needs (Space, Esc, Tab, 1, V and the windows' keys) are refused
  with a reason. *(So a default that does not suit a hand costs one click.)*
- **What moved out of the way:** attack-move is Shift + click only (A is a skill); stop is on the ` key (S is a
  skill); Talents open on L (T is the ultimate). A key freed in the menu does its old job again.
- **Text follows the keys.** Skill, talent and augment text written as "Press W again" or "Your R" names the key the
  skill is on now. Ranking up is Shift or Alt with the skill's own key, and its + button sits on the skill's corner.
- Over the shoulder (W A S D walks there) the keys are as they were, with the new skill on 4.
- Checked by `test/skillkeys.test.mjs` (the layout, the cooldown bands of what sits on each row, the new skills, the
  menu's rebinding, the text) and in a browser (every key casts its skill; the menu trades and refuses).
- **The portraits, painted again.** Ko Ko: the first set "look too AI", and he liked the Assassin's and the
  Shadowdancer's. Those two were in action, in low light, looking at their target; the rest stood and smiled at the
  viewer. The other fourteen are repainted in the same manner. The heroes are adults now (his decision), and the
  subclasses keep the mixed set of men and women he liked; the models are being rebuilt to follow the portraits,
  each from a T-pose drawing made from its portrait. *(Until a model is rebuilt, its portrait runs ahead of it.)*
- **The heroes are adults, and look like their portraits.** Twelve models are rebuilt (the Warrior, Archer, Rogue and Mage;
  the Berserker, Bulwark, Samurai, Windrunner, Assassin, Shadowdancer, Corsair and Frostbinder), each from a T-pose
  drawing made from its portrait, with its class's moves copied across; they stand as tall as the heroes did before
  1.0. The Bulwark, Shadowdancer and Corsair are women and the Windrunner and Frostbinder men, as painted. The
  Sharpshooter, Grovekeeper, Pyromancer and Ley Mage keep their models (their portraits follow them). The Rogue before his path is rebuilt the same way. *Still young, to be
  remade:* the transformed forms. The Assassin's and
  Shadowdancer's earned "Unmasked" look still shows the 1.19 man.
- **The ten transformed forms are grown too, and are the same person transformed** (Ko Ko: "yes please rework the
  transformed forms"). Each was drawn from its subclass's own T-pose drawing (the Berserker with horns and ember
  cracks, the Dawnwarden in white-gold plate, the sword saint in white, the dragon-sworn Sharpshooter, the storm
  spirit, the Umbral under her hood, the spirit captain, the Phoenix, the ice sword-dancer, the ley spirit), then
  built and given the old form's moves. The Reaper (the Assassin's) and the Grovekeeper's spirit keep their models.
- **Checked by machine, model by model** (Ko Ko: "make sure all the skills have no bugs ... check each animation
  carefully"): `tools/bodycheck` plays every move of the 22 new models and measures anything passing through a body
  (found and fixed: the Rogue line's sheathed blades sat in the grown thighs, so they hang further out; the spirit
  captain's hang outside her coat; four brief grazes are written down in its `known.json` with their reasons: the
  Mage's staff and the Dawnwarden's sword for a fifth of a second while being put away, the Phoenix's staff on her
  robe's skirt as she runs). `tools/animcheck` checks every clip (found and fixed: the Bulwark's and the storm
  spirit's legs crossed in the walk; still flagged, to look at by eye: eight of the new models' walks may glide a
  little, and the library's sitting and lying clips sink a foot as they do on older models). `tools/playtest/skills.py`
  presses every skill of every class, subclass and form in a real browser, now the class skills too: 158 skills, no
  errors.
- **The Eternal is an aura, a trail and gold on every blow; its own models are gone.** Ko Ko: "we can remove the
  special model (too many variations to make not worth it) for eternal gear, and instead just have a special aura,
  trail and attack particles." Wearing the Eternal already left the hero's look alone and drew a trail (1.19); now a
  ring of white-gold light breathes under the hero with lights rising through it, every skill is marked (rings and
  sparks on the kit's four, the ultimate's the biggest; a breath of gold on the quick class skills: this mark had
  been dead since 1.19, when it was tied to a model no one wore), and every hit throws a few gold sparks. Friends see
  yours. The four Eternal models are in the archive.
- **The keep's newest recruits are young adventurers.** Ko Ko: "I still want to use the teen models as maybe heroes in
  wishkeep or enemies/ filler npcs that look like young adventurers (please make sure they don't overlap too much)."
  The four heroes of 1.0 are now the look of a Common recruit of the class and gender each was made as (a boy with a
  sword, a girl with a bow, a boy with knives, a girl with a staff). A recruit of the other gender, or of any higher
  rarity, wears the keep's colours as before, so a garrison is never all young faces, and no player's hero looks
  like one. The young Berserker, Bulwark and Samurai stay in the archive for now (candidates for a band of young
  adventurers on the road: a story beat, Ko Ko's to place).
- **Five portraits again, in poses of their own** (Ko Ko: "all 4 archers look the same"): the Sharpshooter, the
  Windrunner, the Grovekeeper, the Rogue and the Ley Mage.
- **Why a path may change your face** (Ko Ko: "we will need to justify in the story why the subclass have different
  genders"; the reason is his to approve and he did). Before you choose, each instructor has you look down Haven's
  well: the water shows a traveller who they would be on each road. Most see themselves, older. You see three
  strangers, and walk out as the one you pick. Nobody says why. *(I first proposed the Telling Glass; it stands in
  Lacuna, a world the hero has not reached at level 20, so the well by the instructor does the same work without
  giving that away.)*
- *Still to come, by Ko Ko's direction:* a skill book for each subclass (about sixteen skills and passives to unlock),
  with the borrowed skills turning into passives and toggles. This step is the keys and the bar they will sit on.

### Trails you can see, shorter ways home, more to do on the road (1.32.1)

- **The quest trail shows on pale ground.** Each light of the dotted trail is a little bigger and brighter and sits on
  a dark disc, so it reads on Lacuna's pale tiles as well as on grass. *(Ko Ko: "become hard to notice in lacuna
  tiles". Nobody lost.)*
- **A hand-in can lead to a waystone.** When the giver is in town and a waystone is the shorter way there, the trail
  leads to the waystone. When walking is as short, it still leads by the road, so the maps get walked.
  *(Ko Ko: "sometimes the guide doesn't suggest the optimal route", but not every trail to a waystone.)*
- **Fourteen more side quests**, from level 14 to 97, from Pip, Bram and Odile, on the maps where the road used to
  leave you training with nothing in hand. *(One clear next goal at all times.)*
- **The subclasses that were weak on the road are raised** (the three Rogue paths, the Samurai, the Bulwark): at level
  25 to 40 they did 40 to 75% of the others' damage and bots playing them lost to Captain Aldric six times in six.
  The lift is whole to level 40 and gone by 75; nobody is lowered (`EARLY_POWER` in `src/sim/balance.js`).
- **A haste buff never costs damage.** Class power reads the haste of gear, talents and class alone, and the
  correction for the skills' own floors is a curve over haste per subclass (`SHARE_CURVE`), checked against the game
  before 1.32 at nine rungs of gear (`test/share-fit.mjs`): each subclass within about a tenth of where it was.
- **Nobody gets wedged behind Pip.** People in town are in the walking map (except in the Wishkeep), and Pip stands
  a step clear of the Waygate's post.
- The boss recommendations are measured again (`src/sim/bosscp.js`).
- *Not changed: the pace of levelling.* A switch is in (`FIRST_LIFE_EXP`, at 1): bots following the trail reach level
  100 in about 20 minutes of play; at 0.5 it is about 36. Ko Ko's call.

### Season of Small Numbers, part one (1.32)

Ko Ko's brief (8 December 2026): steady growth, enemies that keep up, no steep jumps except from rare luck, more
skills to earn, nobody lost. This version is the first part; `docs/design/overnight-2026-12-08.md` has the
measurements and what is still to come.

- **A skill's cooldown has a floor of its own.** Haste on late gear passes 1,000, so every skill sat at the 1 second
  floor: four buttons at one beat, and an ultimate every two seconds. Haste now takes at most 60% off a skill's own
  cooldown (after its ranks and talents); the rest still becomes damage, as it did past the 1 second floor. With
  Immortals +10 a quick skill is still about 1 second, the middle ones 2 to 4, and a 36 second ultimate comes back in
  about 10 and hits five times as hard. Below about 150 haste (all of the road to level 100) nothing changes. A
  buff's strength still overflows from the old 1 second floor: a hit can be five times as hard, an attack-speed buff
  must not be. (`CONFIG.CD_SHARE`, `world.cooldownFloor`.) *Why: combat rhythm. His words: "skills become 1 sec cd".*
- **Every subclass deals what it did.** On paper the change moves no damage; in a fight it favoured kits that could
  never press everything (the Assassin tripled) and cost kits that lived on a buff being always up (the Bulwark lost
  a quarter). Each is held where it was on the boss bench, for an average player, with Immortals +10 and with level
  30 Eternals (`SHARE_POWER` and `ETERNAL_POWER` in `src/sim/balance.js`; the correction grows in with haste). The
  Sharpshooter, the weakest on that bench, keeps what the change gave her (about +48%).

- **Two more skills for every hero, on 2 and 3.** A quick class skill from level 10 (about a 3 second cooldown) and
  a bigger one from level 30, the same for every subclass of a class and kept through a form: Lunge and
  Groundbreaker (Warrior), Snap Shot and Scatter Shot (Archer), Flying Dagger and Twin Fangs (Rogue), Spark Lance and
  Frost Ring (Mage). They sit on the bar from level 1, locked with their level, so there is always a next skill in
  sight: Q 1, W 2, E 3, R 6, the first class skill at 10, the subclass at 20, the second at 30. They take no skill
  points: the first grows with Q's rank, the second with W's. Each is made of a skill type the engine already had
  (line, bolt, cone, nova), so every one passes the kit check from its first day (177 skills now). *Why: his brief:
  "more skills rather than just 4 ... the constant goal to unlock more skills". These are the first step; a third
  skill at each job advancement, and class skills that differ by subclass, are the natural next ones.*
  (`src/sim/classskills.js`; the slots are named `z` and `c` in the code.)
- **The classes and subclasses, painted.** A portrait for each of the four classes and the twelve subclasses. On
  the title screen the chosen class stands beside the menu with its three paths under it (point at one to see it
  large, with what it is); at the subclass choice each path has its portrait over its card. Sixteen original
  characters from Tripo's image model (170 credits; licences in ASSETS.md). A free generator was tried beside it with
  the same prompts and lost clearly: smaller, watermarked, and it ignored much of the brief. *Why: his brief:
  "players can find their desired class/sub-class based on their looks". They are drawn as stylish young adults in
  full battle dress, not revealing: the heroes in the game are young.*
- **The loading tip about subclasses said level 10.** It is level 20 (and has been since 1.31.2). Fixed, and two tips
  added for what is new.
- **Wishstruck: the long shot.** Any enemy within ten levels of you may leave one piece far above what should fall
  there: an Ancient, or from level 70 an Immortal, at your own level. About one kill in 1,500, one elite in 100, one
  boss in 12, and never more than 5,000 kills between two. It falls with an Immortal's beam, a banner and a sound of
  its own, is marked ✦ for good, and on the server everyone hears who found it. Two titles: Wishstruck (one found),
  Star-Favoured (five). *Why: big jumps should come from luck, not from a meter that fills. Chance here only gives:
  nothing is staked, nothing is lost, nothing is bought.* (`WISHSTRUCK` in `src/sim/surprises.js`.)
- **The anvil's luck.** About one upgrade in twelve at Bram's lands twice for the price of one ("Lucky strike!").
- **The recommended power for quest bosses is worked out again.** The table the tracker uses had gone stale:
  Captain Aldric asked for 6,600 Combat Power where the game's own tool (`node test/boss-cp.mjs --write`) says 8,600.
  Fragile heroes following the tracker walked in at level 37 and lost again and again (a Shadowdancer bot: 32 tries);
  with the right number the trail waits a few levels and the same bot wins on its second or third. Run the tool after
  any change to damage.

### Following the trail (1.31.5)

A new check plays the game the way the tracker tells a new player to: a hero from level 1 who only ever follows the
quest trail (`test/contract/journey.mjs`). It walks where the trail points, talks to what is in reach, fights what
is in the way, uses the gear screen's own buttons, and writes down where it stalled, where the trail went dark,
where it was knocked out and how long each stretch took. Three heroes of each of the twelve subclasses were played
to the Starwell. Before these fixes, 11 of the first 13 never left Haven's quests behind.

- **Your instructor is by the well the moment you reach level 20.** Most heroes reach 20 handing a quest in to
  Wren, in Haven, and Haven's people were only chosen as the town loaded: *A Path of Your Own* sent you to someone
  who was not there until you had left and come back. (T still worked.) They now arrive at once, online too.
- **A boss comes back on time, whoever stands on its spot.** Enemies do not return "right on top of you", and that
  rule also held a boss back for as long as anyone stood within ten steps of its altar, which is where the trail
  leads you to wait for it. One hero waited eight and a half minutes for the Herald; on a shared map one idle hero
  held a boss from everyone. The rule now applies to ordinary enemies only.
- **The trail leads on from Haven's glimmers.** *Other People's Words* asks for four; Haven has three, and with
  those read the trail went dark at 3 of 4. It now leads up the road to the nearest map that has one.
- **A map that waits on a world tier says so.** *Under the Sand* said "Not open to you yet"; it now says "Opens on
  World Tier II · choose it at the Waygate in Haven", and the trail leads to the Waygate.
- **A join that is refused says why, and nothing else.** A wrong passcode (or a full server) answered with the
  reason, and then a pop-up over it: "Disconnected from the server world", with a Rejoin button that did nothing,
  because the refused socket closing was taken for a lost connection. The true reason sat in small print under the
  pop-up. Now there is no pop-up, and the reason is a boxed message under the passcode, scrolled into view. The
  same was true of private rooms.
- **The server world is tested with real browsers again.** `test/server-world.py` (two players join a server run
  with a test passcode, meet, chat, party, travel, fight, leave) had fallen behind the join screen and was not part
  of any run. It is updated, checks the two server fixes above, and runs in the playtest workflow.
- The check runs on every update (each class to the Locked Gate, and each of the four cases above on its own);
  nightly it plays every subclass to the Starwell (`SOAK=long node test/contract/journey.test.mjs`).

These are bug fixes (the trail and the tracker are there so no one is lost; a boss that cannot return is a dead
end). Nothing about power, rewards or difficulty changes in this version.

### Checks that find the bugs first (1.31.4)

Nothing you can see changes in this version. It adds three checks that run on every update, built so that new
skills, enemies and maps are covered the day they are added, with no new test written for them.

- **Every skill does something** (`test/contract/kits.test.mjs`). Each class, subclass and form presses each of its
  skills (and each skill it can borrow) at an enemy standing still, twice over in identical worlds: once casting,
  once not. The skill must not throw, must leave no broken number, must be taken (cooldown or event), must do
  something a player could notice, must hurt if its numbers promise damage, and (if it is not an attack) must
  never spend its cooldown on nothing. 145 skills today.
- **Bots that press things at random** (`test/contract/soak.test.mjs`). A player bot fights on every one of the 41
  maps, and a vandal sends every command a connected player may send with nonsense in it. Nothing may throw, leave
  a broken number, or pile up without end. A failure names its seed, and `test/contract/replay.mjs` plays it again
  to the tick it broke.
- **What the simulation does, the player can see** (`test/contract/presentation.test.mjs`). Every effect a cast
  names is drawn, every kind of event is used by the client, every enemy has a model, every model its file, every
  skill its icon. What is known to be missing is listed in `test/contract/known.json` with the reason.
- **Every skill in a real browser** (`tools/playtest/skills.py`, in the nightly playtest). The built game, renderer,
  effects and sound running, presses all 110 skills and flags any error raised while one is drawn.

What they found, fixed here:

- **A connected player could break a world with one malformed command.** A walk with no destination, or a number
  that wasn't one, left the hero at no position at all; nonsense in a price left gold or scrap as no number; and a
  slot named `__proto__` let a command write onto every object in the server program at once. Commands now pass a
  door first (`src/sim/cmdguard.js`): broken numbers, words that name parts of the language, fields of the wrong
  kind and oversized things are turned away, counted, and the first few logged.
- **In a shared world, one hero's command that throws no longer stops the step for everyone in it.** It is dropped
  and counted (`cmdFailed`); alone, a failure still surfaces at once.
- **The Loom's auto-weave setting** could be left as no number by a bad value; it switches off instead.

What they found in the skills themselves, also fixed here:

- **Spirit Song and Spring Rain are never a wasted press.** With no spirit planted they spent their whole cooldown
  on nothing, and in the Grovekeeper's form (where she cannot plant) Spring Rain was a dead key. Now, with none
  standing, one takes root beside her first, and the song quickens it. The check has a rule for this from now on:
  a skill that is not an attack either does something or keeps its cooldown.
- **Four skills had no cast effect of their own, and now do:** Flintlock Shot (a muzzle flash, sparks and powder
  smoke), Fan the Hammer (a flash for every shot across the fan), Thorn Volley (thorns and leaves torn loose in a
  fan) and Ley Step (runes where she leaves and lands, a thread between).
- **Twelve things happened without a sight, a sound or a word, and now have one:** a shot's last hit and a thrown
  blade's turn (a burst, a glint), the Umbral's stored strength being spent, the quickening after a dash
  (Rush, Slipstream), the Arcane Ward coming back, the incarnate god's dodge ("Dodged"), waking in town after a
  fall, a skill point earned from shards, a Wish level banked at the cap, a companion named, a piece Recalled, an
  Eternal stowed. Five more are listed in `known.json` with the reason they need none.

### Planted spirits, a Sword Saint who is the Samurai, and the mage sounds and steps (1.31.3)

- **The Grovekeeper's Sylvan Spirits take root where you plant them**, little
  living saplings drawing bows of green wood, instead of ghostly copies of her
  that walked at her side. Plant them where the fight will be.
- **Heart of the Grove makes her a Spirit of the Grove**: the ranger herself,
  crowned with living branches and armoured in leaf and bark (it was the Elder
  Treant). It works as before (living bark that takes every blow, thorns on
  their own, a storm of thorns at the end), without the Treant's slower step.
- **The Sword Saint is the Samurai himself**, in white and silver (the first
  model read as a girl). It is kept for an instructor, and the Elder Treant's
  model for an enemy.
- **Mage sounds:** Fire Bolt is a soft roar with a shimmer of magic (it used to
  tick like clockwork), and the Ley Bolt rings like glass. Meteor, and the Ley
  Mage's Cataclysm and Annihilation, roar down and land with a ground-shaking
  boom.
- **Skills that had no animation or effect** now have both: the Ley Ascendant's
  Ley Fracture (the ground splitting along violet lines), the Spirit of the
  Grove's Strangling Roots and the Ghost Captain's Fire All Cannons.
- **The Ley Mage walks naturally:** her walk, run and idles were set wide (the
  Ley Ascendant's most of all), and she holds her staff lower, so it no longer
  passes through her leg as she lifts it.

### Choosing a subclass is a step of the story; melee swings land on time (1.31.2)

- **A Path of Your Own** (main story, level 20): Elder Wren sends you to your
  class's instructor by the well, who tells you about the three paths and opens
  the choice. The quest trail leads there. Before, nothing in the game said
  subclasses existed.
- **Subclasses open at level 20** (they were 15). Talent points still start at
  16, so the two earned before you choose are waiting when you do. Heroes who
  already chose keep their subclass.
- Instructors now stand by the well from level 20, not only once you have a
  subclass.
- **Melee basic attacks land on time.** The slash used to sweep at the start of
  the wind-up and be gone before the damage, so it looked laggy, and a move
  click in that gap threw the hit away *and* spent the attack's cooldown. Now:
  - the melee wind-up is at most 0.15 s (0.23 s for a new warrior);
  - the slash's sweep ends on the blow, and it stays a moment as it fades;
  - a move, attack-move or stop order during a melee wind-up lands the swing
    at once if the enemy is still in reach. A ranged draw that is let go costs
    no cooldown.

### The Samurai, reworked: reach and flow (1.31.1)

The Samurai now plays as a fast, flowing swordsman with real reach:

- **Iai Slash** (Q) dashes up to 11 m through the enemy nearest the cursor (or
  nearest you) and cuts everything along the way; landing a cut refunds 35% of
  its cooldown, so cuts chain one into the next.
- **Crescent Moon** (W) is a spin round you that throws a crescent of steel
  16 m ahead through everything in its path, and primes the next Iai Slash to
  cut twice in a cross.
- **Swift Step** (E) is a dash with +30% crit for 4 seconds that resets Iai Slash.
- As the **Sword Saint**, Thousand Cuts dashes 13 m and lands five cuts from
  five angles; Heaven Splitter has a 30 m reach.
- New slash animations (a low lunge, quick follow-up cuts, a spinning slash) and
  new cut effects: a stroke of light traced along the dash, a blue crescent with
  a white edge through every target, and a sharp cross-stroke where it lands.
  The plain white rectangles are gone. Crescent slashes now stay drawn for a
  moment as they fade rather than vanishing as the sweep ends.
- Skill icons now show for all four new subclasses (Samurai, Grovekeeper, Ley
  Mage, Corsair); they were painted but not yet switched on in the HUD.

### A third subclass for every class; one instructor a class (1.31)

Each class has a third path at level 15:

- **Samurai** (Warrior): Iai Slash, a near-instant cut through the enemy nearest
  the cursor (or nearest you); Whirling Blades round you primes the next one to
  cut twice in a cross; Swift Step, a dash that adds +30% crit for 4 seconds.
  Way of the Sword makes him the **Sword Saint** for 12 seconds: Thousand Cuts
  (five cuts at once), Field of Blades (swords rise under up to five enemies,
  three times under a boss) and Heaven Splitter (a cut across the whole field).
- **Grovekeeper** (Archer): calls up to four **Sylvan Spirits**, spirit archers
  that keep near her and shoot on their own, bosses first; enemies' blows can
  banish them. Spirit Song makes them shoot twice as fast; Leaf on the Wind is a
  dash that strengthens them and her. Heart of the Grove wakes the **Elder
  Treant** for 12 seconds: its bark (twice her health) takes every blow, it looses
  thorns on its own, and it bursts into a storm of thorns when it ends.
- **Ley Mage** (Mage): burst and positioning. Inside her Ley Circle she deals
  25% more, casts faster and builds Resonance with every skill; Ley Step blinks
  her back into the circle; Cataclysm spends Resonance on one star (50% harder a
  stack), and at full Resonance wakes the **Ley Ascendant**, the lines hers
  wherever she stands.
- **Corsair** (Rogue): a swashbuckler with a flintlock and his luck. Every skill
  rolls a die, and a six is a Jackpot (double damage, ready again). Loaded Dice
  rolls a buff; Grapple Hook hauls him to an enemy and sharpens the next skill.
  Ghost Tide calls the **Ghost Captain**'s ship: cannons fire on their own,
  Broadside walks six cannonballs across the field, Fire All Cannons empties
  every gun on one spot.

Each has its talent tree, a Job Advancement (Kensei, Wildwarden, Ley Sovereign,
Dread Captain) and, for now, a placeholder mastery (+50% to every hit while
slotted). They are balanced to sit beside the other subclasses on every bench
(level 75, level 100, the Eternal endgame, advanced).

Job Advancement now has **one instructor per class** by Haven's well: Dame
Ysolde (Warrior), Kestrel Vane (Archer), Sable (Rogue) and Halvard of the White
Pass (Mage). The other four masters' models are in the archive.

### The masters, and the forms' Q, W and E (1.30)

The eight masters of Job Advancement by Haven's well have their own models and
talk-panel portraits: Hrolf Ashmane, Dame Ysolde, Kestrel Vane, Siskin, Mott,
Sable, Old Cinda and Halvard of the White Pass.

**Dragonsight (Sharpshooter):** Q is Dragonfire Ricochet, a dragon that glances
through up to six enemies (16 m apart), bursting round each, and still loads the
next Wyrmshot. Dragon's Gaze (W) sends three small dragons at its target as the
eye lands, and starts with a stack. A Death Mark is left for the Wyrmshot.

**Stormborne (Windrunner):** the wind has hands. Q, Downburst: a column of air
slams a spot and knocks down what it hits. W, Eye of the Storm: a vortex that
draws enemies in for 4 seconds while the rain falls there first, 20% harder.
E, Gale Rush: a 10 m gust that cuts through everything it passes. All three
grow with attack speed, like the rain.

### Something to do while the story waits (1.29)

When the next main quest opens only at a higher level, the tracker's Focus shows
it at the top ("Opens at level 66") and pins a side quest near your level for
you meanwhile: one you've started first, else one to take. With none left, it
points you at the road map that suits your level. The pin is blue and says
"Pinned for you"; unpin it (★) and another is picked.

When the level comes, a banner says the main quest is ready, and its trail (gold)
leads to whoever gives it. A side quest you'd started stays pinned, with its own
blue trail beside the gold one: finish it, or go straight on with the story.
Click either row to choose which trail comes first.

### Fewer, bigger skill points; the anvil at 100; caches for the young (1.28)

- **Five ranks a skill, not twenty.** Each rank is worth about five of the old, so the top is exactly as strong as it
  was:
  - Damage: +28.5% a rank. Rank 5 is ×2.14, as rank 20 was.
  - Cooldown: −7.1% a rank. Rank 5 is −28.5%, as rank 20 was.
  - Beyond: 5 ranks instead of 25, at +30% each. Rank 10 is ×3.64, as rank 45 was.
  - Skills still unlock at the same levels.
- **Skill points come in shards.** A level is a shard, five shards make a point, so there's a point every five levels
  instead of one every level. Everything else that gave points now gives shards: first world-boss kills (2), Echo
  Ring bosses (1), the main story's three boss quests (2–3) and Head Start (1 a rank). Beyond levels make Beyond points the same way. The
  trainer's tomes still sell whole points, at five times the price. The level-up banner says how many shards there
  are toward the next point.
- **Existing saves are converted.** Each skill moves to the rank nearest it in power (20 → 5, 11 → 3, 45 → 10), and
  unspent points become new points plus shards. The DPS bench at level 100 is unchanged.
- **Bram's anvil waits for level 100.** It opens with a new quest from Bram, *The Anvil* (a feature quest, from level
  100). Taking it opens the anvil with a short how-it-works, and one upgrade completes it. Level-100 heroes who had
  already upgraded something keep the anvil without the quest. Scrap still comes in before then and keeps. The Echo
  Ring hub's blacksmith says the same.
- **Warden's caches for the young:**
  - Below level 40, the gold price is 40% lower.
  - Every 5 levels up to 40, Bram cracks an Iron Cache on the house.
  - Pity: an Iron Cache is sure to be Epic or better within 5, a Gilded Cache Mythic or better within 5, and a
    Warden's Cache Ancient or better within 4. The count shows under each cache.
  - 60% of what comes out is for the slot where your gear is weakest, so more of it is an upgrade.

### Each hero's own pins (1.27.3)

What's pinned to the tracker's Focus, what's hidden from it, and the quest the trail follows used to be one set for
the whole browser. They're now kept per hero: each class's offline character and its online one have their own.
Deleting a character, or starting fresh, clears its pins as well. Before this, a deleted hero's pins, such as a
quest it had pinned and not taken, came back on the next character as "not taken yet" rows. Pins from before this
change carry over to a hero only for quests it actually has in hand.

### Pin the next quest before you have it (1.27.2)

- **Pin a quest you haven't taken yet.** The Journal's *Available* list now has a ☆ Pin button on every quest you
  can take, and on the main story's next step even while it's locked (by level, or by the quest before it). A pinned
  quest goes in the tracker's Focus like any other.
- **It shows who has it.** A quest open to you says "Not taken yet · Elder Wren in Haven has it for you", and the
  quest trail leads to that person. One still locked says what it waits for, e.g. "Opens at level 36 (you are 30) ·
  then Elder Wren in Haven" or "Opens after 'The Locked Gate'". It gets a trail once it opens.
- **It looks different.** These rows have a dashed violet edge and the quest's name in italics, so they can't be
  mistaken for a quest in hand. A locked one is a little dimmer. Once you take the quest, it becomes an ordinary row
  and stays pinned.

### Echo Ring fixes and augments worth the click (1.27.1)

- **The augment icons no longer fill the screen.** A skill with a painted icon showed it at full width in the
  run's augment list (and on the offer cards). It's now a small square like the rest.
- **X pushes on to the next wave again.** Emotes and stickers move to **Shift+X**, so X on its own is the Ring's
  next-wave key once more (as the menu always said). The Help page, the HUD button and the tip say so.
- **Skill augments that change the skill.** The plain "35% more damage", "travels 30% further" and "25% shorter
  cooldown" augments are gone, along with the Warrior's, Archer's, Rogue's and Mage's other bare-number ones (Long
  Reach, Hamstring, Cyclone, Piercing Breakthrough, Fleet Foot, Meteor, Quick Draw, Endless Rain, Venom, Glacier,
  Falling Star, Dead Centre). In their place, every class's skills get augments you can see working:
  - *Echoing (skill)*: cast again a moment later for 60% damage (70% for an ultimate). A skill that can't simply
    be cast again (held, channelled, a stance) echoes as a falling star instead.
  - *Starcalled (skill)*: every cast also brings a falling star down where you aim, for 160% attack damage (300%
    for an ultimate).
  - *Tempest* (W): a whirling storm where you aim for 4 s, hitting everything in it every half second and slowing
    it.
  - *Gravity (ultimate)*: drags everything within 6 m of where you aim into a knot and holds it for 0.7 s.
  - *Comet (dash or leap)*: a crash where you land, for 220% attack damage (260% for a leap) and a 0.6 s stun.
  - *Twin (dash or leap)*: carries you a second time, as far again, and comes down hard at the end.
  - *Star Wake* (dash): 8 seeking star motes.
  - The Sharpshooter's new *Lodestone*: Deadeye first drags everything near where you aim into a knot, so the shot
    goes through them all.

  These work on whatever skill a subclass or a form puts in that slot. They also come first in the default
  auto-pick order, so a run started further in takes them first.
- **Wave quests have a quest trail.** "Clear wave 5 / 15 in the Echo Ring" quests now lead to the Ring's stones in
  Haven.
- **New heroes start the Ring at wave 1.** In a shared Haven on the server, a hero's save picked up the checkpoint
  of whoever had made that copy of Haven. That's how a brand-new account could start at wave 72. A save now only
  counts its own Ring runs. Saves already carrying someone else's checkpoint are put back to what their own best
  wave earned.

### Quest marks, steeper monsters, and a minute per boss (1.27)

- **Quest marks.** An enemy that one of your active quests wants killed has a small gold **!** beside its health bar,
  and its bar has a gold edge. Hover over the **!** to see which quest it's for and how far along you are (e.g. "They
  Get Back Up: 3/12"). The marks follow the same rules the kill is counted by: the map, the world tier the quest was
  taken on, and bosses only out in the world. Quests for "any enemy on a map" don't mark everything.
- **Monsters grow faster with level.** From level 20, ordinary enemies on the road get tougher faster than their level
  alone makes them. Health is 1.5x by level 45, 1.9x by 60, 2.4x by 75, and 3x by 95. Damage rises up to 1.5x. Keep
  the same gear and you fall behind; better gear is worth chasing. Tiers II and up are all level 100, so they get
  the full 3x / 1.5x as well; the Deep, Caelum and the Lacuna keep their own sizing. Kill times per enemy for a hero
  in the expected gear (warrior / mage, standing still):
  - Level 45: 1.3–1.4 s (was 0.5–1.2).
  - Level 60: 2.2–2.5 s (was 1.0–1.5).
  - Level 90: 1.6–2.5 s (was 0.3–1.1).
  - Tiers II–IV: 2.4–4.8 s (was about 1–1.5).
- **The road's bosses on every tier, about a minute each.** On every tier below the Nightmare, the Warden, the
  Mycelord and the Unmade are now 100 / 150 / 170 times that tier's enemies. That's capped so a fight never runs
  longer than about a minute: at most the health that a hero in the expected gear deals in 45 s of standing and
  hitting. The expected gear is Rare at 40 and Epic at 70 and 100 on Tier I, then Epic, Legendary–Mythic, Mythic and
  Immortal on Tiers II–V. On Tier I that puts them at 61–75x the map's enemies, beaten in 24–69 s standing still. On
  Tiers II–V they're 24–37x, up from about 6–16x. `CONFIG.ROAD_BOSS_CAP` holds the numbers.
- **Bigger piles for longer fights.** A road boss now drops half as many items again, and one more of them is a step
  better.
- **Recommended Combat Power** for the quest trail is recalculated to match. It now means beating a boss in a minute,
  and the ladder of heroes it's measured with starts lower, at level 40 in Common gear. The Warden on Tier I asks
  6,600, and the road's bosses on Tier V ask 240,000.

### ...and until you're strong enough (1.26.2)

The trail no longer leads a hero to a boss they would spend ages failing to beat. Every quest boss now has a
**recommended Combat Power**: enough to beat it in about 90 seconds of hitting it. Until the hero has that, and is
within 3 levels of the quest, the boss quest gets no trail and the trail follows the next quest. The tracker says why
under the quest, e.g. "Recommended Combat Power 6,100 (you have 4,202)" or "Recommended level 40 (you are 34)". A
boss already beaten is only handed in, so that always gets a trail.

| Boss | Recommended Combat Power |
|---|---|
| The Warden, the Mycelord, the Unmade (World Tier I) | 6,100 / 20,000 / 51,000 |
| The same on Tiers II to V | 4,100–21,000 / 15,000–36,000 / 18,000–46,000 |
| The Herald, the Asker (Tier I to V) | 7,700–48,000 / 18,000–79,000 |
| The Deep's Primordials (Depths 6 to 10) | 140,000 to 640,000 |
| The Lacuna's bosses | 3.2 to 11 million |
| Caelum: the Sky Road to the Zenith | 16 to 30 million |

**How the numbers are worked out:** `node test/boss-cp.mjs` fights a frozen boss with a ladder of heroes, all four
classes. The ladder runs from level 40 in Rare gear up to level 30 Eternals with Job Advancement. It measures each
hero's Combat Power (as the HUD shows it) and damage per second. Through the middle of each rung, it works out the
Combat Power that beats each boss, at the health the boss has where it stands, in 90 s. Run it with `--write` to
refresh `src/sim/bosscp.js` after a balance change.

### The quest trail waits until you're ready (1.26.1)

- **The trail no longer leads to a Caelum boss before you're ready for it.** If you're short of the Animus a Caelum
  map asks for (25%, 50%, 75%, 100%), its quest gets no trail and the trail follows your next quest in Focus. The
  tracker says why under the quest, e.g. "Needs 50% Animus (you have 25%)".
- **The same goes for** a Depth you're short of the Ember for, and for maps still locked behind a quest, a world tier
  or a Beyond level. The trail never routes *through* such a map either.
- **Caelum is now reached by the Waygate**, by its own rule (the Sky Road once its quest is taken, the rest once
  walked to), and from there on foot, map by map, as far as your Animus allows.

### The quest trail (1.26)

Players kept getting lost, or opening the Journal to find out where to go. Now **soft lights on the ground** show the
way: small glows a stride and a half apart, drifting toward where the quest wants you. They cover about 26 m ahead and
go round trees, rocks and walls.

- **Which quest:** the first quest in the tracker's Focus list that has somewhere to go, then the main story's. Click
  any quest in the tracker to follow that one instead, and click it again to go back. The quest being followed has a
  small ∴ by its name. With no main quest open, the trail leads to whoever offers the next one (Elder Wren at the
  start). Main quests are gold, Job Advancement is violet, and everything else is pale blue.
- **Where it leads:** whoever to hand the quest in to, the glimmer, person or board it wants, the boss or nearest
  enemy it's after (or their camp while they're away), or the map it names. When the target is on another map, it
  leads to the first step of the quickest way there. That's a portal, or Haven's Waygate when the Waygate is quicker:
  it goes to anywhere you've already been, and you walk on from there. The trail goes out when you arrive, or when
  the fight is right in front of you.
- **Off switch:** Settings › Quest trail. The rules are in src/ui/guide.js, and the walk uses the maps' walking grid.

### Bosses worth the name (1.25)

On World Tier I, the first time through from Greenwood to the Unmade, the road's bosses fell in **2 to 7 seconds**. They
had only 6 to 18 times the health of the ordinary enemies on their maps. Now they are real fights:

| Boss | Health vs the map's enemies (at its level) | ...as they come (a few levels below it) | Kill time at its level, stood still (warrior / archer / rogue / mage) |
|---|---|---|---|
| The Warden (Keep, L40, Rare gear) | 100x (was 6x) | 129x | 67 / 59 / 114 / 74 s (was 4 to 7) |
| The Mycelord (Hollow, L70, Epic gear) | 150x (was 10x) | 145x | 36 / 22 / 54 / 60 s (was 2 to 6) |
| The Unmade (Sanctum, L100, Epic gear) | 170x (was 13x) | 201x | 29 / 63 / 25 / 62 s (was 3 to 6) |

Times are for a boss that stands still under every attack and skill. A real fight, with moving and dodging, takes
longer. Gear now shows clearly: the Mycelord at L63 dies 25 to 55% faster to a hero in Epic gear than to one in Rare.
`CONFIG.ROAD_BOSS` holds the ratios, and `node test/boss-ttk.mjs` measures them. Higher tiers, the Nightmare, rifts
and the Deep are unchanged, and the bosses still hit as hard as they did.

### Wishborne 1000 for everyone not yet advanced, and the Umbral's katana goes round (1.24.2)

- **Heroes already past Wishborne 1000 who haven't done Job Advancement** are brought back to 1000 when they log
  in. Nothing is lost: all the EXP for the levels above 1000 goes into the bank, along with any EXP partway to the next
  level. Advancing pays it back (up to 2000) together with the Wish points. Those points are taken back for now:
  unspent points go first, then an even share off each bonus, so the build keeps its shape. A banner says so once.
  Heroes who have already advanced keep every level.
- **The Umbral's katana no longer passes through his legs when he stops after running.** The body check samples
  the blade every 6 cm or so instead of at nine fixed points. On the long katana those points were 20 cm apart, so a
  thigh fit between them. The blade now turns out round the leg instead of through it. When the turn needs to be
  larger, it goes up to 2.2 rad instead of 1.3, where it used to give up. If no turn clears the blade completely, it
  takes the one that gets it furthest out. Once the blade turns to one side, it stays on that side. The body
  checker's last real finding, the katana through the leg when walking, is gone too.
- **The Berserker boy** has a fuller chest. His torso was skinned to his upper arms, head and even thighs instead
  of his spine, so it caved in whenever his arms moved. It's now re-skinned to the spine (tools/models/reskin-torso.mjs;
  the old model is in the archive). He is also a head shorter than the bossing form he grows into (1.72 instead of 1.9).

### Two-way cuts and a wider Whiteout (1.24.1)

- **Reaper's Q** is now two separate slashes: a clockwise cut, then an anticlockwise one a fifth of a
  second later. Its damage is unchanged, split across the two.
- **Umbral's Shadow Cut (Q)** works the same way, with a clockwise stroke and then an anticlockwise
  one. Each shadow repeats both. The line is longer (13 instead of 9) and wider (4.2 instead of 2.4).
  The Umbral's katana is also much longer (1.7 instead of 1.05).
- **Gathering Dark (W)** now surrounds a single enemy, the one nearest your cursor. The three shadows
  stand round it at three different angles instead of splitting up across the nearest enemies.
- **Whiteout** no longer swaps between the same two angles. Every cut takes a random way through its
  target. The only exception is when some angles would also cut other enemies, and then it picks one
  of those at random.

### Job Advancement (1.24)

- **Wishborne stops at 1000.** EXP earned at the cap is banked, not lost. A hero already past 1000 keeps every level.
- **Every subclass has a master** standing by the well in Haven (you only see your own):
  - **Berserker:** Hrolf Ashmane
  - **Bulwark:** Dame Ysolde
  - **Sharpshooter:** Kestrel Vane
  - **Windrunner:** Siskin
  - **Assassin:** Mott
  - **Shadowdancer:** Sable
  - **Pyromancer:** Old Cinda
  - **Frostbinder:** Halvard of the White Pass
- **The trial.** At Wishborne 1000 your master sets the trial: beat a Nightmare boss with at least 3 ranks wagered
  (about twice the health of an even fight, and 9% harder blows) as that subclass. Hand it in and you advance:
  - a column of your job's light falls on you;
  - you take a new name, shown on your name tag in its colour, with a mark of motes that others see;
  - your key skills are remade;
  - the Wishborne cap rises to 2000, and everything banked at the cap is paid out at once.
- **What each subclass becomes:**
  - **Bloodsworn (Berserker).** Whirlwind throws a red crescent every beat, fed or not (two when fed). While Bloodied, a
    Blood Moon rises over you and you deal 25% more.
  - **Dawnwarden (Bulwark).** A gold Sunder Wave rolls out along every Cleave and strikes again for 60%. Whirlwind leaves
    a ring of light that bursts for 50%.
  - **Dragoneye (Sharpshooter).** Pillars of light fall on everything Deadeye or Wyrmshot strikes, for 20% of the shot.
    Long Watch grows to 55%.
  - **Galewing (Windrunner).** Hurricane looses one more arrow. Every sixth basic attack looses a Squall straight through
    everything for 16 m.
  - **Nightreaper (Assassin).** A shadow stabs again after every Shadowstrike, for 60%. Requiem leaves a Death Mark that
    bursts for 40% of what it dealt.
  - **Eclipse Dancer (Shadowdancer).** Every Starglass Kunai bursts into three starglass shards. The Shadowmark bursts for
    15% more.
  - **Cinder Sage (Pyromancer).** Burns stack 25 higher. An enemy burning at its cap erupts in Wildfire every 2 seconds,
    and the fire spreads.
  - **Rimewarden (Frostbinder).** Hoarfrost Shatters at 5, 25% harder, and every Shatter breaks a ring of ice spikes.
    Winter's Edge lasts 3 seconds longer.
- **The numbers.** Each subclass's own effects, plus a general step that makes up the rest, bring an average player
  (`AVG=1`) to about a third more damage on a boss. Measured with `JOB=1` in `test/bench-dps.mjs`, before → after:

  | Subclass | Eternal endgame | Late game (level 100, Immortal +10) |
  |---|---|---|
  | Berserker | +36% | +42% |
  | Bulwark | +43% | +33% |
  | Sharpshooter | +36% | +36% |
  | Windrunner | +36% | +40% |
  | Assassin | +37% | +34% |
  | Shadowdancer | +34% | +38% |
  | Pyromancer | +37% | +37% |
  | Frostbinder | +36% | +39% |

  The classes stay as level with each other as they were.
- **Kept for good.** Job Advancement lasts through a rebirth; the Wishborne it lifted starts again with the new life.
  Pack-clearing effects (Wildfire spreading, Glacial Shatter, Squall) count for little on one boss and a lot in a crowd.

### Nothing through the body, a katana for the Umbral, burns you can see (1.23)

- **Nothing passes through the body.** The torso and thighs of every hero are now known to the animator as volumes, read
  from the skin. Every frame, an arm that would swing into the hips or chest is turned just far enough out from the side,
  and a blade that would pass through a leg or the body is turned out about the grip, both eased in and out. This fixes
  the Sharpshooter's and Windrunner's right hands swinging through them as they walk, the Reaper pulling his scythe
  through himself as he stops, and the reach across the body when putting a weapon away.
- **A body checker** (`tools/bodycheck/run.py`) plays every hero as the game does (weapon in hand, running, stopping,
  walking with the weapon put away, swinging, every skill, a long stand) and reports and draws any arm or blade still
  inside the body.
- **The folded-arms idle is gone** from the heroes (the forearms sank into the chest).
- **Weapons on the back.** Walking, the warrior's sword goes across his back, hilt over the right shoulder, with no
  scabbard; the hand reaches up over the shoulder for it instead of across the body.
- **The Berserker** is a boy with short spiky hair, the one his bossing form grows from, and carries the form's sword.
  The axe waits until its swings are made. The grown Berserker and his form are benched.
- **The Bulwark** is the young squire his radiant form grows from, with the form's sword. The adult knight is benched.
- **The Assassin's curved blades face each other** again: a new weapon look no longer undoes the off-hand blade's turn.
- **The Umbral** (the Shadowdancer's bossing form) is a hooded shadow ninja with a katana, and has a new kit:
  - **Shadow Cut** (Q): one quick straight cut worth five kunai, and every shadow makes it too.
  - **Gathering Dark** (W): a shadow behind each of the three enemies nearest you.
  - **Umbral Blink** (E): there in an instant, and your next skill deals 100% more.
- **A bossing form's time is easy to see**: a ring round your feet in the form's colour drains as it runs out, and a dial
  over the skill bar shows the seconds left. Both beat in the last three seconds.
- **Burns you can see piling up.** Flames grow taller and thicker on a burning enemy with every stack, a ring of fire
  spreads under it, and at the cap it blazes white-gold. Your burn ticks always show their numbers (even in boss fights),
  bigger and hotter as the burn fills, and a burn's tick no longer flashes the enemy white.
- **Whiteout stays where you started.** Its cuts are at enemies near where you began, the enemy you were fighting first,
  and when it ends you come back out of the snow where you went in.

### Lacuna, every map its own place (1.22)

Lacuna's maps used to share four or five looks between them. Now each is somewhere of its own, and none borrows a look from the lands before it:

- **The Tear Glade**: silver birches gone gold at first light, white flowers in the dew.
- **The Brightwater Road**: ripe wheat to the hedges, poppies, haystacks, the river bright in high summer.
- **Cairnfold Hills**: a heather moor under cloud, yellow gorse, cairns and standing stones.
- **The North Watchtower**: the ridge in autumn at dusk, maples in red and gold, the ash-wards' runes lit.
- **The Tear**: pale blue woods, glass shards hanging in the air, pools that glow.
- **The Ash Den**: burnt black, with fireweed already coming up through it.
- **The Ash Court**: the camp in the first snow under the moon, hide tents, totems, dark pines.
- **The Broken Circle**: a ring of broken standing stones under an aurora, rocks lifted off the ground.
- **The Unspun Throne**: plum marble, gold in the joints, violet banners.
- **The Drowned Archive**: a sunken library, shelves fallen half over, kelp and loose pages.
- **The Last Moment**: colour gone to cream, brass wheels and drops of water held in the air.
- **The Loosening**: red in every crack, ash coming down, dead trees still smouldering.
- **Where She Holds**: night, and spires of white-gold light.

The Pale Keep and the Seam keep their looks, and Sunmere keeps its town.

### Looks that fit, a Sharpshooter who can hold her own, a surge you earn (1.21.3)

- **Your own place on the board:** under the top ten, always, a row set apart with a border: your place on that class's board (and of how many), your rank, your best and the boss.
- **The Sworn outfits are gone.** Each subclass has looks made for it instead. A save wearing one wears its own look again (the Sworn models are kept, for people of the world to come).
- **The Berserker** is a youth now, the one his bossing form grows from; the grown man (1.19's model) is his earned look, **Grown** (beat all four of Caelum's Granted), with a bossing form of his own: horned, ember-cracked, spiked. His axe's handle is thinner.
- **The Reaper** is a wraith shrouded in shadow, and **the Shadow** living darkness, lean and faceless (the armoured ones are kept in the archive). The Assassin's two blades face each other.
- **The Frostbinder** has padded sleeves (a bent elbow keeps its shape), and **the Frostblade** a hip-length jacket with her legs clear. Fixed: the Frostblade and the Reaper slid along without walking (each asked for a run its model did not have).
- **Sharpshooter:** every Wyrmshot that strikes renews Dragonsight in full; a draw still held when it runs out keeps it until you let go. Perfect is now ten times a tap a stage (50 times at the fifth), early or late five. And a **dragon guard**: a little golden dragon flies round her and takes whole one blow that would fell her or take a fifth of her life or more (Doom too). It comes back 10 seconds after she was last hit, or at once as she breaks one of a hundred-bar boss's bars (Caelum's Granted, Nightmare bosses).
- **The surge (V in a Breach or at a Shrine)** fills with your damage now, not by itself: one foe's whole health of it (one bar of a foe of many) and V cuts again.
- **Fixed:** trying something on, then wearing it or another, left "Stop trying" showing: wearing in a category ends the trying-on there.

### Bots of every rank, Esc, one trail (1.21.2)

- **The board's bots span the ranks now**, two of each from Bronze Third Rate up to the middle of Diamond Ultimate Peak (5,000,000), on every class, whatever the real players there have done; they still improve slowly (never past 6,000,000). They hold places as anyone does, a Champion's too: take it from them. Below the top ten, your own place shows at the foot of the board.
- **Esc closes the Rank table** (and any pop-up after it, the newest first), then the board.
- **One trail at a time:** wearing your rank's trail takes the Eternal trail off, and the other way round.

### Three towns, three squares; levels past 100; a sub-leader (1.21.1)

- **Each town's middle is its own now.** Haven keeps its round cobbles. The Wishkeep's is a castle courtyard: eight-sided, dark slate flags, a crimson border and the wish-star laid in gold round the Hearth, its settlers standing in pairs at the edges, talking, rather than in a ring. Sunmere's is a square market place of sandstone laid in rows, the sun in the middle.
- **Fixed:** a hero past level 100 showed as level 100 in the class switch, the title screen and the account's list. Every level shown now counts the Beyond levels (a level 159 warrior shows 159), and updates as you level.
- **Sub-leader:** while a party's leader is offline, the member who leads for them is marked **sub-leader** in the party list (and told so in chat). The title and its powers go back the moment the leader returns.
- The board's bots are spread evenly, so there is always someone a short way above you.

### Ranks (1.21)

- **Every player wears a rank**, from the moment they start: their account's best on the Nightmare Board (the most Eternity Essence any of their heroes has taken from one Nightmare boss, on a server world). It only rises.
- **The ladder:** Bronze Third Rate, Silver Second Rate (10), Gold First Rate (1,000); Platinum Early Peak (10,000), Emerald True Peak (100,000), Diamond Ultimate Peak (1,000,000); Lower, Middle and Higher Supreme Master (10,000,000 to 1,000,000,000); Unrivaled Lonsdaleite (10,000,000,000). Numbers are always written out in full.
- **Seen everywhere:** over every player's name (their name in its colour too; the Peak ranks and above glow), in the O tab, and on the Nightmare Board, with your own rank, how far to the next and who is just above you. The **Rank table** button there shows them all.
- **Your best class shows beside it**: on a class weaker than their best, a player's tag says so (for example "Emerald True Peak · Mage: Silver"), so no one is carried on a rank that isn't theirs here.
- **Names step back in a fight** (fainter), and shrink near a boss, as before.
- **Rank trails:** the Peak trail from Platinum Early Peak, the grander Supreme trail from Lower Supreme Master, and the Unrivaled's prism. Try any of them on; wear yours from the Cosmetics tab (it shows in place of the Eternal trail).
- **New cosmetics are marked NEW** (and the Inventory with a ✿) until you wear or try them on.
- The boards are filled out with a few bot entries while the server is young (under each class's best real player, improving slowly), so there is always someone close above you to beat.

### Masks and shadows (1.20.1)

- **The Assassin and the Shadowdancer are masked now.** The Assassin wears a deep hood and a black mask with crimson eye slits; the Shadowdancer is wrapped in an indigo hood and face cloth. The 1.19 looks, faces showing, are now an **Unmasked** outfit you earn: beat The Seneschal on Nightmare for the Assassin's, Vesper for the Shadowdancer's.
- **Their bossing forms are armoured and shrouded**, so they look the same whoever wears them: the Reaper is a black-armoured knight with a crimson visor and a cloak that breaks into smoke, the Shadow a faceless ninja in segmented black armour with violet seams.
- **Every look is a man's or a woman's** (♂ / ♀ on each outfit), and every look of the same class and gender now stands and fidgets the same way. A Sworn archer man no longer leans on one hip as the archer women do.
- **Fixed:** the Assassin held his daggers by the blade.

### The Wishkin (1.20)

- **One companion, every shape.** Your companion is now the Wishkin, a little wish that hasn't decided what to be. It is a white bunny when it is itself, and it can take every shape you have earned (Wisp, Starling, Hearth Pup, the new Spirit Fox and the rest). It has one bond and one name in all of them, so changing its shape never costs you a bond. It puffs into the new shape where it stands.
- **A Special Quest brings it.** Pip, by the town gate, has seen a white bunny on the Greenwood road that sometimes isn't a bunny (level 4, after her Red Scarf). Special Quests are a new quest kind (★, pink) for quests that bring you something to keep. Heroes who already had a companion out keep it: it is their Wishkin already, with the closest bond they had and the name they gave first.
- **New models:** the bunny now hops and runs (a CC0 rabbit by Snabisch), and the Ember Fox is now the Spirit Fox, a floating nine-tailed fox (CC0, Grab3D). The other shapes stay drawn. Companions no longer rest round the Hearth in the Wishkeep, since there is only one.
- **The Stormborne Windrunner passes over obstacles.** As the hurricane she crosses trees, rocks and houses, as the Phoenix does.
- **Walking is easier to notice.** When Ctrl or Caps Lock has you walking, a card on the left side says so for as long as it lasts, and how to run again (or click it).
- **Fixed:** typing in the companion's name box (or any text box) no longer opens or closes the inventory on I, C or Tab, or sets off any other key. Escape still leaves.

### Trails, the Royal Crown, and a Wyrmshot worth the wait (1.19.5)

- **Cosmetics: Forms is now Trails.** The Eternal trail is no longer footprint sigils: a smooth ribbon of white-gold light streams behind you as you move, with drifting motes, and at rest two small lights circle about you.
- **The Royal Mantle is now the Royal Crown**, a gold circlet with a ruby and sapphires that floats over your head, turning slowly. A cape never sat right on every body; a crown touches nothing, so it fits every hero.
- **Wyrmshot hits far harder the longer you draw.** Each stage now multiplies the shot by five times a tap: 5x at the first stage, 10x, 15x, 20x and 25x at the fifth (a Perfect release is 1.3x on top). The Sharpshooter is the easiest hero to lose, and her bossing form should feel like it. (For an average player she now out-damages the other subclasses: about 2.2x at Eternal and 1.8x mid-game.)

### Feet on their own side (1.19.4)

- **Walking and running no longer cross the legs.** The run and walk are shared by every look of a class, and on some bodies (the Sharpshooter's most of all) the feet stepped across each other. Now each thigh turns out just enough to keep its foot on its own side of the hips, on every hero.

### Emotes that hold, and say more (1.19.3)

- **Every emote now holds until you move**, so others actually see it. Most are now posed by hand on every hero, man or woman, in every look.
- **Wave:** the whole arm stretched up and out, the hand straight and swinging, the body leaning away from it. **Bow:** bows and stays bowed. **Yes:** a raised fist held out in front (a thumbs-up, as near as these hands allow), nodding. **No:** forearms crossed in an X, shaking the head.
- **Laugh:** a man throws his head back with his hands on his belly, then doubles over slapping his knee; a woman covers her mouth with one hand, the other across her waist, her shoulders shaking.
- **Clap:** elbows in at the sides, only the forearms moving, and the hands really meet.
- **Dance:** press it again while dancing for the next of three dances: the old one, a disco point, and an arms-up groove.
- **New: Angry** (leaning in, one fist out and shaking, the other clenched at the side) in place of Sit, which will come back as something you do at a bench or a seat. **Show off** is now **Proud**: hands on hips, chest and chin up.
- **Cry:** down on the floor (on her knees; him cross-legged), fists to the eyes, two waterfalls of tears pouring out to the sides. **Disappointed:** shoulders dropped, a hand to the forehead, a slow shake of the head. On the open wheel, it is the **-** key.

### Standing still, naturally (1.19.2)

- **A new idle for every hero**, in every look: base class, all eight subclasses and all eight bossing forms. Heroes now stand planted on both feet and breathe. The old idle swayed the legs under a still torso, and on the Sharpshooter it crossed her legs.
- **Idle fidgets.** Stand still for a while, and every 6 to 13 seconds your hero does a little something for a few seconds, then settles back. Warriors and Rogues take a ready stance with their weapon, nod, or fold their arms (weapons put away first). Archers fold their arms, nod, or cross their legs: the old stance, now only now and then. Mages call up a little magic between their hands, or nod.

### The Eternal trail (1.19.1)

- **The Eternal form is now the Eternal trail.** A full set of Eternal gear no longer swaps your hero for a whole new model that covered your subclass and outfit. Instead, glowing white and gold sigils follow your steps, with motes of light rising from them; standing still, a slow ring breathes at your feet. Everyone sees it. Turn it on or off in the Eternal tab or under Forms in Cosmetics.

### Every subclass dresses for it (1.19)

- **Six new looks**: once a hero chooses a subclass, they wear it, as the Pyromancer and Frostbinder already did. The **Berserker** goes bare-chested in war paint under a black and crimson wolf-fur mantle and swings a red-edged war axe. The **Bulwark** wears heavy steel plate with a teal tabard and carries a knight's broadsword. The **Sharpshooter** wears crimson and gold with a dragon-scale pauldron and a dark ember-lit bow. The **Windrunner** wears white and sky blue with feather trim and a pale bow. The **Assassin** wears black and crimson with a porcelain mask at his neck and carries curved crimson-edged daggers. The **Shadowdancer** wears indigo wraps, a cloth mask and a row of kunai, and fights with kunai.
- Every move is still the class's own. A subclass weapon looks the same whatever its rarity. A chosen Keep outfit, an Eternal form or a bossing form still comes first.

### Companion bonds (1.18)

- **Each companion now has its own bond** (1 to 10) with you. It grows through the fights it sees you through (a foe 1, an elite 4, a rare beast 10, a boss 30) and from a pat: **right-click your companion** (a pat counts once every three minutes, but it always likes it). Nothing is bought.
- **Name it.** The companion's card in the Cosmetics tab has a name field. The name shows over it, to you.
- **It takes on jobs as the bond grows:** Bond 1 fetches drops from further away (7 m, plus half a metre each level). Bond 3, *Keen nose*, points out chests, elites and rare beasts within 22 m. Bond 5, *Pocket potion*, gives you a quarter of your health once a map when you fall below 30%. Bond 7, *A daily find*, brings gold once a day. Bond 10, *Kindred*, gives it a soft light of its own, and its name shows to the players you are with.
- **It reacts:** a heart when patted or when it grows closer, a cheer when a boss falls, "!" when it spots something, a cross with its potion, a star with its find.
- **In the Wishkeep, the other companions you have bonded with rest round the Hearth.** You can pat them too.

### Potentials, the rank wager and the cursed chest (1.17)

- **Potentials.** Every Eternal or Immortal piece can carry a Potential: a grade (Rare, Epic, Mythic, Wish) and three random lines. Lines include damage, boss damage, Nightmare-boss damage, critical damage, ability haste, softer unparryable blows, a longer bossing form, a burst on every parry, and a falling star every 7th hit. A **Wishglass** rolls all three again and may raise the grade; the first line is always of the grade, and a piece rolled often enough at one grade always rises (Rare within 25 rolls, Epic within 60, Mythic within 140). A **Starseal** keeps one line through a roll. The new Potential tab in the inventory shows every piece, its lines, the pity bar and the roll button.
- **Nightmare never measures Potentials.** Its bosses are sized to your damage without them, so Potentials shorten every Nightmare fight. They work everywhere else too.
- **The rank wager.** On Nightmare, the Waygate now has a slider: fight bosses up to 30 ranks above your measure. Every ten ranks is ten times the health, and each rank makes the boss hit 3% harder. A wagered boss pays Wishglass (one, plus one every four ranks) and has a chance of a Starseal. The crest shows both ranks: *measured rank X · fighting at Y*.
- **The cursed Wishglass chest.** Half of Nightmare's maps hide one (it shows on the minimap, under a violet beam). Pick it up and carry it to a Waystone to open it for 3 to 5 Wishglass and sometimes a Starseal. While you carry it, every blow lands 35% harder, and any blow knocks it from your hands.
- Nightmare elites now and then drop a Wishglass. Wishglass and Starseals are never sold.
- Note: like EXP and gear, Potentials are kept in your save and not yet checked by the server.

### Balanced for an average player, and Wyrmshot's timing made plain (1.16.24)

- **Balance is now set for an average player, not a perfect one** (the bench's AVG mode, `AVG=1 node test/bench-dps.mjs`). That player:
  - presses each skill about a third of a second after it comes back;
  - misses one aimed skill in five;
  - spends a moment every 8 seconds dodging instead of fighting (longer for melee, who must walk back in);
  - lets a Wyrmshot go at a stage of their choosing, a little off the Perfect moment.

  Played like that, all eight subclasses deal the same to a boss, mid-game and at the endgame. Played perfectly, the harder kits reach further (a Bulwark or Pyromancer about twice the average at the endgame, a Windrunner or Sharpshooter about the same). Every subclass is at least as strong as it was for an average player, most a good deal stronger.
- **Wyrmshot's timing is shown and heard** while you draw: a bar over the skill bar with five stages and a gold notch just after each stage (the Perfect moment). The needle glows gold while you're in it, and each stage is reached with a chime.
  - Let go and it tells you how it went: **PERFECT** in gold with a bright ring, or how many tenths of a second early or late you were, with a dull knock.
  - Each second drawn now adds as much again as the first (five times at the fifth stage).

### The Reaper's long reach (1.16.23)

- **The Reaper's swings** reach as far as Reaping Arc, 7.5 m (they reached 3.8 m). Nothing is thrown: past arm's length the swing resonates through the air in rings of violet, and a ghost of the scythe cuts the enemy where it stands.

### Every class lights the mage masteries (1.16.22)

- **The Pyromancer's and Frostbinder's masteries** now make every class's blows set burns, or give Hoarfrost, whoever carries them (only a Rogue's did, and a Warrior's on Q and W), so the 50% bonus against burning or frosted enemies always works.
- **The Wishkeep's training dummy** takes burns, Hoarfrost and every other status like anything else: burns burn it (so its meter counts them) and they wear off (before, they never ticked on it).

### Wyrmshot at five Deadeyes a second (1.16.21)

- **Wyrmshot's draw adds the weight of five Deadeyes a second** (twenty-five at the fifth stage), down from ten: still well above the other forms, since her damage comes in fewer, bigger, less certain shots.

### Wyrmshot at its full weight, and Nightmare ranks on every map (1.16.20)

- **Wyrmshot's draw now adds the weight of ten of her Deadeyes for every second** (fifty at the fifth stage), as asked, to be tuned by play. Dragonsight now far outdamages every other form, on purpose for now.
- **The Pyromancer's and Frostbinder's mastery passives** are 50% more damage to burning or Hoarfrosted enemies (they were double, which made them the only choice).
- **Nightmare maps show their rank on the title**, boss or no boss: the band and rank of their foes as a boss's crest shows it, and how many times their tier V health they have (they rise to match the strongest hero there). For example, "Tier VI · Nightmare · Dread 24 (×251 tier V health)".

### Five stages of Wyrmshot, and the mages' masteries burn hotter (1.16.19)

- **Wyrmshot draws through five stages**, one a second. From the first stage it always crits, and letting go in the bright moment just after any stage (a quarter second) is Perfect. Every 3 stages drawn in shots that strike renew Dragonsight.
- **The draw is shown**: she draws the bow back slowly and holds it. Fire spirals in to a point at the bow, more and brighter with each stage (gold, orange, crimson, violet, white). A ring bursts round her and a chime rings higher at each stage. Five pips over her bow light up as she climbs, embers rise off her, and the shot itself grows with every stage.
- **The Windrunner's Gale** comes with her from map to map on a server (it emptied with every new map).
- **The Pyromancer's and Frostbinder's masteries** each carry a passive besides: your hits deal double damage to burning enemies (fire), or to enemies carrying Hoarfrost (ice).

### Dragonsight remade: Wyrmshot (1.16.18)

- **Dragonsight is a sniper's form again.** R is now **Wyrmshot**:
  - Hold R to draw (1.2 s, walking slowly); a golden line shows where it will go and who it goes through. Let go to loose one great dragon straight through everything on a 46 m line, at the enemy by your cursor.
  - The longer the draw, the harder it hits (a tap is under a third). Fully drawn, it always crits.
  - When the draw fills, fire blazes white-gold at the bow with a bright chime: let go in that moment (a quarter second) for a **Perfect** shot, 30% harder.
  - Every 3 fully drawn shots that strike renew Dragonsight in full.
- **Dragonfire Round (Q)**: the next shot hits 35% harder and bursts 5 m round everything it strikes.
- **Dragon's Gaze (W)** reaches 46 m. Each shot that strikes the gazed enemy makes it take 12% more from the next (up to 60%), and the Perfect moment is longer while you aim at it.
- **Wyrmstep (E)** keeps a shot drawn.
- **Deadeye** (her base R) hits more than twice as hard.
- **The dragons are redrawn**: twice as fast, bigger, with wings of fire, long white speed streaks and a hot glow at the head, leaving a seam of fire along the line with rings of force along a full shot. Each shot screams as it leaves: a shriek tearing down from high, rough growls, the crack of the shot and a drum.

### Whiteout as drawing cuts, and an easier Rime Slash (1.16.17)

- **Whiteout** is reworked as Iai cuts:
  - Sixteen cuts in under 5 seconds (one every 0.28 s, it was ten at 0.5 s), each hitting far harder.
  - Each is a drawing cut 18 m long that she passes right through, so it reaches well beyond the first enemy.
  - Each cut is laid along the line that runs through the most enemies (bosses first; round to a new side on the same one).
  - Her sword moves with every cut, a lunge then a great cleave, and each shows as a streak of white with a bright seam opening along it and ice thrown up.
- **Rime Slash** (the Frostblade's Q) aims itself at the enemy by your cursor, or the nearest in reach.
- **Moonlit Riposte** has its own tooltip on Space as the Frostblade: it blocks every blow, red ones that can't be parried too, and counters each.

### Dragonsight for the whole fight, a true dragon, and sealed portals (1.16.16)

- **Dragonsight**:
  - Dragonfire is ready the moment the dragon wakes (no 1 second wait).
  - Every 3 dragons that strike renew Dragonsight in full, so while you keep pouring it lasts the whole fight.
  - With nothing by your cursor, Dragonfire pours at anything in its 17 m reach, bosses first.
- **Dragonfire looks and sounds like a dragon**: each one is twice the size, with wings of fire beating at its shoulders and a mane of flame. It leaves the bow in a blast of fire and a ring of light, and every dragon roars, two rough growls over a rush of fire and a drum.
- **The Frostbinder's own model** walks with her legs apart (they passed through each other).
- **Portals the story hasn't opened** say so on their label (a lock and "sealed", in grey), so a new arrival in Lacuna heads for the town first. The Pale Keep was already shut until its quest; now you can see that before you walk to it.

### A clearer Gale, and the ultimate is the big button (1.16.15)

- **The Gale on the R button** reads at a glance: a bright level rises inside the button with a lit line at its surface, a ring round the rim fills with it, and the art stays dimmed until it's full. Full, the button glows and breathes. Whiteout fills the same way, in frost.
- **R is the biggest button on the bar** for every class. The big one had been landing on E.

### A grace for the Stormborne (1.16.14)

- **The Stormborne** can't be stepped out of in its first 3 seconds, so a double press of R no longer throws it away.

### The Frostblade's guard and Whiteout, and the Blood Pact (1.16.13)

- **The Frostblade, reworked**:
  - **Space is her guard** (Moonlit Riposte) in place of the parry: 1.5 seconds, and every blow it meets is answered by a freezing counter-slash and starts the guard over.
  - **W is Absolute Zero**: a breath of 0.2 s, then ice from the sky on everything within 12 m (3 Hoarfrost and a Shatter). The form goes on after it.
  - **E is Snowfall Waltz.**
  - **R is Whiteout**: every swing and skill that lands fills it (shown on the R button). Full, R: for 5 seconds she vanishes into the snow and flashes from enemy to enemy, bosses first (round to a new side when it's the same one, and along the line that runs through the most of them), ten long downward cuts of 10 m that hit hard. Nothing touches her meanwhile, and the Frostblade ends after.
- **Requiem and Night's Verdict**: you can move and reposition while you're in the shadow pool.
- **The Blood Pact** replaces the Crimson Pact as the Berserker's mastery. It's a passive with its own icon:
  - While you carry it, your health never rises above 49%, but your lifesteal is 5 times over, with no cap (at least 4%).
  - The abilities your subclass lives by hit 40% harder (50% for a Mage).
  - Each subclass also gets a gift of its own: a Sharpshooter's Deadeye fires at once with no draw, 2.2 times as wide and through everything; a Windrunner's Hurricane looses 3 more arrows; an Assassin's Shadowstrike reaches 60% further and every ability heals; a Shadowdancer's shadows copy her blows twice as hard; a Pyromancer's Searing Chain leaps 3 more times; a Frostbinder's Frost Lance is twice as wide and Shatter hits 40% harder.
  - All told, about a third more damage, paid for in health.
- **Dawnbreaker (the Aegis's Q)** stuns (bosses stagger) only with its sweet spot. Its always-on guide is now a soft gold crescent over the sweet spot alone, which turns smoothly after your cursor, in place of the blue cone.
- **The blood sigil**: the Crimson Fiend's demon face is replaced by a painted heart of fire bound in thorned chain, and the same sigil rises over anyone who takes up the Blood Pact.
- **Weapon glows** light the weapon's own painting instead of covering it in a flat colour (the dark scythe looked white under a pale glow).
- **The combo counter** sits by the hero, clear of the quest list and the boss's damage panel.

### The Pyromancer and the Frostbinder dress for it (1.16.12)

- **Their own looks**: once she chooses, the Mage wears her subclass. The **Pyromancer** wears a crimson and charcoal coat with gold flame clasps and embers glowing at the hems, and carries a staff of charred wood whose golden claw holds a captured flame. The **Frostbinder** wears a white and frost-blue coat with ice crystals at the hems and a white fur collar, and carries a pale silver staff crowned with ice crystals. Every move is the Mage's.
- The subclass staff is the same whatever your weapon's rarity. A chosen Keep outfit or an Eternal form still comes first, and the Phoenix and the Frostblade are unchanged.

### Kunai out of the dark, a darker scythe, and warnings you can see on the hills (1.16.11)

- **The Umbral's kunai**: the three hunting shadows are gone (they were three more bodies to move and draw). Instead, every Kunai Storm drives a hand of kunai out of the dark into each of the 3 enemies nearest you in its reach (the Long Kunai's reach, if you carry it), as the Stormborne's arrows fall. They hit as your kunai do (a Long Kunai's Mark too).
- **A new sound** as the Umbral wakes: a breath drawn in out of the dark, a low uneasy drone, and blades drawn all at once (it rang like a doorbell before).
- **The Long Kunai** on a Shadowdancer now hits for 85% of a Starglass Kunai (it was both damages together, and thrown three times a second by Night's Verdict it came to over three times a Shadowdancer's damage). With its Mark it is now about 10% ahead of going without, and its Mark helps the whole party.
- **The Reaper's scythe** is the darker one (black and violet), and it no longer sinks into the ground on low swings: any long weapon tilts just enough to stay above your feet.
- **Warnings on the hills**: enemy attack warnings were drawn at sea level, so on high ground the land hid them. They lie on the land now, and every shape on the ground (yours too) follows the hills more closely.
- **Talents**: Auto-spend is one click (its name says what it does), and Forget this path takes two clicks, not three (a quick second click was being ignored).

### The Reaper's scythe and harvest, and a gentler road to Nightmare (1.16.10)

- **A real reaper's scythe**: the Reaper's weapon is remade (it looked like a pickaxe): a long twisted black shaft hung with thorns, and one huge sweeping crescent blade with a violet edge. It's bigger in the hand too.
- **Reaping Arc cuts twice**: round one way, then back the other.
- **Scythe Throw** reaches 20 m and flies at the enemy nearest your cursor.
- **Final Harvest**: as the Reaper, **half of all the damage you deal is stored on each enemy**. When the Reaper ends, Final Harvest comes by itself and every enemy within 20 m takes all that was stored on it at once (press R to reap it early).
- **Nightmare opens only once The Quiet has fallen** as well as The Unmade on tier V, so the step up from V isn't so sudden. Anyone with Nightmare open already keeps it.

### The Shadowdancer's Verdict and Kunai Storm (1.16.9)

- **Night's Verdict throws your Q, and hits far harder**: from the shadow you throw Starglass Kunai (or the Long Kunai, if you carry it) at the marked enemy three times a second whatever its cooldown, 80% harder, and your shadows throw with you; the Shadowmark then bursts for 70% of what it took (was 35%). It used to throw weaker kunai of its own.
- **The Umbral's hunting shadows:** three shadows stand by your enemies (bosses first) for as long as the Umbral lasts, throwing and striking with you; when theirs falls or gets away, they move on to another.
- **Kunai Storm's kunai show in flight**, as blades, like your Q's.
- **Online, W's indicator goes back to your shadow** while you hold it (a line to it, a ring on it, the view drawn to it), and the SWAP tag shows: the server never said which shadow could be swapped with.

### A quicker dive (1.16.8)

- The Phoenix's Skyfall Dive takes half a second now (was nearly a full second): the climb, the fold and the dive are all quicker.
- **The Phoenix rises over what it flies across** (towers, houses, trees, hills) and glides back down after, instead of passing through them.
- **Parrying shows on the Phoenix** too: its wings flare and a ring of light opens round it (the parry always worked; with the hero hidden it couldn't be seen).
- Flamestep's chasing trails only leave when there are enemies to chase (one each, up to two).

### Lighter fissures (1.16.7)

- Rimestep opens fissures under the **two** enemies nearest where you land, not every enemy near (a crowd made it stutter).

### The Frostbinder, further and faster (1.16.6)

- **Frost Lance** reaches 26 m and is 3 m wide. **Frozen Orb** flies twice as fast and twice as far. **Rimestep** opens a **fissure** of ice where you stood and **under every enemy within 12 m of where you land**; a second later they all burst.
- **The Frostblade:** **Rime Slash** reaches far and looks different blow by blow: a wide crescent (9 m), a rising cross-cut (10 m), then a lunge that drives a road of ice spikes 15 m ahead. **Snowfall Waltz** dashes 14 m, fast, and **two ice doubles dance out beside you** cutting all they pass. **Absolute Zero** is winter called down: a held breath in a column of cold light as a great circle opens round you, then ice falls on **everything within 34 m**, gives it Hoarfrost and Shatters it.

### The Pyromancer reborn, and every form its own sound (1.16.5)

- **Pyromancer:** Searing Chain lashes **every enemy within 12 m at once**, no aiming (it goes the moment you press it). Line of Fire is **twice as wide** (3 m). Flamestep sends **two trails of fire running on after the two nearest enemies**, burning the ground behind them.
- **The Phoenix:** a bigger, brighter bird with fire streaming off its wingtips, and it **flies over trees, rocks and houses**. Q is **Sunwave**: three great waves of fire roll out 22 m, 6 m wide, through everything. **Skyfall Dive reaches 22 m**: the bird beats up into the sky, folds its wings and dives, and explodes on landing. **Burning feathers seek out the enemies near you on their own**, two every half second.
- **Every form wakes with its own sound:** the Fiend's growl and drums, the Aegis's choir and bell, the dragon's roar and horns, a rising gale, the Reaper's scythe ringing out of a hush, the Umbral's swell and glass, the Phoenix's cry through fire, and ice drawn out of the air.
- Fixes: after a map change online, a form's timer no longer stays frozen on the screen. The talent page updates as soon as you confirm a subclass or forget it.

### Dragonsight reworked, and the rings that never faded (1.16.4)

- **The rings left on the ground are gone, for real.** An effect started by another effect as it played (a dragon's burst ring, a delayed dragon) was dropped from the list of things to animate, so it stayed where it was drawn for good. Every effect now finishes and clears itself.
- **Online, shots fly the right way.** The server doesn't send a shot's speed, so the dragons (and other shots drawn from their direction) had nowhere to fly and didn't show. They work out their direction from where they were a moment before.
- **Dragonsight:** hold R and a dragon leaves the bow every half second, **bigger now, and each one roars.** **Q is Kindle**: your next 4 dragons are great ones (70% stronger, bursting over 4 m). **W is Dragon's Gaze**: the pour goes for one enemy first, and it takes 6% more from every dragon that strikes it (up to 60%). Both work while you hold R.

### Painted effects, and a stronger wind (1.16.3)

- **The skill effects use painted textures now**, not drawn shapes: the magic circles on the ground (an arcane circle, and a sun-sigil for the holy and dragon marks), the Shadowmark, cracks glowing from inside, frost, scorch marks and pools of ink, and the flames, smoke, stars, feathers and leaves the effects throw off. All hand-painted, in the game's oil style.
- **Choosing a subclass is two steps again:** pick a path (it lights up, with a click), then press Confirm (the subclass's own sound). A single click no longer gets lost when the window refreshes.
- **The Windrunner gains a lot of damage as the wind now** (about 2.6 times what she does on foot; it was barely more), and **R steps out of it early** whenever you want your bow back. The rest is evened out, so she is a little weaker on foot: the wind is where her damage is.

### Dawnbreaker, further and timed (1.16.2)

- **Dawnbreaker reaches further than Cleave:** 10.5 m, 11.5 m, then 13.5 m for the overhead blow.
- **Its sweet spot shows on the ground** in gold whenever you are the Aegis, toward your cursor, for the next blow.
- **Its cooldown runs from the first blow** (4.5 s before haste), and each next blow is ready a third of the way through it.
- Skill indicators now include the extra reach of Crimson Reach and an Oath (the Berserker's Q looked short with Crimson Oath on).
- **Walk the Keep is on K now** (it was V), so V is Dimension Step in the Wishkeep too, on the dummy.
- The Training Dummy stands out past the plaza now, away from the townsfolk, and its bar no longer overflows with stun pips.

### Readable skill ranks (1.16.1)

- The rank pips under each skill sit on a dark strip now, so they read on any painted icon, light or dark.

### The Phoenix, the Bulwark and the Windrunner (1.16)

- **Pyromancer: you become the Phoenix.** No more mage with wings: you turn into a great bird of fire that glides while still, beats hard as it flies, banks into turns and gives a great wingbeat with every skill. **Sunfeathers** now looses 6 feathers that fan out, then each curves onto a different enemy near your cursor and bursts on it. **Wingbeat** carries you 8 m in a sheet of flame, leaves fire where you flew, and blasts everything where you land back and burning. **Skyfall Dive** comes down like a comet and lands as a sun (a pillar of flame, a ring of fire, embers raining back).
- **Bulwark.** Cleave reaches 9 m. **Whirlwind is wound up while you hold W** (you walk slowly), and let go it spins: fully wound (1.2 s) it reaches 2.2 times as far and hits 2.6 times as hard. **In the Aegis:** Q is **Dawnbreaker**, a three-blow combo (a rising sweep, a shield-edge cut, a great overhead blow that lands far ahead), each blow harder in the outer third of its reach (the sweet spot); Whirlwind comes fully wound the moment you press it; **Aegis Charge stuns bosses too** for a second, on a 1 s cooldown. Hold the Line's text now says what the golden dome is (35% less damage: stand in it), and hovering the form's name over the skill bar shows what any form does.
- **Windrunner.** Q is **Skirmisher**, a passive: every basic attack is a gust (30% more, through everything in its path), nothing to keep up. **Evasive Roll** comes back twice as often, and ability haste can bring it down to half a second (the usual floor is 1 s). Ability haste fills the **Gale** faster. Full, R and **she becomes the wind**: untouchable for 12 seconds, her skills fall quiet, and arrows rain on every enemy within 38 m, ten volleys a second, harder the faster she shoots.
- Evened out again: all eight subclasses deal the same mid-game and at Lv30 Eternal.

### A training dummy in the Wishkeep (1.15.1)

- **A Training Dummy stands in the Wishkeep** (out past the plaza since 1.16.2). Walk the Keep and hit it: the damage meter opens as in a boss fight (damage, damage a minute, your last ten seconds), so you can try a rotation, a talent or a form and see the numbers, or just look at your form's model. It never falls, mends four seconds after your last blow, and its meter starts over after ten quiet seconds. It is put away during a Night. Your hero never wanders over to it on their own.

### Painted skill icons (1.15.1)

- **Every skill has a hand-painted icon now**, the forms' skills too (71 in all), in the same oil-painted style as the loading screens. The Crimson Fiend's demon over your head is painted as well.

### Talents that hit harder (1.15)

- **Every subclass's talents are about damage now**, and each point is worth having: +4% attack damage or spell power a rank (was 2%), +8% to a signature skill a rank, crit damage +8% a rank, and majors worth 10 to 15% a rank. Each subclass has a talent for its form: more damage while transformed (and, for most, a longer form). Points already spent stay where they are; the names changed where the talent did (Heavy Hand, Shield Edge, Iron Turn, Dragon's Patience, Fletching, Gale Arrows, Ride the Storm, Sharpened Glass, Hot Line, Chainfire, Lancer).
- **The road's enemies take a few blows now.** Ordinary enemies have 1.5x health early, 1.8x from level 6 and 2x from level 15 (the Nightmare keeps its five times on top), and bosses have 1.6x (was 1.3x). With the talents, most heroes were killing them in one hit from the Fen on.
- **Evened out again with the talents counted:** all eight subclasses deal the same damage mid-game (about 52k on the level-75 bench) and at Lv30 Eternal (about 132B, up from 80B).
- New: `node test/ttk.mjs` shows how many hits and seconds a hero of each level needs for that level's ordinary enemies.

### Fixes for the new forms (1.14.2)

- **No more black boxes on High graphics.** Some effects (the Sharpshooter's dragons, the Warrior's swings) could leave a bad pixel at their edges, and the bloom spread it into a black square. Fixed at the source, with a guard in front of the bloom in case any other effect ever does it.
- **Rings no longer stay on the ground.** One effect that went wrong used to freeze every effect on screen, for good and onto the next map. Now only that one effect goes, and changing maps clears them all.
- **Forms online.** On the server your screen never switched to the form's skills: the bar, the icons and the descriptions stayed the old ones, and held skills (Dragonfire) could only be tapped. They follow the form now.
- **Dragonfire (Dragonsight R):** hold R and a dragon of fire leaves the bow every half second, for as long as you hold, at the same damage per second as before. A gold reticle marks the enemy it is locked on; Q and E still work while you pour. Its own icon too.
- **Cast Shadow:** while your shadow stands, W always trades places with it (a ready W used to throw a new one unless you aimed right at it). The button says SWAP while it can.
- **Long Kunai in the Umbral:** Kunai Storm becomes a fan of Long Kunai (they fly far, pass through enemies and Mark them), and the kunai are easy to see in flight.
- **The Aegis and Frostblade models walk with their legs apart** (their knees passed through each other).
- **No rest after a form.** R's own cooldown (which ability haste shortens) is the only wait, so with enough haste you can stay transformed. Damage at Lv30 Eternal is evened out again across all eight subclasses.

### Burning crescents (1.14.1)
- The Berserker's crescents (Crimson Reach, and the ones a fed spin throws) are blades of red light now: a glowing edge, embers and smoke torn off behind them; in the Crimson Fiend, they burn.

### Forms: every subclass has a bossing mode (1.14)

Every subclass now has a **form**: a new model (androgynous, made for it), its own weapon where it fits, and a new Q W E R for a while. The timer shows over the skill bar. When a form ends, the base skills come back, and the form rests 22 s (haste does not shorten it) before it can come again. Every skill, old and new, now draws with real effects: sweeping slashes, shockwaves, trails, fire and frost on the ground, a dragon of light. A **combo counter** counts your hits in a row at the right (Settings can turn it off). Design: `docs/design/kits-2.md`.

- **Berserker**: Q is **Bloodletter**, which feeds Whirlwind: press it while you spin (or just before) and the spin lasts longer, hits harder and throws crescents. Two presses a spin, no mashing. **Crimson Oath** wakes the **Crimson Fiend** (horns, a demon over your head, a blade of black iron): Hellcleave, Inferno, Demon Leap, for as long as the Oath burns.
- **Bulwark**: Hold the Line raises the **Aegis** for 12 s: Shield Bash, Aegis Charge, and Judgment to end it.
- **Sharpshooter**: Deadeye is a **dragon of light**, every 18 s instead of 40 (lighter), and leaves a **Wyrmmark** on what it hits (two after Steady Breath). Three on one enemy wake **Dragonsight** for 12 s: Wyrmfang (one heavy arrow, no ricochet), Wyrmstep (a blink), and **Dragonfire**: hold R to pour small dragons at the enemy under your cursor.
- **Windrunner**: every arrow that lands fills the **Gale** (on the R button). Full, press R: **Stormborne** for 12 s (Gale Hop, Tempest Volley, Cyclone).
- **Assassin**: R is **Requiem**: melt into the shadow (untouchable) and strike the marked enemy 5 times, each heavy. You come out as the **Reaper** for 12 s, with a scythe that reaches far: Reaping Arc, Scythe Throw, Death's Stride (an untouchable dash), Final Harvest.
- **Shadowdancer**, fewer buttons: Q **Starglass Kunai**, W **Cast Shadow** (throw your shadow; W again swaps with it), E a plain Nightstep. R **Night's Verdict**: blink to an enemy, sink into the shadow (untouchable) and the kunai fly on their own, every shadow throwing too, until its Shadowmark bursts; then the **Umbral** for 10 s (Kunai Storm, Eclipse).
- **Mage**: Fire Bolt, Frozen Orb, Starwake and Meteor are faster, and the Orb and Meteor much bigger.
- **Pyromancer**: Q **Searing Chain** (auto-aimed, leaps between burning enemies), W **Line of Fire** (hold W and draw on the ground; let go and it burns), E **Flamestep** (a blink that leaves fire), R **Phoenix**: 12 s reborn in fire, wings and all (Sunfeathers, Skyfall Dive, Wingbeat, Rebirth Nova).
- **Frostbinder**: Q **Frost Lance**, E **Rimestep** (an ice double that bursts), R **Winter's Edge**: a sword of ice for 15 s. Slashes turn enemy shots back: Rime Slash (a string of three), Snowfall Waltz, Moonlit Riposte (a counter stance), Absolute Zero.
- **Mastery**: borrowing from the Berserker is now the **Crimson Pact**: pay in blood and wake your own form at once (or hold it longer). A borrowed shade (the Shadowdancer's) copies form skills too.
- **Balance**: with every slot a level 30 Eternal, every subclass now deals about the same to a boss (the bench, `ETERNAL=1 node test/bench-dps.mjs`). The weaker ones were raised to meet the strongest, growing with the Eternal levels you wear, so the road there is unchanged. Bosses below the Nightmare tier have 30% more health and hit 12% harder. Boss warnings have a bright rim and fill as the blow comes; their shots glow, and their blows land with real effects.

### Immortals are safe (1.13.18)
- **Feed my Immortals**: a button in the Eternal tab feeds the unlocked Immortals already in your gear box to your Eternal gear: to the piece auto-feed names first, else always the lowest-level piece that isn't full, so levels spread evenly. Auto-feed itself still only takes new Immortals.
- **A check before Immortals are scrapped**: Shift-click, Scrap everything, and the blacksmith's scrap button now ask first. The Scrap button only arms after a second, Cancel has focus (a stray Enter cancels), and "Feed them instead" is the highlighted choice. "Don't ask me again" turns it off; turn it back on beside Never scrap.
- The blacksmith's "Scrap bag items that are not upgrades" now keeps locked pieces and your Never scrap rarities (it used to scrap Immortals too).

### A Step that misses nothing (1.13.17)

- **Dimension Step marks everything joined to you first.** Every foe in reach of you is marked, then every foe in reach of any of those, and so on until nothing new turns up. Only then do you start stepping, always to the nearest marked foe you haven't reached yet, leaving a string behind each step. Nothing nearby is missed, a boss included if anything leads to it, and there are no pauses: the Step lasts as long as its steps, then the flourish and the cuts.
- **They Followed Us In** asks for 4 Spindle Knights instead of 8 (they come back slowly).

### Every map on foot (1.13.16)

- **Every map can be walked to through the white portals**, not just reached by Waygate:
  - **Votum:** Asterfell from Sunscar Dunes, the Starwell from Starfall Sanctum, the Shattered Wilds from Stormspire Cliffs.
  - **Lacuna:** the Tear and the Pale Keep from the Tear Glade, the Pale Keep's throne room from the Pale Keep, the Drowned Archive from the Brightwater Road, the Ash Den from Cairnfold Hills, and the Ash Court and the Broken Circle from the North Watchtower.
  - Each has a portal back the way you came.
- A portal to a map the story hasn't opened yet (or a higher world tier's) says what opens it, as the Waygate does. (The Deep and Caelum are still reached by the Verge's crossings.)
- **The Waygate and waystones take you to any map a quest of yours needs**, even one you haven't been to yet.

### Livelier emotes, drawing your weapon, a tidier HUD (1.13.15)

- **Emotes have more snap.** Each plays a little quicker (Wave, Yes and No most of all), so they read clearly from across a square.
- **A new emote: Disappointed.** Your hero lets out a long sigh, slumps, drops their head and slowly shakes it.
- **Clapping hands meet.** As the hands come together they're drawn to each other, so they actually clap.
- **Emoting puts your weapon away**, sheathed or slung with the same animation as walking (no animation if it's already away).
- **Drawing your weapon is animated too.** It used to jump from its sheath to your hand. Now the hand goes to the scabbard and draws it: quickly when you attack, more slowly when you simply start to run.
- **The emote wheel (X) is just emotes and stickers.** Looks, companions and titles are in your Inventory's Cosmetics tab.
- **Tidier HUD buttons.** Two rows of four: Inventory, Talents, Journal, Ex Voto, then **Emotes (X)**, Help, Menu, and the Festival when it's on.
- **Border lights keep their place.** The light running round a worn cosmetic, an Immortal or an Eternal piece used to jump back to the start whenever the window redrew (wearing something, rerolling). They all run on one clock now.
- **The Wishkeep's title** read "next: Night 42 ([ ])". It now says "[ or ] to change".

### The Inventory, and the Loom's own tools (1.13.14)

- **The window Tab opens is now the Inventory.** It holds the *Gear*, *Eternal*, *Loom* and *Cosmetics* tabs, so "Gear" means only the tab of what you wear and carry. Help and the game's messages say Inventory too.
- **The Loom gets the Gear tab's tools:**
  - **Weave the best** fills every socket with your best threads (by rarity, then value) and spreads the same kinds across your skills so they make Patterns.
  - **Never unravel** a rarity: tick it and *Unravel every...* and auto-unravel leave those threads alone.
  - **Auto-unravel new threads** up to a rarity: they turn straight into Skeins as they drop.
- **The festival stall updates as you buy.** Online, a purchase lands a moment later, and the stall didn't redraw until you reopened it.

### Buff skills grow with their ranks; the Surge gets its own bar (1.13.13)

- **Skills that deal no damage now grow with their ranks.** Evasive Roll's attack speed, Nightstep's and Ambush's boost to your next ability, and Skirmish Step's quick shots get +3% of their effect per rank (Beyond ranks too), instead of a "+6% damage" that did nothing for them. Their tooltips and the trainer say so.
- **Clearer Beyond text.** "Every five Beyond ranks it looks a little more like what you are" now says what actually happens: the skill's effects grow grander to look at, at Beyond ranks 5, 15 and 25.
- **The event Surge has its own bar.** While a world event is on, an ember-and-gold *Surge* bar sits over the skills and shows when V can cut again. Dimension Step's violet bar dims and keeps its charge for after the event, so the two are never confused.
- **Help (?) is simpler too.** The notes on drops and the Loom have a short version, with the full one on Shift (or with Detailed on). Mending's note now includes Eternal Mending.
- **Dimension Step draws its strings as you go.** It used to draw every string at once, before the first step. Now each step leaves its own string behind, and they all snap when the cuts land.

### Gear while walking the keep, and a sharper Step (1.13.12)

- **Dimension Step goes for the boss.** While a boss is alive on the map, each step goes to the foe in reach that is closest to the boss, and takes the boss as soon as it's in reach, so the chain can't wander off the other way. When the chain runs out, it picks up again from an earlier step, so the foes it passed on the way are taken too.
- **No more waiting at the end of a Step.** It used to last a fixed 2.4 seconds, so after a short chain you stood running on the spot. Now it lasts as long as its steps, then a short flourish: you're back where you began, a final cut is drawn, every string snaps taut to you and the moment closes in. Then every cut lands.

- **Tab opens your Gear window while you walk the keep (V)**, between nights. The over-the-shoulder view stays, with your hero moved left of the window so you can see them, so you can try cosmetics on and see them up close. (Tab still picks the next target in a night and in the Seraph.)

### Auto-feed that feeds, and cosmetics that make sense (1.13.11)

- **Auto-feed and the Eternal form box keep your choice.** Online, the Gear window redrew whenever your bag or a quest changed, which happens all the time in a fight. That closed the drop-down under your pointer and lost your pick, and right after a change it briefly showed the old choice, so it took several tries. Now it shows your choice at once and doesn't redraw while a drop-down or box is in use.
- **Auto-feed actually feeds.** It skips any Immortal that would be an upgrade for you, and a young Eternal often scores lower than a fresh Immortal, so nearly every Immortal counted as an "upgrade" and went to your bag. Where you wear an Eternal, an Immortal can never replace it, so it is now fed. *Never scrap* has nothing to do with auto-feed, and the note beside the setting now says so.
- **Outfits and the Eternal form.** The Eternal form covers any outfit, so while it shows, the outfits in Cosmetics are greyed out. Wear or Try on one and you'll be asked to take the form off first, with a button that does both.
- **What you wear stands out.** A worn cosmetic has a light running round its border.
- **One click per Waygate button.** Choosing a difficulty played a second click (and online, a third when the server answered), and redrawing the window under the pointer played a hover tick. Now it's one click.
- **The Deep's and Caelum's tabs count their quests** (◆ n), like the others.

### A Step that chains, and waking in Sunmere (1.13.10)

- **Dimension Step chains from foe to foe.** It used to mark only the foes within reach of where you pressed V. Now it steps to the nearest foe in reach, then to the nearest unmarked foe in reach of *that* one, and so on until nothing is left in reach of the last. A crowded map can be cleared end to end. It always takes at least four steps: a lone boss is stepped round four times. Then every cut lands at once, as before.
- **Fall in Lacuna, wake in Sunmere.** Being knocked out on any Lacuna map now sends you back to Sunmere instead of Haven.

### Quest marks that say what kind (1.13.9)

- **Every map a quest needs is marked** on the Waygate, the waystones, and the Deep's and Caelum's panels. Before, only some goals were: a quest to beat foes that live on two maps (*Word Gets Around: The East Road*), someone to find, a choice to make, or a boss in Caelum showed nothing.
- **An icon for each kind of quest**, in its colour: ✦ Main Story, ✚ New Content, ❖ Side Story, ! Side Quest, ↻ Repeatable, and a green ✔ on the town where a finished quest waits to be handed in. Hover an icon to see its quests and what each one asks.

### Eternal forms move better, Nightmare bites tanks, an easier Journal (1.13.8)

- **The Archer's Eternal form runs properly.** Her run kept her arms stiff against her chest and her feet barely left the ground. She now uses the same run as the Mage's Eternal form. Both Eternal women also walk like their everyday selves, and the Mage's Eternal form no longer stands with her arms held stiffly out.
- **Eternal forms' skills leave a mark.** Every Q, W, E and R in an Eternal form opens a white and crimson ring under you, with crimson and gold sparks rising from it, and an answering ring where the skill lands (with a trail on dashes and shots). R is bigger: a column of light and a wide ring.
- **Nightmare: every blow's share of your max health is now true damage, added to the blow.** Before, it was a minimum that armour softened, so tanks barely felt big attacks and could outlast bosses. Now armour and damage reduction don't lower it: 12% of your max health for a quick blow, up to 45% for a long wind-up. Taking more damage (a frenzy) makes it more. No single hit takes more than 60%, so at full health you can't be one-shot, but when you're already low you can. Nightmare's card says so, and the rest of the card has been checked against the game.
- **Eternal Mending.** Once you take Act IV's *The Fourth Thread*, three Immortal threads and 2,000 Skeins mend into an **Eternal** thread (two kinds in one). It's a slow grind for more power, and a reason to keep your Immortals instead of unravelling them. *Let go* (giving up a thread to end a fight) won't be added: the story never asks you to give up power.
- **The Journal holds still.** The window keeps its size, and the quest list and each tab scroll on their own. Quests are grouped by kind (Main Story, New Content, Side Story, Side Quest, Repeatable). Each one can be **pinned** (it shows in the tracker's Focus tab) or **hidden** from the tracker (it stays in the Journal, under *Hidden from the tracker*). *What the road remembers* is now **Glimmers found**.
- **Quest glimmers are marked.** While a quest wants a glimmer, it pulses gold with a ◆ on the minimap, and its label says ◆ A glimmer.
- **Waygate difficulty.** The Deep, Caelum and Lacuna are always built on World Tier V, so on their tabs the row is just **Standard** or **Nightmare**. Tiers I to V show only on Votum's tab. Nightmare is never called "World Tier VI" anywhere now.
- **Ex Voto's simple view is useful on its own.** It shows how to beat each enemy and a short list of everything it does (Parry or Dodge for each move). The detailed view adds warning times, drops and Odile's longer notes. The Deep's and Caelum's panels also have short Simple text now.
- **The Cinder Imp scurries.** It has no run of its own, so its walk is played fast enough to keep its feet on the ground instead of gliding.
- **The Nightmare Board is in every town:** Haven, Sunmere and the Wishkeep. Its pulsing ring is replaced by a beacon: a crimson shaft of light you can see across town, a gold and crimson sigil with a crescent turning over the board, shards circling it, and embers rising.
- **A story's closing scene plays before "Done".** After Vesper (and every quest with a closing scene), the "Done. Return to..." banner and chime now come once the scene has finished, not on top of it.
- **Enemies wade too.** In ponds they sink in to the waist and leave ripples, like you, instead of walking on the water. Floating things stay up.
- **The Dimension Step bar stays still while it fills.** Only a full bar moves and glows. Before, it kept breathing after being used.
- **The Warrior board's top score is corrected.** Ko Ko's own Berserker run (13,687.78 Essence) came after levelling on EXP from a test build, so it now reads about 13, where it belongs.
- **No spoilers on the Tear.** Its Waygate line and its loading painting gave away what happens there before the story did.

### One painting per journey (1.13.7)

- **Each journey shows one painting from start to finish.** A trip opens the loading screen twice behind the scenes (once to build the map, again while its people load), and each time it picked a new painting, so on a quick trip one flashed by and was replaced half a second later. Now the painting stays until the screen closes. If another loading screen opens within a moment of the last one closing, it keeps the same painting too.

### Fifty-nine paintings (1.13.6)

- **The full set of loading paintings: 59 in all.** Every region in Votum, the Deep and Caelum, the darker places (the burning Seam, the empty naming-day hall, the nursery), and the people you'll meet, from Bram at his anvil to Thessaly in the archive. You won't see the same one again for about 30 journeys.
- **All of them are hand-painted in oils** (brushwork, canvas, lived-in detail), so they read as paintings, not photos or smooth renders. A fine grain sits over each one.
- **No more blank first.** The next painting is chosen and loaded in the background while you play, so the loading screen opens with it already there. The first one you see when the game opens is usually ready too.

### Loading-screen paintings (1.13.5)

- **The loading screen shows a painting of the world**, a different one each time and never one of the last few. It drifts slowly behind the bar, with its name and a line of lore. Some are landscapes, some show the world's darker side, and some show a person you'll meet. Travelling sometimes shows a painting of where you're going.
- The first eight: Greenwood Trail, Haven at Frostlight, Sunmere, what was Votum, the road at dusk, Elder Wren, Rowan of the Iron Hounds, and the four heroes. More to come.

### Invite or ask to join (1.13.4)

- **Each party member shows Online or Offline** beside their name in your party list. Members who are offline stay in the party.
- **Two ways in.** Someone with no party gets **Invite to party**. If you aren't in one either, you lead the new party. Someone already in a party gets **Ask to join**: the request goes to that party's leader, who can **Let them in** or say **No**. (Joining one party leaves the one you were in.)
- **Anyone in a party can invite.** Only the leader can remove someone or hand on the lead.

### Patience where the fight is (1.13.3)

- **An enemy you're fighting no longer gives up on you.** While it has been hit in the last 6 seconds, its patience (and its leash) counts from where its attacker stands, not from its home. An archer can kite it back without watching its patience run out and its health reset. Leave it alone for a few seconds and it goes home as before, and no camp follows you more than 90 m from where it lives.
- **The gold buttons** (Resume, Play online and the like) have an engraved double edge, a brushed-gold grain, engraved lettering, and a filigree flourish either side.
- Changing class online now says you stay in your party (it said they may need to invite you again).

### Difficulty stays (1.13.2)

- The Waygate's difficulty row stays above the tabs when you switch tabs. It used to vanish after the first switch.

### Corners that stay put (1.13.1)

- A panel's gold corner brackets stay in its corners when it scrolls (Settings, for one). They used to scroll away with the text.

### Parties that last, a look of its own (1.13.0)

- **Parties last.** Changing class or going offline keeps your place: you're back in your party when you return. Only *Leave the party* takes you out. Your party is listed in the players panel (<kbd>O</kbd>), offline members too. The **leader** invites, can *Remove* someone and can *Make leader* someone else. While the leader is away, the first member online acts for them. (The server keeps parties in memory, so a server restart still ends them.)
- **Name tags.** Your name and title show over you as well as over others when you have company. *Settings → Name tags* (names and titles, names only, or off), or click **Names** at the top of the screen. Near a living boss they shrink, fade and drop their titles.
- **Enemy health you can read.** Taller bars with a light edge, a brighter red, quarter marks, and a white trail that shows the damage you just did. Elites, rares, bosses and everything on Nightmare also show how much is left as a number.
- **Cosmetics with presence.**
  - **Weapon glows** shine brighter, each with an aura of its own kind: fire glows throw sparks, spore glows drift motes, void glows spiral wisps, frost glows drop glints, and star and gold glows twinkle.
  - **The Royal Mantle** has an ermine collar, a double gold hem and a crest. It follows your chest as you move and hangs clear of your back and legs, so you no longer show through it.
  - **Four walking companions**: the Hearth Pup (level 25), the Ember Fox (World Tier III), the Frost Hare (World Tier IV, it hops) and Mossback the tortoise (be reborn once).
  - **Try on** lasts until you stop or leave the Cosmetics tab, instead of 12 seconds.
  - **Plain:** with it on, a chosen look says *chosen · hidden*, and *Wear* asks whether to turn Plain off. Before, it silently turned into *Take off*.
- **A look of its own.** Panels are night blue with a little starlight, a gold hairline and corner work. The main buttons are gold and the rest are night glass. Hovering lifts a button and sweeps light across it.
- **Sounds.** A soft tick on hover and a warmer click. Each class has its own sound when picked: steel for the Warrior, a bowstring for the Archer, two blades for the Rogue, a chime for the Mage.
- The *Delete character* button is readable again (it was red on red).

### Waygates by world, difficulty up top (1.12.9)

- **The Waygate's first tab is the world it stands in.** Haven's Waygate opens on **Votum** (the tab that was "The World"), and Lacuna's on Lacuna. The other worlds follow in the order the story opens them.
- **Difficulty has its own row**, above the tabs: I to V and **Nightmare** side by side, with no "World Tier VI". Nightmare's card opens with *What's Nightmare?* and closes again.
- **Detailed can always go back to Simple.** The switch is in the head of the Gear window and the Waygate. Before, it vanished once you switched, as it sat inside the simple text.
- **Reflective elites** send back at most 10% of your max health a second. Fast attacks used to take you to 1 at once.

### Simple or detailed (1.12.8)

- **Explanations: Simple or Detailed** (Settings → Display). Simple, the default, says what you need to play. Detailed adds every number and rule. Either way, **hold Shift** in any window to see the detailed version for a moment, or click the *Simple · Shift for more* switch on a panel to flip it.
- Simpler so far: the **Loom** (a short intro; the Step's milestones you have and the next one), **Nightmare's** card (two sentences, the table and what it pays), the **Eternal** tab, the **stats** list, and **item tooltips** (lore and rule notes on Shift).
- The Loom no longer shows the Step as "191.99999999999997 seconds".

### A tidier Gear window (1.12.7)

- **The head:** the title and Close on top, then every currency on one row of chips. Big numbers are shortened (2.28B, 6.32M), and the full figure is on hover.
- **The tabs** (Gear, Eternal, Heroes, Loom, Cosmetics) have their own strip, underlined in each one's colour. When there are more than fit, it scrolls sideways (arrows, or the mouse wheel) with faded edges. **All** opens every system you have as a grid, each with a line on what it's for, so you can jump straight to one.
- **The title screen:** the old *Echo Ring · offline* button is gone. The Ring has been in Haven since 1.9.23.

### Waygates by region (1.12.6)

- **The Waygate in tabs:** Lacuna, The World, The Deep and Caelum, each on its own tab instead of one long scroll with Lacuna at the bottom. It opens on the part of the world you're standing in. From Haven it opens on the last tab you used (Lacuna, to begin with).
- **Named gates:** Sunmere's gate is now *Lacuna's Waygate* (and opens on Lacuna), and Haven's is *Haven's Waygate*.
- **◆ Quest maps first:** a map one of your quests needs you on is marked ◆ with the quest's name and moves to the top of its tab. Each tab shows how many it has.
- **The quest list** (under the minimap) no longer fades out its last row half-cut: it shows the rows that fit whole, then "3 more below". Click that line to open the journal.

### Mends count too (1.12.5)

- **Mended** (Act III): a thread you mended before taking the quest now counts. Mending opens a quest earlier, so this was easy to hit. (It counts mends from now on: if you mended before 1.12.5, mend once more.)

### Patterns already on count (1.12.4)

- **The Fourth Thread** (and Act III's **Patterns**): take the quest with that Pattern already woven, and it's done at once. It used to wait for you to weave something again. If yours is stuck that way, it is fixed the next time you load in.

### Act IV, read again (1.12.3)

- Juni's *Footsteps* now sends you to the Loosening, where the Remembered actually are (it said the Seam).
- Corve's *The First Through* describes Orison right: things fall where you were standing, it doesn't stand there itself.
- Maelis stops in the middle of a sentence, not "the middle of the word".
- The Casebook's pages for the Remembered and the Uncalled describe everything they do (the Uncalled doesn't come back behind you: it steps in beside you and opens amber under your feet).

### Slams you can feel (1.12.2)

- **The Lacuna:** knocking a beast into a tree, rock, wall or barrel has a proper slam again: "Slam!", a shake, a thud, and the coach counts it as learnt. Since 1.5.1 it had shared a name with a skill's ground slam, so all of that was skipped (and it drew a broken ring instead).
- New tests for Held Breath and Shared, the Step's last two milestones.

### After the chapter (1.12.1)

- Orison is easier to see against the pale ground of the Loosening.
- Once Chapter 2 ends, the Story so far no longer looks finished: the page after the last one is blank, waiting to be written on.
- A new line from Ilse after the end, and Rowan's morning question makes sense again.
- Orison's descriptions now match how it looks (it was described with the Weight's many hands).

### Chapter 2, Act IV: Letting Go (1.12.0)

The end of Chapter 2. With your thread back, the last moment has started to move, and things are coming through from behind the woman in white and gold. Eight quests follow Act III, from Rowan, Juni, Thessaly, Corve, Sorrel and Ilse.

- **Two new maps.**
  - *The Loosening*, off the Seam: ash falling like late snow. Its foes are the Remembered, who strike where you were a moment ago, and the Uncalled, from behind the wall.
  - *Where She Holds*, past the Last Moment.
- **Orison, the First Through:** wherever you stood a moment ago, something falls. Keep moving on and never double back.
- **The Weight:** whatever has been pushing on the wall. It fights with everything the chapter has taught you: a binding thread, held marks on a tick, the floor coming apart, and your own footsteps. Three times it shuts itself away, and **her light** opens on the floor near you. Stand in it for two seconds to break the shield.
- **The Loom:** a fourth socket on every skill, and a new quest for a Pattern on all four. **The Step goes to 100:** *Held Breath* at 90 (after a Step, the gauge starts a quarter full) and *Shared* at 100 (your Step gives nearby allies a quarter of a gauge).
- **New models** for Orison and the Weight.
- A story moment no longer shares the screen with a tip: the tip waits underneath until the moment ends.
- It ends the way a good story chapter should: with one thing settled, and more questions than before.

### A waiting boss Dooms no one (1.11.11)

- **The Nightmare card says what bosses really drop.** It promised "double loot". In fact Chapter 1's bosses give half as much again from their hoard (less in the Deep), and only they have the better Immortal. Lacuna's bosses drop as on any tier. The card says so now, and adds that a longer Dimension Step earns more Essence an hour.
- **Fixed: a story boss waiting in its room could still Doom you.** Bosses Doom anyone who stands idle within 26 m, and from World Tier II on a timer as well. You arrive in the Last Moment about 20 m from Maelis, so reading her scene could cost you a Doom. A boss that's waiting for you now casts nothing until the fight starts.

### Foes without a fall of their own go down properly (1.11.10)

- **A foe whose model has no death animation (the Stalker, and the Frost Wolf that shares it) now goes over onto its side when it dies,** then sinks away. Before, it stood upright until the ground took it.

### A version bump (1.11.9)

- No change to play. This makes every open page pick up the newest build: two changes after 1.11.8 (the performance changes listed there, and groundwork for Act IV) went out under the same version number.

### The Step past 50 costs less (1.11.8)

- **Smoother on modest computers:** the Stolen Step's grey filter only exists while it shows, and on Low and Very low graphics the HUD buttons no longer blur what's behind them.
- **The Step past level 50 costs much less.** Each level past 50 now costs 4% more than the last, instead of 10%. All of 50 to 75 is about 76,000 Skeins rather than 190,000: at a good pace in the Seam (*Stopped Clocks* again and again), about 13 hours rather than 32. Levels up to 50 cost the same as before.
- **A boss that was waiting for you stirs** with a sound and a line when the fight starts, for everyone there.

### Dreadless kept, and a title for Acts II and III (1.11.7)

- **Fixed: the Dreadless title could be lost.** It counts every boss beaten on Nightmare, and 1.11.3's four new boss stickers added four bosses to it. Dreadless is back to the twenty it was earned on, and a new title, **Unheld**, is for beating the Seneschal, the Regent of Ash, the Clockless and Maelis, Thread-Bearer on Nightmare.
- **Fixed: this week's hunts changed in the middle of the week.** They are chosen from the bosses with stickers, and 1.11.3 added four. The hunts are back to what they were (this week: the Cinder, Desiderium and the Walking Cairn), and new stickers are kept out of the hunts from now on.
- A few lines in Act III read more clearly: why Rowan can't follow you into the Last Moment, the small bed in the Seam, and Maelis's footprints.

### Boss scenes play in the boss's room (1.11.6)

- **A boss's opening scene now plays when you walk into its room, not when you accept the quest in Sunmere.** That covers the Seneschal, the Regent of Ash, the Clockless and Maelis, Thread-Bearer. Before, "The throne room is open to the sky..." played in the middle of town.
- **Those four bosses wait for you,** watching from their rooms, until you come within a few metres or strike them, so the scene isn't read under attack. You choose when the fight starts.
- **Fixed: arriving in the Seam and in the Last Moment played no scene.** Both now do.

### V tells you why, and the story so far reaches Act III (1.11.5)

- **"Hold V" only shows where V's surge actually reaches.** In a Breach, meteor or shrine, the event line said "hold V" anywhere on the map. But the surge only reaches about 30 m past the event, and further off V did nothing at all. Now the line says how much closer to get, and pressing V out of reach says how far away the event is.
- **Pressing V before Dimension Step's gauge is full says how charged it is,** instead of doing nothing.
- **The journal's Story so far now tells Acts II and III** in plain words: the Pale Keep, the Regent of Ash, the Seam, and the last moment.
- **Talking to someone lists a reward waiting first, then the main story, then side stories, then repeatables.** A new act's quest no longer sits under every older side story.

### The casebook reaches the Pale Keep (1.11.4)

- **The casebook has a new page group, *The Pale Keep*,** for Acts II and III: the Unwoven, Courtiers, Spindle Knights, Ink-Wraiths and Drowned Clerks; the Stilled and Hourglass Sentinels; and the Seneschal, Maelis (both fights) and the Clockless, with hints and tips like every other boss.
- **The Seneschal, Maelis and the Clockless have lines in their fights** (the Clockless's are what you see, not what it says: it has no voice).
- **The Loom marks a skill button with ✦ when weaving that thread there would make a Pattern,** and its tooltip says which.
- **Fixed:** a hero knocked out while held by the Stolen Step, or moved to a new map, could still be held when they got up.
- **The story agrees with Chapter 1.** Before Thread-Bearer, Maelis said the woman in white and gold held the moment "so nothing she loved could be taken", as if the wish still held, but you gave the wish back in Chapter 1. Now she says the wish is long gone, and she holds the moment anyway, by her own will. Two smaller lines were fixed the same way: Maelis no longer calls the Pale Keep's floor her mother's (it isn't), and Thessaly says the court wanted the heir *gone*, as Chapter 1 tells it.

### The Clockless's hand, and Nightmare wins that count (1.11.3)

- **Fixed: a Nightmare win over the Seneschal, Maelis (either fight) or the Clockless counted for nothing.** It added no kill record and no progress on a "beat a Nightmare boss" job. Act II's bosses never had a sticker, and a Nightmare win only counts for a boss with one. Each now has its own: *Name, Please*, *Hold Still*, *Tick Tock* and *Wait For It*.
- **The Clockless's hand is on the floor.** A long gold hand sweeps round it once between ticks, so you can see the next one coming without counting. It shows from its first tick.
- **Its late "still ring" is held too:** a ring of marks round it that lands on the tick, like everything else it does. Only its close swipe lands when it's made.
- **The Seam's ash hangs in the air,** barely moving. The tick's flash is softer, and a Hourglass Sentinel's tick is only heard near you.
- **Online, a hero held by the Stolen Step (or Mind-Locked) no longer seems to walk on their own screen** and snap back.

### Small fixes, and Help explains the Loom (1.11.2)

- **Help (the ? key) now explains the Loom** once you have it: Threads, lengthening the Step, Patterns and Mending. Help is rebuilt each time it opens, so it follows the story.
- **Fixed: "Thread found" in the feed showed a raw `<span>` tag** around the thread's name. The name now shows in its rarity's colour.
- Behind the scenes, for Act IV: *Footfalls*, an attack that marks where each hero stood a moment ago (keep moving forward and it never catches you). Not on any foe yet.

### Tapping V in an event works every time (1.11.1)

- **Fixed: in a Breach, meteor or shrine, tapping V about once a second only surged on every other tap.** The surge comes once a second, and a press exactly a second after the last was refused by a hair of rounding, so half the taps seemed to do nothing. (Holding V was fine: the key repeats.) Every tap with a foe in reach now surges.

### Chapter 2, Act III: The Seam (1.11.0)

Maelis took a thread of you through the door behind the throne. It was your Step. The door won't shut while it's on the other side, so the Hounds go through, into **the Seam**: Votum's last day, held still moment by moment. Eight main quests follow the Regent (from Sorrel, Rowan, Ilse, Juni, Thessaly and Corve), plus **Mended** (Ilse) and the repeatable **Stopped Clocks** (Corve).

- **Two maps.** *The Seam* (behind the Unspun Throne), with the Stilled (courtiers who move in held moments: still, then a lurch), Hourglass Sentinels and Spindle Knights; and *The Last Moment*, for the act's last fight. New look (pale stone, brass, fire caught mid-flicker) and a new song, *Between Two Seconds*.
- **The Clockless.** Its attacks don't land when they're made. They wait on the floor, filling, until its **tick** (every 5 s), and then all land at once. Read the whole floor and find the gap. Right after each tick it has to wind itself back up: for 1.5 s it starts nothing and **takes 40% more damage**. The Hourglass Sentinels keep a smaller tick of their own, so you learn it first.
- **Maelis, Thread-Bearer.** With your thread she can **stop time on you**: you can't move while she marks cuts around you, and they land a moment after time restarts. **Parry as it restarts** to turn them all (a parry pressed in the last moment of the hold is kept). Or, with a full gauge, **press V inside her stopped moment**: you Step, and her cuts never land. The screen greys while she holds it, and a V pulses when you can break it.
- **Patterns (the Loom).** The same Thread kind on two skills gives its 2-pattern; on all four, its 4-pattern too. Shown in the Loom, green when on. For example: Keen +5% damage, then +15% to bosses; Swift −5% cooldowns, then each skill used takes 0.3 s off the others; Echo repeats at 55%, then an echo can echo again.
- **Mending (the Loom).** Three spare threads of one rarity (Common to Ancient) plus Skeins make one random thread of the next rarity, up to Immortal. Eternal still only drops.
- **The Step to 75.** Thread-Bearer lifts the cap from 50 to 75, with two new milestones: **Afterstep** (60: for 4 s after a Step, skills come back 50% faster) and **Twice** (75: the Step's cuts land twice, the second at 40%). Level 75 is 705 seconds of measured boss damage per Step.
- **New models** for the Clockless and the Hourglass Sentinel.
- **Fixed:** feed messages that name a key (such as the tether's "cut it with V") showed the raw `<kbd>` tag. A clumsy loading tip about auto-scrap is clearer.

### The surge in events works as it says (1.10.5)

- **"Hold V" in a Breach, meteor or shrine now reaches 14 m**, the same as Dimension Step; it was 9 m. From where people actually fought, V often found nothing near enough and seemed to do nothing.
- **Foes cut down by the surge never burst.** On a Volatile week they did, all at once at your feet, which could knock out a hero who did exactly what the event said.
- **When nothing is in reach,** the hint now says how far the surge reaches and to get closer.

### A freeze-on-arrival bug fixed (1.10.4)

- **Fixed a rare error on arriving at a map.** It came up now and then in the automatic playtests, on the Sky Road, Wanting, the Ashen Deep and others, since 1.9.37. A material could change while its shaders were still compiling in the background, which threw an error nothing could catch. The background compile now carries on past it.

### Every major boss gets a signature (1.10.3)

Each major boss now has an attack of its own, built from Act II's tricks and two new ones:
- **Cages**:
  - **The Warden** (*Lockdown*), **the Cinder** (*Pyre*), **the Rootmother** (*Root Prison*) and **Ianitor** (*The Door Shuts*) raise a ring of stone round where you stood.
  - The floor inside erupts a beat later, and you can't walk out through the stones.
  - Get out while it winds up (a dash does it), or dash through the eruption. Spend your dash early and you're caught.
- **Spirals**:
  - **The Unmade** (*Lullaby*, from her second phase), **the Asker** (*Every Wish*), **the Choir** (*Hymn*) and **Fiat** (*Let It Be*) turn shots out in arms for a few seconds.
  - Weave between them, or parry them back.
- **Lattices**: **the Mycelord** (*Rotgarden*), **the Stillness** (*Stillwater*) and **the Arbiter** (*Judgement*) unravel the floor under you.
- **Tethers**: **the Herald** (*Your Name*, holding you while he reads it), **the Undertow** and **Desiderium** (*Wanting*) bind you and reel you in. Run them to breaking, or cut them with V.
- **Grievous wounds**: the Mycelord's remedy, the Unmade's lullaby, the Asker's wishes and the Cinder's fever now halve your healing and lifesteal for 4 seconds when they hit, so lifesteal alone doesn't shrug off a boss's volleys.

Bot fights on Nightmare (an Eternal-10 warrior parrying 60% of blows) take about as long as before, with no more knock-outs; every new attack fired.

### Act II fixes (1.10.2)

- **The Loom's first socket now opens with the Loom itself (after the Seneschal).** Before, it came after the quest *The Loom*, which asks you to weave a thread: that couldn't be done. A hero who beat the Seneschal on 1.10.0 gets the socket on loading.
- **A thread already woven counts** if you take *The Loom* afterwards.
- **The Waygate takes you to the Pale Keep and the Drowned Archive** the moment the story opens them. Before, it wanted you to have walked there first, and there's no road to either.

### Cosmetics, all in one place; Maelis gets her own look (1.10.1)

- **A new Cosmetics tab in the gear window** (next to Gear, Eternal, Heroes and the Loom). It lists every look there is, earned or not:
  - the Nightmare Champion's (first, second and third);
  - the Eternal form and the Royal Mantle;
  - outfits, weapon glows, companions and titles.
- **Hover any of them for how it's earned.**
- **Try on** shows it on your own hero for 12 seconds, earned or not. While the tab is open the camera closes in and slides your hero beside the window, so you can see it. Only you see a try-on.
- **Wear or take off each one,** including the Champion's look and the Eternal form, which used to be automatic.
- **Look plain** takes every cosmetic off at once; other players see you plain too. Your choices are kept for when you turn it off.
- **Maelis, the Regent of Ash, has her own model** (silver hair, a crown of five black points, the gap-ring of the Unbound), no longer Vesper's.

### Chapter 2, Act II: The Pale Keep (1.10.0)

After *An Invitation*, Sorrel has a theory about the hollow in the glade where the birds won't sing. At dusk, a keep of white stone comes through there. It isn't on any map of Lacuna, and the hero's feet know its stairs.

- **Nine new main quests** (Sorrel, Juni, Rowan, Thessaly, Corve), from *Where the Birds Won't Sing* to *The Regent of Ash*. Plus three side stories: *Sorrel's Library*, *The Last Dance*, and the repeatable *Loose Threads*.
- **Three new places, by the Waygate as the story opens them:**
  - **The Pale Keep**: white stone at dusk, and the Unwoven, a court made of thread that is coming apart.
  - **The Drowned Archive**: the Crown's old library under Brightwater's lake, and its ink-wraiths.
  - **The Unspun Throne**: where the Regent of Ash waits.
- **Two new bosses:**
  - **The Seneschal**: he asks your name. You don't have one.
  - **Maelis, the Regent of Ash**: the head of the Unbound.
- **New boss tricks:**
  - **Tethers**: a thread binds you, drains you and reels you in. Run until it snaps, or cut it with **V**.
  - **The unravelling floor**: the ground comes apart in a lattice, half the tiles and then the other half. Read the pattern and step between them.
  - **Gauge theft**: Maelis's quick cut takes a quarter of your Dimension Step gauge. Parry it, and you take a quarter instead.
- **New music:** *The Naming Day (the box)*, the hero's own naming-day tune from Asterfell as a music box gone wrong, heard in the Pale Keep.
- **Eleven new glimmers** in the hero's own voice.

#### The Loom (a new tab in your gear)
- **Lengthen the Step.** Dimension Step gets levels, paid in **Skeins**.
  - Each level adds 30% of the base Step's seconds: from 30 seconds of your boss damage at level 0 to 480 at level 50 (16x). In a three-minute Nightmare fight that's roughly ten times your own damage.
  - Milestones change how it works:
    - 10: the gauge fills faster.
    - 20: it reaches further and more foes.
    - 30: a boss stays held after the Step.
    - 40: the gauge fills faster again.
    - 50: it reaches every foe within 30 m.
  - The Seneschal opens levels up to 20, the Regent up to 50.
- **Nightmare bosses are still sized for the first Step,** so a longer Step ends fights faster. It never changes the Eternal Essence a fight pays, so the leaderboard still rewards your own damage.
- **Threads.** Weave a thread onto Q, W, E or R: Common up to Eternal.
  - Keen (damage), Swift (cooldown), Wide (reach and size) and Sure (crit chance).
  - Kindle (fills Dimension Step's gauge), Echo (hits repeat, softer, half a second later), Ruin (against bosses and elites), and Immortal-or-better Sever (frays a boss: more damage from you a stack).
  - An Eternal thread carries two kinds.
  - Sockets: one a skill when the Loom opens (after the Seneschal), two after *Ink in the Water*, three after the Regent.
- **Unravel** threads you won't use into Skeins (one at a time, or every unlocked one up to a rarity). Lock the ones to keep.
- **Where they come from:** the Pale Keep's and the Archive's foes, Act II's bosses, *Loose Threads*, and, once the Loom is open, **every Nightmare boss** (Skeins always, a Thread often, Epic and up).
- **The Loom stays with you through rebirths,** like your Eternals.

### Call the Night: Keep going (1.9.53)

- **A new "Keep going" switch in the Call the Night card.** When a Night is held, the next one is called by itself 8 seconds later. That's long enough to read the morning's spoils, and a countdown with a **Stop** button shows at the top of the screen.
- **It stops when:**
  - a Night is held with **fewer than 3 stars**, or fewer than 2, or never (you choose);
  - after the Night you choose (or at the last Night there is);
  - a Night is lost, you leave the keep, or the Hearth is wrecked.

  The feed says why it stopped.
- Stop only holds back the Night counting down; the switch stays on for the next time.

### The Way Down and the Way Up, remade (1.9.52)

- **The Way Down** is a whirlpool in the ground. Violet arms spiral into a black middle, seven shards of black stone lean over its rim, and motes of light are drawn in and down. Standing in it, the spin quickens and the shards sink.
- **The Way Up** is a column of light rising from a gold sigil set in pale stone. A white stair winds up round the column, a halo turns at its head, and motes climb it. Standing in it, everything brightens and quickens.
- Both lie flat so they read from the camera above; the old arch and steps looked like a doorway lying down. No scenery grows through them now. The Way Down's shards are solid; walk between them.

### Dimension Step gets a bar of its own (1.9.51)

- **V is now a bar over your skills, as wide as the skill row.** It fills with violet threads as you fight and shows the percentage.
- **When it's full, it lights up.** It flashes once, then strings of light (one pale, one gold) run round its edge in opposite directions: the strings it steps along. A light sweeps through it until you use it.
- In a world event the bar shows **Surge · hold** and pulses faster. Hover the bar for the damage numbers, as before.

### A tidier pause menu; Nightmare keeps your streak; how drops work, in Help (1.9.50)

- **The pause menu is short now:** Resume, Settings, Help and keys, switching class, and leaving.
- **Settings has its own page,** in sections: Sound, Display, Combat, Echo Ring and Keys. Esc or Back returns to the menu.
- **Champion wings stay hidden on the Seraph,** which has wings of its own; the champion's cut through them as they beat. The laurel, light, motes and crest still show.
- **In Nightmare, a knock-out keeps your boss streak.** It's there to push your limits. On other tiers, a knock-out still ends it.
- **Help (?) now explains drops:**
  - The streak adds +10% per boss, up to +50%, to ordinary gear up to Immortal. It doesn't affect Eternal gear.
  - Eternal gear has its own chance on a Granted, plus 2% for every Granted kill without one. A knock-out never takes that away.

### Nightmare bosses hit like they mean it, but never one-shot you (1.9.49)

- **A Nightmare blow now takes its share of your health after armour.** Before, the 20–50% was applied before armour, and endgame armour let only about an eighth of it through, so a "50%" hit took roughly 6%.
- Now a quick hit takes about **10%** of your max health, and a big, long-telegraphed one about **35%**. Armour still helps, softening the hit by up to a quarter.
- **No single hit in Nightmare takes more than 60% of your max health**, so from full health you're never one-shot. Two big hits and a careless third will still knock you out.
- About the boss streak: it adds **+10% gear per boss, up to +50%**, and is lost on a knock-out. It counts toward the number of ordinary gear drops only. **Eternal drops don't use it**: they have their own chance, plus 2% for every Granted kill without one.

### A quest list you choose; progress as it happens; claim every bounty at once (1.9.48)

- **Two tabs: Focus and All.**
  - **All** shows everything in its own foldable section: Main Story, New Content, Side Story, Side Quest, Repeatable, the Bounty Board and the Wishkeep.
  - **Focus** shows only what you pin with **☆** on any row. Until you pin anything, it suggests your main story and whatever's ready to hand in.
  - The tab, your pins and folded sections are kept in this browser.
- **Progress as it happens.** Every step a quest takes pops up at the top middle of the screen (*"Scrap for the Forge 2/10"*, with a bar), with a soft pluck. When it's done, it turns green and the ready chime plays. No need to open the journal.
- **Bounty Board jobs** show (and pop up) only if you pin them, or tick **Track every job** at the board.
- **At the Bounty Board, Take all** claims every finished job's reward in one go.

### Fifteen-second events with a surge; V cuts down anything but a boss; a calmer camera (1.9.47)

- **Every world event is a short burst.** Breaches, shrines and meteors bring a fixed number of foes in waves and are over in **15 seconds** (or sooner, once they're all down).
- **Paid by your share.** You're paid for your share of their health (in a party, of your part of it), times how much tougher than usual they were: on Nightmare, the same health ratio as a Nightmare mob's EXP. The radiant chest comes only if every one of them fell. A Breach is sealed if 70% of it was cut down; if not, you get your share of its Tearglass.
- **The surge.** While an event is on, **V** needs no gauge, and everyone gets it. Hold it, and every second it cuts down up to 6 foes within 9 m (a boss among them takes 4 seconds of your damage). The V slot glows while it's yours.
- **Breach leaders.** A Breach's Captain or Warlord comes with its second wave, at most 8 seconds of your damage. A Warlord with a boss's health used to swamp the whole event and everyone's share of it.
- **Dimension Step cuts down anything that isn't a boss**, on every tier, Nightmare included. A boss still takes 30 seconds of your measured damage.
- **V's tooltip shows the numbers**: what it does to a boss, worked out from your own measured damage.
- **Over the shoulder (keep, Seraph):**
  - Zoomed out, the camera no longer snaps in and out past buildings (what's in the way turns see-through). Close in, it eases gently.
  - Standing still, your hero no longer swings round to face away from you, so you can turn the view round to see them from the front.

### Glimmers in the hero's own words (1.9.46)

Every glimmer is now the thing itself, then a line or two of the hero's own thoughts: young, curious, a bit unsure, sometimes rattled. Nothing explained to you in brackets any more. For example: *"Pip. The boy who watches the gate every evening. So that's who he's waiting for. Why would a man walk past his own door?"*

### Quests that say what they mean (1.9.45)

The quest and dialogue text already read naturally in each character's voice, so it stays. Only the places that leaned on unexplained terms or vague asks are clarified:
- **Glimmers named:** Wren's first reading quest now says the glimmers along the road are what to read.
- **Ember** is what you carry from every life you've given up to start again; it protects you in the Deep (Odile, Wren).
- **Animus** is what your other lives learned from beating the old powers in the Deep; it resists the Granted on the Sky Road (Wren).
- **How the four lives share a victory** is plainer, with one clear rule: it only counts if you could stand in that fight yourself.
- **Clearer directions:** the Deep, the Echo Ring (and that its shards drop on the road), World Tiers, which knights Bram means, and where the letter under the cairn is.
- **Pip** is consistently Tomas's son and calls him "Da".

### Glimmers you can follow (1.9.44)

All 85 glimmers are rewritten in plainer words, so a new player can follow them without losing the mystery.
- Each opens with what you're looking at and who wrote it, linked to people you meet: Pip at Haven's gate, Bram the smith, Sister Odile, Brother Tobin the Queen's physician.
- Then come the words themselves, simpler, ending on a question or a hook that makes you want the next one.
- The big reveals stay hidden until their place: the nurse, the cradle, the wish.

### The Champion's laurel on the head, wings on the back, beating every way (1.9.43)

- **The laurel sits level on the head**, sized to it, and follows the head as the hero moves.
- **The wings sit at the shoulder blades**, a little smaller, and follow the chest. They were placed against a back measured with the weapon in it, which pushed them off the body. Any model with a head and a chest bone gets the same treatment (the measured fit is the fallback).
- **The wings beat on every axis**: up and down, sweeping forward on the downstroke and back on the up, with the leading edge twisting through the stroke. The pair lifts on each downstroke; at rest they only breathe.

### Look at your hero; zoom over the shoulder (1.9.42)

Walking the keep (**V**) or in the Seraph (**Y**):
- **The mouse wheel zooms** from a close-up of your hero out to a wide view, so you can see a night's enemies coming.
- **F turns the camera round to look at your hero's face.** They stop turning away from you; move the mouse to circle round them. **F** again, or a strike, puts you back behind them.

### Three-minute Nightmares; Dimension Step as a true ultimate; the Champion's wings beat (1.9.41)

- **Nightmare boss fights last about 3 minutes** (were 5 to 10). They still pay Essence for every point of damage.
- **Dimension Step**:
  - Hits like an ultimate: **30 seconds of your own measured boss damage** to a boss (8 seconds' worth to anything else). It's raw damage, since your measure already includes every bonus.
  - Stays off both damage measures and a boss's calibration, so using it never makes the next boss or mob stronger.
  - Pauses every fight timer while time stands still: the damage measures, a boss's calibration and the meter's damage per minute.
  - Shows on the damage meter at once.
  - For heroes who have it, a Nightmare boss gets room in its health for a Step each time the gauge should fill (about every 40 s). The fight still lasts about 3 minutes, Step is about 40% of the damage, and the extra health pays out as extra Essence.
- **The Champion's look**:
  - The wings are two wings, each hinged at the back, beating up and down when running.
  - The crest at the feet is runes between two rings, with nothing in the middle.
  - The wings, laurel, crest and Royal Mantle fit themselves to whatever model they're on (the Seraph's too).
- **The boards show your name in Haven** (the name you last played under on the server), never your Google or Discord name.
- **Sign out** from the title screen. **Private room** opens a page of its own, called that, with only your name and host/join.

### The Nightmare Champion, remade (1.9.40)

- **The look.** The Champion's look is noble now rather than busy: **wings of white-gold light** on the back (a new Tripo model) that breathe at rest and beat when running, a **golden laurel** with a star gem turning over the head (another new model), motes of light drifting down from the wings, star glints flaring and fading round the hero, a faint crest at the feet and a trail of golden dust. 1st place is radiant gold, 2nd silver-blue, 3rd rose gold.
- Gone: the flat magic circle, the pillar and the flame aura.

### The sound never stays gone; Nightmare EXP toned down (1.9.39)

- **The bug.** A Nightmare mob's EXP (1.9.37) could give thousands of Wishborne levels in one kill. Each played its own fanfare, and the sound engine choked until a reload.
- **Wishborne levels:** past one level's worth, an EXP gain (a kill, a quest) counts on a **log scale**: worth *L* levels, it fills 1 + log₂ *L* (2 → 2, 4 → 3, 1,000 → about 11). EXP that grows with your damage can't outrun what a level needs. A gain is one event and one fanfare, shown as *Wishborne N (+gained)*.
- **Sound:** at most 40 sounds can start in any quarter of a second; bad values are refused. A watchdog resumes a stalled audio context and rebuilds the output if it is ever poisoned. Turning the sound back on (**M**) always rebuilds it too, so a reload is never needed.
- **Nightmare mob EXP** is now the square root of their health multiple: 100× the health pays 10× the EXP, at most 50×.

### Solid where it should be (1.9.38)

Every map was checked by testing each drawn model against what the game treats as solid. These were walk-through and are now solid:
- the Waygate's four obelisks (Haven, the towns, the Wishkeep)
- every waystone's pillar
- the Echo Ring's seven standing stones
- the posts of the Bounty Board, the Nightmare Board and the Wishes
- the Hearth's six standing stones
- the halls' banner poles and the fields' scarecrows
- the palace stair's stones
- the Way Up's posts on the Verge
- the mine's whole building, not just a circle inside it

A boss's altar stones are now ankle-high: solid ones would have hemmed bosses in and caught dodges.

Left walk-through on purpose: grass, flowers, ferns, reeds and low bushes; tree canopies (trunks block); standing wheat; cloth banners; and story people only some players can see.

### Breaches no longer pile onto boss fights; Eternal on every enemy; Nightmare mobs pay EXP (1.9.37)

- **Breach lag.** No world event opens while a boss fight is on; it waits until after. A waiting tear isn't woken by a boss fight passing over it. A Breach that fails takes its Unbound back with it (they used to stay, a growing crowd round the fight). The Unbound's models load and compile when you arrive on a map, not when they first come through.
- **Breach on Nightmare.** The Unbound are sized like everything else on Nightmare: a few seconds of your damage (7 for an elite, 14 for the captain). The Breach's own level no longer stacks on top; elites used to take about 40 seconds each.
- **Eternal passives work at full strength on every enemy.** Colossus, Titanfall, Open Wound, Relentless, Guardbreaker and Death Mark were half strength off bosses; Sunder and Fixed Gaze now stack to 30 on anything.
- **Nightmare enemies pay for the effort.** Each one pays EXP multiplied by how many times its Nightmare health it has been given to match you (up to 1,000×).
- **Sizing.** A lesser Nightmare enemy is sized from your damage on such enemies (measured as you fight), and never less than 60% of your last boss measure.

### The kingdom gives back (1.9.36)

- **The Kingdom's Favour.** Every hero of yours gets more damage and health as the Wishkeep grows: +2% damage / +1% health per stage, up to **+15% damage / +10% health** as a kingdom. Each tier of your own class's hall adds **+1% damage** (up to +11% at Eternal), so raising your hall helps you too.
- **The Royal Tribute.** Once a day per account, at the Hearth: Immortal Fragments, Wishdust, shards and Ascension Sigils, more as the keep grows. From a Village it has a chance of an Immortal; the Wishkeep Entire pays one Immortal and 1 Eternity Essence; a kingdom pays **2 Immortals and 3 Essence**.
- **Cosmetics.** The Wishkeep Entire earns the **Steward** title. A kingdom earns the **Crownlight** weapon glow, the **Sovereign** title and the **Royal Mantle**, a crimson-and-gold cape that streams out when you run (toggle it at the Hearth).
- Everything is explained on a new **"The keep gives back"** card at the Hearth.
- **The Orchard's apple trees and beehives are solid.**

### The Nightmare Board and its Champions; damage a minute; Nightmare's crest (1.9.35)

- **The Nightmare Board**, in Haven by the Bounty Board: for each class, the most Eternity Essence one hero has earned from a single Nightmare boss, on the server world. The server records it from its own copy of the fight (a save's claim is never used).
- **Nightmare Champions.** The top 3 on each class's board wear the Champion's look while they hold the place: a floating crown of light, a burning aura, a turning sigil at their feet and a trail of sparks behind them. 1st is gold and crimson, 2nd silver and violet, 3rd rose. A new personal best gets a banner.
- **Damage a minute** in the boss damage meter, for everyone fighting, plus your own rate over the last 10 seconds against your fight average, so you can try a rotation and see the difference at once.
- **Nightmare's crest** replaces the 10^x line: a burning badge with the boss's **rank** (ten times the power of ten of its health over its tier V self, e.g. ×10,000 = rank 40) and its band, from *Restless* through *Dread*, *Abyssal*, *Cataclysm* and *Oblivion* to *Endless*. Five pips fill toward the next band, and it slams in when the boss finishes taking your measure.

### A damage meter for boss fights; Nightmare shows how hard it is (1.9.34)

- **Damage to the boss.** In any boss fight, a panel on the left lists everyone fighting it: name, damage done, and share of the total, with yours highlighted. In a party (a Caelum boss, say) you can see who is carrying the fight.
- **Nightmare's difficulty on its bar.** For its first 30 seconds a new Nightmare boss says it is *taking your measure*. After that, under its bar, it shows how many times its tier V health it has, as a power of ten (e.g. *10^4.0 × its tier V health*). Hit harder, and the next one shows a bigger number and pays more.

### Past Immortal, to a kingdom; the Verge's way clear (1.9.33)

- **The way to the Verge is clear.** As the Wishkeep grew, cottages went up round the edge avoiding the old gates,
  but the Verge's portal came later and they crowded it. Cottages now keep well clear of every portal (and still
  all fit, a third ring deeper where needed).
- **Buildings past Immortal**: once Immortal, a building (the Hearth or a hall) can be raised to Immortal +1, +2,
  +3, +4 and then Eternal, the last. Each step is far sturdier (up to 100 times its health at Eternal) and its work
  stronger; past Immortal it also takes the Night's Sigils.
- **A kingdom**: raise the Hearth to Eternal and the Wishkeep becomes **The Wish Kingdom**. The land grows a last
  stage (wider, with more cottages), a castle rises out past the halls, a stone wall goes round the edge with a
  tower either side of each portal, and it can hold two more heroes. (Castle and wall: KayKit, CC0, in ASSETS.md.)

### Your name, on the title (1.9.32)

- Signed in, the title screen now has **Your name in Haven**: the name shown over your hero and in chat. It was only
  on the Play online page, which "Explore online" skips, so signed-in players had no way to change it. It's saved as
  you type, and Enter joins.

### Nightmare, sized to you (1.9.31)

- **Why it was off**: Eternal passives (Sunder and Focus stack to 30 on a boss, the rest apply in full there) make a
  hero's damage on a boss many times what it is on anything else: a level-10 Eternal warrior did about 75 times more
  a second to the Cinder than to its packs. So a boss sized by the Zenith fell in under a minute, while the small
  enemies, on the old steep power match, were walls.
- **Now the game measures you, two ways**: your damage a second on bosses, and on everything else (each hit at its
  full weight, overkill too, the most on any one enemy each moment, over fighting time; kept in the save).
- **Bosses last 5 to 10 minutes for every class**: 5 for a boss, 7 for The Unmade or The Asker, 8 for a Primordial,
  10 for one of the Granted, at your boss damage. The first Nightmare boss you meet takes your measure for 30 seconds
  (judged after the first 10, past your ramp-up), then sets its health. Tested with level-10 Eternal heroes of each
  class: about 8 minutes for the warrior's Primordial, 5 for the rogue's first (it keeps ramping; its next uses the
  long average).
- **Small enemies are never a one-shot**: at least 3 seconds of your damage (7 for an elite), over Nightmare's 5x V.
- Essence is still paid by the damage done, as it would be on the Zenith: the harder you hit, the more a minute.

### Nightmare pays for damage, not time; bars that move (1.9.30)

- **Nightmare bosses have a set health, the same for everyone**: a share of the Zenith's Granted's (a quarter for a
  boss, half for The Unmade or The Asker, three quarters for a Primordial, all of it for one of the Granted). A
  stronger hero kills them faster and so farms faster; they pay Essence for the damage done to them, as that damage
  would on the Zenith (about 0.18, 0.35, 0.53, 0.7), so taking longer earns nothing. (In 1.9.29 their health followed
  your damage, which kept fights the same length however strong you got.)
- **The Nightmare card** lists each kind of boss, how long it would take you (by the damage you've been doing) and
  what it pays.
- **Bars that move**: Nightmare bosses and now the Primordials on every tier fight in a hundred bars, counting down
  ×100, ×99... like the Granted's, so every bar of damage shows. If your Ember is too low for a Depth (every blow
  lands as 1), the boss's bar says so.
- **When a Nightmare boss withdraws** because someone joined you, a tip explains why and how to fight it again.

### Nightmare bosses: a set-length fight, fought alone, paid like the Zenith (1.9.29)

- **Every Nightmare boss fight lasts about the same whatever your class or gear**: 5 minutes for a boss, 10 for
  The Unmade or The Asker, 15 for a Primordial, 20 for one of the Granted. Its health is set from the damage you've
  actually been doing (measured as you fight: the most you do to one enemy a second, over fighting time, kept in
  the save), split into a hundred bars like the Granted's; step away and it only heals back the bar it's on. (The
  Primordials were tanky because of the steep power match; that's gone for bosses, which now use this instead.)
- **Essence by the Zenith**: a Nightmare boss pays Eternity Essence for the damage it took, as much as that damage
  would earn killing the Zenith's Granted (its Eternal piece, which falls as Essence, and its Immortals, fed to an
  Eternal: about 0.7 Essence a kill on average). So the reward rate matches farming the Zenith.
- **Nightmare is fought alone.** In a party or a room, out in the world you're on tier V. A Nightmare boss answers
  only to the hero it rose for (nobody else's blows land on it), and if anyone joins you, it withdraws.
- The Nightmare card says all of this, with what each boss would pay you now.

### Nightmare scales with you, hits for real, and pays Eternity Essence (1.9.28)

- **Every enemy on Nightmare rises to match the strongest hero there**, not only bosses: past the attack damage a
  Nightmare hero is expected to have, their health climbs steeply, and with more health of yours they hit harder.
  **Bosses scale far more** (measured against a tier V hero), as before.
- **Every blow is a threat**: on Nightmare an enemy's attack takes at least 20% of your max health (a quick one,
  wound up 0.5 s or less) up to 50% (a long, telegraphed one, 1.5 s or more), before armor, which still reduces
  it. A volley or a rain of blows shares it between its pieces. Parry and dodge still take it all away.
- **Nightmare bosses pay Eternity Essence** for the time they take: 2 from a boss, 4 from The Unmade or The Asker,
  5 from a Primordial and 6 from one of the Granted, times how hard you hit (attack damage against a tier V hero's,
  to the 1.25, as the boss's health grows with it). A hero hitting for 60,000 earns about 17 from a boss and 34
  from The Asker; a tank with little damage, the least.
- The Nightmare card on the Waygate says all of this, with what a boss would pay you right now.

### Breaches are world events, and every event pays by world tier (1.9.27)

- **Unbound Breaches are one of the world's events now**, like meteors and shrines: no switch and no level to pick
  on the Waygate. From World Tier II they open by themselves, at the world tier's level (II: 5, III: 10, IV: 15,
  V: 20, Nightmare: 30), so the stickers and the Tearlight glow come on the way, and Tearwoven from tier III.
  Events happen more often from tier II.
- **Every event pays by world tier**, each hero who sees it through, on top of its radiant chest: Immortal
  Fragments (12 on I up to 70 on Nightmare), Wishdust, shards, and from tier II **a chance of an Immortal**
  (4% on II, 15% on V, 35% on Nightmare), which is what Eternals are fed with. Breaches still pay Tearglass too.
- **Ex Voto has an Events section**: what each event is and the full table of what it pays on every tier (yours
  highlighted), and a Breaches page with the firsts, this week's twists and **the Tearglass exchange** (moved there
  from the Waygate). Ex Voto's "Drops on" now offers World VI, Nightmare, instead of the old Depths.

### World Tier VI: Nightmare (1.9.26)

- **Nightmare is a world tier now**, the sixth, not a switch for bosses. It opens when you beat The Unmade on
  tier V (anyone who has already won on Nightmare keeps it open, and stays on the tier they were on).
- **Every enemy, everywhere, has five times tier V's health and damage**, more of them are elites, and they come
  faster. Bosses fight Nightmare-style (feints, early strikes), rise to match the strongest hero there, and leave
  their sticker. The Deep and Caelum count as tier V, so on Nightmare they're five times stronger too.
- **Paid for it:** four times tier V's EXP and gold, twice its drops, nothing under Mythic, double boss loot, and
  4 points more Immortal chance from a boss's hoard.
- **On the Waygate** it has its own card under the tier buttons: what it is, what it pays, this week's hunts, and
  one button to enter (or go back to V). Nightmare jobs on the Bounty Board appear once it's open.
- **The Deep's Depths are no longer world tiers.** Picking Depth VI to X used to turn every map into that Depth;
  now each Depth is its own domain (Descend), as strong as ever, and the maps up top stay as they are.

### Nothing solid to walk through (1.9.25)

- **Lark's herb stall** is a solid part of Haven now, for everyone (it was the story's, so it was in nobody's way
  and you walked inside it).
- **The barrels, crates, woodpiles and barrows** by Haven's and Sunmere's houses, and the banners by the
  landmarks' doors, were only drawn. The game lays them out now (sim/townprops.js) and they're solid; they're
  drawn from the same list, so what you see is what blocks you.
- **The Wishkeep's benches** are solid too (the old folk still sit on them).
- **Logs and tombstones** out in the world were walk-through ground cover; they stand on the game's own solid
  rocks now.

### Honest books in the Wishkeep, and no more Ring camp (1.9.24)

- **Wishkeep settlers' books** appear only when talking to them hands something in. A wish answered at the board
  left its settler's book up (their marks didn't redraw when wishes changed); they do now. And when a settler's
  wish is answered, talking to them hands it in ("Tell Bastian it's done"); the board still takes it too.
- **The Echo Ring's old camp page is gone from the way.** It was left over from before Haven, and closing the
  Weekly Echo still dropped you there. Now:
  - The Weekly Echo's Back (or Esc) returns to the title, where it's opened.
  - Haven's Ring stones work the same in the browser as on the server: pick what you're there for and a
    checkpoint, and wake it right there. Leaving or losing a run brings you home to Haven.
  - The title's "The Echo Ring" button is gone (the Ring is in Haven).

### Fair on a slow connection, an easy way online, and Help (1.9.23)

- **Lag can no longer eat a parry or a dodge.** The server judges your parries by what your own screen showed,
  and holds hits on you for your delay so a parry pressed in time still counts. But on the server world the
  first player into a map copy (usually you, alone on a map) was treated as the host, with no allowance at all,
  so any delay turned into a missed parry. Now every player on the server gets it. Red hits and Doom wait too,
  and a roll or leap you pressed in time on your screen dodges them. Hits wait for the slowest of your last few
  messages, not the average, so one slow packet doesn't cost you.
- **The ping is the network's alone, and steady.** It was timed on the page, so every slow frame showed up as
  ping (a local test: 1 ms of network read as 120 to 260 ms). A small background connection now times only the
  network, once a second, and shows the middle of the last five. F3 shows both.
- **Play online, in three steps.** On the title, **Play online** sits beside Play offline. It opens one page:
  sign in, your name, the passcode, then **Join Haven**. Private rooms and other servers are under "More".
  **Invite links**: "Copy invite link" (under More) makes a link that fills in the passcode, so a friend only
  signs in and presses Join. The passcode rides after the # in the link, which browsers never send anywhere.
- **Caelum's waystones** list only where you'd go from there: the map's other waystone, Haven, the Verge and
  Caelum's floors. Floors below say Descend, above say Ascend, and your own floor says You are here.

- **Help.** A new Help button (or press ?) lists every key in one place, including the ones nobody would guess:
  X for emotes and stickers, M to mute, G to use what's nearby, O for who's playing, S to stop, and Shift + Q W E R
  to spend skill points. A one-time tip a minute into play points out X, M and Help. Esc closes it.
- The rank gem at the start of each line in the Enchant panel (most visibly the big red-and-white Eternal one) was
  being cut off at its corners. It now has room, so the whole gem and its glint show.

### A stranger, not a foundling; and wading (1.9.22)

- **Chapter 2 retold.** You wake with no name and no memory, and nobody gives you one: you are a stranger. The
  Iron Hounds no longer take you in as family. They get you to Sunmere, pay for a room at the Guild hall, and from
  then on they are your guides and teachers: Rowan drills you, Ilse patches you up, Juni knows every road and
  Sorrel asks questions. Every "Sprout", "spare room" and "welcome home" is gone; the first quest is now
  "The Road to Sunmere" (same quest underneath, so saves carry on).
- **Ponds are water now.** Walk into a pond or a glowing pool and you sink to the waist, with rings spreading as you
  move and a splash as you go in. Friends wade too. Drawn only: moving and fighting are exactly as before. Ice
  still holds you up.

### Smoother arrivals, the tear home, and less memory (1.9.21)

- **No more freeze after the loading screen.** The loading screen now also waits for the scenery's shaders to compile. Before, some compiled on the first frames after it closed, which on many PCs (Windows above all) froze the game for a few seconds with your hero stuck.
- **The Tear Glade has one way home: the tear.** The separate "To The Verge" portal is gone. Look at the tear and choose *Remember the way back*: it plays out as a flashback, and you're standing on the Verge beside the crack. Coming through the crack, you now arrive beside the tear. (Fixed: arriving back on the Verge from Lacuna was meant to put you by the crack but put you in the middle.)
- **Less memory over a long session.** Each map change left its ground textures (the paths and land patterns) behind in graphics memory, and they piled up. They're freed now, along with every other texture a cleared-away model held.

### The festival says hello (1.9.20)

- The first time a hero plays during the Frostlight Festival, a hint (after the opening ones) points to the lanterns and the blue Festival button.

### Emote keys (1.9.19)

- With the emote wheel open (X), the number keys **1 to 9 and 0** play the emotes in order (7 is Dance), so X then a number does it without the mouse. The numbers are shown on the buttons.

### Snowballs (1.9.18)

- During the Frostlight Festival the emote wheel (X) has a **Snowball**: it's lobbed at the nearest other player within 12 metres (or straight ahead) and splats harmlessly. Everyone sees it, and it counts for the festival's "wave, dance or send a sticker" job.

### A weekly Breach race (1.9.17)

- The player list (O) now has two Breach leaderboards: **this week** (it starts fresh every Monday, 00:00 UTC) and **all time**. A new week gives everyone a fresh race to the top, however far the leaders have climbed.

### Endgame jobs on the Bounty Board (1.9.16)

- From World Tier II, Haven's Bounty Board also posts **"Seal 2 Unbound Breaches"** (+15 Tearglass) and **"Beat a boss on Nightmare"** (+20 Tearglass), alongside its usual rewards.

### Fellowship (1.9.15)

- **Your other heroes make this one stronger.** For every 25 levels another class on your account has reached (Beyond levels count), this hero gets **+1% attack and +1% health**, up to +8% from each class. With all three others at level 200, that's +24%. It shows on the gear screen's stats as *Fellowship*. Offline it counts this browser's heroes; online, your account's. Not in the Weekly Echo.

### Outfits (1.9.14)

- **Every class now has three looks**, free: the **Original**, and the Keep's sworn outfits, **Sworn (man)** and **Sworn (woman)**. Pick one on the emote wheel (X). Other players see it too. Your Eternal form still shows instead while it's switched on.

### Hunting together (1.9.13)

- In a party, anyone who turns on **Hunt Breaches** opens them for the whole party, not just the leader. The level is the leader's pick if they're hunting, otherwise the first hunter's.
- Sealing a level 10 Breach (your first Warlord) earns the **Down You Go** sticker.
- The see-through edge is a little tighter.

### Nightmare means Nightmare (1.9.12)

- **A boss on Nightmare now fights at full endgame strength wherever it is:** level 100 with World Tier V's numbers, even back on World Tier I. On top of that it rises with the strongest hero there, like Breaches do, and has more health than before (5x, was 2.6x). Before this, a fully geared hero beat every Nightmare boss in about two seconds.
- Nightmare opens once you've beaten The Unmade (World Tier II).

### The Unbound Warlord, and Breaches that keep up (1.9.11)

- **Every tenth Breach level** (10, 20, 30...), an **Unbound Warlord** comes through in the Captain's place. It's a full boss with its own health bar, fighting the way Marshal Ondra taught it: feints, grasps and a cohort of thralls. The tear gives you an extra minute to deal with it. Sealing a Warlord's Breach pays half again in Tearglass and always drops a Tearwoven piece.
- **Breaches now rise with the strongest hero there**, the way Lacuna does: past what a hero on that world tier is expected to have, the Unbound get tougher and hit harder. Fully geared heroes have to climb for a real fight instead of one-shotting the Captain, and your Breach level is a fair measure of how good you are. Gear still helps.
- Fixed: a Warlord could also be rolled as an elite.
- Party-wide: everyone in a party now sees the Breach start, waves and Captain.

### Breaches together, and the Collection (1.9.10)

- **Breaches scale with your party.** More of the Unbound come through and more must fall to seal it, and everyone gets **+20% Tearglass** for sealing it together.
- **Collection** (a new tab in the Journal, J): every companion, title, weapon glow and sticker, which ones you have, and how to earn the rest.
- The title screen has a **Happening now** board: the festival when it is on, this week's Nightmare hunts and Breach twists, and what is new. X is in the controls list.

### Breach leaderboard (1.9.9)

- On a server, the player list (O) shows the **Breach leaderboard**: the ten accounts that have sealed the highest Breach, online or not. On a tie, whoever got there first ranks higher.
- The see-through around your hero has a cleaner edge.
- Breaches look the part: a flare as the Unbound pour out, a shockwave when the Captain comes through, and a bright burst when the tear is sealed.

### Companions (1.9.8)

- **A little creature that floats along beside you.** Other players see it too. It also **fetches**: anything that drops for you within 7 metres comes to you without you walking over (pick *None* if you'd rather it didn't).
- Pick one on the emote wheel (X):
  - **Wisp:** everyone starts with one.
  - **Emberling:** seal a level 10 Breach.
  - **Gloomkit:** beat 5 different bosses on Nightmare.
  - **Starling:** reach World Tier V.
  - **Snowpal:** 100 lanterns at the Frostlight Festival stall.
- The festival snow is a little finer.

### Breach twists (1.9.7)

- **Each week, two twists** change how Breaches fight, the same for everyone. The first applies from level 5, the second from level 15. They're listed on the Waygate, and you get a reminder when a Breach starts:
  - *Volatile:* the Unbound burst a moment after they fall, so step out of the circle.
  - *Swift:* they move a quarter faster.
  - *Bolstered:* when one falls, those near it grow stronger.
  - *Tethered:* the Captain takes far less damage while four or more of the others still stand.
  - *Hungry:* the tear closes 25 seconds sooner, but pays a quarter more Tearglass.
- The player list (O) and Inspect now show each player's best Breach sealed.

### See through the trees (1.9.6)

- Tree crowns, tall rocks and crystals between the camera and your hero now dissolve in a soft pattern around you, so you never lose your hero (or a wind-up) under the canopy. Shadows stay as they were.

### Tearwoven (1.9.5)

- **A new gear set for any class**, only from Unbound Breaches. From level 10, each seal has a chance to drop a piece (10%, rising to 50% by level 30). The Breach exchange also sells a random piece for 60 Tearglass once you've sealed level 10.
- **2 pieces:** +8% attack damage, and crits deal a further 10% damage. **4 pieces:** *Unbound Bane*, 20% more damage to elites, bosses and anything that came through a Breach.
- It's Ancient like the class sets, so whether it beats your current pieces depends on your build.

### The Frostlight Festival (1.9.4)

- **A winter event, 1 December to 5 January.** Haven strings up little lights round its square and the snow comes in.
- **Frostlight Lanterns:** out in the world, any enemy might drop one. Elites always drop one, bosses drop five, and world events and Breaches drop three.
- **Today's jobs** (new each day): beat 60 enemies, see a meteor, shrine or Breach through, beat a boss, and wave, dance or send a sticker. Each pays a handful of lanterns.
- **The stall** (the blue Festival button by Menu): the **Frostlight** weapon glow, the **Lamplighter** title, and the **Snowpal**, **For You** and **Cocoa** stickers, only sold while the festival is on. Lanterns also buy Tearglass, Immortal Fragments and Wishdust. The stall stays open a week after the festival ends, so nothing earned goes to waste.
- Drifting motes (pollen, embers, snow, spores) are soft round specks now, not little squares.

### Weekly hunts and titles (1.9.3)

- **Weekly hunts:** each week (Monday to Monday, UTC) three bosses are featured, the same for everyone. The first Nightmare win over each one that week pays **40 Tearglass**. They're listed on the Waygate under Nightmare bosses, with how long until new ones.
- **Titles:** a few words under your name that other players see (and in the player list and Inspect). Pick one on the emote wheel (X). Earn them by sealing Breaches (levels 5, 15, 30 and 50), beating bosses on Nightmare (one, ten, all of them), finishing 9 weekly hunts, reaching World Tier V, reaching level 200, or using 100 emotes and stickers.
- The emote wheel is more compact, so the titles fit.

### Emotes stand on the ground (1.9.2)

- Classes that borrow their emotes from the warrior no longer push a foot into the floor when they laugh or bow deep. Only the player heroes borrow them now (townsfolk, enemies and Keep heroes were picking them up too, unseen).

### Unbound Breaches (1.9.1)

- **Breaches:** since the Tear opened, the Unbound push through wherever the world is thin. A Breach is a burning tear on a map out in the world. Stand in its ring and kill what pours out until it's sealed. Halfway through, an **Unbound Captain** comes through, and the tear won't close until it falls. Leave the tear alone too long, or run out of time, and it collapses.
- **Levels with no top:** each level you seal opens the next. Higher levels mean tougher Unbound, more of them, elites and ash wolves, and a better payout. Pick any level up to your best + 1 on the Waygate.
- **Hunt Breaches** (Waygate): one opens a few seconds after you arrive on any map out in the world, and another shortly after each one ends. Without hunting, they still open now and then as a world event.
- **Tearglass:** what a sealed Breach leaves behind, plus radiant chests (more from level 10). The first 3 seals each day pay double. Spend it at the Waygate's **Exchange**: Unbound Caches (Mythic or better, sometimes Immortal), Immortal Fragments, Remnant Sigils, Wishdust and Unwishing Glasses.
- **Firsts:** seal level 5 for the *Sealed* sticker, level 15 for the *Tearlight* weapon glow and level 30 for the *Rank on Rank* sticker.
- Opens at World Tier II (after The Unmade) and anywhere in Lacuna.

### Emotes, stickers and Nightmare bosses (1.9.0)

- **Emotes (X):** wave, bow, nod, shake your head, laugh, clap, dance, sit, show off or cry. Every class can do all of them, and other players in your world see them. Moving, attacking or casting stops one.
- **Stickers:** a little picture that pops up over your head for a few seconds, also from X. Ten faces are free. Twenty more, one for each major boss, are earned by beating that boss on **Nightmare**.
- **Nightmare:** a switch on the Waygate, open once you've beaten any boss. Bosses have about 2.6x the health, hit 1.7x as hard, feint and rush their blows far more often, and drop twice the loot. The boss bar says NIGHTMARE when it's on. The first Nightmare kill of each boss unlocks its sticker, which stays in your save.

### People who talk like people (1.8.8)

- **Every NPC's lines rewritten to sound natural:** contractions, plain words, clear sentences. Wren, Bram, Odile, Pip and Lark in Haven; the Keep's settlers; every quest offer and turn-in from Haven to the Deep and Caelum; the Hounds, the Guild, the Sash, Thessaly and Harrow in Lacuna; and the human bosses' lines. Nothing about the story changes, only how it's said.
- Two greetings that still mourned Ilse after the Tear are fixed, and Ilse's own greeting after the Tear now shows.

### The Unbound, and villains who fight dirty (1.8.7)

- **Ilse lives.** At the Tear, when Vesper is down to half, he drives his blade into the rift and tears it open. Behind it: a grey plain, the Unbound standing in rows, more than you can count, and something vast that turns to look at you. The first of them come through to fight beside him, and through the open tear your strength comes back, all of it, at once. Afterwards the army is still there, waiting for a door. Every line that mourned Ilse is rewritten: *Flowers for Ilse* is now *Six Steps* (Juni and the bootprints at the scorch line), and *Dear Hesta* is Ilse's own letter, asking her sister to come inside the walls.
- **Villains fight dirty.** Vesper, Marshal Ondra, What Looks Back, the Circle-Keeper, the Ash Mother and the Cairn-Lord (and, a little, the Granted and the Wish itself) sometimes strike early, sometimes hold a blow to wait you out, and sometimes **feint**: the warning breaks off halfway (a flick of white light) and something else comes, faster. They barely pause between blows, less and less as they are hurt.
- **Lacuna rises with you.** Its foes are matched to how strong your gear, talents and Wishborne have made you (nearly all the way past the hero it was tuned for), so no build walks through it, at 25% strength or at full. Beyond levels still let you outgrow it. What a Lacuna boss calls to its side is now as dangerous as it is, and Lacuna hits a little harder overall.

### Ponds that stay put (1.8.6)

- **No more lakes appearing.** A map's ponds and ground cover no longer shift as the story moves people around (walking Tam and Elsie home rebuilt the Brightwater Road with a pond under Elsie). Water also keeps clear of every spot the story uses.
- **Magistra Corve talks like a person:** the Telling Glass lines are rewritten.
- The "Your strength" bar sits a little lower, clear of the travelling merchant's notice.

### Easier on the eyes (1.8.5)

- **Toggles stay on from map to map,** online and off: Crimson Oath and a borrowed Blood Oath you left on are still on when you arrive (online the server carries them to the next map), and so is Dimension Step's gauge.
- **Gentler hills, a steadier camera.** The camera now follows the lie of the land round you, slowly and only part of the way, never each bump under your feet; the small ripples are fewer, longer and fainter. **Settings › Hills** is now Gentle (the default: lower hills), Full or Off.
- **A loading screen on every map change.** It goes up first and the new map is built behind it, so there is no frozen frame of the old map while it builds; it goes once the new map and its people are ready.

### Shadows on the hills (1.8.4)

- **Hills cast shadows:** a ridge shades the land behind it from the sun, so the shape of the land reads from above.
- **Online, the player list and Inspect show levels past 100** (157, not 100).

### Afterimages (1.8.3)

- **Dimension Step leaves afterimages:** a violet ghost of you, in your pose, at every place you stepped from, fading as you go; when time starts again every foe takes a fan of slashes at once.
- **Sunmere is busy:** townsfolk in bright clothes wander the square and chat by the fountain. **Cairnfold Hills** are hillier; **the Brightwater Road** is gentler.
- **Hills are off by default on Very low graphics** (turn them on in Settings if you like); flat maps use a lighter ground.

### Hills, and towns of their own (1.8.2)

- **The land rises and falls.** Every map out in the world rolls now: forest hills, smooth ridges on the cliffs and passes, leaning dunes in the desert, gentle swells on the meadows. The hero, foes, trees, spells, shadows and the warnings on the ground all ride it, and the camera rises and falls with you. It is only the picture: where you can walk, what hits you and every number are exactly as they were (on the server too). Portals, houses, waystones, chests and people stand on level ground; town squares, the Ring, rifts and the sky maps are flat. **Settings › Hills** lays every map flat if you prefer. How and why: docs/design/elevation.md.
- **Each town looks like its own place.** **Haven** is a refuge under the mountain: red roofs and timber, a red-roofed well, iron fire-baskets, woodpiles and sacks by the doors, red banners. **Sunmere** is a sunny guild town: gold roofs, the Adventurers' Guild hall by the Telling Glass, the temple and the records hall where the story puts them, a sandstone square with a sun laid in it, a fountain, lanterns on posts, bunting strung from a maypole, flower beds, market crates, gold and blue banners, and a second ring of houses. **The Wishkeep's** homes are blue.

### Beyond, and the Dimension Step (1.8.1)

- **Levels 101 to 200.** Finish Chapter 2's Act I (An Invitation) and EXP earned in Lacuna fills **Beyond** levels: the badge reads 101, 102, and on up to 200. Each one is +2% damage, +1% health and a **Beyond point**. Lacuna's foes rise with you, a little slower, so you outgrow what you were. Back in Votum, EXP is Wishborne as before. Rebirth starts Beyond over.
- **Skill ranks past 20.** Beyond points rank Q, W, E and R past 20, up to 45, in violet pips: damage only (the cooldown stops getting shorter at 20). A skill ranked past 20 casts with violet rings and climbing sparks, gold in the violet past 25, a third ring past 35, and a column of light at 45.
- **Three level-200 bosses,** as Thessaly's unwritten contracts, by the Waygate: **the Ash Mother** (level 150), mother of every grey wolf; **Marshal Ondra** (175), who taught Vesper; and **What Looks Back** (200), the thing behind the watchtower's wards. Each has its own place, two things to read, and a page in Ex Voto.
- **Dimension Step (V), the limit break.** It wakes when Ilse falls. A violet gauge in the V slot fills as you fight (about 35 seconds, every class) and with every parry. Press **V** with it full: time stops and the world greys, strings run from you to every foe within 14 m (up to 12), and you step between them, cutting. When time starts again every cut lands at once, and you are back where you began. Nothing can hurt you while you step. It hits about as hard as nine seconds of fighting a Lacuna boss, more with skill ranks.

### Worlds apart (1.8.0)

- **You arrive in Lacuna greatly weakened.** The crossing takes most of your strength (12%, shown at the top of the screen). Each step of Act I gives a little back, and when Ilse falls at the Tear, all of it comes back at once. The ashen wolves in the glade are a real fight now. Back in Votum it is all still there.
- **The Hounds find a weakened stranger, not a child.** Every line that treated the hero as a kid is rewritten.
- **The crack is a violet portal on both sides.** Crossing to Lacuna (and back) puts you in front of a violet beacon and the crack, not the usual white gate.
- **Skill indicators, slot by slot.** Settings › Skill indicators: Auto, Always or Never for each of Q, W, E, R, D and F. Auto shows one only for skills you aim; a spin (Whirlwind, Fan of Knives, Death Lotus) or a skill you switch on (Crimson Oath, Hold the Line) casts at once.

### Lacuna's places (1.7.8)

- **The Telling Glass stands in Sunmere's square,** beside Magistra Corve: a tall glass of pale sand on a stone plinth, with a thin black line of grains standing in it that will not fall.
- **The Brightwater Road is a meadow** now: birch and broadleaf, flowers, hedges, clear ponds with reeds and lilies.

### Lacuna in the book (1.7.7)

- **Ex Voto has a Lacuna page,** written as Sorrel's notes: the ashen wolves, thornhogs, cairn walkers, Unbound thralls and acolytes, and how to beat Vesper, the Walking Cairn and the Circle's Keeper.
- **Lacuna's Waygate takes you home to Haven.**

### Sharper gear (1.7.6)

- **Every item fills its tile now,** larger and clearer, the way a shop's icons do.
- **The detail shows:** visor slits, plate bands, seams, buckles, crossguards and bowstrings are drawn over the piece and inked like engraving (they were hidden underneath before). A darker trim runs round every edge.

### The way in (1.7.5)

- **Elder Wren points the way to Chapter 2.** Once the last of the Granted has fallen, she has a new Main Story quest, *The Crack in the Air*: the crack on the Verge has opened, and she sends you through.
- **The North Watchtower has its tower** on the ridge behind the circle.
- The journal's *Story so far* shows everything a hero has lived, even after a rebirth.

### Two tales come home (1.7.4)

- **Dear Hesta:** after the Tear, Rowan dictates a letter to Ilse's sister and you carry it to her by the lake at Brightwater. She sends him something back.
- **The First Unwritten Contract:** once you are in the Ninth Hand, Thessaly's first quiet job: the Unbound have carved an old cairn on Cairnfold. Touch it, and remember something.
- Both come from the old Lacuna page, rewritten for the top-down game.
- **Cairnfold Hills are green hills now,** strewn with boulders, not burnt ground. Lacuna is the brighter world.
- **Gear icons are lighter on your computer:** each is drawn once and kept, so a full bag costs nothing extra to redraw.
- One of the Wishkeep's settlers is called Mira now, not Maren (the Queen's name is hers alone), and Sunmere's watch captain is Captain Harrow.

### The tear, the story so far, and Immortals of your own (1.7.3)

- **The tear is there to see:** a black wound in the air with dark tendrils clawing out of it, in the glade where you woke and at the Tear. Press G on it to look.
- **The journal's new tab, "The story so far,"** tells the whole tale in plain words, Chapter 1 and Chapter 2, one part at a time as you reach it. If the Unwish part was hard to follow, it's all laid out there.
- **Every Immortal shows whose it is.** Its runes, gems and halo take your subclass's colour, and a badge in the corner shows its mark: a drop of blood, a shield, a crosshair, a feather, a crescent moon, a mask, a flame or a snowflake. Forty Immortals, forty looks.

### Lacuna, lived in (1.7.2)

- **Story moments.** At Chapter 2's turning points (waking in the glade, the Hounds' first look at you, a year passing, Ilse's fall, the eye behind the wards), a few lines play in portrait dialogue at the bottom of the screen while the game carries on. Click for the next line.
- **People talk about what has happened.** The Hounds, Magistra Corve, the Silver Sash, Thessaly and Captain Benno greet you according to where the story is. And nobody calls you Sprout before Juni does.
- **Five side stories in Lacuna:** *Tam and Elsie* (find the two children still missing from the watch roll and walk them home), *The Silver Sash* (Dace bets on you), *Sorrel's Notebook* (four strange things across Lacuna), *Flowers for Ilse*, and a repeatable *Guild Contract*.
- **Lacuna's own music** plays on its maps, and Vesper brings his own theme.
- **Tuned for Eternal heroes:** Lacuna's foes are much tougher than Tier V alone. A hero in Eternal level 10 gear takes one to two minutes over a boss and gets pushed hard.
- An item's picture now shows in its tooltip, beside its name.
- "Return to…" names the right town; the Granted's bestiary pages say who they were in Votum.

### Gear that looks the part (1.7.1)

- **Every item has a painted icon.** Each one is a lit object on a dark tile: metal, wood or cloth by its tier, an ink outline, a bevel that catches the light, glowing runes and gems, and a frame in its rarity's colour. Mythic and better get a circle of runes behind them and motes of light.
- **Immortals have a gilded frame** with corner ornaments, rays of gold behind them, and glints.
- **Eternals finally have pictures of their own:** the Everblade, Everstring, Everfangs, Everflame Staff, Crown Without End, Mantle of Always, Unending Stride and the Last Ring. Each is white and red, in a frame of light that turns and breathes. Before this, they borrowed a top-tier picture.

### Chapter 2: Lacuna, in the game itself (1.7)

- **Chapter 2 is here, in the top-down game.** Once all four of the Granted have fallen, the crack on the Verge opens. Step through and you wake in **the Tear Glade**, in Lacuna, where **the Iron Hounds** (Rowan, Ilse, Juni and Sorrel) find you. Your hero, level and gear come with you; your memory does not.
- **Six new maps:** the Tear Glade, the market town of **Sunmere** (shared with everyone online, like Haven), the Brightwater Road, Cairnfold Hills, the North Watchtower and the Tear. They have their own section on the Waygate, and never drop below World Tier V.
- **Act I as twelve main-story quests:** the Hounds taking you in, chores, the Telling Glass, Vesper of the Unbound at the Tear, three Guild contracts, and Thessaly's invitation into the Ninth Hand.
- **New foes:** ashen wolves, thornhogs, cairn walkers, Unbound thralls and acolytes. **New bosses:** Vesper, the Walking Cairn and the Circle's Keeper.
- **Faces in conversation.** Talking to someone shows their portrait, rendered from their own model (Haven's people too).
- **Chapter 1 retold to match:** Votum is named; the Queen's child sickened from the court's malice, not a fever; the Granted fed that malice on purpose; the Unwish ending is explained plainly. Only the words changed. Maps, bosses and quests are as they were.
- The over-the-shoulder Lacuna page is frozen: still online at its address, but no longer linked.

### The web, the Hounds and the training ground (1.5.16)

- **Every node in the web is worth taking.** Small nodes that don't raise damage (speed, mana, health) also add 2% damage, and the bigger themed nodes are stronger. The layout is unchanged, so nothing you've taken moves.
- **The hexagon keystones have no downsides.** Glass Cannon is now Keen Edge. Blood Magic keeps your full mana and pays any shortfall from health. Unbreakable can hop. Vampire heals out of a fight too. Skyborn and Momentum lose their penalties.
- **Beasts go for the Iron Hounds too,** not only you: a Hound clearly nearer than you, or one that just struck them. The Hounds take the blow and aren't hurt.
- **Wolves no longer stand inside each other** on the chase.
- **Juni carries a bow,** at her side as she walks and drawn down her arm when she shoots.
- **Rowan's whirl looks like one:** blade out at arm's length, the whole of him turning behind it, trailing arcs.

### More fixes from playing (1.5.15)

- **Scenes are played alone.** You leave the server world while a scene plays and rejoin where it left you. The server used to pull Sprout back to where it last had him, so he was missing from his own scenes when you were online.
- **"Played alone" only lasts while a story fight is going on**, or one of its foes is nearby. A stray story beast far away used to keep you off the server world.
- **Nobody appears or vanishes in plain sight in a scene.** People run in from just outside the frame and run out of it. Vesper comes and goes in a puff of dark smoke.
- **Chrome no longer offers to save the passcode as a password.** Once saved, the passcode box stays empty and the saved one is used.
- **Training ground:**
  - Juni says "Watch this one" before she shoots.
  - Rowan demonstrates from a pace away from the post, then steps back out of your way.
  - The practice slate is solid.
- Walking lines (like Rowan's "Keep up") no longer show under a scene's lines.

### B for bug, and fixes from playing (1.5.14)

- **B reports a bug** (or the Bug button at the bottom right), in a scene or out of one. It saves the frame as it was, a note if you add one, and everything needed to see it again: the scene and line, where everyone stands and what they're doing, the camera, recent errors and your save. It's one file in your Downloads. Test players moved to Shift+B.
- **The technique web (G) is always on the bar.** Before you have a path it shows the whole web and how many points are waiting; nothing can be taken yet.
- **Your name on the server world** is the one you play under in the first world, or your signed-in account's, rather than "Traveller 2".
- **Fixes:**
  - In the opening, Ilse heals Sprout where he lies. He stays down until she has, and her kneel holds instead of standing up every few seconds.
  - Ilse runs to the herb meadow, so she no longer arrives long after you.
  - In the Guild hall, Dace and Wren walk instead of sliding after cheering and laughing, leave by the door instead of through the wall, and nobody's feet sink into the floor.
  - In the Guild hall, the camera no longer stands inside the Telling Glass, which filled the frame with grains of sand.

### The tale sweep talks to people afterwards (1.5.13)

- **The nightly tale sweep** now also talks to everyone a finished tale leaves behind (Benno, Hesta, Pell, Wren, Dace, Odile) and checks they have something to say. An offer of another tale counts, since an offer comes before small talk.

### A stone for the shrine (1.5.12)

- **Brightwater's shrine:** once a day you can leave a river stone on it for luck, as Hesta suggests. Your stones make a small pile beside it that stays.
- **Duchess, at home,** comes to the end of her rope and bleats when you visit.

### The map knows where the tales go (1.5.11)

- **New places on the map (M):** the Hollow Oak, Benno's gate, the frostbells and the carved cairn.
- **Pell practises his letters** after The Dare (talk to him by the cooper's house).
- **The tale sweep** played all ten tales through on 1.5.10: 226 lines, nothing found.

### Signs that remember (1.5.10)

- **Signs change after tales.** "FOUND" is written across the lost-goat note on the east road. The Hounds' rules board gains a sixth rule in Rowan's writing. Odile pins a notice about library books beside the Guild's charter. A kite appears in the chalk drawing in the plaza. And the dare stone has your name on it.
- **The journal** counts the tales you've done.
- **More for Sunmere to talk about:** Pell's dare.
- **Fixes, found by the story bot's first full run from the beginning since 1.5.2:**
  - In the days after the Hounds found you, the ones "out on their errands" were placed inside the windmill. They now wait out of sight on the south road.
  - On the fifth night, Rowan stood between the camera and Sorrel as Sorrel spoke.
  - The bot itself kept re-reading the well stone instead of going home to sleep; it now reads each sign once.

### F goes to what you're looking at (1.5.9)

- **F picks what you're facing**, among the things in reach, instead of whatever is nearest. The Hounds stand close together, so F next to Juni sometimes talked to Sorrel.
- **Magistra Odile has a word** after Overdue (about the herbal's waiting list, and the word "provisional").

### Every tale, played through every night (1.5.8)

- **A tale sweep** (`tools/playtest/lacuna_tales.py`) plays every side quest from the first word to the keepsake, checking each line of each scene: whether the speaker is in shot, whether anyone or anything is in the way, and whether the camera is inside something or under the ground. It runs nightly alongside the story bot. On its first run it found one thing:
- **Fix:** in Cold Hands, Dace spoke his first line off screen while still walking in. He now starts nearer, and a line of narration covers his arrival.

### The Dare, and things that grow (1.5.7)

- **A tenth tale: The Dare**, for Pell (after his kite, once the Hounds' contracts have begun). Everyone brave carves their name on the stone by the Hollow Oak, at the far end of the Wakewood, where the wolves are. Pell is eight, so you go. Afterwards the stone has a new line when you read it. (Pell's Bottle-Cap Badge)
- **Things grow where the tales say they do:** pale frostbells among the high stones (white with frost after Cold Hands), silverleaf past the north gate, and Benno's purple clover. They used to be only glints.
- **The Named** says which slot each missing piece is for, and that rare drops come from named beasts, world bosses and the Ash Rift.
- **Fixes:**
  - Four tale scenes put their camera in the wrong place, because the ground's height was added twice. The carved cairn's moment (since 1.5.2) was filmed from under the ground. A test now catches this.
  - Pell's run starts 3 m from Pell, so pressing F next to him talks to him rather than starting the run.

### Cold Hands (1.5.6)

- **A ninth tale: Cold Hands**, for Wren (after What the Glass Took). Her frost came back, but quiet. She wants to let it go properly, up among the frostbells where she can't freeze anyone's washing. The golems up there wake at the noise, so you keep them off her while she works. Dace turns up at the end, just walking past, two hours from town, with soup. The hollow stays white with frost afterwards. (A Silver Sash, Second-Best, a chest piece)
- **Wren and Dace stay at the Silver Sash's door** afterwards, with a word each for you (F).
- **Duchess bleats**: when you show her the clover, when you call her, and now and then while she eats. You can call the goat in the east meadow before Benno has asked you to (she ignores you).
- **More for Sunmere to talk about**: the frozen horse trough, and Benno's goat coming home.

### Pell's run, and people who stay (1.5.5)

- **Pell's run.** Once you've got his kite back, Pell has a route he'd take if he were allowed on roofs. Start at the chalk line by him: up the barrels onto the cooper's roof, then down and across the plaza to the well, the tavern's sign, the chalk Hounds, and back to Pell. A gold hoop and a column of light mark each checkpoint. Your best time is kept, and bronze (30 s), silver (22 s) and gold (17 s) are each worth experience the first time.
- **People stay where their tales left them.** Old Benno stays at his gate with Duchess, Hesta at her shrine, and Pell by the cooper's house, now flying his kite over the street. Press F for a word with them; some have something new to say after other tales.
- **The journal** lists tales before the things you've read, puts the tales on offer first, and shows the readings still to find as one line instead of nineteen "Not yet found" rows.
- **Fixes:**
  - The F prompt no longer touches the speech line on short windows.
  - The help screen lost a duplicated line and the old "M sound" key (mute is Ctrl+M).

### Overdue books, a goat called Duchess, and the Named (1.5.4)

- **Two new tales:**
  - **Overdue**, for Magistra Odile (once you've finished Dear Hesta). Three Guild library books are long overdue: Juni has had the one about bowstrings for four years, Pell has drawn hats on every wolf in his, and Ilse's herbal is at her sister's, full of her notes. Odile has something to say about the Telling Glass at the end. (Magistra's First Spectacles, a helm)
  - **Will Not Come When Called**, for Old Benno, by the signpost on the east road (the one with the note about a lost goat). Pick purple clover, find Duchess in the east meadow, and lead her home. She follows at her own pace, stops to eat now and then, and waits if you run too far ahead. Afterwards she lives by Benno's gate. (Duchess's Bell)
- **The Named.** The gear panel lists every unique in the game. The ones you've found show their name and lore, and the rest show only where they come from (a tale, or the land's beasts). A find stays on the list even after you salvage it.
- **Drills show the lit post plainly:** a gold diamond bobs over it, since the ring on the ground was hidden behind the posts.
- **Conversations look better:**
  - the small hero puts his sword or bow out of sight while he talks (he used to hold it out at whoever he spoke to);
  - the camera aims at the speaker's own height, so Pell is no longer a tuft of hair at the bottom of the frame.
- **Fixes:**
  - When a tale you've already started needs someone, talking to them does that, rather than starting a different tale they're offering.
  - The game's lines and companions' remarks sit above the Gear/Web/Journal/Map/Help buttons; on narrower windows they ran under them.

### Dear Hesta, and more (1.5.3)

- **A map (M).** The whole land: Sunmere, the Wakewood, Brightwater and the north stones, with where the story leads (gold), the tale you're on (blue), anyone with a tale for you (!), Thessaly's contract (↻), today's mark, and the things you've read. Mute is now Ctrl+M.
- **Practice at the training ground.** By the slate near the shooting line, a Sharpshooter can try Juni's target practice and a Berserker Rowan's drill. One target or post lights up at a time: hit it before it goes out. A round lasts 40 seconds, quick hits in a row double your points, and your best is kept. Reaching bronze, silver and gold each gives experience the first time, and Juni and Rowan have something to say about your score.
- **Seven more things to read**, out in the far places the map now leads you to: under the old rowan, by the Hollow Oak, in the Deepwood, and on the far stones and pastures (nineteen in all).
- **The B key no longer adds test players** unless the test numbers (F3) are showing.
- **A tale for Rowan: Dear Hesta.** Ilse had a sister at Brightwater, and Rowan never wrote to her. He can't get past "Dear Hesta", so you write it for him and take it to her at the lake shrine. She sends back something of Ilse's for him. (Hesta's River Stone)

### Unwritten contracts, things to read, and beasts with moves of their own (1.5.2)

- **Unwritten contracts, one a day.** After Thessaly's first contract, she waits by the tavern with a new one each day (a green ↻ shows when it's ready). The Unbound have cut their mark somewhere in the land: the Hollow Oak, the Deepwood Stone, the Boundary Post, the Drovers' Stone or the Eastern Cairn. Settle the restless beasts round it, break the mark, and the Ninth Hand pays you in experience and a piece of gear that is Keen or better.
- **Things to read.** Twelve signs, plaques and scratches round the land. Press F by one to read it:
  - the well stone, the Guild's charter (with a note pencilled in), and the Hounds' rules on the training-ground board;
  - a child's chalk drawing in the plaza, the stone Juni left at the glade, and the Wakewood's waymarker;
  - Brightwater's sign, which mentions you can swim, and others.
  
  The journal keeps the ones you've found, and each is worth a little experience the first time.
- **Beasts with moves of their own:**
  - A Thornhog paws the ground, a lane is marked on the floor, and then it charges along it. Roll or jump out of the way. If you put a tree between you, it runs into the tree and dazes itself.
  - A Cairn Golem that gets close raises its arms, marks a ring round itself, and stamps. Jump, roll, or get out of the ring.
  - Wolves hunt as a pack. One that notices you howls, and up to two more nearby come with it.
- **Three quiet emotes:** Think (a hand to the chin), Salute, and Look there, which points where you're looking and is handy when playing together. They use whichever hand isn't holding your weapon.
- **Fewer shadows to draw:** townsfolk more than 16 m away, and the story's people more than 22 m away, no longer cast shadows.
- **Fix:** a world boss's slam could miss a hero standing on a hill, because the game mistook his height for a jump.

### Between worlds without a fuss, gear worth chasing, and nothing walking on air (1.5.1)

- **Going between worlds is seamless.** No more "Leave site?" prompt when the crack or the tear takes you across. Once Lacuna has begun, going back to the first world is a **flashback**: sepia edges and a "A flashback" tag, so the story never seems to contradict itself. "Back to the present" returns you.
- **Playing on the server world:**
  - Joining keeps you where you are (nudged out of anything solid), not at a fixed spot.
  - If you were on a server last time, you're put back on it automatically.
  - Parts of the story that have their own foes (Vesper, the ash contracts) are played alone. The game rejoins the server by itself when that part is over, so no more markers at foes nobody else can see, and no reconnecting after each cutscene.
- **Swim in the lake.** Wade in, then float. You're slower and can only dash while swimming, as in Wuthering Waves. Beasts keep to the shore.
- **Keys by the left hand:** Tab (or I) opens gear, G (or P) the technique web, Z (or J) the journal.
- **Technique web goals:**
  - Click a node you can't afford yet and you learn as far along its path as your points allow. The rest is marked as a goal (a gold dashed path).
  - New points go toward the goal by themselves as you level. Shift-click sets a goal without spending.
- **Gear worth chasing:**
  - Lacuna has its own rarities: Plain, Fine, Keen, Fabled, Hallowed, Unforgotten, and the rare Named uniques.
  - Hallowed and Unforgotten pieces carry a strong damage passive: Execute, Opener, Echo, Surge or Big Game.
  - Every slot has its own icon, which changes with the base, and uniques get a star.
  - Elites, named beasts and especially bosses drop more and better (a boss gives four pieces, Fabled or better) and give more XP.
- **Side quests: Tales of Sunmere.** Look for a **!** over someone's head. Each tale is safe to skip and gives experience and a keepsake, a unique that never drops anywhere else:
  - *What the Glass Took.* Dace asks you to look in on Wren, whose ice has gone quiet since the Telling Glass. Frostbells from the cold north stones bring it back a little. (Wren's Frostbell)
  - *Where She Can Watch.* Juni can't face Ilse's stone alone. Bring three silverleaf: one for the cut, one for the fever, one for luck. (Ilse's Silver Thimble)
  - *Rowanwood.* Sorrel's fire failed against Vesper. Drive the wolves from the old rowan in the heart of the Wakewood, and he carries a staff of it from then on. (The Rowanwood Whittle)
  - *A Kite on the Roof.* Pell's kite is stuck on the cooper's roof, and he isn't allowed up there. You are. (Pell's Lucky Laces)
  - *The First Unwritten Contract* (after Act I). Thessaly sends you to a shepherds' cairn the Unbound have carved. When you touch it, the Link shows you the keep of white stone again. (The Signet of the Ninth Hand)
  - The tale you're on shows in the side tracker and in blue on the compass. The journal lists them all.
- **Use the land in a fight:**
  - A Berserker's heavy blow (and the last blow of a string) knocks beasts back. One knocked into a tree, a rock, a wall or a barrel is **slammed**: hurt again and stunned.
  - A Sharpshooter's fully drawn Charged Shot **pins** a beast that stands against something solid.
  - A Ricochet that hits a tree or a rock glances off it, toward a beast if one is near on that side, so you can bank shots round cover.
  - World bosses can't be moved.
- **Sunmere is furnished:** barrels, crates, sacks, lumber and wheelbarrows by the houses, banners and a weapon rack at the Guild, the Hounds' tent and racks at the training ground, and lilies on Brightwater. You can stand on the low ones. Ilse has a stone by the training ground, and the Wakewood has an old rowan at its heart.
- **Sunmere talks.** Passers-by say a word now and then, or a few to each other: the price of salt, a teething baby, the miller's third wedding. As the story goes on, they talk about what the town has heard: the boy the Hounds found, the cracked Glass, Ilse, the dragon you never killed, and the tales you finish.
- **Lighter frames.** People and beasts off screen are no longer drawn at all (every body was drawn, and drawn again into the shadows, wherever it was). In the Wakewood a frame now has about a quarter fewer triangles than in 1.5.0, even with the new statues, props and people.
- **The Telling Glass is inside the Guild hall** now: a long stone hall with banners, benches and lamps. Odile and the Guild's board wait by the hall's door.
- **Vesper fights like a threat:** bolts, a lance in a line, ash that falls where you stand, and a step behind you. Each has a marker you can read and dodge.
- **The path trials' teachers show each move first** (Rowan in the ring, Juni at the line), then you try it.
- **Emotes set right on the boy:** the hands meet in Clap, Sit is on the ground, and Cry is now Disappointed (a quiet slump, for a drop you didn't want).
- **The Sharpshooter's scope keeps its aim:** the same point under the crosshair, scoped in or out.
- **Nothing looks wrong any more** (and the story bot now checks for each of these, so they stay fixed):
  - Nobody walks on air. Feet are measured from where each body stands, so the Company and the iron hounds stay on the ground, and props sit on the hills.
  - People and beasts in the distance are still bodies of their real models, not pills. The cost stays the same: one draw per kind.
  - A scene waits for its cast to load, so no stand-in ever appears in a cutscene.
  - Hands stay out of bodies: a hand that ends up inside a chest is reached back out, and Rowan's hand goes round his belly to the hilt, not through it. A check plays every cast member through every clip and fails on any clipping.
  - Rowan's fingers close round his sword's grip, and the hilt sits in his fist instead of at his wrist.
  - Buildings have their models' real shapes: you can climb stairs and steps, walls block, and the woodpile is solid.
  - Nobody stands between the camera and whoever is speaking: training dummies, posts and people are all checked, and the camera moves when they're in the way.
- **Kinder words:** Rowan tells you plainly you could become the greatest of this generation. A pass over the lines removed a few that didn't fit (the letter is addressed to "Sprout", since you have no other name).
- **Smaller fixes:**
  - The Gear, Web and Journal keys hide during scenes.
  - The silverleaf no longer floats.
  - Reopening the game mid-trial no longer breaks it.
  - (First world) Catching a Tide thief no longer shows the Wishthief's banner.

### Lacuna opens: the crack on the Verge, real hills, and a game that teaches itself (1.5.0)

- **Lacuna is part of the game.** Once your account has beaten all four of the Granted in Caelum, the crack in the air on the Verge widens and lets you through. Your hero falls into the other side and wakes there with almost nothing. Back through the tear in the Wakewood glade (once you have a path) returns you to the Verge. A Lacuna story already under way carries on as it was; a new one starts only through the crack.
- **Each world makes the other stronger.** What you become in Lacuna (its level, and the Memories that come back) adds health and power to every hero in the first world: about +42% at level 60 with every Memory back. Lacuna's Link power also returns a Memory at a time, so the hero grows back towards his peak.
- **Loading screens instead of frozen frames**, in both worlds. The game now prepares models, textures and shaders before you see them, so the first sight of a boss or a new map no longer hangs the page. Tips fill the wait.
- **Real hills everywhere in Lacuna.** The land rises and falls. Houses have roofs you can climb, and rocks and roofs can be stood on. Beasts, blows and spell marks all follow the ground.
- **Gear looks after itself** (as in the first world): better finds are worn for you, what you'd never wear is salvaged, and the bag sorts itself. Each can be turned off. You can also lock a piece, wear all upgrades at once, shift-click to salvage and double-click to wear. Each piece shows what it would change.
- **Fights you can read:**
  - A beast about to strike shows a red diamond with a ring closing on it. The blow lands as they meet, so dodge then for a perfect dodge. Blows from off screen are pinned to the edge they come from.
  - A beast you hit flashes white.
- **A coach teaches each move once**, at the moment it first matters: the four-blow string, dodging, the perfect dodge, the counter, the heavy blow, your path's skills, Phasewalk and the technique web. Each lesson goes away as soon as you do it, and never covers a cutscene.
- **H shows how to play:** every key, which lessons you've learned, and the optional tricks. A Help button sits by Gear, Web and Journal.
- **Phasewalk's button is the biggest one.** A gold ring fills round it and it says READY when full.
- **No more crash after a long session.** Every dodge and heavy blow left a little piece of GPU memory behind (the afterimage's bones), as did Lacuna's cutscene cast and the first world's Shadowdancer shadows. Over an hour or so the page ran out and crashed. All of these are now freed.
- **Server-world heroes get the echo too,** worked out from the account's own Lacuna record rather than the browser's word.
- **Smaller fixes:**
  - Companions, beasts and leap landings no longer pass through rocks that sit in a hollow.
  - A cutscene's camera is never placed inside a house.
  - A companion's line no longer sits on top of a note.
  - Lacuna's page is no longer labelled a test land.
  - (First world) The controls are in the pause menu too.

### Two fixes for playing on a server (1.4.5)

- **The Shadowdancer's swap works online.** On a server, your page calls you player 0, but the afterimages the server sends carry its own id for you. So the swap indicator, and the camera moving to the afterimage, never found yours. Offline it always worked.
- **Ticking a rarity under Never scrap no longer crashes the game online.** The gear window sent the change and redrew itself, and each redraw sent it again, because on a server your hero's copy only changes when the server says so (and it never did). It now sends each change once, and the server sends auto-scrap's settings back.

### A ceiling on loudness (1.4.4)

- **Nothing the game plays can get past a set loudness** (half of full scale), in either world, sound effects and music alike. The last thing before the speakers is a soft clipper that leaves ordinary sounds untouched and rounds off a pile of them (a lot of gear picked up at once, a boss and its summons falling together). The worst case measured went from 2.6 times full scale down to the ceiling.

### Phasewalk freezes everything in sight, keystones that hit harder, and quieter boss kills (1.4.3)

- **Phasewalk reaches everything in sight** (150 m, as far as the land is drawn): every beast you can see stops, not only the ones nearby. The gold circle is now just a seam round the walker. Falling Tears still picks the 10 nearest held beasts within 40 m.
- **Keystones lead with offence.**
  - Each now gives crit chance, critical damage, ability haste, attack speed or damage. For example, Glass Cannon is +35% damage, +10% crit chance and +25% critical damage.
  - What each one used to be about stays as its bonus: Featherfall's third jump, Blood Magic, Dervish, Patience's crit rule.
  - The drawbacks are smaller: Momentum standing still and Skyborn on the ground cost less, and Featherfall and Eagle Eye no longer cost health or attack speed.
  - Cooldown reduction is now called ability haste.
- **Where the gear is:** Gear (I), Web (P) and Journal (J) buttons now sit by the skills. Gear glows with a count while new finds wait. Your first find says where to look, and every find reminds you of I.
- **Skip to choosing a path** puts you at the training ground, where the choice is made and Rowan waits after it, instead of wherever the land starts you.
- **The mouse stays visible through every cutscene.** A key pressed to advance a line used to hide it again.
- **(First world) Boss kills are no longer deafening.** A Deep boss's fall stacked a full chime for every Immortal it dropped, plus a death sound for each of its summons. Now:
  - A pile of drops chimes once.
  - A boss's fall plays once, and summons dying with it add nothing.
  - A pile of Eternals gets one fanfare.
  - The limiter on sound effects is firmer.

### Phasewalk reworked into an ultimate, and a round of Lacuna fixes (1.4.2)

- **Phasewalk is now an ultimate** (V when the gauge is full).
  - **How it fills:** every blow that lands and every dodge add to it, and perfect dodges, counters, perfect releases and full strings add far more. It fills in about one good fight.
  - **What V does:** for 5 seconds time stops round you. Every beast within 15 m is held still, for you and anyone fighting beside you. A world boss or a story foe is only slowed.
  - **Your path's strike:** the Berserker tears a Rift Rend straight through everything held along his facing. The Sharpshooter's Falling Tears rains six volleys of arrows out of the air onto every held beast.
  - **Stored damage:** damage dealt to a held beast is kept and not felt. When time lets go, it all lands at once, 1.3 times over.
- **Its own look, from the Dimension Link:**
  - The world drains to ink, and the Link's gold cracks in from the edges of the screen.
  - The walker draws a gold thread behind him (no more rainbow afterimages).
  - Held beasts are bound in loops of gold thread, with a taut thread back to him, and the thread snaps when time lets go.
  - Everyone nearby sees all of it.
- **Phasewalk online, and for older saves:**
  - Online, the gauge now comes from the server, so it fills on the shared land too.
  - Heroes already past the fight with Vesper get Phasewalk without replaying the story.
- **Cutscenes:**
  - The talk camera no longer stands inside someone (it chooses the clearest shoulder, and hides anyone still at the lens).
  - The land's beasts leave you alone while a scene plays. A wolf no longer attacks over Ilse's last words.
- **Skyfall lands on the beast under your crosshair.** Next to an enemy, it used to fling the Berserker his whole reach past it.
- **Crimson Oath shows it is on:** a red line runs round the skill, OATH over it, and the screen's edge breathes red.
- **The technique web:** right-click any node you hold to give it back along with everything that hangs from it, instead of unpicking from the outermost node.
- **The stony south starts along a wandering line, not a straight one,** and ground colours blend into each other over a few metres.
- **Small fixes:**
  - Loot notes showed raw markup ("Found: <span ...>").
  - No dodging with a bucket or an armful of wood.
  - A chip says how to run again whenever walking is on, in both worlds.
  - The Guild's contracts switch you to walking alone near their foes: on the shared land those foes were invisible, and the marker pointed at nothing.

### Sounds worth earning, the Shadowdancer's swap, and no freeze for an Immortal (1.4.1)

- **The Long Kunai, by subclass.** An Assassin (or a Rogue with no subclass yet) throws it from D or F again, as an active: a long reach to soften a pack and Mark it before diving in for the resets. Only a Shadowdancer has it as a passive that turns Starglass Kunai into it (both damages, piercing up to 4, thrown by the afterimages too).
- **A better kunai indicator.** Held, it shows the path it will fly and a ring on the enemy it will lock onto; a piercing one shows its whole reach.
- **Nightstep's swap, shown.** With your afterimage out, holding E now shows the swap itself (a line to the afterimage and a ring on it) instead of a dash, even while E is on cooldown, and the camera moves to the afterimage while you hold it, as League's F1 to F5 do. Let go and it comes back.
- **The Seraph's indicators cancel with right click,** as every other held skill does.
- **No freeze when an Immortal drops.** Each Immortal and Eternal on the ground carried a real light, and a new light makes every lit material in the scene rebuild its shader at once (16 of them, in one frame). They glow without one now. The light's wide circle on the ground and the rings on the ground are gone too; the beams, the turning rings round the gem and the sparks stay.
- **Pickups, each rarity its own voice.** From a soft wooden tick for a Common, through harp, celesta and a warm low string, to a horn call and a bell for an Ancient and a horn chord with bells and voices for an Immortal. Warmer as they rise, not higher. A boss's pile is one phrase now: the best of it, then a light patter for the rest.
- **An Eternal has its own fanfare,** a few bars on horns over strings with drums and bells, and the music steps back while it plays.
- **Quests sound kinder.** Finishing the work is a soft two notes on the harp; handing it in is a warm horn cadence into a low bell, in place of the high ding. Level-ups lost their highest note too.
- **Auto-scrapped gear** makes only a dry little clink, never a pickup chime.
- **A limiter on the sound effects,** so many at once never pile up into a blast.

### Phasewalk: half a step into the other side, where time runs slow (1.4.0)

- **Phasewalk** (Lacuna). Through the Dimension Link, half a step into the other side of it, where time runs slow:
  for 4 seconds you move, strike, dodge and recover 3.3 times as fast as everything else. Alone, the world itself
  slows to match (the screen drains of colour, the edges go violet, the music sinks, and a trail of coloured echoes
  follows you); together, nobody can slow the server's world, so you are simply that much faster in it (the server
  allows for it).
- **It is earned by fighting well**, nothing else: a gauge (the V tile) fills from perfect dodges (34), counters (20),
  perfect releases (25) and the last blow of a full string (8). Full, **V**.
- **It opens in the fight with Vesper.** Just after the Link wakes, as his next blow comes, the Link pulls you between
  moments: his blow hangs in the air until you step out of it (Shift: a perfect dodge), then strike back (a counter).
  He cannot be hurt until you have, so the lesson is the way through. Then the gauge is yours, full: V to try it.
- Tests for it (the gauge stays shut until the Link opens it, what fills it, V only when full, and the haste), and the
  story bot plays the lesson.
- The Lacuna HUD keeps health and mana clear of the skills on narrower screens.

### The Long Kunai on W, Caelum's waystones, auto-scrap that listens, and Lacuna fixes (1.3.2)

- **Rogue: the Long Kunai is a passive now.** Borrowed from the Sharpshooter (Mastery), it no longer takes a key of
  its own: it turns your W into the Long Kunai, thrown 26 m for your W's damage and the Long Kunai's together,
  flying on through up to 4 enemies and Marking what it hits (25% more from everyone). One button fewer for a
  Rogue to juggle; a Shadowdancer's Starglass Kunai keeps its afterimages.
- **Caelum's waystones** now list Caelum's maps (they showed only the world below). And once **any class of the
  account has beaten all four of the Granted**, all four of Caelum's maps are open on every class, from the Waygate
  and every waystone, as the road and the Deep already are.
- **Auto-scrap never takes what Never scrap protects.** The rarities ticked under Never scrap travel with the hero (auto-scrap
  runs in the game and on the server), so "Ancient and below" with Ancient ticked scraps up to Mythic. New choice:
  **Custom**, which scraps every rarity not ticked under Never scrap (say, keep Rare and Ancient, scrap the rest).
- **Lacuna, the heavy blow:** walking backwards while it charges no longer jitters (he turned to his feet one frame
  and his aim the next). The ding when the ring fills is gone; instead, **let go just as it fills** (within a quarter
  of a second) for a **perfect release**: 1.3 times harder, a longer stagger, a golden burst, a deep thud with steel
  ringing over it, and the world held still a moment. Held past it, the ring dims. (A trick in the H list.)
- **Lacuna, the chores:** a bucket waits by the well, and he carries it (with water in it) or an armful of logs in
  his arms.
- **Lacuna, the opening:** "A world boss has risen" no longer pops up in a story scene, or before your path is
  chosen. The first help line mentions the dodge and the heavy blow.

### Kinder music in Haven's lands (1.3.1)

- Haven's songs were written for the old synthesised voices, and two things in them hurt on the recorded instruments:
  **held organ chords** (the recorded organ is reedy, and a whole chord of it buzzes) and **leads written high** (a
  horn up to E flat 6, an oboe to F sharp 6, where the samples stretched up turn shrill). Their organ pads now play on
  strings with a soft choir under them, and a lead that climbs past its instrument's comfortable top goes down an
  octave (the whole part, so the tune keeps its shape). Measured on every song: the harsh top end (above 4 kHz) fell
  from 0.69% to 0.03% in Warden's Keep, 0.32% to 0.02% in Obsidian Maw (and the Shattered Wilds), 0.61% to 0.11% in
  Gloomcap Hollow and 0.35% to 0.02% in Stormspire, in line with Lacuna's themes. Lacuna's own themes are unchanged.
- A song no longer fades out and back in while its instruments load (Haven asks for its song twice a second).
- A test checks every Haven song for held organ chords and leads past their instrument's top.

### Fighting that feels like an action game, and a new HUD (1.3.0)

**Lacuna's fighting, reworked** (both paths, and the fists before them):
- **Strings of four.** Click, click, click, click: each blow is its own move. The Berserker cuts across, back, thrusts
  (stepping in) and finishes with a wide spinning cut that staggers; the Sharpshooter shoots twice, looses a pair, then
  one that flies on through. A moment's pause starts the string again. A whole string hits harder than the old Cleave.
  Holding the button no longer fires on its own.
- **Heavy blows.** Hold left click: a ring fills under you (and round the crosshair); let go. Stronger the longer you
  held, up to 3.2 times at full (the Berserker's Sundering Blow, the Sharpshooter's Charged Shot, a boy's Haymaker).
- **The dodge (Shift)**, for everyone: a quick dash the way you move (or back), untouchable while it lasts; hold Shift
  after it to sprint. **Perfect dodge**: dodge just before a blow lands (watch the wind-up, or a world boss's ring) and
  the attacker staggers, a little mana comes back, time slows for a moment (playing alone), the screen flashes blue and
  a glowing afterimage stays where you were. Your next blow is a **counter**: the Berserker dashes in for a 3.4 times
  Riposte, the Sharpshooter looses a fan of three arrows that fly on through.
- **Plunge**: with a sword or fists, jump and strike in the air to drop onto what is below.
- **The feel of it**: a bright crescent for every cut (each blow of a string at its own angle), sparks and a flash
  where a blow lands, hit-stop (a landed blow holds every body still for a few hundredths of a second), the camera
  shaken and pushed out for big blows, shockwaves for slams and plunges, glowing streaks behind arrows, spinning cuts
  for the Whirlwind, a pillar of red for the Oath, sounds for each (a finisher, the charge, the heavy blow, the counter,
  the shimmer of a perfect dodge), damage numbers that pop (crits big and gold), and a hit counter.
- New tricks in the **H** list: a full string, a heavy blow at full charge, a perfect dodge, a counter, a plunge.
- The sim (and the server) decide all of it: tests for strings, heavy blows, the perfect dodge, the counter and the
  plunge. Slowed time is only when alone: together, nobody can slow the server's world.

**A new HUD**, in both Lacuna and Haven:
- **Skill icons**: one drawn icon per skill (28 of them, `src/ui/skillglyphs.js`) on lit round tiles, each class in its
  own colour (Berserker amber, Sharpshooter ice-blue, Rogue violet, Mage blue). Cooldowns unwind as a sweep, with the
  seconds left; a tile flashes as it comes ready.
- **Lacuna**: the skills bottom right (left click, Shift, Q, E and a big R), with mana costs in chips, COUNTER over the
  blow after a perfect dodge and a ring while a heavy blow charges; health and mana wide at the bottom with your level
  in a badge (and a pale trail behind lost health); bigger beast health bars; the testing numbers only on F3; the
  walk-together and sound panel folded into a button at the top left.
- **Haven**: the same tiles for its skills (the R bigger), a brighter level badge, rounder bars, quieter buttons.

### Smoother music, a compass, and beasts that lose patience (1.2.1)

- **Music no longer stutters.** The player queued notes only a fifth of a second ahead, so one slow frame (ground
  loading, a busy fight) emptied the queue and the notes it missed then played all at once, late. It now queues
  0.8 s ahead, and a note whose moment has passed is left out so the beat keeps its place. Measured in a slow test
  browser (4 frames a second): late notes went from 3 in 27 (up to 0.32 s late) to none. The recorded notes also
  start where their sound starts (the files had 5-20 ms of silence first, different per note).
- **Quieter music**: a gentle limiter on the loudest moments, about 3 dB less overall, and Lacuna's music slider
  starts lower. A theme now has to be wanted for a moment before it takes over, so the edge of town or a
  stop-start fight cannot flip the music back and forth.
- **A compass** along the top of Lacuna: which way you face, and the quest's ◆ with how far (held at an end, with an
  arrow, when it is behind you).
- **The quest marker for far places** (past how far the game draws) used to drop to the bottom of the screen, as if
  under the ground. It now sits over the right place, or at the side it is nearer to when off the screen.
- **Patience.** A beast that cannot get at you now gives up over 6 seconds, shown as an amber line under its health,
  instead of turning for home at once. It is measured from where you pulled it, not from its home, so a beast met at
  the edge of its ground (or shot from range) no longer resets the moment the fight starts. Hitting it, or it hitting
  you, keeps it keen. A beast drawn far from home still chases and goes home (it used to freeze mid-chase).
- **Vesper** no longer jitters in his fight: he was moved 30 times a second, so on faster screens he stood still one
  frame and jumped the next, and he turned in a single frame. He is now eased.
- **The opening rescue** is quicker: all four Hounds come out of the trees together, and Rowan and Sorrel are already
  running while Juni shouts, instead of appearing after her line and going one at a time.
- **Lines**: Vesper now says plainly that he has decided to kill you and take the body; his last words are about
  being so close; Juni calls the Ninth Hand a myth told to recruits.
- **The talent web is now the technique web** (and technique points): the story says you cannot gain more magic,
  only better technique.

### Sound and music on real instruments (1.2.0)

- **Recorded instruments.** The music used to be played on synthesised tones. It now plays on samples of real
  instruments (28 of them, 4.8 MB: flute, oboe, recorder, horn, trumpet, strings, cello, harp, celesta, bells,
  choir, organ, timpani, taiko and more), loaded the first time a song needs them. Until they load, and when the
  game is opened straight from a file, the old synthesised voices play instead. The parts were evened out by
  measuring each one against the old mix, so no song got louder or quieter overall.
- **Lacuna has its own score**: nine themes. Sunmere Market (recorder and guitar), Under the Wakewood, The Tear,
  By the Hounds' Fire, Teeth in the Grass (fights, which hold for a few seconds after the last blow), Vesper,
  The Watchtower at Dusk, The Ash Rift (rifts and world bosses) and Alongside. Story scenes pick their own theme.
- **Lacuna sound effects**: swings, shots, hits (stone for golems), dodges, hurts, growls, bites, falls,
  footsteps that change on roads, jumps and landings, slams, level-up, loot by rarity, quest and bounty
  complete, boss arrival, rift waves, warnings before big attacks, birdsong in the wild and wind on the ridge.
  Sounds are placed: farther is quieter, and left or right follows the camera.
- **Lacuna volume controls** in the menu: effects and music sliders, a mute button, and **M** to mute.
- **The main game** plays its level-up (harp), pickups (celesta, then glockenspiel and bells for rare drops),
  waves and boss waves (horn and taiko), clears, defeats (cello), augments and rank-ups on the same instruments.
- Samples: the Fluid R3 GM soundfont by Frank Wen, rendered to notes by gleitz/midi-js-soundfonts, CC BY 3.0
  (credit in ASSETS.md). `tools/sound/samples.py` rebuilds `assets/sound/`.

### Animation fixes from the checker: 64 problems down to none (1.1.6)

- **Remade with Tripo** (about 360 credits): the **Mourner** (a knee-length lace dress and a short veil: the floor-length gown tore into shards in every move), the **Dune Scarab** (low and wide, legs planted: the old one stood upright and its rig hung its head under a leg), the **Court Guard** (a buckler instead of a tower shield that stretched into a slab) and **Edric** (a tabard instead of a cape).
- **The scarab walks like a beetle**: the gait generator now handles six legs, with a tripod gait (front and back legs of one side with the middle of the other), plus an idle, a bite and a fall of its own.
- **The Cinderling runs** instead of gliding (a run added to its existing rig).
- The checker only counts legs passing through each other when they were apart to begin with (many-legged rigs keep some together by design).
- The one finding left, the Seraph's wings folding through each other for a moment in its leap, is listed as known (tools/animcheck/known.json) and waits on a remake of the statue.

### Animation fixes from the checker: 64 problems down to 13 (1.1.5)

- **Feet stay on the ground in every animation**, heroes included: each clip is checked key by key when it loads, and wherever a foot would go below the ground the body is raised just enough at that moment (a dash, a lunge and a walk keep their shape; only the sinking goes). Falls and rolls go down on purpose and are left alone.
- **Wolves and thornhogs have a full set of their own**, made the same way as their walks: an idle (breathing, looking about), a **bite** (they draw back, head up, then lunge with the head down) and a **fall** (over onto their side). They bite in Lacuna instead of being pushed forward by hand, and the main game's wolves now swing and die properly too (they had no attack or death animation).
- Fast small enemies play their walks faster to keep their feet under them.
- The checker no longer asks the Wishthief for an attack (it never strikes), and judges heroes' walking speed correctly.
- **Still flagged** (each needs its model or animation remade; see the note in tools/playtest/README.md): the Mourner (its gown tears into shards in every move), the scarab (its rig is broken: legs in the ground), the court guard's and Edric's capes, the angel statue's wings in its swing, and the Cinderling's walk (too short a stride for its speed: it needs a run).

### Automated playtests, and natural walks for wolves and thornhogs (1.1.4)

- **Bots now play the game and look for what players would notice** (tools/playtest/README.md). They run on GitHub after every update and every night; anything bad goes to the *Playtest report* issue, with screenshots.
  - **The animation checker** plays every clip of every model (86 of them) and flags feet in the ground, walks that glide or skid, legs through each other, joints folded backwards, skin torn into shards, loops that pop, and enemies missing an animation, each with a strip of frames.
  - **The Lacuna story bot** plays from the first scene to the end of Act I like a player (follows the marker, uses things, reads every line, fights what the story sends) and flags getting stuck, a quest that stops moving on, unnamed speakers, a speaker off screen or behind a wall, the camera inside a house, the cast inside trees or each other, and `undefined` on screen. Its report shows every line of the story as it appeared.
  - **The menu bot** visits every map in the main game, stands on every Waygate, waystone and crossing, talks to everyone and opens every window.
- **Wolves and thornhogs walk and trot naturally**, from a new generator (tools/models/gait.mjs) that builds the gait the way four-legged animals move: legs in turn (back, front, back, front), each paw planted while on the ground, trotting in diagonal pairs when they hurry. The game now plays every creature's walk at exactly the speed it moves, so feet no longer slide.
- **Creatures' feet no longer sink into the ground** (many Tripo clips stood them a few per cent below it): each clip is lifted when it loads.
- **Fixed (found by the story bot):**
  - After the last ashen wolf, the tracker stayed on "4/4" instead of sending you to the glade.
  - A cutscene could start, or carry on, with the hero down: he then got up at Sunmere's gate mid-scene, and the end of Act I played in the town square. Scenes now start with him on his feet, and nothing hurts him while one plays.

### Fix: waystones after the Verge (1.1.3)

- **Fixed: after using a crossing on the Verge (the Way Up or the Way Down), every waystone opened that crossing's page instead of its own** ("The way up is shut to you", with nowhere to go, even in Caelum). A waystone now always shows its own places.

### Lacuna: beasts strike properly, and you can see it coming (1.1.2)

- **Every beast now has an attack animation, with a wind-up before each blow.** Golems raise both fists and smash; ash-thralls swing; acolytes cast; wolves and thornhogs draw back, then lunge. The wind-up lasts 0.4 s, and **stepping out of reach during it makes the blow miss**, so you can now dodge by reading the beast as well as by rolling.
- **Fixed: beasts were striking only once every minute or so after their first blow** (offline). Drawing the swing wrote the clock into the beast's own attack timer. They now attack at their real pace, so fights are harder than before; tell us if they feel too hard.
- Online, beasts' swings now show (they never did).
- Fixed: a page loaded during *An Invitation*'s wards stopped with an error; the Hounds no longer appear far off when the page loads mid-quest.

### Lacuna: here to hunt? Skip to choosing a path (1.1.1)

- **A skip for players who would rather hunt.** Until you choose a path, a button at the top of the screen (shown during the opening scenes too) offers to skip ahead. A minute's read of *the story so far* (the tear, the Iron Hounds, the Telling Glass) comes first, then you go straight to choosing Berserker or Sharpshooter, with the experience the skipped quests would have given you. From there everything for hunting gear is open, and the story waits in the journal as Main Story for whenever you want it.
- **Playing the opening again no longer wipes your experience, talents, tricks or gear.**

### Lacuna: gear to hunt for (1.1)

For anyone who would rather hunt than follow the story: none of this needs more than choosing a path (Quest 3).

- **Gear (I).** Five slots (weapon, helm, chest, boots, charm), six rarities (Common to Ancient) and **uniques**, named pieces that change how you play (Juni's Spare String splits your Shots; Featherweight Soles give a third jump; the Crown of Cinders makes you Vampiric...). Affixes are the talent web's own stats, so gear and talents build together. Item level is your level when it drops.
- **Salvage and craft.** Break gear into ash shards (one at a time, or all below a rarity at once); spend shards to **reroll an affix** or **add a star** (up to five, +10% each to everything on the piece).
- **Elites.** About one beast in sixteen is Ash-touched (ember glow, bigger, named bar): tougher, worth four times the experience, and it always drops gear. Rarer, **named beasts** (violet: Old Greymuzzle, Mudking, the Leaning Cairn...) drop two pieces, the first rare or better, sometimes a unique. Both wake as strong as whoever finds them.
- **World bosses.** Ashmaw, Mother of Wolves (far south-west), Old Gorge, the Barley Tyrant (far south-east) and the Cairn King (far north-east). Each comes back about twelve minutes after it falls, and everyone hears when it does. Mind the red circles: get out, roll or jump. Everyone who fought it gets three pieces of their own.
- **The Ash Rift.** The circle at the old watchtower never quite closed. Press F there and choose a tier: five waves of the Unbound and a Rift Warden, then a chest for everyone who stood in it. Higher tiers are tougher and pay better (more items, better rarities, a chance at a unique).
- The journal (J) lists all of it under *Hunting for gear*. On a server world, drops are rolled by the server; what you wear is checked against what could have dropped at your level, and your gear is kept with your account.

### Quest kinds, an Available Quests list, and the end of Lacuna's Act I (1.0)

- **Every quest is labelled with its kind**, as in FFXIV, so you know what you can leave for later: **✦ Main Story** (gold: follow these to see what happens next), **✚ New Content** (blue: unlocks something new, such as the Ring Glass or Haven), **❖ Side Story** (purple: optional stories), **! Side Quest** (pale: experience and rewards, safe to skip) and **↻ Repeatable** (green). The label shows when a quest is offered, in the journal and in the quest tracker.
- **The journal's right page now opens on Available Quests** (the old signboard logs are one tab across, under Lore): every quest you could take right now, grouped by kind, with who gives it and where, and a note of the level the main story picks up again at when it is waiting on you.
- **Lacuna, Quest 6: An Invitation.** A letter under the Hounds' door, signed T. The old watchtower on the north ridge at dusk, Thessaly, and three ash-wards round the tower, guarded by thralls (people, once) and an acolyte of the Unbound. Break the wards (F, once their guards are down) with the Hounds at your side, and find out what is under the tower. **The end of Act I.**
- **Lacuna's journal (J)**: what you are doing, and what you could be: the main story, new content (Moving Well with H, the talent web with P) and the Guild's bounties.
- **The Guild's bounties** (repeatable): the board by the Telling Glass has three a day (wolves in the Wakewood, thornhogs in the meadows, cairns on the stony north...). Take one, hunt them, hand it in for a good part of a level's experience. One at a time; X at the board gives one up.

### Lacuna: progress kept with your account (0.99.38)

- Signed in and joining a server world, your Lacuna progress (experience and so your level, each path's talent web, the tricks you have learned) is sent to the server and kept with your account, and sent again now and then as it grows. On another browser, joining hands it back: whichever has seen more experience wins (the story is played alone in the browser, so the browser earns it; the account keeps it safe and carries it about).

### Lacuna: the talent web (0.99.37)

- **P opens the talent web**: one great web of about 450 passive talents, shared by both paths (after Path of Exile's passive tree), the Berserker starting on its west side (reds: blood, fury, quakes, storms, iron), the Sharpshooter on its east (greens: precision, fletching, the wind, the hunt, stillness). North are the acrobats (jump height, damage in the air, faster bunny hops, more wall kicks), south vitality and the mind, between them ferocity and focus. Either path can wander anywhere.
- **Small nodes** give a little (4% health, 5% damage with arrows...); **notables** (named, bigger) give more or change a skill: *Wide Arc* (Cleave sweeps wider), *Split Shaft* (your Shots split into three), *Bank Shot* (Ricochet glances once more), *Earthshaker* (Skyfall stuns longer), *Eye of the Storm* (Whirlwind costs less), *Wall Runner* (another wall kick), *Slipstream* (bunny hops build faster)...
- **Keystones** at the edge change the rules: *Featherfall* (a third jump), *Skyborn* (more damage in the air, less on the ground), *Momentum* (damage from speed), *Glass Cannon*, *Unbreakable*, *Blood Magic* (skills cost health), *Vampiric*, *Eagle Eye*, *Dervish*, *Patience*.
- **A point a level.** Click a node to take it (and the way to it, if it is further out: the way lights up as you hover); right-click to give one back (as long as what is left is still joined to your start); "Give all back" starts again. Drag to move about, wheel to zoom; search lights up the nodes that match (crit, jump, Cleave...).
- Each path keeps its own web. In a server world your web goes with you, and the server checks it (joined up from your start, no more points than your level).

### Lacuna: levels (0.99.36)

- **Experience and levels, 1 to 60.** A gold bar under your mana. Beasts give experience (a wolf 12, a Thornhog 14, a Cairn Golem 30; a story's beast, ashen or a contract's quarry, twice that), each part of the story gives some once as you finish it, and each trick learned gives 40.
- **A level** is 4% more health and 2% more might (the Link multiplies them again), and a talent point for the talent web (coming next). Levels come quickly at first (a few wolves) and slow down.
- A save from before levels is given the experience for the story so far: Quest 5 done is about level 8.
- In a server world your level comes with you (for now, as the page says; with accounts, the server will keep it).

### Lacuna: moving well (0.99.35)

Tricks for those who want them, none of them needed (walk and jump as before and nothing changes). **H** shows the list, ticked off as you do each one.

- **Bunny hop:** press Space again the moment you land (or just before: it is remembered for a moment) and you keep your speed, a little more each hop, up to 1.7 times a run. Stop hopping and the extra bleeds away.
- **Slide:** **C** while running bursts you along the ground; **Space** out of a slide is a long, fast leap (about half as far again as a hop). C still walks or runs when you are standing or walking.
- **Double jump:** Space again in the air (about 1.6 m up all told).
- **Wall kicks:** in the air beside a tree, a rock or a wall, Space kicks you up and away from it, keeping your speed along it, and gives your double jump back (three kicks before you land).
- **Rocks can be stood on**, so the height is worth something: jump, double jump or kick your way up; walk off the edge and you fall.
- **The paths' launches:** the Berserker presses Space as Skyfall lands and bounces over two metres up; the Sharpshooter looks down in mid-air and shoots, and the recoil throws her up and back (once a jump).
- Speed is held to twice a run; the server's check allows for exactly that much, and takes your height, so standing on a rock in a shared world is not mistaken for standing inside it. Others see you up there too.

### Lacuna: the opening lies you down, even from a server world (0.99.34)

- **Lying in the grass, every time.** Started from a server world, the opening re-dressed the hero (as the boy in rags) after he had already been laid down, and the new model stood up; a landing could also get him up early. Now he is laid down again on whatever model arrives, and nothing but the scene's own "rise" gets him up.

### Lacuna: the real cause of the shaking (0.99.33)

- **A beast that stopped next to you kept shuddering.** Beasts are drawn eased between the sim's last two steps, and that pair only moved on when the beast did: one that had stopped was drawn sliding from where it stood a step ago to where it stands, again and again, thirty times a second (about 8 cm each way). Now it moves on every step, moved or not: a beast standing still is drawn standing still.
- **Beasts go round trees and rocks** instead of pressing into them (and being pushed straight back, which also looked like being stuck and shaking): held up, a beast veers off to one side for a moment, then comes on.

### Lacuna: beasts no longer shake as they come at you (0.99.32)

- **The shaking.** A beast at the edge of its reach stepped in and stopped on alternate beats as you moved about (an archer backing off made it worst), and each change restarted its walk or its stand: a violent shudder. Now a beast in reach stays put until you are clearly out of it (in a test of a wolf chasing a backing-off hero: 54 stop-starts in 13 seconds, now 12), its body only changes between walking and standing once the change has lasted a moment, and it turns smoothly instead of snapping round.

### Lacuna: the contracts can be finished in any order (0.99.31)

- **A contract's beasts no longer come back as its quarry.** When a hunted beast fell, the land brought it back after a while still marked as the hunt's, and the marker led you to it (a boar at Brightwater, long after that contract was done) instead of the contract still open. Fallen story beasts now come back as ordinary ones, and the marker names what it points at (the Ashen Cairn, an Ashen Thornhog...).

### Lacuna: fixes from playing (0.99.30)

- **Boars and wolves no longer bite from inside you.** Their bodies are longer than their reach, so they stood with their heads in whoever they attacked; each is now set back so its snout is at the edge of its reach, and the Thornhog is a little smaller.
- **Vesper's first fight ends on hits, too.** It used to end only when he had hurt you badly (or after a while), so an archer keeping her distance had to wait it out; now it also ends once you have landed eight blows on him. His cast is slower and blends in instead of snapping.

### Lacuna: Quest 5, Word Gets Around; real townsfolk and beasts (0.99.29)

- **Quest 5, Word Gets Around.** Spring, after the winter without Ilse. Rowan has three contracts from the Guild's board, posted for the Hounds by name ("Half of Sunmere thinks you killed a dragon"): a **cairn golem walking** in the stony north, **Thornhogs at Brightwater** that don't run, and **wolves howling past the east gate** in daylight. Do them in any order; the tracker and the marker show what's left. Every one of the beasts is grey with the same ash. Back at the Guild, Sorrel lays ash on four places on a map (the three, and the glade) and they make a ring with Sunmere in the middle. Odile won't rank you by the glass any more: **rank E, provisional**, a first in her years there. Dace manages "Don't let it go to your head, stray" and says Wren hasn't been well since the glass. Across the plaza a woman in a grey cape is watching; when you look again, she's gone. Next: Quest 6, An Invitation.
- **The Hounds fight beside you** on hunts (the ash wolves, the contracts): Rowan cuts, Juni shoots, Sorrel burns. Their blows are smaller than yours, and Rowan says why: "The kill's yours, Sprout: that's how you learn."
- **Real townsfolk.** The nearest dozen or so people in Sunmere are drawn as the main game's villagers (farmers, elders, a miner, children), each in their own clothes' colour, walking and standing with real animations. Further off they're the simple figures, as before.
- **Real beasts.** Close up, wolves are the main game's wolf, golems its golem, and **Thornhogs have a model of their own** (new, made with Tripo). Ashen beasts are the same bodies, greyed and darkened. The wolves in the opening are real wolves too.
- **Vesper has his own model**: slicked-back black hair with a streak of grey, a black and violet officer's coat. He used to be the old mage model darkened, and looked like Sorrel.
- **Choose your path from the keyboard**: 1 for the Berserker, 2 for the Sharpshooter (the mouse belongs to the camera until Alt is held).
- "A year." is now "A year passed in what felt like a single breath."

### Lacuna: hands, blades and arrows (0.99.28)

- **Palms face the body.** Every story character stood and walked with their palms turned forward, like a statue. Tripo makes its models with the palms forward; the animation library's are down, and the difference was carried into every clip. The animation tool now reads which way each hand faces from the hand itself and turns the forearm to match before moving the clips across. Everyone was rebuilt: the Hounds, Odile, Dace, Wren, Vesper (from his original model) and Thessaly.
- **Rowan stands with his hand on his hilt** instead of folding his arms (the fold didn't sit right on him). In the Guild's yard, Wren steps out of the way before he draws on Dace, and he stops clear of everyone: no more blade through a friend.
- **The boy's sword stays out of the dirt** when he runs. It's carried back and only a little down (the grown hero's angle put the tip in the ground).
- **Your arrows fly into the crosshair.** They used to fly level at bow height, so scoped they went in under the reticle. Now they rise onto the crosshair's line within a few metres. (Where they can hit is unchanged.)
- **Thessaly remade.** The first model's long open cloak hung between her legs like a third leg. She now wears a short grey cape over a leather jerkin, trousers and riding boots. The first model is kept for a future enemy. And she really does vanish: she presses the clasp into your hand, you look down at it, and when you look up she's gone.
- **Ilse's last moments are clearer.** You speak now, as Sprout: "Ilse?", then "Heal it, like you always do!" She answers "Not this one, Sprout." Rowan's line afterwards is finished: "She'd have been so proud of you."
- **Vesper walks out of the trees by a clear way** instead of straight into one.

### Lacuna: the story reworked, and fixes from playing (0.99.27)

- **The Hounds don't take you in straight away.** In Sunmere they ask around first: Rowan at the watch-house, Ilse at the temple, Juni's notice on the Guild board (someone has pencilled under it HAVE YOU TRIED THE WELL?), Sorrel in the records hall. Five days, and nobody comes. On the fifth night you overhear them on the step and they decide: you stay, and if someone comes for you one day they'll be glad for you. Then the chores begin. New short quest: **Someone Must Be Looking**.
- **Nobody is certain about you, and everyone is curious.** Ilse can't explain why your memory isn't coming back or why your scrapes heal so slowly ("I don't know what it is. I wish I did"). Sorrel thinks something about you doesn't add up. They're also proud of you: a full bucket at your size, two laps without stopping, and any technique copied after seeing it **once**. Rowan and Juni now show a move before each trial, and both are a little stunned when you get it first time. Lines that rang false were rewritten.
- **Quest 4 reworked.** Vesper is curious, not certain ("Is it you? ...It might be you"). He wants your body to study, and the blow he throws is meant to kill you. Ilse takes it. When the Link wakes you can hurt him, and he's sure to the end that nothing in this world can touch him. He doesn't run: the tear is no door. Bring him low, press Space ("For Ilse"), and **you end him**. The Hounds gather round Ilse; Rowan can't finish his sentence. In the cards afterwards, Rowan keeps setting out five cups every morning, and every morning it takes him a long moment to put one back.
- **Thessaly, of the Ninth Hand.** Weeks later a woman in a grey hooded cloak walks onto the training ground: the crown's hand that's in no ledger. She hedges everything she says. They think Vesper was a high-ranking officer of the Unbound, who want to call the Primordials into this world so their own can rise the way the gifted (the Granted) once did, which would bring chaos to Lacuna. She leaves a silver clasp shaped like a closed eye. (New model, new name: no more Marens.)
- **Nobody runs on the spot any more.** Every character now picks walking, running or standing from how fast they're really moving, every frame, with their steps matched to the ground covered. A walk that gets no closer for most of a second stops. A model that finishes loading late picks up what it was asked to do. So nobody slides in cutscenes with frozen legs, together or alone. Vesper gained a fall and a knock-back.
- **Arrows leave your bow, not the air above your head** (they were at a grown man's height), even mid-jump. **An arrow that visibly misses doesn't hit**: the hit check is tighter, and an arrow stops in a beast only when it really struck it.
- **Cuts land where you swing.** Looking down from close behind, the aim point could land on the ground *behind* you, so the swing went ahead and the damage went back. Attacks now never aim behind you. You turn to face the cut and hold that facing while it lands, and a pale fan on the ground shows its true reach and width.

### Lacuna: Quest 4, When It Counts (0.99.26)

- **After you choose your path, Rowan wants a word.** A year passes in a few cards (the training ground every morning, the lodging every evening, the fog never quite gone, nor the name Sprout). Ilse measures you: you **haven't grown at all** since last spring. Then a contract: **ashen wolves** in the Wakewood, ash in their fur, near the glade where they found you. Near the tear.
- **The hunt:** the Hounds set out with you along the west road and **follow you** (each a few steps behind, walking or running to keep up). Four ashen wolves; the marker shows the nearest. This part is played alone (like the opening).
- **At the glade the tear is stirring,** and a smiling man walks out of the trees: **Vesper, of the Unbound** ("We take the limits the sand puts on people, and we break them. And this one broke the sand."). The ash on the wolves was his. The Hounds go at him and it is nothing to him: Juni's arrow crumbles to ash, Sorrel's fire goes out, Rowan's blade stops in the air, and a lift of his hand throws all four of them down.
- **You fight him, and you cannot hurt him** (your blows barely mark him; Ilse keeps healing you). Then **Ilse steps in front of the blow meant for you**, and dies: "Hey, look at me. You're all right. You're all right now. Don't let that fog take you."
- **The Link wakes.** The fog floods in; the memories come all at once (the white keep, the gold thread, "keep it safe"), and a thread pulls tight behind your ribs where the tear once hooked you. From now on your Eternal gear lends you its strength in Lacuna (the Link was asleep until now), and for this fight you are three times as strong.
- **The second fight:** now you can hurt him. Bring him low and he steps back through the tear ("We'll meet again, little one. Grieve well."). The Hounds kneel round Ilse; Sorrel saw your eyes turn gold. They bury her on the hill above Sunmere, where the silverleaf grows. Nobody called you Sprout that winter.
- **Gestures look like themselves now.** Every one-off move a story character made (a wave, a cut, a cast, a laugh, a fall) was blending half-and-half with the idle still running underneath it; it now cross-fades properly. Falls and knockbacks also keep their drop to the ground. The Hounds gained a fall, a flinch and a knockback.
- Quest 5, Word Gets Around, is next. Vesper is the first Company's old mage model (the one that always smiled), darkened: no new credits.

### Lacuna: fixes from playing (0.99.25)

- **Deadeye follows your aim while you hold it.** Its direction was fixed when you pressed R, so scoping in mid-draw changed nothing; now the arrow flies wherever you point when you let go (or when it looses itself at full draw), scoped or not. (The server is told where you aim ten times a second while you draw.)
- **Rowan keeps his sword at his left hip** in town, on the road and in the Guild's yard, so he can fold his arms. He **draws it when it is needed**, his right hand reaching across to the hilt and pulling it out: coming at the wolves, on the training ground, and in the Guild's yard when Dace calls the hero a stray ("Walk away, Dace."). Then back it goes.
- **The Telling Glass's secret is quieter.** No black line: the sand the hero stirred just settles a shade greyer. Then **Wren** puts her hands on the glass and gets nothing at all, not a grain, and a hairline crack runs up it. Odile closes the telling for the day. Dace blames the stray. Only Sorrel, last to leave, rubs a pinch of the sand between his fingers: it clings, like ash. The glass stays cracked.
- **Ilse no longer walks on hooves.** Her model was made with her feet pointing up and a knee bent; the animation tools now straighten a bent knee and set an upturned foot flat before measuring (as they already did for arms). Juni, Dace, Wren and the hero, a little bent at the knee too, were rebuilt the same way.
- **Nobody walks through houses.** People in the story are kept out of walls and trees everywhere now (not only in the scenes), and Ilse goes to the meadow by the north road.
- **The Hounds no longer run on the spot** on the walk into town: held back (by the hero standing where they want to be), they stand instead.

### Lacuna: Days with the Hounds (0.99.24)

- **Between the walk into town and the Guild, three days with the Iron Hounds** at their lodging on the west side of the plaza. Each day a few chores (press **F** at the right place; the marker and the tracker show what is next), then **sleep** at their door: night, sometimes a memory, and the next morning.
  - **Day 1:** fetch a bucket of water from the plaza's new well for Ilse (he can only walk carrying it, arms shaking).
  - **Day 2:** keep up with Rowan's morning run, twice round the plaza (he waits, and calls, if you fall behind); then carry three armfuls of firewood to Juni, who supervises and teases.
  - **Day 3:** gather silverleaf with Ilse in the meadow past the north gate; then a lesson with Sorrel by the well: mana, elements, the Telling Glass, and the cold, empty air round the tear ("You feel like that, sometimes. When I look at you.").
  - The morning after: the Guild.
- **He gets stronger day by day:** 55% of his health and slower through the tear and on Day 1, 70% on Day 2, 85% on Day 3, whole by the Telling. The fog thins each morning.

### Lacuna: the hero arrives small, in rags (0.99.23)

- **A new hero for Lacuna** (Tripo, run 45966236093): a small boy, about a metre tall, in an oversized torn linen shirt, a rope belt, patched trousers and cloth-wrapped feet. Next to the Iron Hounds he is tiny, and he is meant to be. The older hero models are kept for later.
- **He starts with his fists** (Unarmed: a jab and a cross, 150 health, no skills). Rowan hands him a blade at the trial, Juni a bow; the path he chooses is the weapon he keeps. 1 and 2 only swap weapons once he has chosen.
- His clips: the library's idle, walk, jog, punches, flinch and fall, and the Berserker's and Sharpshooter's own moves and every emote, moved onto him. A smaller blade and bow (a bow can now be sized to whoever holds it).
- **The camera sits at his height** (closer, lower), and in the scenes a grown-up speaking to him is framed from low over his shoulder, looking up at them.

### Lacuna: a darker rift, a new opening, the Telling Glass, the Link asleep (0.99.22)

- **The rift is sinister now** (Lacuna's tear and the crack on the Verge): a black wound in the air with a thin pale-violet rim, lightning crawling off it, dark tendrils clawing out of its edges, scorched ground and ash rising.
- **A new opening, in three short scenes with play between.** No husk: the crack had whispered for weeks, and one night it *pulled*, and the hero walked in. He wakes with most of his memory gone: a **white fog** at the edge of sight (it thins as the story goes on) and **memories** that flash up white for a moment and are gone. Then: get up; **stumble out of the glade** yourself (walking only, he is too weak to run); the wolves and the rescue; then **go and see what Sorrel has found at the tear**, a memory, and a name: Juni calls him **Sprout** until he remembers his own.
- **A mystery in the grass** where he wakes: something glints. **F** to pick it up.
- **The Telling Glass replaces the crystal.** Both hands on a tall glass of pale sand: it answers your element (Dace's spirals up into a whirlwind: wind) and how much of it answers is your aptitude. The hero's: a few grains stir. Three, and no element. Then the grains he stirred turn black and draw themselves into a thin upright line, like the tear, and stay that way.
- **The Dimension Link is asleep** until the story wakes it (later: a Hound's death). Eternal gear lends nothing in Lacuna for now, and the beasts are a third as strong to match (a lone wolf: 140 health, bites for 14). Testing: add `?link=1` to the address to wake it.
- **Ilse's arms are back.** She (and Dace) were made in an A-pose, arms angled down, and every clip pushed them down again, into the body: only her hands showed, flat on her skirt. The animation tools now level the arms of a model made that way before measuring; all seven story characters were rebuilt. And nobody's feet sink into the ground any more (a clip that would sink them lifts the body back up).

### Lacuna: the classes rebuilt round mana, and Quest 3, Choosing a Path (0.99.21)

Both classes keep the feel of their Afterwish versions (the Warrior's Berserker and the Archer's Sharpshooter) but are rebuilt round Lacuna's mana: one has little and pays in blood, the other has plenty and pours it into one shot.

- **Berserker:** a small pool of mana (60, plus the Link) that barely refills on its own. **Battle Rhythm:** every beast a Cleave hits gives back 3 mana. **Blood Price:** short of mana, a skill takes the rest from your health (never below a tenth; the skill bar turns red when it would). **Bloodied** under half health: +25% damage, 20% faster blows, and your hits heal you (8%).
  - **Skyfall** (Q): leap where you look, crash down, stun what is under you for a second.
  - **Whirlwind** (E): *hold* to spin, cutting everything round you every 0.3 s while you keep running; 10 mana, then 6 a beat (or blood), up to 4 s. Let go to stop; the cooldown starts then.
  - **Crimson Oath** (R): a toggle. Cut yourself to 40% health with a roar that hurts everything near; the blood becomes mana. While it lasts you are always Bloodied, your hits heal a quarter of what they deal, and nothing lifts you above 49%. Press again to end it.
- **Sharpshooter:** a deep pool (120, plus the Link). **Steady breath:** standing still, mana comes back two and a half times as fast. **Long Watch:** +4% damage for every metre past the first two (up to +40%). **Steady Aim:** every third Shot is a crit for double and gives back 5 mana.
  - **Ricochet** (Q): an arrow that glances from beast to beast within 10 m: up to four.
  - **Evasive Roll** (E): roll away, untouchable, then shoot 50% faster for 3 s.
  - **Deadeye** (R): *hold* to draw. After half a second every moment held pours more mana in (up to 1.5 s more, 40 a second), each point +10% damage. Let go to loose it through up to three beasts: full, then 70% and **Marked** (+20% damage taken for 5 s), then 50% and **Pinned** (stunned 1.5 s).
- **The Iron Hounds' training ground**, outside Sunmere's east gate: a ring of straw posts and three painted targets at 8, 16 and 25 m. The posts are on the shared land: anyone can practise on them (they never fall and heal a few seconds after the last blow).
- **Quest 3, Choosing a Path:** after the crystal the Hounds go on ahead to the training ground. A short scene, then **Rowan's trial** (Cleave the posts; Skyfall into the ring; Whirlwind until the mana runs dry and spin on blood) and **Juni's trial** (the far target from the line; one Ricochet through all three; a Deadeye with 30+ mana poured in). The tracker ticks each step off. Then **choose your path**. It is where you start: 1 and 2 still change it any time.
- Quest 4, When It Counts, is next.

### Lacuna: Quest 2, The Crystal (0.99.20)

- **The Adventurers' Guild** now stands on the north side of Sunmere's plaza (a stone hall with red banners), with a paved yard and a **reading crystal** taller than a man. Walk round it; townsfolk walk round it too.
- **Quest 2, The Crystal:** after the walk into town the Iron Hounds go up to the Guild's yard and wait (the marker shows the way). Walk up to the crystal for the scene: Magistra Odile reads Dace of the Silver Sash (eighty-one: the crystal blazes), then you put your hand on it (press E) and it barely flickers. Three. Dace and Wren laugh; Juni nearly starts a fight; Rowan says they will train you themselves. And Sorrel notices the crystal has not gone out: a small amber ember still burns inside it, and stays there for you afterwards.
- **New characters** made with Tripo (run 45953668692): Magistra Odile, the Guild's crystal-reader; Dace and Wren of the Silver Sash, a high-aptitude pair who will be back as rivals. Dace's and Wren's laughing, clapping and cheering are Tripo's.
- **Quest 3, Choosing a Path** is next (the tracker says so).
- **Two more emotes:** Laugh and Clap (from Dace's clips), so the T wheel has ten, one for each number key.
- The cutscene player can walk the hero to a spot, and a scene can clear the townsfolk out of its shots.

### Lacuna: the Iron Hounds, emotes and emoticons (0.99.19)

- **The Company is remade and renamed: the Iron Hounds** (gunmetal and crimson, a hound's-head badge): Rowan (leader, sword), Ilse (healer), Juni (scout), Sorrel (mage), in a Korean-manhwa look, with calm, neutral faces instead of the old fixed smiles. Made with Tripo (Iron Hounds run 45939994405, and Sorrel remade standing straight in run 45941171305). The Marigold models are kept, unshipped, for enemies later (`assets/models/archive/`).
- **Emotes:** hold **T** for the emote wheel and let go on one (or press its number): Wave, Bow, Nod, No, Dance, Sit, Show off, Cry. Moving, attacking or casting ends it; Sit stays seated until you move. Players near you see it.
- **Emoticons:** hold **Y** for the emoticon wheel: a little face or sign pops up in a bubble over your head for three seconds (Happy, Laugh, Love, Wow, Sad, Angry, Sweat, ?, !, Music). Drawn in code, so they look the same on every computer.
- The server passes emotes and emoticons on to players within sight (at most one every 0.4 s each, known ones only), never back to the sender.
- The heroes gained the dance, sit, nod and head-shake clips (Universal Animation Library) and the wave, bow, show-off and cry clips (Tripo, from Juni).

### Lacuna: the opening, reworked (0.99.18)

- **People face each other now:** whoever speaks turns to whoever they are speaking to, the others turn their heads to the speaker, and the hero turns to them too (turning smoothly, not snapping). During the wolves the hero keeps facing them.
- **A conversation camera:** each line is framed over the listener's shoulder onto the speaker, so you see faces, not backs. Rowan walks over to Sorrel before answering him; Ilse's healing is a two-shot from the side; a faint sliver of the tear stays for Sorrel to study.
- **Nobody walks through anybody:** the Company, the hero and the wolves keep apart (and step round trees), in the scene and on the walk to town. (A walk that could never arrive now ends where it is blocked: the scene used to hang there.)
- **A natural walk and idle for the Company** (from the Universal Animation Library): Tripo's held the arms out with the palms forward. Brisk walk and jog too.

### Lacuna: the opening, the Marigold Company, and Quest 1 (0.99.17)

- **The opening cutscene** (first visit to [lacuna.html](https://afterwish.stunnedgames.net/lacuna.html); **Play the opening again** in the corner panel): the crack on the Verge opens, a husk runs into it, you follow; you wake in a glade in the Wakewood (tap Space to get up), powerless; wolves; roll away (E); the **Marigold Company** cut them down. Esc (or the button) skips: everything ends where it would have.
- **Quest 1, Waking Up:** the Company walks you along the road to Sunmere, talking on the way (Rowan's marker shows where they are). Fall behind and they wait and call you. They stay by the plaza afterwards (Quest 2, The Crystal, comes next).
- **The Marigold Company** made with Tripo (380 credits): Rowan (leader, sword), Ilse (healer), Juni (scout), Sorrel (mage). Their walking, talking, kneeling, nodding and fighting are from Tripo, the heroes' own clips and the Universal Animation Library (free).
- **A cutscene player** (`src/lacuna/cutscene.js`) for every scene to come: cards, lines of dialogue (Space or click), camera moves, actors, prompts (tap a key), blur, shake, letterbox bars.
- **The heroes jump properly now** (a push-off and a landing, from the Universal Animation Library), in Lacuna.
- The glade and the roads are kept clear of beasts. Story progress is kept in this browser for now.

### Lacuna: jump (0.99.15)

- **Space jumps** (about a metre, two thirds of a second; from the ground only). Friends see you hop. It does not dodge anything (that is the Sharpshooter's Roll). The models have no jump animation yet: they hop with a little lean.

### Lacuna: kinder controls (0.99.14)

- **Ctrl (or C) toggles walking** instead of being held (holding Ctrl set off the browser's own shortcuts).
- **Coming back from another tab or window:** any game key (or a click) takes the mouse back for looking round; the click no longer goes to waste.
- **Hold Alt to use the mouse:** hover over a skill for what it does, its mana and cooldown, or over a beast for its name, health and how hard it hits; let go and it looks around again (0.99.16: a hold, not a toggle). After chatting, the mouse comes back by itself.

### Lacuna, phase 2 begins: combat (0.99.13)

On [lacuna.html](https://afterwish.stunnedgames.net/lacuna.html), alone or together:
- **Health, mana and two classes** (the opening's two, working names). **Left click** attacks (hold it), **Q E R** are skills, **1 / 2** swap class:
  - **Berserker:** Cleave; **Leap** where you look and smash the ground; **Whirlwind**; **Bloodrage** (+40% damage, blows heal you). Hits harder the more hurt he is.
  - **Sharpshooter:** Shot; **Volley** (five arrows); **Roll** (a swipe mid-roll misses); **Deadeye** (drawn, then one shot through everything, six times as hard). **Hold right click** to look down the scope (first person).
- **Beasts fight back**, fall, and come back 45 s later (not while someone stands on their ground). Go down and you get up at Sunmere's gate.
- **The Dimension Link:** your Eternal gear (each slot once, at its best level across your classes) multiplies your health and damage: x1 with none, x3 at level 10 in every slot (what beasts are tuned for), x4.4 at 30. Together and signed in, the server reads your own account's gear; alone it reads this browser's saves. **L** tries levels 0 / 10 / 20 / 30 (alone).
- Damage numbers, health bars over hurt beasts, arrows in flight, rings for the slam and whirlwind; trees between the camera and you step aside.
- On the server every blow is the server's: your page shows your own at once and the server confirms them.

### Lacuna: walk the test land together (0.99.12)

- **The server world now runs Lacuna's land too**, at its own address (`/lacuna`, the same passcode as Haven). On [lacuna.html](https://afterwish.stunnedgames.net/lacuna.html), **Walk together** (bottom right): type your name and the passcode, and you are on one shared land with whoever else joins. The game's own server world is untouched.
- You move in your own browser (no delay); the server checks every step (nobody faster than a sprint, nobody through a tree) and puts you back if not. It runs the beasts for everyone; each player is sent only what is near them.
- Other players appear as their class's real model with their name over them; swapping class (1 to 4) shows for everyone. **Enter** to chat.
- The overlay shows ping and the real data coming in (two players: about 3 to 4 KB/s while beasts stream in, much less once they settle).
- `src/lacuna/room.js` (the server's half), tests in `test/lacuna.test.mjs` (passcode, cheating checks, chat, who sees what).

### Lacuna, engine phase 1: the test land (0.99.11)

Chapter 2's engine, built apart from the game on its own page: **[lacuna.html](https://afterwish.stunnedgames.net/lacuna.html)** (not linked from the game; nothing in it is final art).
- **A 512 m land in 64 m chunks** (`src/lacuna/land.js`): Sunmere (the first town) in the middle, the Wakewood to the west, meadows, a lake, stony ground to the north. Made from a seed, chunk by chunk, the same everywhere; collisions through a spatial hash.
- **Streaming** (`view.js`): only chunks within 150 m are drawn (one built per frame, far ones taken down) under a haze; trees, rocks and beasts are instanced, so it stays around 25 to 80 draws.
- **Sleeping beasts** (`sim.js`): 656 beasts; only the ones near a player think. One player: under 0.05 ms a step. Nine across the land: about 0.1 ms.
- **Townsfolk** (`crowd.js`): 150 people on Sunmere's streets, run in each browser only, with distance level of detail.
- **Sync** (`net.js`): each player is told only what is within 150 m and only what changed, 8 bytes a thing, 10 times a second. Measured with nine players wandering: about 2 to 3 KB/s each (goal: under 20).
- Over the shoulder (mouse look), your real hero, **1 to 4 to swap class**, **B** to add test players, **F3** for the numbers (fps is the one to check on your own machine: goal 60).

### Arrive in the middle of the keep (0.99.10)

- Logging in, or taking the Waygate to the Wishkeep, now puts you in the middle of the keep between the Hearth and the Waygate, facing the Hearth (it used to be by the road to Haven). Walking in through a beacon still puts you by that beacon.
- **The Verge is on the Waygate** once your keep is open, arriving in the middle of the Verge facing the crack.

### The Verge is shared (0.99.9)

- On the server world the Verge now works like Haven: everyone on it is in the same place, so you see whoever else is heading down to the Deep or up to Caelum. Parties stay together, a second Verge opens if one fills up (16 players), and playing alone still gets you one of your own.
- The Deep, Caelum and the rest of the maps stay one copy per party, as before.

### Beacons between Haven, the Wishkeep and the Verge (0.99.8)

- **Haven has two new beacons:** one home to your Wishkeep and one to the Verge, each at the end of its own road out of the plaza. Until your keep is open they stay shut and say why.
- **The Verge has a beacon down to Haven**, so you can go Haven to Verge to keep (and back) on foot, without the Waygate.
- On the server each beacon goes to your own keep, as the Waygate does.

### Fix: black blocks over the screen (0.99.7)

- The new exit beacons from 0.99.6 could black out large parts of the screen on some graphics cards. A rounding slip gave a few points of each beacon's light column an invalid brightness, and the glow (bloom) effect spread it across the screen. Fixed, with a test that checks every point of the new gates.

### The Verge: home at the keep, the ways up and down, and a crack in the air (0.99.6)

- **Once your Wishkeep is open, you start every session there instead of Haven** (on your own and on the server world). The keep's own Waygate, just south of the Hearth, still goes anywhere.
- **A new map off the keep, the Verge** (through the second beacon out of the keep). It's safe, and it holds two gates you walk into:
  - **The Way Down:** the old stone arch, now with a dark violet veil. Standing in it opens the Deep's list.
  - **The Way Up:** floating white steps under a gold halo. Standing in it opens Caelum's list.
  - Coming back from the Deep or Caelum takes a keep owner to the Verge, beside the gate they used. Without a keep, it's still Haven.
- **The crack:** a tear in the air at the back of the Verge. Look at it with G or right-click. For now it only hums, and it reads differently once all four Granted have fallen. It will be the way into Lacuna (Chapter 2).
- **Map exits are now beacons:** a soft column of light with rising rings and motes, which brightens while you stand in it, instead of the old swirling portal.
- Fixed: Asterfell had a second copy of its houses stacked on the first.

### The hero, younger (0.99.5)

- **All four heroes and their Eternal forms are remade younger:** teenagers now, slimmer and about a head shorter than before, with the same outfits and colours (Tripo, 8 models, 495 credits). Every animation carries over unchanged: idle, walk, run, attacks, skills, the sheathing (copied onto the new bodies with `tools/models/copy-clips.mjs`).
- The story behind it: the queen's wish kept her child as they were, so the hero wakes years later still young (see `docs/design/chapter-2.md`, *The fall of Votum*).
- The old adult heroes are kept in `assets/models/archive/` (not shipped) for future enemies.

### See where skills land, the Night from anywhere, blessings by themselves (0.99.4)

- **Skill previews:** hold a skill key to see its reach and the ground it will cover: a ring at its range, plus a circle where a leap, meteor or zone lands, the line of a shot, the path of a dash, the cone of a cleave, or the circle round you of a nova. Let go to cast it there; a quick tap casts as before. Right-click or Esc puts it down. Over the shoulder it shows where the crosshair is, with a low wall of light round the landing circle so it reads from eye height; the Seraph's skills (Descent, Hand of Heaven, Lux Aeterna, Wingbeat and the rest) and the god's miracles in a Night (in gold) show too. It can be turned off in the settings ("Show where skills land while held").
- **The next Night, from anywhere in your keep:** `[` and `]` change its level, and the top of the screen shows it ("next: Night 32 (new)"). Holding N calls that one, and the Hearth's picker is the same setting, so they always agree.
- **Wrong Night at the top, fixed:** if a raid's horns were already sounding (raids come two Nights under your best), a Night you called was quietly ignored and you fought the raid, so the top read "Night 29" when you had called 32. A Night you call now takes the raid's place while it is still only horns; once a raid is fighting, you are told to hold it first. Holding N also used the last Night you called, not the one picked at the Hearth.
- **Blessings by themselves:** each blessing at the Observatory has an **Auto** tick. Ticked ones are bought as you call each Night, if you have the Faith (and you are told if you don't). Tick only the ones you want.
- **The keep's people go indoors at night:** settlers no longer speak (their bubbles went with them) or get in the way during a Night; any bubble showing when the Night starts goes. Your heroes still shout.
- **Press G, over the shoulder too:** the "G Talk to…" / "G Read the Wishes" tip now pops up just under the crosshair in first person (it was hidden there).

### Every building its own, and solid (0.99.3)

- **Buildings:** the same cottage no longer stands everywhere. Each house is now a building of its own, from KayKit's Medieval Hexagon Pack (free, CC0; see `ASSETS.md`):
  - **Haven:** a tavern, a chapel, a windmill, two different homes, and Bram's forge beside Bram. The plaza well is a proper well with a roof and bucket.
  - **The Wishkeep's halls:** the Bastion is a small castle, the Lodge an archery range with targets, the Observatory a tall blue tower, and the Market a market. The cottages that come as the keep grows are all different: homes, a tavern, a windmill, a lumbermill, a watermill.
  - **The Mine** (and the Deep Seam and the Star Quarry) is a rocky hill with timbers and rails, its star-glass still glinting. **The Fields** are standing wheat.
  - **Asterfell's buried city:** many shapes of house, washed to sandstone (green under the water in the Drowned Court).
- **Solid:** the Mine's rock can no longer be walked through. Neither can the keep's settlers (Old Ysolde, Maren, Bastian, Liesl, Corwin, Hesper). The villagers who wander the keep step aside as you come through. Haven's townsfolk were already solid. Story characters that only some players see (Tomas on the road, Sister Odile when she first appears) stay passable on the shared server, so nobody bumps into someone they cannot see.

### Lines that sound like people, and a truer heroes list (0.99.2)

- **Spoken audio is off for now.** The synthetic voices sounded flat and robotic, and could not do age (elders, children) or real emotion. The speech bubbles stay. The audio tools stay in `tools/voice/` for when better voices are available, and the Voice volume setting is hidden until then.
- **Every NPC line rewritten** to sound like a person talking rather than a fortune cookie: contractions, trailing off, small talk and everyday detail, and clearer voices for each age. Elders say "love" and "dear" and fuss over you; the children ramble and ask three questions at once.
- **Bubbles from someone out of sight** (a hero behind you, a settler across the keep) now show low in the middle of the screen, not over the compass.
- **Your heroes (0.99.1):** between Nights, heroes wander their halls only on screen, and that wander could get stuck far from where the game had them (online it was not even told their post). The list measured one place while you saw them in another. A stuck hero now starts again where they really are, and the list and compass measure where you see each hero.

### The game's people speak (0.99)

- **Voiced NPCs.** About 150 short lines, each character with their own voice, shown in a speech bubble over them as they speak.
  - Haven's townsfolk (Elder Wren, Bram, Sister Odile, Pip, Lark, and Tomas both on the road and at home) and the keep's settlers (Old Ysolde, Maren, Bastian, Liesl, Corwin, Hesper) greet you when you talk to them.
  - They now and then say something as you walk past, and they thank you when you hand in their quest.
  - During **Call the Night**, the settlers call out from the halls: when a wave comes, a hero falls, the Hearth is hit, the night's king falls, and when the night is held or lost. The Seraph rising gets a line too.
  - The keep's heroes shout as each wave comes, cry out when badly hurt, warn of the Tidecaller, and cheer at dawn.
  - The lines were voiced with Kokoro, an open text-to-speech model that is fine for commercial use. They come to about 2 MB of small MP3 files, loaded only when spoken.
  - There is a new **Voice volume** setting, and mute (M) silences voices too.
- **Names:** Choir of Eyes is now **Choir of Veritas**, Rain of Eyes is now **Lux Aeterna**, the Eternal trial's boss is **Omnividens, the All-Seeing Truth**, and its minions are **Vigils**.
- **Controls over the shoulder:** the full list of keys no longer runs across the top of the screen. It shows in a panel at the top left for a few seconds after you enter the view (and after you take up or leave the Seraph), then folds into a small "Hold H for controls" tag. Hold H to see it again. The compass moves up into the space this frees.
- **Your heroes:** each hero's direction is now an arrow inside a small dial, pointing the way to them from where you are looking. Hovering over it says "ahead", "to your left", "to your right" or "behind you".

### The Seraph rises: a flashier kit, rarities, the Eternal trial, a compass (0.98)

- **Strike:** the Seraph's left click is now a ranged attack. It brings its hands together in prayer and releases a bolt of holy light that homes in on the foe you aim at (22 m), with a small splash.
- **Glide:** a new, graceful animation. The Seraph leans into the flight with its wings raised and spread, instead of slamming its hands down.
- **The base kit is stronger and flashier:**
  - **Dawnlance (Q)** fires a laser that bounces from the foe you aim at to four more.
  - **Wingbeat (E)** first blinks the Seraph beside the foe or hero nearest your aim (16 m), then bursts there. Halo of Mercy blinks the same way.
  - **Descent and Hand of Heaven (R)** track the foe you aim at while they gather, so they no longer miss a moving target. The fist follows its foe all the way down. Lux Aeterna (renamed from Rain of Eyes) is bigger.
  - Every skill hits harder, and its kills give half again as much experience.
- **Rarity:** at its plinth, the Seraph can be raised from Common up to Immortal. Each step opens at a level (8, 15, 22, 30, 38, 46) and costs an offering of Faith, Wishstone and Sigils. Each step multiplies its damage and toughness (up to 2.4× at Immortal) and opens a new, more offensive skill:
  - Uncommon: **Radiant Wake** (a glide that leaves a burning trail of light).
  - Rare: **Seraphic Barrage** (six homing bolts at one foe).
  - Epic: **Wrath of Wings** (blink, then three bursts).
  - Mythic: **Sunfall** (a sunbeam that hunts its foe for three seconds).
  - Ancient: **Prism Lance** (a beam through a whole line that splits into bouncing rays).
  - Immortal: **Judgement of the Choir** (thirty stunning rays).
- **The Eternal trial:** an Immortal Seraph at level 50 can face **Omnividens, the All-Seeing Truth**, alone. It is a great eye in a crown of gold blades, ringed by wheels of lesser eyes, and it fights from range:
  - Its stares land where you stand and where you are heading.
  - Its gaze burns a straight line along the ground.
  - Its lid slams down around it when you get close.
  - Its Vigils swoop in; each one you destroy restores 5% of your health.
  - Winning makes the Seraph **Eternal** (3× power) and unlocks **Ascension**: for 10 seconds the Seraph blazes with light, fires three bolts per strike, recovers its skills twice as fast, and hits 40% harder.
- **No healing mid-fight:** during a Night or the trial, the Seraph no longer regenerates or heals from resting by the Hearth.
- **Wings:** they no longer stretch when the Seraph raises its arms. They are now attached to its shoulders.
- **Skill icons:** each Seraph skill has its own icon, on the skill bar and at its plinth.
- **Over the shoulder (Seraph or Incarnate):**
  - A **compass** runs along the top, with north up as on the map. It shows your heroes (red and pulsing when hurt), the boss and the Hearth. Anyone outside its view waits at the edge on the side to turn toward.
  - **Your heroes** are listed down the left side, each with their health, distance, and an arrow pointing to them.
  - The keep's heroes now appear on the minimap, coloured green, gold or red by their health.

### The mage holds her staff her own way (0.97.2)

- **Standing:** she holds the staff upright at her right side, its foot on the ground by her foot and her left hand on her hip. It no longer sticks out from her hand.
- **Running:** she carries the staff out ahead of her, its head high and forward and its foot slanting back past her legs (0.97.3). (0.97.4) Her staff arm now keeps time with the run, swinging forward and back with each stride (about 15 cm, with the staff tipping up to 14°; doubled in 0.97.5) and bobbing with each step. I checked every frame of the run: the staff stays at least 15 cm clear of her legs, body and other arm.
- **Casting:** still swings the staff as before.

### Sheathing (0.97.1)

- Heroes now put their weapon away with a motion instead of it jumping into place. This happens when you start walking, or when an attack or skill ends while you're walking.
  - **Warrior:** brings his sword across to his left hip, turns it to line up with the scabbard, slides it in, then lets go.
  - **Rogue:** slides a dagger into each hip sheath.
  - **Archer and mage:** reach up over the shoulder and settle the bow or staff onto their back.
- After that the arm goes back to the walk. Drawing stays instant, so a blow is never held back.

### Weapons put away while walking (0.97)

- While walking (Ctrl or Caps Lock), every hero puts their weapon away. It comes straight back into their hand the moment they attack or use a skill.
  - **Warrior:** sheathes his sword in a scabbard on his left hip, with the hilt forward.
  - **Rogue:** sheathes his daggers on his belt, one on each hip.
  - **Archer:** slings her bow across her back, crossing her quiver.
  - **Mage:** slings her staff across her back, with its head over her right shoulder.
- The scabbards stay on the hip at all times. Each one is shaped to the blade in it, so the finer, Ancient, Immortal and Edric's blades get one that fits them.
- A scabbard hangs from the belt. It turns with the hips but doesn't tip when the hero leans into a run.

### Weapons clear of the body when walking (0.96.2)

- The walk's arm swing no longer sweeps weapons through the body. Arm and hand motion are unchanged; only how the weapon sits in the hand has changed.
  - **Warrior:** carries his sword forward and low, the way he holds it standing, so it no longer cuts through his legs.
  - **Rogue:** holds both daggers reversed along his forearms.
  - Both weapons still sway a little with the hand.
- I checked this against the walk frame by frame in game. Each weapon now stays as far from the body as the hand holding it does.

### A natural walk for every hero (0.96.1)

- **New walk, made for each model.** The old walk came from an animation library and was transferred onto heroes whose rest poses didn't match it, so elbows bent up and knees lifted like a march. The new walk is built directly on each hero's skeleton:
  - Feet are planted with IK: heel strike, roll onto the ball, then toe-off. A planted foot stays put on the ground.
  - The hips bob only as much as the stride needs.
  - The arms hang the way they do in that hero's own idle, then swing against the legs.
- **A man's walk and a woman's walk.**
  - Men (warrior, rogue, ninja, male keep heroes): a wider stance, more shoulder and arm swing.
  - Women (archer, mage, female keep heroes): feet close to one line, more hip turn and sway, arms closer in, a slightly quicker step.
- **Walking pace is now 1.8 m/s** (was 2.0). That gives a natural stride and step rate for a two-metre hero, and the animation is timed to it so the feet don't slide.

### Falling arrows, a 1:1 shade, Eternal drops, bulk trades (0.96)

- **Windrunner mastery** no longer fires homing shots. Every attack and skill now calls arrows of wind down onto nearby enemies (within 13 m). The damage is the same, and there is far less on screen to draw, so the lag is gone.
- **Shadowdancer's shade** now copies your skills 1:1, subclass skills included. It spins the Berserker's W itself, at your full radius (Crimson Reach growth included), and plays the animation. It dashes and leaps from where it stands, and it plays each skill's own motion.
- **Eternal drops** now stand apart from Immortal ones. They have twin crimson helix strands, a crown of blades, a second sun, a pulsing shockwave, an "An Eternal has fallen" banner and their own sound.
- **Walking** now moves at 2 m/s, the pace the walk animation was made for, so it looks natural. Online, turning quickly no longer spikes you to run speed for a moment.
- **Ctrl** toggles walking the moment you press it. **Ctrl + skill no longer ranks skills up**; use Shift or Alt + Q W E R.
- **Call the Night:** the keep's people go indoors, so you can no longer open Corwin's or Bastian's dialog by mistake mid-fight.
- **Market:** you can trade Wishstone and Faith in bulk. Type an amount, or use the 10× and 100× buttons. **All** trades everything you hold, after a confirmation.

### Walking, a truer shade, Immortal drops, fixes (0.95)

**Walking.** Every hero now has a real walk cycle (Quaternius' Universal Animation Library, CC0, retargeted onto each model). The Warrior, the Rogue and the keep's men walk sturdily; the Archer, the Mage and the keep's women walk more upright. This covers the four classes, the ninja, every Eternal form and all eight keep heroes. A walking hero now walks instead of playing a slowed run. **Ctrl (a tap) or Caps Lock** switches to walking anywhere, not only over the shoulder, at a steady pace that gear does not change. Friends see you walk too.

**The Shadowdancer's shade copies everything.** That includes every class's and every subclass's skills:
- Spins: it does a Whirlwind of its own, beat for beat, so a Berserker's main damage is copied.
- Dashes: it follows down the same line.
- Leaps: it lands where yours lands, stunning.
- Channelled fields such as Arrow Storm: it looses its own.
- Deadeye-type beams: it fires its own from where it stands.
- Frozen Orb: it throws an orb of its own, which never shatters yours.
- Barrage: it looses its own volley.
- Blinks, snares, Hold the Line and halos: it bursts where they happen.
- Toggles and buffs of your own are not copied.

**Windrunner mastery lag fixed.** Gale Steps, Gale Motes and Tailwind Daggers fire half as many homing shots, each twice as strong, so the damage is the same. Every shot of a colour now shares one material instead of making a new one each time, and their trails are lighter.

**Immortal drops look like Immortals.** A larger gem with a white-hot heart, a tall double beam (a white core in gold) that breathes, three gold rings turning, a turning sun on the ground, a halo, a warm light and rising sparks. Next to an Ancient's single orange beam it is unmistakable. Eternal drops look the same in white and crimson.

**Fixed: Berserker stuck at half health.** Blood Rage's trait stopped lifesteal just below half health while Bloodied, even with Crimson Oath turned off, so the hero could never heal past half by hitting. It now applies only while the Oath is on.

### No more "click to take hold", Caps Lock walks, the Seraph's light (0.94.1)

**Over the shoulder, the view is never lost.** The browser always lets go of the mouse on Esc. Now the view keeps following the mouse anyway, with no cursor showing. The next key or click captures it again, and a click that re-captures still strikes. The "click to take hold of the view" step is gone. Only **holding Alt** frees the mouse for the screen.

**Caps Lock** switches between walking and running, like a Ctrl tap. On a Mac, every press counts. The hint bar at the top lists both keys.

**The Seraph's shots and eyes.**
- Dawnlance flies as a spear of light: a white core in a gold sheath, a point, and a turning halo, with a gold wake.
- Choir of Eyes now looses shards of light in their own glow. The eyes stay in the crown that opens over her head and no longer fly.
- Every eye is redrawn: an amber iris with fine streaks, a deep pupil with two points of light, the lid's shadow, a white rim and a soft gold glow. Eyes open with a small spring, breathe while they hold, and blink shut.

### The Seraph's choices, easier controls, Treasure Sense (0.94)

**Fixed: stuck in the Seraph.** Online and in rooms, leaving the Wishkeep as the Seraph and coming back could leave your screen stuck in it, with Y doing nothing and your class's skills on the bar. A hero now always carries the Seraph state, so every screen clears it when you change maps. Leaving the keep by any route ends possession.

**Skills that land.**
- Dawnlance (Q) is now a lance of light that homes in on the enemy you aim at (26 m) and bursts on it. Its gather time is shorter (0.35 s).
- Descent (R) now goes where you look, never sideways to a locked-on enemy, and reaches 14 m. It pulls everything within 8 m into its landing before it strikes, so it no longer misses.
- Any skill that lands on the ground (leaps, blasts from the sky) aims where you look, not at your locked target.

**Skill choices.** Choose the Seraph's skills at its plinth, one per key. New ones open as it levels:
- **Choir of Eyes** (Q, level 10): six flying eyes, each homing in on its own enemy.
- **Hand of Heaven** (R, level 15): a fist of light comes down out of the clouds where you aim (24 m), stunning everything under it. The Seraph stays where it is.
- **Halo of Mercy** (E, level 20): a 5-second ring of light that slows and burns the Unmade and heals your heroes by 30%.
- **Shower of Feathers** (Shift, level 25): a glide that ends in six homing feathers.
- **Rain of Eyes** (R, level 30): ten rays of light fall on the enemies around where you aim.

**The Seraph's growth on screen.** While you are in it, the experience bar shows its level and XP in pale gold. Every kill pops a "+XP" number and flashes the bar.

**Over-the-shoulder controls.**
- The mouse is captured as soon as you possess the Seraph or start walking, with no click needed.
- **Hold Alt** to free the mouse for the screen; let go to look around again.
- **Tap Ctrl** to switch between walking and running. Walking is a steady pace that gear does not change.
- **Hold N** for about a second to call the Night from the Seraph (or while walking), at the level last chosen at the Hearth. Because you have to hold it, a stray press does nothing.
- Every key is listed in the two-line hint bar at the top, showing only the ones that apply right now.

**Treasure Sense (Rogue).** A Rogue makes gear drop 35% more often, for themselves and for everyone in their party on the same map. Several Rogues do not stack. The party is told when it is active.

### A celestial Seraph, louder skills, stronger masteries (0.93)

**The Seraph floats.** She hovers above the ground and glides instead of running, leaning into the movement with a little light trailing behind. Her stone glows faintly gold from within.

**Celestial skills with wind-ups.** Dawnlance, Wingbeat and Descent now gather light first. She is rooted while she gathers, then the skill lands much harder.
- **Dawnlance** (0.45 s, 3.4× her strike, was 2.0×): a crown of eyes opens over her head, then a beam of dawn fires down the line with eyes blinking open along it.
- **Wingbeat** (0.3 s, 2.4×, was 1.4×): clouds are drawn in around her, then thrown out in a ring with feathers. It still heals heroes in reach by 15%.
- **Descent** (0.9 s, 6.5×, was 3.5×, wider, longer stun): a cloud gathers over the target and its eyes open on what is beneath. She rises and lands as a pillar of light with a ring of cloud.
- **Glide** leaves a trail of cloud and hits harder (1.2×, was 0.8×).
- **Basic strike:** slower but 1.6× as hard, with a wider sweep (others caught take 70%, not 50%). Each hit draws a crescent of light and an eye at the target.

**Sounds.** Every kind of skill now has its own synthesised sound instead of four shared ones (blade sweeps, bursts, rushes of air, piercing shots, fire, frost, falling stars, volleys). Ultimates (R) add a deep boom and reverb. Deadeye, the Sharpshooter's ultimate, is much heavier: a supersonic crack, a falling sub-bass, torn air and a long echo. The Seraph has her own bells and choir, and Skyfall-style landings boom harder. A shade's copy of a skill plays quieter, with no ultimate boom.

**Mastery skills.** Measured as single-target damage added by one borrowed skill, at level 100.
- **The Shadowdancer's shade** copies everything you do: every basic attack and every skill. A skill that would move you (a dash, leap, blink or spin) hits where you aimed instead.
  - Mirror Blade (Warrior): 50%. Echo Caster (Mage): 70%. Umbra Gemina (Archer): 60%, and still draws Deadeye.
- **The Windrunner's wind** answers every attack and every skill with homing shots:
  - Gale Steps (Warrior): +25% attack speed and the Whirlwind tornado as before, plus one wind blade per swing (80%) and five per skill (130% each). Was +4% damage, now +24%.
  - Gale Motes (Mage): two motes per attack (90%) and six per skill (180% each). Was +4%, now +25%.
  - Tailwind Daggers (Rogue): a dagger per attack, three more every second attack, six per skill. Was +5%, now +35%.
- **Weak borrowings raised:**
  - Archer's Shadow Shot, Mirror Ice, Anchor Shot and Dragon's Breath. These were −7% to +6% for the Archer; now +12% to +23%.
  - Mage's Elemental Lance and Blink Strike.
  - Warrior's Javelin and Ember Brand. Ember Brand now sets 4 burn stacks that burn harder, and Whirlwind deals double damage to burning enemies.

### Deep Nights and the Seraph (0.92)

**Call the Night now goes to Night 50.** Past Night 30, each level is 8.5% stronger instead of 28%, but the deep Nights bring more than bigger numbers:
- **Two omens a Night.** Two new omens appear only as the second one: Eclipse (heroes' skills recharge a third slower) and Siegefire (buildings take 50% more).
- **A sixth wave** from Night 40, and two Tidecallers on Night 50.
- **Three new foes:**
  - **Oathbreaker** (from 31) duels your strongest hero and takes half damage from everyone else.
  - **Gloamwing** (from 34, in pairs) dives past the front line onto archers and mages; its first hit on each lands 2.5 times as hard.
  - **Rotmother** (from 38) halves healing on heroes near her and splits into three Rotlings when she falls.
  - All three reuse existing models, recoloured, so they cost no Tripo credits.
- **Rewards.** Every three Nights held past 30 raises the Lodge's training cap by one level (up to 22), and every four raises the Bastion's arming cap by one point (up to 20). An Immortal piece won past Night 30 is **Starforged**: its main stat is a fifth stronger and it has a fourth bonus line. From Night 37, no piece is below Ancient, and the Immortal chance climbs to 30% by Night 50. A fifth gear piece drops from Night 40.
- **Balance check.** Fully trained, fully armed heroes with Starforged gear hold every Night through 47 alone and lose Night 50. With a matching Seraph fighting beside them, they win Night 50.

**Possess: the Seraph.** Once Night 10 is held, the keep's worshippers can raise an angel of stone on a new plinth beside the Hearth. It costs 1,200 Faith, 120 Wishstone and 10 Sigils.
- **One per account.** It is saved with the Wishkeep, so every class shares it.
- **Taking it up.** Press **Y** anywhere in your own keep, at any time, including during raids and Call the Night. It costs no Faith and has no time limit. Press Y again to leave it.
- **Controls.** You fight in the over-the-shoulder combat system with its own kit: **Dawnlance** (Q, a piercing line), **Wingbeat** (E, a knockback burst that also heals your heroes by 15%), **Glide** (Shift, an untouchable dash) and **Descent** (R, a stunning leap, from level 5). Free strikes, Tab targeting and the dodge roll work as they do for Incarnate.
- **Strength.** None of the hero's gear, talents, class power or level affects it. Its level is the Night it is a match for: a level-30 Seraph hits and takes hits like a fighter of Night 30.
- **Growth.** It starts four levels below your best Night and can never pass it. It gains XP from what it kills, from Nights and raids it fights in and holds, and from Faith laid at its feet (each offering is a quarter of a level). Fighting on Nights far below its level earns little.
- **Falling.** If it is felled, it turns back to stone for 60 seconds and you return to being the keep's god.
- **Model.** It is a new Tripo model (105 credits; about 590 remain).

### Quick ranks (0.91.1)

Ranking a skill no longer takes one press per rank. Hold Ctrl, Alt or Shift with Q, W, E or R and the skill keeps ranking: one rank at first, then faster the longer it's held. A skill reaches its cap in about two seconds. The + on the skill bar and the town's Rank up buttons work the same way when held, and Shift-click spends every point the skill can take. The sim takes a count with each `rankUp` command, so a held key sends a few batched commands rather than a hundred single ones. The rank-up sound and floating text appear once per batch, with the count shown.

### A living keep, and walking it (0.91)

- **The villagers have their days**, with animations of their own (Quaternius' Universal Animation Library, CC0, moved onto their rigs):
  - Farmers harvest, sow and water in the fields, then carry the harvest to the plaza.
  - The miner swings at the rock and kneels to fix things.
  - The old folk sit on the new benches round the plaza and talk, or stand with their arms folded.
  - The children play tag, dance, and crouch to look at things in the grass.
- **Everyone walks real paths** round the halls, houses and works instead of through them.
- **The keep's heroes, between nights**, stroll about their halls and now and then practise a few swings.
- **The settlers** (Ysolde, Maren, Bastian, Liesl, Corwin, Hesper) have proper bodies too, each tinted for their trade.
- **Walk the keep (V)**: between nights, walk your keep (or a friend's) over your shoulder with the Incarnate controls: W A S D, mouse look, free strikes, Shift to dash, double-tap to roll. V (or the button) takes you back above; a night or a raid does too.
- Over your shoulder, the camera now comes in front of a wall or a pillar instead of sitting inside it.

### Incarnate: freer strikes, longer stays, and the dash on Shift (0.90)

- **Left click strikes even with nothing locked**: a blade cuts whatever is in its arc where you aim (the nearest in full, the rest by half); a bow's or a staff's shot flies straight where you aim. All at the pace of your attacks.
- While Incarnate your hero only strikes when you say so: no more turning on an enemy by itself, and letting go of the button stops the strikes.
- **Incarnate lasts 20 seconds** (up from 12).
- **New keys over the shoulder**: <kbd>Q</kbd> and <kbd>R</kbd> as ever, your W skill on <kbd>E</kbd>, your class's dash (its E: Breakthrough, Evasive Roll, Nightstep, Starwake, Ambush) on <kbd>Shift</kbd>, the way you are moving (or looking). The skill bar shows them while you are Incarnate.
- **The roll moved to a double-tap**: tap a direction twice quickly to roll that way (blows pass through you for a moment; every 2.5 seconds).

### Incarnate fights like an action game (0.89)

- **Soft lock**: over your shoulder, the enemy before you nearest your crosshair is locked on its own (the crosshair turns gold, the enemy is highlighted, and its name and health show at the top).
- **Hold the left button to strike it.** Let go to stop. While you hold the strike on a foe you stand and fight; with nothing locked you keep moving. When one falls, the next is locked for you.
- **Skills fly at the locked enemy**, or where you look if nothing is locked.
- **Right-click no longer walks** while Incarnate; it reminds you to move with <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>.
- Standing still, your hero turns to face where you look. A **Look sensitivity** slider is in the settings, and big mouse jumps are smoothed out.
- (0.89.1) **Tab picks the next enemy** before you, nearest first, each once before going round again (the bag is still on I and C). It stays your target until it falls or you leave it far behind; clicking straight on an enemy picks it too.
- (0.89.1) **Shift rolls**: 4.5 m the way you are moving (backward if you are standing still), and blows pass through you for 0.4 seconds. Once every 2.5 seconds; the key hint shows the cooldown.

### A growing village (0.88)

- **More works as the keep grows**: each growth stage opens another site out past the halls, each built and raised on its own: The East Fields (A Few Roofs), The Deep Seam (A Hamlet), The Orchard (A Village), The Star Quarry (A Market Town), The Pilgrim Farms (The Wishkeep Entire). Later sites cost more. The keep's growth card lists them all, and each works panel says what opens next.
- **The keep's villagers have models of their own** (six, made with Tripo): a farmer, a farm woman, an old man, an old woman, a miner and a child. Each is drawn a little taller or shorter, with their clothes tinted a little differently, so a crowd doesn't look cloned.

### The god's miracles, remade (0.87)

The miracles now lead your heroes rather than fight for them. Hover a card for what it does.

- **Q · Judgement** (20 Faith, 7 s): a blow of light where you aim (8% of each one's health), then the Unmade there are Judged for 8 seconds. Your heroes deal 40% more to them and go for them first, and no Veil hides them.
- **W · Benediction** (25 Faith, 12 s): your heroes where you aim heal 40%, the fallen there rise, and all are Blessed for 6 seconds (30% faster to strike and to move).
- **E · Hallowed Ground** (30 Faith, 15 s): a 6 m circle for 8 seconds. The Unmade in it are slowed by 40% and their blows on buildings do 70% less. Your heroes in it heal 3% a second, and those with nothing to fight gather there.

### Raids (0.86)

- **Surprise raids in your keep**: every 6–10 minutes between nights, horns sound and a raid comes 8 seconds later. It's one wave of the Unmade, two Night levels below your best, with the night's stranger children but never the Tidecaller. Your heroes meet it; miracles and Incarnate work as in a night.
- **Raids while you're away**: every 3 hours away (3 at most), your heroes meet a raid alone. It's really fought out, with your heroes and halls as they are, when you next come to the keep, and you get a report: held or lost, Faith and Wishstone won, Hero gear, halls wrecked.
- A raid held pays about a third of a night and sometimes a piece of Hero gear; no stars and no new Night. A raid that breaks through leaves its damage until you mend it.
- Raids start only once you have held your first night, and **Raids on/off** at the Hearth turns them off (in the keep and away).

### Incarnate: a rescue, over your shoulder (0.85)

- **R in a Tide now begins a channel** where you aim. For up to 5 seconds you gather aura: you rise in a swirl of light while a pillar grows where you will land. R again lands early, with less aura.
- **The landing saves your heroes**: within 7 m it mends them, shields them and raises the fallen, then staggers the Unmade and throws them back. All of it is stronger the more aura you gathered.
- **Then 12 seconds on the field, seen from over your shoulder**:
  - <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> to walk; the mouse turns the view (click to take hold of it).
  - Click strikes what is under the crosshair. Your skills stay by your left hand: <kbd>Q</kbd>, <kbd>E</kbd> and <kbd>R</kbd> as ever, the W skill on <kbd>F</kbd> (0.85.1); the borrowed ones on <kbd>Z</kbd> and <kbd>X</kbd>; <kbd>1</kbd> a potion and <kbd>Space</kbd> a parry as ever. The skill bar shows the keys while you are incarnate.
  - Skills land where you look. The view swoops back above when it ends.
- **A rescue, not a sweep**: 40 Faith, once a minute. While incarnate your blows count as a mortal's, the same share of the night whatever your gear, just as your health already did. The Unmade can still be cut down; the god can't sweep a wave alone.
- In the night the keep's people shelter indoors.

### Harder nights that pay more (0.84)

- **New enemies of the Tide**, each with its own Tripo model and its own way of fighting:
  - **Ember Thief** (Night 3): ignores your heroes, takes Faith from a building and runs for the dark. Catch it and the Faith comes back with interest.
  - **Cinderlings** (Night 4): come in packs and burst when they die, burning heroes nearby.
  - **Veilbearer** (Night 6): the Unmade near it take half damage.
  - **Gatebreaker** (Night 8): a siege giant that walks straight for the halls, can't be Challenged, and shrugs off half a stun.
  - **Mourner** (Night 11): hangs back and raises the Unmade who fell near her.
  - **The Tidecaller** (Nights 5, 10, 15…): a boss on the last wave. It slams (with a warning ring), calls the Hush and rages at half health. Felling it pays its own Epic-or-better piece of Hero gear.
- Your heroes go for the dangerous ones first: a thief with Faith, Veilbearers, Mourners.
- **Omens** from Night 6, the same for each Night level every time, so you can plan your heroes' skills: Blood Moon, Fog, Hunger, Starfall, Legion, Iron Hide. Each makes the night harder and pays 20–30% more.
- **More waves**: four from Night 10, five from Night 20. The Unmade grow a little faster per Night.
- **Stars**: hold the keep, no hall wrecked, no hero falls. Each star won for the first time on a Night pays Sigils, and all three in one night add a piece of Hero gear. The Night picker shows your stars, the omen and which foes come.
- Rewards climb faster with each Night (40% per level, up from 30%).
- The Tide's foes now swing when they strike.

### The keep's heroes, remade (0.83)

- **Four skills to a hero**: two physical (the Lodge) and two magic (the Observatory); the second of each opens at level 6. Old saves keep their one skill.
- **Sixteen skills.** Physical: Cleave, Shield Bash (stuns), Piercing Shot (a line), Volley, War Cry (the heroes around hit harder and faster), Challenge (enemies turn on this hero), Lunge, Whirlwind. Magic: Fireball, Frost Nova (slows), Mend, Chain Lightning, Barrier (a shield on the hero in most danger), Meteor, Ward, Radiance (heals everyone near and raises one who fell).
- **Healers**: a hero who knows Mend, Barrier or Radiance fights as one. They go to whoever is hurt worst and their strikes mend; when every hero is whole they mend hurt halls.
- **Each class has its job.** Warriors hold the line: the Unmade would rather fight them, they take a fifth less damage, and their swings carry into whatever stands beside. Rogues duel: they slip a quarter of blows, crit for 2.5 times, and drink a little of what they deal. Archers and mages are a little sturdier.
- **Their own models**: a man and a woman of each class in the keep's crimson, white and gold (Tripo), animated with their class's moves. A hero's model follows their name. Skills play their class's moves too.

### Incarnate at full strength; smooth heroes online (0.82.6)

- **Incarnate** no longer caps your blows: a Sharpshooter's Deadeye lands in full on a Tide foe. Visitors still can't touch the night.
- **The keep's heroes glide** between server updates like every other player and foe. They used to stand still, then jump, with their name plates running a step ahead. Name plates now sit over the model as it is drawn, for party members too.

### Breaking down Hero gear; guests cast nothing (0.82.5)

- **Break down Hero gear like your own gear.** In the Armory:
  - **Break down everything that is no hero's upgrade.** Never a worn or locked piece, or one better than what a hero wears in that slot (or for a slot left empty).
  - **"Never break down" chips** for the rarities to keep, Immortal by default.
  - **Shift-click** a piece to break it down.
  - A green ▲ marks a piece that would be an upgrade for one of your heroes.
- **Auto-break down new Hero gear:** Off, or Common up to Ancient and below. A held night's pieces at or below it go straight to Wishstone unless one is a hero's upgrade; the night's report says how many. Choosing it also clears the Armory of such pieces once (with a check first). Saved with the keep.
- **A visitor casts nothing in a friend's keep:** no walls, freezes, pulls or burns in the keeper's night, and no attacks on it. Their skill bar greys out while they're there.

### The keep's clock; a friend's night is theirs (0.82.4)

- **Fixed: "While you were away" paid a full day on every visit.** The keep's save capped its numbers at 10¹², and today's clock (in milliseconds) is past that, so every save rewound the last visit to 2001. The time is kept as it is now, so only the real time away counts (still banked up to 24 hours).
- **A visiting friend's blows don't land on the keeper's night.** They can watch the keeper's heroes hold it. The keeper's own Incarnate fights as before (its blows land, at most a fifth of an Unmade's health each).
- (0.82.3 briefly took Incarnate's blows away too, and made it a buff to nearby heroes instead. That's undone: Incarnate is as it was.)

### Visiting a friend's keep (0.82.2)

- **Go to them** (the players list, O) now works for a party member who is in their Wishkeep. It takes you into their keep, laid out as theirs has grown, with their heroes, buildings and settlers.
- **It stays theirs.** You can't tend it, raise it, answer its wishes or call its night; speaking to the Hearth, a hall or a settler says so. You can't spend your own keep there either.
- **If they call the night while you're there,** you fight beside their heroes with your own skills. Your blows land as a mortal's, at most a fifth of an Unmade's health a blow, as the incarnate god's do. The miracle bar stays the keeper's.
- When the keeper leaves, visitors walk back to Haven.

### The keep's works, tiers and growth; heroes who find their way (0.82.1)

- **More Faith and Wishstone.**
  - **The Mine** (Wishstone) and **the Fields** (Faith) stand out past the halls. Build them and raise them to level 5 with Faith. They're worked between nights by your heroes (each a hand, a quarter more for each step of rarity) and your settlers (half a hand each). They pay while you're in the keep, a minute at a time, and while you're away, banked up to 24 hours (was 16).
  - **The road's tithe:** a little Faith for every kill anywhere (a quarter each), and 12 Faith and 2 Wishstone for every boss.
  - **Wishes pay half as much again.**
- **Cheaper mending.** A Wishstone mends 120 health (was 40), and after every night held the keep's people mend a quarter of every building free.
- **Building tiers.** Once a hall is at its last level (the Hearth: once the keep is at tier III), it can be raised Common to Immortal with Faith and Wishstone. Each tier makes it far sturdier (×20 health at Immortal) and its work stronger:
  - the Bastion: more arms
  - the Lodge: heroes trained further, up to level 16
  - the Observatory: stronger blessings
  - the Market: more Faith
  - the Hearth: every hero deals more, every wish gives more Faith
  
  A hall's tier shows in the cap of its banner and a ring at its foot, in the tier's colour.
- **The keep grows** with what you spend on it (Faith, and Wishstone counted ten times), through six stages from "A Fire in the Dark" to "The Wishkeep Entire". Each stage is a wider ground (32 m to 47 m across the radius), more trees, a pair of cottages, and more people walking about. The Hearth shows how far it has come.
- **Heroes who find their way.** The keep has a walking grid. Heroes and the Unmade alike take paths round the halls, cottages, trees and rocks instead of pressing into them, and walk straight when the way is clear. Heroes also count a detour as further than it looks, and finish off one of the Unmade that is nearly down. In test nights, Nights 12 and 18 were held with every building whole; before, halls fell.

### Heroes worth the name (0.82)

The keep's heroes can now hold the night on their own.

- **Hero rarity.** Every hero has a rarity, Common to Immortal, in gear's colours: on their name, their plate and (from Epic) a ring at their feet. Ascend a hero one step at a time at the Hearth, with Faith and **Ascension Sigils**.
  - Each step multiplies health and damage: ×9 at Immortal against Common.
  - From Epic, their skill comes round sooner. An Immortal hero's skill comes twice as often, and every hero deals 10% more while they stand (up to three Immortals).
- **Night levels.** Call the night at a level from 1 to one past the highest you've held (up to 30). Each level makes the Unmade 27% stronger, with more of them from Night 5. A held night pays more Faith and Wishstone, Sigils, and Hero gear.
- **Hero gear and the Armory.** Gear for the keep's heroes only, in a new ⚔ Heroes tab of the gear window (also opened from the Hearth and the Bastion), kept apart from your own bag. Up to 80 pieces.
  - Three slots a hero: Weapon (damage), Armour (health) and Charm (either).
  - Bonus lines by rarity: critical chance, attack speed, less damage taken, lifesteal, skill cooldown, and more damage to wreckers and to the Unmade at a building.
  - Immortal pieces add an effect: Hearthflame (every fourth strike bursts), Unbroken (once a night a fatal blow leaves them at 30%) or Warden's Oath (they run to defend buildings and hit what's attacking them 40% harder).
  - Each held night gives 1 to 4 pieces, rarer the deeper it is (Immortal from Night 10). The Night it was won on makes a piece stronger.
  - "Equip the best on everyone", lock, and break down for Wishstone.
- **Smarter heroes.** Each of the Unmade is weighed by how much it threatens the keep: one at a building (worse at the Hearth or at one already hurt) and the wreckers (Ashwalkers, Rootbound) come first. Heroes spread over the threats instead of all chasing the nearest. They stand guard between the Hearth and the halls, not in a huddle at the middle, and archers and mages don't chase far, except to save the Hearth.
- Buildings feel deep nights less than heroes do (about the 0.6 power of the night's strength). Building tiers in 0.82.1 will make them sturdier still.

### The Echo Ring, all the way down (0.81.7)

- **Start from:** past wave 55, the starting waves ran off the side of the window and couldn't be picked. They now wrap into rows (scrolling if there are very many), so every checkpoint you've reached is in reach.
- **What the Stones Remember:** its table only listed waves 1 to 50, so a run starting deeper showed nothing. The rows now follow where you start: that wave, then the boss waves after it (every 5 for the first 20, then every 10), with each wave's worth and the run's total.

### The auto-roller (0.81.6)

- **Auto-roll**, in every equipped piece's Reroll panel. It opens once any class on the account has beaten the Quiet, like the world tiers do.
  - Choose how good each line should be: Epic, Mythic or Ancient or better, Immortal, or Eternal on Eternal gear. Use "Set every line…" to set them all at once.
  - Set how many rerolls one press may spend (up to 500). Once reborn, you can pay with Echo Essence instead of gold and scrap.
  - One press rerolls the lines that fall short until each is there, the limit is reached, or you can't pay for another. It never touches a line that's already good enough.
  - It costs the same as rerolling by hand, and the 30-reroll pity still counts.
  - The result arrives as one report (rerolls, what was paid, which lines rose and to what), not a message per reroll.
- Your choices for each slot are remembered in this browser.

### Fewer arrows, the same rain (0.81.5)

- A Windrunner's Crosswind arrows, and Hurricane's arrows when there's no one else to curve at, are now folded into the arrow she looses. They land with it at full damage: each kind is its own hit with its own crit roll, and carries the Tailwind of every arrow in it. Hurricane still curves up to two arrows at other enemies nearby.
- So the feel stays, the arrows that landed rain down from the sky onto the target: thin golden streaks from one instanced mesh, which costs one draw call however many there are.
- Every shot now shares one shape instead of building a new one, and arrows leave fewer sparks.
- Arrows in the air per second, for the same damage:

  | Gear | Before | Now |
  |---|---|---|
  | Immortal gear | 176 a second (about 46 at once) | 26 a second (about 5 at once) |
  | Eternal gear with Umbra Gemina | 58 a second | 19 a second |

### The Windrunner's wind (0.81.4)

- **Gale Force** (new, part of the Windrunner's perk). Every arrow she looses deals 6% more for each attack a second, counted up to 20 a second (+120%). Crosswind already looses more arrows the faster she shoots, so attack speed now counts twice: more arrows, and harder ones.
- **No more double hop.** With Umbra Gemina slotted, the shadow's copy of Skirmish Step no longer hops you a second time. It adds two more of the next shots at once instead, and makes every one of them hit harder.
- **The Windrunner's shadow keeps up.** Umbra Gemina's arrow now carries everything her bow looses: Hurricane's extra arrows and Crosswind's (on average, at her attack speed) are folded into its damage as one heavier arrow, never extra arrows in the air. It also carries a Skirmish Step shot's strength.
- **Auto-scrap after a rebirth.** The setting always came through a rebirth, but on a new life every slot is bare, so every drop counted as "an upgrade" and was kept. Now a piece is kept only if it beats both what you wear and anything already in your bag for that slot (one per slot). Choosing a rarity clears the bag the same way.
- Boss damage in full level-30 Eternal gear, before and after this patch:

  | | Windrunner | Sharpshooter |
  |---|---|---|
  | Before | about 36 billion a second | about 47 to 62 billion |
  | Now | about 53 billion | about 47 to 62 billion (unchanged) |
  | Both with Umbra Gemina | about 87 billion | about 95 to 127 billion |

### Umbra Gemina, Ember Clones and Rime Halo (0.81.3)

- **Umbra Gemina** (Latin for "the twin shadow"; the Archer's Shadowdancer borrowing, formerly Shade Partner). A see-through twin of your hero walks at your shoulder for as long as the skill is slotted. It wears whatever model you wear, Eternal forms included. Its copies of your basic attacks and Q now come from where it stands. A Sharpshooter's twin also looses its own Deadeye a moment after yours, from its position, for 60%. The Mage's Echo Caster and the Warrior's Mirror Blade shades walk with you too, and cast from where they stand.
- **Ember Clones** (the Rogue's Pyromancer borrowing, formerly Fire Bomb). Three fire copies of you fly out at the nearest enemies. Each strikes four times, leaping to a new enemy after every blow and setting 2 burns each time, and its last blow bursts. It hits about half as hard again as Fire Bomb on a single target.
- **Rime Halo** (the Rogue's Frostbinder borrowing, formerly Glass Ward). A 4.5 m ring of rime surrounds you and each of your Shadows for 6 seconds. You walk through it freely, but enemy shots that cross it fly back, faster, as yours. It bursts when it forms (2 Hoarfrost) and cuts everything inside twice a second (1 Hoarfrost each time).
- Both Rogue borrowings keep their passives while slotted: your blows set burns and give Hoarfrost.

### Wishes say where to go (0.81.2)

- Every wish that sends you somewhere names the place. Boss wishes say where the boss lives, for example "The Drowned Court · Depth VII" for the Undertow. Pilgrimages in the Deep give their Depth too.
- On the board, a "Where:" line adds the Depth and that it's reached by the Waygate.
- In the tracker, the settler's name now reads "for Bastian", so it can't be mistaken for a place such as the Bastion.

### Incarnate, and the keep's own people (0.81.1)

- **Incarnate.** In a Tide, press **R** (30 Faith) to step down and fight beside your heroes for 20 seconds with your own skills. You fight as a mortal: one blow takes at most a fifth of an Unmade's health, and the Tide can strike you back. Falling only ends the incarnation, and you are a god again with miracles on Q, W and E. It can be used again 45 seconds after it starts. The miracle bar shows it, and the hero's skill bar dims while you are a god.
- **The keep's own heroes and folk.** Heroes are no longer copies of player heroes:
  - Shieldbearer: kettle helm, round crimson shield and spear.
  - Warden: hood, quiver and a longbow they draw.
  - Lanternkeeper: robe, cowl and a crooked staff with a lantern of the Hearth's fire.
  - Nightwatch: masked and hooded, with a hooked knife in each hand.
  
  All of them wear the keep's crimson and bone, and they walk, strike and fall. Farmers, a baker, elders, children (some with wooden swords), a smith, a washerwoman, a pilgrim and a lamplighter walk the plaza and step around things.
- **Clearer mending.** When anything is hurt, the Hearth's panel opens with a card saying what is hurt, what it costs, and where Wishstone comes from. Mending now uses whatever Wishstone you have, the Hearth first. A dark Hearth shows at the top of the tracker until it is lit again, and the messages say where to go.
- **Fixed:** the server world tag no longer covers the quest tracker. The tracker now sits just under it, however many lines the tag takes.

### The Wishkeep's heroes hold the night (0.81)

The keep is now something to defend, and the Tide is a fight you watch and steer rather than one you stand in.

- **Heroes.** Raise up to 3, 5 or 8 heroes (by keep tier) at the Hearth, each of a class whose hall is open: warriors, archers, mages and rogues, each with a name. They stand around the Hearth and fight every Tide where you can see it, with their own swings, arrows, bolts and skills.
- **The halls work.** The **Bastion** arms heroes (gear, +15% each) and makes every building 25% sturdier per level. The **Lodge** trains them (+12% health and damage a level, two more levels per Lodge level) and teaches physical skills: Cleave, Volley, Lunge. The **Observatory** teaches magic (Fireball, Mend, Ward) and sells blessings for the next night: Fury, Stoneskin, Swiftness. The **Market** makes Faith while you are away (4 an hour, 15 more per Market level, banked up to 16 hours, counted on the server's clock) and trades Wishstone and Faith.
- **Buildings take damage.** The Tide's five kinds of Unmade (Hush, Echo, Unnamed, Ashwalker, Rootbound; the last two are wreckers) go for the heroes in reach, else the nearest building. A wrecked hall stops working until it is mended; if the Hearth goes dark, the night is lost. Damage stays after the night and is mended at the Hearth with Wishstone (one mends 40). Nothing is lost for good.
- **A god, not a soldier.** In a Tide your hero cannot strike. Q, W and E become miracles, paid in Faith: **Smite** (20) strikes a crowd, **Mend** (25) heals and raises fallen heroes, **Ward** (20) shields a building for 6 seconds. A bar over your skills shows their costs and cooldowns.
- **People walk about.** The keep's folk wander the plaza (more as the keep grows), and heroes and hurt buildings carry health plates.
- A held night pays Faith, Wishstone and the Tide wish. Its foes drop no loot, so the night can't be farmed for gear.
- **Fixed:** the wishes board (or anyone behind something) now opens in one click.

### The tracker follows the board and the keep (0.80.1)

- **The quest tracker** (under the minimap) now has three groups: your **Quests**, the **Bounty Board**'s
  jobs (progress, and "done: claim it in Haven"), and the **Wishkeep**'s wishes (pilgrimage counts, what an
  offering still needs, where a Tide or a story waits, and which are answered). It keeps up as you play.
- **Click a group's heading to fold it** (it then shows how many are in it, and how many are done); the
  choice is kept in this browser. The tracker never runs down over the buttons below it.
- The prompt over the Wishkeep's things names them: Read the Wishes, Tend the Hearth, Visit the Bastion.
- The board never asks for the same offering twice at once.

### The Wishkeep (0.80)

A new kind of play for heroes who have reached the end of their growth: a sanctuary for the people the
Unmade took from, one for the whole account. Nothing in it makes a hero stronger; it grows, and gives back
story, looks and ease. (Design: the "Afterwish: the next mode" doc.)

- **Opening it:** once any class on the account has beaten the Quiet, the Waygate shows **the Wishkeep**.
  It is always a copy of your own (on the server too, even in a party), with a Waygate of its own home.
- **Built on what you did:** the Altar shows your record across every class. Each class mastered opens its
  hall (the Bastion, the Lodge, the Observatory, the Market), each Eternal slot filled lights a relic (+5%
  Faith), each Granted beaten sends an echo to guard the fires in a Tide, and Wishborne levels and rebirths
  set the Faith the faithful bring on the first day.
- **The Wishes board:** 3 to 5 wishes at a time, each from a named settler: pilgrimages (defeat enemies on
  a map you know), a boss brought down, offerings (scrap, Wishdust, gold, wish fragments), a Tide, and the
  story. Answered wishes bring **Faith** and **Wishstone**, and bring that settler closer (their level
  raises Faith a little). A wish can be swapped for 10 Faith.
- **The story, told by the keep:** Old Ysolde tells how the one they keep came to be, six chapters that
  open with your record (the road, the star, the Quiet, more than one life, the Granted, the five things
  that do not end). Hear them again from her.
- **The Hearth:** raise the keep to tier II (A Village) and III (the Wishkeep): a bigger board, six
  settlers in all (Ysolde, Maren, Bastian, Liesl, Corwin, Hesper), and at III a weapon glow, **Kept**. Raise
  each opened hall (three levels): more warmth in Tides, shorter pilgrimages, more Faith, cheaper offerings.
- **Tides:** call the night at the Hearth. Three waves of the Unmade come from four ways in, each going for
  the keep's fire nearest it; every bite takes warmth. Damage is not the test, being where they are is.
  Hold until morning for Faith and Wishstone; if the fires go out, nobody is lost and you can try again.
- The keep is the account's, like gold: kept in this browser, and on the server for online characters.
- Fixed on the server: a browser character's record of its other classes (Mastery, Animus) was lost when
  it moved from one map copy to another.

### The Eternal forms (0.76)

- **Wear all five Eternal pieces and your hero ascends:** a new model for each class, the same hero in
  white-and-crimson armour with gold filigree, glowing red runes, a crimson gem and a white-gold circlet.
  It bursts in white and crimson the moment you take it, and friends and everyone on the server see it.
- **Every move is kept:** the Warrior's swings, spin and leaps, the Archer's shots, the Mage's spells and
  the Rogue's blades are the same animations, moved onto the new skeletons
  (`tools/models/copy-clips.mjs`). The Shadowdancer and Assassin take the Eternal form too.
- **"Eternal form"** in the Eternal tab shows or hides it, kept in your save.
- Made with Tripo: 320 credits for the four models, and 65 more to re-rig the Warrior on his old
  skeleton so his moves fit.

### Two fixes: Wishborne points after All in, and auto-scrap turning itself off (0.75.5)

- **Wishborne:** online, the panel now shows your points as soon as they are spent (after All in it
  still said you had points left until you closed and opened it).
- **Auto-scrap new gear no longer resets:** the timer for the "left on the ground, scrapped" message
  had the same name as the setting and overwrote it a few seconds into play, the next time old loot was
  scrapped; the next map change or save then dropped it. If yours shows Off, choose it once more.

### All in on a Wishborne stat, and Esc closes pop-ups (0.75.4)

- **All in** beside each Wishborne stat puts every Wish point into it, after a check in the middle of
  the screen showing the points and the bonus before and after. Its button waits a moment before it
  can be pressed, so a double-click cannot go straight through.
- **Esc closes the pop-up on top first:** that check, someone's gear (Inspect), the players list (O),
  and augment priority. With none open it pauses, as before.
- **The players list is easier to find:** the first time you play on a server world you are told about
  O (until you have opened it once), and O and Esc are in the controls list.

### Auto-scrap, Eternal-tier rolls, and notices you can see on the gear screen (0.75.3)

- **Auto-scrap new gear** (under the bag): choose a rarity, from Common only up to Ancient and below, and
  new pieces of it are broken down for scrap and Wishdust as they come (picked up, from caches, the
  Ring), with one line adding them up. Never an upgrade for you, a set piece, a locked piece, or an
  Immortal or better. Choosing it also clears the gear box of such pieces once (it asks first). Kept on
  the hero, and through rebirth.
- **Eternal-tier lines:** on Eternal gear a line can now roll past Immortal. The best 1% of its range is
  an Eternal-tier roll, marked by a new white-and-red diamond that turns, pulses and glints, with the
  line itself lit. Landing one gets a banner. The reroll pity on Eternal gear (30 rerolls) guarantees an
  Eternal-tier line, and "Lock Eternal-tier lines" keeps them safe.
- **Lock, unlock, "it is locked" and feeding notices now show over the gear screen** (as rerolls do),
  not only in the corner behind it.

### Lock the gear you want to keep (0.75.2)

- **Lock items** under the bag (or Alt+click any item, or the Lock button beside worn gear). A locked
  piece shows a gold padlock and can never be scrapped (one at a time or in bulk), fed to an Eternal
  (by hand or by auto-feed), traded, dropped for a friend, or used up to ascend another. Click again to
  unlock. The lock stays on the piece when you take it off and through saves. A rebirth still turns
  gear into Echo Essence as before; keep a piece through one as your Heirloom.

### Eternal passives you can see, and all of them damage (0.75.1)

- **Each piece's passives are listed on its row** in the Eternal tab, with their numbers worked out, and
  at the top of its tooltip (they were at the bottom and could fall off the screen).
- **Every passive is now damage, strongest on bosses and half as strong on everything else:**
  Colossus Breaker 25 to 40% more; Sunder up to 30 stacks on a boss, 10 on others; Fixed Gaze up to 30
  hits on a boss; Titanfall 200 to 300% of your attack damage; Open Wound 50 to 80% on crits;
  Guardbreaker on stunned or slowed enemies; Duelist ignores a boss's lesser enemies; Death Mark on
  anything. **Relentless** now deals 4 to 6% more for each tenth of health the enemy has lost (up to
  ten times that at the end), instead of cutting cooldowns. Pieces keep their rolls; the numbers follow.

### Eternal at ten times a made Immortal, rerolls, choosing what to feed, and Bram's anvil (0.75)

- **Eternal pieces carry every stat** (Attack Damage, or Spell Power for the Mage, Health, Armor, Attack
  Speed, Move Speed, Ability Haste, Crit Chance and Lifesteal), each line **at least ten times** the best a
  fully made Immortal line can be (top roll, +10, five stars), up to about 11.7 times, and still growing
  2% a level as it is fed. Pieces from before are made over at a good roll (70%) on every line, keeping
  their level, passives and blacksmith work.
- **The speeds have a ceiling:** with Eternal gear on, your gear's Attack Speed counts up to +400%, Move
  Speed +100%, Ability Haste 700 and Crit Chance 250% (a full set of made Immortals is about 300%, 80%,
  590 and 190%), so attacks and running stay playable. Power, Health and Armor have none.
- **Eternal lines can be rerolled** (gold and scrap, with the usual pity), and the blacksmith works on
  them. They are never reforged: they already have every stat.
- **Feeding is your choice now:** click Immortals to choose them, see the experience and the level it
  will reach, then press Feed (twice, to be sure). Nothing is eaten from one click. Once a piece is full
  the rest stay in your gear box.
- **Auto-feed (off unless you turn it on):** new Immortals you pick up, open or win go to the piece you
  choose (or the lowest-level one). Never a set piece, an Heirloom, or one that would be an upgrade on
  you, and never what is already in your gear box.
- **Bram's anvil is back in Haven:** talk to Bram for the blacksmith's +1 to +10 (8% to every stat on a
  piece each time), beside the Warden's caches. Shift+click goes as far as your scrap and gold allow.

### Eternal in its own tab; a party shares twice the chance (0.74.1)

- **Eternal gear has its own tab** in the gear drawer (Tab, then ✧ Eternal), shown from level 100, so the
  gear screen stays as it was. The tab glows while you have Essence enough to forge a piece you lack.
- **A party shares twice the Eternal chance:** alone you roll it all; a pair each roll the whole of it;
  three roll two-thirds each; four, half each.

### Fair fights with the Granted, forging, and loot that tidies itself (0.74)

- **Bosses no longer walk off healing mid-fight.** A boss someone has hit in the last 6 seconds keeps
  its patience and its leash, wherever the fight has drifted. (A long fight dragged it past its patience,
  it gave up and walked home healing 30% a second, back to full.) A boss of many bars that does give up
  heals only to the top of the bar it was on.
- **The Granted's health is halved** (50 times, still a hundred bars, each half as long).
- **Forge an Eternal piece** you lack from 8 Eternity Essence (the Forge button in the Eternal panel).
- **Thanks for the early ones:** a hero who had beaten Granted before this gets each one's first-kill
  Essence if they missed it (kills before 0.73), and 4 more for each, once.
- **The Eternal panel** now shows from level 100.
- **Loot left lying is scrapped for you:** after 25 seconds, or at once past 24 pieces on the ground,
  you get its scrap and Wishdust. Immortals, Eternals, set pieces and anything a friend dropped for you
  are never touched. (Piles of loot around a boss fight made every update heavy.)

### Eternal: a longer road, and the whole server hears (0.73.1)

- **An Eternal piece found is announced to the whole server**: a banner and a chat line for everyone
  (the finder has their own banner, and the chat line).
- **Eternal gear takes far longer to max:** 30 levels instead of 10, on a rising curve (about 56,000
  experience, some 560 Immortals, to the top; level 10 is reached about as soon as before). Each level
  adds +2% to its stats and +2.5% to its passives (+58% and +72.5% at 30), and its five passive slots open
  at levels 1, 6, 12, 20 and 30. A piece from before keeps the passives it already has.

### A taste of Eternity (0.73)

- The first time each of the Granted (Caelum's four bosses) falls to a hero, it gives **2 Eternity
  Essence**, 8 in all: enough to take a piece most of the way to level 10. It waits in the Eternal panel
  (Tab), kept through every rebirth, so the first Eternal piece can be fed the moment it falls.

### Damage numbers, clearer (0.72.1)

- Critical hits no longer fly in from the right: they pop where they land (the pop scaled the number's
  position as well as its size).
- A new **Damage numbers** setting (Menu): **Fewer in boss fights** (the default) leaves out burns and
  other damage over time, and small hits, while a boss is fighting you; or All, Critical hits only, Off.
- Crits on a boss no longer flash a ring and shake the camera, and big numbers are a little smaller,
  so a long boss fight stays readable.

### Music and polish (0.72)

- **Fourteen new themes**, written for this game in the spirit of the classic JRPGs and MMOs (harp
  preludes, heroic brass, bright bouncing field tunes): one for each Caelum map (Above the Clouds, The
  Decided Court, Everything You Asked For, Let There Be), one for each Depth (Embers Under Everything,
  Fathoms, What Grows Down, Many Voices None, Enough), and fight themes for the Granted (A Hundred
  Lives Deep), the Primordials (Older Than the Wish), the Quiet's Stillness (Wanting Nothing), the
  Herald and the Asker (The Asking), and the Echo Ring (Echoes Without End).
- **Music that follows the play:** songs crossfade; a boss fight brings in its own theme; the drums and
  string stabs swell when enemies close in and settle when it is calm; a menu softens and muffles the
  music behind it.
- **Combat feel:** a crit lands with a flash and a pop; very big numbers read as 125K / 13.7M / 2.1B.
- **New skill effects and sounds:** Dragon's Breath is a cone of real fire; pulls draw violet rings
  inwards; a red ring pulses under you while an Oath is on, and an ice ring turns while Glacier Spin
  guards you; Death Mark and Eternal drops have their own light and sound; walls of ice chime.
- **UI:** panels and menus ease in, buttons answer a press, tooltips fade in, badges pop.

### Rebirth perks, much higher caps (0.71.7)

| Perk | Was | Now (at the cap) |
| --- | --- | --- |
| Starborn | 25 (+50%) | 100 (+200% damage and health) |
| Deep Pockets | 3 (+12 slots) | 12 (+48 slots, 72 in all) |
| Quick Study | 10 | 30 (+300% EXP) |
| Fortune | 10 | 30 (+300% gold) |
| Lucky Star | 5 | 12 (48% of drops a rarity higher) |
| Head Start | 5 | 15 skill points |
| Old Wishes | 6 | 12 (60% less EXP a Wishborne level) |

Costs are unchanged. Shift + click a perk's button to buy up to 10 ranks at once.

### Hold the Line, harder (0.71.6)

- The Bulwark's **Hold the Line** drags everything within 8 m right up to you, and now drags bosses
  too, a fifth of the way.
- With **Glacier Spin** borrowed, Hold the Line also freezes (Shatters) everything it drags in at once,
  and turns enemy shots back as yours for as long as it holds (5 seconds), like the spin does.

### Live by hitting (0.71.5)

- Under **Crimson Oath** or **Blood Oath** (every class that borrows it), your **lifesteal is 25 times
  over** with no cap and no per-second budget (at least 2%, so a hero with none still heals), and
  nothing takes you above **49%**. There is no healing back on its own: keep hitting to stay alive.
  (This replaces 0.71.4's hold at 40%.)
- Entering another map turns an Oath off, offline as online, so it is never shown as on when it is not.

### Held at 40%, and a Warrior's Glacier Spin (0.71.4)

- While **Crimson Oath** or **Blood Oath** is on you are **held** at 40% health: never above it, and
  anything short of a killing blow is made good at once (1 health a moment ago, 40% now). The risk is
  a single hit for more than 40%: that still kills.
- A Warrior's Frostbinder borrowing is now **Glacier Spin** (a passive, was Glacier Wall): while you
  spin, and for 1.5 seconds after any Whirlwind, every enemy shot that comes near flies back, faster,
  as yours, and every Whirlwind hit gives 2 Hoarfrost, freezing what fills up, as a Frostbinder does.

### The road's errands, done for you (0.71.3)

- Once the road is open (any class has beaten the Cinder), the story's "go there" steps on it are done
  for you as soon as you take them: The Road Out, The Locked Gate, Past the Gate (Frostfall Pass) and
  The Last Stair, and W. (the stone at Frostfall Pass). Hand them in without walking back after a rebirth.

### Crimson Oath and Blood Oath are toggles (0.71.2)

- **Crimson Oath** (the Berserker's R) and **Blood Oath** (the Berserker borrowed on D or F) are now
  toggles: press to turn on (drained to 40% health, with Crimson Oath's roar), press again to turn
  off, 3 seconds between presses. While on, nothing heals you above 40% (that is the price), and every
  effect holds for as long as you keep it on. They go off when you fall.
- What made the old one last longer now works with the toggle: **Oathsworn** (augment): while it is on,
  12% less damage taken and 8% more dealt. **Oathblood Signet** (Immortal ring): while it is on, 15%
  more damage, and its roar deals twice as much.

### Animus, pity and the Granted's pay (0.71.1)

- **Animus** is now 5% for each Primordial point: 25% for a class mastered, 100% with all four.
  Caelum asks 25%, 50%, 75% and 100% (the Sky Road to the Zenith); the Echo Ring 25% from wave 50, up to
  100% at wave 80. **Where you have what is asked, nothing can Mind-Lock you; at 100%, nothing anywhere
  can.** Short of it, Mind-Lock still lands (shorter by your Animus), and the Will still finds you.
- **Eternal pity:** +2% for each Granted beaten without an Eternal, reset when one falls. In a party the
  chance is shared out: each hero rolls their own at a share of it (half each for two).
- **The Granted's loot:** 20 times the gold, twice the hoard, its best piece Immortal 40% of the time,
  a sure Immortal every kill (food for an Eternal), and three times the keys and shards.

### Eternal gear, and the Granted a hundred lives deep (0.71)

- **The Granted** (Caelum's four bosses) have **100 times** the health, shown as a hundred bars counting
  down (x100 to x1), and new quick, hard-hitting patterns with windups of about half a second, more of
  them as the bars go: Ianitor's Latch (three blows) and Every Door, the Arbiter's Gavel and Judgement,
  Desiderium's Take and Devour, Fiat's Let There Be Light (two crossing beams) and It Is Done.
- **Eternal gear**, the tier above Immortal (white and red, with a turning border), falls only from the
  Granted: 5% a kill on the Sky Road, up to 8% on the Zenith.
  - Each class gathers its own five pieces, one a slot. A piece that falls is always one you lack; with
    all five it falls as **Eternity Essence**.
  - **Soulbound:** never in the gear box (its own **Eternal** panel on the gear screen), never traded,
    scrapped, sold or thrown away. Worn in its slot like anything else.
  - **Kept through every rebirth**, worn where it was, back at level 1 like an Heirloom, and always
    your level. Its own level and passives stay.
  - **Feeding:** an Immortal from the gear box (100, +25 a star) or Essence (600 each) gives it
    experience. Ten levels, each +4% to its stats and +5% to its passives; levels 4, 7 and 10 open
    another passive. What would go past level 10 comes back as Essence.
  - **Its passives** are their own pool, all about bosses: Colossus Breaker, Sunder, Fixed Gaze,
    Titanfall, Open Wound, Relentless, Guardbreaker, Duelist, Death Mark.

### Borrowed skills, a real second weapon (0.70.5)

- Every borrowed active now hits like a big ability on a short cooldown, over a wide area, and grows with
  your **main skill** (Q's rank, and what talents and augments give Q). Ranges and areas are much
  larger. Passives are about half as strong again or more.
- Every **Frostbinder** borrowing is its **reflecting wall** (Mirror Ice, Glacier Wall, Glass Ward):
  enemy shots fly back as yours, it rises hard, and it shatters at the end, freezing what is beside it.
  Casting it again shatters the last one.
- The Rogue's **Fire Bomb** is lobbed up to 15 m and bursts over 7 m (wider than Cinderfall) with
  Cinderfall's blast, a stun, and burning ground for 5 seconds.
- Ember Brand now burns with Whirlwind too; Gravity Anchor pulls on W as well as R, and what it drags
  takes 25% more; Blink Strike bursts where you land.
- **Act III for the account:** once any class has seen the Unwish and been reborn, Wren's Deep quests
  open for every class at level 100.

### The account helps a new class along (0.70.4)

- **World tiers:** once any class has beaten the Cinder, every class has tiers I to V at level 100.
- **Mastery EXP:** +25% EXP for every hero for each class mastered (its Quiet beaten), up to +75%.
- **The Deep:** open as deep as any class of the account has gone (the Depth past its deepest
  Primordial). The Primordial quests still have to be done on each class: they are its Mastery.
- **The journal** says why Wren's Deep quests have not begun yet: the Unwish first, then one rebirth,
  at level 100.

### Tomas in Haven, online (0.70.3)

- Online, talking to Tomas in Haven sent the server the same message thousands of times in a moment,
  and the server closed the connection as a flood. It is sent once now.
- Online, who stands in Haven followed this browser's own offline save, not your online character, so
  Tomas could be there for a hero who had not seen the Unwish. Haven is now set by your online hero.

### Telling you about it (0.70.2)

- Handing in *Enough* (the Quiet) now says the class is mastered, and which two subclasses your other
  classes may now borrow from.
- While there is something to borrow and D or F is still empty, the Talents button counts it and the
  empty slot on the skill bar glows.

### The road stays open (0.70.1)

- Once **any class** on the account has beaten the Cinder (in any life), every map from the Greenwood to
  Starfall Sanctum (the Unmade) is open on the Waygate for **every** class, from the start of every life.
  No walking the road again after each rebirth. Asterfell and the Starwell still need their quests, the
  Wilds their world tier, and the Deep and Caelum their own gates.

### Borrowed skills (0.70)

- **Beat the Quiet** with a class and every other class on your account may **borrow** a skill from each
  of its two subclasses, on **D** and **F** (two in all, both from one class if you like). Choose them in
  Talents, under Mastery. Each class has six to choose from, one per subclass of the other three, made
  to fit the borrower: an Archer's Shade Partner and Dragon's Breath, a Mage's Elemental Lance (a held
  beam like Deadeye that sets burns or Hoarfrost), a Warrior's Javelin and Glacier Slam, a Rogue's Long
  Kunai and Smoke Snare, and so on. Some are passives (nothing to press).
- Borrowing from the **Berserker** is a **Blood Oath**: it drains you to 40% health and holds you there
  for 8 seconds, you deal 20% more, and your *own* subclass's signature goes past its limits: a
  Sharpshooter's Deadeye fires with no draw, 2.2 times as wide, through everything; a Windrunner's
  Hurricane looses 3 more arrows; an Assassin's Shadowstrike reaches 60% further and heals for 15% of
  what you deal; a Shadowdancer's afterimages hit twice as hard; Cinderfall lands at once; Rimewall is
  longer and stuns longer.
- A Rogue's Fire Bomb and Frost Trap also set burns or Hoarfrost on every blow while slotted.
- Burns and Hoarfrost borrowed by a class without them work as a Pyromancer's or Frostbinder's do.
- The keys: **D** and **F** are now the borrowed skills. The potion is on **1** only and parry on
  **Space** only.
- **Caelum** is 1.5 times as tough and hits 20% harder, on every map.

### The Will, kinder (0.69)

- The Will now strikes **twice**, about 0.8 s apart, and each strike is turned by an ordinary **perfect
  parry** (not the two-tick window). Fail one and it takes 90% of your health and locks you (the second
  does not come). While the Will is on you, and half a second after, everything else hits you 99%
  softer: the test is the parries. It comes every 6 to 8 seconds.

### The Will (0.68)

- **The Will of the Granted** filters out those short of the Animus. While you are short of it and
  within 24 m of anything that asks for it (Caelum, and the Echo Ring from wave 50), an amber ring
  follows you and lands every 5 to 7 seconds. It is a Dominion: only a parry in its last two ticks (the
  moment it flashes white) turns it, rolling does not help, and one that lands takes 90% of your health
  and Mind-Locks you (break it at a crack as before). Those with the Animus are never asked, so in a
  party only the one short of it is tested.
- Fixed: Dominion warnings now show amber for friends on the server world too (the telegraph's
  Dominion mark was not being sent).

### Worked-out texts (0.67)

- **Ascended passives show their real numbers**: an Immortal's passive text is worked out for its stars,
  and every number the stars have grown is in gold (Emberheart at 5 stars: "Burns stack **60** higher,
  and every stack burns **40%** more"). Passive texts are written as templates (`src/sim/items.js`
  passiveText) that grow each number the way the game does.
- **"Where to find more" is worked out from the game's tables** (`src/sim/sources.js`): quests, the
  merchant's stock and wares, bounties, chests, boss hoards, the Ring and the Weekly Echo are read, so a
  new source or a changed number shows up by itself. Also the wallet's "What it is for" and "Where to find
  more". Fixes the Fragment tooltip's "NaN% chance of 1" (elites: 25%).

### Auto-pick, deep waves, richer merchants (0.66)

- **Auto-pick augments**: rank every augment your class can get (drag, or the arrows; damage starts at
  the top, defensive ones at the bottom) and turn on auto-pick: each Ring offer takes the highest of its
  three. From the augment screen or the menu. Starting so far in that you are owed more picks than there
  are augments left gives you all of them.
- **The Ring's deep waves**: from wave 25 the echoes carry Ember (15, rising 4 a wave to 155 by wave 60);
  from wave 50 the Granted join them and every echo asks for Animus (15%, rising to 60% by wave 80).
- **Ex Voto**: choose which world's drop rates to see, I to V and Depths VI to X. Boss hoards' Immortal
  chance grows a quarter of a percent each world (the Unmade: 5% on I, 6% on V).
- **Primordials**: the first kill of each now gives a random Immortal (was an Ancient).
- **The Cinder opens every world tier**: once it has fallen, in this life or one before, a level-100
  hero has tiers I to V to choose.
- **Merchants**: five more wares each visit, fresh every time: Immortal Fragments in packs of 5 to 10
  (never more than 50 a visit), Warden keys, Ancient-or-better gear, Wishdust, and now and then an
  Immortal. A banner says when one has Fragments or an Immortal. In a party everyone can buy every ware
  once; buying from one merchant keeps you from buying from another for 5 minutes.
- **Take her place** (New Game+) is withdrawn for now; heroes already in New Game+ keep it.
- Fixed: the rebirth button's "Are you sure?" now goes back when you close the panel, or after 6 seconds.

### Harder, faster, better paid (0.65)

- **Faster from world tier II up**: enemies wind up quicker (down to 80% on tier V, never under 0.3 s
  so the parry flash still comes in time), rest less between attacks (66% on V) and move faster (+20%
  on V). Faster again in the Deep (Depth VI to X) and in Caelum. **Drops rose with it**: tier loot
  II 1.75 (was 1.5), III 2.45 (2), IV 3.2 (2.6), V 4 (3.2), and the Deep's and Caelum's own loot share
  now counts.
- **The Primordials drop a hoard**: 5 or 6 pieces, Mythic or better, with a 5% (the Cinder) to 12% (the
  Stillness) chance of an Immortal; an Ancient piece for certain the first time.
- **Ascension hits harder**: every star also adds 20% to an Immortal's passive, twice as strong at 5
  stars (cooldown cuts grow as speed, so never to zero). The tooltip shows the potency.
- **The Echo Ring**: every wave pays out as it falls (no waiting for the boss); waves grow 8% each up
  to wave 50 (was 7% to 40); gear about every other wave and Immortals from wave 15 (1.5% rising to 5%);
  from wave 20 the echoes attack faster. **Starting further in costs no augments**: the picks waves 1
  onward would have given are offered before the first wave. **Rebirth keeps** your Ring start and best wave.
- **Reroll lock**: the guard now locks Immortal-tier lines (the button greys out), so spam-clicking can
  never reroll one by accident. Untick it to reroll them.
- **Shift+click** opens 10 Warden's caches at Bram's at once (as many as keys, gold and bag room allow);
  the Wishborne panel says Shift+click places 10 points again.
- The rebirth button's description says what is kept now (scrap, Wishdust, keys, Ember, the Ring start).

### Models for Caelum (0.64.1)

The Granted, their four keepers and a landmark for each Caelum map, made with Tripo: the Answered, Cantors,
Thurifers, Gilded Colossi, the Veiled and wish-motes; Ianitor (two faces and a great key), the Arbiter
(blindfold, scale and sword), Desiderium (many arms, hollow and glowing) and Fiat (a sun mask, six wings
and rings of script); the Sky Road's gate, the Court's scale, the Hall's altar of offerings and the
Zenith's spire. The keepers' altars are gold-white stone in Caelum.

### Mastery, phase 2: Caelum and the Granted (0.64)

Above the Starwell, where the Granted live (design: `docs/design/mastery.md`). Wren's **The Sky Road**
follows The Other Lives and opens it on the Waygate; four quests take you to the top.
- **Four maps to explore**, walked in order: The Sky Road, The Court of Answers, The Hall of Wants and
  The Zenith. Each has a winding road to its keeper at the far end, camps off to either side (each with
  an elite captain), side paths to shrines (a stone to read and a chest), and outposts in the far
  corners (a harder camp and a chest).
- **The Granted**: the Answered, Cantors, Thurifers, Gilded Colossi, the Veiled and wish-motes, and four
  keepers: Ianitor, the Arbiter, Desiderium and Fiat. All in Ex Voto.
- **Animus gates it, not stats**: each map asks for 15%, 30%, 45% or 60% (5, 10, 15 or 20 Mastery). The
  Waygate's Caelum panel shows what each asks and what you have; arriving short of it, you are warned.
- **Dominions** (amber warnings): with the Animus asked, a perfect parry turns one, a roll avoids it,
  and one that lands is a small hit and a short lock. Short of it, only a near-frame-perfect parry (two
  ticks) turns it, rolling does not help, and it takes 90% of your health and locks you for about 4 s.
- **Mind-Locked**: no moving or acting. Every lock cracks now and then (a white flash on the ring in
  the middle of the screen): press parry in a crack to break free, too soon and it holds longer.
  Animus shortens every lock; locks close together are shorter, and with the Animus asked you are
  immune for a moment after one. Short of it, nothing protects you but your timing.
- **Clouded sight**: short of a map's Animus, its ground warnings flicker.
- Nearly impossible under-prepared, never impossible: there is no lock you cannot break and no blow
  you cannot parry.

### Mastery, phase 1: the other lives (0.63)

The first part of the Mastery system (design: `docs/design/mastery.md`).
- **The Other Lives**: after *Enough*, Wren sends you back to the Glass Choir to listen. It opens
  **Mastery** for the whole account.
- **Mastery**: every Primordial beaten on each class is a point for every hero on the account (5 a
  class, 20 in all), read from each class's save, so kills from before count at once. Shown in the
  Talents window; a class whose Quiet is beaten is *Mastered*.
- **Animus**: 3% shorter **Mind-Locked** a point (up to 60%), ready for the Granted.
- **Ember head start**: an alt gets half the best Ember among your other classes.
- **Being carried does not count**, and the game now says so early: on the Deep's panel at the
  Waygate, in The Other Lives, and with a banner the moment you come down into a Depth beside someone
  who has its Ember when you do not.

### A wallet, steadier rerolls, and what rebirth keeps (0.62.1)

- **The gear window's wallet**: gold, shards, scrap, Wishdust, Warden keys and Echo Essence, each a large
  number with an icon; hover one for what it is for, where to find more, and whether it is kept.
- **Rerolling** no longer moves under the mouse: each line's buttons sit on their own row, the Reroll
  button keeps one size, the Essence button is always there once reborn (greyed when short), and the
  panel no longer repeats how much you have (the wallet does).
- **Ember** is in the gear window's stats, with the Depth it reaches and the next one's need.
- **Rebirth keeps scrap and Wishdust** (with Warden keys), and both come in a quarter slower: scrapping
  gives three quarters of the scrap and Wishdust, and so do Wishdust drops from enemies.

### Testers' quality of life (0.62)

- **Deadeye** turns red the moment an enemy is on its line (ground, minimap and edge marker).
- **Echo Ring**: a closer next-wave key (**X** by default; Z, V, N, 2 to 5 or Enter only in the menu;
  Enter always works), an option to start the next wave by itself once a floor is cleared (never past a
  boss's spoils), and enemies stream in faster (one every 0.35 s instead of 0.55 s).
- **Alt + Q/W/E/R** ranks abilities up (Ctrl and Shift too), read by key position so it works in
  Firefox and on a Mac.
- **Rerolling**: the 30th reroll on an item without an Immortal-tier line lands one (the count is shown),
  and a guard (on by default) asks for a second click before rerolling a line that is already Immortal.
- **Server updates** no longer lose an Echo Ring run: it is paid out before the saves are written.
- **Inspect** anyone on the server world from the players list: gear (with tooltips), combat power,
  subclass and talents.
- **The Deep**: beating a Primordial under-Embered now counts for its quest (unless someone in the fight
  meets the Ember, so being carried still does not).
- **Recalled gear** comes back in its prime: its rolls, +levels and stars as they were, and it follows
  your level like an Heirloom. Pieces recalled before 0.62 are restored on load. Releveled items (Heirlooms
  too) now keep their roll quality exactly, instead of losing it to rounding at low levels.
- **Warden keys** open caches at **Bram's forge** in Haven (on the server world too), and a rebirth keeps them.

### Equip every upgrade (0.61.9)

- A button beside "Scrap everything that is not an upgrade": it puts on the best green-arrow item for
  each slot at once, and says how many there are. It never takes off an Immortal or a set piece for an
  ordinary item, never picks another class's weapon, and leaves anything on offer in a trade alone.
  Press it, then scrap, to tidy a full bag in two clicks.

### Wishborne Might adapts to your class (0.61.8)

- **Might** raises whatever your damage comes from: attack damage, **spell power** for a Mage (the
  panel now says so; it always did raise it), and for a **Bulwark** armor as well, which Weight of
  Iron turns into damage, so each point is worth the same 0.6% to every subclass.

### Link previews (0.61.7)

- Sharing the link on Discord, WhatsApp and the like shows a **1200 x 630 card**: the icon, the name
  and "Nothing you cut down stays down." over the starglass of the Sanctum, with what the game is and
  that it is free in the browser. Discord's embed stripe is the icon's gold. The card is
  `assets/icon/share.jpg` (85 KB, inside WhatsApp's limit); the tags are in the head of `src/index.html`.

### A game icon (0.61.6)

- **The Cut Wish**: a gold four-pointed star, the wish, split by a steel parry stroke, its two halves
  pushed apart. It is the browser tab icon (a bolder version for 16 to 32 pixels), the home screen icon
  on phones (the page now has a web manifest), and the picture shown when a link to the game is shared.
  The sources are `assets/icon/`; the build copies them next to the game.

### Every Immortal is about damage (0.61.5)

Immortal effects now raise your damage; only the Bulwark's turn its defence into damage.
- **Crown of the Undying**: every enemy that falls within 8 m: +4% damage for 6 s, up to 40% (no
  longer a second life).
- **Sporeheart**: every 4 s the spores burst for 120% of attack damage or spell power on everything
  within 6 m, and they take 10% more for 4 s (no longer a heal).
- **The Unwished Crown**: 12% more to bosses, and a dodged Doom gives 25% for 6 s (Doom is no longer
  halved). **Edric's Colours**: 18% more above 70% health (no heal on parry).
- **Berserker**: Crown of the Last Breath, 3% per 10% of health missing (up to 27%); Scarred Hauberk,
  a further 15% while Bloodied; Red Stride, Bloodied Cleave and Whirlwind 15% more.
- **Bulwark**: Bastion Plate, Weight of Iron counts armor 60% more while Hold the Line holds (and it
  lasts 3 s longer); Crown of the Iron Answer, 3 Reckoning per block and Broken foes take 35%.
- **Sharpshooter**: Rangekeeper's Coat, 15% more with no enemy within 6 m; Quickstep Boots, 20% more
  while the roll's attack speed lasts. **Windrunner**: Windwoven Vest, +12% attack speed and stronger
  Hurricane arrows; Zephyr Treads, Tailwind 25% stronger.
- **Assassin**: Shroud of Last Rites, +8% per Clean Kill for 6 s (up to 40%); Silent Step, Shadowstrike
  20% more. **Shadowdancer**: Shadowweave, 20% more while Veiled.
- **Pyromancer**: Ashen Robe, 4% more per burning enemy within 8 m (up to 24%); Cinderwalk, Fire Bolt
  25% more. **Frostbinder**: Rimeguard Mantle, +4% per Shatter for 6 s (up to 20%).
- Boss damage with full Immortals (bench): every subclass up, by 6% (Assassin, whose new chest pays
  in packs) to about 20% (Bulwark, Frostbinder, Shadowdancer); a Bloodied Berserker by about 40%.

### Fixed: the world tier picker on the server world (0.61.4)

- In Haven on the server world, the Waygate's tier picker lit up the tier of whoever had come into
  Haven first, not your own, and the Wilds and Asterfell could stay locked on a tier that opens them.
  Haven is shared by everyone, so each hero's tier there is now their own; the picker also lights your
  choice at once instead of after the next update.

### Ex Voto shows what each enemy leaves (0.61.3)

- **Drop rates in the detailed view**: every page you have completed now ends with *What it leaves*,
  worked out from the game's own loot tables for the world tier you are on: how often it drops gear
  and at what rarity odds, shards, Kindling in the Deep, what it gives as an elite or a Storied enemy,
  and for bosses the first-kill prize, the odds for the best piece, keys and shards, and what its
  Remnant can drop (its Immortal is named once you have met it). Lucky Star is counted in.

### Every item has a face and a story; Deadeye is aimed (0.61.2)

- **Item pictures**: every one of the ten names per weapon and armour slot has its own icon (40
  weapons, 40 armour pieces), tinted with what it is made of: rust, iron, steel, runes, frost, the
  Dunes' sun, gloom, storm, obsidian and starmetal. Immortals have pictures of their own (Stormcaller's
  lightning, the Timekeeper's hourglass, Edric's blue grip), and set pieces wear their set's colours.
- **Item descriptions**: a line for every item in its tooltip. Common to Rare stay short; from Epic up
  a second line says where the piece has been. **Every Immortal has its story**, for every subclass:
  Hesper Hale, the Queen's smith and Bram and Edric's mother, still at her anvil under the sand;
  Corran and Bloodreaver, the blade of grudge; Aldric's seal, Tobin's Sporeheart, the Unwished Crown.
- **Deadeye is aimed while R is held**: the whole line on the ground, with every enemy it would hit
  marked in order; the same line on the minimap, far past the edge of the screen; and a marker on the
  screen's edge for a target out of sight, with its distance. Let go to loose it (or left-click);
  right-click or Esc puts it down. Other abilities still work while aiming. A setting turns it back to
  fire-on-press.
- **What the Stones Remember**: the Ring's reward table has a name from the story.
- Fixed: an enemy that died while winding up left its warning on the ground. The eye on the server
  password box sits in the middle of it.

### The Ring pays clearly, augments for every subclass (0.61.1)

- **The Echo Ring**: every wave is worth 7% more than the one before (a boss three times a wave), up
  to wave 40. **Everything you gather comes home, however the run ends** (a fall too).
  - Gear focus: Epic, Mythic from wave 10, Ancient from 20, and from wave 20 a chance that each piece
    is an Immortal (1%, rising half a percent every 5 waves to 4% from wave 50). A run to wave 40
    pays about one Immortal either way: Gear (about 30 pieces at 3%) or Fragments (about 220).
  - **What the Ring pays** (since 0.61.2, *What the Stones Remember*): a table on the camp and at the stones in Haven, wave by wave for the
    chosen focus, with run totals from your starting wave, gear rarity and the Immortal chance.
  - **Waking it costs 5 shards** from wave 1, 2 more for each checkpoint further in.
  - Fixed: at the stones in Haven, the checkpoints could be another class's (after switching class);
    they now come from the server with every snapshot.
- **Augments**: the parry ones are gone (few took them); in their place Quickening (+40 ability
  haste), Fervor (+12% attack speed and damage) and Deadly (+40% crit damage). Giant (+25% health) is
  for the Bulwark only. Twin Cleave now adds one more strike (on top of any second strike). New for
  each subclass: Crimson Arc, Blood Embrace, Oathsworn (Berserker); Long Memory, Answer the Call
  (Bulwark); Dead Centre, Glancing Volley (Sharpshooter); Gale Force, Strong Tailwind (Windrunner);
  Executioner, Contract Killer (Assassin); Deeper Veil, Lingering Shades (Shadowdancer); Embers
  (Pyromancer); Glacial Spite (Frostbinder).
- **Gear changes where you can see them**: rerolls, reforges and equips show at the top of the
  screen, over the gear panel, with the Combat Power they gained or lost.

### Sharing a map, reminders, Standard parry, and new gates (0.61)

- **Sharing a map** (the server world, or friends in a room): for each hero beyond the first in the
  same copy, enemies come back 90% faster (not bosses), so each can farm a stretch of it. A **boss**
  gains 70% health and 50% poise (harder to stagger) per extra hero, taken again whenever someone
  arrives or leaves (keeping its share of health); together you still win faster (two heroes: twice
  the damage against 1.7 times the health). The lore, once: the great ones feel every wish raised
  against them. Numbers: `PARTY_RESPAWN`, `PARTY_BOSS_HP`, `PARTY_BOSS_POISE` in `src/config.js`.
- **Level-gap reminders**: after the first explanation, a short reminder at most every 30 seconds
  (for 5) while you fight enemies far from your level.
- **Parry timing is gone**: everyone parries on Standard (the server too).
- **The Echo Ring's stones** moved to the west side of Haven, away from the Waygate: a circle of
  seven standing stones with star-glass and a swirling gate you walk into (G), with a label and a
  minimap mark. **The Waygate** is a dais with four obelisks and rings of light that turn (faster
  and lower as it carries you); **Waystones** have a turning crystal and a band of runes rising up
  the pillar.

### Berserker: the risk pays (0.60.3)

- **Red Embrace**: while Bloodied, his basic attacks, Cleave and Whirlwind deal 30% more to enemies
  within 3 m (50% in Crimson Oath). The crescents keep him hitting from range; staying in a boss's
  face is where he out-damages everyone.
- **Crimson Oath no longer stops you falling.** It still drops you to 40% with a roar, doubles your
  lifesteal, and grows Crimson Reach and Red Embrace. Blood Rage's last breath (once every 30 s)
  is the only thing between him and death.
- Power: Berserker mid 1.52 -> 1.33, late 1.79 -> 1.58, so up close he is the top on the boss bench
  (2.60M at level 100, ahead of Pyromancer's 2.51M; 23.5k at level 75); from range a little weaker
  than before. Bulwark (late) 1.08 -> 1.1 and Assassin (mid) 0.89 -> 0.91 stay within 70% of him.

### Berserker and Windrunner, easier to play well (0.60.2)

- **Berserker, Crimson Reach**: while Bloodied, every swing flies on as a red crescent up to 6 m,
  cutting everything in its path. Up close the swing lands as before and the crescent cuts those
  behind for 60%; further off, the crescent carries the whole blow. So he can keep hitting while he
  steps out of a boss's attack. Cleave reaches 35% further and 20% wider, Whirlwind spins 35% wider.
  Crimson Oath makes it all bigger: crescents fly 9.5 m and cut wider (80% behind), Cleave +75%
  reach and +40% arc, Whirlwind +75% wide. His single-target damage up close is unchanged.
- **Windrunner, Hurricane is a passive** (from level 6, nothing to press, no more stopping to cast):
  Tailwind never leaves her, and every basic attack looses 2 arrows that sweep out wide and curve in,
  at other enemies nearby or at her target when no one else is near (30% damage each, +3% per rank
  after the first; Tailwind does not add to them). Eye of the Gale: a third arrow and +25%. Eye of
  the Storm: +20% arrow damage. Galeborn's four pieces: a perfect roll whips up a 3-second gale
  (+40% attack speed, Tailwind). Power retuned (mid 1.06 -> 1.09, late 1.1 -> 0.645): on the boss
  bench she goes from 2.10M to 2.45M at level 100 (below Pyromancer and Shadowdancer) and 19.4k to
  21.0k at level 75, and clears packs faster (3 packs: 5.0 s -> 3.9 s).

### The Weekly Echo: a twist each week, and something for taking part (0.60)

- **A twist each week**, the same for everyone (and for the boards' replay check): Glass Cannon
  (+50% damage dealt and taken), Dry Spell (no potions; a floor heals you fully), Riposte (a perfect
  parry heals 10%), Deep Draft (an augment after every floor), Swarm (a third more enemies, a
  quarter less health each), Haste (cooldowns 30% faster, enemies hit 30% harder). Shown on the
  Weekly Echo screen and when a run starts. Everyone still meets the same waves and the same offers.
- **Taking part** (a run on the week's boards) earns +25 Immortal Fragments, +10 Wishdust and +2
  starglass shards, once a week. In this browser: claim it on the Weekly Echo screen, for the
  character you choose. Online: your character gets it from the server world when you join (it asks
  the boards with this browser's board name, which then belongs to that account and no other).
- **Titles**: when a week ends, first on a subclass's board is its Champion (and earns the Echo
  Champion weapon glow); the top three and the top tenth earn titles too. Your best title shows
  by your name in the server world's player list.
- The Weekly Echo has its own button on the title screen.
- Boards server: `GET /me` (whose token this is) and `GET /awards?player=` (weeks played, places and
  titles). The deploy passes the boards' address (`TRIAL_API_URL`) to the server world's env file.

### The Echo Ring, reworked and online (0.59)

- **Choose what you are here for** before waking the Ring: gold, Immortal Fragments, Wishdust, or
  gear for one slot. Every wave you clear adds to the run's spoils in that, more the deeper the
  wave (each wave is worth 25% more than the first, a boss three times a wave). Gear comes Epic,
  Mythic from wave 10, Ancient from wave 20.
- **After every boss the spoils are safe**, and the Ring waits: *Take them home* (H) or *Push on*
  (Enter). Fall, or leave between bosses, and you keep what was safe at the last boss.
- **Whatever drops in the Ring comes home with you** (what does not fit is scrapped).
- **Online characters**: the Ring's stones stand in Haven, on the rise behind the well. Press G
  there to choose and wake it: a run of your own on the server world, augments and all. Leave from
  the menu, take the spoils home after a boss, or fall: you are back in Haven with what was safe
  (even if you disconnect mid-run). Offline, the stones lead up to the Ring's camp as before.

### A rebirth pays for what you give up (0.58.2)

- **Ember, Starmarks and Echo Essence all follow what you give up**: everything you wear (not the
  Heirloom, which you keep) and everything in your bag, by its Echo value (rarity, +levels, stars).
- **Ember** = 0.8 x the square root of that, up to 45 a rebirth. A first life gives up about 400
  (about 16 Ember), so with The Breath Below's 8 the first rebirth clears Depth VI comfortably;
  a built set (about 1,300) gives about 28 and a maxed one about 42. With each Depth's Kindling,
  a new Depth opens every rebirth or two: VII by the third, X by about the sixth.
- **Starmarks**: 10 for level 100, plus 2 x the root of Wishborne levels, plus the root of what you
  give up / 4 (up to +15).

### Everyone's own story in a shared world (0.58.1)

- On the server world, Haven and party maps are shared, but the story's people were placed by
  whoever got there first: a friend further along could stop you untying Tomas's scarf or reaching
  Odile in the garden, and Edric only came for the first one into the Keep. Now each hero's story
  is their own: your game shows the people and things your story has (Tomas home, Lark's stall,
  the lantern, the banner), what you do with them is checked against your own story, and Edric
  comes for anyone with his quest. People who are there for some and not others block nobody.

### Time well spent (0.58)

- **Come Home** is once on each world tier, every life (it starts again after a rebirth), and pays far
  more the higher the tier: Immortal Fragments (20 on tier I up to 80 on tier V, about one Immortal a
  life in all), Wishdust, keys, starglass shards, gold and Mythic or Ancient gear. It counts only on
  the tier it was taken on.
- **Echo Rifts**: once a rift is over, *Return to Haven* (or H) takes you straight home with its
  spoils (worn if the slot is empty, else in the bag; what does not fit is scrapped), or *Stay*.
  On the server each hero goes alone; in a room the host takes everyone.
- **Rebirth** shows everything a new life gives: Starmarks, Echo Essence (from what you wear and,
  now, everything in your bag), Ember, the pieces the star will remember, the Heirloom, a weapon
  glow, the account's EXP bonus, and what is left behind (Immortal Fragments, Wishdust, scrap, keys).
- **Gifts**: gear that came from a friend (a trade or a drop) stays with you. It cannot be passed on
  again and gives the star nothing at a rebirth, so a friend cannot hold your gear through a rebirth
  and hand it back, or pour theirs into your Echo Essence.

### Always the newest version, in every browser (0.57.9)

- Some browsers (Firefox, Safari) can hand back their cached copy of the page, even on a reload,
  leaving a player on the old version ("different versions" when joining). Now:
  - on opening, the page asks the site for `version.json` past every cache, and if it is older it
    loads the newest at once (once only, so a website still publishing cannot cause a loop);
  - joining the server world with an outdated page loads the newest and joins by itself;
  - every reload the game does goes to a changed address, so the browser must fetch it again.

### Rejoining after an update, in every browser (0.57.8)

- "Reload and rejoin" now carries what to rejoin in the page address instead of the browser's
  session storage. In Firefox the page could come back to the title without rejoining (Firefox
  can refuse session storage when the site's saved data is large); the fresh address also makes
  sure the newest page is loaded. If rejoining fails, the reason is shown.

### A first look at the Deep (0.57.6, gift raised to 8 Ember in 0.57.7)

- **The Breath Below**, a new main-story quest from Odile between the Starwell and the Unwish: a crack
  has opened under the Starwell. Taking it opens Depth VI in your first life (at level 100), so you
  go down, find you can barely touch what lives there, and learn why: Ember. Handing it in gives
  +8 Ember, just past half of what Depth VI asks, so going back down your blows finally land (once per hero, kept through every rebirth). The first time in the Deep, a hint explains
  your Ember against what the Depth asks.

### Quests worth handing in (0.57.5)

- Quest EXP is four times what it was, and measured at your own level (up to 10 above the quest), so a
  quest handed in late pays as well as one on time: about 2 to 4.5 levels each. Quests now carry about
  60% of the climb to 100; the rest is still earned in fights.

### Side-story choices work online (0.57.4)

- Tomas's scarf (Red Scarf, Part Two) and meeting Odile in the garden (An Ending for Tobin) now work on
  the server world and in friends' rooms; before, the choice was dropped and the dialog just closed. A
  test now checks that every action the game sends is one the server accepts.

### Updates load cleanly (0.57.3)

- Each build's game script carries a tag of its own, so a browser can no longer pair a new page with
  an old cached script after an update (which left the title screen half-built, with no music).

### A new title screen, and the Deep on its own (0.57.2)

- **Title screen:** signed out, Explore is marked **Offline** (saved in this browser only), with an
  invitation to sign in and play online. Signed in, **Explore online** is the main button (the server
  world, with everyone), with Play alone online and a quiet "Explore offline instead" beside it.
  Clearer buttons for the Echo Ring, Play with friends and moving saves; **Start fresh** (two clicks)
  deletes every offline hero, gold and rebirth in this browser, keeping a backup first. "Start a new
  <class>" is gone (rebirth covers it).
- **Sign-in box:** fits the game (no white box around Google's button, a proper Discord button), and
  the passcode has an eye to hold for a look.
- **The Deep** has its own panel at the bottom of the Waygate, apart from world tiers and rifts: the
  Depths go down like a stair, with your Ember against what each asks, whether you can hurt anything
  there, and the way into each Primordial's domain. Ember stays with you through every rebirth.

### Play alone, online (0.57.1)

- **One character everywhere:** signed-in players can play their online character alone: "Play
  online" on the title screen (or "Play alone" under Your account). It runs on the server world, in a
  Haven of their own: off the player list, no chat or invites, saved to the account like any online
  play. Browser characters stay for playing offline.
- The Echo Ring and the Weekly Echo's rewards work for online characters (0.59, 0.60).

### Accounts and online characters (0.57.0)

- **Sign in on the server world** with Google (or Discord), under Play with friends → Server world →
  Your account. Add the other one later to sign in with either. Playing alone or in a friend's room
  never needs an account.
- **Your characters live on the server:** bring them over **once** from the browser with your most
  progress; after that the server keeps them (safe from a cleared browser, the same on any computer).
  A server world with sign-in on never trusts a browser's save, so edited characters cannot get in.
- Setting it up (Google and Discord consoles, the server's settings): docs/ops/server-runbook.md, 4a.

### Glimmers, and smoother server worlds (0.56.4)

- **Signs are now glimmers:** slivers of the fallen star that remember what they saw, floating and
  turning where the signs stood. Unread ones shine and sparkle; once read they dim to a faint glow.
- **Read once per account:** every class and every life remembers every glimmer the account has seen
  (and quests that ask for one count it straight away). Glimmers already read by any class count now.
- **Switch class on the server world:** Menu → Play as another class saves this hero and rejoins the
  same server as the other one in a few seconds. Leaving the server world now waits for its last save.
- **When the server updates:** a pop-up says why you were disconnected and that your hero is saved,
  watches for the server to come back, and "Reload and rejoin" brings you back on the new version.

### The Mage, reworked (0.56.3)

- **Reach:** basic attacks 8.5 -> 10 m; Fire/Ice Bolt 14 -> 16 m and faster; Frozen Orb 15 m, faster and
  bigger; Starwake's blink and motes reach further; Meteor and Cinderfall 16 m and wider; Smoulder 15 m;
  Rimewall 14 m away and 10 m long.
- **Weight:** a flare at the hands on every spell, bigger bolts with burning trails, impacts with a ring
  and a jolt, a star falling onto each Meteor, a hard eruption of ice when Rimewall rises, and burning
  enemies that blaze hotter the more stacks they carry.
- **Pyromancer:** ten times the stacks (50, plus 10 for every 120 haste), each hit adds 2, each stack a
  fifth as hot, and **Roaring**: a burn gets hotter as it piles up, every stack twice as hot when full.
  It takes about 8 seconds to build on a boss, then it leads the table.
- **Frostbinder:** Rimewall strikes as it rises (60%, 2 Hoarfrost, a stagger), not only when it melts.
- **Balance:** the boss bench no longer lets a blink carry the fight off the map (it undercounted the
  Mage, whose power had been raised to make up for it). Measured fairly, the Mage was far ahead; its
  power is now set so Pyromancer leads once burning, Frostbinder is close behind, and the base Mage is
  just ahead of the other base classes. Assassin +5% on bosses.

### No more blocks (0.56.2)

- Heroes, enemies, bosses and Haven's people no longer flash up as the old block shapes while their
  models load: the old shapes stay hidden until the model is in (they only appear if a model cannot
  load at all, or takes over 10 seconds).
- Models load ahead of time: every hero and the Echo Ring's roster just after the page opens, and on
  arriving at a map, its enemies, boss and people, then those of the maps its portals lead to.

### Ex Voto, the bestiary (0.56.0)

- **Ex Voto** (B, or from the Journal; *ex voto*: what is left behind once a wish is granted): Sister Odile's notes on all 32 kinds of enemy, kept by the
  account, so every class and every life fills the same book.
- Ordinary enemies get a page the first time you lay one to rest: who they were, and how to give them
  rest. At 25, Odile has one more thing to say.
- Bosses: seeing one adds it. Each time one beats you (1, 3 and 6 falls) Odile has a hint, gentle first.
  Beating it completes the page, with the trick of the fight (the Asker's wishes, the Unmade's faces).
  Remnants, and the Unmade wearing your old face, add a note of their own.
- **Simple or detailed:** the simple page is a few lines; tick Detailed (or hold Shift) for every move,
  whether it can be parried, how long it warns you, and the second notes.
- A kill counts if it happens near your hero, so a party fills its books together.

### Everything on the server world (0.55.2)

- **Rebirth and the Unwish work on the server world**, as in single player (each hero's own, even with
  others around): the new life wakes in Haven, and the account's rebirth bonus counts there too.
- **A server list** in Play with friends → Server world, with each server's players online right now.
- **Capacity:** each server has a player limit (`MAX_PLAYERS`, 24 by default: "This server is full"
  past it), and Haven splits at 16 (`HAVEN_MAX`) so a crowd never costs anyone frames; party members
  are put in the same Haven. The players panel says which Haven.
- Adding servers: **docs/ops/server-runbook.md** (capacity measurements, the exact steps, what must
  exist before a server can go public). The update workflow now updates every server in `VPS_HOST`.

### Quicker clicks on the server world (0.55.1)

The server sends updates every step (60 a second) while 8 or fewer are on (30 a second up to 16,
then 20), and a friend's screen keeps a cushion sized in time (about twice the network's jitter)
instead of in updates. On a nearby server a click now shows after roughly 40–60 ms, not ~160.
**F3** now also shows the ping, updates a second, the jitter and about how long a click takes to
show; the room badge's ping is green up to 50 ms, amber to 120, red above.

### The server world (0.55)

An always-on world on a rented server, beside host-run rooms (which still work as before): join
with a passcode, meet everyone in Haven, chat with **Enter**, see who is on with **O**, invite
friends to a party, and play on different maps at once; each party has its own copy of a map
outside Haven, and rifts, delves and the Deep take just the party. Setup: "Server world" below.

### Help for slow computers (0.54.9, 0.54.10)

- **F3** shows how the game is running: frame rate, the worst recent frame, how long the game's own code
  takes a frame, the graphics level, resolution, draws and triangles, and the graphics chip.
- A browser drawing without the graphics card is detected and told how to turn hardware acceleration on.
- **Very low** graphics: Low at a lower resolution. Auto steps High, Medium, Low, Very low.

### Smoother multiplayer between homes (0.54.8)

- **No more pile-ups.** When a friend's connection cannot keep up, the host now waits for it to catch up
  instead of queueing more updates behind it. Before, the queue could grow to megabytes, so that friend's
  screen and controls fell further and further behind the longer you played.
- **A cushion against hiccups.** A friend's screen now keeps a small buffer of updates, sized to how
  unevenly they arrive, so movement keeps gliding through a network hiccup instead of stopping and starting.
- **Lighter updates.** Event numbers are rounded before sending, and saves only go out when they change.
- **Ping in the room badge.** The round trip (yours, or the slowest friend's for the host), green, amber
  or red, and "relay" when the browsers could not connect directly and go through a relay server.
- For testing: `?lag=150&jitter=60` in the address delays every message, as a connection between two homes would.

### A faster middle of the climb (0.54.3)

The 40s felt stagnant. Levels 38 to 48 now need 40% less EXP, easing in from level 28 and back out by 66:
about 30% less EXP across the 30s, 40% less across the 40s, 26% less across the 50s. The start and the end
of the climb are unchanged (the whole climb to 100 is about 3% shorter).

### Act III: The Deep (0.54; Ember by investment 0.54.1; models 0.54.2)

An optional extreme mode for heroes at level 100 who have rebirthed. It sits beside the world tiers on the
Waygate, in a box of its own, and it does not scale to you.

- **Five Depths, VI to X**, each a map of its own with a Primordial waiting at the bottom: the Ashen Deep
  (the Cinder, *Ending*), the Drowned Court (the Undertow, *Forgetting*), the Undergrowth (the Rootmother,
  *Growing*), the Glass Choir (the Choir, *Remembering*) and the Quiet (the Stillness, *Enough*). Each
  Depth has its own ground, light, plants and landmarks, its own enemies (Ashwalkers, the Unnamed,
  Rootbound, Echoes, Hushes), and the mountain's usual dead come down darkened in its colour.
- **Ember** decides whether you can touch what lives there. Each rebirth gives Ember by what you put into
  that life: the gear you wear when you go (rarity, +levels and stars, the Heirloom too), from about 6 for
  plain Ancients to **30** for a full set of +10 five-star Immortals; the rebirth screen shows what yours
  is worth. Each Depth also gives up to 5 **Kindling** (bosses always drop one; elites sometimes; others
  rarely). The Depths ask for 15, 50, 85, 120 and 155. Short of it, your blows barely land and theirs land
  harder; below half of it, every hit you make does 1 damage. Enemies show the Ember they need (◆) in red
  when you are short, and the map title shows your Ember against the Depth's.
- **Pace:** Depth VI opens after your first rebirth, as a taste. With a fully built set every life, one
  rebirth (and that Depth's Kindling) takes you to each next Depth; with less, it takes more.
- **The story gates each Depth:** Wren, Odile and Bram's quests open them one by one, and a Primordial
  only counts for its quest if you meet its Depth's Ember yourself (a friend cannot carry you down).
- **The story (Act III):** six Primordials, older than the mountain and neither good nor evil, Wanting
  (the wish granter, the Asker) among them, equal to the other five. Elder Wren, Odile and Bram send you
  down Depth by Depth; quests open each one and stay done through rebirth. Ending it wins the
  **Sixfold** glow.
- **Models** (0.54.2, made with Tripo): the five Primordials, their five kinds of enemy, and a landmark for
  each Depth, standing in a ring beyond its edge (a spire of cracked charcoal, a sunken arch, a knot of
  roots, a pillar of star-glass, a holed grey stone).
- **Seals:** some Primordial blows take the last skill you used away for a few seconds (shown crossed out
  on your skill bar).
- **The Asker, much harder:** more health, and new attacks (*Unasked*, which seals a skill; *Everywish*,
  which calls wishlings; *Answer*, a ring when she is low; a stronger *Granted*).

### Banked progress, Edric's keepsake, Echoes of past lives (0.53)

- **Models for the last of them** (0.53.1, made with Tripo): the Wishthief (a hunched thief with a sack
  of stolen wishes), the travelling merchant, Tomas come home, Lark, Edric of the Blue Trim, the Warden's
  Oath Shades, the Herald's honour guard, and two floating lights (the Wishling and the Unmade's
  wish-stars), which bob and turn. Every enemy and person in the game now has a model of its own.

- **Banked progress.** Kills and deeds no bounty was waiting for are kept: a new bounty starts with what
  it needs from the bank (12 elites banked, a 10-elite job is done at once, and the next one needs 8
  more). The same for side quests (Bram's, Odile's, Pip's): kills of their enemies, on their maps, made
  before you took the quest count. Elder Wren's story quests start from nothing.
- **Edric's Colours** is now a keepsake for every class: a ring in a slot of its own (beside your five),
  always your level (each line keeps how good its roll was, at your level's numbers), kept through
  rebirth. Warriors still get Edric's Sword as well. Heroes who finished the quest before have it now.
- **Echoes** (rebirth): the gear you wear turns into **Echo Essence** (1 to 30 a piece by rarity, times
  1 + 25% a +level and 1 + 50% a star: a full set of +10 five-star Immortals is about 1,800), and the star
  remembers the best piece you ever wore in each slot. In later lives, on the gear screen:
  - **Recall** a remembered piece, once a life: made again at your level, with its rarity, effect, roll
    quality and enchant (+levels and stars start again). 300 Essence for an Immortal (from level 40),
    150 for an Ancient (from 30), less for the rest.
  - **Echo** any piece in that slot back up to the +level and stars you once had there: 4 Essence a
    +level, 40 a star (no duplicate Immortal needed).
  - **Reroll** a line for 1 Essence instead of gold and scrap.
- **Heirloom** (rebirth): choose one piece you wear to keep. It comes back at level 1 and grows with you,
  with its rarity, effect, +levels and stars.

### Skill tooltips with the numbers, Deadeye drawn faster (0.52)

- **Skill tooltips** show the damage the skill deals now, with everything counted: rank, talents and
  augments, Overflow and class power (what lands on an enemy of your level, before crits). Hold
  **Shift** for the calculation, like LoL's: the flat part, the per-level part and the attack-damage (or
  spell-power) ratio, Deadeye's attacks-per-second multiplier, each multiplier on top, and how the
  cooldown comes out of your ability haste. Buff skills show what they give, Overflow included.
  (`abilityBreakdown` in `src/sim/world.js`; a test checks every skill's numbers add up to what it deals.)
- **Deadeye** is drawn in half a second (was 1 s); its class power is lowered to match (2.34M late, 21.5k
  at level 75 on the boss bench).
- The arrow shows on the string again whenever her hand is drawing, after a shot too (0.50 had hidden it).

### Archer channels, Deadeye pierces, Culling Edge, class power (0.51)

- **Arrow Storm** is drawn for a full second (you can walk, 60% slower; no attacks or other skills), and
  only then loosed. **Skyfall:** the first arrows land together for half the storm's damage again and
  pin everything inside (90% slower for 1.2 s), then the rain. Her animation holds the full draw and,
  after the release, holds the follow-through still until she settles (no reaching about).
- **Deadeye** (Sharpshooter) is drawn the same way, with a gold sightline, and **pierces up to 3 times**:
  the 2nd enemy takes 70% and is Marked (20% more damage for 5 s), the 3rd 50% and Pinned (stunned
  1.5 s; bosses less), the 4th 35% and Splinters (shards hit everything within 3 m for 35%).
- **Culling Edge** (Assassin): every ability hit also deals a share of the enemy's maximum health, 10% on
  enemies 10 or more levels below you, 6% at your level, 2% on enemies 10 or more above; on bosses,
  Storied enemies and Remnants at most 3 times your attack damage a hit. Bleeds do not.
- **Class power** (`src/sim/balance.js`): one damage multiplier per class and per subclass, tuned on the
  boss bench (`node test/bench-dps.mjs`; `MID=1` for level 75, `MOBS=1` for pack clearing). Two tables,
  level 75 and level 100, blended between. Boss damage per second after tuning:

  | | Level 75 (Epic gear) | Level 100 (Immortals, tier V) |
  |---|---|---|
  | Warrior / Archer / Rogue / Mage | 9.6k / 9.0k / 9.1k / 8.8k | 0.63M / 0.60M / 0.74M / 0.60M |
  | Berserker / Bulwark | 20.8k / 16.5k | 2.10M / 1.81M |
  | Sharpshooter / Windrunner | 21.6k / 20.5k | 2.29M / 2.10M |
  | Assassin / Shadowdancer | 16.7k / 22.5k | 1.75M / 2.46M |
  | Pyromancer / Frostbinder | 20.4k / 20.0k | 2.10M / 2.00M |

  Every subclass is within 70% of the strongest; the Assassin and Bulwark sit lowest and clear packs
  fastest (the Assassin clears three packs in 0.9 s at level 75, 0.4 s at 100).

### Cooldowns stop at 1 second, Arrow Storm is drawn first (0.50)

- **Overflow for every class.** No ability's cooldown goes below 1 second (`CD_FLOOR` in `src/config.js`).
  Haste past that is not wasted: damage skills hit harder by the same factor (a cooldown that would be a
  quarter of a second hits 4 times as hard), and skills that deal no damage get a stronger effect:
  Evasive Roll's attack speed, Nightstep's and Ambush's empower, Skirmish Step's quick shots. The
  stats panel shows the power when it applies. (0.43 gave this to the Warrior and Mage only.)
- **Arrow Storm** has a 0.6 s cast: she stands, reaches over her shoulder for an arrow, draws to full aimed at
  the sky and looses, and the storm begins as the arrows leave (a sheaf of light climbs from her). Its new
  animation is `arc_storm` in `tools/models/archer-moves.js`. After any shot the string stays empty until
  her hand comes back to the bow, so no ghost arrow appears as the hand returns.
- **Fixed:** the Mage's staff hand could twist into a stretched shape when she stopped running (the wrist
  bend that closes her fist round the staff piled up while the run faded into the idle).

### Fight near your level, and rarer, richer finds (0.49)

- **EXP by level band.** Enemies within 3 levels of you pay 10x EXP, sliding to 2x at 10 or more levels
  apart. Levels need 4x the EXP they did, so fighting at your level is about 2.5x faster than before and
  fighting far below (or far above) you about 2x slower. Quests and bosses keep their share. Saves made
  before 0.49 keep how far along their bar they were. Wishborne levels past 100 follow the same pace.
- **Elite spoils.** Every elite gives 1 or 2 Wishdust, a 25% chance of an Immortal Fragment (on any world
  tier), a sure piece that leans Mythic (Epic 55%, Mythic 37%, Ancient 8%), and a 3% chance it was guarding
  a radiant chest, which appears where it falls.
- **Radiant chests** are about 3x rarer and much richer (see *Treasure chests*). **World events** come
  less than half as often and pay 12 Immortal Fragments, a Remnant Sigil half the time and a richer chest.

### Weapon looks (0.48)

What you hold shows what you found. Swords, daggers and staves have four looks, each a model made with Tripo:
plain (Common and Uncommon), **fine** (Rare and Epic: polished steel with a blue gem), **ancient** (Mythic: old
gold and bronze) and **radiant** (Immortal: white gold that gives off its own light). The Rogue's second dagger
matches the first. The Archer's bow changes its wood: dark lacquer, old gold, then radiant gold. *Edric's
Sword* has a model of its own, steel and his blue, and shines that blue.

New weapon props are measured by `tools/models/calib.mjs` (where the tip, grip and guard are) and listed in
`WEAPON_MODELS` in `src/render/rigged.js` under `<class>_<look>`.

### Side stories (0.47)

Each ends with someone letting go; the choices cannot be undone.

- **Red Scarf, Part Two** (Pip, level 25): Tomas walks the Greenwood road as a husk, the red scarf twice round
  his neck. Untie it and he lies down (Pip gets his scarf, and knows), or let him keep walking (and after the
  Unwish he comes home, once; laid to rest, he does not). Pip's words change for good either way.
- **Edric's Colours** (Bram, level 45): Edric of the Blue Trim, a Storied Oathbound, still stands his watch in
  the Warden's Keep. Bram gets his colours; you get *Edric's Sword* (warriors: perfect parries strike back for
  150% and stack +12% damage for 8 s, up to 3; it shines his blue) or *Edric's Colours* (a ring for anyone:
  +15% damage above 80% health, parries heal 4%).
- **An Ending for Tobin** (Odile, level 75): she goes ahead to the heart of Gloomcap Hollow; find her there and
  sit with them. She stays. Her apprentice Lark takes her stall and her quests in Haven. A Gloomcap glow.
- **Haven Grows** (Wren): each finished story leaves something in Haven: a lantern for Tomas by the Waygate,
  Edric's blue banner by the forge, Lark's herb stall. With all three, a Hearthlight glow.

### Asterfell delves (0.46)

- **The palace stair**, beside Asterfell's gate, goes down into the palace: 3 rooms on tiers I and II, 4 on
  III and IV, 5 on V (Bakers' Row, the Guard Hall, the Ballroom, the Royal Nursery, the Throne Room), each
  with its own people and a line of what is left there. Every room must be cleared before the next opens.
- Beside the empty throne waits a boss for the tier (the Warden, the Mycelord, the Herald, the Unmade, the
  Asker). A radiant chest at the end; the first clear of each tier also gives a Remnant Sigil and an
  Unwishing Glass. Co-op: the party leader leads the way down, and the party goes too.

### Unwish: the ending (0.45)

- **Quest 6, Unwish** (Elder Wren, after The Starwell): she gives you the Unwishing Glass she kept for
  nineteen years. With the Asker gone, the Starwell offers the choice:
  - **Unwish yourself.** Want nothing at all. The credits roll; the husks lie down; Haven's notice board,
    Wren, Bram, Odile and Pip all have new words; Pip's father Tomas comes home, once. The world tiers
    carry on, after the wish. A weapon glow, Afterlight.
  - **Take her place** (once you have unwished yourself). Wish to keep them all, as she did: a full
    rebirth into **New Game+**. Enemies have a third more health and a fifth more damage for each time,
    and at the top of the mountain the Unmade wears your old hero's face and fights with your old
    class's moves, then with the wish's own.

### Enemies and bosses, remade (0.44)

- **Every enemy has a kit of its own**, fitted to where it lives and what it was before the wish:
  Husks lurch, Spitters cough fever that stays on the ground, Crushers swing their chains and stomp (hug
  them), Oathbound Knights rush with their shields and thrust their oath, Frost Wolves pounce and chill,
  Rime Callers grow frost under you, Scarabs burrow, Colossi topple, Sporecaps leave spores, Storm
  Wraiths step through the air and walk lightning toward you, the Glassbound raise a toast that breaks
  outward, Court Guards sweep their halberds.
- **Bosses fight like who they were**, and say so:
  - *The Warden (Aldric)* swings his ring of keys, bars the gate across your path, counts the gate stone by
    stone toward you, and below 60% musters his men.
  - *The Mycelord (Tobin)* hands out remedies that sicken the ground, plants a spore garden, rots the
    ground in a ring, drags you in for your medicine, and tends his garden.
  - *The Unmade (Maren)* sings a lullaby of slow seeking motes, holds you close (safe only near her), and
    in her later phases calls her people back, holds on, weeps the sky down, opens the empty cradle (four
    beams) and spreads her broken wings.
  - *The Herald* sounds a fanfare, reads a decree in a line, and wants to present you to the city.
  - *The Asker* asks if this is what you wanted, grants every wish at once, and crosses light.
- New attack shapes: rings with a safe middle, still beams (and crosses), lingering pools, rings of shots,
  seeking shots, a pull, steps through the air, and calls for help (summons pay nothing and fall with
  their caller).
- **Models made with Tripo** for the five bosses, Haven's people and the common enemies, with their own
  animations: wind-ups are timed so the blow lands with the game's. A model that has not loaded yet (or
  cannot) keeps the hand-built body.

### Late-game balance, gear rolls and Rebirth (0.43)

- **Attack-move: A, or Shift + click.** Firefox always opens its own menu on
  Shift + right-click, so the A key (as in League) and Shift + left-click now
  attack-move too. Shift + right-click still works in other browsers.
- **Why Warriors and Mages fell behind.** Late gear brings ability cooldowns to
  0.3–0.7 s, faster than anyone presses keys, while basic attacks keep pace with
  attack speed on their own. So a class built on abilities stopped growing.
  - **Overflow (Warrior and Mage):** ability haste never takes a cooldown below
    1 second; the haste left over becomes damage (a would-be 0.25 s cooldown hits
    4 times as hard).
  - **Berserker, Red Tempo:** Whirlwind beats once per basic attack you could
    make (2 to 10 a second), so attack speed makes it spin faster.
  - **Bulwark, Weight of Iron:** 70% of armor counts as attack damage for his
    abilities.
  - **Pyromancer, Searing:** burns can crit, and an enemy carries one more burn
    stack for every 120 ability haste.
  - **Frostbinder, Deep Winter:** ability haste shortens the wait after a
    Shatter (1.5 s down to 0.3 s); the freeze keeps its own wait.
  - **Windrunner, Crosswind:** extra arrows on every shot, growing with attack
    speed squared (half an arrow at 4 a second, 2 at 8, 4.5 at 12).
  - **Assassin:** Shadowstrike 15 s (8× attack damage), Death Lotus 20 s,
    Ambush 16 s and +120% to the next ability.
  - Measured with a bot, single target, late (level 100, five +10 five-star
    Immortals, 120 Wishborne points) and at level 75: Berserker 1.75M / 19k,
    Shadowdancer 1.72M / 23k, Assassin 1.54M / 24k, Pyromancer 1.36M / 20k,
    Bulwark 1.32M / 12k, Frostbinder 1.16M / 18k, Windrunner 1.02M / 18k,
    Sharpshooter 3.08M / 19k (before: Warriors and Mages 0.29–0.6M late).
- **Immortal gear is radiant gold** (it was pale teal, easy to mistake for
  Common) with a border of light that runs round it, on the gear screen and in
  its tooltip.
- **Rerolling.** Reroll any line of an equipped item (the main stat too) for a
  fresh number of the same stat, as often as you like, for gold and scrap at the
  same price every time. Rolls now spread ±8% (was ±6%), so it is worth it.
  Every line shows its **roll quality** as a diamond in the rarity colours, from
  Common (a low roll) to Immortal (the very top of its range).
- **Reforging** (the old enchanting) turns a bonus line into a stat *you
  choose*, never a random one, for gold and Wishdust.
- **Rebirth.** At level 100 with The Unmade beaten, ask the star to begin again
  (Talents, T). A full fresh start for that hero; kept are Starmarks (10 for
  level 100 plus 2 × the root of your Wishborne levels), the perks bought with
  them (Starborn, Quick Study, Fortune, Lucky Star, Head Start, Deep Pockets,
  Old Wishes), and weapon glows, with new ones at rebirths 1, 3, 5 and 10. Every
  rebirth on the account also gives every hero +5% EXP (up to +50%). Alone
  only. The planned second ending, *Take her place*, will build on this.

### The world, rebuilt (0.41)

Every map is now its own place instead of one disc with recoloured cones and blobs.
Nothing you bump into moved or changed size: the same obstacles, drawn as each land's own
trees and stones (`src/render/species.js`, `src/render/biomes.js`).

| Map | What grows and stands there | Its edge | Ground and weather |
| --- | --- | --- | --- |
| Haven | oaks, an autumn oak, pines, birches; flowers, berry bushes; Tripo cottages with thatched roofs | woods | dirt paths to the gates |
| Greenwood Trail | oaks, birches, pines; ferns, bushes, fallen logs, mossy boulders, stumps | woods | dirt paths |
| Spitter Fen | weeping willows, dead snags; reeds, lily pads | willows | still water with ripples, mud paths |
| Ashen Ridge | burnt trees with glowing splits; ash-dusted boulders, cinders | ash cliffs | grey ash, falling ash |
| Warden's Keep | broken columns, dead trees; ruined walls, graves | a ruined wall with Tripo towers | flagstones under moonlight |
| Frostfall Pass | snow-laden pines, ice spikes; ice-crusted boulders | ice cliffs | frozen ponds, snowfall |
| Sunscar Dunes | saguaros, bleached dead trees; layered sandstone outcrops, bones, pots | sandstone cliffs | blowing dust |
| Gloomcap Hollow | giant mushrooms with glowing gills; fungus-grown rocks | giant mushrooms | glowing mycelium threads, spore pools |
| Stormspire Cliffs | basalt columns; wind-carved rocks | basalt | rain and lightning |
| Obsidian Maw | obsidian shards, burnt trees; lava rocks | obsidian over a sea of lava | lava cracks |
| Starfall Sanctum | crystal clusters; stones floating over their bases | the ground ends in stars | holes into the stars |
| The Shattered Wilds | **new look:** pieces of four lands (green, frozen, sand, ember), each with its own plants, split by glowing violet seams | broken cliffs and crystals | a torn violet dusk |
| Asterfell | gold glass spires, palms; sandstone ruins; Tripo sandstone houses with amber windows | city walls | paving stones with star-glass in the joints |

- Every portal now stands under a stone arch with glowing runes (Tripo).
- The four Tripo landmarks are about 120–230 KB each; until one arrives (or if it cannot
  load) the old hand-built version stands in.
- Lower graphics settings draw fewer far edge trees and less ground cover.

### Archer and Rogue rework (0.42)

**Sharpshooter: the boss killer.** Less about holding down the attack button, more about
the one shot that matters.
- *Ricochet* (Q, was Piercing Shot): an arrow that glances from enemy to enemy, each within
  11 m of the last, hitting up to 4. Enough to clear a road.
- *Steady Breath* (W, was Barrage): no damage of its own. Your next ability within 6 s deals
  60% more and always crits, and your next basic attack is a Steady Aim crit.
- *Deadeye* (R): one shot across the map, always a crit, its damage multiplied by your
  attacks per second, with a heavy crack-and-boom of its own. Breathe, then fire.
- Talents: *Glancing Blow* (Ricochet hits harder and further along), *Marked Prey* (Ricochet
  makes everything it hits take more, bosses too), capstone *One Shot* (Deadeye +25%, and
  every Steady Breath takes 5 s off its cooldown). *Hawk's Hood* and *Bullseye Loop* changed
  to match.

**Windrunner: Skirmish Step** (Q, was Piercing Shot): hop a few steps without breaking
stride, and your next 3 basic attacks leave the string at once for 50% more. They are gusts:
they blow through every enemy in their path. Hop, shoot shoot shoot, hop. *Light Step*
shortens it too.

**Reflective enemies can be broken.** Two ability hits crack and shatter the mirror (a
Windrunner's gusts count), and parrying one shatters it at once. For 6 seconds it reflects
nothing and takes 20% more damage. The ring around it goes dim while it is broken.

**Assassin: rarer, heavier blows.** Shadowstrike's cooldown is 2.5 times longer (10 s) and it
hits 2.4 times harder; Death Lotus 2 times longer (14 s) and 2 times harder (and bleeds
twice as much); Ambush 12 s, and its empowered ability deals 75% more. A kill still brings
them all back at once.

Measured by a bot at level 75 (three packs of 8 knights, and 60 s on one big target):

| | packs cleared | one target (damage per second) |
| --- | --- | --- |
| Sharpshooter | 21.5 s (was 22.0) | 18.8k (was 14.1k) |
| Windrunner | 20.1 s (was 21.0) | 12.4k (was 12.5k) |
| Assassin | 1.9 s (was 4.8) | 22.2k (was 18.1k) |
| Shadowdancer | 22.8 s | 22.5k |

**The rogue's look and moves.**
- Once he picks a subclass, the rogue becomes a hooded ninja in a steel mask with red eye
  slits (a new Tripo model), on every screen, friends' too.
- A new, serious run: low and driven, blades trailing behind him.
- Nightstep, Ambush and Veilstep: a sudden coil, then a long flat lunge with both blades
  swept back.
- Starglass Kunai: a real throw, wind-up and whip.
- Fixed: the Shadowdancer's afterimages were the old hand-built figure and never threw.
  They are now his own model, blades and all, and throw when he does.

**The mage's run** is upright and composed now: a shorter stride, little bounce, her staff
held steady.

### Co-op, tested and tuned (0.41.1)

A host and two friends (warrior, archer, rogue) played through real browser
connections at three network qualities (`test/coop_deep.py`). What changed:

- **A friend's parry counts when they pressed it in time on their own screen.**
  Friends see the world a little late and their button press reaches the host a
  little late. The host now knows each friend's delay (every command says which
  moment that friend's screen was showing) and holds a parryable hit on that
  friend for as long as the delay (up to half a second) before it lands. A parry
  pressed before the hit appeared on their screen still counts, perfect timing
  included. Measured: every parry counted, up to about 0.55 s round trips.
- **Friends' own hero answers at once.** Walking starts on their screen the
  moment they click (it was about 0.2 s on a perfect connection, and 0.3 to 0.6 s
  over the internet), drawn a little ahead of where the host has them until the
  host catches up. The parry stance shows the moment it is pressed.
- **Everyone sees everyone fight.** Friends' attacks, skills, rolls, leaps and
  spins play on their models on every screen, with their skill effects. Before,
  other players only ever walked or stood.
- **The Asker asks everyone.** Its offers reached only whoever landed the hit
  that set them off (the others were counted as refusing). The Herald's lines
  and the Wishlings' threads now show for everyone too.
- **No more mismatched versions.** The room check now includes a fingerprint of
  the game's rules, so a friend with an old tab open is asked to reload instead
  of joining and breaking.

Measured on the host with two friends: about 16 KB/s to each friend in town and
25 KB/s in a fight.

### Act II: the Frozen Court and the Starwell (0.40)

- **The Frozen Court** (from Wren, after Tobin's Survey): the **Herald** stands
  at the heart of Asterfell, still reading the proclamation for your naming day.
  Every few seconds he reaches a new line (you can read them over his head) and
  calls up two shielded guards, never more than four at once; they fall with
  him. Between lines, light rains down on the court. Let him finish.
- **The Starwell** opens on the Waygate after the Herald: a small, quiet chamber
  under the court with nothing in it but the **Asker**, and its own music (the
  naming-day tune on one bell, breaking off every other line).
- **The Asker's offers.** At 75%, 50% and 25% health it stops, cannot be hurt,
  and offers everyone a wish for the rest of the fight (keys 1 to 4, or click):
  - *Power*: 40% more damage.
  - *A shield*: a ward worth 30% of your health.
  - *Speed*: 20% faster movement and attacks.
  - *Nothing*: it presses 8% harder. Saying nothing for ten seconds counts as
    this.
  At 20% it grows from every wish it granted (30% more damage and a shield for
  each), and the refusals stop counting against you. Wanting nothing is harder
  at first and easier at the end. The wishes are gone when it falls.

### Act II begins: Asterfell (0.39)

The story goes on after The Unmade (the plan: `docs/design/act-ii.md`).

- **W.** Wren has one more thing to confess: what she buried under the cairn on
  the frost pass the night she carried you down. Read it.
- **Under the Sand.** The Queen's city is not gone. **Asterfell** opens on the
  Waygate once Wren has told you, from world tier II: a sandstone city held up
  by star-glass that glows gold in the cracks of its streets, houses along two
  rings of roads, spires of glass, warm amber light and its own music ("The
  Naming Day"). It is still celebrating.
- **Tobin's Survey** (from Sister Odile): find his four survey stones in the
  city and learn what he knew.
- **Three new enemies:**
  - *Glassbound*: slow citizens in glass that shatter a moment after they fall
    (step out of the circle).
  - *Court Guards*: shielded; a parry shatters the shield, then a bash and a
    thrust.
  - *Wishlings*: small lights that now and then give a nearby enemy what it
    wants (30% more damage for a few seconds, a gold thread shows who).
- Quests can now ask for one particular sign, or a set of them.

### Real weapons (0.38.1)

- **The Warrior's sword, the Rogue's daggers and the Mage's staff are 3D models
  now** (made with Tripo as props, 30 credits each, about 100 KB each), in place
  of the block weapons: a steel arming sword with a blue-gemmed guard, curved
  daggers with dark leather grips (one in each hand), and a dark wooden staff
  curling round a pale blue crystal. Your weapon glow tints their metal.
- The Archer keeps her bow made in the game, because its string has to follow her
  drawing hand (the generated bow came with its string baked in).
- `tools/models`: props in the roster (`rig: false`, with their own style
  line); `optimize.mjs` takes `TEX=512` for smaller textures.

### Every class has its model; a Warrior combo (0.38)

- **The Rogue and the Mage are rigged 3D characters now** (Tripo, 85 credits
  each): a lean rogue in a charcoal leather jacket with a dagger in each hand,
  and a silver-haired mage in a blue coat with her staff.
  - Rogue: jab and cross stabs that alternate hands (from the animation
    library); our own run, Mercy Stroke and Last Rites (both blades driven
    down together), Fan of Knives (crouched, arms flung wide as he spins),
    Nightstep (a long low lunge) and fall.
  - Mage: our own run, spark cast (the free hand snaps forward), Fire Bolt (a
    two-handed thrust), Starwake, Meteor (staff raised high, then brought down
    as it falls) and fall; Frozen Orb is an overhand throw from the library. Her
    staff stays upright, leaning the way her forearm points.
- **No limb moves as a mirror of another.** Every hero's run gives each arm and
  leg its own reach, timing and a small rhythm of its own, and the head and
  shoulders follow a beat late; the Archer's bow arm answers each release a
  moment after the string is let go. (Enemies meant to look mechanical can
  still move in lockstep.)
- **The Warrior's basic attack is a two-slash combo**: up and across, then down
  and back, flowing into each other; it starts again after a pause.
- **The talent button is easy to spot** (a glowing gold bar at the top of the
  talents screen) and asks for a second click before it spends anything.
- `tools/models`: `common-moves.js` (the shared run and fall), `rogue-moves.js`,
  `mage-moves.js`.

### Talents in one click, a tidier gear screen, a smoother Archer (0.37.2)

- **Spend talent points in one click.** The talents screen has a button that
  spends every free point. If you have played that subclass before, it puts your
  points back exactly as you had them (in the order you spent them), so swapping
  subclasses no longer means clicking every talent again. With no build to go
  on, it fills the deepest open row first and evens out the ranks.
- **Gear screen:** "Scrap everything", "Never scrap" and the help text sit right
  under the bag again; the pouch and Immortal crafting moved below them.
- **Pouch tooltips** match the gear screen's dark tooltips, and say where to find
  more of each keepsake (with the chances).
- **The Archer:** her arms swing from the shoulder with bent elbows as she runs
  (no more marching), and she carries the bow slanting forward. Her drawing hand
  anchors at the outside of her jaw and goes round her head to the quiver, so it
  never passes through her head. When she falls, one knee gives before the other.

### The Archer, with more weight behind her (0.37.1)

- **She shoots from a kneel**: right knee down, left foot planted toward the
  target, so her legs drive every shot. Barrage fires from the kneel too;
  Piercing Shot and Arrow Storm use a wide, low split stance.
- **Her drawing hand no longer passes through her body**: it reaches over her
  shoulder to the quiver, brings the arrow round in front of her chest to the
  bow, and draws back to her chin along the arrow.
- **A more urgent run**: quicker strides, leaning in, knees driving and the free
  arm pumping.
- **A new fall**: her knees give, she pitches forward with her hands out to
  catch herself, the arms fold and she goes down on her front.

### The Archer gets her model (0.37)

- **The Archer is now a rigged 3D character**: a young ranger in green leather
  with a braid and a quiver, made with the Tripo API (125 credits).
- **Her animations are our own**, posed in code rather than taken from a library
  (`tools/models/author.js` and `archer-moves.js`): a light, upright run with
  the bow held low, a full draw-and-loose cycle for every shot (timed so the
  arrow leaves as the game fires it, then she reaches back to her quiver and
  nocks the next one), Piercing Shot (a deep draw that rocks her back a step),
  Barrage (five quick pulls), Arrow Storm (aimed high), a forward roll and a
  fall. Her idle and flinch come from Tripo.
- **A real bow**: its string follows her drawing hand, an arrow sits on it while
  she draws, and it snaps straight on the release. The string glows with your
  weapon glow.
- **Evasive Roll lasts 0.3 seconds instead of 0.18** so the roll can be seen;
  it covers the same distance and you are untouchable for longer.
- Ranged shots no longer flash a sword swipe in front of the Archer and Mage.

### Clearer Cleave (0.36.1)

- Cleave shows one shape, flat on the ground with a bright edge, exactly the
  area it hits. It used to draw a raised copy (which looked shifted) and a
  wider sweep that went past where it actually hits.
- The blade's trail is now a thin, curved swoosh near the Warrior, so it can't
  be mistaken for an area that hits.

### Warrior skills that hit hard (0.36)

- **Every Warrior skill has its own animation now**, made from motion-captured
  sword moves (Quaternius' Universal Animation Library, CC0) moved onto his rig:
  - **Cleave (Q):** a wind-up over the shoulder, a lunging sweep across the
    front and a follow-through, with a split-second freeze as it connects.
  - **Whirlwind (W):** crouched low, blade held out flat, spinning (for the
    whole channel when a Berserker).
  - **Breakthrough (E):** a low lunge that slashes as he arrives, then holds
    the stance before recovering.
  - **Skyfall (R):** the sword comes up overhead in the air and is driven into
    the ground as he lands, with a freeze on impact; he rises from a crouch.
  - **Falling:** he staggers back and collapses.
- **The blade leaves a glowing trail** on every swing and spin.
- **Bigger impacts:** sparks along Cleave's arc, a second shockwave and dust for
  Whirlwind, a bright core and burst for Breakthrough, a wide shockwave and a
  column of light where Skyfall lands, and more screen shake.
- How it was done (`tools/models`): `retarget.js` copies library clips onto a
  Tripo skeleton bone by bone; `add-clips.mjs` writes them into the model. The
  same moves can go on any future Tripo character. The model grew by 55 KB.

### Warrior animation fixes (0.35.1)

- **The sword is held properly.** It sat flat in the hand, so the idle looked
  stiff and the overhead swing read as a sideways sweep. Now it rests lowered
  in front, rises behind the head in the wind-up and comes down at the strike.
  While running it trails back and low instead of flipping with the arms.
- **Smoother stops:** the run eases into the idle over a third of a second.
- **A flinch when hit** while standing (a new animation), on top of the red flash.
- **Whirlwind** spins smoothly for its whole length (it used to turn once per
  damage beat and stop), arms out and blade sweeping, and finishes its turn
  when it ends.
- The Warrior moved to Tripo's larger animation set (the same run); the run
  is centred under him (it sat off to one side) and the file is smaller (630 KB).

### The first real character model (0.35)

The Warrior is now a rigged, animated 3D model made with the Tripo API: idle, a
run cycle, a sword swing timed to every attack, and a fall when knocked out. It
holds the game's own sword (so weapons can still change), keeps the parry guard
and weapon glow, and gets the soft edge light. Friends playing a Warrior in co-op
see it too. The model is loaded when first needed (about 0.85 MB) and the
hand-built one stays if it cannot load, so nothing depends on it.

How models are made (`tools/models`): `roster.json` lists each character's
prompt and animations; the "Make character models" workflow (run by hand, with
the `TRIPO_API_KEY` secret) generates, rigs and animates them through tripo-cli
and saves the results to the `tripo-models` branch; `optimize.mjs` shrinks a
model for the game into `assets/models/`. The Warrior cost 105 credits ($1.05).

### Brighter days (0.34.1)

Each map now has a mood. Haven, the Greenwood, Frostfall Pass and the Sunscar
Dunes are in bright daylight, with a strong sun and a light haze; the Fen,
Ashen Ridge, Warden's Keep and Stormspire Cliffs are at dusk; only Gloomcap
Hollow, Obsidian Maw, the Starfall Sanctum and the Wilds stay dark, lit mostly
by your own light. Vignette and glow follow the mood too.

### A new look for the world (0.34)

Drawing only: the rules, collisions and what co-op sends are unchanged.

- **Painted ground.** Every map's ground is worked out per pixel: large light
  and dark patches, worn dirt, fine grain and small bumps that catch the light.
  The Fen has wet, shiny puddles; Warden's Keep has flagstones; the Dunes have
  ripples; Ashen Ridge, Gloomcap Hollow, Stormspire Cliffs, Obsidian Maw, the
  Sanctum and the Wilds have glowing seams in cracked earth.
- **Moodier light.** Darker sky light tinted by each map, and a warm light you
  carry, so the world is lit around you. Snow and sand get less light, so they
  don't glare.
- **Smoother scenery.** Lumpy, smooth boulders with moss, snow or ash settled
  on top; layered pines, mushroom caps, crystal clusters and cacti; a wall of
  boulders at the edge of each map; timber-framed houses in Haven.
- **Ground cover.** Swaying grass, reeds, ice shards, crystals or little
  glowing mushrooms, and pebbles or rubble, by the thousand, drawn in one go
  each. Attack telegraphs always show through them.
- **Drifting motes:** pollen, embers, snow, spores.
- **Characters** have rounded, smoothly shaded parts and a soft edge light, so
  they read against dark ground.
- **Glow and colour.** On High: bloom on spells, lava and glows, and a colour
  grade with a vignette.
- **Graphics setting** (Menu): Auto, High, Medium or Low. Auto starts on High
  and steps down if the game runs below 45 frames a second. Low turns off
  shadows, grass and glow, and costs about what the old look did. It replaces
  the Shadows switch (shadows off becomes Low).

### Bounty board, Immortal Fragments, Remnant Sigils, The Shattered Wilds (0.33)

- **Bounty board.** A board by the Waygate in Haven holds three jobs fitted to
  where you are: clear 40 enemies on a map, bring down 10 elites, a Storied
  enemy, a world event, a Wishthief, a Remnant or an Echo Rift. Finish one
  anywhere, then hand it in at the board for 6 to 10 Immortal Fragments plus
  shards, Wishdust, gold or a Remnant Sigil (and a 10% chance of an Unwishing
  Glass). Swap a job you do not want for a little gold.
- **Immortal Fragments.** From bounties, Storied enemies (2), Wishthieves (2),
  world events (3), Remnants (4) and, on tier IV and up, the odd elite. 250 of
  them craft an Immortal for the slot you choose on the gear screen, from level
  70; its power fits your subclass like any other. At a steady endgame pace,
  about three hours each.
- **Remnant Sigils.** From Storied enemies (10%), world events (25%) and some
  bounties. While a boss is down, a rune ring marks its altar; press a sigil in
  (G) to call up its Remnant at once, for a boss beaten three times. No more
  waiting on the respawn.
- **The Shattered Wilds.** A map nearly twice the width of any other, reached
  by the Waygate from world tier II. Every enemy type of the late road, world
  events every 45 seconds (60% each time), Wishthieves and the merchant far
  more often, twice the Storied enemies and a few more elites. Two new signs to
  find.

### Subclass Immortals, rarer Immortals, lifesteal budget, Unwishing Glass (0.32)

- **Immortals follow your subclass.** From level 15 every Immortal's effect is
  the one made for the subclass you play (8 subclasses x 5 slots; before that,
  the old class effect). The item keeps its slot and name; switch subclass and
  its effect switches too. A few: Berserker helm *Crown of the Last Breath*
  (last breath every 15 s, with 3 s of Crimson Oath); Bulwark helm *Crown of
  the Iron Answer* (a blocked red attack heals 10% and gives 2 Reckoning);
  Sharpshooter chest *Rangekeeper's Coat* (25% less damage while no enemy is
  within 6 m); Windrunner ring *Storm Sigil* (Barrage +3 arrows); Assassin chest
  *Shroud of Last Rites* (each Clean Kill heals 5%); Shadowdancer weapon
  *Starglass Edge* (Veiled kunai +40%, two from each afterimage); Pyromancer
  chest *Ashen Robe* (4% less damage per burning enemy near you); Frostbinder
  chest *Rimeguard Mantle* (each Shatter restores 30% of the Arcane Ward). Each
  tooltip shows the version for your subclass. A Remnant's own Immortal is the
  same for everyone.
- **Immortals are endgame only.** No more from ordinary drops or the Iron and
  Gilded caches. They come from The Unmade (guaranteed the first time, then 5%
  for its best piece), the Remnants' own Immortals, the Warden's Cache (1%) and
  radiant chests (0.49: 1.5%, 4% on world tier IV and up).
- **Lifesteal budget.** Lifesteal heals at most 15% of your max health a second
  (it holds one second's worth; double during Crimson Oath). Late in the game a
  single hit deals hundreds of times your health, so one Barrage used to heal
  70% of it; now about a fifth. Simulated against The Unmade, a bot that plays
  (parries half the time, walks out of Doom) wins 12 of 16 fights on tier III
  and 9 of 16 on tier V (it won them all before); idle, everyone loses.
- **The pouch and the Unwishing Glass.** Stackable keepsakes go in a pouch
  under the bag, not in a bag slot. An Unwishing Glass (Wishborne panel, T)
  takes back every Wish point you have spent to spend again. From the
  travelling merchant (4 shards, on 40% of his visits), Remnants (15%), the
  Wishthief (10%) and Storied enemies (4%).
- The pause screen's "returning to town ends this run" only shows in Echo Ring
  runs now.

### Unique Remnants, world events, the travelling merchant, ascending Immortals, glows (0.31)

- **Each Remnant fights its own way** (instead of 0.29's shared ring of blows):
  - **Remnant of The Warden: Mirrored Oath.** Every 18 s it calls two Oath
    Shades, copies of itself that fight with its own three-hit combo (parry
    them like it). They fall with it.
  - **Remnant of The Mycelord: Spore Bloom.** Every 14 s two spore pools rise
    near you (never right under you) and grow for 14 s; standing in one hurts.
  - **Remnant of The Unmade: Unwishing.** Every 20 s three wish-stars appear
    around it. Break them inside 10 s: each one left heals it 5% and makes it
    hit 10% harder, for the rest of the fight.
  - Simulated with a bot that plays the mechanic, every subclass wins, in
    about twice the time of the normal boss.
- **Their own Immortals** (20% from each Remnant, any class can wear them):
  *Oathbreaker's Signet* (ring: a perfect parry strikes everything within 6 m
  for 250%), *Sporeheart* (armor: every 4 s, heal 1.5% of max health per enemy
  within 6 m, up to 9%), *The Unwished Crown* (helm: Doom takes half, and
  avoiding one gives 20% more damage for 5 s). And 30% of the time, a weapon
  glow.
- **World events.** After 45 s on a map, and every 90 s after, a 12% chance (0.49: rarer, better paid: 12 Immortal Fragments and a Remnant Sigil half the time) of:
  - **a meteor**: it lands somewhere near (an orange pillar of light and an
    orange minimap dot), a pack crawls out; clear it within 2 minutes for a
    radiant chest in the crater.
  - **a shrine**: step into its ring (a gold pillar) and hold it 60 seconds
    while waves come at you; leave it empty 6 s and it goes dark. Holding it
    gives a radiant chest, 10 Wishdust and 2 shards (not to anyone idle).
- **The travelling merchant.** On 15% of the maps you arrive at (at most once
  every 6 minutes) he sets up for 3 minutes (a brown minimap dot). Walk up and
  press G: two pieces of Epic-or-better mystery gear and 5 Wishdust for gold, a
  Mythic-or-better piece for 2 shards, a set piece for 3. In a party the stock
  is shared.
- **Ascending Immortals** (Gear, Tab): with a duplicate of an Immortal you wear
  (same effect) in your bag, *Ascend* feeds it in: a star, +10% to every stat,
  up to 5 stars.
- **Weapon glows**, chosen on the gear screen and seen by friends in co-op:
  Oathfire, Sporelight and Voidlight (sometimes from each Remnant), Riftfire
  (clear rift tier 10), Thief's Gold (catch 10 Wishthieves), Afterwish (beat The
  Unmade on world tier V).
- **Set bonuses that change how you play** (the 4-piece ones): Bloodbound,
  nothing drops you below 1 health while Whirlwind spins (and it spins 1 s
  longer); Wardstone, a Whirlwind with 5+ Reckoning Breaks everything it hits;
  Farsight, Steady Aim crits pierce; Galeborn, a perfect dodge whips up 3 s of
  Hurricane; Nightcut, after a Clean Kill the next Shadowstrike cuts everything
  within 3 m of its target; Veilweave, trading places with your afterimage
  Veils you and readies Veilstep; Ashen, a burning enemy that dies bursts its
  burn onto everything within 5 m; Rimeheart, each Shatter also Shatters the
  nearest other enemy.

### Rarity names: Ancient above Mythic, Storied enemies (0.30)

- The order is now Common, Uncommon, Rare, Epic, **Mythic**, **Ancient**,
  Immortal. Ancient (orange) sits just below Immortal; set pieces are Ancient,
  so a set competes with Immortal effects for the same slots.
- Each step keeps its strength and drop rates; only the names moved. Old saves
  convert on load: an old Legendary ("Ancient ...") is a Mythic now, an old
  Mythic is Ancient now, and set pieces move up to Ancient, stats and all.
- The named enemies from 0.29 are **Storied** enemies now, so "Rare" only ever
  means the gear rarity.

### Exploration surprises, Remnant bosses, sets and enchanting (0.29)

- **Storied enemies.** About one camp spawn in sixty (never in a rift, at most one
  on a map) is a named, Storied enemy, like *Brand Twice-Promised*: a gold name and a gold
  dot on the minimap, at least two modifiers (never fewer than an elite of its
  tier), five times the health, six times the EXP and gold. It always drops an
  Epic or better (30%: Mythic or better), 3 to 5 Wishdust, and 12% of the
  time a set piece. Farming one map you meet about three every ten minutes.
- **The Wishthief.** 25% of the time a map you arrive on has one hiding (and
  every two minutes there, a 20% chance of another): a glittering little thief
  and a gold dot on the minimap. It bolts when you come within 12 m or hit it,
  running at 90% of your speed, stumbling to catch its breath every 3 seconds,
  and gets away after 25 seconds. Every tenth of its health knocked off spills
  gold; caught, it gives a shard, 5 Wishdust and three pieces of gear (one
  Mythic or better). Simulated, every subclass catches it, in about 5 to 15
  seconds.
- **Remnant bosses.** Once you have beaten a boss three times, each time it
  comes back there is a 25% chance it is its Remnant: 1.8x health, 1.25x damage,
  1.5x rewards, and a new attack every 9 seconds, a ring of falling blows around
  you (Iron Rain, Spore Bloom, Unwishing). It always drops a set piece and 10
  Wishdust.
- **Sets.** One per subclass (Bloodbound, Wardstone, Farsight, Galeborn,
  Nightcut, Veilweave, Ashen, Rimeheart). Set pieces are Ancient items (just below Immortal) of
  their class with a green glow on the ground; two worn give the first bonus,
  four the second (see each piece's tooltip). From Remnants (always), Storied
  enemies (12%) and radiant chests (20%); usually your own subclass's set.
- **Enchanting** (Gear, Tab: *Enchant* on an equipped item). Turn one bonus stat
  into a different one at a fresh roll, for gold and Wishdust. After the first
  enchant only that line can be enchanted again, and each time costs more.
  **Wishdust** comes from Storied enemies, the Wishthief, Remnants and scrapping
  Mythic (1), Ancient (2) or Immortal (4) gear.
- **Fix:** a basic attack that has started now finishes if its target only
  slips a little out of reach (25% plus 1 m), and one that is cancelled refunds
  its cooldown, so a running target can no longer dance on the edge of your
  range and never be hit.

### High stakes: Doom, warriors and mages, rewards for the fight in front of you (0.28)

- **Doom.** A violet circle under your feet that takes a share of your *max*
  health: no armor, parry or block reduces it (not even Iron Answer). Walk out
  or dash through. From tier II every boss casts one now and then (25% / 35% /
  45% / 60% on tiers II to V; The Unmade casts two, the second wherever you
  went). On every tier, a boss Dooms anyone who stands near it for 4 seconds
  without any input, and each one in a row takes 15% more until you touch the
  keys. Rift guardians: 20% plus 2% a rift tier, up to 60%.
- **Away from the keys:** out in the world, after 30 seconds with no input,
  kills give no EXP, gold or loot until you act again.
- **Outgrown bosses** pay 10% less for every level you are above them, down to
  10% (EXP, gold, gear; keys and shards only some of the time). First kills
  always pay in full.
- **Streak:** every tier boss (tier II and up) beaten without being knocked out
  in between adds 10% loot on that tier, up to +50%. Being knocked out ends it.
- **Bosses fight over more ground** now that Doom keeps you moving: patience
  starts draining 22 m from home (was 12) over 8 seconds, hard leash 45 m.
- **Warrior: Momentum.** Cleave and Whirlwind deal 6% more for every enemy hit
  after the first, up to 48% more.
  - **Berserker:** Whirlwind is a 2-second spin you can run with: four beats of
    45% (180% in all), the first interrupts.
  - **Bulwark: Reckoning.** Every parry or block, and every 10% of your health
    lost, is a stack (up to 5); the next Whirlwind deals 25% more per stack.
- **Mage: Arcane Ward.** A barrier worth 15% of your health soaks damage first
  and comes back 5 seconds after you were last hurt.
  - **Pyromancer:** a dying enemy's burn always jumps to the nearest enemy;
    Wildfire adds more.
  - **Frostbinder:** Shatter's shards reach half a metre further per Ice Bolt
    rank (5 m at rank 5).
- Checked in simulation (level 100, Immortal gear, The Unmade, no input at
  all): before, every subclass won on tiers I to III and warriors and archers
  on tier V; now every subclass is knocked out on tiers II to V (only a tier I
  Sharpshooter or Windrunner still wins, killing it in 20 seconds). A bot that
  plays (parries half the time, walks out of Doom) beats it with every
  subclass on tiers III and V, and is almost never hit by Doom.

### Rogue subclasses get their own Q, W and E (0.27)

- **Shadowdancer** (the boss killer, never standing still):
  - **Veilstep** (Q, replaces Mercy Stroke): slip 3 to 5 m toward the cursor,
    untouchable, cutting whatever you pass through, and leave an afterimage.
    For 4 seconds you are **Veiled**: every basic attack you land makes each
    afterimage throw a knife at your target for 50% of it, and Starglass
    Kunai lose their 60% limit on a second hit.
  - **Starglass Kunai** reach 16 m (was 11), fly faster, and seek the enemy
    nearest your cursor; your afterimages' kunai go for the same enemy.
  - **Mirrored Cut** now adds 10% per rank to the afterimages' knives and
    half a second of Veil.
- **Assassin** (the farmer, enemy to enemy):
  - **Clean Kill** (trait): a kill resets Q, W and E (not R).
  - **Shadowstrike** (Q): leap up to 7.5 m to the enemy nearest the cursor;
    60% more from behind, on a stunned or Exposed enemy; double damage below
    30% health (not bosses).
  - **Death Lotus** (W): bleed and Expose everything around you for 4 s:
    +15% damage from you, and every side counts as its back (bosses keep
    their guard: only the 15%).
  - **Ambush** (E): blink behind the enemy nearest the cursor, facing its
    back; the next ability deals 35% more.
- Balance (simulated, level 40 to 100, bosses with 6x health): boss kill
  times are within about 10% of 0.26 for both; Shadowdancer still kills
  bosses about a quarter faster, and the Assassin now farms about 15%
  faster than before (a bot that does not even chase resets).

### After The Unmade: world tiers, elites, Echo Rifts, Wishborne (0.26)

- **0.26.1, smoother co-op:** the host now sends each friend only what changed
  (enemy details and loot items once, then just moves and health), about
  0.8 KB per update instead of 3 to 6 KB. Updates are numbered; if one goes
  missing, the friend asks for a full one. Host and friends must both be on 0.26.1.

- **World tiers.** Beating The Unmade opens tier II; beating it again on your
  highest tier opens the next, up to tier V. Pick the tier at the Waygate in
  Haven (the party leader's tier applies to everyone). From tier II every map
  out in the world is level 100, with tougher enemies and more, better loot:

  | Tier | Name | Enemy health | Enemy damage | EXP | Loot | Elites | Least rarity |
  |---|---|---|---|---|---|---|---|
  | I | The Road | 1x | 1x | 1x | 1x | 3% (maps from level 20) | Common |
  | II | The Unwished | 2.2x | 1.5x | 1.6x | 1.5x | 10%, 1 modifier | Uncommon |
  | III | Hollow Stars | 3.6x | 1.9x | 2.4x | 2x | 14%, 2 modifiers | Rare |
  | IV | The Unmaking | 6x | 2.5x | 3.4x | 2.6x | 18%, 2 modifiers | Epic |
  | V | Afterwish | 9.5x | 3.2x | 4.6x | 3.2x | 22%, 3 modifiers | Epic |

- **Elites:** bigger, a gold frame and a coloured ring, 2.6x health, three
  times the EXP and gold, and always an extra Epic-or-better drop. Their
  modifiers show under the health bar: **Vampiric** (heals when it hits you),
  **Frostbound** (its hits slow you), **Reflective** (a fifth of your basic
  attack damage comes back; abilities are safe), **Swift** (faster, quicker
  windups), **Shielded** (a shield takes damage first; parry one of its
  attacks to shatter it), **Volatile** (bursts a moment after it dies).
- **Echo Rifts** (Waygate in Haven, once The Warden has fallen; 1 shard): a
  random map with about twice the enemies, none of which come back. Clear
  enough of it (elites count three) to call its guardian, then beat it within
  6 minutes: the next rift tier opens, you get your shard back and a pile of
  loot. Each tier has 17% more enemy health and 7.5% more damage than the
  last; enemies are the party leader's level. Out of time, you can still
  finish, but the next tier stays shut. Best rift per subclass is kept in the
  Hall of Echoes. In a party, the leader opens it and everyone goes.
- **Wishborne levels:** past level 100, EXP fills endless Wishborne levels.
  Each is a Wish point for a small bonus with no limit (Talents, T): Might
  +0.6% attack damage, Vigor +0.8% health, Swiftness +0.4% attack speed,
  Focus +0.4 ability haste, Keen Eye +0.3% crit. Never in the Weekly Echo.

### Co-op fixes, trading, waystones, shorter arena runs, boss rework (0.25)

- **Co-op:**
  - Smoother for friends: host updates are played back at an even pace
    (bunched-up updates no longer make things jump), and each glide starts
    from where things are drawn.
  - The host only sees their own drops (and anything dropped for the party).
  - Rewards dropped at your feet (full bag) are yours only. This was how a
    rogue could pick up an archer's weapon.
  - A teammate who fell still gets EXP and their own loot from kills nearby,
    and from a boss anywhere on the map.
  - A beaten world boss stays beaten for its timer even if the party leaves
    and comes back (the timer is saved, so reloading does not reset it
    either). World bosses now return after 1 minute (the final boss: 2).
- **Trading** (in a party): in Gear, press **Trade with <friend>**. Both of
  you put in items (click them in your bag) and gold, and both press Accept;
  any change un-readies both, and everything is checked again at the swap.
  Or **Ctrl-click** a bag item to drop it on the ground for anyone in the
  party (you cannot pick it straight back up).
- **Patience:** an enemy dragged more than 12 m from home loses patience
  (a thin amber bar under its health bar) and after about 5 seconds walks
  home and heals. The bar shows only while it is running out.
- **Waystones:** every map out in the world has one by the entrance (where
  fallen teammates wake up) and one on the far side. Stand on one to jump to
  the other (just you), go back to Haven, or travel on like the Waygate.
- **Arena: shorter, harder runs.** Floors ramp about twice as fast, are
  denser, every enemy type shows up by floor 10, and the break between
  floors is 5 seconds. **Flawless** (nobody hurt): double gold, a potion and
  an augment reroll. **Swift** (under par time): +50% gold.
- **Bosses no longer let you kite them:** from range they **lunge** at you or
  **leap** onto where you stand. **The Unmade**, the final boss, has its own
  bar (title, phase marks) and three phases: **Starfall** (stars fall on you
  and where you are heading) from two thirds health, and **Collapse** (it
  drags you in, then bursts: dash out) from one third. It fights alone in
  the arena, and its ground in Starfall Sanctum is clear of small fry.
- **Combat Power** leans toward damage now (Might^0.85 x Resolve^0.15), so
  damage dealers top it while tanks shine in Resolve.
- **Fix:** the Weekly Echo no longer gives a skill point (and a rank-up
  marker) for beating a boss.
- A new account starts with **no starglass shards**, so new players begin on
  the road; the Echo Ring button appears once you have found a shard.

### New traits and ultimates, Combat Power (0.24)

- **Windrunner** gets a trait, **Tailwind**: after Evasive Roll, for as long as
  its attack speed bonus lasts, every basic attack (Barrage arrows too) deals
  extra damage on hit (30% attack damage + 2 per level) and takes 0.3 s off
  Evasive Roll's cooldown: attack fast, roll often. New R, **Hurricane**
  (cooldown 55 s): 6 seconds of +40% attack speed and Tailwind, every basic
  attack looses 2 more arrows at enemies nearby for 45%, and Evasive Roll is
  ready at once. Capstone is now Eye of the Storm.
- **Sharpshooter** new R, **Deadeye**: for 8 seconds, R fires a shot across
  the whole map at your cursor, up to 3 times. Each stops in the first enemy
  it meets and always crits; the third deals 50% more. Long Watch makes the
  far ones hurt most. The cooldown starts after the last shot.
- **Berserker**, Blood Rage now also gives 15% less damage taken while
  Bloodied; lifesteal stops just below half health so it keeps you Bloodied;
  and once every 30 seconds a killing blow while Bloodied leaves you at
  1 health (Last Breath). New R, **Crimson Oath**: drop to 40% health at once
  with a roar, then for 6 seconds you cannot fall below 1 health and your
  lifesteal is doubled.
- **Bulwark**, **Iron Answer**: your parry also blocks red attacks no one else
  can parry. A blocked red attack does no harm, and its attacker is Broken:
  stunned 1.5 s (bosses take two posture hits) and 20% more damage taken for
  4 s. With Shield Wall it covers friends too. New R, **Hold the Line**: drag
  everything within 8 m to you, stun it for a moment (not bosses) and make it
  fight you for 4 seconds; for 5 seconds you and friends within 8 m take 35%
  less damage.
- **Combat Power** (HUD, gear screen, item tooltips): a number to watch grow
  with levels, gear, talents, a subclass and Immortal effects. It combines
  **Might** (how hard you hit) and **Resolve** (how much you can take); see
  0.25 for the current weighting. Item tooltips show how much
  Combat Power, Might and Resolve change if you wear the item. It is only
  shown: nothing in the game asks for it, and the Weekly Echo boards still
  rank by floor. ("power" on items is now called gear score.)

### Safer saves, Frostbinder rework, treasure chests (0.23)

- **Your progress is much harder to lose.**
  - **One tab saves at a time.** Opening the game in a new tab (say, after an
    update) tells any older tab to stop saving, so an old tab can no longer
    write out-of-date progress over the new one when it is closed or hidden.
    This was the most likely way progress went missing.
  - **Automatic backups** in this browser: when the game starts, every ten
    minutes of play, and before anything deletes or replaces a save. The four
    most recent are kept, plus the backup with the most progress ever. Restore
    one from **Move saves to another browser**; restoring backs up what is
    there first, so it can be undone. If a backup has clearly more progress
    than you have now, the title screen says so.
  - **A double-click never deletes a character:** the second click of "Start
    a new ..." must come a moment after the first.
  - The game asks the browser to keep its storage even when the disk fills up
    (Chrome, Edge, Safari; Firefox would show a pop-up, so it is not asked).
- **Frostbinder rework: Hoarfrost.** Fire Bolt becomes **Ice Bolt**. Ice Bolt,
  Frozen Orb, Starwake's motes and basic attacks build **Hoarfrost**; at 6
  stacks the enemy **Shatters**: heavy damage (grows with Ice Bolt's rank), a
  1 second freeze (0.4 s for heavy enemies; bosses turn **Brittle** and take
  15% more for 4 s), and shards that give 2 Hoarfrost to enemies within 3 m,
  which can chain through a pack. Rimewall's thrown-back shots Shatter what
  they hit, and its melt gives 3 Hoarfrost. The tanky talents are gone (no
  more damage reduction or health): Bitter Cold, Biting Wind, Splintering
  Cold, and Heart of Frostfall now Shatters at 5 stacks.
- **Subclass augments:** Pyre and Inferno (Pyromancer), Hard Frost and
  Avalanche (Frostbinder). Augments for an ability your subclass replaced are
  no longer offered (no Frozen Orb augments for a Pyromancer, no Fireball or
  Ignite for a Frostbinder).
- **Treasure chests** on every map out in the world (not in Haven): 2 or 3
  per map, gold dots on the minimap. Walk over one to open it. Plain chests
  hold gold and a piece of gear; **gilded** ones (about 1 in 4) two better
  pieces and refill your potions; **radiant** ones (about 1 in 70 since 0.49)
  hold 8 to 14 **Immortal Fragments**, a Mythic or Ancient piece and two more
  good ones, two starglass shards, and a 1.5% chance of an **Immortal** (4% on
  world tier IV and up). An opened chest comes back somewhere else on the map after 2.5
  minutes. In a party, the opener gets the gear.
- **Fixes:** burns show as BURNING ×stacks (not "bleeding"), with Hoarfrost,
  Brittle and Frozen shown too; the Weekly Echo no longer shows a talent
  point badge, and T explains that the build is set before the run.

### Weekly Echo, boards and the Hall of Echoes (0.22)

- **Weekly Echo** (the Weekly Echo card at camp): once a week, everyone plays
  the same arena run with the same seed, at a fixed level (30, 60 or 90,
  rotating), with the same Epic gear plus one Immortal in a featured slot. You
  pick a subclass and spend that level's talent and rank points however you
  like. No experience or loot drops during a run, and your character's save is
  never touched. The trial uses the Standard parry window.
- **Score:** the highest floor cleared, then the game time it took (not the
  clock, so a slow computer or a pause does not cost you). Play as often as you
  like; your best run per subclass counts.
- **Boards per subclass,** never one overall ranking, plus a **Champions** view
  with the top three of every subclass side by side. Watch the top three runs
  of any board in the game (press 2 to speed up). Percentiles appear once 20
  people have played a board.
- **Honest scores:** the game records only your commands. The server plays
  the run again from them and only puts it on the board if it reaches the same
  floor at the same moment.
- **Offline first:** without the server (or before you join the boards with a
  display name), runs are kept in this browser and sent later.
- **Hall of Echoes** (camp): your own best arena waves per class and subclass,
  in this browser only.

### Mage rework and a scrap filter (0.21)

- **Mage E is now Starwake:** blink, then loose 3 homing motes of starlight
  at the nearest enemies (a different one each when there are three). They
  cannot be parried or sent back. Cooldown 8 s. New arena augment
  Constellation adds 2 motes.
- **Mage base:** more spell power and a little more move speed.
- **Pyromancer, Everything Burns:** Fire Bolt and basic attacks set enemies
  burning. Burns stack to 5, last 4 s and renew on each new stack; each stack
  burns for 15% spell power + 1.5 per level a second and grows with Fire
  Bolt's rank. **W becomes Smoulder** (2 stacks in an area, and burns on a
  Smouldering enemy deal 50% more for 5 s). **R becomes Cinderfall** (a
  burning star that leaves the ground on fire for 4 s, a stack every half
  second). Talents: Slow Burn (longer, stronger burns), Wildfire (a burning
  enemy's death passes all its stacks to the nearest enemies), Second Sun.
- **Frostbinder, Deep Winter:** no more armor. Enemies you chill or freeze
  deal 20% less damage (Numbing Cold adds more); Frozen Orb hits 40% harder,
  comes back 20% sooner, and its shatter freezes normal enemies. **R becomes
  Rimewall:** a wall of ice across your aim for 5 s that nothing can walk
  through; enemy shots that hit it fly back at them and freeze what they
  hit, and when it melts it shatters, damaging and freezing everything
  beside it. Capstone Heart of Frostfall: a longer wall that stands longer,
  and 10% less damage taken.
- **Never scrap:** under the bag, tick rarities (Rare to Immortal) that
  "Scrap everything that is not an upgrade" must leave alone, however their
  stats compare. Immortal is ticked by default. Shift-click still scraps one
  item on purpose.
- Balance (bot tests, rare gear): final boss in Pyromancer 21 s,
  Shadowdancer 20 s, Sharpshooter 22 s, Frostbinder 25 s. Farming kills over
  three maps: Pyromancer 221, Sharpshooter 222, Assassin 213, Frostbinder
  183, Bulwark 190; unspecced mage 186, archer 191, rogue 192, warrior 181.

### Attack-move, auto-attack switch, Long Watch, new names (0.20)

- **Attack-move: Shift + right-click.** Attacks the enemy nearest you or
  nearest your cursor (choose in the pause menu). If none is in reach, you
  walk to the spot and attack the first enemy you meet on the way.
- **Auto-attack can be switched off** in the pause menu. Then you only attack
  what you click or attack-move onto, and stop when it falls: ready for
  enemies that punish every hit. In co-op the setting goes to the host.
- **Sharpshooter trait, Long Watch:** +4% damage for every metre between you
  and the target past the first 2 (about +30% at normal range, at most +40%),
  with gold damage numbers at long range. Strongest behind a front line.
- **No more League ability names.** Backstab is **Mercy Stroke**, Shadowstep
  **Nightstep**, Tumble **Evasive Roll**, Lunge **Breakthrough**, Undertow
  **The Warden's Call**, Riposte **Counterstroke**, Savagery **Ash Fever**,
  Bloodlust **Red Haze**, Absolute Zero **Heart of Frostfall**.
- The pause menu scrolls on short screens instead of cutting off its top.

### Immortals that fit your class, kunai, new names (0.19)

- **Every Immortal effect now plays to the class wearing it.**

  | Slot | Warrior | Archer | Rogue | Mage |
  | --- | --- | --- | --- | --- |
  | Weapon | **Stormcaller**: Cleave and Whirlwind call lightning on every enemy hit (up to 6) | **Stormstring**: every 4th basic attack calls lightning | **Nightfang**: ability crits deal 40% more and take 1 s off Nightstep | **Wishfall**: every 3rd ability drops a star shard on the cursor |
  | Helm | Crown of the Undying: survive a killing blow at 35%, and your escape (Breakthrough, Evasive Roll, Nightstep, Starwake) is ready at once. Recharges each wave, in Haven, or after 2 minutes | same | same | same |
  | Chest | Aegis of Retribution: parries send a shockwave around you | parries shoot starlight at the nearest enemy | shockwave | starlight |
  | Boots | Slipstream: +move and attack speed after a perfect parry or dodge | same | +move speed, cooldowns run 60% faster | same as Rogue |
  | Ring | The Timekeeper: kills, and every 4% of a boss's health, take 0.5 s off cooldowns | same | same | same |

  Old Stormcaller daggers and staves take their new names automatically.
- **Nightstep empowers your next ability** (35% more within 3 s; the
  ability buttons glow gold) instead of your next basic attack. From Nowhere
  (was Ambush) makes it 100%.
- **Shadowdancer:** the shurikens are now **Starglass Kunai**, which stop in
  the first enemy they hit (cooldown 7 s). Names that matched League kits are
  gone: Living Shadow is **Afterimage**, Shadow Slash is **Mirrored Cut**,
  Marked for Death is **Second Death**, Lord of Shadows is **Crowd of One**,
  Long Shadow is **Slow to Fade**, and the Rogue's R, Death Mark, is now
  **Last Rites**.
- Boss test (level 100, The Unmade, rare gear): Shadowdancer 20 s,
  Sharpshooter 23 s, Assassin 28 s. Farming (three maps): Assassin 213 kills,
  Shadowdancer 199, no subclass 192.

### Shadowdancer rework: the boss killer (0.18)

The Rogue's two subclasses split the work: the **Assassin** chains kills and
farms fastest, the **Shadowdancer** fights from two places at once and kills
bosses fastest (see 0.19 for the current names: afterimages, Starglass Kunai,
Last Rites, Second Death).

### Higher stakes, Frozen Orb, warrior subclasses (0.17)

- **Lifesteal no longer refills you.** It heals in full only from basic
  attacks; ability hits heal a third as much (one Whirlwind into ten enemies
  used to top you up), damage over time heals nothing, and lifesteal above
  **25%** does nothing (the gear screen shows when you are capped). Lifesteal
  on new gear also grows half as fast with item level.
- **Enemies hit harder**: 1.5x instead of 1.3x at your own level, and the
  level gap now grows with the square of the gap: about 1.4x at +5, 2x at +10,
  **3.8x at +20** (two hits from most enemies, one from a heavy attack), and
  at most 5x.
- **Warrior passive, Battle Rhythm**: every enemy Cleave or Whirlwind hits
  takes 0.3 s off the other cooldowns (up to 1.5 s a swing). The warrior also
  moves faster and hits harder (+10 ability haste).
- **Mage W is now Frozen Orb**: a slow orb that drifts to the cursor, cutting
  and chilling everything it passes, then shatters for the big hit, slowing
  and interrupting. Press W again to shatter it early.
- **Subclass traits.** Warrior subclasses now change the class the moment you
  pick them:
  - **Berserker, Blood Rage**: below half health you are *Bloodied* (+15%
    damage, +20% attack speed; the health bar burns red, with a mark at
    half). Cleave and Whirlwind cost 4% of your maximum health (never below
    10%), so you can choose to drop into it, then stay there. Red Thirst now
    gives lifesteal only while Bloodied; Reckless adds attack speed too.
  - **Bulwark, The Warden's Call**: Whirlwind drags enemies to you, stuns normal ones
    for a moment and taunts everything it hits for 3 s. New talents: Gravity
    Well (wider, longer stun, drags heavy enemies too), Shield Wall (your
    parry also catches hits aimed at friends within 3 to 5 m, plus riposte)
    and Bastion (a perfect parry heals nearby friends too). Points in the old
    Counterstroke and Mirror Guard talents move over by themselves.
- **Ctrl + Q/W/E/R ranks up an ability**, as in League (Shift still works).
  Chrome closes the tab on Ctrl+W and pages cannot stop that, so leaving the
  page mid-game now asks first.

### Difficulty and the level gap (0.10)

- Every enemy hits 30% harder than before (`ENEMY_DMG`).
- **Level gap, like MapleStory.** An enemy above your level hits +7% harder
  per level (up to 2.5x) and takes 5% less from you per level (down to 20%).
  One below you hits 4% softer per level (down to 40%) and takes 2% more (up
  to +30%). Enemy levels are shown by their health bars: white is your level,
  green below, orange 2+ above, red 5+, a skull 10+. All numbers are the
  `GAP_` settings in `src/config.js`.
- **Crit overflow.** Crit chance over 100% is not wasted: each extra 1% adds
  1% crit damage. The gear screen shows both.
- **Class buffs.** Warrior, Archer and Mage hit harder (Warrior also swings
  faster and has a little more health) to close the gap on the Rogue.

### Story, people and quests (added in 0.9)

The game now has a backstory, and it is not a happy one. It is never told in
one piece: you put it together from **23 signs, notes and carvings** (two on
every map) and from what four people in Haven say when they give you work.
No spoilers here; the whole thing is written out at the top of
`src/sim/story.js` if you want to read or change it.

- **Close windows with a right-click** anywhere outside them (a near-miss just
  beside the window does nothing). The browser's own right-click menu never
  opens over the game.
- **Talk and read with a right-click** on a person or a sign: your hero walks
  over and opens it (or press G when you are next to one). Over people's heads,
  a gold `!` means a quest to take, a grey `?` a quest you are still on, and a
  green book a quest ready to hand in. In a conversation, G or Enter hands in a
  finished quest or accepts the next one, and the number keys pick a quest.
  Unread signs are marked on the map and minimap.
- **Gear icons match your class**: bows, daggers and staves, hoods, masks and
  wizard hats, and so on.
- **Elder Wren** gives the main story, ten quests from the first step outside
  to The Unmade. **Bram** the smith, **Sister Odile** and **Pip** have side
  quests tied to the map you are on; each of them lost someone up the mountain.
- **Rewards** are sized to the quest's level: EXP (most side quests pay about
  a level's worth), gold, scrap, keys, skill points and a piece of gear of a
  stated rarity. The story quests for the three bosses pay Mythic, Ancient
  and Immortal gear.
- **J opens the journal:** quests in hand, and every sign you have read.
- Quests you are on are listed under the minimap.

Adding a quest or a sign is one entry in `QUESTS` or `SIGNS` in
`src/sim/story.js`. Goals can be "kill n (of an enemy / on a map / a boss)",
"reach a map", "read n signs" or "clear wave n in the Echo Ring".

### Boss rewards (reworked in 0.9)

A boss out in the world now pays for the time it takes:

| Boss | Gear dropped | Best piece | Keys | First kill |
| --- | --- | --- | --- | --- |
| The Warden (40) | 3, Rare or better | Epic+, 12% Ancient or better | 1 | guaranteed Mythic |
| The Mycelord (70) | 4, Epic or better | Mythic+, 38% Ancient or better | 2 | guaranteed Ancient |
| The Unmade (100) | 6, Epic or better | Mythic+, 15% Immortal | 3 | guaranteed Immortal |

They also drop six times a normal enemy's gold for their level, two and a half
times the EXP, arena tickets, and two skill points the first time. The numbers
are `BOSS_LOOT` in `src/sim/story.js` and `BOSS_GOLD` / `BOSS_EXP` in
`src/config.js`.

### Subclasses and talents (added in 0.9)

At level 20 (Elder Wren's *A Path of Your Own* sends you to your class's instructor by the well), or with **T**, choose a subclass for your class:

| Class | Subclass | Plays like |
| --- | --- | --- |
| Warrior | **Berserker** | Bloodied below half health (more damage and attack speed), Cleave and Whirlwind cost health, a Cleave that resets on kills |
| Warrior | **Bulwark** | Whirlwind drags, stuns and taunts; parries that cover friends; heals the party on perfect parries |
| Archer | **Sharpshooter** | Longer attack range, crit chance and crit damage, a harder Piercing Shot that marks targets |
| Archer | **Windrunner** | Move and attack speed, a bigger Barrage, a longer and faster Evasive Roll flurry, longer Arrow Storm |
| Rogue | **Assassin** | Farming: crits, brutal Mercy Strokes, Last Rites that resets on a kill |
| Rogue | **Shadowdancer** | Boss killer: afterimages to trade places with, Starglass Kunai thrown from every afterimage, Last Rites that makes the target die twice |
| Mage | **Pyromancer** | Stacking burns, Smoulder to make them bite harder, Cinderfall that leaves the ground on fire |
| Mage | **Frostbinder** | Chilled enemies hit softer, Frozen Orb freezes, Rimewall blocks enemies and throws their shots back |

From level 16 you earn a talent point every 4 levels: 22 by level 100, which
is exactly one full tree. Each tree has three rows: three small stat talents
(5 ranks), two that change an ability (3 ranks, open after 5 points) and one
capstone (opens after 12). You can forget your path and choose again for gold.

Balance: a tree is tuned to be worth roughly a fifth to a half more killing
speed, with the tougher trees at the low end of that and paying the rest in
survival. `npm test` has a bot farm the same map with no tree and with each
full tree, and fails if a tree makes it slower or more than twice as fast.
The trees are in `src/sim/talents.js`; like augments, a talent only changes
numbers in `mods`.

### Music (added in 0.7, six more in 0.8)

Twelve original themes, one per place, written for this game and synthesised in
the browser like the sound effects, so there are still no audio files:

| Where | Theme | Feel |
| --- | --- | --- |
| Haven, title screen, arena town | Hearth of Haven | Warm, unhurried; flute over harp |
| Greenwood Trail | The Road Out | Bright travelling march; brass and snare |
| Spitter Fen | Still Water | Slow and uneasy; oboe over harp |
| Ashen Ridge | Cinder March | Tense and driving; brass and timpani |
| Warden's Keep, The Warden in the arena | The Warden Waits | Heavy and solemn; organ and low brass |
| Frostfall Pass | Snowblind | Sparse and cold; flute over bells |
| Sunscar Dunes | Sunscar | Caravan tune over hand drums; oboe |
| Gloomcap Hollow | Gloomcap Lullaby | A music box in the dark; bells and organ |
| Stormspire Cliffs, The Unmade in the arena | Thunderhead | Fast and stormy; brass and racing harp |
| Obsidian Maw, The Mycelord in the arena | Black Glass | Slow and heavy; oboe, organ, timpani |
| Starfall Sanctum | Where Stars Fall | Wide and strange; flute over bell arpeggios |
| Arena | Steel on Steel | Fast battle theme |

Music volume is in the pause menu; M mutes everything. Each song is a melody
and a chord per bar in `src/music/songs.js`, with a `style` that picks the
instruments and rhythm. Change the notes, or add a song and point a map at it
in `MAP_SONG`. The instruments themselves are in `src/music/player.js`.

### Classes (added in 0.4)

Pick a class on the title screen. Each class is one character with its own
level, gear, ability ranks and save, used in both exploration and the arena
(merged in 0.5; older arena and explorer saves are folded together on first
load). Gold and arena tickets are shared by every class. Everyone can parry.

| Class | Plays like | Q | W | E | R |
| --- | --- | --- | --- | --- | --- |
| Warrior | Melee, the toughest; every enemy Cleave or Whirlwind hits takes time off the other cooldowns | Cleave | Whirlwind | Breakthrough | Skyfall |
| Archer | Ranged basic attacks; every third gets +100% crit chance, the overflow becoming crit damage | Piercing Shot | Barrage (5 arrows that count as basic attacks) | Evasive Roll (then +50% attack speed for 4 s) | Arrow Storm |
| Rogue | Fast melee burst; Mercy Stroke hits 60% harder from behind or on a stunned enemy | Mercy Stroke | Fan of Knives | Nightstep (next ability +35%) | Last Rites |
| Mage | Weak basics, strong ranged spells, +25 ability haste | Fire Bolt | Frozen Orb (recast to shatter early) | Starwake (blink + 3 homing motes) | Meteor |

Changes in 0.5:

- **Class weapons.** Swords, bows, daggers and staves. Only their class can
  equip them, and every weapon that drops is for the class you are playing.
  Each type always carries its signature stat (bows attack speed, daggers
  crit, staves ability haste, swords attack speed). Staves give Spell Power,
  which powers the Mage the way Attack Damage powers the others.
- **Class augments.** Archer, Rogue and Mage each have seven hand-written
  augments that change how an ability behaves (Twin Bolt, Chain Kill, Endless
  Rain ...), on top of the plain damage and cooldown ones.
- **No endless kiting.** A melee enemy that is close but cannot catch you
  speeds up after 3 seconds, to nearly double speed. It resets when it attacks.
- **Arena scales up.** If your level is ahead of the arena wave (because you
  levelled in exploration), arena enemies are stronger, and pay more EXP and
  gold. It never makes them weaker.

Classes live in `src/sim/classes.js`. An ability is a `type` (cone, nova, dash,
leap, line, bolt, strike, zone, meteor, orb, barrage) plus numbers, so a new ability or a
whole new class is mostly data. The Warrior has hand-written augments; the
other classes get a generated set (more damage and shorter cooldown per
ability) plus the shared parry and hero augments.

### The loop (added in 0.2)

- **Perfect parry** slows every enemy and enemy projectile to 30% speed for
  1.2 seconds. You keep full speed.
- **Perfect dodge**: Breakthrough through an attack and its cooldown drops to half a
  second. Breakthrough's base cooldown is 9 seconds, so dodging well is what makes it
  frequent.
- **Ability ranks**: one skill point per level and per boss. Each rank is +15%
  damage and 5% less cooldown, up to rank 5.
- **Augments**: after every odd wave and every boss, pick one of three. They
  change an ability (Cleave resets on kill, Whirlwind pulls enemies in, Skyfall
  erupts twice ...) and last until the run ends. One free reroll per run.
- **Gear**: seven rarities. At the same item level and slot, a higher rarity
  is never worse in any stat. Mythic and Immortal sit above Legendary; every
  Immortal item carries a special effect. No item has a negative stat.
- **Town**: Continue takes you there. Arena gate (start from any checkpoint
  you have reached), blacksmith (upgrade equipped gear with scrap and gold),
  cache vault (loot caches with their odds shown), trainer (ability ranks and
  extra skill points for gold).

## Play online

The game is published with GitHub Pages: every push to `main` runs the tests,
builds the game and puts it live (see `.github/workflows/pages.yml`). Share
the link and friends play in their browser with nothing to download. Saves
belong to the site's address, so use **Move saves to another browser** to bring
progress from a downloaded copy.

## Weekly Echo server

The boards run on a small Cloudflare Worker with a D1 database, in `server/`.
`.github/workflows/trial-api.yml` deploys it whenever the server or the game
rules change, so the server always replays runs with the same rules as the
live game. Until it is set up, the game simply keeps runs in the browser.

**API:** `GET /trial/current`, `POST /players`, `POST /players/rename`,
`POST /runs`, `GET /boards/:week/:spec?me=`, `GET /champions/:week`,
`GET /runs/:id/replay`. Players get a random secret token when they join;
only its hash is stored. Only a display name is kept, no email or account.

**Spending safety.** Replaying runs is the only real cost, and it is capped:

- A run is replayed at most once, and only when it beats that player's best.
- 20 runs an hour per player; 5 new names an hour per network address.
- A daily budget (`CHECKS_PER_DAY`, `TICKS_PER_DAY` in `server/wrangler.toml`)
  keeps CPU inside the 30 million CPU milliseconds the Workers Paid plan
  includes. Runs over the budget are not lost: they wait as "pending" and the
  hourly scheduled job checks them once the next day's budget opens.
- Old recordings are pruned after four weeks (the top 10 of each board stay).

**Test it:** `npm test` includes `test/server.test.mjs`, which runs the server
against SQLite in Node. `node test/determinism.mjs` plays the same runs in
Chromium, Firefox and WebKit and compares them with Node (the
`determinism.yml` workflow does this on every rules change).

## Server world

An always-on place to play with friends, run on a small server you rent instead of one player's
browser (0.55). It stays open with nobody hosting: friends join any time with a passcode, meet in
Haven (shared by everyone, with chat), and (1.87) on the roads too: everyone on the same map and World Tier
shares it, up to 8 to a channel, and parties can be on different maps at once. Bosses' rooms, rifts, delves, the Deep
and Nightmare take just your party. Each
player's progress still saves in their own browser, as in a host's room. In the game: Play with
friends → Server world. **Enter** chats, **O** shows who is on (invite, accept, go to a party member).

**Setting it up (once, about 15 minutes):**

1. Rent a small Linux server in **Singapore** (for the lowest ping): for example DigitalOcean
   ("Basic" droplet, Ubuntu 24.04, 1 GB) or Vultr ("Cloud Compute", 1 GB). About US$5 a month.
   Choose SSH-key login when it asks.
2. In your domain's DNS (stunnedgames.net), add an **A record**: name `play`, value = the server's
   IP address. If your DNS is on Cloudflare, leave it **grey (DNS only)** for now.
3. Log in to the server (`ssh root@<its IP>`) and run:
   `curl -fsSL https://raw.githubusercontent.com/STUNNED9933/afterwish/main/game-server/deploy/setup.sh | bash -s -- play.stunnedgames.net`
   It asks for the passcode your friends will type. Then `https://play.stunnedgames.net/health`
   should show `"open":true`.
4. **DDoS protection (recommended, free):** put Cloudflare's proxy in front, so nobody sees the
   server's real address: in Cloudflare, switch the `play` record to **orange (Proxied)**, and set
   SSL/TLS to **Full (strict)**. WebSockets pass through; ping barely changes (Cloudflare is in Singapore).
5. **Automatic updates:** in GitHub → the repo → Settings → Secrets and variables → Actions, add
   `VPS_HOST` (the server's IP) and `VPS_SSH_KEY` (a private key whose public half is in the
   server's `~/.ssh/authorized_keys`). After that, every change to the game rules updates the server
   (players get their save and a "restarting" message, and rejoin a few seconds later).

**Change the passcode:** on the server, edit `/etc/afterwish.env`, then `systemctl restart afterwish`.
**Is it running?** `systemctl status afterwish`, or open `/health`.

Safety: only people with the passcode get in; each address may open 4 connections; messages are
size- and rate-limited (a flood closes the connection); the game runs as its own locked-down user;
the firewall opens only SSH and the web. Measured: 24 players across 17 map copies use about 3 ms of
each 16.7 ms step on one core, so a 1 GB server has plenty of room.

## Share it with friends

Two options, neither of which triggers a virus warning:

1. Send them the two files in `dist/` (`index.html` and `game.js`, keep them
   together in one folder). They double-click `index.html`.
2. Put the `dist/` folder on any static web host (GitHub Pages and itch.io are
   both free) and send the link.

Saves live in each player's own browser.

## Change the game

You need [Node.js](https://nodejs.org) 22 or newer (the server tests use its built-in SQLite).

```
npm install       # once
npm run build     # rebuild dist/ after editing anything in src/
npm run watch     # or: rebuild automatically on every save
npm test          # bots play the game with no graphics and check the rules
npm run check     # only the three contract checks (about half a minute; part of npm test)
```

When a bug gets past the checks, the first step is a check that would have caught it (a line in
`test/contract`, or a case in `test/sim.test.mjs`), then the fix. A gap that is accepted for now goes in
`test/contract/known.json` with its reason, and the check says when it can come off the list.

Where things are:

```
src/
  config.js         parry windows, cooldowns, wave pacing: start here to tune
  sim/              the game rules. No graphics or input in here
    world.js        player, enemies, parry, projectiles, loot, waves
    defs.js         abilities, enemy types and their attacks, wave recipes
    classes.js      the four playable classes and their Q W E R kits
    maps.js         exploration maps: enemies, portals, and everything solid
    story.js        the backstory, people, signs, quests and boss rewards
    talents.js      subclasses and their talent trees
  net/
    room.js         hosting and joining rooms by code (PeerJS)
    sync.js         the snapshots the host sends and the friends apply
    augments.js     the augments you pick during a run
    items.js        gear slots, rarities, stat rolls, upgrades, loot caches
    rng.js          seeded random numbers
  render/
    renderer.js     Three.js scene, camera, telegraphs, particles
    models.js       characters built from boxes and cones
  ui/               HUD, gear drawer, town
  input.js          mouse + keyboard -> commands
  audio.js          synthesised sound effects
  music/            the soundtrack: songs.js (the notes) and player.js (the instruments)
  save.js           localStorage save
  main.js           wires it all together, main loop
test/
  sim.test.mjs      headless bot playtest
  balance.mjs       report: a bot farms every map at the right level
  contract/         checks that cover new content by themselves (1.31.4)
    kits.test.mjs           every skill of every class, subclass and form does something
    soak.test.mjs           random-input bots on every map; the door every command passes
    presentation.test.mjs   every effect, event, model and icon has its client side
    known.json              gaps accepted for now, each with its reason
    journey.mjs             a hero played from level 1 by the quest trail alone:  node test/contract/journey.mjs rogue corsair 2
    kits.mjs, replay.mjs    look at one skill, or replay one soak seed:  node test/contract/kits.mjs corsair
tools/playtest/     browser bots (nightly): every menu (main_menus.py), every skill (skills.py)
```

Easy first edits:

- Parry feel: `PARRY_PRESETS` in `src/config.js`.
- A new enemy: add an entry to `ENEMIES` in `src/sim/defs.js`. Give it
  `model` (one of the five body shapes) and `look` (size and colours), or
  build a new shape in `src/render/models.js`. Then put it in a map's
  `roster` and in `buildWave`.
- How fast you level and how hard enemies get: `EXP_PACE` in
  `src/config.js`, `enemyScale` and `expToNext` in `src/sim/defs.js`.
  `node test/balance.mjs mage` prints how a bot of each class fares in every map.
- Ability numbers: `ABILITIES` in `src/sim/defs.js`.
- A new augment: add an entry to `AUGMENTS` in `src/sim/augments.js`.
- Drop odds, cache odds and prices: `RARITIES` and `CACHES` in `src/sim/items.js`.

## How it is built, and the road to multiplayer

The simulation (`src/sim/`) is separate from everything you see and press:

```
input.js --commands--> World.step(1/60) --events--> renderer, HUD, audio
```

- The player never changes the world directly. Input becomes commands such as
  `{ type: 'move', x, z }` or `{ type: 'parry' }`.
- The world advances in fixed 1/60 s steps and uses a seeded random number
  generator, so the same seed and commands always give the same result
  (`npm test` checks this).
- The world has no dependency on the browser. It runs under Node as it is.

That is the shape multiplayer needs. The likely path:

1. Turn `player` into a list of players, each with an id on its commands.
2. Run `World` on a small Node server with WebSockets. Clients send commands
   and receive state snapshots.
3. Keep running the local world for instant response (client prediction) and
   correct it from the server. Parry timing should be judged on the client
   that parried and then confirmed by the server, so lag does not eat parries.

## Ideas for next steps

- Real art and animation in place of the shape-built characters.
- More heroes with their own QWER kits.
- A walkable 3D town in place of the menu screen.
- Enemy variety: shielded enemies, feints (a delayed swing to bait early parries).
- New body shapes for the 0.8 enemies, which are recoloured versions of the first five.
- A third row of story: more side quests, and people who move or react as the story goes on.
- Quests in the field (an injured scout on a map, an escort), and daily bounties.
- Multiplayer: party members on different maps, trading, the arena in co-op, and a server that owns characters (so saves cannot be edited to cheat).
- Things to do in Haven (the town buildings are still scenery).
