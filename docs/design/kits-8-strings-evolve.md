# Kits 8: strings, weight and evolutions (2.7)

Ko Ko, 19 December 2026: "a big hint is the kits (aka the skills), and how good they feel to use. players may get bored
with the same skills for too long and no way to try something new if they want to." Then: build skill variants and Q as
a combo string; "the skills you have made so far on the first try are weak and often lack the enjoyment factor. think
outside the box ... take proper notes from other games ... Players also want to feel attached to 1 character rather
than swapping classes"; "Job advancements should lead to better skills and skill evolutions ... the archer's skill that
simply shoot in a arc (scatter shot) is very weak"; "do not simply rely on me, find proven ways to ideate everything
and make sure they must be good."

## What was measured (2.6.10, farming bot, 3 minutes a band)

- **The bar stops changing at 60.** New keys at 1, 10, 30 and 60; at 100 only Q III (a stronger Q), at 200 one skill.
  Past 65 a level takes 12–19 minutes: about ten hours from 60 to 100 with nothing new to press. Awakenings' feats
  (600 Q hits, 400 W hits) are done in the 30s, so they don't fill the gap.
- **Q is about half of every press** from 40 on (Pyromancer 50% at 40, 43% at 95); the rest of the bar 1–10 presses a
  minute each. At 70 and 95 the presses are those of 40 plus two skills used about once a minute.
- **The keys pressed most are plain shapes.** Q is a line, cone, bolt or stab. The class X and C are a line and a cone
  (Archer), a ring and a cone (Rogue), and the Mage's are one lance, one fan and one ring in three elements. The
  Sharpshooter's Z is even named Piercing Shot, as is its Q.
- **Hits have no weight.** The renderer has hitstop for a parry's riposte only; an ordinary hit is particles and a
  white flash.

## Method (where the ideas come from, and how they are judged)

1. **Fantasy first, then the hook** (Riot's champion process): one line of fantasy per class and subclass, one verb
   that is the kit's hook. Riot's four questions for a direction: does it open new gameplay, does the theme appeal to
   its players, does the hook fit the theme, does it leave room to be satisfying and healthy?
2. **Many candidates, not one** (Riot: dozens of abilities tried before a kit settles; trying several directions keeps
   a team from fixating). Each slot gets at least three candidates drawn from kits with loyal players: League (Riven's
   three-part Q, Vayne's Tumble and Condemn, Ezreal's Essence Flux), Overwatch (Hanzo), Lost Ark (Tripods), Hades
   (Daedalus Hammer upgrades that change how an attack behaves), Monster Hunter's bow (charge, step, arc shot), Path of
   Exile and Diablo III bows (shots that burst at a point, bomblets along a path). Mechanics only: every name, look and
   number here is ours.
3. **Scored against a rubric** (Riot evaluates kits on a Likert scale against acceptance criteria). Each 1 to 5:
   - **V**erb: does the player do something new, not the same thing harder?
   - **D**ecision: is there a right and a wrong moment or place to press it?
   - **R**eadable: can you see it coming and see what it did (P8)?
   - **F**antasy: does it feel like this class?
   - **S**ynergy: does it set up or cash in another key?
   - **U**nique: is nothing else in the game the same?
   A candidate ships at 24 of 30 or more, with nothing under 3. Pure numbers (+% damage) score V 1 and never ship.
4. **Feel is built, not hoped for** (Swink's *Game Feel*; Jonasson and Purho, *Juice it or lose it*; Nijman, *The Art of
   Screenshake*): hitstop (2–3 frames light, more heavy), a hit flash, a kick of knockback, sound and a wind-up you can
   read, stacked together.
5. **Code checks it** (P11): every new skill and evolution comes with a test (below), and the farming bot measures
   it before release.

## 1. Weight (every class)

Hitstop on screen only (the simulation never pauses: determinism and lag stay as they are), scaled by the blow:
about 2 frames for a quick hit, 4 for a finisher or a crit, 6 for a big one; capped so a pack of hits holds the frame
once, not twenty times. Off in Reduce motion.

## 2. Q strings (every class)

Q becomes three presses in a rhythm, the third a finisher, in the manner of Riven's Broken Wings: press within 2.5
seconds to go on, the full wait after the third (or when you stop). Each step is laid over whatever Q the hero has (a
subclass's, Q I to III), so every rule that reads Q still works. The next step shows on the Q key.

| Class | 1 | 2 | 3 (finisher) | Scored |
|---|---|---|---|---|
| Archer | a quick narrow shot | a shot loosed as you hop back (kiting) | Heartseeker: wide, harder the further it flies, knocks back | V5 D4 R5 F5 S4 U4 = 27 |
| Warrior | a cut | the back-cut | a short leap and a slam that staggers | V4 D4 R5 F5 S4 U4 = 26 |
| Rogue | a stab | a stab | through the shadow: behind the target, a stab from behind | V5 D4 R4 F5 S5 U4 = 27 |
| Mage | a bolt | a bolt | a heavy bolt, twice the burst | V3 D4 R5 F4 S4 U4 = 24 |

Rejected: three identical hits, the third a crit (V2 D2 R4 F3 S2 U2 = 15); a held, charged Q for the Archer (U2: the
Sharpshooter's Long Draw already is one; 21).

## 3. The Archer's own keys (2.7.1)

Fantasy: the hunter who never stands still. Hook: space is damage (further shots hit harder, steps buy space). Ko Ko,
20 December: "some skills should be able to cause unique effects ... (don't merely copy the idea and add more
features)". So the first picks below were thrown out for being one game's skill moved across (a Condemn, a bomblet
arrow), and each replacement is built around a moment the player chooses.

- **X (R key), Pinning Shot → Tripline.** An arrow trailing a rope, stuck in the first enemy or in whatever it meets.
  While it holds, the rope between you and the arrow is a tripwire you carry: run round a pack and it trips them all.
  Press again to snap it back: an enemy on it is yanked to you, an arrow in the ground pulls you to it.
  V5 D5 R4 F5 S4 U5 = 28. (Thrown out: Drive Shot, Vayne's Condemn moved across, U2; a bola, 19.)
- **C (S key), Scatter Shot → Bank Shot.** An arrow that rebounds off trees, rocks, walls and the map's edge, a third
  harder after each; the aim draws the whole path. The skill is finding the angle. V5 D5 R4 F4 S3 U5 = 26. (Thrown out:
  a bomblet arrow, Diablo III's moved across, U2; an arc of falling arrows, R's Arrow Storm already, U2.)
- Both in sim/archerkit.js; the rebound path is one pure function shared by the simulation and the aim indicator.
- Measured (four seeds, 3 minutes, a bot that leaves a rope in the ground out rather than zipping away): Archer kills a
  minute 28.7 at 15 (2.7.0: 27.8) and 22.7 at 40 (20.6), with no knock-outs (one before).

## 3b. The Warrior's own keys (2.9.0)

Fantasy: weight. Hook: the ground and the body as weapons. Scored: Earthsplitter (carve a fissure as you walk, erupt
it all at once: V5 D5 R4 F5 S4 U5 = 28), Flail Swing (swing an enemy as a club, throw it: V5 D4 R4 F5 S4 U5 = 27).
Rejected: Shield Wall (not every Warrior carries a shield), a thrown enemy alone (the Berserker's kick already, U3).
What the bot taught: a fissure that only paid off two seconds later did nothing at level 15, where packs die in one or
two blows, so the blade going in strikes at once (as far as Rising Cut reached, for half) and the crack snares what it
passes (carving gathers the pack); and the swing's damage belongs in the swing and the throw, not the grab (a grab
that killed left nothing to swing). The bot carves until a pack is on the line, or erupts at once with nothing near.

## 3c. The Rogue's own keys (2.10.0)

Fantasy: the thief. Hook: reading the enemy (its wind-up, which way it looks). Scored: Pickpocket (slip past it; mid
wind-up, steal the blow and throw it back: V5 D5 R4 F5 S4 U5 = 28), Shadow Swap (a thrown dagger, then trade places;
the enemy left facing away: V5 D5 R4 F5 S5 U4 = 28). Rejected: a decoy (U2), a smoke cloak (U2). The Assassin keeps
Whirl of Blades: her W, R, W, Q rhythm (Bloodwheel hands Black Needle back) is built on it.

## 3d. The Mage's S (2.11.0)

Her R (the fan of five) is a mechanic already; her S was a ring in three elements. Threefold Sigil (three sigils where
you aim; the line between the first two strikes; the third closes a triangle that erupts: V5 D5 R5 F5 S4 U5 = 29).
First built at her feet: a caster who fights from 10 m never closed one (the bot set 23 in three minutes, every one
faded), so they go where she aims. Rejected: a gravity well (23), a rewind (U2), a time echo (the Corsair's Double or
Nothing, U2).

The bot had never pressed a recast (every second press comes while the skill waits, and it pressed only what was off
its wait), so 2.7.1 to 2.10.0 were measured without their payoffs. It presses those of the new class skills now (not
the subclasses' older ones: pressed at once, the Samurai's Anchor took him to Vesper's side and cost the dodges).

## 4. Evolutions (at each Job Advancement)

Lost Ark's Tripods, as Ko Ko asked: "job advancements should lead to better skills and skill evolutions". Each skill
has three tiers: I with the 2nd Job (30), II with the 3rd (60), III with the 4th (100). In each tier pick one of two or
three; change your picks freely outside a fight. Tier III changes the skill's name and look: it has evolved. Rules:

- Every option changes what the skill does (a test fails any option that only changes numbers).
- Options in a tier are sideways: within a band of each other on the bench (P3).
- They belong to the hero, so a main grows with them; nothing is lost on a subclass change within the class.

### Built (2.8.0): the Archer's tiers I and II

Q evolutions do not fit the Archer after the 2nd Job (two of her three subclasses put a Q of their own on the key), so
hers are on the keys every Archer keeps. Scored (V D R F S U, 24 to ship):

| Skill | Tier I | Tier II |
|---|---|---|
| Tripline | Two Stakes: a second arrow strings the rope into a standing trap line (28) / Through and Into: through every enemy, tripping each, sticks only in terrain (25) | Drag Line: the snap drags every tripped enemy in (26) / Snap Volley: an arrow at each tripped (26) |
| Bank Shot | Splinters: wood and stone burst at each rebound (26) / Homecoming: it flies back to you (24) | Off the Armour: rebounds off big enemies (26) / Echo Path: the path runs again backwards (24) |

Rejected: swap places (22), a faster rope with cooldowns back (23), a split arrow (23). Tier III and the other classes
next, each class's own keys first.

## Checks (test/kits8.test.mjs and the bot)

- Q: three steps advance within the window, lapse back to the first, the wait after the third; every class.
- Q's share of presses and kills a minute measured before and after (no class slower than before).
- Tripline and Bank Shot: each does what it says (tests in test/kits8.test.mjs: the geometry off walls, rocks and the map's edge; trips once; yank, zip, snap).
- Evolutions: every option has at least one behaviour key; an old save loads; picks survive a subclass change.
- Hitstop: only in the renderer; the determinism run passes.
