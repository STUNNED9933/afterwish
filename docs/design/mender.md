# The Mender: a fifth class, with three paths

Ko Ko, 26 December 2026: "please add the heal class with their 3 sub classes. they should be unique and fun to play, even solo."
Status: the class to level 29 is built and closed (`sim/mender.js`, `render/menderfx.js`, `render/bellstaff.js`, `test/mender.test.mjs`): no save or server knows it until `openMender()` runs.
A look at it: `AW_MENDER=1 npm run build`. The three paths are a design. The names and looks wait for his word; the art too (at the end).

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

### 1. Bellringer: the beat (area, timing)

*A bell you could stand inside, and a fight that keeps time with it.*

**The Toll.** Every 2.4 s a ring of sound runs out from her, 9 m in 0.8 s. A skill pressed while the ring is on its way
is **on the beat**: half as hard again, and it mends. Four on the beat without a miss and the next Toll is a **Great
Toll** (everything it crosses is stunned a moment and struck hard). A press off the beat is an ordinary press: nothing is
lost but the count. The ring is large, bright and heard, and the window is a third of the time, so it asks for a feel,
not for reflexes. Lag does not matter: the beat is judged where the key is pressed (as a parry is).

- Q **Carillon**: three rings, the third a cross of four bells.
- W **Undertone**: a low note under the cursor; enemies in it are slowed, and it hums louder with each Toll that crosses it.
- E **Upbeat**: a step that brings the next Toll at once. (So a good player sets the beat, and does not only wait for it.)
- R **Swing the Bell**: hold and turn with the great bell on its chain; let go on the beat to throw it 10 m.
- D **Echo Chamber**: a dome for 6 s in which every Toll comes back from the wall, inwards.
- F **Hush**: one second of silence: enemies near cannot act, and the next skill counts as four on the beat.
- T **Angelus**: becomes the Belfry for 12 s: the Toll comes every 1.2 s.

### 2. Soulstitcher: the thread (control, setups)

*She sews. What is sewn together falls together.*

**Stitches.** Her skills leave threads. Up to six enemies can be sewn to one another: a quarter of what one takes, each
other sewn one takes too. A thread to a friend carries a quarter of her mends to them wherever they are.

- Q **Needlework**: the needle flies through up to three enemies and sews them; the third throw goes through six.
- W **Pull Tight**: every sewn enemy is yanked to the middle of them all. (Bosses are not moved: the others are, to them.)
- E **Slip Stitch**: she slides along her own thread to whoever is at its end, friend or enemy.
- R **Cat's Cradle**: four pins around the cursor, and a web between them that enemies cannot cross; press again to close it.
- D **Backstitch**: the last three seconds of blows on a sewn enemy land again, at a third.
- F **Patchwork**: she cuts a thread: its enemies bleed light, and what it held comes to her and the nearest friend as a shield.
- T **The Great Loom**: becomes the Weaver for 12 s: every blow sews, and there is no limit of six.

### 3. Dawnwing: the dive (melee, the fastest of all)

*Wings of light, and a spear of it. Wherever it is worst, she has just landed.*

**The Trail.** Every dive leaves a road of light for 4 s: enemies on it burn, friends on it mend and run faster. Crossing
her own trail readies her next dive. So she draws the fight: a good player's floor is a star of light with the enemies in
the middle.

- Q **Dawn Lance**: two thrusts and a dive through the target. The dive leaves a trail.
- W **Alight**: up, unreachable for half a second, and down on the cursor with a ring.
- E **Wingbeat**: 8 m in any direction, twice before it rests.
- R **Rescue**: to a friend, she carries them 6 m out and shields them; alone, or aimed at an enemy, she carries *it* and drops it on the others.
- D **Sunwheel**: her wings turn round her as she moves; it lasts while she keeps crossing trails (up to 6 s).
- F **Lark's Rise**: every trail on the ground lifts at once and strikes upward; the more there are, the harder.
- T **First Light**: becomes the Morning for 12 s: she flies, dives have no rest, and trails last twice as long.

## Order of work

1. The class to level 29 behind a switch (`CONFIG.MENDER`), Grace, party mends, tests. Not seen by players.
2. One path to 200 (the Dawnwing: the clearest alone), the ledger fitted, every table that names a path. Then the other two.
3. Instructor and quests, tutorial (Grace first), sounds, weapon model, pictures, films, Find your main, wiki.
4. Released together, with its own Burning.

Every table a path must be in: `talents`, `forms`, `jobs`, `jobs3`, `skillbook`, `enlight`, `fifth`, `classskills`,
`pathkit`, `rkeys`, `weave`, `qstring`, `casttime`, `follows`, `chains`, `pairs`, `evolve`, `rotation`, `ledger`,
`balance`, `mend`, `links`, `apstats`, `mana`, `gear`, `eternal`, `liberate`, `titles`, `troves`, `codex`, `opening`,
`story`, `augments`; and in `src/render`: `rigged`, `stances`, `skillfx`, `rkeyfx`, `fifthfx`, `job3fx`, `hitfx`; in
`src/ui`: `chars`, `pathentry`, `findmain`, `skillshort`, `itemicons`, `realm`, `tutorials`. A test that walks SPECS and
fails on any table without the path comes first.

## The art

The other twelve paths have paintings and painted icons made with Tripo's image credits, which are used no more. Either
the Mender's are rendered here from the game's own models (free, and they will not match), or about 70 paintings are
made as the others were (about 350 credits). Ko Ko's to say.
