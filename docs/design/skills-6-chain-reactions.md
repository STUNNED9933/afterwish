# Chain reactions, and something of your own to raise

Ko Ko, 9 December 2026:

> "i am heavily invested in chain effect skills as it makes the combat experience so much more fun and interesting.
> Please do research into making creative chain reaction between skills. I would also like sharpshooter to have her
> dragon to do more, like a pokemon. Would be great if the player can level the dragon too (like a seperate UI for
> sharpshooter's dragon to be fed and leveled)." "would love if sharpshooter can go around catching different rarity
> dragons as well to equip." "other such fun gimmick would be great on every sub-class with their own unique
> variations." "it would act as another set of worthy goals to chase. just like unlocking new skills and job
> advancements."

Status: part 1 is built for the Sharpshooter (1.55). Parts 2 to 4 are a plan; the open choices are at the end.

## 1. What was studied, and what is taken from it (the why, not the names or looks)

- **Elemental reactions (Genshin Impact).** The grammar that makes reactions readable: one hit leaves an *aura* on the
  enemy, a second hit of another kind *triggers* it, and the pair has a name that appears on the screen. Two families:
  one multiplies the triggering hit, the other is an event of its own (a burst, a spread, a freeze). Order matters,
  and an internal cooldown per enemy stops a many-hit skill from setting off many. Taken: primer and trigger, a
  different reaction per trigger, the name on the screen, the wait per enemy. Not taken: a team of elements (a hero
  here is alone as often as not, so both halves live in one kit; friends' kits reacting with each other is a later
  bonus).
- **Combo routes (MapleStory's Khali and others, studied in skills-5).** Skills that hand over to each other with no
  pause. Already built as chains and Tempo (1.44, 1.51); reactions are the other half: not *when* you press, but *what
  it does because of what is already there*.
- **Tamed pets (World of Warcraft's Hunter).** Pets are found in the world, belong to families with one special
  ability each, and the rare ones are goals in themselves (hunters camp for them). Taken: families with one job each,
  rare ones met in the world, a catch you perform rather than buy.
- **Identity gauges (Lost Ark).** Every subclass has one small system of its own at the middle of its bar: a meter, a
  set of orbs, a second form. It is what makes a class feel like itself. Taken: one per subclass, each a different
  shape, always on screen.

## 2. Chain reactions (built for the Sharpshooter; the rails are for all twelve)

`src/sim/chains.js`. One skill of a kit leaves a **primer** on an enemy. Each other skill, striking a primed enemy,
sets off its own **reaction**. Rules: a reaction's damage is a share of the hit that set it off; one per enemy per
skill each second; what a reaction strikes cannot set off another; the kit's biggest skill has the biggest reaction.
The tooltip gives a reaction its own block; its name appears over the enemy when it goes off.

Sharpshooter (primer: the enemy her Circling Wyrm is circling):

| Skill | Reaction | What happens |
| --- | --- | --- |
| Ricochet (Q) | Wyrmfire | the wyrm spits fire at up to 3 other enemies within 9 m, 50% of the hit each |
| Skyfall | Dragonfall | the wyrm dives with the arrow: 60% of the hit to everything within 4 m, stunned 0.6 s |
| Long Draw | Wyrmbrand | 2 Wyrmmarks at once; the wyrm stays 2 s longer |
| Deadeye (R) | Wyrm's Roar | 70% of the hit to everything within 6 m, and each enemy struck gets a wyrm of its own for 4 s |

Measured (average-player bench, 60 s on a boss): Sharpshooter 2.46M a second before, 4.10M with reactions; she was the
weakest of twelve and is now mid-table (the others are 3.7M to 5.6M, two outliers aside).

The other eleven, proposed (each uses a state its kit already has, so nothing new has to be learned first):

| Subclass | Primer | Reactions (one per other skill; R's is the big one) |
| --- | --- | --- |
| Berserker | Bleeding (Red Road) | a wound bursts into a blood nova; Send Off through bleeding enemies chains between them; R: every bleed on the field pays out at once |
| Bulwark | Braced/Taunted | Shield Toss off a taunted enemy returns twice; Dawn's Call on taunted enemies stuns; R: the wall falls outward |
| Samurai | Wounds (Quiet Sheath) | each skill opens the wounds a different way: all at once, into neighbours, or as a second cut after a beat |
| Windrunner | Windswept (Headwind, Slipstream) | arrows curve to windswept enemies; Crosswind twists them into one place; R: the storm follows them |
| Grovekeeper | Rooted (Uproot, spirits' roots) | Sap Gift blooms on rooted enemies and heals; Heartwood splinters; R: a grove grows where they stand |
| Assassin | Hushed/Open | There and Back strikes twice; Death's Cross resets on a kill; R: the mark jumps to the next |
| Shadowdancer | Hanging Blades above an enemy | each skill drops them differently: a rain, a ring, one great blade |
| Corsair | Hooked/Chained | Chain Shot on a hooked enemy swings it into others; Double or Nothing rerolls on it; R: the broadside follows the chain |
| Pyromancer | Burning | Backdraft pulls burns into one blast; Cinder Chain leaps between burning enemies; R: Sun Wheel leaves a second sun |
| Frostbinder | Frozen/Hoarfrost | Rime Brand shatters ice into shards; Glacier slides frozen enemies; R: everything frozen breaks together |
| Ley Mage | Tethered | Second Circle echoes along the tether; Ley Walk swaps places with it; R: the lines themselves burn |

## 3. The Sharpshooter's wyrms (plan)

Her dragon becomes a creature with a name, a level and moves, and there is more than one to find.

- **Meeting them.** Wild wyrmlings appear in the world: common ones on the road, rarer ones in fixed hard places (a
  ridge in a storm, a boss's room after the boss, a Nightmare fight), the rarest once per account from a deed.
  **Catching is a thing you do, never a roll you buy:** wear it down below a fifth of its health, then hold Circling
  Wyrm on it for three seconds while it tries to shake free. Five rarities (Common to Mythic), about twelve wyrms.
- **What a wyrm is.** A family (Ember, Storm, Frost, Thorn, Shade, Sun) that decides its element and its one **move**:
  what it adds to every reaction (Ember: reactions leave burns; Storm: they leap one enemy further; Frost: they slow;
  Sun: the Roar is wider). Rarity raises the move's numbers a little and adds a look, not a second move: a Common
  wyrm stays usable.
- **Raising it.** A page of its own (the Roost): the wyrm on a perch, its level (1 to 30), what it eats (drops from
  the kind of enemy its family hunts, so feeding sends you somewhere), its move, a name you give it. Levels raise the
  wyrm's own bite and its move, in small steps; the last levels are slow.
- **In a fight.** It flies with her (an animated model, replacing the still one), does its bites as now, performs its
  move on every reaction, and has one command of its own on a key (a dive at the cursor, on a long cooldown).
- **Power budget.** At level 30 a Legendary wyrm is worth about what a good ring is: noticeable, never required.

## 4. The same idea for every subclass (plan)

One thing to find in the world, raise on a page of its own, and equip one of. Same rails as the wyrms (a family
gives a move that colours the kit's reactions; rarity a little more; feeding sends you somewhere), a different
fantasy each:

| Subclass | What they gather | Where it comes from |
| --- | --- | --- |
| Sharpshooter | Wyrms | caught in the wild |
| Windrunner | Winds (a bottled gale, a sirocco, a mistral) | caught on high ground in weather |
| Grovekeeper | Seeds that grow into spirits | planted in each land's soil; each land grows its own |
| Berserker | Trophies taken from bosses | cut from a boss beaten bloodied |
| Bulwark | Standards of fallen orders | raised where a wave was held without falling |
| Samurai | Named blades | reforged from fragments; each asks for a duel won cleanly |
| Assassin | Venoms | brewed from what you kill unseen |
| Shadowdancer | Stolen shadows | taken from elite enemies; your shade fights as they did |
| Corsair | A crew of ghosts | signed on from wrecks and wagers |
| Pyromancer | Flames kept in a lantern | lit from the world's fires (a forge, a volcano, a star) |
| Frostbinder | Snowflakes pressed in glass | caught in each cold place, no two alike |
| Ley Mage | Constellations | charted where the lines cross, one per land |

## 5. Order of work

1. Reactions for the Sharpshooter (done, 1.55). Short tooltips with the reaction in its own block (done).
2. Reactions for the other eleven, three subclasses a release, each with its tests.
3. The wyrms: catching, the Roost, feeding, moves, the animated model.
4. The other eleven collections, on the wyrms' rails.

## 6. Open choices (Ko Ko's)

- Catching: a thing you do in the fight, as above, or tokens and chance? (I have written it with no chance at all:
  P6 forbids buying power, and a caught wyrm you earned by hand is the better story.)
- Does a wyrm (and every subclass's collection) belong to the hero or to the account?
- How much power: "about a good ring" is my number.
- Reactions between two players' kits (a Pyromancer's burn set off by a Frostbinder): wanted, and when?
