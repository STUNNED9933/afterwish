# What a new class needs: animations and effects

Ko Ko, 20 Dec 2026: "keep a list of what animations are need for when we make new classes including their collection
spawn animation". This is that list. Each item names where the current classes keep theirs, so a new class can copy
the pattern. Tick each one off when a class is made.

## 1. The hero model (`assets/models/<class>_p.glb`)

A rigged `.glb` on the shared 41-bone skeleton (same bone names, so gear and the poses bind by name), compressed
(meshopt, WebP textures), credited in `ASSETS.md`. The current models carry 40 clips. A new one needs at least these:

| Group | Clips (as named in `warrior_p.glb`) | Used for |
|---|---|---|
| Core | `idle`, `run`, `gait_Walk`, `hit`, `death`, `attack` | standing, moving, being struck, falling, the basic attack |
| Combat | three basic-attack swings (`ual2_Sword_Regular_A/B/C` or the class's own), a dash (`ual2_Sword_Dash_RM`), a block or guard (`ual2_Sword_Block`), and one per skill shape the class uses: cleave, lunge, spin, smash, two slashes (`ual_Cleave`, `ual_Lunge`, `ual_Spin`, `ual_Smash`, `ual_SlashA`, `ual_SlashB`) | Q's string, skills by type (`render/rigged.js`, `render/poses.js`) |
| Jump | `ual_Jump_Start`, `ual_Jump_Loop`, `ual_Jump_Land` | leaps (Demon Leap, Skyfall), knock-ups |
| Getting up | `ual_LayToIdle` | after a knock-down, after death |
| Idles | `idl_Idle_Loop`, a weapon idle (`idl_Sword_Idle` or the class's own), `idl_Spell_Simple_Idle_Loop` | the town, the character screen |
| Social | `ual_Dance_Loop`, `ual_Sitting_Enter` / `_Idle_Loop` / `_Exit`, `ual_Yes`, `ual_Idle_No_Loop`, `bow`, `greet_02`, `sob`, `swagger`, `clap`, `laugh_01`, `idl_Idle_FoldArms_Loop` | emotes (Shift+X), sitting at a bench |

Check each in game on the real model (run, every attack, jump) before calling it done.

## 2. Effects, per class and per subclass (all drawn in code: `render/skillfx.js`, `render/vfx.js`)

For the class and each of its three subclasses:

- **Every skill's cast and hit** (`skillfx.js`, keyed by the skill's `fx` / `fx2`), in the subclass's colours.
- **Its form or ultimate** (`render/forms` looks, `sim/forms.js` kit): the transformation, and each form skill's own
  effect (the Berserker's Inferno is a following firestorm: `vfx.js firestorm`).
- **Its chain reactions and follow-ups** (`renderer.chainFx`, one look per subclass: cracks, ice, ink, sigils...).
- **Its skill pair** (`sim/pairs.js` colour, drawn by `chainFx` big, and the mark ring round a marked enemy).
- **Its signature skills' moments** (`render/sigfx.js`).
- **Its colour** in `PAIRS` (pairs.js), `TONE` (renderer `chainFx`) and the hero's glow.

## 3. Its collection (`sim/troves.js`, `render/trovefx.js`, `render/spawnfx.js`)

Every subclass has a collection with its own theme and way of winning (see `docs/design/collections.md`). Each needs:

- **The arrival** (the 'coming' moment): an entry in `ARRIVALS` in `render/spawnfx.js`: its colours, its summoning
  circle (`stars5`, `stars8`, `starring`, `twirl`, `twirl2`: Kenney's Particle Pack, CC0), what gathers in the circle
  (`embers`, `motes`, `petals`, `wind`, `leaves`, `smoke`, `falling`, `coins`, `coldflame`, `snow`, `runes`) and what
  bursts as it comes (`cracks`, `dome`, `slashes`, `gust`, `roots`, `ink`, `powder`, `kindle`, `ice`, `sigil`). A new
  subclass should get a new gather and land of its own, not reuse another's pair.
- **The meeting in the world** (`trovefx.js`): whatever the way of winning shows (a pillar over the foe, rings to fly
  through, a brazier, a seed, an X to dig...).
- **The find** (`renderer.wyrmCheer` in its rarity's colour, the fanfare for a first).
- **Its icons**: the eight things' pictures (`ui/itemicons.js` or painted art) and the collection's window.

What each current subclass's arrival is:

| Subclass | Collection | Arrival |
|---|---|---|
| Berserker | The Trophy Wall | a Challenger beast tears up out of cracked ground |
| Bulwark | The Crest Hall | a herald knight descends in a dome of gold light |
| Samurai | The Duel Scrolls | petals whirl, and the master is there between two cuts |
| Sharpshooter | The Roost | the wyrm's own: a closing ring, then it lands (`renderer.wyrmOmen`, `wyrmLand`) |
| Windrunner | The Sky Feathers | a cyclone gathers and the gust of rings is loosed |
| Grovekeeper | The Seed Satchel | leaves spiral in and roots break the ground round the seed |
| Assassin | The Quiet Ledger | smoke pools and the mark steps out of it |
| Shadowdancer | The Starglass Case | starglass falls like sparks into a pool of shadow |
| Corsair | The Doubloon Chest | gold glints gather and a powder flash marks the spot |
| Pyromancer | The Lamplight Shelf | a cold blue flame rises, then catches warm |
| Frostbinder | The Glacier Blades | snow spins in and ice bursts up round the blade |
| Ley Mage | The Ley Stones | the ley lines draw a circle and a sigil flares |

## 4. Elsewhere

- **The character screen** (`render/charstage.js`): the class's pose there and its turn-to-camera.
- **The Trophy Wall and other collection windows**: the eight items' pictures, and the window's own art.
- **Job advancement** (`render/job3fx.js`): the 2nd, 3rd and 4th job's moment, in the subclass's colours.
- **Sounds** (`src/audio.js`): every skill's cast and hit, the form, the pair (shared: `sfx.hit`, a bell), the
  collection's arrival (shared: breath and a ping) and the find (fanfare).

## Where free effects can come from

Downloads only if CC0 or CC-BY, credited in `ASSETS.md` and the Credits (`src/ui/credits.js`). Used so far: Kenney's
Particle Pack (CC0, 80 sprites: circles, twirls, flares, sparks, smoke, slashes; https://kenney.nl/assets/particle-pack).
Worth a look for a new class: the rest of that pack (`slash_*`, `trace_*`, `spark_*`, `smoke_*`, `scorch_*`), and
OpenGameArt's CC0 effect sheets (check each page's licence before using one).
